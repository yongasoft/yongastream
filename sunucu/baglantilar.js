// Bağlantı merkezi (iş kartı X, 2. adım): yayın platformlarını ve hizmetleri tek yerden bağlamanın altyapısı.
// Bugünkü parçalar: Twitch ve YouTube (sohbet, olaylar, izleyici sayısı).
//
// BAĞLANTI PARÇASI: sunucu/baglantilar/<ad>.js dosyası "parca" adında bir nesne dışa aktarır. Klasördeki her dosya açılışta
// kendiliğinden yüklenir: yeni platform/hizmet = yeni dosya, bu çekirdek değişmez. Bozuk parça kayda yazılır, diğerleri çalışır.
//   export const parca = {
//     id: "ornek",              // ^[a-z][a-z0-9]{1,23}$, klasörde tek
//     ad: "Örnek",              // marka adı (çevrilmez) ya da adAnahtar: "a.baglantilar.…" (dil motorundan)
//     simge: "site",            // Türkmorfizm simgesi
//     etiket: { yazi: "Kick", renk: "halic" }, // isteğe bağlı: Sohbet satırında platformu ayıran kısa yazı (≤ 12) + paletin güçlü renginin adı
//                               // (Parca.platformEtiketi); yoksa ad ile nötr etiket. Çekirdek ve arayüz platformu adıyla tanımaz.
//     platformlar: ["kick"],    // olayların gelebileceği platformlar (bilgi; ekranda rozet)
//     olaylar: ["sohbet"],      // verdiği olay türleri (OLAY_TURLERI'nden; ekran buna bakar, ör. "sohbet" veren bağlıyken Sohbet bölümü)
//     izleyici: true,           // o anki izleyici sayısını verir (ctx.izleyici; aşağıda "İZLEYİCİ SAYISI")
//     sirlar: ["jeton"],        // kullanıcının gireceği gizli alanlar (sadece adları; değerler şifreli saklanır)
//     sirGerekli: true,         // sır girilmeden açılamaz
//     dis: true,                // internete bağlanır: kopya ortamda (YONGA_KURU=1) hiç başlatılmaz
//     sadeceKuru: false,        // sadece kopya ortamda görünür (deneme kaynağı)
//     deneysel: false, denenmedi: false, // ekranda işaret
//     hazir: true,              // false: parça henüz kullanılamaz (ör. uygulama kimliği yok); ekranda "henüz hazır değil", giriş açılmaz
//     yakinda: true,            // isteğe bağlı: hazır değilken "henüz hazır değil" yerine "Yakında" (sonraki sürümde açılacak platform). Kapalı gibi
//                               // durur: hata/uyarı yok, eski girişi okunmaz ve silinmez, platforma hiç istek gitmez; hazır olunca kaldığı yerden
//     giris: { … },             // isteğe bağlı: hesapla resmî giriş (kısa kodla, aşağıda "KODLA GİRİŞ")
//     resimKaynaklari: ["https://…"], // isteğe bağlı: platform resimlerinin (rozet, hesap resmi) geldiği tam kökenler (resim-yolu.js)
//     onizleme: { koken, oynatici(), izle() }, // isteğe bağlı: yayın önizlemesi (resmî gömülü oynatıcı; baglanti-onizleme.js)
//     baslat(ctx) { …; return { durdur() {} }; }
//   };
//   ctx: { olay(ham) (olay katmanına verir; doğrulama burada), durum("baglaniyor" | "bagli" | "hata", hataAnahtari, { tekrar }),
//          sir(alan) (çözülmüş değer; sadece parçanın içinde kullanılır, kayda/telefona gitmez), durduruldu(),
//          giriş parçasında ayrıca: jeton({ yenile }) → Promise<erişim jetonu | ""> (süresi dolmuşsa ya da yenile: true ise çekirdek
//          yeniler; yenileme reddedilirse "" döner ve parça durdurulur), hesap() → { ad, kimlik } | null, girisGecersiz() (platform
//          izni geri aldı: giriş düşer, "yeniden bağlan"), izinEksik() (eski girişte yeni olayların izni yok: parça çalışır,
//          ekranda "yeniden bağlan" önerisi; yeni girişte kalkar) }
//   izleyici parçasında ayrıca: izleyici(sayı | null | "bilinmiyor") (yayın açık ve o an izleyen / yayın kapalı / alınamadı)
//   önizleme parçasında ayrıca: onizleme(kimlik | null) (yayın açık: oynatıcının kanal/yayın kimliği / yayın kapalı)
//   durum("hata", …, { tekrar: true }) verilirse çekirdek parçayı bekleyerek yeniden başlatır (5 sn, 15 sn, 1 dk, … en çok 5 dk).
//
// KODLA GİRİŞ (iş kartı PB): platformun resmî "cihaz kodu" girişi. Platforma özgü istekler parçada, ortak akış (kod bekleme, jetonu
// şifreli saklama, süresi dolunca yenileme, saatlik doğrulama, çıkış) burada; yeni platform bunlara dokunmadan eklenir.
//   giris: { kodIste() → { kod, adres, cihazKodu, sure (sn), aralik (sn) },
//            kodDene(cihazKodu) → { bekle } | { yavasla } | { jeton: { erisim, yenileme, sure } } | { hata: "suresiDoldu" | "reddedildi" },
//            yenile(yenileme) → { erisim, yenileme, sure } | { gecersiz },  hesap(erisim) → { ad, kimlik } | { gecersiz },
//            birak({ erisim, yenileme }) → true (yenileme jetonu da öldü) | false (doğrulanamadı: ekranda uyarı; baglanti-giris.js) }  — ağ hatasında atar.
//            sartlar (isteğe bağlı): { hizmet: adres, gizlilik: { ad, adres } } — bağlamadan önce ekranda görünen şart ve gizlilik bağlantısı (sabit https adresi)
// Giriş, vazgeç ve çıkış sadece bilgisayardan. Kısa kod ve adres sadece bilgisayara gider; telefon "bağlı / bağlı değil" ve hesap adını
// görür. Jetonlar veri/baglanti-sirlari.json'da (sirlar.js, HARIC); şifreleme yokken (Electron'suz) sadece bellekte durur, diske yazılmaz.
//
// OLAY KATMANI (türler ve doğrulama baglanti-olay.js): platformu bilmeyen sabit olay türleri (OLAY_TURLERI). Parça ham olayı ctx.olay ile verir; olayDogrula biçimi,
// uzunluğu ve izinli alanları denetler, görünmez/denetim karakterlerini temizler; parça başına hız sınırı var. "komut" parçadan
// gelmez: sohbet mesajının TAMAMI "!ad" biçimindeyse çekirdek türetir (argüman alınmaz). Dış metin güvenilmeyen girdidir: hiçbir
// yerde komut, dosya adı, yol ya da HTML olarak kullanılmaz; kayda yazılmaz (sadece sayılar). Dinleyenler olayDinle(fn) ile
// donmuş (değiştirilemez) olay nesnesi alır; dinleyicinin hatası sadece onu etkiler.
//
// İZLEYİCİ SAYISI (PB 3. parça): parça kendi platformunu seyrek yoklar ve ctx.izleyici ile verir; çekirdek biçimi denetler, parça
// durunca ya da hataya düşünce kaldırır ve izleyiciDinle(fn(kaynak, deger | undefined)) dinleyenlerine verir (sunucu/izleyici.js).
//
// SAKLAMA: açık/kapalı seçimi veri/baglantilar.json (yedeğe girer, sır yok). Sırlar veri/baglanti-sirlari.json (sirlar.js,
// AES-256-GCM + DPAPI; HARIC: yedeğe girmez). Şifreleme yokken (Electron'suz açılış) sır hiç kaydedilmez.
// YETKİ: durum herkese (bilgisayar ve giriş yapmış telefonlar; OBS ekran sayfaları hariç) aynı anda gider; aç/kapa, sır girme ve
// silme sadece bilgisayardan (ws.yerel). "Cihazı dene" bağlantısı (ws.deneme) hiçbir şeyi değiştiremez (komutlar.js'te ayrılır,
// burada da reddedilir). Telefona sırrın kendisi hiç gitmez; sadece "girildi mi".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { kayit } from "./kayit.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { sirYaz, sirOku, sifrelemeVar } from "./sirlar.js";
import { T } from "./dil.js";
import { OLAY_TURLERI, ROLLER, SINIR, temizle, olayDogrula, komutAdi } from "./baglanti-olay.js";
import { resimKaynaklariKoy, resimAdresi } from "./resim-yolu.js";
import { PAKETLI } from "./ortam.js";
import { onizlemeTanit, onizlemeKoy } from "./baglanti-onizleme.js";
import { JETON, jetonGecerli, hesapGecerli, adresGecerli, saniye, platformdaKes } from "./baglanti-giris.js";
export { OLAY_TURLERI, ROLLER, SINIR, olayDogrula, komutAdi };

const TIPLER = ["baglantiIste", "baglantiAc", "baglantiSir", "baglantiSirSil", "baglantiGiris", "baglantiGirisVazgec", "baglantiCikis"];
export const DURUMLAR = ["kapali", "baglaniyor", "bagli", "hata"];
const PARCA_ID = /^[a-z][a-z0-9]{1,23}$/, ALAN_ADI = /^[a-z][a-zA-Z0-9]{1,23}$/, ANAHTAR = /^[a-zA-Z][a-zA-Z0-9._]{1,80}$/;
const KURU = process.env.YONGA_KURU === "1";
const yakinda = (b) => b.p.hazir === false && b.p.yakinda === true;
const KLASOR = path.join(path.dirname(fileURLToPath(import.meta.url)), "baglantilar");

// ---------------------------------------------------------------- dinleyiciler (ileride T ve U)
const dinleyiciler = new Set();
export function olayDinle(fn) {
  if (typeof fn !== "function") throw new TypeError("olayDinle: işlev gerekli"); // dil-tr
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}
function dagit(olay) {
  for (const fn of dinleyiciler) {
    try { fn(olay); } catch (h) { kayit.hata("[baglantilar] Olay dinleyicisinde hata", h && h.message); } // olay içeriği kayda yazılmaz
  }
}

const izleyiciDinleyiciler = new Set();
export function izleyiciDinle(fn) {
  if (typeof fn !== "function") throw new TypeError("izleyiciDinle: işlev gerekli"); // dil-tr
  izleyiciDinleyiciler.add(fn);
  return () => izleyiciDinleyiciler.delete(fn);
}
// Parçanın izleyici sayısı: tam sayı (0…SINIR.adet), null (yayın kapalı), "bilinmiyor"; undefined = parça çalışmıyor (kaldırılır)
function izleyiciKoy(b, v) {
  const d = v === undefined || v === null ? v : Number.isInteger(v) && v >= 0 && v <= SINIR.adet ? v : "bilinmiyor";
  if (b.izleyici === d) return;
  b.izleyici = d;
  for (const fn of izleyiciDinleyiciler) {
    try { fn(b.p.id, d); } catch (h) { kayit.hata("[baglantilar] İzleyici dinleyicisinde hata", h && h.message); }
  }
}

// ---------------------------------------------------------------- parçaların yüklenmesi
function parcaGecerli(p) {
  return !!p && typeof p === "object" && PARCA_ID.test(String(p.id || "")) && typeof p.baslat === "function" &&
    (typeof p.ad === "string" ? p.ad.length > 0 && p.ad.length <= 40 : ANAHTAR.test(String(p.adAnahtar || ""))) &&
    (p.sirlar === undefined || (Array.isArray(p.sirlar) && p.sirlar.length <= 4 && p.sirlar.every((a) => ALAN_ADI.test(a)))) &&
    (p.platformlar === undefined || (Array.isArray(p.platformlar) && p.platformlar.length <= 12 && p.platformlar.every((a) => /^[a-z][a-z0-9]{1,15}$/.test(a)))) &&
    (p.giris === undefined || (!!p.giris && typeof p.giris === "object" && GIRIS_ISLEVLERI.every((a) => typeof p.giris[a] === "function")));
}
const GIRIS_ISLEVLERI = ["kodIste", "kodDene", "yenile", "hesap", "birak"];
// Parçanın Sohbet etiketi (PB E): biçimi uymayan etiket yok sayılır (parça yine çalışır; ekranda ad ile nötr etiket)
const etiketGecerli = (e) => !!e && typeof e === "object" && typeof e.yazi === "string" && /^[^\s<>&"'][^<>&"']{0,11}$/.test(e.yazi) &&
  (e.renk === undefined || /^[a-z-]{2,24}$/.test(String(e.renk)));
// Hız sınırı (parça başına, her olay türüne ayrı kova): anlık en çok 50, saniyede 20 dolar. Fazlası reddedilir ve sayılır. Türler ayrı:
// sohbet seli bağış/abone/takip olayını, takip seli bağışı düşürmez (KU 2). Tanınmayan tür "sohbet" kovasından harcar.
const HIZ = { kova: 50, saniyede: 20 };
const PARCALAR = new Map(); // id → { p, acik, durum, hata, calisan, deneme, zamanlayici, sayac }
// Yüklenecek parça dosyaları (Z4 X-1). Paketli sürümde SADECE bu sabit listedekiler: program yazılabilir bir klasöre kurulduysa
// (ör. Steam kütüphanesi) başka bir programın klasöre bıraktığı .js sunucunun içinde çalışmasın. Yeni parça eklerken buraya da yaz.
// Geliştirmede (paketsiz) klasör taraması kalır.
export const BILINEN_PARCALAR = Object.freeze(["deneme.js", "twitch.js", "youtube.js"]);
export { PAKETLI };
export function parcaDosyalari(adlar, paketli = PAKETLI) {
  const l = adlar.filter((d) => /^[a-z0-9-]+\.js$/.test(d));
  return (paketli ? l.filter((d) => BILINEN_PARCALAR.includes(d)) : l).sort();
}
async function parcalariYukle() {
  let dosyalar = [];
  try { dosyalar = parcaDosyalari(fs.readdirSync(KLASOR)); }
  catch (h) { if (h.code !== "ENOENT") kayit.hata("[baglantilar] Parça klasörü okunamadı", h.message); }
  for (const d of dosyalar) {
    try {
      const { parca: p } = await import(pathToFileURL(path.join(KLASOR, d)).href);
      if (!parcaGecerli(p)) { kayit.hata("[baglantilar] Bağlantı parçası bozuk, yüklenmedi", d); continue; }
      if (p.sadeceKuru && !KURU) continue;
      if (PARCALAR.has(p.id)) { kayit.hata("[baglantilar] Aynı kimlikli iki bağlantı parçası; ikincisi yüklenmedi", d); continue; }
      resimKaynaklariKoy(p.id, p.resimKaynaklari);
      onizlemeTanit(p.id, p.onizleme);
      PARCALAR.set(p.id, { p, acik: false, durum: "kapali", hata: "", calisan: null, deneme: 0, zamanlayici: null, nesil: 0,
        sayac: { alinan: Object.fromEntries(OLAY_TURLERI.map((t) => [t, 0])), reddedilen: { bozuk: 0, uzun: 0, tur: 0, hiz: 0, tekrar: 0 } },
        kovalar: Object.fromEntries(OLAY_TURLERI.map((t) => [t, { dolu: HIZ.kova, zaman: Date.now() }])), sonKimlikler: [], hizUyari: 0,
        // kodla giriş: girisDurum "yok" | "bekliyor" | "bagli" | "yenidenBaglan"; hesap { ad, kimlik } (sır değil); girisKod sadece bilgisayara
        girisDurum: "yok", girisHata: "", girisKod: null, girisIs: null, hesap: null, yenileniyor: null, yenilemeIstek: null, cikisIs: null, denetim: null });
    } catch (h) { kayit.hata("[baglantilar] Bağlantı parçası açılamadı: " + d, h && h.message); }
  }
}
await parcalariYukle();

// ---------------------------------------------------------------- kur
export function baglantilarKur() {
  const secim = veriDosyasi({ dosya: path.join(VERI, "baglantilar.json"), eski: path.join(VERI, "baglantilar.eski.json"), etiket: "baglantilar",
    oku: (d) => { const j = JSON.parse(fs.readFileSync(d, "utf8")); if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("format"); return j; },
    geriYazi: "Bağlantı seçimleri yedekten geri yüklendi", bosYazi: "bağlantılar kapalı başlıyor" });
  const acikIdler = secim.veri && Array.isArray(secim.veri.acik) ? secim.veri.acik.filter((x) => typeof x === "string") : [];
  const sirDosya = veriDosyasi({ dosya: path.join(VERI, "baglanti-sirlari.json"), eski: path.join(VERI, "baglanti-sirlari.eski.json"), etiket: "baglantilar",
    oku: (d) => { const j = JSON.parse(fs.readFileSync(d, "utf8")); if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("format"); return j; },
    geriYazi: "Bağlantı bilgileri yedek kopyadan okundu", bosYazi: "bağlantı bilgileri boş başlıyor" });
  // { parçaId: { alan: "yonga-sir:2:…" } } — bellekte de şifreli durur; çözme sadece parça istediğinde
  const sirlar = Object.create(null);
  for (const [id, alanlar] of Object.entries(sirDosya.veri || {})) {
    if (!PARCA_ID.test(id) || !alanlar || typeof alanlar !== "object") continue;
    sirlar[id] = Object.create(null);
    for (const [a, v] of Object.entries(alanlar)) if (ALAN_ADI.test(a) && typeof v === "string" && v) sirlar[id][a] = v;
  }
  const secimYaz = () => secim.yaz({ acik: [...PARCALAR.values()].filter((b) => b.acik).map((b) => b.p.id) });
  const sirlariYaz = () => sirDosya.yaz(sirlar, false);
  const sirVar = (b) => (b.p.sirlar || []).some((a) => !!(sirlar[b.p.id] && sirlar[b.p.id][a]));

  // ---------- kodla giriş: jetonların saklanması ----------
  // Tek alan "giris": şifreli JSON { erisim, yenileme, bitis, hesap }. Şifreleme yokken sadece bellekte (girisBellek), diske hiç yazılmaz.
  const girisBellek = new Map();
  function girisOku(b) {
    if (!sifrelemeVar()) return girisBellek.get(b.p.id) || null;
    const v = sirlar[b.p.id] && sirlar[b.p.id].giris;
    if (!v) return null;
    const s = sirOku(v);
    if (s.durum !== "cozuldu") return null; // düz yazılmış (elle konmuş) değer kabul edilmez
    try { const j = JSON.parse(s.deger); return jetonGecerli(j) && hesapGecerli(j.hesap) ? j : null; } catch { return null; }
  }
  function girisYaz(b, j) {
    if (!sifrelemeVar()) { girisBellek.set(b.p.id, j); return; }
    (sirlar[b.p.id] || (sirlar[b.p.id] = Object.create(null))).giris = sirYaz(JSON.stringify(j));
    sirlariYaz();
  }
  function girisSil(b) {
    girisBellek.delete(b.p.id);
    if (sirlar[b.p.id] && sirlar[b.p.id].giris) {
      delete sirlar[b.p.id].giris;
      try { sirlariYaz(); } catch (h) { kayit.hata("[baglantilar] Giriş bilgisi silinemedi", h.message); }
    }
    sirDosya.kopyalariSil(); // bozuk dosya kopyasında da jeton kalmasın
  }
  const bitisHesapla = (sure) => Date.now() + saniye(Number(sure), 60, 86400 * 60, 3600) * 1000;
  for (const b of PARCALAR.values()) {
    if (!b.p.giris || yakinda(b)) continue;
    const j = girisOku(b);
    if (j) { b.girisDurum = "bagli"; b.hesap = { ad: temizle(j.hesap.ad), kimlik: j.hesap.kimlik }; }
  }

  // ---------- durum mesajı (sırsız; herkese aynı) ----------
  function listeMesaji(ws) {
    return { tip: "baglantilar", sifreleme: sifrelemeVar(), liste: [...PARCALAR.values()].map((b) => ({
      id: b.p.id, ad: b.p.ad || T(ws, b.p.adAnahtar), simge: typeof b.p.simge === "string" ? b.p.simge : "site", platformlar: b.p.platformlar || [],
      ...(etiketGecerli(b.p.etiket) ? { etiket: { yazi: b.p.etiket.yazi, renk: b.p.etiket.renk || "" } } : {}),
      olaylar: Array.isArray(b.p.olaylar) ? b.p.olaylar.filter((t) => OLAY_TURLERI.includes(t)) : [],
      acik: b.acik && !yakinda(b), durum: b.durum, hata: b.hata ? T(ws, b.hata) : "", izleyici: !!b.p.izleyici, deneysel: !!b.p.deneysel, denenmedi: !!b.p.denenmedi, deneme: !!b.p.sadeceKuru,
      sirAlanlari: b.p.sirlar || [], sirVar: sirVar(b), sirGerekli: !!b.p.sirGerekli, hazir: b.p.hazir !== false, yakinda: yakinda(b),
      ...(b.p.giris ? { giris: girisMesaji(ws, b) } : {}),
      sayac: { alinan: { ...b.sayac.alinan }, reddedilen: { ...b.sayac.reddedilen } } })) };
  }
  // Giriş durumu: herkese durum ve hesap adı; kısa kod ve onay adresi sadece bilgisayara (telefon başka bir hesabı bağlayamasın).
  // Hesap resmi (S5): parçanın hesap() cevabındaki adres sadece bellekte durur; ekrana resim yolunun anahtarı, sadece yerel/şifreli cihaza.
  function girisMesaji(ws, b) {
    const g = { durum: b.girisDurum, hesap: b.hesap ? b.hesap.ad : "", hata: b.girisHata ? T(ws, b.girisHata) : "", izinEksik: !!b.izinEksik };
    if (b.hesap && b.hesapResim && (ws.yerel || ws.sifreli)) { const r = resimAdresi(b.p.id, b.hesapResim); if (r) g.resim = r; }
    if (b.p.giris.sartlar && ws.yerel) g.sartlar = b.p.giris.sartlar;
    if (b.girisKod && ws.yerel && !ws.deneme) { g.kod = b.girisKod.kod; g.adres = b.girisKod.adres; }
    return g;
  }
  const alabilir = (w) => w.yetkili && w.rol !== "ekran";
  function herkeseGonder() { for (const w of wss.clients) if (alabilir(w)) gonder(w, listeMesaji(w)); }
  // Sayaçlar sık değişebilir: herkese en çok saniyede bir
  let bekleyen = null;
  function yakindaGonder() { if (!bekleyen) bekleyen = setTimeout(korumali("baglantilar", () => { bekleyen = null; herkeseGonder(); }), 1000); }

  // ---------- çalıştırma ----------
  function durumKoy(b, d, hata = "") {
    if (!DURUMLAR.includes(d)) d = "hata";
    if (b.durum === d && b.hata === hata) return;
    b.durum = d; b.hata = hata;
    herkeseGonder();
  }
  function durdur(b) {
    clearTimeout(b.zamanlayici); b.zamanlayici = null;
    clearInterval(b.denetim); b.denetim = null;
    izleyiciKoy(b, undefined); onizlemeKoy(b.p.id, undefined);
    b.nesil++; // eski çalışmanın geç gelen olay/durum bildirimleri yok sayılır
    const c = b.calisan; b.calisan = null;
    if (c && typeof c.durdur === "function") { try { c.durdur(); } catch (h) { kayit.hata(`[baglantilar] ${b.p.id} durdurulurken hata`, h && h.message); } }
  }
  function baslat(b) {
    durdur(b);
    if (!b.acik || yakinda(b)) return durumKoy(b, "kapali");
    if (b.p.dis && KURU) return durumKoy(b, "hata", "sunucu.baglantilar.kopyaOrtam"); // kopya ortamda dışarıya hiç bağlanılmaz
    if (b.p.sirGerekli && !sirVar(b)) return durumKoy(b, "hata", "sunucu.baglantilar.bilgiEksik");
    if (b.p.hazir === false) return durumKoy(b, "hata", "sunucu.baglantilar.hazirDegil");
    if (b.p.giris && !girisOku(b)) return durumKoy(b, "hata", b.girisDurum === "yenidenBaglan" ? "sunucu.baglantilar.yenidenBaglan" : "sunucu.baglantilar.girisGerekli");
    const nesil = b.nesil;
    const gecerli = () => nesil === b.nesil;
    const girisCtx = b.p.giris ? {
      jeton: async (o) => (gecerli() ? jetonAl(b, !!(o && o.yenile)) : ""),
      hesap: () => (gecerli() && b.hesap ? { ...b.hesap } : null),
      girisGecersiz: () => { if (gecerli()) girisDusur(b); },
      izinEksik: () => { if (gecerli() && !b.izinEksik) { b.izinEksik = true; kayit.uyari(`[baglantilar] ${b.p.id}: bazı olayların izni yok, yeniden bağlanmak gerekiyor`); herkeseGonder(); } },
    } : {};
    if (b.p.giris) { // platformun istediği saatlik jeton doğrulaması (açılışta da bir kez)
      const denetle = korumali("baglantilar", () => (gecerli() ? jetonDenetle(b) : undefined));
      b.denetim = setInterval(denetle, 3600000); denetle();
    }
    const ctx = Object.freeze({
      ...girisCtx,
      olay: (ham) => { if (gecerli()) olayAl(b, ham); },
      izleyici: (v) => { if (gecerli() && b.p.izleyici) izleyiciKoy(b, v); },
      onizleme: (v) => { if (gecerli()) onizlemeKoy(b.p.id, v); },
      durum: (d, hata, o) => {
        if (!gecerli()) return;
        if (d === "bagli") b.deneme = 0;
        if (d === "hata") { izleyiciKoy(b, undefined); onizlemeKoy(b.p.id, undefined); }
        durumKoy(b, d, typeof hata === "string" && ANAHTAR.test(hata) ? hata : (d === "hata" ? "sunucu.baglantilar.baglanamadi" : ""));
        if (d === "hata" && o && o.tekrar) tekrarKur(b);
      },
      sir: (alan) => {
        const v = sirlar[b.p.id] && sirlar[b.p.id][alan];
        if (!v) return "";
        const s = sirOku(v);
        return s.durum === "cozuldu" || s.durum === "duz" ? s.deger : "";
      },
      durduruldu: () => !gecerli(),
    });
    durumKoy(b, "baglaniyor");
    try { b.calisan = b.p.baslat(ctx) || null; }
    catch (h) { kayit.hata(`[baglantilar] ${b.p.id} başlatılamadı`, h && h.message); durumKoy(b, "hata", "sunucu.baglantilar.baglanamadi"); }
  }
  const BEKLEMELER = [5000, 15000, 60000, 180000, 300000];
  function tekrarKur(b) {
    if (!b.acik || b.zamanlayici) return;
    const ms = BEKLEMELER[Math.min(b.deneme, BEKLEMELER.length - 1)]; b.deneme++;
    b.zamanlayici = setTimeout(korumali("baglantilar", () => { b.zamanlayici = null; if (b.acik) baslat(b); }), ms);
  }

  // ---------- kodla giriş: jeton ----------
  // Geçerli erişim jetonu; süresi dolmuşsa (ya da zorla) yeniler. Yenileme reddedilirse "" (giriş düşer). Ağ hatasında atar.
  async function jetonAl(b, zorla) {
    const j = girisOku(b);
    if (!j) return "";
    if (!zorla && j.bitis > Date.now() + 60000) return j.erisim;
    return yenile(b);
  }
  // Aynı anda tek yenileme: platform yenileme jetonunu tek kullanımlık verir (ikinci istek eskiyi kullanıp reddedilirdi)
  function yenile(b) {
    if (b.yenileniyor) return b.yenileniyor;
    b.yenileniyor = (async () => {
      const j = girisOku(b);
      if (!j) return "";
      const r = await (b.yenilemeIstek = b.p.giris.yenile(j.yenileme));
      if (!girisOku(b)) return ""; // beklerken çıkış yapıldı
      const y = r && !r.gecersiz ? { erisim: r.erisim, yenileme: r.yenileme || j.yenileme } : null;
      if (!jetonGecerli(y)) { girisDusur(b); return ""; }
      girisYaz(b, { ...y, bitis: bitisHesapla(r.sure), hesap: j.hesap });
      kayit.bilgi(`[baglantilar] ${b.p.id} jetonu yenilendi`);
      return r.erisim;
    })().finally(() => { b.yenileniyor = null; b.yenilemeIstek = null; });
    return b.yenileniyor;
  }
  async function jetonDenetle(b) {
    const j = girisOku(b);
    if (!j) return;
    let r = null;
    try { r = await b.p.giris.hesap(j.erisim); } catch { return; } // ağ yoksa sonra
    if (r && r.gecersiz) { try { await yenile(b); } catch { /* ağ hatası: parça kendi yeniden dener */ } }
    else if (hesapGecerli(r) && r.kimlik === j.hesap.kimlik) hesapResimKoy(b, r.resim);
  }
  function hesapResimKoy(b, resim) {
    const v = typeof resim === "string" && resim.length <= 500 ? resim : "";
    if (v !== (b.hesapResim || "")) { b.hesapResim = v; herkeseGonder(); }
  }
  // Yenileme reddedildi ya da platform izni geri aldı: jeton silinir, "yeniden bağlan" (hesap adı ekranda kalır); program çalışır
  function girisDusur(b) {
    girisSil(b);
    b.girisDurum = "yenidenBaglan";
    kayit.uyari(`[baglantilar] ${b.p.id}: hesabın izni geçersiz, yeniden bağlanmak gerekiyor`);
    durdur(b);
    durumKoy(b, "hata", "sunucu.baglantilar.yenidenBaglan");
    herkeseGonder();
  }

  // ---------- kodla giriş: akış ----------
  function girisVazgec(b) {
    if (b.girisIs) { b.girisIs.iptal = true; clearTimeout(b.girisIs.zamanlayici); }
    b.girisIs = null; b.girisKod = null;
    if (b.girisDurum === "bekliyor") b.girisDurum = b.hesap && girisOku(b) ? "bagli" : (b.hesap ? "yenidenBaglan" : "yok");
  }
  function girisBitti(b, g, hata) {
    if (b.girisIs !== g) return;
    girisVazgec(b);
    b.girisHata = hata;
    if (hata) kayit.uyari(`[baglantilar] ${b.p.id}: giriş tamamlanmadı`);
    herkeseGonder();
  }
  async function girisBaslat(b) {
    girisVazgec(b);
    const g = { iptal: false, zamanlayici: null };
    b.girisIs = g; b.girisDurum = "bekliyor"; b.girisHata = "";
    herkeseGonder();
    if (b.cikisIs) await b.cikisIs; // geciken çıkış isteği yeni girişin iznini düşürmesin
    if (g.iptal) return;
    let k = null;
    try { k = await b.p.giris.kodIste(); } catch (h) { kayit.uyari(`[baglantilar] ${b.p.id}: giriş kodu alınamadı`, h && h.message); }
    if (g.iptal) return;
    if (!k || typeof k.kod !== "string" || !/^[A-Za-z0-9-]{4,16}$/.test(k.kod) || !adresGecerli(k.adres) ||
      typeof k.cihazKodu !== "string" || !JETON.test(k.cihazKodu)) return girisBitti(b, g, "sunucu.baglantilar.girisOlmadi");
    b.girisKod = { kod: k.kod, adres: k.adres };
    herkeseGonder();
    const bitis = Date.now() + saniye(Number(k.sure), 60, 3600, 600) * 1000;
    let aralik = saniye(Number(k.aralik), 1, 60, 5) * 1000;
    const dene = async () => {
      if (g.iptal) return;
      if (Date.now() > bitis) return girisBitti(b, g, "sunucu.baglantilar.kodSuresiDoldu");
      let r;
      try { r = await b.p.giris.kodDene(k.cihazKodu); } catch { r = { bekle: true }; } // ağ bir an yoksa beklemeye devam
      if (g.iptal) return;
      if (r && r.yavasla) aralik = Math.min(aralik + 5000, 60000);
      if (r && (r.bekle || r.yavasla)) { g.zamanlayici = setTimeout(korumali("baglantilar", dene), aralik); return; }
      if (!r || !r.jeton || !jetonGecerli(r.jeton)) return girisBitti(b, g, r && r.hata === "suresiDoldu" ? "sunucu.baglantilar.kodSuresiDoldu" : "sunucu.baglantilar.girisOlmadi");
      let hesap = null;
      try { hesap = await b.p.giris.hesap(r.jeton.erisim); } catch { hesap = null; }
      if (g.iptal) return;
      if (!hesapGecerli(hesap)) return girisBitti(b, g, "sunucu.baglantilar.girisOlmadi");
      const yeni = { erisim: r.jeton.erisim, yenileme: r.jeton.yenileme, bitis: bitisHesapla(r.jeton.sure), hesap: { ad: hesap.ad, kimlik: hesap.kimlik } };
      try { girisYaz(b, yeni); } catch (h) { kayit.hata("[baglantilar] Giriş bilgisi kaydedilemedi", h.message); return girisBitti(b, g, "sunucu.baglantilar.kaydedilemedi"); }
      b.girisIs = null; b.girisKod = null; b.girisDurum = "bagli"; b.girisHata = ""; b.izinEksik = false;
      b.hesap = { ad: temizle(hesap.ad), kimlik: hesap.kimlik };
      b.hesapResim = typeof hesap.resim === "string" && hesap.resim.length <= 500 ? hesap.resim : "";
      kayit.bilgi(`[baglantilar] ${b.p.id} hesabı bağlandı${sifrelemeVar() ? " (şifreli)" : " (şifreleme yok: sadece bu açılış için)"}`);
      b.acik = true; b.deneme = 0;
      try { secimYaz(); } catch (h) { kayit.hata("[baglantilar] Seçim kaydedilemedi", h.message); }
      baslat(b);
      herkeseGonder();
    };
    g.zamanlayici = setTimeout(korumali("baglantilar", dene), aralik);
  }
  function cikis(b) {
    const j = girisOku(b), suren = b.yenilemeIstek;
    girisVazgec(b); girisSil(b);
    b.girisDurum = "yok"; b.girisHata = ""; b.hesap = null; b.hesapResim = ""; b.acik = false; b.izinEksik = false;
    try { secimYaz(); } catch (h) { kayit.hata("[baglantilar] Seçim kaydedilemedi", h.message); }
    baslat(b); // durdurur, "kapalı"
    kayit.bilgi(`[baglantilar] ${b.p.id} hesabının bağlantısı kesildi`);
    if (!j) return;
    b.cikisIs = platformdaKes(b.p.giris, j, suren).then((tamam) => {
      b.cikisIs = null;
      if (tamam) return;
      kayit.uyari(`[baglantilar] ${b.p.id}: izin platformda bitirilemedi (yerelde silindi)`);
      b.girisHata = "sunucu.baglantilar.izinKaldi"; herkeseGonder();
    });
  }

  // ---------- olay alma ----------
  function olayAl(b, ham) {
    const s = Date.now(), kova = b.kovalar[OLAY_TURLERI.includes(ham && ham.tur) ? ham.tur : "sohbet"];
    kova.dolu = Math.min(HIZ.kova, kova.dolu + (s - kova.zaman) / 1000 * HIZ.saniyede); kova.zaman = s;
    if (kova.dolu < 1) {
      b.sayac.reddedilen.hiz++;
      if (s - b.hizUyari > 60000) { b.hizUyari = s; kayit.uyari(`[baglantilar] ${b.p.id}: çok hızlı olay geldi, fazlası atıldı`); }
      return yakindaGonder();
    }
    kova.dolu -= 1;
    const d = olayDogrula(ham);
    if (!d.ok) { b.sayac.reddedilen[d.neden]++; return yakindaGonder(); }
    const o = d.olay;
    if (o.kimlik) { // aynı olay iki kez gelmesin (yeniden bağlanmada tekrar gönderen hizmetler)
      if (b.sonKimlikler.includes(o.kimlik)) { b.sayac.reddedilen.tekrar++; return yakindaGonder(); }
      b.sonKimlikler.push(o.kimlik); if (b.sonKimlikler.length > 200) b.sonKimlikler.shift();
    }
    const zaman = Date.now();
    b.sayac.alinan[o.tur]++;
    dagit(Object.freeze({ ...o, roller: Object.freeze(o.roller), kaynak: b.p.id, zaman }));
    if (o.tur === "sohbet" && !o.disKanal) { // ortak sohbette başka kanalın mesajı komut olmaz
      const k = komutAdi(o.metin);
      if (k) { b.sayac.alinan.komut++; dagit(Object.freeze({ tur: "komut", komut: k, platform: o.platform, kullanici: o.kullanici, roller: Object.freeze(o.roller), kaynak: b.p.id, zaman })); }
    }
    yakindaGonder();
  }

  // ---------- mesajlar ----------
  function sonuc(ws, m, ok, hataAnahtari) {
    gonder(ws, { tip: "baglantiSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok, ...(ok ? {} : { hata: T(ws, hataAnahtari) }) });
  }
  function mesaj(ws, m) {
    if (!alabilir(ws)) return;
    if (m.tip === "baglantiIste") return gonder(ws, listeMesaji(ws));
    // Değiştiren her istek sadece bilgisayardan; deneme bağlantısı hiçbir şey değiştiremez
    if (!ws.yerel || ws.deneme) {
      if (!ws.baglantiRedYazildi) { ws.baglantiRedYazildi = true; kayit.uyari("[baglantilar] Telefondan gelen bağlantı isteği reddedildi (sadece bilgisayardan)", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`); }
      return sonuc(ws, m, false, "sunucu.baglantilar.sadeceBilgisayar");
    }
    const b = typeof m.id === "string" ? PARCALAR.get(m.id) : null;
    if (!b) return sonuc(ws, m, false, "sunucu.baglantilar.bulunamadi");
    if (m.tip === "baglantiAc") {
      if (typeof m.acik !== "boolean") return sonuc(ws, m, false, "sunucu.baglantilar.bozukIstek");
      if (b.acik !== m.acik) {
        b.acik = m.acik; b.deneme = 0;
        try { secimYaz(); } catch (h) { kayit.hata("[baglantilar] Seçim kaydedilemedi", h.message); }
        kayit.bilgi(`[baglantilar] ${b.p.id} ${b.acik ? "açıldı" : "kapatıldı"}`);
        baslat(b);
      }
      sonuc(ws, m, true); return herkeseGonder();
    }
    if (m.tip === "baglantiSir") {
      if (typeof m.alan !== "string" || !(b.p.sirlar || []).includes(m.alan)) return sonuc(ws, m, false, "sunucu.baglantilar.bozukIstek");
      if (typeof m.deger !== "string" || m.deger.length > 4096) return sonuc(ws, m, false, "sunucu.baglantilar.bozukIstek");
      const deger = m.deger.trim();
      if (!deger || /[\p{Cc}\p{Cf}\s]/u.test(deger)) return sonuc(ws, m, false, "sunucu.baglantilar.bozukIstek");
      if (!sifrelemeVar()) return sonuc(ws, m, false, "sunucu.baglantilar.sifrelemeYok"); // düz yazı olarak hiç kaydedilmez
      (sirlar[b.p.id] || (sirlar[b.p.id] = Object.create(null)))[m.alan] = sirYaz(deger);
      try { sirlariYaz(); } catch (h) { kayit.hata("[baglantilar] Bağlantı bilgisi kaydedilemedi", h.message); return sonuc(ws, m, false, "sunucu.baglantilar.kaydedilemedi"); }
      kayit.bilgi(`[baglantilar] ${b.p.id} bilgisi kaydedildi (şifreli)`); // değer kayda yazılmaz
      if (b.acik) { b.deneme = 0; baslat(b); }
      sonuc(ws, m, true); return herkeseGonder();
    }
    if (m.tip === "baglantiGiris" || m.tip === "baglantiGirisVazgec" || m.tip === "baglantiCikis") {
      if (!b.p.giris) return sonuc(ws, m, false, "sunucu.baglantilar.bozukIstek");
      if (yakinda(b)) return sonuc(ws, m, false, "sunucu.baglantilar.hazirDegil"); // çıkış da: platforma istek gitmesin
      if (m.tip === "baglantiGirisVazgec") { girisVazgec(b); b.girisHata = ""; sonuc(ws, m, true); return herkeseGonder(); }
      if (m.tip === "baglantiCikis") { cikis(b); sonuc(ws, m, true); return herkeseGonder(); }
      if (b.p.hazir === false) return sonuc(ws, m, false, "sunucu.baglantilar.hazirDegil");
      if (b.p.dis && KURU) return sonuc(ws, m, false, "sunucu.baglantilar.kopyaOrtam"); // kopya ortamda gerçek platforma hiç gidilmez
      kayit.bilgi(`[baglantilar] ${b.p.id} için giriş başlatıldı`);
      korumali("baglantilar", girisBaslat)(b);
      return sonuc(ws, m, true);
    }
    if (m.tip === "baglantiSirSil") {
      // Sadece elle girilen bilgiler; hesap girişi "Bağlantıyı kes" ile silinir
      for (const a of b.p.sirlar || []) if (sirlar[b.p.id]) delete sirlar[b.p.id][a];
      try { sirlariYaz(); } catch (h) { kayit.hata("[baglantilar] Bağlantı bilgisi silinemedi", h.message); return sonuc(ws, m, false, "sunucu.baglantilar.kaydedilemedi"); }
      kayit.bilgi(`[baglantilar] ${b.p.id} bilgisi silindi`);
      if (b.acik) baslat(b);
      sonuc(ws, m, true); return herkeseGonder();
    }
  }
  function cihazGirdi(ws) { if (alabilir(ws)) gonder(ws, listeMesaji(ws)); }

  // Açılışta: seçili olanları başlat
  for (const b of PARCALAR.values()) if (acikIdler.includes(b.p.id)) { b.acik = true; baslat(b); }
  // Test botu (dene.js): bilinen durumdan sayılar (yeni dış istek yok; hesap/kanal adı yok)
  function ozet() {
    const l = [...PARCALAR.values()], acik = l.filter((b) => b.acik && !yakinda(b));
    return { toplam: l.length, acik: acik.length, bagli: acik.filter((b) => b.durum === "bagli").length, hata: acik.filter((b) => b.durum === "hata").length };
  }
  return { TIPLER, mesaj, cihazGirdi, olayDinle, izleyiciDinle, ozet };
}
