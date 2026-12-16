// Kullanıcının 13.12 gece gerçek programda bulduğu görünüş hataları (isler/kucuk-notlar.md; tiklama-senaryolar.cjs listesine ekler).
//   KN-1t telefon (360 dik): OBS → Sahneler kartında sahne kutuları içerik kadar yüksek (ekran boyu uzamaz) ve kart sağdan taşmaz,
//         yatay kaydırma gerekmez (beş sahneyle).
//   KN-2t telefon (360 dik): kısa bildirim üst çubuğun ve sekme çubuğunun üstüne binmez (Panel, Ayarlar, OBS).
//   KN-3 bilgisayar: zilin Bildirimler penceresi sol menü çubuğuna yapışmaz (arada en az --a2) ve alt kenarı çubuğun alt kenarıyla hizalı.
//   KN-4 bilgisayar: açık temalarda (Açık, Beyaz) sol menüdeki OBS bağlı yeşili çubuk zemininden en az 3, gri simgelerden en az 2 karşıtlıkta;
//         koyu temaların durum yeşili değişmez (görev yeşiliyle aynı).
//   KN-5 bilgisayar (Ayarlar, sayfa aşağı kaymış): zile basınca arkada hiçbir şey kıpırdamaz (sol çubuk, bir kart, kaydırma yeri); zile ikinci basış kapatır.
const { uyu } = require("./pencere-ortak.cjs");
const { aralikOlc } = require("./tiklama-yardimci.cjs");

const ORTAK = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [];
`;

async function kn1t(k, yer, g) {
  await k.olcu(360, g[1]); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
  const r = await k.js(`(async function () { ${ORTAK}
    for (var i = 0; i < 60 && !(typeof OBS !== "undefined" && OBS && OBS.sahneler && OBS.sahneler.length); i++) await u(100);
    if (!OBS || !OBS.sahneler || !OBS.sahneler.length) return { hata: ["sahte OBS'ten sahne gelmedi"] };
    var eski = { s: OBS.sahneler.slice(), k: Object.assign({}, OBS.sahneKimlik) };
    ["Başlıyor", "Sohbet sahnesi", "yonga ekranlar"].forEach(function (a, j) { if (OBS.sahneler.indexOf(a) < 0) { OBS.sahneler.push(a); OBS.sahneKimlik[a] = "kn-sahne-" + j; } });
    bolumAc("obs", true); obsCiz(); await u(500);
    var kap = document.getElementById("obsSahneler"), kart = kap.closest(".kart"), bolum = document.getElementById("bolum-obs");
    var kutular = [].filter.call(kap.querySelectorAll(".obs-sahne"), gor);
    if (kutular.length < 5) hata.push("Sahneler kartında 5 kutu yok (" + kutular.length + ")");
    var enYuksek = Math.max.apply(null, kutular.map(function (b) { return b.getBoundingClientRect().height; }));
    var sinir = 2 * parseFloat(getComputedStyle(kutular[0]).minHeight);
    if (enYuksek > sinir) hata.push("sahne kutusu çok uzun (" + Math.round(enYuksek) + " px > " + Math.round(sinir) + ")");
    if (kap.scrollWidth > kap.clientWidth + 1) hata.push("Sahneler yatay kayıyor (" + kap.scrollWidth + " > " + kap.clientWidth + ")");
    var sag = kart.getBoundingClientRect().right;
    kutular.forEach(function (b) { if (b.getBoundingClientRect().right > sag + 1) hata.push("kutu kartın sağından taşıyor: " + b.textContent.trim()); });
    if (bolum.scrollWidth > bolum.clientWidth + 1) hata.push("OBS bölümü yatay taşıyor");
    OBS.sahneler = eski.s; OBS.sahneKimlik = eski.k; obsCiz();
    bolumAc("deck", true);
    return { hata: hata }; })()`, 30000);
  await k.olcu(g[0], g[1]);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function kn2t(k, yer, g) {
  await k.olcu(360, g[1]); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
  const r = await k.js(`(async function () { ${ORTAK}
    for (var b of ["deck", "ayar", "obs"]) {
      bolumAc(b, true); await u(400);
      toast("Kısa bildirim denemesi"); await u(450);
      var t = [].filter.call(document.querySelectorAll(".toast"), gor).pop();
      if (!t) { hata.push(b + ": kısa bildirim görünmedi"); continue; }
      var tb = t.getBoundingClientRect();
      var ustler = [].filter.call(document.querySelectorAll("#bolum-" + b + " :is(.p-sekmeler, .ayar-sekme, [role=tablist]), .ust"), gor);
      ustler.forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.top > window.innerHeight / 3) return; // sadece üstteki çubuklar
        if (tb.top < r.bottom - 1 && tb.bottom > r.top + 1) hata.push(b + ": kısa bildirim " + (e.classList.contains("ust") ? "üst çubuğun" : "sekme çubuğunun") + " üstüne biniyor (" + Math.round(tb.top) + " < " + Math.round(r.bottom) + ")");
      });
      t.classList.remove("acik"); await u(300);
    }
    bolumAc("deck", true);
    return { hata: hata }; })()`, 30000);
  await k.olcu(g[0], g[1]);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function kn3(k) {
  const r = await k.js(`(async function () { ${ORTAK}
    if (typeof bildirimListesiAc !== "function" || !bildirimZili) return { hata: ["zil yok"] };
    bildirimEkle("uyari", "Bildirim penceresi denemesi"); bildirimListesiAc(); await u(300);
    var l = document.querySelector(".p-bildirim-liste"), m = bildirimZili.closest("nav");
    if (!gor(l) || !gor(m)) return { hata: ["Bildirimler penceresi ya da sol menü görünmüyor"] };
    var lr = l.getBoundingClientRect(), mr = m.getBoundingClientRect();
    var x = document.createElement("i"); x.style.width = "var(--a2)"; document.body.appendChild(x); var a2 = x.getBoundingClientRect().width; x.remove();
    var bosluk = lr.left - mr.right;
    var yer = innerWidth - mr.right >= lr.width + 2 * a2; // dar pencerede yana sığmaz: zilin üstünde açılır, zili örtmez
    var zr = bildirimZili.getBoundingClientRect();
    if (!yer && lr.bottom > zr.top + 1 && lr.left < zr.right - 1) hata.push("dar pencerede pencere zili örtüyor (ikinci basış kapatamaz)");
    if (yer && bosluk < a2 - 0.5) hata.push("pencere sol çubuğa yapışık (boşluk " + Math.round(bosluk) + " px < " + Math.round(a2) + ")");
    window.__kn3Yanda = yer; await u(0);
    if (yer && Math.abs(lr.bottom - mr.bottom) > 1) hata.push("pencerenin altı çubuğun altıyla hizasız (" + Math.round(lr.bottom) + " ≠ " + Math.round(mr.bottom) + ")");
    return { hata: hata }; })()`, 20000);
  // Ortak aralık ölçümü (açılan her yüzey bağlandığı öğeye --a2): yana sığdıysa çubuğa, sığmadıysa zile
  const ar = await aralikOlc(k, "Bildirimler penceresi", `document.querySelector(".p-bildirim-liste")`, `window.__kn3Yanda ? bildirimZili.closest("nav") : bildirimZili`);
  if (r && ar !== true) r.hata.push(ar);
  await k.js(`(function () { var l = document.querySelector(".p-bildirim-liste"); if (l) l.kapat(); BILDIRIMLER = BILDIRIMLER.filter(function (b) { return b.metin !== "Bildirim penceresi denemesi"; }); zilGuncelle(); return true; })()`);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function kn4(k) {
  const r = await k.js(`(async function () { ${ORTAK}
    var renkOlc = function (v) { var x = document.createElement("i"); x.style.color = v; document.body.appendChild(x); var c = getComputedStyle(x).color; x.remove(); return c; };
    var zeminOl = function (e) { for (; e; e = e.parentElement) { var b = getComputedStyle(e).backgroundColor; if (b && !/rgba\\(.*, 0\\)$/.test(b) && b !== "transparent") return b; } return renkOlc("var(--zemin)"); };
    var tema = zeminTemasi(), eskiBag = baglantiDurum;
    baglantiDurum = "bagli"; obsDurumSimgesi();
    for (var t of ["koyu", "oled", "gece", "acik", "beyaz", "sade"]) {
      localStorage.setItem(TEMA_ANAHTAR, t); zeminUygula(); temaUygula(); await u(600); // renk geçişi bitsin
      var acikTema = t === "acik" || t === "beyaz";
      if (!acikTema) { if (renkOlc("var(--durum-simge-iyi)") !== renkOlc("var(--gorev-basari)")) hata.push(t + ": koyu temanın durum yeşili değişmiş"); continue; }
      var b = [].find.call(document.querySelectorAll("nav.menu button.p-durum-simge.iyi"), gor);
      var gri = [].find.call(document.querySelectorAll("nav.menu button:not(.p-durum-simge):not(.secili):not(:hover)"), function (x) { return gor(x) && x.querySelector("svg"); });
      if (!b || !gri) { hata.push(t + ": menüde OBS durum simgesi ya da gri simge yok"); continue; }
      var sk = b.querySelector("svg .s-durum") || b.querySelector("svg > *"), yesil = getComputedStyle(sk).fill;
      var gs = gri.querySelector("svg > *"), griRenk = getComputedStyle(gs).stroke !== "none" ? getComputedStyle(gs).stroke : getComputedStyle(gs).fill;
      var kz = Parca.karsitlik(yesil, zeminOl(b)), kg = Parca.karsitlik(yesil, griRenk);
      if (kz < 3) hata.push(t + ": yeşil çubuk zemininden ayrışmıyor (" + kz.toFixed(2) + " < 3)");
      if (kg < 2) hata.push(t + ": yeşil gri simgelerden ayrışmıyor (" + kg.toFixed(2) + " < 2; " + yesil + " / " + griRenk + ")");
    }
    localStorage.setItem(TEMA_ANAHTAR, tema); zeminUygula(); temaUygula(); baglantiDurum = eskiBag; obsDurumSimgesi();
    return { hata: hata.slice(0, 8) }; })()`, 30000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

// Gerçek fare basışıyla (kullanıcının yolu: pointerdown + odak + click)
async function kn5(k, yer, g) {
  const neden = [];
  for (const boy of [g[1], 560]) {
  await k.olcu(g[0], boy); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
  const r = await kn5Tur(k);
  if (r !== true) neden.push(boy + " px yükseklik: " + r);
  }
  await k.olcu(g[0], g[1]);
  return neden.length ? neden.join(" || ") : true;
}
async function kn5Tur(k) {
  const hazir = await k.js(`(async function () { ${ORTAK}
    if (!bildirimZili) return { hata: ["zil yok"] };
    bolumAc("ayar", true); await u(400);
    var kp = (function () { var e = document.querySelector("#bolum-ayar"); for (; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return document.scrollingElement; })();
    kp.scrollTop = kp.scrollHeight; await u(300);
    var kart = [].find.call(document.querySelectorAll("#bolum-ayar .kart"), function (x) { var r = x.getBoundingClientRect(); return gor(x) && r.top > 0 && r.top < innerHeight; });
    window.__kn5 = { kp: kp, olc: function () { var n = document.querySelector("nav.menu").getBoundingClientRect(), c = kart ? kart.getBoundingClientRect() : { left: 0, top: 0 }, z = bildirimZili.getBoundingClientRect();
      return ["çubuk sol " + Math.round(n.left), "çubuk en " + Math.round(n.width), "kart sol " + Math.round(c.left), "kart üst " + Math.round(c.top), "zil üst " + Math.round(z.top), "kaydırma " + Math.round(kp.scrollTop), "sayfa kaydırma " + Math.round(document.scrollingElement.scrollTop) + "/" + Math.round(document.scrollingElement.scrollLeft), "uygulama kaydırma " + Math.round(document.querySelector(".uygulama").scrollTop) + "/" + Math.round(document.querySelector(".uygulama").scrollLeft), "çubuk kaydırma " + Math.round(document.querySelector("nav.menu").scrollTop)]; } };
    window.__kn5.once = window.__kn5.olc();
    var z = bildirimZili.getBoundingClientRect();
    return { hata: [], x: Math.round(z.left + z.width / 2), y: Math.round(z.top + z.height / 2) }; })()`, 20000);
  if (!hazir || hazir.hata.length) return hazir ? hazir.hata.join(" | ") : "ölçülemedi";
  await k.fareBas(hazir.x, hazir.y); await uyu(500);
  const ac = await k.js(`(function () { var hata = [], o = window.__kn5, s = o.olc();
    if (!document.querySelector(".p-bildirim-liste")) hata.push("zile basınca pencere açılmadı");
    o.once.forEach(function (x, i) { if (x !== s[i]) hata.push("pencere açılınca kıpırdadı: " + x + " → " + s[i].split(" ").pop()); });
    var z = bildirimZili.getBoundingClientRect(); return { hata: hata, x: Math.round(z.left + z.width / 2), y: Math.round(z.top + z.height / 2) }; })()`);
  await k.fareBas(ac.x, ac.y); await uyu(400);
  const kapa = await k.js(`(function () { var l = document.querySelector(".p-bildirim-liste"); if (l) l.kapat(); return !!l; })()`);
  const hata = ac.hata.concat(kapa ? ["zile ikinci basış pencereyi kapatmadı"] : []);
  return hata.length ? hata.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "KN-1t Telefon: OBS Sahneler kutuları içerik kadar, yatay taşma yok (360 dik)", cihaz: "telefon", birKez: true, calis: kn1t },
  { ad: "KN-2t Telefon: kısa bildirim üst çubuğa ve sekme çubuğuna binmez (360 dik)", cihaz: "telefon", birKez: true, calis: kn2t },
  { ad: "KN-3 Bilgisayar: Bildirimler penceresi sol çubuktan ayrık, altı çubukla hizalı", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kn3 },
  { ad: "KN-4 Bilgisayar: açık temalarda OBS bağlı yeşili gri simgelerden ayrışır", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kn4 },
  { ad: "KN-5 Bilgisayar: zile basınca arkada bir şey kıpırdamaz, ikinci basış kapatır", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kn5 },
] };
