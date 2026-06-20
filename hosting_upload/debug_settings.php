<?php
require 'db_connect.php';
$sql = "SELECT * FROM app_settings";
$result = $conn->query($sql);
$data = [];
while($row = $result->fetch_assoc()) {
    $data[] = $row;
}
echo json_encode($data);
?>
