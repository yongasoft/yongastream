// yongastream · pencereler-paneli.js · Pencereler paneli (iş kartı L)
"use strict";
// Sayfa türü "pencereler" (Düzenleyici → Paneller → "Pencereler paneli"; bir tane). Düğme almaz: üstte monitörler yan yana, her birinin
// altında o ekrandaki açık programlar (simge + ad), altta Başlat listesi (Parca.pencerelerPanel). Programlar düğmesinin geçiş penceresi
// (programlar.js) olduğu gibi kalır; bu panel aynı işlerin geniş hali.
//   Veri: sunucu/pencereler.js widget kaynağı "pencereler" (widgetlar.js yolu): panel açıkken PN_ISTEK_MS'de bir "widgetIste" gider;
//   sunucu listeyi sadece değişince ve bütün cihazlara aynı mesajla gönderir (WIDGET_VERI / WIDGET_SIMGE'ye düşer). Panel yerindeyse
//   yeniden kurulmaz, liste gelince yerinde güncellenir.
//   Dokun = öne getir · basılı tut = başka ekrana taşı + yerleşim (seçim penceresi: programlar.js secimPenceresi, YERLESIM_YAZI) ·
//   Başlat öğesine dokun = aç (açıksa öne gelir). Sunucuya sadece listedeki kimlik, ekranın sıra numarası ve sabit yerleşim adı gider.
// Güvenlik sunucuda (şifreli bağlantı, Kilitli cihaz yok, kimlik ve yerleşim doğrulama). Kilitli cihazda panel kullanılamaz görünür.
// Sayfa türü "baslat" (Başlat paneli, Z7 B2; Düzenleyici → Paneller → "Başlat paneli"; bir tane): aynı kaynak, aynı açma yolu ve aynı
// kural; sadece Başlat listesi, panel ızgarası olarak (simge + ad; dokun = aç). Yol telefona gitmez (sunucu ad + simge + kimlik verir).
var PN_KAYNAK = "pencereler", PN_ISTEK_MS = 5000, PN_CEVAP_MS = 6000, PN_TURLER = ["pencereler", "baslat"];
var pnAktif = null; // { kap, sayfa, tur, panel, z (istek), bekle (cevap süresi), kare }
var pnOnizleme = null, pnOnizlemeKare = 0; // Düzenleyici'deki işlevsiz önizleme

function pencerelerKilitli() { var g = typeof cihazGorevi === "function" ? cihazGorevi() : null; return kilitliRol() || !!(g && g.kilit); }
function pnGonder(m) {
  if (typeof baglanti.gonder !== "function" || !baglanti.gonder(m)) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return false; }
  return true;
}
function pnIste() { if (widgetAlabilir() && !document.hidden && typeof baglanti.gonder === "function") baglanti.gonder({ tip: "widgetIste", ids: [PN_KAYNAK] }); }
function pnEkranAdi(m) { return m.ad || T("a.ayarMenusu.ekran"); }

// Sunucudaki liste → parçanın beklediği biçim. Monitörü bilinmeyen program (ekran 0) ilk ekranda gösterilir.
function pencerelerVerisi() {
  var v = WIDGET_VERI[PN_KAYNAK];
  if (!v || !Array.isArray(v.monitorler) || !Array.isArray(v.programlar)) return null;
  var resim = function (x) { return (x.simge && WIDGET_SIMGE[x.simge]) || ""; };
  return {
    ekranlar: v.monitorler.map(function (m, i) {
      return { id: m.no, no: m.no, ad: pnEkranAdi(m), programlar: v.programlar.filter(function (p) { return p.ekran === m.no || (!p.ekran && i === 0); })
        .map(function (p) { return { id: p.id, ad: p.ad, resim: resim(p) }; }) };
    }),
    baslat: (v.baslat || []).map(function (b) { return { id: b.id, ad: b.ad, resim: resim(b), simge: BASLAT_SIMGE[b.tur] || "oynat" }; })
  };
}
function pnPanel(veri, islevsiz, tur) {
  if (tur === "baslat") return baslatPanel(veri, islevsiz);
  // Ekran çekmecelerinin açık/kapalı hâli bu cihazda hatırlanır (13.12 not 4)
  return Parca.pencerelerPanel(Object.assign({ islevsiz: !!islevsiz, baslatBaslik: T("a.programlar.baslat"), bosYazi: T("a.pencerelerPaneli.bos"),
    dokun: pnOneGetir, tut: pnTasiSec, baslatDokun: pnBaslatAc,
    kapali: function (e) { return !!kapaliBolumler()["pn:" + e.no]; }, katlaninca: function (e, acik) { bolumDurumKaydet("pn:" + e.no, acik); } }, veri));
}
// Başlat paneli: Başlat listesi panel ızgarası olarak; liste boşsa tek söz. .guncelle ile yerinde yeniden kurulur.
function baslatPanel(veri, islevsiz) {
  var kok = el("div");
  kok.guncelle = function (v) {
    var l = v && v.baslat;
    kok.textContent = "";
    if (!l) return kok.appendChild(Parca.yukleniyor(3)); // liste daha gelmedi: "boş" denmez (13.12 not 31)
    kok.appendChild(l.length ? Parca.panelIzgara({ ogeler: l, etiket: T("a.baslatPaneli.ad"), islevsiz: islevsiz, secince: pnBaslatAc })
      : Parca.bos({ simge: "oynat", baslik: T("a.baslatPaneli.bos") }));
  };
  kok.guncelle(veri);
  return kok;
}

// ---- Panel (telefon/tablet; bilgisayarda da aynı) ----
// izg: #izgara, sy: gösterilecek sayfa. Pencereler sayfasıysa çizer (ya da yerinde bırakır) ve true döner; değilse açık paneli kapatır.
function pencerelerSayfasiCiz(izg, sy) {
  var tur = sy && PN_TURLER.indexOf(sy.tur) >= 0 ? sy.tur : "", bu = !!tur, bs = tur === "baslat" ? "oynat" : "ekran";
  izg.classList.toggle("pencereler-izgara", bu);
  if (pnAktif && (!bu || pnAktif.sayfa !== sy.id || pnAktif.tur !== tur || !izg.contains(pnAktif.kap) || pencerelerKilitli())) pencerelerPaneliKapat();
  if (!bu) return false;
  if (pnAktif) return true; // yerinde: liste kendisi güncellenir
  izg.innerHTML = "";
  if (pencerelerKilitli()) { izg.appendChild(Parca.bos({ simge: bs, baslik: T(tur === "baslat" ? "a.baslatPaneli.kilitli" : "a.pencerelerPaneli.kilitli") })); return true; }
  if (!widgetAlabilir()) { izg.appendChild(Parca.bos({ simge: bs, baslik: T("sunucu.programlar.c.sifreli") })); return true; }
  var kap = el("div", { sinif: "pn-kap" });
  izg.appendChild(kap);
  pnAktif = { kap: kap, sayfa: sy.id, tur: tur, panel: null };
  pnAktif.z = setInterval(pnIste, PN_ISTEK_MS);
  pnIste();
  pnCiz();
  return true;
}
function pencerelerPaneliKapat() {
  var a = pnAktif; pnAktif = null;
  if (!a) return;
  clearInterval(a.z); clearTimeout(a.bekle); if (a.kare) cancelAnimationFrame(a.kare);
}
function pnCiz() {
  var a = pnAktif; if (!a) return;
  a.kare = null;
  var veri = pencerelerVerisi();
  if (!veri) {
    if (a.panel || a.kap.firstChild) return;
    a.kap.appendChild(Parca.yukleniyor(3));
    // Cevap gelmezse sonsuza kadar "yükleniyor"da kalmasın (liste gelince yerine panel kurulur)
    a.bekle = setTimeout(function () {
      if (pnAktif !== a || a.panel) return;
      a.kap.textContent = ""; a.kap.appendChild(Parca.durum({ konu: "sunucu", tur: "hata", baslik: T("a.listeler.bilgisayarCevapVermedi") }));
    }, PN_CEVAP_MS);
    return;
  }
  clearTimeout(a.bekle);
  if (a.panel) return a.panel.guncelle(veri);
  a.kap.textContent = "";
  a.panel = pnPanel(veri, false, a.tur);
  a.kap.appendChild(a.panel);
}
// Liste ya da simge gelince: karede bir kez (ilk açılışta simgeler arka arkaya gelir)
function pnGuncelle() {
  if (pnAktif && !pnAktif.kare) pnAktif.kare = requestAnimationFrame(pnCiz);
  // Önizleme de sonraki karede: bu dinleyici veri yazılmadan (widgetlar.js) önce çalışır, hemen okursa eskisini gösterir
  if (pnOnizleme && !pnOnizlemeKare) pnOnizlemeKare = requestAnimationFrame(function () {
    pnOnizlemeKare = 0;
    var v = pnOnizleme.isConnected && pencerelerVerisi(); if (v) pnOnizleme.guncelle(v);
  });
}
baglanti.on("widget", function (m) { if (m && m.id === PN_KAYNAK) pnGuncelle(); });
baglanti.on("widgetSimge", function () { if (pnAktif || pnOnizleme) pnGuncelle(); });
baglanti.on("pencereSonuc", function (m) { if (!m.ok && m.hata) toast(m.hata); });
document.addEventListener("visibilitychange", function () { if (!document.hidden && pnAktif) pnIste(); });

// ---- İşler ----
function pnOneGetir(p) { if (pnGonder({ tip: "pencereIslem", islem: "one", id: p.id })) titret(15); }
function pnBaslatAc(b) { if (pnGonder({ tip: "pencereIslem", islem: "ac", id: b.id })) titret(15); }
// Basılı tut: birden çok ekran varsa önce ekran, sonra o ekranın duruşuna uyan yerleşim (seçenekler sunucunun sabit listesinden).
// Aynı ekranda "olduğu gibi" yok (bir şey değişmezdi).
function pnTasiSec(p, ekran) {
  var v = WIDGET_VERI[PN_KAYNAK] || {}, mon = v.monitorler || [];
  titret(20);
  var yerlesimSec = function (m) {
    var yerler = (m.dikey ? v.dikey || DIKEY_YERLESIM : v.yatay || YATAY_YERLESIM).filter(function (y) { return YERLESIM_YAZI[y]; });
    var secenek = (m.no === ekran.no ? [] : [["", T("a.programlar.olduguGibi")]]).concat(yerler.map(function (y) { return [y, YERLESIM_YAZI[y]]; }));
    secimPenceresi(p.ad, secenek, function (y) { if (pnGonder({ tip: "pencereIslem", islem: "tasi", id: p.id, ekran: m.no, yerlesim: y })) titret(10); });
  };
  if (mon.length < 2) return yerlesimSec(mon[0] || { no: ekran.no });
  secimPenceresi(p.ad, mon.map(function (m) { return [m, ekranYazisi(m)]; }), yerlesimSec);
}

// ---- Düzenleyici (bilgisayar): panelin kendisi, işlevsiz; liste varsa gerçek liste. tur: "pencereler" | "baslat" ----
function pencerelerOnizleme(tur) {
  pnIste();
  pnOnizleme = pnPanel(pencerelerVerisi() || { ekranlar: [{ id: 1, ad: T("a.ayarMenusu.ekran"), programlar: [] }], baslat: tur === "baslat" ? null : [] }, true, tur);
  return pnOnizleme;
}
