@echo off
rem ---------------------------------------------------------------------------
rem  Builds the APK (unless --no-build is given), installs it on a phone over
rem  USB, and launches it.
rem
rem    install.bat                 build + install on the only connected phone
rem    install.bat --no-build      install the existing APK as-is
rem    install.bat SERIAL          use a specific device (see adb devices)
rem ---------------------------------------------------------------------------
setlocal EnableDelayedExpansion
pushd "%~dp0"

set "PKG=com.whattocook.today"
set "ACT=com.whattocook.today/.MainActivity"
set "APK=%~dp0what-to-cook-today.apk"
set "ADB="
set "SERIAL="
set "DO_BUILD=1"

:parse_args
if "%~1"=="" goto args_done
if /i "%~1"=="--no-build" (
    set "DO_BUILD=0"
    shift
    goto parse_args
)
set "SERIAL=%~1"
shift
goto parse_args
:args_done

call :find_adb
if not defined ADB goto no_adb

echo.
echo [1/3] Building the APK...
if "%DO_BUILD%"=="0" (
    if not exist "%APK%" goto build_failed
    echo       skipped, using the existing APK
    goto built
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build.ps1"
if errorlevel 1 goto build_failed
:built

echo.
echo [2/3] Looking for a connected phone...
call :pick_device
if not defined SERIAL goto no_device

echo.
echo [3/3] Installing on %SERIAL%
"%ADB%" -s %SERIAL% install -r "%APK%"
if errorlevel 1 goto install_failed

"%ADB%" -s %SERIAL% shell am start -n "%ACT%" >nul 2>&1

echo.
echo Done. "Cook Today" is on the phone and should be open now.
echo   logs.bat       watch the log while you poke at the app
echo   uninstall.bat  remove it from the phone
echo.
pause
popd
exit /b 0

rem ------------------------------------------------------------------ errors
:no_adb
echo.
echo adb was not found. Install the Android SDK platform-tools, then try again.
echo Looked in:
echo   %LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe
echo.
pause
popd
exit /b 1

:build_failed
echo.
echo Build failed, so nothing was installed. Read the messages above.
echo.
pause
popd
exit /b 1

:no_device
if not defined UNAUTH goto no_phone_at_all
echo.
echo Phone %UNAUTH% is connected, but this PC is not allowed to use it yet.
echo   1. Unlock the phone and look for an "Allow USB debugging?" prompt.
echo   2. Tap "Allow" - tick "Always allow from this computer" if offered.
echo   3. If no prompt appears, unplug the cable and plug it back in.
echo   4. Run install.bat again.
echo.
pause
popd
exit /b 1

:no_phone_at_all
echo.
echo No phone detected over USB.
echo.
echo Check, in this order:
echo   1. On the phone: Settings - About phone - tap "Build number" 7 times.
echo   2. Settings - System - Developer options - turn on "USB debugging".
echo   3. Plug in the cable and pick "File transfer" in the phone notification.
echo   4. Unlock the phone and tap "Allow" on the USB debugging prompt.
echo   5. Run install.bat again.
echo.
echo Already paired wirelessly? Run:  adb connect PHONE_IP:PORT
echo      then run install.bat again.
echo.
pause
popd
exit /b 1

:install_failed
echo.
echo The install command failed. Common reasons:
echo   - A copy of this app signed with a different key is already installed.
echo     Run uninstall.bat, then run install.bat again.
echo   - The phone is in charging-only USB mode (see step 3 above).
echo   - The phone's screen is locked, so it refused the install.
echo   - "INSTALL_FAILED_INSUFFICIENT_STORAGE": free up some space.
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
set "UNAUTH="
"%ADB%" devices > "%TEMP%\cook-today-adb-devices.txt" 2>&1
for /f "usebackq tokens=1,2" %%A in ("%TEMP%\cook-today-adb-devices.txt") do (
    if /i "%%B"=="device" if not defined FOUND set "FOUND=%%A"
    if /i "%%B"=="unauthorized" if not defined UNAUTH set "UNAUTH=%%A"
    if /i "%%B"=="offline" if not defined UNAUTH set "UNAUTH=%%A"
)
del "%TEMP%\cook-today-adb-devices.txt" >nul 2>&1
if defined FOUND set "SERIAL=%FOUND%"
exit /b
