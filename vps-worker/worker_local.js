/**
 * LOCAL WORKER - SHOPEE AFFILIATE CONVERTER
 * Chạy trên máy local (Windows/Mac)
 * 
 * Luồng: Lấy links từ queue → Dùng Selenium Chrome (real browser) → Đọc kết quả
 */

const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');
const path = require('path');

const CONFIG = {
    API_BASE: 'https://vuvumiu.uk/shopee_api',
    SHOPEE_FORM_URL: 'https://affiliate.shopee.co.id/offer/custom_link',
    SHOPEE_API_URL: 'https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink',
    POLL_INTERVAL: 3000,
    BATCH_SIZE: 10,
    SESSION_FILE: './session.json',
    SESSION_DIR: path.join(__dirname, 'session.json'),
    // Sử dụng Chrome profile thật để tránh captcha
    USE_REAL_CHROME: true,
    CHROME_PROFILE_PATH: '',  // Để trống = dùng profile mặc định
    REFRESH_BROWSER_EVERY: 100,
};

let driver = null;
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

// ===== BROWSER MANAGEMENT =====
async function initBrowser() {
    log('Khởi động Chrome (Real Browser - tránh captcha)...');

    try {
        let options = new chrome.Options();

        if (CONFIG.USE_REAL_CHROME) {
            // Dùng Chrome thật - giống hệt khi bạn mở Chrome bằng tay
            if (CONFIG.CHROME_PROFILE_PATH && fs.existsSync(CONFIG.CHROME_PROFILE_PATH)) {
                options.addArguments(`--user-data-dir=${CONFIG.CHROME_PROFILE_PATH}`);
                log('Dùng Chrome profile: ' + CONFIG.CHROME_PROFILE_PATH);
            } else {
                // Dùng profile mặc định - bạn cần đăng nhập Shopee 1 lần
                options.addArguments('--user-data-dir=./chrome-profile');
                options.addArguments('--profile-directory=Default');
                log('Dùng profile mới - VUI LÒNG ĐĂNG NHẬP SHOPEE!');
            }
        }

        // Các arguments để tránh detection
        options.addArguments([
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--window-size=1920,1080',
            '--lang=vi-VN,vi',
            '--disable-blink-features=AutomationControlled',
            '--no-first-run',
            '--disable-background-networking',
            '--mute-audio',
        ]);

        // Không headless - để hiện Chrome
        driver = await new Builder()
            .forBrowser('chrome')
            .setChromeOptions(options)
            .build();

        await driver.manage().window().setRect({ x: 0, y: 0, width: 1920, height: 1080 });
        await driver.manage().window().maximize();

        // Mở trang Shopee
        await driver.get(CONFIG.SHOPEE_FORM_URL);
        await sleep(3000);

        // Kiểm tra đăng nhập
        const url = await driver.getCurrentUrl();
        if (url.includes('login')) {
            log('CHƯA ĐĂNG NHẬP! Vui lòng đăng nhập Shopee trên cửa sổ Chrome!', 'warning');
            log('Sau khi đăng nhập xong, nhấn ENTER ở đây...', 'warning');
            await new Promise(r => {
                process.stdin.resume();
                process.stdin.once('data', () => {
                    process.stdin.pause();
                });
            });
        }

        log('Chrome khởi động thành công!', 'success');
        return driver;

    } catch (err) {
        log(`Lỗi khởi động Chrome: ${err.message}`, 'error');
        throw err;
    }
}

async function checkLogin() {
    try {
        const url = await driver.getCurrentUrl();
        if (url.includes('login')) {
            log('SESSION HẾT HẠN! Cần đăng nhập lại.', 'error');
            return false;
        }
        log('Session còn hạn!', 'success');
        return true;
    } catch (e) {
        log(`Check login lỗi: ${e.message}`, 'error');
        return false;
    }
}

async function refreshBrowser() {
    log('Refreshing trình duyệt...', 'warning');
    try {
        await driver.navigate().refresh();
        await sleep(3000);
    } catch (e) {
        log(`Refresh lỗi: ${e.message}`, 'error');
        await initBrowser();
    }
}

// ===== API CALL =====
async function convertViaApi(urls) {
    try {
        const result = await driver.executeAsyncScript(async (urls) => {
            const callback = arguments[arguments.length - 1];

            const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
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
                const resp = await fetch('https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'csrf-token': csrf,
                        'authority': 'affiliate.shopee.co.id',
                        'origin': 'https://affiliate.shopee.co.id',
                    },
                    body: JSON.stringify(payload),
                    credentials: 'include'
                });
                const json = await resp.json();
                callback({ ok: true, data: json.data?.batchCustomLink || [] });
            } catch (e) {
                callback({ ok: false, error: e.message });
            }
        }, urls);

        if (result.ok && result.data) {
            return result.data;
        }
        return null;
    } catch (e) {
        log(`API lỗi: ${e.message}`, 'warning');
        return null;
    }
}

// ===== FORM UI FALLBACK =====
async function convertViaForm(urls) {
    try {
        // Đảm bảo đang ở trang đúng
        const currentUrl = await driver.getCurrentUrl();
        if (!currentUrl.includes('affiliate.shopee.co.id')) {
            log('Đang mở lại trang affiliate...');
            await driver.get(CONFIG.SHOPEE_FORM_URL);
            await sleep(3000);
        }

        // Tìm textarea và điền links
        const linkText = urls.join('\n');

        // Thử tìm textarea
        try {
            const textarea = await driver.wait(until.elementLocated(By.css('textarea')), 5000);
            await textarea.clear();
            await textarea.sendKeys(linkText);
            log(`Đã điền ${urls.length} links vào textarea`, 'success');
        } catch (e) {
            // Thử tìm input
            try {
                const input = await driver.wait(until.elementLocated(By.css('input[type="text"]')), 5000);
                await input.clear();
                await input.sendKeys(linkText);
                log(`Đã điền ${urls.length} links vào input`, 'success');
            } catch (e2) {
                log('Không tìm thấy textarea/input! Thử click body...', 'warning');
                await driver.findElement(By.css('body')).click();
                await driver.actions().sendKeys(linkText).perform();
            }
        }

        await sleep(500);

        // Tìm và bấm nút "Tạo" hoặc "Generate"
        try {
            const buttons = await driver.findElements(By.css('button'));
            for (const btn of buttons) {
                const text = await btn.getText();
                if (text.includes('Tạo') || text.includes('Generate') || text.includes('Tao')) {
                    await btn.click();
                    log(`Đã bấm nút: "${text}"`, 'success');
                    break;
                }
            }
        } catch (e) {
            // Thử bấm Enter
            await driver.actions().sendKeys('\n').perform();
            log('Đã gửi bằng Enter', 'warning');
        }

        // Chờ kết quả
        await sleep(3000);

        // Đọc short links từ trang
        const bodyText = await driver.findElement(By.css('body')).getText();
        const shortLinks = [];

        // Pattern: shp.ee/xxx
        const shpPattern = /shp\.ee\/[a-zA-Z0-9_-]+/g;
        const shpMatches = bodyText.match(shpPattern) || [];
        shortLinks.push(...shpMatches);

        if (shortLinks.length > 0) {
            log(`Form trả ${shortLinks.length} short links`, 'success');
        }

        return shortLinks;

    } catch (err) {
        log(`Form fallback lỗi: ${err.message}`, 'error');
        return null;
    }
}

// ===== MAIN CONVERT =====
async function convertLinks(urls) {
    requestCount++;

    // Refresh định kỳ
    if (requestCount % CONFIG.REFRESH_BROWSER_EVERY === 0) {
        log(`Đã xử lý ${requestCount} requests - Refreshing...`);
        await refreshBrowser();
    }

    // Thử API trước
    log(`Thử API cho ${urls.length} links...`);
    const apiResults = await convertViaApi(urls);
    if (apiResults && apiResults.length > 0) {
        return apiResults;
    }

    // Fallback sang Form UI
    log('API không hoạt động → thử Form UI...', 'warning');
    return await convertViaForm(urls);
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
    log(`   Poll: ${CONFIG.POLL_INTERVAL}ms | Batch: ${CONFIG.BATCH_SIZE}`, 'info');
    log('   Luồng: Queue → API/Form → Short Link', 'info');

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
                            batchResults.push({ id: task.id, short_link: null, error: r?.failCode || 'Error' });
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
        if (driver) await driver.quit();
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
    console.log('║  🚀 SHOPEE WORKER - LOCAL (SELENIUM)   ║');
    console.log('║  Luồng: Queue → Real Chrome → Short Link║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('');

    await initBrowser();

    const loggedIn = await checkLogin();
    if (!loggedIn) {
        log('Worker DỪNG vì chưa đăng nhập.', 'error');
        await shutdown();
        return;
    }

    await workerLoop();
}

main().catch(async (err) => {
    log(`Lỗi nghiêm trọng: ${err.message}`, 'error');
    await shutdown();
});
