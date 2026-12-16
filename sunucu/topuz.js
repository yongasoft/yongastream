// Sanal topuz (O6): telefondaki döner topuzun "programa göre" ataması.
//
// Mantık (profesyonel kontrol tekerleklerinin profil düzeni gibi): her programın bir profili vardır; profilde 1…8 numaralı
// topuzların her biri için ne yapılacağı yazar (sağa/sola çevirince, ortaya basınca, sol/sağ yan düğmede). Öndeki program
// değişince profil kendiliğinden geçer. Tanınmayan programda "Genel" profil çalışır; bir profilde boş bırakılan topuz da
// Genel'deki aynı numaralı topuzu kullanır (mikser gibi her yerde aynı kalan topuzlar böyle kurulur).
// Otomatik topuz (Z8 karar 47): yeni kurulumda hazır program profili yok, sadece boş Genel. Kullanıcı program seçer; arayüz programın
// kısayollarını "Kısayolları çek" ile aynı yoldan (kisayollar.js) okur, profili kurar, "Ekle" deyince buradaki doğrulamadan geçip kaydedilir.
// Var olan kayıttaki hazır profiller (eski kurulum) olduğu gibi kalır; HAZIR onlar için seçme listesi ve eski biçim çevirisidir.
//
// Güvenlik:
//   - Tanımlar veri/topuz.json'da (ortak ayarda değil). Yazan: bilgisayar ya da Sahip cihaz (tanimYazabilir). Bir profilin
//     program adını değiştirmek / yeni programlı profil eklemek sadece bilgisayardan (ws.yerel).
//   - Yön işlemleri tekerlekle aynı sabit dar listeden (islemler.js kontrolIslemDogrula: kısayol, fare tekerleği, ses);
//     düğme işlemleri: klavye kısayolu ya da kayıtlı bir makro (kimliği).
//   - Telefona sadece etiketler gider (profil adı + topuzun adı + yan düğme adları); tuş, program dosya adı, pencere başlığı gitmez.
//   - Çevirme makro.js kontrolGirdi'den geçer (kimlik "topuz-N"): şifreli bağlantı, saniye sınırı, yönetici programı kontrolü aynı.
//   - Kilitli cihaz: sadece kilitli sayfasında o numaralı topuz varsa (yonetici.js kilitDenetle).
//   - Topuz 2: profil elle sabitlenebilir ("topuzSabitle", tanimYazabilir; veri/topuz.json "sabit"): sabitken öndeki program değişse de
//     o profil çalışır, kaldırılınca otomatik tanıma döner; durum bütün cihazlara gider. Telefondan (ws.yerel değil) kaydedilen her
//     yeni/değişen klavye kısayolu ayrıca telefonun tuş listesinden (TELEFON_TUSLARI) olmalı: Ctrl/Shift/Alt + tek tuş (adlı tuş, F1…F24
//     ya da listedeki harf/işaret); Win yok. Hazır listedeki ve zaten kayıtlı olan kısayollar olduğu gibi kalabilir.
//   - Programın kısayol dosyasından okunan tuş basılmadan önce yine sabit listeden geçer (islemler.js adimDogrula); geçmezse profildeki tuş.
//   - Programa bağlı tekerlek (Z9 B, karar 14.12): panel düğmesinin hedefi "N:<profil>" (ör. "3:ab12cd3") o profilin N. tekerleğidir;
//     düğme listesinde programın başlığı altında adıyla durur. Sadece o profil etkinken (program önde ya da profil sabit) iş gönderir;
//     değilken çevirme ve basma burada reddedilir (telefon ısrar etse de). Eski yuva düğmeleri ("1"…"8") öndeki programa göre aynen.
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder, yayinla } from "./yayin.js";
import { kontrolIslemDogrula, kontrolAkiciMi, adimDogrula } from "./islemler.js";
import { ondekiOku } from "./sistem.js";
import { isTuslari, parcaVarMi, yasakBirlesim } from "./kisayollar.js";
import { korumali } from "./parca.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
import { exeAdiAl, KENDI_EXE } from "./program-yolu.js";
const DOSYA = path.join(VERI, "topuz.json");
const ESKI = path.join(VERI, "topuz.eski.json");
const BICIM = 3; // 2: karakter tuşları + programın kısayol dosyası (is); 3: Premiere/After Effects işleri (is); eski biçimden çeviri eskiyiCevir
export const TOPUZ_SAYISI = 8;
const EN_COK_PROFIL = 40, EN_COK_PROGRAM = 5, YOKLAMA_MS = 700;
const HASSASIYET = { en: 10, enCok: 180, varsayilan: 30 };
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;
// Panel düğmesinin hedefi: "N" (yuva, öndeki programa göre) ya da "N:<profil kimliği>" (programa bağlı tekerlek)
const HEDEF = /^([1-8])(?::([A-Za-z0-9_-]{1,24}))?$/;
export function topuzHedefCoz(h) { const x = HEDEF.exec(String(h == null ? "" : h)); return x ? { n: x[1], profil: x[2] || "" } : null; }

// ---------- Hazır profiller (sadece eski kayıtlar için: seçme listesi + biçim çevirisi; yeni kurulumda kurulmaz) ----------
// Tuşlar (BICIM 2): harf ve işaretler KARAKTER olarak yazılır (k("]")): basılırken o anki klavye düzenine göre doğru tuş + Shift/AltGr
// bulunur (islemler.js tus.karakter). Ok, Enter, Space, Tab, Page Up/Down gibi adlı tuşlar her düzende aynı yerde: fiziksel ad (t()).
// is: programın kendi kısayol dosyasından okunan iş (kisayollar.js isTuslari; "Türkçe Photoshop'ta fırça büyüt = *" gibi, kullanıcı
// değiştirdiyse onun tuşu). Dosya okunamazsa karakter tuşu kullanılır. Kaynaklar: programların resmi kısayol belgeleri (ABD klavyesi);
// Photoshop ve Blender ayrıca kurulumdaki kendi dosyalarından. Emin olunmayan kısayol konmadı.
const t = (...kodlar) => ({ tur: "tus", kodlar });
const k = (karakter, ...kodlar) => ({ tur: "tus", kodlar, karakter, etiket: [...kodlar.map((x) => x.replace(/Left$/, "").replace("Control", "Ctrl")), karakter.toUpperCase()].join(" + ") });
const tek = (yon, tuslar = [], akici = true) => ({ tur: "fareTekerlek", yon, miktar: 1, tuslar, akici });
const deger = (yon, surukle = false) => ({ tur: "imlecDegeri", yon, surukle, piksel: 3 });
const ayar = (ad, arti, eksi, ek = {}) => ({ ad, arti, eksi, ...ek });
const dugme = (ad, islem, is) => (is ? { ad, islem, is } : { ad, islem });
const ONAYLA = dugme("Onayla", t("Enter"));
const C = "ControlLeft", S = "ShiftLeft", A = "AltLeft";
// Yinele: Adobe/Blender/DaVinci Ctrl+Shift+Z; Windows standardı (ve Unity, Unreal, SketchUp, Lightroom Classic) Ctrl+Y
const GERI_AL = ayar("Geri al / yinele", k("z", C, S), k("z", C), { hassasiyet: 45 });
const GERI_AL_Y = ayar("Geri al / yinele", k("y", C), k("z", C), { hassasiyet: 45 });
const IMLEC = ayar("İmlecin altındaki", tek("yukari"), tek("asagi"));
const IMLEC_DEGER = ayar("İmlecin altındaki değer", deger("arti"), deger("eksi"), { hassasiyet: 20 });
const SAYI_SURUKLE = ayar("Sayı alanı (sürükle)", deger("arti", true), deger("eksi", true), { hassasiyet: 15 });
const YAKIN_TEKER = ayar("Yakınlaştır", tek("yukari", [], false), tek("asagi", [], false), { hassasiyet: 30 });
const ps = (arti, eksi) => ({ parca: "photoshop", arti, eksi });
const bl = (arti, eksi) => ({ parca: "blender", arti, eksi });
const pr = (arti, eksi) => ({ parca: "premiere", arti, eksi });
const ae = (arti, eksi) => ({ parca: "afterEffects", arti, eksi });
// Her programın seçilebilir ayar listesi (katalog) ve ilk kurulumda topuzlara dağılımı (ilk 3 ayar; Genel'de ilk 3 + Windows sesi)
const HAZIR = {
  genel: { ad: "Genel", programlar: [], ayarlar: [
    IMLEC,
    ayar("Yakınlaştır", tek("yukari", ["ctrl"]), tek("asagi", ["ctrl"])),
    ayar("Yatay kaydır", tek("asagi", ["shift"]), tek("yukari", ["shift"])),
    ayar("İnce ayar", tek("yukari", ["alt"]), tek("asagi", ["alt"])),
    ayar("Windows sesi", { tur: "anaSes", islem: "artir", deger: 2 }, { tur: "anaSes", islem: "azalt", deger: 2 }),
    IMLEC_DEGER,
    GERI_AL_Y,
    ayar("Sekme değiştir", t(C, "Tab"), t(C, S, "Tab"), { hassasiyet: 45 }),
    // Pencere düğmeleri/kutular arasında gezme (ok tuşlarının çalışmadığı yerlerde); ortası Onayla (Enter)
    ayar("Tab ile gez", t("Tab"), t(S, "Tab"), { hassasiyet: 45 }),
    ayar("Ok tuşları (sağ / sol)", t("ArrowRight"), t("ArrowLeft")),
    ayar("Ok tuşları (aşağı / yukarı)", t("ArrowDown"), t("ArrowUp")),
  ] },
  // Photoshop: tuşlar kurulumun dil dosyasından (Türkçe Photoshop'ta fırça boyu "Ü" / "*"); yakınlaştırma Alt + fare tekerleği
  photoshop: { ad: "Photoshop", programlar: ["photoshop.exe"], ayarlar: [
    ayar("Fırça boyutu", k("]"), k("["), { is: ps("fircaBuyut", "fircaKucult"), hassasiyet: 20 }),
    ayar("Yakınlaştır", tek("yukari", ["alt"]), tek("asagi", ["alt"])),
    ayar("Fırça sertliği", k("}"), k("{"), { is: ps("sertlikArtir", "sertlikAzalt") }),
    ayar("Katman sırası", k("]", C), k("[", C), { is: ps("oneGetir", "geriGonder"), hassasiyet: 40 }),
    ayar("Fırça seçimi", k("."), k(","), { is: ps("sonrakiFirca", "oncekiFirca"), hassasiyet: 40 }),
    IMLEC, IMLEC_DEGER,
    { ...GERI_AL, is: ps("yinele", "geriAl") },
  ], dugmeler: { sol: dugme("Fırça", k("b"), { parca: "photoshop", id: "firca" }), sag: dugme("Silgi", k("e"), { parca: "photoshop", id: "silgi" }) } },
  // Premiere / After Effects (Topuz 2): tuşlar programın kendi kısayol dosyasından (kisayollar/premiere.js, aftereffects.js)
  premiere: { ad: "Premiere Pro", programlar: ["adobe premiere pro.exe"], ayarlar: [
    ayar("Kare kare gez", t("ArrowRight"), t("ArrowLeft"), { is: pr("adimIleri", "adimGeri"), hassasiyet: 20 }),
    ayar("Zaman çizelgesi yakınlaştır", tek("yukari", ["alt"], false), tek("asagi", ["alt"], false)),
    ayar("Kesme noktaları", t("ArrowDown"), t("ArrowUp"), { is: pr("sonrakiKesim", "oncekiKesim"), hassasiyet: 40 }),
    IMLEC, IMLEC_DEGER, { ...GERI_AL, is: pr("yinele", "geriAl") },
  ], dugmeler: { sol: dugme("Kes", k("k", C), { parca: "premiere", id: "kes" }), sag: dugme("Oynat", t("Space"), { parca: "premiere", id: "oynat" }) } },
  afterEffects: { ad: "After Effects", programlar: ["afterfx.exe"], ayarlar: [
    ayar("Kare kare gez", t("PageDown"), t("PageUp"), { is: ae("kareIleri", "kareGeri"), hassasiyet: 20 }),
    ayar("Yakınlaştır", k("."), k(","), { is: ae("yakinlastir", "uzaklastir") }),
    IMLEC, IMLEC_DEGER, { ...GERI_AL, is: ae("yinele", "geriAl") },
  ], dugmeler: { sol: dugme("Böl", k("d", C, S), { parca: "afterEffects", id: "bol" }), sag: dugme("Oynat", t("Space")) } }, // dil-tr
  lightroom: { ad: "Lightroom", programlar: ["lightroom.exe"], ayarlar: [
    ayar("Seçili ayar", k("="), k("-")),
    ayar("Sonraki ayar", k("."), k(","), { hassasiyet: 40 }),
    ayar("Fotoğraflar", t("ArrowRight"), t("ArrowLeft"), { hassasiyet: 40 }),
    ayar("Yakınlaştır", k("=", C), k("-", C), { hassasiyet: 45 }),
    IMLEC_DEGER, GERI_AL_Y,
  ], dugmeler: { sol: dugme("Önce/sonra", k("\\")), sag: dugme("Sıfırla", k("r", C, S)) } },
  resolve: { ad: "DaVinci Resolve", programlar: ["resolve.exe"], ayarlar: [
    ayar("Kare kare gez", t("ArrowRight"), t("ArrowLeft"), { hassasiyet: 20 }),
    ayar("Zaman çizelgesi yakınlaştır", k("=", C), k("-", C)),
    ayar("Kesme noktaları", t("ArrowDown"), t("ArrowUp"), { hassasiyet: 40 }),
    IMLEC, IMLEC_DEGER, GERI_AL,
  ], dugmeler: { sol: dugme("Kes", k("b", C)), sag: dugme("Oynat", t("Space")) } },
  // Blender: imlecin altındaki sayı alanı Ctrl + fare tekerleğiyle adım adım değişir (Blender kılavuzu: alanlar); tuşlar kurulumdaki keymap dosyasından
  blender: { ad: "Blender", programlar: ["blender.exe"], ayarlar: [
    ayar("Sayı alanı (imlecin altındaki)", tek("yukari", ["ctrl"], false), tek("asagi", ["ctrl"], false), { hassasiyet: 20 }),
    ayar("Kare kare gez", t("ArrowRight"), t("ArrowLeft"), { is: bl("kareIleri", "kareGeri"), hassasiyet: 20 }),
    YAKIN_TEKER,
    ayar("Anahtar kareler", t("ArrowUp"), t("ArrowDown"), { is: bl("anahtarSonraki", "anahtarOnceki"), hassasiyet: 40 }),
    ayar("Fırça boyutu", t("BracketRight"), t("BracketLeft"), { is: bl("fircaBuyut", "fircaKucult"), hassasiyet: 20 }),
    { ...GERI_AL, is: bl("yinele", "geriAl") },
  ], dugmeler: { sol: dugme("Oynat", t("Space"), { parca: "blender", id: "oynat" }) } },
  // Unity / Unreal: sayı alanları (Unity'de alanın adı) fareyle yatay sürüklenerek değişir
  unity: { ad: "Unity", programlar: ["unity.exe"], ayarlar: [
    SAYI_SURUKLE, YAKIN_TEKER, GERI_AL_Y, IMLEC_DEGER,
  ], dugmeler: { sol: dugme("Oynat", k("p", C)), sag: dugme("Odakla", k("f")) } },
  unreal: { ad: "Unreal Engine", programlar: ["unrealeditor.exe", "ue4editor.exe"], ayarlar: [
    SAYI_SURUKLE, YAKIN_TEKER, GERI_AL_Y, IMLEC_DEGER,
  ], dugmeler: { sol: dugme("Oynat", k("p", A)), sag: dugme("Odakla", k("f")) } },
  sketchup: { ad: "SketchUp", programlar: ["sketchup.exe"], ayarlar: [
    YAKIN_TEKER,
    ayar("Sahneler", t("PageDown"), t("PageUp"), { hassasiyet: 45 }),
    GERI_AL_Y, IMLEC_DEGER,
  ], dugmeler: { sol: dugme("Seç", t("Space")), sag: dugme("Yörünge", k("o")) } }, // dil-tr
  shapr3d: { ad: "Shapr3D", programlar: ["shapr3d.exe"], ayarlar: [
    YAKIN_TEKER,
    ayar("Geri al", null, k("z", C), { hassasiyet: 45 }),
    IMLEC_DEGER,
  ] },
  // OBS: kısayolları kullanıcı kendisi atar (varsayılan yok); ses sürgüleri imlecin altındaki değerle
  obs: { ad: "OBS Studio", programlar: ["obs64.exe"], ayarlar: [
    IMLEC_DEGER, IMLEC,
    ayar("Windows sesi", { tur: "anaSes", islem: "artir", deger: 2 }, { tur: "anaSes", islem: "azalt", deger: 2 }),
  ] },
};
// BICIM 1 → 2: eski hazır atamalar fiziksel tuş kodluydu (Türkçe Q'da "]" yerine "ü" basıyordu). Hazır profillerdeki, adı hazır
// listede olan atamalar yenisiyle değiştirilir (hassasiyet ve kullanıcının seçtiği düğmeler kalır); kaldırılan ayarın yerine geçen ad.
const ESKI_AD = { "Katman (üst / alt)": "Katman sırası" };
function eskiyiCevir(o) {
  if (!Array.isArray(o.profiller)) return o;
  if (Number(o.bicim) < 2) o = birdenIkiye(o);
  if (Number(o.bicim) < 3) o = ikidenUce(o);
  return o;
}
// BICIM 2 → 3: hazır profildeki, hazır listedekiyle AYNI (kullanıcı değiştirmemiş) ayar ve düğmelere programın dosyasındaki iş eklenir
function ikidenUce(o) {
  // Kayıttaki işlem doğrulamadan geçmiştir (etiket eklenmiş, sıra değişmiş olabilir): sadece özü karşılaştırılır
  const oz = (a) => {
    if (a == null || typeof a !== "object") return null;
    if (a.tur === "tus") return { tur: "tus", kodlar: [...(Array.isArray(a.kodlar) ? a.kodlar : [])].sort(), karakter: String(a.karakter || "").toLowerCase() };
    const { etiket, ...r } = a; void etiket; return r;
  };
  const ayni = (a, b) => JSON.stringify(oz(a)) === JSON.stringify(oz(b));
  const profiller = o.profiller.map((p) => {
    const h = p && HAZIR[p.hazir];
    if (!h || !p.topuzlar || typeof p.topuzlar !== "object") return p;
    const topuzlar = {};
    for (const [n, x] of Object.entries(p.topuzlar)) {
      if (!x || typeof x !== "object") { topuzlar[n] = x; continue; }
      const y = { ...x }, a = h.ayarlar.find((q) => q.ad === x.ad);
      if (a && a.is && !y.is && ayni(x.arti, a.arti) && ayni(x.eksi, a.eksi)) y.is = a.is;
      for (const yer of ["bas", "sol", "sag"]) {
        const d = y[yer], hd = d && Object.values(h.dugmeler || {}).find((q) => q.ad === d.ad);
        if (hd && hd.is && !d.is && ayni(d.islem, hd.islem)) y[yer] = { ...d, is: hd.is };
      }
      topuzlar[n] = y;
    }
    return { ...p, topuzlar };
  });
  return { ...o, bicim: 3, profiller };
}
function birdenIkiye(o) {
  const fizikselMi = (a) => !a || a.tur !== "tus" || !a.karakter;
  const profiller = o.profiller.map((p) => {
    const h = p && HAZIR[p.hazir];
    if (!h || !p.topuzlar || typeof p.topuzlar !== "object") return p;
    const topuzlar = {};
    for (const [n, x] of Object.entries(p.topuzlar)) {
      if (!x || typeof x !== "object") { topuzlar[n] = x; continue; }
      const ad = ESKI_AD[x.ad] || x.ad;
      const yeni = h.ayarlar.find((a) => a.ad === ad) || HAZIR.genel.ayarlar.find((a) => a.ad === ad);
      let y = { ...x };
      if (yeni && fizikselMi(x.arti) && fizikselMi(x.eksi)) {
        y = { ...y, ad: yeni.ad, arti: yeni.arti, eksi: yeni.eksi };
        if (yeni.is) y.is = yeni.is; else delete y.is;
      }
      for (const yer of ["bas", "sol", "sag"]) {
        const d = y[yer], hd = d && Object.values(h.dugmeler || {}).find((q) => q.ad === d.ad);
        if (hd && d.islem && d.islem.tur === "tus" && !d.islem.karakter) y[yer] = JSON.parse(JSON.stringify(hd));
      }
      topuzlar[n] = y;
    }
    return { ...p, topuzlar };
  });
  // Otomatik topuz (karar 47): eski kayda yeni hazır profil eklenmez (varsayılan profiller artık gelmez)
  return { ...o, bicim: 2, profiller };
}
// Yeni kurulum: sadece boş Genel (tanınmayan programda çalışan profil; silinemez). Program profillerini kullanıcı ekler.
function bosGenel() { return { id: "genel", ad: "Genel", programlar: [], hazir: "", topuzlar: {} }; }
function ilkVeri() { return { bicim: BICIM, surum: 0, profiller: [bosGenel()] }; }
// Seçme listesi (katalog): telefona/bilgisayara tanım yazabilen cihaza gider; "birkaç dokunuşla atama" bundan
// ek: Genel listesine eklenen, o an var olan ayarlar (Voicemeeter kanalları, 4b; doğrulamadan geçer)
export function katalog(ek) {
  const k = {};
  for (const [a, h] of Object.entries(HAZIR)) k[a] = { ad: h.ad, ayarlar: h.ayarlar, dugmeler: h.dugmeler || {} };
  const l = [];
  for (const x of Array.isArray(ek) ? ek : []) { try { const t = topuzDogrula(x, "Ayar"); l.push({ ...x, arti: t.arti, eksi: t.eksi }); } catch { /* bozuk ayar atlanır */ } }
  if (l.length) k.genel = { ...k.genel, ayarlar: [...k.genel.ayarlar, ...l] };
  return k;
}

// ---------- Telefonun tuş listesi (Topuz 2): Sahip telefonda "Kendi kısayolum" bundan seçilir ----------
// Tek kaynak: arayüz listeyi topuzTanim mesajıyla alır. Değiştirici sadece Ctrl/Shift/Alt (Win yok); tek bir asıl tuş: adlı tuş ya da
// karakter (basarken o anki klavye düzeninde doğru tuş + Shift/AltGr bulunur: Türkçe Q'da "\" AltGr ile gider).
const FLER = Array.from({ length: 24 }, (_, i) => "F" + (i + 1));
export const TELEFON_TUSLARI = Object.freeze({
  degistirici: ["ControlLeft", "ShiftLeft", "AltLeft"],
  adli: ["Space", "Enter", "Escape", "Tab", "Backspace", "Delete", "Insert", "Home", "End", "PageUp", "PageDown", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", ...FLER],
  karakter: [..."abcdefghijklmnopqrstuvwxyzçğıöşü0123456789.,-=+*/\\[]{}()<>;:'\"`~!?@#$%^&|_"], // dil-tr
});
function telefonTusuGecerli(i) {
  if (!i || i.tur !== "tus") return true; // makro ve öteki işlemler kendi doğrulamasından geçer
  const kodlar = Array.isArray(i.kodlar) ? i.kodlar : [];
  const asil = kodlar.filter((k) => !TELEFON_TUSLARI.degistirici.includes(k));
  if (yasakBirlesim(kodlar)) return false; // Alt+F4, Alt+Tab, Ctrl+Esc… (kisayollar.js YASAK)
  if (i.karakter) return !asil.length && TELEFON_TUSLARI.karakter.includes(i.karakter);
  return asil.length === 1 && TELEFON_TUSLARI.adli.includes(asil[0]);
}
// Bir profil listesindeki bütün klavye kısayolları (çevirme yönleri + düğmeler), karşılaştırma için yazı olarak
function tusIzleri(profiller) {
  const l = [];
  const ekle = (i) => { if (i && i.tur === "tus") l.push(JSON.stringify([[...(i.kodlar || [])].sort(), i.karakter || ""])); };
  for (const p of profiller || []) for (const x of Object.values(p.topuzlar || {})) {
    if (!x) continue;
    ekle(x.arti); ekle(x.eksi);
    for (const yer of ["bas", "sol", "sag"]) if (x[yer]) ekle(x[yer].islem);
  }
  return l;
}
const HAZIR_IZ = new Set(tusIzleri(Object.keys(HAZIR).map((a) => ({ topuzlar: Object.fromEntries([
  ...HAZIR[a].ayarlar.map((x, i) => [i, x]), ...Object.values(HAZIR[a].dugmeler || {}).map((d, i) => ["d" + i, { bas: d }]), ["o", { bas: ONAYLA }]]) }))));

// ---------- Doğrulama ----------
function yazi(v, en) { return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, en) : ""; }
function exeAdi(x) {
  const ad = exeAdiAl(x); // program-yolu.js
  if (!ad) throw dilHatasi("sunucu.topuz.programAdiExeIle");
  return ad;
}
function dugmeDogrula(d, ne) {
  if (d == null) return null;
  if (typeof d !== "object") throw new Error(ne + ": bozuk");
  const ad = yazi(d.ad, 16);
  const i = d.islem;
  if (!i || typeof i !== "object") throw new Error(ne + ": işlem seçilmedi");
  if (i.tur === "makro") {
    if (typeof i.id !== "string" || !KIMLIK.test(i.id)) throw new Error(ne + ": makro seçilmedi");
    return { ad: ad || "Makro", islem: { tur: "makro", id: i.id } };
  }
  if (i.tur !== "tus") throw new Error(ne + ": sadece kısayol ya da makro atanabilir");
  const x = { ad: ad || "Kısayol", islem: adimDogrula(i) };
  const is = d.is && typeof d.is === "object" && typeof d.is.parca === "string" && parcaVarMi(d.is.parca) && KIMLIK.test(String(d.is.id || "")) ? { parca: d.is.parca, id: d.is.id } : null;
  if (is) x.is = is;
  return x;
}
// Programın kısayol dosyasındaki iş: { parca, arti, eksi } (kimlikler kisayollar/<parça>.js listesinden; bilinmeyen parça atılır)
function isDogrula(v) {
  if (!v || typeof v !== "object" || typeof v.parca !== "string" || !parcaVarMi(v.parca)) return null;
  const kim = (x) => (typeof x === "string" && KIMLIK.test(x) ? x : "");
  const arti = kim(v.arti), eksi = kim(v.eksi);
  return arti || eksi ? { parca: v.parca, arti, eksi } : null;
}
function topuzDogrula(x, ne) {
  if (!x || typeof x !== "object") throw new Error(ne + " bozuk");
  const ad = yazi(x.ad, 30);
  if (!ad) throw new Error(ne + ": adı yok");
  const yon = (a, y) => { if (a == null) return null; try { return kontrolIslemDogrula(a); } catch (h) { throw new Error(ne + ", " + y + ": " + h.message); } };
  const arti = yon(x.arti, "sağa"), eksi = yon(x.eksi, "sola");
  if (!arti && !eksi) throw new Error(ne + ": hiçbir yöne işlem seçilmedi");
  const h = Math.round(Number(x.hassasiyet));
  const y = { ad, arti, eksi, hassasiyet: Number.isFinite(h) ? Math.max(HASSASIYET.en, Math.min(HASSASIYET.enCok, h)) : HASSASIYET.varsayilan,
    bas: dugmeDogrula(x.bas, ne + ", ortası"), sol: dugmeDogrula(x.sol, ne + ", sol düğme"), sag: dugmeDogrula(x.sag, ne + ", sağ düğme") };
  const is = isDogrula(x.is);
  if (is) y.is = is;
  return y;
}
function profilDogrula(p, i) {
  if (!p || typeof p !== "object") throw new Error((i + 1) + ". profil bozuk");
  const id = String(p.id || "");
  if (!KIMLIK.test(id)) throw new Error((i + 1) + ". profilin kimliği geçersiz");
  const ad = yazi(p.ad, 30);
  if (!ad) throw new Error((i + 1) + ". profilin adı yok");
  const programlar = id === "genel" ? [] : [...new Set((Array.isArray(p.programlar) ? p.programlar : []).slice(0, EN_COK_PROGRAM).map(exeAdi))];
  if (id !== "genel" && !programlar.length) throw dilHatasi("sunucu.topuz.programSecilmedi", { ad: ad });
  const topuzlar = {};
  const ham = p.topuzlar && typeof p.topuzlar === "object" ? p.topuzlar : {};
  for (let n = 1; n <= TOPUZ_SAYISI; n++) {
    const x = ham[String(n)];
    if (x != null) topuzlar[String(n)] = topuzDogrula(x, "“" + ad + "”, " + n + ". topuz");
  }
  const hazir = typeof p.hazir === "string" && Object.prototype.hasOwnProperty.call(HAZIR, p.hazir) ? p.hazir : "";
  return { id, ad, programlar, hazir, topuzlar };
}
function listeDogrula(ham) {
  if (!Array.isArray(ham)) throw dilHatasi("sunucu.topuz.profilListesiBozuk");
  if (ham.length > EN_COK_PROFIL) throw dilHatasi("sunucu.topuz.enFazlaProfil", { n: EN_COK_PROFIL });
  const l = ham.map(profilDogrula);
  if (new Set(l.map((p) => p.id)).size !== l.length) throw dilHatasi("sunucu.topuz.ayniKimlikliIkiProfil");
  if (!l.some((p) => p.id === "genel")) throw dilHatasi("sunucu.topuz.genelProfilSilinemez");
  const exe = l.flatMap((p) => p.programlar);
  if (new Set(exe).size !== exe.length) throw dilHatasi("sunucu.topuz.birProgramIkiProfilde");
  return l;
}
function oku(dosya) {
  let o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !Array.isArray(o.profiller)) throw dilHatasi("sunucu.topuz.dosyaninIciBeklenenBicimde");
  o = eskiyiCevir(o);
  const profiller = [];
  o.profiller.slice(0, EN_COK_PROFIL).forEach((p, i) => {
    try { const x = profilDogrula(p, i); if (!profiller.some((y) => y.id === x.id)) profiller.push(x); }
    catch (h) { kayit.uyari("[topuz] Bozuk profil yok sayıldı", h.message); }
  });
  if (!profiller.some((p) => p.id === "genel")) profiller.unshift(bosGenel());
  const sabit = typeof o.sabit === "string" && profiller.some((p) => p.id === o.sabit) ? o.sabit : "";
  return { bicim: BICIM, surum: Number(o.surum) || 0, profiller, sabit };
}

export function topuzKur({ P } = {}) {
  let veri = ilkVeri();
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "topuz", oku,
    geriYazi: "Topuz profilleri yedekten geri yüklendi", bosYazi: "boş Genel profille başlıyor" });
  if (dosya.veri) veri = dosya.veri;
  function yaz() { dosya.yaz(veri); }

  // ---------- Öndeki programa göre profil ----------
  // Bu programın kendi penceresi öndeyken profil değişmez (bilgisayardaki paneli kullanırken Genel'e düşmesin)
  let sonExe = "", sonYol = "", sonOku = 0;
  function ondekiExe(taze) {
    const simdi = Date.now();
    if (taze || simdi - sonOku > 250) {
      sonOku = simdi;
      const o = ondekiOku();
      if (o && o.exe && o.pid !== process.pid && o.exe !== KENDI_EXE) { sonExe = o.exe; sonYol = o.yol || ""; }
    }
    return sonExe;
  }
  // Programın kısayol dosyasından o işin şu anki tuşu (varsa); yoksa profildeki işlem (karakter tuşu)
  // Dosyadan gelen tuş da sabit listeden geçer (islemler.js); geçmezse profildeki işlem
  function isCoz(is, isId, yedek) {
    if (!is || !isId) return yedek;
    try {
      const x = isTuslari(is.parca, sonYol).get(isId);
      if (x && (x.kodlar.length || x.karakter)) return adimDogrula({ tur: "tus", kodlar: x.kodlar, ...(x.karakter ? { karakter: x.karakter } : {}) });
    } catch { /* yedek */ }
    return yedek;
  }
  function genel() { return veri.profiller.find((p) => p.id === "genel"); }
  function sabitProfil() { return veri.sabit ? veri.profiller.find((p) => p.id === veri.sabit) || null : null; }
  // Sabitlenmiş profil varsa o; yoksa öndeki programın profili; tanınmayanda Genel
  function etkinProfil(exe) { return sabitProfil() || (exe && veri.profiller.find((p) => p.programlar.includes(exe))) || genel(); }
  // n. topuzun şu anki ataması: { profil, x } (profil boşsa Genel'deki)
  function coz(n, exe) {
    const p = etkinProfil(exe), g = genel(), x = p.topuzlar[n];
    if (x) return { profil: p, x };
    return g.topuzlar[n] ? { profil: g, x: g.topuzlar[n] } : null;
  }
  // Hedefin şu anki ataması. Programa bağlı tekerlek sadece kendi profili etkinken çözülür (değilse null: soluk, iş gitmez);
  // Genel'in tekerlekleri yuva düğmeleriyle kullanılır, bağlanmaz.
  function hedeftenCoz(h, exe) {
    if (!h.profil) return coz(h.n, exe);
    const p = veri.profiller.find((q) => q.id === h.profil);
    if (!p || p.id === "genel" || etkinProfil(exe).id !== p.id || !p.topuzlar[h.n]) return null;
    return { profil: p, x: p.topuzlar[h.n] };
  }

  // ---------- Bütün cihazlara: etiketler ----------
  // { profil: "Photoshop", topuzlar: { "1": { ad, kaynak, hassasiyet, akici, bas, sol, sag } } } — tuş ve program adı yok
  let durumJson = "", durum = { tip: "topuzDurum", profil: "", topuzlar: {} };
  // programlar: programa bağlı tekerlekler (Genel dışındaki her profilin dolu tekerlekleri; düğme listesinde programın başlığı altında)
  const etiket = (x, kaynak) => ({ ad: x.ad, kaynak, hassasiyet: x.hassasiyet,
    akici: { arti: kontrolAkiciMi(x.arti), eksi: kontrolAkiciMi(x.eksi) },
    bas: x.bas ? x.bas.ad : "", sol: x.sol ? x.sol.ad : "", sag: x.sag ? x.sag.ad : "" });
  function durumHesapla() {
    const exe = ondekiExe(false), p = etkinProfil(exe), topuzlar = {};
    for (let n = 1; n <= TOPUZ_SAYISI; n++) {
      const c = coz(String(n), exe);
      if (c) topuzlar[n] = etiket(c.x, c.profil.ad);
    }
    const programlar = veri.profiller.filter((q) => q.id !== "genel" && Object.keys(q.topuzlar).length).map((q) => ({ id: q.id, ad: q.ad,
      topuzlar: Object.fromEntries(Object.entries(q.topuzlar).map(([n, x]) => [n, etiket(x, q.ad)])) }));
    return { tip: "topuzDurum", profil: p.ad, profilId: p.id, sabit: !!sabitProfil(), topuzlar, programlar };
  }
  function durumYay(zorla) {
    const d = durumHesapla(), j = JSON.stringify(d);
    if (!zorla && j === durumJson) return;
    durumJson = j; durum = d;
    for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran") gonder(w, d);
  }
  function yokla() {
    if (![...wss.clients].some((w) => w.yetkili && w.rol !== "ekran")) return;
    ondekiExe(true);
    durumYay(false);
  }
  setInterval(korumali("topuz", yokla), YOKLAMA_MS);

  // ---------- Tanım: bilgisayar ve Sahip cihaz ----------
  function tanimMesaji() {
    const ek = P && P.voicemeeter && typeof P.voicemeeter.topuzAyarlari === "function" ? P.voicemeeter.topuzAyarlari() : [];
    return { tip: "topuzTanim", surum: veri.surum, profiller: veri.profiller, sabit: veri.sabit || "", katalog: katalog(ek), tuslar: TELEFON_TUSLARI, yerel: false };
  }
  function tanimGonder(w) { gonder(w, { ...tanimMesaji(), yerel: !!w.yerel }); }
  function tanimlariGonder() { for (const w of wss.clients) if (w.yetkili && tanimYazabilir(w)) tanimGonder(w); }

  function cihazGirdi(ws) {
    gonder(ws, durum.topuzlar && durumJson ? durum : durumHesapla());
    if (tanimYazabilir(ws)) tanimGonder(ws);
  }

  // ---------- Makro parçasının kullandıkları ----------
  // Çevirme: makro.js kontrolGirdi "topuz-<hedef>" kimliği için bunu sorar. Dönen tekerlek tanımı gibi (id, ad, tur, hassasiyet, arti, eksi).
  // Programa bağlı tekerleğin profili etkin değilse null: iş gönderilmez.
  function kontrol(hedef) {
    const h = topuzHedefCoz(hedef);
    if (!h) return null;
    const c = hedeftenCoz(h, ondekiExe(false));
    if (!c) return null;
    const x = c.x;
    return { id: "topuz-" + hedef, ad: c.profil.ad + " · " + x.ad, tur: "tekerlek", hassasiyet: x.hassasiyet,
      arti: isCoz(x.is, x.is && x.is.arti, x.arti), eksi: isCoz(x.is, x.is && x.is.eksi, x.eksi) };
  }
  // Ortaya / yan düğmeye basma: komut "topuz" { no: hedef ("N" ya da "N:<profil>"), dugme: "bas" | "sol" | "sag" }
  function bas(ws, v) {
    const h = topuzHedefCoz(v && v.no), d = v && v.dugme;
    if (!h || !["bas", "sol", "sag"].includes(d)) throw dilHatasi("sunucu.topuz.bilinmeyenTopuzDugmesi");
    if (!ws.yerel && !ws.sifreli) throw dilHatasi("sunucu.topuz.topuzSadeceSifreliBaglantidan");
    const c = hedeftenCoz(h, ondekiExe(true));
    if (!c && h.profil) {
      const p = veri.profiller.find((q) => q.id === h.profil);
      throw p ? dilHatasi("sunucu.topuz.programOndeDegil", { ad: p.ad }) : dilHatasi("sunucu.topuz.bilinmeyenTopuzDugmesi");
    }
    const x = c && c.x[d];
    if (!x) return { bos: true };
    if (!P || !P.makro) throw dilHatasi("sunucu.topuz.makroBolumuCalismiyorAyrinti");
    if (x.islem.tur === "makro") return P.makro.girdi(ws, x.islem.id);
    P.makro.tekIslem(ws, isCoz(x.is, x.is && x.is.id, x.islem));
    return { tamam: true };
  }

  // ---------- Kaydetme ----------
  // Profili sabitle / sabiti kaldır (Topuz 2): { tip: "topuzSabitle", profil: "<kimlik>" | "" }
  function sabitle(ws, m) {
    const cevap = (ok, hata) => gonder(ws, { tip: "topuzSabitSonuc", ok, ...(hata ? { hata } : {}) });
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen topuz sabitleme isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : ""} (${ws.adres})`);
      return cevap(false, T(ws, "sunucu.topuz.c.yetki"));
    }
    const id = typeof m.profil === "string" ? m.profil : "";
    if (id && (!KIMLIK.test(id) || !veri.profiller.some((p) => p.id === id))) return cevap(false, T(ws, "sunucu.topuz.c.profilYok"));
    if ((veri.sabit || "") === id) return cevap(true);
    const onceki = veri;
    veri = { ...veri, sabit: id };
    try { yaz(); } catch (h) {
      veri = onceki;
      kayit.hata("[topuz] Sabit profil kaydedilemedi", h.message);
      return cevap(false, T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }));
    }
    kayit.bilgi(id ? "Topuz profili sabitlendi" : "Topuz profili sabiti kaldırıldı", id);
    cevap(true);
    tanimlariGonder();
    durumYay(true);
  }

  function mesaj(ws, m) {
    if (m.tip === "topuzSabitle") return sabitle(ws, m);
    if (m.tip !== "topuzKaydet") return;
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen topuz tanımı yazma isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      return gonder(ws, { tip: "topuzKayitSonuc", ok: false, hata: T(ws, "sunucu.topuz.c.yetki") });
    }
    if (typeof m.temel === "number" && m.temel !== veri.surum) {
      tanimGonder(ws);
      return gonder(ws, { tip: "topuzKayitSonuc", ok: false, hata: T(ws, "sunucu.topuz.c.cakisma") });
    }
    let profiller;
    try {
      profiller = listeDogrula(m.profiller);
      // Program seçimi (hangi profil hangi programda) sadece bilgisayardan; Sahip telefon sadece atamaları değiştirir
      if (!ws.yerel) {
        const eski = new Map(veri.profiller.map((p) => [p.id, p.programlar.join("|")]));
        if (profiller.some((p) => eski.get(p.id) !== p.programlar.join("|"))) throw dilHatasi("sunucu.topuz.profilinProgramiSadeceBilgisayardan");
        // Yeni ya da değişen kısayol telefonun tuş listesinden olmalı. Muaf olan sadece: hazır profillerdeki tuşlar ve AYNI profil, AYNI
        // topuz, AYNI yerde duran değişmemiş değer (inceleme bulgusu 2: bilgisayarın kaydettiği Win'li birleşim başka yere kopyalanamaz).
        const iz = (i) => tusIzleri([{ topuzlar: { 1: { arti: i } } }])[0];
        const yerler = (x) => ({ arti: x.arti, eksi: x.eksi, bas: x.bas && x.bas.islem, sol: x.sol && x.sol.islem, sag: x.sag && x.sag.islem });
        const eskiP = new Map(veri.profiller.map((p) => [p.id, p]));
        for (const p of profiller) for (const [n, x] of Object.entries(p.topuzlar)) {
          const eskiX = eskiP.get(p.id) && eskiP.get(p.id).topuzlar[n];
          const eskiY = eskiX ? yerler(eskiX) : {};
          for (const [yer, i] of Object.entries(yerler(x))) {
            if (!i || i.tur !== "tus" || telefonTusuGecerli(i)) continue;
            const ayni = eskiY[yer] && eskiY[yer].tur === "tus" && iz(eskiY[yer]) === iz(i);
            if (!ayni && !(HAZIR_IZ.has(iz(i)) && !yasakBirlesim(i.kodlar))) throw dilHatasi("sunucu.topuz.telefondanBuTusSecilemez");
          }
        }
      }
    } catch (h) { return gonder(ws, { tip: "topuzKayitSonuc", ok: false, hata: hataYazisi(ws, h) }); }
    const onceki = veri;
    veri = { bicim: BICIM, surum: veri.surum + 1, profiller, sabit: profiller.some((p) => p.id === veri.sabit) ? veri.sabit : "" };
    try { yaz(); } catch (h) {
      veri = onceki;
      kayit.hata("[topuz] Topuzlar kaydedilemedi", h.message);
      return gonder(ws, { tip: "topuzKayitSonuc", ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
    }
    kayit.bilgi("Topuzlar kaydedildi", `${profiller.length} profil (${ws.cihaz ? ws.cihaz.ad : "bilgisayar"})`);
    gonder(ws, { tip: "topuzKayitSonuc", ok: true, surum: veri.surum });
    tanimlariGonder();
    durumYay(true);
  }

  kayit.bilgi("Topuzlar yüklendi", `${veri.profiller.length} profil`);
  return { TIPLER: ["topuzKaydet", "topuzSabitle"], mesaj, cihazGirdi, kontrol, bas, tanimlariGonder };
}
