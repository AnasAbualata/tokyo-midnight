@echo off
cd /d "%~dp0"
if not exist "node_modules\vite" (
  call npm ci
  if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
  call npm run build
  if errorlevel 1 goto failed
)
call npm run preview -- --open
if not errorlevel 1 exit /b 0
:failed
echo Launch failed. Please check the messages above.
pause
