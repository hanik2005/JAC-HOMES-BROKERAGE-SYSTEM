<?php
require_once __DIR__ . "/common.php";

class Property
{
    function getPublicProperties()
    {
        include "connection-pdo.php";

        $sql = "SELECT
                    property_id,
                    property_code,
                    property_type,
                    property_name,
                    property_title,
                    description,
                    list_price,
                    bedrooms,
                    bathrooms,
                    floor_area,
                    lot_area,
                    COALESCE(NULLIF(city, ''), city_municipality, '') AS city,
                    COALESCE(province, '') AS province
                FROM public.property
                WHERE LOWER(approval_status) = 'approved'
                    AND LOWER(property_status) IN ('available', 'active')
                ORDER BY created_at DESC
                LIMIT 24";

        $stmt = $conn->prepare($sql);
        $stmt->execute();
        return json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }
}

$operation = '';
if ($_SERVER['REQUEST_METHOD'] == 'GET') {
    $operation = $_GET['operation'] ?? '';
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Use GET to load properties.']);
    exit;
}

$property = new Property();
switch ($operation) {
    case 'getPublicProperties':
        try {
            echo $property->getPublicProperties();
        } catch (Throwable $e) {
            error_log('JAC Homes properties API error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Property listings are temporarily unavailable.']);
        }
        break;
    default:
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid operation.']);
        break;
}
?>
