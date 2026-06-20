#!/bin/bash
# Setup script - Chay tren VPS
# Huong dan: Copy tung lenh vao terminal SSH

VPS_IP="103.232.121.96"
PASS="Shopee@2026"
WORKER_DIR="/root/shopee-worker"
EXT_DIR="$WORKER_DIR/browser-extension"

echo "========================================"
echo "  SETUP BROWSER EXTENSION TREN VPS"
echo "========================================"
echo ""

# 1. Tao thu muc
echo "[1/6] Tao thu muc..."
mkdir -p "$EXT_DIR"
echo "   OK"

# 2. Cai Chrome (neu chua co)
echo ""
echo "[2/6] Kiem tra Chrome..."
if command -v google-chrome &> /dev/null; then
    echo "   Da co: $(google-chrome --version)"
elif command -v chromium-browser &> /dev/null; then
    echo "   Da co: $(chromium-browser --version)"
elif command -v chromium &> /dev/null; then
    echo "   Da co: $(chromium --version)"
else
    echo "   Chua co Chrome, dang cai..."
    apt-get update -qq
    apt-get install -y chromium chromium-driver 2>&1 | tail -3
    apt-get install -y chromium-browser 2>&1 | tail -3
    echo "   Cai xong!"
fi

# 3. Cai Xvfb (hien thi ao)
echo ""
echo "[3/6] Cai Xvfb (hien thi ao)..."
if ! command -v Xvfb &> /dev/null; then
    apt-get install -y xvfb 2>&1 | tail -2
fi
echo "   OK"

# 4. Cai expect (de tu dong nhap mat khau)
echo ""
echo "[4/6] Cai expect..."
apt-get install -y expect 2>&1 | tail -2

# 5. Khoi dong Chrome voi Xvfb
echo ""
echo "[5/6] Khoi dong Chrome voi Xvfb..."
export DISPLAY=:99
Xvfb :99 -screen 0 1920x1080x24 &
sleep 2
echo "   Xvfb started on :99"

# 6. Download extension tu file (neu da co)
echo ""
echo "[6/6] Huong dan load extension..."
echo ""
echo "   Ban can upload extension.len VPS:"
echo "   - Tren may thật: nen file thu muc browser-extension/src"
echo "   - Upload len /root/shopee-worker/ bang SFTP/WinSCP"
echo ""
echo "   Sau khi upload, giai nen:"
echo "     unzip -o /root/shopee-worker/browser-extension.zip -d /root/shopee-worker/browser-extension/"
echo ""
echo "   Load extension vao Chrome:"
echo "     google-chrome --no-sandbox \\"
echo "       --disable-dev-shm-usage \\"
echo "       --load-extension=/root/shopee-worker/browser-extension/src/ \\"
echo "       --new-window https://affiliate.shopee.co.id &"
echo ""

echo "========================================"
echo "  SETUP XONG!"
echo "========================================"
echo ""
echo "Lenh khoi dong Chrome:"
echo "  export DISPLAY=:99"
echo "  google-chrome --no-sandbox \\"
echo "    --disable-dev-shm-usage \\"
echo "    --load-extension=$EXT_DIR/src/ \\"
echo "    --new-window https://affiliate.shopee.co.id &"
echo ""
echo "Hoac mo VNC viewer de truy cap desktop:"
echo "  ssh -L 5901:localhost:5901 root@$VPS_IP"
echo "  (VNC port 5901)"
echo ""
