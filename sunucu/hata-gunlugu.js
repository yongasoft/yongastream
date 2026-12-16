// yongastream · sunucu/hata-gunlugu.js · Hata günlüğünün cihazlara bakan kapısı (HG 1. parça)
// Günlüğün kendisi kayit.js'te. Bu parça üç mesajı karşılar:
//   hataKaydi  arayüzün yakaladığı hata (bilgisayardaki pencere ya da eşleşmiş telefon/tablet; arayuz/js/hata-yakalayici.js)
//   gunlukOku  günlüğün son satırları: sadece bilgisayar ya da Sahip cihaz (tanimYazabilir); Normal ve Kilitli okuyamaz
//   gunlukAyar günlüğün kaç gün tutulacağı (1–30): sadece bilgisayarın kendisi (ws.yerel)
// Telefondan gelen kayıt güvenilmeyen girdidir: sadece bilgisayardan ya da şifreli bağlantıdan; boy sınırı (mesaj 8 KB, alan alan
// kısaltılır), hız sınırı (bağlantı başına 10 kayıtlık kova, 3 sn'de bir dolar; saatte en fazla 120); türler izinli listeden;
// düz metin olarak saklanır (kontrol karakterleri ve satır sonları atılır, süzgeçten geçer), hiçbir zaman çalıştırılmaz.
// Sınırı aşan kayıt sessizce düşer; bağlantı başına bir kez günlüğe uyarı yazılır.
import { kayit } from "./kayit.js";
import { gonder } from "./yayin.js";
import { tanimYazabilir } from "./roller.js";
import { tirnakGizle } from "./suzgec.js";
import { T } from "./dil.js";

export const HATA_KAYDI_EN_BUYUK = 8 * 1024;
const KOVA = 10, DOLMA_MS = 3000, SAATLIK = 120;
const TURLER = ["hata", "uyari"];
// Arayüzün bildirdiği olay türleri (yakalayıcıdaki adlarla aynı); bilinmeyen tür "diger" olur
const OLAYLAR = { sayfaHatasi: "Sayfa hatası", soz: "Reddedilen söz", konsol: "Konsol hatası", komut: "Komut başarısız", // dil-tr
  zamanAsimi: "Komut zaman aşımı", baglanti: "Bağlantı koptu", dinleyici: "Mesaj dinleyicisi hatası", isaret: "Kullanıcı işareti (bir şey ters gitti)", // dil-tr
  donma: "Arayüz dondu", ciftPencere: "Aynı pencere iki kez açık", karartma: "Kapanmayan karartma", bolum: "Bölüm hata yalıtımına düştü", diger: "Arayüz hatası" }; // dil-tr
const ORTAM = ["bolum", "pencere", "tema", "dil", "surum", "cihaz"];

const metin = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, n) : "";

function hizUygun(ws) {
  const simdi = Date.now();
  const h = ws.hataKovasi || (ws.hataKovasi = { kova: KOVA, son: simdi, saatBas: simdi, saatSayi: 0 });
  h.kova = Math.min(KOVA, h.kova + (simdi - h.son) / DOLMA_MS); h.son = simdi;
  if (simdi - h.saatBas > 3600000) { h.saatBas = simdi; h.saatSayi = 0; }
  if (h.kova < 1 || h.saatSayi >= SAATLIK) return false;
  h.kova -= 1; h.saatSayi++;
  return true;
}
function birKezUyar(ws, alan, mesaj) {
  if (ws[alan]) return; ws[alan] = true;
  kayit.uyari(mesaj, ws.cihaz ? ws.cihaz.ad : ws.adres);
}

export function hataGunluguKur() {
  const TIPLER = ["hataKaydi", "gunlukOku", "gunlukAyar"];

  // boyut: mesajın ham uzunluğu (komutlar.js isle); yoksa yeniden ölçülür
  function hataKaydi(ws, m, boyut) {
    if (!ws.yerel && !ws.sifreli) return birKezUyar(ws, "hataRedSifresiz", "[gunluk] Şifresiz bağlantıdan gelen hata kaydı yazılmadı"); // dil-tr
    const boy = boyut || JSON.stringify(m).length;
    if (boy > HATA_KAYDI_EN_BUYUK) return birKezUyar(ws, "hataRedBuyuk", `[gunluk] Çok büyük hata kaydı yazılmadı (${Math.round(boy / 1024)} KB)`); // dil-tr
    if (!hizUygun(ws)) return birKezUyar(ws, "hataRedHiz", "[gunluk] Çok sık hata kaydı geldi, fazlası yazılmadı"); // dil-tr
    const tur = TURLER.includes(m.tur) ? m.tur : "uyari";
    const olay = Object.hasOwn(OLAYLAR, m.olay) ? m.olay : "diger";
    const iz = Array.isArray(m.iz) ? m.iz.slice(-15).map((x) => metin(x, 60)).filter(Boolean) : [];
    const o = m.ortam && typeof m.ortam === "object" && !Array.isArray(m.ortam) ? m.ortam : {};
    const ortam = ORTAM.map((k) => { const v = metin(o[k], 40); return v ? `${k}=${v}` : ""; }).filter(Boolean).join(" ");
    const ayrinti = tirnakGizle(metin(m.mesaj, 300)) + (m.yer ? " @ " + metin(m.yer, 120) : "") + (m.ek ? " | " + tirnakGizle(metin(m.ek, 1200)) : "");
    // Taraf sunucunun bildiğinden: cihazın kendi beyanına güvenilmez
    const taraf = ws.yerel ? "arayuz-bilgisayar" : "arayuz-cihaz";
    kayit.taraftan(taraf, tur, OLAYLAR[olay], ayrinti + (ortam ? " | " + ortam : ""), iz);
  }

  function mesaj(ws, m, boyut) {
    if (m.tip === "hataKaydi") return hataKaydi(ws, m, boyut);
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (m.tip === "gunlukOku") {
      if (!tanimYazabilir(ws)) {
        birKezUyar(ws, "gunlukOkuRed", "[gunluk] Okuma yetkisi olmayan cihazın günlük isteği reddedildi"); // dil-tr
        return gonder(ws, { tip: "gunluk", istek, ok: false, hata: T(ws, "sunucu.gunluk.c.okumaYetki") });
      }
      const n = Number.isInteger(m.n) && m.n > 0 ? Math.min(m.n, 1000) : 300;
      return gonder(ws, { tip: "gunluk", istek, ok: true, gun: kayit.gun(), satirlar: kayit.satirlar(n) });
    }
    if (m.tip === "gunlukAyar") {
      if (!ws.yerel) return gonder(ws, { tip: "gunlukAyar", istek, ok: false, hata: T(ws, "sunucu.gunluk.c.ayarYetki") });
      const ok = kayit.gunAyarla(m.gun);
      if (ok) kayit.bilgi("[gunluk] Günlük süresi değişti", m.gun + " gün");
      return gonder(ws, { tip: "gunlukAyar", istek, ok, gun: kayit.gun() });
    }
  }
  return { TIPLER, mesaj };
}
