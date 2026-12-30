@echo off
title Dolmen
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\start.ps1" %*
if errorlevel 1 (
    pause
    exit /b 1
)
