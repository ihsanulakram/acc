// Script sinh bookmarklet từ shopee_worker.js
// Chạy: node build_bookmarklet.js

const fs = require('fs');

const js = fs.readFileSync('./shopee_worker_bookmarklet.js', 'utf8');

// Bọc trong IIFE nếu chưa có
let code = js.trim();
if (!code.startsWith('javascript:')) {
    // Đã là IIFE rồi
}

// Encode
const encoded = 'javascript:' + encodeURIComponent(code);

console.log('=== BOOKMARKLET URL (copy toàn bộ dòng dưới làm URL bookmark) ===');
console.log(encoded);
console.log('\n=== Độ dài:', encoded.length, 'chars ===');
