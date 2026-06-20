#!/bin/bash
# Script login - chạy với Xvfb

echo "=========================================="
echo "  Shopee Login Launcher"
echo "=========================================="

# Kiểm tra xvfb đã cài chưa
if ! command -v Xvfb &> /dev/null; then
    echo "📦 Đang cài Xvfb..."
    apt update && apt install -y xvfb
fi

echo "🔵 Đang khởi động Chrome ảo..."
echo "⚠️  CHỜ ĐỢI - Cửa sổ Chrome sẽ mở trên noVNC console!"
echo ""

# Chạy login với virtual display
xvfb-run -a node login_on_vps.js

echo ""
echo "✅ Login hoàn tất!"
