// ==UserScript==
// @name          ⚡ Flash Sale Hunter PRO v2.4 (Stable v8)
// @namespace     https://shopee.co.id
// @version       2.4.8
// @description   Scraper Flash Sale - Safe Variant Detection
// @match         https://shopee.co.id/*
// @match         https://www.shopee.co.id/*
// @grant         none
// @run-at        document-idle
// ==/UserScript==

(function () {
    'use strict';

    if (document.getElementById('_flash_hunter_ui_')) return;
    if (window.__flashHunterRunning) return;
    window.__flashHunterRunning = true;

    var allItems = {};
    var sessionKey = 'v24_' + Date.now();
    var isRunning = false;
    var startTime = null;
    var hooksInstalled = false;

    function getPromoIdFromURL() {
        var url = window.location.href;
        var m = url.match(/[?&]promotionId=([^&]+)/) || 
                url.match(/[?&]promotion_id=([^&]+)/) || 
                url.match(/[?&]promoId=([^&]+)/);
        return m ? decodeURIComponent(m[1]) : null;
    }

    function getCsrf() {
        var m = document.cookie.match(/csrftoken=([^;]+)/);
        return m ? decodeURIComponent(m[1].trim()) : '';
    }

    function apiFetch(url, opts) {
        opts = opts || {};
        var headers = Object.assign({
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'x-requested-with': 'XMLHttpRequest',
            'x-csrftoken': getCsrf(),
            'csrf-token': getCsrf()
        }, opts.headers || {});
        return fetch(url, Object.assign({ credentials: 'include' }, opts, { headers: headers }));
    }

    function normalizeShopeeImage(img) {
        if (!img || typeof img !== 'string') return '';
        var s = img.trim();
        if (!s) return '';
        if (/^https?:\/\//i.test(s)) return s;
        return 'https://down-id.img.susercontent.com/file/' + s.replace(/^\/+/, '');
    }

    function pickItemBasic(item) {
        if (!item) return null;
        if (item.item_basic) return item.item_basic;
        if (item.item && item.item.item_basic) return item.item.item_basic;
        if (item.item && item.item.item && item.item.item.item_basic) return item.item.item.item_basic;
        return null;
    }

    function pickFlashSaleGroup(item) {
        if (!item) return null;
        if (item.flash_sale_group) return item.flash_sale_group;
        if (item.item && item.item.flash_sale_group) return item.item.flash_sale_group;
        if (item.item && item.item.item && item.item.item.flash_sale_group) return item.item.item.flash_sale_group;
        var ib = pickItemBasic(item);
        if (ib && ib.flash_sale_group) return ib.flash_sale_group;
        return null;
    }

    function pickName(item) {
        if (item.name) return item.name;
        if (item.promo_name) return item.promo_name;
        var ib = pickItemBasic(item);
        return (ib && ib.name) || item.title || (item.item && item.item.name) || '';
    }

    function pickImageRaw(item) {
        if (item.image) return item.image;
        var ib = pickItemBasic(item);
        return (ib && (ib.image || (ib.images && ib.images[0]))) || item.thumb_url || item.img || '';
    }

    function pickPrice(item) {
        if (item.hidden_price_display && item.hidden_price_display.indexOf('?') > -1) {
            return item.hidden_price_display;
        }
        if (item.hidden_price_display) {
            var cleanPrice = item.hidden_price_display.replace(/\D/g, '');
            if (cleanPrice) return parseInt(cleanPrice, 10);
        }
        var p = item.price || item.flash_sale_price || 0;
        if (!p) {
            var fsg = pickFlashSaleGroup(item);
            p = fsg ? (fsg.price || fsg.flash_sale_price || 0) : 0;
        }
        if (!p) {
            var ib = pickItemBasic(item);
            p = ib ? (ib.price || 0) : 0;
        }
        if (p > 10000000) return p / 100000;
        return p || 0;
    }

    function pickPriceBefore(item) {
        if (item.price_before_discount > 0) {
            var val = item.price_before_discount;
            if (val > 100000000) return val / 100000;
            return val;
        }
        var fsg = pickFlashSaleGroup(item);
        if (fsg) {
            var v = fsg.price_before_discount || fsg.price_max_before_discount || 0;
            return typeof v === 'number' ? v : (parseInt(v, 10) || 0);
        }
        var ib = pickItemBasic(item);
        var v2 = (ib && ib.price_before_discount) || item.price_before || item.original_price || 0;
        return typeof v2 === 'number' ? v2 : (parseInt(v2, 10) || 0);
    }

    function pickDiscount(item) {
        if (item.discount) return String(item.discount);
        if (item.raw_discount) return "-" + String(item.raw_discount) + "%";
        var fsg = pickFlashSaleGroup(item);
        if (fsg) {
            if (fsg.raw_discount != null && fsg.raw_discount !== '') return String(fsg.raw_discount);
            if (fsg.show_discount != null && fsg.show_discount !== '') return String(fsg.show_discount);
        }
        var ib = pickItemBasic(item);
        if (ib && ib.raw_discount != null && ib.raw_discount !== '') return String(ib.raw_discount);
        return '';
    }

    function pickSold(item) {
        var fsg = pickFlashSaleGroup(item);
        if (fsg) {
            var s = fsg.sold || fsg.historical_sold || 0;
            if (typeof s === 'number' && s > 0) return s;
        }
        var ib = pickItemBasic(item);
        return item.sold || item.historical_sold || (ib && ib.historical_sold) || 0;
    }

    function pickStock(item) {
        if (item.stock !== undefined && item.stock !== null) return item.stock;
        if (item.flash_sale_stock !== undefined && item.flash_sale_stock !== null) return item.flash_sale_stock;
        var fsg = pickFlashSaleGroup(item);
        if (fsg && fsg.flash_sale_stock !== undefined && fsg.flash_sale_stock !== null) return fsg.flash_sale_stock;
        return pickSold(item);
    }

    function pickPromoId(item) {
        if (item.promotionid) return item.promotionid;
        if (item.promotion_id) return item.promotion_id;
        var fsg = pickFlashSaleGroup(item);
        if (fsg && fsg.promotionid) return fsg.promotionid;
        return 0;
    }

    // FUNGSI AMAN: Hanya mengecek ketersediaan modelids dari data Bulk API
    function pickModelIdsSafe(item) {
        if (item.modelids && Array.isArray(item.modelids) && item.modelids.length > 0) return item.modelids;
        if (item.model_ids && Array.isArray(item.model_ids) && item.model_ids.length > 0) return item.model_ids;
        var fsg = pickFlashSaleGroup(item);
        if (fsg && fsg.modelids && Array.isArray(fsg.modelids) && fsg.modelids.length > 0) return fsg.modelids;
        return [];
    }

    function mergeInto(a, b) {
        if (!b) return a;
        if (!a) return b;
        var out = Object.assign({}, a, b);
        if (a.item_basic || b.item_basic) out.item_basic = Object.assign({}, a.item_basic || {}, b.item_basic || {});
        if (a.flash_sale_group || b.flash_sale_group) out.flash_sale_group = Object.assign({}, a.flash_sale_group || {}, b.flash_sale_group || {});
        if (a.item || b.item) out.item = Object.assign({}, a.item || {}, b.item || {});
        return out;
    }

    function addItem(item) {
        if (!item) return;
        var ib = pickItemBasic(item);
        var iid = item.itemid || item.item_id || item.id || (ib && (ib.itemid || ib.item_id || ib.id)) || 0;
        var sid = item.shopid || item.shop_id || (ib && (ib.shopid || ib.shop_id)) || 0;
        if (!iid) return;

        var key = sid + '_' + iid;
        if (sid !== 0 && allItems['0_' + iid]) {
            allItems[key] = mergeInto(allItems['0_' + iid], item);
            delete allItems['0_' + iid];
        } else {
            if (!key) key = '0_' + iid;
            allItems[key] = mergeInto(allItems[key], item);
        }
        updateProgress();
    }

    function extractItems(data) {
        var out = [];
        var seen = {};

        function walk(obj, depth) {
            if (!obj || depth > 20) return;
            if (Array.isArray(obj)) {
                obj.forEach(function (x) { walk(x, depth + 1); });
                return;
            }
            if (typeof obj !== 'object') return;

            var in1 = obj.item && typeof obj.item === 'object' ? obj.item : null;
            var in2 = in1 && in1.item && typeof in1.item === 'object' ? in1.item : null;
            var in3 = in2 && in2.item && typeof in2.item === 'object' ? in2.item : null;

            var iid = obj.itemid || obj.item_id || obj.id || (in1 && (in1.itemid || in1.item_id || in1.id)) || (in2 && (in2.itemid || in2.item_id || in2.id)) || (in3 && (in3.itemid || in3.item_id || in3.id)) || 0;
            var sid = obj.shopid || obj.shop_id || (in1 && (in1.shopid || in1.shop_id)) || (in2 && (in2.shopid || in2.shop_id)) || (in3 && (in3.shopid || in3.shop_id)) || 0;

            if (iid && (sid !== undefined && sid !== null)) {
                var k = sid + '_' + iid;
                if (!seen[k]) {
                    seen[k] = true;
                    var payload = obj;
                    if (in3 && (in3.item_basic || in3.flash_sale_group)) payload = in3;
                    else if (in2 && (in2.item_basic || in2.flash_sale_group)) payload = in2;
                    else if (in1 && (in1.item_basic || in1.flash_sale_group)) payload = in1;
                    out.push(payload);
                }
            }

            if (depth >= 15) return;
            try {
                Object.keys(obj).forEach(function (k) {
                    if (k === 'bff_meta' || k === 'tracking_info' || k === '__proto__') return;
                    walk(obj[k], depth + 1);
                });
            } catch (e) { }
        }

        walk(data, 0);
        return out;
    }

    function addItemsFromData(data, label) {
        var arr = extractItems(data);
        var before = Object.keys(allItems).length;
        arr.forEach(function (it) { addItem(it); });
        var after = Object.keys(allItems).length;
        var diff = after - before;
        if (diff > 0) log(label + ' +' + diff + ' Produk', 'ok');
        return diff;
    }

    function log(msg, type) {
        type = type || 'info';
        var box = document.getElementById('_log_');
        if (!box) return;
        var t = new Date().toLocaleTimeString('id-ID', { hour12: false });
        var div = document.createElement('div');
        div.className = 'log-line log-' + type;
        div.textContent = '[' + t + '] ' + msg;
        box.insertBefore(div, box.firstChild);
        while (box.children.length > 30) box.lastChild.remove();
    }

    function updateProgress() {
        var fetched = Object.keys(allItems).length;
        var bar = document.getElementById('_bar_fill_');
        var stFetched = document.getElementById('_st_fetched_');
        var stTotal = document.getElementById('_st_total_');
        var stElapsed = document.getElementById('_st_elapsed_');
        var btnDL = document.getElementById('_btn_dl_');
        if (bar) bar.style.width = (fetched > 0 ? 100 : 0) + '%';
        if (stFetched) stFetched.textContent = fetched;
        if (stTotal) stTotal.textContent = fetched > 0 ? fetched : '?';
        if (btnDL) btnDL.textContent = '📥 UNDUH HASIL (' + fetched + ')';
        if (stElapsed && startTime) stElapsed.textContent = Math.round((Date.now() - startTime) / 1000) + 's';
    }

    function installHooks() {
        if (hooksInstalled) return;
        hooksInstalled = true;
        var _origFetch = window.fetch;
        window.fetch = function () {
            var args = arguments;
            var url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url ? String(args[0].url) : '');
            var p = _origFetch.apply(this, args);
            if (url.indexOf('/api/') === -1 || url.indexOf('tracking') > -1) return p;
            p.then(function (r) {
                if (!r || !r.clone) return;
                r.clone().json().then(function (d) { addItemsFromData(d, 'Fetch'); }).catch(function () { });
            }).catch(function () { });
            return p;
        };
        var _open = XMLHttpRequest.prototype.open;
        var _send = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (m, url) {
            this._xurl = url;
            return _open.apply(this, arguments);
        };
        XMLHttpRequest.prototype.send = function () {
            var x = this;
            x.addEventListener('load', function () {
                var url = x._xurl || '';
                if (url.indexOf('/api/') === -1) return;
                try { addItemsFromData(JSON.parse(x.responseText), 'XHR'); } catch (e) { }
            });
            return _send.apply(this, arguments);
        };
    }

    function parseSessions(data) {
        var d = data && data.data;
        if (d && d.sessions) return d.sessions;
        if (d && d.flash_sale_sessions) return d.flash_sale_sessions;
        if (d && d.session_list) return d.session_list;
        if (d && Array.isArray(d)) return d;
        if (data && data.sessions) return data.sessions;
        return [];
    }

    function extractPromoId(s) {
        if (!s || typeof s !== 'object') return null;
        var pid = s.promotionid || s.promotion_id || s.promotionId;
        if (!pid && s.promotion_info) pid = s.promotion_info.promotionid || s.promotion_info.promotion_id;
        if (!pid && s.flash_sale_session) pid = s.flash_sale_session.promotionid || s.flash_sale_session.promotion_id;
        return pid || null;
    }

    function fetchSessions() {
        var base = window.location.origin + '/api/v4/flash_sale/get_all_sessions';
        return apiFetch(base + '?category_personalization_type=1')
            .then(function (r) { return r.json(); })
            .then(function (d) { return parseSessions(d); })
            .catch(function () { return []; });
    }

    function fetchItemIds(promoId, offset, limit) {
        var qs = ['need_personalize=true', 'promotionid=' + promoId, 'sort_soldout=false', 'limit=' + limit, 'offset=' + offset].join('&');
        return apiFetch(window.location.origin + '/api/v4/flash_sale/get_all_itemids?' + qs)
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var data = d && d.data;
                var ids = [];
                if (data && data.itemid_list) ids = data.itemid_list;
                else if (data && Array.isArray(data.itemids)) ids = data.itemids;
                else if (data && data.items) ids = data.items.map(function (x) { return x.itemid || x; });
                var total = (data && (data.total || data.total_count)) || 0;
                var hasMore = total > 0 && ids.length < total ? true : ids.length >= limit;
                return { itemids: ids, total: total, hasMore: hasMore };
            }).catch(function (e) {
                return { itemids: [], total: 0, hasMore: false };
            });
    }

    function fetchBatchItems(promoId, itemids, catId) {
        if (!itemids || !itemids.length) return Promise.resolve(0);
        var cleaned = itemids.slice(0, 50).map(function (x) { return typeof x === 'string' ? parseInt(x, 10) : x; });
        var pId = typeof promoId === 'string' ? parseInt(promoId, 10) : promoId;
        var body = {
            promotionid: pId,
            categoryid: catId || 0,
            itemids: cleaned,
            limit: Math.min(50, cleaned.length),
            with_dp_items: true
        };
        return apiFetch(window.location.origin + '/api/v4/flash_sale/flash_sale_batch_get_items', {
            method: 'POST',
            body: JSON.stringify(body)
        }).then(function (r) { return r.json(); })
          .then(function (d) { return addItemsFromData(d, 'Batch API'); })
          .catch(function (e) { log('Gagal Batch: ' + e.message, 'err'); return 0; });
    }

    async function runPipeline() {
        var urlPromoId = getPromoIdFromURL();
        if (urlPromoId) {
            await harvestSession(urlPromoId, 'Sesi URL');
            return;
        }
        var sessions = await fetchSessions();
        if (!sessions.length) return;
        var firstPromo = extractPromoId(sessions[0]);
        if (firstPromo) await harvestSession(firstPromo, 'Sesi API');
    }

    async function harvestSession(promoId, label) {
        if (!promoId) return;
        log('=== Memulai ekstraksi ' + label + ' ===', 'info');
        
        var plainIds = [];
        var objItems = [];
        var off = 0, lim = 50, done = false;

        while (isRunning && !done) {
            var pack = await fetchItemIds(promoId, off, lim);
            var ids = pack.itemids || [];
            if (!ids.length) break;

            for (var k = 0; k < ids.length; k++) {
                if (typeof ids[k] === 'object') objItems.push(ids[k]);
                else plainIds.push(parseInt(ids[k], 10));
            }
            if (!pack.hasMore) { done = true; break; }
            off += lim;
            if (off > 6000) break;
        }

        if (objItems.length > 0) objItems.forEach(function (x) { addItem(x); });

        var missing = [];
        Object.keys(allItems).forEach(function (key) {
            var item = allItems[key];
            if (!item) return;
            if (pickName(item).length === 0 || pickPrice(item) === 0) {
                var raw = item.itemid || item.item_id || 0;
                if (raw) missing.push(raw);
            }
        });

        var allToFetch = Array.from(new Set(plainIds.concat(missing)));
        
        if (allToFetch.length > 0) {
            log('Mengunduh detail dari API untuk ' + allToFetch.length + ' produk...', 'info');
            for (var m = 0; m < allToFetch.length && isRunning; m += 50) {
                await fetchBatchItems(promoId, allToFetch.slice(m, m + 50), 0);
                if (m % 200 === 0 && m !== 0) log('Progres API: ' + m + '/' + allToFetch.length, 'info');
            }
        }
    }

    window.__huntAll = async function () {
        if (isRunning) return;
        isRunning = true;
        startTime = Date.now();
        allItems = {}; 

        document.getElementById('_btn_fetch_').style.display = 'none';
        document.getElementById('_btn_stop_').style.display = 'block';
        document.getElementById('_btn_dl_').style.display = 'none';

        log('Memulai v2.4.8 (Stable API)...', 'info');
        installHooks();

        await runPipeline();

        isRunning = false;
        finishHunt();
    };

    function finishHunt() {
        var validItems = Object.values(allItems).filter(function(item) {
            return pickName(item).trim() !== '';
        });
        
        document.getElementById('_btn_fetch_').style.display = 'block';
        document.getElementById('_btn_stop_').style.display = 'none';
        document.getElementById('_btn_dl_').style.display = 'block';
        document.getElementById('_btn_dl_').textContent = '📥 UNDUH HASIL (' + validItems.length + ')';
        
        log('=== SELESAI! Ditemukan ' + validItems.length + ' Produk Valid ===', 'ok');
        updateProgress();
    }

    window.__huntStop = function () {
        isRunning = false;
        log('Diberhentikan paksa.', 'err');
        finishHunt();
    };

    window.__huntDL = function () {
        var items = Object.values(allItems);
        
        var cleanItems = items.filter(function (item) {
            return pickName(item).trim() !== '';
        }).map(function (item) {
            var iid = item.itemid || item.item_id || item.id || 0;
            var sid = item.shopid || item.shop_id || 0;
            var fsg = pickFlashSaleGroup(item);
            var fsStock = item.flash_sale_stock !== undefined && item.flash_sale_stock !== null ? item.flash_sale_stock : (item.stock || (fsg ? (fsg.flash_sale_stock || 0) : 0));
            var promoId = item.promotionid || item.promotion_id || (fsg ? (fsg.promotionid || 0) : 0);
            
            // Pengambilan aman ID Varian tanpa memaksa mencari nama
            var safeModelIds = pickModelIdsSafe(item);

            return {
                itemid: iid,
                shopid: sid,
                name: pickName(item),
                image: normalizeShopeeImage(pickImageRaw(item)),
                price: pickPrice(item),
                finalPrice: pickPrice(item),
                price_before_discount: pickPriceBefore(item),
                discount: pickDiscount(item),
                sold: pickSold(item),
                url: 'https://shopee.co.id/product/' + sid + '/' + iid,
                flash_sale_stock: fsStock,
                flash_sale_promotionid: promoId,
                is_variant_specific: safeModelIds.length > 0, // Hanya indikator bahwa produk ini punya variasi Flash Sale
                flash_sale_modelids: safeModelIds
            };
        });

        if (cleanItems.length === 0) {
            alert('Semua data yang ditarik kosong/gagal. Coba refresh halaman Shopee.');
            return;
        }

        var blob = new Blob(
            [JSON.stringify({
                items: cleanItems,
                total: cleanItems.length,
                time: new Date().toISOString(),
                source: window.location.href,
                promotionId: getPromoIdFromURL() || 'unknown'
            }, null, 2)],
            { type: 'application/json' }
        );
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'flash_sale_' + sessionKey + '_' + cleanItems.length + '_items.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        log('Berhasil mengunduh ' + cleanItems.length + ' Produk Valid!', 'ok');
    };

    var UI = document.createElement('div');
    UI.id = '_flash_hunter_ui_';
    UI.innerHTML = [
        '<style>',
        '#_flash_hunter_ui_ * { box-sizing: border-box; }',
        '#_flash_hunter_ui_ { position: fixed; bottom: 20px; left: 20px; width: 440px; max-width: calc(100vw - 40px);',
        'background: linear-gradient(135deg, #0d0d1a 0%, #1a1a2e 50%, #16213e 100%); border-radius: 20px; padding: 20px;',
        'z-index: 999999; font-family: -apple-system, sans-serif; color: white;',
        'box-shadow: 0 20px 60px rgba(0,0,0,0.6); border: 1px solid rgba(102,126,234,0.3); }',
        '#_flash_hunter_ui_ .hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }',
        '#_flash_hunter_ui_ .hdr h3 { margin: 0; font-size: 16px; }',
        '#_flash_hunter_ui_ .badge { font-size: 10px; padding: 3px 8px; background: rgba(102,126,234,0.2); border: 1px solid rgba(102,126,234,0.4); border-radius: 20px; color: #a29bfe; }',
        '#_flash_hunter_ui_ .bar-bg { background: rgba(255,255,255,0.1); border-radius: 8px; height: 10px; overflow: hidden; margin-bottom: 10px; }',
        '#_flash_hunter_ui_ .bar-fill { height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); border-radius: 8px; width: 0%; transition: width 0.3s ease; }',
        '#_flash_hunter_ui_ .stats { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-bottom: 12px; }',
        '#_flash_hunter_ui_ .stat { background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; text-align: center; }',
        '#_flash_hunter_ui_ .stat b { font-size: 16px; display: block; color: #a29bfe; }',
        '#_flash_hunter_ui_ .stat small { font-size: 9px; opacity: 0.6; }',
        '#_flash_hunter_ui_ .btn { width: 100%; padding: 14px; border: none; border-radius: 12px; font-size: 15px; font-weight: bold; cursor: pointer; margin-top: 6px; }',
        '#_flash_hunter_ui_ .btn-grn { background: linear-gradient(135deg, #11998e, #38ef7d); color: white; }',
        '#_flash_hunter_ui_ .btn-red { background: linear-gradient(135deg, #e94560, #ff6b6b); color: white; }',
        '#_flash_hunter_ui_ .btn-pur { background: linear-gradient(135deg, #667eea, #764ba2); color: white; }',
        '#_flash_hunter_ui_ .log { max-height: 160px; overflow-y: auto; font-size: 10px; font-family: monospace; margin-top: 12px; padding: 8px; background: rgba(0,0,0,0.4); border-radius: 10px; }',
        '#_flash_hunter_ui_ .log-line { padding: 1px 0; word-break: break-all; }',
        '#_flash_hunter_ui_ .log-ok { color: #38ef7d; }',
        '#_flash_hunter_ui_ .log-err { color: #ff6b6b; }',
        '#_flash_hunter_ui_ .log-info { color: #f39c12; }',
        '#_hunter_close { position: absolute; top: 10px; right: 14px; width: auto !important; padding: 2px 8px !important; background: transparent !important; color: #888 !important; font-size: 18px !important; border: none !important; margin: 0 !important; box-shadow: none !important; cursor: pointer; }',
        '#_hunter_close:hover { color: #fff !important; }',
        '</style>',
        '<button id="_hunter_close" onclick="document.getElementById(\'_flash_hunter_ui_\').remove(); window.__flashHunterRunning=false;">×</button>',
        '<div class="hdr"><h3>⚡ Flash Sale Hunter PRO</h3><span class="badge" id="_ui_badge_">v2.4.8 Safe API</span></div>',
        '<div class="bar-bg"><div class="bar-fill" id="_bar_fill_"></div></div>',
        '<div class="stats">',
        '  <div class="stat"><b id="_st_fetched_">0</b><small>Terkumpul</small></div>',
        '  <div class="stat"><b id="_st_total_">?</b><small>Total</small></div>',
        '  <div class="stat"><b id="_st_elapsed_">0s</b><small>Waktu</small></div>',
        '</div>',
        '<button class="btn btn-pur" id="_btn_fetch_" onclick="window.__huntAll()">⚡ MULAI EKSTRAKSI</button>',
        '<button class="btn btn-red" id="_btn_stop_" style="display:none" onclick="window.__huntStop()">⛔ BERHENTI</button>',
        '<button class="btn btn-grn" id="_btn_dl_" style="display:none" onclick="window.__huntDL()">📥 UNDUH HASIL</button>',
        '<div class="log" id="_log_"></div>'
    ].join('');
    document.body.appendChild(UI);

    installHooks();
})();