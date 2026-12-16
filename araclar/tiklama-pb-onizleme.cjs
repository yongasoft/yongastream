// İş kartı PB, 7: Sohbet'te yayın önizlemesi (arayuz/js/onizleme.js, onizleme.html). Liste sahte "onizleme" mesajıyla verilir (sunucu
// tarafını saldırı denemesi 45 ölçer); oynatıcı çerçevesi kurulur ama görüntü beklenmez (gerçek oynatıcı denemesi kartta).
// PB-7 bilgisayar: "Yayını izle" araç satırında, basınca alan açılır · iki platformda "Tekini oynat" seçili, platform seçimi, tek oynatıcı:
//   önizleme sayfasının içinde resmî oynatıcı (adres sunucudan, Referer köken, autoplay izni), en az platformun alt sınırı (300 px) ·
//   platform değişince öbürü · "Hepsini oynat" önce uyarı sorar, Vazgeç'te tek kalır, onayda iki oynatıcı · yayın yokken "Yayın yok" ·
//   başka bölüme geçince oynatıcılar kalkar ve düğme "Yayını izle"ye döner.
// PB-7t telefon: oynatıcısı bu cihazda açılmayan platformda oynatıcı yok, "Uygulamada aç" platformun izleme adresini açar · dar ekranda
//   (360 px) araç satırı ve sayfa taşmaz.
const { uyu } = require("./pencere-ortak.cjs");
const { session } = require("electron");
// Deneme dış siteye gitmez: oynatıcı kökenlerine istek senaryo boyunca kesilir (çerçeve ve içindeki öğenin adresi yine ölçülür)
const OYNATICI = /^https:\/\/(player\.twitch\.tv|www\.youtube\.com)\//;
function disariKes(ac) { session.defaultSession.webRequest.onBeforeRequest(ac ? (d, cb) => cb(OYNATICI.test(d.url) ? { cancel: true } : {}) : null); }

const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [], ver = function (m) { window.__z5ws.onmessage({ data: JSON.stringify(m) }); };
  var bolum = function () { return document.getElementById("bolum-sohbet"); };
  var alan = function () { return bolum().querySelector(".sohbet-onizleme"); };
  var oynaticilar = function () { return [].filter.call(alan().querySelectorAll(".oz-oynatici > iframe"), gor); };
  var ic = function (f) { try { var o = f.contentDocument && f.contentDocument.querySelector("iframe"); return o ? { src: o.src, ref: o.referrerPolicy, izin: o.allow } : null; } catch (e) { return null; } };
  var segDugme = function (yazi) { return [].filter.call(alan().querySelectorAll(".segment button"), function (b) { return gor(b) && b.textContent.trim() === yazi; })[0] || null; };
`;
const PLATFORM = `ver({ tip: "baglantilar", sifreleme: true, liste: [
  { id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "", denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } },
  { id: "youtube", ad: "YouTube", simge: "canli", platformlar: ["youtube"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "", denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] });`;
const TW = "https://player.twitch.tv/?channel=denemekanal&parent=localhost&muted=true", YT = "https://www.youtube.com/embed/AAAAAAAAAAA?autoplay=1&mute=1&playsinline=1";
const IZLE_TW = "https://www.twitch.tv/denemekanal";
const izleDugmesi = `$document.querySelector("#bolum-sohbet .sohbet-arac .oz-ac")`;

// "Yayını izle"ye basınca sunucu gerçek (kopya ortamda boş) listeyi gönderir; sahte liste ondan sonra yeniden verilir
async function listeVer(k, liste) {
  await uyu(500);
  await k.js(`(function () { window.__z5ws.onmessage({ data: JSON.stringify({ tip: "onizleme", liste: ${JSON.stringify(liste)} }) }); return true; })()`);
  await uyu(600);
}
async function hazirla(k, liste) {
  return k.js(`(async function () { ${HAZIRLA}
    ${PLATFORM} await u(300);
    if (!sohbetVar()) return { hata: ["platform bağlıyken Sohbet görünmedi"] };
    bolumAc("sohbet"); await u(400);
    ver({ tip: "onizleme", liste: ${JSON.stringify(liste)} }); await u(100);
    var d = bolum().querySelector(".sohbet-arac .oz-ac");
    if (!gor(d) || d.textContent.trim() !== T("a.onizleme.izle")) hata.push("araç satırında 'Yayını izle' yok");
    if (gor(alan())) hata.push("önizleme alanı basmadan açık");
    return { hata: hata }; })()`, 15000);
}
async function temizle(k) {
  await k.js(`(function () { if (typeof yayinIzleKapat === "function") yayinIzleKapat(); OZ.liste = []; OZ.kip = "tek"; baglanti.gonder({ tip: "baglantiIste" }); bolumAc("deck", true); return true; })()`).catch(() => {});
  await uyu(400);
}

async function pb7(k) {
  const neden = [];
  disariKes(true);
  try {
    const L = [{ kaynak: "twitch", oynatici: TW, izle: IZLE_TW }, { kaynak: "youtube", oynatici: YT, izle: "https://www.youtube.com/watch?v=AAAAAAAAAAA" }];
    const r0 = await hazirla(k, L);
    if (!r0 || r0.hata.length) return r0 ? r0.hata.join(" | ") : "ölçülemedi";
    if ((await k.tikla(izleDugmesi)) !== "tamam") return "'Yayını izle'ye basılamadı";
    await listeVer(k, L);
    const r1 = await k.js(`(async function () { ${HAZIRLA}
      if (!gor(alan())) return { hata: ["basınca önizleme alanı açılmadı"] };
      var d = bolum().querySelector(".sohbet-arac .oz-ac");
      if (d.textContent.trim() !== T("a.onizleme.kapat") || d.getAttribute("aria-pressed") !== "true") hata.push("düğme 'İzlemeyi kapat' olmadı");
      var t = segDugme(T("a.onizleme.tekini")); if (!t || !t.classList.contains("secili")) hata.push("'Tekini oynat' seçili değil");
      if (!segDugme("Twitch") || !segDugme("YouTube")) hata.push("platform seçimi yok");
      var f = oynaticilar(); if (f.length !== 1) return { hata: hata.concat("tek oynatıcı yerine " + f.length) };
      if (!/\\/onizleme\\.html$/.test(f[0].src)) hata.push("oynatıcı önizleme sayfasının içinde değil: " + f[0].src);
      for (var i = 0; i < 30 && !ic(f[0]); i++) await u(100);
      var o = ic(f[0]);
      if (!o || o.src !== ${JSON.stringify(TW)}) hata.push("resmî oynatıcı konmadı ya da adres farklı: " + JSON.stringify(o));
      else { if (o.ref !== "strict-origin-when-cross-origin") hata.push("oynatıcının Referer kuralı: " + o.ref); if (!/autoplay/.test(o.izin) || !/autoplay/.test(f[0].allow)) hata.push("autoplay izni yok"); }
      if (f[0].getBoundingClientRect().height < 299) hata.push("oynatıcı platformun en kısa boyundan (300) kısa: " + f[0].getBoundingClientRect().height);
      return { hata: hata }; })()`, 15000);
    if (!r1 || r1.hata.length) neden.push(r1 ? r1.hata.join(" | ") : "açılış ölçülemedi");
    if ((await k.tikla(`$[].find.call(document.querySelectorAll("#bolum-sohbet .sohbet-onizleme .segment button"), function (b) { return b.textContent.trim() === "YouTube"; })`)) !== "tamam") neden.push("YouTube seçimine basılamadı");
    await uyu(800);
    const r2 = await k.js(`(async function () { ${HAZIRLA}
      var f = oynaticilar(); if (f.length !== 1) return { hata: ["platform değişince oynatıcı sayısı " + f.length] };
      for (var i = 0; i < 30 && !ic(f[0]); i++) await u(100);
      var o = ic(f[0]); if (!o || o.src !== ${JSON.stringify(YT)}) hata.push("YouTube oynatıcısı gelmedi: " + JSON.stringify(o));
      return { hata: hata }; })()`, 10000);
    if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "platform değişimi ölçülemedi");
    // Hepsini oynat: önce uyarı; Vazgeç'te tek kalır
    const hepsini = `$[].find.call(document.querySelectorAll("#bolum-sohbet .sohbet-onizleme .segment button"), function (b) { return b.textContent.trim() === T("a.onizleme.hepsini"); })`;
    if ((await k.tikla(hepsini)) !== "tamam") neden.push("'Hepsini oynat'a basılamadı");
    await uyu(500);
    const r3 = await k.js(`(function () { var p = [].filter.call(document.querySelectorAll(".onay-perde"), function (x) { return x.getClientRects().length; }).pop();
      return p ? p.textContent.indexOf(T("a.onizleme.hepsiniUyari")) >= 0 : false; })()`);
    if (!r3) neden.push("'Hepsini oynat' uyarı sormadı");
    if ((await k.tikla(`$[].filter.call(document.querySelectorAll(".onay-perde button"), function (b) { return b.getClientRects().length && b.textContent.trim() === T("a.ayarMenusu.vazgec"); }).pop()`)) !== "tamam") neden.push("uyarıda Vazgeç'e basılamadı");
    await uyu(600);
    const r4 = await k.js(`(async function () { ${HAZIRLA}
      var t = segDugme(T("a.onizleme.tekini")); if (!t || !t.classList.contains("secili") || oynaticilar().length !== 1) hata.push("Vazgeç'te 'Tekini oynat'a dönmedi");
      return { hata: hata }; })()`);
    if (!r4 || r4.hata.length) neden.push(r4 ? r4.hata.join(" | ") : "vazgeç ölçülemedi");
    if ((await k.tikla(hepsini)) !== "tamam") neden.push("'Hepsini oynat'a ikinci kez basılamadı");
    await uyu(500);
    if ((await k.tikla(`$[].filter.call(document.querySelectorAll(".onay-perde button"), function (b) { return b.getClientRects().length && b.textContent.trim() === T("a.onizleme.hepsini"); }).pop()`)) !== "tamam") neden.push("uyarıda onaya basılamadı");
    await uyu(1000);
    const r5 = await k.js(`(async function () { ${HAZIRLA}
      var f = oynaticilar(); if (f.length !== 2) hata.push("hepsinde iki oynatıcı yerine " + f.length);
      if (segDugme("Twitch")) hata.push("hepsinde platform seçimi hâlâ görünüyor");
      // Başka bölüme geçince oynatıcılar kalkar
      bolumAc("deck", true); await u(300);
      if (alan().querySelector("iframe")) hata.push("bölümden çıkınca oynatıcı kaldı");
      if (OZ.acik) hata.push("bölümden çıkınca önizleme açık kaldı");
      bolumAc("sohbet"); await u(300);
      var d = bolum().querySelector(".sohbet-arac .oz-ac");
      if (gor(alan()) || d.textContent.trim() !== T("a.onizleme.izle")) hata.push("geri gelince kapalı ve 'Yayını izle' değil");
      // Yayın yok
      d.click(); await u(500); ver({ tip: "onizleme", liste: [] }); await u(200);
      if (!gor(alan()) || alan().textContent.indexOf(T("a.onizleme.yayinYok")) < 0 || alan().querySelector("iframe")) hata.push("yayın yokken 'Yayın yok' görünmüyor");
      d.click(); await u(200);
      return { hata: hata }; })()`, 15000);
    if (!r5 || r5.hata.length) neden.push(r5 ? r5.hata.join(" | ") : "hepsi ölçülemedi");
  } finally { await temizle(k); disariKes(false); }
  return neden.length ? neden.join(" | ") : true;
}

async function pb7t(k) {
  const neden = [];
  try {
    const L = [{ kaynak: "twitch", oynatici: "", izle: IZLE_TW }];
    const r0 = await hazirla(k, L);
    if (!r0 || r0.hata.length) return r0 ? r0.hata.join(" | ") : "ölçülemedi";
    if ((await k.tikla(izleDugmesi)) !== "tamam") return "'Yayını izle'ye basılamadı";
    await listeVer(k, L);
    const r1 = await k.js(`(async function () { ${HAZIRLA}
      if (!gor(alan())) return { hata: ["önizleme alanı açılmadı"] };
      if (alan().querySelector("iframe")) hata.push("oynatıcısı açılmayan platformda çerçeve var");
      if (alan().textContent.indexOf(T("a.onizleme.oynatilamiyor")) < 0) hata.push("'bu cihazda oynatılamıyor' yok");
      if (segDugme(T("a.onizleme.tekini"))) hata.push("tek platformda Tekini/Hepsini seçimi var");
      if (document.documentElement.scrollWidth > innerWidth + 1) hata.push("sayfa yatay taşıyor");
      var a = bolum().querySelector(".sohbet-arac"); if (a.scrollWidth > a.clientWidth + 1) hata.push("araç satırı taşıyor");
      window.__acilan = []; window.__eskiAc = window.open; window.open = function (u) { __acilan.push(u); return null; };
      return { hata: hata }; })()`);
    if (!r1 || r1.hata.length) neden.push(r1 ? r1.hata.join(" | ") : "ölçülemedi");
    if ((await k.tikla(`$[].find.call(document.querySelectorAll("#bolum-sohbet .sohbet-onizleme button"), function (b) { return b.getClientRects().length && b.textContent.trim() === T("a.onizleme.uygulamadaAc"); })`)) !== "tamam") neden.push("'Uygulamada aç'a basılamadı");
    await uyu(300);
    const acilan = await k.js(`(function () { var l = window.__acilan || []; if (window.__eskiAc) window.open = window.__eskiAc; return l; })()`);
    if (!Array.isArray(acilan) || acilan.length !== 1 || acilan[0] !== IZLE_TW) neden.push("'Uygulamada aç' platformun izleme adresini açmadı: " + JSON.stringify(acilan));
  } finally { await temizle(k); }
  return neden.length ? neden.join(" | ") : true;
}

// KU-2: oynatıcının yerine kötü bir sayfa konur (dış siteye gidilmez). Kullanıcı dokunmuş gibi (userGesture) pencere açmayı ve programın
// sayfasını başka yere götürmeyi dener; ikisi de olmamalı, sayfanın kendi betiği ise çalışmalı (oynatıcı betiksiz çalışmaz).
async function ku2(k) {
  const neden = [], p = session.defaultSession.protocol;
  p.handle("https", () => new Response("<body><script>window.calisti = 1</script></body>", { headers: { "Content-Type": "text/html" } }));
  try {
    const L = [{ kaynak: "twitch", oynatici: TW, izle: IZLE_TW }];
    const r0 = await hazirla(k, L);
    if (!r0 || r0.hata.length) return r0 ? r0.hata.join(" | ") : "ölçülemedi";
    if ((await k.tikla(izleDugmesi)) !== "tamam") return "'Yayını izle'ye basılamadı";
    await listeVer(k, L); await uyu(800);
    const { webContents } = require("electron");
    const cerceve = webContents.getAllWebContents().flatMap((w) => w.mainFrame.framesInSubtree.map((f) => ({ w, f }))).find((x) => x.f.url.startsWith("https://player.twitch.tv/"));
    if (!cerceve) return "oynatıcı çerçevesi bulunamadı";
    const once = cerceve.w.getURL(), giden = [], izle = (e, url) => { giden.push(url || e.url); e.preventDefault(); };
    cerceve.w.on("will-navigate", izle);
    try {
      const r = await cerceve.f.executeJavaScript(`(function () { var s = { calisti: window.calisti === 1 };
        try { s.pencere = !!window.open("https://kotu.invalid/"); } catch (e) { s.pencere = false; }
        s.ustHata = ""; try { top.location.href = "https://kotu.invalid/ust"; } catch (e) { s.ustHata = e.name; } return s; })()`, true);
      await uyu(500);
      if (!r || !r.calisti) neden.push("oynatıcının kendi betiği çalışmadı");
      if (!r || r.ustHata !== "SecurityError" || giden.length || cerceve.w.getURL() !== once) neden.push("oynatıcı programın sayfasını başka yere götürebildi: " + JSON.stringify([r, giden]));
      // Pencere isteği programın penceresine hiç ulaşmamalı (masaüstü onu dış tarayıcıya verirdi): isteği sayan işleyiciyle ikinci kez
      const istenen = []; cerceve.w.setWindowOpenHandler(({ url }) => { istenen.push(url); return { action: "deny" }; });
      await cerceve.f.executeJavaScript(`void window.open("https://kotu.invalid/iki")`, true); await uyu(400);
      cerceve.w.setWindowOpenHandler(() => ({ action: "deny" }));
      if ((r && r.pencere) || istenen.length) neden.push("oynatıcı pencere açtırabildi: " + istenen.join(", "));
    } finally { cerceve.w.removeListener("will-navigate", izle); }
    // Engellenen iki denemenin tarayıcı kaydı beklenen şeydir; öbür konsol hataları bulgu olarak kalır
    const konsol = k.durum().p.konsol;
    for (let i = konsol.length - 1; i >= 0; i--) if (/sandboxed/.test(konsol[i]) && /kotu\.invalid|player\.twitch\.tv/.test(konsol[i])) konsol.splice(i, 1);
  } finally { p.unhandle("https"); await temizle(k); }
  return neden.length ? neden.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "KU-2 Yayın önizlemesi: oynatıcının içindeki sayfa pencere açtıramaz, programın sayfasını götüremez (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: ku2 },
  { ad: "PB-7 Yayın önizlemesi: Yayını izle, tekini/hepsini (uyarıyla), oynatıcı önizleme sayfasında, bölümden çıkınca durur, yayın yok (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb7 },
  { ad: "PB-7t Yayın önizlemesi: açılmayan platformda Uygulamada aç, dar ekranda taşma yok (telefon)", cihaz: "telefon", birKez: true, calis: pb7t },
] };
