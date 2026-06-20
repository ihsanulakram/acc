<?php
/**
 * Shopee Voucher API v3.0 - Enhanced Backend Fetcher
 * Improved endpoint coverage, pagination, and extraction logic
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$shop_id = isset($_GET['shop_id']) ? $_GET['shop_id'] : null;
$item_id = isset($_GET['item_id']) ? $_GET['item_id'] : null;

if (!$shop_id && !$item_id) {
    echo json_encode(['success' => false, 'message' => 'Thiếu shop_id hoặc item_id']);
    exit;
}

// 1. Load Cookies
$cookies_string = '';
$cookie_source = 'none';

// Try DB first
try {
    require_once __DIR__ . '/db_connect.php';
    $sql = "SELECT setting_value FROM app_settings WHERE setting_key = 'aff_cookies' LIMIT 1";
    $result = $conn->query($sql);
    if ($result && $result->num_rows > 0) {
        $row = $result->fetch_assoc();
        $data = json_decode($row['setting_value'], true);
        if ($data) {
            $parts = [];
            foreach ($data as $k => $v) $parts[] = "$k=$v";
            $cookies_string = implode('; ', $parts);
            $cookie_source = 'database';
        }
    }
} catch (Exception $e) {}

// Fallback to file
if (!$cookies_string) {
    if (file_exists(__DIR__ . '/cookies.json')) {
        $data = json_decode(file_get_contents(__DIR__ . '/cookies.json'), true);
        if ($data) {
            $parts = [];
            foreach ($data as $k => $v) $parts[] = "$k=$v";
            $cookies_string = implode('; ', $parts);
            $cookie_source = 'file';
        }
    }
}

// 2. Define comprehensive endpoint list with pagination
$endpoints = [];

if ($shop_id) {
    // Shop-level endpoints with pagination (up to 3 pages each)
    $shopEndpoints = [
        "https://shopee.co.id/api/v4/shop/get_voucher_list?shopid=$shop_id&limit=50",
        "https://shopee.co.id/api/v4/seller_voucher/get_voucher_list?shopid=$shop_id&limit=50",
        "https://shopee.co.id/api/v2/voucher/get_shop_vouchers?shopid=$shop_id&limit=50",
    ];
    
    foreach ($shopEndpoints as $ep) {
        for ($page = 0; $page < 3; $page++) {
            $endpoints[] = $ep . "&offset=" . ($page * 50);
        }
    }
    
    // Single-request shop endpoints
    $endpoints[] = "https://shopee.co.id/api/v4/shop/get_shop_detail?shopid=$shop_id";
    $endpoints[] = "https://shopee.co.id/api/v4/flash_sale/get_all_itemids?shopid=$shop_id&limit=50";
}

if ($item_id && $shop_id) {
    // Product-specific endpoints
    $endpoints[] = "https://shopee.co.id/api/v4/pdp/v2/voucher/get_shop_vouchers?shopid=$shop_id&itemid=$item_id";
    $endpoints[] = "https://shopee.co.id/api/v4/voucher/get_vouchers_for_item?itemid=$item_id&shopid=$shop_id";
    $endpoints[] = "https://shopee.co.id/api/v4/pdp/v2/voucher/get_applicable_vouchers?itemid=$item_id&shopid=$shop_id";
    $endpoints[] = "https://shopee.co.id/api/v4/pdp/get_promotion?itemid=$item_id&shopid=$shop_id";
    $endpoints[] = "https://shopee.co.id/api/v4/product/get_promotion?itemid=$item_id&shopid=$shop_id";
    $endpoints[] = "https://shopee.co.id/api/v4/recommend/recommend?itemid=$item_id&limit=20";
    
    // Additional product detail endpoint
    $endpoints[] = "https://shopee.co.id/api/v4/item/get?itemid=$item_id&shopid=$shop_id";
}

// 3. Fetch function with retry logic
function fetch_url($url, $cookies, $maxRetries = 2) {
    for ($attempt = 0; $attempt <= $maxRetries; $attempt++) {
        $ch = curl_init();
        $headers = [
            'authority: shopee.co.id',
            'accept: application/json',
            'accept-language: vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
            'referer: https://shopee.co.id/',
            'user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'x-api-source: pc',
            'x-shopee-language: vi',
            'x-requested-with: XMLHttpRequest'
        ];
        if ($cookies) $headers[] = "Cookie: $cookies";

        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_ENCODING => ''
        ]);
        
        $res = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($code == 200 && $res) {
            return ['code' => $code, 'body' => $res, 'error' => null];
        }
        
        if ($attempt < $maxRetries) {
            usleep(200000); // Wait 200ms before retry
        }
    }
    
    return ['code' => $code, 'body' => $res, 'error' => $error ?: 'Failed after retries'];
}

$all_vouchers = [];
$debug_log = [];

// 4. Run all endpoints
foreach ($endpoints as $ep) {
    usleep(150000); // 150ms between requests
    
    $res = fetch_url($ep, $cookies_string);
    $shortUrl = strlen($ep) > 80 ? substr($ep, 0, 80) . '...' : $ep;
    
    $debug_log[] = [
        'url' => $shortUrl,
        'status' => $res['code'],
        'error' => $res['error'],
        'has_body' => !empty($res['body'])
    ];
    
    if ($res['code'] == 200 && $res['body']) {
        $json = json_decode($res['body'], true);
        if ($json) {
            extract_vouchers_recursive($json, $all_vouchers);
        }
    }
}

// 5. Enhanced recursive extraction
function extract_vouchers_recursive($data, &$storage) {
    if (!is_array($data)) return;

    // Check if current node is a voucher
    $code = null;
    if (isset($data['voucher_code']) && is_string($data['voucher_code'])) {
        $code = $data['voucher_code'];
    } elseif (isset($data['code']) && is_string($data['code']) && strlen($data['code']) >= 4) {
        $code = $data['code'];
    } elseif (isset($data['promotion_code']) && is_string($data['promotion_code'])) {
        $code = $data['promotion_code'];
    }

    // Validate voucher code format
    if ($code && strlen($code) >= 4 && strlen($code) <= 30) {
        // Must have at least one letter and one number
        if (preg_match('/[A-Z]/i', $code) && preg_match('/[0-9]/', $code)) {
            $code = strtoupper($code);
            
            // Check for duplicates
            $exists = false;
            foreach ($storage as $v) {
                if ($v['code'] === $code) {
                    $exists = true;
                    break;
                }
            }
            
            if (!$exists) {
                // Extract discount value
                $discount = 0;
                if (isset($data['discount_value'])) $discount = $data['discount_value'];
                elseif (isset($data['discount'])) $discount = $data['discount'];
                elseif (isset($data['discount_amount'])) $discount = $data['discount_amount'];
                elseif (isset($data['value'])) $discount = $data['value'];
                
                // Normalize to thousands
                if ($discount > 100000) $discount = intval($discount / 100000);
                
                // Extract min spend
                $min_spend = 0;
                if (isset($data['min_spend'])) $min_spend = $data['min_spend'];
                elseif (isset($data['min_order_price'])) $min_spend = $data['min_order_price'];
                if ($min_spend > 100000) $min_spend = intval($min_spend / 100000);

                $storage[] = [
                    'code' => $code,
                    'discount' => number_format($discount) . 'k',
                    'min_spend' => number_format($min_spend) . 'k',
                    'reward_type' => (isset($data['reward_type']) && $data['reward_type'] == 2) ? 'Hoàn Xu' : 'Giảm tiền',
                    'source' => 'API'
                ];
            }
        }
    }

    // Recurse through all array/object children
    foreach ($data as $key => $value) {
        if (is_array($value)) {
            extract_vouchers_recursive($value, $storage);
        }
    }
}

// 6. Response
echo json_encode([
    'success' => count($all_vouchers) > 0,
    'count' => count($all_vouchers),
    'vouchers' => $all_vouchers,
    'cookie_source' => $cookie_source,
    'endpoints_checked' => count($endpoints),
    'debug' => $debug_log
], JSON_UNESCAPED_UNICODE);
