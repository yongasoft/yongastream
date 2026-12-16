// Olay bildirimleri (iş kartı PB, 4a; 4b baskın + yayındaki uyarı): takip, abone, hediye abone, bağış/bit, baskın gelince telefonda ve bilgisayarda kısa bildirim
// (ekran: arayuz/js/olay-bildirim.js; anahtarlar Ayarlar → Platformlar). Hangi türün bildirim vereceği burada tutulur: ortak ayar
// veri/olay-bildirim.json (yedeğe kendiliğinden girer; varsayılan hepsi açık). Satırlara "bildir" işaretini sohbet.js koyar (acik(tur)),
// böylece her cihaz aynı kararı görür. Platformu adıyla bilmez: yeni platform aynı olay türlerini verince bu dosya değişmez.
// YETKİ: ayarı bilgisayar ve şifreli bağlı, kilitsiz cihaz görür (KU 2); değiştirmek tanım yazabilen cihaz
// (bilgisayar ya da Sahip, roller.js tanimYazabilir). "Cihazı dene" bağlantısı (ws.deneme) değiştiremez. Ayarda olay içeriği yoktur.
import fs from "node:fs";
import path from "node:path";
import { VERI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { T } from "./dil.js";

// 4b: aynı anahtar yayındaki uyarıyı da yönetir (uyarilar.js acik); baskın 4b ile eklendi
export const BILDIRIM_TURLERI = Object.freeze(["takip", "abone", "hediyeAbone", "bagis", "baskin"]);
const TIPLER = ["olayBildirimIste", "olayBildirimAyar"];
// Bilinmeyen anahtar düşer, eksik olan açık sayılır (varsayılan: hepsi açık)
export function bildirimAyari(h) {
  const a = {};
  for (const t of BILDIRIM_TURLERI) a[t] = !(h && typeof h === "object" && h[t] === false);
  return a;
}

export function olayBildirimKur({ P }) {
  const dosya = veriDosyasi({ dosya: path.join(VERI, "olay-bildirim.json"), eski: path.join(VERI, "olay-bildirim.eski.json"), etiket: "olayBildirim",
    oku: (d) => { const j = JSON.parse(fs.readFileSync(d, "utf8")); if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("format"); return j; },
    geriYazi: "Olay bildirimi ayarı yedekten geri yüklendi", bosYazi: "olay bildirimi ayarı varsayılanla başlıyor" });
  let ayar = bildirimAyari(dosya.veri);

  // Alan (KU 2): bilgisayar ya da şifreli bağlı, kilitsiz cihaz. Sohbet bölümü kapalı cihaz da alır (Ayarlar'da görünür).
  const alabilir = (w) => w.yetkili && w.rol !== "ekran" && (w.yerel === true || (w.sifreli === true && !!P.yonetici && !P.yonetici.kilitliMi(w)));
  const durum = (ws) => ({ tip: "olayBildirim", ayar: { ...ayar }, yazabilir: !ws.deneme && tanimYazabilir(ws) });
  function herkeseGonder() { for (const w of wss.clients) if (alabilir(w)) gonder(w, durum(w)); }
  function sonuc(ws, m, ok, hataAnahtari) {
    gonder(ws, { tip: "olayBildirimSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok, ...(ok ? {} : { hata: T(ws, hataAnahtari) }) });
  }
  function mesaj(ws, m) {
    if (!ws.yetkili || ws.rol === "ekran") return;
    if (m.tip === "olayBildirimIste") return alabilir(ws) ? gonder(ws, durum(ws)) : undefined;
    if (m.tip === "olayBildirimAyar") {
      if (ws.deneme || !tanimYazabilir(ws) || !alabilir(ws)) return sonuc(ws, m, false, "sunucu.olayBildirim.yetkiYok");
      const g = m.ayar;
      if (!g || typeof g !== "object" || Array.isArray(g) || Object.getPrototypeOf(g) !== Object.prototype) return sonuc(ws, m, false, "sunucu.olayBildirim.bozukIstek");
      const k = Object.keys(g);
      if (!k.length || !k.every((t) => BILDIRIM_TURLERI.includes(t) && typeof g[t] === "boolean")) return sonuc(ws, m, false, "sunucu.olayBildirim.bozukIstek");
      const yeni = { ...ayar };
      for (const t of k) yeni[t] = g[t];
      try { dosya.yaz(yeni); } catch (h) { kayit.hata("[olayBildirim] Ayar kaydedilemedi", h.message); return sonuc(ws, m, false, "sunucu.olayBildirim.kaydedilemedi"); }
      ayar = yeni;
      kayit.bilgi(`[olayBildirim] Ayar değişti (kapalı: ${BILDIRIM_TURLERI.filter((t) => !ayar[t]).join(", ") || "yok"})`);
      sonuc(ws, m, true); return herkeseGonder();
    }
  }
  function cihazGirdi(ws) { if (alabilir(ws)) gonder(ws, durum(ws)); }
  return { TIPLER, mesaj, cihazGirdi, acik: (tur) => ayar[tur] === true };
}
