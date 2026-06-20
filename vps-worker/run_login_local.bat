@echo off
cd /d "%~dp0"

echo ========================================================
echo DANG CAI DAT THU VIEN...
echo ========================================================
call npm install puppeteer --no-audit

echo.
echo ========================================================
echo DANG CHAY SCRIPT DANG NHAP...
echo (Neu thay loi mau do, hay chup anh lai)
echo ========================================================
node get_session.js

echo.
echo ========================================================
echo SCRIPT DA CHAY XONG HOAC GAP LOI.
echo - Neu thanh cong: File session.json da duoc tao.
echo - Neu that bai: Hay chup anh man hinh nay gui nguoi ho tro.
echo ========================================================
pause
