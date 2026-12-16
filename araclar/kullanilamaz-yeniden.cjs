// "Program kullanılamaz" penceresinde "Yeniden başlat" gerçekten donmuş pencerede (HG 3. parça inceleme): hata-gunlugu-denetim.mjs başlatır.
// İlk kopya: gizli bir pencerenin sayfası sonsuz döngüde donar, uyarı penceresi açılır, "Yeniden başlat"a sayfanın içinden basılır.
// Program takılmadan kapanmalı ve kendini yeniden açmalı; yeni kopya tek kopya kilidini alabilmeli (eskisi gerçekten kapandı).
// Geçici veri klasörü ve profil; kullanıcının programı açılmaz. Sonuçlar KL_CIKTI klasörüne (ilk.json, ikinci.json).
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow } = require("electron");

const KLASOR = process.env.KL_CIKTI;
if (process.env.KOPYA_PROFIL) app.setPath("userData", process.env.KOPYA_PROFIL);
app.disableHardwareAcceleration();
const ikinci = process.argv.includes("--ikinci");
const kilit = app.requestSingleInstanceLock();
const yaz = (ad, o) => fs.writeFileSync(path.join(KLASOR, ad), JSON.stringify(o));
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
if (ikinci) { yaz("ikinci.json", { kilit, t: Date.now() }); app.exit(0); }
else app.whenReady().then(async () => {
  const s = { kilit, adim: "" };
  try {
    const dil = await import(pathToFileURL(path.join(__dirname, "..", "sunucu", "dil.js")).href);
    const km = await import(pathToFileURL(path.join(__dirname, "..", "masaustu", "kullanilamaz.mjs")).href);
    let cikiliyor = false;
    const args = process.argv.slice(1).concat(["--ikinci"]);
    const k = km.kullanilamazKur({ veri: () => process.env.YONGA_VERI, T: (a, d) => dil.T("tr", a, d), dil: () => "tr", gizli: true, donmaMs: 300, yoklamaMs: 800,
      cikiliyor: () => cikiliyor, kaydet: async () => "hata",
      yenidenBaslat: () => { cikiliyor = true; if (process.env.KL_ESKI) { app.relaunch({ args }); app.quit(); } else km.yenidenBaslat(app, { args }); } });
    app.on("window-all-closed", () => {});
    const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
    await w.loadURL("about:blank");
    k.izle(w);
    w.webContents.executeJavaScript("for (;;) {}").catch(() => {});
    await uyu(300); w.webContents.emit("unresponsive"); s.adim = "donduruldu";
    for (let i = 0; i < 60 && !(k.acikMi() && !k.pencere().webContents.isLoading()); i++) await uyu(100);
    await uyu(500);
    s.acildi = k.acikMi(); s.adim = "uyarı açıldı";
    s.tikla = Date.now(); yaz("ilk.json", s);
    await k.pencere().webContents.executeJavaScript(`document.getElementById("yeniden").click(); true`).catch(() => {});
  } catch (h) { s.hata = String(h && h.stack || h); yaz("ilk.json", s); app.exit(3); }
});
