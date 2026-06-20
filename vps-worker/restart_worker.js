const { execSync } = require('child_process');
const { spawn } = require('child_process');

console.log('=== RESTART WORKER ===');

const ssh = spawn('ssh', [
  '-o', 'StrictHostKeyChecking=no',
  'root@103.232.121.96',
  'cd /root/shopee-worker && pm2 restart shopee-worker && sleep 3 && pm2 logs --lines 30'
], {
  stdio: ['pipe', 'pipe', 'pipe']
});

ssh.stdin.write('Shopee@2026\n');
ssh.stdin.end();

ssh.stdout.on('data', (data) => {
  console.log(data.toString());
});

ssh.stderr.on('data', (data) => {
  console.error(data.toString());
});

ssh.on('close', (code) => {
  console.log('Done with code', code);
});
