@echo off
if not exist ".venv\Scripts\python.exe" (
  where py >nul 2>nul
  if errorlevel 1 (python -m venv .venv) else (py -3 -m venv .venv)
)
if not exist ".venv\Scripts\python.exe" (
  echo Install Python 3.11 or higher from python.org and run this again.
  exit /b 1
)
.venv\Scripts\python.exe -m pip install --disable-pip-version-check -q -r requirements.txt
exit /b %errorlevel%
