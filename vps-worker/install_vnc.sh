#!/bin/bash
# Script cài đặt Desktop + VNC cho VPS
# Cho phép mở browser và đăng nhập trực tiếp

echo "=========================================="
echo "   CÀI ĐẶT DESKTOP + VNC CHO VPS"
echo "=========================================="

# Cập nhật hệ thống
echo "📦 Đang cập nhật hệ thống..."
apt update -y

# Cài desktop nhẹ (XFCE)
echo "🖥️ Đang cài desktop XFCE (nhẹ)..."
apt install -y xfce4 xfce4-goodies

# Cài VNC server
echo "📡 Đang cài VNC server..."
apt install -y tightvncserver

# Cài Firefox
echo "🦊 Đang cài Firefox..."
apt install -y firefox-esr

# Cài fonts tiếng Việt
echo "🔤 Đang cài fonts..."
apt install -y fonts-dejavu fonts-liberation

# Tạo script khởi động VNC
echo "⚙️ Đang cấu hình VNC..."
mkdir -p ~/.vnc

cat > ~/.vnc/xstartup << 'EOF'
#!/bin/bash
xrdb $HOME/.Xresources
startxfce4 &
EOF

chmod +x ~/.vnc/xstartup

# Đặt password VNC (sẽ hỏi người dùng)
echo ""
echo "=========================================="
echo "   ĐẶT MẬT KHẨU VNC"
echo "=========================================="
echo "Nhập mật khẩu để truy cập VNC (nhớ mật khẩu này!):"
vncpasswd

# Khởi động VNC server
echo ""
echo "🚀 Đang khởi động VNC server..."
vncserver :1 -geometry 1280x800 -depth 24

# Hiển thị thông tin kết nối
IP=$(curl -s ifconfig.me)
echo ""
echo "=========================================="
echo "   ✅ CÀI ĐẶT HOÀN TẤT!"
echo "=========================================="
echo ""
echo "📌 Để truy cập desktop VPS:"
echo "   1. Tải VNC Viewer: https://www.realvnc.com/en/connect/download/viewer/"
echo "   2. Kết nối đến: $IP:5901"
echo "   3. Nhập mật khẩu VNC bạn vừa đặt"
echo ""
echo "📌 Sau khi vào desktop:"
echo "   1. Mở Firefox"
echo "   2. Vào affiliate.shopee.co.id và đăng nhập"
echo "   3. Mở terminal, chạy: cd /root/shopee-worker && node worker.js"
echo ""
echo "=========================================="
