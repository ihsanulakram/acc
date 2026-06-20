/**
 * VPS Worker - SHOPEE AFFILIATE CONVERTER v4.1
 * Chạy 24/7 trên VPS với hỗ trợ RESIDENTIAL PROXY
 * Zone: 7h8g6f (Bright Data)
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

// ===== PROXY CONFIGURATION (Bright Data - Zone: 7h8g6f) =====
const PROXY_CONFIG = {
    enabled: true,
    type: 'auth',
    host: 'zproxy.lum Supercrack.com',
    port: 22225,
    // Copy username từ dashboard Bright Data (dòng "Username")
    username: 'lum-customer-Supercrack-residential-sessionrotate-zone-7h8g6f',
    // Copy password từ ô "Zone Password" trên dashboard Bright Data
    password: 'd4x-7h8g6f-std-kr1-mobi-NA-0-0-0-0',
    session: 'shopee_' + Date.now(),
};

const CONFIG = {
    API_BASE: 'https://vuvumiu.uk/shopee_api',
    SHOPEE_FORM_URL: 'https://affiliate.shopee.co.id/offer/custom_link',
    SHOPEE_API_URL: 'https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink',
    POLL_INTERVAL: 3000,
    BATCH_SIZE: 10,
    MAX_RETRIES: 2,
    SESSION_FILE: './session.json',
    SESSION_DIR: path.join(__dirname, 'session.json'),
    HEADLESS: false,
    REFRESH_BROWSER_EVERY: 50,
};

let browser = null;
let page = null;
let requestCount = 0;
let totalConverted = 0;
let isRunning = true;
let startTime = Date.now();

const log = (msg, type = 'info') => {
    const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
    const icons = { info: '📋', success: '✅', error: '❌', warning: '⚠️' };
    console.log(`[${time}] ${icons[type] || '📋'} ${msg}`);
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ===== HÀM TẠO PROXY STRING =====
function getProxyString() {
    if (!PROXY_CONFIG.enabled || !PROXY_CONFIG.host) {
        return null;
    }
    if (PROXY_CONFIG.type === 'auth' && PROXY_CONFIG.username && PROXY_CONFIG.password) {
        return `http://${PROXY_CONFIG.username}:${PROXY_CONFIG.password}@${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`;
    }
    return `http://${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`;
}

// ===== KIỂM TRA PROXY =====
async function testProxyConnection() {
    if (!PROXY_CONFIG.enabled || !PROXY_CONFIG.host) {
        console.log('\n⚠️  Proxy đang TẮT - Dùng IP datacenter gốc\n');
        return false;
    }

    console.log('\n=== PROXY TEST ===');
    console.log(`Host: ${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`);
    console.log('Testing...');

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        const resp = await fetch('http://ip-api.com/json/', {
            signal: controller.signal,
        });
        clearTimeout(timeout);

        if (resp.ok) {
            const data = await resp.json();
            console.log('✅ Proxy hoạt động!');
            console.log(`   IP: ${data.query}`);
            console.log(`   City: ${data.city}, ${data.country}`);
            console.log(`   ISP: ${data.isp}`);
            return true;
        }
    } catch (e) {
        console.log(`❌ Proxy lỗi: ${e.message}`);
    }
    return false;
}

// ===== BROWSER MANAGEMENT =====
async function initBrowser() {
    log('Khởi động browser (Stealth Mode + Proxy)...');

    if (browser) {
        try { await browser.close(); } catch (e) { /* ignore */ }
    }

    const proxyStr = getProxyString();
    if (proxyStr) {
        log(`🌐 Proxy: ON → ${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`, 'info');

        // Thử cài proxy plugin
        try {
            const ProxyPlugin = require('puppeteer-extra-plugin-proxy');
            puppeteer.use(ProxyPlugin({ proxyUrl: proxyStr }));
            log('Proxy plugin loaded!', 'success');
        } catch (e) {
            log(`Proxy plugin chưa cài: npm install puppeteer-extra-plugin-proxy`, 'warning');
        }
    } else {
        log('⚠️ Proxy: OFF', 'warning');
    }

    const browserArgs = [
        '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas', '--disable-gpu', '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process',
        '--window-size=1920,1080', '--lang=vi-VN,vi',
        '--disable-blink-features=AutomationControlled',
        '--disable-blink-features=AutomationExtension',
        '--no-first-run', '--no-zygote', '--single-process',
        '--disable-background-networking', '--disable-default-apps',
        '--disable-extensions', '--disable-sync', '--disable-translate',
        '--metrics-recording-only', '--mute-audio',
        '--ignore-certificate-errors', '--ignore-ssl-errors',
        '--enable-features=NetworkService,NetworkServiceInProcess',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--force-fieldtrials=*NetworkServiceConfig/*',
    ];

    browser = await puppeteer.launch({
        headless: CONFIG.HEADLESS ? 'new' : false,
        args: browserArgs
    });

    page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    // Load session
    const sessionFile = CONFIG.SESSION_DIR;
    if (fs.existsSync(sessionFile)) {
        try {
            const session = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
            if (session.cookies && session.cookies.length > 0) {
                try { await page.deleteCookie(); } catch (e) { /* ignore */ }
                await page.setCookie(...session.cookies);
                log(`Đã load ${session.cookies.length} cookies`, 'success');
            }
            if (session.userAgent) {
                await page.setUserAgent(session.userAgent);
            }
        } catch (e) {
            log(`Lỗi load session: ${e.message}`, 'error');
        }
    } else {
        log('CHƯA CÓ SESSION - Cần tạo bằng login_on_vps.js!', 'error');
    }

    await page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'language', { value: 'vi-VN' });
        Object.defineProperty(navigator, 'languages', { value: ['vi-VN', 'vi', 'en-US', 'en'] });
        Object.defineProperty(navigator, 'webdriver', { get: () => false });
        window.chrome = {
            runtime: { id: undefined, connect: () => {}, sendMessage: () => {} },
            app: { isInstalled: false },
            storage: { local: { get: () => {}, set: () => {} } },
            tabs: { create: () => {} }
        };
        const originalQuery = window.navigator.permissions.query;
        window.navigator.permissions.query = (parameters) => (
            parameters.name === 'notifications' ?
                Promise.resolve({ state: Notification.permission }) :
                originalQuery(parameters)
        );
    });

    log('Browser khởi động thành công!', 'success');
    return page;
}

// ===== API CONVERSION =====
async function convertViaApi(urls, csrf) {
    const linkParams = urls.map(url => ({
        originalLink: url,
        advancedLinkParams: {}
    }));

    const payload = {
        operationName: 'batchGetCustomLink',
        query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){
            batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){
                shortLink longLink failCode
            }
        }`,
        variables: { linkParams, sourceCaller: 'CUSTOM_LINK_CALLER' }
    };

    const result = await page.evaluate(async (apiUrl, postData, csrfToken) => {
        try {
            const resp = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'csrf-token': csrfToken,
                    'authority': 'affiliate.shopee.co.id',
                    'origin': 'https://affiliate.shopee.co.id',
                    'referer': 'https://affiliate.shopee.co.id/offer/custom_link',
                },
                body: JSON.stringify(postData),
                credentials: 'include'
            });
            const json = await resp.json();
            return { ok: resp.ok, status: resp.status, data: json };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    }, CONFIG.SHOPEE_API_URL, payload, csrf);

    if (result.error) {
        log(`API fetch lỗi: ${result.error}`, 'error');
        return null;
    }
    if (!result.ok) {
        log(`API HTTP lỗi: ${result.status}`, 'warning');
        return null;
    }

    const results = result.data?.data?.batchCustomLink;
    if (!results) {
        log(`API trả response lạ: ${JSON.stringify(result.data).substring(0, 100)}`, 'warning');
        return null;
    }

    return results;
}

// ===== FORM UI FALLBACK =====
async function convertViaForm(urls) {
    try {
        const currentUrl = page.url();
        if (!currentUrl.includes('affiliate.shopee.co.id')) {
            log('Đang mở lại trang affiliate...');
            await page.goto(CONFIG.SHOPEE_FORM_URL, {
                waitUntil: 'domcontentloaded',
                timeout: 30000
            });
            await sleep(2000);
        }

        const textareaSelectors = [
            'textarea[name="links"], textarea[placeholder*="link"], textarea[placeholder*="Link"]',
            'textarea',
            'input[type="text"][placeholder*="link"], input[type="text"][placeholder*="Link"]',
            '[contenteditable="true"]'
        ];

        let filled = false;
        for (const sel of textareaSelectors) {
            try {
                const el = await page.$(sel);
                if (el) {
                    await el.click({ clickCount: 3 });
                    await el.type(urls.join('\n'), { delay: 30 });
                    filled = true;
                    log(`Đã điền ${urls.length} links vào: ${sel}`, 'success');
                    break;
                }
            } catch (e) { /* thử selector tiếp */ }
        }

        if (!filled) {
            await page.click('body');
            await page.keyboard.type(urls.join('\n'));
            filled = true;
            log('Đã type links trực tiếp (fallback)', 'warning');
        }

        await sleep(500);

        const btnSelectors = [
            'button[type="submit"]',
            'button:has-text("Tạo"), button:has-text("Tao"), button:has-text("Generate"), button:has-text("Tạo link")',
            '[class*="btn"]:not([class*="cancel"]):not([class*="close"])',
            'a[class*="btn"]'
        ];

        let clicked = false;
        for (const sel of btnSelectors) {
            try {
                const btns = await page.$$(sel);
                for (const btn of btns) {
                    const text = await btn.evaluate(el => el.textContent.trim());
                    if (text && (
                        text.includes('Tạo') || text.includes('Generate') ||
                        text.includes('Tao') || text.includes('Convert') ||
                        text.includes('Link')
                    )) {
                        await btn.click();
                        clicked = true;
                        log(`Đã bấm nút: "${text}"`, 'success');
                        break;
                    }
                }
                if (clicked) break;
            } catch (e) { /* thử selector tiếp */ }
        }

        if (!clicked) {
            await page.keyboard.press('Enter');
            clicked = true;
            log('Đã gửi bằng Enter', 'warning');
        }

        await sleep(3000);

        const results = await page.evaluate(() => {
            const body = document.body.innerText;
            const shortLinks = [];
            const shpPattern = /shp\.ee\/[a-zA-Z0-9_-]+/g;
            const shpMatches = body.match(shpPattern) || [];
            shortLinks.push(...shpMatches);
            const shopeePattern = /shopee\.vn\/[^\s)">]+/g;
            const shopeeMatches = body.match(shopeePattern) || [];
            shortLinks.push(...shopeeMatches);
            return [...new Set(shortLinks)].slice(0, 20);
        });

        try {
            const textarea = await page.$('textarea');
            if (textarea) await textarea.click({ clickCount: 3 });
            await page.keyboard.press('ControlOrMeta+A');
            await page.keyboard.press('Delete');
        } catch (e) { /* ignore */ }

        if (results.length > 0) {
            log(`Form trả ${results.length} short links: ${results.slice(0, 3).join(', ')}...`, 'success');
        }

        return results;

    } catch (err) {
        log(`Form fallback lỗi: ${err.message}`, 'error');
        return null;
    }
}

// ===== MAIN CONVERT =====
async function convertLinks(urls) {
    requestCount++;

    if (requestCount % CONFIG.REFRESH_BROWSER_EVERY === 0) {
        log(`Đã xử lý ${requestCount} requests - Refreshing browser...`);
        await refreshBrowser();
    }

    let csrf = '';
    try {
        const cookies = await page.cookies();
        const csrfCookie = cookies.find(c => c.name === 'csrftoken');
        csrf = csrfCookie ? csrfCookie.value : '';
    } catch (e) {
        log(`Không lấy được csrf: ${e.message}`, 'warning');
    }

    if (csrf) {
        log(`Thử API (csrf: ${csrf.substring(0, 8)}...)`);
        const apiResults = await convertViaApi(urls, csrf);
        if (apiResults && apiResults.length > 0) {
            return apiResults;
        }
        log('API không hoạt động → thử Form UI...', 'warning');
    }

    return await convertViaForm(urls);
}

// ===== REFRESH BROWSER =====
async function refreshBrowser() {
    log('Refreshing trình duyệt...', 'warning');
    try {
        if (page) {
            try { await page.close(); } catch (e) { /* ignore */ }
        }
        page = await browser.newPage();
        await page.setViewport({ width: 1920, height: 1080 });

        await page.evaluateOnNewDocument(() => {
            Object.defineProperty(navigator, 'webdriver', { get: () => false });
            Object.defineProperty(navigator, 'language', { value: 'vi-VN' });
            Object.defineProperty(navigator, 'languages', { value: ['vi-VN', 'vi', 'en-US', 'en'] });
        });

        await page.goto(CONFIG.SHOPEE_FORM_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(3000);

        const sessionFile = CONFIG.SESSION_DIR;
        if (fs.existsSync(sessionFile)) {
            try {
                const session = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
                if (session.cookies && session.cookies.length > 0) {
                    await page.setCookie(...session.cookies);
                    log(`Đã reload cookies (${session.cookies.length})`, 'success');
                }
            } catch (e) { /* ignore */ }
        }

        await page.goto(CONFIG.SHOPEE_FORM_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);
        log('Refresh thành công!', 'success');
    } catch (e) {
        log(`Refresh lỗi: ${e.message} - Khởi động lại browser`, 'error');
        await initBrowser();
    }
}

// ===== CHECK LOGIN =====
async function checkLogin() {
    try {
        await page.goto(CONFIG.SHOPEE_FORM_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);

        const loginRequired = await page.evaluate(() => {
            return document.body.innerText.includes('Đăng nhập') ||
                document.body.innerText.includes('Login') ||
                document.location.href.includes('login');
        });

        if (loginRequired) {
            log('SESSION HẾT HẠN! Cần chạy login_on_vps.js để tạo session mới.', 'error');
            return false;
        }

        log('Session còn hạn!', 'success');
        return true;

    } catch (e) {
        log(`Check login lỗi: ${e.message}`, 'error');
        return false;
    }
}

// ===== API CALLS =====
async function fetchPendingTasks() {
    try {
        const resp = await fetch(`${CONFIG.API_BASE}/worker_api.php?action=get_pending_batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ limit: CONFIG.BATCH_SIZE })
        });
        const data = await resp.json();
        return data.tasks || [];
    } catch (e) {
        log(`Lỗi fetch queue: ${e.message}`, 'error');
        return [];
    }
}

async function completeBatch(results) {
    try {
        await fetch(`${CONFIG.API_BASE}/worker_api.php?action=complete_batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ results })
        });
    } catch (e) {
        log(`Lỗi complete: ${e.message}`, 'error');
    }
}

// ===== MAIN LOOP =====
async function workerLoop() {
    log('🚀 Worker bắt đầu chạy 24/7...', 'success');
    log(`   Poll: ${CONFIG.POLL_INTERVAL}ms | Batch: ${CONFIG.BATCH_SIZE} | Refresh: ${CONFIG.REFRESH_BROWSER_EVERY}`, 'info');

    if (PROXY_CONFIG.enabled) {
        log(`🌐 Proxy: ON → ${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`, 'success');
    } else {
        log('⚠️  Proxy: OFF → Dùng IP datacenter gốc (có thể bị captcha)', 'warning');
    }

    while (isRunning) {
        try {
            const tasks = await fetchPendingTasks();

            if (tasks.length > 0) {
                const urls = tasks.map(t => t.original_link);
                log(`📦 Lấy ${tasks.length} links từ queue`, 'info');

                const shopeeResults = await convertLinks(urls);
                const batchResults = [];
                let success = 0;

                if (shopeeResults && shopeeResults.length > 0) {
                    for (let i = 0; i < tasks.length; i++) {
                        const task = tasks[i];
                        const r = shopeeResults[i] || shopeeResults[0];
                        let shortLink = null;
                        if (typeof r === 'string') {
                            shortLink = r;
                        } else if (r?.shortLink) {
                            shortLink = r.shortLink;
                        }
                        if (shortLink) {
                            batchResults.push({ id: task.id, short_link: shortLink, error: null });
                            success++;
                        } else {
                            batchResults.push({ id: task.id, short_link: null, error: r?.failCode || 'NO_RESULT' });
                        }
                    }
                } else {
                    for (const task of tasks) {
                        batchResults.push({ id: task.id, short_link: null, error: 'CONVERT_FAILED' });
                    }
                    log(`Không lấy được short link cho ${tasks.length} links!`, 'error');
                }

                await completeBatch(batchResults);
                totalConverted += success;
                const pct = tasks.length > 0 ? Math.round(success / tasks.length * 100) : 0;
                log(`✅ ${success}/${tasks.length} (${pct}%) | Tổng: ${totalConverted}`, 'success');

            } else {
                process.stdout.write('·');
            }

        } catch (e) {
            log(`Worker loop lỗi: ${e.message}`, 'error');
        }

        await sleep(CONFIG.POLL_INTERVAL);
    }
}

async function shutdown() {
    log('Đang tắt worker...', 'warning');
    isRunning = false;
    try {
        if (page) await page.close();
        if (browser) await browser.close();
    } catch (e) { /* ignore */ }

    const mins = Math.round((Date.now() - startTime) / 60000);
    log(`Đã tắt. Tổng: ${totalConverted} links trong ${mins} phút.`, 'success');
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// ===== MAIN =====
async function main() {
    console.log('');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║  🚀 SHOPEE AFFILIATE WORKER v4.1 (VPS) ║');
    console.log('║  Hỗ trợ Residential Proxy - Zone: 7h8g6f ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('');

    await testProxyConnection();
    await initBrowser();

    const loggedIn = await checkLogin();
    if (!loggedIn) {
        log('Worker DỪNG vì session hết hạn.', 'error');
        log('Chạy: node login_on_vps.js', 'info');
        await shutdown();
        return;
    }

    await workerLoop();
}

main().catch(async (err) => {
    log(`Lỗi nghiêm trọng: ${err.message}`, 'error');
    await shutdown();
});
