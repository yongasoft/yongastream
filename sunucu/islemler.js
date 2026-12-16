// Makro İŞLEMLERİ katmanı: bilgisayarda yapılabilecek işlerin SABİT listesi.
// Ses işlemleri (anaSes, mikrofon, cikis, programSes) aşama 2'de eklendi; durumları makro.js okur ve bütün cihazlara yayar.
// Fare tekerleği (fareTekerlek) aşama 3'te eklendi; tekerlek ve kaydırıcıya tus, fareTekerlek ve ses yönleri (KONTROL_SES, O4) bağlanabilir.
// "Komut çalıştır" gibi serbest bir işlem yoktur; buraya sadece aşağıdaki türler girer.
// Girişler (telefondaki düğme; ileride tekerlek, USB donanım) bu dosyayı bilmez: sadece "şu makro tetiklendi" der (makro.js).
// Yeni bir giriş türü eklemek bu dosyaya dokunmayı gerektirmez; yeni bir işlem türü eklemek de girişlere dokunmayı gerektirmez.
//
// Her işlem türünün iki işi var:
//   dogrula(a): Düzenleyici'den gelen adımı süzer; sadece bilinen alanları, sınırlar içinde bırakır. Bozuksa hata verir.
//   calistir(a, c, uyu): adımı yapar. c: çalışan makro (c.iptal true olunca yarıda bırakılır), uyu(ms): durdurulabilir bekleme.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { obsYoluMu, obsAcilisBasladi } from "./acilis-bildirimi.js";
import { sistemAl, kisayolCozOku, tusGecerli, medyaGecerli, tarayiciKimligiGecerli } from "./sistem.js";

import { dilHatasi } from "./dil.js";
import { exeAdiGecerli, acilacakYolGecerli, KOMUT_UZANTILARI } from "./program-yolu.js";
import { yollar } from "./roller.js";
export const EN_COK_BEKLE_MS = 30000;
const EN_COK_METIN = 2000, EN_COK_YOL = 400, EN_COK_ADRES = 2000, EN_COK_TUS = 5;

function yazi(v, en) { return typeof v === "string" ? v.slice(0, en) : ""; }
// Karakter tabanlı tuş: tek, görünür bir işaret (boşluk ve denetim karakteri değil). Harf küçük yazılır (Shift demek değildir).
const KARAKTER_DEGISTIRICI = new Set(["ControlLeft", "ControlRight", "ShiftLeft", "ShiftRight", "AltLeft", "AltRight", "MetaLeft"]);
function karakterDogrula(k) {
  if (k == null || k === "") return "";
  if (typeof k !== "string" || k.length !== 1 || !/^[!-~¡-ɏ]$/.test(k)) throw dilHatasi("sunucu.islemler.kisayoldaTusYok");
  return k.toLowerCase();
}

// Ses işlemi: seviye ver (0-100), artır/azalt (adım 1-50), sessiz (değiştir / kapat / aç)
const SES_ISLEM = { ayarla: 1, artir: 1, azalt: 1, sessiz: 1 }, SES_MOD = { degistir: 1, kapat: 1, ac: 1 };
function sesIslemi(a) {
  if (!SES_ISLEM[a.islem]) throw dilHatasi("sunucu.islemler.sesIslemiSecilmedi");
  if (a.islem === "sessiz") return { islem: "sessiz", deger: SES_MOD[a.deger] ? a.deger : "degistir" };
  const n = Math.round(Number(a.deger));
  if (a.islem === "ayarla") return { islem: "ayarla", deger: Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 50 };
  return { islem: a.islem, deger: Number.isFinite(n) ? Math.max(1, Math.min(50, n)) : 5 };
}
// Program bazında ses: program dosya adıyla tanınır (chrome.exe gibi)
function programGecerli(p) { return typeof p === "string" && exeAdiGecerli(p.trim()); }
// Ses çıkışı aygıt kimliği: Windows'un verdiği biçim ({0.0.0.00000000}.{…})
function aygitGecerli(id) { return typeof id === "string" && /^\{[0-9.]{1,20}\}\.\{[0-9a-f-]{36}\}$/i.test(id); }
const EN_COK_AYGIT = 8;
// Fare tekerleğiyle birlikte basılı tutulabilecek tuşlar
const TEKERLEK_TUS = { ctrl: "ControlLeft", shift: "ShiftLeft", alt: "AltLeft" };

// Program/dosya/klasör yolu ya da program adı: kural program-yolu.js'te (adres, ağ paylaşımı, yasak işaret yok)
const yolGecerli = (y) => acilacakYolGecerli(y, EN_COK_YOL);

// "Aç" komut dosyası (.bat, .ps1…) açmaz (karar 13.12). Kural çalışırken her zaman, kaydederken sadece yeni yazılan yola uygulanır;
// dogrula()'da DEĞİL: orası kayıt okunurken de çalışır, içinde komut dosyası olan eski makro silinirdi.
// Windows gibi bakılır: addaki son nokta/boşluk atılır; uzantısız adın yanına sırayla PROGRAM_EKI konur; düz ad sistem klasörlerinde ve
// PATH'te aranır; kısayolun (.lnk) ve .url'nin gösterdiği dosya da denetlenir. Klasör, adı ne olursa olsun klasördür.
const PROGRAM_EKI = [".pif", ".com", ".exe", ".bat", ".lnk", ".cmd"];
const uzantisi = (y) => (/\.[^.\\/]+$/.exec(y.replace(/[. ]+$/, "")) || [""])[0].toLowerCase();
const turuMu = (y, tur) => { try { return fs.statSync(y)[tur](); } catch { return false; } };
function acilacakDosya(yol) {
  const kok = process.env.SystemRoot || "C:\\Windows";
  const yerler = /[\\/:]/.test(yol) ? [""] : [process.cwd(), path.join(kok, "System32"), kok, ...String(process.env.PATH || "").split(";").filter(Boolean)];
  const ekler = uzantisi(yol) ? ["", ...PROGRAM_EKI] : PROGRAM_EKI;
  for (const yer of yerler) for (const ek of ekler) { const tam = (yer ? path.join(yer, yol) : yol) + ek; if (turuMu(tam, "isFile")) return tam; }
  return yol;
}
// Açılacak şey komut dosyasıysa onun adı, değilse "". Var olan kısayol okunamazsa hata verir (ne açacağı bilinmeden açılmaz).
function komutDosyasi(yol, derinlik = 0) {
  if (turuMu(yol, "isDirectory")) return "";
  const tam = acilacakDosya(yol), ad = path.win32.basename(tam), uz = uzantisi(tam);
  if (KOMUT_UZANTILARI.has(uz)) return ad;
  if ((uz !== ".lnk" && uz !== ".url") || derinlik > 4 || !turuMu(tam, "isFile")) return "";
  let hedef = "";
  if (uz === ".lnk") hedef = String(kisayolCozOku(path.resolve(tam)).hedef || "");
  else {
    const adres = (/^\s*URL\s*=\s*(.+?)\s*$/im.exec(fs.readFileSync(tam, "utf8")) || ["", ""])[1];
    try { hedef = /^file:/i.test(adres) ? fileURLToPath(adres) : /^[A-Za-z]:[\\/]/.test(adres) ? adres : ""; } catch { return ad; } // çözülemeyen dosya adresi açılmaz
  }
  return hedef ? komutDosyasi(hedef, derinlik + 1) : "";
}
// Kaydederken (makro, otomasyon, Başlat listesi): önceki tanımda olmayan bir yol komut dosyasıysa hata. Eskiden kalan durur, çalışınca durdurulur.
export function yeniKomutDosyasiYok(eski, yeni) {
  const bilinen = yollar(eski);
  for (const y of yollar(yeni)) {
    if (bilinen.has(y)) continue;
    let ad = "";
    try { ad = komutDosyasi(y); } catch { /* okunamayan kısayol: çalışırken söylenir */ }
    if (ad) throw dilHatasi("sunucu.islemler.komutDosyasi", { ad });
  }
}

// Ses efekti: OBS'te programın kendi yönettiği tek medya kaynağı üzerinden çalınır (obs-ekran.js sesEfektiCal).
// Dosya yolu sadece bilgisayarda seçilir (makro tanımını sadece bilgisayar yazar); uzantı bu sabit listeden olmalı.
export const SES_UZANTILARI = ["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus", "wma"];
let obsSes = null; // { cal(yol, ses), durdur(), bagli() } → makro.js bağlar (OBS bağlantısı islemler.js'e doğrudan girmez)
export function obsSesBagla(f) { obsSes = f; }
export function sesDosyasiGecerli(yol) {
  return yolGecerli(yol) && path.isAbsolute(yol) && SES_UZANTILARI.includes(path.extname(yol).slice(1).toLowerCase());
}
export function sesCalinabilir(a) {
  if (!obsSes || !obsSes.bagli()) return "OBS bağlı değil; ses efekti çalınamadı";
  if (!fs.existsSync(a.yol)) return "Ses dosyası bulunamadı: " + path.basename(a.yol);
  return "";
}

// Voicemeeter (4b; voicemeeter.js): SABİT işlem listesi. Kanal "giris" (Strip) / "cikis" (Bus) + numara; sayı ve yönlendirme (A1…B3)
// çalıştırma anında Voicemeeter'ın türüne göre (VM_TURLER) yeniden denetlenir. Ses -60…+12 dB (Voicemeeter'ın kendi aralığı).
// Ayar yükleme telefondan sadece kimlikle (sunucunun kendi listesindeki dosya); dosya yolunu sadece bilgisayar ekler (voicemeeter.js).
export const VM_TURLER = {
  1: { ad: "Voicemeeter", giris: [2, 1], cikis: [1, 1] },
  2: { ad: "Voicemeeter Banana", giris: [3, 2], cikis: [3, 2] },
  3: { ad: "Voicemeeter Potato", giris: [5, 3], cikis: [5, 3] },
};
export const VM_SES = { en: -60, enCok: 12 };
export const VM_ISLEMLERI = ["ses", "artir", "azalt", "sessiz", "yon", "ayarYukle"];
const VM_YOL = /^(A[1-5]|B[1-3])$/;
export function vmYollari(tur) {
  const t = VM_TURLER[tur]; if (!t) return [];
  const l = [];
  for (let i = 1; i <= t.cikis[0]; i++) l.push("A" + i);
  for (let i = 1; i <= t.cikis[1]; i++) l.push("B" + i);
  return l;
}
export function vmKanalSayisi(tur, kanal) { const t = VM_TURLER[tur]; return t ? t[kanal][0] + t[kanal][1] : 0; }
function vmKanal(a) {
  const kanal = a.kanal === "giris" || a.kanal === "cikis" ? a.kanal : null;
  const no = Number(a.no);
  if (!kanal || !Number.isInteger(no) || no < 0 || no > 7) throw dilHatasi("sunucu.islemler.voicemeeterKanaliSecilmedi");
  return { kanal, no, ad: yazi(a.ad, 60).replace(/[\u0000-\u001f\u007f]+/g, " ").trim() };
}
export function vmSesSinirla(db) { return Math.max(VM_SES.en, Math.min(VM_SES.enCok, Math.round(db * 10) / 10)); }
export function vmIslemDogrula(a) {
  if (!a || typeof a !== "object" || !VM_ISLEMLERI.includes(a.islem)) throw dilHatasi("sunucu.islemler.voicemeeterIslemiSecilmedi");
  if (a.islem === "ayarYukle") {
    if (typeof a.ayar !== "string" || !/^[a-z0-9]{1,24}$/i.test(a.ayar)) throw dilHatasi("sunucu.islemler.voicemeeterAyarDosyasiSecilmedi");
    return { islem: "ayarYukle", ayar: a.ayar, ayarAd: yazi(a.ayarAd, 60).replace(/[\u0000-\u001f\u007f]+/g, " ").trim() };
  }
  const o = { islem: a.islem, ...vmKanal(a) };
  const n = Number(a.deger);
  if (a.islem === "ses") {
    if (!Number.isFinite(n)) throw dilHatasi("sunucu.islemler.voicemeeterSesDuzeyiGecersiz");
    o.deger = vmSesSinirla(n);
  } else if (a.islem === "artir" || a.islem === "azalt") o.deger = Number.isFinite(n) ? Math.max(0.5, Math.min(12, Math.round(n * 2) / 2)) : 3;
  else if (a.islem === "sessiz") o.mod = SES_MOD[a.mod] ? a.mod : "degistir";
  else {
    if (o.kanal !== "giris") throw dilHatasi("sunucu.islemler.yonlendirmeSadeceGirislerdeVar");
    if (typeof a.yol !== "string" || !VM_YOL.test(a.yol)) throw dilHatasi("sunucu.islemler.voicemeeterCikisiA1B3");
    o.yol = a.yol; o.mod = SES_MOD[a.mod] ? a.mod : "degistir";
  }
  return o;
}
// Bilgisayardan eklenen Voicemeeter ayar dosyası: bu bilgisayardaki .xml (tırnak ve ; olamaz: komuta girer)
export function vmAyarYoluGecerli(y) {
  return typeof y === "string" && yolGecerli(y) && path.isAbsolute(y) && /\.xml$/i.test(y) && !/[";]/.test(y);
}
let vm = null; // { calistir(a), durum() } → voicemeeter.js bağlar
export function vmBagla(f) { vm = f; }
export function vmDurumAl() { try { return vm ? vm.durum() : null; } catch { return null; } }
function vmCalistir(a) {
  if (!vm) throw dilHatasi("sunucu.islemler.voicemeeterBuBilgisayardaBulunamadi");
  return vm.calistir(a);
}
// Tekerlek/kaydırıcı/topuz (kontrol-ses.js): x.konum (0…1000, -60…+12 dB doğrusal) ya da x.fark (dB)
export function vmKonumdanDb(v) { return vmSesSinirla(VM_SES.en + (v / 1000) * (VM_SES.enCok - VM_SES.en)); }
export function vmDbdenKonum(db) { return Math.round(1000 * (db - VM_SES.en) / (VM_SES.enCok - VM_SES.en)); }
export function vmSesUygula(h, x) {
  const d = vmDurumAl(), k = d && d[h.kanal] && d[h.kanal][h.no];
  if (!k) throw dilHatasi("sunucu.islemler.voicemeeterAcikDegil", { ad: (h.ad ? ": " + h.ad : "") });
  let db;
  if (x.konum != null) db = vmKonumdanDb(x.konum);
  else { if (!x.fark) return; db = vmSesSinirla(k.ses + x.fark); }
  return vmCalistir({ islem: "ses", kanal: h.kanal, no: h.no, deger: db });
}

export const ISLEMLER = {
  // Klavye kısayolu: fiziksel tuş adları (KeyboardEvent.code), en fazla 5 tuş. etiket sadece ekranda gösterilir.
  // karakter (O6 topuz, isteğe bağlı): tuş yazı olarak ("]", "*", "b"); o anki klavye düzeninde hangi tuş + Shift/AltGr olduğu
  // basarken sorulur (sistem-windows.js karakterKisayolGonder). O zaman kodlar sadece Ctrl/Shift/Alt/Win olabilir (boş da olabilir).
  tus: {
    dogrula(a) {
      const kodlar = (Array.isArray(a.kodlar) ? a.kodlar : []).filter((k) => typeof k === "string").slice(0, EN_COK_TUS);
      const karakter = karakterDogrula(a.karakter);
      if (!kodlar.length && !karakter) throw dilHatasi("sunucu.islemler.kisayoldaTusYok");
      const yanlis = kodlar.find((k) => !tusGecerli(k) || (karakter && !KARAKTER_DEGISTIRICI.has(k)));
      if (yanlis) throw dilHatasi("sunucu.islemler.buTusGonderilemiyor", { yanlis: yanlis.slice(0, 30) });
      const x = { tur: "tus", kodlar: [...new Set(kodlar)].slice(0, karakter ? EN_COK_TUS - 1 : EN_COK_TUS), etiket: yazi(a.etiket, 60) };
      if (karakter) x.karakter = karakter;
      return x;
    },
    calistir(a) { if (a.karakter) sistemAl().karakterKisayolGonder(a.kodlar, a.karakter); else sistemAl().kisayolGonder(a.kodlar); },
  },
  // Medya tuşları: oynat/duraklat, sonraki, önceki
  medya: {
    dogrula(a) {
      if (!medyaGecerli(a.tus)) throw dilHatasi("sunucu.islemler.bilinmeyenMedyaTusu");
      return { tur: "medya", tus: a.tus };
    },
    calistir(a) { sistemAl().medyaGonder(a.tus); },
  },
  // Program, dosya ya da klasör açma. Yol sadece bilgisayardan seçilir (makro tanımını sadece bilgisayar yazabilir).
  ac: {
    dogrula(a) {
      // Windows'un "Yol olarak kopyala"sı yolu tırnak içinde verir; tırnaklar atılır
      const yol = yazi(a.yol, EN_COK_YOL + 3).trim().replace(/^"(.*)"$/, "$1").trim();
      if (!yolGecerli(yol)) throw dilHatasi("sunucu.islemler.programDosyaYaDa");
      return { tur: "ac", yol };
    },
    calistir(a) {
      const komut = komutDosyasi(a.yol);
      if (komut) throw dilHatasi("sunucu.islemler.komutDosyasi", { ad: komut });
      sistemAl().yolAc(a.yol); if (obsYoluMu(a.yol)) obsAcilisBasladi();
    },
  },
  // İnternet sitesi: sadece http ve https.
  // tarayici (aşama 4b, isteğe bağlı): "" = Windows'un varsayılan tarayıcısı; dolu = kurulu tarayıcı kaydındaki KİMLİK
  // (serbest program yolu ya da parametre değil). Yol çalıştırma anında kayıttan yeniden okunur; tarayıcı kaldırılmışsa hata verir.
  site: {
    dogrula(a) {
      let u;
      try { u = new URL(yazi(a.adres, EN_COK_ADRES + 1).trim()); } catch { throw dilHatasi("sunucu.islemler.siteAdresiGecersiz"); }
      if (u.protocol !== "http:" && u.protocol !== "https:") throw dilHatasi("sunucu.islemler.sadeceHttpVeHttps");
      if (u.href.length > EN_COK_ADRES) throw dilHatasi("sunucu.islemler.siteAdresiCokUzun");
      const tarayici = typeof a.tarayici === "string" ? a.tarayici : "";
      if (tarayici && !tarayiciKimligiGecerli(tarayici)) throw dilHatasi("sunucu.islemler.tarayiciSecimiGecersiz");
      if (tarayici && /[\s"\u0000-\u001f\u007f]/.test(u.href)) throw dilHatasi("sunucu.islemler.siteAdresindeBoslukYa");
      return tarayici ? { tur: "site", adres: u.href, tarayici } : { tur: "site", adres: u.href };
    },
    calistir(a) { sistemAl().siteAc(a.adres, a.tarayici || ""); },
  },
  // Hazır metin: öndeki pencereye yazılır
  metin: {
    dogrula(a) {
      const metin = yazi(a.metin, EN_COK_METIN + 1);
      if (!metin) throw dilHatasi("sunucu.islemler.metinBos");
      if (metin.length > EN_COK_METIN) throw dilHatasi("sunucu.islemler.metinEnFazla", { n: EN_COK_METIN });
      return { tur: "metin", metin };
    },
    async calistir(a, c) { await sistemAl().metinYaz(a.metin, () => c.iptal); },
  },
  // Bilgisayarın ana sesi (Windows'un varsayılan çıkış aygıtı)
  anaSes: {
    dogrula(a) { return { tur: "anaSes", ...sesIslemi(a) }; },
    calistir(a) { sistemAl().anaSes(a.islem, a.deger); },
  },
  // Mikrofon (Windows'un varsayılan kayıt aygıtı): sustur / aç / değiştir
  mikrofon: {
    dogrula(a) { return { tur: "mikrofon", mod: SES_MOD[a.mod] ? a.mod : "degistir" }; },
    calistir(a) { sistemAl().mikrofon(a.mod); },
  },
  // Ses çıkışı: listedeki aygıtlar arasında sırayla geçer (kulaklık ↔ hoparlör). Liste bilgisayarda seçilir.
  // ad: kullanıcının gördüğü ad (düğmede ve telefonda bu görünür)
  cikis: {
    dogrula(a) {
      const ham = Array.isArray(a.aygitlar) ? a.aygitlar.slice(0, EN_COK_AYGIT) : [];
      const aygitlar = [], gorulen = new Set();
      ham.forEach((x, i) => {
        if (!x || !aygitGecerli(x.id) || gorulen.has(x.id)) return;
        gorulen.add(x.id);
        aygitlar.push({ id: x.id, ad: yazi(x.ad, 40).trim() || "Çıkış " + (i + 1) });
      });
      if (!aygitlar.length) throw dilHatasi("sunucu.islemler.sesCikisiSecilmedi");
      return { tur: "cikis", aygitlar };
    },
    calistir(a) {
      const s = sistemAl();
      const bagli = new Set(s.cikisAygitlari().map((x) => x.id));
      const l = a.aygitlar.filter((x) => bagli.has(x.id));
      if (!l.length) throw dilHatasi("sunucu.islemler.buDugmedekiSesCikislarinin");
      const simdi = (s.sesDurumu([]) || {}).cikis;
      const i = l.findIndex((x) => x.id === simdi);
      s.cikisSec(l[(i + 1) % l.length].id);
    },
  },
  // Program bazında ses (ses karıştırıcısındaki program)
  programSes: {
    dogrula(a) {
      if (!programGecerli(a.program)) throw dilHatasi("sunucu.islemler.programAdiGecersizOrnek");
      return { tur: "programSes", program: a.program.trim().toLowerCase(), ...sesIslemi(a) };
    },
    calistir(a) { sistemAl().programSes(a.program, a.islem, a.deger); },
  },
  // Fare tekerleği (dikey), isteğe bağlı Ctrl/Shift/Alt ile: yakınlaştırma, zaman çizelgesi, kaydırma.
  // miktar: bir seferde kaç çentik (1-10). tuslar: "ctrl" | "shift" | "alt" (sol taraftaki fiziksel tuş gönderilir)
  fareTekerlek: {
    dogrula(a) {
      const n = Math.round(Number(a.miktar));
      const tuslar = [...new Set((Array.isArray(a.tuslar) ? a.tuslar : []).filter((k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(TEKERLEK_TUS, k)))];
      // akici: tekerlek/kaydırıcıda çentik yerine küçük parçalar (varsayılan açık; makro adımında kullanılmaz)
      return { tur: "fareTekerlek", yon: a.yon === "asagi" ? "asagi" : "yukari", miktar: Number.isFinite(n) ? Math.max(1, Math.min(10, n)) : 1, tuslar, akici: a.akici !== false };
    },
    calistir(a) { sistemAl().fareTekerlegi((a.yon === "asagi" ? -1 : 1) * a.miktar, a.tuslar.map((k) => TEKERLEK_TUS[k])); },
    // Akıcı mod: birim = WHEEL_DELTA parçası (pozitif); yön işlemin kendisinden gelir
    akiciCalistir(a, birim) { sistemAl().fareTekerlegiBirim((a.yon === "asagi" ? -1 : 1) * birim, a.tuslar.map((k) => TEKERLEK_TUS[k])); },
  },
  // İmlecin altındaki değer (O6 topuz, "sürükleme modu"; sadece topuz/tekerlek yönünde): fare imlecinin altındaki sürgü ya da
  // sayı kutusu bir adım artar/azalır. Önce Windows UI Automation; desteklemeyen yerde surukle açıksa sayı alanı fareyle yatay
  // sürüklenir (piksel: adım başına 1-20). Hiçbir yazı/başlık okunmaz; sonuç sadece sayı (sistem-windows.js imlecDegeri).
  imlecDegeri: {
    dogrula(a) {
      const n = Math.round(Number(a.piksel));
      return { tur: "imlecDegeri", yon: a.yon === "eksi" ? "eksi" : "arti", surukle: a.surukle === true, piksel: Number.isFinite(n) ? Math.max(1, Math.min(20, n)) : 3 };
    },
    calistir(a) {
      const v = sistemAl().imlecDegeri(a.yon === "eksi" ? -1 : 1, { surukle: a.surukle, piksel: a.piksel });
      return typeof v === "number" && Number.isFinite(v) ? v : null;
    },
  },
  // Ses efekti çal: yol (bilgisayardaki ses dosyası), ses (0-100, OBS'teki kaynağın seviyesi). Yeni ses öncekini keser.
  sesCal: {
    dogrula(a) {
      const yol = yazi(a.yol, EN_COK_YOL + 3).trim().replace(/^"(.*)"$/, "$1").trim();
      if (!sesDosyasiGecerli(yol)) throw dilHatasi("sunucu.islemler.sesDosyasiGecersiz", { SES_UZANTILARI: SES_UZANTILARI.join(", ") });
      const n = Math.round(Number(a.ses));
      return { tur: "sesCal", yol, ses: Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 100 };
    },
    async calistir(a) {
      const h = sesCalinabilir(a);
      if (h) throw new Error(h);
      await obsSes.cal(a.yol, a.ses);
    },
  },
  // Çalan ses efektini durdur
  sesDurdur: {
    dogrula() { return { tur: "sesDurdur" }; },
    async calistir() { if (obsSes && obsSes.bagli()) await obsSes.durdur(); },
  },
  // Voicemeeter: kanal ses düzeyi / artır / azalt / sessiz / yönlendirme (A1…B3) / kayıtlı ayar yükleme
  voicemeeter: {
    dogrula(a) { return { tur: "voicemeeter", ...vmIslemDogrula(a) }; },
    calistir(a) { return vmCalistir(a); },
  },
  // Bekleme (çok adımlı makroda iki işlem arası)
  bekle: {
    dogrula(a) { return { tur: "bekle", ms: Math.max(50, Math.min(EN_COK_BEKLE_MS, Math.round(Number(a.ms) || 500))) }; },
    calistir(a, c, uyu) { return uyu(a.ms); },
  },
};

export function adimDogrula(a) {
  if (!a || typeof a !== "object" || !Object.prototype.hasOwnProperty.call(ISLEMLER, a.tur)) throw dilHatasi("sunucu.islemler.bilinmeyenIslem");
  return ISLEMLER[a.tur].dogrula(a);
}
// Tekerlek ve kaydırıcının bir yönüne bağlanabilecek işlemler (sabit, daha da dar liste): beklemesiz, anında biten işler.
// Bunlar adım motorundan geçmez; makro.js her adımı mesaj gelir gelmez çalıştırır (kuyruk yok).
const KONTROL_ISLEMLERI = { tus: 1, fareTekerlek: 1, imlecDegeri: 1 };
// Ses yönleri (O4): Windows ana sesi, uygulama sesi (ses karıştırıcısındaki program), OBS ses kaynağı. Yönde sadece artır / azalt;
// adım bu sınırlara kırpılır (Windows ve uygulama: %, OBS: dB). Kaydırıcının "ses seviyesi" modunda aynı hedefler mutlak çalışır
// (kontrolSeviyeDogrula). Çalıştırma kontrol-ses.js'te: adımlar seyreltilir, Windows sesi yukarıdaki anaSes / programSes ile,
// OBS sesi OBS'in komut yoluyla (kaynakAyar) değişir.
export const KONTROL_SES = { anaSes: { en: 1, enCok: 20, varsayilan: 2 }, programSes: { en: 1, enCok: 20, varsayilan: 2 }, obsSes: { en: 1, enCok: 6, varsayilan: 1 },
  vmSes: { en: 1, enCok: 6, varsayilan: 1 } }; // vmSes: Voicemeeter kanalı (4b), dB
export function kontrolSesMi(a) { return !!a && Object.prototype.hasOwnProperty.call(KONTROL_SES, a.tur); }
// OBS kaynağı kimliğiyle tutulur (ad değişse de kalır); ad sadece düzenleyicide göstermek için
function kontrolSesHedef(a) {
  if (!a || typeof a !== "object" || !kontrolSesMi(a)) throw dilHatasi("sunucu.islemler.bilinmeyenSesHedefi");
  if (a.tur === "anaSes") return { tur: "anaSes" };
  if (a.tur === "programSes") {
    if (!programGecerli(a.program)) throw dilHatasi("sunucu.islemler.programAdiGecersizOrnek");
    return { tur: "programSes", program: a.program.trim().toLowerCase() };
  }
  if (a.tur === "vmSes") return { tur: "vmSes", ...vmKanal(a) };
  if (typeof a.kaynak !== "string" || !/^[0-9a-f-]{8,64}$/i.test(a.kaynak)) throw dilHatasi("sunucu.islemler.obsSesKaynagiSecilmedi");
  return { tur: "obsSes", kaynak: a.kaynak, ad: yazi(a.ad, 100) };
}
function kontrolSesDogrula(a) {
  const t = KONTROL_SES[a.tur], n = Math.round(Number(a.deger));
  return { ...kontrolSesHedef(a), islem: a.islem === "azalt" ? "azalt" : "artir", deger: Number.isFinite(n) ? Math.max(t.en, Math.min(t.enCok, n)) : t.varsayilan };
}
export function kontrolSeviyeDogrula(a) { return kontrolSesHedef(a); }
export function kontrolIslemDogrula(a) {
  if (kontrolSesMi(a)) return kontrolSesDogrula(a);
  if (!a || typeof a !== "object" || !Object.prototype.hasOwnProperty.call(KONTROL_ISLEMLERI, a.tur)) throw dilHatasi("sunucu.islemler.buIslemTekerlegeBaglanamaz");
  return ISLEMLER[a.tur].dogrula(a);
}
// Dönen: imlecDegeri'nde yeni değer (sayı) ya da null; ötekilerde undefined
export function kontrolIslemCalistir(a) {
  if (!a || !Object.prototype.hasOwnProperty.call(KONTROL_ISLEMLERI, a.tur)) throw dilHatasi("sunucu.islemler.bilinmeyenIslem");
  return ISLEMLER[a.tur].calistir(a); // hepsi eşzamanlı (bekleme yok)
}
// Akıcı kaydırma: sadece "akici" işaretli fare tekerleği. birim: bu seferki kaydırma (WHEEL_DELTA parçası, pozitif).
export const TEKERLEK_BIRIM = 120;
export function kontrolAkiciMi(a) { return !!a && a.tur === "fareTekerlek" && a.akici === true; }
export function kontrolAkiciCalistir(a, birim) {
  if (!kontrolAkiciMi(a)) throw dilHatasi("sunucu.islemler.bilinmeyenIslem");
  ISLEMLER.fareTekerlek.akiciCalistir(a, birim);
}
// Dokunmatik yüzey (3.2d): SABİT eylem listesi. Telefon sadece bu adlardan birini ya da küçük göreli değer yollar;
// sınırlar ve sıra sunucu/dokunmatik.js'te. Mutlak konum yok.
export const DOKUNMATIK_ISLEMLERI = {
  hareket: (dx, dy) => sistemAl().fareHareket(dx, dy),
  solTik: () => sistemAl().fareTikla("sol"),
  sagTik: () => sistemAl().fareTikla("sag"),
  solBas: () => sistemAl().fareTus("sol", true),
  solBirak: () => sistemAl().fareTus("sol", false),
  kaydir: (birim) => sistemAl().fareTekerlegiBirim(birim, []), // akıcı tekerlekle aynı Windows işlevi
};
export function dokunmatikIslem(ad, x, y) {
  if (!Object.prototype.hasOwnProperty.call(DOKUNMATIK_ISLEMLERI, ad)) throw dilHatasi("sunucu.islemler.bilinmeyenIslem");
  DOKUNMATIK_ISLEMLERI[ad](x, y);
}
// Klavye (iş kartı E): SABİT işlem listesi. Tuş adları, değiştiriciler, yazının boyu ve hız sınırları sunucu/klavye.js'te
// doğrulanır; buraya sadece doğrulanmış değer gelir. Serbest tuş kodu yok.
export const KLAVYE_ISLEMLERI = {
  yaz: (metin) => sistemAl().klavyeYazisi(metin),                 // Unicode yazı (klavye düzeninden bağımsız); tek SendInput (E2: sıra)
  tus: (kodlar) => sistemAl().kisayolGonder(kodlar),               // değiştiriciler + sabit listedeki tuş, tek SendInput
  harf: (degistiriciler, h) => sistemAl().karakterKisayolGonder(degistiriciler, h), // Ctrl+C gibi: harfin bu düzendeki tuşu
  birak: (kodlar) => sistemAl().tuslariBirak(kodlar),             // yarıda kalmış birleşimin değiştiricileri
};
export function klavyeIslem(ad, a, b) {
  if (!Object.prototype.hasOwnProperty.call(KLAVYE_ISLEMLERI, ad)) throw dilHatasi("sunucu.islemler.bilinmeyenIslem");
  return KLAVYE_ISLEMLERI[ad](a, b);
}
// Medya kontrolü (O7): Windows'un ortak medya oturumuna gönderilen SABİT komut listesi (medya.js). Telefon sadece bu adlardan
// birini, oturumun kimliğini (sunucunun kendi listesinden) ve "konum" için saniyeyi yollar; yetki ve sıklık medya.js'te.
export const MEDYA_ISLEMLERI = ["oynatDuraklat", "oynat", "duraklat", "sonraki", "onceki", "konum"];
export function medyaIslemDogrula(islem, saniye, toplam) {
  if (typeof islem !== "string" || !MEDYA_ISLEMLERI.includes(islem)) throw dilHatasi("sunucu.islemler.bilinmeyenMedyaIslemi");
  if (islem !== "konum") return { islem, saniye: 0 };
  const n = Number(saniye);
  if (!Number.isFinite(n)) throw dilHatasi("sunucu.islemler.konumGecersiz");
  return { islem, saniye: Math.max(0, Math.min(toplam > 0 ? toplam : 24 * 3600, n)) };
}
// Yayın listesi / Görevler (O10): SABİT madde işlemleri (listeler.js).
//   LISTE_ISLEMLERI: düğme ve Görevler sayfası (komut "liste"; bilgisayar ya da şifreli bağlantı). "ekle" telefondan sadece
//     listede "Telefondan madde eklenebilir" açıksa; sıra, silme ve yazı düzeltme telefondan yapılamaz.
//   LISTE_DUZEN_ISLEMLERI: sadece bilgisayarın kendisinden (mesaj "listeMadde", ws.yerel).
export const LISTE_ISLEMLERI = ["sonrakiTamamla", "sonGeriAl", "tamamla", "geriAl", "ekle"];
export const LISTE_DUZEN_ISLEMLERI = ["ekle", "sil", "yazi", "sira", "hepsiniGeriAl", "tamamlananlariSil"];
export function listeIslemDogrula(islem, duzen) {
  const l = duzen ? LISTE_DUZEN_ISLEMLERI : LISTE_ISLEMLERI;
  if (typeof islem !== "string" || !l.includes(islem)) throw dilHatasi("sunucu.islemler.bilinmeyenListeIslemi");
  return islem;
}
// Bilgi bandı (O10b): SABİT işlem listesi (yayin-ekranlari.js; komut "bilgiBandi", bilgisayar ya da şifreli bağlantı).
export const BANT_ISLEMLERI = ["goster", "gizle", "degistir"];
export function bantIslemDogrula(islem) {
  if (typeof islem !== "string" || !BANT_ISLEMLERI.includes(islem)) throw dilHatasi("sunucu.islemler.bilinmeyenBantIslemi");
  return islem;
}
// Kurgu işaretleri (O9): SABİT işaret türleri (kurgu.js; komut "kurguIsareti", bilgisayar ya da şifreli bağlantı).
// "kes" basılı tutulan "Burayı kes" düğmesinden gelir (basınca başı, bırakınca sonu). "dikey": buranın dikeye (Shorts/Reels) çevrileceği (iş kartı J). Not düz yazıdır: satır sonu ve
// denetim işaretleri atılır, en çok 80 harf (dosyaya tek satır olarak yazılır).
export const KURGU_ISARETLERI = ["kes", "ses", "goruntu", "gecis", "dikey", "not"];
export function kurguIsaretDogrula(isaret, not) {
  if (typeof isaret !== "string" || !KURGU_ISARETLERI.includes(isaret)) throw dilHatasi("sunucu.islemler.bilinmeyenKurguIsareti");
  return { isaret, not: yazi(not, 200).replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 80) };
}
// Çalıştırma anında da doğrulanır: adım hangi yoldan gelirse gelsin (dosyadaki tanım, ortak ayar, eski
// kayıt) sadece dogrula()'dan geçmiş hali çalışır; yol/adres/tuş denetimi atlanamaz.
export async function adimCalistir(a, c, uyu) {
  const t = a && typeof a === "object" && Object.prototype.hasOwnProperty.call(ISLEMLER, a.tur) ? ISLEMLER[a.tur] : null;
  if (!t) throw dilHatasi("sunucu.islemler.bilinmeyenIslem");
  return t.calistir(t.dogrula(a), c, uyu);
}
