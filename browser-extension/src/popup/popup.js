/**
 * VuVuMiu Shopee Affiliate - Popup Script
 */

document.addEventListener('DOMContentLoaded', async () => {
    // ============ ELEMENTS ============
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    const linkInput = document.getElementById('linkInput');
    const btnConvert = document.getElementById('btnConvert');
    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    const resultsBox = document.getElementById('resultsBox');
    const statTotal = document.getElementById('statTotal');
    const statSuccess = document.getElementById('statSuccess');
    const statFailed = document.getElementById('statFailed');

    // ============ STATE ============
    let session = {
        isLoggedIn: false,
        csrf: null,
        totalConverted: 0,
        successCount: 0,
        failedCount: 0
    };

    // Load saved stats
    loadStats();

    // ============ INIT ============
    await checkSession();

    // ============ EVENT LISTENERS ============
    btnConvert.addEventListener('click', handleConvert);
    document.getElementById('actionConvert').addEventListener('click', () => {
        document.querySelector('.input-group textarea').focus();
    });
    document.getElementById('actionScan').addEventListener('click', handleScanPage);
    document.getElementById('actionOpenAffiliate').addEventListener('click', openAffiliatePage);
    document.getElementById('actionOpenTool').addEventListener('click', openToolPage);

    // ============ SESSION CHECK ============
    async function checkSession() {
        setStatus('checking', 'Đang kiểm tra...');

        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab) {
                setStatus('offline', 'Không tìm thấy tab');
                return;
            }

            const result = await chrome.tabs.sendMessage(tab.id, { action: 'checkLogin' }).catch(() => null);

            if (result && result.isLoggedIn && result.csrf) {
                session.isLoggedIn = true;
                session.csrf = result.csrf;
                setStatus('online', 'Đã đăng nhập');
            } else {
                session.isLoggedIn = false;
                setStatus('offline', 'Chưa đăng nhập affiliate');
            }
        } catch (err) {
            session.isLoggedIn = false;
            setStatus('offline', 'Lỗi kết nối');
        }
    }

    function setStatus(type, text) {
        statusDot.className = 'status-dot ' + (type === 'online' ? 'online' : type === 'checking' ? 'checking' : 'offline');
        statusText.textContent = text;
    }

    // ============ CONVERT ============
    async function handleConvert() {
        const input = linkInput.value.trim();
        if (!input) {
            showToast('Vui lòng nhập link!', 'error');
            return;
        }

        const links = extractLinks(input);
        if (links.length === 0) {
            showToast('Không tìm thấy link Shopee hợp lệ!', 'error');
            return;
        }

        // Check session
        if (!session.isLoggedIn) {
            showToast('Vui lòng đăng nhập affiliate.shopee.co.id trước!', 'error');
            return;
        }

        btnConvert.disabled = true;
        btnConvert.textContent = '⏳ Đang xử lý...';
        progressBar.classList.add('show');
        progressFill.style.width = '0%';
        resultsBox.classList.add('hidden');
        resultsBox.innerHTML = '';

        try {
            const results = await convertLinks(links);
            displayResults(results);
            updateStats(results);
            showToast(`Hoàn thành: ${results.success}/${links.length} link!`, 'success');
        } catch (err) {
            showToast('Lỗi: ' + err.message, 'error');
        } finally {
            btnConvert.disabled = false;
            btnConvert.textContent = '⚡ Chuyển Ngay';
            setTimeout(() => {
                progressBar.classList.remove('show');
            }, 2000);
        }
    }

    async function convertLinks(links) {
        const results = [];
        const BATCH_SIZE = 10;

        for (let i = 0; i < links.length; i += BATCH_SIZE) {
            const batch = links.slice(i, i + BATCH_SIZE);
            const batchNum = Math.floor(i / BATCH_SIZE) + 1;
            const totalBatches = Math.ceil(links.length / BATCH_SIZE);
            
            progressFill.style.width = `${Math.round((i / links.length) * 100)}%`;
            progressText.textContent = `Đang xử lý batch ${batchNum}/${totalBatches}...`;

            try {
                const batchResults = await convertBatch(batch);
                results.push(...batchResults);
            } catch (err) {
                console.error('Batch error:', err);
                batch.forEach(link => {
                    results.push({ original: link, shortLink: null, error: err.message });
                });
            }

            // Small delay between batches
            if (i + BATCH_SIZE < links.length) {
                await sleep(1000);
            }
        }

        progressFill.style.width = '100%';
        progressText.textContent = 'Hoàn tất!';

        return {
            success: results.filter(r => r.shortLink).length,
            failed: results.filter(r => !r.shortLink).length,
            total: links.length,
            results
        };
    }

    async function convertBatch(links) {
        // Send to content script on affiliate page
        const [tab] = await chrome.tabs.query({ url: '*://affiliate.shopee.co.id/*' });
        
        if (!tab) {
            throw new Error('Không tìm thấy tab affiliate. Vui lòng mở affiliate.shopee.co.id');
        }

        const payload = {
            operationName: 'batchGetCustomLink',
            query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){
                batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){
                    shortLink longLink failCode
                }
            }`,
            variables: {
                linkParams: links.map(url => ({ originalLink: url, advancedLinkParams: {} })),
                sourceCaller: 'CUSTOM_LINK_CALLER'
            }
        };

        const result = await chrome.tabs.sendMessage(tab.id, {
            action: 'executeGraphQL',
            payload,
            csrf: session.csrf
        });

        if (result.error) {
            throw new Error(result.error);
        }

        const data = result.data || [];
        return links.map((original, idx) => {
            const item = data[idx] || {};
            return {
                original,
                shortLink: item.shortLink || null,
                longLink: item.longLink || null,
                error: item.failCode || null
            };
        });
    }

    function displayResults(results) {
        resultsBox.classList.remove('hidden');
        let html = '';

        const successResults = results.results.filter(r => r.shortLink);
        const failedResults = results.results.filter(r => !r.shortLink);

        successResults.forEach(r => {
            html += `<div class="result-line" style="cursor:pointer" onclick="navigator.clipboard.writeText('${r.shortLink}'); this.style.background='#c8e6c9'">${r.shortLink}</div>`;
        });

        failedResults.forEach(r => {
            html += `<div class="result-line error" title="${r.original}">${truncate(r.original, 40)} - ${r.error || 'Lỗi'}</div>`;
        });

        resultsBox.innerHTML = html;
    }

    // ============ SCAN PAGE ============
    async function handleScanPage() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab) {
                showToast('Không tìm thấy tab!', 'error');
                return;
            }

            const result = await chrome.tabs.sendMessage(tab.id, { action: 'convertAllLinks' }).catch(() => null);

            if (result && result.count > 0) {
                showToast(`Tìm thấy ${result.count} link!`, 'success');
            } else {
                showToast('Không tìm thấy link nào!', 'error');
            }
        } catch (err) {
            showToast('Lỗi: ' + err.message, 'error');
        }
    }

    // ============ HELPERS ============
    function extractLinks(text) {
        const patterns = [
            /https?:\/\/(?:www\.)?shopee\.vn\/[^\s"'<>)}\]]{10,}/gi,
            /https?:\/\/s\.shopee\.vn\/[^\s"'<>)}\]]{10,}/gi,
            /https?:\/\/shp\.ee\/[^\s"'<>)}\]]{5,}/gi,
            /https?:\/\/[a-z]{2}\.shp\.ee\/[^\s"'<>)}\]]{5,}/gi,
        ];
        const all = patterns.flatMap(r => (text.match(r) || []));
        const cleaned = all.map(l => l.replace(/[.,;:!?]+$/, ''));
        return [...new Set(cleaned)];
    }

    function openAffiliatePage() {
        chrome.tabs.create({ url: 'https://affiliate.shopee.co.id/offer/custom_link' });
    }

    function openToolPage() {
        chrome.tabs.create({ url: 'https://vuvumiu.uk/chuyen-link' });
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function truncate(str, len) {
        return str && str.length > len ? str.substring(0, len) + '...' : str;
    }

    // ============ STATS ============
    function loadStats() {
        const saved = localStorage.getItem('vuvumiu_stats');
        if (saved) {
            const s = JSON.parse(saved);
            session.totalConverted = s.total || 0;
            session.successCount = s.success || 0;
            session.failedCount = s.failed || 0;
            updateStatsDisplay();
        }
    }

    function saveStats() {
        localStorage.setItem('vuvumiu_stats', JSON.stringify({
            total: session.totalConverted,
            success: session.successCount,
            failed: session.failedCount
        }));
    }

    function updateStats(results) {
        session.totalConverted += results.total;
        session.successCount += results.success;
        session.failedCount += results.failed;
        updateStatsDisplay();
        saveStats();
    }

    function updateStatsDisplay() {
        statTotal.textContent = session.totalConverted;
        statSuccess.textContent = session.successCount;
        statFailed.textContent = session.failedCount;
    }

    // ============ TOAST ============
    function showToast(message, type = 'info') {
        // Create toast
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%) translateY(20px);
            background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#333'};
            color: white;
            padding: 10px 16px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 600;
            z-index: 99999;
            opacity: 0;
            transition: all 0.3s ease;
        `;
        toast.textContent = message;
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.transform = 'translateX(-50%) translateY(0)';
            toast.style.opacity = '1';
        });

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }
});
