// Kopya sunucuyu Electron'un içinde açar (programın gerçekte çalıştığı yer: Electron'un Node'u, BoringSSL ve Windows şifreli saklama).
// Kendi başına çalıştırılmaz; guvenlik-denetim.mjs başlatır: electron electron-sunucu.cjs. Veri klasörü, portlar ve yerel belirteç
// ortam değişkeniyle gelir (YONGA_VERI, YONGA_YEREL, YONGA_KURU=1); Electron profili geçici klasördedir (ELECTRON_PROFIL), kullanıcının
// programına ve profiline dokunulmaz. Pencere açılmaz. Hazır olunca stdout'a "HAZIR <sürümler>" yazar. ELECTRON_KAPAT dosyası oluşunca
// düzgün kapanır (Electron şifreli saklama anahtarını profile kapanışta yazar; sert kapatılırsa bir sonraki açılış eski sırları çözemez).
const { app } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

if (process.env.ELECTRON_PROFIL) app.setPath("userData", process.env.ELECTRON_PROFIL);
app.on("window-all-closed", () => { /* pencere yok; kapanış denetimden gelir */ });
const fs = require("node:fs");
if (process.env.ELECTRON_KAPAT) setInterval(() => { if (fs.existsSync(process.env.ELECTRON_KAPAT)) app.quit(); }, 200);
app.whenReady().then(async () => {
  try {
    const s = await import(pathToFileURL(path.join(__dirname, "..", "sunucu", "sunucu.js")).href);
    await s.hazir;
    console.log("HAZIR " + JSON.stringify({ electron: process.versions.electron, node: process.versions.node, chrome: process.versions.chrome, openssl: process.versions.openssl }));
  } catch (h) {
    if (h && h.dilAnahtar) console.log("KAPI " + JSON.stringify({ anahtar: h.dilAnahtar, deger: h.dilDeger }));
    console.log("HATA " + (h && h.stack || h));
    app.exit(1);
  }
});
