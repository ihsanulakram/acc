<?php
/**
 * CRON WORKER - Xử lý queue affiliate links tự động bằng Cookie
 * 
 * Cách sử dụng:
 * 1. Chạy thủ công: php cron_worker.php
 * 2. Hoặc cài cron job mỗi 5 phút (xem hướng dẫn bên dưới)
 * 
 * Yêu cầu: Cookie và Headers đã được lưu trong database (app_settings)
 */

// Chạy từ CLI hoặc có secret key
$secret = $_GET['secret'] ?? '';
$validSecret = 'shopee_cron_2024'; // Đổi thành key bí mật của bạn

if (php_sapi_name() !== 'cli' && $secret !== $validSecret) {
    header("Content-Type: application/json");
    die(json_encode(['error' => 'Unauthorized. Append ?secret=' . $validSecret]));
}

// Set JSON header early
if (php_sapi_name() !== 'cli') {
    header("Content-Type: application/json");
}

// Helper functions
function logAction($conn, $mode, $action, $message, $linksProcessed = 0) {
    if (!$conn) return;
    $mode = $conn->real_escape_string($mode);
    $action = $conn->real_escape_string($action);
    $message = $conn->real_escape_string($message);
    $conn->query("INSERT INTO worker_logs (mode, action, message, links_processed) 
                  VALUES ('$mode', '$action', '$message', $linksProcessed)");
}

function output($data) {
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

require __DIR__ . '/db_connect.php';

// Ensure tables exist
$conn->query("CREATE TABLE IF NOT EXISTS conversion_queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status VARCHAR(20) DEFAULT 'pending',
    original_link TEXT,
    short_link TEXT,
    error_msg TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)");

$conn->query("CREATE TABLE IF NOT EXISTS worker_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mode VARCHAR(20),
    action VARCHAR(50),
    message TEXT,
    links_processed INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)");

// Check worker mode setting
$modeResult = $conn->query("SELECT setting_value FROM app_settings WHERE setting_key = 'worker_mode'");
$modeRow = $modeResult ? $modeResult->fetch_assoc() : null;
$workerMode = $modeRow ? $modeRow['setting_value'] : 'auto';

// If mode is 'worker' only, skip cron processing
if ($workerMode === 'worker') {
    logAction($conn, 'cookie', 'skipped', 'Worker mode enabled, skipping cron');
    output(['status' => 'skipped', 'message' => 'Mode is set to worker only']);
    exit;
}

// Get pending tasks
$batchSize = 50;
$result = $conn->query("SELECT * FROM conversion_queue WHERE status = 'pending' ORDER BY id ASC LIMIT $batchSize");

if (!$result || $result->num_rows === 0) {
    output(['status' => 'idle', 'message' => 'No pending tasks']);
    exit;
}

$tasks = [];
$taskIds = [];
while ($row = $result->fetch_assoc()) {
    $tasks[] = $row;
    $taskIds[] = $row['id'];
}

// Mark as processing
$idStr = implode(',', $taskIds);
$conn->query("UPDATE conversion_queue SET status = 'processing' WHERE id IN ($idStr)");

// Load cookies and headers from database
$configResult = $conn->query("SELECT * FROM app_settings WHERE setting_key IN ('aff_cookies', 'aff_headers')");
$config = [];
while ($row = $configResult->fetch_assoc()) {
    $config[$row['setting_key']] = $row['setting_value'];
}

$cookies = json_decode($config['aff_cookies'] ?? '{}', true) ?? [];
$headers = json_decode($config['aff_headers'] ?? '{}', true) ?? [];

if (empty($cookies)) {
    // Revert to pending
    $conn->query("UPDATE conversion_queue SET status = 'pending' WHERE id IN ($idStr)");
    logAction($conn, 'cookie', 'error', 'No cookies configured');
    output(['error' => 'No cookies configured']);
    exit;
}

// Build Cookie String
$cookieList = [];
foreach ($cookies as $k => $v) {
    if ($v) $cookieList[] = "$k=$v";
}
$cookieString = implode('; ', $cookieList);

// Build Headers
$curlHeaders = [
    'authority: affiliate.shopee.co.id',
    'accept: application/json, text/plain, */*',
    'accept-language: vi-VN,vi;q=0.9',
    'af-ac-enc-dat: ' . ($headers['af-ac-enc-dat'] ?? ''),
    'af-ac-enc-sz-token: ' . ($headers['af-ac-enc-sz-token'] ?? ''),
    'affiliate-program-type: 1',
    'content-type: application/json; charset=UTF-8',
    'csrf-token: ' . ($cookies['csrftoken'] ?? ''),
    'origin: https://affiliate.shopee.co.id',
    'referer: https://affiliate.shopee.co.id/offer/custom_link',
    'sec-ch-ua: "Google Chrome";v="143", "Chromium";v="143"',
    'sec-ch-ua-mobile: ?1',
    'sec-ch-ua-platform: "Android"',
    'sec-fetch-dest: empty',
    'sec-fetch-mode: cors',
    'sec-fetch-site: same-origin',
    'user-agent: ' . ($headers['user-agent'] ?? 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36'),
    'x-sap-ri: ' . ($headers['x-sap-ri'] ?? ''),
    'x-sap-sec: ' . ($headers['x-sap-sec'] ?? ''),
    'x-sz-sdk-version: ' . ($headers['x-sz-sdk-version'] ?? '1.12.21')
];

// Build payload
$linkParams = [];
foreach ($tasks as $task) {
    $linkParams[] = ['originalLink' => $task['original_link'], 'advancedLinkParams' => new stdClass()];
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
    CURLOPT_TIMEOUT => 60,
    CURLOPT_COOKIE => $cookieString,
    CURLOPT_ENCODING => 'gzip, deflate, br',
    CURLOPT_SSLVERSION => 6,
]);

$response = curl_exec($ch);
$error = curl_error($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($error) {
    $conn->query("UPDATE conversion_queue SET status = 'pending' WHERE id IN ($idStr)");
    logAction($conn, 'cookie', 'error', 'cURL error: ' . $error);
    output(['error' => 'cURL error: ' . $error]);
    exit;
}

// Parse response
$data = json_decode($response, true);

if (!$data || !isset($data['data']['batchCustomLink'])) {
    $conn->query("UPDATE conversion_queue SET status = 'pending' WHERE id IN ($idStr)");
    logAction($conn, 'cookie', 'error', 'Invalid API response');
    output(['error' => 'Invalid API response', 'response' => $response]);
    exit;
}

$results = $data['data']['batchCustomLink'];
$successCount = 0;
$errorCount = 0;
$authError = false;

foreach ($results as $index => $item) {
    $task = $tasks[$index] ?? null;
    if (!$task) continue;
    
    $taskId = $task['id'];
    
    // Check for auth error 90309999
    if (isset($item['failCode']) && $item['failCode'] == 90309999) {
        $authError = true;
        $conn->query("UPDATE conversion_queue SET status = 'pending', error_msg = 'Cookie expired' WHERE id = $taskId");
        $errorCount++;
        continue;
    }
    
    if (!empty($item['shortLink'])) {
        $shortLink = $conn->real_escape_string($item['shortLink']);
        $conn->query("UPDATE conversion_queue SET status = 'completed', short_link = '$shortLink' WHERE id = $taskId");
        $successCount++;
    } else {
        $failCode = $item['failCode'] ?? 'Unknown';
        $conn->query("UPDATE conversion_queue SET status = 'error', error_msg = 'failCode: $failCode' WHERE id = $taskId");
        $errorCount++;
    }
}

// Update last cron run time
$now = date('Y-m-d H:i:s');
$conn->query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('last_cron_run', '$now')
              ON DUPLICATE KEY UPDATE setting_value = '$now'");

// Log action
$message = $authError 
    ? "Cookie expired! Need refresh. Success: $successCount, Error: $errorCount"
    : "Completed: Success: $successCount, Error: $errorCount";

logAction($conn, 'cookie', 'process', $message, $successCount);

// If auth error and mode is auto, we should notify that worker is needed
if ($authError && $workerMode === 'auto') {
    logAction($conn, 'cookie', 'fallback', 'Switching to Worker mode due to expired cookie');
}

output([
    'status' => 'completed',
    'processed' => count($tasks),
    'success' => $successCount,
    'error' => $errorCount,
    'auth_error' => $authError,
    'message' => $message
]);

$conn->close();
?>
