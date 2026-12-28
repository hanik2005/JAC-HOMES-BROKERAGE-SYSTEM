<?php
require_once __DIR__ . "/common.php";

class Reservation
{
    function getReservationProperties()
    {
        include "connection-pdo.php";
        requireInquiryStaff($conn);
        $agentId = currentAgentId($conn);
        if ($agentId === null) {
            jsonError('This account is not linked to an active agent profile. Ask the administrator to link your profile before recording a reservation.', 403);
        }

        $sql = "SELECT
                    p.property_id,
                    p.property_code,
                    p.property_name,
                    p.property_title,
                    p.property_type,
                    p.list_price,
                    p.project_id,
                    CASE
                        WHEN a.agent_id IS NOT NULL AND u.user_id IS NOT NULL THEN p.assigned_agent_id
                        ELSE NULL
                    END AS assigned_agent_id,
                    d.developer_name,
                    TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS assigned_agent_name
                FROM public.property p
                LEFT JOIN public.project pr ON pr.project_id = p.project_id
                LEFT JOIN public.developer d ON d.developer_id = pr.developer_id
                LEFT JOIN public.agent a
                       ON a.agent_id = p.assigned_agent_id
                      AND LOWER(a.agent_status) = 'active'
                LEFT JOIN public.user_account u
                       ON u.user_id = a.user_id
                      AND LOWER(u.account_status) = 'active'
                WHERE LOWER(p.approval_status) = 'approved'
                    AND LOWER(p.property_status) IN ('available', 'active')
                    AND p.assigned_agent_id = :agentId
                    AND a.agent_id IS NOT NULL
                    AND u.user_id IS NOT NULL";
        $sql .= " ORDER BY p.property_name, p.property_code";
        $stmt = $conn->prepare($sql);
        $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        $stmt->execute();
        return json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    function getReservationAgents()
    {
        include "connection-pdo.php";
        requireBroker($conn);
        $stmt = $conn->prepare(
            "SELECT
                a.agent_id,
                TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS agent_name
             FROM public.agent a
             INNER JOIN public.user_account u ON u.user_id = a.user_id
             WHERE LOWER(a.agent_status) = 'active'
               AND LOWER(u.account_status) = 'active'
             ORDER BY u.first_name, u.last_name"
        );
        $stmt->execute();
        return json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    function getReservations()
    {
        include "connection-pdo.php";
        $roleName = requireInquiryStaff($conn);
        $isBroker = isBrokerRoleName($roleName);
        $agentId = $isBroker ? null : currentAgentId($conn);
        if (!$isBroker && $agentId === null) {
            jsonError('This sales agent account is not linked to an active agent profile.', 403);
        }

        $sql = "SELECT
                    r.reservation_id,
                    r.buyer_id,
                    r.property_id,
                    r.agent_id,
                    r.reservation_date,
                    r.reservation_amount,
                    r.expiry_date,
                    r.reservation_status,
                    r.remarks,
                    b.buyer_name,
                    b.email,
                    b.phone_number,
                    b.facebook_name,
                    p.property_code,
                    p.property_name,
                    p.property_title,
                    p.property_type,
                    p.project_id,
                    d.developer_name,
                    TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS assigned_agent_name
                FROM public.property_reservation r
                INNER JOIN public.buyer b ON b.buyer_id = r.buyer_id
                INNER JOIN public.property p ON p.property_id = r.property_id
                LEFT JOIN public.project pr ON pr.project_id = p.project_id
                LEFT JOIN public.developer d ON d.developer_id = pr.developer_id
                LEFT JOIN public.agent a ON a.agent_id = r.agent_id
                LEFT JOIN public.user_account u ON u.user_id = a.user_id";
        if (!$isBroker) {
            $sql .= " WHERE r.agent_id = :agentId";
        }
        $sql .= " ORDER BY r.reservation_date DESC, r.reservation_id DESC";
        $stmt = $conn->prepare($sql);
        if (!$isBroker) {
            $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        }
        $stmt->execute();
        return json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    function createReservation($json)
    {
        include "connection-pdo.php";
        requireInquiryStaff($conn);
        $currentAgentId = currentAgentId($conn);
        if ($currentAgentId === null) {
            jsonError('This account is not linked to an active agent profile. Ask the administrator to link your profile before recording a reservation.', 403);
        }

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Reservation details were not received correctly.', 422);
        }

        $name = trim((string) ($json['name'] ?? ''));
        $email = trim((string) ($json['email'] ?? ''));
        $phone = trim((string) ($json['phone'] ?? ''));
        $facebookName = trim((string) ($json['facebookName'] ?? ''));
        $propertyId = filter_var($json['propertyId'] ?? null, FILTER_VALIDATE_INT);
        $amountValue = trim((string) ($json['reservationAmount'] ?? ''));
        $expiryValue = trim((string) ($json['expiryDate'] ?? ''));
        $remarks = trim((string) ($json['remarks'] ?? ''));

        if ($name === '' || strlen($name) > 200 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 255 || $phone === '' || strlen($phone) > 30 || strlen($facebookName) > 255) {
            jsonError('Enter the buyer name, a valid email, and contact number. Keep the Facebook name under 255 characters.', 422);
        }
        if (!$propertyId) {
            jsonError('Choose an assigned available property to reserve.', 422);
        }
        if ($amountValue !== '' && (!is_numeric($amountValue) || (float) $amountValue < 0)) {
            jsonError('Enter a valid reservation amount.', 422);
        }
        if ($expiryValue !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $expiryValue)) {
            jsonError('Choose a valid reservation expiry date.', 422);
        }
        if (strlen($remarks) > 4000) {
            jsonError('Reservation notes must be 4000 characters or fewer.', 422);
        }

        try {
            $conn->beginTransaction();
            $propertyStmt = $conn->prepare(
                "SELECT property_id, assigned_agent_id, approval_status, property_status
                 FROM public.property
                 WHERE property_id = :propertyId
                 FOR UPDATE"
            );
            $propertyStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $propertyStmt->execute();
            $property = $propertyStmt->fetch(PDO::FETCH_ASSOC);
            if (!$property || strtolower((string) $property['approval_status']) !== 'approved'
                || !in_array(strtolower((string) $property['property_status']), ['available', 'active'], true)) {
                throw new DomainException('This property is not available to reserve. Refresh the list and choose another property.');
            }

            $assignedAgentId = (int) ($property['assigned_agent_id'] ?? 0);
            if ($assignedAgentId !== $currentAgentId) {
                throw new DomainException('You can reserve only a property assigned to your own active agent profile. Refresh the list and choose one of your listings.');
            }

            $activeAssignedAgentId = null;
            if ($assignedAgentId > 0) {
                $agentCheck = $conn->prepare(
                    "SELECT a.agent_id
                     FROM public.agent a
                     INNER JOIN public.user_account u ON u.user_id = a.user_id
                     WHERE a.agent_id = :agentId
                        AND LOWER(a.agent_status) = 'active'
                        AND LOWER(u.account_status) = 'active'"
                );
                $agentCheck->bindValue(':agentId', $assignedAgentId, PDO::PARAM_INT);
                $agentCheck->execute();
                $activeAgent = $agentCheck->fetchColumn();
                if ($activeAgent !== false) {
                    $activeAssignedAgentId = (int) $activeAgent;
                }
            }

            if ($activeAssignedAgentId !== null) {
                $assignedAgentId = $activeAssignedAgentId;
            } else {
                throw new DomainException('This property is not assigned to an active agent profile. Ask the administrator to assign the listing before recording a reservation.');
            }

            $buyerStmt = $conn->prepare(
                "INSERT INTO public.buyer (buyer_name, buyer_status, email, phone_number, facebook_name)
                 VALUES (:buyerName, 'prospect', :email, :phone, :facebookName)"
            );
            $buyerStmt->bindValue(':buyerName', $name);
            $buyerStmt->bindValue(':email', $email);
            $buyerStmt->bindValue(':phone', $phone);
            if ($facebookName === '') {
                $buyerStmt->bindValue(':facebookName', null, PDO::PARAM_NULL);
            } else {
                $buyerStmt->bindValue(':facebookName', $facebookName);
            }
            $buyerStmt->execute();
            $buyerId = (int) $conn->lastInsertId('public.buyer_buyer_id_seq');

            $reservationStmt = $conn->prepare(
                "INSERT INTO public.property_reservation
                    (buyer_id, property_id, agent_id, reservation_amount, expiry_date, reservation_status, remarks)
                 VALUES (:buyerId, :propertyId, :agentId, :amount, :expiryDate, 'pending', :remarks)"
            );
            $reservationStmt->bindValue(':buyerId', $buyerId, PDO::PARAM_INT);
            $reservationStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $reservationStmt->bindValue(':agentId', $assignedAgentId, PDO::PARAM_INT);
            if ($amountValue === '') {
                $reservationStmt->bindValue(':amount', null, PDO::PARAM_NULL);
            } else {
                $reservationStmt->bindValue(':amount', $amountValue);
            }
            if ($expiryValue === '') {
                $reservationStmt->bindValue(':expiryDate', null, PDO::PARAM_NULL);
            } else {
                $reservationStmt->bindValue(':expiryDate', $expiryValue . ' 23:59:59');
            }
            if ($remarks === '') {
                $reservationStmt->bindValue(':remarks', null, PDO::PARAM_NULL);
            } else {
                $reservationStmt->bindValue(':remarks', $remarks);
            }
            $reservationStmt->execute();
            $reservationId = (int) $conn->lastInsertId('public.property_reservation_reservation_id_seq');

            $updateProperty = $conn->prepare(
                "UPDATE public.property
                 SET property_status = 'reserved'
                 WHERE property_id = :propertyId
                    AND LOWER(approval_status) = 'approved'
                    AND LOWER(property_status) IN ('available', 'active')"
            );
            $updateProperty->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $updateProperty->execute();
            if ($updateProperty->rowCount() !== 1) {
                throw new DomainException('This property was reserved by someone else. Refresh the list and choose another property.');
            }

            $conn->commit();
            return json_encode(['success' => true, 'reservationId' => $reservationId, 'agentId' => $assignedAgentId]);
        } catch (DomainException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            jsonError($e->getMessage(), 422);
        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            error_log('JAC Homes reservation API error: ' . $e->getMessage());
            jsonError('The reservation could not be saved. Please try again.', 500);
        }
    }
}

$reservation = new Reservation();
$operation = requestOperation();
switch ($operation) {
    case 'getReservationProperties':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            jsonError('Use GET to load reservation properties.', 405);
        }
        try {
            echo $reservation->getReservationProperties();
        } catch (Throwable $e) {
            error_log('JAC Homes reservation properties API error: ' . $e->getMessage());
            jsonError('Reservation properties are temporarily unavailable.', 500);
        }
        break;
    case 'getReservations':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            jsonError('Use GET to load reservations.', 405);
        }
        try {
            echo $reservation->getReservations();
        } catch (Throwable $e) {
            error_log('JAC Homes reservations API error: ' . $e->getMessage());
            jsonError('Reservations are temporarily unavailable.', 500);
        }
        break;
    case 'getReservationAgents':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            jsonError('Use GET to load sales agents.', 405);
        }
        try {
            echo $reservation->getReservationAgents();
        } catch (Throwable $e) {
            error_log('JAC Homes reservation agent API error: ' . $e->getMessage());
            jsonError('Active sales agents are temporarily unavailable.', 500);
        }
        break;
    case 'createReservation':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonError('Use POST to create a reservation.', 405);
        }
        requireTrustedOrigin();
        echo $reservation->createReservation(requestJson());
        break;
    default:
        jsonError('Invalid operation.', 400);
}
?>
