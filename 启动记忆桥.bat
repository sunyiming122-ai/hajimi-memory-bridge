@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [哈基米记忆桥] 正在启动本地服务 (http://127.0.0.1:8769)...
python "%~dp0bridge_server.py" 8769
pause
