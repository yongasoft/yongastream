// Kurgu programı işaret dosyaları (iş kartı J, 2. adım): kayıt bitince seçilen kurgu programının açabileceği dosya videonun yanına
// yazılır (düz yazı dosyası kurgu.js'te her zaman ayrıca yazılır). Burada sadece biçim üreticiler ve program tablosu var; dosya
// yazma, OBS ve ayar kurgu.js'te. Resmi belgesi okunan biçimler:
//   xmeml (Final Cut Pro 7 XML): Apple "Final Cut Pro XML" belgesi (Elements: marker, sequence, rate, file, pathurl; Basics: yapı).
//     Kare sayıları tamsayı, sıranın rate'ine göre (timebase + ntsc; NTSC'de 30 → 29,97). İşaret: in = kare, out = -1 (tek kare)
//     ya da bitiş karesi (aralık). Premiere bu dosyayı Dosya → İçe Aktar ile açar (gerçek denemeyle doğrulanacak).
//   FCPXML 1.10: Apple "FCPXML" belgesi (DTD 1.10; marker start/duration/value/note; asset + media-rep; zaman saniyenin kesri).
// Kullanıcı metni (işaret notu, dosya adı) XML'e her zaman kaçışla girer; XML'de geçersiz karakterler atılır.
// Program tablosu genel: yeni program = tabloya bir satır (id, biçim, kurulu programlar kaydında tanınacağı exe/ad kalıbı).
import path from "node:path";
import { pathToFileURL } from "node:url";

export const KURGU_PROGRAMLARI = [
  { id: "duz", bicim: "" },
  { id: "premiere", bicim: "xmeml", uzanti: ".xml", exe: /^adobe premiere pro\b.*\.exe$/i, ad: /^adobe premiere pro\b/i },
  // Final Cut Pro sadece Mac'te: Windows'ta kurulu bulunmaz, elle seçilir (dosya Mac'e taşınıp açılır)
  { id: "finalcut", bicim: "fcpxml", uzanti: ".fcpxml", exe: /^final cut pro\b.*\.exe$/i, ad: /^final cut pro\b/i },
];
export function kurguProgrami(id) { return KURGU_PROGRAMLARI.find((p) => p.id === id) || null; }
// kurulu: [{ ad, exe }] (sistem.js kuruluProgramlariOku: Başlat menüsü + Windows'un kurulu programlar kaydı). Tablodaki ilk eşleşen.
export function kuruluKurguProgrami(kurulu) {
  for (const p of KURGU_PROGRAMLARI) {
    if (!p.bicim) continue;
    if ((kurulu || []).some((k) => k && ((typeof k.exe === "string" && p.exe.test(k.exe)) || (typeof k.ad === "string" && p.ad.test(k.ad))))) return p.id;
  }
  return "duz";
}

// ---- XML kaçışı ----
// XML 1.0'da izin verilmeyen karakterler (denetim karakterleri, eşsiz vekil yarımları, FFFE/FFFF) atılır; satır sonu ve sekme boşluk olur
const GECERSIZ = /[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
export function xmlKac(s) {
  return String(s == null ? "" : s).replace(GECERSIZ, "").replace(/[\t\r\n]+/g, " ")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// ---- Kare hızı ----
function ebob(a, b) { while (b) [a, b] = [b, a % b]; return a; }
// OBS'in fpsNumerator/fpsDenominator'ı (GetVideoSettings). Okunamazsa 30 kare (kurgu.js raporlar).
export function kareHizi(pay, payda) {
  let p = Math.round(Number(pay)), q = Math.round(Number(payda) || 1);
  if (!(p > 0 && q > 0 && p / q >= 1 && p / q <= 240)) return { pay: 30, payda: 1 };
  const g = ebob(p, q); p /= g; q /= g;
  return { pay: p, payda: q };
}
function kare(ms, h) { return Math.max(0, Math.round((ms / 1000) * h.pay / h.payda)); }
function kareAlt(ms, h) { return Math.max(0, Math.floor((ms / 1000) * h.pay / h.payda)); }
// xmeml rate: NTSC (x000/1001) → timebase x, ntsc TRUE; tam sayı → kendisi; diğerleri en yakın tam sayı
function xmemlHiz(h) {
  const ntsc = h.payda === 1001 && h.pay % 1000 === 0;
  return { timebase: ntsc ? h.pay / 1000 : Math.round(h.pay / h.payda), ntsc };
}
// FCPXML zamanı: k kare = k × payda / pay saniye (kesir olarak, kareye tam oturur)
function fcpZaman(k, h) { return k === 0 ? "0s" : h.payda === 1 && k % h.pay === 0 ? `${k / h.pay}s` : `${k * h.payda}/${h.pay}s`; }

// Ortak giriş: o = { videoYolu (mutlak), sureMs, hiz: { pay, payda }, genislik, yukseklik,
//   isaretler: [{ ms, bitisMs?, ad, not }] }  (ad/not dosya dilinde, kurgu.js hazırlar)
function hazirla(o) {
  const h = kareHizi(o.hiz && o.hiz.pay, o.hiz && o.hiz.payda);
  const isaretler = (o.isaretler || []).map((i) => {
    const bas = kare(i.ms, h);
    const bit = i.bitisMs != null ? kare(i.bitisMs, h) : -1;
    return { bas, bit: bit > bas ? bit : -1, ad: String(i.ad || ""), not: String(i.not || "") };
  });
  const enSon = isaretler.reduce((m, i) => Math.max(m, i.bit > 0 ? i.bit : i.bas + 1), 1);
  const sure = Math.max(kareAlt(Number(o.sureMs) || 0, h), enSon);
  const genislik = Math.round(Number(o.genislik)) > 0 ? Math.round(Number(o.genislik)) : 1920;
  const yukseklik = Math.round(Number(o.yukseklik)) > 0 ? Math.round(Number(o.yukseklik)) : 1080;
  const ad = path.basename(o.videoYolu);
  return { h, isaretler, sure, genislik, yukseklik, ad, kok: path.basename(o.videoYolu, path.extname(o.videoYolu)) };
}

// file://localhost/C%3A/Klasor/Video%20adi.mp4 (Apple: pathurl, boşluk %20). Ağ yolu (\\sunucu\paylasim\…) → file://sunucu/paylasim/…
function pathurl(yol) {
  const ag = /^\\\\([^\\]+)\\(.*)$/.exec(yol);
  const parcalar = (ag ? ag[2] : yol).split(/[\\/]+/).filter(Boolean).map(encodeURIComponent);
  return `file://${ag ? encodeURIComponent(ag[1]) : "localhost"}/${parcalar.join("/")}`;
}

export function xmemlUret(o) {
  const v = hazirla(o), r = xmemlHiz(v.h);
  const hiz = `<rate><timebase>${r.timebase}</timebase><ntsc>${r.ntsc ? "TRUE" : "FALSE"}</ntsc></rate>`;
  const tc = `<timecode>${hiz}<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>`;
  const goruntu = `<samplecharacteristics>${hiz}<width>${v.genislik}</width><height>${v.yukseklik}</height><pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics>`;
  const ad = xmlKac(v.ad), sira = xmlKac(v.kok);
  const klip = (id, ic) => `          <clipitem id="${id}">
            <name>${ad}</name>
            <enabled>TRUE</enabled>
            <duration>${v.sure}</duration>
            ${hiz}
            <start>0</start>
            <end>${v.sure}</end>
            <in>0</in>
            <out>${v.sure}</out>
${ic}
          </clipitem>`;
  const dosya = `            <file id="dosya-1">
              <name>${ad}</name>
              <pathurl>${xmlKac(pathurl(o.videoYolu))}</pathurl>
              ${hiz}
              <duration>${v.sure}</duration>
              ${tc}
              <media>
                <video>${goruntu}</video>
                <audio><samplecharacteristics><depth>16</depth><samplerate>48000</samplerate></samplecharacteristics><channelcount>2</channelcount></audio>
              </media>
            </file>`;
  const isaretler = v.isaretler.map((i) => `    <marker>
      <name>${xmlKac(i.ad)}</name>
      <comment>${xmlKac(i.not)}</comment>
      <in>${i.bas}</in>
      <out>${i.bit}</out>
    </marker>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
  <sequence id="yongastream-1">
    <name>${sira}</name>
    <duration>${v.sure}</duration>
    ${hiz}
    ${tc}
    <media>
      <video>
        <format>${goruntu}</format>
        <track>
${klip("klip-goruntu", dosya)}
        </track>
      </video>
      <audio>
        <track>
${klip("klip-ses", `            <file id="dosya-1"/>
            <sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>`)}
        </track>
      </audio>
    </media>
${isaretler}
  </sequence>
</xmeml>
`;
}

export function fcpxmlUret(o) {
  const v = hazirla(o);
  const kareSure = fcpZaman(1, v.h), sure = fcpZaman(v.sure, v.h);
  const ad = xmlKac(v.ad), sira = xmlKac(v.kok);
  const isaretler = v.isaretler.map((i) => `            <marker start="${fcpZaman(i.bas, v.h)}" duration="${i.bit > 0 ? fcpZaman(i.bit - i.bas, v.h) : kareSure}" value="${xmlKac(i.ad)}"${i.not ? ` note="${xmlKac(i.not)}"` : ""}/>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.10">
  <resources>
    <format id="r1" frameDuration="${kareSure}" width="${v.genislik}" height="${v.yukseklik}"/>
    <asset id="r2" name="${sira}" start="0s" duration="${sure}" hasVideo="1" format="r1" hasAudio="1" audioSources="1" audioChannels="2">
      <media-rep kind="original-media" src="${xmlKac(pathToFileURL(o.videoYolu).href)}"/>
    </asset>
  </resources>
  <event name="yongastream">
    <project name="${sira}">
      <sequence format="r1" duration="${sure}" tcStart="0s" tcFormat="NDF">
        <spine>
          <asset-clip ref="r2" offset="0s" name="${ad}" start="0s" duration="${sure}" format="r1" tcFormat="NDF">
${isaretler}
          </asset-clip>
        </spine>
      </sequence>
    </project>
  </event>
</fcpxml>
`;
}

export function isaretDosyasiUret(bicim, o) {
  if (bicim === "xmeml") return xmemlUret(o);
  if (bicim === "fcpxml") return fcpxmlUret(o);
  return "";
}
