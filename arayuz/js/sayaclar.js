// yongastream · sayaclar.js · Kullanıcının sayaçları (ölüm, galibiyet, bağış hedefi…)
"use strict";
// =====================================================================
// SAYAÇLAR
//   (Mola/başlıyor geri sayımı başka şeydir: panel.js sayacBitis. Karışmasın diye buradaki adlar "sayim" ile başlar.)
//   Tanım (ad, başlangıç, adım, en az / en çok, yayındaki görünüş) ve değer sunucuda veri/sayaclar.json'da durur, ortak ayarda değil.
//   Tanımı sadece bilgisayar yazar (Yayın → Göstergeler → Sayaçlar); sunucu telefondan gelen yazma isteğini reddeder.
//   Düğmeler: gorev { tur: "sayacArti" | "sayacEksi" | "sayacSifirla", hedef: sayacId }. Basınca sadece kimlik ve işlem gider;
//   değeri sunucu hesaplar, sınırlar ve bütün cihazlara + OBS'teki sayaç ekranına aynı anda yollar.
// =====================================================================
var SAYIMLAR = [];                       // özet: [{ id, ad, deger }] (bütün cihazlara gelir)
var SAYIM_TANIM = [], sayimSurum = null; // tanımların tamamı (sadece bilgisayardaki sayfaya gelir)
var SAYIM_GOREV = { sayacArti: "arti", sayacEksi: "eksi", sayacSifirla: "sifirla" };

function sayimBul(id) { return SAYIMLAR.filter(function (x) { return x.id === id; })[0] || null; }
function sayimTanimBul(id) { return SAYIM_TANIM.filter(function (x) { return x.id === id; })[0] || null; }
function sayimYenidenCiz() {
  if (typeof deckCiz === "function") deckCiz();
  if (dzBolumAcik("sayaclar")) { sayimListesiCiz(); sayimCubuklariYenile(); }
}
// Göstergeler'de çubuk satırları sayacın adını ve değerini gösterir (aynı sayfada): sayaç değişince onlar da yenilenir
function sayimCubuklariYenile() { if (typeof CUBUK_TANIM !== "undefined" && CUBUK_TANIM.length && dzBolumAcik("yayinEkranlari")) yayinEkranBolumuCiz(); }
baglanti.on("sayacOzet", function (m) {
  var once = JSON.stringify(SAYIMLAR.map(function (x) { return [x.id, x.ad]; }));
  SAYIMLAR = m.liste || [];
  // Sadece değer değiştiyse düğmeler baştan çizilmez, yazıları güncellenir
  if (once === JSON.stringify(SAYIMLAR.map(function (x) { return [x.id, x.ad]; }))) sayimDegerleriniYaz();
  else sayimYenidenCiz();
});
baglanti.on("sayacTanim", function (m) { SAYIM_TANIM = m.liste || []; sayimSurum = m.surum; if (dzBolumAcik("sayaclar")) sayimListesiCiz(); });
var sayimKayitBekleyen = null;
baglanti.on("sayacKayitSonuc", function (m) {
  var b = sayimKayitBekleyen; sayimKayitBekleyen = null;
  if (m.ok) { sayimSurum = m.surum; if (b) b(null); }
  else { kayitEkle("hata", "Sayaç kaydedilemedi: " + m.hata); toast(m.hata); if (b) b(m.hata); }
});
function sayimlariGonder(liste, sonra) {
  sayimKayitBekleyen = sonra;
  if (!baglanti.gonder({ tip: "sayacKaydet", liste: liste, temel: sayimSurum })) { sayimKayitBekleyen = null; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}

// ---- Panelde: değer düğmenin üstünde ----
function sayimGosterir(d) { var g = d.gorev || {}; return !!SAYIM_GOREV[g.tur] && !!sayimBul(g.hedef); }
function sayimDegerYazi(id) { var s = sayimBul(id); return s ? String(s.deger) : ""; }
function sayimDegerleriniYaz() {
  document.querySelectorAll(".sayim-deger[data-sayim]").forEach(function (e) { e.textContent = sayimDegerYazi(e.getAttribute("data-sayim")); });
  if (dzBolumAcik("sayaclar")) { document.querySelectorAll("[data-sayim-liste]").forEach(function (e) { e.textContent = sayimDegerYazi(e.getAttribute("data-sayim-liste")); }); sayimCubuklariYenile(); }
}
function sayimGorevMi(tur) { return !!SAYIM_GOREV[tur] || tur === "sayac"; }

// ---- Tek sayaç düğmesi: gorev { tur: "sayac", hedef } → "−" bölmesi · ortada ad + değer (basılı tut: sıfırla) · "+" bölmesi ----
// Dikey düğmede (1 kare geniş, 2+ kare uzun) "+" üstte, "−" altta. Komutlar eski düğmelerle aynı ("sayac" komutu: arti / eksi / sifirla).
function sayimTekMi(d) { var g = d.gorev || {}; return g.tur === "sayac" && !!sayimBul(g.hedef); }
function sayimTekIcerik(d, dikey) {
  var id = d.gorev.hedef;
  var eksi = el("span", { sinif: "sayim-bolme " + (dikey ? "son" : "ilk"), "data-islem": "eksi", "aria-hidden": "true" }, ["−"]);
  var arti = el("span", { sinif: "sayim-bolme " + (dikey ? "ilk" : "son"), "data-islem": "arti", "aria-hidden": "true" }, ["+"]);
  // Düğmenin kendi resmi (O12): "tamamını kaplasın" ise arkada (panel.js), değilse ortada adın üstünde küçük
  var orta = el("span", { sinif: "sayim-orta", "data-islem": "sifirla" }, [d.resim && !d.resimTam ? el("img", { sinif: "tus-resim sayim-resim", src: d.resim, alt: "" }) : null,
    d.yaziGizli ? null : el("span", { sinif: "ad", metin: d.yazi }),
    el("span", { sinif: "tus-sayac sayim-deger", "data-sayim": id, metin: sayimDegerYazi(id), "aria-live": "off" })]);
  return dikey ? [arti, orta, eksi] : [eksi, orta, arti];
}
// Panelde (sırala modu dışında): kenar bölmeler dokununca, orta basılı tutunca (süre ve dolum "basılı tut" düğmeleriyle aynı)
function sayimOlaylari(tus, d, dolum) {
  var id = d.gorev.hedef, tut = null, basX = 0, basY = 0, sifirlandi = false;
  function islemYap(islem) { titret(islem === "sifirla" ? 40 : undefined); sayimIslem(id, islem); }
  function tutIptal() { if (!tut) return; cancelAnimationFrame(tut); tut = null; tutmaGoster(tus, dolum, 0); tutmaBitti(); }
  tus.addEventListener("pointerdown", function (e) {
    efekt(tus, e); sifirlandi = false; basX = e.clientX; basY = e.clientY;
    var b = e.target.closest && e.target.closest("[data-islem]");
    if (!b || b.getAttribute("data-islem") !== "sifirla") return;
    e.preventDefault();
    basiliTutuluyor = true; titret(10);
    var bas = performance.now(), sure = (d.tutSure || 1) * 1000;
    var adim = function (t) {
      var oran = Math.min(1, (t - bas) / sure);
      tutmaGoster(tus, dolum, oran);
      if (oran >= 1) { tut = null; tutmaGoster(tus, dolum, 0); sifirlandi = true; tutmaBitti(); islemYap("sifirla"); return; }
      tut = requestAnimationFrame(adim);
    };
    tut = requestAnimationFrame(adim);
  });
  tus.addEventListener("pointermove", function (e) { if (tut && Math.hypot(e.clientX - basX, e.clientY - basY) > 10) tutIptal(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (o) { tus.addEventListener(o, tutIptal); });
  tus.addEventListener("click", function (e) {
    if (Date.now() - sonKaydirma < 400) return;
    if (sifirlandi) { sifirlandi = false; return; }
    var b = e.target.closest && e.target.closest("[data-islem]"), islem = b && b.getAttribute("data-islem");
    if (islem === "arti" || islem === "eksi") islemYap(islem);
    else if (islem === "sifirla") toast(T("a.sayaclar.sifirlamakIcinSayiyaBasili"));
  });
  // Klavye: ↑ / → / + artır, ↓ / ← / − azalt
  tus.addEventListener("keydown", function (e) {
    var islem = { ArrowUp: "arti", ArrowRight: "arti", "+": "arti", ArrowDown: "eksi", ArrowLeft: "eksi", "-": "eksi" }[e.key];
    if (!islem) return;
    e.preventDefault(); e.stopPropagation(); islemYap(islem);
  });
  tus.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}
function sayimDurumu(g, s) {
  if (!sayimBul(g.hedef)) { s.sonuk = true; s.etiket = T("a.sayaclar.sayacYok"); s.etiketTur = "kapali-e"; s.gorevOzel = T("a.listeler.bilgisayardaSilinmis"); }
  return s;
}
function sayimIslem(id, islem) {
  var s = sayimBul(id);
  if (!s) { toast(T("a.sayaclar.buDugmeninSayaciBilgisayarda")); return Promise.resolve(); }
  return komutGonder("sayac", { id: id, islem: islem }, "Sayaç: " + s.ad).then(function (c) {
    if (c.sinirda) toast(T("a.sayaclar.sinirda", { ad: s.ad, deger: c.deger }));
    else if (islem === "sifirla") toast(T("a.sayaclar.sifirlandi", { ad: s.ad, deger: c.deger }));
  }, function () {});
}

// ---- Yayın → Göstergeler → Sayaçlar öbeği (sadece bilgisayar) ----
function sayimListesiCiz() {
  var k = $("dzSayaclar"); if (!k) return;
  k.textContent = "";
  if (!SAYIM_TANIM.length) { k.appendChild(Parca.bos({ simge: "kronometre", baslik: T("a.sayaclar.henuzSayacYok"), dugme: { ekleme: true, yazi: T("a.dugmePaneli.yeniSayac"), tikla: function () { sayimDuzenle(yeniSayim(), true); } } })); return; }
  SAYIM_TANIM.forEach(function (t) {
    // Hazır parçalar: satır + simgeli küçük düğmeler; değer kutusu canlı güncellenir (data-sayim-liste)
    k.appendChild(Parca.satir({ simge: "kronometre", ad: t.ad,
      alt: T("a.sayaclar.adimOzet", { adim: t.adim }) + (t.enAz != null ? " · " + T("a.sayaclar.enAzOzet", { sayi: t.enAz }) : "") + (t.enCok != null ? " · " + T("a.sayaclar.enCokOzet", { sayi: t.enCok }) : ""),
      sag: [
        Parca.dugme({ yazi: T("a.parcalar.azaltEtiket", { ad: t.ad }), simge: "eksi", sadeceSimge: true, tur: "kucuk", tikla: function () { sayimIslem(t.id, "eksi"); } }),
        el("b", { sinif: "sayim-liste-deger", "data-sayim-liste": t.id, metin: sayimDegerYazi(t.id) }),
        Parca.dugme({ yazi: T("a.parcalar.artirEtiket", { ad: t.ad }), simge: "arti", sadeceSimge: true, tur: "kucuk", tikla: function () { sayimIslem(t.id, "arti"); } }),
        Parca.dugme({ yazi: T("a.ayarlar.sifirla"), simge: "tekrar", sadeceSimge: true, tur: "kucuk", tikla: function () {
          onayIste(T("a.sayaclar.sayaciSifirla"), T("a.sayaclar.sifirlaMetin", { ad: t.ad }), T("a.ayarlar.sifirla"), function () { sayimIslem(t.id, "sifirla"); });
        } }),
        Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { sayimDuzenle(t, false); } }),
        Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () { sayimSil(t); } })] }));
  });
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.dugmePaneli.yeniSayac"), simge: "kronometre", ekleme: true, tikla: function () { sayimDuzenle(yeniSayim(), true); } })]));
}
function yeniSayim() {
  return { id: yeniId(), ad: "", baslangic: 0, adim: 1, enAz: null, enCok: null, gorunus: { yaziGoster: true, adYer: "sol", resim: "", resimYer: "sol",
    zemin: "renk", zeminRenk: Parca.palet.renk("sayac-mavisi"), zeminSaydam: 72, zeminResim: "", kose: true, yaziRenk: Parca.palet.renk("ak"), konturRenk: Parca.palet.renk("kara"), kontur: 0, golge: true,
      yaziTipi: "sistem", yaziBoyu: 50, hizala: "sol", konum: "sag-ust" } };
}

function sayimDuzenle(asil, yeni, sonra) {
  var t = JSON.parse(JSON.stringify(asil)), g = t.gorunus;
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: t.ad || "", enFazla: 40, yerTutucu: T("a.sayaclar.olumGalibiyetBagis") }), ad = adAlan.girdi;
  // Sayı alanları boş bırakılabilir (en az / en çok: yok); doğrulama Kaydet'te
  var sayi = function (etiket, v, ozel, yerTutucu) {
    var a = Parca.alan({ etiket: etiket, tur: "number", deger: v == null ? "" : v, yerTutucu: yerTutucu || null }); a.girdi.step = "1"; if (ozel) a.girdi.min = "1"; return a;
  };
  var basA = sayi(T("a.sayaclar.baslangic"), t.baslangic), adimA = sayi(T("a.makro.adim"), t.adim, true), enAzA = sayi(T("a.sayaclar.enAz"), t.enAz, false, T("a.bolunmus.yok")), enCokA = sayi(T("a.sayaclar.enCok"), t.enCok, false, T("a.bolunmus.yok"));
  var bas = basA.girdi, adim = adimA.girdi, enAz = enAzA.girdi, enCok = enCokA.girdi;
  // Görünüş (O10b): yayın ekranlarının ortak görünüşü (ekran-gorunus.js; başlık yok, yazı = sayacın adı) + sayaca özgü:
  // adın sayıya göre yeri, ad görünsün mü, kendi resmi (logo; O12 resim penceresi) ve resmin yeri
  var onizleme = ekranOnizleme("sayac.html", "sayacOnizleme", function () {
    return { ad: ad.value.trim() || T("a.kutuphane.sayac"), deger: sayimDegerYazi(t.id) || String(+bas.value || 0), gorunus: g };
  });
  var onizle = onizleme.gonder;
  ad.addEventListener("input", onizle);
  var resimYerAlan = el("div", { sinif: "alan" }, [el("span", { metin: T("a.parcalar.resminYeri") }), Parca.secim({ secenekler: [["sol", T("a.ekranGorunus.solda")], ["ust", T("a.ayarMenusu.ustte")], ["sag", T("a.sayaclar.sagda")]],
    deger: g.resimYer || "sol", etiket: T("a.parcalar.resminYeri"), degisince: function (v) { g.resimYer = v; onizle(); } })]);
  resimYerAlan.classList.toggle("gizli", !g.resim);
  var resimSec = ekranResimSecici(T("a.sayaclar.kendiResmiLogo"), g.resim, { oran: 1, oranlar: [[1, T("a.ayarPanelleri.kare")], [3, "3:1"], [null, T("a.ayarPanelleri.kendiOrani")]], enFazla: 256, tur: "image/webp", kalite: 0.9 },
    200000, function (u) { g.resim = u; resimYerAlan.classList.toggle("gizli", !u); onizle(); });
  var adYerAlan = el("div", { sinif: "alan" }, [el("span", { metin: T("a.sayaclar.adinYeri") }), Parca.secim({ secenekler: [["sol", T("a.ekranGorunus.solda")], ["sag", T("a.sayaclar.sagda")], ["ust", T("a.ayarMenusu.ustte")], ["alt", T("a.ayarMenusu.altta")]],
    deger: g.adYer || "sol", etiket: T("a.sayaclar.adinYeri"), degisince: function (v) { g.adYer = v; onizle(); } })]);
  adYerAlan.classList.toggle("gizli", g.yaziGoster === false);
  var gorunusKutu = el("div", {}, [
    Parca.anahtar({ yazi: T("a.sayaclar.adiDaGorunsun"), acik: g.yaziGoster !== false, degisince: function (a) { g.yaziGoster = a; adYerAlan.classList.toggle("gizli", !a); onizle(); } }),
    adYerAlan, resimSec, resimYerAlan,
    ekranGorunusFormu(g, onizle, { baslik: false })]);
  var tamSayiMi = function (i) { return i.value.trim() === "" || /^-?\d+$/.test(i.value.trim()); };
  panelAc(yeni ? T("a.dugmePaneli.yeniSayac") : T("a.sayaclar.sayaciDuzenle"), [
    adAlan,
    el("div", { sinif: "ikili" }, [basA, adimA]),
    el("div", { sinif: "ikili" }, [enAzA, enCokA]),
    ekranAltBaslik(T("a.listeler.yayindaGorunus")),
    onizleme.kutu,
    gorunusKutu,
    yeni ? null : sayimObsKarti(t),
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        t.ad = ad.value.trim().slice(0, 40);
        // Uyarı alanın altında (Z3-40); adım 0 ya da eksi sessizce 1 yapılmaz
        if (!t.ad) return adAlan.uyar(T("a.sayaclar.sayacaBirAdVer"));
        var yanlis = [basA, adimA, enAzA, enCokA].filter(function (a) { return !tamSayiMi(a.girdi); })[0];
        if (yanlis) return yanlis.uyar(T("a.sayaclar.sayilarTamSayiOlmali"));
        if (adim.value.trim() !== "" && +adim.value < 1) return adimA.uyar(T("a.sayaclar.adimEnAz1"));
        t.baslangic = +bas.value || 0; t.adim = Math.max(1, +adim.value || 1);
        t.enAz = enAz.value.trim() === "" ? null : +enAz.value; t.enCok = enCok.value.trim() === "" ? null : +enCok.value;
        if (t.enAz != null && t.enCok != null && t.enAz > t.enCok) return enCokA.uyar(T("a.sayaclar.enAzEnCoktan"));
        var liste = SAYIM_TANIM.slice(), i = liste.map(function (x) { return x.id; }).indexOf(t.id);
        if (i >= 0) liste[i] = t; else liste.push(t);
        sayimlariGonder(liste, function (hata) {
          if (hata) return;
          SAYIM_TANIM = liste; panelKapat(); sayimListesiCiz();
          kaydedildi(yeni ? T("a.sayaclar.sayacEklendi") : T("a.sayaclar.sayacKaydedildi"));
          if (sonra) sonra(t);
        });
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () { sayimSil(asil, panelKapat); } })])
  ]);
}
// Sayaç silme (satırdan ve pencereden): onay + Geri al (tanım döner, değer başlangıçtan başlar). Bağlı ilerleme çubuğu varsa
// adıyla uyarılır; çubuk kalır, "sayaç seç" durumuna düşer (Z7 13.12 not 22)
function sayimSil(asil, sonra) {
  var cubuklar = typeof CUBUK_TANIM !== "undefined" ? CUBUK_TANIM.filter(function (c) { return c.sayac === asil.id; }) : [];
  var mesaj = T("a.sayaclar.silMetin", { ad: asil.ad }) + (cubuklar.length ? " " + T("a.sayaclar.bagliCubukUyari", { adlar: cubuklar.map(function (c) { return c.ad; }).join(", ") }) : "");
  onayIste(T("a.sayaclar.sayaciSil"), mesaj, T("a.ayarPanelleri.sil"), function () {
    var once = SAYIM_TANIM.slice(), yer = once.indexOf(asil), liste = once.filter(function (x) { return x.id !== asil.id; });
    sayimlariGonder(liste, function (hata) {
      if (hata) return; SAYIM_TANIM = liste; if (sonra) sonra(); sayimListesiCiz();
      Parca.bildirim(T("a.duzenleyici.silindiAd", { ad: asil.ad }), { sure: 10000, geriAl: function () {
        if (SAYIM_TANIM.some(function (x) { return x.id === asil.id; })) return;
        var l = SAYIM_TANIM.slice(); l.splice(Math.min(Math.max(yer, 0), l.length), 0, asil);
        sayimlariGonder(l, function (h) { if (h) return; SAYIM_TANIM = l; sayimListesiCiz(); sayimCubuklariYenile(); });
      } });
    });
  });
}
// Sayacın yayın ekranını OBS'e koyma (Ekranlar'daki "OBS'e ekle" ile aynı: tarayıcı kaynağı, tam tuval, saydam)
function sayimObsKarti(t) {
  return obsEkleAlani({ url: "http://localhost:" + location.port + "/mevcut/sayac.html?ekran=sayac&sayac=" + encodeURIComponent(t.id),
    veri: { sayacId: t.id }, ad: T("a.sayaclar.obsKaynakAdi", { ad: t.ad }), kayit: "Sayaç OBS'e eklendi: " + t.ad });
}
