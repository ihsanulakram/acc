<?php
/**
 * Link Resolver - Bóc tách link Shopee từ URL rút gọn
 * dealgiare.com/xxx → shopee.co.id/product/xxx
 */

/**
 * Follow redirects để lấy URL cuối cùng
 */
function resolveUrl($url, $maxRedirects = 5) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => $maxRedirects,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_NOBODY => true, // Chỉ lấy headers, không tải content
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_SSL_VERIFYHOST => false,
    ]);
    curl_exec($ch);
    $finalUrl = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    // Nếu redirect thành công (200 hoặc 3xx)
    if ($httpCode >= 200 && $httpCode < 400) {
        return $finalUrl;
    }
    return $url; // Trả về URL gốc nếu không resolve được
}

/**
 * Kiểm tra xem URL có phải là link Shopee không
 */
function isShopeeUrl($url) {
    // Match all Shopee URL formats:
    // - shopee.co.id, shopee.co.th, shopee.sg (standard)
    // - shp.ee, vn.shp.ee, th.shp.ee (short links) 
    // - shope.ee (older short links)
    // - s.shopee.co.id (internal short)
    // - affiliate.shopee.co.id
    return preg_match('/shopee\.(vn|co\.th|sg|com\.my|co\.id|ph)|shp\.ee|shope\.ee|s\.shopee|affiliate\.shopee/i', $url);
}

/**
 * Kiểm tra xem URL có phải là link rút gọn CẦN resolve không
 * 
 * Shopee Affiliate API chấp nhận TẤT CẢ link Shopee kể cả:
 * s.shopee.co.id, shp.ee, share.shopee.co.id → KHÔNG cần resolve!
 * 
 * Chỉ resolve link KHÔNG phải Shopee (bit.ly, dealgiare.com, etc.)
 */
function needsResolving($url) {
    // Link Shopee → KHÔNG cần resolve, API chấp nhận hết!
    if (isShopeeUrl($url)) {
        return false;
    }
    
    // Các domain rút gọn phổ biến → cần resolve
    $shortenerDomains = [
        'dealgiare.com',
        'bit.ly',
        'bitly.com',
        'tinyurl.com',
        't.co',
        'goo.gl',
        'ow.ly',
        'is.gd',
        'buff.ly',
        'rebrand.ly',
        'cutt.ly',
        's.id',
        'link.to',
        'nghien.co',
    ];
    
    foreach ($shortenerDomains as $domain) {
        if (stripos($url, $domain) !== false) {
            return true;
        }
    }
    
    // Link lạ khác → thử resolve xem có phải Shopee không
    return true;
}

/**
 * Extract tất cả URLs từ text
 */
function extractUrls($text) {
    // Regex tìm tất cả URLs
    $pattern = '/https?:\/\/[^\s"\'\)\]<>，。！？]+/i';
    preg_match_all($pattern, $text, $matches);
    return array_unique($matches[0]);
}

/**
 * Extract và resolve tất cả Shopee links từ text
 * Trả về mapping: original_url => shopee_url
 */
function extractAndResolveShopeeLinks($text) {
    $urls = extractUrls($text);
    $resolved = [];
    
    foreach ($urls as $url) {
        // Clean URL (remove trailing punctuation)
        $url = rtrim($url, '.,;:!?)');
        
        if (isShopeeUrl($url)) {
            // Đã là link Shopee
            $resolved[$url] = $url;
        } elseif (needsResolving($url)) {
            // Thử resolve
            $finalUrl = resolveUrl($url);
            if (isShopeeUrl($finalUrl)) {
                $resolved[$url] = $finalUrl;
            }
        }
    }
    
    return $resolved;
}

/**
 * Thay thế các link trong text bằng affiliate links
 * @param string $text - Text gốc
 * @param array $replacements - Mapping: original_url => affiliate_url
 * @return string - Text đã thay thế
 */
function replaceLinksInText($text, $replacements) {
    foreach ($replacements as $original => $affiliate) {
        $text = str_replace($original, $affiliate, $text);
    }
    return $text;
}
?>
