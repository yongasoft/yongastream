// yongastream · paket-simgesi.js · Mağaza (paketli) uygulamasının simgesi: exe'sinde gömülü simge yoksa paketin
// AppxManifest.xml dosyasının gösterdiği logo resmi okunur (Windows çağrısı yok, sadece dosya okuma). exeSimgesi kullanır.
// Resim paket klasörünün dışından okunmaz, sadece PNG kabul edilir. Sonuç PNG data: adresi ya da "".
import fs from "node:fs";
import path from "node:path";

const EN_COK_BOY = 200000; // bayt
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Exe'den yukarı doğru paketin kökü (AppxManifest.xml olan klasör)
function paketKoku(yol) {
  let k = path.dirname(yol);
  for (let i = 0; i < 5 && k !== path.dirname(k); i++, k = path.dirname(k)) if (fs.existsSync(path.join(k, "AppxManifest.xml"))) return k;
  return "";
}
// Exe'nin kendi <Application> bölümündeki logo (yoksa paketteki ilk logo)
function logoAdi(xml, exeGoreli) {
  const bolumler = xml.match(/<Application\b[\s\S]*?<\/Application>/gi) || [];
  const benim = bolumler.find((b) => ((/\bExecutable="([^"]+)"/i.exec(b) || [])[1] || "").replace(/\//g, "\\").toLowerCase() === exeGoreli);
  for (const b of benim ? [benim, ...bolumler] : bolumler) {
    const e = /\bSquare44x44Logo="([^"]+)"/i.exec(b) || /\bSquare150x150Logo="([^"]+)"/i.exec(b);
    if (e) return e[1];
  }
  return "";
}
// "Logo.png" dosyası çoğu zaman yalnız nitelikli adlarla vardır: Logo.targetsize-32_altform-unplated.png, Logo.scale-200.png.
// Aday sırası: zeminsiz hedef boy → hedef boy → ölçek; her kümede istenen boya en yakın büyük (yoksa en büyük).
function adaylar(klasor, ad, boy) {
  const govde = ad.replace(/\.png$/i, "").toLowerCase(), l = [];
  for (const d of fs.readdirSync(klasor)) {
    const k = d.toLowerCase();
    if (!k.endsWith(".png") || !(k === govde + ".png" || k.startsWith(govde + "."))) continue;
    const nitelik = k.slice(govde.length, -4);
    if (/contrast-|altform-lightunplated/.test(nitelik)) continue;
    const hedef = /targetsize-(\d+)/.exec(nitelik), olcek = /scale-(\d+)/.exec(nitelik);
    const px = hedef ? Number(hedef[1]) : Math.round(44 * (olcek ? Number(olcek[1]) : 100) / 100);
    l.push({ d, px, sira: hedef ? (/altform-unplated/.test(nitelik) ? 0 : 1) : 2 });
  }
  const uzak = (x) => (x.px >= boy ? x.px - boy : 10000 + boy - x.px);
  return l.sort((a, b) => a.sira - b.sira || uzak(a) - uzak(b));
}
export function paketSimgesi(yol, boy) {
  try {
    const kok = paketKoku(String(yol));
    if (!kok) return "";
    const logo = logoAdi(fs.readFileSync(path.join(kok, "AppxManifest.xml"), "utf8"), path.relative(kok, String(yol)).replace(/\//g, "\\").toLowerCase());
    if (!logo) return "";
    const tam = path.resolve(kok, logo.replace(/\\/g, path.sep));
    if (path.relative(kok, tam).startsWith("..") || path.isAbsolute(path.relative(kok, tam))) return "";
    for (const a of adaylar(path.dirname(tam), path.basename(tam), boy)) {
      const dosya = path.join(path.dirname(tam), a.d);
      if (fs.statSync(dosya).size > EN_COK_BOY) continue;
      const b = fs.readFileSync(dosya);
      if (b.subarray(0, 8).equals(PNG)) return "data:image/png;base64," + b.toString("base64");
    }
  } catch { /* okunamadı: simge yok */ }
  return "";
}
