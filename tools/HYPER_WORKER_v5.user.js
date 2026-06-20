// ==UserScript==
// @name         HYPER Worker v5.0 - Anti-Captcha Edition
// @namespace    https://affiliate.shopee.co.id
// @version      5.0
// @description  Auto convert links with advanced anti-captcha stealth
// @match        https://affiliate.shopee.co.id/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    // =====================================================
    // CONFIG
    // =====================================================
    const API_BASE = 'https://vuvumiu.uk/shopee_api';
    const TAB_ID = 'tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const CLOSE_FN = '__hyperWorkerClose';
    const WORKER_LOCK_KEY = 'hyper_worker_active_tab';
    const WORKER_LOCK_TTL = 15000;
    const FETCH_TIMEOUT = 15000;

    // Stealth pacing config - mimics human usage patterns
    const STEALTH = {
        // Delay mô phỏng người dùng click (ms)
        humanDelay: { min: 300, max: 800 },
        // Batch size (số lượng link gộp trong 1 request Shopee)
        batchSize: { min: 5, max: 15 },
        // Số lượng batch liên tục trước khi nghỉ (Burst)
        burstSize: { min: 10, max: 25 },
        // Lạc tốc giữa các batch trong cùng 1 burst (ms)
        burstDelay: { min: 500, max: 1500 },
        // Thời gian nghỉ dài sau 1 burst (ms)
        restDelay: { min: 5000, max: 15000 },
        // Anti-detection headers rotation
        referers: [
            'https://affiliate.shopee.co.id/offer/custom_link',
            'https://affiliate.shopee.co.id/offer/product_link',
            'https://affiliate.shopee.co.id/dashboard',
            'https://affiliate.shopee.co.id/offer/shop_link',
        ],
    };

    // Captcha recovery config
    const CAPTCHA = {
        checkInterval: 3000,       // how often to check for captcha (ms)
        maxWaitTime: 120000,       // max wait for user to solve captcha (2 min)
        autoOpenPopup: true,       // auto-open captcha in popup
    };

    // =====================================================
    // PREVENT DUPLICATE
    // =====================================================
    const oldUi = document.getElementById('shopee-worker-ui');
    if (oldUi) oldUi.remove();
    if (window.__hyperWorkerRunning) {
        window.__hyperWorkerRunning = false;
        // Give old instance time to clean up (non-blocking since this is not async)
        setTimeout(() => {}, 500);
    }
    window.__hyperWorkerRunning = true;

    // =====================================================
    // UI
    // =====================================================
    const ui = document.createElement('div');
    ui.id = 'shopee-worker-ui';
    ui.innerHTML = `
    <style>
    #shopee-worker-ui {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 440px;
        background: linear-gradient(135deg, #0a0a1a, #111827, #0f172a);
        border-radius: 24px;
        padding: 22px;
        z-index: 999999;
        font-family: -apple-system, 'Segoe UI', sans-serif;
        color: white;
        box-shadow: 0 25px 70px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.15);
        border: 1px solid rgba(99,102,241,0.2);
    }
    #shopee-worker-ui h3 {
        margin: 0 0 4px;
        font-size: 18px;
        text-align: center;
        background: linear-gradient(135deg, #818cf8, #c084fc);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }
    #shopee-worker-ui .version-tag {
        text-align: center;
        font-size: 10px;
        color: #6366f1;
        margin-bottom: 14px;
        letter-spacing: 2px;
    }
    #shopee-worker-ui .stats {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr;
        gap: 8px;
        margin-bottom: 14px;
    }
    #shopee-worker-ui .stat {
        background: rgba(255,255,255,0.05);
        padding: 10px 6px;
        border-radius: 12px;
        text-align: center;
        border: 1px solid rgba(255,255,255,0.04);
    }
    #shopee-worker-ui .stat b {
        font-size: 22px;
        display: block;
        color: #34d399;
        font-variant-numeric: tabular-nums;
    }
    #shopee-worker-ui .stat small {
        font-size: 9px;
        opacity: 0.5;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    #shopee-worker-ui .mode-indicator {
        text-align: center;
        font-size: 11px;
        padding: 6px;
        border-radius: 8px;
        margin-bottom: 12px;
        font-weight: 600;
    }
    .mode-stealth {
        background: rgba(52,211,153,0.1);
        color: #34d399;
        border: 1px solid rgba(52,211,153,0.2);
    }
    .mode-captcha {
        background: rgba(251,191,36,0.15);
        color: #fbbf24;
        border: 1px solid rgba(251,191,36,0.3);
        animation: pulse-warn 1.5s infinite;
    }
    .mode-stopped {
        background: rgba(255,255,255,0.05);
        color: #64748b;
        border: 1px solid rgba(255,255,255,0.05);
    }
    @keyframes pulse-warn {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
    }
    #shopee-worker-ui button {
        width: 100%;
        padding: 14px;
        border: none;
        border-radius: 12px;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.15s;
        margin-top: 4px;
    }
    #shopee-worker-ui .btn-start {
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        color: white;
        box-shadow: 0 4px 15px rgba(99,102,241,0.3);
    }
    #shopee-worker-ui .btn-start:hover {
        box-shadow: 0 8px 25px rgba(99,102,241,0.4);
        transform: translateY(-1px);
    }
    #shopee-worker-ui .btn-stop {
        background: #dc2626;
        color: white;
    }
    #shopee-worker-ui .btn-test {
        background: rgba(255,255,255,0.06);
        color: #94a3b8;
        margin-top: 8px;
        font-size: 12px;
        padding: 10px;
    }
    #shopee-worker-ui .log {
        max-height: 130px;
        overflow-y: auto;
        font-size: 10px;
        margin-top: 12px;
        padding: 10px;
        background: rgba(0,0,0,0.5);
        border-radius: 12px;
        font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace;
        text-align: left;
        border: 1px solid rgba(255,255,255,0.03);
    }
    #worker-close {
        position: absolute;
        top: 12px;
        right: 16px;
        width: auto !important;
        padding: 2px 8px !important;
        background: transparent !important;
        color: #475569 !important;
        font-size: 18px !important;
        border: none !important;
        margin: 0 !important;
        box-shadow: none !important;
    }
    #worker-close:hover { color: #fff !important; }
    </style>
    <button id="worker-close" onclick="window.${CLOSE_FN} && window.${CLOSE_FN}()">×</button>
    <h3>⚡ HYPER WORKER</h3>
    <div class="version-tag">v5.0 STEALTH EDITION</div>
    <div class="stats">
        <div class="stat"><b id="st-done">0</b><small>Xong</small></div>
        <div class="stat"><b id="st-pending">0</b><small>Chờ</small></div>
        <div class="stat"><b id="st-speed">0</b><small>/phút</small></div>
        <div class="stat"><b id="st-est">-</b><small>còn lại</small></div>
    </div>
    <div id="mode-indicator" class="mode-indicator mode-stopped">SẴN SÀNG</div>
    <button id="worker-toggle" class="btn-start" onclick="window.toggleWorker()">⚡ STEALTH START</button>
    <button id="worker-test" class="btn-test" onclick="window.__hyperWorkerTest && window.__hyperWorkerTest()">🔍 KIỂM TRA KẾT NỐI</button>
    <div id="worker-log" class="log"></div>`;
    document.body.appendChild(ui);

    // =====================================================
    // STATE
    // =====================================================
    let isRunning = false;
    let totalDone = 0;
    let startTime = null;
    let pendingCount = 0;
    let lockHeartbeat = null;
    let failureCount = 0;
    let consecutiveSuccess = 0;
    let captchaDetected = false;
    let captchaPopup = null;
    let burstCounter = 0;
    let currentBurstTarget = 0;

    // =====================================================
    // UTILS
    // =====================================================
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const timeout = ms => new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms));
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    // Human-like jitter: not uniform random, but clustered around a mean
    const humanDelay = (min, max) => {
        // Use gaussian-ish distribution (sum of randoms) for more natural timing
        const r1 = Math.random();
        const r2 = Math.random();
        const gaussian = (r1 + r2) / 2; // tends toward 0.5
        return Math.round(min + gaussian * (max - min));
    };

    const log = (msg, ok = true) => {
        const panel = document.getElementById('worker-log');
        if (!panel) return;
        const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
        const row = document.createElement('div');
        row.style.color = ok ? '#34d399' : '#f87171';
        row.style.padding = '1px 0';
        row.textContent = `[${time}] ${msg}`;
        panel.insertBefore(row, panel.firstChild);
        while (panel.children.length > 30) panel.lastChild.remove();
    };

    const setMode = (mode, text) => {
        const el = document.getElementById('mode-indicator');
        if (!el) return;
        el.className = `mode-indicator mode-${mode}`;
        el.textContent = text;
    };

    const updateStats = (pending = 0) => {
        pendingCount = pending;
        const stDone = document.getElementById('st-done');
        const stPending = document.getElementById('st-pending');
        const stSpeed = document.getElementById('st-speed');
        const stEst = document.getElementById('st-est');
        if (!stDone) return;

        stDone.textContent = totalDone;
        stPending.textContent = pending;

        if (!startTime) return;
        const mins = (Date.now() - startTime) / 60000;
        const speed = mins > 0.01 ? Math.round(totalDone / mins) : 0;
        stSpeed.textContent = speed;

        if (speed > 0 && pending > 0) {
            const etaMins = pending / speed;
            stEst.textContent = etaMins < 1 ? `${Math.round(etaMins * 60)}s` : `${etaMins.toFixed(1)}m`;
        } else {
            stEst.textContent = '-';
        }
    };

    // =====================================================
    // MOUSE SIMULATION (anti-bot fingerprint)
    // =====================================================
    const simulateHumanActivity = () => {
        // Dispatch a few mouse/scroll events to keep Shopee's bot detector happy
        try {
            const x = rand(100, window.innerWidth - 100);
            const y = rand(100, window.innerHeight - 100);
            const events = ['mousemove', 'pointermove'];
            events.forEach(type => {
                document.dispatchEvent(new MouseEvent(type, {
                    clientX: x, clientY: y,
                    bubbles: true, cancelable: true
                }));
            });
            // Occasional scroll
            if (Math.random() < 0.2) {
                window.scrollBy(0, rand(-30, 30));
            }
        } catch (e) {
            // silently ignore
        }
    };

    // Run activity simulation periodically when worker is active
    let activityInterval = null;
    const startActivitySimulation = () => {
        if (activityInterval) clearInterval(activityInterval);
        activityInterval = setInterval(() => {
            if (isRunning) simulateHumanActivity();
        }, rand(3000, 8000));
    };
    const stopActivitySimulation = () => {
        if (activityInterval) {
            clearInterval(activityInterval);
            activityInterval = null;
        }
    };

    // =====================================================
    // LOCK SYSTEM (prevent multi-tab)
    // =====================================================
    const claimLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const active = raw ? JSON.parse(raw) : null;
            if (active && active.tabId !== TAB_ID && Date.now() - active.ts < WORKER_LOCK_TTL) {
                return false;
            }
            localStorage.setItem(WORKER_LOCK_KEY, JSON.stringify({ tabId: TAB_ID, ts: Date.now() }));
            return true;
        } catch {
            return true;
        }
    };

    const refreshLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const active = raw ? JSON.parse(raw) : null;
            if (!active || active.tabId === TAB_ID) {
                localStorage.setItem(WORKER_LOCK_KEY, JSON.stringify({ tabId: TAB_ID, ts: Date.now() }));
            }
        } catch { }
    };

    const releaseLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const active = raw ? JSON.parse(raw) : null;
            if (!active || active.tabId === TAB_ID) {
                localStorage.removeItem(WORKER_LOCK_KEY);
            }
        } catch { }
    };

    // =====================================================
    // CAPTCHA DETECTION & RECOVERY
    // =====================================================
    const isCaptchaPage = () => {
        const href = location.href || '';
        const bodyText = document.body?.innerText || '';
        return href.includes('/verify/captcha') ||
            bodyText.includes('Xác nhận để tiếp tục') ||
            bodyText.includes('Xac nhan de tiep tuc') ||
            bodyText.includes('Kéo qua để hoàn thiện') ||
            bodyText.includes('Keo qua de hoan thien');
    };

    const detectCaptchaFromResponse = (res) => {
        if (!res) return false;
        // Check if response was redirected to captcha page
        if (res.url && res.url.includes('/verify/captcha')) return true;
        if (res.redirected && res.url && res.url.includes('/verify/captcha')) return true;
        // Check content-type (captcha returns HTML, not JSON)
        const ct = res.headers?.get('content-type') || '';
        if (!ct.includes('application/json') && res.status === 200) return true;
        return false;
    };

    const waitForCaptchaResolution = async () => {
        captchaDetected = true;
        setMode('captcha', '⚠️ CAPTCHA DETECTED — Đang chờ giải...');
        log('⚠️ Shopee yêu cầu CAPTCHA! Vui lòng giải captcha.', false);

        // Try to open captcha in a small popup
        if (CAPTCHA.autoOpenPopup && !captchaPopup) {
            try {
                captchaPopup = window.open(
                    'https://affiliate.shopee.co.id/offer/custom_link',
                    '_blank',
                    'width=700,height=600,left=100,top=100'
                );
                log('Đã mở tab mới để giải captcha. Giải xong sẽ tự chạy lại.', false);
            } catch (e) {
                log('Không thể mở popup. Hãy tải lại trang và giải captcha.', false);
            }
        }

        // Poll until captcha is resolved
        const startWait = Date.now();
        while (Date.now() - startWait < CAPTCHA.maxWaitTime && isRunning) {
            await sleep(CAPTCHA.checkInterval);

            // Check if current page is no longer captcha
            if (!isCaptchaPage()) {
                // Also verify we can actually make API calls
                try {
                    const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
                    if (csrf) {
                        const testRes = await fetch('/api/v3/gql?q=batchCustomLink', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'csrf-token': csrf,
                            },
                            body: JSON.stringify({
                                operationName: 'batchGetCustomLink',
                                query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                                variables: { linkParams: [{ originalLink: 'https://shopee.co.id', advancedLinkParams: {} }], sourceCaller: 'CUSTOM_LINK_CALLER' }
                            }),
                            credentials: 'include'
                        });

                        if (!detectCaptchaFromResponse(testRes)) {
                            log('✅ CAPTCHA đã được giải! Tiếp tục chạy...', true);
                            captchaDetected = false;
                            if (captchaPopup) {
                                try { captchaPopup.close(); } catch (e) { }
                                captchaPopup = null;
                            }
                            // Reset burst counter and add extra rest after captcha
                            burstCounter = 0;
                            consecutiveSuccess = 0;
                            setMode('stealth', '🔒 STEALTH MODE — Đang chạy an toàn');
                            await sleep(rand(5000, 10000)); // Extra rest after captcha
                            return true; // Resolved!
                        }
                    }
                } catch (e) {
                    // Still blocked, continue waiting
                }
            }

            const elapsed = Math.round((Date.now() - startWait) / 1000);
            log(`Đang chờ giải captcha... (${elapsed}s)`, false);
        }

        // Timed out
        log('⏰ Hết thời gian chờ captcha. Dừng worker.', false);
        captchaDetected = false;
        return false; // Not resolved
    };

    // =====================================================
    // NETWORK
    // =====================================================
    const fetchWithTimeout = (url, options) => Promise.race([
        fetch(url, options),
        timeout(FETCH_TIMEOUT)
    ]);

    const parseFetchError = error => {
        const msg = String(error?.message || error);
        if (msg === 'TIMEOUT') return 'Request timeout';
        if (msg.includes('Failed to fetch')) return 'Failed to fetch (mạng/DNS)';
        return msg;
    };

    const retry = async (label, fn, attempts = 3) => {
        let lastError = null;
        for (let i = 1; i <= attempts; i++) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                log(`${label} (${i}/${attempts}): ${parseFetchError(error)}`, false);
                if (i < attempts) await sleep(600 * i + rand(0, 400));
            }
        }
        throw lastError;
    };

    // =====================================================
    // CORE: FETCH BATCH FROM QUEUE
    // =====================================================
    const fetchBatch = async (batchSize) => {
        try {
            return await retry('Lỗi lấy batch', async () => {
                const res = await fetchWithTimeout(API_BASE + '/worker_api.php?action=get_pending_batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ limit: batchSize })
                });
                const json = await res.json();
                return json.tasks || [];
            });
        } catch (e) {
            log('ERR fetch queue: ' + parseFetchError(e), false);
            return [];
        }
    };

    // =====================================================
    // CORE: CONVERT (with stealth headers)
    // Shopee Affiliate API chấp nhận TẤT CẢ link Shopee:
    // shopee.co.id, s.shopee.co.id, shp.ee, share.shopee.co.id
    // → Gửi thẳng, KHÔNG cần resolve!
    // =====================================================
    const convertBatch = async (urls) => {
        if (isCaptchaPage()) throw new Error('CAPTCHA_REQUIRED');

        const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
        if (!csrf) throw new Error('NO_CSRF_TOKEN');

        simulateHumanActivity();

        const linkParams = urls.map(url => ({ originalLink: url, advancedLinkParams: {} }));

        const res = await fetchWithTimeout('/api/v3/gql?q=batchCustomLink', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'csrf-token': csrf,
                'X-Requested-With': 'XMLHttpRequest',
                'Origin': location.origin,
                'Referer': 'https://affiliate.shopee.co.id/offer/custom_link',
            },
            body: JSON.stringify({
                operationName: 'batchGetCustomLink',
                query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                variables: { linkParams, sourceCaller: 'CUSTOM_LINK_CALLER' }
            }),
            credentials: 'include'
        });

        if (detectCaptchaFromResponse(res)) {
            throw new Error('CAPTCHA_REQUIRED');
        }

        const data = await res.json();
        if (data?.errors?.length) {
            throw new Error(data.errors[0]?.message || 'GRAPHQL_ERROR');
        }
        return data;
    };

    // =====================================================
    // CORE: COMPLETE BATCH
    // =====================================================
    const completeBatch = async results => {
        try {
            await retry('Lỗi trả kết quả', () => fetchWithTimeout(API_BASE + '/worker_api.php?action=complete_batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ results })
            }), 2);
        } catch (e) {
            log('ERR complete: ' + parseFetchError(e), false);
        }
    };

    // =====================================================
    // HEALTH CHECK
    // =====================================================
    const healthCheck = async () => {
        log('=== KIỂM TRA BẮT ĐẦU ===', true);
        log(`Host: ${location.host}`, true);
        log(`Online: ${navigator.onLine ? 'YES' : 'NO'}`, navigator.onLine);
        log(`CSRF: ${document.cookie.includes('csrftoken=') ? 'OK' : 'THIẾU'}`, document.cookie.includes('csrftoken='));
        log(`Captcha page: ${isCaptchaPage() ? 'CÓ ⚠️' : 'KHÔNG ✅'}`, !isCaptchaPage());

        try {
            const res = await fetchWithTimeout(API_BASE + '/worker_api.php?action=get_pending_batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ limit: 1 })
            });
            const text = await res.text();
            log(`Queue API: HTTP ${res.status} | ${text.slice(0, 80)}`, res.ok);
        } catch (error) {
            log(`Queue API FAIL: ${parseFetchError(error)}`, false);
        }

        // Test Shopee API
        try {
            const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
            if (csrf) {
                const testRes = await fetch('/api/v3/gql?q=batchCustomLink', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'csrf-token': csrf,
                    },
                    body: JSON.stringify({
                        operationName: 'batchGetCustomLink',
                        query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                        variables: { linkParams: [{ originalLink: 'https://shopee.co.id', advancedLinkParams: {} }], sourceCaller: 'CUSTOM_LINK_CALLER' }
                    }),
                    credentials: 'include'
                });
                const isCaptcha = detectCaptchaFromResponse(testRes);
                log(`Shopee API: HTTP ${testRes.status} | ${isCaptcha ? 'CAPTCHA ⚠️' : 'OK ✅'}`, !isCaptcha);
            } else {
                log('Shopee API: Không có CSRF token', false);
            }
        } catch (e) {
            log(`Shopee API FAIL: ${parseFetchError(e)}`, false);
        }

        log('=== KIỂM TRA XONG ===', true);
    };

    // =====================================================
    // MAIN LOOP (Burst-Rest Pattern)
    // =====================================================
    const loop = async () => {
        currentBurstTarget = rand(STEALTH.burstSize.min, STEALTH.burstSize.max);
        burstCounter = 0;

        while (isRunning) {
            try {
                // ---- Pre-flight check ----
                if (isCaptchaPage()) {
                    const resolved = await waitForCaptchaResolution();
                    if (!resolved) {
                        stopWorker('Captcha không được giải. Dừng worker.', false);
                        break;
                    }
                    // Reset burst after captcha
                    currentBurstTarget = rand(STEALTH.burstSize.min, STEALTH.burstSize.max);
                    burstCounter = 0;
                    continue;
                }

                // ---- Determine batch size (vary to look human) ----
                const batchSize = rand(STEALTH.batchSize.min, STEALTH.batchSize.max);

                // ---- Fetch tasks from queue ----
                const tasks = await fetchBatch(batchSize);
                updateStats(tasks.length);

                if (tasks.length > 0) {
                    const urls = tasks.map(t => t.original_link);

                    // Small pre-request delay (humans don't click instantly)
                    await sleep(humanDelay(STEALTH.humanDelay.min, STEALTH.humanDelay.max));

                    // ---- Convert ----
                    const data = await convertBatch(urls);
                    const shopeeResults = data?.data?.batchCustomLink || [];

                    // ---- Process results ----
                    const batchResults = [];
                    let success = 0;
                    for (let i = 0; i < tasks.length; i++) {
                        const task = tasks[i];
                        const result = shopeeResults[i];
                        if (result?.shortLink) {
                            batchResults.push({ id: task.id, short_link: result.shortLink, error: null });
                            success++;
                        } else {
                            batchResults.push({ id: task.id, short_link: null, error: result?.failCode || 'Error' });
                        }
                    }

                    await completeBatch(batchResults);
                    totalDone += success;
                    consecutiveSuccess++;
                    failureCount = 0;
                    burstCounter++;

                    log(`✅ ${success}/${tasks.length} | Tổng: ${totalDone} | Burst: ${burstCounter}/${currentBurstTarget}`, true);
                    updateStats(0);

                    // ---- Burst/Rest pacing ----
                    if (burstCounter >= currentBurstTarget) {
                        // Take a longer rest between bursts
                        const restTime = humanDelay(STEALTH.restDelay.min, STEALTH.restDelay.max);
                        log(`💤 Nghỉ ${Math.round(restTime / 1000)}s (giả lập hành vi người dùng)`, true);
                        setMode('stealth', `🔒 STEALTH — Nghỉ ${Math.round(restTime / 1000)}s...`);
                        await sleep(restTime);

                        // Reset burst
                        currentBurstTarget = rand(STEALTH.burstSize.min, STEALTH.burstSize.max);
                        burstCounter = 0;
                        setMode('stealth', '🔒 STEALTH MODE — Đang chạy an toàn');
                    } else {
                        // Short delay within a burst
                        const burstWait = humanDelay(STEALTH.burstDelay.min, STEALTH.burstDelay.max);
                        await sleep(burstWait);
                    }

                } else {
                    // No tasks - wait longer
                    log('📭 Hết task, chờ...', true);
                    await sleep(1000); // Polling queue trên server vuvumiu.uk nhanh hơn (1s)
                }

            } catch (e) {
                failureCount++;
                consecutiveSuccess = 0;

                if (String(e.message || '').includes('CAPTCHA_REQUIRED')) {
                    const resolved = await waitForCaptchaResolution();
                    if (!resolved) {
                        stopWorker('Captcha không được giải. Dừng worker.', false);
                        break;
                    }
                    // After captcha resolution, use extra-conservative pacing
                    currentBurstTarget = rand(2, 3);
                    burstCounter = 0;
                    continue;
                }

                log(`❌ Lỗi: ${parseFetchError(e)}`, false);

                if (!navigator.onLine) {
                    log('Trình duyệt đang offline.', false);
                }

                if (failureCount >= 5) {
                    log('Lỗi liên tục 5 lần. Dừng worker.', false);
                    stopWorker('Quá nhiều lỗi liên tục. Dừng worker.', false);
                    break;
                }

                // Backoff on errors
                const backoff = Math.min(3000 * Math.pow(1.5, failureCount), 30000);
                await sleep(backoff + rand(0, 2000));
            }
        }
    };

    // =====================================================
    // STOP/CLOSE
    // =====================================================
    const stopWorker = (message, ok = false) => {
        isRunning = false;
        failureCount = 0;
        consecutiveSuccess = 0;
        captchaDetected = false;
        burstCounter = 0;

        stopActivitySimulation();

        if (lockHeartbeat) {
            clearInterval(lockHeartbeat);
            lockHeartbeat = null;
        }
        releaseLock();

        const btn = document.getElementById('worker-toggle');
        if (btn) {
            btn.textContent = '⚡ STEALTH START';
            btn.className = 'btn-start';
        }
        setMode('stopped', 'ĐÃ DỪNG');
        if (message) log(message, ok);
    };

    const removeUi = () => {
        const panel = document.getElementById('shopee-worker-ui');
        if (panel) panel.remove();
        window.toggleWorker = undefined;
        window[CLOSE_FN] = undefined;
        window.__hyperWorkerTest = undefined;
        window.removeEventListener('beforeunload', releaseLock);
    };

    const closeWorker = () => {
        stopWorker('', false);
        releaseLock();
        removeUi();
        window.__hyperWorkerRunning = false;
    };

    // =====================================================
    // TOGGLE
    // =====================================================
    window.toggleWorker = function () {
        const btn = document.getElementById('worker-toggle');
        if (!btn) return;

        if (!isRunning) {
            if (!claimLock()) {
                log('Đã có worker khác đang chạy. Chỉ nên mở 1 tab.', false);
                return;
            }

            isRunning = true;
            startTime = Date.now();
            totalDone = 0;
            failureCount = 0;
            consecutiveSuccess = 0;
            burstCounter = 0;
            refreshLock();
            lockHeartbeat = setInterval(refreshLock, Math.floor(WORKER_LOCK_TTL / 2));
            startActivitySimulation();

            btn.textContent = '⏹ DỪNG';
            btn.className = 'btn-stop';
            setMode('stealth', '🔒 STEALTH MODE — Đang chạy an toàn');
            log('⚡ Stealth mode activated!', true);
            log(`Burst: ${STEALTH.burstSize.min}-${STEALTH.burstSize.max} batch | Rest: ${STEALTH.restDelay.min/1000}-${STEALTH.restDelay.max/1000}s`, true);
            loop();
        } else {
            stopWorker(`Đã dừng. Tổng convert: ${totalDone} link.`, true);
        }
    };

    // =====================================================
    // INIT
    // =====================================================
    window[CLOSE_FN] = closeWorker;
    window.__hyperWorkerTest = healthCheck;
    log('⚡ HYPER Worker v5.0 Stealth Edition', true);
    log('Chống CAPTCHA bằng burst-rest pattern + mouse simulation', true);
    log('Bấm STEALTH START để bắt đầu!', true);

    window.addEventListener('beforeunload', releaseLock);
})();
