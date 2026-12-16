// Tıklama bekçisinin Hakkında senaryosu (iş kartı TB Parça 2; tiklama-senaryolar.cjs listesine ekler; tek başına: -- --senaryo TB-1).
//   TB-1  bilgisayar: Ayarlar → Genel'in en altında "Hakkında": sürüm package.json'daki sürümle, "beta" rozeti yongaAsama'yla aynı; iletişim
//         adresi yazılı; "Lisansı oku" ve "Listeyi oku" penceresi dosyanın baştan sona metnini gösterir, bütün çalışma paketleri listede;
//         pencere sağa taşmaz, kapanır. Adres dosya yoluna çevrilmez (/LICENSE ve /package.json verilmez).
const fs = require("fs");
const path = require("path");
const { uyu } = require("./pencere-ortak.cjs");

const KOK = path.join(__dirname, ".."), KAP = `document.getElementById("hakkindaIcerik")`;
const PERDE = `[].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor)`;
const bekle = async (k, ifade, ms = 5000) => { for (let t = 0; t < ms; t += 100) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); } return false; };
const duz = (s) => s.replace(/[\s`#|·]+/g, "");

async function tb1(k) {
  const l = [], pj = JSON.parse(fs.readFileSync(path.join(KOK, "package.json"), "utf8"));
  await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar"); return true; })()`);
  if (!(await bekle(k, `${KAP} && __tk.gor(${KAP}) && ${KAP}.querySelector(".dugme")`, 6000))) return "Ayarlar → Genel'de Hakkında kartı görünmedi";
  const r = await k.js(`(function () { var g = document.querySelector('.ayar-grup[data-grup="genel"]'), kl = [].slice.call(g.querySelectorAll(".kart")).filter(__tk.gor);
    return { metin: ${KAP}.textContent, son: kl[kl.length - 1].contains(${KAP}), rozet: !!${KAP}.querySelector(".rozet"), dugme: [].map.call(${KAP}.querySelectorAll(".dugme"), function (b) { return b.textContent.trim(); }) }; })()`);
  if (!r.son) l.push("kart en altta değil");
  if (!r.metin.includes("yongastream " + pj.version)) l.push("sürüm package.json'daki gibi değil: " + r.metin);
  if (r.rozet !== (pj.yongaAsama === "beta")) l.push("beta rozeti yongaAsama ile uyuşmuyor");
  for (const x of ["YongaSoft", "contact@yongasoft.com"]) if (!r.metin.includes(x)) l.push(x + " yok");
  for (const [i, dosya] of [[0, "LICENSE"], [1, "THIRD-PARTY-LICENSES.md"]]) {
    if ((await k.tikla(`$${KAP}.querySelectorAll(".dugme")[${i}]`)) !== "tamam") { l.push(dosya + " düğmesine basılamadı"); continue; }
    if (!(await bekle(k, `${PERDE}.length`))) { l.push(dosya + " penceresi açılmadı"); continue; }
    const p = await k.js(`(function () { var p = ${PERDE}.pop(), m = p.querySelector(".p-secilir"); return { metin: m.textContent, tasma: m.scrollWidth - m.clientWidth, kayar: m.scrollHeight > m.clientHeight, hiza: getComputedStyle(m).textAlign }; })()`);
    const asil = fs.readFileSync(path.join(KOK, dosya), "utf8").replace(/^\|[-| ]+\|\r?$/gm, "");
    if (duz(p.metin) !== duz(asil)) l.push(dosya + " metni dosyayla aynı değil (" + p.metin.length + "/" + asil.length + ")");
    if (p.tasma > 1 || !p.kayar || p.hiza !== "left") l.push(dosya + " penceresi: " + JSON.stringify({ tasma: p.tasma, kayar: p.kayar, hiza: p.hiza }));
    if (i === 1) for (const ad of ["Electron", ...Object.keys(pj.dependencies)]) if (!p.metin.includes(ad)) l.push("kullanılan parçalarda yok: " + ad);
    await k.tikla(`$[].slice.call(${PERDE}.pop().querySelectorAll(".satir .dugme")).pop()`);
    if (!(await bekle(k, `!${PERDE}.length`, 2000))) l.push(dosya + " penceresi kapanmadı");
  }
  // Paketteki çalışma parçalarının hepsi (alt paketler dahil) lisans listesinde, aynı sürümle
  const belge = fs.readFileSync(path.join(KOK, "THIRD-PARTY-LICENSES.md"), "utf8"), kilit = JSON.parse(fs.readFileSync(path.join(KOK, "package-lock.json"), "utf8")).packages;
  const eksik = Object.entries(kilit).filter(([y, v]) => y && !v.dev && !v.optional && !v.link).map(([y, v]) => y.replace(/.*node_modules\//, "") + " | " + v.version).filter((x) => !belge.includes("| " + x + " |"));
  if (eksik.length) l.push("lisans listesinde eksik: " + eksik.join(", "));
  const kapali = await k.js(`Promise.all(["/LICENSE", "/package.json", "/lisans.txt/../package.json"].map(function (a) { return fetch(a).then(function (y) { return y.status; }); }))`);
  if (kapali.some((x) => x === 200)) l.push("program klasöründeki dosya verildi: " + kapali.join());
  k.adim("TB-1 Hakkında: sürüm, lisans metinleri, iletişim", !l.length, l.join(" | "));
  return l.length ? l.join(" | ") : true;
}
module.exports = { senaryolar: [{ ad: "TB-1 Hakkında: sürüm, lisans metinleri, iletişim", cihaz: "bilgisayar", birKez: true, calis: tb1 }] };
