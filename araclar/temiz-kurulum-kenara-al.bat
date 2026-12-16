@echo off
chcp 65001 >nul
setlocal
title yongastream - temiz kurulum: verileri kenara al

rem Temiz kurulum denemesi için yongastream'in bu bilgisayardaki verilerini SİLMEDEN Belgeler'de tarihli bir klasöre taşır.
rem Taşınanlar (sadece yongastream'e ait olanlar):
rem   %APPDATA%\yongastream                  düğmeler, sayfalar, eşleşmiş cihazlar, OBS şifresi, sertifikalar, yedekler, pencere önbelleği
rem   %LOCALAPPDATA%\yongastream-updater     kurulum programının kendi önbelleği
rem   Windows açılınca başlatma kaydı        (HKCU ... \Run içinde değeri yongastream.exe olan satır) dosyaya yazılır, sonra kaldırılır
rem OBS'in ayarlarına, güvenlik duvarına ve başka hiçbir programa dokunmaz.
rem Geri koymak için: temiz-kurulum-geri-getir.bat

echo.
echo  yongastream - verileri kenara al
echo  ================================
echo.
echo  Bu dosya yongastream'in ayarlarını ve verilerini SİLMEZ;
echo  Belgeler klasöründe tarihli bir klasöre taşır.
echo  Geri koymak için: temiz-kurulum-geri-getir.bat
echo.

:programKontrol
tasklist /FI "IMAGENAME eq yongastream.exe" 2>nul | find /I "yongastream.exe" >nul
if errorlevel 1 goto programKapali
echo  yongastream şu an açık.
echo  Sağ alttaki tepsi simgesine sağ tıklayıp "Tamamen kapat" deyin, sonra bir tuşa basın.
pause >nul
goto programKontrol
:programKapali

set "BELGELER="
for /f "usebackq delims=" %%a in (`powershell -NoProfile -Command "[Environment]::GetFolderPath('MyDocuments')"`) do set "BELGELER=%%a"
if not defined BELGELER set "BELGELER=%USERPROFILE%\Documents"
set "TARIH="
for /f "usebackq delims=" %%a in (`powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm"`) do set "TARIH=%%a"
if not defined TARIH set "TARIH=tarihsiz"

set "VERI=%APPDATA%\yongastream"
set "GUNCELLEYICI=%LOCALAPPDATA%\yongastream-updater"
set "HEDEF=%BELGELER%\yongastream-yedek-%TARIH%"

if not exist "%VERI%" if not exist "%GUNCELLEYICI%" goto bosmus

if exist "%HEDEF%" goto hedefVar
echo  Taşınacak yer: %HEDEF%
echo.
choice /C EH /N /M " Devam edilsin mi? [E = Evet, H = Hayır] "
if errorlevel 2 goto vazgecti

mkdir "%HEDEF%" 2>nul
if not exist "%HEDEF%" goto hedefYok

rem 1) Windows açılınca başlatma kaydı: önce dosyaya yazılır, sonra kaldırılır (sadece değeri yongastream.exe olan satır)
powershell -NoProfile -Command "$k='HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $o=@{}; $p=Get-ItemProperty -Path $k -ErrorAction SilentlyContinue; if($p){ foreach($n in $p.PSObject.Properties){ if(($n.Value -is [string]) -and ($n.Value -match 'yongastream\.exe')){ $o[$n.Name]=$n.Value } } }; if($o.Count -gt 0){ $o | ConvertTo-Json | Set-Content -Encoding UTF8 -Path '%HEDEF%\baslangic-kaydi.json'; if(Test-Path '%HEDEF%\baslangic-kaydi.json'){ foreach($ad in $o.Keys){ Remove-ItemProperty -Path $k -Name $ad } ; Write-Host '  Windows açılınca başlatma kaydı kenara alındı.' } }"

rem 2) Veri klasörleri: robocopy /MOVE önce kopyalar, kopyası tamamlanan dosyayı sonra siler (yarıda kalırsa kalan dosyalar yerinde durur)
set "SORUN="
if not exist "%VERI%" goto guncelleyiciTasi
echo  Veriler taşınıyor...
robocopy "%VERI%" "%HEDEF%\Roaming-yongastream" /E /MOVE /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 set "SORUN=1"
if exist "%VERI%" rd "%VERI%" 2>nul
if exist "%VERI%" set "SORUN=1"

:guncelleyiciTasi
if not exist "%GUNCELLEYICI%" goto bitti
robocopy "%GUNCELLEYICI%" "%HEDEF%\Local-yongastream-updater" /E /MOVE /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 set "SORUN=1"
if exist "%GUNCELLEYICI%" rd "%GUNCELLEYICI%" 2>nul
if exist "%GUNCELLEYICI%" set "SORUN=1"

:bitti
echo.
if defined SORUN goto yarim
echo  Tamam. yongastream'in bütün verileri buraya taşındı:
echo    %HEDEF%
echo.
echo  Şimdi yeni kurulum dosyasını çalıştırabilirsiniz.
echo  Eski haline dönmek için: temiz-kurulum-geri-getir.bat
goto son

:yarim
echo  DİKKAT: Bazı dosyalar taşınamadı (program ya da başka bir şey kullanıyor olabilir).
echo  Hiçbir şey silinmedi: taşınanlar burada, kalanlar eski yerinde:
echo    %HEDEF%
echo  Programın tamamen kapalı olduğundan emin olup bilgisayarı yeniden başlatın,
echo  sonra önce temiz-kurulum-geri-getir.bat ile geri koyun ve bu dosyayı yeniden çalıştırın.
goto son

:bosmus
echo  Bu bilgisayarda yongastream verisi bulunamadı; kenara alınacak bir şey yok.
goto son

:hedefVar
echo  "%HEDEF%" zaten var. Bir dakika bekleyip yeniden çalıştırın.
goto son

:hedefYok
echo  "%HEDEF%" klasörü oluşturulamadı. Hiçbir şeye dokunulmadı.
goto son

:vazgecti
echo  Vazgeçildi. Hiçbir şeye dokunulmadı.

:son
echo.
echo  Kapatmak için bir tuşa basın.
pause >nul
endlocal
