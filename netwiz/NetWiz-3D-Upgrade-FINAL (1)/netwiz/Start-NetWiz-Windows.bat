@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8080"
  py -3 -m http.server 8080
  goto :end
)
where python >nul 2>nul
if not errorlevel 1 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8080"
  python -m http.server 8080
  goto :end
)
echo Khong tim thay Python. Cai Python hoac mo thu muc nay bang VS Code va chay Live Server.
pause
:end
endlocal
