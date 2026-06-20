<?php
$shopId = 1217464312;
$endpoints = [
    "INFO" => "https://shopee.co.id/api/v4/product/get_shop_info?shopid=$shopId",
    "V2" => "https://shopee.co.id/api/v2/shop/get_voucher_list?shopid=$shopId",
    "V4" => "https://shopee.co.id/api/v4/shop/get_voucher_list?shopid=$shopId"
];

foreach ($endpoints as $key => $url) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    echo "[$key] Code: $code - Res: " . htmlspecialchars(substr($res, 0, 200)) . "<br><hr>";
    curl_close($ch);
}
?>
