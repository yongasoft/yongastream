// Tanıma parçalarının ortak dosya okuyucusu (Topuz 2). Programın kendi ayar/kısayol dosyası salt okunur; yol sadece parçanın
// bildiği sabit klasörden gelir (kullanıcıdan/telefondan yol alınmaz).
//   - Boy sınırı: sınırı aşan dosya hiç okunmaz (dev dosya sunucuyu durdurmasın).
//   - Kodlama: UTF-8 (BOM'lu ya da BOM'suz), BOM'lu UTF-16 LE/BE. Başka bir şeyse (ikili dosya, bozuk kodlama) null: parça "okunamadı" der.
//   - Bağlantı izlenmez: son dosya düz dosya olmalı ve çözülmüş gerçek yol istenen yolla aynı olmalı (ara klasör junction/symlink
//     ise de okunmaz; inceleme bulgusu 4). Okunmayan dosya "okunamadı" sayılır, standart tuşlar kalır.
//   - Önbellek (inceleme bulgusu 5): dosyaCoz boy + değişme zamanı aynıysa dosyayı yeniden okumaz/ayrıştırmaz (topuz çevrilirken
//     ana döngüde 8 MB Prefs + 4 MB .kys her 30 sn'de yeniden okunmasın).
import fs from "node:fs";
import path from "node:path";

export const EN_COK_DOSYA = 4 * 1024 * 1024;

export function dosyaOku(yol, enCok = EN_COK_DOSYA) {
  try {
    const st = fs.lstatSync(yol);
    if (!st.isFile() || st.size > enCok || !gercekYolAyni(yol)) return null;
    const b = fs.readFileSync(yol);
    let y;
    if (b[0] === 0xff && b[1] === 0xfe) y = b.subarray(2).toString("utf16le");
    else if (b[0] === 0xfe && b[1] === 0xff) { const c = Buffer.from(b.subarray(2)); c.swap16(); y = c.toString("utf16le"); }
    else {
      y = new TextDecoder("utf-8", { fatal: true }).decode(b);
      if (y.charCodeAt(0) === 0xfeff) y = y.slice(1);
    }
    return y.includes("\u0000") ? null : y;
  } catch { return null; }
}

function gercekYolAyni(yol) {
  try { return fs.realpathSync.native(yol).toLowerCase() === path.resolve(yol).toLowerCase(); } catch { return false; }
}

// Dosyayı okuyup coz(yazi) ile ayrıştırır; boy + değişme zamanı öncekiyle aynıysa önceki sonucu verir. Okunamazsa null.
const onbellek = new Map();
export function dosyaCoz(yol, coz, enCok = EN_COK_DOSYA) {
  let st;
  try { st = fs.lstatSync(yol); } catch { onbellek.delete(yol); return null; }
  const o = onbellek.get(yol);
  if (o && o.boy === st.size && o.zaman === st.mtimeMs && o.enCok === enCok && o.coz === coz) return o.sonuc;
  const y = dosyaOku(yol, enCok);
  let sonuc = null;
  if (y != null) { try { sonuc = coz(y); } catch { sonuc = null; } }
  if (onbellek.size > 50) onbellek.clear();
  onbellek.set(yol, { boy: st.size, zaman: st.mtimeMs, enCok, coz, sonuc });
  return sonuc;
}

// Bir klasörün alt klasörleri (okunamazsa boş)
export function altKlasorler(kok) {
  try { return fs.readdirSync(kok, { withFileTypes: true }).filter((o) => o.isDirectory()).map((o) => o.name); } catch { return []; }
}

// "26.3" gibi sürüm klasörleri, yenisi önce
export function surumSirala(l) { return l.filter((s) => /^\d+\.\d+$/.test(s)).sort((a, b) => b.localeCompare(a, "en", { numeric: true })); }
