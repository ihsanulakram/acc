<?php
/**
 * Trang chuyển link Affiliate - Clean URL
 * URL: vuvumiu.uk/chuyen-link
 */
$__scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/chuyen-link.php')), '/');
$voucherImgUrl = ($__scriptDir === '' || $__scriptDir === '.')
    ? '/assets/hinh-huong-dan-voucher.png'
    : $__scriptDir . '/assets/hinh-huong-dan-voucher.png';
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chuyển Link Affiliate Shopee | VuVuMiu</title>
    <meta name="description" content="Chuyển link Shopee thành link tiếp thị liên kết nhanh chóng, miễn phí">
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛒</text></svg>">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Quicksand:wght@500;600;700&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
            font-family: 'Quicksand', system-ui, sans-serif;
            min-height: 100vh;
            padding: 20px 16px 40px;
            color: #5d4037;
            background: linear-gradient(165deg, #fff5fb 0%, #fff8f0 35%, #e8f7ff 100%);
            position: relative;
            overflow-x: hidden;
        }

        body::before,
        body::after {
            content: '';
            position: fixed;
            border-radius: 50%;
            filter: blur(80px);
            opacity: 0.45;
            z-index: 0;
            pointer-events: none;
        }
        body::before {
            width: 280px; height: 280px;
            background: #ffc9e0;
            top: -80px; right: -60px;
        }
        body::after {
            width: 320px; height: 320px;
            background: #b8e8ff;
            bottom: -100px; left: -80px;
        }

        .container {
            max-width: 520px;
            margin: 0 auto;
            position: relative;
            z-index: 1;
        }

        .hero {
            text-align: center;
            margin-bottom: 20px;
        }
        .hero-badge {
            display: inline-block;
            font-family: 'Fredoka', sans-serif;
            font-size: 0.78rem;
            font-weight: 600;
            color: #c2185b;
            background: rgba(255, 255, 255, 0.85);
            border: 2px dashed #f8bbd9;
            padding: 6px 14px;
            border-radius: 999px;
            margin-bottom: 12px;
            box-shadow: 0 4px 14px rgba(233, 30, 99, 0.12);
        }
        .hero h1 {
            font-family: 'Fredoka', sans-serif;
            font-size: clamp(1.65rem, 5vw, 2.1rem);
            font-weight: 700;
            color: #e65100;
            letter-spacing: -0.02em;
            line-height: 1.2;
            text-shadow: 2px 3px 0 #ffe0b2;
        }
        .hero .sub {
            margin-top: 8px;
            font-size: 1rem;
            font-weight: 600;
            color: #8d6e63;
        }

        .showcase {
            background: #fff;
            border-radius: 28px;
            padding: 18px 18px 16px;
            margin-bottom: 16px;
            border: 3px solid #ffe0f0;
            box-shadow: 0 12px 40px rgba(233, 30, 99, 0.1), 0 0 0 1px rgba(255, 255, 255, 0.8) inset;
        }
        .section-title {
            font-family: 'Fredoka', sans-serif;
            font-size: 0.95rem;
            font-weight: 600;
            color: #bf360c;
            text-align: center;
            margin-bottom: 12px;
        }
        .img-frame {
            background: linear-gradient(145deg, #fff9fb, #fff);
            border-radius: 20px;
            padding: 10px;
            border: 3px solid #ffccbc;
            box-shadow: 0 8px 24px rgba(255, 112, 67, 0.15);
            transform: rotate(-0.8deg);
            transition: transform 0.25s ease;
        }
        .img-frame:hover { transform: rotate(0deg); }
        .img-frame img {
            display: block;
            width: 100%;
            height: auto;
            border-radius: 14px;
            vertical-align: middle;
        }
        .img-caption {
            text-align: center;
            font-size: 0.88rem;
            font-weight: 600;
            color: #6d4c41;
            margin-top: 12px;
        }

        .btn-fb-wrap {
            margin-bottom: 18px;
        }
        .btn-fb-big {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            width: 100%;
            padding: 16px 18px;
            border-radius: 18px;
            font-family: 'Fredoka', sans-serif;
            font-size: 1.05rem;
            font-weight: 600;
            color: #fff;
            text-decoration: none;
            background: linear-gradient(135deg, #1877f2 0%, #0d5bdb 100%);
            border: none;
            box-shadow: 0 6px 0 #0a47a8, 0 12px 28px rgba(24, 119, 242, 0.35);
            transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .btn-fb-big:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 0 #0a47a8, 0 16px 32px rgba(24, 119, 242, 0.4);
        }
        .btn-fb-big:active {
            transform: translateY(2px);
            box-shadow: 0 3px 0 #0a47a8, 0 8px 20px rgba(24, 119, 242, 0.3);
        }
        .btn-fb-big .fb-icon {
            width: 28px; height: 28px;
            background: #fff;
            color: #1877f2;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 1rem;
            font-family: system-ui, sans-serif;
        }
        .fb-hint {
            text-align: center;
            font-size: 0.82rem;
            font-weight: 600;
            color: #5c6bc0;
            margin-top: 8px;
        }

        .card {
            background: #fff;
            border-radius: 28px;
            padding: 22px;
            box-shadow: 0 12px 40px rgba(255, 152, 0, 0.12);
            margin-bottom: 18px;
            border: 3px solid #ffe4c4;
        }
        .card-title {
            font-family: 'Fredoka', sans-serif;
            font-size: 1.05rem;
            color: #e65100;
            font-weight: 600;
            margin-bottom: 12px;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        textarea {
            width: 100%;
            min-height: 150px;
            padding: 14px 16px;
            border: 3px solid #ffe0b2;
            border-radius: 18px;
            font-size: 15px;
            resize: vertical;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-weight: 400;
            line-height: 1.6;
            color: #4a3728;
            transition: border-color 0.2s, box-shadow 0.2s;
            background: #fffdf9;
        }
        textarea:focus {
            outline: none;
            border-color: #ff9800;
            box-shadow: 0 0 0 5px rgba(255, 152, 0, 0.18);
        }
        textarea::placeholder {
            color: #a08060;
            font-weight: 400;
            opacity: 0.8;
        }

        .btn-convert {
            width: 100%;
            padding: 16px;
            background: linear-gradient(135deg, #ff8a65, #ff5722);
            color: #fff;
            border: none;
            border-radius: 18px;
            font-family: 'Fredoka', sans-serif;
            font-size: 1.08rem;
            font-weight: 600;
            cursor: pointer;
            margin-top: 14px;
            transition: transform 0.15s, box-shadow 0.15s;
            box-shadow: 0 6px 0 #e64a19, 0 10px 28px rgba(255, 87, 34, 0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }
        .btn-convert:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 0 #e64a19, 0 14px 32px rgba(255, 87, 34, 0.35);
        }
        .btn-convert:active {
            transform: translateY(2px);
            box-shadow: 0 3px 0 #e64a19, 0 6px 16px rgba(255, 87, 34, 0.25);
        }
        .btn-convert:disabled {
            background: #bdbdbd;
            box-shadow: none;
            cursor: not-allowed;
            transform: none;
        }

        .result-box {
            background: #e8f5e9;
            border: 3px solid #a5d6a7;
            border-radius: 18px;
            padding: 14px;
            margin-top: 14px;
            display: none;
        }
        .result-box.show { display: block; }
        .result-box.error {
            background: #ffebee;
            border-color: #ef9a9a;
        }
        .result-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
            flex-wrap: wrap;
            gap: 8px;
        }
        .result-title {
            font-family: 'Fredoka', sans-serif;
            font-weight: 600;
            color: #2e7d32;
            font-size: 0.98rem;
        }
        .result-box.error .result-title { color: #c62828; }
        .btn-copy {
            padding: 8px 16px;
            background: #66bb6a;
            color: #fff;
            border: none;
            border-radius: 12px;
            cursor: pointer;
            font-family: 'Fredoka', sans-serif;
            font-weight: 600;
            font-size: 0.88rem;
            transition: background 0.2s;
        }
        .btn-copy:hover { background: #4caf50; }
        .result-text {
            white-space: pre-wrap;
            word-break: break-all;
            font-size: 13px;
            max-height: 280px;
            overflow-y: auto;
            background: #fff;
            padding: 12px;
            border-radius: 14px;
            border: 2px solid #c8e6c9;
            font-weight: 500;
        }

        .toast {
            position: fixed;
            bottom: 24px;
            left: 50%;
            transform: translateX(-50%) translateY(100px);
            background: linear-gradient(135deg, #ff7043, #ff5722);
            color: #fff;
            padding: 12px 22px;
            border-radius: 16px;
            font-family: 'Fredoka', sans-serif;
            font-weight: 600;
            opacity: 0;
            transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
            z-index: 9999;
            box-shadow: 0 6px 20px rgba(255, 87, 34, 0.4);
        }
        .toast.show {
            transform: translateX(-50%) translateY(0);
            opacity: 1;
        }

        .status-box {
            background: #fff8e1;
            border: 2px solid #ffe082;
            border-radius: 16px;
            padding: 12px;
            margin-top: 12px;
            display: none;
        }
        .status-box.show { display: block; }
        .status-text {
            color: #e65100;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .spinner {
            width: 18px; height: 18px;
            border: 3px solid #ffe0b2;
            border-top-color: #ff5722;
            border-radius: 50%;
            animation: spin 0.75s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .stats { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
        .stat-item {
            padding: 4px 12px;
            border-radius: 999px;
            font-size: 0.82rem;
            font-weight: 700;
        }
        .stat-success { background: #c8e6c9; color: #2e7d32; }
        .stat-error { background: #ffcdd2; color: #c62828; }
        .stat-skip { background: #fff9c4; color: #f57f17; }

        .guide-card {
            background: #fff;
            border-radius: 28px;
            padding: 20px;
            box-shadow: 0 10px 36px rgba(121, 85, 72, 0.1);
            margin-bottom: 16px;
            border: 3px solid #e1bee7;
        }
        .guide-card h3 {
            font-family: 'Fredoka', sans-serif;
            color: #7b1fa2;
            font-size: 1rem;
            font-weight: 600;
            margin-bottom: 14px;
            text-align: center;
        }
        .guide-steps {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
        }
        .guide-step {
            background: linear-gradient(180deg, #fce4ec 0%, #fff 100%);
            border-radius: 18px;
            padding: 12px 10px;
            text-align: center;
            border: 2px solid #f8bbd9;
        }
        .guide-step .step-icon { font-size: 1.5rem; margin-bottom: 4px; }
        .guide-step .step-num {
            background: linear-gradient(135deg, #ec407a, #d81b60);
            color: #fff;
            width: 24px; height: 24px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.72rem;
            font-weight: 800;
            margin-bottom: 6px;
            font-family: 'Fredoka', sans-serif;
        }
        .guide-step .step-text {
            font-size: 0.82rem;
            color: #5d4037;
            font-weight: 700;
            line-height: 1.35;
        }

        .notice-box {
            background: linear-gradient(135deg, #fffde7, #fff9c4);
            border: 3px solid #ffeb3b;
            border-radius: 20px;
            padding: 16px;
            margin-bottom: 16px;
            box-shadow: 0 6px 20px rgba(255, 193, 7, 0.15);
        }
        .notice-box h4 {
            font-family: 'Fredoka', sans-serif;
            color: #f57f17;
            font-size: 0.95rem;
            font-weight: 600;
            margin-bottom: 10px;
        }
        .notice-box ul { list-style: none; padding: 0; margin: 0; }
        .notice-box ul li {
            font-size: 0.84rem;
            color: #5d4037;
            margin-bottom: 8px;
            padding-left: 22px;
            position: relative;
            font-weight: 600;
            line-height: 1.4;
        }
        .notice-box ul li::before {
            content: '♥';
            color: #ff7043;
            position: absolute;
            left: 0;
            font-size: 0.75rem;
        }

        .group-links {
            text-align: center;
            margin-top: 8px;
            margin-bottom: 8px;
        }
        .group-links h4 {
            font-family: 'Fredoka', sans-serif;
            color: #e65100;
            font-size: 0.95rem;
            font-weight: 600;
            margin-bottom: 12px;
        }
        .group-links .group-btns {
            display: flex;
            gap: 10px;
            justify-content: center;
            flex-wrap: wrap;
        }
        .group-link-btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 10px 18px;
            border-radius: 999px;
            font-family: 'Fredoka', sans-serif;
            font-weight: 600;
            font-size: 0.85rem;
            text-decoration: none;
            transition: transform 0.15s, box-shadow 0.15s;
        }
        .group-link-btn:hover { transform: translateY(-2px); }
        .btn-telegram {
            background: linear-gradient(135deg, #0088cc, #0066aa);
            color: #fff;
            box-shadow: 0 4px 0 #004d7a, 0 8px 18px rgba(0, 136, 204, 0.3);
        }
        .btn-zalo {
            background: linear-gradient(135deg, #0068ff, #0050cc);
            color: #fff;
            box-shadow: 0 4px 0 #003d99, 0 8px 18px rgba(0, 104, 255, 0.3);
        }
        .btn-fb-small {
            background: linear-gradient(135deg, #1877f2, #0d5bdb);
            color: #fff;
            box-shadow: 0 4px 0 #0a47a8, 0 8px 18px rgba(24, 119, 242, 0.3);
        }

        .footer {
            text-align: center;
            margin-top: 22px;
            color: #8d6e63;
            font-size: 0.82rem;
            font-weight: 600;
        }
        .footer a {
            color: #ff5722;
            text-decoration: none;
            font-weight: 700;
        }

        .worker-status-bar {
            margin-bottom: 12px;
            padding: 10px 14px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .worker-status-bar.offline {
            background: #fff3e0;
            border: 1px solid #ffcc80;
            color: #e65100;
        }
        .worker-status-bar.online {
            background: #e8f5e9;
            border: 1px solid #a5d6a7;
            color: #2e7d32;
        }
        .worker-status-bar.checking {
            background: #f3e5f5;
            border: 1px solid #ce93d8;
            color: #6a1b9a;
        }
        .worker-status-bar .dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            flex-shrink: 0;
        }
        .worker-status-bar.offline .dot { background: #ff5722; }
        .worker-status-bar.online .dot { background: #4caf50; }
        .worker-status-bar.checking .dot { background: #9c27b0; animation: pulse 1s infinite; }
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
        }

        @media (max-width: 600px) {
            .guide-steps { grid-template-columns: 1fr; }
            .card { padding: 18px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <header class="hero">
            <p class="hero-badge">✨ VuVuMiu đổi link</p>
            <h1>🛒 Tạo Link Shopee</h1>
            <p class="sub">Paste link → nhận link affiliate siêu nhanh~</p>
        </header>

        <div class="card">
            <div class="card-title">📝 Nhập link sản phẩm cần tạo</div>
            <div id="workerStatusBar" class="worker-status-bar"></div>
            
            <textarea id="inputText" placeholder="Dán link hoặc nội dung có chứa link Shopee vào đây...

Ví dụ:
🔥 Deal hot hôm nay: https://shopee.co.id/product/123/456
📦 Mua ngay: https://shp.ee/abc123

Hệ thống sẽ tự động tìm và chuyển tất cả link Shopee thành link tiếp thị liên kết!"></textarea>
            
            <button id="btnConvert" class="btn-convert" onclick="convertLinks()">
                ✨ Tạo Link Ngay
            </button>
            
            <div id="statusBox" class="status-box">
                <div class="status-text">
                    <div class="spinner"></div>
                    <span id="statusText">Đang xử lý...</span>
                </div>
                <div id="statsBox" class="stats"></div>
            </div>
            
            <div id="resultBox" class="result-box">
                <div class="result-header">
                    <span class="result-title" id="resultTitle">✅ Kết quả</span>
                    <button class="btn-copy" onclick="copyResult()">📋 Copy Kết Quả</button>
                </div>
                <div id="resultText" class="result-text"></div>
            </div>
        </div>
        
        <section class="showcase" aria-labelledby="showcase-title">
            <h2 id="showcase-title" class="section-title">🎟️ Ảnh minh họa mã Độc Quyền Facebook</h2>
            <div class="img-frame">
                <img src="<?php echo htmlspecialchars($voucherImgUrl, ENT_QUOTES, 'UTF-8'); ?>" alt="Ví dụ voucher Shopee Độc Quyền Facebook trên app" loading="lazy" decoding="async">
            </div>
            <p class="img-caption">Giống giao diện trong app — làm theo các bước bên dưới để lấy mã nhé~</p>
        </section>
        
        <div class="guide-card">
            <h3>📖 Hướng dẫn sử dụng</h3>
            <div class="guide-steps">
                <div class="guide-step">
                    <div class="step-icon">📋</div>
                    <div class="step-num">1</div>
                    <div class="step-text">Dán link sản phẩm cần mua vào ô</div>
                </div>
                <div class="guide-step">
                    <div class="step-icon">🔄</div>
                    <div class="step-num">2</div>
                    <div class="step-text">Chọn "Tạo link ngay" → Copy kết quả</div>
                </div>
                <div class="guide-step">
                    <div class="step-icon">📢</div>
                    <div class="step-num">3</div>
                    <div class="step-text">Bình luận link đã copy vào bài đăng</div>
                </div>
                <div class="guide-step">
                    <div class="step-icon">🎯</div>
                    <div class="step-num">4</div>
                    <div class="step-text">Click mở theo link đã bình luận</div>
                </div>
            </div>
        </div>
        
        <div class="btn-fb-wrap">
            <a class="btn-fb-big" href="https://www.facebook.com/groups/jenjenlyi" target="_blank" rel="noopener noreferrer">
                <span class="fb-icon" aria-hidden="true">f</span>
                Vào Facebook cmt rồi mở link nhận mã
            </a>
            <p class="fb-hint">Nhóm: jenjenlyi — cập nhật deal &amp; mã nhanh</p>
        </div>
        
        <div class="notice-box">
            <h4>⚠️ LƯU Ý QUAN TRỌNG</h4>
            <ul>
                <li>Lấy tối đa 5 mã/1 acc/1 ngày. Sau 1 ngày được lấy thêm tiếp</li>
                <li>Cập nhật app Shopee & Facebook bản mới nhất (không dùng Facebook Lite)</li>
                <li>Làm theo hướng dẫn mà không có mã = sản phẩm đó không áp được mã</li>
                <li>Có thể thử bằng cách click mở link sản phẩm của người khác</li>
            </ul>
        </div>
        
        <div class="group-links">
            <h4>📌 Kênh thông báo thêm</h4>
            <div class="group-btns">
                <a href="https://www.facebook.com/groups/jenjenlyi" target="_blank" rel="noopener noreferrer" class="group-link-btn btn-fb-small">
                    📘 Facebook
                </a>
                <a href="https://t.me/vuvumiu" target="_blank" rel="noopener noreferrer" class="group-link-btn btn-telegram">
                    📱 Telegram
                </a>
                <a href="https://zalo.me/g/lolwtt855" target="_blank" rel="noopener noreferrer" class="group-link-btn btn-zalo">
                    💬 Zalo
                </a>
            </div>
        </div>
        
        <div class="footer">
            <p>💡 Hệ thống tự động chuyển link Shopee thành link affiliate</p>
            <p>© 2024 <a href="https://vuvumiu.uk">VuVuMiu</a></p>
        </div>
    </div>
    
    <div id="toast" class="toast"></div>
    
    <script>
        // Footer text (ẩn nhưng vẫn thêm vào kết quả)
        const FOOTER_TEXT = `
Nhóm Facebook: https://www.facebook.com/groups/jenjenlyi
Telegram: https://t.me/vuvumiu
Zalo: https://zalo.me/g/lolwtt855`;
        
        function showToast(msg, duration = 3000) {
            const toast = document.getElementById('toast');
            toast.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), duration);
        }
        
        function setStatus(show, text = '') {
            const box = document.getElementById('statusBox');
            const textEl = document.getElementById('statusText');
            box.classList.toggle('show', show);
            textEl.textContent = text;
        }
        
        function setStats(success, errors, skipped) {
            const box = document.getElementById('statsBox');
            box.innerHTML = '';
            if (success > 0) box.innerHTML += `<span class="stat-item stat-success">✅ ${success} thành công</span>`;
            if (errors > 0) box.innerHTML += `<span class="stat-item stat-error">❌ ${errors} lỗi</span>`;
            if (skipped > 0) box.innerHTML += `<span class="stat-item stat-skip">⚠️ ${skipped} bỏ qua</span>`;
        }
        
        // Helper to extract links (Matches AffiliateBubble.jsx logic)
        function getLinks(t) {
            const patterns = [
                /https?:\/\/(?:www\.)?shopee\.vn\/[^\s"'<>)}\]]+/gi,
                /https?:\/\/s\.shopee\.vn\/[^\s"'<>)}\]]+/gi,
                /https?:\/\/shp\.ee\/[^\s"'<>)}\]]+/gi,
                /https?:\/\/[a-z]{2}\.shp\.ee\/[^\s"'<>)}\]]+/gi,
                /https?:\/\/shopee\.vn\.link\/[^\s"'<>)}\]]+/gi,
                /https?:\/\/affiliate\.shopee\.vn\/[^\s"'<>)}\]]+/gi,
            ];

            const allLinks = patterns.flatMap(r => t.match(r) || []);
            const cleaned = allLinks.map(link => link.replace(/[.,;:!?]+$/, ''));
            return [...new Set(cleaned)];
        }

        async function convertLinks() {
            const input = document.getElementById('inputText').value.trim();
            if (!input) {
                showToast('⚠️ Vui lòng nhập nội dung!');
                return;
            }

            // 1. Extract links client-side
            const links = getLinks(input);
            if (links.length === 0) {
                showToast('⚠️ Không tìm thấy link Shopee hợp lệ!');
                return;
            }
            
            const btn = document.getElementById('btnConvert');
            btn.disabled = true;
            btn.textContent = '⏳ Đang xử lý...';
            setStatus(true, `Đang gửi ${links.length} link đến server...`);
            document.getElementById('resultBox').classList.remove('show');
            
            // Use dynamic origin for Mobile compatibility (handles www vs non-www, http vs https)
            const API_BASE = window.location.origin + '/shopee_api'; 
            
            try {
                // 2. Queue links (send as Array like AffiliateBubble)
                const queueRes = await fetch(`${API_BASE}/force_queue.php`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        links: links, // Send Array
                        wrap_links: true
                    })
                });
                
                if (!queueRes.ok) {
                    throw new Error(`Server returned ${queueRes.status}`);
                }

                const queueData = await queueRes.json();
                
                // DEBUG: Log response
                console.log('[DEBUG] Queue response:', queueData);
                
                if (queueData.status === 'no_shopee_links' || !queueData.queue_ids || queueData.queue_ids.length === 0) {
                    showToast('⚠️ Không xử lý được link nào!');
                    setStatus(false);
                    btn.disabled = false;
                    btn.textContent = '✨ Tạo Link Ngay';
                    return;
                }
                
                const queueIds = queueData.queue_ids;
                const skippedLinks = queueData.skipped_links || [];
                
                setStatus(true, `Đang chờ xử lý ${queueIds.length} link...`);
                
                // 3. Poll for results
                const startTime = Date.now();
                const timeout = 120000; // 2 minutes
                let finalMap = {}; // db_link => short_link
                let errorLinks = [...skippedLinks];
                let lastResults = [];
                
                while (Date.now() - startTime < timeout) {
                    await new Promise(r => setTimeout(r, 2000));
                    
                    const pollRes = await fetch(`${API_BASE}/worker_api.php?action=check_batch`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ task_ids: queueIds })
                    });
                    
                    const pollData = await pollRes.json();
                    const results = pollData.tasks || [];
                    lastResults = results;
                    
                    let completed = 0;
                    let pending = 0;
                    
                    for (const r of results) {
                        if (r.status === 'completed' && r.short_link) {
                            finalMap[r.original_link] = r.short_link;
                            completed++;
                        } else if (r.status === 'error') {
                            errorLinks.push({ url: r.original_link, reason: r.error_msg || 'Lỗi' });
                            completed++;
                        } else {
                            pending++;
                        }
                    }
                    
                    setStatus(true, `Đã xử lý ${completed}/${queueIds.length} link...`);
                    
                    if (pending === 0) break;
                }
                
                // 4. Build result
                let finalText = input;
                let replacedCount = 0;

                // Replace longest links first to avoid partial replacement issues
                const sortedLinks = links.sort((a, b) => b.length - a.length);
                
                sortedLinks.forEach(link => {
                     if (finalMap[link]) {
                         finalText = finalText.split(link).join(finalMap[link]);
                         replacedCount++;
                     }
                });
                
                // 5. Show result
                const workerSuccessCount = Object.keys(finalMap).length;
                const workerErrors = errorLinks.length - skippedLinks.length;
                
                // Detect if Worker is not running
                const pendingCount = lastResults.filter(r => r.status === 'pending' || r.status === 'processing').length;
                const isWorkerNotRunning = (workerSuccessCount === 0 && pendingCount === lastResults.length && pendingCount > 0);
                
                setStats(workerSuccessCount, workerErrors, skippedLinks.length);
                
                if (workerSuccessCount > 0) {
                    document.getElementById('resultBox').classList.remove('error');
                    document.getElementById('resultTitle').textContent = '✅ Kết quả';
                    
                    // Fallback display if replacement failed (rare)
                    if (replacedCount === 0) {
                         finalText = "⚠️ Không thể thay thế link trong văn bản gốc.\n\n👇 Dưới đây là các link đã chuyển đổi:\n" + Object.values(finalMap).join('\n');
                    }
                    
                    document.getElementById('resultText').textContent = finalText;
                    document.getElementById('resultBox').classList.add('show');
                    
                    // Auto copy
                    try {
                        await navigator.clipboard.writeText(finalText);
                        showToast('✅ Đã copy kết quả vào clipboard!');
                    } catch (e) {
                        showToast('✅ Chuyển link thành công!');
                    }
                } else if (isWorkerNotRunning) {
                    document.getElementById('resultBox').classList.add('error');
                    document.getElementById('resultTitle').textContent = '⚠️ Worker Chưa Chạy';
                    document.getElementById('resultText').textContent = 
                        '🔴 Worker chưa xử lý link!\n\n' +
                        '📌 Cách khắc phục:\n' +
                        '1. Mở tab mới: https://affiliate.shopee.co.id\n' +
                        '2. Đăng nhập (nếu chưa)\n' +
                        '3. Chạy Bookmarklet Worker\n' +
                        '4. Bấm "START" trên Worker UI\n' +
                        '5. Quay lại trang này và thử lại\n\n' +
                        `⏳ Hiện có ${pendingCount} link đang chờ xử lý.`;
                    document.getElementById('resultBox').classList.add('show');
                    showToast('⚠️ Worker chưa chạy!');
                } else {
                    document.getElementById('resultBox').classList.add('error');
                    document.getElementById('resultTitle').textContent = '❌ Không chuyển được';
                    const errorDetails = errorLinks.length > 0 ? '\n\nChi tiết lỗi:\n' + errorLinks.map(e => `- ${e.url || e.link}: ${e.reason}`).join('\n') : '';
                    document.getElementById('resultText').textContent = 
                        'Worker đã chạy nhưng không chuyển được link nào.' + errorDetails;
                    document.getElementById('resultBox').classList.add('show');
                    showToast('❌ Không chuyển được link!');
                }
                
            } catch (e) {
                console.error(e);
                alert('Lỗi kết nối: ' + e.message); // Show Alert for Mobile
                showToast('❌ Lỗi kết nối server: ' + e.message);
                setStatus(false);
            }
            
            btn.disabled = false;
            btn.textContent = '✨ Tạo Link Ngay';
            setStatus(false);
        }
        
        function copyResult() {
            const text = document.getElementById('resultText').textContent;
            navigator.clipboard.writeText(text).then(() => {
                showToast('📋 Đã copy!');
            });
        }

        // ===== Worker Status Checker =====
        let statusInterval = null;

        function showWorkerStatus(type, message) {
            const bar = document.getElementById('workerStatusBar');
            if (!bar) return;
            const dot = '<span class="dot"></span>';
            bar.className = 'worker-status-bar ' + type;
            bar.innerHTML = dot + ' ' + message;
        }

        async function checkWorkerStatus() {
            const bar = document.getElementById('workerStatusBar');
            if (!bar) return;
            showWorkerStatus('checking', 'Đang kiểm tra trạng thái Worker...');

            try {
                const res = await fetch(`${API_BASE}/worker_api.php?action=get_stats`);
                const data = await res.json();
                const stats = data.stats || {};
                const pending = parseInt(stats.pending || 0);
                const processing = parseInt(stats.processing || 0);

                if (pending > 0 || processing > 0) {
                    showWorkerStatus('online',
                        `🟢 VPS Worker đang xử lý — ${pending} link chờ, ${processing} đang chạy`
                    );
                } else {
                    showWorkerStatus('online',
                        '🟢 VPS Worker online — sẵn sàng xử lý!'
                    );
                }
            } catch (e) {
                showWorkerStatus('offline',
                    '🔴 Worker offline — Đang chờ VPS Worker kết nối. <a href="https://vuvumiu.uk/chuyen-link" style="color:inherit;font-weight:700" target="_blank">Xem hướng dẫn</a>'
                );
            }
        }

        checkWorkerStatus();
        statusInterval = setInterval(checkWorkerStatus, 10000);
        window.addEventListener('beforeunload', () => {
            if (statusInterval) clearInterval(statusInterval);
        });
    </script>
</body>
</html>
