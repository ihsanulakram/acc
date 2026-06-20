/**
 * Build script - Đóng gói extension thành file zip
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const srcDir = path.join(__dirname, 'src');
const distDir = path.join(__dirname, 'dist');

console.log('Building VuVuMiu Extension...\n');

// Check if all required files exist
const requiredFiles = [
    'manifest.json',
    'background.js',
    'content-script.js',
    'content-style.css',
    'popup/popup.html',
    'popup/popup.js',
    'icons/icon16.png',
    'icons/icon32.png',
    'icons/icon48.png',
    'icons/icon128.png'
];

let allExist = true;
for (const file of requiredFiles) {
    const filePath = path.join(srcDir, file);
    if (fs.existsSync(filePath)) {
        console.log(`  [OK] ${file}`);
    } else {
        console.log(`  [MISSING] ${file}`);
        allExist = false;
    }
}

if (!allExist) {
    console.error('\nBuild failed: Missing required files');
    process.exit(1);
}

// Create dist directory
if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir);
}

// Copy src to dist
console.log('\nCopying files...');

function copyDir(src, dest) {
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }

    const entries = fs.readdirSync(src, { withFileTypes: true });

    for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (entry.isDirectory()) {
            copyDir(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

copyDir(srcDir, path.join(distDir, 'vuvumiu-affiliate'));
console.log('  Copied to dist/vuvumiu-affiliate/');

// Create zip (on Windows, use PowerShell)
const zipSource = path.join(distDir, 'vuvumiu-affiliate');
const zipDest = path.join(distDir, 'vuvumiu-affiliate.zip');

console.log('\nCreating zip...');
try {
    execSync(`powershell -Command "Compress-Archive -Path '${zipSource}\\*' -DestinationPath '${zipDest}' -Force"`, { stdio: 'inherit' });
    console.log(`\nBuild complete!`);
    console.log(`  Extension folder: ${zipSource}`);
    console.log(`  Zip file: ${zipDest}`);
    console.log(`\nTo install:`);
    console.log(`  1. Extract zip if needed`);
    console.log(`  2. Open Chrome/Edge -> chrome://extensions`);
    console.log(`  3. Enable Developer mode`);
    console.log(`  4. Click "Load unpacked" -> select ${zipSource}`);
} catch (err) {
    console.error('Zip creation failed:', err.message);
    console.log('\nExtension folder is ready at:', zipSource);
}
