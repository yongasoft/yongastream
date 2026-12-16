// Yedek / geri yükle parçası (6b): bütün kullanıcı verisinin tek dosyada yedeği, otomatik günlük yedek, tek tıkla geri yükleme.
//
// Ne yedeklenir: veri klasöründeki her bölüm dosyası (yedek-ortak.js yedeklenirMi: paneller/düğmeler, makrolar, modlar, program
// bağlamaları, başlat listesi, otomasyonlar, sayaçlar, mikser, yayın listeleri, bantlar, çubuklar, ekran görünüşleri, topuz
// profilleri, Voicemeeter ayar listesi… ve ileride eklenen her veri/<ad>.json). Girmeyenler: ayar.json (port, OBS şifresi),
// cihazlar.json (eşleşmiş cihaz anahtarları), sertifika/anahtarlar, ayar geçmişi, kayıt (log), .eski/.bozuk kopyalar.
//
// Biçim (şema sürümü SURUM): gzip(JSON { bicim, surum, program, tarih, ozet, dosyalar: { "makrolar.json": içerik… }, resimler | resimRef }).
//   Resim ve sesler (data:image/…, data:audio/… gömülü adresler) içerik özetine göre (SHA-256) bir kez saklanır, yerlerine
//   "yongaresim:<özet>" yazılır. İndirilen yedekte resimler dosyanın içindedir (resimler); otomatik yedeklerde ortak
//   yedekler/resimler/ klasöründedir (resimRef): aynı resim her gün tekrar yazılmaz, hiçbir yedeğin kullanmadığı resim silinir.
//   Biçim değişirse eski yedek CEVIRICILER ile yeni biçime çevrilir. Sürüm 1 (19.11'deki tek .json yedek) arayüzde eski yoldan yüklenir.
// Bütünlük (sürüm 3, V kartı): "ozet" = dosyalar bölümünün SHA-512'si; yedek açılırken yeniden hesaplanır, tutmazsa (bozulmuş,
//   yarım inmiş) yedek yüklenmez. Özet anahtarsızdır (yedek başka bilgisayara taşınabilsin diye): kasıtlı değişikliğe karşı koruma
//   DEĞİLDİR, değiştiren özeti de yeniden hesaplayabilir. Kasıtlı bozuk içeriğe karşı koruma şudur: geri yüklenen her bölüm
//   yazılmadan önce biçim denetiminden (derinGecerli, ortak ayarda vGecerli) ve açılışta her parçanın, cihazdan gelen tanımla
//   aynı doğrulayıcısından geçer (makroDogrula, tanimDogrula, profilDogrula…); bozuk tanım düşer, çalıştırılmaz. Yedekte sır yoktur.
//   Resimler kendi içerik özetiyle (SHA-256, adres) okunurken ayrıca denetlenir. Sürüm 2 yedeklerin özeti denetlenmezdi;
//   açılırken SHA-512 ile yeniden hesaplanır.
//
// Otomatik yedek: günde bir, sadece bir şey değiştiyse (ozet), son OTO_SAKLA tanesi kalır. Geri yüklemeden önce o anki hal ayrıca
// "once" yedeği olarak alınır (son ONCE_SAKLA), yani geri yükleme de geri alınabilir.
// Geri yükleme: her bölüm biçim denetiminden geçer (ortak ayar komutlar.js vGecerli; derinlik ve tehlikeli adlar), sonra
// yedek-ortak.js'in hazırlık klasörüne yazılır ve program kendini yeniden başlatır; açılışta her parça kendi doğrulamasıyla okur.
// Yetki: yedek almak, listelemek ve geri yüklemek sadece bilgisayarın kendisinden (ws.yerel): yedek program yolları taşır.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { VERI, KOK, PROGRAM_SURUM, ayarlariHemenYaz, ortakAl, kalkanTurleriAyikla } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { vGecerli, derinGecerli } from "./komutlar.js";
import { yedeklenirMi, GERI_YUKLE, ISARET, yenidenBaslat, yenidenBaslatabilir, sifirlamaHazirla, sifirlamaVazgec } from "./yedek-ortak.js";
import { surenCikislar } from "./baglanti-giris.js";
import { yayindaMi } from "./yayin-durumu.js";

import { dilHatasi, T } from "./dil.js";
// Yedekler veri klasörünün yanında durur (%APPDATA%\yongastream\yedekler): "verileri sıfırla" yedekleri silmesin
const KLASOR = path.join(path.dirname(VERI), "yedekler");
const RESIM_KLASOR = path.join(KLASOR, "resimler");
const BICIM = "yongastream-yedek", SURUM = 3;
const OTO_SAKLA = 7, ONCE_SAKLA = 3, HAM_SAKLA = 3;
const CIKIS_SURE = 12000;                      // sıfırlamada platformdan iptal doğrulaması en çok bu kadar beklenir
const UYARILI_GECIKME = 15000;                 // söylenecek bir şey varsa (izin kaldı, bozuk bölüm) yeniden başlamadan önce okunsun
const OTO_ARALIK = 20 * 3600 * 1000;           // günde bir (program her gün aynı saatte açılmasa da)
const DENETIM_ARALIK = 3600 * 1000, ILK_DENETIM = 2 * 60 * 1000;
const EN_BUYUK_GIRDI = 100 * 1024 * 1024, EN_BUYUK_ACIK = 400 * 1024 * 1024, EN_COK_PARCA = 40;
const GOMULU = /^data:(image|audio)\/[a-z0-9.+-]{1,40};base64,/i;
const GOMULU_EN_AZ = 2048;                     // küçük simgeler yerinde kalır
const REF = "yongaresim:", REF_DESEN = /^yongaresim:([0-9a-f]{64})$/, OZET = /^[0-9a-f]{64}$/;
const YEDEK_AD = /^(oto|once)-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.yedek$/;
// Şema sürümü çevirileri: { eskiSurum: (paket) => bir sonraki sürümün paketi }. Biçim değişince buraya bir adım eklenir.
const CEVIRICILER = {
  2: (p) => ({ ...p, surum: 3, ozet: butunluk(p.dosyalar) }), // eski özet SHA-256'ydı ve denetlenmezdi
};

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex"); // resim adresi (içerik özeti)
const butunluk = (dosyalar) => crypto.createHash("sha512").update(JSON.stringify(dosyalar ?? null)).digest("hex");
const iki = (n) => String(n).padStart(2, "0");
function damga(t = new Date()) { return `${t.getFullYear()}${iki(t.getMonth() + 1)}${iki(t.getDate())}-${iki(t.getHours())}${iki(t.getMinutes())}${iki(t.getSeconds())}`; }

// ---------- Resimleri ayırma / yerine koyma ----------
function ayir(x, depo) {
  if (typeof x === "string") {
    if (x.length < GOMULU_EN_AZ || !GOMULU.test(x)) return x;
    const o = sha(x); depo.set(o, x); return REF + o;
  }
  if (Array.isArray(x)) return x.map((y) => ayir(y, depo));
  if (x && typeof x === "object") {
    const n = {};
    for (const [k, v] of Object.entries(x)) if (k !== "__proto__") n[k] = ayir(v, depo);
    return n;
  }
  return x;
}
function birlestir(x, bul, sayac) {
  if (typeof x === "string") {
    const r = REF_DESEN.exec(x); if (!r) return x;
    const s = bul(r[1]); if (s == null) { sayac.eksik++; return ""; }
    return s;
  }
  if (Array.isArray(x)) return x.map((y) => birlestir(y, bul, sayac));
  if (x && typeof x === "object") {
    const n = {};
    for (const [k, v] of Object.entries(x)) if (k !== "__proto__") n[k] = birlestir(v, bul, sayac);
    return n;
  }
  return x;
}

// ---------- Şimdiki veriyi toplama ve paketleme ----------
function veriTopla() {
  try { ayarlariHemenYaz(); } catch { /* bekleyen yoksa önemsiz */ }
  const dosyalar = {}, depo = new Map(), okunamayan = [];
  for (const ad of fs.readdirSync(VERI).filter(yedeklenirMi).sort()) {
    try { dosyalar[ad] = ayir(JSON.parse(fs.readFileSync(path.join(VERI, ad), "utf8")), depo); }
    catch (h) { okunamayan.push(ad); kayit.uyari("[yedek] Okunamayan bölüm yedeğe alınmadı", `${ad}: ${h.message}`); }
  }
  return { dosyalar, depo, okunamayan, ozet: butunluk(dosyalar) };
}
function paketle(t, gomulu) {
  const p = { bicim: BICIM, surum: SURUM, program: PROGRAM_SURUM, tarih: new Date().toISOString(), ozet: t.ozet, dosyalar: t.dosyalar };
  if (gomulu) p.resimler = Object.fromEntries(t.depo); else p.resimRef = [...t.depo.keys()];
  return zlib.gzipSync(Buffer.from(JSON.stringify(p), "utf8"), { level: 9 });
}
const DEGIL = "sunucu.yedek.yedekDegil";
function ac(buf) {
  if (buf.length > EN_BUYUK_GIRDI) throw dilHatasi("sunucu.yedek.dosyaCokBuyukDegil");
  if (buf.length < 3 || buf[0] !== 0x1f || buf[1] !== 0x8b) throw dilHatasi(DEGIL);
  let p;
  try { p = JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: EN_BUYUK_ACIK }).toString("utf8")); } catch { throw dilHatasi(DEGIL); }
  if (!p || typeof p !== "object" || p.bicim !== BICIM || !Number.isInteger(p.surum) || p.surum < 2) throw dilHatasi(DEGIL);
  if (p.surum > SURUM) throw dilHatasi("sunucu.yedek.buYedekPrograminDaha");
  while (p.surum < SURUM) {
    const f = CEVIRICILER[p.surum];
    if (!f) throw dilHatasi("sunucu.yedek.buYedeginSurumuArtik");
    p = f(p);
  }
  if (!p.dosyalar || typeof p.dosyalar !== "object" || Array.isArray(p.dosyalar)) throw dilHatasi(DEGIL);
  const o = butunluk(p.dosyalar);
  if (typeof p.ozet !== "string" || p.ozet.length !== o.length || !crypto.timingSafeEqual(Buffer.from(p.ozet), Buffer.from(o))) throw dilHatasi(DEGIL);
  return p;
}

// ---------- Yedek klasörü ----------
function resimleriSakla(depo) {
  fs.mkdirSync(RESIM_KLASOR, { recursive: true });
  for (const [o, s] of depo) {
    const d = path.join(RESIM_KLASOR, o + ".gz");
    if (fs.existsSync(d)) continue; // aynı resim tekrar yazılmaz
    fs.writeFileSync(d + ".tmp", zlib.gzipSync(Buffer.from(s, "utf8")));
    fs.renameSync(d + ".tmp", d);
  }
}
function resimOku(o) {
  if (!OZET.test(o)) return null;
  try { const s = zlib.gunzipSync(fs.readFileSync(path.join(RESIM_KLASOR, o + ".gz"))).toString("utf8"); return sha(s) === o ? s : null; }
  catch { return null; }
}
function liste() {
  let adlar = [];
  try { adlar = fs.readdirSync(KLASOR); } catch { return []; }
  const l = [];
  for (const ad of adlar) {
    const r = YEDEK_AD.exec(ad); if (!r) continue;
    let boyut = 0; try { boyut = fs.statSync(path.join(KLASOR, ad)).size; } catch { continue; }
    l.push({ id: ad, tur: r[1], zaman: new Date(+r[2], +r[3] - 1, +r[4], +r[5], +r[6], +r[7]).getTime(), boyut });
  }
  return l.sort((a, b) => b.zaman - a.zaman || (a.id < b.id ? 1 : -1));
}
function klasorBoyutu() {
  let n = 0;
  for (const k of [KLASOR, RESIM_KLASOR]) {
    let adlar = []; try { adlar = fs.readdirSync(k); } catch { continue; }
    for (const ad of adlar) { try { const s = fs.statSync(path.join(k, ad)); if (s.isFile()) n += s.size; } catch { /* önemsiz */ } }
  }
  return n;
}
const ozetBellek = new Map(); // yedek adı -> { ozet, resimRef }
function yedekBilgisi(id) {
  if (ozetBellek.has(id)) return ozetBellek.get(id);
  let b = null;
  try { const p = ac(fs.readFileSync(path.join(KLASOR, id))); b = { ozet: p.ozet, resimRef: Array.isArray(p.resimRef) ? p.resimRef : [] }; } catch { /* bozuk */ }
  ozetBellek.set(id, b);
  return b;
}
// Fazla yedekleri ve hiçbir yedeğin kullanmadığı resimleri siler
function temizle() {
  const l = liste(), sayac = { oto: 0, once: 0 }, kalan = [];
  for (const y of l) {
    if (++sayac[y.tur] > (y.tur === "oto" ? OTO_SAKLA : ONCE_SAKLA)) {
      try { fs.unlinkSync(path.join(KLASOR, y.id)); ozetBellek.delete(y.id); } catch { /* önemsiz */ }
    } else kalan.push(y);
  }
  const kullanilan = new Set();
  for (const y of kalan) {
    const b = yedekBilgisi(y.id);
    if (!b) return; // okunamayan yedek varken resim silinmez (ihtiyatlı)
    b.resimRef.forEach((o) => kullanilan.add(o));
  }
  let adlar = []; try { adlar = fs.readdirSync(RESIM_KLASOR); } catch { return; }
  for (const ad of adlar) {
    const o = ad.replace(/\.gz(\.tmp)?$/, "");
    if (!kullanilan.has(o)) try { fs.unlinkSync(path.join(RESIM_KLASOR, ad)); } catch { /* önemsiz */ }
  }
}
function yedekYaz(tur, t) {
  fs.mkdirSync(KLASOR, { recursive: true });
  resimleriSakla(t.depo);
  let ad = `${tur}-${damga()}.yedek`; // dil-tr
  if (fs.existsSync(path.join(KLASOR, ad))) { const s = new Date(Date.now() + 1000); ad = `${tur}-${damga(s)}.yedek`; } // dil-tr
  const d = path.join(KLASOR, ad);
  fs.writeFileSync(d + ".tmp", paketle(t, false));
  fs.renameSync(d + ".tmp", d);
  ozetBellek.set(ad, { ozet: t.ozet, resimRef: [...t.depo.keys()] });
  temizle();
  return ad;
}

// Sıfırlamadan önce okunamayan (bozuk) bölümler: dosyanın ve varsa .eski kopyasının ham hâli yedekler/bozuk-<tarih>/ klasörüne alınır ve geri
// okunup karşılaştırılır. Biri bile alınamazsa atar (sıfırlama durur). Adlar veriTopla'dan gelir: HARIC dosyalar (sırlar, cihazlar) buraya girmez.
// Son HAM_SAKLA klasör kalır. Bu kopyalar Yedek listesinde görünmez: bozuk içerik geri yüklenemez, sadece elle kurtarma içindir.
const HAM_AD = /^bozuk-\d{8}-\d{6}$/;
function hamKopyala(adlar) {
  let ad = "bozuk-" + damga();
  if (fs.existsSync(path.join(KLASOR, ad))) ad = "bozuk-" + damga(new Date(Date.now() + 1000));
  const k = path.join(KLASOR, ad);
  fs.mkdirSync(k, { recursive: true });
  try {
    for (const a of adlar) for (const dosya of [a, a.replace(/\.json$/, ".eski.json")]) {
      let ham;
      try { ham = fs.readFileSync(path.join(VERI, dosya)); } catch (h) { if (dosya !== a && h.code === "ENOENT") continue; throw h; }
      fs.writeFileSync(path.join(k, dosya), ham);
      if (!fs.readFileSync(path.join(k, dosya)).equals(ham)) throw new Error(dosya + ": kopya aynı değil"); // dil-tr
    }
  } catch (h) { fs.rmSync(k, { recursive: true, force: true }); throw h; }
  for (const x of fs.readdirSync(KLASOR).filter((x) => HAM_AD.test(x) && x !== ad).sort().reverse().slice(HAM_SAKLA - 1)) {
    try { fs.rmSync(path.join(KLASOR, x), { recursive: true, force: true }); } catch { /* önemsiz */ }
  }
  return ad;
}

// ---------- Geri yükleme ----------
// bul(özet) → resmin kendisi | null. Döner: { eksik: bulunamayan resim sayısı }
function geriYuklemeHazirla(p, bul) {
  const yaz = {}, sayac = { eksik: 0 };
  for (const [ad, icerik] of Object.entries(p.dosyalar)) {
    if (!yedeklenirMi(ad)) { kayit.uyari("[yedek] Yedekte tanınmayan bölüm atlandı", String(ad).slice(0, 60)); continue; }
    if (!icerik || typeof icerik !== "object" || Array.isArray(icerik) || !derinGecerli(icerik, 0)) throw dilHatasi("sunucu.yedek.yedektekiBolumuBozukGeri", { ad: ad });
    yaz[ad] = birlestir(icerik, bul, sayac);
  }
  const ortak = yaz["ayarlar.json"];
  if (ortak) kalkanTurleriAyikla(ortak.V); // eski yedekteki Deneme sayfası (karar 13.12) doğrulamadan önce ayıklanır
  if (!ortak || !vGecerli(ortak.V)) throw dilHatasi("sunucu.yedek.yedektekiPanelAyarlariBozuk");
  // Ayar sürümü ileri alınır: açık sayfalar eski sürümün üstüne yazamaz, yeniden bağlanınca yüklenen hali alır
  ortak.surum = Math.max(Number(ortak.surum) || 0, (ortakAl().surum || 0) + 1);
  ortak.degistiren = "Yedek"; ortak.zaman = new Date().toISOString();

  // Şimdiki hal önce yedeklenir: geri yükleme de geri alınabilsin
  try { yedekYaz("once", veriTopla()); }
  catch (h) { throw dilHatasi("sunucu.yedek.simdikiAyarlarYedeklenemediGeri", { h: h.message }); }

  const k = path.join(VERI, GERI_YUKLE);
  fs.rmSync(k, { recursive: true, force: true });
  fs.mkdirSync(k, { recursive: true });
  for (const [ad, icerik] of Object.entries(yaz)) fs.writeFileSync(path.join(k, ad), JSON.stringify(icerik));
  // Yedekte olmayan bölüm, yedek alındığında boştu: o da boşalır (her şey yedekteki gibi olur)
  const sil = fs.readdirSync(VERI).filter((a) => yedeklenirMi(a) && !Object.hasOwn(yaz, a));
  fs.writeFileSync(path.join(k, ISARET), JSON.stringify({ yaz: Object.keys(yaz), sil, tarih: new Date().toISOString() }));
  return sayac;
}

// Sıfırlamadan önce bağlı platform hesapları: bağlantı merkezinin kendi "Bağlantıyı kes" yolu, isteyen bilgisayarın yetkisiyle (cevaplar
// ekrana değil buraya gelir). Döner: izni platformda bitirildiği doğrulanamayan platformların adları. Süre sınırlıdır; hiç atmaz.
async function hesaplariKes(ws, baglantilar) {
  if (!baglantilar) { kayit.uyari("[yedek] Bağlantılar bölümü çalışmıyor: hesapların izni platformda bitirilemedi"); return []; }
  let liste = [];
  const ic = Object.create(ws, { send: { value: (s) => { const m = JSON.parse(s); if (m.tip === "baglantilar") liste = m.liste; } } });
  const sinirli = (is) => new Promise((coz) => { is.then(coz, () => coz(false)); setTimeout(() => coz(false), CIKIS_SURE); });
  try {
    const onceki = Promise.all([...surenCikislar].map(sinirli)); // az önce elle kesilen hesabın isteği de yarım kalmasın
    baglantilar.mesaj(ic, { tip: "baglantiIste" });
    const isler = [];
    for (const b of liste.filter((x) => x.giris && x.giris.durum !== "yok")) {
      const eski = new Set(surenCikislar);
      baglantilar.mesaj(ic, { tip: "baglantiCikis", id: b.id });
      for (const is of surenCikislar) if (!eski.has(is)) isler.push(sinirli(is).then((tamam) => (tamam ? "" : b.ad)));
    }
    const adlar = await Promise.all(isler);
    await onceki;
    return adlar.filter(Boolean);
  } catch (h) { kayit.hata("[yedek] Sıfırlamadan önce hesaplar kesilemedi", h && h.message); return []; }
}

export function yedekKur({ P = {} } = {}) {
  const TIPLER = ["yedekDurum", "yedekIndir", "yedekYukle", "yedekGeriDon", "verileriSifirla"];
  let mesgul = false, sonDenetim = 0;

  function durumMesaji() {
    return { tip: "yedekDurum", liste: liste().map((y) => ({ id: y.id, tur: y.tur, zaman: y.zaman, boyut: y.boyut })),
      toplam: klasorBoyutu(), yenidenBaslar: yenidenBaslatabilir() };
  }
  // Bilgisayardaki bütün pencereler aynı listeyi görür
  function yerellereDurum() { const m = durumMesaji(); for (const w of wss.clients) if (w.yetkili && w.yerel && w.rol !== "ekran") gonder(w, m); }

  function otoDenetle() {
    if (mesgul || Date.now() - sonDenetim < OTO_ARALIK) return;
    const son = liste().find((y) => y.tur === "oto");
    if (son && Date.now() - son.zaman < OTO_ARALIK) { sonDenetim = son.zaman; return; }
    const t = veriTopla();
    sonDenetim = Date.now();
    if (!Object.keys(t.dosyalar).length) return;
    const b = son ? yedekBilgisi(son.id) : null;
    if (b && b.ozet === t.ozet) return; // değişiklik yok: yeni yedek alınmaz
    const ad = yedekYaz("oto", t);
    kayit.bilgi("[yedek] Otomatik yedek alındı", ad);
    yerellereDurum();
  }
  const otoKorumali = korumali("yedek", otoDenetle);
  setTimeout(otoKorumali, ILK_DENETIM).unref?.();
  setInterval(otoKorumali, DENETIM_ARALIK).unref?.();

  // İkisi de programı yeniden başlatır: yayın sürerken çoklu yayını keser, o yüzden burada reddedilir (pencereye güvenilmez; kart YD E3)
  const yayindaysaRed = () => { if (yayindaMi()) throw dilHatasi("sunucu.yedek.yayindasin"); };
  function geriYukle(ws, p, bul, nereden) {
    yayindaysaRed();
    if (mesgul) throw dilHatasi("sunucu.yedek.birGeriYuklemeZaten");
    mesgul = true;
    let s;
    try { s = geriYuklemeHazirla(p, bul); } finally { mesgul = false; }
    const yeniden = yenidenBaslat();
    mesgul = yeniden; // yeniden başlarken ikinci bir geri yükleme başlamasın
    kayit.bilgi("[yedek] Geri yükleme hazırlandı (" + nereden + ")", (p.tarih || "") + (s.eksik ? `, ${s.eksik} resim bulunamadı` : "") + (yeniden ? ", program yeniden başlıyor" : ", program kapatılıp açılınca uygulanacak"));
    gonder(ws, { tip: "yedekSonuc", ok: true, yeniden, eksik: s.eksik });
    yerellereDurum();
  }

  // Verileri sıfırla (gold 13; uygulama açılışta, yedek-ortak.js): önce şimdiki hâl yedeklenir (Yedek listesinde "geri yüklemeden
  // önce" olarak görünür, oradan geri dönülür). Yeniden başlatılamıyorsa ya da yedek alınamazsa sıfırlanmaz; okunamayan
  // bölüm açılışta kendiliğinden düzelmez (veri-dosyasi.js), o yüzden kilitlemez: ham kopyası alınır, o da alınamazsa sıfırlanmaz;
  // bu denetimler hesaplar kesilmeden önce yapılır (KU): duran sıfırlama hiçbir şeyi değiştirmez.
  function sifirla(ws) {
    yayindaysaRed();
    if (mesgul) throw dilHatasi("sunucu.yedek.birGeriYuklemeZaten");
    if (!yenidenBaslatabilir()) throw dilHatasi("sunucu.yedek.sifirlamaYenidenBaslatilamaz");
    const t = veriTopla();
    let ad, ham = "";
    if (t.okunamayan.length) {
      try { ham = hamKopyala(t.okunamayan); }
      catch (h) { kayit.hata("[yedek] Okunamayan bölümün ham kopyası alınamadı, sıfırlanmadı", h.message); throw dilHatasi("sunucu.yedek.sifirlamaBolumOkunamadi"); }
    }
    try { ad = yedekYaz("once", t); } catch (h) { throw dilHatasi("sunucu.yedek.simdikiAyarlarYedeklenemediSifir", { h: h.message }); }
    sifirlamaHazirla(VERI);
    mesgul = true; // program yeniden başlayana kadar ikinci bir istek başlamasın
    hesaplariKes(ws, P.baglantilar).then((izinKaldi) => {
      yenidenBaslat(izinKaldi.length || ham ? UYARILI_GECIKME : undefined, () => { mesgul = false; sifirlamaVazgec(VERI); });
      kayit.uyari("[yedek] Verileri sıfırlama hazırlandı", `önce yedek: ${ad}${ham ? `, okunamayan bölümün ham kopyası: ${ham}` : ""}, program yeniden başlıyor`);
      gonder(ws, { tip: "sifirlaSonuc", ok: true, yeniden: true, izinKaldi, hamKopya: !!ham });
      yerellereDurum();
    }).catch((h) => kayit.hata("[yedek] Sıfırlama sonucu bildirilemedi", h && h.message));
  }

  function mesaj(ws, m) {
    if (!ws.yerel) {
      kayit.uyari("[yedek] Bilgisayar dışından gelen yedek isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`);
      return gonder(ws, { tip: "yedekSonuc", ok: false, hata: T(ws, "sunucu.yedek.c.sadeceBilgisayar") });
    }
    try {
      if (m.tip === "yedekDurum") return gonder(ws, durumMesaji());
      if (m.tip === "yedekIndir") {
        const buf = paketle(veriTopla(), true);
        return gonder(ws, { tip: "yedekDosya", ad: `yongastream-yedek-${damga().slice(0, 8)}.yedek`, veri: buf.toString("base64") }); // dil-tr
      }
      if (m.tip === "yedekYukle") {
        // Büyük dosya parça parça gelir (WebSocket mesaj sınırı): { parca, toplam, veri: base64 parçası }
        const parca = Number(m.parca), toplam = Number(m.toplam);
        if (!Number.isInteger(toplam) || toplam < 1 || toplam > EN_COK_PARCA || !Number.isInteger(parca) || parca < 0 || parca >= toplam || typeof m.veri !== "string") throw dilHatasi(DEGIL);
        if (parca === 0) ws.yedekParcalar = [];
        if (!Array.isArray(ws.yedekParcalar) || ws.yedekParcalar.length !== parca) { ws.yedekParcalar = null; throw dilHatasi("sunucu.yedek.dosyaEksikGeldi"); }
        ws.yedekParcalar.push(m.veri);
        if (ws.yedekParcalar.reduce((n, s) => n + s.length, 0) > EN_BUYUK_GIRDI * 1.4) { ws.yedekParcalar = null; throw dilHatasi("sunucu.yedek.dosyaCokBuyuk2"); }
        if (parca < toplam - 1) return;
        const buf = Buffer.from(ws.yedekParcalar.join(""), "base64"); ws.yedekParcalar = null;
        const p = ac(buf);
        const r = p.resimler && typeof p.resimler === "object" ? p.resimler : {};
        return geriYukle(ws, p, (o) => (Object.hasOwn(r, o) && typeof r[o] === "string" && sha(r[o]) === o ? r[o] : null), "dosyadan");
      }
      if (m.tip === "verileriSifirla") return sifirla(ws);
      if (m.tip === "yedekGeriDon") {
        const id = String(m.id || "");
        if (!YEDEK_AD.test(id) || !fs.existsSync(path.join(KLASOR, id))) throw dilHatasi("sunucu.yedek.buYedekArtikYok");
        const p = ac(fs.readFileSync(path.join(KLASOR, id)));
        return geriYukle(ws, p, resimOku, id);
      }
    } catch (h) {
      if (!h || h.code) kayit.hata("[yedek] İşlem yapılamadı", h && h.message); // dosya/disk hatası kayda; biçim hatası sadece kullanıcıya
      gonder(ws, { tip: "yedekSonuc", ok: false, hata: h && h.message ? String(h.message).slice(0, 200) : "Yapılamadı" });
    }
  }

  // Test botu (dene.js): kaç yedek var, sonuncusu ne zaman, klasör yazılabilir mi (yazmadan; klasör yoksa üst klasöre bakılır)
  function ozet() {
    const l = liste();
    let yazilabilir = false;
    try { fs.accessSync(fs.existsSync(KLASOR) ? KLASOR : path.dirname(KLASOR), fs.constants.W_OK); yazilabilir = true; } catch { /* yazılamaz */ }
    return { sayi: l.length, son: l.length ? l[0].zaman : 0, yazilabilir };
  }
  return { TIPLER, mesaj, ozet };
}
