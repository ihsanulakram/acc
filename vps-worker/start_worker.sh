#!/bin/bash
# Script khởi động worker với Xvfb (chế độ headful để tránh captcha)

echo "=========================================="
echo "  Shopee Worker Launcher (Headful Mode)"
echo "=========================================="

# Kiểm tra xvfb đã cài chưa
if ! command -v Xvfb &> /dev/null; then
    echo "📦 Đang cài Xvfb..."
    apt update && apt install -y xvfb
fi

# Kiểm tra node_modules
if [ ! -d "node_modules" ]; then
    echo "📦 Đang cài dependencies..."
    npm install
fi

# Tạo thư mục log
mkdir -p logs

# Dừng process cũ nếu có
echo "🛑 Dừng worker cũ..."
pm2 stop shopee-worker 2>/dev/null

# Xóa process cũ
pm2 delete shopee-worker 2>/dev/null

# Khởi động worker với xvfb (headful mode)
# --wait-for-env: đợi X server sẵn sàng
# -a: auto select display number
echo "🚀 Đang khởi động worker (HEADFUL mode - tránh captcha)..."

# Cách 1: Dùng xvfb-run (đơn giản)
xvfb-run -a node worker.js &> logs/worker.log &

# Lưu PID
echo $! > .worker.pid

# Đợi 3 giây
sleep 3

# Kiểm tra process
if kill -0 $(cat .worker.pid) 2>/dev/null; then
    echo ""
    echo "✅ Worker đang chạy!"
    echo "📋 Kiểm tra log: tail -f logs/worker.log"
    echo "📊 Trạng thái: ps aux | grep worker"
else
    echo "❌ Worker khởi động thất bại!"
    echo "📋 Xem log: cat logs/worker.log"
fi

echo ""
echo "💡 TIP: Nếu bị captcha, thử restart worker:"
echo "   pm2 restart shopee-worker"
echo "   hoặc chạy lại login_on_vps.js để tạo session mới"
