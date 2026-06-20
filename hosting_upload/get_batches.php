<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$sql = "SELECT * FROM import_batches ORDER BY created_at ASC";
$result = $conn->query($sql);

$batches = [];
if ($result->num_rows > 0) {
    while($row = $result->fetch_assoc()) {
        $batches[] = $row;
    }
}

echo json_encode(["status" => "success", "data" => $batches]);
$conn->close();
?>
