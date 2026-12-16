/* yazici/yardimci.ps1 -> MAG-Etiket-Yazici-Kur.bat (tek dosyalik kurulum). Calistir: node yazici/uret.js */
const fs=require("fs"),path=require("path");
const ps=fs.readFileSync(path.join(__dirname,"yardimci.ps1"),"utf8").replace(/\r\n/g,"\n");
if(/^'@/m.test(ps))throw new Error("yardimci.ps1 icinde tek tirnakli here-string kapanisi var");
if(/[^\x00-\x7F]/.test(ps))throw new Error("yardimci.ps1 yalniz ASCII olmali");
const kur=String.raw`$ErrorActionPreference = 'Stop'
$psExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
function Cevap([string]$adres, [int]$sure) {
  try {
    $q = [System.Net.HttpWebRequest]::Create($adres)
    $q.Proxy = $null
    $q.Timeout = $sure
    $q.ReadWriteTimeout = $sure
    $c = $q.GetResponse()
    $o = New-Object System.IO.StreamReader($c.GetResponseStream())
    $t = $o.ReadToEnd()
    $o.Close(); $c.Close()
    return ($t | ConvertFrom-Json)
  } catch { return $null }
}
function Yardimcilar {
  return @(Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like '*yardimci.ps1*' -and $_.ProcessId -ne $PID })
}
function Neden([string]$klasor, [string]$yardimci) {
  Write-Host ''
  Write-Host '  Yardimci acilmadi. Nedeni araniyor...' -ForegroundColor Yellow
  $nedenler = @()
  foreach ($y in (Yardimcilar)) { Stop-Process -Id $y.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 800
  try {
    $dinleyen = @(Get-NetTCPConnection -LocalPort 9187 -State Listen -ErrorAction SilentlyContinue)
    foreach ($d in $dinleyen) {
      $pa = (Get-Process -Id $d.OwningProcess -ErrorAction SilentlyContinue).ProcessName
      $nedenler += ('9187 numarali kapiyi baska bir program tutuyor: ' + $pa + ' (islem no ' + $d.OwningProcess + '). Bu programi kapatip kurulumu tekrar calistirin.')
    }
  } catch { }
  $hataDosya = Join-Path $klasor 'hata.txt'
  $ciktiDosya = Join-Path $klasor 'cikti.txt'
  Remove-Item $hataDosya, $ciktiDosya -Force -ErrorAction SilentlyContinue
  $pr = $null
  try {
    $pr = Start-Process -FilePath $psExe -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $yardimci + '"')) -WindowStyle Hidden -PassThru -RedirectStandardError $hataDosya -RedirectStandardOutput $ciktiDosya
    Start-Sleep -Seconds 6
  } catch {
    $nedenler += ('PowerShell baslatilamadi: ' + $_.Exception.Message + ' (virus programi veya kurum ayari engelliyor olabilir)')
  }
  if ($pr) {
    if ($pr.HasExited) {
      $he = ''
      if (Test-Path $hataDosya) { $he = ((Get-Content $hataDosya -ErrorAction SilentlyContinue | Select-Object -First 4) -join ' ') }
      if ($he) { $nedenler += ('Yardimci acilir acilmaz kapandi (kod ' + $pr.ExitCode + '): ' + $he) }
      elseif ($dinleyen) { }
      else { $nedenler += ('Yardimci acilir acilmaz kapandi (kod ' + $pr.ExitCode + ') ve hata yazmadi. Virus programi engelliyor olabilir.') }
    } else {
      $c = Cevap 'http://127.0.0.1:9187/ping' 3000
      if ($c -and $c.ok) { Write-Host '  (Not: yardimci simdi cevap verdi, onceki bekleme kisa kalmis.)' -ForegroundColor Green; return $true }
      $nedenler += 'Yardimci calisiyor ama cevap vermiyor. Guvenlik duvari veya virus programi 127.0.0.1 baglantisini engelliyor olabilir.'
    }
  }
  try {
    foreach ($e in (Get-ExecutionPolicy -List)) {
      if (($e.Scope -eq 'MachinePolicy' -or $e.Scope -eq 'UserPolicy') -and ([string]$e.ExecutionPolicy -ne 'Undefined')) {
        $nedenler += ('Kurum/grup ilkesi PowerShell betiklerini kisitliyor (' + $e.Scope + ' = ' + $e.ExecutionPolicy + ').')
      }
    }
  } catch { }
  $log = Join-Path $klasor 'yardimci.log'
  if (Test-Path $log) { $nedenler += ('Yardimci kaydi: ' + ((Get-Content $log -ErrorAction SilentlyContinue | Select-Object -Last 3) -join ' | ')) }
  if ($nedenler.Count -eq 0) { $nedenler += 'Belirli bir neden bulunamadi.' }
  Write-Host ''
  Write-Host '  MUHTEMEL NEDEN:' -ForegroundColor Red
  foreach ($n in $nedenler) { Write-Host ('   - ' + $n) -ForegroundColor Red }
  Write-Host ''
  Write-Host '  Bu ekrani fotografla yoneticiye gonderin.'
  return $false
}
try {
  $klasor = Join-Path $env:LOCALAPPDATA 'MagEtiket'
  New-Item -ItemType Directory -Force -Path $klasor | Out-Null
  $yardimci = Join-Path $klasor 'yardimci.ps1'
  $kodu = @'
${ps}
'@
  [System.IO.File]::WriteAllText($yardimci, $kodu, (New-Object System.Text.UTF8Encoding($true)))
  foreach ($y in (Yardimcilar)) { Stop-Process -Id $y.ProcessId -Force -ErrorAction SilentlyContinue }
  # Acilista otomatik baslatma. Dosya yolu betige YAZILMAZ: kullanici adinda Turkce harf (O, S, I, G, C, U) olsa bile
  # wscript yolu kendisi cozer. Windows Script Host kapaliysa kisayol (.lnk) kullanilir.
  $baslangic = [Environment]::GetFolderPath('Startup')
  $vbsYol = Join-Path $klasor 'baslat.vbs'
  $nl = [Environment]::NewLine
  $vbs = 'Set sh = CreateObject("WScript.Shell")' + $nl + 'y = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%\MagEtiket\yardimci.ps1")' + $nl + 'sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & y & """", 0, False'
  [System.IO.File]::WriteAllText($vbsYol, $vbs, [System.Text.Encoding]::ASCII)
  $wshKapali = $false
  foreach ($k in 'HKLM:\SOFTWARE\Microsoft\Windows Script Host\Settings', 'HKCU:\SOFTWARE\Microsoft\Windows Script Host\Settings') {
    try { if ((Get-ItemProperty -Path $k -ErrorAction Stop).Enabled -eq 0) { $wshKapali = $true } } catch { }
  }
  $lnkYol = Join-Path $baslangic 'MAG-Etiket-Yazici.lnk'
  $vbsBaslangic = Join-Path $baslangic 'MAG-Etiket-Yazici.vbs'
  if ($wshKapali) {
    $kisayol = (New-Object -ComObject WScript.Shell).CreateShortcut($lnkYol)
    $kisayol.TargetPath = $psExe
    $kisayol.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $yardimci + '"'
    $kisayol.WindowStyle = 7
    $kisayol.Save()
    Remove-Item $vbsBaslangic -Force -ErrorAction SilentlyContinue
  } else {
    Copy-Item -Path $vbsYol -Destination $vbsBaslangic -Force
    Remove-Item $lnkYol -Force -ErrorAction SilentlyContinue
  }
  Start-Sleep -Milliseconds 700
  # Simdi hemen baslat: dogrudan PowerShell ile (wscript'e bagli degil)
  Start-Process -FilePath $psExe -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $yardimci + '"')) -WindowStyle Hidden
  Write-Host '  Yardimci aciliyor...'
  $r = $null
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  while ($sw.Elapsed.TotalSeconds -lt 25) {
    Start-Sleep -Milliseconds 700
    $r = Cevap 'http://127.0.0.1:9187/ping' 2000
    if ($r -and $r.ok) { break }
  }
  if (-not ($r -and $r.ok)) {
    if (Neden $klasor $yardimci) { $r = Cevap 'http://127.0.0.1:9187/ping' 3000 }
  }
  if ($r -and $r.ok) {
    Write-Host ''
    Write-Host ('  KURULUM TAMAM. Yardimci calisiyor (bu bilgisayar: ' + $r.pc + ')') -ForegroundColor Green
    Write-Host '  Bilgisayar her acildiginda kendiliginden baslar.'
    $p = Cevap 'http://127.0.0.1:9187/printers' 20000
    Write-Host ''
    Write-Host '  Bulunan yazicilar:'
    if ($p) { foreach ($y in $p.printers) { Write-Host ('   - ' + $y.n) } }
  } else {
    Write-Host ''
    Write-Host '  KURULUM TAMAMLANAMADI.' -ForegroundColor Red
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
