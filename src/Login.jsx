import React, { useState } from 'react';
import { User, Lock, ArrowRight, Heart, Sparkles } from 'lucide-react';

import { API_BASE_URL } from './config';

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Gọi API PHP trên XAMPP (Localhost)
            // Lưu ý: User phải tự copy folder backend vào htdocs
            const response = await fetch(`${API_BASE_URL}/login.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (data.status === 'success') {
                onLogin(data.data);
            } else {
                setError(data.message || 'Lỗi đăng nhập!');
            }
        } catch (err) {
            console.error(err);
            // Fallback cho demo nếu chưa cài XAMPP: User: admin / Pass: 123456
            if (username === 'admin' && password === '123456') {
                onLogin({ username: 'admin', rank: 'Admin (Demo)' });
                return;
            }
            setError('Kết nối thất bại: ' + (err.message || 'Lỗi không xác định') + ' - Vui lòng kiểm tra lại API URL.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full bg-white/95 backdrop-blur-xl border-4 border-[#FFD4E5] p-8 rounded-[32px] shadow-2xl relative overflow-hidden">
            {/* Background Kawaii Effects - Pink Theme */}
            <div className="absolute -top-20 -left-20 w-80 h-80 bg-[#FF69B4]/20 rounded-full blur-[80px] animate-pulse pointer-events-none"></div>
            <div className="absolute bottom-10 right-10 w-60 h-60 bg-[#FFB6C1]/30 rounded-full blur-[60px] animate-pulse delay-1000 pointer-events-none"></div>

            {/* Decorative Hearts - Kawaii Pink */}
            <Heart className="absolute top-4 right-6 w-6 h-6 text-[#FF69B4] opacity-50 animate-bounce" fill="currentColor" />
            <Heart className="absolute bottom-8 left-6 w-4 h-4 text-[#FF1493] opacity-40 animate-pulse" fill="currentColor" />
            <span className="absolute top-8 left-8 text-lg opacity-40 animate-bounce">✨</span>
            <span className="absolute bottom-12 right-8 text-sm opacity-30 animate-pulse">🌸</span>

            <div className="relative z-10">
                <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-gradient-to-tr from-[#FF69B4] to-[#FF1493] rounded-[24px] mx-auto flex items-center justify-center shadow-lg mb-4 transform rotate-6 border-4 border-white">
                        <span className="text-3xl -rotate-6">💖</span>
                    </div>
                    <h1 className="text-2xl font-black text-[#4A4A4A] tracking-tight">Đăng nhập với JenJen</h1>
                    <p className="text-[#FF69B4] mt-2 text-sm font-medium">Mọi người không cần phải đăng nhập đâu nha 💕</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-[#FFE4EC] border-2 border-[#FF69B4] rounded-2xl text-[#C71585] text-sm font-bold flex items-center">
                        <span className="mr-2">⚠️</span> {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-[#FF69B4] uppercase ml-1 tracking-wide">Tài khoản</label>
                        <div className="relative group">
                            <User className="absolute left-4 top-3.5 w-5 h-5 text-[#DDA0DD] group-focus-within:text-[#FF69B4] transition-colors" />
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-2xl py-3.5 pl-12 pr-4 text-[#4A4A4A] placeholder-[#DDA0DD] focus:outline-none focus:border-[#FF69B4] focus:ring-2 focus:ring-[#FFB6C1]/30 transition-all font-medium text-base"
                                placeholder="Nhập username..."
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black text-[#FF69B4] uppercase ml-1 tracking-wide">Mật khẩu</label>
                        <div className="relative group">
                            <Lock className="absolute left-4 top-3.5 w-5 h-5 text-[#DDA0DD] group-focus-within:text-[#FF69B4] transition-colors" />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-2xl py-3.5 pl-12 pr-4 text-[#4A4A4A] placeholder-[#DDA0DD] focus:outline-none focus:border-[#FF69B4] focus:ring-2 focus:ring-[#FFB6C1]/30 transition-all font-medium text-base"
                                placeholder="••••••••"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-4 rounded-2xl font-black text-white shadow-lg flex items-center justify-center transition-all border-b-4 active:border-b-0 active:translate-y-1 ${loading
                            ? 'bg-[#DDA0DD] border-[#BA55D3] cursor-not-allowed'
                            : 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] border-[#C71585] hover:from-[#FF1493] hover:to-[#C71585] hover:scale-[1.02]'
                            }`}
                    >
                        {loading ? (
                            <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                            <>
                                💖 ĐĂNG NHẬP NGAY <ArrowRight className="w-5 h-5 ml-2" />
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <p className="text-sm text-[#BA55D3]">
                        Chưa có tài khoản? <a href="https://t.me/anhhamiu" target="_blank" rel="noreferrer" className="text-[#FF1493] font-bold cursor-pointer hover:underline">Liên hệ Admin 💌</a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
