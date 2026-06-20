<?php
// Điều Khoản Sử Dụng - PHP Version
?>
<!DOCTYPE html>
<html lang="vi">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Điều Khoản Sử Dụng | Vuvumiu</title>
    <link rel="icon" type="image/png" href="/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #EE4D2D;
            --accent: #10B981;
        }

        body {
            font-family: 'Inter', sans-serif;
            background: #f8f9fa;
        }

        .page-header {
            background: linear-gradient(135deg, #10B981 0%, #059669 100%);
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
            background: linear-gradient(135deg, #10B981 0%, #059669 100%);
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
            background: #10B981;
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

        .alert-custom {
            background: #FEF3C7;
            border: none;
            border-left: 3px solid #F59E0B;
            border-radius: 0 8px 8px 0;
            color: #92400E;
        }

        .info-box {
            background: #f8f9fa;
            border-left: 3px solid #10B981;
            padding: 1rem 1.25rem;
            border-radius: 0 8px 8px 0;
        }

        .info-box p {
            margin-bottom: .25rem;
            font-size: .9rem;
        }

        .btn-home {
            background: #10B981;
            color: #fff;
            padding: .75rem 2rem;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 600;
            display: inline-block;
        }

        .btn-home:hover {
            background: #059669;
            color: #fff;
        }
    </style>
</head>

<body>
    <header class="page-header">
        <div class="container d-flex align-items-center gap-3">
            <a href="/" class="back-link">← Trang chủ</a>
            <h1>⚖️ Điều Khoản Sử Dụng</h1>
        </div>
    </header>

    <main class="container py-4">
        <div class="main-card">
            <div class="card-header-custom">
                <h2 class="h5 mb-1">Điều Khoản & Điều Kiện</h2>
                <p class="small opacity-75 mb-0">Cập nhật lần cuối: <?php echo date('d/m/Y'); ?></p>
            </div>

            <div class="content-section">
                <div class="alert alert-custom">
                    <strong>Lưu ý:</strong> Bằng việc sử dụng <strong>vuvumiu.uk</strong>, bạn đồng ý tuân thủ các điều
                    khoản dưới đây.
                </div>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">1</span> Giới Thiệu Dịch Vụ</h3>
                <p class="text-muted small"><strong class="text-dark">Vuvumiu</strong> cung cấp các dịch vụ:</p>
                <ul class="small">
                    <li>Tổng hợp khuyến mãi Flash Sale từ Shopee</li>
                    <li>So sánh giá và tìm deal tốt nhất</li>
                    <li>Chuyển đổi liên kết affiliate qua Shopee API</li>
                    <li>Thông báo khuyến mãi qua các kênh</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">2</span> Quyền Của Người Dùng</h3>
                <ul class="small">
                    <li>Truy cập và sử dụng website miễn phí</li>
                    <li>Xem thông tin sản phẩm và khuyến mãi</li>
                    <li>Sử dụng công cụ chuyển đổi link affiliate</li>
                    <li>Đăng ký / hủy đăng ký thông báo</li>
                    <li>Yêu cầu xóa tài khoản và dữ liệu</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">3</span> Hành Vi Bị Cấm</h3>
                <ul class="small">
                    <li>Sử dụng bot, script thu thập dữ liệu hàng loạt</li>
                    <li>Cố gắng truy cập trái phép vào hệ thống</li>
                    <li>Phát tán mã độc hoặc virus</li>
                    <li>Giả mạo danh tính hoặc thông tin</li>
                    <li>Vi phạm quyền sở hữu trí tuệ</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">4</span> Giới Hạn Trách Nhiệm</h3>
                <ul class="small">
                    <li>Giá có thể thay đổi bất cứ lúc nào bởi Shopee</li>
                    <li>Vui lòng kiểm tra lại trên Shopee trước khi mua</li>
                    <li>Mọi vấn đề đơn hàng thuộc trách nhiệm Shopee</li>
                </ul>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">5</span> Affiliate Disclosure</h3>
                <div class="alert alert-custom">
                    <strong>Thông báo:</strong> Website sử dụng liên kết tiếp thị liên kết. Khi bạn mua hàng qua các
                    liên kết này, chúng tôi có thể nhận hoa hồng mà không làm tăng giá bạn phải trả.
                </div>
            </div>

            <div class="content-section">
                <h3 class="section-title"><span class="section-num">6</span> Liên Hệ</h3>
                <div class="info-box">
                    <p><strong>Email:</strong> jenyao.ttyt@gmail.com</p>
                    <p class="mb-0"><strong>Website:</strong> https://vuvumiu.uk</p>
                </div>
            </div>
        </div>

        <div class="text-center">
            <a href="/" class="btn-home">← Quay lại trang chủ</a>
        </div>
    </main>
</body>

</html>
