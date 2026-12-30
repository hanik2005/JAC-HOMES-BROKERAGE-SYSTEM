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
                    r.contract_type,
                    r.contract_price,
                    r.monthly_installment_amount,
                    r.installment_count,
                    r.first_payment_due_date,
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

    function getMonthlyPayments()
    {
        include "connection-pdo.php";
        $roleName = requirePaymentStaff($conn);
        $isBroker = isBrokerRoleName($roleName);
        $isAccounting = isAccountingRoleName($roleName);
        $agentId = (!$isBroker && !$isAccounting) ? currentAgentId($conn) : null;
        if (!$isBroker && !$isAccounting && $agentId === null) {
            jsonError('This sales agent account is not linked to an active agent profile.', 403);
        }

        $sql = "SELECT
                    s.schedule_id,
                    s.reservation_id,
                    s.installment_number,
                    s.due_date,
                    s.amount,
                    CASE
                        WHEN s.payment_status = 'pending' AND s.due_date < CURRENT_DATE THEN 'overdue'
                        ELSE s.payment_status
                    END AS payment_status,
                    s.paid_date,
                    s.payment_reference,
                    s.payment_notes,
                    s.paid_at,
                    b.buyer_name,
                    b.email,
                    b.phone_number,
                    p.property_code,
                    p.property_name,
                    p.property_title,
                    r.contract_type,
                    r.contract_price,
                    r.monthly_installment_amount,
                    r.installment_count,
                    TRIM(CONCAT_WS(' ', au.first_name, NULLIF(au.middle_name, ''), au.last_name)) AS assigned_agent_name,
                    CASE WHEN pu.user_id IS NULL THEN NULL ELSE TRIM(CONCAT_WS(' ', pu.first_name, NULLIF(pu.middle_name, ''), pu.last_name)) END AS paid_by_name
                FROM public.reservation_payment_schedule s
                INNER JOIN public.property_reservation r ON r.reservation_id = s.reservation_id
                INNER JOIN public.buyer b ON b.buyer_id = r.buyer_id
                INNER JOIN public.property p ON p.property_id = r.property_id
                LEFT JOIN public.agent a ON a.agent_id = r.agent_id
                LEFT JOIN public.user_account au ON au.user_id = a.user_id
                LEFT JOIN public.user_account pu ON pu.user_id = s.paid_by_user_id";
        if (!$isBroker && !$isAccounting) {
            $sql .= " WHERE r.agent_id = :agentId";
        }
        $sql .= " ORDER BY s.due_date, b.buyer_name, s.installment_number";
        $stmt = $conn->prepare($sql);
        if (!$isBroker && !$isAccounting) {
            $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        }
        $stmt->execute();
        return json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    function recordMonthlyPayment($json)
    {
        include "connection-pdo.php";
        requireAccountingOfficer($conn);
        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Payment details were not received correctly.', 422);
        }

        $scheduleId = filter_var($json['scheduleId'] ?? null, FILTER_VALIDATE_INT);
        $paidDate = trim((string) ($json['paidDate'] ?? date('Y-m-d')));
        $reference = trim((string) ($json['paymentReference'] ?? ''));
        $notes = trim((string) ($json['paymentNotes'] ?? ''));
        $parsedPaidDate = DateTime::createFromFormat('!Y-m-d', $paidDate);
        if (!$scheduleId || !$parsedPaidDate || $parsedPaidDate->format('Y-m-d') !== $paidDate) {
            jsonError('Choose a valid installment and payment date.', 422);
        }
        if (strlen($reference) > 100 || strlen($notes) > 1000) {
            jsonError('Keep the payment reference under 100 characters and notes under 1,000 characters.', 422);
        }

        $stmt = $conn->prepare(
            "UPDATE public.reservation_payment_schedule
             SET payment_status = 'paid',
                 paid_date = :paidDate,
                 payment_reference = :paymentReference,
                 payment_notes = :paymentNotes,
                 paid_by_user_id = :paidBy,
                 paid_at = CURRENT_TIMESTAMP
             WHERE schedule_id = :scheduleId
               AND payment_status = 'pending'
             RETURNING schedule_id"
        );
        $stmt->bindValue(':paidDate', $paidDate);
        if ($reference === '') {
            $stmt->bindValue(':paymentReference', null, PDO::PARAM_NULL);
        } else {
            $stmt->bindValue(':paymentReference', $reference);
        }
        if ($notes === '') {
            $stmt->bindValue(':paymentNotes', null, PDO::PARAM_NULL);
        } else {
            $stmt->bindValue(':paymentNotes', $notes);
        }
        $stmt->bindValue(':paidBy', (int) $_SESSION['user_id'], PDO::PARAM_INT);
        $stmt->bindValue(':scheduleId', $scheduleId, PDO::PARAM_INT);
        $stmt->execute();
        if (!$stmt->fetchColumn()) {
            jsonError('That installment is already paid or no longer exists. Refresh the schedule.', 409);
        }
        return json_encode(['success' => true, 'scheduleId' => $scheduleId]);
    }

    function createReservation($json)
    {
        include "connection-pdo.php";
        $roleName = requireInquiryStaff($conn);
        $currentAgentId = currentAgentId($conn);
        if ($currentAgentId === null) {
            jsonError('This account is not linked to an active agent profile. Ask the administrator to link your profile before recording a reservation.', 403);
        }

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Reservation details were not received correctly.', 422);
        }

        $inquiryValue = $json['inquiryId'] ?? null;
        $inquiryId = $inquiryValue === '' || $inquiryValue === null
            ? null
            : filter_var($inquiryValue, FILTER_VALIDATE_INT);
        $name = trim((string) ($json['name'] ?? ''));
        $email = trim((string) ($json['email'] ?? ''));
        $phone = trim((string) ($json['phone'] ?? ''));
        $facebookName = trim((string) ($json['facebookName'] ?? ''));
        $propertyId = filter_var($json['propertyId'] ?? null, FILTER_VALIDATE_INT);
        $amountValue = trim((string) ($json['reservationAmount'] ?? ''));
        $expiryValue = trim((string) ($json['expiryDate'] ?? ''));
        $remarks = trim((string) ($json['remarks'] ?? ''));
        $contractType = strtolower(trim((string) ($json['contractType'] ?? '')));
        $contractPriceValue = trim((string) ($json['contractPrice'] ?? ''));
        $monthlyPaymentValue = trim((string) ($json['monthlyPaymentAmount'] ?? ''));
        $installmentCountValue = trim((string) ($json['installmentCount'] ?? ''));
        $firstPaymentDueDateValue = trim((string) ($json['firstPaymentDueDate'] ?? ''));

        if ($inquiryValue !== '' && $inquiryValue !== null && !$inquiryId) {
            jsonError('Choose a valid buyer lead.', 422);
        }
        if ($inquiryId === null && ($name === '' || strlen($name) > 200 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 255 || $phone === '' || strlen($phone) > 30 || strlen($facebookName) > 255)) {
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
        if (!in_array($contractType, ['contract_to_sell', 'contract_of_sale', 'pending'], true)) {
            jsonError('Choose Contract to Sell, Contract of Sale, or Terms not finalized.', 422);
        }
        if ($contractPriceValue !== ''
            && (!is_numeric($contractPriceValue) || (float) $contractPriceValue <= 0 || (float) $contractPriceValue > 999999999999.99)) {
            jsonError('Enter a valid contract price greater than zero.', 422);
        }
        $hasMonthlySchedule = $monthlyPaymentValue !== '' || $installmentCountValue !== '' || $firstPaymentDueDateValue !== '';
        if ($hasMonthlySchedule) {
            $firstPaymentDate = DateTime::createFromFormat('!Y-m-d', $firstPaymentDueDateValue);
            if ($monthlyPaymentValue === '' || !is_numeric($monthlyPaymentValue)
                || (float) $monthlyPaymentValue <= 0 || (float) $monthlyPaymentValue > 999999999999.99
                || !ctype_digit($installmentCountValue) || (int) $installmentCountValue < 1 || (int) $installmentCountValue > 600
                || !$firstPaymentDate || $firstPaymentDate->format('Y-m-d') !== $firstPaymentDueDateValue) {
                jsonError('For monthly installments, enter a monthly amount, 1 to 600 payments, and a valid first due date. Leave all three blank if the contract terms are not finalized.', 422);
            }
        }

        try {
            $conn->beginTransaction();
            $buyerId = null;
            if ($inquiryId !== null) {
                $inquiryStmt = $conn->prepare(
                    "SELECT ci.client_inquiry_id, ci.buyer_id, ci.assigned_agent_id,
                            ci.inquiry_kind, ci.inquiry_status, ci.approval_status
                     FROM public.client_inquiry ci
                     WHERE ci.client_inquiry_id = :inquiryId
                     FOR UPDATE OF ci"
                );
                $inquiryStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
                $inquiryStmt->execute();
                $buyerInquiry = $inquiryStmt->fetch(PDO::FETCH_ASSOC);
                if (!$buyerInquiry || $buyerInquiry['inquiry_kind'] !== 'buyer'
                    || $buyerInquiry['approval_status'] !== 'approved') {
                    throw new DomainException('Only an approved buyer lead can be converted to a reservation.');
                }
                if ($buyerInquiry['inquiry_status'] === 'reserved') {
                    throw new DomainException('This buyer lead already has a reservation. Refresh the lead list.');
                }
                $leadAgentId = $buyerInquiry['assigned_agent_id'] === null ? null : (int) $buyerInquiry['assigned_agent_id'];
                if ($leadAgentId !== null && $leadAgentId !== $currentAgentId) {
                    throw new DomainException('Only the assigned handler can reserve a property for this buyer lead.');
                }
                if ($leadAgentId === null && !isBrokerRoleName($roleName)) {
                    throw new DomainException('The broker must assign this buyer lead before a sales agent can reserve a property.');
                }
                $buyerId = (int) $buyerInquiry['buyer_id'];
            }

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

            if ($buyerId === null) {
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
            }

            $reservationStmt = $conn->prepare(
                "INSERT INTO public.property_reservation
                    (buyer_id, property_id, agent_id, reservation_amount, expiry_date, reservation_status, remarks,
                     contract_type, contract_price, monthly_installment_amount, installment_count, first_payment_due_date)
                 VALUES (:buyerId, :propertyId, :agentId, :amount, :expiryDate, 'pending', :remarks,
                         :contractType, :contractPrice, :monthlyPaymentAmount, :installmentCount, :firstPaymentDueDate)"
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
            $reservationStmt->bindValue(':contractType', $contractType);
            if ($contractPriceValue === '') {
                $reservationStmt->bindValue(':contractPrice', null, PDO::PARAM_NULL);
            } else {
                $reservationStmt->bindValue(':contractPrice', $contractPriceValue);
            }
            if ($hasMonthlySchedule) {
                $reservationStmt->bindValue(':monthlyPaymentAmount', $monthlyPaymentValue);
                $reservationStmt->bindValue(':installmentCount', (int) $installmentCountValue, PDO::PARAM_INT);
                $reservationStmt->bindValue(':firstPaymentDueDate', $firstPaymentDueDateValue);
            } else {
                $reservationStmt->bindValue(':monthlyPaymentAmount', null, PDO::PARAM_NULL);
                $reservationStmt->bindValue(':installmentCount', null, PDO::PARAM_NULL);
                $reservationStmt->bindValue(':firstPaymentDueDate', null, PDO::PARAM_NULL);
            }
            $reservationStmt->execute();
            $reservationId = (int) $conn->lastInsertId('public.property_reservation_reservation_id_seq');

            if ($hasMonthlySchedule) {
                $scheduleStmt = $conn->prepare(
                    "INSERT INTO public.reservation_payment_schedule
                        (reservation_id, installment_number, due_date, amount)
                     VALUES (:reservationId, :installmentNumber, :dueDate, :amount)"
                );
                $startDate = new DateTimeImmutable($firstPaymentDueDateValue);
                $startYear = (int) $startDate->format('Y');
                $startMonth = (int) $startDate->format('n');
                $startDay = (int) $startDate->format('j');
                $installmentCount = (int) $installmentCountValue;
                for ($installmentNumber = 1; $installmentNumber <= $installmentCount; $installmentNumber++) {
                    $monthIndex = ($startMonth - 1) + ($installmentNumber - 1);
                    $dueYear = $startYear + intdiv($monthIndex, 12);
                    $dueMonth = ($monthIndex % 12) + 1;
                    $dueDay = min($startDay, cal_days_in_month(CAL_GREGORIAN, $dueMonth, $dueYear));
                    $dueDate = sprintf('%04d-%02d-%02d', $dueYear, $dueMonth, $dueDay);
                    $scheduleStmt->bindValue(':reservationId', $reservationId, PDO::PARAM_INT);
                    $scheduleStmt->bindValue(':installmentNumber', $installmentNumber, PDO::PARAM_INT);
                    $scheduleStmt->bindValue(':dueDate', $dueDate);
                    $scheduleStmt->bindValue(':amount', $monthlyPaymentValue);
                    $scheduleStmt->execute();
                }
            }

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

            if ($inquiryId !== null) {
                $updateInquiry = $conn->prepare(
                    "UPDATE public.client_inquiry
                     SET inquiry_status = 'reserved', assigned_agent_id = :assignedAgentId
                     WHERE client_inquiry_id = :inquiryId
                       AND inquiry_kind = 'buyer'
                       AND approval_status = 'approved'
                       AND (assigned_agent_id IS NULL OR assigned_agent_id = :currentAgentId)"
                );
                $updateInquiry->bindValue(':assignedAgentId', $assignedAgentId, PDO::PARAM_INT);
                $updateInquiry->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
                $updateInquiry->bindValue(':currentAgentId', $currentAgentId, PDO::PARAM_INT);
                $updateInquiry->execute();
                if ($updateInquiry->rowCount() !== 1) {
                    throw new DomainException('This buyer lead changed while the reservation was being saved. Refresh and try again.');
                }
            }

            $conn->commit();
            return json_encode(['success' => true, 'reservationId' => $reservationId, 'agentId' => $assignedAgentId, 'inquiryId' => $inquiryId]);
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
    case 'getMonthlyPayments':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            jsonError('Use GET to load monthly payments.', 405);
        }
        try {
            echo $reservation->getMonthlyPayments();
        } catch (Throwable $e) {
            error_log('JAC Homes monthly payment API error: ' . $e->getMessage());
            jsonError('Monthly payment records are temporarily unavailable.', 500);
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
    case 'recordMonthlyPayment':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonError('Use POST to record a monthly payment.', 405);
        }
        requireTrustedOrigin();
        try {
            echo $reservation->recordMonthlyPayment(requestJson());
        } catch (Throwable $e) {
            error_log('JAC Homes payment record API error: ' . $e->getMessage());
            jsonError('The payment could not be recorded. Refresh and try again.', 500);
        }
        break;
    default:
        jsonError('Invalid operation.', 400);
}
?>
