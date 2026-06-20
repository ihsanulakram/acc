<?php
/**
 * Voucher File Management API v2
 * Save, list, view, delete imported voucher files
 * CASCADE: Deleting file also deletes its vouchers
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/db_connect.php';

$action = isset($_GET['action']) ? $_GET['action'] : (isset($_POST['action']) ? $_POST['action'] : '');

// Create vouchers table FIRST with all required columns
$conn->query("CREATE TABLE IF NOT EXISTS vouchers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    discount VARCHAR(100),
    min_spend VARCHAR(50),
    reward_type VARCHAR(50),
    source VARCHAR(100),
    product_link TEXT,
    shop_id VARCHAR(50),
    item_id VARCHAR(50),
    voucher_type VARCHAR(50) DEFAULT 'platform',
    voucher_source VARCHAR(50) DEFAULT 'shopee',
    category_id VARCHAR(50),
    expires_at DATETIME,
    file_id INT DEFAULT NULL,
    item_ids TEXT,
    max_discount INT DEFAULT 0,
    discount_percentage INT DEFAULT 0,
    discount_amount INT DEFAULT 0,
    min_basket_price INT DEFAULT 0,
    voucher_name VARCHAR(255),
    end_time BIGINT DEFAULT 0,
    raw_voucher_type INT DEFAULT 0,
    raw_reward_type INT DEFAULT 0,
    promotionid VARCHAR(100),
    signature VARCHAR(255),
    is_pinned TINYINT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_shop_id (shop_id),
    INDEX idx_file_id (file_id),
    INDEX idx_voucher_type (voucher_type),
    INDEX idx_is_pinned (is_pinned)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

// Create voucher_files table
$conn->query("CREATE TABLE IF NOT EXISTS voucher_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    voucher_count INT DEFAULT 0,
    file_content LONGTEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

// Safely add missing columns to vouchers (for existing databases)
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS file_id INT DEFAULT NULL");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS voucher_type VARCHAR(50) DEFAULT 'platform'");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS voucher_source VARCHAR(50) DEFAULT 'shopee'");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS category_id VARCHAR(50)");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS expires_at DATETIME");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS item_ids TEXT");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS max_discount INT DEFAULT 0");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS discount_percentage INT DEFAULT 0");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS discount_amount INT DEFAULT 0");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS min_basket_price INT DEFAULT 0");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS voucher_name VARCHAR(255)");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS end_time BIGINT DEFAULT 0");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS raw_voucher_type INT DEFAULT 0");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS raw_reward_type INT DEFAULT 0");
// NEW: Save voucher and pin feature columns
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS save_link TEXT");
$conn->query("ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS is_pinned TINYINT DEFAULT 0");

switch ($action) {
    case 'save':
        // Save imported file and return its ID
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (!$data || !isset($data['filename']) || !isset($data['content'])) {
            echo json_encode(['success' => false, 'message' => 'Missing filename or content']);
            exit;
        }
        
        $filename = $conn->real_escape_string($data['filename']);
        $content = $conn->real_escape_string(is_array($data['content']) ? json_encode($data['content']) : $data['content']);
        $voucherCount = isset($data['voucher_count']) ? intval($data['voucher_count']) : 0;
        
        $sql = "INSERT INTO voucher_files (filename, voucher_count, file_content) VALUES ('$filename', $voucherCount, '$content')";
        
        if ($conn->query($sql)) {
            $fileId = $conn->insert_id;
            echo json_encode([
                'success' => true,
                'message' => 'File saved',
                'id' => $fileId,
                'file_id' => $fileId  // Also return as file_id for easy use
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Save failed: ' . $conn->error]);
        }
        break;
        
    case 'list':
        // List all saved files with voucher counts
        $result = $conn->query("SELECT id, filename, voucher_count, created_at FROM voucher_files ORDER BY created_at DESC LIMIT 100");
        
        $files = [];
        if ($result && $result->num_rows > 0) {
            while ($row = $result->fetch_assoc()) {
                $files[] = [
                    'id' => $row['id'],
                    'filename' => $row['filename'],
                    'voucher_count' => $row['voucher_count'],
                    'created_at' => $row['created_at']
                ];
            }
        }
        
        echo json_encode(['success' => true, 'files' => $files, 'total' => count($files)]);
        break;
        
    case 'view':
        // View file content (vouchers)
        $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
        
        if (!$id) {
            echo json_encode(['success' => false, 'message' => 'ID required']);
            exit;
        }
        
        $result = $conn->query("SELECT * FROM voucher_files WHERE id = $id");
        
        if ($result && $result->num_rows > 0) {
            $row = $result->fetch_assoc();
            $content = json_decode($row['file_content'], true);
            
            echo json_encode([
                'success' => true,
                'file' => [
                    'id' => $row['id'],
                    'filename' => $row['filename'],
                    'voucher_count' => $row['voucher_count'],
                    'created_at' => $row['created_at'],
                    'vouchers' => $content
                ]
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'File not found']);
        }
        break;
        
    case 'delete':
        // Delete file AND its vouchers (CASCADE)
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        $id = isset($data['id']) ? intval($data['id']) : (isset($_GET['id']) ? intval($_GET['id']) : 0);
        
        if (!$id) {
            echo json_encode(['success' => false, 'message' => 'ID required']);
            exit;
        }
        
        // First delete all vouchers linked to this file
        $deleteVouchers = $conn->query("DELETE FROM vouchers WHERE file_id = $id");
        $deletedVouchersCount = $conn->affected_rows;
        
        // Then delete the file record
        if ($conn->query("DELETE FROM voucher_files WHERE id = $id")) {
            echo json_encode([
                'success' => true, 
                'message' => 'File deleted',
                'vouchers_deleted' => $deletedVouchersCount
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Delete failed']);
        }
        break;
        
    case 'get_all_vouchers':
        // Get ALL vouchers from ALL files (for management tab)
        // ORDER BY is_pinned DESC to show pinned vouchers first
        $result = $conn->query("SELECT v.*, vf.filename as source_file 
                                FROM vouchers v 
                                LEFT JOIN voucher_files vf ON v.file_id = vf.id 
                                ORDER BY v.is_pinned DESC, v.id DESC 
                                LIMIT 1000");
        
        $vouchers = [];
        if ($result && $result->num_rows > 0) {
            while ($row = $result->fetch_assoc()) {
                $vouchers[] = [
                    'id' => $row['id'],
                    'code' => $row['code'],
                    'discount' => $row['discount'],
                    'min_spend' => $row['min_spend'],
                    'shop_id' => $row['shop_id'] ?? '',
                    'voucher_type' => $row['voucher_type'] ?? 'platform',
                    'file_id' => $row['file_id'],
                    'source_file' => $row['source_file'] ?? 'Manual',
                    // Save voucher: có save_link = mã lưu
                    'save_link' => $row['save_link'] ?? '',
                    // Pin feature
                    'is_pinned' => intval($row['is_pinned'] ?? 0)
                ];
            }
        }
        
        // Count by type
        $shopeeCount = count(array_filter($vouchers, fn($v) => empty($v['shop_id'])));
        $shopCount = count($vouchers) - $shopeeCount;
        $pinnedCount = count(array_filter($vouchers, fn($v) => $v['is_pinned'] == 1));
        
        echo json_encode([
            'success' => true, 
            'vouchers' => $vouchers,
            'total' => count($vouchers),
            'shopee_count' => $shopeeCount,
            'shop_count' => $shopCount,
            'orphan_count' => count(array_filter($vouchers, fn($v) => empty($v['file_id'])))
        ]);
        break;
    
    case 'delete_all_vouchers':
        // Xóa TẤT CẢ vouchers trong database
        $confirm = isset($_GET['confirm']) ? $_GET['confirm'] : '';
        if ($confirm !== 'yes') {
            echo json_encode(['success' => false, 'message' => 'Thêm ?confirm=yes để xác nhận xóa tất cả']);
            exit;
        }
        
        $conn->query("DELETE FROM vouchers");
        $deletedCount = $conn->affected_rows;
        
        // Cũng xóa tất cả file records
        $conn->query("DELETE FROM voucher_files");
        
        echo json_encode([
            'success' => true,
            'message' => "Đã xóa $deletedCount voucher và tất cả file records"
        ]);
        break;
    
    case 'delete_orphan_vouchers':
        // Xóa vouchers KHÔNG có file_id (mã mồ côi)
        $conn->query("DELETE FROM vouchers WHERE file_id IS NULL OR file_id = 0");
        $deletedCount = $conn->affected_rows;
        
        echo json_encode([
            'success' => true,
            'message' => "Đã xóa $deletedCount voucher không có file liên kết",
            'deleted' => $deletedCount
        ]);
        break;
    
    case 'toggle_pin':
        // Toggle is_pinned status of a voucher
        $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
        
        if (!$id) {
            echo json_encode(['success' => false, 'message' => 'ID required']);
            exit;
        }
        
        // Get current pin status
        $result = $conn->query("SELECT is_pinned FROM vouchers WHERE id = $id");
        if ($result && $result->num_rows > 0) {
            $row = $result->fetch_assoc();
            $newPinned = ($row['is_pinned'] == 1) ? 0 : 1;
            
            // Toggle pin
            $conn->query("UPDATE vouchers SET is_pinned = $newPinned WHERE id = $id");
            
            echo json_encode([
                'success' => true,
                'message' => $newPinned ? 'Đã ghim mã' : 'Đã bỏ ghim mã',
                'is_pinned' => $newPinned
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Voucher not found']);
        }
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action. Use: save, list, view, delete, get_all_vouchers, delete_all_vouchers, delete_orphan_vouchers, toggle_pin']);
}

$conn->close();
