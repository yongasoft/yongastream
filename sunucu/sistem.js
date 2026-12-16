// İşletim sistemine özel işlerin tek kapısı. Makro işlemleri (islemler.js) bilgisayara sadece buradan dokunur.
// Şimdilik sadece Windows var (sistem-windows.js). Mac eklenince burada sistem-mac.js seçilir; başka hiçbir dosya değişmez.
// Dosya ya da kütüphane yüklenemezse program yine açılır; sadece makrolar "bu bilgisayarda çalışmıyor" hatası verir.
const BOS = { tusGecerli: () => false, medyaGecerli: () => false, hepsiniBirak() {} };

let sistem = BOS, sistemHata = "";
if (process.platform === "win32") {
  try { sistem = await import("./sistem-windows.js"); }
  catch (h) { sistemHata = "Windows tuş kütüphanesi yüklenemedi: " + (h && h.message || h); }
} else sistemHata = "Makrolar şimdilik sadece Windows'ta çalışıyor";

// Kuru çalışma kipi (sadece saldırı denemesi için: araclar/saldiri-denemesi.mjs; MAKRO-PLAN §17 Aşama 3). Sadece ortam
// değişkeniyle açılır (YONGA_KURU=1), telefondan ya da ayardan açılamaz. Açıkken bilgisayara iş yaptıran her çağrı (tuş, fare,
// metin, program/dosya/site açma, ses, medya, pencere, program kapatma) yapılmaz; sadece veri klasöründeki kuru-cagrilar.jsonl'a
// "yapılacaktı" diye yazılır. Okuma ve doğrulama işlevleri (OKUMA listesi) gerçek sisteme gider. Listede olmayan her yeni işlev
// de kendiliğinden "yapılmaz, yazılır" tarafına düşer. Kip kapalıyken (normal çalışma) burası hiçbir şeyi değiştirmez.
let kuruAgTurleri = null;
if (process.env.YONGA_KURU === "1") {
  const fs = await import("node:fs"), path = await import("node:path"), { VERI } = await import("./ayarlar.js");
  const dosya = path.join(VERI, "kuru-cagrilar.jsonl");
  const OKUMA = new Set(["agKartlari", "tusGecerli", "medyaGecerli", "karakterTusu", "fareTusuGecerli", "cikisAygitlari", "sesliProgramlar", "sesDurumu",
    "ondekiProgram", "ondekiExe", "ondekiPencereNo", "surecPenceresiVar", "acikProgramlar", "programPencereleri", "kisayolCoz", "programCoz", "kuruluProgramlar", "kuruluProgramlarArkada", "tarayiciKimligiGecerli",
    "tarayicilar", "calisanSurecler", "dosyaAciklamasi", "dosyaSurumu", "surumBilgisi", "exeSimgesi", "programMenusu", "windowsAraciMi", "yoneticiIster",
    "monitorler", "monitorSayisi", "yerlesimGecerli", "pencereYerlesimleri", "pencereMonitorleri", "monitorOzeti", "medyaOturumlari", "medyaKapak", "medyaUygulamaAdi",
    "vmBul", "vmBaslat", "vmBitir", "vmTur", "vmKirli", "vmSayi", "vmYazi"]);
  const gercek = sistem;
  kuruAgTurleri = () => { try { const { tur } = JSON.parse(fs.readFileSync(path.join(VERI, "sahte-ag.json"), "utf8")); return new Map(agKartlariOku().map((k) => [k.kimlik, tur])); } catch { return new Map(); } };
  // Sahte pencere/monitör listesi (iş kartı L; Pencereler paneli denemeleri): SADECE kuru çalışmada ve veri klasöründe
  // sahte-pencereler.json varsa. Varken açık programlar, monitörler ve pencerelerin monitörü gerçek bilgisayardan okunmaz, bu
  // dosyadan gelir (her çağrıda yeniden okunur: deneme listeyi değiştirebilir). Biçim:
  //   { monitorler: [{ ad, dikey, ana }], pencereler: [{ exe, ad, ekran (1'den), yonetici, baslik, onde }] }
  // baslik, "pencere başlığı hiçbir yere gitmez" denetimi içindir: sadece başlık isteyen okumada (baslikYok yokken) döner.
  const sahteDosya = path.join(VERI, "sahte-pencereler.json");
  const sahteOku = () => { try { const o = JSON.parse(fs.readFileSync(sahteDosya, "utf8")); return o && Array.isArray(o.monitorler) && Array.isArray(o.pencereler) ? o : null; } catch { return null; } };
  const sahteYol = (exe) => "C:\\Sahte\\" + exe;
  const sahteDuruslar = () => { try { const z = gercek.monitorOzeti(); return { yatay: z.yatay, dikey: z.dikey }; } catch { return { yatay: ["tam"], dikey: ["tam"] }; } };
  const sahtePencereler = (s) => s.pencereler.filter((p, i) => p && typeof p.exe === "string" && s.pencereler.findIndex((x) => x && x.exe === p.exe) === i);
  const SAHTE = {
    acikProgramlar: (s, o) => sahtePencereler(s).map((p) => ({ exe: p.exe, yol: sahteYol(p.exe), baslik: o && o.baslikYok ? "" : String(p.baslik || ""), yonetici: !!p.yonetici, pid: 0, pencere: null })),
    // ondekiExe (program ışığı, DK Ek 1): "onde": true işaretli ilk pencere; yoksa öndeki yok
    ondekiExe: (s) => (sahtePencereler(s).find((p) => p.onde) || {}).exe || "",
    ondekiProgram: (s) => { const p = sahtePencereler(s).find((x) => x.onde); return p ? { exe: p.exe, yol: sahteYol(p.exe), pid: 0 } : null; }, // topuz profili (Topuz 2 denemesi)
    calisanSurecler: () => [], kuruluProgramlar: () => [], kuruluProgramlarArkada: () => Promise.resolve([]), programPencereleri: () => [], exeSimgesi: () => "",
    dosyaAciklamasi: (s, yol) => (sahtePencereler(s).find((p) => sahteYol(p.exe) === yol) || {}).ad || "",
    monitorSayisi: (s) => s.monitorler.length,
    monitorOzeti: (s) => ({ monitorler: s.monitorler.map((m, i) => ({ no: i + 1, kimlik: String(i + 1).padStart(16, "0"), ad: String(m.ad || ""), dikey: !!m.dikey, ana: !!m.ana })), ...sahteDuruslar() }),
    pencereYerlesimleri: (s) => { const d = sahteDuruslar(), r = {}; for (const p of sahtePencereler(s)) { const m = s.monitorler[(p.ekran || 1) - 1]; if (m) r[p.exe] = m.dikey ? d.dikey : d.yatay; } return r; },
    pencereMonitorleri: (s) => { const r = {}; for (const p of sahtePencereler(s)) if (s.monitorler[(p.ekran || 1) - 1]) r[p.exe] = p.ekran || 1; return r; },
  };
  sistem = new Proxy({}, {
    get(_, ad) {
      if (typeof ad !== "string") return undefined;
      if (Object.hasOwn(SAHTE, ad)) { const s = sahteOku(); if (s) return (...a) => SAHTE[ad](s, ...a); }
      if (OKUMA.has(ad)) return typeof gercek[ad] === "function" ? gercek[ad].bind(gercek) : undefined;
      return (...arg) => {
        try { fs.appendFileSync(dosya, JSON.stringify({ zaman: Date.now(), islev: ad, arg: JSON.stringify(arg).slice(0, 500) }) + "\n"); } catch { /* önemsiz */ }
      };
    },
  });
  console.log("[kuru] Kuru çalışma kipi açık: bilgisayara tuş/fare/program işi gönderilmez, " + dosya + " dosyasına yazılır");
}

// İşlem çalıştırmadan önce çağrılır: sistem hazır değilse anlaşılır bir hata verir
export function sistemAl() {
  if (sistemHata) throw new Error(sistemHata);
  return sistem;
}
export function sistemDurumu() { return { hazir: !sistemHata, hata: sistemHata }; }
// Kayıt sırasında doğrulama için (sistem hazır olmasa da çalışır)
export function tusGecerli(kod) { return sistem.tusGecerli(kod); }
export function medyaGecerli(ad) { return sistem.medyaGecerli(ad); }
export function hepsiniBirak() { try { sistem.hepsiniBirak(); } catch { /* temizlik */ } }
// Dokunmatik yüzeyde basılı kalmış fare tuşu (sürükleme) bırakılır. Hata vermez.
export function fareBirak() { try { if (sistem.fareBirak) sistem.fareBirak(); } catch { /* temizlik */ } }
// Topuzun "imlecin altındaki değer" sürüklemesi sürüyorsa bırakır (fare tuşu + imleç eski yerine). Hata vermez.
export function imlecSuruklemeBitir() { try { if (sistem.suruklemeBitir) sistem.suruklemeBitir(); } catch { /* temizlik */ } }
// Ses durumu (yoklama için). Sistem hazır değilse ya da okunamazsa null: düğmeler durum göstermez, sadece "basıldı" tepkisi verir.
export function sesDurumuOku(programlar) {
  if (sistemHata || typeof sistem.sesDurumu !== "function") return null;
  try { return sistem.sesDurumu(programlar); } catch { return null; }
}

// ---- Öndeki program ve program listeleri (aşama 4) ----
// Okunamazsa null (öndeki) ya da hata (listeler). Sonuçlardaki pencere başlıkları kayda yazılmaz, telefona gönderilmez.
export function ondekiOku() {
  if (sistemHata || typeof sistem.ondekiProgram !== "function") return null;
  try { return sistem.ondekiProgram(); } catch { return null; }
}
// Öndeki programın sadece dosya adı (program ışığı; başlık okunmaz). Okunamazsa "".
export function ondekiExeOku() {
  if (sistemHata || typeof sistem.ondekiExe !== "function") return "";
  try { return String(sistem.ondekiExe() || ""); } catch { return ""; }
}
// o.baslikYok: pencere başlığı hiç okunmaz (program geçişi)
export function acikProgramlariOku(o) { return sistemAl().acikProgramlar(o); }
export function kuruluProgramlariOku(yenile) { return sistemAl().kuruluProgramlar(yenile); }
// Aynısı, programı kilitlemeden (dilim dilim; Promise). yenile yoksa son tarama hemen döner (kısayol çekme penceresi, Z9 A1).
export function kuruluProgramlariArkadaOku(yenile) { return sistemAl().kuruluProgramlarArkada(yenile); }
export function programCozOku(yol) { return sistemAl().programCoz(yol); }
// Kısayol (.lnk) → { hedef, argumanlar } (Windows'un kendi IShellLinkW nesnesiyle; çalıştırmaz, sadece okur). Okunamazsa hata.
export function kisayolCozOku(yol) { return sistemAl().kisayolCoz(yol); }

// ---- Program geçişi (aşama 4d). Başlık okunmaz; simge/açıklama okunamazsa boş döner. ----
export function calisanSurecleriOku() { return sistemAl().calisanSurecler(); }
// Ağ sayaçları (10d ağ widget'ı): { alinan, gonderilen } bayt toplamı ya da null. Kuru çalışmada gerçek ağ okunmaz, sahte değer artar.
let kuruAg = null;
export function agSayaclariOku() {
  if (process.env.YONGA_KURU === "1") {
    if (!kuruAg) kuruAg = { alinan: 0, gonderilen: 0 };
    kuruAg.alinan += Math.round(1e6 + Math.random() * 4e6); kuruAg.gonderilen += Math.round(2e5 + Math.random() * 8e5);
    return { ...kuruAg };
  }
  try { return sistem.agSayaclari ? sistem.agSayaclari() : null; } catch { return null; }
}
// Ağ kartları (ag.js): [{ kimlik, adresler, gecitler }]; okunamazsa boş liste
export function agKartlariOku() { try { return sistem.agKartlari ? sistem.agKartlari() : []; } catch { return []; } }
// Ağın türü (ag.js): Map(kart kimliği → "ortak" | "ozel" | "etki"); okunamazsa boş. Kuru çalışmada Windows'a sorulmaz: veri klasöründeki
// sahte-ag.json { tur } varsa bütün kartlar o türdendir.
export function agTurleriOku() {
  if (kuruAgTurleri) return kuruAgTurleri();
  try { return sistem.agTurleri ? sistem.agTurleri() : new Map(); } catch { return new Map(); }
}
export function agAyariAcOku() { return sistemAl().agAyariAc(); }
export function exeSimgesiOku(yol, boyut) { try { return sistem.exeSimgesi ? sistem.exeSimgesi(yol, boyut) : ""; } catch { return ""; } }
// Kısayol tarama (O14): açık programın klasik menüsündeki kısayollar; okunamazsa boş liste
export function programMenusuOku(exe) { try { return sistem.programMenusu ? sistem.programMenusu(exe) : []; } catch { return []; } }
export function dosyaAciklamasiOku(yol) { try { return sistem.dosyaAciklamasi ? sistem.dosyaAciklamasi(yol) : ""; } catch { return ""; } }
// Kısayol çekme: exe'nin sürümü; ayar dosyasındaki tuş yazısının bu klavye düzenindeki fiziksel tuşu (null: yok)
export function dosyaSurumuOku(yol) { try { return sistem.dosyaSurumu ? sistem.dosyaSurumu(yol) : ""; } catch { return ""; } }
export function karakterTusuOku(harf) { try { return sistem.karakterTusu ? sistem.karakterTusu(harf) : null; } catch { return null; } }
export function programiOneAlOku(exe) { return sistemAl().programiOneAl(exe); }
export function programKapatOku(exe) { return sistemAl().programKapat(exe); }
// Sunucunun kendi listesinden gelen yol (kurulu programın kısayolu ya da exe'si); telefondan yol gelmez. Promise döner;
// yönetici izni penceresi hiçbir zaman açılmaz (sistem-windows.js programYenidenCalistir).
export function programYenidenAc(yol) { return sistemAl().programYenidenCalistir(yol); }
// Klasörden düğme (DK3): denetlenmiş exe + denetlenmiş argüman dizisi, kabuksuz (Promise); denetlenmiş oyun mağazası adresi.
// Kuru çalışmada yapılmaz, kuru-cagrilar.jsonl'a "programBaslat" / "oyunAdresiAc" + argümanlarıyla yazılır.
export function programBaslatOku(exe, argler) { return sistemAl().programBaslat(exe, argler); }
export function oyunAdresiAcOku(adres) { return sistemAl().oyunAdresiAc(adres); }
// Exe'nin sürüm bilgisindeki asıl ve iç adı (önbelleksiz): { var_, asil, ic }. Okunamazsa var_: false.
export function surumBilgisiOku(yol) { try { return sistem.surumBilgisi ? sistem.surumBilgisi(yol) : { var_: false, asil: "", ic: "" }; } catch { return { var_: false, asil: "", ic: "" }; } }
// Exe yönetici izni istiyor mu (bildirimi okunur). Okunamazsa "evet" (şüphede ret).
export function yoneticiIsterOku(yol) { try { return sistemAl().yoneticiIster(yol); } catch { return true; } }
// Pencere yerleştirme (4d ek). Pencere öne alınmaz. Okunamazsa tek monitör sayılır.
export function monitorSayisiOku() { try { return sistem.monitorSayisi ? sistem.monitorSayisi() : 1; } catch { return 1; } }
export function pencereDigerEkranaOku(exe) { return sistemAl().pencereDigerEkrana(exe); }
// { exe: [yerleşim adı] } (okunamazsa boş: telefonda yerleştir düğmesi çıkmaz)
export function pencereYerlesimleriOku() { try { return sistem.pencereYerlesimleri ? sistem.pencereYerlesimleri() : {}; } catch { return {}; } }
export function yerlesimGecerli(ad) { return typeof sistem.yerlesimGecerli === "function" && sistem.yerlesimGecerli(ad); }
export function pencereYerlestirOku(exe, ad) { return sistemAl().pencereYerlestir(exe, ad); }
// Pencereler paneli (L): { exe: monitör sıra no }; okunamazsa boş (program ilk ekranda gösterilir)
export function pencereMonitorleriOku() { try { return sistem.pencereMonitorleri ? sistem.pencereMonitorleri() || {} : {}; } catch { return {}; } }
// Kuru çalışma kipi açık mı (iş yapan çağrılar yapılmaz, sonuçları boş döner; Pencereler paneli "yapıldı" sayar)
export const KURU = process.env.YONGA_KURU === "1";
// Başlat listesi: "şu ekranda / şu yerleşimde aç". Okunamazsa boş liste (yeni pencere aranmaz).
export function programPencereleriOku(exe) { try { return sistem.programPencereleri ? sistem.programPencereleri(exe) : []; } catch { return []; } }
export function baslatPenceresiniKoyOku(exe, adres, ekran, ad) { return sistemAl().baslatPenceresiniKoy(exe, adres, ekran, ad); }
export function monitorOzetiOku() { return sistemAl().monitorOzeti(); }
// Windows'un kendi aracı mı (ucuz: sadece yol). Okunamazsa "evet".
export function windowsAraciOku(yol) { try { return sistemAl().windowsAraciMi(yol); } catch { return true; } }
// Windows'un kendi aracı / yönetici izni isteyen exe (exe dosyası okunur; sadece birkaç aday için). Okunamazsa "evet": listeye girmez.
export function gecisteGizliMi(yol) {
  try { return sistemAl().windowsAraciMi(yol) || sistemAl().yoneticiIster(yol); } catch { return true; }
}

// ---- OBS'i programla birlikte açma: "calisiyor" | "baslatildi" | "bulunamadi" (sistem hazır değilse hata) ----
export function obsBirlikteBaslat() { return sistemAl().obsBirlikteBaslat(); }
// ---- "OBS'i bağla" (gold 13; ilk-acilis.js): OBS açık mı, kurulu mu. Okunamazsa açık: "kapalıyken yaz" kuralı bozulmasın.
// Kuru çalışmada kurulu mu sorusu gerçek bilgisayara gitmez (OKUMA listesinde değil, boş döner); açık mı sorusu sahte pencere listesinden.
const OBS_SURECI = /^obs(64|32)?\.exe$/i;
export function obsCalisiyorOku() {
  try { if (sistemAl().calisanSurecler().some((s) => OBS_SURECI.test(s.exe || ""))) return true; } catch { return true; }
  try { return sistemAl().acikProgramlar({ baslikYok: true }).some((p) => OBS_SURECI.test(p.exe || "")); } catch { return true; }
}
export function obsKuruluOku() { try { return sistemAl().obsKurulu() === true; } catch { return false; } }

// ---- Kurulu tarayıcılar (aşama 4b) ----
export function tarayicilariOku() { return sistemAl().tarayicilar(); }
// Kayıt sırasında doğrulama (sistem hazır olmasa da çalışır): sadece kimliğin biçimi; varlığı çalıştırma anında denetlenir
export function tarayiciKimligiGecerli(id) {
  return typeof sistem.tarayiciKimligiGecerli === "function" ? sistem.tarayiciKimligiGecerli(id) : typeof id === "string" && /^[^\\/"\u0000-\u001f]{1,100}$/.test(id);
}

// ---- Windows'un ortak medya bilgisi (O7; medya.js). Sistem hazır değilse boş liste; komut hata verir. ----
export function medyaDestekli() { return !sistemHata && typeof sistem.medyaOturumlari === "function"; }
export async function medyaOturumlariOku() { return medyaDestekli() ? sistem.medyaOturumlari() : []; }
export async function medyaKapakOku(kimlik) { try { return medyaDestekli() ? await sistem.medyaKapak(kimlik) : ""; } catch { return ""; } }
export function medyaUygulamaAdiOku(kimlik) { try { return sistem.medyaUygulamaAdi ? sistem.medyaUygulamaAdi(kimlik) : "Uygulama"; } catch { return "Uygulama"; } }
export async function medyaKomutuGonder(kimlik, islem, saniye) { return sistemAl().medyaKomutu(kimlik, islem, saniye); }

// ---- Voicemeeter (4b; voicemeeter.js). Kurulu değilse / sistem hazır değilse "" ya da 0 döner, hata vermez. Yazma (vmYazOku,
// vmKomutOku) hata verebilir; kuru çalışma kipinde yapılmaz, kuru-cagrilar.jsonl'a yazılır. ----
function vmVar(ad) { return !sistemHata && typeof sistem[ad] === "function"; }
export function vmBulOku() { try { return vmVar("vmBul") ? sistem.vmBul() : ""; } catch { return ""; } }
// Kuru çalışma kipinde (kopya sunucuyla denetim) gerçek Voicemeeter'a bağlanılmaz: "kurulu ama kapalı" gibi davranılır
export function vmBaslatOku(dll) { if (process.env.YONGA_KURU === "1") return 1; return vmVar("vmBaslat") ? sistem.vmBaslat(dll) : -1; }
export function vmBitirOku() { try { if (vmVar("vmBitir")) sistem.vmBitir(); } catch { /* kapanıyor */ } }
export function vmTurOku() { try { return vmVar("vmTur") ? sistem.vmTur() : 0; } catch { return 0; } }
export function vmKirliOku() { try { return vmVar("vmKirli") ? sistem.vmKirli() : -2; } catch { return -2; } }
export function vmSayiOku(ad) { try { return vmVar("vmSayi") ? sistem.vmSayi(ad) : null; } catch { return null; } }
export function vmYaziOku(ad) { try { return vmVar("vmYazi") ? sistem.vmYazi(ad) : ""; } catch { return ""; } }
export function vmYazOku(ad, deger) { return sistemAl().vmYaz(ad, deger); }
export function vmKomutOku(betik) { return sistemAl().vmKomut(betik); }
