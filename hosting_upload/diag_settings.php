<?php
require 'db_connect.php';
header('Content-Type: application/json');

$response = [];

// 1. Check Table Exists
$checkTable = $conn->query("SHOW TABLES LIKE 'app_settings'");
if ($checkTable->num_rows == 0) {
    $response['table_status'] = "MISSING";
    // Attempt to create it
    require 'init_settings.php';
    $response['recreate_attempt'] = "Ran init_settings.php";
} else {
    $response['table_status'] = "EXISTS";
}

// 2. Dump Content
$sql = "SELECT * FROM app_settings";
$result = $conn->query($sql);
$data = [];
if ($result) {
    while($row = $result->fetch_assoc()) {
        $data[$row['setting_key']] = $row['setting_value'];
    }
    $response['data'] = $data;
} else {
    $response['error'] = $conn->error;
}

echo json_encode($response, JSON_PRETTY_PRINT);
?>
