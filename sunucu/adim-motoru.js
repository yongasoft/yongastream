// Adım motoru: bir adım listesini bilgisayarda sırayla çalıştırır. Otomasyonlar (otomasyon.js) ve makrolar (makro.js) aynı motoru kullanır.
// Korumalar (her kullanan kendi sınırını verir): adım sayısı, toplam süre, aynı anda çalışan sayısı,
// aynı liste iki kez çalışmaz, hata veren adımda durur, durdurulunca bekleme dahil hemen biter.
// Adımların ne yaptığını motor bilmez; her adım adimCalistir(a, c, uyu) ile kullanan tarafa sorulur.
//
// motorKur({ ad, enCokAdim, enCokSure, sureYazi, enCokAyniAnda, adimCalistir, degisti, bitti })
//   degisti(): çalışan listesi ya da adım değişti (bütün cihazlara bildirmek için)
//   bitti(id, c, hata): liste bitti, durduruldu ya da hata verdi (c.iptal: durduruldu mu, c.sureAsildi: süre doldu mu)
import { kayit } from "./kayit.js";

import { dilHatasi } from "./dil.js";
export function motorKur({ ad, enCokAdim, enCokSure, sureYazi, enCokAyniAnda, adimCalistir, degisti, bitti }) {
  const calisan = new Map(); // id -> { ad, adim, toplam, iptal, uyandir, ...ek }

  // Durdurulabilir bekleme: iptal edilince hemen uyanır
  function uyu(c, ms) {
    return new Promise((coz) => {
      if (c.iptal) return coz();
      const z = setTimeout(() => { c.uyandir = null; coz(); }, ms);
      c.uyandir = () => { clearTimeout(z); c.uyandir = null; coz(); };
    });
  }

  // id: listenin kimliği, tanimAd: ekranda görünen adı, adimlar: ham adım listesi, ek: c'ye eklenecek alanlar (tetikleyen bağlantı gibi)
  function baslat(id, tanimAd, adimlarHam, ek) {
    const adimlar = (Array.isArray(adimlarHam) ? adimlarHam : []).filter((a) => a && typeof a.tur === "string").slice(0, enCokAdim);
    if (!adimlar.length) throw dilHatasi("sunucu.adimMotoru.adimYok." + ad);
    if (calisan.has(id)) throw dilHatasi("sunucu.adimMotoru.zatenCalisiyor." + ad);
    if (calisan.size >= enCokAyniAnda) throw dilHatasi("sunucu.adimMotoru.enFazla." + ad, { sayi: enCokAyniAnda });
    const c = { ...ek, ad: String(tanimAd || ad).slice(0, 40), adim: 0, toplam: adimlar.length, iptal: false, sureAsildi: false, uyandir: null };
    calisan.set(id, c);
    // Toplam süre sınırı: uzun bir beklemenin ortasında da durdurur
    const sinir = setTimeout(() => { c.sureAsildi = true; durdur(id); }, enCokSure);
    (async () => {
      let hata = null;
      try {
        for (let i = 0; i < adimlar.length && !c.iptal; i++) {
          c.adim = i + 1; degisti();
          await adimCalistir(adimlar[i], c, (ms) => uyu(c, ms));
        }
        if (c.sureAsildi) throw dilHatasi("sunucu.adimMotoru.sureAsildi." + ad);
      } catch (h) { hata = h; }
      clearTimeout(sinir);
      calisan.delete(id); degisti();
      bitti(id, c, hata);
    })().catch((h) => kayit.hata(`[${ad}] bölümünde hata`, h && h.stack || h));
    return c;
  }

  function durdur(id) {
    const c = calisan.get(id);
    if (!c) return false;
    c.iptal = true; if (c.uyandir) c.uyandir();
    return true;
  }

  function hepsiniDurdur() { let n = 0; for (const id of [...calisan.keys()]) if (durdur(id)) n++; return n; }

  return { baslat, durdur, hepsiniDurdur, calisan };
}
