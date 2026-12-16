// Ortak ayar (V) geçmişi ve "geri al" (MAKRO-PLAN §17 "Cihaz rolleri" adım 5).
// - Bilgisayarın ya da Sahip cihazın her ayar kaydından önce, sunucudaki eski hali veri/ayar-gecmisi/ klasörüne bir dosya olarak
//   yazılır. Aynı cihazın 2 dakika içindeki art arda kayıtları tek sürüm sayılır (düzenleme oturumunun başındaki hal saklanır).
// - En fazla EN_COK sürüm ve toplam EN_COK_BOYUT; fazlası en eskiden silinir (korunan birkaç sürüm hariç: korunanlar()).
// - Liste mesajında sadece sıra no, zaman ve değiştiren cihazın adı gider (ayarın içeriği, pencere başlığı vb. gitmez).
// - Geri alma da bir kayıttır: o anki hal önce geçmişe yazılır (geri alma da geri alınabilir); son kaydeden kazanır, bütün cihazlar
//   anında güncellenir. Yetki ve korunan alanlar çağıran tarafta (komutlar.js: tanimYazabilir, korunanlariKoru, vKoru).
import fs from "node:fs";
import path from "node:path";
import { VERI } from "./ayarlar.js";
import { kayit } from "./kayit.js";

import { dilHatasi } from "./dil.js";
const KLASOR = path.join(VERI, "ayar-gecmisi");
const EN_COK = 30, EN_COK_BOYUT = 150 * 1024 * 1024, BIRLESTIR_MS = 2 * 60 * 1000;
const AD = /^(\d{13})-(\d{1,9})\.json$/;
let son = { kim: "", t: 0 };

function dosyalar() {
  try { return fs.readdirSync(KLASOR).filter((d) => AD.test(d)).sort(); } catch { return []; }
}
// Korunan sürümler: art arda çok kayıt yapan bir cihaz (ör. çalınan Sahip telefon) son EN_COK sürümü kendi
// kayıtlarıyla doldurup saldırı öncesi hali silemesin diye şu sürümler sayı/boyut sınırından muaftır: son 7 günün her birinin
// İLK sürümü (o günün başındaki hal), 10 dakikadan ve 1 saatten eski en yeni sürüm. En fazla 9 dosya.
function korunanlar(l, simdi = Date.now()) {
  const k = new Set(), gunler = new Map();
  let on = null, saat = null;
  for (const d of l) { // l eskiden yeniye sıralı
    const t = Number(AD.exec(d)[1]);
    const gun = new Date(t).toDateString();
    if (simdi - t < 7 * 864e5 && !gunler.has(gun)) gunler.set(gun, d);
    if (simdi - t >= 10 * 60e3) on = d;
    if (simdi - t >= 60 * 60e3) saat = d;
  }
  for (const d of gunler.values()) k.add(d);
  if (on) k.add(on);
  if (saat) k.add(saat);
  return k;
}
function budama() {
  const l = dosyalar(), koru = korunanlar(l);
  let toplam = 0, sayi = 0;
  for (let i = l.length - 1; i >= 0; i--) {
    if (koru.has(l[i])) continue;
    try { toplam += fs.statSync(path.join(KLASOR, l[i])).size; } catch { /* önemsiz */ }
    if (++sayi > EN_COK || toplam > EN_COK_BOYUT) try { fs.unlinkSync(path.join(KLASOR, l[i])); } catch { /* önemsiz */ }
  }
}

// eski: { surum, V, degistiren, zaman } (üstüne yazılmak üzere olan hal). kim: yeni kaydı yapanın adı.
export function gecmiseYaz(eski, kim, birlestirme = true) {
  if (!eski || !eski.V) return;
  const simdi = Date.now();
  if (birlestirme && son.kim === kim && simdi - son.t < BIRLESTIR_MS) { son.t = simdi; return; }
  son = { kim, t: simdi };
  try {
    fs.mkdirSync(KLASOR, { recursive: true });
    const veri = JSON.stringify({ zaman: eski.zaman || new Date(simdi).toISOString(), degistiren: String(eski.degistiren || "").slice(0, 40), surum: eski.surum, V: eski.V });
    fs.writeFileSync(path.join(KLASOR, `${simdi}-${Number(eski.surum) || 0}.json`), veri);
    budama();
  } catch (h) { kayit.hata("Ayar geçmişi yazılamadı", h.message); }
}

export function gecmisListesi() {
  return dosyalar().reverse().map((d) => {
    let degistiren = "", zaman = "";
    try { const o = JSON.parse(fs.readFileSync(path.join(KLASOR, d), "utf8")); degistiren = String(o.degistiren || "").slice(0, 40); zaman = String(o.zaman || "").slice(0, 40); } catch { /* bozuk dosya: boş */ }
    return { no: d.replace(/\.json$/, ""), zaman, degistiren };
  });
}

// Döner: sürümün V'si ya da hata fırlatır
export function gecmisOku(no) {
  const d = String(no || "") + ".json";
  if (!AD.test(d) || !dosyalar().includes(d)) throw dilHatasi("sunucu.ayarGecmisi.buSurumArtikYok");
  const o = JSON.parse(fs.readFileSync(path.join(KLASOR, d), "utf8"));
  if (!o || !o.V || !Array.isArray(o.V.sayfalar)) throw dilHatasi("sunucu.ayarGecmisi.surumDosyasiBozuk");
  return o.V;
}
