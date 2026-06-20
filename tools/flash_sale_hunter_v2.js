// ==UserScript==
// @name         ⚡ Flash Sale Hunter PRO v2.4
// @namespace     https://shopee.co.id
// @version       2.4
// @description   Lay san pham tu SESSION DANG HIEN THI tren trang - khong lay tat ca khung gio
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

    // ============================================================
    //  STATE
    // ============================================================
    var allItems = {};
    var sessionKey = 'v24_' + Date.now();
    var isRunning = false;
    var startTime = null;
    var hooksInstalled = false;

    // ============================================================
    //  LAY PROMOTION ID TU URL — XAC DINH SESSION DANG HIEN THI
    // ============================================================
    function getPromoIdFromURL() {
        var url = window.location.href;
        // Shopee dung ?promotionId= hoac ?promotion_id= trong URL
        var m = url.match(/[?&]promotionId=([^&]+)/);
        if (m) return decodeURIComponent(m[1]);
        m = url.match(/[?&]promotion_id=([^&]+)/);
        if (m) return decodeURIComponent(m[1]);
        m = url.match(/[?&]promoId=([^&]+)/);
        if (m) return decodeURIComponent(m[1]);
        return null;
    }

    // ============================================================
    //  HELPERS
    // ============================================================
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
        return 'https://down-vn.img.susercontent.com/file/' + s.replace(/^\/+/, '');
    }

    // ============================================================
    //  ITEM BASIC PICKER
    // ============================================================
    function pickItemBasic(item) {
        if (!item) return null;
        if (item.item_basic) return item.item_basic;
        if (item.item && item.item.item_basic) return item.item.item_basic;
        if (item.item && item.item.item && item.item.item.item_basic) return item.item.item.item_basic;
        return null;
    }

    // ============================================================
    //  FLASH SALE GROUP PICKER — Shopee luu gia flash sale o day
    // ============================================================
    function pickFlashSaleGroup(item) {
        if (!item) return null;
        if (item.flash_sale_group) return item.flash_sale_group;
        if (item.item && item.item.flash_sale_group) return item.item.flash_sale_group;
        if (item.item && item.item.item && item.item.item.flash_sale_group) return item.item.item.flash_sale_group;
        var ib = pickItemBasic(item);
        if (ib && ib.flash_sale_group) return ib.flash_sale_group;
        return null;
    }

    // ============================================================
    //  KEY
    // ============================================================
    function itemKey(it) {
        var ib = pickItemBasic(it);
        var iid = it.itemid || it.item_id || it.id ||
            (ib && (ib.itemid || ib.item_id || ib.id)) || 0;
        var sid = it.shopid || it.shop_id ||
            (ib && (ib.shopid || ib.shop_id)) || 0;
        if (!iid) return null;
        return sid + '_' + iid;
    }

    function pickName(item) {
        var ib = pickItemBasic(item);
        return (ib && ib.name) || item.name || item.title ||
            (item.item && item.item.name) || '';
    }

    function pickImageRaw(item) {
        var ib = pickItemBasic(item);
        var im = (ib && (ib.image || (ib.images && ib.images[0]))) ||
            item.image || item.thumb_url || item.img || '';
        return im;
    }

    // ============================================================
    //  PRICE PICKER — UU TIEN flash_sale_group
    // ============================================================
    function pickPrice(item) {
        var fsg = pickFlashSaleGroup(item);
        if (fsg && fsg.price > 0) return fsg.price;
        if (item.flash_sale_price > 0) return item.flash_sale_price;
        var ib = pickItemBasic(item);
        if (ib && ib.price > 0) return ib.price;
        return item.price || 0;
    }

    function pickPriceBefore(item) {
        var fsg = pickFlashSaleGroup(item);
        if (fsg) {
            var v = fsg.price_before_discount || fsg.price_max_before_discount || 0;
            return typeof v === 'number' ? v : (parseInt(v, 10) || 0);
        }
        var ib = pickItemBasic(item);
        var v = (ib && ib.price_before_discount) ||
            item.price_before_discount || item.price_before ||
            item.original_price || 0;
        return typeof v === 'number' ? v : (parseInt(v, 10) || 0);
    }

    function pickDiscount(item) {
        var fsg = pickFlashSaleGroup(item);
        if (fsg) {
            if (fsg.raw_discount != null && fsg.raw_discount !== '') return String(fsg.raw_discount);
            if (fsg.show_discount != null && fsg.show_discount !== '') return String(fsg.show_discount);
        }
        var ib = pickItemBasic(item);
        if (item.raw_discount != null && item.raw_discount !== '') return String(item.raw_discount);
        if (ib && ib.raw_discount != null && ib.raw_discount !== '') return String(ib.raw_discount);
        if (item.discount != null && item.discount !== '') return String(item.discount);
        return '';
    }

    function pickSold(item) {
        var fsg = pickFlashSaleGroup(item);
        if (fsg) {
            var s = fsg.flash_sale_stock || fsg.sold || fsg.historical_sold || 0;
            return typeof s === 'number' ? s : 0;
        }
        var ib = pickItemBasic(item);
        return item.sold || item.historical_sold ||
            (ib && ib.historical_sold) || 0;
    }

    // ============================================================
    //  MERGE
    // ============================================================
    function mergeInto(a, b) {
        if (!b) return a;
        if (!a) return b;
        var out = Object.assign({}, a, b);
        if (a.item_basic || b.item_basic) {
            out.item_basic = Object.assign({}, a.item_basic || {}, b.item_basic || {});
        }
        if (a.flash_sale_group || b.flash_sale_group) {
            out.flash_sale_group = Object.assign({}, a.flash_sale_group || {}, b.flash_sale_group || {});
        }
        if (a.item || b.item) {
            out.item = Object.assign({}, a.item || {}, b.item || {});
        }
        return out;
    }

    function addItem(item) {
        if (!item) return;
        var key = itemKey(item);
        if (!key) {
            var raw = item.itemid || item.item_id || item.id || 0;
            if (raw) key = '0_' + raw;
        }
        if (!key) return;
        allItems[key] = mergeInto(allItems[key], item);
        updateProgress();
    }

    // ============================================================
    //  EXTRACTOR
    // ============================================================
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

            var iid = obj.itemid || obj.item_id || obj.id ||
                (in1 && (in1.itemid || in1.item_id || in1.id)) ||
                (in2 && (in2.itemid || in2.item_id || in2.id)) ||
                (in3 && (in3.itemid || in3.item_id || in3.id)) || 0;
            var sid = obj.shopid || obj.shop_id ||
                (in1 && (in1.shopid || in1.shop_id)) ||
                (in2 && (in2.shopid || in2.shop_id)) ||
                (in3 && (in3.shopid || in3.shop_id)) || 0;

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
        if (diff > 0) log(label + ' +' + diff + ' SP', 'ok');
        return diff;
    }

    // ============================================================
    //  LOGGING
    // ============================================================
    function log(msg, type) {
        type = type || 'info';
        var box = document.getElementById('_log_');
        if (!box) return;
        var t = new Date().toLocaleTimeString('vi-VN', { hour12: false });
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
        if (bar) {
            bar.style.width = (fetched > 0 ? 100 : 0) + '%';
        }
        if (stFetched) stFetched.textContent = fetched;
        if (stTotal) stTotal.textContent = fetched > 0 ? fetched : '?';
        if (btnDL) btnDL.textContent = '📥 TAI VE ' + fetched + ' SAN PHAM';
        if (stElapsed && startTime) stElapsed.textContent = Math.round((Date.now() - startTime) / 1000) + 's';
    }

    // ============================================================
    //  HOOKS
    // ============================================================
    function installHooks() {
        if (hooksInstalled) return;
        hooksInstalled = true;

        var _origFetch = window.fetch;
        window.fetch = function () {
            var args = arguments;
            var url = typeof args[0] === 'string' ? args[0] :
                (args[0] && args[0].url ? String(args[0].url) : '');
            var p = _origFetch.apply(this, args);
            if (url.indexOf('/api/') === -1) return p;
            if (url.indexOf('tracking') > -1) return p;

            p.then(function (r) {
                if (!r || !r.clone) return;
                r.clone().json().then(function (d) {
                    addItemsFromData(d, 'Fetch');
                })['catch'](function () { });
            })['catch'](function () { });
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
                try {
                    var d = JSON.parse(x.responseText);
                    addItemsFromData(d, 'XHR');
                } catch (e) { }
            });
            return _send.apply(this, arguments);
        };
    }

    // ============================================================
    //  PARSE EMBEDDED
    // ============================================================
    function parseEmbedded() {
        var n = 0;
        var el = document.getElementById('__NEXT_DATA__');
        if (el && el.textContent && el.textContent.trim().length > 100) {
            try {
                n += addItemsFromData(JSON.parse(el.textContent), '__NEXT_DATA__');
            } catch (e) {
                log('__NEXT_DATA__ fail: ' + e.message, 'err');
            }
        }
        document.querySelectorAll('script:not([src])').forEach(function (s) {
            var t = s.textContent || '';
            if (t.length < 1000 || t.length > 6000000) return;
            if (t.indexOf('itemid') === -1) return;
            try {
                n += addItemsFromData(JSON.parse(t), 'script');
            } catch (e) { }
        });
        if (n > 0) log('Embedded: +' + n, 'ok');
        return n;
    }

    // ============================================================
    //  DOM SCAN
    // ============================================================
    function scanDOM() {
        var count = 0;
        var selectors = [
            '[data-item-id]', '[data-itemid]', '[item-id]', '[data-sqe="item"]',
            '.shopee-search-item-result__item',
            '.flash-sale-item-card',
            '.product-card',
            '.shop-search-result-item',
            '[class*="product-item"]',
            '[class*="item-card"]',
            '[class*="flash-sale-item"]',
            '.stardust-col'
        ];
        selectors.forEach(function (sel) {
            try {
                document.querySelectorAll(sel).forEach(function (el) {
                    var html = el.outerHTML || '';
                    var id = el.getAttribute('data-item-id') ||
                        el.getAttribute('data-itemid') ||
                        el.getAttribute('item-id');
                    if (!id) {
                        var m = html.match(/"itemid"\s*:\s*(\d+)/) ||
                            html.match(/itemid["']?\s*[:=]\s*(\d+)/);
                        if (m) id = m[1];
                    }
                    var sm = html.match(/"shopid"\s*:\s*(\d+)/) ||
                        html.match(/shopid["']?\s*[:=]\s*(\d+)/);
                    var sid = sm ? sm[1] : '0';
                    if (id) {
                        var key = sid + '_' + id;
                        if (!allItems[key]) {
                            var name = '';
                            try { name = el.innerText || ''; } catch (e) { }
                            addItem({
                                itemid: parseInt(id, 10),
                                shopid: parseInt(sid, 10) || 0,
                                name: name.slice(0, 200)
                            });
                            count++;
                        }
                    }
                });
            } catch (e) { }
        });
        if (count > 0) log('DOM +' + count, 'ok');
        return count;
    }

    // ============================================================
    //  API: LAY PROMOTION ID TU SESSION (neu URL khong co)
    // ============================================================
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
        if (!pid && s.promotion_info)
            pid = s.promotion_info.promotionid || s.promotion_info.promotion_id;
        if (!pid && s.flash_sale_session)
            pid = s.flash_sale_session.promotionid || s.flash_sale_session.promotion_id;
        if (!pid && s.info)
            pid = s.info.promotionid || s.info.promotion_id;
        if (!pid && s.promo_info)
            pid = s.promo_info.promotionid || s.promo_info.promotion_id;
        return pid || null;
    }

    function getSessionTimeInfo(s) {
        var result = { start_time: 0, end_time: 0 };
        if (!s) return result;
        var st = s.start_time || s.start || s.begin_time || s.time_start ||
            (s.promotion_info && s.promotion_info.start_time) || 0;
        var et = s.end_time || s.end || s.finish_time || s.time_end ||
            (s.promotion_info && s.promotion_info.end_time) || 0;
        result.start_time = typeof st === 'number' ? st : (parseInt(st, 10) || 0);
        result.end_time = typeof et === 'number' ? et : (parseInt(et, 10) || 0);
        return result;
    }

    function fetchSessions() {
        var base = window.location.origin + '/api/v4/flash_sale/get_all_sessions';
        var qs = 'category_personalization_type=1&tracker_info_version=1';

        function tryGet() {
            return apiFetch(base + '?' + qs)
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    var sessions = parseSessions(d);
                    if (sessions.length) {
                        log('Sessions (GET): ' + sessions.length, 'ok');
                        return sessions;
                    }
                    return null;
                });
        }

        function tryPost() {
            return apiFetch(base, {
                method: 'POST',
                body: JSON.stringify({ category_personalization_type: 1, tracker_info_version: 1 })
            })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    var sessions = parseSessions(d);
                    if (sessions.length) {
                        log('Sessions (POST): ' + sessions.length, 'ok');
                        return sessions;
                    }
                    return [];
                })['catch'](function () { return []; });
        }

        return tryGet().then(function (s) {
            if (s && s.length) return s;
            return tryPost();
        })['catch'](function (e) {
            log('get_all_sessions fail: ' + (e.message || e), 'err');
            return [];
        });
    }

    // ============================================================
    //  API: ITEM IDS
    // ============================================================
    function fetchItemIds(promoId, offset, limit) {
        limit = limit || 50;
        offset = offset || 0;
        var qs = [
            'need_personalize=true',
            'promotionid=' + promoId,
            'sort_soldout=false',
            'limit=' + limit,
            'offset=' + offset
        ].join('&');
        return apiFetch(window.location.origin + '/api/v4/flash_sale/get_all_itemids?' + qs)
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var data = d && d.data;
                var ids = [];
                if (data && data.itemid_list) ids = data.itemid_list;
                else if (data && Array.isArray(data.itemids)) ids = data.itemids;
                else if (data && data.items) ids = data.items.map(function (x) { return x.itemid || x; });
                var total = (data && (data.total || data.total_count)) || 0;
                var hasMore = data && data.has_more === true ? true :
                    data && data.has_more === false ? false :
                        total > 0 && ids.length < total ? true :
                            ids.length >= limit;
                return { itemids: ids, total: total, hasMore: hasMore };
            })['catch'](function (e) {
                log('get_all_itemids fail: ' + (e.message || e), 'err');
                return { itemids: [], total: 0, hasMore: false };
            });
    }

    // ============================================================
    //  API: BATCH GET ITEMS
    // ============================================================
    function fetchBatchItems(promoId, itemids, catId) {
        if (!itemids || !itemids.length) return Promise.resolve(0);
        catId = catId || 0;
        var cleaned = itemids.slice(0, 50).map(function (x) {
            return typeof x === 'string' ? parseInt(x, 10) : x;
        });
        var body = {
            promotionid: promoId,
            categoryid: catId,
            itemids: cleaned,
            sort_soldout: false,
            limit: Math.min(50, cleaned.length),
            need_personalize: true,
            with_dp_items: true
        };
        return apiFetch(window.location.origin + '/api/v4/flash_sale/flash_sale_batch_get_items', {
            method: 'POST',
            body: JSON.stringify(body)
        })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                return addItemsFromData(d, 'batch');
            })['catch'](function (e) {
                log('batch fail: ' + (e.message || e), 'err');
                return 0;
            });
    }

    // ============================================================
    //  API: GET ITEM LIST
    // ============================================================
    function fetchItemList(promoId, offset, limit) {
        limit = limit || 20;
        offset = offset || 0;
        var body = {
            promotionid: promoId,
            offset: offset,
            limit: limit,
            sort_soldout: false,
            with_dp_items: true,
            need_personalize: true
        };
        return apiFetch(window.location.origin + '/api/v4/flash_sale/get_item_list', {
            method: 'POST',
            body: JSON.stringify(body)
        })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var data = d && d.data;
                var list = (data && data.items) || (data && data.item_brief_list) || [];
                addItemsFromData(d, 'item_list');
                return { count: list.length };
            })['catch'](function (e) {
                log('get_item_list fail: ' + (e.message || e), 'err');
                return { count: 0 };
            });
    }

    // ============================================================
    //  PIPELINE: Chi lay SESSION TU URL, khong lay tat ca
    // ============================================================
    async function runPipeline() {
        var urlPromoId = getPromoIdFromURL();
        log('Bat dau v2.4...', 'info');

        if (urlPromoId) {
            log('Phat hien session tu URL: promotionId=' + urlPromoId, 'ok');
            await harvestSession(urlPromoId, 'URL session');
            return;
        }

        log('Khong co promotionId trong URL. Thu tim tu API...', 'info');

        var sessions = await fetchSessions();

        if (!sessions.length) {
            log('Khong co session. Fallback...', 'info');
            await fetchItemList(0, 0, 50);
            return;
        }

        // Hien thi thong tin cac session
        sessions.forEach(function (s, idx) {
            var time = getSessionTimeInfo(s);
            var start = time.start_time ? new Date(time.start_time * 1000).toLocaleString('vi-VN') : '?';
            var end = time.end_time ? new Date(time.end_time * 1000).toLocaleString('vi-VN') : '?';
            var pid = extractPromoId(s);
            log('Session #' + (idx + 1) + ' (promoId=' + pid + '): ' + start + ' -> ' + end, 'info');
        });

        // Neu co nhieu session, hoi nguoi dung
        if (sessions.length > 1) {
            log('Tim thay ' + sessions.length + ' session!', 'info');
            log('Hay vao dung trang Flash Sale voi ?promotionId=xxx', 'info');
            log('Hoac cho chay de lay tat ca...', 'info');
            // Lay session hien tai nhat (co the chua bat dau hoac dang chay)
            var now = Math.floor(Date.now() / 1000);
            var currentSession = null;
            sessions.forEach(function (s) {
                var t = getSessionTimeInfo(s);
                if (t.start_time && t.end_time) {
                    if (now >= t.start_time && now <= t.end_time) {
                        currentSession = s;
                    }
                }
            });
            if (currentSession) {
                var pid = extractPromoId(currentSession);
                var t = getSessionTimeInfo(currentSession);
                var start = t.start_time ? new Date(t.start_time * 1000).toLocaleString('vi-VN') : '?';
                log('Dang trong session: ' + start, 'ok');
                await harvestSession(pid, 'active session');
                return;
            }
        }

        // Lay session dau tien
        var firstPromo = extractPromoId(sessions[0]);
        if (firstPromo) {
            await harvestSession(firstPromo, 'first session');
        }
    }

    // ============================================================
    //  HARVEST: Lay san pham cho mot session cu the
    // ============================================================
    async function harvestSession(promoId, label) {
        if (!promoId) return;

        var timeStr = '';
        // Thu lay thoi gian session
        var sessions = await fetchSessions();
        sessions.forEach(function (s) {
            var pid = extractPromoId(s);
            if (String(pid) === String(promoId)) {
                var t = getSessionTimeInfo(s);
                if (t.start_time) {
                    timeStr = ' (' + new Date(t.start_time * 1000).toLocaleString('vi-VN') + ')';
                }
            }
        });

        log('=== Lay san pham tu ' + label + timeStr + ' ===', 'info');
        log('promotionId: ' + promoId, 'info');

        // Buoc 1: Lay itemids
        var plainIds = [];
        var objItems = [];
        var off = 0;
        var lim = 50;
        var done = false;
        var totalCount = 0;

        while (isRunning && !done) {
            var pack = await fetchItemIds(promoId, off, lim);
            var ids = pack.itemids || [];
            if (!ids.length) break;

            for (var k = 0; k < ids.length; k++) {
                var id = ids[k];
                if (typeof id === 'object' && id !== null) {
                    objItems.push(id);
                } else {
                    plainIds.push(typeof id === 'string' ? parseInt(id, 10) : id);
                }
            }
            totalCount = pack.total || (totalCount || 0);

            if (!pack.hasMore) { done = true; break; }
            off += lim;
            if (off > 6000) break;
        }

        log('Tim thay ' + plainIds.length + ' itemids', 'ok');

        // Add object items
        if (objItems.length > 0) {
            objItems.forEach(function (x) { addItem(x); });
            log('Objects: +' + objItems.length, 'ok');
        }

        // Buoc 2: Batch API
        if (plainIds.length > 0) {
            log('Dang lay chi tiet ' + plainIds.length + ' san pham...', 'info');
            for (var b = 0; b < plainIds.length && isRunning; b += 50) {
                var chunk = plainIds.slice(b, b + 50);
                await fetchBatchItems(promoId, chunk, 0);
                if (b % 250 === 0 || b === 0) {
                    log('Progress: ' + Math.min(b + 50, plainIds.length) + '/' + plainIds.length, 'info');
                }
            }
        }

        // Buoc 3: get_item_list
        var off2 = 0;
        for (var p2 = 0; p2 < 80 && isRunning; p2++) {
            var r = await fetchItemList(promoId, off2, 20);
            if (!r.count) break;
            off2 += 20;
        }

        // Buoc 4: Safety net
        var missing = [];
        Object.keys(allItems).forEach(function (key) {
            var item = allItems[key];
            if (!item) return;
            var ib = pickItemBasic(item);
            var fsg = pickFlashSaleGroup(item);
            var nameOk = pickName(item).length > 0;
            var priceOk = pickPrice(item) > 0;
            if (!ib && !fsg && !nameOk && !priceOk) {
                var raw = item.itemid || item.item_id || 0;
                if (raw) missing.push(raw);
            }
        });

        if (missing.length > 0) {
            log('Safety net: ' + missing.length + ' SP thieu detail', 'info');
            for (var m = 0; m < missing.length && isRunning; m += 50) {
                await fetchBatchItems(promoId, missing.slice(m, m + 50), 0);
            }
        }

        var total = Object.keys(allItems).length;
        log('=== Xong ' + label + '! Tong: ' + total + ' SP ===', 'ok');
    }

    // ============================================================
    //  MAIN TRIGGER
    // ============================================================
    window.__huntAll = async function () {
        if (isRunning) return;
        isRunning = true;
        startTime = Date.now();
        allItems = {}; // Reset

        var btnFetch = document.getElementById('_btn_fetch_');
        var btnStop = document.getElementById('_btn_stop_');
        var btnDL = document.getElementById('_btn_dl_');
        if (btnFetch) btnFetch.style.display = 'none';
        if (btnStop) btnStop.style.display = 'block';
        if (btnDL) btnDL.style.display = 'none';

        log('Bat dau v2.4...', 'info');

        // Hien thi URL hien tai
        var url = window.location.href;
        if (url.indexOf('promotionId') > -1 || url.indexOf('promotion_id') > -1) {
            log('URL: ' + url, 'info');
        } else {
            log('Canh bao: khong co promotionId trong URL', 'info');
            log('Vui long vao trang Flash Sale cu the (co ?promotionId=...)', 'err');
        }

        installHooks();
        parseEmbedded();
        scanDOM();

        if (Object.keys(allItems).length > 0) {
            log('Tu trang: ' + Object.keys(allItems).length + ' SP', 'ok');
        }

        if (document.getElementById('_opt_api_') && document.getElementById('_opt_api_').checked) {
            await runPipeline();
        }

        parseEmbedded();
        scanDOM();

        var poll = setInterval(function () {
            if (!isRunning) { clearInterval(poll); return; }
            if (document.getElementById('_opt_dom_') && document.getElementById('_opt_dom_').checked) scanDOM();
            parseEmbedded();
            updateProgress();
        }, 2000);

        setTimeout(function () {
            clearInterval(poll);
            isRunning = false;
            finishHunt();
        }, 12000);
    };

    function finishHunt() {
        isRunning = false;
        var total = Object.keys(allItems).length;
        var withFsg = 0, withIb = 0, withName = 0, withPrice = 0;
        Object.keys(allItems).forEach(function (key) {
            var item = allItems[key];
            if (!item) return;
            if (pickFlashSaleGroup(item)) withFsg++;
            if (pickItemBasic(item)) withIb++;
            if (pickName(item).length > 0) withName++;
            if (pickPrice(item) > 0) withPrice++;
        });

        if (document.getElementById('_btn_fetch_')) document.getElementById('_btn_fetch_').style.display = 'block';
        if (document.getElementById('_btn_stop_')) document.getElementById('_btn_stop_').style.display = 'none';
        if (document.getElementById('_btn_dl_')) {
            document.getElementById('_btn_dl_').style.display = 'block';
            document.getElementById('_btn_dl_').textContent = '📥 TAI VE ' + total + ' SAN PHAM';
        }
        var elapsed = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;

        if (total === 0) {
            log('=== 0 SP! Kiem tra:', 'err');
            log('1. Co dang nhap Shopee khong?', 'err');
            log('2. Trang Flash Sale co san pham khong?', 'err');
            log('3. Co the URL khong co promotionId', 'err');
        } else {
            log('=== XONG! ' + total + ' SP / ' + elapsed + 's ===', 'ok');
            log('Chi tiet: fsg=' + withFsg + ' ib=' + withIb + ' name=' + withName + ' price=' + withPrice, 'info');
        }
        updateProgress();
    }

    window.__huntStop = function () {
        isRunning = false;
        log('Da dung. ' + Object.keys(allItems).length + ' SP.', 'info');
        if (document.getElementById('_btn_fetch_')) document.getElementById('_btn_fetch_').style.display = 'block';
        if (document.getElementById('_btn_stop_')) document.getElementById('_btn_stop_').style.display = 'none';
    };

    // ============================================================
    //  DOWNLOAD — dung format backend
    // ============================================================
    window.__huntDL = function () {
        var items = Object.values(allItems);
        if (items.length === 0) {
            alert('Chua co san pham!\n\n1) Mo trang Flash Sale cu the (co ?promotionId=xxx)\n2) F5\n3) Bam LAY TOAN BO NGAY');
            return;
        }

        var cleanItems = items.map(function (item) {
            var iid = item.itemid || item.item_id || item.id || 0;
            var sid = item.shopid || item.shop_id || 0;
            var name = pickName(item) || ('San pham ' + iid);
            var image = normalizeShopeeImage(pickImageRaw(item));
            var price = pickPrice(item) || 0;
            var priceBefore = pickPriceBefore(item) || 0;
            var discount = pickDiscount(item) || '';
            var sold = pickSold(item) || 0;
            var fsg = pickFlashSaleGroup(item);

            return {
                itemid: iid,
                shopid: sid,
                name: name,
                image: image,
                price: price,
                finalPrice: price,
                price_before_discount: priceBefore,
                discount: discount,
                sold: sold,
                url: 'https://shopee.co.id/product/' + sid + '/' + iid,
                flash_sale_stock: fsg ? (fsg.flash_sale_stock || 0) : 0,
                flash_sale_promotionid: fsg ? (fsg.promotionid || 0) : 0
            };
        });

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
        log('Da tai ' + cleanItems.length + ' SP!', 'ok');
    };

    // ============================================================
    //  UI
    // ============================================================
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
        '#_flash_hunter_ui_ .badge-warn { background: rgba(243,156,18,0.2); border-color: rgba(243,156,18,0.4); color: #f39c12; }',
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
        '#_hunter_opts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }',
        '#_hunter_opts label { font-size: 10px; color: #888; display: flex; align-items: center; gap: 3px; cursor: pointer; }',
        '#_hunter_opts input { cursor: pointer; }',
        '#_hunter_close { position: absolute; top: 10px; right: 14px; width: auto !important; padding: 2px 8px !important; background: transparent !important; color: #888 !important; font-size: 18px !important; border: none !important; margin: 0 !important; box-shadow: none !important; cursor: pointer; }',
        '#_hunter_close:hover { color: #fff !important; }',
        '</style>',
        '<button id="_hunter_close" onclick="document.getElementById(\'_flash_hunter_ui_\').remove(); window.__flashHunterRunning=false;">×</button>',
        '<div class="hdr"><h3>⚡ Flash Sale Hunter PRO</h3><span class="badge" id="_ui_badge_">v2.4 SESSION</span></div>',
        '<div class="bar-bg"><div class="bar-fill" id="_bar_fill_"></div></div>',
        '<div class="stats">',
        '  <div class="stat"><b id="_st_fetched_">0</b><small>Da lay</small></div>',
        '  <div class="stat"><b id="_st_total_">?</b><small>Tong</small></div>',
        '  <div class="stat"><b id="_st_elapsed_">0s</b><small>Thoi gian</small></div>',
        '</div>',
        '<button class="btn btn-pur" id="_btn_fetch_" onclick="window.__huntAll()">⚡ LAY SAN PHAM SESSION NAY</button>',
        '<button class="btn btn-red" id="_btn_stop_" style="display:none" onclick="window.__huntStop()">⛔ DUNG LAI</button>',
        '<button class="btn btn-grn" id="_btn_dl_" style="display:none" onclick="window.__huntDL()">📥 TAI VE 0 SAN PHAM</button>',
        '<div id="_hunter_opts">',
        '  <label><input type="checkbox" id="_opt_api_" checked> API session</label>',
        '  <label><input type="checkbox" id="_opt_embed_" checked> __NEXT_DATA__</label>',
        '  <label><input type="checkbox" id="_opt_dom_" checked> DOM</label>',
        '</div>',
        '<div class="log" id="_log_"></div>'
    ].join('');
    document.body.appendChild(UI);

    // ============================================================
    //  INIT
    // ============================================================
    installHooks();
    setTimeout(function () {
        parseEmbedded();
        scanDOM();

        var urlPromoId = getPromoIdFromURL();
        var n = Object.keys(allItems).length;

        if (urlPromoId) {
            document.getElementById('_ui_badge_').textContent = 'v2.4 SESSION';
            if (n > 0) {
                log('San sang: ' + n + ' SP (tu session ' + urlPromoId + ')', 'ok');
            } else {
                log('Session: ' + urlPromoId + ' - Bam LAY de bat dau!', 'info');
            }
        } else {
            var badge = document.getElementById('_ui_badge_');
            if (badge) {
                badge.textContent = 'v2.4 CHUA XAC DINH';
                badge.className = 'badge badge-warn';
            }
            log('Canh bao: Khong co promotionId trong URL!', 'err');
            log('Vui long vao trang Flash Sale cu the:', 'err');
            log('VD: shopee.co.id/flash-sale?promotionId=xxx', 'err');
            if (n > 0) log('Tu trang: ' + n + ' SP', 'ok');
        }
    }, 500);
})();
