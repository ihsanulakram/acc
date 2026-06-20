# Fix encoding issues using byte-level replacement
import codecs

file_path = r"C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\src\ShopeeVoucherTool.jsx"

# Read as bytes
with open(file_path, 'rb') as f:
    content = f.read()

# Decode as UTF-8
text = content.decode('utf-8', errors='replace')

# Define replacements (using escaped strings to avoid Python encoding issues)
replacements = [
    # Vietnamese characters - common patterns
    (b'L\xc3\xa1\xc2\xbb\x97i', 'Lỗi'.encode('utf-8')),
    (b'k\xc3\xa1\xc2\xba\xbft', 'kết'.encode('utf-8')),
    (b'n\xc3\xa1\xc2\xbb\x91i', 'nối'.encode('utf-8')),
    (b'\xc3\x84\xc3\x83\xc2\xa3', 'Đã'.encode('utf-8')),
    (b'l\xc6\x92\xc2\xb0u', 'lưu'.encode('utf-8')),
    (b'm\xc3\xa1\xc2\xbb\x9bi', 'mới'.encode('utf-8')),
    (b'c\xc3\xa1\xc2\xba\xadp', 'cập'.encode('utf-8')),
    (b'nh\xc3\xa1\xc2\xba\xadt', 'nhật'.encode('utf-8')),
    (b'Hi\xc3\xa1\xc2\xbb\x83n', 'Hiển'.encode('utf-8')),
    (b'th\xc3\xad\xc2\xbb\x8b', 'thị'.encode('utf-8')),
    (b'\xc4\x90ang', 'Đang'.encode('utf-8')),
    (b'\xc3\x84\xe2\x80\x99ang', 'đang'.encode('utf-8')),
    (b'ch\xc3\xa1\xc2\xbb\x8fn', 'chọn'.encode('utf-8')),
    (b'T\xc3\xa1\xc2\xbb\x95ng', 'Tổng'.encode('utf-8')),
    (b'Gi\xc3\xa1\xc2\xba\xa3m', 'Giảm'.encode('utf-8')),
    (b'\xc3\x84\xc3\xa1\xc2\xbb\x91n', 'Đơn'.encode('utf-8')),
    (b'Lo\xc3\xa1\xc2\xba\xa1i', 'Loại'.encode('utf-8')),
    (b'X\xc3\x83\xc2\xb3a', 'Xóa'.encode('utf-8')),
    (b'S\xc3\xa1\xc2\xbb\xada', 'Sửa'.encode('utf-8')),
    (b'th\xc3\x83\xc2\xaam', 'thêm'.encode('utf-8')),
    (b'Ch\xc6\x92\xc2\xb0a', 'Chưa'.encode('utf-8')),
    (b'c\xc3\x83\xc2\xb3', 'có'.encode('utf-8')),
    (b'n\xc3\x83 o', 'nào'.encode('utf-8')),
    (b'V\xc3\x83 o', 'Vào'.encode('utf-8')),
    (b'\xc3\x84\xc3\xa1\xc2\xbb\x83', 'để'.encode('utf-8')),
    (b'Qu\xc3\xa1\xc2\xba\xa3n', 'Quản'.encode('utf-8')),
    (b'l\xc3\xbd\xc2\xbd', 'lý'.encode('utf-8')),
    (b'\xc3\x83p', 'Áp'.encode('utf-8')),
    (b'D\xc3\xa1\xc2\xbb\xa5ng', 'Dụng'.encode('utf-8')),
    (b'S\xc3\xa1\xc2\xba\xa3n', 'Sản'.encode('utf-8')),
    (b's\xc3\xa1\xc2\xba\xa3n', 'sản'.encode('utf-8')),
    (b'Ph\xc3\xa1\xc2\xba\xa9m', 'Phẩm'.encode('utf-8')),
    (b'ph\xc3\xa1\xc2\xba\xa9m', 'phẩm'.encode('utf-8')),
    (b'Nh\xc3\xa1\xc2\xba\xadp', 'Nhập'.encode('utf-8')),
    (b'h\xc3\xa1\xc2\xbb\x87', 'hệ'.encode('utf-8')),
    (b's\xc3\xa1\xc2\xba\xbd', 'sẽ'.encode('utf-8')),
    (b'c\xc3\x83\xc2\xa1c', 'các'.encode('utf-8')),
    (b'th\xc3\xa1\xc2\xbb\x83', 'thể'.encode('utf-8')),
    (b'th\xc3\xa1\xc2\xbb\x91ng', 'thống'.encode('utf-8')),
    (b'd\xc3\x83\xc2\xb9ng', 'dùng'.encode('utf-8')),
    (b'Th\xc3\x83\xc2\xb4ng', 'Thông'.encode('utf-8')),
    (b'B\xc6\x92\xc2\xb0\xc3\xa1\xc2\xbb\x9bc', 'Bước'.encode('utf-8')),
    (b'Ch\xc3\xa1\xc2\xba\xa1y', 'Chạy'.encode('utf-8')),
    (b'Qu\xc3\x83\xc2\xa9t', 'Quét'.encode('utf-8')),
    (b'M\xc3\xa1\xc2\xbb\x9f', 'Mở'.encode('utf-8')),
    (b'Ho\xc3\xa1\xc2\xba\xb7c', 'Hoặc'.encode('utf-8')),
    (b't\xc3\xa1\xc2\xba\xa5t', 'tất'.encode('utf-8')),
    (b'c\xc3\xa1\xc2\xba\xa3', 'cả'.encode('utf-8')),
    (b'B\xc3\xa1\xc2\xbb\x8f', 'Bỏ'.encode('utf-8')),
    (b'Ch\xc3\xa1\xc2\xbb\x8fn', 'Chọn'.encode('utf-8')),
    (b'L\xc3\xa1\xc2\xba\xa5y', 'Lấy'.encode('utf-8')),
    (b'L\xc3\xa1\xc2\xbb\x8bch', 'Lịch'.encode('utf-8')),
    (b'S\xc3\xa1\xc2\xbb\xad', 'Sử'.encode('utf-8')),
    (b'Th\xc3\x83\xc2\xaam', 'Thêm'.encode('utf-8')),
    (b't\xc3\xa1\xc2\xbb\x91i', 'tối'.encode('utf-8')),
    (b'thi\xc3\xa1\xc2\xbb\x83u', 'thiểu'.encode('utf-8')),
    
    # Simple text fixes
    (b'Import ', b'import '),
    (b'TerMINal', b'Terminal'),
    (b'MIN-w-0', b'min-w-0'),
    (b'ImportedFiles', b'importedFiles'),
    (b'setImportedFiles', b'setimportedFiles'),
    (b'loadImportedFiles', b'loadimportedFiles'),
]

# Apply replacements at byte level
for old, new in replacements:
    if isinstance(new, str):
        new = new.encode('utf-8')
    content = content.replace(old, new)

# Write back
with open(file_path, 'wb') as f:
    f.write(content)

print("Fixed encoding issues")
