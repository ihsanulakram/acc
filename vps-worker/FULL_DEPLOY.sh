#!/bin/bash
# Shopee Worker - Deploy Script
# Copy-paste toan bo vao VPS Console

echo "=========================================="
echo "  SHOPEE WORKER DEPLOY"
echo "=========================================="

cd /root
mkdir -p shopee-worker
cd shopee-worker

# === worker.js ===
cat > worker.js << 'ENDOFFILE'
/**
 * SHOPEE AFFILIATE WORKER v5.1
 * Chay 24/7 tren VPS Ubuntu
 */

const fs = require('fs');
const path = require('path');

let puppeteer;
try {
    puppeteer = require('puppeteer-extra');
} catch (e) {
    puppeteer = require('puppeteer');
}

let stealthPlugin;
try {
    const StealthPlugin = require('puppeteer-extra-plugin-stealth');
    stealthPlugin = StealthPlugin();
    puppeteer.use(stealthPlugin());
} catch (e) {
    console.log('[WARN] Stealth plugin not available');
}

const PROXY_URL = process.env.PROXY_URL || '';

const CFG = {
    API: 'https://vuvumiu.uk/shopee_api',
    SHOPEE_FORM: 'https://affiliate.shopee.co.id/offer/custom_link',
    SHOPEE_API: '/api/v3/gql?q=batchCustomLink',
    POLL_MS: 5000,
    BATCH: 8,
    SESSION_FILE: path.join(__dirname, 'session.json'),
    REFRESH_EVERY: 20,
    MIN_DELAY: 1000,
    MAX_DELAY: 3000,
    JITTER_AFTER_BATCH: true,
    CHROME_PATH: process.env.CHROME_PATH || '',
};

let browser = null;
let page = null;
let reqCount = 0;
let totalDone = 0;
let running = true;
let startTime = Date.now();
let captchaHitCount = 0;
let consecutiveFails = 0;
let currentBatchSize = CFG.BATCH;
let currentPollMs = CFG.POLL_MS;

const log = (msg, type = 'info') => {
    const t = new Date().toLocaleTimeString('vi-VN', { hour12: false });
    const I = { info: '[i]', ok: '[+]', err: '[-]', warn: '[!]' };
    console.log(`[${t}] ${I[type] || '[i]'} ${msg}`);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const randomDelay = (min, max) => sleep(Math.floor(Math.random() * (max - min + 1)) + min);

const adjustSpeed = (success) => {
    if (success) {
        consecutiveFails = 0;
        if (currentBatchSize < CFG.BATCH + 2) currentBatchSize = Math.min(currentBatchSize + 1, CFG.BATCH + 4);
        if (currentPollMs > CFG.POLL_MS - 500) currentPollMs = Math.max(currentPollMs - 200, CFG.POLL_MS - 1500);
    } else {
        consecutiveFails++;
        currentBatchSize = Math.max(currentBatchSize - 2, 3);
        currentPollMs = Math.min(currentPollMs + 1000, 15000);
        log(`Adaptive: batch=${currentBatchSize} poll=${currentPollMs}ms`, 'warn');
    }
};

const detectCaptchaOnPage = async () => {
    try {
        const text = await page.evaluate(() => document.body.innerText || '');
        const url = page.url();
        const captchaPatterns = ['verify', 'captcha', 'xác nhận', 'xac nhan', 'kéo qua', 'hoàn thành', '90309999', 'challenge', 'tôi không phải robot', 'security check'];
        for (const p of captchaPatterns) {
            if (text.toLowerCase().includes(p) || url.toLowerCase().includes(p)) return true;
        }
    } catch (e) {}
    return false;
};

function findChrome() {
    if (CFG.CHROME_PATH && fs.existsSync(CFG.CHROME_PATH)) return CFG.CHROME_PATH;
    const candidates = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/snap/bin/chromium'];
    for (const p of candidates) { if (p && fs.existsSync(p)) { log(`Chrome found: ${p}`, 'ok'); return p; } }
    const { execSync } = require('child_process');
    for (const cmd of ['which chromium', 'which chromium-browser', 'which google-chrome']) {
        try { const out = execSync(cmd, { encoding: 'utf8', timeout: 5000 }).trim(); if (out && fs.existsSync(out)) return out; } catch (e) {}
    }
    log('Chrome not found! Install: apt install chromium-browser', 'err');
    return '';
}

async function initBrowser() {
    log('Starting browser (stealth mode)...', 'warn');
    if (browser) { try { await browser.close(); } catch (e) {} }
    const chromePath = findChrome();
    if (!chromePath) return null;

    const launchOpts = {
        headless: 'new',
        executablePath: chromePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--window-size=1920,1080', '--lang=vi-VN,vi', '--disable-blink-features=AutomationControlled', '--disable-web-security']
    };
    if (PROXY_URL) launchOpts.args.push(`--proxy-server=${PROXY_URL}`);

    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

    browser = await puppeteer.launch(launchOpts);
    page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.setUserAgent(ua);

    if (fs.existsSync(CFG.SESSION_FILE)) {
        try {
            const s = JSON.parse(fs.readFileSync(CFG.SESSION_FILE, 'utf8'));
            if (s.cookies && s.cookies.length > 0) {
                await page.setCookie(...s.cookies);
                log(`Session: ${s.cookies.length} cookies loaded`, 'ok');
            }
        } catch (e) { log(`Session error: ${e.message}`, 'err'); }
    } else {
        log('CHƯA CÓ SESSION - Chay login_on_vps.js truoc!', 'err');
    }

    await page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true });
        Object.defineProperty(navigator, 'language', { get: () => 'vi-VN', configurable: true });
        Object.defineProperty(navigator, 'languages', { get: () => ['vi-VN', 'vi', 'en-US', 'en'], configurable: true });
        Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8, configurable: true });
        Object.defineProperty(navigator, 'deviceMemory', { get: () => 8, configurable: true });
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array;
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Promise;
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
        window.chrome = { runtime: { id: undefined }, app: { isInstalled: false }, storage: { local: { get: () => Promise.resolve({}), set: () => Promise.resolve({}) } } };
    });

    log('Browser ready!', 'ok');
    return page;
}

async function refreshBrowser() {
    log('Refreshing browser...', 'warn');
    try {
        if (page) { try { await page.close(); } catch (e) {} }
        page = await browser.newPage();
        await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36');
        await page.evaluateOnNewDocument(() => {
            Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true });
            Object.defineProperty(navigator, 'language', { get: () => 'vi-VN', configurable: true });
            Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8, configurable: true });
        });
        if (fs.existsSync(CFG.SESSION_FILE)) {
            const s = JSON.parse(fs.readFileSync(CFG.SESSION_FILE, 'utf8'));
            if (s.cookies) await page.setCookie(...s.cookies);
        }
        await page.goto(CFG.SHOPEE_FORM, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);
        if (await detectCaptchaOnPage()) log('Captcha detected after refresh!', 'err');
        log('Refresh done!', 'ok');
    } catch (e) {
        log(`Refresh fail: ${e.message}`, 'err');
        await initBrowser();
    }
}

async function checkLogin() {
    try {
        await page.goto(CFG.SHOPEE_FORM, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);
        const text = await page.evaluate(() => document.body.innerText);
        const url = page.url();
        if (await detectCaptchaOnPage()) { log('CAPTCHA detected!', 'err'); return false; }
        if (url.includes('login') || text.includes('Đăng nhập')) { log('SESSION HẾT HẠN!', 'err'); return false; }
        const cookies = await page.cookies();
        if (cookies.length > 0) {
            fs.writeFileSync(CFG.SESSION_FILE, JSON.stringify({ cookies, userAgent: await page.evaluate(() => navigator.userAgent), savedAt: new Date().toISOString() }, null, 2));
            log(`Session refreshed (${cookies.length} cookies)`, 'ok');
        }
        return true;
    } catch (e) { log(`Check login error: ${e.message}`, 'err'); return false; }
}

async function callGraphQLApi(urls, csrf) {
    const params = urls.map(u => ({ originalLink: u, advancedLinkParams: {} }));
    const result = await page.evaluate(async (apiPath, csrfToken, postData) => {
        try {
            await new Promise(r => setTimeout(r, Math.random() * 500 + 200));
            const resp = await fetch(apiPath, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'csrf-token': csrfToken, 'origin': 'https://affiliate.shopee.co.id', 'referer': 'https://affiliate.shopee.co.id/offer/custom_link', 'X-Requested-With': 'XMLHttpRequest' },
                body: JSON.stringify(postData),
                credentials: 'include'
            });
            const json = await resp.json();
            return { ok: resp.ok, status: resp.status, data: json };
        } catch (e) { return { ok: false, error: e.message }; }
    }, CFG.SHOPEE_API, csrf, { operationName: 'batchGetCustomLink', query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}`, variables: { linkParams: params, sourceCaller: 'CUSTOM_LINK_CALLER' } });

    if (result.error || !result.ok) { log(`API error: ${result.error || result.status}`, 'err'); return null; }
    const items = result.data && result.data.data && result.data.data.batchCustomLink;
    if (!items || !Array.isArray(items) || items.length === 0) { log('API returned empty', 'err'); return null; }
    log(`GraphQL OK: ${items.filter(i => i && i.shortLink).length}/${items.length}`, 'ok');
    return items;
}

async function convertLinks(urls) {
    reqCount++;
    if (reqCount % CFG.REFRESH_EVERY === 0) { log(`Requests: ${reqCount} - refreshing browser`, 'warn'); await refreshBrowser(); }
    if (await detectCaptchaOnPage()) { log('CAPTCHA detected!', 'err'); captchaHitCount++; return null; }
    await randomDelay(CFG.MIN_DELAY, CFG.MAX_DELAY);

    let csrf = '';
    try { const cookies = await page.cookies(); const csrfCookie = cookies.find(x => x.name === 'csrftoken'); csrf = csrfCookie ? csrfCookie.value : ''; } catch (e) {}
    if (!csrf) { log('No CSRF token!', 'err'); return null; }

    const results = await callGraphQLApi(urls, csrf);
    if (results && results.length > 0) return results;
    if (await detectCaptchaOnPage()) { log('CAPTCHA after API!', 'err'); captchaHitCount++; }
    return null;
}

async function fetchTasks() {
    try {
        const resp = await fetch(`${CFG.API}/worker_api.php?action=get_pending_batch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ limit: currentBatchSize }) });
        const data = await resp.json();
        return data.tasks || [];
    } catch (e) { log(`Queue fetch error: ${e.message}`, 'err'); return []; }
}

async function reportResults(results) {
    try {
        await fetch(`${CFG.API}/worker_api.php?action=complete_batch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ results }) });
    } catch (e) { log(`Report error: ${e.message}`, 'err'); }
}

async function workerLoop() {
    log('Worker running 24/7 (v5.1 - Anti-Captcha)...', 'ok');
    log(`Poll: ${CFG.POLL_MS}ms | Batch: ${CFG.BATCH} | Refresh: ${CFG.REFRESH_EVERY} | Stealth: ON`, 'info');

    while (running) {
        try {
            if (await detectCaptchaOnPage()) {
                log('CAPTCHA detected! Waiting 30s...', 'err');
                await sleep(30000);
                await refreshBrowser();
                continue;
            }
            const tasks = await fetchTasks();
            if (tasks.length > 0) {
                const urls = tasks.map(t => t.original_link);
                log(`Queue: ${tasks.length} links (batch=${currentBatchSize}, poll=${currentPollMs}ms)`, 'info');
                const shopeeResults = await convertLinks(urls);
                const batch = [];
                let okCount = 0;
                if (shopeeResults && shopeeResults.length > 0) {
                    for (let i = 0; i < tasks.length; i++) {
                        const r = shopeeResults[i] || shopeeResults[0];
                        const short = typeof r === 'string' ? r : r && r.shortLink;
                        if (short) { batch.push({ id: tasks[i].id, short_link: short, error: null }); okCount++; }
                        else { batch.push({ id: tasks[i].id, short_link: null, error: r && r.failCode ? r.failCode : 'NO_RESULT' }); }
                    }
                    adjustSpeed(true);
                } else {
                    for (const t of tasks) batch.push({ id: t.id, short_link: null, error: 'CONVERT_FAILED' });
                    adjustSpeed(false);
                    log(`Fail: ${tasks.length} links`, 'err');
                }
                await reportResults(batch);
                totalDone += okCount;
                const pct = tasks.length > 0 ? Math.round(okCount / tasks.length * 100) : 0;
                log(`Result: ${okCount}/${tasks.length} (${pct}%) | Total: ${totalDone}`, okCount > 0 ? 'ok' : 'err');
                if (CFG.JITTER_AFTER_BATCH) await sleep(Math.random() * 1000 + 500);
            } else {
                process.stdout.write('.');
                if (reqCount > 0 && reqCount % 10 === 0 && await detectCaptchaOnPage()) {
                    log('\nCAPTCHA during idle!', 'err');
                    await refreshBrowser();
                }
            }
        } catch (e) { log(`Loop error: ${e.message}`, 'err'); adjustSpeed(false); }
        await sleep(currentPollMs);
    }
}

async function shutdown() {
    log('Shutting down...', 'warn');
    running = false;
    try { if (page) await page.close(); if (browser) await browser.close(); } catch (e) {}
    const mins = Math.round((Date.now() - startTime) / 60000);
    log(`Stopped. Total: ${totalDone} links in ${mins} min`, 'ok');
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function main() {
    console.log('');
    console.log('╔══════════════════════════════════════╗');
    console.log('║  SHOPEE AFFILIATE WORKER v5.1   ║');
    console.log('║  VPS Ubuntu Edition             ║');
    console.log('║  ANTI-CAPTCHA OPTIMIZED         ║');
    console.log('╚══════════════════════════════════════╝');
    console.log('');
    if (PROXY_URL) log(`Proxy: ${PROXY_URL}`, 'info'); else log('Proxy: OFF', 'warn');
    await initBrowser();
    const ok = await checkLogin();
    if (!ok) { log('STOPPED: Session het han. Chay: node login_on_vps.js', 'err'); await shutdown(); return; }
    await workerLoop();
}

main().catch(async (err) => { log(`FATAL: ${err.message}`, 'err'); await shutdown(); });
ENDOFFILE

echo "[OK] worker.js created"

# === login_on_vps.js ===
cat > login_on_vps.js << 'ENDOFFILE'
/**
 * LOGIN SCRIPT - Shopee Affiliate
 * Chay: node login_on_vps.js
 * Sau do Ctrl+C khi thay "DANG NHAP THANH CONG"
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const SESSION_FILE = path.join(__dirname, 'session.json');
const log = (...args) => console.log('[LOGIN]', new Date().toLocaleTimeString('vi-VN', { hour12: false }), ...args);

function findChrome() {
    const candidates = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/snap/bin/chromium'];
    for (const p of candidates) { if (p && fs.existsSync(p)) return p; }
    const { execSync } = require('child_process');
    for (const cmd of ['which chromium', 'which chromium-browser']) {
        try { const out = execSync(cmd, { encoding: 'utf8', timeout: 5000 }).trim(); if (out && fs.existsSync(out)) return out; } catch (e) {}
    }
    return '';
}

(async () => {
    console.log('');
    console.log('╔══════════════════════════════════════╗');
    console.log('║  SHOPEE LOGIN SCRIPT v5.0    ║');
    console.log('╚══════════════════════════════════════╝');
    console.log('');

    const chromePath = findChrome();
    if (!chromePath) { console.log('ERROR: Chrome not found! Cai dat: apt install chromium-browser'); process.exit(1); }

    log('Dang mo Chrome...');
    log('Man hinh Chrome se hien ra TREN noVNC!');

    const browser = await puppeteer.launch({
        headless: false,
        executablePath: chromePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--start-maximized'],
        defaultViewport: null
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto('https://affiliate.shopee.co.id/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    log('Chrome da mo! Hay dang nhap tren man hinh noVNC');
    let savedCount = 0;

    const check = setInterval(async () => {
        try {
            const url = page.url();
            const cookies = await page.cookies();
            if (cookies.length > savedCount) {
                fs.writeFileSync(SESSION_FILE, JSON.stringify({ cookies, userAgent: await page.evaluate(() => navigator.userAgent), savedAt: new Date().toISOString() }, null, 2));
                process.stdout.write(`\rSaved ${cookies.length} cookies...`);
                savedCount = cookies.length;
            }
            if (url.includes('offer/custom_link') || url.includes('dashboard')) {
                console.log('\n╔══════════════════════════════════════╗');
                console.log('║  DANG NHAP THANH CONG!          ║');
                console.log('╚══════════════════════════════════════╝');
                console.log(`Da luu ${cookies.length} cookies vao ${SESSION_FILE}`);
                console.log('Tiep theo: pm2 restart shopee-worker');
                clearInterval(check);
                await browser.close();
                process.exit(0);
            }
        } catch (e) {}
    }, 3000);
    process.stdin.resume();
})();
ENDOFFILE

echo "[OK] login_on_vps.js created"

# === package.json ===
cat > package.json << 'ENDOFFILE'
{
  "name": "shopee-vps-worker",
  "version": "5.0.0",
  "description": "Shopee Affiliate Worker v5 - VPS Edition",
  "main": "worker.js",
  "scripts": {
    "start": "node worker.js",
    "login": "node login_on_vps.js"
  },
  "dependencies": {
    "puppeteer": "^22.0.0",
    "puppeteer-extra": "^3.3.6",
    "puppeteer-extra-plugin-stealth": "^2.11.2"
  }
}
ENDOFFILE

echo "[OK] package.json created"

# === Install ===
echo ""
echo "[*] Installing npm packages..."
npm install

echo ""
echo "=========================================="
echo "  DEPLOY COMPLETE!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "  1. node login_on_vps.js"
echo "  2. Login on noVNC screen"
echo "  3. Ctrl+C when you see DANG NHAP THANH CONG"
echo "  4. pm2 start worker.js --name shopee-worker"
echo ""
