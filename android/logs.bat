@echo off
rem ---------------------------------------------------------------------------
rem  Restarts Cook Today on the connected phone and shows its log live.
rem  Everything is also saved to android\last-log.txt.
rem
rem  If the app crashes or a button does nothing, run this, reproduce the
rem  problem, then press Ctrl+C and read the log.
rem ---------------------------------------------------------------------------
setlocal EnableDelayedExpansion
pushd "%~dp0"

set "PKG=com.whattocook.today"
set "ACT=com.whattocook.today/.MainActivity"
set "ADB="
set "SERIAL=%~1"
set "LOG=%~dp0last-log.txt"

call :find_adb
if not defined ADB goto no_adb

call :pick_device
if not defined SERIAL goto no_device

echo.
echo Restarting Cook Today on %SERIAL%...
"%ADB%" -s %SERIAL% logcat -c >nul 2>&1
"%ADB%" -s %SERIAL% shell am force-stop "%PKG%" >nul 2>&1
"%ADB%" -s %SERIAL% shell am start -n "%ACT%" >nul 2>&1

echo.
echo Logging web and crash messages. Use the app, then press Ctrl+C here.
echo Saving to: %LOG%
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%ADB%' -s '%SERIAL%' logcat -v time -s AndroidRuntime:E chromium:V ActivityManager:I | Tee-Object -FilePath '%LOG%'"

echo.
echo Log saved to %LOG%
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

:no_device
echo.
echo No phone detected over USB. Connect it, enable USB debugging, and try again.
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

:pick_device
if defined SERIAL exit /b
set "FOUND="
"%ADB%" devices > "%TEMP%\cook-today-adb-devices.txt" 2>&1
for /f "usebackq tokens=1,2" %%A in ("%TEMP%\cook-today-adb-devices.txt") do (
    if /i "%%B"=="device" if not defined FOUND set "FOUND=%%A"
)
del "%TEMP%\cook-today-adb-devices.txt" >nul 2>&1
if defined FOUND set "SERIAL=%FOUND%"
exit /b
