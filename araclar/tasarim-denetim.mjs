// yongastream · tasarım denetimi (npm run tasarim-denetim)
// arayuz/ altında css/tasarim.css DIŞINDA elle yazılmış renk kodunu ve kalıp dışı değerleri listeler.
// Kurallar TASARIM.md'de. Sadece Node; paket yok. Temizse çıkış kodu 0, bulgu varsa 1.
//
// Bilerek bırakılan bir satır (ör. kullanıcının seçtiği düğme rengi = veri) aynı satırda
// "tasarim-istisna: <sebep>" yorumuyla işaretlenir; denetim o satırı atlar.
//
// Tutarlılık uyarıları (çıkış kodunu bozmaz; TASARIM.md 6c): ızgara sütununda elle yazılmış px genişlik (sayfa ölçüleri
// --kart-en-dar, --yan-sutun-en-dar / --yan-sutun, --sayfa-en-genis'ten gelmeli) satır satır; dosya başına satır içi stil sayısı
// (JS stil:/style., HTML style=) ve hazır parça yerine elle kurulan düğme/giriş sayısı özet tablo olarak. Bilerek bırakılan ızgara
// satırı "tasarim-istisna: <sebep>" ile işaretlenir.
// Hazır parça uyarıları (çıkış kodunu bozmaz): JS'te pencere, onay, yan panel ve bildirim iskeletini elle kuran satırlar
// listelenir; bunlar turkmorfizm/parcalar.js'teki hazır parçalarla yazılmalı (TASARIM.md → "Hazır parçalar"). Bilerek elle kurulan
// satır "parca-istisna: <sebep>" yorumuyla işaretlenir.
//
// Ölçek bekçisi (TASARIM.md 3a, ölçek motoru): boyut özelliklerinde (width/height/min-/max-, top/left/right/bottom/inset, flex,
// ızgara satır/sütunu, font-size, ekran CSS'inde tanımlanan --değişken) elle px yazmak yasak; ölçü tasarim.css'teki tokenlerden
// (--simge-*, --dokun, --hucre-*, …) ya da ölçü biriminden gelir: calc(26 * var(--u)). Serbest: 0, 1px, 1.5px, 2px (çizgi, ince
// kayma) ve @media kırılma noktaları. Gerçekten sabit kalması gereken satır "olcek-istisna: <sebep>" yorumuyla işaretlenir;
// bütünüyle sabit kalan dosyalar OLCEK_ISTISNA_DOSYA'da gerekçesiyle.
//
// Sıkı motor bekçisi (Q, TASARIM.md 0 "Türkmorfizm Tasarım Sistemi"): ekran dosyalarında (arayuz/js, arayuz/css, index.html,
// kurulum.html; motor = arayuz/turkmorfizm/ ve değer dosyaları hariç) motoru atlayan şeyler dosya başına sayılır:
// elle gölge (box-/text-shadow, drop-shadow değeri sadece var(…)/none değilse), elle SVG çizim (<svg, <path, createElementNS),
// satır içi stil, hazır parça yerine elle kurulan düğme/giriş, "tasarim-istisna" ve "olcek-istisna" işaretli satır.
// Mevcutlar araclar/motor-izinli.json'da ("P3'te taşınacak"); sayı izinliyi aşarsa KALDI. Sayı düşerse liste
// `npm run tasarim-denetim -- --izinli-dusur` ile düşürülür (sadece düşürür, artırmaz; artırmak = bilerek elle düzenleme + gerekçe).
// Dosya boyu bekçisi (KB, 13.12): arayuz/js, arayuz/turkmorfizm, sunucu, masaustu ve araclar altındaki kod dosyası 800 satırı geçerse KALDI.
// Hazır parça sırası bekçisi: parcalar.js'i yükleyen her sayfa/listede parcalar-*.js altısı da tam ve doğru sırada olmalı.
// Mesaj listesi bekçisi (13.12 gece): sunucunun gönderip arayüzün dinlediği her mesaj tipi baglanti.js dağıtım listesinde olmalı (araclar/mesaj-listesi.mjs).
// Ekleme düğmesi bekçisi (KD AS-2, 14.12): JS'te Parca.dugme({ ekleme: true, sadeceSimge: … }) KALDI (bir şey ekleyen düğme yazısız olamaz).
// Sabit yazı bekçisi dil-denetim'dedir (npm run dil-denetim).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mesajListesi } from "./mesaj-listesi.mjs";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARAYUZ = path.join(KOK, "arayuz");
const TASARIM = path.join(ARAYUZ, "css", "tasarim.css");
// Değer (token) dosyaları: renk/ölçü değerlerinin yazıldığı tek yerler (programın tabanı + Türkmorfizm ortak kütüphanesinin temaları)
const DEGER_DOSYALARI = new Set([TASARIM, path.join(ARAYUZ, "turkmorfizm", "olcu.css"), path.join(ARAYUZ, "turkmorfizm", "turkmorfizm.css")]);
const UZANTILAR = new Set([".css", ".html", ".js"]);

// --- Kurallar ---
const RENK_HEX = /(^|[^&\w])#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;   // &#039; gibi HTML işaretleri hariç
const RENK_ISLEV = /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;
const RENK_ADI = /(?:^|[;{"'\s])(?:color|background(?:-color)?|border(?:-[a-z]+)?-color|outline-color|accent-color|fill|stroke)\s*:\s*[^;}"']*\b(white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|silver)\b/i;
// Hazır parçaların kendisi (çekirdek parcalar.js + parcalar-*.js): iskeleti onlar kurar, uyarı dışı
const PARCALAR_RE = /[\\/]turkmorfizm[\\/]parcalar(-[a-z]+)?\.js$/;
// Elle kurulan iskelet: el(..., { sinif: "onay-perde …" }), className = "toast", innerHTML içinde class="onay-kutu", #toast'a doğrudan dokunma
const ISKELET_SINIF = /(?:sinif\s*:\s*|className\s*=\s*|class=\\?)["'](onay-perde|onay-kutu|perde|panel|toast|toast-dugme)(?=["'\s\\])/;
const ISKELET_TOAST = /(?:\$|getElementById)\(\s*["']toast["']\s*\)/;
const ISKELET_ONERI = { "onay-perde": "Parca.pencere / Parca.onay", "onay-kutu": "Parca.pencere / Parca.onay", perde: "Parca.yanPanel (panelAc)",
  panel: "Parca.yanPanel (panelAc)", toast: "Parca.bildirim", "toast-dugme": "Parca.bildirim(…, { geriAl })" };
const BILDIRIM = /(?:^|[;{"'\s])(padding(?:-(?:top|right|bottom|left|inline|block)(?:-start|-end)?)?|margin(?:-(?:top|right|bottom|left|inline|block)(?:-start|-end)?)?|gap|row-gap|column-gap|border(?:-(?:top|bottom)-(?:left|right))?-radius|font-size|transition(?:-duration)?|animation(?:-duration)?)\s*:\s*([^;}"']+)/gi;

// Hizalama ve taşma (TASARIM.md 6b): hep görünen kaydırma çubuğu; düğmede kelime ortasından bölme (CSS'te seçicisinde .dugme/button olan
// kural, JS'te düğme kuran satır). Ad/yol gibi uzun veri liste satırında bölünebilir: sadece düğme denetlenir (yanlış alarm olmasın).
const KAYDIRMA_HEP = /(?:^|[;{"'\s])overflow(?:-[xy])?\s*:\s*scroll\b/i;
const KELIME_BOL = /(?:overflow-wrap|word-wrap)\s*:\s*anywhere|word-break\s*:\s*break-all/i;
const CSS_DUGME_KURAL = /(?:\.dugme\b|\bbutton\b)[^{}]*\{[^}]*(?:overflow-wrap|word-wrap)\s*:\s*anywhere|(?:\.dugme\b|\bbutton\b)[^{}]*\{[^}]*word-break\s*:\s*break-all/i;
const JS_DUGME = /el\(\s*["']button["']|Parca\.dugme\(/;
const EKLEME_YAZISIZ = /\bdugme\(\s*\{([^{}]*)/g; // Parca.dugme({ seçenekler… (ilk iç { e kadar)

// JS'teki satır içi stil yazısı: el(…, { stil: "…" }) ya da x.style.cssText = "…" (yazının ilk parçası)
const STIL_YAZI = /(?:stil\s*:\s*|cssText\s*=\s*)"((?:[^"\\]|\\.)*)"/g;

// Tutarlılık (6c)
const IZGARA_PX = /grid-template-columns\s*:\s*([^;}"]*)/i;
const SATIR_ICI_JS = /\bstil\s*:\s*"|\.style\.(?:cssText|[a-zA-Z]+)\s*=/g;
const SATIR_ICI_HTML = /\bstyle="/g;
const ELLE_OGE = /\bel\(\s*"(button|input|select|textarea|label)"/g;
const ATLA_OZET = /[\/](parcalar|simgeler)\.js$/;

// Ölçek bekçisi
const BOYUT_OZELLIK = /^(width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset(?:-[a-z-]+)?|flex|flex-basis|grid-template-columns|grid-template-rows|grid-auto-rows|grid-auto-columns|vertical-align|text-underline-offset|--[\w-]+)$/i;
const BOYUT_BILDIRIM = /(?:^|[;{"'\s])([a-z-]+|--[\w-]+)\s*:\s*([^;}"']+)/gi;
const JS_STIL_ATAMA = /\.style\.(width|height|minWidth|minHeight|maxWidth|maxHeight|top|left|right|bottom|fontSize|padding|margin|gap)\s*=\s*["'](-?\d*\.?\d+)px["']/;
const OLCEK_ISTISNA_DOSYA = {
  "arayuz/vitrin.html": "vitrin: sanal cihaz çerçeveleri ve örnek kutuları sabit ölçüde çizilir (gösterim sayfası, programda açılmaz)",
  "arayuz/turkmorfizm/vitrin.html": "vitrin: sabit ölçülü telefon/Düzenleyici maketleri (gösterim sayfası, programda açılmaz)",
};
function boyutDenetle(ozellik, deger) {
  if (!BOYUT_OZELLIK.test(ozellik)) return null;
  let d = deger;
  for (let i = 0; i < 4; i++) d = d.replace(/var\(--[\w-]+(?:,[^()]*)?\)/g, "");
  const px = (d.match(/-?\d*\.?\d+px\b/g) || []).filter((x) => !/^-?(0|1|1\.5|2|0?\.5)px$/.test(x));
  return px.length ? `sabit px ölçü: ölçek tokeni ya da calc(N * var(--u)) kullanılmalı (TASARIM.md 3a): ${px.join(" ")}` : null;
}
function satirlarSay(metin, desen) {
  return metin.split(String.fromCharCode(10)).filter((x) => !/parca-istisna/.test(x)).reduce((t, x) => t + (x.match(desen) || []).length, 0);
}
function degerDenetle(ozellik, deger) {
  ozellik = ozellik.toLowerCase();
  const d = deger.replace(/var\(--[\w-]+\)/g, "");   // değişkenler serbest
  if (/^(padding|margin|gap|row-gap|column-gap)/.test(ozellik)) {
    const px = (d.match(/-?\d*\.?\d+px/g) || []).filter((x) => !/^-?(0|1)px$/.test(x));
    if (px.length) return `boşluk değişkeni kullanılmalı (--a1…--a12): ${px.join(" ")}`;
  } else if (/radius$/.test(ozellik)) {
    const px = (d.match(/\d*\.?\d+px/g) || []).filter((x) => x !== "0px");
    if (px.length) return `köşe değişkeni kullanılmalı (--kose-1…6, --kose-tam): ${px.join(" ")}`;
  } else if (ozellik === "font-size") {
    if (/^\s*(0|inherit|100%|1em)\s*$/.test(deger)) return null;
    // Düğme ölçüsüne göre hesaplanan (var(--kare), var(--yazi-boyu)) serbest; alt/üst sınırı da token olmalı (ölçek bekçisi)
    if (/var\(--(kare|yazi-boyu)/.test(deger) && !/\d*\.?\d+px/.test(deger.replace(/var\([^()]*\)/g, ""))) return null;
    if (/\d*\.?\d+(px|rem|em|pt)/.test(d)) return `yazı boyutu değişkeni kullanılmalı (--boy-1…8, --sabit-1…7): ${deger.trim()}`;
  } else if (/^(transition|animation)/.test(ozellik)) {
    const s = d.match(/(?<![\w-])\d*\.?\d+m?s\b/g);
    if (s) return `hareket süresi değişkeni kullanılmalı (--sure-1…5, --sure-nabiz): ${s.join(" ")}`;
  }
  return null;
}

function dosyalar(klasor) {
  const liste = [];
  for (const g of fs.readdirSync(klasor, { withFileTypes: true })) {
    const tam = path.join(klasor, g.name);
    if (g.isDirectory()) liste.push(...dosyalar(tam));
    else if (UZANTILAR.has(path.extname(g.name).toLowerCase()) && !DEGER_DOSYALARI.has(tam)) liste.push(tam);
  }
  return liste;
}

const bulgular = [];
const izgaraUyari = [];
const ozet = []; // [dosya, satır içi stil, elle kurulan öğe]
const parcaUyari = [];
let istisna = 0, olcekIstisna = 0;
for (const dosya of dosyalar(ARAYUZ)) {
  const uz = path.extname(dosya).toLowerCase();
  const metin = fs.readFileSync(dosya, "utf8");
  const satirlar = metin.split(/\r?\n/);
  if (!ATLA_OZET.test(dosya)) {
    const stil = uz === ".js" ? (metin.match(SATIR_ICI_JS) || []).length : uz === ".html" ? (metin.match(SATIR_ICI_HTML) || []).length : 0;
    // Bilerek elle kurulan öğe (satırında "parca-istisna: <sebep>") sayılmaz: renk dairesi, sekme şeridi, menü satırı gibi özel parçalar
    const oge = uz === ".js" ? satirlarSay(metin, ELLE_OGE) : 0;
    if (stil || oge) ozet.push([path.relative(KOK, dosya), stil, oge]);
  }
  satirlar.forEach((satir, i) => {
    if (satir.includes("tasarim-istisna")) { istisna++; return; }
    const olcekDenet = !OLCEK_ISTISNA_DOSYA[path.relative(KOK, dosya).split(path.sep).join("/")] && !satir.includes("olcek-istisna");
    if (satir.includes("olcek-istisna")) olcekIstisna++;
    const yaz = (neden) => bulgular.push(`${path.relative(KOK, dosya)}:${i + 1}  ${neden}\n      ${satir.trim().slice(0, 160)}`);
    if (RENK_HEX.test(satir)) yaz("elle yazılmış renk kodu (#…): tasarim.css değişkeni kullanılmalı");
    else if (RENK_ISLEV.test(satir)) yaz("elle yazılmış renk (rgb/hsl…): tasarim.css değişkeni kullanılmalı");
    else if (uz !== ".js" && RENK_ADI.test(satir)) yaz("renk adı (white, black…): tasarim.css değişkeni kullanılmalı");
    const iz = IZGARA_PX.exec(satir);
    if (iz && /\d+px/.test(iz[1].replace(/var\([^)]*\)/g, "")))
      izgaraUyari.push(`${path.relative(KOK, dosya)}:${i + 1}  ızgarada elle px genişlik: ${iz[1].trim().slice(0, 80)}`);
    if (KAYDIRMA_HEP.test(satir)) yaz("overflow: scroll kaydırma çubuğunu hep gösterir: auto kullanılmalı (TASARIM.md 6b)");
    if (uz === ".js" ? JS_DUGME.test(satir) && KELIME_BOL.test(satir) : CSS_DUGME_KURAL.test(satir))
      yaz("düğme yazısı kelime ortasından bölünüyor (anywhere/break-all): düğme kuralı ortak, ekran yazmaz (TASARIM.md 6b)");
    if (uz === ".js") {
      // JS'te renk + satır içi stil yazıları (stil: "…", cssText = "…") + hazır parça uyarısı. Hesaplanan değerler ("left:" + x + "px") serbest:
      // sadece yazının içine elle yazılmış boşluk/köşe/yazı boyu/süre denetlenir.
      for (const s of satir.matchAll(STIL_YAZI)) {
        for (const m of s[1].matchAll(BILDIRIM)) {
          const neden = degerDenetle(m[1], m[2]);
          if (neden) yaz("JS satır içi stil: " + neden);
        }
        if (olcekDenet) for (const m of s[1].matchAll(BOYUT_BILDIRIM)) {
          const neden = boyutDenetle(m[1], m[2]);
          if (neden) yaz("JS satır içi stil: " + neden);
        }
      }
      const ja = olcekDenet && JS_STIL_ATAMA.exec(satir);
      if (ja && !/^-?(0|1|2)$/.test(ja[2])) yaz(`JS satır içi stil: sabit px ölçü (${ja[1]} = ${ja[2]}px): ölçek tokeni kullanılmalı (TASARIM.md 3a)`);
      if (PARCALAR_RE.test(dosya) || satir.includes("parca-istisna")) return;
      const m = ISKELET_SINIF.exec(satir);
      const neden = m ? `"${m[1]}" elle kuruluyor: ${ISKELET_ONERI[m[1]]} kullanılmalı` : ISKELET_TOAST.test(satir) ? "bildirim kutusuna doğrudan dokunuluyor: Parca.bildirim kullanılmalı" : null;
      if (neden) parcaUyari.push(`${path.relative(KOK, dosya)}:${i + 1}  ${neden}\n      ${satir.trim().slice(0, 160)}`);
      return;
    }
    for (const m of satir.matchAll(BILDIRIM)) {
      const neden = degerDenetle(m[1], m[2]);
      if (neden) yaz(neden);
    }
    if (olcekDenet) for (const m of satir.replace(/@(media|container)[^{]*/g, "").matchAll(BOYUT_BILDIRIM)) {
      const neden = boyutDenetle(m[1], m[2]);
      if (neden) yaz(neden);
    }
  });
  // Ekleme düğmesi yazısız olamaz (KD AS-2, 14.12): Parca.dugme({ … ekleme: true … }) sadeceSimge ile çağrılmaz; bir şey ekleyen/yaratan
  // düğme yazısıyla görünür ("Yeni ekran", "Kategori ekle"). Yazısız simge sadece satır içi küçük işlerde (sil, taşı, gizle, düzenle).
  // Seçenekler çağrının ilk { … } kısmında aranır (tikla: function () { öncesi; çok satırlı çağrı da yakalanır).
  if (uz === ".js" && !PARCALAR_RE.test(dosya)) for (const m of metin.matchAll(EKLEME_YAZISIZ)) {
    if (!/\bekleme\s*:\s*(?!false\b)/.test(m[1]) || !/\bsadeceSimge\s*:\s*(?!false\b)/.test(m[1])) continue;
    const i = metin.slice(0, m.index).split("\n").length - 1;
    if (satirlar[i].includes("tasarim-istisna")) continue;
    bulgular.push(`${path.relative(KOK, dosya)}:${i + 1}  ekleme düğmesi yazısız (sadeceSimge): bir şey ekleyen düğme yazısıyla görünür, sadeceSimge kaldırılmalı (KD AS)\n      ${satirlar[i].trim().slice(0, 160)}`);
  }
}

// --- Sıkı motor bekçisi ---
const IZINLI_DOSYA = path.join(KOK, "araclar", "motor-izinli.json");
const MOTOR_TURLER = {
  golge: "elle gölge (mukarnas jetonu --y-*-golge / --golge-* kullanılmalı)",
  svg: "elle SVG çizim (simge(ad) / motif(ad) / Parca.* kullanılmalı)",
  stil: "satır içi stil (sınıf + jeton kullanılmalı)",
  oge: "elle kurulan düğme/giriş (Parca.dugme / Parca.giris… kullanılmalı)",
  istisna: "tasarim-istisna işaretli satır",
  olcek: "olcek-istisna işaretli satır",
};
const GOLGE = /(?:box-shadow|text-shadow)\s*:\s*([^;}"]+)|drop-shadow\(/gi;
const SVG_ELLE = /<svg\b|<path\b|createElementNS\(/g;
function ekranDosyasi(rel) {
  return /^arayuz\/(js\/|css\/(?!tasarim\.css)|index\.html$|kurulum\.html$|kullanilamaz\.html$)/.test(rel);
}
const motorSay = {};
for (const dosya of dosyalar(ARAYUZ)) {
  const rel = path.relative(KOK, dosya).split(path.sep).join("/");
  if (!ekranDosyasi(rel)) continue;
  const uz = path.extname(dosya).toLowerCase();
  const metin = fs.readFileSync(dosya, "utf8");
  const s = { golge: 0, svg: 0, stil: 0, oge: 0, istisna: 0, olcek: 0 };
  for (const satir of metin.split(/\r?\n/)) {
    for (const m of satir.matchAll(GOLGE)) {
      if (m[1] === undefined) { s.golge++; continue; }
      if (!/^\s*(none|inherit|var\(--[\w-]+\)(\s*,\s*var\(--[\w-]+\))*)\s*(!important)?\s*$/.test(m[1])) s.golge++;
    }
    s.svg += (satir.match(SVG_ELLE) || []).length;
    if (satir.includes("tasarim-istisna")) s.istisna++;
    if (satir.includes("olcek-istisna")) s.olcek++;
  }
  s.stil = uz === ".js" ? (metin.match(SATIR_ICI_JS) || []).length : uz === ".html" ? (metin.match(SATIR_ICI_HTML) || []).length : 0;
  s.oge = uz === ".js" ? satirlarSay(metin, ELLE_OGE) : 0;
  for (const k of Object.keys(s)) if (!s[k]) delete s[k];
  if (Object.keys(s).length) motorSay[rel] = s;
}
let izinli = {};
try { izinli = JSON.parse(fs.readFileSync(IZINLI_DOSYA, "utf8")).dosyalar || {}; } catch { izinli = {}; }
const motorAsim = [], motorDusus = [];
for (const [rel, s] of Object.entries(motorSay)) for (const [k, n] of Object.entries(s)) {
  const iz = (izinli[rel] || {})[k] || 0;
  if (n > iz) motorAsim.push(`${rel}  ${MOTOR_TURLER[k]}: ${n} (izinli ${iz})`);
}
for (const [rel, s] of Object.entries(izinli)) for (const [k, iz] of Object.entries(s)) {
  const n = (motorSay[rel] || {})[k] || 0;
  if (n < iz) motorDusus.push(`${rel}  ${k}: ${iz} → ${n}`);
}
if (process.argv.includes("--izinli-dusur")) {
  const yeni = {};
  for (const [rel, s] of Object.entries(izinli)) for (const [k, iz] of Object.entries(s)) {
    const n = Math.min(iz, (motorSay[rel] || {})[k] || 0);
    if (n) (yeni[rel] ||= {})[k] = n;
  }
  const eski = JSON.parse(fs.readFileSync(IZINLI_DOSYA, "utf8"));
  eski.dosyalar = yeni;
  fs.writeFileSync(IZINLI_DOSYA, JSON.stringify(eski, null, 2) + "\n");
  console.log(`Motor izinli listesi düşürüldü (${motorDusus.length} kalem).`);
  motorDusus.length = 0;
}
const motorToplam = (o) => Object.values(o).reduce((t, s) => t + Object.values(s).reduce((a, b) => a + b, 0), 0);
if (motorDusus.length) console.log(`Motor bekçisi: ${motorDusus.length} kalem azaldı, izinli listeyi düşür: npm run tasarim-denetim -- --izinli-dusur\n  ${motorDusus.join("\n  ")}\n`);
if (motorAsim.length) {
  console.log(`Motor bekçisi KALDI: ${motorAsim.length} yeni motor dışı yazım (ekranlar sadece motordan çağırır; CLAUDE.md "Motorlar", TASARIM.md 0)\n  ${motorAsim.join("\n  ")}\n`);
}

// --- Korunacaklar bekçisi (TASARIM.md 0h): beğenilen öğelerin tanımı değişirse uyarı (çıkış kodunu bozmaz; bilerek mi?) ---
// araclar/korunacaklar.json: her öğe { ad, dosya, bas (düzenli ifade), son? }; son varsa bas'tan son'a kadar blok, yoksa bas'a uyan bütün
// satırlar özetlenir. Bilerek değiştirildiyse: npm run tasarim-denetim -- --korunacak-onayla (özetleri yeniler).
const KORU_DOSYA = path.join(KOK, "araclar", "korunacaklar.json");
const korunacakUyari = [];
try {
  const { createHash } = await import("node:crypto");
  const koru = JSON.parse(fs.readFileSync(KORU_DOSYA, "utf8"));
  let degisti = false;
  for (const o of koru.ogeler) {
    const satirlar = fs.readFileSync(path.join(KOK, o.dosya), "utf8").split(/\r?\n/);
    const bas = new RegExp(o.bas), son = o.son ? new RegExp(o.son) : null;
    let secili = [];
    if (son) { const i = satirlar.findIndex((x) => bas.test(x)); if (i >= 0) { const j = satirlar.findIndex((x, k) => k > i && son.test(x)); secili = satirlar.slice(i, j < 0 ? i + 1 : j + 1); } }
    else secili = satirlar.filter((x) => bas.test(x));
    const ozet = secili.length ? createHash("sha1").update(secili.join("\n")).digest("hex").slice(0, 12) : "YOK";
    if (process.argv.includes("--korunacak-onayla")) { if (o.ozet !== ozet) { o.ozet = ozet; degisti = true; } }
    else if (o.ozet !== ozet) korunacakUyari.push(`${o.ad} (${o.dosya})${ozet === "YOK" ? ": tanım bulunamadı" : ""}`);
  }
  if (degisti) { fs.writeFileSync(KORU_DOSYA, JSON.stringify(koru, null, 2) + "\n"); console.log("Korunacaklar özeti yenilendi.\n"); }
} catch (e) { korunacakUyari.push("korunacaklar.json okunamadı: " + e.message); }
if (korunacakUyari.length) console.log(`Korunacaklar UYARI: ${korunacakUyari.length} korunan öğe değişti; bilerek mi? (TASARIM.md 0h; onaylıysa: npm run tasarim-denetim -- --korunacak-onayla)\n  ${korunacakUyari.join("\n  ")}\n`);

// Vitrin ve Bitig açılış yoklaması (I12): parçalar (parcalar.js) dil işlevi T()'yi kullanır; sayfa dil/dil.js ve
// turkmorfizm/dil.js'i parcalar.js'ten ÖNCE yüklemezse açılışta "T is not defined" olur ve parçaların bir kısmı çizilmez (N1'deki hata).
for (const sayfa of ["arayuz/vitrin.html", "arayuz/turkmorfizm/vitrin.html", "arayuz/turkmorfizm/bitig.html"]) {
  let html = ""; try { html = fs.readFileSync(path.join(KOK, sayfa), "utf8"); } catch { continue; }
  const betikler = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1].replace(/^(\.\.\/|\.\/)+/, "").replace(/^turkmorfizm\//, "tm/"));
  const sira = (ad) => betikler.findIndex((b) => b === ad || b.endsWith("/" + ad));
  const parca = sira("parcalar.js"), cekirdek = betikler.findIndex((b) => /(^|\/)dil\/dil\.js$/.test(b)), parcaDil = betikler.findIndex((b) => b === "dil.js" || b === "tm/dil.js");
  if (parca < 0) continue;
  if (cekirdek < 0 || cekirdek > parca) bulgular.push(`${sayfa}  vitrin açılışı: dil/dil.js parcalar.js'ten önce yüklenmiyor (T is not defined)`);
  if (parcaDil < 0 || parcaDil > parca) bulgular.push(`${sayfa}  vitrin açılışı: turkmorfizm/dil.js parcalar.js'ten önce yüklenmiyor (parça yazıları yok)`);
}

// Hazır parçaların yükleme sırası (KB, 13.12): parcalar.js çekirdektir, öbür altı dosya ondan sonra bu sırayla gelir (her biri öncekilerin
// verdiğini Parca._ic'ten alır). parcalar.js'i yükleyen her yerde altısı da tam ve sıralı olmalı; eksikse o sayfada parçaların bir kısmı yok.
const PARCA_SIRASI = ["parcalar.js", "parcalar-durum.js", "parcalar-girdi.js", "parcalar-pencere.js", "parcalar-panel.js", "parcalar-duzen.js", "parcalar-bilgisayar.js"];
for (const yer of ["arayuz/index.html", "arayuz/kurulum.html", "arayuz/vitrin.html", "arayuz/turkmorfizm/vitrin.html", "arayuz/turkmorfizm/bitig.html", "arayuz/js/cevrimdisi.js", "arayuz/sw.js"]) {
  let s = ""; try { s = fs.readFileSync(path.join(KOK, yer), "utf8"); } catch { continue; }
  const sira = [...s.matchAll(/(?:<script\s+src="|")(?:[^"]*\/)?(parcalar(?:-[a-z]+)?\.js)"/g)].map((m) => m[1]);
  if (!sira.length) continue;
  if (sira.join() !== PARCA_SIRASI.join()) bulgular.push(`${yer}  hazır parçaların yükleme sırası: ${sira.join(" → ")}; olması gereken ${PARCA_SIRASI.join(" → ")}`);
}

// Dosya boyu bekçisi (KB, karar 12.12: "bir dosya bir iş"): kod dosyası en çok 800 satır (hedef ~500). Geçen dosya işlerine göre bölünür;
// bölünemeyecek olan gerekçesiyle DOSYA_BOYU_IZINLI'ye yazılır. araclar/ da bakılır (kart ID, 14.12).
const DOSYA_BOYU_SINIR = 800, DOSYA_BOYU_IZINLI = {
  "araclar/duman-testi.mjs": "kart ID'nin üç dosyasından değil; tek akışlı deneme, bölünmesi ayrı iş",
  "araclar/tiklama-z7-gorunus.cjs": "kart ID'nin üç dosyasından değil (849 satır); bölünmesi ayrı iş",
};
const boyDosyalari = (klasor, alt) => { const l = []; let g = []; try { g = fs.readdirSync(path.join(KOK, klasor), { withFileTypes: true }); } catch { return l; }
  for (const d of g) { const y = klasor + "/" + d.name; if (d.isDirectory()) { if (alt && d.name !== "node_modules") l.push(...boyDosyalari(y, alt)); } else if (/\.(m|c)?js$/.test(d.name)) l.push(y); }
  return l; };
for (const y of [...boyDosyalari("arayuz/js"), ...boyDosyalari("arayuz/turkmorfizm"), ...boyDosyalari("sunucu"), ...boyDosyalari("masaustu", true), ...boyDosyalari("araclar", true)]) {
  const n = fs.readFileSync(path.join(KOK, y), "utf8").replace(/\n$/, "").split("\n").length;
  if (n > DOSYA_BOYU_SINIR && !DOSYA_BOYU_IZINLI[y]) bulgular.push(`${y}  dosya boyu ${n} satır (sınır ${DOSYA_BOYU_SINIR}): içindeki işlere göre bölünmeli`);
}

// Mesaj listesi bekçisi: yeni mesaj tipi baglanti.js'teki case listesine eklenmezse "Mesaj listede yok" uyarısı düşer (13.12 gece ikinci kez)
{
  const { eksik } = mesajListesi(KOK);
  for (const t of eksik) bulgular.push(`arayuz/js/baglanti.js  sunucunun "${t}" mesajı ws.onmessage dağıtım listesinde yok (case "${t}": yay(m.tip, m); eklenmeli)`);
}

if (izgaraUyari.length) {
  console.log(`Izgara uyarısı: ${izgaraUyari.length} (çıkış kodunu bozmaz; sayfa ölçüleri değişkenden: TASARIM.md 6c)\n`);
  console.log(izgaraUyari.join("\n") + "\n");
}
if (ozet.length) {
  ozet.sort((a, b) => (b[1] + b[2]) - (a[1] + a[2]));
  console.log("Tutarlılık özeti (çıkış kodunu bozmaz): satır içi stil ve hazır parça yerine elle kurulan düğme/giriş, dosya başına\n");
  console.log("  " + "dosya".padEnd(34) + "stil".padStart(6) + "elle öğe".padStart(11));
  for (const [d, a, b] of ozet) console.log("  " + d.padEnd(34) + String(a).padStart(6) + String(b).padStart(11));
  console.log("  " + "toplam".padEnd(34) + String(ozet.reduce((t, x) => t + x[1], 0)).padStart(6) + String(ozet.reduce((t, x) => t + x[2], 0)).padStart(11) + "\n");
}
if (parcaUyari.length) {
  console.log(`Hazır parça uyarısı: ${parcaUyari.length} (çıkış kodunu bozmaz; TASARIM.md → "Hazır parçalar")\n`);
  console.log(parcaUyari.join("\n") + "\n");
}
if (bulgular.length || motorAsim.length) {
  if (!bulgular.length) process.exit(1);
  console.log(`Tasarım denetimi: ${bulgular.length} sorun (kurallar: TASARIM.md)\n`);
  console.log(bulgular.join("\n"));
  console.log(`\nİşaretli istisna satırı: ${istisna}`);
  process.exit(1);
}
console.log(`Motor bekçisi temiz: izinli (P3'te taşınacak) ${motorToplam(izinli)}, şu an ${motorToplam(motorSay)}.`);
console.log(`Tasarım denetimi temiz. (İşaretli istisna satırı: ${istisna}; ölçek istisnası: ${olcekIstisna}, sabit dosya: ${Object.keys(OLCEK_ISTISNA_DOSYA).length})`);
