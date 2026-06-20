<?php
/**
 * Worker Bridge API
 * Handles communication between Guest (Web) and Worker (Admin Browser)
 */
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit(0);

require 'db_connect.php';

// 1. Auto Setup Tables
$conn->query("CREATE TABLE IF NOT EXISTS conversion_queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status VARCHAR(20) DEFAULT 'pending', -- pending, processing, completed, error
    original_link TEXT,
    short_link TEXT,
    error_msg TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)");

// Worker logs table for tracking cron activity
$conn->query("CREATE TABLE IF NOT EXISTS worker_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mode VARCHAR(20),
    action VARCHAR(50),
    message TEXT,
    links_processed INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)");

// Short links table for custom domain wrapper
$conn->query("CREATE TABLE IF NOT EXISTS short_links (
    id INT AUTO_INCREMENT PRIMARY KEY,
    short_code VARCHAR(50) UNIQUE NOT NULL,
    shopee_link VARCHAR(500) NOT NULL,
    original_link VARCHAR(500),
    click_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_clicked_at TIMESTAMP NULL,
    INDEX idx_short_code (short_code)
)");

// Helper: Generate 6-char code and save to short_links
function wrapWithCustomDomain($conn, $shopeeLink, $originalLink = '') {
    // Generate random 6-character alphanumeric code
    $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    $code = '';
    
    // Try up to 10 times to generate unique code
    for ($attempt = 0; $attempt < 10; $attempt++) {
        $code = '';
        for ($i = 0; $i < 6; $i++) {
            $code .= $chars[random_int(0, strlen($chars) - 1)];
        }
        
        // Check if already exists
        $stmt = $conn->prepare("SELECT short_code FROM short_links WHERE short_code = ?");
        $stmt->bind_param("s", $code);
        $stmt->execute();
        $existing = $stmt->get_result()->fetch_assoc();
        
        if (!$existing) {
            // Insert new
            $stmt = $conn->prepare("INSERT INTO short_links (short_code, shopee_link, original_link) VALUES (?, ?, ?)");
            $stmt->bind_param("sss", $code, $shopeeLink, $originalLink);
            $stmt->execute();
            break;
        }
    }
    
    return 'https://vuvumiu.uk/' . $code;
}

$action = $_GET['action'] ?? '';
$input = json_decode(file_get_contents("php://input"), true);

// 2. Handle Actions
if ($action === 'add_task') {
    // Guest creates a task
    $link = $item = $conn->real_escape_string($input['link']);
    if (!$link) die(json_encode(['error' => 'No link provided']));

    $conn->query("INSERT INTO conversion_queue (original_link, status) VALUES ('$link', 'pending')");
    echo json_encode(['success' => true, 'task_id' => $conn->insert_id]);

} elseif ($action === 'get_pending') {
    // Worker fetches 1 pending task - SELECT first, then UPDATE
    $res = $conn->query("SELECT * FROM conversion_queue WHERE status='pending' ORDER BY id ASC LIMIT 1");
    if ($res && $res->num_rows > 0) {
        $row = $res->fetch_assoc();
        $conn->query("UPDATE conversion_queue SET status='processing' WHERE id=" . $row['id']);
        echo json_encode(['task' => $row]);
    } else {
        echo json_encode(['task' => null]);
    }

} elseif ($action === 'get_pending_batch') {
    // Worker fetches MULTIPLE pending tasks (HYPER Speed)
    $limit = isset($input['limit']) ? intval($input['limit']) : 10;
    if ($limit > 100) $limit = 100; // Allow up to 100 per batch
    
    // Select pending tasks
    $res = $conn->query("SELECT * FROM conversion_queue WHERE status='pending' ORDER BY id ASC LIMIT $limit");
    
    $tasks = [];
    $ids = [];
    
    if ($res && $res->num_rows > 0) {
        while ($row = $res->fetch_assoc()) {
            $tasks[] = $row;
            $ids[] = $row['id'];
        }
        
        // Mark them as processing immediately
        if (!empty($ids)) {
            $idStr = implode(',', $ids);
            $conn->query("UPDATE conversion_queue SET status='processing' WHERE id IN ($idStr)");
        }
    }
    
    echo json_encode(['tasks' => $tasks]);

} elseif ($action === 'complete_task') {
    // Worker submits result
    $id = intval($input['id']);
    $short = $conn->real_escape_string($input['short_link'] ?? '');
    $error = $conn->real_escape_string($input['error'] ?? '');
    $status = $short ? 'completed' : 'error';
    
    $conn->query("UPDATE conversion_queue SET status='$status', short_link='$short', error_msg='$error' WHERE id=$id");
    echo json_encode(['success' => true]);

} elseif ($action === 'complete_batch') {
    // 🔥 BATCH COMPLETE - Cập nhật nhiều kết quả 1 lần + Wrap với custom domain!
    $results = $input['results'] ?? [];
    $updated = 0;
    $wrappedLinks = []; // Return wrapped links to caller
    
    foreach ($results as $r) {
        $id = intval($r['id']);
        $shopeeShort = $conn->real_escape_string($r['short_link'] ?? '');
        $error = $conn->real_escape_string($r['error'] ?? '');
        $status = $shopeeShort ? 'completed' : 'error';
        
        // Get original link and wrap_links flag for this task
        $origRes = $conn->query("SELECT original_link, wrap_links FROM conversion_queue WHERE id=$id");
        $origRow = $origRes ? $origRes->fetch_assoc() : null;
        $originalLink = $origRow ? $origRow['original_link'] : '';
        // $shouldWrap = $origRow ? (bool)$origRow['wrap_links'] : true;
        
        // DISABLE WRAPPING (User Request)
        $shouldWrap = false; 
        
        // Wrap with custom domain if successful AND wrap_links is true
        $wrappedLink = '';
        if ($shopeeShort && $shouldWrap) {
            $wrappedLink = wrapWithCustomDomain($conn, $shopeeShort, $originalLink);
        }
        
        // Store wrapped link or original Shopee link
        $linkToStore = $wrappedLink ?: $shopeeShort;
        
        if ($conn->query("UPDATE conversion_queue SET status='$status', short_link='$linkToStore', error_msg='$error' WHERE id=$id")) {
            $updated++;
            if ($wrappedLink) {
                $wrappedLinks[$id] = $wrappedLink;
            }
        }
    }
    
    echo json_encode(['success' => true, 'updated' => $updated, 'wrapped' => $wrappedLinks]);

} elseif ($action === 'check_status') {
    // Guest polls for result
    $id = intval($input['task_id']);
    $res = $conn->query("SELECT * FROM conversion_queue WHERE id=$id");
    if ($res->num_rows > 0) {
        echo json_encode(['task' => $res->fetch_assoc()]);
    } else {
        echo json_encode(['error' => 'Not found']);
    }
} elseif ($action === 'check_batch') {
    // Guest polls for multiple results
    $ids = $input['task_ids'] ?? [];
    if (empty($ids)) {
        echo json_encode(['tasks' => []]);
        exit;
    }
    
    // Sanitize IDs
    $safeIds = array_map('intval', $ids);
    $idStr = implode(',', $safeIds);
    
    $res = $conn->query("SELECT * FROM conversion_queue WHERE id IN ($idStr)");
    $tasks = [];
    while ($row = $res->fetch_assoc()) {
        $tasks[] = $row;
    }
    echo json_encode(['tasks' => $tasks]);

} elseif ($action === 'check_results') {
    // Alias for check_batch - supports both 'ids' and 'task_ids' field names
    $ids = $input['ids'] ?? $input['task_ids'] ?? [];
    if (empty($ids)) {
        echo json_encode(['results' => [], 'tasks' => []]);
        exit;
    }
    
    // Sanitize IDs
    $safeIds = array_map('intval', $ids);
    $idStr = implode(',', $safeIds);
    
    $res = $conn->query("SELECT * FROM conversion_queue WHERE id IN ($idStr)");
    $tasks = [];
    while ($row = $res->fetch_assoc()) {
        $tasks[] = $row;
    }
    // Return both field names for compatibility
    echo json_encode(['results' => $tasks, 'tasks' => $tasks]);

} elseif ($action === 'check_batch') {
    // Used by AdminDashboard to poll conversion results
    $ids = $input['task_ids'] ?? $input['queue_ids'] ?? [];
    if (empty($ids)) {
        echo json_encode(['tasks' => [], 'results' => []]);
        exit;
    }
    
    // Sanitize IDs
    $safeIds = array_map('intval', $ids);
    $idStr = implode(',', $safeIds);
    
    $res = $conn->query("SELECT * FROM conversion_queue WHERE id IN ($idStr)");
    $tasks = [];
    while ($row = $res->fetch_assoc()) {
        $tasks[] = $row;
    }
    echo json_encode(['tasks' => $tasks, 'results' => $tasks]);

} elseif ($action === 'get_worker_mode') {
    // Lấy chế độ worker hiện tại
    $res = $conn->query("SELECT setting_value FROM app_settings WHERE setting_key = 'worker_mode'");
    $row = $res ? $res->fetch_assoc() : null;
    $mode = $row ? $row['setting_value'] : 'auto';
    echo json_encode(['mode' => $mode]);

} elseif ($action === 'set_worker_mode') {
    // Admin đổi chế độ: cookie/worker/auto
    $mode = $input['mode'] ?? 'auto';
    if (!in_array($mode, ['cookie', 'worker', 'auto'])) {
        die(json_encode(['error' => 'Invalid mode. Use: cookie, worker, auto']));
    }
    
    $stmt = $conn->prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES ('worker_mode', ?)
                            ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->bind_param("ss", $mode, $mode);
    $stmt->execute();
    
    // Log the change - use prepared statement for UTF-8
    $logMsg = "Admin changed mode to " . strtoupper($mode);
    $logStmt = $conn->prepare("INSERT INTO worker_logs (mode, action, message) VALUES (?, 'mode_change', ?)");
    $logStmt->bind_param("ss", $mode, $logMsg);
    $logStmt->execute();
    
    echo json_encode(['success' => true, 'mode' => $mode]);

} elseif ($action === 'get_stats') {
    // Auto-reset stuck tasks (processing for > 5 minutes)
    $conn->query("UPDATE conversion_queue SET status = 'pending' 
                  WHERE status = 'processing' AND updated_at < DATE_SUB(NOW(), INTERVAL 5 MINUTE)");
    
    // Get queue stats
    $res = $conn->query("SELECT 
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as error
        FROM conversion_queue");
    $row = $res->fetch_assoc();
    
    // Convert to integers
    $stats = [
        'pending' => intval($row['pending'] ?? 0),
        'processing' => intval($row['processing'] ?? 0),
        'completed' => intval($row['completed'] ?? 0),
        'error' => intval($row['error'] ?? 0)
    ];
    
    // Get current mode
    $modeRes = $conn->query("SELECT setting_value FROM app_settings WHERE setting_key = 'worker_mode'");
    $modeRow = $modeRes ? $modeRes->fetch_assoc() : null;
    
    echo json_encode([
        'stats' => $stats,
        'mode' => $modeRow ? $modeRow['setting_value'] : 'auto'
    ]);

} elseif ($action === 'get_logs') {
    // Lấy logs gần đây
    $limit = isset($input['limit']) ? intval($input['limit']) : 50;
    $res = $conn->query("SELECT * FROM worker_logs ORDER BY id DESC LIMIT $limit");
    $logs = [];
    while ($row = $res->fetch_assoc()) {
        $logs[] = $row;
    }
    echo json_encode(['logs' => $logs]);

} elseif ($action === 'clear_completed') {
    // Xóa các task đã hoàn thành
    $conn->query("DELETE FROM conversion_queue WHERE status IN ('completed', 'error')");
    $deleted = $conn->affected_rows;
    echo json_encode(['success' => true, 'deleted' => $deleted]);

} else {
    echo json_encode(['error' => 'Invalid action']);
}

$conn->close();
?>
