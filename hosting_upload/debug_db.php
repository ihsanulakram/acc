<?php
header('Content-Type: application/json');
$host = "localhost";
$user = "root";
$pass = ""; 
$db   = "shopee_hunter_db";

$response = [];

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    $response['error'] = "Connection failed: " . $conn->connect_error;
    echo json_encode($response);
    exit;
}

$response['connected_to'] = $db;
$response['host_info'] = $conn->host_info;

// List Tables
$tables = [];
$result = $conn->query("SHOW TABLES");
if ($result) {
    while ($row = $result->fetch_array()) {
        $tables[] = $row[0];
    }
}
$response['tables'] = $tables;

// Check Specific Table
$check = $conn->query("SELECT count(*) as total FROM app_settings");
if ($check) {
    $row = $check->fetch_assoc();
    $response['app_settings_row_count'] = $row['total'];
} else {
    $response['app_settings_check_error'] = $conn->error;
}

// Create if missing
if (!in_array('app_settings', $tables)) {
    $sql = "CREATE TABLE IF NOT EXISTS `app_settings` (
        `setting_key` varchar(50) NOT NULL,
        `setting_value` longtext,
        PRIMARY KEY (`setting_key`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    
    if ($conn->query($sql) === TRUE) {
        $response['create_table_status'] = "Created successfully";
    } else {
        $response['create_table_status'] = "Failed: " . $conn->error;
    }
} else {
    $response['create_table_status'] = "Already exists";
}

echo json_encode($response, JSON_PRETTY_PRINT);
$conn->close();
?>
