// Sayaçlar parçası (ölüm, galibiyet, bağış hedefi…): kullanıcının kendi adlandırdığı sayılar.
// (Mola/başlıyor geri sayımları başka şeydir: ekranlar.js "sayaclar" mesajı.)
//
// Güvenlik ve yapı:
//   - Tanımlar ve değerler veri/sayaclar.json'da durur, herkesin yazabildiği ortak ayarda (ayarlar.json) değil.
//   - Tanım yazma (ad, başlangıç, adım, en az / en çok, yayındaki görünüş) sadece bilgisayarın kendisinden (ws.yerel).
//   - Değeri değiştirme (+adım / −adım / sıfırla) sadece bilgisayar ya da şifreli bağlantıdan; telefon sadece kimlik ve işlem gönderir,
//     değeri sunucu hesaplar ve sınırlar. Bağlantı başına saniyede en çok EN_COK_SANIYE işlem.
//   - Değer her değişince bütün cihazlara ve OBS'teki sayaç ekranlarına (mevcut/sayac.html) aynı anda gider; dosyaya kısa gecikmeyle
//     yazılır (art arda basışta disk yorulmasın), program kapanırken de yazılır. Program yeniden açılınca değer korunur.
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder, yayinla, ekranlaraGonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { ekranOkuyucuKaydet } from "./ekran-tanimlari.js";
import { gorunusDogrula as ortakGorunus } from "./ekran-gorunus.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
const DOSYA = path.join(VERI, "sayaclar.json");
const ESKI = path.join(VERI, "sayaclar.eski.json");
const EN_COK_SAYAC = 50, SINIR = 1e9, EN_COK_SANIYE = 20, YAZMA_GECIKME = 800;
const RENK = /^#[0-9a-f]{6}$/i;
// Sayacın kendi resmi (logo; O12 resim düzenleme penceresinden PNG): sadece gömülü resim, boyu sınırlı (her değer değişiminde OBS ekranlarına gider)
const RESIM = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const RESIM_EN_COK = 200000;
const RESIM_YER = ["sol", "sag", "ust"];
const AD_YER = ["sol", "sag", "ust", "alt"];

function tamSayi(v, varsayilan) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(-SINIR, Math.min(SINIR, n)) : varsayilan;
}
function sinirli(t, d) {
  if (t.enAz != null && d < t.enAz) d = t.enAz;
  if (t.enCok != null && d > t.enCok) d = t.enCok;
  return d;
}

// Görünüş (O10b): yayın ekranlarının ORTAK görünüşü (ekran-gorunus.js: zemin rengi/resmi, yazı rengi, dış çizgi, gölge, yazı tipi, boy,
// hizalama, ekrandaki yer) + sayaca özgü: ad görünsün mü, adın sayıya göre yeri, kendi resmi (logo) ve resmin yeri. Sayacın başlığı yok
// (yazı = sayacın adı). Eski biçim (renk, zemin 0/40/72/100, boyut küçük/orta/büyük; 4.12 öncesi) ilk okumada yeni biçime çevrilir.
function eskiBicimdenCevir(g) {
  const r = typeof g.renk === "string" && RENK.test(g.renk) ? g.renk.toLowerCase() : "#3f74a8";
  const z = [0, 40, 72, 100].includes(Number(g.zemin)) ? Number(g.zemin) : 72;
  const n = parseInt(r.slice(1), 16), parlak = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
  return {
    ...g, zemin: z === 0 ? "yok" : "renk", zeminRenk: r, zeminSaydam: z || 72, yaziRenk: z === 0 ? r : parlak ? "#0b0e0f" : "#ffffff",
    yaziBoyu: { kucuk: 34, orta: 50, buyuk: 72 }[g.boyut] || 50, konum: g.konum || "sag-ust",
  };
}
function gorunusDogrula(g) {
  g = g && typeof g === "object" ? g : {};
  if (g.yaziRenk === undefined && (g.renk !== undefined || g.boyut !== undefined || typeof g.zemin === "number")) g = eskiBicimdenCevir(g);
  return {
    ...ortakGorunus({ ...g, baslik: "", baslikGoster: false, baslikResim: "" }, { konum: "sag-ust" }),
    yaziGoster: g.yaziGoster !== false,
    adYer: AD_YER.includes(g.adYer) ? g.adYer : "sol",
    resim: typeof g.resim === "string" && g.resim.length <= RESIM_EN_COK && RESIM.test(g.resim) ? g.resim : "",
    resimYer: RESIM_YER.includes(g.resimYer) ? g.resimYer : "sol",
  };
}

function tanimDogrula(t, i) {
  if (!t || typeof t !== "object") throw new Error((i + 1) + ". sayaç bozuk");
  const id = String(t.id || "");
  if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) throw new Error((i + 1) + ". sayacın kimliği geçersiz");
  const ad = String(t.ad || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 40);
  if (!ad) throw new Error((i + 1) + ". sayacın adı yok");
  const adim = Math.max(1, Math.min(1e6, Math.round(Number(t.adim)) || 1));
  const enAz = t.enAz === null || t.enAz === "" || t.enAz === undefined ? null : tamSayi(t.enAz, null);
  const enCok = t.enCok === null || t.enCok === "" || t.enCok === undefined ? null : tamSayi(t.enCok, null);
  if (enAz != null && enCok != null && enAz > enCok) throw dilHatasi("sunucu.sayaclar.enAzEnCoktan", { ad: ad });
  const x = { id, ad, baslangic: 0, adim, enAz, enCok, gorunus: gorunusDogrula(t.gorunus) };
  x.baslangic = sinirli(x, tamSayi(t.baslangic, 0));
  return x;
}

// Bir işlemin yeni değeri (arti / eksi / sifirla; sınırlar içinde). Düğme (islem) ve Test botu aynı hesabı kullanır.
function sonrakiDeger(t, once, islem) {
  const yeni = islem === "sifirla" ? t.baslangic : islem === "eksi" ? once - t.adim : islem === "arti" ? once + t.adim : null;
  if (yeni === null) throw dilHatasi("sunucu.sayaclar.bilinmeyenSayacIslemi");
  return sinirli(t, Math.max(-SINIR, Math.min(SINIR, yeni)));
}
// Test botu (test-botu-bilgisayar.js): bellekte geçici bir sayaç; kullanıcının sayaçlarına, dosyaya ve yayına dokunmaz
export function sayacDene() {
  const t = tanimDogrula({ id: "test-botu", ad: "t", baslangic: 1, adim: 2, enAz: 0, enCok: 4 }, 0);
  const d = [];
  for (const is of ["arti", "arti", "eksi", "sifirla"]) d.push(sonrakiDeger(t, d.length ? d[d.length - 1] : t.baslangic, is));
  return d.join() === "3,4,2,1"; // ikinci artı üst sınırda durur
}

function oku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !Array.isArray(o.liste)) throw dilHatasi("sunucu.sayaclar.dosyaninIciBeklenenBicimde");
  const liste = [];
  o.liste.slice(0, EN_COK_SAYAC).forEach((t, i) => {
    try { const x = tanimDogrula(t, i); if (!liste.some((y) => y.id === x.id)) liste.push(x); }
    catch (h) { kayit.uyari("[sayaclar] Bozuk sayaç yok sayıldı", h.message); }
  });
  const degerler = {};
  const d = o.degerler && typeof o.degerler === "object" ? o.degerler : {};
  for (const t of liste) degerler[t.id] = sinirli(t, tamSayi(d[t.id], t.baslangic));
  return { surum: Number(o.surum) || 0, liste, degerler };
}

export function sayaclarKur() {
  let veri = { surum: 0, liste: [], degerler: {} };
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "sayaclar", oku,
    geriYazi: "Sayaçlar yedekten geri yüklendi", bosYazi: "sayaçlar boş başlıyor" });
  if (dosya.veri) veri = dosya.veri;
  ekranOkuyucuKaydet("sayac", () => veri.liste); // OBS'e hepsini gönder ve sahne şablonu okur (ekran-tanimlari.js)

  // Tanım değişince yedek alınır; sadece değer değişince alınmaz (yedek son tanımı tutsun)
  let yazZaman = null;
  function yaz(yedekle) {
    clearTimeout(yazZaman); yazZaman = null;
    dosya.yaz(veri, yedekle);
  }
  function sonraYaz() {
    if (yazZaman) return;
    yazZaman = setTimeout(korumali("sayaclar", () => {
      try { yaz(false); } catch (h) { kayit.hata("[sayaclar] Sayaç değeri kaydedilemedi", h.message); }
    }), YAZMA_GECIKME);
  }
  // Program kapanırken bekleyen değer yazılır
  process.on("exit", () => { if (yazZaman) try { yaz(false); } catch { /* kapanıyor */ } });

  // ---------- Mesajlar ----------
  // Bütün cihazlara: kimlik, ad, değer (düğmede değer ve ad görünür)
  function ozetMesaji() { return { tip: "sayacOzet", liste: veri.liste.map((t) => ({ id: t.id, ad: t.ad, deger: veri.degerler[t.id] })) }; }
  // Sadece bilgisayardaki sayfaya: tanımların tamamı (Düzenleyici → Sayaçlar)
  function tanimMesaji() { return { tip: "sayacTanim", liste: veri.liste, degerler: veri.degerler, surum: veri.surum }; }
  // OBS'teki sayaç ekranlarına: ad + değer (her değişimde; ilerleme çubukları da bunu dinler) ve görünüş (resimler; sadece tanım değişince)
  function ekranMesaji() {
    return { tip: "ekranKomut", tur: "sayaclar", veri: { liste: veri.liste.map((t) => ({ id: t.id, ad: t.ad, deger: veri.degerler[t.id] })) } };
  }
  function ekranGorunusMesaji() {
    return { tip: "ekranKomut", tur: "sayacGorunus", veri: { liste: veri.liste.map((t) => ({ id: t.id, gorunus: t.gorunus })) } };
  }
  function herkeseBildir(tanimDa) {
    yayinla(ozetMesaji());
    if (tanimDa) ekranlaraGonder(ekranGorunusMesaji());
    ekranlaraGonder(ekranMesaji());
    if (tanimDa) for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran" && tanimYazabilir(w)) gonder(w, tanimMesaji());
  }

  function cihazGirdi(ws) {
    gonder(ws, ozetMesaji());
    if (tanimYazabilir(ws)) gonder(ws, tanimMesaji());
  }
  function ekranGirdi(ws) { gonder(ws, ekranGorunusMesaji()); gonder(ws, ekranMesaji()); }

  // Tanım kaydetme: sadece bilgisayarın kendisi
  const TIPLER = ["sayacKaydet"];
  function mesaj(ws, m) {
    if (m.tip !== "sayacKaydet") return;
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen sayaç tanımı yazma isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      return gonder(ws, { tip: "sayacKayitSonuc", ok: false, hata: T(ws, "sunucu.sayaclar.c.yetki") });
    }
    if (typeof m.temel === "number" && m.temel !== veri.surum) {
      gonder(ws, tanimMesaji());
      return gonder(ws, { tip: "sayacKayitSonuc", ok: false, hata: T(ws, "sunucu.sayaclar.c.cakisma") });
    }
    let liste;
    try {
      const ham = Array.isArray(m.liste) ? m.liste : [];
      if (ham.length > EN_COK_SAYAC) throw dilHatasi("sunucu.sayaclar.enFazlaSayacOlabilir", { EN_COK_SAYAC: EN_COK_SAYAC });
      liste = ham.map(tanimDogrula);
      if (new Set(liste.map((x) => x.id)).size !== liste.length) throw dilHatasi("sunucu.sayaclar.ayniKimlikliIkiSayac");
      // Arka plan resimleriyle toplam boyut sınırlı (mesaj sınırı 12 MB, yayin.js)
      if (JSON.stringify(liste).length > 8 * 1024 * 1024) throw dilHatasi("sunucu.sayaclar.resimlerCokBuyukBazi");
    } catch (h) { return gonder(ws, { tip: "sayacKayitSonuc", ok: false, hata: hataYazisi(ws, h) }); }
    // Var olan sayacın değeri korunur (yeni sınırlara çekilir); yeni sayaç başlangıç değeriyle başlar
    const degerler = {};
    for (const t of liste) degerler[t.id] = sinirli(t, Object.prototype.hasOwnProperty.call(veri.degerler, t.id) ? veri.degerler[t.id] : t.baslangic);
    const onceki = veri;
    veri = { surum: veri.surum + 1, liste, degerler };
    try { yaz(true); } catch (h) {
      veri = onceki;
      kayit.hata("[sayaclar] Sayaçlar kaydedilemedi", h.message);
      return gonder(ws, { tip: "sayacKayitSonuc", ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
    }
    kayit.bilgi("Sayaçlar kaydedildi", liste.length + " sayaç");
    gonder(ws, { tip: "sayacKayitSonuc", ok: true, surum: veri.surum });
    herkeseBildir(true);
  }

  // Düğme: { id, islem: "arti" | "eksi" | "sifirla" } (komutlar.js → komut "sayac"). Cihaza gidecek ek bilgiyi döndürür.
  function islem(ws, v) {
    if (!(ws.yerel || ws.sifreli)) {
      kayit.uyari("Şifresiz bağlantıdan gelen sayaç komutu reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      throw dilHatasi("sunucu.sayaclar.sayaclarSadeceSifreliBaglantidan");
    }
    const simdi = Date.now(), s = ws.sayacSiklik || (ws.sayacSiklik = { bas: simdi, n: 0 });
    if (simdi - s.bas >= 1000) { s.bas = simdi; s.n = 0; }
    if (++s.n > EN_COK_SANIYE) throw dilHatasi("sunucu.sayaclar.cokHizliBasildiBiraz");
    const t = veri.liste.find((x) => x.id === String(v.id || ""));
    if (!t) throw dilHatasi("sunucu.sayaclar.buDugmeninSayaciBilgisayarda");
    const once = veri.degerler[t.id];
    const d = sonrakiDeger(t, once, v.islem);
    if (d !== once) {
      veri.degerler[t.id] = d;
      sonraYaz();
      herkeseBildir(false);
      if (v.islem === "sifirla") kayit.bilgi("Sayaç sıfırlandı", `${t.ad} (${ws.cihaz.ad})`);
    }
    return { deger: d, sinirda: d === once && v.islem !== "sifirla" };
  }

  kayit.bilgi("Sayaçlar yüklendi", veri.liste.length + " sayaç");
  return { TIPLER, mesaj, islem, cihazGirdi, ekranGirdi };
}
