// Ekran görüntüsü (Z7 E; Ayarlar → Hata Ayıklama, sadece bilgisayar): programın KENDİ penceresinin görüntüsü (webContents.capturePage:
// sadece sayfanın kendisi; masaüstü ya da başka pencere değil) panoya resim olarak kopyalanır ve sabit klasöre tarih adlı PNG olarak
// yazılır, "Klasörü aç" o klasörü açar. Üst çubuktaki düğme, Ayarlar'daki düğme ve Ctrl+Shift+S aynı yoldur.
// - Yol sabittir: veri klasörünün içinde "ekran-goruntuleri". Sayfadan yol, ad ya da içerik alınmaz (istekler parametresizdir).
// - Dosya hiçbir yere gönderilmez. Klasör .json olmadığı için yedeğe girmez (yedek-ortak.js DOSYA_ADI / yedeklenirMi).
// - İki istek de sadece programın kendi penceresindeki kendi sayfasından kabul edilir (izinli = ana.mjs gonderenBizMi); telefonun
//   (tarayıcı + sunucu bağlantısı) bu yola hiç erişimi yoktur, sunucuda karşılığı yoktur.
// - Klasör bir bağlantıysa (symlink/junction) kullanılmaz: yazma başka yere yönlenmesin.
import fs from "node:fs";
import path from "node:path";

export const KLASOR_ADI = "ekran-goruntuleri";
const iki = (n) => String(n).padStart(2, "0");

export function ekranKlasoru(veri) {
  if (typeof veri !== "string" || !veri) throw new Error("veri klasörü yok"); // dil-tr: günlüğe giden iç söz
  const k = path.join(veri, KLASOR_ADI);
  fs.mkdirSync(k, { recursive: true });
  const s = fs.lstatSync(k);
  if (s.isSymbolicLink() || !s.isDirectory()) throw new Error("klasör bağlantı ya da dosya"); // dil-tr: günlüğe giden iç söz
  return k;
}

// Ad: yongastream-ekran-YYYYAAGG-SSDDss.png (aynı saniyede ikincisi -2, -3 …); var olan dosyanın üstüne yazılmaz. Dönüş: yazılan dosyanın adı
async function yakala(webContents) {
  const resim = await webContents.capturePage();
  if (!resim || resim.isEmpty()) throw new Error("görüntü boş"); // dil-tr: günlüğe giden iç söz
  return resim;
}
export async function ekranGoruntusuKaydet(webContents, veri, z = new Date(), resim = null) {
  resim = resim || await yakala(webContents);
  const png = resim.toPNG(), k = ekranKlasoru(veri);
  const kok = `yongastream-ekran-${z.getFullYear()}${iki(z.getMonth() + 1)}${iki(z.getDate())}-${iki(z.getHours())}${iki(z.getMinutes())}${iki(z.getSeconds())}`;
  for (let i = 1; i < 100; i++) {
    const ad = kok + (i > 1 ? "-" + i : "") + ".png";
    try { fs.writeFileSync(path.join(k, ad), png, { flag: "wx" }); return ad; } catch (h) { if (h.code !== "EEXIST") throw h; }
  }
  throw new Error("ad bulunamadı"); // dil-tr: günlüğe giden iç söz
}

// Panoya PNG olarak koyar. Electron 45'te clipboard web'deki gibidir (writeImage yok): ClipboardItem + söz döndüren write.
export const panoyaYaz = ({ clipboard, ClipboardItem }) => (png) => clipboard.write([new ClipboardItem({ "image/png": new Blob([png], { type: "image/png" }) })]);

// IPC: "ekran-goruntusu-al" → "tamam" (panoda ve klasörde) | "pano" (klasöre yazılamadı) | "dosya" (panoya kopyalanamadı) | "hata";
// "ekran-goruntusu-klasor" → klasör açıldıysa true. pano: panoyaYaz(…) (denemede taklit panoyla).
export function ekranGoruntusuKur({ ipcMain, shell, pano, pencere, izinli, veri, gunlugeYaz }) {
  const yaz = (soz, h) => gunlugeYaz("hata", soz, h && (h.code || h.message));
  ipcMain.handle("ekran-goruntusu-al", async (e) => {
    const p = pencere();
    if (!izinli(e) || !p || p.isDestroyed()) return "hata";
    let resim;
    try { resim = await yakala(p.webContents); } catch (h) { yaz("Ekran görüntüsü alınamadı", h); return "hata"; } // dil-tr
    let panoda = false, dosyada = false;
    try { await pano(resim.toPNG()); panoda = true; } catch (h) { yaz("Ekran görüntüsü panoya kopyalanamadı", h); } // dil-tr
    try { await ekranGoruntusuKaydet(p.webContents, veri(), new Date(), resim); dosyada = true; } catch (h) { yaz("Ekran görüntüsü kaydedilemedi", h); } // dil-tr
    return panoda ? (dosyada ? "tamam" : "pano") : dosyada ? "dosya" : "hata";
  });
  ipcMain.handle("ekran-goruntusu-klasor", async (e) => {
    if (!izinli(e)) return false;
    try { return (await shell.openPath(ekranKlasoru(veri()))) === ""; } catch { return false; }
  });
}
