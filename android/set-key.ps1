#requires -Version 5.1
<#
    Writes the shared Groq key into the Android app.

    The key is stored obfuscated (base64 of UTF-8 bytes XORed with a fixed mask)
    in app\src\main\res\values\secrets.xml. It is never put in the web assets, so
    the page and localStorage never see it.

    Usage:
        powershell -ExecutionPolicy Bypass -File android\set-key.ps1 -Key "gsk_..."
        powershell -ExecutionPolicy Bypass -File android\set-key.ps1 -Clear
#>
[CmdletBinding()]
param(
    [string]$Key,
    [switch]$Clear
)

$ErrorActionPreference = "Stop"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$target = Join-Path $here "app\src\main\res\values\secrets.xml"

if (-not $Clear) {
    if (-not $Key) {
        Write-Host "Pass -Key `"gsk_...`" or -Clear." -ForegroundColor Red
        exit 1
    }

    $Key = $Key.Trim()
    if ($Key -notmatch '^gsk_[A-Za-z0-9_\-]+$') {
        Write-Host "That does not look like a Groq key (expected to start with gsk_)." -ForegroundColor Red
        exit 1
    }
}

$encoded = ""
if (-not $Clear) {
    # Must match Secrets.MASK in Secrets.java.
    $mask = [System.Text.Encoding]::UTF8.GetBytes("whattocooktoday!")
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Key)
    for ($i = 0; $i -lt $bytes.Length; $i++) {
        $bytes[$i] = $bytes[$i] -bxor $mask[$i % $mask.Length]
    }
    $encoded = [Convert]::ToBase64String($bytes)
}

$xml = @"
<?xml version="1.0" encoding="utf-8"?>
<!--
    The shared Groq key for the fridge scan, stored obfuscated: base64 of the
    UTF-8 bytes XORed with a fixed mask. Do not edit by hand - run
    android\set-key.bat and it rewrites this file.

    Obscurity only. Anyone who unpacks the APK can recover this key, so treat it
    as public, cap its spend on Groq, and rotate it here if it ever leaks.
-->
<resources>
    <string name="groq_key" translatable="false">$encoded</string>
</resources>
"@

$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($target, $xml + "`r`n", $utf8)

if ($Clear) {
    Write-Host "Removed the built-in key. The app will ask each user for their own." -ForegroundColor Green
} else {
    Write-Host "Stored the key in $target" -ForegroundColor Green
}
Write-Host "Rebuild with android\build.bat to put it in the APK."
