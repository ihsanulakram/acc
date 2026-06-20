<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"), true);

if (!isset($data['batch_name']) || !isset($data['items']) || !is_array($data['items'])) {
    echo json_encode(["status" => "error", "message" => "Dữ liệu không hợp lệ"]);
    exit;
}

$batchName = $conn->real_escape_string($data['batch_name']);
$items = $data['items'];
$itemCount = count($items);

// 1. Create Batch
$sqlBatch = "INSERT INTO import_batches (batch_name, item_count) VALUES ('$batchName', $itemCount)";
if ($conn->query($sqlBatch) === TRUE) {
    $batchId = $conn->insert_id;

    // 2. Insert Items (Prepared Statement for speed & safety)
    $stmt = $conn->prepare("INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    
    foreach ($items as $item) {
        // Normalize basic data
        $itemid = $item['itemid'] ?? 0;
        $shopid = $item['shopid'] ?? 0;
        $name = $item['name'] ?? "Unknown";
        $image = $item['image'] ?? "";
        $price = $item['finalPrice'] ?? ($item['price'] ?? 0); // Ưu tiên giá đã tính toán
        $priceBefore = $item['price_before_discount'] ?? 0;
        $discount = $item['discount'] ?? "0";
        $sold = $item['sold'] ?? 0;
        $rawJson = json_encode($item, JSON_UNESCAPED_UNICODE);

        $stmt->bind_param("iiissiisss", $batchId, $itemid, $shopid, $name, $image, $price, $priceBefore, $discount, $sold, $rawJson);
        $stmt->execute();
    }

    echo json_encode(["status" => "success", "message" => "Đã lưu thành công $itemCount sản phẩm vào bộ sưu tập: $batchName"]);
} else {
    echo json_encode(["status" => "error", "message" => "Lỗi tạo batch: " . $conn->error]);
}

$conn->close();
?>
