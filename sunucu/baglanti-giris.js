// Kodla girişin ortak parçaları (akış baglantilar.js'te): platform cevabının biçim denetimi ve çıkışta iznin platformda bitirilmesi.
import { SINIR, temizle } from "./baglanti-olay.js";
import { DENEME } from "./ortam.js";

// Platformdan gelen giriş cevapları da güvenilmeyen girdidir: biçim ve boy denetlenir
export const JETON = /^[\x21-\x7e]{1,2048}$/;
export const jetonGecerli = (j) => !!j && typeof j === "object" && JETON.test(String(j.erisim)) && JETON.test(String(j.yenileme));
export const hesapGecerli = (h) => !!h && typeof h === "object" && typeof h.ad === "string" && h.ad.length <= SINIR.kullanici && !!temizle(h.ad) &&
  typeof h.kimlik === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(h.kimlik);
// Kullanıcıya gösterilen onay adresi: sadece https (kopya ortamda sahte platform için 127.0.0.1)
export const adresGecerli = (a) => typeof a === "string" && a.length <= 300 && (/^https:\/\/[a-z0-9.-]+(\/[\x21-\x7e]*)?$/i.test(a) ||
  (DENEME && /^http:\/\/127\.0\.0\.1:\d{2,5}(\/[\x21-\x7e]*)?$/.test(a))) && !/["'<>\\`]/.test(a);
export const saniye = (x, en, ek, yok) => Number.isFinite(x) && x > 0 ? Math.min(Math.max(x, en), ek) : yok;

// "Bağlantıyı kes" (DT F1) platformdaki izni de bitirir; yerel silme baglantilar.js'te hemen yapılır. Jetonun nasıl öldürüleceğini parça
// bilir (giris.birak; platform belgesine göre). suren: çıkış anında yolda olan yenileme isteği; cevabındaki yeni jetonlar yaşamaya devam
// etmesin diye beklenir ve onlar iptal edilir. Döner: platform iznin bittiğini doğruladı mı (hata, ağ yok, belirsiz cevap: false →
// kullanıcı uyarılır). Hiç atmaz.
// Süren çıkışlar surenCikislar'da durur: "Verileri sıfırla" (yedek.js) program yeniden başlamadan önce bitmelerini bekler.
export const surenCikislar = new Set();
export function platformdaKes(giris, jeton, suren) {
  const is = kes(giris, jeton, suren).finally(() => surenCikislar.delete(is));
  surenCikislar.add(is);
  return is;
}
async function kes(giris, jeton, suren) {
  try {
    const y = suren ? await suren.catch(() => null) : null;
    const yeni = y && !y.gecersiz ? { erisim: y.erisim, yenileme: y.yenileme || jeton.yenileme } : null;
    return (await giris.birak(jetonGecerli(yeni) ? yeni : { erisim: jeton.erisim, yenileme: jeton.yenileme })) === true;
  } catch { return false; }
}
