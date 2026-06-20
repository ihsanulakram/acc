@echo off
chcp 65001 >nul
echo === RESTART WORKER ===
cmd /c "echo Shopee@2026 & ssh -o StrictHostKeyChecking=no root@103.232.121.96 cd /root/shopee-worker ^&^& pm2 restart shopee-worker"
echo.
echo === CHECK LOGS ===
cmd /c "echo Shopee@2026 & ssh -o StrictHostKeyChecking=no root@103.232.121.96 pm2 logs --lines 30"
pause
