// Test botunun deneme penceresi (iş kartı KT, Parça 3; sunucu/test-botu-bilgisayar.js açtırır). Küçük, hep üstte bir pencere; programın kendi
// sunucusundaki tek sabit sayfayı (arayuz/test-penceresi.html) gösterir. Gelen tuşları sayfa sayar, ana süreç okur; kısa deneme sesini
// sayfa kısık çalar. Ön yükleme dosyası, yerel belirteç, ipcMain yetkisi yok; başka adrese gidemez, pencere açamaz. Yeri saklanmaz.
// Pencere kapanırsa ya da sayfa CEVAP_MS içinde cevap vermezse bekleyen iş null ile biter: deneme "sürüyor"da takılı kalmaz.
// goster: false (sadece denetim): pencere görünmez ve öne gelmez.
const CEVAP_MS = 10000; // sayfanın en uzun işi (deneme sesi) kendi içinde 5 sn ile sınırlı

export function testPenceresiKur({ BrowserWindow, adres, simge, zemin, anaPencere, goster = true }) {
  return async function ac(yazilar) {
    const w = new BrowserWindow({
      width: 520, height: 320, center: true, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true,
      show: false, icon: simge, backgroundColor: zemin, autoHideMenuBar: true, title: yazilar.baslik,
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, autoplayPolicy: "no-user-gesture-required", backgroundThrottling: false },
    });
    const acikMi = () => !w.isDestroyed();
    const kapat = () => { if (acikMi()) w.destroy(); const p = anaPencere && anaPencere(); if (goster && p && !p.isDestroyed() && p.isVisible()) p.focus(); };
    const sinirli = (is) => {
      let bitir = null, z = null;
      const son = new Promise((c) => { bitir = () => c(null); w.once("closed", bitir); z = setTimeout(bitir, CEVAP_MS); });
      return Promise.race([is, son]).finally(() => { clearTimeout(z); if (acikMi()) w.off("closed", bitir); });
    };
    const js = (kod) => (acikMi() ? sinirli(w.webContents.executeJavaScript(kod)) : Promise.resolve(null));
    try {
      w.removeMenu();
      w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      w.webContents.on("will-navigate", (e) => e.preventDefault());
      if ((await sinirli(w.loadURL(adres() + "test-penceresi.html").then(() => true))) !== true) throw new Error("sayfa yüklenmedi"); // dil-tr: rapora girmez
      await js(`testPenceresi.yazilar(${JSON.stringify(yazilar)})`);
      const oneAl = () => { if (!goster || !acikMi()) return; w.show(); w.moveTop(); w.focus(); w.webContents.focus(); };
      oneAl();
      const t = w.getNativeWindowHandle();
      return {
        no: String(t.readUInt32LE(0)), // alt 32 bit: sistem-windows-programlar.js ondekiPencereNo ile aynı biçim
        acikMi, oneAl, kapat,
        gelen: async () => (await js("testPenceresi.gelen()")) || { tuslar: [], yazi: "" }, // dil-tr: kod
        sesCal: async () => (await js("testPenceresi.sesCal()")) === true,
      };
    } catch (h) { kapat(); throw h; }
  };
}
