/**
 * SHOPEE COOKIE CAPTURE BOOKMARKLET
 * 
 * Cách tạo Bookmarklet:
 * 1. Tạo bookmark mới trong Chrome (Ctrl+D hoặc click ⭐)
 * 2. Đặt tên: "🔄 Refresh Shopee Cookies"
 * 3. Trong phần URL, paste TOÀN BỘ nội dung sau (bao gồm "javascript:"):
 * 
 * Sau đó:
 * 1. Vào https://affiliate.shopee.co.id và đăng nhập
 * 2. Click bookmark "🔄 Refresh Shopee Cookies"
 * 3. Cookies sẽ được gửi về server tự động
 */

// =====================================================
// BOOKMARKLET CODE (Copy dòng dưới để làm bookmark URL)
// =====================================================

javascript: (function () {
    if (!location.host.includes('affiliate.shopee.co.id')) {
        alert('❌ Hãy mở trang affiliate.shopee.co.id trước!');
        return;
    }

    // Capture all cookies
    var cookies = {};
    document.cookie.split(';').forEach(function (c) {
        var parts = c.trim().split('=');
        if (parts.length >= 2) cookies[parts[0]] = parts.slice(1).join('=');
    });

    // Get CSRF token from cookie
    var csrfToken = cookies['csrftoken'] || '';

    // Build headers object
    var headers = {
        'Content-Type': 'application/json',
        'x-csrftoken': csrfToken,
        'Referer': 'https://affiliate.shopee.co.id/offer/custom_link',
        'Origin': 'https://affiliate.shopee.co.id',
        'User-Agent': navigator.userAgent
    };

    // Send to server
    var API_URL = 'https://vuvumiu.uk/shopee_api/save_cookies.php';

    fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            action: 'save_aff_config',
            cookies: cookies,
            headers: headers,
            timestamp: Date.now()
        })
    })
        .then(function (r) { return r.json(); })
        .then(function (data) {
            if (data.success) {
                alert('✅ Đã cập nhật Cookies thành công!\n\nGiờ bạn có thể chuyển link trên Admin Dashboard.');
            } else {
                alert('❌ Lỗi: ' + (data.error || 'Unknown'));
            }
        })
        .catch(function (e) {
            alert('❌ Lỗi kết nối: ' + e.message);
        });
})();


// =====================================================
// MINIFIED VERSION (Use this for the actual bookmark)
// =====================================================
// javascript:(function(){if(!location.host.includes('affiliate.shopee.co.id')){alert('❌ Hãy mở trang affiliate.shopee.co.id trước!');return;}var cookies={};document.cookie.split(';').forEach(function(c){var parts=c.trim().split('=');if(parts.length>=2)cookies[parts[0]]=parts.slice(1).join('=');});var csrfToken=cookies['csrftoken']||'';var headers={'Content-Type':'application/json','x-csrftoken':csrfToken,'Referer':'https://affiliate.shopee.co.id/offer/custom_link','Origin':'https://affiliate.shopee.co.id','User-Agent':navigator.userAgent};fetch('https://vuvumiu.uk/shopee_api/save_cookies.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save_aff_config',cookies:cookies,headers:headers,timestamp:Date.now()})}).then(function(r){return r.json();}).then(function(data){if(data.success){alert('✅ Đã cập nhật Cookies thành công!');}else{alert('❌ Lỗi: '+(data.error||'Unknown'));}}).catch(function(e){alert('❌ Lỗi kết nối: '+e.message);});})();
