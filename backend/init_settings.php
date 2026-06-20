<?php
require 'db_connect.php';

// Create Settings Table
$sql = "CREATE TABLE IF NOT EXISTS `app_settings` (
    `setting_key` varchar(50) NOT NULL,
    `setting_value` text,
    PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";

if ($conn->query($sql) === TRUE) {
    echo "Table app_settings created successfully.\n";
} else {
    echo "Error creating table: " . $conn->error . "\n";
}

// Insert Default Settings if not exist
$defaults = [
    'aff_cookies' => '{}',
    'aff_headers' => '{}',
    'aff_body_template' => '{}'
];

foreach ($defaults as $key => $val) {
    $check = $conn->query("SELECT * FROM app_settings WHERE setting_key = '$key'");
    if ($check->num_rows == 0) {
        $stmt = $conn->prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?)");
        $stmt->bind_param("ss", $key, $val);
        $stmt->execute();
        echo "Inserted default for $key\n";
    }
}

$conn->close();
?>
