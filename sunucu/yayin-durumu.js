// "Şu an yayın var mı, Sohbet'e bakan var mı?" (kart YD E3, E4). Bilen parça kendini kaynakKoy ile tanıtır (obs.js, coklu-yayin.js,
// sohbet.js); soran (yedek.js, masaustu/ana.mjs, baglantilar/youtube.js) parçaları tanımadan buradan okur. Açılamayan parça "yok" sayılır.
const kaynaklar = new Map();
export function kaynakKoy(ad, fn) { kaynaklar.set(ad, fn); }
const sor = (ad) => { try { return kaynaklar.has(ad) && !!kaynaklar.get(ad)(); } catch { return false; } };

// obs: OBS yayında (platforma yeniden bağlanırken de); coklu: çoklu yayına OBS'ten yayın geliyor
export function yayinDurumu() { return { obs: sor("obs"), coklu: sor("coklu") }; }
export function yayindaMi() { const y = yayinDurumu(); return y.obs || y.coklu; }
export function sohbetAcikMi() { return sor("sohbet"); }
