// Tıklama bekçisinin Z9 B senaryoları (kart Z9 "B"; tiklama-senaryolar.cjs bunları listesine ekler).
//   Z9B-1  bilgisayar, silme her yerden: bir makro Kütüphane'de (programın kategorisinde), Makrolar listesinde ve bir sayfada durur.
//          Kütüphane satırından, Kütüphane öbeğinden, Makrolar öbeğinden ve Düzenleyici kalem hâlinden silinen öğe her yerden gider (makro,
//          kütüphane öğesi, sayfadaki düğme); boş kalan program kategorisi kalkar; Geri al hepsini (kategori dahil) birlikte getirir.
//   Z9B-2  bilgisayar, programa bağlı akıllı tekerlek: programın profili varken, program önde DEĞİLken düğme listesinde "Akıllı tekerlekler"
//          altında programın öbeğinde tekerlekler adıyla (program etiketiyle) görünür, seçilince hedefi "N:<profil>"; programın Kütüphane
//          kategorisi varsa onun içinde. Panele konunca program önde değilken sönük, öne gelince etkin, geri gidince yine sönük. Yuva
//          düğmesi ("Akıllı tekerlek 1") listede ve panelde aynen.
//   Z9B-2t Sahip telefon: aynı liste ve seçim; panel düğmesinin durumu programa göre değişir.
// Profil bilgisayar bağlantısıyla kurulur (programlı profil sadece bilgisayardan; bu dosyanın node tarafında, kopya sunucuya). Öndeki
// program kopya ortamın sahte pencere listesinden (sahte-pencereler.json; kuru çalışma). Hepsi sonunda eski hâline döner.
const fs = require("node:fs");
const path = require("node:path");
const WebSocket = require("ws");
const { uyu } = require("./pencere-ortak.cjs");

async function bekle(k, ifade, ms = 5000) {
  for (let t = 0; t < ms; t += 150) { if (await k.js(`!!(${ifade})`)) return true; await uyu(150); }
  return false;
}
const ONAY_EVET = `$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`;
const GERI_AL = `$document.querySelector("#toast.etkin .toast-dugme")`;
async function geriAlBas(k) {
  if (!(await bekle(k, `__tk.gor(document.querySelector("#toast.etkin .toast-dugme"))`, 3000))) return "yok (bildirim: " + (await k.js(`(document.getElementById("toast") || {}).textContent || ""`)) + ")";
  const t = await k.tikla(GERI_AL);
  return t === "tamam" ? t : "basılamadı: " + t;
}

// ---------- Z9B-1: silme her yerden ----------
const YER = `JSON.stringify({ m: MAKROLAR.filter(function (m) { return /^z9/.test(m.id); }).map(function (m) { return m.id; }).join(),
  k: V.kutuphane.filter(function (x) { return /^z9/.test(x.id); }).map(function (x) { return x.id; }).join(),
  s: [].concat.apply([], V.sayfalar.map(function (p) { return p.dugmeler; })).filter(function (d) { return d.id === "z9s1"; }).length,
  kat: V.kategoriler.some(function (kt) { return kt.id === "z9Kat"; }) })`;
const HEPSI = JSON.stringify({ m: "z9a,z9b", k: "z9k1,z9k2", s: 1, kat: true });
async function yerBekle(k, beklenen, ms = 5000) {
  for (let t = 0; t < ms; t += 150) { const y = await k.js(YER); if (y === beklenen) return true; await uyu(150); }
  return false;
}
async function silVeGeriAl(k, ad, tikla, beklenen) {
  const t = await tikla();
  if (t !== true) return ad + ": " + t;
  await uyu(250);
  if (await k.tikla(ONAY_EVET) !== "tamam") return ad + ": onay çıkmadı";
  if (!(await yerBekle(k, beklenen))) return ad + ": silindikten sonra kalan " + (await k.js(YER)) + " (beklenen " + beklenen + ")";
  const g = await geriAlBas(k); if (g !== "tamam") return ad + ": Geri al " + g;
  if (!(await yerBekle(k, HEPSI))) return ad + ": Geri al hepsini getirmedi: " + (await k.js(YER));
  await uyu(300);
  return true;
}
async function z9b1(k) {
  const kur = await k.js(`(function () {
    window.__z9 = { once: MAKROLAR.slice(), kut: JSON.parse(JSON.stringify(V.kutuphane || [])), kat: JSON.parse(JSON.stringify(V.kategoriler || [])),
      say: JSON.parse(JSON.stringify(V.sayfalar)), duzen: JSON.stringify(V.dugmeDuzeni || null) };
    kutListe().secim = false; kutListe().secili = {}; MAKRO_LISTE.secim = false; MAKRO_LISTE.secili = {};
    var m = function (id, ad) { return { id: id, ad: ad, adimlar: [{ tur: "tus", kodlar: ["F13"], etiket: "F13" }], sadeceProgram: "z9cizim.exe" }; };
    var l = MAKROLAR.concat([m("z9a", "Z9 Fırça"), m("z9b", "Z9 Silgi")]);
    window.__z9Ok = false;
    makrolariGonder(l, function (h) { if (h) return; MAKROLAR = l; window.__z9Ok = true; });
    var b = function (id, h, kat) { return { id: id, yazi: id === "z9k1" || id === "z9s1" ? "Z9 Fırça" : "Z9 Silgi", simge: "klavye", w: 1, h: 1, kategori: kat || "", gorev: { tur: "makro", hedef: h } }; };
    V.kategoriler = (V.kategoriler || []).concat([{ id: "z9Kat", ad: "Z9 Çizim" }]);
    V.kutuphane = (V.kutuphane || []).concat([b("z9k1", "z9a", "z9Kat"), b("z9k2", "z9b", "z9Kat")]);
    V.sayfalar[0].dugmeler.push(b("z9s1", "z9a"));
    kaydet(); bolumAc("duzen", true); dzBolumAc("kutuphane"); return true; })()`);
  if (kur !== true) return "kurulum yapılamadı";
  if (!(await bekle(k, `window.__z9Ok`))) return "deneme makroları kaydedilemedi";
  try {
    if (!(await yerBekle(k, HEPSI))) return "kurulum eksik: " + (await k.js(YER));
    const OB = `[].slice.call(document.querySelectorAll("#ayarKutuphane .kut-dugme-obek")).filter(function (o) { return /Z9 Çizim/.test(o.querySelector(".p-satir-ad").textContent); })[0]`;
    const ciz = () => k.js(`(function () { kutListe().acik = { "k:z9Kat": true }; kutuphaneAyarCiz(); return true; })()`);
    // 1) Kütüphane satırından: makro, öbür kütüphane öğesi değil bu, sayfadaki düğme gider; kategori (içinde Silgi var) kalır
    await ciz(); await uyu(300);
    let r = await silVeGeriAl(k, "Kütüphane satırı", async () => {
      const t = await k.tikla(`$[].slice.call((${OB}).querySelectorAll(".p-acilir-ic .p-satir")).filter(function (s) { return /Z9 Fırça/.test(s.textContent); })[0].querySelector(".kut-dugme-sil")`);
      return t === "tamam" ? true : "satırdaki Sil'e basılamadı (" + t + ")";
    }, JSON.stringify({ m: "z9b", k: "z9k2", s: 0, kat: true }));
    if (r !== true) return r;
    // 2) Kütüphane öbeğinden: ikisi de gider, boş kalan program kategorisi kalkar
    await ciz(); await uyu(300);
    r = await silVeGeriAl(k, "Kütüphane öbeği", async () => {
      const t = await k.tikla(`$(${OB}).querySelector(".kut-dugme-obek-sil")`);
      return t === "tamam" ? true : "öbek silme düğmesine basılamadı (" + t + ")";
    }, JSON.stringify({ m: "", k: "", s: 0, kat: false }));
    if (r !== true) return r;
    // 3) Makrolar listesinin öbeğinden: aynı
    await k.js(`(function () { dzBolumAc("makrolar"); makroListesiCiz(); return true; })()`); await uyu(400);
    r = await silVeGeriAl(k, "Makrolar öbeği", async () => {
      const t = await k.tikla(`$[].slice.call(document.querySelectorAll("#dzMakrolar .makro-obek")).filter(function (o) { return /Z9 Çizim/.test(o.querySelector(".p-satir-ad").textContent); })[0].querySelector(".makro-obek-sil")`);
      return t === "tamam" ? true : "Makrolar öbeğini sil'e basılamadı (" + t + ")";
    }, JSON.stringify({ m: "", k: "", s: 0, kat: false }));
    if (r !== true) return r;
    // 4) Düzenleyici kalem hâli, Makrolar grubundaki satır (kütüphane öğesi olmayan makro düğmesi): makro ve ona bağlı kütüphane öğesi gider
    await k.js(`(function () { dzBolumAc("paneller"); kutDuzen.acikGruplar = { makrolar: 1 }; kutDuzenAc(true); return true; })()`); await uyu(500);
    const KM = `[].slice.call(document.querySelectorAll("#bolum-duzen .kut-duzen-grup")).filter(function (o) { return o.querySelector(".p-acilir-bas .p-satir-ad").textContent.indexOf(T("h.dzMakrolar.makrolar")) === 0; })[0]`;
    r = await silVeGeriAl(k, "Kalem hâli Makrolar satırı", async () => {
      if (!(await bekle(k, `${KM} && ${KM}.querySelector(".p-acilir-ic")`))) return "kalem hâlinde Makrolar grubu açık değil";
      const t = await k.tikla(`$[].slice.call((${KM}).querySelectorAll(".p-acilir-ic .kut-duzen-dugme")).filter(function (s) { return /Z9 Silgi/.test(s.textContent); })[0].querySelector(".kut-dugme-sil")`);
      return t === "tamam" ? true : "kalem hâlinde makro satırında Sil yok (" + t + ")";
    }, JSON.stringify({ m: "z9a", k: "z9k1", s: 1, kat: true }));
    if (r !== true) return r;
    return true;
  } finally {
    await k.katmanKapat("Z9B-1 son", "vazgec");
    await k.js(`(function () { var z = window.__z9; if (!z) return true;
      if (typeof kutDuzenAc === "function") kutDuzenAc(false);
      V.kutuphane = z.kut; V.kategoriler = z.kat; V.sayfalar = z.say; var d = JSON.parse(z.duzen); if (d) V.dugmeDuzeni = d; else delete V.dugmeDuzeni;
      kaydet(); kutListe().secim = false; kutListe().secili = {};
      makrolariGonder(z.once, function (h) { if (!h) { MAKROLAR = z.once; makroYenidenCiz(); } });
      delete window.__z9; return true; })()`);
    await uyu(400);
  }
}

// ---------- Z9B-2 / Z9B-2t: programa bağlı akıllı tekerlek ----------
// Kopya sunucuya bilgisayar olarak bağlanır (kopya ortamın yerel belirteci; KOPYA_PC adresinde), topuz profillerini değiştirir
function pcBaglan() {
  const u = new URL(process.env.KOPYA_PC), yerel = decodeURIComponent(u.hash.replace(/^#yerel=/, ""));
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://localhost:${u.port}/ws`, { headers: { Origin: u.origin } }), gelen = [];
    ws.on("message", (d) => { try { gelen.push(JSON.parse(String(d))); } catch { /* yok */ } });
    ws.on("open", () => { ws.send(JSON.stringify({ tip: "merhaba", yerel })); coz({ gelen, gonder: (m) => ws.send(JSON.stringify(m)), kapat: () => ws.close() }); });
    ws.on("error", () => coz(null));
  });
}
async function profilYaz(fn) {
  const c = await pcBaglan(); if (!c) return "bilgisayar bağlantısı açılmadı";
  const ara = async (f, ms = 4000) => { for (let t = 0; t < ms; t += 50) { const m = c.gelen.find(f); if (m) return m; await uyu(50); } return null; };
  try {
    const t = await ara((m) => m.tip === "topuzTanim"); if (!t) return "topuz tanımı gelmedi";
    c.gonder({ tip: "topuzKaydet", temel: t.surum, profiller: fn(JSON.parse(JSON.stringify(t.profiller))) });
    const r = await ara((m) => m.tip === "topuzKayitSonuc");
    return r && r.ok ? true : "profil kaydedilemedi: " + ((r && r.hata) || "cevap yok");
  } finally { c.kapat(); }
}
const tus = (k) => ({ tur: "tus", kodlar: [k], etiket: k });
const PROFIL = { id: "z9p", ad: "Z9 Boya", programlar: ["z9boya.exe"], topuzlar: {
  1: { ad: "Fırça boyu", arti: tus("F13"), eksi: tus("F14"), hassasiyet: 30 }, 2: { ad: "Sertlik", arti: tus("F15"), eksi: tus("F16"), hassasiyet: 30 } } };
const SAHTE = () => path.join(path.dirname(process.env.KOPYA_PROFIL), "veri", "sahte-pencereler.json");
function onde(exe, asil) {
  const o = JSON.parse(asil || '{"monitorler":[{"ad":"Ekran","ana":true}],"pencereler":[]}');
  o.pencereler = (o.pencereler || []).map((p) => ({ ...p, onde: false })).concat(exe ? [{ exe, ad: "Z9", ekran: 1, onde: true }] : []);
  fs.writeFileSync(SAHTE(), JSON.stringify(o));
}
// Düğme listesi açılır, programın öbeği ölçülür, tekerleğe basılır (seçilen öğe window.__z9Secilen)
async function listedeSec(k) {
  await k.js(`(function () { kutDuzen.acik = false; window.__z9Secilen = null; bolumAc("deck", true); kutuphanePaneli(function (x) { window.__z9Secilen = x; panelKapat(); }); return true; })()`);
  const GR = `document.querySelector('#katman .kut-grup[data-grup="topuzlar"]')`, AL = `document.querySelector('#katman .kut-alt-grup[data-obek="t:z9p"]')`;
  if (!(await bekle(k, GR))) return "listede Akıllı tekerlekler grubu yok";
  if (!(await bekle(k, AL))) return "Akıllı tekerlekler grubunda programın (Z9 Boya) öbeği yok";
  const o = await k.js(`(function () { var a = ${AL}, g = ${GR};
    return { ad: a.querySelector("summary .grup-ad").textContent, satir: [].map.call(a.querySelectorAll(".p-satir .p-satir-ad"), function (x) { return x.textContent.split(T("a.kutuphane.programOndeyken", { ad: "Z9 Boya" }))[0]; }),
      etiket: a.querySelectorAll(".rozet.program").length, yuva: [].some.call(g.querySelectorAll(":scope > .p-satir .p-satir-ad"), function (x) { return x.textContent.indexOf(T("a.topuz.topuzNo", { no: 1 })) === 0; }) }; })()`);
  if (o.ad !== "Z9 Boya" || o.satir.join() !== "Fırça boyu,Sertlik") return "programın öbeği yanlış: " + JSON.stringify(o);
  if (o.etiket !== 2) return "tekerlek satırlarında program etiketi yok: " + JSON.stringify(o);
  if (!o.yuva) return "yuva düğmesi (Akıllı tekerlek 1) listede yok";
  // Telefonda liste alttan kayarak açılır (alttanGel): hareket sürerken basılan nokta başlığın altına düşer; kullanıcı da durunca basar
  if (!(await bekle(k, `(${AL}).closest(".panel, .p-alt-sayfa").getAnimations().length === 0`))) return "liste açılış hareketi bitmedi";
  if ((await k.tikla(`$${AL}.querySelector("summary")`)) !== "tamam" || !(await bekle(k, `(${AL}).open`, 2000))) return "programın öbeği açılamadı";
  await uyu(200);
  if ((await k.tikla(`$[].slice.call((${AL}).querySelectorAll(".p-satir")).filter(function (s) { return /Fırça boyu/.test(s.textContent); })[0]`)) !== "tamam") return "Fırça boyu satırına basılamadı";
  if (!(await bekle(k, `window.__z9Secilen`))) return "seçilen öğe gelmedi";
  const h = await k.js(`JSON.stringify(window.__z9Secilen.gorev)`);
  if (h !== JSON.stringify({ tur: "topuz", hedef: "1:z9p" })) return "seçilen tekerleğin görevi yanlış: " + h;
  return true;
}
async function tekerlekKur(k) {
  const asil = fs.existsSync(SAHTE()) ? fs.readFileSync(SAHTE(), "utf8") : null;
  onde("z9baska.exe", asil);
  const p = await profilYaz((l) => l.filter((x) => x.id !== "z9p").concat([PROFIL]));
  if (p !== true) return { hata: p, asil };
  if (!(await bekle(k, `TOPUZ.programlar.some(function (p) { return p.id === "z9p"; }) && TOPUZ.profilId !== "z9p"`, 6000))) return { hata: "programa bağlı tekerlekler cihaza gelmedi: " + (await k.js(`JSON.stringify([TOPUZ.profilId, TOPUZ.programlar])`)), asil };
  return { asil };
}
async function tekerlekGeri(k, asil) {
  await k.katmanKapat("Z9B-2 son", "vazgec");
  if (asil == null) { try { fs.rmSync(SAHTE()); } catch { /* yok */ } } else fs.writeFileSync(SAHTE(), asil);
  await profilYaz((l) => l.filter((x) => x.id !== "z9p"));
  await bekle(k, `!TOPUZ.programlar.some(function (p) { return p.id === "z9p"; })`, 4000);
}
async function z9b2(k) {
  const kr = await tekerlekKur(k);
  if (kr.hata) { await tekerlekGeri(k, kr.asil); return kr.hata; }
  // Panel bilgisayarda da görünsün (DT Parça C2): "Paneli bu bilgisayarda da göster" varsayılanı kapalı ve yerel depoda koşudan koşuya kalıyor;
  // kapalıyken Panel'e giden her yol Düzenleyici'ye döner, tekerlek çizilmez. Eski değer sonunda geri konur (tiklama-dugme-listesi.cjs kalıbı).
  await k.js(`(function () { window.__z92 = { say: JSON.parse(JSON.stringify(V.sayfalar)), kat: JSON.parse(JSON.stringify(V.kategoriler || [])), pc: localStorage.getItem("yongastream_pc_panel"), bolum: aktifBolum, aktif: aktifSayfa };
    try { localStorage.setItem("yongastream_pc_panel", "1"); } catch (e) {} if (typeof pcPanelUygula === "function") pcPanelUygula(); return true; })()`);
  try {
    // 1) Program önde değilken listede programın başlığı altında, adıyla; seçilince hedef "1:z9p"
    const s = await listedeSec(k); if (s !== true) return s;
    if ((await k.js(`topuzGorevAdi({ hedef: "1:z9p" })`)) !== "Z9 Boya · Fırça boyu") return "görevin adı yanlış: " + (await k.js(`topuzGorevAdi({ hedef: "1:z9p" })`));
    // 2) Panele konur (bu sayfaya, yuva düğmesiyle birlikte): program önde değilken sönük
    await k.js(`(function () { var d = kutuphanedenDugme(window.__z9Secilen); d.id = "z9t1"; var y = kutuphanedenDugme({ yazi: "Y", simge: "topuz", w: 2, h: 3, gorev: { tur: "topuz", hedef: "1" } }); y.id = "z9t0";
      V.sayfalar.push({ id: "z9Sayfa", ad: "Z9", dugmeler: [d, y] }); aktifSayfa = "z9Sayfa"; bolumAc("deck", true); deckCiz(); return true; })()`);
    // Kendi boş sayfası (DT Parça C2): tam turda Düzenleyici senaryoları p1'e elle düzen kuruyor, düzende yeri olmayan düğme çizilmiyordu
    if (!(await bekle(k, `document.querySelector('#bolum-deck [data-topuz="1:z9p"]') && document.querySelector('#bolum-deck [data-topuz="1"]')`))) return "panelde programa bağlı tekerlek ya da yuva düğmesi çizilmedi: " + (await k.js(`JSON.stringify({ bolum: aktifBolum, sayfa: aktifSayfa, tur: (sayfa() || {}).tur, duzenleme: typeof duzenleme !== "undefined" ? duzenleme : null, pcGizli: pcPanelGizli(), panelTuru: typeof panelTuru !== "undefined" ? panelTuru : null, sayfaId: (sayfa() || {}).id, sayfalar: V.sayfalar.map(function (x) { return x.id; }).join(), tus: document.querySelectorAll("#bolum-deck .tus").length, topuz: [].map.call(document.querySelectorAll("#bolum-deck [data-topuz]"), function (x) { return x.getAttribute("data-topuz"); }) })`).catch((h) => h.message));
    const durum = `(function () { var e = document.querySelector('#bolum-deck [data-topuz="1:z9p"]'); return e.closest(".tus").classList.contains("sonuk") ? "sonuk" : "etkin"; })()`;
    if ((await k.js(durum)) !== "sonuk") return "program önde değilken tekerlek sönük değil";
    if (!(await k.js(`document.querySelector('#bolum-deck [data-topuz="1:z9p"] .topuz-orta').disabled`))) return "sönük tekerleğin ortası basılabilir";
    // 3) Program öne gelince etkin (etiket programın adı · tekerleğin adı); geri gidince yine sönük
    onde("z9boya.exe", kr.asil);
    if (!(await bekle(k, `TOPUZ.profilId === "z9p" && ${durum} === "etkin"`, 6000))) return "program öne gelince tekerlek etkin olmadı: " + (await k.js(`TOPUZ.profilId`));
    const et = await k.js(`document.querySelector('#bolum-deck [data-topuz="1:z9p"] .topuz-etiket').textContent`);
    if (!/Z9 Boya · Fırça boyu/.test(et)) return "etkin tekerleğin etiketi yanlış: " + et;
    onde("z9baska.exe", kr.asil);
    if (!(await bekle(k, `TOPUZ.profilId !== "z9p" && ${durum} === "sonuk"`, 6000))) return "program geri gidince tekerlek yine sönük olmadı";
    // 4) Programın Kütüphane kategorisi varsa tekerlekler onun içinde (Akıllı tekerlekler grubunda öbeği kalmaz)
    await k.js(`(function () { V.kategoriler = (V.kategoriler || []).concat([{ id: "z9Kat2", ad: "Z9 Boya" }]); window.__z9Secilen = null; kutuphanePaneli(function (x) { window.__z9Secilen = x; panelKapat(); }); return true; })()`);
    if (!(await bekle(k, `document.querySelector('#katman .kut-grup[data-grup="k:z9Kat2"]')`))) return "programın kategorisi listede yok";
    const kg = await k.js(`(function () { var g = document.querySelector('#katman .kut-grup[data-grup="k:z9Kat2"]');
      return { satir: [].map.call(g.querySelectorAll(".p-satir .p-satir-ad"), function (x) { return x.textContent.split(T("a.kutuphane.programOndeyken", { ad: "Z9 Boya" }))[0]; }).join(), obek: !!document.querySelector('#katman .kut-alt-grup[data-obek="t:z9p"]') }; })()`);
    if (kg.satir !== "Fırça boyu,Sertlik" || kg.obek) return "kategorisi olan programın tekerlekleri kategoride değil: " + JSON.stringify(kg);
    return true;
  } finally {
    await k.js(`(function () { var z = window.__z92; if (!z) return true; V.sayfalar = z.say; V.kategoriler = z.kat;
      try { if (z.pc == null) localStorage.removeItem("yongastream_pc_panel"); else localStorage.setItem("yongastream_pc_panel", z.pc); } catch (e) {}
      if (typeof pcPanelUygula === "function") pcPanelUygula(); aktifSayfa = z.aktif; bolumAc(z.bolum, true); deckCiz(); delete window.__z92; return true; })()`);
    await tekerlekGeri(k, kr.asil);
  }
}
async function z9b2t(k) {
  if (!(await k.js(`tanimYazar()`))) return true; // Sahip değil (tam turda rolü düşmüş olabilir): liste aynı yoldan, ölçülecek bir şey yok
  const kr = await tekerlekKur(k);
  if (kr.hata) { await tekerlekGeri(k, kr.asil); return kr.hata; }
  try {
    const s = await listedeSec(k); if (s !== true) return s;
    const sonuk = `topuzDurumu({ tur: "topuz", hedef: "1:z9p" }, {}).sonuk === true`;
    if (!(await k.js(sonuk))) return "program önde değilken telefonda tekerlek sönük değil";
    onde("z9boya.exe", kr.asil);
    if (!(await bekle(k, `TOPUZ.profilId === "z9p" && !(${sonuk})`, 6000))) return "program öne gelince telefonda tekerlek etkin olmadı";
    return true;
  } finally { await tekerlekGeri(k, kr.asil); }
}

module.exports = { senaryolar: [
  { ad: "Z9B-1 Silme her yerden: Kütüphane satırı/öbeği, Makrolar öbeği, kalem hâli; boş kategori kalkar; Geri al hepsini getirir", cihaz: "bilgisayar", birKez: true, calis: z9b1 },
  { ad: "Z9B-2 Programa bağlı akıllı tekerlek: programın başlığı altında, panele konur, program önde değilken sönük", cihaz: "bilgisayar", birKez: true, calis: z9b2 },
  { ad: "Z9B-2t Programa bağlı akıllı tekerlek: Sahip telefonda programın başlığı altında, durum programa göre", cihaz: "telefon", birKez: true, calis: z9b2t },
] };
