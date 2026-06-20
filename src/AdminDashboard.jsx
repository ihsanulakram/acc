import React, { useState, useEffect } from 'react';
import { Users, Trash2, Database, Shield, Plus, X, Search, Clock, Save, Edit2, ChevronLeft, ArrowRight, Package, Upload, Flame, Heart, Ticket, Link, Code, Copy, AlertCircle, CheckCircle, Terminal, ShoppingBag, Download, Zap, MessageCircle, Share2, Filter } from 'lucide-react';
import { API_BASE_URL } from './config';
import ShopeeVoucherTool from './ShopeeVoucherTool';
import AutoSaveShopee from './AutoSaveShopee';
import TemplateLinkTool from './TemplateLinkTool';

// Robust clipboard copy - works on mobile/tablet
const copyToClipboard = async (text) => {
    // Try modern Clipboard API first
    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) {
            console.log('Clipboard API failed, trying fallback...');
        }
    }

    // Fallback: Create a hidden textarea and use execCommand
    try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();

        // For iOS
        textarea.setSelectionRange(0, text.length);

        const success = document.execCommand('copy');
        document.body.removeChild(textarea);
        return success;
    } catch (e) {
        console.error('Fallback copy failed:', e);
        return false;
    }
};

const AdminDashboard = ({ user, onClose }) => {
    const [activeTab, setActiveTab] = useState('users'); // users | data | settings | vouchers
    const [users, setUsers] = useState([]);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(false);


    // Drill Down State
    const [selectedBatch, setSelectedBatch] = useState(null); // If set, show product list
    const [batchProducts, setBatchProducts] = useState([]);
    const [productSearch, setProductSearch] = useState('');

    // Modals
    const [editingBatch, setEditingBatch] = useState(null);
    const [editingProduct, setEditingProduct] = useState(null);
    const [editingUser, setEditingUser] = useState(null);

    // Form Add User
    const [newUser, setNewUser] = useState({ username: '', password: '', rank: 'Free' });

    // Settings State
    const [affConfig, setAffConfig] = useState({ cookies: '', headers: '' });

    // Community Bubble Content State
    const [communityContent, setCommunityContent] = useState({
        title: 'Cộng đồng Flash Sale',
        description: 'Tham gia ngay để cập nhật mã giảm giá nhanh nhất!',
        links: [
            { name: 'Nhóm Telegram', url: 'https://t.me/vuvumiu', icon: 'telegram' },
            { name: 'Nhóm Zalo', url: 'https://zalo.me/g/vpjqyo440', icon: 'zalo' },
            { name: 'Nhóm Facebook 1', url: 'https://bom.so/vuvumiu', icon: 'facebook' },
            { name: 'Nhóm Facebook 2', url: 'https://bom.so/GRjenjenlyi', icon: 'facebook' }
        ]
    });

    // Contact Messages State
    const [contactMessages, setContactMessages] = useState([]);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [replyText, setReplyText] = useState('');

    // Shopee Price Filter State
    const [filterDiscount, setFilterDiscount] = useState(70);

    useEffect(() => {
        loadData();
    }, [activeTab]);

    const loadData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'users') {
                const res = await fetch(`${API_BASE_URL}/admin_api.php?action=list_users`);
                const data = await res.json();
                if (data.status === 'success') setUsers(data.data);
            } else if (activeTab === 'data') {
                const res = await fetch(`${API_BASE_URL}/get_batches.php`);
                const data = await res.json();
                if (data.status === 'success') setBatches(data.data);
            } else if (activeTab === 'settings') {
                const res = await fetch(`${API_BASE_URL}/settings_api.php?action=get_settings`);
                const data = await res.json();
                if (data.status === 'success') {
                    setAffConfig({
                        cookies: data.data.aff_cookies || '{}',
                        headers: data.data.aff_headers || '{}'
                    });
                    // Load community content
                    if (data.data.community_content) {
                        try {
                            const parsed = JSON.parse(data.data.community_content);
                            if (parsed) setCommunityContent(parsed);
                        } catch (e) {
                            console.log('Error parsing community content');
                        }
                    }
                }
            } else if (activeTab === 'contact') {
                const res = await fetch(`${API_BASE_URL}/contact_api.php?action=list`);
                const data = await res.json();
                if (data.success) setContactMessages(data.messages || []);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // --- USER ACTIONS ---
    const handleDeleteUser = async (id) => {
        if (!confirm('Bạn có chắc muốn xóa thành viên này?')) return;
        await fetch(`${API_BASE_URL}/admin_api.php?action=delete_user&id=${id}`);
        loadData();
    };

    const handleUpdateUser = async () => {
        if (!editingUser) return;
        try {
            const res = await fetch(`${API_BASE_URL}/admin_api.php?action=update_user`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: editingUser.id,
                    rank: editingUser.rank,
                    password: editingUser.newPassword || ''
                })
            });
            const data = await res.json();
            if (data.status === 'success') {
                setEditingUser(null);
                loadData();
                alert('✅ Cập nhật thành công!');
            } else {
                alert('❌ ' + data.message);
            }
        } catch (e) {
            alert('❌ Lỗi: ' + e.message);
        }
    };

    // --- SAVE COMMUNITY CONTENT ---
    const saveCommunityContent = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/settings_api.php?action=save_settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    community_content: JSON.stringify(communityContent)
                })
            });
            const data = await res.json();
            if (data.status === 'success') {
                alert('✅ Đã lưu nội dung cộng đồng!');
            } else {
                alert('❌ Lỗi: ' + data.message);
            }
        } catch (e) {
            console.error(e);
            alert('❌ Lỗi kết nối server!');
        }
    };

    const handleAddUser = async (e) => {
        e.preventDefault();
        await fetch(`${API_BASE_URL}/admin_api.php?action=add_user`, {
            method: 'POST',
            body: JSON.stringify(newUser)
        });
        setNewUser({ username: '', password: '', rank: 'Free' });
        loadData();
    };

    // --- DATA ACTIONS ---
    const handleViewBatch = async (batch) => {
        setSelectedBatch(batch);
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/admin_api.php?action=get_batch_products&batch_id=${batch.id}`);
            const data = await res.json();
            if (data.status === 'success') setBatchProducts(data.data);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateBatchName = async () => {
        if (!editingBatch || !editingBatch.batch_name) return;
        await fetch(`${API_BASE_URL}/admin_api.php?action=update_batch`, {
            method: 'POST',
            body: JSON.stringify({ id: editingBatch.id, name: editingBatch.batch_name })
        });
        setEditingBatch(null);
        loadData();
    };

    const handleDeleteBatch = async (id) => {
        if (!confirm('Xóa dữ liệu này sẽ mất hết sản phẩm bên trong. Tiếp tục?')) return;
        await fetch(`${API_BASE_URL}/admin_api.php?action=delete_batch&id=${id}`);
        if (selectedBatch?.id === id) setSelectedBatch(null);
        loadData();
    };

    const handleReplaceBatchData = async (batchId, type, e) => {
        const file = e.target.files[0];
        if (!file) return;

        let action = 'replace_batch_data';
        let confirmMsg = "CẢNH BÁO: Hành động này sẽ XÓA TOÀN BỘ dữ liệu cũ của đợt này và thay thế bằng file mới.\n\nBạn có chắc chắn muốn tiếp tục?";

        if (type === 'append') {
            action = 'append_batch_data';
            confirmMsg = "Bạn muốn BỔ SUNG thêm sản phẩm từ file này vào danh sách cũ?\n(Dữ liệu cũ sẽ được giữ nguyên).";
        }

        if (!confirm(confirmMsg)) {
            e.target.value = null;
            return;
        }

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                let items = [];
                if (parsed.items) items = parsed.items;
                else if (parsed.data && parsed.data.items) items = parsed.data.items;
                else if (Array.isArray(parsed)) items = parsed;
                else if (parsed.data && Array.isArray(parsed.data)) items = parsed.data;

                if (!items || items.length === 0) {
                    alert("File không chứa sản phẩm hợp lệ!");
                    return;
                }

                items = items.map(item => {
                    let finalItem = item.item_basic ? { ...item, ...item.item_basic } : item;
                    if (!finalItem.finalPrice) finalItem.finalPrice = finalItem.price || 0;
                    return finalItem;
                });

                setLoading(true);
                const res = await fetch(`${API_BASE_URL}/admin_api.php?action=${action}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ batch_id: batchId, items: items })
                });
                const data = await res.json();
                if (data.status === 'success') {
                    alert(data.message);
                    loadData();
                } else {
                    alert("Lỗi: " + data.message);
                }
            } catch (err) {
                console.error(err);
                alert("Lỗi xử lý file JSON!");
            } finally {
                setLoading(false);
                e.target.value = null; // Reset input
            }
        };
        reader.readAsText(file);
    };

    // --- PRODUCT ACTIONS ---
    const handleDeleteProduct = async (id) => {
        if (!confirm('Xóa sản phẩm này?')) return;
        await fetch(`${API_BASE_URL}/admin_api.php?action=delete_product&id=${id}&batch_id=${selectedBatch.id}`);
        handleViewBatch(selectedBatch); // Reload list
    };

    const handleUpdateProduct = async () => {
        await fetch(`${API_BASE_URL}/admin_api.php?action=update_product`, {
            method: 'POST',
            body: JSON.stringify(editingProduct)
        });
        setEditingProduct(null);
        handleViewBatch(selectedBatch);
    };

    // --- SETTINGS ACTIONS ---
    const [rawConfigInput, setRawConfigInput] = useState('');

    const saveSettings = async () => {
        try {
            if (!rawConfigInput.trim()) {
                alert("Vui lòng dán dữ liệu vào ô trống!");
                return;
            }

            let parsed;
            try {
                parsed = JSON.parse(rawConfigInput);
            } catch (e) {
                alert("Dữ liệu không phải là JSON hợp lệ!");
                return;
            }

            // SMART EXTRACT: Try to find cookies and headers
            let cookies = parsed.cookies || {};
            let headers = parsed.headers || {};

            // If headers are missing but exist in a nested 'data' or similar (advanced check)
            // But based on user input, they are at top level

            if (typeof cookies !== 'object' || typeof headers !== 'object') {
                alert("Cấu trúc JSON không đúng định dạng mong đợi (thiếu trường cookies hoặc headers).");
                return;
            }

            const res = await fetch(`${API_BASE_URL}/settings_api.php?action=save_settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    aff_cookies: JSON.stringify(cookies),
                    aff_headers: JSON.stringify(headers)
                })
            });
            const data = await res.json();
            if (data.status === 'success') {
                alert("✅ Đã lưu cấu hình thành công!");
                // Clear sensitive input visually but keep feature working
                setRawConfigInput('');
            } else {
                alert("❌ Lỗi: " + data.message);
            }
        } catch (e) {
            console.error("Lỗi save settings:", e);
            alert("Lỗi hệ thống: " + (e.message || e));
        }
    };

    // --- CONVERT ACTIONS ---
    const [convertInput, setConvertInput] = useState('');
    const [convertResults, setConvertResults] = useState([]);
    const [convertedText, setConvertedText] = useState(''); // Full text with links replaced
    const [convertErrors, setConvertErrors] = useState([]); // List of failed links with reasons
    const [toastMessage, setToastMessage] = useState(null); // Custom toast notification
    const [processedFile, setProcessedFile] = useState(null); // { name: '...', data: [...] }
    const [wrapLinks, setWrapLinks] = useState(true); // Toggle: true = wrap with vuvumiu.uk, false = keep Shopee link
    const [appendFooter, setAppendFooter] = useState(true); // Toggle: append group links at end
    const [footerText, setFooterText] = useState(`
Nhóm tele cập nhật mã nhanh nhất: https://t.me/vuvumiu
Nhóm zalo nhanh 2: https://zalo.me/g/lolwtt855`); // Customizable footer

    // Import XLSX for Excel handling
    const [XLSX, setXLSX] = useState(null);
    useEffect(() => {
        import('xlsx').then(mod => setXLSX(mod));
    }, []);

    const extractUrls = (text) => {
        if (typeof text !== 'string') return [];
        // Improved Regex: Catch https, http, and even naked shopee.co.id links (if user has them)
        // We look for http(s):// OR strings starting with shopee.co.id / www.shopee.co.id
        const regex = /((https?:\/\/[^\s"']+)|(www\.[^\s"']+)|(shopee\.vn[^\s"']+))/g;
        return text.match(regex) || [];
    };

    const handleConvert = async () => {
        let linksToConvert = [];
        let isFileMode = false;
        let fileData = null;

        if (convertInput.trim()) {
            // Manual Mode: Also use extractUrls to find actual links inside the text
            const textUrls = extractUrls(convertInput);
            // Clean URLs for Manual Mode too
            const cleanTextUrls = textUrls.map(u => {
                let clean = u.replace(/["'\\]+$/, '');
                if (!clean.startsWith('http')) clean = 'https://' + clean;
                return clean;
            });
            linksToConvert = [...new Set(cleanTextUrls)];
        } else if (processedFile) {
            isFileMode = true;
            fileData = processedFile.data; // Array of objects/strings

            // Extract ALL unique URLs from the file structure
            try {
                const allText = JSON.stringify(fileData);
                const urls = extractUrls(allText);

                // Clean URLs (remove trailing garbage usually captured by aggressive regex like \ or " )
                // And ensure they start with https://
                const cleanUrls = urls.map(u => {
                    let clean = u.replace(/["'\\]+$/, ''); // Remove trailing quote/backslash
                    if (!clean.startsWith('http')) clean = 'https://' + clean;
                    return clean;
                });

                linksToConvert = [...new Set(cleanUrls)]; // Unique
            } catch (err) {
                console.error("Error parsing file data for links:", err);
                return alert("Lỗi khi quét dữ liệu file! Vui lòng kiểm tra file JSON.");
            }
        }

        if (linksToConvert.length === 0) {
            console.log("Debug File Data Preview:", fileData ? JSON.stringify(fileData).slice(0, 200) : 'NULL');
            return alert(`Không tìm thấy link nào để chuyển đổi! (Đã quét ${isFileMode ? (Array.isArray(fileData) ? fileData.length : 'Object') : 'Text'} items)`);
        }

        setLoading(true);
        try {
            // Process all links - no chunk limit for queue system
            const chunkSize = 10000; // 10k links in one batch
            let finalMap = {};
            let failCodesMap = {}; // Helper for failcodes

            for (let i = 0; i < linksToConvert.length; i += chunkSize) {
                const chunk = linksToConvert.slice(i, i + chunkSize);
                const res = await fetch(`${API_BASE_URL}/force_queue.php`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ links: chunk, wrap_links: wrapLinks })
                });
                const data = await res.json();

                // DEBUG: Check what backend returns
                console.log('[DEBUG] Backend response:', { status: data.status, message: data.message, isFileMode });

                // CHECK FOR QUEUED STATUS (Browser Worker needed)
                // NEW TURBO WORKER LOGIC
                if (data.status === 'queued' || data.status === 'no_shopee_links') {
                    // Immediately add skipped links to error list
                    const skippedLinks = data.skipped_links || [];
                    const errorLinks = skippedLinks.map(s => ({ link: s.link, reason: s.reason }));

                    // Show immediate notification about skipped links
                    if (skippedLinks.length > 0 && data.stats) {
                        const msg = `⚠️ ${data.stats.non_shopee} link không phải Shopee, chỉ xử lý ${data.stats.shopee} link`;
                        if (!isFileMode) setToastMessage(msg);
                        console.log('Skipped links:', skippedLinks);
                    }

                    // If no Shopee links at all, just show the error immediately
                    if (data.status === 'no_shopee_links') {
                        setConvertErrors(errorLinks);
                        setConvertedText(convertInput);
                        setToastMessage(`❌ Không tìm thấy link Shopee nào! (${skippedLinks.length} link khác bị bỏ qua)`);
                        setLoading(false);
                        return;
                    }

                    // Has Shopee links - proceed with Worker polling
                    if (!isFileMode) setConvertedText(convertInput + "\n\n🚀 Đã gửi sang Worker! Đang chờ kết quả... (0%)");
                    const queueIds = data.queue_ids;
                    const startTime = Date.now();

                    while (Date.now() - startTime < 300000) {
                        await new Promise(r => setTimeout(r, 500));
                        try {
                            const pollRes = await fetch(`${API_BASE_URL}/worker_api.php?action=check_batch`, {
                                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task_ids: queueIds })
                            });
                            const pollData = await pollRes.json();
                            const tasks = pollData.tasks || [];
                            let allDone = true; let processedCount = 0;

                            tasks.forEach(task => {
                                if (task.status === 'completed' && task.short_link) {
                                    finalMap[task.original_link] = task.short_link;
                                    processedCount++;
                                } else if (task.status === 'error') {
                                    // Track error with reason (avoid duplicates)
                                    if (!errorLinks.find(e => e.link === task.original_link)) {
                                        errorLinks.push({ link: task.original_link, reason: task.error_msg || 'Lỗi từ Worker' });
                                        failCodesMap[task.original_link] = task.error_msg || 'Error';
                                    }
                                    processedCount++;
                                } else {
                                    allDone = false;
                                }
                            });

                            if (!isFileMode) {
                                let liveText = convertInput;
                                Object.keys(finalMap).forEach(k => liveText = liveText.replaceAll(k, finalMap[k]));
                                const percent = Math.round((processedCount / queueIds.length) * 100);
                                const skippedInfo = skippedLinks.length > 0 ? ` | ${skippedLinks.length} link khác bị bỏ qua` : '';
                                const workerErrorCount = errorLinks.length - skippedLinks.length;
                                const errorInfo = workerErrorCount > 0 ? ` (${workerErrorCount} lỗi Worker)` : '';
                                setConvertedText(liveText + `\n\n🔄 Đang xử lý: ${processedCount}/${queueIds.length} (${percent}%)${errorInfo}${skippedInfo}`);
                            } else {
                                // File mode: only log to console, no popup
                                console.log(`File mode progress: ${processedCount}/${queueIds.length} links`);
                            }
                            if (allDone) break;
                        } catch (e) { }
                    }

                    if (!isFileMode) {
                        let finalText = convertInput;
                        Object.keys(finalMap).forEach(k => finalText = finalText.replaceAll(k, finalMap[k]));

                        // Append footer if enabled
                        if (appendFooter && footerText.trim()) {
                            finalText = finalText.trim() + '\n\n' + footerText.trim();
                        }

                        setConvertedText(finalText);
                        setConvertErrors(errorLinks); // All errors (skipped + worker)

                        try { navigator.clipboard.writeText(finalText); } catch (e) { }

                        const successCount = Object.keys(finalMap).length;
                        const workerErrors = errorLinks.length - skippedLinks.length;

                        // Build detailed toast message
                        let toastParts = [];
                        if (successCount > 0) toastParts.push(`✅ ${successCount} link OK`);
                        if (workerErrors > 0) toastParts.push(`❌ ${workerErrors} lỗi`);
                        if (skippedLinks.length > 0) toastParts.push(`⚠️ ${skippedLinks.length} không phải Shopee`);

                        setToastMessage(toastParts.join(' | '));
                        setLoading(false);
                        return;
                    } else {
                        // FILE MODE: Check if we have enough conversions before proceeding
                        const successCount = Object.keys(finalMap).length;
                        const shopeeLinksCount = queueIds.length;
                        const workerErrors = errorLinks.filter(e => !skippedLinks.find(s => s.link === e.link)).length;

                        console.log(`File mode stats: ${successCount}/${shopeeLinksCount} converted, ${workerErrors} errors, ${skippedLinks.length} skipped`);

                        // If no successful conversions at all, show error and stop
                        if (successCount === 0 && shopeeLinksCount > 0) {
                            setToastMessage(`❌ Worker chưa chuyển được link nào! Hãy đảm bảo Worker đang chạy.`);
                            setLoading(false);
                            return;
                        }

                        // If some failed, warn but continue
                        if (workerErrors > 0) {
                            setToastMessage(`⚠️ ${successCount}/${shopeeLinksCount} link OK, ${workerErrors} lỗi. Đang tạo file...`);
                        } else {
                            setToastMessage(`✅ ${successCount} link đã chuyển. Đang tạo file...`);
                        }

                        // Store errors for display
                        setConvertErrors(errorLinks);

                        // Continue to deepReplace below (don't return)
                    }
                } else {


                    // CHECK FOR GLOBAL API ERRORS - Show worker instructions
                    if (data.error) {
                        setToastMessage("⚠️ Chuyển đổi từ server không khả dụng.\n\n✅ GIẢI PHÁP: Sử dụng Browser Worker\n\n1. Mở https://affiliate.shopee.co.id\n2. Paste code Worker vào Console (F12)\n3. Click 'BẮT ĐẦU CHẠY'\n\nLinks sẽ tự động được xử lý!");
                        return;
                    }

                    // Handle new response structure from enhanced API
                    const results = data?.data?.batchCustomLink || data?.results;
                    if (Array.isArray(results)) {
                        results.forEach((box, index) => {
                            // Index-based mapping (proven pattern from App.jsx)
                            const inputLink = chunk[index];
                            if (box.shortLink && inputLink) {
                                finalMap[inputLink] = box.shortLink;
                            }
                            if (box.failCode && inputLink) {
                                failCodesMap[inputLink] = box.failCode;
                            }
                        });
                    } else if (data?.errors) {
                        alert("❌ Shopee API Error: " + (data.errors[0]?.message || JSON.stringify(data.errors)));
                        return;
                    } else if (!results && data.message) {
                        // Handle case where no results but there's a message
                        // SAFETY: Never show toast or early return in file mode
                        if (!isFileMode) {
                            setToastMessage("⚠️ " + data.message);
                            return;
                        }
                        // File mode: silently continue to deepReplace
                    }
                }
            }

            if (isFileMode) {
                // Check if we have any conversions before proceeding
                const convertedCount = Object.keys(finalMap).length;

                if (convertedCount === 0) {
                    setToastMessage(`❌ Không có link nào được chuyển đổi! File không được thay đổi.`);
                    setLoading(false);
                    return;
                }

                // REPLACE IN PLACE
                // Recursive function to walk detailed object
                const deepReplace = (obj) => {
                    if (typeof obj === 'string') {
                        let newStr = obj;
                        // Sort keys by length desc to replace longest urls first (avoid partial replacement)
                        Object.keys(finalMap).sort((a, b) => b.length - a.length).forEach(longUrl => {
                            // Relaxed matching for replacement (ignore protocol differences if needed)
                            if (newStr.includes(longUrl)) {
                                newStr = newStr.replaceAll(longUrl, finalMap[longUrl]);
                            }
                        });
                        return newStr;
                    } else if (Array.isArray(obj)) {
                        return obj.map(item => deepReplace(item));
                    } else if (typeof obj === 'object' && obj !== null) {
                        const newObj = {};
                        for (let k in obj) {
                            newObj[k] = deepReplace(obj[k]);
                        }
                        return newObj;
                    }
                    return obj;
                };

                const newFileData = deepReplace(fileData);
                setProcessedFile({ ...processedFile, data: newFileData, readyToExport: true });

                // Show detailed success message
                const failedCount = linksToConvert.length - convertedCount;
                if (failedCount > 0) {
                    setToastMessage(`⚠️ Đã xử lý file! ${convertedCount}/${linksToConvert.length} link được chuyển. ${failedCount} link lỗi.`);
                } else {
                    setToastMessage(`✅ Đã xử lý xong file! Tất cả ${convertedCount} link được chuyển thành công!`);
                }
            } else {
                // Manual Text Mode: Replace links in original text
                let outputText = convertInput;
                const errors = [];

                // Sort links by length (longest first) to avoid partial replacements
                const sortedLinks = [...linksToConvert].sort((a, b) => b.length - a.length);

                sortedLinks.forEach(link => {
                    if (finalMap[link]) {
                        // Replace this link with affiliate version
                        outputText = outputText.split(link).join(finalMap[link]);
                    } else {
                        // Track error
                        const errorReason = failCodesMap[link] || 'Không chuyển được (Auth/API Error)';
                        errors.push({ link, reason: errorReason });
                    }
                });

                setConvertedText(outputText);
                setConvertErrors(errors);
                setConvertResults([]); // Clear old table results

                // Auto-copy the converted text (with mobile fallback)
                const copySuccess = await copyToClipboard(outputText);

                if (errors.length > 0) {
                    setToastMessage(`⚠️ Hoàn thành! ${linksToConvert.length - errors.length}/${linksToConvert.length} link đã chuyển đổi. ${errors.length} link bị lỗi.${copySuccess ? ' (Đã tự động copy)' : ''}`);
                } else {
                    setToastMessage(`✅ Hoàn thành! Tất cả ${linksToConvert.length} link đã chuyển đổi thành công!${copySuccess ? ' (Đã tự động copy)' : ''}`);
                }
            }

        } catch (e) {
            setToastMessage("❌ Lỗi Conversion: " + e.message);
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const bstr = evt.target.result;
            let data = [];

            if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                if (!XLSX) return alert("Thư viện Excel chưa tải xong. Vui lòng thử lại sau 2s!");
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                data = XLSX.utils.sheet_to_json(ws);
            } else if (file.name.endsWith('.json')) {
                try {
                    data = JSON.parse(bstr);
                } catch (e) { return alert("File JSON lỗi!"); }
            } else {
                return alert("Chỉ hỗ trợ file .xlsx hoặc .json");
            }

            setProcessedFile({ name: file.name, data: data, readyToExport: false });
            setConvertInput(''); // Clear manual input

            const itemCount = Array.isArray(data) ? data.length : (typeof data === 'object' && data !== null ? Object.keys(data).length : 'Unknown');
            alert(`Đã nạp file: ${file.name} (${itemCount} items). Bấm "Chuyển Link Ngay" để quét & thay thế link.`);
        };

        if (file.name.endsWith('.json')) reader.readAsText(file);
        else reader.readAsBinaryString(file);
        e.target.value = null;
    };

    const handleExport = (type) => {
        if (!processedFile || !processedFile.readyToExport) return;

        if (type === 'json') {
            const blob = new Blob([JSON.stringify(processedFile.data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = "converted_" + processedFile.name.replace('.xlsx', '.json'); // Enforce json extension
            a.click();
        } else if (type === 'excel') {
            if (!XLSX) return;
            // Handle non-array data for Excel export
            let sheetData = processedFile.data;
            if (!Array.isArray(sheetData)) {
                sheetData = [sheetData]; // Wrap object in array
            }

            const ws = XLSX.utils.json_to_sheet(sheetData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "ConvertedData");
            XLSX.writeFile(wb, "converted_" + processedFile.name.replace('.json', '.xlsx'));
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#4A4A4A]/90 backdrop-blur-md p-0 md:p-4 animate-fade-in">
            <div className="bg-white w-full h-full md:max-w-6xl md:h-[90vh] md:rounded-[32px] border-none md:border-4 border-[#FFD4E5] shadow-2xl flex flex-col overflow-hidden relative">
                {/* Decorative - Desktop Only - Kawaii Pink */}
                <Heart className="hidden md:block absolute top-6 right-20 w-6 h-6 text-[#FF69B4] opacity-30 animate-bounce" fill="currentColor" />
                <Heart className="hidden md:block absolute bottom-10 left-10 w-4 h-4 text-[#FF1493] opacity-20 animate-pulse" fill="currentColor" />
                <span className="hidden md:block absolute top-8 left-20 text-lg opacity-30 animate-pulse">✨</span>
                <span className="hidden md:block absolute bottom-16 right-16 text-sm opacity-20">🌸</span>

                {/* Custom Toast Notification - Kawaii Pink */}
                {toastMessage && (
                    <div
                        className="fixed inset-0 z-[200] flex items-center justify-center bg-black/30 transition-all duration-300 px-4"
                        onClick={() => setToastMessage(null)}
                    >
                        <div
                            className="bg-white px-6 py-5 md:px-10 md:py-6 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.3)] border-2 border-[#FFD4E5] w-full max-w-sm md:max-w-md text-center transform transition-all duration-300"
                            onClick={(e) => e.stopPropagation()}
                            style={{ animation: 'fadeInScale 0.3s ease-out' }}
                        >
                            <p className="text-[#4A4A4A] font-bold text-base md:text-lg leading-relaxed">{toastMessage}</p>
                            <button
                                onClick={() => setToastMessage(null)}
                                className="mt-5 px-8 py-2.5 bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white font-bold rounded-full hover:scale-105 hover:shadow-lg transition-all duration-200 shadow-md"
                            >
                                OK 💖
                            </button>
                        </div>
                    </div>
                )}
                <style>{`
                    @keyframes fadeInScale {
                        from { opacity: 0; transform: scale(0.9); }
                        to { opacity: 1; transform: scale(1); }
                    }
                `}</style>

                {/* Header - Kawaii Pink */}
                <div className="p-4 md:p-5 border-b-2 border-[#FFD4E5] flex justify-between items-center bg-gradient-to-r from-[#FFE4EC] to-[#FFF0F5] shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 md:p-3 bg-gradient-to-br from-[#FF69B4] to-[#FF1493] rounded-2xl shadow-lg border-2 border-white">
                            <span className="text-xl md:text-2xl">💖</span>
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-black text-[#4A4A4A] flex items-center gap-2">Admin Pro <span className="text-[10px] md:text-xs bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white px-2 py-0.5 rounded-full">v2.0</span></h2>
                            <p className="text-[10px] md:text-xs text-[#BA55D3] font-medium hidden md:block">Quản lý hệ thống toàn diện 💖</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-[#FFE4EC] rounded-full transition text-[#FF69B4] hover:text-[#FF1493]">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
                    {/* MOBILE NAVIGATION tabs - Kawaii Pink */}
                    <div className="md:hidden bg-[#FFF0F5] border-b-2 border-[#FFD4E5] p-2 overflow-x-auto flex gap-2 shrink-0 custom-scrollbar-hide">
                        {[
                            { id: 'users', label: 'Member', icon: Users },
                            { id: 'data', label: 'Dữ liệu', icon: Database },
                            { id: 'convert', label: 'Convert', icon: Link },
                            { id: 'settings', label: 'Cài đặt', icon: Edit2 },
                            { id: 'vouchers', label: 'Voucher', icon: Ticket },
                            { id: 'templates', label: 'Link Mẫu', icon: Share2 },
                            { id: 'autosave', label: 'Auto Save', icon: Zap },
                            { id: 'pricefilter', label: 'Lọc Giá', icon: Filter },
                            { id: 'community', label: 'Cộng đồng', icon: Heart }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => { setActiveTab(tab.id); setSelectedBatch(null); }}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === tab.id
                                    ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md'
                                    : 'bg-white text-[#BA55D3] border border-[#FFD4E5]'
                                    }`}
                            >
                                <tab.icon className="w-4 h-4" /> {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* DESKTOP SIDEBAR - Kawaii Pink */}
                    <div className="hidden md:flex w-64 bg-gradient-to-b from-[#FFF0F5] to-[#FFE4EC] border-r-2 border-[#FFD4E5] flex-col gap-2 p-3 overflow-y-auto">
                        <button onClick={() => { setActiveTab('users'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'users' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Users className="w-5 h-5" /> Quản lý Member
                        </button>
                        <button onClick={() => { setActiveTab('data'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'data' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Database className="w-5 h-5" /> Dữ liệu đã lưu
                        </button>
                        <button onClick={() => { setActiveTab('convert'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'convert' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Link className="w-5 h-5" /> Chuyển Đổi Link
                        </button>
                        <button onClick={() => { setActiveTab('settings'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'settings' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Edit2 className="w-5 h-5" /> Cài đặt Affiliate
                        </button>
                        <button onClick={() => { setActiveTab('vouchers'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'vouchers' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Ticket className="w-5 h-5" /> Săn Mã Shop
                        </button>
                        <button onClick={() => { setActiveTab('templates'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'templates' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Share2 className="w-5 h-5" /> Link Mẫu
                        </button>
                        <button onClick={() => { setActiveTab('autosave'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'autosave' ? 'bg-gradient-to-r from-[#FF5722] to-[#E64A19] text-white shadow-md' : 'text-[#FF5722] hover:bg-white/50 hover:text-[#E64A19]'}`}>
                            <Zap className="w-5 h-5" /> Auto Save Mã
                        </button>
                        <button onClick={() => { setActiveTab('pricefilter'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'pricefilter' ? 'bg-gradient-to-r from-[#ee4d2d] to-[#f05c2d] text-white shadow-md' : 'text-[#ee4d2d] hover:bg-white/50 hover:text-[#f05c2d]'}`}>
                            <Filter className="w-5 h-5" /> Lọc Giá Shopee
                        </button>
                        <button onClick={() => { setActiveTab('community'); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'community' ? 'bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white shadow-md' : 'text-[#BA55D3] hover:bg-white/50 hover:text-[#FF69B4]'}`}>
                            <Heart className="w-5 h-5" /> Cộng Đồng
                        </button>
                        <button onClick={() => { setActiveTab('contact'); setSelectedBatch(null); setSelectedMessage(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'contact' ? 'bg-gradient-to-r from-[#2196F3] to-[#1976D2] text-white shadow-md' : 'text-[#2196F3] hover:bg-white/50 hover:text-[#1976D2]'}`}>
                            <MessageCircle className="w-5 h-5" /> Tin Nhắn {contactMessages.filter(m => m.status === 'new').length > 0 && <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{contactMessages.filter(m => m.status === 'new').length}</span>}
                        </button>
                    </div>

                    {/* Main Content - Kawaii Pink */}
                    <div className="flex-1 bg-[#FFF0F5] p-3 md:p-6 overflow-hidden flex flex-col">
                        {/* VIEW 1: USERS */}
                        {activeTab === 'users' && (
                            <div className="flex-1 overflow-y-auto space-y-4 md:space-y-6 pb-20 md:pb-0">
                                <div className="bg-white p-4 md:p-5 rounded-2xl border-2 border-[#FFD4E5] shadow-sm">
                                    <h3 className="font-black text-[#4A4A4A] mb-4 flex items-center text-sm md:text-base"><Plus className="w-4 h-4 mr-2 text-[#FF69B4]" /> Thêm thành viên mới</h3>
                                    <form onSubmit={handleAddUser} className="flex flex-col md:flex-row gap-3">
                                        <input placeholder="Username" className="flex-1 bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-xl px-4 py-3 text-[#4A4A4A] text-sm font-medium focus:border-[#FF69B4] outline-none" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} required />
                                        <input placeholder="Password" className="flex-1 bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-xl px-4 py-3 text-[#4A4A4A] text-sm font-medium focus:border-[#FF69B4] outline-none" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} required />
                                        <select className="bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-xl px-4 py-3 text-[#4A4A4A] text-sm font-medium outline-none focus:border-[#FF69B4]" value={newUser.rank} onChange={e => setNewUser({ ...newUser, rank: e.target.value })}>
                                            <option value="Free">Free</option>
                                            <option value="VIP">VIP</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                        <button type="submit" className="bg-gradient-to-r from-[#FF69B4] to-[#FF1493] hover:from-[#FF1493] hover:to-[#C71585] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md border-b-4 border-[#C71585] active:border-b-0 active:translate-y-1 transition">Thêm</button>
                                    </form>
                                </div>
                                <div className="bg-white rounded-2xl border-2 border-[#FFD4E5] overflow-hidden shadow-sm">
                                    {/* Desktop Table */}
                                    <div className="hidden md:block">
                                        <table className="w-full text-sm text-left text-[#5D4037]">
                                            <thead className="bg-gradient-to-r from-[#FFE4EC] to-[#FFF0F5] text-[#4A4A4A] uppercase text-xs font-black"><tr><th className="px-6 py-4">ID</th><th className="px-6 py-4">Username</th><th className="px-6 py-4">Rank</th><th className="px-6 py-4 text-right">Action</th></tr></thead>
                                            <tbody>
                                                {users.map(u => (
                                                    <tr key={u.id} className="border-b border-[#FFD4E5] hover:bg-[#FFF0F5]/50">
                                                        <td className="px-6 py-4 font-bold">{u.id}</td>
                                                        <td className="px-6 py-4 font-bold text-[#4A4A4A]">{u.username}</td>
                                                        <td className="px-6 py-4"><span className={`px-3 py-1 rounded-full text-xs font-black ${u.rank === 'Admin' ? 'bg-[#FFE4EC] text-[#C71585]' : u.rank === 'VIP' ? 'bg-[#FFF9C4] text-[#F57F17]' : 'bg-[#E8F5E9] text-[#388E3C]'}`}>{u.rank}</span></td>
                                                        <td className="px-6 py-4 text-right flex gap-2 justify-end">
                                                            <button onClick={() => setEditingUser({ ...u, newPassword: '' })} className="text-[#3B82F6] hover:text-white p-2 bg-[#DBEAFE] hover:bg-[#3B82F6] rounded-xl border border-[#93C5FD] transition"><Edit2 className="w-4 h-4" /></button>
                                                            {u.id !== 1 && <button onClick={() => handleDeleteUser(u.id)} className="text-[#FF69B4] hover:text-white p-2 bg-[#FFE4EC] hover:bg-[#FF69B4] rounded-xl border border-[#FFD4E5] transition"><Trash2 className="w-4 h-4" /></button>}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    {/* Mobile Cards */}
                                    <div className="md:hidden p-3 space-y-3">
                                        {users.map(u => (
                                            <div key={u.id} className="bg-[#FFF8E1]/50 border-2 border-[#FFE0B2] rounded-xl p-4 flex justify-between items-center">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-[#3E2723]">{u.username}</span>
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${u.rank === 'Admin' ? 'bg-[#FFCDD2] text-[#C62828]' : u.rank === 'VIP' ? 'bg-[#FFF9C4] text-[#F57F17]' : 'bg-[#E8F5E9] text-[#388E3C]'}`}>{u.rank}</span>
                                                    </div>
                                                    <p className="text-xs text-[#8D6E63] mt-1">ID: {u.id}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button onClick={() => setEditingUser({ ...u, newPassword: '' })} className="text-[#3B82F6] p-2 bg-white rounded-lg border border-[#BFDBFE] shadow-sm"><Edit2 className="w-4 h-4" /></button>
                                                    {u.id !== 1 && <button onClick={() => handleDeleteUser(u.id)} className="text-[#EF5350] p-2 bg-white rounded-lg border border-[#FFCDD2] shadow-sm"><Trash2 className="w-4 h-4" /></button>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 2: DATA BATCHES */}
                        {activeTab === 'data' && !selectedBatch && (
                            <div className="flex-1 overflow-y-auto pb-20 md:pb-0">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                                    {batches.map(batch => (
                                        <div key={batch.id} className="bg-white p-4 md:p-5 rounded-2xl border-2 border-[#FFE0B2] flex flex-col justify-between group hover:border-[#FF8A65] transition-all hover:shadow-lg relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-20 h-20 bg-[#FFAB91]/20 rounded-bl-full -mr-10 -mt-10 transition group-hover:bg-[#FF8A65]/20"></div>
                                            <div>
                                                <div className="flex justify-between items-start mb-2">
                                                    <h4 className="font-black text-[#3E2723] text-lg truncate pr-2" title={batch.batch_name}>{batch.batch_name}</h4>
                                                    <div className="flex gap-1 z-10">
                                                        <button onClick={() => document.getElementById(`append-file-${batch.id}`).click()} className="text-[#8D6E63] p-1.5 rounded-lg hover:bg-[#E8F5E9] transition"><Plus className="w-4 h-4" /></button>
                                                        <input type="file" id={`append-file-${batch.id}`} className="hidden" accept=".json" onChange={(e) => handleReplaceBatchData(batch.id, 'append', e)} />
                                                        <button onClick={() => document.getElementById(`replace-file-${batch.id}`).click()} className="text-[#8D6E63] p-1.5 rounded-lg hover:bg-[#FFF3E0] transition"><Upload className="w-4 h-4" /></button>
                                                        <input type="file" id={`replace-file-${batch.id}`} className="hidden" accept=".json" onChange={(e) => handleReplaceBatchData(batch.id, 'replace', e)} />
                                                        <button onClick={() => setEditingBatch(batch)} className="text-[#8D6E63] p-1.5 rounded-lg hover:bg-[#FFF3E0] transition"><Edit2 className="w-4 h-4" /></button>
                                                    </div>
                                                </div>
                                                <div className="space-y-2 mt-2 md:mt-4">
                                                    <p className="flex items-center text-xs text-[#8D6E63] font-medium"><Clock className="w-3.5 h-3.5 mr-2 text-[#FF8A65]" /> {new Date(batch.created_at).toLocaleString()}</p>
                                                    <p className="flex items-center text-xs text-[#8D6E63] font-medium"><Database className="w-3.5 h-3.5 mr-2 text-[#FF8A65]" /> {batch.item_count} items</p>
                                                </div>
                                            </div>
                                            <div className="flex gap-2 mt-4 md:mt-6">
                                                <button onClick={() => handleViewBatch(batch)} className="flex-1 bg-[#FFF3E0] hover:bg-[#FF8A65] text-[#FF5722] hover:text-white py-2.5 rounded-xl text-xs font-bold transition flex justify-center items-center gap-2 border-2 border-[#FFCC80] hover:border-[#FF8A65]">
                                                    <ArrowRight className="w-3 h-3" /> Chi tiết
                                                </button>
                                                <button onClick={() => handleDeleteBatch(batch.id)} className="flex-1 bg-[#FFEBEE] hover:bg-[#EF5350] text-[#EF5350] hover:text-white py-2.5 rounded-xl text-xs font-bold transition border-2 border-[#FFCDD2] hover:border-[#EF5350]">
                                                    Xóa
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* VIEW 3: BATCH DETAILS (PRODUCTS) */}
                        {activeTab === 'data' && selectedBatch && (
                            <div className="flex flex-col h-full bg-transparent overflow-hidden">
                                <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 mb-3 md:mb-4 shrink-0">
                                    <div className="flex items-center gap-3">
                                        <button onClick={() => setSelectedBatch(null)} className="p-2 bg-white rounded-xl hover:bg-[#FFE0B2] text-[#5D4037] hover:text-[#3E2723] border-2 border-[#FFE0B2] transition">
                                            <ChevronLeft className="w-5 h-5" />
                                        </button>
                                        <div className="overflow-hidden">
                                            <h3 className="text-base md:text-lg font-black text-[#3E2723] flex items-center gap-2 truncate"><Package className="w-5 h-5 text-[#FF5722]" /> {selectedBatch.batch_name}</h3>
                                            <p className="text-xs text-[#8D6E63] font-medium">{batchProducts.length} sản phẩm</p>
                                        </div>
                                    </div>
                                    <div className="md:ml-auto relative w-full md:w-auto">
                                        <Search className="w-4 h-4 absolute left-3 top-3 text-[#BCAAA4]" />
                                        <input
                                            type="text"
                                            placeholder="Tìm sản phẩm..."
                                            className="w-full md:w-64 bg-white border-2 border-[#FFE0B2] rounded-full pl-9 pr-4 py-2.5 text-sm text-[#3E2723] focus:border-[#FF8A65] outline-none font-medium"
                                            value={productSearch}
                                            onChange={(e) => setProductSearch(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="flex-1 bg-white md:rounded-2xl border-none md:border-2 border-[#FFE0B2] overflow-hidden flex flex-col shadow-none md:shadow-sm -mx-3 md:mx-0">
                                    <div className="overflow-y-auto flex-1 custom-scrollbar pb-20 md:pb-0 p-3 md:p-0">
                                        {/* DESKTOP TABLE */}
                                        <table className="hidden md:table w-full text-sm text-left text-[#5D4037]">
                                            <thead className="bg-gradient-to-r from-[#FFCCBC] to-[#FFE0B2] text-[#3E2723] uppercase text-xs font-black sticky top-0 z-10 shadow-sm">
                                                <tr>
                                                    <th className="px-4 py-3 w-16">Img</th>
                                                    <th className="px-4 py-3">Tên sản phẩm</th>
                                                    <th className="px-4 py-3">Giá</th>
                                                    <th className="px-4 py-3">Đã bán</th>
                                                    <th className="px-4 py-3 text-right">Thao tác</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#FFE0B2]">
                                                {batchProducts
                                                    .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()))
                                                    .map(p => (
                                                        <tr key={p.id} className="hover:bg-[#FFF8E1]/50 transition-colors group">
                                                            <td className="px-4 py-2">
                                                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#FFF3E0] border border-[#FFE0B2]">
                                                                    <img src={p.image.startsWith('http') ? p.image : `https://down-vn.img.susercontent.com/file/${p.image}`} className="w-full h-full object-cover" loading="lazy" />
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-2 text-[#3E2723] font-medium line-clamp-2 max-w-xs" title={p.name}>{p.name}</td>
                                                            <td className="px-4 py-2 text-[#FF5722] font-black">{parseInt(p.price / 100000).toLocaleString()}đ</td>
                                                            <td className="px-4 py-2 font-medium">{p.sold}</td>
                                                            <td className="px-4 py-2 text-right">
                                                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <button onClick={() => setEditingProduct(p)} className="p-1.5 bg-[#E3F2FD] text-[#1E88E5] hover:bg-[#1E88E5] hover:text-white rounded-lg transition"><Edit2 className="w-3.5 h-3.5" /></button>
                                                                    <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 bg-[#FFEBEE] text-[#EF5350] hover:bg-[#EF5350] hover:text-white rounded-lg transition"><Trash2 className="w-3.5 h-3.5" /></button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                            </tbody>
                                        </table>

                                        {/* MOBILE PRODUCT CARDS */}
                                        <div className="md:hidden space-y-3">
                                            {batchProducts
                                                .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()))
                                                .map(p => (
                                                    <div key={p.id} className="bg-white border-2 border-[#FFE0B2] rounded-xl p-3 flex gap-3 shadow-sm active:scale-[0.99] transition-transform">
                                                        <div className="w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-[#FFF3E0] border border-[#FFE0B2]">
                                                            <img src={p.image.startsWith('http') ? p.image : `https://down-vn.img.susercontent.com/file/${p.image}`} className="w-full h-full object-cover" loading="lazy" />
                                                        </div>
                                                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                                                            <h4 className="text-xs font-bold text-[#3E2723] line-clamp-2 leading-tight">{p.name}</h4>
                                                            <div className="flex justify-between items-end mt-2">
                                                                <div>
                                                                    <p className="text-[#FF5722] font-black text-sm">{parseInt(p.price / 100000).toLocaleString()}đ</p>
                                                                    <p className="text-[10px] text-[#8D6E63]">Đã bán: {p.sold}</p>
                                                                </div>
                                                                <div className="flex gap-2">
                                                                    <button onClick={() => setEditingProduct(p)} className="p-1.5 bg-[#E3F2FD] text-[#1E88E5] rounded-lg border border-blue-100"><Edit2 className="w-4 h-4" /></button>
                                                                    <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 bg-[#FFEBEE] text-[#EF5350] rounded-lg border border-red-100"><Trash2 className="w-4 h-4" /></button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 6: CONVERT LINKS */}
                        {activeTab === 'convert' && (
                            <div className="flex flex-col h-full animate-fade-in relative">
                                <div className="bg-white p-5 rounded-2xl border-2 border-[#FFE0B2] shadow-sm mb-6 flex flex-col gap-4">
                                    <div>
                                        <h3 className="font-black text-[#3E2723] mb-2 flex items-center"><Link className="w-5 h-5 mr-2 text-[#FF5722]" /> Chuyển Đổi Link Tiếp Thị</h3>
                                        <p className="text-xs text-[#8D6E63]">Nhập danh sách link gốc (mỗi dòng 1 link) HOẶC tải file JSON/Excel để chuyển đổi hàng loạt.</p>
                                    </div>

                                    {!processedFile ? (
                                        <textarea
                                            className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl px-4 py-3 text-[#3E2723] text-sm focus:border-[#FF8A65] outline-none h-32 resize-none custom-scrollbar"
                                            placeholder="https://shopee.co.id/product/...\nhttps://shopee.co.id/product/..."
                                            value={convertInput}
                                            onChange={e => setConvertInput(e.target.value)}
                                        ></textarea>
                                    ) : (
                                        <div className="bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl p-4 flex items-center justify-between">
                                            <div>
                                                <p className="text-[#3E2723] font-bold">📄 File đã chọn: {processedFile.name}</p>
                                                <p className="text-xs text-[#8D6E63]">{processedFile.data.length} dòng dữ liệu</p>
                                            </div>
                                            <button onClick={() => setProcessedFile(null)} className="text-[#EF5350] hover:bg-[#FFEBEE] p-2 rounded-lg">
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-4">
                                            <div className="relative">
                                                <button onClick={() => document.getElementById('convert-upload').click()} className="flex items-center gap-2 text-[#8D6E63] hover:text-[#FF5722] font-bold text-sm bg-white hover:bg-[#FFF3E0] px-4 py-2 rounded-xl transition border border-[#FFE0B2]">
                                                    <Upload className="w-4 h-4" /> Tải file Excel/JSON
                                                </button>
                                                <input type="file" id="convert-upload" className="hidden" accept=".json, .xlsx, .xls" onChange={handleFileUpload} />
                                            </div>

                                            {/* Wrap Link Toggle */}
                                            <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded-xl border border-[#FFE0B2]">
                                                <input
                                                    type="checkbox"
                                                    checked={wrapLinks}
                                                    onChange={(e) => setWrapLinks(e.target.checked)}
                                                    className="sr-only"
                                                />
                                                <div className={`relative w-10 h-5 rounded-full transition-colors ${wrapLinks ? 'bg-[#FF5722]' : 'bg-gray-300'}`}>
                                                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${wrapLinks ? 'translate-x-5' : ''}`}></div>
                                                </div>
                                                <span className="text-xs font-bold text-[#3E2723]">
                                                    {wrapLinks ? '🔗 Bọc Domain' : '📤 Link Gốc'}
                                                </span>
                                            </label>

                                            {/* Append Footer Toggle */}
                                            <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded-xl border border-[#FFE0B2]">
                                                <input
                                                    type="checkbox"
                                                    checked={appendFooter}
                                                    onChange={(e) => setAppendFooter(e.target.checked)}
                                                    className="sr-only"
                                                />
                                                <div className={`relative w-10 h-5 rounded-full transition-colors ${appendFooter ? 'bg-[#4CAF50]' : 'bg-gray-300'}`}>
                                                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${appendFooter ? 'translate-x-5' : ''}`}></div>
                                                </div>
                                                <span className="text-xs font-bold text-[#3E2723]">
                                                    {appendFooter ? '📝 Thêm Footer' : '📝 Không Footer'}
                                                </span>
                                            </label>
                                        </div>

                                        <button
                                            onClick={handleConvert}
                                            disabled={loading}
                                            className="bg-gradient-to-r from-[#FF8A65] to-[#FF5722] text-white px-8 py-3 rounded-xl font-bold shadow-md border-b-4 border-[#E64A19] active:border-b-0 active:translate-y-1 transition hover:scale-105"
                                        >
                                            {loading ? 'Đang xử lý...' : (processedFile ? '⚡ Quét & Thay Thế Link' : '⚡ Chuyển Link Ngay')}
                                        </button>
                                    </div>

                                    {/* Footer Editor - Collapsible */}
                                    {appendFooter && (
                                        <div className="mt-3 bg-[#E8F5E9] border border-[#A5D6A7] rounded-xl p-3">
                                            <label className="block text-xs font-bold text-[#2E7D32] mb-1">📝 Nội dung thêm vào cuối:</label>
                                            <textarea
                                                value={footerText}
                                                onChange={(e) => setFooterText(e.target.value)}
                                                className="w-full bg-white border border-[#A5D6A7] rounded-lg px-3 py-2 text-sm text-[#3E2723] focus:border-[#4CAF50] outline-none resize-none h-20"
                                                placeholder="Nhóm tele: https://t.me/...&#10;Nhóm zalo: https://zalo.me/..."
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 bg-white rounded-2xl border-2 border-[#FFE0B2] overflow-hidden shadow-sm flex flex-col">
                                    <div className="p-4 border-b-2 border-[#FFE0B2] bg-[#FFF3E0] flex justify-between items-center">
                                        <h4 className="font-bold text-[#E65100]">Kết quả xử lý</h4>
                                        <div className="flex gap-2">
                                            {processedFile && processedFile.readyToExport && (
                                                <>
                                                    <button onClick={() => handleExport('json')} className="flex items-center gap-1 bg-[#81C784] hover:bg-[#66BB6A] text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition">
                                                        <Database className="w-3 h-3" /> JSON
                                                    </button>
                                                    <button onClick={() => handleExport('excel')} className="flex items-center gap-1 bg-[#4DB6AC] hover:bg-[#26A69A] text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition">
                                                        <Database className="w-3 h-3" /> Excel
                                                    </button>
                                                </>
                                            )}
                                            {!processedFile && convertedText && <span className="text-xs font-bold bg-[#C8E6C9] text-[#2E7D32] px-2 py-1 rounded-lg">✅ Đã chuyển đổi {convertErrors.length > 0 ? `(${convertErrors.length} lỗi)` : ''}</span>}
                                        </div>
                                    </div>

                                    <div className="overflow-y-auto flex-1 custom-scrollbar">
                                        {processedFile ? (
                                            <div className="p-10 flex flex-col items-center justify-center h-full gap-6">
                                                {processedFile.readyToExport ? (
                                                    <>
                                                        <div className="text-center space-y-2">
                                                            <div className="w-16 h-16 bg-[#E8F5E9] text-[#2E7D32] rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
                                                                <CheckCircle className="w-8 h-8" />
                                                            </div>
                                                            <h3 className="text-xl font-black text-[#2E7D32]">Đã Xử Lý Xong!</h3>
                                                            <p className="text-[#8D6E63]">File của bạn đã sẵn sàng để tải về.</p>
                                                        </div>

                                                        <div className="flex flex-col md:flex-row gap-4 w-full max-w-md">
                                                            <button
                                                                onClick={() => handleExport('json')}
                                                                className="flex-1 flex items-center justify-center gap-2 bg-[#81C784] hover:bg-[#66BB6A] text-white py-4 rounded-xl font-bold shadow-lg hover:-translate-y-1 transition active:translate-y-0 text-lg border-b-4 border-[#4CAF50]"
                                                            >
                                                                <Database className="w-6 h-6" /> Tải JSON
                                                            </button>
                                                            <button
                                                                onClick={() => handleExport('excel')}
                                                                className="flex-1 flex items-center justify-center gap-2 bg-[#4DB6AC] hover:bg-[#26A69A] text-white py-4 rounded-xl font-bold shadow-lg hover:-translate-y-1 transition active:translate-y-0 text-lg border-b-4 border-[#009688]"
                                                            >
                                                                <Database className="w-6 h-6" /> Tải Excel
                                                            </button>
                                                        </div>

                                                        <p className="text-xs text-[#BCAAA4] mt-4 max-w-xs text-center">
                                                            *File tải về sẽ giữ nguyên cấu trúc cũ, chỉ thay thế link Shopee bằng link tiếp thị.
                                                        </p>
                                                    </>
                                                ) : (
                                                    <div className="text-center space-y-4 opacity-70">
                                                        <div className="w-20 h-20 bg-[#FFF3E0] rounded-full flex items-center justify-center mx-auto border-2 border-[#FFE0B2]">
                                                            <Upload className="w-8 h-8 text-[#FF9800]" />
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-[#E65100] text-lg">File đã được nạp</p>
                                                            <p className="text-sm">Hãy bấm nút <b>'⚡ Quét & Thay Thế Link'</b> ở trên để bắt đầu chuyển đổi.</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="p-4 space-y-4">
                                                {/* Converted Text Output */}
                                                {convertedText ? (
                                                    <div className="space-y-3">
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-sm font-bold text-[#3E2723]">📝 Văn bản đã chuyển đổi:</span>
                                                            <button
                                                                onClick={async () => {
                                                                    const success = await copyToClipboard(convertedText);
                                                                    setToastMessage(success ? '✅ Đã copy toàn bộ văn bản!' : '❌ Không thể copy. Vui lòng copy thủ công.');
                                                                }}
                                                                className="px-4 py-2 bg-gradient-to-r from-[#66BB6A] to-[#43A047] text-white rounded-xl font-bold text-sm shadow-md hover:scale-105 transition"
                                                            >
                                                                📋 COPY TẤT CẢ
                                                            </button>
                                                        </div>
                                                        <div className="w-full h-48 bg-[#E8F5E9] border-2 border-[#A5D6A7] rounded-xl p-4 text-sm font-mono overflow-auto whitespace-pre-wrap">
                                                            {(() => {
                                                                // Highlight failed links in red
                                                                if (convertErrors.length === 0) {
                                                                    return <span className="text-[#2E7D32]">{convertedText}</span>;
                                                                }

                                                                // Build regex to find error links
                                                                const errorLinks = convertErrors.map(e => e.link);
                                                                let result = [];
                                                                let remaining = convertedText;
                                                                let key = 0;

                                                                errorLinks.forEach(errLink => {
                                                                    const parts = remaining.split(errLink);
                                                                    if (parts.length > 1) {
                                                                        result.push(<span key={key++} className="text-[#2E7D32]">{parts[0]}</span>);
                                                                        result.push(<span key={key++} className="bg-red-200 text-red-700 font-bold px-1 rounded">{errLink}</span>);
                                                                        remaining = parts.slice(1).join(errLink);
                                                                    }
                                                                });
                                                                result.push(<span key={key++} className="text-[#2E7D32]">{remaining}</span>);

                                                                return result;
                                                            })()}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-10 text-gray-400 italic">
                                                        Chưa có kết quả. Hãy nhập văn bản chứa link và bấm Chuyển đổi!
                                                    </div>
                                                )}

                                                {/* Error List */}
                                                {convertErrors.length > 0 && (
                                                    <div className="bg-[#FFEBEE] border-2 border-[#FFCDD2] rounded-xl p-4 space-y-2">
                                                        <div className="flex items-center gap-2 text-[#C62828] font-bold text-sm">
                                                            <span>⚠️ Link lỗi ({convertErrors.length}):</span>
                                                        </div>
                                                        <ul className="space-y-1 max-h-32 overflow-y-auto">
                                                            {convertErrors.map((err, idx) => (
                                                                <li key={idx} className="text-xs text-[#B71C1C] font-mono truncate" title={err.link}>
                                                                    • {err.link.slice(0, 60)}... → <span className="font-bold">{err.reason}</span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 4: SETTINGS */}
                        {activeTab === 'settings' && (
                            <div className="space-y-6 animate-fade-in max-w-3xl mx-auto h-full flex flex-col">
                                <div className="bg-[#FFF3E0] border-2 border-[#FFE0B2] p-4 rounded-2xl text-[#E65100] text-sm font-medium mb-4">
                                    ⚠️ <b>Update:</b> Giờ bạn chỉ cần <b>COPY HẾT</b> nội dung file cấu hình (Full JSON) và dán vào bên dưới. Tool sẽ tự lọc lấy Cookies và Headers.
                                </div>

                                <div className="flex-1 flex flex-col">
                                    <label className="block text-sm font-black text-[#5D4037] mb-2">Dán toàn bộ Request JSON vào đây:</label>
                                    <textarea
                                        value={rawConfigInput}
                                        onChange={e => setRawConfigInput(e.target.value)}
                                        className="flex-1 w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-2xl p-4 font-mono text-sm text-[#E65100] focus:outline-none focus:border-[#FF8A65] shadow-inner resize-none"
                                        placeholder='{"url": "...", "cookies": {...}, "headers": {...}}'
                                    />
                                </div>

                                <div className="flex justify-end pt-4 border-t-2 border-[#FFE0B2]">
                                    <button
                                        onClick={saveSettings}
                                        className="bg-gradient-to-r from-[#FF8A65] to-[#FF5722] hover:from-[#FF7043] hover:to-[#F4511E] text-white font-bold py-3 px-8 rounded-2xl shadow-lg hover:shadow-[#FF5722]/30 transition flex items-center gap-2 border-b-4 border-[#E64A19] active:border-b-0 active:translate-y-1"
                                    >
                                        <Save className="w-5 h-5" /> 🔥 Lưu Cấu Hình Tự Động
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* VIEW 5: VOUCHER SCANNER */}
                        {activeTab === 'vouchers' && <ShopeeVoucherTool />}

                        {/* VIEW: TEMPLATE LINK TOOL */}
                        {activeTab === 'templates' && (
                            <div className="flex-1 overflow-y-auto pb-20 md:pb-0">
                                <TemplateLinkTool />
                            </div>
                        )}

                        {/* VIEW: AUTO SAVE MÃ */}
                        {activeTab === 'autosave' && (
                            <div className="flex-1 overflow-y-auto pb-20 md:pb-0">
                                <AutoSaveShopee />
                            </div>
                        )}

                        {/* VIEW: SHOPEE PRICE FILTER */}
                        {activeTab === 'pricefilter' && (
                            <div className="flex-1 overflow-y-auto pb-20 md:pb-0">
                                <div className="max-w-3xl mx-auto space-y-6">
                                    {/* Header */}
                                    <div className="bg-gradient-to-r from-[#ee4d2d] to-[#f05c2d] p-5 rounded-2xl text-white shadow-lg">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="p-2 bg-white/20 rounded-xl">
                                                <Filter className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h3 className="font-black text-xl">🔥 Lọc Deal Giảm Giá Shopee</h3>
                                                <p className="text-sm opacity-90">Tự động ẩn sản phẩm không đạt ngưỡng giảm giá</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Config Card */}
                                    <div className="bg-white p-5 rounded-2xl border-2 border-[#FFE0B2] shadow-sm">
                                        <h4 className="font-black text-[#3E2723] mb-4 flex items-center gap-2">
                                            ⚙️ Cấu Hình Bộ Lọc
                                        </h4>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-bold text-[#5D4037] mb-2">
                                                    Ngưỡng giảm giá tối thiểu (%)
                                                </label>
                                                <div className="flex items-center gap-4">
                                                    <input
                                                        type="range"
                                                        min="10"
                                                        max="90"
                                                        step="5"
                                                        value={filterDiscount}
                                                        onChange={(e) => setFilterDiscount(parseInt(e.target.value))}
                                                        className="flex-1 h-3 bg-[#FFE0B2] rounded-full appearance-none cursor-pointer accent-[#ee4d2d]"
                                                    />
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="number"
                                                            min="10"
                                                            max="90"
                                                            value={filterDiscount}
                                                            onChange={(e) => {
                                                                let val = parseInt(e.target.value) || 10;
                                                                if (val < 10) val = 10;
                                                                if (val > 90) val = 90;
                                                                setFilterDiscount(val);
                                                            }}
                                                            className="w-20 bg-[#FFF8E1] border-2 border-[#ee4d2d] rounded-xl px-3 py-2 text-center text-[#ee4d2d] font-black text-xl focus:outline-none"
                                                        />
                                                        <span className="text-2xl font-black text-[#ee4d2d]">%</span>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-[#8D6E63] mt-2">
                                                    Sản phẩm có % giảm giá thấp hơn <span className="font-bold text-[#ee4d2d]">{filterDiscount}%</span> sẽ bị ẩn đi
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Generated Code Card */}
                                    <div className="bg-white p-5 rounded-2xl border-2 border-[#FFE0B2] shadow-sm">
                                        <div className="flex justify-between items-center mb-4">
                                            <h4 className="font-black text-[#3E2723] flex items-center gap-2">
                                                📋 Code Console
                                            </h4>
                                            <button
                                                onClick={async () => {
                                                    const code = `(function() {
    'use strict';
    const MIN_DISCOUNT = ${filterDiscount};
    console.log('%c [Shopee Filter] Đang kích hoạt lọc deal > ' + MIN_DISCOUNT + '%... ', 'background: #ee4d2d; color: #fff; font-size: 14px;');
    
    function filterDeals() {
        const productCards = document.querySelectorAll('.shopee-search-item-result__item, .col-xs-2-4, [data-sqe="item"], .flash-sale-item-card, .stardust-col');
        let count = 0, hidden = 0;
        
        productCards.forEach(card => {
            const elements = card.querySelectorAll('span, div');
            let maxDiscount = 0;
            
            elements.forEach(el => {
                const text = el.innerText;
                if (text && text.includes('%')) {
                    const match = text.match(/(\\d+)%/);
                    if (match) {
                        const val = parseInt(match[1]);
                        if (val > maxDiscount && val <= 99) maxDiscount = val;
                    }
                }
            });
            
            if (maxDiscount < MIN_DISCOUNT) {
                card.style.display = 'none';
                hidden++;
            } else {
                card.style.display = '';
                card.style.border = '3px solid #ee4d2d';
                card.style.borderRadius = '12px';
                card.style.boxShadow = '0 4px 15px rgba(238, 77, 45, 0.3)';
                count++;
            }
        });
        
        console.log('%c [Shopee Filter] Hiển thị: ' + count + ' | Đã ẩn: ' + hidden, 'background: #4CAF50; color: white;');
    }
    
    const observer = new MutationObserver(() => filterDeals());
    observer.observe(document.body, { childList: true, subtree: true });
    filterDeals();
    
    const ui = document.createElement('div');
    ui.innerHTML = '<div style="position:fixed;top:100px;right:20px;z-index:999999;background:linear-gradient(135deg,#ee4d2d,#f05c2d);color:white;padding:15px 20px;border-radius:15px;box-shadow:0 5px 25px rgba(238,77,45,0.5);font-family:-apple-system,sans-serif;font-weight:bold;font-size:14px;cursor:pointer;" onclick="this.parentElement.remove()">🔥 Lọc Deal >' + MIN_DISCOUNT + '% <span style=\\"font-size:11px;opacity:0.8\\">| Click để đóng</span></div>';
    document.body.appendChild(ui);
})();`;
                                                    try {
                                                        await navigator.clipboard.writeText(code);
                                                        setToastMessage('✅ Đã copy code! Mở Shopee → F12 → Console → Dán và Enter');
                                                    } catch (e) {
                                                        const textarea = document.createElement('textarea');
                                                        textarea.value = code;
                                                        textarea.style.cssText = 'position:fixed;left:-9999px;';
                                                        document.body.appendChild(textarea);
                                                        textarea.select();
                                                        document.execCommand('copy');
                                                        document.body.removeChild(textarea);
                                                        setToastMessage('✅ Đã copy code! Mở Shopee → F12 → Console → Dán và Enter');
                                                    }
                                                }}
                                                className="px-5 py-2.5 bg-gradient-to-r from-[#ee4d2d] to-[#f05c2d] text-white rounded-xl font-bold text-sm shadow-md hover:scale-105 transition flex items-center gap-2"
                                            >
                                                <Copy className="w-4 h-4" /> COPY CODE
                                            </button>
                                        </div>
                                        <div className="bg-[#1e1e1e] rounded-xl p-4 font-mono text-xs text-[#d4d4d4] max-h-64 overflow-auto custom-scrollbar">
                                            <pre className="whitespace-pre-wrap break-words">
                                                {`(function() {
    'use strict';
    const MIN_DISCOUNT = ${filterDiscount}; // Ngưỡng giảm giá (%)
    
    function filterDeals() {
        // Lọc tất cả các card sản phẩm
        const cards = document.querySelectorAll(
            '.shopee-search-item-result__item, ' +
            '.col-xs-2-4, [data-sqe="item"], ' +
            '.flash-sale-item-card, .stardust-col'
        );
        
        cards.forEach(card => {
            let maxDiscount = 0;
            card.querySelectorAll('span, div').forEach(el => {
                const match = el.innerText?.match(/(\\d+)%/);
                if (match) maxDiscount = Math.max(maxDiscount, parseInt(match[1]));
            });
            
            if (maxDiscount < MIN_DISCOUNT) {
                card.style.display = 'none';
            } else {
                card.style.border = '3px solid #ee4d2d';
                card.style.borderRadius = '12px';
            }
        });
    }
    
    // Auto-filter khi scroll/load thêm
    new MutationObserver(() => filterDeals())
        .observe(document.body, { childList: true, subtree: true });
    
    filterDeals();
    console.log('%c 🔥 Shopee Filter Active: >' + MIN_DISCOUNT + '%', 
        'background:#ee4d2d;color:white;font-size:16px;padding:5px 10px;');
})();`}
                                            </pre>
                                        </div>
                                    </div>

                                    {/* Instructions Card */}
                                    <div className="bg-[#E3F2FD] p-5 rounded-2xl border-2 border-[#BBDEFB]">
                                        <h4 className="font-black text-[#1565C0] mb-3 flex items-center gap-2">
                                            📖 Hướng Dẫn Sử Dụng
                                        </h4>
                                        <ol className="space-y-3 text-sm text-[#1976D2]">
                                            <li className="flex gap-3">
                                                <span className="flex-shrink-0 w-6 h-6 bg-[#1565C0] text-white rounded-full flex items-center justify-center font-bold text-xs">1</span>
                                                <span>Chọn ngưỡng giảm giá mong muốn (ví dụ: {filterDiscount}%)</span>
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="flex-shrink-0 w-6 h-6 bg-[#1565C0] text-white rounded-full flex items-center justify-center font-bold text-xs">2</span>
                                                <span>Click <b>"COPY CODE"</b> để copy đoạn code</span>
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="flex-shrink-0 w-6 h-6 bg-[#1565C0] text-white rounded-full flex items-center justify-center font-bold text-xs">3</span>
                                                <span>Mở trang <a href="https://shopee.co.id" target="_blank" rel="noopener noreferrer" className="text-[#ee4d2d] font-bold underline">shopee.co.id</a> (trang tìm kiếm hoặc Flash Sale)</span>
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="flex-shrink-0 w-6 h-6 bg-[#1565C0] text-white rounded-full flex items-center justify-center font-bold text-xs">4</span>
                                                <span>Nhấn <kbd className="px-2 py-1 bg-[#1565C0] text-white rounded font-bold">F12</kbd> → Chọn tab <b>"Console"</b></span>
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="flex-shrink-0 w-6 h-6 bg-[#1565C0] text-white rounded-full flex items-center justify-center font-bold text-xs">5</span>
                                                <span>Dán code (<kbd className="px-2 py-1 bg-[#1565C0] text-white rounded font-bold">Ctrl+V</kbd>) và nhấn <kbd className="px-2 py-1 bg-[#1565C0] text-white rounded font-bold">Enter</kbd></span>
                                            </li>
                                        </ol>
                                        <div className="mt-4 p-3 bg-[#BBDEFB] rounded-xl">
                                            <p className="text-xs text-[#0D47A1] font-medium">
                                                💡 <b>Mẹo:</b> Code sẽ tự động lọc khi bạn cuộn trang hoặc load thêm sản phẩm. Sản phẩm đạt ngưỡng sẽ được đánh dấu viền cam nổi bật!
                                            </p>
                                        </div>
                                    </div>

                                    {/* Quick Presets */}
                                    <div className="bg-white p-5 rounded-2xl border-2 border-[#FFE0B2] shadow-sm">
                                        <h4 className="font-black text-[#3E2723] mb-4">⚡ Chọn Nhanh</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {[50, 60, 70, 80, 90].map(percent => (
                                                <button
                                                    key={percent}
                                                    onClick={() => setFilterDiscount(percent)}
                                                    className={`px-5 py-3 rounded-xl font-bold text-sm transition-all ${filterDiscount === percent
                                                        ? 'bg-gradient-to-r from-[#ee4d2d] to-[#f05c2d] text-white shadow-lg scale-105'
                                                        : 'bg-[#FFF8E1] text-[#ee4d2d] border-2 border-[#FFE0B2] hover:border-[#ee4d2d] hover:scale-105'
                                                        }`}
                                                >
                                                    {'>'}{percent}%
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 6: COMMUNITY EDITOR */}
                        {activeTab === 'community' && (
                            <div className="flex-1 overflow-y-auto pb-20 md:pb-0">
                                <div className="max-w-2xl mx-auto space-y-6">
                                    <div className="bg-white p-5 rounded-2xl border-2 border-[#FFE0B2] shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="p-2 bg-gradient-to-br from-[#FF8A65] to-[#FF5722] rounded-lg">
                                                <Heart className="w-5 h-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="font-black text-[#3E2723]">Chỉnh sửa Bong Bóng Cộng đồng</h3>
                                                <p className="text-xs text-[#8D6E63]">Nội dung hiển thị khi click bong bóng 💬 góc trái màn hình</p>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-xs font-black text-[#5D4037] mb-1">Tiêu đề</label>
                                                <input
                                                    type="text"
                                                    className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl px-4 py-3 text-[#3E2723] text-sm font-medium focus:border-[#FF8A65] outline-none"
                                                    placeholder="Cộng đồng Flash Sale"
                                                    value={communityContent.title}
                                                    onChange={e => setCommunityContent({ ...communityContent, title: e.target.value })}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-[#5D4037] mb-1">Mô tả</label>
                                                <input
                                                    type="text"
                                                    className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl px-4 py-3 text-[#3E2723] text-sm font-medium focus:border-[#FF8A65] outline-none"
                                                    placeholder="Tham gia ngay để cập nhật mã giảm giá nhanh nhất!"
                                                    value={communityContent.description}
                                                    onChange={e => setCommunityContent({ ...communityContent, description: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border-2 border-[#FFE0B2] shadow-sm">
                                        <label className="block text-sm font-black text-[#3E2723] mb-3">📎 Danh sách Link Cộng đồng</label>
                                        <div className="space-y-3">
                                            {communityContent.links.map((link, idx) => (
                                                <div key={idx} className="flex gap-2 items-center bg-[#FFF8E1] p-3 rounded-xl border border-[#FFE0B2]">
                                                    <select
                                                        value={link.icon}
                                                        onChange={e => {
                                                            const newLinks = [...communityContent.links];
                                                            newLinks[idx].icon = e.target.value;
                                                            setCommunityContent({ ...communityContent, links: newLinks });
                                                        }}
                                                        className="bg-white border-2 border-[#FFE0B2] rounded-lg px-2 py-2 text-xs font-bold"
                                                    >
                                                        <option value="telegram">📨 Telegram</option>
                                                        <option value="zalo">💬 Zalo</option>
                                                        <option value="facebook">📘 Facebook</option>
                                                        <option value="other">🔗 Khác</option>
                                                    </select>
                                                    <input
                                                        type="text"
                                                        placeholder="Tên hiển thị"
                                                        className="flex-1 bg-white border-2 border-[#FFE0B2] rounded-lg px-3 py-2 text-sm focus:border-[#FF8A65] outline-none"
                                                        value={link.name}
                                                        onChange={e => {
                                                            const newLinks = [...communityContent.links];
                                                            newLinks[idx].name = e.target.value;
                                                            setCommunityContent({ ...communityContent, links: newLinks });
                                                        }}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="https://..."
                                                        className="flex-[2] bg-white border-2 border-[#FFE0B2] rounded-lg px-3 py-2 text-sm font-mono focus:border-[#FF8A65] outline-none"
                                                        value={link.url}
                                                        onChange={e => {
                                                            const newLinks = [...communityContent.links];
                                                            newLinks[idx].url = e.target.value;
                                                            setCommunityContent({ ...communityContent, links: newLinks });
                                                        }}
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            const newLinks = communityContent.links.filter((_, i) => i !== idx);
                                                            setCommunityContent({ ...communityContent, links: newLinks });
                                                        }}
                                                        className="p-2 bg-[#FFEBEE] text-[#EF5350] rounded-lg hover:bg-[#EF5350] hover:text-white transition"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => {
                                                setCommunityContent({
                                                    ...communityContent,
                                                    links: [...communityContent.links, { name: '', url: '', icon: 'other' }]
                                                });
                                            }}
                                            className="mt-3 px-4 py-2 bg-[#E8F5E9] text-[#2E7D32] rounded-xl text-sm font-bold hover:bg-[#C8E6C9] transition flex items-center gap-2"
                                        >
                                            <Plus className="w-4 h-4" /> Thêm link mới
                                        </button>
                                    </div>

                                    <button
                                        onClick={saveCommunityContent}
                                        className="w-full bg-gradient-to-r from-[#66BB6A] to-[#43A047] text-white font-bold py-4 px-6 rounded-2xl shadow-lg hover:from-[#4CAF50] hover:to-[#388E3C] transition flex items-center justify-center gap-2 border-b-4 border-[#2E7D32] active:border-b-0 active:translate-y-1"
                                    >
                                        <Save className="w-5 h-5" /> 💾 Lưu Nội Dung Cộng Đồng
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* VIEW 7: CONTACT MESSAGES */}
                        {activeTab === 'contact' && (
                            <div className="flex-1 overflow-y-auto pb-20 md:pb-0">
                                <div className="max-w-4xl mx-auto space-y-4">
                                    <div className="bg-white p-5 rounded-2xl border-2 border-[#BBDEFB] shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="p-2 bg-gradient-to-br from-[#2196F3] to-[#1976D2] rounded-lg">
                                                <MessageCircle className="w-5 h-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="font-black text-[#3E2723]">Tin Nhắn Liên Hệ</h3>
                                                <p className="text-xs text-[#8D6E63]">Xem và phản hồi tin nhắn từ khách hàng</p>
                                            </div>
                                            <button onClick={loadData} className="ml-auto px-4 py-2 bg-[#E3F2FD] text-[#1976D2] rounded-xl font-bold text-sm hover:bg-[#BBDEFB] transition">
                                                🔄 Tải lại
                                            </button>
                                        </div>

                                        {loading ? (
                                            <div className="text-center py-10 text-[#8D6E63]">Đang tải...</div>
                                        ) : contactMessages.length === 0 ? (
                                            <div className="text-center py-10 text-[#8D6E63]">
                                                <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                                <p>Chưa có tin nhắn nào</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                {contactMessages.map(msg => (
                                                    <div key={msg.id} className={`p-4 rounded-xl border-2 transition cursor-pointer ${msg.status === 'new' ? 'bg-[#E3F2FD] border-[#2196F3]' : msg.status === 'replied' ? 'bg-[#E8F5E9] border-[#4CAF50]' : 'bg-[#FAFAFA] border-[#E0E0E0]'}`} onClick={() => { setSelectedMessage(msg); setReplyText(msg.admin_reply || ''); }}>
                                                        <div className="flex items-start gap-3">
                                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${msg.status === 'new' ? 'bg-[#2196F3]' : msg.status === 'replied' ? 'bg-[#4CAF50]' : 'bg-[#9E9E9E]'}`}>
                                                                {msg.name.charAt(0).toUpperCase()}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <span className="font-bold text-[#3E2723]">{msg.name}</span>
                                                                    <span className={`text-xs px-2 py-0.5 rounded-full ${msg.status === 'new' ? 'bg-[#2196F3] text-white' : msg.status === 'replied' ? 'bg-[#4CAF50] text-white' : 'bg-[#E0E0E0] text-[#666]'}`}>
                                                                        {msg.status === 'new' ? 'Mới' : msg.status === 'replied' ? 'Đã trả lời' : 'Đã đọc'}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-[#8D6E63] mb-1">{msg.email} • {msg.subject}</p>
                                                                <p className="text-sm text-[#5D4037] line-clamp-2">{msg.message}</p>
                                                                <p className="text-xs text-[#BDBDBD] mt-2">{new Date(msg.created_at).toLocaleString('vi-VN')}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* MODAL: VIEW & REPLY MESSAGE */}
                        {selectedMessage && (
                            <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#3E2723]/60 backdrop-blur-sm p-4">
                                <div className="bg-white border-4 border-[#BBDEFB] p-6 rounded-[24px] w-full max-w-lg shadow-2xl animate-fade-in-up max-h-[90vh] overflow-y-auto">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-[#3E2723] font-black text-lg">💬 Chi tiết tin nhắn</h3>
                                        <button onClick={() => setSelectedMessage(null)} className="text-[#9E9E9E] hover:text-[#3E2723]"><X className="w-6 h-6" /></button>
                                    </div>

                                    <div className="space-y-3 mb-4">
                                        <div className="bg-[#F5F5F5] p-3 rounded-xl">
                                            <p className="text-xs text-[#9E9E9E] mb-1">Từ</p>
                                            <p className="font-bold text-[#3E2723]">{selectedMessage.name}</p>
                                            <p className="text-sm text-[#5D4037]">{selectedMessage.email}</p>
                                        </div>
                                        <div className="bg-[#F5F5F5] p-3 rounded-xl">
                                            <p className="text-xs text-[#9E9E9E] mb-1">Chủ đề</p>
                                            <p className="font-medium text-[#3E2723]">{selectedMessage.subject}</p>
                                        </div>
                                        <div className="bg-[#FFF8E1] p-3 rounded-xl border-2 border-[#FFE0B2]">
                                            <p className="text-xs text-[#9E9E9E] mb-1">Nội dung</p>
                                            <p className="text-[#3E2723] whitespace-pre-wrap">{selectedMessage.message}</p>
                                        </div>
                                        <p className="text-xs text-[#BDBDBD]">Gửi lúc: {new Date(selectedMessage.created_at).toLocaleString('vi-VN')}</p>
                                    </div>

                                    {selectedMessage.admin_reply && (
                                        <div className="bg-[#E8F5E9] p-3 rounded-xl border-2 border-[#A5D6A7] mb-4">
                                            <p className="text-xs text-[#4CAF50] mb-1 font-bold">✅ Phản hồi của Admin</p>
                                            <p className="text-[#2E7D32] whitespace-pre-wrap">{selectedMessage.admin_reply}</p>
                                            <p className="text-xs text-[#81C784] mt-2">Trả lời lúc: {selectedMessage.replied_at ? new Date(selectedMessage.replied_at).toLocaleString('vi-VN') : ''}</p>
                                        </div>
                                    )}

                                    <div className="space-y-3">
                                        <label className="block text-xs font-black text-[#5D4037]">Phản hồi (Admin)</label>
                                        <textarea
                                            className="w-full bg-[#E3F2FD] border-2 border-[#BBDEFB] rounded-xl px-4 py-3 text-[#3E2723] text-sm font-medium focus:border-[#2196F3] outline-none resize-none"
                                            rows={4}
                                            placeholder="Nhập nội dung phản hồi..."
                                            value={replyText}
                                            onChange={(e) => setReplyText(e.target.value)}
                                        />
                                        <div className="flex gap-2">
                                            <button
                                                onClick={async () => {
                                                    if (!window.confirm('Xóa tin nhắn này?')) return;
                                                    const formData = new FormData();
                                                    formData.append('action', 'delete');
                                                    formData.append('id', selectedMessage.id);
                                                    await fetch(`${API_BASE_URL}/contact_api.php`, { method: 'POST', body: formData });
                                                    setSelectedMessage(null);
                                                    loadData();
                                                }}
                                                className="px-4 py-3 bg-[#FFEBEE] text-[#EF5350] rounded-xl font-bold hover:bg-[#EF5350] hover:text-white transition"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => setSelectedMessage(null)} className="flex-1 bg-[#E0E0E0] text-[#5D4037] py-3 rounded-xl font-bold hover:bg-[#BDBDBD] transition">Đóng</button>
                                            <button
                                                onClick={async () => {
                                                    if (!replyText.trim()) return alert('Vui lòng nhập nội dung phản hồi');
                                                    const formData = new FormData();
                                                    formData.append('action', 'reply');
                                                    formData.append('id', selectedMessage.id);
                                                    formData.append('reply', replyText);
                                                    const res = await fetch(`${API_BASE_URL}/contact_api.php`, { method: 'POST', body: formData });
                                                    const data = await res.json();
                                                    if (data.success) {
                                                        alert('Đã lưu phản hồi! Email: ' + data.user_email);
                                                        setSelectedMessage(null);
                                                        loadData();
                                                    } else {
                                                        alert(data.error || 'Có lỗi xảy ra');
                                                    }
                                                }}
                                                className="flex-1 bg-gradient-to-r from-[#2196F3] to-[#1976D2] text-white py-3 rounded-xl font-bold hover:from-[#1E88E5] hover:to-[#1565C0] transition"
                                            >
                                                💬 Lưu phản hồi
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* MODAL: EDIT BATCH NAME */}
            {editingBatch && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#3E2723]/60 backdrop-blur-sm">
                    <div className="bg-white border-4 border-[#FFCC80] p-6 rounded-[24px] w-96 shadow-2xl animate-fade-in-up">
                        <h3 className="text-[#3E2723] font-black mb-4 text-lg">✏️ Đổi tên bộ sưu tập</h3>
                        <input
                            className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl p-3 text-[#3E2723] mb-4 focus:border-[#FF8A65] outline-none font-medium"
                            value={editingBatch.batch_name}
                            onChange={(e) => setEditingBatch({ ...editingBatch, batch_name: e.target.value })}
                        />
                        <div className="flex gap-2">
                            <button onClick={() => setEditingBatch(null)} className="flex-1 bg-[#E0E0E0] text-[#5D4037] py-3 rounded-xl font-bold hover:bg-[#BDBDBD] transition">Hủy</button>
                            <button onClick={handleUpdateBatchName} className="flex-1 bg-gradient-to-r from-[#FF8A65] to-[#FF5722] text-white py-3 rounded-xl font-bold hover:from-[#FF7043] hover:to-[#F4511E] transition">🔥 Lưu</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: EDIT PRODUCT */}
            {editingProduct && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#3E2723]/60 backdrop-blur-sm">
                    <div className="bg-white border-4 border-[#FFCC80] p-6 rounded-[24px] w-[500px] shadow-2xl animate-fade-in-up">
                        <h3 className="text-[#3E2723] font-black mb-4 text-lg">✏️ Sửa sản phẩm</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-[#8D6E63] uppercase font-black">Tên sản phẩm</label>
                                <textarea
                                    className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl p-3 text-[#3E2723] text-sm focus:border-[#FF8A65] outline-none h-20 font-medium mt-1"
                                    value={editingProduct.name}
                                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs text-[#8D6E63] uppercase font-black">Giá (VND)</label>
                                    <input
                                        type="number"
                                        className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl p-3 text-[#3E2723] text-sm focus:border-[#FF8A65] outline-none font-medium mt-1"
                                        value={editingProduct.price}
                                        onChange={(e) => setEditingProduct({ ...editingProduct, price: parseInt(e.target.value) || 0 })}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-[#8D6E63] uppercase font-black">Đã bán</label>
                                    <input
                                        type="number"
                                        className="w-full bg-[#FFF8E1] border-2 border-[#FFE0B2] rounded-xl p-3 text-[#3E2723] text-sm focus:border-[#FF8A65] outline-none font-medium mt-1"
                                        value={editingProduct.sold}
                                        onChange={(e) => setEditingProduct({ ...editingProduct, sold: parseInt(e.target.value) || 0 })}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2 mt-6">
                            <button onClick={() => setEditingProduct(null)} className="flex-1 bg-[#E0E0E0] text-[#5D4037] py-3 rounded-xl font-bold hover:bg-[#BDBDBD] transition">Hủy</button>
                            <button onClick={handleUpdateProduct} className="flex-1 bg-gradient-to-r from-[#FF8A65] to-[#FF5722] text-white py-3 rounded-xl font-bold hover:from-[#FF7043] hover:to-[#F4511E] transition">🔥 Lưu thay đổi</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: Edit User */}
            {editingUser && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setEditingUser(null)}>
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border-4 border-[#FFD4E5]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-black text-lg text-[#4A4A4A] flex items-center gap-2">
                                <Edit2 className="w-5 h-5 text-[#FF69B4]" /> Sửa thành viên
                            </h3>
                            <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-[#FFF0F5] rounded-full transition">
                                <X className="w-5 h-5 text-[#9E9E9E]" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-[#9E9E9E] uppercase font-bold">Username</label>
                                <input
                                    className="w-full bg-[#F5F5F5] border-2 border-[#E0E0E0] rounded-xl p-3 text-[#4A4A4A] text-sm font-bold mt-1"
                                    value={editingUser.username}
                                    disabled
                                />
                            </div>
                            <div>
                                <label className="text-xs text-[#9E9E9E] uppercase font-bold">Cấp bậc</label>
                                <select
                                    className="w-full bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-xl p-3 text-[#4A4A4A] text-sm font-bold mt-1 focus:border-[#FF69B4] outline-none"
                                    value={editingUser.rank}
                                    onChange={(e) => setEditingUser({ ...editingUser, rank: e.target.value })}
                                    disabled={editingUser.id === 1}
                                >
                                    <option value="Free">Free</option>
                                    <option value="VIP">VIP</option>
                                    <option value="Admin">Admin</option>
                                </select>
                                {editingUser.id === 1 && <p className="text-xs text-[#FF69B4] mt-1">⚠️ Không thể thay đổi rank của Admin gốc</p>}
                            </div>
                            <div>
                                <label className="text-xs text-[#9E9E9E] uppercase font-bold">Mật khẩu mới (để trống nếu không đổi)</label>
                                <input
                                    type="password"
                                    className="w-full bg-[#FFF0F5] border-2 border-[#FFD4E5] rounded-xl p-3 text-[#4A4A4A] text-sm font-bold mt-1 focus:border-[#FF69B4] outline-none"
                                    value={editingUser.newPassword}
                                    onChange={(e) => setEditingUser({ ...editingUser, newPassword: e.target.value })}
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2 mt-6">
                            <button onClick={() => setEditingUser(null)} className="flex-1 bg-[#E0E0E0] text-[#5D4037] py-3 rounded-xl font-bold hover:bg-[#BDBDBD] transition">Hủy</button>
                            <button onClick={handleUpdateUser} className="flex-1 bg-gradient-to-r from-[#FF69B4] to-[#FF1493] text-white py-3 rounded-xl font-bold hover:from-[#FF1493] hover:to-[#C71585] transition">💾 Lưu thay đổi</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
