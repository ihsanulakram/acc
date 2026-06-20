import React from 'react';
import { ArrowLeft, Users, Target, Heart, Zap, Award, ShoppingBag, TrendingUp, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const AboutUs = () => {
    return (
        <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
            {/* Header */}
            <header className="bg-gradient-to-r from-purple-500 to-pink-500 text-white py-6 px-4 shadow-lg">
                <div className="max-w-4xl mx-auto flex items-center gap-4">
                    <Link to="/" className="p-2 hover:bg-white/20 rounded-full transition">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Users className="w-7 h-7" />
                            Về Chúng Tôi
                        </h1>
                        <p className="text-sm opacity-90">Vuvumiu - Săn Sale Thông Minh</p>
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-4xl mx-auto px-4 py-8">

                {/* Hero Section */}
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-8 text-white text-center mb-8 shadow-lg">
                    <h2 className="text-3xl font-bold mb-4">🔥 Vuvumiu</h2>
                    <p className="text-xl opacity-90">
                        Nền tảng tổng hợp khuyến mãi Shopee hàng đầu Việt Nam
                    </p>
                </div>

                {/* Main Content */}
                <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8 space-y-8">

                    {/* Mission */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Target className="w-5 h-5 text-purple-500" />
                            Sứ Mệnh Của Chúng Tôi
                        </h2>
                        <p className="text-gray-600 leading-relaxed">
                            <strong>Vuvumiu</strong> ra đời với sứ mệnh giúp người mua hàng Việt Nam
                            <strong> tiết kiệm thời gian và tiền bạc</strong> khi mua sắm trực tuyến.
                            Chúng tôi tổng hợp các chương trình Flash Sale, mã giảm giá và ưu đãi hấp dẫn
                            từ Shopee - sàn thương mại điện tử lớn nhất Việt Nam - để bạn không bỏ lỡ
                            bất kỳ deal nào.
                        </p>
                    </section>

                    {/* What We Do */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Zap className="w-5 h-5 text-yellow-500" />
                            Chúng Tôi Làm Gì?
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="bg-purple-50 p-4 rounded-xl">
                                <div className="flex items-center gap-3 mb-2">
                                    <ShoppingBag className="w-6 h-6 text-purple-500" />
                                    <h3 className="font-bold text-gray-800">Tổng hợp Flash Sale</h3>
                                </div>
                                <p className="text-sm text-gray-600">
                                    Tự động cập nhật sản phẩm giảm giá sốc từ các đợt Flash Sale Shopee
                                </p>
                            </div>
                            <div className="bg-pink-50 p-4 rounded-xl">
                                <div className="flex items-center gap-3 mb-2">
                                    <TrendingUp className="w-6 h-6 text-pink-500" />
                                    <h3 className="font-bold text-gray-800">So sánh giá</h3>
                                </div>
                                <p className="text-sm text-gray-600">
                                    Hiển thị giá gốc và giá sale để bạn biết tiết kiệm được bao nhiêu
                                </p>
                            </div>
                            <div className="bg-blue-50 p-4 rounded-xl">
                                <div className="flex items-center gap-3 mb-2">
                                    <Award className="w-6 h-6 text-blue-500" />
                                    <h3 className="font-bold text-gray-800">Deal chất lượng</h3>
                                </div>
                                <p className="text-sm text-gray-600">
                                    Lọc và đề xuất những deal thực sự đáng mua, giảm giá thật
                                </p>
                            </div>
                            <div className="bg-green-50 p-4 rounded-xl">
                                <div className="flex items-center gap-3 mb-2">
                                    <Heart className="w-6 h-6 text-green-500" />
                                    <h3 className="font-bold text-gray-800">Miễn phí 100%</h3>
                                </div>
                                <p className="text-sm text-gray-600">
                                    Sử dụng hoàn toàn miễn phí, không thu phí người dùng
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Technology */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            Công Nghệ & Đối Tác
                        </h2>
                        <div className="text-gray-600 space-y-4">
                            <p>
                                Vuvumiu sử dụng <strong>Shopee Open Platform API</strong> chính thức để:
                            </p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Tạo liên kết tiếp thị liên kết (affiliate links) hợp pháp</li>
                                <li>Đảm bảo thông tin sản phẩm chính xác và cập nhật</li>
                                <li>Tuân thủ các quy định và chính sách của Shopee</li>
                                <li>Bảo vệ quyền lợi người mua hàng</li>
                            </ul>
                            <div className="bg-gray-50 p-4 rounded-xl mt-4 flex items-center gap-4">
                                <div className="w-16 h-16 bg-orange-500 rounded-xl flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
                                    S
                                </div>
                                <div>
                                    <p className="font-bold text-gray-800">Đối tác chính thức</p>
                                    <p className="text-sm text-gray-600">Shopee Affiliate Program Vietnam</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Why Choose Us */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            Tại Sao Chọn Vuvumiu?
                        </h2>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-sm flex-shrink-0">✓</div>
                                <p className="text-gray-600"><strong>Cập nhật nhanh:</strong> Deal mới được cập nhật liên tục 24/7</p>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-sm flex-shrink-0">✓</div>
                                <p className="text-gray-600"><strong>Dễ sử dụng:</strong> Giao diện thân thiện, tải nhanh trên mọi thiết bị</p>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-sm flex-shrink-0">✓</div>
                                <p className="text-gray-600"><strong>An toàn:</strong> Liên kết dẫn thẳng đến Shopee, không qua trung gian</p>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-sm flex-shrink-0">✓</div>
                                <p className="text-gray-600"><strong>Minh bạch:</strong> Thông tin giá cả rõ ràng, không lừa đảo</p>
                            </div>
                        </div>
                    </section>

                    {/* Team */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Users className="w-5 h-5 text-purple-500" />
                            Đội Ngũ
                        </h2>
                        <p className="text-gray-600 leading-relaxed">
                            Vuvumiu được phát triển bởi một nhóm các bạn trẻ Việt Nam đam mê công nghệ
                            và thương mại điện tử. Chúng tôi luôn lắng nghe phản hồi từ cộng đồng để
                            cải thiện dịch vụ mỗi ngày.
                        </p>
                    </section>

                    {/* Contact */}
                    <section>
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            Liên Hệ Với Chúng Tôi
                        </h2>
                        <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl">
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Email hỗ trợ</p>
                                    <p className="font-bold text-gray-800">support@vuvumiu.uk</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Email hợp tác</p>
                                    <p className="font-bold text-gray-800">partner@vuvumiu.uk</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Website</p>
                                    <p className="font-bold text-gray-800">https://vuvumiu.uk</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Địa chỉ</p>
                                    <p className="font-bold text-gray-800">Việt Nam</p>
                                </div>
                            </div>
                        </div>
                    </section>

                </div>

                {/* Back to Home */}
                <div className="text-center mt-8">
                    <Link to="/" className="inline-flex items-center gap-2 text-purple-500 hover:text-purple-600 font-medium">
                        <ArrowLeft className="w-4 h-4" />
                        Quay lại trang chủ
                    </Link>
                </div>
            </main>
        </div>
    );
};

export default AboutUs;
