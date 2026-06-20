<?php
/**
 * Check Applicable Vouchers API - v5 COMPREHENSIVE
 * Kiểm tra mã áp dụng được cho sản phẩm cụ thể
 * ✅ Phân loại chi tiết: Platform, Shop, Product, Freeship, Xtra, Bank, Category
 * ✅ Kiểm tra item_ids: Chỉ hiện mã nếu item_id trong danh sách áp dụng
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

try {
    require_once __DIR__ . '/db_connect.php';
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'DB connection error: ' . $e->getMessage()]);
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

// Function to expand short URLs (s.shopee.co.id, shope.ee, vn.shp.ee, etc.)
function expandShortUrl($url) {
    // Check if this is a short URL that needs expansion
    // Match: s.shopee.co.id, vn.shp.ee, shope.ee, or any short path on shopee.co.id
    if (preg_match('/(s\.shopee\.vn|shp\.ee|shope\.ee)/i', $url) || 
        (preg_match('/shopee\.vn\/[a-zA-Z0-9]{5,15}$/i', $url) && !preg_match('/i\.\d+\.\d+/', $url))) {
        
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_MAXREDIRS, 10);
        curl_setopt($ch, CURLOPT_TIMEOUT, 15);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language: vi-VN,vi;q=0.9,en;q=0.8'
        ]);
        curl_exec($ch);
        $finalUrl = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        // Only use expanded URL if redirect was successful
        if ($httpCode >= 200 && $httpCode < 400 && !empty($finalUrl)) {
            return $finalUrl;
        }
    }
    return $url;
}

// Expand short URL if needed
$originalLink = $productLink;
$productLink = expandShortUrl($productLink);

// Parse shop_id và item_id từ link
$shopId = null;
$itemId = null;

// Pattern 1: Standard - i.SHOP_ID.ITEM_ID hoặc -i.SHOP_ID.ITEM_ID
if (preg_match('/i\.(\d+)\.(\d+)/', $productLink, $matches)) {
    $shopId = $matches[1];
    $itemId = $matches[2];
}

// Pattern 2: product/SHOP_ID/ITEM_ID
if (!$shopId || !$itemId) {
    if (preg_match('/product\/(\d+)\/(\d+)/', $productLink, $matches)) {
        $shopId = $matches[1];
        $itemId = $matches[2];
    }
}

// Pattern 3: Universal - check numerical IDs in query params
if (!$shopId || !$itemId) {
    if (preg_match('/[?&]shop(?:id)?=(\d+)/i', $productLink, $shopMatch)) {
        $shopId = $shopMatch[1];
    }
    if (preg_match('/[?&]item(?:id)?=(\d+)/i', $productLink, $itemMatch)) {
        $itemId = $itemMatch[1];
    }
}

// Pattern 4: sp_atk format in affiliate URLs
if (!$shopId || !$itemId) {
    // Affiliate URLs sometimes have these in the redirect params
    if (preg_match('/sp_atk=([^&]+)/', $productLink, $atkMatch)) {
        // Try to parse from the encoded URL
        $decoded = urldecode($atkMatch[1]);
        if (preg_match('/i\.(\d+)\.(\d+)/', $decoded, $matches)) {
            $shopId = $matches[1];
            $itemId = $matches[2];
        }
    }
}

if (!$shopId || !$itemId) {
    echo json_encode([
        'success' => false, 
        'message' => 'Không thể parse shop_id và item_id từ link. Hãy dùng link gốc dạng: shopee.co.id/...-i.SHOPID.ITEMID',
        'original_link' => $originalLink,
        'expanded_link' => $productLink
    ]);
    exit;
}

$shopIdEsc = $conn->real_escape_string($shopId);
$itemIdEsc = $conn->real_escape_string($itemId);

// ========== HELPER FUNCTIONS ==========

function getTypeLabel($type) {
    $labels = [
        'platform' => '🏷️ Toàn sàn',
        'shop' => '🏪 Mã Shop',
        'product' => '📦 Mã SP',
        'freeship' => '🚛 Freeship',
        'xtra' => '⚡ Xtra',
        'category' => '📂 Ngành hàng',
        'bank' => '💳 Bank',
        'live' => '📺 Live',
        'follow' => '👤 Follow',
        'cashback' => '🪙 Hoàn xu'
    ];
    return $labels[$type] ?? '❓ Khác';
}

function formatVND($amount) {
    if (!$amount || $amount == 0) return '0đ';
    $num = intval($amount);
    if ($num >= 1000000) return round($num / 1000000, 1) . 'tr';
    if ($num >= 1000) return round($num / 1000) . 'K';
    return $num . 'đ';
}

function checkItemApplicable($itemIds, $targetItemId) {
    if (empty($itemIds)) return true; // Nếu không có item_ids = áp dụng tất cả
    
    $itemList = json_decode($itemIds, true);
    if (!is_array($itemList)) {
        // Thử parse dạng comma-separated
        $itemList = array_map('trim', explode(',', $itemIds));
    }
    
    return in_array($targetItemId, $itemList) || in_array(intval($targetItemId), $itemList);
}

// ========== QUERY VOUCHERS ==========

$platformVouchers = [];  // Mã toàn sàn (Shopee cấp)
$shopVouchers = [];      // Mã Shop (seller cấp, khớp shop_id)
$productVouchers = [];   // Mã sản phẩm (có item_ids và khớp item_id)
$otherVouchers = [];     // Mã khác (freeship, xtra, bank...)

// Current timestamp for expiry check
$currentTime = time();

// Query vouchers - FILTER: only non-expired vouchers (end_time = 0 or end_time > now)
// ORDER: pinned first, then by discount (highest first), then by end_time
$sql = "SELECT * FROM vouchers 
        WHERE (end_time = 0 OR end_time IS NULL OR end_time > $currentTime)
        ORDER BY is_pinned DESC, 
                 discount_amount DESC, 
                 discount_percentage DESC, 
                 max_discount DESC,
                 id DESC 
        LIMIT 500";
$result = $conn->query($sql);

if ($result && $result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $voucherShopId = $row['shop_id'] ?? '';
        $voucherType = $row['voucher_type'] ?? 'platform';
        $itemIds = $row['item_ids'] ?? '';
        
        // Build voucher object with save voucher and pin fields
        $voucher = [
            'id' => $row['id'],
            'code' => $row['code'],
            'discount' => $row['discount'] ?: 'N/A',
            'min_spend' => $row['min_spend'] ?: '0đ',
            'voucher_type' => $voucherType,
            'type_label' => getTypeLabel($voucherType),
            'shop_id' => $voucherShopId,
            'voucher_name' => $row['voucher_name'] ?? '',
            'max_discount' => $row['max_discount'] ? formatVND($row['max_discount']) : '',
            'discount_percentage' => $row['discount_percentage'] ?? 0,
            'discount_amount' => $row['discount_amount'] ? formatVND($row['discount_amount']) : '',
            'min_basket_price' => $row['min_basket_price'] ? formatVND($row['min_basket_price']) : '',
            'end_time' => $row['end_time'] ?? null,
            'expires_at' => $row['end_time'] ? date('d/m/Y H:i', $row['end_time']) : null,
            // Save voucher: có save_link = mã lưu (cần click link)
            'save_link' => $row['save_link'] ?? '',
            // Pin feature
            'is_pinned' => intval($row['is_pinned'] ?? 0),
            'item_count' => 0,
            'applicable' => false
        ];
        
        // ========== CLASSIFICATION LOGIC ==========
        
        // 1. PRODUCT vouchers: Có item_ids → kiểm tra item_id
        if (!empty($itemIds)) {
            $itemList = json_decode($itemIds, true);
            if (!is_array($itemList)) {
                $itemList = array_filter(array_map('trim', explode(',', $itemIds)));
            }
            $voucher['item_count'] = count($itemList);
            
            // Chỉ hiện nếu item_id trong danh sách
            if (checkItemApplicable($itemIds, $itemIdEsc)) {
                $voucher['applicable'] = true;
                $voucher['type_label'] = '📦 Mã SP (áp dụng)';
                $productVouchers[] = $voucher;
            }
            continue; // Không xét tiếp
        }
        
        // 2. SHOP vouchers: Có shop_id → kiểm tra khớp shop
        if (!empty($voucherShopId) && $voucherShopId !== '0') {
            if ($voucherShopId === $shopIdEsc) {
                $voucher['applicable'] = true;
                $voucher['type_label'] = '🏪 Mã Shop (áp dụng)';
                $shopVouchers[] = $voucher;
            }
            continue;
        }
        
        // 3. PLATFORM vouchers: Không có shop_id, không có item_ids
        if ($voucherType === 'platform' || empty($voucherShopId)) {
            $voucher['applicable'] = true;
            
            // Sub-classify platform vouchers
            switch ($voucherType) {
                case 'freeship':
                    $voucher['type_label'] = '🚛 Freeship';
                    $otherVouchers[] = $voucher;
                    break;
                case 'xtra':
                    $voucher['type_label'] = '⚡ Xtra';
                    $otherVouchers[] = $voucher;
                    break;
                case 'bank':
                    $voucher['type_label'] = '💳 Bank';
                    $otherVouchers[] = $voucher;
                    break;
                case 'category':
                    $voucher['type_label'] = '📂 Ngành hàng';
                    $otherVouchers[] = $voucher;
                    break;
                case 'cashback':
                    $voucher['type_label'] = '🪙 Hoàn xu';
                    $otherVouchers[] = $voucher;
                    break;
                default:
                    $voucher['type_label'] = '🏷️ Toàn sàn';
                    $platformVouchers[] = $voucher;
            }
        }
    }
}

// ========== AUTO VALIDATION (NEW) ==========
// Check if auto_validate mode is enabled
$autoValidate = isset($_GET['auto_validate']) && $_GET['auto_validate'] == '1';
$validatedVouchers = [];
$productDetails = null;
$debugValidation = null;

if ($autoValidate) {
    try {
        // Include validator class (clean file, no headers or main handler)
        require_once __DIR__ . '/ShopeeVoucherValidatorClass.php';
        
        // Create validator with existing connection
        $validator = new ShopeeVoucherValidator($conn);
        
        // Get product details from Shopee
        $productResult = $validator->getProductDetails($shopId, $itemId);
    if ($productResult['success']) {
        $productDetails = $productResult['product'];
    }
    
    $modelId = $productDetails['model_id'] ?? 0;
    $price = $productDetails['price'] ?? 100000;
    
    // Collect all voucher codes to validate
    $allVouchers = array_merge($platformVouchers, $shopVouchers, $productVouchers, $otherVouchers);
    
    // Validate each voucher and filter only valid ones
    $validPlatform = [];
    $validShop = [];
    $validProduct = [];
    $validOther = [];
    
    // Debug tracking
    $debugValidation = [
        'total_checked' => 0,
        'valid_count' => 0,
        'invalid_count' => 0,
        'unknown_count' => 0,
        'cookie_status' => 'unknown',
        'first_results' => [] // Store first 3 results for debugging
    ];
    
    foreach ($allVouchers as $voucher) {
        $code = $voucher['code'];
        $result = $validator->validateVoucher($shopId, $itemId, $modelId, $price, $code);
        
        // Track debug info
        $debugValidation['total_checked']++;
        if ($result['valid'] === true) {
            $debugValidation['valid_count']++;
        } elseif ($result['valid'] === false) {
            $debugValidation['invalid_count']++;
        } else {
            $debugValidation['unknown_count']++;
            if ($result['need_cookie'] ?? false) {
                $debugValidation['cookie_status'] = 'need_cookie';
            }
        }
        
        // Store first 3 results for debugging
        if (count($debugValidation['first_results']) < 3) {
            $debugValidation['first_results'][] = [
                'code' => $code,
                'valid' => $result['valid'],
                'message' => $result['message'] ?? 'N/A'
            ];
        }
        
        // Add validation result to voucher
        $voucher['validation'] = $result;
        $voucher['is_validated'] = true;
        
        // STRICT: Only include if CONFIRMED valid (not unknown/null)
        // If cookie not working, valid will be null - don't include those
        if ($result['valid'] === true) {
            $voucher['validation_status'] = 'valid';
            
            // Categorize back into groups
            $type = $voucher['voucher_type'] ?? 'platform';
            if (!empty($voucher['shop_id']) && $voucher['shop_id'] !== '0') {
                $validShop[] = $voucher;
            } elseif (!empty($voucher['item_ids'])) {
                $validProduct[] = $voucher;
            } elseif (in_array($type, ['freeship', 'xtra', 'bank', 'category', 'cashback'])) {
                $validOther[] = $voucher;
            } else {
                $validPlatform[] = $voucher;
            }
        }
        
        // Small delay to avoid rate limiting
        usleep(100000); // 0.1 second
    }
    
    // Replace with validated arrays
    $platformVouchers = $validPlatform;
    $shopVouchers = $validShop;
    $productVouchers = $validProduct;
    $otherVouchers = $validOther;
    
    } catch (Exception $e) {
        // If validation fails, use original vouchers but mark as not validated
        $debugValidation = [
            'error' => true,
            'message' => $e->getMessage(),
            'total_checked' => 0
        ];
    }
}

// ========== RESPONSE ==========

$allApplicable = array_merge($platformVouchers, $shopVouchers, $productVouchers, $otherVouchers);

$response = [
    'success' => true,
    'product_info' => [
        'shop_id' => $shopId,
        'item_id' => $itemId,
        'link' => $productLink
    ],
    // Product details from Shopee (if fetched)
    'product_details' => $productDetails,
    // Grouped by type
    'platform_vouchers' => $platformVouchers,
    'shop_vouchers' => $shopVouchers,
    'product_vouchers' => $productVouchers,
    'other_vouchers' => $otherVouchers,
    // Legacy support
    'shopee_vouchers' => array_merge($platformVouchers, $otherVouchers),
    // Stats
    'total_platform' => count($platformVouchers),
    'total_shop' => count($shopVouchers),
    'total_product' => count($productVouchers),
    'total_other' => count($otherVouchers),
    'total_shopee' => count($platformVouchers) + count($otherVouchers),
    'total' => count($allApplicable),
    // Validation mode
    'auto_validated' => $autoValidate,
    // Debug info (only when auto_validate is on)
    'debug_validation' => $autoValidate ? ($debugValidation ?? null) : null,
    // Summary
    'summary' => [
        '🏷️ Toàn sàn' => count($platformVouchers),
        '🏪 Mã Shop' => count($shopVouchers),
        '📦 Mã SP' => count($productVouchers),
        '🎁 Mã khác' => count($otherVouchers)
    ]
];

echo json_encode($response);
