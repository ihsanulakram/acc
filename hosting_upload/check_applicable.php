<?php
/**
 * Check Applicable Vouchers API - v4 SIMPLE & SAFE
 * Không dùng các cột mới, chỉ cần cột cơ bản
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Error handling
try {
    require_once __DIR__ . '/db_connect.php';
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'DB connection error']);
    exit;
}

if (!$conn) {
    echo json_encode(['success' => false, 'message' => 'DB connection failed']);
    exit;
}

$productLink = isset($_GET['product_link']) ? $_GET['product_link'] : '';

if (empty($productLink)) {
    echo json_encode(['success' => false, 'message' => 'Vui lòng nhập link sản phẩm']);
    exit;
}

// Parse shop_id từ link
$shopId = null;
$itemId = null;

// Pattern: i.SHOP_ID.ITEM_ID hoặc -i.SHOP_ID.ITEM_ID
if (preg_match('/i\.(\d+)\.(\d+)/', $productLink, $matches)) {
    $shopId = $matches[1];
    $itemId = $matches[2];
}

if (!$shopId) {
    echo json_encode([
        'success' => false, 
        'message' => 'Không thể parse shop_id từ link'
    ]);
    exit;
}

$shopIdEsc = $conn->real_escape_string($shopId);

$shopeeVouchers = [];
$shopVouchers = [];

// Query 1: Lấy mã Shopee (không có shop_id hoặc shop_id rỗng)
$sql1 = "SELECT id, code, discount, min_spend, voucher_type, source 
         FROM vouchers 
         WHERE (shop_id IS NULL OR shop_id = '' OR shop_id = '0')
         ORDER BY id DESC 
         LIMIT 100";

$result = $conn->query($sql1);
if ($result && $result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $shopeeVouchers[] = [
            'id' => $row['id'],
            'code' => $row['code'],
            'discount' => $row['discount'] ?: 'N/A',
            'min_spend' => $row['min_spend'] ?: '0đ',
            'voucher_type' => $row['voucher_type'] ?: 'platform',
            'type_label' => 'Toàn sàn'
        ];
    }
}

// Query 2: Lấy mã Shop (có shop_id khớp với sản phẩm)
$sql2 = "SELECT id, code, discount, min_spend, voucher_type, shop_id, source 
         FROM vouchers 
         WHERE shop_id = '$shopIdEsc'
         ORDER BY id DESC 
         LIMIT 50";

$result = $conn->query($sql2);
if ($result && $result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $shopVouchers[] = [
            'id' => $row['id'],
            'code' => $row['code'],
            'discount' => $row['discount'] ?: 'N/A',
            'min_spend' => $row['min_spend'] ?: '0đ',
            'voucher_type' => $row['voucher_type'] ?: 'shop',
            'type_label' => 'Mã Shop',
            'shop_id' => $row['shop_id']
        ];
    }
}

$conn->close();

echo json_encode([
    'success' => true,
    'product_info' => [
        'shop_id' => $shopId,
        'item_id' => $itemId,
        'link' => $productLink
    ],
    'shopee_vouchers' => $shopeeVouchers,
    'shop_vouchers' => $shopVouchers,
    'total_shopee' => count($shopeeVouchers),
    'total_shop' => count($shopVouchers),
    'total' => count($shopeeVouchers) + count($shopVouchers)
]);
