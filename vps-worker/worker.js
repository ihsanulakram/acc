/**
 * SHOPEE AFFILIATE WORKER v5.1
 * Chạy 24/7 trên VPS Ubuntu
 *
 * Setup: npm install
 * Chạy:  node worker.js
 * Auto:  pm2 start worker.js --name shopee-worker
 */

const fs = require('fs');
const path = require('path');

// Try stealth plugin (may fail on some versions)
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
    console.log('[WARN] Stealth plugin not available, continuing without it');
}

// Proxy (disable if empty) - uses launch args instead of plugin
// Format: http://user:pass@host:port
const PROXY_URL = process.env.PROXY_URL || '';

// ===== CONFIG =====
const CFG = {
    // API backend
    API: 'https://vuvumiu.uk/shopee_api',

    // Shopee affiliate
    SHOPEE_FORM: 'https://affiliate.shopee.co.id/offer/custom_link',
    SHOPEE_API: '/api/v3/gql?q=batchCustomLink',

    // Queue settings - TỐI ƯU để tránh captcha
    POLL_MS: 5000,     // Poll chậm hơn để tránh rate limit
    BATCH: 8,          // Batch nhỏ hơn, ít bị nghi ngờ

    // Session
    SESSION_FILE: path.join(__dirname, 'session.json'),

    // Refresh browser after N requests (để tránh session stale & captcha)
    REFRESH_EVERY: 20,

    // Anti-captcha: random delay range (ms)
    MIN_DELAY: 1000,
    MAX_DELAY: 3000,

    // Anti-captcha: thêm jitter sau mỗi batch
    JITTER_AFTER_BATCH: true,

    // Browser: set executablePath manually or auto-detect
    CHROME_PATH: process.env.CHROME_PATH || '',
};


// ===== STATE =====
let browser = null;
let page = null;
let reqCount = 0;
let totalDone = 0;
let running = true;
let startTime = Date.now();
let captchaHitCount = 0; // Đếm số lần captcha để tự điều chỉnh tốc độ
let consecutiveFails = 0; // Đếm lỗi liên tiếp
let currentBatchSize = CFG.BATCH; // Adaptive batch size
let currentPollMs = CFG.POLL_MS; // Adaptive poll interval

// ===== LOG =====
const log = (msg, type = 'info') => {
    const t = new Date().toLocaleTimeString('vi-VN', { hour12: false });
    const I = { info: '📋', ok: '✅', err: '❌', warn: '⚠️' };
    console.log(`[${t}] ${I[type] || '📋'} ${msg}`);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ===== RANDOM DELAY (chống bot detection) =====
const randomDelay = (min, max) => {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return sleep(delay);
};

// ===== ADAPTIVE SPEED (tự điều chỉnh dựa trên captcha rate) =====
const adjustSpeed = (success) => {
    if (success) {
        consecutiveFails = 0;
        // Thử tăng tốc nếu đang chạy ổn định
        if (currentBatchSize < CFG.BATCH + 2) {
            currentBatchSize = Math.min(currentBatchSize + 1, CFG.BATCH + 4);
        }
        if (currentPollMs > CFG.POLL_MS - 500) {
            currentPollMs = Math.max(currentPollMs - 200, CFG.POLL_MS - 1500);
        }
    } else {
        consecutiveFails++;
        // Captcha/fail → giảm tốc độ ngay
        currentBatchSize = Math.max(currentBatchSize - 2, 3);
        currentPollMs = Math.min(currentPollMs + 1000, 15000);
        log(`Adaptive: batch=${currentBatchSize} poll=${currentPollMs}ms`, 'warn');
    }
};

// ===== CHECK CAPTCHA ON PAGE =====
const detectCaptchaOnPage = async () => {
    try {
        const text = await page.evaluate(() => document.body.innerText || '');
        const url = page.url();
        const captchaPatterns = [
            'verify', 'captcha', 'xác nhận', 'xac nhan',
            'kéo qua', 'keo qua', 'kéo', 'keo',
            'hoàn thành', 'hoan thanh', 'hãy xác', 'hay xac',
            '90309999', '9031', 'challenge',
            'tôi không phải robot', 'toi khong phai robot',
            'I am not a robot', 'not a robot',
            'security check', 'securitycheck'
        ];
        for (const p of captchaPatterns) {
            if (text.toLowerCase().includes(p) || url.toLowerCase().includes(p)) {
                return true;
            }
        }
    } catch (e) { /* ignore */ }
    return false;
};

// ===== FIND CHROME =====
function findChrome() {
    if (CFG.CHROME_PATH && fs.existsSync(CFG.CHROME_PATH)) {
        log(`Chrome: ${CFG.CHROME_PATH}`, 'info');
        return CFG.CHROME_PATH;
    }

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
            log(`Chrome found: ${p}`, 'ok');
            return p;
        }
    }

    // Try which
    for (const cmd of ['which chromium', 'which chromium-browser', 'which google-chrome']) {
        try {
            const out = execSync(cmd, { encoding: 'utf8', timeout: 5000 }).trim();
            if (out && fs.existsSync(out)) {
                log(`Chrome found via which: ${out}`, 'ok');
                return out;
            }
        } catch (e) { /* try next */ }
    }

    log('Chrome not found! Install: apt install chromium-browser', 'err');
    return '';
}

// ===== INIT BROWSER =====
async function initBrowser() {
    log('Đang khởi động browser (stealth mode)...', 'warn');

    if (browser) {
        try { await browser.close(); } catch (e) { /* ignore */ }
    }

    const chromePath = findChrome();
    if (!chromePath) {
        log('Chrome not found!', 'err');
        return null;
    }

    const launchOpts = {
        headless: 'new',
        executablePath: chromePath,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-software-rasterizer',
            '--disable-accelerated-2d-canvas',
            '--no-zygote',
            '--single-process',
            '--window-size=1920,1080',
            '--window-position=0,0',
            '--lang=vi-VN,vi',
            '--no-first-run',
            '--disable-default-apps',
            '--disable-extensions',
            '--disable-sync',
            '--disable-translate',
            '--mute-audio',
            '--ignore-certificate-errors',
            '--ignore-ssl-errors',
            // Anti-detection
            '--disable-blink-features=AutomationControlled',
            '--disable-background-networking',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-breakpad',
            '--disable-component-extensions-with-background-pages',
            '--disable-component-update',
            '--disable-default-extensions',
            '--disable-features=TranslateUI',
            '--disable-hang-monitor',
            '--disable-ipc-flooding-protection',
            '--disable-renderer-backgrounding',
            '--disable-web-security',
            '--enable-features=NetworkService,NetworkServiceInProcess',
            // Permissions
            '--disable-notifications',
            '--disable-permission-prompts',
            '--disable-popup-blocking',
            // Proxy
        ]
    };

    // Load proxy if set
    if (PROXY_URL) {
        launchOpts.args.push(`--proxy-server=${PROXY_URL}`);
        log(`Proxy: ${PROXY_URL}`, 'ok');
    }

    // User agent giả làm trình duyệt thật
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

    try {
        browser = await puppeteer.launch(launchOpts);
    } catch (e) {
        log(`Browser launch error: ${e.message}`, 'err');
        throw e;
    }

    page = await browser.newPage();

    // Stealth: Set viewport, userAgent, locale
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.setUserAgent(ua);

    // Load session cookies
    if (fs.existsSync(CFG.SESSION_FILE)) {
        try {
            const s = JSON.parse(fs.readFileSync(CFG.SESSION_FILE, 'utf8'));
            if (s.cookies && s.cookies.length > 0) {
                await page.setCookie(...s.cookies);
                log(`Session: ${s.cookies.length} cookies loaded`, 'ok');
            }
        } catch (e) {
            log(`Session error: ${e.message}`, 'err');
        }
    } else {
        log('CHƯA CÓ SESSION - Chạy login_on_vps.js trước!', 'err');
    }

    // ==== STEALTH: Patch navigator, webdriver, chrome objects ====
    await page.evaluateOnNewDocument(() => {
        // Patch webdriver
        Object.defineProperty(navigator, 'webdriver', {
            get: () => false,
            configurable: true
        });

        // Patch language
        Object.defineProperty(navigator, 'language', {
            get: () => 'vi-VN',
            configurable: true
        });
        Object.defineProperty(navigator, 'languages', {
            get: () => ['vi-VN', 'vi', 'en-US', 'en'],
            configurable: true
        });
        Object.defineProperty(navigator, 'locale', {
            get: () => 'vi-VN',
            configurable: true
        });

        // Patch hardware concurrency
        Object.defineProperty(navigator, 'hardwareConcurrency', {
            get: () => 8,
            configurable: true
        });

        // Patch device memory
        Object.defineProperty(navigator, 'deviceMemory', {
            get: () => 8,
            configurable: true
        });

        // Patch permissions
        const originalQuery = window.navigator.permissions.query;
        window.navigator.permissions.query = (parameters) => (
            parameters.name === 'notifications' ?
                Promise.resolve({ state: Notification.permission, addEventListener: () => {}, removeEventListener: () => {} }) :
                originalQuery(parameters)
        );

        // Patch chrome object
        window.chrome = {
            runtime: { id: undefined, connect: () => ({}), sendMessage: () => ({}) },
            app: { isInstalled: false },
            storage: { local: { get: () => Promise.resolve({}), set: () => Promise.resolve({}) } },
            tabs: { create: () => ({}) }
        };

        // Remove automation-related properties
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array;
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Promise;
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
        delete window.__webdriver_evaluate;
        delete window.__selenium_evaluate;
        delete window.__webdriver_script_function;
        delete window.__webdriver_script_func;
        delete window.__webdriver_script_fn;
        delete window.__fxdriver_evaluate;
        delete window.__driver_unwrapped;
        delete window.__webdriver_unwrapped;
        delete window.__driver_evaluate;
        delete window.__selenium_unwrapped;
        delete window.__fxdriver_unwrapped;

        // Patch plugins
        Object.defineProperty(navigator, 'plugins', {
            get: () => [
                { name: 'Chrome PDF Plugin', description: 'Portable Document Format', filename: 'internal-pdf-viewer' },
                { name: 'Chrome PDF Viewer', description: '', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai' },
                { name: 'Native Client', description: '', filename: 'internal-nacl-plugin' }
            ],
            configurable: true
        });

        // Patch mimeTypes
        Object.defineProperty(navigator, 'mimeTypes', {
            get: () => [
                { type: 'application/pdf', description: '', suffixes: 'pdf', enabledPlugin: {} },
                { type: 'application/x-nacl', description: 'Native Client Executable', suffixes: '', enabledPlugin: {} },
                { type: 'application/x-pnacl', description: 'Portable Native Client Executable', suffixes: '', enabledPlugin: {} }
            ],
            configurable: true
        });
    });

    log('Browser ready (stealth mode)!', 'ok');
    return page;
}

// ===== REFRESH BROWSER (với stealth đầy đủ) =====
async function refreshBrowser() {
    log('Refreshing browser (anti-captcha)...', 'warn');
    try {
        if (page) { try { await page.close(); } catch (e) { /* ignore */ } }
        page = await browser.newPage();
        await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36');

        // Re-apply stealth
        await page.evaluateOnNewDocument(() => {
            Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true });
            Object.defineProperty(navigator, 'language', { get: () => 'vi-VN', configurable: true });
            Object.defineProperty(navigator, 'languages', { get: () => ['vi-VN', 'vi', 'en-US', 'en'], configurable: true });
            Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8, configurable: true });
            Object.defineProperty(navigator, 'deviceMemory', { get: () => 8, configurable: true });
        });

        // Reload session
        if (fs.existsSync(CFG.SESSION_FILE)) {
            const s = JSON.parse(fs.readFileSync(CFG.SESSION_FILE, 'utf8'));
            if (s.cookies) await page.setCookie(...s.cookies);
        }

        await page.goto(CFG.SHOPEE_FORM, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);

        // Check captcha after refresh
        if (await detectCaptchaOnPage()) {
            log('Captcha detected after refresh!', 'err');
        }

        log('Refresh done!', 'ok');
    } catch (e) {
        log(`Refresh fail: ${e.message} - Re-init browser`, 'err');
        await initBrowser();
    }
}

// ===== CHECK LOGIN =====
async function checkLogin() {
    try {
        await page.goto(CFG.SHOPEE_FORM, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);

        const text = await page.evaluate(() => document.body.innerText);
        const url = page.url();

        // Check for captcha
        if (await detectCaptchaOnPage()) {
            log('CAPTCHA detected on page!', 'err');
            return false;
        }

        if (url.includes('login') || text.includes('Đăng nhập') || text.includes('Login')) {
            log('SESSION HẾT HẠN!', 'err');
            return false;
        }

        // Save fresh cookies
        const cookies = await page.cookies();
        if (cookies.length > 0) {
            const sessionData = {
                cookies: cookies,
                userAgent: await page.evaluate(() => navigator.userAgent),
                savedAt: new Date().toISOString()
            };
            fs.writeFileSync(CFG.SESSION_FILE, JSON.stringify(sessionData, null, 2));
            log(`Session refreshed (${cookies.length} cookies)`, 'ok');
        }

        return true;
    } catch (e) {
        log(`Check login error: ${e.message}`, 'err');
        return false;
    }
}

// ===== CONVERT: TRY API FIRST, FALLBACK TO FORM =====
async function convertLinks(urls) {
    reqCount++;

    // Periodic refresh to avoid captcha
    if (reqCount % CFG.REFRESH_EVERY === 0) {
        log(`Requests: ${reqCount} - refreshing browser for anti-captcha`, 'warn');
        await refreshBrowser();
    }

    // Check captcha before making request
    if (await detectCaptchaOnPage()) {
        log('CAPTCHA detected before request! Need manual resolution.', 'err');
        captchaHitCount++;
        return null;
    }

    // Random delay before request (mimic human behavior)
    await randomDelay(CFG.MIN_DELAY, CFG.MAX_DELAY);

    // Get CSRF
    let csrf = '';
    try {
        const cookies = await page.cookies();
        const csrfCookie = cookies.find(x => x.name === 'csrftoken');
        csrf = csrfCookie ? csrfCookie.value : '';
    } catch (e) { /* ignore */ }

    if (!csrf) {
        log('No CSRF token - session may be expired!', 'err');
        return null;
    }

    // Method 1: GraphQL API call
    const results = await callGraphQLApi(urls, csrf);
    if (results && results.length > 0) {
        return results;
    }

    // Check if captcha happened during API call
    if (await detectCaptchaOnPage()) {
        log('CAPTCHA triggered after API call!', 'err');
        captchaHitCount++;
    }

    // Method 2: Form UI
    log('GraphQL fail - trying form UI...', 'warn');
    return await callFormUI(urls);
}

// ===== GRAPHQL API (với đầy đủ headers để tránh captcha) =====
async function callGraphQLApi(urls, csrf) {
    const params = urls.map(u => ({ originalLink: u, advancedLinkParams: {} }));

    const result = await page.evaluate(async (apiPath, csrfToken, postData) => {
        try {
            // Random delay before fetch (mimic human)
            await new Promise(r => setTimeout(r, Math.random() * 500 + 200));

            const resp = await fetch(apiPath, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'csrf-token': csrfToken,
                    'authority': 'affiliate.shopee.co.id',
                    'method': 'POST',
                    'path': '/api/v3/gql?q=batchCustomLink',
                    'scheme': 'https',
                    'accept': '*/*',
                    'accept-encoding': 'gzip, deflate, br',
                    'accept-language': 'vi-VN,vi;q=0.9,en;q=0.8',
                    'content-type': 'application/json',
                    'origin': 'https://affiliate.shopee.co.id',
                    'referer': 'https://affiliate.shopee.co.id/offer/custom_link',
                    'sec-ch-ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
                    'sec-ch-ua-mobile': '?0',
                    'sec-ch-ua-platform': '"Windows"',
                    'sec-fetch-dest': 'empty',
                    'sec-fetch-mode': 'cors',
                    'sec-fetch-site': 'same-origin',
                    'x-requested-with': 'XMLHttpRequest',
                    'user-agent': navigator.userAgent,
                },
                body: JSON.stringify(postData),
                credentials: 'include'
            });
            const json = await resp.json();
            return { ok: resp.ok, status: resp.status, data: json };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    }, CFG.SHOPEE_API, csrf, {
        operationName: 'batchGetCustomLink',
        query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){
            batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){
                shortLink longLink failCode
            }
        }`,
        variables: { linkParams: params, sourceCaller: 'CUSTOM_LINK_CALLER' }
    });

    if (result.error || !result.ok) {
        log(`API error: ${result.error || result.status}`, 'err');
        return null;
    }

    const items = result.data && result.data.data && result.data.data.batchCustomLink;
    if (!items || !Array.isArray(items) || items.length === 0) {
        const errMsg = JSON.stringify(result.data || '');
        if (errMsg.includes('captcha') || errMsg.includes('verify') || errMsg.includes('90309999')) {
            log('Bị chặn captcha / session hết!', 'err');
            captchaHitCount++;
            return null;
        }
        return null;
    }

    const successCount = items.filter(i => i && i.shortLink).length;
    log(`GraphQL OK: ${successCount}/${items.length}`, 'ok');
    return items;
}

// ===== FORM UI FALLBACK (với human-like behavior) =====
async function callFormUI(urls) {
    try {
        const curUrl = page.url();
        if (!curUrl.includes('affiliate.shopee.co.id')) {
            await page.goto(CFG.SHOPEE_FORM, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await sleep(3000);
        }

        // Check captcha on form page
        if (await detectCaptchaOnPage()) {
            log('CAPTCHA on form page!', 'err');
            return null;
        }

        // Find textarea with multiple strategies
        const selectors = [
            'textarea[name="links"]',
            'textarea[placeholder*="link"]',
            'textarea[placeholder*="Link"]',
            'textarea[placeholder*="dán"]',
            'textarea[placeholder*="Dán"]',
            'textarea',
        ];

        let el = null;
        for (const sel of selectors) {
            el = await page.$(sel);
            if (el) { break; }
        }

        if (!el) {
            // Try to find input field
            const inputSelectors = ['input[type="text"]', 'input[type="url"]', 'input[name="link"]'];
            for (const sel of inputSelectors) {
                el = await page.$(sel);
                if (el) { break; }
            }
        }

        if (!el) {
            log('Form UI: không tìm thấy textarea/input', 'err');
            return null;
        }

        // Human-like: click, wait, then type with random delays
        await el.click();
        await sleep(300 + Math.random() * 300);

        // Clear field first
        await page.keyboard.down('Control');
        await page.keyboard.press('KeyA');
        await page.keyboard.up('Control');
        await page.keyboard.press('Delete');
        await sleep(200);

        // Type links with random delay between each
        for (const url of urls) {
            await page.keyboard.type(url, { delay: 30 + Math.random() * 40 });
            await page.keyboard.press('Enter');
            await sleep(50 + Math.random() * 100);
        }

        await sleep(500);

        // Find and click submit button
        const btns = await page.$$('button');
        let clicked = false;
        for (const btn of btns) {
            const txt = (await btn.evaluate(e => e.textContent.trim())).toLowerCase();
            const disabled = await btn.evaluate(e => e.disabled);
            if (!disabled && (
                txt.includes('tạo') || txt.includes('tao') ||
                txt.includes('generate') || txt.includes('chuyển') ||
                txt.includes('chuyen') || txt.includes('tạo link') ||
                txt.includes('tạo link')
            )) {
                await btn.click();
                clicked = true;
                log(`Form: clicked "${txt.trim()}"`, 'ok');
                break;
            }
        }

        if (!clicked) {
            log('Form: không tìm thấy nút submit', 'warn');
            // Try Enter as fallback
            await page.keyboard.press('Enter');
        }

        // Wait for results
        await sleep(3000 + Math.random() * 1000);

        // Check for captcha after submit
        if (await detectCaptchaOnPage()) {
            log('CAPTCHA appeared after form submit!', 'err');
            return null;
        }

        // Read results from page
        const results = await page.evaluate(() => {
            const body = document.body.innerText;
            // Match shp.ee links
            const matches = body.match(/https?:\/\/[a-z]{2}\.shp\.ee\/[a-zA-Z0-9_-]+/gi) || [];
            // Also match shp.ee without https
            const shortMatches = body.match(/shp\.ee\/[a-zA-Z0-9_-]+/gi) || [];
            const all = [...matches, ...shortMatches.map(l => (l.startsWith('http') ? '' : 'https://') + l)];
            return [...new Set(all)].slice(0, urls.length);
        });

        // Clear textarea for next batch
        try {
            const ta = await page.$('textarea');
            if (ta) {
                await ta.click({ clickCount: 3 });
                await sleep(100);
                await page.keyboard.down('Control');
                await page.keyboard.press('KeyA');
                await page.keyboard.up('Control');
                await page.keyboard.press('Delete');
            }
        } catch (e) { /* ignore */ }

        if (results.length > 0) {
            log(`Form OK: ${results.length} links`, 'ok');
            return results.map(s => ({ shortLink: s.startsWith('http') ? s : 'https://' + s }));
        }

        return null;
    } catch (err) {
        log(`Form error: ${err.message}`, 'err');
        return null;
    }
}

// ===== QUEUE API =====
async function fetchTasks() {
    try {
        const resp = await fetch(`${CFG.API}/worker_api.php?action=get_pending_batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ limit: currentBatchSize }) // Dùng adaptive batch size
        });
        const data = await resp.json();
        return data.tasks || [];
    } catch (e) {
        log(`Queue fetch error: ${e.message}`, 'err');
        return [];
    }
}

async function reportResults(results) {
    try {
        await fetch(`${CFG.API}/worker_api.php?action=complete_batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ results })
        });
    } catch (e) {
        log(`Report error: ${e.message}`, 'err');
    }
}

// ===== MAIN LOOP (với adaptive speed & captcha handling) =====
async function workerLoop() {
    log('Worker running 24/7 (v5.1 - Anti-Captcha Edition)...', 'ok');
    log(`Poll: ${CFG.POLL_MS}ms | Batch: ${CFG.BATCH} | Refresh: ${CFG.REFRESH_EVERY} | Stealth: ON`, 'info');

    while (running) {
        try {
            // Check captcha before fetching tasks
            if (await detectCaptchaOnPage()) {
                log('CAPTCHA detected! Waiting 30s before retry...', 'err');
                await sleep(30000);
                // Refresh browser when captcha detected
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
                        if (short) {
                            batch.push({ id: tasks[i].id, short_link: short, error: null });
                            okCount++;
                        } else {
                            const errCode = r && r.failCode ? r.failCode : 'NO_RESULT';
                            batch.push({ id: tasks[i].id, short_link: null, error: errCode });
                        }
                    }
                    // Thành công → tăng tốc
                    adjustSpeed(true);
                } else {
                    for (const t of tasks) {
                        batch.push({ id: t.id, short_link: null, error: 'CONVERT_FAILED' });
                    }
                    // Thất bại → giảm tốc
                    adjustSpeed(false);
                    log(`Fail: ${tasks.length} links (consecutiveFails=${consecutiveFails})`, 'err');
                }

                await reportResults(batch);
                totalDone += okCount;
                const pct = tasks.length > 0 ? Math.round(okCount / tasks.length * 100) : 0;
                log(`Result: ${okCount}/${tasks.length} (${pct}%) | Total: ${totalDone} | Speed: batch=${currentBatchSize}, poll=${currentPollMs}ms`, okCount > 0 ? 'ok' : 'err');

                // Jitter sau mỗi batch
                if (CFG.JITTER_AFTER_BATCH) {
                    await sleep(Math.random() * 1000 + 500);
                }
            } else {
                // Idle: in dot, nhưng thỉnh thoảng check captcha
                process.stdout.write('.');
                if (reqCount > 0 && reqCount % 10 === 0) {
                    // Mỗi 10 lần idle thì check captcha 1 lần
                    if (await detectCaptchaOnPage()) {
                        log('\nCAPTCHA detected during idle!', 'err');
                        await refreshBrowser();
                    }
                }
            }
        } catch (e) {
            log(`Loop error: ${e.message}`, 'err');
            adjustSpeed(false);
        }

        // Adaptive poll interval
        await sleep(currentPollMs);
    }
}

// ===== SHUTDOWN =====
async function shutdown() {
    log('Shutting down...', 'warn');
    running = false;
    try {
        if (page) await page.close();
        if (browser) await browser.close();
    } catch (e) { /* ignore */ }
    const mins = Math.round((Date.now() - startTime) / 60000);
    log(`Stopped. Total: ${totalDone} links in ${mins} min | Captcha hits: ${captchaHitCount}`, 'ok');
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// ===== START =====
async function main() {
    console.log('');
    console.log('╔══════════════════════════════════════════╗');
    console.log('║  SHOPEE AFFILIATE WORKER v5.1       ║');
    console.log('║  VPS Ubuntu Edition                 ║');
    console.log('║  ANTI-CAPTCHA OPTIMIZED             ║');
    console.log('╚══════════════════════════════════════════╝');
    console.log('');

    if (PROXY_URL) {
        log(`Proxy: ${PROXY_URL}`, 'info');
    } else {
        log('Proxy: OFF (direct connection)', 'warn');
    }

    await initBrowser();

    const ok = await checkLogin();
    if (!ok) {
        log('STOPPED: Session hết hạn. Chạy: node login_on_vps.js', 'err');
        await shutdown();
        return;
    }

    log(`Captcha hits so far: ${captchaHitCount}`, 'info');
    await workerLoop();
}

main().catch(async (err) => {
    log(`FATAL: ${err.message}`, 'err');
    await shutdown();
});
