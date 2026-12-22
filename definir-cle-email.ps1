# Enregistre la cle Resend (notifications par e-mail) sur Cloudflare.
# La cle n'est ni affichee ni enregistree sur le PC.
$wrangler = "C:\Users\LENOVO\Documents\Codex\2026-12-06\je-x20\work\portfolio-site\node_modules\wrangler\bin\wrangler.js"

Write-Host ""
Write-Host "Colle ta cle Resend (elle commence par re_), puis appuie sur Entree." -ForegroundColor Cyan
$s = Read-Host "Cle Resend" -AsSecureString
$cle = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)).Trim()

if ($cle -notmatch '^re_\S{10,}$') { Write-Host "Cette cle ne ressemble pas a une cle Resend. Relance le script." -ForegroundColor Red; exit 1 }

$cle | node $wrangler pages secret put RESEND_API_KEY --project-name kone-mohamed
$code = $LASTEXITCODE
$cle = $null

if ($code -eq 0) { Write-Host "`nCle enregistree sur Cloudflare." -ForegroundColor Green }
else { Write-Host "`nEchec de l'enregistrement (voir le message ci-dessus)." -ForegroundColor Red }
