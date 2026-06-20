<?php
require 'db_connect.php';

// Check column type
$result = $conn->query("DESCRIBE app_settings");
$found = false;
$currentType = '';

echo "Current Schema:\n";
while ($row = $result->fetch_assoc()) {
    echo $row['Field'] . " - " . $row['Type'] . "\n";
    if ($row['Field'] === 'setting_value') {
        $found = true;
        $currentType = $row['Type'];
    }
}

if ($found) {
    if (stripos($currentType, 'text') === false) {
        echo "\nFixing table schema...\n";
        $conn->query("ALTER TABLE app_settings MODIFY setting_value TEXT");
        echo "Updated setting_value to TEXT.\n";
    } else {
        echo "\nSchema looks good (already TEXT/LONGTEXT).\n";
    }
} else {
    echo "Column setting_value not found!\n";
}

$conn->close();
?>
