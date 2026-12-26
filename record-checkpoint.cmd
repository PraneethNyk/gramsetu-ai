@echo off
setlocal
cd /d "%~dp0"
call setup.cmd || goto failed
.venv\Scripts\python.exe -m pip install --disable-pip-version-check -q -r tools\requirements.txt || goto failed
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "GRAMSETU_CHROME=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "GRAMSETU_CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if defined GRAMSETU_CHROME (
  .venv\Scripts\python.exe -m playwright install ffmpeg || goto failed
) else (
  .venv\Scripts\python.exe -m playwright install chromium --only-shell || goto failed
)
.venv\Scripts\python.exe tools\record.py || goto failed
start "" explorer.exe /select,"%CD%\recordings\checkpoint-2.mp4"
goto end
:failed
echo Recording failed. Check your internet, Python and Sarvam key. Do not share any credentials.
:end
pause
