// OBS'e tarayıcı kaynağı olarak verilen yayın ekranlarının tek okuma yeri (iş kartı FK).
// Sayaç, yayın listesi, bilgi bandı, ilerleme çubuğu ve uyarı ekranı tanımları kendi parçalarının içinde durur (sayaclar.js, listeler.js,
// yayin-ekranlari.js); her parça açılışta buraya bir okuyucu kaydeder. Burası sadece okur: kimlik ve ad.
// Kullananlar: "OBS'e hepsini gönder" (obs-esitle.js istenenler) ve kendi sahne şablonundaki ekran/sayaç kutusu (sahneler.js).
// Sahne tarifleri de buradan okunur: sahneler.js açılışta { liste, coz, kur } kaydeder, obs-esitle.js kullanır (iki parça birbirini içe aktarmaz).
// Adres ve kaynak adı, tek tek "OBS'e ekle" yoluyla (ekranlar.js ekranKaynakEkle + arayüzdeki ad) birebir aynı kurulur:
// iki yol birbirinin kurduğunu "Değişmiş" sanmasın.
import { ayar, ortakAl } from "./ayarlar.js";
import { T } from "./dil.js";

const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/; // ekranlar.js ekranKaynakEkle ile aynı
const okuyucular = new Map(); // tur -> () => [{ id, ad }]

// Ekran türleri: sayfa, adresteki anahtarlar, kaynak adının dil anahtarı (arayüzdeki "OBS'e ekle" ile aynı)
const TURLER = {
  sayac: { sayfa: "sayac.html", ekran: "sayac", anahtar: "sayac", ad: (dil, a) => T(dil, "a.sayaclar.obsKaynakAdi", { ad: a }) },
  liste: { sayfa: "liste.html", ekran: "liste", anahtar: "liste", ad: (dil, a) => T(dil, "a.listeler.obsKaynakAdi", { ad: a }) },
  bilgiBandi: { sayfa: "bant.html", ekran: "bilgiBandi", anahtar: "bant", ad: (dil, a) => T(dil, "a.yayinEkranlari.bant") + " · " + a },
  ilerleme: { sayfa: "ilerleme.html", ekran: "ilerleme", anahtar: "cubuk", ad: (dil, a) => T(dil, "a.yayinEkranlari.cubuk") + " · " + a },
  // Uyarılar (uyarilar.js, PB 4b): tek ekran, kimliği hep "uyarilar"
  uyari: { sayfa: "uyari.html", ekran: "uyari", anahtar: "uyari", ad: (dil) => T(dil, "a.uyarilar.obsKaynakAdi") },
};
export const EKRAN_TURLERI = Object.keys(TURLER);

export function ekranOkuyucuKaydet(tur, oku) { if (TURLER[tur]) okuyucular.set(tur, oku); }

// Ekranlar bölümündeki ekranlar (Başlıyor, Mola, kullanıcının kendi ekranları): ortak ayardan
export function yayinEkranlari() {
  const l = ((ortakAl().V || {}).ekranlar || {}).liste;
  return (Array.isArray(l) ? l : []).filter((e) => e && typeof e.id === "string" && e.id).map((e) => ({ id: e.id, ad: String(e.ad || "ekran") }));
}

// Bir türün tanımları; kimliği tek tek yolun kabul etmediği tanım atlanır
export function tanimlar(tur) {
  const oku = okuyucular.get(tur);
  let l = [];
  try { l = oku ? oku() : []; } catch { l = []; }
  return (Array.isArray(l) ? l : []).filter((t) => t && typeof t.id === "string" && KIMLIK.test(t.id)).map((t) => ({ id: t.id, ad: String(t.ad || "") }));
}

// Tek tek "OBS'e ekle"nin kurduğu adres ve kaynak adı (ekranlar.js ekranKaynakEkle: ad 40 harfe kesilir, önüne "yongastream · ")
export function ekranAdresi(tur, id) {
  const k = TURLER[tur];
  return `http://localhost:${ayar.port}/mevcut/${k.sayfa}?ekran=${k.ekran}&${k.anahtar}=${id}`;
}
export function ekranKaynakAdi(tur, ad, dil) { return "yongastream · " + String(TURLER[tur].ad(dil, ad)).slice(0, 40); }

// Sahne tarifleri (sahneler.js): liste() → tarifler, coz(tarif, inputs) → { secim, logoUuid } | null, kur(tarif) → kurulan sahne
let sahneKaynagi = null;
export function sahneTarifKaynagiKaydet(k) { sahneKaynagi = k; }
export function sahneTarifKaynagi() { return sahneKaynagi; }
