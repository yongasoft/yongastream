// Yonga Kütüphanesi (iş kartı DK, Ek 3; karar 9.12: "Oyunlara mod kurar gibi, kütüphanesine atacak, oradan seçecek"; 10.12: "Sadece
// oraya atacak dosyaları, orada oluşacak, bağlayacak.")
//
// Tek klasör: "Yonga Kütüphanesi", içinde "Sesler" ve "Görseller" (adlar dil motorundan; bir dilde açılmış klasör varsa o kullanılır).
// Yeri kurulum klasörü değil, kullanıcı veri klasörünün yanı: veri klasörü ".../yongastream/veri" ise ".../yongastream/Yonga Kütüphanesi"
// (gerçek programda %APPDATA%\yongastream\Yonga Kütüphanesi). Veri klasörü başka adlıysa (denemelerin geçici klasörü) onun içinde,
// geçici klasörle birlikte silinsin. İlk açılışta kendiliğinden oluşur. Alt klasörler (bir kat) seçicide başlık olur.
// Programdaki ses ve görsel seçiciler "Kütüphaneden seç" ile listeyi ister (her açılışta yeniden okunur; izleme yok), birini seçer.
//
// Güvenlik:
//   - Listeleme ve dosya alma yetkisi resim/ses seçme yetkisiyle aynı: bilgisayar ya da Sahip cihaz (tanimYazabilir; Normal, Kilitli,
//     şifresiz bağlantı ve yayın ekranı alamaz). "Klasörü aç" sadece bilgisayardan (ws.yerel; var olan klasör açma yolu sistem yolAc).
//   - Sadece gerçek ses ve görsel türleri: uzantı izin listesi + dosyanın başındaki imza baytları (SVG, HTML ve tanınmayan her şey yok).
//     Dosya boyu ve dosya sayısı sınırlı; alt klasöre en çok bir kat inilir; bağlantılar (symlink/junction) atlanır ve gerçek yol
//     kütüphanenin içinde olmalıdır.
//   - Telefon yol göndermez, sunucunun verdiği kimliği gönderir (kimlik = gizli anahtarla göreli yolun özeti; listede yoksa ret).
//     Telefona tam yol gitmez: sadece kimlik, ad, başlık. Bilgisayara (ws.yerel) ses efekti için istenirse dosyanın yolu gider.
//   - Dosya adı güvenilmeyen metindir: görünmez/yön çeviren karakterler atılır, boyu kısaltılır; arayüz metin olarak basar.
//   - Kayda dosya adı yazılmaz.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { VERI, ortakAl } from "./ayarlar.js";
import { kayit } from "./kayit.js";
import { gonder } from "./yayin.js";
import { T, diller, dilGecerli, sistemDili } from "./dil.js";
import { tanimYazabilir } from "./roller.js";
import { sistemAl } from "./sistem.js";

const TIPLER = ["kutuphaneListe", "kutuphaneDosya", "kutuphaneAc"];
const MB = 1024 * 1024;
// İmza denetimi: b = dosyanın ilk baytları
const imza = {
  png: (b) => b.length >= 8 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a,
  jpg: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  gif: (b) => b.length >= 6 && /^GIF8[79]a$/.test(b.toString("latin1", 0, 6)),
  webp: (b) => b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
  mp3: (b) => b.length >= 3 && (b.toString("latin1", 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0)),
  wav: (b) => b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WAVE",
  ogg: (b) => b.length >= 4 && b.toString("latin1", 0, 4) === "OggS",
  flac: (b) => b.length >= 4 && b.toString("latin1", 0, 4) === "fLaC",
  mp4: (b) => b.length >= 12 && b.toString("latin1", 4, 8) === "ftyp" && /^(M4A |M4B |mp42|mp41|isom|iso2|dash)$/.test(b.toString("latin1", 8, 12)),
  adts: (b) => b.length >= 2 && b[0] === 0xff && (b[1] & 0xf6) === 0xf0,
  asf: (b) => b.length >= 8 && b.readUInt32BE(0) === 0x3026b275 && b.readUInt32BE(4) === 0x8e66cf11,
};
// Uzantı → [kabul edilen imzalar, tarayıcı türü]. Ses uzantıları islemler.js SES_UZANTILARI ile aynı.
export const TURLER = {
  gorsel: { anahtar: "sunucu.kutuphane.gorseller", enBuyuk: 8 * MB, uzantilar: {
    ".png": [[imza.png], "image/png"], ".jpg": [[imza.jpg], "image/jpeg"], ".jpeg": [[imza.jpg], "image/jpeg"],
    ".gif": [[imza.gif], "image/gif"], ".webp": [[imza.webp], "image/webp"] } },
  ses: { anahtar: "sunucu.kutuphane.sesler", enBuyuk: 10 * MB, uzantilar: {
    ".mp3": [[imza.mp3], "audio/mpeg"], ".wav": [[imza.wav], "audio/wav"], ".ogg": [[imza.ogg], "audio/ogg"], ".opus": [[imza.ogg], "audio/ogg"],
    ".flac": [[imza.flac], "audio/flac"], ".m4a": [[imza.mp4], "audio/mp4"], ".aac": [[imza.adts, imza.mp4], "audio/aac"], ".wma": [[imza.asf], "audio/x-ms-wma"] } },
};
export const EN_COK_DOSYA = 300, EN_COK_ALT = 40, EN_COK_GIRDI = 2000, EN_COK_AKIS = 3;
const EN_COK_AD = 80, IMZA_BOY = 16;
const KIMLIK = /^[A-Za-z0-9_-]{16}$/;
const KIRLI = new RegExp("[" + [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2060, 0x2069], [0xfeff, 0xfeff]] // görünmez, yön çeviren
  .map(([a, b]) => String.fromCharCode(a) + "-" + String.fromCharCode(b)).join("") + "]", "g");
const ANAHTAR = crypto.randomBytes(32); // kimlik özeti için; program her açıldığında yenilenir

// Dosya adı güvenilmeyen metindir: görünmez ve yön çeviren karakterler atılır, uzunluk sınırlanır
export function adTemizle(ad) {
  const s = String(ad || "").replace(KIRLI, "").replace(/\s+/g, " ").trim();
  return s.length > EN_COK_AD ? s.slice(0, EN_COK_AD - 1) + "…" : s;
}
export function imzaUyar(tur, uzanti, bas) {
  const u = TURLER[tur] && Object.hasOwn(TURLER[tur].uzantilar, uzanti) ? TURLER[tur].uzantilar[uzanti] : null;
  return !!u && u[0].some((f) => f(bas));
}
// Klasör adı dil motorundan; programın dili (kurgu.js ile aynı kural). Daha önce başka dilde açılmışsa o klasör kullanılır.
function programDili() { try { const V = ortakAl().V; return V && V.dil !== "oto" && dilGecerli(V.dil) ? V.dil : sistemDili(); } catch { return sistemDili(); } }
function guvenliAd(s) { return String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim() || "Yonga"; }
function klasorBul(ust, anahtar) {
  const adaylar = [programDili(), ...diller().map((d) => d.kod)].map((k) => guvenliAd(T(k, anahtar)));
  for (const ad of new Set(adaylar)) {
    try { const st = fs.lstatSync(path.join(ust, ad)); if (st.isDirectory() && !st.isSymbolicLink()) return path.join(ust, ad); } catch { /* yok */ }
  }
  return path.join(ust, adaylar[0]);
}
const UST = path.basename(VERI).toLowerCase() === "veri" ? path.dirname(VERI) : VERI;

// Klasörleri bulur, yoksa oluşturur. Bağlantı (symlink/junction) olan kök ya da tür klasörü kabul edilmez.
export function yerler() {
  const kok = klasorBul(UST, "sunucu.kutuphane.klasorAdi");
  fs.mkdirSync(kok, { recursive: true });
  if (fs.lstatSync(kok).isSymbolicLink()) throw new Error("kütüphane klasörü bir bağlantı"); // dil-tr (sadece kayda)
  const y = { kok };
  for (const tur of Object.keys(TURLER)) {
    y[tur] = klasorBul(kok, TURLER[tur].anahtar);
    fs.mkdirSync(y[tur], { recursive: true });
    if (fs.lstatSync(y[tur]).isSymbolicLink()) throw new Error("kütüphane klasörü bir bağlantı"); // dil-tr (sadece kayda)
  }
  return y;
}

function icinde(ana, yol) { const r = path.relative(ana, yol); return !!r && !r.startsWith("..") && !path.isAbsolute(r); }
function basOku(yol) {
  const fd = fs.openSync(yol, "r");
  try { const b = Buffer.alloc(IMZA_BOY); const n = fs.readSync(fd, b, 0, IMZA_BOY, 0); return b.subarray(0, n); } finally { fs.closeSync(fd); }
}
function kimlikYap(tur, goreli) { return crypto.createHmac("sha256", ANAHTAR).update(tur + "\0" + goreli.toLowerCase()).digest("base64url").slice(0, 16); }

// Bir dosyanın kütüphaneye uygunluğu. Uygunsa { st } döner, değilse null. Listelemede ve dosya verilirken aynı denetim.
function uygun(tur, ana, gercekAna, yol) {
  let st;
  try { st = fs.lstatSync(yol); } catch { return null; }
  if (st.isSymbolicLink() || !st.isFile() || st.size <= 0 || st.size > TURLER[tur].enBuyuk) return null;
  const uzanti = path.extname(yol).toLowerCase();
  if (!Object.hasOwn(TURLER[tur].uzantilar, uzanti)) return null;
  try { if (!icinde(gercekAna, fs.realpathSync.native(yol)) || !icinde(ana, yol)) return null; } catch { return null; }
  try { if (!imzaUyar(tur, uzanti, basOku(yol))) return null; } catch { return null; }
  return { st };
}

const sonHarita = new Map(); // kimlik → { tur, yol, ad }: son listelemelerin dosyaları (telefon sadece kimlik gönderir)

// Tür klasörünü tarar: kökteki dosyalar + bir kat alt klasör (başlık). Sınırlar okurken uygulanır.
export function tara(tur) {
  const y = yerler(), ana = y[tur], gercekAna = fs.realpathSync.native(ana);
  const basliklar = [], kokBaslik = { ad: "", ogeler: [] };
  let sayi = 0, dolu = false, reddedilen = 0;
  for (const [k, v] of sonHarita) if (v.tur === tur) sonHarita.delete(k);
  function oku(klasor, baslik, kokMu) {
    const altlar = [];
    let d;
    try { d = fs.opendirSync(klasor); } catch { return; }
    try {
      let n = 0;
      for (let e; (e = d.readSync()) !== null;) {
        if (++n > EN_COK_GIRDI) { dolu = true; break; }
        const yol = path.join(klasor, e.name);
        let st; try { st = fs.lstatSync(yol); } catch { continue; }
        if (st.isSymbolicLink()) { reddedilen++; continue; }
        if (st.isDirectory()) { if (kokMu) { if (altlar.length < EN_COK_ALT) altlar.push(e.name); else dolu = true; } continue; }
        if (sayi >= EN_COK_DOSYA) { dolu = true; continue; }
        if (!uygun(tur, ana, gercekAna, yol)) { reddedilen++; continue; }
        const goreli = path.relative(ana, yol), id = kimlikYap(tur, goreli);
        const ad = adTemizle(path.basename(e.name, path.extname(e.name))) || "?";
        sonHarita.set(id, { tur, yol, ad, dosyaAdi: adTemizle(e.name) });
        baslik.ogeler.push({ id, ad });
        sayi++;
      }
    } finally { try { d.closeSync(); } catch { /* kapandı */ } }
    return altlar;
  }
  const altlar = oku(ana, kokBaslik, true) || [];
  const sirala = (a, b) => a.ad.localeCompare(b.ad, "tr", { numeric: true, sensitivity: "base" });
  kokBaslik.ogeler.sort(sirala);
  if (kokBaslik.ogeler.length) basliklar.push(kokBaslik);
  for (const alt of altlar.sort((a, b) => a.localeCompare(b, "tr", { numeric: true }))) {
    const b = { ad: adTemizle(alt) || "?", ogeler: [] };
    oku(path.join(ana, alt), b, false);
    b.ogeler.sort(sirala);
    if (b.ogeler.length) basliklar.push(b);
  }
  return { basliklar, sayi, dolu, reddedilen };
}

// Kimlikten dosyayı verir: yeniden denetlenir (arada değişmiş, bağlantıya çevrilmiş ya da silinmiş olabilir)
export async function dosyaAl(id) {
  if (typeof id !== "string" || !KIMLIK.test(id) || !sonHarita.has(id)) return null;
  const o = sonHarita.get(id), y = yerler(), ana = y[o.tur];
  const gercekAna = fs.realpathSync.native(ana);
  if (!uygun(o.tur, ana, gercekAna, o.yol)) return null;
  const veri = await fs.promises.readFile(o.yol);
  const uzanti = path.extname(o.yol).toLowerCase();
  if (veri.length > TURLER[o.tur].enBuyuk || !imzaUyar(o.tur, uzanti, veri.subarray(0, IMZA_BOY))) return null;
  return { ...o, veri, mime: TURLER[o.tur].uzantilar[uzanti][1] };
}

export function yongaKutuphanesiKur() {
  try { yerler(); } catch (h) { kayit.uyari("[kutuphane] Yonga Kütüphanesi klasörü oluşturulamadı", h && h.message); }
  const izinli = (ws) => !!ws && ws.rol !== "ekran" && tanimYazabilir(ws);
  const istekNo = (m) => (Number.isSafeInteger(m.istek) ? m.istek : undefined);
  function reddet(ws, m, anahtar) {
    if (!ws.kutuphaneRedYazildi) { ws.kutuphaneRedYazildi = true; kayit.uyari("Yonga Kütüphanesi isteği reddedildi (yetki yok)", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`); }
    const tip = m.tip === "kutuphaneAc" ? "kutuphaneAc" : m.tip;
    return gonder(ws, { tip, istek: istekNo(m), ok: false, hata: T(ws, anahtar) });
  }

  async function mesaj(ws, m) {
    if (!TIPLER.includes(m.tip)) return;
    if (m.tip === "kutuphaneAc") {
      if (!ws.yerel) return reddet(ws, m, "sunucu.kutuphane.sadeceBilgisayar");
      try {
        const y = yerler(), yol = Object.hasOwn(TURLER, m.tur) ? y[m.tur] : y.kok;
        sistemAl().yolAc(yol);
        return gonder(ws, { tip: "kutuphaneAc", istek: istekNo(m), ok: true });
      } catch (h) { return gonder(ws, { tip: "kutuphaneAc", istek: istekNo(m), ok: false, hata: T(ws, "sunucu.kutuphane.acilamadi") }); }
    }
    if (!izinli(ws)) return reddet(ws, m, "sunucu.kutuphane.yetkiYok");
    if (m.tip === "kutuphaneListe") {
      if (!Object.hasOwn(TURLER, m.tur)) return gonder(ws, { tip: "kutuphaneListe", istek: istekNo(m), ok: false, hata: T(ws, "sunucu.kutuphane.okunamadi") });
      try {
        const l = tara(m.tur);
        return gonder(ws, { tip: "kutuphaneListe", istek: istekNo(m), ok: true, tur: m.tur, basliklar: l.basliklar, sayi: l.sayi, dolu: l.dolu, ac: !!ws.yerel });
      } catch (h) {
        kayit.uyari("[kutuphane] Yonga Kütüphanesi okunamadı", h && h.message);
        return gonder(ws, { tip: "kutuphaneListe", istek: istekNo(m), ok: false, hata: T(ws, "sunucu.kutuphane.okunamadi") });
      }
    }
    // kutuphaneDosya: { id, yol } — yol: true sadece bilgisayardan ve sadece ses (ses efekti makrosu dosyayı yoluyla çalar)
    if ((ws.kutuphaneAkis || 0) >= EN_COK_AKIS) return gonder(ws, { tip: "kutuphaneDosya", istek: istekNo(m), id: String(m.id || "").slice(0, 16), ok: false, hata: T(ws, "sunucu.kutuphane.mesgul") });
    ws.kutuphaneAkis = (ws.kutuphaneAkis || 0) + 1;
    try {
      const yolIste = m.yol === true;
      if (yolIste && !ws.yerel) return reddet(ws, m, "sunucu.kutuphane.sadeceBilgisayar");
      let d = null;
      try { d = await dosyaAl(m.id); } catch { d = null; }
      if (!d || (yolIste && d.tur !== "ses")) return gonder(ws, { tip: "kutuphaneDosya", istek: istekNo(m), id: typeof m.id === "string" ? m.id.slice(0, 16) : "", ok: false, hata: T(ws, "sunucu.kutuphane.dosyaYok") });
      if (yolIste) return gonder(ws, { tip: "kutuphaneDosya", istek: istekNo(m), id: m.id, ok: true, ad: d.ad, yol: d.yol });
      return gonder(ws, { tip: "kutuphaneDosya", istek: istekNo(m), id: m.id, ok: true, ad: d.dosyaAdi, mime: d.mime, veri: d.veri.toString("base64") });
    } finally { ws.kutuphaneAkis--; }
  }
  return { TIPLER, mesaj };
}
