// Uyarılar (iş kartı PB, 4b): takip, abonelik, hediye abonelik, bağış ve baskın gelince YAYINDA kısa uyarı (görsel + ad + söz
// + varsa mesaj ve tutar + ses). OBS sayfası mevcut/uyari.html (tek ekran; "OBS'e ekle" ve "OBS'e hepsini gönder" ekran-tanimlari.js
// üzerinden). Ayar yeri bilgisayarda Ayarlar → Platformlar → Uyarılar (arayuz/js/uyarilar.js); telefonlar durumu görür.
// Platformu adıyla bilmez: olaylar bağlantı çekirdeğinin olay katmanından (baglantilar.js olayDinle; biçim, boy ve görünmez
// karakter orada süzülmüş) gelir. Hangi türün uyarı vereceği olay bildirimi anahtarlarıyla AYNI (olay-bildirim.js acik): tek anahtar.
//
// Karar 9.12: hazır varsayılan tasarımla gelir (dosya yoksa da çalışır). Kullanıcı türe göre kendi görselini, sesini, yazı kalıbını
// ve süresini koyar; ortak görünüş (renk, yazı, yer) yayın ekranlarının ortak ayarı (ekran-gorunus.js). Varsayılana dönüş ayar yerinde.
//
// SIRA: uyarılar üst üste binmez; biri süresince görünür, ARA ms sonra sıradaki. Sıra sadece bellekte; program açılınca boş.
// SEL (karar 15.12): her türün kendi yeri vardır: sırada en çok SIRA_EN_COK, dakikada en çok TUR_DAKIKA uyarı; fazlası atılır (kayda
// sayısı yazılır), bir türün seli öbürünü attıramaz. Abonelik, hediye ve bağış; takip ve baskından önce gösterilir. Aynı kişinin sırada
// bekleyen aynı türden uyarısı varsa yenisi onunla birleşir (bağış ve hediye toplanır, mesajlar yan yana; farklı para birimi ayrı kalır).
// Az önce gösterilen takip ya da baskın TEKRAR süresince yeniden çıkmaz (takibi bırakıp yeniden takip eden).
// SÜZGEÇ (karar 15.12): izleyicinin mesajı ve adı mesaj-suzgeci.js'ten geçer: internet adresi yayına çıkmaz, kullanıcının yazdığı
// kelimeler (tanim.yasakli) yıldızlanır. Programla hazır liste gelmez. Liste ekran sayfasına gönderilmez.
// GÜVENLİK: ad ve mesaj güvenilmeyen metin: sınırları çekirdekten, burada yine kesilir; ekran sayfası textContent ile basar.
// Tanım veri/uyarilar.json'da (yedeğe girer); yazma bilgisayar ya da Sahip (tanimYazabilir), "Cihazı dene" bağlantısı yazamaz.
// Görsel/ses sadece gömülü (data:) ve boy sınırlı; dış adres kabul edilmez. "Dene" (örnek uyarı) tanım yazabilen ve şifreli/yerel
// bağlantı, saniyede en çok DENE_SANIYE; platform seçilebilir (sadece örneğin sözü ve tutarı değişir, bağlı olması gerekmez). Uyarının kendisi (ad) sadece Sohbet'i alabilen cihazlara durum olarak gider.
import fs from "node:fs";
import path from "node:path";
import { VERI } from "./ayarlar.js";
import { wss, gonder, ekranlaraGonder } from "./yayin.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { korumali } from "./parca.js";
import { ekranOkuyucuKaydet } from "./ekran-tanimlari.js";
import { gorunusDogrula, temizYazi } from "./ekran-gorunus.js";
import { T } from "./dil.js";
import { yasakliDogrula, mesajSuz, adSuz } from "./mesaj-suzgeci.js";
import "../arayuz/js/uyari-soz.js";

export const UYARI_TURLERI = Object.freeze(["takip", "abone", "hediyeAbone", "bagis", "baskin"]);
export const SESLER = Object.freeze(["ikiTon", "tekBip", "ucTon", "gong", "yok", "ozel"]);
export const SIRA_EN_COK = 10, TUR_DAKIKA = 15, TEKRAR = 10 * 60000, ARA = 600, DENE_SANIYE = 2;
export const GORSEL_EN_COK = 600000, SES_EN_COK = 1400000, TOPLAM_EN_COK = 8 * 1024 * 1024, KALIP = 80;
const RESIM = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const SES = /^data:audio\/[a-z0-9.+-]{1,24};base64,[A-Za-z0-9+/]+={0,2}$/; // ses kod çalıştıramaz; tür tarayıcının verdiği
const GERI_PLAN = ["takip", "baskin"]; // bedelsiz olaylar: abonelik ve bağıştan sonra gösterilir, tekrarı sayılmaz
const TIPLER = ["uyariIste", "uyariKaydet", "uyariDene"];
// Hazır sesler ve süreler (kullanıcı değiştirmediyse)
const VARSAYILAN_SES = { takip: "ikiTon", abone: "ucTon", hediyeAbone: "ucTon", bagis: "ucTon", baskin: "gong" };
const VARSAYILAN_SURE = { takip: 5, abone: 6, hediyeAbone: 6, bagis: 7, baskin: 8 };
// Zemin yok + siyah dış çizgi: yayın görüntüsünün üstünde her zaman okunur (karar 13.12)
export const ORTAK_VARSAYILAN = { zemin: "yok", kontur: 2, konum: "ust", hizala: "orta", yaziBoyu: 44, baslik: "" };

// Kullanıcının yazısı: denetim karakteri temizYazi'da; yön çeviren karakterler de (dosya adı ters görünüp aldatmasın)
const YON = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const yazi = (v, enCok) => temizYazi(String(v == null ? "" : v).replace(YON, ""), enCok);
function sayi(v, en, eb, varsayilan) { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(en, Math.min(eb, n)) : varsayilan; }
function sesDogrula(s, tur) {
  s = s && typeof s === "object" ? s : {};
  const t = SESLER.includes(s.tur) ? s.tur : VARSAYILAN_SES[tur];
  if (t !== "ozel") return { tur: t };
  const veri = typeof s.veri === "string" && s.veri.length <= SES_EN_COK && SES.test(s.veri) ? s.veri : "";
  return veri ? { tur: "ozel", ad: yazi(s.ad, 60), veri } : { tur: VARSAYILAN_SES[tur] };
}
function turDogrula(x, tur) {
  x = x && typeof x === "object" ? x : {};
  return {
    kalip: yazi(x.kalip, KALIP), // boş: dilin hazır sözü
    gorsel: typeof x.gorsel === "string" && x.gorsel.length <= GORSEL_EN_COK && RESIM.test(x.gorsel) ? x.gorsel : "", // boş: hazır çizim
    ses: sesDogrula(x.ses, tur),
    sure: sayi(x.sure, 3, 30, VARSAYILAN_SURE[tur]),
  };
}
// Bütün tanım: eksik/bozuk alan varsayılana döner (bozuk tek alan bütün tanımı düşürmez)
export function uyariDogrula(t) {
  t = t && typeof t === "object" ? t : {};
  const turler = {};
  for (const tur of UYARI_TURLERI) turler[tur] = turDogrula(t.turler && t.turler[tur], tur);
  return { gorunus: gorunusDogrula(t.gorunus, ORTAK_VARSAYILAN), turler, yasakli: yasakliDogrula(t.yasakli) };
}

// Ekrana giden söz (arayuz/js/uyari-soz.js: ayar penceresinin önizlemesiyle aynı işlev): [{ y, v }], {ad} {adet} {tutar} vurgulu
export function sozYap(o, kalip, dil) { return globalThis.UyariSoz(o, kalip, (a, d) => T(dil, a, d), dil); }

export function uyarilarKur({ P }) {
  const dosya = veriDosyasi({ dosya: path.join(VERI, "uyarilar.json"), eski: path.join(VERI, "uyarilar.eski.json"), etiket: "uyarilar",
    oku: (d) => { const j = JSON.parse(fs.readFileSync(d, "utf8")); if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("format"); return j; },
    geriYazi: "Uyarı ayarı yedekten geri yüklendi", bosYazi: "uyarılar hazır tasarımla başlıyor" });
  let tanim = uyariDogrula(dosya.veri);
  let surum = Number(dosya.veri && dosya.veri.surum) || 0;
  ekranOkuyucuKaydet("uyari", () => [{ id: "uyarilar", ad: "" }]); // OBS'e hepsini gönder okur (tek ekran)

  // ---------- Sıra (sadece bellek) ----------
  const sira = []; // { no, o (olay), kisi, ornek }: söz gösterilirken kurulur (o anki dil, kalıp ve kelime listesiyle)
  const son = new Map(); // "tür|kişi" → sıraya giren son takip/baskın
  const dakika = {}; // tür → { bas, n }
  let simdi = null, zaman = null, no = 0, atlanan = 0;
  // Programın dili: bilgisayarda açık pencere (yoksa Türkçe); hazır sözler bu dilde kurulur
  function dil() { for (const w of wss.clients) if (w.yerel === true && w.dil) return w.dil; return undefined; }
  const acik = (tur) => (P.olayBildirim ? P.olayBildirim.acik(tur) : true);
  const durumAlabilir = (w) => w.yetkili && w.rol !== "ekran" && (P.sohbet ? P.sohbet.alabilir(w) : w.yerel === true);

  function durumMesaji() {
    return { tip: "uyariDurum", simdi: simdi ? { tur: simdi.tur, yazi: simdi.soz.map((p) => p.y).join("") } : null, sira: sira.length };
  }
  function durumBildir() { const m = durumMesaji(); for (const w of wss.clients) if (durumAlabilir(w)) gonder(w, m); }
  function siradaki() {
    zaman = null; simdi = null;
    const x = sira.length ? sira.splice(Math.max(0, sira.findIndex((y) => !GERI_PLAN.includes(y.o.tur))), 1)[0] : null;
    if (x) {
      const { o } = x, d = tanim.turler[o.tur], kelimeler = tanim.yasakli;
      const u = { no: x.no, tur: o.tur, soz: sozYap(o.anonim ? o : { ...o, kullanici: adSuz(o.kullanici, kelimeler) }, d.kalip, dil()),
        metin: mesajSuz(o.metin, kelimeler).slice(0, 500), sure: d.sure, ornek: x.ornek };
      simdi = u;
      ekranlaraGonder({ tip: "ekranKomut", tur: "uyariGoster", veri: u });
      zaman = setTimeout(korumali("uyarilar", siradaki), u.sure * 1000 + ARA);
    }
    durumBildir();
  }
  function atla() {
    if (++atlanan === 1 || atlanan % 50 === 0) kayit.uyari("[uyarilar] Çok sık uyarı, fazlası atlandı", `${atlanan} atlandı`);
    return false;
  }
  // Sırada bekleyenle birleştir (olay donmuş gelir; yeni nesne kurulur)
  function birlestir(x, o) {
    const e = x.o, y = { ...e, ...o };
    if (o.tur === "bagis") y.tutar = Math.round((e.tutar + o.tutar) * 100) / 100;
    if (o.tur === "hediyeAbone") y.adet = (e.adet || 1) + (o.adet || 1);
    if (o.tur === "abone" || o.tur === "baskin") y.adet = Math.max(e.adet || 0, o.adet || 0) || undefined;
    if (e.metin && o.metin && e.metin !== o.metin) y.metin = (e.metin + " · " + o.metin).slice(0, 500);
    x.o = y;
  }
  function ekle(o, ornek) {
    const s = Date.now();
    const kisi = ornek ? "" : o.anonim ? "gizli" : `${o.kaynak}|${o.platform}|${String(o.kullanici).toLocaleLowerCase("tr")}`;
    if (!ornek) {
      const e = sira.find((x) => !x.ornek && x.o.tur === o.tur && x.kisi === kisi && x.o.platform === o.platform && x.o.birim === o.birim);
      if (e) { birlestir(e, o); return true; }
      if (GERI_PLAN.includes(o.tur) && s - (son.get(o.tur + "|" + kisi) || 0) < TEKRAR) return false;
    }
    if (sira.filter((x) => x.ornek === ornek && (ornek || x.o.tur === o.tur)).length >= SIRA_EN_COK) return atla();
    if (!ornek) {
      const d = dakika[o.tur] && s - dakika[o.tur].bas < 60000 ? dakika[o.tur] : (dakika[o.tur] = { bas: s, n: 0 });
      if (d.n >= TUR_DAKIKA) return atla();
      d.n++;
      if (GERI_PLAN.includes(o.tur)) {
        son.set(o.tur + "|" + kisi, s);
        if (son.size > 500) for (const [a, z] of son) if (s - z > TEKRAR) son.delete(a);
      }
    }
    if (!sira.length && !simdi) atlanan = 0;
    sira.push({ no: ++no, o, kisi, ornek });
    if (!zaman) siradaki(); else durumBildir();
    return true;
  }
  function olayAl(o) {
    if (!o || !UYARI_TURLERI.includes(o.tur) || !acik(o.tur)) return;
    ekle(o, false);
  }
  if (P.baglantilar && typeof P.baglantilar.olayDinle === "function") P.baglantilar.olayDinle(olayAl);

  // ---------- Mesajlar ----------
  const VARSAYILAN = uyariDogrula({}); // "Varsayılana dön" (ayar penceresinde açılır, Kaydet ile yazılır)
  const tanimMesaji = () => ({ tip: "uyariTanim", tanim, surum, varsayilan: VARSAYILAN });
  const ekranTanimMesaji = () => ({ tip: "ekranKomut", tur: "uyariTanim", veri: { tanim: { gorunus: tanim.gorunus, turler: tanim.turler } } });
  function cevap(ws, m, x) { gonder(ws, { tip: "uyariSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ...x }); }
  const yazabilir = (ws) => !ws.deneme && tanimYazabilir(ws);

  const ornekOlay = (tur, dl, platform) => globalThis.UyariOrnek(tur, (a, d) => T(dl, a, d), platform);
  function mesaj(ws, m) {
    if (!ws.yetkili || ws.rol === "ekran") return;
    if (m.tip === "uyariIste") { if (yazabilir(ws)) gonder(ws, tanimMesaji()); return gonder(ws, durumAlabilir(ws) ? durumMesaji() : { tip: "uyariDurum", simdi: null, sira: 0 }); }
    if (m.tip === "uyariDene") {
      if (!yazabilir(ws) || !(ws.yerel || ws.sifreli)) return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.yetkiYok") });
      if (!UYARI_TURLERI.includes(m.tur) || (m.platform !== undefined && !/^[a-z0-9_-]{1,24}$/.test(String(m.platform)))) return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.bozukIstek") });
      const s = Date.now(), d = ws.uyariSiklik || (ws.uyariSiklik = { bas: s, n: 0 });
      if (s - d.bas >= 1000) { d.bas = s; d.n = 0; }
      if (++d.n > DENE_SANIYE) return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.cokHizli") });
      if (!ekle(ornekOlay(m.tur, dil(), m.platform), true)) return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.siraDolu") });
      return cevap(ws, m, { ok: true });
    }
    if (m.tip === "uyariKaydet") {
      if (!yazabilir(ws)) {
        kayit.uyari("Tanım yetkisi olmayan cihazdan gelen uyarı ayarı reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
        return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.yetkiYok") });
      }
      if (typeof m.temel === "number" && m.temel !== surum) { gonder(ws, tanimMesaji()); return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.cakisma") }); }
      const g = m.tanim;
      if (!g || typeof g !== "object" || Array.isArray(g)) return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.bozukIstek") });
      const yeni = uyariDogrula(g);
      if (JSON.stringify(yeni).length > TOPLAM_EN_COK) return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.cokBuyuk") });
      try { dosya.yaz({ surum: surum + 1, ...yeni }); } catch (h) {
        kayit.hata("[uyarilar] Ayar kaydedilemedi", h.message);
        return cevap(ws, m, { ok: false, hata: T(ws, "sunucu.uyari.kaydedilemedi") });
      }
      tanim = yeni; surum++;
      kayit.bilgi("Uyarı ayarı kaydedildi", ws.cihaz.ad);
      cevap(ws, m, { ok: true, surum });
      ekranlaraGonder(ekranTanimMesaji());
      for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran" && yazabilir(w)) gonder(w, tanimMesaji());
    }
  }
  function cihazGirdi(ws) { if (yazabilir(ws)) gonder(ws, tanimMesaji()); if (durumAlabilir(ws)) gonder(ws, durumMesaji()); }
  function ekranGirdi(ws) { gonder(ws, ekranTanimMesaji()); }
  return { TIPLER, mesaj, cihazGirdi, ekranGirdi, durum: () => ({ simdi, sira: sira.length, atlanan }) };
}
