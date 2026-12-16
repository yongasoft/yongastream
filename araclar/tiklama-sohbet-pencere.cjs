// İş kartı PB, S2: Sohbet'i ayrı pencereye alma + üç küçük (tiklama-platform.cjs listesine ekler).
// Gizli denetim penceresinde masaüstü köprüsü yok: sayfa açılmadan önce pencere tuşlarını ve Sohbet penceresi isteklerini kaydeden sahte
// köprü konur (gerçek ikinci pencere masaustu/sohbet-pencere.mjs'te, araclar/sohbet-pencere-dene.cjs Electron içinde dener).
// S2 bilgisayar: deneme kaynağıyla Sohbet açılır → "Ayrı pencereye al" görünür, basınca istek gider, bölümde akış yerine "Sohbet ayrı
//   pencerede" + "Yerine al"; basınca akış geri gelir · sayfa yenilenince Sohbet'te kalınır (küçük 1) · ayrı pencere kipi ("?pencere=sohbet"):
//   menü ve öbür bölümler yok, akış ve gelen satır görünür, "Her zaman üstte" anahtarı ve "Yerine al" çalışır, pencere çubuğunda ek tuş
//   yok, ses çalmaz, ana pencerenin kayıtlı bölümü değişmez, dar pencerede (300 px) taşma yok · Paneller'de "açılınca ne göstersin"de
//   Sohbet var (küçük 4). Sonunda köprü kalkar, deneme kaynağı kapanır, sayfa geri yüklenir.
// S2t telefon: Sohbet hakkı kapanınca ("Bu cihaz ne göstersin": Sadece panel) satırlar ve izleyici sayısı silinir (küçük 3) · bilgisayar
//   cihazı Sohbet'e kilitleyince (açılınca Sohbet + sadece bunu) Sohbet açılır.
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc } = require("./tiklama-yardimci.cjs");

const KOPRU = `(function () {
  var d = { acik: false, ustte: false }, dinle = [];
  var ver = function () { var x = { acik: d.acik, ustte: d.ustte }; dinle.forEach(function (g) { g(x); }); return Promise.resolve(x); };
  window.__sp = { d: d, cagri: [] };
  window.yongaMasaustu = { pencere: { kucult: function () {}, buyut: function () {}, kapat: function () {}, durum: function (g) { g(false); } },
    otomatikBaslat: function () { return Promise.resolve(false); }, otomatikBaslatAyarla: function () { return Promise.resolve(false); },
    sohbetPencere: { ac: function () { __sp.cagri.push("ac"); d.acik = true; return ver(); }, kapat: function () { __sp.cagri.push("kapat"); d.acik = false; return ver(); },
      ustte: function (a) { __sp.cagri.push("ustte:" + a); d.ustte = a === true; return ver(); }, durum: function (g) { dinle.push(g); g({ acik: d.acik, ustte: d.ustte }); } } };
})();`;
const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [], ver = function (m) { window.__z5ws.onmessage({ data: JSON.stringify(m) }); };
  var bolum = function () { return document.getElementById("bolum-sohbet"); };
  var satir = function (ek) { window.__shNo = Math.max(window.__shNo || 0, SH.son, 2000000) + 1; return Object.assign({ no: window.__shNo, tur: "sohbet", kaynak: "deneme", platform: "deneme", kullanici: "izleyici", metin: "mesaj " + window.__shNo, roller: [], zaman: Date.now() }, ek || {}); };
  var dugmeYazili = function (kap, yazi) { return [].filter.call(kap.querySelectorAll("button"), function (b) { return gor(b) && b.textContent.trim() === yazi; })[0] || null; };
`;
const PLATFORM = `ver({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "",
  denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] });`;

async function s2(k) {
  const p = k.durum().p;
  await p.cdp("Page.enable").catch(() => {});
  const kopru = await p.cdp("Page.addScriptToEvaluateOnNewDocument", { source: KOPRU });
  const yukle = async (adres) => {
    await k.js(adres !== undefined ? `location.href = location.origin + location.pathname + ${JSON.stringify(adres)}; true` : "location.reload(); true").catch(() => {}); await uyu(600);
    return p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000);
  };
  const neden = [];
  try {
    if (!(await yukle())) return "sayfa köprüyle yüklenmedi";
    // 1) Deneme kaynağı açılır, menüden Sohbet
    const r1 = await k.js(`(async function () { ${HAZIRLA}
      baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: true });
      for (var i = 0; i < 30 && !sohbetVar(); i++) await u(200);
      if (!sohbetVar()) hata.push("deneme kaynağı açılınca Sohbet görünmedi");
      return { hata: hata }; })()`, 20000);
    if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
    { const m = await menudenAc(k, "yayin", "sohbet"); if (m !== true) return m; } // KD S1: Yayın'ın altından
    await uyu(800);
    // 2) Ayrı pencereye al
    if ((await k.tikla(`$[].filter.call(document.querySelectorAll("#bolum-sohbet .sohbet-arac button"), function (b) { return b.getClientRects().length && b.textContent.trim() === T("a.sohbet.ayriPencere"); })[0]`)) !== "tamam") neden.push("'Ayrı pencereye al' yok ya da basılamadı");
    await uyu(400);
    const r2 = await k.js(`(async function () { ${HAZIRLA}
      if (__sp.cagri.indexOf("ac") < 0) hata.push("ayrı pencere isteği gitmedi");
      if (!bolum().classList.contains("sohbet-ayrik")) hata.push("bölüm 'ayrı pencerede' durumuna geçmedi");
      if (gor(bolum().querySelector(".p-akis")) || gor(bolum().querySelector(".sohbet-arac"))) hata.push("ayrıyken akış ya da araç satırı görünüyor");
      var b = bolum().querySelector(".sohbet-ayrik-bos");
      if (!gor(b) || b.textContent.indexOf(T("a.sohbet.ayriPencerede")) < 0) hata.push("'Sohbet ayrı pencerede' görünmüyor");
      return { hata: hata }; })()`);
    if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "ayrık durum ölçülemedi");
    if ((await k.tikla(`$[].filter.call(document.querySelectorAll("#bolum-sohbet .sohbet-ayrik-bos button"), function (b) { return b.getClientRects().length && b.textContent.trim() === T("a.sohbet.yerineAl"); })[0]`)) !== "tamam") neden.push("'Yerine al'a basılamadı");
    await uyu(400);
    const r3 = await k.js(`(async function () { ${HAZIRLA}
      if (__sp.cagri.indexOf("kapat") < 0) hata.push("yerine al isteği gitmedi");
      if (bolum().classList.contains("sohbet-ayrik") || !gor(bolum().querySelector(".p-akis"))) hata.push("yerine alınca akış geri gelmedi");
      return { hata: hata }; })()`);
    if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "yerine al ölçülemedi");

    // 3) Küçük 1: yenilenince Sohbet'te kalınır
    if (!(await yukle())) return neden.concat("yenileme sonrası sayfa hazır olmadı").join(" | ");
    if (!(await p.bekle(`aktifBolum === "sohbet"`, 6000))) neden.push("sayfa yenilenince Sohbet'te kalınmadı: " + (await k.js("aktifBolum")));

    // 4) Ayrı pencere kipi
    const kayitli = await k.js(`localStorage.getItem("yongastream_bolum")`);
    if (!(await yukle("?pencere=sohbet"))) return neden.concat("ayrı pencere kipi yüklenmedi").join(" | ");
    await uyu(800);
    const r4 = await k.js(`(async function () { ${HAZIRLA}
      if (!SOHBET_PENCERESI || !document.documentElement.classList.contains("sohbet-penceresi")) hata.push("ayrı pencere kipine girmedi");
      if (gor(document.querySelector("nav.menu"))) hata.push("ayrı pencerede menü görünüyor");
      var obur = [].filter.call(document.querySelectorAll("main > .bolum"), function (b) { return b.id !== "bolum-sohbet" && gor(b); });
      if (obur.length) hata.push("ayrı pencerede başka bölüm görünüyor: " + obur.map(function (b) { return b.id; }).join(","));
      if (!gor(bolum()) || ![].some.call(bolum().querySelectorAll(".p-akis, .bos-durum"), gor)) hata.push("ayrı pencerede sohbet görünmüyor");
      var arac = bolum().querySelector(".sohbet-arac");
      if (!arac || !gor(arac.querySelector(".onay")) || arac.textContent.indexOf(T("a.sohbet.hepUstte")) < 0) hata.push("'Her zaman üstte' anahtarı yok");
      if (!arac || !dugmeYazili(arac, T("a.sohbet.yerineAl"))) hata.push("ayrı pencerede 'Yerine al' yok");
      if (gor(bolum().querySelector(".sohbet-ayrik-bos"))) hata.push("ayrı pencerede 'ayrı pencerede' durumu görünüyor");
      if (document.querySelector(".p-pencere-cubugu:not(.p-pc-gomulu) .p-pc-ek")) hata.push("ayrı pencerenin çubuğunda ek tuş var");
      var rz = document.querySelector(".p-pencere-cubugu:not(.p-pc-gomulu) .p-pc-ad .rozet");
      if (rz && gor(rz)) hata.push("ayrı pencerenin çubuğunda sürüm yazısı var: " + rz.textContent);
      if (document.title !== T("h.genel.sohbet")) hata.push("pencere adı Sohbet değil: " + document.title);
      ver({ tip: "sohbet", yeni: [satir({ kullanici: "ayripencere", metin: "ayrı pencere mesajı" })] }); await u(400);
      if ((bolum().querySelector(".p-akis-liste") || { textContent: "" }).textContent.indexOf("ayrı pencere mesajı") < 0) hata.push("gelen mesaj ayrı pencerede görünmedi");
      var calindi = 0, eski = window.AudioContext; window.AudioContext = function () { calindi++; return new eski(); };
      try { localStorage.setItem("yongastream_ses", "1"); Parca.ses.cal("tik"); Parca.ses.cal("baglandi"); } finally { window.AudioContext = eski; localStorage.removeItem("yongastream_ses"); }
      if (calindi) hata.push("ayrı pencere ses çaldı");
      bolumAc("ayar"); await u(200);
      if (localStorage.getItem("yongastream_bolum") !== ${JSON.stringify(kayitli)}) hata.push("ayrı pencere ana pencerenin kayıtlı bölümünü değiştirdi");
      if (!gor(bolum())) hata.push("başka bölüm açılınca sohbet kayboldu");
      return { hata: hata }; })()`, 15000);
    if (!r4 || r4.hata.length) neden.push(r4 ? r4.hata.join(" | ") : "ayrı pencere ölçülemedi");
    // Göze bakmak için: TIKLAMA_RESIM=<klasör> (ayrı pencere, 420 × 640)
    if (process.env.TIKLAMA_RESIM) { const g0 = await k.js("[innerWidth, innerHeight]"); await k.olcu(420, 640); await uyu(500);
      require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/s2-ayri-pencere.png`, (await p.webContents.capturePage()).toPNG()); await k.olcu(g0[0], g0[1]); }
    if ((await k.tikla(`$document.querySelector("#bolum-sohbet .sohbet-arac .onay")`)) !== "tamam") neden.push("'Her zaman üstte'ye basılamadı");
    await uyu(300);
    if (!(await k.js(`__sp.d.ustte === true && document.querySelector("#bolum-sohbet .sohbet-arac .onay input").checked`))) neden.push("'Her zaman üstte' isteği gitmedi ya da anahtar açılmadı");
    // Dar pencerede taşma yok (en küçük pencere 300 px)
    const g = await k.js("[innerWidth, innerHeight]");
    await k.olcu(300, 420); await uyu(400);
    const r5 = await k.js(`(function () { var b = document.getElementById("bolum-sohbet"), a = b.querySelector(".sohbet-arac"), sonuc = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) sonuc.push("sayfa yatay taşıyor");
      if (a && a.scrollWidth > a.clientWidth + 1) sonuc.push("araç satırı taşıyor");
      [].forEach.call(a ? a.children : [], function (c) { var r = c.getBoundingClientRect(); if (r.right > innerWidth + 0.5) sonuc.push("araç satırında kesilen öğe"); });
      return sonuc; })()`);
    if (r5 && r5.length) neden.push("300 px: " + r5.join(", "));
    if (g) await k.olcu(g[0], g[1]);
    if ((await k.tikla(`$[].filter.call(document.querySelectorAll("#bolum-sohbet .sohbet-arac button"), function (b) { return b.getClientRects().length && b.textContent.trim() === T("a.sohbet.yerineAl"); })[0]`)) !== "tamam") neden.push("ayrı pencerede 'Yerine al'a basılamadı");
    await uyu(300);
    if (!(await k.js(`__sp.cagri.indexOf("kapat") >= 0`))) neden.push("ayrı pencereden yerine al isteği gitmedi");

    // 5) Küçük 4: Paneller'de cihazın "açılınca ne göstersin" listesinde Sohbet
    if (!(await yukle(""))) return neden.concat("ana kipe dönülemedi").join(" | ");
    const r6 = await k.js(`(async function () { ${HAZIRLA}
      var c = { id: "s2-deneme", ad: "Deneme", tur: "telefon" };
      cihazPaneli(c); await u(400);
      var sec = [].filter.call(document.querySelectorAll("select"), function (s) { return gor(s) && [].some.call(s.options, function (o) { return o.value === "bolum:obs"; }); })[0];
      if (!sec) hata.push("açılınca ne göstersin listesi bulunamadı");
      else if (![].some.call(sec.options, function (o) { return o.value === "bolum:sohbet" && o.textContent.trim() === T("h.genel.sohbet"); })) hata.push("listede Sohbet yok");
      if (typeof panelKapat === "function") panelKapat(); await u(200);
      var g = bilgisayarGorevi({ acilis: "bolum:sohbet", kilit: true });
      if (!g || g.bolum !== "sohbet") hata.push("Sohbet görevi tanınmıyor: " + JSON.stringify(g));
      return { hata: hata }; })()`, 10000);
    if (!r6 || r6.hata.length) neden.push(r6 ? r6.hata.join(" | ") : "açılış listesi ölçülemedi");
  } finally {
    await k.js(`(function () { baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: false }); return true; })()`).catch(() => {});
    await p.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: kopru.identifier }).catch(() => {});
    await uyu(400);
    await yukle("");
  }
  return neden.length ? neden.join(" | ") : true;
}

async function s2t(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    ${PLATFORM}
    await u(300);
    var c = buCihazKaydi(); if (!c) return { hata: ["telefonun cihaz kaydı yok"] };
    ver({ tip: "sohbet", yeni: [satir(), satir()] });
    ver({ tip: "widget", id: "izleyici", veri: { liste: [{ kaynak: "twitch", durum: "canli", sayi: 42 }], toplam: 42 } });
    await u(200);
    if (SH.satirlar.length < 2 || !WIDGET_VERI.izleyici) hata.push("hazırlık: satır ya da sayı yok");
    // Hak kapanır: "Bu cihaz ne göstersin" → Sadece panel (kayıt bilgisayardan gelir; burada ayar mesajı tetiklenir)
    var eskiGoster = c.goster; c.goster = "panel";
    ver({ tip: "ayarlar" }); await u(300);
    if (SH.satirlar.length) hata.push("hak kapanınca sohbet satırları kaldı: " + SH.satirlar.length);
    if (WIDGET_VERI.izleyici) hata.push("hak kapanınca izleyici sayısı kaldı");
    if (SH.izleyici && gor(SH.izleyici) && SH.izleyici.textContent.indexOf("42") >= 0) hata.push("şeritte eski sayı görünüyor");
    if (eskiGoster === undefined) delete c.goster; else c.goster = eskiGoster;
    ver({ tip: "ayarlar" }); await u(200);
    // Bilgisayar cihazı Sohbet'e kilitler
    c.acilis = "bolum:sohbet"; c.kilit = true; gorevUygula(); await u(400);
    if (aktifBolum !== "sohbet" || !gor(bolum())) hata.push("Sohbet'e kilitli cihaz Sohbet'i açmadı: " + aktifBolum);
    delete c.acilis; delete c.kilit; gorevUygula(); bolumAc("deck", true); await u(200);
    if (document.body.classList.contains("gorev-kilit")) hata.push("kilit kalkmadı");
    return { hata: hata }; })()`, 15000);
  await k.js(`(function () { baglanti.gonder({ tip: "baglantiIste" }); return true; })()`).catch(() => {});
  await uyu(400);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

module.exports = { senaryolar: [
  { ad: "S2 Sohbet ayrı pencere: al, yerine al, pencere kipi, üstte, yenilenince Sohbet'te, açılış listesinde Sohbet (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: s2 },
  { ad: "S2t Sohbet: hak kapanınca eski satır ve sayı kalkar, Sohbet'e kilitli cihaz (telefon)", cihaz: "telefon", birKez: true, calis: s2t },
] };
