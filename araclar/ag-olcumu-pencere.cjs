// Ağ ölçümü (araclar/ag-olcumu.mjs) için programın kendisini (masaustu/ana.mjs) kopya ortamda açar. Kendi başına çalıştırılmaz.
// Kullanıcının programına ve verisine dokunmaz: veri ve Electron profili AG_OLCUM_KLASOR altındaki geçici klasörde; Windows açılış kaydı
// yazılmaz; pencere ve bildirim ekranda görünmez (sayfa yine de yüklenir, ağ trafiği ölçülür). ELECTRON_KAPAT dosyası oluşunca düzgün kapanır.
// YONGA_AG_IZ verilirse araclar/ag-izleyici.mjs ana süreçteki Node bağlantılarını o dosyaya yazar.
const { app, BrowserWindow, Notification } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const K = process.env.AG_OLCUM_KLASOR;
if (!K) { console.log("HATA AG_OLCUM_KLASOR yok"); process.exit(2); }
app.setPath("appData", path.join(K, "appdata"));
app.setPath("userData", path.join(K, "profil"));
app.setLoginItemSettings = () => {};
app.getLoginItemSettings = () => ({ openAtLogin: false });
BrowserWindow.prototype.show = function () { /* ölçümde pencere görünmez */ };
BrowserWindow.prototype.focus = function () { /* ölçümde pencere görünmez */ };
Notification.prototype.show = function () { /* ölçümde bildirim yok */ };
app.on("browser-window-created", (_e, w) => {
  w.setSkipTaskbar(true);
  w.webContents.on("did-finish-load", () => console.log("YUKLENDI " + w.webContents.getURL().replace(/#.*$/, "")));
});
if (process.env.ELECTRON_KAPAT) setInterval(() => { if (fs.existsSync(process.env.ELECTRON_KAPAT)) app.quit(); }, 300);

(async () => {
  if (process.env.YONGA_AG_IZ) await import(pathToFileURL(path.join(__dirname, "ag-izleyici.mjs")).href);
  await import(pathToFileURL(path.join(__dirname, "..", "masaustu", "ana.mjs")).href);
  await app.whenReady();
  console.log("BASLADI " + JSON.stringify({ electron: process.versions.electron, chrome: process.versions.chrome }));
})().catch((h) => { console.log("HATA " + (h && h.stack || h)); app.exit(1); });
