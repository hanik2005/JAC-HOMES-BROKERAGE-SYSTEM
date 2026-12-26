<?php
require_once __DIR__ . "/config-cors.php";
include __DIR__ . "/session.php";

class User
{
    function login($json)
    {
        include "connection-pdo.php";

        $json = json_decode($json, true);
        $identity = trim($json['identity'] ?? '');
        $password = $json['password'] ?? '';

        if ($identity == '' || $password == '') {
            return json_encode([
                'success' => false,
                'message' => 'Enter your email or username and password.'
            ]);
        }

        $sql = "SELECT
                    u.user_id,
                    u.username,
                    u.password_hash,
                    TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS full_name,
                    u.email,
                    u.role_id,
                    u.account_status,
                    r.role_name
                FROM public.user_account u
                INNER JOIN public.role r
                    ON u.role_id = r.role_id
                WHERE (LOWER(u.username) = LOWER(:username)
                    OR LOWER(u.email) = LOWER(:email))
                AND LOWER(u.account_status) = 'active'
                LIMIT 1";

        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':username', $identity);
        $stmt->bindParam(':email', $identity);
        $stmt->execute();
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user['password_hash'])) {
            return json_encode([
                'success' => false,
                'message' => 'Invalid username or password.'
            ]);
        }

        $session = new Session();
        $session->saveSession($user);
        unset($user['password_hash'], $user['account_status']);

        return json_encode([
            'success' => true,
            'message' => 'Login successful.',
            'user' => $user
        ]);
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
    echo json_encode([
        'success' => false,
        'message' => 'Invalid request method.'
    ]);
    exit;
}

$user = new User();
try {
    switch ($operation) {
        case 'login':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                http_response_code(405);
                echo json_encode(['success' => false, 'message' => 'Use POST to sign in.']);
                break;
            }
            requireTrustedOrigin();
            echo $user->login($json);
            break;
        default:
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid operation.'
            ]);
            break;
    }
} catch (Throwable $e) {
    error_log('JAC Homes authentication API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'The sign-in service is temporarily unavailable.'
    ]);
}
?>
