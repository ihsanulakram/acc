<?php
// backend/debug_hosting.php
// FILE NÀY ĐỂ DEBUG LỖI KẾT NỐI HOSTING
// Upload file này lên folder /shopee_api/ và chạy: https://vuvumiu.uk/shopee_api/debug_hosting.php

header('Content-Type: text/html; charset=utf-8');

echo "<h1>🔍 Shopee Hunter - Database Diagnostic</h1>";

// 1. Kiểm tra Extension MySQLi
echo "<h3>1. Checking PHP Extensions:</h3>";
if (extension_loaded('mysqli')) {
    echo "<p style='color:green'>✅ MySQLi extension is LOADED.</p>";
} else {
    echo "<p style='color:red'>❌ MySQLi extension is NOT LOADED. Contact your hosting support.</p>";
    exit;
}

// 2. Thông tin kết nối (Hardcoded để test độc lập)
$host = 'localhost';
$user = 'tino1701_swedish_cl';
$pass = 'Vuvumiune';
$db   = 'vuvumiu_shopee_hunter_db';

echo "<h3>2. Testing Connection Credentials:</h3>";
echo "<ul>";
echo "<li><strong>Host:</strong> $host</li>";
echo "<li><strong>User:</strong> $user</li>";
echo "<li><strong>Pass:</strong> " . substr($pass, 0, 3) . "*** (hidden)</li>";
echo "<li><strong>DB:</strong> $db</li>";
echo "</ul>";

// 3. Thử kết nối
echo "<h3>3. Connection Attempt:</h3>";

try {
    $conn = new mysqli($host, $user, $pass, $db);

    if ($conn->connect_error) {
        throw new Exception($conn->connect_error, $conn->connect_errno);
    }

    echo "<p style='color:green; font-weight:bold; font-size:18px'>✅ SUCCESS! Connected to database successfully.</p>";
    echo "<p>Server Info: " . $conn->server_info . "</p>";
    echo "<p>Host Info: " . $conn->host_info . "</p>";
    
    // 4. Test Query
    $result = $conn->query("SHOW TABLES");
    echo "<h3>4. Table List:</h3>";
    if ($result) {
        echo "<ul>";
        while ($row = $result->fetch_array()) {
            echo "<li>" . $row[0] . "</li>";
        }
        echo "</ul>";
        echo "<p style='color:green'>✅ Can read tables.</p>";
    } else {
        echo "<p style='color:orange'>❌ Connected but cannot list tables. Error: " . $conn->error . "</p>";
    }

    $conn->close();

} catch (Exception $e) {
    echo "<p style='color:red; font-weight:bold; font-size:18px'>❌ FAILED: " . $e->getMessage() . "</p>";
    echo "<p><strong>Error Code:</strong> " . $e->getCode() . "</p>";
    
    echo "<div style='background:#fdd; padding:10px; border:1px solid red; border-radius:5px'>";
    echo "<strong>🔍 PHÂN TÍCH NGUYÊN NHÂN:</strong><br>";
    
    switch ($e->getCode()) {
        case 1045:
            echo "👉 <strong>Sai Username hoặc Password.</strong><br>";
            echo "- Kiểm tra lại User: `$user`<br>";
            echo "- Kiểm tra lại Password: `$pass`<br>";
            echo "- Hãy thử Reset Password trong cPanel -> MySQL Databases.";
            break;
        case 1044:
            echo "👉 <strong>Đúng User/Pass nhưng Sai Tên Database hoặc Chưa cấp quyền.</strong><br>";
            echo "- Database `$db` có tồn tại không?<br>";
            echo "- User `$user` đã được 'Add' vào database `$db` chưa?<br>";
            echo "- Vào cPanel -> MySQL Databases -> Kéo xuống 'Add User to Database'.";
            break;
        case 2002:
            echo "👉 <strong>Không tìm thấy Host.</strong><br>";
            echo "- Hosting này có dùng `localhost` không? (Đa số là có)<br>";
            echo "- Nếu dùng Remote MySQL, hãy check IP.";
            break;
        default:
            echo "👉 Lỗi không xác định. Mã lỗi: " . $e->getCode();
    }
    echo "</div>";
}
?>
