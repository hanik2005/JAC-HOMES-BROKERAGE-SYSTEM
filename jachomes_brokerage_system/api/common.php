<?php
require_once __DIR__ . "/config-cors.php";

function startAppSession()
{
    if (session_status() == PHP_SESSION_NONE) {
        session_name('JAC_HOMES_SESSION');
        session_start();
    }
}

function requestJson()
{
    if ($_SERVER['REQUEST_METHOD'] == 'GET') {
        return isset($_GET['json']) ? $_GET['json'] : '';
    }

    if ($_SERVER['REQUEST_METHOD'] == 'POST') {
        return isset($_POST['json']) ? $_POST['json'] : '';
    }

    return '';
}

function requestOperation()
{
    if ($_SERVER['REQUEST_METHOD'] == 'GET') {
        return $_GET['operation'] ?? '';
    }

    if ($_SERVER['REQUEST_METHOD'] == 'POST') {
        return $_POST['operation'] ?? '';
    }

    return '';
}

function jsonError($message, $status = 400)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => $message
    ]);
    exit;
}

function requireTrustedOrigin()
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $originParts = parse_url($origin);
    $originHost = strtolower(trim(is_array($originParts) ? ($originParts['host'] ?? '') : '', '[]'));
    $originScheme = strtolower(is_array($originParts) ? ($originParts['scheme'] ?? '') : '');
    $isLocalhost = in_array($originHost, ['localhost', '127.0.0.1', '::1'], true);
    $isIpAddress = filter_var($originHost, FILTER_VALIDATE_IP) !== false;

    if (!in_array($originScheme, ['http', 'https'], true) || (!$isLocalhost && !$isIpAddress)) {
        jsonError('This request origin is not allowed.', 403);
    }
}

function requireSignedIn($conn = null)
{
    startAppSession();
    if (!isset($_SESSION['user_id'])) {
        jsonError('Please sign in to use the JAC Homes brokerage system.', 401);
    }

    if ($conn === null) {
        include __DIR__ . '/connection-pdo.php';
    }
    $stmt = $conn->prepare(
        "SELECT account_status FROM public.user_account WHERE user_id = :userId"
    );
    $stmt->bindParam(':userId', $_SESSION['user_id'], PDO::PARAM_INT);
    $stmt->execute();
    $accountStatus = $stmt->fetchColumn();

    if (!$accountStatus || strtolower((string) $accountStatus) != 'active') {
        $_SESSION = [];
        session_destroy();
        jsonError('This staff account is no longer active. Please sign in again.', 401);
    }
}

function currentStaffRole($conn)
{
    startAppSession();
    $stmt = $conn->prepare(
        "SELECT r.role_name
         FROM public.user_account u
         INNER JOIN public.role r ON r.role_id = u.role_id
         WHERE u.user_id = :userId"
    );
    $stmt->bindParam(':userId', $_SESSION['user_id'], PDO::PARAM_INT);
    $stmt->execute();
    return strtolower(trim((string) $stmt->fetchColumn()));
}

function isBrokerRoleName($roleName)
{
    return in_array(strtolower(trim((string) $roleName)), [
        'administrator',
        'admin',
        'broker',
        'broker administrator'
    ], true);
}

function isSalesAgentRoleName($roleName)
{
    $roleName = strtolower(trim((string) $roleName));
    return strpos($roleName, 'sales') !== false && strpos($roleName, 'agent') !== false;
}

function isAccountingRoleName($roleName)
{
    $roleName = strtolower(trim((string) $roleName));
    return strpos($roleName, 'accounting') !== false || strpos($roleName, 'voucher') !== false;
}

function requireInquiryStaff($conn)
{
    requireSignedIn($conn);
    $roleName = currentStaffRole($conn);
    if (!isBrokerRoleName($roleName) && !isSalesAgentRoleName($roleName)) {
        jsonError('This account does not have access to the brokerage workspace.', 403);
    }
    return $roleName;
}

function requirePaymentStaff($conn)
{
    requireSignedIn($conn);
    $roleName = currentStaffRole($conn);
    if (!isBrokerRoleName($roleName) && !isSalesAgentRoleName($roleName) && !isAccountingRoleName($roleName)) {
        jsonError('This account does not have access to payment schedules.', 403);
    }
    return $roleName;
}

function requireAccountingOfficer($conn)
{
    requireSignedIn($conn);
    $roleName = currentStaffRole($conn);
    if (!isAccountingRoleName($roleName)) {
        jsonError('Only the Accounting Officer can record buyer installment payments.', 403);
    }
    return $roleName;
}

function requireBroker($conn)
{
    requireSignedIn($conn);
    if (!isBrokerRoleName(currentStaffRole($conn))) {
        jsonError('Only the broker can approve or reject inquiries.', 403);
    }
}

function currentAgentId($conn)
{
    startAppSession();
    $stmt = $conn->prepare(
        "SELECT agent_id
         FROM public.agent
         WHERE user_id = :userId AND LOWER(agent_status) = 'active'
         LIMIT 1"
    );
    $stmt->bindParam(':userId', $_SESSION['user_id'], PDO::PARAM_INT);
    $stmt->execute();
    $agentId = $stmt->fetchColumn();
    return $agentId === false ? null : (int) $agentId;
}
?>
