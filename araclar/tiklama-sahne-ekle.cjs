// Z8 madde 5: Sahneler'den sahne ve kaynak ekleme (tiklama-senaryolar.cjs listesine ekler). Sahte OBS (salt okunur kip: değiştirme
// istekleri "tamam" der, hiçbir şey yazmaz); gerçek OBS'e dokunulmaz. Giden komutlar sayfada baglanti.komut sarılarak okunur, sonra geri konur.
//   SE-1  bilgisayar: OBS bölümü → "Sahne ekle" → küçük seçimde "Boş sahne" → ad penceresi → sahneEkle gider, kısa bildirim; İçindekiler → "Kaynak ekle" → pencere
//         "Yayın ekranı" seçili açılır, listede programın ekranları (ses efekti yok) → Onayla → sahneyeEkranEkle (tür + kimlik) gider.
//   SE-1t telefon (360 dik): sahnenin altında kaynak listesi ve "Kaynak ekle" görünür, karttan taşmaz; "Sahne ekle" sahne listesinin altında
//         tam satır; Kaynak ekle penceresi ekrana sığar; bölüm yatay taşmaz.
//   SE-2  bilgisayar: Kaynak ekle penceresi OBS'teki gibi (Z8): motorun penceresiyle açılır (tam ekran sayfa değil, boyu içeriği kadar);
//         Var olan kaynak türe göre gruplu ve simgeli, sahneler en altta "Başka bir sahne"de, seçili sahne yok; Yeni kaynakta tür seçilince
//         OBS'in listesi sorulur (ekran, kamera, pencere), seçilenin adı önerilir, kapalı aygıt seçilemez; seçimsiz türde sadece ad;
//         Onayla → kaynakEkle seçimiyle gider; pencere kapanınca hatırlanan pencerelerden çıkar.
//   SE-3  bilgisayar: Kaynak ayarları da motorun penceresiyle (14.12, Z9 C-3): tam ekran eski düzen (.ayar-menu) yok, pencere ekrandan
//         küçük, çarpılı; OBS'ten okunan ad ve bütün ayarlar içinde (ad + 6 alan, gelişmiş ayarlar motorun okuyla); açıkken hatırlanır; değişiklik varken Esc önce sorar; Onayla →
//         kaynakAyarKaydet yeni adla gider, pencere kapanır ve hatırlanandan çıkar.
//   SE-4  bilgisayar (KD S5, karar 14.12): sahne şablonları OBS'in içinde. Yayın'ın altında "Sahneler" yok; "Sahne ekle" →
//         küçük seçim (Boş sahne / Şablondan); "Şablondan" → motorun geniş penceresi (çarpılı, ekrandan küçük): hazır şablonlar + Şablonlarım;
//         hazıra basınca liste kapanır, OBS'e gönderme penceresi açılır; "Kendi şablonunu yap" tuvali listenin üstünde geniş pencerede,
//         Esc tuvali kapatır, liste kalır; Esc listeyi kapatır; dzBolumAc("sahneler") (eski yol) OBS'i ve pencereyi açar; OBS bağlı değilken
//         OBS sayfasında "Sahne şablonları" yolu var ve pencere Şablonlarım'la açılır (hazırların yerinde "OBS bağlı değil").
// TIKLAMA_RESIM verilirse OBS bölümünün ve Kaynak ekle penceresinin bilgisayar ekranının görüntüsü o klasöre yazılır (sahne-ekle-<bolum|pencere>-<en>-<tema>.png).
const fs = require("node:fs");
const path = require("node:path");
const { uyu } = require("./pencere-ortak.cjs");

const ORTAK = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var dugme = function (kap, yazi) { return [].filter.call(document.querySelectorAll(kap + " .dugme"), function (b) { return gor(b) && (b.textContent.indexOf(yazi) >= 0 || b.getAttribute("data-ipucu") === yazi); })[0]; };
  var ustKatman = function () { return [].filter.call(document.querySelectorAll("#katman > *, .perde, .p-perde"), gor).pop(); };
  var hata = [];
`;
// Sayfada: OBS bölümünü aç, sahneler gelene kadar bekle, giden komutları kaydet
const HAZIRLA = `(async function () { ${ORTAK}
  for (var i = 0; i < 80 && !(typeof OBS !== "undefined" && OBS && OBS.sahneler && OBS.sahneler.length); i++) await u(100);
  if (!OBS || !OBS.sahneler || !OBS.sahneler.length) return { hata: ["sahte OBS'ten sahne gelmedi"] };
  if (!tanimYazar()) return { hata: ["bu cihaz tanım yazamıyor (bilgisayar ya da Sahip olmalı)"] };
  window.__se = []; window.__seEski = baglanti.komut;
  baglanti.komut = function (t, v) { window.__se.push([t, JSON.parse(JSON.stringify(v || {}))]); return window.__seEski.apply(this, arguments); };
  bolumAc("obs", true); obsCiz(); await u(400);
  return { hata: [] }; })()`;
const BIRAK = `(function () { if (window.__seEski) baglanti.komut = window.__seEski; window.__seEski = null; bolumAc("deck", true); return true; })()`;
const gitti = (tur) => `(window.__se || []).filter(function (x) { return x[0] === ${JSON.stringify(tur)}; }).pop() || null`;

async function bekle(k, ifade, ms = 6000) {
  const son = Date.now() + ms;
  for (;;) { const r = await k.js(`(function () { try { return ${ifade}; } catch (e) { return null; } })()`); if (r) return r; if (Date.now() > son) return null; await uyu(100); }
}

async function resim(k, g, ad, l) {
  const RESIM = process.env.TIKLAMA_RESIM || "";
  if (!RESIM || !g || g[0] < 1366) return;
  try {
    fs.mkdirSync(RESIM, { recursive: true }); await uyu(300);
    const c = await k.durum().p.cdp("Page.captureScreenshot", { format: "png" }, 8000);
    const tema = await k.js("document.documentElement.getAttribute('data-tema') || 'koyu'");
    fs.writeFileSync(path.join(RESIM, `sahne-ekle-${ad}-${g[0]}-${tema}.png`), Buffer.from(c.data, "base64"));
  } catch (h) { l.push("görüntü alınamadı: " + h.message); }
}

async function se1(k, yer, g) {
  const l = [];
  const h = await k.js(HAZIRLA, 20000);
  if (!h || h.hata.length) { await k.js(BIRAK); return h ? h.hata.join(" | ") : "hazırlanamadı"; }
  try {
    // 1) Sahne ekle
    const t1 = await k.tikla(`$[].filter.call(document.querySelectorAll("#obsSahneler .dugme"), function (b) { return b.textContent.indexOf(T("a.obs.sahneEkle")) >= 0; })[0]`);
    if (t1 !== "tamam") return "\"Sahne ekle\" düğmesine basılamadı: " + t1;
    const tb = await k.tikla(`$[].filter.call(document.querySelectorAll(".dz-menu button"), function (b) { return b.getClientRects().length && b.textContent.indexOf(T("a.obs.bosSahne")) >= 0; })[0]`);
    if (tb !== "tamam") return "\"Sahne ekle\" seçiminde \"Boş sahne\"ye basılamadı: " + tb;
    const girdi = await bekle(k, `(function () { var g = document.querySelector(".ad-kutu input"); return g && g.getClientRects().length ? g.value : null; })()`);
    if (!girdi) return "Sahne ekle: ad penceresi açılmadı";
    if (!/\S/.test(girdi)) l.push("ad penceresinde önerilen ad yok");
    await k.js(`(function () { var g = document.querySelector(".ad-kutu input"); g.value = "SE Deneme"; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    const t2 = await k.tikla(`$[].filter.call(document.querySelectorAll(".ad-kutu .dugme.ana"), function (b) { return b.getClientRects().length > 0; }).pop()`);
    if (t2 !== "tamam") l.push("ad penceresinde Tamam'a basılamadı: " + t2);
    const g1 = await bekle(k, gitti("sahneEkle"));
    if (!g1 || g1[1].ad !== "SE Deneme") l.push("sahneEkle komutu gitmedi ya da ad yanlış: " + JSON.stringify(g1));
    const b1 = await bekle(k, `[].some.call(document.querySelectorAll(".toast"), function (t) { return t.textContent.indexOf(T("a.obs.sahneEklendi", { ad: "SE Deneme" })) >= 0; })`);
    if (!b1) l.push("\"sahnesi eklendi\" kısa bildirimi görünmedi");
    if (await k.js(`!!document.querySelector(".ad-kutu")`)) l.push("ad penceresi kapanmadı");
    // 2) Kaynak ekle → Yayın ekranı
    await uyu(300);
    await resim(k, g, "bolum", l);
    const t3 = await k.tikla(`$[].filter.call(document.querySelectorAll("#obsIcerik .dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.kaynakEkle")) >= 0; })[0]`);
    if (t3 !== "tamam") return l.concat("\"Kaynak ekle\" düğmesine basılamadı: " + t3).join(" | ");
    const sec = await bekle(k, `(function () { var s = [].filter.call(document.querySelectorAll("select"), function (x) { return x.getClientRects().length && x.options.length && x.closest(".kart") && x.closest(".kart").previousElementSibling; })
      .filter(function (x) { var a = x.closest(".alan"); return a && a.textContent.indexOf(T("a.ayarMenusu.hangiEkran")) >= 0; })[0];
      return s ? [].map.call(s.options, function (o) { return o.textContent; }) : null; })()`, 8000);
    if (!sec) return l.concat("Kaynak ekle: \"Yayın ekranı\" seçili açılmadı ya da ekran listesi boş").join(" | ");
    if (sec.some((x) => /ses efekti/i.test(x))) l.push("ekran listesinde ses efekti var");
    await resim(k, g, "pencere", l);
    const g2o = await k.js(gitti("ekranSecenekleri"));
    if (!g2o || !g2o[1].dil) l.push("ekran listesi dil bilgisiyle istenmedi");
    const t4 = await k.tikla(`$[].filter.call(document.querySelectorAll(".dugme.ana"), function (b) { return b.getClientRects().length > 0 && b.textContent.indexOf(T("a.ayarMenusu.onaylaVeEkle")) >= 0; }).pop()`);
    if (t4 !== "tamam") l.push("\"Onayla ve ekle\"ye basılamadı: " + t4);
    const g2 = await bekle(k, gitti("sahneyeEkranEkle"));
    if (!g2 || !g2[1].sahneUuid || !g2[1].tur || !g2[1].kimlik || g2[1].url || g2[1].ad) l.push("sahneyeEkranEkle komutu gitmedi ya da alanları yanlış: " + JSON.stringify(g2));
    const b2 = await bekle(k, `[].some.call(document.querySelectorAll(".toast"), function (t) { return /yongastream/.test(t.textContent); })`);
    if (!b2) l.push("ekran eklenince kısa bildirim görünmedi");
  } finally { await k.js(BIRAK); }
  return l.length ? l.join(" | ") : true;
}

async function se2(k, yer, g) {
  const l = [];
  const h = await k.js(HAZIRLA, 20000);
  if (!h || h.hata.length) { await k.js(BIRAK); return h ? h.hata.join(" | ") : "hazırlanamadı"; }
  const ALAN = `var alanSec = function (etiket) { var a = [].filter.call(document.querySelectorAll(".p-pencere .alan"), function (x) { return gor(x) && x.textContent.indexOf(etiket) >= 0 && x.querySelector("select"); })[0]; return a ? a.querySelector("select") : null; };
    var adGirdi = function () { return [].filter.call(document.querySelectorAll(".p-pencere .alan"), function (x) { return gor(x) && x.textContent.indexOf(T("a.ayarMenusu.adi")) === 0; }).map(function (x) { return x.querySelector("input"); })[0]; };`;
  const turSec = async (tur) => k.js(`(function () { ${ORTAK} ${ALAN} var s = alanSec(T("a.ayarMenusu.turu")); if (!s) return false; s.value = ${JSON.stringify(tur)}; s.dispatchEvent(new Event("change")); return s.value === ${JSON.stringify(tur)}; })()`);
  const asil = (etiket) => bekle(k, `(function () { ${ORTAK} ${ALAN} var s = alanSec(${etiket}); if (!s || !s.options.length) return null; var a = adGirdi();
    return { secenek: [].map.call(s.options, function (o) { return [o.textContent, o.disabled]; }), ad: a ? a.value : "" }; })()`, 6000);
  try {
    const t1 = await k.tikla(`$[].filter.call(document.querySelectorAll("#obsIcerik .dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.kaynakEkle")) >= 0; })[0]`);
    if (t1 !== "tamam") return "\"Kaynak ekle\" düğmesine basılamadı: " + t1;
    // 1) Motorun penceresi: ayar menüsünün tam ekran sayfası değil; boyu içeriği kadar, arkada program görünür
    const p = await bekle(k, `(function () { var k = [].filter.call(document.querySelectorAll(".onay-perde .p-pencere"), function (x) { return x.getClientRects().length && x.textContent.indexOf(T("a.ayarMenusu.onaylaVeEkle")) >= 0; })[0];
      if (!k || k.querySelector(".yukleniyor, .p-yukleniyor")) return null; var r = k.getBoundingClientRect(); return { en: r.width, boy: r.height, ic: innerWidth, ib: innerHeight, eski: !!document.querySelector(".ayar-menu") }; })()`, 8000);
    if (!p) return "Kaynak ekle motorun penceresiyle açılmadı";
    if (p.eski) l.push("eski tam ekran sayfa (ayar-menu) da açık");
    if (p.ic >= 1000 && p.en > p.ic * 0.7) l.push(`pencere bütün ekranı kaplıyor (en ${Math.round(p.en)} / ${p.ic})`);
    if (p.boy > p.ib - 10) l.push(`pencere ekrandan uzun (${Math.round(p.boy)} / ${p.ib})`);
    // 2) Var olan kaynak: gruplu ve simgeli; sahneler en altta ayrı başlıkta, seçili sahne yok, geçiş yok
    const t2 = await k.tikla(`$[].filter.call(document.querySelectorAll(".p-pencere .segment button, .p-pencere .segment .dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.varOlanKaynak")) >= 0; })[0]`);
    if (t2 !== "tamam") l.push("\"Var olan kaynak\"a basılamadı: " + t2);
    else {
      const v = await k.js(`(function () { ${ORTAK} var ac = [].filter.call(document.querySelectorAll(".p-pencere .ks-liste > .p-acilir"), gor);
        var secili = (Object.keys(OBS.sahneKimlik || {}).filter(function (a) { return OBS.sahneKimlik[a] === obsSecili; })[0]) || "";
        var adlar = [].map.call(document.querySelectorAll(".p-pencere .ks-liste .p-satir-ad b"), function (b) { return b.textContent; });
        return { grup: ac.length, son: ac.length ? ac[ac.length - 1].querySelector("b").textContent : "", simgesiz: [].filter.call(document.querySelectorAll(".p-pencere .ks-liste .p-satir"), function (s) { return !s.querySelector(".p-satir-on"); }).length,
          seciliVar: adlar.indexOf(secili) >= 0, gecis: adlar.filter(function (a) { return (OBS.gecisler || []).indexOf(a) >= 0; }) }; })()`);
      if (!v || v.grup < 2) l.push("var olan kaynaklar türe göre gruplanmamış: " + JSON.stringify(v));
      else {
        if (v.son !== await k.js(`T("a.kaynakEkle.baskaSahne")`)) l.push("sahneler en altta \"Başka bir sahne\" başlığında değil: " + v.son);
        if (v.simgesiz) l.push(v.simgesiz + " satırda tür simgesi yok");
        if (v.seciliVar) l.push("seçili sahnenin kendisi listede");
        if (v.gecis.length) l.push("sahne geçişi listede: " + v.gecis.join(", "));
      }
    }
    // 3) Yeni kaynak: tür seçilince asıl seçim OBS'in listesinden, ad önerilir
    const t3 = await k.tikla(`$[].filter.call(document.querySelectorAll(".p-pencere .segment button, .p-pencere .segment .dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.yeniKaynak")) >= 0; })[0]`);
    if (t3 !== "tamam") return l.concat("\"Yeni kaynak\"a basılamadı: " + t3).join(" | ");
    for (const [tur, etiket, beklenen, kapali] of [["monitor_capture", "a.kaynakEkle.hangiMonitor", "Ekran 1", false], ["dshow_input", "a.kaynakEkle.hangiKamera", "USB Kamera", true], ["window_capture", "a.kaynakEkle.hangiPencere", "Deneme Oyunu", false]]) {
      if (!(await turSec(tur))) { l.push(tur + " türü seçilemedi"); continue; }
      const a = await asil(`T("${etiket}")`);
      if (!a) { l.push(tur + ": asıl seçim (" + etiket + ") OBS'in listesiyle gelmedi"); continue; }
      if (a.ad.indexOf(beklenen) !== 0) l.push(tur + ": önerilen ad seçilenin adı değil: " + a.ad);
      if (kapali && !a.secenek.some((x) => x[1])) l.push(tur + ": kapalı aygıt seçilebilir görünüyor");
    }
    const sec = await k.js(`(window.__se || []).filter(function (x) { return x[0] === "kaynakSecenekleri"; }).map(function (x) { return x[1].tur; })`);
    if (!sec || sec.length < 3) l.push("kaynakSecenekleri her türde istenmedi: " + JSON.stringify(sec));
    await turSec("browser_source"); await uyu(600);
    const bs = await k.js(`(function () { ${ORTAK} ${ALAN} var a = adGirdi(); return { asil: [].filter.call(document.querySelectorAll(".p-pencere .alan select"), gor).length, ad: a ? a.value : "" }; })()`);
    if (!bs || bs.asil !== 1) l.push("seçimsiz türde (tarayıcı) fazladan seçim alanı var: " + JSON.stringify(bs));
    else if (bs.ad !== await k.js(`obsTur("browser_source")[1]`)) l.push("seçimsiz türde ad tür adı değil: " + bs.ad);
    await turSec("window_capture"); await asil(`T("a.kaynakEkle.hangiPencere")`);
    await resim(k, g, "yeni-kaynak", l);
    const t4 = await k.tikla(`$[].filter.call(document.querySelectorAll(".p-pencere .dugme.ana"), function (b) { return b.getClientRects().length > 0 && b.textContent.indexOf(T("a.ayarMenusu.onaylaVeEkle")) >= 0; }).pop()`);
    if (t4 !== "tamam") l.push("\"Onayla ve ekle\"ye basılamadı: " + t4);
    const g4 = await bekle(k, gitti("kaynakEkle"));
    if (!g4 || g4[1].tur !== "window_capture" || !g4[1].secim || g4[1].secim.alan !== "window" || !/oyun\.exe/.test(g4[1].secim.deger) || g4[1].ad !== "Deneme Oyunu")
      l.push("kaynakEkle seçimiyle gitmedi: " + JSON.stringify(g4));
    await uyu(500);
    const kalan = await k.js(`({ pencere: [].some.call(document.querySelectorAll(".onay-perde .p-pencere"), function (x) { return x.getClientRects().length && x.textContent.indexOf(T("a.ayarMenusu.onaylaVeEkle")) >= 0; }),
      hatira: acikPencereler().some(function (x) { return x.m === "kaynakEkle"; }) })`);
    if (kalan && kalan.pencere) l.push("Onayla'dan sonra pencere kapanmadı");
    if (kalan && kalan.hatira) l.push("kapanan pencere hatırlanan pencerelerde kaldı");
    // Ardından açılan kaynak ayarları penceresini kapat
    await k.tikla(`$[].filter.call(document.querySelectorAll(".kaynak-ayar-pencere .dugme"), function (b) { return b.getClientRects().length && b.textContent.indexOf(T("a.ayarMenusu.vazgec")) >= 0; }).pop()`);
  } finally { await k.js(BIRAK); }
  return l.length ? l.join(" | ") : true;
}

async function se3(k, yer, g) {
  const l = [];
  const h = await k.js(HAZIRLA, 20000);
  if (!h || h.hata.length) { await k.js(BIRAK); return h ? h.hata.join(" | ") : "hazırlanamadı"; }
  try {
    const uuid = await k.js(`(function () { var x = null; Object.keys(OBS.sahneIcerik || {}).some(function (u) { return (OBS.sahneIcerik[u] || []).some(function (o) {
      if (o.kaynakUuid && o.tur !== "grup" && o.tur !== "OBS_SOURCE_TYPE_SCENE") { x = o; return true; } return false; }); });
      if (!x) return null;
      // Sahte OBS salt okunur kipte ayar vermez: OBS'in cevabı burada tarayıcı kaynağı gibi verilir (her alan türü: yazı, sayı, aç/kapa, gelişmiş)
      var es = baglanti.komut; baglanti.komut = function (t, v) {
        if (t === "kaynakOzellik") { baglanti.komut = es; return Promise.resolve({ ms: 1, ad: "SE Tarayıcı", tur: "browser_source", listeler: {},
          ayar: { url: "https://ornek.com", width: 800, height: 600, shutdown: true, reroute_audio: false, fps_custom: false, webpage_control_level: 1, css: "body {}" } }); }
        return es.apply(this, arguments); };
      kaynakAyarPenceresi(x.kaynakUuid); return x.kaynakUuid; })()`);
    if (!uuid) return "sahte OBS'te ayarı açılacak kaynak yok";
    const dolu = await bekle(k, `(function () { var p = document.querySelector(".onay-perde .p-pencere.kaynak-ayar-pencere"); return p && p.querySelector(".kart .alan input") ? true : null; })()`, 8000);
    if (!dolu) l.push("kaynak ayarları motorun penceresinde açılmadı ya da OBS'ten okunan ayarlar gelmedi");
    const o = await k.js(`(function () { var p = document.querySelector(".kaynak-ayar-pencere"), r = p ? p.getBoundingClientRect() : null, q = p || document.querySelector(".ayar-menu");
      return { eski: [].some.call(document.querySelectorAll(".ayar-menu"), function (x) { return x.getClientRects().length > 0; }), pencere: !!p,
        w: r && Math.round(r.width), h: r && Math.round(r.height), iw: innerWidth, ih: innerHeight, alan: q ? q.querySelectorAll(".alan, .onay").length : 0,
        carpi: !!(p && p.querySelector(".p-kapat")), gelismis: !!(p && p.querySelector("details > summary > .p-acilir-ok")), hatira: acikPencereler().some(function (x) { return x.m === "kaynakAyar"; }) }; })()`);
    if (!o) return "ölçülemedi";
    if (o.eski) l.push("eski tam ekran düzen (.ayar-menu) açık");
    if (o.pencere && (o.w >= o.iw * 0.9 || o.h > o.ih)) l.push("pencere ekran boyunda: " + JSON.stringify(o));
    if (o.pencere && (o.alan < 7 || !o.carpi || !o.gelismis)) l.push("pencerede ad/ayar alanları ya da çarpı yok: " + JSON.stringify(o));
    if (!o.hatira) l.push("açık kaynak ayarları hatırlanan pencerelerde değil");
    k.adim("SE-3 ölçüm " + JSON.stringify(o), !o.eski && o.pencere);
    await resim(k, g, "kaynak-ayar", l);
    if (o.pencere) {
      await k.js(`(function () { var g = document.querySelector(".kaynak-ayar-pencere .kart .alan input"); g.value = g.value + " 2"; g.dispatchEvent(new Event("input", { bubbles: true })); g.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
      await k.esc(); await uyu(300);
      const sor = await k.js(`!!document.querySelector(".kaynak-ayar-pencere") && [].some.call(document.querySelectorAll(".onay-perde"), function (x) { return x.getClientRects().length && x.textContent.indexOf(T("a.parcalar.kaydedilmemisDegisiklik")) >= 0; })`);
      if (!sor) l.push("değişiklik varken Esc sormadan kapattı");
      else { await k.esc(); await uyu(300); }
      const t = await k.tikla(`$[].filter.call(document.querySelectorAll(".kaynak-ayar-pencere .dugme.ana"), function (b) { return b.getClientRects().length > 0 && b.textContent.indexOf(T("a.ayarMenusu.onaylaVeGonder")) >= 0; }).pop()`);
      if (t !== "tamam") l.push("\"Onayla ve gönder\"e basılamadı: " + t);
      const gd = await bekle(k, gitti("kaynakAyarKaydet"));
      if (!gd || gd[1].kaynakUuid !== uuid || !/ 2$/.test(gd[1].ad || "")) l.push("kaynakAyarKaydet yeni adla gitmedi: " + JSON.stringify(gd));
      await uyu(400);
      const kalan = await k.js(`({ pencere: !!document.querySelector(".kaynak-ayar-pencere"), hatira: acikPencereler().some(function (x) { return x.m === "kaynakAyar"; }) })`);
      if (kalan.pencere) l.push("Onayla'dan sonra pencere kapanmadı");
      if (kalan.hatira) l.push("kapanan pencere hatırlanan pencerelerde kaldı");
    }
  } finally { await k.js(`[].forEach.call(document.querySelectorAll(".kaynak-ayar-pencere, .ayar-menu"), function (p) { (p.closest(".onay-perde") || p).remove(); }); true`); await k.js(BIRAK); }
  return l.length ? l.join(" | ") : true;
}

async function se1t(k, yer, g) {
  await k.olcu(360, g[1]); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
  const h = await k.js(HAZIRLA, 20000);
  let sonuc;
  if (!h || h.hata.length) sonuc = h ? h.hata.join(" | ") : "hazırlanamadı";
  else {
    const r = await k.js(`(async function () { ${ORTAK}
      var bolum = document.getElementById("bolum-obs"), kap = document.getElementById("obsSahneler");
      var sd = dugme("#obsSahneler", T("a.obs.sahneEkle"));
      if (!sd) hata.push("\\"Sahne ekle\\" görünmüyor");
      else { var kr = kap.getBoundingClientRect(), r = sd.getBoundingClientRect(); if (r.right > kr.right + 1 || r.left < kr.left - 1) hata.push("\\"Sahne ekle\\" sahne kartından taşıyor"); }
      var ic = [].filter.call(document.querySelectorAll("#obsIcerik .kart"), gor).filter(function (x) { return x.querySelector("h2"); })[0];
      if (!ic) hata.push("İçindekiler kartı görünmüyor");
      else {
        var ir = ic.getBoundingClientRect();
        var ogeler = [].filter.call(ic.querySelectorAll(".obs-oge"), gor);
        if (!ogeler.length) hata.push("sahnenin kaynak listesi görünmüyor");
        ogeler.forEach(function (o) { var r = o.getBoundingClientRect(); if (r.right > ir.right + 1) hata.push("kaynak satırı karttan taşıyor: " + o.textContent.trim().slice(0, 20)); });
        var kd = dugme("#obsIcerik", T("a.ayarMenusu.kaynakEkle"));
        if (!kd) hata.push("\\"Kaynak ekle\\" görünmüyor");
        else { var r2 = kd.getBoundingClientRect(); if (r2.right > ir.right + 1) hata.push("\\"Kaynak ekle\\" karttan taşıyor"); if (r2.height < 30) hata.push("\\"Kaynak ekle\\" dokunmak için küçük"); }
      }
      if (bolum.scrollWidth > bolum.clientWidth + 1) hata.push("OBS bölümü yatay taşıyor (" + bolum.scrollWidth + " > " + bolum.clientWidth + ")");
      return { hata: hata }; })()`, 20000);
    const l = r ? r.hata : ["ölçülemedi"];
    if (r && !r.hata.some((x) => /Kaynak ekle/.test(x))) {
      const t = await k.tikla(`$[].filter.call(document.querySelectorAll("#obsIcerik .dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.kaynakEkle")) >= 0; })[0]`);
      if (t !== "tamam") l.push("telefonda \"Kaynak ekle\"ye basılamadı: " + t);
      else {
        const acik = await bekle(k, `[].filter.call(document.querySelectorAll(".dugme.ana"), function (b) { return b.getClientRects().length > 0 && b.textContent.indexOf(T("a.ayarMenusu.onaylaVeEkle")) >= 0; }).length > 0`, 8000);
        if (!acik) l.push("telefonda Kaynak ekle penceresi açılmadı");
        else {
          const tas = await k.js(`(function () { var t = []; [].forEach.call(document.querySelectorAll(".ayar-menu *, .p-pencere *"), function (e) { if (!e.getClientRects().length) return; var r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 && r.width > 4) t.push((e.className || e.tagName) + ""); }); return t.slice(0, 3); })()`);
          if (tas && tas.length) l.push("Kaynak ekle penceresi ekrandan taşıyor: " + tas.join(", "));
          await k.esc(); await uyu(300);
        }
      }
    }
    sonuc = l.length ? l.join(" | ") : true;
  }
  await k.js(BIRAK);
  await k.olcu(g[0], g[1]);
  return sonuc;
}

async function se4(k, yer, g) {
  const l = [];
  const h = await k.js(HAZIRLA, 20000);
  if (!h || h.hata.length) { await k.js(BIRAK); return h ? h.hata.join(" | ") : "hazırlanamadı"; }
  const LISTE = `document.querySelector(".onay-perde .p-pencere.sahne-sablon-pencere")`, TUVAL = `document.querySelector(".onay-perde .p-pencere.sahne-tuval-pencere")`;
  const olc = (ifade) => k.js(`(function () { var p = ${ifade}; if (!p || !p.getClientRects().length) return null; var r = p.getBoundingClientRect();
    return { en: Math.round(r.width), boy: Math.round(r.height), ic: innerWidth, ib: innerHeight, genis: p.classList.contains("prog-kutu"), carpi: !!p.querySelector(".p-pencere-bas .p-kapat") }; })()`);
  const pencereIyi = (o, ad) => { if (!o) return l.push(ad + " açılmadı"); if (!o.genis || !o.carpi) l.push(ad + " motorun geniş/çarpılı penceresi değil: " + JSON.stringify(o));
    if (o.en >= o.ic * 0.9 || o.boy > o.ib) l.push(ad + " ekran boyunda: " + JSON.stringify(o)); };
  try {
    // 1) Yan listede Sahneler yok
    if (await k.js(`MENU_BASLIKLARI.some(function (m) { return m.alt && m.alt(true).some(function (a) { return a.dz === "sahneler"; }); })`)) l.push("sol menüde hâlâ \"Sahneler\" var");
    // 2) Sahne ekle → küçük seçim
    const t1 = await k.tikla(`$[].filter.call(document.querySelectorAll("#obsSahneler .dugme"), function (b) { return b.textContent.indexOf(T("a.obs.sahneEkle")) >= 0; })[0]`);
    if (t1 !== "tamam") return "\"Sahne ekle\" düğmesine basılamadı: " + t1;
    const m = await bekle(k, `(function () { var m = [].filter.call(document.querySelectorAll(".dz-menu"), function (x) { return x.getClientRects().length; })[0]; return m ? [].map.call(m.querySelectorAll("button"), function (b) { return b.textContent; }) : null; })()`, 3000);
    if (!m || m.length !== 2 || m[0] !== await k.js(`T("a.obs.bosSahne")`) || m[1] !== await k.js(`T("a.obs.sablondan")`)) l.push("küçük seçim Boş sahne / Şablondan değil: " + JSON.stringify(m));
    const t2 = await k.tikla(`$[].filter.call(document.querySelectorAll(".dz-menu button"), function (b) { return b.getClientRects().length && b.textContent.indexOf(T("a.obs.sablondan")) >= 0; })[0]`);
    if (t2 !== "tamam") return l.concat("\"Şablondan\"a basılamadı: " + t2).join(" | ");
    // 3) Liste penceresi: hazırlar + Şablonlarım
    const hz = await bekle(k, `(function () { var p = ${LISTE}; return p && p.querySelectorAll("#sahneHazirlari .p-duzen").length ? p.querySelectorAll("#sahneHazirlari .p-duzen").length : null; })()`, 12000);
    if (!hz) l.push("şablon penceresinde hazır şablonlar gelmedi");
    pencereIyi(await olc(LISTE), "şablon penceresi");
    await resim(k, g, "sablon-pencere", l);
    // 4) Kendi şablonunu yap: tuval listenin üstünde, Esc tuvali kapatır, liste kalır
    const t3 = await k.tikla(`$[].filter.call(document.querySelectorAll("#sahneSablonlarim .dugme"), function (b) { return (b.getAttribute("data-ipucu") || b.textContent.trim()) === T("a.sahneler.kendiSablonunuYap"); })[0]`);
    if (t3 !== "tamam") l.push("\"Kendi şablonunu yap\"a basılamadı: " + t3);
    else {
      const tv = await bekle(k, `!!((${TUVAL}) && (${TUVAL}).querySelector(".p-tuv"))`, 4000);
      if (!tv) l.push("tuval pencerede açılmadı");
      else {
        pencereIyi(await olc(TUVAL), "tuval penceresi");
        await resim(k, g, "tuval-pencere", l);
        await k.esc(); await uyu(300);
        const s = await k.js(`({ tuval: !!(${TUVAL}), liste: !!(${LISTE}) })`);
        if (s.tuval || !s.liste) l.push("Esc tuvali kapatıp listeyi bırakmadı: " + JSON.stringify(s));
      }
    }
    // 5) Hazıra basınca liste kapanır, OBS'e gönderme penceresi (yan panel) açılır
    const t4 = await k.tikla(`$document.querySelector("#sahneHazirlari .p-duzen")`);
    const gp = t4 === "tamam" && await bekle(k, `document.querySelector("#katman .panel") && document.querySelectorAll("#katman .panel select").length > 0`, 4000);
    if (!gp) l.push("hazır şablona basınca OBS'e gönderme penceresi açılmadı: " + t4);
    if (await k.js(`!!(${LISTE})`)) l.push("hazır şablona basınca liste penceresi kapanmadı");
    await k.js(`panelKapat(); true`);
    // 6) Eski yol: dzBolumAc("sahneler") → OBS + pencere
    await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("sahneler"); return true; })()`); await uyu(300);
    const e = await k.js(`({ bolum: aktifBolum, pencere: !!(${LISTE}) })`);
    if (e.bolum !== "obs" || !e.pencere) l.push("eski Sahneler yolu OBS'e ve pencereye düşmedi: " + JSON.stringify(e));
    await k.esc(); await uyu(300);
    if (await k.js(`!!(${LISTE})`)) l.push("Esc şablon penceresini kapatmadı");
    // 7) OBS bağlı değilken: OBS sayfasında şablon yolu, pencerede Şablonlarım
    const b = await k.js(`(function () { window.__seBD = baglantiDurum; baglantiDurum = "kopuk"; obsCiz();
      var d = [].filter.call(document.querySelectorAll("#obsIcerik .p-durum .dugme"), function (x) { return x.getClientRects().length && x.textContent.indexOf(T("a.ayarlar.sahneSablonlari")) >= 0; })[0];
      if (!d) return null; d.click(); var p = ${LISTE};
      return p ? { sablonlarim: !!p.querySelector("#sahneSablonlarim .dugme"), durum: !!p.querySelector("#sahneHazirlari .p-durum") } : { pencere: false }; })()`);
    if (!b) l.push("OBS bağlı değilken OBS sayfasında \"Sahne şablonları\" yolu yok");
    else if (!b.sablonlarim || !b.durum) l.push("OBS bağlı değilken şablon penceresi beklenen gibi değil: " + JSON.stringify(b));
    k.adim("SE-4 şablonlar OBS'in içinde", !l.length, JSON.stringify({ hazir: hz, obsYok: b }));
  } finally {
    await k.js(`(function () { try { sahnePencereKapat(); [].forEach.call(document.querySelectorAll(".sahne-tuval-pencere"), function (p) { var d = p.closest(".onay-perde"); if (d && d.kapat) d.kapat(); }); panelKapat(); } catch (x) {}
      if (window.__seBD) { baglantiDurum = window.__seBD; window.__seBD = null; } obsCiz(); return true; })()`);
    await k.js(BIRAK);
  }
  return l.length ? l.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "SE-1 Bilgisayar: OBS → Sahne ekle ve sahneye Kaynak ekle (Yayın ekranı)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: se1 },
  { ad: "SE-2 Bilgisayar: Kaynak ekle penceresi OBS'teki gibi (motor penceresi, gruplu liste, OBS'in seçenek listesi)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: se2 },
  { ad: "SE-3 Bilgisayar: Kaynak ayarları motorun penceresinde (ayarlar içinde, Esc sorar, Onayla gider)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: se3 },
  { ad: "SE-4 Bilgisayar: sahne şablonları OBS'in içinde (Sahne ekle → Boş sahne / Şablondan, pencere, tuval, eski yol, OBS'siz)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: se4 },
  { ad: "SE-1t Telefon: sahnenin kaynak listesi ve Kaynak ekle görünür, sığar (360 dik)", cihaz: "telefon", birKez: true, calis: se1t },
] };
