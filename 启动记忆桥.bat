@echo off
chcp 65001 >nul
title Hajimi Memory Bridge (:8769)
cd /d "%~dp0"
echo [Hajimi Memory Bridge] Starting local server on http://127.0.0.1:8769 ...
python "%~dp0bridge_server.py" 8769
pause
