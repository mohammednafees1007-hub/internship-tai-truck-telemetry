@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\college-demo.ps1" %*
if errorlevel 1 echo Startup needs attention. Read the message above; the server may still be running.
pause
