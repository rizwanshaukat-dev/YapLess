# Simplified YapLess toolbar icon (teal clipboard wearing sunglasses), drawn from the logo's colours.
param([string]$OutDir, [int[]]$Sizes = @(16, 32, 48), [int]$Preview = 0)
Add-Type -AssemblyName System.Drawing
function RR($x, $y, $w, $h, $r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc($x, $y, 2*$r, 2*$r, 180, 90); $p.AddArc($x+$w-2*$r, $y, 2*$r, 2*$r, 270, 90)
  $p.AddArc($x+$w-2*$r, $y+$h-2*$r, 2*$r, 2*$r, 0, 90); $p.AddArc($x, $y+$h-2*$r, 2*$r, 2*$r, 90, 90)
  $p.CloseFigure(); return $p
}
$S = 512
$big = New-Object System.Drawing.Bitmap $S, $S, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($big)
$g.SmoothingMode = 'AntiAlias'; $g.Clear([System.Drawing.Color]::Transparent)
$navy = [System.Drawing.ColorTranslator]::FromHtml('#0B1B33')
$teal = [System.Drawing.ColorTranslator]::FromHtml('#17BFB7')
$paper = [System.Drawing.ColorTranslator]::FromHtml('#F4F7FB')
$gold = [System.Drawing.ColorTranslator]::FromHtml('#FDC93A')
$outline = New-Object System.Drawing.Pen $navy, 30
$outline.LineJoin = 'Round'
# clipboard body
$body = RR 86 70 340 420 56
$g.FillPath((New-Object System.Drawing.SolidBrush $teal), $body); $g.DrawPath($outline, $body)
# paper
$pp = RR 134 128 244 316 22
$g.FillPath((New-Object System.Drawing.SolidBrush $paper), $pp)
# clip
$clip = RR 176 36 160 84 30
$g.FillPath((New-Object System.Drawing.SolidBrush $teal), $clip); $g.DrawPath($outline, $clip)
# sunglasses (wide, bold so they survive 16px)
$nb = New-Object System.Drawing.SolidBrush $navy
$g.FillPath($nb, (RR 100 186 150 96 36)); $g.FillPath($nb, (RR 262 186 150 96 36))
$g.FillRectangle($nb, 230, 200, 52, 26)
$hl = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(200, 255, 255, 255)), 14
$hl.StartCap = 'Round'; $hl.EndCap = 'Round'
$g.DrawLine($hl, 140, 260, 172, 208); $g.DrawLine($hl, 302, 260, 334, 208)
# smile
$sm = New-Object System.Drawing.Pen $navy, 26; $sm.StartCap = 'Round'; $sm.EndCap = 'Round'
$g.DrawArc($sm, 196, 286, 120, 80, 20, 140)
# gold star badge (bottom-right), echoes the logo's star wand
$star = New-Object System.Drawing.Drawing2D.GraphicsPath
$cx = 392; $cy = 400; $pts = @()
for ($i = 0; $i -lt 10; $i++) { $r = if ($i % 2) { 44 } else { 100 }; $a = -[Math]::PI/2 + $i*[Math]::PI/5; $pts += New-Object System.Drawing.PointF ($cx + $r*[Math]::Cos($a)), ($cy + $r*[Math]::Sin($a)) }
$star.AddPolygon([System.Drawing.PointF[]]$pts)
$sp = New-Object System.Drawing.Pen $navy, 24; $sp.LineJoin = 'Round'
$g.DrawPath($sp, $star); $g.FillPath((New-Object System.Drawing.SolidBrush $gold), $star)
$g.Dispose()
foreach ($n in $Sizes) {
  $bmp = New-Object System.Drawing.Bitmap $n, $n, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $h = [System.Drawing.Graphics]::FromImage($bmp)
  $h.InterpolationMode = 'HighQualityBicubic'; $h.PixelOffsetMode = 'HighQuality'; $h.CompositingQuality = 'HighQuality'
  $h.DrawImage($big, 0, 0, $n, $n); $h.Dispose()
  if ($Preview -gt 0) {
    $pv = New-Object System.Drawing.Bitmap ($n*$Preview), ($n*$Preview)
    $q = [System.Drawing.Graphics]::FromImage($pv); $q.Clear([System.Drawing.Color]::FromArgb(255,235,235,235))
    $q.InterpolationMode = 'NearestNeighbor'; $q.PixelOffsetMode = 'Half'; $q.DrawImage($bmp, 0, 0, $n*$Preview, $n*$Preview); $q.Dispose()
    $pv.Save((Join-Path $OutDir "simple-$n-preview.png"), [System.Drawing.Imaging.ImageFormat]::Png); $pv.Dispose()
  } else { $bmp.Save((Join-Path $OutDir "icon-$n.png"), [System.Drawing.Imaging.ImageFormat]::Png) }
  $bmp.Dispose()
}
$big.Dispose()
