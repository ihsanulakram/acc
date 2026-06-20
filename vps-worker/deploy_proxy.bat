@echo off
chcp 65001 >nul
echo.
echo ╔══════════════════════════════════════════════════════╗
echo ║   DEPLOY WORKER + PROXY LÊN VPS                    ║
echo ╚══════════════════════════════════════════════════════╝
echo.
echo Cần thông tin:
echo   1. VPS IP (ví dụ: 123.45.67.89)
echo   2. SSH Port (mặc định: 22)
echo   3. Username (mặc định: root)
echo   4. Password hoặc Key file
echo.

set /p VPS_IP="VPS IP: "
set /p VPS_PORT="SSH Port [22]: "
set /p VPS_USER="Username [root]: "
set /p PROXY_HOST="Proxy Host (ví dụ: zproxy.lum Supercrack.com): "
set /p PROXY_PORT="Proxy Port [22225]: "
set /p PROXY_USER="Proxy Username: "
set /p PROXY_PASS="Proxy Password: "

if "%VPS_PORT%"=="" set VPS_PORT=22
if "%VPS_USER%"=="" set VPS_USER=root
if "%PROXY_PORT%"=="" set PROXY_PORT=22225

echo.
echo ═══════════════════════════════════════════════════════
echo Thong tin:
echo   VPS: %VPS_USER%@%VPS_IP%:%VPS_PORT%
echo   Proxy: %PROXY_HOST%:%PROXY_PORT%
echo ═══════════════════════════════════════════════════════
echo.

REM Cập nhật proxy config trong file
echo Dang cap nhat cau hinh proxy...

REM Tạo worker với proxy config (thay thế placeholder)
powershell -Command "(Get-Content 'worker_proxy.js') -replace 'host: ''zproxy.lum Supercrack.com''', 'host: ''%PROXY_HOST%''' -replace 'port: 22225', 'port: %PROXY_PORT%' -replace 'username: ''your_username''', 'username: ''%PROXY_USER%''' -replace 'password: ''your_password''', 'password: ''%PROXY_PASS%''' -replace 'enabled: false', 'enabled: true' | Set-Content 'worker_proxy.js'"

echo ✅ Da cap nhat cau hinh proxy
echo.
echo Tat ca file can upload:
echo   - worker_proxy.js  (worker co ho tro proxy)
echo   - proxy_setup.js   (script test proxy)
echo   - PROXY_GUIDE.md   (huong dan su dung)
echo.
echo =========================================================
echo LUU Y: Ban can tu upload cac file nay len VPS!
echo =========================================================
echo.
echo Cach upload thu cong:
echo   1. WinSCP: Upload cac file vao /root/shopee-worker/
echo   2. SCP: scp worker_proxy.js root@%VPS_IP%:/root/shopee-worker/
echo   3. Git: push len repo roi pull tren VPS
echo.
echo Sau khi upload, tren VPS chay:
echo   cd /root/shopee-worker
echo   npm install puppeteer-extra-plugin-proxy --save
echo   node proxy_setup.js check-ip
echo   node worker_proxy.js
echo.
pause
