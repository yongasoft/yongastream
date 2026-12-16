// Tıklama bekçisinin "uygulamanın arkasında kalan öğe" senaryosu (Z7 F, 12.12.2026; tiklama-senaryolar.cjs bunu listesine ekler).
//   SR-1t telefon: düğme sayfası taşacak kadar doluyken (OBS bağlı değil) sayfanın gövdesinde uygulamanın dışında
//        görünen hiçbir öğe kalmaz. Kullanıcının bulduğu: "Aşağıda devamı var" oku (motorun .p-kaydir-ok düğmesi, body'ye eklenir) telefonda
//        gizlenmiyordu (.dugme.simgeli'nin display'i gizleme kuralını eziyordu); sol üstte şeridin arkasından taşan kutu olarak görünüyordu.
//        Dik ve yan telefonda, çentik payıyla bakılır.
const { uyu } = require("./pencere-ortak.cjs");
const fs = require("node:fs");
const SAYI = 30;

// body'nin doğrudan çocuklarından görünen ve uygulama kabının (.uygulama) dışında kalanlar (sabit/mutlak konumlu katmanlar hariç:
// pencere, bildirim, perde kendi yerinde durur; sorun akışta kalıp uygulamanın arkasına düşen öğe)
const ARKADA = `(function () {
  return [].slice.call(document.body.children).filter(function (e) {
    if (e.classList.contains("uygulama") || /^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(e.tagName)) return false;
    var c = getComputedStyle(e), r = e.getBoundingClientRect();
    return c.display !== "none" && c.visibility !== "hidden" && c.position !== "fixed" && c.position !== "absolute" && r.width > 0 && r.height > 0;
  }).map(function (e) { var r = e.getBoundingClientRect(); return e.tagName.toLowerCase() + "." + String(e.className).trim().split(/\\s+/).join(".") +
    (e.getAttribute("aria-label") ? ' "' + e.getAttribute("aria-label") + '"' : "") + " @" + [r.left, r.top, r.width, r.height].map(Math.round).join(","); });
})()`;

async function sr1t(k, yer, g) {
  const p = k.durum().p;
  await k.js(`(function () { var s0 = V.sayfalar[0]; if (!s0.dugmeler.some(function (d) { return d.id === "srD0"; })) {
      for (var i = 0; i < ${SAYI}; i++) s0.dugmeler.push({ id: "srD" + i, yazi: "D" + i, simge: "yildiz", w: 1, h: 1, gorev: { tur: "yayin" } }); kaydet(); }
    window.__srObs = baglantiDurum; bolumAc("deck", true); baglantiDurum = "kopuk"; deckCiz(); return true; })()`);
  const neden = [];
  try {
    await p.cdp("Emulation.setSafeAreaInsetsOverride", { insets: { top: 32, bottom: 20 } }).catch(() => {});
    for (const [w, h, ad] of [[g[0], g[1], "dik"], [Math.max(g[1], 780), Math.min(g[0], 400), "yan"]]) {
      await k.olcu(w, h); await k.js(`window.dispatchEvent(new Event("resize")); document.getElementById("bolum-deck").dispatchEvent(new Event("scroll")); true`);
      await uyu(500);
      const d = await k.js(`({ tasar: (function (b) { return b.scrollHeight > b.clientHeight + 1; })(document.getElementById("bolum-deck")) })`);
      if (ad === "dik" && !d.tasar) neden.push(ad + ": düğme sayfası taşmıyor (senaryo kurulamadı)");
      const a = await k.js(ARKADA);
      if (a.length) neden.push(ad + " " + w + "×" + h + ": uygulamanın arkasında görünen öğe: " + a.join("; "));
      if (process.env.TIKLAMA_RESIM) fs.writeFileSync(`${process.env.TIKLAMA_RESIM}/sr1t-${ad}-${yer.replace(/[^\w]+/g, "_").slice(-20)}.png`, (await p.webContents.capturePage()).toPNG());
    }
  } finally {
    await p.cdp("Emulation.setSafeAreaInsetsOverride", { insets: {} }).catch(() => {});
    await k.olcu(g[0], g[1]);
    await k.js(`(function () { V.sayfalar[0].dugmeler = V.sayfalar[0].dugmeler.filter(function (d) { return !/^srD/.test(d.id); }); kaydet();
      baglantiDurum = window.__srObs; deckCiz(); return true; })()`);
    await uyu(300);
  }
  return neden.length ? neden.join(" | ") : true;
}
const senaryolar = [
  { ad: "SR-1t Telefon: uygulamanın arkasında öğe yok (dolu düğme sayfası, OBS kopuk; dik ve yan)", cihaz: "telefon", calis: sr1t },
];
module.exports = { senaryolar };
