@echo off
rem ---------------------------------------------------------------------------
rem  Optional: connect to a phone without a cable (Android 11 or newer).
rem
rem  On the phone: Settings - System - Developer options - Wireless debugging
rem    - "Pair device with pairing code" gives an IP:port and a 6-digit code
rem    - the main Wireless debugging screen shows the IP:port to connect to
rem
rem  Run install.bat afterwards - it will pick the phone up automatically.
rem ---------------------------------------------------------------------------
setlocal EnableDelayedExpansion
pushd "%~dp0"

set "ADB="

call :find_adb
if not defined ADB goto no_adb

echo.
echo === Step 1: pair ===
echo Use the IP:port from "Pair device with pairing code" on the phone.
set "PAIR="
set /p "PAIR=Pairing IP:port (leave empty to skip pairing): "
if "%PAIR%"=="" goto connected

set "CODE="
set /p "CODE=Six-digit pairing code: "
if "%CODE%"=="" goto connected

echo.
"%ADB%" pair "%PAIR%" "%CODE%"
echo.

:connected
echo === Step 2: connect ===
echo Use the IP:port shown at the top of the Wireless debugging screen.
set "TARGET="
set /p "TARGET=Debugging IP:port: "
if "%TARGET%"=="" goto done

echo.
"%ADB%" connect "%TARGET%"

:done
echo.
echo Devices:
"%ADB%" devices
echo.
echo If your phone is listed as "device", run install.bat now.
echo Phone shows "offline"? Turn wireless debugging off and on, then retry.
echo.
pause
popd
exit /b 0

:no_adb
echo.
echo adb was not found. Install the Android SDK platform-tools, then try again.
echo.
pause
popd
exit /b 1

rem -------------------------------------------------------------- subroutines
:find_adb
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
    set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
    exit /b
)
where adb >nul 2>&1
if errorlevel 1 exit /b
for /f "usebackq delims=" %%A in (`where adb`) do (
    if not defined ADB set "ADB=%%A"
)
exit /b
