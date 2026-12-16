// Makro parçası: makro tanımları, girişler (şimdilik panel düğmesi) ve çalıştırma.
//
// Katmanlar:
//   GİRİŞ  → "şu kimlikli makro tetiklendi" der. Şimdilik tek giriş: telefondaki/bilgisayardaki makro düğmesi (komutlar.js → girdi()).
//            İleride tekerlek ve USB donanım da aynı girdi() işlevini çağırır; işlem tarafına dokunmaz.
//   MAKRO  → bilgisayardaki tanım (bu dosya): adı ve adım listesi. Ne yapılacağına SADECE burada, bu tanıma bakılarak karar verilir.
//   İŞLEM  → islemler.js'teki sabit liste (tuş, medya tuşu, program/dosya/site açma, metin). Windows'a özel kısım sistem-windows.js.
//   Sıralı çalıştırma otomasyonlarla aynı motordadır (adim-motoru.js).
//
// Güvenlik (sunucuda; arayüzdeki kontroller sadece görünüş içindir):
//   - Tanımlar ortak ayardan (ayarlar.json) ayrı dosyadadır: veri/makrolar.json. Bu dosyaya sadece bilgisayarın kendisinden (ws.yerel)
//     gelen bağlantı yazabilir; telefondan gelen yazma isteği reddedilir ve kayda yazılır. Tanımlar telefona gönderilmez.
//   - Telefonun mesajında ne yapılacağı yazmaz, sadece makronun kimliği vardır.
//   - Makro sadece şifreli bağlantıdan ya da bilgisayarın kendisinden tetiklenir; şifresiz ağ bağlantısından gelen makro komutu reddedilir.
//     Tek istisna "Hepsini durdur": bir şey çalıştırmaz, sadece durdurur.
//   - Her makronun sonunda, durdurulunca ve tetikleyen bağlantı kopunca basılı tuşlar bırakılır. Toplam süre sınırlıdır.
//   - Ses işlemlerinin durumu (seviye, sessiz, seçili çıkış) saniyede bir okunur ve bütün cihazlara yayılır; telefona sadece
//     düğmelere bağlı değerler gider, bilgisayardaki aygıt ve program listeleri sadece bilgisayardaki sayfaya gider.
//   - TEKERLEK ve KAYDIRICI (aşama 3) ikinci bir giriş türüdür: tanımı (sağa/yukarı adımda ne, sola/aşağı adımda ne, hassasiyet) yine
//     sadece bu dosyada, makrolar.json'un "kontroller" listesinde durur. Telefon sadece "şu kontrol şu yöne N adım döndü" der.
//     Her yöne sadece klavye kısayolu ya da fare tekerleği bağlanabilir (islemler.js → kontrolIslemDogrula). Adımlar adım motorundan
//     geçmez ("aynı anda 3 makro" sınırını tüketmez), mesaj gelir gelmez çalışır; kuyruk tutulmaz. Sınırlar bağlantı başınadır: mesaj
//     başına EN_COK_MESAJ_ADIM, saniyede EN_COK_SANIYE_ADIM; aşan adımlar atılır. Her mesajdan sonra basılı tuş bırakılır.
//     Telefona sadece kimlik → tür, hassasiyet ve "bu yön akıcı mı" işareti gider (kontrolOzet); tuş ya da işlem bilgisi gitmez.
//     SES (O4): bir yöne Windows ana sesi, uygulama sesi ya da OBS ses kaynağı da bağlanabilir (artır / azalt, adım sınırlı). Kaydırıcının
//     "ses seviyesi" modunda (tanımda "seviye") yön işlemi yoktur: telefon parmağın konumunu (0…1000) yollar, o konum ses seviyesi olur.
//     Ses adımları seyreltilir (kontrol-ses.js); öndeki program ve basılı tuş kontrolleri sese gerekmez. Seviye modundaki kaydırıcının
//     şu anki seviyesi ses yoklamasıyla bütün cihazlara gider (makroSes → kontrol), böylece her cihazda aynı yerde durur.
//     AKICI FARE TEKERLEĞİ: "akici" işaretli fare tekerleğinde telefon adım yerine adımın yüzde birini (parca) ≈20 ms'de bir yollar;
//     sunucu bunu çentik birimine (120'nin parçası) çevirir, AKICI_EN_AZ birim birikince (dokunmatik.js akiciBirikim) tek tekerlek olayı gönderir. Sınır aynı
//     sayaçtan düşer (saniyede EN_COK_SANIYE_ADIM adım karşılığı), yani saniyedeki toplam kaydırma çentikli modu aşamaz; ayrıca
//     saniyede en çok EN_COK_SANIYE_AKICI_MESAJ mesaj işlenir.
//   - DOKUNMATİK YÜZEY (3.2d) kontrol listesinde tur "dokunmatik" (ad, hız, ivme, kaydırma). Mesajı ayrı tiptir ("dokunmatik");
//     şifreli/yerel kontrolü, sınırlar, basılı tuşun bırakılması (kopma, sayfa gizlenince, "Hepsini durdur", süre) dokunmatik.js'te.
//   - KLAVYE (iş kartı E; tam ekran dokunmatik yüzey panelinin klavye düğmesi): mesajı ayrı tiptir ("klavye"); izin (E2: bilgisayar,
//     Sahip ve bilgisayarın izin verdiği Normal cihaz; roller.js klavyeKullanabilir), sabit tuş listesi, yazı/hız sınırları, değiştiricilerin bırakılması ve "yazı hiçbir yere yazılmaz" kuralı klavye.js'te.
//   - "Sadece şu program öndeyken çalış" (sadeceProgram, dosya adı: photoshop.exe) aşama 4a'dan beri uygulanır: makro tetiklenince
//     öndeki program okunur; o program değilse makro çalışmaz, telefona kısa hata gider (öndeki programın adı gönderilmez).
//   - Makronun ilk işlemi tuş/metin/fare tekerleğiyse ve öndeki program yönetici olarak çalışıyorsa makro başlamaz: Windows
//     o pencereye tuş gönderilmesine izin vermez (sessizce kaybolurdu). Tekerlek/kaydırıcıda da aynı kontrol yapılır.
//   - Oyun uyarısı (aşama 4b): makro basılınca öndeki program o an bir kez okunur; bilinen bir oyunsa (oyunlar.js) cevaba sadece
//     "oyun: true" eklenir. Engelleme yok; program adı telefona gitmez.
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir, yeniYol } from "./roller.js";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder, yayinla } from "./yayin.js";
import { motorKur } from "./adim-motoru.js";
import { adimDogrula, adimCalistir, yeniKomutDosyasiYok, obsSesBagla, sesCalinabilir, kontrolIslemDogrula, kontrolIslemCalistir, kontrolAkiciMi, kontrolAkiciCalistir, TEKERLEK_BIRIM, dokunmatikIslem, klavyeIslem, kontrolSesMi, kontrolSeviyeDogrula, vmDurumAl, vmDbdenKonum } from "./islemler.js";
import { kontrolSesKur, obsDbdenKonum } from "./kontrol-ses.js";
import { sistemDurumu, sistemAl, hepsiniBirak, fareBirak, imlecSuruklemeBitir, sesDurumuOku, ondekiOku } from "./sistem.js";
import { akiciBirikim, dokunmatikKur, dokunmatikAyarDogrula, dokunmatikVarsayilan, DOKUNMATIK_VARSAYILAN, EN_COK_SANIYE_ADIM } from "./dokunmatik.js";
import { klavyeKur } from "./klavye.js";
import { korumali } from "./parca.js";
import { oyunMu } from "./oyunlar.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
import { exeAdiAl, KENDI_EXE } from "./program-yolu.js";
const DOSYA = path.join(VERI, "makrolar.json");
const ESKI = path.join(VERI, "makrolar.eski.json");
const BICIM = 1; // dosya biçiminin sürümü (ileride yapı değişirse eski dosya çevrilir). "kontroller" listesi ek alandır:
                 // olmayan (eski) dosyada boş liste sayılır, biçim numarası değişmez.
const EN_COK_MAKRO = 300, EN_COK_ADIM = 30, EN_COK_SURE = 2 * 60 * 1000, EN_COK_AYNI_ANDA = 3;
// Tekerlek / kaydırıcı: hassasiyet = bir adım için kaç derece (tekerlek) ya da kaç piksel (kaydırıcı)
// (saniyedeki adım sınırı EN_COK_SANIYE_ADIM ve akıcı tekerlek birikimi dokunmatik.js'te: dokunmatik yüzey kaydırması da kullanır)
const EN_COK_KONTROL = 100, EN_COK_MESAJ_ADIM = 20;
// Akıcı tekerlek: mesaj sıklığı sınırı (telefon 20 ms'de bir yollar → saniyede 50)
const EN_COK_SANIYE_AKICI_MESAJ = 70;
// dokunmatik: dokunmatik yüzey (3.2d); hassasiyet ve yön işlemi yok, hız/ivme/kaydırma var (dokunmatik.js)
const KONTROL_TURU = { tekerlek: { en: 10, enCok: 180, varsayilan: 30 }, kaydirici: { en: 8, enCok: 150, varsayilan: 24 }, dokunmatik: {} };

function makroDogrula(m, i) {
  if (!m || typeof m !== "object") throw new Error((i + 1) + ". makro bozuk");
  const id = String(m.id || "");
  if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) throw new Error((i + 1) + ". makronun kimliği geçersiz");
  const ad = String(m.ad || "").trim().slice(0, 40);
  if (!ad) throw new Error((i + 1) + ". makronun adı yok");
  const ham = Array.isArray(m.adimlar) ? m.adimlar : [];
  if (!ham.length) throw dilHatasi("sunucu.makro.icindeIslemYok", { ad: ad });
  if (ham.length > EN_COK_ADIM) throw dilHatasi("sunucu.makro.icindeEnFazlaAdim", { ad: ad, EN_COK_ADIM: EN_COK_ADIM });
  const adimlar = ham.map((a, j) => {
    try { return adimDogrula(a); } catch (h) { throw dilHatasi("sunucu.makro.adim", { ad: ad, j: (j + 1), h: h.message }); }
  });
  return { id, ad, adimlar, sadeceProgram: programAdi(m.sadeceProgram) };
}
// "Sadece şu program öndeyken": sadece dosya adı (yol verilse de), küçük harf; geçersizse boş (şart yok)
const programAdi = exeAdiAl; // program-yolu.js
const TUS_ISLEMI = { tus: 1, metin: 1, fareTekerlek: 1 };
// Öndeki program yönetici olarak çalışıyorsa tuş gitmez: önceden anlaşılır hata (pencerenin adı söylenmez)
const YONETICI_HATA = "sunucu.makro.oncekiYonetici"; // dil anahtarı

// Tekerlek / kaydırıcı tanımı. arti: sağa (tekerlek) ya da yukarı/sağa (kaydırıcı) bir adımda yapılacak işlem; eksi: tersi.
// Bir yön boş (null) olabilir; ikisi birden boş olamaz.
function kontrolDogrula(k, i) {
  if (!k || typeof k !== "object") throw new Error((i + 1) + ". kontrol bozuk");
  const id = String(k.id || "");
  if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) throw new Error((i + 1) + ". kontrolün kimliği geçersiz");
  const ad = String(k.ad || "").trim().slice(0, 40);
  if (!ad) throw new Error((i + 1) + ". kontrolün adı yok");
  const t = Object.prototype.hasOwnProperty.call(KONTROL_TURU, k.tur) ? KONTROL_TURU[k.tur] : null;
  if (!t) throw dilHatasi("sunucu.makro.bilinmeyenKontrolTuru", { ad: ad });
  if (k.tur === "dokunmatik") return { id, ad, tur: k.tur, ...dokunmatikAyarDogrula(k) };
  const h = Math.round(Number(k.hassasiyet));
  const yon = (a, yonAd) => {
    if (a == null) return null;
    try { return kontrolIslemDogrula(a); } catch (x) { throw new Error("“" + ad + "”, " + yonAd + ": " + x.message); }
  };
  const hassasiyet = Number.isFinite(h) ? Math.max(t.en, Math.min(t.enCok, h)) : t.varsayilan;
  // Kaydırıcının ses seviyesi modu: konum → seviye; yön işlemi yok
  if (k.tur === "kaydirici" && k.seviye != null) {
    try { return { id, ad, tur: k.tur, hassasiyet, arti: null, eksi: null, seviye: kontrolSeviyeDogrula(k.seviye) }; }
    catch (x) { throw new Error("“" + ad + "”, ses seviyesi: " + x.message); }
  }
  const arti = yon(k.arti, k.tur === "tekerlek" ? "sağa" : "yukarı"), eksi = yon(k.eksi, k.tur === "tekerlek" ? "sola" : "aşağı");
  if (!arti && !eksi) throw dilHatasi("sunucu.makro.icinHicbirYoneIslem", { ad: ad });
  const x = { id, ad, tur: k.tur, hassasiyet, arti, eksi };
  // Tekerleğin "Ortasına basınca" işi (isteğe bağlı; Z8 madde 21): eski tanımda alan yoktur, aynen geçer
  if (k.tur === "tekerlek" && k.orta != null) x.orta = ortaDogrula(k.orta, ad);
  return x;
}
// Ortaya basınca: sadece klavye kısayolu (sabit işlem listesinden, adimDogrula) ya da makro kimliği; serbest komut yok
function ortaDogrula(o, ad) {
  const gecersiz = () => dilHatasi("sunucu.makro.ortaGecersiz", { ad: ad });
  if (!o || typeof o !== "object") throw gecersiz();
  if (o.tur === "makro") {
    const id = String(o.id || "");
    if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) throw gecersiz();
    return { tur: "makro", id };
  }
  if (o.tur !== "tus") throw gecersiz();
  try { return adimDogrula(o); } catch (h) { throw new Error("“" + ad + "”: " + h.message); }
}
function kontrolListesiDogrula(ham) {
  if (ham.length > EN_COK_KONTROL) throw dilHatasi("sunucu.makro.enFazlaTekerlekKaydirici", { EN_COK_KONTROL: EN_COK_KONTROL });
  const l = ham.map(kontrolDogrula);
  if (new Set(l.map((x) => x.id)).size !== l.length) throw dilHatasi("sunucu.makro.ayniKimlikliIkiKontrol");
  return l;
}

function oku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !Array.isArray(o.liste)) throw dilHatasi("sunucu.makro.dosyaninIciBeklenenBicimde");
  // Diskteki tanım da süzülür: elle bozulmuş bir adım çalıştırılmaz, sadece o makro düşer
  const liste = [];
  o.liste.slice(0, EN_COK_MAKRO).forEach((m, i) => {
    try { liste.push(makroDogrula(m, i)); } catch (h) { kayit.uyari("[makro] Bozuk makro yok sayıldı", h.message); }
  });
  const kontroller = [];
  (Array.isArray(o.kontroller) ? o.kontroller : []).slice(0, EN_COK_KONTROL).forEach((k, i) => {
    try { const x = kontrolDogrula(k, i); if (!kontroller.some((y) => y.id === x.id)) kontroller.push(x); }
    catch (h) { kayit.uyari("[makro] Bozuk tekerlek/kaydırıcı yok sayıldı", h.message); }
  });
  return { bicim: BICIM, surum: Number(o.surum) || 0, liste, kontroller };
}

export function makroKur({ obs, P } = {}) {
  // Ses efekti işlemi (islemler.js sesCal/sesDurdur) OBS'e buradan bağlanır
  if (obs) obsSesBagla({ cal: (yol, ses) => obs.sesEfektiCal(yol, ses), durdur: () => obs.sesEfektiDurdur(), bagli: () => obs.bagli });
  let veri = { bicim: BICIM, surum: 0, liste: [], kontroller: [] };
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "makro", oku,
    geriYazi: "Makrolar yedekten geri yüklendi", bosYazi: "makrolar boş başlıyor" });
  if (dosya.veri) veri = dosya.veri;

  function yaz() { dosya.yaz(veri); }

  // ---------- Durum: bütün cihazlarda aynı anda ----------
  // son: makro kimliği -> { durum: "tamam" | "durdu" | "hata", hata, zaman }. Düğmeler "hata"yı bir sonraki çalışmaya kadar gösterir.
  const son = new Map();
  function durumMesaji() {
    return { tip: "makroDurum", calisan: [...motor.calisan].map(([id, c]) => ({ id, adim: c.adim, toplam: c.toplam })),
      son: Object.fromEntries(son), sistem: sistemDurumu() };
  }
  function durumBildir(ws) { if (ws) gonder(ws, durumMesaji()); else yayinla(durumMesaji()); }
  // Tanımların kendisi (yollar, metinler) sadece bilgisayardaki sayfaya gider
  function tanimMesaji() { return { tip: "makrolar", liste: veri.liste, kontroller: veri.kontroller, surum: veri.surum }; }
  function tanimlariYerellereGonder() { for (const w of wss.clients) if (w.yetkili && tanimYazabilir(w)) gonder(w, tanimMesaji()); }
  // Tekerlek / kaydırıcı özeti: bütün cihazlara. Sadece kimlik → tür ve hassasiyet (adımı telefon hesaplar); işlem bilgisi yok.
  function kontrolOzetMesaji() {
    const liste = {};
    for (const k of veri.kontroller) liste[k.id] = k.tur === "dokunmatik" ? { tur: k.tur }
      : k.seviye ? { tur: k.tur, mutlak: true }
      : { tur: k.tur, hassasiyet: k.hassasiyet, akici: { arti: kontrolAkiciMi(k.arti), eksi: kontrolAkiciMi(k.eksi) }, ...(k.orta ? { orta: true } : {}) };
    if (!liste[DOKUNMATIK_VARSAYILAN]) liste[DOKUNMATIK_VARSAYILAN] = { tur: "dokunmatik" }; // hazır dokunmatik yüzey her zaman var
    return { tip: "kontrolOzet", liste };
  }

  const motor = motorKur({
    ad: "makro", enCokAdim: EN_COK_ADIM, enCokSure: EN_COK_SURE, sureYazi: "2 dakikalık", enCokAyniAnda: EN_COK_AYNI_ANDA,
    adimCalistir,
    degisti: () => durumBildir(),
    bitti(id, c, hata) {
      hepsiniBirak(); // her makronun sonunda basılı tuş kalmasın
      if (hata) {
        son.set(id, { durum: "hata", hata: hata.message, zaman: Date.now() });
        kayit.hata("[makro] Makro durdu", `${c.ad}, ${c.adim}. adım: ${hata.message}`);
      } else {
        son.set(id, { durum: c.iptal ? "durdu" : "tamam", hata: "", zaman: Date.now() });
        kayit.bilgi(c.iptal ? "Makro durduruldu" : "Makro tamamlandı", c.ad);
      }
      if (son.size > EN_COK_MAKRO) son.delete(son.keys().next().value);
      const b = bekleyen.get(id); bekleyen.delete(id);
      if (b) b.forEach((f) => f(hata));
      durumBildir();
      sesYokla(); // ses düğmesi hemen yeni durumu göstersin (yoklamayı beklemeden)
    },
  });

  function sifreliMi(ws) { return ws.yerel || ws.sifreli; }

  // ---------- GİRİŞ: makro düğmesine basıldı ----------
  // Çalışmıyorsa başlatır, çalışıyorsa durdurur. Dönen değer telefona giden cevaba eklenir.
  function girdi(ws, makroId) {
    if (!sifreliMi(ws)) {
      kayit.uyari("Şifresiz bağlantıdan gelen makro komutu reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      throw dilHatasi("sunucu.makro.makrolarSadeceSifreliBaglantidan");
    }
    const id = String(makroId || "");
    // Kilitli cihaz (karar 15.12): tekerleğin ortasına ya da akıllı tekerleğin düğmesine bağlı makro da ancak o makronun düğmesi
    // kilitli sayfada varsa çalışır. Kural tek yerde (yonetici.js kilitDenetle); kilitsiz cihazda ve bilgisayarda sonuç hep serbest.
    const red = P && P.yonetici ? P.yonetici.kilitDenetle(ws, { tip: "komut", tur: "makro", veri: { id } }) : null;
    if (red) throw new Error(red);
    if (motor.durdur(id)) return { durdu: true };
    const { c, o } = denetleBaslat(id, { ws }, "sunucu.makro.dugmeMakrosuYok");
    kayit.bilgi("Makro başladı", `${c.ad} (${ws.cihaz.ad})`);
    // Oyun uyarısı (aşama 4b): öndeki program bilinen bir oyunsa telefona sadece "oyun: true" gider (adı gitmez). Engelleme yok.
    return o && oyunMu(o.exe) ? { basladi: true, oyun: true } : { basladi: true };
  }
  // Düğmeyle ve otomasyonla başlatmanın ortak denetimleri; başlamazsa hata verir
  function denetleBaslat(id, ek, yokHata) { // yokHata: dil anahtarı
    const tanim = veri.liste.find((m) => m.id === id);
    if (!tanim) throw dilHatasi(yokHata);
    // Öndeki program şartı ve yönetici kontrolü (öndeki program sadece burada, o an bir kez okunur)
    const ilk = tanim.adimlar.find((a) => a.tur !== "bekle");
    const o = ondekiOku(); // o an bir kez (sürekli yoklama yok); okunamazsa null
    if (tanim.sadeceProgram && (!o || o.exe !== tanim.sadeceProgram)) throw dilHatasi("sunucu.makro.buMakroSadeceBelirlenen");
    if (o && o.yonetici && ilk && TUS_ISLEMI[ilk.tur]) throw dilHatasi(YONETICI_HATA);
    // Ses efekti: OBS bağlı değilse ya da dosya yoksa makro hiç başlamaz, telefona hemen kısa hata gider
    const ses = tanim.adimlar.find((a) => a.tur === "sesCal");
    const sesHata = ses ? sesCalinabilir(ses) : "";
    if (sesHata) throw new Error(sesHata);
    son.delete(id);
    return { c: motor.baslat(id, tanim.ad, tanim.adimlar, ek), o };
  }

  // ---------- GİRİŞ: otomasyonun "Makroyu çalıştır" adımı (otomasyon.js) ----------
  // Bilgisayarın kendi tanımındaki makro; telefon mesajı yok. Makro bitince (ya da durdurulunca) çözülür, hata verdiyse hata verir.
  // Otomasyon durdurulursa beklemeyi bırakır ve makroyu da durdurur (iptal: () => boolean).
  const bekleyen = new Map(); // makro kimliği -> [bitince çağrılacaklar]
  function otomasyondan(id, kim, iptal) {
    id = String(id || "");
    if (motor.calisan.has(id)) throw dilHatasi("sunucu.makro.buMakroZatenCalisiyor");
    const { c } = denetleBaslat(id, {}, "sunucu.makro.adiminMakrosuSilinmis");
    kayit.bilgi("Makro başladı", `${c.ad} (${kim})`);
    return new Promise((coz, red) => {
      const z = setInterval(() => { if (iptal()) motor.durdur(id); }, 200);
      const l = bekleyen.get(id) || []; bekleyen.set(id, l);
      l.push((hata) => { clearInterval(z); if (hata) red(dilHatasi("sunucu.makro.makroDurdu", { hata })); else coz(); });
    });
  }

  // ---------- GİRİŞ: tekerlek / kaydırıcı döndü ----------
  // m: { tip: "kontrol", id, yon: "arti" | "eksi", adim: N }. Cevap sadece hata olursa gider (sık mesaj; her birine cevap yok).
  // Aynı hata bir bağlantıya 3 sn'de bir kez gönderilir ve kayda 10 sn'de bir kez yazılır (çevirirken kayıt dolmasın).
  let kontrolKesik = 0; // "Hepsini durdur"dan sonra 1 sn boyunca yolda olan kontrol adımları da atılır
  // hata: dil anahtarlı hata (dilHatasi) ya da başka hata; telefona cihazın dilinde gider
  function kontrolHatasi(ws, id, h, kayda) {
    const hata = typeof h === "string" ? h : hataYazisi(ws, h);
    const simdi = Date.now(), s = ws.kontrolHata || (ws.kontrolHata = { cevap: 0, kayit: 0, metin: "" });
    if (s.metin !== hata || simdi - s.cevap > 3000) { s.cevap = simdi; gonder(ws, { tip: "kontrolSonuc", id, ok: false, hata }); }
    if (kayda && (s.metin !== hata || simdi - s.kayit > 10000)) { s.kayit = simdi; kayda(); }
    s.metin = hata;
  }
  function kontrolGirdi(ws, m) {
    const id = String(m.id || "").slice(0, 40); // "topuz-N:<profil>" (programa bağlı tekerlek) 24'ü geçebilir
    if (!sifreliMi(ws)) {
      return kontrolHatasi(ws, id, dilHatasi("sunucu.makro.tekerlekSadeceSifreli"),
        () => kayit.uyari("Şifresiz bağlantıdan gelen tekerlek komutu reddedildi", `${ws.cihaz.ad} (${ws.adres})`));
    }
    // Sanal topuz (O6, topuz.js): "topuz-N" kimliği öndeki programın profilinden çözülür; "topuz-N:<profil>" (programa bağlı, Z9 B)
    // sadece o profil etkinken (değilse tanım yok sayılır, iş gitmez); sonrası tekerlekle aynı
    const tn = /^topuz-([1-8](?::[A-Za-z0-9_-]{1,24})?)$/.exec(id);
    const k = tn ? (P && P.topuz ? P.topuz.kontrol(tn[1]) : null) : veri.kontroller.find((x) => x.id === id);
    if (!k) return kontrolHatasi(ws, id, dilHatasi(tn ? "sunucu.makro.topuzaIsAtanmadi" : "sunucu.makro.kontrolTanimiYok"));
    if (k.tur === "dokunmatik") return; // dokunmatik yüzey kendi mesajıyla gelir (dokunmatikGirdi)
    // Tekerleğin ortasına basma: { yon: "orta" }. Topuzun ortası kendi komutuyla gelir (topuz.js bas)
    if (m.yon === "orta") {
      if (tn || !k.orta) return;
      try { if (k.orta.tur === "makro") girdi(ws, k.orta.id); else tekIslem(ws, k.orta); }
      catch (h) { kontrolHatasi(ws, id, h); }
      return;
    }
    const simdi = Date.now();
    if (simdi < kontrolKesik) return;
    // Bağlantı başına sınır: mesaj başına ve saniye başına en çok adım; aşan kısım atılır (kuyruk yok)
    const s = ws.kontrolSayac || (ws.kontrolSayac = { bas: simdi, n: 0 });
    if (simdi - s.bas >= 1000) { s.bas = simdi; s.n = 0; s.mesaj = 0; }
    if (k.seviye) {
      // Ses seviyesi modu: sadece konum (0…1000, tam sayı); sık gelir, saniyedeki mesaj sınırı akıcı tekerlekle aynı
      const konum = Math.trunc(Number(m.konum));
      if (!Number.isFinite(konum) || m.konum == null) return;
      s.mesaj = (s.mesaj || 0) + 1;
      if (s.mesaj > EN_COK_SANIYE_AKICI_MESAJ) return;
      return kses.mutlak(ws, id, k.seviye, Math.max(0, Math.min(1000, konum)));
    }
    const a = m.yon === "eksi" ? k.eksi : m.yon === "arti" ? k.arti : null;
    if (!a) return; // o yöne işlem bağlanmamış: sessizce geç
    if (kontrolAkiciMi(a)) return akiciGirdi(ws, k, a, m, s, simdi);
    const istenen = Math.max(0, Math.min(EN_COK_MESAJ_ADIM, Math.trunc(Number(m.adim)) || 0));
    const n = Math.min(istenen, EN_COK_SANIYE_ADIM - s.n);
    if (n <= 0) return;
    if (kontrolSesMi(a)) { s.n += n; return kses.adim(ws, id, a, n); } // tuş gitmez: öndeki program kontrolü gerekmez
    const o = ondekiOku();
    if (o && o.yonetici) return kontrolHatasi(ws, id, dilHatasi(YONETICI_HATA));
    // Oyun uyarısı: bağlantı başına bir kez, sadece işaret (program adı yok)
    if (o && !ws.oyunBildirildi && oyunMu(o.exe)) { ws.oyunBildirildi = true; gonder(ws, { tip: "makroOyun", oyun: true }); }
    s.n += n;
    let deger = null;
    try { for (let i = 0; i < n; i++) { const v = kontrolIslemCalistir(a); if (typeof v === "number") deger = v; } }
    catch (h) {
      kontrolHatasi(ws, id, h, () => kayit.hata("[makro] Tekerlek işlemi yapılamadı", `${k.ad}: ${h.message}`));
    } finally { hepsiniBirak(); } // her mesajdan sonra basılı tuş kalmasın
    if (deger != null) degerYay(id, deger);
  }
  // İmlecin altındaki değer (topuz): yeni değer bütün cihazlara, sadece SAYI (kontrol adı / pencere başlığı yok, kayda yazılmaz).
  // Kimlik başına 80 ms'de bir; son değer kaçmasın diye bekleyen gönderilir.
  const degerSon = new Map();
  function degerYay(id, deger) {
    const simdi = Date.now(), d = degerSon.get(id) || { z: 0, zam: null, deger: null };
    d.deger = deger; degerSon.set(id, d);
    const yolla = () => {
      d.zam = null; d.z = Date.now();
      for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran") gonder(w, { tip: "kontrolDeger", id, deger: d.deger });
    };
    if (simdi - d.z >= 80) { clearTimeout(d.zam); yolla(); } else if (!d.zam) d.zam = setTimeout(korumali("makro", yolla), 80 - (simdi - d.z));
  }

  // Tek işlem (O6 topuzun ortası / yan düğmeleri, topuz.js): klavye kısayolu bir kez. Şifreli bağlantı, yönetici programı
  // ve saniye sınırı tekerlekle aynı sayaçtan; sonunda basılı tuş bırakılır.
  function tekIslem(ws, a) {
    if (!sifreliMi(ws)) throw dilHatasi("sunucu.makro.topuzSadeceSifreliBaglantidan");
    if (!a || a.tur !== "tus") throw dilHatasi("sunucu.makro.bilinmeyenIslem");
    const simdi = Date.now();
    if (simdi < kontrolKesik) return;
    const s = ws.kontrolSayac || (ws.kontrolSayac = { bas: simdi, n: 0 });
    if (simdi - s.bas >= 1000) { s.bas = simdi; s.n = 0; s.mesaj = 0; }
    if (s.n >= EN_COK_SANIYE_ADIM) return;
    const o = ondekiOku();
    if (o && o.yonetici) throw dilHatasi(YONETICI_HATA);
    s.n += 1;
    try { kontrolIslemCalistir(kontrolIslemDogrula(a)); } finally { hepsiniBirak(); }
  }

  // Akıcı fare tekerleği. m.parca: adımın yüzde biri (eski telefon "adim" yollarsa adim × 100 sayılır).
  function akiciGirdi(ws, k, a, m, s, simdi) {
    const ham = m.parca != null ? Math.trunc(Number(m.parca)) : Math.trunc(Number(m.adim)) * 100;
    const parca = Math.max(0, Math.min(EN_COK_MESAJ_ADIM * 100, ham || 0));
    if (!parca) return;
    s.mesaj = (s.mesaj || 0) + 1;
    if (s.mesaj > EN_COK_SANIYE_AKICI_MESAJ) return;
    const pay = Math.min(parca / 100, EN_COK_SANIYE_ADIM - s.n); // adım karşılığı; aynı sayaçtan düşer
    if (pay <= 0) return;
    // Öndeki program 250 ms'de bir okunur (mesajlar sık)
    if (!ws.akiciOnde || simdi - ws.akiciOnde.z > 250) ws.akiciOnde = { z: simdi, o: ondekiOku() };
    const o = ws.akiciOnde.o;
    if (o && o.yonetici) return kontrolHatasi(ws, k.id, dilHatasi(YONETICI_HATA));
    if (o && !ws.oyunBildirildi && oyunMu(o.exe)) { ws.oyunBildirildi = true; gonder(ws, { tip: "makroOyun", oyun: true }); }
    s.n += pay;
    // Küçük kalanlar biriktirilir; başka kontrole/yöne geçince ya da parmak durunca sıfırlanır (dokunmatik.js akiciBirikim)
    const birim = akiciBirikim(ws, k.id + ":" + (m.yon === "eksi" ? "eksi" : "arti"), pay * a.miktar * TEKERLEK_BIRIM, simdi);
    if (!birim) return;
    try { kontrolAkiciCalistir(a, birim); }
    catch (h) {
      kontrolHatasi(ws, k.id, h, () => kayit.hata("[makro] Tekerlek işlemi yapılamadı", `${k.ad}: ${h.message}`));
    } finally { hepsiniBirak(); }
  }

  // Ses yönleri ve ses seviyesi modu: seyreltilerek uygulanır (kontrol-ses.js); değişince seviye hemen yeniden okunur
  let sesYoklaZ = null;
  const kses = kontrolSesKur({
    obs,
    hata: (ws, id, metin) => kontrolHatasi(ws, id, metin, () => kayit.hata("[makro] Tekerlek ses işlemi yapılamadı", metin)),
    degisti: () => { if (!sesYoklaZ) sesYoklaZ = setTimeout(korumali("makro", () => { sesYoklaZ = null; sesYokla(); }), 150); },
  });

  // Çalan ses efektini durdur ("Sesi durdur" düğmesi ve "Hepsini durdur"). Sadece durdurur; şifresiz bağlantıdan da kabul edilir.
  async function sesDurdur() {
    if (!obs || !obs.bagli) throw dilHatasi("sunucu.makro.obsEBagliDegil");
    return { durdu: await obs.sesEfektiDurdur() };
  }

  // ---------- GİRİŞ: dokunmatik yüzey (3.2d) ----------
  // { tip: "dokunmatik", id, dx, dy, k, e }. Kurallar ve sınırlar dokunmatik.js'te; Windows işlemi islemler.js sabit listesinden.
  const dokunmatik = dokunmatikKur({
    islem: dokunmatikIslem, fareBirak, sifreliMi, gonder, kayit,
    // Hazır "Dokunmatik yüzey" (kimlik DOKUNMATIK_VARSAYILAN) kaydedilmemişse varsayılan ayarla çalışır
    kontrolBul: (id) => veri.kontroller.find((x) => x.id === id) || (id === DOKUNMATIK_VARSAYILAN ? dokunmatikVarsayilan() : undefined),
    kesikMi: () => Date.now() < kontrolKesik,
    hata: kontrolHatasi,
  });
  function dokunmatikGirdi(ws, m) { dokunmatik.girdi(ws, m); }

  // ---------- GİRİŞ: telefonun klavyesi (iş kartı E) ----------
  // { tip: "klavye", y | t | h, d, e }. Kurallar, sabit tuş listesi ve sınırlar klavye.js'te; Windows işlemi islemler.js sabit listesinden.
  const klavye = klavyeKur({
    islem: klavyeIslem, sifreliMi, gonder, kayit, ondekiOku,
    kesikMi: () => Date.now() < kontrolKesik,
  });
  function klavyeGirdi(ws, m) { klavye.girdi(ws, m); }

  function hepsiniDurdur(kim) {
    const n = motor.hepsiniDurdur();
    kontrolKesik = Date.now() + 1000;
    kses.durdur();
    dokunmatik.durdur(); // basılı fare tuşu (sürükleme) bırakılır
    klavye.durdur(); // yarıda kalmış klavye birleşiminin değiştiricileri
    imlecSuruklemeBitir(); // topuzun sayı alanı sürüklemesi
    hepsiniBirak();
    if (obs && obs.bagli) obs.sesEfektiDurdur().catch(() => {});
    kayit.bilgi("Bütün makrolar durduruldu", `${kim}${n ? ", " + n + " makro" : ""}`);
    return { durdurulan: n };
  }

  // Tetikleyen bağlantı koptu: onun başlattığı makrolar durur, tuşlar bırakılır
  function baglantiKapandi(ws) {
    dokunmatik.baglantiKapandi(ws); // sürüklerken koptuysa fare tuşu bırakılır
    klavye.baglantiKapandi(ws); // klavye birleşimi yarıda kaldıysa değiştiriciler bırakılır
    kses.baglantiKapandi(ws);
    let n = 0;
    for (const [id, c] of motor.calisan) if (c.ws === ws && motor.durdur(id)) n++;
    if (n) { hepsiniBirak(); kayit.uyari("Bağlantı koptu, başlattığı makrolar durduruldu", `${ws.cihaz ? ws.cihaz.ad : "?"}, ${n} makro`); }
    else if (ws.kontrolSayac) hepsiniBirak(); // tekerlek çevrilirken koptuysa (adımlar zaten bitmiştir; yine de tuş kalmasın)
    if (ws.kontrolSayac) imlecSuruklemeBitir(); // topuz sayı alanını sürüklerken koptuysa fare tuşu bırakılır
  }

  function cihazGirdi(ws) {
    durumBildir(ws);
    gonder(ws, kontrolOzetMesaji());
    if (tanimYazabilir(ws)) gonder(ws, tanimMesaji());
    if (!sesYokla()) gonder(ws, sesMesaji()); // değiştiyse zaten herkese gitti
  }

  // ---------- Bilgisayardaki Düzenleyici'den gelen mesajlar ----------
  async function mesaj(ws, m) {
    if (m.tip === "makrolarKaydet") {
      // Makro tanımını bilgisayar ya da Sahip cihaz yazar (roller.js); doğrulama herkes için aynı (makroDogrula)
      if (!tanimYazabilir(ws)) {
        kayit.uyari("Tanım yetkisi olmayan cihazdan gelen makro tanımı yazma isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
        return gonder(ws, { tip: "makroKayitSonuc", ok: false, hata: T(ws, "sunucu.makro.c.yetki") });
      }
      if (typeof m.temel === "number" && m.temel !== veri.surum) {
        gonder(ws, tanimMesaji());
        return gonder(ws, { tip: "makroKayitSonuc", ok: false, hata: T(ws, "sunucu.makro.c.cakisma") });
      }
      let liste, kontroller;
      try {
        const ham = Array.isArray(m.liste) ? m.liste : [];
        if (ham.length > EN_COK_MAKRO) throw dilHatasi("sunucu.makro.enFazlaMakro", { n: EN_COK_MAKRO });
        liste = ham.map(makroDogrula);
        if (new Set(liste.map((x) => x.id)).size !== liste.length) throw dilHatasi("sunucu.makro.ayniKimlikliIkiMakro");
        // Kontrol listesi gelmediyse (eski sayfa) olduğu gibi kalır
        kontroller = Array.isArray(m.kontroller) ? kontrolListesiDogrula(m.kontroller) : veri.kontroller;
        if (yeniYol(ws, veri, { liste, kontroller }, P)) throw dilHatasi("sunucu.makro.yeniDosyaYaDa");
        yeniKomutDosyasiYok(veri, { liste, kontroller });
      } catch (h) { return gonder(ws, { tip: "makroKayitSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      const onceki = veri;
      veri = { bicim: BICIM, surum: veri.surum + 1, liste, kontroller };
      try { yaz(); } catch (h) {
        veri = onceki;
        kayit.hata("[makro] Makrolar kaydedilemedi", h.message);
        return gonder(ws, { tip: "makroKayitSonuc", ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
      }
      kayit.bilgi("Makrolar kaydedildi", `${liste.length} makro, ${kontroller.length} tekerlek/kaydırıcı`);
      gonder(ws, { tip: "makroKayitSonuc", ok: true, surum: veri.surum });
      tanimlariYerellereGonder();
      yayinla(kontrolOzetMesaji());
      sesYokla();
      return;
    }
    // Ses çıkış aygıtları ve şu an ses çıkaran programlar: sadece bilgisayardaki Düzenleyici'nin seçme listesi için.
    // Bilgisayarda açık programların listesi telefona gönderilmez.
    // (Program/dosya/klasör seçme penceresi artık sunucudan değil, masaüstü penceresinin kendisinden açılır: masaustu/onyukle.cjs)
    if (m.tip === "makroSesListesi") {
      if (!ws.yerel) {
        kayit.uyari("Telefondan gelen ses listesi isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
        return;
      }
      const cevap = { tip: "makroSesListesi", aygitlar: [], programlar: [], hata: "" };
      try {
        const s = sistemAl();
        cevap.aygitlar = s.cikisAygitlari();
        cevap.programlar = s.sesliProgramlar();
      } catch (h) { cevap.hata = h.message; }
      return gonder(ws, cevap);
    }
    // Kayıtlı programlar (Başlat listesi + program bağlama): Sahip telefondaki makro düzenleyicinin "Kayıtlı programlardan seç"
    // listesi. Elle yol yazılamayan cihaz sadece bunlardan seçer (kayıtta yine yeniYol denetlenir). Bilgisayar da isteyebilir.
    if (m.tip === "makroProgramListesi") {
      if (!tanimYazabilir(ws)) {
        kayit.uyari("Tanım yetkisi olmayan cihazdan gelen kayıtlı program listesi isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
        return;
      }
      let liste = [];
      try {
        const kendi = KENDI_EXE;
        liste = (P && P.programlar ? P.programlar.kayitliProgramlar() : []).filter((p) => p.yol && p.exe !== kendi)
          .map((p) => ({ ad: String(p.ad || p.exe).slice(0, 60), exe: p.exe, yol: p.yol }));
      } catch { /* liste yoksa boş */ }
      return gonder(ws, { tip: "makroProgramListesi", liste });
    }
  }

  // ---------- Ses durumu: bütün cihazlarda aynı anda ----------
  // Windows'tan değişiklik bildirimi alınmaz (sistem-windows.js'teki açıklamaya bak); onun yerine saniyede bir hafif yoklama yapılır
  // (bir okuma birkaç milisaniye). Yoklama sadece ses düğmesi olan bir makro varken ve en az bir cihaz bağlıyken çalışır.
  // Değişiklik olunca bütün cihazlara sadece gereken gider: makro kimliği → seviye, sessiz mi, seçili çıkışın kullanıcının verdiği adı.
  // Okunamayan değer gönderilmez; o düğme durum göstermez, sadece "basıldı" tepkisi verir.
  // Ses seviyesi modundaki kaydırıcılar: kontrol kimliği → konum (0…1000). OBS kaynağının seviyesi OBS durumundan okunur.
  // Voicemeeter adımı (4b): durum Voicemeeter modülünün kendi okumasından (vmDurumAl); ayar yükleme durum göstermez
  const SES_TURLERI = { anaSes: 1, mikrofon: 1, cikis: 1, programSes: 1, voicemeeter: 1 };
  let sesDurum = {}, sesKontrol = {}, sesJson = "{}";
  function sesMesaji() { return { tip: "makroSes", durum: sesDurum, kontrol: sesKontrol }; }
  function sesYokla() {
    const sesli = [];
    for (const m of veri.liste) { const a = m.adimlar.find((x) => SES_TURLERI[x.tur] && !(x.tur === "voicemeeter" && x.islem === "ayarYukle")); if (a) sesli.push([m.id, a]); }
    const seviyeli = veri.kontroller.filter((k) => k.seviye);
    const bagli = (sesli.length || seviyeli.length) && [...wss.clients].some((w) => w.yetkili && w.rol !== "ekran");
    const yeni = {}, kontrol = {};
    if (bagli) {
      const programlar = sesli.filter(([, a]) => a.tur === "programSes").map(([, a]) => a.program)
        .concat(seviyeli.filter((k) => k.seviye.tur === "programSes").map((k) => k.seviye.program));
      const windows = sesli.some(([, a]) => a.tur !== "voicemeeter") || seviyeli.some((k) => k.seviye.tur !== "obsSes" && k.seviye.tur !== "vmSes");
      const d = windows ? sesDurumuOku([...new Set(programlar)]) : null;
      const vm = vmDurumAl(), vmKanal = (h) => vm && vm[h.kanal] && vm[h.kanal][h.no];
      for (const k of seviyeli) {
        const h = k.seviye;
        if (h.tur === "obsSes") {
          const ad = obs && obs.bagli && Object.keys(obs.durum.sesKimlik || {}).find((n) => obs.durum.sesKimlik[n] === h.kaynak);
          const a = ad && obs.durum.sesAyar[ad];
          if (a && typeof a.seviye === "number") kontrol[k.id] = obsDbdenKonum(a.seviye);
        } else if (h.tur === "vmSes") {
          const x = vmKanal(h);
          if (x) kontrol[k.id] = vmDbdenKonum(x.ses);
        } else if (d) {
          const x = h.tur === "anaSes" ? d.ana : d.programlar[h.program];
          if (x) kontrol[k.id] = x.seviye * 10;
        }
      }
      for (const [id, a] of sesli) {
        if (a.tur !== "voicemeeter") continue;
        const x = vmKanal(a);
        if (!x) continue;
        if (a.islem === "yon") yeni[id] = { tur: a.tur, yol: a.yol, acik: !!(x.yon && x.yon[a.yol]) };
        else yeni[id] = { tur: a.tur, db: x.ses, sessiz: x.sessiz };
      }
      if (d) for (const [id, a] of sesli) {
        if (a.tur === "anaSes" && d.ana) yeni[id] = { tur: a.tur, seviye: d.ana.seviye, sessiz: d.ana.sessiz };
        else if (a.tur === "mikrofon" && d.mikrofon) yeni[id] = { tur: a.tur, sessiz: d.mikrofon.sessiz };
        else if (a.tur === "cikis" && d.cikis) yeni[id] = { tur: a.tur, ad: (a.aygitlar.find((x) => x.id === d.cikis) || {}).ad || "" };
        else if (a.tur === "programSes" && d.programlar[a.program]) yeni[id] = { tur: a.tur, seviye: d.programlar[a.program].seviye, sessiz: d.programlar[a.program].sessiz };
      }
    }
    const j = JSON.stringify([yeni, kontrol]);
    if (j === sesJson) return false;
    sesJson = j; sesDurum = yeni; sesKontrol = kontrol;
    yayinla(sesMesaji());
    return true;
  }
  setInterval(korumali("makro", sesYokla), 1000);

  const sd = sistemDurumu();
  if (!sd.hazir) kayit.uyari("[makro] Makrolar bu bilgisayarda çalışmayacak", sd.hata);
  kayit.bilgi("Makrolar yüklendi", `${veri.liste.length} makro, ${veri.kontroller.length} tekerlek/kaydırıcı`);

  return { girdi, otomasyondan, kontrolGirdi, tekIslem, dokunmatikGirdi, klavyeGirdi, hepsiniDurdur, sesDurdur, baglantiKapandi, cihazGirdi, mesaj, makroVarMi: (id) => veri.liste.some((m) => m.id === id),
    // Program ışığı (program-isigi.js): her makronun ilk "Aç" adımının yolu [[kimlik, yol]]; sadece sunucu içinde, telefona gitmez
    programYollari: () => veri.liste.map((m) => { const a = m.adimlar.find((x) => x.tur === "ac"); return a ? [m.id, a.yol] : null; }).filter(Boolean) };
}
