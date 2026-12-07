# Définit le mot de passe de l'espace de gestion (/gestion) sur Cloudflare.
# Le mot de passe n'est ni affiché ni enregistré sur le PC.
$wrangler = "C:\Users\LENOVO\Documents\Codex\2026-12-06\je-x20\work\portfolio-site\node_modules\wrangler\bin\wrangler.js"

Write-Host ""
Write-Host "Choisis ton mot de passe de gestion (12 caracteres minimum)." -ForegroundColor Cyan
$p1 = Read-Host "Mot de passe" -AsSecureString
$p2 = Read-Host "Confirme le mot de passe" -AsSecureString

$plain1 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p1))
$plain2 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p2))

if ($plain1 -ne $plain2) { Write-Host "Les deux mots de passe sont differents. Relance le script." -ForegroundColor Red; exit 1 }
if ($plain1.Length -lt 12) { Write-Host "Trop court (12 caracteres minimum). Relance le script." -ForegroundColor Red; exit 1 }

$OutputEncoding = New-Object System.Text.UTF8Encoding $false
$plain1 | node $wrangler pages secret put ADMIN_PASSWORD --project-name kone-mohamed
$plain1 = $null; $plain2 = $null

if ($LASTEXITCODE -eq 0) { Write-Host "`nMot de passe enregistre sur Cloudflare." -ForegroundColor Green }
else { Write-Host "`nEchec de l'enregistrement (voir le message ci-dessus)." -ForegroundColor Red }
