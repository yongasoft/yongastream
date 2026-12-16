// "OBS açılıyor…" göstergesi: program OBS'i başlatınca ("OBS'i birlikte aç", makro ya da başlat listesindeki "aç" adımı)
// bağlantı kurulana kadar bütün cihazlarda görünür; bağlanınca ya da SURE dolunca kalkar (dolunca "bağlanılamadı").
// Bağlantı durumu obs.js'in kendi "baglanti" olayından ve obs.bagli'den okunur (obs*.js değişmez).
import path from "node:path";
import { yayinla, gonder } from "./yayin.js";

const SURE = 60000;
let obsRef = null, bitis = 0, zaman = null;

function bitir(ok) {
  clearTimeout(zaman); zaman = null; bitis = 0;
  yayinla({ tip: "obsAciliyor", acik: false, ok });
}

export function obsAcilisKur(obs) {
  obsRef = obs;
  obs.on("baglanti", (d) => { if (d === "bagli" && bitis) bitir(true); });
}

export function obsAcilisBasladi() {
  if (!obsRef || obsRef.bagli) return;
  bitis = Date.now() + SURE;
  clearTimeout(zaman); zaman = setTimeout(() => bitir(false), SURE);
  yayinla({ tip: "obsAciliyor", acik: true, kalan: SURE });
}

// Yeni bağlanan cihaz: gösterge sürüyorsa kalan süreyle
export function obsAcilisGirdi(ws) {
  const k = bitis - Date.now();
  if (k > 0) gonder(ws, { tip: "obsAciliyor", acik: true, kalan: k });
}

// Açılan yol OBS mi (exe ya da Başlat menüsündeki kısayolu)
export function obsYoluMu(yol) {
  const ad = path.win32.basename(String(yol || "")).toLowerCase();
  return /^obs(64|32)?\.exe$/.test(ad) || /^obs studio.*\.lnk$/.test(ad);
}
