@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set "URL=http://127.0.0.1:8787/"

rem Reuse the local server if it is already running.
powershell -NoProfile -Command "try { $r=Invoke-WebRequest -Uri '%URL%' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){ exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
  start "" "%URL%"
  exit /b 0
)

rem Prefer the Python bundled with DeepSeek Harness, then fall back to PATH.
set "PY=C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
if not exist "%PY%" set "PY="
if not defined PY (
  where python >nul 2>nul && set "PY=python"
)
if not defined PY (
  where py >nul 2>nul && set "PY=py -3"
)
if not defined PY (
  echo 没有找到 Python。请先安装 Python 3，或直接双击 index.html 浏览。
  pause
  exit /b 1
)

start "雷先生作品集本地服务" /min %PY% -m http.server 8787 --bind 127.0.0.1
ping -n 3 127.0.0.1 >nul
start "" "%URL%"
exit /b 0
