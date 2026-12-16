// yongastream · hata günlüğü denemeleri (HG 1. parça) · guvenlik-denetim.mjs çağırır (kendi başına: node araclar/hata-gunlugu-denetim.mjs)
// Kopya ortamda, kullanıcının programına ve verisine dokunmadan:
//   A) Sunucu: geçici veri klasöründe gerçek sunucu açılır; bilerek yakalanmamış hata ve reddedilen söz üretilir → günlükte taraf,
//      zaman ve izle görünür; süresi dolan ve 20 MB sınırını aşan eski parçalar silinir; sunucu sert kapatılıp yeniden açılınca kayıtlar
//      durur ve "düzgün kapanmadı" yazılır; düzgün kapanışta "açık" işareti kalkar.
//   B) Arayüz: kopya ortamda (kuru kip, sahte OBS) Electron'un gizli penceresi bilgisayar ve telefon görünümünü açar, yakalayıcıyı
//      (arayuz/js/hata-yakalayici.js) yükler, bilerek sayfa hatası, reddedilen söz ve konsol hatası üretir → günlükte iki taraf da
//      iz (açılan bölüm, basılan düğme) ve ortamla görünür.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { kopyaOrtamAc, electronCalistir } from "./kopya-ortam.mjs";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUNUCU = path.join(KOK, "sunucu");
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const MB = 1024 * 1024;

// Sunucuyu ayrı süreçte açar; betik sunucu açıldıktan sonra çalışır. Döner: { cocuk, cikti(), bekle(yazi, ms), kapandi }
function sunucuCalistir(VERI, betik) {
  const kod = `const s = await import(${JSON.stringify(pathToFileURL(path.join(SUNUCU, "sunucu.js")).href)}); await s.hazir; console.log("HG-HAZIR");\n${betik}`;
  const env = { ...process.env, YONGA_VERI: VERI, YONGA_KURU: "1", YONGA_YEREL: crypto.randomBytes(32).toString("hex") };
  delete env.OBS_SIFRE;
  const cocuk = spawn(process.execPath, ["--input-type=module", "-e", kod], { cwd: SUNUCU, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let yazi = "";
  const o = { cocuk, kapandi: false, cikti: () => yazi };
  for (const a of [cocuk.stdout, cocuk.stderr]) a.on("data", (d) => { yazi += d; });
  const bitti = new Promise((c) => cocuk.on("exit", () => { o.kapandi = true; c(); }));
  o.bekle = async (aranan, ms = 20000) => { for (let t = 0; t < ms && !o.kapandi; t += 100) { if (yazi.includes(aranan)) return true; await uyu(100); } return yazi.includes(aranan); };
  o.sertKapat = async () => { try { cocuk.kill(); } catch { /* zaten kapalı */ } await Promise.race([bitti, uyu(5000)]); };
  o.bitmesiniBekle = () => Promise.race([bitti, uyu(8000)]);
  return o;
}

export async function gunlukSunucuDenemeleri({ sonuc, baslik, PORT = 18787, HPORT = 18788 }) {
  baslik("10b. Hata günlüğü: sunucu, kalıcılık, boyut sınırı (HG)");
  const VERI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-hg-"));
  const G = path.join(VERI, "gunluk");
  let s1 = null, s2 = null;
  try {
    fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HPORT, obsOtomatik: false, obsAdres: "ws://127.0.0.1:1", obsSifre: "", obsBirlikteAc: false }));
    fs.mkdirSync(G);
    // Eski parçalar: biri 10 gün önce (süresi dolmuş), üçü 8'er MB (toplam 24 MB > 20 MB: en eskisi silinmeli)
    const simdi = Date.now() / 1000;
    const eski = path.join(G, "kayit-20000101-000000.log");
    fs.writeFileSync(eski, "eski\n"); fs.utimesSync(eski, simdi - 10 * 86400, simdi - 10 * 86400);
    const buyuk = [3, 2, 1].map((saat) => {
      const y = path.join(G, `kayit-2000020${saat}-000000.log`);
      fs.writeFileSync(y, Buffer.alloc(8 * MB, 0x2e)); fs.utimesSync(y, simdi - saat * 3600, simdi - saat * 3600);
      return y;
    });

    // 1. açılış: bilerek yakalanmamış hata ve reddedilen söz; sonra sert kapatma (düzgün kapanmadı)
    s1 = sunucuCalistir(VERI, `setTimeout(() => { throw new Error("HG-yakalanmamis-hata"); }, 100);
setTimeout(() => { Promise.reject(new Error("HG-reddedilen-soz")); }, 200);
setTimeout(() => console.log("HG-BITTI"), 700);`);
    const a1 = await s1.bekle("HG-BITTI");
    if (!a1) return sonuc("Sunucu açıldı", false, s1.cikti().slice(-800));
    const log1 = fs.readFileSync(path.join(VERI, "kayit.log"), "utf8").split("\n");
    const y1 = log1.find((l) => l.includes("HG-yakalanmamis-hata")) || "", y2 = log1.find((l) => l.includes("HG-reddedilen-soz")) || "";
    sonuc("Sunucunun yakalanmamış hatası günlükte: taraf, zaman, iz", /^\d{4}-\d\d-\d\dT[\d:.]+Z \[hata\] \[sunucu\] Beklenmeyen hata – /.test(y1) && / ¦ iz: .+/.test(y1), y1.slice(0, 200));
    sonuc("Sunucunun reddedilen sözü günlükte: taraf, zaman, iz", /\[hata\] \[sunucu\] Reddedilen söz \(yakalanmamış\) – /.test(y2) && / ¦ iz: .+/.test(y2), y2.slice(0, 200));
    sonuc("Hata yığınındaki yolda Windows kullanıcı adı yok", !!y1 && !new RegExp("\\\\Users\\\\" + os.userInfo().username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\\\", "i").test(y1), y1.slice(0, 160));
    sonuc("Süresi dolan eski parça silinir (7 gün)", !fs.existsSync(eski), fs.readdirSync(G).join(",") + " " + (fs.existsSync(eski) ? fs.statSync(eski).mtime.toISOString() : ""));
    sonuc("Toplam 20 MB'ı aşınca en eski parça silinir", !fs.existsSync(buyuk[0]) && fs.existsSync(buyuk[1]) && fs.existsSync(buyuk[2]));
    sonuc("Program açıkken 'açık' işareti var", fs.existsSync(path.join(G, "acik.json")));
    await s1.sertKapat();

    // 2. açılış: kayıtlar duruyor, "düzgün kapanmadı" yazılır; sonra düzgün kapanış
    s2 = sunucuCalistir(VERI, `setTimeout(() => process.exit(0), 500);`);
    const a2 = await s2.bekle("HG-HAZIR");
    await s2.bitmesiniBekle();
    const log2 = fs.readFileSync(path.join(VERI, "kayit.log"), "utf8");
    sonuc("Program kapatılıp açılınca kayıtlar duruyor", a2 && log2.includes("HG-yakalanmamis-hata") && log2.includes("HG-reddedilen-soz"));
    sonuc("Sert kapanma sonraki açılışta günlüğe düşer", /\[uyari\] \[sunucu\] \[gunluk\] Program geçen sefer düzgün kapanmadı/.test(log2));
    sonuc("Düzgün kapanışta 'açık' işareti kalkar", s2.kapandi && !fs.existsSync(path.join(G, "acik.json")));
  } catch (h) {
    sonuc("Hata günlüğü sunucu denemesi", false, h && h.stack || String(h));
  } finally {
    for (const s of [s1, s2]) if (s && !s.kapandi) await s.sertKapat();
    for (let i = 0; i < 10; i++) { try { fs.rmSync(VERI, { recursive: true, force: true }); break; } catch { await uyu(300); } }
  }
}

export async function gunlukPencereDenemeleri({ sonuc, baslik }) {
  baslik("10c. Hata günlüğü: arayüz yakalayıcısı, bilgisayar ve telefon (HG)");
  let electronVar = true;
  try { await import("electron"); } catch { electronVar = false; }
  if (!electronVar) return sonuc("Arayüz yakalayıcısı", null, "Electron yok, atlandı");
  const o = await kopyaOrtamAc({ onek: "yonga-hg-pencere-", cihazAdi: "HG Telefonu" });
  if (o.hata) { if (o.temizle) o.temizle(); return sonuc("Kopya ortam açıldı", false, o.hata.slice(0, 300)); }
  try {
    const CIKTI = path.join(o.GECICI, "hg-sonuc.json");
    const r = electronCalistir("araclar/hata-gunlugu-pencere.cjs", { ...o.pencereOrtami, HG_CIKTI: CIKTI }, 180000);
    const sn = await r;
    let s = null; try { s = JSON.parse(fs.readFileSync(CIKTI, "utf8")); } catch { /* yok */ }
    if (!s) return sonuc("Pencere denemesi çalıştı", false, String(sn && (sn.stderr || sn.stdout) || "").slice(-600));
    if (s.hata) sonuc("Pencere denemesi hatasız bitti", false, s.hata.slice(0, 400));
    await uyu(300);
    const log = (() => { try { return fs.readFileSync(path.join(o.VERI, "kayit.log"), "utf8").split("\n"); } catch { return []; } })();
    for (const [cihaz, ek, taraf] of [["bilgisayar", "pc", "arayuz-bilgisayar"], ["telefon", "tel", "arayuz-cihaz"]]) {
      const a = s.adimlar.find((x) => x.ad === cihaz);
      if (!a || a.ok === null) { sonuc(`Arayüz (${cihaz})`, null, "açılamadı / ev ağı adresi yok, atlandı"); continue; }
      if (!a.ok) { sonuc(`Arayüz (${cihaz}) açıldı`, false, a.bilgi); continue; }
      const bul = (p) => log.find((l) => l.includes(p)) || "";
      const sh = bul(`HG-${ek}-sayfa-hatasi`), so = bul(`HG-${ek}-soz`), ko = bul(`HG-${ek}-konsol`);
      sonuc(`Arayüzün sayfa hatası günlükte (${cihaz}): taraf, yer, iz, ortam`, sh.includes(`[hata] [${taraf}] Sayfa hatası – `) && sh.includes("@ ") &&
        /¦ iz: .*bolum:ayar.*dugme:HG-dugme/.test(sh) && sh.includes("cihaz=" + (cihaz === "telefon" ? "telefon" : "bilgisayar")), sh.slice(0, 260));
      sonuc(`Arayüzün reddedilen sözü günlükte (${cihaz})`, so.includes(`[hata] [${taraf}] Reddedilen söz – `), so.slice(0, 200));
      sonuc(`Arayüzün konsol hatası günlükte (${cihaz})`, ko.includes(`[hata] [${taraf}] Konsol hatası – `), ko.slice(0, 200));
      if (cihaz === "bilgisayar") {
        // HG 2. parça: sessiz arayüz sorunları (bilerek geri getirildi)
        const olay = (ad) => log.find((l) => l.includes(`[${taraf}] ${ad}`)) || "";
        sonuc("Sessiz sorun: aynı pencere iki kez açık günlükte", !!olay("Aynı pencere iki kez açık") && !olay("Aynı pencere iki kez açık").includes("HG-cift"), s.sessiz === true ? "" : String(s.sessiz));
        sonuc("Sessiz sorun: kapanmayan karartma günlükte", !!olay("Kapanmayan karartma"));
        sonuc("Sessiz sorun: hata yalıtımına düşen bölüm günlükte", olay("Bölüm hata yalıtımına düştü").includes("HG-bolum"));
        sonuc("Sessiz sorun: donan arayüz günlükte", /Arayüz dondu – .*\d sn/.test(olay("Arayüz dondu")), olay("Arayüz dondu").slice(0, 160));
      }
    }
  } catch (h) {
    sonuc("Arayüz yakalayıcısı denemesi", false, h && h.stack || String(h));
  } finally { o.temizle(); }
}

// HG 3. parça: "program kullanılamaz" penceresi (masaustu/kullanilamaz.mjs). Geçici veri klasörü ve profil; kullanıcının programı açılmaz.
const KL_ADLAR = {
  cokmeAcildi: "Pencere süreci bilerek çökertilince kullanılamaz penceresi açılıyor (sade söz)", motorCss: "Pencere motorun stilleriyle çiziliyor",
  yazilar: "Başlık ve iki düğme dil motorundan", guvenli: "Sayfada Node yok; sadece dört sabit iş açık", ayarlar: "Ana pencereyle aynı güvenlik ayarları, programın üstünde",
  isaretSilindi: "Pencere görününce sonraki açılış işareti siliniyor", gunlukte: "Açılması günlüğe yazılıyor", gezinmeYok: "Başka adrese gidemiyor, yeni pencere açamıyor",
  sorunBildir: "Sorun bildir: rapor kaydediliyor, süzülmüş (şifre yok)", yenidenBaslat: "Yeniden başlat çalışıyor (kuru)", kapandi: "Kapanınca program haberdar",
  kapiDolu: "Dolu kapı: neden ve kapı numarası pencerede, dokuz dilde sığıyor", kapiKapandi: "Dolu kapı penceresi kapanınca program haberdar",
  donmaAcildi: "Gerçekten donan sayfada pencere açılıyor", donmaKapandi: "Program kendine gelince pencere kapanıyor", kisaTakilmaSessiz: "Kısa takılma pencere açmıyor",
  birakilanSessiz: "Bilerek kapatılan pencere çökme sayılmıyor", sonrakiAcilis: "Pencere açılamadıysa sonraki açılışta \"geçen sefer\" bilgisi (Kapat düğmesiyle)",
  sahteDonmaSessiz: "Sayfa aslında cevap veriyorsa (uykudan uyanma) pencere açılmıyor", kapanirkenSessiz: "Program kapanırken öldürülen pencere uyarı açmıyor",
  turkceYol: "Türkçe karakterli klasörde düğmeler çalışıyor",
  sonrakiKapat: "Geçen sefer penceresinde Kapat yeniden başlatmıyor", isaretYokSessiz: "İşaret yoksa açılışta pencere yok", yabanciRed: "Başka pencereden gelen istek reddediliyor",
};
export async function kullanilamazDenemeleri({ sonuc, baslik }) {
  baslik("10e. Program kullanılamaz penceresi (HG 3. parça)");
  let electronVar = true;
  try { await import("electron"); } catch { electronVar = false; }
  if (!electronVar) return sonuc("Kullanılamaz penceresi", null, "Electron yok, atlandı");
  const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-kullanilamaz-"));
  try {
    const CIKTI = path.join(GECICI, "sonuc.json");
    const sn = await electronCalistir("araclar/kullanilamaz-pencere.cjs", { YONGA_VERI: path.join(GECICI, "veri"), YONGA_KURU: "1", KOPYA_PROFIL: path.join(GECICI, "profil"), KL_CIKTI: CIKTI }, 120000);
    let s = null; try { s = JSON.parse(fs.readFileSync(CIKTI, "utf8")); } catch { /* yok */ }
    if (!s) return sonuc("Kullanılamaz denemesi çalıştı", false, String(sn && (sn.stderr || sn.stdout) || "").slice(-600));
    if (s.hata) sonuc("Kullanılamaz denemesi hatasız bitti", false, s.hata.slice(0, 400));
    for (const [a, ad] of Object.entries(KL_ADLAR)) { const x = s.adimlar[a]; sonuc(ad, !!x && x.ok, x ? x.bilgi : "çalışmadı"); }
    // Gerçekten donmuş (sonsuz döngü) pencerede "Yeniden başlat": ilk kopya takılmadan kapanır, yeni kopya açılır ve tek kopya kilidini alır
    const YK = path.join(GECICI, "yeniden"); fs.mkdirSync(YK);
    const yr = await electronCalistir("araclar/kullanilamaz-yeniden.cjs", { YONGA_VERI: path.join(YK, "veri"), KOPYA_PROFIL: path.join(YK, "profil"), KL_CIKTI: YK }, 30000);
    let ilk = null, ikinci = null;
    for (let i = 0; i < 150 && !ikinci; i++) { try { ikinci = JSON.parse(fs.readFileSync(path.join(YK, "ikinci.json"), "utf8")); } catch { await uyu(100); } }
    try { ilk = JSON.parse(fs.readFileSync(path.join(YK, "ilk.json"), "utf8")); } catch { /* yok */ }
    sonuc("Gerçekten donmuş pencerede Yeniden başlat: program takılmadan kapanıyor", !!ilk && ilk.acildi && !ilk.hata && yr.status === 0 && !yr.error, JSON.stringify({ ilk, cikis: yr.status, hata: yr.error && yr.error.code }).slice(0, 300));
    sonuc("Yeniden başlatınca yeni kopya açılıyor ve tek kopya kilidini alıyor", !!ikinci && ikinci.kilit === true, JSON.stringify(ikinci));
  } finally { try { fs.rmSync(GECICI, { recursive: true, force: true }); } catch { /* önemsiz */ } }
}


// Kendi başına: node araclar/hata-gunlugu-denetim.mjs
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0;
  const sonuc = (ad, g, a) => { if (g === false) kaldi++; console.log(`  ${g === null ? "–" : g ? "✓" : "✗"} ${ad}${a && g !== true ? "  (" + a + ")" : ""}`); };
  const baslik = (ad) => console.log("\n" + ad);
  const PORT = Number(process.env.YONGA_DENEME_PORT) || 18787;
  await gunlukSunucuDenemeleri({ sonuc, baslik, PORT, HPORT: PORT + 1 });
  await gunlukPencereDenemeleri({ sonuc, baslik });
  await kullanilamazDenemeleri({ sonuc, baslik });
  console.log(kaldi ? `\n${kaldi} madde KALDI` : "\nHepsi geçti");
  process.exit(kaldi ? 1 : 0);
}
