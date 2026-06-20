# HƯỚNG DẪN DEPLOY LÊN HOSTING

## Files đã tạo:

1. **backend_hosting.zip** - Chứa tất cả file PHP backend
2. **frontend_dist.zip** - Chứa file frontend (HTML/JS/CSS) đã build

---

## BƯỚC 1: Upload Backend (API)

1. Giải nén `backend_hosting.zip`
2. Upload tất cả vào thư mục `/shopee_api/` trên hosting (hoặc thư mục bạn đã cấu hình)

**Cấu trúc thư mục trên hosting:**
```
/public_html/shopee_api/
├── db_connect.php          ← Cấu hình database
├── check_applicable.php    ← API lấy voucher
├── save_vouchers.php       ← API lưu voucher
├── convert_affiliate.php   ← API chuyển link affiliate
├── get_settings.php        ← API settings
├── ...
```

3. **Quan trọng:** Sửa file `db_connect.php` với thông tin database hosting của bạn:
```php
$host = 'localhost';      // Thường là localhost
$username = 'YOUR_DB_USER';
$password = 'YOUR_DB_PASS';
$database = 'YOUR_DB_NAME';
```

---

## BƯỚC 2: Upload Frontend

### Cách A: Cùng hosting với backend

1. Giải nén `frontend_dist.zip`  
2. Upload tất cả vào thư mục gốc `/public_html/` hoặc subdomain

### Cách B: Hosting riêng (Vercel, Netlify, Firebase)

1. Giải nén `frontend_dist.zip`
2. Upload lên hosting static

**Lưu ý:** Nếu dùng hosting khác domain với backend, cần đảm bảo CORS headers đúng trong các file PHP.

---

## BƯỚC 3: Cấu hình API URL

Trong file `dist/assets/index-*.js` hoặc trước khi build, đảm bảo `API_BASE_URL` đúng:

Hiện tại: `https://vuvumiu.uk/shopee_api`

Nếu khác, sửa file `src/config.js` rồi build lại:
```js
export const API_BASE_URL = "https://your-domain.com/shopee_api";
```

Sau đó chạy: `npm run build`

---

## BƯỚC 4: Kiểm tra

1. Truy cập URL frontend
2. Thử tìm mã với 1 link sản phẩm Shopee
3. Kiểm tra Console (F12) nếu có lỗi

---

## TROUBLESHOOTING

### Lỗi CORS:
Thêm vào đầu mỗi file PHP:
```php
header('Access-Control-Allow-Origin: *');
```

### Lỗi Database:
- Đảm bảo đã tạo database và import tables
- Check thông tin đăng nhập trong `db_connect.php`

### Lỗi 500:
- Check error log trên hosting
- Thử bật `display_errors` trong PHP để debug

---

**Chúc bạn deploy thành công! 🎉**
