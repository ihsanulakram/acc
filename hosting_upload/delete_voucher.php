<?php
/**
 * Delete Voucher API
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/db_connect.php';

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || !isset($data['code'])) {
    echo json_encode(['success' => false, 'message' => 'Missing code']);
    exit;
}

$code = $conn->real_escape_string($data['code']);

$sql = "DELETE FROM vouchers WHERE code = '$code'";

if ($conn->query($sql)) {
    echo json_encode([
        'success' => true,
        'message' => 'Voucher deleted',
        'affected' => $conn->affected_rows
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Failed to delete: ' . $conn->error
    ]);
}

$conn->close();
