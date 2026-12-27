@echo off
cd /d "%~dp0.."
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -B studio.py %*
) else (
  python -B studio.py %*
)
if errorlevel 1 pause
