import React, { useState, useEffect } from 'react';
import { Save, Ticket, ExternalLink, Copy, Trash2, CheckCircle, ShoppingBag, AlertCircle, Zap, Code, X, Terminal, ListFilter, Pencil } from 'lucide-react';

export default function AutoSaveShopee() {
    const [voucherInput, setVoucherInput] = useState('');
    const [savedVouchers, setSavedVouchers] = useState([]);
    const [notification, setNotification] = useState(null);
    const [showScriptModal, setShowScriptModal] = useState(false);
    const [previewCodes, setPreviewCodes] = useState([]);
    const [previewLinks, setPreviewLinks] = useState([]); // Link-based vouchers
    const [saveMode, setSaveMode] = useState('auto'); // 'auto' = loc tu dong, 'manual' = thu cong khong loc

    // Load vouchers from localStorage on init
    useEffect(() => {
        const stored = localStorage.getItem('shopee_vouchers');
        if (stored) {
            setSavedVouchers(JSON.parse(stored));
        }
    }, []);

    // Save vouchers to localStorage whenever they change
    useEffect(() => {
        localStorage.setItem('shopee_vouchers', JSON.stringify(savedVouchers));
    }, [savedVouchers]);

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Danh sách các từ KHÔNG phải mã voucher (loại bỏ)
    const EXCLUDED_WORDS = new Set([
        'VND', 'VNĐ', 'HTTP', 'HTTPS', 'WWW', 'COM', 'SHOPEE', 'LAZADA',
        'TIKI', 'FACEBOOK', 'GOOGLE', 'YOUTUBE', 'ZALO', 'VIBER',
        'NGAY', 'THANG', 'NAM', 'GIO', 'PHUT', 'GIAY', 'DEN', 'HIEU',
        'CODE', 'VOUCHER', 'LINK', 'NULL', 'TRUE', 'FALSE', 'UNDEFINED',
        'GIẢM', 'GIAM', 'FREESHIP', 'FREE', 'SHIP', 'HOMNAY', 'SALE',
        'SANPHAM', 'SẢN', 'PHẨM', 'HANG', 'HÀNG', 'ĐƠN', 'DON', 'TỪ', 'TU',
        'DÙNG', 'DUNG', 'ĐƯỢC', 'DUOC', 'CHO', 'CÓ', 'CO', 'VÀ', 'VA', 'HOẶC',
        'VALID', 'INVALID', 'ERROR', 'SUCCESS', 'DATA', 'JSON', 'API',
        '2024', '2025', '2026', '0000', '1111', '1234', '4321', 'TEST'
    ]);

    // Extract voucher codes từ text/links hỗn hợp
    const extractVoucherCodes = (text) => {
        if (!text || !text.trim()) return [];

        const codes = new Set();

        // Pattern 1: Extract từ Shopee URL params
        // https://shopee.co.id/...?code=VOUCHERCODE or voucher_code=ABC
        const urlPatterns = [
            /[?&]code=([A-Z0-9]{4,25})/gi,
            /[?&]voucher_code=([A-Z0-9]{4,25})/gi,
            /[?&]promo=([A-Z0-9]{4,25})/gi,
            /[?&]promotioncode=([A-Z0-9]{4,25})/gi,
        ];

        for (const pattern of urlPatterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const code = match[1].toUpperCase();
                if (!EXCLUDED_WORDS.has(code) && code.length >= 4) {
                    codes.add(code);
                }
            }
        }

        // Pattern 2: Voucher codes thường có format ĐẶC BIỆT
        // - Bắt đầu bằng chữ, có thể có số
        // - Ví dụ: SALE50K, GIAMGIA20, VOUCHERFREE123, SPXFREE2K
        // - Thường viết HOA hoặc lẫn số ở cuối
        const voucherPattern = /\b([A-Z][A-Z0-9]{3,24})\b/g;
        let match;

        // Chuyển text về uppercase để tìm
        const upperText = text.toUpperCase();
        while ((match = voucherPattern.exec(upperText)) !== null) {
            const code = match[1];

            // Bỏ qua nếu là từ loại trừ
            if (EXCLUDED_WORDS.has(code)) continue;

            // Bỏ qua nếu chỉ toàn số
            if (/^[0-9]+$/.test(code)) continue;

            // Bỏ qua các từ quá phổ biến ít khả năng là mã
            if (code.length < 5 && !/[0-9]/.test(code)) continue;

            // Ưu tiên mã có cả chữ và số (typical voucher format)
            // Hoặc mã dài (>= 6 chars)
            if (/[0-9]/.test(code) || code.length >= 6) {
                codes.add(code);
            }
        }

        // Pattern 3: Tách theo dòng - mỗi dòng có thể là 1 mã riêng
        const lines = text.split(/[\n\r,;|]+/);
        for (const line of lines) {
            const trimmed = line.trim().toUpperCase();
            // Nếu dòng chỉ có 1 từ hợp lệ (4-25 ký tự, chữ + số)
            if (/^[A-Z][A-Z0-9]{3,24}$/.test(trimmed) && !EXCLUDED_WORDS.has(trimmed)) {
                codes.add(trimmed);
            }
        }

        return Array.from(codes);
    };

    // Extract voucher links (promotionId) từ các link Shopee
    // Link format: https://shopee.co.id/voucher/details?evcode=XXX&promotionId=123456...
    const extractVoucherLinks = (text) => {
        if (!text || !text.trim()) return [];

        const links = [];
        const seenIds = new Set();

        // Pattern: Shopee voucher detail links
        // https://shopee.co.id/voucher/details?evcode=RlNWLTEzMTI2NzY5MjQyNjQ0NDg%3D&promotionId=1312676924264448
        const voucherLinkPattern = /https?:\/\/(?:www\.)?shopee\.vn\/voucher\/details[^\s"'<>]*/gi;

        let match;
        while ((match = voucherLinkPattern.exec(text)) !== null) {
            const fullLink = match[0];

            try {
                // Extract promotionId from URL
                const urlParams = new URL(fullLink).searchParams;
                const promotionId = urlParams.get('promotionId');
                const evcode = urlParams.get('evcode');

                if (promotionId && !seenIds.has(promotionId)) {
                    seenIds.add(promotionId);

                    // Decode evcode to get display name
                    let displayName = `Link #${promotionId.slice(-6)}`;
                    if (evcode) {
                        try {
                            const decoded = atob(decodeURIComponent(evcode));
                            if (decoded && decoded.length > 3) {
                                displayName = decoded;
                            }
                        } catch (e) { /* ignore decode errors */ }
                    }

                    links.push({
                        promotionId: promotionId,
                        displayName: displayName,
                        fullLink: fullLink,
                        signature: urlParams.get('signature') || '',
                        evcode: evcode || ''
                    });
                }
            } catch (e) {
                // Invalid URL, skip
            }
        }

        return links;
    };

    // Update preview khi input thay đổi
    const handleInputChange = (e) => {
        const text = e.target.value;
        setVoucherInput(text);

        if (saveMode === 'manual') {
            setPreviewCodes([]);
            setPreviewLinks([]);
            return;
        }

        // Extract cả codes và links
        const extractedCodes = extractVoucherCodes(text);
        const extractedLinks = extractVoucherLinks(text);

        setPreviewCodes(extractedCodes);
        setPreviewLinks(extractedLinks);
    };

    const handleAddVoucher = (e) => {
        e.preventDefault();
        if (!voucherInput.trim()) return;

        // Lọc trùng với danh sách đã có
        const existingCodes = new Set(savedVouchers.filter(v => v.type === 'code' || !v.type).map(v => v.code));
        const existingPromotionIds = new Set(savedVouchers.filter(v => v.type === 'link').map(v => v.promotionId));

        let newCodeVouchers = [];
        let newLinkVouchers = [];
        let duplicateCodeCount = 0;
        let duplicateLinkCount = 0;

        if (saveMode === 'manual') {
            // MODE MANUAL: Không lọc, mỗi dòng là 1 mã
            const lines = voucherInput.split(/[\r\n]+/).map(l => l.trim()).filter(l => l.length > 0);
            const rawCodes = [];
            for (const line of lines) {
                const parts = line.split(/[\s,;|]+/).filter(p => p.trim().length > 0);
                for (const part of parts) {
                    const trimmed = part.trim();
                    if (trimmed.length > 0) rawCodes.push(trimmed);
                }
            }

            for (const rawCode of rawCodes) {
                if (existingCodes.has(rawCode)) {
                    duplicateCodeCount++;
                } else {
                    existingCodes.add(rawCode);
                    newCodeVouchers.push({
                        id: Date.now() + Math.random(),
                        type: 'code',
                        code: rawCode,
                        createdAt: new Date().toLocaleString('vi-VN'),
                        status: 'pending',
                        isManual: true
                    });
                }
            }
        } else {
            // MODE AUTO: Dùng logic lọc cũ
            const extractedCodes = extractVoucherCodes(voucherInput);
            const extractedLinks = extractVoucherLinks(voucherInput);

            if (extractedCodes.length === 0 && extractedLinks.length === 0) {
                showNotification('Không tìm thấy mã voucher hoặc link hợp lệ nào!', 'error');
                return;
            }

            const newCodes = extractedCodes.filter(code => !existingCodes.has(code));
            const newLinks = extractedLinks.filter(link => !existingPromotionIds.has(link.promotionId));

            duplicateCodeCount = extractedCodes.length - newCodes.length;
            duplicateLinkCount = extractedLinks.length - newLinks.length;

            if (newCodes.length === 0 && newLinks.length === 0) {
                showNotification(`Tất cả mã/link đã có trong danh sách!`, 'error');
                return;
            }

            newCodeVouchers = newCodes.map((code, index) => ({
                id: Date.now() + index,
                type: 'code',
                code: code,
                createdAt: new Date().toLocaleString('vi-VN'),
                status: 'pending'
            }));

            newLinkVouchers = newLinks.map((link, index) => ({
                id: Date.now() + 1000 + index,
                type: 'link',
                code: link.displayName,
                promotionId: link.promotionId,
                fullLink: link.fullLink,
                signature: link.signature,
                evcode: link.evcode,
                createdAt: new Date().toLocaleString('vi-VN'),
                status: 'pending'
            }));
        }

        const totalDuplicates = duplicateCodeCount + duplicateLinkCount;
        if (newCodeVouchers.length === 0 && newLinkVouchers.length === 0) {
            showNotification(`Tất cả mã/link đã có trong danh sách!`, 'error');
            return;
        }

        setSavedVouchers([...newCodeVouchers, ...newLinkVouchers, ...savedVouchers]);
        setVoucherInput('');
        setPreviewCodes([]);
        setPreviewLinks([]);

        let messages = [];
        if (newCodeVouchers.length > 0) messages.push(`${newCodeVouchers.length} mã`);
        if (newLinkVouchers.length > 0) messages.push(`${newLinkVouchers.length} link`);

        let message = saveMode === 'manual'
            ? `Đã tạo ${newCodeVouchers.length} mã (không lọc)!`
            : `Đã thêm ${messages.join(' + ')}!`;
        if (totalDuplicates > 0) {
            message += ` (${totalDuplicates} bị trùng)`;
        }
        showNotification(message);
    };

    const handleDelete = (id) => {
        setSavedVouchers(savedVouchers.filter(v => v.id !== id));
        showNotification('Đã xóa mã khỏi danh sách.', 'info');
    };

    const copyToClipboard = (text) => {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            showNotification(`Đã copy: ${text.substring(0, 20)}...`);
        } catch (err) {
            console.error('Không thể copy', err);
        }
        document.body.removeChild(textArea);
    };

    // Generate the automation script - handles both code and link-based vouchers
    const generateAutoScript = () => {
        const codeVouchers = savedVouchers.filter(v => v.type === 'code' || !v.type);
        const linkVouchers = savedVouchers.filter(v => v.type === 'link');

        const codes = codeVouchers.map(v => v.code);
        // For link vouchers, we need full data including signature
        const linkVoucherData = linkVouchers.map(v => ({
            promotionId: v.promotionId,
            signature: v.signature || '',
            evcode: v.evcode || ''
        }));

        // Build script as array of lines to avoid template literal issues
        const lines = [
            '// --- SCRIPT AUTO LUU MA SHOPEE (Ho tro ca Ma va Link/Banner) ---',
            '// Copy doan nay va dan vao Console (F12) tren trang shopee.co.id',
            '(async function() {',
            `  const codes = ${JSON.stringify(codes)};`,
            `  const linkVouchers = ${JSON.stringify(linkVoucherData)};`,
            '  const totalItems = codes.length + linkVouchers.length;',
            '  console.log("%c BAT DAU LUU " + totalItems + " MA/LINK...", "color: orange; font-size: 20px; font-weight: bold;");',
            '  if (codes.length > 0) console.log("%c Ma voucher: " + codes.length, "color: #3498db; font-size: 14px;");',
            '  if (linkVouchers.length > 0) console.log("%c Link/Banner voucher: " + linkVouchers.length, "color: #9b59b6; font-size: 14px;");',
            '  ',
            '  const getCookie = (name) => {',
            '    const value = "; " + document.cookie;',
            '    const parts = value.split("; " + name + "=");',
            '    if (parts.length === 2) return parts.pop().split(";").shift();',
            '    return "";',
            '  };',
            '  ',
            '  const csrftoken = getCookie("csrftoken");',
            '  let successCount = 0;',
            '  let failCount = 0;',
            '  ',
            '  // LUU BANG MA CODE',
            '  for (const code of codes) {',
            '    try {',
            '      const response = await fetch("https://shopee.co.id/api/v2/voucher_wallet/save_voucher", {',
            '        method: "POST",',
            '        headers: { "Content-Type": "application/json", "x-csrftoken": csrftoken },',
            '        body: JSON.stringify({ voucher_code: code })',
            '      });',
            '      const data = await response.json();',
            '      if (data.error) {',
            '        console.log("%c [MA] " + code + ": " + (data.error_msg || "Loi"), "color: red");',
            '        failCount++;',
            '      } else {',
            '        console.log("%c [MA] Da luu " + code, "color: green; font-weight: bold");',
            '        successCount++;',
            '      }',
            '    } catch (e) {',
            '      console.log("%c [MA] Loi mang: " + code, "color: red");',
            '      failCount++;',
            '    }',
            '    await new Promise(r => setTimeout(r, 500));',
            '  }',
            '  ',
            '  // LUU BANG LINK/BANNER (promotionId + signature)',
            '  for (const v of linkVouchers) {',
            '    try {',
            '      const body = { promotionid: parseInt(v.promotionId) };',
            '      if (v.signature) body.signature = v.signature;',
            '      if (v.evcode) body.voucher_code = v.evcode;',
            '      const response = await fetch("https://shopee.co.id/api/v2/voucher_wallet/save_voucher", {',
            '        method: "POST",',
            '        headers: { "Content-Type": "application/json", "x-csrftoken": csrftoken },',
            '        body: JSON.stringify(body)',
            '      });',
            '      const data = await response.json();',
            '      if (data.error) {',
            '        console.log("%c [LINK] ID " + v.promotionId + ": " + (data.error_msg || JSON.stringify(data)), "color: red");',
            '        failCount++;',
            '      } else {',
            '        console.log("%c [LINK] Da luu: " + v.promotionId, "color: #9b59b6; font-weight: bold");',
            '        successCount++;',
            '      }',
            '    } catch (e) {',
            '      console.log("%c [LINK] Loi mang: " + v.promotionId + " - " + e.message, "color: red");',
            '      failCount++;',
            '    }',
            '    await new Promise(r => setTimeout(r, 500));',
            '  }',
            '  ',
            '  console.log("%c" + "=".repeat(50), "color: gray");',
            '  console.log("%c HOAN TAT! Thanh cong: " + successCount + "/" + totalItems + " | That bai: " + failCount, successCount === totalItems ? "color: green; font-size: 16px; font-weight: bold" : "color: orange; font-size: 16px; font-weight: bold");',
            '  alert("Da chay xong! Luu thanh cong: " + successCount + "/" + totalItems + " - That bai: " + failCount);',
            '})();'
        ];

        return lines.join('\n');
    };

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
            {/* Header */}
            <header className="bg-orange-600 text-white p-4 shadow-md sticky top-0 z-10">
                <div className="max-w-md mx-auto flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <Zap className="w-6 h-6 text-yellow-300" />
                        <h1 className="text-xl font-bold">Auto Save Shopee</h1>
                    </div>
                    <button
                        onClick={() => setShowScriptModal(true)}
                        className="text-xs bg-white text-orange-600 px-3 py-1.5 rounded-full font-bold shadow-sm hover:bg-orange-50 transition-colors flex items-center"
                    >
                        <Code className="w-3 h-3 mr-1" />
                        Lấy Script Auto
                    </button>
                </div>
            </header>

            {/* Mode Toggle */}
            <div className="max-w-md mx-auto px-4 pt-4">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1 flex">
                    <button
                        onClick={() => setSaveMode('auto')}
                        className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                            saveMode === 'auto'
                                ? 'bg-orange-500 text-white shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <ListFilter className="w-4 h-4" />
                        Tự Động Lọc
                    </button>
                    <button
                        onClick={() => setSaveMode('manual')}
                        className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                            saveMode === 'manual'
                                ? 'bg-orange-500 text-white shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <Pencil className="w-4 h-4" />
                        Thủ Công - Không Lọc
                    </button>
                </div>
            </div>

            <main className="max-w-md mx-auto p-4 space-y-6">

                {/* Input Section */}
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h2 className="text-lg font-semibold mb-3 flex items-center text-gray-700">
                        <Ticket className="w-5 h-5 mr-2 text-orange-500" />
                        Bước 1: Nhập danh sách mã
                        {saveMode === 'manual' && (
                            <span className="ml-auto text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">
                                KHÔNG LỌC
                            </span>
                        )}
                    </h2>
                    <form onSubmit={handleAddVoucher} className="space-y-3">
                        <div className="relative">
                            {saveMode === 'auto' ? (
                                <textarea
                                    value={voucherInput}
                                    onChange={handleInputChange}
                                    placeholder={`Paste nhiều mã/link cùng lúc, ví dụ:
SALE1212
VOUCHER50K
https://shopee.co.id/voucher/details?promotionId=123...
Hoặc: "Dùng mã GIAMGIA20 cho đơn 100k"`}
                                    rows={5}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none font-mono text-sm transition-all resize-none"
                                />
                            ) : (
                                <textarea
                                    value={voucherInput}
                                    onChange={(e) => setVoucherInput(e.target.value)}
                                    placeholder={`Pase mã vào đây (mỗi dòng 1 mã).
KHÔNG lọc - gửi mã nào tạo mã đó.

Ví dụ:
SALE1212
GIAMGIA50K
VOUCHER
ABC123
 qualquer coisa`}
                                    rows={5}
                                    className="w-full p-3 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none font-mono text-sm transition-all resize-none bg-red-50"
                                />
                            )}
                        </div>

                        {/* Preview extracted codes - CHỈ HIỂN THỊ Ở MODE AUTO */}
                        {saveMode === 'auto' && previewCodes.length > 0 && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                <div className="text-sm text-green-700 font-medium mb-2">
                                    📝 Phát hiện {previewCodes.length} mã:
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {previewCodes.slice(0, 10).map((code, idx) => (
                                        <span
                                            key={idx}
                                            className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-mono"
                                        >
                                            {code}
                                        </span>
                                    ))}
                                    {previewCodes.length > 10 && (
                                        <span className="text-green-600 text-xs">+{previewCodes.length - 10} mã khác...</span>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Preview extracted links - CHỈ HIỂN THỊ Ở MODE AUTO */}
                        {saveMode === 'auto' && previewLinks.length > 0 && (
                            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                                <div className="text-sm text-purple-700 font-medium mb-2">
                                    🔗 Phát hiện {previewLinks.length} link voucher:
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {previewLinks.slice(0, 5).map((link, idx) => (
                                        <span
                                            key={idx}
                                            className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-xs font-mono"
                                        >
                                            {link.displayName}
                                        </span>
                                    ))}
                                    {previewLinks.length > 5 && (
                                        <span className="text-purple-600 text-xs">+{previewLinks.length - 5} link khác...</span>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Preview mode MANUAL - show raw lines */}
                        {saveMode === 'manual' && voucherInput.trim() && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                <div className="text-sm text-red-700 font-medium mb-2">
                                    📋 Danh sách sẽ tạo (không lọc):
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {voucherInput.split(/[\r\n]+/).filter(l => l.trim()).slice(0, 15).map((line, idx) => (
                                        <span
                                            key={idx}
                                            className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-xs font-mono"
                                        >
                                            {line.trim().substring(0, 20)}{line.trim().length > 20 ? '...' : ''}
                                        </span>
                                    ))}
                                    {voucherInput.split(/[\r\n]+/).filter(l => l.trim()).length > 15 && (
                                        <span className="text-red-600 text-xs">
                                            +{voucherInput.split(/[\r\n]+/).filter(l => l.trim()).length - 15} mã khác...
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={!voucherInput.trim()}
                            className={`w-full font-bold py-3 px-4 rounded-lg flex items-center justify-center transition-colors active:scale-95 transform ${
                                saveMode === 'manual'
                                    ? 'bg-red-500 hover:bg-red-600 disabled:bg-gray-300 text-white'
                                    : 'bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white'
                            }`}
                        >
                            <Save className="w-5 h-5 mr-2" />
                            {saveMode === 'manual' ? (
                                <>Tạo Tất Cả Mã (Không Lọc)</>
                            ) : (
                                <>Thêm Vào List</>
                            )}
                        </button>
                    </form>
                </section>

                {/* Action Button Section */}
                {savedVouchers.length > 0 && (
                    <section className="bg-gradient-to-r from-blue-600 to-indigo-700 p-5 rounded-xl shadow-lg text-white">
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="font-bold text-lg flex items-center mb-1">
                                    <Terminal className="w-5 h-5 mr-2" />
                                    Bước 2: Chạy Auto
                                </h3>
                                <p className="text-blue-100 text-sm mb-4">
                                    Dùng script này để lưu tất cả {savedVouchers.length} mã cùng lúc trên Shopee.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowScriptModal(true)}
                            className="w-full bg-white text-blue-700 hover:bg-blue-50 font-bold py-3 px-4 rounded-lg flex items-center justify-center shadow-md transition-all active:scale-95"
                        >
                            <Zap className="w-5 h-5 mr-2 text-yellow-500" />
                            Tạo Script Lưu Tự Động
                        </button>
                    </section>
                )}

                {/* List Section */}
                <section>
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-gray-600 font-medium">
                            Danh sách chờ ({savedVouchers.length})
                            {savedVouchers.filter(v => v.type === 'link').length > 0 && (
                                <span className="text-purple-500 text-xs ml-2">
                                    ({savedVouchers.filter(v => v.type === 'link').length} link)
                                </span>
                            )}
                            {savedVouchers.filter(v => v.isManual).length > 0 && (
                                <span className="text-red-500 text-xs ml-2">
                                    ({savedVouchers.filter(v => v.isManual).length} thủ công)
                                </span>
                            )}
                        </h3>
                        {savedVouchers.length > 0 && (
                            <button
                                onClick={() => {
                                    if (confirm('Bạn có chắc muốn xóa tất cả?')) setSavedVouchers([]);
                                }}
                                className="text-xs text-red-500 hover:underline"
                            >
                                Xóa tất cả
                            </button>
                        )}
                    </div>

                    <div className="space-y-3">
                        {savedVouchers.map((voucher) => (
                            <div
                                key={voucher.id}
                                className={`bg-white p-3 rounded-xl shadow-sm border-l-4 flex justify-between items-center ${voucher.type === 'link'
                                    ? 'border-l-purple-500'
                                    : voucher.isManual
                                        ? 'border-l-red-500'
                                        : 'border-l-green-500'
                                    }`}
                            >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                    {voucher.type === 'link' ? (
                                        <span className="bg-purple-100 text-purple-700 text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0">
                                            LINK
                                        </span>
                                    ) : voucher.isManual ? (
                                        <span className="bg-red-100 text-red-700 text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0">
                                            TC
                                        </span>
                                    ) : (
                                        <span className="bg-green-100 text-green-700 text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0">
                                            MÃ
                                        </span>
                                    )}
                                    <span className="font-mono text-sm sm:text-base font-bold text-gray-700 truncate select-all">
                                        {voucher.code}
                                    </span>
                                </div>
                                <button
                                    onClick={() => handleDelete(voucher.id)}
                                    className="text-gray-400 hover:text-red-500 p-2 shrink-0"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                        {savedVouchers.length === 0 && (
                            <div className="text-center text-gray-400 italic text-sm">Chưa có mã nào</div>
                        )}
                    </div>
                </section>
            </main>

            {/* Script Modal */}
            {showScriptModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-4 bg-gray-100 border-b flex justify-between items-center">
                            <h3 className="font-bold text-lg flex items-center text-gray-800">
                                <Terminal className="w-5 h-5 mr-2 text-blue-600" />
                                Script Auto Lưu Mã
                            </h3>
                            <button onClick={() => setShowScriptModal(false)} className="text-gray-500 hover:text-red-500">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto">
                            <div className="mb-4 bg-yellow-50 text-yellow-800 p-3 rounded-lg text-sm border border-yellow-200">
                                <strong>Hướng dẫn (Chỉ làm trên máy tính):</strong>
                                <ol className="list-decimal ml-5 mt-1 space-y-1">
                                    <li>Nhấn nút <strong>Copy Script</strong> bên dưới.</li>
                                    <li>Mở trang <a href="https://shopee.co.id" target="_blank" className="underline text-blue-600">shopee.co.id</a> (Đã đăng nhập).</li>
                                    <li>Nhấn phím <strong>F12</strong> (hoặc Fn+F12) để mở Developer Tools.</li>
                                    <li>Chọn tab <strong>Console</strong>.</li>
                                    <li>Dán (Ctrl+V) đoạn mã và nhấn <strong>Enter</strong>.</li>
                                </ol>
                            </div>

                            <div className="relative group">
                                <pre className="bg-gray-800 text-green-400 p-4 rounded-lg text-xs font-mono overflow-x-auto whitespace-pre-wrap max-h-64 border border-gray-700">
                                    {generateAutoScript()}
                                </pre>
                                <button
                                    onClick={() => copyToClipboard(generateAutoScript())}
                                    className="absolute top-2 right-2 bg-white text-gray-800 px-3 py-1 rounded shadow-sm text-xs font-bold hover:bg-gray-200 transition-colors flex items-center"
                                >
                                    <Copy className="w-3 h-3 mr-1" />
                                    Copy
                                </button>
                            </div>
                        </div>

                        <div className="p-4 border-t bg-gray-50 flex justify-end">
                            <button
                                onClick={() => copyToClipboard(generateAutoScript())}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg flex items-center"
                            >
                                <Copy className="w-4 h-4 mr-2" />
                                Copy Script & Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Notification Toast */}
            {notification && (
                <div className={`fixed bottom-4 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-full shadow-lg text-white text-sm font-medium animate-bounce transition-all z-[60] flex items-center ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-600'
                    }`}>
                    {notification.type === 'success' && <CheckCircle className="w-4 h-4 mr-2" />}
                    {notification.message}
                </div>
            )}
        </div>
    );
}
