<?php
/**
 * Shopee Shop Voucher Scanner - PHP Backend
 * Vượt qua CORS bằng cách gọi API từ server
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Lấy Shop ID từ request
$shop_id = $_GET['shop_id'] ?? $_POST['shop_id'] ?? null;

if (!$shop_id || !is_numeric($shop_id)) {
    echo json_encode([
        'success' => false,
        'message' => 'Shop ID không hợp lệ'
    ]);
    exit;
}

// Gọi API Shopee
$url = "https://shopee.co.id/api/v4/shop/get_voucher_list?shopid={$shop_id}&limit=50&offset=0";

$headers = [
    'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Referer: https://shopee.co.id/shop/' . $shop_id,
    'X-Requested-With: XMLHttpRequest',
    'Accept: application/json'
];

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $url,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_FOLLOWLOCATION => true
]);

$response = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

if ($error) {
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi kết nối: ' . $error
    ]);
    exit;
}

if ($http_code !== 200) {
    echo json_encode([
        'success' => false,
        'message' => 'Shopee trả về lỗi: HTTP ' . $http_code
    ]);
    exit;
}

$data = json_decode($response, true);

if (!isset($data['data']['vouchers'])) {
    echo json_encode([
        'success' => false,
        'message' => 'Không tìm thấy voucher hoặc Shop đã ẩn voucher',
        'raw_response' => $data
    ]);
    exit;
}

$vouchers = [];
foreach ($data['data']['vouchers'] as $v) {
    $discount_value = isset($v['discount_value']) ? intval($v['discount_value'] / 100000) : 0;
    $min_spend = isset($v['min_spend']) ? intval($v['min_spend'] / 100000) : 0;
    $end_time = isset($v['end_time']) ? date('d/m/Y H:i', $v['end_time']) : 'Không giới hạn';
    
    // Loại mã: 1 = Giảm tiền, 2 = Hoàn xu
    $reward_type = ($v['reward_type'] ?? 1) == 2 ? 'Hoàn Xu' : 'Giảm Tiền';
    
    $vouchers[] = [
        'code' => $v['voucher_code'] ?? '',
        'discount' => number_format($discount_value) . 'đ',
        'discount_raw' => $discount_value,
        'min_spend' => number_format($min_spend) . 'đ',
        'min_spend_raw' => $min_spend,
        'end_time' => $end_time,
        'reward_type' => $reward_type,
        'usage_limit' => $v['usage_limit'] ?? 0,
        'used_count' => $v['used_count'] ?? 0
    ];
}

echo json_encode([
    'success' => true,
    'shop_id' => $shop_id,
    'count' => count($vouchers),
    'vouchers' => $vouchers
]);
