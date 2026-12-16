// Z6 Not 14 ve Not 29: OBS'e gönderilen bantlar (tiklama-senaryolar.cjs listesine ekler). Sahte OBS (salt okunur kip: değiştirme
// istekleri "tamam" der, hiçbir şey yazmaz); gerçek OBS'e dokunulmaz. Giden komutlar sayfada baglanti.komut sarılarak okunur, sonra geri konur.
//   BO-1  bilgisayar (Not 14): deneme bilgi bandı kurulur → Düzenleyici'deki bant penceresinde "OBS'e ekle" → ekranKaynakEkle bantId ile
//         gider, cevapta bant açıldı, cihazlardaki bant durumu "açık" olur (kapalı bant OBS'te boş sayfa demekti); sonunda eski liste geri yüklenir.
//   BO-2  bilgisayar (Not 29): Ekranlar → Sosyal bant → "Bant şu an yayında açık" anahtarı kayan banttaki gibi hemen çalışır: kapatınca
//         ortak ayarda kapalı (Kaydet'e basmadan), açınca bantGoster gider; paneldeki Sosyal bant ve Kayan bant düğmelerinde "gizlenmiş /
//         altında kalmış" uyarısı yok (OBS'te öne alma sunucuda: node araclar/bant-obs-deneme.mjs). Sonunda eski durum geri konur.
// OBS'teki öne alma (gizliyse aç, altta ise en üste, yoksa ekle) sahte OBS'in yazılır kipini isteyen ayrı denemededir: araclar/bant-obs-deneme.mjs.
const { uyu } = require("./pencere-ortak.cjs");

const ORTAK = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
`;
// Sayfada: sahte OBS'ten sahneler gelene kadar bekle, giden komutları kaydet
const HAZIRLA = `(async function () { ${ORTAK}
  for (var i = 0; i < 80 && !(typeof OBS !== "undefined" && OBS && OBS.sahneler && OBS.sahneler.length); i++) await u(100);
  if (!OBS || !OBS.sahneler || !OBS.sahneler.length) return { hata: ["sahte OBS'ten sahne gelmedi"] };
  if (!tanimYazar()) return { hata: ["bu cihaz tanım yazamıyor (bilgisayar ya da Sahip olmalı)"] };
  window.__bo = []; window.__boEski = baglanti.komut;
  baglanti.komut = function (t, v) { window.__bo.push([t, JSON.parse(JSON.stringify(v || {}))]); return window.__boEski.apply(this, arguments); };
  return { hata: [] }; })()`;
const BIRAK = `(function () { if (window.__boEski) baglanti.komut = window.__boEski; window.__boEski = null; panelKapat(); bolumAc("deck", true); return true; })()`;
const gitti = (tur) => `(window.__bo || []).filter(function (x) { return x[0] === ${JSON.stringify(tur)}; }).pop() || null`;

async function bekle(k, ifade, ms = 6000) {
  const son = Date.now() + ms;
  for (;;) { const r = await k.js(`(function () { try { return ${ifade}; } catch (e) { return null; } })()`); if (r) return r; if (Date.now() > son) return null; await uyu(100); }
}

async function bo1(k) {
  const l = [];
  const h = await k.js(HAZIRLA, 20000);
  if (!h || h.hata.length) { await k.js(BIRAK); return h ? h.hata.join(" | ") : "hazırlanamadı"; }
  const eski = await k.js(`JSON.stringify([BANT_TANIM, CUBUK_TANIM])`);
  try {
    const kur = await k.js(`(async function () { try { await yayinEkranKaydet(BANT_TANIM.concat([{ id: "boDeneme", ad: "BO deneme", ogeler: [{ id: "a", yazi: "!bo", resim: "" }], akis: "sirayla", ogeSure: 5, gorunSure: 0, aralik: 0, gorunus: {} }]), CUBUK_TANIM); return true; } catch (e) { return e.message; } })()`, 12000);
    if (kur !== true) return "deneme bandı kaydedilemedi: " + kur;
    if (!(await bekle(k, `bantBul("boDeneme")`))) return "deneme bandı cihaza gelmedi";
    if (await k.js(`!!bantBul("boDeneme").acik`)) l.push("yeni bant açık başladı (kapalı başlamalı)");
    await k.js(`(function () { bantDuzenle(BANT_TANIM.filter(function (x) { return x.id === "boDeneme"; })[0], false); return true; })()`);
    const t = await k.tikla(`$[].filter.call(document.querySelectorAll("#katman .obs-ekle-satir .dugme"), function (b) { return b.getClientRects().length && (b.getAttribute("data-ipucu") || b.textContent.trim()) === T("a.ekranlar.obsEEkle"); })[0]`);
    if (t !== "tamam") return l.concat("bant penceresinde \"OBS'e ekle\"ye basılamadı: " + t).join(" | ");
    const g = await bekle(k, gitti("ekranKaynakEkle"));
    if (!g || g[1].bantId !== "boDeneme" || !g[1].sahneUuid) l.push("ekranKaynakEkle bantId ile gitmedi: " + JSON.stringify(g));
    if (!(await bekle(k, `bantBul("boDeneme") && bantBul("boDeneme").acik`))) l.push("OBS'e eklenen bant açılmadı (OBS'te boş sayfa kalır: Not 14)");
    if (!(await bekle(k, `[].some.call(document.querySelectorAll(".toast"), function (t) { return /yongastream/.test(t.textContent); })`))) l.push("eklenince kısa bildirim görünmedi");
  } finally {
    await k.js(`(async function () { var e = JSON.parse(${JSON.stringify(eski || "[[],[]]")}); try { await yayinEkranKaydet(e[0], e[1]); } catch (x) {} return true; })()`, 12000);
    await k.js(BIRAK);
  }
  return l.length ? l.join(" | ") : true;
}

async function bo2(k) {
  const l = [];
  const h = await k.js(HAZIRLA, 20000);
  if (!h || h.hata.length) { await k.js(BIRAK); return h ? h.hata.join(" | ") : "hazırlanamadı"; }
  const eski = await k.js(`JSON.stringify([V.ekranlar.bant.acik, V.ekranlar.kayan.acik, V.ekranlar.kayan.yazi])`);
  const ANAHTAR = `$[].filter.call(document.querySelectorAll("#ekranAyarlari label.onay, label.onay"), function (x) { return x.getClientRects().length && x.textContent.indexOf(T("a.ekranlar.bantSuAnYayinda")) >= 0; })[0]`;
  const UYARI = `[].some.call(document.querySelectorAll(".toast"), function (t) { return /gizlen|altında kal|hidden in this scene|under another/i.test(t.textContent); })`;
  try {
    await k.js(`(function () { bolumAc("ekran", true); ekranAc("bant"); return true; })()`);
    if (!(await bekle(k, ANAHTAR.slice(1)))) return "Sosyal bant sekmesinde \"Bant şu an yayında açık\" anahtarı yok";
    if (await k.js(`V.ekranlar.bant.acik === false`)) { await k.tikla(ANAHTAR); await uyu(600); }
    await k.js(`(function () { window.__bo.length = 0; return true; })()`);
    // Kapat: ortak ayarda kapalı, komut gitmez
    const t1 = await k.tikla(ANAHTAR);
    if (t1 !== "tamam") return "anahtara basılamadı: " + t1;
    if (!(await bekle(k, `V.ekranlar.bant.acik === false`))) l.push("kapatınca ortak ayarda kapalı olmadı (Kaydet beklememeli)");
    if (!(await bekle(k, `[].some.call(document.querySelectorAll(".toast"), function (t) { return t.textContent.indexOf(T("a.ekranlar.sosyalBantKapandi")) >= 0; })`))) l.push("\"Sosyal bant kapandı\" bildirimi yok");
    // Aç: bantGoster gider, bant açık
    await uyu(400);
    const t2 = await k.tikla(ANAHTAR);
    if (t2 !== "tamam") l.push("anahtara ikinci kez basılamadı: " + t2);
    if (!(await bekle(k, gitti("bantGoster")))) l.push("açınca bantGoster gitmedi");
    if (!(await bekle(k, `V.ekranlar.bant.acik !== false`))) l.push("açınca ortak ayarda açık olmadı");
    // Paneldeki düğmeler: uyarı yok
    await k.js(`(function () { V.ekranlar.kayan.yazi = V.ekranlar.kayan.yazi || "BO deneme"; return true; })()`);
    await k.js(`(async function () { await calistir({ gorev: { tur: "bantGoster" }, yazi: "" }); await calistir({ gorev: { tur: "kayanBant" }, yazi: "" }); return true; })()`, 12000);
    await uyu(800);
    if (await k.js(UYARI)) l.push("bant düğmesinde \"gizlenmiş / altında kalmış\" uyarısı çıktı");
  } finally {
    await k.js(`(function () { var e = JSON.parse(${JSON.stringify(eski || '[true,false,""]')}); V.ekranlar.bant.acik = e[0]; V.ekranlar.kayan.acik = e[1]; V.ekranlar.kayan.yazi = e[2]; kaydet(); if (!e[1]) baglanti.komut("kayanBant", { acik: false, sure: 0 }).catch(function () {}); return true; })()`);
    await k.js(BIRAK);
  }
  return l.length ? l.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "BO-1 Bilgisayar: bilgi bandı OBS'e eklenince açılır (Not 14)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: bo1 },
  { ad: "BO-2 Bilgisayar: sosyal bant kayan bant gibi açılıp kapanır, bant düğmelerinde uyarı yok (Not 29)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: bo2 },
] };
