<?php
/**
 * Save Products API - v2 OPTIMIZED
 * Tối ưu: Batch INSERT thay vì từng item một
 */
error_reporting(E_ALL);
ini_set('display_errors', 0);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

try {
    require 'db_connect.php';
    
    $input = file_get_contents("php://input");
    $data = json_decode($input, true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        echo json_encode(["status" => "error", "message" => "Invalid JSON: " . json_last_error_msg()]);
        exit;
    }
    
    if (!isset($data['batch_name']) || !isset($data['items']) || !is_array($data['items'])) {
        echo json_encode(["status" => "error", "message" => "Dữ liệu không hợp lệ"]);
        exit;
    }
    
    $batchName = $conn->real_escape_string($data['batch_name']);
    $items = $data['items'];
    $itemCount = count($items);
    
    if ($itemCount === 0) {
        echo json_encode(["status" => "error", "message" => "Không có sản phẩm nào"]);
        exit;
    }
    
    // 1. Create Batch
    $sqlBatch = "INSERT INTO import_batches (batch_name, item_count) VALUES ('$batchName', $itemCount)";
    if ($conn->query($sqlBatch) !== TRUE) {
        echo json_encode(["status" => "error", "message" => "Lỗi tạo batch: " . $conn->error]);
        exit;
    }
    $batchId = $conn->insert_id;
    
    // 2. BATCH INSERT - Chia thành chunks để tránh query quá lớn
    $chunkSize = 50; // Giảm xuống 50 để tránh query quá lớn
    $chunks = array_chunk($items, $chunkSize);
    $insertedCount = 0;
    
    foreach ($chunks as $chunk) {
        $values = [];
        
        foreach ($chunk as $item) {
            $itemid = intval($item['itemid'] ?? 0);
            $shopid = intval($item['shopid'] ?? 0);
            $name = $conn->real_escape_string(substr($item['name'] ?? "Unknown", 0, 255));
            $image = $conn->real_escape_string($item['image'] ?? "");
            $price = intval($item['finalPrice'] ?? ($item['price'] ?? 0));
            $priceBefore = intval($item['price_before_discount'] ?? 0);
            $discount = $conn->real_escape_string($item['discount'] ?? "0");
            $sold = intval($item['sold'] ?? 0);
            $rawJson = $conn->real_escape_string(json_encode($item, JSON_UNESCAPED_UNICODE));
            
            $values[] = "($batchId, $itemid, $shopid, '$name', '$image', $price, $priceBefore, '$discount', $sold, '$rawJson')";
        }
        
        if (!empty($values)) {
            $sql = "INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data) VALUES " . implode(",", $values);
            
            if ($conn->query($sql)) {
                $insertedCount += count($chunk);
            } else {
                // Nếu batch insert thất bại, thử insert từng item
                foreach ($chunk as $item) {
                    $itemid = intval($item['itemid'] ?? 0);
                    $shopid = intval($item['shopid'] ?? 0);
                    $name = $conn->real_escape_string(substr($item['name'] ?? "Unknown", 0, 255));
                    $image = $conn->real_escape_string($item['image'] ?? "");
                    $price = intval($item['finalPrice'] ?? ($item['price'] ?? 0));
                    $priceBefore = intval($item['price_before_discount'] ?? 0);
                    $discount = $conn->real_escape_string($item['discount'] ?? "0");
                    $sold = intval($item['sold'] ?? 0);
                    $rawJson = $conn->real_escape_string(json_encode($item, JSON_UNESCAPED_UNICODE));
                    
                    $singleSql = "INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data) 
                                  VALUES ($batchId, $itemid, $shopid, '$name', '$image', $price, $priceBefore, '$discount', $sold, '$rawJson')";
                    if ($conn->query($singleSql)) {
                        $insertedCount++;
                    }
                }
            }
        }
    }
    
    $conn->close();
    
    echo json_encode([
        "status" => "success", 
        "message" => "Đã lưu thành công $insertedCount sản phẩm vào bộ sưu tập: $batchName",
        "batch_id" => $batchId,
        "count" => $insertedCount
    ]);
    
} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => "Exception: " . $e->getMessage()]);
}
?>
