@echo off
rem General Media Tech - staff app shortcut for Windows.
rem Creates a Desktop and Start Menu shortcut that opens the system in its own window
rem (Edge or Chrome "app mode"). No admin rights, no programs are downloaded or installed.
rem This file is UTF-8 without BOM: keep the chcp line before any Arabic text.
chcp 65001 >nul
setlocal DisableDelayedExpansion
set "GMT_NAME=مجموعة ميديا تيك"
set "GMT_URL=https://general-media-tech.github.io/system__V/home.html"
set "GMT_ICO_URL=https://general-media-tech.github.io/system__V/gmt-app.ico"
set "GMT_DIR=%LOCALAPPDATA%\GMT"

set "GMT_BROWSER="
if not defined GMT_BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "GMT_BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined GMT_BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "GMT_BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined GMT_BROWSER if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "GMT_BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not defined GMT_BROWSER if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "GMT_BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined GMT_BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "GMT_BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined GMT_BROWSER echo Microsoft Edge or Google Chrome was not found on this computer.
if not defined GMT_BROWSER pause
if not defined GMT_BROWSER exit /b 1

rem The icon is optional: without it the shortcut shows the browser icon.
if not exist "%GMT_DIR%" mkdir "%GMT_DIR%"
pushd "%GMT_DIR%"
curl.exe -fsSL --max-time 30 -o gmt-app.ico "%GMT_ICO_URL%" 2>nul
popd

rem Windows has no built-in cmd command for shortcuts, so one inline PowerShell command creates them.
rem The .lnk is saved under an English name first, then copied to its Arabic name.
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $tmp=Join-Path $env:PUBLIC 'gmt-shortcut.lnk'; $s=(New-Object -ComObject WScript.Shell).CreateShortcut($tmp); $s.TargetPath=$env:GMT_BROWSER; $s.Arguments='--app=' + $env:GMT_URL; if (Test-Path -LiteralPath (Join-Path $env:GMT_DIR 'gmt-app.ico')) { $s.IconLocation='%%LOCALAPPDATA%%\GMT\gmt-app.ico,0' }; $s.Save(); foreach ($d in 'Desktop','Programs') { Copy-Item -LiteralPath $tmp -Destination (Join-Path ([Environment]::GetFolderPath($d)) ($env:GMT_NAME + '.lnk')) -Force }; Remove-Item -LiteralPath $tmp"
if errorlevel 1 echo Could not create the shortcut. Please send a photo of this window to your manager.
if errorlevel 1 pause
if errorlevel 1 exit /b 1

echo Done. The shortcut is on your Desktop and in the Start Menu.
start "" "%GMT_BROWSER%" --app=%GMT_URL%
timeout /t 5 >nul
