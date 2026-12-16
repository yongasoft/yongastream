// Tıklama bekçisinin Makrolar listesi senaryosu (Z6 Not 2, 3, 10, 12; tiklama-senaryolar.cjs bunu listesine ekler).
//   MZ-1 bilgisayar: kopya ortama 8 makro yazılır (3 elle, 3 "photoshop.exe", 2 "premiere.exe"; birinin kütüphane öğesi geçici
//        "Premiere Pro" kategorisinde). Düzenleyici → Makrolar: "Yeni makro" listenin üstünde; öbekler Elle yazılanlar en üstte,
//        programa göre, kapalı; kategoriden gelen ad ("Premiere Pro") ve aynı programın kategorisiz makrosu aynı öbekte; açılınca
//        satırlarda program etiketi, açık hâl hatırlanır. Satırda sil → onay → Geri al; öbek sil (onayda sayı) → Geri al;
//        Seç → Bütün makroları sil → Geri al. Makro penceresinde başlık çarpısı pencereyi kapatır.
// Sonunda makrolar ve kütüphane eski hâline döner (kütüphane değişikliği kaydedilmez).
const { uyu } = require("./pencere-ortak.cjs");

async function bekle(k, ifade, ms = 5000) {
  for (let t = 0; t < ms; t += 150) { const v = await k.js(ifade); if (v) return v; await uyu(150); }
  return await k.js(ifade);
}
const SAYI = `MAKROLAR.length`;
// Açık onayda tehlikeli "Sil" düğmesine basar
const ONAY_EVET = `$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`;
const GERI_AL = `$document.querySelector("#toast.etkin .toast-dugme")`;

async function mz1(k) {
  const kur = await k.js(`(function () {
    window.__mz = { once: MAKROLAR.slice(), kat: (V.kategoriler || []).slice(), kut: (V.kutuphane || []).slice(), acik: localStorage.getItem("yongastream_makro_obekleri") };
    localStorage.removeItem("yongastream_makro_obekleri"); MAKRO_LISTE.acik = {}; MAKRO_LISTE.secim = false; MAKRO_LISTE.secili = {};
    var m = function (id, ad, exe) { return { id: id, ad: ad, adimlar: [{ tur: "tus", kodlar: ["F13"], etiket: "F13" }], sadeceProgram: exe || "" }; };
    var l = [m("mzE1", "Elle 1"), m("mzE2", "Elle 2"), m("mzE3", "Elle 3"), m("mzP1", "Fırça", "photoshop.exe"), m("mzP2", "Silgi", "photoshop.exe"),
      m("mzP3", "Katman", "photoshop.exe"), m("mzR1", "Kes", "premiere.exe"), m("mzR2", "Böl", "premiere.exe")];
    window.__mzOk = false;
    makrolariGonder(l, function (h) { if (h) return; MAKROLAR = l; window.__mzOk = true; });
    V.kategoriler = (V.kategoriler || []).concat([{ id: "mzKat", ad: "Premiere Pro" }]);
    V.kutuphane = (V.kutuphane || []).concat([{ id: "mzKut", yazi: "Kes", kategori: "mzKat", gorev: { tur: "makro", hedef: "mzR1" } }]);
    bolumAc("duzen", true); dzBolumAc("makrolar"); return true; })()`);
  if (kur !== true) return "kurulum yapılamadı";
  if (!(await bekle(k, `window.__mzOk`))) return "deneme makroları kaydedilemedi";
  await k.js(`(function () { makroListesiCiz(); return true; })()`); await uyu(300);
  try {
    // 1) Yerleşim: "Yeni makro" en üstte; öbekler sırası ve kapalı
    const d = await k.js(`(function () { var k = document.getElementById("dzMakrolar"), ilk = k.firstElementChild;
      var ob = [].slice.call(k.querySelectorAll(".makro-obek")).map(function (o) { return { ad: o.querySelector(".p-satir-ad").textContent, acik: o.classList.contains("acik") }; });
      var ses = T("a.makro.yeniSesEfekti"); // KD S6b: ses efekti kendi sayfasında
      return { yeniUstte: !!(ilk && ilk.querySelector(".dugme.ana")), ob: ob, ses: [].some.call(k.querySelectorAll(".dugme"), function (b) { return b.getAttribute("data-ipucu") === ses || b.textContent.indexOf(ses) >= 0; }) }; })()`);
    if (!d.yeniUstte) return "\"Yeni makro\" listenin üstünde değil";
    if (d.ses) return "Makrolar sayfasında \"Yeni ses efekti\" duruyor (Ses efektleri sayfasında olmalı)";
    if (d.ob.length !== 3) return "3 öbek bekleniyordu, " + d.ob.length + " var: " + JSON.stringify(d.ob);
    if (!/Elle|Made/.test(d.ob[0].ad)) return "elle yazılanlar en üstte değil: " + d.ob[0].ad;
    if (!d.ob.some((o) => /Premiere Pro/.test(o.ad))) return "kategori adı (Premiere Pro) öbekte yok: " + JSON.stringify(d.ob);
    if (d.ob.some((o) => o.acik)) return "öbekler kapalı gelmedi";
    // 2) Premiere öbeği açılır: iki makrosu da içinde (biri kategoriden, biri aynı programdan), satırda program etiketi; açık hâl hatırlanır
    const pr = `[].slice.call(document.querySelectorAll("#dzMakrolar .makro-obek")).filter(function (o) { return /Premiere Pro/.test(o.querySelector(".p-satir-ad").textContent); })[0]`;
    if (await k.tikla(`$${pr}.querySelector(".p-acilir-bas .p-satir-ad")`) !== "tamam") return "Premiere öbeğine basılamadı";
    await uyu(250);
    const ac = await k.js(`(function () { var o = ${pr}; return { satir: o.querySelectorAll(".p-acilir-ic .makro-sil").length, etiket: o.querySelectorAll(".p-acilir-ic .rozet.program").length,
      hatir: JSON.parse(localStorage.getItem("yongastream_makro_obekleri") || "{}") }; })()`);
    if (ac.satir !== 2) return "Premiere öbeğinde 2 makro bekleniyordu: " + ac.satir;
    if (ac.etiket !== 2) return "satırlarda program etiketi yok";
    if (!ac.hatir["k:mzKat"]) return "açık öbek hatırlanmadı";
    // 2b) Z7 H: dar kartta satır tek sırada (düğmeler alt satıra inmez, taşmaz; ad görünür)
    await k.js(`(function () { document.getElementById("dzMakrolar").style.width = "250px"; return true; })()`); await uyu(300);
    const dar = await k.js(`(function () { var o = ${pr}; return [].map.call(o.querySelectorAll(".p-acilir-ic .p-satir"), function (s) {
      var r = s.getBoundingClientRect(), b = [].map.call(s.querySelectorAll(".dugme"), function (d) { return d.getBoundingClientRect(); }), ad = s.querySelector(".p-satir-ad").getBoundingClientRect();
      return { sira: b.every(function (x) { return Math.abs(x.top - b[0].top) < 2; }), ayniHiza: b[0].top < ad.bottom && b[0].bottom > ad.top, tasma: b.some(function (x) { return x.right > r.right + 1; }), ad: Math.round(ad.width) }; }); })()`);
    await k.js(`(function () { document.getElementById("dzMakrolar").style.width = ""; return true; })()`); await uyu(300);
    if (dar.some((x) => !x.sira || !x.ayniHiza || x.tasma || x.ad < 60)) return "dar kartta makro satırı tek sırada değil: " + JSON.stringify(dar);
    // 3) Satırda sil → onay → Geri al
    if (await k.tikla(`$${pr}.querySelector(".p-acilir-ic .makro-sil")`) !== "tamam") return "satırdaki Sil'e basılamadı";
    await uyu(250);
    { const t = await k.tikla(ONAY_EVET); if (t !== "tamam") return "tek makro silme onayı çıkmadı (" + t + "; " + (await k.js(`[].map.call(document.querySelectorAll(".onay-perde"), function (p) { return p.textContent.slice(0, 60); }).join(" | ")`)) + ")"; }
    if (!(await bekle(k, `${SAYI} === 7`))) return "satırdan silinen makro gitmedi";
    if (await k.tikla(GERI_AL) !== "tamam") return "silince Geri al çıkmadı";
    if (!(await bekle(k, `${SAYI} === 8 && !!makroBul("mzR1")`))) return "Geri al makroyu getirmedi";
    await uyu(300);
    // 4) Öbek sil (photoshop, 3 makro; onayda sayı) → Geri al
    const ps = `[].slice.call(document.querySelectorAll("#dzMakrolar .makro-obek")).filter(function (o) { return /photoshop/i.test(o.querySelector(".p-satir-ad").textContent); })[0]`;
    if (await k.tikla(`$${ps}.querySelector(".makro-obek-sil")`) !== "tamam") return "öbek silme düğmesine basılamadı";
    await uyu(250);
    const msj = await k.js(`(function () { var p = [].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor).pop(); return p ? p.textContent : ""; })()`);
    if (!/3/.test(msj)) return "öbek silme onayında makro sayısı yok: " + msj.slice(0, 80);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "öbek silme onaylanamadı";
    if (!(await bekle(k, `${SAYI} === 5`))) return "öbek silinmedi";
    if (await k.tikla(GERI_AL) !== "tamam") return "öbek silince Geri al çıkmadı";
    if (!(await bekle(k, `${SAYI} === 8`))) return "Geri al öbeği getirmedi";
    await uyu(300);
    // 5) Seç → Bütün makroları sil → Geri al
    if (await k.tikla(`$document.querySelector("#dzMakrolar .makro-sec")`) !== "tamam") return "Seç'e basılamadı";
    await uyu(200);
    if (await k.tikla(`$document.querySelector("#dzMakrolar .makro-hepsini-sil")`) !== "tamam") return "\"Bütün makroları sil\" yok";
    await uyu(250);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "hepsini silme onaylanamadı";
    if (!(await bekle(k, `${SAYI} === 0`))) return "bütün makrolar silinmedi";
    if (await k.tikla(GERI_AL) !== "tamam") return "hepsini silince Geri al çıkmadı";
    if (!(await bekle(k, `${SAYI} === 8`))) return "Geri al bütün makroları getirmedi";
    await uyu(300);
    // 6) Makro penceresinde çarpı
    await k.js(`(function () { makroDuzenle(makroBul("mzE1"), false); return true; })()`); await uyu(300);
    if (await k.tikla(`$document.querySelector(".p-makro-pencere .p-pencere-bas .p-kapat")`) !== "tamam") return "makro penceresinde çarpı yok";
    await uyu(250);
    if (await k.js(`!!document.querySelector(".p-makro-pencere")`)) { await k.katmanKapat("MZ-1", "vazgec"); return "çarpı pencereyi kapatmadı"; }
    return true;
  } finally {
    await k.katmanKapat("MZ-1 son", "vazgec");
    await k.js(`(function () { var z = window.__mz; if (!z) return true;
      V.kategoriler = z.kat; V.kutuphane = z.kut; kaydet(); MAKRO_LISTE.secim = false; MAKRO_LISTE.secili = {};
      if (z.acik == null) localStorage.removeItem("yongastream_makro_obekleri"); else localStorage.setItem("yongastream_makro_obekleri", z.acik);
      try { MAKRO_LISTE.acik = JSON.parse(z.acik) || {}; } catch (e) { MAKRO_LISTE.acik = {}; }
      makrolariGonder(z.once, function (h) { if (!h) { MAKROLAR = z.once; makroYenidenCiz(); } });
      delete window.__mz; return true; })()`);
    await uyu(400);
  }
}

// MZ-2 bilgisayar (Z7 13.12 not 8 eki, HATA): makro silinince ona bağlı düğmeler (Kütüphane → Kendi düğmelerim ve sayfadaki düğme)
//      da kalkar; onay kalkacak düğme sayısını söyler; Geri al makroları ve düğmeleri birlikte, eski yerlerine getirir.
const KUT_MZ2 = `(V.kutuphane || []).filter(function (d) { return d.gorev && d.gorev.tur === "makro" && /^mz2/.test(d.gorev.hedef); }).length`;
const SAYFA_MZ2 = `[].concat.apply([], V.sayfalar.map(function (p) { return p.dugmeler; })).filter(function (d) { return d.gorev && d.gorev.tur === "makro" && /^mz2/.test(d.gorev.hedef); }).length`;
async function mz2(k) {
  const kur = await k.js(`(function () {
    window.__mz2 = { once: MAKROLAR.slice(), kut: JSON.parse(JSON.stringify(V.kutuphane || [])), say: JSON.parse(JSON.stringify(V.sayfalar)) };
    var m = function (id, ad) { return { id: id, ad: ad, adimlar: [{ tur: "tus", kodlar: ["F13"], etiket: "F13" }], sadeceProgram: "ornek.exe" }; };
    var l = MAKROLAR.concat([m("mz2a", "Kopyala"), m("mz2b", "Yapıştır"), m("mz2c", "Kalan")]);
    window.__mz2Ok = false;
    makrolariGonder(l, function (h) { if (h) return; MAKROLAR = l; window.__mz2Ok = true; });
    var b = function (id, h) { return { id: id, yazi: id, simge: "klavye", w: 1, h: 1, gorev: { tur: "makro", hedef: h } }; };
    V.kutuphane = (V.kutuphane || []).concat([b("mz2k1", "mz2a"), b("mz2k2", "mz2b"), b("mz2k3", "mz2c")]);
    V.sayfalar[0].dugmeler.push(b("mz2s1", "mz2a"));
    kaydet(); bolumAc("duzen", true); dzBolumAc("makrolar"); return true; })()`);
  if (kur !== true) return "kurulum yapılamadı";
  if (!(await bekle(k, `window.__mz2Ok`))) return "deneme makroları kaydedilemedi";
  try {
    await k.js(`(function () { makroSil(["mz2a", "mz2b"]); return true; })()`); await uyu(250);
    const msj = await k.js(`(function () { var p = [].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor).pop(); return p ? p.textContent : ""; })()`);
    if (!/3/.test(msj)) return "onayda kalkacak düğme sayısı (3) yok: " + msj.slice(0, 120);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "silme onaylanamadı";
    if (!(await bekle(k, `!makroBul("mz2a") && !makroBul("mz2b")`))) return "makrolar silinmedi";
    if (!(await bekle(k, `${KUT_MZ2} === 1 && ${SAYFA_MZ2} === 0`))) return "silinen makronun düğmeleri kaldı (kütüphane " + (await k.js(KUT_MZ2)) + "/1, sayfa " + (await k.js(SAYFA_MZ2)) + "/0)";
    if (await k.tikla(GERI_AL) !== "tamam") return "silince Geri al çıkmadı";
    if (!(await bekle(k, `!!makroBul("mz2a") && !!makroBul("mz2b") && ${KUT_MZ2} === 3 && ${SAYFA_MZ2} === 1`))) return "Geri al makroları ve düğmelerini birlikte getirmedi";
    const sira = await k.js(`(V.kutuphane || []).map(function (d) { return d.id; }).filter(function (id) { return /^mz2/.test(id); }).join(",")`);
    if (sira !== "mz2k1,mz2k2,mz2k3") return "düğmeler eski sırasına dönmedi: " + sira;
    return true;
  } finally {
    await k.katmanKapat("MZ-2 son", "vazgec");
    await k.js(`(function () { var z = window.__mz2; if (!z) return true;
      V.kutuphane = z.kut; V.sayfalar = z.say; kaydet();
      makrolariGonder(z.once, function (h) { if (!h) { MAKROLAR = z.once; makroYenidenCiz(); } });
      delete window.__mz2; return true; })()`);
    await uyu(400);
  }
}

// MZ-3 bilgisayar (Z7 13.12 not 8): Kütüphane → Kendi düğmelerim programa göre öbekli (makronun programı); "Sahipsizleri sil" makrosu
//      olmayan kütüphane ve sayfa düğmelerini siler, Geri al getirir; öbeği sil, satırda sil, Seç → Bütün düğmeleri sil + Geri al;
//      Düzenleyici → Paneller'de kalem hâlinde kendi düğmesi satırda ve kategoride silinir.
const KUT_MZ3 = `(V.kutuphane || []).filter(function (d) { return /^mz3/.test(d.id); }).map(function (d) { return d.id; }).join(",")`;
const SAYFA_MZ3 = `[].concat.apply([], V.sayfalar.map(function (p) { return p.dugmeler; })).filter(function (d) { return /^mz3/.test(d.id); }).length`;
// Geri al düğmesi bildirimde belirene kadar bekler; çıkmazsa bildirimde ne yazdığını döndürür
async function geriAlBas(k) {
  if (!(await bekle(k, `__tk.gor(document.querySelector("#toast.etkin .toast-dugme"))`, 3000))) return "yok (bildirim: " + (await k.js(`(document.getElementById("toast") || {}).textContent || ""`)) + ")";
  const t = await k.tikla(GERI_AL);
  return t === "tamam" ? t : "basılamadı: " + t;
}
const ONAY_YAZI = `(function () { var p = [].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor).pop(); return p ? p.textContent : ""; })()`;
async function mz3(k) {
  const kur = await k.js(`(function () {
    window.__mz3 = { once: MAKROLAR.slice(), kut: JSON.parse(JSON.stringify(V.kutuphane || [])), say: JSON.parse(JSON.stringify(V.sayfalar)), acik: localStorage.getItem("yongastream_kutuphane_obekleri") };
    kutListe().acik = {}; kutListe().secim = false; kutListe().secili = {};
    var m = function (id, ad) { return { id: id, ad: ad, adimlar: [{ tur: "tus", kodlar: ["F13"], etiket: "F13" }], sadeceProgram: "ornek.exe" }; };
    var l = MAKROLAR.concat([m("mz3a", "Kopyala"), m("mz3b", "Yapıştır")]);
    window.__mz3Ok = false;
    makrolariGonder(l, function (h) { if (h) return; MAKROLAR = l; window.__mz3Ok = true; });
    var b = function (id, h) { return { id: id, yazi: id, simge: "klavye", w: 1, h: 1, gorev: { tur: "makro", hedef: h } }; };
    V.kutuphane = [b("mz3k1", "mz3a"), b("mz3k2", "mz3b"), b("mz3k3", "mz3yok"), { id: "mz3k4", yazi: "mz3k4", simge: "sayfa", w: 1, h: 1, gorev: { tur: "sayfa", hedef: V.sayfalar[0].id } }];
    V.sayfalar[0].dugmeler.push(b("mz3s1", "mz3yok"));
    kaydet(); bolumAc("duzen", true); dzBolumAc("kutuphane"); return true; })()`);
  if (kur !== true) return "kurulum yapılamadı";
  if (!(await bekle(k, `window.__mz3Ok`))) return "deneme makroları kaydedilemedi";
  await k.js(`(function () { kutuphaneAyarCiz(); return true; })()`); await uyu(300);
  const OB = `[].slice.call(document.querySelectorAll("#ayarKutuphane .kut-dugme-obek")).filter(function (o) { return /Ornek/.test(o.querySelector(".p-satir-ad").textContent); })[0]`;
  try {
    // 1) Öbekler: "Diğer" + programın öbeği (2 düğme); sahipsiz düğmesi sayıyla
    const d = await k.js(`(function () { return { ob: [].map.call(document.querySelectorAll("#ayarKutuphane .kut-dugme-obek .p-acilir-bas .p-satir-ad"), function (x) { return x.textContent; }),
      sah: (document.querySelector("#ayarKutuphane .kut-sahipsiz-sil") || {}).textContent || "" }; })()`);
    if (!d.ob.some((x) => /Ornek/.test(x))) return "programa göre öbek yok: " + JSON.stringify(d.ob);
    if (!/2/.test(d.sah)) return "\"Sahipsizleri sil (2)\" yok: " + d.sah;
    // 2) Sahipsizleri sil → kütüphane ve sayfadaki sahipsiz gider → Geri al
    if (await k.tikla(`$document.querySelector("#ayarKutuphane .kut-sahipsiz-sil")`) !== "tamam") return "Sahipsizleri sil'e basılamadı";
    await uyu(250);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "sahipsiz silme onayı çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k1,mz3k2,mz3k4" && ${SAYFA_MZ3} === 0`))) return "sahipsizler silinmedi: " + (await k.js(KUT_MZ3)) + " / sayfa " + (await k.js(SAYFA_MZ3));
    if (await k.js(`!!document.querySelector("#ayarKutuphane .kut-sahipsiz-sil")`)) return "sahipsiz kalmadığı hâlde düğme duruyor";
    { const g = await geriAlBas(k); if (g !== "tamam") return "sahipsiz silince Geri al çıkmadı: " + g; }
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k1,mz3k2,mz3k3,mz3k4" && ${SAYFA_MZ3} === 1`))) return "Geri al sahipsizleri getirmedi";
    await uyu(300);
    // 3) Öbeği sil (onayda 2) → Geri al
    if (await k.tikla(`$${OB}.querySelector(".kut-dugme-obek-sil")`) !== "tamam") return "öbek silme düğmesine basılamadı";
    await uyu(250);
    if (!/2/.test(await k.js(ONAY_YAZI))) return "öbek silme onayında sayı yok";
    if (await k.tikla(ONAY_EVET) !== "tamam") return "öbek silme onaylanamadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k3,mz3k4"`))) return "öbek silinmedi: " + (await k.js(KUT_MZ3));
    if ((await geriAlBas(k)) !== "tamam") return "öbek silince Geri al çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k1,mz3k2,mz3k3,mz3k4"`))) return "Geri al öbeği yerine getirmedi: " + (await k.js(KUT_MZ3));
    await uyu(300);
    // 4) Öbeği aç, satırda sil → Geri al
    if (await k.tikla(`$${OB}.querySelector(".p-acilir-bas .p-satir-ad")`) !== "tamam") return "öbek açılamadı";
    await uyu(250);
    if (await k.tikla(`$${OB}.querySelector(".p-acilir-ic .kut-dugme-sil")`) !== "tamam") return "satırdaki Sil'e basılamadı";
    await uyu(250);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "satır silme onayı çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k2,mz3k3,mz3k4"`))) return "satırdaki düğme silinmedi: " + (await k.js(KUT_MZ3));
    if ((await geriAlBas(k)) !== "tamam") return "satır silince Geri al çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k1,mz3k2,mz3k3,mz3k4"`))) return "Geri al satırı getirmedi";
    await uyu(300);
    // 5) Seç → Bütün düğmeleri sil → Geri al
    if (await k.tikla(`$document.querySelector("#ayarKutuphane .kut-dugme-sec")`) !== "tamam") return "Seç'e basılamadı";
    await uyu(200);
    if (await k.tikla(`$document.querySelector("#ayarKutuphane .kut-dugme-hepsini-sil")`) !== "tamam") return "\"Bütün düğmeleri sil\" yok";
    await uyu(250);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "hepsini silme onaylanamadı";
    if (!(await bekle(k, `(V.kutuphane || []).length === 0`))) return "bütün düğmeler silinmedi";
    if ((await geriAlBas(k)) !== "tamam") return "hepsini silince Geri al çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k1,mz3k2,mz3k3,mz3k4"`))) return "Geri al bütün düğmeleri getirmedi";
    await k.js(`(function () { kutListe().secim = false; kutListe().secili = {}; kutuphaneAyarCiz(); return true; })()`); await uyu(300);
    // 6) Düzenleyici → Paneller, kalem hâli: "Kendi düğmelerim" kategorisinde satırda sil + kategoriyi sil var; satırda sil → Geri al
    await k.js(`(function () { dzBolumAc("paneller"); kutDuzen.acikGruplar = { kendi: 1 }; kutDuzenAc(true); return true; })()`); await uyu(500);
    const KG = `[].slice.call(document.querySelectorAll("#bolum-duzen .kut-duzen-grup")).filter(function (o) { return o.querySelector(".p-acilir-ic .kut-dugme-sil"); })[0]`;
    if (!(await bekle(k, `!!(${KG})`))) return "kalem hâlinde satırda sil yok";
    if (!(await k.js(`!!(${KG}).querySelector(".kut-obek-sil")`))) return "kalem hâlinde kategoriyi sil yok";
    if (await k.tikla(`$(${KG}).querySelector(".p-acilir-ic .kut-dugme-sil")`) !== "tamam") return "kalem hâlinde Sil'e basılamadı";
    await uyu(250);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "kalem hâlinde silme onayı çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3}.split(",").length === 3`))) return "kalem hâlinde düğme silinmedi: " + (await k.js(KUT_MZ3));
    if ((await geriAlBas(k)) !== "tamam") return "kalem hâlinde Geri al çıkmadı";
    if (!(await bekle(k, `${KUT_MZ3} === "mz3k1,mz3k2,mz3k3,mz3k4"`))) return "kalem hâlinde Geri al getirmedi";
    return true;
  } finally {
    await k.katmanKapat("MZ-3 son", "vazgec");
    await k.js(`(function () { var z = window.__mz3; if (!z) return true;
      if (typeof kutDuzenAc === "function") kutDuzenAc(false);
      V.kutuphane = z.kut; V.sayfalar = z.say; kaydet(); kutListe().secim = false; kutListe().secili = {};
      if (z.acik == null) localStorage.removeItem("yongastream_kutuphane_obekleri"); else localStorage.setItem("yongastream_kutuphane_obekleri", z.acik);
      try { kutListe().acik = JSON.parse(z.acik) || {}; } catch (e) { kutListe().acik = {}; }
      makrolariGonder(z.once, function (h) { if (!h) { MAKROLAR = z.once; makroYenidenCiz(); } });
      delete window.__mz3; return true; })()`);
    await uyu(400);
  }
}

// SES-1 bilgisayar (KD S6b, 14.12): ses efektleri İşlevler → Ses efektleri sayfasında. Kopya ortama 2 makro + 2 ses efekti (biri
//      Kütüphane'de düğmeli) yazılır. İşlevler'in listesi Makrolar, Ses efektleri, Otomasyonlar; Ses efektleri sayfasında 2 satır ve
//      yazılı "Yeni ses efekti"; Makrolar sayfasında ses satırı ve "Yeni ses efekti" yok; Kütüphane'nin Ses efektleri grubu aynı.
//      Satırda sil (onayda bağlı düğme) → makro ve kütüphane düğmesi gider → Geri al ikisini getirir; Seç → Bütün ses efektlerini sil
//      sadece sesleri siler → Geri al. Sonunda makrolar, kütüphane ve seçim eski hâline döner.
const SES_SAY = `MAKROLAR.filter(makroSesEfektiMi).length`;
async function se1(k) {
  const kur = await k.js(`(function () {
    window.__se = { once: MAKROLAR.slice(), kut: JSON.parse(JSON.stringify(V.kutuphane || [])) };
    SES_LISTE.secim = false; SES_LISTE.secili = {}; MAKRO_LISTE.secim = false; MAKRO_LISTE.secili = {};
    var m = function (id, ad) { return { id: id, ad: ad, adimlar: [{ tur: "tus", kodlar: ["F13"], etiket: "F13" }] }; };
    var s = function (id, ad) { return { id: id, ad: ad, adimlar: [{ tur: "sesCal", yol: "C:/se1/" + id + ".wav", ses: 100 }] }; };
    var l = [m("seM1", "Kopyala SE"), m("seM2", "Yapıştır SE"), s("seS1", "Alkış SE"), s("seS2", "Davul SE")];
    window.__seOk = false;
    makrolariGonder(l, function (h) { if (h) return; MAKROLAR = l; window.__seOk = true; });
    V.kutuphane = (V.kutuphane || []).concat([{ id: "seK1", yazi: "Alkış SE", simge: "ses", w: 1, h: 1, gorev: { tur: "makro", hedef: "seS1" } }]);
    kaydet(); bolumAc("duzen", true); dzBolumAc("sesler"); return true; })()`);
  if (kur !== true) return "kurulum yapılamadı";
  if (!(await bekle(k, `window.__seOk`))) return "deneme makroları kaydedilemedi";
  await k.js(`(function () { makroListesiCiz(); return true; })()`); await uyu(300);
  const KUT = `(V.kutuphane || []).filter(function (d) { return d.id === "seK1"; }).length`;
  try {
    // 1) Menü: İşlevler → Makrolar, Programlar (KD S6a-1, 14.12), Ses efektleri, Otomasyonlar; konum Ses efektleri'nde
    const menu = await k.js(`(function () { var m = MENU_BASLIKLARI.filter(function (x) { return x.id === "islevler"; })[0], kn = menuKonum();
      return { alt: m.alt().map(function (a) { return a.dz; }).join(","), yer: kn ? kn.baslik.id + "/" + (kn.alt ? kn.alt.dz : "") : "" }; })()`);
    if (menu.alt !== "makrolar,programlar,sesler,otomasyonlar") return "İşlevler listesi: " + menu.alt;
    if (menu.yer !== "islevler/sesler") return "menü konumu Ses efektleri değil: " + menu.yer;
    // 2) Ses efektleri sayfası: 2 satır, yazılı "Yeni ses efekti" görünür, makro satırı yok
    const ses = await k.js(`(function () { var k = document.getElementById("dzSesler"), ad = T("a.makro.yeniSesEfekti");
      var y = [].filter.call(k.querySelectorAll(".dugme"), function (b) { return b.textContent.indexOf(ad) >= 0 && __tk.gor(b); });
      return { satir: k.querySelectorAll(".makro-sil").length, yeni: y.length, makro: /Kopyala SE/.test(k.textContent), sayfa: __tk.gor(k) }; })()`);
    if (!ses.sayfa) return "Ses efektleri sayfası görünmüyor";
    if (ses.satir !== 2) return "Ses efektleri sayfasında 2 satır bekleniyordu: " + ses.satir;
    if (ses.yeni !== 1) return "yazılı \"Yeni ses efekti\" düğmesi yok";
    if (ses.makro) return "Ses efektleri sayfasında makro var";
    // 3) Makrolar sayfası: ses satırı ve "Yeni ses efekti" yok, makrolar var
    await k.js(`(function () { dzBolumAc("makrolar"); return true; })()`); await uyu(300);
    const mak = await k.js(`(function () { var k = document.getElementById("dzMakrolar"), ad = T("a.makro.yeniSesEfekti");
      return { ses: /Alkış SE|Davul SE/.test(k.textContent), yeni: [].some.call(k.querySelectorAll(".dugme"), function (b) { return b.getAttribute("data-ipucu") === ad || b.textContent.indexOf(ad) >= 0; }),
        makro: /Kopyala SE/.test(k.textContent) }; })()`);
    if (mak.ses) return "Makrolar sayfasında ses efekti satırı var";
    if (mak.yeni) return "Makrolar sayfasında \"Yeni ses efekti\" duruyor";
    if (!mak.makro) return "Makrolar sayfasında makrolar görünmüyor";
    // 4) Kütüphane'nin "Ses efektleri" grubu aynı iki ses
    const kg = await k.js(`(kutuphane(true).filter(function (g) { return g.id === "sesEfektleri"; })[0] || { liste: [] }).liste.filter(function (x) { return x.gorev && x.gorev.tur === "makro"; }).map(function (x) { return x.yazi; }).join(",")`); // "Sesi durdur" hazır düğmesi de bu grupta
    if (kg !== "Alkış SE,Davul SE") return "Kütüphane → Ses efektleri grubu bozuldu: " + kg;
    // 5) Satırda sil → onayda bağlı düğme → makro ve kütüphane düğmesi gider → Geri al
    await k.js(`(function () { dzBolumAc("sesler"); return true; })()`); await uyu(300);
    if (await k.tikla(`$document.querySelector("#dzSesler .makro-sil")`) !== "tamam") return "satırdaki Sil'e basılamadı";
    await uyu(250);
    if (!/1/.test(await k.js(ONAY_YAZI))) return "silme onayında bağlı düğme sayısı yok";
    if (await k.tikla(ONAY_EVET) !== "tamam") return "silme onaylanamadı";
    if (!(await bekle(k, `!makroBul("seS1") && ${KUT} === 0`))) return "ses efekti ya da kütüphane düğmesi silinmedi";
    if ((await geriAlBas(k)) !== "tamam") return "silince Geri al çıkmadı";
    if (!(await bekle(k, `!!makroBul("seS1") && ${KUT} === 1`))) return "Geri al ses efektini ve düğmesini getirmedi";
    await uyu(300);
    // 6) Seç → Bütün ses efektlerini sil: sadece sesler gider → Geri al
    if (await k.tikla(`$document.querySelector("#dzSesler .ses-sec")`) !== "tamam") return "Seç'e basılamadı";
    await uyu(200);
    if (await k.tikla(`$document.querySelector("#dzSesler .ses-hepsini-sil")`) !== "tamam") return "\"Bütün ses efektlerini sil\" yok";
    await uyu(250);
    if (await k.tikla(ONAY_EVET) !== "tamam") return "hepsini silme onaylanamadı";
    if (!(await bekle(k, `${SES_SAY} === 0 && MAKROLAR.length === 2`))) return "hepsini sil sadece sesleri silmedi: " + (await k.js(`MAKROLAR.map(function (m) { return m.id; }).join(",")`));
    if ((await geriAlBas(k)) !== "tamam") return "hepsini silince Geri al çıkmadı";
    if (!(await bekle(k, `${SES_SAY} === 2 && MAKROLAR.length === 4 && ${KUT} === 1`))) return "Geri al bütün ses efektlerini getirmedi";
    return true;
  } finally {
    await k.katmanKapat("SES-1 son", "vazgec");
    await k.js(`(function () { var z = window.__se; if (!z) return true;
      V.kutuphane = z.kut; kaydet(); SES_LISTE.secim = false; SES_LISTE.secili = {};
      makrolariGonder(z.once, function (h) { if (!h) { MAKROLAR = z.once; makroYenidenCiz(); } });
      delete window.__se; return true; })()`);
    await uyu(400);
  }
}

module.exports = { senaryolar: [
  { ad: "MZ-1 Makrolar: programa göre öbekler, Yeni makro üstte, satırda/öbekte/hepsini sil + Geri al, pencerede çarpı", cihaz: "bilgisayar", birKez: true, calis: mz1 },
  { ad: "MZ-2 Makro silinince bağlı düğmeler de kalkar (kütüphane + sayfa), Geri al ikisini birlikte getirir", cihaz: "bilgisayar", birKez: true, calis: mz2 },
  { ad: "MZ-3 Kendi düğmelerim: programa göre öbek, sahipsizleri/öbeği/satırı/hepsini sil + Geri al, Düzenleyici kalem hâlinde sil", cihaz: "bilgisayar", birKez: true, calis: mz3 },
  { ad: "SES-1 Ses efektleri ayrı sayfa (İşlevler): liste, yazılı Yeni ses efekti, Makrolar'da yok, Kütüphane aynı, sil + Geri al", cihaz: "bilgisayar", birKez: true, calis: se1 },
] };
