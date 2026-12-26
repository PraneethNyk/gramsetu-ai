@echo off
setlocal
cd /d "%~dp0"
call setup.cmd || goto failed
.venv\Scripts\python.exe tools\launch.py
:failed
pause
