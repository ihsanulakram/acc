<?php
/**
 * Force Queue - Đưa link vào hàng đợi cho Worker xử lý
 * 
 * Shopee Affiliate API chấp nhận TẤT CẢ link Shopee:
 * - shopee.co.id/product-xxx (link đầy đủ)
 * - s.shopee.co.id/xxx (link rút gọn nội bộ)
 * - shp.ee/xxx, vn.shp.ee/xxx (short link)
 * - share.shopee.co.id/xxx
 * - affiliate.shopee.co.id/xxx
 * 
 * → Chỉ cần nhận diện đúng là link Shopee → queue ngay, KHÔNG cần resolve!
 * → Chỉ resolve khi link KHÔNG phải Shopee (bit.ly, nghien.co, etc.)
 */
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS, GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit(0);

require 'db_connect.php';

$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true);

// Debug mode
if (isset($_GET['debug'])) {
    echo json_encode([
        'raw_input' => $rawInput,
        'parsed_input' => $input,
        'links_type' => isset($input['links']) ? gettype($input['links']) : 'not set',
        'links_value' => isset($input['links']) ? $input['links'] : null
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    exit;
}

// Create table
$conn->query("CREATE TABLE IF NOT EXISTS conversion_queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status VARCHAR(20) DEFAULT 'pending',
    original_link TEXT,
    short_link TEXT,
    error_msg TEXT,
    wrap_links TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)");
$conn->query("ALTER TABLE conversion_queue ADD COLUMN IF NOT EXISTS wrap_links TINYINT(1) DEFAULT 1");

/**
 * Kiểm tra link có phải link Shopee không
 * Shopee Affiliate API chấp nhận TẤT CẢ các dạng link:
 * - shopee.co.id, shopee.co.th, shopee.sg, ...
 * - s.shopee.co.id, s.shopee.co.th
 * - shp.ee, vn.shp.ee, th.shp.ee
 * - shope.ee
 * - share.shopee.co.id
 * - affiliate.shopee.co.id
 */
function isShopeeLink($url) {
    $patterns = [
        // Main domains: shopee.co.id, shopee.co.th, shopee.sg, etc.
        'shopee\.(vn|co\.th|sg|com\.my|co\.id|com\.br|ph|tw|com\.mx|com\.co|cl|com)',
        // Short links: shp.ee, vn.shp.ee
        '([a-z]{2}\.)?shp\.ee',
        // Old short: shope.ee
        'shope\.ee',
        // Internal short: s.shopee.co.id
        's\.shopee\.',
        // Share: share.shopee.co.id
        'share\.shopee\.',
        // Affiliate: affiliate.shopee.co.id
        'affiliate\.shopee\.',
    ];
    $combined = '/(' . implode('|', $patterns) . ')/i';
    return preg_match($combined, $url);
}

/**
 * Với link KHÔNG phải Shopee (bit.ly, nghien.co, v.v.)
 * Follow redirect để tìm xem có dẫn tới Shopee không
 */
function resolveNonShopeeLink($url) {
    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 15,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_NOBODY => true,
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_SSL_VERIFYHOST => false,
        CURLOPT_HTTPHEADER => [
            'Accept: text/html,application/xhtml+xml',
            'Accept-Language: vi-VN,vi;q=0.9',
        ],
    ]);
    curl_exec($ch);
    $finalUrl = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($httpCode >= 200 && $httpCode < 400 && $finalUrl && isShopeeLink($finalUrl)) {
        return $finalUrl;
    }
    return null;
}

// ============================================================
// PARSE INPUT
// ============================================================
$queueIds = [];
$linksAdded = [];
$resolvedLinks = [];
$skippedLinks = [];

$wrapLinks = isset($input['wrap_links']) ? ($input['wrap_links'] ? 1 : 0) : 1;

$links = [];
if (isset($input['links'])) {
    if (is_array($input['links'])) {
        $links = $input['links'];
    } else if (is_string($input['links'])) {
        preg_match_all('/https?:\/\/[^\s"\'<>\)\]\,]+/i', $input['links'], $matches);
        $links = $matches[0] ?? [];
    }
} elseif (isset($input['originalLink'])) {
    $links = [$input['originalLink']];
} elseif (isset($input['text'])) {
    preg_match_all('/https?:\/\/[^\s"\'<>\)\]\,]+/i', $input['text'], $matches);
    $links = $matches[0] ?? [];
}

// Clean up
$links = array_map(function($link) {
    return rtrim($link, '.,;:!?)');
}, $links);
$links = array_filter($links);
$links = array_unique($links);

// ============================================================
// QUEUE LINKS
// ============================================================
foreach ($links as $link) {
    $linkToQueue = null;
    
    if (isShopeeLink($link)) {
        // ĐÃ LÀ LINK SHOPEE → queue ngay, không cần resolve!
        $linkToQueue = $link;
    } else {
        // Không phải Shopee → thử follow redirect (bit.ly, nghien.co, etc.)
        $resolved = resolveNonShopeeLink($link);
        if ($resolved) {
            $linkToQueue = $resolved;
            $resolvedLinks[$link] = $resolved;
        }
    }
    
    if ($linkToQueue) {
        $escapedLink = $conn->real_escape_string($linkToQueue);
        $result = $conn->query("INSERT INTO conversion_queue (original_link, status, wrap_links) VALUES ('$escapedLink', 'pending', $wrapLinks)");
        if ($result) {
            $queueIds[] = $conn->insert_id;
            $linksAdded[] = $link;
        }
    } else {
        $skippedLinks[] = [
            'link' => $link,
            'reason' => 'Không phải link Shopee'
        ];
    }
}

// ============================================================
// RESPONSE
// ============================================================
echo json_encode([
    'status' => count($queueIds) > 0 ? 'queued' : 'no_shopee_links',
    'message' => count($queueIds) > 0 
        ? 'Links đã được đưa vào hàng đợi!' 
        : 'Không tìm thấy link Shopee nào!',
    'queue_ids' => $queueIds,
    'links_added' => $linksAdded,
    'resolved_mapping' => $resolvedLinks,
    'skipped_links' => $skippedLinks,
    'stats' => [
        'total' => count($links),
        'shopee' => count($queueIds),
        'non_shopee' => count($skippedLinks)
    ]
]);
?>
