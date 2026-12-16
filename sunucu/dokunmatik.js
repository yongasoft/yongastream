// Dokunmatik yüzey (touchpad, MAKRO-PLAN 3.2d) ve akıcı tekerleğin ortak birikim hesabı.
//
// Tanım (ad, hız, ivme, kaydırma hızı) makrolar.json "kontroller" listesinde tur "dokunmatik" olarak durur; yazma sadece bilgisayardan
// (makro.js makrolarKaydet, ws.yerel). Telefon sadece şunu yollar: { tip: "dokunmatik", id, dx, dy, k, e }
//   dx, dy: parmağın bu karedeki göreli hareketi (CSS pikseli, tam sayı); k: iki parmak dikey kaydırma (CSS pikseli); e: SABİT eylem adı
//   (EYLEMLER). Mutlak konum, tuş ya da işlem bilgisi yoktur. Hız/ivme sunucuda uygulanır; sınırlar ölçeklemeden SONRA da uygulanır.
// Güvenlik (hepsi burada):
//   - Sadece ws.yerel ya da ws.sifreli (sifreliMi). Şifresiz bağlantı reddedilir, kayda yazılır.
//   - Mesaj başına: |dx|,|dy|,|k| en çok EN_COK_MESAJ_HAM (fazlası kırpılır); ölçeklenmiş hareket en çok EN_COK_MESAJ_PX.
//   - Saniyede: toplam hareket EN_COK_SANIYE_PX, mesaj EN_COK_SANIYE_MESAJ, tık EN_COK_SANIYE_TIK; kaydırma akıcı tekerlekle aynı
//     bütçe (saniyede EN_COK_SANIYE_ADIM çentik karşılığı). Aşan atılır, kuyruk yok.
//   - Basılı sol tuş (sürükleme) tek bir bağlantıya aittir; o bağlantı kopunca, sayfa gizlenince (telefon "birak" yollar),
//     "Hepsini durdur"da ve EN_COK_BASILI_MS dolunca sunucu bırakır. Başka bir cihaz basarsa önceki bırakılır.
//   - "Hepsini durdur"dan sonra 1 sn yolda olan mesajlar atılır (kesikMi).
import { T } from "./dil.js";

export const TEKERLEK_BIRIM = 120;
// Akıcı tekerlek: tek olayda en az kaç birim, parmak durunca kalan ne zaman sıfırlanır
export const AKICI_EN_AZ = 10, AKICI_KALAN_MS = 300;
// Tekerlek ve dokunmatik yüzey kaydırması aynı saniye bütçesini kullanır (çentik karşılığı)
export const EN_COK_SANIYE_ADIM = 50;

export const EN_COK_MESAJ_HAM = 150, EN_COK_MESAJ_PX = 400, EN_COK_SANIYE_PX = 9000;
export const EN_COK_SANIYE_MESAJ = 150, EN_COK_SANIYE_TIK = 12, EN_COK_BASILI_MS = 20000;
// Hız 100 iken bir CSS pikseli kaç ekran pikseli; kaydırma 100 iken bir CSS pikseli kaç tekerlek birimi (50 px ≈ bir çentik)
const TABAN_HIZ = 1.6, TABAN_KAYDIRMA = TEKERLEK_BIRIM / 50;
export const DOKUNMATIK_TANIM = {
  hiz: { en: 20, enCok: 400, varsayilan: 100 }, ivme: { en: 0, enCok: 100, varsayilan: 40 }, kaydirma: { en: 20, enCok: 400, varsayilan: 100 },
};
// Telefonun yollayabileceği eylem adları (SABİT). Değer: islemler.js DOKUNMATIK_ISLEMLERI'ndeki ad.
const EYLEMLER = { sol: "solTik", sag: "sagTik", bas: "solBas", birak: "solBirak" };

// Kütüphanedeki hazır dokunmatik yüzeyin kimliği: tanımı kaydedilmemişse varsayılan ayarla çalışır (bilgisayarda değiştirilince kaydedilir)
export const DOKUNMATIK_VARSAYILAN = "dokunmatik";
export function dokunmatikVarsayilan() { return { id: DOKUNMATIK_VARSAYILAN, ad: "Dokunmatik yüzey", tur: "dokunmatik", ...dokunmatikAyarDogrula({}) }; }
// Tanım alanlarını doğrular (makro.js kontrolDogrula çağırır)
export function dokunmatikAyarDogrula(k) {
  const o = {};
  for (const [ad, t] of Object.entries(DOKUNMATIK_TANIM)) {
    const n = Math.round(Number(k[ad]));
    o[ad] = Number.isFinite(n) ? Math.max(t.en, Math.min(t.enCok, n)) : t.varsayilan;
  }
  return o;
}

// ---------- Akıcı tekerleğin birikimi (makro.js akiciGirdi ve dokunmatik yüzey kaydırması ortak kullanır) ----------
// Küçük parçalar biriktirilir; anahtar (kontrol + yön) değişince ya da AKICI_KALAN_MS boyunca mesaj gelmeyince sıfırlanır.
// birim: bu seferki pozitif tekerlek birimi. Dönen: şimdi gönderilecek tam birim (0: henüz yok).
export function akiciBirikim(ws, anahtar, birim, simdi) {
  let kl = ws.akiciKalan;
  if (!kl || kl.anahtar !== anahtar || simdi - kl.z > AKICI_KALAN_MS) kl = ws.akiciKalan = { anahtar, birim: 0, z: simdi };
  kl.z = simdi; kl.birim += birim;
  if (kl.birim < AKICI_EN_AZ) return 0;
  const n = Math.floor(kl.birim);
  kl.birim -= n;
  return n;
}

function sayi(x) { const n = Math.trunc(Number(x)); return Number.isFinite(n) ? Math.max(-EN_COK_MESAJ_HAM, Math.min(EN_COK_MESAJ_HAM, n)) : 0; }

// d: { islem(ad, x, y), fareBirak(), kontrolBul(id), sifreliMi(ws), kesikMi(), hata(ws, id, metin, kayda), kayit, gonder, simdi?, zamanla? }
export function dokunmatikKur(d) {
  const simdi = d.simdi || Date.now;
  const zamanla = d.zamanla || ((f, ms) => { const z = setTimeout(f, ms); if (z.unref) z.unref(); return z; });
  const iptal = d.iptal || clearTimeout;
  let basili = null; // { ws, z, sure } — basılı sol tuş kimin

  function birak(neden) {
    if (!basili) return false;
    const b = basili; basili = null;
    iptal(b.sure);
    try { d.islem("solBirak"); } catch { /* aşağıda yine de bırakılır */ }
    d.fareBirak();
    if (neden === "sure") {
      d.gonder(b.ws, { tip: "dokunmatikSonuc", ok: false, birakildi: true, hata: T(b.ws, "sunucu.dokunmatik.c.basiliAsildi", { sayi: EN_COK_BASILI_MS / 1000 }) });
      d.kayit.uyari("Dokunmatik yüzey: basılı tuş süre sınırında bırakıldı", b.ws.cihaz ? b.ws.cihaz.ad : "?");
    } else if (neden && neden !== "telefon") d.gonder(b.ws, { tip: "dokunmatikSonuc", ok: true, birakildi: true });
    return true;
  }

  // Bağlantı başına saniyelik sayaç
  function sayac(ws, t) {
    const s = ws.dokunmatikSayac || (ws.dokunmatikSayac = { bas: t, px: 0, mesaj: 0, tik: 0 });
    if (t - s.bas >= 1000) { s.bas = t; s.px = 0; s.mesaj = 0; s.tik = 0; }
    return s;
  }
  function kaydirmaSayac(ws, t) {
    const s = ws.kontrolSayac || (ws.kontrolSayac = { bas: t, n: 0 });
    if (t - s.bas >= 1000) { s.bas = t; s.n = 0; s.mesaj = 0; }
    return s;
  }

  function girdi(ws, m) {
    const id = String(m.id || "").slice(0, 24);
    // "birak" hiçbir kontrole takılmaz (bir şey çalıştırmaz, sadece bırakır): mesaj aşağıda reddedilse de bırakılır
    const birakIstegi = m.e === "birak" && basili && basili.ws === ws;
    const reddet = () => { if (birakIstegi) birak("telefon"); };
    if (!d.sifreliMi(ws)) {
      reddet();
      return d.hata(ws, id, "Dokunmatik yüzey sadece şifreli bağlantıdan çalışır. Uygulamayı telefondaki kısayoldan (https) aç.",
        () => d.kayit.uyari("Şifresiz bağlantıdan gelen dokunmatik yüzey komutu reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`));
    }
    const k = d.kontrolBul(id);
    if (!k || k.tur !== "dokunmatik") { reddet(); return d.hata(ws, id, "Bu dokunmatik yüzeyin tanımı bilgisayarda yok; silinmiş olabilir"); }
    if (d.kesikMi()) return reddet();
    const t = simdi(), s = sayac(ws, t);
    if (++s.mesaj > EN_COK_SANIYE_MESAJ) return reddet();
    try {
      // 1) Hareket (eylemden önce: telefon sırayı korur, "bas"tan önceki hareket önce gider)
      const dx = sayi(m.dx), dy = sayi(m.dy);
      if (dx || dy) hareket(ws, k, dx, dy, s);
      // 2) Kaydırma: akıcı tekerlekle aynı birikim ve aynı saniye bütçesi
      const ky = sayi(m.k);
      if (ky) kaydir(ws, k, ky, t);
      // 3) Eylem
      if (m.e != null) eylem(ws, String(m.e), s, t);
    } catch (h) {
      reddet();
      d.hata(ws, id, h.message, () => d.kayit.hata("[makro] Dokunmatik yüzey işlemi yapılamadı", `${k.ad}: ${h.message}`));
    }
  }

  function hareket(ws, k, dx, dy, s) {
    // İvme: bu karedeki hareket büyüdükçe çarpan artar (2 px altı ivmesiz, 30 px'te tam)
    const boy = Math.hypot(dx, dy), ivme = (k.ivme / 100) * Math.max(0, Math.min(1, (boy - 2) / 28));
    const c = TABAN_HIZ * (k.hiz / 100) * (1 + 1.5 * ivme);
    const kl = ws.dokunmatikKalan || (ws.dokunmatikKalan = { x: 0, y: 0 });
    let fx = dx * c + kl.x, fy = dy * c + kl.y;
    let x = Math.trunc(fx), y = Math.trunc(fy);
    kl.x = fx - x; kl.y = fy - y;
    // Mesaj başına sınır (ölçeklemeden sonra), sonra saniyelik toplam
    const buyuk = Math.max(Math.abs(x), Math.abs(y));
    if (buyuk > EN_COK_MESAJ_PX) { x = Math.round(x * EN_COK_MESAJ_PX / buyuk); y = Math.round(y * EN_COK_MESAJ_PX / buyuk); kl.x = kl.y = 0; }
    const kalan = EN_COK_SANIYE_PX - s.px, top = Math.abs(x) + Math.abs(y);
    if (kalan <= 0) { kl.x = kl.y = 0; return; }
    if (top > kalan) { x = Math.trunc(x * kalan / top); y = Math.trunc(y * kalan / top); kl.x = kl.y = 0; }
    if (!x && !y) return;
    s.px += Math.abs(x) + Math.abs(y);
    d.islem("hareket", x, y);
  }

  function kaydir(ws, k, ky, t) {
    // ky > 0: parmaklar yukarı → sayfa aşağı (dokunmatik ekrandaki gibi); tekerlekte aşağı = eksi
    const s = kaydirmaSayac(ws, t);
    const birimHam = Math.abs(ky) * TABAN_KAYDIRMA * (k.kaydirma / 100);
    const pay = Math.min(birimHam / TEKERLEK_BIRIM, EN_COK_SANIYE_ADIM - s.n); // çentik karşılığı; aynı sayaçtan düşer
    if (pay <= 0) return;
    s.n += pay;
    const yon = ky > 0 ? -1 : 1;
    const n = akiciBirikim(ws, k.id + ":dokunmatik:" + yon, pay * TEKERLEK_BIRIM, t);
    if (n) d.islem("kaydir", yon * n);
  }

  function eylem(ws, e, s, t) {
    if (!Object.prototype.hasOwnProperty.call(EYLEMLER, e)) return; // bilinmeyen ad: sessizce yok sayılır
    if (e === "birak") { if (basili && basili.ws === ws) birak("telefon"); return; }
    if (++s.tik > EN_COK_SANIYE_TIK) return;
    if (e === "bas") {
      if (basili) birak(basili.ws === ws ? "telefon" : "baska");
      d.islem("solBas");
      basili = { ws, z: t, sure: zamanla(() => birak("sure"), EN_COK_BASILI_MS) };
      return;
    }
    // Tık basılıyken gelirse önce sürükleme biter
    if (basili && basili.ws === ws) birak("telefon");
    d.islem(EYLEMLER[e]);
  }

  // Bağlantı kopunca: o bağlantının basılı tuşu bırakılır
  function baglantiKapandi(ws) {
    if (basili && basili.ws === ws) { birak("kopma"); d.kayit.uyari("Bağlantı koptu, dokunmatik yüzeyde basılı fare tuşu bırakıldı", ws.cihaz ? ws.cihaz.ad : "?"); }
  }
  // "Hepsini durdur": basılı tuş bırakılır (yolda olan mesajları makro.js kesikMi ile atar)
  function durdur() { const b = birak("durdur"); d.fareBirak(); return b; }

  return { girdi, baglantiKapandi, durdur, basiliMi: () => !!basili };
}
