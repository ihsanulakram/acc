/**
 * Icon Generator - Tạo icons cho extension
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createSimpleIcon(size) {
    const width = size;
    const height = size;

    const pixels = [];
    const topColor = { r: 255, g: 107, b: 53 };
    const bottomColor = { r: 248, g: 54, b: 0 };

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const t = y / height;
            const r = Math.round(topColor.r * (1 - t) + bottomColor.r * t);
            const g = Math.round(topColor.g * (1 - t) + bottomColor.g * t);
            const b = Math.round(topColor.b * (1 - t) + bottomColor.b * t);

            const cx = width / 2;
            const cy = height / 2;
            const radius = width / 2 - 1;
            const dx = x - cx;
            const dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < radius - 1) {
                pixels.push(r, g, b, 255);
            } else if (dist < radius) {
                const alpha = Math.round(255 * (radius - dist));
                pixels.push(r, g, b, alpha);
            } else {
                pixels.push(0, 0, 0, 0);
            }
        }
    }

    return createPNG(width, height, pixels);
}

function createPNG(width, height, pixels) {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(width, 0);
    ihdrData.writeUInt32BE(height, 4);
    ihdrData[8] = 8;  // bit depth
    ihdrData[9] = 6;  // RGBA
    ihdrData[10] = 0; // compression
    ihdrData[11] = 0; // filter
    ihdrData[12] = 0; // interlace

    const ihdr = createChunk('IHDR', ihdrData);

    // Build raw data with filter byte per row
    const rawRows = [];
    for (let y = 0; y < height; y++) {
        rawRows.push(0); // no filter
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            rawRows.push(pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]);
        }
    }

    const compressed = zlib.deflateSync(Buffer.from(rawRows), { level: 9 });
    const idat = createChunk('IDAT', compressed);
    const iend = createChunk('IEND', Buffer.alloc(0));

    return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length, 0);

    const typeBuffer = Buffer.from(type, 'ascii');
    const crcData = Buffer.concat([typeBuffer, data]);

    const crc = crc32(crcData);
    const crcBuffer = Buffer.alloc(4);
    crcBuffer.writeUInt32BE(crc >>> 0, 0);

    return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function crc32(buffer) {
    let crc = 0xffffffff;
    const table = makeCRCTable();
    for (let i = 0; i < buffer.length; i++) {
        crc = (crc >>> 8) ^ table[(crc ^ buffer[i]) & 0xff];
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function makeCRCTable() {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
    }
    return table;
}

const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, 'src', 'icons');

console.log('Generating icons...');
for (const size of sizes) {
    try {
        const icon = createSimpleIcon(size);
        const filename = `icon${size}.png`;
        fs.writeFileSync(path.join(iconsDir, filename), icon);
        console.log(`  Created ${filename} (${size}x${size})`);
    } catch (err) {
        console.error(`  Failed ${size}: ${err.message}`);
    }
}
console.log('Done!');
