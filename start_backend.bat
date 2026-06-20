@echo off
echo ===================================================
echo   SHOPEE HUNTER BACKEND SERVER
echo   Starting PHP server at http://localhost:8000
echo ===================================================
echo.
echo Closing any existing process on port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8000" ^| find "LISTENING"') do taskkill /f /pid %%a >nul 2>&1

echo Starting Server...
echo Please leave this window OPEN while using the tool.
echo.
"C:\xampp\php\php.exe" -S localhost:8000 -t backend

pause
