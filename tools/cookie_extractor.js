/**
 * Cookie Extractor v2 - Hướng dẫn lấy HttpOnly Cookies
 * Chạy trên trang affiliate.shopee.co.id Console
 */
(async function () {
    const API_URL = 'https://vuvumiu.uk/shopee_api/save_cookies.php';

    // Check if on Shopee
    if (!window.location.hostname.includes('shopee')) {
        alert('⚠️ Vui lòng chạy trên trang affiliate.shopee.co.id!');
        return;
    }

    // Show instruction UI
    const ui = document.createElement('div');
    ui.innerHTML = `
        <div id="cookie-helper" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:linear-gradient(135deg,#1a1a2e,#16213e);padding:30px;border-radius:20px;color:white;font-family:sans-serif;z-index:999999;box-shadow:0 20px 60px rgba(0,0,0,0.5);width:500px;max-height:90vh;overflow-y:auto;">
            <button onclick="document.getElementById('cookie-helper').remove()" style="position:absolute;top:10px;right:15px;background:none;border:none;color:#888;font-size:20px;cursor:pointer;">×</button>
            <h2 style="margin:0 0 15px;font-size:20px;">🍪 Lấy Cookies (Bao gồm HttpOnly)</h2>
            
            <div style="background:rgba(255,193,7,0.2);padding:12px;border-radius:10px;margin-bottom:15px;">
                <b style="color:#ffc107;">⚠️ Lưu ý:</b> Cookies SPC_EC, SPC_SI là HttpOnly, không lấy được bằng JavaScript. Làm theo các bước dưới đây:
            </div>
            
            <div style="background:rgba(255,255,255,0.1);padding:15px;border-radius:10px;margin-bottom:15px;">
                <b>Bước 1:</b> Trong DevTools này, chuyển sang tab <b style="color:#4fc3f7;">Application</b><br>
                <b>Bước 2:</b> Bên trái, click <b style="color:#4fc3f7;">Cookies</b> → <b style="color:#4fc3f7;">https://affiliate.shopee.co.id</b><br>
                <b>Bước 3:</b> Tìm các cookies sau và copy giá trị:
                <ul style="margin:10px 0;padding-left:20px;line-height:2;">
                    <li><code style="background:#333;padding:2px 6px;border-radius:4px;">csrftoken</code> (BẮT BUỘC)</li>
                    <li><code style="background:#333;padding:2px 6px;border-radius:4px;">SPC_EC</code> (BẮT BUỘC)</li>
                    <li><code style="background:#333;padding:2px 6px;border-radius:4px;">SPC_F</code></li>
                    <li><code style="background:#333;padding:2px 6px;border-radius:4px;">SPC_SI</code></li>
                    <li><code style="background:#333;padding:2px 6px;border-radius:4px;">SPC_U</code></li>
                </ul>
            </div>
            
            <div style="margin-bottom:15px;">
                <label style="display:block;margin-bottom:5px;font-size:13px;">Paste cookies vào đây (format: name=value, mỗi dòng 1 cookie):</label>
                <textarea id="cookie-input" placeholder="csrftoken=abc123&#10;SPC_EC=xyz789&#10;SPC_F=..." style="width:100%;height:120px;padding:10px;border-radius:8px;border:none;font-family:monospace;font-size:12px;resize:vertical;"></textarea>
            </div>
            
            <button id="save-cookies-btn" style="width:100%;padding:15px;border:none;border-radius:12px;background:linear-gradient(135deg,#4CAF50,#45a049);color:white;font-size:15px;font-weight:bold;cursor:pointer;">
                💾 LƯU VÀO DATABASE
            </button>
            
            <div id="cookie-status" style="margin-top:15px;text-align:center;"></div>
        </div>
    `;
    document.body.appendChild(ui);

    // Get cookies that are accessible
    const accessibleCookies = {};
    document.cookie.split(';').forEach(c => {
        const [key, ...val] = c.trim().split('=');
        if (key) accessibleCookies[key] = val.join('=');
    });

    // Pre-fill textarea with accessible cookies
    let prefill = '';
    for (const [k, v] of Object.entries(accessibleCookies)) {
        prefill += `${k}=${v}\n`;
    }
    document.getElementById('cookie-input').value = prefill;

    // Save button handler
    document.getElementById('save-cookies-btn').onclick = async function () {
        const textarea = document.getElementById('cookie-input');
        const status = document.getElementById('cookie-status');
        const lines = textarea.value.trim().split('\n');

        const cookies = {};
        lines.forEach(line => {
            const [key, ...val] = line.trim().split('=');
            if (key && val.length > 0) {
                cookies[key.trim()] = val.join('=').trim();
            }
        });

        // Validate
        if (!cookies.csrftoken) {
            status.innerHTML = '<div style="color:#ff6b6b;">❌ Thiếu csrftoken!</div>';
            return;
        }

        this.textContent = '⏳ Đang lưu...';
        this.disabled = true;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save_aff_config',
                    cookies: cookies,
                    headers: {},
                    timestamp: Date.now()
                })
            });

            const result = await response.json();

            if (result.success) {
                status.innerHTML = `<div style="color:#00ff88;font-size:16px;">✅ ĐÃ LƯU ${result.cookies_count} COOKIES!</div>`;
                this.textContent = '✅ XONG!';
                this.style.background = '#4CAF50';
            } else {
                throw new Error(result.error || 'Unknown error');
            }
        } catch (error) {
            status.innerHTML = `<div style="color:#ff6b6b;">❌ LỖI: ${error.message}</div>`;
            this.textContent = '❌ THỬ LẠI';
            this.disabled = false;
        }
    };

    console.log('🍪 Làm theo hướng dẫn trong popup để lấy HttpOnly cookies!');
})();
