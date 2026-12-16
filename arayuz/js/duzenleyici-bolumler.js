// yongastream · duzenleyici-bolumler.js · Düzenleyici bölümleri (sol bant) ve araç çubuğu düğmeleri: sayfayı/cihazı boşalt, OBS'te olmayanları kaldır, cihaza gönder. Açılışta son bölümü gösterir.
"use strict";
// ---- Düzenleyici bölümleri (bilgisayar). Menüde kendi düğmeleri yok: sol menünün başlıklarının altından açılır (aşağıda) ----
// Yeni bölüm: buraya bir satır + index.html'de .dz-bolum[data-dz-bolum~="<id>"] (bir sayfa birkaç bölümü gösterebilir: Göstergeler) + gerekiyorsa dzBolumIcerikCiz'e çizim + MENU_BASLIKLARI'nda yeri.
// Son açık bölüm bu bilgisayarda hatırlanır.
var DZ_BOLUMLERI = [
  { id: "paneller", ad: T("a.duzenleyici.paneller"), simge: "tablet" },
  { id: "kutuphane", ad: T("a.duzenleyici.kutuphane"), simge: "kartlar" },
  { id: "makrolar", ad: T("h.dzMakrolar.makrolar"), simge: "birlestir" },
  { id: "programlar", ad: T("h.dzMakrolar.programlar"), simge: "program" }, // KD S6a: kısayollar, akıllı tekerlek, Başlat listesi (programlar-bolumu.js)
  { id: "sesler", ad: T("a.kutuphane.sesEfektleri"), simge: "nota" }, // KD S6b: ses çalan makrolar (makro-listesi.js sesEfektleriCiz)
  { id: "sayaclar", ad: T("sunucu.bolum.sayaclar"), simge: "kronometre" },
  { id: "listeler", ad: T("sunucu.bolum.listeler"), kisa: T("a.duzenleyici.menuListeler"), simge: "liste" },
  { id: "yayinEkranlari", ad: T("a.duzenleyici.bantVeCubuklar"), kisa: T("a.duzenleyici.menuBantlar"), simge: "bant" },
  { id: "modlar", ad: T("a.duzenleyici.modlar"), simge: "gecis" },
  { id: "otomasyonlar", ad: T("h.rehber.otomasyonlar"), kisa: T("a.duzenleyici.menuOtomasyon"), simge: "degnek" },
  { id: "cihazlar", ad: T("h.cihaz.cihazlar"), simge: "telefon" }
];
var DZ_BOLUM_ANAHTAR = "yongastream_dz_bolum";
// Sahne şablonları artık OBS'in içinde (KD S5; karar 14.12: OBS → Sahne ekle → Şablondan). İç kimlik "sahneler" silinmez: eski kayıtla
// açılış OBS'e düşer (aşağıda), dzBolumAc("sahneler") OBS'i ve şablon penceresini açar.
(function () { try {
  if (localStorage.getItem(DZ_BOLUM_ANAHTAR) !== "sahneler") return;
  localStorage.setItem(DZ_BOLUM_ANAHTAR, "paneller");
  var k = JSON.parse(localStorage.getItem("yongastream_bolum") || "null"); if (k && k.b === "duzen") localStorage.setItem("yongastream_bolum", JSON.stringify({ b: "obs" }));
} catch (e) {} })();
function dzBolumGecerli(id) { return DZ_BOLUMLERI.some(function (x) { return x.id === id; }); }
// Göstergeler (KD S3; karar 14.12): bant ve çubuklar, sayaçlar, yayın listeleri tek sayfada üç açılır öbek. İç kimlikler (bölüm, veri, sunucu)
// aynı kalır; bu üçünden biri açıkken sayfa üçünü birlikte gösterir. Öbekler Düzenleyici'nin bütün kartları gibi açılır kart
// (ortak.js ayarKartlariHazirla: Parca.katla, açık/kapalı hâli bu bilgisayarda hatırlanır).
var DZ_GOSTERGELER = ["yayinEkranlari", "sayaclar", "listeler"];
function dzGostergeMi(id) { return DZ_GOSTERGELER.indexOf(id) >= 0; }
function dzAyniSayfa(a, b) { return a === b || (dzGostergeMi(a) && dzGostergeMi(b)); }
// Bölümün içi şu an ekranda mı (Göstergeler'de üç bölüm birlikte görünür)
function dzBolumAcik(id) { return aktifBolum === "duzen" && dzAyniSayfa(dzBolum, id); }
var dzBolum = (function () { var b = ""; try { b = localStorage.getItem(DZ_BOLUM_ANAHTAR) || ""; } catch (e) {} return dzBolumGecerli(b) ? b : "paneller"; })();

// ---- Sol menü (bilgisayar; karar 14.12): Yayın · İşlevler · Kütüphane · Paneller · Ayarlar (zil en altta, bildirimler.js) ----
// Alt maddeler başlığın hemen altında, bandın içinde açılır (Parca.menuGruplari; karar 15.12). İç kimlikler değişmez: alt madde ya bir bölüm (bolum: bolumAc adı), ya Düzenleyici bölümü (dz: DZ_BOLUMLERI id), ya Ayarlar sekmesi (ayar: ayarGrup).
// Telefonda bunlar yok, bugünkü bölüm düğmeleri (.tel-menu) var.
// Yayın'ın alt maddeleri sonraki parçalarda birleşir (Platformlar, Sohbet komutları; Göstergeler birleşti: KD S3); İşlevler'e Programlar (KD S6a) ve Ses efektleri (KD S6b) geldi.
var AYAR_SIMGE = { genel: "ayar", tanim: "birlestir", cihaz: "telefon", platform: "site", baglanti: "program", rehber: "rehber", hata: "bocek" };
function menuDz(id) { var b = DZ_BOLUMLERI.filter(function (x) { return x.id === id; })[0]; return { ad: b.ad, kisa: b.kisa, simge: b.simge, dz: id }; }
function sohbetMenude() { var d = document.querySelector('nav.menu button[data-bolum="sohbet"]'); return !!d && !d.classList.contains("gizli"); }
var MENU_BASLIKLARI = [
  { id: "yayin", ad: T("a.menu.yayin"), simge: "canli", alt: function (hepsi) { return [
    { ad: "OBS", simge: "katman", bolum: "obs" }, { ad: T("h.genel.mikser"), simge: "mikser", bolum: "mikser" },
    hepsi || sohbetMenude() ? { ad: T("h.genel.sohbet"), simge: "sohbet", bolum: "sohbet" } : null, // bir platform hesabı bağlıyken
    { ad: T("h.genel.ekranlar"), simge: "ekran", bolum: "ekran" },
    { ad: T("a.menu.gostergeler"), simge: "seviye", dz: "yayinEkranlari", gosterge: true },
    // KD S4: Ayarlar bölümünün grupları (yeni bölüm değil; ortak.js YAYIN_AYAR_GRUPLARI): hesaplar + uyarılar + çoklu yayın; foto/klip komutları
    { ad: T("h.genel.platformlar"), simge: "site", ayar: "platform" }, { ad: T("h.genel.fotoKlip"), simge: "fotograf", ayar: "komut" }].filter(Boolean); } },
  { id: "islevler", ad: T("a.menu.islevler"), simge: "birlestir", alt: function () { return [menuDz("makrolar"), menuDz("programlar"), menuDz("sesler"), menuDz("otomasyonlar")]; } },
  // Kütüphane'nin kartları (yeni bölüm değil): her biri kendi sayfası gibi açılır, ekranda sadece o kart (karar 15.12; kutKartSec)
  { id: "kutuphane", ad: T("a.duzenleyici.kutuphane"), simge: "kartlar", alt: function () { return [
    { ad: T("h.dzKutuphane.kendiDugmelerim"), simge: "yildiz", dz: "kutuphane", kart: "ayarKutuphane" },
    { ad: T("h.dzKutuphane.kategoriler"), simge: "klasor", dz: "kutuphane", kart: "ayarKategoriler" },
    { ad: T("h.dzKutuphane.dugmeSablonlari"), simge: "kopyala", dz: "kutuphane", kart: "ayarSablon" },
    { ad: T("h.dzKutuphane.hazirDugmeler"), simge: "katman", dz: "kutuphane", kart: "ayarHazir" }]; } },
  { id: "paneller", ad: T("a.duzenleyici.paneller"), simge: "tablet", alt: function () { return [menuDz("paneller"), menuDz("modlar"), menuDz("cihazlar")]; } },
  { id: "ayarlar", ad: T("h.genel.ayarlar"), kisa: T("a.menu.ayarlarKisa"), simge: "ayar", alt: function (hepsi) {
    var l = ayarSekmeleri(); if (hepsi && !l.some(function (x) { return x[0] === "hata"; })) l = l.concat([["hata", T("a.ortak.hataAyiklama")]]);
    return l.map(function (x) { return { ad: x[1], simge: AYAR_SIMGE[x[0]] || "ayar", ayar: x[0] }; });
  } }
];
// kartsiz: aynı sayfanın kartları (Kütüphane) ayrılmaz (menuKonum sayfayı bulurken)
function menuAltEsit(a, b, kartsiz) { return !!a && !!b && a.bolum === b.bolum && (a.dz === b.dz || dzAyniSayfa(a.dz, b.dz)) && a.ayar === b.ayar && (kartsiz || (a.kart || null) === (b.kart || null)); }
// Kütüphane'de ekrandaki kart (içerik kabının id'si): son bakılan bu bilgisayarda hatırlanır, yoksa Kendi düğmelerim
var KUT_KARTLARI = ["ayarKutuphane", "ayarKategoriler", "ayarSablon", "ayarHazir"], KUT_KART_ANAHTAR = "yongastream_kut_kart";
var menuKart = (function () { var k = ""; try { k = localStorage.getItem(KUT_KART_ANAHTAR) || ""; } catch (e) {} return KUT_KARTLARI.indexOf(k) >= 0 ? k : KUT_KARTLARI[0]; })();
function kutKartSec(id) {
  menuKart = KUT_KARTLARI.indexOf(id) >= 0 ? id : KUT_KARTLARI[0];
  try { localStorage.setItem(KUT_KART_ANAHTAR, menuKart); } catch (e) {}
}
// Açık sayfanın sol menüdeki yeri: { baslik, alt }. Panel/Makro'da (gizli) null.
function menuKonum() {
  var su = aktifBolum === "duzen" ? { dz: dzBolum } : aktifBolum === "hata" ? { ayar: "hata" } : aktifBolum === "ayar" ? { ayar: ayarGrup } : { bolum: aktifBolum };
  for (var i = 0; i < MENU_BASLIKLARI.length; i++) {
    var m = MENU_BASLIKLARI[i];
    var l = m.alt(true).filter(function (x) { return menuAltEsit(x, su, true); });
    var a = l.filter(function (x) { return x.kart && x.kart === menuKart; })[0] || l[0];
    if (a) return { baslik: m, alt: a };
  }
  return null;
}
function menuAltAc(a) {
  if (a.dz) { dzBolumAc(a.gosterge && dzGostergeMi(dzBolum) ? dzBolum : a.dz, a.gosterge, a.kart); if (aktifBolum !== "duzen") bolumAc("duzen"); }
  else if (a.ayar === "hata") bolumAc("hata");
  else if (a.ayar) { ayarGrup = a.ayar; bolumAc("ayar"); }
  else bolumAc(a.bolum);
}
function menuKimlik(a) { return a.kart || a.dz || a.ayar || a.bolum; }
var menuGruplari = Parca.menuGruplari({ gruplar: MENU_BASLIKLARI.map(function (m) {
  return { id: m.id, ad: m.ad, kisa: m.kisa, simge: m.simge, ver: function () { // kisa: bantta yazan kısa ad; tam ad etikette
    return m.alt().map(function (a) { return { kimlik: menuKimlik(a), ad: a.ad, kisa: a.kisa, simge: a.simge, tikla: function () { menuAltAc(a); } }; });
  } };
}) });
document.querySelector("nav.menu button.tel-menu").before(menuGruplari); // dil-tr (seçici)
Parca.kaydirSolma(menuGruplari);
// Açık sayfanın yeri menüye (ortak.js menuSecimiGuncelle çağırır)
function menuGruplariGuncelle() { var k = menuKonum(); menuGruplari.guncelle(k && { grup: k.baslik.id, alt: menuKimlik(k.alt) }); }
function dzBolumGoster() {
  document.querySelectorAll("#bolum-duzen .dz-bolum").forEach(function (b) { b.classList.toggle("gizli", b.dataset.dzBolum.split(" ").indexOf(dzBolum) < 0); });
  KUT_KARTLARI.forEach(function (id) { $(id).closest(".kart").classList.toggle("gizli", id !== menuKart); });
}
function dzGostergeKart(id) { return document.querySelector('#bolum-duzen .kart[data-gosterge="' + id + '"]'); }
// Eski kayıt ya da doğrudan açılan bölüm (dzBolumAc("sayaclar")): öbek(ler)i açılır (okuna basılmış gibi: açık hâli de kaydedilir).
// Bant ve çubuklar bölümünün iki öbeği var (Bilgi bantları, İlerleme çubukları)
function dzGostergeAc(id) {
  document.querySelectorAll('#bolum-duzen .kart[data-gosterge="' + id + '"]').forEach(function (k) {
    var ok = k.classList.contains("katli") && k.querySelector(":scope > h2 > .p-katla"); if (ok) ok.click();
  });
}
// sadeceSayfa: menüden "Göstergeler" (öbeklerin hâline dokunulmaz). kart: Kütüphane'nin kartı (KUT_KARTLARI; verilmezse Kendi düğmelerim)
function dzBolumAc(id, sadeceSayfa, kart) {
  if (id === "sahneler") { bolumAc("obs"); if (typeof sahneSablonPenceresi === "function") sahneSablonPenceresi(); return; } // KD S5
  if (!dzBolumGecerli(id)) id = "paneller";
  var degisti = !dzAyniSayfa(id, dzBolum) || (id === "kutuphane" && kart !== menuKart);
  if (id === "kutuphane") kutKartSec(kart);
  dzBolum = id; try { localStorage.setItem(DZ_BOLUM_ANAHTAR, id); } catch (e) {}
  dzBolumGoster(); dzMenuKapat(); menuSecimiGuncelle();
  var obek = dzGostergeMi(id) && !sadeceSayfa;
  if (obek) dzGostergeAc(id);
  if (aktifBolum !== "duzen") return;
  baslikYaz();
  if (obek && id !== DZ_GOSTERGELER[0]) dzGostergeKart(id).scrollIntoView({ block: "start" });
  else if (degisti) $("bolum-duzen").scrollTop = 0;
  if (id === "paneller") dzCiz(); // gizliyken çizilen çerçeve gerçek genişliğine göre yeniden çizilsin
  dzBolumIcerikCiz();
}
// Ayarlar'dan taşınan bölümlerin içi (çizen işlevler kendi dosyalarında, davranışları aynı); sadece açık bölüm çizilir
function dzBolumIcerikCiz() {
  if (dzBolum === "kutuphane") { kutuphaneAyarCiz(); ayarlarCiz(); }
  else if (dzBolum === "makrolar" || dzBolum === "sesler") makroListesiCiz();
  else if (dzBolum === "programlar") programlarBolumuCiz();
  else if (dzGostergeMi(dzBolum)) { yayinEkranBolumuCiz(); sayimListesiCiz(); listeBolumuCiz(); }
  else if (dzBolum === "modlar") { if (typeof programKartCiz === "function") programKartCiz(); }
  else if (dzBolum === "otomasyonlar") otomasyonAyarCiz();
  else if (dzBolum === "cihazlar") { cihazlarCiz(); ayarlarCiz(); dzCihazOnizlemeCiz(dzCihaz()); }
}
dzBolumGoster(); if (dzGostergeMi(dzBolum)) dzGostergeAc(dzBolum);
$("dzSayfaBosalt").onclick = function () {
  var p = dzSayfa();
  onayIste(T("a.duzenleyici.sayfayiBosalt"), T("a.duzenleyici.sayfaBosaltMetin", { ad: p.ad }), T("a.duzenleyici.bosalt"), function () {
    dz.duzen.sayfalar[p.id] = {}; dz.duzen.elle = true; dz.secili = null; kaydet(); dzCiz(); toast(T("a.duzenleyici.sayfaBosaltildiSoldakiListeden"));
  });
};
$("dzCihazBosalt").onclick = function () {
  var c = dzCihaz();
  onayIste(T("a.duzenleyici.cihazinDuzeniniBosalt"), T("a.duzenleyici.cihazBosaltMetin", { ad: c.ad, durum: dz.durum === "yatay" ? T("a.duzenleyici.yatay") : dz.durum === "dikey" ? T("a.duzenleyici.dikey") : dz.durum }), T("a.duzenleyici.bosalt"), function () {
    V.sayfalar.forEach(function (p) { dz.duzen.sayfalar[p.id] = {}; }); dz.duzen.elle = true; dz.secili = null; kaydet(); dzCiz(); toast(T("a.duzenleyici.butunSayfalarBosaltildi"));
  });
};
// Cihazlar artık sağ sütunda alt alta liste; yatay şerit ve okları kalktı (eski çağrılar bozulmasın diye boş duruyor)
function seritOklari() {}
$("dzObsYok").onclick = obsteYoklariKaldir;
$("dzGonder").onclick = function () {
  if (OBS && OBS.yayin) return onayIste(T("a.duzenleyici.yayindasin"), T("a.duzenleyici.dugmelerTelefondaHemenDegisecek"), T("a.duzenleyici.gonder"), dzGonderGercek);
  dzGonderGercek();
};
function dzGonderGercek() {
  // Tek Kaydet bu cihazın bütün duruşlarını gönderir (Z7 not 43): ana duruş, bu duruş ve elle düzeltilmiş duruşlar taslaktan canlıya;
  // türeyen duruşlar kaydedilen ana duruştan yeniden türer; elle düzeltilmişlerin yeri korunur, sütun ve boşluğu ana duruşa uyar.
  var c = dzCihaz(), anaD = anaDurus(c), anaK = duzenAnahtar(c, anaD), yeniler = {};
  var kendiMi = function (d) { var k = duzenAnahtar(c, d); return d !== anaD && durusKendiMi(V.taslaklar[k] || duzenAl(c, d)); };
  cihazDurumlari(c).forEach(function (dd) {
    var k = duzenAnahtar(c, dd[0]);
    if (!V.taslaklar[k] || (dd[0] !== anaD && !kendiMi(dd[0]))) return; // türeyen duruş aşağıda ana duruştan yeniden türer
    var eski = V.duzenler[k] || { sayfalar: {} };
    V.taslaklar[k].elle = true;
    // Bu duruşa YENİ eklenen düğmeleri bul (kaydetmeden önce burada yoktular)
    Object.keys(V.taslaklar[k].sayfalar || {}).forEach(function (pid) {
      var once = (eski.sayfalar || {})[pid] || {};
      Object.keys(V.taslaklar[k].sayfalar[pid]).forEach(function (id) { if (!once[id]) { yeniler[pid] = yeniler[pid] || []; if (yeniler[pid].indexOf(id) < 0) yeniler[pid].push(id); } });
    });
    V.duzenler[k] = JSON.parse(JSON.stringify(V.taslaklar[k]));
  });
  // Kaydedilen düğmeler artık taslak değil (diğer cihazların kendiliğinden düzenine de girebilir)
  Object.keys(yeniler).forEach(function (pid) {
    var p = V.sayfalar.filter(function (x) { return x.id === pid; })[0]; if (!p) return;
    p.dugmeler.forEach(function (d) { if (yeniler[pid].indexOf(d.id) >= 0) delete d.taslakta; });
  });
  // Yeni düğmeler ana duruşta ve elle düzeltilmiş duruşlarda yoksa oraya da sona eklenir; böylece telefonu çevirince
  // "eklediğim düğme yok" durumu olmaz. Kaldırılanlar öbür duruştan kaldırılmaz.
  var digerEklenen = 0;
  cihazDurumlari(c).forEach(function (dd) {
    if (dd[0] !== anaD && !kendiMi(dd[0])) return;
    var k2 = duzenAnahtar(c, dd[0]), canli2 = duzenAl(c, dd[0]);
    Object.keys(yeniler).forEach(function (pid) {
      var p = V.sayfalar.filter(function (x) { return x.id === pid; })[0]; if (!p) return;
      var yer = sayfaYerleri(canli2, p);
      var tas = V.taslaklar[k2] && V.taslaklar[k2].sayfalar && V.taslaklar[k2].sayfalar[pid];
      yeniler[pid].forEach(function (id) {
        if (yer[id]) return;
        var d = p.dugmeler.filter(function (x) { return x.id === id; })[0]; if (!d) return;
        var y = bosYerBul(yer, d.w || 1, d.h || 1, canli2.sutun); if (!y) return;
        yer[id] = y; if (dd[0] !== dz.durum) digerEklenen++;
        if (tas && !tas[id]) { var y2 = bosYerBul(tas, d.w || 1, d.h || 1, canli2.sutun); if (y2) tas[id] = y2; }
      });
    });
  });
  var ana = duzenAl(c, anaD);
  cihazDurumlari(c).forEach(function (dd) {
    if (dd[0] === anaD) return;
    var k2 = duzenAnahtar(c, dd[0]), canli2 = duzenAl(c, dd[0]), d2;
    if (kendiMi(dd[0])) { d2 = canli2; durusUydur(c, dd[0], d2, ana); d2.elle = true; }
    else d2 = duzenTuret(c, dd[0], ana, V.taslaklar[k2] || canli2);
    V.duzenler[k2] = d2; V.taslaklar[k2] = JSON.parse(JSON.stringify(d2));
  });
  if (V.taslaklar[anaK]) V.taslaklar[anaK] = JSON.parse(JSON.stringify(V.duzenler[anaK]));
  dz.secili = null; // kaydetmek seçimi bırakır (Z7 not 30)
  kaydet(); deckCiz(); dzCiz();
  var diger = dz.durum === "yatay" ? "dikey" : "yatay";
  kayitEkle("bilgi", "Yeni düzen kaydedildi: " + c.ad + " · " + dz.durum + (digerEklenen ? " (+" + digerEklenen + " düğme " + diger + " düzene de eklendi)" : ""));
  kaydedildi(T("a.duzenleyici.kaydedildiGuncellendi", { ad: c.ad }) + (digerEklenen ? " " + T("a.duzenleyici.digerDuzeneEklendi", { sayi: digerEklenen, durum: diger === "yatay" ? T("a.duzenleyici.yatay") : T("a.duzenleyici.dikey") }) : ""));
}
$("dzGeriAl").onclick = function () {
  var c = dzCihaz(), bunlar = cihazDurumlari(c).map(function (dd) { return duzenAnahtar(c, dd[0]); });
  onayIste(T("h.dzPaneller.taslagiGeriAl"), T("a.duzenleyici.taslaktakiDegisikliklerSilinipCi"), T("h.ekran.geriAl"), function () {
    // Kaydet bütün duruşları birlikte gönderdiği için Geri al da bu cihazın bütün duruşlarının taslağını geri alır (Z7 not 43)
    bunlar.forEach(function (kk) { if (V.duzenler[kk]) V.taslaklar[kk] = JSON.parse(JSON.stringify(V.duzenler[kk])); else delete V.taslaklar[kk]; }); dz.secili = null;
    // Kütüphaneden eklenip hiç kaydedilmemiş düğmeler (d.taslakta) sayfada kalırsa sayfaYerleri onları taslağa yeniden yerleştirir,
    // geri alma işe yaramaz (Z-3). Başka bir taslakta yeri olmayanlar sayfadan da kalkar.
    V.sayfalar.forEach(function (p) {
      for (var i = p.dugmeler.length - 1; i >= 0; i--) {
        var d = p.dugmeler[i];
        if (d.taslakta && !Object.keys(V.taslaklar).some(function (kk) { return bunlar.indexOf(kk) < 0 && ((V.taslaklar[kk].sayfalar || {})[p.id] || {})[d.id]; })) p.dugmeler.splice(i, 1);
      }
    });
    kaydet(); deckCiz(); dzCiz();
  });
};
