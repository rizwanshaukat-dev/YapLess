# Rebuilds all YapLess icons from design/. Windows PowerShell only (uses built-in System.Drawing).
#   16/32/48 px : simplified clipboard-with-sunglasses icon (detailed art blurs at toolbar size)
#   128 px      : the mascot from the logo, without the wordmark
#   300 px      : full logo for the Edge Add-ons store listing
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Resolve-Path (Join-Path $here '..\..')
$src = Join-Path $root 'design\YapLess logo.png'
$icons = Join-Path $root 'extension\assets\icons'
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) 'yapless-icon-128.png'
& (Join-Path $here 'simple-icon.ps1') -OutDir $icons -Sizes 16, 32, 48
& (Join-Path $here 'crop.ps1') -Src $src -Out $tmp -X 130 -Y 50 -W 1040 -H 690 -Size 128
& (Join-Path $here 'fade.ps1') -In $tmp -Out (Join-Path $icons 'icon-128.png') -Frac 0.12
& (Join-Path $here 'crop.ps1') -Src $src -Out (Join-Path $root 'docs\store\logo-300.png') -X 0 -Y 0 -W 1254 -H 1254 -Size 300
Remove-Item $tmp
Write-Output 'Icons rebuilt.'
