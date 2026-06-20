<?php
require 'db_connect.php';

$username = 'admin';
$password = md5('admin'); // Using simple md5 as seen in login.php
$rank = 'Admin';

$sql = "INSERT INTO users (username, password, rank) VALUES ('$username', '$password', '$rank') ON DUPLICATE KEY UPDATE password='$password', rank='$rank'";

if ($conn->query($sql) === TRUE) {
    echo "User created/updated successfully";
} else {
    echo "Error: " . $conn->error;
}

$conn->close();
?>
