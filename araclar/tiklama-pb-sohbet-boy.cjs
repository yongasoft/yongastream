// İş kartı PB, S3: Sohbet'te cihaz başına yazı boyu (arayuz/js/sohbet.js sohbetBoy*, panel.css #bolum-sohbet[data-boy]).
// PB-S3 bilgisayar ve telefon: bağlı platformla Sohbet açılır, rozetli bir satır gelir → araç satırında yazı boyu düğmesi görünür ve
//   ekran okuyucu adı var · basınca dört kademeli liste (Normal seçili) · "Çok büyük": mesaj yazısı, platform simgesi ve rozet 1.3 kat ·
//   seçim bu cihazın görünüm kaydında (sunucuya gitmez), sayfa yenilenince kalır · "Normal" tek basışla varsayılana döner, kayıt silinir ·
//   dar ekranda araç satırı taşmaz. Sonunda gerçek platform listesi yeniden istenir, kayıt eski hâline döner.
const { uyu } = require("./pencere-ortak.cjs");

const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [], ver = function (m) { window.__z5ws.onmessage({ data: JSON.stringify(m) }); };
  var bolum = function () { return document.getElementById("bolum-sohbet"); };
  var px = function (e, a) { return e ? parseFloat(getComputedStyle(e)[a]) : 0; };
  var olc = function () { var b = bolum(); return { yazi: px(b.querySelector(".p-akis-liste"), "fontSize"), simge: px(b.querySelector(".p-akis-on svg"), "width") || px(b.querySelector(".p-akis-on .p-platform-etiketi"), "fontSize"), /* PB E: simge yerine platform etiketi */ rozet: px(b.querySelector(".p-akis-rozet"), "width") }; };
  var kayit = function () { try { return (JSON.parse(localStorage.getItem("yongastream_gorunum_cihaz") || "null") || {}).sohbetBoy; } catch (e) { return "bozuk"; } };
`;
// Bağlı platform sahte "baglantilar" mesajıyla verilir (telefon kaynak açamaz); sonunda gerçek liste yeniden istenir.
const PLATFORM = `ver({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "",
  denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] });`;
// Rozet resmi: sunucunun resim yolu biçiminde; dosya yoksa resim düşer, ölçüm için yüklenmiş sayılması gerekmez (öğe ölçüyle kalır diye
// hata olayından önce ölçülür). Bu yüzden rozet ölçümü "varsa" yapılır.
const SATIR = `{ no: 3000001, tur: "sohbet", kaynak: "twitch", platform: "twitch", kullanici: "boyizleyici", metin: "yazı boyu mesajı", roller: [], zaman: Date.now(),
  rozetler: [{ ad: "rozet", resim: "/resim/AAAAAAAAAAAAAAAAAAAAAA" }] }`;

async function pbS3(k, telefon) {
  const yukle = async () => {
    await k.js("location.reload(); true").catch(() => {}); await uyu(600);
    return k.durum().p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000);
  };
  const neden = [];
  const eski = await k.js(`localStorage.getItem("yongastream_gorunum_cihaz")`);
  try {
    const r1 = await k.js(`(async function () { ${HAZIRLA}
      ${PLATFORM} await u(300);
      if (!sohbetVar()) return { hata: ["platform bağlıyken Sohbet görünmedi"] };
      bolumAc("sohbet"); await u(400);
      ver({ tip: "sohbet", yeni: [${SATIR}] }); await u(300);
      var d = bolum().querySelector(".sohbet-arac .sohbet-boy");
      if (!gor(d)) hata.push("yazı boyu düğmesi görünmüyor");
      else if ((d.getAttribute("aria-label") || d.textContent || "").indexOf(T("h.genel.yaziBoyutu")) < 0) hata.push("yazı boyu düğmesinin adı yok");
      if (bolum().dataset.boy !== "normal") hata.push("varsayılan kademe Normal değil: " + bolum().dataset.boy);
      window.__boyNormal = olc();
      if (!window.__boyNormal.yazi || !window.__boyNormal.simge) hata.push("akış ölçülemedi (satır gelmedi)");
      return { hata: hata }; })()`, 20000);
    if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
    if ((await k.tikla(`$document.querySelector("#bolum-sohbet .sohbet-arac .sohbet-boy")`)) !== "tamam") return "yazı boyu düğmesine basılamadı";
    await uyu(300);
    const r2 = await k.js(`(async function () { ${HAZIRLA}
      var m = document.querySelector(".dz-menu"); if (!gor(m)) return { hata: ["yazı boyu listesi açılmadı"] };
      var y = [].map.call(m.querySelectorAll("button"), function (b) { return b.textContent.trim(); });
      [T("a.ayarMenusu.kucuk"), T("h.genel.normal"), T("h.genel.buyuk"), T("h.genel.cokBuyuk")].forEach(function (x) { if (y.indexOf(x) < 0) hata.push("listede yok: " + x); });
      var s = m.querySelector(".secili"); if (!s || s.textContent.trim() !== T("h.genel.normal")) hata.push("listede Normal seçili değil");
      return { hata: hata }; })()`);
    if (!r2 || r2.hata.length) return r2 ? r2.hata.join(" | ") : "liste ölçülemedi";
    if ((await k.tikla(`$[].find.call(document.querySelectorAll(".dz-menu button"), function (b) { return b.textContent.trim() === T("h.genel.cokBuyuk"); })`)) !== "tamam") return "'Çok büyük'e basılamadı";
    await uyu(300);
    const r3 = await k.js(`(async function () { ${HAZIRLA}
      var n = window.__boyNormal, b = olc(), oran = function (a, c) { return c ? a / c : 0; };
      if (Math.abs(oran(b.yazi, n.yazi) - 1.3) > 0.03) hata.push("yazı 1.3 kat değil: " + n.yazi + " → " + b.yazi);
      if (Math.abs(oran(b.simge, n.simge) - 1.3) > 0.03) hata.push("platform simgesi yazıyla büyümedi: " + n.simge + " → " + b.simge);
      if (n.rozet && b.rozet && Math.abs(oran(b.rozet, n.rozet) - 1.3) > 0.03) hata.push("rozet yazıyla büyümedi: " + n.rozet + " → " + b.rozet);
      if (kayit() !== "cokBuyuk") hata.push("seçim bu cihazın görünüm kaydına yazılmadı: " + kayit());
      var a = bolum().querySelector(".sohbet-arac"); if (a && a.scrollWidth > a.clientWidth + 1) hata.push("araç satırı taşıyor");
      if (document.documentElement.scrollWidth > innerWidth + 1) hata.push("sayfa yatay taşıyor");
      return { hata: hata }; })()`);
    if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "büyütme ölçülemedi");
    // Yenilenince kalır (cihaz başına kayıt)
    if (!(await yukle())) return neden.concat("yenileme sonrası sayfa hazır olmadı").join(" | ");
    const r4 = await k.js(`(async function () { ${HAZIRLA}
      ${PLATFORM} await u(300);
      bolumAc("sohbet"); await u(400);
      if (bolum().dataset.boy !== "cokBuyuk") hata.push("yenilenince yazı boyu kalmadı: " + bolum().dataset.boy);
      return { hata: hata }; })()`, 15000);
    if (!r4 || r4.hata.length) neden.push(r4 ? r4.hata.join(" | ") : "yenileme ölçülemedi");
    // Varsayılana dönüş: tek basış
    if ((await k.tikla(`$document.querySelector("#bolum-sohbet .sohbet-arac .sohbet-boy")`)) !== "tamam") neden.push("yazı boyu düğmesine ikinci kez basılamadı");
    await uyu(300);
    if ((await k.tikla(`$[].find.call(document.querySelectorAll(".dz-menu button"), function (b) { return b.textContent.trim() === T("h.genel.normal"); })`)) !== "tamam") neden.push("'Normal'e basılamadı");
    await uyu(300);
    const r5 = await k.js(`(async function () { ${HAZIRLA}
      if (bolum().dataset.boy !== "normal") hata.push("Normal'e dönmedi: " + bolum().dataset.boy);
      if (kayit() !== null && kayit() !== undefined) hata.push("Normal'de kayıt silinmedi: " + kayit());
      return { hata: hata }; })()`);
    if (!r5 || r5.hata.length) neden.push(r5 ? r5.hata.join(" | ") : "dönüş ölçülemedi");
    if (telefon) {
      const g = await k.js("[innerWidth, innerHeight]");
      await k.olcu(320, 640); await uyu(400);
      const r6 = await k.js(`(function () { var a = document.querySelector("#bolum-sohbet .sohbet-arac"), s = [];
        if (!a || !a.getClientRects().length) s.push("dar ekranda araç satırı yok");
        else if (a.scrollWidth > a.clientWidth + 1) s.push("dar ekranda araç satırı taşıyor");
        return s; })()`);
      if (r6 && r6.length) neden.push(r6.join(" | "));
      await k.olcu(g[0], g[1]);
    }
  } finally {
    await k.js(`(function () { var v = ${JSON.stringify(eski)}; if (v === null) localStorage.removeItem("yongastream_gorunum_cihaz"); else localStorage.setItem("yongastream_gorunum_cihaz", v);
      if (typeof sohbetBoyUygula === "function") sohbetBoyUygula(); baglanti.gonder({ tip: "baglantiIste" }); bolumAc("deck", true); return true; })()`).catch(() => {});
    await uyu(400);
  }
  return neden.length ? neden.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "PB-S3 Sohbet yazı boyu: düğme, dört kademe, yazı simge rozet birlikte, cihaz başına kalır, Normal'e tek basış (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: (k) => pbS3(k, false) },
  { ad: "PB-S3t Sohbet yazı boyu: aynı denetim ve dar ekranda taşma yok (telefon)", cihaz: "telefon", birKez: true, calis: (k) => pbS3(k, true) },
] };
