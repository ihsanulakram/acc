-- Create Database
CREATE DATABASE IF NOT EXISTS `shopee_hunter_db`;
USE `shopee_hunter_db`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL, -- Storing plain text as per "basic" request, but MD5/Bcrypt recommended
  `rank` varchar(20) NOT NULL DEFAULT 'Free', -- 'Free', 'VIP', 'Admin'
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample Users
-- Password is '123456'
INSERT INTO `users` (`username`, `password`, `rank`) VALUES
('admin', '123456', 'Admin'),
('vipuser', '123456', 'VIP'),
('freeuser', '123456', 'Free');

-- Table: import_batches (Lưu các đợt import)
CREATE TABLE IF NOT EXISTS `import_batches` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `batch_name` varchar(255) NOT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `item_count` int(11) DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table: stored_products (Lưu chi tiết sản phẩm)
CREATE TABLE IF NOT EXISTS `stored_products` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `batch_id` int(11) NOT NULL,
  `itemid` bigint(20) NOT NULL,
  `shopid` bigint(20) NOT NULL,
  `name` text NOT NULL,
  `image` varchar(255) DEFAULT NULL,
  `price` bigint(20) DEFAULT 0,
  `price_before_discount` bigint(20) DEFAULT 0,
  `discount` varchar(50) DEFAULT NULL,
  `sold` int(11) DEFAULT 0,
  `raw_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin, -- Lưu full JSON gốc để dùng lại logic cũ
  PRIMARY KEY (`id`),
  KEY `batch_id` (`batch_id`),
  CONSTRAINT `fk_batch` FOREIGN KEY (`batch_id`) REFERENCES `import_batches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
