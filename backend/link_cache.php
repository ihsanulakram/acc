<?php
/**
 * Link Cache - Lưu trữ link đã convert để tránh gọi API lặp lại
 */

require_once 'db_connect.php';

class LinkCache {
    private $conn;
    
    public function __construct($conn) {
        $this->conn = $conn;
        $this->ensureTableExists();
    }
    
    /**
     * Tạo bảng cache nếu chưa có
     */
    private function ensureTableExists() {
        $sql = "CREATE TABLE IF NOT EXISTS link_cache (
            id INT AUTO_INCREMENT PRIMARY KEY,
            original_url VARCHAR(1000) NOT NULL,
            original_hash VARCHAR(64) NOT NULL UNIQUE,
            short_link VARCHAR(500),
            long_link VARCHAR(1000),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_hash (original_hash),
            INDEX idx_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
        $this->conn->query($sql);
    }
    
    /**
     * Tạo hash của URL để làm key
     */
    private function hashUrl($url) {
        return hash('sha256', trim($url));
    }
    
    /**
     * Lấy link từ cache
     * @param string $originalUrl - URL gốc
     * @param int $maxAgeHours - Thời gian tối đa của cache (giờ)
     * @return array|null - ['short_link' => ..., 'long_link' => ...] hoặc null
     */
    public function get($originalUrl, $maxAgeHours = 24) {
        $hash = $this->hashUrl($originalUrl);
        
        $stmt = $this->conn->prepare(
            "SELECT short_link, long_link FROM link_cache 
             WHERE original_hash = ? 
             AND created_at > DATE_SUB(NOW(), INTERVAL ? HOUR)"
        );
        $stmt->bind_param("si", $hash, $maxAgeHours);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($row = $result->fetch_assoc()) {
            return $row;
        }
        return null;
    }
    
    /**
     * Lưu link vào cache
     */
    public function set($originalUrl, $shortLink, $longLink = null) {
        $hash = $this->hashUrl($originalUrl);
        
        // Xóa cache cũ nếu có
        $stmt = $this->conn->prepare("DELETE FROM link_cache WHERE original_hash = ?");
        $stmt->bind_param("s", $hash);
        $stmt->execute();
        
        // Thêm mới
        $stmt = $this->conn->prepare(
            "INSERT INTO link_cache (original_url, original_hash, short_link, long_link) VALUES (?, ?, ?, ?)"
        );
        $stmt->bind_param("ssss", $originalUrl, $hash, $shortLink, $longLink);
        return $stmt->execute();
    }
    
    /**
     * Lấy nhiều links từ cache cùng lúc
     * @param array $urls - Danh sách URLs
     * @return array - Mapping: url => ['short_link' => ..., 'long_link' => ...]
     */
    public function getMultiple($urls, $maxAgeHours = 24) {
        if (empty($urls)) return [];
        
        $cached = [];
        foreach ($urls as $url) {
            $result = $this->get($url, $maxAgeHours);
            if ($result) {
                $cached[$url] = $result;
            }
        }
        return $cached;
    }
    
    /**
     * Lưu nhiều links vào cache cùng lúc
     * @param array $results - Mapping: url => ['short_link' => ..., 'long_link' => ...]
     */
    public function setMultiple($results) {
        foreach ($results as $url => $data) {
            $this->set($url, $data['short_link'] ?? null, $data['long_link'] ?? null);
        }
    }
    
    /**
     * Xóa cache cũ hơn N giờ
     */
    public function cleanup($maxAgeHours = 48) {
        $stmt = $this->conn->prepare(
            "DELETE FROM link_cache WHERE created_at < DATE_SUB(NOW(), INTERVAL ? HOUR)"
        );
        $stmt->bind_param("i", $maxAgeHours);
        return $stmt->execute();
    }
}
?>
