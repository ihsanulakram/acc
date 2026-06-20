# Shopee Affiliate Worker v5.1 - VPS Edition

## What's New in v5.1
- **Anti-Captcha Optimization** - random delays, adaptive speed, stealth headers
- **Stealth Mode** - patched navigator, webdriver, chrome objects
- **Adaptive Speed** - batch/polling tự điều chỉnh theo captcha rate
- **Captcha Detection** - tự phát hiện và xử lý captcha trên trang
- **GraphQL Headers** - đầy đủ headers như trình duyệt thật

## Quick Start

### 1. Deploy to VPS (from Windows)

```powershell
cd "C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\vps-worker"
.\deploy_vps.bat
```

### 2. Login to Shopee (one-time)

```bash
# Connect to VPS
ssh root@103.232.121.96
# Password: Shopee@2026

# Run login script
cd /root/shopee-worker
node login_on_vps.js

# Login on noVNC screen
# Press Ctrl+C when you see "DANG NHAP THANH CONG"
```

### 3. Start Worker

```bash
pm2 start worker.js --name shopee-worker
pm2 logs shopee-worker --lines 20
```

---

## Files

| File | Description |
|------|-------------|
| `worker.js` | Main worker - runs 24/7 |
| `login_on_vps.js` | One-time login script |
| `package.json` | NPM dependencies |
| `setup_vps.sh` | Auto-setup for fresh VPS |
| `deploy_vps.bat` | Deploy from Windows |

## Configuration

Edit `worker.js`:

```javascript
const CFG = {
    API: 'https://vuvumiu.uk/shopee_api',
    SHOPEE_FORM: 'https://affiliate.shopee.co.id/offer/custom_link',
    BATCH: 10,        // links per batch
    POLL_MS: 3000,   // poll every 3s
    PROXY_URL: '',    // leave empty or set proxy
    CHROME_PATH: '',  // auto-detect or set manually
};
```

## Proxy Setup (Optional)

Set your residential proxy URL in `worker.js`:

```javascript
PROXY_URL: 'http://username:password@proxy-host:port'
```

## PM2 Commands

```bash
pm2 start worker.js --name shopee-worker   # Start
pm2 restart shopee-worker                 # Restart
pm2 stop shopee-worker                   # Stop
pm2 logs shopee-worker                   # View logs
pm2 logs shopee-worker --lines 50        # Last 50 lines
pm2 list                                # Show all
```
