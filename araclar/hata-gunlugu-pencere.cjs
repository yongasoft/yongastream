// Hata günlüğü denemesinin penceresi (HG 1. parça): hata-gunlugu-denetim.mjs başlatır, kendi başına çalıştırılmaz.
// Kopya sunucudaki arayüz bilgisayar ve telefon olarak gizli pencerede açılır; yakalayıcı (js/hata-yakalayici.js) sayfada yoksa
// yüklenir; bir bölüm açılır, deneme düğmesine basılır (iz), sonra bilerek sayfa hatası, reddedilen söz ve konsol hatası üretilir.
// Günlüğü hata-gunlugu-denetim.mjs okur. Gerçek tuş/fare yok; sonuç HG_CIKTI dosyasına.
const fs = require("node:fs");
const { app, uyu, uygulamaKur, pencereAc, cihazAc } = require("./pencere-ortak.cjs");

const CIKTI = process.env.HG_CIKTI;
const s = { adimlar: [], hata: "" };
const YUKLE = `(function () {
  if (window.hataYakalayiciKurulu) return true;
  return new Promise(function (c) { var e = document.createElement("script"); e.src = "js/hata-yakalayici.js"; e.onload = function () { c(true); }; e.onerror = function () { c(false); }; document.head.appendChild(e); });
})()`;
const URET = (ek) => `(function () {
  bolumAc("ayar");
  var d = document.createElement("button"); d.setAttribute("aria-label", "HG-dugme"); document.body.appendChild(d); d.click(); d.remove();
  setTimeout(function () { throw new Error("HG-${ek}-sayfa-hatasi"); }, 0);
  setTimeout(function () { Promise.reject(new Error("HG-${ek}-soz")); }, 300);
  setTimeout(function () { console.error("HG-${ek}-konsol"); }, 600);
  return true;
})()`;

// HG 2. parça: sessiz arayüz sorunları bilerek geri getirilir (sadece bilgisayarda): aynı pencere iki kez, içi boş karartma,
// hata yalıtımına düşen bölüm, 4,5 sn donma. Sonra hepsi kaldırılır.
const SESSIZ = `(async function () {
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var p1 = Parca.pencere({ baslik: "HG-cift", icerik: [] }), p2 = Parca.pencere({ baslik: "HG-cift", icerik: [] });
  var bos = document.createElement("div"); bos.className = "onay-perde"; bos.setAttribute("aria-modal", "true"); bos.setAttribute("aria-label", "HG-bos"); document.body.appendChild(bos);
  bolumKoru("hgdeneme", function () { throw new Error("HG-bolum"); });
  await u(2500);
  if (p1 && p1.kapat) p1.kapat(); if (p2 && p2.kapat) p2.kapat();
  await u(5000);
  var t = Date.now(); while (Date.now() - t < 4500) { /* bilerek donma */ }
  await u(2500);
  bos.remove();
  return true;
})()`;
uygulamaKur().then(async () => {
  try {
    for (const [cihaz, ek, g, h] of [["bilgisayar", "pc", 1366, 900], ["telefon", "tel", 390, 844]]) {
      if (cihaz === "telefon" && !process.env.KOPYA_TEL) { s.adimlar.push({ ad: cihaz, ok: null }); continue; }
      const p = pencereAc();
      const acildi = await cihazAc(p, cihaz, g, h);
      const yuklendi = acildi && await p.js(YUKLE);
      s.adimlar.push({ ad: cihaz, ok: !!(acildi && yuklendi), bilgi: acildi ? "yakalayıcı yüklenemedi" : "arayüz hazır olmadı" });
      if (acildi && yuklendi) { await p.js(URET(ek)); await uyu(1800); }
      if (acildi && yuklendi && cihaz === "bilgisayar") { s.sessiz = await p.js(SESSIZ, 30000).catch((h) => h.message); await uyu(1500); }
      p.destroy();
    }
  } catch (h) { s.hata = String(h && h.stack || h); }
  try { fs.writeFileSync(CIKTI, JSON.stringify(s)); } catch { /* yazılamadı */ }
  app.exit(0);
});
