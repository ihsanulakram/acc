<?php
/**
 * Save Cookies API - Receives cookies from bookmarklet
 * With proper CORS headers for cross-origin requests
 */

// CORS Headers - Allow requests from affiliate.shopee.co.id
header("Access-Control-Allow-Origin: https://affiliate.shopee.co.id");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require 'db_connect.php';

$input = json_decode(file_get_contents("php://input"), true);

if (!$input || $input['action'] !== 'save_aff_config') {
    echo json_encode(['success' => false, 'error' => 'Invalid request']);
    exit;
}

$cookies = $input['cookies'] ?? [];
$headers = $input['headers'] ?? [];
$timestamp = $input['timestamp'] ?? time();

if (empty($cookies)) {
    echo json_encode(['success' => false, 'error' => 'No cookies provided']);
    exit;
}

// Save to database
$cookiesJson = json_encode($cookies);
$headersJson = json_encode($headers);

// Update or insert cookies
$stmt = $conn->prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");

$key1 = 'aff_cookies';
$stmt->bind_param("sss", $key1, $cookiesJson, $cookiesJson);
$stmt->execute();

$key2 = 'aff_headers';
$stmt->bind_param("sss", $key2, $headersJson, $headersJson);
$stmt->execute();

// Save timestamp
$key3 = 'aff_cookies_updated';
$timestampStr = date('Y-m-d H:i:s', $timestamp / 1000);
$stmt->bind_param("sss", $key3, $timestampStr, $timestampStr);
$stmt->execute();

$stmt->close();
$conn->close();

echo json_encode([
    'success' => true,
    'message' => 'Cookies saved successfully',
    'cookies_count' => count($cookies),
    'headers_count' => count($headers)
]);
?>
