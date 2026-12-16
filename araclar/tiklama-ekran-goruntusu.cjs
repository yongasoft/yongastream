// Tıklama bekçisinin ekran görüntüsü senaryoları (Z7 E; tiklama-senaryolar.cjs listesine ekler).
//   EG-1  Bilgisayar: Ayarlar → Hata Ayıklama'da "Ekran görüntüsü al" ve "Klasörü aç" görünür; basınca masaüstü köprüsüne parametresiz
//         istek gider, "kaydedildi" bildirimi motorun bildirimiyle (içinde "Klasörü aç") çıkar; bildirimdeki ve satırdaki "Klasörü aç"
//         klasör isteğini yollar; Ctrl+Shift+S başka bölümdeyken de görüntü ister. Gizli denetim penceresinde köprü yok: köprünün bu iki
//         işlevi senaryo boyunca sayaçlı taklitle konur (dosya yazılmaz; gerçek yakalama guvenlik-electron.mjs F'de denenir), sonra kaldırılır.
//   EG-3  Bilgisayar: pencere çubuğunda (sayfa açılmadan taklit köprü konur) fotoğraf makinesi düğmesi; basınca aynı istek gider,
//         "panoya kopyalandı" bildirimi çıkar; adın yanında aşama + sürüm. EG_GORUNTU klasörü verilirse çubuk koyu ve açık temada çekilir.
//   EG-2  Telefon: aynı yerde ekran görüntüsü düğmesi yok; köprü taklit edilse bile Ctrl+Shift+S istek yollamaz.
const { uyu } = require("./pencere-ortak.cjs");

const bekle = async (k, ifade, ms = 4000) => { for (let t = 0; t < ms; t += 100) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); } return false; };
const KUR = `(function () {
  window.__eg = { al: 0, klasor: 0, eski: window.yongaMasaustu };
  window.yongaMasaustu = Object.assign({}, window.yongaMasaustu || {}, {
    ekranGoruntusuAl: function () { window.__eg.al++; return Promise.resolve(arguments.length ? "hata" : "tamam"); },
    ekranGoruntusuKlasoru: function () { window.__eg.klasor++; return Promise.resolve(!arguments.length); } });
  tersGittiCiz(); return true; })()`;
const KALDIR = `(function () { if (window.__eg) { if (window.__eg.eski) window.yongaMasaustu = window.__eg.eski; else delete window.yongaMasaustu; delete window.__eg; }
  tersGittiCiz(); return true; })()`;
const DUGMELER = `[].slice.call(document.querySelectorAll("#tersGittiYer .dugme")).filter(__tk.gor)`;
const KISAYOL = `document.dispatchEvent(new KeyboardEvent("keydown", { key: "S", ctrlKey: true, shiftKey: true, bubbles: true })); true`;

async function eg1(k) {
  const l = [];
  try {
    await k.js(KUR);
    await k.js(`(function () { ayarGrup = "hata"; bolumAc("hata", true); return true; })()`);
    if (!(await bekle(k, `${DUGMELER}.length === 2`))) return "Hata Ayıklama'da iki düğme (Ekran görüntüsü al, Klasörü aç) görünmedi: " + (await k.js(`${DUGMELER}.map(function (b) { return b.textContent; }).join(" / ")`));
    // Z7 13.12-f3b: düğmeler bilerek simge + ipucu; adı ekran okuyucu etiketinde (aria-label), yoksa görünen yazıda
    const yazi = await k.js(`${DUGMELER}.map(function (b) { return b.getAttribute("aria-label") || b.textContent.trim(); })`);
    if (yazi[0] !== (await k.js(`T("a.ekranGoruntusu.al")`)) || yazi[1] !== (await k.js(`T("a.parcalar.klasoruAc")`))) l.push("düğme yazıları yanlış: " + JSON.stringify(yazi));
    if ((await k.tikla(`$${DUGMELER}[0]`)) !== "tamam") return l.concat("Ekran görüntüsü al'a basılamadı").join(" | ");
    if (!(await bekle(k, `window.__eg.al === 1`))) l.push("basınca görüntü isteği gitmedi");
    if (!(await bekle(k, `(function () { var t = document.getElementById("toast"); return t && t.classList.contains("acik") && t.textContent.indexOf(T("a.ekranGoruntusu.panoda")) >= 0 && t.querySelector(".toast-dugme"); })()`)))
      l.push("\"panoya kopyalandı\" bildirimi (Klasörü aç düğmeli) çıkmadı");
    else {
      await bekle(k, `getComputedStyle(document.getElementById("toast")).opacity === "1"`, 2000);
      const t = await k.tikla(`$document.querySelector("#toast .toast-dugme")`);
      if (!(await bekle(k, `window.__eg.klasor === 1`))) l.push("bildirimdeki Klasörü aç klasör isteğini yollamadı (" + t + ")");
    }
    const t2 = await k.tikla(`$${DUGMELER}[1]`);
    if (!(await bekle(k, `window.__eg.klasor === 2`))) l.push("satırdaki Klasörü aç klasör isteğini yollamadı (" + t2 + ")");
    await k.js(`(function () { bolumAc("duzen", true); return true; })()`); await uyu(200);
    await k.js(KISAYOL);
    if (!(await bekle(k, `window.__eg.al === 2`))) l.push("Ctrl+Shift+S başka bölümde görüntü istemedi");
    k.adim("EG-1 ekran görüntüsü: düğmeler, bildirim, Klasörü aç, Ctrl+Shift+S", !l.length, l.join(" | "));
    return l.length ? l.join(" | ") : true;
  } finally { await k.js(KALDIR); }
}

async function eg2(k) {
  try {
    await k.js(KUR);
    await k.js(`(function () { ayarGrup = "hata"; bolumAc("hata", true); return true; })()`); await uyu(300);
    const ad = await k.js(`T("a.ekranGoruntusu.al")`);
    const var_ = await k.js(`[].some.call(document.querySelectorAll("#tersGittiYer .dugme"), function (b) { return b.textContent.indexOf(${JSON.stringify(ad)}) >= 0 || b.textContent.indexOf(T("a.parcalar.klasoruAc")) >= 0; })`);
    await k.js(KISAYOL); await uyu(300);
    const al = await k.js(`window.__eg.al + window.__eg.klasor`);
    if (var_) return "telefonda ekran görüntüsü düğmesi var";
    if (al) return "telefonda Ctrl+Shift+S görüntü isteği yolladı";
    return true;
  } finally { await k.js(KALDIR); }
}

// Gerçek programda köprü ana süreçten gelir; burada pencere tuşları ve görüntü isteği sayaçlı taklit
const KOPRU = `window.__eg3 = 0; window.yongaMasaustu = { pencere: { kucult: function () {}, buyut: function () {}, kapat: function () {}, durum: function (g) { g(false); } },
  otomatikBaslat: function () { return Promise.resolve(false); }, otomatikBaslatAyarla: function () { return Promise.resolve(false); },
  ekranGoruntusuAl: function () { window.__eg3++; return Promise.resolve("tamam"); }, ekranGoruntusuKlasoru: function () { return Promise.resolve(true); } };`;
async function eg3(k) {
  const fs = require("fs"), path = require("path");
  const pk = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));
  const p = k.durum().p, l = [];
  await p.cdp("Page.enable").catch(() => {});
  const kopru = await p.cdp("Page.addScriptToEvaluateOnNewDocument", { source: KOPRU });
  const yukle = async () => { await k.js("location.reload(); true").catch(() => {}); await uyu(500);
    return p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik && baglanti.kimlik.surum)`, 15000); };
  const CUBUK = `document.querySelector(".p-pencere-cubugu:not(.p-pc-gomulu)")`;
  try {
    if (!(await yukle())) return "sayfa yenilenince hazır olmadı";
    const dugme = `[].filter.call(document.querySelectorAll(".p-pc-ek"), function (b) { return b.getAttribute("aria-label") === T("a.ekranGoruntusu.al"); })[0]`;
    if (!(await bekle(k, dugme))) return "pencere çubuğunda ekran görüntüsü düğmesi yok";
    const rozet = await k.js(`(${CUBUK}.querySelector(".p-pc-ad .rozet") || {}).textContent || ""`);
    const beklenen = pk.yongaAsama === "beta" ? (await k.js(`T("a.ayarlar.asamaBeta")`)) + " " + pk.version : "";
    if (rozet !== beklenen) l.push("rozet yanlış: " + JSON.stringify(rozet) + " beklenen " + JSON.stringify(beklenen));
    const t = await k.tikla(`$${dugme}`);
    if (!(await bekle(k, `window.__eg3 === 1`))) l.push("çubuktaki düğme görüntü istemedi (" + t + ")");
    if (!(await bekle(k, `(function () { var t = document.getElementById("toast"); return t && t.classList.contains("acik") && t.textContent.indexOf(T("a.ekranGoruntusu.panoda")) >= 0; })()`)))
      l.push("\"panoya kopyalandı\" bildirimi çıkmadı");
    const nereye = process.env.EG_GORUNTU;
    if (nereye) {
      await k.olcu(1366, 800); await uyu(500); // gözle bakış: bilgisayar penceresinin olağan genişliği
      const onceki = await k.js(`document.documentElement.getAttribute("data-tema")`);
      for (const tema of ["koyu", "acik"]) {
        await k.js(`document.documentElement.setAttribute("data-tema", ${JSON.stringify(tema)}); true`); await uyu(700);
        const g = await p.cdp("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(nereye, "cubuk-" + tema + ".png"), Buffer.from(g.data, "base64"));
      }
      await k.js(`(function (t) { if (t) document.documentElement.setAttribute("data-tema", t); else document.documentElement.removeAttribute("data-tema"); return true; })(${JSON.stringify(onceki)})`);
    }
  } finally {
    await p.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: kopru.identifier }).catch(() => {});
    await yukle();
  }
  return l.length ? l.join(" | ") : true;
}

const senaryolar = [
  { ad: "EG-3 Ekran görüntüsü: pencere çubuğunda düğme, panoya bildirimi, beta + sürüm", cihaz: "bilgisayar", birKez: true, calis: eg3 },
  { ad: "EG-1 Ekran görüntüsü: Hata Ayıklama'da al + Klasörü aç, bildirim, Ctrl+Shift+S", cihaz: "bilgisayar", birKez: true, calis: eg1 },
  { ad: "EG-2 Ekran görüntüsü: telefonda düğme ve kısayol yok", cihaz: "telefon", birKez: true, calis: eg2 },
];
module.exports = { senaryolar };
