@echo off
setlocal

set "APP_DIR=%~dp0app"
set "SERVER=%~dp0serve.ps1"

if not exist "%SERVER%" (
  echo The local launcher server was not found.
  echo Expected: %SERVER%
  pause
  exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SERVER%"
