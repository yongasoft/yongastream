// Sunucunun sabit Türkçe yazıları cihazın dilinde (16.12). Fırlatılan düz hatalar, Test botu raporu, hazır kısayol adları, filtre adları
// gibi yazılar kodda Türkçe durur (kayıt Türkçe kalsın); cihaza giderken tek kapıda (yayin.js gonder) buradan geçer.
// Karşılıklar dil dosyalarındadır: "sabit.*" (yalnız bunun için) ve "sunucu.*" (dilHatasi'nın mesajı düz yazı olarak taşınmışsa).
//   Değişkensiz yazı bire bir aranır; değişkenli yazı ("{ne} bozuk") kalıp olur. IC'deki değişkenlerin değeri de çevrilir (iç hata, ad).
// Kullanıcının kendi yazdıkları çevrilmez: sadece aşağıda adı geçen alanlara bakılır. Karşılığı olmayan yazı olduğu gibi gider.
// Bekçi: npm run dil-denetim, sunucuda karşılığı olmayan Türkçe yazı bırakmaz.
import { dilCekirdek } from "./dil.js";

const IC = new Set(["hata", "h", "ne", "deger", "kat", "yon"]), SAYI = new Set(["n", "sayi", "gun", "ms", "kb", "i", "j"]);
const kacir = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let tam = null, kaliplar = null;
export function sabitKur(tr) {
  tam = new Map(); kaliplar = [];
  const anahtarlar = Object.keys(tr).filter((k) => /^(sabit|sunucu)\./.test(k) && typeof tr[k] === "string");
  anahtarlar.sort((a, b) => (a.startsWith("sabit.") ? 0 : 1) - (b.startsWith("sabit.") ? 0 : 1));
  for (const k of anahtarlar) {
    const v = tr[k];
    if (!/\{\w+\}/.test(v)) { if (!tam.has(v)) tam.set(v, k); continue; }
    const duz = v.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "").length;
    if (!k.startsWith("sabit.") && duz < 8) continue; // az harfli genel kalıp ("{sa} sa {dk} dk") başka yazıya uymasın
    const adlar = [];
    const re = v.split(/(\{\w+\})/).map((p) => { const m = /^\{(\w+)\}$/.exec(p); if (!m) return kacir(p); adlar.push(m[1]); return SAYI.has(m[1]) ? "(\\d+)" : "([\\s\\S]+?)"; }).join("");
    kaliplar.push({ k, adlar, duz, re: new RegExp("^" + re + "$", "u") });
  }
  kaliplar.sort((a, b) => b.duz - a.duz); // en belirli kalıp önce
}
// yazı → { k: anahtar, d: değişkenler } | null
export function sabitBul(yazi) {
  if (!tam) sabitKur(dilCekirdek.getir(dilCekirdek.ANA) || {});
  if (tam.has(yazi)) return { k: tam.get(yazi), d: null };
  for (const p of kaliplar) {
    const m = p.re.exec(yazi);
    if (m) return { k: p.k, d: Object.fromEntries(p.adlar.map((a, i) => [a, m[i + 1]])) };
  }
  return null;
}
const onbellek = new Map();
export function sabitCevir(kod, yazi, derin = 0) {
  if (typeof yazi !== "string" || !yazi || yazi.length > 600 || !kod || kod === dilCekirdek.ANA || derin > 4) return yazi;
  const a = kod + "\n" + yazi;
  if (onbellek.has(a)) return onbellek.get(a);
  let s = yazi;
  try {
    const b = sabitBul(yazi);
    if (b) { const d = b.d && Object.fromEntries(Object.entries(b.d).map(([x, v]) => [x, IC.has(x) ? sabitCevir(kod, v, derin + 1) : v])); s = dilCekirdek.cevir(kod, b.k, d) || yazi; }
  } catch { /* yazı olduğu gibi gider */ }
  if (onbellek.size > 3000) onbellek.clear();
  onbellek.set(a, s);
  return s;
}

// Her mesajda bakılan üst alanlar (kullanıcıya gösterilen neden yazısı)
const NEDEN = ["hata", "sebep", "kayitHata"];
const adli = (l, c, alanlar = ["ad"]) => (Array.isArray(l) ? l.map((x) => { if (!x || typeof x !== "object") return x; const y = { ...x }; for (const a of alanlar) if (typeof y[a] === "string") y[a] = c(y[a]); return y; }) : l);
const nesne = (o, c) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === "string" ? c(v) : v]));
// Mesaj türüne göre içerideki sabit yazılar
const TURLER = {
  makroDurum: (m, c) => ({ ...m, son: Object.fromEntries(Object.entries(m.son || {}).map(([k, v]) => [k, v && v.hata ? { ...v, hata: c(v.hata) } : v])), sistem: m.sistem && { ...m.sistem, hata: c(m.sistem.hata) } }),
  deneSonuc: (m, c) => ({ ...m, liste: adli(m.liste, c, ["grup", "ad", "deger"]) }),
  kisayolListesi: (m, c) => ({ ...m, ciftler: nesne(m.ciftler, c),
    // Programın kendi dosyasından ya da menüsünden okunan adlar (kaynak "program" / "menu") o programın dilindedir: dokunulmaz
    kategoriler: (m.kategoriler || []).map((k) => ({ ...k, ad: c(k.ad), isler: k.isler.map((i) => ({ ...i, etiket: String(i.etiket || "").split(" + ").map(c).join(" + "),
      ...(i.kaynak === "ozel" || i.kaynak === "ortak" ? { ad: c(i.ad) } : {}) })) })) }),
  ayarGecmisi: (m, c) => ({ ...m, liste: adli(m.liste, c, ["degistiren"]) }), // son değiştiren: cihaz adı ya da programın kendisi (zamanlayıcı, otomasyon)
  monitorOzeti: (m, c) => ({ ...m, monitorler: adli(m.monitorler, c) }),
  vm: (m, c) => ({ ...m, giris: adli(m.giris, c), cikis: adli(m.cikis, c) }),
  // OBS menüsünün listeleri: filtre türleri (tur + ses) ve ses aygıtlarının "varsayılan" satırı; kaynak adları kullanıcınındır
  sonuc: (m, c) => (Array.isArray(m.liste) && m.liste.some((x) => x && ((typeof x.tur === "string" && typeof x.ses === "boolean") || x.deger === "default"))
    ? { ...m, liste: m.liste.map((x) => (x && ((typeof x.tur === "string" && typeof x.ses === "boolean") || x.deger === "default") ? { ...x, ad: c(x.ad) } : x)) } : m),
};
export function mesajCevir(kod, mesaj) {
  if (!mesaj || typeof mesaj !== "object" || !kod || kod === dilCekirdek.ANA) return mesaj;
  const c = (y) => sabitCevir(kod, y);
  let m = mesaj;
  for (const a of NEDEN) if (typeof m[a] === "string" && m[a]) { const y = c(m[a]); if (y !== m[a]) m = { ...m, [a]: y }; }
  const f = Object.hasOwn(TURLER, m.tip) ? TURLER[m.tip] : null;
  return f ? f(m, c) : m;
}
