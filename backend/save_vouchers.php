<?php
/**
 * Save Vouchers API - v6 OPTIMIZED
 * Tối ưu hiệu suất: Batch insert, remove ALTER TABLE spam
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/db_connect.php';

// KHÔNG chạy ALTER TABLE mỗi request - đã có sẵn trong DB rồi
// Nếu cần migrate, chạy riêng 1 lần

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || !isset($data['vouchers'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid data']);
    exit;
}

$vouchers = $data['vouchers'];
$fileId = isset($data['file_id']) ? intval($data['file_id']) : null;

if (empty($vouchers)) {
    echo json_encode(['success' => true, 'saved' => 0, 'updated' => 0]);
    exit;
}

// 1. Lấy tất cả codes cần xử lý
$codes = [];
foreach ($vouchers as $v) {
    if (!empty($v['code'])) {
        $codes[] = $conn->real_escape_string($v['code']);
    }
}

if (empty($codes)) {
    echo json_encode(['success' => true, 'saved' => 0, 'updated' => 0]);
    exit;
}

// 2. Query 1 lần để biết code nào đã tồn tại
$codesStr = "'" . implode("','", $codes) . "'";
$existingCodes = [];
$result = $conn->query("SELECT code FROM vouchers WHERE code IN ($codesStr)");
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $existingCodes[$row['code']] = true;
    }
}

// 3. Chuẩn bị batch INSERT và UPDATE
$insertValues = [];
$updateQueries = [];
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
    $category_id = isset($v['category_id']) ? $conn->real_escape_string($v['category_id']) : '';
    
    $item_ids = '';
    if (!empty($v['item_ids'])) {
        $item_ids = is_array($v['item_ids']) ? json_encode($v['item_ids']) : $conn->real_escape_string($v['item_ids']);
    }
    
    $max_discount = isset($v['max_discount']) ? intval($v['max_discount']) : (isset($v['max_price']) ? intval($v['max_price']) : 0);
    $discount_percentage = isset($v['discount_percentage']) ? intval($v['discount_percentage']) : 0;
    $discount_amount = isset($v['discount_amount']) ? intval($v['discount_amount']) : 0;
    $min_basket_price = isset($v['min_basket_price']) ? intval($v['min_basket_price']) : 0;
    $voucher_name = isset($v['voucher_name']) ? $conn->real_escape_string(substr($v['voucher_name'], 0, 255)) : '';
    $end_time = isset($v['end_time']) ? intval($v['end_time']) : 0;
    $raw_voucher_type = isset($v['raw_voucher_type']) ? intval($v['raw_voucher_type']) : 0;
    $raw_reward_type = isset($v['raw_reward_type']) ? intval($v['raw_reward_type']) : 0;
    $save_link = isset($v['save_link']) ? $conn->real_escape_string($v['save_link']) : '';
    $is_pinned = isset($v['is_pinned']) ? intval($v['is_pinned']) : 0;
    
    // Auto-detect voucher type
    if (!empty($shop_id)) {
        $voucher_source = 'seller';
        if ($voucher_type == 'platform') $voucher_type = 'shop';
    }
    if (!empty($item_ids)) {
        $voucher_type = 'product';
        $voucher_source = 'seller';
    }
    
    $fileIdValue = $fileId ? $fileId : "NULL";
    
    if (isset($existingCodes[$v['code']])) {
        // UPDATE - Gom lại thành 1 multi-update sau
        $updated++;
        $pinnedUpdate = ($is_pinned > 0) ? ", is_pinned = $is_pinned" : "";
        $saveLinkUpdate = !empty($save_link) ? ", save_link = '$save_link'" : "";
        $updateQueries[] = "UPDATE vouchers SET 
            discount = '$discount',
            min_spend = '$min_spend',
            reward_type = '$reward_type',
            source = '$source',
            shop_id = '$shop_id',
            voucher_type = '$voucher_type',
            voucher_source = '$voucher_source',
            category_id = '$category_id',
            item_ids = '$item_ids',
            max_discount = $max_discount,
            discount_percentage = $discount_percentage,
            discount_amount = $discount_amount,
            min_basket_price = $min_basket_price,
            voucher_name = '$voucher_name',
            end_time = $end_time,
            raw_voucher_type = $raw_voucher_type,
            raw_reward_type = $raw_reward_type" .
            $saveLinkUpdate .
            $pinnedUpdate .
            ($fileId ? ", file_id = $fileId" : "") .
            " WHERE code = '$code'";
    } else {
        // INSERT - Gom vào batch
        $saved++;
        $insertValues[] = "('$code', '$discount', '$min_spend', '$reward_type', '$source', '$shop_id',
            '$voucher_type', '$voucher_source', '$category_id', '$item_ids',
            $max_discount, $discount_percentage, $discount_amount, $min_basket_price,
            '$voucher_name', $end_time, $raw_voucher_type, $raw_reward_type, $fileIdValue,
            '$save_link', $is_pinned)";
    }
}

// 4. Thực hiện BATCH INSERT (1 query cho tất cả insert)
if (!empty($insertValues)) {
    // Chia thành chunks của 100 để tránh query quá lớn
    $chunks = array_chunk($insertValues, 100);
    foreach ($chunks as $chunk) {
        $sql = "INSERT INTO vouchers (
            code, discount, min_spend, reward_type, source, shop_id,
            voucher_type, voucher_source, category_id, item_ids,
            max_discount, discount_percentage, discount_amount, min_basket_price,
            voucher_name, end_time, raw_voucher_type, raw_reward_type, file_id,
            save_link, is_pinned
        ) VALUES " . implode(",\n", $chunk);
        
        if (!$conn->query($sql)) {
            $errors[] = "Batch insert error: " . $conn->error;
        }
    }
}

// 5. Thực hiện UPDATE (vẫn phải từng query, nhưng đã bỏ SELECT riêng)
// Dùng multi_query để gửi nhiều UPDATE cùng lúc
if (!empty($updateQueries)) {
    // Chia thành chunks để tránh quá tải
    $chunks = array_chunk($updateQueries, 50);
    foreach ($chunks as $chunk) {
        $multiSql = implode("; ", $chunk);
        if ($conn->multi_query($multiSql)) {
            // Consume all results
            while ($conn->next_result()) {
                if ($result = $conn->store_result()) {
                    $result->free();
                }
            }
        } else {
            $errors[] = "Multi-update error: " . $conn->error;
        }
    }
}

$conn->close();

echo json_encode([
    'success' => true,
    'saved' => $saved,
    'updated' => $updated,
    'file_id' => $fileId,
    'total_processed' => $saved + $updated,
    'errors' => $errors
]);
