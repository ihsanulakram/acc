CREATE TABLE IF NOT EXISTS `shop_vouchers` (
  `id` int(11) UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `discount` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `min_spend` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `start_time` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `end_time` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `usage_limit` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_voucher` (`shop_id`,`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
