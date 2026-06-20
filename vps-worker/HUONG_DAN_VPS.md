# HƯỚNG DẪN VPS - WORKER v5.1

## THÔNG TIN VPS
- Host: 103.232.121.96
- User: root
- Pass: Shopee@2026
- OS: Ubuntu 20.04

---

## CÁC BƯỚC THỰC HIỆN

### Bước 1: Deploy code lên VPS (từ máy Windows)

Mở PowerShell trên máy Windows, chạy:

```powershell
cd "C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\vps-worker"
.\deploy_vps.bat
```

Script sẽ:
1. Upload worker.js, login_on_vps.js, package.json lên VPS
2. Chạy setup script trên VPS (cài Node.js, Chromium, npm)
3. Khởi động worker với PM2

### Bước 2: Đăng nhập Shopee (chỉ làm 1 lần)

Sau khi deploy xong, mở **PowerShell mới**:

```powershell
ssh root@103.232.121.96
# Nhập password: Shopee@2026
```

Rồi chạy:

```bash
cd /root/shopee-worker
node login_on_vps.js
```

Script sẽ mở Chrome trên **noVNC console**. Đăng nhập Shopee Affiliate bình thường. Khi thấy thông báo **"ĐĂNG NHẬP THÀNH CÔNG"**, nhấn **Ctrl+C** để thoát.

### Bước 3: Chạy worker 24/7

```bash
pm2 start worker.js --name shopee-worker
pm2 logs shopee-worker --lines 20
```

### Bước 4: Kiểm tra

```bash
# Xem logs
pm2 logs shopee-worker --lines 50 --nostream

# Xem status
pm2 list

# Restart nếu cần
pm2 restart shopee-worker

# Stop worker
pm2 stop shopee-worker
```

---

## CẤU HÌNH

### Proxy (Optional)

Nếu muốn dùng proxy để tránh captcha, sửa file `worker.js`:

```javascript
// Dòng ~18: đổi thành:
const CFG = {
    // ...
    PROXY_URL: 'http://USERNAME:PASSWORD@HOST:PORT',
};
```

Ví dụ Bright Data:
```
const CFG = {
    PROXY_URL: 'http://lum-customer-xxx:xxx@zproxy.lum Supercrack.com:22225',
};
```

### Batch Size

```javascript
const CFG = {
    BATCH: 10,      // Số link mỗi lần xử lý (1-50)
    POLL_MS: 3000,  // Poll mỗi 3 giây
};
```

---

## XỬ LÝ SỰ CỐ

### Lỗi "Chrome not found"

Trên VPS, cài Chromium:

```bash
apt install chromium-browser -y
```

### Lỗi "SESSION HẾT HẠN"

Chạy lại login:

```bash
cd /root/shopee-worker
node login_on_vps.js
```

### Lỗi "PM2 not found"

```bash
npm install -g pm2
```

### Lỗi "Module not found"

```bash
cd /root/shopee-worker
npm install
```

---

## LƯU Ý

1. **Worker chạy 24/7** - dùng PM2 để tự restart khi crash
2. **Session có hạn** - Shopee sẽ yêu cầu đăng nhập lại sau vài ngày
3. **Proxy US** - Proxy hiện tại là US, Shopee Vietnam cần proxy Vietnam
4. **Không cần keepalive** - worker.js tự loop

---

## CẤU TRÚC FILE TRÊN VPS

```
/root/shopee-worker/
├── worker.js          # Worker chính
├── login_on_vps.js   # Script đăng nhập
├── package.json      # NPM dependencies
├── session.json      # Session cookies (tự tạo sau login)
└── node_modules/     # NPM packages
```
