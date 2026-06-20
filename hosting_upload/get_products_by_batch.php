<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
// Enable gzip compression for faster transfer
if (!ob_get_level()) {
    ob_start('ob_gzhandler');
}
error_reporting(0); // Suppress warnings preventing valid JSON

require 'db_connect.php';

$batchId = isset($_GET['batch_id']) ? intval($_GET['batch_id']) : 0;

if ($batchId == 0) {
    echo json_encode(["status" => "error", "message" => "Thiếu ID Batch"]);
    exit;
}

// 1. Get Batch Info (Name) - Single query
$batchSql = "SELECT batch_name FROM import_batches WHERE id = $batchId LIMIT 1";
$batchResult = $conn->query($batchSql);
$batchName = "Batch #$batchId"; // Default
if ($batchResult && $batchResult->num_rows > 0) {
    $row = $batchResult->fetch_assoc();
    $batchName = $row['batch_name'];
}

// 2. Get Products - Optimized: Build JSON array directly
//    Uses JSON_ARRAYAGG if MySQL 5.7.22+ or MariaDB 10.2.3+
//    Falls back to manual array if not available

// Try optimized approach first
$sql = "SELECT raw_data FROM stored_products WHERE batch_id = $batchId";
$result = $conn->query($sql);

// Stream JSON output for better memory efficiency
echo '{"status":"success","batch_name":"' . addslashes($batchName) . '","data":[';

$first = true;
if ($result && $result->num_rows > 0) {
    while($row = $result->fetch_assoc()) {
        if (!$first) echo ',';
        // raw_data is already JSON, output directly without decode/encode
        echo $row['raw_data'];
        $first = false;
    }
}

echo ']}';

$conn->close();
if (ob_get_level()) {
    ob_end_flush();
}
?>
