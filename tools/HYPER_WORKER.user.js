// ==UserScript==
// @name         HYPER Worker v4.1 - Shopee
// @namespace    https://affiliate.shopee.co.id
// @version      4.1
// @description  Auto convert links with safer pacing
// @match        https://affiliate.shopee.co.id/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const API_BASE = 'https://vuvumiu.uk/shopee_api';
    const POLL_INTERVAL = 1600;
    const BATCH_SIZE = 15;
    const ERROR_BACKOFF = 8000;
    const FETCH_TIMEOUT = 12000;
    const WORKER_LOCK_KEY = 'hyper_worker_active_tab';
    const WORKER_LOCK_TTL = 12000;
    const TAB_ID = 'tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const CLOSE_FN = '__hyperWorkerClose';

    if (document.getElementById('shopee-worker-ui')) return;
    if (window.__hyperWorkerRunning) return;
    window.__hyperWorkerRunning = true;

    const ui = document.createElement('div');
    ui.id = 'shopee-worker-ui';
    ui.innerHTML = `
    <style>
    #shopee-worker-ui {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 420px;
        background: linear-gradient(135deg, #1a1a2e, #16213e, #0f3460);
        border-radius: 20px;
        padding: 20px;
        z-index: 999999;
        font-family: -apple-system, sans-serif;
        color: white;
        box-shadow: 0 20px 60px rgba(0,0,0,0.6);
        border: 1px solid rgba(233,69,96,0.3);
    }
    #shopee-worker-ui h3 {
        margin: 0 0 12px;
        font-size: 18px;
        text-align: center;
    }
    #shopee-worker-ui .stats {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr;
        gap: 8px;
        margin-bottom: 15px;
    }
    #shopee-worker-ui .stat {
        background: rgba(255,255,255,0.1);
        padding: 8px;
        border-radius: 10px;
        text-align: center;
    }
    #shopee-worker-ui .stat b {
        font-size: 20px;
        display: block;
        color: #00ff88;
    }
    #shopee-worker-ui .stat small {
        font-size: 9px;
        opacity: 0.7;
    }
    #shopee-worker-ui button {
        width: 100%;
        padding: 14px;
        border: none;
        border-radius: 12px;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
        margin-top: 4px;
    }
    #shopee-worker-ui .btn-start {
        background: linear-gradient(135deg, #e94560, #ff6b6b);
        color: white;
    }
    #shopee-worker-ui .btn-start:hover {
        box-shadow: 0 6px 20px rgba(233,69,96,0.4);
    }
    #shopee-worker-ui .btn-stop {
        background: #c0392b;
        color: white;
    }
    #shopee-worker-ui .btn-test {
        background: #243b6b;
        color: white;
        margin-top: 8px;
    }
    #shopee-worker-ui .log {
        max-height: 120px;
        overflow-y: auto;
        font-size: 10px;
        margin-top: 12px;
        padding: 8px;
        background: rgba(0,0,0,0.4);
        border-radius: 10px;
        font-family: monospace;
        text-align: left;
    }
    #worker-close {
        position: absolute;
        top: 10px;
        right: 15px;
        width: auto !important;
        padding: 2px 8px !important;
        background: transparent !important;
        color: #888 !important;
        font-size: 18px !important;
        border: none !important;
        margin: 0 !important;
    }
    #worker-close:hover { color: #fff !important; }
    </style>
    <button id="worker-close" onclick="window.${CLOSE_FN} && window.${CLOSE_FN}()">x</button>
    <h3>HYPER WORKER v4.1</h3>
    <div class="stats">
        <div class="stat"><b id="st-done">0</b><small>Xong</small></div>
        <div class="stat"><b id="st-pending">0</b><small>Cho</small></div>
        <div class="stat"><b id="st-speed">0</b><small>/phut</small></div>
        <div class="stat"><b id="st-est">-</b><small>con lai</small></div>
    </div>
    <button id="worker-toggle" class="btn-start" onclick="window.toggleWorker()">HYPER START</button>
    <button id="worker-test" class="btn-test" onclick="window.__hyperWorkerTest && window.__hyperWorkerTest()">TEST</button>
    <div id="worker-log" class="log"></div>`;

    document.body.appendChild(ui);

    let isRunning = false;
    let totalDone = 0;
    let startTime = null;
    let pendingCount = 0;
    let lockHeartbeat = null;
    let failureCount = 0;
    let dynamicBatchSize = BATCH_SIZE;
    let dynamicPollInterval = POLL_INTERVAL;

    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const jitter = () => 300 + Math.floor(Math.random() * 700);
    const timeout = ms => new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms));

    const log = (msg, ok = true) => {
        const panel = document.getElementById('worker-log');
        if (!panel) return;
        const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
        const row = document.createElement('div');
        row.style.color = ok ? '#00ff88' : '#ff6b6b';
        row.textContent = '[' + time + '] ' + msg;
        panel.insertBefore(row, panel.firstChild);
        while (panel.children.length > 30) panel.lastChild.remove();
    };

    const updateStats = pending => {
        const stDone = document.getElementById('st-done');
        const stPending = document.getElementById('st-pending');
        const stSpeed = document.getElementById('st-speed');
        const stEst = document.getElementById('st-est');
        if (!stDone || !stPending || !stSpeed || !stEst) return;

        pendingCount = pending;
        stDone.textContent = totalDone;
        stPending.textContent = pending;

        if (!startTime) return;

        const mins = (Date.now() - startTime) / 60000;
        const speed = mins > 0.01 ? Math.round(totalDone / mins) : 0;
        stSpeed.textContent = speed;

        if (speed > 0 && pending > 0) {
            const etaMins = pending / speed;
            stEst.textContent = etaMins < 1 ? Math.round(etaMins * 60) + 's' : etaMins.toFixed(1) + 'm';
            return;
        }

        stEst.textContent = '-';
    };

    const removeUi = () => {
        const panel = document.getElementById('shopee-worker-ui');
        if (panel) panel.remove();
        window.toggleWorker = undefined;
        window[CLOSE_FN] = undefined;
        window.__hyperWorkerTest = undefined;
        window.removeEventListener('beforeunload', releaseLock);
    };

    const isCaptchaPage = () => {
        const href = location.href || '';
        const bodyText = document.body?.innerText || '';
        return href.includes('/verify/captcha') ||
            bodyText.includes('Xac nhan de tiep tuc') ||
            bodyText.includes('Xác nhận để tiếp tục') ||
            bodyText.includes('Keo qua de hoan thien') ||
            bodyText.includes('Kéo qua để hoàn thiện');
    };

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
        } catch {
            // ignore storage issues
        }
    };

    const releaseLock = () => {
        try {
            const raw = localStorage.getItem(WORKER_LOCK_KEY);
            const active = raw ? JSON.parse(raw) : null;
            if (!active || active.tabId === TAB_ID) {
                localStorage.removeItem(WORKER_LOCK_KEY);
            }
        } catch {
            // ignore storage issues
        }
    };

    const stopWorker = (message, ok = false) => {
        isRunning = false;
        failureCount = 0;
        dynamicBatchSize = BATCH_SIZE;
        dynamicPollInterval = POLL_INTERVAL;
        if (lockHeartbeat) {
            clearInterval(lockHeartbeat);
            lockHeartbeat = null;
        }
        releaseLock();

        const btn = document.getElementById('worker-toggle');
        if (btn) {
            btn.textContent = 'HYPER START';
            btn.className = 'btn-start';
        }

        if (message) log(message, ok);
    };

    const closeWorker = () => {
        stopWorker('', false);
        releaseLock();
        removeUi();
        window.__hyperWorkerRunning = false;
    };

    const fetchWithTimeout = (url, options) => Promise.race([
        fetch(url, options),
        timeout(FETCH_TIMEOUT)
    ]);

    const parseFetchError = error => {
        const msg = String(error?.message || error);
        if (msg === 'TIMEOUT') {
            return 'Request timeout. Kiem tra mang VPS/proxy/DNS.';
        }
        if (msg.includes('Failed to fetch')) {
            return 'Failed to fetch. Thuong la do mang, DNS, extension chan request, hoac VPS khong ra duoc vuvumiu.uk.';
        }
        return msg;
    };

    const retry = async (label, fn, attempts = 3) => {
        let lastError = null;
        for (let i = 1; i <= attempts; i++) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                log(label + ' (' + i + '/' + attempts + '): ' + parseFetchError(error), false);
                if (i < attempts) await sleep(700 * i);
            }
        }
        throw lastError;
    };

    const tuneSpeed = successRatio => {
        if (successRatio >= 0.9) {
            dynamicBatchSize = Math.min(dynamicBatchSize + 1, 20);
            dynamicPollInterval = Math.max(dynamicPollInterval - 100, 1200);
            return;
        }
        if (successRatio < 0.5) {
            dynamicBatchSize = Math.max(dynamicBatchSize - 2, 8);
            dynamicPollInterval = Math.min(dynamicPollInterval + 500, 4000);
        }
    };

    const healthCheck = async () => {
        log('=== TEST BAT DAU ===', true);
        log('Host hien tai: ' + location.host, true);
        log('Online: ' + (navigator.onLine ? 'YES' : 'NO'), navigator.onLine);
        log('CSRFTOKEN: ' + (document.cookie.includes('csrftoken=') ? 'OK' : 'THIEU'), document.cookie.includes('csrftoken='));
        log('Captcha page: ' + (isCaptchaPage() ? 'YES' : 'NO'), !isCaptchaPage());

        try {
            const res = await fetchWithTimeout(API_BASE + '/worker_api.php?action=get_pending_batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ limit: 1 })
            });
            const text = await res.text();
            log('Queue API: HTTP ' + res.status + ' | ' + text.slice(0, 80), res.ok);
        } catch (error) {
            log('Queue API FAIL: ' + parseFetchError(error), false);
        }

        log('=== TEST XONG ===', true);
    };

    const fetchBatch = async () => {
        try {
            return await retry('Loi lay batch', async () => {
                const res = await fetchWithTimeout(API_BASE + '/worker_api.php?action=get_pending_batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ limit: dynamicBatchSize })
                });
                const json = await res.json();
                return json.tasks || [];
            });
        } catch (e) {
            log('ERR fetch: ' + parseFetchError(e), false);
            return [];
        }
    };

    const convertBatch = async urls => {
        if (isCaptchaPage()) throw new Error('CAPTCHA_REQUIRED');

        const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] || '';
        if (!csrf) throw new Error('NO_CSRF_TOKEN');

        const linkParams = urls.map(url => ({ originalLink: url, advancedLinkParams: {} }));
        const res = await fetchWithTimeout('/api/v3/gql?q=batchCustomLink', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'csrf-token': csrf,
                'X-Requested-With': 'XMLHttpRequest',
                'Origin': location.origin,
                'Referer': 'https://affiliate.shopee.co.id/offer/custom_link'
            },
            body: JSON.stringify({
                operationName: 'batchGetCustomLink',
                query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                variables: { linkParams, sourceCaller: 'CUSTOM_LINK_CALLER' }
            }),
            credentials: 'include'
        });

        const contentType = res.headers.get('content-type') || '';
        if (res.url.includes('/verify/captcha') || !contentType.includes('application/json')) {
            throw new Error('CAPTCHA_REQUIRED');
        }

        const data = await res.json();
        if (data?.errors?.length) {
            throw new Error(data.errors[0]?.message || 'GRAPHQL_ERROR');
        }
        return data;
    };

    const completeBatch = async results => {
        try {
            await retry('Loi tra ket qua', () => fetchWithTimeout(API_BASE + '/worker_api.php?action=complete_batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ results })
            }), 2);
        } catch (e) {
            log('ERR complete: ' + parseFetchError(e), false);
        }
    };

    const loop = async () => {
        while (isRunning) {
            try {
                if (isCaptchaPage()) {
                    stopWorker('Shopee dang yeu cau captcha. Giai captcha roi Start lai.', false);
                    break;
                }

                const tasks = await fetchBatch();
                updateStats(tasks.length);

                if (tasks.length > 0) {
                    const urls = tasks.map(task => task.original_link);
                    await sleep(jitter());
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
                    failureCount = 0;
                    tuneSpeed(tasks.length ? success / tasks.length : 1);
                    log('OK ' + success + '/' + tasks.length + ' | Total: ' + totalDone, true);
                    log('Toc do dong: ' + dynamicBatchSize + ' link | ' + dynamicPollInterval + 'ms', true);
                    updateStats(0);
                }
            } catch (e) {
                failureCount++;
                if (String(e.message || '').includes('CAPTCHA_REQUIRED')) {
                    stopWorker('Shopee da day sang verify/captcha. Dung mo nhieu tab va giai captcha truoc.', false);
                    break;
                }

                dynamicBatchSize = Math.max(dynamicBatchSize - 2, 8);
                dynamicPollInterval = Math.min(dynamicPollInterval + 600, 5000);
                log('ERR: ' + parseFetchError(e), false);
                if (!navigator.onLine) {
                    log('Trinh duyet dang offline.', false);
                }
                if (failureCount >= 3) {
                    log('Loi lap lai. Kha nang cao la VPS/browser khong ket noi duoc vuvumiu.uk hoac script cu dang chay song song.', false);
                }
                if (isRunning) await sleep(ERROR_BACKOFF);
            }

            if (isRunning) await sleep(dynamicPollInterval + jitter());
        }
    };

    window.toggleWorker = function () {
        const btn = document.getElementById('worker-toggle');
        if (!btn) return;

        if (!isRunning) {
            if (!claimLock()) {
                log('Da co worker khac dang chay trong trinh duyet nay. Chi nen mo 1 tab.', false);
                return;
            }

            isRunning = true;
            startTime = Date.now();
            totalDone = 0;
            failureCount = 0;
            dynamicBatchSize = BATCH_SIZE;
            dynamicPollInterval = POLL_INTERVAL;
            refreshLock();
            lockHeartbeat = setInterval(refreshLock, Math.floor(WORKER_LOCK_TTL / 2));
            btn.textContent = 'STOP';
            btn.className = 'btn-stop';
            log('ADAPTIVE MODE - ' + dynamicBatchSize + ' link/batch | ' + dynamicPollInterval + 'ms', true);
            loop();
        } else {
            stopWorker('Stopped. Da convert ' + totalDone + ' link.', true);
        }
    };

    window[CLOSE_FN] = closeWorker;
    window.__hyperWorkerTest = healthCheck;
    log('HYPER Worker v4.1 ready');
    log('Chi nen chay 1 tab worker tren affiliate.shopee.co.id');
    log('Neu bi verify/captcha, dung worker va giai captcha truoc');

    window.addEventListener('beforeunload', releaseLock);
})();
