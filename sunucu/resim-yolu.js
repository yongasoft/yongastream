// Platform resim yolu (iş kartı PB, S4/S5): sohbet rozeti ve hesap resmi gibi platform resimlerini bilgisayardaki sunucu kendisi indirir ve
// kendi adresinden (/resim/<anahtar>) verir. Telefon ve bilgisayar arayüzü dış adrese HİÇ gitmez; img-src güvenlik başlığı genişlemez.
// Platformu adıyla bilmez: her bağlantı parçası kendi resim sunucularını tanıtır (parca.resimKaynaklari: tam köken listesi, https).
//
// GÜVENLİK (karar 13.12, yol b):
// - Adres kullanıcıdan ya da sohbet metninden alınmaz: sadece parçanın platform API cevabından verdiği adres kaydedilir, o da sadece
//   o parçanın tanıttığı kökenlerden biriyse (tam eşleşme: https + alan adı; kullanıcı adı/şifre, başka port yok).
// - Ekrana adresin kendisi değil, tahmin edilemez anahtar gider (programın her açılışında yeni gizli anahtarla HMAC). Anahtar sadece
//   ws.yerel / ws.sifreli cihaza giden mesajlarda verilir (sohbet.js, baglantilar.js); /resim/ sadece bilgisayarın kendi penceresine
//   ve şifreli porta açıktır (istekler.js).
// - İndirme: sadece GET, yönlendirme izlenmez (3xx = olmadı), iç ağ adresine istek atılmaz (alan adı çözülünce her adres denetlenir:
//   yerel, özel, bağlantı-yerel, paylaşılan, çok noktaya; IPv4 eşlemeli IPv6 dahil), zaman aşımı, boy sınırı (başlıkta ve akarken),
//   tür sınırı (başlık + dosyanın ilk baytları: PNG, JPEG, GIF, WebP; SVG asla). Aynı anda en çok EN_COK_INDIRME indirme.
// - Önbellek sadece bellekte (diske yazılmaz), sayı ve toplam boy sınırlı; olmayan resim kısa süre "yok" diye hatırlanır.
// Kopya ortam (YONGA_KURU=1): parça sahte platformun http://127.0.0.1:<port> kökenini tanıtabilir; paketli programda bu kabul edilmez (ortam.js).
import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { DENEME } from "./ortam.js";

export const RESIM_SINIR = Object.freeze({ boy: 1 << 20, sure: 8000, kayit: 2000, onbellekAdet: 400, onbellekBoy: 24 << 20,
  omur: 6 * 3600000, yokOmur: 5 * 60000, adres: 500, kaynak: 4 });
const EN_COK_INDIRME = 4, KUYRUK = 200;
const GIZLI = crypto.randomBytes(32);
const ONEK = "/resim/";
const ANAHTAR = /^[A-Za-z0-9_-]{22}$/;

// ---------------------------------------------------------------- kökenler (parça başına)
const KOKENLER = new Map(); // parça id → Set(köken)
export function kokenGecerli(k) {
  if (typeof k !== "string" || k.length > 100) return false;
  if (/^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(k)) return !net.isIP(k.slice(8));
  return DENEME && /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(k);
}
export function resimKaynaklariKoy(id, liste) {
  if (!Array.isArray(liste)) return;
  const s = new Set(liste.slice(0, RESIM_SINIR.kaynak).filter(kokenGecerli));
  if (s.size) KOKENLER.set(id, s);
}

// ---------------------------------------------------------------- kayıt: adres → anahtar
const KAYIT = new Map(); // anahtar → { adres, kaynak } (en eski önce silinir)
// Parçanın verdiği adres bu parçanın kökenlerinden biriyse kaydeder ve "/resim/<anahtar>" döner; değilse "".
export function resimAdresi(kaynak, adres) {
  const kokenler = KOKENLER.get(kaynak);
  if (!kokenler || typeof adres !== "string" || adres.length > RESIM_SINIR.adres || /[\s"'<>\\`]/.test(adres)) return "";
  let u;
  try { u = new URL(adres); } catch { return ""; }
  if (u.username || u.password || !kokenler.has(u.origin) || u.hash) return "";
  const tam = u.href;
  const anahtar = crypto.createHmac("sha256", GIZLI).update(kaynak + "\n" + tam).digest("base64url").slice(0, 22);
  if (KAYIT.has(anahtar)) KAYIT.delete(anahtar); // en yeni sona
  KAYIT.set(anahtar, { adres: tam, kaynak });
  while (KAYIT.size > RESIM_SINIR.kayit) KAYIT.delete(KAYIT.keys().next().value);
  return ONEK + anahtar;
}

// ---------------------------------------------------------------- iç ağ adresleri (SSRF)
const IC = new net.BlockList();
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]]) IC.addSubnet(a, n, "ipv4");
// ::/96 IPv4 uyumlu (::, ::1 dahil) · 64:ff9b:1::/48 yerel NAT64 · 2001::/32 Teredo · 2002::/16 6to4 · fec0::/10 eski site-yerel (KU 2)
for (const [a, n] of [["::", 96], ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8], ["64:ff9b::", 96], ["64:ff9b:1::", 48], ["2001::", 32],
  ["2001:db8::", 32], ["2002::", 16], ["100::", 64]]) IC.addSubnet(a, n, "ipv6");
export function icAdres(ip) {
  const t = net.isIP(ip);
  if (!t) return true;
  if (t === 6) {
    const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip); // IPv4 eşlemeli
    if (m) return IC.check(m[1], "ipv4");
    return IC.check(ip, "ipv6");
  }
  return IC.check(ip, "ipv4");
}
// Çözülen adreslerin HEPSİ dışarıdaysa bağlanılır (biri bile içerideyse olmadı); bağlantı denetlenen adrese gider
function disBul(ad, secenek, cb) {
  dns.lookup(ad, { all: true }, (h, l) => {
    if (h) return cb(h);
    if (!Array.isArray(l) || !l.length || l.some((x) => icAdres(x.address))) return cb(Object.assign(new Error("ic adres"), { code: "ICADRES" }));
    if (secenek && secenek.all) return cb(null, l);
    cb(null, l[0].address, l[0].family);
  });
}

// ---------------------------------------------------------------- indirme
function turBul(b) {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && b.toString("latin1", 0, 4) === "GIF8") return "image/gif";
  if (b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return "";
}
const BASLIK_TURLERI = /^image\/(png|jpeg|jpg|gif|webp)(;|$)/i;
export function resimIndir(adres) {
  return new Promise((coz) => {
    const u = new URL(adres);
    const yerelSahte = DENEME && u.protocol === "http:" && u.hostname === "127.0.0.1";
    const mod = u.protocol === "https:" ? https : yerelSahte ? http : null;
    if (!mod || (!yerelSahte && net.isIP(u.hostname.replace(/^\[|\]$/g, "")))) return coz(null); // IP yazılı adres: ad çözülmeden iç ağa gidebilirdi
    let bitti = false;
    const son = (v) => { if (!bitti) { bitti = true; clearTimeout(zaman); coz(v); } };
    const ist = mod.request(u, { method: "GET", headers: { Accept: "image/png,image/jpeg,image/gif,image/webp" }, agent: false,
      ...(yerelSahte ? {} : { lookup: disBul }) }, (c) => {
      const boy = Number(c.headers["content-length"]);
      if (c.statusCode !== 200 || !BASLIK_TURLERI.test(String(c.headers["content-type"] || "")) || (Number.isFinite(boy) && boy > RESIM_SINIR.boy)) {
        c.destroy(); return son(null); // yönlendirme (3xx) dahil: izlenmez
      }
      const parcalar = []; let toplam = 0;
      c.on("data", (p) => { toplam += p.length; if (toplam > RESIM_SINIR.boy) { c.destroy(); son(null); } else parcalar.push(p); });
      c.on("end", () => { const v = Buffer.concat(parcalar); const tur = turBul(v); son(tur ? { tur, veri: v } : null); });
      c.on("error", () => son(null));
    });
    const zaman = setTimeout(() => { ist.destroy(); son(null); }, RESIM_SINIR.sure);
    ist.on("error", () => son(null));
    ist.end();
  });
}

// ---------------------------------------------------------------- önbellek (sadece bellek)
const ONBELLEK = new Map(); // adres → { tur, veri, bitis } | { yok: true, bitis }
let onbellekBoy = 0;
function onbellekAl(adres) {
  const o = ONBELLEK.get(adres);
  if (!o) return null;
  if (o.bitis < Date.now()) { onbellekSil(adres); return null; }
  ONBELLEK.delete(adres); ONBELLEK.set(adres, o); // en yeni sona
  return o;
}
function onbellekSil(adres) { const o = ONBELLEK.get(adres); if (o) { onbellekBoy -= o.veri ? o.veri.length : 0; ONBELLEK.delete(adres); } }
function onbellekKoy(adres, o) {
  onbellekSil(adres);
  ONBELLEK.set(adres, o); onbellekBoy += o.veri ? o.veri.length : 0;
  while (ONBELLEK.size > RESIM_SINIR.onbellekAdet || onbellekBoy > RESIM_SINIR.onbellekBoy) onbellekSil(ONBELLEK.keys().next().value);
}
const SURUYOR = new Map(); // adres → Promise (aynı resme aynı anda tek indirme)
let calisan = 0; const kuyruk = [];
function sira() {
  if (calisan < EN_COK_INDIRME && kuyruk.length) { calisan++; kuyruk.shift()(); }
}
function getir(adres) {
  const o = onbellekAl(adres);
  if (o) return Promise.resolve(o.yok ? null : o);
  if (SURUYOR.has(adres)) return SURUYOR.get(adres);
  if (kuyruk.length >= KUYRUK) return Promise.resolve(null);
  const p = new Promise((coz) => {
    kuyruk.push(async () => {
      let r = null;
      try { r = await resimIndir(adres); } catch { r = null; }
      calisan--; sira();
      const s = Date.now();
      onbellekKoy(adres, r ? { ...r, bitis: s + RESIM_SINIR.omur } : { yok: true, bitis: s + RESIM_SINIR.yokOmur });
      coz(r);
    });
    sira();
  }).finally(() => SURUYOR.delete(adres));
  SURUYOR.set(adres, p);
  return p;
}

// ---------------------------------------------------------------- sunma (istekler.js çağırır; izin orada denetlenir)
let yokSayisi = 0, yokZaman = 0;
export function resimIstegi(yol) { return yol.startsWith(ONEK); }
export async function resimSun(yol, istek, yanit, temelBasliklar) {
  const yaz = (kod) => { yanit.writeHead(kod, { ...temelBasliklar, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }); yanit.end(); };
  const anahtar = yol.slice(ONEK.length);
  const k = ANAHTAR.test(anahtar) ? KAYIT.get(anahtar) : null;
  if (!k) return yaz(404);
  const r = await getir(k.adres);
  if (!r) {
    yokSayisi++;
    if (Date.now() - yokZaman > 60000) { yokZaman = Date.now(); kayit.uyari(`[resim-yolu] Platform resmi alınamadı (${k.kaynak}; son dakikada ${yokSayisi})`); yokSayisi = 0; } // adres kayda yazılmaz
    return yaz(404);
  }
  yanit.writeHead(200, { ...temelBasliklar, "Content-Type": r.tur, "Content-Length": r.veri.length, "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; sandbox" });
  yanit.end(istek.method === "HEAD" ? undefined : r.veri);
}
