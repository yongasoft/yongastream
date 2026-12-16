// Görev çubuğu widget'larının veri kaynakları (5. iş): CPU, RAM, disk, ağ (10d), açık programlar. Panelde "Görev çubuğu" düğmesi
// (gorev { tur: "gorevCubugu" }) ve Panel merkezindeki "Bilgisayar" sayfası bu verileri gösterir (arayuz/js/widgetlar.js).
// Sadece bilgi: program öne getirme / kapatma yok (öne getirme "Programlar" düğmesinde, programlar.js gecisSec).
//
// YENİ WIDGET EKLEMEK (1.1'de izleyici sayısı, takipçi, sohbet gibi platform widget'ları da böyle gelir):
//   1) Sunucuda veri gerekiyorsa, kendi parçasından (ör. platform.js) bir kaynak kaydeder:
//        import { widgetKaynagiEkle } from "./widgetlar.js";
//        widgetKaynagiEkle({ id: "izleyici", aralikMs: 15000, oku: async () => ({ sayi: 42 }) });
//      oku() küçük, JSON'a çevrilebilir bir veri döndürür (null = gösterecek bir şey yok). Kişisel içerik (pencere başlığı,
//      dosya yolu, şifre, anahtar) döndürmez; sohbet gibi kullanıcı içeriği kayda (kayit.js) yazılmaz.
//   2) Arayüzde arayuz/js/widgetlar.js'te widgetEkle({ id: "izleyici", ad, simge, kaynak: "izleyici", ozet, ciz }) ile çizimi kaydeder.
//      Kaynağı sunucuda olmayan widget (OBS yayın sağlığı gibi, verisi zaten cihazda olan) kaynak vermez, kendi verisini okur.
//   Görünürlük/sıra ayarı (V.gorevCubugu) yeni widget'ı kendiliğinden listeye alır; başka bir şey değişmez.
//
// Yoklama sadece biri bakarken: cihaz görev çubuğunu ya da Bilgisayar sayfasını gösterirken birkaç saniyede bir "widgetIste"
// gönderir; son istekten 20 sn sonra o kaynak okunmaz (medya.js'teki gibi). Her kaynak kendi aralığında okunur, veri sadece
// değişince gider. Eşzamanlılık: aynı veri bütün cihazlara aynı mesajla gider.
// Gizlilik: veri sadece bilgisayara ve şifreli bağlantılara gider (açık program adları); OBS'teki ekran sayfalarına gitmez.
// Program adları ve simgeleri kayda yazılmaz. Pencere başlığı hiç okunmaz.
// Yetki: "widgetIste" sadece okuma isteğidir (değer almaz, sadece kayıtlı kaynak kimlikleri); ayar yazma ortak ayar üstünden
// (V.gorevCubugu; tanımı bilgisayar ya da Sahip yazar, komutlar.js vGecerli doğrular).
import os from "node:os";
import fs from "node:fs";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { wss, gonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { exeSimgesiOku, agSayaclariOku } from "./sistem.js";

import { dilHatasi } from "./dil.js";
const TIPLER = ["widgetIste"];
const ISTEK_SURESI_MS = 20000, TIK_MS = 1000, SIMGE_SAKLA = 200, ID = /^[a-z][a-zA-Z0-9]{1,23}$/;

// ---------- Kayıt noktası ----------
const KAYNAKLAR = new Map(); // id → { id, aralikMs, oku, son: { json, veri, zaman }, okundu, okunuyor, istek, hataYazildi }
export function widgetKaynagiEkle(k) {
  if (!k || !ID.test(String(k.id || "")) || typeof k.oku !== "function") throw dilHatasi("sunucu.widgetlar.widgetKaynagiBozukId");
  if (KAYNAKLAR.has(k.id)) throw dilHatasi("sunucu.widgetlar.buWidgetKaynagiZaten", { id: k.id });
  // İsteğe bağlı: alabilir(ws) → bu bağlantı bu kaynağın verisini alabilir mi (ör. Kilitli cihaz almaz; Pencereler paneli, iş kartı L);
  // simgeler(veri) → [{ simge: anahtar }] (veride simgeAnahtari ile verilmiş program simgeleri; her cihaza bir kez ayrı mesajla gider)
  // suz(ws, veri) → bu bağlantının görebileceği kısmı (ör. program ışığı: Normal telefon sadece kendi sayfasındaki düğmeler; DK3 karar 7).
  // Süzülen kaynakta bağlantının gördüğü kısım değişmediyse ona yeniden gönderilmez (başka yerde değişiklik olduğu bilgisi de sızmaz).
  KAYNAKLAR.set(k.id, { id: k.id, aralikMs: Math.max(1000, Number(k.aralikMs) || 5000), oku: k.oku, son: null, okundu: 0, okunuyor: false, istek: 0, hataYazildi: false,
    alabilir: typeof k.alabilir === "function" ? k.alabilir : null, simgeler: typeof k.simgeler === "function" ? k.simgeler : null,
    suz: typeof k.suz === "function" ? k.suz : null });
}
// Kaynak bir sonraki tıkta (en geç TIK_MS) yeniden okunsun (ör. bir pencere taşındı: liste bütün cihazlarda hemen değişsin)
export function widgetKaynaginiTazele(id) { const k = KAYNAKLAR.get(id); if (k) k.okundu = 0; }

// Veri sadece bilgisayara ve şifreli bağlantılara (OBS ekran sayfaları hariç)
function alicilar() { const l = []; for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran" && (w.yerel || w.sifreli)) l.push(w); return l; }
const alabilir = (ws) => ws.yetkili && ws.rol !== "ekran" && (ws.yerel || ws.sifreli);

// ---------- Program simgeleri: bir kez okunur, ayrı mesajla ve her cihaza bir kez gider ----------
const simgeler = new Map(); // anahtar → resim (data adresi) ya da ""
const yolAnahtari = new Map(); // simge dosyası yolu → anahtar (yol sunucuda kalır)
// yongastream'in kendi simgesi (programlar.js KENDI_SIMGE, masaustu/simge.png): exe değil, doğrudan resim
function pngOku(yol) { try { const b = fs.readFileSync(yol); return b.length < 200000 ? "data:image/png;base64," + b.toString("base64") : ""; } catch { return ""; } }
export function simgeAnahtari(yol) {
  if (!yol) return "";
  let a = yolAnahtari.get(yol);
  if (a !== undefined) return a;
  a = crypto.createHash("sha1").update(String(yol).toLowerCase()).digest("hex").slice(0, 12);
  if (yolAnahtari.size >= SIMGE_SAKLA) { const ilk = yolAnahtari.keys().next().value; simgeler.delete(yolAnahtari.get(ilk)); yolAnahtari.delete(ilk); }
  yolAnahtari.set(yol, a);
  if (!simgeler.has(a)) simgeler.set(a, (/\.png$/i.test(yol) ? pngOku(yol) : exeSimgesiOku(yol)) || "");
  return a;
}
function simgeleriGonder(ws, veri) {
  if (!Array.isArray(veri)) return;
  if (!ws.widgetSimge) ws.widgetSimge = new Set();
  for (const p of veri) {
    const r = p && p.simge && simgeler.get(p.simge);
    if (!r || ws.widgetSimge.has(p.simge)) continue;
    ws.widgetSimge.add(p.simge);
    gonder(ws, { tip: "widgetSimge", anahtar: p.simge, resim: r });
  }
}
// yayin: kaynak değişti, herkese gidiyor (süzülen kaynakta bağlantının kısmı aynıysa atlanır); değilse bağlantı kendisi istedi
function veriGonder(ws, k, yayin = false) {
  if (!k.son || (k.alabilir && !k.alabilir(ws))) return;
  let veri = k.son.veri;
  if (k.suz) {
    try { veri = k.suz(ws, veri); } catch { return; } // süzülemezse hiç gitmez (şüphede gönderme)
    const j = JSON.stringify(veri === undefined ? null : veri);
    if (!ws.widgetSon) ws.widgetSon = new Map();
    if (yayin && ws.widgetSon.get(k.id) === j) return;
    ws.widgetSon.set(k.id, j);
  }
  if (k.id === "programlar") simgeleriGonder(ws, veri);
  else if (k.simgeler) { try { simgeleriGonder(ws, k.simgeler(veri)); } catch { /* simgesiz gider */ } }
  gonder(ws, { tip: "widget", id: k.id, veri, zaman: k.son.zaman });
}

export function widgetlarKur({ P }) {
  // ---------- Hazır kaynaklar ----------
  // CPU: bütün çekirdeklerin iki okuma arasındaki dolu süresi (Node os; ek paket yok)
  let cpuOnce = null;
  function cpuOlc() {
    const c = os.cpus(), t = c.reduce((s, x) => { const z = x.times; s.top += z.user + z.nice + z.sys + z.idle + z.irq; s.bos += z.idle; return s; }, { top: 0, bos: 0 });
    const once = cpuOnce; cpuOnce = t;
    if (!once || t.top <= once.top) return null;
    return Math.max(0, Math.min(100, Math.round(100 * (1 - (t.bos - once.bos) / (t.top - once.top)))));
  }
  cpuOlc();
  widgetKaynagiEkle({ id: "cpu", aralikMs: 2000, oku: async () => {
    const y = cpuOlc(), c = os.cpus();
    return y === null ? null : { yuzde: y, cekirdek: c.length, ad: String((c[0] || {}).model || "").replace(/\s+/g, " ").trim().slice(0, 60) };
  } });
  const gb = (b) => Math.round(b / 1073741824 * 10) / 10;
  widgetKaynagiEkle({ id: "ram", aralikMs: 2000, oku: async () => {
    const top = os.totalmem(), bos = os.freemem();
    return { yuzde: Math.round(100 * (top - bos) / top), kullanilan: gb(top - bos), toplam: gb(top) };
  } });
  // Disk: Windows'un kurulu olduğu sürücü (genelde C:). Node'un kendi statfs'i; okunamazsa widget görünmez.
  const surucu = (process.platform === "win32" ? (process.env.SystemDrive || "C:") + "\\" : "/");
  widgetKaynagiEkle({ id: "disk", aralikMs: 30000, oku: async () => {
    if (typeof fs.statfsSync !== "function") return null;
    const s = fs.statfsSync(surucu), top = s.blocks * s.bsize, bos = s.bavail * s.bsize;
    if (!(top > 0)) return null;
    return { yuzde: Math.round(100 * (top - bos) / top), bos: gb(bos), toplam: gb(top), surucu: surucu.replace(/\\$/, "") };
  } });
  // Ağ: indirme/yükleme hızı (bayt/sn). Windows'un bağdaştırıcı sayaçları (sistem.js agSayaclariOku); iki okumanın farkı.
  // Bağdaştırıcı adı/adresi gitmez. İlk okumada (önceki yokken) ya da sayaç geriye gidince (bağdaştırıcı değişti) null.
  let agOnce = null;
  widgetKaynagiEkle({ id: "ag", aralikMs: 2000, oku: async () => {
    const s = agSayaclariOku(), z = Date.now();
    if (!s) { agOnce = null; return null; }
    const o = agOnce; agOnce = { ...s, z };
    if (!o || z - o.z < 500 || s.alinan < o.alinan || s.gonderilen < o.gonderilen) return null;
    const sn = (z - o.z) / 1000;
    return { indirme: Math.round((s.alinan - o.alinan) / sn), yukleme: Math.round((s.gonderilen - o.gonderilen) / sn) };
  } });
  // Açık programlar: sadece pencereli programların adı + simge anahtarı (programlar.js; pencere başlığı okunmaz)
  widgetKaynagiEkle({ id: "programlar", aralikMs: 3000, oku: async () => {
    if (!P.programlar || typeof P.programlar.acikProgramOzeti !== "function") return null;
    // kendi: yongastream'in kendisi (sadece görünüş; telefondan kapatılamaz, geçiş hedefi değildir)
    return P.programlar.acikProgramOzeti().slice(0, 40).map((p) => ({ ad: String(p.ad || "").slice(0, 60), simge: simgeAnahtari(p.simgeYol), ...(p.kendi ? { kendi: true } : {}) }));
  } });

  // ---------- Yoklama ----------
  // isteyen: bayat kaynağı isteyen bağlantı. Veri değişmediyse yayın yapılmaz, ama ona yine de gider (yeni açılan arayüzde hiç veri yoktur)
  async function kaynakOku(k, isteyen) {
    if (isteyen) (k.isteyenler || (k.isteyenler = new Set())).add(isteyen);
    if (k.okunuyor) return;
    k.okunuyor = true; k.okundu = Date.now();
    try {
      const veri = await k.oku();
      k.hataYazildi = false;
      const json = JSON.stringify(veri === undefined ? null : veri);
      if (json.length > 200000) throw dilHatasi("sunucu.widgetlar.veriCokBuyuk");
      if (k.son && k.son.json === json) {
        for (const w of k.isteyenler || []) if (w.readyState === 1 && alabilir(w)) veriGonder(w, k);
        return;
      }
      k.son = { json, veri: JSON.parse(json), zaman: Date.now() };
      for (const w of alicilar()) veriGonder(w, k, true);
    } catch (h) {
      if (!k.hataYazildi) { k.hataYazildi = true; kayit.uyari("[widgetlar] Widget verisi okunamadı: " + k.id, h && (h.code || h.name) || "bilinmeyen hata"); }
    } finally { k.okunuyor = false; k.isteyenler = null; }
  }
  function tik() {
    if (!alicilar().length) return;
    const s = Date.now();
    for (const k of KAYNAKLAR.values()) if (s - k.istek < ISTEK_SURESI_MS && s - k.okundu >= k.aralikMs) kaynakOku(k).catch(() => {});
  }

  // "widgetIste": { ids: [kaynak kimliği] } — sadece kayıtlı kimlikler; değer yok. Uzun süredir istenmeyen kaynak hemen okunur,
  // değilse bu cihaza son veri gider.
  function mesajIsle(ws, m) {
    if (m.tip !== "widgetIste") return;
    if (!alabilir(ws)) {
      if (!ws.widgetRedYazildi) { ws.widgetRedYazildi = true; kayit.uyari("Şifresiz bağlantıdan gelen widget isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`); }
      return;
    }
    const ids = Array.isArray(m.ids) ? m.ids.slice(0, 40) : [];
    const s = Date.now();
    for (const id of ids) {
      const k = typeof id === "string" ? KAYNAKLAR.get(id) : null;
      if (!k || (k.alabilir && !k.alabilir(ws))) continue; // bu bağlantıya kapalı kaynak: okunmaz, istek sayılmaz
      const bayat = s - k.istek >= ISTEK_SURESI_MS;
      k.istek = s;
      if (bayat || !k.son) kaynakOku(k, ws).catch(() => {});
      else veriGonder(ws, k);
    }
  }
  // Yeni bağlanan cihaz: elde olan son veriler (biri bakıyorsa güncel; değilse cihaz kendisi isteyince okunur)
  function cihazGirdi(ws) { if (alabilir(ws)) for (const k of KAYNAKLAR.values()) if (k.son && Date.now() - k.son.zaman < 60000) veriGonder(ws, k); }

  setInterval(korumali("widgetlar", tik), TIK_MS);
  return { TIPLER, mesaj: mesajIsle, cihazGirdi };
}
