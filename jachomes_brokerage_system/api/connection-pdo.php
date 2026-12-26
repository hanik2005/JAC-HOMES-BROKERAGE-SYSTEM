<?php
$serverName = getenv('DB_HOST') ?: 'localhost';
$dbPort = getenv('DB_PORT') ?: '5432';
$dbusername = getenv('DB_USER') ?: 'postgres';
$dbpassword = getenv('DB_PASS') ?: '';
$dbname = getenv('DB_NAME') ?: 'jac_homes_realty';

// This project uses the PostgreSQL database restored from jac_homes_updated.sql.
try {
    $conn = new PDO(
        "pgsql:host=$serverName;port=$dbPort;dbname=$dbname",
        $dbusername,
        $dbpassword
    );
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    error_log('JAC Homes PostgreSQL connection failed: ' . $e->getMessage());
    throw $e;
}
?>
