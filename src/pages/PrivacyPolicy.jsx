import React from 'react';
import { ArrowLeft, Shield, Lock, Eye, Database, Mail, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

const PrivacyPolicy = () => {
    return (
        <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white">
            {/* Header */}
            <header className="bg-gradient-to-r from-pink-400 to-rose-400 text-white py-6 px-4 shadow-lg">
                <div className="max-w-4xl mx-auto flex items-center gap-4">
                    <Link to="/" className="p-2 hover:bg-white/20 rounded-full transition">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Shield className="w-7 h-7" />
                            Chính Sách Bảo Mật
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
                        <p className="text-gray-600 leading-relaxed">
                            Chào mừng bạn đến với <strong>Vuvumiu.uk</strong> ("chúng tôi", "Website").
                            Chúng tôi cam kết bảo vệ quyền riêng tư của bạn và xử lý dữ liệu cá nhân một cách
                            minh bạch, an toàn theo quy định pháp luật Việt Nam và các tiêu chuẩn quốc tế.
                        </p>
                    </section>

                    {/* Section 1 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Database className="w-5 h-5 text-pink-500" />
                            1. Thông Tin Chúng Tôi Thu Thập
                        </h2>
                        <div className="space-y-4 text-gray-600">
                            <p><strong>1.1. Thông tin bạn cung cấp trực tiếp:</strong></p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Tên đăng nhập và mật khẩu khi tạo tài khoản</li>
                                <li>Địa chỉ email khi đăng ký nhận thông báo</li>
                                <li>Thông tin liên hệ khi gửi phản hồi hoặc yêu cầu hỗ trợ</li>
                            </ul>

                            <p><strong>1.2. Thông tin thu thập tự động:</strong></p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Địa chỉ IP và thông tin thiết bị</li>
                                <li>Cookies và dữ liệu phiên làm việc</li>
                                <li>Lịch sử truy cập và tương tác trên website</li>
                                <li>Thông tin từ Shopee Affiliate Program (link sản phẩm, mã giảm giá)</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 2 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Eye className="w-5 h-5 text-pink-500" />
                            2. Mục Đích Sử Dụng Thông Tin
                        </h2>
                        <ul className="list-disc pl-6 space-y-2 text-gray-600">
                            <li>Cung cấp dịch vụ tổng hợp và so sánh khuyến mãi Shopee</li>
                            <li>Tạo liên kết tiếp thị liên kết (affiliate links) thông qua Shopee Open Platform API</li>
                            <li>Cải thiện trải nghiệm người dùng và tối ưu hóa website</li>
                            <li>Gửi thông báo về khuyến mãi mới (nếu bạn đồng ý)</li>
                            <li>Phân tích xu hướng sử dụng và báo cáo thống kê</li>
                            <li>Tuân thủ các nghĩa vụ pháp lý</li>
                        </ul>
                    </section>

                    {/* Section 3 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Lock className="w-5 h-5 text-pink-500" />
                            3. Bảo Mật Thông Tin
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p>Chúng tôi áp dụng các biện pháp bảo mật tiêu chuẩn ngành:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Mã hóa SSL/TLS cho tất cả kết nối</li>
                                <li>Mã hóa mật khẩu bằng thuật toán bcrypt</li>
                                <li>Giới hạn quyền truy cập dữ liệu theo nguyên tắc "need-to-know"</li>
                                <li>Sao lưu dữ liệu định kỳ và có kế hoạch khôi phục</li>
                                <li>Theo dõi và phát hiện các hoạt động bất thường</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 4 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-pink-500" />
                            4. Chia Sẻ Thông Tin
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p>Chúng tôi <strong>KHÔNG</strong> bán hoặc cho thuê thông tin cá nhân của bạn.
                                Thông tin chỉ được chia sẻ trong các trường hợp sau:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li><strong>Shopee Vietnam:</strong> Thông qua Shopee Open Platform API để tạo liên kết tiếp thị</li>
                                <li><strong>Google Analytics:</strong> Phân tích lưu lượng truy cập (ẩn danh)</li>
                                <li><strong>Cơ quan pháp luật:</strong> Khi được yêu cầu theo quy định pháp luật</li>
                            </ul>
                        </div>
                    </section>

                    {/* Section 5 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            5. Quyền Của Bạn
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p>Bạn có các quyền sau đối với dữ liệu cá nhân:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li><strong>Quyền truy cập:</strong> Yêu cầu bản sao dữ liệu chúng tôi lưu trữ về bạn</li>
                                <li><strong>Quyền chỉnh sửa:</strong> Cập nhật thông tin không chính xác</li>
                                <li><strong>Quyền xóa:</strong> Yêu cầu xóa dữ liệu cá nhân</li>
                                <li><strong>Quyền phản đối:</strong> Từ chối xử lý dữ liệu cho mục đích marketing</li>
                                <li><strong>Quyền rút lại đồng ý:</strong> Hủy đăng ký nhận thông báo bất cứ lúc nào</li>
                            </ul>
                            <p className="mt-4">
                                Để thực hiện các quyền trên, vui lòng liên hệ: <strong>privacy@vuvumiu.uk</strong>
                            </p>
                        </div>
                    </section>

                    {/* Section 6 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            6. Cookie và Công Nghệ Theo Dõi
                        </h2>
                        <div className="text-gray-600 space-y-3">
                            <p>Website sử dụng cookies để:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Duy trì phiên đăng nhập</li>
                                <li>Ghi nhớ tùy chọn của bạn</li>
                                <li>Phân tích lưu lượng truy cập</li>
                            </ul>
                            <p className="mt-3">
                                Bạn có thể tắt cookies trong cài đặt trình duyệt, tuy nhiên một số tính năng
                                của website có thể không hoạt động đầy đủ.
                            </p>
                        </div>
                    </section>

                    {/* Section 7 */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            7. Liên Hệ
                        </h2>
                        <div className="text-gray-600 space-y-2">
                            <p>Nếu có câu hỏi về chính sách bảo mật, vui lòng liên hệ:</p>
                            <div className="bg-pink-50 p-4 rounded-lg mt-3">
                                <p><strong>Email:</strong> privacy@vuvumiu.uk</p>
                                <p><strong>Website:</strong> https://vuvumiu.uk</p>
                                <p><strong>Địa chỉ:</strong> Việt Nam</p>
                            </div>
                        </div>
                    </section>

                    {/* Footer Note */}
                    <section className="border-t pt-6 mt-8">
                        <p className="text-sm text-gray-500 italic">
                            Chính sách này có thể được cập nhật định kỳ. Chúng tôi sẽ thông báo về các
                            thay đổi quan trọng qua email hoặc thông báo trên website.
                        </p>
                    </section>

                </div>

                {/* Back to Home */}
                <div className="text-center mt-8">
                    <Link to="/" className="inline-flex items-center gap-2 text-pink-500 hover:text-pink-600 font-medium">
                        <ArrowLeft className="w-4 h-4" />
                        Quay lại trang chủ
                    </Link>
                </div>
            </main>
        </div>
    );
};

export default PrivacyPolicy;
