<?php
/**
 * Update Cookies and Headers to Database
 * Paste cookies/headers JSON từ browser network tab
 */
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

// PASTE COOKIES VÀO ĐÂY (từ data bạn gửi trước)
$newCookies = [
    "_QPWSDCXHZQA" => "e53c4185-edaa-4756-949c-33bf0f1a8ad8",
    "REC7iLP4Q" => "8a59afd1-a533-409e-a0be-cdd2cec32403",
    "_gcl_au" => "1.1.1302215115.1762071733",
    "_fbp" => "fb.1.1762071733277.63455226060769444",
    "SPC_F" => "z3KY4YoxrZD8022tCyuWy1rLUxJVZ4hS",
    "REC_T_ID" => "0f6342d6-b7c5-11f0-9c05-46861c6ef179",
    "SPC_CLIENTID" => "ejNLWTRZb3hyWkQ4rvejritthrdmrzhs",
    "_hjSessionUser_868286" => "eyJpZCI6ImMzNWNkODBhLWY1ZGQtNTRmZS1hOGE0LTU4NDE2ZGMzYjJjOSIsImNyZWF0ZWQiOjE3NjIxMDA2Mzk4MjAsImV4aXN0aW5nIjp0cnVlfQ==",
    "_gid" => "GA1.2.1552068214.1762590957",
    "SPC_SI" => "BMP5aAAAAABic29KSDBFZ9P4iAIAAAAANk9KVHdWTlo=",
    "_ga_VYF4T4BCNH" => "GS2.1.s1764000692\$o1\$g0\$t1764000692\$j60\$l0\$h0",
    "_ga_QLZF8ZGF0S" => "GS2.1.s1764690892\$o1\$g0\$t1764690898\$j54\$l0\$h0",
    "_fbc" => "fb.1.1767531826673.IwY2xjawPHRH9leHRuA2FlbQIxMABicmlkETFUeFg0dmZ1OTBFekhCQUM1c3J0YwZhcHBfaWQQMjIyMDM5MTc4ODIwMDg5MgABHmesjRcZEKooo9pkgOZ6pvG8CFJKCpya1y7ApjM3s-ADSWithsOLjPNxRZ0G_aem_1FojY-XnL4BJ9oKCWPeKyg",
    "SPC_U" => "815647921",
    "SPC_R_T_ID" => "JpkY4teEjZRM2V+5ByqxkIrKutHXSKs7j/ReV9JGe5fdOgvIA9IY1TyYZ11vDwu8VCOX14Qylo8K/fPtzL4E/6QL8BxgjsBHzZAg+r9MlEflukQ9FX+QFQVwYBxoGv2aTEL9uAnkQB/8rEZUfI31W8R9tT1PcYCNAzEzgdEfLGo=",
    "SPC_R_T_IV" => "Z2ZLT3Z2ak9TOFpLUE5WaA==",
    "SPC_T_ID" => "JpkY4teEjZRM2V+5ByqxkIrKutHXSKs7j/ReV9JGe5fdOgvIA9IY1TyYZ11vDwu8VCOX14Qylo8K/fPtzL4E/6QL8BxgjsBHzZAg+r9MlEflukQ9FX+QFQVwYBxoGv2aTEL9uAnkQB/8rEZUfI31W8R9tT1PcYCNAzEzgdEfLGo=",
    "SPC_T_IV" => "Z2ZLT3Z2ak9TOFpLUE5WaA==",
    "SPC_ST" => ".bXhUTE1KMExNMFZTalNoNUnUfNveTDHwvvN74UPF6A81C4leBVYELYx4NwmBXwJC7ofVwg7PKODCCHGCNMHbGxe2oQSWsG3DOcM8pde/foyjhZZRZWUeGUZTvRZ8DHf5t/zZRiUOnjgsl2nlNz0dz+cxKWhYaHUq7dOYHXWElIuB1YvzwHgw76jDplJ4CSPbQh5wv8qkECVOYYrm69KFNJYOAADBr2/hBdMP/L7mWgg4QSwwasKQsyNhnAVWAS3OyfencBRIJsUGzTt31/t0rw==",
    "csrftoken" => "ZDNDTykLsjRs0xv2QyS27kGEktxIj5iY",
    "language" => "vi",
    "_sapid" => "89d8fb953dccfcfc8c8537977781d4f2d4ebbf542f7ab02d6006ec23",
    "SPC_CDS_CHAT" => "85d2889a-f062-4c5e-9da4-4e0754dde072",
    "SPC_SC_SESSION" => "gYKJ59r4coxSOe6BKN4/HRGtDbmUp+tIvp5nR0VmBgnnPgmHxXkOsSRt0GvZoYFhFfCwQX7cOHBjlV4RzAL1jsKdFjPZErOtY/XXhH/xMJJE12KcwnTlM1aSRQ01l/CNg9cVdrGAXDb1bAS8AMpBjaLmvDXbaJbQWtKvg9x7PFY0oIXuOumh6VnUMwavAELjNq7w4X6mPRCufcpOzKrur6Ho5ez2oNHsHvkX27dz21PMRxXcdIphTPABQiWpdvvA1J+e7SovKjv6F1j2nc2bWlg==_1_815647921",
    "SPC_SC_MAIN_SHOP_SA_UD" => "0",
    "SPC_STK" => "3OHgbBJL1COcfbA701kxibiOIJFIx1tj0LQbkBx9UKtpFKHaLfA/ud/g6a1zEndsLFc8u4UQaFpvOW59PCHPMP4kQqer2TqcLYuT2RkiMq+hlTqhFY54cXNRc41VxVKQFPiIbxKEC6wYFPF2vXKsEz1cs1Etiz638lIg0tv3isQFDNAHlHIfJ8NuZRdyrB2+CmTQ/bspu2gnmd+4yAFROPUfh7m/DycT4LXsMZwFQNhehRkOMKDh2y9MPSwCRr17hN+y73Gv78eH2JLBL9v55556ayDHJ0nC0ULrpA2pQS4OC2NRezseT/C/AwcQwQkKDFS78yiU53QMi61iqjh20X8D/mPxsKYVDmUny+DLiTipODw9Z+BThSoLV5cMp8o5j63fp8pWuP6K35pD0Z+vOQGiLOKT5Y/i4NedT+4FefgsYOwRnfhsw2saPxfNr+auUNaa/Ei7mXBU19KvYhF0R0qWTIRDON56X51d0pSPI6eAxHJ4MQOLYyOOFjzmOfIZ",
    "SC_DFP" => "KvkMnrjfoJIaXGiJxeRBoTqgJnvTHYLo",
    "_ga_3XVGTY3603" => "GS2.1.s1767931225\$o1\$g1\$t1767931249\$j36\$l0\$h0",
    "_med" => "affiliates",
    "AMP_TOKEN" => "%24NOT_FOUND",
    "SPC_EC" => ".cXY1NmlBeUpIMXh3ZENEMYKXv9+DbNMHvSX+BkXa1AV7fQgKwsFNyv3SkdbvV+On21TWgB5StAbzCEvDYZDzMFlTvcZew5s4/Qr1iyJ/kDB8Xh9fG1d/PiyD1E3CZP3NshWaA30OpolEkVTOSjnJc/EmTwSbpKYX8ZzBtNgk6yo5evgpkF3GZLGsJSv5twv4BqaaZHfa8b/HtTHb/FOUlq6/CtsO3mEHgzmYiAH7Bz0z7FK3aIXj3IUOE2O8SN8ACIYjMn7P3CQVz7kP7IItgQ==",
    "_ga" => "GA1.2.599776247.1762071733",
    "_dc_gtm_UA-61914164-6" => "1",
    "shopee_webUnique_ccd" => "wz7tcNlBF1K1gPQFe/ESnw==|Z9s8nLAOT+26q48vxxbRLPXxR7chLS0GapBUHqJ5FpcYuxUcX9hCF0S7/MdXx7j9ONx4l5sMtZU=|56p4k0tlnk3eeW6N|08|3",
    "ds" => "4630d9562fe3bb4f810cc1d2cf8d77bd",
    "_ga_4GPP1ZXG63" => "GS2.1.s1767948204\$o457\$g1\$t1767948280\$j60\$l0\$h870113290"
];

// PASTE HEADERS VÀO ĐÂY
$newHeaders = [
    "accept" => "application/json, text/plain, */*",
    "accept-language" => "vi-VN,vi;q=0.9,fr-FR;q=0.8,fr;q=0.7,en-US;q=0.6,en;q=0.5",
    "af-ac-enc-dat" => "0c05aa96036bb9e5",
    "af-ac-enc-sz-token" => "7TH4x92DuLNKP04nWZbIvg==|a9s8nLAOT+26q48vxxbRLPXxR7chLS0GapBUHveUbpcYuxUcX9hCF0S7/MdXx7j9ONx4l5sMtZU=|56p4k0tlnk3eeW6N|08|3",
    "affiliate-program-type" => "1",
    "content-type" => "application/json; charset=UTF-8",
    "csrf-token" => "iXlbZ5MW-e8DmCjx_eH_vl1h9tLMijcGB0gg",
    "user-agent" => "Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
    "x-sap-ri" => "f8bf6069ba23437e70b5b932050190fe02ab2b7173cedaf7310d",
    "x-sap-sec" => "rLkwPOT8uXAiAD+iTX9iTDYioXXGTu+iEX9+TT7iGrXCTDYifX9OTAqijXXJTWoiDN9aTA+iljWFT9iiPX97TWSiZX94TDyiIr90TuairrWiT8iiiXXPTt0iAXXyTFoiJNXeTtqi9N9STuiiOXWdT8qiCXX4Tq9ibXWNTu4i8N9qTF9iIXXITX9i/XqiTX9iTXFUd2AJTX9iC2QDt2G7Tr9iTX9ieacrmk29Tr9ilX1iTDC5lESiT9NFiXqiTX9ikeyiTXXiTXXBszkfTX9i+98VbX9iTU9fTX90TN9iauiqlX9iT16YTj9izX1iTX9imHngkffdTX9iy6N1BmkdTj9iTXXuef9jTX8FLjWXLbUOeSKCTAP4Tr9iTXXbf++gTX89Tj9iTWFiODb50CJ6JIxMTX9WsUaiTXXn2sd+y9JGSUwW13TihjYlzm3atJT60SXZLFAxaRRNFpMT5AtsA56PEAhqazaIPaGT0Aodh3L6n6fR26ERbaAJerxwlpCRpOaj3fDFpf561XVuYKSsOqiHrUvOH94Vp3JNnpLlEZR6a4cSt6Sg3d+YFN8PKOIvDK2jmI1m6UE5UedSJacUVBJg9nI77Q7MyChu61A3IIBtH64QViUjumqFI1N42eqWqjQ4a6IHujbpPtxUEjsl6k86aA4cAN2iKJJ/iqC+n/dVNT/HCOCXC/Hfb598vYLn4f0GnVxlmAFh0gw8oEOSjKaiDX9iTuG7bicG2T4gAX9iTWXMiUIITX9iJzWvq6l3ryyl9j7naSLz9HbsOkUuldMdCBg9ZE+bdXZbeMQZY7dNknnRfsZgb35X+SYAIN46QpMK/yewUHQmatWTnO3N6I1Tj/DlGhuN7ZOM+SlprsdqhtZk/Qguu8r93/3cjiY2DisknNejuN1MWkuXPFSrvT9CH8Kp3prwW6yNhL9P/xeGMc8ljL1KvzLjIChDLiiZfMxgMkpeux4w+MTb4tfI/ZLvKu2gWe9q4TNZkxePPzqiTXiiTX8/ESIHDN9iTF/WxbJPO+wQYq2PTX9iTX9iTX9iij9iT930TnfZIk9qq1qBrUCCYf7KdMe9Ou1qA9GBbK/oQRkpu6y4BUnnyFA/rIxpLYusCDLBUps3QzNBWobIBnMubcijrJxYsxybFJKCbKMp3r5+wN9iTX9iTX9iTX9i9N9iTW3i1YDQdd4Rn2k4ktmngfjk+84iVX9iTWPgYHFocX2QY01MQ/ImFFyHrcsuLVSCGFhyVbW3kd+4Z0TRcr9iTX9oTX9ibo7MdtMYTmj6dPfteV5vqJGzG6cpPjAQxYAeQGKvgJ1skPnnEV+bbmMiYqI0Oro5xqwJch3wDJqiTX9iDX9iTUAyE45XEBrXTX9iTX9iTX9UTX9iTtSBsAtXs2w4UGloJD4kUICPghHp8g7Fj0gc/BlnXr9YTX9ighwmKVsKnTTYTX9infXQnfbBaJqiTX9i",
    "x-sz-sdk-version" => "1.12.21"
];

// Update to database
try {
    // Update cookies
    $cookiesJson = json_encode($newCookies, JSON_UNESCAPED_UNICODE);
    $stmt = $conn->prepare("UPDATE app_settings SET setting_value = ? WHERE setting_key = 'aff_cookies'");
    $stmt->bind_param("s", $cookiesJson);
    $stmt->execute();
    
    // Update headers
    $headersJson = json_encode($newHeaders, JSON_UNESCAPED_UNICODE);
    $stmt = $conn->prepare("UPDATE app_settings SET setting_value = ? WHERE setting_key = 'aff_headers'");
    $stmt->bind_param("s", $headersJson);
    $stmt->execute();
    
    echo json_encode([
        'success' => true,
        'message' => 'Đã cập nhật cookies và headers thành công!',
        'cookies_count' => count($newCookies),
        'headers_count' => count($newHeaders),
        'csrf_token' => $newCookies['csrftoken'] ?? 'N/A',
        'updated_at' => date('Y-m-d H:i:s')
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
