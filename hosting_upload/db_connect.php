<?php
/**
 * Database Connection - HOSTING VERSION
 * Đã cấu hình cho hosting vuvumiu.uk
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// ===== THÔNG TIN DATABASE HOSTING =====
$host = "localhost";
$user = "vuvumiuu_admin";           // User từ phpMyAdmin
$pass = "Vuvumiune";                // Password của bạn
$db   = "vuvumiuu_shopee_hunter_db"; // Tên database

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    die(json_encode([
        "success" => false, 
        "message" => "Database connection failed: " . $conn->connect_error
    ]));
}

$conn->set_charset("utf8mb4");
?>
