// Yayına çıkan dış metnin süzgeci (karar 15.12; iş kartı KR): izleyicinin yazdığı mesaj ve adı yayın ekranına gitmeden önce buradan geçer
// (uyarilar.js). Saf işlevler; metni sadece kısaltır ya da yıldızlar, hiçbir şey çalıştırmaz.
//   yasakliDogrula(v): kullanıcının kelime listesi (dizi ya da virgül/satırla ayrılmış yazı) → temiz, tekrarsız dizi
//   mesajSuz(metin, kelimeler): internet adresleri çıkarılır, yasaklı kelimeler yıldızlanır
//   adSuz(ad, kelimeler): aynısı, ama adres de yıldızlanır (ad boş kalmasın)
// Kelime eşleşmesi: büyük/küçük harf, Türkçe ve aksanlı harfler eşit (ı=i, ş=s, é=e); uzatılmış harf de yakalanır ("saaalak").
// 4 harf ve üstü kelime ek almış hâliyle de yıldızlanır ("aptal" → "aptallar"); daha kısası sadece tek başına ("mal" → "maliyet" kalır).
// Adres: yazılışından tanınır (http://, www., alan adı, IP, "ad . com", "ad[.]com"); ağ sorgusu yapılmaz.
import { temizYazi } from "./ekran-gorunus.js";

export const KELIME_EN_COK = 200, KELIME_BOYU = 40;
const YAZI_EN_COK = KELIME_EN_COK * (KELIME_BOYU + 2);
const YON = /\p{Cf}/gu;

// Bir karakterin eşleşmede sayılan hâli (işaretsiz, küçük, ı=i); üst işaretin kendisi "" olur
const ISARET = /[^\P{M}\u3099\u309a]/gu; // Japonca ses işaretleri (ガ, パ) ayrı harftir, düşmez
const sade = (s) => s.normalize("NFKD").replace(ISARET, "").toLowerCase().replace(ISARET, "").replace(/ı/g, "i");

export function yasakliDogrula(v) {
  const ham = typeof v === "string" ? v.slice(0, YAZI_EN_COK).split(/[,;\n\r]/) : Array.isArray(v) ? v.slice(0, KELIME_EN_COK * 2).filter((x) => typeof x === "string") : [];
  const l = [], gorulen = new Set();
  for (const h of ham) {
    const k = temizYazi(h.slice(0, 500).replace(YON, "").replace(/[,;]/g, " "), KELIME_BOYU).trim(), s = sade(k);
    if (!/[\p{L}\p{N}\p{S}]/u.test(s) || gorulen.has(s)) continue;
    gorulen.add(s); l.push(k);
    if (l.length >= KELIME_EN_COK) break;
  }
  return l;
}

// ---------------------------------------------------------------- kelimeler
// Kelimeler arasına boşluk konmayan yazılar (Japonca, Çince, Tayca…): sınır aranmaz
const BITISIK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
let sonListe = null, sonKalip = null;
function kalipYap(kelimeler) {
  if (kelimeler === sonListe) return sonKalip;
  const parcalar = kelimeler.map((k) => {
    const s = sade(k).trim();
    if (!s) return "";
    // Art arda aynı harf tek parça ({n,}): kalıp geriye dönüşle yavaşlatılamaz
    const harfler = [...s.replace(/\s+/g, " ")];
    let y = "";
    for (let i = 0; i < harfler.length;) {
      let n = 1; while (harfler[i + n] === harfler[i]) n++;
      y += harfler[i] === " " ? "\\s+" : harfler[i].replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&") + (n > 1 ? `{${n},}` : "+");
      i += n;
    }
    if (BITISIK.test(s)) return y;
    const harf = /[\p{L}\p{N}]/u, son = harfler[harfler.length - 1];
    return (harf.test(harfler[0]) ? "(?<![\\p{L}\\p{N}])" : "") + y + (!harf.test(son) ? "" : harfler.length >= 4 ? "[\\p{L}\\p{N}]*" : "(?![\\p{L}\\p{N}])");
  }).filter(Boolean);
  sonListe = kelimeler; sonKalip = parcalar.length ? new RegExp(parcalar.join("|"), "gu") : null;
  return sonKalip;
}
function yildizla(metin, kelimeler) {
  const kalip = Array.isArray(kelimeler) && kelimeler.length ? kalipYap(kelimeler) : null;
  if (!kalip || !metin) return metin;
  // Sadeleşmiş yazı ve her biriminin asıl yazıdaki yeri
  let duz = ""; const yer = [];
  let i = 0;
  for (const h of metin) { const s = sade(h); for (let j = 0; j < s.length; j++) yer.push([i, i + h.length]); duz += s; i += h.length; }
  let cikti = "", son = 0;
  for (const m of duz.matchAll(kalip)) {
    if (!m[0]) continue;
    const bas = yer[m.index][0]; let bit = yer[m.index + m[0].length - 1][1];
    const isaret = /^\p{M}+/u.exec(metin.slice(bit)); if (isaret) bit += isaret[0].length;
    if (bas < son) continue;
    cikti += metin.slice(son, bas) + metin.slice(bas, bit).replace(/\p{M}/gu, "").replace(/\S/gu, "*"); son = bit;
  }
  return cikti + metin.slice(son);
}

// ---------------------------------------------------------------- adresler
const UZANTI = "com|net|org|edu|gov|info|biz|name|mobi|pro|app|dev|xyz|live|stream|online|site|shop|store|club|link|click|top|vip|win|bet|casino|porn|sex|xxx|fun|game|games|gift|gifts|world|space|website|tech|cloud|digital|media|video|social|chat|news|blog|art|page|zone|one|icu|cam|cfd|sbs|monster|lol|gle|youtube|google|ninja|tube|rocks|today|life|team|network|рф|рус|укр|онлайн|сайт";
// İki harfli ülke uzantıları: noktadan sonra boşluk unutulan sözlerde sık geçen birkaçı adres sayılmaz ("geldim.ne var")
const ULKE = "(?!(?:ne|ve|ki|be|la)(?![\\p{L}\\p{N}-]))[a-z]{2}";
const PARCA = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}_-]{0,62})";
const ADRES = [
  /[a-z][a-z0-9+.-]{0,20}:\/\/[^\s]/u,
  /(?<![\p{L}\p{N}])www\d?\.[\p{L}\p{N}]/u,
  new RegExp(`(?<![\\p{L}\\p{N}_-])${PARCA}\\.(?:${UZANTI}|xn--[a-z0-9-]{2,40})(?![\\p{L}\\p{N}-])`, "u"),
  new RegExp(`(?=[\\p{N}_-]{0,62}\\p{L})(?<![\\p{L}\\p{N}_-])${PARCA}\\.${ULKE}(?![\\p{L}\\p{N}-])`, "u"),
  new RegExp(`(?<![\\p{L}\\p{N}_-])${PARCA}\\.\\p{L}{2,24}(?::\\d{2,5}|/[\\p{L}\\p{N}?#@])`, "u"), // uzantısı ne olursa olsun yolu ya da kapısı varsa
  /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/u,
];
const NOKTA = /[．。｡․]/gu; // noktaya benzeyen karakterler (tarayıcılar da nokta sayar)
const adresMi = (k) => { const s = k.normalize("NFKC").replace(/\p{M}/gu, "").replace(NOKTA, ".").toLowerCase(); return ADRES.some((r) => r.test(s)); };
// Araya boşluk, ayraç ya da söz konarak yazılan adres: "ad . com", "ad [.] net", "ad (nokta) com", "ad dot com", "ad. com"
const ARALI = new RegExp("[\\p{L}\\p{N}][\\p{L}\\p{N}_-]{0,62}(?:" +
  "\\s{0,3}[[({<]\\s?(?:[.．。｡․]|dot|nokta|punkt|punto|ponto|point|titik)\\s?[\\])}>]\\s{0,3}(?:com|net|org|gg|tv|io|xyz|me|ly|ru|tr|live|app|link)|" +
  "\\s{1,3}[.．。｡․]\\s{0,3}(?:com|org|gg|xyz)|\\s{0,3}[.．。｡․]\\s{1,3}com|\\s{1,3}(?:dot|nokta)\\s{1,3}(?:com|gg|xyz))" +
  "(?![\\p{L}\\p{N}-])(?:[/:]\\S*)?", "giu");

export function mesajSuz(metin, kelimeler) {
  if (typeof metin !== "string" || !metin) return "";
  const m = metin.replace(ARALI, " ").split(/\s+/).filter((k) => k && !adresMi(k)).join(" ");
  return yildizla(m, kelimeler);
}
export function adSuz(ad, kelimeler) {
  if (typeof ad !== "string" || !ad) return "";
  const yildiz = (x) => x.replace(/\S/gu, "*");
  return yildizla(ad.replace(ARALI, yildiz).split(" ").map((k) => (adresMi(k) ? yildiz(k) : k)).join(" "), kelimeler);
}
