// Görsel karşılaştırma bekçisi (npm run gorsel-denetim; Q, TASARIM.md 0c): onaylı ekranların "doğru hâl" görüntüleriyle bugünkü hâli karşılaştırır.
//   npm run gorsel-denetim               karşılaştır; istenmeden değişen ekran varsa KALDI + fark görüntüsü (gorsel-fark/)
//   npm run gorsel-denetim -- --yenile   bilerek yapılan değişiklikten sonra: bugünkü hâli onaylı görüntü yapar
// Ekranı açan altyapı taşma denetimininkidir (kopya sunucu, YONGA_KURU=1, 18787/18788, sahte OBS; kullanıcının programına dokunmaz):
// tasma-denetim --gorsel → Normal yazı, Keskin köşe, dört tema (koyu, OLED, gece, açık) × bilgisayar 1366 / telefon 360, her bölüm,
// Düzenleyici, Ayarlar sekmeleri ve açılan pencereler; hareketler durdurulur. Karşılaştırma Electron'un nativeImage'ıyla (paket yok).
// Onaylı görüntüler gorsel-onayli/ (git'e, pakete ve yedeğe girmez; .gitignore). İlk alınış "onaylanmadı" diye işaretlenir (ONAY.txt).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ONAYLI = path.join(KOK, "gorsel-onayli"), FARK = path.join(KOK, "gorsel-fark");
const YENILE = process.argv.includes("--yenile");
const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-gorsel-"));
const YENI = path.join(GECICI, "yeni");
process.on("exit", () => { try { fs.rmSync(GECICI, { recursive: true, force: true }); } catch { /* önemsiz */ } });

console.log("Ekranlar açılıp görüntüleri alınıyor (taşma denetimi altyapısı, birkaç dakika)…");
const t = spawnSync(process.execPath, [path.join(KOK, "araclar", "tasma-denetim.mjs"), "--gorsel", "--resim", YENI], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, windowsHide: true });
const resimler = fs.existsSync(YENI) ? fs.readdirSync(YENI).filter((a) => a.endsWith(".png")) : [];
if (!resimler.length) {
  console.log((t.stdout || "").slice(-1500) + (t.stderr || "").slice(-800));
  console.log("\nKALDI: hiç ekran görüntüsü alınamadı.");
  process.exit(1);
}
// Taşma bulgusu bu bekçinin işi değil (npm run tasma-denetim), sadece bilgi
if (t.status) console.log("Not: tasma altyapısı bulgu bildirdi (ayrıntı: npm run tasma-denetim).");

const ilk = !fs.existsSync(ONAYLI) || !fs.readdirSync(ONAYLI).some((a) => a.endsWith(".png"));
if (YENILE || ilk) {
  fs.rmSync(ONAYLI, { recursive: true, force: true });
  fs.mkdirSync(ONAYLI, { recursive: true });
  for (const a of resimler) fs.copyFileSync(path.join(YENI, a), path.join(ONAYLI, a));
  const tarih = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(ONAYLI, "ONAY.txt"), `${tarih}: ${resimler.length} görüntü ${ilk ? "ilk kez alındı" : "yenilendi (--yenile)"}. Onaylanmadı.\n` +
    "Ekranlara bakılıp beğenildiyse bu satırı \"onaylandı\" diye değiştir.\n");
  fs.rmSync(FARK, { recursive: true, force: true });
  console.log(`${ilk ? "İlk onaylı görüntüler alındı" : "Onaylı görüntüler yenilendi"}: ${resimler.length} (gorsel-onayli/; onaylanmadı).`);
  process.exit(0);
}

fs.rmSync(FARK, { recursive: true, force: true });
const ortam = { ...process.env }; delete ortam.ELECTRON_RUN_AS_NODE;
const cikti = path.join(GECICI, "sonuc.json");
const { default: electron } = await import("electron");
spawnSync(electron, [path.join(KOK, "araclar", "gorsel-karsilastir.cjs")], { windowsHide: true, timeout: 600000,
  env: { ...ortam, GORSEL_ONAYLI: ONAYLI, GORSEL_YENI: YENI, GORSEL_FARK: FARK, GORSEL_CIKTI: cikti } });
let s = null; try { s = JSON.parse(fs.readFileSync(cikti, "utf8")); } catch { /* aşağıda */ }
if (!s || s.hata) { console.log("KALDI: karşılaştırma çalışmadı. " + (s ? s.hata : "")); process.exit(1); }

console.log(`\nAynı: ${s.ayni} · değişen: ${s.degisen.length} · yeni ekran: ${s.yeni.length} · kaybolan ekran: ${s.kayip.length}`);
for (const d of s.degisen) console.log(`  değişti  ${d.ad}  (%${(d.oran * 100).toFixed(1)}${d.bilgi ? "; " + d.bilgi : ""})`);
for (const a of s.yeni) console.log(`  yeni     ${a}`);
for (const a of s.kayip) console.log(`  kayıp    ${a}`);
const kaldi = s.degisen.length || s.kayip.length;
if (kaldi) console.log(`\nFark görüntüleri: ${FARK} (pembe = değişen yer).\nBilerek yapılan değişiklikse: npm run gorsel-denetim -- --yenile`);
console.log(kaldi ? "\nKALDI" : "\nGEÇTİ: istenmeden değişen ekran yok.");
process.exit(kaldi ? 1 : 0);
