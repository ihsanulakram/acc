@echo off
cd /d "c:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\vps-worker"
echo Shopee@2026 | plink -ssh -batch root@103.232.121.96 "cd /root/shopee-worker && pm2 restart shopee-worker"
echo === LOGS ===
echo Shopee@2026 | plink -ssh -batch root@103.232.121.96 "pm2 logs --lines 20"
pause
