# 📦 HƯỚNG DẪN UPLOAD LÊN HOSTING

## Bước 1: Giải nén file

Giải nén file `SHOPEE_API_COMPLETE.zip`

## Bước 2: Cấu hình Database

Mở file `db_connect.php` và sửa thông tin:

```php
$db_host = 'localhost';
$db_user = 'YOUR_DB_USER';       // ← Sửa
$db_pass = 'YOUR_DB_PASSWORD';   // ← Sửa  
$db_name = 'YOUR_DB_NAME';       // ← Sửa
```

## Bước 3: Upload lên Hosting

1. Mở **File Manager** trên hosting (cPanel/DirectAdmin)
2. Vào folder `public_html` hoặc nơi bạn muốn đặt API
3. Tạo folder mới tên `shopee_api`
4. Upload **TẤT CẢ** các file PHP vào folder `shopee_api`

## Bước 4: Test API

Truy cập: `https://yourdomain.com/shopee_api/check_connection.php`

Nếu thấy `{"success": true}` là OK!

## Bước 5: Cấu hình Frontend

Mở file `src/config.js` và sửa:

```js
export const API_BASE_URL = "https://yourdomain.com/shopee_api";
```

## Danh sách file quan trọng

| File | Chức năng |
|------|-----------|
| `db_connect.php` | Kết nối database |
| `voucher_files.php` | Quản lý file import + cascade delete |
| `save_vouchers.php` | Lưu voucher với file_id |
| `check_applicable.php` | Tìm mã áp dụng cho sản phẩm |
| `get_vouchers.php` | Lấy danh sách voucher |
| `delete_voucher.php` | Xóa voucher đơn lẻ |
| `update_voucher.php` | Sửa voucher |

---

**Lưu ý**: Database sẽ tự động tạo bảng khi lần đầu truy cập API!
