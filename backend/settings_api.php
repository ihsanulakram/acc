<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Cache-Control: post-check=0, pre-check=0", false);
header("Pragma: no-cache");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

// AUTO FIX: Ensure setting_value is TEXT to handle long links
// This runs once per request but is lightweight enough
$conn->query("ALTER TABLE app_settings MODIFY setting_value TEXT");

$action = $_GET['action'] ?? '';

if ($action === 'get_settings') {
    $sql = "SELECT * FROM app_settings";
    $result = $conn->query($sql);

    // DEBUGGING: Return SQL error if fails
    if (!$result) {
        die(json_encode(["status" => "error", "message" => "SQL Error: " . $conn->error]));
    }

    $settings = [];
    while ($row = $result->fetch_assoc()) {
        $settings[$row['setting_key']] = $row['setting_value'];
    }
    echo json_encode(["status" => "success", "data" => $settings]);

} elseif ($action === 'get_public_settings') {
    $sql = "SELECT * FROM app_settings WHERE setting_key IN ('public_batch_id')";
    $result = $conn->query($sql);
    $settings = [];
    while ($row = $result->fetch_assoc()) {
        $settings[$row['setting_key']] = $row['setting_value'];
    }
    echo json_encode(["status" => "success", "data" => $settings]);

} elseif ($action === 'save_settings') {
    $input = json_decode(file_get_contents("php://input"), true);
    if (!$input) {
        echo json_encode(["status" => "error", "message" => "Invalid JSON"]);
        exit;
    }

    foreach ($input as $key => $value) {
        $stmt = $conn->prepare("UPDATE app_settings SET setting_value = ? WHERE setting_key = ?");
        $stmt->bind_param("ss", $value, $key);
        $stmt->execute();
        
        // If update failed (e.g. key doesn't exist), try insert
        if ($stmt->affected_rows == 0) {
            $stmtInsert = $conn->prepare("INSERT IGNORE INTO app_settings (setting_key, setting_value) VALUES (?, ?)");
            $stmtInsert->bind_param("ss", $key, $value);
            $stmtInsert->execute();
        }
    }
    echo json_encode(["status" => "success", "message" => "Đã lưu cài đặt"]);
} else {
    echo json_encode(["status" => "error", "message" => "Invalid action"]);
}

$conn->close();
?>
