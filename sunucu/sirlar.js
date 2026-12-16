// Gizli bilgilerin diskte şifreli saklanması (OBS şifresi, sertifika anahtarları, ileride yayın anahtarları).
// İki kat (V kartı, "2040"):
//   1. Her değer AES-256-GCM ile şifrelenir: her kayıtta yeni rastgele 96 bit nonce, 128 bit doğrulama etiketi (değiştirilen
//      değer çözülmez). Anahtar 256 bit rastgeledir ve veri klasöründe "sir-anahtari.bin" dosyasında durur.
//   2. O anahtar dosyası Windows'un kullanıcıya bağlı şifreleme alanıyla (DPAPI, Electron safeStorage) şifrelidir: dosyalar başka
//      bir bilgisayara ya da başka bir Windows kullanıcısına kopyalansa açılamaz. Anahtar bellekte tutulmaz; her işlemde
//      dosyadan çözülür ve iş bitince silinir. Anahtar dosyası .json değildir, yedeğe hiç girmez (yedek-ortak.js).
// Biçim: "yonga-sir:2:<base64(nonce | şifreli | etiket)>". Eski "yonga-sir:1:" (sadece DPAPI) okunur ve ilk kayıtta 2'ye çevrilir
// (durum "cozuldu", yenile: true). Eski düz yazılı değerler de okunur ve şifreliye çevrilir.
// Siyah pencereden (BASLAT.bat, Electron'suz) çalışırken şifreleme yoktur: düz değer olduğu gibi kalır, şifreli değer çözülemez
// (durum "anahtarYok"); çağıran taraf veriyi silmez, kullanıcıya masaüstü programını açmasını söyler.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { kayit } from "./kayit.js";
import { VERI } from "./ayarlar.js";
import { dilHatasi } from "./dil.js";

const ONEK1 = "yonga-sir:1:", ONEK2 = "yonga-sir:2:";
const EK = Buffer.from("yonga-sir:2"); // ek doğrulama verisi: başka amaçla üretilmiş bir şifreli metin burada çözülmez
let ss = null;
if (process.versions.electron && process.type === "browser") {
  try { ({ safeStorage: ss } = await import("electron")); } catch { ss = null; }
}

// Şifreleme şu an kullanılabilir mi? (Electron hazır olduktan sonra; sunucu app.whenReady içinde yüklenir)
export function sifrelemeVar() {
  try { return !!(ss && ss.isEncryptionAvailable()); } catch { return false; }
}

export function sifreliMi(deger) { return typeof deger === "string" && (deger.startsWith(ONEK2) || deger.startsWith(ONEK1)); }

const BEKLE = new Int32Array(new SharedArrayBuffer(4));
const anahtarDosyasi = () => path.join(VERI, "sir-anahtari.bin");
// Ana anahtarı çözer (yoksa ve "uret" ise üretir). Çağıran iş bitince .fill(0) ile siler. Çözülemezse null.
// Dosya sadece gerçekten yoksa (ENOENT) yenisi üretilir. Başka okuma hatasında (dosya bir an kilitli, izin, disk) birkaç kez
// denenir, olmazsa durulur: üstüne yeni anahtar yazılsa sertifika anahtarı ve OBS şifresi kalıcı olarak çözülemez hale gelirdi.
function anahtarAl(uret) {
  const d = anahtarDosyasi();
  let ham = null;
  for (let i = 0; ; i++) {
    try { ham = fs.readFileSync(d); break; }
    catch (h) {
      if (h && h.code === "ENOENT") break;
      if (i >= 4) {
        kayit.hata("Şifreleme anahtarı dosyası okunamadı (sir-anahtari.bin); üstüne yazılmadı", h && h.code);
        throw Object.assign(dilHatasi("sunucu.sirlar.anahtarOkunamadi"), { kalici: true });
      }
      Atomics.wait(BEKLE, 0, 0, 150); // kısa bekleme (dosyayı tutan program bıraksın)
    }
  }
  if (ham) {
    try { const a = Buffer.from(ss.decryptString(ham), "base64"); return a.length === 32 ? a : null; } catch { return null; }
  }
  if (!uret) return null;
  const a = crypto.randomBytes(32);
  fs.writeFileSync(d + ".tmp", ss.encryptString(a.toString("base64")), { mode: 0o600 });
  fs.renameSync(d + ".tmp", d);
  kayit.bilgi("Gizli bilgiler için yeni şifreleme anahtarı üretildi (Windows'un şifreli alanında)");
  return a;
}

let uyarildi = false;
// Düz yazıyı diske yazılacak biçime çevirir. Şifreleme yoksa düz yazı döner (bir kez kayda uyarı düşer).
export function sirYaz(duz) {
  const s = String(duz ?? "");
  if (!s) return "";
  if (!sifrelemeVar()) {
    if (!uyarildi) { uyarildi = true; kayit.uyari("Şifreli saklama kullanılamıyor; gizli bilgiler düz yazı kalıyor (masaüstü programıyla açınca şifrelenir)"); }
    return s;
  }
  const a = anahtarAl(true);
  // Anahtar dosyası var ama çözülemiyor (başka Windows kullanıcısı): üstüne yazılmaz, eski katla (sadece DPAPI) yazılır
  if (!a) return ONEK1 + ss.encryptString(s).toString("base64");
  try {
    const nonce = crypto.randomBytes(12);
    const c = crypto.createCipheriv("aes-256-gcm", a, nonce);
    c.setAAD(EK);
    const sifreli = Buffer.concat([c.update(s, "utf8"), c.final()]);
    return ONEK2 + Buffer.concat([nonce, sifreli, c.getAuthTag()]).toString("base64");
  } finally { a.fill(0); }
}

// Diskten okunan değeri çözer. { deger, durum, yenile }: durum "duz" (eski, şifresiz), "cozuldu", "anahtarYok" (bu çalışmada
// şifreleme yok), "cozulemedi" (başka bilgisayar/kullanıcı ya da bozuk). Çözülemezse deger boş döner.
// yenile: değer eski biçimde (düz ya da yonga-sir:1); şifreleme varsa çağıran taraf sirYaz ile yeniden yazar.
export function sirOku(deger) {
  if (!sifreliMi(deger)) return { deger: typeof deger === "string" ? deger : "", durum: "duz", yenile: !!deger && sifrelemeVar() };
  if (!sifrelemeVar()) return { deger: "", durum: "anahtarYok", yenile: false };
  if (deger.startsWith(ONEK1)) {
    try { return { deger: ss.decryptString(Buffer.from(deger.slice(ONEK1.length), "base64")), durum: "cozuldu", yenile: true }; }
    catch { return { deger: "", durum: "cozulemedi", yenile: false }; }
  }
  const a = anahtarAl(false);
  if (!a) return { deger: "", durum: "cozulemedi", yenile: false };
  try {
    const b = Buffer.from(deger.slice(ONEK2.length), "base64");
    if (b.length < 12 + 16 + 1) throw new Error("short"); // iç hata: dışarı çıkmaz, cozulemedi olur
    const d = crypto.createDecipheriv("aes-256-gcm", a, b.subarray(0, 12));
    d.setAAD(EK);
    d.setAuthTag(b.subarray(b.length - 16));
    return { deger: Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()]).toString("utf8"), durum: "cozuldu", yenile: false };
  } catch { return { deger: "", durum: "cozulemedi", yenile: false }; }
  finally { a.fill(0); }
}

// Güvenlik bilgisi (Ayarlar, güvenlik raporu): sır içermez
export function sirBilgisi() {
  return { katman: sifrelemeVar() ? "AES-256-GCM + Windows DPAPI" : "kapalı", anahtarDosyasi: fs.existsSync(anahtarDosyasi()) };
}
