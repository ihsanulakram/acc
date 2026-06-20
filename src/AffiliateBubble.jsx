import React, { useState, useRef, useEffect } from 'react';
import { X, Link, Copy, Loader, CheckCircle, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { API_BASE_URL } from './config';

// Clipboard helper
const copyToClipboard = async (text) => {
    try {
        if (navigator.clipboard) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch (e) { }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch (e) { return false; }
};

// Cute Chain SVG
const ChainIcon = ({ size = 28 }) => (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <ellipse cx="18" cy="24" rx="10" ry="8" fill="white" stroke="#D8B4FE" strokeWidth="3" />
        <ellipse cx="30" cy="24" rx="10" ry="8" fill="white" stroke="#D8B4FE" strokeWidth="3" />
        <circle cx="14" cy="22" r="1" fill="#6B7280" /><circle cx="18" cy="22" r="1" fill="#6B7280" />
        <circle cx="30" cy="22" r="1" fill="#6B7280" /><circle cx="34" cy="22" r="1" fill="#6B7280" />
        <path d="M14 26 Q16 28 18 26" stroke="#F9A8D4" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M30 26 Q32 28 34 26" stroke="#F9A8D4" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="20" y="20" width="8" height="8" fill="white" opacity="0.9" />
    </svg>
);

const AffiliateBubble = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [output, setOutput] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [failedLinks, setFailedLinks] = useState([]); // Track failed links
    const [showErrors, setShowErrors] = useState(false); // Toggle error list
    const popupRef = useRef(null);
    const btnRef = useRef(null);

    // Click outside to close
    useEffect(() => {
        const handler = (e) => {
            if (isOpen && popupRef.current && !popupRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [isOpen]);

    // Extract ALL types of Shopee links
    const getLinks = (t) => {
        // Multiple patterns to catch all Shopee link formats
        const patterns = [
            // Standard shopee.co.id links (products, vouchers, flash sale, search, shop, etc.)
            /https?:\/\/(?:www\.)?shopee\.vn\/[^\s"'<>)}\]]+/gi,
            // Short links - all formats
            /https?:\/\/s\.shopee\.vn\/[^\s"'<>)}\]]+/gi,
            /https?:\/\/shp\.ee\/[^\s"'<>)}\]]+/gi,
            // Country-specific short links (vn.shp.ee, my.shp.ee, sg.shp.ee, etc.)
            /https?:\/\/[a-z]{2}\.shp\.ee\/[^\s"'<>)}\]]+/gi,
            // Mobile app links
            /https?:\/\/shopee\.vn\.link\/[^\s"'<>)}\]]+/gi,
            // Affiliate portal links
            /https?:\/\/affiliate\.shopee\.vn\/[^\s"'<>)}\]]+/gi,
        ];

        const allLinks = patterns.flatMap(r => t.match(r) || []);

        // Clean up links (remove trailing punctuation, etc.)
        const cleaned = allLinks.map(link => {
            // Remove trailing punctuation that might be captured
            return link.replace(/[.,;:!?]+$/, '');
        });

        return [...new Set(cleaned)];
    };

    // Detect link type for better UI feedback
    const getLinkType = (link) => {
        if (link.includes('/product/') || link.match(/-i\.\d+\.\d+/)) return 'product';
        if (link.includes('/voucher/')) return 'voucher';
        if (link.includes('/flash_sale') || link.includes('/flash-sale')) return 'flashsale';
        if (link.includes('/shop/') || link.match(/shopee\.vn\/[\w.-]+$/)) return 'shop';
        if (link.includes('/search')) return 'search';
        if (link.includes('shp.ee/') || link.includes('s.shopee.co.id/') || link.match(/[a-z]{2}\.shp\.ee\//)) return 'shortlink';
        return 'other';
    };

    const convert = async () => {
        if (!input.trim()) return setStatus({ type: 'error', msg: 'Dán link Shopee vào ô trên nha~ 💜' });
        const links = getLinks(input);
        if (!links.length) return setStatus({ type: 'error', msg: 'Không thấy link Shopee nào cả 🥺' });

        setLoading(true);
        setFailedLinks([]);
        setShowErrors(false);
        setStatus({ type: 'info', msg: `🚀 Đang gửi ${links.length} link...` });

        try {
            // 1. Gửi tất cả links vào queue
            const queueRes = await fetch(`${API_BASE_URL}/force_queue.php`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ links })
            });
            const queueData = await queueRes.json();

            if (!queueData.queue_ids || queueData.queue_ids.length === 0) {
                setStatus({ type: 'error', msg: 'Không thể tạo queue!' });
                setLoading(false);
                return;
            }

            const queueIds = queueData.queue_ids;
            let map = {};
            let errors = [];
            const startTime = Date.now();
            const timeout = 120000; // 2 phút

            // 2. Poll kết quả
            while (Date.now() - startTime < timeout) {
                await new Promise(r => setTimeout(r, 500));

                const pollRes = await fetch(`${API_BASE_URL}/worker_api.php?action=check_batch`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ task_ids: queueIds })
                });
                const pollData = await pollRes.json();
                const tasks = pollData.tasks || [];

                let allDone = true;
                let doneCount = 0;

                tasks.forEach(task => {
                    if (task.status === 'completed' && task.short_link) {
                        map[task.original_link] = task.short_link;
                        doneCount++;
                    } else if (task.status === 'error') {
                        errors.push({ link: task.original_link, reason: task.error_msg || 'Lỗi' });
                        doneCount++;
                    } else {
                        allDone = false;
                    }
                });

                // Live update
                const percent = Math.round((doneCount / queueIds.length) * 100);
                setStatus({ type: 'info', msg: `⚡ Đang xử lý: ${doneCount}/${queueIds.length} (${percent}%)` });

                // Live preview
                let preview = input;
                Object.keys(map).forEach(k => preview = preview.replaceAll(k, map[k]));
                setOutput(preview);

                if (allDone) break;
            }

            // 3. Kết quả cuối
            let result = input;
            [...links].sort((a, b) => b.length - a.length).forEach(l => { if (map[l]) result = result.split(l).join(map[l]); });

            setOutput(result);
            setFailedLinks(errors);
            const copied = await copyToClipboard(result);

            const successCount = Object.keys(map).length;
            if (errors.length > 0) {
                setStatus({ type: 'warning', msg: `⚠️ ${successCount}/${links.length} OK${copied ? ' (Copied~)' : ''}` });
            } else {
                setStatus({ type: 'success', msg: `✅ Xong ${successCount} link! 💖${copied ? ' (Copied~)' : ''}` });
            }
        } catch (e) { setStatus({ type: 'error', msg: 'Lỗi: ' + e.message }); }
        finally { setLoading(false); }
    };

    const copy = async () => {
        const ok = await copyToClipboard(output);
        setStatus({ type: ok ? 'success' : 'error', msg: ok ? 'Đã copy rồi nè~ 💕' : 'Copy thất bại' });
    };

    return (
        <>
            {/* Bubble Button - positioned higher to avoid pagination */}
            <button ref={btnRef} onClick={() => setIsOpen(!isOpen)}
                className={`fixed bottom-16 right-6 rounded-full z-[9998] flex items-center justify-center transition-all duration-300 ${isOpen ? 'w-12 h-12 bubble-close' : 'w-16 h-16 bubble-lavender hover:scale-110'}`}>
                {isOpen ? <X className="w-5 h-5 text-white" /> : <ChainIcon size={32} />}
            </button>

            {/* Ping Animation */}
            {!isOpen && <div className="fixed bottom-16 right-6 w-16 h-16 rounded-full z-[9997] pointer-events-none"><span className="absolute inset-0 rounded-full bg-purple-300 animate-ping opacity-25"></span></div>}

            {/* Popup */}
            {isOpen && (
                <div ref={popupRef} className="fixed bottom-36 right-6 w-80 md:w-96 rounded-[28px] z-[9998] overflow-hidden popup-kawaii">
                    {/* Decorations */}
                    <div className="absolute top-2 right-6 text-lg float-heart">💕</div>
                    <div className="absolute top-3 left-8 text-sm animate-pulse text-purple-300">✨</div>
                    <div className="absolute top-14 right-3 text-xs float-heart text-purple-200">💜</div>
                    <div className="absolute bottom-32 left-3 text-base animate-pulse text-pink-200">☁️</div>
                    <div className="absolute bottom-16 right-8 text-sm text-pink-300">💗</div>

                    {/* Header */}
                    <div className="header-kawaii px-5 pt-6 pb-10 relative">
                        <div className="absolute top-1 left-2 text-lg text-white/60">☁️</div>
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <ChainIcon size={36} />
                            <h3 className="text-white font-extrabold text-xl drop-shadow">Chuyển Link</h3>
                        </div>
                        <p className="text-white/90 text-center text-sm">Dán link Shopee → Nhận link Affiliate 💜</p>
                    </div>

                    {/* Content */}
                    <div className="p-4 space-y-3 -mt-4">
                        <textarea placeholder="Dán link Shopee vào đây nha~ 🔗"
                            className="w-full h-24 p-3 rounded-2xl resize-none text-sm input-kawaii"
                            value={input} onChange={(e) => setInput(e.target.value)} />

                        <button onClick={convert} disabled={loading}
                            className="w-full py-3 rounded-2xl text-white font-bold flex items-center justify-center gap-2 btn-purple hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 transition-transform">
                            {loading ? <><Loader className="w-4 h-4 animate-spin" /> Đang xử lý...</> : <>✨ Chuyển Đổi Ngay</>}
                        </button>

                        {/* Status Message */}
                        {status.msg && (
                            <div className={`flex items-center gap-2 text-sm px-4 py-2.5 rounded-xl font-medium ${status.type === 'success' ? 'status-success' :
                                status.type === 'error' ? 'status-error' :
                                    status.type === 'warning' ? 'bg-amber-100 text-amber-700 border-2 border-amber-300' :
                                        'status-info'
                                }`}>
                                {status.type === 'success' && <CheckCircle className="w-4 h-4" />}
                                {status.type === 'error' && <AlertCircle className="w-4 h-4" />}
                                {status.type === 'warning' && <AlertCircle className="w-4 h-4" />}
                                {status.msg}
                            </div>
                        )}

                        {/* Failed Links Section */}
                        {failedLinks.length > 0 && (
                            <div className="bg-red-50 border-2 border-red-200 rounded-xl overflow-hidden">
                                <button
                                    onClick={() => setShowErrors(!showErrors)}
                                    className="w-full px-3 py-2 flex items-center justify-between text-red-600 font-bold text-sm hover:bg-red-100 transition"
                                >
                                    <span>❌ {failedLinks.length} link lỗi</span>
                                    {showErrors ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                                {showErrors && (
                                    <div className="px-3 pb-3 max-h-32 overflow-y-auto text-xs space-y-1.5">
                                        {failedLinks.map((err, idx) => (
                                            <div key={idx} className="bg-white p-2 rounded-lg border border-red-100">
                                                <div className="text-red-500 font-medium truncate">{err.link.slice(0, 50)}...</div>
                                                <div className="text-gray-500 text-[10px]">Lý do: {err.reason}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {output && (
                            <>
                                <textarea readOnly className="w-full h-24 p-3 rounded-2xl text-sm resize-none output-kawaii" value={output} />
                                <button onClick={copy} className="w-full py-2.5 rounded-2xl text-white font-bold flex items-center justify-center gap-2 btn-green hover:scale-[1.02] active:scale-[0.98] transition-transform">
                                    <Copy className="w-4 h-4" /> Copy Kết Quả 💕
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default AffiliateBubble;
