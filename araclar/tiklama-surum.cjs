// Tıklama bekçisinin yeni sürüm senaryosu (kart YD C; tiklama-senaryolar.cjs listesine ekler; tek başına: -- --senaryo YD-C1).
//   YD-C1  Bilgisayar, Ayarlar → Genel → Hakkında: anahtar açık gelir, kapatınca veri klasörüne yazılır; yeni sürüm gelince satır ve zilde
//          kayıt çıkar, "İndirme sayfasını aç" sadece sabit adresi açar; anahtar kapanınca satır gider.
//   YD-C2  YouTube'da "Hesabı bağla"nın altında tek cümle ve iki bağlantı (şartlar, gizlilik politikası; adresler sunucudaki parçadan);
//          şart vermeyen platformda yok; Hakkında'da "Gizlilik" sayfası. Hiçbiri gerçekten açılmaz (window.open taklit).
// Sunucunun "surumDurumu" mesajı açık bağlantıya taklit olarak verilir (kopya ortamda istek atılmaz); sunucunun onu ne zaman gönderdiği:
// araclar/guvenlik-surum.mjs. YD_GORUNTU=<klasör>: kartın görüntüsü gözle bakış için.
const fs = require("fs"), path = require("path");
const { uyu } = require("./pencere-ortak.cjs");
const VERI = process.env.KOPYA_PROFIL ? path.join(path.dirname(process.env.KOPYA_PROFIL), "veri") : "";
const bekle = async (k, ifade, ms = 5000) => { for (let t = 0; t < ms; t += 100) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); } return false; };
const KAP = `document.getElementById("hakkindaIcerik")`, GIRDI = `${KAP}.querySelector('input[type="checkbox"]')`;
const ZIL = `BILDIRIMLER.filter(function (b) { return b.yeni && b.metin.indexOf("98.7.6") >= 0; }).length`;

async function yeniSurum(k) {
  const l = [], dosya = path.join(VERI, "surum-bildirimi.json"), acikMi = () => JSON.parse(fs.readFileSync(dosya, "utf8")).acik;
  try {
    await k.olcu(1366, 800);
    await k.js(`(function () { var asil = WebSocket.prototype.send; WebSocket.prototype.send = function (v) { window.__ydWs = this; return asil.call(this, v); };
      baglanti.gonder({ tip: "surumIste" }); WebSocket.prototype.send = asil; ayarGrup = "genel"; bolumAc("ayar"); return true; })()`);
    if (!(await bekle(k, `${KAP} && ${GIRDI} && __tk.gor(${KAP})`))) return "Hakkında'da \"Yeni sürümü haber ver\" anahtarı yok";
    if (!(await k.js(`${GIRDI}.checked`))) l.push("anahtar açık gelmedi");
    if (await k.js(`${KAP}.textContent.includes(T("a.hakkinda.indirmeSayfasi"))`)) l.push("yeni sürüm yokken indirme düğmesi var");
    const mesaj = (m) => k.js(`__ydWs.dispatchEvent(new MessageEvent("message", { data: ${JSON.stringify(JSON.stringify({ tip: "surumDurumu", acik: true, ...m }))} })), true`);
    await mesaj({ yeni: "<b>9.9.9</b>" });
    if (await k.js(`${KAP}.textContent.includes("9.9.9")`)) l.push("sürüm kalıbına uymayan yazı gösterildi");
    await mesaj({ yeni: "98.7.6", bildir: true });
    if (!(await bekle(k, `${KAP}.textContent.includes(T("a.hakkinda.yeniSurum", { surum: "98.7.6" }))`))) l.push("yeni sürüm satırı çıkmadı");
    if ((await k.js(ZIL)) !== 1) l.push("zilde tek kayıt yok");
    const tasma = await k.js(`${KAP}.scrollWidth - ${KAP}.clientWidth`);
    if (tasma > 1) l.push("satır taşıyor: " + tasma);
    if (process.env.YD_GORUNTU) {
      await k.js(`${KAP}.scrollIntoView({ block: "center" }), true`); await uyu(300);
      const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
      fs.mkdirSync(process.env.YD_GORUNTU, { recursive: true }); fs.writeFileSync(path.join(process.env.YD_GORUNTU, "yd-c1.jpg"), Buffer.from(g.data, "base64"));
    }
    await k.js(`window.__acilan = [], window.__acAsil = window.open, window.open = function (a) { __acilan.push(a); return null; }, true`);
    await k.tikla(`$[].filter.call(${KAP}.querySelectorAll(".dugme"), function (b) { return b.textContent.includes(T("a.hakkinda.indirmeSayfasi")); })[0]`); await uyu(300);
    const acilan = await k.js(`__acilan.join()`);
    if (acilan !== "https://github.com/yongasoft/yongastream/releases") l.push("indirme sayfası: " + acilan);
    const bas = async () => { const r = await k.tikla(`$${GIRDI}.closest("label")`); await uyu(500); return r; };
    let r = await bas();
    if (r !== "tamam" || (await k.js(`${GIRDI}.checked`)) || acikMi() !== false) l.push("anahtar kapanmadı: " + r);
    if (await k.js(`${KAP}.textContent.includes("98.7.6")`)) l.push("kapatınca yeni sürüm satırı kaldı");
    r = await bas();
    if (r !== "tamam" || !(await k.js(`${GIRDI}.checked`)) || acikMi() !== true) l.push("anahtar geri açılmadı: " + r);
  } finally {
    await k.js(`(function () { if (window.__acAsil) window.open = __acAsil; window.__acAsil = window.__acilan = window.__ydWs = undefined;
      BILDIRIMLER = BILDIRIMLER.filter(function (b) { return b.metin.indexOf("98.7.6") < 0; }); zilGuncelle(); return true; })()`).catch(() => {});
  }
  return l.length ? l.join(" | ") : true;
}
async function sartlar(k) {
  const l = [], KP = `document.getElementById("platformlarIcerik")`, DG = (kap, yazi) => `[].filter.call(${kap}.querySelectorAll(".dugme"), function (b) { return b.textContent.trim() === ${yazi}; })[0]`;
  try {
    await k.olcu(k.durum().genislik || 1366, 800);
    await k.js(`(function () { ayarGrup = "platform"; bolumAc("ayar", true); window.__acilan = []; window.__acAsil = window.open; window.open = function (a) { __acilan.push(a); return null; }; return true; })()`);
    if (!(await bekle(k, `BG && BG.liste.some(function (b) { return b.id === "youtube"; })`))) return "platform listesi gelmedi";
    // Kopya ortamda uygulama kimliği olmayabilir: satır "bağlı değil, hazır" hâline getirilir; şartlar sunucudan geldiği gibi kalır
    const ciz = (id) => k.js(`(function () { window.__bgAsil = window.__bgAsil || BG; BG = Object.assign({}, __bgAsil, { liste: __bgAsil.liste.filter(function (b) { return b.id === ${JSON.stringify(id)}; }).map(function (b) {
      return Object.assign({}, b, { hazir: true, giris: Object.assign({}, b.giris, { durum: "yok", hesap: "", hata: "" }) }); }) }); platformlarCiz(); return ${KP}.textContent; })()`);
    const tw = await ciz("twitch"); if (tw.includes(await k.js(`T("a.baglantilar.sartKabul", { ad: "Twitch" })`))) l.push("şart vermeyen platformda şart cümlesi var");
    const yt = await ciz("youtube"); if (!yt.includes(await k.js(`T("a.baglantilar.sartKabul", { ad: "YouTube" })`))) l.push("YouTube'da şart cümlesi yok: " + yt.slice(0, 200));
    const tasma = await k.js(`${KP}.scrollWidth - ${KP}.clientWidth`); if (tasma > 1) l.push("taşıyor: " + tasma);
    if (process.env.YD_GORUNTU) {
      await k.js(`${KP}.scrollIntoView({ block: "center" }), true`); await uyu(300); const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
      fs.mkdirSync(process.env.YD_GORUNTU, { recursive: true }); fs.writeFileSync(path.join(process.env.YD_GORUNTU, "yd-c2.jpg"), Buffer.from(g.data, "base64"));
    }
    await k.tikla("$" + DG(KP, `T("a.baglantilar.hizmetSartlari", { ad: "YouTube" })`)); await k.tikla("$" + DG(KP, `T("a.baglantilar.gizlilikPolitikasi", { ad: "Google" })`));
    await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(400);
    await k.tikla("$" + DG(KAP, `T("a.hakkinda.gizlilikAc")`)); await uyu(200);
    const acilan = await k.js(`__acilan.join(" ")`), beklenen = "https://www.youtube.com/t/terms https://policies.google.com/privacy https://github.com/yongasoft/yongastream/blob/main/PRIVACY.tr.md";
    if (acilan !== beklenen) l.push("açılan adresler: " + acilan);
  } finally {
    await k.js(`(function () { if (window.__acAsil) window.open = __acAsil; if (window.__bgAsil) { BG = __bgAsil; platformlarCiz(); } window.__acAsil = window.__acilan = window.__bgAsil = undefined; return true; })()`).catch(() => {});
  }
  return l.length ? l.join(" | ") : true;
}
module.exports = { senaryolar: [
  { ad: "YD-C2 YouTube şartları ve Google gizlilik bağlantısı bağlamadan önce; Hakkında'da Gizlilik", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: sartlar },
  { ad: "YD-C1 Yeni sürüm haberi: anahtar, satır, zil, sabit indirme sayfası", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: yeniSurum },
] };
