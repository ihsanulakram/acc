<?php
/**
 * Telegram Bot Webhook - Chuyển link Shopee sang Affiliate (v2 - Queue System)
 * Sử dụng Browser Worker để convert link
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

define('BOT_TOKEN', '8197617655:AAEGVK3J9iQBnH-CIB-XoYvZSOgy6vi9ur8');

// Debug mode
if (isset($_GET['debug'])) {
    header('Content-Type: application/json');
    require_once 'db_connect.php';
    global $conn;
    echo json_encode([
        'status' => 'ok',
        'php_version' => phpversion(),
        'db_connected' => !$conn->connect_error
    ]);
    exit;
}

// Lấy dữ liệu từ Telegram
$content = file_get_contents("php://input");
$update = json_decode($content, true);

if (!isset($update['message'])) exit;

$message = $update['message'];
$chatId = $message['chat']['id'] ?? null;
$text = $message['text'] ?? '';

if (!$chatId) exit;

// Lệnh /start
if ($text === '/start') {
    sendMessage($chatId, "🛒 Gửi link Shopee → Nhận link Affiliate!\n\n⚡ Hệ thống sử dụng Browser Worker để convert nhanh hơn.\n💡 Đảm bảo Worker đang chạy ở affiliate.shopee.co.id");
    exit;
}

// Tìm link Shopee
preg_match_all('/(https?:\/\/\S+)/i', $text, $matches);
$urls = array_filter($matches[0] ?? [], function($url) {
    return strpos($url, 'shopee') !== false || strpos($url, 'shp.ee') !== false;
});

if (empty($urls)) exit;

$urls = array_values($urls);
sendMessage($chatId, "⏳ Đang xử lý " . count($urls) . " link...\n💡 Worker đang convert, vui lòng chờ!");

// 1. Thêm links vào queue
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

$queueIds = [];
foreach ($urls as $url) {
    $escaped = $conn->real_escape_string($url);
    $conn->query("INSERT INTO conversion_queue (original_link, status) VALUES ('$escaped', 'pending')");
    $queueIds[] = $conn->insert_id;
}

// 2. Poll kết quả (tối đa 60 giây)
$startTime = time();
$timeout = 60;
$results = [];

while (time() - $startTime < $timeout) {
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

// 3. Tạo kết quả
$processedText = $text;
$successCount = 0;

foreach ($results as $originalLink => $data) {
    if ($data['status'] === 'completed' && $data['short_link']) {
        $processedText = str_replace($originalLink, $data['short_link'], $processedText);
        $successCount++;
    }
}

// 4. Gửi kết quả
if ($successCount > 0) {
    sendMessage($chatId, $processedText);
} else {
    sendMessage($chatId, "❌ Không thể convert. Hãy đảm bảo:\n1. Worker đang chạy ở affiliate.shopee.co.id\n2. Bạn đã đăng nhập tài khoản affiliate");
}

function sendMessage($chatId, $text) {
    $url = "https://api.telegram.org/bot" . BOT_TOKEN . "/sendMessage";
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
        'chat_id' => $chatId,
        'text' => $text,
        'parse_mode' => 'HTML'
    ]));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_exec($ch);
    curl_close($ch);
}
?>
