@echo off
chcp 65001 >nul
(
echo cd /root/shopee-worker
echo pm2 restart shopee-worker
echo sleep 3
echo pm2 logs --lines 30
) | ssh -o StrictHostKeyChecking=no root@103.232.121.96
