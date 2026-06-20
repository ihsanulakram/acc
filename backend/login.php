<?php
require 'db_connect.php';

header("Content-Type: application/json");

// Read JSON input
$input = json_decode(file_get_contents("php://input"), true);

if (!isset($input['username']) || !isset($input['password'])) {
    echo json_encode(["status" => "error", "message" => "Thiếu thông tin đăng nhập!"]);
    exit();
}

$username = $conn->real_escape_string($input['username']);
$password = $input['password'];

// Query user
$sql = "SELECT * FROM users WHERE username = '$username' AND password = '$password'";
$result = $conn->query($sql);

if ($result->num_rows > 0) {
    $row = $result->fetch_assoc();
    echo json_encode([
        "status" => "success",
        "message" => "Đăng nhập thành công!",
        "data" => [
            "id" => $row['id'],
            "username" => $row['username'],
            "rank" => $row['rank']
        ]
    ]);
} else {
    echo json_encode(["status" => "error", "message" => "Sai tên đăng nhập hoặc mật khẩu!"]);
}

$conn->close();
?>
