<?php
// Chính Sách Bảo Mật - PHP Version
?>
<!DOCTYPE html>
<html lang="vi">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chính Sách Bảo Mật | Vuvumiu</title>
    <link rel="icon" type="image/png" href="/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #EE4D2D;
            --primary-light: #FFF5F3;
        }

        body {
            font-family: 'Inter', sans-serif;
            background: #f8f9fa;
        }

        .page-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 2rem 0;
            color: #fff;
        }

        .page-header h1 {
            font-size: 1.5rem;
            font-weight: 700;
            margin: 0;
        }

        .back-link {
            color: #fff;
            text-decoration: none;
            opacity: .8;
            padding: .5rem 1rem;
            background: rgba(255, 255, 255, .15);
            border-radius: 8px;
        }

        .back-link:hover {
            opacity: 1;
            color: #fff;
            background: rgba(255, 255, 255, .25);
        }

        .main-card {
            background: #fff;
            border-radius: 16px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #eee;
            max-width: 800px;
            margin: -2rem auto 2rem;
            position: relative;
            z-index: 10;
        }

        .card-header-custom {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #fff;
            padding: 1.5rem 2rem;
            border-radius: 16px 16px 0 0;
        }

        .content-section {
            padding: 1.5rem 2rem;
            border-bottom: 1px solid #eee;
        }

        .content-section:last-child {
            border-bottom: none;
        }

        .section-title {
            font-size: 1rem;
            font-weight: 600;
            color: #333;
            margin-bottom: .75rem;
            display: flex;
            align-items: center;
            gap: .5rem;
        }

        .section-num {
            background: #667eea;
            color: #fff;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: .75rem;
            font-weight: 700;
        }

        .content-section ul {
            color: #555;
            padding-left: 1.25rem;
            margin-bottom: 0;
        }

        .content-section li {
            margin-bottom: .4rem;
            font-size: .9rem;
        }

        .info-box {
            background: #f8f9fa;
            border-left: 3px solid #667eea;
            padding: 1rem 1.25rem;
            border-radius: 0 8px 8px 0;
        }

        .info-box p {
            margin-bottom: .25rem;
            font-size: .9rem;
        }

        .btn-home {
            background: #667eea;
            color: #fff;
            padding: .75rem 2rem;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 600;
            display: inline-block;
        }

        .btn-home:hover {
            background: #5a67d8;
            color: #fff;
        }
    </style>
</head>

<body>
    <header class="page-header">
        <div class="container d-flex align-items-center gap-3">
            <a href="/" class="back-link">← Trang chủ</a>
            <h1>🛡️ Chính Sách Bảo Mật</h1>
        </div>
    </header>

    <main class="container py-4">
        <div class="main-card">
            <div class="card-header-custom">
                <h2 class="h5 mb-1">Bảo Vệ Quyền Riêng Tư Của Bạn</h2>
                <p class="small opacity-75 mb-0">Cập nhật lần cuối: <?php echo date('d/m/Y'); ?></p>
            </div>

            <div class="content-section">
                <p class="text-muted">Chào mừng bạn đến với <strong class="text-dark">Vuvumiu</strong>. Chúng tôi cam
                    kết bảo vệ quyền riêng tư và xử lý dữ liệu cá nhân của bạn một cách minh bạch, an toàn theo quy định
                    pháp luật Việt Nam.</p>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">1</span> Thông Tin Thu Thập</h3>
                <p class="text-muted small mb-2"><strong class="text-dark">Thông tin bạn cung cấp:</strong></p>
                <ul class="small">
                    <li>Tên đăng nhập và mật khẩu khi tạo tài khoản</li>
                    <li>Email khi đăng ký nhận thông báo khuyến mãi</li>
                    <li>Thông tin liên hệ khi gửi phản hồi</li>
                </ul>
                <p class="text-muted small mb-2 mt-3"><strong class="text-dark">Thông tin tự động:</strong></p>
                <ul class="small">
                    <li>Địa chỉ IP và thông tin thiết bị</li>
                    <li>Cookies và dữ liệu phiên làm việc</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">2</span> Mục Đích Sử Dụng</h3>
                <ul class="small">
                    <li>Cung cấp dịch vụ tổng hợp khuyến mãi Shopee</li>
                    <li>Tạo liên kết affiliate qua Shopee Open Platform API</li>
                    <li>Cải thiện trải nghiệm người dùng</li>
                    <li>Gửi thông báo khuyến mãi (nếu bạn đồng ý)</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">3</span> Bảo Mật Thông Tin</h3>
                <ul class="small">
                    <li>Mã hóa SSL/TLS cho tất cả kết nối</li>
                    <li>Mã hóa mật khẩu bằng thuật toán bcrypt</li>
                    <li>Giới hạn quyền truy cập theo nguyên tắc tối thiểu</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">4</span> Chia Sẻ Thông Tin</h3>
                <p class="text-muted small">Chúng tôi <strong class="text-dark">KHÔNG</strong> bán hoặc cho thuê thông
                    tin. Chỉ chia sẻ với:</p>
                <ul class="small">
                    <li><strong>Shopee Vietnam</strong> - Qua API chính thức</li>
                    <li><strong>Google Analytics</strong> - Dữ liệu ẩn danh</li>
                    <li><strong>Cơ quan pháp luật</strong> - Khi được yêu cầu</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">5</span> Quyền Của Bạn</h3>
                <ul class="small">
                    <li><strong>Truy cập:</strong> Yêu cầu bản sao dữ liệu</li>
                    <li><strong>Chỉnh sửa:</strong> Cập nhật thông tin</li>
                    <li><strong>Xóa:</strong> Yêu cầu xóa dữ liệu cá nhân</li>
                    <li><strong>Phản đối:</strong> Từ chối nhận marketing</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">6</span> Liên Hệ</h3>
                <div class="info-box">
                    <p><strong>Email:</strong> jenyao.ttyt@gmail.com</p>
                    <p><strong>Website:</strong> https://vuvumiu.uk</p>
                    <p class="mb-0"><strong>Địa chỉ:</strong> Hà Nội, Việt Nam</p>
                </div>
            </div>
        </div>

        <div class="text-center">
            <a href="/" class="btn-home">← Quay lại trang chủ</a>
        </div>
    </main>
</body>

</html>
