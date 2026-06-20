<?php
/**
 * Update Single Voucher API
 * PUT/POST /update_voucher.php
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/db_connect.php';

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || !isset($data['id'])) {
    echo json_encode(['success' => false, 'message' => 'ID is required']);
    exit;
}

$id = intval($data['id']);

// Build UPDATE query dynamically
$updates = [];
$allowedFields = ['code', 'discount', 'min_spend', 'reward_type', 'source', 'shop_id', 'voucher_type', 'category', 'expires_at'];

foreach ($allowedFields as $field) {
    if (isset($data[$field])) {
        $value = $conn->real_escape_string($data[$field]);
        $updates[] = "$field = '$value'";
    }
}

if (empty($updates)) {
    echo json_encode(['success' => false, 'message' => 'No fields to update']);
    exit;
}

$sql = "UPDATE vouchers SET " . implode(', ', $updates) . " WHERE id = $id";

if ($conn->query($sql)) {
    echo json_encode([
        'success' => true,
        'message' => 'Voucher updated successfully',
        'affected_rows' => $conn->affected_rows
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Update failed: ' . $conn->error
    ]);
}

$conn->close();
