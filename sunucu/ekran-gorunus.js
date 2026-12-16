// Yayın ekranlarının ORTAK görünüşü (O10): yayın listesi ve sonraki ekranlar (bilgi bandı, ilerleme çubuğu…) aynı ayar yapısını kullanır.
// Bu dosya sadece doğrular ve sınırlar; ekranın kendisi mevcut/ekran-gorunus.js ile çizilir, bilgisayardaki ayar formu
// arayuz/js/ekran-gorunus.js'tedir. Yeni bir yayın ekranı: tanımında `gorunus: gorunusDogrula(t.gorunus)` tutar, OBS sayfasında
// yongaGorunus(kok, gorunus) çağırır, ayar panelinde ekranGorunusFormu(gorunus, …) kullanır.
//
// Alanlar (hepsi isteğe bağlı; eksik/bozuk olan varsayılana döner):
//   zemin: "yok" | "renk" | "resim" · zeminRenk "#rrggbb" · zeminSaydam 0–100 (100 = tam kapalı) · zeminResim (gömülü resim)
//   kose: köşeler yuvarlak mı · yaziRenk (iç renk) · konturRenk (dış renk) · kontur 0–8 (dış çizgi kalınlığı, px)
//   golge: yumuşak gölge · yaziTipi (sabit liste; sadece bilgisayarda kurulu yazı tipleri, internetten yükleme yok)
//   yaziBoyu 14–120 (px) · hizala "sol" | "orta" | "sag" · konum: kutunun ekrandaki yeri (9 yer; OBS kaynağı tam tuval olduğu için)
//   baslik (yazı) · baslikGoster · baslikResim (başlığı taşıyan görsel, gömülü) · baslikResimYer "sol" | "ust" | "arka"
const RENK = /^#[0-9a-f]{6}$/i;
const RESIM = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
// Gömülü resim sınırları (karakter): arka plan 1920 px JPEG, başlık görseli 800 px (O12 resim düzenleme penceresinden)
export const ZEMIN_RESIM_EN_COK = 900000;
export const BASLIK_RESIM_EN_COK = 400000;
export const YAZI_TIPLERI = ["sistem", "kalin", "yuvarlak", "serif", "daktilo", "el"];
const ZEMIN = ["yok", "renk", "resim"];
const HIZA = ["sol", "orta", "sag"];
const RESIM_YER = ["sol", "ust", "arka"];
export const KONUM = ["sol-ust", "ust", "sag-ust", "sol", "orta", "sag", "sol-alt", "alt", "sag-alt"];

export function temizYazi(v, enCok) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, enCok);
}
function renk(v, varsayilan) { return typeof v === "string" && RENK.test(v) ? v.toLowerCase() : varsayilan; }
function resim(v, enCok) { return typeof v === "string" && v.length <= enCok && RESIM.test(v) ? v : ""; }
function sayi(v, en, eb, varsayilan) { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(en, Math.min(eb, n)) : varsayilan; }
function secim(v, liste, varsayilan) { return liste.includes(v) ? v : varsayilan; }

// v: varsayılanlar (ekran türüne göre; ör. listede başlık "Yayın listesi"; zemin, kontur, konum, hizala, yaziBoyu, baslik)
export function gorunusDogrula(g, v) {
  g = g && typeof g === "object" ? g : {};
  v = v || {};
  const x = {
    zemin: secim(g.zemin, ZEMIN, v.zemin || "renk"),
    zeminRenk: renk(g.zeminRenk, "#101418"),
    zeminSaydam: sayi(g.zeminSaydam, 0, 100, 80),
    zeminResim: resim(g.zeminResim, ZEMIN_RESIM_EN_COK),
    kose: g.kose !== false,
    yaziRenk: renk(g.yaziRenk, "#ffffff"),
    konturRenk: renk(g.konturRenk, "#000000"),
    kontur: sayi(g.kontur, 0, 8, v.kontur || 0),
    golge: g.golge !== false,
    yaziTipi: secim(g.yaziTipi, YAZI_TIPLERI, "sistem"),
    yaziBoyu: sayi(g.yaziBoyu, 14, 120, v.yaziBoyu || 36),
    hizala: secim(g.hizala, HIZA, v.hizala || "sol"),
    konum: secim(g.konum, KONUM, v.konum || "sol-ust"),
    baslik: temizYazi(g.baslik != null ? g.baslik : v.baslik || "", 80),
    baslikGoster: g.baslikGoster !== false,
    baslikResim: resim(g.baslikResim, BASLIK_RESIM_EN_COK),
    baslikResimYer: secim(g.baslikResimYer, RESIM_YER, "sol"),
  };
  // Resim seçilmemişse zemin "resim" kalamaz
  if (x.zemin === "resim" && !x.zeminResim) x.zemin = "renk";
  return x;
}
