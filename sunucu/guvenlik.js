import crypto from "node:crypto";

// Ortak güvenlik kontrolleri: HTTP istekleri (istekler.js) ve telefon bağlantıları (baglanti.js) aynı kontrolleri kullanır.
// Burada bir kontrolü gevşetmek iki yeri birden etkiler.

// Adres hilesine (DNS rebinding) karşı: sunucuya sadece "localhost" ya da doğrudan IP adresiyle gelinebilir.
// Kötü niyetli bir site kendi alan adını bu bilgisayara yönlendirip "bu bilgisayar" gibi görünmeye çalışırsa
// istekteki adres (Host) bir alan adı olur ve reddedilir. Telefonlar zaten IP adresiyle bağlanır.
export function adresGecerli(istek) {
  const h = String(istek.headers.host || "").toLowerCase().replace(/:\d+$/, "");
  return h === "localhost" || h === "[::1]" || /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
}

// Başka bir web sitesi tarayıcı üzerinden bu sunucuya bağlanamasın: Origin, adresle aynı olmalı. Origin'i hiç olmayan
// bağlantı (tarayıcı olmayan bir program) da reddedilir; bilgisayarın kendisinden gelen bağlantı anahtarsız tam yetkili
// olduğu için. Bütün meşru istemciler tarayıcıdır ve Origin gönderir: Electron penceresi, telefon/bilgisayar tarayıcısı,
// OBS'teki tarayıcı kaynağı (mevcut/ sayfaları).
export function kaynakGecerli(istek, guvenli) {
  return istek.headers.origin === `${guvenli ? "https" : "http"}://${istek.headers.host}`;
}

// Yerel belirteç: "bilgisayarın kendisi" (tam yetki) sadece adrese bakılarak verilmez; localhost'tan gelen
// bağlantı ayrıca bu gizli değeri bilmelidir. Her açılışta rastgele üretilir, sadece bellekte durur: diske, kayda ve telefona
// gitmez. Electron penceresi ön yüklemeden (masaustu/onyukle.cjs, sadece programın kendi sayfası) alır. Electron'suz açılışta
// (BASLAT.bat) başlatıcı rastgele bir değeri YONGA_YEREL ortam değişkeniyle verir ve tarayıcıyı adresin "#" sonrasında onunla açar;
// değer alt süreçlere geçmesin diye okununca ortamdan silinir. Belirteçsiz localhost bağlantısı tam yetki almaz: OBS ekran
// sayfaları kendi dar rolüyle (sadece ekran ayarı okuma) girer, diğerleri eşleşmemiş cihaz gibi reddedilir.
export const YEREL_BELIRTEC = /^[A-Za-z0-9]{32,128}$/.test(process.env.YONGA_YEREL || "") ? process.env.YONGA_YEREL : crypto.randomBytes(32).toString("hex");
delete process.env.YONGA_YEREL;
const belirtecBuf = Buffer.from(YEREL_BELIRTEC);
export function yerelBelirtecDogru(b) {
  if (typeof b !== "string" || b.length !== YEREL_BELIRTEC.length) return false;
  return crypto.timingSafeEqual(Buffer.from(b), belirtecBuf);
}

// İstek bilgisayarın kendisinden mi geliyor (localhost)? Sadece adres: tam yetki için yerelBelirtecDogru de gerekir.
export function yerelMi(istek) {
  const a = istek.socket.remoteAddress || "";
  return a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";
}
