<?php
/**
 * Admin API - v3 FIXED
 * - Fix duplicate replace_batch_data blocks
 * - Fix bind_param type for price_before_discount (VARCHAR -> use 's')
 * - Add better error handling and logging
 * - Add data validation before insert
 */
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, GET, DELETE");
header("Content-Type: application/json; charset=UTF-8");
error_reporting(E_ALL);
ini_set('display_errors', 0);

require 'db_connect.php';

$action = $_GET['action'] ?? '';
$data = json_decode(file_get_contents("php://input"), true);

if (json_last_error() !== JSON_ERROR_NONE) {
    // Try to handle non-JSON input gracefully
    $data = [];
}

// ============================================================
// USER MANAGEMENT
// ============================================================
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
    $username = $conn->real_escape_string($data['username'] ?? '');
    $password = $conn->real_escape_string($data['password'] ?? '');
    $rank = $conn->real_escape_string($data['rank'] ?? 'Free');

    if (empty($username) || empty($password)) {
        echo json_encode(["status" => "error", "message" => "Username và Password không được để trống"]);
        exit;
    }

    $sql = "INSERT INTO users (username, password, rank) VALUES ('$username', '$password', '$rank')";
    if ($conn->query($sql)) {
        echo json_encode(["status" => "success", "message" => "Đã thêm thành viên"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi: " . $conn->error]);
    }
}
elseif ($action === 'update_user') {
    $id = intval($data['id'] ?? 0);
    $rank = isset($data['rank']) ? $conn->real_escape_string($data['rank']) : '';
    $newPassword = isset($data['password']) ? $conn->real_escape_string($data['password']) : '';

    if ($id == 1 && $rank && $rank !== 'Admin') {
        echo json_encode(["status" => "error", "message" => "Không thể hạ cấp Admin gốc!"]);
        exit;
    }

    $updates = [];
    if ($rank) $updates[] = "rank = '$rank'";
    if ($newPassword) $updates[] = "password = '$newPassword'";

    if (count($updates) > 0) {
        $sql = "UPDATE users SET " . implode(", ", $updates) . " WHERE id = $id";
        if ($conn->query($sql)) {
            echo json_encode(["status" => "success", "message" => "Đã cập nhật thông tin!"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Lỗi cập nhật: " . $conn->error]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Không có gì để cập nhật!"]);
    }
}
// ============================================================
// BATCH MANAGEMENT
// ============================================================
elseif ($action === 'delete_batch') {
    $id = intval($_GET['id']);
    // Also delete all products in this batch
    $conn->query("DELETE FROM stored_products WHERE batch_id = $id");
    $conn->query("DELETE FROM import_batches WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "Đã xóa bộ sưu tập và sản phẩm"]);
}
elseif ($action === 'update_batch') {
    $id = intval($data['id'] ?? 0);
    $newName = $conn->real_escape_string($data['name'] ?? '');
    if ($id > 0 && $newName !== '') {
        $conn->query("UPDATE import_batches SET batch_name = '$newName' WHERE id = $id");
        echo json_encode(["status" => "success", "message" => "Đã đổi tên batch"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Dữ liệu không hợp lệ"]);
    }
}
elseif ($action === 'set_public_batch') {
    $id = intval($data['id'] ?? 0);
    $conn->query("UPDATE import_batches SET is_public = 0");
    $conn->query("UPDATE import_batches SET is_public = 1 WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "Đã thay đổi hiển thị công khai!"]);
}
// ============================================================
// PRODUCT MANAGEMENT
// ============================================================
elseif ($action === 'get_batch_products') {
    $batchId = intval($_GET['batch_id'] ?? 0);
    if ($batchId <= 0) {
        echo json_encode(["status" => "error", "message" => "Batch ID không hợp lệ"]);
        exit;
    }
    // Select specific fields for table view to be lighter
    $sql = "SELECT id, name, price, sold, image, discount FROM stored_products WHERE batch_id = $batchId";
    $result = $conn->query($sql);
    $items = [];
    while($row = $result->fetch_assoc()) $items[] = $row;
    echo json_encode(["status" => "success", "data" => $items]);
}
elseif ($action === 'delete_product') {
    $id = intval($_GET['id'] ?? 0);
    $batchId = intval($_GET['batch_id'] ?? 0);

    if ($id > 0 && $batchId > 0) {
        $conn->query("DELETE FROM stored_products WHERE id = $id");
        $conn->query("UPDATE import_batches SET item_count = item_count - 1 WHERE id = $batchId AND item_count > 0");
        echo json_encode(["status" => "success", "message" => "Đã xóa sản phẩm"]);
    } else {
        echo json_encode(["status" => "error", "message" => "ID không hợp lệ"]);
    }
}
elseif ($action === 'update_product') {
    $id = intval($data['id'] ?? 0);
    $name = $conn->real_escape_string(substr($data['name'] ?? "Unknown", 0, 255));
    $price = intval($data['price'] ?? 0);
    $sold = intval($data['sold'] ?? 0);

    if ($id > 0) {
        $sql = "UPDATE stored_products SET name = '$name', price = $price, sold = $sold WHERE id = $id";
        if ($conn->query($sql)) {
            echo json_encode(["status" => "success", "message" => "Đã cập nhật sản phẩm"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Lỗi cập nhật: " . $conn->error]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "ID không hợp lệ"]);
    }
}
// ============================================================
// REPLACE BATCH DATA (v3 FIXED)
// ============================================================
elseif ($action === 'replace_batch_data') {
    $batchId = intval($data['batch_id'] ?? 0);
    $items = $data['items'] ?? [];

    if ($batchId <= 0) {
        echo json_encode(["status" => "error", "message" => "Batch ID không hợp lệ"]);
        exit;
    }
    if (!is_array($items) || count($items) === 0) {
        echo json_encode(["status" => "error", "message" => "Không có sản phẩm nào để import"]);
        exit;
    }

    // 1. Clear old data
    $conn->query("DELETE FROM stored_products WHERE batch_id = $batchId");

    // 2. Insert new data
    // NOTE: price_before_discount is VARCHAR in DB, so use 's' not 'i' in bind_param
    $stmt = $conn->prepare(
        "INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    $count = 0;
    $skipped = 0;
    $errors = [];

    foreach ($items as $idx => $item) {
        // Safety: skip items without itemid
        $itemid = isset($item['itemid']) ? intval($item['itemid']) : 0;
        if ($itemid <= 0) {
            $skipped++;
            continue;
        }

        $shopid = intval($item['shopid'] ?? 0);
        $name = $conn->real_escape_string(
            substr(
                trim($item['name'] ?? $item['title'] ?? $item['name_normalized'] ?? "Unknown"),
                0, 255
            )
        );
        $image = $conn->real_escape_string($item['image'] ?? '');
        $price = intval($item['finalPrice'] ?? $item['price'] ?? 0);
        // price_before_discount is VARCHAR in DB -> use 's'
        $priceBefore = strval(intval($item['price_before_discount'] ?? $item['price_before'] ?? $item['original_price'] ?? 0));
        $discount = $conn->real_escape_string(strval($item['discount'] ?? $item['raw_discount'] ?? "0"));
        $sold = intval($item['sold'] ?? $item['historical_sold'] ?? 0);

        // Full JSON for raw_data (includes item_basic for future use)
        $rawJson = $conn->real_escape_string(
            json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );

        $stmt->bind_param(
            "iiississis",
            $batchId, $itemid, $shopid, $name, $image,
            $price, $priceBefore, $discount, $sold, $rawJson
        );

        if ($stmt->execute()) {
            $count++;
        } else {
            $errors[] = "Item $idx: " . $stmt->error;
        }
    }
    $stmt->close();

    // 3. Update count
    $conn->query("UPDATE import_batches SET item_count = $count WHERE id = $batchId");

    $msg = "Đã thay thế: $count sản phẩm mới.";
    if ($skipped > 0) $msg .= " ($skipped bị bỏ qua - không có itemid)";
    if (count($errors) > 0) $msg .= " (" . count($errors) . " lỗi)";

    echo json_encode([
        "status" => "success",
        "message" => $msg,
        "imported" => $count,
        "skipped" => $skipped,
        "errors" => count($errors)
    ]);
}
// ============================================================
// APPEND BATCH DATA
// ============================================================
elseif ($action === 'append_batch_data') {
    $batchId = intval($data['batch_id'] ?? 0);
    $items = $data['items'] ?? [];

    if ($batchId <= 0) {
        echo json_encode(["status" => "error", "message" => "Batch ID không hợp lệ"]);
        exit;
    }
    if (!is_array($items) || count($items) === 0) {
        echo json_encode(["status" => "error", "message" => "Không có sản phẩm nào để bổ sung"]);
        exit;
    }

    $stmt = $conn->prepare(
        "INSERT INTO stored_products (batch_id, itemid, shopid, name, image, price, price_before_discount, discount, sold, raw_data)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    $addedCount = 0;
    $skipped = 0;

    foreach ($items as $idx => $item) {
        $itemid = isset($item['itemid']) ? intval($item['itemid']) : 0;
        if ($itemid <= 0) {
            $skipped++;
            continue;
        }

        $shopid = intval($item['shopid'] ?? 0);
        $name = $conn->real_escape_string(
            substr(trim($item['name'] ?? $item['title'] ?? "Unknown"), 0, 255)
        );
        $image = $conn->real_escape_string($item['image'] ?? '');
        $price = intval($item['finalPrice'] ?? $item['price'] ?? 0);
        $priceBefore = strval(intval($item['price_before_discount'] ?? $item['price_before'] ?? 0));
        $discount = $conn->real_escape_string(strval($item['discount'] ?? "0"));
        $sold = intval($item['sold'] ?? 0);
        $rawJson = $conn->real_escape_string(
            json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );

        $stmt->bind_param(
            "iiississis",
            $batchId, $itemid, $shopid, $name, $image,
            $price, $priceBefore, $discount, $sold, $rawJson
        );

        if ($stmt->execute()) {
            $addedCount++;
        }
    }
    $stmt->close();

    // Update total count
    $conn->query("UPDATE import_batches SET item_count = (SELECT COUNT(*) FROM stored_products WHERE batch_id = $batchId) WHERE id = $batchId");

    $msg = "Đã bổ sung: $addedCount sản phẩm mới.";
    if ($skipped > 0) $msg .= " ($skipped bị bỏ qua)";

    echo json_encode([
        "status" => "success",
        "message" => $msg,
        "imported" => $addedCount,
        "skipped" => $skipped
    ]);
}
// ============================================================
// UNKNOWN ACTION
// ============================================================
else {
    echo json_encode(["status" => "error", "message" => "Invalid Action: $action"]);
}

$conn->close();
?>
