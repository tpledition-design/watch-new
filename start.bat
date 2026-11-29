@echo off
cd /d "%~dp0"
echo Starting Watch New...
echo Public site: http://127.0.0.1:3000
echo Admin:       http://127.0.0.1:3000/#/admin
start "" http://127.0.0.1:3000
node server.mjs
pause
