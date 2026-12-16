// yongastream · programlar-bolumu.js · İşlevler → Programlar (KD S6a; sadece bilgisayar): bir programla ilgili her şey tek yerde
"use strict";
// Her program bir açılır başlık (programın kendi simgesi ve adı); altında aynı kalıpta üç satır: Kısayollar (kisayollar.js
// "Kısayolları çek"), Akıllı tekerlek (topuz.js profil: Düzenle / Sil, yoksa Kur), Başlat listesinde (programlar.js, anahtar).
// Sadece yer değişti (eskiden Düzenleyici → Makrolar'da üç kart): veri, sunucu mesajları ve kapılar aynı, işler aynı çağrılarla.
// Program listesi üç kaynağın birleşimi: kısayolu çekilmiş programlar (makro-listesi.js makroObekleri), akıllı tekerlek profili olan
// programlar (TOPUZ_TANIM.profiller), Başlat listesindeki programlar (BASLAT_TANIM). Aynı program tek başlıkta: exe adıyla; exe'si
// olmayan öbek (sadece kategori) adla eşleşir (kutuphane.js programAdEsit, Kütüphane'nin kuralı). Programa bağlı olmayanlar kendi
// öbeğinde: Genel akıllı tekerlek profili ve Başlat listesinin tamamı (sıra, klasör, dosya, ekran ve yerleşim ayarı).
var PB_ACIK = {};    // açık başlıklar (bu oturumda): yeniden çizimde kapanmasın
var PB_EKLENEN = {}; // "Program ekle" ile seçilip henüz hiçbir kaynakta olmayan programlar (bu oturumda): exe → ad
var pbBaslatKap = null, pbSimgeZ = null;
function pbExe(x) { return String(x || "").toLowerCase(); }
function pbSimgeGeldi() { clearTimeout(pbSimgeZ); pbSimgeZ = setTimeout(programlarBolumuCiz, 150); }

function programlarListesi() {
  var l = [], exeye = {};
  function bul(exe, ad) {
    exe = pbExe(exe);
    var p = exe ? exeye[exe] : null;
    if (!p && ad) p = l.filter(function (x) { return (!x.exe || !exe) && programAdEsit(x.ad, ad); })[0] || null;
    if (!p) { p = { exe: "", ad: ad || makroExeAdi(exe), kisayol: 0, kisayolVar: false, profil: null, baslat: null }; l.push(p); }
    if (exe) { if (!p.exe) p.exe = exe; exeye[exe] = p; }
    return p;
  }
  BASLAT_TANIM.forEach(function (b) { if (b.tur === "program") { var p = bul(b.exe, b.ad); if (!p.baslat) p.baslat = b; } });
  ((TOPUZ_TANIM && TOPUZ_TANIM.profiller) || []).forEach(function (t) {
    if (t.id === "genel") return;
    var ex = t.programlar || [], p = bul(ex[0], Dil.hazir(t.ad));
    ex.slice(1).forEach(function (e) { exeye[pbExe(e)] = exeye[pbExe(e)] || p; });
    if (!p.profil) p.profil = t;
  });
  makroObekleri().forEach(function (o) {
    if (o.id === "elle") return;
    var p = bul(o.exe, o.ad); p.kisayol += o.makrolar.length; p.kisayolVar = true;
  });
  Object.keys(PB_EKLENEN).forEach(function (e) { if (!exeye[e]) bul(e, PB_EKLENEN[e]); });
  l.forEach(function (p) { p.anahtar = p.exe || "ad:" + p.ad.toLocaleLowerCase(Dil.aktif()); });
  return l.sort(function (a, b) { return a.ad.localeCompare(b.ad, Dil.aktif()); });
}

// ---- Satırlar (üçü aynı kalıp: simge, ad, alt bilgi, sağda iş) ----
function pbTekerlekSayisi(t) { return T("a.programlarBolumu.tekerlekSayisi", { sayi: Object.keys(t.topuzlar || {}).length }); }
function pbTekerlekSatiri(t, kur) {
  var sag = t ? [Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", tikla: function () { topuzAtamaAc("1", t.id); } }),
    t.id === "genel" ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "duz", tikla: function () { topuzProfilSil(t); } })]
    : [Parca.dugme({ yazi: T("h.genel.kur"), simge: "topuz", tikla: kur })];
  return Parca.satir({ simge: "topuz", ad: T("a.programlarBolumu.akilliTekerlek"), alt: t ? pbTekerlekSayisi(t) : T("a.programlarBolumu.tekerlekYok"), sag: sag });
}
function pbProgramIcerik(p) {
  return [
    Parca.satir({ simge: "klavye", ad: T("a.programlarBolumu.kisayollar"), alt: p.kisayol ? T("a.programlarBolumu.kisayolSayisi", { sayi: p.kisayol }) : T("a.programlarBolumu.kisayolYok"),
      sag: Parca.dugme({ yazi: T("a.kisayollar.kisayollariCek2"), simge: "yukle", tikla: function () { kisayolProgramSec(T("a.kisayollar.kisayollariCek"), kisayolSecimPenceresi, p.exe); } }) }),
    pbTekerlekSatiri(p.profil, function () { kisayolProgramSec(T("a.topuz.topuzProfiliProgram"), topuzProgramdanOnizle, p.exe); }),
    Parca.satir({ simge: "oynat", ad: T("a.programlarBolumu.baslatListesinde"),
      sag: Parca.anahtar({ etiket: T("a.programlarBolumu.baslatListesinde"), acik: !!p.baslat, devreDisi: !p.exe, degisince: function (acik, g) { pbBaslatDegistir(p, acik, g); } }) })];
}
function pbAcilir(anahtar, o) {
  o.acik = !!PB_ACIK[anahtar];
  o.degisince = function (a) { PB_ACIK[anahtar] = a; if (o.acilinca && a) o.acilinca(); };
  var a = Parca.acilir(o); a.dataset.program = anahtar;
  return a;
}

// ---- Başlat listesinde: anahtar. Açınca program kurulu programlar listesinden açılış yoluyla eklenir (Başlat listesinin "Kurulu
// program" yolu: sunucu "ac" doğrulaması aynı); kapatınca listeden çıkar. Program sayfadan kaybolmaz (bu oturumda başlığı kalır).
function pbBaslatDegistir(p, acik, g) {
  if (!acik) {
    if (!p.kisayolVar && !p.profil) PB_EKLENEN[p.exe] = p.ad;
    return baslatKaydet(BASLAT_TANIM.filter(function (b) { return !(b.tur === "program" && pbExe(b.exe) === p.exe); }));
  }
  pbBaslataEkle(p.exe, p.ad, function () { if (g) g.checked = false; });
}
function pbBaslataEkle(exe, ad, olmadi) {
  if (BASLAT_TANIM.length >= BASLAT_EN_COK) { toast(T("a.programlarBolumu.baslatDolu", { sayi: BASLAT_EN_COK })); return olmadi(); }
  progIste({ tip: "programListesi", tur: "kurulu" }, "programListesi", function (m) {
    var k = (m.liste || []).filter(function (x) { return pbExe(x.exe) === exe && x.acYol; })[0];
    if (!k) { toast(T("a.programlarBolumu.baslataEklenemedi")); return olmadi(); }
    baslatEkle("program", ad, k.acYol);
  });
}
// "Program ekle": kurulu programlar penceresi (kisayollar.js; tarama dondurmaz, liste hatırlanır). Seçilen programın başlığı açılır;
// Başlat listesinde yoksa oraya da eklenir (tek program listesi, programlar.js programListeyeEkle ile aynı kural).
function pbProgramEkle() {
  kisayolProgramSec(T("a.programlarBolumu.programEkle"), function (s, l) {
    var exe = pbExe(l.exe || s.exe); if (!exe) return;
    PB_EKLENEN[exe] = String(l.kisaAd || s.ad || makroExeAdi(exe)).slice(0, 40); PB_ACIK[exe] = true;
    programlarBolumuCiz();
    if (!BASLAT_TANIM.some(function (b) { return b.tur === "program" && pbExe(b.exe) === exe; })) pbBaslataEkle(exe, PB_EKLENEN[exe], function () {});
  });
}

function programlarBolumuCiz() {
  var k = $("dzProgramlar");
  if (!k || !dzBolumAcik("programlar")) return baslatListesiCiz(); // açık Başlat ayar penceresi sayfa kapalıyken de yenilensin
  k.textContent = "";
  if (!progYerel()) return;
  k.appendChild(el("div", { sinif: "satir" }, [Parca.dugme({ yazi: T("a.programlarBolumu.programEkle"), simge: "program", ekleme: true, tur: "ana", sinif: "pb-ekle", tikla: pbProgramEkle })]));
  var l = programlarListesi();
  if (!l.length) k.appendChild(Parca.bos({ simge: "program", baslik: T("a.programlarBolumu.henuzProgramYok") }));
  l.forEach(function (p) {
    var resim = (p.baslat && BASLAT_SIMGELER[p.baslat.id]) || (p.exe ? exeSimgesi(p.exe, pbSimgeGeldi) : "");
    var alt = [p.kisayol ? T("a.programlarBolumu.kisayolSayisi", { sayi: p.kisayol }) : T("a.programlarBolumu.kisayolYok"),
      p.profil ? T("a.programlarBolumu.tekerlekVar") : T("a.programlarBolumu.tekerlekYokKisa")].join(" · ");
    k.appendChild(pbAcilir(p.anahtar, { resim: resim, simge: resim ? "" : "program", ad: p.ad, alt: alt, icerik: function () { return pbProgramIcerik(p); } }));
  });
  // Programa bağlı olmayanlar: Genel akıllı tekerlek (tanınmayan programlarda) ve Başlat listesinin tamamı
  var genel = ((TOPUZ_TANIM && TOPUZ_TANIM.profiller) || []).filter(function (t) { return t.id === "genel"; })[0];
  if (genel) k.appendChild(pbAcilir("$tekerlek", { simge: "topuz", ad: Dil.hazir(genel.ad), alt: T("a.topuz.taninmayanProgramlar") + " · " + pbTekerlekSayisi(genel), // dil-tr (iç kimlik, ekrana yazılmaz)
    icerik: function () { return [pbTekerlekSatiri(genel)]; } }));
  if (!pbBaslatKap) pbBaslatKap = el("div", { id: "dzBaslat" });
  k.appendChild(pbAcilir("$baslat", { simge: "oynat", ad: T("h.dzMakrolar.baslatListesi"), alt: T("a.programlarBolumu.ogeSayisi", { sayi: BASLAT_TANIM.length }),
    icerik: function () { return [pbBaslatKap]; }, acilinca: baslatListesiCiz }));
  baslatListesiCiz();
}
