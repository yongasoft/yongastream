// Parça yönetimi: sunucu birbirinden bağımsız parçalardan (bölümlerden) oluşur.
// Bir parça açılırken ya da çalışırken hata verirse kayda hangi parça olduğu yazılır,
// o parça "çalışmıyor" diye işaretlenir ve diğer parçalar çalışmaya devam eder.
import { kayit } from "./kayit.js";

import { dilHatasi } from "./dil.js";
const durumlar = new Map(); // parça adı -> { calisiyor, hata }

// Parçayı açar. Hata verirse null döner (çağıran taraf o parçayı yokmuş gibi davranır).
export function parcaAc(ad, kur) {
  try {
    // Duman testi (§18): sadece kuru kipte ve ortam değişkeniyle bir bölüm bilerek bozulabilir; telefondan/ayardan açılamaz
    if (process.env.YONGA_KURU === "1" && process.env.YONGA_BOZUK_BOLUM === ad) throw dilHatasi("sunucu.parca.dumanTestiBolumBilerek");
    const api = kur();
    durumlar.set(ad, { calisiyor: true, hata: "" });
    return api;
  } catch (h) { return parcaAcilamadi(ad, h); }
}

// Parça açılamadı (kurulurken ya da dosyası yüklenirken hata): "çalışmıyor" diye işaretle, kayda yaz
export function parcaAcilamadi(ad, h) {
  durumlar.set(ad, { calisiyor: false, hata: String(h && h.message || h) });
  kayit.hata(`[${ad}] bölümü açılamadı; diğer bölümler çalışmaya devam ediyor`, h && h.stack || h);
  return null;
}

// Çalışırken yakalanan hatayı parçanın adıyla kayda yazar
export function parcaHatasi(ad, h) {
  kayit.hata(`[${ad}] bölümünde hata`, h && h.stack || h);
}

// Olay dinleyicisi ve zamanlayıcı gibi "kimsenin beklemediği" işleri sarar: hata (eşzamanlı ya da sonradan gelen)
// parçanın adıyla kayda yazılır, program ve diğer parçalar etkilenmez.
// Sonucu beklenen işlerde kullanılmaz (hatayı yutardı).
export function korumali(ad, is) {
  return function (...arg) {
    try {
      const s = is.apply(this, arg);
      if (s && typeof s.then === "function") return s.catch((h) => parcaHatasi(ad, h));
      return s;
    } catch (h) { parcaHatasi(ad, h); }
  };
}

// Parça varsa işi çalıştırır, hata verirse parçanın adıyla kayda yazar. Parça yoksa (açılamamışsa) hiçbir şey yapmaz.
export function parcadaCalistir(parca, ad, is) {
  if (!parca) return undefined;
  try { return is(parca); } catch (h) { parcaHatasi(ad, h); return undefined; }
}

export function parcaDurumlari() { return Object.fromEntries(durumlar); }
