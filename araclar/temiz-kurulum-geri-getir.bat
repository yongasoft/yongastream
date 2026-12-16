@echo off
chcp 65001 >nul
setlocal
title yongastream - temiz kurulum: verileri geri getir

rem temiz-kurulum-kenara-al.bat'ın Belgeler'e taşıdığı verileri yerine geri koyar (en yeni "yongastream-yedek-..." klasörü).
rem Denemede oluşan yeni veriler SİLİNMEZ: Belgeler'de "yongastream-deneme-<tarih>" klasörüne taşınır.
rem Windows açılınca başlatma kaydı, kenara alınırken dosyaya yazıldıysa geri yazılır.
rem OBS'in ayarlarına, güvenlik duvarına ve başka hiçbir programa dokunmaz. Kurulu programı kaldırmaz.

echo.
echo  yongastream - verileri geri getir
echo  =================================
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

rem En yeni kenara alma klasörü (adlar tarihle başladığı için ada göre tersten sıralanır)
set "KAYNAK="
for /f "delims=" %%d in ('dir /b /ad /o-n "%BELGELER%\yongastream-yedek-*" 2^>nul') do if not defined KAYNAK set "KAYNAK=%BELGELER%\%%d"
if not defined KAYNAK goto kaynakYok

set "VERI=%APPDATA%\yongastream"
set "GUNCELLEYICI=%LOCALAPPDATA%\yongastream-updater"
set "DENEME=%BELGELER%\yongastream-deneme-%TARIH%"

echo  Geri getirilecek: %KAYNAK%
echo  Denemede oluşan veriler (varsa) buraya taşınacak: %DENEME%
echo.
choice /C EH /N /M " Devam edilsin mi? [E = Evet, H = Hayır] "
if errorlevel 2 goto vazgecti

set "SORUN="

rem 1) Denemeden kalan veriler silinmez, kenara taşınır
if not exist "%VERI%" if not exist "%GUNCELLEYICI%" goto geriKoy
if exist "%DENEME%" goto denemeVar
mkdir "%DENEME%" 2>nul
if not exist "%DENEME%" goto denemeYok
if not exist "%VERI%" goto denemeGuncelleyici
robocopy "%VERI%" "%DENEME%\Roaming-yongastream" /E /MOVE /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto yarim
if exist "%VERI%" rd "%VERI%" 2>nul
if exist "%VERI%" goto yarim
:denemeGuncelleyici
if not exist "%GUNCELLEYICI%" goto geriKoy
robocopy "%GUNCELLEYICI%" "%DENEME%\Local-yongastream-updater" /E /MOVE /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto yarim
if exist "%GUNCELLEYICI%" rd "%GUNCELLEYICI%" 2>nul
if exist "%GUNCELLEYICI%" goto yarim

:geriKoy
rem 2) Kenara alınan veriler yerine taşınır
echo  Veriler geri taşınıyor...
if not exist "%KAYNAK%\Roaming-yongastream" goto kaynakGuncelleyici
robocopy "%KAYNAK%\Roaming-yongastream" "%VERI%" /E /MOVE /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 set "SORUN=1"
if exist "%KAYNAK%\Roaming-yongastream" rd "%KAYNAK%\Roaming-yongastream" 2>nul
if exist "%KAYNAK%\Roaming-yongastream" set "SORUN=1"
:kaynakGuncelleyici
if not exist "%KAYNAK%\Local-yongastream-updater" goto baslangic
robocopy "%KAYNAK%\Local-yongastream-updater" "%GUNCELLEYICI%" /E /MOVE /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 set "SORUN=1"
if exist "%KAYNAK%\Local-yongastream-updater" rd "%KAYNAK%\Local-yongastream-updater" 2>nul
if exist "%KAYNAK%\Local-yongastream-updater" set "SORUN=1"

:baslangic
rem 3) Windows açılınca başlatma kaydı (kenara alınırken yazıldıysa)
if not exist "%KAYNAK%\baslangic-kaydi.json" goto bitti
powershell -NoProfile -Command "$k='HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $o=Get-Content -Raw -Encoding UTF8 -Path '%KAYNAK%\baslangic-kaydi.json' | ConvertFrom-Json; foreach($n in $o.PSObject.Properties){ if(($n.Value -is [string]) -and ($n.Value -match 'yongastream\.exe')){ Set-ItemProperty -Path $k -Name $n.Name -Value $n.Value } }; Write-Host '  Windows açılınca başlatma kaydı geri yazıldı.'"
if errorlevel 1 set "SORUN=1"

:bitti
echo.
if defined SORUN goto geriYarim
rem Boşalan kenara alma klasörü yeniden seçilmesin diye adı değişir (içinde sadece başlatma kaydı dosyası kalabilir)
ren "%KAYNAK%" "yongastream-geri-alindi-%TARIH%" 2>nul
echo  Tamam. Verileriniz yerine kondu.
echo  Programı açtığınızda eski düğmeleriniz ve ayarlarınız gelir.
echo  Telefonu denemede yeniden eşleştirdiyseniz telefonda uygulamayı kapatıp açın;
echo  bağlanmazsa telefonu bir kez daha eşleştirin.
goto son

:geriYarim
echo  DİKKAT: Bazı dosyalar geri taşınamadı. Hiçbir şey silinmedi; kalanlar burada:
echo    %KAYNAK%
echo  Bilgisayarı yeniden başlatıp bu dosyayı tekrar çalıştırın.
goto son

:yarim
echo  DİKKAT: Denemeden kalan veriler kenara taşınamadı (program açık olabilir).
echo  Eski verilere dokunulmadı; hâlâ burada duruyor:
echo    %KAYNAK%
echo  Bilgisayarı yeniden başlatıp bu dosyayı tekrar çalıştırın.
goto son

:kaynakYok
echo  Belgeler'de "yongastream-yedek-..." klasörü bulunamadı; geri getirilecek bir şey yok.
goto son

:denemeVar
echo  "%DENEME%" zaten var. Bir dakika bekleyip yeniden çalıştırın.
goto son

:denemeYok
echo  "%DENEME%" klasörü oluşturulamadı. Hiçbir şeye dokunulmadı.
goto son

:vazgecti
echo  Vazgeçildi. Hiçbir şeye dokunulmadı.

:son
echo.
echo  Kapatmak için bir tuşa basın.
pause >nul
endlocal
