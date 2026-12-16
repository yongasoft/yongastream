// yongastream · klasor-dugmeleri.js · Klasörden düğme (iş kartı DK, Ek 2; karar 9.12: "Kullanıcı bir klasör oluştursun, içine kısayolları
// atsın; oraya attığı kısayol düğme olarak gelsin. Sadece program ve oyun kısayolları.")
"use strict";
// Bilgisayarda Düğmeler listesinin arama satırındaki klasör düğmesi pencereyi açar: klasörü seç, içindeki program ve oyun kısayolları
// logo + ad + onay kutusuyla listelenir; "Ekle" ile onaylananlar düğme listesinde kendi kategorisinde ("klasor" grubu, kalemle
// taşınabilir/adlandırılabilir) düğme olur. Klasöre sonradan atılan kısayol kendiliğinden düğme olmaz: bilgisayarda "N yeni öğe var"
// bildirimi çıkar, oradan bu pencere açılır. Değişen kısayol (hedefi/argümanı) çalışmaz ve listede "Değişti" olarak yeniden onay bekler.
// Klasör seçme, liste ve onay SADECE bilgisayardan (sunucu/klasor-dugmeleri.js denetler); telefona sadece onaylı öğelerin adı ve simgesi
// gelir (KLASOR_DUGMELERI; tanım yazabilen cihazın Düğme ekle listesi için). Anlatım Rehber'de.
var KLASOR_DUGMELERI = [], kdPencere = null;
var KD_SEBEP = { tur: "a.klasorDugmeleri.sebepTur", komut: "a.klasorDugmeleri.sebepKomut", yorumlayici: "a.klasorDugmeleri.sebepYorumlayici",
  arguman: "a.klasorDugmeleri.sebepArguman", adres: "a.klasorDugmeleri.sebepAdres", okunamadi: "a.klasorDugmeleri.sebepOkunamadi",
  hedefYok: "a.klasorDugmeleri.sebepHedefYok", baglanti: "a.klasorDugmeleri.sebepBaglanti", sistem: "a.klasorDugmeleri.sebepSistem",
  yonetici: "a.klasorDugmeleri.sebepYonetici" };
var KD_DURUM = { onayli: "a.klasorDugmeleri.eklendi", yeni: "a.klasorDugmeleri.yeni", degisti: "a.klasorDugmeleri.degisti", yok: "a.klasorDugmeleri.klasordeYok" };

baglanti.on("klasorDugmeleri", function (m) {
  KLASOR_DUGMELERI = (m && Array.isArray(m.liste) ? m.liste : []).filter(function (x) { return x && typeof x.id === "string" && typeof x.ad === "string"; });
  if (typeof kutListeleriYenile === "function") kutListeleriYenile();
  if (typeof aktifBolum !== "undefined" && aktifBolum === "duzen" && typeof dzCiz === "function") dzCiz();
});
baglanti.on("klasorListe", function (m) { if (kdPencere && kdPencere.guncelle) kdPencere.guncelle(m); });
// Klasöre yeni (onaysız) ya da değişmiş öğe düştü: sadece bilgisayarda bildirim; düğmesi pencereyi açar
baglanti.on("klasorYeni", function (m) {
  if (!m || !(m.sayi > 0) || typeof progYerel !== "function" || !progYerel()) return;
  Parca.bildirim(T("a.klasorDugmeleri.yeniOgeVar", { sayi: m.sayi }), { sure: 15000, dugmeYazi: T("a.klasorDugmeleri.goster"), geriAl: function () { klasorPenceresi(); } });
});
// Klasör çok sık değişiyor: sunucu izlemeyi durdurdu (pencere açılınca yeniden başlar). Sadece bilgisayarda.
baglanti.on("klasorIzlemeDurdu", function () {
  if (typeof progYerel !== "function" || !progYerel()) return;
  Parca.bildirim(T("a.klasorDugmeleri.izlemeDurdu"), { sure: 15000, dugmeYazi: T("a.klasorDugmeleri.goster"), geriAl: function () { klasorPenceresi(); } });
});

// Düğme listesindeki grup öğeleri (kutuphane.js kutuphane() çağırır)
function klasorKutuphaneOgeleri() {
  return KLASOR_DUGMELERI.map(function (x) {
    return { yazi: x.ad, simge: x.tur === "url" ? "oyun" : "ekran", resim: /^data:image\/png;base64,/.test(x.simge || "") ? x.simge : "", renk: Parca.palet.renk("kursun"),
      gorev: { tur: "klasorOgesi", hedef: x.id }, alt: T("a.klasorDugmeleri.programiAc") };
  });
}
function klasorOgesiAdi(id) { var x = KLASOR_DUGMELERI.filter(function (o) { return o.id === id; })[0]; return x ? x.ad : "?"; }
// Panel düğmesi (ayar-menusu.js calistir): sunucu onaylı öğeyi yeniden denetler, açar ya da öne getirir
function klasorOgesiCalistir(d) {
  return komutGonder("klasorOgesi", { id: d.gorev.hedef }, T("a.klasorDugmeleri.programiAc")).then(function () { geriBildirim(d); }, function () {});
}

// Arama satırındaki klasör düğmesi (sadece bilgisayar); yazılı, aramanın altında kendi satırında (KD AS-1, duzenleyici.css)
function klasorDugmesi() {
  if (typeof progYerel !== "function" || !progYerel()) return null;
  return Parca.dugme({ yazi: T("a.klasorDugmeleri.klasordenEkle"), simge: "klasor", ekleme: true, sinif: "kut-klasor", tikla: function () { klasorPenceresi(); } });
}
function klasorPenceresi() {
  if (kdPencere) return;
  var secili = {}, cikar = {}, son = null;
  var ust = el("div", { sinif: "kd-ust" }), liste = el("div", { sinif: "kd-liste" });
  var ekle = Parca.dugme({ yazi: T("a.klasorDugmeleri.kaydet"), tur: "ana", sinif: "kd-kaydet", devreDisi: true, tikla: function () {
    var e = Object.keys(secili), c = Object.keys(cikar);
    if (!e.length && !c.length) return;
    baglanti.gonder({ tip: "klasorOnayla", ekle: e, cikar: c });
  } });
  function sayilar() { ekle.disabled = !Object.keys(secili).length && !Object.keys(cikar).length; }
  function sec(yol) { secili = {}; cikar = {}; baglanti.gonder({ tip: "klasorSec", yol: yol }); }
  function klasorSecici() {
    var masa = window.yongaMasaustu;
    if (masa && typeof masa.dosyaSec === "function") return masa.dosyaSec(true).then(function (y) { if (y) sec(y); }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
    adSor(T("a.klasorDugmeleri.klasorYolu"), "", (son && son.klasor) || "", function (y) { if (y) sec(y); }, 400);
  }
  // Satır: logo + ad; altında durum ve AÇACAĞI PROGRAMIN ADI (dosya adı ya da mağaza; yol değil), ek ayarı varsa kısa not. Ek ayarın
  // kendisi bir adım geride: satıra basınca açılır (Parca.acilir).
  function satir(o) {
    var red = o.durum === "red" || o.durum === "yok" || (o.durum === "degisti" && o.sebep);
    var durumYazi = KD_DURUM[o.durum] ? T(KD_DURUM[o.durum]) : "";
    var alt = o.sebep ? T(KD_SEBEP[o.sebep] || KD_SEBEP.tur) : o.program ? T(o.ekAyar ? "a.klasorDugmeleri.acarEkAyar" : "a.klasorDugmeleri.acar", { durum: durumYazi, program: o.program }) : durumYazi;
    var kutu = null;
    if (o.durum === "onayli") kutu = Parca.onayKutusu({ isaretli: true, etiket: o.ad, degisince: function (v) { if (v) delete cikar[o.id]; else cikar[o.id] = 1; sayilar(); } });
    else if (!red) kutu = Parca.onayKutusu({ isaretli: false, etiket: o.ad, degisince: function (v) { if (v) secili[o.dosya] = 1; else delete secili[o.dosya]; sayilar(); } });
    else if (o.durum === "yok" || o.durum === "degisti") kutu = Parca.dugme({ yazi: T("a.ayarMenusu.kaldir"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "kd-kaldir", tikla: function () { if (o.id) cikar[o.id] = 1; s.classList.add("soluk"); sayilar(); } });
    var ozellik = { resim: o.simge || "", simge: o.tur === "url" ? "oyun" : red ? "uyari" : "ekran", ad: o.ad, alt: alt, soluk: red, sinif: "kd-oge" + (red ? " kd-red" : ""), sag: kutu };
    if (!red && o.ekAyar && o.ayar) ozellik.icerik = [Parca.satir({ simge: "ayar", ad: T("a.klasorDugmeleri.ekAyar"), alt: o.ayar, sinif: "kd-ayar" })];
    var s = ozellik.icerik ? Parca.acilir(ozellik) : Parca.satir(ozellik);
    s.dataset.dosya = o.dosya; s.dataset.durum = o.durum;
    return s;
  }
  function guncelle(m) {
    son = m || son || { ogeler: [] };
    if (m && m.ok === false && m.hata) toast(m.hata);
    if (m && m.eklenen) toast(T("a.klasorDugmeleri.eklendiSayi", { sayi: m.eklenen }));
    if (m && m.reddedilen) toast(T("a.klasorDugmeleri.reddedildiSayi", { sayi: m.reddedilen }));
    secili = {}; cikar = {}; sayilar();
    ust.replaceChildren(Parca.satir({ simge: "klasor", ad: son.klasorAd || T("a.klasorDugmeleri.klasorYok"), alt: son.klasor || "", sinif: "kd-klasor",
      sag: [Parca.dugme({ yazi: son.klasor ? T("a.klasorDugmeleri.klasoruDegistir") : T("a.klasorDugmeleri.klasorSec"), simge: "klasor", sadeceSimge: !!son.klasor, tur: son.klasor ? "" : "ana", sinif: "kd-sec", tikla: klasorSecici }),
        son.klasor ? Parca.dugme({ yazi: T("a.klasorDugmeleri.klasoruBirak"), simge: "kapat", sadeceSimge: true, tur: "kucuk", sinif: "kd-birak", tikla: function () {
          Parca.onay({ baslik: T("a.klasorDugmeleri.klasoruBirak"), mesaj: T("a.klasorDugmeleri.birakSoru"), evet: T("a.klasorDugmeleri.klasoruBirak"), evetIslev: function () { sec(""); } });
        } }) : null] }));
    var l = (son.ogeler || []);
    liste.replaceChildren.apply(liste, l.length ? l.map(satir) : [Parca.bos({ simge: "klasor", baslik: son.klasor ? T("a.klasorDugmeleri.bos") : T("a.klasorDugmeleri.klasorSecilmedi") })]);
  }
  kdPencere = Parca.pencere({ baslik: T("a.klasorDugmeleri.baslik"), genis: true, sinif: "kd-pencere", icerik: [ust, liste],
    dugmeler: [{ yazi: T("a.dugmePaneli.bitti"), sinif: "kd-bitti", tikla: function () { kdPencere = null; } }, ekle], kapaninca: function () { kdPencere = null; } });
  kdPencere.guncelle = guncelle;
  guncelle({ ogeler: [] });
  liste.replaceChildren(Parca.yukleniyor(3));
  if (!baglanti.gonder({ tip: "klasorDurum" })) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
}
