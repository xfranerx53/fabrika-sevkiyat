@echo off
title MAG Etiket Yazici Kurulumu
echo.
echo   MAG Etiket Yazici Yardimcisi kuruluyor, lutfen bekleyin...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); $i=$t.IndexOf('#PS'+'-BASLA'); Invoke-Expression $t.Substring($i)"
echo.
pause
exit /b
#PS-BASLA
$ErrorActionPreference = 'Stop'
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
# MAG Etiket Yazici Yardimcisi - v1
# Programdan gelen etiket komutlarini bu bilgisayardaki yaziciya (Windows kuyrugu uzerinden, RAW) iletir.
# Yalnizca bu bilgisayarda (127.0.0.1) dinler, yalnizca izinli sitelerden istek kabul eder.
$ErrorActionPreference = 'Stop'
$Port = 9187
$Surum = 1
$Izinli = @(
  'https://sevkiyat-fc22b.web.app',
  'https://magambalaj.web.app',
  'https://sevkiyat-fc22b.firebaseapp.com',
  'https://xfranerx53.github.io',
  'http://localhost:8765',
  'http://127.0.0.1:8765'
)
$KlasorLog = Join-Path $env:LOCALAPPDATA 'MagEtiket'
$DosyaLog = Join-Path $KlasorLog 'yardimci.log'

function Gunluk([string]$m) {
  try {
    if (-not (Test-Path $KlasorLog)) { New-Item -ItemType Directory -Force -Path $KlasorLog | Out-Null }
    $s = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + ' ' + $m
    Add-Content -Path $DosyaLog -Value $s -Encoding UTF8
    $satir = @(Get-Content -Path $DosyaLog -ErrorAction SilentlyContinue)
    if ($satir.Count -gt 300) { Set-Content -Path $DosyaLog -Value ($satir | Select-Object -Last 150) -Encoding UTF8 }
  } catch { }
}

$script:RawHazir = $false
function RawHazirla {
  if ($script:RawHazir) { return }
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class MagRaw {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DOCINFOW {
    [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
    [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
    [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
  }
  [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
  public static extern bool OpenPrinter(string src, out IntPtr hPrinter, IntPtr pd);
  [DllImport("winspool.drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true)]
  public static extern bool ClosePrinter(IntPtr hPrinter);
  [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
  public static extern bool StartDocPrinter(IntPtr hPrinter, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOW di);
  [DllImport("winspool.drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true)]
  public static extern bool EndDocPrinter(IntPtr hPrinter);
  [DllImport("winspool.drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true)]
  public static extern bool StartPagePrinter(IntPtr hPrinter);
  [DllImport("winspool.drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true)]
  public static extern bool EndPagePrinter(IntPtr hPrinter);
  [DllImport("winspool.drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true)]
  public static extern bool WritePrinter(IntPtr hPrinter, byte[] pBytes, int dwCount, out int dwWritten);

  public static string Send(string printer, byte[] data, string doc) {
    IntPtr h;
    if (!OpenPrinter(printer, out h, IntPtr.Zero)) {
      return "Yazici acilamadi (hata " + Marshal.GetLastWin32Error() + "): " + printer;
    }
    DOCINFOW di = new DOCINFOW();
    di.pDocName = doc;
    di.pOutputFile = null;
    di.pDataType = "RAW";
    string err = null;
    if (StartDocPrinter(h, 1, di)) {
      if (StartPagePrinter(h)) {
        int off = 0;
        while (off < data.Length) {
          int n = Math.Min(32768, data.Length - off);
          byte[] chunk = new byte[n];
          Array.Copy(data, off, chunk, 0, n);
          int w = 0;
          if (!WritePrinter(h, chunk, n, out w)) {
            err = "Yazdirma verisi yazilamadi (hata " + Marshal.GetLastWin32Error() + ")";
            break;
          }
          off += n;
        }
        EndPagePrinter(h);
      } else {
        err = "Sayfa baslatilamadi (hata " + Marshal.GetLastWin32Error() + ")";
      }
      EndDocPrinter(h);
    } else {
      err = "Belge baslatilamadi (hata " + Marshal.GetLastWin32Error() + "). Surucu RAW kabul etmiyor olabilir.";
    }
    ClosePrinter(h);
    return err;
  }
}
"@
  $script:RawHazir = $true
}

function JsonMetin([string]$s) {
  if ($null -eq $s) { return '' }
  $s = $s.Replace('\', '\\').Replace('"', '\"').Replace("`r", ' ').Replace("`n", ' ').Replace("`t", ' ')
  return $s
}

function SorguAl([string]$q) {
  $h = @{}
  if ([string]::IsNullOrEmpty($q)) { return $h }
  foreach ($p in $q.Split('&')) {
    if ($p.Length -eq 0) { continue }
    $i = $p.IndexOf('=')
    if ($i -lt 0) { $h[[Uri]::UnescapeDataString($p)] = ''; continue }
    $k = [Uri]::UnescapeDataString($p.Substring(0, $i))
    $v = [Uri]::UnescapeDataString($p.Substring($i + 1).Replace('+', ' '))
    $h[$k] = $v
  }
  return $h
}

function YaziciListesi {
  $liste = @()
  $varsayilan = ''
  try {
    Add-Type -AssemblyName System.Drawing
    $varsayilan = (New-Object System.Drawing.Printing.PrinterSettings).PrinterName
  } catch { }
  try {
    foreach ($p in @(Get-CimInstance -ClassName Win32_Printer)) {
      $liste += '{"n":"' + (JsonMetin $p.Name) + '","d":"' + (JsonMetin $p.DriverName) + '","p":"' + (JsonMetin $p.PortName) + '","off":' + ([string]([bool]$p.WorkOffline)).ToLower() + ',"def":' + ([string]($p.Name -eq $varsayilan)).ToLower() + '}'
    }
  } catch {
    Gunluk ('Yazici listesi alinamadi: ' + $_.Exception.Message)
  }
  return '{"ok":true,"printers":[' + ($liste -join ',') + ']}'
}

function GdiBas([string]$ad, [byte[]]$png, [double]$wmm, [double]$hmm, [int]$kopya) {
  Add-Type -AssemblyName System.Drawing
  $ms = New-Object System.IO.MemoryStream(, $png)
  $img = [System.Drawing.Image]::FromStream($ms)
  $pd = New-Object System.Drawing.Printing.PrintDocument
  $pd.PrinterSettings.PrinterName = $ad
  if (-not $pd.PrinterSettings.IsValid) { throw ('Yazici bulunamadi: ' + $ad) }
  if ($kopya -lt 1) { $kopya = 1 }
  $pd.PrinterSettings.Copies = [int16]$kopya
  $gen = [int][Math]::Round($wmm / 25.4 * 100)
  $yuk = [int][Math]::Round($hmm / 25.4 * 100)
  $pd.DefaultPageSettings.PaperSize = New-Object System.Drawing.Printing.PaperSize('MAGETIKET', $gen, $yuk)
  $pd.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)
  $pd.OriginAtMargins = $false
  $pd.DocumentName = 'MAG etiket'
  $script:GdiResim = $img
  $pd.add_PrintPage({
    param($gonderen, $e)
    $e.Graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
    $e.Graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
    $e.Graphics.DrawImage($script:GdiResim, 0, 0, $e.PageBounds.Width, $e.PageBounds.Height)
    $e.HasMorePages = $false
  })
  $pd.Print()
  $img.Dispose()
  $ms.Dispose()
}

function Yanit($akim, [int]$kod, [string]$durum, [string]$tip, [byte[]]$govde, [string]$kaynak) {
  if ($null -eq $govde) { $govde = [byte[]]::new(0) }
  $b = "HTTP/1.1 $kod $durum`r`nContent-Type: $tip`r`nContent-Length: $($govde.Length)`r`nConnection: close`r`nCache-Control: no-store`r`n"
  if ($kaynak) {
    $b += "Access-Control-Allow-Origin: $kaynak`r`nVary: Origin`r`nAccess-Control-Allow-Methods: GET, POST, OPTIONS`r`nAccess-Control-Allow-Headers: Content-Type`r`nAccess-Control-Allow-Private-Network: true`r`nAccess-Control-Max-Age: 600`r`n"
  }
  $b += "`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($b)
  $akim.Write($hb, 0, $hb.Length)
  if ($govde.Length -gt 0) { $akim.Write($govde, 0, $govde.Length) }
  $akim.Flush()
}

function JsonYanit($akim, [int]$kod, [string]$json, [string]$kaynak) {
  $durum = 'OK'
  if ($kod -ne 200) { $durum = 'Error' }
  Yanit $akim $kod $durum 'application/json; charset=utf-8' ([System.Text.Encoding]::UTF8.GetBytes($json)) $kaynak
}

function IstekIsle($istemci) {
  $akim = $istemci.GetStream()
  $istemci.ReceiveTimeout = 3000
  $tampon = New-Object byte[] 65536
  $ms = New-Object System.IO.MemoryStream
  $basSonu = -1
  $toplam = 0
  while ($basSonu -lt 0) {
    try { $n = $akim.Read($tampon, 0, $tampon.Length) } catch { return }
    if ($n -le 0) { return }
    $ms.Write($tampon, 0, $n)
    $toplam = [int]$ms.Length
    $dizi = $ms.ToArray()
    $bas = [Math]::Max(0, $toplam - $n - 3)
    for ($i = $bas; $i -le $toplam - 4; $i++) {
      if ($dizi[$i] -eq 13 -and $dizi[$i + 1] -eq 10 -and $dizi[$i + 2] -eq 13 -and $dizi[$i + 3] -eq 10) { $basSonu = $i; break }
    }
    if ($basSonu -lt 0 -and $toplam -gt 32768) { return }
  }
  $istemci.ReceiveTimeout = 20000
  $dizi = $ms.ToArray()
  $baslikMetni = [System.Text.Encoding]::ASCII.GetString($dizi, 0, $basSonu)
  $satirlar = $baslikMetni -split "`r`n"
  $ilk = $satirlar[0].Split(' ')
  $yontem = $ilk[0].ToUpper()
  $hedef = $ilk[1]
  $yol = $hedef
  $sorgu = ''
  $qi = $hedef.IndexOf('?')
  if ($qi -ge 0) { $yol = $hedef.Substring(0, $qi); $sorgu = $hedef.Substring($qi + 1) }
  $basliklar = @{}
  for ($i = 1; $i -lt $satirlar.Count; $i++) {
    $c = $satirlar[$i].IndexOf(':')
    if ($c -gt 0) { $basliklar[$satirlar[$i].Substring(0, $c).Trim().ToLower()] = $satirlar[$i].Substring($c + 1).Trim() }
  }
  $kaynak = ''
  if ($basliklar.ContainsKey('origin')) {
    $o = $basliklar['origin']
    if ($Izinli -contains $o) { $kaynak = $o }
    else {
      Gunluk ('Reddedilen kaynak: ' + $o)
      JsonYanit $akim 403 '{"ok":false,"err":"Izin yok"}' ''
      return
    }
  }
  if ($yontem -eq 'OPTIONS') { Yanit $akim 204 'No Content' 'text/plain' ([byte[]]::new(0)) $kaynak; return }

  # govde (POST)
  $govde = [byte[]]::new(0)
  if ($yontem -eq 'POST') {
    $uz = 0
    if ($basliklar.ContainsKey('content-length')) { $uz = [int]$basliklar['content-length'] }
    if ($uz -gt 16777216) { JsonYanit $akim 413 '{"ok":false,"err":"Cok buyuk"}' $kaynak; return }
    $govde = [byte[]]::new($uz)
    $var = $toplam - ($basSonu + 4)
    if ($var -gt $uz) { $var = $uz }
    if ($var -gt 0) { [Array]::Copy($dizi, $basSonu + 4, $govde, 0, $var) }
    while ($var -lt $uz) {
      $n = $akim.Read($govde, $var, $uz - $var)
      if ($n -le 0) { break }
      $var += $n
    }
    if ($var -lt $uz) { JsonYanit $akim 400 '{"ok":false,"err":"Veri eksik geldi"}' $kaynak; return }
  }

  $q = SorguAl $sorgu
  if ($yol -eq '/ping') {
    JsonYanit $akim 200 ('{"ok":true,"v":' + $Surum + ',"pc":"' + (JsonMetin $env:COMPUTERNAME) + '"}') $kaynak
    return
  }
  if ($yol -eq '/printers') {
    JsonYanit $akim 200 (YaziciListesi) $kaynak
    return
  }
  if ($yol -eq '/log') {
    $t = ''
    if (Test-Path $DosyaLog) { $t = ((Get-Content -Path $DosyaLog -ErrorAction SilentlyContinue | Select-Object -Last 40) -join ' | ') }
    JsonYanit $akim 200 ('{"ok":true,"log":"' + (JsonMetin $t) + '"}') $kaynak
    return
  }
  if ($yol -eq '/raw' -and $yontem -eq 'POST') {
    $ad = $q['printer']
    if ([string]::IsNullOrEmpty($ad)) { JsonYanit $akim 400 '{"ok":false,"err":"Yazici adi yok"}' $kaynak; return }
    $belge = $q['doc']
    if ([string]::IsNullOrEmpty($belge)) { $belge = 'MAG etiket' }
    RawHazirla
    $hata = [MagRaw]::Send($ad, $govde, $belge)
    if ($hata) {
      Gunluk ('RAW hata: ' + $hata)
      JsonYanit $akim 200 ('{"ok":false,"err":"' + (JsonMetin $hata) + '"}') $kaynak
    } else {
      Gunluk ('RAW gonderildi: ' + $ad + ' ' + $govde.Length + ' bayt')
      JsonYanit $akim 200 ('{"ok":true,"bytes":' + $govde.Length + '}') $kaynak
    }
    return
  }
  if ($yol -eq '/gdi' -and $yontem -eq 'POST') {
    $ad = $q['printer']
    $w = [double]::Parse($q['w'], [System.Globalization.CultureInfo]::InvariantCulture)
    $h = [double]::Parse($q['h'], [System.Globalization.CultureInfo]::InvariantCulture)
    $k = 1
    if ($q.ContainsKey('copies')) { $k = [int]$q['copies'] }
    GdiBas $ad $govde $w $h $k
    Gunluk ('GDI gonderildi: ' + $ad + ' ' + $w + 'x' + $h)
    JsonYanit $akim 200 '{"ok":true}' $kaynak
    return
  }
  JsonYanit $akim 404 '{"ok":false,"err":"Bulunamadi"}' $kaynak
}

# --- ana dongu ---
$dinle = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try { $dinle.Start() } catch { exit 0 }
Gunluk ('Yardimci basladi v' + $Surum + ' port ' + $Port)
while ($true) {
  $istemci = $null
  try {
    $istemci = $dinle.AcceptTcpClient()
    $istemci.SendTimeout = 20000
    IstekIsle $istemci
  } catch {
    Gunluk ('Istek hatasi: ' + $_.Exception.Message)
    try {
      if ($istemci -and $istemci.Connected) {
        JsonYanit ($istemci.GetStream()) 500 ('{"ok":false,"err":"' + (JsonMetin $_.Exception.Message) + '"}') ''
      }
    } catch { }
  } finally {
    if ($istemci) { try { $istemci.Close() } catch { } }
  }
}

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
