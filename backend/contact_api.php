<?php
// Contact API - Handle contact form submissions and admin management
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'db_connect.php';

// Set UTF-8 charset for Vietnamese support
$conn->set_charset("utf8mb4");

// Create table if not exists with UTF-8 charset
$conn->query("CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    subject VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('new', 'read', 'replied') DEFAULT 'new',
    admin_reply TEXT,
    replied_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)");

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
    case 'submit':
        // User submits contact form
        $name = trim($_POST['name'] ?? '');
        $email = trim($_POST['email'] ?? '');
        $subject = trim($_POST['subject'] ?? '');
        $message = trim($_POST['message'] ?? '');
        
        if (empty($name) || empty($email) || empty($subject) || empty($message)) {
            echo json_encode(['success' => false, 'error' => 'Vui lòng điền đầy đủ thông tin']);
            exit;
        }
        
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            echo json_encode(['success' => false, 'error' => 'Email không hợp lệ']);
            exit;
        }
        
        $stmt = $conn->prepare("INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)");
        $stmt->bind_param("ssss", $name, $email, $subject, $message);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'Cảm ơn bạn! Chúng tôi sẽ phản hồi trong 24h.']);
        } else {
            echo json_encode(['success' => false, 'error' => 'Có lỗi xảy ra, vui lòng thử lại']);
        }
        break;
        
    case 'list':
        // Admin gets all messages
        $result = $conn->query("SELECT * FROM contact_messages ORDER BY created_at DESC");
        $messages = [];
        while ($row = $result->fetch_assoc()) {
            $messages[] = $row;
        }
        echo json_encode(['success' => true, 'messages' => $messages]);
        break;
        
    case 'get':
        // Get single message
        $id = intval($_GET['id'] ?? 0);
        $stmt = $conn->prepare("SELECT * FROM contact_messages WHERE id = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $message = $result->fetch_assoc();
        
        if ($message) {
            // Mark as read
            $conn->query("UPDATE contact_messages SET status = 'read' WHERE id = $id AND status = 'new'");
            echo json_encode(['success' => true, 'message' => $message]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Không tìm thấy tin nhắn']);
        }
        break;
        
    case 'reply':
        // Admin replies to message
        $id = intval($_POST['id'] ?? 0);
        $reply = trim($_POST['reply'] ?? '');
        
        if (empty($reply)) {
            echo json_encode(['success' => false, 'error' => 'Vui lòng nhập nội dung phản hồi']);
            exit;
        }
        
        $stmt = $conn->prepare("UPDATE contact_messages SET admin_reply = ?, status = 'replied', replied_at = NOW() WHERE id = ?");
        $stmt->bind_param("si", $reply, $id);
        
        if ($stmt->execute()) {
            // Get user email to send reply (optional - could integrate with email service)
            $result = $conn->query("SELECT email, name FROM contact_messages WHERE id = $id");
            $msg = $result->fetch_assoc();
            
            echo json_encode([
                'success' => true, 
                'message' => 'Đã lưu phản hồi',
                'user_email' => $msg['email'],
                'user_name' => $msg['name']
            ]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Có lỗi xảy ra']);
        }
        break;
        
    case 'delete':
        // Delete message
        $id = intval($_POST['id'] ?? 0);
        $conn->query("DELETE FROM contact_messages WHERE id = $id");
        echo json_encode(['success' => true]);
        break;
        
    case 'stats':
        // Get message stats
        $total = $conn->query("SELECT COUNT(*) as c FROM contact_messages")->fetch_assoc()['c'];
        $new = $conn->query("SELECT COUNT(*) as c FROM contact_messages WHERE status = 'new'")->fetch_assoc()['c'];
        $replied = $conn->query("SELECT COUNT(*) as c FROM contact_messages WHERE status = 'replied'")->fetch_assoc()['c'];
        
        echo json_encode([
            'success' => true,
            'stats' => [
                'total' => $total,
                'new' => $new,
                'replied' => $replied
            ]
        ]);
        break;
        
    default:
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
}

$conn->close();
?>
