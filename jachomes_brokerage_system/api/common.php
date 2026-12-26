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
        jsonError('Please sign in to use the inquiry desk.', 401);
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
?>
