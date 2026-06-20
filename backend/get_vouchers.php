<?php
/**
 * Get Vouchers API - UPGRADED
 * Supports filtering by shop_id, voucher_type
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/db_connect.php';

$search = isset($_GET['search']) ? $conn->real_escape_string($_GET['search']) : '';
$shop_id = isset($_GET['shop_id']) ? $conn->real_escape_string($_GET['shop_id']) : '';
$voucher_type = isset($_GET['voucher_type']) ? $conn->real_escape_string($_GET['voucher_type']) : '';
$limit = isset($_GET['limit']) ? intval($_GET['limit']) : 1000;  // Increased from 100 to 1000
$offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;

$conditions = [];

if ($search) {
    $conditions[] = "(code LIKE '%$search%' OR discount LIKE '%$search%')";
}
if ($shop_id) {
    $conditions[] = "shop_id = '$shop_id'";
}
if ($voucher_type) {
    $conditions[] = "voucher_type = '$voucher_type'";
}

$where = '';
if (!empty($conditions)) {
    $where = "WHERE " . implode(' AND ', $conditions);
}

$sql = "SELECT * FROM vouchers $where ORDER BY created_at DESC LIMIT $limit OFFSET $offset";
$result = $conn->query($sql);

$vouchers = [];
if ($result && $result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $vouchers[] = [
            'id' => $row['id'],
            'code' => $row['code'],
            'discount' => $row['discount'],
            'min_spend' => $row['min_spend'],
            'reward_type' => $row['reward_type'],
            'source' => $row['source'],
            'shop_id' => $row['shop_id'] ?? '',
            'voucher_type' => $row['voucher_type'] ?? 'platform',
            'category' => $row['category'] ?? '',
            'expires_at' => $row['expires_at'] ?? null,
            'created_at' => $row['created_at']
        ];
    }
}

// Get total count
$countSql = "SELECT COUNT(*) as total FROM vouchers $where";
$countResult = $conn->query($countSql);
$total = $countResult ? $countResult->fetch_assoc()['total'] : 0;

$conn->close();

echo json_encode([
    'success' => true,
    'vouchers' => $vouchers,
    'total' => $total
]);
