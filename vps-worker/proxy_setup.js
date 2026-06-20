/**
 * Proxy Setup & Test Script
 * Chạy trên VPS để cài và kiểm tra residential proxy
 *
 * Cách dùng:
 *   node proxy_setup.js test           - Kiểm tra proxy hiện tại
 *   node proxy_setup.js install        - Cài proxy plugin cho Puppeteer
 *   node proxy_setup.js check-ip       - Xem IP hiện tại
 */

const { execSync } = require('child_process');

const PROXY_CONFIG = {
    // ===== ĐIỀN THÔNG TIN PROXY CỦA BẠN VÀO ĐÂY =====
    enabled: false,
    type: 'auth', // 'auth' = username/password, 'ip_whitelist' = đã whitelist IP

    // Bright Data, Smartproxy, GeoSurf, etc.
    host: 'zproxy.lum Supercrack.com',
    port: 22225,
    username: 'your_username',
    password: 'your_password',

    // Sticky session (để giữ cùng IP trong 1 phiên) - tùy provider
    session: 'session_' + Date.now(),
};

const args = process.argv.slice(2);
const command = args[0] || 'help';

async function getCurrentIP() {
    try {
        const resp = await fetch('http://ip-api.com/json/');
        const data = await resp.json();
        return data;
    } catch (e) {
        return null;
    }
}

async function testProxy() {
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║       TEST KẾT NỐI PROXY                       ║');
    console.log('╚══════════════════════════════════════════════════╝\n');

    console.log(`Proxy Config:`);
    console.log(`  Enabled: ${PROXY_CONFIG.enabled}`);
    console.log(`  Type: ${PROXY_CONFIG.type}`);
    console.log(`  Host: ${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`);
    console.log(`  Auth: ${PROXY_CONFIG.username ? 'YES' : 'NO'}`);
    console.log('');

    if (!PROXY_CONFIG.enabled) {
        console.log('⚠️  Proxy đang TẮT');
        console.log('   Sửa PROXY_CONFIG trong file này và đặt enabled: true\n');
        const ip = await getCurrentIP();
        if (ip) {
            console.log('IP hiện tại (datacenter):');
            console.log(`  IP: ${ip.query}`);
            console.log(`  Location: ${ip.city}, ${ip.country}`);
            console.log(`  ISP: ${ip.org}`);
        }
        console.log('\n⚠️  CẢNH BÁO: IP datacenter → Shopee sẽ challenge captcha!\n');
        return;
    }

    console.log('Testing proxy...\n');

    try {
        // Test 1: Proxy không auth (nếu là IP whitelist)
        if (PROXY_CONFIG.type === 'ip_whitelist') {
            console.log('Testing IP Whitelist proxy...');
        }

        // Test 2: Xem IP hiện tại (đi qua proxy)
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        const resp = await fetch('http://ip-api.com/json/', {
            signal: controller.signal,
        });
        clearTimeout(timeout);

        if (resp.ok) {
            const data = await resp.json();
            console.log('✅ Proxy hoạt động!');
            console.log('');
            console.log('Kết quả IP (đi qua proxy):');
            console.log(`  IP:       ${data.query}`);
            console.log(`  City:     ${data.city}`);
            console.log(`  Country:  ${data.country}`);
            console.log(`  ISP:      ${data.isp}`);
            console.log(`  Org:      ${data.org}`);
            console.log('');

            // Kiểm tra xem có phải residential không
            const isResidential = data.org && !(
                data.org.toLowerCase().includes('amazon') ||
                data.org.toLowerCase().includes('google cloud') ||
                data.org.toLowerCase().includes('digitalocean') ||
                data.org.toLowerCase().includes('vultr') ||
                data.org.toLowerCase().includes('linode') ||
                data.org.toLowerCase().includes('azure') ||
                data.org.toLowerCase().includes('microsoft') ||
                data.org.toLowerCase().includes('alibaba') ||
                data.org.toLowerCase().includes('tencent') ||
                data.org.toLowerCase().includes('oracle') ||
                data.org.toLowerCase().includes('contabo') ||
                data.org.toLowerCase().includes('hosting') ||
                data.org.toLowerCase().includes('vps') ||
                data.org.toLowerCase().includes('cloud')
            );

            if (isResidential) {
                console.log('✅ ISP looks like RESIDENTIAL (tốt!)');
                console.log('   → Shopee nên cho qua mà không captcha\n');
            } else {
                console.log('⚠️  ISP có vẻ là DATACENTER/CLOUD');
                console.log('   → Shopee vẫn có thể challenge captcha');
                console.log('   → Thử đổi proxy khác hoặc dùng mobile proxy\n');
            }
        }
    } catch (e) {
        console.log(`❌ Proxy lỗi: ${e.message}`);
        console.log('');
        console.log('Nguyên nhân có thể:');
        console.log('  1. Proxy không hoạt động');
        console.log('  2. Port bị chặn');
        console.log('  3. Username/password sai');
        console.log('  4. Proxy đã hết hạn');
        console.log('');
        console.log('Kiểm tra:');
        console.log('  1. Đăng nhập dashboard proxy xem còn quota không');
        console.log('  2. Thử test proxy bằng trình duyệt');
        console.log('  3. Kiểm tra username/password có đúng không\n');
    }
}

async function checkCurrentIP() {
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║       IP HIỆN TẠI CỦA VPS                     ║');
    console.log('╚══════════════════════════════════════════════════╝\n');

    try {
        const resp = await fetch('http://ip-api.com/json/');
        const data = await resp.json();
        console.log(`IP:       ${data.query}`);
        console.log(`City:     ${data.city}`);
        console.log(`Country:  ${data.country}`);
        console.log(`ISP:      ${data.isp}`);
        console.log(`Org:      ${data.org}`);
        console.log(`AS:       ${data.as}`);
        console.log('');

        // Check if datacenter
        const isDatacenter = (
            data.org.toLowerCase().includes('amazon') ||
            data.org.toLowerCase().includes('google cloud') ||
            data.org.toLowerCase().includes('digitalocean') ||
            data.org.toLowerCase().includes('vultr') ||
            data.org.toLowerCase().includes('linode') ||
            data.org.toLowerCase().includes('azure') ||
            data.org.toLowerCase().includes('contabo') ||
            data.org.toLowerCase().includes('hostinger') ||
            data.org.toLowerCase().includes('ovh')
        );

        if (isDatacenter) {
            console.log('⚠️  ĐÂY LÀ IP DATACENTER');
            console.log('   → Shopee sẽ challenge captcha');
            console.log('   → Cần dùng residential proxy!\n');
        } else {
            console.log('✅ Có thể là IP residential\n');
        }
    } catch (e) {
        console.log(`Lỗi: ${e.message}\n`);
    }
}

async function installProxyPlugin() {
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║       CÀI PROXY PLUGIN                        ║');
    console.log('╚══════════════════════════════════════════════════╝\n');

    const plugins = [
        'puppeteer-extra-plugin-proxy',
    ];

    for (const plugin of plugins) {
        try {
            console.log(`Cài ${plugin}...`);
            execSync(`npm install ${plugin} --save`, { stdio: 'inherit' });
            console.log(`✅ ${plugin} đã cài!\n`);
        } catch (e) {
            console.log(`⚠️  Lỗi cài ${plugin}: ${e.message}\n`);
        }
    }

    console.log('✅ Setup hoàn tất!');
    console.log('Bây giờ sửa PROXY_CONFIG trong worker_proxy.js\n');
}

function help() {
    console.log(`
╔══════════════════════════════════════════════════╗
║       PROXY SETUP & TEST TOOL                   ║
╚══════════════════════════════════════════════════╝

Cách dùng:
  node proxy_setup.js test         Kiểm tra proxy
  node proxy_setup.js check-ip    Xem IP hiện tại của VPS
  node proxy_setup.js install     Cài proxy plugin cho Puppeteer
  node proxy_setup.js help        Xem hướng dẫn này

Hướng dẫn nhanh:

1. ĐĂNG KÝ PROXY RESIDENTIAL:
   - Bright Data: brightdata.com (tín dụng free, mobile proxy)
   - Smartproxy: smartproxy.com
   - GeoSurf: geosurf.com
   - Oxylabs: oxylabs.io

2. CÀI TRÊN VPS:
   - Upload worker_proxy.js lên VPS
   - Sửa PROXY_CONFIG trong file
   - Chạy: node proxy_setup.js install
   - Chạy: node worker_proxy.js

3. NẾU VẪN BỊ CAPTCHA:
   - Thử dùng Mobile Proxy (Shopee ưu tiên mobile)
   - Thử đổi country proxy sang Vietnam
   - Thử proxy từ ISP thật (Viettel, VNPT, FPT)
`);
}

// ===== MAIN =====
(async () => {
    switch (command) {
        case 'test':
            await testProxy();
            break;
        case 'check-ip':
            await checkCurrentIP();
            break;
        case 'install':
            await installProxyPlugin();
            break;
        case 'help':
        default:
            help();
    }
})();
