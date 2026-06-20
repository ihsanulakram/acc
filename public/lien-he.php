<?php
// Liên Hệ - PHP Version
$api_url = 'https://vuvumiu.uk/shopee_api/contact_api.php';
?>
<!DOCTYPE html>
<html lang="vi">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Liên Hệ | Vuvumiu</title>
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
            background: linear-gradient(135deg, #EE4D2D 0%, #FF6B35 100%);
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

        .contact-card {
            background: #fff;
            border-radius: 16px;
            padding: 1.5rem;
            text-align: center;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #eee;
            height: 100%;
        }

        .contact-icon {
            width: 56px;
            height: 56px;
            background: var(--primary-light);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 1rem;
            font-size: 1.5rem;
        }

        .form-card {
            background: #fff;
            border-radius: 16px;
            padding: 2rem;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #eee;
        }

        .form-control,
        .form-select {
            border: 2px solid #e9ecef;
            border-radius: 10px;
            padding: .75rem 1rem;
        }

        .form-control:focus,
        .form-select:focus {
            border-color: var(--primary);
            box-shadow: 0 0 0 3px rgba(238, 77, 45, .1);
        }

        .btn-submit {
            background: var(--primary);
            border: none;
            border-radius: 10px;
            padding: .875rem;
            font-weight: 600;
        }

        .btn-submit:hover {
            background: #D63D1F;
        }

        .faq-card {
            background: #fff;
            border-radius: 16px;
            padding: 2rem;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #eee;
        }

        .faq-item {
            border-bottom: 1px solid #eee;
            padding: 1rem 0;
        }

        .faq-item:last-child {
            border-bottom: none;
            padding-bottom: 0;
        }

        .faq-item h4 {
            font-size: .9rem;
            font-weight: 600;
            color: #333;
            margin-bottom: .5rem;
        }

        .faq-item p {
            font-size: .85rem;
            color: #666;
            margin: 0;
        }

        .btn-home {
            background: var(--primary);
            color: #fff;
            padding: .75rem 2rem;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 600;
            display: inline-block;
        }

        .btn-home:hover {
            background: #D63D1F;
            color: #fff;
        }
    </style>
</head>

<body>
    <header class="page-header">
        <div class="container d-flex align-items-center gap-3">
            <a href="/" class="back-link">← Trang chủ</a>
            <h1>💬 Liên Hệ Với Chúng Tôi</h1>
        </div>
    </header>

    <main class="container py-4">
        <div class="row g-3 mb-4">
            <div class="col-md-4">
                <div class="contact-card">
                    <div class="contact-icon">📧</div>
                    <h5 class="h6 mb-1">Email</h5>
                    <p class="small text-muted mb-0">jenyao.ttyt@gmail.com</p>
                </div>
            </div>
            <div class="col-md-4">
                <div class="contact-card">
                    <div class="contact-icon">🕐</div>
                    <h5 class="h6 mb-1">Giờ Làm Việc</h5>
                    <p class="small text-muted mb-0">T2-T6, 9:00-18:00 (GMT+7)</p>
                </div>
            </div>
            <div class="col-md-4">
                <div class="contact-card">
                    <div class="contact-icon">📍</div>
                    <h5 class="h6 mb-1">Địa Chỉ</h5>
                    <p class="small text-muted mb-0">Hà Nội, Việt Nam</p>
                </div>
            </div>
        </div>

        <div class="row g-4">
            <div class="col-lg-7">
                <div class="form-card">
                    <h2 class="h5 mb-4">📤 Gửi Tin Nhắn</h2>

                    <div class="alert alert-success d-none" id="successMsg">
                        ✅ Cảm ơn bạn! Chúng tôi sẽ phản hồi trong 24h làm việc.
                    </div>
                    <div class="alert alert-danger d-none" id="errorMsg"></div>

                    <form id="contactForm">
                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label small fw-medium">Họ và tên *</label>
                                <input type="text" class="form-control" name="name" required placeholder="Nhập họ tên">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label small fw-medium">Email *</label>
                                <input type="email" class="form-control" name="email" required
                                    placeholder="email@example.com">
                            </div>
                            <div class="col-12">
                                <label class="form-label small fw-medium">Chủ đề *</label>
                                <select class="form-select" name="subject" required>
                                    <option value="">Chọn chủ đề</option>
                                    <option value="support">Hỗ trợ kỹ thuật</option>
                                    <option value="feedback">Góp ý / Phản hồi</option>
                                    <option value="partner">Hợp tác kinh doanh</option>
                                    <option value="bug">Báo lỗi</option>
                                    <option value="other">Khác</option>
                                </select>
                            </div>
                            <div class="col-12">
                                <label class="form-label small fw-medium">Nội dung *</label>
                                <textarea class="form-control" name="message" rows="5" required
                                    placeholder="Mô tả chi tiết vấn đề hoặc yêu cầu của bạn..."></textarea>
                            </div>
                            <div class="col-12">
                                <button type="submit" class="btn btn-submit btn-primary w-100" id="submitBtn">
                                    Gửi Tin Nhắn
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            <div class="col-lg-5">
                <div class="faq-card">
                    <h2 class="h5 mb-4">❓ Câu Hỏi Thường Gặp</h2>

                    <div class="faq-item">
                        <h4>Vuvumiu có miễn phí không?</h4>
                        <p>Có, website hoàn toàn miễn phí. Chúng tôi kiếm thu nhập từ hoa hồng affiliate.</p>
                    </div>
                    <div class="faq-item">
                        <h4>Giá có chính xác không?</h4>
                        <p>Cập nhật liên tục từ Shopee. Vui lòng kiểm tra lại trước khi mua.</p>
                    </div>
                    <div class="faq-item">
                        <h4>Bao lâu sẽ được phản hồi?</h4>
                        <p>Chúng tôi sẽ phản hồi trong vòng 24 giờ làm việc.</p>
                    </div>
                    <div class="faq-item">
                        <h4>Website có an toàn không?</h4>
                        <p>Có, sử dụng SSL và mọi giao dịch thực hiện trên Shopee.</p>
                    </div>
                </div>
            </div>
        </div>

        <div class="text-center mt-4">
            <a href="/" class="btn-home">← Quay lại trang chủ</a>
        </div>
    </main>

    <script>
        const API_URL = '<?php echo $api_url; ?>';

        document.getElementById('contactForm').addEventListener('submit', async function (e) {
            e.preventDefault();

            const btn = document.getElementById('submitBtn');
            const successMsg = document.getElementById('successMsg');
            const errorMsg = document.getElementById('errorMsg');

            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang gửi...';
            successMsg.classList.add('d-none');
            errorMsg.classList.add('d-none');

            try {
                const formData = new FormData(this);
                formData.append('action', 'submit');

                const response = await fetch(API_URL, {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();

                if (data.success) {
                    successMsg.classList.remove('d-none');
                    this.reset();
                } else {
                    errorMsg.textContent = data.error || 'Có lỗi xảy ra';
                    errorMsg.classList.remove('d-none');
                }
            } catch (err) {
                errorMsg.textContent = 'Không thể gửi tin nhắn. Vui lòng thử lại sau.';
                errorMsg.classList.remove('d-none');
            } finally {
                btn.disabled = false;
                btn.innerHTML = 'Gửi Tin Nhắn';
            }
        });
    </script>
</body>

</html>
