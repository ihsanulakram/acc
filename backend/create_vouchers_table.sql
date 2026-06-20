-- SQL Script Compatible với MariaDB/MySQL Hosting
-- Chạy script này trong phpMyAdmin

-- Xóa table cũ nếu cần (OPTIONAL - bỏ comment nếu muốn reset)
-- DROP TABLE IF EXISTS vouchers;

-- Tạo table vouchers
CREATE TABLE IF NOT EXISTS vouchers (
    id INT(11) AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL,
    discount VARCHAR(50) DEFAULT NULL,
    min_spend VARCHAR(50) DEFAULT NULL,
    reward_type VARCHAR(50) DEFAULT NULL,
    source VARCHAR(100) DEFAULT NULL,
    product_link TEXT DEFAULT NULL,
    shop_id VARCHAR(50) DEFAULT NULL,
    item_id VARCHAR(50) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_code (code),
    KEY idx_code (code),
    KEY idx_shop_id (shop_id),
    KEY idx_item_id (item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Verify table đã tạo
SELECT 'Table vouchers created successfully!' AS message;
SHOW TABLES LIKE 'vouchers';
DESCRIBE vouchers;
