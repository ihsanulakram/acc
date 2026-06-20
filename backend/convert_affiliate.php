<?php
/**
 * Convert Affiliate API - ENHANCED VERSION
 * Với Link Unwrapping + Caching
 */
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require 'db_connect.php';
require_once 'link_resolver.php';
require_once 'link_cache.php';

// Initialize cache
$cache = new LinkCache($conn);

// Get input
$input = json_decode(file_get_contents("php://input"), true);
$links = [];
$textMode = false;
$originalText = '';
$resolvedMapping = []; // Mapping: shortened_url => shopee_url

// MODE 1: Text mode - extract links from text
if (isset($input['text']) && !empty($input['text'])) {
    $textMode = true;
    $originalText = $input['text'];
    
    // Extract and resolve all Shopee links from text
    $resolvedMapping = extractAndResolveShopeeLinks($originalText);
    $links = array_values($resolvedMapping);
    
} elseif (isset($input['links']) && is_array($input['links'])) {
    // MODE 2: Links array
    foreach ($input['links'] as $url) {
        if (isShopeeUrl($url)) {
            $links[] = $url;
            $resolvedMapping[$url] = $url;
        } elseif (needsResolving($url)) {
            $resolved = resolveUrl($url);
            if (isShopeeUrl($resolved)) {
                $links[] = $resolved;
                $resolvedMapping[$url] = $resolved;
            }
        }
    }
} elseif (isset($input['originalLink'])) {
    // MODE 3: Single link
    $url = $input['originalLink'];
    if (isShopeeUrl($url)) {
        $links[] = $url;
        $resolvedMapping[$url] = $url;
    } elseif (needsResolving($url)) {
        $resolved = resolveUrl($url);
        if (isShopeeUrl($resolved)) {
            $links[] = $resolved;
            $resolvedMapping[$url] = $resolved;
        }
    }
}

if (empty($links)) {
    echo json_encode([
        'error' => 'No Shopee links found',
        'message' => 'Không tìm thấy link Shopee nào trong nội dung'
    ]);
    exit;
}

// Check cache for already converted links
$cachedResults = $cache->getMultiple($links);
$linksToConvert = array_diff($links, array_keys($cachedResults));

// If all links are cached, return immediately
if (empty($linksToConvert)) {
    $response = buildResponse($links, $cachedResults, $textMode, $originalText, $resolvedMapping);
    echo json_encode($response);
    exit;
}

// Load cookies and headers from database
$result = $conn->query("SELECT * FROM app_settings WHERE setting_key IN ('aff_cookies', 'aff_headers')");
$config = [];
while ($row = $result->fetch_assoc()) {
    $config[$row['setting_key']] = $row['setting_value'];
}

$cookies = json_decode($config['aff_cookies'] ?? '{}', true) ?? [];
$headers = json_decode($config['aff_headers'] ?? '{}', true) ?? [];

if (empty($cookies)) {
    echo json_encode(['error' => 'No cookies configured']);
    exit;
}

// Build Cookie String
$cookieList = [];
foreach ($cookies as $k => $v) {
    if ($v) $cookieList[] = "$k=$v";
}
$cookieString = implode('; ', $cookieList);

// Build Headers
$targetHeaders = [
    'authority' => 'affiliate.shopee.co.id',
    'accept' => 'application/json, text/plain, */*',
    'accept-language' => 'vi-VN,vi;q=0.9,fr-FR;q=0.8,fr;q=0.7,en-US;q=0.6,en;q=0.5',
    'af-ac-enc-dat' => $headers['af-ac-enc-dat'] ?? '',
    'af-ac-enc-sz-token' => $headers['af-ac-enc-sz-token'] ?? '',
    'affiliate-program-type' => '1',
    'content-type' => 'application/json; charset=UTF-8',
    'cookie' => $cookieString,
    'csrf-token' => $cookies['csrftoken'] ?? '',
    'origin' => 'https://affiliate.shopee.co.id',
    'priority' => 'u=1, i',
    'referer' => 'https://affiliate.shopee.co.id/offer/custom_link',
    'sec-ch-ua' => '"Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
    'sec-ch-ua-mobile' => '?1',
    'sec-ch-ua-platform' => '"Android"',
    'sec-fetch-dest' => 'empty',
    'sec-fetch-mode' => 'cors',
    'sec-fetch-site' => 'same-origin',
    'user-agent' => $headers['user-agent'] ?? 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    'x-sap-ri' => $headers['x-sap-ri'] ?? '',
    'x-sap-sec' => $headers['x-sap-sec'] ?? '',
    'x-sz-sdk-version' => $headers['x-sz-sdk-version'] ?? '1.12.21'
];

$curlHeaders = [];
foreach ($targetHeaders as $key => $val) {
    if ($val && $key !== 'cookie') {
        $curlHeaders[] = "$key: $val";
    }
}

// Payload Construction
$linkParams = [];
foreach ($linksToConvert as $link) {
    $linkParams[] = ['originalLink' => $link, 'advancedLinkParams' => new stdClass()];
}

$payload = [
    'operationName' => 'batchGetCustomLink',
    'query' => "query batchGetCustomLink(\$linkParams: [CustomLinkParam!], \$sourceCaller: SourceCaller){\n      batchCustomLink(linkParams: \$linkParams, sourceCaller: \$sourceCaller){\n        shortLink\n        longLink\n        failCode\n        originalLink\n      }\n    }",
    'variables' => [
        'linkParams' => $linkParams,
        'sourceCaller' => 'CUSTOM_LINK_CALLER'
    ]
];

// Execute cURL
$ch = curl_init('https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink');
curl_setopt_array($ch, [
    CURLOPT_HTTPHEADER => $curlHeaders,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_COOKIE => $cookieString,
    CURLOPT_ENCODING => 'gzip, deflate, br',
    CURLOPT_SSLVERSION => 6,
    CURLOPT_TCP_KEEPALIVE => 1,
]);

$response = curl_exec($ch);
$error = curl_error($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($error) {
    echo json_encode(['error' => 'cURL error: ' . $error]);
    exit;
}

// Parse response
$data = json_decode($response, true);

// Check for Shopee API error 90309999
if ($data && isset($data['data']['batchCustomLink'])) {
    $hasAuthError = false;
    $newResults = [];
    
    foreach ($data['data']['batchCustomLink'] as $index => $item) {
        if (isset($item['failCode']) && $item['failCode'] == 90309999) {
            $hasAuthError = true;
            break;
        }
        
        // Save successful results to cache
        $originalLink = $linksToConvert[array_keys($linksToConvert)[$index]] ?? null;
        if ($originalLink && !empty($item['shortLink'])) {
            $newResults[$originalLink] = [
                'short_link' => $item['shortLink'],
                'long_link' => $item['longLink'] ?? null
            ];
        }
    }
    
    if ($hasAuthError) {
        // Thay vì báo lỗi, tự động đẩy vào queue cho browser worker xử lý
        $queueIds = [];
        $useWorker = isset($input['useWorker']) ? $input['useWorker'] : true;
        
        if ($useWorker) {
            // Tạo bảng queue nếu chưa có
            $conn->query("CREATE TABLE IF NOT EXISTS conversion_queue (
                id INT AUTO_INCREMENT PRIMARY KEY,
                status VARCHAR(20) DEFAULT 'pending',
                original_link TEXT,
                short_link TEXT,
                error_msg TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )");
            
            // Thêm các links vào queue
            foreach ($linksToConvert as $link) {
                $escapedLink = $conn->real_escape_string($link);
                $conn->query("INSERT INTO conversion_queue (original_link, status) VALUES ('$escapedLink', 'pending')");
                $queueIds[] = $conn->insert_id;
            }
            
            echo json_encode([
                'status' => 'queued',
                'message' => 'Links đã được đưa vào hàng đợi. Hãy mở Browser Worker để xử lý.',
                'queue_ids' => $queueIds,
                'poll_endpoint' => 'worker_api.php?action=check_status',
                'worker_required' => true,
                'instructions' => [
                    '1. Mở worker_admin.html trên trình duyệt đã đăng nhập Shopee',
                    '2. Bấm "BẮT ĐẦU CHẠY" để xử lý links',
                    '3. Links sẽ được convert tự động'
                ]
            ]);
            exit;
        }
        
        // Nếu không dùng worker, báo lỗi như cũ
        echo json_encode([
            'error' => '90309999',
            'message' => 'Cookies/Headers đã hết hạn. Vui lòng cập nhật lại!',
            'instructions' => [
                '1. Mở https://affiliate.shopee.co.id và đăng nhập lại',
                '2. Vào phần Cài đặt Admin -> Cập nhật Cookies',
                '3. Hoặc dùng Bookmarklet để cập nhật tự động'
            ]
        ]);
        exit;
    }
    
    // Save to cache
    $cache->setMultiple($newResults);
    
    // Merge with cached results
    $allResults = array_merge($cachedResults, $newResults);
    
    // Build final response
    $finalResponse = buildResponse($links, $allResults, $textMode, $originalText, $resolvedMapping);
    echo json_encode($finalResponse);
    exit;
}

// Check for other error formats
if ($data && isset($data['errors'])) {
    echo json_encode([
        'error' => 'API_ERROR',
        'message' => $data['errors'][0]['message'] ?? 'Unknown API error',
        'details' => $data['errors']
    ]);
    exit;
}

// Fallback: if response is unparseable or unexpected format
if (!$data || !isset($data['data']['batchCustomLink'])) {
    echo json_encode([
        'error' => 'UNEXPECTED_RESPONSE',
        'message' => 'Shopee API trả về định dạng không mong đợi',
        'raw_response' => $data ?? $response,
        'http_code' => $httpCode
    ]);
    exit;
}

// This should never be reached, but just in case
echo json_encode([
    'error' => 'UNEXPECTED_STATE',
    'message' => 'Đã xảy ra lỗi không xác định'
]);

/**
 * Build response structure
 */
function buildResponse($links, $results, $textMode, $originalText, $resolvedMapping) {
    $batchResults = [];
    
    foreach ($links as $shopeeLink) {
        $result = $results[$shopeeLink] ?? null;
        $batchResults[] = [
            'originalLink' => $shopeeLink,
            'shortLink' => $result['short_link'] ?? null,
            'longLink' => $result['long_link'] ?? null,
            'failCode' => $result ? null : 0
        ];
    }
    
    $response = [
        'data' => [
            'batchCustomLink' => $batchResults
        ]
    ];
    
    // If text mode, also return the replaced text
    if ($textMode && !empty($originalText)) {
        $replacements = [];
        foreach ($resolvedMapping as $original => $shopee) {
            $result = $results[$shopee] ?? null;
            if ($result && !empty($result['short_link'])) {
                $replacements[$original] = $result['short_link'];
            }
        }
        $response['replacedText'] = replaceLinksInText($originalText, $replacements);
        $response['textMode'] = true;
    }
    
    return $response;
}
?>
