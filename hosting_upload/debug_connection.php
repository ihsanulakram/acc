<?php
// backend/debug_connection.php
// Script này để debug lỗi kết nối database chi tiết
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');

$results = [];

// 1. Check Environment
$serverInfo = [
    'SERVER_NAME' => $_SERVER['SERVER_NAME'] ?? 'Not Set',
    'HTTP_HOST' => $_SERVER['HTTP_HOST'] ?? 'Not Set',
    'REMOTE_ADDR' => $_SERVER['REMOTE_ADDR'] ?? 'Not Set',
];
$results['environment_info'] = $serverInfo;

// 2. Test Local XAMPP Connection
$localCreds = [
    'host' => 'localhost',
    'user' => 'root',
    'pass' => '',
    'db'   => 'shopee_hunter_db'
];
$results['test_local_xampp'] = testConnection($localCreds['host'], $localCreds['user'], $localCreds['pass'], $localCreds['db']);

// 3. Test Hosting Connection (Thông tin từ turn trước)
$hostingCreds = [
    'host' => 'localhost',
    'user' => 'tino1701_swedish_cl',
    'pass' => '', // NGHI VẤN: Hosting thường không cho pass rỗng
    'db'   => 'vuvumiu_shopee_hunter_db'
];
$results['test_hosting'] = testConnection($hostingCreds['host'], $hostingCreds['user'], $hostingCreds['pass'], $hostingCreds['db']);

// 4. Test Hosting Connection (Nếu user nhập pass)
// Để user tự điền nếu cần debug
/*
$hostingCredsWithPass = [
    'host' => 'localhost',
    'user' => 'tino1701_swedish_cl',
    'pass' => 'YOUR_REAL_PASSWORD_HERE', 
    'db'   => 'vuvumiu_shopee_hunter_db'
];
$results['test_hosting_with_pass'] = testConnection($hostingCredsWithPass['host'], $hostingCredsWithPass['user'], $hostingCredsWithPass['pass'], $hostingCredsWithPass['db']);
*/

function testConnection($host, $user, $pass, $db) {
    try {
        // Tắt warning tạm thời để catch trong try/catch
        $conn = new @mysqli($host, $user, $pass, $db);
        
        if ($conn->connect_error) {
            return [
                'status' => 'FAILED',
                'error' => $conn->connect_error,
                'errno' => $conn->connect_errno
            ];
        }
        
        $serverInfo = $conn->get_server_info();
        $conn->close();
        
        return [
            'status' => 'SUCCESS',
            'server_version' => $serverInfo
        ];
    } catch (Exception $e) {
        return [
            'status' => 'EXCEPTION',
            'message' => $e->getMessage()
        ];
    }
}

echo json_encode($results, JSON_PRETTY_PRINT);
?>
