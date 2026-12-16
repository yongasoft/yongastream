// yongastream · araclar/sahne-onay-sesi.mjs · mevcut/sahne_onay.wav sesini kodla üretir (karar 10.12: kaynağı kanıtlanamayan eski ses yerine).
// Ses tamamen bu betikten çıkar: hazır ses parçası yok, paket yok. Kısa, iki notalı onay sesi: 0,42 sn, tek kanal, 44 100 Hz, 16 bit PCM.
// Her çalıştırmada bayt bayt aynı dosya çıkar (rastgelelik yok). Çalıştırma: node araclar/sahne-onay-sesi.mjs [çıktı yolu]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HZ = 44100, SURE = 0.42, KAZANC = 0.32;
// İki nota (La5 → Mi6, beşli aralık); ikincisi birinciden biraz sonra başlar, ikisi de yumuşak girer ve sönerek biter
const NOTALAR = [
  { f: 880, bas: 0, sure: 0.22 },
  { f: 1318.51, bas: 0.12, sure: 0.30 },
];

function ornek(t) {
  let x = 0;
  for (const n of NOTALAR) {
    const u = t - n.bas;
    if (u < 0 || u > n.sure) continue;
    const giris = Math.min(1, u / 0.008); // 8 ms yumuşak giriş (tık sesi olmasın)
    const sonme = Math.exp(-u * 9) * Math.min(1, (n.sure - u) / 0.03); // üstel sönme + son 30 ms'de sıfıra iniş
    const ton = Math.sin(2 * Math.PI * n.f * u) + 0.18 * Math.sin(2 * Math.PI * n.f * 2 * u); // temel + hafif üst ses
    x += giris * sonme * ton;
  }
  return x;
}

export function sahneOnaySesi() {
  const n = Math.round(HZ * SURE), veri = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, ornek(i / HZ) * KAZANC));
    veri.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const b = Buffer.alloc(44);
  b.write("RIFF", 0, "ascii"); b.writeUInt32LE(36 + veri.length, 4); b.write("WAVE", 8, "ascii");
  b.write("fmt ", 12, "ascii"); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36, "ascii"); b.writeUInt32LE(veri.length, 40);
  return Buffer.concat([b, veri]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hedef = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "mevcut", "sahne_onay.wav");
  fs.writeFileSync(hedef, sahneOnaySesi());
  console.log("Yazıldı:", hedef);
}
