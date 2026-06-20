@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ═══════════════════════════════════════════════════════
echo   UPLOAD EXTENSION LEN VPS
echo ═══════════════════════════════════════════════════════
echo.

set VPS_HOST=103.232.121.96
set VPS_USER=root
set VPS_PASS=Shopee@2026
set VPS_PATH=/root/shopee-worker/browser-extension
set LOCAL_DIR=%~dp0

:: ===== TAO ZIP =====
echo [1/3] Dong goi extension...
powershell -Command "Compress-Archive -Path '%~dp0src\*' -DestinationPath '%~dp0dist\vuvumiu-affiliate.zip' -Force"
echo   Done!

:: ===== SCP UPLOAD =====
echo.
echo [2/3] Upload len VPS...

:: Thu dung scp
scp -o BatchMode=yes -o ConnectTimeout=5 "%~dp0dist\vuvumiu-affiliate.zip" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%.zip" 2>nul
set SCP_OK=%errorlevel%

if %SCP_OK% neq 0 (
    echo.
    echo [CANH BAO] SCP can SSH key.
    echo Dang cai SSH key tu dong...

    :: Tao key neu chua co
    if not exist "%USERPROFILE%\.ssh\id_rsa" (
        echo   Tao SSH key moi...
        ssh-keygen -t rsa -b 4096 -N "" -f "%USERPROFILE%\.ssh\id_rsa" -q 2>nul
    )

    :: Copy key len VPS (nhap mat khau)
    echo.
    echo   Copy SSH key (nhap mat khau: Shopee@2026)
    type "%USERPROFILE%\.ssh\id_rsa.pub" | ssh -o StrictHostKeyChecking=no "%VPS_USER%@%VPS_HOST%" "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys 2>/dev/null"

    :: Thu upload
    scp -o StrictHostKeyChecking=no "%~dp0dist\vuvumiu-affiliate.zip" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%.zip"
    set SCP_OK=%errorlevel%

    if %SCP_OK% neq 0 (
        echo.
        echo [LOI] Van khong upload duoc.
        echo Vui long upload thu cong bang WinSCP.
        echo.
        echo Upload thu cong bang WinSCP:
        echo   - File: %~dp0dist\vuvumiu-affiliate.zip
        echo   - Den: /root/shopee-worker/browser-extension.zip
        echo.
        pause
        exit /b 1
    )
)

echo   OK!

:: ===== EXTRACT TREN VPS =====
echo.
echo [3/3] Giai nen tren VPS...
ssh -o StrictHostKeyChecking=no "%VPS_USER%@%VPS_HOST%" "mkdir -p %VPS_PATH% && unzip -o %VPS_PATH%.zip -d %VPS_PATH% && rm %VPS_PATH%.zip && ls -la %VPS_PATH%"

echo.
echo ═══════════════════════════════════════════════════════
echo   UPLOAD THANH CONG!
echo ═══════════════════════════════════════════════════════
echo.
echo Extension da o tren VPS tai:
echo   /root/shopee-worker/browser-extension/
echo.
pause
