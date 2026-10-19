@echo off
title Volvo Truck Telematics - Localhost Server
echo ========================================================
echo   Starting Volvo Truck Fleet Telematics Localhost Server
echo ========================================================
echo.
echo Dashboard URL: http://localhost:8000
echo.
echo Opening browser...
start http://localhost:8000
echo.
cd /d "S:\TRUCK TELEMATICS"
py -3 -m http.server 8000
pause

