import React from 'react';
import { ArrowLeft, FileText, AlertTriangle, CheckCircle, XCircle, Scale, Gavel } from 'lucide-react';
import { Link } from 'react-router-dom';

const TermsOfService = () => {
    return (
        <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
            {/* Header */}
            <header className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white py-6 px-4 shadow-lg">
                <div className="max-w-4xl mx-auto flex items-center gap-4">
                    <Link to="/" className="p-2 hover:bg-white/20 rounded-full transition">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Scale className="w-7 h-7" />
                            Điều Khoản Sử Dụng
                        </h1>
                        <p className="text-sm opacity-90">Cập nhật lần cuối: 13/01/2026</p>
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-4xl mx-auto px-4 py-8">
                <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8 space-y-8">

                    {/* Introduction */}
                    <section>
                        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
                            <p className="text-gray-700">
                                Bằng việc truy cập và sử dụng website <strong>Vuvumiu.uk</strong>, bạn đồng ý
                                tuân thủ các điều khoản và điều kiện dưới đây. Vui lòng đọc kỹ trước khi sử dụng dịch vụ.
                            </p>
                        </div>
                    </section>

                    {/* Section 1 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-blue-500" />
                            1. Giới Thiệu Dịch Vụ
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p><strong>Vuvumiu.uk</strong> là nền tảng cung cấp các dịch vụ:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    <strong>Tổng hợp khuyến mãi:</strong> Hiển thị các sản phẩm Flash Sale,
                                    khuyến mãi từ Shopee Vietnam
                                </li>
                                <li>
                                    <strong>So sánh giá:</strong> Giúp người dùng tìm được giá tốt nhất
                                </li>
                                <li>
                                    <strong>Chuyển đổi liên kết tiếp thị:</strong> Sử dụng Shopee Open Platform API
                                    chính thức để tạo liên kết affiliate
                                </li>
                                <li>
                                    <strong>Thông báo khuyến mãi:</strong> Gửi thông tin deal mới đến người đăng ký
                                </li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 2 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            2. Quyền Của Người Dùng
                        </h2>
                        <ul className="list-disc pl-6 space-y-2 text-gray-600">
                            <li>Truy cập và sử dụng website miễn phí</li>
                            <li>Xem thông tin sản phẩm và khuyến mãi</li>
                            <li>Sử dụng công cụ chuyển đổi liên kết affiliate</li>
                            <li>Đăng ký/hủy đăng ký nhận thông báo bất cứ lúc nào</li>
                            <li>Yêu cầu xóa tài khoản và dữ liệu cá nhân</li>
                            <li>Phản hồi, góp ý về dịch vụ</li>
                        </ul>
                    </section>

                    {/* Section 3 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <XCircle className="w-5 h-5 text-red-500" />
                            3. Hành Vi Bị Cấm
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p>Khi sử dụng website, bạn <strong>KHÔNG ĐƯỢC</strong>:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Sử dụng bot, script hoặc công cụ tự động để thu thập dữ liệu hàng loạt</li>
                                <li>Cố gắng truy cập trái phép vào hệ thống hoặc dữ liệu người dùng khác</li>
                                <li>Phát tán mã độc, virus hoặc phần mềm có hại</li>
                                <li>Giả mạo danh tính hoặc thông tin cá nhân</li>
                                <li>Sử dụng dịch vụ cho mục đích phi pháp hoặc gian lận</li>
                                <li>Vi phạm quyền sở hữu trí tuệ của chúng tôi hoặc bên thứ ba</li>
                                <li>Can thiệp hoặc làm gián đoạn hoạt động của website</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 4 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-yellow-500" />
                            4. Giới Hạn Trách Nhiệm
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p><strong>4.1. Thông tin sản phẩm:</strong></p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Giá cả và thông tin khuyến mãi có thể thay đổi bất cứ lúc nào bởi Shopee</li>
                                <li>Chúng tôi không đảm bảo tính chính xác 100% của thông tin hiển thị</li>
                                <li>Người dùng nên kiểm tra lại trên Shopee trước khi mua hàng</li>
                            </ul>

                            <p className="mt-4"><strong>4.2. Giao dịch:</strong></p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Website chỉ cung cấp liên kết đến Shopee, không xử lý giao dịch trực tiếp</li>
                                <li>Mọi vấn đề về đơn hàng, thanh toán, vận chuyển thuộc trách nhiệm của Shopee</li>
                                <li>Chúng tôi không chịu trách nhiệm về chất lượng sản phẩm từ người bán</li>
                            </ul>

                            <p className="mt-4"><strong>4.3. Dịch vụ:</strong></p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Website có thể tạm ngưng hoặc gián đoạn do bảo trì</li>
                                <li>Chúng tôi không đảm bảo dịch vụ hoạt động liên tục 24/7</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 5 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            5. Sở Hữu Trí Tuệ
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Logo, thiết kế, mã nguồn của website thuộc quyền sở hữu của Vuvumiu</li>
                                <li>Thương hiệu "Shopee" thuộc quyền sở hữu của Shopee Pte. Ltd.</li>
                                <li>Hình ảnh sản phẩm thuộc quyền sở hữu của người bán trên Shopee</li>
                                <li>Người dùng không được sao chép, phân phối nội dung mà không có sự cho phép</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 6 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            6. Liên Kết Tiếp Thị (Affiliate)
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg">
                                <p>
                                    <strong>Lưu ý:</strong> Website sử dụng liên kết tiếp thị liên kết (affiliate links).
                                    Khi bạn mua hàng qua các liên kết này, chúng tôi có thể nhận được hoa hồng từ Shopee
                                    mà không ảnh hưởng đến giá bạn phải trả.
                                </p>
                            </div>
                            <ul className="list-disc pl-6 space-y-2 mt-4">
                                <li>Liên kết được tạo thông qua Shopee Open Platform API chính thức</li>
                                <li>Tuân thủ các quy định của Shopee Affiliate Program</li>
                                <li>Minh bạch về việc sử dụng liên kết tiếp thị</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 7 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Gavel className="w-5 h-5 text-blue-500" />
                            7. Luật Áp Dụng
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Điều khoản này được điều chỉnh bởi pháp luật Việt Nam</li>
                                <li>Mọi tranh chấp sẽ được giải quyết tại Tòa án có thẩm quyền tại Việt Nam</li>
                                <li>Nếu bất kỳ điều khoản nào bị vô hiệu, các điều khoản còn lại vẫn có hiệu lực</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 8 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            8. Thay Đổi Điều Khoản
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p>
                                Chúng tôi có quyền cập nhật điều khoản này bất cứ lúc nào.
                                Các thay đổi sẽ có hiệu lực ngay khi được đăng tải trên website.
                                Việc tiếp tục sử dụng dịch vụ sau khi có thay đổi đồng nghĩa với việc
                                bạn chấp nhận các điều khoản mới.
                            </p>
                        </div>
                    </section>

                    {/* Section 9 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            9. Liên Hệ
                        </h2>
                        <div className="text-gray-600 space-y-2">
                            <p>Nếu có câu hỏi về điều khoản sử dụng, vui lòng liên hệ:</p>
                            <div className="bg-blue-50 p-4 rounded-lg mt-3">
                                <p><strong>Email:</strong> support@vuvumiu.uk</p>
                                <p><strong>Website:</strong> https://vuvumiu.uk</p>
                            </div>
                        </div>
                    </section>

                    {/* Footer Note */}
                    <section className="border-t pt-6 mt-8">
                        <p className="text-sm text-gray-500 italic text-center">
                            Bằng việc sử dụng website, bạn xác nhận đã đọc, hiểu và đồng ý với các điều khoản trên.
                        </p>
                    </section>

                </div>

                {/* Back to Home */}
                <div className="text-center mt-8">
                    <Link to="/" className="inline-flex items-center gap-2 text-blue-500 hover:text-blue-600 font-medium">
                        <ArrowLeft className="w-4 h-4" />
                        Quay lại trang chủ
                    </Link>
                </div>
            </main>
        </div>
    );
};

export default TermsOfService;
