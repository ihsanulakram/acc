<?php
/**
 * Debug script to test shp.ee resolution
 * Usage: php test_resolve.php
 */

$testUrl = 'https://vn.shp.ee/mFmcsaB';

echo "Testing URL: $testUrl\n\n";

// Method 1: cURL with FOLLOWLOCATION
echo "=== Method 1: cURL FOLLOWLOCATION ===\n";
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $testUrl,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS => 20,
    CURLOPT_TIMEOUT => 20,
    CURLOPT_NOBODY => true,
    CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_SSL_VERIFYHOST => false,
]);
curl_exec($ch);
$finalUrl = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$redirectCount = curl_getinfo($ch, CURLINFO_REDIRECT_COUNT);
curl_close($ch);

echo "Final URL: $finalUrl\n";
echo "HTTP Code: $httpCode\n";
echo "Redirect Count: $redirectCount\n\n";

// Method 2: cURL with manual redirect tracking
echo "=== Method 2: Manual Redirect Tracking ===\n";
$url = $testUrl;
$redirects = [];
for ($i = 0; $i < 10; $i++) {
    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HEADER => true,
        CURLOPT_NOBODY => true,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        CURLOPT_SSL_VERIFYPEER => false,
    ]);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    echo "[$i] $url => HTTP $httpCode\n";
    $redirects[] = $url;
    
    // Check for redirect
    if ($httpCode >= 300 && $httpCode < 400) {
        if (preg_match('/^Location:\s*(.+)$/mi', $response, $m)) {
            $nextUrl = trim($m[1]);
            // Handle relative URLs
            if (strpos($nextUrl, 'http') !== 0) {
                $parsed = parse_url($url);
                $nextUrl = $parsed['scheme'] . '://' . $parsed['host'] . $nextUrl;
            }
            $url = $nextUrl;
            continue;
        }
    }
    break;
}

echo "\nFinal resolved URL: $url\n";

// Check if final URL is a product URL
echo "\n=== URL Analysis ===\n";
if (preg_match('/shopee\.vn\/[^\/]+\.(\d+)\.(\d+)/', $url, $m)) {
    echo "✅ Product URL detected! Shop ID: {$m[1]}, Item ID: {$m[2]}\n";
} elseif (preg_match('/s\.shopee\.vn/', $url)) {
    echo "⚠️ Short URL (s.shopee.co.id) - NOT suitable for Affiliate API!\n";
} elseif (preg_match('/shopee\.vn\/product\/(\d+)\/(\d+)/', $url, $m)) {
    echo "✅ Product URL (new format)! Shop ID: {$m[1]}, Item ID: {$m[2]}\n";
} else {
    echo "❓ Unknown format: $url\n";
}
?>
