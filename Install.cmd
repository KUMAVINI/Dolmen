@echo off
title Dolmen
if not exist "%~dp0setup\install.ps1" (
    echo Extract the whole ZIP first, then run Install.cmd in the extracted folder.
    pause
    exit /b 1
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\install.ps1" %*
if errorlevel 1 (
    pause
    exit /b 1
)
