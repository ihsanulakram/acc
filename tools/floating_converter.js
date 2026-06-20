/**
 * Shopee Floating Converter - DEBUG & ROBUST VERSION
 * Date: 2026-01-08
 */

(function () {
    console.log("🔥 Đang khởi động Shopee Converter...");

    // 1. Kiểm tra đã chạy chưa
    if (document.getElementById('shopee-converter-root')) {
        alert('⚠️ Công cụ đang mở rồi! Hãy tìm nó ở góc dưới bên phải màn hình.');
        return;
    }

    // 2. Thông báo khởi chạy thành công (để user biết nút đã hoạt động)
    const toast = document.createElement('div');
    toast.textContent = '🚀 Đang tải Shopee Converter...';
    toast.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#222;color:white;padding:10px 20px;border-radius:30px;z-index:99999999;font-family:sans-serif;font-weight:bold;box-shadow:0 5px 15px rgba(0,0,0,0.3);';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);

    // 3. CSS Styles
    const css = `
        #shopee-converter-box {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 380px;
            background: #fff;
            border-radius: 16px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.3);
            z-index: 2147483647; /* MAX Z-INDEX */
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            overflow: hidden;
            border: 1px solid rgba(0,0,0,0.1);
            animation: slideUp 0.3s ease-out;
        }
        @keyframes slideUp {
            from { transform: translateY(100px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
        .sc-header {
            background: linear-gradient(135deg, #ee4d2d 0%, #ff7337 100%);
            padding: 16px 20px;
            color: white;
            font-weight: 700;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 16px;
        }
        .sc-close { 
            cursor: pointer; 
            background: rgba(255,255,255,0.2); 
            width: 24px; 
            height: 24px; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            border-radius: 50%; 
            font-size: 14px;
        }
        .sc-close:hover { background: rgba(255,255,255,0.4); }
        .sc-body { padding: 20px; }
        .sc-textarea {
            width: 100%;
            height: 120px;
            padding: 12px;
            border: 2px solid #eee;
            border-radius: 12px;
            margin-bottom: 15px;
            font-size: 14px;
            box-sizing: border-box;
            resize: none;
            outline: none;
            transition: border-color 0.2s;
        }
        .sc-textarea:focus { border-color: #ee4d2d; }
        .sc-btn {
            width: 100%;
            padding: 14px;
            background: #ee4d2d;
            color: white;
            border: none;
            border-radius: 12px;
            font-weight: 700;
            font-size: 15px;
            cursor: pointer;
            box-shadow: 0 4px 15px rgba(238, 77, 45, 0.3);
            transition: transform 0.1s, box-shadow 0.1s;
        }
        .sc-btn:active { transform: scale(0.98); box-shadow: none; }
        .sc-btn:disabled { background: #ccc; cursor: not-allowed; box-shadow: none; }
        .sc-footer {
            margin-top: 15px;
            text-align: center;
            font-size: 12px;
            color: #999;
        }
        .result-item {
            background: #f8f9fa;
            border-left: 4px solid #00bfa5;
            padding: 10px;
            margin-bottom: 8px;
            border-radius: 4px;
            font-size: 13px;
        }
        .result-link { color: #00bfa5; font-weight: bold; word-break: break-all; }
        .error-item { border-left-color: #ff3b30; color: #ff3b30; }
    `;

    // 4. Inject UI
    const container = document.createElement('div');
    container.id = 'shopee-converter-root';
    document.body.appendChild(container);

    // Use Shadow DOM to isolate styles
    const shadow = container.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = css;
    shadow.appendChild(style);

    const wrapper = document.createElement('div');
    wrapper.id = 'shopee-converter-box';
    wrapper.innerHTML = `
        <div class="sc-header">
            <span>🔥 Shopee Boost Convert</span>
            <div id="sc-close-btn" class="sc-close">✕</div>
        </div>
        <div class="sc-body">
            <textarea id="sc-input" class="sc-textarea" placeholder="Dán link sản phẩm Shopee vào đây..."></textarea>
            <button id="sc-btn" class="sc-btn">CHUYỂN ĐỔI NGAY</button>
            <div id="sc-result-area" style="margin-top:15px; max-height:200px; overflow-y:auto;"></div>
            <div class="sc-footer">Powered by VuVuMiu Tools</div>
        </div>
    `;
    shadow.appendChild(wrapper);

    // 5. Logic
    const closeBtn = shadow.getElementById('sc-close-btn');
    const btn = shadow.getElementById('sc-btn');
    const input = shadow.getElementById('sc-input');
    const resultArea = shadow.getElementById('sc-result-area');

    closeBtn.onclick = () => container.remove();

    async function convertLinks(urls) {
        // Construct GraphQL payload
        const linkParams = urls.map(url => ({
            originalLink: url,
            advancedLinkParams: {}
        }));

        const payload = {
            operationName: 'batchGetCustomLink',
            query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){
                batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){
                    shortLink
                    longLink
                    failCode
                }
            }`,
            variables: {
                linkParams: linkParams,
                sourceCaller: 'CUSTOM_LINK_CALLER'
            }
        };

        // Added ?q=batchCustomLink to match browser behavior exactly
        const res = await fetch('https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // Important: Let browser handle cookies automatically
            },
            body: JSON.stringify(payload)
        });

        return await res.json();
    }

    btn.onclick = async () => {
        const text = input.value;
        const urls = text.match(/https?:\/\/[^\s"']+/g) || [];

        if (urls.length === 0) {
            alert('Vui lòng nhập ít nhất 1 link!');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'ĐANG XỬ LÝ...';
        resultArea.innerHTML = '';

        let successLinks = [];
        let html = '';

        // Process in chunks of 5 to avoid "businessCode: 282800005"
        const chunkSize = 5;

        try {
            for (let i = 0; i < urls.length; i += chunkSize) {
                const chunk = urls.slice(i, i + chunkSize);
                btn.textContent = `Đang xử lý ${i + 1}/${urls.length}...`;

                try {
                    const data = await convertLinks(chunk);

                    if (data.errors) {
                        html += `<div class="result-item error-item">Lỗi nhóm ${i + 1}: ${data.errors[0].message}</div>`;
                        continue;
                    }

                    const results = data.data.batchCustomLink || [];
                    results.forEach((item, idx) => {
                        if (item.shortLink) {
                            html += `<div class="result-item">
                                <div class="result-link">✅ ${item.shortLink}</div>
                            </div>`;
                            successLinks.push(item.shortLink);
                        } else {
                            html += `<div class="result-item error-item">❌ Lỗi (${item.failCode || 'Unknown'}): ${chunk[idx]}</div>`;
                        }
                    });

                    // Update UI immediately after each chunk
                    resultArea.innerHTML = html;

                    // Small delay to be nice to the API
                    await new Promise(r => setTimeout(r, 500));

                } catch (err) {
                    html += `<div class="result-item error-item">Lỗi mạng nhóm ${i + 1}: ${err.message}</div>`;
                }
            }

            if (successLinks.length > 0) {
                btn.textContent = `THÀNH CÔNG ${successLinks.length}/${urls.length}`;
                if (successLinks.length === 1) {
                    navigator.clipboard.writeText(successLinks[0]);
                    alert('Đã copy link ngắn!');
                }
            } else {
                btn.textContent = 'HOÀN TẤT (CÓ LỖI)';
            }

        } catch (e) {
            resultArea.innerHTML += `<div class="result-item error-item">Lỗi hệ thống: ${e.message}</div>`;
            btn.textContent = 'THỬ LẠI';
        } finally {
            btn.disabled = false;
        }
    };

})();
