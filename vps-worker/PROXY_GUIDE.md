# Hướng Dẫn Cài Proxy Residential Cho VPS Worker

## Vấn Đề

VPS chạy Chrome → Shopee nhận ra **datacenter IP** → Challenge captcha → Không chuyển được link.

**Giải pháp**: Dùng **residential proxy** để thay IP datacenter bằng IP nhà mạng thật.

---

## Bước 1: Đăng ký Proxy Residential

### Tùy chọn 1: Bright Data (Khuyến nghị - có free trial)

1. Vào [brightdata.com](https://brightdata.com)
2. Đăng ký → Verify email
3. Vào **Proxy Manager** → **Add Zone**
4. Chọn loại: **ISP (Residential)** hoặc **Mobile**
5. Nhận thông tin proxy:
   - Host: `zproxy.lum Supercrack.com`
   - Port: `22225`
   - Username: `zone-xxx`
   - Password: `xxx`

### Tùy chọn 2: Smartproxy

1. Vào [smartproxy.com](https://smartproxy.com)
2. Đăng ký → Chọn **Residential Proxies**
3. Lấy thông tin proxy từ dashboard

### Tùy chọn 3: Proxy từ ISP Việt Nam (tốt nhất cho Shopee VN)

Một số provider bán proxy từ Viettel, VNPT, FPT:
- Tìm "proxy ISP Vietnam" trên Google
- Chọn proxy có country = Vietnam

> **Quan trọng**: Chọn proxy **Vietnam** để Shopee nhận đúng khu vực.

---

## Bước 2: Cài Plugin Trên VPS

SSH vào VPS, chạy:

```bash
cd /root/shopee-worker
npm install puppeteer-extra-plugin-proxy --save
```

---

## Bước 3: Cấu Hình Proxy

Mở file `worker_proxy.js`, sửa phần `PROXY_CONFIG`:

```javascript
const PROXY_CONFIG = {
    enabled: true,
    type: 'auth',  // dùng 'auth' nếu có username/password
    host: 'zproxy.lum Supercrack.com',
    port: 22225,
    username: 'zone-customer-xxx',
    password: 'xxx',
    session: 'shopee_' + Date.now(),  // sticky session
};
```

---

## Bước 4: Kiểm Tra Trước Khi Chạy

```bash
cd /root/shopee-worker
node proxy_setup.js check-ip   # Xem IP hiện tại của VPS
node proxy_setup.js test       # Test proxy
```

Kết quả tốt:
```
✅ Proxy hoạt động!
  IP:       116.XX.XX.XX
  City:     Ho Chi Minh
  Country:  Vietnam
  ISP:      Viettel Corporation
✅ ISP looks like RESIDENTIAL (tốt!)
```

---

## Bước 5: Chạy Worker Với Proxy

```bash
cd /root/shopee-worker
node worker_proxy.js
```

Log nên hiển thị:
```
🌐 Proxy: ON → zproxy.lum Supercrack.com:22225
✅ Proxy plugin loaded thành công!
```

---

## Nếu Vẫn Bị Captcha

### Thử các cách khác:

**1. Đổi loại proxy (ưu tiên thứ tự):**
```
Mobile Proxy > ISP Residential > Datacenter Proxy
```

**2. Dùng Anti-Detect Browser thay vì Puppeteer:**
```bash
# Cài NstBrowser trên VPS
# Hoặc dùng AdsPower, Dolphin{anty}
```

**3. Chuyển sang Android Cloud Phone:**
```
Thay vì Windows VPS + noVNC
→ Dùng Android Cloud Phone (Redfinger,双子星,比你便宜)
→ Shopee tin tưởng mobile device hơn
→ Không bị datacenter IP block
```

**4. Kết hợp Proxy + Anti-Detect:**
```
Residential Proxy + NstBrowser/AdsPower
= Khó bị phát hiện nhất
```

---

## Mẹo Tiết Kiệm Chi Phí

- **Bright Data** có **$5 free credit** cho mobile proxy
- **Smartproxy** có **3-day free trial**
- Dùng **sticky session** để giữ cùng IP, không cần mua nhiều
- Proxy chỉ cần cho 1 browser/worker, không cần nhiều luồng

---

## Tổng Kết

| VPS IP Type | Proxy | Kết quả |
|---|---|---|
| Datacenter | Không | ❌ Bị captcha |
| Datacenter | Residential | ✅ Chạy được |
| Datacenter | Mobile | ✅✅ Chạy tốt nhất |
| Residential ISP | Không | ✅ Chạy được |

**Chi phí ước tính**: ~$15-30/tháng cho residential proxy đủ dùng.
