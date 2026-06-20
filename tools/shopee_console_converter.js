/**
 * SHOPEE AFFILIATE CONVERTER - Console Script
 * 
 * Cách sử dụng:
 * 1. Mở https://affiliate.shopee.co.id và đăng nhập
 * 2. Nhấn F12 để mở DevTools → Tab Console
 * 3. Copy toàn bộ code này và paste vào Console
 * 4. Nhấn Enter
 * 5. Một cửa sổ sẽ hiện lên - dán link vào và bấm Convert
 */

(async function () {
    // Create floating UI
    const container = document.createElement('div');
    container.id = 'aff-tool';
    container.innerHTML = `
        <style>
            #aff-tool {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: white;
                border-radius: 16px;
                box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                z-index: 999999;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                width: 500px;
                max-height: 80vh;
                overflow: hidden;
            }
            #aff-tool .header {
                background: linear-gradient(135deg, #ff6b35, #f7931e);
                color: white;
                padding: 16px 20px;
                font-weight: bold;
                font-size: 16px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            #aff-tool .close-btn {
                background: rgba(255,255,255,0.2);
                border: none;
                color: white;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                cursor: pointer;
                font-size: 18px;
            }
            #aff-tool .body {
                padding: 20px;
            }
            #aff-tool textarea {
                width: 100%;
                height: 150px;
                border: 2px solid #e0e0e0;
                border-radius: 8px;
                padding: 12px;
                font-size: 13px;
                resize: vertical;
                box-sizing: border-box;
            }
            #aff-tool textarea:focus {
                outline: none;
                border-color: #ff6b35;
            }
            #aff-tool .btn {
                width: 100%;
                padding: 14px;
                margin-top: 12px;
                border: none;
                border-radius: 8px;
                font-weight: bold;
                font-size: 14px;
                cursor: pointer;
                transition: all 0.2s;
            }
            #aff-tool .btn-primary {
                background: linear-gradient(135deg, #ff6b35, #f7931e);
                color: white;
            }
            #aff-tool .btn-primary:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(255,107,53,0.4);
            }
            #aff-tool .btn-primary:disabled {
                background: #ccc;
                transform: none;
                box-shadow: none;
            }
            #aff-tool .result {
                margin-top: 16px;
                background: #f5f5f5;
                border-radius: 8px;
                padding: 12px;
                max-height: 200px;
                overflow-y: auto;
                font-size: 12px;
                white-space: pre-wrap;
                word-break: break-all;
            }
            #aff-tool .success { color: #2e7d32; }
            #aff-tool .error { color: #c62828; }
            #aff-tool .status {
                margin-top: 12px;
                padding: 10px;
                border-radius: 8px;
                text-align: center;
                font-weight: bold;
            }
        </style>
        <div class="header">
            <span>🔗 Shopee Affiliate Converter</span>
            <button class="close-btn" onclick="document.getElementById('aff-tool').remove()">×</button>
        </div>
        <div class="body">
            <textarea id="aff-input" placeholder="Dán link Shopee vào đây (mỗi dòng 1 link)&#10;&#10;Ví dụ:&#10;https://shopee.co.id/product/123/456&#10;https://shp.ee/abc123"></textarea>
            <button id="aff-convert-btn" class="btn btn-primary">⚡ CHUYỂN ĐỔI LINK</button>
            <div id="aff-status" class="status" style="display:none"></div>
            <div id="aff-result" class="result" style="display:none"></div>
        </div>
    `;
    document.body.appendChild(container);

    // Convert function
    document.getElementById('aff-convert-btn').onclick = async function () {
        const input = document.getElementById('aff-input').value;
        const statusDiv = document.getElementById('aff-status');
        const resultDiv = document.getElementById('aff-result');
        const btn = this;

        // Find all links
        const allLinks = input.match(/https?:\/\/[^\s]+/g) || [];
        const shopeeLinks = allLinks.filter(l => l.includes('shopee') || l.includes('shp.ee'));

        if (shopeeLinks.length === 0) {
            statusDiv.style.display = 'block';
            statusDiv.style.background = '#ffebee';
            statusDiv.innerHTML = '❌ Không tìm thấy link Shopee!';
            return;
        }

        btn.disabled = true;
        btn.textContent = '⏳ Đang xử lý...';
        statusDiv.style.display = 'block';
        statusDiv.style.background = '#fff3e0';
        statusDiv.innerHTML = `🔄 Đang chuyển đổi ${shopeeLinks.length} link...`;

        try {
            const BATCH_SIZE = 20;
            let successCount = 0;
            let errorCount = 0;
            let outputText = input;

            for (let i = 0; i < shopeeLinks.length; i += BATCH_SIZE) {
                const batch = shopeeLinks.slice(i, i + BATCH_SIZE);
                const linkParams = batch.map(link => ({ originalLink: link, advancedLinkParams: {} }));

                const response = await fetch('https://affiliate.shopee.co.id/api/v3/gql', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({
                        operationName: 'batchGetCustomLink',
                        query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){ batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){ shortLink longLink failCode } }`,
                        variables: { linkParams: linkParams, sourceCaller: 'CUSTOM_LINK_CALLER' }
                    })
                });

                const data = await response.json();

                if (data.data && data.data.batchCustomLink) {
                    data.data.batchCustomLink.forEach((item, index) => {
                        if (item.shortLink) {
                            outputText = outputText.split(batch[index]).join(item.shortLink);
                            successCount++;
                        } else {
                            errorCount++;
                        }
                    });
                }

                statusDiv.innerHTML = `🔄 Đã xử lý: ${Math.min(i + BATCH_SIZE, shopeeLinks.length)}/${shopeeLinks.length}`;

                if (i + BATCH_SIZE < shopeeLinks.length) {
                    await new Promise(r => setTimeout(r, 500));
                }
            }

            // Show result
            statusDiv.style.background = successCount > 0 ? '#e8f5e9' : '#ffebee';
            statusDiv.innerHTML = `✅ Hoàn tất! Thành công: ${successCount}, Lỗi: ${errorCount}`;

            resultDiv.style.display = 'block';
            resultDiv.innerHTML = `<div class="success">${outputText}</div>`;

            // Copy to clipboard
            try {
                await navigator.clipboard.writeText(outputText);
                statusDiv.innerHTML += ' (Đã copy!)';
            } catch (e) { }

        } catch (error) {
            statusDiv.style.background = '#ffebee';
            statusDiv.innerHTML = `❌ Lỗi: ${error.message}`;
        }

        btn.disabled = false;
        btn.textContent = '⚡ CHUYỂN ĐỔI LINK';
    };

    console.log('✅ Shopee Affiliate Converter đã sẵn sàng!');
})();
