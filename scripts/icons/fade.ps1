# Fades the bottom `Frac` of an image's alpha to transparent (hides cut-off lettering).
param([string]$In, [string]$Out, [double]$Frac = 0.18)
Add-Type -AssemblyName System.Drawing
$src = New-Object System.Drawing.Bitmap $In
$bmp = New-Object System.Drawing.Bitmap $src.Width, $src.Height, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp); $g.DrawImage($src, 0, 0, $src.Width, $src.Height); $g.Dispose(); $src.Dispose()
# find the lowest non-transparent row, fade the band above it
$last = 0
for ($y = $bmp.Height - 1; $y -ge 0 -and $last -eq 0; $y--) { for ($x = 0; $x -lt $bmp.Width; $x++) { if ($bmp.GetPixel($x, $y).A -gt 0) { $last = $y; break } } }
$band = [int]($bmp.Height * $Frac); $start = $last - $band
for ($y = [Math]::Max(0,$start); $y -le $last; $y++) {
  $k = 1.0 - (($y - $start) / [double]$band)
  for ($x = 0; $x -lt $bmp.Width; $x++) {
    $c = $bmp.GetPixel($x, $y)
    if ($c.A -gt 0) { $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb([int]($c.A * [Math]::Max(0,$k)), $c.R, $c.G, $c.B)) }
  }
}
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
