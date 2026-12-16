@echo off
cd /d "%~dp0"
echo MAFIA: UNDERWORLD ONLINE
if not exist node_modules (
  echo Instalace zavislosti...
  call npm install
  if errorlevel 1 (
    echo Instalace se nezdarila. Zkontroluj internet a Node.js.
    pause
    exit /b 1
  )
)
call npm start
pause
