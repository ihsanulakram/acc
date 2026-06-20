@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ═══════════════════════════════════════════════════════
echo   UPLOAD FILE LEN VPS - SHOPEE WORKER
echo   (Dung OpenSSH)
echo ═══════════════════════════════════════════════════════
echo.

:: ===== CAU HINH =====
set VPS_HOST=103.232.121.96
set VPS_USER=root
set VPS_PATH=/root/shopee-worker
set LOCAL_DIR=%~dp0

:: ===== KIEN TRA CONG CU =====
echo [0] Kiem tra cong cu SCP...

:: Thu dung scp (OpenSSH)
scp -o BatchMode=yes -o ConnectTimeout=5 "%LOCAL_DIR%package.json" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/package.json" 2>nul
set SCP_OK=%errorlevel%

if %SCP_OK% neq 0 (
    echo.
    echo [CANH BAO] SCP khong hoat dong (can SSH key).
    echo.
    echo Vui long chon mot trong 2 cach:
    echo.
    echo   [A] Cai Putty (pscp/plink) - go 'A'
    echo   [B] Cai SSH key - go 'B'
    echo   [C] Upload thu cong bang WinSCP - go 'C'
    echo.
    set /p CHOICE="Chon A/B/C: "
    if /i "%CHOICE%"=="A" goto :install_putty
    if /i "%CHOICE%"=="B" goto :ssh_key
    if /i "%CHOICE%"=="C" goto :winscp
    exit /b 1
)

:: ===== DUNG SCP (OPENSSH) =====
:use_scp
echo.
echo [1/5] Tao thu muc tren VPS...
ssh %VPS_USER%@%VPS_HOST% "mkdir -p %VPS_PATH%" <nul
if errorlevel 1 (
    echo [LOI] Khong the ket noi VPS!
    pause
    exit /b 1
)

echo.
echo [2/5] Upload package.json...
scp "%LOCAL_DIR%package.json" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
echo.   OK!

echo.
echo [3/5] Upload worker.js...
scp "%LOCAL_DIR%worker.js" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"

echo.
echo [4/5] Upload login_on_vps.js...
scp "%LOCAL_DIR%login_on_vps.js" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"

echo.
echo [5/5] Upload setup_vps.sh...
scp "%LOCAL_DIR%setup_vps.sh" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"

:: session.json (neu co)
if exist "%LOCAL_DIR%session.json" (
    echo.
    echo [6/5] Upload session.json...
    scp "%LOCAL_DIR%session.json" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
) else (
    echo.
    echo [6/5] (Bo qua session.json - chua co)
)
goto :done

:: ===== CAU LENH THU CONG =====
:manual
echo.
echo ═══════════════════════════════════════════════════════
echo   LENH UPLOAD THU CONG
echo ═══════════════════════════════════════════════════════
echo.
echo Copy tung lenh vao PowerShell / CMD:
echo.
echo Len 1 - Tao thu muc:
echo   ssh %VPS_USER%@%VPS_HOST% "mkdir -p %VPS_PATH%"
echo.
echo Len 2 - Upload file:
echo   scp "%LOCAL_DIR%package.json" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
echo   scp "%LOCAL_DIR%worker.js" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
echo   scp "%LOCAL_DIR%login_on_vps.js" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
echo   scp "%LOCAL_DIR%setup_vps.sh" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
echo   scp "%LOCAL_DIR%session.json" "%VPS_USER%@%VPS_HOST%:%VPS_PATH%/"
echo.
pause
exit /b 0

:: ===== INSTALL PUTTY =====
:install_putty
echo.
echo Dang tai Putty...
powershell -Command "Invoke-WebRequest -Uri 'https://the.earth.li/~sgtatham/putty/latest/w64/pscp.exe' -OutFile 'C:\Windows\System32\pscp.exe'"
powershell -Command "Invoke-WebRequest -Uri 'https://the.earth.li/~sgtatham/putty/latest/w64/plink.exe' -OutFile 'C:\Windows\System32\plink.exe'"
echo.
echo Da cai pscp/plink. Thu lai script nay.
pause
exit /b 0

:: ===== SSH KEY =====
:ssh_key
echo.
echo [1] Tao SSH key...
if not exist "%USERPROFILE%\.ssh\id_rsa" (
    ssh-keygen -t rsa -b 4096 -N "" -f "%USERPROFILE%\.ssh\id_rsa" -q
)
echo.
echo [2] Copy SSH key len VPS (nhap mat khau VPS khi duoc hoi)...
type "%USERPROFILE%\.ssh\id_rsa.pub" | ssh %VPS_USER%@%VPS_HOST% "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
echo.
echo [3] Thu upload...
goto :use_scp

:: ===== WINSCP =====
:winscp
echo.
echo Ban can dung WinSCP de upload file.
echo.
echo 1. Tai WinSCP: https://winscp.net/eng/download.php
echo 2. Ket noi VPS: %VPS_USER%@%VPS_HOST%
echo 3. Upload cac file sau vao /root/shopee-worker/:
echo    - package.json
echo    - worker.js
echo    - login_on_vps.js
echo    - setup_vps.sh
echo    - session.json ^(neu co^)
echo.
echo Sau khi upload xong, lenh tren VPS:
echo   cd /root/shopee-worker
echo   chmod +x setup_vps.sh
echo   ./setup_vps.sh
echo.
pause
exit /b 0

:: ===== KET THUC =====
:done
echo.
echo ═══════════════════════════════════════════════════════
echo   UPLOAD THANH CONG!
echo ═══════════════════════════════════════════════════════
echo.
echo Tiep theo, tren VPS chay:
echo.
echo   cd /root/shopee-worker
echo   chmod +x setup_vps.sh
echo   ./setup_vps.sh
echo.
pause
