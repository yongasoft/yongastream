// Tıklama bekçisinin Ayarlar başlıkları senaryoları (Z7 D; tiklama-senaryolar.cjs listesine ekler).
//   Z7D-1   bilgisayar: Ayarlar → Genel'de üç başlık (Bilgisayar · Telefon ve tablet · Hepsinde ortak), kartlar doğru başlığın altında,
//           hiçbir sekmede "bu cihaz" yazmaz; cihaz ayarı (tema) ve ortak ayarın yeri eskisi gibi çalışır.
//   Z7D-1t  telefon: cihazın kendi ayarları "Telefon ve tablet" altında (cihaz dili Görünüm kartında), program dili "Hepsinde ortak"
//           altında; tanım yazamayan cihazda ortak başlığı da yok.
const { uyu } = require("./pencere-ortak.cjs");

// Görünen başlıklar ve altlarındaki görünen kartlar, ekrandaki sırayla
const DIZILIS = `(function () {
  var l = [], kap = document.querySelector('.ayar-grup[data-grup="genel"]');
  [].forEach.call(kap.children, function (e) {
    if (!__tk.gor(e)) return;
    if (e.classList.contains("rehber-baslik")) l.push({ baslik: e.textContent, kartlar: [] });
    else if (e.classList.contains("kart") && l.length) l[l.length - 1].kartlar.push(e.querySelector("h2").dataset.t);
  });
  return l;
})()`;
const BU_CIHAZ = `/bu cihaz|this device/i.test([].map.call(document.querySelectorAll('#bolum-ayar .ayar-sekme, #bolum-ayar .ayar-grup:not(.rehber):not(.gizli)'), function (x) { return x.innerText; }).join(" "))`;
const ac = async (k) => { await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(600); };
const altinda = (d, baslik, kart) => d.some((b) => b.baslik === baslik && b.kartlar.indexOf(kart) >= 0);

const senaryolar = [
  { ad: "Z7D-1 Ayarlar başlıkları (bilgisayar)", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await ac(k);
    const ad = await k.js(`[T("h.genel.bilgisayar"), T("h.genel.telefonVeTablet"), T("h.genel.hepsindeOrtak")]`);
    const d = await k.js(DIZILIS);
    if (JSON.stringify(d.map((x) => x.baslik)) !== JSON.stringify(ad)) return "başlıklar beklenen sırada değil: " + JSON.stringify(d);
    const yerler = [[0, "h.genel.gorunum"], [0, "h.hata.obsBaglantisi"], [1, "h.genel.telefondaGorunecekBolumler"], [2, "ayar.dil.baslik"], [2, "h.genel.sifirlama"]];
    const yanlis = yerler.filter((x) => !altinda(d, ad[x[0]], x[1])).map((x) => x[1] + " → " + ad[x[0]]);
    if (yanlis.length) return "kart yanlış başlıkta: " + yanlis.join(", ") + " " + JSON.stringify(d);
    if (await k.js(BU_CIHAZ)) return "Ayarlar'da hâlâ \"bu cihaz\" yazıyor";
    const tema = await k.js(`(function () { var eski = zeminTemasi(); document.querySelector('#temaSecici button[data-tema="gece"]').click();
      var yeni = document.documentElement.getAttribute("data-tema"); document.querySelector('#temaSecici button[data-tema="' + eski + '"]').click(); return yeni; })()`);
    if (tema !== "gece") return "tema seçimi çalışmadı: " + tema;
    return true;
  } },
  { ad: "Z7D-1t Ayarlar başlıkları (telefon)", cihaz: "telefon", birKez: true, async calis(k) {
    await ac(k);
    const ad = await k.js(`[T("h.genel.telefonVeTablet"), T("h.genel.hepsindeOrtak"), T("ayar.dil.cihaz"), tanimYazar()]`);
    const d = await k.js(DIZILIS);
    const beklenen = ad[3] ? [ad[0], ad[1]] : [ad[0]];
    if (JSON.stringify(d.map((x) => x.baslik)) !== JSON.stringify(beklenen)) return "başlıklar beklenen gibi değil: " + JSON.stringify(d);
    if (!altinda(d, ad[0], "h.genel.gorunum")) return "Görünüm cihazın başlığı altında değil: " + JSON.stringify(d);
    const dil = await k.js(`(document.querySelector("#dilCihazIcerik") || {}).innerText || ""`);
    if (dil.indexOf(ad[2]) < 0) return "cihaz dili Görünüm kartında yok: " + dil;
    if (ad[3] && !altinda(d, ad[1], "ayar.dil.baslik")) return "program dili ortak başlığı altında değil: " + JSON.stringify(d);
    if (await k.js(BU_CIHAZ)) return "Ayarlar'da hâlâ \"bu cihaz\" yazıyor";
    const kisitli = await k.js(`(function () { var v = document.body.classList.contains("tanimsiz"); document.body.classList.add("tanimsiz");
      try { return ${DIZILIS}; } finally { document.body.classList.toggle("tanimsiz", v); } })()`);
    if (kisitli.length !== 1) return "tanım yazamayan cihazda ortak başlığı kaldı: " + JSON.stringify(kisitli);
    return true;
  } },
];
module.exports = { senaryolar };
