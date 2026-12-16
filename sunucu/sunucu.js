// yongastream sunucusu (başlatıcı)
// - Telefonun açtığı arayüzü (arayuz/index.html) ev ağına sunar.
// - Telefonla WebSocket (/ws) üzerinden konuşur; eşleşmemiş cihazı reddeder.
// - OBS'e sadece bu sunucu bağlanır; OBS şifresi bu bilgisayardan çıkmaz.
//
// Bu dosya sadece parçaları sırayla açar ve birbirine bağlar. İşin kendisi parçalardadır:
//   ayarlar.js   ayar dosyaları (okuma, yazma, yedekten dönme), veri klasörü, OBS bağlantı bilgisi
//   istekler.js  dosya sunma ve HTTP istekleri (şifresiz ve şifreli sunucu)
//   baglanti.js  telefonla WebSocket bağlantısı: kimlik doğrulama, eşleştirme, cihaz listesi
//   komutlar.js  giriş yapmış cihazdan gelen mesajların ilgili parçaya dağıtımı
//   ekranlar.js  OBS ekran sayfaları: sayaçlar, kesme işareti, kayan bant, sosyal bant
//   otomasyon.js otomasyonlar; adim-motoru.js sıralı adım çalıştırma (otomasyon ve makro ortak)
//   makro.js     makrolar (tanımlar veri/makrolar.json'da, sadece bilgisayar yazar); islemler.js makro işlemlerinin sabit listesi;
//                sistem.js + sistem-windows.js işletim sistemine özel kısım (tuş gönderme, program açma, öndeki program)
//   mikser.js    ses mikseri: OBS ses kaynaklarını bulur/sınıflandırır, canlı seviye, konuşma uyarısı (işaretler veri/mikser.json'da, sadece bilgisayar yazar)
//   sayaclar.js  kullanıcının sayaçları (ölüm, galibiyet…): tanım ve değer veri/sayaclar.json'da, tanımı sadece bilgisayar yazar
//   listeler.js  yayın listeleri / Görevler (O10a): tanım ve maddeler veri/listeler.json'da, tanımı sadece bilgisayar yazar
//   yayin-ekranlari.js bilgi bantları + ilerleme çubukları (O10b): tanımlar veri/yayin-ekranlari.json'da, tanımı bilgisayar ya da Sahip yazar
//   medya.js     medya kontrolü: Windows'ta çalan şarkı/video, süre, oynat/duraklat, sarma (Windows'un ortak medya bilgisi)
//   voicemeeter.js Voicemeeter bağlantısı (4b): kuruluysa kendiliğinden bulunur; kanal sesi, sessiz, A/B, ayar yükleme (resmi DLL, koffi)
//   widgetlar.js görev çubuğu widget'larının veri kaynakları (CPU, RAM, disk, açık programlar); yeni widget kaynağı buraya kayıt olur
//   pencereler.js Pencereler paneli (iş kartı L): monitörler + açık programlar + Başlat listesi (widget kaynağı), öne getir / ekrana taşı
//   baglantilar.js bağlantı merkezi (X): platform/hizmet bağlantı parçaları (sunucu/baglantilar/), platformdan bağımsız olay katmanı
//   foto-klip.js foto ve klip (T): OBS'ten o anın fotoğrafı/klibi, yayın oturumuna göre saklama ve sınırlar, sohbet komutu (!foto/!klip)
//   sahneler.js  sahne şablonları (hazır düzenden OBS'te yeni sahne; sadece bilgisayar) ve kamera konumu düğmesi
//   programlar.js makro ekranına program bağlama, modlar, otomatik geçiş (tanımlar veri/baglamalar.json'da, sadece bilgisayar yazar)
//   yedek.js     yedek / geri yükle, otomatik günlük yedek (yedek-ortak.js: yedeğe giren dosyalar, açılışta geri yükleme)
//   kayit.js     sürekli hata günlüğü (3 taraf, 7 gün/20 MB); hata-gunlugu.js arayüzden gelen hata kaydı, günlüğü okuma ve süre ayarı
//   performans.js yayın performans özeti (HG 4. parça): her yayın/kayıt için kısa özet, okuma bilgisayar ve Sahip, hiçbir yere gönderilmez
//   dene.js      "Kendini dene": tehlikesiz kendi kendini deneme raporu (sadece okuma; sadece bilgisayar)
//   guvenlik.js  ortak güvenlik kontrolleri, yayin.js mesaj gönderme, parca.js parça yönetimi
// Temel parçalar (ayarlar, OBS, sertifika, istekler, bağlantı) açılamazsa program açılmaz.
// Diğerleri (komutlar, ekranlar, otomasyon, makro) açılamazsa kayda yazılır, program onlarsız çalışır.
import { kayit } from "./kayit.js";
import { ObsBaglanti } from "./obs.js";
import { sertifikaHazirla } from "./sertifika.js";
import { VERI, ayar, ayarlarKur, obsBilgisi } from "./ayarlar.js";
import { isteklerKur } from "./istekler.js";
import { baglantiKur } from "./baglanti.js";
import { agAdresleri } from "./ag.js";
import { yayinla, obsDurumuGonder } from "./yayin.js";
import { obsAcilisKur, obsAcilisBasladi } from "./acilis-bildirimi.js";
import { karsilamaGerekli } from "./ilk-acilis.js";
import { parcaAc, parcaAcilamadi, korumali } from "./parca.js";

import { dilHatasi } from "./dil.js";
// Yakalanmamış hata ve reddedilen söz (sunucu ve aynı süreçteki program penceresinin ana süreci): sürekli günlüğe (kayit.js)
process.on("unhandledRejection", (h) => kayit.hata("Reddedilen söz (yakalanmamış)", h && h.stack || h));
process.on("uncaughtException", (h) => kayit.hata("Beklenmeyen hata", h && h.stack || h));

function temel(ad, kur) {
  const api = parcaAc(ad, kur);
  if (!api) throw dilHatasi("sunucu.sunucu.bolumuAcilamadiAyrintiKayit", { ad: ad });
  return api;
}
// İsteğe bağlı parça: dosyası ayrı yüklenir; dosya bozuk olsa bile (yazım hatası dahil) program onsuz açılır
async function parcaYukle(ad, dosya, kurAdi, bag) {
  let mod;
  try { mod = await import(dosya); } catch (h) { return parcaAcilamadi(ad, h); }
  return parcaAc(ad, () => mod[kurAdi](bag));
}

// Parçaların birbirine ulaştığı liste; açılamamış parça null kalır
const P = { baglanti: null, komutlar: null, ekranlar: null, otomasyon: null, makro: null, topuz: null, programlar: null, mikser: null, sayaclar: null, listeler: null, yayinEkranlari: null, kisayollar: null, sahneler: null, yonetici: null, dene: null, medya: null, voicemeeter: null, widgetlar: null, pencereler: null, baglantilar: null, fotoKlip: null, cokluYayin: null, yedek: null, sorun: null, guvenlikRaporu: null, gunluk: null, deneme: null, performans: null };

temel("ayarlar", ayarlarKur);
// İlk açılış karşılaması gerekli mi: hemen karar verilir (ilk açılışta pencere açılmadan kapatılsa da bir sonraki açılışta çıksın)
karsilamaGerekli();
const obs = temel("obs", () => new ObsBaglanti({ ...obsBilgisi(), bilgiAl: obsBilgisi }));
P.ekranlar = await parcaYukle("ekranlar", "./ekranlar.js", "ekranlarKur", { obs, P });
P.otomasyon = await parcaYukle("otomasyon", "./otomasyon.js", "otomasyonKur", { obs, P });
P.makro = await parcaYukle("makro", "./makro.js", "makroKur", { obs, P });
P.topuz = await parcaYukle("topuz", "./topuz.js", "topuzKur", { P });
P.programlar = await parcaYukle("programlar", "./programlar.js", "programlarKur", {});
P.mikser = await parcaYukle("mikser", "./mikser.js", "mikserKur", { obs });
P.sayaclar = await parcaYukle("sayaclar", "./sayaclar.js", "sayaclarKur", {});
P.listeler = await parcaYukle("listeler", "./listeler.js", "listelerKur", {});
P.yayinEkranlari = await parcaYukle("yayinEkranlari", "./yayin-ekranlari.js", "yayinEkranlariKur", { obs });
P.kisayollar = await parcaYukle("kisayollar", "./kisayollar.js", "kisayollarKur", {});
P.sahneler = await parcaYukle("sahneler", "./sahneler.js", "sahnelerKur", { obs });
P.medya = await parcaYukle("medya", "./medya.js", "medyaKur", {});
P.voicemeeter = await parcaYukle("voicemeeter", "./voicemeeter.js", "voicemeeterKur", { P });
P.widgetlar = await parcaYukle("widgetlar", "./widgetlar.js", "widgetlarKur", { P });
P.pencereler = await parcaYukle("pencereler", "./pencereler.js", "pencerelerKur", { P });
P.klasorDugmeleri = await parcaYukle("klasorDugmeleri", "./klasor-dugmeleri.js", "klasorDugmeleriKur", { P });
P.yongaKutuphanesi = await parcaYukle("yongaKutuphanesi", "./yonga-kutuphanesi.js", "yongaKutuphanesiKur", {});
P.programIsigi = await parcaYukle("programIsigi", "./program-isigi.js", "programIsigiKur", { P });
P.baglantilar = await parcaYukle("baglantilar", "./baglantilar.js", "baglantilarKur", {});
// Platform olayı → otomasyon tetikleyicisi (PB 5a); dinleyicinin hatası sadece onu etkiler (baglantilar.js dagit)
if (P.baglantilar && P.otomasyon) P.baglantilar.olayDinle(P.otomasyon.platformOlayi);
P.fotoKlip = await parcaYukle("fotoKlip", "./foto-klip.js", "fotoKlipKur", { obs, P });
P.cokluYayin = await parcaYukle("cokluYayin", "./coklu-yayin.js", "cokluYayinKur", {});
P.yonetici = await parcaYukle("yonetici", "./yonetici.js", "yoneticiKur", { P, obs });
// Sohbet akışı (PB 2. parça): bağlantıların olay katmanını dinler, kimin alacağını yöneticiye sorar
P.sohbet = await parcaYukle("sohbet", "./sohbet.js", "sohbetKur", { P });
// Olay bildirimleri (PB 4a): hangi olay türü telefonda/bilgisayarda kısa bildirim verir (ortak ayar; satırı sohbet.js işaretler)
P.olayBildirim = await parcaYukle("olayBildirim", "./olay-bildirim.js", "olayBildirimKur", { P });
// İzleyici sayısı (PB 3. parça): parçaların verdiği sayı, Sohbet'in alıcı kuralıyla widget yolundan
P.izleyici = await parcaYukle("izleyici", "./izleyici.js", "izleyiciKur", { P });
// Uyarılar (PB 4b): olay gelince yayına giden uyarı ekranı (mevcut/uyari.html); türün açık olup olmadığını olayBildirim söyler
P.uyarilar = await parcaYukle("uyarilar", "./uyarilar.js", "uyarilarKur", { P });
// Sohbet komutları (PB 5b): "!ad" → önceden seçilmiş makro; bağlantılar, makro ve foto/klip parçasından sonra açılır
P.sohbetKomutlari = await parcaYukle("sohbetKomutlari", "./sohbet-komutlari.js", "sohbetKomutlariKur", { P });
P.yedek = await parcaYukle("yedek", "./yedek.js", "yedekKur", { P });
P.sorun = await parcaYukle("sorun", "./sorun-bildir.js", "sorunBildirKur", { obs, P });
P.gunluk = await parcaYukle("gunluk", "./hata-gunlugu.js", "hataGunluguKur", {});
P.performans = await parcaYukle("performans", "./performans.js", "performansKur", { obs });
obsAcilisKur(obs);
// "Yeni sürüm var" (surum-bildirimi.js, YD C): sadece bilgisayara haber; açılamazsa program onsuz çalışır
P.surumBildirimi = await parcaYukle("surumBildirimi", "./surum-bildirimi.js", "surumBildirimiKur", {});
P.baglanti = temel("baglanti", () => baglantiKur({ obs, P }));
P.komutlar = await parcaYukle("komutlar", "./komutlar.js", "komutlarKur", { obs, P });

// ---------- HTTPS sertifikası ve sunucular ----------
const SERTIFIKA = temel("sertifika", () => sertifikaHazirla(VERI, agAdresleri()));
const { sunucu, guvenliSunucu, anaDinleyici, kurulumDinleyici } = temel("istekler", () => isteklerKur({ sertifika: SERTIFIKA,
  eslestirmeAdresi: () => P.baglanti.eslestirmeAdresi(), gecisKaniti: (b) => P.baglanti.gecisKaniti(b) }));
P.baglanti.sertifikaBagla(SERTIFIKA); // sertifika geçişi: cihazların durumu, kendiliğinden bitirme
// Kendini dene (Ayarlar; sadece bilgisayar): sertifika hazır olunca açılır, açılamazsa program onsuz çalışır
// Test botu (iş kartı KT): onay kutusuyla başlayan gerçek denemeler (OBS'te geçici sahne); sadece bilgisayar
P.testBotu = await parcaYukle("testBotu", "./test-botu.js", "testBotuKur", { obs, P });
P.dene = await parcaYukle("dene", "./dene.js", "deneKur", { obs, P, sertifika: SERTIFIKA });
// Güvenlik raporu (Cihazlar → Bağlantı güvenliği; sadece bilgisayar): sertifika hazır olunca açılır, açılamazsa program onsuz çalışır
P.guvenlikRaporu = await parcaYukle("guvenlikRaporu", "./guvenlik-raporu.js", "guvenlikRaporuKur", { P, sertifika: SERTIFIKA });
sunucu.on("upgrade", P.baglanti.yukseltme(false));
guvenliSunucu.on("upgrade", P.baglanti.yukseltme(true));

// ---------- OBS durumu bütün cihazlara ----------
obs.on("baglanti", korumali("obs", (d) => {
  yayinla({ tip: "obs", durum: d });
  if (d === "bagli") obsDurumuGonder(obs.durumKopya());
}));
obs.on("durum", korumali("obs", (d) => obsDurumuGonder(d)));
obs.on("istatistik", korumali("obs", (s) => yayinla({ tip: "istatistik", s })));

// ---------- Başlat ----------
// Masaüstü programı (Electron) sunucunun hazır olduğunu ve hataları buradan öğrenir
let hazirCoz, hazirRed;
export const hazir = new Promise((c, r) => { hazirCoz = c; hazirRed = r; });
export const bilgi = { port: ayar.port, veri: VERI, eslestirmeAdresi: () => P.baglanti.eslestirmeAdresi() };

for (const [s, p] of [[kurulumDinleyici, ayar.port], [anaDinleyici, ayar.httpsPort]]) {
  s.on("error", (h) => {
    // EACCES: Windows bu kapıyı başka bir işe ayırmış; kullanıcı için aynı durum
    const dolu = h.code === "EADDRINUSE" || h.code === "EACCES";
    kayit.hata(dolu ? `Port ${p} kullanımda (${h.code}). Başka bir program ya da açık kalmış bir yongastream olabilir.` : "Sunucu başlatılamadı: " + h.message);
    if (process.versions.electron) return hazirRed(dolu ? dilHatasi("masaustu.kullanilamaz.kapiDolu", { kapi: p }) : h); // nedeni program penceresi gösterir
    process.exit(1);
  });
}

// Önce şifreli kapı: o açılamazsa telefon bağlanamaz, program açılmış sayılmaz (kurulum kapısı hiç açılmaz)
anaDinleyici.listen(ayar.httpsPort, "0.0.0.0", () => {
  kayit.bilgi(`Şifreli bağlantı açıldı, port ${ayar.httpsPort}`);
  kurulumDinleyici.listen(ayar.port, "0.0.0.0", acildi);
});
function acildi() {
  hazirCoz();
  kayit.bilgi(`Sunucu açıldı, port ${ayar.port}`);
  P.baglanti.kodGoster();
  obs.baslat();
  // "OBS'i programla birlikte aç" (ayar.json obsBirlikteAc, varsayılan kapalı): OBS kapalıysa bildirim alanına küçültülmüş açılır.
  // Bağlantıyı obs.baslat()'ın yeniden bağlanma döngüsü kurar. Program kapanırken OBS kapatılmaz. sistem.js ayrı yüklenir:
  // yüklenemezse sadece bu iş atlanır, sunucu etkilenmez.
  if (ayar.obsBirlikteAc === true) {
    import("./sistem.js").then((s) => {
      const d = s.obsBirlikteBaslat();
      if (d === "baslatildi") { kayit.bilgi("OBS programla birlikte açıldı"); obsAcilisBasladi(); }
      else if (d === "bulunamadi") kayit.bilgi("OBS bulunamadı; programla birlikte açılmadı");
    }).catch((h) => kayit.uyari("OBS programla birlikte açılamadı", h && h.message || String(h)));
  }
  // Kodun süresi dolunca yenisini göster
  setInterval(korumali("baglanti", () => { if (Date.now() > P.baglanti.kodBitis()) P.baglanti.kodGoster(); }), 30000);
}
