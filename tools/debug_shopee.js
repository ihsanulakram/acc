/**
 * 🔍 SHOPEE DEBUG TOOL v1.0
 * ========================
 * Paste vào Console trên https://affiliate.shopee.co.id
 * để kiểm tra chính xác Shopee API trả về gì cho từng link
 * 
 * CÁCH DÙNG:
 * 1. Mở https://affiliate.shopee.co.id và đăng nhập
 * 2. F12 → Console
 * 3. Paste toàn bộ code này
 * 4. Nhấn Enter
 * 5. Đọc kết quả trong Console
 */

(async function() {
    'use strict';
    
    console.clear();
    console.log('%c🔍 SHOPEE DEBUG TOOL v1.0', 'font-size:20px;color:#6366f1;font-weight:bold');
    console.log('%c' + '='.repeat(60), 'color:#444');
    
    // === TEST LINKS ===
    // Bạn có thể thay đổi các link này để test
    const testLinks = [
        'https://shopee.co.id',
        'https://s.shopee.co.id/3LNAybLf55',
        'https://shopee.co.id/product-test-i.123456.789012',
        'https://vn.shp.ee/abc123',
    ];
    
    // === 1. CHECK CSRF TOKEN ===
    console.log('\n%c[1] KIỂM TRA CSRF TOKEN', 'color:#f59e0b;font-weight:bold;font-size:14px');
    const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1];
    if (csrf) {
        console.log('✅ CSRF Token:', csrf.slice(0, 20) + '...');
    } else {
        console.log('%c❌ KHÔNG CÓ CSRF TOKEN! Bạn chưa đăng nhập hoặc session hết hạn.', 'color:red;font-weight:bold');
        console.log('→ Hãy đăng nhập lại tại https://affiliate.shopee.co.id rồi chạy lại script này.');
        return;
    }
    
    // === 2. CHECK COOKIES ===
    console.log('\n%c[2] KIỂM TRA COOKIES', 'color:#f59e0b;font-weight:bold;font-size:14px');
    const cookies = document.cookie;
    const hasSPC_EC = cookies.includes('SPC_EC=');
    const hasSPC_F = cookies.includes('SPC_F=');
    console.log('SPC_EC (session):', hasSPC_EC ? '✅ Có' : '❌ THIẾU');
    console.log('SPC_F (fingerprint):', hasSPC_F ? '✅ Có' : '❌ THIẾU');
    console.log('Tổng cookies:', cookies.split(';').length, 'cái');
    
    // === 3. TEST API CALL ===
    console.log('\n%c[3] TEST GỌI SHOPEE API', 'color:#f59e0b;font-weight:bold;font-size:14px');
    
    const linkParams = testLinks.map(url => ({ originalLink: url, advancedLinkParams: {} }));
    
    console.log('Gửi', testLinks.length, 'links:', testLinks);
    
    try {
        const res = await fetch('/api/v3/gql?q=batchCustomLink', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'csrf-token': csrf,
                'X-Requested-With': 'XMLHttpRequest',
                'Origin': location.origin,
                'Referer': 'https://affiliate.shopee.co.id/offer/custom_link',
            },
            body: JSON.stringify({
                operationName: 'batchGetCustomLink',
                query: 'query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){shortLink longLink failCode}}',
                variables: { linkParams, sourceCaller: 'CUSTOM_LINK_CALLER' }
            }),
            credentials: 'include'
        });
        
        console.log('\n%c[4] RESPONSE DETAILS', 'color:#f59e0b;font-weight:bold;font-size:14px');
        console.log('HTTP Status:', res.status);
        console.log('Content-Type:', res.headers.get('content-type'));
        console.log('Redirected:', res.redirected);
        console.log('Final URL:', res.url);
        
        // Check if redirected to captcha
        if (res.url.includes('/verify/captcha')) {
            console.log('%c⚠️ BỊ REDIRECT VỀ CAPTCHA!', 'color:red;font-weight:bold;font-size:16px');
            return;
        }
        
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) {
            console.log('%c⚠️ Response KHÔNG phải JSON! Có thể bị block.', 'color:red;font-weight:bold');
            const text = await res.text();
            console.log('Body (first 500 chars):', text.slice(0, 500));
            return;
        }
        
        const data = await res.json();
        
        console.log('\n%c[5] KẾT QUẢ CHI TIẾT', 'color:#10b981;font-weight:bold;font-size:14px');
        console.log('Raw response:', JSON.stringify(data, null, 2));
        
        // Check for errors
        if (data.errors) {
            console.log('%c❌ GRAPHQL ERROR:', 'color:red;font-weight:bold');
            data.errors.forEach(e => console.log('  →', e.message));
            return;
        }
        
        const results = data?.data?.batchCustomLink || [];
        
        if (results.length === 0) {
            console.log('%c❌ API trả về mảng rỗng! Không có kết quả nào.', 'color:red;font-weight:bold');
            console.log('Có thể do:');
            console.log('  1. Session không có quyền affiliate');
            console.log('  2. Account chưa được duyệt');
            console.log('  3. API bị thay đổi');
            return;
        }
        
        console.log('\n%c[6] KẾT QUẢ TỪNG LINK', 'color:#6366f1;font-weight:bold;font-size:14px');
        console.log('%c' + '-'.repeat(80), 'color:#444');
        
        let successCount = 0;
        let failCount = 0;
        const failCodes = {};
        
        results.forEach((r, i) => {
            const link = testLinks[i] || '(unknown)';
            if (r.shortLink) {
                successCount++;
                console.log(`%c✅ ${link}`, 'color:#10b981');
                console.log(`   → shortLink: ${r.shortLink}`);
                console.log(`   → longLink: ${r.longLink || '(none)'}`);
            } else {
                failCount++;
                const code = r.failCode || 'UNKNOWN';
                failCodes[code] = (failCodes[code] || 0) + 1;
                console.log(`%c❌ ${link}`, 'color:#ef4444');
                console.log(`   → failCode: %c${code}`, 'color:#ef4444;font-weight:bold');
            }
        });
        
        console.log('\n%c' + '-'.repeat(80), 'color:#444');
        console.log(`%c📊 TỔNG KẾT: ${successCount} thành công, ${failCount} thất bại`, 
            failCount === 0 ? 'color:#10b981;font-weight:bold;font-size:14px' : 'color:#ef4444;font-weight:bold;font-size:14px');
        
        if (Object.keys(failCodes).length > 0) {
            console.log('\n%c[7] PHÂN TÍCH LỖI', 'color:#ef4444;font-weight:bold;font-size:14px');
            Object.entries(failCodes).forEach(([code, count]) => {
                console.log(`  failCode "${code}" × ${count} lần`);
                
                // Giải thích từng mã lỗi
                const explanations = {
                    'CONVERT_FAILED': '→ Link không thể chuyển: có thể là link shop, voucher, flash sale, hoặc link không hỗ trợ affiliate',
                    'INVALID_LINK': '→ Link không hợp lệ hoặc đã hết hạn',
                    'LINK_NOT_FOUND': '→ Sản phẩm không tồn tại hoặc đã bị xóa',
                    'RATE_LIMIT': '→ Gửi quá nhiều request, bị giới hạn tốc độ',
                    'UNAUTHORIZED': '→ Session hết hạn, cần đăng nhập lại',
                    'UNKNOWN': '→ Lỗi không xác định từ Shopee',
                };
                console.log(`  ${explanations[code] || '→ Mã lỗi chưa biết'}`);
            });
        }
        
        // === 7. TEST WORKER QUEUE CONNECTION ===
        console.log('\n%c[8] TEST KẾT NỐI WORKER QUEUE', 'color:#f59e0b;font-weight:bold;font-size:14px');
        try {
            const qRes = await fetch('https://vuvumiu.uk/shopee_api/worker_api.php?action=get_stats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            });
            const qData = await qRes.json();
            console.log('Queue Stats:', qData.stats);
            console.log(`  Pending: ${qData.stats?.pending || 0}`);
            console.log(`  Processing: ${qData.stats?.processing || 0}`);
            console.log(`  Completed: ${qData.stats?.completed || 0}`);
            console.log(`  Error: ${qData.stats?.error || 0}`);
        } catch (e) {
            console.log('❌ Không kết nối được với queue:', e.message);
        }
        
    } catch (e) {
        console.log('%c❌ LỖI KẾT NỐI:', 'color:red;font-weight:bold;font-size:14px');
        console.log('Message:', e.message);
        console.log('Online:', navigator.onLine);
        console.log('URL hiện tại:', location.href);
        
        if (!navigator.onLine) {
            console.log('→ Máy đang offline! Kiểm tra mạng.');
        } else if (e.message.includes('Failed to fetch')) {
            console.log('→ Không fetch được Shopee API. Có thể:');
            console.log('  1. Bạn KHÔNG đang ở trang affiliate.shopee.co.id');
            console.log('  2. Shopee server đang lỗi');
        }
    }
    
    console.log('\n%c' + '='.repeat(60), 'color:#444');
    console.log('%c🔍 Debug hoàn tất! Copy toàn bộ output trên và gửi để được hỗ trợ.', 'color:#6366f1;font-weight:bold');
})();
