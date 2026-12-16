// npm run dil-denetim (MAKRO-PLAN.md §18): dil dosyalarının (arayuz/dil/<kod>.json) denetimi. Paket yok, sadece okur
// (--esitle verilirse HTML'deki yedek Türkçe yazıları tr.json'dakiyle eşitler).
//   KALDI: bozuk JSON, yazı olmayan değer, değerde kontrol karakteri, Türkçede olmayan (fazla) anahtar, {değişken} uyuşmazlığı,
//          kodda/HTML'de kullanılıp tr.json'da olmayan anahtar, HTML'deki yedek yazının tr.json'dan farklı olması.
//   UYARI: çevrilmemiş (eksik) anahtar (o yazı Türkçe görünür; --tam ile KALDI), hiçbir yerde kullanılmayan anahtar,
//   KALDI (16.12): dil dosyası dışında kalmış Türkçe yazı (dil-turkce.mjs; --liste hepsini yazar).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as H from "./dil-html.mjs";
import { turkceTara } from "./dil-turkce.mjs";

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const KLASOR = path.join(KOK, "arayuz", "dil");
const ESITLE = process.argv.includes("--esitle"), TAM = process.argv.includes("--tam");
const HTMLLER = ["arayuz/index.html", "arayuz/kurulum.html", "arayuz/kullanilamaz.html"];
const KOD_KLASORLERI = ["arayuz/js", "arayuz/turkmorfizm", "arayuz/dil", "sunucu", "mevcut", "masaustu"];

let kaldi = 0, uyari = 0;
const kal = (s) => { kaldi++; console.log("  KALDI  " + s); };
const uyar = (s) => { uyari++; console.log("  uyarı  " + s); };
const degiskenler = (s) => new Set([...s.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1]));

// ---- 1) Dosyalar
const diller = {};
for (const ad of fs.readdirSync(KLASOR).filter((a) => a.endsWith(".json")).sort()) {
  const kod = ad.slice(0, -5);
  let v;
  try { v = JSON.parse(fs.readFileSync(path.join(KLASOR, ad), "utf8").replace(/^﻿/, "")); }
  catch (h) { kal(`${ad}: bozuk JSON (${h.message}) → program bu dil yerine Türkçe gösterir`); continue; }
  if (!v || typeof v !== "object" || Array.isArray(v)) { kal(`${ad}: nesne değil`); continue; }
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(kod)) kal(`${ad}: dosya adı dil kodu değil (ör. en.json, pt-br.json)`);
  if (!v._dil || typeof v._dil.ad !== "string") kal(`${ad}: "_dil": { "ad": "…" } (dilin kendi adı) yok`);
  diller[kod] = v;
}
const tr = diller.tr;
if (!tr) { kal("tr.json yok ya da bozuk: ana dil"); bitir(); }
const anahtarlar = Object.keys(tr).filter((a) => a !== "_dil");

console.log(`Dil denetimi: ${Object.keys(diller).length} dil, ${anahtarlar.length} anahtar`);
for (const a of anahtarlar) if (typeof tr[a] !== "string") kal(`tr.json "${a}": yazı değil`);
// Değerde kontrol karakteri: JSON bozulmaz ama yazı bozulur (ör. "C:\yol" yerine yazılan "\f", "\b" kaçışı). Satır sonu ve sekme serbest.
for (const [kod, v] of Object.entries(diller)) for (const [a, d] of Object.entries(v)) {
  const k = typeof d === "string" && /[\x00-\x08\x0b-\x1f]/.exec(d);
  if (k) kal(`${kod}.json "${a}": değerde kontrol karakteri var (\\u${k[0].charCodeAt(0).toString(16).padStart(4, "0")}; ters bölü kaçışı mı?)`);
}

// ---- 2) Diller arası
for (const [kod, v] of Object.entries(diller)) {
  if (kod === "tr") continue;
  const eksik = [];
  for (const a of anahtarlar) {
    if (v[a] === undefined) { eksik.push(a); continue; }
    if (typeof v[a] !== "string") { kal(`${kod}.json "${a}": yazı değil`); continue; }
    const d0 = degiskenler(tr[a]), d1 = degiskenler(v[a]);
    const fazla = [...d1].filter((x) => !d0.has(x)), yok = [...d0].filter((x) => !d1.has(x));
    if (fazla.length) kal(`${kod}.json "${a}": Türkçede olmayan değişken {${fazla.join("}, {")}} (bu yazı Türkçe gösterilir)`);
    if (yok.length) kal(`${kod}.json "${a}": eksik değişken {${yok.join("}, {")}}`);
  }
  for (const a of Object.keys(v)) if (a !== "_dil" && tr[a] === undefined) kal(`${kod}.json "${a}": Türkçede yok (fazla anahtar)`);
  if (eksik.length) {
    const gruplar = {};
    eksik.forEach((a) => { const g = a.split(".").slice(0, 2).join("."); gruplar[g] = (gruplar[g] || 0) + 1; });
    const s = `${kod}.json: ${eksik.length} çevrilmemiş anahtar (Türkçe görünür): ` + Object.entries(gruplar).map(([g, n]) => `${g}.* ${n}`).join(", ");
    if (TAM) kal(s); else uyar(s);
  }
}

// ---- 3) Kodda kullanılan anahtarlar
const kullanilan = new Set(), onekler = new Set();
function tara(dosya) {
  const s = fs.readFileSync(dosya, "utf8");
  for (const m of s.matchAll(/\bT\(\s*(?:[A-Za-z_$][\w$.]*\s*,\s*)?["']([A-Za-z0-9_-]+\.[A-Za-z0-9_.-]+)["']/g)) kullanilan.add(m[1]);
  for (const m of s.matchAll(/data-t(?:-html|-title|-aria|-yer)?=["']([A-Za-z0-9_.-]+)["']/g)) kullanilan.add(m[1]);
  for (const m of s.matchAll(/["']([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*\.)["']\s*\+/g)) onekler.add(m[1]);
  for (const m of s.matchAll(/["']((?:[a-zA-Z0-9_]+\.){1,}[a-zA-Z0-9_]+)["']/g)) if (tr[m[1]] !== undefined) kullanilan.add(m[1]);
}
for (const k of KOD_KLASORLERI) {
  const d = path.join(KOK, k);
  if (!fs.existsSync(d)) continue;
  // Alt klasörler de (ör. sunucu/baglantilar/: parçanın adAnahtar'ı); node_modules hariç
  for (const ad of fs.readdirSync(d, { recursive: true })) if (/\.(js|mjs|cjs|html)$/.test(ad) && !/node_modules/.test(ad)) tara(path.join(d, ad));
}
for (const h of HTMLLER) tara(path.join(KOK, h));
for (const a of kullanilan) if (tr[a] === undefined && !a.endsWith(".")) kal(`"${a}" kodda kullanılıyor ama tr.json'da yok`);
// hz.*: hazır adlar, kayıttaki adla eşleşince Dil.hazir kullanır; sabit.*: sunucunun Türkçe yazısıyla eşleşir (sunucu/dil-sabit.js). Kodda anahtar olarak geçmezler
const kullanilmayan = anahtarlar.filter((a) => !kullanilan.has(a) && !/^(hz|sabit)\./.test(a) && ![...onekler].some((o) => a.startsWith(o)));
if (kullanilmayan.length) uyar(`${kullanilmayan.length} anahtar hiçbir yerde kullanılmıyor: ${kullanilmayan.slice(0, 12).join(", ")}${kullanilmayan.length > 12 ? " …" : ""}`);

// ---- 4) HTML'deki yedek Türkçe yazı = tr.json
for (const h of HTMLLER) {
  const yol = path.join(KOK, h);
  const html = fs.readFileSync(yol, "utf8");
  const degis = [];
  H.gez(H.agac(html), (o) => {
    const z = o.ozellikler;
    for (const [ozT, oz] of H.OZELLIKLER) {
      if (z[ozT] === undefined || tr[z[ozT]] === undefined) continue;
      if (H.sade(z[oz] || "") !== H.sade(tr[z[ozT]])) {
        if (ESITLE) {
          const bas = html.slice(o.bas, o.basSon), re = new RegExp(`(\\s${oz}=)("[^"]*"|'[^']*')`);
          if (re.test(bas)) degis.push([o.bas, o.basSon, bas.replace(re, `$1"${tr[z[ozT]].replace(/"/g, "&quot;")}"`)]);
        } else kal(`${h}: ${oz} yedeği "${z[ozT]}" tr.json'dakinden farklı (npm run dil-denetim -- --esitle)`);
      }
    }
    if (z["data-t"] !== undefined && tr[z["data-t"]] !== undefined) {
      const y = H.duzYazi(html, o);
      if (y && H.sade(y.yazi) !== H.sade(tr[z["data-t"]])) {
        if (ESITLE) degis.push([y.bas, y.son, y.yazi.match(/^\s*/)[0] + H.kacir(tr[z["data-t"]]) + y.yazi.match(/\s*$/)[0]]);
        else kal(`${h}: "${z["data-t"]}" yedek yazısı tr.json'dakinden farklı (npm run dil-denetim -- --esitle)`);
      }
    }
    if (z["data-t-html"] !== undefined && tr[z["data-t-html"]] !== undefined) {
      const y = H.zenginYazi(html, o);
      if (H.sade(y.yazi) !== H.sade(tr[z["data-t-html"]])) {
        if (ESITLE) degis.push([y.bas, y.son, tr[z["data-t-html"]]]);
        else kal(`${h}: "${z["data-t-html"]}" yedek yazısı tr.json'dakinden farklı (npm run dil-denetim -- --esitle)`);
      }
    }
  });
  if (degis.length) {
    let yeni = html;
    degis.sort((a, b) => b[0] - a[0]).forEach(([b, s, y]) => { yeni = yeni.slice(0, b) + y + yeni.slice(s); });
    fs.writeFileSync(yol, yeni);
    console.log(`  ${h}: ${degis.length} yedek yazı tr.json'a göre eşitlendi`);
  }
}

// ---- 5) Dil dosyası dışında kalmış Türkçe yazı (kayıt yazıları ve "// dil-tr" işaretli satırlar hariç)
const turkce = turkceTara(KOK);
if (turkce.length) {
  kal(`${turkce.length} yazı dil dosyası dışında Türkçe (öbür dillerde Türkçe görünür; sunucudaysa "sabit.*" anahtarı ekle; ekrana çıkmıyorsa satır sonuna // dil-tr):`);
  const goster = process.argv.includes("--liste") ? turkce : turkce.slice(0, 15);
  goster.forEach((x) => console.log("           " + x));
  if (goster.length < turkce.length) console.log(`           … (${turkce.length - goster.length} tane daha; npm run dil-denetim -- --liste)`);
}
bitir();

function bitir() {
  console.log(kaldi ? `\nSONUÇ: KALDI (${kaldi} sorun, ${uyari} uyarı)` : `\nSONUÇ: GEÇTİ (${uyari} uyarı)`);
  process.exit(kaldi ? 1 : 0);
}
