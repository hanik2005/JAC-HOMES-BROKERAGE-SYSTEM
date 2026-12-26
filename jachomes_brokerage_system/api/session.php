<?php
require_once __DIR__ . "/common.php";
startAppSession();

class Session
{
    function saveSession($user)
    {
        session_regenerate_id(true);

        $_SESSION['user_id'] = (int) $user['user_id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['full_name'] = $user['full_name'];
        $_SESSION['email'] = $user['email'];
        $_SESSION['role_id'] = (int) $user['role_id'];
        $_SESSION['role_name'] = $user['role_name'];
    }

    function getUserId()
    {
        return isset($_SESSION['user_id']) ? $_SESSION['user_id'] : null;
    }

    function getSession()
    {
        if (!isset($_SESSION['user_id'])) {
            return json_encode([
                'success' => false,
                'message' => 'Not logged in',
                'user' => null
            ]);
        }

        return json_encode([
            'success' => true,
            'user' => [
                'user_id' => $_SESSION['user_id'],
                'username' => $_SESSION['username'],
                'full_name' => $_SESSION['full_name'],
                'email' => $_SESSION['email'],
                'role_id' => $_SESSION['role_id'],
                'role_name' => $_SESSION['role_name']
            ]
        ]);
    }

    function logout()
    {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $cookie = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $cookie['path'],
                'domain' => $cookie['domain'],
                'secure' => $cookie['secure'],
                'httponly' => $cookie['httponly'],
                'samesite' => 'Lax'
            ]);
        }
        session_destroy();

        return json_encode([
            'success' => true,
            'message' => 'Logged out'
        ]);
    }
}

if (basename($_SERVER['SCRIPT_FILENAME']) == basename(__FILE__)) {
    $operation = '';
    if ($_SERVER['REQUEST_METHOD'] == 'GET') {
        $operation = $_GET['operation'] ?? '';
    } else if ($_SERVER['REQUEST_METHOD'] == 'POST') {
        $operation = $_POST['operation'] ?? '';
    }

    $session = new Session();
    switch ($operation) {
        case 'getSession':
            if ($_SERVER['REQUEST_METHOD'] != 'GET') {
                http_response_code(405);
                echo json_encode(['success' => false, 'message' => 'Use GET to check the session.']);
                break;
            }
            echo $session->getSession();
            break;
        case 'logout':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                http_response_code(405);
                echo json_encode(['success' => false, 'message' => 'Use POST to log out.']);
                break;
            }
            requireTrustedOrigin();
            echo $session->logout();
            break;
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid operation.']);
            break;
    }
}
?>
