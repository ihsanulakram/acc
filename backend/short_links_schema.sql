-- Short Links Table for Custom Domain Wrapper
-- Run this SQL in your database (phpMyAdmin or MySQL client)

CREATE TABLE IF NOT EXISTS short_links (
    id INT AUTO_INCREMENT PRIMARY KEY,
    short_code VARCHAR(50) UNIQUE NOT NULL,
    shopee_link VARCHAR(500) NOT NULL,
    original_link VARCHAR(500),
    click_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_clicked_at TIMESTAMP NULL,
    INDEX idx_short_code (short_code),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
