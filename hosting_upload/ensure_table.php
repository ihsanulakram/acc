<?php
require 'db_connect.php';

// Force create table
$sql = "CREATE TABLE IF NOT EXISTS `app_settings` (
    `setting_key` varchar(50) NOT NULL,
    `setting_value` longtext,
    PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";

if ($conn->query($sql) === TRUE) {
    echo "Table app_settings check/create: OK<br>";
} else {
    echo "Error creating table: " . $conn->error . "<br>";
}

// Check if default keys exist, if not insert
$defaults = [
    'aff_cookies' => '{}',
    'aff_headers' => '{}'
];

foreach ($defaults as $key => $val) {
    $res = $conn->query("SELECT * FROM app_settings WHERE setting_key = '$key'");
    if ($res->num_rows == 0) {
        $stmt = $conn->prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?)");
        $stmt->bind_param("ss", $key, $val);
        $stmt->execute();
        echo "Inserted default for $key<br>";
    } else {
        echo "Key $key already exists<br>";
    }
}

// Verify content
$res = $conn->query("SELECT * FROM app_settings");
while($row = $res->fetch_assoc()) {
    echo "Found: " . $row['setting_key'] . " (Length: " . strlen($row['setting_value']) . ")<br>";
}

$conn->close();
?>
