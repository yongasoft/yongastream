// Tıklama bekçisinin eşleşme senaryosu (kart YD B3; tiklama-senaryolar.cjs listesine ekler; tek başına: -- --senaryo YD-B3).
//   YD-B3t  Bilgisayarda yetkisi kaldırılan telefon uygulamanın içinde kalır (kurulum sayfasına gitmez), 8 harfli kod kutusu çıkar; yanlış
//           kodda kutu yeniden gelir; doğru kod + bilgisayarda "İzin ver" ile aynı sayfada yeniden bağlanır; sayfa yenilenince de bağlı.
// Bilgisayar tarafı gerçek sunucuya yerel belirteçle açılan ikinci bağlantıdır. Bekçinin kendi telefonuna (cTelefon) dokunulmaz: senaryo
// ayrı bir cihaz eşleştirir, sonunda siler ve telefonu eski anahtarıyla geri açar.
const path = require("path");
const { uyu } = require("./pencere-ortak.cjs");
const WebSocket = require(path.join(__dirname, "..", "sunucu", "node_modules", "ws"));
const PC = new URL(process.env.KOPYA_PC || "http://localhost/#yerel="), ANAHTAR = "yongastream_anahtar";
const PERDE = `document.querySelector(".eslesme-perde")`;

function bilgisayar() {
  const ws = new WebSocket(`ws://${PC.host}/ws`, { origin: PC.origin }), gelen = [];
  ws.onmessage = (e) => gelen.push(JSON.parse(e.data));
  const bekle = async (f, ms = 8000) => { for (let t = 0; t < ms; t += 50) { const i = gelen.findIndex(f); if (i >= 0) return gelen.splice(i, 1)[0]; await uyu(50); } return null; };
  const gonder = (m) => ws.send(JSON.stringify(m));
  return { gonder, bekle, kapat: () => ws.close(),
    gir: async () => { for (let t = 0; t < 5000 && ws.readyState !== 1; t += 50) await uyu(50); gonder({ tip: "merhaba", yerel: PC.hash.replace("#yerel=", "") }); return bekle((m) => m.tip === "hosgeldin"); },
    kod: async () => { gonder({ tip: "eslestirmeAdresi" }); const a = await bekle((m) => m.tip === "eslestirmeAdresi"); return (/eslestir=([A-Z0-9]+)/.exec((a && a.adres) || "") || [])[1] || ""; },
    izinVer: async () => { const o = await bekle((m) => m.tip === "eslesmeOnay"); if (o) gonder({ tip: "eslesmeKarar", no: o.no, izin: true, rol: "normal" }); return !!o; } };
}
async function yetkisiKalkan(k) {
  const l = [], pc = bilgisayar(), js = (s) => k.js(s).catch(() => null);
  const bekle = async (ifade, ms = 12000) => { for (let t = 0; t < ms; t += 200) { if (await js(`!!(${ifade})`)) return true; await uyu(200); } return false; };
  const kodYaz = async (kod) => {
    await k.yardimci(); // sayfa yenilendiyse bekçinin sayfadaki yardımcıları geri konur
    await k.js(`(function () { ${PERDE}.querySelector("input").value = ${JSON.stringify(kod)}; return true; })()`);
    return k.tikla(`$[].slice.call(${PERDE}.querySelectorAll("button")).pop()`);
  };
  const BAGLI = `typeof baglanti !== "undefined" && baglanti.kimlik`;
  const asil = await k.js(`localStorage.getItem(${JSON.stringify(ANAHTAR)})`), idler = [];
  try {
    if (!(await pc.gir())) return "bilgisayar bağlantısı kurulamadı";
    // Silinecek cihaz: aynı telefon yeni kodla ikinci kimlik alır
    const kod1 = await pc.kod();
    await k.js(`baglanti.kodlaEslestir(${JSON.stringify(kod1)}), true`);
    if (!(await pc.izinVer()) || !(await bekle(`${BAGLI} && baglanti.kimlik.id !== "cTelefon"`))) return "deneme cihazı eşleşmedi";
    const id = await k.js("baglanti.kimlik.id"); idler.push(id);
    await k.js("window.__ydAyni = true");
    pc.gonder({ tip: "cihazIptal", id });
    if (!(await bekle(PERDE))) return "yetkisi kaldırılan telefonda kod kutusu çıkmadı";
    if ((await k.js("location.pathname")) !== "/") l.push("telefon uygulamadan çıktı: " + (await k.js("location.pathname")));
    const metin = await k.js(`${PERDE}.textContent`);
    if (!metin.includes(await k.js(`T("a.baslat.bilgisayardaYongastreamDuzenleyi")`))) l.push("kutuda kodun yeri yazmıyor: " + metin);
    const olcu = await k.js(`(function () { var p = ${PERDE}, g = p.querySelector("input"), r = g.getBoundingClientRect(); return { tasma: p.scrollWidth - p.clientWidth, sig: r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; })()`);
    if (olcu.tasma > 1 || !olcu.sig) l.push("kutu ekrana sığmıyor: " + JSON.stringify(olcu));
    let bas = await kodYaz("YANLIS22");
    if (bas !== "tamam") l.push("Bağlan'a basılamadı: " + bas);
    if (!(await bekle(`${PERDE} && ${PERDE}.textContent.indexOf(T("sunucu.baglanti.kodGecersiz")) >= 0`))) return "yanlış kodda kutu nedeniyle yeniden gelmedi";
    bas = await kodYaz(await pc.kod());
    if (bas !== "tamam") l.push("doğru kodda Bağlan'a basılamadı: " + bas);
    if (!(await pc.izinVer())) return "doğru kod bilgisayara onay getirmedi";
    if (!(await bekle(`${BAGLI} && !${PERDE}`))) return "kodla yeniden bağlanmadı";
    idler.push(await k.js("baglanti.kimlik.id"));
    if (!(await k.js("window.__ydAyni === true && location.pathname === '/'"))) l.push("yeniden bağlanırken sayfa değişti");
    await k.durum().p.cdp("Page.reload", {}); await uyu(500);
    if (!(await bekle(`!window.__ydAyni && ${BAGLI} && baglanti.kimlik.id === ${JSON.stringify(idler[1])}`))) l.push("yenilenince bağlanmadı");
  } finally {
    await js(`localStorage.setItem(${JSON.stringify(ANAHTAR)}, ${JSON.stringify(asil)}), true`);
    for (const id of idler) pc.gonder({ tip: "cihazIptal", id });
    await uyu(600); pc.kapat();
    await k.durum().p.cdp("Page.reload", {}); await uyu(500);
    if (!(await bekle(`${BAGLI} && baglanti.kimlik.id === "cTelefon" && document.documentElement.classList.contains("hazir")`))) l.push("bekçinin telefonu geri açılmadı");
    await uyu(800); await k.yardimci();
  }
  return l.length ? l.join(" | ") : true;
}
module.exports = { senaryolar: [
  { ad: "YD-B3t Yetkisi kaldırılan telefon uygulamada kalır, 8 harfli kodla yeniden bağlanır", cihaz: "telefon", birKez: true, calis: yetkisiKalkan },
] };
