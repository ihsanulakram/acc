<?php
require 'db_connect.php';
echo "Connected to database: " . $db . "<br>";
echo "<h3>Current Tables:</h3>";
$result = $conn->query("SHOW TABLES");
if ($result) {
    while ($row = $result->fetch_array()) {
        echo $row[0] . "<br>";
    }
} else {
    echo "Error listing tables: " . $conn->error;
}
?>
