# Fix double-encoded UTF-8 file
# The file was encoded as UTF-8, but then interpreted as Latin-1 and re-encoded as UTF-8

file_path = r"C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\src\ShopeeVoucherTool.jsx"

# Read file as bytes
with open(file_path, 'rb') as f:
    content = f.read()

# Try to fix double encoding by:
# 1. Decode as UTF-8 (what it currently is)
# 2. Encode as Latin-1 (reverse the wrong re-encoding)
# 3. Decode as UTF-8 (get original text)
try:
    text = content.decode('utf-8')
    # Find and fix double-encoded segments
    fixed_text = text.encode('latin-1', errors='replace').decode('utf-8', errors='replace')
except:
    fixed_text = content.decode('utf-8', errors='replace')

# Write back as proper UTF-8
with open(file_path, 'w', encoding='utf-8', newline='\r\n') as f:
    f.write(fixed_text)

print("Attempted to fix double encoding")
