// Program bağlama, modlar ve otomatik geçiş parçası (MAKRO-PLAN.md bölüm 3.2 "Program bağlama", 3.2b "Modlar"; aşama 4a).
//
// Ne yapar:
//   - Makro ekranına (V.sayfalar içindeki tur:"makro" sayfası) bir ya da birden çok program bağlanır. Program DOSYA ADIYLA tanınır
//     (photoshop.exe); isteğe bağlı "pencere başlığında şu kelime" şartı vardır (tarayıcıdaki siteler gibi).
//   - Modlar: kullanıcı mod tanımlar ve her moda hangi makro ekranlarının gireceğini seçer. Etkin mod sunucuda saklanır,
//     bütün cihazlarda aynı anda görünür. Moda girince hiçbir şey çalıştırılmaz (otomasyon yok).
//   - Otomatik geçiş: TEK ayar, varsayılan KAPALI. Açıkken bağlı program öne gelince bütün cihazlara "şu ekranı aç" gider
//     (cihazın kendisi "sadece şu ekranı göster" görevi varsa bunu yok sayar). "Şu program öne gelince şu moda geç"
//     eşleşmeleri de bu ayara bağlıdır. Bağlı ekranı olmayan program öndeyken hiçbir şey değişmez.
//
// Güvenlik:
//   - Tanımlar (bağlamalar, modlar, eşleşmeler, otomatik geçiş ayarı) ayrı dosyada durur: veri/baglamalar.json. Bu dosyaya
//     tanım yazmayı SADECE bilgisayarın kendisi (ws.yerel) yapabilir; telefondan gelen istek reddedilir ve kayda yazılır.
//   - Mod SEÇME (tetikleme) sadece bilgisayardan ya da şifreli bağlantıdan; şifresiz ağ bağlantısından gelen istek reddedilir.
//   - Pencere başlıkları ve öndeki programın adı KAYDA YAZILMAZ ve TELEFONA GÖNDERİLMEZ. Telefona sadece "şu ekranı aç"
//     (sayfa kimliği) ve mod adları/ekran listeleri gider. Program adları, canlı gösterge ("şu an öndeki program") ve açık/kurulu
//     program listeleri sadece bilgisayardaki sayfaya (ws.yerel) gider.
//   - Öndeki program sadece gerekince okunur: otomatik geçiş açıkken ve bir cihaz bağlıyken, ya da bilgisayardaki Düzenleyici
//     canlı göstergeyi istediğinde (istek 15 sn içinde yenilenmezse yoklama durur).
//   - PROGRAM GEÇİŞİ (aşama 4d, "gecisListesi" / "gecisSec"): sadece bilgisayar ya da şifreli bağlantı. Liste sadece istenince,
//     sadece isteyen bağlantıya gider: program adı + simgesi + "penceresi yok" işareti + kısa ömürlü rastgele kimlik. Pencere
//     başlığı hiç okunmaz; yol, pencere tanıtıcısı telefona gitmez; liste kayda yazılmaz. Telefon sadece kimliği geri yollar;
//     sunucu onu o bağlantıya verdiği son listede arar (GECIS_OMRU). Penceresiz (arka planda) programın exe'si sadece kurulu
//     programlar listesinden gelen yolla yeniden açılır.
//   - BAŞLAT LİSTESİ (4d ek, "Başlat" sekmesi): kullanıcının bilgisayardan seçtiği program/klasör/dosya listesi bu dosyada
//     (baglamalar.json → baslat) durur; yazma sadece ws.yerel ("baslatKaydet"). Yol "ac" işleminin doğrulamasından geçer
//     (islemler.js) ve açarken de aynı işlem kullanılır. Telefona sadece ad + simge + tür + kısa ömürlü kimlik gider; yol gitmez.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { VERI, BURASI } from "./ayarlar.js";
import { wss, gonder, yayinla } from "./yayin.js";
import { korumali } from "./parca.js";
import { ondekiOku, acikProgramlariOku, kuruluProgramlariOku, programCozOku, tarayicilariOku,
  calisanSurecleriOku, exeSimgesiOku, dosyaAciklamasiOku, programiOneAlOku, programYenidenAc, gecisteGizliMi, windowsAraciOku,
  monitorSayisiOku, pencereDigerEkranaOku, pencereYerlesimleriOku, yerlesimGecerli, pencereYerlestirOku,
  programPencereleriOku, baslatPenceresiniKoyOku, monitorOzetiOku } from "./sistem.js";
import { oyunMu } from "./oyunlar.js";
import { adimDogrula, adimCalistir, yeniKomutDosyasiYok } from "./islemler.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
import { exeAdiAl, exeYoluAl, eskiExeYoluAl, KENDI_EXE } from "./program-yolu.js";
const DOSYA = path.join(VERI, "baglamalar.json");
const ESKI = path.join(VERI, "baglamalar.eski.json");
const BICIM = 1;
const EN_COK_BAG = 300, EN_COK_MOD = 30, EN_COK_ESLEME = 100, EN_COK_MOD_EKRAN = 200;
const YOKLAMA_MS = 700;
// Program geçişi: liste kimliklerinin ömrü, listede en çok kaç program, istek aralığı, yeniden açınca pencere bekleme
const GECIS_OMRU = 2 * 60 * 1000, GECIS_EN_COK = 60, GECIS_ARALIK = 800, GECIS_BEKLE = 2500;
// Pencere işlemleri (4d ek): telefon sadece bu SABİT adlardan birini yollar (koordinat, boyut, monitör numarası kabul edilmez).
// "digerEkran" ya da sistem-windows.js'teki sabit yerleşim adları (tam, sol, sag, ust, alt, ust3, orta3, alt3: yerlesimGecerli).
const PENCERE_ISLEMLERI = new Set(["digerEkran"]);
const PENCERE_ARALIK = 300;
const PENCERE_HATA = { yok: "Bu programın penceresi kapanmış", tek: "Bilgisayarda tek ekran var",
  yonetici: "Taşınamadı (program yönetici olarak çalışıyor)", engel: "Taşınamadı", uymaz: "Bu ekranda bu yerleşim yok" };
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;
// Açık programlar özetinde (görev çubuğu widget'ı) yongastream'in kendi satırı: ad ve uygulama simgesi (masaustu/simge.png)
const KENDI_AD = "yongastream", KENDI_SIMGE = path.join(BURASI, "..", "masaustu", "simge.png");
const OZET_DUSME = 3;

// "Kurulu programlar" listesinde asıl program mı, yardımcı mı (kaldırıcı, güncelleyici, hata bildirici, yardım/belge, Windows yönetim
// araçları, kurulum/sürücü araçları)? Genel kural, marka listesi değil; hiçbir öğe silinmez, yardımcılar arayüzde "Diğer"de durur.
// p: { ad, exe, yol, acYol }
const YARDIMCI_AD = /uninstall|kald[ıi]r|updat|g[üu]ncelle|crash|report|hata bildir|readme|release notes|help|yard[ıi]m|documentation|manual|k[ıi]lavuz|licen[sc]e|lisans|web ?site|diagnos|repair|onar[ıi]m|driver|s[üu]r[üu]c[üu]|install|kurulum|setup/i;
const YARDIMCI_EXE = /unins|updater|helper|crash|report|repair|migrat|setup|install|diag|cleanup/i;
const YARDIMCI_KLASOR = /\\(administrative tools|windows tools|windows system|windows accessories|windows powershell|windows kits|accessibility|accessories|system tools|maintenance|y[öo]netimsel ara[çc]lar|windows ara[çc]lar[ıi]|windows sistem|donat[ıi]lar|eri[şs]im kolayl[ıi][ğg][ıi]|bak[ıi]m)\\/i;
const YARDIMCI_YOL = /\\(windows|package cache|common files|windowsapps\\microsoft\.)\\/i;
export function yardimciProgramMi(p) {
  const yol = String(p.yol || "");
  if (yol && !/\.exe$/i.test(yol)) return true; // .exe olmayan hedef (belge, web, komut dosyası)
  if (YARDIMCI_YOL.test(yol) || YARDIMCI_KLASOR.test(String(p.acYol || ""))) return true;
  return YARDIMCI_EXE.test(p.exe) || YARDIMCI_AD.test(p.ad);
}

// Program adı: yol verilse bile sadece dosya adı alınır, küçük harf (program-yolu.js). Geçersizse hata.
export function exeTemizle(x) {
  const ad = exeAdiAl(x);
  if (!ad) throw dilHatasi("sunucu.programlar.programAdiExeIle");
  return ad;
}
const kelimeTemizle = (x) => String(x || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
// Bu bilgisayardaki .exe tam yolu ya da "" (program-yolu.js). eski(y): % içeren eski yol korunsun mu (ortam değişkeni açılmaz;
// diskten okurken yazıldığı gibi diskte varsa, kaydederken aynı yol zaten kayıtlıysa). Korunamayanın programı yoluOkunamayan'a.
let yoluOkunamayan = [];
function yolTemizle(y, exe, eski) {
  const t = exeYoluAl(y);
  if (t || !eski || typeof y !== "string" || !y.includes("%")) return t;
  const e = eskiExeYoluAl(y);
  if (e && eski(e)) return e;
  if (!yoluOkunamayan.includes(exe)) yoluOkunamayan.push(exe);
  return "";
}
const kucuk = (s) => String(s || "").toLocaleLowerCase("tr");

function bagDogrula(b, i, eski) {
  if (!b || typeof b !== "object") throw new Error((i + 1) + ". program bağlantısı bozuk");
  if (!KIMLIK.test(String(b.sayfa || ""))) throw new Error((i + 1) + ". program bağlantısının ekranı geçersiz");
  const exe = exeTemizle(b.exe);
  return { sayfa: String(b.sayfa), exe, baslik: kelimeTemizle(b.baslik), yol: yolTemizle(b.yol, exe, eski) };
}
function modDogrula(m, i) {
  if (!m || typeof m !== "object") throw new Error((i + 1) + ". mod bozuk");
  const id = String(m.id || "");
  if (!KIMLIK.test(id)) throw new Error((i + 1) + ". modun kimliği geçersiz");
  const ad = String(m.ad || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 30);
  if (!ad) throw new Error((i + 1) + ". modun adı yok");
  const sayfalar = [...new Set((Array.isArray(m.sayfalar) ? m.sayfalar : []).map(String).filter((x) => KIMLIK.test(x)))].slice(0, EN_COK_MOD_EKRAN);
  return { id, ad, sayfalar };
}
function eslemeDogrula(e, i, eski) {
  if (!e || typeof e !== "object") throw new Error((i + 1) + ". mod eşleşmesi bozuk");
  if (!KIMLIK.test(String(e.mod || ""))) throw new Error((i + 1) + ". mod eşleşmesinin modu geçersiz");
  const exe = exeTemizle(e.exe);
  return { mod: String(e.mod), exe, baslik: kelimeTemizle(e.baslik), yol: yolTemizle(e.yol, exe, eski) };
}
// Başlat listesi öğesi: { id, tur: program|klasor|dosya, ad, yol, exe, ekran, yerlesim }.
// ekran (0 = Windows karar versin, 1..EN_COK_EKRAN soldan sağa monitör) ve yerlesim ("" = olduğu gibi, ya da sistem-windows.js'teki
// SABİT yerleşim adlarından biri) sadece programda: klasör/dosya penceresinin hangi sürece ait olduğu güvenilir bulunamaz (Gezgin
// tek süreçtir; dosya var olan bir programın sekmesinde açılabilir), yanlış pencere taşınmasın diye bu ikisinde seçim yok. yol "ac" işleminin doğrulamasından geçer (aynı kurallar).
// exe: programsa "zaten açık mı" bakmak için dosya adı (kısayolsa kaydederken çözülür); bilinmiyorsa boş.
const EN_COK_BASLAT = 40, BASLAT_TURLERI = new Set(["program", "klasor", "dosya"]), EN_COK_EKRAN = 16;
// Yeni açılan pencere: en çok BASLAT_BEKLE_MS boyunca BASLAT_BAK_MS'de bir bakılır; bulununca program kendi konumunu
// yükleyebilsin diye BASLAT_YERLES_MS sonra taşınır. Süre dolarsa sessizce bırakılır.
const BASLAT_BEKLE_MS = 10000, BASLAT_BAK_MS = 400, BASLAT_YERLES_MS = 600;
// Başlat öğesi açma sınırı (cihaz başına; baslatSinirda): aynı öğe en çok 1,5 sn'de bir, herhangi bir öğe 250 ms'de bir
const BASLAT_AYNI_MS = 1500, BASLAT_HER_MS = 250;
function baslatDogrula(b, i) {
  if (!b || typeof b !== "object") throw new Error((i + 1) + ". başlat öğesi bozuk");
  const id = String(b.id || "");
  if (!KIMLIK.test(id)) throw new Error((i + 1) + ". başlat öğesinin kimliği geçersiz");
  const tur = BASLAT_TURLERI.has(b.tur) ? b.tur : "program";
  const ad = String(b.ad || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 40);
  if (!ad) throw new Error((i + 1) + ". başlat öğesinin adı yok");
  const yol = adimDogrula({ tur: "ac", yol: b.yol }).yol;
  let exe = "";
  if (tur === "program") { try { exe = exeTemizle(b.exe || yol); } catch { exe = ""; } }
  // Ekran: kalıcı kimlik (monitörün aygıt yolunun özeti, sistem-windows.js; aygıt yolunun kendisi değil) + görünen adı (sadece
  // "takılı değil" yazısı için). Eski (090c51b) kayıtlarda sadece numara vardır: soldan sağa sıra olarak okunmaya devam eder.
  const ekranKimlik = tur === "program" && /^[0-9a-f]{16}$/.test(String(b.ekranKimlik || "")) ? String(b.ekranKimlik) : "";
  const ekranAd = ekranKimlik ? String(b.ekranAd || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80) : "";
  const e = Math.trunc(Number(b.ekran));
  const ekran = !ekranKimlik && tur === "program" && Number.isFinite(e) ? Math.max(0, Math.min(EN_COK_EKRAN, e)) : 0;
  const yerlesim = tur === "program" && yerlesimGecerli(b.yerlesim) ? b.yerlesim : "";
  return ekranKimlik ? { id, tur, ad, yol, exe, ekran, ekranKimlik, ekranAd, yerlesim } : { id, tur, ad, yol, exe, ekran, yerlesim };
}
function baslatListesi(ham, kati) {
  const l = Array.isArray(ham) ? ham : [];
  if (kati && l.length > EN_COK_BASLAT) throw dilHatasi("sunucu.programlar.baslatListesindeEnFazla", { EN_COK_BASLAT: EN_COK_BASLAT });
  const sonuc = [];
  l.slice(0, EN_COK_BASLAT).forEach((x, i) => {
    try { sonuc.push(baslatDogrula(x, i)); } catch (h) { if (kati) throw h; kayit.uyari("[programlar] Bozuk başlat öğesi yok sayıldı", h.message); }
  });
  if (new Set(sonuc.map((x) => x.id)).size !== sonuc.length) {
    if (kati) throw dilHatasi("sunucu.programlar.ayniKimlikliIkiBaslat");
    return sonuc.filter((x, i) => sonuc.findIndex((y) => y.id === x.id) === i);
  }
  return sonuc;
}
// Kayıttan gelen tanımın tamamı. kati=false: diskten okurken bozuk öğe atlanır (bütün dosya düşmez). eski: yolTemizle'deki gibi.
function tanimDogrula(o, kati, eski) {
  const liste = (ham, enCok, anahtar, fn) => {
    const l = Array.isArray(ham) ? ham : [];
    if (kati && l.length > enCok) throw dilHatasi(anahtar, { n: enCok });
    const sonuc = [];
    l.slice(0, enCok).forEach((x, i) => {
      try { sonuc.push(fn(x, i, eski)); } catch (h) { if (kati) throw h; kayit.uyari("[programlar] Bozuk tanım yok sayıldı", h.message); }
    });
    return sonuc;
  };
  const modlar = liste(o.modlar, EN_COK_MOD, "sunucu.programlar.enFazlaMod", modDogrula);
  if (new Set(modlar.map((m) => m.id)).size !== modlar.length) {
    if (kati) throw dilHatasi("sunucu.programlar.ayniKimlikliIkiMod");
    modlar.splice(0, modlar.length, ...modlar.filter((m, i) => modlar.findIndex((x) => x.id === m.id) === i));
  }
  const modVar = new Set(modlar.map((m) => m.id));
  return {
    otoGecis: o.otoGecis === true,
    baglar: liste(o.baglar, EN_COK_BAG, "sunucu.programlar.enFazlaBag", bagDogrula),
    modlar,
    modEsleme: liste(o.modEsleme, EN_COK_ESLEME, "sunucu.programlar.enFazlaEsleme", eslemeDogrula).filter((e) => modVar.has(e.mod)),
  };
}

function oku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object") throw dilHatasi("sunucu.programlar.dosyaninIciBeklenenBicimde");
  yoluOkunamayan = [];
  const t = tanimDogrula(o, false, (y) => { try { return fs.statSync(y).isFile(); } catch { return false; } });
  if (yoluOkunamayan.length) kayit.uyari("[programlar] Yolunda % olan eski program yolu bulunamadı, boşaltıldı", yoluOkunamayan.join(", "));
  const etkinMod = t.modlar.some((m) => m.id === o.etkinMod) ? o.etkinMod : "";
  return { bicim: BICIM, surum: Number(o.surum) || 0, ...t, etkinMod, baslat: baslatListesi(o.baslat, false) };
}

export function programlarKur() {
  let veri = { bicim: BICIM, surum: 0, otoGecis: false, baglar: [], modlar: [], modEsleme: [], etkinMod: "", baslat: [] };
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "programlar", oku,
    geriYazi: "Program bağlantıları yedekten geri yüklendi", bosYazi: "program bağlantıları boş başlıyor" });
  if (dosya.veri) veri = dosya.veri;
  function yaz() { dosya.yaz(veri); }
  // Yolu okunamayan eski program, yolu başka yerden (Başlat listesi ya da yeniden bağlama) bilinince listeden düşer
  function okunamayanTazele() { yoluOkunamayan = yoluOkunamayan.filter((exe) => !kayitliProgramlar().some((p) => p.exe === exe && p.yol)); }
  okunamayanTazele();

  const yerelMesaj = (m) => { for (const w of wss.clients) if (w.yetkili && w.yerel) gonder(w, m); };
  // Tanımın tamamı (program adları dahil): sadece bilgisayardaki sayfa. kendiExe: seçme penceresi yongastream'in kendisini göstermesin (Z8 madde 18)
  function tanimMesaji() {
    return { tip: "programTanim", surum: veri.surum, otoGecis: veri.otoGecis, baglar: veri.baglar, modlar: veri.modlar, modEsleme: veri.modEsleme,
      yoluOkunamayan, kendiExe: KENDI_EXE };
  }
  // Başlat listesinin tanımı (yollar dahil): sadece bilgisayardaki sayfa. simgeler: program öğesinin simgesi (kimlik → resim; telefondaki
  // Başlat ile aynı okuma, baslatSimgesi). Tanımdan ayrı gider: liste kaydedilirken geri gelmez (Z9 A Ek: satırlarda simge yoktu).
  function baslatTanimMesaji() {
    const simgeler = {};
    for (const o of veri.baslat) if (o.tur === "program") { const s = baslatSimgesi(o.yol); if (s) simgeler[o.id] = s; }
    return { tip: "baslatTanim", liste: veri.baslat, simgeler };
  }
  // Bütün cihazlara: mod adları, her modun ekranları, etkin mod. Program adı yok.
  function modMesaji() {
    return { tip: "makroMod", modlar: veri.modlar.map((m) => ({ id: m.id, ad: m.ad, sayfalar: m.sayfalar })), etkin: veri.etkinMod };
  }
  function reddet(ws, ne) { kayit.uyari("Telefondan gelen " + ne + " isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`); }

  // ---------- Mod seçme (elle) ----------
  function modDegistir(id, kim) {
    id = veri.modlar.some((m) => m.id === id) ? id : "";
    if (id === veri.etkinMod) return false;
    const onceki = veri.etkinMod;
    veri.etkinMod = id;
    try { yaz(); } catch (h) { veri.etkinMod = onceki; throw dilHatasi("sunucu.kaydedilemedi", { hata: h }); }
    const ad = (veri.modlar.find((m) => m.id === id) || {}).ad || "modsuz";
    if (kim) kayit.bilgi("Mod değişti", `${ad} (${kim})`);
    yayinla(modMesaji());
    return true;
  }

  // ---------- Öndeki program: yoklama ----------
  let sonOndekiAnahtar = null, sonGecis = null;
  function otoGerekli() {
    return veri.otoGecis && (veri.baglar.length || veri.modEsleme.length) && [...wss.clients].some((w) => w.yetkili && w.rol !== "ekran");
  }
  function ondekiYerelMesaji(o) {
    return { tip: "ondeki", exe: o ? o.exe : "", yonetici: !!(o && o.yonetici), kendisi: !!(o && kendisiMi(o)), okunamadi: !o };
  }
  function kendisiMi(o) { return o.pid === process.pid || (!!o.exe && o.exe === KENDI_EXE); }
  // Bağlantı/eşleşme uyuyor mu: dosya adı aynı ve (kelime şartı varsa) başlıkta o kelime geçiyor
  function uyar(t, o) { return t.exe === o.exe && (!t.baslik || kucuk(o.baslik).includes(kucuk(t.baslik))); }
  // Kelime şartlı tanım şartsız olandan önce gelir (daha belirli)
  function enUygun(liste, o) { const l = liste.filter((t) => uyar(t, o)); return l.find((t) => t.baslik) || l[0] || null; }
  function modEkranlari() { const m = veri.modlar.find((x) => x.id === veri.etkinMod); return m && m.sayfalar.length ? new Set(m.sayfalar) : null; }

  function otomatik(o) {
    if (!o.exe || kendisiMi(o)) return; // bu programın kendi penceresi öndeyken bir şey değişmez
    const esleme = enUygun(veri.modEsleme, o);
    const ekranlar = () => { const s = modEkranlari(); return s ? veri.baglar.filter((b) => s.has(b.sayfa)) : veri.baglar; };
    // Aynı program (ve aynı kelime eşleşmesi) öndeyken tekrar gönderilmez: kullanıcı telefonda elle ekran değiştirdiyse bozulmasın
    const bag0 = enUygun(veri.baglar, o);
    const anahtar = o.exe + "|" + (esleme ? esleme.mod + esleme.baslik : "") + "|" + (bag0 ? bag0.sayfa + bag0.baslik : "");
    if (anahtar === sonOndekiAnahtar) return;
    sonOndekiAnahtar = anahtar;
    if (esleme) modDegistir(esleme.mod, "");
    const bag = enUygun(ekranlar(), o);
    if (!bag) return; // bağlı ekranı olmayan program: ekran değişmez
    sonGecis = bag.sayfa;
    yayinla({ tip: "makroGecis", sayfa: bag.sayfa });
  }

  function yokla() {
    if (!otoGerekli()) { sonOndekiAnahtar = null; return; }
    const o = ondekiOku();
    if (o) otomatik(o);
    // Oyun uyarısı (aşama 4b): yoklama zaten çalışıyorsa okunan değerden; değişince cihazlara sadece { oyun } gider (ad yok)
    if (o) oyunDurumu(oyunMu(o.exe));
  }
  let sonOyun = false;
  function oyunDurumu(oyun) {
    if (oyun === sonOyun) return;
    sonOyun = oyun;
    for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran") gonder(w, { tip: "makroOyun", oyun });
  }
  setInterval(korumali("programlar", yokla), YOKLAMA_MS);

  // ---------- Bağlanan cihaz ----------
  function cihazGirdi(ws) {
    gonder(ws, modMesaji());
    if (ws.yerel) { gonder(ws, tanimMesaji()); gonder(ws, baslatTanimMesaji()); }
    // Otomatik geçiş açıkken yeni bağlanan cihaz da öndeki programın ekranını açar
    if (veri.otoGecis && sonGecis && sonOndekiAnahtar) gonder(ws, { tip: "makroGecis", sayfa: sonGecis });
  }

  // ---------- Program geçişi (aşama 4d) ----------
  // Açık programın simgesinin okunacağı dosya: simge veren ilk aday. Pencerenin exe'sinde simge yoksa ya da yolu okunamıyorsa
  // (yönetici olarak açık) kurulu programın exe'sine ve Başlat kısayoluna bakılır.
  function pencereSimgeYolu(p, k) {
    const kurulu = k && /\.exe$/i.test(k.yol) ? k.yol : "", ilk = kurulu && k.exe !== p.exe ? kurulu : p.yol;
    return [ilk, p.yol, kurulu, k && /\.lnk$/i.test(k.acYol) ? k.acYol : ""].find((y) => y && exeSimgesiOku(y)) || ilk;
  }
  // Pencereli programlar (başlık okunmadan) + penceresi olmayan ama kurulu programlar listesinde olan çalışan süreçler.
  // Dönen öğeler sunucuda kalır: { id, ad, exe, yol, pencereli, acYol }.
  // sadecePencereli: penceresiz çalışan süreçlere hiç bakılmaz (Pencereler paneli sık okur; süreç taraması gereksiz)
  function gecisListesiYap(sadecePencereli) {
    // Kurulu listeden Windows'un kendi araçları (Windows klasörü: regedit, mmc, Görev Yöneticisi…) çıkarılır: ne ad ne yeniden
    // açma yolu onlardan alınır. Penceresiz adaylardan yönetici izni isteyenler de çıkar (aşağıda; exe okunur). Önceden
    // Windows klasöründeki pencereli bir süreç, aşağıdaki klasör eşleşmesiyle C:\Windows\regedit.exe'ye bağlanıp "Registry Editor"
    // adını ve onun kısayolunu alıyordu. Yolu boş kayıtlar (Update.exe ile açılan Discord gibi) kalır; açılırken yine denetlenir.
    const kurulu = new Map();
    try { kuruluProgramlariOku(false).forEach((p) => { if (!p.yol || !windowsAraciOku(p.yol)) kurulu.set(p.exe, p); }); } catch { /* adlar dosya açıklamasından gelir */ }
    // Penceresini yardımcı bir exe'yle açan programlar (Steam → steamwebhelper.exe): kurulu programın klasörünün içindeyse
    // o programın adıyla tek satır olur. Genel klasörler (Program Files'ın kendisi, AppData…) eşleşme sayılmaz.
    const klasor = (y) => { const s = String(y || "").toLowerCase(); return s.slice(0, s.lastIndexOf("\\") + 1); };
    const GENEL = /^[a-z]:\\((program files( \(x86\))?|programdata)\\|users\\[^\\]+\\(appdata\\(local|roaming)\\(programs\\)?)?)?$/;
    const klasorler = [...kurulu.values()].map((k) => ({ k, d: klasor(k.yol) })).filter((x) => x.d && !GENEL.test(x.d)).sort((a, b) => b.d.length - a.d.length);
    const sahibi = (o) => kurulu.get(o.exe) || (klasorler.find((x) => String(o.yol || "").toLowerCase().startsWith(x.d)) || {}).k || null;
    const goruldu = new Set([KENDI_EXE]), l = [];
    for (const p of acikProgramlariOku({ baslikYok: true })) {
      const k = sahibi(p);
      if (!p.exe || goruldu.has(p.exe) || (k && goruldu.has(k.exe))) continue;
      goruldu.add(p.exe); if (k) goruldu.add(k.exe);
      l.push({ exe: p.exe, yol: p.yol, pencereli: true, acYol: k ? k.acYol || "" : "", ad: k ? k.ad : "", simgeYol: pencereSimgeYolu(p, k) });
    }
    if (!sadecePencereli) try {
      for (const s of calisanSurecleriOku()) {
        const k = kurulu.get(s.exe);
        if (goruldu.has(s.exe) || !k || !k.acYol || gecisteGizliMi(s.yol)) continue;
        goruldu.add(s.exe);
        l.push({ exe: s.exe, yol: s.yol, pencereli: false, acYol: k.acYol, ad: k.ad, simgeYol: s.yol });
      }
    } catch { /* süreçler okunamazsa sadece pencereliler */ }
    const adi = (o) => o.ad || dosyaAciklamasiOku(o.yol) || o.exe.replace(/\.exe$/i, "");
    return l.map((o) => ({ ...o, ad: String(adi(o)).slice(0, 60), id: crypto.randomBytes(6).toString("base64url") }))
      .sort((a, b) => (b.pencereli - a.pencereli) || a.ad.localeCompare(b.ad, "tr")).slice(0, GECIS_EN_COK);
  }
  // Başlat öğesinin simgesi: exe'den; kısayolsa kısayolun kendi simgesi, yoksa hedefinki (sistem exeSimgesi; okunamazsa boş,
  // telefon türün simgesini gösterir)
  const baslatSimgeYolu = (yol) => (/\.(exe|lnk)$/i.test(yol) ? yol : "");
  function baslatSimgesi(yol, boyut) { const y = baslatSimgeYolu(yol); return y ? exeSimgesiOku(y, boyut) : ""; }
  // Başlat öğesini aç: program zaten açıksa yeniden açılmaz, öne alınır; değilse "ac" işlemiyle (makrodaki "Aç" ile aynı yol) açılır.
  // Ekran/yerleşim seçiliyse: zaten açıksa en üstteki penceresi, değilse SADECE açtıktan sonra ortaya çıkan yeni pencere taşınır
  // (açmadan önceki pencereleri not edilir; aynı programın eski penceresine dokunulmaz).
  // tip: cevabın türü (geçiş penceresi "gecisSonuc", Pencereler paneli "pencereSonuc")
  // Sel sınırı (Z7 B güvenlik): iki kapının (geçiş penceresi gecisSec, Pencereler/Başlat paneli pencereIslem) ortak noktası. Bağlantıya
  // değil CİHAZA bağlı (birkaç bağlantı açmak sınırı aşmaz): aynı öğe BASLAT_AYNI_MS'de bir, herhangi bir öğe BASLAT_HER_MS'de bir.
  // Sınır içindeki istek atılır ve "tamam" denir (çift dokunuşta program zaten açılıyor; klasör/dosya öğesinde "açık mı" bilinemez).
  const baslatSon = new Map(); // "cihaz" ya da "cihaz|yol" → zaman
  function baslatSinirda(ws, o) {
    const kim = ws.yerel ? "bilgisayar" : ws.cihaz && ws.cihaz.id ? "c:" + ws.cihaz.id : "a:" + (ws.adres || "?");
    const s = Date.now(), oge = kim + "|" + String(o.yol || "").toLowerCase();
    if (s - (baslatSon.get(kim) || 0) < BASLAT_HER_MS || s - (baslatSon.get(oge) || 0) < BASLAT_AYNI_MS) return true;
    if (baslatSon.size > 2000) for (const [a, z] of baslatSon) if (s - z >= BASLAT_AYNI_MS) baslatSon.delete(a);
    baslatSon.set(kim, s); baslatSon.set(oge, s);
    return false;
  }
  function baslatAc(ws, o, tip = "gecisSonuc") {
    if (baslatSinirda(ws, o)) return gonder(ws, { tip, ok: true });
    const yerlesecek = !!o.exe && (o.ekran > 0 || !!o.ekranKimlik || !!o.yerlesim);
    if (o.exe) {
      let d = "yok";
      try { d = programiOneAlOku(o.exe); } catch { d = "yok"; }
      if (d === "tamam") { if (yerlesecek) baslatYerlestir(o, ""); return gonder(ws, { tip, ok: true }); }
      if (d === "engel") return gonder(ws, { tip, ok: false, hata: T(ws, "sunucu.programlar.c.oneAlinamadi") });
    }
    const once = yerlesecek ? new Set(programPencereleriOku(o.exe)) : null;
    try {
      const a = adimDogrula({ tur: "ac", yol: o.yol });
      Promise.resolve(adimCalistir(a, { iptal: false }, () => Promise.resolve()))
        .then(() => { gonder(ws, { tip, ok: true }); if (yerlesecek) yeniPencereyiBekle(o, once); },
          (h) => gonder(ws, { tip, ok: false, hata: hataYazisi(ws, h) }));
    } catch (h) { gonder(ws, { tip, ok: false, hata: hataYazisi(ws, h) }); }
  }
  function yeniPencereyiBekle(o, once) {
    const bas = Date.now();
    const bak = () => {
      const yeni = programPencereleriOku(o.exe).find((a) => !once.has(a));
      if (yeni) return void setTimeout(() => baslatYerlestir(o, yeni), BASLAT_YERLES_MS);
      if (Date.now() - bas < BASLAT_BEKLE_MS) setTimeout(bak, BASLAT_BAK_MS);
    };
    setTimeout(bak, BASLAT_BAK_MS);
  }
  // Sessiz: taşınamazsa (ekran takılı değil, yerleşim uymuyor, yönetici penceresi) program yine açıktır
  function baslatYerlestir(o, adres) {
    try {
      // Kalıcı kimlik → o anki sıra numarası; takılı değilse hiçbir şey yapılmaz (program olduğu yerde kalır)
      let ekran = o.ekran || 0;
      if (o.ekranKimlik) { ekran = baslatMonitorleri().findIndex((x) => x.kimlik === o.ekranKimlik) + 1; if (!ekran) return; }
      baslatPenceresiniKoyOku(o.exe, adres, ekran, o.yerlesim);
    } catch { /* sessizce geçilir */ }
  }
  // Takılı monitörler soldan sağa { no, dikey } ve duruşa göre yerleşim adları; okunamazsa boş
  function baslatMonitorleri() { try { const z = monitorOzetiOku(); return z.monitorler.map((x) => ({ ...x, yerler: x.dikey ? z.dikey : z.yatay })); } catch { return []; } }
  function baslatSecimiDogrula(o, m) {
    if (o.tur !== "program" || !o.exe) return { hata: "sunucu.programlar.c.ekranSecilemez" };
    const e = Number(m.ekran), l = baslatMonitorleri();
    if (!Number.isInteger(e) || e < 1 || e > l.length) return { hata: "sunucu.programlar.c.ekranTakiliDegil" };
    const yer = m.yerlesim == null || m.yerlesim === "" ? "" : String(m.yerlesim);
    if (yer && !(yerlesimGecerli(yer) && l[e - 1].yerler.includes(yer))) return { hata: "sunucu.programlar.c.yerlesimYok" };
    return { ekran: e, yerlesim: yer };
  }
  // Bu bağlantıya verilen son listede kimlik (ömrü GECIS_OMRU); yoksa null
  function gecisOgesi(ws, ham) {
    const id = String(ham || "").slice(0, 16), g = ws.gecisListesi;
    return g && Date.now() - g.z < GECIS_OMRU ? g.l.find((x) => x.id === id) || null : null;
  }
  function gecisReddet(ws, cevapTip) {
    kayit.uyari("Şifresiz bağlantıdan gelen program geçişi isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
    gonder(ws, { tip: cevapTip, ok: false, liste: [], hata: T(ws, "sunucu.programlar.c.sifreli") });
  }
  function gecisMesaji(ws, m) {
    if (m.tip === "gecisListesi") {
      if (!(ws.yerel || ws.sifreli)) return gecisReddet(ws, "gecisListesi");
      const s = Date.now();
      // Çok sık istenirse liste yeniden okunmaz ama son cevap yine gönderilir (telefon cevapsız kalmasın)
      if (ws.gecisZaman && s - ws.gecisZaman < GECIS_ARALIK && ws.gecisCevap) return gonder(ws, ws.gecisCevap);
      ws.gecisZaman = s;
      try {
        const l = gecisListesiYap();
        const yer = pencereYerlesimleriOku();
        // Başlat sekmesi: listedeki her öğeye bu bağlantıya özel kısa ömürlü kimlik; yol sunucuda kalır
        const b = veri.baslat.map((x) => ({ ...x, baslat: true, id: crypto.randomBytes(6).toString("base64url") }));
        ws.gecisListesi = { z: s, l: l.concat(b) };
        ws.gecisCevap = { tip: "gecisListesi", ok: true, monitorSayisi: monitorSayisiOku(),
          liste: l.map((o) => ({ id: o.id, ad: o.ad, simge: exeSimgesiOku(o.simgeYol) || exeSimgesiOku(o.yol), pencereli: o.pencereli,
            yerlesimler: o.pencereli ? yer[o.exe] || [] : [] })),
          baslat: b.map((o) => ({ id: o.id, ad: o.ad, tur: o.tur, simge: o.tur === "program" ? baslatSimgesi(o.yol) : "" })),
          // Telefondan tek seferlik ekran seçimi için: sıra numarası, monitörün görünen adı, duruş, ana mı (aygıt yolu/kimlik gitmez)
          monitorler: b.length ? baslatMonitorleri().map((x) => ({ no: x.no, ad: x.ad, dikey: x.dikey, ana: x.ana })) : [] };
      } catch (h) { ws.gecisCevap = { tip: "gecisListesi", ok: false, liste: [], hata: hataYazisi(ws, h) }; }
      return gonder(ws, ws.gecisCevap);
    }
    // gecisPencere: { id, islem } — kimlik + sabit işlem adı. Pencere öne alınmaz.
    if (m.tip === "gecisPencere") {
      if (!(ws.yerel || ws.sifreli)) return gecisReddet(ws, "gecisPencereSonuc");
      const s = Date.now();
      if (ws.pencereZaman && s - ws.pencereZaman < PENCERE_ARALIK) return; // çok sık basış: atılır
      ws.pencereZaman = s;
      const islem = String(m.islem || "");
      if (!PENCERE_ISLEMLERI.has(islem) && !yerlesimGecerli(islem)) return gonder(ws, { tip: "gecisPencereSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.bilinmeyenIslem") });
      const o = gecisOgesi(ws, m.id);
      if (!o || !o.pencereli) return gonder(ws, { tip: "gecisPencereSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.listeEski") });
      let d;
      try { d = islem === "digerEkran" ? pencereDigerEkranaOku(o.exe) : pencereYerlestirOku(o.exe, islem); }
      catch (h) { return gonder(ws, { tip: "gecisPencereSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      // Başarılıysa pencerenin yeni monitörüne göre seçenekler de gider (başka ekrana taşınınca değişebilir)
      return gonder(ws, d === "tamam" ? { tip: "gecisPencereSonuc", ok: true, id: o.id, yerlesimler: pencereYerlesimleriOku()[o.exe] || [] }
        : { tip: "gecisPencereSonuc", ok: false, hata: PENCERE_HATA[d] || "Taşınamadı" });
    }
    // gecisSec: { id } — sadece kimlik; ad, yol ya da pencere bilgisi kabul edilmez. Başlat öğesinde isteğe bağlı ekran + yerleşim.
    if (!(ws.yerel || ws.sifreli)) return gecisReddet(ws, "gecisSonuc");
    const o = gecisOgesi(ws, m.id);
    if (!o) return gonder(ws, { tip: "gecisSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.listeEski") });
    if (o.baslat) {
      // Telefondan tek seferlik ekran/yerleşim (sadece programda): { ekran: sıra no, yerlesim: sabit ad | "" }. Kayıtlı varsayılan
      // değişmez. Numara O ANKİ monitör listesine, ad sabit listeye ve o ekranın duruşuna göre denetlenir; geçersizse reddedilir.
      if (m.ekran == null && m.yerlesim == null) return baslatAc(ws, o);
      const t = baslatSecimiDogrula(o, m);
      if (t.hata) return gonder(ws, { tip: "gecisSonuc", ok: false, hata: T(ws, t.hata) });
      return baslatAc(ws, { ...o, ekran: t.ekran, ekranKimlik: "", yerlesim: t.yerlesim });
    }
    let sonuc = "yok";
    if (o.pencereli) {
      try { sonuc = programiOneAlOku(o.exe); } catch (h) { return gonder(ws, { tip: "gecisSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      if (sonuc === "tamam") return gonder(ws, { tip: "gecisSonuc", ok: true });
      if (sonuc === "engel") return gonder(ws, { tip: "gecisSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.oneAlinamadi") });
    }
    // Penceresi yok (ya da liste açıldıktan sonra kapandı): kurulu programlar listesindeki yoluyla yeniden çalıştırılır.
    // Tek kopyalı programlar kendi penceresini açar; açmazsa kısa bildirim.
    if (!o.acYol) return gonder(ws, { tip: "gecisSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.kapanmis") });
    let acilis;
    try { acilis = programYenidenAc(o.acYol); } catch (h) { return gonder(ws, { tip: "gecisSonuc", ok: false, hata: hataYazisi(ws, h) }); }
    acilis.then(() => setTimeout(() => {
      let var_ = false;
      try { var_ = acikProgramlariOku({ baslikYok: true }).some((p) => p.exe === o.exe); } catch { /* bilinmiyor */ }
      if (ws.readyState === 1) gonder(ws, var_ ? { tip: "gecisSonuc", ok: true } : { tip: "gecisSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.penceresiYok") });
    }, GECIS_BEKLE), (h) => { if (ws.readyState === 1) gonder(ws, { tip: "gecisSonuc", ok: false, hata: hataYazisi(ws, h) }); });
  }

  // ---------- Mesajlar ----------
  const TIPLER = ["programTanimKaydet", "modSec", "ondekiSor", "programListesi", "programCoz", "programKontrol",
    "tarayiciListesi", "oyunSor", "gecisListesi", "gecisSec", "gecisPencere", "baslatKaydet", "monitorOzeti", "programSimgesi"];
  function mesaj(ws, m) {
    if (m.tip === "gecisListesi" || m.tip === "gecisSec" || m.tip === "gecisPencere") return gecisMesaji(ws, m);
    // Makro paneli açılınca telefon bir kez sorar: öndeki program bilinen bir oyun mu? Cevapta sadece { oyun } var.
    // Sürekli yoklama değil: o an bir kez okunur; bağlantı başına 2 sn'de en çok bir kez. Sadece bilgisayar ya da şifreli bağlantı.
    if (m.tip === "oyunSor") {
      if (!(ws.yerel || ws.sifreli)) return;
      const s = Date.now();
      if (ws.oyunSorZaman && s - ws.oyunSorZaman < 2000) return;
      ws.oyunSorZaman = s;
      const o = ondekiOku();
      return gonder(ws, { tip: "makroOyun", oyun: !!(o && oyunMu(o.exe)) });
    }
    if (m.tip === "modSec") {
      if (!(ws.yerel || ws.sifreli)) {
        kayit.uyari("Şifresiz bağlantıdan gelen mod seçme isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
        return gonder(ws, { tip: "modSecSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.modSifreli") });
      }
      const id = String(m.id || "");
      if (id && !veri.modlar.some((x) => x.id === id)) return gonder(ws, { tip: "modSecSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.modYok") });
      try { modDegistir(id, ws.cihaz.ad); } catch (h) { return gonder(ws, { tip: "modSecSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      return gonder(ws, { tip: "modSecSonuc", ok: true, etkin: veri.etkinMod });
    }

    // Bundan sonrakiler sadece bilgisayarın kendisi
    if (!ws.yerel) {
      reddet(ws, m.tip === "programTanimKaydet" ? "program bağlama / mod tanımı yazma" : m.tip === "baslatKaydet" ? "başlat listesi yazma" : "program bilgisi (" + m.tip + ")"); // dil-tr
      if (m.tip === "baslatKaydet") gonder(ws, { tip: "baslatKayitSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.listeSadeceBilgisayar") });
      if (m.tip === "programTanimKaydet") gonder(ws, { tip: "programKayitSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.ayarSadeceBilgisayar") });
      return;
    }

    if (m.tip === "programTanimKaydet") {
      if (typeof m.temel === "number" && m.temel !== veri.surum) {
        gonder(ws, tanimMesaji());
        return gonder(ws, { tip: "programKayitSonuc", ok: false, hata: T(ws, "sunucu.programlar.c.cakisma") });
      }
      let t;
      // % içeren eski yol sadece zaten kayıtlıysa geri kabul edilir (kayıt bozulmadan yeniden yazılabilsin); yenisi girmez
      const kayitli = new Set([...veri.baglar, ...veri.modEsleme].map((x) => x.yol).filter(Boolean)), okunamayan = yoluOkunamayan;
      try { t = tanimDogrula(m, true, (y) => kayitli.has(y)); } catch (h) { return gonder(ws, { tip: "programKayitSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      finally { yoluOkunamayan = okunamayan; }
      const onceki = veri;
      veri = { bicim: BICIM, surum: veri.surum + 1, ...t, etkinMod: t.modlar.some((x) => x.id === veri.etkinMod) ? veri.etkinMod : "", baslat: veri.baslat };
      try { yaz(); } catch (h) {
        veri = onceki;
        kayit.hata("[programlar] Kaydedilemedi", h.message);
        return gonder(ws, { tip: "programKayitSonuc", ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
      }
      if (onceki.otoGecis !== veri.otoGecis) kayit.bilgi("Otomatik geçiş " + (veri.otoGecis ? "açıldı" : "kapatıldı"));
      kayit.bilgi("Program bağlantıları ve modlar kaydedildi", `${veri.baglar.length} bağlantı, ${veri.modlar.length} mod`);
      okunamayanTazele();
      sonOndekiAnahtar = null; // yeni tanıma göre öndeki program yeniden değerlendirilsin
      if (!veri.otoGecis) sonGecis = null;
      gonder(ws, { tip: "programKayitSonuc", ok: true, surum: veri.surum });
      yerelMesaj(tanimMesaji());
      yayinla(modMesaji());
      return;
    }
    // Başlat listesinde "Ekran" seçimi için takılı monitörler (sadece bilgisayar)
    if (m.tip === "monitorOzeti") {
      try { return gonder(ws, { tip: "monitorOzeti", ok: true, ...monitorOzetiOku() }); }
      catch (h) { return gonder(ws, { tip: "monitorOzeti", ok: false, monitorler: [], yatay: [], dikey: [], hata: hataYazisi(ws, h) }); }
    }
    // Başlat listesi (Düzenleyici → Makrolar → "Başlat listesi"): sadece bilgisayar (yukarıdaki ws.yerel denetiminden geçti)
    if (m.tip === "baslatKaydet") {
      let l;
      try {
        l = baslatListesi(m.liste, true);
        yeniKomutDosyasiYok(veri.baslat, l);
        l = l.map((x) => {
          if (x.tur !== "program" || x.exe) return x;
          // Kısayolsa asıl programın adı (zaten açık mı bakmak için)
          try { const c = programCozOku(x.yol); return c && c.exe ? { ...x, exe: c.exe } : x; } catch { return x; }
        });
      } catch (h) { return gonder(ws, { tip: "baslatKayitSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      const onceki = veri.baslat;
      veri = { ...veri, baslat: l };
      try { yaz(); } catch (h) {
        veri = { ...veri, baslat: onceki };
        return gonder(ws, { tip: "baslatKayitSonuc", ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
      }
      kayit.bilgi("Başlat listesi kaydedildi", `${l.length} öğe`);
      const okunamayanSayi = yoluOkunamayan.length;
      okunamayanTazele();
      if (okunamayanSayi !== yoluOkunamayan.length) yerelMesaj(tanimMesaji());
      gonder(ws, { tip: "baslatKayitSonuc", ok: true });
      yerelMesaj(baslatTanimMesaji());
      // Bütün cihazlar: açık program geçişi penceresi listeyi yeniden ister (eski cevap kullanılmasın)
      for (const w of wss.clients) { w.gecisZaman = 0; w.gecisCevap = null; }
      yayinla({ tip: "gecisYenile" });
      return;
    }
    // "Yakala": o an öndeki program (tam yolu da: "bulunamadı" denetimi için)
    if (m.tip === "ondekiSor") {
      const o = ondekiOku();
      return gonder(ws, { ...ondekiYerelMesaji(o), tip: "ondekiCevap", yol: o ? o.yol : "" });
    }
    if (m.tip === "programListesi") {
      const tur = m.tur === "kurulu" ? "kurulu" : "acik";
      const cevap = { tip: "programListesi", tur, liste: [], hata: "" };
      try {
        cevap.liste = tur === "kurulu" ? kuruluProgramlariOku(!!m.yenile).map((p) => ({ ...p, yardimci: yardimciProgramMi(p) }))
          : acikProgramlariOku().filter((p) => p.exe !== KENDI_EXE).map((p) => ({ exe: p.exe, yol: p.yol, ad: p.baslik.slice(0, 80), yonetici: p.yonetici }));
      } catch (h) { cevap.hata = h.message; }
      return gonder(ws, cevap);
    }
    // Düğme resmi için programın simgesi: istemci sadece kurulu listedeki exe adını söyler (yol istemciden alınmaz); cevapta sadece resim gider
    if (m.tip === "programSimgesi") {
      const exe = String(m.exe || "").slice(0, 120);
      let simge = "";
      try {
        const p = kuruluProgramlariOku(false).find((x) => x.exe === exe);
        // Düğmede net görünsün diye büyük boy (96 px; O14)
        if (p) simge = (p.yol && exeSimgesiOku(p.yol, 96)) || (p.acYol && baslatSimgesi(p.acYol, 96)) || "";
      } catch { simge = ""; }
      return gonder(ws, { tip: "programSimgesi", exe, simge });
    }
    // Kurulu tarayıcılar (aşama 4b: "Site aç" işleminde tarayıcı seçimi). Sadece bilgisayardaki sayfa; yollar da gider (sadece ws.yerel).
    if (m.tip === "tarayiciListesi") {
      const cevap = { tip: "tarayiciListesi", liste: [], hata: "" };
      try { cevap.liste = tarayicilariOku().map((t) => ({ id: t.id, ad: t.ad })); } catch (h) { cevap.hata = h.message; }
      return gonder(ws, cevap);
    }
    // Sürükle-bırak ya da dosya seçme: kısayolun gösterdiği asıl programı bulur
    if (m.tip === "programCoz") {
      const yol = String(m.yol || "").slice(0, 400);
      try { return gonder(ws, { tip: "programCozSonuc", ok: true, ...programCozOku(yol) }); }
      catch (h) { return gonder(ws, { tip: "programCozSonuc", ok: false, hata: hataYazisi(ws, h) }); }
    }
    // Bağlı programlardan bilgisayarda bulunamayanlar (ekran silinmez, Düzenleyici'de işaretlenir)
    if (m.tip === "programKontrol") {
      const bulunamayan = [];
      try {
        const bilinen = new Set();
        try { kuruluProgramlariOku(false).forEach((p) => bilinen.add(p.exe)); } catch { /* yoksa sadece yol ve açık programlara bakılır */ }
        try { acikProgramlariOku().forEach((p) => bilinen.add(p.exe)); } catch { /* atlanır */ }
        const tumu = [...veri.baglar, ...veri.modEsleme];
        for (const exe of new Set(tumu.map((t) => t.exe))) {
          const yolVar = tumu.some((t) => t.exe === exe && t.yol && fs.existsSync(t.yol));
          if (!yolVar && !bilinen.has(exe)) bulunamayan.push(exe);
        }
      } catch (h) { return gonder(ws, { tip: "programKontrol", bulunamayan: [], hata: hataYazisi(ws, h) }); }
      return gonder(ws, { tip: "programKontrol", bulunamayan });
    }
  }

  kayit.bilgi("Program bağlantıları yüklendi", `${veri.baglar.length} bağlantı, ${veri.modlar.length} mod, otomatik geçiş ${veri.otoGecis ? "açık" : "kapalı"}`);
  // modVarMi / modDegistir: yönetici cihaz (yonetici.js) grubun modunu buradan değiştirir
  // Kayıtlı programlar (Başlat listesindeki programlar + program bağlamaları): otomasyonun program adımları sadece bunlardan seçilir.
  // Sadece sunucu içinde kullanılır (otomasyon.js); telefona gitmez.
  function kayitliProgramlar() {
    const l = veri.baslat.filter((b) => b.tur === "program" && b.exe).map((b) => ({ ad: b.ad, exe: b.exe, yol: b.yol }));
    for (const b of veri.baglar) if (!l.some((x) => x.exe === b.exe)) l.push({ ad: b.exe.replace(/\.exe$/i, ""), exe: b.exe, yol: b.yol || "" });
    return l;
  }
  // Görev çubuğu widget'ı (widgetlar.js): sadece pencereli programların adı ve simge dosyasının yolu. Pencere başlığı okunmaz
  // (gecisListesiYap baslikYok ile okur); yol sunucuda kalır, telefona sadece ad + simge gider.
  // Kararlı liste: bir program ancak arka arkaya OZET_DUSME yoklamada görünmezse düşer (pencere bir an gizlenince, UWP penceresi
  // askıya alınınca, simge/ad okunamayınca titremesin). Liste okunamazsa eski liste aynen kalır. Sıra ada göre (yer değiştirmez).
  // yongastream kendisi en başta "kendi: true" işaretiyle; bu sadece görünüş: geçiş/kapatma listelerinde yok (KENDI_EXE süzgeci).
  const ozet = new Map(); // anahtar (simge dosyasının yolu) → { ad, simgeYol, yok }
  function acikProgramOzeti() {
    let l = null;
    try { l = gecisListesiYap().filter((o) => o.pencereli); } catch { /* okunamadı: eski liste kalır */ }
    if (l) {
      const simdi = new Set();
      for (const o of l) {
        const simgeYol = o.simgeYol || o.yol || "", a = (simgeYol || o.exe).toLowerCase();
        simdi.add(a);
        const x = ozet.get(a);
        ozet.set(a, { ad: o.ad || (x && x.ad) || "", simgeYol, yok: 0 });
      }
      for (const [a, x] of ozet) if (!simdi.has(a) && ++x.yok >= OZET_DUSME) ozet.delete(a);
    }
    const liste = [...ozet.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr")).map((x) => ({ ad: x.ad, simgeYol: x.simgeYol }));
    return [{ ad: KENDI_AD, simgeYol: KENDI_SIMGE, kendi: true }, ...liste];
  }
  // Pencereler paneli (iş kartı L; sunucu/pencereler.js): açık (pencereli) programlar ve Başlat listesi. Sadece sunucu içinde;
  // telefona pencereler.js ad + simge + kısa ömürlü kimlik gönderir (yol, exe, pencere başlığı gitmez).
  const pencereKaynagi = {
    acikListe: () => gecisListesiYap(true).filter((o) => o.pencereli).map((o) => ({ exe: o.exe, ad: o.ad, simgeYol: o.simgeYol || o.yol || "" })),
    baslat: () => veri.baslat,
    baslatSimgeYolu,
    baslatAc: (ws, o, tip) => baslatAc(ws, o, tip),
  };
  return { mesaj, cihazGirdi, TIPLER, modDegistir, modVarMi: (id) => veri.modlar.some((x) => x.id === id), kayitliProgramlar, acikProgramOzeti, pencereKaynagi };
}
