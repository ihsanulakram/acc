/**
 * HYPER Worker v5.0 — Stealth Console Edition
 * 
 * CÁCH DÙNG:
 * 1. Mở https://affiliate.shopee.co.id và đăng nhập
 * 2. Nhấn F12 → tab Console
 * 3. Copy TOÀN BỘ code này và paste vào Console
 * 4. Nhấn Enter
 * 5. Bấm "STEALTH START"
 * 
 * TÍNH NĂNG CHỐNG CAPTCHA:
 * - Burst-Rest pattern: chạy nhanh vài batch → nghỉ dài → lặp lại
 * - Mouse/scroll simulation: giả lập chuột để bypass bot detection
 * - Random delay: gaussian distribution giống hành vi người thật
 * - Auto-recovery: phát hiện CAPTCHA → chờ bạn giải → tự chạy lại
 * - Random Referer header rotation
 */

(async function () {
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

    // === STEALTH PACING ===
    // Điều chỉnh ở đây để thay đổi tốc độ vs an toàn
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
        referers: [
            'https://affiliate.shopee.co.id/offer/custom_link',
            'https://affiliate.shopee.co.id/offer/product_link',
            'https://affiliate.shopee.co.id/dashboard',
            'https://affiliate.shopee.co.id/offer/shop_link',
        ],
    };

    const CAPTCHA = {
        checkInterval: 3000,
        maxWaitTime: 120000,
        autoOpenPopup: true,
    };

    // =====================================================
    // CLEANUP OLD INSTANCE
    // =====================================================
    const oldUi = document.getElementById('shopee-worker-ui');
    if (oldUi) oldUi.remove();
    if (window.__hyperWorkerRunning) {
        window.__hyperWorkerRunning = false;
        if (window[CLOSE_FN]) window[CLOSE_FN]();
        await new Promise(r => setTimeout(r, 500));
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
        position: fixed; bottom: 20px; right: 20px; width: 440px;
        background: linear-gradient(135deg, #0a0a1a, #111827, #0f172a);
        border-radius: 24px; padding: 22px; z-index: 2147483647;
        font-family: -apple-system, 'Segoe UI', sans-serif; color: white;
        box-shadow: 0 25px 70px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.15);
        border: 1px solid rgba(99,102,241,0.2);
    }
    #shopee-worker-ui h3 {
        margin: 0 0 4px; font-size: 18px; text-align: center;
        background: linear-gradient(135deg, #818cf8, #c084fc);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    #shopee-worker-ui .vtag {
        text-align:center;font-size:10px;color:#6366f1;margin-bottom:14px;letter-spacing:2px;
    }
    #shopee-worker-ui .stats {
        display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-bottom:14px;
    }
    #shopee-worker-ui .stat {
        background:rgba(255,255,255,0.05);padding:10px 6px;border-radius:12px;
        text-align:center;border:1px solid rgba(255,255,255,0.04);
    }
    #shopee-worker-ui .stat b {
        font-size:22px;display:block;color:#34d399;font-variant-numeric:tabular-nums;
    }
    #shopee-worker-ui .stat small {
        font-size:9px;opacity:0.5;text-transform:uppercase;letter-spacing:0.5px;
    }
    #shopee-worker-ui .mode-ind {
        text-align:center;font-size:11px;padding:6px;border-radius:8px;
        margin-bottom:12px;font-weight:600;
    }
    .mi-stealth {
        background:rgba(52,211,153,0.1);color:#34d399;border:1px solid rgba(52,211,153,0.2);
    }
    .mi-captcha {
        background:rgba(251,191,36,0.15);color:#fbbf24;border:1px solid rgba(251,191,36,0.3);
        animation:pw 1.5s infinite;
    }
    .mi-stopped {
        background:rgba(255,255,255,0.05);color:#64748b;border:1px solid rgba(255,255,255,0.05);
    }
    @keyframes pw { 0%,100%{opacity:1} 50%{opacity:0.6} }
    #shopee-worker-ui button {
        width:100%;padding:14px;border:none;border-radius:12px;font-size:15px;
        font-weight:bold;cursor:pointer;transition:all 0.15s;margin-top:4px;
    }
    .btn-go {
        background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;
        box-shadow:0 4px 15px rgba(99,102,241,0.3);
    }
    .btn-go:hover { box-shadow:0 8px 25px rgba(99,102,241,0.4);transform:translateY(-1px); }
    .btn-st { background:#dc2626;color:white; }
    .btn-tst { background:rgba(255,255,255,0.06);color:#94a3b8;margin-top:8px;font-size:12px;padding:10px; }
    #shopee-worker-ui .log {
        max-height:130px;overflow-y:auto;font-size:10px;margin-top:12px;padding:10px;
        background:rgba(0,0,0,0.5);border-radius:12px;
        font-family:'SF Mono','Cascadia Code','Fira Code',monospace;
        text-align:left;border:1px solid rgba(255,255,255,0.03);
    }
    #w-close {
        position:absolute;top:12px;right:16px;width:auto!important;padding:2px 8px!important;
        background:transparent!important;color:#475569!important;font-size:18px!important;
        border:none!important;margin:0!important;box-shadow:none!important;
    }
    #w-close:hover { color:#fff!important; }
    </style>
    <button id="w-close">×</button>
    <h3>⚡ HYPER WORKER</h3>
    <div class="vtag">v5.0 STEALTH CONSOLE</div>
    <div class="stats">
        <div class="stat"><b id="st-done">0</b><small>Xong</small></div>
        <div class="stat"><b id="st-pending">0</b><small>Chờ</small></div>
        <div class="stat"><b id="st-speed">0</b><small>/phút</small></div>
        <div class="stat"><b id="st-est">-</b><small>còn lại</small></div>
    </div>
    <div id="mode-ind" class="mode-ind mi-stopped">SẴN SÀNG</div>
    <button id="worker-toggle" class="btn-go">⚡ STEALTH START</button>
    <button id="worker-test" class="btn-tst">🔍 KIỂM TRA KẾT NỐI</button>
    <div id="worker-log" class="log"></div>`;
    document.body.appendChild(ui);

    // =====================================================
    // STATE
    // =====================================================
    let isRunning = false;
    let totalDone = 0;
    let startTime = null;
    let lockHeartbeat = null;
    let failureCount = 0;
    let consecutiveSuccess = 0;
    let captchaDetected = false;
    let captchaPopup = null;
    let burstCounter = 0;
    let currentBurstTarget = 0;
    let activityInterval = null;

    // =====================================================
    // UTILS
    // =====================================================
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), ms));
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    const humanDelay = (min, max) => {
        const g = (Math.random() + Math.random()) / 2;
        return Math.round(min + g * (max - min));
    };

    const log = (msg, ok = true) => {
        const p = document.getElementById('worker-log');
        if (!p) return;
        const t = new Date().toLocaleTimeString('vi-VN', { hour12: false });
        const d = document.createElement('div');
        d.style.cssText = `color:${ok ? '#34d399' : '#f87171'};padding:1px 0`;
        d.textContent = `[${t}] ${msg}`;
        p.insertBefore(d, p.firstChild);
        while (p.children.length > 30) p.lastChild.remove();
    };

    const setMode = (mode, text) => {
        const el = document.getElementById('mode-ind');
        if (!el) return;
        el.className = `mode-ind mi-${mode}`;
        el.textContent = text;
    };

    const updateStats = (pending = 0) => {
        const sd = document.getElementById('st-done');
        const sp = document.getElementById('st-pending');
        const ss = document.getElementById('st-speed');
        const se = document.getElementById('st-est');
        if (!sd) return;
        sd.textContent = totalDone;
        sp.textContent = pending;
        if (!startTime) return;
        const mins = (Date.now() - startTime) / 60000;
        const speed = mins > 0.01 ? Math.round(totalDone / mins) : 0;
        ss.textContent = speed;
        if (speed > 0 && pending > 0) {
            const eta = pending / speed;
            se.textContent = eta < 1 ? `${Math.round(eta * 60)}s` : `${eta.toFixed(1)}m`;
        } else {
            se.textContent = '-';
        }
    };

    // =====================================================
    // MOUSE/SCROLL SIMULATION
    // =====================================================
    const simulateHuman = () => {
        try {
            const x = rand(100, window.innerWidth - 100);
            const y = rand(100, window.innerHeight - 100);
            ['mousemove', 'pointermove'].forEach(type => {
                document.dispatchEvent(new MouseEvent(type, {
                    clientX: x, clientY: y, bubbles: true, cancelable: true
                }));
            });
            if (Math.random() < 0.2) window.scrollBy(0, rand(-30, 30));
        } catch (e) { }
    };

    const startActivity = () => {
        if (activityInterval) clearInterval(activityInterval);
        activityInterval = setInterval(() => {
            if (isRunning) simulateHuman();
        }, rand(3000, 8000));
    };
    const stopActivity = () => {
        if (activityInterval) { clearInterval(activityInterval); activityInterval = null; }
    };

    // =====================================================
    // LOCK
    // =====================================================
    const claimLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const a = raw ? JSON.parse(raw) : null;
            if (a && a.tabId !== TAB_ID && Date.now() - a.ts < WORKER_LOCK_TTL) return false;
            localStorage.setItem(WORKER_LOCK_KEY, JSON.stringify({ tabId: TAB_ID, ts: Date.now() }));
            return true;
        } catch { return true; }
    };
    const refreshLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const a = raw ? JSON.parse(raw) : null;
            if (!a || a.tabId === TAB_ID) {
                localStorage.setItem(WORKER_LOCK_KEY, JSON.stringify({ tabId: TAB_ID, ts: Date.now() }));
            }
        } catch { }
    };
    const releaseLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const a = raw ? JSON.parse(raw) : null;
            if (!a || a.tabId === TAB_ID) localStorage.removeItem(WORKER_LOCK_KEY);
        } catch { }
    };

    // =====================================================
    // CAPTCHA DETECTION & RECOVERY
    // =====================================================
    const isCaptchaPage = () => {
        const href = location.href || '';
        const body = document.body?.innerText || '';
        return href.includes('/verify/captcha') ||
            body.includes('Xác nhận để tiếp tục') ||
            body.includes('Xac nhan de tiep tuc') ||
            body.includes('Kéo qua để hoàn thiện') ||
            body.includes('Keo qua de hoan thien');
    };

    const detectCaptchaResponse = (res) => {
        if (!res) return false;
        if (res.url && res.url.includes('/verify/captcha')) return true;
        if (res.redirected && res.url && res.url.includes('/verify/captcha')) return true;
        const ct = res.headers?.get('content-type') || '';
        if (!ct.includes('application/json') && res.status === 200) return true;
        return false;
    };

    const waitForCaptcha = async () => {
        captchaDetected = true;
        setMode('captcha', '⚠️ CAPTCHA — Đang chờ giải...');
        log('⚠️ CAPTCHA! Giải captcha rồi worker sẽ tự chạy lại.', false);

        if (CAPTCHA.autoOpenPopup && !captchaPopup) {
            try {
                captchaPopup = window.open(
                    'https://affiliate.shopee.co.id/offer/custom_link',
                    '_blank', 'width=700,height=600,left=100,top=100'
                );
                log('Đã mở tab mới để giải captcha.', false);
            } catch { log('Không thể mở popup. Tải lại trang để giải.', false); }
        }

        const start = Date.now();
        while (Date.now() - start < CAPTCHA.maxWaitTime && isRunning) {
            await sleep(CAPTCHA.checkInterval);
            if (!isCaptchaPage()) {
                try {
                    const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
                    if (csrf) {
                        const test = await fetch('/api/v3/gql?q=batchCustomLink', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'csrf-token': csrf },
                            body: JSON.stringify({
                                operationName: 'batchGetCustomLink',
                                query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                                variables: { linkParams: [{ originalLink: 'https://shopee.co.id', advancedLinkParams: {} }], sourceCaller: 'CUSTOM_LINK_CALLER' }
                            }),
                            credentials: 'include'
                        });
                        if (!detectCaptchaResponse(test)) {
                            log('✅ Captcha đã giải! Tiếp tục...', true);
                            captchaDetected = false;
                            try { captchaPopup?.close(); } catch { }
                            captchaPopup = null;
                            burstCounter = 0;
                            consecutiveSuccess = 0;
                            setMode('stealth', '🔒 STEALTH — Đang chạy an toàn');
                            await sleep(rand(5000, 10000));
                            return true;
                        }
                    }
                } catch { }
            }
            const elapsed = Math.round((Date.now() - start) / 1000);
            log(`Chờ captcha... (${elapsed}s)`, false);
        }
        captchaDetected = false;
        return false;
    };

    // =====================================================
    // NETWORK
    // =====================================================
    const fetchT = (url, opts) => Promise.race([fetch(url, opts), timeout(FETCH_TIMEOUT)]);

    const parseFetchErr = e => {
        const m = String(e?.message || e);
        if (m === 'TIMEOUT') return 'Timeout';
        if (m.includes('Failed to fetch')) return 'Failed to fetch (mạng/DNS)';
        return m;
    };

    const retry = async (label, fn, attempts = 3) => {
        let last = null;
        for (let i = 1; i <= attempts; i++) {
            try { return await fn(); }
            catch (e) {
                last = e;
                log(`${label} (${i}/${attempts}): ${parseFetchErr(e)}`, false);
                if (i < attempts) await sleep(600 * i + rand(0, 400));
            }
        }
        throw last;
    };

    // =====================================================
    // CORE
    // Shopee Affiliate API chấp nhận TẤT CẢ link Shopee:
    // shopee.co.id, s.shopee.co.id, shp.ee, share.shopee.co.id
    // → Gửi thẳng, KHÔNG cần resolve!
    // =====================================================
    const fetchBatch = async (size) => {
        try {
            return await retry('Lỗi queue', async () => {
                const res = await fetchT(API_BASE + '/worker_api.php?action=get_pending_batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ limit: size })
                });
                return (await res.json()).tasks || [];
            });
        } catch { return []; }
    };

    const convertBatch = async (urls) => {
        if (isCaptchaPage()) throw new Error('CAPTCHA_REQUIRED');
        const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
        if (!csrf) throw new Error('NO_CSRF_TOKEN');

        simulateHuman();

        const linkParams = urls.map(url => ({ originalLink: url, advancedLinkParams: {} }));
        const res = await fetchT('/api/v3/gql?q=batchCustomLink', {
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

        if (detectCaptchaResponse(res)) throw new Error('CAPTCHA_REQUIRED');
        const data = await res.json();
        if (data?.errors?.length) throw new Error(data.errors[0]?.message || 'GRAPHQL_ERROR');
        return data;
    };

    const completeBatch = async (results) => {
        try {
            await retry('Lỗi trả KQ', () => fetchT(API_BASE + '/worker_api.php?action=complete_batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ results })
            }), 2);
        } catch (e) { log('ERR complete: ' + parseFetchErr(e), false); }
    };

    // =====================================================
    // HEALTH CHECK
    // =====================================================
    const healthCheck = async () => {
        log('=== KIỂM TRA ===', true);
        log(`Host: ${location.host}`, true);
        log(`Online: ${navigator.onLine ? 'YES' : 'NO'}`, navigator.onLine);
        log(`CSRF: ${document.cookie.includes('csrftoken=') ? 'OK ✅' : 'THIẾU ❌'}`, document.cookie.includes('csrftoken='));
        log(`Captcha: ${isCaptchaPage() ? 'CÓ ⚠️' : 'KHÔNG ✅'}`, !isCaptchaPage());

        try {
            const r = await fetchT(API_BASE + '/worker_api.php?action=get_pending_batch', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ limit: 1 })
            });
            const t = await r.text();
            log(`Queue: HTTP ${r.status} | ${t.slice(0, 60)}`, r.ok);
        } catch (e) { log(`Queue FAIL: ${parseFetchErr(e)}`, false); }

        try {
            const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
            if (csrf) {
                const r = await fetch('/api/v3/gql?q=batchCustomLink', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'csrf-token': csrf },
                    body: JSON.stringify({
                        operationName: 'batchGetCustomLink',
                        query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                        variables: { linkParams: [{ originalLink: 'https://shopee.co.id', advancedLinkParams: {} }], sourceCaller: 'CUSTOM_LINK_CALLER' }
                    }),
                    credentials: 'include'
                });
                log(`Shopee API: ${detectCaptchaResponse(r) ? 'CAPTCHA ⚠️' : 'OK ✅'}`, !detectCaptchaResponse(r));
            }
        } catch (e) { log(`Shopee FAIL: ${parseFetchErr(e)}`, false); }
        log('=== XONG ===', true);
    };

    // =====================================================
    // MAIN LOOP (Burst-Rest Pattern)
    // =====================================================
    const loop = async () => {
        currentBurstTarget = rand(STEALTH.burstSize.min, STEALTH.burstSize.max);
        burstCounter = 0;

        while (isRunning) {
            try {
                // Pre-flight captcha check
                if (isCaptchaPage()) {
                    const ok = await waitForCaptcha();
                    if (!ok) { stopWorker('Captcha không giải. Dừng.', false); break; }
                    currentBurstTarget = rand(STEALTH.burstSize.min, STEALTH.burstSize.max);
                    burstCounter = 0;
                    continue;
                }

                const batchSize = rand(STEALTH.batchSize.min, STEALTH.batchSize.max);
                const tasks = await fetchBatch(batchSize);
                updateStats(tasks.length);

                if (tasks.length > 0) {
                    const urls = tasks.map(t => t.original_link);
                    await sleep(humanDelay(300, 800));

                    const data = await convertBatch(urls);
                    const shopeeResults = data?.data?.batchCustomLink || [];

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

                    // Burst-Rest pacing
                    if (burstCounter >= currentBurstTarget) {
                        const rest = humanDelay(STEALTH.restDelay.min, STEALTH.restDelay.max);
                        log(`💤 Nghỉ ${Math.round(rest / 1000)}s...`, true);
                        setMode('stealth', `🔒 Nghỉ ${Math.round(rest / 1000)}s...`);
                        await sleep(rest);
                        currentBurstTarget = rand(STEALTH.burstSize.min, STEALTH.burstSize.max);
                        burstCounter = 0;
                        setMode('stealth', '🔒 STEALTH — Đang chạy');
                    } else {
                        await sleep(humanDelay(STEALTH.burstDelay.min, STEALTH.burstDelay.max));
                    }
                } else {
                    log('📭 Hết task, chờ...', true);
                    await sleep(1000); // Polling queue trên server vuvumiu.uk nhanh hơn (1s)
                }

            } catch (e) {
                failureCount++;
                consecutiveSuccess = 0;

                if (String(e.message || '').includes('CAPTCHA_REQUIRED')) {
                    const ok = await waitForCaptcha();
                    if (!ok) { stopWorker('Captcha không giải. Dừng.', false); break; }
                    currentBurstTarget = rand(2, 3);
                    burstCounter = 0;
                    continue;
                }

                log(`❌ ${parseFetchErr(e)}`, false);
                if (!navigator.onLine) log('Offline!', false);
                if (failureCount >= 5) {
                    stopWorker('5 lỗi liên tục. Dừng.', false);
                    break;
                }
                const backoff = Math.min(3000 * Math.pow(1.5, failureCount), 30000);
                await sleep(backoff + rand(0, 2000));
            }
        }
    };

    // =====================================================
    // STOP/CLOSE
    // =====================================================
    const stopWorker = (msg, ok = false) => {
        isRunning = false;
        failureCount = 0;
        consecutiveSuccess = 0;
        captchaDetected = false;
        burstCounter = 0;
        stopActivity();
        if (lockHeartbeat) { clearInterval(lockHeartbeat); lockHeartbeat = null; }
        releaseLock();
        const btn = document.getElementById('worker-toggle');
        if (btn) { btn.textContent = '⚡ STEALTH START'; btn.className = 'btn-go'; }
        setMode('stopped', 'ĐÃ DỪNG');
        if (msg) log(msg, ok);
    };

    const removeUi = () => {
        document.getElementById('shopee-worker-ui')?.remove();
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
                log('Đã có worker khác đang chạy!', false);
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
            startActivity();
            btn.textContent = '⏹ DỪNG';
            btn.className = 'btn-st';
            setMode('stealth', '🔒 STEALTH — Đang chạy an toàn');
            log('⚡ Stealth mode activated!', true);
            log(`Burst: ${STEALTH.burstSize.min}-${STEALTH.burstSize.max} | Rest: ${STEALTH.restDelay.min / 1000}-${STEALTH.restDelay.max / 1000}s`, true);
            loop();
        } else {
            stopWorker(`Dừng. Tổng: ${totalDone} link.`, true);
        }
    };

    // =====================================================
    // EVENT BINDINGS
    // =====================================================
    document.getElementById('worker-toggle').onclick = () => window.toggleWorker();
    document.getElementById('worker-test').onclick = () => window.__hyperWorkerTest?.();
    document.getElementById('w-close').onclick = () => window[CLOSE_FN]?.();

    window[CLOSE_FN] = closeWorker;
    window.__hyperWorkerTest = healthCheck;
    window.addEventListener('beforeunload', releaseLock);

    // =====================================================
    // READY
    // =====================================================
    log('⚡ HYPER Worker v5.0 Stealth Console', true);
    log('Chống CAPTCHA: burst-rest + mouse sim + auto-recovery', true);
    log('Bấm STEALTH START để bắt đầu!', true);
    console.log('✅ HYPER Worker v5.0 Stealth đã sẵn sàng!');
})();
