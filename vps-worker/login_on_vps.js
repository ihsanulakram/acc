/**
 * LOGIN SCRIPT - Shopee Affiliate
 * Chay truc tiep tren VPS (khong can PM2)
 * 
 * Buoc 1: node login_on_vps.js
 * Buoc 2: Dang nhap tren Chrome (hien ra tren noVNC)
 * Buoc 3: Ctrl+C khi thay "DANG NHAP THANH CONG"
 * Buoc 4: pm2 restart shopee-worker
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const SESSION_FILE = path.join(__dirname, 'session.json');

const log = (...args) => console.log('[LOGIN]', new Date().toLocaleTimeString('vi-VN', { hour12: false }), ...args);

// Find Chrome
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
    console.log('║  SHOPEE LOGIN SCRIPT v5.0    ║');
    console.log('╚══════════════════════════════════════╝');
    console.log('');

    const chromePath = findChrome();
    if (!chromePath) {
        console.log('Loi: Khong tim thay Chrome.');
        console.log('Cai dat: apt install chromium-browser');
        process.exit(1);
    }

    log('Dang mo Chrome...');
    log('Man hinh Chrome se hien ra TREN noVNC cua ban!');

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

    log('Dang mo affiliate.shopee.co.id...');
    await page.goto('https://affiliate.shopee.co.id/', {
        waitUntil: 'domcontentloaded',
        timeout: 60000
    });

    log('Chrome da mo!');
    log('=== Hay dang nhap tren man hinh noVNC ===');
    log('');

    let savedCount = 0;

    const check = setInterval(async () => {
        try {
            const url = page.url();
            const cookies = await page.cookies();

            // Always save cookies when available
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

            // Detect login success
            if (
                url.includes('offer/custom_link') ||
                url.includes('dashboard') ||
                url.includes('/offer/')
            ) {
                console.log('\n');
                console.log('╔══════════════════════════════════════╗');
                console.log('║  DANG NHAP THANH CONG!          ║');
                console.log('╚══════════════════════════════════════╝');
                console.log(`Da luu ${cookies.length} cookies vao ${SESSION_FILE}`);
                console.log('');
                console.log('Tiep theo:');
                console.log('  1. Dong Chrome (Ctrl+C o day)');
                console.log('  2. Chay: pm2 restart shopee-worker');
                console.log('');

                clearInterval(check);
                await browser.close();
                process.exit(0);
            }
        } catch (e) {
            // Ignore errors during check
        }
    }, 3000);

    // Keep alive
    process.stdin.resume();
})();
