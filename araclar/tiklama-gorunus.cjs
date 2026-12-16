// Tıklama bekçisinin görünüş senaryosu (Z7 C öbeği + B4, 12.12.2026; tiklama-senaryolar.cjs bunu listesine ekler).
//   GR-1 bilgisayar: Ayarlar → Genel → Tema'da "Beyaz"a basılır: html data-tema="acik" + .tema-beyaz, kart düz beyaz, seçim bu cihazda
//        saklanır. Her temada (Açık, Beyaz, Koyu, OLED): liste satırının ayırıcısı --ayirici rengiyle (eski --cizgi değil), ikincil düğmede
//        ince kenar (inset gölge), "Benim" etiketi motorun etiketi (.rozet.etiket) ve yazısında hale/parlama yok, desen seçicide karo motifi
//        tek ve ortada (maske döşenmez), "Desensiz" çarpısı kırmızı. Sonunda tema eski hâline döner.
//   GR-1t telefon: aynı Beyaz seçimi telefonda geçer (data-tema + .tema-beyaz).
const { uyu } = require("./pencere-ortak.cjs");

async function bekle(k, ifade, ms = 4000) {
  for (let t = 0; t < ms; t += 150) { const v = await k.js(ifade); if (v) return v; await uyu(150); }
  return await k.js(ifade);
}
// Tema düğmesine basar (Ayarlar → Genel → Tema; motor düğmesi, sayfa içi tıklama)
async function temaSec(k, t) {
  const b = await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); var b = document.querySelector('#temaSecici button[data-tema="${t}"]'); if (!b) return false; b.click(); return true; })()`);
  if (!b) return `"${t}" tema düğmesi yok`;
  const g = t === "beyaz" || t === "acik" ? "acik" : t;
  const ok = await bekle(k, `document.documentElement.getAttribute("data-tema") === "${g}" && document.documentElement.classList.contains("tema-beyaz") === ${t === "beyaz"} && localStorage.getItem("yongastream_tema") === "${t}"`);
  return ok ? true : `"${t}" seçilince tema uygulanmadı: ` + JSON.stringify(await k.js(`({ tema: document.documentElement.getAttribute("data-tema"), sinif: document.documentElement.className })`));
}
// Motor parçalarının görünüş kuralları (o anki temada)
const PARCALAR = `(function () {
  var kap = document.createElement("div"); kap.className = "kart"; document.body.appendChild(kap);
  var s1 = Parca.satir({ ad: "a" }), dg = Parca.dugme({ yazi: "b" }), et = Parca.rozet("Benim", "etiket koken koken-benim"), ds = Parca.desenSecici({ deger: "yok" });
  var u = document.createElement("div"); u.setAttribute("data-desen-ustu", ""); u.appendChild(et);
  [s1, dg, u, ds].forEach(function (x) { kap.appendChild(x); });
  var cs = function (e, p) { return getComputedStyle(e, p || null); };
  var renk = function (v) { var i = document.createElement("i"); i.style.color = v; kap.appendChild(i); var c = cs(i).color; i.remove(); return c; };
  var karo = ds.querySelector(".p-desen-karo.desenli:not(:first-child)"), yok = ds.querySelector(".p-desen-karo:not(.desenli)");
  var r = { ayirici: cs(s1).borderBottomColor === renk("var(--ayirici)") && renk("var(--ayirici)") !== renk("var(--cizgi)"),
    dugmeKenar: /inset/.test(cs(dg).boxShadow), etiketHale: cs(et).textShadow, etiketZemin: cs(et).backgroundColor === renk("var(--etiket-benim)"),
    karoTekrar: karo ? cs(karo, "::before").maskRepeat || cs(karo, "::before").webkitMaskRepeat : "yok", desensizRenk: yok ? cs(yok).color === renk("var(--kirmizi)") : false,
    kart: cs(kap).backgroundColor };
  kap.remove(); return r;
})()`;

async function gr1(k) {
  const once = await k.js(`localStorage.getItem("yongastream_tema") || "koyu"`);
  try {
    for (const t of ["acik", "beyaz", "koyu", "oled"]) {
      const s = await temaSec(k, t); if (s !== true) return s;
      await uyu(200);
      const r = await k.js(PARCALAR);
      const neden = [];
      if (!r.ayirici) neden.push("satır ayırıcısı --ayirici değil");
      if (!r.dugmeKenar) neden.push("ikincil düğmede kenar yok");
      if (r.etiketHale !== "none") neden.push("etiket yazısında hale: " + r.etiketHale);
      if (!r.etiketZemin) neden.push("etiket zemini --etiket-benim değil");
      if (!/no-repeat/.test(r.karoTekrar)) neden.push("desen karosunda motif döşeniyor: " + r.karoTekrar);
      if (!r.desensizRenk) neden.push("Desensiz çarpısı kırmızı değil");
      if (t === "beyaz" && r.kart !== "rgb(255, 255, 255)") neden.push("Beyaz temada kart düz beyaz değil: " + r.kart);
      if (neden.length) return t + ": " + neden.join("; ");
    }
    return true;
  } finally { await temaSec(k, once); }
}
async function gr1t(k) {
  const once = await k.js(`localStorage.getItem("yongastream_tema") || "koyu"`);
  try { return await temaSec(k, "beyaz"); } finally { await temaSec(k, once); }
}
const senaryolar = [
  { ad: "GR-1 Görünüş: Beyaz tema, ayırıcı, düğme kenarı, etiket, desen karosu (her tema)", cihaz: "bilgisayar", birKez: true, calis: gr1 },
  { ad: "GR-1t Görünüş: Beyaz tema telefonda", cihaz: "telefon", birKez: true, calis: gr1t },
];
module.exports = { senaryolar };
