// Tıklama bekçisinin Yonga Kütüphanesi senaryoları (iş kartı DK, Ek 3; tiklama-senaryolar.cjs bunları listesine ekler).
//   YK-1   bilgisayar: kopya ortamın kütüphanesine (GECICI\Yonga Kütüphanesi) görsel ve ses konur. Düğme ayarındaki resim seçmenin yanında
//          "Kütüphaneden seç" var; pencere görselleri önizleme + adla gösterir, alt klasör başlık olur, HTML varlıklı ad yazı olarak basılır,
//          sahte görsel listede yok; "Klasörü aç" var ve sunucu kabul eder; bir görsel seçilince resim düzenleme penceresi açılır
//          (dosya yükleme yolunun aynısı). Ses efekti makrosunda "Kütüphaneden seç" sesin bilgisayardaki yolunu alana yazar.
//   YK-1t  telefon (Sahip): pencere açılır, liste gelir, "Klasörü aç" yok; seçilen görsel resim düzenleme penceresini açar;
//          telefondan "Klasörü aç" ve ses yolu isteği reddedilir.
// Hiçbir şey kaydedilmez: açılan pencereler Vazgeç ile kapanır.
const { uyu } = require("./pencere-ortak.cjs");
const fs = require("node:fs"), path = require("node:path");

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
function kutuphaneHazirla() {
  const kok = path.join(path.dirname(process.env.KOPYA_PROFIL), "Yonga Kütüphanesi"), g = path.join(kok, "Görseller"), s = path.join(kok, "Sesler");
  if (!fs.existsSync(g) || !fs.existsSync(s)) return null; // sunucu ilk açılışta oluşturmuş olmalı
  fs.mkdirSync(path.join(g, "Arka planlar"), { recursive: true });
  fs.writeFileSync(path.join(g, "Logo.png"), PNG);
  fs.writeFileSync(path.join(g, "a&lt;b&gt;z.png"), PNG); // Windows adda < > yok: HTML olarak basılsa "a<b>z" görünürdü
  fs.writeFileSync(path.join(g, "Arka planlar", "Gece.png"), PNG);
  fs.writeFileSync(path.join(g, "sahte.png"), "<html></html>");
  const wav = Buffer.alloc(64); wav.write("RIFF", 0, "latin1"); wav.writeUInt32LE(56, 4); wav.write("WAVE", 8, "latin1");
  fs.writeFileSync(path.join(s, "Alkis.wav"), wav);
  return { kok, g, s };
}
const gorunen = (secici) => `[].slice.call(document.querySelectorAll(${JSON.stringify(secici)})).filter(__tk.gor)`;
// Açık kütüphane penceresinin durumu
const PENCERE = `(function () { var p = ${gorunen(".p-kut-pencere")}[0]; if (!p) return null;
  return { basliklar: [].map.call(p.querySelectorAll(".p-kut-baslik"), function (b) { return b.textContent; }),
    adlar: [].map.call(p.querySelectorAll(".p-kut-oge .p-kut-ad"), function (b) { return b.textContent; }),
    html: !!p.querySelector(".p-kut-ad b"), hazir: p.querySelectorAll(".p-kut-on.hazir img[src^='blob:']").length,
    ac: [].some.call(p.querySelectorAll(".dugme"), function (b) { return /Klasörü aç|Open folder/.test(b.textContent); }) }; })()`;
async function bekle(k, ifade, ms = 6000) {
  for (let t = 0; t < ms; t += 150) { const v = await k.js(ifade); if (v) return v; await uyu(150); }
  return await k.js(ifade);
}
async function kapatHepsi(k) {
  for (let i = 0; i < 4; i++) { if (!(await k.js(`${gorunen(".onay-perde")}.length`))) break; await k.js(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await uyu(250);
    // kaydedilmemiş değişiklik sorusu: Kaydetmeden çık
    await k.js(`(function () { var b = [].slice.call(document.querySelectorAll(".onay-perde .dugme")).filter(function (x) { return __tk.gor(x) && /Kaydetmeden|without saving/i.test(x.textContent); })[0]; if (b) b.click(); return true; })()`); await uyu(200); }
  await k.js(`(function () { if (typeof panelKapat === "function") panelKapat(); return true; })()`);
}
// Düğme ayarını (dugmePaneli) ilk düğmenin kopyasıyla açar; resim seçme yerinin yanında "Kütüphaneden seç" aranır
async function gorselSec(k, bilgisayar) {
  const ac = await k.js(`(function () { bolumAc("deck", true); var hepsi = [].concat.apply([], V.sayfalar.map(function (p) { return p.dugmeler; })).concat(V.kutuphane || []).filter(function (x) { return x && x.gorev; }); var d = hepsi.length ? JSON.parse(JSON.stringify(hepsi[0])) : { yazi: "YK", simge: "yildiz", resim: "", renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "makroDurdur" } }; d.id = "ykDeneme"; dugmePaneli(d); return true; })()`);
  if (!ac) return "kopya ortamda düğme yok";
  await uyu(500);
  const kd = await k.js(`${gorunen(".p-kut-ikili .p-kut-dugme")}.length`);
  if (kd < 1) return "düğme ayarında resim seçmenin yanında 'Kütüphaneden seç' yok";
  if ((await k.tikla(`$${gorunen(".p-kut-ikili .p-kut-dugme")}[0]`)) !== "tamam") return "'Kütüphaneden seç'e basılamadı";
  const p = await bekle(k, `(function () { var d = ${PENCERE}; return d && d.adlar.length ? d : null; })()`);
  if (!p) return "kütüphane penceresi açılmadı ya da liste gelmedi";
  const h = [];
  if (!p.adlar.includes("Logo") || !p.adlar.includes("Gece")) h.push("görseller listede yok: " + JSON.stringify(p.adlar));
  if (p.adlar.includes("sahte")) h.push("sahte görsel listede");
  if (!p.basliklar.includes("Arka planlar")) h.push("alt klasör başlık olmadı: " + JSON.stringify(p.basliklar));
  if (p.html || !p.adlar.includes("a&lt;b&gt;z")) h.push("HTML'li ad yazı olarak basılmadı");
  if (p.ac !== bilgisayar) h.push(bilgisayar ? "bilgisayarda 'Klasörü aç' yok" : "telefonda 'Klasörü aç' var");
  const onizleme = await bekle(k, `(function () { var d = ${PENCERE}; return d && d.hazir >= 2 ? d.hazir : 0; })()`);
  if (!onizleme) h.push("küçük önizlemeler gelmedi");
  if (process.env.TIKLAMA_RESIM) fs.writeFileSync(`${process.env.TIKLAMA_RESIM}/yk-${bilgisayar ? "pc" : "tel"}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  if ((await k.tikla(`$[].slice.call(document.querySelectorAll(".p-kut-pencere .p-kut-oge")).filter(function (b) { return b.querySelector(".p-kut-ad").textContent === "Logo"; })[0]`)) !== "tamam") h.push("görsele basılamadı");
  else if (!(await bekle(k, `${gorunen(".p-resim-kutu")}.length === 1 && ${gorunen(".p-kut-pencere")}.length === 0`))) h.push("seçilen görselle resim düzenleme penceresi açılmadı");
  await kapatHepsi(k);
  return h.length ? h.join("; ") : true;
}
// Ses efekti makrosu (sadece bilgisayar): kütüphaneden seçilen sesin yolu alana yazılır
async function sesSec(k, kut) {
  await k.js(`(function () { makroDuzenle({ id: yeniId(), ad: "YK ses", adimlar: [{ tur: "sesCal", yol: "", ses: 100 }] }, true); return true; })()`);
  await uyu(600);
  // Adımın ayarı adımın başlığına basınca açılır
  if (!(await k.js(`${gorunen(".p-dizici-kutu.secili")}.length`))) {
    await k.js(`(function () { var b = ${gorunen(".p-dizici-kutu .p-dizici-bas")}[0]; if (b) b.click(); return !!b; })()`); await uyu(400);
    if (!(await k.js(`${gorunen(".p-dizici-kutu.secili")}.length`))) { await kapatHepsi(k); return "ses efekti adımının ayarı açılmadı"; }
  }
  const d = await k.js(`${gorunen(".p-kut-dugme")}.length`);
  if (d < 1) {
    const ne = await k.js(`JSON.stringify({ yerel: makroYerel(), perde: ${gorunen(".onay-perde")}.length, kutu: ${gorunen(".p-dizici-kutu")}.length, secili: ${gorunen(".p-dizici-kutu.secili")}.length, alan: [].map.call(document.querySelectorAll(".onay-perde .alan span"), function (x) { return x.textContent; }).slice(0, 12) })`);
    await kapatHepsi(k); return "ses efektinde 'Kütüphaneden seç' yok " + ne;
  }
  await k.tikla(`$${gorunen(".p-kut-dugme")}.pop()`);
  const p = await bekle(k, `(function () { var d = ${PENCERE}; return d && d.adlar.length ? d : null; })()`);
  if (!p || !p.adlar.includes("Alkis")) { await kapatHepsi(k); return "ses kütüphanesi listesi gelmedi: " + JSON.stringify(p); }
  await k.tikla(`$[].slice.call(document.querySelectorAll(".p-kut-pencere .p-kut-oge"))[0]`);
  const y = await bekle(k, `(function () { var g = [].slice.call(document.querySelectorAll(".onay-perde input")).filter(function (x) { return __tk.gor(x) && /Alkis\\.wav$/.test(x.value); })[0]; return g ? g.value : ""; })()`);
  await kapatHepsi(k);
  return y === path.join(kut.s, "Alkis.wav") ? true : "ses yolu alana yazılmadı: " + y;
}
async function yk1(k) {
  const kut = kutuphaneHazirla();
  if (!kut) return "kütüphane klasörü ilk açılışta oluşmadı";
  const g = await gorselSec(k, true);
  if (g !== true) return g;
  // "Klasörü aç": sunucu kabul eder (kuru kipte Windows'a gitmez)
  const a = await k.js(`new Promise(function (coz) { kutuphaneIste({ tip: "kutuphaneAc", tur: "gorsel" }, coz); })`);
  if (!a || !a.ok) return "bilgisayarda 'Klasörü aç' reddedildi: " + JSON.stringify(a);
  return await sesSec(k, kut);
}
async function yk1t(k) {
  if (!kutuphaneHazirla()) return "kütüphane klasörü ilk açılışta oluşmadı";
  const g = await gorselSec(k, false);
  if (g !== true) return g;
  const r = await k.js(`Promise.all([new Promise(function (coz) { kutuphaneIste({ tip: "kutuphaneAc" }, coz); }), new Promise(function (coz) { kutuphaneIste({ tip: "kutuphaneListe", tur: "ses" }, function (l) {
    var id = l && l.basliklar && l.basliklar[0] && l.basliklar[0].ogeler[0].id; kutuphaneIste({ tip: "kutuphaneDosya", id: id, yol: true }, coz); }); })])`);
  if (!r || r[0].ok !== false || r[1].ok !== false || r[1].yol) return "telefondan 'Klasörü aç' ya da ses yolu reddedilmedi: " + JSON.stringify(r);
  return true;
}

const senaryolar = [
  { ad: "YK-1 Yonga Kütüphanesi: düğme resmi ve ses efektinde Kütüphaneden seç, önizleme, başlık, Klasörü aç", cihaz: "bilgisayar", birKez: true, calis: yk1 },
  { ad: "YK-1t Telefon (Sahip): Kütüphaneden seç, Klasörü aç yok, yol gitmez", cihaz: "telefon", birKez: true, calis: yk1t },
];
module.exports = { senaryolar };
