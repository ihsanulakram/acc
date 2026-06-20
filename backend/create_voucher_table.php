<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

// Create Table for Vouchers
$sql = "CREATE TABLE IF NOT EXISTS shop_vouchers (
    id INT(11) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    shop_id VARCHAR(50) NOT NULL,
    code VARCHAR(50) NOT NULL,
    discount VARCHAR(100),
    min_spend VARCHAR(100),
    start_time VARCHAR(20),
    end_time VARCHAR(20),
    usage_limit INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_voucher (shop_id, code)
)";

if ($conn->query($sql) === TRUE) {
    echo json_encode(["status" => "success", "message" => "Table 'shop_vouchers' created/checked successfully."]);
} else {
    echo json_encode(["status" => "error", "message" => "Error creating table: " . $conn->error]);
}

$conn->close();
?>
