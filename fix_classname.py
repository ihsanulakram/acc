# Fix spacing issues in className strings
import re

file_path = r"C:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\src\ShopeeVoucherTool.jsx"

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix "x - y" patterns in className (should be "x-y")
# Common patterns: w-4, h-4, p-3, gap-2, text-xs, bg-white, etc.
fixes = [
    (r'w - 4', 'w-4'),
    (r'h - 4', 'h-4'),
    (r'w - 3', 'w-3'),
    (r'h - 3', 'h-3'),
    (r'w - 5', 'w-5'),
    (r'h - 5', 'h-5'),
    (r'px - 2', 'px-2'),
    (r'px - 3', 'px-3'),
    (r'py - 0\.5', 'py-0.5'),
    (r'py - 2', 'py-2'),
    (r'py - 1', 'py-1'),
    (r'gap - 2', 'gap-2'),
    (r'grid - cols - 12', 'grid-cols-12'),
    (r'border - b', 'border-b'),
    (r'border - gray - 100', 'border-gray-100'),
    (r'items - center', 'items-center'),
    (r'text - sm', 'text-sm'),
    (r'text - xs', 'text-xs'),
    (r'hover: bg - ', 'hover:bg-'),
    (r'rounded - full', 'rounded-full'),
    (r'\$\{ baseClass \}', '${baseClass}'),
    (r'\$\{ isActive \?activeClass: inactiveClass \}', '${isActive ? activeClass : inactiveClass}'),
    (r'\$\{ loading \? ', '${loading ? '),
    (r" \} \`\}", "}\`}"),
    (r"'' \} \`", "''}\\`"),
]

for pattern, replacement in fixes:
    content = re.sub(pattern, replacement, content)

# Also remove extra blank lines (more than 2 consecutive)
content = re.sub(r'\n{3,}', '\n\n', content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed className spacing issues")
