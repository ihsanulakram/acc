import React, { useState, useRef, useEffect } from 'react';
import { Search, AlertCircle, CheckCircle, ShoppingBag, Loader, Copy, FileJson, Link, Tag, Sparkles, X, Terminal, Plus, Trash2, Upload, Download, Database, Save, Edit3, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from './config';

const ShopeeVoucherTool = () => {
    const [activeTab, setActiveTab] = useState('database');
    const [productLink, setProductLink] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [allVouchers, setAllVouchers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);
    const [shopeeVouchers, setShopeeVouchers] = useState([]);
    const [shopVouchers, setShopVouchers] = useState([]);
    const [productInfo, setProductInfo] = useState(null);
    const [manualCode, setManualCode] = useState('');
    const [manualDiscount, setManualDiscount] = useState('');
    const [manualMinSpend, setManualMinSpend] = useState('');
    const [manualShopId, setManualShopId] = useState('');
    const [manualType, setManualType] = useState('platform');
    const [manualSource, setManualSource] = useState('shopee');
    const [importedFiles, setImportedFiles] = useState([]);
    const [viewingFile, setViewingFile] = useState(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        loadVouchersFromDB();
        loadImportedFiles();
    }, []);

    useEffect(() => {
        if (successMessage || error) {
            const timer = setTimeout(() => {
                setSuccessMessage('');
                setError('');
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [successMessage, error]);

    const loadVouchersFromDB = async () => {
        try {
            setLoading(true);
            const url = searchTerm
                ? `${API_BASE_URL}/voucher_files.php?action=get_all_vouchers&search=${encodeURIComponent(searchTerm)}`
                : `${API_BASE_URL}/voucher_files.php?action=get_all_vouchers`;
            const response = await fetch(url);
            const data = await response.json();
            if (data.success && data.vouchers) {
                setAllVouchers(data.vouchers);
            }
        } catch (err) {
            setError('Lỗi kết nối database');
        } finally {
            setLoading(false);
        }
    };

    const saveVouchersToDB = async (vouchersToSave, fileId = null) => {
        try {
            setLoading(true);
            const payload = { vouchers: vouchersToSave };
            if (fileId) payload.file_id = fileId;
            const response = await fetch(`${API_BASE_URL}/save_vouchers.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (data.success) {
                setSuccessMessage(`✅ Đã lưu ${data.saved} mã mới, cập nhật ${data.updated} mã!`);
                loadVouchersFromDB();
            } else {
                setError('Lỗi lưu database');
            }
        } catch (err) {
            setError('Lỗi kết nối database');
        } finally {
            setLoading(false);
        }
    };

    const loadImportedFiles = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/voucher_files.php?action=list`);
            const data = await response.json();
            if (data.success && data.files) {
                setImportedFiles(data.files);
            }
        } catch (err) {
            console.error('Failed to load files:', err);
        }
    };

    const deleteImportedFile = async (id, voucherCount) => {
        if (!confirm(`Xóa file này và ${voucherCount || 0} mã voucher liên quan?`)) return;
        try {
            const response = await fetch(`${API_BASE_URL}/voucher_files.php?action=delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id })
            });
            const data = await response.json();
            if (data.success) {
                setSuccessMessage(`✅ Đã xóa file và ${data.vouchers_deleted || 0} mã!`);
                loadImportedFiles();
                loadVouchersFromDB();
                if (viewingFile?.id === id) setViewingFile(null);
            }
        } catch (err) {
            setError('Lỗi xóa file');
        }
    };

    const viewImportedFile = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/voucher_files.php?action=view&id=${id}`);
            const data = await response.json();
            if (data.success && data.file) {
                setViewingFile(data.file);
            }
        } catch (err) {
            setError('Lỗi xem file');
        }
    };

    const updateVoucher = async (id, updates) => {
        try {
            const response = await fetch(`${API_BASE_URL}/update_voucher.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, ...updates })
            });
            const data = await response.json();
            if (data.success) {
                setSuccessMessage('✅ Đã cập nhật!');
                setEditingId(null);
                loadVouchersFromDB();
            } else {
                setError('Lỗi cập nhật: ' + data.message);
            }
        } catch (err) {
            setError('Lỗi kết nối');
        }
    };

    const deleteVoucher = async (code) => {
        if (!confirm(`Xóa mã ${code}?`)) return;
        try {
            const response = await fetch(`${API_BASE_URL}/delete_voucher.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            });
            const data = await response.json();
            if (data.success) {
                setSuccessMessage('✅ Đã xóa!');
                loadVouchersFromDB();
            }
        } catch (err) {
            setError('Lỗi xóa');
        }
    };

    const deleteSelected = async () => {
        if (selectedIds.length === 0) return;
        if (!confirm(`Xóa ${selectedIds.length} mã đã chọn?`)) return;
        for (const id of selectedIds) {
            const voucher = allVouchers.find(v => v.id === id);
            if (voucher) await deleteVoucher(voucher.code);
        }
        setSelectedIds([]);
    };

    const checkApplicable = async () => {
        if (!productLink.trim()) {
            setError('Vui lòng nhập link sản phẩm');
            return;
        }
        try {
            setLoading(true);
            setShopeeVouchers([]);
            setShopVouchers([]);
            setProductInfo(null);
            setError('');
            const url = `${API_BASE_URL}/check_applicable.php?product_link=${encodeURIComponent(productLink)}`;
            const response = await fetch(url);
            const text = await response.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (parseErr) {
                setError('Lỗi parse JSON: ' + text.substring(0, 200));
                return;
            }
            if (data.success) {
                setShopeeVouchers(data.shopee_vouchers || []);
                setShopVouchers(data.shop_vouchers || []);
                setProductInfo(data.product_info);
                if (data.total === 0) {
                    setSuccessMessage(`Đã parse shop_id: ${data.product_info?.shop_id}. Chưa có mã trong DB cho shop này.`);
                } else {
                    setSuccessMessage(`Tìm thấy ${data.total_shopee || 0} mã Shopee + ${data.total_shop || 0} mã Shop!`);
                }
            } else {
                setError(data.message || 'Lỗi không xác định từ API');
            }
        } catch (err) {
            setError('Lỗi kết nối API: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const formatVND = (amount) => {
        if (!amount || amount == 0) return '0đ';
        const num = parseInt(amount);
        if (num >= 1000000) return `${(num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1)}tr`;
        if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
        return `${num}đ`;
    };

    const parseDiscount = (v) => {
        if (v.discount && typeof v.discount === 'string' && (v.discount.includes('%') || v.discount.includes('K'))) {
            return v.discount;
        }
        if (v.discount_percentage || v.reward_type == 2 || (v.discount_value && v.discount_value <= 100 && !v.discount_amount)) {
            const percent = v.discount_percentage || v.discount_value || 0;
            let result = `Giảm ${percent}%`;
            const maxCap = v.max_price || v.max_discount || v.discount_cap || 0;
            if (maxCap && parseInt(maxCap) > 0) result += ` (max ${formatVND(maxCap)})`;
            return result;
        }
        if (v.discount_amount || (v.discount_value && parseInt(v.discount_value) > 100)) {
            return `Giảm ${formatVND(v.discount_amount || v.discount_value)}`;
        }
        if (v.reward_type == 3) return `Hoàn ${v.discount_value || v.coin_percentage || 0}% xu`;
        if (v.discount) return String(v.discount);
        return 'Không rõ';
    };

    const parseMinSpend = (v) => {
        if (v.min_spend && typeof v.min_spend === 'string' && (v.min_spend.includes('K') || v.min_spend.includes('tr'))) {
            return v.min_spend;
        }
        const minValue = v.min_basket_price || v.min_spend || v.min_order || v.min_amount || 0;
        return formatVND(minValue);
    };

    const parseVoucherType = (v) => {
        if (v.voucher_type && typeof v.voucher_type === 'string') {
            const validTypes = ['platform', 'shop', 'product', 'xtra', 'freeship', 'category', 'bank', 'live', 'follow'];
            if (validTypes.includes(v.voucher_type)) return v.voucher_type;
        }
        const typeCode = parseInt(v.voucher_type) || parseInt(v.type) || 0;
        if (typeCode === 1) return 'shop';
        if (typeCode === 2) return 'product';
        const shopId = v.shop_id || v.shopid || v.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0') return 'shop';
        return 'platform';
    };

    const parseVoucherSource = (v) => {
        if (v.voucher_source === 'seller' || v.voucher_source === 'shopee') return v.voucher_source;
        const typeCode = parseInt(v.voucher_type) || parseInt(v.type) || 0;
        if (typeCode === 1 || typeCode === 2) return 'seller';
        const shopId = v.shop_id || v.shopid || v.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0') return 'seller';
        return 'shopee';
    };

    const parseRewardType = (v) => {
        if (v.reward_type_label) return v.reward_type_label;
        const rt = v.reward_type;
        if (rt == 1) return 'Giảm tiền';
        if (rt == 2) return 'Giảm %';
        if (rt == 3) return 'Hoàn xu';
        return v.reward_type || '';
    };

    const handleFileImport = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const jsonData = JSON.parse(e.target.result);
                let vouchers = [];
                if (Array.isArray(jsonData)) vouchers = jsonData;
                else if (jsonData.vouchers) vouchers = jsonData.vouchers;
                else if (jsonData.data?.vouchers) vouchers = jsonData.data.vouchers;
                else if (jsonData.data) vouchers = Array.isArray(jsonData.data) ? jsonData.data : [jsonData.data];
                else vouchers = [jsonData];

                const formattedVouchers = vouchers.map(v => ({
                    code: v.code || v.voucher_code || v.promotionid || '',
                    discount: parseDiscount(v),
                    min_spend: parseMinSpend(v),
                    reward_type: parseRewardType(v),
                    source: 'Import JSON',
                    shop_id: v.shop_id || v.shopid || v.shop_idz || '',
                    voucher_type: parseVoucherType(v),
                    voucher_source: parseVoucherSource(v),
                    category_id: v.category_id || v.category || '',
                    expires_at: v.end_time ? new Date(v.end_time * 1000).toISOString() : null
                })).filter(v => v.code);

                if (formattedVouchers.length > 0) {
                    const fileResponse = await fetch(`${API_BASE_URL}/voucher_files.php?action=save`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            filename: file.name,
                            content: formattedVouchers,
                            voucher_count: formattedVouchers.length
                        })
                    });
                    const fileData = await fileResponse.json();
                    if (fileData.success && fileData.file_id) {
                        await saveVouchersToDB(formattedVouchers, fileData.file_id);
                        loadImportedFiles();
                        setSuccessMessage(`✅ Đã import ${formattedVouchers.length} mã từ file ${file.name}!`);
                    } else {
                        setError('Lỗi lưu file: ' + (fileData.message || ''));
                    }
                } else {
                    setError('Không tìm thấy mã voucher trong file');
                }
            } catch (err) {
                setError('File JSON không hợp lệ: ' + err.message);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    };

    const handleAddManual = () => {
        if (!manualCode.trim()) {
            setError('Vui lòng nhập mã voucher');
            return;
        }
        const voucher = {
            code: manualCode.toUpperCase(),
            discount: manualDiscount || 'Không rõ',
            min_spend: manualMinSpend || '0đ',
            source: 'Nhập tay',
            shop_id: manualShopId,
            voucher_type: manualType,
            voucher_source: manualSource
        };
        saveVouchersToDB([voucher]);
        setManualCode('');
        setManualDiscount('');
        setManualMinSpend('');
        setManualShopId('');
    };

    const startEdit = (voucher) => {
        setEditingId(voucher.id);
        setEditForm({
            code: voucher.code,
            discount: voucher.discount,
            min_spend: voucher.min_spend,
            shop_id: voucher.shop_id || '',
            voucher_type: voucher.voucher_type || 'platform'
        });
    };

    const saveEdit = () => {
        if (editingId) updateVoucher(editingId, editForm);
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setSuccessMessage('Đã copy!');
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const selectAll = () => {
        if (selectedIds.length === allVouchers.length) setSelectedIds([]);
        else setSelectedIds(allVouchers.map(v => v.id));
    };

    const voucherScript = `(function(){
    console.clear();
    console.log('%c🎫 VOUCHER HUNTER v10.0 ULTRA','color:#fff;background:linear-gradient(135deg,#673AB7,#E91E63);padding:20px;font-size:20px;border-radius:10px;font-weight:bold');
    var allVouchers = [];
    var _fetch = window.fetch;
    window.fetch = function(url, options) {
        return _fetch.apply(this, arguments).then(function(response) {
            var urlStr = String(url);
            if (urlStr.includes('voucher') || urlStr.includes('promotion') || urlStr.includes('reward') || urlStr.includes('fsv')) {
                response.clone().text().then(function(text) {
                    try { var data = JSON.parse(text); extractVouchers(data, 'FETCH'); } catch(e) {}
                });
            }
            return response;
        });
    };
    function formatVND(val) {
        if (!val || val == 0) return '0d';
        var amt = parseInt(val);
        if (amt >= 1000000) return (amt/1000000).toFixed(amt % 1000000 === 0 ? 0 : 1) + 'tr';
        if (amt >= 1000) return Math.floor(amt/1000) + 'K';
        return amt + 'd';
    }
    function formatDiscount(obj) {
        if (obj.discount_percentage || obj.reward_type == 2 || (obj.discount_value && obj.discount_value <= 100 && !obj.discount_amount)) {
            var pct = obj.discount_percentage || obj.discount_value || 0;
            var result = 'Giam ' + pct + '%';
            var maxCap = obj.max_price || obj.max_discount || obj.discount_cap || 0;
            if (maxCap && parseInt(maxCap) > 0) result += ' (max ' + formatVND(maxCap) + ')';
            return result;
        }
        if (obj.discount_amount || (obj.discount_value && parseInt(obj.discount_value) > 100)) {
            return 'Giam ' + formatVND(obj.discount_amount || obj.discount_value);
        }
        if (obj.reward_type == 3) return 'Hoan ' + (obj.discount_value || obj.coin_percentage || 0) + '% xu';
        if (obj.is_free_shipping || obj.fsv || obj.free_shipping) return 'Freeship';
        return obj.discount || 'N/A';
    }
    function formatMinSpend(obj) {
        var val = obj.min_basket_price || obj.min_spend || obj.min_order || 0;
        return formatVND(val);
    }
    function detectVoucherType(obj) {
        var name = String(obj.voucher_name || obj.name || obj.title || '').toLowerCase();
        var label = String(obj.icon_label || obj.label || obj.voucher_label || '').toLowerCase();
        var code = String(obj.voucher_code || obj.code || '').toUpperCase();
        if (obj.is_free_shipping || obj.fsv || name.includes('freeship') || code.includes('FS')) return 'freeship';
        if (name.includes('xtra') || label.includes('xtra') || code.includes('XTRA')) return 'xtra';
        if (name.includes('bank') || name.includes('visa') || name.includes('momo') || name.includes('zalopay')) return 'bank';
        if (obj.display_channel_list && obj.display_channel_list.includes(4)) return 'live';
        if (name.includes('live') || name.includes('stream')) return 'live';
        if (name.includes('follow') || name.includes('theo dõi')) return 'follow';
        if (obj.category_id || obj.catid) return 'category';
        if (parseInt(obj.voucher_type) === 2 || parseInt(obj.type) === 2) return 'product';
        if (obj.item_id_list && obj.item_id_list.length > 0) return 'product';
        if (parseInt(obj.voucher_type) === 1 || parseInt(obj.type) === 1) return 'shop';
        var shopId = obj.shop_id || obj.shopid || obj.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0') return 'shop';
        if (obj.reward_type == 3 || name.includes('xu') || name.includes('coin')) return 'cashback';
        return 'platform';
    }
    function detectVoucherSource(obj) {
        var vType = detectVoucherType(obj);
        if (['shop', 'product', 'live', 'follow'].includes(vType)) return 'seller';
        var shopId = obj.shop_id || obj.shopid || obj.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0') return 'seller';
        return 'shopee';
    }
    function getTypeLabel(vType) {
        var labels = {
            'platform': '🏷️ Toàn sàn', 'shop': '🏪 Mã Shop', 'product': '📦 Mã SP',
            'freeship': '🚛 Freeship', 'xtra': '⚡ Xtra', 'category': '📋 Ngành hàng',
            'bank': '🏦 Bank', 'live': '🎬 Live', 'follow': '💕 Follow', 'cashback': '💰 Hoàn xu'
        };
        return labels[vType] || '❓ Khác';
    }
    function extractVouchers(obj, source) {
        if (!obj) return;
        if (Array.isArray(obj)) { obj.forEach(function(item) { extractVouchers(item, source); }); }
        else if (typeof obj === 'object') {
            if (obj.voucher_code || obj.code || obj.promotionid) {
                var vType = detectVoucherType(obj);
                var vSource = detectVoucherSource(obj);
                var v = {
                    code: obj.voucher_code || obj.code || obj.promotionid,
                    discount: formatDiscount(obj),
                    min_spend: formatMinSpend(obj),
                    shop_id: String(obj.shop_id || obj.shopid || obj.shop_idz || ''),
                    voucher_type: vType,
                    voucher_source: vSource,
                    type_label: getTypeLabel(vType),
                    raw_voucher_type: obj.voucher_type || obj.type || null,
                    raw_reward_type: obj.reward_type || null,
                    end_time: obj.end_time || null,
                    voucher_name: obj.voucher_name || obj.name || null
                };
                if (v.code && !allVouchers.find(function(x) { return x.code === v.code; })) {
                    allVouchers.push(v);
                    console.log('%c🎫 ' + v.type_label + ' | ' + v.code + ' | ' + v.discount + ' | Min: ' + v.min_spend, vSource === 'seller' ? 'color:#FF5722;font-weight:bold' : 'color:#4CAF50;font-weight:bold');
                }
            }
            Object.values(obj).forEach(function(val) { extractVouchers(val, source); });
        }
    }
    var btn = document.createElement('button');
    btn.innerHTML = '📥 Tải ' + allVouchers.length + ' mã';
    btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99999;padding:15px 25px;background:linear-gradient(135deg,#673AB7,#E91E63);color:#fff;border:none;border-radius:15px;font-size:16px;font-weight:bold;cursor:pointer;box-shadow:0 8px 30px rgba(103,58,183,0.5)';
    document.body.appendChild(btn);
    setInterval(function() { btn.innerHTML = '📥 ' + allVouchers.length + ' mã | Bấm để tải'; }, 3000);
    btn.onclick = function() {
        var blob = new Blob([JSON.stringify(allVouchers, null, 2)], {type: 'application/json'});
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'shopee_vouchers_' + Date.now() + '.json';
        a.click();
        console.log('%c📥 Đã tải ' + allVouchers.length + ' mã!', 'color:#4CAF50;font-weight:bold;font-size:16px');
    };
    console.log('%c📜 Cuộn trang Shopee để thu thập vouchers!','color:#FF9800;font-weight:bold;font-size:14px');
    console.log('%c🎯 Script tự động phân loại: Toàn sàn, Shop, Freeship, Xtra, Ngành hàng, Bank, Live...','color:#2196F3;font-size:12px');
})();`;

    return (
        <div className="flex flex-col h-full animate-fade-in overflow-y-auto max-h-[calc(100vh-120px)]" style={{ scrollbarWidth: 'thin' }}>
            {/* Header */}
            <div className="bg-white p-4 rounded-2xl border-2 border-[#FFD4E5] shadow-sm mb-4">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-gradient-to-br from-[#FF69B4] to-[#FF1493] rounded-lg">
                        <ShoppingBag className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h3 className="font-black text-[#4A4A4A]">💖 Shopee Voucher Manager Pro</h3>
                        <p className="text-xs text-[#BA55D3]">Quản lý, Import & Tìm Mã Áp Dụng Thông Minh</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2">
                    {['database', 'import', 'search'].map(tab => {
                        const isActive = activeTab === tab;
                        const baseClass = "flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-xl font-bold text-xs transition-all";
                        const activeClass = tab === 'database'
                            ? "bg-gradient-to-r from-[#673AB7] to-[#9C27B0] text-white shadow-md"
                            : tab === 'import'
                                ? "bg-gradient-to-r from-[#4CAF50] to-[#2E7D32] text-white shadow-md"
                                : "bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md";
                        const inactiveClass = "bg-[#FFF0F5] text-[#BA55D3] border border-[#FFD4E5]";
                        return (
                            <button key={tab} onClick={() => setActiveTab(tab)} className={`${baseClass} ${isActive ? activeClass : inactiveClass}`}>
                                {tab === 'database' && <><Database className="w-3 h-3" /> Quản Lý Mã</>}
                                {tab === 'import' && <><Upload className="w-3 h-3" /> Import</>}
                                {tab === 'search' && <><Sparkles className="w-3 h-3" /> Tìm Mã</>}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Messages */}
            {error && (
                <div className="mb-4 p-3 bg-[#FFEBEE] border-2 border-[#FFCDD2] rounded-xl text-[#C62828] text-sm flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}
            {successMessage && (
                <div className="mb-4 p-3 bg-[#E8F5E9] border-2 border-[#A5D6A7] rounded-xl text-[#2E7D32] text-sm flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <span className="font-bold">{successMessage}</span>
                </div>
            )}

            {/* TAB: DATABASE */}
            {activeTab === 'database' && (
                <div className="flex-1 bg-white rounded-2xl border-2 border-[#FFD4E5] overflow-hidden shadow-sm flex flex-col">
                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-2 p-3 bg-gradient-to-r from-[#FFE4EC] to-[#FFF0F5] border-b-2 border-[#FFD4E5]">
                        <div className="text-center p-2 bg-white rounded-lg shadow-sm">
                            <div className="text-2xl font-black text-[#673AB7]">{allVouchers.length}</div>
                            <div className="text-xs text-gray-500">Tổng mã</div>
                        </div>
                        <div className="text-center p-2 bg-white rounded-lg shadow-sm">
                            <div className="text-2xl font-black text-[#4CAF50]">{allVouchers.filter(v => !v.shop_id || v.shop_id === '').length}</div>
                            <div className="text-xs text-gray-500">Mã Shopee</div>
                        </div>
                        <div className="text-center p-2 bg-white rounded-lg shadow-sm">
                            <div className="text-2xl font-black text-[#FF5722]">{allVouchers.filter(v => v.shop_id && v.shop_id !== '').length}</div>
                            <div className="text-xs text-gray-500">Mã Shop</div>
                        </div>
                    </div>

                    {/* Search & Actions */}
                    <div className="p-3 border-b border-[#FFD4E5] bg-gray-50">
                        <div className="flex gap-2 mb-2">
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Tìm mã voucher..."
                                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:border-[#FF69B4] focus:ring-1 focus:ring-[#FF69B4] outline-none"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && loadVouchersFromDB()}
                                />
                            </div>
                            <select className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white" onChange={(e) => { if (e.target.value === 'all') loadVouchersFromDB(); }}>
                                <option value="all">📋 Tất cả</option>
                                <option value="shopee">🏷️ Mã Shopee</option>
                                <option value="shop">🏪 Mã Shop</option>
                            </select>
                            <button onClick={loadVouchersFromDB} className="p-2 bg-[#673AB7] text-white rounded-lg hover:bg-[#512DA8] transition" title="Refresh">
                                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                            </button>
                        </div>

                        {/* Quick Actions */}
                        <div className="flex flex-wrap gap-2 text-xs">
                            <button onClick={selectAll} className="px-3 py-1.5 bg-[#E3F2FD] text-[#1976D2] rounded-full hover:bg-[#BBDEFB] transition">
                                ☑️ {selectedIds.length === allVouchers.length ? 'Bỏ chọn' : 'Chọn tất cả'}
                            </button>
                            {selectedIds.length > 0 && (
                                <>
                                    <button onClick={() => { const codes = allVouchers.filter(v => selectedIds.includes(v.id)).map(v => v.code).join('\n'); navigator.clipboard.writeText(codes); setSuccessMessage(`Đã copy ${selectedIds.length} mã!`); }} className="px-3 py-1.5 bg-[#E8F5E9] text-[#2E7D32] rounded-full hover:bg-[#C8E6C9] transition">
                                        📋 Copy {selectedIds.length} mã
                                    </button>
                                    <button onClick={deleteSelected} className="px-3 py-1.5 bg-[#FFEBEE] text-[#C62828] rounded-full hover:bg-[#FFCDD2] transition">
                                        🗑️ Xóa {selectedIds.length} mã
                                    </button>
                                </>
                            )}
                            <button onClick={() => { const codes = allVouchers.map(v => v.code).join('\n'); navigator.clipboard.writeText(codes); setSuccessMessage(`Đã copy tất cả ${allVouchers.length} mã!`); }} className="px-3 py-1.5 bg-[#FFF3E0] text-[#E65100] rounded-full hover:bg-[#FFE0B2] transition">
                                📋 Copy tất cả
                            </button>
                        </div>
                    </div>

                    {/* Table Header */}
                    <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-gray-100 text-xs font-bold text-gray-600 border-b">
                        <div className="col-span-1 flex items-center">
                            <input type="checkbox" checked={selectedIds.length === allVouchers.length && allVouchers.length > 0} onChange={selectAll} className="w-4 h-4" />
                        </div>
                        <div className="col-span-3">MÃ CODE</div>
                        <div className="col-span-2">GIẢM</div>
                        <div className="col-span-2">ĐƠN MIN</div>
                        <div className="col-span-2">LOẠI</div>
                        <div className="col-span-2 text-center">THAO TÁC</div>
                    </div>

                    {/* Voucher List */}
                    <div className="flex-1 overflow-y-auto" style={{ maxHeight: '350px' }}>
                        {allVouchers.length === 0 ? (
                            <div className="text-center py-10">
                                <div className="text-5xl mb-3">📭</div>
                                <p className="text-gray-500">Chưa có mã nào trong database</p>
                                <p className="text-sm text-gray-400 mt-1">Vào tab Import để thêm mã</p>
                            </div>
                        ) : (
                            allVouchers.map((v, idx) => (
                                <div key={v.id} className={`grid grid-cols-12 gap-2 px-3 py-2 border-b border-gray-100 items-center text-sm hover:bg-[#FFF0F5] transition ${selectedIds.includes(v.id) ? 'bg-[#FCE4EC]' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                    {editingId === v.id ? (
                                        <>
                                            <div className="col-span-1"><input type="checkbox" checked disabled className="w-4 h-4" /></div>
                                            <div className="col-span-3"><input className="w-full p-1 border rounded text-xs" value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value })} /></div>
                                            <div className="col-span-2"><input className="w-full p-1 border rounded text-xs" value={editForm.discount} onChange={(e) => setEditForm({ ...editForm, discount: e.target.value })} /></div>
                                            <div className="col-span-2"><input className="w-full p-1 border rounded text-xs" value={editForm.min_spend} onChange={(e) => setEditForm({ ...editForm, min_spend: e.target.value })} /></div>
                                            <div className="col-span-2">
                                                <select className="w-full p-1 border rounded text-xs" value={editForm.voucher_type} onChange={(e) => setEditForm({ ...editForm, voucher_type: e.target.value })}>
                                                    <option value="platform">Toàn sàn</option>
                                                    <option value="shop">Shop</option>
                                                    <option value="product">Sản phẩm</option>
                                                    <option value="freeship">Freeship</option>
                                                </select>
                                            </div>
                                            <div className="col-span-2 flex gap-1 justify-center">
                                                <button onClick={saveEdit} className="p-1.5 bg-[#4CAF50] text-white rounded hover:bg-[#388E3C] transition"><Save className="w-3 h-3" /></button>
                                                <button onClick={() => setEditingId(null)} className="p-1.5 bg-gray-400 text-white rounded hover:bg-gray-500 transition"><X className="w-3 h-3" /></button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="col-span-1"><input type="checkbox" checked={selectedIds.includes(v.id)} onChange={() => toggleSelect(v.id)} className="w-4 h-4" /></div>
                                            <div className="col-span-3 font-mono text-xs font-bold text-[#673AB7] truncate" title={v.code}>{v.code}</div>
                                            <div className="col-span-2 text-xs text-[#E91E63] font-medium">{v.discount}</div>
                                            <div className="col-span-2 text-xs text-gray-600">{v.min_spend}</div>
                                            <div className="col-span-2">
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${v.voucher_type === 'shop' || v.voucher_type === 'product' ? 'bg-[#FFF3E0] text-[#E65100]' : 'bg-[#E8F5E9] text-[#2E7D32]'}`}>
                                                    {v.voucher_type === 'platform' ? '🏷️' : v.voucher_type === 'shop' ? '🏪' : v.voucher_type === 'freeship' ? '🚛' : '📦'} {v.voucher_type}
                                                </span>
                                            </div>
                                            <div className="col-span-2 flex gap-1 justify-center">
                                                <button onClick={() => copyToClipboard(v.code)} className="p-1.5 bg-[#E8F5E9] text-[#2E7D32] rounded hover:bg-[#C8E6C9] transition" title="Copy"><Copy className="w-3 h-3" /></button>
                                                <button onClick={() => startEdit(v)} className="p-1.5 bg-[#E3F2FD] text-[#1976D2] rounded hover:bg-[#BBDEFB] transition" title="Sửa"><Edit3 className="w-3 h-3" /></button>
                                                <button onClick={() => deleteVoucher(v.code)} className="p-1.5 bg-[#FFEBEE] text-[#C62828] rounded hover:bg-[#FFCDD2] transition" title="Xóa"><Trash2 className="w-3 h-3" /></button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 text-center">
                        Hiển thị {allVouchers.length} mã • {selectedIds.length} đang chọn
                    </div>
                </div>
            )}

            {/* TAB: IMPORT */}
            {activeTab === 'import' && (
                <div className="bg-white rounded-2xl border-2 border-[#FFD4E5] p-4 shadow-sm space-y-4">
                    {/* Script Section */}
                    <div className="bg-gradient-to-r from-[#EDE7F6] to-[#E8EAF6] border-2 border-[#673AB7] rounded-xl p-3">
                        <p className="text-sm text-[#512DA8] font-bold mb-2">🎯 Bước 1: Chạy Script Quét</p>
                        <p className="text-xs text-[#5E35B1] mb-3">Mở trang Shopee → F12 → Console → Paste script → Enter</p>
                        <div className="relative">
                            <pre className="bg-[#1E1E1E] text-[#DCDCAA] p-3 rounded-lg text-xs overflow-x-auto max-h-32">{voucherScript.substring(0, 200)}...</pre>
                            <button onClick={() => { navigator.clipboard.writeText(voucherScript); setSuccessMessage('Đã copy script!'); }} className="absolute top-2 right-2 px-3 py-1 bg-[#FF69B4] text-white rounded text-xs font-bold">
                                📋 COPY
                            </button>
                        </div>
                    </div>

                    {/* File Import */}
                    <div className="bg-gradient-to-r from-[#E8F5E9] to-[#C8E6C9] border-2 border-[#4CAF50] rounded-xl p-3">
                        <p className="text-sm text-[#2E7D32] font-bold mb-2">📁 Bước 2: Import File JSON</p>
                        <input type="file" ref={fileInputRef} accept=".json" onChange={handleFileImport} className="hidden" />
                        <button onClick={() => fileInputRef.current?.click()} className="w-full py-3 bg-gradient-to-r from-[#4CAF50] to-[#2E7D32] text-white rounded-xl font-bold flex items-center justify-center gap-2">
                            <Upload className="w-5 h-5" /> Chọn File JSON
                        </button>
                    </div>

                    {/* Manual Entry */}
                    <div className="bg-gradient-to-r from-[#FFF3E0] to-[#FFE0B2] border-2 border-[#FF9800] rounded-xl p-3">
                        <p className="text-sm text-[#E65100] font-bold mb-2">✍️ Hoặc: Nhập Tay</p>
                        <div className="space-y-2">
                            <input type="text" placeholder="Mã voucher *" className="w-full p-2 border rounded text-sm uppercase" value={manualCode} onChange={(e) => setManualCode(e.target.value)} />
                            <div className="grid grid-cols-2 gap-2">
                                <input placeholder="Giảm giá" className="p-2 border rounded text-sm" value={manualDiscount} onChange={(e) => setManualDiscount(e.target.value)} />
                                <input placeholder="Đơn tối thiểu" className="p-2 border rounded text-sm" value={manualMinSpend} onChange={(e) => setManualMinSpend(e.target.value)} />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <select className="p-2 border rounded text-sm" value={manualSource} onChange={(e) => setManualSource(e.target.value)}>
                                    <option value="shopee">🏷️ Mã Shopee</option>
                                    <option value="seller">🏪 Mã Shop/Seller</option>
                                </select>
                                <select className="p-2 border rounded text-sm" value={manualType} onChange={(e) => setManualType(e.target.value)}>
                                    {manualSource === 'shopee' ? (
                                        <>
                                            <option value="platform">Toàn sàn</option>
                                            <option value="freeship">Freeship</option>
                                            <option value="xtra">Xtra</option>
                                            <option value="category">Ngành hàng</option>
                                            <option value="bank">Bank</option>
                                        </>
                                    ) : (
                                        <>
                                            <option value="shop">Mã Shop</option>
                                            <option value="product">Mã Sản phẩm</option>
                                            <option value="live">Mã Live</option>
                                            <option value="follow">Mã Follow</option>
                                        </>
                                    )}
                                </select>
                            </div>
                            {manualSource === 'seller' && (
                                <input placeholder="Shop ID *" className="w-full p-2 border rounded text-sm" value={manualShopId} onChange={(e) => setManualShopId(e.target.value)} />
                            )}
                            <button onClick={handleAddManual} className="w-full py-2 bg-[#FF9800] text-white rounded-lg font-bold">
                                <Plus className="w-4 h-4 inline mr-1" /> Thêm Mã
                            </button>
                        </div>
                    </div>

                    {/* Imported Files History */}
                    <div className="bg-gradient-to-r from-[#E3F2FD] to-[#BBDEFB] border-2 border-[#2196F3] rounded-xl p-3">
                        <div className="flex justify-between items-center mb-2">
                            <p className="text-sm text-[#1565C0] font-bold">📝 Lịch Sử Import ({importedFiles.length} files)</p>
                            <button onClick={loadImportedFiles} className="text-xs text-[#1976D2] hover:underline">
                                <RefreshCw className="w-3 h-3 inline mr-1" />Refresh
                            </button>
                        </div>
                        {importedFiles.length === 0 ? (
                            <p className="text-xs text-gray-500 text-center py-3">Chưa có file nào được import</p>
                        ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {importedFiles.map((file) => (
                                    <div key={file.id} className="flex items-center justify-between bg-white rounded-lg p-2 text-xs">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-[#1565C0] truncate">{file.filename}</p>
                                            <p className="text-gray-500">{file.voucher_count} mã | {new Date(file.created_at).toLocaleDateString('vi-VN')}</p>
                                        </div>
                                        <div className="flex gap-1 ml-2">
                                            <button onClick={() => viewImportedFile(file.id)} className="px-2 py-1 bg-[#2196F3] text-white rounded text-xs">👁️</button>
                                            <button onClick={() => deleteImportedFile(file.id, file.voucher_count)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">🗑️</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* View File Modal */}
                        {viewingFile && (
                            <div className="mt-3 bg-white rounded-lg p-3 border">
                                <div className="flex justify-between items-center mb-2">
                                    <p className="font-bold text-[#1565C0] text-sm">📄 {viewingFile.filename}</p>
                                    <button onClick={() => setViewingFile(null)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                                </div>
                                <div className="max-h-32 overflow-y-auto text-xs">
                                    {viewingFile.content && viewingFile.content.map((v, i) => (
                                        <div key={i} className="py-1 border-b last:border-b-0">
                                            <span className="font-mono font-bold text-[#673AB7]">{v.code}</span>
                                            <span className="text-gray-500 ml-2">{v.discount}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB: SEARCH */}
            {activeTab === 'search' && (
                <div className="bg-white rounded-2xl border-2 border-[#FFD4E5] p-4 shadow-sm space-y-4">
                    <div className="bg-gradient-to-r from-[#FCE4EC] to-[#F8BBD9] border-2 border-[#FF69B4] rounded-xl p-3">
                        <p className="text-sm text-[#C2185B] font-bold mb-2">🔍 Tìm Mã Áp Dụng Cho Sản Phẩm</p>
                        <p className="text-xs text-[#AD1457] mb-3">Nhập link sản phẩm Shopee, hệ thống sẽ tìm các mã có thể dùng</p>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="https://shopee.co.id/product-i.123456.789012"
                                className="flex-1 p-3 border-2 border-[#FFD4E5] rounded-xl text-sm focus:border-[#FF69B4] outline-none"
                                value={productLink}
                                onChange={(e) => setProductLink(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && checkApplicable()}
                            />
                            <button onClick={checkApplicable} disabled={loading} className="px-6 py-3 bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white rounded-xl font-bold shadow-md disabled:opacity-50">
                                {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Product Info */}
                    {productInfo && (
                        <div className="bg-[#E3F2FD] border-2 border-[#2196F3] rounded-xl p-3 text-sm">
                            <p className="font-bold text-[#1565C0] mb-1">📦 Thông tin sản phẩm:</p>
                            <p className="text-[#1976D2]">Shop ID: <span className="font-mono">{productInfo.shop_id}</span></p>
                            <p className="text-[#1976D2]">Item ID: <span className="font-mono">{productInfo.item_id}</span></p>
                        </div>
                    )}

                    {/* Shopee Vouchers */}
                    {shopeeVouchers.length > 0 && (
                        <div className="bg-[#E8F5E9] border-2 border-[#4CAF50] rounded-xl p-3">
                            <p className="text-sm text-[#2E7D32] font-bold mb-2">🏷️ Mã Shopee ({shopeeVouchers.length})</p>
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {shopeeVouchers.map((v, i) => (
                                    <div key={i} className="flex items-center justify-between bg-white rounded-lg p-2 text-xs">
                                        <div>
                                            <span className="font-mono font-bold text-[#673AB7]">{v.code}</span>
                                            <span className="text-[#E91E63] ml-2">{v.discount}</span>
                                            <span className="text-gray-500 ml-2">Min: {v.min_spend}</span>
                                        </div>
                                        <button onClick={() => copyToClipboard(v.code)} className="p-1.5 bg-[#E8F5E9] text-[#2E7D32] rounded"><Copy className="w-3 h-3" /></button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Shop Vouchers */}
                    {shopVouchers.length > 0 && (
                        <div className="bg-[#FFF3E0] border-2 border-[#FF9800] rounded-xl p-3">
                            <p className="text-sm text-[#E65100] font-bold mb-2">🏪 Mã Shop ({shopVouchers.length})</p>
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {shopVouchers.map((v, i) => (
                                    <div key={i} className="flex items-center justify-between bg-white rounded-lg p-2 text-xs">
                                        <div>
                                            <span className="font-mono font-bold text-[#FF5722]">{v.code}</span>
                                            <span className="text-[#E91E63] ml-2">{v.discount}</span>
                                            <span className="text-gray-500 ml-2">Min: {v.min_spend}</span>
                                        </div>
                                        <button onClick={() => copyToClipboard(v.code)} className="p-1.5 bg-[#FFF3E0] text-[#E65100] rounded"><Copy className="w-3 h-3" /></button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* No Results */}
                    {productInfo && shopeeVouchers.length === 0 && shopVouchers.length === 0 && (
                        <div className="text-center py-6">
                            <div className="text-4xl mb-2">😢</div>
                            <p className="text-gray-500">Không tìm thấy mã áp dụng được</p>
                            <p className="text-xs text-gray-400">Hãy thử import thêm mã từ tab Import</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ShopeeVoucherTool;
