@echo off
echo ========================================================
echo   KICK HOAT CHE DO DANG NHAP TU XA ( REMOTE LOGIN )
echo ========================================================
echo.
echo 1. Script nay se ket noi den VPS qua SSH Tunnel.
echo 2. Sau do se mo Chrome tren may cua ban de hien thi man hinh VPS.
echo 3. Hay nhap password cua VPS khi duoc hoi ( _!81-bZltk ).
echo.
echo DANG KET NOI...
echo (Dung tat cua so nay nhe!)
echo.

:: Mở Chrome trỏ đến localhost:9222 sau 5 giây (đợi tunnel kết nối)
timeout /t 5 >nul
start chrome http://localhost:9222

:: Kết nối SSH Tunnel: Forward port 9222 của VPS về port 9222 của máy mình
ssh -L 9222:127.0.0.1:9222 -N root@103.232.121.96

echo.
echo DA NGAT KET NOI.
pause
