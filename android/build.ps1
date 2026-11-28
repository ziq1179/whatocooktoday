#requires -Version 5.1
<#
    Builds a signed, installable APK without Gradle or Android Studio.

    Requires the Android SDK (build-tools + a platform). If ANDROID_HOME is not set,
    the standard %LOCALAPPDATA%\Android\Sdk location is used.

    Usage:
        powershell -ExecutionPolicy Bypass -File android\build.ps1
#>
[CmdletBinding()]
param(
    [string]$SdkPath,
    [string]$OutputName = "what-to-cook-today.apk"
)

$ErrorActionPreference = "Stop"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$repo = Split-Path -Parent $here
$src = Join-Path $here "app\src\main"
$build = Join-Path $here "build"

function Stop-WithError([string]$Message) {
    Write-Host ""
    Write-Host "BUILD FAILED: $Message" -ForegroundColor Red
    exit 1
}

function Invoke-Tool([string]$Tool, [string[]]$Arguments) {
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) {
        Stop-WithError "$([System.IO.Path]::GetFileName($Tool)) exited with code $LASTEXITCODE"
    }
}

# ---------------------------------------------------------------- locate SDK

if (-not $SdkPath) {
    if ($env:ANDROID_HOME) { $SdkPath = $env:ANDROID_HOME }
    elseif ($env:ANDROID_SDK_ROOT) { $SdkPath = $env:ANDROID_SDK_ROOT }
    elseif (Test-Path "$env:LOCALAPPDATA\Android\Sdk") { $SdkPath = "$env:LOCALAPPDATA\Android\Sdk" }
}

if (-not $SdkPath -or -not (Test-Path $SdkPath)) {
    Stop-WithError "Android SDK not found. Set ANDROID_HOME, or install it with the command-line tools."
}

$buildTools = Get-ChildItem (Join-Path $SdkPath "build-tools") -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match '^\d+(\.\d+)*$' } |
    Sort-Object { [version]$_.Name } -Descending |
    Select-Object -First 1

if (-not $buildTools) {
    Stop-WithError "No build-tools installed. Run: sdkmanager `"build-tools;34.0.0`""
}

$platformJar = Join-Path $SdkPath "platforms\android-34\android.jar"
if (-not (Test-Path $platformJar)) {
    $platform = Get-ChildItem (Join-Path $SdkPath "platforms") -Directory -ErrorAction SilentlyContinue |
        Where-Object { Test-Path (Join-Path $_.FullName "android.jar") } |
        Sort-Object Name -Descending |
        Select-Object -First 1
    if ($platform) { $platformJar = Join-Path $platform.FullName "android.jar" }
}

if (-not (Test-Path $platformJar)) {
    Stop-WithError "No Android platform installed. Run: sdkmanager `"platforms;android-34`""
}

$aapt2 = Join-Path $buildTools.FullName "aapt2.exe"
$d8 = Join-Path $buildTools.FullName "d8.bat"
$zipalign = Join-Path $buildTools.FullName "zipalign.exe"
$apksigner = Join-Path $buildTools.FullName "apksigner.bat"

foreach ($tool in @($aapt2, $d8, $zipalign, $apksigner)) {
    if (-not (Test-Path $tool)) { Stop-WithError "Missing SDK tool: $tool" }
}

Write-Host "SDK:         $SdkPath"
Write-Host "Build tools: $($buildTools.Name)"
Write-Host "Platform:    $platformJar"

# ---------------------------------------------------------------- sync web assets

$assets = Join-Path $src "assets"
New-Item -ItemType Directory -Force -Path $assets | Out-Null

foreach ($name in @("index.html", "styles.css", "app.js", "recipes.js", "ai.js", "scanner.js", "chef.js", "logo.png")) {
    $from = Join-Path $repo $name
    if (-not (Test-Path $from)) { Stop-WithError "Missing web asset: $from" }
    Copy-Item $from (Join-Path $assets $name) -Force
}

# ---------------------------------------------------------------- clean

if (Test-Path $build) { Remove-Item $build -Recurse -Force }
foreach ($dir in @("gen", "classes", "dex")) {
    New-Item -ItemType Directory -Force -Path (Join-Path $build $dir) | Out-Null
}

# ---------------------------------------------------------------- resources

Write-Host "Compiling resources..."
Invoke-Tool $aapt2 @(
    "compile", "--dir", (Join-Path $src "res"),
    "-o", (Join-Path $build "res.zip")
)

Invoke-Tool $aapt2 @(
    "link",
    "-o", (Join-Path $build "unsigned.apk"),
    "-I", $platformJar,
    "--manifest", (Join-Path $src "AndroidManifest.xml"),
    "-R", (Join-Path $build "res.zip"),
    "--java", (Join-Path $build "gen"),
    "--min-sdk-version", "26",
    "--target-sdk-version", "34",
    "-A", $assets,
    "--auto-add-overlay"
)

# ---------------------------------------------------------------- java

Write-Host "Compiling Java..."
Invoke-Tool "javac" @(
    "-source", "8", "-target", "8", "-Xlint:-options",
    "-bootclasspath", $platformJar,
    "-d", (Join-Path $build "classes"),
    (Join-Path $src "java\com\whattocook\today\MainActivity.java"),
    (Join-Path $src "java\com\whattocook\today\CameraStore.java"),
    (Join-Path $src "java\com\whattocook\today\ScanBridge.java"),
    (Join-Path $src "java\com\whattocook\today\Secrets.java"),
    (Join-Path $build "gen\com\whattocook\today\R.java")
)

Invoke-Tool "jar" @(
    "--create",
    "--file", (Join-Path $build "classes.jar"),
    "-C", (Join-Path $build "classes"), "."
)

# ---------------------------------------------------------------- dex

Write-Host "Dexing..."
Invoke-Tool $d8 @(
    "--lib", $platformJar,
    "--min-api", "26",
    "--output", (Join-Path $build "dex"),
    (Join-Path $build "classes.jar")
)

# Add classes.dex to the APK without disturbing aapt2's stored entries.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = Join-Path $build "unsigned.apk"
$dexFile = Join-Path $build "dex\classes.dex"

$zip = [System.IO.Compression.ZipFile]::Open($apkPath, [System.IO.Compression.ZipArchiveMode]::Update)
try {
    $existing = $zip.GetEntry("classes.dex")
    if ($existing) { $existing.Delete() }

    $entry = $zip.CreateEntry("classes.dex", [System.IO.Compression.CompressionLevel]::NoCompression)
    $entryStream = $entry.Open()
    $fileStream = [System.IO.File]::OpenRead($dexFile)
    try {
        $fileStream.CopyTo($entryStream)
    } finally {
        $fileStream.Dispose()
        $entryStream.Dispose()
    }
} finally {
    $zip.Dispose()
}

# Android 11+ refuses to install if resources.arsc is compressed.
$check = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
try {
    $arsc = $check.GetEntry("resources.arsc")
    if ($arsc -and $arsc.CompressedLength -ne $arsc.Length) {
        Stop-WithError "resources.arsc was compressed by the zip step; Android 11+ would reject the APK."
    }
} finally {
    $check.Dispose()
}

# ---------------------------------------------------------------- align + sign

Write-Host "Aligning..."
$aligned = Join-Path $build "aligned.apk"
Invoke-Tool $zipalign @("-f", "-p", "4", $apkPath, $aligned)

$keystore = Join-Path $here "debug.keystore"
if (-not (Test-Path $keystore)) {
    Write-Host "Creating debug keystore..."
    Invoke-Tool "keytool" @(
        "-genkeypair",
        "-keystore", $keystore,
        "-storepass", "android",
        "-keypass", "android",
        "-alias", "androiddebugkey",
        "-dname", "CN=Android Debug,O=Android,C=US",
        "-keyalg", "RSA",
        "-keysize", "2048",
        "-validity", "10000"
    )
}

Write-Host "Signing..."
$final = Join-Path $here $OutputName
Invoke-Tool $apksigner @(
    "sign",
    "--ks", $keystore,
    "--ks-key-alias", "androiddebugkey",
    "--ks-pass", "pass:android",
    "--key-pass", "pass:android",
    "--out", $final,
    $aligned
)

Invoke-Tool $apksigner @("verify", "--print-certs", $final)

$sizeMb = [math]::Round((Get-Item $final).Length / 1MB, 2)
Write-Host ""
Write-Host "APK built: $final ($sizeMb MB)" -ForegroundColor Green
Write-Host "Install on a connected phone with: adb install -r `"$final`""
