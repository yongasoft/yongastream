// Programın OBS'te açtığı sabit öğeler (16.12): kayan bant, sosyal bant, kesme işareti, tam ekran yardımcı sahneleri, toplu göndermenin
// sahnesi, ses efekti. Ad programın dilinde konur. Tanırken bütün dillerin adları geçerlidir: dil sonradan değişince kopya açılmaz,
// OBS'te hangi dildeki varsa o kullanılır (obsAdlariGor; obs.js listeleri okuyunca çağırır).
// Sayaç, liste, bilgi bandı, ilerleme çubuğu ve uyarı adları ekran-tanimlari.js'tedir (onlar da kullanıcının dilinde).
import { T, diller } from "./dil.js";
import { programDili } from "./program-dili.js";

export const ON_EK = "yongastream · ";
const ADLAR = {
  kayan: (d) => ON_EK + T(d, "a.ayarMenusu.kayanBant"),
  bant: (d) => ON_EK + T(d, "a.ekranlar.sosyalBant"),
  kes: (d) => ON_EK + T(d, "a.ekranlar.kesmeIsareti"),
  tamA: (d) => ON_EK + T(d, "sunucu.obsAd.tamEkran") + " A", // arayüz bu iki sahneyi " A" / " B" sonundan tanır (arayuz/js/obs.js)
  tamB: (d) => ON_EK + T(d, "sunucu.obsAd.tamEkran") + " B",
  depo: (d) => ON_EK + T(d, "sunucu.bolum.ekranlar"),
  ses: (d) => "yongastream " + T(d, "sunucu.obsAd.sesEfekti"), // "· " yok: OBS mikserinde ve Mikser'de görünsün
};
const SAHNE = new Set(["tamA", "tamB", "depo"]);
let tersi = null;
const varolan = new Map(); // tür → OBS'te şu an duran ad
// Bu ad programın sabit öğelerinden birinin (herhangi bir dildeki) adı mı → tür | ""
export function obsAdTuru(ad) {
  if (!tersi) { tersi = new Map(); for (const { kod } of diller()) for (const t of Object.keys(ADLAR)) { const a = ADLAR[t](kod); if (!tersi.has(a)) tersi.set(a, t); } }
  return tersi.get(String(ad || "")) || "";
}
// Öğenin OBS'teki adı: zaten varsa duran ad, yoksa programın dilinde
export function obsAd(tur) { return varolan.get(tur) || ADLAR[tur](programDili()); }
// OBS'in güncel listesi okununca: hangi öğe hangi adla duruyor. sahne: liste sahne adları mı, kaynak adları mı
export function obsAdlariGor(adlar, sahne) {
  for (const t of Object.keys(ADLAR)) if (SAHNE.has(t) === !!sahne) varolan.delete(t);
  for (const ad of adlar) {
    const t = obsAdTuru(ad);
    if (t && SAHNE.has(t) === !!sahne && (!varolan.has(t) || ad === ADLAR[t](programDili()))) varolan.set(t, ad);
  }
}
export const tamEkranMi = (ad) => /^tam[AB]$/.test(obsAdTuru(ad));
