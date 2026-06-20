@echo off
chcp 65001 >nul
echo ============================================================
echo   DEPLOY WORKER TO VPS - v5.0
echo ============================================================
echo.

set VPS_HOST=103.232.121.96
set VPS_USER=root
set VPS_PASS=Shopee@2026
set LOCAL_DIR=%~dp0
set REMOTE_DIR=/root/shopee-worker

REM Check if OpenSSH is available
where ssh >nul 2>&1
if %errorlevel%==0 (
    set SSH=ssh -o StrictHostKeyChecking=no -o StrictHostKeyChecking=no
    set SCP=scp -o StrictHostKeyChecking=no
    echo [SSH] OpenSSH found - using SSH.
) else (
    echo.
    echo [WARN] OpenSSH not found.
    echo Please install OpenSSH or use WinSCP manually.
    echo.
    echo Alternative: Use WinSCP to manually upload files:
    echo   1. Connect to %VPS_HOST%
    echo   2. Upload: worker.js, login_on_vps.js, package.json
    echo   3. On VPS: cd /root/shopee-worker ^&^& npm install
    echo   4. On VPS: node login_on_vps.js
    echo.
    pause
    exit /b 1
)

echo.
echo [1/4] Upload files...
echo   Uploading worker.js, login_on_vps.js, package.json...

echo %VPS_PASS% | %SCP% -r "%LOCAL_DIR%package.json" "%VPS_USER%@%VPS_HOST%:%REMOTE_DIR%/package.json"
if errorlevel 1 (
    echo [ERR] package.json failed
    pause
    exit /b 1
)

echo %VPS_PASS% | %SCP% "%LOCAL_DIR%worker.js" "%VPS_USER%@%VPS_HOST%:%REMOTE_DIR%/worker.js"
if errorlevel 1 (
    echo [ERR] worker.js failed
    pause
    exit /b 1
)

echo %VPS_PASS% | %SCP% "%LOCAL_DIR%login_on_vps.js" "%VPS_USER%@%VPS_HOST%:%REMOTE_DIR%/login_on_vps.js"
if errorlevel 1 (
    echo [ERR] login_on_vps.js failed
    pause
    exit /b 1
)
echo   Files uploaded OK.

echo.
echo [2/4] Upload setup script...
echo %VPS_PASS% | %SCP% "%LOCAL_DIR%setup_vps.sh" "%VPS_USER%@%VPS_HOST%:%REMOTE_DIR%/setup_vps.sh"
echo   Setup script uploaded.

echo.
echo [3/4] Run setup on VPS...
echo.
echo %VPS_PASS% | ssh -o StrictHostKeyChecking=no -o BatchMode=yes %VPS_USER%@%VPS_HOST% "cd /root/shopee-worker && chmod +x setup_vps.sh && bash setup_vps.sh"
echo.
echo   Setup done.

echo.
echo [4/4] Check worker status...
echo.
echo %VPS_PASS% | ssh -o StrictHostKeyChecking=no %VPS_USER%@%VPS_HOST% "pm2 list; pm2 logs shopee-worker --lines 10 --nostream" 2>&1
echo.

echo ============================================================
echo   DEPLOY HOAN TAT!
echo ============================================================
echo.
echo Tiep theo - Dang nhap Shopee:
echo   1. Mo PowerShell moi
echo   2. ssh %VPS_USER%@%VPS_HOST%
echo   3. cd /root/shopee-worker
echo   4. node login_on_vps.js
echo   5. Dang nhap Shopee tren noVNC
echo   6. Ctrl+C khi thanh cong
echo   7. pm2 restart shopee-worker
echo.
echo Hoac xem PM2:
echo   ssh %VPS_USER%@%VPS_HOST% "pm2 logs shopee-worker"
echo.
pause
