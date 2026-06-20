<?php
/**
 * Template Link API
 * Handles: Resolution -> Grafting -> Wrapping
 */
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit(0);

require 'db_connect.php';
require_once 'link_resolver.php'; // Reuse existing resolution logic

// AUTO FIX 2: Ensure short_links table can hold LONG urls
// checking specifically for shopee_link column
$conn->query("ALTER TABLE short_links MODIFY shopee_link TEXT");
$conn->query("ALTER TABLE short_links MODIFY original_link TEXT");

// --- HELPER FUNCTIONS ---

function getTemplate($conn, $source) {
    // Map source to setting key
    $keyMap = [
        'facebook' => 'aff_template_facebook',
        'youtube' => 'aff_template_youtube'
    ];
    $key = $keyMap[$source] ?? 'aff_template_facebook';
    
    $stmt = $conn->prepare("SELECT setting_value FROM app_settings WHERE setting_key = ?");
    $stmt->bind_param("s", $key);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($row = $res->fetch_assoc()) {
        return $row['setting_value'];
    }
    return '';
}

function wrapLink($conn, $longLink) {
    // Generate 6-char code
    $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    $code = '';
    
    for ($attempt = 0; $attempt < 5; $attempt++) {
        $code = '';
        for ($i = 0; $i < 6; $i++) {
            $code .= $chars[random_int(0, strlen($chars) - 1)];
        }
        
        // Check uniqueness
        $stmt = $conn->prepare("SELECT id FROM short_links WHERE short_code = ?");
        $stmt->bind_param("s", $code);
        $stmt->execute();
        if ($stmt->get_result()->num_rows === 0) break;
    }
    
    // Save to DB
    $stmt = $conn->prepare("INSERT INTO short_links (short_code, shopee_link, original_link) VALUES (?, ?, ?)");
    $placeholderOriginal = ''; // We don't really have a separate "original" in this context aside from the input
    $stmt->bind_param("sss", $code, $longLink, $placeholderOriginal);
    
    if ($stmt->execute()) {
        return 'https://vuvumiu.uk/' . $code;
    }
    return null;
}

// --- MAIN LOGIC ---

$input = json_decode(file_get_contents("php://input"), true);
$link = $input['link'] ?? '';
$source = $input['source'] ?? 'facebook'; // facebook | youtube

if (!$link) {
    echo json_encode(['status' => 'error', 'message' => 'Vui lòng nhập link sản phẩm!']);
    exit;
}

// 1. Resolve Link (Handle short links, e.g. https://s.shopee.co.id/...)
$resolvedLink = $link;
if (needsResolving($link)) {
    $resolvedLink = resolveUrl($link);
}

// 2. Extract Product Info cleanly
// Expected format: shopee.co.id/product/SHOP_ID/PRODUCT_ID or shopee.co.id/name-i.SHOP_ID.PRODUCT_ID
preg_match('/(?:product\/|i\.)(\d+)\/(\d+)/', $resolvedLink, $matches);
if (!$matches && preg_match('/(?:product\/|i\.)(\d+)\.(\d+)/', $resolvedLink, $matches2)) {
    $matches = $matches2;
}

if (!$matches) {
    // Fail safe: If we can't find product ID, just use the resolved link but strip params
    $cleanLink = strtok($resolvedLink, '?');
} else {
    // Reconstruct standard Clean URL
    $cleanLink = "https://shopee.co.id/product/" . $matches[1] . "/" . $matches[2];
}

// 3. Get Template Query Params from DB
$templateFull = getTemplate($conn, $source);
if (!$templateFull) {
    echo json_encode(['status' => 'error', 'message' => "Chưa có Link Mẫu cho nguồn '$source'. Vui lòng vào cài đặt để thêm!"]);
    exit;
}

// Extract query string from template - STRICT MODE
// We don't use parse_url because it might re-order or mess up specific encodings
// We simply take everything after the first '?'
if (strpos($templateFull, '?') !== false) {
    $parts = explode('?', $templateFull, 2);
    $queryPart = $parts[1];
} else {
    // Maybe the user pasted just the parameters? e.g. "utm_source=..."
    // If it contains '=' it's likely parameters
    if (strpos($templateFull, '=') !== false) {
        $queryPart = $templateFull;
    } else {
         echo json_encode(['status' => 'error', 'message' => 'Link Mẫu không hợp lệ (không tìm thấy tham số tracking sau dấu ?)!']);
         exit;
    }
}

// 4. Grafting: New Link = Clean Product + Template Query
$finalLongLink = $cleanLink . '?' . $queryPart;

// 5. Wrapping Disabled (User Request)
// $finalShortLink = wrapLink($conn, $finalLongLink);
$finalShortLink = $finalLongLink; // DIRECT LONG LINK

if ($finalShortLink) {
    echo json_encode([
        'status' => 'success',
        'short_link' => $finalShortLink, // Returning LONG link here as per request
        'long_link' => $finalLongLink,
        'resolved_from' => $link
    ]);
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Lỗi khi tạo link rút gọn (Database Error)'
    ]);
}

$conn->close();
?>
