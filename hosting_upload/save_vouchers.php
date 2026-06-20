<?php
/**
 * Save Vouchers API - v4 With File Linking
 * Vouchers are linked to source file for cascade delete
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/db_connect.php';

// Add file_id column if not exists
$conn->query("ALTER TABLE vouchers ADD COLUMN file_id INT DEFAULT NULL");

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || !isset($data['vouchers'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid data']);
    exit;
}

$vouchers = $data['vouchers'];
$fileId = isset($data['file_id']) ? intval($data['file_id']) : null;
$saved = 0;
$updated = 0;
$errors = [];

foreach ($vouchers as $v) {
    if (empty($v['code'])) continue;
    
    $code = $conn->real_escape_string($v['code']);
    $discount = isset($v['discount']) ? $conn->real_escape_string($v['discount']) : '';
    $min_spend = isset($v['min_spend']) ? $conn->real_escape_string($v['min_spend']) : '';
    $reward_type = isset($v['reward_type']) ? $conn->real_escape_string($v['reward_type']) : '';
    $source = isset($v['source']) ? $conn->real_escape_string($v['source']) : 'Manual';
    $shop_id = isset($v['shop_id']) ? $conn->real_escape_string($v['shop_id']) : '';
    $voucher_type = isset($v['voucher_type']) ? $conn->real_escape_string($v['voucher_type']) : 'platform';
    $voucher_source = isset($v['voucher_source']) ? $conn->real_escape_string($v['voucher_source']) : 'shopee';
    
    // Auto-detect
    if (!empty($shop_id)) {
        $voucher_source = 'seller';
        if ($voucher_type == 'platform') $voucher_type = 'shop';
    }
    
    // Check if exists
    $check = $conn->query("SELECT id FROM vouchers WHERE code = '$code'");
    
    if ($check && $check->num_rows > 0) {
        // Update existing
        $fileIdSQL = $fileId ? ", file_id = $fileId" : "";
        $sql = "UPDATE vouchers SET 
                discount = '$discount',
                min_spend = '$min_spend',
                reward_type = '$reward_type',
                source = '$source',
                shop_id = '$shop_id',
                voucher_type = '$voucher_type'
                $fileIdSQL
                WHERE code = '$code'";
        
        if ($conn->query($sql)) {
            $updated++;
        } else {
            $errors[] = "Update failed for $code";
        }
    } else {
        // Insert new with file_id
        $fileIdValue = $fileId ? $fileId : "NULL";
        $sql = "INSERT INTO vouchers (code, discount, min_spend, reward_type, source, shop_id, voucher_type, file_id) 
                VALUES ('$code', '$discount', '$min_spend', '$reward_type', '$source', '$shop_id', '$voucher_type', $fileIdValue)";
        
        if ($conn->query($sql)) {
            $saved++;
        } else {
            $errors[] = "Insert failed for $code";
        }
    }
}

$conn->close();

echo json_encode([
    'success' => true,
    'saved' => $saved,
    'updated' => $updated,
    'file_id' => $fileId,
    'errors' => $errors
]);
