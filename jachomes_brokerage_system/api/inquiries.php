<?php
require_once __DIR__ . "/common.php";

class Inquiry
{
    function createInquiry($json)
    {
        include "connection-pdo.php";

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Inquiry details were not received correctly.', 422);
        }

        $name = trim($json['name'] ?? '');
        $email = trim($json['email'] ?? '');
        $phone = trim($json['phone'] ?? '');
        $interest = trim($json['interest'] ?? '') ?: 'Not sure yet';
        $location = trim($json['location'] ?? '');
        $budget = trim($json['budget'] ?? '');
        $message = trim($json['message'] ?? '');
        $purpose = $json['purpose'] ?? 'inquiry';
        $preferredDate = trim($json['preferredDate'] ?? '');
        $preferredTime = trim($json['preferredTime'] ?? '');
        $propertyValue = $json['propertyId'] ?? '';
        $propertyId = $propertyValue === '' ? null : filter_var($propertyValue, FILTER_VALIDATE_INT);

        if (!in_array($purpose, ['inquiry', 'viewing'], true)) {
            jsonError('Choose a valid inquiry type.', 422);
        }

        if ($name == '' || strlen($name) > 200 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 255 || $phone == '' || strlen($phone) > 30) {
            jsonError('Enter a name, valid email address, and contact number.', 422);
        }

        if ($propertyValue !== '' && !$propertyId) {
            jsonError('Choose a valid property.', 422);
        }

        $detailLines = ["Property interest: $interest"];
        if ($location != '') {
            $detailLines[] = "Preferred location: $location";
        }
        if ($budget != '') {
            $detailLines[] = "Estimated budget: $budget";
        }
        if ($purpose == 'viewing') {
            $detailLines[] = 'Request type: property viewing';
            if ($preferredDate != '') {
                $detailLines[] = "Preferred viewing date: $preferredDate";
            }
            if ($preferredTime != '') {
                $detailLines[] = "Preferred viewing time: $preferredTime";
            }
        }
        if ($message != '') {
            $detailLines[] = "Message: $message";
        }
        $inquiryMessage = implode("\n", $detailLines);

        try {
            $conn->beginTransaction();

            if ($propertyId !== null) {
                $propertyCheck = $conn->prepare(
                    "SELECT property_id FROM public.property
                     WHERE property_id = :propertyId
                        AND LOWER(approval_status) = 'approved'
                        AND LOWER(property_status) IN ('available', 'active')"
                );
                $propertyCheck->bindParam(':propertyId', $propertyId, PDO::PARAM_INT);
                $propertyCheck->execute();
                if (!$propertyCheck->fetchColumn()) {
                    throw new DomainException('The selected property is no longer available.');
                }
            }

            $buyerStmt = $conn->prepare(
                "INSERT INTO public.buyer (buyer_name, buyer_status, email, phone_number)
                 VALUES (:buyerName, 'prospect', :email, :phone)"
            );
            $buyerStmt->bindParam(':buyerName', $name);
            $buyerStmt->bindParam(':email', $email);
            $buyerStmt->bindParam(':phone', $phone);
            $buyerStmt->execute();
            $buyerId = (int) $conn->lastInsertId('public.buyer_buyer_id_seq');

            $inquiryType = $purpose == 'viewing' ? 'Viewing request' : substr($interest, 0, 50);
            $inquiryStatus = $purpose == 'viewing' ? 'viewing_requested' : 'new';
            $inquiryStmt = $conn->prepare(
                "INSERT INTO public.client_inquiry
                    (buyer_id, property_id, inquiry_type, inquiry_message, inquiry_status)
                 VALUES (:buyerId, :propertyId, :inquiryType, :inquiryMessage, :inquiryStatus)"
            );
            $inquiryStmt->bindParam(':buyerId', $buyerId, PDO::PARAM_INT);
            if ($propertyId === null) {
                $inquiryStmt->bindValue(':propertyId', null, PDO::PARAM_NULL);
            } else {
                $inquiryStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            }
            $inquiryStmt->bindParam(':inquiryType', $inquiryType);
            $inquiryStmt->bindParam(':inquiryMessage', $inquiryMessage);
            $inquiryStmt->bindParam(':inquiryStatus', $inquiryStatus);
            $inquiryStmt->execute();
            $inquiryId = (int) $conn->lastInsertId('public.client_inquiry_client_inquiry_id_seq');

            $conn->commit();
            return json_encode([
                'success' => true,
                'inquiryId' => $inquiryId
            ]);
        } catch (DomainException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            jsonError($e->getMessage(), 422);
        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }

    function getInquiries()
    {
        include "connection-pdo.php";
        requireSignedIn($conn);

        $sql = "SELECT
                    ci.client_inquiry_id,
                    ci.buyer_id,
                    ci.property_id,
                    ci.assigned_agent_id,
                    ci.inquiry_type,
                    ci.inquiry_message,
                    ci.inquiry_status,
                    ci.inquiry_date,
                    b.buyer_name,
                    b.email,
                    b.phone_number,
                    p.property_code,
                    p.property_name,
                    p.property_type,
                    TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS assigned_agent_name
                FROM public.client_inquiry ci
                INNER JOIN public.buyer b ON b.buyer_id = ci.buyer_id
                LEFT JOIN public.property p ON p.property_id = ci.property_id
                LEFT JOIN public.agent a ON a.agent_id = ci.assigned_agent_id
                LEFT JOIN public.user_account u ON u.user_id = a.user_id
                ORDER BY ci.inquiry_date DESC, ci.client_inquiry_id DESC";
        $stmt = $conn->prepare($sql);
        $stmt->execute();
        $inquiries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $agentSql = "SELECT
                        a.agent_id,
                        TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS agent_name
                    FROM public.agent a
                    INNER JOIN public.user_account u ON u.user_id = a.user_id
                    WHERE LOWER(a.agent_status) = 'active'
                        AND LOWER(u.account_status) = 'active'
                    ORDER BY u.first_name, u.last_name";
        $agentStmt = $conn->prepare($agentSql);
        $agentStmt->execute();

        return json_encode([
            'inquiries' => $inquiries,
            'agents' => $agentStmt->fetchAll(PDO::FETCH_ASSOC)
        ]);
    }

    function updateInquiry($json)
    {
        include "connection-pdo.php";
        requireSignedIn($conn);

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Inquiry details were not received correctly.', 422);
        }

        $inquiryId = filter_var($json['inquiryId'] ?? null, FILTER_VALIDATE_INT);
        $status = $json['status'] ?? '';
        $agentValue = $json['assignedAgentId'] ?? null;
        $agentId = $agentValue === '' || $agentValue === null
            ? null
            : filter_var($agentValue, FILTER_VALIDATE_INT);
        $allowedStatuses = ['new', 'contacted', 'viewing_requested', 'viewing_scheduled', 'closed'];

        if (!$inquiryId || !in_array($status, $allowedStatuses, true)
            || ($agentValue !== '' && $agentValue !== null && !$agentId)) {
            jsonError('Choose a valid inquiry and workflow status.', 422);
        }

        if ($agentId !== null) {
            $agentCheck = $conn->prepare(
                "SELECT agent_id FROM public.agent
                 WHERE agent_id = :agentId AND LOWER(agent_status) = 'active'"
            );
            $agentCheck->bindParam(':agentId', $agentId, PDO::PARAM_INT);
            $agentCheck->execute();
            if (!$agentCheck->fetchColumn()) {
                jsonError('Choose an active sales agent.', 422);
            }
        }

        $stmt = $conn->prepare(
            "UPDATE public.client_inquiry
             SET inquiry_status = :inquiryStatus,
                 assigned_agent_id = :agentId
             WHERE client_inquiry_id = :inquiryId"
        );
        $stmt->bindParam(':inquiryStatus', $status);
        if ($agentId === null) {
            $stmt->bindValue(':agentId', null, PDO::PARAM_NULL);
        } else {
            $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        }
        $stmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
        $stmt->execute();
        if ($stmt->rowCount() == 0) {
            $checkStmt = $conn->prepare(
                "SELECT client_inquiry_id FROM public.client_inquiry WHERE client_inquiry_id = :inquiryId"
            );
            $checkStmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $checkStmt->execute();
            if (!$checkStmt->fetchColumn()) {
                jsonError('Inquiry not found.', 404);
            }
        }

        return json_encode(['success' => true]);
    }
}

$operation = '';
$json = '';
if ($_SERVER['REQUEST_METHOD'] == 'GET') {
    $operation = $_GET['operation'] ?? '';
    $json = isset($_GET['json']) ? $_GET['json'] : '';
} else if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $operation = $_POST['operation'] ?? '';
    $json = isset($_POST['json']) ? $_POST['json'] : '';
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Invalid request method.']);
    exit;
}

$inquiry = new Inquiry();
try {
    switch ($operation) {
        case 'createInquiry':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to create an inquiry.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->createInquiry($json);
            break;
        case 'getInquiries':
            if ($_SERVER['REQUEST_METHOD'] != 'GET') {
                jsonError('Use GET to load inquiries.', 405);
            }
            echo $inquiry->getInquiries();
            break;
        case 'updateInquiry':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to update an inquiry.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->updateInquiry($json);
            break;
        default:
            jsonError('Invalid operation.', 400);
    }
} catch (Throwable $e) {
    error_log('JAC Homes inquiry API error: ' . $e->getMessage());
    jsonError('The inquiry service is temporarily unavailable.', 500);
}
?>
