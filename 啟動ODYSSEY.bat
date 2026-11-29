@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "ODYSSEY_URL=http://127.0.0.1:8765/index.html"
where node >nul 2>nul
if not errorlevel 1 (
  start "ODYSSEY 本機伺服器" /B node start_server.js
  goto OPEN_GAME
)
where py >nul 2>nul
if not errorlevel 1 (
  start "ODYSSEY 本機伺服器" /B py -m http.server 8765 --bind 127.0.0.1
  goto OPEN_GAME
)
where python >nul 2>nul
if not errorlevel 1 (
  start "ODYSSEY 本機伺服器" /B python -m http.server 8765 --bind 127.0.0.1
  goto OPEN_GAME
)
echo 找不到 Node.js 或 Python。請安裝其中一種，或手動開啟 index.html。
pause
exit /b 1
:OPEN_GAME
timeout /t 2 /nobreak >nul
start "" "%ODYSSEY_URL%"
echo ODYSSEY 已嘗試在瀏覽器開啟。
echo 請保持本視窗與本機伺服器運作，關閉伺服器視窗會停止遊戲資源服務。
echo 若瀏覽器未自動開啟，請前往 %ODYSSEY_URL%
pause
