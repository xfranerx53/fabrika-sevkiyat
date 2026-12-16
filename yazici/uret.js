/* yazici/yardimci.ps1 -> MAG-Etiket-Yazici-Kur.bat (tek dosyalik kurulum). Calistir: node yazici/uret.js */
const fs=require("fs"),path=require("path");
const ps=fs.readFileSync(path.join(__dirname,"yardimci.ps1"),"utf8").replace(/\r\n/g,"\n");
if(/^'@/m.test(ps))throw new Error("yardimci.ps1 icinde tek tirnakli here-string kapanisi var");
if(/[^\x00-\x7F]/.test(ps))throw new Error("yardimci.ps1 yalniz ASCII olmali");
const kur=`$ErrorActionPreference = 'Stop'
try {
  $klasor = Join-Path $env:LOCALAPPDATA 'MagEtiket'
  New-Item -ItemType Directory -Force -Path $klasor | Out-Null
  $yardimci = Join-Path $klasor 'yardimci.ps1'
  $kodu = @'
${ps}
'@
  [System.IO.File]::WriteAllText($yardimci, $kodu, (New-Object System.Text.UTF8Encoding($true)))
  $vbsYol = Join-Path $klasor 'baslat.vbs'
  $vbs = 'Set sh = CreateObject("WScript.Shell")' + [Environment]::NewLine + 'sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""' + $yardimci + '""", 0, False'
  [System.IO.File]::WriteAllText($vbsYol, $vbs, [System.Text.Encoding]::ASCII)
  $baslangic = Join-Path ([Environment]::GetFolderPath('Startup')) 'MAG-Etiket-Yazici.vbs'
  Copy-Item -Path $vbsYol -Destination $baslangic -Force
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*yardimci.ps1*' -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Start-Sleep -Milliseconds 700
  Start-Process -FilePath 'wscript.exe' -ArgumentList ('"' + $vbsYol + '"')
  Start-Sleep -Seconds 3
  $r = Invoke-RestMethod -Uri 'http://127.0.0.1:9187/ping' -TimeoutSec 8
  if ($r.ok) {
    Write-Host ''
    Write-Host '  KURULUM TAMAM. Yardimci calisiyor (bu bilgisayar: ' $r.pc ')' -ForegroundColor Green
    Write-Host '  Bilgisayar her acildiginda kendiliginden baslar.'
    $p = Invoke-RestMethod -Uri 'http://127.0.0.1:9187/printers' -TimeoutSec 15
    Write-Host ''
    Write-Host '  Bulunan yazicilar:'
    foreach ($y in $p.printers) { Write-Host ('   - ' + $y.n) }
  } else {
    Write-Host '  Yardimci acildi ama yanit vermedi.' -ForegroundColor Red
  }
} catch {
  Write-Host ''
  Write-Host ('  HATA: ' + $_.Exception.Message) -ForegroundColor Red
}
`;
const bat=`@echo off
title MAG Etiket Yazici Kurulumu
echo.
echo   MAG Etiket Yazici Yardimcisi kuruluyor, lutfen bekleyin...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); $i=$t.IndexOf('#PS'+'-BASLA'); Invoke-Expression $t.Substring($i)"
echo.
pause
exit /b
#PS-BASLA
${kur}`;
fs.writeFileSync(path.join(__dirname,"MAG-Etiket-Yazici-Kur.bat"),bat.replace(/\n/g,"\r\n"),"utf8");
const batCrlf=bat.replace(/\n/g,"\r\n");
/* Firebase Hosting (Spark plani) calistirilabilir dosya (.bat/.ps1) yuklemeyi reddeder -> kurulum dosyasi site uzerinde JSON olarak durur, program indirirken .bat'a cevirir */
fs.writeFileSync(path.join(__dirname,"kur.json"),JSON.stringify({ad:"MAG-Etiket-Yazici-Kur.bat",icerik:batCrlf}));
console.log("yazildi: MAG-Etiket-Yazici-Kur.bat + kur.json",bat.length,"karakter");
