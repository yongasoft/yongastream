// Canlı dil değişimi denemesi (duman-testi 8. bölüm): Electron'un gizli penceresi, kopya sunucudaki arayüzü bilgisayar gibi açar.
// Kendi başına çalıştırılmaz; duman-testi.mjs başlatır: electron canli-dil-pencere.cjs, adres ve sonuç dosyası ortam değişkeniyle
// (CANLI_ADRES, CANLI_CIKTI; Electron "http…" argümanını açılacak program sanıyor)
// Yapılan: arayüz Türkçe açılır → Ayarlar → Genel'deki "Program dili" kutusundan English seçilir (kullanıcının yaptığı gibi) →
// program yeniden başlatılmadan arayüz kendini yeniden kurar → bütün bölümler, Düzenleyici bölümleri ve Ayarlar sekmeleri
// gezilir; her birinde görünen yazılar ve title/placeholder/aria-label toplanır. Türkçe mi kararı duman-testi.mjs'te
// (dil-turkce.mjs ile aynı kural). Gerçek tuş/fare yok; sadece sayfanın içinde çalışır.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");

const ADRES = process.env.CANLI_ADRES, CIKTI = process.env.CANLI_CIKTI;
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = { adimlar: [], yazilar: [], hata: "" };

// Sayfada çalışır: görünen yazılar ve ipuçları (kayıt listesi bilerek Türkçe, kullanıcı içeriği ayrıca gönderilir)
const TOPLA = `(function () {
  var l = [], gor = function (e) { return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; };
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (var n; (n = w.nextNode());) {
    var e = n.parentElement, y = n.nodeValue.replace(/\\s+/g, " ").trim();
    if (!y || !e || e.closest("script,style,#kayitlar") || !gor(e)) continue;
    l.push(["yazi", y]);
  }
  document.querySelectorAll("[title],[placeholder],[aria-label]").forEach(function (e) {
    if (!gor(e) || e.closest("#kayitlar")) return;
    ["title", "placeholder", "aria-label"].forEach(function (a) { var v = e.getAttribute(a); if (v && v.trim()) l.push([a, v.trim()]); });
  });
  l.push(["baslik", document.title]);
  return l;
})()`;

async function calis() {
  const p = new BrowserWindow({ show: false, width: 1400, height: 900, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
  const js = (k) => p.webContents.executeJavaScript(k, true);
  const bekle = async (kosul, ms = 15000) => {
    for (let t = 0; t < ms; t += 200) { try { if (await js(kosul)) return true; } catch { /* sayfa yükleniyor */ } await uyu(200); }
    return false;
  };
  const HAZIR = `typeof baglanti !== "undefined" && !!baglanti.kimlik && document.documentElement.classList.contains("hazir")`;
  const adim = (ad, ok, bilgi = "") => sonuc.adimlar.push({ ad, ok: !!ok, bilgi: String(bilgi) });

  await p.loadURL(ADRES);
  adim("Arayüz bilgisayar olarak açıldı", await bekle(HAZIR + " && baglanti.kimlik.yerel"));
  adim("Başta Türkçe", await js(`Dil.aktif()`) === "tr", await js(`Dil.aktif()`));
  // Düğme listesinin kişisel düzeni (DK 5): kullanıcının verdiği ad dil değişince aynen kalır, hazır grup adı çevrilir
  const trAd = await js(`(function () { V.dugmeDuzeni = { surum: 1, ad: [["ses", "Benim seslerim"]] }; kaydet();
    return (kutuphane(true, true).filter(function (g) { return g.id === "sahneler"; })[0] || {}).ad || ""; })()`);
  await uyu(1500);

  // Kullanıcı gibi: Ayarlar → Genel → Program dili → English
  const yuklendi = new Promise((c) => p.webContents.once("did-finish-load", () => c(true)));
  await js(`ayarGrup = "genel"; bolumAc("ayar"); true`);
  await uyu(500);
  const secildi = await js(`(function () {
    var s = document.querySelector("#dilIcerik select, #dilIcerik .p-simgeli-secim"); // DL: bayraklı seçim düğme (value + change)
    if (!s) return false;
    s.value = "en"; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()`);
  adim("Program dili kutusundan English seçildi", secildi);
  adim("Arayüz kendini yeniden kurdu (sayfa yenilendi)", await Promise.race([yuklendi, uyu(8000).then(() => false)]));
  adim("Yenilenince hazır, dil English", await bekle(HAZIR + ` && Dil.aktif() === "en"`), await js(`typeof Dil !== "undefined" && Dil.aktif()`).catch(() => ""));
  adim("Açık bölüm korundu (Ayarlar → Genel)", await js(`aktifBolum === "ayar" && ayarGrup === "genel"`), await js(`aktifBolum + "/" + ayarGrup`));
  const dkAd = await js(`(function () { var g = kutuphane(true, true), bul = function (id) { return (g.filter(function (x) { return x.id === id; })[0] || {}).ad; };
    var r = { sahneler: bul("sahneler"), ses: bul("ses"), beklenen: T("sunucu.bolum.sahneler") }; delete V.dugmeDuzeni; kaydet(); return r; })()`);
  adim("Düğme listesi: hazır kategori adı çevrildi, kullanıcının verdiği ad aynen kaldı (DK 5)",
    !!trAd && dkAd.sahneler === dkAd.beklenen && dkAd.sahneler !== trAd && dkAd.ses === "Benim seslerim", JSON.stringify({ tr: trAd, ...dkAd }));

  // Gezilecek yerler: menüdeki bölümler, Düzenleyici bölümleri, Ayarlar sekmeleri (Hata Ayıklama dahil)
  const yerler = await js(`(function () {
    var l = [];
    ["deck", "ekran", "obs", "mikser"].forEach(function (b) { if (document.getElementById("bolum-" + b)) l.push([b, 'bolumAc("' + b + '", true)']); });
    if (typeof DZ_BOLUMLERI !== "undefined") DZ_BOLUMLERI.forEach(function (d) { (d.id === "kutuphane" ? KUT_KARTLARI : [""]).forEach(function (kt) { l.push(["duzen/" + d.id + (kt ? "/" + kt : ""), 'bolumAc("duzen", true); dzBolumAc("' + d.id + '"' + (kt ? ', false, "' + kt + '"' : "") + ')']); }); });
    ayarSekmeleri().forEach(function (x) { l.push(["ayar/" + x[0], x[0] === "hata" ? 'bolumAc("hata", true)' : 'ayarGrup = "' + x[0] + '"; bolumAc("ayar", true)']); });
    // Yayın'ın altındaki Ayarlar grupları (KD S4; bilgisayar): Platformlar, Sohbet komutları
    if (!document.body.classList.contains("uzak") && typeof YAYIN_AYAR_GRUPLARI !== "undefined") YAYIN_AYAR_GRUPLARI.forEach(function (g) { l.push(["ayar/" + g, 'ayarGrup = "' + g + '"; bolumAc("ayar", true)']); });
    return l;
  })()`);
  for (const [yer, kod] of yerler) {
    try { await js(kod + "; true"); } catch (h) { adim("Açıldı: " + yer, false, h.message); continue; }
    await uyu(700);
    for (const [tur, metin] of await js(TOPLA)) sonuc.yazilar.push({ yer, tur, metin });
  }
  adim("Gezilen yer sayısı", yerler.length >= 10, yerler.length);
  // Kullanıcı içeriği (sayfa/düğme/cihaz adları…): Türkçe sayılmaz
  sonuc.kullanici = await js(`(function () {
    var l = []; (function gez(o) { if (typeof o === "string") { if (o.length > 1) l.push(o); } else if (o && typeof o === "object") for (var k in o) gez(o[k]); })(typeof V !== "undefined" ? V : {});
    return l;
  })()`);
}

// Ayrı, geçici profil: önceki denemenin localStorage'ı (dil seçimi, açık bölüm) sonucu etkilemesin
if (process.env.CANLI_PROFIL) app.setPath("userData", process.env.CANLI_PROFIL);
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const z = setTimeout(() => { sonuc.hata = "zaman aşımı (90 sn)"; bitir(); }, 90000);
  try { await calis(); } catch (h) { sonuc.hata = String(h && h.stack || h); }
  clearTimeout(z);
  bitir();
});
function bitir() {
  try { fs.writeFileSync(CIKTI, JSON.stringify(sonuc)); } catch { /* duman-testi "sonuç yok" der */ }
  app.exit(0);
}
