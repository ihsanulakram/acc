<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$sql = "SELECT count(*) as count FROM users";
$result = $conn->query($sql);

if ($result) {
    $row = $result->fetch_assoc();
    echo json_encode([
        "status" => "success",
        "message" => "Kết nối Database THÀNH CÔNG!",
        "user_count" => $row['count']
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "Lỗi truy vấn: " . $conn->error
    ]);
}

$conn->close();
?>
