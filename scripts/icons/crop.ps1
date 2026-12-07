param([string]$Src, [string]$Out, [int]$X, [int]$Y, [int]$W, [int]$H, [int]$Size, [int]$Preview = 0)
$m = [Math]::Max($W, $H); $dw = [int]($Size * $W / $m); $dh = [int]($Size * $H / $m); $dx = [int](($Size - $dw) / 2); $dy = [int](($Size - $dh) / 2)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile($Src)
$bmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Transparent)
$g.CompositingQuality = 'HighQuality'; $g.InterpolationMode = 'HighQualityBicubic'
$g.SmoothingMode = 'HighQuality'; $g.PixelOffsetMode = 'HighQuality'
$attr = New-Object System.Drawing.Imaging.ImageAttributes
$attr.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
$g.DrawImage($img, (New-Object System.Drawing.Rectangle $dx, $dy, $dw, $dh), $X, $Y, $W, $H, [System.Drawing.GraphicsUnit]::Pixel, $attr)
$g.Dispose()
if ($Preview -gt 0) {
  $big = New-Object System.Drawing.Bitmap ($Size * $Preview), ($Size * $Preview)
  $g2 = [System.Drawing.Graphics]::FromImage($big)
  $g2.Clear([System.Drawing.Color]::FromArgb(255, 60, 60, 60))
  $g2.InterpolationMode = 'NearestNeighbor'; $g2.PixelOffsetMode = 'Half'
  $g2.DrawImage($bmp, 0, 0, ($Size * $Preview), ($Size * $Preview)); $g2.Dispose()
  $big.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png); $big.Dispose()
} else { $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png) }
$bmp.Dispose(); $img.Dispose()
