import React, { useState, useEffect, createContext, useContext, useRef } from 'react';

const ToastContext = createContext();
export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
    const [toast, setToast] = useState(null);
    const timerRef = useRef(null);

    const showToast = (message, type = 'success', duration = 2500) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        setToast({ message, type, id: Date.now() });
        timerRef.current = setTimeout(() => setToast(null), duration);
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            {toast && <CuteToastItem key={toast.id} message={toast.message} />}
        </ToastContext.Provider>
    );
};

// Cute Cat SVG - Responsive size
const CuteCat = ({ size = 40 }) => (
    <svg width={size} height={size * 0.8} viewBox="0 0 50 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="25" cy="28" rx="20" ry="12" fill="#F4A460" />
        <circle cx="25" cy="18" r="14" fill="#F4A460" />
        <path d="M12 8 L8 0 L18 6 Z" fill="#F4A460" />
        <path d="M13 7 L10 2 L17 6 Z" fill="#FFB6C1" />
        <path d="M38 8 L42 0 L32 6 Z" fill="#F4A460" />
        <path d="M37 7 L40 2 L33 6 Z" fill="#FFB6C1" />
        <path d="M20 8 Q25 5 30 8" stroke="#D2691E" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M18 17 Q20 20 22 17" stroke="#333" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M28 17 Q30 20 32 17" stroke="#333" strokeWidth="2" strokeLinecap="round" fill="none" />
        <ellipse cx="25" cy="22" rx="2" ry="1.5" fill="#FF69B4" />
        <ellipse cx="16" cy="22" rx="3" ry="2" fill="#FFB6C1" opacity="0.6" />
        <ellipse cx="34" cy="22" rx="3" ry="2" fill="#FFB6C1" opacity="0.6" />
    </svg>
);

// Responsive Toast - Bigger on desktop, smooth animations
const CuteToastItem = ({ message }) => {
    const [visible, setVisible] = useState(false);
    const [exiting, setExiting] = useState(false);

    useEffect(() => {
        // Smooth entrance
        const enterTimer = setTimeout(() => setVisible(true), 50);
        return () => clearTimeout(enterTimer);
    }, []);

    return (
        <>
            {/* Custom CSS for smooth animations */}
            <style>{`
                @keyframes toastBounceIn {
                    0% { transform: translateX(-50%) translateY(-30px) scale(0.8); opacity: 0; }
                    50% { transform: translateX(-50%) translateY(5px) scale(1.02); opacity: 1; }
                    100% { transform: translateX(-50%) translateY(0) scale(1); opacity: 1; }
                }
                @keyframes floatHeart {
                    0%, 100% { transform: translateY(0) scale(1); }
                    50% { transform: translateY(-5px) scale(1.1); }
                }
                @keyframes sparkle {
                    0%, 100% { opacity: 0.4; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.2); }
                }
                .toast-bounce-in {
                    animation: toastBounceIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards;
                }
                .float-heart {
                    animation: floatHeart 2s ease-in-out infinite;
                }
                .sparkle {
                    animation: sparkle 1.5s ease-in-out infinite;
                }
            `}</style>

            <div className={`fixed top-6 md:top-8 left-1/2 z-[99999] ${visible ? 'toast-bounce-in' : 'opacity-0 -translate-x-1/2'}`}>
                {/* Hearts - responsive size */}
                <div className="absolute -left-6 md:-left-8 top-2 md:top-3 text-pink-400 text-base md:text-xl float-heart">💕</div>
                <div className="absolute -right-5 md:-right-7 -top-1 md:-top-2 text-pink-300 text-sm md:text-lg float-heart" style={{ animationDelay: '0.3s' }}>💗</div>
                <div className="absolute -right-7 md:-right-10 bottom-1 md:bottom-2 text-pink-400 text-base md:text-xl float-heart" style={{ animationDelay: '0.6s' }}>💖</div>

                {/* Cat - centered above toast */}
                <div className="absolute -top-6 md:-top-9 left-1/2 -translate-x-1/2 z-10" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.15))' }}>
                    <div className="hidden md:block"><CuteCat size={50} /></div>
                    <div className="md:hidden"><CuteCat size={35} /></div>
                </div>

                {/* Toast Pill - Responsive - Kawaii Pink */}
                <div
                    className="relative px-4 md:px-6 py-2 md:py-3 rounded-full flex items-center gap-2 md:gap-3"
                    style={{
                        background: 'linear-gradient(180deg, #FFE4EC 0%, #FFB6C1 100%)',
                        border: '3px solid #FF69B4',
                        borderRadius: '9999px',
                        boxShadow: '0 4px 0 #FF1493, 0 8px 20px rgba(255,105,180,0.25), inset 0 2px 4px rgba(255,255,255,0.5)',
                        minWidth: '180px'
                    }}
                >
                    {/* Sparkles */}
                    <span className="absolute top-1 right-8 md:right-12 text-white/60 text-[8px] md:text-xs sparkle">✦</span>
                    <span className="absolute bottom-1 left-12 md:left-16 text-white/50 text-[8px] md:text-xs sparkle" style={{ animationDelay: '0.5s' }}>✧</span>
                    <span className="absolute top-2 left-[40%] text-white/40 text-[6px] md:text-[10px] sparkle" style={{ animationDelay: '1s' }}>✦</span>

                    {/* Text only - message already has ✅ emoji */}
                    <span
                        className="font-bold text-sm md:text-lg tracking-wide whitespace-nowrap"
                        style={{
                            color: '#C71585',
                            textShadow: '0 1px 0 rgba(255,255,255,0.7)'
                        }}
                    >
                        {message}
                    </span>
                </div>
            </div>
        </>
    );
};

export default CuteToastItem;
