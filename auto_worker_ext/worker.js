(async function() {
    if (window.isHyperWorkerRunning) {
        return;
    }
    window.isHyperWorkerRunning = true;

    const API_BASE = 'https://vuvumiu.uk/shopee_api';
    const POLL_INTERVAL = 50;
    let isRunning = false;
    let totalDone = 0;

    let panel = document.getElementById('shopee-worker-panel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'shopee-worker-panel';
        panel.innerHTML = `
        <div style='position:fixed;bottom:20px;right:20px;width:320px;background:#1a1a2e;color:#fff;font-family:monospace;font-size:12px;z-index:999999;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.5);overflow:hidden;border:1px solid #333;display:flex;flex-direction:column;'>
            <div style='padding:12px 16px;background:linear-gradient(90deg,#ff4b2b,#ff416c);font-weight:bold;font-size:14px;display:flex;justify-content:space-between;align-items:center;'>
                <span style='letter-spacing:1px;'>⚡ HYPER WORKER vEXT</span>
                <div style='display:flex;gap:8px;'>
                    <button id='worker-toggle' style='background:#fff;color:#ff4b2b;border:none;padding:4px 8px;border-radius:4px;font-weight:bold;cursor:pointer;font-size:10px;transition:0.2s;'>▶ START</button>
                </div>
            </div>
            <div style='padding:12px 16px;background:#16213e;border-bottom:1px solid #2a2a4a;display:grid;grid-template-columns:1fr 1fr;gap:8px;'>
                <div style='display:flex;flex-direction:column;'>
                    <span style='color:#8892b0;font-size:10px;'>TRẠNG THÁI</span>
                    <span id='worker-status' style='color:#4caf50;font-weight:bold;font-size:13px;'>Sẵn sàng</span>
                </div>
                <div style='display:flex;flex-direction:column;text-align:right;'>
                    <span style='color:#8892b0;font-size:10px;'>ĐÃ CHẤT LÊN</span>
                    <span style='color:#fff;font-weight:bold;font-size:13px;'><span id='worker-count' style='color:#00e5ff;'>0</span> link</span>
                </div>
            </div>
            <div id='worker-log' style='height:180px;overflow-y:auto;padding:12px 16px;background:#1a1a2e;line-height:1.6;font-family:Consolas,monospace;'></div>
        </div>`;
        document.body.appendChild(panel);
    }

    const statusEl = document.getElementById('worker-status');
    const countEl = document.getElementById('worker-count');
    const logEl = document.getElementById('worker-log');
    const toggleBtn = document.getElementById('worker-toggle');

    function log(msg, type = 'info') {
        const colors = { info: '#a6accd', success: '#4caf50', error: '#f44336', warn: '#ff9800', highlight: '#00e5ff', task: '#c792ea' };
        const color = colors[type] || colors.info;
        const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
        const div = document.createElement('div');
        div.style.marginBottom = '4px';
        div.innerHTML = `<span style='color:#4b526d'>[${time}]</span> <span style='color:${color}'>${msg}</span>`;
        logEl.appendChild(div);
        logEl.scrollTop = logEl.scrollHeight;
    }

    async function postResult(taskId, results) {
        try {
            const res = await fetch(API_BASE + '/result', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task_id: taskId, results })
            });
            if (!res.ok) throw new Error('Server tu choi');
            log(`Đã trả kết quả Task #${taskId}`, 'success');
        } catch (e) {
            log(`Lỗi trả kết quả: ${e.message}`, 'error');
        }
    }

    async function processTask(task) {
        log(`Đang xử lý Task #${task.id} (${task.links.length} link)`, 'task');
        try {
            const csrfMatch = document.cookie.match(/csrftoken=([^;]+)/);
            if (!csrfMatch) throw new Error('Không tìm thấy CSRF Token - Vui lòng đăng nhập lại Shopee');
            const csrf = csrfMatch[1];

            const reqBody = {
                operationName: 'batchGetCustomLink',
                query: 'query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){shortLink longLink failCode}}',
                variables: {
                    linkParams: task.links.map(u => ({ originalLink: u, advancedLinkParams: {} })),
                    sourceCaller: 'CUSTOM_LINK_CALLER'
                }
            };

            const res = await fetch('https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'csrf-token': csrf },
                body: JSON.stringify(reqBody),
                credentials: 'include'
            });

            if (!res.ok) throw new Error('API Shopee lỗi HTTP ' + res.status);
            const json = await res.json();
            if (json.errors) throw new Error('API Shopee báo lỗi: ' + json.errors[0].message);

            const linkResults = json.data?.batchCustomLink || [];
            let successCount = 0;
            linkResults.forEach(r => { if (r.shortLink) successCount++; });
            totalDone += successCount;
            countEl.textContent = totalDone;
            
            log(`Thành công: ${successCount}/${task.links.length}`, 'highlight');
            try { await postResult(task.id, linkResults); } catch (e) {}

        } catch (e) {
            log(`Task #${task.id} thất bại: ${e.message}`, 'error');
        }
    }

    async function loop() {
        if (!isRunning) return;
        try {
            statusEl.textContent = 'Đang tìm task...';
            statusEl.style.color = '#00e5ff';
            const res = await fetch(API_BASE + '/queue');
            if (res.ok) {
                const data = await res.json();
                if (data.pending && data.pending.length > 0) {
                    statusEl.textContent = 'Đang xử lý';
                    statusEl.style.color = '#ff9800';
                    for (let task of data.pending) {
                        if (!isRunning) break;
                        await processTask(task);
                    }
                    statusEl.textContent = 'Hoàn thành';
                    statusEl.style.color = '#4caf50';
                } else {
                    statusEl.textContent = 'Đang sẵn sàng';
                    statusEl.style.color = '#a6accd';
                }
            } else {
                statusEl.textContent = 'Lỗi mạng';
                statusEl.style.color = '#f44336';
            }
        } catch (e) {
            statusEl.textContent = 'Mất kết nối';
            statusEl.style.color = '#f44336';
        }
        
        if (isRunning) {
            setTimeout(loop, POLL_INTERVAL);
        }
    }

    toggleBtn.addEventListener('click', () => {
        if (isRunning) {
            isRunning = false;
            toggleBtn.textContent = '▶ START';
            toggleBtn.style.color = '#ff4b2b';
            log('Đã dừng Worker.', 'warn');
            statusEl.textContent = 'Đã tắt';
            statusEl.style.color = '#f44336';
        } else {
            isRunning = true;
            toggleBtn.textContent = '⏸ STOP';
            toggleBtn.style.color = '#4caf50';
            log('Đã khởi động chế độ Tự Động!', 'success');
            statusEl.textContent = 'Đang chạy';
            statusEl.style.color = '#00e5ff';
            loop();
        }
    });

    log('Cài đặt Extension thành công!', 'success');
    log('Bấm ▶ START để thu hoạch!', 'highlight');
})();
