<?php
require 'db_connect.php';

// Check if column exists
$check = $conn->query("SHOW COLUMNS FROM import_batches LIKE 'is_public'");
if ($check->num_rows == 0) {
    // Add column
    $sql = "ALTER TABLE import_batches ADD COLUMN is_public TINYINT(1) DEFAULT 0";
    if ($conn->query($sql) === TRUE) {
        echo "Column is_public added successfully";
    } else {
        echo "Error adding column: " . $conn->error;
    }
} else {
    echo "Column is_public already exists";
}
$conn->close();
?>
