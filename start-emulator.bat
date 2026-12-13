@echo off
rem Double-click to open the Android emulator and run Ne Pisirsem? in Expo Go.
rem Close this window (or press Ctrl+C) to stop the dev server; close the emulator window to stop it.
title Ne Pisirsem? - emulator
setlocal

set "SDK=%LOCALAPPDATA%\Android\Sdk"
set "AVD=nepisirsem_api34"
set "ANDROID_HOME=%SDK%"
set "PATH=%SDK%\platform-tools;%ProgramFiles%\nodejs;%PATH%"
cd /d "%~dp0"

if not exist "%SDK%\emulator\emulator.exe" (
  echo Android SDK not found at %SDK%
  pause
  exit /b 1
)

adb devices | find "emulator-" >nul
if %errorlevel%==0 (
  echo An emulator is already running.
  goto booted
)

echo Starting emulator %AVD% ...
start "Android emulator" "%SDK%\emulator\emulator.exe" -avd %AVD%

echo Waiting for Android to boot (about a minute) ...
adb wait-for-device
:waitboot
set "BOOT="
for /f "delims=" %%b in ('adb shell getprop sys.boot_completed 2^>nul') do set "BOOT=%%b"
if not "%BOOT%"=="1" (
  timeout /t 2 /nobreak >nul
  goto waitboot
)

:booted
echo Emulator ready. Starting the app ...
call npx expo start --android
pause
