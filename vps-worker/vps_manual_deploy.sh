#!/bin/bash
# ============================================================
#   SHOPEE WORKER v5.1 - MANUAL DEPLOY SCRIPT
#   Run inside SSH session after: ssh root@103.232.121.96
# ============================================================

cd /root/shopee-worker

echo "========================================"
echo "  DEPLOY WORKER v5.1"
echo "========================================"

# Upload worker.js
cat > /tmp/worker_upload.js << 'WORKEREOF'
// worker.js content - will be replaced below
WORKEREOF

echo "[1/4] Creating worker.js..."
echo "// === PASTE worker.js CONTENT HERE ===" > /root/shopee-worker/worker.js

echo "[2/4] Creating login_on_vps.js..."
cat > /root/shopee-worker/login_on_vps.js << 'LOGINEOF'
/**
 * LOGIN SCRIPT - Shopee Affiliate
 * Chạy trực tiếp trên VPS (không cần PM2)
 *
 * Bước 1: node login_on_vps.js
 * Bước 2: Đăng nhập trên Chrome (hiện ra trên noVNC)
 * Bước 3: Ctrl+C khi thấy "ĐĂNG NHẬP THÀNH CÔNG"
 * Bước 4: pm2 restart shopee-worker
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const SESSION_FILE = path.join(__dirname, 'session.json');

const log = (...args) => console.log('[LOGIN]', new Date().toLocaleTimeString('vi-VN', { hour12: false }), ...args);

function findChrome() {
    const candidates = [
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/snap/bin/chromium',
        '/opt/google/chrome/chrome',
        process.env.PUPPETEER_EXECUTABLE_PATH || '',
    ];
    for (const p of candidates) {
        if (p && fs.existsSync(p)) {
            log(`Chrome: ${p}`);
            return p;
        }
    }
    const { execSync } = require('child_process');
    for (const cmd of ['which chromium', 'which chromium-browser', 'which google-chrome']) {
        try {
            const out = execSync(cmd, { encoding: 'utf8', timeout: 5000 }).trim();
            if (out && fs.existsSync(out)) {
                log(`Chrome (which): ${out}`);
                return out;
            }
        } catch (e) { /* try next */ }
    }
    log('ERROR: Chrome not found!');
    return '';
}

(async () => {
    console.log('');
    console.log('╔══════════════════════════════════════╗');
    console.log('║  SHOPEE LOGIN SCRIPT v5.1    ║');
    console.log('╚══════════════════════════════════════╝');
    console.log('');

    const chromePath = findChrome();
    if (!chromePath) {
        console.log('Lỗi: Không tìm thấy Chrome.');
        console.log('Cài đặt: apt install chromium-browser');
        process.exit(1);
    }

    log('Đang mở Chrome...');
    log('Màn hình Chrome sẽ hiện ra TRÊN noVNC của bạn!');

    const browser = await puppeteer.launch({
        headless: false,
        executablePath: chromePath,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--start-maximized',
        ],
        defaultViewport: null
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    log('Đang mở affiliate.shopee.co.id...');
    await page.goto('https://affiliate.shopee.co.id/', {
        waitUntil: 'domcontentloaded',
        timeout: 60000
    });

    log('Chrome đã mở!');
    log('=== Hãy đăng nhập trên màn hình noVNC ===');
    log('');

    let savedCount = 0;

    const check = setInterval(async () => {
        try {
            const url = page.url();
            const cookies = await page.cookies();

            if (cookies.length > savedCount) {
                const sessionData = {
                    cookies: cookies,
                    userAgent: await page.evaluate(() => navigator.userAgent),
                    savedAt: new Date().toISOString()
                };
                fs.writeFileSync(SESSION_FILE, JSON.stringify(sessionData, null, 2));
                process.stdout.write(`\r${' '.repeat(60)}\rSaved ${cookies.length} cookies...`);
                savedCount = cookies.length;
            }

            if (
                url.includes('offer/custom_link') ||
                url.includes('dashboard') ||
                url.includes('/offer/')
            ) {
                console.log('\n');
                console.log('╔══════════════════════════════════════╗');
                console.log('║  ĐĂNG NHẬP THÀNH CÔNG!          ║');
                console.log('╚══════════════════════════════════════╝');
                console.log(`Đã lưu ${cookies.length} cookies vào ${SESSION_FILE}`);
                console.log('');
                console.log('Tiếp theo:');
                console.log('  1. Đóng Chrome (Ctrl+C ở đây)');
                console.log('  2. Chạy: pm2 restart shopee-worker');
                console.log('');

                clearInterval(check);
                await browser.close();
                process.exit(0);
            }
        } catch (e) {
            // Ignore errors during check
        }
    }, 3000);

    process.stdin.resume();
})();
LOGINEOF

echo "[3/4] Setting permissions..."
chmod +x /root/shopee-worker/*.js /root/shopee-worker/*.sh 2>/dev/null
chmod 644 /root/shopee-worker/*.js 2>/dev/null

echo "[4/4] Listing files..."
ls -la /root/shopee-worker/

echo ""
echo "========================================"
echo "  DEPLOY SCRIPTS DONE!"
echo "========================================"
echo ""
echo "Tiếp theo:"
echo "  1. Upload worker.js (nội dung file đã cải tiến v5.1)"
echo "  2. npm install"
echo "  3. node login_on_vps.js (đăng nhập Shopee)"
echo "  4. pm2 start worker.js --name shopee-worker"
echo ""
