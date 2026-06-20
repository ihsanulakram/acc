/**
 * VuVuMiu Shopee Affiliate - Content Script
 * Chạy trên trang affiliate.shopee.co.id và shopee.co.id
 * Xử lý chuyển link với giao diện người dùng
 */

(function () {
    'use strict';

    // Prevent multiple instances
    if (window.__vuvumiuRunning) return;
    window.__vuvumiuRunning = true;

    // ============ CONFIG ============
    const CONFIG = {
        BATCH_SIZE: 10,
        API_TIMEOUT: 15000,
        POLL_DELAY: 1500,
        ANIMATION_DURATION: 300,
    };

    // ============ STATE ============
    let isPanelVisible = false;
    let isConverting = false;
    let currentResults = [];
    let foundLinks = [];

    // ============ CSRF & SESSION ============
    function getCSRF() {
        const m = document.cookie.match(/csrftoken=([^;]+)/);
        return m ? decodeURIComponent(m[1].trim()) : '';
    }

    function isLoggedIn() {
        const url = window.location.href;
        return url.includes('affiliate.shopee.co.id') && !url.includes('login');
    }

    // ============ LINK EXTRACTION ============
    function extractShopeeLinks(text) {
        const patterns = [
            /https?:\/\/(?:www\.)?shopee\.vn\/[^\s"'<>)}\]]{10,}/gi,
            /https?:\/\/s\.shopee\.vn\/[^\s"'<>)}\]]{10,}/gi,
            /https?:\/\/shp\.ee\/[^\s"'<>)}\]]{5,}/gi,
            /https?:\/\/[a-z]{2}\.shp\.ee\/[^\s"'<>)}\]]{5,}/gi,
            /https?:\/\/shopee\.vn\.link\/[^\s"'<>)}\]]{5,}/gi,
        ];
        const all = patterns.flatMap(r => (text.match(r) || []));
        const cleaned = all.map(l => l.replace(/[.,;:!?]+$/, ''));
        return [...new Set(cleaned)].slice(0, 100);
    }

    function extractLinksFromPage() {
        let text = '';
        
        // Get from selection
        const selection = window.getSelection();
        if (selection && selection.toString().trim()) {
            text += selection.toString() + '\n';
        }

        // Get from clipboard
        try {
            const clipboardText = navigator.clipboard.readText ? '' : '';
        } catch (e) {}

        // Get from page content
        text += document.body.innerText;

        return extractShopeeLinks(text);
    }

    // ============ API CALL ============
    async function callAffiliateAPI(links, csrf) {
        const payload = {
            operationName: 'batchGetCustomLink',
            query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){
                batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){
                    shortLink longLink failCode originalLink
                }
            }`,
            variables: {
                linkParams: links.map(url => ({ originalLink: url, advancedLinkParams: {} })),
                sourceCaller: 'CUSTOM_LINK_CALLER'
            }
        };

        // Make request from page context (uses page cookies)
        const resp = await fetch('https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'csrf-token': csrf,
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': 'https://affiliate.shopee.co.id/offer/custom_link',
                'Origin': 'https://affiliate.shopee.co.id',
            },
            body: JSON.stringify(payload),
            credentials: 'include'
        });

        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
        }

        const json = await resp.json();

        if (json.errors && json.errors.length > 0) {
            throw new Error(json.errors[0].message);
        }

        return json.data?.batchCustomLink || [];
    }

    // ============ CORE CONVERSION ============
    async function convertLinks(links) {
        if (!links || links.length === 0) {
            return { success: false, error: 'Không có link nào' };
        }

        const csrf = getCSRF();
        if (!csrf) {
            return { success: false, error: 'Không lấy được CSRF token. Vui lòng đăng nhập affiliate.shopee.co.id' };
        }

        const results = [];
        const batches = [];

        // Split into batches
        for (let i = 0; i < links.length; i += CONFIG.BATCH_SIZE) {
            batches.push(links.slice(i, i + CONFIG.BATCH_SIZE));
        }

        // Process batches
        for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
            const batch = batches[batchIndex];
            updateProgress(batchIndex + 1, batches.length, batch.length);

            try {
                const batchResults = await callAffiliateAPI(batch, csrf);
                
                batchResults.forEach((item, idx) => {
                    results.push({
                        original: batch[idx]?.originalLink || batch[idx] || '',
                        shortLink: item?.shortLink || null,
                        longLink: item?.longLink || null,
                        error: item?.failCode || (item?.shortLink ? null : 'NO_RESULT')
                    });
                });

                // Small delay between batches
                if (batchIndex < batches.length - 1) {
                    await sleep(CONFIG.POLL_DELAY);
                }
            } catch (err) {
                console.error('[VuVuMiu] Batch error:', err);
                batch.forEach(link => {
                    results.push({
                        original: link,
                        shortLink: null,
                        error: err.message
                    });
                });
            }
        }

        const successCount = results.filter(r => r.shortLink).length;
        return {
            success: successCount > 0,
            results,
            links: foundLinks,
            stats: {
                total: links.length,
                success: successCount,
                failed: links.length - successCount,
                batches: batches.length
            }
        };
    }

    // ============ UI CREATION ============
    function createFloatingPanel() {
        if (document.getElementById('vuvumiu-panel')) return;

        const panel = document.createElement('div');
        panel.id = 'vuvumiu-panel';
        panel.innerHTML = `
            <div class="vuvumiu-header">
                <div class="vuvumiu-title">
                    <span class="vuvumiu-logo">🛒</span>
                    <span>VuVuMiu Affiliate</span>
                </div>
                <div class="vuvumiu-controls">
                    <button class="vuvumiu-btn-icon" id="vuvumiu-minimize" title="Thu nhỏ">─</button>
                    <button class="vuvumiu-btn-icon" id="vuvumiu-close" title="Đóng">×</button>
                </div>
            </div>
            
            <div class="vuvumiu-tabs">
                <button class="vuvumiu-tab active" data-tab="convert">Chuyển Link</button>
                <button class="vuvumiu-tab" data-tab="scan">Quét Trang</button>
                <button class="vuvumiu-tab" data-tab="history">Lịch Sử</button>
            </div>
            
            <div class="vuvumiu-content">
                <!-- Convert Tab -->
                <div class="vuvumiu-tab-content active" data-content="convert">
                    <div class="vuvumiu-input-area">
                        <textarea id="vuvumiu-links" placeholder="Dán link Shopee vào đây, mỗi link một dòng...

Ví dụ:
https://shopee.co.id/product/123/456
https://shp.ee/abc123
https://s.shopee.co.id/xyz"></textarea>
                    </div>
                    
                    <div class="vuvumiu-actions">
                        <button class="vuvumiu-btn primary" id="vuvumiu-convert-btn">
                            <span class="btn-icon">⚡</span>
                            <span>Chuyển Ngay</span>
                        </button>
                        <button class="vuvumiu-btn secondary" id="vuvumiu-scan-btn">
                            <span class="btn-icon">🔍</span>
                            <span>Quét Trang</span>
                        </button>
                        <button class="vuvumiu-btn secondary" id="vuvumiu-paste-btn">
                            <span class="btn-icon">📋</span>
                            <span>Dán</span>
                        </button>
                    </div>
                    
                    <div class="vuvumiu-progress" id="vuvumiu-progress" style="display:none">
                        <div class="vuvumiu-progress-bar">
                            <div class="vuvumiu-progress-fill" id="vuvumiu-progress-fill"></div>
                        </div>
                        <div class="vuvumiu-progress-text" id="vuvumiu-progress-text">Đang xử lý...</div>
                    </div>
                    
                    <div class="vuvumiu-results" id="vuvumiu-results"></div>
                </div>
                
                <!-- Scan Tab -->
                <div class="vuvumiu-tab-content" data-content="scan">
                    <div class="vuvumiu-scan-info">
                        <div class="vuvumiu-stat">
                            <span class="stat-value" id="vuvumiu-link-count">0</span>
                            <span class="stat-label">Link tìm thấy</span>
                        </div>
                        <div class="vuvumiu-stat">
                            <span class="stat-value" id="vuvumiu-page-type">-</span>
                            <span class="stat-label">Loại trang</span>
                        </div>
                    </div>
                    
                    <div class="vuvumiu-scan-list" id="vuvumiu-scan-list">
                        <p class="vuvumiu-empty">Chưa quét trang nào</p>
                    </div>
                    
                    <button class="vuvumiu-btn primary" id="vuvumiu-scan-now-btn" style="margin-top:12px">
                        <span class="btn-icon">🔄</span>
                        <span>Quét Ngay</span>
                    </button>
                    <button class="vuvumiu-btn success" id="vuvumiu-convert-found-btn" style="margin-top:8px;display:none">
                        <span class="btn-icon">⚡</span>
                        <span>Chuyển tất cả</span>
                    </button>
                </div>
                
                <!-- History Tab -->
                <div class="vuvumiu-tab-content" data-content="history">
                    <div class="vuvumiu-history-stats">
                        <div class="vuvumiu-stat">
                            <span class="stat-value" id="vuvumiu-total-converted">0</span>
                            <span class="stat-label">Tổng đã chuyển</span>
                        </div>
                    </div>
                    <div class="vuvumiu-history-list" id="vuvumiu-history-list">
                        <p class="vuvumiu-empty">Chưa có lịch sử</p>
                    </div>
                    <button class="vuvumiu-btn secondary" id="vuvumiu-clear-history-btn" style="margin-top:12px">
                        Xóa lịch sử
                    </button>
                </div>
            </div>
            
            <div class="vuvumiu-footer">
                <span class="vuvumiu-status" id="vuvumiu-status">
                    <span class="status-dot online"></span>
                    <span>Sẵn sàng</span>
                </span>
                <button class="vuvumiu-btn-small" id="vuvumiu-open-affiliate">Mở Affiliate</button>
            </div>
        `;

        document.body.appendChild(panel);
        attachPanelEvents(panel);
        animatePanelIn(panel);
    }

    function attachPanelEvents(panel) {
        // Close button
        panel.querySelector('#vuvumiu-close')?.addEventListener('click', () => {
            animatePanelOut(panel);
        });

        // Minimize button
        panel.querySelector('#vuvumiu-minimize')?.addEventListener('click', () => {
            panel.classList.toggle('minimized');
        });

        // Tab switching
        panel.querySelectorAll('.vuvumiu-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                panel.querySelectorAll('.vuvumiu-tab').forEach(t => t.classList.remove('active'));
                panel.querySelectorAll('.vuvumiu-tab-content').forEach(c => c.classList.remove('active'));
                tab.classList.add('active');
                panel.querySelector(`[data-content="${tabName}"]`)?.classList.add('active');
            });
        });

        // Convert button
        panel.querySelector('#vuvumiu-convert-btn')?.addEventListener('click', handleConvert);

        // Scan page button
        panel.querySelector('#vuvumiu-scan-btn')?.addEventListener('click', handleScanPage);

        // Paste button
        panel.querySelector('#vuvumiu-paste-btn')?.addEventListener('click', handlePaste);

        // Scan now button
        panel.querySelector('#vuvumiu-scan-now-btn')?.addEventListener('click', handleScanNow);

        // Convert found button
        panel.querySelector('#vuvumiu-convert-found-btn')?.addEventListener('click', handleConvertFound);

        // Clear history
        panel.querySelector('#vuvumiu-clear-history-btn')?.addEventListener('click', handleClearHistory);

        // Open affiliate
        panel.querySelector('#vuvumiu-open-affiliate')?.addEventListener('click', () => {
            window.open('https://affiliate.shopee.co.id/offer/custom_link', '_blank');
        });

        // Drag functionality
        makeDraggable(panel);
    }

    function makeDraggable(element) {
        const header = element.querySelector('.vuvumiu-header');
        let isDragging = false;
        let startX, startY, initialX, initialY;

        header.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON') return;
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            const rect = element.getBoundingClientRect();
            initialX = rect.left;
            initialY = rect.top;
            element.style.transition = 'none';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            element.style.left = `${initialX + dx}px`;
            element.style.top = `${initialY + dy}px`;
            element.style.right = 'auto';
            element.style.bottom = 'auto';
        });

        document.addEventListener('mouseup', () => {
            isDragging = false;
            element.style.transition = '';
        });
    }

    // ============ EVENT HANDLERS ============
    async function handleConvert() {
        const panel = document.getElementById('vuvumiu-panel');
        const textarea = panel.querySelector('#vuvumiu-links');
        const btn = panel.querySelector('#vuvumiu-convert-btn');
        const linksText = textarea.value.trim();

        if (!linksText) {
            showToast('Vui lòng nhập link!', 'error');
            return;
        }

        const links = extractShopeeLinks(linksText);
        if (links.length === 0) {
            showToast('Không tìm thấy link Shopee hợp lệ!', 'error');
            return;
        }

        foundLinks = links;
        btn.disabled = true;
        btn.innerHTML = '<span class="btn-icon">⏳</span><span>Đang xử lý...</span>';
        
        const progress = panel.querySelector('#vuvumiu-progress');
        const progressFill = panel.querySelector('#vuvumiu-progress-fill');
        const progressText = panel.querySelector('#vuvumiu-progress-text');
        
        progress.style.display = 'block';
        progressFill.style.width = '0%';
        progressText.textContent = `Bắt đầu chuyển ${links.length} link...`;

        try {
            const result = await convertLinks(links);
            displayResults(result);
            
            if (result.success) {
                showToast(`✅ Chuyển thành công ${result.stats.success}/${result.stats.total} link!`, 'success');
                saveToHistory(result.results);
            } else {
                showToast(result.error || 'Chuyển thất bại!', 'error');
            }
        } catch (err) {
            showToast('Lỗi: ' + err.message, 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<span class="btn-icon">⚡</span><span>Chuyển Ngay</span>';
            progress.style.display = 'none';
        }
    }

    async function handleScanPage() {
        const links = extractLinksFromPage();
        
        if (links.length === 0) {
            showToast('Không tìm thấy link Shopee nào trên trang!', 'error');
            return;
        }

        // Switch to scan tab
        const panel = document.getElementById('vuvumiu-panel');
        panel.querySelectorAll('.vuvumiu-tab').forEach(t => t.classList.remove('active'));
        panel.querySelector('[data-content="scan"]')?.classList.add('active');
        panel.querySelector('[data-tab="scan"]')?.classList.add('active');

        foundLinks = links;
        displayScanResults(links);
        showToast(`Tìm thấy ${links.length} link!`, 'success');
    }

    async function handleScanNow() {
        const links = extractLinksFromPage();
        if (links.length === 0) {
            showToast('Không tìm thấy link nào!', 'error');
            return;
        }
        foundLinks = links;
        displayScanResults(links);
    }

    async function handleConvertFound() {
        if (!foundLinks || foundLinks.length === 0) {
            showToast('Không có link nào để chuyển!', 'error');
            return;
        }

        // Switch to convert tab and set links
        const panel = document.getElementById('vuvumiu-panel');
        panel.querySelectorAll('.vuvumiu-tab').forEach(t => t.classList.remove('active'));
        panel.querySelector('[data-content="convert"]')?.classList.add('active');
        panel.querySelector('[data-tab="convert"]')?.classList.add('active');

        panel.querySelector('#vuvumiu-links').value = foundLinks.join('\n');
        handleConvert();
    }

    async function handlePaste() {
        try {
            const text = await navigator.clipboard.readText();
            const panel = document.getElementById('vuvumiu-panel');
            const textarea = panel.querySelector('#vuvumiu-links');
            textarea.value = text;
            showToast('Đã dán!', 'success');
        } catch (err) {
            showToast('Không thể đọc clipboard!', 'error');
        }
    }

    async function handleClearHistory() {
        localStorage.removeItem('vuvumiu_history');
        localStorage.removeItem('vuvumiu_total');
        const panel = document.getElementById('vuvumiu-panel');
        panel.querySelector('#vuvumiu-history-list').innerHTML = '<p class="vuvumiu-empty">Chưa có lịch sử</p>';
        panel.querySelector('#vuvumiu-total-converted').textContent = '0';
        showToast('Đã xóa lịch sử!', 'success');
    }

    // ============ UI HELPERS ============
    function displayResults(result) {
        const panel = document.getElementById('vuvumiu-panel');
        const resultsDiv = panel.querySelector('#vuvumiu-results');

        if (!result.results || result.results.length === 0) {
            resultsDiv.innerHTML = '<div class="vuvumiu-empty">Không có kết quả</div>';
            return;
        }

        let html = `<div class="vuvumiu-results-header">
            <span>${result.stats.success} thành công / ${result.stats.total} tổng</span>
            <button class="vuvumiu-btn-small" onclick="navigator.clipboard.writeText(document.getElementById('vuvumiu-results-text').textContent)">📋 Copy tất cả</button>
        </div>`;

        const successLinks = result.results.filter(r => r.shortLink);
        const failedLinks = result.results.filter(r => !r.shortLink);

        html += '<div class="vuvumiu-results-list" id="vuvumiu-results-text">';
        successLinks.forEach(r => {
            html += `
                <div class="vuvumiu-result-item success">
                    <div class="result-short" title="${r.shortLink}">
                        <a href="${r.shortLink}" target="_blank" class="result-link">${r.shortLink}</a>
                    </div>
                    <button class="vuvumiu-copy-btn" data-link="${r.shortLink}">📋</button>
                </div>`;
        });
        failedLinks.forEach(r => {
            html += `
                <div class="vuvumiu-result-item error">
                    <div class="result-original" title="${r.original}">${truncate(r.original, 50)}</div>
                    <div class="result-error">${r.error || 'Lỗi'}</div>
                </div>`;
        });
        html += '</div>';

        resultsDiv.innerHTML = html;

        // Attach copy events
        resultsDiv.querySelectorAll('.vuvumiu-copy-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                navigator.clipboard.writeText(btn.dataset.link);
                showToast('Đã copy!', 'success');
            });
        });
    }

    function displayScanResults(links) {
        const panel = document.getElementById('vuvumiu-panel');
        const countEl = panel.querySelector('#vuvumiu-link-count');
        const pageTypeEl = panel.querySelector('#vuvumiu-page-type');
        const listEl = panel.querySelector('#vuvumiu-scan-list');
        const convertBtn = panel.querySelector('#vuvumiu-convert-found-btn');

        countEl.textContent = links.length;
        pageTypeEl.textContent = getPageType();

        if (links.length === 0) {
            listEl.innerHTML = '<p class="vuvumiu-empty">Không tìm thấy link nào</p>';
            convertBtn.style.display = 'none';
            return;
        }

        convertBtn.style.display = 'block';

        let html = '';
        links.slice(0, 50).forEach((link, idx) => {
            html += `
                <div class="vuvumiu-scan-item">
                    <span class="scan-index">${idx + 1}</span>
                    <span class="scan-link" title="${link}">${truncate(link, 60)}</span>
                    <button class="vuvumiu-btn-xsmall" data-link="${link}" onclick="
                        navigator.clipboard.writeText('${link}');
                        this.textContent = '✓';
                        setTimeout(() => this.textContent = '📋', 1000);
                    ">📋</button>
                </div>`;
        });
        if (links.length > 50) {
            html += `<p class="vuvumiu-scan-more">... và ${links.length - 50} link khác</p>`;
        }

        listEl.innerHTML = html;
    }

    function getPageType() {
        const url = window.location.href;
        if (url.includes('shopee.co.id/product')) return 'Sản phẩm';
        if (url.includes('shopee.co.id/flash-sale')) return 'Flash Sale';
        if (url.includes('shopee.co.id/search')) return 'Tìm kiếm';
        if (url.includes('shopee.co.id/deal')) return 'Deal';
        if (url.includes('affiliate')) return 'Affiliate';
        if (url.includes('shopee.co.id')) return 'Shopee';
        return 'Khác';
    }

    function updateProgress(current, total, batchSize) {
        const panel = document.getElementById('vuvumiu-panel');
        const progressFill = panel.querySelector('#vuvumiu-progress-fill');
        const progressText = panel.querySelector('#vuvumiu-progress-text');

        const pct = Math.round((current / total) * 100);
        progressFill.style.width = `${pct}%`;
        progressText.textContent = `Đang xử lý batch ${current}/${total} (${batchSize} links/batch)`;
    }

    function saveToHistory(results) {
        const history = JSON.parse(localStorage.getItem('vuvumiu_history') || '[]');
        const total = parseInt(localStorage.getItem('vuvumiu_total') || '0');
        
        const newHistory = results.filter(r => r.shortLink).map(r => ({
            original: r.original,
            shortLink: r.shortLink,
            time: Date.now()
        }));

        history.unshift(...newHistory);
        const trimmed = history.slice(0, 100); // Keep last 100

        localStorage.setItem('vuvumiu_history', JSON.stringify(trimmed));
        localStorage.setItem('vuvumiu_total', String(total + newHistory.length));

        // Update history tab
        updateHistoryDisplay(trimmed, total + newHistory.length);
    }

    function updateHistoryDisplay(history, total) {
        const panel = document.getElementById('vuvumiu-panel');
        if (!panel) return;

        const totalEl = panel.querySelector('#vuvumiu-total-converted');
        const listEl = panel.querySelector('#vuvumiu-history-list');

        if (totalEl) totalEl.textContent = total;

        if (!history || history.length === 0) {
            if (listEl) listEl.innerHTML = '<p class="vuvumiu-empty">Chưa có lịch sử</p>';
            return;
        }

        let html = '';
        history.slice(0, 20).forEach(item => {
            const time = new Date(item.time).toLocaleString('vi-VN');
            html += `
                <div class="vuvumiu-history-item">
                    <div class="history-short" title="${item.shortLink}">${truncate(item.shortLink, 40)}</div>
                    <div class="history-time">${time}</div>
                </div>`;
        });

        if (listEl) listEl.innerHTML = html;
    }

    // ============ TOAST ============
    function showToast(message, type = 'info') {
        const existing = document.querySelector('.vuvumiu-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `vuvumiu-toast ${type}`;
        toast.innerHTML = `<span>${message}</span>`;
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ============ ANIMATIONS ============
    function animatePanelIn(panel) {
        panel.style.transform = 'scale(0.8) translateY(20px)';
        panel.style.opacity = '0';
        panel.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
        
        requestAnimationFrame(() => {
            panel.style.transform = 'scale(1) translateY(0)';
            panel.style.opacity = '1';
        });
    }

    function animatePanelOut(panel) {
        panel.style.transform = 'scale(0.8) translateY(20px)';
        panel.style.opacity = '0';
        setTimeout(() => panel.remove(), 300);
        isPanelVisible = false;
    }

    // ============ MESSAGE LISTENER ============
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        switch (message.action) {
            case 'togglePanel':
                togglePanel();
                sendResponse({ success: true });
                break;

            case 'convertAllLinks':
                const links = extractLinksFromPage();
                if (links.length > 0) {
                    createFloatingPanel();
                    const panel = document.getElementById('vuvumiu-panel');
                    if (panel) {
                        panel.querySelector('#vuvumiu-links').value = links.join('\n');
                    }
                    handleConvert();
                } else {
                    showToast('Không tìm thấy link nào!', 'error');
                }
                sendResponse({ success: true, count: links.length });
                break;

            case 'convertSelectionLinks':
                const selection = window.getSelection()?.toString() || '';
                const selLinks = extractShopeeLinks(selection);
                if (selLinks.length > 0) {
                    createFloatingPanel();
                    const panel = document.getElementById('vuvumiu-panel');
                    if (panel) {
                        panel.querySelector('#vuvumiu-links').value = selLinks.join('\n');
                    }
                    handleConvert();
                } else {
                    showToast('Không tìm thấy link nào trong vùng chọn!', 'error');
                }
                sendResponse({ success: true, count: selLinks.length });
                break;

            case 'checkLogin':
                sendResponse({
                    isLoggedIn: isLoggedIn(),
                    csrf: getCSRF(),
                    url: window.location.href
                });
                break;

            case 'getCSRF':
                sendResponse({ csrf: getCSRF() });
                break;

            case 'executeGraphQL':
                callAffiliateAPI(message.payload.variables.linkParams.map(p => p.originalLink), message.csrf)
                    .then(data => sendResponse({ data }))
                    .catch(err => sendResponse({ error: err.message }));
                return true; // async response

            default:
                sendResponse({ error: 'Unknown action' });
        }
        return true;
    });

    // ============ KEYBOARD SHORTCUT ============
    document.addEventListener('keydown', (e) => {
        // Alt+Shift+L - Quick convert
        if (e.altKey && e.shiftKey && e.key === 'L') {
            e.preventDefault();
            const links = extractLinksFromPage();
            if (links.length > 0) {
                createFloatingPanel();
                const panel = document.getElementById('vuvumiu-panel');
                if (panel) {
                    panel.querySelector('#vuvumiu-links').value = links.join('\n');
                }
                handleConvert();
            }
        }
    });

    // ============ UTILITIES ============
    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function truncate(str, maxLen) {
        if (!str) return '';
        return str.length > maxLen ? str.substring(0, maxLen) + '...' : str;
    }

    // ============ INIT ============
    function init() {
        // Create floating panel button
        createFloatingPanel();
        
        // Load history
        const history = JSON.parse(localStorage.getItem('vuvumiu_history') || '[]');
        const total = parseInt(localStorage.getItem('vuvumiu_total') || '0');
        updateHistoryDisplay(history, total);

        // Check session status
        if (!isLoggedIn()) {
            const panel = document.getElementById('vuvumiu-panel');
            const status = panel.querySelector('#vuvumiu-status');
            if (status) {
                status.innerHTML = '<span class="status-dot offline"></span><span>Chưa đăng nhập</span>';
            }
        }

        console.log('[VuVuMiu] Content script initialized');
    }

    function togglePanel() {
        const existing = document.getElementById('vuvumiu-panel');
        if (existing) {
            animatePanelOut(existing);
        } else {
            createFloatingPanel();
        }
    }

    // Auto-initialize on load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
