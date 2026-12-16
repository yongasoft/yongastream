// Tıklama bekçisinin tam ekran dokunmatik yüzey paneli senaryosu (isler/E3; tiklama-senaryolar.cjs bunu listesine ekler).
//   E3-1t  telefon: gerçek cihazda bulunan hata (10.12): klavye açılıyor, bir daha kapanmıyordu. Klavye düğmesine bas → yazı kutusu odakta,
//          panel "klavye açık"; sonra (1) yüzeye dokun, (2) klavye düğmesine yeniden bas, (3) geri tuşu, (4) başka panele geç,
//          (5) başka bölüme geç: her birinde yazı kutusunun odağı bırakılmış, panel "klavye açık" değil, düğme basılı değil.
//          Ayrıca panelde yüzey ve tek klavye düğmesinden başka kontrol yok (kaydırma şeridi, sol/sağ tık, geri al/kopyala/yapıştır,
//          özel tuş sırası kalktı); klavye düğmesi yüzeyin üstünde durur (yüzeyden alan çalmaz).
// Kopya ortamdadır; gerçek tuş/fare gönderilmez (dokunuş Chromium'un içine verilir, sunucu kuru çalışır).
const { uyu } = require("./pencere-ortak.cjs");

const AC = `(async function () {
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var s = V.sayfalar.filter(function (x) { return x.tur === "dokunmatik"; })[0];
  // Başlangıç durumu (sonunda geri: GERI_AL): önceki sayfa, eklenen sayfa, rol bilgisinin kopyası
  window.__e3once = { sayfa: aktifSayfa, ekledi: !s, kimlik: baglanti.kimlik ? { rol: baglanti.kimlik.rol, tanim: baglanti.kimlik.tanim, klavye: baglanti.kimlik.klavye } : null };
  if (!s) { s = { id: "tkDokunmatikE3", ad: "Dokunmatik", tur: "dokunmatik", simge: "dokunmatik", dugmeler: [] }; V.sayfalar.push(s); }
  window.__e3 = s.id;
  bolumAc("deck", true); aktifSayfa = s.id; deckCiz(); await u(300);
  // Tam turda önceki senaryolar bu telefonun iznini düşürmüş olabilir: sadece bu pencerede klavyeli kurulsun (sunucuya bir şey gitmez)
  if (!klavyeIzinli()) {
    var ws = null, g = WebSocket.prototype.send;
    WebSocket.prototype.send = function () { ws = this; return g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = g;
    var k0 = baglanti.kimlik;
    if (ws && typeof ws.onmessage === "function") { window.__e3ws = ws; ws.onmessage({ data: JSON.stringify({ tip: "rol", rol: k0.rol, tanim: k0.tanim, klavye: true }) }); }
    await u(400);
  }
  return !!document.querySelector(".p-dokunmatik-panel .p-dp-klavye");
})()`;
// Klavye durumu: yazı kutusu odakta mı, panel sınıfı, düğmenin basılı hâli
const DURUM = `(function () { var p = document.querySelector(".p-dokunmatik-panel"); if (!p) return null;
  var g = p.querySelector(".p-dp-girdi"), d = p.querySelector(".p-dp-klavye");
  return { odak: document.activeElement === g, sinif: p.classList.contains("klavye-acik"), basili: !!d && d.getAttribute("aria-pressed") === "true" }; })()`;
// Sonraki senaryolar temiz başlasın: eklenen sayfa kalkar, Panel önceki sayfasına döner, sahte klavye izni geri alınır
const GERI_AL = `(function () { var o = window.__e3once; if (!o) return true;
  if (o.ekledi) V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== window.__e3; });
  if (window.__e3ws && o.kimlik) window.__e3ws.onmessage({ data: JSON.stringify({ tip: "rol", rol: o.kimlik.rol, tanim: o.kimlik.tanim, klavye: o.kimlik.klavye }) });
  aktifSayfa = V.sayfalar.some(function (x) { return x.id === o.sayfa; }) && o.sayfa !== window.__e3 ? o.sayfa : V.sayfalar[0].id;
  delete window.__e3once; delete window.__e3ws; delete window.__e3p; bolumAc("deck", true); deckCiz(); return true; })()`;
const KLAVYE = `$document.querySelector(".p-dokunmatik-panel .p-dp-klavye")`;
const YUZEY = `$document.querySelector(".p-dokunmatik-panel .p-dp-yuzey")`;

async function e31t(k) {
  const kusur = [];
  const durum = () => k.js(DURUM);
  const acik = (d) => d && d.odak && d.sinif && d.basili;
  const kapali = (d) => d && !d.odak && !d.sinif && !d.basili;
  async function klavyeAc(ne) {
    const t = await k.tikla(KLAVYE);
    if (t !== "tamam") { kusur.push(ne + ": klavye düğmesine basılamadı (" + t + ")"); return false; }
    await uyu(300);
    const d = await durum();
    if (!acik(d)) { kusur.push(ne + ": klavye düğmesine basınca klavye açılmadı " + JSON.stringify(d)); return false; }
    return true;
  }
  async function kapandiMi(ne) {
    await uyu(400);
    const d = await durum();
    if (!kapali(d)) kusur.push(ne + ": klavye açık kaldı " + JSON.stringify(d));
  }
  try {
    if (!(await k.js(AC, 15000))) return "dokunmatik yüzey paneli klavye düğmesiyle açılmadı";
    // Ekranda sadece yüzey + tek klavye düğmesi; düğme yüzeyin üstünde (yüzeyden alan çalmıyor)
    const e = await k.js(`(function () { var p = document.querySelector(".p-dokunmatik-panel"), y = p.querySelector(".p-dp-yuzey"), d = p.querySelector(".p-dp-klavye");
      var r = function (x) { var b = x.getBoundingClientRect(); return { x: b.left, y: b.top, g: b.width, h: b.height }; }, rp = r(p), ry = r(y), rd = r(d);
      var kontroller = [].filter.call(p.querySelectorAll("button, [role=button], [role=application], [role=toolbar], input:not(.p-dp-girdi), select"), function (x) { return x !== y && __tk.gor(x); });
      return { kontrol: kontroller.map(__tk.ad), yuzeyOrani: (ry.g * ry.h) / (rp.g * rp.h), dugmeUstte: rd.x >= ry.x - 1 && rd.y >= ry.y - 1 && rd.x + rd.g <= ry.x + ry.g + 1 && rd.y + rd.h <= ry.y + ry.h + 1 }; })()`);
    if (e.kontrol.length !== 1) kusur.push("panelde yüzey ve klavye düğmesinden başka kontrol var: " + e.kontrol.join(", "));
    if (e.yuzeyOrani < 0.97) kusur.push("yüzey panelin %" + Math.round(e.yuzeyOrani * 100) + "'i (neredeyse hepsi olmalı)");
    if (!e.dugmeUstte) kusur.push("klavye düğmesi yüzeyin üstünde değil (yüzeyden alan çalıyor)");
    // (1) kullanıcının yolu: klavyeyi aç, yüzeye dokun
    if (await klavyeAc("yüzey")) {
      const t = await k.tikla(YUZEY);
      if (t !== "tamam") kusur.push("yüzeye dokunulamadı: " + t); else await kapandiMi("yüzeye dokununca");
    }
    // (2) klavye düğmesi aç/kapa
    if (await klavyeAc("düğme")) { await k.tikla(KLAVYE); await kapandiMi("klavye düğmesine yeniden basınca"); }
    // (3) geri tuşu (Android geri = tarayıcı geçmişinde geri)
    if (await klavyeAc("geri")) {
      await k.js(`(function () { history.back(); return true; })()`);
      await kapandiMi("geri tuşunda");
      if (!(await k.js(`!!document.querySelector(".p-dokunmatik-panel") && aktifBolum === "deck"`))) kusur.push("geri tuşu panelden çıkardı (sadece klavye kapanmalıydı)");
    }
    // (4) başka panele geç (gezinme çubuğundaki gibi), sonra geri dön
    if (await klavyeAc("panel")) {
      const yok = await k.js(`(function () { var g = V.sayfalar.filter(function (x) { return x.tur !== "dokunmatik"; })[0]; if (!g) return true;
        var p = document.querySelector(".p-dokunmatik-panel"); window.__e3p = p; aktifSayfa = g.id; deckCiz(); return false; })()`);
      if (yok) kusur.push("başka panel yok, panel geçişi denenemedi");
      else {
        await uyu(400);
        const d = await k.js(`(function () { var p = window.__e3p, g = p.querySelector(".p-dp-girdi"); return { odak: document.activeElement === g, sinif: p.classList.contains("klavye-acik") }; })()`);
        if (d.odak || d.sinif) kusur.push("başka panele geçince klavye açık kaldı " + JSON.stringify(d));
        await k.js(`(function () { aktifSayfa = window.__e3; deckCiz(); return true; })()`); await uyu(300);
      }
    }
    // (5) başka bölüme geç (Ayarlar), sonra Panel'e dön
    if (await klavyeAc("bölüm")) {
      await k.js(`(function () { window.__e3p = document.querySelector(".p-dokunmatik-panel"); bolumAc("ayar", true); return true; })()`);
      await uyu(400);
      const d = await k.js(`(function () { var p = window.__e3p, g = p.querySelector(".p-dp-girdi"); return { odak: document.activeElement === g, sinif: p.classList.contains("klavye-acik") }; })()`);
      if (d.odak || d.sinif) kusur.push("başka bölüme geçince klavye açık kaldı " + JSON.stringify(d));
      await k.js(`(function () { bolumAc("deck", true); aktifSayfa = window.__e3; deckCiz(); return true; })()`); await uyu(300);
    }
    return kusur.length ? kusur.join(" · ") : true;
  } finally {
    await k.js(`(function () { var g = document.querySelector(".p-dp-girdi"); if (g && document.activeElement === g) g.blur(); return true; })()`);
    await k.js(GERI_AL).catch(() => {}); await uyu(300);
  }
}

const senaryolar = [
  { ad: "E3-1t Dokunmatik panel: klavye her yoldan tamamen kapanır; ekranda yüzey + tek klavye düğmesi", cihaz: "telefon", birKez: true, calis: e31t },
];
module.exports = { senaryolar };
