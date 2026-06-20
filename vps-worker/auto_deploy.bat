@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ═══════════════════════════════════════════════════════
echo   AUTO DEPLOY - UPLOAD + SETUP SHOPEE WORKER
echo ═══════════════════════════════════════════════════════
echo.

set VPS_HOST=103.232.121.96
set VPS_USER=root
set VPS_PASS=Shopee@2026
set VPS_PATH=/root/shopee-worker
set LOCAL_DIR=%~dp0

:: ===== LAY PASSWORD TU DAY =====
:: SSH voi password bang expect-like approach
:: Su dung echo + pipe

echo [1/6] Kiem tra VPS...

echo %VPS_PASS% | ssh -o StrictHostKeyChecking=no -o ConnectTimeout=15 %VPS_USER%@%VPS_HOST% "echo 'VPS OK'" 2>nul
if errorlevel 1 (
    echo [LOI] Khong ket noi duoc VPS!
    echo Kiem tra: IP, password, ket noi mang.
    pause
    exit /b 1
)
echo.   VPS connected OK!

:: ===== TAO THU MUC =====
echo.
echo [2/6] Tao thu muc tren VPS...
echo %VPS_PASS% | ssh -o StrictHostKeyChecking=no %VPS_USER%@%VPS_HOST% "mkdir -p %VPS_PATH% && echo 'Dir OK'"
echo.   Directory created!

:: ===== UPLOAD FILES =====
echo.
echo [3/6] Upload package.json...
echo %VPS_PASS% | sftp -o StrictHostKeyChecking=no %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ <<EOF
put "%LOCAL_DIR%package.json" package.json
bye
EOF
if errorlevel 1 (
    echo [LOI] Upload that bai!
    pause
    exit /b 1
)
echo.   package.json uploaded!

echo.
echo [4/6] Upload worker.js...
echo %VPS_PASS% | sftp -o StrictHostKeyChecking=no %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ <<EOF
put "%LOCAL_DIR%worker.js" worker.js
bye
EOF
echo.   worker.js uploaded!

echo.
echo [5/6] Upload login_on_vps.js...
echo %VPS_PASS% | sftp -o StrictHostKeyChecking=no %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ <<EOF
put "%LOCAL_DIR%login_on_vps.js" login_on_vps.js
bye
EOF
echo.   login_on_vps.js uploaded!

:: ===== SETUP TREN VPS =====
echo.
echo [6/6] Setup tren VPS (npm install + pm2)...
echo %VPS_PASS% | ssh -o StrictHostKeyChecking=no %VPS_USER%@%VPS_HOST% "cd %VPS_PATH% && npm install --no-optional 2>&1 | tail -3 && npm install -g pm2 2>&1 | tail -3"
echo.
echo.   Setup done!

:: ===== KET QUA =====
echo.
echo ═══════════════════════════════════════════════════════
echo   DEPLOY XONG!
echo ═══════════════════════════════════════════════════════
echo.
echo File da upload vao: %VPS_PATH%
echo NPM dependencies da cai dat.
echo.
echo Tiep theo, tren terminal VPS (da SSH), chay:
echo.
echo   cd /root/shopee-worker
echo   pm2 start worker.js --name shopee-worker
echo   pm2 logs
echo.
echo ───────────────────────────────────────────────────────
pause
