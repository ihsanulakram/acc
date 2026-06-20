@echo off
chcp 65001 >nul
echo Upload worker.js...

:: Upload using WinSCP
"C:\Program Files (x86)\WinSCP\WinSCP.com" /console /command ^
"open root:Shopee@2026@103.232.121.96" ^
"cd /root/shopee-worker" ^
"option confirm off" ^
"put worker.js worker.js" ^
"exit"

echo.
echo Upload xong! Restart worker...
"C:\Program Files (x86)\WinSCP\WinSCP.com" /console /command ^
"open root:Shopee@2026@103.232.121.96" ^
"call pm2 stop shopee-worker 2>/dev/null" ^
"call pm2 delete shopee-worker 2>/dev/null" ^
"call pm2 start /root/shopee-worker/worker.js --name shopee-worker" ^
"exit"

echo.
echo Xong!
pause
