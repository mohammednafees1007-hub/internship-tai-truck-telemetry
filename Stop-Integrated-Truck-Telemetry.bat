@echo off
call "%~dp0apps\dashboard\Truck-Tracking.bat" stop %*
exit /b %errorlevel%
