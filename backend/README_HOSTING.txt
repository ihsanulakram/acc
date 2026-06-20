🚀 HƯỚNG DẪN CÀI ĐẶT BACKEND LÊN HOSTING
==========================================

📦 BƯỚC 1: CÀI ĐẶT DATABASE
----------------------------
1. Login cPanel hosting (vuvumiu.uk/cpanel)
2. Vào: MySQL Databases
3. GHI LẠI 3 THÔNG TIN:
   ✅ Database Name: vd: vuvumiu_shopee
   ✅ Database User: vd: vuvumiu_admin  
   ✅ Database Password: (nếu quên → reset password)

4. Vào phpMyAdmin
5. Chọn database vừa tạo
6. Import file: create_vouchers_table.sql
   (hoặc chạy SQL script trong file đó)

📤 BƯỚC 2: UPLOAD FILES
-----------------------
1. cPanel → File Manager
2. Navigate: public_html/
3. Tạo folder: shopee_api
4. Upload 4 files vào shopee_api/:
   ✅ db_connect.php
   ✅ save_vouchers.php
   ✅ get_vouchers.php
   ✅ delete_voucher.php

🔧 BƯỚC 3: SỬA DB_CONNECT.PHP
------------------------------
1. Mở file: shopee_api/db_connect.php
2. TÌM DÒNG NÀY (line 14-17):

   define('HOSTING_DB_USER', 'vuvumiu_REPLACE_ME');
   define('HOSTING_DB_PASS', 'REPLACE_ME');
   define('HOSTING_DB_NAME', 'vuvumiu_REPLACE_ME');

3. SỬA THÀNH (dùng thông tin từ Bước 1):

   define('HOSTING_DB_USER', 'vuvumiu_admin');
   define('HOSTING_DB_PASS', 'your_password_here');
   define('HOSTING_DB_NAME', 'vuvumiu_shopee');

4. Save Changes

✅ BƯỚC 4: TEST
---------------
Mở browser, truy cập:
https://vuvumiu.uk/shopee_api/get_vouchers.php

NẾU THÀNH CÔNG:
{
  "success": true,
  "vouchers": [],
  "total": 0
}

NẾU LỖI:
Sẽ thấy thông báo chi tiết:
- Environment: Hosting
- Error: (lỗi cụ thể)
- Hint: (gợi ý fix)

🎉 BƯỚC 5: SỬ DỤNG
-------------------
1. Quay lại React app (localhost)
2. Refresh (F5)
3. Import vouchers
4. ✅ Sẽ lưu vào database hosting thành công!

⚠️ LƯU Ý
---------
- HOSTING_DB_USER thường có format: vuvumiu_username
- HOSTING_DB_NAME thường có format: vuvumiu_dbname
- Password phải CHÍNH XÁC (copy từ cPanel)
- Table 'vouchers' phải TỒN TẠI trước khi test

📞 HỖ TRỢ
---------
Nếu vẫn lỗi, chụp màn hình response của:
https://vuvumiu.uk/shopee_api/get_vouchers.php
→ Gửi cho developer để debug
