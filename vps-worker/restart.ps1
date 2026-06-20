$pass = ConvertTo-SecureString 'Shopee@2026' -AsPlainText -Force
$creds = New-Object System.Management.Automation.PSCredential ('root', $pass)
Invoke-Command -ComputerName '103.232.121.96' -Credential $creds -ScriptBlock {
    cd /root/shopee-worker
    & /usr/local/lib/node_modules/pm2/bin/pm2 restart shopee-worker
    Start-Sleep 3
    & /usr/local/lib/node_modules/pm2/bin/pm2 logs --lines 30
}
