# Prints SRS_Books_Club_in_a_Box.html to PDF with Microsoft Edge (run after "npm run build").
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $here
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$profile = Join-Path $env:TEMP "srs-edge-pdf"
$html = Join-Path $root "SRS_Books_Club_in_a_Box.html"
$pdf = Join-Path $root "SRS_Books_Club_in_a_Box.pdf"
& $edge --headless=new --disable-gpu --no-first-run --user-data-dir=$profile --no-pdf-header-footer "--print-to-pdf=$pdf" ("file:///" + ($html -replace '\\', '/')) 2>$null | Out-Null
Remove-Item -Recurse -Force $profile -ErrorAction SilentlyContinue
"PDF written: $pdf ($([math]::Round((Get-Item $pdf).Length / 1KB)) KB)"
