<?php
// Giới Thiệu - PHP Version
?>
<!DOCTYPE html>
<html lang="vi">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Về Chúng Tôi | Vuvumiu</title>
    <link rel="icon" type="image/png" href="/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #EE4D2D;
            --primary-light: #FFF5F3;
        }

        body {
            font-family: 'Inter', sans-serif;
            background: #f8f9fa;
            color: #333;
        }

        .hero {
            background: linear-gradient(135deg, #EE4D2D 0%, #FF6B35 100%);
            padding: 4rem 0;
            text-align: center;
            color: #fff;
        }

        .hero h1 {
            font-size: 2.5rem;
            font-weight: 800;
        }

        .main-content {
            margin-top: -2rem;
            position: relative;
            z-index: 10;
        }

        .feature-card {
            background: #fff;
            border-radius: 16px;
            padding: 1.5rem;
            height: 100%;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #eee;
            transition: all .3s;
        }

        .feature-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        }

        .feature-icon {
            font-size: 2rem;
            margin-bottom: 1rem;
        }

        .section-card {
            background: #fff;
            border-radius: 16px;
            padding: 2rem;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #eee;
            margin-bottom: 1.5rem;
        }

        .section-title {
            font-size: 1.25rem;
            font-weight: 700;
            color: #222;
            margin-bottom: 1rem;
        }

        .check-item {
            display: flex;
            gap: .75rem;
            margin-bottom: .75rem;
        }

        .check-icon {
            width: 22px;
            height: 22px;
            background: #E8F5E9;
            color: #43A047;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: .7rem;
            flex-shrink: 0;
        }

        .partner-box {
            background: var(--primary-light);
            border-radius: 12px;
            padding: 1rem;
            display: flex;
            align-items: center;
            gap: 1rem;
        }

        .partner-logo {
            width: 48px;
            height: 48px;
            background: var(--primary);
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
            font-size: 1.25rem;
            font-weight: 800;
        }

        .contact-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: .75rem;
        }

        .contact-item {
            background: #f8f9fa;
            padding: .875rem 1rem;
            border-radius: 10px;
        }

        .contact-label {
            font-size: .7rem;
            color: #888;
            text-transform: uppercase;
            letter-spacing: .5px;
        }

        .contact-value {
            font-weight: 600;
            font-size: .9rem;
            color: #333;
        }

        .btn-home {
            background: var(--primary);
            color: #fff;
            padding: .75rem 2rem;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 600;
            display: inline-block;
            transition: all .3s;
        }

        .btn-home:hover {
            background: #D63D1F;
            color: #fff;
        }

        .back-link {
            color: #fff;
            text-decoration: none;
            opacity: .8;
        }

        .back-link:hover {
            opacity: 1;
            color: #fff;
        }

        @media (max-width: 768px) {
            .hero h1 {
                font-size: 1.75rem;
            }

            .contact-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>

<body>
    <section class="hero">
        <div class="container">
            <a href="/" class="back-link d-inline-block mb-3">← Trang chủ</a>
            <h1>🔥 Vuvumiu</h1>
            <p class="lead opacity-90 mb-0">Nền tảng tổng hợp khuyến mãi Shopee hàng đầu Việt Nam</p>
        </div>
    </section>

    <main class="main-content container pb-5">
        <div class="row g-3 mb-4">
            <div class="col-6 col-md-3">
                <div class="feature-card text-center">
                    <div class="feature-icon">🛒</div>
                    <h5 class="h6 mb-1">Flash Sale</h5>
                    <p class="small text-muted mb-0">Cập nhật sản phẩm giảm giá sốc</p>
                </div>
            </div>
            <div class="col-6 col-md-3">
                <div class="feature-card text-center">
                    <div class="feature-icon">📈</div>
                    <h5 class="h6 mb-1">So Sánh Giá</h5>
                    <p class="small text-muted mb-0">Hiển thị giá gốc và giá sale</p>
                </div>
            </div>
            <div class="col-6 col-md-3">
                <div class="feature-card text-center">
                    <div class="feature-icon">🏆</div>
                    <h5 class="h6 mb-1">Deal Chất Lượng</h5>
                    <p class="small text-muted mb-0">Lọc và đề xuất deal đáng mua</p>
                </div>
            </div>
            <div class="col-6 col-md-3">
                <div class="feature-card text-center">
                    <div class="feature-icon">💚</div>
                    <h5 class="h6 mb-1">Miễn Phí 100%</h5>
                    <p class="small text-muted mb-0">Hoàn toàn miễn phí cho bạn</p>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-lg-6">
                <div class="section-card">
                    <h2 class="section-title">🎯 Sứ Mệnh</h2>
                    <p class="text-muted mb-0">Giúp người tiêu dùng Việt Nam tiết kiệm thời gian và chi phí khi mua sắm
                        trực tuyến. Chúng tôi tổng hợp các chương trình Flash Sale, mã giảm giá từ Shopee để bạn luôn có
                        được mức giá tốt nhất.</p>
                </div>

                <div class="section-card">
                    <h2 class="section-title">🤝 Đối Tác Chính Thức</h2>
                    <div class="partner-box">
                        <div class="partner-logo">S</div>
                        <div>
                            <div class="fw-bold">Shopee Affiliate Program</div>
                            <div class="small text-muted">Đối tác chính thức tại Việt Nam</div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="col-lg-6">
                <div class="section-card">
                    <h2 class="section-title">✨ Tại Sao Chọn Vuvumiu?</h2>
                    <div class="check-item">
                        <div class="check-icon">✓</div>
                        <div><strong>Cập nhật nhanh:</strong> Deal mới được cập nhật 24/7</div>
                    </div>
                    <div class="check-item">
                        <div class="check-icon">✓</div>
                        <div><strong>Dễ sử dụng:</strong> Giao diện thân thiện mọi thiết bị</div>
                    </div>
                    <div class="check-item">
                        <div class="check-icon">✓</div>
                        <div><strong>An toàn:</strong> Mọi liên kết dẫn thẳng đến Shopee</div>
                    </div>
                    <div class="check-item">
                        <div class="check-icon">✓</div>
                        <div><strong>Minh bạch:</strong> Giá cả rõ ràng, không phí ẩn</div>
                    </div>
                </div>

                <div class="section-card">
                    <h2 class="section-title">📞 Liên Hệ</h2>
                    <div class="contact-grid">
                        <div class="contact-item">
                            <div class="contact-label">Email</div>
                            <div class="contact-value">jenyao.ttyt@gmail.com</div>
                        </div>
                        <div class="contact-item">
                            <div class="contact-label">Website</div>
                            <div class="contact-value">vuvumiu.uk</div>
                        </div>
                        <div class="contact-item">
                            <div class="contact-label">Địa chỉ</div>
                            <div class="contact-value">Hà Nội, Việt Nam</div>
                        </div>
                        <div class="contact-item">
                            <div class="contact-label">Cộng đồng</div>
                            <div class="contact-value">Telegram, Zalo, FB</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="text-center mt-4">
            <a href="/" class="btn-home">← Quay lại trang chủ</a>
        </div>
    </main>
</body>

</html>
