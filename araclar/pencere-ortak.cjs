// Electron'lu arayüz bekçilerinin pencere tarafı ortak düzeneği (tasma-pencere.cjs, tiklama-pencere.cjs).
// Adresler kopya-ortam.mjs'den ortam değişkeniyle gelir: KOPYA_PC (bilgisayar, #yerel=), KOPYA_TEL (telefon, ev ağı adresi, https),
// KOPYA_ANAHTAR (telefonun eşleşme anahtarı), KOPYA_PROFIL (geçici Electron profili).
// Gerçek tuş/fare yok: genişlik ve dokunmatik Chromium'un cihaz taklidiyle (DevTools'taki gibi) verilir; tıklamalar sayfanın içinde kalır.
const { app, BrowserWindow, session } = require("electron");
// Denemeler sessiz (yoksa hoparlörden ses çıkar): bu süreçteki her pencere ve çerçeve (OBS sayfası dahil) susar.
// Gerçek programın sesi değişmez; sesin "çalındığı" çağrıdan ölçülür, hoparlörden değil.
app.commandLine.appendSwitch("mute-audio");

const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
// Takılan bir adım bütün denetimi durdurmasın: her çağrıya süre sınırı
const zamanli = (s, ms, ad) => Promise.race([s, uyu(ms).then(() => { throw new Error("zaman aşımı: " + ad); })]);
const HAZIR = `typeof baglanti !== "undefined" && !!baglanti.kimlik && document.documentElement.classList.contains("hazir")`;

// Sayfada çalışır: bölüm sağlığı. Son yoklamadan beri kayda düşen hatalar, görünen bölümdeki "açılamadı" işareti,
// OBS bağlıyken Mikser'in "OBS bağlı değil" göstermesi.
const SAGLIK = `(function () {
  var yeni = [], son = window.__saglikSon;
  for (var i = 0; i < KAYIT.length && KAYIT[i] !== son; i++) if (KAYIT[i].tur === "hata") yeni.push(KAYIT[i].mesaj + (KAYIT[i].ek ? " | " + String(KAYIT[i].ek).split("\\n").slice(0, 2).join(" ") : ""));
  window.__saglikSon = KAYIT[0];
  var isaret = [].slice.call(document.querySelectorAll(".bolum-hata")).filter(function (e) { return e.getClientRects().length > 0; }).map(function (e) { return e.parentElement.id; });
  var mikserYanlis = aktifBolum === "mikser" && baglantiDurum === "bagli" && typeof MIKSER !== "undefined" && !MIKSER.bagli;
  return { hatalar: yeni.slice(0, 5), isaret: isaret, mikserYanlis: mikserYanlis };
})()`;
// app hazır olmadan çağrılır: ayrı profil, donanım hızlandırma kapalı, sertifika sadece kopya sunucunun adresinde kabul
function uygulamaKur() {
  // Ayrı, geçici profil: kullanıcının programının localStorage'ı ve sertifika izinleri karışmasın
  if (process.env.KOPYA_PROFIL) app.setPath("userData", process.env.KOPYA_PROFIL);
  app.disableHardwareAcceleration();
  // Bilgisayar penceresi kapanınca program kapanmasın (telefon geçişi yeni pencereyle sürer)
  app.on("window-all-closed", () => {});
  const TEL = process.env.KOPYA_TEL;
  // Kopya sunucunun kendi imzalı sertifikası: bu deneme programı sadece kopya sunucunun adresini açar, başka siteye gitmez
  if (TEL) app.commandLine.appendSwitch("ignore-certificate-errors");
  app.on("certificate-error", (olay, wc, adres, hata, sertifika, cevap) => {
    if (TEL && adres.startsWith(TEL)) { olay.preventDefault(); cevap(true); } else cevap(false);
  });
  return app.whenReady().then(() => {
    if (TEL) { const hedef = new URL(TEL).hostname; session.defaultSession.setCertificateVerifyProc((istek, cevap) => cevap(istek.hostname === hedef ? 0 : -3)); }
  });
}

// Gizli pencere; konsol hataları `konsol` dizisine düşer (yakalanmamış hata, kaynak yüklenemedi…)
function pencereAc(ek = {}) {
  const p = new BrowserWindow({ show: false, paintWhenInitiallyHidden: true, width: 1400, height: 1000,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, offscreen: true, ...ek } });
  p.webContents.setAudioMuted(true);
  p.webContents.debugger.attach("1.3");
  p.konsol = [];
  p.webContents.on("console-message", (o, seviye, mesaj, satir, kaynak) => {
    const sv = typeof seviye === "number" ? seviye : o.level, m = typeof mesaj === "string" ? mesaj : o.message;
    if (sv === 3 || sv === "error") p.konsol.push(String(m).slice(0, 300) + (kaynak ? " (" + String(kaynak).split("/").pop() + ":" + satir + ")" : ""));
  });
  p.js = (k, ms = 10000) => zamanli(p.webContents.executeJavaScript(k, true), ms, "sayfa betiği");
  p.bekle = async (kosul, ms = 15000) => {
    for (let t = 0; t < ms; t += 200) { try { if (await p.js(kosul)) return true; } catch { /* yükleniyor */ } await uyu(200); }
    return false;
  };
  p.cdp = (komut, a, ms = 5000) => zamanli(p.webContents.debugger.sendCommand(komut, a || {}), ms, komut);
  return p;
}

// Genişlik/yükseklik, cihaz piksel oranı (Windows ekran ölçeği; varsayılan 1) ve (telefonda) dokunmatik ekran taklidi
async function olcuVer(p, g, h, tel, dpr = 1) {
  await p.cdp("Emulation.setDeviceMetricsOverride", { width: g, height: h, deviceScaleFactor: dpr, mobile: !!tel });
  await p.cdp("Emulation.setTouchEmulationEnabled", tel ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
}

// Arayüzü bilgisayar ya da telefon olarak açar; hazır olunca true. g/h: ilk genişlik/yükseklik
async function cihazAc(p, cihaz, g, h, uyari) {
  const tel = cihaz === "telefon";
  // Sayfa kendi yönlendirmesini yapabilir (ör. kurulum sayfası): yükleme hatası değil, aşağıda hazır mı diye bakılır
  const yukle = (a) => p.loadURL(a).catch((x) => uyari && uyari(cihaz + ": yükleme uyarısı " + x.message));
  // Cihaz taklidi sayfa yüklendikten sonra verilir (boş sayfada Chromium cevap vermiyor)
  if (tel) {
    await yukle(process.env.KOPYA_TEL);
    await olcuVer(p, g, h, tel);
    await p.js(`localStorage.setItem("yongastream_anahtar", ${JSON.stringify(process.env.KOPYA_ANAHTAR)}); true`);
    await yukle(process.env.KOPYA_TEL);
  } else { await p.loadURL(process.env.KOPYA_PC); await olcuVer(p, g, h, tel); }
  return p.bekle(HAZIR + (tel ? " && !baglanti.kimlik.yerel" : " && baglanti.kimlik.yerel"));
}

module.exports = { app, uyu, zamanli, HAZIR, SAGLIK, uygulamaKur, pencereAc, olcuVer, cihazAc };
