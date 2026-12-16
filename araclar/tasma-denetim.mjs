// Taşma denetimi (npm run tasma-denetim): ölçek motoru (TASARIM.md 3a) her boyda sığıyor mu, kendi kendine yoklar.
// Çalıştırma: npm run tasma-denetim            (ekran görüntüleriyle: npm run tasma-denetim -- --resim <klasör>)
// Başka dilde ölçmek: npm run tasma-denetim -- --dil de   (arayuz/dil/ içindeki kodlar; verilmezse tr)
//
// Düzenek kopya-ortam.mjs (tiklama-denetim ile ortak): programın sunucusu Electron olmadan, AYRI bir kopya olarak başlar; kullanıcının programına
// ve verisine dokunmaz (geçici klasör, sonunda silinir; portlar 18787/18788; kuru kip: gerçek tuş/fare yok). Gerçek OBS yerine sahte OBS
// (sahte-obs.mjs, port 18789) bağlanır: Mikser ve OBS bölümü dolu taranır. Pencere tarafının ortak düzeneği pencere-ortak.cjs.
// Electron'un gizli penceresi (tasma-pencere.cjs) arayüzü iki kez açar: bilgisayar (yerel) ve telefon (şifreli, ev ağı adresinden;
// dokunmatik ekran taklidiyle). Her bölüm, Düzenleyici bölümü, Ayarlar sekmesi ve birkaç açılan pencere (Panel merkezi, düğme
// ayarı) şu birleşimlerde taranır:
//   yazı boyutu Normal / Büyük / Çok büyük × genişlik 360 / 768 / 1366 (koyu tema, Orta köşe) ve en zor durumda
//   (Çok büyük, 360) açık/koyu tema × Keskin/Orta/Yuvarlak köşe.
// Taşma sayılan: sayfanın yana kayması; yazısı kutusundan dışarı çıkan ya da "…" olmadan kesilen öğe; kutusunun (ya da ekranın)
// dışına yarım çıkan öğe. Yana kaydırılan şeritler (overflow: auto) ve tamamen ekran dışındaki kapalı çekmeceler sayılmaz.
// Bölüm sağlığı da yoklanır (H. 0.5.2): "Bu bölüm açılamadı" işareti, kayda düşen hata, konsol hatası, OBS bağlıyken Mikser'in
// "OBS bağlı değil" demesi ya da OBS'in hiç bağlanmaması da KALDI sayılır.
// Sonuç: bulgular yer yer listelenir; bulgu varsa KALDI, çıkış kodu 1.
import fs from "node:fs";
import path from "node:path";
import { kopyaOrtamAc, electronCalistir, PORT, HTTPS_PORT } from "./kopya-ortam.mjs";

const arg = process.argv.slice(2);
// --hizli: sadece en zor birleşim (Çok büyük, 360 px), geliştirirken
const HIZLI = arg.includes("--hizli");
const RESIM = arg.includes("--resim") ? path.resolve(arg[arg.indexOf("--resim") + 1] || "tasma-resimleri") : "";
// --dil <kod>: arayüz o dilde açılıp ölçülür
const DIL = arg.includes("--dil") ? String(arg[arg.indexOf("--dil") + 1] || "").toLowerCase() : "tr";
if (!fs.existsSync(new URL(`../arayuz/dil/${DIL}.json`, import.meta.url))) { console.error(`Bilinmeyen dil: "${DIL}" (arayuz/dil/ içindeki kodlardan biri olmalı).`); process.exit(2); }
console.log(`Ölçülen dil: ${DIL}`);

// Geçici veri: varsayılan panel + uzun adlı bir cihaz ve makro (en kötü durum). Düzenek: kopya-ortam.mjs
const o = await kopyaOrtamAc({ onek: "yonga-tasma-", cihazAdi: "Taşma Denemesi Uzun Adlı Telefon", makrolar: [
  { id: "mkUzun", ad: "Çok uzun adlı bir makro: sahneyi değiştir ve müziği kıs", adimlar: [{ tur: "medya", tus: "oynat" }] },
],
// Pencereler paneli (iş kartı L): gerçek pencereler okunmaz; üç ekran (biri dikey), uzun adlı programlar, Başlat listesi
sahtePencereler: { monitorler: [{ ad: "DELL U2720Q Çok Uzun Monitör Adı", ana: true }, { ad: "Sağ ekran", dikey: true }, { ad: "Orta ekran" }], pencereler: [
  { exe: "cizim.exe", ad: "Çok Uzun Adlı Bir Çizim ve Fotoğraf Düzenleme Programı", ekran: 1, baslik: "x" }, { exe: "sohbet.exe", ad: "Sohbet", ekran: 1 },
  { exe: "tarayici.exe", ad: "Tarayıcı", ekran: 1 }, { exe: "muzik.exe", ad: "Müzik", ekran: 2 }, { exe: "kurgu.exe", ad: "Kurgu", ekran: 2 }] },
baslat: [{ id: "bNot", tur: "program", ad: "Not Defteri", yol: path.join(process.env.SystemRoot || "C:\\Windows", "System32", "notepad.exe") },
  { id: "bKlasor", tur: "klasor", ad: "Çok uzun adlı bir klasör: yayın kayıtları", yol: process.env.SystemRoot || "C:\\Windows" }] });
if (o.hata) { console.error(o.hata); process.exit(o.kod || 2); }
const obsBagli = o.obsBagli;
console.log(`Kopya sunucu açık (veri: ${o.VERI}, portlar ${PORT}/${HTTPS_PORT}; sahte OBS ${obsBagli ? "bağlı" : "BAĞLANMADI"}).`);

// ---------- Electron penceresi ----------
const cikti = path.join(o.GECICI, "tasma.json");
console.log("Gizli pencerede taranıyor (birkaç dakika sürer)…");
const e = await electronCalistir("araclar/tasma-pencere.cjs", { ...o.pencereOrtami,
  TASMA_CIKTI: cikti, TASMA_DIL: DIL, TASMA_HIZLI: HIZLI ? "1" : "", TASMA_RESIM: RESIM, TASMA_GORSEL: arg.includes("--gorsel") ? "1" : "" }, 900000);
let s = null; try { s = JSON.parse(fs.readFileSync(cikti, "utf8")); } catch { /* aşağıda */ }
if (!s) {
  let son = ""; try { son = fs.readFileSync(cikti + ".ilerleme", "utf8").split("\n").slice(-5).join("\n"); } catch { /* yok */ }
  console.error("Deneme penceresinden sonuç gelmedi (çıkış " + e.status + "): " + String(e.stderr || "").slice(-800) + "\nSon adımlar:\n" + son);
  process.exit(1);
}

// ---------- Rapor: aynı öğe aynı yerde birçok birleşimde taşıyorsa tek satır ----------
const grup = new Map();
for (const b of s.bulgular) {
  const k = `${b.cihaz} · ${b.yer} · ${b.oge} · ${b.neden}`;
  if (!grup.has(k)) grup.set(k, { ...b, birlesim: [] });
  grup.get(k).birlesim.push(b.birlesim + (b.fark ? ` (+${b.fark}px)` : ""));
}
for (const a of s.adimlar.filter((x) => !x.ok)) console.log(`  ✗ ${a.ad}${a.bilgi ? "  (" + a.bilgi + ")" : ""}`);
for (const a of s.adimlar.filter((x) => x.ok && (x.ad.startsWith("Dokunmatik panel") || x.ad.startsWith("Pencereler paneli")))) console.log(`  ✓ ${a.ad}${a.bilgi ? "  (" + a.bilgi + ")" : ""}`); // iş kartı E, L
console.log(`\nTaranan: ${s.taranan} sayfa görünümü (${s.birlesimSayisi} birleşim; cihazlar: ${s.cihazlar.join(", ")}).`);
if (s.hata) console.log("Pencere hatası: " + s.hata.split("\n")[0]);
if (HIZLI || s.hata) { try { console.log("Son adımlar:\n" + fs.readFileSync(cikti + ".ilerleme", "utf8").split("\n").slice(-8).join("\n")); } catch { /* yok */ } }
if (RESIM) console.log(`Ekran görüntüleri: ${RESIM}`);
const liste = [...grup.values()].sort((a, b) => (a.cihaz + a.yer).localeCompare(b.cihaz + b.yer));
if (liste.length) {
  console.log(`\nTaşma: ${liste.length} öğe\n`);
  for (const g of liste) {
    console.log(`  ${g.cihaz} · ${g.yer} · ${g.neden}\n      ${g.oge}${g.yazi ? `  "${g.yazi}"` : ""}\n      ${g.birlesim.slice(0, 6).join("; ")}${g.birlesim.length > 6 ? ` … (+${g.birlesim.length - 6})` : ""}`);
  }
}
if (!obsBagli) console.log("  ✗ Kopya sunucu sahte OBS'e bağlanmadı");
const kaldi = liste.length > 0 || !!s.hata || s.adimlar.some((x) => !x.ok) || !obsBagli;
console.log(kaldi ? "\nKALDI" : "\nGEÇTİ: taşma yok.");
process.exit(kaldi ? 1 : 0);
