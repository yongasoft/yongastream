// Kısayol çekme (MAKRO-PLAN aşama 5; O14 "Programları tara"): kurulu bir programın kısayollarını İŞ ADIYLA listeler; Düzenleyici
// bunları düğmeye çevirir.
//
// O14: liste BÜTÜN kurulu programlar ve oyunlardır (Başlat menüsü, Windows kaydı, Mağaza, Steam/Epic kütüphaneleri), simgeleriyle.
//   Özel tanıma parçası olan programda (aşağıdaki PARCALAR) parçanın ayrıntılı listesi gelir; olmayanda genel tarama
//   (kisayollar/genel.js: programın kendi dosyaları) + açıksa programın menüsü. Her programın sonuna, aynı tuşu kullanmayan
//   "ortak kısayollar" (kopyala, kaydet, tam ekran…) eklenir. Her işin kaynağı: "ozel" | "program" | "menu" | "ortak".
//   Liste penceresi düğmeye koymak için programın büyük simgesini de (96 px) getirir.
//
// Özel parça yapısı:
//   - Her program ayrı küçük "tanıma parçası"dır: sunucu/kisayollar/<program>.js. Parça şunları bilir: hangi exe, hangi sürüm(ler),
//     standart kısayol listesi (iş adı İngilizce + Türkçe, tuş, bizim simgemizin adı, kategori; listenin kaynağı ve sürümü) ve
//     programın kendi ayar dosyalarının SABİT klasör kalıbı ile okuyucusu. Yeni program = yeni parça + aşağıdaki PARCALAR'a bir satır.
//   - Katmanlar: (1) parçadaki standart liste → (2) programın kurulumla gelen varsayılan dosyası (varsa; dil/klavyeye göre doğru
//     tuşlar) → (3) kullanıcının değiştirdikleri (programın ayar dosyası). Sonraki katman öncekinin üstüne yazar.
//   - Dosya okuma sadece parçanın bildiği sabit klasörlerde, salt okuma; kullanıcıdan/telefondan yol alınmaz. Telefon ve tarayıcı
//     sadece listedeki kurulum kimliğini (parça + sürüm) seçer.
//   - Sonuç fiziksel tuş adlarıdır (KeyboardEvent.code); düğme bugünkü "tus" makro işlemiyle çalışır (yeni gönderme yolu yok).
//     Ayar dosyasında YAZI olarak duran tuş ("Ü", "*") bu bilgisayarın klavye düzeninde fiziksel tuşa çevrilir (sistem.js
//     karakterTusuOku). Standart listedeki tuşlar ABD klavyesindeki yere göre yazılıdır ("[" = BracketLeft).
//   - Sadece bilgisayardaki sayfa (ws.yerel) sorar; kısayol listesi telefona gitmez. Okumada hata olursa o program boş gelir.
import { kayit } from "./kayit.js";
import { gonder } from "./yayin.js";
import { kuruluProgramlariArkadaOku, exeSimgesiOku, dosyaSurumuOku, karakterTusuOku, tusGecerli, programMenusuOku } from "./sistem.js";
import { yardimciProgramMi } from "./programlar.js";
import { kisayolAra, ORTAK, simgeTahmin } from "./kisayollar/genel.js";
import photoshop from "./kisayollar/photoshop.js";
import blender from "./kisayollar/blender.js";
import premiere from "./kisayollar/premiere.js";
import afterEffects from "./kisayollar/aftereffects.js";
import { T } from "./dil.js";

// Lightroom ve DaVinci Resolve yok (Topuz 2): kullanıcının bilgisayarında okunabilir bir kısayol dosyaları bulunamadı/doğrulanamadı
// (isler/D-topuz-2.md "Kalan"); genel tarama ve ortak kısayollar onlar için de çalışır.
const PARCALAR = [photoshop, blender, premiere, afterEffects];
const EN_COK_TUS = 5;

// ---- Tuş yazısı → fiziksel tuşlar ----
const DEGISTIRICI = { ctrl: "ControlLeft", control: "ControlLeft", shift: "ShiftLeft", alt: "AltLeft" };
const ADLI = {
  space: "Space", tab: "Tab", enter: "Enter", return: "Enter", esc: "Escape", escape: "Escape", backspace: "Backspace",
  del: "Delete", delete: "Delete", ins: "Insert", insert: "Insert", home: "Home", end: "End", pgup: "PageUp", "page up": "PageUp",
  pageup: "PageUp", pgdn: "PageDown", "page down": "PageDown", pagedown: "PageDown", up: "ArrowUp", down: "ArrowDown",
  left: "ArrowLeft", right: "ArrowRight",
};
// ABD klavyesi: işaret → [tuş, Shift]
const ABD = { "[": ["BracketLeft"], "]": ["BracketRight"], "{": ["BracketLeft", 1], "}": ["BracketRight", 1], ";": ["Semicolon"],
  ":": ["Semicolon", 1], "'": ["Quote"], "\"": ["Quote", 1], ",": ["Comma"], "<": ["Comma", 1], ".": ["Period"], ">": ["Period", 1],
  "/": ["Slash"], "?": ["Slash", 1], "-": ["Minus"], "_": ["Minus", 1], "=": ["Equal"], "+": ["Equal", 1], "`": ["Backquote"],
  "\\": ["Backslash"], " ": ["Space"] };
const ETIKET = { ControlLeft: "Ctrl", ShiftLeft: "Shift", AltLeft: "Alt", Space: "Boşluk", Escape: "Esc", Backspace: "Geri sil",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", PageUp: "Page Up", PageDown: "Page Down" };

// ---- Yasak birleşimler (Topuz 2 inceleme bulgusu 3) ----
// Başka programdan alınan ya da telefondan seçilen kısayol bunlardan biri olamaz: öndeki pencereyi kapatır (Alt+F4), pencere değiştirir
// (Alt+Tab, Alt+Esc), Başlat'ı / Görev Yöneticisi'ni açar (Ctrl+Esc, Ctrl+Shift+Esc) ya da güvenlik ekranını ister (Ctrl+Alt+Delete).
// Sabitlenmiş profil başka öndeki programa da gönderdiği için dosyadan gelene güvenilmez. Tek liste: kısayol dosyası okuyucuları
// (listeYap, genelListe) ve telefonun tuş listesi (topuz.js telefonTusuGecerli). Bilgisayarda tuşa basarak yakalama etkilenmez.
const YASAK = [["AltLeft", "F4"], ["AltLeft", "Tab"], ["AltLeft", "Escape"], ["ControlLeft", "Escape"], ["ControlLeft", "AltLeft", "Delete"]];
export function yasakBirlesim(kodlar) {
  const k = new Set(Array.isArray(kodlar) ? kodlar.map((x) => String(x).replace(/Right$/, "Left")) : []);
  return YASAK.some((y) => y.every((x) => k.has(x)));
}

// "Alt+Shift+Ctrl+Ü", "Ctrl++", "F12", "B". duzen: "abd" (standart liste) ya da "yerel" (programın dosyası; bu bilgisayarın düzeni).
// Sonuç { kodlar, etiket } ya da null (çevrilemedi: o tuş bu klavyede yok).
// karakterIzin (sadece topuz, "yerel"): işaret bu düzende AltGr istiyorsa (Türkçe Q'da "\", "[", "]") { kodlar: değiştiriciler,
// karakter, etiket } döner; basarken düzene göre AltGr eklenir (islemler.js tus.karakter → sistem-windows.js karakterKisayolGonder).
export function tusYazisiCoz(yazi, duzen, karakterIzin) {
  let y = String(yazi || "").trim();
  if (!y || y.length > 40) return null;
  const deg = new Set(), etiket = [];
  for (;;) {
    const m = /^(ctrl|control|shift|alt)\+(?=.)/i.exec(y);
    if (!m) break;
    deg.add(DEGISTIRICI[m[1].toLowerCase()]); y = y.slice(m[0].length);
  }
  let kod = "", shift = false, ad = y;
  if (/^f([1-9]|1\d|2[0-4])$/i.test(y)) kod = y.toUpperCase();
  else if (ADLI[y.toLowerCase()]) kod = ADLI[y.toLowerCase()];
  else if (/^num(pad)?\s*\d$/i.test(y)) kod = "Numpad" + y.slice(-1);
  else if (y.length === 1) {
    const kucuk = y.toLowerCase(), harfMi = kucuk !== y.toUpperCase() || /^[a-z]$/i.test(y); // büyük/küçük hali olan: harf
    if (duzen === "abd") {
      if (/^[a-z]$/i.test(y)) kod = "Key" + y.toUpperCase();
      else if (/^\d$/.test(y)) kod = "Digit" + y;
      else if (ABD[y]) { kod = ABD[y][0]; shift = !!ABD[y][1]; }
    } else {
      // Harf: dosyada büyük yazılır ama Shift demek değildir ("Ctrl+N"). Türkçe kuralıyla değil (I → i: Türkçe Q'da ayrı tuş, "ı" ayrıca yazılır).
      const t = karakterTusuOku(harfMi ? kucuk : y);
      if (t) { kod = t.kod; shift = !harfMi && t.shift; }
      else if (karakterIzin && !harfMi && /^[!-~¡-ɏ]$/.test(y)) {
        const kodlar = ["ControlLeft", "ShiftLeft", "AltLeft"].filter((d) => deg.has(d));
        return { kodlar, karakter: y, etiket: kodlar.map((d) => ETIKET[d]).concat(y).join(" + ") };
      }
    }
    ad = harfMi ? kucuk.toLocaleUpperCase("tr") : y; // "i" → "İ", "ı" → "I": klavyedeki tuşun üstünde yazan
  }
  if (!kod || !tusGecerli(kod)) return null;
  // Yazının kendisi Shift istiyorsa (Türkçe Q'da ":") etikette ayrıca "Shift" yazmaz; gönderilen tuşlara eklenir
  ["ControlLeft", "ShiftLeft", "AltLeft"].filter((d) => deg.has(d)).forEach((d) => etiket.push(ETIKET[d]));
  if (shift) deg.add("ShiftLeft");
  const kodlar = ["ControlLeft", "ShiftLeft", "AltLeft"].filter((d) => deg.has(d));
  kodlar.push(kod);
  etiket.push(ETIKET[kod] || (/^Key|^Digit/.test(kod) && duzen === "abd" ? kod.slice(-1) : ad));
  return kodlar.length > EN_COK_TUS ? null : { kodlar, etiket: etiket.join(" + ") };
}

// ---- Kurulumlar ----
// Parça kurulumları kendi sabit klasörlerinden bulur; Windows'un kurulu programlar listesi (mevcut okuma) yardımcıdır.
function kurulumlar(kurulu) {
  const l = [];
  for (const p of PARCALAR) {
    let bulunan = [];
    try { bulunan = p.kurulumlar(kurulu.filter((k) => p.exe.includes(k.exe))) || []; } catch (h) { kayit.uyari("[kisayollar] " + p.id + " kurulumları okunamadı", h.message); }
    bulunan.forEach((k) => l.push({ ...k, parca: p, id: p.id + ":" + k.anahtar }));
  }
  return l;
}

// simgesiz: topuz için (büyük simge okunmaz)
function listeYap(k, simgesiz) {
  const p = k.parca;
  let okunan = { varsayilan: null, kullanici: null, kullaniciDurum: "yok" };
  try { okunan = p.oku(k) || okunan; } catch (h) { kayit.uyari("[kisayollar] " + p.id + " ayar dosyası okunamadı", h.message); okunan.kullaniciDurum = "okunamadi"; }
  const cevir = (yazilar) => {
    for (const y of yazilar || []) { const c = tusYazisiCoz(y, p.duzen || "yerel", simgesiz); if (c && !yasakBirlesim(c.kodlar)) return c; }
    return null;
  };
  const kategoriler = p.kategoriler.map((ad) => ({ ad, isler: [] }));
  let degisen = 0;
  for (const is of p.isler) {
    const anahtar = p.eslesme(is);
    let tus = tusYazisiCoz(is.tus, "abd"), varsayilan = tus;
    if (okunan.varsayilan && okunan.varsayilan.has(anahtar)) { const y = okunan.varsayilan.get(anahtar); tus = y.length ? cevir(y) : null; varsayilan = tus; }
    let degisti = false;
    if (okunan.kullanici && okunan.kullanici.has(anahtar)) {
      const y = okunan.kullanici.get(anahtar), c = y.length ? cevir(y) : null;
      degisti = (c ? c.kodlar.join("+") : "") !== (varsayilan ? varsayilan.kodlar.join("+") : "");
      tus = c;
    }
    if (degisti) degisen++;
    const kat = kategoriler.find((x) => x.ad === is.kat) || kategoriler[kategoriler.length - 1];
    kat.isler.push({ id: is.id, ad: is.ad, adEn: is.adEn, simge: is.simge, kodlar: tus ? tus.kodlar : [], etiket: tus ? tus.etiket : "",
      degisti, cift: is.cift || "", yon: is.yon || "", kaynak: "ozel", ...(tus && tus.karakter ? { karakter: tus.karakter } : {}) });
  }
  const dolu = kategoriler.filter((x) => x.isler.length);
  const ortak = ortakKategoriler(dolu);
  return { tip: "kisayolListesi", id: k.id, ad: k.ad, kisaAd: p.kisaAd || p.ad, surum: k.surum, exe: k.exe, kaynak: p.kaynak, hazirlanan: p.hazirlanan,
    ciftler: { ...ORTAK_CIFT_AD, ...(p.ciftler || {}) }, ozel: true,
    varsayilan: okunan.varsayilan ? "kurulum" : "liste", kullanici: okunan.kullaniciDurum, degisen,
    sayilar: { ozel: dolu.reduce((t, x) => t + x.isler.length, 0), program: 0, menu: 0, ortak: ortak.reduce((t, x) => t + x.isler.length, 0) },
    simgeBuyuk: simgesiz ? "" : exeSimgesiOku(k.exeYol, 96), kategoriler: dolu.concat(ortak) };
}

// ---- Topuz (O6): bir parçanın işlerinin ŞU ANKİ tuşları ----
// Kurulumun kendi (dil) dosyası + kullanıcının değiştirdikleri, bu bilgisayarın klavye düzeninde fiziksel tuş olarak:
// Map(iş kimliği → { kodlar, karakter? }). Türkçe Photoshop'ta "Fırçayı büyüt" "*" olduğu gibi. exeYol: öndeki programın yolu (birden çok
// sürüm kuruluysa o sürümün dosyası). 30 sn saklanır; okunamazsa boş Map (topuz profildeki karakter tuşuna düşer).
const isOnbellek = new Map(), IS_SAKLA_MS = 30000;
export function parcaVarMi(id) { return PARCALAR.some((p) => p.id === id); }
export function isTuslari(parcaId, exeYol) {
  const yol = String(exeYol || "").toLowerCase(), anahtar = parcaId + "|" + yol, simdi = Date.now(), o = isOnbellek.get(anahtar);
  if (o && simdi - o.z < IS_SAKLA_MS) return o.m;
  const m = new Map(), p = PARCALAR.find((x) => x.id === parcaId);
  if (p) {
    try {
      const l = kurulumlar([]).filter((k) => k.parca === p);
      const k = l.find((x) => yol && String(x.exeYol || "").toLowerCase() === yol) || l[0];
      if (k) for (const kat of listeYap(k, true).kategoriler) for (const is of kat.isler) {
        if (is.kaynak === "ozel" && (is.kodlar.length || is.karakter)) m.set(is.id, is.karakter ? { kodlar: is.kodlar, karakter: is.karakter } : { kodlar: is.kodlar });
      }
    } catch (h) { kayit.uyari("[kisayollar] Topuz için kısayollar okunamadı", parcaId + ": " + h.message); }
  }
  if (isOnbellek.size > 20) isOnbellek.clear();
  isOnbellek.set(anahtar, { z: simdi, m });
  return m;
}

// Ortak kısayollar: listede aynı tuşu kullanan iş yoksa eklenir (programın kendi kısayolu önce gelir).
// Tekerlek/kaydırıcı için çiftler (artır ↔ azalt): yakınlaştırma, sekmeler, geri al / yinele
const ORTAK_CIFT = { "Yakınlaştır": ["ortakYakin", "arti"], "Uzaklaştır": ["ortakYakin", "eksi"], "Sonraki sekme": ["ortakSekme", "arti"],
  "Önceki sekme": ["ortakSekme", "eksi"], "Yinele": ["ortakGecmis", "arti"], "Geri al": ["ortakGecmis", "eksi"] };
const ORTAK_CIFT_AD = { ortakYakin: "Yakınlaştırma", ortakSekme: "Sekmeler", ortakGecmis: "Geri al / yinele" };
function ortakKategoriler(kategoriler) {
  const kullanilan = new Set();
  kategoriler.forEach((k) => k.isler.forEach((is) => { if (is.kodlar.length) kullanilan.add(is.kodlar.join("+")); }));
  const l = [];
  ORTAK.forEach((o, i) => {
    const c = tusYazisiCoz(o.tus, o.duzen);
    if (!c || kullanilan.has(c.kodlar.join("+"))) return;
    kullanilan.add(c.kodlar.join("+"));
    const ad = "Ortak · " + o.kat;
    let k = l.find((x) => x.ad === ad);
    if (!k) { k = { ad, isler: [] }; l.push(k); }
    const cift = ORTAK_CIFT[o.ad] || ["", ""];
    k.isler.push({ id: "ortak" + i, ad: o.ad, adEn: "", simge: o.simge, kodlar: c.kodlar, etiket: c.etiket, degisti: false, cift: cift[0], yon: cift[1], kaynak: "ortak" });
  });
  return l;
}

// ---- Programları tara (O14): bütün kurulu programlar ve oyunlar. Özel parçası olan programın yerine parçanın kurulumları
// (sürüm sürüm) gelir. Kimlik: "p:<exe adı>" (genel) ya da "<parça>:<kurulum>" (özel); yol istemciye gitmez.
// Tarama programı kilitlemez (sistem.js kuruluProgramlariArkadaOku, Z9 A1); yenile yoksa son tarama kullanılır.
async function taramaListesi(yenile) {
  let kurulu = [];
  try { kurulu = await kuruluProgramlariArkadaOku(!!yenile); } catch { /* özel parçalar kendi klasörlerine bakar */ }
  const ozel = kurulumlar(kurulu);
  const ozelExe = new Set(ozel.map((k) => k.exe));
  const l = ozel.map((k) => ({ ...k, ozel: true }));
  for (const p of kurulu) {
    if (ozelExe.has(p.exe) || !/^[A-Za-z]:\\.*\.exe$/i.test(p.yol || "")) continue;
    l.push({ id: "p:" + p.exe, ad: p.ad, exe: p.exe, exeYol: p.yol, oyun: !!p.oyun, yardimci: !p.oyun && yardimciProgramMi(p) });
  }
  return l;
}

const SIMGE_PARTI = 20; // bir partide okunan simge (I14: sunucu uzun süre durmasın)
// Özel parçası olmayan program: programın kendi dosyaları → açıksa menüsü → ortak
const EN_COK_KATEGORI = 16;
function genelListe(k) {
  const kategoriler = [], goruldu = new Set(), sayilar = { ozel: 0, program: 0, menu: 0, ortak: 0 };
  const ekle = (ad, yazi, kat, kaynak) => {
    ad = String(ad || "").replace(/[ -]/g, "").trim().slice(0, 40);
    const c = ad ? tusYazisiCoz(yazi, "yerel") : null;
    if (!c || yasakBirlesim(c.kodlar)) return;
    const anahtar = ad.toLocaleLowerCase("tr") + "|" + c.kodlar.join("+");
    if (goruldu.has(anahtar)) return;
    goruldu.add(anahtar);
    let kt = kategoriler.find((x) => x.ad === kat);
    if (!kt) { kt = kategoriler.length < EN_COK_KATEGORI ? { ad: kat, isler: [] } : kategoriler[kategoriler.length - 1]; if (!kategoriler.includes(kt)) kategoriler.push(kt); }
    kt.isler.push({ id: kaynak + sayilar[kaynak], ad, adEn: "", simge: simgeTahmin(ad), kodlar: c.kodlar, etiket: c.etiket, degisti: false, cift: "", yon: "", kaynak });
    sayilar[kaynak]++;
  };
  try { kisayolAra(k).forEach((x) => ekle(x.ad, x.tus, x.kat, "program")); } catch (h) { kayit.uyari("[kisayollar] Dosyalar taranamadı", h.message); }
  try { programMenusuOku(k.exe).forEach((x) => ekle(x.ad, x.tus, "Menü" + (x.kat ? " · " + x.kat : ""), "menu")); } catch { /* menü yok */ }
  const ortak = ortakKategoriler(kategoriler);
  sayilar.ortak = ortak.reduce((t, x) => t + x.isler.length, 0);
  return { tip: "kisayolListesi", id: k.id, ad: k.ad, kisaAd: k.ad.slice(0, 30), surum: dosyaSurumuOku(k.exeYol) || "", exe: k.exe, kaynak: "", hazirlanan: "",
    ciftler: ORTAK_CIFT_AD, ozel: false, varsayilan: "genel", kullanici: "yok", degisen: 0, sayilar,
    simgeBuyuk: exeSimgesiOku(k.exeYol, 96), kategoriler: kategoriler.concat(ortak) };
}

export function kisayollarKur() {
  const TIPLER = ["kisayolProgramlari", "kisayolListesi"];
  // Son gönderilen program listesi (simgeleriyle): pencere yeniden açılınca hemen gelir; "Yeniden tara" (yenile) yeniler (Z9 A1)
  let sonListe = null;
  // istek: arayüzün istek numarası, her cevapta (hata da) aynen döner; arayüz cevabı bekleyen pencereyle eşler
  async function mesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (!ws.yerel) {
      kayit.uyari("[kisayollar] İstek reddedildi: sadece bilgisayardan", ws.cihaz && ws.cihaz.ad);
      return gonder(ws, { tip: "kisayolHata", istek, hata: T(ws, "sunucu.kisayollar.c.sadeceBilgisayar") });
    }
    try {
      if (m.tip === "kisayolProgramlari") {
        // Yardımcı programların (Diğer) simgesi okunmaz: liste hızlı gelsin. simgesiz: Kendini dene sadece istek→cevap yolunu
        // dener, simge istemez. Simgeler SIMGE_PARTI'lik partilerle okunur, araya başka işler girer: ilk taramada yüzlerce exe'nin
        // simgesi (soğuk diskte saniyeler) okunurken sunucu durmaz (I14).
        const desteklenen = PARCALAR.map((p) => p.ad), simgeli = m.simgesiz !== true;
        if (m.yenile === true) sonListe = null;
        else if (simgeli && sonListe) return gonder(ws, { tip: "kisayolProgramlari", istek, liste: sonListe, desteklenen });
        const l = (await taramaListesi(m.yenile === true)).map((k) => ({ id: k.id, ad: k.ad, surum: k.ozel ? (k.surum || dosyaSurumuOku(k.exeYol) || "") : "",
          simge: "", ozel: !!k.ozel, oyun: !!k.oyun, yardimci: !!k.yardimci, exeYol: m.simgesiz === true || k.yardimci ? "" : k.exeYol }));
        let i = 0;
        const parti = () => {
          try {
            for (const son = Math.min(l.length, i + SIMGE_PARTI); i < son; i++) if (l[i].exeYol) l[i].simge = exeSimgesiOku(l[i].exeYol);
            if (i < l.length) return void setImmediate(parti);
            for (const p of l) delete p.exeYol; // yol istemciye gitmez
            if (simgeli) sonListe = l;
            gonder(ws, { tip: "kisayolProgramlari", istek, liste: l, desteklenen });
          } catch (h) {
            kayit.hata("[kisayollar] Mesaj işlenemedi", h.message);
            gonder(ws, { tip: "kisayolHata", istek, hata: T(ws, "sunucu.kisayollar.c.okunamadi") });
          }
        };
        return parti();
      }
      if (m.tip === "kisayolListesi") {
        const id = typeof m.id === "string" ? m.id.slice(0, 120) : "";
        const k = (await taramaListesi(false)).find((x) => x.id === id);
        if (!k) return gonder(ws, { tip: "kisayolHata", istek, hata: T(ws, "sunucu.kisayollar.c.programYok") });
        if (!k.ozel) return gonder(ws, { ...genelListe(k), istek });
        if (!k.surum) k.surum = dosyaSurumuOku(k.exeYol) || "";
        return gonder(ws, { ...listeYap(k), istek });
      }
    } catch (h) {
      kayit.hata("[kisayollar] Mesaj işlenemedi", h.message);
      gonder(ws, { tip: "kisayolHata", istek, hata: T(ws, "sunucu.kisayollar.c.okunamadi") });
    }
  }
  // Test botu: kısayol dosyası okunabilen kurulu program sayısı (ad ve yol verilmez)
  return { TIPLER, mesaj, okunanSayisi: async () => (await taramaListesi(false)).filter((k) => k.ozel).length };
}
