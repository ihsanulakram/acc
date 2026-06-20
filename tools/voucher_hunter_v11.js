(function () {
    console.clear();
    console.log('%c🎫 VOUCHER HUNTER v11.3 ULTRA', 'color:#fff;background:linear-gradient(135deg,#673AB7,#E91E63);padding:20px;font-size:20px;border-radius:10px;font-weight:bold');

    var allVouchers = [];

    // ========== QUAN TRỌNG: KHÔNG lưu _fetch riêng ==========
    // Dùng fetch() hiện tại (đã được Shopee SZ Shield patch)
    // để SZ SDK tự thêm security headers (af-ac-enc-dat, af-ac-enc-sz-token)

    // Hook fetch CHỈ để bắt response (voucher data), KHÔNG thay đổi request
    var _originalFetch = window.fetch;
    window.fetch = function (url, options) {
        return _originalFetch.apply(this, arguments).then(function (response) {
            var urlStr = String(url || '');
            if (urlStr.includes('voucher') || urlStr.includes('promotion') || urlStr.includes('reward') || urlStr.includes('wallet')) {
                response.clone().text().then(function (text) {
                    try { extractVouchers(JSON.parse(text), 'FETCH'); } catch (e) { }
                });
            }
            return response;
        });
    };
    // Giữ lại reference để fetch trong save function
    // DÙNG window.fetch (đã patch bởi SZ SDK) chứ KHÔNG dùng _originalFetch

    // ========== HELPERS ==========
    function formatVND(val) {
        if (!val || isNaN(val) || val == 0) return '0đ';
        var amt = parseInt(val);
        if (amt < 0) return '0đ';
        if (amt > 1000000000) amt = Math.round(amt / 100000);
        if (amt >= 1000000) return (amt / 1000000 >= 10 ? Math.round(amt / 1000000) : (amt / 1000000).toFixed(1)) + 'tr';
        if (amt >= 1000) return Math.round(amt / 1000) + 'K';
        return amt + 'đ';
    }

    function formatDiscount(obj) {
        if (obj.is_free_shipping || obj.fsv || obj.free_shipping) {
            var mx = obj.max_price || obj.max_discount || 0;
            return mx && parseInt(mx) > 0 ? 'Freeship (max ' + formatVND(mx) + ')' : 'Freeship';
        }
        var dp = obj.discount_percentage || 0, dv = parseInt(obj.discount_value) || 0;
        if (dp > 0 || (dv > 0 && dv <= 100 && !obj.discount_amount)) {
            var r = 'Giảm ' + (dp || dv) + '%';
            var mc = obj.max_price || obj.max_discount || 0;
            if (mc && parseInt(mc) > 0) r += ' (max ' + formatVND(mc) + ')';
            return r;
        }
        var da = parseInt(obj.discount_amount) || 0;
        if (da > 0 || dv > 100) return 'Giảm ' + formatVND(da || dv);
        if (parseInt(obj.reward_type) === 3) return 'Hoàn xu';
        return obj.discount || 'N/A';
    }

    function checkStatus(obj) {
        var now = Math.floor(Date.now() / 1000);
        var et = obj.end_time || 0, st = obj.start_time || 0;
        var uq = obj.usage_quantity || obj.total_quantity || 0, cu = obj.current_usage || obj.used_count || 0;
        if (et > 0 && et < now) return { s: 'expired', i: '❌', l: 'Hết hạn', c: '#f44336' };
        if (uq > 0 && cu >= uq) return { s: 'used_up', i: '🚫', l: 'Hết lượt', c: '#ff9800' };
        if (st > 0 && st > now) return { s: 'upcoming', i: '⏳', l: 'Chưa bắt đầu', c: '#2196f3' };
        if (et > 0 && et - now < 86400) return { s: 'expiring', i: '⏰', l: 'Còn ' + Math.round((et - now) / 3600) + 'h', c: '#ff9800' };
        return { s: 'valid', i: '✅', l: 'Còn hiệu lực', c: '#4caf50' };
    }

    function detectType(obj) {
        var n = String(obj.voucher_name || obj.name || '').toLowerCase();
        var c = String(obj.voucher_code || obj.code || '').toUpperCase();
        if (obj.item_id_list || obj.item_ids) return 'product';
        if (obj.is_free_shipping || obj.fsv || n.includes('freeship') || n.includes('vận chuyển') || c.includes('FREESHIP')) return 'freeship';
        if (n.includes('xtra') || c.includes('XTRA')) return 'xtra';
        if (n.includes('bank') || n.includes('momo') || n.includes('zalopay') || n.includes('shopeepay')) return 'bank';
        if (n.includes('live') || n.includes('stream')) return 'live';
        if (n.includes('follow') || n.includes('theo dõi')) return 'follow';
        if (obj.category_id || obj.catid) return 'category';
        var si = obj.shop_id || obj.shopid || '';
        if (si && String(si) !== '0' && String(si).length > 0) return 'shop';
        if (parseInt(obj.reward_type) === 3 || n.includes('xu') || n.includes('coin')) return 'cashback';
        return 'platform';
    }
    function typeLabel(t) { return { 'platform': '🏷️Sàn', 'shop': '🏪Shop', 'product': '📦SP', 'freeship': '🚛FS', 'xtra': '⚡Xtra', 'category': '📂Ngành', 'bank': '💳Bank', 'live': '📺Live', 'follow': '👤Follow', 'cashback': '🪙Xu' }[t] || '❓'; }

    // ========== EXTRACT VOUCHERS ==========
    function extractVouchers(obj, src) {
        if (!obj) return;
        if (Array.isArray(obj)) { obj.forEach(function (i) { extractVouchers(i, src); }); return; }
        if (typeof obj !== 'object') return;
        if (obj.voucher_code || obj.code || obj.promotionid) {
            var vt = detectType(obj), vs = checkStatus(obj);
            var v = {
                code: obj.voucher_code || obj.code || String(obj.promotionid),
                discount: formatDiscount(obj), min_spend: formatVND(obj.min_basket_price || obj.min_spend || 0),
                voucher_type: vt, type_label: typeLabel(vt),
                status: vs.s, status_icon: vs.i, status_label: vs.l,
                promotionid: obj.promotionid || obj.promotion_id || obj.voucher_promotionid || null,
                signature: obj.signature || obj.voucher_signature || null,
                end_time: obj.end_time || null, voucher_name: obj.voucher_name || obj.name || null,
                save_status: null
            };
            if (v.code && !allVouchers.find(function (x) { return x.code === v.code; })) {
                allVouchers.push(v);
                console.log('%c' + v.status_icon + ' ' + v.type_label + ' | ' + v.code + ' | ' + v.discount + ' | ' + v.status_label, 'color:' + vs.c + ';font-weight:bold');
            }
        }
        Object.values(obj).forEach(function (val) { extractVouchers(val, src); });
    }

    function updateStats() {
        var s = { t: allVouchers.length, v: 0, e: 0, u: 0 };
        allVouchers.forEach(function (v) { if (v.status === 'expired') s.e++; else if (v.status === 'used_up') s.u++; else s.v++; });
        return '📊 ' + s.t + ' | ✅' + s.v + ' | ❌' + s.e + ' | 🚫' + s.u;
    }

    // ========== CSRF ==========
    function getCsrf() {
        var v = "; " + document.cookie;
        var p = v.split("; csrftoken=");
        if (p.length === 2) return p.pop().split(";").shift();
        return "";
    }

    // ========== SAVE VOUCHER (theo đúng logic AutoSaveShopee.jsx) ==========
    // QUAN TRỌNG: Dùng fetch() (KHÔNG phải _originalFetch)
    // để Shopee SZ Shield SDK tự thêm af-ac-enc-dat, af-ac-enc-sz-token
    // Headers: CHỈ Content-Type + x-csrftoken (giống code đã hoạt động)

    async function saveByCode(voucherCode) {
        try {
            var response = await fetch("https://shopee.co.id/api/v2/voucher_wallet/save_voucher", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-csrftoken": getCsrf() },
                body: JSON.stringify({ voucher_code: voucherCode })
            });
            var data = await response.json();
            return data;
        } catch (e) {
            return { error: -1, error_msg: "Lỗi mạng: " + e.message };
        }
    }

    async function saveByLink(promotionId, signature, evcode) {
        try {
            var body = { promotionid: parseInt(promotionId) };
            if (signature) body.signature = signature;
            if (evcode) body.voucher_code = evcode;

            var response = await fetch("https://shopee.co.id/api/v2/voucher_wallet/save_voucher", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-csrftoken": getCsrf() },
                body: JSON.stringify(body)
            });
            var data = await response.json();
            return data;
        } catch (e) {
            return { error: -1, error_msg: "Lỗi mạng: " + e.message };
        }
    }

    function interpretResult(data, label) {
        if (!data) return { ok: false, already: false, msg: 'No response' };
        var err = data.error || 0;
        var msg = data.error_msg || '';

        if (!err || err === 0) return { ok: true, already: false, msg: '✅ Lưu thành công!' };

        // Error code mapping  
        var reasons = {
            2: '📋 Đã có trong ví rồi',
            4: '❌ Mã không tồn tại',
            9: '❌ Mã hết hạn',
            10: '❌ Hết lượt nhận',
            13: '🔒 TK bị lọc khỏi mã này',
            15: '🔒 Không đủ điều kiện nhận mã',
            16: '⚠️ Chưa đăng nhập',
            20: '⚠️ Vượt giới hạn lưu mã/ngày'
        };

        var reason = reasons[err] || msg || ('Lỗi #' + err);
        var isAlready = (err === 2);

        console.log('%c   [' + label + '] Error ' + err + ': ' + reason + (msg ? ' (' + msg + ')' : ''),
            isAlready ? 'color:#2196f3;font-size:11px' : 'color:#f44336;font-size:11px');

        return { ok: isAlready, already: isAlready, msg: reason };
    }

    // ========== MASTER SAVE: thử nhiều cách ==========
    async function masterSave(promotionId, signature, evcode) {
        // Cách 1: promotionid + signature + evcode (cho link voucher)
        if (promotionId) {
            console.log('%c   Thử: promotionid + signature...', 'color:#888;font-size:10px');
            var r1 = interpretResult(await saveByLink(promotionId, signature, evcode), 'link');
            if (r1.ok || r1.already) return r1;

            await new Promise(function (r) { setTimeout(r, 300); });

            // Cách 2: promotionid + signature KHÔNG evcode
            if (evcode) {
                console.log('%c   Thử: promotionid + signature (không code)...', 'color:#888;font-size:10px');
                var r2 = interpretResult(await saveByLink(promotionId, signature, null), 'link_nosig');
                if (r2.ok || r2.already) return r2;
                await new Promise(function (r) { setTimeout(r, 300); });
            }

            // Cách 3: decoded evcode as voucher_code
            if (evcode) {
                var decoded = tryDecodeEvcode(evcode);
                if (decoded !== evcode) {
                    console.log('%c   Thử: decoded code "' + decoded + '"...', 'color:#888;font-size:10px');
                    var r3 = interpretResult(await saveByCode(decoded), 'decoded');
                    if (r3.ok || r3.already) return r3;
                    await new Promise(function (r) { setTimeout(r, 300); });
                }

                // Cách 4: raw evcode as voucher_code  
                console.log('%c   Thử: raw evcode...', 'color:#888;font-size:10px');
                var r4 = interpretResult(await saveByCode(evcode), 'raw');
                if (r4.ok || r4.already) return r4;
            }

            return r1; // Trả về lỗi đầu tiên
        }

        // Chỉ có code
        if (evcode) {
            var r = interpretResult(await saveByCode(evcode), 'code');
            return r;
        }

        return { ok: false, already: false, msg: 'Không có thông tin mã' };
    }

    // ========== PARSE LINKS ==========
    function tryDecodeEvcode(ev) {
        try {
            var d = atob(decodeURIComponent(ev));
            if (d && d.length >= 2 && /^[A-Za-z0-9_\-]+$/.test(d)) return d;
        } catch (e) { }
        return ev;
    }

    function parseLinks(text) {
        var results = [];
        var regex = /https?:\/\/(?:www\.)?shopee\.vn\/[^\s"'<>]*(?:promotionId|promotionid|evcode)[^\s"'<>]*/gi;
        var match;
        while ((match = regex.exec(text)) !== null) {
            try {
                var url = new URL(match[0]);
                var pid = url.searchParams.get('promotionId') || url.searchParams.get('promotionid');
                var sig = url.searchParams.get('signature');
                var evc = url.searchParams.get('evcode');
                if (pid && !results.find(function (r) { return r.pid === pid; })) {
                    results.push({
                        pid: pid, sig: sig || '', evc: evc || '',
                        code: evc ? tryDecodeEvcode(evc) : ('PROMO_' + pid.slice(-6)), link: match[0]
                    });
                }
            } catch (e) { }
        }
        return results;
    }

    // ========== SAVE FROM LINKS ==========
    async function saveFromLinks() {
        var text = prompt(
            '📋 PASTE LINK VOUCHER SHOPEE VÀO ĐÂY\n\n' +
            'Hỗ trợ 1 hoặc nhiều link (mỗi link 1 dòng)\n' +
            'VD: https://shopee.co.id/voucher/details?evcode=...&promotionId=...&signature=...\n\n' +
            'Paste rồi bấm OK:'
        );
        if (!text || !text.trim()) return;

        if (!getCsrf()) { alert('❌ Chưa đăng nhập Shopee!\n\nĐăng nhập shopee.co.id rồi chạy lại.'); return; }

        var links = parseLinks(text);
        if (!links.length) { alert('❌ Không tìm thấy link hợp lệ!\nLink cần chứa promotionId=...'); return; }

        var btn = document.getElementById('vch-link-btn');
        if (btn) btn.disabled = true;
        var ok = 0, fail = 0, already = 0;

        console.log('%c═══════════════════════════════════════', 'color:#673AB7');
        console.log('%c🔗 LƯU ' + links.length + ' LINK VOUCHER', 'color:#E91E63;font-weight:bold;font-size:16px');
        console.log('%c═══════════════════════════════════════', 'color:#673AB7');

        for (var i = 0; i < links.length; i++) {
            var lk = links[i];
            if (btn) btn.textContent = '⏳ ' + (i + 1) + '/' + links.length;
            console.log('%c\n📌 [' + (i + 1) + '/' + links.length + '] ' + lk.code + ' (ID: ' + lk.pid + ')', 'color:#673AB7;font-weight:bold');

            var result = await masterSave(lk.pid, lk.sig, lk.evc);

            if (result.ok) {
                if (result.already) { already++; console.log('%c  → ' + result.msg, 'color:#2196f3;font-weight:bold'); }
                else { ok++; console.log('%c  → ' + result.msg, 'color:#4caf50;font-weight:bold;font-size:13px'); }
            } else {
                fail++;
                console.log('%c  → ' + result.msg, 'color:#f44336;font-weight:bold');
            }

            if (i < links.length - 1) await new Promise(function (r) { setTimeout(r, 800); });
        }

        console.log('%c═══════════════════════════════════════', 'color:#673AB7');
        console.log('%c🎉 ✅Mới:' + ok + ' | 📋Có:' + already + ' | ❌Lỗi:' + fail, 'color:#E91E63;font-weight:bold;font-size:14px');

        var msg = '🎉 KẾT QUẢ\n\n✅ Lưu mới: ' + ok + '\n📋 Đã có: ' + already + '\n❌ Thất bại: ' + fail + '\n📊 Tổng: ' + links.length;
        if (fail > 0) msg += '\n\n💡 Xem Console (F12) để biết lỗi chi tiết\nMã lỗi 13 = TK bị lọc\nMã lỗi 15 = Không đủ ĐK';
        alert(msg);

        if (btn) { btn.disabled = false; btn.textContent = '🔗 Lưu Từ Link'; }
        updateBtnText();
    }

    // ========== SAVE ALL COLLECTED ==========
    async function saveAllVouchers() {
        if (!allVouchers.length) { alert('Chưa thu thập mã nào!\nCuộn trang để thu thập.'); return; }
        if (!getCsrf()) { alert('❌ Chưa đăng nhập!'); return; }
        var valid = allVouchers.filter(function (v) { return v.status !== 'expired'; });
        if (!valid.length) { alert('Không có mã còn hạn!'); return; }

        var btn = document.getElementById('vch-save-btn');
        if (btn) btn.disabled = true;
        var ok = 0, fail = 0, already = 0;

        console.log('%c📥 LƯU ' + valid.length + ' MÃ VÀO TK...', 'color:#ff9800;font-weight:bold;font-size:16px');

        for (var i = 0; i < valid.length; i++) {
            var v = valid[i];
            if (btn) btn.textContent = '⏳ ' + (i + 1) + '/' + valid.length;
            var r = await masterSave(v.promotionid, v.signature, v.code);
            if (r.ok) {
                if (r.already) already++; else ok++;
                v.save_status = 'success';
            } else { fail++; v.save_status = 'error'; }
            await new Promise(function (r) { setTimeout(r, 500); });
        }

        alert('🎉 HOÀN TẤT\n\n✅ Mới: ' + ok + '  📋 Đã có: ' + already + '  ❌ Lỗi: ' + fail);
        if (btn) btn.disabled = false;
        updateBtnText();
    }

    // ========== UI ==========
    function updateBtnText() {
        var dl = document.getElementById('vch-dl-btn');
        var sv = document.getElementById('vch-save-btn');
        if (dl) dl.textContent = '💾 JSON (' + allVouchers.length + ')';
        if (sv) sv.textContent = '📥 Lưu TK (' + allVouchers.length + ')';
    }

    var panel = document.createElement('div');
    panel.id = 'voucher-hunter-panel';
    panel.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99999;font-family:-apple-system,BlinkMacSystemFont,sans-serif;';
    panel.innerHTML = '<div style="background:linear-gradient(135deg,#1a1a2e,#16213e,#0f3460);border-radius:20px;padding:16px;color:#fff;box-shadow:0 15px 50px rgba(0,0,0,0.5);width:310px;border:2px solid rgba(255,255,255,0.15)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
        '<span style="font-size:15px;font-weight:bold">🎫 Hunter v11.3</span>' +
        '<span id="vch-count" style="background:rgba(255,255,255,0.15);padding:3px 10px;border-radius:15px;font-size:12px">0 mã</span>' +
        '</div>' +
        '<div id="vch-stats" style="font-size:10px;color:#aaa;margin-bottom:10px">📊 Cuộn trang để thu thập...</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">' +
        '<button id="vch-dl-btn" onclick="window.__vch_download()" style="padding:9px;background:linear-gradient(135deg,#11998e,#38ef7d);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:bold;cursor:pointer">💾 JSON (0)</button>' +
        '<button id="vch-save-btn" onclick="window.__vch_saveAll()" style="padding:9px;background:linear-gradient(135deg,#673AB7,#E91E63);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:bold;cursor:pointer">📥 Lưu TK (0)</button>' +
        '</div>' +
        '<button id="vch-link-btn" onclick="window.__vch_saveLinks()" style="width:100%;padding:10px;background:linear-gradient(135deg,#FF6B35,#F7931E);color:#fff;border:none;border-radius:10px;font-size:13px;font-weight:bold;cursor:pointer">🔗 LƯU MÃ TỪ LINK</button>' +
        '</div>';

    var old = document.getElementById('voucher-hunter-panel');
    if (old) old.remove();
    document.body.appendChild(panel);

    window.__vch_download = function () {
        if (!allVouchers.length) { alert('Chưa có mã!'); return; }
        var b = new Blob([JSON.stringify(allVouchers, null, 2)], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(b);
        a.download = 'shopee_vouchers_' + Date.now() + '.json'; a.click();
    };
    window.__vch_saveAll = saveAllVouchers;
    window.__vch_saveLinks = saveFromLinks;

    setInterval(function () {
        var c = document.getElementById('vch-count');
        var s = document.getElementById('vch-stats');
        if (c) c.textContent = allVouchers.length + ' mã';
        if (s) s.textContent = updateStats();
        updateBtnText();
    }, 2000);

    console.log('%c📌 HƯỚNG DẪN v11.3:', 'color:#FF9800;font-weight:bold;font-size:14px');
    console.log('%c1. 🔗 Bấm "LƯU MÃ TỪ LINK" → paste link voucher → OK', 'color:#2196F3;font-size:12px');
    console.log('%c2. 🔄 Cuộn trang để tự động thu thập voucher', 'color:#2196F3;font-size:12px');
    console.log('%c3. 📥 "Lưu TK" = lưu tất cả mã đã thu thập', 'color:#2196F3;font-size:12px');
    console.log('%c4. 💾 "JSON" = tải file mã về', 'color:#2196F3;font-size:12px');
    console.log('%c⚠️ Lưu ý: Script dùng fetch() gốc của Shopee (có SZ Shield)', 'color:#9C27B0;font-size:11px');
    console.log('%c⚠️ Nếu lỗi 13/15 = Shopee server block TK, không bypass được', 'color:#f44336;font-size:11px');
})();
