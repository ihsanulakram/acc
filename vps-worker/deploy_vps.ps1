# Shopee Worker v5.1 - Deploy to VPS
# Run: powershell -ExecutionPolicy Bypass -File deploy_vps.ps1

$VPS_HOST = "103.232.121.96"
$VPS_USER = "root"
$VPS_PASS = "Shopee@2026"
$VPS_DIR  = "/root/shopee-worker"
$LOCAL_DIR = $PSScriptRoot

Write-Host ""
Write-Host "============================================================"
Write-Host "  DEPLOY WORKER v5.1 TO VPS"
Write-Host "============================================================"
Write-Host ""

# Check SSH is available
$sshPath = (Get-Command ssh.exe -ErrorAction SilentlyContinue).Source
$scpPath = (Get-Command scp.exe -ErrorAction SilentlyContinue).Source
if (-not $sshPath -or -not $scpPath) {
    Write-Host "[ERROR] OpenSSH not found! Please install OpenSSH." -ForegroundColor Red
    Write-Host "Install: Settings > Apps > Optional Features > OpenSSH" -ForegroundColor Yellow
    pause
    exit 1
}
Write-Host "[OK] OpenSSH found: $sshPath" -ForegroundColor Green

# Create temp batch file for password-based SSH/SCP
$tmpBatch = "$env:TEMP\vps_deploy_$PID.bat"
$tmpSshBatch = "$env:TEMP\vps_ssh_$PID.bat"

# Files to upload
$files = @("worker.js", "login_on_vps.js", "package.json", "setup_vps.sh")

Write-Host ""
Write-Host "[1/4] Uploading files..."
foreach ($file in $files) {
    $src = Join-Path $LOCAL_DIR $file
    if (-not (Test-Path $src)) {
        Write-Host "  [SKIP] $file - not found" -ForegroundColor Yellow
        continue
    }
    Write-Host "  Uploading $file..." -NoNewline

    # Use echo password | scp approach via cmd
    $cmd = "echo $VPS_PASS | scp -o StrictHostKeyChecking=no `"$src`" `"$VPS_USER@$VPS_HOST`:$VPS_DIR/$file`""
    $proc = Start-Process cmd.exe -ArgumentList "/c",$cmd -NoNewWindow -Wait -PassThru
    if ($proc.ExitCode -eq 0) {
        Write-Host " OK" -ForegroundColor Green
    } else {
        Write-Host " FAILED (exit $($proc.ExitCode))" -ForegroundColor Red
        Write-Host "  Cmd: $cmd"
    }
}

Write-Host ""
Write-Host "[2/4] Running setup on VPS..."
$setupCmd = "echo $VPS_PASS | ssh -o StrictHostKeyChecking=no -o BatchMode=yes $VPS_USER@$VPS_HOST `"cd $VPS_DIR && bash setup_vps.sh`""
Write-Host "  Running setup script on VPS..." -NoNewline
$proc = Start-Process cmd.exe -ArgumentList "/c",$setupCmd -NoNewWindow -Wait -PassThru
if ($proc.ExitCode -eq 0) {
    Write-Host " OK" -ForegroundColor Green
} else {
    Write-Host " FAILED (exit $($proc.ExitCode))" -ForegroundColor Red
    Write-Host "  Run manually: ssh $VPS_USER@$VPS_HOST, then: cd $VPS_DIR && bash setup_vps.sh" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "[3/4] Checking worker status..."
$checkCmd = "echo $VPS_PASS | ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST `"pm2 list; pm2 logs shopee-worker --lines 10 --nostream`" 2>&1"
$proc = Start-Process cmd.exe -ArgumentList "/c",$checkCmd -NoNewWindow -Wait -PassThru
Write-Host ""

Write-Host "============================================================"
Write-Host "  DEPLOY COMPLETE!" -ForegroundColor Green
Write-Host "============================================================"
Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. If session not exists, login: ssh $VPS_USER@$VPS_HOST"
Write-Host "     Then: cd $VPS_DIR && node login_on_vps.js"
Write-Host "  2. Login Shopee on noVNC screen"
Write-Host "  3. Ctrl+C when success"
Write-Host "  4. pm2 restart shopee-worker"
Write-Host ""
Write-Host "Or check PM2:"
Write-Host "  ssh $VPS_USER@$VPS_HOST `"pm2 logs shopee-worker`""
Write-Host ""

# Cleanup
Remove-Item $tmpBatch -ErrorAction SilentlyContinue
Remove-Item $tmpSshBatch -ErrorAction SilentlyContinue

pause
