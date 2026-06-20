import React, { useState, useRef, useEffect } from 'react';
import { Search, AlertCircle, CheckCircle, ShoppingBag, Loader, Copy, FileJson, Sparkles, X, Plus, Trash2, Upload, Database, Edit3, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from './config';

const ShopeeVoucherTool = ({ user }) => {
    // Tab: 'database' | 'import' | 'search'
    // Non-admin users should only see 'search' tab
    const isAdmin = user?.rank === 'Admin';
    const [activeTab, setActiveTab] = useState(isAdmin ? 'database' : 'search');
    const [productLink, setProductLink] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Database management
    const [allVouchers, setAllVouchers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);

    // Search results-separated by type
    const [shopeeVouchers, setShopeeVouchers] = useState([]);
    const [shopVouchers, setShopVouchers] = useState([]);
    const [productInfo, setProductInfo] = useState(null);
    const [affiliateLink, setAffiliateLink] = useState(''); // Affiliate link for current search

    // Manual entry
    const [manualCode, setManualCode] = useState('');
    const [manualDiscount, setManualDiscount] = useState('');
    const [manualMinSpend, setManualMinSpend] = useState('');
    const [manualShopId, setManualShopId] = useState('');
    const [manualType, setManualType] = useState('platform');
    const [manualSource, setManualSource] = useState('shopee'); // 'shopee' or 'seller'
    // Save voucher: Mã cần click link để lưu (khác với mã nhập = chỉ cần copy code)
    const [manualIsSaveType, setManualIsSaveType] = useState(false); // True = Mã lưu, False = Mã nhập
    const [manualSaveLink, setManualSaveLink] = useState(''); // Link để user click lưu mã
    const [manualIsPinned, setManualIsPinned] = useState(false); // Pin voucher to top

    // Imported files management
    const [importedFiles, setImportedFiles] = useState([]);
    const [viewingFile, setViewingFile] = useState(null);

    // Real-time validation state (NEW)
    const [validationResults, setValidationResults] = useState({}); // Map: code => {valid, message}
    const [validatingCode, setValidatingCode] = useState(null); // Currently validating code
    const [cookieStatus, setCookieStatus] = useState('unknown'); // 'unknown' | 'valid' | 'expired' | 'none'
    const [productDetails, setProductDetails] = useState(null); // Shopee product info (modelid, price)

    const fileInputRef = useRef(null);

    // Load vouchers and files on mount
    useEffect(() => {
        loadVouchersFromDB();
        loadImportedFiles();
    }, []);

    // Clear messages after delay
    useEffect(() => {
        if (successMessage || error) {
            const timer = setTimeout(() => {
                setSuccessMessage('');
                setError('');
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [successMessage, error]);

    // ========== API FUNCTIONS ==========

    const loadVouchersFromDB = async () => {
        try {
            setLoading(true);
            // Use get_all_vouchers to get vouchers from all imported files
            const url = searchTerm
                ? `${API_BASE_URL}/voucher_files.php?action=get_all_vouchers&search=${encodeURIComponent(searchTerm)}`
                : `${API_BASE_URL}/voucher_files.php?action=get_all_vouchers`;
            const response = await fetch(url);
            const data = await response.json();
            if (data.success && data.vouchers) {
                setAllVouchers(data.vouchers);
            }
        } catch (err) {
            setError('Lỗi kết nối database (kiểm tra API_BASE_URL)');
        } finally {
            setLoading(false);
        }
    };

    // Save vouchers with optional file_id link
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

    // ========== FILE MANAGEMENT FUNCTIONS ==========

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

    const saveImportedFile = async (filename, vouchers) => {
        try {
            const response = await fetch(`${API_BASE_URL}/voucher_files.php?action=save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    filename: filename,
                    content: vouchers,
                    voucher_count: vouchers.length
                })
            });
            const data = await response.json();
            if (data.success) {
                loadImportedFiles(); // Reload file list
            }
        } catch (err) {
            console.error('Failed to save file:', err);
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
                loadVouchersFromDB(); // Reload vouchers list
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

    // ========== REAL-TIME VALIDATION FUNCTIONS (NEW) ==========

    /**
     * Lấy thông tin chi tiết sản phẩm từ Shopee API
     */
    const fetchProductDetails = async (shopId, itemId) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/validate_voucher.php?action=product&shopid=${shopId}&itemid=${itemId}`
            );
            const data = await response.json();
            if (data.success && data.product) {
                setProductDetails(data.product);
                return data.product;
            }
            return null;
        } catch (err) {
            console.error('Failed to fetch product details:', err);
            return null;
        }
    };

    /**
     * Validate 1 voucher với sản phẩm hiện tại
     */
    const validateSingleVoucher = async (voucherCode) => {
        if (!productInfo || !voucherCode) return;

        setValidatingCode(voucherCode);

        try {
            // Lấy thông tin product nếu chưa có
            let details = productDetails;
            if (!details) {
                details = await fetchProductDetails(productInfo.shop_id, productInfo.item_id);
            }

            const modelId = details?.model_id || 0;
            const price = details?.price || 100000;

            const response = await fetch(
                `${API_BASE_URL}/validate_voucher.php?action=validate` +
                `&shopid=${productInfo.shop_id}` +
                `&itemid=${productInfo.item_id}` +
                `&modelid=${modelId}` +
                `&price=${price}` +
                `&code=${encodeURIComponent(voucherCode)}`
            );

            const data = await response.json();

            // Update validation results
            setValidationResults(prev => ({
                ...prev,
                [voucherCode]: {
                    valid: data.valid,
                    message: data.message || (data.valid ? '✅ Áp dụng được' : '❌ Không áp dụng'),
                    checked: true,
                    needCookie: data.need_cookie || false
                }
            }));

            // Cập nhật cookie status nếu cần
            if (data.need_cookie) {
                setCookieStatus('none');
            }

        } catch (err) {
            console.error('Validation error:', err);
            setValidationResults(prev => ({
                ...prev,
                [voucherCode]: {
                    valid: null,
                    message: '⚠️ Lỗi kiểm tra',
                    checked: true,
                    error: true
                }
            }));
        } finally {
            setValidatingCode(null);
        }
    };

    /**
     * Validate tất cả vouchers đang hiển thị
     */
    const validateAllVouchers = async () => {
        if (!productInfo) return;

        const allVoucherCodes = [
            ...shopeeVouchers.map(v => v.code),
            ...shopVouchers.map(v => v.code)
        ].filter(Boolean);

        for (const code of allVoucherCodes) {
            await validateSingleVoucher(code);
            // Delay để tránh rate limit
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    };

    /**
     * Test cookie Shopee còn hoạt động không
     */
    const testCookieStatus = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/validate_voucher.php?action=test_cookie`);
            const data = await response.json();

            if (data.valid) {
                setCookieStatus('valid');
                setSuccessMessage(`✅ Cookie hoạt động - User: ${data.username || 'Unknown'}`);
            } else {
                setCookieStatus('expired');
                setError('⚠️ Cookie hết hạn hoặc chưa cài đặt');
            }
        } catch (err) {
            setCookieStatus('none');
            setError('Không thể kiểm tra cookie');
        }
    };

    // Toggle pin status of a voucher
    const togglePin = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/voucher_files.php?action=toggle_pin&id=${id}`);
            const data = await response.json();
            if (data.success) {
                setSuccessMessage(data.message);
                loadVouchersFromDB();
            } else {
                setError('Lỗi ghim: ' + data.message);
            }
        } catch (err) {
            setError('Lỗi kết nối');
        }
    };

    // Delete voucher WITHOUT confirmation (for bulk operations)
    const deleteVoucherSilent = async (code) => {
        try {
            const response = await fetch(`${API_BASE_URL}/delete_voucher.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            });
            const data = await response.json();
            return data.success;
        } catch (err) {
            console.error('Delete error:', err);
            return false;
        }
    };

    // Delete single voucher WITH confirmation (for UI button)
    const deleteVoucher = async (code) => {
        if (!window.confirm(`Xóa mã ${code}?`)) return;
        const success = await deleteVoucherSilent(code);
        if (success) {
            setSuccessMessage('✅ Đã xóa!');
            loadVouchersFromDB();
        } else {
            setError('Lỗi xóa');
        }
    };
    // Bulk delete selected vouchers (single confirmation at start)
    const deleteSelected = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`Xóa ${selectedIds.length} mã đã chọn?`)) return;

        setLoading(true);
        let deletedCount = 0;

        for (const id of selectedIds) {
            const voucher = allVouchers.find(v => v.id === id);
            if (voucher) {
                const success = await deleteVoucherSilent(voucher.code);
                if (success) deletedCount++;
            }
        }

        setSelectedIds([]);
        setSuccessMessage(`✅ Đã xóa ${deletedCount} mã!`);
        loadVouchersFromDB();
        setLoading(false);
    };

    // Convert product link to affiliate link using existing API
    const convertToAffiliateLink = async (originalLink) => {
        try {
            const response = await fetch(`${API_BASE_URL}/convert_affiliate.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ links: [originalLink] })
            });
            const data = await response.json();
            // Response format: { data: { batchCustomLink: [{ shortLink, longLink, failCode }] } }
            const batchResult = data?.data?.batchCustomLink;
            if (batchResult && batchResult[0]?.shortLink) {
                return batchResult[0].shortLink;
            }
            // Fallback to original link if conversion fails
            return originalLink;
        } catch (err) {
            console.error('Affiliate convert error:', err);
            return originalLink;
        }
    };

    // Copy voucher code and redirect to affiliate product link
    const copyCodeAndRedirect = async (code) => {
        // Copy code to clipboard
        navigator.clipboard.writeText(code);
        setSuccessMessage(`✅ Đã copy mã ${code}! Đang chuyển hướng...`);

        // Redirect to affiliate link after a short delay
        if (affiliateLink) {
            setTimeout(() => {
                window.open(affiliateLink, '_blank');
            }, 500);
        } else if (productLink) {
            // If no affiliate link yet, convert and redirect
            const affLink = await convertToAffiliateLink(productLink);
            setAffiliateLink(affLink);
            setTimeout(() => {
                window.open(affLink, '_blank');
            }, 500);
        }
    };

    // Check if voucher is a "save type" (mã lưu - cần click link để lưu)
    // Save voucher has save_link field or is_save_type = 1
    const isSaveVoucher = (voucher) => {
        // Check if voucher has a save_link or is marked as save type
        return !!(voucher.save_link && voucher.save_link.trim() !== '');
    };

    // Get save link for voucher
    const getSaveVoucherLink = (voucher) => {
        return voucher.save_link || null;
    };

    // Save voucher and redirect to product  
    const saveVoucherAndRedirect = async (voucher) => {
        const saveLink = getSaveVoucherLink(voucher);

        if (saveLink) {
            // Open save voucher link
            window.open(saveLink, '_blank');
            setSuccessMessage(`✅ Đang mở trang lưu mã ${voucher.code}...`);

            // After a delay, also open product with affiliate link
            setTimeout(async () => {
                if (affiliateLink) {
                    window.open(affiliateLink, '_blank');
                } else if (productLink) {
                    const affLink = await convertToAffiliateLink(productLink);
                    setAffiliateLink(affLink);
                    window.open(affLink, '_blank');
                }
            }, 1500);
        } else {
            // Fallback to copy and redirect
            copyCodeAndRedirect(voucher.code);
        }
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
            setProductDetails(null); // Reset product details
            setValidationResults({}); // Reset validation results
            setAffiliateLink(''); // Reset affiliate link
            setError('');

            // Use database filtering (reliable) - API validation removed due to Shopee restrictions
            const url = `${API_BASE_URL}/check_applicable.php?product_link=${encodeURIComponent(productLink.trim())}`;
            console.log('Calling API:', url);

            const response = await fetch(url);
            console.log('Response status:', response.status);

            const text = await response.text();
            console.log('Response text:', text);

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

                // Use product details from response (already fetched by backend)
                if (data.product_details) {
                    setProductDetails(data.product_details);
                }

                // Convert product link to affiliate link in background
                convertToAffiliateLink(productLink).then(affLink => {
                    setAffiliateLink(affLink);
                    console.log('Affiliate link ready:', affLink);
                });

                if (data.total === 0) {
                    setSuccessMessage(`Không tìm thấy mã nào cho sản phẩm này trong database.`);
                } else {
                    // Show categorized counts
                    const parts = [];
                    if (data.total_platform > 0) parts.push(`${data.total_platform} mã toàn sàn`);
                    if (data.total_shop > 0) parts.push(`${data.total_shop} mã Shop`);
                    if (data.total_product > 0) parts.push(`${data.total_product} mã sản phẩm`);
                    if (data.total_other > 0) parts.push(`${data.total_other} mã khác`);
                    setSuccessMessage(`🎉 Tìm thấy ${parts.join(' + ')}!`);
                }
            } else {
                setError(data.message || 'Lỗi không xác định từ API');
            }
        } catch (err) {
            console.error('Check applicable error:', err);
            setError('Lỗi kết nối API: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    // ========== HANDLERS ==========

    // Format VND amount nicely
    // Shopee API returns amounts in raw VND (e.g., 35000 = 35K VND)
    const formatVND = (amount) => {
        if (!amount || amount == 0) return '0đ';
        let num = parseInt(amount);

        // Sanity check: values over 1 billion are likely in sub-units, divide to fix
        if (num > 1000000000) {
            num = Math.round(num / 100000);
        }

        // Format based on magnitude
        if (num >= 1000000) {
            const tr = num / 1000000;
            return tr >= 10 ? `${Math.round(tr)}tr` : `${tr.toFixed(1)}tr`;
        }
        if (num >= 1000) {
            return `${Math.round(num / 1000)}K`;
        }
        return `${num}đ`;
    };

    // Parse discount value from various Shopee formats
    // Output: "Giảm 10% (max 250K)" or "Giảm 50K" or "Freeship"
    const parseDiscount = (v) => {
        // Check for freeship first
        if (v.is_free_shipping || v.fsv || v.free_shipping) {
            const maxShip = v.max_price || v.max_discount || 0;
            if (maxShip && parseInt(maxShip) > 0) {
                return `Freeship (max ${formatVND(maxShip)})`;
            }
            return 'Freeship';
        }

        // Already formatted string - return as is
        if (v.discount && typeof v.discount === 'string') {
            const d = v.discount.toLowerCase();
            if (d.includes('%') || d.includes('k') || d.includes('đ') ||
                d.includes('giảm') || d.includes('freeship') || d.includes('hoàn')) {
                return v.discount;
            }
        }

        let result = '';

        // Case 1: Percentage discount with optional max cap
        const rewardType = parseInt(v.reward_type) || 0;
        const discountPct = v.discount_percentage || 0;
        const discountVal = parseInt(v.discount_value) || 0;

        if (discountPct > 0 || rewardType == 2 || (discountVal > 0 && discountVal <= 100 && !v.discount_amount)) {
            const percent = discountPct || discountVal || 0;
            result = `Giảm ${percent}%`;

            // Add max cap if exists
            const maxCap = v.max_price || v.max_discount || v.discount_cap || 0;
            if (maxCap && parseInt(maxCap) > 0) {
                result += ` (max ${formatVND(maxCap)})`;
            }
            return result;
        }

        // Case 2: Fixed amount discount
        const discountAmt = parseInt(v.discount_amount) || 0;
        if (discountAmt > 0 || discountVal > 100) {
            const amount = discountAmt || discountVal;
            return `Giảm ${formatVND(amount)}`;
        }

        // Case 3: Coin cashback (reward_type == 3)
        if (rewardType == 3) {
            const coins = discountVal || v.coin_percentage || 0;
            return `Hoàn ${coins}% xu`;
        }

        // Fallback: use discount string directly
        if (v.discount) {
            return String(v.discount);
        }

        return 'Không rõ';
    };

    // Parse minimum spend from various formats
    // Output: "0đ" or "100K" or "2.5tr"
    const parseMinSpend = (v) => {
        // Already formatted string with K/tr/M
        if (v.min_spend && typeof v.min_spend === 'string') {
            if (v.min_spend.includes('K') || v.min_spend.includes('tr') || v.min_spend.includes('M')) {
                return v.min_spend;
            }
        }

        // Shopee uses min_basket_price (in VND, not divided)
        const minValue = v.min_basket_price || v.min_spend || v.min_order || v.min_amount || 0;
        return formatVND(minValue);
    };

    // Parse voucher type - COMPREHENSIVE detection based on Shopee API
    // CRITICAL: Check item_ids FIRST - any voucher with limited products is NOT "toàn sàn"
    const parseVoucherType = (v) => {
        // Already formatted valid string
        if (v.voucher_type && typeof v.voucher_type === 'string') {
            const validTypes = ['platform', 'shop', 'product', 'xtra', 'freeship', 'category', 'bank', 'live', 'follow', 'cashback'];
            if (validTypes.includes(v.voucher_type)) {
                return v.voucher_type;
            }
        }

        // 1. PRODUCT voucher - HAS item_ids = NOT toàn sàn (check FIRST!)
        const itemList = v.item_id_list || v.item_ids || v.itemids;
        if (itemList && (Array.isArray(itemList) ? itemList.length > 0 : true)) {
            return 'product';
        }
        const typeCode = parseInt(v.voucher_type) || parseInt(v.type) || 0;
        if (typeCode === 2) return 'product';

        // Get text fields for keyword matching
        const name = String(v.voucher_name || v.name || v.title || '').toLowerCase();
        const label = String(v.icon_label || v.label || v.icon_text || '').toLowerCase();
        const code = String(v.voucher_code || v.code || '').toUpperCase();

        // 2. FREE SHIPPING detection
        if (v.is_free_shipping || v.fsv || v.free_shipping ||
            name.includes('freeship') || name.includes('free ship') || name.includes('vận chuyển') ||
            label.includes('freeship') || label.includes('shipping') ||
            code.includes('FS') || code.includes('FREESHIP')) {
            return 'freeship';
        }

        // 2. XTRA voucher
        if (name.includes('xtra') || label.includes('xtra') || code.includes('XTRA')) {
            return 'xtra';
        }

        // 3. BANK / PARTNER voucher
        if (name.includes('bank') || name.includes('visa') || name.includes('master') ||
            name.includes('momo') || name.includes('zalopay') || name.includes('airpay') ||
            name.includes('shopeepay') || name.includes('vnpay') || name.includes('payment') ||
            label.includes('bank') || label.includes('partner')) {
            return 'bank';
        }

        // 4. LIVE voucher
        if ((v.display_channel_list && v.display_channel_list.includes(4)) ||
            name.includes('live') || label.includes('live') || name.includes('stream')) {
            return 'live';
        }

        // 5. FOLLOW voucher
        if (name.includes('follow') || name.includes('theo dõi') || label.includes('follow')) {
            return 'follow';
        }

        // 6. CATEGORY voucher (ngành hàng)
        if (v.category_id || v.catid || v.category_ids ||
            name.includes('ngành') || name.includes('category') || label.includes('ngành')) {
            return 'category';
        }

        // 7. COIN CASHBACK
        if (v.reward_type == 3 || name.includes('xu') || name.includes('coin') || name.includes('hoàn')) {
            return 'cashback';
        }

        // 8. SHOP voucher (has shop_id or voucher_type = 1)
        if (typeCode === 1) return 'shop';
        const shopId = v.shop_id || v.shopid || v.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0') {
            return 'shop';
        }

        // Default: Platform voucher (Shopee-issued, toàn sàn)
        return 'platform';
    };

    // Parse voucher source-seller or shopee platform
    const parseVoucherSource = (v) => {
        // Already has source
        if (v.voucher_source === 'seller' || v.voucher_source === 'shopee') {
            return v.voucher_source;
        }

        // Check voucher_type code first
        const typeCode = parseInt(v.voucher_type) || parseInt(v.type) || 0;
        if (typeCode === 1 || typeCode === 2) {
            return 'seller';  // Shop/Product vouchers are from sellers
        }

        // Check shop_id presence
        const shopId = v.shop_id || v.shopid || v.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0') {
            return 'seller';
        }

        return 'shopee';  // Platform voucher
    };

    // Parse reward type label
    const parseRewardType = (v) => {
        if (v.reward_type_label) return v.reward_type_label;

        // Shopee reward_type:1 = fixed, 2 = percentage, 3 = coin cashback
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

                // Support various JSON structures
                let vouchers = [];
                if (Array.isArray(jsonData)) {
                    vouchers = jsonData;
                } else if (jsonData.vouchers) {
                    vouchers = jsonData.vouchers;
                } else if (jsonData.data?.vouchers) {
                    vouchers = jsonData.data.vouchers;
                } else if (jsonData.data) {
                    vouchers = Array.isArray(jsonData.data) ? jsonData.data : [jsonData.data];
                } else {
                    vouchers = [jsonData];
                }

                const formattedVouchers = vouchers.map(v => ({
                    // Basic fields
                    code: v.code || v.voucher_code || v.promotionid || '',
                    discount: parseDiscount(v),
                    min_spend: parseMinSpend(v),
                    reward_type: parseRewardType(v),
                    source: 'Import JSON',
                    shop_id: v.shop_id || v.shopid || v.shop_idz || '',
                    voucher_type: parseVoucherType(v),
                    voucher_source: parseVoucherSource(v),
                    category_id: v.category_id || v.category || v.catid || '',
                    expires_at: v.end_time ? new Date(v.end_time * 1000).toISOString() : null,
                    // NEW: Raw data for accurate classification and item applicability
                    item_ids: v.item_id_list || v.item_ids || v.itemids || null,
                    max_discount: v.max_price || v.max_discount || v.discount_cap || 0,
                    discount_percentage: v.discount_percentage || (v.reward_type == 2 ? v.discount_value : 0) || 0,
                    discount_amount: v.discount_amount || (v.reward_type == 1 ? v.discount_value : 0) || 0,
                    min_basket_price: v.min_basket_price || v.min_order || v.min_amount || 0,
                    voucher_name: v.voucher_name || v.name || v.title || '',
                    end_time: v.end_time || 0,
                    raw_voucher_type: v.voucher_type || v.type || 0,
                    raw_reward_type: v.reward_type || 0
                })).filter(v => v.code);

                if (formattedVouchers.length > 0) {
                    // Step 1:Save file to get file_id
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
                        // Step 2:Save vouchers linked to this file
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
                console.error('Import error:', err);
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
            voucher_source: manualSource,
            // Save voucher: có save_link = mã lưu, không có = mã nhập
            save_link: manualIsSaveType ? manualSaveLink : '',
            // Pin feature
            is_pinned: manualIsPinned ? 1 : 0
        };

        saveVouchersToDB([voucher]);
        // Reset form
        setManualCode('');
        setManualDiscount('');
        setManualMinSpend('');
        setManualShopId('');
        setManualIsSaveType(false);
        setManualSaveLink('');
        setManualIsPinned(false);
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
        if (editingId) {
            updateVoucher(editingId, editForm);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setSuccessMessage('Đã copy!');
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const selectAll = () => {
        if (selectedIds.length === allVouchers.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(allVouchers.map(v => v.id));
        }
    };

    // ========== VOUCHER SCRIPT v10-COMPREHENSIVE CLASSIFICATION ==========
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
                    try {
                        var data = JSON.parse(text);
                        extractVouchers(data, 'FETCH');
                    } catch(e) {}
                });
            }
            return response;
        });
    };
    
    // Helper: Format VND amount
    // Shopee API returns amounts in raw VND (e.g., 35000 = 35K VND)
    function formatVND(val) {
        if (!val || val == 0) return '0d';
        var amt = parseInt(val);
        
        // Sanity check: values over 1 billion are likely in sub-units
        if (amt > 1000000000) {
            amt = Math.round(amt / 100000);
        }
        
        if (amt >= 1000000) {
            var tr = amt / 1000000;
            return (tr >= 10 ? Math.round(tr) : tr.toFixed(1)) + 'tr';
        }
        if (amt >= 1000) return Math.round(amt/1000) + 'K';
        return amt + 'd';
    }
    
    // Format discount with percentage + max cap
    function formatDiscount(obj) {
        // 1. Check FREESHIP first
        if (obj.is_free_shipping || obj.fsv || obj.free_shipping) {
            var maxShip = obj.max_price || obj.max_discount || 0;
            if (maxShip && parseInt(maxShip) > 0) {
                return 'Freeship (max ' + formatVND(maxShip) + ')';
            }
            return 'Freeship';
        }
        
        // 2. Percentage discount
        var rewardType = parseInt(obj.reward_type) || 0;
        var discountPct = obj.discount_percentage || 0;
        var discountVal = parseInt(obj.discount_value) || 0;
        
        if (discountPct > 0 || rewardType == 2 || (discountVal > 0 && discountVal <= 100 && !obj.discount_amount)) {
            var pct = discountPct || discountVal || 0;
            var result = 'Giam ' + pct + '%';
            var maxCap = obj.max_price || obj.max_discount || obj.discount_cap || 0;
            if (maxCap && parseInt(maxCap) > 0) {
                result += ' (max ' + formatVND(maxCap) + ')';
            }
            return result;
        }
        
        // 3. Fixed amount discount
        var discountAmt = parseInt(obj.discount_amount) || 0;
        if (discountAmt > 0 || discountVal > 100) {
            return 'Giam ' + formatVND(discountAmt || discountVal);
        }
        
        // 4. Coin cashback
        if (rewardType == 3) {
            return 'Hoan ' + (discountVal || obj.coin_percentage || 0) + '% xu';
        }
        
        // Fallback
        return obj.discount || 'N/A';
    }
    
    // Format min spend
    function formatMinSpend(obj) {
        var val = obj.min_basket_price || obj.min_spend || obj.min_order || 0;
        return formatVND(val);
    }
    
    // COMPREHENSIVE voucher type detection
    // CRITICAL: Check item_ids FIRST - any voucher with limited products is NOT "toàn sàn"
    function detectVoucherType(obj) {
        // 1. PRODUCT voucher - HAS item_id_list = NOT toàn sàn (check FIRST!)
        var itemList = obj.item_id_list || obj.item_ids || obj.itemids || null;
        if (itemList && (Array.isArray(itemList) ? itemList.length > 0 : true)) {
            return 'product';
        }
        if (parseInt(obj.voucher_type) === 2 || parseInt(obj.type) === 2) return 'product';
        
        // Convert to string for text matching
        var name = String(obj.voucher_name || obj.name || obj.title || '').toLowerCase();
        var label = String(obj.icon_label || obj.label || obj.icon_text || obj.voucher_label || '').toLowerCase();
        var code = String(obj.voucher_code || obj.code || '').toUpperCase();
        
        // 2. FREE SHIPPING / FREESHIP
        if (obj.is_free_shipping || obj.fsv || obj.free_shipping ||
            name.includes('freeship') || name.includes('free ship') || name.includes('vận chuyển') ||
            label.includes('freeship') || label.includes('shipping') ||
            code.includes('FS') || code.includes('FREESHIP')) {
            return 'freeship';
        }
        
        // 3. XTRA voucher
        if (name.includes('xtra') || label.includes('xtra') || code.includes('XTRA')) {
            return 'xtra';
        }
        
        // 4. BANK / PARTNER voucher
        if (name.includes('bank') || name.includes('visa') || name.includes('master') ||
            name.includes('momo') || name.includes('zalopay') || name.includes('airpay') ||
            name.includes('shopeepay') || name.includes('vnpay') || name.includes('payment') ||
            label.includes('bank') || label.includes('partner')) {
            return 'bank';
        }
        
        // 5. LIVE voucher
        if (obj.display_channel_list && obj.display_channel_list.includes(4)) return 'live';
        if (name.includes('live') || label.includes('live') || name.includes('stream')) {
            return 'live';
        }
        
        // 6. FOLLOW voucher
        if (name.includes('follow') || name.includes('theo dõi') || label.includes('follow')) {
            return 'follow';
        }
        
        // 7. CATEGORY voucher (ngành hàng)
        if (obj.category_id || obj.catid || obj.category_ids) return 'category';
        if (name.includes('ngành') || name.includes('category') || label.includes('ngành')) {
            return 'category';
        }
        
        // 8. SHOP voucher (Shopee API code 1, or has shop_id)
        if (parseInt(obj.voucher_type) === 1 || parseInt(obj.type) === 1) return 'shop';
        var shopId = obj.shop_id || obj.shopid || obj.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0' && shopId !== 0) {
            return 'shop';
        }
        
        // 9. COIN CASHBACK
        if (obj.reward_type == 3 || name.includes('xu') || name.includes('coin')) {
            return 'cashback';
        }
        
        // Default: PLATFORM voucher (truly applies to ALL products)
        return 'platform';
    }
    
    // Detect voucher source (Shopee platform or Seller)
    function detectVoucherSource(obj) {
        var vType = detectVoucherType(obj);
        // These types are from sellers
        if (['shop', 'product', 'live', 'follow'].includes(vType)) {
            return 'seller';
        }
        // Check shop_id as fallback
        var shopId = obj.shop_id || obj.shopid || obj.shop_idz || '';
        if (shopId && String(shopId).length > 0 && shopId !== '0' && shopId !== 0) {
            return 'seller';
        }
        // These are platform vouchers
        return 'shopee';
    }
    
    // Get nice label for voucher type
    function getTypeLabel(vType) {
        var labels = {
            'platform': '🏷️ Toàn sàn',
            'shop': '🏪 Mã Shop',
            'product': '📦 Mã SP',
            'freeship': '🚛 Freeship',
            'xtra': '⚡ Xtra',
            'category': '📂 Ngành hàng',
            'bank': '💳 Bank',
            'live': '📺 Live',
            'follow': '👤 Follow',
            'cashback': '🪙 Hoàn xu'
        };
        return labels[vType] || '❓ Khác';
    }
    
    function extractVouchers(obj, source) {
        if (!obj) return;
        if (Array.isArray(obj)) {
            obj.forEach(function(item) { extractVouchers(item, source);});
        } else if (typeof obj === 'object') {
            if (obj.voucher_code || obj.code || obj.promotionid) {
                var vType = detectVoucherType(obj);
                var vSource = detectVoucherSource(obj);
                var v = {
                    code:obj.voucher_code || obj.code || obj.promotionid,
                    discount:formatDiscount(obj),
                    min_spend:formatMinSpend(obj),
                    shop_id:String(obj.shop_id || obj.shopid || obj.shop_idz || ''),
                    voucher_type:vType,
                    voucher_source:vSource,
                    type_label:getTypeLabel(vType),
                    // Raw data for accurate import
                    raw_voucher_type:obj.voucher_type || obj.type || null,
                    raw_reward_type:obj.reward_type || null,
                    discount_amount:obj.discount_amount || null,
                    discount_percentage:obj.discount_percentage || null,
                    discount_value:obj.discount_value || null,
                    max_price:obj.max_price || obj.max_discount || null,
                    min_basket_price:obj.min_basket_price || null,
                    end_time:obj.end_time || null,
                    category_id:obj.category_id || obj.catid || null,
                    item_ids:obj.item_id_list || obj.item_ids || null,
                    voucher_name:obj.voucher_name || obj.name || null,
                    // Save voucher data (promotionid + signature required for save link)
                    promotionid:obj.promotionid || obj.promotion_id || obj.voucher_promotionid || null,
                    signature:obj.signature || obj.voucher_signature || null
                };
                if (v.code && !allVouchers.find(function(x) { return x.code === v.code;})) {
                    allVouchers.push(v);
                    var sourceIcon = vSource === 'seller' ? '🏪' : '🏷️';
                    console.log('%c✅ ' + v.type_label + ' | ' + v.code + ' | ' + v.discount + ' | Min: ' + v.min_spend, 
                        vSource === 'seller' ? 'color:#FF5722;font-weight:bold' : 'color:#4CAF50;font-weight:bold');
                }
            }
            Object.values(obj).forEach(function(val) { extractVouchers(val, source);});
        }
    }
    
    // Stats display
    function updateStats() {
        var stats = { platform:0, shop:0, product:0, freeship:0, xtra:0, category:0, bank:0, live:0, follow:0, cashback:0};
        allVouchers.forEach(function(v) { stats[v.voucher_type] = (stats[v.voucher_type] || 0) + 1;});
        var statText = 'TONG: ' + allVouchers.length;
        if (stats.platform) statText += ' | Toan san: ' + stats.platform;
        if (stats.shop) statText += ' | Shop: ' + stats.shop;
        if (stats.product) statText += ' | SP: ' + stats.product;
        if (stats.freeship) statText += ' | Freeship: ' + stats.freeship;
        if (stats.xtra) statText += ' | Xtra: ' + stats.xtra;
        if (stats.category) statText += ' | Nganh: ' + stats.category;
        return statText;
    }
    
    // Create UI
    var btn = document.createElement('button');
    btn.innerHTML = '💾 Tải ' + allVouchers.length + ' mã';
    btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99999;padding:15px 25px;background:linear-gradient(135deg,#673AB7,#E91E63);color:#fff;border:none;border-radius:15px;font-size:16px;font-weight:bold;cursor:pointer;box-shadow:0 8px 30px rgba(103,58,183,0.5)';
    document.body.appendChild(btn);
    
    setInterval(function() { 
        btn.innerHTML = '💾 ' + allVouchers.length + ' mã | Bấm để tải'; 
        console.log('%c📊 ' + updateStats(), 'color:#9C27B0;font-weight:bold');
    }, 3000);
    
    btn.onclick = function() {
        var blob = new Blob([JSON.stringify(allVouchers, null, 2)], {type: 'application/json'});
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'shopee_vouchers_' + Date.now() + '.json';
        a.click();
        console.log('%c📥 Đã tải ' + allVouchers.length + ' mã!', 'color:#4CAF50;font-weight:bold;font-size:16px');
        console.log('%c📊 THỐNG KÊ: ' + updateStats(), 'color:#E91E63;font-weight:bold');
    };
    
    console.log('%c📌 Cuộn trang Shopee để thu thập vouchers!','color:#FF9800;font-weight:bold;font-size:14px');
    console.log('%c💡 Script tự động phân loại:Toàn sàn, Shop, Freeship, Xtra, Ngành hàng, Bank, Live...','color:#2196F3;font-size:12px');
})();`;

    // ========== RENDER ==========
    return (
        <div className="flex flex-col animate-fade-in">
            {/* Header - Only show on desktop OR for Admin (to show tabs) */}
            {isAdmin && (
                <div className="bg-white p-3 rounded-2xl border-2 border-[#FFD4E5] shadow-sm mb-3">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-gradient-to-br from-[#FF69B4] to-[#FF1493] rounded-lg">
                            <ShoppingBag className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="font-black text-sm text-[#4A4A4A] truncate">
                                💖 Voucher Manager Pro
                            </h3>
                            <p className="text-xs text-[#BA55D3]">
                                Quản lý, Import & Tìm Mã
                            </p>
                        </div>
                    </div>

                    {/* Tabs - Only for Admin */}
                    <div className="flex gap-1">
                        {['database', 'import', 'search'].map(tab => {
                            const isActive = activeTab === tab;
                            const baseClass = "flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-xl font-bold text-xs transition-all";
                            const activeClass = tab === 'database'
                                ? "bg-gradient-to-r from-[#673AB7] to-[#9C27B0] text-white shadow-md"
                                : tab === 'import'
                                    ? "bg-gradient-to-r from-[#4CAF50] to-[#2E7D32] text-white shadow-md"
                                    : "bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md";

                            const inactiveClass = "bg-[#FFF0F5] text-[#BA55D3] border border-[#FFD4E5]";

                            return (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`${baseClass} ${isActive ? activeClass : inactiveClass}`}
                                >
                                    {tab === 'database' && <><Database className="w-3 h-3" /> Quản Lý</>}
                                    {tab === 'import' && <><Upload className="w-3 h-3" /> Import</>}
                                    {tab === 'search' && <><Sparkles className="w-3 h-3" /> Tìm Mã</>}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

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

            {/* TAB:DATABASE MANAGEMENT-IMPROVED UX */}
            {activeTab === 'database' && (
                <div className="flex-1 bg-white rounded-2xl border-2 border-[#FFD4E5] overflow-hidden shadow-sm flex flex-col">
                    {/* Stats Summary */}
                    <div className="grid grid-cols-3 gap-2 p-3 bg-gradient-to-r from-[#FFE4EC] to-[#FFF0F5] border-b-2 border-[#FFD4E5]">
                        <div className="text-center p-2 bg-white rounded-lg shadow-sm">
                            <div className="text-2xl font-black text-[#673AB7]">{allVouchers.length}</div>
                            <div className="text-xs text-gray-500">Tổng mã</div>
                        </div>
                        <div className="text-center p-2 bg-white rounded-lg shadow-sm">
                            <div className="text-2xl font-black text-[#4CAF50]">
                                {allVouchers.filter(v => !v.shop_id || v.shop_id === '').length}
                            </div>
                            <div className="text-xs text-gray-500">Mã Shopee</div>
                        </div>
                        <div className="text-center p-2 bg-white rounded-lg shadow-sm">
                            <div className="text-2xl font-black text-[#FF5722]">
                                {allVouchers.filter(v => v.shop_id && v.shop_id !== '').length}
                            </div>
                            <div className="text-xs text-gray-500">Mã Shop</div>
                        </div>
                    </div>

                    {/* Search, Filter & Actions Bar */}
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
                            <select
                                className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                                onChange={(e) => {
                                    // Filter logic
                                    if (e.target.value === 'all') {
                                        loadVouchersFromDB();
                                    }
                                }}
                            >
                                <option value="all">📋 Tất cả</option>
                                <option value="shopee">🏷️ Mã Shopee</option>
                                <option value="shop">🏪 Mã Shop</option>
                            </select>
                            <button
                                onClick={loadVouchersFromDB}
                                className="p-2 bg-[#673AB7] text-white rounded-lg hover:bg-[#512DA8] transition"
                                title="Refresh"
                            >
                                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                            </button>
                        </div>

                        {/* Quick Actions */}
                        <div className="flex flex-wrap gap-2 text-xs">
                            <button
                                onClick={selectAll}
                                className="px-3 py-1.5 bg-[#E3F2FD] text-[#1976D2] rounded-full hover:bg-[#BBDEFB] transition"
                            >
                                ☑️ {selectedIds.length === allVouchers.length ? 'Bỏ chọn' : 'Chọn tất cả'}
                            </button>
                            {selectedIds.length > 0 && (
                                <>
                                    <button
                                        onClick={() => {
                                            const codes = allVouchers
                                                .filter(v => selectedIds.includes(v.id))
                                                .map(v => v.code)
                                                .join('\n');
                                            navigator.clipboard.writeText(codes);
                                            setSuccessMessage(`Đã copy ${selectedIds.length} mã!`);
                                        }}
                                        className="px-3 py-1.5 bg-[#E8F5E9] text-[#2E7D32] rounded-full hover:bg-[#C8E6C9] transition"
                                    >
                                        📋 Copy {selectedIds.length} mã
                                    </button>
                                    <button
                                        onClick={deleteSelected}
                                        className="px-3 py-1.5 bg-[#FFEBEE] text-[#C62828] rounded-full hover:bg-[#FFCDD2] transition"
                                    >
                                        🗑️ Xóa {selectedIds.length} mã
                                    </button>
                                </>
                            )}
                            <button
                                onClick={() => {
                                    const codes = allVouchers.map(v => v.code).join('\n');
                                    navigator.clipboard.writeText(codes);
                                    setSuccessMessage(`Đã copy tất cả ${allVouchers.length} mã!`);
                                }}
                                className="px-3 py-1.5 bg-[#FFF3E0] text-[#E65100] rounded-full hover:bg-[#FFE0B2] transition"
                            >
                                📋 Copy tất cả
                            </button>
                        </div>
                    </div>

                    {/* Table Header */}
                    <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-gray-100 text-xs font-bold text-gray-600 border-b">
                        <div className="col-span-1 flex items-center">
                            <input
                                type="checkbox"
                                checked={selectedIds.length === allVouchers.length && allVouchers.length > 0}
                                onChange={selectAll}
                                className="w-4 h-4"
                            />
                        </div>
                        <div className="col-span-3">MÃ CODE</div>
                        <div className="col-span-2">GIẢM</div>
                        <div className="col-span-2">ĐƠN MIN</div>
                        <div className="col-span-2">LOẠI</div>
                        <div className="col-span-2 text-center">THAO TÁC</div>
                    </div>

                    {/* Voucher List-Table Style */}
                    <div className="flex-1 overflow-y-auto" style={{ maxHeight: '350px' }}>
                        {allVouchers.length === 0 ? (
                            <div className="text-center py-10">
                                <div className="text-5xl mb-3">📭</div>
                                <p className="text-gray-500">Chưa có mã nào trong database</p>
                                <p className="text-sm text-gray-400 mt-1">Vào tab Import để thêm mã</p>
                            </div>
                        ) : (
                            allVouchers.map((v, idx) => (
                                <div
                                    key={v.id}
                                    className={`grid grid-cols-12 gap-2 px-3 py-2 border-b border-gray-100 items-center text-sm hover:bg-[#FFF0F5] transition ${selectedIds.includes(v.id) ? 'bg-[#FCE4EC]' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                                        }`}
                                >
                                    {editingId === v.id ? (
                                        // Edit Mode-Inline
                                        <>
                                            <div className="col-span-1">
                                                <input type="checkbox" checked disabled className="w-4 h-4" />
                                            </div>
                                            <div className="col-span-3">
                                                <input
                                                    className="w-full p-1 border rounded text-xs"
                                                    value={editForm.code}
                                                    onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-2">
                                                <input
                                                    className="w-full p-1 border rounded text-xs"
                                                    value={editForm.discount}
                                                    onChange={(e) => setEditForm({ ...editForm, discount: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-2">
                                                <input
                                                    className="w-full p-1 border rounded text-xs"
                                                    value={editForm.min_spend}
                                                    onChange={(e) => setEditForm({ ...editForm, min_spend: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-2">
                                                <select
                                                    className="w-full p-1 border rounded text-xs"
                                                    value={editForm.voucher_type}
                                                    onChange={(e) => setEditForm({ ...editForm, voucher_type: e.target.value })}
                                                >
                                                    <option value="platform">Shopee</option>
                                                    <option value="shop">Shop</option>
                                                </select>
                                            </div>
                                            <div className="col-span-2 flex gap-1 justify-center">
                                                <button onClick={saveEdit} className="px-2 py-1 bg-[#4CAF50] text-white rounded text-xs">✓</button>
                                                <button onClick={() => setEditingId(null)} className="px-2 py-1 bg-gray-400 text-white rounded text-xs">✗</button>
                                            </div>
                                        </>
                                    ) : (
                                        // View Mode-Compact Row
                                        <>
                                            <div className="col-span-1">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(v.id)}
                                                    onChange={() => toggleSelect(v.id)}
                                                    className="w-4 h-4"
                                                />
                                            </div>
                                            <div className="col-span-3 font-mono font-bold text-[#673AB7] truncate flex items-center gap-1" title={v.code}>
                                                {v.is_pinned === 1 && <span className="text-red-500">📌</span>}
                                                {v.code}
                                            </div>
                                            <div className="col-span-2 text-[#E91E63] font-bold">
                                                {v.discount || 'N/A'}
                                            </div>
                                            <div className="col-span-2 text-gray-600">
                                                {v.min_spend || '0đ'}
                                            </div>
                                            <div className="col-span-2">
                                                <span className={`px-2 py-0.5 rounded-full text-xs ${v.shop_id && v.shop_id !== ''
                                                    ? 'bg-orange-100 text-orange-600'
                                                    : 'bg-purple-100 text-purple-600'
                                                    }`}>
                                                    {v.shop_id && v.shop_id !== '' ? '🏪' : '🏷️'}
                                                </span>
                                            </div>
                                            <div className="col-span-2 flex gap-1 justify-center">
                                                <button
                                                    onClick={() => copyToClipboard(v.code)}
                                                    className="p-1.5 bg-[#E8F5E9] text-[#2E7D32] rounded hover:bg-[#C8E6C9] transition"
                                                    title="Copy"
                                                >
                                                    <Copy className="w-3 h-3" />
                                                </button>
                                                <button
                                                    onClick={() => startEdit(v)}
                                                    className="p-1.5 bg-[#E3F2FD] text-[#1976D2] rounded hover:bg-[#BBDEFB] transition"
                                                    title="Sửa"
                                                >
                                                    <Edit3 className="w-3 h-3" />
                                                </button>
                                                <button
                                                    onClick={() => togglePin(v.id)}
                                                    className={`p-1.5 rounded transition ${v.is_pinned === 1
                                                        ? 'bg-red-100 text-red-600 hover:bg-red-200'
                                                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                                                    title={v.is_pinned === 1 ? 'Bỏ ghim' : 'Ghim mã này'}
                                                >
                                                    📌
                                                </button>
                                                <button
                                                    onClick={() => deleteVoucher(v.code)}
                                                    className="p-1.5 bg-[#FFEBEE] text-[#C62828] rounded hover:bg-[#FFCDD2] transition"
                                                    title="Xóa"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer with info */}
                    <div className="p-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 text-center">
                        Hiển thị {allVouchers.length} mã • {selectedIds.length} đang chọn
                    </div>
                </div>
            )}

            {/* TAB:IMPORT */}
            {activeTab === 'import' && (
                <div className="bg-white rounded-2xl border-2 border-[#FFD4E5] p-4 shadow-sm space-y-4">
                    {/* Script Section */}
                    <div className="bg-gradient-to-r from-[#EDE7F6] to-[#E8EAF6] border-2 border-[#673AB7] rounded-xl p-3">
                        <p className="text-sm text-[#512DA8] font-bold mb-2">🎯 Bước 1:Chạy Script Quét</p>
                        <p className="text-xs text-[#5E35B1] mb-3">Mở trang Shopee → F12 → Console → Paste script → Enter</p>
                        <div className="relative">
                            <pre className="bg-[#1E1E1E] text-[#DCDCAA] p-3 rounded-lg text-xs overflow-x-auto max-h-32">{voucherScript.substring(0, 200)}...</pre>
                            <button
                                onClick={() => { navigator.clipboard.writeText(voucherScript); setSuccessMessage('Đã copy script!'); }}
                                className="absolute top-2 right-2 px-3 py-1 bg-[#FF69B4] text-white rounded text-xs font-bold"
                            >
                                📋 COPY
                            </button>
                        </div>
                    </div>

                    {/* File Import */}
                    <div className="bg-gradient-to-r from-[#E8F5E9] to-[#C8E6C9] border-2 border-[#4CAF50] rounded-xl p-3">
                        <p className="text-sm text-[#2E7D32] font-bold mb-2">📁 Bước 2:Import File JSON</p>
                        <input
                            type="file"
                            ref={fileInputRef}
                            accept=".json"
                            onChange={handleFileImport}
                            className="hidden"
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full py-3 bg-gradient-to-r from-[#4CAF50] to-[#2E7D32] text-white rounded-xl font-bold flex items-center justify-center gap-2"
                        >
                            <Upload className="w-5 h-5" /> Chọn File JSON
                        </button>
                    </div>

                    {/* Manual Entry */}
                    <div className="bg-gradient-to-r from-[#FFF3E0] to-[#FFE0B2] border-2 border-[#FF9800] rounded-xl p-3">
                        <p className="text-sm text-[#E65100] font-bold mb-2">✍️ Hoặc:Nhập Tay</p>
                        <div className="space-y-2">
                            <input
                                type="text"
                                placeholder="Mã voucher *"
                                className="w-full p-2 border rounded text-sm uppercase"
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value)}
                            />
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
                                            <option value="category">Ngành hàng</option>
                                            <option value="xtra">Xtra</option>
                                            <option value="freeship">Freeship</option>
                                            <option value="bank">Bank/Partner</option>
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

                            {/* Save Voucher - Checkbox + Link */}
                            <div className="bg-white rounded-lg border border-[#FFCC80] p-3 space-y-2">
                                {/* Explanation */}
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs">
                                    <p className="font-bold text-blue-700 mb-1">📌 Phân biệt Mã Lưu vs Mã Nhập:</p>
                                    <ul className="text-blue-600 space-y-0.5 list-disc list-inside">
                                        <li><b>Mã Lưu:</b> User phải click link để lưu mã vào tài khoản trước</li>
                                        <li><b>Mã Nhập:</b> User chỉ cần copy code paste vào ô giảm giá khi checkout</li>
                                    </ul>
                                </div>

                                {/* Is Save Type Checkbox */}
                                <label className="flex items-center gap-2 p-2 bg-green-50 rounded-lg border border-green-200 cursor-pointer hover:bg-green-100 transition">
                                    <input
                                        type="checkbox"
                                        checked={manualIsSaveType}
                                        onChange={(e) => setManualIsSaveType(e.target.checked)}
                                        className="w-4 h-4 accent-green-600"
                                    />
                                    <span className="text-sm font-bold text-green-700">💾 Đây là Mã Lưu (cần click link để lưu)</span>
                                </label>

                                {/* Save Link Input - only show if is save type */}
                                {manualIsSaveType && (
                                    <div className="bg-green-50 border border-green-300 rounded-lg p-2">
                                        <label className="text-xs font-bold text-green-700 block mb-1">
                                            🔗 Link lưu mã (copy từ nút "Lưu" trên Shopee):
                                        </label>
                                        <input
                                            placeholder="https://shopee.co.id/..."
                                            className="w-full p-2 border border-green-400 rounded text-sm focus:border-green-600 focus:ring-1 focus:ring-green-500 outline-none"
                                            value={manualSaveLink}
                                            onChange={(e) => setManualSaveLink(e.target.value)}
                                        />
                                        {manualSaveLink ? (
                                            <p className="text-xs text-green-600 font-bold mt-1">✅ Đã có link lưu mã</p>
                                        ) : (
                                            <p className="text-xs text-orange-500 mt-1">⚠️ Vui lòng nhập link lưu mã</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Pin Voucher Checkbox */}
                            <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-[#FFCC80] cursor-pointer hover:bg-[#FFF8E1] transition">
                                <input
                                    type="checkbox"
                                    checked={manualIsPinned}
                                    onChange={(e) => setManualIsPinned(e.target.checked)}
                                    className="w-4 h-4 accent-[#FF5722]"
                                />
                                <span className="text-sm font-bold text-[#E65100]">📌 Ghim mã này (hiển thị đầu tiên)</span>
                            </label>

                            <button onClick={handleAddManual} className="w-full py-2 bg-[#FF9800] text-white rounded-lg font-bold hover:bg-[#F57C00] transition">
                                <Plus className="w-4 h-4 inline mr-1" /> Thêm Mã
                            </button>
                        </div>
                    </div>

                    {/* Imported Files History */}
                    <div className="bg-gradient-to-r from-[#E3F2FD] to-[#BBDEFB] border-2 border-[#2196F3] rounded-xl p-3">
                        <div className="flex justify-between items-center mb-2">
                            <p className="text-sm text-[#1565C0] font-bold">📁 Lịch Sử Import ({importedFiles.length} files)</p>
                            <button onClick={loadImportedFiles} className="text-xs text-[#1976D2] hover:underline">
                                <RefreshCw className="w-3 h-3 inline mr-1" />Refresh
                            </button>
                        </div>

                        {importedFiles.length === 0 ? (
                            <p className="text-xs text-[#1976D2] italic">Chưa có file nào được import</p>
                        ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {importedFiles.map((file) => (
                                    <div key={file.id} className="flex items-center justify-between bg-white rounded-lg p-2 text-xs">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-[#1565C0] truncate">{file.filename}</p>
                                            <p className="text-gray-500">{file.voucher_count} mã | {new Date(file.created_at).toLocaleDateString('vi-VN')}</p>
                                        </div>
                                        <div className="flex gap-1 ml-2">
                                            <button
                                                onClick={() => viewImportedFile(file.id)}
                                                className="px-2 py-1 bg-[#2196F3] text-white rounded text-xs"
                                            >
                                                👁️
                                            </button>
                                            <button
                                                onClick={() => deleteImportedFile(file.id, file.voucher_count)}
                                                className="px-2 py-1 bg-red-500 text-white rounded text-xs"
                                            >
                                                🗑️
                                            </button>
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
                                    <button onClick={() => setViewingFile(null)} className="text-gray-400 hover:text-gray-600">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="max-h-32 overflow-y-auto">
                                    {viewingFile.vouchers && viewingFile.vouchers.map((v, idx) => (
                                        <div key={idx} className="flex justify-between items-center py-1 border-b text-xs">
                                            <span className="font-mono text-[#673AB7]">{v.code}</span>
                                            <span className="text-gray-500">{v.discount}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB:SMART SEARCH */}
            {activeTab === 'search' && (
                <div className="space-y-3">
                    {/* Search Input - Clean and simple */}
                    <div className="bg-gradient-to-r from-[#FCE4EC] to-[#F8BBD9] rounded-xl p-3">
                        <p className="text-xs text-[#C2185B] font-bold mb-2">🔍 Nhập link sản phẩm Shopee</p>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="https://shopee.co.id/..."
                                className="flex-1 px-3 py-2.5 border-2 border-[#FFD4E5] rounded-lg text-sm focus:border-[#FF69B4] outline-none bg-white"
                                value={productLink}
                                onChange={(e) => setProductLink(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && checkApplicable()}
                            />
                            <button
                                onClick={checkApplicable}
                                disabled={loading}
                                className="px-4 py-2.5 bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white rounded-lg font-bold shadow-md disabled:opacity-50"
                            >
                                {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    {/* Product Info - Enhanced */}
                    {productInfo && (
                        <div className="bg-[#E3F2FD] border-2 border-[#2196F3] rounded-xl p-3">
                            <div className="flex items-start gap-3">
                                {productDetails?.image && (
                                    <img
                                        src={productDetails.image}
                                        alt="Product"
                                        className="w-16 h-16 object-cover rounded-lg border"
                                    />
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-[#1565C0] text-sm mb-1 truncate">
                                        📦 {productDetails?.name || 'Sản phẩm'}
                                    </p>
                                    <p className="text-xs text-[#1976D2]">
                                        Shop: <span className="font-mono">{productInfo.shop_id}</span> |
                                        Item: <span className="font-mono">{productInfo.item_id}</span>
                                    </p>
                                    {productDetails?.price_formatted && (
                                        <p className="text-xs text-[#1565C0] font-bold mt-1">
                                            💰 Giá: {productDetails.price_formatted}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Validation buttons removed - Shopee API restrictions */}
                        </div>
                    )}

                    {/* No results */}
                    {shopeeVouchers.length === 0 && shopVouchers.length === 0 && productInfo && (
                        <div className="text-center py-6 text-[#BA55D3]">
                            <p className="text-2xl mb-2">🤷</p>
                            <p>Không tìm thấy mã nào áp dụng được</p>
                        </div>
                    )}

                    {/* SHOPEE VOUCHERS */}
                    {shopeeVouchers.length > 0 && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-lg">🏷️</span>
                                <span className="font-bold text-[#673AB7]">Mã Shopee ({shopeeVouchers.length})</span>
                            </div>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {shopeeVouchers.map((v, idx) => (
                                    <div key={idx} className="bg-gradient-to-r from-[#EDE7F6] to-white border-2 border-[#673AB7] rounded-xl p-3">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                    {v.is_pinned === 1 && (
                                                        <span className="text-xs px-2 py-0.5 rounded bg-red-500 text-white font-bold animate-pulse">
                                                            📌 Ghim
                                                        </span>
                                                    )}
                                                    <span className="bg-[#673AB7] text-white px-2 py-0.5 rounded text-sm font-bold select-none">{v.code}</span>
                                                    <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-600">
                                                        {v.type_label || 'Toàn sàn'}
                                                    </span>
                                                    {isSaveVoucher(v) ? (
                                                        <span className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-600 font-bold">
                                                            💾 Mã lưu
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                                            📋 Mã nhập
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-600">💰 {v.discount} | 📦 Min: {v.min_spend}</p>
                                                {v.expires_at && (
                                                    <p className="text-xs text-orange-500">⏰ Hết hạn: {v.expires_at}</p>
                                                )}
                                            </div>
                                            <div className="flex gap-1 flex-wrap">
                                                {isSaveVoucher(v) ? (
                                                    <button
                                                        onClick={() => saveVoucherAndRedirect(v)}
                                                        className="px-2 py-1.5 bg-gradient-to-r from-[#4CAF50] to-[#2E7D32] text-white rounded-lg font-bold text-xs hover:from-[#43A047] hover:to-[#1B5E20] transition shadow-md"
                                                    >
                                                        💾 LƯU
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => copyCodeAndRedirect(v.code)}
                                                        className="px-2 py-1.5 bg-[#673AB7] text-white rounded-lg font-bold text-xs hover:bg-[#512DA8] transition"
                                                    >
                                                        📋 COPY
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* SHOP VOUCHERS */}
                    {shopVouchers.length > 0 && (
                        <div className="space-y-2 mt-4">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-lg">🏪</span>
                                <span className="font-bold text-[#FF5722]">Mã Shop ({shopVouchers.length})</span>
                            </div>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {shopVouchers.map((v, idx) => (
                                    <div key={idx} className="bg-gradient-to-r from-[#FFF3E0] to-white border-2 border-[#FF5722] rounded-xl p-3">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                    {v.is_pinned === 1 && (
                                                        <span className="text-xs px-2 py-0.5 rounded bg-red-500 text-white font-bold animate-pulse">
                                                            📌 Ghim
                                                        </span>
                                                    )}
                                                    <span className="bg-[#FF5722] text-white px-2 py-0.5 rounded text-sm font-bold select-none">{v.code}</span>
                                                    <span className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-600">
                                                        {v.type_label || 'Mã Shop'}
                                                    </span>
                                                    {isSaveVoucher(v) ? (
                                                        <span className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-600 font-bold">
                                                            💾 Mã lưu
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                                            📋 Mã nhập
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-600">💰 {v.discount} | 📦 Min: {v.min_spend}</p>
                                                {v.expires_at && (
                                                    <p className="text-xs text-orange-500">⏰ Hết hạn: {v.expires_at}</p>
                                                )}
                                            </div>
                                            <div className="flex gap-1 flex-wrap">
                                                {isSaveVoucher(v) ? (
                                                    <button
                                                        onClick={() => saveVoucherAndRedirect(v)}
                                                        className="px-2 py-1.5 bg-gradient-to-r from-[#4CAF50] to-[#2E7D32] text-white rounded-lg font-bold text-xs hover:from-[#43A047] hover:to-[#1B5E20] transition shadow-md"
                                                    >
                                                        💾 LƯU
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => copyCodeAndRedirect(v.code)}
                                                        className="px-2 py-1.5 bg-[#FF5722] text-white rounded-lg font-bold text-xs hover:bg-[#E64A19] transition"
                                                    >
                                                        📋 COPY
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ShopeeVoucherTool;