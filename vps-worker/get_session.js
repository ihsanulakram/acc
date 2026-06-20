const puppeteer = require('puppeteer');
const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(question) {
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            resolve(answer);
        });
    });
}

(async () => {
    try {
        console.log('\n========================================');
        console.log('   SHOPEE SESSION GENERATOR');
        console.log('========================================\n');

        console.log('🔵 Dang mo trinh duyet Chrome...');

        const browser = await puppeteer.launch({
            headless: false,
            defaultViewport: null,
            args: ['--start-maximized', '--no-sandbox', '--disable-setuid-sandbox']
        });

        const pages = await browser.pages();
        const page = pages.length > 0 ? pages[0] : await browser.newPage();

        console.log('🔵 Dang truy cap Shopee Affiliate...');
        console.log('   (Cho trang load xong...)\n');

        await page.goto('https://affiliate.shopee.co.id/', {
            waitUntil: 'domcontentloaded',
            timeout: 120000
        });

        console.log('========================================');
        console.log('👉 TRINH DUYET DA MO!');
        console.log('👉 Hay DANG NHAP vao tai khoan Shopee Affiliate.');
        console.log('👉 Neu can OTP thi nhap binh thuong.');
        console.log('========================================\n');

        await askQuestion('⏳ Sau khi DANG NHAP XONG, nhan ENTER o day de luu session...');

        console.log('\n⏳ Dang luu session...');

        // Wait a bit for any final requests
        await new Promise(r => setTimeout(r, 3000));

        const cookies = await page.cookies();

        const localStorageData = await page.evaluate(() => {
            let json = {};
            for (let i = 0; i < localStorage.length; i++) {
                try {
                    const key = localStorage.key(i);
                    json[key] = localStorage.getItem(key);
                } catch (e) { }
            }
            return json;
        });

        const sessionData = {
            cookies: cookies,
            localStorage: localStorageData,
            userAgent: await browser.userAgent(),
            savedAt: new Date().toISOString()
        };

        fs.writeFileSync('session.json', JSON.stringify(sessionData, null, 2));

        console.log('\n========================================');
        console.log('✅ DA LUU THANH CONG!');
        console.log(`   Tong: ${cookies.length} cookies`);
        console.log('========================================');
        console.log('\n👉 Bay gio ban hay:');
        console.log('   1. Quay lai thu muc shopee-hunter');
        console.log('   2. Chay lai file upload_to_vps.bat');
        console.log('   3. Tren VPS go: pm2 restart shopee-worker\n');

        await browser.close();
        rl.close();

    } catch (error) {
        console.error('\n❌ LOI:', error.message);
        rl.close();
    }
})();
