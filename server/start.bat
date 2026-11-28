@echo off
setlocal
cd /d "%~dp0.."

set PORT=%~1
if "%PORT%"=="" set PORT=8765

if not exist "server\build" mkdir "server\build"

javac --add-modules jdk.httpserver -encoding UTF-8 -d "server\build" "server\GroqServer.java"
if errorlevel 1 (
  echo Could not compile the server. Is JDK 21 on your PATH?
  exit /b 1
)

java --add-modules jdk.httpserver -cp "server\build" GroqServer "%CD%" %PORT%
