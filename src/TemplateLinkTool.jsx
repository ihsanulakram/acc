import React, { useState, useEffect } from 'react';
import { Save, Link, Copy, Youtube, Facebook, Settings, ArrowRight, Share2, CheckCircle, AlertCircle } from 'lucide-react';
import { API_BASE_URL } from './config';

const TemplateLinkTool = () => {
    const [activeTab, setActiveTab] = useState('create'); // 'create' | 'settings'
    const [templates, setTemplates] = useState({
        facebook: '',
        youtube: ''
    });

    // Create Mode State
    const [productLink, setProductLink] = useState('');
    const [selectedSource, setSelectedSource] = useState('youtube');
    const [generatedLink, setGeneratedLink] = useState('');
    const [notification, setNotification] = useState(null);

    useEffect(() => {
        loadTemplates();
    }, []);

    const loadTemplates = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/settings_api.php?action=get_settings`);
            const data = await res.json();
            if (data.status === 'success') {
                setTemplates({
                    facebook: data.data.aff_template_facebook || '',
                    youtube: data.data.aff_template_youtube || ''
                });
            }
        } catch (e) {
            console.error("Failed to load templates", e);
        }
    };

    const saveTemplates = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/settings_api.php?action=save_settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    aff_template_facebook: templates.facebook,
                    aff_template_youtube: templates.youtube
                })
            });
            const data = await res.json();
            if (data.status === 'success') {
                showNotification('success', '✅ Đã lưu cấu hình link mẫu!');
                setActiveTab('create'); // Switch back to create mode after saving
            } else {
                showNotification('error', '❌ Lỗi: ' + data.message);
            }
        } catch (e) {
            showNotification('error', '❌ Lỗi kết nối server!');
        }
    };



    const generateLink = async () => {
        if (!productLink.trim()) {
            showNotification('error', 'Vui lòng nhập link sản phẩm!');
            return;
        }

        // Show loading state
        setNotification({ type: 'info', message: '⏳ Đang xử lý link (Giải mã & Rút gọn)...' });

        try {
            const res = await fetch(`${API_BASE_URL}/template_api.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    link: productLink,
                    source: selectedSource
                })
            });
            const data = await res.json();

            if (data.status === 'success') {
                setGeneratedLink(data.short_link);
                showNotification('success', '✅ Đã tạo link rút gọn thành công!');

                // Auto copy
                await copyToClipboard(data.short_link);
            } else {
                showNotification('error', '❌ Lỗi: ' + data.message);
            }
        } catch (e) {
            showNotification('error', 'Lỗi kết nối server: ' + e.message);
        }
    };

    const copyToClipboard = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            showNotification('success', '✅ Đã copy link vào bộ nhớ tạm!');
        } catch (e) {
            showNotification('error', 'Không thể copy!');
        }
    };

    const showNotification = (type, message) => {
        setNotification({ type, message });
        setTimeout(() => setNotification(null), 3000);
    };

    return (
        <div className="h-full flex flex-col bg-white/50 rounded-3xl p-4 md:p-6 overflow-y-auto">
            {/* Notification Toast */}
            {notification && (
                <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-[300] px-6 py-3 rounded-full shadow-xl font-bold text-white animate-fade-in-down ${notification.type === 'success' ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-red-400 to-red-600'
                    }`}>
                    {notification.message}
                </div>
            )}

            {/* Header Tabs */}
            <div className="flex gap-4 mb-6 border-b border-[#FFD4E5] pb-2">
                <button
                    onClick={() => setActiveTab('create')}
                    className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all ${activeTab === 'create'
                        ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-lg'
                        : 'bg-white text-[#BA55D3] hover:bg-[#FFE4EC]'
                        }`}
                >
                    <Link className="start-icon" size={18} /> Tạo Link Mới
                </button>
                <button
                    onClick={() => setActiveTab('settings')}
                    className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all ${activeTab === 'settings'
                        ? 'bg-gradient-to-r from-[#BA55D3] to-[#9370DB] text-white shadow-lg'
                        : 'bg-white text-[#BA55D3] hover:bg-[#FFE4EC]'
                        }`}
                >
                    <Settings className="start-icon" size={18} /> Cài Đặt Mẫu
                </button>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex-1 max-w-3xl mx-auto w-full">

                {/* --- SETTINGS TAB --- */}
                {activeTab === 'settings' && (
                    <div className="space-y-6 animate-fade-in">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#FFD4E5]">
                            <h3 className="text-lg font-bold text-[#4A4A4A] mb-4 flex items-center gap-2">
                                <Facebook className="text-blue-600" /> Cấu Hình Link Facebook
                            </h3>
                            <p className="text-xs text-gray-500 mb-2">Dán link Facebook ĐẦY ĐỦ (dài ngoằng) vào đây:</p>
                            <textarea
                                value={templates.facebook}
                                onChange={(e) => setTemplates({ ...templates, facebook: e.target.value })}
                                placeholder="https://shopee.co.id/product/...?channel_type=fb..."
                                className="w-full h-24 p-4 rounded-xl border border-gray-200 focus:border-[#FF69B4] focus:ring-2 focus:ring-[#FF69B4]/20 outline-none resize-none font-mono text-sm bg-gray-50"
                            />
                        </div>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#FFD4E5]">
                            <h3 className="text-lg font-bold text-[#4A4A4A] mb-4 flex items-center gap-2">
                                <Youtube className="text-red-600" /> Cấu Hình Link YouTube
                            </h3>
                            <p className="text-xs text-gray-500 mb-2">Dán link YouTube ĐẦY ĐỦ (dài ngoằng) vào đây:</p>
                            <textarea
                                value={templates.youtube}
                                onChange={(e) => setTemplates({ ...templates, youtube: e.target.value })}
                                placeholder="https://shopee.co.id/product/...?channel_type=youtube..."
                                className="w-full h-24 p-4 rounded-xl border border-gray-200 focus:border-[#FF69B4] focus:ring-2 focus:ring-[#FF69B4]/20 outline-none resize-none font-mono text-sm bg-gray-50"
                            />
                        </div>

                        <button
                            onClick={saveTemplates}
                            className="w-full py-4 bg-gradient-to-r from-[#BA55D3] to-[#9370DB] text-white font-bold rounded-xl text-lg hover:scale-[1.02] active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2"
                        >
                            <Save size={20} /> LƯU CẤU HÌNH
                        </button>
                    </div>
                )}

                {/* --- CREATE TAB --- */}
                {activeTab === 'create' && (
                    <div className="space-y-6 animate-fade-in">
                        {/* Source Selection */}
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setSelectedSource('youtube')}
                                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${selectedSource === 'youtube'
                                    ? 'border-red-500 bg-red-50 text-red-600 shadow-md transform scale-105'
                                    : 'border-transparent bg-white text-gray-400 hover:bg-gray-50'
                                    }`}
                            >
                                <Youtube size={32} />
                                <span className="font-bold">YouTube Content</span>
                            </button>

                            <button
                                onClick={() => setSelectedSource('facebook')}
                                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${selectedSource === 'facebook'
                                    ? 'border-blue-500 bg-blue-50 text-blue-600 shadow-md transform scale-105'
                                    : 'border-transparent bg-white text-gray-400 hover:bg-gray-50'
                                    }`}
                            >
                                <Facebook size={32} />
                                <span className="font-bold">Facebook Ads/Post</span>
                            </button>
                        </div>

                        {/* Input Area */}
                        <div className="bg-white p-6 rounded-3xl shadow-lg border border-[#FFE4EC]">
                            <label className="text-sm font-bold text-[#4A4A4A] mb-2 block uppercase tracking-wider">
                                1. Nhập Link Sản Phẩm (Mới)
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={productLink}
                                    onChange={(e) => setProductLink(e.target.value)}
                                    placeholder="Paste link Shopee sản phẩm mới vào đây..."
                                    className="flex-1 p-4 rounded-xl border border-gray-200 focus:border-[#FF69B4] focus:ring-2 focus:ring-[#FF69B4]/20 outline-none text-gray-700"
                                />
                                <button
                                    onClick={() => setProductLink('')}
                                    className="px-4 text-gray-400 hover:text-red-500 font-bold"
                                >
                                    Xóa
                                </button>
                            </div>

                            <div className="flex justify-center my-6">
                                <button
                                    onClick={generateLink}
                                    className="px-8 py-3 bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white font-bold rounded-full text-lg hover:scale-110 active:scale-95 transition-all shadow-xl flex items-center gap-2"
                                >
                                    <Share2 size={20} /> TẠO LINK NGAY
                                </button>
                            </div>

                            {/* Result Area */}
                            {generatedLink && (
                                <div className="mt-6 pt-6 border-t border-dashed border-gray-200 animate-fade-in-up">
                                    <label className="text-sm font-bold text-[#4A4A4A] mb-2 block uppercase tracking-wider flex items-center gap-2">
                                        <CheckCircle size={16} className="text-green-500" /> Kết Quả ({selectedSource})
                                    </label>

                                    <div className="bg-[#FFF0F5] p-4 rounded-xl border border-[#FFD4E5] break-all text-sm font-mono text-[#BA55D3] mb-4 max-h-32 overflow-y-auto">
                                        {generatedLink}
                                    </div>

                                    <div className="flex gap-4">
                                        <button
                                            onClick={() => copyToClipboard(generatedLink)}
                                            className="flex-1 py-3 bg-[#BA55D3] text-white font-bold rounded-xl hover:bg-[#9370DB] transition-all flex items-center justify-center gap-2 shadow-md"
                                        >
                                            <Copy size={20} /> COPY LINK
                                        </button>
                                        <button
                                            onClick={() => window.open(generatedLink, '_blank')}
                                            className="px-6 py-3 bg-white text-[#BA55D3] border-2 border-[#BA55D3] font-bold rounded-xl hover:bg-[#FFF0F5] transition-all"
                                        >
                                            <ArrowRight size={20} /> Test
                                        </button>
                                    </div>

                                    <div className="mt-4 flex items-start gap-2 text-xs text-orange-600 bg-orange-50 p-3 rounded-lg">
                                        <AlertCircle size={14} className="mt-0.5" />
                                        <p>Lưu ý: Link này dùng lại mã tracking của link mẫu. Hãy test mua thử 1 đơn nhỏ để chắc chắn hoa hồng được ghi nhận nhé!</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TemplateLinkTool;
