@echo off
rem ---------------------------------------------------------------------------
rem  Builds the Cook Today APK.
rem  Double-click this file, or run it from a terminal.
rem ---------------------------------------------------------------------------
setlocal
pushd "%~dp0"

echo ============================================
echo   Building Cook Today APK
echo ============================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build.ps1" %*
if errorlevel 1 goto failed

echo.
echo The APK is ready:
echo   %~dp0what-to-cook-today.apk
echo.
echo Connect your phone and run install.bat to put it on the device.
echo.
pause
popd
exit /b 0

:failed
echo.
echo Build failed. Read the messages above.
echo If the Android SDK is missing, install it or set ANDROID_HOME.
echo.
pause
popd
exit /b 1
