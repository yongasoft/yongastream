// yongastream · otomasyon.js · Otomasyonlar (Düzenleyici → Otomasyonlar): tek liste (Z8 madde 19, Öneri A)
"use strict";
// =====================================================================
// OTOMASYONLAR
//   Otomasyon = adı olan bir adım listesi. Panele düğme olarak konur (kütüphane → Otomasyonlar). Basınca adımlar BİLGİSAYARDA
//   (sunucuda) sırayla çalışır: telefon kapansa da yarıda kalmaz. Çalışırken tekrar basmak durdurur.
//   Ekranda tek "Otomasyonlar" listesi ve tek "Yeni otomasyon" (Z8 madde 19). Kayıtta iki tür aynen durur (O8); tür kaydederken
//   adımlardan çıkar: içinde program/makro/işlem adımı olan program otomasyonudur (bilgisayara özel, telefonda kilitli görünür).
//     OBS otomasyonu: V.otomasyonlar: [{ id, ad, adimlar: [{ tur, hedef, hedefUuid, sn }] }] (eski kayıtlar böyle, aynen çalışır)
//     Program otomasyonu: V'de { id, ad, tur: "program", adimlar: [{ tur }] } taslağı; asıl adımlar (program aç/kapat/öne getir,
//       makro, işlem, OBS adımları, bekle) bilgisayarın kendi dosyasında (sunucu/otomasyon.js, OTO_TANIM). Sadece bilgisayarda düzenlenir.
//   Tetikleyici (her iki türde, isteğe bağlı, varsayılan kapalı): OTO_TANIM'da { tur, acik, exe, saat, gunler, bekleme, olay, odul }.
//   Platform olayı (PB 5a): seçenekler platform adıyla yazılmaz; açık bağlantı parçalarının tanıttığı olay türlerinden gelir
//   (BG.liste[].olaylar; sohbet ve komut hariç). Kanal puanı ödülünde isteğe bağlı ödül adı (boş = her ödül).
//   Korumalar (sunucuda): en fazla 20 adım, toplam 30 dk, bir otomasyon başka otomasyonu çağıramaz (öyle bir adım yok),
//   aynı otomasyon aynı anda iki kez çalışmaz, hata veren adımda durur; otomatik tetiklemede bekleme süresi ve dakika sınırı.
//   Adımlar bilerek "aç/kapat" değil ayrı ayrı "aç" ve "kapat"tır: otomasyon iki kez çalışınca tersini yapmasın.
// =====================================================================
var OTO_ADIMLAR = {
  sahne: { ad: T("a.kutuphane.sahneyeGec"), hedef: "sahne", grup: "obs" },
  sesKapat: { ad: T("a.otomasyon.sesiKapat"), hedef: "ses", grup: "obs" },
  sesAc: { ad: T("a.otomasyon.sesiAc"), hedef: "ses", grup: "obs" },
  kaynakGoster: { ad: T("a.otomasyon.kaynagiGoster"), hedef: "kaynak", grup: "obs" },
  kaynakGizle: { ad: T("a.otomasyon.kaynagiGizle"), hedef: "kaynak", grup: "obs" },
  kayanAc: { ad: T("a.otomasyon.kayanBandiAc"), grup: "obs" },
  kayanKapat: { ad: T("a.otomasyon.kayanBandiKapat"), grup: "obs" },
  bantGoster: { ad: T("a.otomasyon.sosyalBandiSimdiGoster"), grup: "obs" },
  kayitBaslat: { ad: T("a.otomasyon.kaydiBaslat"), grup: "obs" },
  kayitDurdur: { ad: T("a.otomasyon.kaydiDurdur"), grup: "obs" },
  replay: { ad: T("a.baglanti.replayKaydet"), grup: "obs" },
  programAc: { ad: T("a.otomasyon.programiAc"), hedef: "program", grup: "program" },
  programOne: { ad: T("a.otomasyon.programiOneGetir"), hedef: "program", grup: "program" },
  programKapat: { ad: T("a.otomasyon.programiKapat"), hedef: "program", grup: "program" },
  makro: { ad: T("a.otomasyon.makroyuCalistir"), hedef: "makro", grup: "program" },
  islem: { ad: T("a.otomasyon.islem"), hedef: "islem", grup: "program" },
  bekle: { ad: T("a.makro.bekle"), sure: true, grup: "ortak" }
};
// Adım türü seçerken başlıklar: OBS / Program / Bekle (program başlığı sadece bilgisayarda)
var OTO_GRUPLAR = [["obs", "OBS"], ["program", T("a.makro.program")], ["ortak", T("a.makro.bekle")]];
// Adımlarda program grubundan (program aç/kapat/öne al, makro, işlem) adım var mı: varsa tanım bilgisayarın kendi dosyasına gider
function otoProgramAdimliMi(adimlar) { return (adimlar || []).some(function (a) { return (OTO_ADIMLAR[a.tur] || {}).grup === "program"; }); }
var OTO_EN_COK_ADIM = 20;
var OTO_TETIKLER = {
  platform: { ad: "" }, // seçicide olay olay görünür (otoPlatformOlaylari)
  programAcilinca: { ad: T("a.otomasyon.programAcilinca"), program: true },
  programKapaninca: { ad: T("a.otomasyon.programKapaninca"), program: true },
  programOne: { ad: T("a.otomasyon.programOneGelince"), program: true },
  yayinBasla: { ad: T("a.otomasyon.yayinBaslayinca") },
  yayinBit: { ad: T("a.otomasyon.yayinBitince") },
  kayitBasla: { ad: T("a.otomasyon.kayitBaslayinca") },
  kayitBit: { ad: T("a.otomasyon.kayitBitince") },
  saat: { ad: T("a.otomasyon.saatinde"), saat: true }
};
// Platform olayı tetikleyicisi: seçicide "platform:<olay>" değeri (sunucuda { tur: "platform", olay })
var OTO_PLATFORM_DISI = ["sohbet", "komut"];
function otoPlatformOlaylari(secili) {
  var l = [];
  ((typeof BG !== "undefined" && BG && BG.liste) || []).forEach(function (b) {
    if (!b.acik && !(b.giris && b.giris.durum === "bagli")) return;
    (b.olaylar || []).forEach(function (t) { if (OTO_PLATFORM_DISI.indexOf(t) < 0 && l.indexOf(t) < 0) l.push(t); });
  });
  if (secili && l.indexOf(secili) < 0) l.push(secili); // kayıtlı seçim, parça şu an kapalı olsa da kaybolmasın
  return l;
}
function otoPlatformAd(olay) { return T("a.otomasyon.olay." + olay); }
var OTO_GUNLER = [[1, T("a.otomasyon.pzt")], [2, T("a.otomasyon.sal")], [3, T("a.otomasyon.car")], [4, T("a.otomasyon.per")], [5, T("a.otomasyon.cum")], [6, T("a.otomasyon.cmt")], [0, T("a.otomasyon.paz")]]; // Date.getDay sırası: 0 = pazar
var OTO_BEKLEMELER = [10, 30, 60, 300, 600, 1800, 3600];

// Şu an çalışan otomasyonlar (sunucudan gelir): id -> { adim, toplam }
var otoCalisan = {};
baglanti.on("otomasyon", function (liste) {
  otoCalisan = {};
  (liste || []).forEach(function (x) { otoCalisan[x.id] = x; });
  if (typeof deckCiz === "function") deckCiz();
  otoListeYenile();
});
baglanti.on("otomasyonSonuc", function (m) {
  if (m.hata) { kayitEkle("hata", "Otomasyon durdu: " + m.ad, m.adim + ". adım: " + m.hata); toast(T("a.otomasyon.adimdaDurdu", { ad: m.ad, adim: m.adim, hata: m.hata })); }
  else { kayitEkle("bilgi", m.durdu ? "Otomasyon durduruldu: " + m.ad : "Otomasyon tamamlandı: " + m.ad); toast(T(m.durdu ? "a.otomasyon.durdurulduAd" : "a.otomasyon.tamamlandiAd", { ad: m.ad })); }
});

// Bilgisayarın kendi tanımları (program otomasyonu adımları, tetikleyiciler): sadece bilgisayardaki sayfaya gelir
var OTO_TANIM = { yuklendi: false, surum: null, liste: [] };
baglanti.on("otomasyonTanim", function (m) {
  OTO_TANIM = { yuklendi: true, surum: m.surum, liste: Array.isArray(m.liste) ? m.liste : [] };
  otoListeYenile();
});
var otoTanimBekleyen = null;
baglanti.on("otomasyonTanimSonuc", function (m) {
  var b = otoTanimBekleyen; otoTanimBekleyen = null;
  if (!m.ok) { kayitEkle("hata", "Otomasyon kaydedilemedi: " + m.hata); toast(m.hata); }
  else if (b) b();
});
function otoTanimKaydet(liste, sonra) {
  if (otoTanimBekleyen) return toast(T("a.otomasyon.oncekiKayitBekleniyor"));
  if (typeof baglanti.gonder !== "function" || !baglanti.gonder({ tip: "otomasyonTanimKaydet", liste: liste, temel: OTO_TANIM.surum })) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  otoTanimBekleyen = sonra;
}

function otoYerel() { return !!(baglanti.kimlik && baglanti.kimlik.yerel); }
// Liste açıksa yeniden çiz: bilgisayarda Düzenleyici → Otomasyonlar, Sahip telefonda Ayarlar → Makrolar
function otoListeYenile() {
  if ((aktifBolum === "duzen" && dzBolum === "otomasyonlar") || (aktifBolum === "ayar" && ayarGrup === "tanim")) otomasyonAyarCiz();
}
// Sahip telefon (makro.js telTanimCiz'den): aynı liste ve aynı düzenleme paneli. Telefondan sadece OBS adımlı otomasyon eklenir/düzenlenir;
// program adımlı otomasyon ve tetikleyici sadece bilgisayardan (aşağıda "duzenlenir"; sunucu: otomasyon.js vKoru). Telefonda kilitli görünür.
function telOtomasyonCiz() { otomasyonAyarCiz(); }
function otoBul(id) { return (V.otomasyonlar || []).filter(function (o) { return o.id === id; })[0] || null; }
function otoTanimBul(id) { return OTO_TANIM.liste.filter(function (t) { return t.id === id; })[0] || null; }
function otoProgramMi(o) { var t = otoTanimBul(o.id); return t ? !!t.adimlar : o.tur === "program"; }
// Kayıtlı programlar: Başlat listesindeki programlar + program bağlamaları (sunucu da sadece bunları kabul eder)
function otoProgramlar() {
  var l = [];
  (typeof BASLAT_TANIM !== "undefined" ? BASLAT_TANIM : []).forEach(function (b) { if (b.tur === "program" && b.exe && !l.some(function (x) { return x.exe === b.exe; })) l.push({ ad: b.ad, exe: b.exe }); });
  (typeof PROG !== "undefined" ? PROG.baglar : []).forEach(function (b) { if (!l.some(function (x) { return x.exe === b.exe; })) l.push({ ad: b.exe.replace(/\.exe$/i, ""), exe: b.exe }); });
  return l;
}
// Kayıtlı program yoksa (Z3-31): kurulu programlardan seçip başlat listesine ekler (Düzenleyici → Makrolar → Başlat listesindeki
// "Kurulu program" ile aynı yol); liste sunucudan dönünce çağıran yeniden çizer. Sadece bilgisayarda (program yolu bilgisayardan).
function otoProgramEkleDugmesi(yenile) {
  if (typeof kuruluProgramAcSec !== "function" || !(baglanti.kimlik && baglanti.kimlik.yerel)) return null;
  return Parca.dugme({ yazi: T("a.programlar.kuruluProgram"), simge: "arti", tikla: function () {
    kuruluProgramAcSec(function (p) {
      var bitti = false; // baglanti.on'un çıkarma yolu yok: tek seferlik
      baglanti.on("baslatTanim", function () { if (bitti) return; bitti = true; setTimeout(yenile, 0); }); baslatEkle("program", p.ad, p.yol);
    });
  } });
}
function otoSureYazi(sn) { sn = +sn || 0; return sn < 60 ? T("a.ortak.sn", { sayi: sn }) : sn < 3600 ? (sn % 60 ? T("a.ortak.dkSn", { dk: Math.floor(sn / 60), sn: sn % 60 }) : T("a.ortak.dk", { sayi: sn / 60 })) : T("a.ortak.saat", { sayi: sn / 3600 }); }
function otoAdimYazi(a) {
  var t = OTO_ADIMLAR[a.tur];
  if (!t) return T("a.otomasyon.bilinmeyenAdim");
  if (t.sure) return T("a.ortak.bekleOzet", { sure: otoSureYazi(a.sn) });
  if (a.tur === "islem") return a.islem && typeof makroAdimYazi === "function" ? makroAdimYazi(a.islem) : t.ad;
  if (t.hedef === "program" || t.hedef === "makro") return t.ad + ": " + (a.ad || a.exe || "?");
  return t.ad + (t.hedef ? ": " + (a.hedef || "?") : "");
}
function otoTetikYazi(t) {
  var x = OTO_TETIKLER[t.tur];
  if (!x) return "";
  if (x.program) return x.ad + ": " + (t.ad || t.exe);
  if (t.tur === "platform") return otoPlatformAd(t.olay) + (t.odul ? ": " + t.odul : "");
  if (x.saat) return t.saat + (t.gunler && t.gunler.length ? " (" + OTO_GUNLER.filter(function (g) { return t.gunler.indexOf(g[0]) >= 0; }).map(function (g) { return g[1]; }).join(", ") + ")" : "");
  return x.ad;
}
// Düğmeye basınca: çalışmıyorsa başlatır, çalışıyorsa durdurur (karar sunucuda verilir)
function otomasyonCalistir(id) {
  var o = otoBul(id);
  if (!o) { toast(T("a.otomasyon.buDugmeninOtomasyonuSilinmis")); return Promise.resolve(); }
  return komutGonder("otomasyon", { id: id }, "Otomasyon: " + o.ad).then(function (s) {
    toast(s.durdu ? T("a.otomasyon.durduruluyor", { ad: o.ad }) : T("a.otomasyon.basladi", { ad: o.ad, sayi: o.adimlar.length }));
  }, function () {});
}

// ---- Düzenleyici → Otomasyonlar: tek liste (Z8 madde 19) ----
function otomasyonAyarCiz() {
  var tel = document.body.classList.contains("uzak");
  if (tel && !(baglanti.kimlik && baglanti.kimlik.tanim)) return;
  var k = $(tel ? "telOtomasyon" : "ayarOtomasyon"); if (!k) return;
  k.textContent = "";
  var yerel = otoYerel();
  var liste = V.otomasyonlar || [];
  var yeni = function () { otomasyonDuzenle({ id: yeniId(), ad: "", adimlar: [] }, true); };
  var yeniYazi = T("a.otomasyon.yeniOtomasyon");
  // Boşken "yeni" düğmesi boş ekranın içinde (Sayaçlar ve Bantlar gibi); doluyken listenin altında
  if (!liste.length) return k.appendChild(Parca.bos({ simge: "oynat", baslik: T("a.otomasyon.henuzOtomasyonYok"), dugme: { ekleme: true, yazi: yeniYazi, tikla: yeni } }));
  liste.forEach(function (o) {
    var c = otoCalisan[o.id], t = otoTanimBul(o.id), program = otoProgramMi(o);
    var adimlar = t && t.adimlar ? t.adimlar : o.adimlar;
    // Tanımı bilgisayarda olan otomasyon sadece bilgisayarda düzenlenir (sunucu da telefondan gelen değişikliği geri alır); telefonda kilitli
    var kilitli = !(yerel || (!program && !t));
    var ozet = c ? T("a.otomasyon.calisiyorAdim", { adim: c.adim, toplam: c.toplam })
      : T("a.otomasyon.adimSayi", { sayi: adimlar.length }) + (yerel || !program ? ": " + adimlar.map(otoAdimYazi).join(" → ") : "") + (t && t.tetik && t.tetik.acik ? " · " + T("a.otomasyon.otomatikTetik", { tetik: otoTetikYazi(t.tetik) }) : "");
    var satir = Parca.satir({ simge: kilitli ? "kilit" : "degnek", ad: o.ad, alt: ozet, sag: [
      Parca.dugme({ yazi: c ? T("a.makro.durdur") : T("a.makro.dene"), simge: c ? "durdur" : "oynat", sadeceSimge: true, tur: c ? "tehlike" : "", tikla: function () { otomasyonCalistir(o.id); } }),
      kilitli ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tikla: function () { otomasyonDuzenle(o, false); } })] });
    k.appendChild(satir);
  });
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: yeniYazi, simge: "degnek", ekleme: true, tikla: yeni })]));
}

// ---- İşlem adımının ayarı (makro düzenleyicisinin alanlarıyla aynı) ----
function otoIslemAyarla(a, sonra) {
  var kutu = el("div");
  var ayarli = makroAdimAlanlari(a.islem, kutu, function () {});
  if (!ayarli) return sonra();
  Parca.pencere({ baslik: MAKRO_ISLEMLER[a.islem.tur].ad, icerik: [kutu], dugmeler: [
    { yazi: T("a.ayarMenusu.vazgec"), tur: "duz" },
    { yazi: T("a.baslat.tamam"), tur: "ana", kapatma: false, tikla: function (kapat) {
      var e = makroAdimEksik(a.islem);
      if (e) return toast(e);
      kapat(); sonra();
    } }] });
}

// ---- Otomasyon düzenleme penceresi ----
// Tek pencere (Z8 madde 19): adımlar bilgisayarın dosyasındaysa oradan, değilse ortak ayardan gelir. Kaydederken program adımı varsa
// tanım bilgisayarın kendi dosyasına gider (program otomasyonu), yoksa adımlar ortak ayarda kalır (OBS otomasyonu).
function otomasyonDuzenle(asil, yeni) {
  var yerel = otoYerel();
  var tanim = otoTanimBul(asil.id);
  var o = { id: asil.id, ad: asil.ad || "", adimlar: JSON.parse(JSON.stringify((tanim && tanim.adimlar) || asil.adimlar || [])) };
  var programdi = !!(tanim && tanim.adimlar);
  var tetik = JSON.parse(JSON.stringify((tanim && tanim.tetik) || { tur: "yayinBasla", acik: false, bekleme: 60 }));
  var adAlan = Parca.alan({ etiket: T("a.otomasyon.adiDugmedeGorunur"), deger: o.ad, enFazla: 24, yerTutucu: programdi ? T("a.otomasyon.ornekKurguDuzeni") : T("a.otomasyon.ornekYayiniAcMolaya") }), ad = adAlan.girdi;
  var adimKutu = el("div");
  function adimlariCiz() {
    adimKutu.textContent = "";
    if (!o.adimlar.length) adimKutu.appendChild(Parca.bos({ simge: "oynat", baslik: T("a.otomasyon.henuzAdimYok") }));
    o.adimlar.forEach(function (a, i) {
      var tasi = function (yon) { o.adimlar.splice(i, 1); o.adimlar.splice(i + yon, 0, a); adimlariCiz(); };
      adimKutu.appendChild(Parca.satir({ on: el("b", { sinif: "oto-sira", metin: (i + 1) + "." }), ad: otoAdimYazi(a), sag: [
          Parca.dugme({ yazi: T("a.ayarPanelleri.yukariAl"), simge: "yukari", sadeceSimge: true, tur: "kucuk", devreDisi: i === 0, tikla: function () { tasi(-1); } }),
          Parca.dugme({ yazi: T("a.ekranlar.asagiAl"), simge: "asagi", sadeceSimge: true, tur: "kucuk", devreDisi: i === o.adimlar.length - 1, tikla: function () { tasi(1); } }),
          Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "tehlike", tikla: function () { o.adimlar.splice(i, 1); adimlariCiz(); } })] }));
    });
  }
  // Yeni adım: tür + (türe göre) hedef ya da süre. Türler başlıklar altında (OBS, Program, Bekle); Program başlığı sadece bilgisayarda.
  var turAlan = Parca.alan({ etiket: T("a.otomasyon.adimTuru"), etiketGizli: true, secenekler: [] }), turSec = turAlan.girdi;
  OTO_GRUPLAR.forEach(function (g) {
    if (!yerel && g[0] === "program") return;
    var kap = el("optgroup", { label: g[1] });
    Object.keys(OTO_ADIMLAR).forEach(function (t) { if (OTO_ADIMLAR[t].grup === g[0]) kap.appendChild(el("option", { value: t, metin: OTO_ADIMLAR[t].ad })); });
    turSec.appendChild(kap);
  });
  var hedefKutu = el("div", { sinif: "oto-hedef" });
  function secimKutusu(secenekler, bosYazi, ekle) {
    if (!secenekler.length) { hedefKutu.appendChild(el("span", { sinif: "bilgi", metin: bosYazi })); if (ekle) hedefKutu.appendChild(ekle); return; }
    var a = Parca.alan({ etiket: T("a.ayarPanelleri.hedef"), etiketGizli: true, secenekler: [] }), h = a.girdi;
    h.setAttribute("data-rol", "hedef");
    secenekler.forEach(function (x) { h.appendChild(el("option", { value: x[0], metin: x[1], "data-uuid": x[2] || "" })); });
    hedefKutu.appendChild(a);
  }
  function hedefCiz() {
    hedefKutu.textContent = "";
    var t = OTO_ADIMLAR[turSec.value];
    if (t.sure) {
      var sn = Parca.alan({ etiket: T("a.ayarMenusu.sure"), etiketGizli: true, deger: 5, secenekler: [1, 2, 3, 5, 10, 15, 30, 45, 60, 90, 120, 180, 300, 600].map(function (v) { return [v, otoSureYazi(v)]; }) });
      sn.girdi.setAttribute("data-rol", "sure"); hedefKutu.appendChild(sn); return;
    }
    if (!t.hedef) return;
    if (t.hedef === "program") return secimKutusu(otoProgramlar().map(function (p) { return [p.exe, p.ad]; }), T("a.makro.kayitliProgramYok"), otoProgramEkleDugmesi(hedefCiz));
    if (t.hedef === "makro") return secimKutusu((typeof MAKROLAR !== "undefined" ? MAKROLAR : []).map(function (m) { return [m.id, m.ad]; }), T("a.otomasyon.makroYok"));
    if (t.hedef === "islem") return secimKutusu(Object.keys(MAKRO_ISLEMLER).filter(function (k) { return k !== "bekle" && makroIslemGorunur(k); }).map(function (k) { return [k, MAKRO_ISLEMLER[k].ad]; }), "");
    var secenekler = [];
    if (OBS) {
      if (t.hedef === "sahne") secenekler = (OBS.sahneler || []).filter(function (s) { return !/^yongastream · Tam ekran /.test(s); }).map(function (s) { return [s, s, (OBS.sahneKimlik || {})[s] || ""]; });
      if (t.hedef === "ses") secenekler = Object.keys(OBS.sesler || {}).map(function (s) { return [s, s, (OBS.sesKimlik || {})[s] || ""]; });
      if (t.hedef === "kaynak") secenekler = Object.keys(OBS.kaynaklar || {}).map(function (s) { return [s, s, ""]; });
    }
    secimKutusu(secenekler, T("a.otomasyon.obsBagliDegilYa"));
  }
  turSec.onchange = hedefCiz; hedefCiz();
  var ekleDugme = Parca.dugme({ yazi: T("a.otomasyon.adimEkle"), simge: "arti", tikla:  function () {
    if (o.adimlar.length >= OTO_EN_COK_ADIM) return toast(T("a.otomasyon.enFazlaAdim", { sayi: OTO_EN_COK_ADIM }));
    var t = OTO_ADIMLAR[turSec.value], a = { tur: turSec.value };
    var h = hedefKutu.querySelector("[data-rol=hedef]"), sec = h && h.selectedOptions[0];
    if (t.sure) a.sn = +hedefKutu.querySelector("[data-rol=sure]").value || 5;
    else if (t.hedef) {
      if (!h) return toast(t.hedef === "program" || t.hedef === "makro" || t.hedef === "islem" ? T("a.otomasyon.onceSecilecekBirSey") : T("a.otomasyon.buAdimIcinOnce"));
      if (t.hedef === "program") { a.exe = h.value; a.ad = sec.textContent; }
      else if (t.hedef === "makro") { a.id = h.value; a.ad = sec.textContent; }
      else if (t.hedef === "islem") { a.islem = makroYeniAdim(h.value); return otoIslemAyarla(a, function () { o.adimlar.push(a); adimlariCiz(); }); }
      else { a.hedef = h.value; a.hedefUuid = (sec && sec.getAttribute("data-uuid")) || ""; }
    }
    o.adimlar.push(a); adimlariCiz();
  } });
  adimlariCiz();

  // ---- Tetikleyici (sadece bilgisayarda) ----
  var tetikKutu = el("div");
  function tetikCiz() {
    tetikKutu.textContent = "";
    tetikKutu.appendChild(Parca.anahtar({ yazi: T("a.otomasyon.kendiligindenBaslasin"), acik: tetik.acik, degisince: function (v) { tetik.acik = v; tetikCiz(); } }));
    if (!tetik.acik) return;
    var secenekler = Object.keys(OTO_TETIKLER).filter(function (k) { return k !== "platform"; }).map(function (k) { return [k, OTO_TETIKLER[k].ad]; })
      .concat(otoPlatformOlaylari(tetik.tur === "platform" ? tetik.olay : "").map(function (o) { return ["platform:" + o, otoPlatformAd(o)]; }));
    tetikKutu.appendChild(Parca.alan({ etiket: T("a.otomasyon.neZaman"), secenekler: secenekler, deger: tetik.tur === "platform" ? "platform:" + tetik.olay : tetik.tur,
      degisince: function (v) {
        if (v.indexOf("platform:") === 0) { tetik.tur = "platform"; tetik.olay = v.slice(9); } else { tetik.tur = v; delete tetik.olay; }
        tetikCiz();
      } }));
    var x = OTO_TETIKLER[tetik.tur];
    if (tetik.tur === "platform" && tetik.olay === "odul") {
      var od = Parca.alan({ etiket: T("a.otomasyon.odulAdi"), deger: tetik.odul || "", enFazla: 64, yerTutucu: T("a.otomasyon.herOdul"), degisince: function (v) { tetik.odul = String(v || "").trim(); } });
      od.girdi.autocomplete = "off";
      tetikKutu.appendChild(od);
    }
    if (x.program) {
      var pl = otoProgramlar();
      if (tetik.exe && !pl.some(function (p) { return p.exe === tetik.exe; })) pl.unshift({ exe: tetik.exe, ad: tetik.ad || tetik.exe });
      if (!pl.length) { tetikKutu.appendChild(el("span", { sinif: "bilgi", metin: T("a.makro.kayitliProgramYok") })); var pe = otoProgramEkleDugmesi(tetikCiz); if (pe) tetikKutu.appendChild(pe); }
      else {
        if (!tetik.exe) { tetik.exe = pl[0].exe; tetik.ad = pl[0].ad; }
        tetikKutu.appendChild(Parca.alan({ etiket: T("a.makro.program"), secenekler: pl.map(function (p) { return [p.exe, p.ad]; }), deger: tetik.exe,
          degisince: function (v) { tetik.exe = v; tetik.ad = (pl.filter(function (p) { return p.exe === v; })[0] || {}).ad || v; } }));
      }
    }
    if (x.saat) {
      if (!tetik.saat) tetik.saat = "20:00";
      if (!tetik.gunler) tetik.gunler = [];
      tetikKutu.appendChild(Parca.alan({ etiket: T("a.kutuphane.saat"), tur: "time", deger: tetik.saat, degisince: function (v) { tetik.saat = v; } }));
      tetikKutu.appendChild(el("div", { sinif: "satir tus-secimleri", role: "group", "aria-label": T("a.otomasyon.gunler") }, OTO_GUNLER.map(function (g) {
        return Parca.onayKutusu({ yazi: g[1], isaretli: tetik.gunler.indexOf(g[0]) >= 0, degisince: function (v) {
          tetik.gunler = tetik.gunler.filter(function (d) { return d !== g[0]; }); if (v) tetik.gunler.push(g[0]);
        } });
      })));
    }
    tetikKutu.appendChild(Parca.alan({ etiket: T("a.otomasyon.tekrarEnErken"), secenekler: OTO_BEKLEMELER.map(function (s) { return [s, otoSureYazi(s) + " sonra"]; }), deger: tetik.bekleme || 60,
      degisince: function (v) { tetik.bekleme = +v; } }));
  }
  if (yerel) tetikCiz();

  function kapatVeCiz(mesaj) { panelKapat(); otomasyonAyarCiz(); deckCiz(); if (mesaj) kaydedildi(mesaj); }
  panelAc(yeni ? T("a.otomasyon.yeniOtomasyon") : T("a.otomasyon.otomasyonuDuzenle"), [
    adAlan,
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.otomasyon.adimlarYukaridanAsagiyaSirayla") }), adimKutu]),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.otomasyon.yeniAdim") }),
      el("div", { sinif: "satir oto-yeni" }, [turAlan, hedefKutu, ekleDugme])]),
    yerel ? el("div", { sinif: "alan" }, [el("span", { metin: T("a.otomasyon.tetikleyici") }), tetikKutu]) : null,
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        o.ad = ad.value.trim().slice(0, 24);
        if (!o.ad) return adAlan.uyar(T("a.otomasyon.otomasyonaBirAdVer"));
        if (!o.adimlar.length) return toast(T("a.otomasyon.enAzBirAdim"));
        if (yerel && tetik.acik && OTO_TETIKLER[tetik.tur].program && !tetik.exe) return toast(T("a.otomasyon.tetikleyiciIcinProgramSec"));
        if (yerel && tetik.acik && OTO_TETIKLER[tetik.tur].saat && !/^([01]\d|2[0-3]):[0-5]\d$/.test(tetik.saat || "")) return toast(T("a.otomasyon.saatiSsDdOlarak"));
        var program = yerel && (programdi || otoProgramAdimliMi(o.adimlar)); // bilgisayara özel olan özel kalır
        var vKayit = program ? { id: o.id, ad: o.ad, tur: "program", adimlar: o.adimlar.map(function (a) { return { tur: a.tur }; }) } : { id: o.id, ad: o.ad, adimlar: o.adimlar };
        var yeniTetik = yerel ? (tetik.acik ? tetik : null) : (tanim && tanim.tetik) || null;
        var yeniTanim = program || yeniTetik ? { id: o.id, adimlar: program ? o.adimlar : null, tetik: yeniTetik } : null;
        var bitir = function () {
          if (!V.otomasyonlar) V.otomasyonlar = [];
          var i = V.otomasyonlar.map(function (x) { return x.id; }).indexOf(o.id);
          if (i >= 0) V.otomasyonlar[i] = vKayit; else V.otomasyonlar.push(vKayit);
          // Bu otomasyonun düğmelerinin yazısı eski adıyla aynıysa yeni adı alır
          V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (d) { if ((d.gorev || {}).tur === "otomasyon" && d.gorev.hedef === o.id && d.yazi === asil.ad) d.yazi = o.ad; }); });
          kaydet();
          kapatVeCiz(yeni ? T("a.otomasyon.otomasyonEklendiPaneleKoymak") : T("a.otomasyon.otomasyonKaydedildi"));
        };
        if (!yeniTanim && !tanim) return bitir();
        var liste = OTO_TANIM.liste.filter(function (x) { return x.id !== o.id; });
        if (yeniTanim) liste.push(yeniTanim);
        otoTanimKaydet(liste, bitir);
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
        onayIste(T("a.otomasyon.otomasyonuSil"), T("a.otomasyon.silMetin", { ad: asil.ad }), T("a.ayarPanelleri.sil"), function () {
          var sil = function () {
            V.otomasyonlar = (V.otomasyonlar || []).filter(function (x) { return x.id !== asil.id; });
            kaydet(); kapatVeCiz("");
          };
          if (!tanim) return sil();
          otoTanimKaydet(OTO_TANIM.liste.filter(function (x) { return x.id !== asil.id; }), sil);
        });
      } })])
  ]);
}
