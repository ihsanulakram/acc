<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);
header('Content-Type: text/html; charset=utf-8');

echo "<h1>Database Test - FIXED</h1>";

// ĐÚNG CREDENTIALS
$host = "localhost";
$user = "vuvumiuu_admin";            // 2 chữ u
$pass = "Vuvumiune";
$db   = "vuvumiuu_shopee_hunter_db"; // 2 chữ u

echo "<p><strong>User:</strong> $user</p>";
echo "<p><strong>Database:</strong> $db</p>";

$conn = @new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    echo "<p style='color:red;font-size:20px;'>❌ FAILED: " . $conn->connect_error . "</p>";
} else {
    echo "<p style='color:green;font-size:24px;'>✅ SUCCESS! Connected!</p>";
    
    $result = $conn->query("SHOW TABLES");
    if ($result) {
        echo "<p>Tables: " . $result->num_rows . "</p>";
        while ($row = $result->fetch_array()) {
            echo "<span style='background:#dfd;padding:3px 8px;margin:2px;'>{$row[0]}</span> ";
        }
    }
    $conn->close();
}
?>
