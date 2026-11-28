@echo off
rem ---------------------------------------------------------------------------
rem  Uninstalls Cook Today from the connected phone.
rem  This also deletes the app's saved data (pantry, cooked history).
rem ---------------------------------------------------------------------------
setlocal EnableDelayedExpansion
pushd "%~dp0"

set "PKG=com.whattocook.today"
set "ADB="
set "SERIAL=%~1"

call :find_adb
if not defined ADB goto no_adb

call :pick_device
if not defined SERIAL goto no_device

echo.
echo This deletes Cook Today and its saved pantry / cooked history on %SERIAL%.
set "ANSWER="
set /p "ANSWER=Uninstall? [y/N] "
if /i not "%ANSWER%"=="y" goto cancelled

"%ADB%" -s %SERIAL% uninstall "%PKG%"
if errorlevel 1 goto uninstall_failed

echo.
echo Uninstalled.
echo.
pause
popd
exit /b 0

:cancelled
echo.
echo Cancelled. Nothing was removed.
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

:uninstall_failed
echo.
echo Uninstall failed. Is the app actually installed on this phone?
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
