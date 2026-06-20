import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { API_BASE_URL } from './config';

const CommunityBubble = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [content, setContent] = useState({
        title: 'Cộng đồng cập nhật mã giảm giá',
        description: 'Tham gia ngay để cập nhật mã giảm giá nhanh nhất!',
        links: [
            { name: 'Nhóm Telegram', url: 'https://t.me/vuvumiu', icon: 'telegram' },
            { name: 'Nhóm Zalo', url: 'https://zalo.me/g/vpjqyo440', icon: 'zalo' },
            { name: 'Nhóm Facebook 1', url: 'https://bom.so/vuvumiu', icon: 'facebook' },
            { name: 'Nhóm Facebook 2', url: 'https://bom.so/GRjenjenlyi', icon: 'facebook' }
        ]
    });
    const popupRef = useRef(null);
    const buttonRef = useRef(null);

    // Click outside to close
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (isOpen &&
                popupRef.current && !popupRef.current.contains(e.target) &&
                buttonRef.current && !buttonRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Load content from server
    useEffect(() => {
        const loadContent = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/settings_api.php?action=get_settings`);
                const data = await res.json();
                if (data.status === 'success' && data.data.community_content) {
                    const parsed = JSON.parse(data.data.community_content);
                    if (parsed) setContent(parsed);
                }
            } catch (e) {
                console.log('Using default community content');
            }
        };
        loadContent();
    }, []);

    const getIconSrc = (iconType) => {
        switch (iconType) {
            case 'telegram': return '/icon-telegram.png';
            case 'zalo': return '/icon-zalo.png';
            case 'facebook': return '/icon-facebook.png';
            default: return '/icon-facebook.png';
        }
    };

    const getLinkBgColor = (iconType, idx) => {
        const colors = [
            'bg-gradient-to-r from-[#FFF0E8] to-[#FFE4D6]', // Peach/Salmon
            'bg-gradient-to-r from-[#E8F5E9] to-[#C8E6C9]', // Mint Green
            'bg-gradient-to-r from-[#F3E5F5] to-[#E1BEE7]', // Lavender
            'bg-gradient-to-r from-[#FCE4EC] to-[#F8BBD9]', // Pink
        ];
        return colors[idx % colors.length];
    };

    return (
        <>
            {/* Floating Bubble Button */}
            <button
                ref={buttonRef}
                onClick={() => setIsOpen(!isOpen)}
                className={`fixed bottom-16 left-6 rounded-full z-[9999] flex items-center justify-center transition-all duration-300 overflow-hidden border-0 p-0 ${isOpen
                    ? 'w-14 h-14 bg-red-500 hover:bg-red-600 shadow-lg'
                    : 'w-16 h-16 hover:scale-110 shadow-xl'
                    }`}
                style={{
                    boxShadow: isOpen
                        ? '0 4px 20px rgba(239, 68, 68, 0.4)'
                        : '0 4px 25px rgba(255, 139, 101, 0.5), 0 8px 40px rgba(255, 87, 34, 0.3)'
                }}
            >
                {isOpen ? (
                    <X className="w-6 h-6 text-white" />
                ) : (
                    <img
                        src="/bubble-icon.png"
                        alt="Chat"
                        className="w-full h-full object-cover rounded-full"
                    />
                )}
            </button>

            {/* Bubble Animation Ring - only show when closed */}
            {!isOpen && (
                <div className="fixed bottom-16 left-6 w-16 h-16 rounded-full z-[9998] pointer-events-none">
                    <span className="absolute inset-0 rounded-full bg-[#FFAB91] animate-ping opacity-30"></span>
                </div>
            )}

            {/* Cute Kawaii Popup Panel */}
            {isOpen && (
                <div
                    ref={popupRef}
                    className="fixed bottom-36 left-6 w-80 rounded-3xl z-[9999] overflow-hidden"
                    style={{
                        boxShadow: '0 10px 50px rgba(255, 150, 120, 0.3), 0 5px 20px rgba(0,0,0,0.1)',
                        background: 'linear-gradient(180deg, #FFF8F0 0%, #FFF0F5 100%)'
                    }}
                >
                    {/* Decorative Hearts */}
                    <div className="absolute top-3 right-8 text-pink-300 text-lg animate-pulse">💕</div>
                    <div className="absolute top-12 right-4 text-pink-200 text-sm">💗</div>
                    <div className="absolute bottom-16 right-6 text-pink-300 text-base">💖</div>
                    <div className="absolute bottom-24 left-4 text-pink-200 text-xs">✨</div>

                    {/* Header - Orange Cloud Style */}
                    <div
                        className="relative px-5 pt-5 pb-8"
                        style={{
                            background: 'linear-gradient(135deg, #FFAB76 0%, #FF8C4B 100%)',
                            borderRadius: '24px 24px 50% 50% / 24px 24px 30% 30%'
                        }}
                    >
                        {/* Stars decoration */}
                        <div className="absolute top-2 right-6 text-white/60 text-sm">✦</div>
                        <div className="absolute top-6 right-12 text-white/40 text-xs">✧</div>
                        <div className="absolute bottom-4 left-8 text-white/50 text-sm">✦</div>

                        {/* Cute icon */}
                        <div className="flex items-start gap-3">
                            <span className="text-2xl">👥</span>
                            <div>
                                <h3 className="text-white font-bold text-lg leading-tight drop-shadow-sm">
                                    {content.title}
                                </h3>
                                <p className="text-white/90 text-sm mt-1.5 leading-snug">
                                    {content.description}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Links Container */}
                    <div className="p-4 space-y-3" style={{ marginTop: '-12px' }}>
                        {content.links.map((link, idx) => (
                            <a
                                key={idx}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-3 p-3 rounded-2xl transition-all duration-200 hover:scale-[1.02] hover:shadow-md border-2 border-white/50 ${getLinkBgColor(link.icon, idx)}`}
                            >
                                {/* Cute Icon */}
                                <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 shadow-sm">
                                    <img
                                        src={getIconSrc(link.icon)}
                                        alt={link.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                {/* Link Name */}
                                <span className="flex-1 font-semibold text-gray-700 text-base">
                                    {link.name}
                                </span>

                                {/* External Link Icon */}
                                <div className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center text-gray-400">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                    </svg>
                                </div>

                                {/* Decorative heart for some items */}
                                {idx % 2 === 0 && (
                                    <span className="absolute right-10 text-pink-300 text-sm opacity-60">💕</span>
                                )}
                            </a>
                        ))}
                    </div>

                    {/* Footer */}
                    <div className="px-4 py-4 border-t border-pink-100 bg-gradient-to-r from-pink-50/50 to-orange-50/50">
                        <p className="text-center text-sm text-gray-500 flex items-center justify-center gap-1">
                            <span className="text-pink-400">💕</span>
                            <span className="text-pink-300">💗</span>
                            <span className="font-medium text-gray-600">Cùng săn deal, cùng tiết kiệm!</span>
                            <span className="text-pink-300">💗</span>
                        </p>
                    </div>
                </div>
            )}

            {/* Custom animation keyframes */}
            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-5px); }
                }
            `}</style>
        </>
    );
};

export default CommunityBubble;
