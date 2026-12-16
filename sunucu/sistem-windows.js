// Windows'a özel işler TEK BU KAPIDAN açılır (işin kendisi sistem-windows-*.js'te): tuş gönderme, medya tuşları, metin yazma, program/dosya/site açma.
// Mac desteği eklenirken sadece bunun bir eşi (sistem-mac.js) yazılır; geri kalan kod sistem.js üzerinden aynı işlevleri çağırır.
//
// Yol: Windows'un kendi işlevleri (user32.dll SendInput, shell32.dll ShellExecuteW) "koffi" kütüphanesiyle doğrudan çağrılır.
// Ayrı yardımcı program ya da PowerShell çalıştırılmaz; koffi hazır derlenmiş gelir ve paketlenmiş Electron programında çalışır.
//
// Kısayollar harf olarak değil, klavyedeki fiziksel tuşun yeri olarak gönderilir (tarama kodu). Böylece Windows tuşu kullanıcının
// klavye düzenine göre çevirir: Türkçe Q klavyede "ş" tuşu yine "ş" olur. Tuş adları tarayıcının KeyboardEvent.code adlarıdır.
// Not: Windows, yönetici olarak çalışan pencerelere sıradan programın tuş göndermesine izin vermez (hata da bildirmez).
//
// İşler dosyalara bölündü (karar 12.12); bu dosya sadece kapıdır, dışarıya açılan işlevler eskisiyle aynıdır:
//   sistem-windows-ortak.js  Windows modüllerinin ortak temeli
//   sistem-windows-girdi.js  Tuş, fare ve yazı
//   sistem-windows-ses.js  Ses
//   sistem-windows-programlar.js  Programlar
//   sistem-windows-surecler.js  Süreçler ve program başlatma
//   sistem-windows-ekranlar.js  Ekranlar ve pencere yerleştirme
//   sistem-windows-medya.js  Medya
//   sistem-windows-ag.js  Ağ sayaçları, ağ kartları, ağın türü
//   sistem-windows-imlec.js  İmlecin altındaki değer
export { tusGecerli, medyaGecerli, karakterTusu, kisayolGonder, medyaGonder, fareTekerlegi, fareTekerlegiBirim, fareTusuGecerli, fareHareket, fareTikla, fareTus, fareBirak, hepsiniBirak, tuslariBirak, metinYaz, klavyeYazisi, yolAc, agAyariAc, siteAc, karakterKisayolGonder } from "./sistem-windows-girdi.js";
export { anaSes, mikrofon, cikisAygitlari, cikisSec, sesliProgramlar, programSes, sesDurumu } from "./sistem-windows-ses.js";
export { ondekiProgram, ondekiExe, ondekiPencereNo, surecPenceresiVar, acikProgramlar, programPencereleri, programKapat, kisayolCoz, programCoz, kuruluProgramlar, kuruluProgramlarArkada, tarayiciKimligiGecerli, tarayicilar } from "./sistem-windows-programlar.js";
export { calisanSurecler, dosyaAciklamasi, dosyaSurumu, surumBilgisi, exeSimgesi, programMenusu, windowsAraciMi, yoneticiIster, programYenidenCalistir, programBaslat, denemeProgramiBaslat, oyunAdresiAc, obsBirlikteBaslat, obsKurulu } from "./sistem-windows-surecler.js";
export { monitorler, monitorSayisi, pencereDigerEkrana, yerlesimGecerli, pencereYerlesimleri, pencereMonitorleri, pencereYerlestir, baslatPenceresiniKoy, monitorOzeti, programiOneAl } from "./sistem-windows-ekranlar.js";
export { medyaOturumlari, medyaKapak, medyaKomutu, medyaUygulamaAdi } from "./sistem-windows-medya.js";
export { agKartlari, agSayaclari, agTurleri } from "./sistem-windows-ag.js";
export { suruklemeBitir, imlecDegeri } from "./sistem-windows-imlec.js";

// Voicemeeter köprüsü (4b): ayrı dosyada; buradan açılır ki kuru çalışma kipi (sistem.js) yazma işlevlerini de tutsun
export { vmBul, vmBaslat, vmBitir, vmTur, vmKirli, vmSayi, vmYazi, vmYaz, vmKomut } from "./voicemeeter-windows.js";
