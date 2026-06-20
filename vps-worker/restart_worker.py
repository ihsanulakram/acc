import subprocess
import sys

cmd = [
    'sshpass', '-p', 'Shopee@2026',
    'ssh', '-o', 'StrictHostKeyChecking=no',
    'root@103.232.121.96',
    'cd /root/shopee-worker && pm2 restart shopee-worker && pm2 logs --lines 30'
]

result = subprocess.run(cmd, capture_output=True, text=True)
print(result.stdout)
print(result.stderr)
