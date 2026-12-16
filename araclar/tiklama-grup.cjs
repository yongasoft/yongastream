// Tıklama bekçisinin grup çerçevesi senaryoları (Topuz 2, ikinci parça: isler/D-topuz-2.md; tiklama-senaryolar.cjs listesine ekler).
//   T2-2   bilgisayar: Düzenleyici → Paneller'de boş bir deneme sayfası; "Çerçeve ekle" → köşeden büyüt → içine Topuz 1 ve bir düğme
//          bırak → çerçeveyi sürükle (içindekiler birlikte gelir) → çift tıkla başlık ver → Kaydet. Sonunda deneme sayfası silinir.
//   T2-2t  telefon: panelde çerçeve + başlık görünür, dokunmayı yutmaz (içindeki düğme üstte); geçici çerçeve ve düğme kaydedilmez,
//          sonunda eski hâli çizilir.
// Kopya ortamdadır; gerçek tuş gönderilmez.
const { uyu } = require("./pencere-ortak.cjs");

const SAYFA = "t2grupDeneme";
async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}
// Taslak çerçevesinde bir hücre bölgesinin ekrandaki ortası (palet bırakma: sol üst hücre = round(px/adim - w/2))
const HUCRE = `function (x, y, w, h) { var r = dz.yerlesimEl.getBoundingClientRect(), s = dz.olcek, m = dz.m;
  return { x: r.left + (x * m.adim + (w * m.kare + (w - 1) * m.b) / 2) * s, y: r.top + (y * m.adim + (h * m.kare + (h - 1) * m.b) / 2) * s }; }`;
// Paletten aranan öğeyi bulur (arama kutusuyla), ortasını verir
async function paletBul(k, aranan) {
  await k.js(`(function () { var a = document.querySelector("#dzSahne input[type=search]") || [].slice.call(document.querySelectorAll("input[type=search]")).filter(__tk.gor)[0];
    a.value = ${JSON.stringify(aranan)}; a.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await uyu(300);
  return k.js(`(function () { var o = [].slice.call(document.querySelectorAll(".palet-oge")).filter(function (e) { return __tk.gor(e) && e.getAttribute("aria-label").indexOf(${JSON.stringify(aranan)}) >= 0; })[0];
    if (!o) return null; o.scrollIntoView({ block: "center" }); dz.yerlesimEl.scrollIntoView({ block: "nearest" }); var r = o.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
}
async function paletiTemizle(k) {
  await k.js(`(function () { var a = [].slice.call(document.querySelectorAll("input[type=search]")).filter(__tk.gor)[0]; if (a && a.value) { a.value = ""; a.dispatchEvent(new Event("input", { bubbles: true })); } return true; })()`);
}
async function birak(k, aranan, x, y, w, h) {
  const o = await paletBul(k, aranan);
  if (!o) return `paletde "${aranan}" yok`;
  const hd = await k.js(`(${HUCRE})(${x}, ${y}, ${w}, ${h})`);
  await k.surukle(o.x, o.y, hd.x, hd.y, 12);
  await uyu(350);
  return true;
}
const grupId = (k) => k.js(`(function () { var g = dzSayfa().dugmeler.filter(grupMu)[0]; return g ? g.id : null; })()`);

async function t22(k, yer, g) {
  let sonuc = true;
  try {
    await k.olcu(1366, 900); await uyu(300);
    // Boş deneme sayfası ve Düzenleyici → Paneller (sayfa seçimi kurulum: elle sayfa açmak bu senaryonun konusu değil)
    await k.js(`(function () { V.sayfalar = V.sayfalar.filter(function (p) { return p.id !== "${SAYFA}"; }); V.sayfalar.push({ id: "${SAYFA}", ad: "T2", dugmeler: [] });
      kaydet(); bolumAc("duzen", true); dzBolumAc("paneller"); dz.sayfaId = "${SAYFA}"; dz.secili = null; dzCiz(); return true; })()`);
    await uyu(600); await k.yardimci();
    if (!(await bekle(k, `dz.yerlesimEl && dz.yerlesimEl.isConnected && dzSayfa().id === "${SAYFA}"`))) return "Düzenleyici → Paneller deneme sayfasıyla açılmadı";
    // 1) Çerçeve ekle
    const t1 = await k.tikla(`$[].slice.call(document.querySelectorAll(".yerlesim-araclari .arac-cerceve")).filter(__tk.gor)[0]`);
    if (t1 !== "tamam") return "Çerçeve ekle düğmesine basılamadı: " + t1;
    if (!(await bekle(k, `dzSayfa().dugmeler.some(grupMu)`))) return "çerçeve eklenmedi";
    const fid = await grupId(k);
    const y0 = await k.js(`JSON.stringify(dz.yerler["${fid}"])`);
    const d1 = await k.js(`({ yer: dz.yerler["${fid}"], el: !!dz.yerlesimEl.querySelector('.p-grup[data-id="${fid}"]'),
      baslik: (dz.yerlesimEl.querySelector('.p-grup[data-id="${fid}"] .p-grup-baslik') || {}).textContent, beklenen: T("a.kutuphane.cerceveBasligi") })`);
    if (!d1.el || d1.baslik !== d1.beklenen || !d1.yer.cer) return "çerçeve taslakta görünmüyor: " + JSON.stringify(d1);
    k.adim("T2-2 Çerçeve ekle: taslakta çerçeve + başlık", true);
    // 2) Sağ tık → Düzenle penceresinden (P4) iki satır uzat (3×2 → 3×4): Topuz (2×3) sığsın
    const acG = await k.js(`(function () { var t = dz.yerlesimEl.querySelector('[data-id="${fid}"]'); if (!t) return "düğme yok"; t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.duzenle"); }); if (!b) return "sağ tık menüsünde Düzenle yok"; b.click(); return document.querySelector("#katman .dz-yer-bolum") ? true : "Düzenle penceresinde bu cihazdaki yer bölümü yok"; })()`); await uyu(300);
    if (acG !== true) return "çerçeve: " + acG;
    for (let i = 0; i < 2; i++) { // baştaki "$": ifade (seçici değil)
      if ((await k.tikla(`$document.querySelector("#katman .dz-yer-bolum").querySelectorAll(".p-sayi")[1].querySelectorAll("button")[1]`)) !== "tamam") return "çerçeve için pencerede yükseklik + basılamadı " + y0;
      await uyu(350);
    }
    await k.js(`(function () { panelKapat(); return true; })()`);
    const b2 = await k.js(`dz.yerler["${fid}"]`);
    if (b2.h !== 4 || b2.w !== 3) return "çerçeve büyümedi: " + JSON.stringify(b2);
    // 3) İçine Topuz 1 (2×3) ve bir düğme (1×1)
    const tz = await k.js(`T("a.topuz.topuzNo", { no: 1 })`);
    let r = await birak(k, tz, b2.x, b2.y + 1, 2, 3); if (r !== true) return r;
    await paletiTemizle(k);
    // Düğme: "Boş düğme ekle" ilk boş yere koyar (çerçevenin dışı); oradan sürüklenip çerçevenin boş üst satırına taşınır
    const bd = await k.tikla(`$[].slice.call(document.querySelectorAll(".yerlesim-araclari .arac-bos")).filter(__tk.gor)[0]`);
    if (bd !== "tamam") return "Boş düğme ekle'ye basılamadı: " + bd;
    await uyu(300);
    if (await k.js(`!!document.querySelector(".dz-menu")`)) await k.tikla(`$[].slice.call(document.querySelectorAll(".dz-menu [role=menuitem], .dz-menu button")).filter(__tk.gor)[0]`);
    await uyu(300);
    const yd = await k.js(`(function () { var id = dz.secili, d = dzSayfa().dugmeler.filter(function (x) { return x.id === id; })[0]; if (!d || grupMu(d)) return null;
      var y = dz.yerler[id], a = (${HUCRE})(y.x, y.y, y.w, y.h); return { id: id, y: y, x0: a.x, y0: a.y }; })()`);
    if (!yd) return "boş düğme eklenmedi";
    if (yd.y.w > 3 || yd.y.h > 1) return "düğme şablonu çerçevenin üst satırına sığmıyor: " + JSON.stringify(yd.y);
    const adim = await k.js(`dz.m.adim * dz.olcek`);
    await k.surukle(yd.x0, yd.y0, yd.x0 + (b2.x - yd.y.x) * adim, yd.y0 + (b2.y - yd.y.y) * adim, 12);
    await uyu(350);
    const ic = await k.js(`({ ic: grupIcindekiler(dz.yerler, "${fid}").map(function (id) { var d = dzSayfa().dugmeler.filter(function (x) { return x.id === id; })[0]; return d && d.gorev && d.gorev.tur; }), hepsi: Object.keys(dz.yerler).length })`);
    if (ic.ic.indexOf("topuz") < 0 || ic.ic.length < 2) return "Topuz ve düğme çerçevenin içine girmedi: " + JSON.stringify(ic);
    k.adim("T2-2 Topuz ve düğme çerçevenin içinde", true);
    // 4) Çerçeveyi boş bir hücresinden sürükle: bir sütun sağa ya da (sığmazsa) bir satır aşağı; içindekiler birlikte gelir
    const once = await k.js(`JSON.stringify(dz.yerler)`);
    const ts = await k.js(`(function () { var y = dz.yerler["${fid}"], sag = y.x + y.w < dz.m.sut; var a = (${HUCRE})(y.x + 2, y.y + 2, 1, 1);
      return { x: a.x, y: a.y, dx: sag ? dz.m.adim * dz.olcek : 0, dy: sag ? 0 : dz.m.adim * dz.olcek, sag: sag }; })()`);
    await k.surukle(ts.x, ts.y, ts.x + ts.dx, ts.y + ts.dy, 12);
    await uyu(350);
    const tas = await k.js(`(function () { var o = JSON.parse(${JSON.stringify(once)}), dx = ${ts.sag ? 1 : 0}, dy = ${ts.sag ? 0 : 1}, kotu = [];
      Object.keys(o).forEach(function (id) { var a = o[id], b = dz.yerler[id]; if (!b || b.x !== a.x + dx || b.y !== a.y + dy) kotu.push(id); }); return kotu; })()`);
    if (tas.length) return "çerçeve içindekilerle birlikte taşınmadı: " + JSON.stringify(tas) + " " + (await k.js(`JSON.stringify(dz.yerler)`));
    k.adim("T2-2 Çerçeve içindekilerle birlikte taşındı", true);
    // 5) Çift tık Düzenle penceresini açar (P4); başlık alanına "Ses", Bitti
    const ct = await k.js(`(function () { var y = dz.yerler["${fid}"]; return (${HUCRE})(y.x + 2, y.y + 2, 1, 1); })()`);
    for (let i = 0; i < 2; i++) { await k.surukle(ct.x, ct.y, ct.x, ct.y, 1); await uyu(120); }
    if (!(await bekle(k, `document.querySelector("#katman .dz-yer-bolum") && document.querySelector("#katman input")`, 3000))) return "çift tık Düzenle penceresini açmadı";
    await k.js(`(function () { var i = document.querySelector("#katman input"); i.focus(); i.value = "Ses"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    await uyu(200);
    const bt = await k.tikla(`$[].slice.call(document.querySelectorAll("#katman .panel-alt .dugme")).filter(__tk.gor)[0]`);
    if (bt !== "tamam") return "Düzenle penceresinde Bitti basılamadı: " + bt;
    await uyu(300);
    const bs = await k.js(`({ veri: dzSayfa().dugmeler.filter(function (x) { return x.id === "${fid}"; })[0].yazi, ekran: (dz.yerlesimEl.querySelector('.p-grup[data-id="${fid}"] .p-grup-baslik') || {}).textContent,
      pencere: !!document.querySelector("#katman .dz-yer-bolum") })`);
    if (bs.veri !== "Ses" || bs.ekran !== "Ses" || bs.pencere) return "başlık değişmedi: " + JSON.stringify(bs);
    k.adim("T2-2 Çift tık → Düzenle penceresinde başlık verildi", true);
    // 6) Kaydet: cihaza gider; taslak = cihazdaki ("Cihazda şu an" çerçevesinde de çerçeve + başlık)
    const kd = await k.tikla(`$document.getElementById("dzGonder")`);
    if (kd !== "tamam") return "Kaydet'e basılamadı: " + kd;
    await uyu(400);
    const kayit = await bekle(k, `document.getElementById("dzGeriAl").disabled && [].slice.call(document.querySelectorAll("#dzSahne .p-grup .p-grup-baslik")).filter(function (e) { return e.textContent === "Ses"; }).length >= 2`, 5000);
    if (!kayit) return "Kaydet'ten sonra cihazdaki düzende çerçeve yok: " + (await k.js(`[].slice.call(document.querySelectorAll("#dzSahne .p-grup-baslik")).map(function (e) { return e.textContent; }).join(",") + " geriAl:" + !document.getElementById("dzGeriAl").disabled`));
    k.adim("T2-2 Kaydet: çerçeve cihazın düzeninde", true);
    if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/t2-grup-duzenleyici.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    // 7) Arayüz kullanılabilir: Kaydet düğmesine ulaşılıyor (üstünü örten yok)
    const ul = await k.js(`__tk.nokta(document.getElementById("dzGonder"))`);
    if (!ul || !ul.ok) sonuc = "işlemden sonra Kaydet düğmesine ulaşılamıyor: " + (ul ? ul.ust : "görünmüyor");
    return sonuc;
  } finally {
    await paletiTemizle(k);
    await k.js(`(function () { try { panelKapat(); } catch (e) {} V.sayfalar = V.sayfalar.filter(function (p) { return p.id !== "${SAYFA}"; });
      ["duzenler", "taslaklar"].forEach(function (a) { Object.keys(V[a] || {}).forEach(function (c) { if (V[a][c] && V[a][c].sayfalar) delete V[a][c].sayfalar["${SAYFA}"]; }); });
      dz.sayfaId = V.sayfalar[0].id; kaydet(); deckCiz(); if (aktifBolum === "duzen") dzCiz(); return true; })()`);
    await uyu(400);
    await k.olcu(g[0], g[1]);
  }
}

// T2-2t KALDI verince telefonun durumu: "veri yok" ile "veri var, çizilmedi"yi ayırır (tam turda üç kez kaldı, tek başına geçiyor)
const T22_TESHIS = `(function () { try {
  var t = window.__t2g || {}, sy = sayfa(), hedef = V.sayfalar.filter(function (x) { return x.id === t.sayfa; })[0], bc = buCihazDurumu(), izg = document.getElementById("izgara");
  var yer = bc && hedef && bc.duzen.sayfalar[hedef.id], k = baglanti.kimlik || {};
  return { bolum: aktifBolum, aktifSayfa: aktifSayfa, cizilen: sy && sy.id + ":" + (sy.tur || "dugme"), hedef: t.sayfa, panelTuru: typeof panelTuru !== "undefined" ? panelTuru : "?",
    basiliTutuluyor: typeof basiliTutuluyor !== "undefined" ? basiliTutuluyor : "?", bekleyenCizim: typeof bekleyenCizim !== "undefined" ? bekleyenCizim : "?", duzenleme: typeof duzenleme !== "undefined" ? duzenleme : "?",
    rol: k.rol, tanim: k.tanim, bagli: !!baglanti.sunucuBagli, goster: (function () { try { return bolumGorunur("deck") + "/" + bolumGorunur("ayar"); } catch (e) { return "?"; } })(),
    sayfalar: V.sayfalar.map(function (x) { return x.id + ":" + (x.tur || "dugme"); }).join(","),
    veride: !!hedef && hedef.dugmeler.some(function (d) { return d.id === "t2gCer"; }), yerde: !!(yer && yer.t2gCer), cihaz: bc ? bc.c.id + "/" + bc.durum + "/elle:" + !!bc.duzen.elle : null,
    izgara: izg ? { cocuk: izg.children.length, grup: izg.querySelectorAll(".p-grup").length, gorunur: izg.getClientRects().length > 0 } : null };
} catch (h) { return { hata: String(h) }; } })()`;
async function t22t(k) {
  // Bu cihazın düzeninde ilk boş 2×1 yere bir çerçeve ve sol hücresine geçici bir düğme (kaydedilmez)
  // Kendi başlangıcı: Panel açık (önceki senaryo başka bölümde bırakmış olabilir)
  const kur = await k.js(`(function () { bolumAc("deck", true); var bc = buCihazDurumu(); if (!bc) return { yok: "düzen" }; var p = sayfa(), yerler = sayfaYerleri(bc.duzen, p);
    var y = bosYerBul(yerler, 2, 1, bc.duzen.sutun); if (!y) return { yok: "boş yer" };
    window.__t2g = { sayfa: p.id, yer: { x: y.x, y: y.y, w: 2, h: 1 }, dugme: "t2gDug" };
    p.dugmeler.push({ id: "t2gCer", yazi: "Ses", gorev: { tur: "grup" } }, { id: "t2gDug", yazi: "D", simge: "yildiz", renk: "", w: 1, h: 1, gorev: { tur: "sahne", hedef: "" } });
    yerler.t2gCer = { x: y.x, y: y.y, w: 2, h: 1, cer: 1 }; yerler.t2gDug = { x: y.x, y: y.y, w: 1, h: 1 };
    deckCiz(); return { ok: true, y: y }; })()`);
  try {
    if (!kur.ok) { k.adim("T2-2t bu sayfada " + kur.yok + " yok (denenmedi)", true); return true; }
    if (!(await bekle(k, `document.querySelector('#izgara .p-grup[data-grup="t2gCer"]')`, 3000))) return "telefonda çerçeve çizilmedi: " + JSON.stringify(await k.js(T22_TESHIS));
    const d = await k.js(`(function () { var g = document.querySelector('#izgara .p-grup[data-grup="t2gCer"]'), b = g.querySelector(".p-grup-baslik"), izg = document.getElementById("izgara");
      var dug = izg.querySelector('[data-id="' + window.__t2g.dugme + '"]') || [].slice.call(izg.children).filter(function (e) { return !e.classList.contains("p-grup"); })[0];
      var rb = b.getBoundingClientRect(), rg = g.getBoundingClientRect(), rd = dug.getBoundingClientRect();
      var ust = document.elementFromPoint(rd.left + rd.width / 2, rd.top + rd.height / 2);
      var kesen = izg.closest(".kaydir-alan") || izg.parentElement, rk = kesen.getBoundingClientRect();
      return { baslik: b.textContent, gorunur: rb.width > 0 && rb.height > 0 && getComputedStyle(b).visibility !== "hidden",
        dokunma: getComputedStyle(g).pointerEvents, ustteki: !!ust && (ust === dug || dug.contains(ust)),
        sarar: rg.left <= rd.left + 1 && rg.top <= rd.top + 1 && rg.right >= rd.right - 1 && rg.bottom >= rd.bottom - 1,
        kesilmez: rb.top >= rk.top - 1 && rb.left >= rk.left - 1 && rb.right <= rk.right + 1,
        pay: window.__t2g.yer.y === 0 ? izg.classList.contains("p-grup-alani") : true }; })()`);
    if (process.env.TIKLAMA_RESIM) await uyu(500);
    if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/t2-grup-telefon.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    const iyi = d.baslik === "Ses" && d.gorunur && d.dokunma === "none" && d.ustteki && d.sarar && d.kesilmez && d.pay;
    k.adim("T2-2t telefonda çerçeve + başlık; içindeki düğme basılır", iyi, JSON.stringify(d));
    return iyi ? true : "telefonda çerçeve beklenen gibi değil: " + JSON.stringify(d);
  } finally {
    await k.js(`(function () { if (!window.__t2g) return true; var p = V.sayfalar.filter(function (x) { return x.id === window.__t2g.sayfa; })[0];
      if (p) p.dugmeler = p.dugmeler.filter(function (x) { return x.id !== "t2gCer" && x.id !== "t2gDug"; }); var bc = buCihazDurumu();
      if (bc && bc.duzen.sayfalar[window.__t2g.sayfa]) { delete bc.duzen.sayfalar[window.__t2g.sayfa].t2gCer; delete bc.duzen.sayfalar[window.__t2g.sayfa].t2gDug; }
      delete window.__t2g; deckCiz(); return true; })()`);
  }
}

const senaryolar = [
  { ad: "T2-2 Grup çerçevesi: ekle, büyüt, içine topuz ve düğme, taşı, başlık, Kaydet", cihaz: "bilgisayar", birKez: true, calis: t22 },
  { ad: "T2-2t Grup çerçevesi telefonda: çerçeve + başlık, dokunma içindekine", cihaz: "telefon", birKez: true, calis: t22t },
];
module.exports = { senaryolar };
