<?php
require 'db_connect.php';
header('Content-Type: application/json');

// User provided JSON
$rawJson = '{
    "url": "https://affiliate.shopee.co.id/api/v3/gql",
    "raw_url": "https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink",
    "method": "post",
    "cookies": {
        "_QPWSDCXHZQA": "e53c4185-edaa-4756-949c-33bf0f1a8ad8",
        "REC7iLP4Q": "8a59afd1-a533-409e-a0be-cdd2cec32403",
        "_gcl_au": "1.1.1302215115.1762071733",
        "_fbp": "fb.1.1762071733277.63455226060769444",
        "SPC_F": "z3KY4YoxrZD8022tCyuWy1rLUxJVZ4hS",
        "REC_T_ID": "0f6342d6-b7c5-11f0-9c05-46861c6ef179",
        "SPC_CLIENTID": "ejNLWTRZb3hyWkQ4rvejritthrdmrzhs",
        "_hjSessionUser_868286": "eyJpZCI6ImMzNWNkODBhLWY1ZGQtNTRmZS1hOGE0LTU4NDE2ZGMzYjJjOSIsImNyZWF0ZWQiOjE3NjIxMDA2Mzk4MjAsImV4aXN0aW5nIjp0cnVlfQ==",
        "_gid": "GA1.2.1552068214.1762590957",
        "SPC_SI": "BMP5aAAAAABic29KSDBFZ9P4iAIAAAAANk9KVHdWTlo=",
        "_ga_VYF4T4BCNH": "GS2.1.s1764000692$o1$g0$t1764000692$j60$l0$h0",
        "_med": "affiliates",
        "_ga_QLZF8ZGF0S": "GS2.1.s1764690892$o1$g0$t1764690898$j54$l0$h0",
        "SPC_ST": ".cHJma0VhNWhSVzRDRFFCYnKunBea0ZGzrGVPC/a3qxwK182ofXKADn3PN4t/R6OiP2bbL46TsLPa0TrSLjWZvX6edKwe0GtIY2z47zx2AB3cngUm4LRwzHvGPExlpsV9ytD6FuJFkMDTkSXDV+a9gBHMs+aT6pShzaOjXTGrmlIuvXuvjbSi3c7Yk9aWCu8oYLN9e3N9uaov35CoRae8ogMG1gkAA83M7Ilg5gyJVgnkSFktW7AaJLNHh2S8AMtLkAK0pe4KMrmlnoRftpeKbQ==",
        "SPC_U": "815647921",
        "SPC_T_ID": "TwGv+sAld3aUEdBOfehu5xh0xEu4YoH1ts++M3V4U9m4Z2GwrS9LP/j7VXJ1KCvXVrealOZiANNXeZhUmgs+UOD4mtOcZuYz62zALZ34ZjaGzbRde9VacAu54gGlRLwsUgCAtde6oGcfjUWGY5JKVydah0eeUTVXZmF2nM92DU4=",
        "SPC_T_IV": "RUFlTWNWSG9ydXF4Nmp1WA==",
        "SPC_R_T_ID": "TwGv+sAld3aUEdBOfehu5xh0xEu4YoH1ts++M3V4U9m4Z2GwrS9LP/j7VXJ1KCvXVrealOZiANNXeZhUmgs+UOD4mtOcZuYz62zALZ34ZjaGzbRde9VacAu54gGlRLwsUgCAtde6oGcfjUWGY5JKVydah0eeUTVXZmF2nM92DU4=",
        "SPC_R_T_IV": "RUFlTWNWSG9ydXF4Nmp1WA==",
        "csrftoken": "WBIiozcaKmfnCUML8tJLc1jnUG25D2IQ",
        "language": "vi",
        "_sapid": "89d8fb953dccfcfc8c8537977781d4f2d4ebbf542f7ab02d6006ec23",
        "shopee_webUnique_ccd": "yFABWHjPviIEAwUTNWTcmg%3D%3D%7Czt48nLAOT%2B26q48vxxbRLPXxR7chLS0GapBUHvgJJzYYuxUcX9hCF0S7%2FMdXx7j9ONx4l5sMtZU%3D%7C56p4k0tlnk3eeW6N%7C08%7C3",
        "ds": "9905b9c0e6f883d7d799b463a288aa80",
        "SPC_CDS_CHAT": "e1882cbf-875f-460a-8211-9daa5847a474",
        "_ga": "GA1.2.599776247.1762071733",
        "SPC_EC": ".WXFVZWY3RmVLS282Tko3VGGIFEmIU6LsekhaT5j+2H9HzmNJJD3I5winkJRf9/B7pbvv/cWPiEIyc5Rmj6HeiT0fLH5CLPZNUwn4IrJ2S1rqsV5QXTHcOIjEypUCTRmFLlJW2dosYI6q7thV6BvHeLkJySF0dlS52mcCfK32JKlcPsiLkk8Wh0r7ozI5gQvkur7+kuY0TDzfZN/Zdo7X6x+SI+lqRZ5e38F64CKb2jwFpdpWDdY+uZqYDbqG0QbFDeMX8rXMHYjQHtv9qmum4Q==",
        "_ga_4GPP1ZXG63": "GS2.1.s1765270671$o231$g0$t1765270671$j60$l0$h990386538"
    },
    "headers": {
        "accept": "application/json, text/plain, */*",
        "accept-language": "vi-VN,vi;q=0.9,fr-FR;q=0.8,fr;q=0.7,en-US;q=0.6,en;q=0.5",
        "af-ac-enc-dat": "5c333b89a1c5d3f5",
        "af-ac-enc-sz-token": "PuViTWSnZhgn02tnfIx1aw==|z948nLAOT+26q48vxxbRLPXxR7chLS0GapBUHocxJzYYuxUcX9hCF0S7/MdXx7j9ONx4l5sMtZU=|56p4k0tlnk3eeW6N|08|3",
        "affiliate-program-type": "1",
        "content-type": "application/json; charset=UTF-8",
        "csrf-token": "mHkLEsq5-OiYoq1CAlp2IG-qQ88js_0CKwgA",
        "origin": "https://affiliate.shopee.co.id",
        "priority": "u=1, i",
        "referer": "https://affiliate.shopee.co.id/offer/custom_link",
        "sec-ch-ua": "\"Chromium\";v=\"142\", \"Google Chrome\";v=\"142\", \"Not_A Brand\";v=\"99\"",
        "sec-ch-ua-mobile": "?1",
        "sec-ch-ua-platform": "\"Android\"",
        "sec-fetch-dest": "empty",
        "sec-fetch-mode": "cors",
        "sec-fetch-site": "same-origin",
        "user-agent": "Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
        "x-sap-ri": "96e43769ffe9a2e7cfbeef360501b7a923f3e35c07d6f911308f",
        "x-sap-sec": "vmn3+IjDYziwyf5zzzzzzfVz2zyRzbRzF5mwzZRzbzynzfHzFRyPziRzwRymziAzq5zezz2zlzywzjNz+5zXza5zxzzEzg5zYzykzb6zZzmfzaVzRzzNzizzu5mLzzAzTzy3zbpzn5mczywzCzmjzaRz7zzczfRzqzmAzgAz6AmazypzgzyPzzzzEzbzzzzzzzfxL154zzzzvSB2b2l5zRzzzzzzL8mG8MTAzRzzDzwzzgxC9ErzzzR09zbzzzzzdKjzzbzszzyP5r5mzzzz4zDa1zzzzGAmzzz2z5zzqCHilRzzzw0bzAzzXzwzzzzzpEP4+MLMzzzz9odbIW5NzAzzzzyYLDzyzzlld5mieqqCru/5ziIHzRzzzzy1DJRlzzlAzAzzzmWXHNRCEChIoP/+zzzg5LuzzzmVCXKlES5jLZJk8OJ9fWU9FwqBv3e3ATaLoLypMd6RA2hBu3mOmhDOmdtH5fASimKwDV/MRyVF6WRIk+jEhzRUJ7IvyRdFB+oQza9lEXlX8yU5W0bOv1x9ssSB6fo+fgD3iM8poMj6OvoCT/eFN8CmlTcMbPtUUxOprGYb97mDFvwxhyrcaJcN4wMXBTrjG4JSk2J2ZRBDgYRGrECQi6OGWt5exHvKmUKwqxu5mRSSBTaFedssjQvWpVTjagpI2hIkw2v2kDojBi8UsVA+7QZL4W1jcv08OCfZ6Nxog8wtd8Fn/YtyftHzmzzzzmClkqlkbTJmyzzzzgAM/QcPzzzzCykoVMjHcCH3n4x3JlgrR3oKdjhyk/m20m7FQ0q6eQxUZ0ouk+Gu3bLNVL5xve4TJ8YN9+kPynf/IrYQWDxIVMuBbrDp0wESXeaDXS57GE06OuSlF4QzwhqMQtDOKgkrCqYPLALcReoZXzgU0BJ4W0jbZFV+U3Uve9SKxavE1UYNxaCgqBmuVynlC40xmwnrqVGchgyD0Kw2Rcb4N82aXe4xynMysPmhx61LVc2My3RivPnyrG2zzzAzzzmAyA3AlAzzzfK0vayltPAWnKa6QrwzzzzzzzzzzzzzzijzzzzxNdOJCPkcUcF6Coa8vAYYC/NP+cdNUBVmMf/Smm5eFJGsZ1SFnDbDtL43srkkmz73MlCwfJHhjzE0USHwCdX8it4eIRNFnO4epf/eFA+EjMwzzzzzzzzzzzzzzywzzzz/LQIWicA/9JsJZqV9CFog1Z6rzmAzzzz2L8hfFm0pign7C6kaVfHWZtkOOr52tzShKQcgfOALTBK/GbRzzzzzGzzzzfx+C6VuxOw8tvRSOT5LxjyJKPZxFW7IifO/V6pttF5TxLRsOyR/n4qHLMOngfkHTOI2U6RnxBRAzzzzzzRzzzz9Y5epHX4Zb5zzzzzzzzzzaRzzziPUXHIUW/XD1baWPI/iwUmqo0fdxbUIpBsqddq8pch/oVuAxxCezzzbzzzzF04UKB7YFcwbzzzzGDNIYgwPwDXzzzzz",
        "x-sz-sdk-version": "1.12.21",
        "cookie": "_QPWSDCXHZQA=e53c4185-edaa-4756-949c-33bf0f1a8ad8; REC7iLP4Q=8a59afd1-a533-409e-a0be-cdd2cec32403; _gcl_au=1.1.1302215115.1762071733; _fbp=fb.1.1762071733277.63455226060769444; SPC_F=z3KY4YoxrZD8022tCyuWy1rLUxJVZ4hS; REC_T_ID=0f6342d6-b7c5-11f0-9c05-46861c6ef179; SPC_CLIENTID=ejNLWTRZb3hyWkQ4rvejritthrdmrzhs; _hjSessionUser_868286=eyJpZCI6ImMzNWNkODBhLWY1ZGQtNTRmZS1hOGE0LTU4NDE2ZGMzYjJjOSIsImNyZWF0ZWQiOjE3NjIxMDA2Mzk4MjAsImV4aXN0aW5nIjp0cnVlfQ==; _gid=GA1.2.1552068214.1762590957; SPC_SI=BMP5aAAAAABic29KSDBFZ9P4iAIAAAAANk9KVHdWTlo=; _ga_VYF4T4BCNH=GS2.1.s1764000692$o1$g0$t1764000692$j60$l0$h0; _med=affiliates; _ga_QLZF8ZGF0S=GS2.1.s1764690892$o1$g0$t1764690898$j54$l0$h0; SPC_ST=.cHJma0VhNWhSVzRDRFFCYnKunBea0ZGzrGVPC/a3qxwK182ofXKADn3PN4t/R6OiP2bbL46TsLPa0TrSLjWZvX6edKwe0GtIY2z47zx2AB3cngUm4LRwzHvGPExlpsV9ytD6FuJFkMDTkSXDV+a9gBHMs+aT6pShzaOjXTGrmlIuvXuvjbSi3c7Yk9aWCu8oYLN9e3N9uaov35CoRae8ogMG1gkAA83M7Ilg5gyJVgnkSFktW7AaJLNHh2S8AMtLkAK0pe4KMrmlnoRftpeKbQ==; SPC_U=815647921; SPC_T_ID=TwGv+sAld3aUEdBOfehu5xh0xEu4YoH1ts++M3V4U9m4Z2GwrS9LP/j7VXJ1KCvXVrealOZiANNXeZhUmgs+UOD4mtOcZuYz62zALZ34ZjaGzbRde9VacAu54gGlRLwsUgCAtde6oGcfjUWGY5JKVydah0eeUTVXZmF2nM92DU4=; SPC_T_IV=RUFlTWNWSG9ydXF4Nmp1WA==; SPC_R_T_ID=TwGv+sAld3aUEdBOfehu5xh0xEu4YoH1ts++M3V4U9m4Z2GwrS9LP/j7VXJ1KCvXVrealOZiANNXeZhUmgs+UOD4mtOcZuYz62zALZ34ZjaGzbRde9VacAu54gGlRLwsUgCAtde6oGcfjUWGY5JKVydah0eeUTVXZmF2nM92DU4=; SPC_R_T_IV=RUFlTWNWSG9ydXF4Nmp1WA==; csrftoken=WBIiozcaKmfnCUML8tJLc1jnUG25D2IQ; language=vi; _sapid=89d8fb953dccfcfc8c8537977781d4f2d4ebbf542f7ab02d6006ec23; shopee_webUnique_ccd=yFABWHjPviIEAwUTNWTcmg%3D%3D%7Czt48nLAOT%2B26q48vxxbRLPXxR7chLS0GapBUHvgJJzYYuxUcX9hCF0S7%2FMdXx7j9ONx4l5sMtZU%3D%7C56p4k0tlnk3eeW6N%7C08%7C3; ds=9905b9c0e6f883d7d799b463a288aa80; SPC_CDS_CHAT=e1882cbf-875f-460a-8211-9daa5847a474; _ga=GA1.2.599776247.1762071733; SPC_EC=.WXFVZWY3RmVLS282Tko3VGGIFEmIU6LsekhaT5j+2H9HzmNJJD3I5winkJRf9/B7pbvv/cWPiEIyc5Rmj6HeiT0fLH5CLPZNUwn4IrJ2S1rqsV5QXTHcOIjEypUCTRmFLlJW2dosYI6q7thV6BvHeLkJySF0dlS52mcCfK32JKlcPsiLkk8Wh0r7ozI5gQvkur7+kuY0TDzfZN/Zdo7X6x+SI+lqRZ5e38F64CKb2jwFpdpWDdY+uZqYDbqG0QbFDeMX8rXMHYjQHtv9qmum4Q==; _ga_4GPP1ZXG63=GS2.1.s1765270671$o231$g0$t1765270671$j60$l0$h990386538"
    }
}';

$data = json_decode($rawJson, true);
$cookies_json = json_encode($data['cookies']);
$headers_json = json_encode($data['headers']);

// Update DB
$stmt = $conn->prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)");

$key = 'aff_cookies';
$stmt->bind_param("ss", $key, $cookies_json);
$stmt->execute();

$key = 'aff_headers';
$stmt->bind_param("ss", $key, $headers_json);
$stmt->execute();

echo json_encode(["status" => "success", "message" => "Cookies updated successfully!"]);
?>
