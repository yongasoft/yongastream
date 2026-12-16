// Tıklama bekçisinin gezinme senaryoları (iş kartı B; tiklama-senaryolar.cjs bunları listesine ekler).
// Alt gezinme çubuğu gerçek parmak/fare olaylarıyla (Chromium girdi komutları) sürülür; ölçülenler sayıdır, görüntü değil:
//   B-1t / B-1  aynı parmak yolunda kaç panel geçiliyor (yavaş ve hızlı çekiş), basılıyken önizleme kartı (parmağın üstünde, altında
//               panel adı, bırakınca o panel açılıyor), "Gezinme hızı" ayarı (Ayarlar'da var, bu cihazda kalır, ortak ayara yazılmaz)
//   B-2t        sürgü / topuz / tekerlek üstünden başlayan hareket sayfayı değiştirmiyor ve kaydırmıyor (boş yerden başlayan değiştiriyor);
//               kesilen dokunuşta (touchCancel, kaybolan yakalama) kontrol "basılı" kalmıyor
// Test panelleri sadece bu penceredeki V'ye eklenir (sunucuya gitmez), sonunda geri alınır.
const { uyu } = require("./pencere-ortak.cjs");

const YOL = 150; // parmak yolu (px, CSS): eski çubukta 360 px genişlikte ~4 panel
// Test panellerini kurar: n yayın paneli (her birinde birkaç renkli düğme), kontrollu ise ilk panelde kaydırıcı, topuz, tekerlek ve
// sayfanın kayabilmesi için çok düğme. Döner: { sayi, bolum }
const kur = (k, n, kontrollu) => k.js(`(async function () {
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__gzYedek) window.__gzYedek = { sayfalar: V.sayfalar, aktif: aktifSayfa, tur: panelTuru, pc: localStorage.getItem("yongastream_pc_panel"), gor: localStorage.getItem("yongastream_gorunum_cihaz") };
  var renk = ["#c0392b", "#2980b9", "#27ae60", "#8e44ad", "#d35400", "#16a085", "#f1c40f", "#2c3e50"], l = [];
  for (var i = 0; i < ${n}; i++) {
    var d = [];
    for (var j = 0; j < 6; j++) d.push({ id: "tkGd" + i + "_" + j, yazi: "D" + j, renk: renk[(i + j) % renk.length], gorev: { tur: "molaUzat" } });
    l.push({ id: "tkGez" + i, ad: "Gez " + (i + 1), renk: renk[i % renk.length], dugmeler: d });
  }
  if (${!!kontrollu}) {
    var k0 = l[0].dugmeler = [{ id: "tkKay", yazi: "Kaydirici", gorev: { tur: "kaydirici", hedef: "tkK1" }, w: 1, h: 2 },
      { id: "tkTop", yazi: "Topuz", gorev: { tur: "topuz", hedef: "1" }, w: 2, h: 2 },
      { id: "tkTek", yazi: "Tekerlek", gorev: { tur: "tekerlek", hedef: "tkK2" }, w: 1, h: 1 }];
    for (var m = 0; m < 40; m++) k0.push({ id: "tkDol" + m, yazi: "Dolgu " + m, gorev: { tur: "molaUzat" } });
  }
  V.sayfalar = l;
  try { localStorage.setItem("yongastream_pc_panel", "1"); } catch (e) {}
  if (typeof pcPanelUygula === "function") pcPanelUygula();
  panelTuruAyarla("yayin"); aktifSayfa = l[0].id; seciliTus = null; duzenleme = false;
  bolumAc("deck", true); deckCiz(); altCubukCiz();
  await u(400);
  return { sayi: gorunurSayfalar().length, bolum: aktifBolum };
})()`);
const geriAl = (k) => k.js(`(function () { var y = window.__gzYedek; if (!y) return true; window.__gzYedek = null;
  V.sayfalar = y.sayfalar; panelTuruAyarla(y.tur); aktifSayfa = y.aktif;
  try { if (y.pc == null) localStorage.removeItem("yongastream_pc_panel"); else localStorage.setItem("yongastream_pc_panel", y.pc);
    if (y.gor == null) localStorage.removeItem("yongastream_gorunum_cihaz"); else localStorage.setItem("yongastream_gorunum_cihaz", y.gor); } catch (e) {}
  if (typeof pcPanelUygula === "function") pcPanelUygula();
  deckCiz(); altCubukCiz(); return true; })()`);
const sira = `gorunurSayfalar().map(function (x) { return x.id; }).indexOf(aktifSayfa)`;

// Parmak (telefon) ya da fare (bilgisayar) olayları
function girdi(k) {
  const { p, tel } = k.durum();
  if (tel) return {
    bas: (x, y) => p.cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }),
    oyna: (x, y) => p.cdp("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }),
    birak: () => p.cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
    iptal: () => p.cdp("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }),
  };
  return {
    bas: async (x, y) => { await p.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.cdp("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 }); },
    oyna: (x, y) => p.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 }),
    birak: (x, y) => p.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 }),
  };
}
// Orta parçaya basılı tut (tut ms), adim adımda dx kadar kaydır (adım arası ms), bırak. Bırakmadan önce önizleme ölçülür.
async function cubukSur(k, o) {
  const n = await k.js(`(function () { var e = document.querySelector("#altCubuk .p-ac-orta"); if (!e || !__tk.gor(e)) return null; var r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, i: ${sira} }; })()`);
  if (!n) return null;
  const g = girdi(k);
  await g.bas(n.x, n.y); await uyu(o.tut || 650);
  let x = n.x;
  for (let i = 1; i <= o.adim; i++) { x = n.x + o.dx * i / o.adim; await g.oyna(x, n.y); await uyu(o.ms); }
  await uyu(60);
  const on = await k.js(`(function () {
    var c = document.querySelector("#altCubuk .p-altcubuk"), oz = document.querySelector("#altCubuk .p-ac-onizleme"), kart = oz && oz.querySelector(".p-kart");
    var ad = document.querySelector("#altCubuk .p-ac-balon"), bar = document.querySelector("#altCubuk .p-ac-orta > i").getBoundingClientRect(); // görünen çizgi
    var kr = kart && __tk.gor(kart) ? kart.getBoundingClientRect() : null, ar = ad && __tk.gor(ad) ? ad.getBoundingClientRect() : null;
    return { seriyor: c.classList.contains("seriyor"), kart: !!kr, dugme: kart ? kart.querySelectorAll(".p-kart-izgara > i").length : 0,
      ad: ar ? ad.textContent : "", adAltta: !!(kr && ar && ar.top >= kr.bottom - 1), ustte: !!(kr && (ar ? ar.bottom : kr.bottom) <= bar.top + 1),
      kartX: kr ? kr.left + kr.width / 2 : null, ekranda: !!(kr && kr.left >= 0 && kr.right <= innerWidth && kr.top >= 0),
      olcu: kr ? [kr.left, kr.top, kr.width, kr.height, ar ? ar.bottom : null, bar.top, innerWidth, innerHeight].map(Math.round).join(",") : "" };
  })()`);
  if (o.iptal && g.iptal) await g.iptal(); else await g.birak(x, n.y);
  await uyu(450);
  const son = await k.js(`({ i: ${sira}, ad: (gorunurSayfalar().filter(function (x) { return x.id === aktifSayfa; })[0] || {}).ad, seriyor: !!document.querySelector("#altCubuk .p-altcubuk.seriyor"), katman: __tk.katmanlar().length })`);
  return { w: Math.round(n.w), parmakX: Math.round(x), bas: n.i, son: son.i, gecen: Math.abs(son.i - n.i), on, sonAd: son.ad, sonSeriyor: son.seriyor, katman: son.katman };
}
// Başa dön (her ölçüm aynı yerden başlasın)
const basaDon = (k) => k.js(`(function () { aktifSayfa = gorunurSayfalar()[0].id; seciliTus = null; deckCiz(); altCubukCiz(); return true; })()`).then(() => uyu(300));

async function b1(k) {
  const tel = k.durum().tel;
  const kurulan = await kur(k, 30, false);
  try {
    if (!kurulan || kurulan.sayi !== 30 || kurulan.bolum !== "deck") return "test panelleri kurulamadı: " + JSON.stringify(kurulan);
    const sonuc = {};
    // Hız ayarı: Ayarlar → Görünüm → "Gezinme hızı"; her seçimde aynı iki çekiş
    const ayar = await k.js(`(function () { var b = document.querySelectorAll("#gezinmeHiziSecici button"); return [].map.call(b, function (x) { return x.dataset.hiz; }); })()`);
    const hizlar = ayar.length ? ayar : [""];
    for (const h of hizlar) {
      if (h) await k.js(`(function () { gorunumKoy("gezinmeHizi", ${JSON.stringify(h)}); if (typeof gezinmeHiziUygula === "function") gezinmeHiziUygula(); altCubukCiz(); return true; })()`);
      await basaDon(k);
      const yavas = await cubukSur(k, { adim: 15, ms: 40, dx: -YOL });
      await basaDon(k);
      const hizli = await cubukSur(k, { adim: 4, ms: 4, dx: -YOL });
      if (!yavas || !hizli) return "alt çubuk bulunamadı";
      sonuc[h || "tek"] = { yavas: yavas.gecen, hizli: hizli.gecen, w: yavas.w, ilk: yavas, ilkHizli: hizli };
    }
    const ozet = Object.keys(sonuc).map((h) => `${h}: yavaş ${sonuc[h].yavas}, hızlı ${sonuc[h].hizli}`).join(" · ");
    const s0 = sonuc[Object.keys(sonuc)[0]];
    // Eski çubuk: dilim = orta parçanın üçte biri (en az 28 px), ivme yok → bu yolda geçilen panel
    const eski = Math.round(YOL / Math.max(28, s0.w / 3));
    k.adim(`B ölçüm (${tel ? "telefon, parmak" : "bilgisayar, fare"}, yol ${YOL} px, orta parça ${s0.w} px)`, true, `${ozet} · eski formül: ${eski}`);
    const l = [];
    if (!ayar.length) l.push("Ayarlar'da \"Gezinme hızı\" seçimi yok (#gezinmeHiziSecici)");
    else if (ayar.join() !== "yavas,orta,hizli") l.push("Gezinme hızı seçenekleri: " + ayar.join());
    const orta = sonuc.orta || s0;
    if (!(orta.yavas > eski)) l.push(`varsayılan (Orta) hızda yavaş çekişte ${orta.yavas} panel geçildi (eski ${eski}; daha çok olmalı)`);
    if (!(orta.hizli >= orta.yavas + 2)) l.push(`hızlı çekiş (${orta.hizli}) yavaştan (${orta.yavas}) belirgin çok değil: ivme yok`);
    if (sonuc.yavas && sonuc.hizli && !(sonuc.yavas.yavas < sonuc.orta.yavas && sonuc.orta.yavas < sonuc.hizli.yavas)) l.push("Yavaş < Orta < Hızlı sırası tutmuyor: " + ozet);
    // Önizleme: basılıyken kart (düğmeleriyle), parmağın üstünde, altında ad; bırakınca o panel
    for (const [ne, s] of [["yavaş", orta.ilk], ["hızlı", orta.ilkHizli]]) {
      const o = s.on;
      if (!o.seriyor) l.push(ne + ": basılı tutunca şerit açılmadı");
      if (!o.kart) l.push(ne + ": basılıyken önizleme kartı yok");
      else {
        if (o.dugme < 6) l.push(`${ne}: önizleme kartında ${o.dugme} düğme (6 beklenir)`);
        if (!o.ustte) l.push(ne + ": önizleme çubuğun üstünde değil (" + o.olcu + ")");
        if (!o.adAltta) l.push(ne + ": panel adı kartın altında değil");
        if (!o.ekranda) l.push(ne + ": önizleme kartı ekrandan taşıyor (" + o.olcu + ")");
        if (Math.abs(o.kartX - s.parmakX) > 120) l.push(`${ne}: önizleme parmaktan uzak (kart ${Math.round(o.kartX)}, parmak ${s.parmakX})`);
      }
      if (o.ad !== s.sonAd) l.push(`${ne}: önizlemedeki ad "${o.ad}", bırakınca açılan "${s.sonAd}"`);
      if (s.sonSeriyor || s.katman) l.push(ne + ": bırakınca şerit ya da pencere açık kaldı");
    }
    // Kesilen dokunuş (sadece parmak): şerit kapanır, panel değişmez
    if (tel) {
      await basaDon(k);
      const ip = await cubukSur(k, { adim: 6, ms: 30, dx: -60, iptal: true });
      if (ip.sonSeriyor) l.push("kesilen dokunuşta şerit açık kaldı");
      if (ip.son !== ip.bas) l.push("kesilen dokunuşta panel değişti");
    }
    // Ayar bu cihazın: Ayarlar'daki düğmeye basınca cihazın görünüm kaydına yazılır, ortak ayara (V.gorunum) yazılmaz
    if (ayar.length) {
      const a = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        ayarGrup = "genel"; bolumAc("ayar", true); await u(300);
        var b = document.querySelector('#gezinmeHiziSecici button[data-hiz="hizli"]'); if (!b) return null; b.scrollIntoView({ block: "center" }); return true; })()`);
      const t = a ? await k.tikla(`$document.querySelector('#gezinmeHiziSecici button[data-hiz="hizli"]')`) : "yok";
      await uyu(300);
      const d = await k.js(`({ kayit: (cihazGorunum() || {}).gezinmeHizi, ortak: V.gorunum && V.gorunum.gezinmeHizi, secili: (document.querySelector("#gezinmeHiziSecici button.secili") || { dataset: {} }).dataset.hiz || "" })`);
      if (t !== "tamam") l.push("Ayarlar'da Hızlı düğmesine basılamadı: " + t);
      else if (d.kayit !== "hizli" || d.secili !== "hizli") l.push("Hızlı seçilince bu cihazın kaydına yazılmadı: " + JSON.stringify(d));
      if (d.ortak !== undefined) l.push("gezinme hızı ortak ayara yazıldı");
    }
    return l.length ? l.join(" | ") : true;
  } finally { await geriAl(k); }
}

// Kontrol üstünden başlayan hareket (parmak): yana hızlı çekiş sayfayı değiştirmez, dikey çekiş sayfayı kaydırmaz; boş yerden başlayan
// yana çekiş sayfayı değiştirir (ölçümün kendisi doğru mu). Kesilen dokunuş ve kaybolan yakalama kontrolü "basılı" bırakmaz.
async function b2(k) {
  const { p } = k.durum();
  const kurulan = await kur(k, 4, true);
  try {
    if (!kurulan || kurulan.sayi !== 4) return "test panelleri kurulamadı: " + JSON.stringify(kurulan);
    const g = girdi(k), l = [], olcum = {};
    const yer = (sec) => k.js(`(function () { var e = document.querySelector(${JSON.stringify(sec)}); if (!e || !__tk.gor(e)) return null; e.scrollIntoView({ block: "center" });
      var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    const durum = () => k.js(`({ i: ${sira}, kay: document.getElementById("bolum-deck").scrollTop, basili: basiliTutuluyor, donuyor: [].map.call(document.querySelectorAll("#bolum-deck .donuyor"), __tk.ad).join(",") })`);
    const cek = async (n, dx, dy, son = "birak") => {
      await g.bas(n.x, n.y);
      for (let i = 1; i <= 6; i++) { await g.oyna(n.x + dx * i / 6, n.y + dy * i / 6); await uyu(16); }
      if (son === "iptal") await g.iptal(); else if (son === "birak") await g.birak();
      await uyu(450);
    };
    const hedefler = [["kaydırıcı", '#bolum-deck .tus[data-id="tkKay"]'], ["topuz", '#bolum-deck .tus[data-id="tkTop"] .topuz-cark'], ["tekerlek", '#bolum-deck .tus[data-id="tkTek"]']];
    for (const [ad, sec] of hedefler) {
      const n = await yer(sec);
      if (!n) { l.push(ad + " panelde yok"); continue; }
      const once = await durum();
      await cek(n, -170, 0);                  // yana hızlı çekiş
      const s1 = await durum();
      const n2 = await yer(sec);
      const once2 = await durum();
      await cek(n2 || n, 0, -160);             // dikey çekiş
      const s2 = await durum();
      olcum[ad] = { yana: s1.i !== once.i ? "sayfa değişti" : "kaldı", dikey: s2.kay - once2.kay };
      if (s1.i !== once.i) { l.push(ad + " üstünden yana çekince sayfa değişti"); await basaDon(k); }
      if (s2.kay !== once2.kay) l.push(`${ad} üstünden dikey çekince sayfa ${s2.kay - once2.kay} px kaydı`);
      if (s1.basili || s2.basili || s2.donuyor) l.push(ad + ": bırakınca basılı kaldı");
      // Kesilen dokunuş
      const n3 = await yer(sec);
      await cek(n3 || n, 0, -40, "iptal");
      const s3 = await durum();
      if (s3.basili || s3.donuyor) l.push(ad + ": kesilen dokunuşta basılı kaldı");
      // Yakalama kaybolursa (parmak hâlâ ekranda; tarayıcı yakalamayı bıraktı): kontrol bırakılmış sayılır
      const n4 = await yer(sec);
      await k.js(`(function () { window.__gzId = null; window.__gzDin = function (e) { window.__gzId = e.pointerId; window.__gzHedef = e.target; }; document.addEventListener("pointerdown", window.__gzDin, true); return true; })()`);
      const n5 = n4 || n;
      await g.bas(n5.x, n5.y); await uyu(40); await g.oyna(n5.x, n5.y - 3); await uyu(40); // yakalama bir olayda yerleşir
      const bul = await k.js(`(function () { document.removeEventListener("pointerdown", window.__gzDin, true); var t = window.__gzHedef; while (t && !(t.hasPointerCapture && t.hasPointerCapture(window.__gzId))) t = t.parentElement;
        if (t) t.releasePointerCapture(window.__gzId); return t ? __tk.ad(t) : "yakalayan yok (" + window.__gzId + ", " + __tk.ad(window.__gzHedef) + ")"; })()`);
      await g.oyna(n5.x, n5.y - 5); await uyu(150); // bırakılan yakalama da bir sonraki olayda işlenir
      const s4 = await durum(); // düğmenin genel 1 sn basılı tutma (ayar menüsü) sayacı sürebilir: burada sadece kontrolün kendi hali
      // Parmak kontrolün dışına gidip orada kalkar (yakalama yokken bırakma olayı kontrole hiç ulaşmaz)
      await g.oyna(5, 5); await uyu(50); await g.birak(); await uyu(300);
      const s5 = await durum();
      if (s4.donuyor) l.push(ad + ": yakalama kaybolunca kontrol basılı kaldı [" + bul + "]");
      if (s5.basili || s5.donuyor) l.push(ad + ": yakalama kaybolup parmak dışarıda kalkınca basılı kaldı");
    }
    // Ölçümün kendisi: boş yerden (düz düğmeden) başlayan yana çekiş sayfayı değiştirmeli
    const bos = await yer('#bolum-deck .tus[data-id="tkDol5"]');
    const once = await durum();
    if (bos) await cek(bos, -170, 0);
    const sonra = await durum();
    olcum["düz düğme"] = { yana: sonra.i !== once.i ? "sayfa değişti" : "kaldı" };
    if (!bos || sonra.i === once.i) l.push("düz düğmeden yana çekince sayfa değişmedi (ölçüm çalışmıyor)");
    k.adim("B-2 ölçüm (yana 170 px / dikey 160 px çekiş)", true, JSON.stringify(olcum));
    return l.length ? l.join(" | ") : true;
  } finally { await geriAl(k); }
}

const senaryolar = [
  { ad: "B-1t Gezinme çubuğu: hız, ivme, önizleme, Gezinme hızı ayarı (telefon)", cihaz: "telefon", birKez: true, calis: b1 },
  { ad: "B-1 Gezinme çubuğu fareyle (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: b1 },
  { ad: "B-2t Sürgü, topuz, tekerlek üstünden hareket sayfayı oynatmaz; kesilen dokunuş", cihaz: "telefon", birKez: true, calis: b2 },
];
module.exports = { senaryolar };
