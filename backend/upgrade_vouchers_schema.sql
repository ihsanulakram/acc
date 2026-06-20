-- COMPLETE VOUCHER CLASSIFICATION SCHEMA
-- Chạy từng dòng một trong phpMyAdmin

-- 1. Mở rộng voucher_type để chứa nhiều loại hơn
ALTER TABLE vouchers MODIFY COLUMN voucher_type VARCHAR(30) DEFAULT 'platform';

-- 2. Thêm category_id cho mã ngành hàng (nếu chưa có)
ALTER TABLE vouchers ADD COLUMN category_id VARCHAR(50) DEFAULT NULL;

-- 3. Thêm item_ids cho product voucher - lưu JSON array các item_id
ALTER TABLE vouchers ADD COLUMN item_ids TEXT DEFAULT NULL;

-- 4. Thêm cột nguồn gốc voucher: 'shopee' hoặc 'seller'
ALTER TABLE vouchers ADD COLUMN voucher_source VARCHAR(20) DEFAULT 'shopee';

-- 5. Index cho tìm kiếm nhanh
ALTER TABLE vouchers ADD INDEX idx_voucher_source (voucher_source);
ALTER TABLE vouchers ADD INDEX idx_category_id (category_id);
