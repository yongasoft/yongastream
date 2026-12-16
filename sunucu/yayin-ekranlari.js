// Yayın ekranları parçası (O10b): BİLGİ BANTLARI ve İLERLEME ÇUBUKLARI. İkisi de ortak yayın ekranı görünüşünü kullanır (ekran-gorunus.js).
//   Bilgi bandı (mevcut/bant.html?bant=<kimlik>): kullanıcının kendi öğeleri ("!discord", "!clip"…; her birine isteğe bağlı simge/GIF).
//     Panelden düğmeyle (göster / gizle / aç-kapa) ya da belirli aralıkla kendiliğinden belirir, süre dolunca kaybolur.
//     Öğeler sırayla (biri gider biri gelir), hepsi yan yana ya da kayan şerit halinde.
//   İlerleme çubuğu (mevcut/ilerleme.html?cubuk=<kimlik>): bir sayaçtan beslenir (ör. 37/100 abone). Değer sayaç ekran mesajından gelir;
//     hedef dolunca kısa kutlama. Telefona düğmesi yok: sayaç düğmeleri çubuğu da yürütür.
//
// Güvenlik ve yapı:
//   - Tanımlar veri/yayin-ekranlari.json'da durur, herkesin yazabildiği ortak ayarda (ayarlar.json) değil.
//   - Tanım yazma ("yayinEkranKaydet") bilgisayar ya da Sahip cihaz (tanimYazabilir, roller.js); her tanım aynı doğrulamadan geçer.
//   - Bandı gösterme/gizleme: komut "bilgiBandi" { id, islem }; bilgisayar ya da şifreli bağlantı, işlem adı sabit listeden
//     (islemler.js BANT_ISLEMLERI), bağlantı başına saniyede en çok EN_COK_SANIYE. Kilitli cihaz sadece kendi sayfasındaki bant düğmesi.
//   - Bant açık/kapalı durumu bütün cihazlara ve OBS ekranlarına aynı anda gider. Görünüş ve öğe resimleri sadece tanım değişince
//     OBS ekranlarına gider; telefonlara sadece ad ve açık/kapalı (resim gitmez). Tanımın tamamı sadece tanım yazabilen cihaza.
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder, yayinla, ekranlaraGonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { ekranOkuyucuKaydet, ekranKaynakAdi, ekranAdresi } from "./ekran-tanimlari.js";
import { gorunusDogrula, temizYazi } from "./ekran-gorunus.js";
import { bantIslemDogrula } from "./islemler.js";

import { dilHatasi, hataYazisi, T, diller } from "./dil.js";
const DOSYA = path.join(VERI, "yayin-ekranlari.json");
const ESKI = path.join(VERI, "yayin-ekranlari.eski.json");
const EN_COK_BANT = 10, EN_COK_OGE = 12, OGE_YAZI = 60, EN_COK_CUBUK = 20, EN_COK_SANIYE = 10;
// Öğe simgesi (gömülü; GIF hareketli kalır): karakter sınırı. Bütün tanımların toplamı da sınırlı (mesaj sınırı 12 MB, yayin.js).
const OGE_RESIM_EN_COK = 120000, TOPLAM_EN_COK = 8 * 1024 * 1024;
const RESIM = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const RENK = /^#[0-9a-f]{6}$/i;
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;
const AKIS = ["sirayla", "hepsi", "kayan"];
const CUBUK_YAZI = ["sayi", "yuzde", "ikisi", "yok"];

function sayi(v, en, eb, varsayilan) { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(en, Math.min(eb, n)) : varsayilan; }
function renk(v, varsayilan) { return typeof v === "string" && RENK.test(v) ? v.toLowerCase() : varsayilan; }
function kimlik(v, ne, i) { const id = String(v || ""); if (!KIMLIK.test(id)) throw new Error((i + 1) + ". " + ne + " kimliği geçersiz"); return id; }

function ogeDogrula(o, i) {
  if (!o || typeof o !== "object") return null;
  const yazi = temizYazi(o.yazi, OGE_YAZI);
  const resim = typeof o.resim === "string" && o.resim.length <= OGE_RESIM_EN_COK && RESIM.test(o.resim) ? o.resim : "";
  if (!yazi && !resim) return null;
  const id = KIMLIK.test(String(o.id || "")) ? String(o.id) : "o" + i;
  return { id, yazi, resim };
}
function bantDogrula(t, i) {
  if (!t || typeof t !== "object") throw new Error((i + 1) + ". bant bozuk");
  const id = kimlik(t.id, "bandın", i);
  const ad = temizYazi(t.ad, 40);
  if (!ad) throw new Error((i + 1) + ". bandın adı yok");
  const ogeler = [];
  for (const [j, o] of (Array.isArray(t.ogeler) ? t.ogeler : []).slice(0, EN_COK_OGE).entries()) {
    const x = ogeDogrula(o, j); if (x && !ogeler.some((y) => y.id === x.id)) ogeler.push(x);
  }
  return {
    id, ad, ogeler,
    akis: AKIS.includes(t.akis) ? t.akis : "sirayla",
    ogeSure: sayi(t.ogeSure, 2, 30, 5),          // sırayla: her öğe kaç saniye
    gorunSure: t.gorunSure === 0 || t.gorunSure === "0" ? 0 : sayi(t.gorunSure, 5, 600, 30), // açıldıktan kaç sn sonra kapanır (0: kapatılana kadar)
    aralik: t.aralik === 0 || t.aralik === "0" || t.aralik == null ? 0 : sayi(t.aralik, 1, 120, 10), // kendiliğinden her kaç dakikada (0: kapalı)
    gorunus: gorunusDogrula(t.gorunus, { baslik: "", konum: "alt" }),
  };
}
function cubukDogrula(t, i) {
  if (!t || typeof t !== "object") throw new Error((i + 1) + ". çubuk bozuk");
  const id = kimlik(t.id, "çubuğun", i);
  const ad = temizYazi(t.ad, 40);
  if (!ad) throw new Error((i + 1) + ". çubuğun adı yok");
  const sayac = String(t.sayac || "");
  if (!KIMLIK.test(sayac)) throw dilHatasi("sunucu.yayinEkranlari.birSayacSecilmeli", { ad: ad });
  const bas = sayi(t.bas, -1e9, 1e9, 0), hedef = sayi(t.hedef, -1e9, 1e9, 100);
  if (hedef <= bas) throw dilHatasi("sunucu.yayinEkranlari.hedefBaslangictanBuyukOlmali", { ad: ad });
  return {
    id, ad, sayac, bas, hedef,
    yazi: CUBUK_YAZI.includes(t.yazi) ? t.yazi : "sayi",
    cubukRenk: renk(t.cubukRenk, "#53fc18"),
    yolRenk: renk(t.yolRenk, "#ffffff"),
    kalinlik: sayi(t.kalinlik, 8, 80, 28),
    genislik: sayi(t.genislik, 200, 1800, 640),
    kutlama: t.kutlama !== false,
    kutlamaYazi: temizYazi(t.kutlamaYazi != null ? t.kutlamaYazi : "Hedef tamam!", 40), // dil-tr
    gorunus: gorunusDogrula(t.gorunus, { baslik: ad, konum: "ust" }),
  };
}
function hepsiniDogrula(o) {
  const ham = (x, n, anahtar) => { const l = Array.isArray(x) ? x : []; if (l.length > n) throw dilHatasi(anahtar, { n }); return l; };
  const bantlar = ham(o.bantlar, EN_COK_BANT, "sunucu.yayinEkranlari.enFazlaBant").map(bantDogrula);
  const cubuklar = ham(o.cubuklar, EN_COK_CUBUK, "sunucu.yayinEkranlari.enFazlaCubuk").map(cubukDogrula);
  if (new Set(bantlar.map((x) => x.id)).size !== bantlar.length) throw dilHatasi("sunucu.yayinEkranlari.ayniKimlikliIkiBant");
  if (new Set(cubuklar.map((x) => x.id)).size !== cubuklar.length) throw dilHatasi("sunucu.yayinEkranlari.ayniKimlikliIkiCubuk");
  if (JSON.stringify({ bantlar, cubuklar }).length > TOPLAM_EN_COK) throw dilHatasi("sunucu.yayinEkranlari.resimlerCokBuyukBazi");
  return { bantlar, cubuklar };
}

function oku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object") throw dilHatasi("sunucu.yayinEkranlari.dosyaninIciBeklenenBicimde");
  // Bozuk tek tanım bütün dosyayı düşürmesin: tek tek doğrulanır
  const bantlar = [], cubuklar = [];
  (Array.isArray(o.bantlar) ? o.bantlar : []).slice(0, EN_COK_BANT).forEach((t, i) => {
    try { const x = bantDogrula(t, i); if (!bantlar.some((y) => y.id === x.id)) bantlar.push(x); }
    catch (h) { kayit.uyari("[yayin-ekranlari] Bozuk bant yok sayıldı", h.message); }
  });
  (Array.isArray(o.cubuklar) ? o.cubuklar : []).slice(0, EN_COK_CUBUK).forEach((t, i) => {
    try { const x = cubukDogrula(t, i); if (!cubuklar.some((y) => y.id === x.id)) cubuklar.push(x); }
    catch (h) { kayit.uyari("[yayin-ekranlari] Bozuk çubuk yok sayıldı", h.message); }
  });
  return { surum: Number(o.surum) || 0, bantlar, cubuklar };
}

export function yayinEkranlariKur({ obs } = {}) {
  let veri = { surum: 0, bantlar: [], cubuklar: [] };
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "yayin-ekranlari", oku,
    geriYazi: "Bant ve çubuklar yedekten geri yüklendi", bosYazi: "bant ve çubuklar boş başlıyor" });
  if (dosya.veri) veri = dosya.veri;
  ekranOkuyucuKaydet("bilgiBandi", () => veri.bantlar); // OBS'e hepsini gönder okur (ekran-tanimlari.js)
  ekranOkuyucuKaydet("ilerleme", () => veri.cubuklar);
  function yaz() { dosya.yaz(veri); }

  // ---------- Bantların anlık durumu (kayda yazılmaz; program açılınca hepsi kapalı) ----------
  const acik = new Map();      // bantId → { bitis: zaman damgası ya da 0 (kapatılana kadar), z: kapatma zamanlayıcısı }
  const otomatik = new Map();  // bantId → aralık zamanlayıcısı
  function bantKapat(id) { const a = acik.get(id); if (!a) return false; clearTimeout(a.z); acik.delete(id); return true; }
  function bantAc(t) {
    bantKapat(t.id);
    const bitis = t.gorunSure ? Date.now() + t.gorunSure * 1000 : 0;
    const z = t.gorunSure ? setTimeout(korumali("yayin-ekranlari", () => { if (bantKapat(t.id)) durumBildir(); }), t.gorunSure * 1000) : null;
    acik.set(t.id, { bitis, z });
  }
  function otomatikKur() {
    for (const z of otomatik.values()) clearInterval(z);
    otomatik.clear();
    for (const [id] of acik) if (!veri.bantlar.some((t) => t.id === id)) bantKapat(id);
    for (const t of veri.bantlar) {
      if (!t.aralik) continue;
      otomatik.set(t.id, setInterval(korumali("yayin-ekranlari", () => {
        const x = veri.bantlar.find((y) => y.id === t.id);
        if (!x || acik.has(x.id)) return;
        bantAc(x); durumBildir(); obsteOneAl(x);
      }), t.aralik * 60000));
    }
  }

  // Açılan bant OBS'te yayındaki sahnede görünür ve en üstte olur; sahnede yoksa eklenir (Z6 Not 29). Beklenmez: düğme hemen cevap verir.
  // Kaynağın adı eklendiği dildedir: sahnede herhangi bir dildeki adı varsa o, yoksa basanın dilindeki adla eklenir.
  function obsteOneAl(t, ws) {
    if (!obs || !obs.bagli) return;
    const icerik = obs.durum.sahneIcerik[obs.sahneKimlik.get(obs.durum.program)] || [];
    const ad = diller().map((d) => ekranKaynakAdi("bilgiBandi", t.ad, d.kod)).find((a) => icerik.some((x) => x.ad === a)) || ekranKaynakAdi("bilgiBandi", t.ad, ws);
    obs.katmanOneAl(ad, null, null, (sahneUuid) =>
      obs.ekranKaynagiEkle({ ad: ad.slice("yongastream · ".length), url: ekranAdresi("bilgiBandi", t.id), sahneUuid }).then(() => true))
      .catch((h) => kayit.uyari("Bilgi bandı OBS'te öne alınamadı", h.message));
  }

  // ---------- Mesajlar ----------
  // Bütün cihazlara: bantların adı ve açık mı (düğme durumu). Resim yok.
  function ozetMesaji() { return { tip: "bantOzet", liste: veri.bantlar.map((t) => ({ id: t.id, ad: t.ad, acik: acik.has(t.id) })) }; }
  // Sadece tanım yazabilen cihaza: tanımların tamamı (Düzenleyici → Bant ve çubuklar)
  function tanimMesaji() { return { tip: "yayinEkranTanim", bantlar: veri.bantlar, cubuklar: veri.cubuklar, surum: veri.surum }; }
  // OBS ekranlarına: tanımlar (değişince) ve bant durumu (her açılıp kapanışta)
  function ekranTanimMesaji() { return { tip: "ekranKomut", tur: "yayinEkranTanim", veri: { bantlar: veri.bantlar, cubuklar: veri.cubuklar } }; }
  function ekranDurumMesaji() {
    const simdi = Date.now();
    return { tip: "ekranKomut", tur: "bantDurum", veri: { liste: veri.bantlar.map((t) => { const a = acik.get(t.id); return { id: t.id, acik: !!a, kalan: a && a.bitis ? Math.max(0, a.bitis - simdi) : 0 }; }) } };
  }
  function durumBildir() { yayinla(ozetMesaji()); ekranlaraGonder(ekranDurumMesaji()); }
  function tanimBildir() {
    ekranlaraGonder(ekranTanimMesaji());
    durumBildir();
    for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran" && tanimYazabilir(w)) gonder(w, tanimMesaji());
  }
  function cihazGirdi(ws) { gonder(ws, ozetMesaji()); if (tanimYazabilir(ws)) gonder(ws, tanimMesaji()); }
  function ekranGirdi(ws) { gonder(ws, ekranTanimMesaji()); gonder(ws, ekranDurumMesaji()); }

  // ---------- Tanım kaydetme: bilgisayar ya da Sahip cihaz ----------
  const TIPLER = ["yayinEkranKaydet"];
  function mesaj(ws, m) {
    if (m.tip !== "yayinEkranKaydet") return;
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    const cevap = (x) => gonder(ws, { tip: "yayinEkranKayitSonuc", istek, ...x });
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen bant/çubuk tanımı yazma isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      return cevap({ ok: false, hata: T(ws, "sunucu.yayinEkranlari.c.yetki") });
    }
    if (typeof m.temel === "number" && m.temel !== veri.surum) {
      gonder(ws, tanimMesaji());
      return cevap({ ok: false, hata: T(ws, "sunucu.yayinEkranlari.c.cakisma") });
    }
    let yeni;
    try { yeni = hepsiniDogrula(m); } catch (h) { return cevap({ ok: false, hata: hataYazisi(ws, h) }); }
    const onceki = veri;
    veri = { surum: veri.surum + 1, ...yeni };
    try { yaz(); } catch (h) {
      veri = onceki;
      kayit.hata("[yayin-ekranlari] Bant ve çubuklar kaydedilemedi", h.message);
      return cevap({ ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
    }
    kayit.bilgi("Bilgi bantları ve ilerleme çubukları kaydedildi", `${veri.bantlar.length} bant, ${veri.cubuklar.length} çubuk (${ws.cihaz.ad})`);
    // Açık bandın süresi yeni tanıma göre baştan sayılmaz; silinen bant kapanır, kendiliğinden açılma yeniden kurulur
    otomatikKur();
    cevap({ ok: true, surum: veri.surum });
    tanimBildir();
  }

  // ---------- Düğme: { id, islem: "goster" | "gizle" | "degistir" } (komutlar.js → komut "bilgiBandi") ----------
  // secenek.obsaDokunma: bant OBS'e az önce eklendi (ekranlar.js ekranKaynakEkle), sadece açılır
  function islem(ws, v, secenek = {}) {
    if (!(ws.yerel || ws.sifreli)) {
      kayit.uyari("Şifresiz bağlantıdan gelen bilgi bandı komutu reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      throw dilHatasi("sunucu.yayinEkranlari.bilgiBandiSadeceSifreli");
    }
    const simdi = Date.now(), s = ws.bantSiklik || (ws.bantSiklik = { bas: simdi, n: 0 });
    if (simdi - s.bas >= 1000) { s.bas = simdi; s.n = 0; }
    if (++s.n > EN_COK_SANIYE) throw dilHatasi("sunucu.yayinEkranlari.cokHizliBasildiBiraz");
    const ad = bantIslemDogrula(v.islem);
    const t = veri.bantlar.find((x) => x.id === String(v.id || ""));
    if (!t) throw dilHatasi("sunucu.yayinEkranlari.buDugmeninBandiBilgisayarda");
    const ac = ad === "goster" || (ad === "degistir" && !acik.has(t.id));
    if (ac) bantAc(t); else bantKapat(t.id);
    durumBildir();
    if (ac && !secenek.obsaDokunma) obsteOneAl(t, ws);
    return { acik: ac };
  }

  otomatikKur();
  kayit.bilgi("Bilgi bantları ve ilerleme çubukları yüklendi", `${veri.bantlar.length} bant, ${veri.cubuklar.length} çubuk`);
  return { TIPLER, mesaj, islem, cihazGirdi, ekranGirdi };
}
