// yongastream · gosterimler.js · Canlı gösterimlerin sahneleri (M kartı): telefon eşleştirme, düğme ekleme, Kaydet ve cihaza gönder, topuz, OBS'i bağla.
// Oynatıcı Türkmorfizm'de (turkmorfizm/gosterim.js, Parca.gosterim); burada sadece programa özel sahneler ve adımlar durur.
// Sahne programın gerçek parçalarıyla kurulur (Parca.*, panel düğmesi, topuz), yazılar dil dosyasından (a.gosterim.*), renkler temadan/paletten.
// Sadece çizim: buradaki hiçbir şey bağlantıya mesaj göndermez, sunucudan bir şey istemez (QR bile maket; bekçi tiklama-denetim "M-1").
// Başka sayfadan çağırmak (ilk açılış kurulumu, tanıtım sunumu): gosterimKur("topuz") → oynatıcı öğesi; GOSTERIMLER konu listesi.
// Rehber'de: Ayarlar → Rehber → "Adım adım gösterimler" maddesi ilk açılınca konu seçimi + oynatıcı kurulur (rehberGosterimKur).
"use strict";
function gsYazi(k) { return function () { return T("a.gosterim." + k); }; }
function gsDizi(l) { var f = document.createDocumentFragment(); l.forEach(function (x) { if (x) f.appendChild(x); }); return f; }
// Bilgisayar penceresi maketi: programın kendi pencere çubuğu (gömülü) + içi
function gsMasa(ad, icerik) { return el("div", { sinif: "p-gos-masa" }, [Parca.pencereCubugu({ ad: ad, gomulu: true }), el("div", { sinif: "p-gos-masa-ic" }, icerik)]); }
// Maket ölçüleri (ölçü birimi --u cinsinden; ekranda px'e çevrilir, yazı/ekran ölçeğiyle birlikte büyür)
// Maketteki telefon: yaygın bir telefonun gerçek ekranı (g × y px); kasa köşesi, kamera ve gezinme Düzenleyici'deki sanal cihazla aynı
// tahminden (cihazlar.js cihazTahmini). Ekran eni --tel-en (gosterim.css .p-gos-tel) kadar çizilir; ölçek oradan hesaplanır.
var GS_TELEFON = { g: 390, y: 844 };
var GS_TOPUZ_EN = 108, GS_TOPUZ_BOY = 142; // topuz düğmesinin çizim alanı (.p-gos-tek'in içi)
function gsPx(n) {
  var p = el("span", { sinif: "p-gos-sonda", "aria-hidden": "true", yer: { en: "calc(" + n + " * var(--u))" } });
  document.body.appendChild(p); var w = Math.round(p.getBoundingClientRect().width); p.remove();
  return w || n;
}
// Telefon maketi: sanal cihaz kasası (gerçek telefon oranında, köşe/kamera/gezinme sanal cihazla aynı), içi küçük ekran
function gsTelefon(icerik) {
  var t = GS_TELEFON, ic = el("div", { sinif: "p-gos-tel", yer: { "--tel-oran": t.g + " / " + t.y } }, icerik);
  document.body.appendChild(ic); var en = ic.getBoundingClientRect().width; ic.remove(); // --tel-en'in px karşılığı
  var s = (en || t.g / 3) / t.g, gor = typeof cihazTahmini === "function" ? cihazTahmini({ olcu: t }) : { kose: Math.round(t.g * .11), kamera: "orta", gezinme: "cizgi" };
  return Parca.sanalCihaz({ icerik: ic, s: s, kose: gor.kose, kamera: gor.kamera, gezinme: gor.gezinme });
}
// Panel düğmesi (gerçek parça); renk paletten adla
function gsTus(anahtar, simgeAdi, renk, durum) {
  return Parca.panelDugmesi({ dugme: { yazi: T(anahtar), simge: simgeAdi, renk: Parca.palet.renk(renk) }, durum: durum || {}, kap: "div" });
}
function gsBos() { return el("div", { sinif: "p-gos-bos" }); }
function gsIzgara(l, sinif) { return el("div", { sinif: "p-gos-izgara" + (sinif ? " " + sinif : "") }, l); }

var GOSTERIMLER = [
  // ---- Telefonu eşleştir: Paneller → Cihazlar'daki QR, telefonun kamerası, eşleşen telefon listede ----
  { id: "eslestirme", ad: "a.gosterim.konu.eslestirme", sahne: function () {
    var h = {};
    h.sekmeKutu = Parca.secim({ secenekler: [["paneller", T("a.duzenleyici.paneller")], ["cihazlar", T("h.cihaz.cihazlar")]], deger: "paneller" });
    h.sekme = h.sekmeKutu.querySelector('[data-deger="cihazlar"]');
    h.qr = el("div", { sinif: "p-gos-qr" }, [simge("izgara")]);
    h.qrKart = Parca.kart({ baslik: T("a.ayarlar.yeniTelefonEslestir"), icerik: [h.qr, el("div", { sinif: "bilgi", metin: T("a.ayarlar.telefonunKamerasiylaOkut") })] });
    h.qrKart.hidden = true;
    h.yeniSatir = Parca.satir({ simge: "telefon", ad: T("a.cihazlar.telefon"), sag: Parca.rozet(T("a.ortak.baglandi"), "iyi", true) });
    h.liste = el("div", { sinif: "p-gos-satirlar", hidden: true }, [h.yeniSatir]);
    h.kamera = el("div", { sinif: "p-gos-kamera" }, [simge("kamera")]);
    h.bag = el("div", { sinif: "p-gos-cip", hidden: true }, [simge("site"), el("span", { metin: T("a.gosterim.program") })]);
    h.panel = gsIzgara([gsTus("a.obs.sahne", "katman", "semerkant"), gsTus("a.baglanti.mikrofon", "mikrofon", "kursun"),
      gsTus("a.kutuphane.yayin", "canli", "kokboya"), gsTus("a.kutuphane.kayit", "kayit", "patlican")]);
    h.panel.hidden = true;
    return { kok: gsDizi([gsMasa(T("a.gosterim.program"), [h.sekmeKutu, h.qrKart, h.liste]), gsTelefon([h.kamera, h.bag, h.panel])]), h: h };
  }, adimlar: [
    { hedef: "sekme", yazi: gsYazi("eslestirme.1"), yap: function (s) { s.h.sekmeKutu.degerAyarla("cihazlar"); s.h.qrKart.hidden = false; } },
    { hedef: "kamera", eylem: "bak", yazi: gsYazi("eslestirme.2"), yap: function (s) {
      s.h.kamera.replaceChildren(el("div", { sinif: "p-gos-qr" }, [simge("izgara")])); s.h.bag.hidden = false; } },
    { hedef: "bag", yazi: gsYazi("eslestirme.3"), yap: function (s) { s.h.kamera.hidden = true; s.h.bag.hidden = true; s.h.panel.hidden = false; s.h.liste.hidden = false; } },
    { hedef: "yeniSatir", eylem: "bak", yazi: gsYazi("eslestirme.4") }
  ] },

  // ---- Düğme ekle: Paneller'de listeden çerçeveye sürükle, bas, rengini seç ----
  { id: "dugmeEkle", ad: "a.gosterim.konu.dugmeEkle", sahne: function () {
    var h = {};
    h.mikrofon = Parca.satir({ simge: "mikrofon", ad: T("a.baglanti.mikrofon") });
    var liste = el("div", { sinif: "p-gos-satirlar" }, [Parca.satir({ simge: "katman", ad: T("a.obs.sahne") }), h.mikrofon, Parca.satir({ simge: "kayit", ad: T("a.kutuphane.kayit") })]);
    h.ayar = el("div", { hidden: true });
    h.bos = gsBos();
    h.izgara = gsIzgara([gsTus("a.obs.sahne", "katman", "semerkant"), gsTus("a.kutuphane.yayin", "canli", "kokboya"), h.bos, gsBos(), gsBos(), gsBos()]);
    return { kok: gsDizi([gsMasa(T("a.gosterim.program"), [Parca.kart({ baslik: T("h.dzPaneller.dugmeler"), icerik: [liste] }), h.ayar]), gsTelefon([h.izgara])]), h: h };
  }, adimlar: [
    { hedef: "mikrofon", yazi: gsYazi("dugmeEkle.1"), yap: function (s) { s.h.mikrofon.classList.add("secili"); } },
    { hedef: "mikrofon", eylem: "surukle", hedef2: "bos", yazi: gsYazi("dugmeEkle.2"), yap: function (s) {
      s.h.yeni = gsTus("a.baglanti.mikrofon", "mikrofon", "kursun"); s.h.bos.replaceWith(s.h.yeni); s.h.mikrofon.classList.remove("secili"); } },
    { hedef: "yeni", yazi: gsYazi("dugmeEkle.3"), yap: function (s) {
      var renkler = ["kursun", "lal", "halic", "civit", "ayva"].map(function (a) { return Parca.palet.renk(a); });
      s.h.renkKutu = Parca.renkSecici({ renkler: renkler, deger: renkler[0] });
      s.h.renk = s.h.renkKutu.querySelector('[data-renk="' + renkler[1].toLowerCase() + '"]');
      s.h.ayar.replaceChildren(Parca.kart({ baslik: T("h.dzPaneller.seciliDugme"), icerik: [s.h.renkKutu] })); s.h.ayar.hidden = false; } },
    { hedef: "renk", yazi: gsYazi("dugmeEkle.4"), yap: function (s) {
      var c = Parca.palet.renk("lal"); s.h.renkKutu.degerAyarla(c);
      var y = gsTus("a.baglanti.mikrofon", "mikrofon", "lal"); s.h.yeni.replaceWith(y); s.h.yeni = y; } }
  ] },

  // ---- Kaydet ve cihaza gönder: taslak telefona ancak gönderince geçer ----
  { id: "kaydet", ad: "a.gosterim.konu.kaydet", sahne: function () {
    var h = {};
    h.taslakYeni = gsTus("a.baglanti.mikrofon", "mikrofon", "lal");
    h.durum = el("div", { sinif: "satir" }, [Parca.rozet(T("a.parcalar.kaydedilmemisDegisiklik"), "kotu", true)]);
    h.gonder = Parca.dugme({ yazi: T("h.dzPaneller.kaydetVeCihazaGonder"), tur: "ana", simge: "kaydet" });
    h.telBos = gsBos();
    var taslak = Parca.kart({ baslik: T("a.duzenleyici.taslak"), icerik: [gsIzgara([gsTus("a.obs.sahne", "katman", "semerkant"), gsTus("a.kutuphane.yayin", "canli", "kokboya"), h.taslakYeni, gsBos()])] });
    var tel = gsTelefon([el("div", { sinif: "bilgi", metin: T("a.duzenleyici.cihazdaSuAn") }), gsIzgara([gsTus("a.obs.sahne", "katman", "semerkant"), gsTus("a.kutuphane.yayin", "canli", "kokboya"), h.telBos, gsBos()])]);
    return { kok: gsDizi([gsMasa(T("a.gosterim.program"), [taslak, h.durum, h.gonder]), tel]), h: h };
  }, adimlar: [
    { hedef: "taslakYeni", eylem: "bak", yazi: gsYazi("kaydet.1") },
    { hedef: "gonder", yazi: gsYazi("kaydet.2"), yap: function (s) {
      s.h.durum.replaceChildren(Parca.lale(), el("span", { metin: T("a.topuz.kaydedildi") }));
      s.h.telYeni = gsTus("a.baglanti.mikrofon", "mikrofon", "lal"); s.h.telBos.replaceWith(s.h.telYeni); } },
    { hedef: "telYeni", eylem: "bak", yazi: gsYazi("kaydet.3") }
  ] },

  // ---- Topuz: öndeki programa göre kendiliğinden değişir; çevir, ortasına bas, adına basılı tut ----
  { id: "topuz", ad: "a.gosterim.konu.topuz", gerekir: function () { return typeof topuzParcasi === "function"; }, sahne: function () {
    var h = {};
    h.kurgu = Parca.satir({ simge: "makas", ad: T("a.gosterim.topuz.kurgu"), secili: true });
    h.cizim = Parca.satir({ simge: "firca", ad: T("a.gosterim.topuz.cizim") });
    h.ayar = el("div", { hidden: true });
    var topuz = topuzParcasi({ gorev: { hedef: "1" } }, gsPx(GS_TOPUZ_EN), gsPx(GS_TOPUZ_BOY), false);
    // Sahte topuz gerçek topuz sayılmasın: gerçek 1. topuz ataması (topuzEtiketleriYaz) ve gelen değer (kontrolDeger) buna dokunmaz
    topuz.removeAttribute("data-topuz");
    h.etiket = topuz.querySelector(".topuz-etiket"); h.teker = topuz.querySelector(".teker"); h.orta = topuz.querySelector(".topuz-orta");
    Array.prototype.forEach.call(topuz.querySelectorAll(".topuz-yan"), function (y) { y.textContent = ""; y.classList.add("bos-yan"); });
    h.yaz = function (program, ne, orta) { h.etiket.textContent = program + " · " + ne; h.orta.textContent = orta; topuz.classList.remove("bos"); };
    h.yaz(T("a.gosterim.topuz.kurgu"), T("a.gosterim.topuz.sarma"), "");
    var tus = Parca.panelDugmesi({ dugme: { renk: Parca.palet.renk("civit"), yaziGizli: true }, gorsel: topuz, kap: "div", sinif: "topuz-tus p-gos-tek" });
    return { kok: gsDizi([gsMasa(T("a.gosterim.program"), [el("div", { sinif: "p-gos-satirlar" }, [h.kurgu, h.cizim]), h.ayar]), gsTelefon([tus])]), h: h };
  }, adimlar: [
    { hedef: "cizim", yazi: gsYazi("topuz.1"), yap: function (s) {
      s.h.kurgu.classList.remove("secili"); s.h.cizim.classList.add("secili");
      s.h.yaz(T("a.gosterim.topuz.cizim"), T("a.gosterim.topuz.fircaBoyu"), T("h.ekran.geriAl")); } },
    { hedef: "teker", eylem: "cevir", yazi: gsYazi("topuz.2"), yap: function (s) { s.h.etiket.textContent = "+ " + T("a.gosterim.topuz.fircaBoyu") + " · " + Dil.sayi(24); } },
    { hedef: "orta", yazi: gsYazi("topuz.3"), yap: function (s) { s.h.yaz(T("a.gosterim.topuz.cizim"), T("a.gosterim.topuz.fircaBoyu"), T("h.ekran.geriAl")); } },
    { hedef: "etiket", eylem: "tut", yazi: gsYazi("topuz.4"), yap: function (s) {
      s.h.ayar.replaceChildren(Parca.kart({ baslik: T("a.gosterim.topuz.cizim"), icerik: [Parca.secim({ secenekler: [["f", T("a.gosterim.topuz.fircaBoyu")],
        ["o", T("a.ayarMenusu.opaklik")], ["y", T("a.parcalar.yakinlastir")]], deger: "f" })] }));
      s.h.ayar.hidden = false; } }
  ] },

  // ---- OBS'i bağla: OBS'te WebSocket sunucusunu aç; program ayarı OBS'ten kendisi okur ve bağlanır ----
  { id: "obs", ad: "a.gosterim.konu.obs", sahne: function () {
    var h = {};
    h.araclar = el("span", { metin: T("a.gosterim.obs.araclar") });
    h.menuOge = el("span", { metin: T("a.gosterim.obs.websocket") });
    h.menu = el("div", { sinif: "p-gos-menu", hidden: true }, [h.menuOge]);
    h.anahtar = Parca.anahtar({ yazi: T("a.gosterim.obs.etkinlestir"), acik: false });
    h.tamam = Parca.dugme({ yazi: T("a.baslat.tamam"), tur: "ana" });
    h.pencere = Parca.kart({ baslik: T("a.gosterim.obs.websocket"), icerik: [h.anahtar, h.tamam] });
    h.pencere.hidden = true;
    h.durum = el("div", {}, [Parca.durum({ bicim: "satir", konu: "obs", baslik: T("a.ekranlar.obsBagliDegil"), deniyor: true })]);
    var obs = gsMasa(T("a.gosterim.obs.pencere"), [el("div", { sinif: "p-gos-menu-cubugu" }, [el("span", { metin: T("a.gosterim.obs.dosya") }), h.araclar]), h.menu, h.pencere]);
    return { kok: gsDizi([obs, gsMasa(T("a.gosterim.program"), [h.durum])]), h: h };
  }, adimlar: [
    { hedef: "araclar", yazi: gsYazi("obs.1"), yap: function (s) { s.h.menu.hidden = false; } },
    { hedef: "menuOge", yazi: gsYazi("obs.2"), yap: function (s) { s.h.menu.hidden = true; s.h.pencere.hidden = false; } },
    { hedef: "anahtar", yazi: gsYazi("obs.3"), yap: function (s) { s.h.anahtar.girdi.checked = true; } },
    { hedef: "tamam", yazi: gsYazi("obs.4"), yap: function (s) {
      s.h.pencere.hidden = true; s.h.bagli = Parca.rozet(T("a.obs.obsBaglandi"), "iyi", true); s.h.durum.replaceChildren(s.h.bagli); } },
    { hedef: "bagli", eylem: "bak", yazi: gsYazi("obs.5") }
  ] }
];

// Bir konunun oynatıcısı (Rehber, ilk açılış kurulumu, sunum aynı yoldan çağırır). o: Parca.gosterim'in ek seçenekleri (azalt, hiz, kendiliginden)
function gosterimKur(id, o) {
  var k = GOSTERIMLER.filter(function (x) { return x.id === id; })[0];
  if (!k || (k.gerekir && !k.gerekir())) return null;
  return Parca.gosterim(Object.assign({ etiket: T(k.ad), sahne: k.sahne, adimlar: k.adimlar }, o || {}));
}

// Ayarlar → Rehber → "Adım adım gösterimler": madde ilk açılınca kurulur (kapalıyken hiçbir şey çizilmez, oynamaz)
(function rehberGosterimKur() {
  var yer = $("rehberGosterim"); if (!yer || typeof Parca.gosterim !== "function") return;
  var madde = yer.closest("details");
  function kur() {
    if (yer.firstChild) return;
    var konular = GOSTERIMLER.filter(function (k) { return !k.gerekir || k.gerekir(); });
    var kap = el("div", { sinif: "p-gos-yer" });
    function goster(id, oynat) { var g = gosterimKur(id); kap.replaceChildren(g); if (oynat && g) g.oynat(); }
    yer.appendChild(Parca.secim({ secenekler: konular.map(function (k) { return [k.id, T(k.ad)]; }), etiket: T("a.parcalar.gosterim"),
      degisince: function (id) { goster(id, true); } }));
    yer.appendChild(kap);
    goster(konular[0].id, false);
  }
  if (madde) madde.addEventListener("toggle", function () { if (madde.open) kur(); }); else kur();
})();
