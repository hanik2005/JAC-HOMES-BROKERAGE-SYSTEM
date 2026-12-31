<?php
require_once __DIR__ . "/common.php";

class ListingCollaboration
{
    private function requireAgent($conn)
    {
        $roleName = requireInquiryStaff($conn);
        if (!isSalesAgentRoleName($roleName) && !isBrokerRoleName($roleName)) {
            jsonError('Listing partnerships are available to Broker, Administrator, and Sales Agent accounts.', 403);
        }
        $agentId = currentAgentId($conn);
        if ($agentId === null) {
            jsonError('This account must be linked to an active agent profile before it can manage listing partnerships.', 403);
        }
        return $agentId;
    }

    function getData()
    {
        include "connection-pdo.php";
        $agentId = $this->requireAgent($conn);

        $opportunitiesStmt = $conn->prepare(
            "SELECT ci.client_inquiry_id,
                    ci.seller_property_type,
                    ci.seller_property_location,
                    ci.property_owner_type,
                    ci.inquiry_date,
                    TRIM(CONCAT_WS(' ', owner.first_name, NULLIF(owner.middle_name, ''), owner.last_name)) AS primary_agent_name,
                    COALESCE(lc.status, 'none') AS request_status
             FROM public.client_inquiry ci
             INNER JOIN public.agent primary_agent ON primary_agent.agent_id = ci.assigned_agent_id
             INNER JOIN public.user_account owner ON owner.user_id = primary_agent.user_id
             LEFT JOIN public.listing_collaboration lc
                    ON lc.client_inquiry_id = ci.client_inquiry_id AND lc.agent_id = :agentId
             WHERE ci.inquiry_kind = 'seller'
               AND ci.approval_status = 'approved'
               AND ci.assigned_agent_id IS NOT NULL
               AND ci.assigned_agent_id <> :currentAgentId
             ORDER BY ci.inquiry_date DESC, ci.client_inquiry_id DESC"
        );
        $opportunitiesStmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        $opportunitiesStmt->bindValue(':currentAgentId', $agentId, PDO::PARAM_INT);
        $opportunitiesStmt->execute();

        $requestsStmt = $conn->prepare(
            "SELECT lc.collaboration_id,
                    ci.client_inquiry_id,
                    ci.seller_property_type,
                    ci.seller_property_location,
                    TRIM(CONCAT_WS(' ', requester.first_name, NULLIF(requester.middle_name, ''), requester.last_name)) AS requester_name,
                    lc.requested_at
             FROM public.listing_collaboration lc
             INNER JOIN public.client_inquiry ci ON ci.client_inquiry_id = lc.client_inquiry_id
             INNER JOIN public.agent requesting_agent ON requesting_agent.agent_id = lc.agent_id
             INNER JOIN public.user_account requester ON requester.user_id = requesting_agent.user_id
             WHERE ci.assigned_agent_id = :agentId
               AND ci.approval_status = 'approved'
               AND lc.status = 'pending'
             ORDER BY lc.requested_at ASC, lc.collaboration_id ASC"
        );
        $requestsStmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        $requestsStmt->execute();

        return json_encode([
            'opportunities' => $opportunitiesStmt->fetchAll(PDO::FETCH_ASSOC),
            'requests' => $requestsStmt->fetchAll(PDO::FETCH_ASSOC),
        ]);
    }

    function requestCollaboration($json)
    {
        include "connection-pdo.php";
        $agentId = $this->requireAgent($conn);
        $json = json_decode($json, true);
        $inquiryId = is_array($json) ? filter_var($json['inquiryId'] ?? null, FILTER_VALIDATE_INT) : false;
        if (!$inquiryId) {
            jsonError('Choose a valid seller listing.', 422);
        }

        $leadStmt = $conn->prepare(
            "SELECT assigned_agent_id
             FROM public.client_inquiry
             WHERE client_inquiry_id = :inquiryId
               AND inquiry_kind = 'seller'
               AND approval_status = 'approved'"
        );
        $leadStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
        $leadStmt->execute();
        $primaryAgentId = $leadStmt->fetchColumn();
        if ($primaryAgentId === false) {
            jsonError('This approved seller listing is no longer available.', 404);
        }
        if ((int) $primaryAgentId === $agentId) {
            jsonError('You are already the assigned listing agent for this lead.', 409);
        }

        $stmt = $conn->prepare(
            "INSERT INTO public.listing_collaboration AS existing (client_inquiry_id, agent_id, status)
             VALUES (:inquiryId, :agentId, 'pending')
             ON CONFLICT (client_inquiry_id, agent_id)
             DO UPDATE SET status = 'pending', requested_at = CURRENT_TIMESTAMP,
                           decided_at = NULL, decided_by_user_id = NULL
             WHERE existing.status = 'rejected'"
        );
        $stmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
        $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        $stmt->execute();
        if ($stmt->rowCount() !== 1) {
            jsonError('A request is already pending or approved for this listing.', 409);
        }
        return json_encode(['success' => true]);
    }

    function respondToCollaboration($json)
    {
        include "connection-pdo.php";
        $agentId = $this->requireAgent($conn);
        $json = json_decode($json, true);
        $collaborationId = is_array($json) ? filter_var($json['collaborationId'] ?? null, FILTER_VALIDATE_INT) : false;
        $decision = is_array($json) ? ($json['decision'] ?? '') : '';
        if (!$collaborationId || !in_array($decision, ['approved', 'rejected'], true)) {
            jsonError('Choose a valid collaboration request and decision.', 422);
        }

        $stmt = $conn->prepare(
            "UPDATE public.listing_collaboration lc
             SET status = :decision,
                 decided_at = CURRENT_TIMESTAMP,
                 decided_by_user_id = :userId
             FROM public.client_inquiry ci
             WHERE lc.collaboration_id = :collaborationId
               AND ci.client_inquiry_id = lc.client_inquiry_id
               AND ci.assigned_agent_id = :agentId
               AND ci.approval_status = 'approved'
               AND lc.status = 'pending'"
        );
        $stmt->bindValue(':decision', $decision);
        $stmt->bindValue(':userId', (int) $_SESSION['user_id'], PDO::PARAM_INT);
        $stmt->bindValue(':collaborationId', $collaborationId, PDO::PARAM_INT);
        $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        $stmt->execute();
        if ($stmt->rowCount() !== 1) {
            jsonError('This request is no longer pending or is not assigned to you.', 409);
        }
        return json_encode(['success' => true, 'decision' => $decision]);
    }
}

$collaboration = new ListingCollaboration();
$operation = requestOperation();
switch ($operation) {
    case 'getData':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            jsonError('Use GET to load listing collaboration data.', 405);
        }
        try {
            echo $collaboration->getData();
        } catch (Throwable $e) {
            error_log('JAC Homes listing collaboration API error: ' . $e->getMessage());
            jsonError('Listing collaboration is temporarily unavailable.', 500);
        }
        break;
    case 'requestCollaboration':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonError('Use POST to request a listing collaboration.', 405);
        }
        requireTrustedOrigin();
        try {
            echo $collaboration->requestCollaboration(requestJson());
        } catch (Throwable $e) {
            error_log('JAC Homes listing collaboration request error: ' . $e->getMessage());
            jsonError('The collaboration request could not be saved.', 500);
        }
        break;
    case 'respondToCollaboration':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonError('Use POST to respond to a listing collaboration.', 405);
        }
        requireTrustedOrigin();
        try {
            echo $collaboration->respondToCollaboration(requestJson());
        } catch (Throwable $e) {
            error_log('JAC Homes listing collaboration decision error: ' . $e->getMessage());
            jsonError('The collaboration decision could not be saved.', 500);
        }
        break;
    default:
        jsonError('Invalid operation.', 400);
}
?>
