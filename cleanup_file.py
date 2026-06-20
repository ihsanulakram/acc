# Comprehensive cleanup script for corrupted file
import re

file_path = r"C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\src\ShopeeVoucherTool.jsx"

# Read as bytes
with open(file_path, 'rb') as f:
    content = f.read()

# Fix double line endings: \r\r\n -> \r\n
content = content.replace(b'\r\r\n', b'\r\n')
content = content.replace(b'\r\r', b'\r')

# Remove BOM if present
if content.startswith(b'\xef\xbb\xbf'):
    content = content[3:]
if content.startswith(b'?'):
    content = content[1:]

# Decode to string
text = content.decode('utf-8', errors='replace')

# Replace corrupted Vietnamese with correct text using simple mapping
vn_fixes = {
    # Error messages
    "L�?i": "Lỗi",
    "kết n�?i": "kết nối",
    "c?�p nhật": "cập nhật",
    "M�": "mã",
    "m�?i": "mới",
    "Đã lưu": "Đã lưu",
    "�??": "✅",
    "T�m": "Tìm",
    "th?��y": "thấy",
    "C�": "Có",
    "ch?a c�": "chưa có",
    "Qu?n l�": "Quản lý",
    "Th�ng Minh": "Thông Minh",
    "�p D?ng": "Áp Dụng",
    "vận chuy�?n": "vận chuyển",
    "không xác �?�?nh": "không xác định",
    "l��ng": "lòng",
    "hợp l�?": "hợp lệ",
    "X�a": "Xóa",
    "�?ã chọn": "đã chọn",
    "�?": "đ",
    "?": "",  # Remove stray question marks that replace corrupted chars
    
    # Fix Import/import
    "'Import'": "'import'",
    "tab === 'Import'": "tab === 'import'",
    "// Tab: 'database' | 'Import' | 'search'": "// Tab: 'database' | 'import' | 'search'",
    
    # Fix case issues from previous regex
    "manualMINSpend": "manualMinSpend",
    "setManualMINSpend": "setManualMinSpend",
    "MIN_spend": "min_spend",
    "MIN_basket_price": "min_basket_price",
    "MIN_order": "min_order",
    "MIN_amount": "min_amount",
    "parseMINSpend": "parseMinSpend",
    "formatMINSpend": "formatMinSpend",
    "MINimum": "Minimum",
    "MINValue": "minValue",
    "MIN-w-0": "min-w-0",
    
    # Fix loadimportedFiles back to loadImportedFiles
    "loadimportedFiles": "loadImportedFiles",
    "setimportedFiles": "setImportedFiles",
    "importedFiles": "importedFiles",
    
    # Fix handleFileimport back to handleFileImport  
    "handleFileimport": "handleFileImport",
    
    # Fix CopyToClipboard back to copyToClipboard
    "CopyToClipboard": "copyToClipboard",
}

for old, new in vn_fixes.items():
    text = text.replace(old, new)

# Write back with proper UTF-8
with open(file_path, 'w', encoding='utf-8', newline='\r\n') as f:
    f.write(text)

print("Cleanup completed")
