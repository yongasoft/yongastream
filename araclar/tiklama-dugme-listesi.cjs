// Tıklama bekçisinin düğme listesi senaryoları (iş kartı DK, 1–5; tiklama-senaryolar.cjs bunları listesine ekler).
// Ölçülenler sayıdır, görüntü değil:
//   DK-1   Düzenleyici → Paneller listesi: başka programı yöneten her öğede program etiketi (.rozet.program) var, yongastream'in kendi
//          işlevlerinde yok; grup başlıklarında etiket yok; eski mavi "OBS" rozeti (.koken-obs) hiçbir yerde yok; programın adını taşıyan
//          grup, "Boş" ve "Sayfalar arası geçiş" listede yok; etiket dört temada okunur (yazı/zemin karşıtlığı ≥ 4.5)
//   DK-2   program bağlı değilken: durum satırı yok (gösterge OBS simgesinin rengi); o programın öğeleri
//          sönük (etiket değil), diğerleri değil; bağlanınca sönüklük kalkar
//   DK-4   taslağın yanındaki araçlar: "Sayfa geçişi ekle", "Boş düğme ekle" ve "Çerçeve ekle" taslağa tam bir öğe koyar (pencere açık kalmaz)
//   DK-4e  eski kayıtlı sayfa: sayfa geçişi düğmesi ve şablonlu boş düğme panelde çizilir, geçiş düğmesine basınca o sayfa açılır
//   DK-1t  telefon "Düğme ekle": araçlar aramanın üstünde, araçlarla geçiş/boş düğme seçilir, grup başlığında etiket yok
//   DK-5   kalemle kendi kategorin (karar 5): kalem aç/kapa (liste yerine düzenleyici), yeni kategori (HTML'li ad
//          yazı olarak basılır), ad değiştir + Geri al, düğmeyi yeni kategoriye taşı, gizle, klavyeyle sırala, kendi kategorisini sil
//          (düğme yerine döner), Varsayılana dön + Geri al; her adımda sunucu kaydı kabul etti (sürüm ilerledi, çakışma yok); sonunda eski hal
//   DK-5t  telefon (Sahip) Düğme ekle: kalem arama kutusunun yanında, düzenleme hâli açılır/kapanır; tanım yazamayan cihazda kalem yok
//   DK-6   program ışığı (Ek 1): açık/önde halka + nokta tema renginde, kullanıcının rengi aynı, yerinde güncellenir, kapanınca kalkar
//   DK-7   klasörden düğme (Ek 2): liste (logo + ad + onay kutusu, komut dosyası soluk ve nedenli; DK3: açacağı programın adı, ek ayar notu,
//          ayarın kendisi satıra basınca), seç + Kaydet → düğme, yeni öğe bildirimi
//   DK-7t  telefon: klasör düğmesi yok, telefondan klasör gösterme reddedilir
// Program durumu senaryoda sadece bu penceredeki değişkenlerle (OBS, baglantiDurum) değiştirilir; sonunda geri konur, sunucuya bir şey gitmez.
const { uyu } = require("./pencere-ortak.cjs");

const panellerAc = (k) => require("./tiklama-senaryolar.cjs").panellerAc(k);
const perdeSayisi = (k) => k.js(`[].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor).length`);
const dugmeSayisi = (k) => k.js(`Object.keys(dz.yerler || {}).length`);
// Taslağı cihazdakine geri döndür (sonraki tur temiz başlasın)
async function taslakGeriAl(k) {
  if (!(await k.js(`!document.getElementById("dzGeriAl").disabled`))) return true;
  if ((await k.tikla(`$document.getElementById("dzGeriAl")`)) !== "tamam") return "Taslağı geri al düğmesine basılamadı";
  await uyu(250);
  await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`);
  await uyu(300);
  return (await k.js(`!document.getElementById("dzGeriAl").disabled`)) ? "taslak geri alınamadı" : true;
}

// Listedeki etiket ve sönüklük kuralları (kok: liste kabı). Döner: hata listesi + sayılar
const ETIKET_DENETIM = `function (kok) {
  var h = [], programli = 0, kendi = 0;
  kok.querySelectorAll(".kut-grup > summary").forEach(function (s) { if (s.querySelector(".rozet.program, .koken")) h.push("grup başlığında etiket: " + s.textContent.trim().slice(0, 30)); });
  kok.querySelectorAll(".kut-grup > .palet-oge, .kut-grup > .p-satir").forEach(function (o) {
    var et = o.querySelectorAll(".rozet.program").length;
    if (o.dataset.dugmeProgrami) { programli++; if (et !== 1) h.push("programın öğesinde " + et + " etiket: " + (o.getAttribute("aria-label") || o.textContent).slice(0, 30)); }
    else { kendi++; if (et) h.push("kendi işlevinde program etiketi: " + (o.getAttribute("aria-label") || o.textContent).slice(0, 30)); }
  });
  var adlar = [].map.call(kok.querySelectorAll(".kut-grup .grup-ad"), function (e) { return e.textContent; });
  Object.keys(BAGLI_PROGRAMLAR).forEach(function (id) { var ad = BAGLI_PROGRAMLAR[id].ad; adlar.forEach(function (a) { if (a.indexOf(ad) >= 0) h.push("grup adı programın adını taşıyor: " + a); }); });
  return { h: h, programli: programli, kendi: kendi, gruplar: adlar.length };
}`;
// Sönüklük: id programı bağlı değilken o programın öğeleri .p-program-kopuk ve simgesi sönük, etiketi tam; diğerleri değil
const SONUK_DENETIM = `function (kok, kopuk) {
  var h = [], n = 0;
  kok.querySelectorAll(".kut-grup > .palet-oge, .kut-grup > .p-satir").forEach(function (o) {
    var bekle = kopuk && !!o.dataset.dugmeProgrami, var_ = o.classList.contains("p-program-kopuk");
    if (bekle !== var_) h.push((bekle ? "sönük değil: " : "yanlışlıkla sönük: ") + (o.getAttribute("aria-label") || o.textContent).slice(0, 30));
    if (bekle && var_ && n++ < 3) {
      var et = o.querySelector(".rozet.program"), on = o.firstElementChild;
      if (et && getComputedStyle(et).opacity !== "1") h.push("etiket de sönük");
      if (on && on !== et && !(parseFloat(getComputedStyle(on).opacity) < 1)) h.push("öğenin simgesi sönük değil");
    }
  });
  return h;
}`;
// Etiketin yazı/zemin karşıtlığı (zemin yarı saydamsa üstteki opak zemine karıştırılır)
const KARSITLIK = `function (e) {
  // rgb(…) / rgba(…) ya da color(srgb 0–1 …) (color-mix sonucu)
  function rgb(s) { var m = s.match(/[\\d.]+/g) || [0, 0, 0, 0], c = /^color\\(srgb/.test(s); if (c) m = m.slice(0);
    var f = c ? 255 : 1; return { r: m[0] * f, g: m[1] * f, b: m[2] * f, a: m[3] == null ? 1 : +m[3] }; }
  function kar(ust, alt) { return { r: ust.r * ust.a + alt.r * (1 - ust.a), g: ust.g * ust.a + alt.g * (1 - ust.a), b: ust.b * ust.a + alt.b * (1 - ust.a), a: 1 }; }
  var katlar = [];
  for (var a = e; a; a = a.parentElement) { var c = rgb(getComputedStyle(a).backgroundColor); if (c.a > 0) katlar.push(c); if (c.a >= 1) break; }
  var z = { r: 255, g: 255, b: 255, a: 1 }; for (var i = katlar.length - 1; i >= 0; i--) z = kar(katlar[i], z);
  var y = kar(rgb(getComputedStyle(e).color), z);
  function lum(c) { return [c.r, c.g, c.b].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  var l1 = lum(y), l2 = lum(z); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}`;

async function dk12(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  const r = await k.js(`(function () {
    var pl = document.getElementById("dzPalet"), h = [];
    var e = (${ETIKET_DENETIM})(pl); h = h.concat(e.h);
    if (!e.programli || !e.kendi) h.push("listede programın öğesi (" + e.programli + ") ya da kendi işlevi (" + e.kendi + ") yok");
    if (document.querySelector(".koken-obs")) h.push("eski mavi OBS rozeti duruyor");
    kutuphane(true, true).forEach(function (gr) { gr.liste.forEach(function (x) {
      if (gr.koken === "hazir" && (x.sablon || (x.gorev || {}).tur === "sayfa")) h.push("listede yerleşim aracı öğesi: " + gr.ad + " / " + x.yazi);
    }); });
    // Gerçek durumla uyum (bağlantı olayı sınıfları doğru kurmuş mu)
    var gercek = (${SONUK_DENETIM})(pl, !programBagliMi("obs")); if (gercek.length) h.push("başlangıç durumu: " + gercek[0]);
    var eskiO = OBS, eskiD = baglantiDurum;
    try {
      baglantiDurum = "kopuk"; programDurumYenile();
      if (pl.querySelectorAll(".p-durum").length) h.push("bağlı değilken listede durum satırı var (karar 13.12: gösterge OBS simgesinin rengi)");
      h = h.concat((${SONUK_DENETIM})(pl, true));
      OBS = eskiO || { sahneler: [], sesler: {}, kaynaklar: {} }; baglantiDurum = "bagli"; programDurumYenile();
      if (pl.querySelectorAll(".p-durum").length) h.push("bağlıyken durum satırı kaldı");
      h = h.concat((${SONUK_DENETIM})(pl, false));
    } finally { OBS = eskiO; baglantiDurum = eskiD; programDurumYenile(); }
    return { h: h, programli: e.programli, kendi: e.kendi, gruplar: e.gruplar };
  })()`);
  if (r.h.length) return r.h.slice(0, 6).join(" | ");
  // Dört temada okunurluk
  const temalar = k.TEMALAR || ["koyu"], kotu = [];
  const eski = await k.js(`localStorage.getItem("yongastream_tema")`);
  for (const t of temalar) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", ${JSON.stringify(t)}); } catch (e) {} zeminUygula(); return true; })()`);
    await uyu(800); // renk geçişi bitsin
    const o = await k.js(`(function () { var et = document.querySelector("#dzPalet .rozet.program"); if (!et) return { k: -1 };
      var cs = getComputedStyle(et); return { k: Math.round((${KARSITLIK})(et) * 10) / 10, yazi: cs.color, zemin: cs.backgroundColor, tema: document.documentElement.className }; })()`);
    if (o.k < 4.5) kotu.push(`${t}: ${o.k} (yazı ${o.yazi}, zemin ${o.zemin}, ${o.tema})`);
  }
  await k.js(`(function () { try { ${eski == null ? `localStorage.removeItem("yongastream_tema")` : `localStorage.setItem("yongastream_tema", ${JSON.stringify(eski)})`}; } catch (e) {} zeminUygula(); return true; })()`);
  if (kotu.length) return "program etiketi okunmuyor (karşıtlık < 4.5): " + kotu.join(", ");
  k.adim("DK-1 sayılar", true, `programın öğesi ${r.programli}, kendi işlevi ${r.kendi}, grup ${r.gruplar}, tema ${temalar.length}`);
  return true;
}

async function dk4(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  if ((await taslakGeriAl(k)) !== true) return "başlangıçta taslak geri alınamadı";
  const ar = await k.js(`[].slice.call(document.querySelectorAll("#dzSahne .dz-kolon:first-child .dz-etiket .yerlesim-araclari .dugme")).filter(__tk.gor).length`);
  // Üç araç: boş düğme, sayfa geçişi, grup çerçevesi (topuz grubu, c94cdfd); her biri aşağıda taslağa tam bir öğe koymalı
  if (ar !== 3) return `taslağın yanında ${ar} araç düğmesi (3 beklenirdi: boş düğme, sayfa geçişi, çerçeve)`;
  const hatalar = [];
  // Sayfa geçişi: menüden bu sayfada geçişi olmayan bir sayfa seçilir
  for (const [sinif, menuSec, denetim] of [
    ["arac-sayfa", `(function () { var var_ = dzSayfa().dugmeler.filter(function (d) { return dz.yerler[d.id] && (d.gorev || {}).tur === "sayfa"; }).map(function (d) { return d.gorev.hedef; });
        for (var i = 0; i < V.sayfalar.length; i++) if (var_.indexOf(V.sayfalar[i].id) < 0) return i; return 0; })()`,
      `(function (d) { return (d.gorev || {}).tur === "sayfa" && V.sayfalar.some(function (p) { return p.id === d.gorev.hedef; }); })`],
    ["arac-bos", `0`, `(function (d) { return !!d.sablon && V.sablonlar.some(function (s) { return s.id === d.sablon; }); })`],
    ["arac-cerceve", `0`, `(function (d) { return (d.gorev || {}).tur === "grup" && !!(dz.yerler[d.id] || {}).cer; })`]]) {
    const once = await dugmeSayisi(k);
    const s = await k.tikla(`$document.querySelector("#dzSahne .dz-kolon:first-child .${sinif}")`);
    if (s !== "tamam") { hatalar.push(`${sinif}: basılamadı (${s})`); continue; }
    await uyu(250);
    const menu = await k.js(`[].slice.call(document.querySelectorAll(".dz-menu [role=menuitem]")).filter(__tk.gor).length`);
    if (menu) {
      const i = await k.js(menuSec);
      const s2 = await k.tikla(`$[].slice.call(document.querySelectorAll(".dz-menu [role=menuitem]")).filter(__tk.gor)[${i}]`);
      if (s2 !== "tamam") { hatalar.push(`${sinif}: menü öğesine basılamadı (${s2})`); continue; }
      await uyu(300);
    }
    // Aynısı zaten varsa sorulur: "Yine de ekle"
    if ((await perdeSayisi(k)) === 1) { await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`); await uyu(300); }
    const n = await perdeSayisi(k), sonra = await dugmeSayisi(k);
    if (n) hatalar.push(`${sinif}: ${n} pencere açık kaldı`);
    if (sonra !== once + 1) { hatalar.push(`${sinif}: ${sonra - once} düğme eklendi (1 beklenirdi; menü ${menu})`); continue; }
    if (!(await k.js(`(${denetim})(dzSayfa().dugmeler.filter(function (d) { return d.id === dz.secili; })[0] || {})`))) hatalar.push(`${sinif}: eklenen düğme beklenen türde değil`);
  }
  const g = await taslakGeriAl(k);
  if (g !== true) hatalar.push(g);
  return hatalar.length ? hatalar.join(" | ") : true;
}

// Eski kayıtlı sayfa (DK 4 öncesi listeden eklenmiş geçiş ve şablonlu boş düğme): bu penceredeki V'de kurulur, sonunda geri alınır
async function dk4Eski(k) {
  const r = await k.js(`(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var y = { sayfalar: V.sayfalar, aktif: aktifSayfa, tur: panelTuru, pc: localStorage.getItem("yongastream_pc_panel") }, h = [];
    try {
      var sb = V.sablonlar[0] || { id: "", renk: "#2b3a55", w: 1, h: 1 }; // tasarim-istisna: deneme verisi
      V.sayfalar = [{ id: "dkEskiA", ad: "Eski A", dugmeler: [
          { id: "dkGecis", yazi: "Eski B", simge: "sayfa", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "sayfa", hedef: "dkEskiB" } },
          { id: "dkBos", yazi: "Yeni düğme", simge: "yildiz", renk: sb.renk, w: sb.w || 1, h: sb.h || 1, sablon: sb.id, gorev: { tur: "sahne", hedef: "" } }] },
        { id: "dkEskiB", ad: "Eski B", dugmeler: [] }];
      try { localStorage.setItem("yongastream_pc_panel", "1"); } catch (e) {}
      if (typeof pcPanelUygula === "function") pcPanelUygula();
      panelTuruAyarla("yayin"); aktifSayfa = "dkEskiA"; seciliTus = null; duzenleme = false;
      bolumAc("deck", true); deckCiz(); await u(400);
      var g = document.querySelector('#bolum-deck .tus[data-id="dkGecis"]'), b = document.querySelector('#bolum-deck .tus[data-id="dkBos"]');
      if (!g || !__tk.gor(g)) h.push("eski geçiş düğmesi panelde çizilmedi");
      if (!b || !__tk.gor(b)) h.push("eski şablonlu boş düğme panelde çizilmedi");
      return { h: h, var_: !!g };
    } catch (e) { h.push(e.message); return { h: h }; }
    finally { window.__dkYedek = y; }
  })()`);
  let sonuc = r.h || [];
  if (r.var_) {
    const s = await k.tikla(`$document.querySelector('#bolum-deck .tus[data-id="dkGecis"]')`);
    await uyu(500);
    const ak = await k.js(`aktifSayfa`);
    if (s !== "tamam") sonuc.push("eski geçiş düğmesine basılamadı: " + s);
    else if (ak !== "dkEskiB") sonuc.push("eski geçiş düğmesi sayfayı açmadı (açık: " + ak + ")");
  }
  await k.js(`(function () { var y = window.__dkYedek; if (!y) return true; window.__dkYedek = null;
    V.sayfalar = y.sayfalar; panelTuruAyarla(y.tur); aktifSayfa = y.aktif;
    try { if (y.pc == null) localStorage.removeItem("yongastream_pc_panel"); else localStorage.setItem("yongastream_pc_panel", y.pc); } catch (e) {}
    if (typeof pcPanelUygula === "function") pcPanelUygula(); deckCiz(); return true; })()`);
  return sonuc.length ? sonuc.join(" | ") : true;
}

// Telefon: "Düğme ekle" paneli (Sahip cihazdaki liste); seçilen öğe sadece yakalanır, sayfaya eklenmez
async function dk1t(k) {
  const ac = () => k.js(`(function () { window.__dkSecilen = null; bolumAc("deck", true); kutuphanePaneli(function (x) { window.__dkSecilen = x; panelKapat(); }); return true; })()`);
  await ac(); await uyu(400);
  const r = await k.js(`(function () {
    var h = [], kok = document.querySelector("#katman .kut-araclar"); kok = kok && kok.parentElement;
    if (!kok) return { h: ["Düğme ekle panelinde araçlar yok"] };
    var cocuk = [].slice.call(kok.children), a = cocuk.findIndex(function (e) { return e.classList.contains("kut-araclar"); }), ara = cocuk.findIndex(function (e) { return !!e.querySelector("input[type=search]"); });
    if (!(a >= 0 && a < ara)) h.push("sıra yanlış (araçlar " + a + ", arama " + ara + ")");
    if (kok.querySelectorAll(".kut-araclar .dugme").length !== 2) h.push("araç düğmesi sayısı " + kok.querySelectorAll(".kut-araclar .dugme").length);
    var e = (${ETIKET_DENETIM})(kok); h = h.concat(e.h);
    if (!e.programli) h.push("telefon listesinde programın öğesi yok");
    var eskiO = OBS, eskiD = baglantiDurum;
    try { baglantiDurum = "kopuk"; programDurumYenile(); if (kok.querySelectorAll(".p-durum").length) h.push("telefonda bağlı değilken listede durum satırı var");
      h = h.concat((${SONUK_DENETIM})(kok, true)); } finally { OBS = eskiO; baglantiDurum = eskiD; programDurumYenile(); }
    return { h: h };
  })()`);
  const hatalar = r.h.slice();
  // Seçenek menüsü de denensin: bu penceredeki V'ye geçici ikinci sayfa (kaydedilmez; seçilen öğe sadece yakalanır), sonunda geri
  await k.js(`(function () { window.__dkSayfalar = V.sayfalar; V.sayfalar = V.sayfalar.concat([{ id: "dkGecici", ad: "Geçici", dugmeler: [] }]); return true; })()`);
  try {
    for (const [sinif, bekle, menuBekle] of [["arac-sayfa", `(d.gorev || {}).tur === "sayfa" && d.gorev.hedef === "dkGecici"`, true], ["arac-bos", `!!d.sablon`, false]]) {
      await ac(); await uyu(400);
      const s = await k.tikla(`$document.querySelector("#katman .kut-araclar .${sinif}")`);
      if (s !== "tamam") { hatalar.push(`${sinif}: basılamadı (${s})`); continue; }
      await uyu(250);
      // Menüde her sayfa bir seçenek; geçici sayfa sonuncusu
      const m = await k.js(`[].slice.call(document.querySelectorAll(".dz-menu [role=menuitem]")).filter(__tk.gor).length`), ns = await k.js(`V.sayfalar.length`);
      if (menuBekle && m !== ns) hatalar.push(`${sinif}: menüde ${m} seçenek (${ns} beklenirdi)`);
      if (m) { await k.tikla(`$[].slice.call(document.querySelectorAll(".dz-menu [role=menuitem]")).filter(__tk.gor)[${menuBekle ? "V.sayfalar.length - 1" : 0}]`); await uyu(250); }
      if (!(await k.js(`(function (d) { return !!d && ${bekle}; })(window.__dkSecilen)`))) hatalar.push(`${sinif}: seçilen öğe beklenen türde değil`);
    }
  } finally {
    await k.js(`(function () { if (window.__dkSayfalar) { V.sayfalar = window.__dkSayfalar; window.__dkSayfalar = null; } if (typeof panelKapat === "function") panelKapat(); return true; })()`);
  }
  return hatalar.length ? hatalar.slice(0, 6).join(" | ") : true;
}

// ---- DK-5: kalemle kendi kategorin ----
const gorunen = (sec) => `[].slice.call(document.querySelectorAll(${JSON.stringify(sec)})).filter(__tk.gor)`;
// Açık pencerenin yazı alanına değer yazıp ana düğmesine basar (Parca.sor / Parca.pencere)
async function pencereDoldur(k, deger) {
  await uyu(250);
  const ok = await k.js(`(function () { var p = ${gorunen(".onay-perde")}.pop(); if (!p) return false; var g = p.querySelector("input, select"); if (!g) return false;
    g.value = ${JSON.stringify(deger)}; g.dispatchEvent(new Event("input", { bubbles: true })); g.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  if (!ok) return "pencere ya da yazı alanı yok";
  const s = await k.tikla(`$${gorunen(".onay-perde .dugme.ana")}.pop()`);
  await uyu(350);
  return s === "tamam" ? true : "pencerenin ana düğmesine basılamadı: " + s;
}
// Sunucu kaydı: gönderim bitti, çakışma yok, sürüm ilerledi
async function kayitBekle(k, once) {
  for (let i = 0; i < 40; i++) {
    const r = await k.js(`({ s: sunucuSurum, yol: ayarGonderimde || ayarKirli || bekleyenAyar })`);
    if (!r.yol && r.s > once) return true;
    await uyu(100);
  }
  return false;
}
const surum = (k) => k.js(`sunucuSurum`);
async function grupAc(k, id) {
  const acik = await k.js(`(function () { var a = document.querySelector('#dzPalet .p-sira-yer[data-id="${id}"] .p-acilir'); return a ? a.classList.contains("acik") : null; })()`);
  if (acik === null) return "grup satırı yok: " + id;
  if (acik) return true;
  const s = await k.tikla(`$document.querySelector('#dzPalet .p-sira-yer[data-id="${id}"] .p-acilir-bas')`);
  await uyu(200);
  return s === "tamam" ? true : "grup açılamadı (" + id + "): " + s;
}
async function dk5(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  const bas = await k.js(`(function () { window.__dk5 = { d: V.dugmeDuzeni ? JSON.parse(JSON.stringify(V.dugmeDuzeni)) : null, giz: (V.gizliGruplar || []).slice() };
    return { kalem: ${gorunen("#dzPalet .kut-kalem")}.length, duzen: !!document.querySelector("#dzPalet .kut-duzen-arac"), sira: kutuphane(true, true).map(function (g) { return g.id; }).join(",") }; })()`);
  if (bas.kalem !== 1) return `listenin başında ${bas.kalem} kalem (1 beklenirdi)`;
  if (bas.duzen) return "kaleme basmadan düzenleme hâli açık";
  const h = [];
  try {
    // Kalem: düzenleme hâli
    if ((await k.tikla(`$${gorunen("#dzPalet .kut-kalem")}[0]`)) !== "tamam") return "kaleme basılamadı";
    await uyu(400);
    const ac = await k.js(`({ arac: ${gorunen("#dzPalet .kut-duzen-arac")}.length, satir: ${gorunen("#dzPalet .p-sira-yer")}.length, grup: ${gorunen("#dzPalet .kut-grup")}.length,
      basili: (document.querySelector("#dzPalet .kut-kalem") || {}).getAttribute && document.querySelector("#dzPalet .kut-kalem").getAttribute("aria-pressed") })`);
    if (ac.arac !== 1 || ac.satir < 2 || ac.grup || ac.basili !== "true") return "düzenleme hâli açılmadı: " + JSON.stringify(ac);
    // Taşma: düzenleme hâlindeki satırlar ve araç düğmeleri kartın içinde kalır
    { const r = await grupAc(k, "yayinKayit"); if (r !== true) return r; }
    const tas = await k.js(`(function () { var kok = document.getElementById("dzPalet"), r = kok.getBoundingClientRect(), l = [];
      kok.querySelectorAll(".kut-duzen-arac .dugme, .p-sira-yer, .kut-duzen-islem .dugme, .kut-duzen-dugme").forEach(function (e) { var b = e.getBoundingClientRect();
        if (b.width && (b.left < r.left - 1 || b.right > r.right + 1)) l.push((e.className || "").split(" ").pop() + " " + Math.round(b.right - r.right)); });
      return l.slice(0, 4); })()`);
    if (tas.length) h.push("düzenleme hâlinde taşan öğe: " + tas.join(", "));
    // Yeni kategori: ad güvenilmeyen yazı (HTML olarak basılmamalı)
    const KOTU = "<b onclick=x>Dk5</b>";
    let v0 = await surum(k);
    if ((await k.tikla(`$${gorunen("#dzPalet .kut-yeni")}[0]`)) !== "tamam") return "Yeni kategori'ye basılamadı";
    { const r = await pencereDoldur(k, KOTU); if (r !== true) return "yeni kategori: " + r; }
    const yid = await k.js(`(function () { var y = ((V.dugmeDuzeni || {}).yeni || []).filter(function (x) { return x.ad === ${JSON.stringify(KOTU)}; })[0]; return y ? "y:" + y.id : ""; })()`);
    if (!yid) return "yeni kategori kayda girmedi";
    if (!(await kayitBekle(k, v0))) h.push("yeni kategori: sunucu kaydı kabul etmedi");
    const bas2 = await k.js(`(function () { var s = document.querySelector('#dzPalet .p-sira-yer[data-id="${yid}"] .p-satir-ad > b'); return { yazi: s ? s.textContent : null, html: !!document.querySelector("#dzPalet [onclick=x], #dzPalet .p-satir-ad b b") }; })()`);
    if (bas2.yazi !== KOTU || bas2.html) h.push("kategori adı yazı olarak basılmadı: " + JSON.stringify(bas2));
    // Ad değiştir (hazır grup) + Geri al
    const hazirAd = await k.js(`T("a.kutuphane.yayinVeKayit")`);
    { const r = await grupAc(k, "yayinKayit"); if (r !== true) return r; }
    v0 = await surum(k);
    if ((await k.tikla(`$document.querySelector('#dzPalet .p-sira-yer[data-id="yayinKayit"] .kut-ad')`)) !== "tamam") return "Adını değiştir'e basılamadı";
    { const r = await pencereDoldur(k, "Yayınım"); if (r !== true) return "ad değiştir: " + r; }
    const ad1 = await k.js(`(kutuphane(true, true).filter(function (g) { return g.id === "yayinKayit"; })[0] || {}).ad`);
    if (ad1 !== "Yayınım") h.push("ad değişmedi: " + ad1);
    if (!(await kayitBekle(k, v0))) h.push("ad değiştir: sunucu kaydı kabul etmedi");
    if ((await k.tikla(`$${gorunen(".toast.etkin .toast-dugme")}[0]`)) !== "tamam") h.push("ad değişikliğinde Geri al yok");
    await uyu(300);
    const ad2 = await k.js(`(kutuphane(true, true).filter(function (g) { return g.id === "yayinKayit"; })[0] || {}).ad`);
    if (ad2 !== hazirAd) h.push("Geri al adı geri getirmedi: " + ad2);
    if (await k.js(`JSON.stringify(V.dugmeDuzeni || {}).indexOf(${JSON.stringify(hazirAd)}) >= 0`)) h.push("hazır grup adı kullanıcı verisine yazıldı (dil değişince çevrilmez)");
    // Düğmeyi yeni kategoriye taşı
    { const r = await grupAc(k, "yayinKayit"); if (r !== true) return r; }
    const tasinan = await k.js(`(function () { var g = kutuphane(true, true).filter(function (g) { return g.id === "yayinKayit"; })[0]; return g && g.liste[0] ? dugmeAnahtari(g.liste[0]) : ""; })()`);
    v0 = await surum(k);
    if ((await k.tikla(`$document.querySelector('#dzPalet .p-sira-yer[data-id="yayinKayit"] .kut-tasi')`)) !== "tamam") return "taşı düğmesine basılamadı";
    { const r = await pencereDoldur(k, yid); if (r !== true) return "taşı: " + r; }
    const yerde = await k.js(`(function () { var g = kutuphane(true, true).filter(function (g) { return g.id === "${yid}"; })[0]; return !!g && g.liste.some(function (x) { return dugmeAnahtari(x) === ${JSON.stringify(tasinan)}; }); })()`);
    if (!yerde) h.push("düğme yeni kategoriye taşınmadı (" + tasinan + ")");
    if (!(await kayitBekle(k, v0))) h.push("taşı: sunucu kaydı kabul etmedi");
    // Gizle
    { const r = await grupAc(k, "yayinKayit"); if (r !== true) return r; }
    v0 = await surum(k);
    if ((await k.tikla(`$document.querySelector('#dzPalet .p-sira-yer[data-id="yayinKayit"] .kut-gizle')`)) !== "tamam") return "Gizle'ye basılamadı";
    await uyu(300);
    if (!(await k.js(`grupGizliMi(kutuphane(true, true).filter(function (g) { return g.id === "yayinKayit"; })[0])`))) h.push("grup gizlenmedi");
    if (!(await kayitBekle(k, v0))) h.push("gizle: sunucu kaydı kabul etmedi");
    // Sırala (klavye: ikinci satırın tutamacında ↑)
    const ikinci = await k.js(`(${gorunen("#dzPalet .p-sira-yer")}[1] || {}).dataset.id`);
    await k.js(`(function () { var t = ${gorunen("#dzPalet .p-sira-yer")}[1].querySelector(".p-sira-tut"); t.focus(); return true; })()`);
    v0 = await surum(k);
    await k.tus("ArrowUp", "ArrowUp", 38); await uyu(350);
    // Düzenleyicide görünen ilk satır (boş grup listede yok; düzende varsayılan komşusunun yanında kalır)
    const ilk = await k.js(`(${gorunen("#dzPalet .p-sira-yer")}[0] || {}).dataset.id`);
    if (ilk !== ikinci || (await k.js(`(V.dugmeDuzeni.sira || [])[0]`)) !== ikinci) h.push("sıralama işlemedi (ilk satır " + ilk + ", beklenen " + ikinci + ")");
    if (!(await kayitBekle(k, v0))) h.push("sırala: sunucu kaydı kabul etmedi");
    // Kendi kategorisini sil: taşınan düğme varsayılan grubuna döner
    { const r = await grupAc(k, yid); if (r !== true) return r; }
    if ((await k.tikla(`$document.querySelector('#dzPalet .p-sira-yer[data-id="${yid}"] .kut-sil')`)) !== "tamam") return "Sil'e basılamadı";
    await uyu(300);
    const geri = await k.js(`(function () { var g = kutuphane(true, true); return { var_: g.some(function (x) { return x.id === "${yid}"; }), yerinde: g.filter(function (x) { return x.id === "yayinKayit"; })[0].liste.some(function (x) { return dugmeAnahtari(x) === ${JSON.stringify(tasinan)}; }) }; })()`);
    if (geri.var_ || !geri.yerinde) h.push("silinen kategori: " + JSON.stringify(geri));
    // Varsayılana dön + Geri al + yeniden varsayılan
    const once = await k.js(`JSON.stringify(V.dugmeDuzeni || null)`);
    v0 = await surum(k);
    if ((await k.tikla(`$${gorunen("#dzPalet .kut-varsayilan")}[0]`)) !== "tamam") return "Varsayılana dön'e basılamadı";
    await uyu(300);
    const vs = await k.js(`({ d: V.dugmeDuzeni || null, sira: kutuphane(true, true).map(function (g) { return g.id; }).join(","), giz: kutuphane(true, true).filter(grupGizliMi).length })`);
    if (vs.d || vs.giz) h.push("Varsayılana dön düzeni silmedi: " + JSON.stringify(vs.d) + " gizli " + vs.giz);
    if (!(await kayitBekle(k, v0))) h.push("varsayılana dön: sunucu kaydı kabul etmedi");
    if ((await k.tikla(`$${gorunen(".toast.etkin .toast-dugme")}[0]`)) !== "tamam") h.push("Varsayılana dön'de Geri al yok");
    await uyu(300);
    if ((await k.js(`JSON.stringify(V.dugmeDuzeni || null)`)) !== once) h.push("Geri al düzeni geri getirmedi");
    if ((await k.tikla(`$${gorunen("#dzPalet .kut-varsayilan")}[0]`)) !== "tamam") h.push("ikinci Varsayılana dön'e basılamadı");
    await uyu(300);
    // Bitti: liste geri gelir
    if ((await k.tikla(`$${gorunen("#dzPalet .kut-bitti")}[0]`)) !== "tamam") h.push("Bitti'ye basılamadı");
    await uyu(400);
    const kapa = await k.js(`({ arac: ${gorunen("#dzPalet .kut-duzen-arac")}.length, grup: ${gorunen("#dzPalet .kut-grup")}.length, basili: document.querySelector("#dzPalet .kut-kalem").getAttribute("aria-pressed") })`);
    if (kapa.arac || !kapa.grup || kapa.basili !== "false") h.push("Bitti düzenleme hâlini kapatmadı: " + JSON.stringify(kapa));
    k.adim("DK-5 sayılar", true, `düzenlenen grup satırı ${ac.satir}, yeni kategori ${yid}, taşınan ${tasinan}`);
  } finally {
    // Eski hal (bu pencerenin başladığı düzen) geri konur ve kaydedilir
    await k.js(`(function () { var y = window.__dk5; if (!y) return true; window.__dk5 = null; kutDuzen.acik = false;
      if (y.d) V.dugmeDuzeni = y.d; else delete V.dugmeDuzeni; V.gizliGruplar = y.giz; kaydet(); if (aktifBolum === "duzen") dzCiz(); return true; })()`);
    await uyu(400);
  }
  return h.length ? h.slice(0, 6).join(" | ") : true;
}
// Telefon (Sahip) Düğme ekle: kalem arama kutusunun yanında; düzenleme hâli açılır, Bitti kapatır. Tanım yazamayan cihazda kalem yok.
async function dk5t(k) {
  await k.js(`(function () { kutDuzen.acik = false; bolumAc("deck", true); kutuphanePaneli(function () {}); return true; })()`);
  await uyu(400);
  const h = [];
  // Bu turda telefon Sahip değilse (önceki senaryo rolünü değiştirmiş): kalem hiç olmamalı (K-1t'deki gibi)
  if (!(await k.js(`tanimYazar()`))) {
    const yokR = await k.js(`({ kalem: document.querySelectorAll("#katman .kut-kalem").length, duzen: document.querySelectorAll("#katman .kut-duzen-arac").length })`);
    await k.js(`(function () { if (typeof panelKapat === "function") panelKapat(); return true; })()`);
    if (yokR.kalem || yokR.duzen) return "tanım yazamayan telefonda kalem/düzenleme var: " + JSON.stringify(yokR);
    k.adim("DK-5t telefon bu turda Sahip değil: kalem yok", true);
    return true;
  }
  const r = await k.js(`(function () { var s = document.querySelector("#katman .kut-ara-satir"); return { kalem: s ? s.querySelectorAll(".kut-kalem").length : -1, arama: s ? !!s.querySelector("input[type=search]") : false }; })()`);
  if (r.kalem !== 1 || !r.arama) h.push("kalem arama kutusunun yanında değil: " + JSON.stringify(r));
  else {
    if ((await k.tikla(`$document.querySelector("#katman .kut-kalem")`)) !== "tamam") h.push("kaleme basılamadı");
    await uyu(400);
    if (!(await k.js(`${gorunen("#katman .kut-duzen-arac")}.length === 1 && ${gorunen("#katman .p-sira-yer")}.length > 1`))) h.push("telefonda düzenleme hâli açılmadı");
    const tas = await k.js(`(function () { var l = []; document.querySelectorAll("#katman .kut-duzen-arac .dugme, #katman .p-sira-yer").forEach(function (e) { var b = e.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > innerWidth + 1)) l.push(e.className); }); return l.slice(0, 3); })()`);
    if (tas.length) h.push("telefonda taşan öğe: " + tas.join(", "));
    if ((await k.tikla(`$${gorunen("#katman .kut-bitti")}[0]`)) !== "tamam") h.push("telefonda Bitti'ye basılamadı");
    await uyu(300);
    if (!(await k.js(`${gorunen("#katman .kut-grup")}.length > 0 && !${gorunen("#katman .kut-duzen-arac")}.length`))) h.push("telefonda Bitti listeyi geri getirmedi");
  }
  // Tanım yazamayan cihaz (Normal/Kilitli): kalem yok, düzenleme hâli açılmaz
  const yok = await k.js(`(function () { var e = baglanti.kimlik.tanim, y = baglanti.kimlik.yerel; baglanti.kimlik.tanim = false; baglanti.kimlik.yerel = false;
    try { kutDuzen.acik = true; return { kalem: !!kutDuzenDugmesi(), acik: kutDuzenAcikMi() }; } finally { baglanti.kimlik.tanim = e; baglanti.kimlik.yerel = y; kutDuzen.acik = false; } })()`);
  if (yok.kalem || yok.acik) h.push("tanım yazamayan cihazda kalem/düzenleme var: " + JSON.stringify(yok));
  await k.js(`(function () { if (typeof panelKapat === "function") panelKapat(); return true; })()`);
  return h.length ? h.join(" | ") : true;
}

// DK-6 program ışığı (Ek 1): program açan düğme açıkken çerçevede tema renginde halka + nokta, öndeyse daha belirgin; kullanıcının rengi aynı;
// veri yerinde güncellenir (panel yeniden çizilmeden); kapanınca ışık ve nokta kalkar; program düğmesi olmayan düğmede hiç yok.
// Veri sunucudan gelmiş gibi bu pencerede konur (sunucu tarafı saldiri-denemesi 26'da); sonunda eski sayfalar geri konur.
async function dk6(k) {
  const r = await k.js(`(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var y = { sayfalar: V.sayfalar, aktif: aktifSayfa, tur: panelTuru, veri: WIDGET_VERI.programIsigi, pc: localStorage.getItem("yongastream_pc_panel") }, h = [];
    try {
      var renk = Parca.palet.renk("kokboya");
      V.sayfalar = [{ id: "dkIsik", ad: "Işık", dugmeler: [
        { id: "dkIsikA", yazi: "Oyun", simge: "oyun", renk: renk, w: 1, h: 1, gorev: { tur: "makro", hedef: "mkIsikA" } },
        { id: "dkIsikB", yazi: "Çizim", simge: "ekran", renk: renk, w: 1, h: 1, gorev: { tur: "makro", hedef: "mkIsikB" } },
        { id: "dkIsikC", yazi: "Sahne", simge: "katman", renk: renk, w: 1, h: 1, gorev: { tur: "sayfa", hedef: "dkIsik" } }] }];
      WIDGET_VERI.programIsigi = { "m:mkIsikA": 1, "m:mkIsikB": 2 };
      try { localStorage.setItem("yongastream_pc_panel", "1"); } catch (e) {}
      if (typeof pcPanelUygula === "function") pcPanelUygula();
      panelTuruAyarla("yayin"); aktifSayfa = "dkIsik"; seciliTus = null; duzenleme = false;
      bolumAc("deck", true); deckCiz(); await u(300);
      var t = function (id) { return document.querySelector('#izgara .tus[data-id="' + id + '"]'); };
      var A = t("dkIsikA"), B = t("dkIsikB"), C = t("dkIsikC");
      if (!A || !B || !C) { h.push("düğmeler çizilmedi"); return { h: h }; }
      var nokta = function (e) { return e.querySelectorAll(":scope > .tus-isik").length; };
      var boy = function (e) { var n = e.querySelector(":scope > .tus-isik"); return n ? n.getBoundingClientRect().width : 0; };
      if (!A.classList.contains("program-acik") || nokta(A) !== 1) h.push("açık programın düğmesinde ışık/nokta yok");
      if (!B.classList.contains("program-onde") || nokta(B) !== 1) h.push("öndeki programın düğmesinde belirgin ışık yok");
      if (C.classList.contains("program-acik") || C.classList.contains("program-onde") || nokta(C)) h.push("program düğmesi olmayanda ışık var");
      if (!(boy(B) > boy(A))) h.push("öndeki nokta açıktakinden büyük değil: " + boy(A) + " / " + boy(B));
      if (A.style.getPropertyValue("--renk") !== renk) h.push("kullanıcının rengi değişti");
      // Halka tema renginde: --vurgu değiştirilince halka da değişir (elle renk yok)
      A.style.transition = "none"; var g0 = getComputedStyle(A).boxShadow; A.style.setProperty("--vurgu", "rgb(1, 2, 3)");
      var g1 = getComputedStyle(A).boxShadow; A.style.removeProperty("--vurgu"); A.style.removeProperty("transition");
      if (g1.indexOf("rgb(1, 2, 3)") < 0 || g0 === g1) h.push("halka tema renginden gelmiyor: " + g1.slice(0, 80));
      var n = A.querySelector(".tus-isik").getBoundingClientRect(), d = A.getBoundingClientRect();
      if (!(n.width > 0 && n.left >= d.left && n.right <= d.right && n.bottom <= d.bottom && n.top >= d.top)) h.push("nokta düğmenin içinde görünmüyor");
      if (!A.querySelector(".tus-isik").getAttribute("aria-label")) h.push("noktanın ekran okuyucu adı yok");
      // Veri değişti (oyun öne geldi, çizim kapandı): yerinde güncellenir, düğme öğesi aynı kalır
      WIDGET_VERI.programIsigi = { "m:mkIsikA": 2 }; piUygula(); await u(50);
      if (t("dkIsikA") !== A) h.push("panel yeniden çizildi (yerinde güncelleme bekleniyordu)");
      if (!A.classList.contains("program-onde") || A.classList.contains("program-acik")) h.push("öne gelen programın ışığı güncellenmedi");
      if (B.classList.contains("program-onde") || B.classList.contains("program-acik") || nokta(B)) h.push("kapanan programın ışığı/noktası kalkmadı");
      return { h: h };
    } catch (e) { h.push(e.message); return { h: h }; }
    finally { window.__dkIsikYedek = y; }
  })()`);
  // İsteğe bağlı görüntü (göze bakmak için): TIKLAMA_RESIM=<klasör> → dört temada açık/önde/normal düğme
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "oled", "gece", "acik"]) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); WIDGET_VERI.programIsigi = { "m:mkIsikA": 1, "m:mkIsikB": 2 };
      if (!window.__dk6M) { window.__dk6M = MAKROLAR.slice(); MAKROLAR.push({ id: "mkIsikA", ad: "Oyun", adimlar: [{ tur: "ac", yol: "x.exe" }] }, { id: "mkIsikB", ad: "Çizim", adimlar: [{ tur: "ac", yol: "y.exe" }] }); }
      deckCiz(); return true; })()`);
    await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/dk6-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  await k.js(`(function () { if (window.__dk6M) { MAKROLAR.length = 0; window.__dk6M.forEach(function (m) { MAKROLAR.push(m); }); window.__dk6M = null; } return true; })()`);
  await k.js(`(function () { var y = window.__dkIsikYedek; if (!y) return true; window.__dkIsikYedek = null;
    V.sayfalar = y.sayfalar; panelTuruAyarla(y.tur); aktifSayfa = y.aktif; if (y.veri === undefined) delete WIDGET_VERI.programIsigi; else WIDGET_VERI.programIsigi = y.veri;
    try { if (y.pc == null) localStorage.removeItem("yongastream_pc_panel"); else localStorage.setItem("yongastream_pc_panel", y.pc); } catch (e) {}
    if (typeof pcPanelUygula === "function") pcPanelUygula(); deckCiz(); return true; })()`);
  return r.h && r.h.length ? r.h.join(" | ") : true;
}

// DK-7 klasörden düğme (Ek 2): bilgisayarda arama satırında klasör düğmesi; pencere listeyi logo + ad + onay kutusuyla gösterir, komut dosyası
// soluk ve kutusuz (yanında nedeni); seçip Kaydet'e basınca "Klasörümdeki programlar" grubunda düğme olur; klasöre sonradan atılan öğe için
// "yeni öğe var" bildirimi çıkar ve Göster pencereyi açar. Klasör geçici (sahte dosyalar; hiçbiri çalıştırılmaz); sonunda bırakılır.
// Klasör seçme penceresi (Windows'un kendi penceresi) açılmaz: yol sunucuya bu pencereden gönderilir.
async function dk7(k) {
  const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
  const kl = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-dk7-"));
  fs.writeFileSync(path.join(kl, "Oyunum.exe"), "MZ deneme");
  fs.writeFileSync(path.join(kl, "Steam oyunu.url"), "[InternetShortcut]\r\nURL=steam://rungameid/730\r\n");
  fs.writeFileSync(path.join(kl, "baslat.bat"), "@echo x\r\n");
  // DK3 karar 4: sade bayraklı gerçek kısayol (Windows'un kendi WScript.Shell'iyle; hiçbir şey çalıştırılmaz)
  const betik = `$w = New-Object -ComObject WScript.Shell; $s = $w.CreateShortcut('${path.join(kl, "Ayarli oyun.lnk")}'); $s.TargetPath = '${path.join(kl, "Oyunum.exe")}'; $s.Arguments = '--launch-product=ad'; $s.Save()`;
  require("node:child_process").spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(betik, "utf16le").toString("base64")], { windowsHide: true });
  const h = [];
  try {
    { const a = await panellerAc(k); if (a !== true) return a; }
    const dg = await k.js(`${gorunen("#dzPalet .kut-klasor")}.length`);
    if (dg !== 1) return "bilgisayarda arama satırında klasör düğmesi yok (" + dg + ")";
    if ((await k.tikla(`$${gorunen("#dzPalet .kut-klasor")}[0]`)) !== "tamam") return "klasör düğmesine basılamadı";
    await uyu(500);
    if (!(await k.js(`${gorunen(".kd-pencere")}.length === 1`))) return "klasörden düğme penceresi açılmadı";
    await k.js(`baglanti.gonder({ tip: "klasorSec", yol: ${JSON.stringify(kl)} })`);
    await uyu(1200);
    const l = await k.js(`[].map.call(document.querySelectorAll(".kd-pencere .kd-oge"), function (e) { return { d: e.dataset.dosya, durum: e.dataset.durum, kutu: e.querySelectorAll("input[type=checkbox]").length, soluk: e.classList.contains("soluk"), alt: (e.querySelector(".bilgi") || {}).textContent || "", resim: !!e.querySelector("img, svg") }; })`);
    if (process.env.TIKLAMA_RESIM) fs.writeFileSync(`${process.env.TIKLAMA_RESIM}/dk7-pencere.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    const by = Object.fromEntries(l.map((x) => [x.d, x]));
    if (l.length !== 4) h.push("listede 4 öğe yok: " + JSON.stringify(l));
    if (!by["Oyunum.exe"] || by["Oyunum.exe"].kutu !== 1 || by["Oyunum.exe"].durum !== "yeni") h.push("program öğesinde onay kutusu yok");
    if (!by["Steam oyunu.url"] || by["Steam oyunu.url"].kutu !== 1) h.push("oyun kısayolunda onay kutusu yok");
    // DK3 karar 4: açacağı programın adı (yol değil) satırda; ek ayar kısa notla, ayarın kendisi satıra basınca (bir adım geride)
    const beklenenAlt = await k.js(`({ exe: T("a.klasorDugmeleri.acar", { durum: T("a.klasorDugmeleri.yeni"), program: "Oyunum.exe" }), url: T("a.klasorDugmeleri.acar", { durum: T("a.klasorDugmeleri.yeni"), program: "Steam" }),
      lnk: T("a.klasorDugmeleri.acarEkAyar", { durum: T("a.klasorDugmeleri.yeni"), program: "Oyunum.exe" }) })`);
    const ay = by["Ayarli oyun.lnk"];
    if (!by["Oyunum.exe"] || by["Oyunum.exe"].alt !== beklenenAlt.exe || !by["Steam oyunu.url"] || by["Steam oyunu.url"].alt !== beklenenAlt.url || !ay || ay.alt !== beklenenAlt.lnk || ay.kutu !== 1)
      h.push("açacağı programın adı / ek ayar notu satırda yok: " + JSON.stringify([by["Oyunum.exe"], by["Steam oyunu.url"], ay].map((x) => x && x.alt)));
    if (l.some((x) => /\\/.test(x.alt))) h.push("satırda yol görünüyor");
    const ayarOnce = await k.js(`${gorunen('.kd-pencere .kd-oge[data-dosya="Ayarli oyun.lnk"] .kd-ayar')}.length`);
    if ((await k.tikla(`$document.querySelector('.kd-pencere .kd-oge[data-dosya="Ayarli oyun.lnk"] .p-acilir-bas .p-satir-ad')`)) !== "tamam") h.push("ek ayarlı satıra basılamadı");
    await uyu(300);
    const ayar = await k.js(`(${gorunen('.kd-pencere .kd-oge[data-dosya="Ayarli oyun.lnk"] .kd-ayar')}[0] || {}).textContent || ""`);
    if (ayarOnce !== 0 || !ayar.includes("--launch-product=ad")) h.push("ek ayarın kendisi bir adım geride değil: " + ayarOnce + " / " + ayar);
    if (!by["baslat.bat"] || by["baslat.bat"].kutu || !by["baslat.bat"].soluk || !by["baslat.bat"].alt) h.push("komut dosyası soluk/kutusuz/nedenli değil: " + JSON.stringify(by["baslat.bat"]));
    if (!l.every((x) => x.resim)) h.push("öğede logo/simge yok");
    if (!(await k.js(`document.querySelector(".kd-pencere .kd-kaydet").disabled`))) h.push("hiçbir şey seçilmeden Kaydet etkin");
    if ((await k.tikla(`$document.querySelector('.kd-pencere .kd-oge[data-dosya="Oyunum.exe"] input[type=checkbox]')`)) !== "tamam") h.push("onay kutusuna basılamadı");
    await uyu(200);
    if ((await k.tikla(`$document.querySelector(".kd-pencere .kd-kaydet")`)) !== "tamam") h.push("Kaydet'e basılamadı");
    await uyu(1200);
    const sonra = await k.js(`({ n: KLASOR_DUGMELERI.length, ad: (KLASOR_DUGMELERI[0] || {}).ad, durum: (document.querySelector('.kd-pencere .kd-oge[data-dosya="Oyunum.exe"]') || { dataset: {} }).dataset.durum,
      grup: (kutuphane().filter(function (g) { return g.id === "klasor"; })[0] || { liste: [] }).liste.map(function (x) { return x.yazi + ":" + x.gorev.tur; }) })`);
    if (sonra.n !== 1 || sonra.ad !== "Oyunum" || sonra.durum !== "onayli" || sonra.grup.join() !== "Oyunum:klasorOgesi") h.push("onaylanan öğe düğme olmadı: " + JSON.stringify(sonra));
    if ((await k.tikla(`$document.querySelector(".kd-pencere .kd-bitti")`)) !== "tamam") h.push("Bitti'ye basılamadı");
    await uyu(400);
    if (await k.js(`${gorunen(".kd-pencere")}.length`)) h.push("pencere kapanmadı");
    const listede = await k.js(`[].some.call(document.querySelectorAll("#dzPalet .kut-grup .grup-ad"), function (e) { return e.textContent === T("a.klasorDugmeleri.grup"); })`);
    if (!listede) h.push("Düğmeler listesinde 'Klasörümdeki programlar' grubu yok");
    // Klasöre sonradan atılan öğe: bildirim, Göster pencereyi açar; öğe kendiliğinden düğme olmaz
    fs.writeFileSync(path.join(kl, "Sonradan.exe"), "MZ deneme");
    let bil = false;
    for (let i = 0; i < 30 && !bil; i++) { await uyu(200); bil = await k.js(`${gorunen(".toast.etkin .toast-dugme")}.length > 0`); }
    if (!bil) h.push("yeni öğe bildirimi çıkmadı");
    else {
      if ((await k.tikla(`$${gorunen(".toast.etkin .toast-dugme")}[0]`)) !== "tamam") h.push("bildirimdeki Göster'e basılamadı");
      await uyu(1200);
      const p = await k.js(`({ acik: ${gorunen(".kd-pencere")}.length, yeni: (document.querySelector('.kd-pencere .kd-oge[data-dosya="Sonradan.exe"]') || { dataset: {} }).dataset.durum, n: KLASOR_DUGMELERI.length })`);
      if (p.acik !== 1 || p.yeni !== "yeni" || p.n !== 1) h.push("Göster pencereyi açmadı ya da yeni öğe kendiliğinden eklendi: " + JSON.stringify(p));
      await k.tikla(`$document.querySelector(".kd-pencere .kd-bitti")`);
      await uyu(300);
    }
  } finally {
    await k.js(`(function () { baglanti.gonder({ tip: "klasorSec", yol: "" }); if (kdPencere) kdPencere.kapat(); kdPencere = null; return true; })()`);
    await uyu(600);
    for (const f of fs.readdirSync(kl)) { try { fs.unlinkSync(path.join(kl, f)); } catch { /* önemsiz */ } }
    try { fs.rmdirSync(kl); } catch { /* önemsiz */ }
  }
  return h.length ? h.join(" | ") : true;
}
// DK-7t telefon: klasör düğmesi yok; telefondan klasör gösterme isteği reddedilir
async function dk7t(k) {
  await k.js(`(function () { kutDuzen.acik = false; bolumAc("deck", true); kutuphanePaneli(function () {}); return true; })()`);
  await uyu(400);
  const r = await k.js(`(async function () { var dg = document.querySelectorAll("#katman .kut-klasor").length; if (typeof panelKapat === "function") panelKapat();
    var cevap = null; var dinle = function (m) { cevap = m; }; baglanti.on("klasorListe", dinle);
    baglanti.gonder({ tip: "klasorSec", yol: "C:/Windows" }); for (var i = 0; i < 20 && !cevap; i++) await new Promise(function (c) { setTimeout(c, 100); });
    return { dg: dg, ok: cevap && cevap.ok, klasor: cevap && cevap.klasor }; })()`);
  if (r.dg) return "telefonda klasör düğmesi var";
  if (!(r.ok === false && !r.klasor)) return "telefondan klasör gösterme reddedilmedi: " + JSON.stringify(r);
  return true;
}

const senaryolar = [
  { ad: "DK-1 Düğme listesi: program etiketi, grup başlığı, bağlı değilken sönük, durum satırı yok", cihaz: "bilgisayar", birKez: true, calis: dk12 },
  { ad: "DK-4 Taslağın yanındaki araçlar: sayfa geçişi, boş düğme ve çerçeve ekler", cihaz: "bilgisayar", calis: dk4 },
  { ad: "DK-4e Eski kayıtlı geçiş ve boş düğme panelde çalışır", cihaz: "bilgisayar", birKez: true, calis: dk4Eski },
  { ad: "DK-1t Telefon Düğme ekle: araçlar üstte, etiketler", cihaz: "telefon", birKez: true, calis: dk1t },
  { ad: "DK-5 Kalemle kendi kategorin: yeni, ad, taşı, gizle, sırala, sil, varsayılana dön, geri al, sunucu kabul", cihaz: "bilgisayar", birKez: true, calis: dk5 },
  { ad: "DK-5t Telefon (Sahip) Düğme ekle: kalem, düzenleme hâli; tanım yazamayan cihazda kalem yok", cihaz: "telefon", birKez: true, calis: dk5t },
  { ad: "DK-6 Program ışığı: açık/önde çerçevede tema renginde, kullanıcının rengi aynı, yerinde güncellenir", cihaz: "bilgisayar", birKez: true, calis: dk6 },
  { ad: "DK-7 Klasörden düğme: liste, komut dosyası soluk, seç + Kaydet düğme olur, yeni öğe bildirimi", cihaz: "bilgisayar", birKez: true, calis: dk7 },
  { ad: "DK-7t Telefon: klasör düğmesi yok, klasör gösterme reddedilir", cihaz: "telefon", birKez: true, calis: dk7t },
  { ad: "DK-8 Başlat paneli sayfası: listede program varken boş demez, uzun aradan sonra da gelir", cihaz: "bilgisayar", birKez: true, calis: dk8 },
  { ad: "DK-9 Düğme listesi: yerleşmemiş öbeği yok, her düğmede yerleşti noktası", cihaz: "bilgisayar", birKez: true, calis: dk9 },
  { ad: "DK-10 Sayfa türü yardım işareti: Rehber ile aynı metin", cihaz: "bilgisayar", birKez: true, calis: dk10 }
];
// DK-8 (13.12 not 31): Paneller'de Başlat paneli sayfası. Liste henüz gelmemişken "liste boş" DEMEZ; sunucu son okumadan uzun süre sonra
// (liste değişmemiş) istenince de listeyi isteyene yollar.
// Arkasını temizler (DT Parça C1): eklediği panel sayfasını siler, taslakta önceki sayfayı geri seçer; yoksa sonraki
// Paneller senaryoları (DK-9, DK-10, Z6-18; öbür genişliklerde Z-1, DK-4) taslağı Başlat panelinde bulup "Paneller açılmadı" diyordu.
async function dk8(k) {
  try { return await dk8Govde(k); }
  finally { await k.js(`(function () { var o = window.__dk8Once; if (!o) return true; delete window.__dk8Once;
    if (o.eklenen) V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== o.eklenen; }); dz.sayfaId = o.sayfa; dzCiz(); return true; })()`); }
}
async function dk8Govde(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  await k.js(`(function () { if (!window.__dk8Once) window.__dk8Once = { sayfa: dz.sayfaId, eklenen: V.sayfalar.some(function (x) { return x.tur === "baslat"; }) ? null : "tkBaslatPaneli" }; return true; })()`);
  const bak = `({ oge: document.querySelectorAll("#dzSahne .p-panel-oge").length, bos: document.getElementById("dzSahne").textContent.indexOf(T("a.baslatPaneli.bos")) >= 0 })`;
  const ac = `(function () { var s = V.sayfalar.filter(function (x) { return x.tur === "baslat"; })[0];
    if (!s) { s = { id: "tkBaslatPaneli", ad: "Başlat", tur: "baslat", simge: "oynat", dugmeler: [] }; V.sayfalar.push(s); }
    delete WIDGET_VERI.pencereler; dz.sayfaId = s.id; dzCiz(); return ${bak}; })()`;
  const bekle = async () => { let r; for (let i = 0; i < 20; i++) { r = await k.js(bak); if (r.oge) break; await uyu(200); } return r; };
  const ilk = await k.js(ac);
  if (ilk.bos) return "Liste daha gelmeden sayfa boş diyor: " + JSON.stringify(ilk);
  let r = await bekle();
  if (!r.oge || r.bos) return "Başlat listesindeki program sayfada görünmedi: " + JSON.stringify(r);
  await uyu(22000); // sunucunun istek süresi (20 sn) dolsun: kaynak bayat, liste aynı
  await k.js(ac);
  r = await bekle();
  if (!r.oge || r.bos) return "Bir süre sonra açınca program görünmüyor (sunucu değişmeyen listeyi yollamadı): " + JSON.stringify(r);
  return true;
}

// DK-9 (13.12 not 44): listede "Yerleştirilmemiş" öbeği yok; her düğmede tek nokta (yeşil = yerleşmiş, kırmızı = değil, ipuçlu);
// sayfanın yerleşmemiş düğmesi kendi grubunda durur, yerleştirilince kopyalanmaz ve noktası listede yeşile döner; nokta her temada seçilir.
// Arkasını temizler (DT kalan bulgular 15.12): eklediği "tkNokta" sayfasını ve düzenlerdeki girdisini siler, önceki sayfayı geri seçer; yoksa
// sayfa turda kalıyor, IZ-6'da yatay düzene boş girdi olarak girip "kaydedilmemiş değişiklik" gösteriyordu.
async function dk9(k) {
  try { return await dk9Govde(k); }
  finally { await k.js(`(function () { var o = window.__dk9Once; if (!o) return true; delete window.__dk9Once; if (!o.eklendi) return true;
    V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== "tkNokta"; });
    ["duzenler", "taslaklar"].forEach(function (t) { Object.keys(V[t] || {}).forEach(function (kk) { var d = V[t][kk]; if (d && d.sayfalar) delete d.sayfalar.tkNokta; }); });
    dz.sayfaId = o.sayfa; dzCiz(); return true; })()`); }
}
async function dk9Govde(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  const r = await k.js(`(function () {
    window.__dk9Once = { sayfa: dz.sayfaId, eklendi: !V.sayfalar.some(function (x) { return x.id === "tkNokta"; }) };
    if (!V.sayfalar.some(function (x) { return x.id === "tkNokta"; })) V.sayfalar.push({ id: "tkNokta", ad: "tkNokta", dugmeler: [] });
    dz.sayfaId = "tkNokta"; dz.arama = "";
    dzSayfa().dugmeler = [{ id: "tkYok", yazi: "Tk yerleşmemiş", simge: "sayfa", renk: "#336699", w: 1, h: 1, taslakta: true, gorev: { tur: "sayfa", hedef: "tkYokHedef" } }];
    dzCiz();
    dzKaldir(dzSayfa().dugmeler[0]); // "Bu cihazdan kaldır": yerleşmemiş düğme böyle oluşur
    var pl = document.getElementById("dzPalet"), o = [].slice.call(pl.querySelectorAll(".kut-grup .palet-oge"));
    var yok = o.filter(function (e) { return e.textContent.indexOf("Tk yerleşmemiş") >= 0; });
    return { oge: o.length, noktasiz: o.filter(function (e) { return e.querySelectorAll(".palet-nokta").length !== 1; }).length,
      obek: !!pl.querySelector(".disarida-grup"), yok: yok.length, kirmizi: yok.length ? !!yok[0].querySelector(".palet-nokta.kotu[title]") : false };
  })()`);
  if (r.obek || !r.oge || r.noktasiz || r.yok !== 1 || !r.kirmizi) return "Liste yanlış: " + JSON.stringify(r);
  const s = await k.js(`(async function () {
    var bul = function () { return [].slice.call(document.querySelectorAll("#dzPalet .palet-oge")).filter(function (e) { return e.textContent.indexOf("Tk yerleşmemiş") >= 0; }); };
    var e = bul()[0]; e.closest("details").open = true; e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await new Promise(function (c) { setTimeout(c, 400); });
    return { dugme: dzSayfa().dugmeler.length, yerlesti: !!dz.yerler.tkYok, liste: bul().length, yesil: bul().filter(function (x) { return x.querySelector(".palet-nokta.iyi"); }).length };
  })()`);
  // Yerleşince sayfanın düğmesi listeden (sayfaya özel olduğu için) çıkar; kopya oluşmaz
  if (s.dugme !== 1 || !s.yerlesti || s.liste !== s.yesil) return "Yerleştirme yanlış: " + JSON.stringify(s);
  const kotu = [], eski = await k.js(`localStorage.getItem("yongastream_tema")`);
  for (const t of k.TEMALAR || ["koyu"]) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", ${JSON.stringify(t)}); } catch (e) {} zeminUygula(); Parca.durumRengi(); return true; })()`);
    await uyu(150);
    const o = await k.js(`(function () {
      var n = [].slice.call(document.querySelectorAll("#dzPalet .palet-nokta")).filter(__tk.gor)[0];
      return ["iyi", "kotu"].map(function (d) { n.className = "palet-nokta " + d; return Math.round(Parca.karsitlik(getComputedStyle(n).backgroundColor, getComputedStyle(n.parentElement).backgroundColor) * 10) / 10; });
    })()`);
    if (!(o[0] >= 3 && o[1] >= 3)) kotu.push(t + ": " + o.join(" / "));
  }
  await k.js(`(function () { try { ${eski == null ? `localStorage.removeItem("yongastream_tema")` : `localStorage.setItem("yongastream_tema", ${JSON.stringify(eski)})`}; } catch (e) {} zeminUygula(); Parca.durumRengi(); dzSayfa().dugmeler = []; delete dz.yerler.tkYok; dz.secili = null; kaydet(); dzCiz(); return true; })()`);
  { const g = await taslakGeriAl(k); if (g !== true) return g; }
  return kotu.length ? "Nokta seçilmiyor (karşıtlık < 3): " + kotu.join("; ") : true;
}

// DK-10 (13.12 not 45): her sayfa türünde taslak telefonda tek yardım işareti; basınca Rehber'deki aynı metin pencerede görünür, kapanır.
// Arkasını temizler (DT Parça C1): açtığı tkYardim* sayfalarını siler, taslakta önceki sayfayı geri seçer (son açtığı Başlat paneliydi:
// sonraki Paneller senaryoları taslağı bulamıyordu).
async function dk10(k) {
  try { return await dk10Govde(k); }
  finally { await k.js(`(function () { var o = window.__dk10Once; if (!o) return true; delete window.__dk10Once;
    V.sayfalar = V.sayfalar.filter(function (x) { return o.eskiler.indexOf(x.id) >= 0 || x.id.indexOf("tkYardim") !== 0; }); dz.sayfaId = o.sayfa; dzCiz(); return true; })()`); }
}
async function dk10Govde(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  await k.js(`(function () { if (!window.__dk10Once) window.__dk10Once = { sayfa: dz.sayfaId, eskiler: V.sayfalar.map(function (x) { return x.id; }) }; return true; })()`);
  for (const tur of ["", "makro", "dokunmatik", "pencereler", "baslat"]) {
    const n = await k.js(`(function () { var tur = ${JSON.stringify(tur)}, id = "tkYardim" + tur;
      if (!V.sayfalar.some(function (x) { return x.id === id; })) V.sayfalar.push({ id: id, ad: id, tur: tur, dugmeler: [] });
      dz.sayfaId = id; dzCiz(); return [].slice.call(document.querySelectorAll("#dzSahne .dz-yardim")).filter(__tk.gor).length; })()`);
    if (n !== 1) return (tur || "yayın") + " sayfasında yardım işareti sayısı " + n;
    const s = await k.tikla(`$document.querySelector("#dzSahne .dz-yardim")`);
    if (s !== "tamam") return (tur || "yayın") + " sayfasında yardım işaretine basılamadı: " + s;
    await uyu(300);
    const r = await k.js(`(function () {
      var p = [].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor).pop(); if (!p) return null;
      var m = p.querySelector("p"), rehber = document.querySelector('[data-t-html="' + DZ_YARDIM[${JSON.stringify(tur)}] + '"]');
      return { ayni: !!rehber && m.textContent === rehber.textContent && m.textContent.length > 30 };
    })()`);
    if (!r || !r.ayni) return (tur || "yayın") + " yardım penceresi Rehber metniyle aynı değil: " + JSON.stringify(r);
    await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme")).filter(__tk.gor).pop()`);
    await uyu(300);
    if (await perdeSayisi(k)) return (tur || "yayın") + " yardım penceresi kapanmadı";
  }
  return true;
}

module.exports = { senaryolar };
