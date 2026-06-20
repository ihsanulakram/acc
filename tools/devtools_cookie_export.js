/**
 * COOKIE EXPORT SCRIPT - Chạy trong DevTools Console
 * 
 * Script này lấy TẤT CẢ cookies (bao gồm HttpOnly) từ DevTools
 * 
 * CÁCH SỬ DỤNG:
 * 1. Mở https://affiliate.shopee.co.id và đăng nhập
 * 2. Nhấn F12 → Tab "Application" → Cookies → affiliate.shopee.co.id
 * 3. Chuyển sang Tab "Console"
 * 4. Paste đoạn code này và nhấn Enter
 * 5. Copy kết quả JSON và paste vào Admin Dashboard > Cài Đặt Affiliate
 */

// Sử dụng Chrome DevTools Protocol để lấy tất cả cookies
// Copy kết quả và paste vào phần Cài Đặt Affiliate trong Admin Dashboard

(async function () {
    // Method 1: Nếu có quyền truy cập cookieStore API (Chrome)
    if (window.cookieStore) {
        try {
            const cookies = await cookieStore.getAll();
            const cookieObj = {};
            cookies.forEach(c => { cookieObj[c.name] = c.value; });

            const result = JSON.stringify(cookieObj, null, 2);
            console.log('=== COOKIES (cookieStore) ===');
            console.log(result);
            console.log('\n📋 COPY đoạn JSON ở trên và paste vào Admin Dashboard > Cài Đặt Affiliate > Affiliate Cookies');

            // Copy to clipboard
            try {
                await navigator.clipboard.writeText(result);
                console.log('✅ Đã tự động copy vào clipboard!');
            } catch (e) { }

            return;
        } catch (e) {
            console.log('cookieStore không khả dụng, thử method khác...');
        }
    }

    // Method 2: Fallback - chỉ lấy non-HttpOnly cookies
    console.log('⚠️ Không thể lấy HttpOnly cookies tự động.');
    console.log('');
    console.log('=== HƯỚNG DẪN LẤY COOKIES THỦ CÔNG ===');
    console.log('1. Nhấn F12 → Tab "Application"');
    console.log('2. Bên trái, mở rộng "Cookies" → Click "https://affiliate.shopee.co.id"');
    console.log('3. Bạn sẽ thấy bảng cookies với các cột: Name, Value, ...');
    console.log('4. Click chuột phải vào bất kỳ row nào → "Copy all"');
    console.log('');
    console.log('HOẶC copy từng cookie quan trọng:');
    console.log('- SPC_EC');
    console.log('- SPC_SC_TK');
    console.log('- SPC_SC_UD');
    console.log('- csrftoken');
    console.log('- SPC_CDS');
    console.log('- SPC_CDS_VER');
    console.log('- SPC_U');
    console.log('- SPC_F');
    console.log('- SPC_R_T_ID');
    console.log('- SPC_R_T_IV');
    console.log('- SPC_T_ID');
    console.log('- SPC_T_IV');
    console.log('');

    // Hiện cookies non-HttpOnly hiện có
    var currentCookies = {};
    document.cookie.split(';').forEach(function (c) {
        var parts = c.trim().split('=');
        if (parts.length >= 2 && parts[0]) {
            currentCookies[parts[0]] = parts.slice(1).join('=');
        }
    });

    console.log('=== COOKIES HIỆN CÓ (non-HttpOnly) ===');
    console.log(JSON.stringify(currentCookies, null, 2));
})();
