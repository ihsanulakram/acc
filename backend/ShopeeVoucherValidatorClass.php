<?php
/**
 * ShopeeVoucherValidator Class - Extracted for clean include
 * This file ONLY contains the class definition, no headers or main handler
 */

class ShopeeVoucherValidator {
    private $baseApi = "https://shopee.co.id/api/v4";
    private $cookie = "";
    private $csrfToken = "";
    private $headers = [];
    private $conn;
    
    public function __construct($dbConnection = null) {
        $this->conn = $dbConnection;
        $this->loadCookie();
        $this->setupHeaders();
    }
    
    /**
     * Load cookie từ database (app_settings table) - same as affiliate link converter
     */
    private function loadCookie() {
        if ($this->conn) {
            try {
                $result = $this->conn->query("SELECT setting_value FROM app_settings WHERE setting_key = 'aff_cookies'");
                if ($result && $row = $result->fetch_assoc()) {
                    $cookiesArray = json_decode($row['setting_value'], true);
                    if (is_array($cookiesArray)) {
                        // Convert cookies array to string format: "key=value; key2=value2"
                        $cookieString = "";
                        foreach ($cookiesArray as $k => $v) {
                            $cookieString .= "$k=$v; ";
                        }
                        $this->cookie = rtrim($cookieString, "; ");
                    }
                }
            } catch (Exception $e) {
                // Fallback to file if DB fails
                $this->loadCookieFromFile();
            }
        } else {
            $this->loadCookieFromFile();
        }
        
        // Extract CSRF token từ cookie
        if (preg_match('/csrftoken=([a-zA-Z0-9]+)/', $this->cookie, $match)) {
            $this->csrfToken = $match[1];
        }
    }
    
    private function loadCookieFromFile() {
        $cookieFile = __DIR__ . '/cookies.json';
        if (file_exists($cookieFile)) {
            $data = json_decode(file_get_contents($cookieFile), true);
            $this->cookie = $data['shopee_cookie'] ?? '';
        }
    }
    
    private function setupHeaders() {
        $this->headers = [
            'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept: application/json',
            'Accept-Language: vi-VN,vi;q=0.9,en;q=0.8',
            'Referer: https://shopee.co.id/',
            'Content-Type: application/json',
            'X-Shopee-Language: vi',
            'X-Requested-With: XMLHttpRequest',
            'X-Csrftoken: ' . $this->csrfToken,
            'Cookie: ' . $this->cookie
        ];
    }
    
    /**
     * Gọi API với cURL
     */
    private function callApi($url, $method = 'GET', $data = null) {
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 15);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $this->headers);
        
        if ($method === 'POST' && $data) {
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        }
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            return ['error' => true, 'message' => $error];
        }
        
        $decoded = json_decode($response, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            return ['error' => true, 'message' => 'Invalid JSON response', 'raw' => substr($response, 0, 500)];
        }
        
        return ['error' => false, 'http_code' => $httpCode, 'data' => $decoded];
    }
    
    /**
     * Parse shop_id và item_id từ URL
     */
    public function parseUrl($url) {
        $shopId = null;
        $itemId = null;
        
        // Expand short URL if needed
        $url = $this->expandShortUrl($url);
        
        // Pattern 1: i.SHOP_ID.ITEM_ID
        if (preg_match('/i\.(\d+)\.(\d+)/', $url, $matches)) {
            $shopId = $matches[1];
            $itemId = $matches[2];
        }
        
        // Pattern 2: product/SHOP_ID/ITEM_ID
        if (!$shopId && preg_match('/product\/(\d+)\/(\d+)/', $url, $matches)) {
            $shopId = $matches[1];
            $itemId = $matches[2];
        }
        
        return [
            'success' => ($shopId && $itemId),
            'shop_id' => $shopId,
            'item_id' => $itemId,
            'expanded_url' => $url
        ];
    }
    
    private function expandShortUrl($url) {
        if (preg_match('/(s\.shopee|shope\.ee)/i', $url)) {
            $ch = curl_init($url);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($ch, CURLOPT_MAXREDIRS, 5);
            curl_setopt($ch, CURLOPT_TIMEOUT, 10);
            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0');
            curl_exec($ch);
            $finalUrl = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
            curl_close($ch);
            return $finalUrl ?: $url;
        }
        return $url;
    }
    
    /**
     * Lấy thông tin sản phẩm từ Shopee API
     */
    public function getProductDetails($shopId, $itemId) {
        $url = "{$this->baseApi}/item/get?itemid={$itemId}&shopid={$shopId}";
        $result = $this->callApi($url);
        
        if ($result['error']) {
            return ['success' => false, 'message' => $result['message']];
        }
        
        $data = $result['data'];
        if (!isset($data['data']) || !$data['data']) {
            return ['success' => false, 'message' => 'Không tìm thấy sản phẩm'];
        }
        
        $item = $data['data'];
        $modelId = 0;
        $price = 0;
        
        if (isset($item['models']) && count($item['models']) > 0) {
            $modelId = $item['models'][0]['modelid'] ?? 0;
            $price = $item['models'][0]['price'] ?? $item['price'] ?? 0;
        } else {
            $price = $item['price'] ?? 0;
        }
        
        // Shopee price thường nhân 100000
        $priceFormatted = $price / 100000;
        
        return [
            'success' => true,
            'product' => [
                'name' => $item['name'] ?? '',
                'shop_id' => $shopId,
                'item_id' => $itemId,
                'model_id' => $modelId,
                'price' => $price,
                'price_formatted' => number_format($priceFormatted, 0, ',', '.') . 'đ',
                'image' => isset($item['image']) ? "https://cf.shopee.co.id/file/{$item['image']}" : '',
                'shop_name' => $item['shop_location'] ?? '',
                'category_id' => $item['catid'] ?? 0
            ]
        ];
    }
    
    /**
     * Validate voucher với sản phẩm cụ thể
     * Sử dụng endpoint kiểm tra eligibility
     */
    public function validateVoucher($shopId, $itemId, $modelId, $price, $voucherCode) {
        // Kiểm tra cookie
        if (empty($this->cookie)) {
            return [
                'success' => false,
                'valid' => null,
                'message' => 'Chưa có cookie Shopee. Vui lòng cập nhật cookie trong Admin.',
                'need_cookie' => true
            ];
        }
        
        // Endpoint validate voucher (có thể thay đổi, đây là các endpoint phổ biến)
        $endpoints = [
            // Endpoint 1: Voucher wallet check
            "{$this->baseApi}/voucher_wallet/check_voucher_code",
            // Endpoint 2: Promotion validate
            "{$this->baseApi}/voucher/check_shop_voucher",
        ];
        
        $payload = [
            'voucher_code' => strtoupper($voucherCode),
            'shopid' => intval($shopId),
            'itemid' => intval($itemId),
            'modelid' => intval($modelId),
            'quantity' => 1,
            'price' => intval($price),
            // Cart simulation
            'selected_items' => [[
                'shopid' => intval($shopId),
                'itemid' => intval($itemId),
                'modelid' => intval($modelId),
                'quantity' => 1,
                'price' => intval($price)
            ]]
        ];
        
        // Thử từng endpoint
        foreach ($endpoints as $endpoint) {
            $result = $this->callApi($endpoint, 'POST', $payload);
            
            if (!$result['error'] && isset($result['data'])) {
                $data = $result['data'];
                
                // Phân tích response
                if (isset($data['data'])) {
                    $voucherData = $data['data'];
                    
                    // Check các trường phổ biến
                    if (isset($voucherData['is_valid']) || isset($voucherData['valid'])) {
                        $isValid = $voucherData['is_valid'] ?? $voucherData['valid'] ?? false;
                        return [
                            'success' => true,
                            'valid' => $isValid,
                            'message' => $isValid 
                                ? '✅ Mã áp dụng được cho sản phẩm này!' 
                                : ($voucherData['error_message'] ?? $voucherData['msg'] ?? '❌ Mã không áp dụng được'),
                            'discount_value' => $voucherData['discount_value'] ?? 0,
                            'raw_response' => $voucherData
                        ];
                    }
                    
                    // Nếu có voucher info = có thể valid
                    if (isset($voucherData['voucher']) || isset($voucherData['promotion_id'])) {
                        return [
                            'success' => true,
                            'valid' => true,
                            'message' => '✅ Mã có thể áp dụng được!',
                            'raw_response' => $voucherData
                        ];
                    }
                }
                
                // Error response
                if (isset($data['error']) || isset($data['error_msg'])) {
                    $errorMsg = $data['error_msg'] ?? $data['error'] ?? $data['message'] ?? 'Lỗi không xác định';
                    return [
                        'success' => true,
                        'valid' => false,
                        'message' => "❌ " . $errorMsg
                    ];
                }
            }
        }
        
        // Fallback: Không thể xác định
        return [
            'success' => false,
            'valid' => null,
            'message' => '⚠️ Không thể kiểm tra. Có thể cookie hết hạn hoặc API thay đổi.',
            'need_cookie' => true
        ];
    }
    
    /**
     * Validate nhiều voucher cùng lúc
     */
    public function batchValidate($shopId, $itemId, $modelId, $price, $voucherCodes) {
        $results = [];
        $delay = 500000; // 0.5 giây delay giữa các request để tránh rate limit
        
        foreach ($voucherCodes as $code) {
            $code = trim($code);
            if (empty($code)) continue;
            
            $result = $this->validateVoucher($shopId, $itemId, $modelId, $price, $code);
            $results[$code] = $result;
            
            usleep($delay);
        }
        
        return $results;
    }
    
    /**
     * Kiểm tra cookie còn hoạt động
     */
    public function testCookie() {
        if (empty($this->cookie)) {
            return ['valid' => false, 'message' => 'Chưa có cookie'];
        }
        
        // Thử gọi API đơn giản
        $url = "{$this->baseApi}/account/basic";
        $result = $this->callApi($url);
        
        if (!$result['error'] && isset($result['data']['data'])) {
            $userData = $result['data']['data'];
            return [
                'valid' => true,
                'message' => 'Cookie hoạt động',
                'username' => $userData['username'] ?? $userData['shopname'] ?? 'Unknown'
            ];
        }
        
        return ['valid' => false, 'message' => 'Cookie hết hạn hoặc không hợp lệ'];
    }
    
    /**
     * Get cookie status (for debugging)
     */
    public function getCookieStatus() {
        return [
            'has_cookie' => !empty($this->cookie),
            'cookie_length' => strlen($this->cookie),
            'has_csrf' => !empty($this->csrfToken)
        ];
    }
}
