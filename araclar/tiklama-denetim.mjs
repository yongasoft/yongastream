// Tıklama bekçisi (npm run tiklama-denetim; HA kartı): ekranda kullanıcı gibi düğmelere basar, açılan pencereleri kapatır, takılan
// pencere / kilitlenen arayüz / konsol hatası / geç cevap arar. Diğer bekçiler görünüşe bakar; bu, basınca ne olduğuna bakar.
//   npm run tiklama-denetim                    tam: bilgisayar (360/1024/1366 × dört tema) ve telefon; çekirdek senaryolar + genel tarama
//   npm run tiklama-denetim -- --hizli         geliştirirken: tek genişlik, koyu tema, kısa tarama
//   npm run tiklama-denetim -- --senaryo [ad]  sadece elle yazılmış senaryolar (genel tarama yok); ad verilirse adı öyle başlayanlar (ör. Z-1);
//                                              virgülle birkaç ad (ör. E2-2t,YK-1t): sıra bağımlılığını göstermek için, tam turdaki sırayla
//   npm run tiklama-denetim -- --parca 2/4     tam tur (ya da --senaryo / --hizli ile seçilen) sırası bozulmadan 4 ardışık parçaya bölünür,
//                                              sadece 2. parça koşar (her parça taze kopya sunucuyla). Tam tur ~65 dk, 25 dk sınırına sığmaz:
//                                              --parca 1/4, 2/4, 3/4, 4/4 tek tek (aynı portlar: biri bitmeden öbürü başlamaz)
//                                              Süre sınırında kesilen koşu "BİTMEDİ: <koşmayan sayısı>" yazar ve KALDI sayılır.
//   npm run tiklama-denetim -- --boz kapanmayan   bekçinin kendisini dene: onay penceresinin Vazgeç'i bilerek bozulur → KALDI beklenir
//   npm run tiklama-denetim -- --boz sessiz       bildirimler susturulur: onayda uyarısız açık kalan pencere → KALDI beklenir
// Düzenek kopya-ortam.mjs (taşma denetimiyle ortak): ayrı veri klasörü, kuru çalışma (YONGA_KURU=1), sahte OBS, portlar 18787/18788/18789.
// Kullanıcının programına, verisine ve 8787/8788 portlarına dokunmaz; gerçek tuş/fare yok (girdi Chromium'un içine verilir).
// Senaryolar tiklama-senaryolar.cjs, genel tarama tiklama-tara.cjs, pencere tiklama-pencere.cjs.
import fs from "node:fs";
import path from "node:path";
import { kopyaOrtamAc, electronCalistir, KOK, PORT, HTTPS_PORT } from "./kopya-ortam.mjs";

const arg = process.argv.slice(2);
const HIZLI = arg.includes("--hizli"), SENARYO = arg.includes("--senaryo");
// --senaryo Z-1: sadece adı böyle başlayan senaryo(lar)
const SENARYO_AD = SENARYO && arg[arg.indexOf("--senaryo") + 1] && !arg[arg.indexOf("--senaryo") + 1].startsWith("--") ? arg[arg.indexOf("--senaryo") + 1] : "";
const PARCA = arg.includes("--parca") ? arg[arg.indexOf("--parca") + 1] || "" : "";
if (PARCA && !/^([1-9]\d*)\/([1-9]\d*)$/.test(PARCA) || PARCA && +PARCA.split("/")[0] > +PARCA.split("/")[1]) { console.error(`--parca i/n biçiminde olmalı (ör. --parca 1/3); verilen: "${PARCA}"`); process.exit(2); }
const BOZ = arg.includes("--boz") ? arg[arg.indexOf("--boz") + 1] || "kapanmayan" : "";
const t0 = Date.now();

// ---------- Hızlı kod taraması: başka dosyadaki genel işlevi gölgeleyen yerel işlev (Z-1'in hata ailesi) ----------
// Düzenleyici'de yerel "function yerlestir(yer)", motorun yerlestir(öğe, yer) işlevini gölgeliyordu: sürüklerken her harekette onay
// penceresi açıldı. Aynı adla yerel işlev yazmak bilerek yapılıyorsa satıra "golge-istisna" notu konur.
const golgeler = [];
{
  const dosyalar = ["arayuz/js", "arayuz/turkmorfizm", "arayuz/dil"].flatMap((d) => fs.readdirSync(path.join(KOK, d)).filter((f) => f.endsWith(".js")).map((f) => path.join(d, f)));
  const genel = new Map(), metin = new Map();
  for (const f of dosyalar) { const s = fs.readFileSync(path.join(KOK, f), "utf8"); metin.set(f, s); for (const m of s.matchAll(/^function ([A-Za-z_$][\w$]*)\s*\(/gm)) genel.set(m[1], f); }
  const yol = (f) => f.split(path.sep).join("/");
  for (const f of dosyalar) metin.get(f).split("\n").forEach((l, i) => {
    const m = l.match(/^\s+function ([A-Za-z_$][\w$]*)\s*\(/);
    if (m && genel.has(m[1]) && !l.includes("golge-istisna")) golgeler.push(`${yol(f)}:${i + 1} yerel "${m[1]}" işlevi ${yol(genel.get(m[1]))} içindeki genel ${m[1]}() işlevini gölgeliyor`);
  });
  // HG: iki dosyada aynı adlı genel değişken (ör. "var DENEME" iki dosyada): sonra yüklenen öncekini ezer
  const genelDegisken = new Map();
  for (const f of dosyalar) metin.get(f).split("\n").forEach((l, i) => {
    if (!l.startsWith("var ")) return;
    for (const m of l.matchAll(/(?:^var\s+|,\s*)([A-Za-z_$][\w$]*)\s*=(?!=)/g)) {
      const ad = m[1], once = genelDegisken.get(ad);
      if (once && once.f !== f && !l.includes("golge-istisna")) golgeler.push(`${yol(f)}:${i + 1} genel "${ad}" değişkeni ${yol(once.f)}:${once.i + 1} içindekiyle aynı adda (biri ötekini ezer)`);
      else if (!once) genelDegisken.set(ad, { f, i });
      if (genel.has(ad) && !l.includes("golge-istisna")) golgeler.push(`${yol(f)}:${i + 1} genel "${ad}" değişkeni ${yol(genel.get(ad))} içindeki ${ad}() işleviyle aynı adda`);
    }
  });
}

// Sahte pencere listesi (Pencereler paneli L-1t ve Programlar düğmesi): bilgisayarın gerçek pencereleri okunmaz
const o = await kopyaOrtamAc({ onek: "yonga-tiklama-", cihazAdi: "Tıklama Denemesi Telefonu", sahtePencereler: { monitorler: [{ ad: "Sol ekran", ana: true }, { ad: "Sağ ekran", dikey: true }],
  pencereler: [{ exe: "cizim.exe", ad: "Çizim", ekran: 1 }, { exe: "sohbet.exe", ad: "Sohbet", ekran: 1 }, { exe: "muzik.exe", ad: "Müzik", ekran: 2 }] },
  // Başlat listesinde bir öğe (Z7 B: Başlat paneli ve listedeki yolun görünmemesi); kuru çalışmada açma Windows'a gitmez
  baslat: [{ id: "tkBaslat1", tur: "program", ad: "Deneme programı", yol: process.execPath }] });
if (o.hata) { console.error(o.hata); process.exit(o.kod || 2); }
console.log(`Kopya sunucu açık (veri: ${o.VERI}, portlar ${PORT}/${HTTPS_PORT}; sahte OBS ${o.obsBagli ? "bağlı" : "BAĞLANMADI"}).`);
console.log(`Gizli pencerede düğmelere basılıyor${HIZLI ? " (hızlı)" : ""}${PARCA ? " — parça " + PARCA : ""}${BOZ ? " — bilerek bozuk: " + BOZ : ""} (birkaç dakika sürer)…`);
const cikti = path.join(o.GECICI, "tiklama.json");
const e = await electronCalistir("araclar/tiklama-pencere.cjs", { ...o.pencereOrtami,
  TIKLAMA_CIKTI: cikti, TIKLAMA_HIZLI: HIZLI ? "1" : "", TIKLAMA_SADECE_SENARYO: SENARYO ? "1" : "", TIKLAMA_SENARYO: SENARYO_AD, TIKLAMA_BOZ: BOZ, TIKLAMA_PARCA: PARCA }, 1600000);
let s = null; try { s = JSON.parse(fs.readFileSync(cikti, "utf8")); } catch { /* aşağıda */ }
const sonAdimlar = (n) => { try { return fs.readFileSync(cikti + ".ilerleme", "utf8").split("\n").slice(-n).join("\n"); } catch { return ""; } };
if (!s) {
  console.error("Deneme penceresinden sonuç gelmedi (çıkış " + e.status + "): " + String(e.stderr || "").slice(-800) + "\nSon adımlar:\n" + sonAdimlar(8));
  console.error("\nBİTMEDİ: kaç senaryonun koşmadığı bilinmiyor (pencere sonuç yazamadan kapandı)\nKALDI");
  process.exit(1);
}
const kotu = s.adimlar.filter((a) => !a.ok);
for (const g of golgeler) console.log("  ✗ gölgeleme: " + g);
for (const a of s.adimlar) console.log(`  ${a.ok ? "✓" : "✗"} ${a.ad}${a.bilgi ? "  (" + a.bilgi + ")" : ""}`);
if (s.bulgular.length) {
  console.log(`\nBulgular: ${s.bulgular.length}`);
  for (const b of s.bulgular) console.log(`  ✗ ${b.cihaz} · ${b.yer}\n      ${b.metin}${b.kez > 1 ? `  (${b.kez} kez)` : ""}`);
}
// Onaya basınca uyarı verip açık kalan, sonra Vazgeç ile kapanan pencereler doğru davranış (bulgu değil); yine de listelenir
if ((s.uyariliKalan || []).length) {
  console.log(`\nOnayda uyarı verip açık kalan, Vazgeç ile kapanan (doğru davranış): ${s.uyariliKalan.length}`);
  for (const u of s.uyariliKalan) console.log(`  · ${u.cihaz} · ${u.pencere}: "${u.uyari}"`);
}
if (s.hata) console.log("\nPencere hatası: " + s.hata.split("\n").slice(0, 3).join(" | ") + "\nSon adımlar:\n" + sonAdimlar(6));
if (!o.obsBagli) console.log("  ✗ Kopya sunucu sahte OBS'e bağlanmadı");
// Süre sınırında kesildiyse koşmayan birimler açıkça yazılır (sessizce kısa kalmasın; DT Parça D madde 7)
const kalan = s.plan && s.plan.kalan, bitmedi = !!kalan && (kalan.senaryo > 0 || kalan.tarama.length > 0);
if (bitmedi) console.log(`\nBİTMEDİ: ${kalan.senaryo} senaryo turu koşmadı${kalan.tarama.length ? " + genel tarama (" + kalan.tarama.join(", ") + ")" : ""}; planlanan ${s.plan.toplam}. Tur parçalara bölünerek koşulur: --parca 1/4 … 4/4 (parça yine sığmıyorsa daha çok parça)`);
const sn = Math.round((Date.now() - t0) / 1000);
console.log(`\nDenenen${PARCA ? " (parça " + PARCA + ")" : ""}: ${s.sayac.ekran} ekran (genel tarama), ${s.sayac.senaryo} senaryo turu, ${s.sayac.tiklama} tıklama, ${s.sayac.pencere} pencere/menü; süre ${Math.floor(sn / 60)} dk ${sn % 60} sn.`);
const kaldi = kotu.length > 0 || golgeler.length > 0 || s.bulgular.length > 0 || !!s.hata || !o.obsBagli || bitmedi;
console.log(kaldi ? "\nKALDI" : "\nGEÇTİ: basılan her şey cevap verdi, açılan her pencere kapandı.");
process.exit(kaldi ? 1 : 0);
