// yongastream · sistem-windows-medya.js · Medya: Windows'un ortak medya oturumları (şu an çalan, kapak, oynat/duraklat, sarma, uygulama adı).
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import koffi from "koffi";
import { dilHatasi } from "./dil.js";
import { F, birak, cagir, comBaslat, guid, hr, nesneAl } from "./sistem-windows-ortak.js";
import { HKCU, HKLM, RegCloseKey, anahtarAc, yaziDegeri } from "./sistem-windows-programlar.js";
import { calisanSurecler, dosyaAciklamasi } from "./sistem-windows-surecler.js";

// =====================================================================
// Windows'un ortak medya bilgisi (O7): şu an çalan şarkı/video, hangi uygulamada çaldığı, süre, oynat/duraklat, önceki/sonraki,
// sarma. Kaynak Windows'un kendi "System Media Transport Controls" oturumlarıdır (Windows.Media.Control,
// GlobalSystemMediaTransportControlsSessionManager); her uygulama (tarayıcı, müzik programı, oynatıcı) kendi oturumunu bildirir.
// Uygulama listesi/marka tanımı yok: ne çalıyorsa o görünür. WinRT nesneleri de COM gibi işlev tablosuyla çağrılır (koffi);
// PowerShell ya da yardımcı program yok. Bekleyen işler (…Async) durum sorularak beklenir (en çok MEDYA_BEKLE_MS).
// Medya başlığı pencere başlığı değildir ama yine de program kaydına yazılmaz (medya.js).
// Kütüphaneler ilk kullanımda yüklenir: yüklenemezse sadece medya kontrolü çalışmaz, tuş/makro işleri etkilenmez
let MW = null;
function mw() {
  if (MW) return MW;
  const combase = koffi.load("combase.dll"), shcore = koffi.load("shcore.dll");
  MW = {
    RoGetActivationFactory: combase.func("int32 __stdcall RoGetActivationFactory(void *sinif, void *iid, _Out_ void **sonuc)"),
    WindowsCreateString: combase.func("int32 __stdcall WindowsCreateString(const char16_t *yazi, uint32 uzunluk, _Out_ void **sonuc)"),
    WindowsDeleteString: combase.func("int32 __stdcall WindowsDeleteString(void *h)"),
    WindowsGetStringRawBuffer: combase.func("const char16_t * __stdcall WindowsGetStringRawBuffer(void *h, void *uzunluk)"),
    CreateStreamOverRandomAccessStream: shcore.func("int32 __stdcall CreateStreamOverRandomAccessStream(void *akis, void *iid, _Out_ void **sonuc)"),
  };
  return MW;
}
const W = {
  Uzun: koffi.proto("int32 __stdcall YS_GetInt64(void *o, _Out_ int64_t *n)"),
  Bayt: koffi.proto("int32 __stdcall YS_GetBool(void *o, _Out_ uint8_t *b)"),
  KonumYaz: koffi.proto("int32 __stdcall YS_ChangePosition(void *o, int64_t konum, _Out_ void **sonuc)"),
  Oku: koffi.proto("int32 __stdcall YS_StreamRead(void *o, void *tampon, uint32 n, _Out_ uint32 *okunan)"),
};
const IID_SMTC_YONETICI_STATIK = guid("2050C4EE-11A0-57DE-AED7-C97C70338245");
const IID_IAsyncInfo = guid("00000036-0000-0000-C000-000000000046");
const IID_IStream = guid("0000000C-0000-0000-C000-000000000046");
const MEDYA_SINIF = "Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager";
const MEDYA_BEKLE_MS = 3000, KAPAK_EN_BUYUK = 1024 * 1024;
// İşlev tablosu sıraları (IInspectable'dan sonra 6'dan başlar). Windows SDK windows.media.control.idl sırası.
const OTURUM = { kimlik: 6, ozellikler: 7, zaman: 8, oynatma: 9, oynat: 10, duraklat: 11, sonraki: 16, onceki: 17, oynatDuraklat: 20, konum: 24 };
const OZELLIK = { baslik: 6, sanatci: 9, album: 10, kapak: 15 };
const ZAMAN = { baslangic: 6, bitis: 7, konum: 10, guncelleme: 11 };
const OYNATMA = { kontroller: 6, durum: 7 };
const KONTROL = { oynat: 6, duraklat: 7, sonraki: 12, onceki: 13, oynatDuraklat: 16, sarma: 20 };
const MEDYA_DURUM = { 0: "kapali", 1: "acik", 2: "degisiyor", 3: "durdu", 4: "caliyor", 5: "duraklatildi" };

function hYazi(h) { // HSTRING → JS yazısı (boş HSTRING null gelir)
  if (!h) return "";
  try { return mw().WindowsGetStringRawBuffer(h, null) || ""; } finally { mw().WindowsDeleteString(h); }
}
function uzunAl(o, n) { const c = [0]; return cagir(o, n, W.Uzun, c) < 0 ? 0 : Number(c[0]); }
function baytAl(o, n) { const c = [0]; return cagir(o, n, W.Bayt, c) >= 0 && !!c[0]; }
function tamAl(o, n) { const c = [0]; return cagir(o, n, F.Tam, c) < 0 ? -1 : c[0]; }
function yaziAl(o, n) { const c = [null]; return cagir(o, n, F.Nesne, c) < 0 ? "" : hYazi(c[0]); }
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
// IAsyncOperation<T> bitene kadar bekler; sonucu alma işini al(op) yapar (işlev tablosunda 8: GetResults)
async function bekle(op, al) {
  let bilgi = null;
  try {
    bilgi = nesneAl(op, 0, F.QI, "Bekleyen iş okunamadı", IID_IAsyncInfo);
    const bas = Date.now();
    for (;;) {
      const d = tamAl(bilgi, 7); // 0 sürüyor, 1 bitti, 2 iptal, 3 hata
      if (d === 1) break;
      if (d !== 0) throw dilHatasi("sunucu.sistemWindows.windowsMedyaIsiTamamlanamadi");
      if (Date.now() - bas > MEDYA_BEKLE_MS) { try { cagir(bilgi, 9, F.Release); } catch { /* iptal */ } throw dilHatasi("sunucu.sistemWindows.windowsMedyaBilgisiZamaninda"); }
      await uyu(15);
    }
    return al(op);
  } finally { birak(bilgi); birak(op); }
}
const nesneSonucu = (op) => nesneAl(op, 8, F.Nesne, "Sonuç okunamadı");
const baytSonucu = (op) => { const c = [0]; hr(cagir(op, 8, W.Bayt, c), "Sonuç okunamadı"); return !!c[0]; };

let medyaYonetici = null;
async function yoneticiAl() {
  if (medyaYonetici) return medyaYonetici;
  comBaslat();
  const h = [null];
  hr(mw().WindowsCreateString(MEDYA_SINIF, MEDYA_SINIF.length, h), "Windows medya bilgisi açılamadı");
  let statik = null;
  try {
    statik = [null];
    hr(mw().RoGetActivationFactory(h[0], IID_SMTC_YONETICI_STATIK, statik), "Windows medya bilgisi bu Windows'ta yok");
    statik = statik[0];
    medyaYonetici = await bekle(nesneAl(statik, 6, F.Nesne, "Windows medya bilgisi istenemedi"), nesneSonucu);
    return medyaYonetici;
  } finally { birak(statik); mw().WindowsDeleteString(h[0]); }
}
// Oturumları sırayla fn(oturum, i) ile gezer; oturum nesneleri sonra bırakılır
async function oturumlarIle(fn) {
  const y = await yoneticiAl();
  const liste = nesneAl(y, 7, F.Nesne, "Medya oturumları okunamadı");
  try {
    const n = [0]; hr(cagir(liste, 7, F.Sayi, n), "Medya oturumları okunamadı");
    for (let i = 0; i < Math.min(n[0], 16); i++) {
      const c = [null];
      if (cagir(liste, 6, F.Oge, i, c) < 0 || !c[0]) continue;
      try { if (await fn(c[0], i) === false) break; } finally { birak(c[0]); }
    }
  } finally { birak(liste); }
}
// Windows'un "şu anki" saydığı oturumun kimliği (yoksa boş)
function simdikiKimlik(y) {
  const c = [null];
  if (cagir(y, 6, F.Nesne, c) < 0 || !c[0]) return "";
  try { return yaziAl(c[0], OTURUM.kimlik); } finally { birak(c[0]); }
}
// DateTime (1601'den beri 100 ns) → Unix ms
const dtMs = (d) => d ? d / 10000 - 11644473600000 : 0;

// Bütün medya oturumları: [{ kimlik, simdiki, baslik, sanatci, album, kapakVar, durum, konum, toplam, olcum, yetenek }]
// konum/toplam saniye; olcum: konumun ölçüldüğü an (Unix ms; çalıyorsa konum oradan ileri sayılır).
export async function medyaOturumlari() {
  const y = await yoneticiAl(), simdiki = simdikiKimlik(y), l = [];
  await oturumlarIle(async (o) => {
    const s = { kimlik: yaziAl(o, OTURUM.kimlik), baslik: "", sanatci: "", album: "", kapakVar: false, durum: "acik", konum: 0, toplam: 0, olcum: Date.now(),
      yetenek: { oynat: false, duraklat: false, oynatDuraklat: false, sonraki: false, onceki: false, sarma: false } };
    if (!s.kimlik) return;
    s.simdiki = s.kimlik === simdiki;
    let p = null, z = null, ky = null;
    try {
      p = nesneAl(o, OTURUM.oynatma, F.Nesne, "Oynatma bilgisi okunamadı");
      s.durum = MEDYA_DURUM[tamAl(p, OYNATMA.durum)] || "acik";
      ky = nesneAl(p, OYNATMA.kontroller, F.Nesne, "Oynatma kontrolleri okunamadı");
      for (const [ad, n] of Object.entries(KONTROL)) s.yetenek[ad] = baytAl(ky, n);
    } catch { /* bilgi yoksa düğmeler soluk */ } finally { birak(ky); birak(p); }
    try {
      z = nesneAl(o, OTURUM.zaman, F.Nesne, "Süre okunamadı");
      const bas = uzunAl(z, ZAMAN.baslangic), bit = uzunAl(z, ZAMAN.bitis), kon = uzunAl(z, ZAMAN.konum), gun = dtMs(uzunAl(z, ZAMAN.guncelleme));
      s.toplam = Math.max(0, (bit - bas) / 1e7);
      s.konum = Math.max(0, (kon - bas) / 1e7);
      s.olcum = gun > 0 && gun <= Date.now() + 1000 ? gun : Date.now();
    } catch { /* süre yok */ } finally { birak(z); }
    try {
      const ozl = await bekle(nesneAl(o, OTURUM.ozellikler, F.Nesne, "Medya bilgisi istenemedi"), nesneSonucu);
      try {
        s.baslik = yaziAl(ozl, OZELLIK.baslik); s.sanatci = yaziAl(ozl, OZELLIK.sanatci); s.album = yaziAl(ozl, OZELLIK.album);
        const k = [null]; if (cagir(ozl, OZELLIK.kapak, F.Nesne, k) >= 0 && k[0]) { s.kapakVar = true; birak(k[0]); }
      } finally { birak(ozl); }
    } catch { /* başlık yok */ }
    l.push(s);
  });
  return l;
}

function resimTuru(b) {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50) return "image/png";
  if (b.length > 3 && b[0] === 0xFF && b[1] === 0xD8) return "image/jpeg";
  if (b.length > 6 && b.toString("ascii", 0, 3) === "GIF") return "image/gif";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.length > 2 && b[0] === 0x42 && b[1] === 0x4D) return "image/bmp";
  return "";
}
// Oturumun kapak resmi (data: adresi). Yoksa, okunamazsa ya da 1 MB'tan büyükse boş.
export async function medyaKapak(kimlik) {
  let sonuc = "";
  await oturumlarIle(async (o) => {
    if (yaziAl(o, OTURUM.kimlik) !== kimlik) return true;
    let ozl = null, ref = null, akis = null, ist = null;
    try {
      ozl = await bekle(nesneAl(o, OTURUM.ozellikler, F.Nesne, "Medya bilgisi istenemedi"), nesneSonucu);
      const k = [null]; if (cagir(ozl, OZELLIK.kapak, F.Nesne, k) < 0 || !k[0]) return false;
      ref = k[0];
      akis = await bekle(nesneAl(ref, 6, F.Nesne, "Kapak açılamadı"), nesneSonucu);
      const c = [null]; hr(mw().CreateStreamOverRandomAccessStream(akis, IID_IStream, c), "Kapak okunamadı"); ist = c[0];
      const parcalar = []; let toplam = 0;
      const tampon = Buffer.alloc(65536), n = [0];
      for (;;) {
        n[0] = 0;
        const r = cagir(ist, 3, W.Oku, tampon, tampon.length, n);
        if (r < 0 || !n[0]) break;
        toplam += n[0]; if (toplam > KAPAK_EN_BUYUK) return false;
        parcalar.push(Buffer.from(tampon.subarray(0, n[0])));
      }
      const b = Buffer.concat(parcalar), tur = resimTuru(b);
      if (tur) sonuc = "data:" + tur + ";base64," + b.toString("base64");
    } catch { /* kapak yok */ } finally { birak(ist); birak(akis); birak(ref); birak(ozl); }
    return false;
  });
  return sonuc;
}

// Sabit komut listesi (islemler.js MEDYA_ISLEMLERI ile aynı adlar). saniye sadece "konum" için. Döner: Windows/uygulama kabul etti mi.
export async function medyaKomutu(kimlik, islem, saniye) {
  if (!Object.prototype.hasOwnProperty.call(OTURUM, islem) || ["kimlik", "ozellikler", "zaman", "oynatma"].includes(islem)) throw dilHatasi("sunucu.sistemWindows.bilinmeyenMedyaIslemi");
  let sonuc = null;
  await oturumlarIle(async (o) => {
    if (yaziAl(o, OTURUM.kimlik) !== kimlik) return true;
    if (islem === "konum") {
      let bas = 0, z = null;
      try { z = nesneAl(o, OTURUM.zaman, F.Nesne, "Süre okunamadı"); bas = uzunAl(z, ZAMAN.baslangic); } finally { birak(z); }
      const c = [null]; hr(cagir(o, OTURUM.konum, W.KonumYaz, bas + Math.round(saniye * 1e7), c), "Konum değiştirilemedi");
      sonuc = await bekle(c[0], baytSonucu);
    } else sonuc = await bekle(nesneAl(o, OTURUM[islem], F.Nesne, "Medya komutu gönderilemedi"), baytSonucu);
    return false;
  });
  if (sonuc === null) throw dilHatasi("sunucu.sistemWindows.buMedyaArtikCalmiyor");
  return sonuc;
}

// Oturum kimliğinden (AppUserModelID) gösterilecek uygulama adı. Marka listesi yok: kimlik bir exe adıysa ya da çalışan bir
// programın adıyla başlıyorsa o programın kendi açıklaması ("Google Chrome"), Mağaza uygulamasıysa paket adının son parçası,
// hiçbiri değilse kimliğin kendisi (çok uzun/anlamsızsa "Uygulama"). Sonuç saklanır.
const uygulamaAdlari = new Map();
// Bildirim gösteren uygulamalar görünen adlarını Windows'a kaydeder (Classes\AppUserModelId\<kimlik> DisplayName)
function kayitliUygulamaAdi(kimlik) {
  if (!/^[^\\/:*?"<>|\u0000-\u001f]{1,200}$/.test(kimlik)) return "";
  for (const kok of [HKCU, HKLM]) {
    const k = anahtarAc(kok, "SOFTWARE\\Classes\\AppUserModelId\\" + kimlik); if (k == null) continue;
    try { const d = yaziDegeri(k, null, "DisplayName").trim(); if (d && !/^(@|ms-resource:)/i.test(d)) return d; }
    catch { /* değer yok */ } finally { RegCloseKey(k); }
  }
  return "";
}
export function medyaUygulamaAdi(kimlik) {
  kimlik = String(kimlik || "");
  if (uygulamaAdlari.has(kimlik)) return uygulamaAdlari.get(kimlik);
  let ad = kayitliUygulamaAdi(kimlik);
  if (ad) { /* Windows'a kayıtlı görünen ad */ } else if (kimlik.includes("!")) {
    const paket = kimlik.split("!")[0].split("_")[0], son = paket.split(".").pop();
    ad = son.replace(/([a-z])([A-Z])/g, "$1 $2");
  } else {
    const kok = (kimlik.split("\\").pop() || "").replace(/\.exe$/i, "").split(".")[0].toLowerCase();
    try {
      const s = kok && calisanSurecler().find((x) => x.exe.replace(/\.exe$/i, "").toLowerCase() === kok);
      if (s) ad = dosyaAciklamasi(s.yol) || s.exe.replace(/\.exe$/i, "");
    } catch { /* süreçler okunamadı */ }
    if (!ad && kok) ad = /^[0-9a-f]{12,}$/i.test(kok) ? "" : (kimlik.split("\\").pop() || "").replace(/\.exe$/i, "");
  }
  ad = String(ad || "Uygulama").trim().slice(0, 40) || "Uygulama";
  if (uygulamaAdlari.size > 100) uygulamaAdlari.clear();
  uygulamaAdlari.set(kimlik, ad);
  return ad;
}
