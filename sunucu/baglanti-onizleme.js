// Yayın önizlemesi (iş kartı PB, 7): platformun resmî gömülü oynatıcısıyla kendi yayınını Sohbet'te izleme. Bağlantı çekirdeğinin
// (baglantilar.js) parçası; çekirdek ve arayüz platformu adıyla bilmez, parça kendini tanıtır:
//   onizleme: { koken: "https://player.ornek.tv",          // oynatıcının tam kökeni: önizleme sayfasının çerçeve izni SADECE buna açılır
//               oynatici(kimlik, sayfaAdi) → adres | "",    // gömülü oynatıcı adresi; bu sayfa adresinden açılmıyorsa "" (ör. platform
//                                                           //   ev ağı adresini kabul etmiyor): ekranda sadece "uygulamada aç" olur
//               izle(kimlik) → adres }                      // platformda izleme sayfası ("uygulamada aç")
// Parça yayın açıkken ctx.onizleme(kimlik) (kanal adı ya da yayın kimliği; kendi hesabından, kullanıcıdan alınmaz), kapanınca
// ctx.onizleme(null) der; parça durunca ya da hataya düşünce çekirdek kaldırır. Kimlik süzülür (harf, rakam, _ -).
// GÜVENLİK: oynatıcı adresi sadece parçanın tanıttığı kökende olabilir (değilse atılır); izleme adresi sadece https. Sayfa adı
// (localhost ya da IP) cihazın bağlandığı adresten gelir, adresGecerli'den geçmiştir. Liste sadece Sohbet'i alan cihaza gider
// (sohbet.js alabilir: bilgisayar ya da şifreli, kilitsiz, Sohbet bölümü açık). Önizleme sayfasının başlıkları istekler.js'te.
import { kokenGecerli } from "./resim-yolu.js";

const TANIMLAR = new Map(); // parça id → { koken, oynatici, izle }
const DURUM = new Map();    // parça id → kimlik (yayın açık)
const dinleyiciler = new Set();
const KIMLIK = /^[A-Za-z0-9_-]{1,64}$/;
const ADRES_SINIR = 400;

// Parça yüklenirken: tanıtım geçerliyse kaydedilir (bozuksa önizleme yok, parça yine çalışır)
export function onizlemeTanit(id, o) {
  if (!o || typeof o !== "object" || !kokenGecerli(o.koken) || typeof o.oynatici !== "function" || typeof o.izle !== "function") return;
  TANIMLAR.set(id, { koken: o.koken, oynatici: o.oynatici, izle: o.izle });
}
// Önizleme sayfasının çerçeve izni (istekler.js): sadece parçaların tanıttığı oynatıcı kökenleri
export function onizlemeKokenleri() { return [...new Set([...TANIMLAR.values()].map((t) => t.koken))].sort(); }

export function onizlemeDinle(fn) {
  if (typeof fn !== "function") throw new TypeError("onizlemeDinle: işlev gerekli"); // dil-tr
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}
// Çekirdek çağırır: kimlik (yayın açık), null ya da undefined (yayın yok / parça çalışmıyor)
export function onizlemeKoy(id, v) {
  if (!TANIMLAR.has(id)) return;
  const d = typeof v === "string" && KIMLIK.test(v) ? v : null;
  if ((DURUM.get(id) || null) === d) return;
  if (d) DURUM.set(id, d); else DURUM.delete(id);
  for (const fn of dinleyiciler) { try { fn(); } catch { /* dinleyicinin hatası sadece onu etkiler */ } }
}

const tirnaksiz = (a) => typeof a === "string" && a.length <= ADRES_SINIR && !/[\s"'<>\\`]/.test(a);
function oynaticiGecerli(t, a) {
  if (!tirnaksiz(a)) return false;
  try { const u = new URL(a); return u.origin === t.koken && a.startsWith(t.koken + "/"); } catch { return false; }
}
function izleGecerli(a) {
  if (!tirnaksiz(a)) return false;
  try { const u = new URL(a); return u.protocol === "https:" && kokenGecerli(u.origin); } catch { return false; }
}
// Cihaza giden liste: yayını açık her platform için { kaynak, oynatici ("" = bu cihazda oynatılamaz), izle }
export function onizlemeListesi(sayfaAdi) {
  const l = [];
  for (const [id, kimlik] of [...DURUM.entries()].sort()) {
    const t = TANIMLAR.get(id);
    let oynatici = "", izle = "";
    try { const a = t.oynatici(kimlik, String(sayfaAdi || "")); if (oynaticiGecerli(t, a)) oynatici = a; } catch { /* oynatıcı yok */ }
    try { const a = t.izle(kimlik); if (izleGecerli(a)) izle = a; } catch { /* izleme adresi yok */ }
    if (oynatici || izle) l.push({ kaynak: id, oynatici, izle });
  }
  return l;
}
