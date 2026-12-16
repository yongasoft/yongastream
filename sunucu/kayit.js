// yongastream · sunucu/kayit.js · Sürekli hata günlüğü (HG 1. parça; karar 9.12)
// Programın üç tarafı da buraya yazar: sunucu (bu süreç), program penceresinin ana süreci (masaustu/ana.mjs aynı süreçte çalışır)
// ve arayüz (bilgisayardaki pencere + bağlı her telefon/tablet; hata-gunlugu.js "hataKaydi" mesajıyla, boy ve hız sınırlı).
//
// Yer: <veri>/kayit.log (şu anki parça) + <veri>/gunluk/kayit-<tarih>.log (eski parçalar). Program kapanıp açılınca kayıtlar durur.
// Sınır: varsayılan 7 gün (kullanıcı 1–30 gün seçer; <veri>/gunluk/ayar.json) ve toplam 20 MB; hangisi önce dolarsa en eskiler silinir.
// Parça 2 MB'ı geçince ya da gün değişince yeni parçaya geçilir.
// Satır biçimi (eski kayıt.log ile uyumlu, okuyanlar bozulmasın):  <zaman> [tur] [taraf] mesaj – ek ¦ iz: adım › adım › …
// Dışarı hiçbir şey gönderilmez. Yazılan her şey suzgec.js'ten geçer (şifre/anahtar/belirteç, uzun anahtar dizileri, kullanıcı
// klasöründeki ad, IP, bilgisayar adı); pencere başlığı, sohbet ve makro metni zaten hiçbir kayda yazılmaz.
// Günlük kullanıcı verisi değildir: yedeğe girmez (yedek-ortak.js sadece veri klasörünün kökündeki *.json'u alır; .log ve gunluk/ girmez).
// Yavaşlatmaz: bilgi satırları bellekte toplanır, 250 ms'de bir topluca yazılır (hata ve uyarı hemen yazılır); aynı kayıt bir dakikada 10'dan çok
// gelirse fazlası yazılmaz, sayısı sonra tek satırla yazılır (hata fırtınası diski doldurmaz).
// Düzgün kapanmayan program: açılışta <veri>/gunluk/acik.json kalmışsa "geçen sefer düzgün kapanmadı" yazılır.
import fs from "node:fs";
import path from "node:path";
import { suz } from "./suzgec.js";

const PARCA_SINIR = 2 * 1024 * 1024, TOPLAM_SINIR = 20 * 1024 * 1024;
export const GUN_VARSAYILAN = 7, GUN_EN_AZ = 1, GUN_EN_COK = 30;
const TOPLA_MS = 250, KISMA_PENCERE_MS = 60000, KISMA_SAYI = 10, IZ_SAYI = 12, SATIR_EN_UZUN = 4000;

let dosya = null, klasor = null;
let bekleyen = [], topla = null, parcaBoy = 0, parcaGun = "", gun = GUN_VARSAYILAN, kapandi = false;
const son = []; // son 200 kayıt (bellekte), Hata Ayıklama ve Sorun bildir için
const iz = [];  // sunucunun "az önce ne oldu" izi: son adımlar (gelen mesaj türü, olay); içerik değil, adım
const kisma = new Map(); // anahtar → { bas, sayi, fazla }

const gunAdi = (d = new Date()) => d.toISOString().slice(0, 10);
const tekSatir = (s) => String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").replace(/\r?\n\s*/g, " ⏎ ");

function ayarDosyasi() { return klasor && path.join(klasor, "ayar.json"); }
function gunOku() {
  try { const g = JSON.parse(fs.readFileSync(ayarDosyasi(), "utf8")).gun; if (Number.isInteger(g) && g >= GUN_EN_AZ && g <= GUN_EN_COK) return g; } catch { /* varsayılan */ }
  return GUN_VARSAYILAN;
}

export function kayitBaslat(k) {
  dosya = path.join(k, "kayit.log"); klasor = path.join(k, "gunluk");
  try { fs.mkdirSync(klasor, { recursive: true }); } catch { /* yazılamazsa sadece ekrana */ }
  gun = gunOku();
  // Eski sürümün kayit.eski.log'u günlüğün eski parçası olur (süre dolunca silinir)
  try { const e = path.join(k, "kayit.eski.log"); if (fs.existsSync(e)) fs.renameSync(e, path.join(klasor, `kayit-${zamanAdi(fs.statSync(e).mtime)}-eski.log`)); } catch { /* önemsiz */ } // dil-tr
  try { const s = fs.statSync(dosya); parcaBoy = s.size; parcaGun = gunAdi(s.mtime); } catch { parcaBoy = 0; parcaGun = gunAdi(); }
  temizle();
  // Düzgün kapanmadı mı? İşaret dosyası açılışta konur, düzgün kapanışta silinir.
  const isaret = path.join(klasor, "acik.json");
  try {
    if (fs.existsSync(isaret)) {
      const o = JSON.parse(fs.readFileSync(isaret, "utf8"));
      yaz("uyari", "sunucu", "[gunluk] Program geçen sefer düzgün kapanmadı", "son açılış " + String(o && o.t || "?").slice(0, 30)); // dil-tr
    }
    fs.writeFileSync(isaret, JSON.stringify({ t: new Date().toISOString(), pid: process.pid }));
  } catch { /* önemsiz */ }
  const s = setInterval(temizle, 3600000); s.unref && s.unref();
  process.once("exit", kapanis);
  // Ctrl+C (siyah pencere): başka dinleyen yoksa düzgün kapanış sayılır
  if (!process.listenerCount("SIGINT")) process.once("SIGINT", () => { kapanis(); process.exit(130); });
}

// Düzgün kapanış: bekleyen satırlar yazılır, "açık" işareti silinir (ana.mjs "will-quit" ve process "exit")
export function kapanis() {
  if (kapandi) return; kapandi = true;
  yazDiske();
  try { if (klasor) fs.rmSync(path.join(klasor, "acik.json"), { force: true }); } catch { /* önemsiz */ }
}

function zamanAdi(d = new Date()) { return d.toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15); }

// Eski parçalar: süresi dolan ve toplam boyu aşan en eskiler silinir
function temizle() {
  if (!klasor) return;
  try {
    const sinir = Date.now() - gun * 86400000;
    const l = fs.readdirSync(klasor).filter((a) => /^kayit-[\w-]+\.log$/.test(a))
      .map((a) => { const y = path.join(klasor, a), s = fs.statSync(y); return { y, boy: s.size, t: s.mtimeMs }; })
      .sort((a, b) => b.t - a.t); // yeniden eskiye
    let toplam = parcaBoy;
    for (const p of l) {
      if (p.t < sinir || toplam + p.boy > TOPLAM_SINIR) { try { fs.rmSync(p.y, { force: true }); } catch { /* sonra yine denenir */ } }
      else toplam += p.boy;
    }
  } catch { /* önemsiz */ }
}

function parcaDegistir() {
  try { if (fs.existsSync(dosya)) fs.renameSync(dosya, path.join(klasor, `kayit-${zamanAdi()}.log`)); } catch { /* yazmaya devam */ }
  parcaBoy = 0; parcaGun = gunAdi();
  temizle();
}

function yazDiske() {
  clearTimeout(topla); topla = null;
  if (!bekleyen.length || !dosya) { bekleyen = []; return; }
  const metin = bekleyen.join("\n") + "\n"; bekleyen = [];
  try {
    if (parcaBoy > 0 && (parcaBoy + metin.length > PARCA_SINIR || parcaGun !== gunAdi())) parcaDegistir();
    fs.appendFileSync(dosya, metin);
    parcaBoy += Buffer.byteLength(metin);
  } catch { /* kayıt yazılamazsa program durmasın */ }
}

// Aynı kayıt (tur + taraf + mesaj) bir dakikada KISMA_SAYI'dan çok gelirse fazlası yazılmaz; pencere bitince sayısı yazılır
function kisilsinMi(anahtar) {
  const simdi = Date.now();
  let k = kisma.get(anahtar);
  if (!k || simdi - k.bas > KISMA_PENCERE_MS) {
    if (k && k.fazla) satirKoy("uyari", "sunucu", "[gunluk] Aynı kayıt kısıldı: " + anahtar.slice(0, 200), `${k.fazla} kez daha geldi, yazılmadı`); // dil-tr
    k = { bas: simdi, sayi: 0, fazla: 0 }; kisma.set(anahtar, k);
    if (kisma.size > 500) for (const [a, v] of kisma) if (simdi - v.bas > KISMA_PENCERE_MS) kisma.delete(a);
  }
  if (++k.sayi > KISMA_SAYI) { k.fazla++; return true; }
  return false;
}

function satirKoy(tur, taraf, mesaj, ek, izl) {
  const t = new Date().toISOString();
  const m = tekSatir(suz(mesaj)).slice(0, 600);
  const e = ek == null || ek === "" ? "" : tekSatir(suz(ek)).slice(0, 2400);
  const i = Array.isArray(izl) && izl.length ? izl.map((x) => tekSatir(suz(x)).slice(0, 80)).join(" › ") : "";
  const satir = { t, tur, taraf, mesaj: m, ek: e || undefined, iz: i || undefined };
  son.push(satir); if (son.length > 200) son.shift();
  const metin = `${t} [${tur}] [${taraf}] ${m}${e ? " – " + e : ""}${i ? " ¦ iz: " + i : ""}`.slice(0, SATIR_EN_UZUN);
  (tur === "hata" ? console.error : console.log)(metin);
  bekleyen.push(metin);
  if (tur !== "bilgi" || kapandi) yazDiske(); // hata ve uyarı hemen (güvenlik reddi kayıtta hemen görünsün), bilgi topluca
  else if (!topla) { topla = setTimeout(yazDiske, TOPLA_MS); topla.unref && topla.unref(); }
}

function yaz(tur, taraf, mesaj, ek, izl) {
  if (kisilsinMi(`${tur}|${taraf}|${mesaj}|${String(ek ?? "").slice(0, 80)}`)) return;
  // Sunucunun kendi olayları da ize girer (sadece sabit sözü; ek kısmı, yani ad/adres girmez)
  if (taraf === "sunucu" && tur !== "hata") adim(String(mesaj).slice(0, 50));
  // Sunucunun ve ana sürecin hatalarına kendi izi eklenir (arayüz kendi izini gönderir)
  satirKoy(tur, taraf, mesaj, ek, izl !== undefined ? izl : tur === "hata" ? iz.map((x) => x.n > 1 ? `${x.a} ×${x.n}` : x.a) : undefined);
}

// "Az önce ne oldu" izine bir adım (hoisting: yukarıda da kullanılır) (ör. "cihaz komut:obsSahne", "pencere gizlendi"). Art arda aynı adım sayılır.
function adim(a) {
  a = String(a).slice(0, 60);
  const s = iz[iz.length - 1];
  if (s && s.a === a) { s.n++; return; }
  iz.push({ a, n: 1 }); if (iz.length > IZ_SAYI) iz.shift();
}

export const kayit = {
  bilgi: (m, e) => yaz("bilgi", "sunucu", m, e),
  uyari: (m, e) => yaz("uyari", "sunucu", m, e),
  hata: (m, e) => yaz("hata", "sunucu", m, e),
  // Başka taraftan (ana süreç "ana", arayüz "arayuz-bilgisayar" / "arayuz-cihaz"): tur bilgi|uyari|hata
  taraftan: (taraf, tur, m, e, izl) => yaz(["bilgi", "uyari", "hata"].includes(tur) ? tur : "uyari", String(taraf).slice(0, 30), m, e, izl),
  adim,
  son: () => son.slice(),
  gun: () => gun,
  // Kullanıcının seçtiği süre (gün); geçersiz değer reddedilir
  gunAyarla(g) {
    if (!Number.isInteger(g) || g < GUN_EN_AZ || g > GUN_EN_COK) return false;
    gun = g;
    try { fs.writeFileSync(ayarDosyasi(), JSON.stringify({ gun })); } catch { return false; }
    temizle();
    return true;
  },
  // Günlüğün son satırları (yeni parça + gerekirse önceki parçalar), en fazla n satır
  satirlar(n = 400) {
    yazDiske();
    const parcalar = [dosya];
    try { parcalar.push(...fs.readdirSync(klasor).filter((a) => /^kayit-[\w-]+\.log$/.test(a)).sort().reverse().map((a) => path.join(klasor, a))); } catch { /* sadece şu anki */ }
    let l = [];
    for (const p of parcalar) {
      if (l.length >= n) break;
      try {
        const fd = fs.openSync(p, "r");
        try {
          const boy = fs.fstatSync(fd).size, bas = Math.max(0, boy - 512 * 1024), buf = Buffer.alloc(boy - bas);
          fs.readSync(fd, buf, 0, buf.length, bas);
          const s = buf.toString("utf8").split(/\r?\n/).filter(Boolean);
          if (bas > 0) s.shift();
          l = s.concat(l);
        } finally { fs.closeSync(fd); }
      } catch { /* parça yok */ }
    }
    return l.slice(-n);
  },
  yer: () => ({ dosya, klasor }),
};
