#!/bin/bash
echo "================================================"
echo "  SHOPEE WORKER v5 - VPS SETUP"
echo "================================================"
echo ""

echo "[1/6] Updating system..."
apt-get update -q

echo "[2/6] Installing Node.js 20..."
if ! command -v node >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi
node --version

echo "[3/6] Installing Chromium..."
if ! dpkg -l 2>/dev/null | grep -q chromium; then
    DEBIAN_FRONTEND=noninteractive apt-get install -y chromium chromium-browser xvfb
fi
CHROME=$(which chromium chromium-browser google-chrome 2>/dev/null | head -1)
if [ -n "$CHROME" ]; then
    echo "Chrome: $CHROME"
else
    echo "WARNING: Chromium not found after install!"
fi

echo "[4/6] Installing npm packages..."
cd /root/shopee-worker
npm install 2>&1 | tail -5

echo "[5/6] Installing PM2..."
npm install -g pm2

echo "[6/6] Setting up PM2..."
pm2 startup 2>/dev/null || true
pm2 save 2>/dev/null || true

echo ""
echo "================================================"
echo "  SETUP COMPLETE!"
echo "================================================"
echo ""
echo "Next steps:"
echo "  1. npm run login"
echo "  2. pm2 start worker.js --name shopee-worker"
echo ""
