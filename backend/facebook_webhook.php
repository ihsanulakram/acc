<?php
/**
 * Facebook Comment Bot - Tự động reply link Affiliate (v2 - Queue System)
 */

define('VERIFY_TOKEN', 'shopee_aff_bot_2026');
define('PAGE_ACCESS_TOKEN', 'EAAPgLwow4E8BQeULZAr8K6LTmxw3oJ9dQ4GmqXAZBOlmalzQGFRA6wMq73cvH2fJySv5BNBVnYjSvrfWfQ17igRmqwh0eU4AtX1m28ZBNVgIgUVP9nbNMYiSGAMiWHQ6chx3lVCizrFjYBZBQzgnKJZCY30Of4hsJEXNYrP6wikDH865wWllcm65FF32Nygsw5p9DgmIHIDk2HMnClkJYdsZCZBcgd4QhE0CqaCPI5qbgZDZD');

// Xác minh webhook
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $mode = $_GET['hub_mode'] ?? '';
    $token = $_GET['hub_verify_token'] ?? '';
    $challenge = $_GET['hub_challenge'] ?? '';
    
    if ($mode === 'subscribe' && $token === VERIFY_TOKEN) {
        echo $challenge;
        exit;
    }
    http_response_code(403);
    exit;
}

// Xử lý webhook
$input = file_get_contents('php://input');
$data = json_decode($input, true);

file_put_contents('fb_webhook_log.txt', date('Y-m-d H:i:s') . "\n" . $input . "\n---\n", FILE_APPEND);

if (!$data || !isset($data['entry'])) exit;

require_once 'db_connect.php';
global $conn;

$conn->query("CREATE TABLE IF NOT EXISTS conversion_queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status VARCHAR(20) DEFAULT 'pending',
    original_link TEXT,
    short_link TEXT,
    error_msg TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)");

foreach ($data['entry'] as $entry) {
    if (!isset($entry['changes'])) continue;
    
    foreach ($entry['changes'] as $change) {
        if ($change['field'] !== 'feed') continue;
        
        $value = $change['value'] ?? [];
        if (($value['item'] ?? '') !== 'comment' || ($value['verb'] ?? '') !== 'add') continue;
        
        $commentId = $value['comment_id'] ?? '';
        $message = $value['message'] ?? '';
        
        if (empty($message) || !containsShopeeLink($message)) continue;
        
        // Tìm links
        preg_match_all('/(https?:\/\/\S+)/i', $message, $matches);
        $shopeeUrls = array_filter($matches[0] ?? [], function($url) {
            return strpos($url, 'shopee') !== false || strpos($url, 'shp.ee') !== false;
        });
        
        if (empty($shopeeUrls)) continue;
        
        // Thêm vào queue
        $queueIds = [];
        foreach ($shopeeUrls as $url) {
            $escaped = $conn->real_escape_string($url);
            $conn->query("INSERT INTO conversion_queue (original_link, status) VALUES ('$escaped', 'pending')");
            $queueIds[] = $conn->insert_id;
        }
        
        // Poll kết quả (tối đa 45 giây)
        $startTime = time();
        $results = [];
        
        while (time() - $startTime < 45) {
            sleep(2);
            
            $idStr = implode(',', $queueIds);
            $res = $conn->query("SELECT * FROM conversion_queue WHERE id IN ($idStr)");
            
            $allDone = true;
            $results = [];
            
            while ($row = $res->fetch_assoc()) {
                $results[$row['original_link']] = $row;
                if ($row['status'] !== 'completed' && $row['status'] !== 'error') {
                    $allDone = false;
                }
            }
            
            if ($allDone) break;
        }
        
        // Thay thế links
        $processedMessage = $message;
        foreach ($results as $originalLink => $data) {
            if ($data['status'] === 'completed' && $data['short_link']) {
                $processedMessage = str_replace($originalLink, $data['short_link'], $processedMessage);
            }
        }
        
        // Reply nếu có thay đổi
        if ($processedMessage !== $message) {
            replyToComment($commentId, $processedMessage);
        }
    }
}

function containsShopeeLink($text) {
    return strpos($text, 'shopee') !== false || strpos($text, 'shp.ee') !== false;
}

function replyToComment($commentId, $message) {
    $url = "https://graph.facebook.com/v18.0/{$commentId}/comments";
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
        'message' => $message,
        'access_token' => PAGE_ACCESS_TOKEN
    ]));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    file_put_contents('fb_reply_log.txt', date('Y-m-d H:i:s') . 
        "\nComment: $commentId\nMessage: $message\nHTTP: $httpCode\n---\n", FILE_APPEND);
}
?>
