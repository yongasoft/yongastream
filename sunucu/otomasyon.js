// Otomasyon parçası.
// İki tür otomasyon var (O8):
//   OBS otomasyonu: adım listesi ortak ayarlarda (V.otomasyonlar: { id, ad, adimlar }). Bugünkü (eski) otomasyonlar böyledir, aynen çalışır.
//   Program otomasyonu: V'de sadece { id, ad, tur: "program", adimlar: [{ tur }] } taslağı durur (düğme adı ve adım sayısı için;
//     hedef yok). Asıl adımlar bilgisayarın kendi dosyasındadır: veri/otomasyonlar.json. Program adımları yanında OBS adımları da
//     olabilir (karışık). Türün kaynağı bu dosyadır: dosyada adım listesi olan otomasyon program otomasyonudur.
//   Tetikleyiciler (her iki türde de) yine bu dosyadadır; çalıştırma otomasyon-tetik.js'te.
//
// Güvenlik:
//   - veri/otomasyonlar.json'a SADECE bilgisayarın kendisi (ws.yerel) yazar; telefondan gelen istek reddedilir ve kayda yazılır.
//     İçeriği (program adları, makro/işlem ayrıntıları, tetikleyiciler) sadece bilgisayardaki sayfaya gider, telefona gitmez.
//   - Bu dosyada tanımı olan otomasyonun V'deki kaydını telefon değiştiremez ve silemez (vKoru; komutlar.js ayar kaydında).
//   - Program adımları sadece kayıtlı programlardan (Başlat listesi + program bağlama; programlar.js kayitliProgramlar) seçilir;
//     açarken yol o an bu listeden okunur. İşlem adımı islemler.js'teki sabit listedendir (serbest komut yok). Programın kendisi
//     (yongastream) kapatılamaz.
//   - "Başka otomasyonu çalıştır" diye bir adım yoktur (döngü olamaz). Sıralı çalıştırma ve korumalar ortak adım motorundadır
//     (adim-motoru.js; makrolar da onu kullanır): adım ve süre sınırı, aynı otomasyon iki kez çalışmaz, hata veren adımda durur.
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir, yeniYol } from "./roller.js";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { ortakAl, VERI } from "./ayarlar.js";
import { wss, gonder, yayinla } from "./yayin.js";
import { motorKur } from "./adim-motoru.js";
import { adimDogrula, adimCalistir, yeniKomutDosyasiYok } from "./islemler.js";
import { programiOneAlOku, programKapatOku, hepsiniBirak } from "./sistem.js";
import { tetikDogrula, tetikKur } from "./otomasyon-tetik.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
import { exeAdiGecerli, KENDI_EXE } from "./program-yolu.js";
const OTO_EN_COK_ADIM = 20, OTO_EN_COK_SURE = 30 * 60 * 1000, OTO_EN_COK_BEKLE = 600, OTO_EN_COK_AYNI_ANDA = 5;
const DOSYA = path.join(VERI, "otomasyonlar.json");
const ESKI = path.join(VERI, "otomasyonlar.eski.json");
const BICIM = 1, EN_COK_TANIM = 300;
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;

// OBS adımları (V'de ve karışık program otomasyonunda aynı): hangi alanı var
const OBS_ADIM = { sahne: "hedef", sesKapat: "hedef", sesAc: "hedef", kaynakGoster: "hedef", kaynakGizle: "hedef",
  kayanAc: "", kayanKapat: "", bantGoster: "", kayitBaslat: "", kayitDurdur: "", replay: "", bekle: "sn" };
const PROGRAM_ADIM = { programAc: 1, programKapat: 1, programOne: 1 };
const yazi = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, "").slice(0, n);

// Bir adımı süzer. kati: kaydederken (kayıtlı program ve makro var mı da bakılır)
function adimTemizle(a, i, kati, P) {
  if (!a || typeof a !== "object" || typeof a.tur !== "string") throw new Error((i + 1) + ". adım bozuk");
  const t = a.tur;
  if (Object.prototype.hasOwnProperty.call(OBS_ADIM, t)) {
    if (OBS_ADIM[t] === "sn") return { tur: t, sn: Math.max(1, Math.min(OTO_EN_COK_BEKLE, Math.round(Number(a.sn)) || 1)) };
    if (OBS_ADIM[t] === "hedef") {
      const hedef = yazi(a.hedef, 200);
      if (!hedef) throw new Error((i + 1) + ". adımın hedefi yok");
      return { tur: t, hedef, hedefUuid: yazi(a.hedefUuid, 80) };
    }
    return { tur: t };
  }
  if (PROGRAM_ADIM[t]) {
    const exe = yazi(a.exe, 104).toLowerCase();
    if (!exeAdiGecerli(exe)) throw new Error((i + 1) + ". adımda program seçilmedi");
    if (kati) {
      const kayitli = P.programlar ? P.programlar.kayitliProgramlar() : [];
      if (!kayitli.some((p) => p.exe === exe)) throw new Error((i + 1) + ". adımdaki program kayıtlı değil (Başlat listesi ya da program bağlama)");
      if (exe === KENDI_EXE) throw new Error((i + 1) + ". adım: yongastream'in kendisi seçilemez");
    }
    return { tur: t, exe, ad: yazi(a.ad, 40) || exe };
  }
  if (t === "makro") {
    const id = String(a.id || "");
    if (!KIMLIK.test(id)) throw new Error((i + 1) + ". adımda makro seçilmedi");
    if (kati && !(P.makro && P.makro.makroVarMi(id))) throw new Error((i + 1) + ". adımdaki makro bulunamadı");
    return { tur: t, id, ad: yazi(a.ad, 40) };
  }
  if (t === "islem") {
    if (!a.islem || a.islem.tur === "bekle") throw new Error((i + 1) + ". adımda işlem seçilmedi");
    try { return { tur: t, islem: adimDogrula(a.islem) }; } catch (h) { throw new Error((i + 1) + ". adım: " + h.message); }
  }
  throw new Error((i + 1) + ". adım: bilinmeyen adım");
}

// Dosyadaki bir tanım: { id, adimlar: [...] | null (OBS otomasyonu: adımlar V'de), tetik: {...} | null }
function tanimTemizle(o, i, kati, P) {
  if (!o || typeof o !== "object") throw new Error((i + 1) + ". otomasyon tanımı bozuk");
  const id = String(o.id || "");
  if (!KIMLIK.test(id)) throw new Error((i + 1) + ". otomasyonun kimliği geçersiz");
  let adimlar = null;
  if (Array.isArray(o.adimlar)) {
    if (!o.adimlar.length) throw dilHatasi("sunucu.otomasyon.programOtomasyonundaEnAz");
    if (o.adimlar.length > OTO_EN_COK_ADIM) throw dilHatasi("sunucu.otomasyon.birOtomasyondaEnFazla", { OTO_EN_COK_ADIM: OTO_EN_COK_ADIM });
    adimlar = o.adimlar.map((a, j) => adimTemizle(a, j, kati, P));
  }
  const tetik = o.tetik ? tetikDogrula(o.tetik) : null;
  if (!adimlar && !tetik) return null; // dosyada tutulacak bir şey yok
  return { id, adimlar, tetik };
}

// obs: ObsBaglanti; P: parça listesi (kayan bant ve sosyal bant adımları P.ekranlar'ı, makro adımı P.makro'yu, program adımları P.programlar'ı kullanır)
export function otomasyonKur({ obs, P }) {
  // ---------- Bilgisayarın kendi tanım dosyası ----------
  let veri = { bicim: BICIM, surum: 0, liste: [] };
  function oku(dosya) {
    const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
    if (!o || typeof o !== "object" || !Array.isArray(o.liste)) throw dilHatasi("sunucu.otomasyon.dosyaninIciBeklenenBicimde");
    const liste = [];
    o.liste.slice(0, EN_COK_TANIM).forEach((x, i) => {
      try { const t = tanimTemizle(x, i, false, P); if (t && !liste.some((y) => y.id === t.id)) liste.push(t); }
      catch (h) { kayit.uyari("[otomasyon] Bozuk otomasyon tanımı yok sayıldı", h.message); }
    });
    return { bicim: BICIM, surum: Number(o.surum) || 0, liste };
  }
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "otomasyon", oku,
    geriYazi: "Otomasyon tanımları yedekten geri yüklendi", bosYazi: "program otomasyonları ve tetikleyiciler boş başlıyor" });
  if (dosya.veri) veri = dosya.veri;
  function yaz() { dosya.yaz(veri); }
  const tanimBul = (id) => veri.liste.find((x) => x.id === id) || null;
  function tanimMesaji() { return { tip: "otomasyonTanim", surum: veri.surum, liste: veri.liste }; }
  function tanimYerellere() { for (const w of wss.clients) if (w.yetkili && tanimYazabilir(w)) gonder(w, tanimMesaji()); }

  // ---------- Çalışan otomasyonlar: bütün cihazlarda aynı anda ----------
  function otoBildir(ws) {
    const m = { tip: "otomasyon", liste: [...motor.calisan].map(([id, c]) => ({ id, ad: c.ad, adim: c.adim, toplam: c.toplam })) };
    if (ws) { gonder(ws, m); if (tanimYazabilir(ws)) gonder(ws, tanimMesaji()); } else yayinla(m);
  }

  function ekranlar() {
    if (!P.ekranlar) throw dilHatasi("sunucu.otomasyon.ekranlarBolumuCalismiyorAyrinti");
    return P.ekranlar;
  }
  function kayitliProgram(exe) {
    const p = P.programlar ? P.programlar.kayitliProgramlar().find((x) => x.exe === exe) : null;
    if (!p) throw dilHatasi("sunucu.otomasyon.buProgramArtikKayitli");
    return p;
  }

  async function otoAdim(a, c, uyu) {
    const hedef = String(a.hedef || "");
    const kim = "otomasyon: " + c.ad;
    switch (a.tur) {
      case "bekle": return uyu(Math.max(1, Math.min(OTO_EN_COK_BEKLE, Number(a.sn) || 1)) * 1000);
      // Kalıcı kimlik (UUID) hâlâ geçerliyse o kullanılır (adı değişmiş sahne/ses de bulunur), değilse adıyla aranır
      case "sahne": return obs.komut("sahne", { hedef, hedefUuid: [...obs.sahneKimlik.values()].includes(a.hedefUuid) ? a.hedefUuid : "" });
      case "sesKapat": case "sesAc":
        return obs.komut("ses", { hedef, hedefUuid: [...obs.sesKimlik.values()].includes(a.hedefUuid) ? a.hedefUuid : "", islem: a.tur === "sesKapat" ? "kapat" : "ac" });
      case "kaynakGoster": case "kaynakGizle": return obs.komut("kaynakAyar", { oge: hedef, gorunur: a.tur === "kaynakGoster" });
      case "kayitBaslat": if (!obs.bagli) throw dilHatasi("sunucu.otomasyon.obsEBagliDegil"); if (!obs.durum.kayit) await obs.komut("kayit"); return;
      case "kayitDurdur": if (!obs.bagli) throw dilHatasi("sunucu.otomasyon.obsEBagliDegil"); if (obs.durum.kayit) await obs.komut("kayit"); return;
      case "replay": return obs.komut("replay");
      case "bantGoster": return ekranlar().bantGoster();
      case "kayanAc": return ekranlar().kayanAyarla(true, kim);
      case "kayanKapat": return ekranlar().kayanAyarla(false, kim);
      // Program aç: zaten açıksa yeniden açılmaz, öne alınır (Başlat'taki gibi); değilse kayıtlı yolu "ac" işlemiyle açılır
      case "programAc": {
        const p = kayitliProgram(a.exe);
        let d = "yok";
        try { d = programiOneAlOku(p.exe); } catch { d = "yok"; }
        if (d !== "yok") return;
        if (!p.yol) throw new Error(p.ad + ": programın yolu bilinmiyor (Başlat listesine ekle)");
        return adimCalistir(adimDogrula({ tur: "ac", yol: p.yol }), c, uyu);
      }
      case "programOne": {
        kayitliProgram(a.exe);
        const d = programiOneAlOku(a.exe);
        if (d === "yok") throw new Error((a.ad || a.exe) + " açık değil");
        if (d === "engel") throw dilHatasi("sunucu.otomasyon.windowsPrograminiOneAlmaya", { exe: (a.ad || a.exe) });
        return;
      }
      // Kapat: pencerelere "kapat" iletisi (X düğmesi gibi); zaten kapalıysa bir şey yapılmaz
      case "programKapat":
        kayitliProgram(a.exe);
        if (a.exe === KENDI_EXE) throw dilHatasi("sunucu.otomasyon.yongastreamInKendisiKapatilamaz");
        programKapatOku(a.exe);
        return;
      case "makro":
        if (!P.makro) throw dilHatasi("sunucu.otomasyon.makroBolumuCalismiyorAyrinti");
        return P.makro.otomasyondan(a.id, kim, () => c.iptal);
      case "islem": c.islemVar = true; return adimCalistir(a.islem, c, uyu);
      default: throw dilHatasi("sunucu.otomasyon.bilinmeyenAdim", { String: String(a.tur).slice(0, 30) });
    }
  }

  const motor = motorKur({
    ad: "otomasyon", enCokAdim: OTO_EN_COK_ADIM, enCokSure: OTO_EN_COK_SURE, sureYazi: "30 dakikalık", enCokAyniAnda: OTO_EN_COK_AYNI_ANDA,
    adimCalistir: otoAdim,
    degisti: () => otoBildir(),
    bitti(id, c, hata) {
      if (c.islemVar) hepsiniBirak(); // işlem adımı tuş bastıysa basılı tuş kalmasın
      if (hata) {
        kayit.hata("[otomasyon] Otomasyon durdu", `${c.ad}, ${c.adim}. adım: ${hata.message}`);
        yayinla({ tip: "otomasyonSonuc", ad: c.ad, adim: c.adim, hata: hata.message });
      } else {
        kayit.bilgi(c.iptal ? "Otomasyon durduruldu" : "Otomasyon tamamlandı", c.ad);
        yayinla({ tip: "otomasyonSonuc", ad: c.ad, durdu: c.iptal });
      }
    },
  });

  // kim: başlatan cihazın adı ya da "otomatik: <tetikleyici>" (pencere başlığı yok)
  function otoBaslat(id, kim) {
    const o = ortakAl();
    const tanim = ((o.V && o.V.otomasyonlar) || []).find((x) => x && x.id === id);
    if (!tanim) throw dilHatasi("sunucu.otomasyon.otomasyonBulunamadiSilinmisOlabilir");
    const ozel = tanimBul(id);
    // Dosyada tanımı olmayan (sadece ortak ayarda duran) otomasyonda yalnız OBS adımları çalışır:
    // işlem/program/makro adımı ortak ayardan gelirse atlanır ve kayda yazılır.
    let adimlar = ozel && ozel.adimlar ? ozel.adimlar : null;
    if (!adimlar) {
      const ham = (Array.isArray(tanim.adimlar) ? tanim.adimlar : []).filter((a) => a && typeof a.tur === "string");
      adimlar = ham.filter((a) => Object.prototype.hasOwnProperty.call(OBS_ADIM, a.tur));
      if (adimlar.length !== ham.length) kayit.uyari("Ortak ayardaki otomasyonda OBS dışı adım atlandı (sadece bilgisayarda tanımlanır)", yazi(tanim.ad, 40));
    }
    if (!adimlar.length) throw dilHatasi("sunucu.otomasyon.buOtomasyondaAdimYok");
    const c = motor.baslat(id, tanim.ad || "Otomasyon", adimlar, {});
    kayit.bilgi("Otomasyon başladı", `${c.ad} (${kim})`);
  }

  // Test botu (test-botu-bilgisayar.js): bellekteki geçici bir otomasyonu aynı süzgeç ve aynı adım işleviyle çalıştırır. Tanım dosyaya,
  // kayda ve cihazlara gitmez (kendi adım motoru). adimOncesi(adim): her adımdan önce; hata verirse otomasyon orada durur.
  function deneCalistir(adimlar, adimOncesi) {
    const t = tanimTemizle({ id: "test-botu", adimlar, tetik: null }, 0, true, P);
    return new Promise((coz, red) => {
      const m = motorKur({ ad: "otomasyon", enCokAdim: OTO_EN_COK_ADIM, enCokSure: 15000, sureYazi: "", enCokAyniAnda: 1, degisti() {},
        adimCalistir: (a, c, uyu) => { adimOncesi(a); return otoAdim(a, c, uyu); },
        bitti(_id, _c, hata) { hepsiniBirak(); if (hata) red(hata); else coz(); } });
      m.baslat(t.id, "t", t.adimlar, {});
    });
  }

  function otoDurdur(id) { return motor.durdur(id); }
  function hepsiniDurdur(kim) {
    const n = motor.hepsiniDurdur();
    if (n) kayit.bilgi("Bütün otomasyonlar durduruldu", `${kim}, ${n} otomasyon`);
    return n;
  }

  // ---------- Tanımı kaydetme (sadece bilgisayar) ----------
  function mesaj(ws, m) {
    if (m.tip !== "otomasyonTanimKaydet") return;
    const cevap = (x) => gonder(ws, { tip: "otomasyonTanimSonuc", ...x });
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen otomasyon tanımı yazma isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      return cevap({ ok: false, hata: T(ws, "sunucu.otomasyon.c.yetki") });
    }
    if (typeof m.temel === "number" && m.temel !== veri.surum) {
      gonder(ws, tanimMesaji());
      return cevap({ ok: false, hata: T(ws, "sunucu.otomasyon.c.cakisma") });
    }
    let liste;
    try {
      const ham = Array.isArray(m.liste) ? m.liste : [];
      if (ham.length > EN_COK_TANIM) throw dilHatasi("sunucu.otomasyon.enFazlaOtomasyon", { n: EN_COK_TANIM });
      liste = ham.map((x, i) => tanimTemizle(x, i, true, P)).filter(Boolean);
      if (new Set(liste.map((x) => x.id)).size !== liste.length) throw dilHatasi("sunucu.otomasyon.ayniKimlikliIkiOtomasyon");
      if (yeniYol(ws, veri, liste, P)) throw dilHatasi("sunucu.otomasyon.yeniDosyaYaDa");
      yeniKomutDosyasiYok(veri, liste);
    } catch (h) { return cevap({ ok: false, hata: hataYazisi(ws, h) }); }
    const onceki = veri;
    veri = { bicim: BICIM, surum: onceki.surum + 1, liste };
    try { yaz(); } catch (h) { veri = onceki; return cevap({ ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) }); }
    kayit.bilgi("Otomasyon tanımları kaydedildi", `${liste.length} tanım (${ws.cihaz.ad})`);
    tetik.yenile();
    cevap({ ok: true });
    tanimYerellere();
  }

  // ---------- Telefonun ayar kaydı: tanımı bu dosyada olan otomasyonun V kaydı korunur ----------
  // Dönen: bir şey geri alındı mı. yeniV yerinde değişir.
  function vKoru(eskiV, yeniV) {
    if (!veri.liste.length) return false;
    const eski = Array.isArray(eskiV && eskiV.otomasyonlar) ? eskiV.otomasyonlar : [];
    const l = Array.isArray(yeniV.otomasyonlar) ? yeniV.otomasyonlar.slice() : [];
    let degisti = false;
    for (const t of veri.liste) {
      const e = eski.find((x) => x && x.id === t.id), i = l.findIndex((x) => x && x.id === t.id);
      if (!e && i >= 0) { l.splice(i, 1); degisti = true; }
      else if (e && i < 0) { l.push(e); degisti = true; }
      else if (e && JSON.stringify(l[i]) !== JSON.stringify(e)) { l[i] = e; degisti = true; }
    }
    if (degisti) { yeniV.otomasyonlar = l; kayit.uyari("Telefondan gelen otomasyon değişikliği geri alındı", "program otomasyonu ya da tetikleyicisi olan otomasyonlar sadece bilgisayardan değişir"); }
    return degisti;
  }

  // ---------- Tetikleyiciler ----------
  const tetik = tetikKur({
    obs,
    tanimlar: () => veri.liste,
    baslat: (id, kim) => otoBaslat(id, kim),
    calisiyor: (id) => motor.calisan.has(id),
    kendiExe: () => KENDI_EXE,
  });

  // PB 5a: bağlantı merkezinin olayı (sunucu.js bağlar; P.baglantilar bu parçadan sonra açılır)
  const platformOlayi = (o) => tetik.platformOlayi(o);
  return { deneCalistir, otoBildir, otoBaslat, otoDurdur, hepsiniDurdur, mesaj, vKoru, platformOlayi };
}
