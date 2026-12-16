// Tıklama bekçisinin ağ senaryosu (kart YD A2; tiklama-senaryolar.cjs listesine ekler; tek başına: -- --senaryo YD-A2).
//   YD-A2  Bilgisayar: Windows ağı "Ortak" sayıyorsa Paneller → Cihazlar'da (QR'ın yanı), karşılamanın telefon adımında ve "Kontrol et"
//          raporunda tek cümle + "Windows ağ ayarını aç"; Özel'de ve okunamayınca uyarı yok; ağ düzelince kendiliğinden kalkar.
// Ağ türü kopya ortamda veri klasöründeki sahte-ag.json'dan gelir (sistem.js); düğme Windows'a gitmez, kuru-cagrilar.jsonl'a yazılır.
// YD_GORUNTU=<klasör>: uyarının iki yerdeki görüntüsü gözle bakış için.
const fs = require("fs"), path = require("path");
const { uyu } = require("./pencere-ortak.cjs");
const VERI = process.env.KOPYA_PROFIL ? path.join(path.dirname(process.env.KOPYA_PROFIL), "veri") : "";
const bekle = async (k, ifade, ms) => { for (let t = 0; t < ms; t += 200) { if (await k.js(`!!(${ifade})`)) return true; await uyu(200); } return false; };
const gorunen = (kok) => `[].filter.call(document.querySelectorAll('${kok} [data-ag-uyari] .p-satir'), __tk.gor)[0]`;
async function goruntu(k, ad) {
  const kl = process.env.YD_GORUNTU; if (!kl) return;
  const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
  fs.mkdirSync(kl, { recursive: true }); fs.writeFileSync(path.join(kl, ad + ".jpg"), Buffer.from(g.data, "base64"));
}
async function ortakAg(k) {
  if (!VERI || !fs.existsSync(VERI)) return "kopya ortamın veri klasörü bulunamadı";
  const l = [], dosya = path.join(VERI, "sahte-ag.json"), kuru = path.join(VERI, "kuru-cagrilar.jsonl");
  const tur = (t) => fs.writeFileSync(dosya, JSON.stringify({ tur: t }));
  const yoklama = 13000; // sunucu 10 sn'de bir bakar
  try {
    await k.olcu(1366, 800);
    await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("cihazlar"); return true; })()`); await uyu(500); await k.yardimci();
    if (await k.js(`!!${gorunen("#bolum-duzen")}`)) l.push("ağ türü okunamazken uyarı var");
    tur("ortak");
    if (!(await bekle(k, gorunen("#bolum-duzen"), yoklama))) return "Ortak ağda Cihazlar'da uyarı çıkmadı";
    const yazi = await k.js(`${gorunen("#bolum-duzen")}.textContent`);
    if (!yazi.includes(await k.js(`T("a.ayarlar.agOrtak")`))) l.push("uyarı cümlesi yanlış: " + yazi);
    await goruntu(k, "yd-a2-cihazlar");
    const once = fs.existsSync(kuru) ? fs.readFileSync(kuru, "utf8").length : 0;
    const bas = await k.tikla(`$${gorunen("#bolum-duzen")}.querySelector(".dugme")`); await uyu(500);
    if (bas !== "tamam") l.push("\"Windows ağ ayarını aç\"a basılamadı: " + bas);
    if (!(fs.existsSync(kuru) && fs.readFileSync(kuru, "utf8").slice(once).includes("agAyariAc"))) l.push("düğme Windows ağ ayarını istemedi");
    await k.js(`karsilamaGoster(), true`); await uyu(300);
    await k.tikla(`$document.getElementById("krsIleri")`); await uyu(400);
    if (!(await k.js(`!!${gorunen("#karsilama")}`))) l.push("karşılamanın telefon adımında uyarı yok");
    const tasma = await k.js(`(function () { var e = document.querySelector("#karsilama .krs-kutu"); return e.scrollWidth - e.clientWidth; })()`);
    if (tasma > 1) l.push("karşılamada yatay taşma: " + tasma);
    await goruntu(k, "yd-a2-karsilama");
    await k.js(`document.getElementById("karsilama").classList.add("gizli"), ayarGrup = "genel", bolumAc("ayar"), deneBaslat(), true`);
    if (!(await bekle(k, `DENE && !deneCalisiyor`, 70000))) l.push("\"Kontrol et\" bitmedi");
    else {
      if (!(await k.js(`!!${gorunen("#deneIcerik")}`))) l.push("\"Kontrol et\" raporunda uyarı yok");
      const satir = await k.js(`(DENE.liste.filter(function (s) { return s.ad === T("sunucu.dene.agTuru"); })[0] || {}).durum || ""`);
      if (satir !== "uyari") l.push("raporda ağ türü satırı \"uyari\" değil: " + satir);
    }
    tur("ozel");
    if (!(await bekle(k, `!${gorunen("#deneIcerik")} && !AG_ORTAK`, yoklama))) l.push("ağ Özel olunca uyarı kendiliğinden kalkmadı");
  } finally {
    fs.rmSync(dosya, { force: true });
    await k.js(`document.getElementById("karsilama").classList.add("gizli"), true`).catch(() => {});
  }
  return l.length ? l.join(" | ") : true;
}
// YD-A4t  Telefon (bilgisayar tarayıcısında satır yok): Ayarlar → Genel'de "Ana ekrana ekle": kurma olayı varken tarayıcının penceresi; yokken kısa tarif (iPhone'da üç adım,
// yeniden kod isteneceği yazar); uygulama olarak açıkken ve bilgisayarda satır yok. Telefon türü ayrı çerçevede taklit edilir.
// Deneme kimlikleri: [tarayıcı kimliği, dokunma noktası]
const UA = {
  android: ["Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36", 5],
  androidTabletMasaustu: ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", 5],
  iphone: ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", 5],
  ipad: ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", 5],
  mac: ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", 0],
  windowsDokunmatik: ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", 10],
};
// YD-A5t  Kurulum sayfası: cihaza göre doğru bölüm seçili gelir (Android, iPhone / iPad, Bilgisayar); Bilgisayar'da Mac ve Windows adımları.
async function kurulumCihaz(k) {
  const l = [], bolum = { android: "android", androidTabletMasaustu: "android", iphone: "ios", ipad: "ios", mac: "bilgisayar", windowsDokunmatik: "bilgisayar" };
  const cdp = (m, p) => k.durum().p.cdp(m, p), asil = await k.js(`navigator.userAgent`);
  try {
    for (const [ad, beklenen] of Object.entries(bolum)) {
      const [userAgent, nokta] = UA[ad];
      await cdp("Emulation.setUserAgentOverride", { userAgent });
      await cdp("Emulation.setTouchEmulationEnabled", nokta ? { enabled: true, maxTouchPoints: nokta } : { enabled: false });
      // Sayfa çerçevede açılır; seçim yüklenir yüklenmez okunur (sertifika görülünce sayfa uygulamaya geçer)
      const r = await k.js(`new Promise(function (coz) { var f = document.createElement("iframe"); f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999";
        f.onload = function () { f.onload = null; var d = f.contentDocument, gor = function (x) { return !x.classList.contains("gizli"); };
          var kart = [].filter.call(d.querySelectorAll(".kart[data-os]"), gor);
          coz({ sayi: d.querySelectorAll("button[data-os]").length, secili: [].map.call(d.querySelectorAll("button.secili[data-os]"), function (b) { return b.dataset.os; }).join(),
            kart: kart.map(function (x) { return x.dataset.os + x.querySelectorAll("li").length; }).join(), bos: kart.some(function (x) { return [].some.call(x.querySelectorAll("li, h2"), function (y) { return !y.textContent.trim(); }); }),
            tasma: d.documentElement.scrollWidth - d.documentElement.clientWidth }); };
        f.id = "ydKurulum"; f.src = "/kurulum.html"; document.body.appendChild(f); })`);
      const kart = { android: "android4", ios: "ios4", bilgisayar: "bilgisayar4,bilgisayar4" }[beklenen];
      if (r.sayi !== 3 || r.secili !== beklenen || r.kart !== kart || r.bos || r.tasma > 1) l.push(ad + ": " + JSON.stringify(r));
      if (ad === "mac") await goruntu(k, "yd-a5-mac");
      await k.js(`document.getElementById("ydKurulum").remove(), true`);
    }
  } finally {
    await cdp("Emulation.setUserAgentOverride", { userAgent: asil });
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  }
  return l.length ? l.join(" | ") : true;
}
const KART = `document.getElementById("anaEkranKart")`;
async function anaEkran(k) {
  const userAgent = await k.js(`navigator.userAgent`);
  try { return await anaEkranDene(k); } finally { await k.durum().p.cdp("Emulation.setUserAgentOverride", { userAgent }); }
}
async function anaEkranDene(k) {
  const l = [];
  const cdp = (m, p) => k.durum().p.cdp(m, p);
  const yenile = async () => {
    await k.js(`window.__eski = true`); await cdp("Page.reload", {});
    const tamam = await bekle({ js: (s) => k.js(s).catch(() => false) }, `!window.__eski && typeof baglanti !== "undefined" && baglanti.kimlik`, 15000);
    if (tamam) { await uyu(800); await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar"); return true; })()`); await uyu(400); await k.yardimci(); }
    return tamam;
  };
  if (!(await yenile()) || (await k.js(`__tk.gor(${KART})`))) l.push("başka bilgisayarın tarayıcısında satır görünüyor");
  await cdp("Emulation.setUserAgentOverride", { userAgent: UA.android[0] });
  if (!(await yenile())) return "Android kimliğiyle sayfa açılmadı";
  if (!(await k.js(`__tk.gor(${KART}) && !!${KART}.querySelector(".dugme")`))) return "Ayarlar → Genel'de Ana ekrana ekle satırı yok";
  const tasma = await k.js(`${KART}.scrollWidth - ${KART}.clientWidth`);
  if (tasma > 1) l.push("satır taşıyor: " + tasma);
  await goruntu(k, "yd-a4-satir");
  // Tarayıcının kurma olayı (sahte): düğme onu açar, tarif açılmaz
  await k.js(`(function () { window.__kur = 0; var e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = function () { window.__kur++; }; e.userChoice = Promise.resolve({ outcome: "dismissed" }); window.dispatchEvent(e); return true; })()`);
  await k.tikla(`$${KART}.querySelector(".dugme")`); await uyu(400);
  if ((await k.js(`window.__kur`)) !== 1) l.push("tarayıcının kurma penceresi istenmedi");
  const PENCERE = `[].filter.call(document.querySelectorAll(".onay-perde"), __tk.gor)[0]`;
  if (await k.js(`!!${PENCERE}`)) l.push("kurma penceresi varken tarif de açıldı");
  // Olay kullanıldı: artık tarif açılır
  await k.tikla(`$${KART}.querySelector(".dugme")`); await uyu(500);
  const adim = await k.js(`${PENCERE} ? [].map.call(${PENCERE}.querySelectorAll("li"), function (x) { return x.textContent; }) : []`);
  if (adim.length !== 2 || adim[0] !== (await k.js(`T("a.baslat.kurAndroid1")`))) l.push("Android tarifi iki adım değil: " + JSON.stringify(adim));
  await goruntu(k, "yd-a4-android");
  await k.js(`(function () { var p = ${PENCERE}; if (p) p.kapat(); return true; })()`); await uyu(300);
  // iPhone taklidi (tarayıcı kimliği): üç adım, sonuncusu yeniden kod isteneceğini söyler
  await k.js(`Object.defineProperty(navigator, "userAgent", { configurable: true, value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1" }), true`);
  await k.tikla(`$${KART}.querySelector(".dugme")`); await uyu(500);
  const ios = await k.js(`${PENCERE} ? [].map.call(${PENCERE}.querySelectorAll("li"), function (x) { return x.textContent; }) : []`);
  if (ios.length !== 3 || ios[2] !== (await k.js(`T("a.baslat.kurIos3")`))) l.push("iPhone tarifi üç adım değil: " + JSON.stringify(ios));
  await goruntu(k, "yd-a4-ios");
  await k.js(`(function () { Reflect.deleteProperty(navigator, "userAgent"); var p = ${PENCERE}; if (p) p.kapat(); return true; })()`); await uyu(300);
  // Uygulama olarak açık (iPhone'un navigator.standalone işareti, sayfa yüklenmeden konur): satır yok; tarayıcıda açınca yine var
  await cdp("Page.enable", {}); // açık değilken sayfa öncesi betik çalışmaz
  const { identifier } = await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(navigator, "standalone", { configurable: true, value: true });` });
  if (!(await yenile())) l.push("sayfa yenilenince bağlanmadı");
  else if (!(await k.js(`navigator.standalone === true`)) || (await k.js(`__tk.gor(${KART})`))) l.push("uygulama olarak açıkken satır görünüyor");
  await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  if (!(await yenile()) || !(await k.js(`__tk.gor(${KART})`))) l.push("tarayıcıda açınca satır gelmedi");
  await k.js(`window.dispatchEvent(new Event("appinstalled")), true`); await uyu(300);
  if (await k.js(`__tk.gor(${KART})`)) l.push("kurulunca satır kalkmadı");
  return l.length ? l.join(" | ") : true;
}
// YD-A6  Bilgisayarın ağ adresi değişince açık duran karşılamadaki QR yeniden çizilir; adres aynıysa çizilmez (okutulan kod değişmesin).
// Sunucunun mesajı açık bağlantıya taklit olarak verilir; sunucunun onu gerçekten gönderdiği ve sertifika: guvenlik-ag.mjs "Ağ değişimi".
async function adresDegisti(k) {
  const l = [], qr = `(document.querySelector("#krsQr img") || {}).src`;
  try {
    await k.js(`(function () { var asil = WebSocket.prototype.send; WebSocket.prototype.send = function (v) { window.__ydWs = this; return asil.call(this, v); };
      baglanti.gonder({ tip: "cihazListesi" }); WebSocket.prototype.send = asil; karsilamaGoster(); return true; })()`); await uyu(300);
    await k.tikla(`$document.getElementById("krsIleri")`); await uyu(600);
    const mesaj = async (adres) => { await k.js(`__ydWs.dispatchEvent(new MessageEvent("message", { data: ${JSON.stringify(JSON.stringify({ tip: "agDurumu", ortak: false, adres }))} })), true`); await uyu(600); return k.js(qr); };
    if (!(await k.js(qr))) return "karşılamada QR yok";
    const ilk = await mesaj("ornek-1"), ayni = await mesaj("ornek-1"), yeni = await mesaj("ornek-2");
    if (ayni !== ilk) l.push("adres aynıyken QR yeniden çizildi");
    if (!yeni || yeni === ilk) l.push("adres değişince QR yenilenmedi");
    if (!(await k.js(`(function () { var r = document.querySelector("#krsQr img"); return document.querySelectorAll("#krsQr img").length === 1 && r.complete && r.naturalWidth > 0; })()`))) l.push("yeni QR resmi yüklenmedi");
  } finally { await k.js(`delete window.__ydWs, document.getElementById("karsilama").classList.add("gizli"), true`).catch(() => {}); }
  return l.length ? l.join(" | ") : true;
}
module.exports = { senaryolar: [
  { ad: "YD-A2 Ortak ağ uyarısı: Cihazlar, karşılama, Kontrol et; Özel'de ve okunamayınca yok, düzelince kalkar", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: ortakAg },
  { ad: "YD-A4t Telefonda Ana ekrana ekle: kurma penceresi, yoksa tarif; kurulunca satır yok", cihaz: "telefon", birKez: true, calis: anaEkran },
  { ad: "YD-A5t Kurulum sayfası: cihaza göre doğru bölüm seçili (Android, iPhone / iPad, Bilgisayar)", cihaz: "telefon", birKez: true, calis: kurulumCihaz },
  { ad: "YD-A6 Ağ adresi değişince karşılamadaki QR yenilenir, adres aynıysa yenilenmez", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: adresDegisti },
] };
