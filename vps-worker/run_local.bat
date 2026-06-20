@echo off
chcp 65001 >nul
title SHOPEE WORKER - LOCAL

echo.
echo ========================================
echo    SHOPEE WORKER - CHAY TREN MAY LOCAL
echo ========================================
echo.

cd /d "%~dp0"

:: Kiem tra Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [LOI] Chua cai Node.js!
    echo Tai Node.js tai: https://nodejs.org/
    pause
    exit /b 1
)

:: Kiem tra dependencies
if not exist "node_modules" (
    echo Dang cai dependencies...
    npm install
)

:: Kiem tra Chrome
where chrome >nul 2>&1
if %errorlevel% neq 0 (
    echo [LOI] Chua cai Chrome!
    echo Tai Chrome tai: https://www.google.com/chrome/
    pause
    exit /b 1
)

echo.
echo === KHOI DONG WORKER ===
echo.
echo Neu chua dang nhap Shopee, Chrome se mo ra.
echo Ban hay dang nhap Shopee, sau do nhan ENTER.
echo.
echo De dung worker, nhan Ctrl+C
echo.

:: Chay worker
node worker_local.js

pause
