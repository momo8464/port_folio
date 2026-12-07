# Regenere cv\CV_Kone_Mohamed.pdf a partir de cv\cv.html (avec Microsoft Edge)
$dir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$out  = Join-Path $dir "CV_Kone_Mohamed.pdf"
$html = "file:///" + ((Join-Path $dir "cv.html") -replace '\\','/')
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$profileDir = Join-Path $env:TEMP "edge-cv-profile"

if (Test-Path $out) { Remove-Item $out }
Start-Process $edge -ArgumentList "--headless=new","--disable-gpu","--no-pdf-header-footer","--user-data-dir=$profileDir","--print-to-pdf=$out",$html -WindowStyle Hidden | Out-Null
for ($i = 0; $i -lt 60 -and -not (Test-Path $out); $i++) { Start-Sleep -Milliseconds 500 }
Start-Sleep 2
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -match 'edge-cv-profile' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

if (Test-Path $out) {
  $pages = ([regex]::Matches([IO.File]::ReadAllText($out, [Text.Encoding]::GetEncoding(28591)), '/Type\s*/Page[^s]')).Count
  Write-Host "PDF cree : $out ($([math]::Round((Get-Item $out).Length/1KB)) Ko, $pages page(s))"
} else { Write-Host "Echec de la creation du PDF." }
