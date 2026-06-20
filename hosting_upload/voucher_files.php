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

// Create tables if not exist
$conn->query("CREATE TABLE IF NOT EXISTS voucher_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    voucher_count INT DEFAULT 0,
    file_content LONGTEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)");

// Add file_id column to vouchers if not exists
$conn->query("ALTER TABLE vouchers ADD COLUMN file_id INT DEFAULT NULL");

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
        $result = $conn->query("SELECT v.*, vf.filename as source_file 
                                FROM vouchers v 
                                LEFT JOIN voucher_files vf ON v.file_id = vf.id 
                                ORDER BY v.id DESC 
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
                    'source_file' => $row['source_file'] ?? 'Manual'
                ];
            }
        }
        
        // Count by type
        $shopeeCount = count(array_filter($vouchers, fn($v) => empty($v['shop_id'])));
        $shopCount = count($vouchers) - $shopeeCount;
        
        echo json_encode([
            'success' => true, 
            'vouchers' => $vouchers,
            'total' => count($vouchers),
            'shopee_count' => $shopeeCount,
            'shop_count' => $shopCount
        ]);
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action. Use: save, list, view, delete, get_all_vouchers']);
}

$conn->close();
