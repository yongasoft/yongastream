// HTML sayfalarındaki yazı işaretleri (data-t, data-t-html, data-t-title/aria/yer) için küçük ayrıştırıcı.
// npm run dil-denetim kullanır: HTML'deki yedek Türkçe yazı tr.json ile aynı mı; --esitle ile tr.json'dakini HTML'e yazar.
// Paket yok: basit etiket ayrıştırıcı (script/style içi atlanır, yorumlar atlanır).

const BOS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
export const SATIR_ICI = new Set(["b", "i", "code", "kbd", "br"]);
export const OZELLIKLER = [["data-t-title", "title"], ["data-t-aria", "aria-label"], ["data-t-yer", "placeholder"]];

// Belgeyi ağaca çevirir. Her öğe: { ad, ozellik (ham metin), bas, basSon, ic: [düğümler], kapanisBas, kapanisSon }
export function agac(html) {
  const kok = { ad: "#kok", ic: [], ozellikler: {} };
  const yigin = [kok];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g;
  let son = 0, m;
  while ((m = re.exec(html))) {
    if (m.index > son) yigin[yigin.length - 1].ic.push({ yazi: html.slice(son, m.index), bas: son, son: m.index });
    son = re.lastIndex;
    if (m[0].startsWith("<!--")) continue;
    const ad = m[2].toLowerCase();
    if (m[1]) {
      for (let i = yigin.length - 1; i > 0; i--) if (yigin[i].ad === ad) { yigin[i].kapanisBas = m.index; yigin[i].kapanisSon = son; yigin.length = i; break; }
      continue;
    }
    const o = { ad, ozellikler: ozellikOku(m[3]), bas: m.index, basSon: son, ozellikSon: m.index + 1 + m[2].length + m[3].length, ic: [], ust: yigin[yigin.length - 1] };
    yigin[yigin.length - 1].ic.push(o);
    if (ad === "script" || ad === "style") {
      const k = html.toLowerCase().indexOf("</" + ad, son);
      const bit = k < 0 ? html.length : k;
      o.ic.push({ yazi: html.slice(son, bit), bas: son, son: bit, ham: true });
      re.lastIndex = bit; son = bit;
      yigin.push(o);
      continue;
    }
    if (!BOS.has(ad) && !m[4]) yigin.push(o);
  }
  if (son < html.length) yigin[yigin.length - 1].ic.push({ yazi: html.slice(son), bas: son, son: html.length });
  return kok;
}
function ozellikOku(s) {
  const l = {}, re = /([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
  let m;
  while ((m = re.exec(s))) l[m[1].toLowerCase()] = m[2] === undefined ? "" : m[2].replace(/^["']|["']$/g, "");
  return l;
}
export function gez(o, f) { for (const c of o.ic || []) { if (c.ad) { f(c); gez(c, f); } } }

export function cozHtml(s) {
  return s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
export function kacir(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
// Öğenin data-t yazısı (tarayıcıdaki yaziKoy ile aynı kural): çocuk öğe yoksa bütün yazı, varsa son dolu yazı düğümü
export function duzYazi(html, o) {
  const cocuk = o.ic.some((c) => c.ad);
  if (!cocuk) return { yazi: o.ic.map((c) => c.yazi).join(""), bas: o.basSon, son: o.kapanisBas };
  for (let i = o.ic.length - 1; i >= 0; i--) { const c = o.ic[i]; if (!c.ad && /\S/.test(c.yazi)) return { yazi: c.yazi, bas: c.bas, son: c.son }; }
  return null;
}
// data-t-html: iç HTML (sadece satır içi etiketler)
export function zenginYazi(html, o) { return { yazi: html.slice(o.basSon, o.kapanisBas), bas: o.basSon, son: o.kapanisBas }; }
// Karşılaştırma için: boşluklar tek, uçlar kırpılmış, varlıklar çözülmüş
export function sade(s) { return cozHtml(s).replace(/\s+/g, " ").trim(); }
