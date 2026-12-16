// Görsel karşılaştırmanın Electron yarısı (npm run gorsel-denetim başlatır; kendi başına çalıştırılmaz).
// İki klasördeki aynı adlı PNG'leri Electron'un kendi resim aracıyla (nativeImage; paket yok) piksel piksel karşılaştırır.
// Ortam: GORSEL_ONAYLI, GORSEL_YENI, GORSEL_FARK (fark görüntülerinin klasörü), GORSEL_CIKTI (sonuç JSON).
// Fark sayılan piksel: herhangi bir kanalı ESIK'ten fazla değişen. Görüntünün ORAN'ından fazlası değiştiyse "değişti".
// Fark görüntüsü: yeni görüntü soluk, değişen pikseller parlak pembe (tasarım jetonu değil; araç çıktısı, arayüze girmez).
const { app, nativeImage } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const ESIK = 24, ORAN = 0.002;
const [ONAYLI, YENI, FARK, CIKTI] = ["GORSEL_ONAYLI", "GORSEL_YENI", "GORSEL_FARK", "GORSEL_CIKTI"].map((a) => process.env[a]);
app.disableHardwareAcceleration();
app.whenReady().then(() => {
  const sonuc = { degisen: [], yeni: [], kayip: [], ayni: 0 };
  try {
    fs.mkdirSync(FARK, { recursive: true });
    const onayli = new Set(fs.readdirSync(ONAYLI).filter((a) => a.endsWith(".png")));
    const yeni = fs.readdirSync(YENI).filter((a) => a.endsWith(".png"));
    for (const ad of yeni) {
      if (!onayli.has(ad)) { sonuc.yeni.push(ad); continue; }
      onayli.delete(ad);
      const a = nativeImage.createFromPath(path.join(ONAYLI, ad)), b = nativeImage.createFromPath(path.join(YENI, ad));
      const sa = a.getSize(), sb = b.getSize();
      if (sa.width !== sb.width || sa.height !== sb.height) { sonuc.degisen.push({ ad, oran: 1, bilgi: `boyut ${sa.width}×${sa.height} → ${sb.width}×${sb.height}` }); fs.copyFileSync(path.join(YENI, ad), path.join(FARK, ad)); continue; }
      const ba = a.toBitmap(), bb = b.toBitmap(), f = Buffer.from(bb);
      let n = 0;
      for (let i = 0; i < bb.length; i += 4) {
        const d = Math.max(Math.abs(ba[i] - bb[i]), Math.abs(ba[i + 1] - bb[i + 1]), Math.abs(ba[i + 2] - bb[i + 2]));
        if (d > ESIK) { n++; f[i] = 255; f[i + 1] = 0; f[i + 2] = 255; f[i + 3] = 255; }   // BGRA: pembe
        else { f[i] = f[i] >> 2; f[i + 1] = f[i + 1] >> 2; f[i + 2] = f[i + 2] >> 2; }
      }
      const oran = n / (bb.length / 4);
      if (oran > ORAN) {
        sonuc.degisen.push({ ad, oran });
        fs.writeFileSync(path.join(FARK, ad), nativeImage.createFromBitmap(f, { width: sb.width, height: sb.height }).toPNG());
      } else sonuc.ayni++;
    }
    sonuc.kayip = [...onayli];
  } catch (h) { sonuc.hata = String(h && h.stack || h); }
  fs.writeFileSync(CIKTI, JSON.stringify(sonuc));
  app.exit(0);
});
