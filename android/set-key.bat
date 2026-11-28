@echo off
setlocal
if "%~1"=="" goto prompt
set "KEY=%~1"
goto run

:prompt
set /p KEY=Paste your Groq key (gsk_...) and press Enter: 
if "%KEY%"=="" goto empty

:run
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0set-key.ps1" -Key "%KEY%"
goto done

:empty
echo No key entered.

:done
echo.
pause
