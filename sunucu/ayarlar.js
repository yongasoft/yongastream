// Ayar dosyaları parçası: veri klasörü, veri/ayar.json (port, OBS bağlantısı) ve
// veri/ayarlar.json (bütün cihazların ortak ayarları) okunur, yazılır, bozuksa yedekten dönülür.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kayit, kayitBaslat } from "./kayit.js";
import { sirYaz, sirOku } from "./sirlar.js";
import { bekleyenGeriYuklemeyiUygula, bekleyenSifirlamayiUygula } from "./yedek-ortak.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { DENEME } from "./ortam.js";

import { dilHatasi } from "./dil.js";
export const BURASI = path.dirname(fileURLToPath(import.meta.url));
export const KOK = path.resolve(BURASI, "..");
// Programın sürümü ve aşaması (package.json "version", "yongaAsama"); Ayarlar'ın altındaki sürüm satırı için cihazlara "hosgeldin"le gider.
// Aşama ("beta") sürüm numarasına yazılmaz (sürüm sayısal kalır); tek kaynağı package.json, kaldırmak için o satır silinir.
const PAKET_BILGI = (() => { try { return JSON.parse(fs.readFileSync(path.join(KOK, "package.json"), "utf8")) || {}; } catch { return {}; } })();
export const PROGRAM_SURUM = String(PAKET_BILGI.version || "");
export const PROGRAM_ASAMA = PAKET_BILGI.yongaAsama === "beta" ? "beta" : "";
// Raporlarda görünen ad: "yongastream 0.6.3 beta"
export const PROGRAM_SURUM_YAZI = ["yongastream", PROGRAM_SURUM || "?", PROGRAM_ASAMA].filter(Boolean).join(" ");
// Ayarlar, şifre, cihaz anahtarları ve sertifikalar kullanıcının Windows klasöründe durur
// (%APPDATA%\yongastream\veri): program güncellenince ya da yeniden kurulunca kaybolmaz.
const VARSAYILAN_VERI = path.join(process.env.APPDATA || os.homedir(), "yongastream", "veri");
export const VERI = process.env.YONGA_VERI || VARSAYILAN_VERI;
const ESKI_VERI = path.join(BURASI, "veri"); // geliştirme sürümünün eski yeri
// Eski yerden taşıma sadece gerçek kurulumda (veri klasörü %APPDATA%\yongastream\veri, kuru kip kapalı). Kopya ortamda (denetimler:
// YONGA_KURU=1 ya da başka bir veri klasörü) hiç çalışmaz; kullanıcının eski veri klasörü okunmaz (Z7 L, 12.12).
export const ESKI_TASIMA = process.env.YONGA_KURU !== "1" && path.resolve(VERI).toLowerCase() === path.resolve(VARSAYILAN_VERI).toLowerCase();

// ---------- Ayar dosyası (veri/ayar.json) ----------
const AYAR_DOSYA = path.join(VERI, "ayar.json");
// port: bilgisayar (localhost) ve telefonun ilk kurulum sayfası (şifresiz)
// httpsPort: telefon/tablet uygulaması (şifreli; uygulama gibi kurulabilmesi ve ekranın kararmaması için)
// obsOtomatik: OBS'in kendi WebSocket ayar dosyasından port ve şifre okunur (kullanıcı elle bir şey yazmaz)
// obsBirlikteAc: program açılırken OBS kapalıysa OBS de açılır (varsayılan kapalı; sadece bilgisayardan değişir, komutlar.js)
const VARSAYILAN = { port: 8787, httpsPort: 8788, obsAdres: "ws://127.0.0.1:4455", obsSifre: "", obsOtomatik: true, obsBirlikteAc: false };
// ayarlarKur() içinde bir kez okunur; nesnenin kendisi yerinde değiştirilir (obsAyarKaydet), sonra ayarYaz() çağrılır
export let ayar = null;
// Bu açılışta ayar.json yeni mi oluştu (boş veri klasörü: ilk kurulum). İlk açılış karşılaması (ilk-acilis.js) okur.
let ilkAcilis = false;
export function ilkAcilisMi() { return ilkAcilis; }
// obsSifre bellekte düz, diskte şifreli (sirlar.js). Bu çalışmada çözülemeyen şifreli değer (ör. siyah pencereden açıldı)
// silinmesin diye olduğu gibi saklanır ve kullanıcı yeni şifre girene kadar diske aynen geri yazılır.
let cozulemeyenObsSifre = "";
export function obsSifreDegisti() { cozulemeyenObsSifre = ""; }

// ---------- Ortak ayarlar (veri/ayarlar.json) ----------
// Düğmeler, sayfalar, şablonlar, cihaz düzenleri, ekran ayarları: bütün cihazlar aynı dosyayı görür.
// Biri kaydedince diğerlerine anında gönderilir. Tema ve yazı boyutu gibi şeyler her cihazda ayrı kalır (tarayıcıda).
const AYARLAR_DOSYA = path.join(VERI, "ayarlar.json");
const AYARLAR_ESKI = path.join(VERI, "ayarlar.eski.json");
let ortak = { surum: 0, V: null };
// Okuma/yazma veri-dosyasi.js'te (bozuksa ayarlar.bozuk.json kopyası + ayarlar.eski.json yedeğinden okuma; bozuk dosya yedeğin üstüne kopyalanmaz)
let ortakDosya = null;
let ayarYazZaman = null;

export function ortakAl() { return ortak; }
// Ortak ayarların yerine yenisini koyar (sadece bellekte; diske yazmak için ayarlariYaz())
export function ortakKoy(yeni) { ortak = yeni; }

// Sayfa türü (Z7 B2): yok (düğme sayfası) ya da sabit adlardan biri; TEK_SAYFA_TURLERI'nden en fazla birer sayfa (arayüz de bir tane
// açar: arayuz/js/pencereler.js sayfaEkle). Yazma denetimi komutlar.js vGecerli (kimden gelirse gelsin, yedek ve geçmiş sürüm de).
export const SAYFA_TURLERI = ["makro", "dokunmatik", "pencereler", "baslat"];
export const TEK_SAYFA_TURLERI = ["dokunmatik", "pencereler", "baslat"];
// Kalkan tür (karar 13.12): eski kurulumdaki geçici Deneme sayfası ve ondan önceki "Deneme paneli" düğme karesi sessizce ayıklanır.
// Açılışta, yedekten ve geçmiş sürümden geri yüklemede doğrulamadan (vGecerli) önce çalışır; cihazdan gelen kayıt ayıklanmaz, reddedilir.
// Tek sayfa kalmışsa silinmez, düz düğme sayfasına döner. Döner: kaç şey ayıklandı.
const KALKAN_SAYFA_TURU = "deneme", KALKAN_GOREV = "denemePaneli";
export function kalkanTurleriAyikla(V) {
  if (!V || typeof V !== "object" || !Array.isArray(V.sayfalar)) return 0;
  const kalkan = (p) => !!p && typeof p === "object" && p.tur === KALKAN_SAYFA_TURU;
  let n = 0;
  if (V.sayfalar.some((p) => !kalkan(p))) { const once = V.sayfalar.length; V.sayfalar = V.sayfalar.filter((p) => !kalkan(p)); n += once - V.sayfalar.length; }
  else for (const p of V.sayfalar) if (kalkan(p)) { delete p.tur; n++; }
  for (const p of V.sayfalar) {
    if (!p || typeof p !== "object" || !Array.isArray(p.dugmeler)) continue;
    const once = p.dugmeler.length;
    p.dugmeler = p.dugmeler.filter((d) => !(d && typeof d === "object" && d.gorev && d.gorev.tur === KALKAN_GOREV));
    n += once - p.dugmeler.length;
  }
  return n;
}
const turBos = (t) => t === undefined || t === null || t === "";
const turGecerli = (t) => turBos(t) || (typeof t === "string" && SAYFA_TURLERI.includes(t));
export function sayfaTurleriGecerli(sayfalar) {
  const gorulen = new Set();
  for (const p of sayfalar) {
    if (!turGecerli(p.tur)) return false;
    if (TEK_SAYFA_TURLERI.includes(p.tur)) { if (gorulen.has(p.tur)) return false; gorulen.add(p.tur); }
  }
  return true;
}
// Açılışta (elle bozulmuş ya da eski dosya): geçersiz tür ve tek olması gereken türün ikinci sayfası düz düğme sayfasına döner
// (sayfa ve düğmeleri kalır). Yoksa sonraki her kayıt vGecerli'de reddedilirdi. Döner: kaç sayfa düzeltildi.
function sayfaTurleriniAyikla(V) {
  const gorulen = new Set();
  let n = 0;
  for (const p of V.sayfalar) {
    if (!p || typeof p !== "object") continue;
    const tek = TEK_SAYFA_TURLERI.includes(p.tur);
    if (turGecerli(p.tur) && !(tek && gorulen.has(p.tur))) { if (tek) gorulen.add(p.tur); continue; }
    delete p.tur; n++;
  }
  return n;
}

function ortakOku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !o.V || !Array.isArray(o.V.sayfalar)) throw dilHatasi("sunucu.ayarlar.dosyaninIciBeklenenBicimde");
  o.surum = Number(o.surum) || 0;
  const k = kalkanTurleriAyikla(o.V);
  if (k) kayit.bilgi("Ayarlardan kalkan Deneme sayfası ayıklandı", `${k} öğe`);
  const n = sayfaTurleriniAyikla(o.V);
  if (n) kayit.uyari("Ayarlarda geçersiz ya da fazla sayfa türü düzeltildi (düz düğme sayfası oldu)", `${n} sayfa`);
  return o;
}

// Programın en başında bir kez çalışır. Hata verirse program açılamaz (temel parça).
export function ayarlarKur() {
  fs.mkdirSync(VERI, { recursive: true });
  if (ESKI_TASIMA && !fs.existsSync(path.join(VERI, "ayar.json")) && fs.existsSync(path.join(ESKI_VERI, "ayar.json"))) {
    // Bir kez: eski klasördeki her şey yeni yere kopyalanır (eski klasör silinmez)
    for (const ad of fs.readdirSync(ESKI_VERI)) {
      try { fs.copyFileSync(path.join(ESKI_VERI, ad), path.join(VERI, ad)); } catch { /* klasörse atla */ }
    }
  }
  kayitBaslat(VERI);
  kayit.bilgi("Veri klasörü", VERI);
  // Bekleyen "Verileri sıfırla" ve geri yükleme (yedek-ortak.js): hiçbir parça verisini okumadan önce
  bekleyenSifirlamayiUygula(VERI);
  bekleyenGeriYuklemeyiUygula(VERI);

  if (!fs.existsSync(AYAR_DOSYA)) {
    ilkAcilis = true;
    fs.writeFileSync(AYAR_DOSYA, JSON.stringify(VARSAYILAN, null, 2));
    kayit.bilgi("Ayar dosyası oluşturuldu", AYAR_DOSYA);
  }
  try {
    const o = JSON.parse(fs.readFileSync(AYAR_DOSYA, "utf8"));
    if (!o || typeof o !== "object" || Array.isArray(o)) throw dilHatasi("sunucu.ayarlar.dosyaninIciBeklenenBicimde");
    ayar = { ...VARSAYILAN, ...ayarDuzelt(o) };
  } catch (h) {
    // Bozuk ayar.json programı kapatmaz: kopyası saklanır, varsayılan ayarla açılır (OBS bağlantısı OBS'ten otomatik okunur)
    kayit.hata("veri/ayar.json okunamadı (bozuk); kopyası veri/ayar.bozuk.json olarak saklandı, varsayılan ayarla açılıyor", h.message);
    try { fs.copyFileSync(AYAR_DOSYA, path.join(VERI, "ayar.bozuk.json")); } catch { /* önemsiz */ }
    ayar = { ...VARSAYILAN };
    try { ayarYaz(); } catch { /* önemsiz */ }
  }
  // OBS şifresi: diskte şifreli; eski düz yazılı şifre ilk açılışta şifreliye çevrilir
  const ham = ayar.obsSifre, s = sirOku(ham);
  ayar.obsSifre = s.deger;
  if (s.durum === "anahtarYok" || s.durum === "cozulemedi") {
    cozulemeyenObsSifre = ham;
    kayit.uyari(s.durum === "anahtarYok" ? "Kayıtlı OBS şifresi şifreli; bu açılışta çözülemiyor (masaüstü programıyla aç)"
      : "Kayıtlı OBS şifresi çözülemedi (başka bilgisayardan ya da kullanıcıdan gelmiş olabilir); Ayarlar → OBS bağlantısı'ndan yeniden gir"); // dil-tr
  } else if (s.yenile && ayar.obsSifre) {
    try { ayarYaz(); kayit.bilgi("OBS şifresi şifreli saklamaya (AES-256-GCM) geçirildi"); } catch (h) { kayit.hata("OBS şifresi şifreli kaydedilemedi", h.message); }
  }
  if (process.env.OBS_SIFRE) { ayar.obsSifre = process.env.OBS_SIFRE; ayar.obsOtomatik = false; }

  // Tek satır yazılır (girinti 0): ayarlar.json resimlerle büyüyebilir
  ortakDosya = veriDosyasi({ dosya: AYARLAR_DOSYA, eski: AYARLAR_ESKI, etiket: "ayarlar", oku: ortakOku, girinti: 0,
    geriYazi: "Ayarlar yedekten geri yüklendi", bosYazi: "ayarlar boş başlıyor" });
  if (ortakDosya.veri) ortak = ortakDosya.veri;

  process.on("exit", ayarlariHemenYaz);
  // Siyah pencereden çalışırken (BASLAT.bat): Ctrl+C ya da pencereyi kapatma. Masaüstü programı kendi kapanışını yönetir.
  if (!process.versions.electron) for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { ayarlariHemenYaz(); process.exit(0); });
  return { ayar };
}

// Diskten gelen ayar.json alanlarının türü denetlenir; türü yanlış olan alan atılır (varsayılan kullanılır)
function ayarDuzelt(o) {
  const t = {};
  for (const [k, v] of Object.entries(VARSAYILAN)) if (Object.hasOwn(o, k) && typeof o[k] === typeof v) t[k] = o[k];
  if (t.port !== undefined && !(Number.isInteger(t.port) && t.port > 0 && t.port < 65536)) delete t.port;
  if (t.httpsPort !== undefined && !(Number.isInteger(t.httpsPort) && t.httpsPort > 0 && t.httpsPort < 65536)) delete t.httpsPort;
  if (t.obsAdres !== undefined && !/^wss?:\/\/[^\s/]+(:\d{1,5})?\/?$/.test(t.obsAdres)) delete t.obsAdres;
  for (const [k, v] of Object.entries(o)) if (!Object.hasOwn(VARSAYILAN, k) && k !== "__proto__") t[k] = v; // bilinmeyen alanlar (eski/yeni sürüm) korunur
  return t;
}

export function ayarYaz() {
  const disk = { ...ayar, obsSifre: ayar.obsSifre ? sirYaz(ayar.obsSifre) : cozulemeyenObsSifre };
  fs.writeFileSync(AYAR_DOSYA + ".tmp", JSON.stringify(disk, null, 2));
  fs.renameSync(AYAR_DOSYA + ".tmp", AYAR_DOSYA);
}

// ---------- OBS bağlantı bilgisi ----------
// OBS, WebSocket ayarlarını %APPDATA%\obs-studio\plugin_config\obs-websocket\config.json içinde tutar.
// Burada sadece okunur. Her bağlantı denemesinden önce yeniden okunur (kullanıcı OBS'te şifreyi değiştirse ya da WebSocket'i sonradan
// açsa da kendiliğinden bağlanır). Tek yazan yer "OBS'i bağla" düğmesidir (ilk-acilis.js obsBagla; OBS kapalıyken, kullanıcı basınca).
// YONGA_OBS_AYAR: denemelerde dosyanın yeri ayrı klasöre yönlendirilir (gerçek OBS ayarına dokunulmaz); sadece kopya ortamda okunur (ortam.js).
export const OBS_WS_DOSYA = (DENEME && process.env.YONGA_OBS_AYAR) || path.join(process.env.APPDATA || os.homedir(), "obs-studio", "plugin_config", "obs-websocket", "config.json");
export function obsWsAyari() {
  try {
    const c = JSON.parse(fs.readFileSync(OBS_WS_DOSYA, "utf8"));
    return { bulundu: true, acik: c.server_enabled !== false, port: Number(c.server_port) || 4455,
      dogrulama: c.auth_required !== false, sifre: c.auth_required !== false ? String(c.server_password || "") : "" };
  } catch { return { bulundu: false }; }
}
export function obsBilgisi() {
  const b = ayar.obsOtomatik !== false ? obsWsAyari() : { bulundu: false };
  if (b.bulundu) return { adres: "ws://127.0.0.1:" + b.port, sifre: b.sifre };
  return { adres: ayar.obsAdres, sifre: ayar.obsSifre };
}

// ---------- Ortak ayarları diske yazma ----------
function ayarlariDiskeYaz() {
  ayarYazZaman = null;
  try {
    ortakDosya.yaz(ortak);
  } catch (h) { kayit.hata("[ayarlar] Ayarlar kaydedilemedi", h.message); }
}
export function ayarlariYaz() {
  // Art arda gelen kayıtları birleştir; diske en fazla saniyede bir kez yaz
  clearTimeout(ayarYazZaman);
  ayarYazZaman = setTimeout(ayarlariDiskeYaz, 1000);
}
// Program kapanırken yazılmayı bekleyen son değişiklik kaybolmasın (değişiklikten sonraki 1 saniye içinde kapatılırsa)
export function ayarlariHemenYaz() { if (ayarYazZaman) { clearTimeout(ayarYazZaman); ayarlariDiskeYaz(); } }
