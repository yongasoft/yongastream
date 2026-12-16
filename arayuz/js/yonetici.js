// yongastream · yonetici.js · Yönetici cihaz (MAKRO-PLAN 3.2d): Panel merkezi → "Cihazlar" (sadece yönetici cihazda görünür),
// telefonun "şu an bu paneldeyim" bildirimi ve hedef cihazda yöneticinin isteklerini uygulama.
// Yetki denetimi sunucuda (sunucu/yonetici.js); buradaki hiçbir gizleme güvenlik sayılmaz. Yöneticiyi bilgisayar atar
// (Düzenleyici → Cihazlar → grup → "Yönetici cihazlar"). Açıklama yazısı yok: Rehber #r-yonetici.
"use strict";
var YON_YAZI = { cihazlar: T("h.cihaz.cihazlar"), bagliDegil: T("a.ayarlar.bagliDegil"), kilitli: T("a.ayarMenusu.kilitli"), bos: T("a.yonetici.buGruptaCihazYok"), mod: T("h.deck.mod"), hepsi: T("h.hata.hepsi"),
  ac: T("a.yonetici.buPaneliAc"), kilitle: T("a.yonetici.buPaneleKilitle"), kilitAc: T("a.duzenleyici.kilidiAc"), gizle: T("a.yonetici.buCihazdaGizle"), goster: T("a.yonetici.buCihazdaGoster"),
  degisti: T("a.yonetici.yoneticiPaneliDegistirdi"), kilitAcildi: T("a.yonetici.yoneticiKilidiActi") };
var YON_BOLUM_ADI = { ekran: T("sunucu.bolum.ekranlar"), obs: "OBS", mikser: T("h.genel.mikser"), ayar: T("h.genel.ayarlar") };
var YON = { gruplar: [] };          // sunucudan "yoneticiDurum": bu cihazın yönettiği gruplar ve içindeki cihazlar
var yonSayfa = null, yonAcik = {}, yonSira = 0;

function yoneticiMi() { return YON.gruplar.length > 0; }

// ---- Panel merkezindeki satır (gezinme.js merkezDoldur çağırır) ----
function yoneticiMerkezSatiri() {
  if (!yoneticiMi()) return null;
  return Parca.satir({ simge: "tablet", ad: YON_YAZI.cihazlar, tikla: function () { merkezKapat(); yoneticiCihazlarAc(); } });
}

// ---- "Cihazlar" sayfası (Parca.altSayfa) ----
function yoneticiCihazlarAc() {
  if (yonSayfa) return;
  var ic = el("div", { sinif: "yonetici-ic" });
  yonSayfa = { ic: ic };
  yonSayfa.perde = Parca.altSayfa({ baslik: YON_YAZI.cihazlar, sinif: "yonetici-cihazlar", icerik: [ic], kapaninca: function () { yonSayfa = null; } });
  yoneticiDoldur();
  baglanti.gonder({ tip: "yoneticiListe" });
}
function yonIslem(grup, islem, ek) {
  var m = { tip: "yoneticiIslem", istek: "y" + (++yonSira), grup: grup, islem: islem };
  Object.keys(ek || {}).forEach(function (k) { m[k] = ek[k]; });
  if (!baglanti.gonder(m)) Parca.bildirim(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  titret(10);
}
function yonCihazYazi(c) {
  if (!c.bagli) return YON_YAZI.bagliDegil;
  if ((c.bolum === "deck" || c.bolum === "makro") && c.sayfa) { var p = sayfaBul(c.sayfa); return p ? p.ad : ""; }
  return YON_BOLUM_ADI[c.bolum] || "";
}
function yonPanelSatiri(g, c, id) {
  var p = sayfaBul(id); if (!p) return null;
  var o = panelOgesi(p, false), k = c.kilit;
  var buradaKilit = !!(k && k.sayfa === id), gizli = c.gizli.indexOf(id) >= 0;
  var kilitD = Parca.dugme({ simge: buradaKilit ? "kilit" : "kilitAcik", tur: "duz",
    etiket: (buradaKilit ? YON_YAZI.kilitAc : YON_YAZI.kilitle) + ": " + p.ad,
    devreDisi: buradaKilit && !k.yonetici, // bilgisayarın verdiği kilit buradan açılmaz
    tikla: function (e) { e.stopPropagation(); yonIslem(g.id, buradaKilit ? "kilitAc" : "kilitle", { hedef: c.id, sayfa: id }); } });
  var gozD = Parca.dugme({ simge: gizli ? "gozKapali" : "goz", tur: "duz", etiket: (gizli ? YON_YAZI.goster : YON_YAZI.gizle) + ": " + p.ad,
    devreDisi: buradaKilit,
    tikla: function (e) { e.stopPropagation(); yonIslem(g.id, gizli ? "goster" : "gizle", { hedef: c.id, sayfa: id }); } });
  return Parca.satir({ renk: o.renk, simge: o.simge, ad: p.ad, soluk: gizli,
    secili: c.bagli && c.sayfa === id && (c.bolum === "deck" || c.bolum === "makro"),
    sag: [kilitD, gozD], tikla: function () { yonIslem(g.id, "ac", { hedef: c.id, sayfa: id }); } });
}
function yoneticiDoldur() {
  if (!yonSayfa) return;
  // Başka cihaz panel değiştirdikçe yeniden çizilir: kaydırma yeri korunur
  var kap = yonSayfa.ic, kutu = kap.closest(".p-alt-sayfa"), kaydirma = kutu ? kutu.scrollTop : 0;
  yoneticiCiz(kap);
  if (kutu) kutu.scrollTop = kaydirma;
}
function yoneticiCiz(kap) {
  kap.textContent = "";
  if (!yoneticiMi()) { kap.appendChild(Parca.bos({ simge: "tablet", baslik: YON_YAZI.bos })); return; }
  YON.gruplar.forEach(function (g) {
    kap.appendChild(el("h4", { sinif: "p-merkez-baslik", metin: g.ad }));
    // Mod genel (bütün cihazlarda aynı); grubun yöneticisi değiştirebilir
    if (typeof MOD !== "undefined" && MOD.modlar.length) {
      kap.appendChild(Parca.secim({ etiket: YON_YAZI.mod + " · " + g.ad, secenekler: [["", YON_YAZI.hepsi]].concat(MOD.modlar.map(function (m) { return [m.id, m.ad]; })),
        deger: MOD.etkin, degisince: function (id) { if (id !== MOD.etkin) yonIslem(g.id, "mod", { mod: id }); } }));
    }
    if (!g.cihazlar.length) { kap.appendChild(Parca.bos({ simge: "tablet", baslik: YON_YAZI.bos })); return; }
    g.cihazlar.forEach(function (c) {
      var anahtar = g.id + "|" + c.id;
      kap.appendChild(Parca.acilir({ simge: "tablet", ad: c.ad, alt: yonCihazYazi(c), soluk: !c.bagli,
        sag: c.kilit ? Parca.rozet(YON_YAZI.kilitli, "sim") : null,
        acik: !!yonAcik[anahtar], degisince: function (a) { yonAcik[anahtar] = a; },
        icerik: c.paneller.length ? function () { return c.paneller.map(function (id) { return yonPanelSatiri(g, c, id); }).filter(Boolean); } : null }));
    });
  });
}

// ---- Bu cihazın "şu an buradayım" bildirimi (sadece kimlikler; ekranın içi gitmez) ----
var yonSonDurum = "", yonDurumZ = null;
function panelDurumGonder() {
  if (!uzakMi() || !baglanti.kimlik || baglanti.kimlik.yerel) return;
  clearTimeout(yonDurumZ);
  yonDurumZ = setTimeout(function () {
    var bolum = aktifBolum === "deck" ? (panelTuru === "makro" ? "makro" : "deck") : aktifBolum;
    var m = { tip: "panelDurum", bolum: bolum, sayfa: aktifBolum === "deck" ? aktifSayfa || "" : "", gizli: cihazPanelKaydi().gizli.slice(0, 200) };
    var a = JSON.stringify(m); if (a === yonSonDurum) return;
    if (baglanti.gonder(m)) yonSonDurum = a;
  }, 300);
}

// ---- Sunucudan gelenler ----
baglanti.on("yoneticiDurum", function (m) {
  var eski = yoneticiMi();
  YON.gruplar = Array.isArray(m.gruplar) ? m.gruplar : [];
  YON.gruplar.forEach(function (g) { (g.cihazlar || []).forEach(function (c) { c.gizli = c.gizli || []; c.paneller = c.paneller || []; }); });
  yoneticiDoldur();
  if (eski !== yoneticiMi() && typeof merkezDoldur === "function") merkezDoldur();
});
baglanti.on("yoneticiSonuc", function (m) { if (!m.ok && m.hata) Parca.bildirim(m.hata); });
// Hedef cihaz: yönetici bu paneli açtı (kilit değiştiyse ortak ayar bundan önce gelir, gorevUygula zaten uygular)
baglanti.on("yoneticiAc", function (m) {
  if (!sayfaBul(m.sayfa)) return;
  if (typeof merkezKapat === "function") merkezKapat();
  if (typeof kartlarKapat === "function") kartlarKapat();
  paneleGit(m.sayfa);
});
// Hedef cihaz: yönetici paneli bu cihazda gösterdi → bu cihazın kendi gizlemesi de kalkar
baglanti.on("yoneticiGoster", function (m) {
  var k = cihazPanelKaydi(); if (k.gizli.indexOf(m.sayfa) < 0) return;
  k.gizli = k.gizli.filter(function (x) { return x !== m.sayfa; }); cihazPanelYaz(k);
  if (typeof panelleriYenile === "function") panelleriYenile();
});
baglanti.on("yoneticiBildirim", function (m) { Parca.bildirim(m.islem === "kilitAc" ? YON_YAZI.kilitAcildi : YON_YAZI.degisti); });
baglanti.on("kimlik", function () { yonSonDurum = ""; panelDurumGonder(); });
baglanti.on("sunucu", function (b) { if (!b) { YON.gruplar = []; yoneticiDoldur(); } });
// Panel adları/renkleri ve mod değişince açık sayfa da güncellensin
["ayarlar", "makroMod"].forEach(function (t) { baglanti.on(t, function () { setTimeout(yoneticiDoldur, 0); }); });
