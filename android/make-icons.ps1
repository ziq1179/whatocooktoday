#requires -Version 5.1
<#
    Regenerates launcher icon PNGs from android/design/icon-source.png.

    No Gradle, Node, or Python needed. Uses only Windows PowerShell +
    System.Drawing, which ships with Windows.

    Usage:
        powershell -NoProfile -ExecutionPolicy Bypass -File android\make-icons.ps1
#>
[CmdletBinding()]
param(
    [string]$Source
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $Source) { $Source = Join-Path $here "design\icon-source.png" }
if (-not (Test-Path $Source)) { throw "Icon source not found: $Source" }

$res = Join-Path $here "app\src\main\res"
$Cream = "#F0E0D0"  # sampled from the artwork

# Launcher icons are 48dp at each density. Adaptive-icon foregrounds are 108dp.
$densities = @(
    @{ Name = "mdpi";    Icon = 48;  Fore = 108 },
    @{ Name = "hdpi";    Icon = 72;  Fore = 162 },
    @{ Name = "xhdpi";   Icon = 96;  Fore = 216 },
    @{ Name = "xxhdpi";  Icon = 144; Fore = 324 },
    @{ Name = "xxxhdpi"; Icon = 192; Fore = 432 }
)

function Save-Icon {
    param(
        [System.Drawing.Image]$Image,
        [string]$Path,
        [int]$Size,
        [bool]$Round,
        [double]$Scale = 1.0,
        [string]$Backdrop
    )

    $dir = Split-Path -Parent $Path
    New-Item -ItemType Directory -Force -Path $dir | Out-Null

    $inner = [int][math]::Round($Size * $Scale)
    $pad = [int][math]::Floor(($Size - $inner) / 2)
    $dest = New-Object System.Drawing.Rectangle $pad, $pad, $inner, $inner
    $srcRect = New-Object System.Drawing.Rectangle 0, 0, $Image.Width, $Image.Height

    $bmp = New-Object System.Drawing.Bitmap $Size, $Size
    try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
            $g.Clear([System.Drawing.Color]::Transparent)
            $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
            $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

            $clip = $null
            $brush = $null
            try {
                if ($Round) {
                    $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
                    $clip.AddEllipse((New-Object System.Drawing.Rectangle 0, 0, ($Size - 1), ($Size - 1)))
                    $g.SetClip($clip)
                }
                if ($Backdrop) {
                    $brush = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($Backdrop))
                    $g.FillRectangle($brush, (New-Object System.Drawing.Rectangle 0, 0, $Size, $Size))
                }
                $g.DrawImage($Image, $dest, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
            } finally {
                if ($brush) { $brush.Dispose() }
                if ($clip) { $clip.Dispose() }
            }
        } finally {
            $g.Dispose()
        }
        $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
        $bmp.Dispose()
    }
}

$sourceImage = [System.Drawing.Image]::FromFile($Source)
try {
    foreach ($d in $densities) {
        Save-Icon $sourceImage (Join-Path $res "mipmap-$($d.Name)\ic_launcher.png") $d.Icon $false 1.0 $null
        Save-Icon $sourceImage (Join-Path $res "mipmap-$($d.Name)\ic_launcher_round.png") $d.Icon $true 0.88 $Cream
        Save-Icon $sourceImage (Join-Path $res "drawable-$($d.Name)\ic_launcher_photo.png") $d.Fore $false 0.88 $null
    }
} finally {
    $sourceImage.Dispose()
}

Write-Host "Launcher icons regenerated from $Source"
