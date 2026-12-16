// Tekerlek / kaydırıcı ses işlemleri (O4; MAKRO-PLAN §8 madde 8): Windows ana sesi, uygulama sesi, OBS ses kaynağı, Voicemeeter kanalı (4b).
//
// Tekerlek saniyede onlarca adım üretir; her adımı ayrı ayrı Windows'a ya da OBS'e göndermek yerine seyreltilir:
//   - Göreli (tekerlek, kaydırıcının yön işlemleri): aynı hedefe gelen adımlar toplanır, ARALIK_MS'de bir tek değişiklik olarak uygulanır.
//   - Mutlak (kaydırıcının "ses seviyesi" modu): son konum uygulanır, aradakiler atılır.
// Hedef anahtarı ("ana", "p:chrome.exe", "o:<OBS kimliği>") başına tek bekleyen iş vardır; kuyruk yoktur.
// İşlemler sabit listeden: Windows sesi islemler.js anaSes / programSes ile, OBS sesi OBS'in komut yoluyla (kaynakAyar).
// Yetki (şifreli ya da yerel bağlantı), kilitli cihaz ve saniyedeki adım sınırı makro.js / yonetici.js'te, buraya gelmeden önce bakılır.
// Değişen seviye bütün cihazlara makro.js'in ses yoklamasıyla gider (degisti); OBS'teki değişiklik ayrıca OBS'in kendi olayıyla yayılır.
import { ISLEMLER, vmSesUygula } from "./islemler.js";

import { dilHatasi } from "./dil.js";
const ARALIK_MS = 50;              // saniyede en çok 20 değişiklik (hedef başına)
const OBS_ALT = -60, OBS_SESSIZ = -100; // OBS: -60 dB'nin altı tamamen kısık (-∞)
const BEKLENEN_MS = 1000;          // OBS değişikliği olayla geri gelene kadar son gönderilen değer esas alınır

// Kaydırıcı konumu (0…1000) ↔ OBS dB: OBS'in kendi sürgüsü gibi küpsel (Parca.sesKanali ile aynı)
export function obsKonumdanDb(v) { return v <= 0 ? OBS_SESSIZ : Math.max(OBS_SESSIZ, Math.round(600 * Math.log10(v / 1000)) / 10); }
export function obsDbdenKonum(db) { return !(db > OBS_SESSIZ) ? 0 : Math.round(1000 * Math.min(1, Math.pow(10, db / 60))); }

function anahtar(a) { return a.tur === "anaSes" ? "ana" : a.tur === "programSes" ? "p:" + a.program : a.tur === "vmSes" ? "v:" + a.kanal + a.no : "o:" + a.kaynak; }

// obs: ObsBaglanti (bağlı değilse OBS hedefi hata verir). hata(ws, kontrolId, metin): telefona kısa hata. degisti(): seviye değişti.
export function kontrolSesKur({ obs, hata, degisti }) {
  const bekleyen = new Map(); // anahtar -> { a, ws, id, fark?, konum? }
  const beklenen = new Map(); // OBS kimliği -> { db, z }
  let z = null, calisiyor = false;

  // Göreli: n adım (işaret yönü islem'den gelir). Mutlak: konum 0…1000.
  function adim(ws, id, a, n) { ekle(ws, id, a, (x) => { delete x.konum; x.fark = (x.fark || 0) + (a.islem === "azalt" ? -1 : 1) * n * a.deger; }); }
  function mutlak(ws, id, a, konum) { ekle(ws, id, a, (x) => { delete x.fark; x.konum = konum; }); }
  function ekle(ws, id, a, degistir) {
    const k = anahtar(a), x = bekleyen.get(k) || {};
    x.a = a; x.ws = ws; x.id = id; degistir(x);
    bekleyen.set(k, x);
    if (!z && !calisiyor) z = setTimeout(uygula, ARALIK_MS);
  }

  async function uygula() {
    z = null; calisiyor = true;
    const isler = [...bekleyen.values()]; bekleyen.clear();
    for (const x of isler) {
      try { await tekUygula(x); }
      catch (h) { hata(x.ws, x.id, (h && h.message) || "Ses değiştirilemedi"); }
    }
    calisiyor = false;
    if (isler.length) degisti();
    if (bekleyen.size && !z) z = setTimeout(uygula, ARALIK_MS);
  }

  async function tekUygula(x) {
    const a = x.a;
    if (a.tur === "obsSes") return obsUygula(x);
    // Voicemeeter kanalı (4b): -60…+12 dB; konum doğrusal (islemler.js vmSesUygula)
    if (a.tur === "vmSes") return vmSesUygula(a, x.konum != null ? { konum: x.konum } : { fark: x.fark });
    // Windows: Windows'un kendi davranışı korunur (artırınca sessiz kalkar, azaltınca kalmaz); sınır 0…100 sistem-windows.js'te
    const hedef = a.tur === "programSes" ? { program: a.program } : {};
    if (x.konum != null) return ISLEMLER[a.tur].calistir({ ...hedef, islem: "ayarla", deger: Math.round(x.konum / 10) });
    if (!x.fark) return;
    ISLEMLER[a.tur].calistir({ ...hedef, islem: x.fark > 0 ? "artir" : "azalt", deger: Math.min(100, Math.abs(x.fark)) });
  }

  async function obsUygula(x) {
    const a = x.a;
    if (!obs || !obs.bagli) throw dilHatasi("sunucu.kontrolSes.obsBagliDegil");
    const ad = Object.keys(obs.durum.sesKimlik || {}).find((n) => obs.durum.sesKimlik[n] === a.kaynak);
    const simdi = ad && obs.durum.sesAyar[ad];
    if (!simdi) throw dilHatasi("sunucu.kontrolSes.buSesKaynagiObs", { ad: (a.ad ? ": " + a.ad : "") });
    let db;
    if (x.konum != null) db = obsKonumdanDb(x.konum);
    else {
      if (!x.fark) return;
      const b = beklenen.get(a.kaynak), su = b && Date.now() - b.z < BEKLENEN_MS ? b.db : simdi.seviye;
      db = Math.max(OBS_ALT, su) + x.fark;
      db = db < OBS_ALT ? OBS_SESSIZ : Math.min(0, Math.round(db * 10) / 10);
    }
    beklenen.set(a.kaynak, { db, z: Date.now() });
    await obs.komut("kaynakAyar", { kaynak: ad, sesAyar: { seviye: db } });
  }

  // "Hepsini durdur": bekleyen değişiklikler atılır
  function durdur() { clearTimeout(z); z = null; bekleyen.clear(); }
  // Bağlantı koptu: o bağlantının bekleyen işleri atılır
  function baglantiKapandi(ws) { for (const [k, x] of bekleyen) if (x.ws === ws) bekleyen.delete(k); }

  return { adim, mutlak, durdur, baglantiKapandi };
}
