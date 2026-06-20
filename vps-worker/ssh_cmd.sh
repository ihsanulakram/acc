ssh -o StrictHostKeyChecking=no -o PasswordAuthentication=yes root@103.232.121.96 "cd /root/shopee-worker; pm2 restart shopee-worker; pm2 logs --lines 30"
