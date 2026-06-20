# Second pass cleanup - fix remaining issues
import re

file_path = r"C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\src\ShopeeVoucherTool.jsx"

with open(file_path, 'rb') as f:
    content = f.read()

# Fix double line endings: \r\r\n -> \n (then we'll write with proper \r\n)
content = content.replace(b'\r\r\n', b'\n')
content = content.replace(b'\r\n', b'\n')
content = content.replace(b'\r', b'\n')

text = content.decode('utf-8', errors='replace')

# Fix remaining corrupted text
fixes = {
    # Missing ternary operators (? was replaced with nothing)
    "tab === 'database'\n                             \"bg-gradient": "tab === 'database'\n                            ? \"bg-gradient",
    "tab === 'import'\n                                 \"bg-gradient": "tab === 'import'\n                                ? \"bg-gradient",
    "${isActive  activeClass": "${isActive ? activeClass",
    
    # Corrupted Vietnamese
    "Qun L": "Quản Lý",
    " mã": " Mã",
    
    # Fix emoji that was removed
    " Shopee Voucher Manager Pro": "💖 Shopee Voucher Manager Pro",
}

for old, new in fixes.items():
    text = text.replace(old, new)

# Write back with proper line endings
with open(file_path, 'w', encoding='utf-8', newline='\r\n') as f:
    f.write(text)

print("Second pass cleanup completed")
