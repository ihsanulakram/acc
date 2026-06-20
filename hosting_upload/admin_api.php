<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, GET, DELETE");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$action = $_GET['action'] ?? '';
$data = json_decode(file_get_contents("php://input"), true);

if ($action === 'list_users') {
    $sql = "SELECT id, username, rank FROM users";
    $result = $conn->query($sql);
    $users = [];
    while($row = $result->fetch_assoc()) $users[] = $row;
    echo json_encode(["status" => "success", "data" => $users]);
}
elseif ($action === 'delete_user') {
    $id = intval($_GET['id']);
    if ($id == 1) { 
        echo json_encode(["status" => "error", "message" => "Không thể xóa Admin gốc!"]);
    } else {
        $conn->query("DELETE FROM users WHERE id = $id");
        echo json_encode(["status" => "success", "message" => "Đã xóa thành viên"]);
    }
}
elseif ($action === 'add_user') {
   $username = $conn->real_escape_string($data['username']);
   $password = $conn->real_escape_string($data['password']);
   $rank = $conn->real_escape_string($data['rank']);
   
   $sql = "INSERT INTO users (username, password, rank) VALUES ('$username', '$password', '$rank')";
   if ($conn->query($sql)) {
       echo json_encode(["status" => "success", "message" => "Đã thêm thành viên"]);
   } else {
       echo json_encode(["status" => "error", "message" => "Lỗi: " . $conn->error]);
   }
}
// --- BATCH MANAGEMENT ---
elseif ($action === 'delete_batch') {
    $id = intval($_GET['id']);
    $conn->query("DELETE FROM import_batches WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "Đã xóa bộ sưu tập"]);
}
elseif ($action === 'update_batch') {
    $id = intval($data['id']);
    $newName = $conn->real_escape_string($data['name']);
    $conn->query("UPDATE import_batches SET batch_name = '$newName' WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "Đã đổi tên batch"]);
}
elseif ($action === 'set_public_batch') {
    $id = intval($data['id']);
    // Reset all to 0
    $conn->query("UPDATE import_batches SET is_public = 0");
    // Set target to 1
    $conn->query("UPDATE import_batches SET is_public = 1 WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "Đã thay đổi hiển thị công khai!"]);
}
// --- PRODUCT MANAGEMENT ---
elseif ($action === 'get_batch_products') {
    $batchId = intval($_GET['batch_id']);
    // Select specific fields for table view to be lighter
    $sql = "SELECT id, name, price, sold, image, discount FROM stored_products WHERE batch_id = $batchId";
    $result = $conn->query($sql);
    $items = [];
    while($row = $result->fetch_assoc()) $items[] = $row;
    echo json_encode(["status" => "success", "data" => $items]);
}
elseif ($action === 'delete_product') {
    $id = intval($_GET['id']);
    $conn->query("DELETE FROM stored_products WHERE id = $id");
    
    // Update count in batch
    $batchId = intval($_GET['batch_id']);
    $conn->query("UPDATE import_batches SET item_count = item_count - 1 WHERE id = $batchId");
    
    echo json_encode(["status" => "success", "message" => "Đã xóa sản phẩm"]);
}
elseif ($action === 'update_product') {
    $id = intval($data['id']);
    $name = $conn->real_escape_string($data['name']);
    $price = intval($data['price']);
    $sold = intval($data['sold']);
    // Note: We update the main columns, but 'raw_data' JSON remains unchanged for simplicity
    // If strict consistency is needed, we should also parse and update raw_data
    
    
    
    $sql = "UPDATE stored_products SET name = '$name', price = $price, sold = $sold WHERE id = $id";
    if ($conn->query($sql)) {
        echo json_encode(["status" => "success", "message" => "Đã cập nhật sản phẩm"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi cập nhật"]);
    }
}
elseif ($action === 'replace_batch_data') {
    $batchId = intval($data['batch_id']);
    $items = $data['items'];
    
    if ($batchId <= 0 || !is_array($items)) {
         echo json_encode(["status" => "error", "message" => "Dữ liệu sai (Batch ID hoặc Items thiếu)"]);
         exit;
    }

    // 1. Clear old data
    $conn->query("DELETE FROM stored_products WHERE batch_id = $batchId");

    // 2. Insert new data
    $stmt = $conn->prepare("INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    
    $count = 0;
    foreach ($items as $item) {
        $itemid = $item['itemid'] ?? 0;
        $shopid = $item['shopid'] ?? 0;
        $name = $item['name'] ?? "Unknown";
        $image = $item['image'] ?? "";
        $price = $item['finalPrice'] ?? ($item['price'] ?? 0);
        $priceBefore = $item['price_before_discount'] ?? 0;
        $discount = $item['discount'] ?? "0";
        $sold = $item['sold'] ?? 0;
        $rawJson = json_encode($item, JSON_UNESCAPED_UNICODE);

        $stmt->bind_param("iiissiisss", $batchId, $itemid, $shopid, $name, $image, $price, $priceBefore, $discount, $sold, $rawJson);
        $stmt->execute();
        $count++;
    }
    
    // 3. Update count
    $conn->query("UPDATE import_batches SET item_count = $count WHERE id = $batchId");
    echo json_encode(["status" => "success", "message" => "Đã thay thế dữ liệu: $count sản phẩm mới."]);
}
elseif ($action === 'replace_batch_data') {
    $batchId = intval($data['batch_id']);
    $items = $data['items'];
    
    if ($batchId <= 0 || !is_array($items)) {
         echo json_encode(["status" => "error", "message" => "Dữ liệu sai (Batch ID hoặc Items thiếu)"]);
         exit;
    }

    // 1. Clear old data
    $conn->query("DELETE FROM stored_products WHERE batch_id = $batchId");

    // 2. Insert new data
    $stmt = $conn->prepare("INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    
    $count = 0;
    foreach ($items as $item) {
        $itemid = $item['itemid'] ?? 0;
        $shopid = $item['shopid'] ?? 0;
        $name = $item['name'] ?? "Unknown";
        $image = $item['image'] ?? "";
        $price = $item['finalPrice'] ?? ($item['price'] ?? 0);
        $priceBefore = $item['price_before_discount'] ?? 0;
        $discount = $item['discount'] ?? "0";
        $sold = $item['sold'] ?? 0;
        $rawJson = json_encode($item, JSON_UNESCAPED_UNICODE);

        $stmt->bind_param("iiissiisss", $batchId, $itemid, $shopid, $name, $image, $price, $priceBefore, $discount, $sold, $rawJson);
        $stmt->execute();
        $count++;
    }
    
    // 3. Update count
    $conn->query("UPDATE import_batches SET item_count = $count WHERE id = $batchId");
    echo json_encode(["status" => "success", "message" => "Đã thay thế dữ liệu: $count sản phẩm mới."]);
}
elseif ($action === 'append_batch_data') {
    $batchId = intval($data['batch_id']);
    $items = $data['items'];
    
    if ($batchId <= 0 || !is_array($items)) {
         echo json_encode(["status" => "error", "message" => "Dữ liệu sai (Batch ID hoặc Items thiếu)"]);
         exit;
    }

    // Insert new data (No Delete)
    $stmt = $conn->prepare("INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    
    $addedCount = 0;
    foreach ($items as $item) {
        $itemid = $item['itemid'] ?? 0;
        $shopid = $item['shopid'] ?? 0;
        $name = $item['name'] ?? "Unknown";
        $image = $item['image'] ?? "";
        $price = $item['finalPrice'] ?? ($item['price'] ?? 0);
        $priceBefore = $item['price_before_discount'] ?? 0;
        $discount = $item['discount'] ?? "0";
        $sold = $item['sold'] ?? 0;
        $rawJson = json_encode($item, JSON_UNESCAPED_UNICODE);

        $stmt->bind_param("iiissiisss", $batchId, $itemid, $shopid, $name, $image, $price, $priceBefore, $discount, $sold, $rawJson);
        $stmt->execute();
        $addedCount++;
    }
    
    // Update total count by counting actual rows
    $conn->query("UPDATE import_batches SET item_count = (SELECT COUNT(*) FROM stored_products WHERE batch_id = $batchId) WHERE id = $batchId");
    
    echo json_encode(["status" => "success", "message" => "Đã bổ sung thêm $addedCount sản phẩm mới."]);
}
else {
    echo json_encode(["status" => "error", "message" => "Invalid Action"]);
}

$conn->close();
?>
