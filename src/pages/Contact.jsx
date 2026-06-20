import React, { useState } from 'react';
import { ArrowLeft, Mail, MessageCircle, Phone, MapPin, Send, Clock, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const Contact = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        // In a real app, this would send to backend
        console.log('Form submitted:', formData);
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 5000);
        setFormData({ name: '', email: '', subject: '', message: '' });
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
            {/* Header */}
            <header className="bg-gradient-to-r from-green-500 to-teal-500 text-white py-6 px-4 shadow-lg">
                <div className="max-w-4xl mx-auto flex items-center gap-4">
                    <Link to="/" className="p-2 hover:bg-white/20 rounded-full transition">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <MessageCircle className="w-7 h-7" />
                            Liên Hệ
                        </h1>
                        <p className="text-sm opacity-90">Chúng tôi luôn sẵn sàng hỗ trợ bạn</p>
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-4xl mx-auto px-4 py-8">

                {/* Contact Cards */}
                <div className="grid md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-white rounded-2xl shadow-lg p-6 text-center hover:shadow-xl transition">
                        <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Mail className="w-7 h-7 text-green-600" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-2">Email</h3>
                        <p className="text-sm text-gray-600">support@vuvumiu.uk</p>
                        <p className="text-sm text-gray-600">partner@vuvumiu.uk</p>
                    </div>
                    <div className="bg-white rounded-2xl shadow-lg p-6 text-center hover:shadow-xl transition">
                        <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Clock className="w-7 h-7 text-blue-600" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-2">Giờ Làm Việc</h3>
                        <p className="text-sm text-gray-600">Thứ 2 - Thứ 6</p>
                        <p className="text-sm text-gray-600">9:00 - 18:00 (GMT+7)</p>
                    </div>
                    <div className="bg-white rounded-2xl shadow-lg p-6 text-center hover:shadow-xl transition">
                        <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <MapPin className="w-7 h-7 text-purple-600" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-2">Địa Chỉ</h3>
                        <p className="text-sm text-gray-600">Việt Nam</p>
                        <p className="text-sm text-gray-600">Ho Chi Minh City</p>
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid md:grid-cols-2 gap-8">

                    {/* Contact Form */}
                    <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
                        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                            <Send className="w-5 h-5 text-green-500" />
                            Gửi Tin Nhắn
                        </h2>

                        {submitted && (
                            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 flex items-center gap-3">
                                <CheckCircle className="w-5 h-5 text-green-500" />
                                <p className="text-green-700 font-medium">Cảm ơn bạn! Chúng tôi sẽ phản hồi trong 24h.</p>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Họ và tên *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition"
                                    placeholder="Nhập họ tên của bạn"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Email *
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition"
                                    placeholder="email@example.com"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Chủ đề *
                                </label>
                                <select
                                    required
                                    value={formData.subject}
                                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition"
                                >
                                    <option value="">Chọn chủ đề</option>
                                    <option value="support">Hỗ trợ kỹ thuật</option>
                                    <option value="feedback">Góp ý / Phản hồi</option>
                                    <option value="partner">Hợp tác kinh doanh</option>
                                    <option value="bug">Báo lỗi</option>
                                    <option value="other">Khác</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Nội dung *
                                </label>
                                <textarea
                                    required
                                    rows={5}
                                    value={formData.message}
                                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition resize-none"
                                    placeholder="Nhập nội dung tin nhắn..."
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white py-3 rounded-xl font-bold hover:shadow-lg transition flex items-center justify-center gap-2"
                            >
                                <Send className="w-5 h-5" />
                                Gửi Tin Nhắn
                            </button>
                        </form>
                    </div>

                    {/* FAQ Section */}
                    <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
                        <h2 className="text-xl font-bold text-gray-800 mb-6">
                            Câu Hỏi Thường Gặp
                        </h2>

                        <div className="space-y-4">
                            <div className="border-b pb-4">
                                <h3 className="font-bold text-gray-800 mb-2">
                                    Vuvumiu có miễn phí không?
                                </h3>
                                <p className="text-sm text-gray-600">
                                    Có, website hoàn toàn miễn phí cho người dùng. Chúng tôi kiếm thu nhập
                                    từ hoa hồng affiliate khi bạn mua hàng qua liên kết của chúng tôi.
                                </p>
                            </div>
                            <div className="border-b pb-4">
                                <h3 className="font-bold text-gray-800 mb-2">
                                    Giá trên website có chính xác không?
                                </h3>
                                <p className="text-sm text-gray-600">
                                    Chúng tôi cố gắng cập nhật giá liên tục, nhưng giá có thể thay đổi
                                    bất cứ lúc nào bởi Shopee. Vui lòng kiểm tra lại trên Shopee trước khi mua.
                                </p>
                            </div>
                            <div className="border-b pb-4">
                                <h3 className="font-bold text-gray-800 mb-2">
                                    Làm sao để liên hệ hỗ trợ?
                                </h3>
                                <p className="text-sm text-gray-600">
                                    Bạn có thể gửi email đến support@vuvumiu.uk hoặc sử dụng form liên hệ
                                    bên cạnh. Chúng tôi sẽ phản hồi trong vòng 24 giờ làm việc.
                                </p>
                            </div>
                            <div className="border-b pb-4">
                                <h3 className="font-bold text-gray-800 mb-2">
                                    Tôi muốn hợp tác quảng cáo?
                                </h3>
                                <p className="text-sm text-gray-600">
                                    Vui lòng liên hệ partner@vuvumiu.uk với thông tin về thương hiệu
                                    và mục tiêu hợp tác của bạn.
                                </p>
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-800 mb-2">
                                    Website có an toàn không?
                                </h3>
                                <p className="text-sm text-gray-600">
                                    Có, chúng tôi sử dụng mã hóa SSL và không lưu trữ thông tin thanh toán.
                                    Mọi giao dịch được thực hiện trực tiếp trên Shopee.
                                </p>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Back to Home */}
                <div className="text-center mt-8">
                    <Link to="/" className="inline-flex items-center gap-2 text-green-500 hover:text-green-600 font-medium">
                        <ArrowLeft className="w-4 h-4" />
                        Quay lại trang chủ
                    </Link>
                </div>
            </main>
        </div>
    );
};

export default Contact;
