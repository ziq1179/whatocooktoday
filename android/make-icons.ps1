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

# Launcher icons are 48dp at each density. Adaptive-icon foregrounds are 108dp.
$densities = @(
    @{ Name = "mdpi";    Icon = 48;  Fore = 108 },
    @{ Name = "hdpi";    Icon = 72;  Fore = 162 },
    @{ Name = "xhdpi";   Icon = 96;  Fore = 216 },
    @{ Name = "xxhdpi";  Icon = 144; Fore = 324 },
    @{ Name = "xxxhdpi"; Icon = 192; Fore = 432 }
)

function Get-IconCrop {
    param([System.Drawing.Bitmap]$Bitmap)

    $bg = $Bitmap.GetPixel(2, 2)
    $minX = $Bitmap.Width
    $minY = $Bitmap.Height
    $maxX = 0
    $maxY = 0
    $hits = 0

    for ($y = 0; $y -lt $Bitmap.Height; $y += 2) {
        for ($x = 0; $x -lt $Bitmap.Width; $x += 2) {
            $c = $Bitmap.GetPixel($x, $y)
            $d = [math]::Sqrt(
                [math]::Pow($c.R - $bg.R, 2) +
                [math]::Pow($c.G - $bg.G, 2) +
                [math]::Pow($c.B - $bg.B, 2)
            )
            if ($d -gt 45) {
                $hits++
                if ($x -lt $minX) { $minX = $x }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }

    if ($hits -eq 0) {
        return New-Object System.Drawing.Rectangle 0, 0, $Bitmap.Width, $Bitmap.Height
    }

    $subject = [math]::Max(($maxX - $minX + 1), ($maxY - $minY + 1))
    $side = [int][math]::Round($subject * 1.10)  # 5% breathing room on each side
    if ($side -gt $Bitmap.Width -or $side -gt $Bitmap.Height) {
        $side = [math]::Min($Bitmap.Width, $Bitmap.Height)
    }

    $cx = [int](($minX + $maxX) / 2)
    $cy = [int](($minY + $maxY) / 2)
    $x = $cx - [int]($side / 2)
    $y = $cy - [int]($side / 2)
    if ($x -lt 0) { $x = 0 }
    if ($y -lt 0) { $y = 0 }
    if (($x + $side) -gt $Bitmap.Width) { $x = $Bitmap.Width - $side }
    if (($y + $side) -gt $Bitmap.Height) { $y = $Bitmap.Height - $side }

    return New-Object System.Drawing.Rectangle $x, $y, $side, $side
}

function Save-Icon {
    param(
        [System.Drawing.Image]$Image,
        [System.Drawing.Rectangle]$Crop,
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
    $srcRect = $Crop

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

$sourceImage = [System.Drawing.Bitmap]::FromFile($Source)
try {
    $crop = Get-IconCrop $sourceImage
    Write-Host "Icon crop: $($crop.X),$($crop.Y) $($crop.Width)x$($crop.Height)"

    foreach ($d in $densities) {
        Save-Icon $sourceImage $crop (Join-Path $res "mipmap-$($d.Name)\ic_launcher.png") $d.Icon $false 1.0 $null
        Save-Icon $sourceImage $crop (Join-Path $res "mipmap-$($d.Name)\ic_launcher_round.png") $d.Icon $true 1.0 $null
        Save-Icon $sourceImage $crop (Join-Path $res "drawable-$($d.Name)\ic_launcher_photo.png") $d.Fore $false 1.0 $null
    }

    # The web UI and favicon use the same circular artwork.
    $repo = Split-Path -Parent $here
    Save-Icon $sourceImage $crop (Join-Path $repo "logo.png") 256 $true 1.0 $null
} finally {
    $sourceImage.Dispose()
}

Write-Host "Launcher icons and web logo regenerated from $Source"
