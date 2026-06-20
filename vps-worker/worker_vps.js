/**
 * VPS Worker v5 - SHOPEE AFFILIATE CONVERTER
 * Chay 24/7 tren VPS, khong phu thuoc browser
 *
 * Luong: Queue -> API (thu) -> Form UI (fallback) -> Bao ket qua
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

const CONFIG = {
    API_BASE: 'https://vuvumiu.uk/shopee_api',
    SHOPEE_FORM_URL: 'https://affiliate.shopee.co.id/offer/custom_link',
    SHOPEE_API_URL: 'https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink',
    POLL_INTERVAL: 3000,
    BATCH_SIZE: 10,
    MAX_RETRIES: 2,
    SESSION_FILE: './session.json',
    SESSION_DIR: path.join(__dirname, 'session.json'),
    HEADLESS: true,
    REFRESH_BROWSER_EVERY: 100,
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

// ===== API CALL =====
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

    try {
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
            log(`API fetch loi: ${result.error}`, 'error');
            return null;
        }
        if (!result.ok) {
            log(`API HTTP loi: ${result.status}`, 'warning');
            return null;
        }

        const results = result.data?.data?.batchCustomLink;
        if (!results) {
            log(`API tra response la: ${JSON.stringify(result.data).substring(0, 100)}`, 'warning');
            return null;
        }
        return results;
    } catch (err) {
        log(`convertViaApi loi: ${err.message}`, 'error');
        return null;
    }
}

// ===== FORM UI FALLBACK =====
async function convertViaForm(urls) {
    try {
        const currentUrl = page.url();
        if (!currentUrl.includes('affiliate.shopee.co.id')) {
            log('Dang mo lai trang affiliate...');
            await page.goto(CONFIG.SHOPEE_FORM_URL, {
                waitUntil: 'domcontentloaded',
                timeout: 30000
            });
            await sleep(3000);
        }

        // Thu nhieu selector cho textarea
        const textareaSelectors = [
            'textarea[name="links"]',
            'textarea[placeholder*="link"]',
            'textarea[placeholder*="Link"]',
            'textarea',
            'input[type="text"][placeholder*="link"]',
            'input[type="text"][placeholder*="Link"]',
        ];

        let filled = false;
        for (const sel of textareaSelectors) {
            try {
                const el = await page.$(sel);
                if (el) {
                    await el.click({ clickCount: 3 });
                    await el.type(urls.join('\n'), { delay: 30 });
                    filled = true;
                    log(`Da dien ${urls.length} links vao: ${sel}`, 'success');
                    break;
                }
            } catch (e) { /* thu selector tiep */ }
        }

        if (!filled) {
            await page.click('body');
            await page.keyboard.type(urls.join('\n'));
            filled = true;
            log('Da type links truc tiep (fallback)', 'warning');
        }

        await sleep(500);

        // Tim va bam nut tao
        const btnSelectors = [
            'button[type="submit"]',
            'button:has-text("Tao")',
            'button:has-text("Tạo")',
            'button:has-text("Generate")',
            'button:has-text("Convert")',
            '[class*="btn"]:not([class*="cancel"]):not([class*="close"])',
        ];

        let clicked = false;
        for (const sel of btnSelectors) {
            try {
                const btns = await page.$$(sel);
                for (const btn of btns) {
                    const text = await btn.evaluate(el => el.textContent.trim());
                    if (text && (
                        text.includes('Tạo') || text.includes('Tao') ||
                        text.includes('Generate') || text.includes('Convert')
                    )) {
                        await btn.click();
                        clicked = true;
                        log(`Da bam nut: "${text}"`, 'success');
                        break;
                    }
                }
                if (clicked) break;
            } catch (e) { /* thu tiep */ }
        }

        if (!clicked) {
            await page.keyboard.press('Enter');
            clicked = true;
            log('Da gui bang Enter', 'warning');
        }

        // Cho ket qua
        await sleep(4000);

        // Doc ket qua tu giao dien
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

        // Clear input
        try {
            const textarea = await page.$('textarea');
            if (textarea) {
                await textarea.click({ clickCount: 3 });
                await page.keyboard.press('ControlOrMeta+A');
                await page.keyboard.press('Delete');
            }
        } catch (e) { /* ignore */ }

        if (results.length > 0) {
            log(`Form tra ${results.length} short links: ${results.slice(0, 3).join(', ')}...`, 'success');
        }
        return results;

    } catch (err) {
        log(`Form fallback loi: ${err.message}`, 'error');
        return null;
    }
}

// ===== MAIN CONVERT =====
async function convertLinks(urls) {
    requestCount++;

    if (requestCount % CONFIG.REFRESH_BROWSER_EVERY === 0) {
        log(`Da xu ly ${requestCount} requests - Refreshing browser...`);
        await refreshBrowser();
    }

    let csrf = '';
    try {
        const cookies = await page.cookies();
        const csrfCookie = cookies.find(c => c.name === 'csrftoken');
        csrf = csrfCookie ? csrfCookie.value : '';
    } catch (e) {
        log(`Khong lay duoc csrf: ${e.message}`, 'warning');
    }

    // Thu cach 1: API
    if (csrf) {
        log(`Thu API (csrf: ${csrf.substring(0, 8)}...)`);
        const apiResults = await convertViaApi(urls, csrf);
        if (apiResults && apiResults.length > 0) {
            return apiResults;
        }
        log('API khong hoat dong -> thu Form UI...', 'warning');
    }

    // Fallback: Form UI
    return await convertViaForm(urls);
}

// ===== BROWSER MANAGEMENT =====
async function initBrowser() {
    log('Khoi dong browser (Stealth Mode)...');

    if (browser) {
        try { await browser.close(); } catch (e) { /* ignore */ }
    }

    browser = await puppeteer.launch({
        headless: CONFIG.HEADLESS,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
            '--disable-web-security',
            '--disable-features=IsolateOrigins,site-per-process',
            '--window-size=1920,1080',
            '--lang=vi-VN,vi'
        ]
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
                log(`Da load ${session.cookies.length} cookies`, 'success');
            }
            if (session.userAgent) {
                await page.setUserAgent(session.userAgent);
            }
        } catch (e) {
            log(`Loi load session: ${e.message}`, 'error');
        }
    } else {
        log('CHUA CO SESSION - Can tao bang login_on_vps.js!', 'error');
    }

    await page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'language', { value: 'vi-VN' });
        Object.defineProperty(navigator, 'languages', { value: ['vi-VN', 'vi', 'en-US', 'en'] });
    });

    log('Browser khoi dong thanh cong!', 'success');
    return page;
}

async function refreshBrowser() {
    log('Refreshing trinh duyet...', 'warning');
    try {
        await page.goto(CONFIG.SHOPEE_FORM_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);
    } catch (e) {
        log(`Refresh loi: ${e.message} - Khoi dong lai browser`, 'error');
        await initBrowser();
    }
}

async function checkLogin() {
    try {
        await page.goto(CONFIG.SHOPEE_FORM_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2000);

        const loginRequired = await page.evaluate(() => {
            return document.body.innerText.includes('Dang nhap') ||
                document.body.innerText.includes('Login') ||
                document.location.href.includes('login');
        });

        if (loginRequired) {
            log('SESSION HET HAN! Can chay login_on_vps.js de tao session moi.', 'error');
            return false;
        }

        log('Session con han!', 'success');
        return true;

    } catch (e) {
        log(`Check login loi: ${e.message}`, 'error');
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
        log(`Loi fetch queue: ${e.message}`, 'error');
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
        log(`Loi complete: ${e.message}`, 'error');
    }
}

// ===== MAIN LOOP =====
async function workerLoop() {
    log('🚀 Worker bat dau chay 24/7...', 'success');
    log(`   Poll: ${CONFIG.POLL_INTERVAL}ms | Batch: ${CONFIG.BATCH_SIZE}`, 'info');

    while (isRunning) {
        try {
            const tasks = await fetchPendingTasks();

            if (tasks.length > 0) {
                const urls = tasks.map(t => t.original_link);
                log(`📦 Lay ${tasks.length} links tu queue`, 'info');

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
                    log(`Khong lay duoc short link cho ${tasks.length} links!`, 'error');
                }

                await completeBatch(batchResults);
                totalConverted += success;

                const pct = tasks.length > 0 ? Math.round(success / tasks.length * 100) : 0;
                log(`✅ ${success}/${tasks.length} (${pct}%) | Tong: ${totalConverted}`, 'success');

            } else {
                process.stdout.write('·');
            }

        } catch (e) {
            log(`Worker loop loi: ${e.message}`, 'error');
        }

        await sleep(CONFIG.POLL_INTERVAL);
    }
}

async function shutdown() {
    log('Dang tat worker...', 'warning');
    isRunning = false;
    try {
        if (page) await page.close();
        if (browser) await browser.close();
    } catch (e) { /* ignore */ }

    const mins = Math.round((Date.now() - startTime) / 60000);
    log(`Da tat. Tong: ${totalConverted} links trong ${mins} phut.`, 'success');
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// ===== MAIN =====
async function main() {
    console.log('');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║  🚀 SHOPEE AFFILIATE WORKER v5 (VPS)   ║');
    console.log('║  Queue -> API / Form UI -> Short Link    ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('');

    await initBrowser();

    const loggedIn = await checkLogin();
    if (!loggedIn) {
        log('Worker DUNG vi session het han.', 'error');
        log('Chay: node login_on_vps.js', 'info');
        await shutdown();
        return;
    }

    await workerLoop();
}

main().catch(async (err) => {
    log(`Loi nghiem trong: ${err.message}`, 'error');
    await shutdown();
});
