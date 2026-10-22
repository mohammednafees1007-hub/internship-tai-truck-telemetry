@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\college-demo.ps1" %*
set "taskExit=%errorlevel%"
if not "%taskExit%"=="0" echo Startup needs attention. Read the message above.
pause
exit /b %taskExit%
