// Tıklama bekçisinin sol menü senaryoları (KD S1: isler/KD-kategori-duzeni.md "S1", isler/YM-yan-menu.md; tiklama-senaryolar.cjs listesine ekler).
//   KD-S1   bilgisayar: menüde sırasıyla Yayın · İşlevler · Kütüphane · Paneller · Ayarlar, en altta zil; çizgi ve eski bölüm düğmeleri yok ·
//           her alt maddeye başlığın altından basılır: doğru sayfa, başlık "Başlık › alt madde", o maddenin adı yazar (hiçbir bölüm
//           ulaşılmaz kalmaz) · klavye (Enter, ok, Enter) · sayfa içinde Ayarlar sekme şeridi görünmez · OBS durum karesi Yayın'da ·
//           eski kayıtla açılış (yongastream_bolum / yongastream_dz_bolum) doğru başlık ve sayfada, grubu açık.
//   YM-1    bilgisayar (karar 15.12): üstüne gelince sadece ad etiketi (--a2), hiçbir şey açılmaz · başlığa basınca maddeleri altında, bandın
//           içinde açılır, sayfa değişmez; yeniden basınca kapanır, başka başlık öncekini kapatır · tek ad (açık sayfanın simgesinde,
//           grubu kapalıysa başlıkta), ad bandın içinde · başka yoldan açılan sayfanın grubu açılır · kısa pencerede logo ve zil görünür, ortası kayar.
//           Açık grup başlığıyla tek kutu, açık sayfanın başlığı çizgili: altı temada karşıtlık ölçülür (ymKutu).
//   YM-2    dokuz dilde her maddenin adı bandın içinde kalır.
//   YM-3    Kütüphane'nin dört maddesinde ekranda tek kart (açık, kaydırma yok); başka yoldan geliş, son bakılan, eski kapalı kart kaydı.
//   KD-S1t  telefon: menü bugünkü gibi (başlıklar yok), Ayarlar sekme şeridi yerinde.
//   KD-S8   bilgisayar: başlığı basılı tutup sürükle → sıra değişir ve kaydedilir, yeniden yüklenince aynı; kısa basış bugünkü gibi;
//           bozuk kayıt varsayılan sıra; Ayarlar → Genel → Varsayılan sıraya dön.
// Kopya ortamdadır; gerçek tuş gönderilmez.
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc, basligaBas, baslikAcik, aralikOlc } = require("./tiklama-yardimci.cjs");

const GOR = `function (e) { return !!e && e.getClientRects().length > 0; }`;
// Gerçek Enter (text ile: tarayıcı düğmede tıklama üretir; k.tus sadece keydown verir)
const enter = async (k) => { const p = k.durum().p; await p.cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await p.cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); };
const fare = (k, x, y) => k.durum().p.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
const nokta = (k, ifade) => k.js(`(function () { var e = ${ifade}; if (!e) return null; var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, sag: r.right, ust: r.top }; })()`);
// Menünün hâli: açık grup(lar), görünen adlar (seçili simgenin altındaki), açık etiket, açılan balon/menü (olmamalı)
const menuDurum = (k) => k.js(`(function () { var gor = ${GOR}, nav = document.querySelector("nav.menu"), nr = nav.getBoundingClientRect();
  var ad = [].filter.call(nav.querySelectorAll("button"), function (b) { return gor(b) && b.textContent.trim() && parseFloat(getComputedStyle(b).fontSize) > 0; });
  var ip = [].filter.call(document.querySelectorAll(".p-ipucu.acik"), gor)[0];
  return { acik: [].filter.call(nav.querySelectorAll("button[data-baslik]"), function (b) { return b.getAttribute("aria-expanded") === "true"; }).map(function (b) { return b.dataset.baslik; }).join(","),
    gorunen: [].filter.call(nav.querySelectorAll(".p-menu-alt"), gor).map(function (a) { return a.closest(".p-menu-grup").dataset.id; }).join(","),
    adlar: ad.map(function (b) { return b.dataset.alt || b.dataset.baslik || b.id || "?"; }).join(","),
    secili: [].filter.call(nav.querySelectorAll("button.secili"), gor).map(function (b) { return b.dataset.alt || b.dataset.baslik || b.id; }).join(","),
    tasan: ad.filter(function (b) { var s = b.querySelector(".p-menu-ad"), r = s && s.getBoundingClientRect(); return !r || r.left < nr.left || r.right > nr.right || s.scrollWidth > s.clientWidth + 1; }).length,
    ipucu: ip ? ip.textContent : "", liste: [].some.call(document.querySelectorAll(".dz-menu"), gor) }; })()`);

// Kütüphane'de ekranda sadece bu kart, açık ve baştan görünür (sayfa ifadesi; "" = tamam)
const KUT_TEK = (id) => `(function () { var gor = ${GOR}, l = [].filter.call(document.querySelectorAll('[data-dz-bolum="kutuphane"] .kart > h2'), gor).map(function (h) { return h.parentNode; }), kt = document.getElementById("${id}").closest(".kart");
  if (l.length !== 1 || l[0] !== kt) return "ekranda " + l.length + " kart, beklenen sadece ${id}";
  var r = kt.getBoundingClientRect(); return kt.classList.contains("katli") || kt.querySelector(":scope > h2 > .p-katla") || !gor(document.getElementById("${id}")) ? "kart açılır kapanır / kapalı" : r.top < -1 || r.top > innerHeight / 3 ? "kart sayfanın başında değil (" + Math.round(r.top) + ")" : ""; })()`;

async function s1(k) {
  const neden = [];
  // 1) Menünün maddeleri ve sırası
  const m = await k.js(`(function () { var gor = ${GOR};
    var l = [].filter.call(document.querySelectorAll("nav.menu button"), function (b) { return gor(b) && !b.closest(".menu-alt, .p-menu-alt") && b.dataset.bolum !== "deck" && b.dataset.bolum !== "makro"; });
    return { sira: l.map(function (b) { return b.dataset.baslik || ("eski:" + (b.dataset.bolum || b.id)); }),
      cizgi: [].some.call(document.querySelectorAll("nav.menu .menu-ayirici"), gor), zil: gor(document.querySelector("nav.menu .menu-alt .p-zil")),
      seritGor: [].some.call(document.querySelectorAll(".ayar-sekme"), gor) }; })()`);
  if (m.sira.join(",") !== "yayin,islevler,kutuphane,paneller,ayarlar") neden.push("menü sırası: " + m.sira.join(","));
  if (m.cizgi) neden.push("menüde çizgi görünüyor");
  if (!m.zil) neden.push("zil menünün altında yok");

  // 2) Her alt madde başlığın altından açılır: doğru sayfa, başlık "Başlık › alt", o madde seçili ve adı yazar
  // Sohbet satırı bir platform hesabı bağlıyken (menüdeki gizli Sohbet düğmesi görünürken) listede; açılması PB senaryolarında
  const sh = await k.js(`(async function () { var d = document.querySelector('nav.menu button[data-bolum="sohbet"]'), gizli = d.classList.contains("gizli"), ad = T("h.genel.sohbet");
    var var1 = MENU_BASLIKLARI[0].alt().some(function (a) { return a.ad === ad; }); d.classList.toggle("gizli", !gizli);
    var var2 = MENU_BASLIKLARI[0].alt().some(function (a) { return a.ad === ad; }); d.classList.toggle("gizli", gizli);
    return { gizli: gizli, once: var1, sonra: var2 }; })()`);
  if (sh.once === sh.gizli || sh.sonra !== sh.gizli) neden.push("Sohbet satırı platform durumuna uymuyor: " + JSON.stringify(sh));
  const liste = await k.js(`MENU_BASLIKLARI.map(function (m) { return { id: m.id, ad: m.ad, alt: m.alt().map(function (a) { return { k: menuKimlik(a), ad: a.ad, dz: a.dz || "", ayar: a.ayar || "", bolum: a.bolum || "", kart: a.kart || "" }; }) }; })`);
  const beklenen = { yayin: sh.gizli ? "obs,mikser,ekran,yayinEkranlari,platform,komut" : "obs,mikser,sohbet,ekran,yayinEkranlari,platform,komut", islevler: "makrolar,programlar,sesler,otomasyonlar", kutuphane: "ayarKutuphane,ayarKategoriler,ayarSablon,ayarHazir", paneller: "paneller,modlar,cihazlar" };
  let sayi = 0;
  for (const b of liste) {
    if (beklenen[b.id] && (b.alt || []).map((a) => a.k).join(",") !== beklenen[b.id]) neden.push(b.ad + " alt maddeleri: " + (b.alt || []).map((a) => a.k).join(","));
    if (b.id === "ayarlar" && !b.alt.some((a) => a.k === "hata")) neden.push("Ayarlar listesinde Hata ayıklama yok");
    for (const a of b.alt) {
      const r = await menudenAc(k, b.id, a.k);
      if (r !== true) { neden.push(r); continue; }
      sayi++;
      const s = await k.js(`(function () { var gor = ${GOR}; var acik = ${(a.dz ? `aktifBolum === "duzen" && dzAyniSayfa(dzBolum, "${a.dz}")` : a.ayar ? (a.ayar === "hata" ? `aktifBolum === "hata"` : `aktifBolum === "ayar" && ayarGrup === "${a.ayar}"`) : `aktifBolum === "${a.bolum}"`)};
        return { acik: acik, baslik: document.getElementById("baslik").textContent,
          serit: [].some.call(document.querySelectorAll(".ayar-sekme"), gor),
          kart: ${a.kart ? KUT_TEK(a.kart) : `""`} }; })()`);
      const yer = b.ad + " › " + a.ad;
      if (!s.acik) neden.push(yer + ": sayfa açılmadı");
      if (s.baslik !== (await k.js(`T("a.menu.konum", { baslik: ${JSON.stringify(b.ad)}, alt: ${JSON.stringify(a.ad)} })`))) neden.push(yer + ": sayfa başlığı " + s.baslik);
      if (s.serit) neden.push(yer + ": sayfada sekme şeridi görünüyor");
      if (s.kart) neden.push(yer + ": " + s.kart);
      const d = await menuDurum(k);
      if (d.acik !== b.id || d.secili !== a.k || d.adlar !== a.k) neden.push(yer + ": menüde " + JSON.stringify(d));
    }
  }
  { const hepsi = liste.reduce((t, b) => t + b.alt.length, 0); if (sayi < hepsi) neden.push("açılan sayfa sayısı " + sayi + " / " + hepsi); }

  // 3) Klavye: başlıkta Enter → altı açılır, iki kez ok aşağı, Enter → ikinci madde açılır
  await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("paneller"); document.querySelector('nav.menu button[data-baslik="islevler"]').focus(); return true; })()`);
  await enter(k); await uyu(250);
  for (let i = 0; i < 2; i++) { await k.tus("ArrowDown", "ArrowDown", 40); await uyu(80); }
  await enter(k); await uyu(400);
  if (!(await k.js(`aktifBolum === "duzen" && dzBolum === "programlar"`))) neden.push("klavyeyle (Enter, ok, ok, Enter) İşlevler › Programlar (ikinci madde, KD S6a) açılmadı");

  // 4) OBS durum karesi Yayın başlığında (bilgisayarda Panel gizliyken)
  const o = await k.js(`(function () { var gizli = document.body.classList.contains("pc-panel-gizli"), y = document.querySelector('nav.menu button[data-baslik="yayin"]');
    return { gizli: gizli, kare: y.classList.contains("p-durum-simge") }; })()`);
  if (o.gizli && !o.kare) neden.push("Panel gizliyken OBS durum karesi Yayın başlığında yok");

  // 5) Eski kayıtla açılış
  const p = k.durum().p;
  const yukle = async () => { await k.js("location.reload(); true").catch(() => {}); await uyu(800);
    const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000); await uyu(500); await k.yardimci(); return t; };
  const eski = await k.js(`({ b: localStorage.getItem("yongastream_bolum"), dz: localStorage.getItem("yongastream_dz_bolum") })`);
  try {
    for (const [kayit, dz, beklenenYer] of [[{ b: "obs" }, null, ["yayin", "obs"]], [{ b: "duzen" }, "sahneler", ["yayin", "obs"]], [{ b: "duzen" }, "sayaclar", ["yayin", "yayinEkranlari"]], [{ b: "duzen" }, "otomasyonlar", ["islevler", "otomasyonlar"]], [{ b: "duzen" }, "kutuphane", ["kutuphane", "kutuphane"]]]) {
      await k.js(`(function () { localStorage.setItem("yongastream_bolum", ${JSON.stringify(JSON.stringify(kayit))}); ${dz ? `localStorage.setItem("yongastream_dz_bolum", "${dz}");` : ""} return true; })()`);
      if (!(await yukle())) { neden.push("sayfa yeniden yüklenmedi"); break; }
      const s = await k.js(`(function () { var k = menuKonum(), acik = document.querySelector('nav.menu button[aria-expanded="true"]');
        return { b: k ? k.baslik.id : "", a: k && k.alt ? (k.alt.dz || k.alt.ayar || k.alt.bolum) : null, grup: acik ? acik.dataset.baslik : "" }; })()`);
      if (s.b !== beklenenYer[0] || s.a !== beklenenYer[1] || s.grup !== beklenenYer[0]) neden.push("eski kayıt " + JSON.stringify(kayit) + (dz ? " + " + dz : "") + " → " + JSON.stringify(s));
    }
  } finally {
    await k.js(`(function () { var e = ${JSON.stringify(eski)}; if (e.b == null) localStorage.removeItem("yongastream_bolum"); else localStorage.setItem("yongastream_bolum", e.b);
      if (e.dz == null) localStorage.removeItem("yongastream_dz_bolum"); else localStorage.setItem("yongastream_dz_bolum", e.dz); return true; })()`);
    await yukle();
  }
  return neden.length ? neden.join(" | ") : true;
}

// Açık grubun kutusu ve açık sayfanın başlığı (YM Parça 4, karar 15.12): altı temada başlık ile maddeler tek kutuda, kutunun kenarı şeritten,
// başlığın çizgisi ve simgesi kutudan en az 3:1 ayrılır (tema renginin en açığı ve en koyusuyla da); sayfa başka gruptaysa başlık işaretsiz.
async function ymKutu(k, en) {
  const neden = [], sayi = [], B = (id) => `document.querySelector('nav.menu button[data-baslik="${id}"]')`;
  const eski = await k.js(`({ t: localStorage.getItem("yongastream_tema") })`);
  const olc = () => k.js(`(function () { var g = document.querySelector('.p-menu-grup[data-id="yayin"]'), b = ${B("yayin")}, a = g.querySelector(".p-menu-alt"), n = document.querySelector("nav.menu");
    var st = function (e, s) { return getComputedStyle(e, s); }, renk = function (x) { var m = String(x).match(/(rgba?|color)\\([^)]*\\)/); return m && !/, 0\\)$|\\/ 0\\)$/.test(m[0]) ? m[0] : null; };
    var seritZ = st(n).backgroundColor, kutuZ = renk(st(g).backgroundColor) || st(a).backgroundColor, kenar = renk(st(g).boxShadow) || kutuZ, cz = st(b, "::after"), cizgi = cz.content !== "none" && parseFloat(cz.width) > 0 ? renk(cz.backgroundColor) : null;
    var o = function (x, y) { return x ? Math.round(Parca.karsitlik(x, y) * 10) / 10 : 0; };
    return { tek: !!renk(st(g).backgroundColor) && !renk(st(a).backgroundColor), kenar: o(kenar, seritZ), cizgi: o(cizgi, kutuZ), simge: o(st(b).color, kutuZ), ayni: st(b).color === st(a.querySelector(".secili")).color, secili: b.classList.contains("secili") }; })()`);
  const bak = async (ad) => { await uyu(350); const d = await olc(); sayi.push(ad + " " + d.kenar + "/" + d.cizgi + "/" + d.simge);
    if (!d.tek) neden.push(ad + ": başlık ile maddeler tek kutuda değil"); if (d.kenar < 3) neden.push(ad + ": kutu kenarı şeritten ayrılmıyor " + d.kenar);
    if (d.cizgi < 3) neden.push(ad + ": başlık çizgisi " + d.cizgi); if (d.simge < 3 || !d.ayni) neden.push(ad + ": başlık simgesi tema renginde değil " + d.simge); if (d.secili) neden.push(ad + ": ad iki yerde"); };
  try {
    await k.js(`bolumAc("obs", true), menuGruplari.ac("yayin"), true`); await fare(k, en - 20, 400);
    const uc = await k.js(`(function () { var ac = function (x) { return Parca.karsitlik("rgb(" + [1, 3, 5].map(function (i) { return parseInt(x.substr(i, 2), 16); }).join(", ") + ")", "rgb(0, 0, 0)"); }; var l = TEMA_RENKLERI.slice().sort(function (a, b) { return ac(a) - ac(b); }); return [l[0], l[l.length - 1]]; })()`);
    for (const t of ["koyu", "oled", "gece", "acik", "beyaz", "sade"]) {
      await k.js(`localStorage.setItem("yongastream_tema", "${t}"), zeminUygula(), true`); await bak(t);
      if (process.env.YM_GORUNTU && en > 400) { const c = await k.durum().p.cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 420, height: await k.js("innerHeight"), scale: 1 } });
        require("fs").writeFileSync(require("path").join(process.env.YM_GORUNTU, "menu-" + t + ".png"), Buffer.from(c.data, "base64")); }
      for (const r of uc) { // temaUygula'nın yazdıkları; kayda dokunmadan
        await k.js(`(function () { var h = document.documentElement, a = parlakMi("${r}"); h.style.setProperty("--vurgu", "${r}"); h.style.setProperty("--vurgu-yazi", a ? "var(--ustune-koyu)" : "var(--ustune-acik)"); h.classList.toggle("vurgu-koyu", !a); return true; })()`); await bak(t + " " + r); }
      await k.js(`temaUygula(), true`);
    }
    await k.js(`menuGruplari.ac("paneller"), true`); await uyu(250);
    const bos = await k.js(`(function () { var g = document.querySelector('.p-menu-grup[data-id="paneller"]'); return { kutu: getComputedStyle(g).boxShadow !== "none", isaret: getComputedStyle(${B("paneller")}, "::after").content !== "none", kapali: getComputedStyle(document.querySelector('.p-menu-grup[data-id="yayin"]')).boxShadow !== "none" || getComputedStyle(${B("yayin")}, "::after").content !== "none" }; })()`);
    if (!bos.kutu || bos.isaret || bos.kapali) neden.push("sayfa başka grupta: " + JSON.stringify(bos));
  } finally { await k.js(`(function () { var t = ${JSON.stringify(eski.t)}; if (t == null) localStorage.removeItem("yongastream_tema"); else localStorage.setItem("yongastream_tema", t); zeminUygula(); temaUygula(); return true; })()`); await uyu(300); }
  if (process.env.YM_GORUNTU) require("fs").writeFileSync(require("path").join(process.env.YM_GORUNTU, "karsitlik-" + en + ".txt"), "kutu kenarı / çizgi / simge\n" + sayi.join("\n") + "\n");
  return neden.join(" | ");
}

// YM-1: başlık altına açılır / kapanır, tek ad, etiket, sayfa örtülmez, başka yoldan açılış, kısa pencere (karar 15.12)
async function ym1(k) {
  const neden = [], B = (id) => `document.querySelector('nav.menu button[data-baslik="${id}"]')`;
  const bekle = async (ad, o) => { const d = await menuDurum(k); for (const x in o) if (d[x] !== o[x]) neden.push(ad + ": " + x + " " + JSON.stringify(d[x]) + " (beklenen " + JSON.stringify(o[x]) + ")"); return d; };
  const boy = await k.js("[innerWidth, innerHeight]");
  try {
    await k.js(`document.activeElement && document.activeElement.blur(), bolumAc("obs", true), true`); await fare(k, boy[0] - 20, 400); await uyu(800);
    if (!(await baslikAcik(k, "yayin"))) await basligaBas(k, "yayin");
    // Üstüne gelince: sadece ad etiketi, bandın --a2 sağında; hiçbir şey açılmaz (başlıkta da alt maddede de)
    for (const [ne, ad] of [[B("islevler"), "a.menu.islevler"], ['document.querySelector(\'nav.menu button[data-alt="mikser"]\')', "h.genel.mikser"]]) {
      const n = await nokta(k, ne); await fare(k, n.x, n.y); await uyu(600);
      await bekle("üstüne gelince", { acik: "yayin", liste: false, ipucu: await k.js(`T("${ad}")`) });
      const ar = await aralikOlc(k, "ad etiketi", `document.querySelector(".p-ipucu.acik")`, `document.querySelector("nav.menu")`);
      if (ar !== true) neden.push(ar);
      await fare(k, boy[0] - 20, 400); await uyu(700);
    }
    // Açık grubun maddeleri bandın içinde, başlığın altında; ad tek ve bandın içinde
    await bekle("Yayın açık", { acik: "yayin", gorunen: "yayin", adlar: "obs", secili: "obs", tasan: 0, liste: false });
    const yer = await k.js(`(function () { var n = document.querySelector("nav.menu").getBoundingClientRect(), b = ${B("yayin")}.getBoundingClientRect(), a = document.querySelector('.p-menu-grup[data-id="yayin"] .p-menu-alt').getBoundingClientRect();
      return { ic: a.left >= n.left && a.right <= n.right, alt: a.top >= b.bottom - 1 }; })()`);
    if (!yer.ic || !yer.alt) neden.push("maddeler bandın içinde / başlığın altında değil " + JSON.stringify(yer));
    // Aynı başlık kapatır (ad ve seçili görünüş başlığa geçer), başka başlık öncekini kapatır; sayfa değişmez
    const bas = async (id) => { const s = await basligaBas(k, id); if (s !== "tamam") neden.push(id + " başlığına basılamadı: " + s); await uyu(250); };
    await bas("yayin"); await bekle("yeniden basınca", { acik: "", gorunen: "", adlar: "yayin", secili: "yayin", tasan: 0 });
    await bas("yayin"); await bekle("üçüncü basış", { acik: "yayin", adlar: "obs" });
    await bas("paneller"); await bekle("başka başlık", { acik: "paneller", gorunen: "paneller", adlar: "yayin", secili: "yayin" });
    if ((await k.js("aktifBolum")) !== "obs") neden.push("başlığa basınca sayfa değişti");
    const r = await menudenAc(k, "paneller", "modlar"); if (r !== true) neden.push(r);
    await bekle("madde seçilince", { acik: "paneller", adlar: "modlar", secili: "modlar", tasan: 0 });
    // Başka yoldan açılan sayfanın grubu açılır
    await k.js(`bolumAc("hata", true), true`); await uyu(250); await bekle("başka yoldan Hata ayıklama", { acik: "ayarlar", adlar: "hata" });
    // Kısa pencere: logo ve zil görünür, aradaki gruplar kayar, öğeler ezilmez, alttaki maddeye ulaşılır
    await k.olcu(boy[0], 420); await uyu(400);
    const r2 = await menudenAc(k, "yayin", "komut"); if (r2 !== true) neden.push("kısa pencere: " + r2);
    const kp = await k.js(`(function () { var g = document.querySelector(".p-menu-gruplar"), ic = function (e) { var r = e.getBoundingClientRect(); return r.height > 10 && r.top >= 0 && r.bottom <= innerHeight; };
      var s = g.querySelector('[data-alt="komut"]').getBoundingClientRect(), gr = g.getBoundingClientRect(), z = document.querySelector("nav.menu .p-zil"), zr = z.getBoundingClientRect();
      return { logo: ic(document.querySelector("nav.menu .logo")), zil: ic(z), zilUstte: z.contains(document.elementFromPoint(zr.left + zr.width / 2, zr.top + zr.height / 2)), kayar: g.scrollHeight > g.clientHeight + 1, ayri: gr.bottom <= zr.top + 1,
        secili: s.top >= gr.top - 1 && s.bottom <= gr.bottom + 1, kare: [].every.call(g.querySelectorAll("button:not(.secili)"), function (b) { return !b.offsetHeight || Math.abs(b.offsetHeight - b.offsetWidth) <= 1; }) }; })()`);
    for (const x in kp) if (!kp[x]) neden.push("kısa pencere: " + x + " olmadı " + JSON.stringify(kp));
    await k.olcu(boy[0], boy[1]); await uyu(300); const kutu = await ymKutu(k, boy[0]); if (kutu) neden.push(kutu);
    // Göze bakmak için: YM_GORUNTU=<klasör> verilirse
  } finally { await k.olcu(boy[0], boy[1]); await uyu(300); await k.js(`bolumAc("obs", true), true`); }
  if (process.env.YM_GORUNTU) { await uyu(300); const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "png" });
    require("fs").writeFileSync(require("path").join(process.env.YM_GORUNTU, "menu-" + boy[0] + "-" + (await k.js(`localStorage.getItem("yongastream_tema")`)) + ".png"), Buffer.from(g.data, "base64")); }
  return neden.length ? neden.join(" | ") : true;
}

// YM-2: dokuz dilde bütün maddelerin ve başlıkların adı açık sayfanın simgesinin altında bandın içinde kalır (karar 15.12)
async function ym2(k) {
  const fs = require("fs"), path = require("path"), kl = path.join(__dirname, "..", "arayuz", "dil"), neden = [];
  const tr = JSON.parse(fs.readFileSync(path.join(kl, "tr.json"), "utf8"));
  const adlar = await k.js(`[].concat.apply([], MENU_BASLIKLARI.map(function (m) { return [[m.id, m.kisa || m.ad]].concat(m.alt(true).map(function (a) { return [menuKimlik(a), a.kisa || a.ad]; })); }))`);
  await k.js(`bolumAc("obs", true), menuGruplari.ac("yayin"), true`); await uyu(200);
  for (const d of fs.readdirSync(kl).filter((x) => x.endsWith(".json"))) {
    const s = JSON.parse(fs.readFileSync(path.join(kl, d), "utf8")), l = [];
    // Aynı Türkçe yazıyı taşıyan bütün anahtarların karşılığı ölçülür
    for (const [id, ad] of adlar) for (const a in tr) if (tr[a] === ad && typeof s[a] === "string") l.push([id, s[a]]);
    const kotu = await k.js(`(function () { var n = document.querySelector("nav.menu").getBoundingClientRect(), sp = document.querySelector('nav.menu [data-alt="obs"] .p-menu-ad'), eski = sp.textContent, t = {};
      ${JSON.stringify(l)}.forEach(function (x) { sp.textContent = x[1]; menuGruplari.ac("yayin"); var r = sp.getBoundingClientRect(), b = parseFloat(getComputedStyle(sp).lineHeight) || 12, boy = sp.parentNode.getBoundingClientRect().bottom;
        if (${!!process.env.YM_BOL}) { sp.style.overflowWrap = "normal"; if (sp.scrollWidth > sp.clientWidth) t["bölünen " + x[1]] = sp.scrollWidth + "/" + sp.clientWidth; sp.style.overflowWrap = ""; } // geliştirirken: sözcüğü bölünen adlar
        if (r.left < n.left || r.right > n.right || r.bottom > boy || sp.scrollWidth > sp.clientWidth + 1 || Math.round(r.height / b) > 3) t[x[1]] = Math.round(r.height / b) + " satır"; });
      sp.textContent = eski; menuGruplari.ac("yayin"); return t; })()`);
    if (Object.keys(kotu).length) neden.push(d + " " + JSON.stringify(kotu));
  }
  return neden.length ? neden.join(" | ") : true;
}

// YM-3: Kütüphane dört ayrı sayfa (karar 15.12): kaydırılmış sayfadan maddeye geçiş, başka yoldan geliş, son bakılan, eski "kapalı kart" kaydı
async function ym3(k) {
  const neden = [], p = k.durum().p, kartlar = ["ayarKutuphane", "ayarKategoriler", "ayarSablon", "ayarHazir"];
  const bak = async (ad, id) => { const s = await k.js(KUT_TEK(id)), m = await menuDurum(k); if (s) neden.push(ad + ": " + s); if (m.adlar !== id) neden.push(ad + ": menüde yazan " + m.adlar + " (beklenen " + id + ")"); };
  const eski = await k.js(`({ b: localStorage.getItem("yongastream_bolum"), dz: localStorage.getItem("yongastream_dz_bolum"), kk: localStorage.getItem("yongastream_kut_kart"), g: localStorage.getItem(KAPALI_ANAHTAR) })`);
  const geri = () => k.js(`(function () { var e = ${JSON.stringify(eski)}; [["yongastream_bolum", e.b], ["yongastream_dz_bolum", e.dz], ["yongastream_kut_kart", e.kk], [KAPALI_ANAHTAR, e.g]].forEach(function (x) { if (x[1] == null) localStorage.removeItem(x[0]); else localStorage.setItem(x[0], x[1]); }); return true; })()`);
  const yukle = async () => { await k.js("location.reload(); true").catch(() => {}); await uyu(800);
    const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000); await uyu(500); await k.yardimci(); return t; };
  try {
    for (const id of kartlar.concat(["ayarKutuphane"])) {
      await k.js(`$("bolum-duzen").scrollTop = 500, true`);
      const r = await menudenAc(k, "kutuphane", id); if (r !== true) { neden.push(r); continue; }
      await bak("menüden " + id, id);
      if (await k.js(`$("bolum-duzen").scrollTop`)) neden.push(id + ": sayfa baştan açılmadı");
    }
    // Başka yoldan: kartı belli olan o kartta, belirsiz olan Kendi düğmelerim'de; başka sayfadan Düzenleyici'ye dönünce son bakılan
    await k.js(`bolumAc("obs", true), dzBolumAc("kutuphane", false, "ayarHazir"), bolumAc("duzen"), true`); await uyu(300); await bak("başka yoldan (ayarHazir)", "ayarHazir");
    await k.js(`bolumAc("obs", true), bolumAc("duzen"), true`); await uyu(300); await bak("dönünce", "ayarHazir");
    await k.js(`dzBolumAc("kutuphane"), true`); await uyu(300); await bak("belirsiz", "ayarKutuphane");
    // Yeniden açılış: son bakılan; kartı eskiden kapatmış olanın kaydı sayfayı boş bırakmaz
    const r = await menudenAc(k, "kutuphane", "ayarSablon"); if (r !== true) neden.push(r);
    await k.js(`["h.dzKutuphane.dugmeSablonlari"].forEach(function (a) { bolumDurumKaydet("ayar:" + a, true); }), true`);
    if (!(await yukle())) neden.push("sayfa yeniden yüklenmedi"); else await bak("yeniden açılış", "ayarSablon");
    if (process.env.YM_GORUNTU) { const g = await p.cdp("Page.captureScreenshot", { format: "png" }); require("fs").writeFileSync(require("path").join(process.env.YM_GORUNTU, "kutuphane.png"), Buffer.from(g.data, "base64")); }
  } finally { await geri(); await yukle(); }
  return neden.length ? neden.join(" | ") : true;
}

async function s1t(k) {
  const r = await k.js(`(function () { var gor = ${GOR};
    bolumAc("ayar", true); var serit = [].some.call(document.querySelectorAll("#bolum-ayar > .ayar-sekme"), gor);
    return { baslik: [].some.call(document.querySelectorAll("nav.menu .p-menu-gruplar, nav.menu .menu-baslik"), gor), serit: serit }; })()`);
  await uyu(200);
  const neden = [];
  if (r.baslik) neden.push("telefonda bilgisayarın menü başlıkları görünüyor");
  if (!r.serit) neden.push("telefonda Ayarlar sekme şeridi yok");
  await k.js(`bolumAc("deck", true), true`);
  return neden.length ? neden.join(" | ") : true;
}

// KD S8: başlıklar basılı tutulup sürüklenerek sıralanır (fareyle), sıra kalır, kısa basış bugünkü gibi, bozuk kayıt varsayılan, varsayılana dön
async function s8(k) {
  const neden = [], p = k.durum().p;
  const SIRA = `[].map.call(document.querySelectorAll("nav.menu button.menu-baslik"), function (b) { return b.dataset.baslik; }).join(",")`;
  const VARS = "yayin,islevler,kutuphane,paneller,ayarlar";
  const ms = (type, x, y, buttons) => p.cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 });
  const bas = async (n) => { await fare(k, n.x, n.y); await ms("mousePressed", n.x, n.y, 1); await uyu(60); await ms("mouseReleased", n.x, n.y, 0); };
  const B = (id) => `document.querySelector('nav.menu button[data-baslik="${id}"]')`;
  const yukle = async () => { await k.js("location.reload(); true").catch(() => {}); await uyu(800);
    const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000); await uyu(500); await k.yardimci(); return t; };
  const eski = await k.js(`JSON.stringify((cihazGorunum() || {}).menuSira || null)`);
  try {
    await k.js(`gorunumKoy("menuSira", null), menuSiraUygula(), bolumAc("obs"), menuGruplari.ac(null), true`);
    if ((await k.js(SIRA)) !== VARS) neden.push("başta varsayılan sıra değil: " + (await k.js(SIRA)));
    if (!(await k.js(`$("menuSiraDon").disabled`))) neden.push("sıra varsayılanken düğme sönük değil");
    // 1) Yayın'ı basılı tut, Paneller'in altına sürükle
    const y = await nokta(k, B("yayin")), pn = await nokta(k, B("paneller"));
    await fare(k, 600, 400); await uyu(700);
    await fare(k, y.x, y.y); await ms("mousePressed", y.x, y.y, 1); await uyu(600);
    if (!(await k.js(`${B("yayin")}.closest(".p-menu-grup").classList.contains("suruklenen")`))) neden.push("basılı tutunca başlık kalkmadı");
    for (let i = 1; i <= 10; i++) { await ms("mouseMoved", y.x, y.y + (pn.y + 6 - y.y) * i / 10, 1); await uyu(20); }
    await ms("mouseReleased", y.x, pn.y + 6, 0); await uyu(150);
    const yeni = await k.js(SIRA);
    if (yeni !== "islevler,kutuphane,paneller,yayin,ayarlar") neden.push("sürükleyince sıra: " + yeni);
    if (await baslikAcik(k, "yayin")) neden.push("bırakınca grup açıldı");
    if (await k.js(`!!document.querySelector("nav.menu .suruklenen")`)) neden.push("bırakınca kalkma işareti üstünde kaldı");
    if ((await k.js(`JSON.stringify(cihazGorunum().menuSira)`)) !== JSON.stringify(yeni.split(","))) neden.push("sıra görünüm kaydına yazılmadı");
    if (await k.js(`$("menuSiraDon").disabled`)) neden.push("sıra değişince düğme hâlâ sönük");
    // 2) Kısa basış sıralamaz: grup açılır; açık grup maddeleriyle birlikte taşınır, maddeden tutunca taşınmaz
    await fare(k, 600, 400); await uyu(300);
    await bas(await nokta(k, B("kutuphane"))); await uyu(300);
    if (!(await baslikAcik(k, "kutuphane"))) neden.push("kısa basışla Kütüphane açılmadı");
    const al = await nokta(k, `document.querySelector('nav.menu [data-alt="ayarKategoriler"]')`);
    await fare(k, al.x, al.y); await ms("mousePressed", al.x, al.y, 1); await uyu(600);
    if (await k.js(`!!document.querySelector("nav.menu .suruklenen")`)) neden.push("alt maddeden tutunca grup kalktı");
    await ms("mouseReleased", al.x, al.y, 0); await uyu(300);
    if ((await k.js(SIRA)) !== yeni) neden.push("kısa basış sırayı değiştirdi");
    await fare(k, 600, 400); await uyu(300);
    // 3) Yeniden yükle: sıra aynı
    if (!(await yukle())) neden.push("sayfa yeniden yüklenmedi");
    else if ((await k.js(SIRA)) !== yeni) neden.push("yeniden yükleyince sıra: " + (await k.js(SIRA)));
    // 4) Bozuk / eksik / bilinmeyen kimlikli kayıt varsayılan sıradır
    for (const boz of [["yayin", "x"], ["yayin", "yayin", "islevler", "kutuphane", "paneller"], "yayin", ["a", "b", "c", "d", "e"], { a: 1 }]) {
      const r = await k.js(`(function () { var c = cihazGorunum() || {}; c.menuSira = ${JSON.stringify(boz)}; localStorage.setItem(CIHAZ_GORUNUM_ANAHTAR, JSON.stringify(c)); menuSiraUygula(); return ${SIRA}; })()`);
      if (r !== VARS) neden.push("bozuk kayıt " + JSON.stringify(boz) + " → " + r);
    }
    // 5) Ayarlar → Genel → Varsayılan sıraya dön
    await k.js(`gorunumKoy("menuSira", ${JSON.stringify(yeni.split(","))}), menuSiraUygula(), ayarGrup = "genel", bolumAc("ayar"), true`); await uyu(300);
    const dn = await nokta(k, `$("menuSiraDon")`);
    if (!dn || !(await k.js(`(${GOR})($("menuSiraDon"))`))) neden.push("Ayarlar → Genel'de varsayılana dön düğmesi görünmüyor");
    else {
      await k.js(`$("menuSiraDon").scrollIntoView({ block: "center" }), true`); await uyu(150);
      await bas(await nokta(k, `$("menuSiraDon")`)); await uyu(200);
      if ((await k.js(SIRA)) !== VARS) neden.push("varsayılana dönünce sıra: " + (await k.js(SIRA)));
      if (!(await k.js(`$("menuSiraDon").disabled`))) neden.push("varsayılana dönünce düğme sönük değil");
    }
  } finally {
    await k.js(`gorunumKoy("menuSira", ${eski}), menuSiraUygula(), bolumAc("obs"), true`).catch(() => {});
  }
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "KD-S1 Sol menü: beş başlık, her alt madde başlığın altından açılır, klavye, başlık, eski kayıt", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: s1 },
  { ad: "YM-1 Sol menü: alt maddeler başlığın altında açılır kapanır, tek ad, etiket, kısa pencere", cihaz: "bilgisayar", genislikler: [360, 1366], calis: ym1 },
  { ad: "YM-2 Sol menü: dokuz dilde ad bandın içinde", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: ym2 },
  { ad: "YM-3 Kütüphane: dört madde dört ayrı sayfa, başka yoldan geliş, son bakılan hatırlanır", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: ym3 },
  { ad: "KD-S8 Sol menü: başlıkları basılı tutup sürükleyerek sıralama, sıra kalır, kısa basış aynı, varsayılana dön", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: s8 },
  { ad: "KD-S1t Sol menü: telefonda bugünkü gibi, Ayarlar sekme şeridi yerinde", cihaz: "telefon", birKez: true, calis: s1t }
];
module.exports = { senaryolar };
