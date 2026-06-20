@echo off
echo ========================================================
echo DANG UPLOAD FILE LEN VPS (Chi cac file can thiet)...
echo (Nhap password: _!81-bZltk khi duoc hoi)
echo ========================================================

cd /d "c:\Users\ADMIN\Downloads\Tool Flash sale\shopee-hunter\vps-worker"

:: Chi upload cac file can thiet, BO QUA node_modules
scp worker.js login_on_vps.js package.json session.json setup.sh install_vnc.sh worker.html root@103.232.121.96:/root/shopee-worker/

echo.
echo ========================================================
echo XONG! DA UPLOAD THANH CONG.
echo Hay quay lai cua so VPS den de cai dat tiep.
echo ========================================================
pause
