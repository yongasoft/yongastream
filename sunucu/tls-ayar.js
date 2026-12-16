// Şifreli bağlantı (TLS) ayarı ve her bağlantının gerçek değerleri (V kartı).
// - Sadece TLS 1.3. Şifre takımı: AES-256-GCM, ChaCha20-Poly1305 (OpenSSL'de geçerli). Electron'un TLS'i (BoringSSL) TLS 1.3 takımını
//   seçtirmez; orada takımı telefon ve BoringSSL belirler (AES-128-GCM de çıkabilir). Çıkan takım Ayarlar → Cihazlar'da olduğu gibi görünür.
// - Anahtar değişimi: kuantum sonrası karma X25519MLKEM768 önce, sonra X25519, P-384, P-256. Platform X25519MLKEM768'i bilmiyorsa
//   klasik liste kullanılır (açılışta denenir); desteklemeyen telefon klasik yöntemle bağlanır, bağlantı kopmaz. P-256 (secp256r1)
//   TLS 1.3'ün her istemcide bulunması zorunlu tek grubudur (RFC 8446 §9.1): sadece onu bilen uyumlu bir istemci kopmasın diye
//   listenin sonunda durur; gücü X25519 ile aynı düzeydedir (klasik 128 bit) ve sadece istemci üstteki üçünü de bilmiyorsa seçilir.
// - Node sunucu tarafında seçilen grubu söylemez (getEphemeralKeyInfo sunucuda boş). Bu yüzden şifreli portlara gelen bağlantının ilk
//   mesajına (ClientHello: telefonun bildiği gruplar) dokunmadan bakılır ve grup sunucunun seçim kuralıyla HESAPLANIR (ölçülmez;
//   ekranda ve belgede "hesaplanan" diye geçer). Ölçülen değer: Güvenlik raporu (program kendi portuna istemci olarak bağlanır). Kural ölçülerek
//   doğrulandı (guvenlik-denetim "Electron içinde TLS"): BoringSSL sunucu sırasını, OpenSSL önce anahtar payı gelen grubu seçer.
//   Bakılan baytlar sadece gruplar içindir; içerik saklanmaz, kayda yazılmaz.
import tls from "node:tls";
import net from "node:net";

const GRUPLAR_PQ = "X25519MLKEM768:X25519:P-384:P-256";
const GRUPLAR_KLASIK = "X25519:P-384:P-256";
const GRUP_KODU = { 0x11ec: "X25519MLKEM768", 0x001d: "X25519", 0x0018: "P-384", 0x0017: "P-256" };
const SIRA = [0x11ec, 0x001d, 0x0018, 0x0017];
export const BORINGSSL = !!process.versions.electron || process.versions.openssl === "0.0.0";

function grupDene(g) { try { tls.createSecureContext({ ecdhCurve: g }); return true; } catch { return false; } }
export const PQ_VAR = grupDene(GRUPLAR_PQ);

// https.createServer / setSecureContext'e eklenecek seçenekler
export const TLS_SECENEK = {
  minVersion: "TLSv1.3",
  ciphers: "TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256",
  ecdhCurve: PQ_VAR ? GRUPLAR_PQ : GRUPLAR_KLASIK,
};

// ClientHello'dan gruplar ve anahtar payları. buf: ilk TLS kaydı (5 bayt başlık + içerik). Okunamazsa null.
export function istemciMerhabasi(buf) {
  try {
    if (buf[0] !== 0x16 || buf[5] !== 0x01) return null;
    const son = Math.min(buf.length, 5 + buf.readUInt16BE(3));
    let i = 5 + 4 + 2 + 32;                       // el sıkışma başlığı, sürüm, rastgele
    i += 1 + buf[i];                              // oturum kimliği
    i += 2 + buf.readUInt16BE(i);                 // şifre takımları
    i += 1 + buf[i];                              // sıkıştırma
    const uzSon = Math.min(son, i + 2 + buf.readUInt16BE(i)); i += 2;
    const sonuc = { gruplar: [], paylar: [] };
    while (i + 4 <= uzSon) {
      const tur = buf.readUInt16BE(i), boy = buf.readUInt16BE(i + 2), v = i + 4; i = v + boy;
      if (i > uzSon) break;
      if (tur === 0x000a) for (let j = v + 2; j + 2 <= v + 2 + buf.readUInt16BE(v) && j + 2 <= i; j += 2) sonuc.gruplar.push(buf.readUInt16BE(j));
      if (tur === 0x0033) for (let j = v + 2; j + 4 <= i;) { sonuc.paylar.push(buf.readUInt16BE(j)); j += 4 + buf.readUInt16BE(j + 2); }
    }
    return sonuc;
  } catch { return null; }
}

// Sunucunun seçeceği grup (TLS_SECENEK.ecdhCurve sırası ve kütüphanenin kuralı)
export function grupBul(m) {
  if (!m) return null;
  const sira = SIRA.filter((g) => PQ_VAR || g !== 0x11ec);
  const ortak = sira.filter((g) => m.gruplar.includes(g));
  const g = BORINGSSL ? ortak[0] : (ortak.find((x) => m.paylar.includes(x)) ?? ortak[0]);
  return g === undefined ? null : GRUP_KODU[g];
}

// Gelen bağlantıların ilk TLS kaydını bekleyip ClientHello'dan grubu bulan dinleyici. TLS ise "tlsSunucu"ya, değilse
// "duzSunucu"ya (varsa; şifresiz kurulum sayfası) verilir. Aynı port hem şifresiz hem şifreli konuşabilir: sertifika geçişinde
// telefonun yeni sertifikaya güvenip güvenmediği, güvenlik duvarında zaten açık olan kurulum portundan denenir (sertifika.js).
const bilgiler = new Map(); // "adres|port" -> grup (bağlantı kapanınca silinir)
const anahtar = (s) => (s.remoteAddress || "") + "|" + (s.remotePort || "");
export function dinleyici({ tlsSunucu, duzSunucu = null, enCok = 1000 }) {
  const n = net.createServer({ pauseOnConnect: false }, (soket) => {
    let birikim = Buffer.alloc(0), bitti = false;
    const sure = setTimeout(() => { if (!bitti) soket.destroy(); }, 10000);
    const ver = (hedef) => {
      bitti = true; clearTimeout(sure);
      soket.removeListener("data", veriGeldi);
      soket.pause();
      soket.unshift(birikim);
      if (!hedef) return soket.destroy();
      // TLS sunucusu tamponda bekleyen baytları kendisi alır (TLSSocket _init); HTTP sunucusu "data" ile okur, akış yeniden açılır
      hedef.emit("connection", soket);
      if (hedef !== tlsSunucu) soket.resume();
    };
    const veriGeldi = (d) => {
      birikim = Buffer.concat([birikim, d]);
      if (birikim[0] !== 0x16) return ver(duzSunucu);
      if (birikim.length < 5) return;
      const boy = 5 + birikim.readUInt16BE(3);
      if (birikim.length < boy && birikim.length < 5 + 16384) return; // ClientHello birkaç TCP parçasında gelebilir (ML-KEM payı ~1,2 KB)
      const k = anahtar(soket), g = grupBul(istemciMerhabasi(birikim));
      if (g) { bilgiler.set(k, g); soket.once("close", () => bilgiler.delete(k)); }
      ver(tlsSunucu);
    };
    soket.on("data", veriGeldi);
    soket.on("error", () => { /* kopan bağlantı; sunucular kendi hatasını işler */ });
  });
  n.maxConnections = enCok;
  // İçteki HTTP/HTTPS sunucuları kendileri dinlemediği için zaman aşımı denetimi (headersTimeout/requestTimeout, slowloris S10)
  // "listening" olayıyla başlar; dış dinleyici açılınca onlara da bildirilir, kapanınca denetim durdurulur.
  const icler = [tlsSunucu, duzSunucu].filter(Boolean);
  n.on("listening", () => { for (const s of icler) s.emit("listening"); });
  n.on("close", () => { for (const s of icler) s.close(() => {}); });
  return n;
}

// Bir şifreli bağlantının gerçek değerleri: { surum, takim, grup }. Sır içermez.
export function baglantiBilgisi(soket) {
  if (!soket || !soket.encrypted) return null;
  let takim = "";
  try { const c = soket.getCipher(); takim = c.standardName || c.name || ""; } catch { /* kapanmış */ }
  return {
    surum: (() => { try { return soket.getProtocol() || ""; } catch { return ""; } })(),
    takim: takim.replace(/^TLS_/, "").replace(/_SHA\d+$/, "").replace(/_/g, "-"),
    grup: bilgiler.get(anahtar(soket)) || "",
  };
}
