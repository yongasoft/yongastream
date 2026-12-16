// npm run dil-denetim (MAKRO-PLAN.md §18) 5. bölüm: dil dosyası DIŞINDA kalmış, kullanıcıya görünebilecek Türkçe yazı.
// Bakar: arayüz JS/HTML (index, kurulum, mevcut/ yayın ekranları, sw.js), masaustu/, sunucudaki bütün sabit yazılar (16.12).
// Saymaz: yorumlar; kayıt yazıları (kayitEkle, console, komutGonder etiketi, "kayit:"); T(...) anahtarları;
//         HTML'de data-t / data-t-html / data-t-title/aria/yer yedekleri; satır sonunda "// dil-tr" işaretli satırlar
//         (bilerek Türkçe: kullanıcı içeriği, tasarım önizlemesi örneği…); sunucuda blok: dil-tr-basla … dil-tr-bitir. Paket yok, sadece okur.
import fs from "node:fs";
import path from "node:path";
import * as H from "./dil-html.mjs";
import { sabitBul, sabitKur } from "../sunucu/dil-sabit.js";

const HARF = /[çğıöşüÇĞİÖŞÜ]/;
const KELIME = /(^|[\s(“"'])(ve|ile|yok|bir|bu|gibi|Kaydet|Sil|Ekle|Kapat|Tamam|Yeni|Geri|sayfa|saniye|dakika|saat|sn|dk|sa|bekle|kanal|tekerlek|makro|topuz|kare|durduruldu|silinsin|mi|mu)(?=$|[\s.,:;!?)”"'…])/;
const KAYIT_SATIRI = /kayitEkle\(|\bnot\(|console\.\w+\(|komutGonder\(|\bkayit\s*:|\bkayit\(|\bgunluk\(|\/\/\s*dil-tr\b/;
// “ad” + Türkçe ek kalıbı: "” silindi", "” zaten “" gibi parça cümleler (İngilizcede sıra da değişir → {değişken}li anahtar)
const PARCA = /^” [a-zçğıöşü]|[a-zçğıöşü] “$/;
// Türkçe sözlük: tr.json yazılarında geçip en.json'da hiç geçmeyen, Türkçe harfi olmayan sözcükler ("otomatik", "bul", "kapali"…).
// Türkçe harf ve kısa kelime listesi tek başına "OBS'ten otomatik bul" gibi düz harfli yazıları kaçırıyordu.
export let SOZLUK = new Set();
const sozcukler = (s) => String(s).toLowerCase().replace(/\{[^}]*\}|<[^>]*>/g, " ").split(/[^a-zçğıöşü]+/).filter((w) => w.length >= 3);
export function sozlukKur(KOK) {
  const oku = (d) => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(KOK, "arayuz/dil", d + ".json"), "utf8"))).filter((v) => typeof v === "string"); } catch { return []; } };
  const en = new Set(oku("en").flatMap(sozcukler));
  SOZLUK = new Set(oku("tr").flatMap(sozcukler).filter((w) => !en.has(w) && !HARF.test(w)));
}
// Sadece sözlükle yakalananlarda CSS sınıfı / seçici / kod parçası sayılmaz (hepsi küçük harf düz yazı, ya da ;={}[]> var( içeren)
const sozlukte = (s) => !/^[a-z0-9\-\s]*$/.test(s) && !/[;={}\[\]>]|var\(|^\s*[.#:?]/.test(s) && sozcukler(s).some((w) => SOZLUK.has(w));
export const turkceMi = (s) => /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s) && !/^[\w.\-\/:#%]+$/.test(s) && (HARF.test(s) || KELIME.test(s) || PARCA.test(s) || sozlukte(s));

// JS kaynağından yorumları atar (dize içindekilere dokunmaz); satır numaraları korunur
function yorumsuz(s) {
  let o = "", i = 0, d = null;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (d) { o += c; if (c === "\\") { o += n || ""; i += 2; continue; } if (c === d) d = null; i++; continue; }
    if (c === '"' || c === "'" || c === "`") { d = c; o += c; i++; continue; }
    if (c === "/" && n === "/") { const k = s.indexOf("\n", i); i = k < 0 ? s.length : k; continue; }
    if (c === "/" && n === "*") { const k = s.indexOf("*/", i + 2); const bit = k < 0 ? s.length : k + 2; o += s.slice(i, bit).replace(/[^\n]/g, " "); i = bit; continue; }
    if (c === "/" && /(^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof)\s*$/.test(o.slice(-12))) {
      // düzenli ifade: içindeki tırnaklar dize sayılmasın
      let j = i + 1, sinif = false;
      while (j < s.length && s[j] !== "\n") { const x = s[j]; if (x === "\\") { j += 2; continue; } if (x === "[") sinif = true; else if (x === "]") sinif = false; else if (x === "/" && !sinif) break; j++; }
      if (s[j] === "/") { o += " ".repeat(j + 1 - i); i = j + 1; continue; } // satır sonuna kadar kapanmadıysa bölme işaretidir
    }
    o += c; i++;
  }
  return o;
}

function jsTara(kaynak, ad, bul, satirKaydir = 0) {
  const ham = kaynak.split("\n");
  yorumsuz(kaynak).split("\n").forEach((satir, i) => {
    // Kayıt satırında sadece toast(...)'tan sonrası bakılır (aynı satırda ekrana giden yazı olabilir)
    if (/\/\/\s*dil-tr\b/.test(ham[i] || "")) return;
    if (KAYIT_SATIRI.test(ham[i] || "")) { const k = satir.lastIndexOf("toast("); if (k < 0) return; satir = " ".repeat(k) + satir.slice(k); }
    const re = /(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g;
    let m;
    while ((m = re.exec(satir))) {
      const once = satir.slice(Math.max(0, m.index - 12), m.index);
      if (/\bT\(\s*$|dilHatasi\(\s*$|\bimport\b|\bfrom\s*$/.test(once)) continue;
      const y = m[2].replace(/\$\{[^}]*\}/g, " ");
      if (turkceMi(y)) bul(`${ad}:${i + 1 + satirKaydir}: ${m[2].slice(0, 90)}`);
    }
    if (/toLocale(Lower|Upper)Case\("tr|toLocale\w*String\("tr|\.replace\("\.", ","\)/.test(satir)) bul(`${ad}:${i + 1 + satirKaydir}: Türkçeye özgü biçim (Dil.aktif() / Dil.sayi kullan)`);
  });
}

function htmlTara(html, ad, bul) {
  const kok = H.agac(html), kapali = [];
  const satirNo = (k) => html.slice(0, k).split("\n").length;
  H.gez(kok, (o) => {
    const z = o.ozellikler;
    if (z["data-t"] !== undefined || z["data-t-html"] !== undefined) kapali.push([o.basSon, o.kapanisBas ?? o.basSon]);
    for (const oz of ["title", "placeholder", "aria-label", "alt"]) {
      if (z[oz] === undefined) continue;
      const korunan = H.OZELLIKLER.some(([ozT, o2]) => o2 === oz && z[ozT] !== undefined);
      if (!korunan && turkceMi(H.cozHtml(z[oz]))) bul(`${ad}:${satirNo(o.bas)}: ${oz}="${z[oz].slice(0, 80)}"`);
    }
    if (o.ad === "script" && o.ic[0] && !z.src) jsTara(o.ic[0].yazi, ad, bul, satirNo(o.ic[0].bas) - 1);
  });
  const icinde = (k) => kapali.some(([b, s]) => k >= b && k < s);
  (function yazilar(o) {
    for (const c of o.ic || []) {
      if (c.ad) { if (c.ad !== "script" && c.ad !== "style" && c.ad !== "title") yazilar(c); continue; }
      if (c.ham || icinde(c.bas)) continue;
      const y = H.sade(c.yazi);
      if (y && turkceMi(y)) bul(`${ad}:${satirNo(c.bas)}: ${y.slice(0, 90)}`);
    }
  })(kok);
}

// Sunucu kaynağı: kayıt yazısı, C bildirimi ve "// dil-tr" satırı dışındaki her Türkçe yazının dil dosyasında karşılığı olmalı.
// Parça parça kurulan hata ("3" + ". adım bozuk") bütün hâline getirilip kalıplarla denenir.
const KAYIT = /\bkayit\.\w+\(|redKaydi\(|__stdcall|yedekten geri yüklendi|yedek kopyadan okundu/;
let sabitler = null;
function karsiligiVar(y) {
  const b = sabitBul(y);
  if (!b) return sabitler.some((v) => v.includes(y.trim()) && y.trim().length > 3);
  return !b.d || ["ne", "yon"].every((a) => b.d[a] === undefined || !turkceMi(b.d[a]) || sabitBul(b.d[a]));
}
const butun = (ifade) => ifade.replace(/\$\{[^}]*\}/g, "3").split(/\s*\+\s*(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((p) => { const m = /^\s*["'`]([\s\S]*)["'`]\s*$/.exec(p); return m ? m[1] : "3"; }).join("");
function sunucuTara(kaynak, ad, bul) {
  const ham = kaynak.split("\n"), say = new Set();
  let kapali = false; const blok = ham.map((s) => { if (/dil-tr-basla/.test(s)) kapali = true; const b = kapali; if (/dil-tr-bitir/.test(s)) kapali = false; return b; });
  jsTara(kaynak, ad, (x) => {
    const no = Number(/:(\d+): /.exec(x)[1]), satir = ham[no - 1], yazi = x.slice(x.indexOf(": ") + 2);
    if (/Türkçeye özgü biçim/.test(yazi) || KAYIT.test(satir) || blok[no - 1]) return;
    // red(ws, "kayda giden neden", "kullanıcıya giden yazı"): yalnız sonuncusu ekrana çıkar
    if (/\bred(det)?\(ws,/.test(satir) && /^[^"]*"\s*,/.test(satir.slice(satir.indexOf(yazi) + yazi.length))) return;
    const y = yazi.replace(/\$\{[^}]*\}/g, "3");
    if ([y, y + "3", y + "3)", "3" + y, "3" + y + "3", "3" + y + "3)", y.replace(/^[:,]\s*/, "")].some(karsiligiVar)) return; // başına / sonuna değer eklenen yazı
    const h = /new Error\(((?:[^()]|\([^()]*\))*)\)/.exec(satir);
    if (h && karsiligiVar(butun(h[1].replace(/\([^()]*\)/g, "3")))) return;
    if (!say.has(no)) { say.add(no); bul(x); }
  });
}

// Sonuç: bulunan satırların listesi
export function turkceTara(KOK) {
  const bulunan = [], bul = (s) => bulunan.push(s);
  sozlukKur(KOK);
  const tr = JSON.parse(fs.readFileSync(path.join(KOK, "arayuz/dil/tr.json"), "utf8"));
  sabitKur(tr); sabitler = Object.keys(tr).filter((k) => /^(sabit|sunucu|hz)\./.test(k)).map((k) => tr[k]);
  const oku = (y) => fs.readFileSync(path.join(KOK, y), "utf8");
  const liste = (k, re) => fs.existsSync(path.join(KOK, k)) ? fs.readdirSync(path.join(KOK, k)).filter((a) => re.test(a)).map((a) => k + "/" + a) : [];
  for (const y of [...liste("arayuz/js", /\.js$/), ...liste("arayuz/turkmorfizm", /^(?!jetonlar\.|bitig)[\w-]+\.js$/)]) jsTara(oku(y), y, bul);
  jsTara(oku("arayuz/sw.js"), "arayuz/sw.js", bul);
  for (const y of ["arayuz/index.html", "arayuz/kurulum.html", ...liste("mevcut", /\.html$/).filter((a) => !/yayin_paneli/.test(a))]) htmlTara(oku(y), y, bul);
  for (const y of liste("masaustu", /\.(mjs|cjs|js)$/)) jsTara(oku(y), y, bul);
  // sunucu: bütün sabit yazılar. Türkçe yazı serbesttir ama cihaza giderken karşılığı olmalı: "sabit.*" / "sunucu.*" (sunucu/dil-sabit.js)
  for (const y of liste("sunucu", /\.js$/).concat(liste("sunucu/baglantilar", /\.js$/), liste("sunucu/kisayollar", /\.js$/))) sunucuTara(oku(y), y, bul);
  return bulunan;
}
