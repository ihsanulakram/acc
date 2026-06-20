#!/bin/bash
# ============================================
# SHOPEE AFFILIATE WORKER - VPS SETUP SCRIPT
# Chạy script này trên VPS Ubuntu
# ============================================

echo "╔════════════════════════════════════════╗"
echo "║  🚀 SHOPEE WORKER VPS SETUP            ║"
echo "╚════════════════════════════════════════╝"
echo ""

# 1. Cập nhật hệ thống
echo "📦 Đang cập nhật hệ thống..."
apt update && apt upgrade -y

# 2. Cài đặt Node.js 20
echo "📦 Đang cài đặt Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# 3. Cài đặt các dependencies cần thiết cho Puppeteer
echo "📦 Đang cài đặt dependencies cho Chrome..."
apt install -y \
    ca-certificates \
    fonts-liberation \
    libappindicator3-1 \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    wget \
    xdg-utils \
    libxss1 \
    libgconf-2-4

# 4. Cài đặt PM2 (để chạy worker 24/7)
echo "📦 Đang cài đặt PM2..."
npm install -g pm2

# 5. Tạo thư mục worker
echo "📁 Đang tạo thư mục worker..."
mkdir -p /root/shopee-worker
cd /root/shopee-worker

# 6. Hiển thị hướng dẫn tiếp theo
echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║  ✅ CÀI ĐẶT XONG!                                      ║"
echo "╠════════════════════════════════════════════════════════╣"
echo "║  Bước tiếp theo:                                       ║"
echo "║  1. Upload file package.json và worker.js lên VPS      ║"
echo "║  2. cd /root/shopee-worker                             ║"
echo "║  3. npm install                                        ║"
echo "║  4. node worker.js (để đăng nhập lần đầu)              ║"
echo "║  5. pm2 start worker.js --name shopee-worker           ║"
echo "║  6. pm2 save && pm2 startup                            ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Kiểm tra phiên bản
echo "📋 Phiên bản đã cài:"
echo "Node.js: $(node -v)"
echo "NPM: $(npm -v)"
echo "PM2: $(pm2 -v)"
