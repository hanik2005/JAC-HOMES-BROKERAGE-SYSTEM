<?php
require_once __DIR__ . "/common.php";

class Example
{
    function checkConnection()
    {
        include "connection-pdo.php";
        $stmt = $conn->prepare('SELECT 1');
        $stmt->execute();
        return json_encode([
            'connected' => (bool) $stmt->fetchColumn(),
            'driver' => 'PostgreSQL'
        ]);
    }
}

if ($_SERVER['REQUEST_METHOD'] == 'GET') {
    $operation = $_GET['operation'] ?? '';
} else {
    http_response_code(405);
    echo json_encode(['connected' => false, 'message' => 'Use GET to check the connection.']);
    exit;
}

$example = new Example();
switch ($operation) {
    case 'checkConnection':
        try {
            echo $example->checkConnection();
        } catch (Throwable $e) {
            error_log('JAC Homes connection check failed: ' . $e->getMessage());
            http_response_code(503);
            echo json_encode(['connected' => false, 'message' => 'Database connection failed.']);
        }
        break;
    default:
        http_response_code(400);
        echo json_encode(['connected' => false, 'message' => 'Invalid operation.']);
        break;
}
?>
