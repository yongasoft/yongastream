// İş kartı PB, E (+ A): Sohbet'te platform etiketi (Parca.platformEtiketi; sohbet.js platformEtiketBilgi) ve akış hızı.
// PB-E bilgisayar ve telefon: üç bağlı platform (iki renk tanıtan, biri tanıtmayan) sahte "baglantilar" mesajıyla verilir, her birinden satır gelir →
//   her satırın başında platformun adı yazılı etiket · iki platformun rengi farklı, aynı platform hep aynı renk · rengi tanıtmayan nötr ·
//   dört temada etiket yazısı zeminine ≥ 4.5:1 · "Çok büyük" yazı boyunda etiket 1.3 kat · Platform hesapları satırında aynı etiket ·
//   telefonda dar ekranda (320) etiket satırın en çok üçte biri, sayfa taşmaz. Sonunda gerçek liste yeniden istenir, kayıt ve tema eski hâline döner.
const { uyu } = require("./pencere-ortak.cjs");

const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var hata = [], ver = function (m) { window.__z5ws.onmessage({ data: JSON.stringify(m) }); };
  var bolum = function () { return document.getElementById("bolum-sohbet"); };
  var parlak = function (c) { var m = c.match(/[\\d.]+/g).map(Number).slice(0, 3).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
  var karsit = function (a, b) { var x = parlak(a), y = parlak(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  var etiketler = function () { return [].map.call(bolum().querySelectorAll(".p-akis-satir .p-akis-on"), function (o) { return o.querySelector(".p-platform-etiketi"); }); };
`;
const P = (id, ad, etiket) => `{ id: "${id}", ad: "${ad}", simge: "canli", platformlar: ["${id}"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "",
  ${etiket ? `etiket: ${etiket},` : ""} sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }`;
const PLATFORM = `ver({ tip: "baglantilar", sifreleme: true, liste: [${P("twitch", "Twitch", `{ yazi: "Twitch", renk: "patlican" }`)}, ${P("youtube", "YouTube", `{ yazi: "YouTube", renk: "kokboya" }`)}, ${P("kickx", "Kickx", "")}] });`;
const S = (no, k) => `{ no: ${no}, tur: "sohbet", kaynak: "${k}", platform: "${k}", kullanici: "izleyici${no % 10}", metin: "etiket mesajı ${no}", roller: [], zaman: Date.now() }`;
const SATIRLAR = `[${S(4000001, "twitch")}, ${S(4000002, "youtube")}, ${S(4000003, "kickx")}, ${S(4000004, "twitch")}]`;

async function pbE(k, telefon) {
  const eski = await k.js(`[localStorage.getItem("yongastream_gorunum_cihaz"), document.documentElement.getAttribute("data-tema")]`);
  const neden = [];
  try {
    const r = await k.js(`(async function () { ${HAZIRLA}
      ${PLATFORM} await u(300);
      if (!sohbetVar()) return { hata: ["platform bağlıyken Sohbet görünmedi"] };
      bolumAc("sohbet"); await u(400);
      ver({ tip: "sohbet", hepsi: ${SATIRLAR} }); await u(400);
      var e = etiketler();
      if (e.length !== 4) return { hata: ["satır sayısı 4 değil: " + e.length] };
      if (e.some(function (x) { return !x; })) return { hata: ["etiketsiz satır var (genel simge kaldı)"] };
      var y = e.map(function (x) { return x.textContent.trim(); });
      if (y.join(",") !== "Twitch,YouTube,Kickx,Twitch") hata.push("etiket yazıları yanlış: " + y.join(","));
      var z = e.map(function (x) { return getComputedStyle(x).backgroundColor; });
      if (z[0] === z[1]) hata.push("Twitch ile YouTube aynı renk: " + z[0]);
      if (z[0] !== z[3]) hata.push("aynı platform iki renkte: " + z[0] + " / " + z[3]);
      if (z[2] === z[0] || z[2] === z[1]) hata.push("rengi tanıtmayan platform nötr değil: " + z[2]);
      if (e[2].style.getPropertyValue("--etiket-renk")) hata.push("tanıtmayan platforma renk verilmiş");
      // Dört temada okunur (koyu OLED dahil)
      ["koyu", "oled", "gece", "acik"].forEach(function (t) {
        document.documentElement.setAttribute("data-tema", t);
        e.forEach(function (x, i) { var c = getComputedStyle(x), o = karsit(c.color, c.backgroundColor); if (o < 4.5) hata.push(t + " temada " + y[i] + " etiketi okunmuyor: " + o.toFixed(2)); });
      });
      if (typeof zeminUygula === "function") zeminUygula();
      // Yazı boyutuyla büyür
      var b0 = parseFloat(getComputedStyle(e[0]).fontSize);
      bolum().dataset.boy = "cokBuyuk"; var b1 = parseFloat(getComputedStyle(e[0]).fontSize);
      if (Math.abs(b1 / b0 - 1.3) > 0.03) hata.push("etiket yazı boyuyla büyümedi: " + b0 + " → " + b1);
      sohbetBoyUygula();
      // Platform hesapları satırında aynı etiket
      var pk = document.getElementById("platformlarIcerik");
      if (pk) { platformlarCiz(); var pe = [].map.call(pk.querySelectorAll(".p-platform-etiketi"), function (x) { return x.textContent.trim() + "|" + getComputedStyle(x).backgroundColor; });
        if (pe.indexOf("Twitch|" + z[0]) < 0 || pe.indexOf("YouTube|" + z[1]) < 0) hata.push("Platform hesaplarında aynı etiket yok: " + pe.join(", ")); }
      else hata.push("Platform hesapları alanı yok");
      return { hata: hata }; })()`, 20000);
    if (!r || r.hata.length) neden.push(r ? r.hata.join(" | ") : "ölçülemedi");
    if (telefon) {
      const g = await k.js("[innerWidth, innerHeight]");
      await k.olcu(320, 640); await uyu(400);
      const r2 = await k.js(`(function () { var s = [], e = document.querySelectorAll("#bolum-sohbet .p-akis-satir");
        [].forEach.call(e, function (x) { var t = x.querySelector(".p-platform-etiketi"); if (t && t.getBoundingClientRect().width > x.getBoundingClientRect().width / 3) s.push("dar ekranda etiket satırın üçte birinden geniş: " + t.textContent); });
        if (document.documentElement.scrollWidth > innerWidth + 1) s.push("dar ekranda sayfa yatay taşıyor");
        return s; })()`);
      if (r2 && r2.length) neden.push(r2.join(" | "));
      // Gözle bakış (isteğe bağlı): PBE_GORUNTU klasörü verilirse dar telefonda OLED ve açık temada çekilir
      if (process.env.PBE_GORUNTU) {
        const fs = require("fs"), path = require("path"), p = k.durum().p;
        for (const tema of ["oled", "acik"]) {
          await k.js(`document.documentElement.setAttribute("data-tema", ${JSON.stringify(tema)}); true`); await uyu(600);
          const gr = await p.cdp("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(process.env.PBE_GORUNTU, "pbe-" + tema + ".png"), Buffer.from(gr.data, "base64"));
        }
      }
      await k.olcu(g[0], g[1]);
    }
  } finally {
    await k.js(`(function () { var v = ${JSON.stringify(eski[0])}; if (v === null) localStorage.removeItem("yongastream_gorunum_cihaz"); else localStorage.setItem("yongastream_gorunum_cihaz", v);
      if (typeof zeminUygula === "function") zeminUygula(); if (typeof sohbetBoyUygula === "function") sohbetBoyUygula();
      baglanti.gonder({ tip: "baglantiIste" }); bolumAc("deck", true); return true; })()`).catch(() => {});
    await uyu(400);
  }
  return neden.length ? neden.join(" | ") : true;
}

// PB-EA (akış hızı, A): araç satırında "Akış hızı" düğmesi (adı var) · liste Hızlı (seçili) / Yavaş · Yavaş: altı mesaj + bir olay birden gelince
//   olay ve ilk mesaj hemen, öbürleri aralıkla tek tek; sonunda altısı da sırayla ekranda (kayıp yok) · 80 mesaj birikince bir adımda hepsi ·
//   seçim cihazın görünüm kaydında, yenilenince kalır · Hızlı'ya dönünce kayıt silinir, mesajlar geldiği gibi.
const M = (no, k) => `{ no: ${no}, tur: "sohbet", kaynak: "${k || "twitch"}", platform: "twitch", kullanici: "hiz", metin: "m${no}", roller: [], zaman: Date.now() }`;
const SAY = `var mesajlar = function () { return [].map.call(bolum().querySelectorAll(".p-akis-satir:not(.olay) .p-akis-metin"), function (x) { return x.textContent; }); };
  var kayit = function () { try { return (JSON.parse(localStorage.getItem("yongastream_gorunum_cihaz") || "null") || {}).sohbetHiz; } catch (e) { return "bozuk"; } };
  var menuSec = function (y) { var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === y; }); if (b) b.click(); return !!b; };`;
async function pbEA(k) {
  const eski = await k.js(`localStorage.getItem("yongastream_gorunum_cihaz")`);
  const neden = [];
  const yukle = async () => {
    await k.js("location.reload(); true").catch(() => {}); await uyu(600);
    return k.durum().p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000);
  };
  try {
    const r1 = await k.js(`(async function () { ${HAZIRLA} ${SAY}
      ${PLATFORM} await u(300); bolumAc("sohbet"); await u(400);
      ver({ tip: "sohbet", hepsi: [] }); await u(200);
      var d = bolum().querySelector(".sohbet-arac .sohbet-hiz");
      if (!d || !d.getClientRects().length) return { hata: ["akış hızı düğmesi görünmüyor"] };
      if ((d.getAttribute("aria-label") || d.textContent || "").indexOf(T("a.sohbet.akisHizi")) < 0) hata.push("akış hızı düğmesinin adı yok");
      if (sohbetHizAl() !== "hizli") hata.push("varsayılan Hızlı değil");
      return { hata: hata }; })()`, 15000);
    if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
    if ((await k.tikla(`$document.querySelector("#bolum-sohbet .sohbet-arac .sohbet-hiz")`)) !== "tamam") return "akış hızı düğmesine basılamadı";
    await uyu(300);
    const r2 = await k.js(`(async function () { ${HAZIRLA} ${SAY}
      var m = document.querySelector(".dz-menu"); if (!m || !m.getClientRects().length) return { hata: ["akış hızı listesi açılmadı"] };
      var s = m.querySelector(".secili"); if (!s || s.textContent.trim() !== T("a.ayarMenusu.hizli")) hata.push("listede Hızlı seçili değil");
      if (!menuSec(T("a.ayarMenusu.yavas"))) return { hata: hata.concat("listede Yavaş yok") };
      await u(200);
      if (kayit() !== "yavas") hata.push("Yavaş görünüm kaydına yazılmadı: " + kayit());
      ver({ tip: "sohbet", yeni: [${[1, 2, 3].map((i) => M(5000000 + i)).join(",")}, { no: 5000004, tur: "takip", kaynak: "twitch", platform: "twitch", kullanici: "takipci", zaman: Date.now() }, ${[5, 6, 7].map((i) => M(5000000 + i)).join(",")}] });
      await u(300);
      if (!bolum().querySelector(".p-akis-satir.olay")) hata.push("olay satırı bekletildi");
      if (mesajlar().length !== 1) hata.push("Yavaş'ta ilk anda 1 mesaj beklenirdi: " + mesajlar().length);
      await u(1200);
      if (mesajlar().length !== 2) hata.push("bir aralık sonra 2 mesaj beklenirdi: " + mesajlar().length);
      await u(6500);
      var g = mesajlar().join(",");
      if (g !== "m5000001,m5000002,m5000003,m5000005,m5000006,m5000007") hata.push("mesaj kayboldu ya da sıra bozuldu: " + g);
      // Birikme: 80 mesaj birden → ilki hemen, kalanı bir adımda (yarım listeyi geçti)
      var c = []; for (var i = 0; i < 80; i++) c.push({ no: 5000100 + i, tur: "sohbet", kaynak: "twitch", platform: "twitch", kullanici: "hiz", metin: "b" + i, roller: [], zaman: Date.now() });
      ver({ tip: "sohbet", yeni: c }); await u(1500);
      var b = mesajlar().filter(function (x) { return x.charAt(0) === "b"; });
      if (b.length !== 80 || b[79] !== "b79") hata.push("birikince arayı kapatmadı: " + b.length + " / 80");
      return { hata: hata }; })()`, 30000);
    if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "Yavaş ölçülemedi");
    if (!(await yukle())) return neden.concat("yenileme sonrası sayfa hazır olmadı").join(" | ");
    const r3 = await k.js(`(async function () { ${HAZIRLA} ${SAY}
      ${PLATFORM} await u(300); bolumAc("sohbet"); await u(400);
      if (sohbetHizAl() !== "yavas") hata.push("yenilenince Yavaş kalmadı");
      bolum().querySelector(".sohbet-arac .sohbet-hiz").click(); await u(300);
      if (!menuSec(T("a.ayarMenusu.hizli"))) return { hata: hata.concat("listede Hızlı yok") };
      await u(200);
      if (kayit() !== undefined && kayit() !== null) hata.push("Hızlı'da kayıt silinmedi: " + kayit());
      ver({ tip: "sohbet", hepsi: [] }); await u(200);
      ver({ tip: "sohbet", yeni: [${[1, 2, 3, 4, 5].map((i) => M(5000300 + i)).join(",")}] }); await u(200);
      if (mesajlar().length !== 5) hata.push("Hızlı'da mesajlar geldiği gibi çıkmadı: " + mesajlar().length);
      return { hata: hata }; })()`, 15000);
    if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "Hızlı ölçülemedi");
  } finally {
    await k.js(`(function () { var v = ${JSON.stringify(eski)}; if (v === null) localStorage.removeItem("yongastream_gorunum_cihaz"); else localStorage.setItem("yongastream_gorunum_cihaz", v);
      baglanti.gonder({ tip: "baglantiIste" }); bolumAc("deck", true); return true; })()`).catch(() => {});
    await uyu(400);
  }
  return neden.length ? neden.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "PB-EA Sohbet akış hızı: Hızlı/Yavaş, Yavaş'ta tek tek ve kayıpsız, olay beklemez, birikince arayı kapatır, cihaz başına kalır (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: (k) => pbEA(k) },
  { ad: "PB-E Sohbet platform etiketi: yazılı, platforma özel sabit renk, tanıtmayan nötr, dört temada okunur, yazı boyuyla büyür, Platform hesaplarında aynı (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: (k) => pbE(k, false) },
  { ad: "PB-Et Sohbet platform etiketi: aynı denetim ve dar ekranda mesaja yer kalır (telefon)", cihaz: "telefon", birKez: true, calis: (k) => pbE(k, true) },
] };
