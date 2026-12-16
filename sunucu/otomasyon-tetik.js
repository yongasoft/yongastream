// Otomasyon tetikleyicileri (O8): otomasyonu kendiliğinden başlatan olaylar. Tanımlar veri/otomasyonlar.json'da (otomasyon.js).
//
// Türler:
//   programAcilinca / programKapaninca: çalışan programlar listesinde o dosya adı (photoshop.exe) belirdi / kayboldu
//   programOne: öndeki program o dosya adına geçti (pencere başlığına bakılmaz)
//   yayinBasla / yayinBit / kayitBasla / kayitBit: OBS'in durumundan (obs nesnesinin "durum" olayı; obs*.js değişmedi)
//   saat: günün saati (SS:DD), isteğe bağlı haftanın günleri (boş = her gün)
//   platform (PB 5a): bağlantı merkezinin olay katmanından gelen olay (takip, abone, baskın, kanal puanı ödülü…). Türler platformu bilmeyen
//     OLAY_TURLERI'nden (sohbet ve komut hariç); ödülde isteğe bağlı ödül adı (boş = her ödül). Olaydaki kullanıcı adı ve metin
//     hiçbir yere geçmez, kayda sadece tür yazılır. Olayı sunucu.js bağlar (P.baglantilar.olayDinle → platformOlayi).
//
// Korumalar:
//   - Her tetikleyici varsayılan KAPALI (acik: false); kullanıcı otomasyon başına açar.
//   - Aynı otomasyon "bekleme" süresi (10 sn – 1 saat, varsayılan 60 sn) dolmadan yeniden tetiklenmez; çalışırken hiç tetiklenmez.
//   - Bütün otomasyonlar için dakikada en çok EN_COK_DAKIKA otomatik başlatma; fazlası atlanır ve kayda bir kez yazılır.
//   - Adım motorunun sınırları (adım, süre, aynı anda) aynen geçerli; "Başka otomasyonu çalıştır" adımı yok.
//   - Program listesi ve öndeki program SADECE açık bir tetikleyici o türü istiyorsa okunur. İlk okuma sadece başlangıç kabul edilir
//     (program açılırken zaten çalışanlar "açıldı" sayılmaz). OBS'e bağlanınca ilk saniyelerdeki durum da başlangıç sayılır.
//   - Kayda "otomatik: program açılınca, photoshop.exe" gibi yazılır; pencere başlığı okunmaz, yazılmaz, telefona gitmez.
import { kayit } from "./kayit.js";
import { korumali } from "./parca.js";
import { calisanSurecleriOku, ondekiOku } from "./sistem.js";

import { dilHatasi } from "./dil.js";
import { exeAdiGecerli } from "./program-yolu.js";
import { OLAY_TURLERI, SINIR, temizle } from "./baglanti-olay.js";
const TETIK = { programAcilinca: "program açılınca", programKapaninca: "program kapanınca", programOne: "program öne gelince", // dil-tr
  yayinBasla: "yayın başlayınca", yayinBit: "yayın bitince", kayitBasla: "kayıt başlayınca", kayitBit: "kayıt bitince", saat: "saat", platform: "platform olayı" }; // dil-tr
export const PLATFORM_OLAYLARI = Object.freeze(OLAY_TURLERI.filter((t) => t !== "sohbet" && t !== "komut"));
const odulAdi = (s) => temizle(String(s == null ? "" : s)).slice(0, SINIR.baslik).toLocaleLowerCase("tr");
const PROGRAM_TETIK = new Set(["programAcilinca", "programKapaninca", "programOne"]);
const BEKLEME_EN_AZ = 10, BEKLEME_EN_COK = 3600, BEKLEME_VARSAYILAN = 60, EN_COK_DAKIKA = 10;
const SUREC_MS = 2000, ONDEKI_MS = 700, SAAT_MS = 15000, OBS_SAKIN_MS = 5000;

// Kaydedilen tetikleyiciyi süzer (bozuksa hata)
export function tetikDogrula(t) {
  if (!t || typeof t !== "object" || !Object.prototype.hasOwnProperty.call(TETIK, t.tur)) throw dilHatasi("sunucu.otomasyonTetik.tetikleyiciTuruBilinmiyor");
  const b = Math.round(Number(t.bekleme));
  const s = { tur: t.tur, acik: t.acik === true, bekleme: Number.isFinite(b) ? Math.max(BEKLEME_EN_AZ, Math.min(BEKLEME_EN_COK, b)) : BEKLEME_VARSAYILAN };
  if (PROGRAM_TETIK.has(t.tur)) {
    s.exe = String(t.exe || "").trim().toLowerCase();
    if (!exeAdiGecerli(s.exe)) throw dilHatasi("sunucu.otomasyonTetik.tetikleyicideProgramSecilmedi");
    s.ad = String(t.ad || "").replace(/[\u0000-\u001f]/g, "").slice(0, 40) || s.exe;
  }
  if (t.tur === "saat") {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(t.saat || ""));
    if (!m) throw dilHatasi("sunucu.otomasyonTetik.tetikleyicininSaatiGecersizSs");
    s.saat = m[0];
    s.gunler = [...new Set((Array.isArray(t.gunler) ? t.gunler : []).map(Number).filter((g) => Number.isInteger(g) && g >= 0 && g <= 6))].sort();
  }
  if (t.tur === "platform") {
    if (!PLATFORM_OLAYLARI.includes(t.olay)) throw dilHatasi("sunucu.otomasyonTetik.platformOlayiBilinmiyor");
    s.olay = t.olay;
    if (t.olay === "odul") s.odul = temizle(String(t.odul == null ? "" : t.odul)).slice(0, SINIR.baslik);
  }
  return s;
}

// tanimlar(): [{ id, tetik }], baslat(id, kim): otomasyonu başlatır (hata verebilir), calisiyor(id), kendiExe(): bu programın dosya adı
export function tetikKur({ obs, tanimlar, baslat, calisiyor, kendiExe }) {
  const son = new Map(); // otomasyon kimliği -> son otomatik başlatma zamanı
  let dakika = { bas: 0, n: 0 }, fazlaUyari = 0;
  const etkin = (tur) => tanimlar().filter((t) => t.tetik && t.tetik.acik && t.tetik.tur === tur);

  function tetikle(t, neden) {
    const simdi = Date.now();
    if (calisiyor(t.id) || simdi - (son.get(t.id) || 0) < t.tetik.bekleme * 1000) return;
    if (simdi - dakika.bas > 60000) dakika = { bas: simdi, n: 0 };
    if (dakika.n >= EN_COK_DAKIKA) {
      if (simdi - fazlaUyari > 60000) { fazlaUyari = simdi; kayit.uyari("[otomasyon] Çok sık otomatik tetikleme", `dakikada en fazla ${EN_COK_DAKIKA}; fazlası atlandı`); }
      return;
    }
    son.set(t.id, simdi); dakika.n++; // başlatılamasa da bekleme işler (hata kaydı dolmasın)
    try { baslat(t.id, "otomatik: " + neden); } // dil-tr
    catch (h) { kayit.uyari("[otomasyon] Otomatik başlatılamadı", `${neden}: ${h.message}`); }
  }
  const programNeden = (t) => `${TETIK[t.tetik.tur]}, ${t.tetik.exe}`;

  // ---------- Program açıldı / kapandı ----------
  let surecler = null;
  function surecYokla() {
    const ac = etkin("programAcilinca"), kap = etkin("programKapaninca");
    if (!ac.length && !kap.length) { surecler = null; return; }
    let simdi;
    try { simdi = new Set(calisanSurecleriOku().map((s) => s.exe)); } catch { return; }
    if (surecler) {
      for (const t of ac) if (simdi.has(t.tetik.exe) && !surecler.has(t.tetik.exe)) tetikle(t, programNeden(t));
      for (const t of kap) if (!simdi.has(t.tetik.exe) && surecler.has(t.tetik.exe)) tetikle(t, programNeden(t));
    }
    surecler = simdi;
  }

  // ---------- Program öne geldi ----------
  let ondeki = null;
  function oneYokla() {
    const l = etkin("programOne");
    if (!l.length) { ondeki = null; return; }
    const o = ondekiOku(); // başlık da okunur ama kullanılmaz, saklanmaz
    if (!o || !o.exe || o.exe === kendiExe()) return; // bu programın kendi penceresi araya girince değişmiş sayılmaz
    if (ondeki !== null && o.exe !== ondeki) for (const t of l) if (t.tetik.exe === o.exe) tetikle(t, programNeden(t));
    ondeki = o.exe;
  }

  // ---------- Saat ----------
  const saatSon = new Map(); // otomasyon kimliği -> bugün hangi dakikada tetiklendi (aynı dakikada bir kez)
  const iki = (n) => String(n).padStart(2, "0");
  function saatYokla() {
    const l = etkin("saat");
    if (!l.length) return;
    const n = new Date(), ss = iki(n.getHours()) + ":" + iki(n.getMinutes()), anahtar = n.toDateString() + " " + ss;
    for (const t of l) {
      if (t.tetik.saat !== ss || (t.tetik.gunler.length && !t.tetik.gunler.includes(n.getDay())) || saatSon.get(t.id) === anahtar) continue;
      saatSon.set(t.id, anahtar);
      tetikle(t, "saat " + ss);
    }
  }

  // ---------- OBS: yayın / kayıt ----------
  let obsDurum = null, obsSakin = 0;
  if (obs && typeof obs.on === "function") {
    obs.on("baglanti", () => { obsDurum = null; obsSakin = Date.now() + OBS_SAKIN_MS; });
    obs.on("durum", korumali("otomasyon", (d) => {
      const y = { yayin: !!(d && d.yayin), kayit: !!(d && d.kayit) };
      if (!obsDurum || Date.now() < obsSakin) { obsDurum = y; return; }
      if (y.yayin !== obsDurum.yayin) { const tur = y.yayin ? "yayinBasla" : "yayinBit"; for (const t of etkin(tur)) tetikle(t, TETIK[tur]); }
      if (y.kayit !== obsDurum.kayit) { const tur = y.kayit ? "kayitBasla" : "kayitBit"; for (const t of etkin(tur)) tetikle(t, TETIK[tur]); }
      obsDurum = y;
    }));
  }

  // ---------- Platform olayı (PB 5a): çekirdeğin donmuş, süzülmüş olayı ----------
  function platformOlayi(o) {
    if (!o || !PLATFORM_OLAYLARI.includes(o.tur)) return;
    for (const t of etkin("platform")) {
      if (t.tetik.olay !== o.tur) continue;
      if (o.tur === "odul" && t.tetik.odul && odulAdi(t.tetik.odul) !== odulAdi(o.baslik)) continue;
      tetikle(t, `${TETIK.platform}, ${o.tur}`); // kullanıcı adı ve metin kayda yazılmaz
    }
  }

  setInterval(korumali("otomasyon", surecYokla), SUREC_MS);
  setInterval(korumali("otomasyon", oneYokla), ONDEKI_MS);
  setInterval(korumali("otomasyon", saatYokla), SAAT_MS);

  // Tanımlar kaydedilince: silinen otomasyonların izleri atılır
  function yenile() {
    const var_ = new Set(tanimlar().map((t) => t.id));
    for (const id of [...son.keys()]) if (!var_.has(id)) son.delete(id);
    for (const id of [...saatSon.keys()]) if (!var_.has(id)) saatSon.delete(id);
  }
  return { yenile, platformOlayi };
}
