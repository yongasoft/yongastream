// Voicemeeter bağlantısı (4b): Voicemeeter (Standard / Banana / Potato) kuruluysa kendiliğinden bulunur ve programa açılır.
//
// Ne var: giriş (Strip) ve çıkış (Bus) kanallarının ses düzeyi (-60…+12 dB), sessiz, girişlerin A/B yönlendirmesi, kayıtlı ayar
// dosyası yükleme. Kullanıldığı yerler: Mikser bölümü ("vm" mesajı + "vmIslem"), makro adımı (islemler.js "voicemeeter"),
// tekerlek / kaydırıcı / topuz ses hedefi (islemler.js KONTROL_SES "vmSes"; topuz kataloğuna kanal başına bir ayar eklenir).
//
// Kurulu değilse: telefona { kurulu: false } gider ve bölüm hiç görünmez; hata yazılmaz. Arada (dakikada bir, sadece cihaz bağlıyken)
// yeniden bakılır: program açıkken Voicemeeter kurulursa da bulunur. Voicemeeter kapalıysa birkaç saniyede bir açıldı mı diye bakılır.
//
// Eşzamanlılık: Voicemeeter'ın kendi "değişiklik var mı" bayrağı (IsParametersDirty) sadece en az bir cihaz bağlıyken KIRLI_MS'de
// bir sorulur (tek, çok hafif çağrı); değişiklik varsa kanallar okunur, durum değiştiyse bütün cihazlara aynı "vm" mesajı gider.
// Buradan yapılan değişiklik de hemen yayılır (sonra Voicemeeter'dan okunan gerçek değer esas alınır).
//
// Güvenlik: işlemler islemler.js'teki sabit listeden (vmIslemDogrula: kanal numarası, dB aralığı, A1…B3); çalıştırma anında
// Voicemeeter'ın türüne göre (kaç kanal, hangi çıkışlar) yeniden denetlenir. Tetikleme sadece bilgisayardan ya da şifreli bağlantıdan;
// kilitli cihaz sadece Mikser bölümüne kilitliyse (yonetici.js kilitDenetle "vmMikser"). Ayar dosyası: telefondan sadece kimlikle,
// sunucunun kendi listesinden (Belgeler\Voicemeeter'daki .xml dosyaları + bilgisayarda seçilenler). Dosya yolunu sadece bilgisayar
// ekler (ws.yerel); listeden çıkarmayı bilgisayar ya da Sahip cihaz yapar (tanimYazabilir). Telefona dosya yolu gitmez, sadece adı.
// Kalıcı veri: veri/voicemeeter.json (bilgisayarda seçilen ayar dosyaları). Yedeğe kendiliğinden girer (yedek-ortak.js).
// Program kapanırken Voicemeeter bağlantısı bırakılır (Logout).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder, yayinla, bagliVar } from "./yayin.js";
import { korumali } from "./parca.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { tanimYazabilir, kilitliRolMu } from "./roller.js";
import { vmBulOku, vmBaslatOku, vmBitirOku, vmTurOku, vmKirliOku, vmSayiOku, vmYaziOku, vmYazOku, vmKomutOku } from "./sistem.js";
import { VM_TURLER, vmYollari, vmKanalSayisi, vmIslemDogrula, vmSesSinirla, vmAyarYoluGecerli, vmBagla } from "./islemler.js";

import { dilHatasi } from "./dil.js";
const DOSYA = path.join(VERI, "voicemeeter.json");
const TIPLER = ["vmIste", "vmIslem", "vmAyarEkle", "vmAyarSil"];
const KIRLI_MS = 300, CALISMA_MS = 3000, ARAMA_MS = 60000, LISTE_MS = 30000;
const EN_COK_SANIYE = 40, EN_COK_SECILEN = 20, EN_COK_BELGE = 30, EN_COK_BOYUT = 4 * 1024 * 1024;

const kimlikYap = (on, yol) => on + crypto.createHash("sha1").update(yol.toLowerCase()).digest("hex").slice(0, 12);
const dosyaAdi = (yol) => path.basename(yol).replace(/\.xml$/i, "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 60) || "Ayar";

// Voicemeeter'ın kendi ayar klasörü (Belgeler\Voicemeeter; Belgeler OneDrive'a taşınmışsa orası da)
function belgeKlasorleri() {
  const l = [path.join(os.homedir(), "Documents", "Voicemeeter")];
  if (process.env.OneDrive) l.push(path.join(process.env.OneDrive, "Documents", "Voicemeeter"), path.join(process.env.OneDrive, "Belgeler", "Voicemeeter"));
  return [...new Set(l)];
}

export function voicemeeterKur({ P } = {}) {
  let dll = "", girdi = false, tur = 0, durum = { giris: [], cikis: [] };
  let sonArama = 0, sonCalisma = 0, sonListe = 0, gidenJson = "", hataYazildi = false;
  let belgeDosyalari = []; // [{ id, ad, yol }]
  let secilen = [];        // [{ id, ad, yol }] (veri/voicemeeter.json)

  // ---- Kalıcı: bilgisayarda seçilen ayar dosyaları ----
  // Okuma/yazma veri-dosyasi.js'te (bozuksa voicemeeter.bozuk.json kopyası + voicemeeter.eski.json yedeğinden okuma)
  const dosya = veriDosyasi({ dosya: DOSYA, eski: DOSYA.replace(/\.json$/, ".eski.json"), etiket: "voicemeeter",
    geriYazi: "Voicemeeter seçimleri yedekten geri yüklendi", bosYazi: "boş listeyle başlıyor",
    oku: (f) => { const d = JSON.parse(fs.readFileSync(f, "utf8")); if (!d || typeof d !== "object" || Array.isArray(d)) throw dilHatasi("sunucu.voicemeeter.dosyaninIciBeklenenBicimde"); return d; } });
  for (const x of (dosya.veri && Array.isArray(dosya.veri.secilen) ? dosya.veri.secilen : []).slice(0, EN_COK_SECILEN)) {
    if (x && vmAyarYoluGecerli(x.yol) && !secilen.some((y) => y.yol.toLowerCase() === x.yol.toLowerCase()))
      secilen.push({ id: kimlikYap("s", x.yol), ad: dosyaAdi(x.yol), yol: x.yol });
  }
  function yaz() { dosya.yaz({ bicim: 1, secilen: secilen.map((x) => ({ yol: x.yol })) }); }
  function belgeleriTara() {
    const l = [];
    for (const k of belgeKlasorleri()) {
      let adlar = [];
      try { adlar = fs.readdirSync(k); } catch { continue; }
      for (const a of adlar) {
        if (l.length >= EN_COK_BELGE) break;
        const yol = path.join(k, a);
        if (!vmAyarYoluGecerli(yol) || l.some((x) => x.yol.toLowerCase() === yol.toLowerCase())) continue;
        try { const s = fs.statSync(yol); if (!s.isFile() || s.size > EN_COK_BOYUT) continue; } catch { continue; }
        l.push({ id: kimlikYap("b", yol), ad: dosyaAdi(yol), yol });
      }
    }
    belgeDosyalari = l.sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  }
  function ayarlar() { return [...secilen, ...belgeDosyalari.filter((b) => !secilen.some((s) => s.yol.toLowerCase() === b.yol.toLowerCase()))]; }

  // ---- Bütün cihazlara giden durum (dosya yolu yok) ----
  function mesaj() {
    if (!dll) return { tip: "vm", kurulu: false };
    const t = VM_TURLER[tur];
    return { tip: "vm", kurulu: true, calisiyor: !!t, tur: t ? t.ad : "", yollar: vmYollari(tur), giris: t ? durum.giris : [], cikis: t ? durum.cikis : [],
      ayarlar: ayarlar().map((x) => ({ id: x.id, ad: x.ad, secilen: x.id.charAt(0) === "s" })) };
  }
  let sonAdlar = "";
  function yay(zorla) {
    const m = mesaj(), j = JSON.stringify(m);
    if (!zorla && j === gidenJson) return;
    gidenJson = j;
    yayinla(m);
    // Topuz kataloğu kanal adlarını taşır: tür ya da ad değişince tanımlar yeniden gider
    const adlar = JSON.stringify([tur, durum.giris.map((k) => k.ad), durum.cikis.map((k) => k.ad)]);
    if (adlar !== sonAdlar) { sonAdlar = adlar; if (P && P.topuz) P.topuz.tanimlariGonder(); }
  }

  // ---- Okuma ----
  function kanalOku(on, i, varsayilan, yollar) {
    const ses = vmSayiOku(on + "[" + i + "].Gain"), sessiz = vmSayiOku(on + "[" + i + "].Mute");
    const k = { no: i, ad: vmYaziOku(on + "[" + i + "].Label") || varsayilan, ses: vmSesSinirla(ses == null ? 0 : ses), sessiz: (sessiz || 0) >= 0.5 };
    if (yollar) { k.yon = {}; for (const y of yollar) k.yon[y] = (vmSayiOku(on + "[" + i + "]." + y) || 0) >= 0.5; }
    return k;
  }
  function hepsiniOku() {
    const t = VM_TURLER[tur];
    if (!t) { durum = { giris: [], cikis: [] }; return; }
    const yollar = vmYollari(tur), giris = [], cikis = [];
    for (let i = 0; i < t.giris[0] + t.giris[1]; i++) {
      const sanal = i >= t.giris[0];
      giris.push({ ...kanalOku("Strip", i, sanal ? "Sanal giriş " + (i - t.giris[0] + 1) : "Giriş " + (i + 1), yollar), sanal });
    }
    yollar.forEach((y, i) => cikis.push({ ...kanalOku("Bus", i, y), yol: y, sanal: y.charAt(0) === "B" }));
    durum = { giris, cikis };
  }

  // ---- Bulma, bağlanma, yoklama ----
  // Kütüphaneye bağlanma (Login). Olmazsa ARAMA_MS'de bir yeniden denenir; her sonuç kayda bir kez yazılır (sessiz kalmasın)
  let sonGirisYazi = "";
  function gir() {
    let yazi;
    try {
      const s = vmBaslatOku(dll);
      girdi = s >= 0;
      yazi = girdi ? (s === 1 ? "şu an kapalı; açılınca bağlanılacak" : "bağlandı") : "bağlanılamadı (kod " + s + ")"; // dil-tr
    } catch (h) { girdi = false; yazi = "kütüphane açılamadı: " + ((h && h.message) || h); } // dil-tr
    if (yazi === sonGirisYazi) return;
    sonGirisYazi = yazi;
    if (girdi) kayit.bilgi("Voicemeeter bulundu", yazi + " · " + dll);
    else kayit.uyari("[voicemeeter] Voicemeeter bulundu ama " + yazi, dll);
  }
  function bul() {
    sonArama = Date.now();
    const y = vmBulOku();
    if (!y) return;
    if (y === dll) { if (!girdi) { gir(); if (girdi) yay(false); } return; }
    dll = y;
    gir();
    belgeleriTara(); sonListe = Date.now();
    yay(true);
  }
  function yokla() {
    if (!bagliVar()) return;
    const simdi = Date.now();
    if (!dll || !girdi) { if (simdi - sonArama >= ARAMA_MS) bul(); return; }
    if (simdi - sonListe >= LISTE_MS) { sonListe = simdi; belgeleriTara(); yay(false); }
    if (!tur) {
      if (simdi - sonCalisma < CALISMA_MS) return;
      sonCalisma = simdi;
      tur = vmTurOku();
      if (!tur) return;
      kayit.bilgi("Voicemeeter açık", VM_TURLER[tur] ? VM_TURLER[tur].ad : String(tur));
      vmKirliOku(); // bağlanınca ilk soruş bayrağı sıfırlar (API kuralı)
      hepsiniOku();
      hataYazildi = false;
      return yay(false);
    }
    const k = vmKirliOku();
    if (k < 0) { tur = 0; durum = { giris: [], cikis: [] }; sonCalisma = simdi; kayit.bilgi("Voicemeeter kapandı"); return yay(false); }
    if (k === 1) {
      const yeniTur = vmTurOku();
      if (!yeniTur) { tur = 0; return yay(false); }
      tur = yeniTur;
      hepsiniOku();
      yay(false);
    }
  }

  // ---- Çalıştırma (mikser, makro adımı, tekerlek/topuz) ----
  function uygula(ham) {
    const a = vmIslemDogrula(ham);
    if (!dll) throw dilHatasi("sunucu.voicemeeter.voicemeeterBuBilgisayardaBulunamadi");
    if (!girdi || !tur) throw dilHatasi("sunucu.voicemeeter.voicemeeterAcikDegil");
    if (a.islem === "ayarYukle") {
      const x = ayarlar().find((y) => y.id === a.ayar);
      if (!x) throw dilHatasi("sunucu.voicemeeter.buVoicemeeterAyarDosyasi", { ayarAd: (a.ayarAd ? ": " + a.ayarAd : "") });
      if (!vmAyarYoluGecerli(x.yol) || !fs.existsSync(x.yol)) throw dilHatasi("sunucu.voicemeeter.ayarDosyasiBulunamadi", { ad: x.ad });
      vmKomutOku('Command.Load="' + x.yol + '";');
      kayit.bilgi("Voicemeeter ayarı yüklendi", x.ad);
      return { tamam: true };
    }
    if (a.no >= vmKanalSayisi(tur, a.kanal)) throw dilHatasi("sunucu.voicemeeter.buVoicemeeterDaBoyle");
    const k = durum[a.kanal][a.no];
    const on = (a.kanal === "giris" ? "Strip" : "Bus") + "[" + a.no + "].";
    const ac = (simdi, mod) => mod === "kapat" ? false : mod === "ac" ? true : !simdi;
    if (a.islem === "ses" || a.islem === "artir" || a.islem === "azalt") {
      const db = a.islem === "ses" ? a.deger : vmSesSinirla(k.ses + (a.islem === "artir" ? a.deger : -a.deger));
      vmYazOku(on + "Gain", db); k.ses = db;
    } else if (a.islem === "sessiz") {
      const s = a.mod === "kapat" ? true : a.mod === "ac" ? false : !k.sessiz; // "kapat": sesi kapat = sessize al (mikrofon gibi)
      vmYazOku(on + "Mute", s ? 1 : 0); k.sessiz = s;
    } else {
      if (!vmYollari(tur).includes(a.yol)) throw dilHatasi("sunucu.voicemeeter.buVoicemeeterDaCikisi", { yol: a.yol });
      const s = ac(!!(k.yon && k.yon[a.yol]), a.mod);
      vmYazOku(on + a.yol, s ? 1 : 0); if (k.yon) k.yon[a.yol] = s;
    }
    yay(false);
    return { tamam: true };
  }
  vmBagla({ calistir: uygula, durum: () => (dll && girdi && tur ? durum : null) });

  // ---- Topuz kataloğu: kanal başına bir "çevirince" ayarı (Genel profilin listesine eklenir) ----
  function topuzAyarlari() {
    if (!tur) return [];
    const l = [];
    for (const kanal of ["giris", "cikis"]) for (const k of durum[kanal]) {
      const h = { tur: "vmSes", kanal, no: k.no, ad: k.ad };
      l.push({ ad: "Voicemeeter: " + k.ad + (kanal === "cikis" ? " (" + k.yol + ")" : ""), arti: { ...h, islem: "artir", deger: 1 }, eksi: { ...h, islem: "azalt", deger: 1 }, hassasiyet: 20 });
    }
    return l;
  }

  // ---- Mesajlar ----
  const siklik = new WeakMap();
  function cokSik(ws) {
    const simdi = Date.now(), x = siklik.get(ws) || { t: simdi, n: 0 };
    if (simdi - x.t >= 1000) { x.t = simdi; x.n = 0; }
    x.n++; siklik.set(ws, x);
    return x.n > EN_COK_SANIYE;
  }
  function red(ws, neden, sebep) {
    kayit.uyari("[voicemeeter] İstek reddedildi: " + neden, ws.cihaz && ws.cihaz.ad);
    gonder(ws, { tip: "vmRed", sebep });
  }
  function mesajAl(ws, m) {
    try { mesajIsle(ws, m); }
    catch (h) { gonder(ws, { tip: "vmRed", sebep: (h && h.message) || "Voicemeeter bu işlemi yapamadı" }); }
  }
  function mesajIsle(ws, m) {
    switch (m.tip) {
      case "vmIste": return gonder(ws, mesaj());
      case "vmIslem": {
        // Tetikleme: bilgisayar ya da şifreli bağlantı; kilitli cihaz sadece Mikser bölümüne kilitliyse
        if (!(ws.yerel || ws.sifreli)) return red(ws, "şifresiz bağlantı", "Sesi değiştirmek için uygulamayı güvenli bağlantıyla aç (Rehber → Mikser).");
        const kilit = P && P.yonetici ? P.yonetici.kilitDenetle(ws, { tip: "komut", tur: "vmMikser", veri: {} }) : (kilitliRolMu(ws) ? "Bu cihaz kilitli" : null);
        if (kilit) return gonder(ws, { tip: "vmRed", sebep: kilit });
        if (cokSik(ws)) return;
        return uygula(m.islem && typeof m.islem === "object" ? m.islem : {});
      }
      case "vmAyarEkle": {
        // Dosya yolu sadece bilgisayardan (kullanıcının seçme penceresinde seçtiği dosya)
        if (!ws.yerel) return red(ws, "ayar dosyası ekleme bilgisayar dışından", "Ayar dosyası sadece bilgisayardan eklenir.");
        const yol = typeof m.yol === "string" ? m.yol.trim().replace(/^"(.*)"$/, "$1").trim() : "";
        if (!vmAyarYoluGecerli(yol)) throw dilHatasi("sunucu.voicemeeter.voicemeeterAyarDosyasiXml");
        let s; try { s = fs.statSync(yol); } catch { throw dilHatasi("sunucu.voicemeeter.dosyaBulunamadi"); }
        if (!s.isFile() || s.size > EN_COK_BOYUT) throw dilHatasi("sunucu.voicemeeter.buDosyaVoicemeeterAyar");
        if (secilen.some((x) => x.yol.toLowerCase() === yol.toLowerCase())) return;
        if (secilen.length >= EN_COK_SECILEN) throw dilHatasi("sunucu.voicemeeter.enFazlaAyarDosyasi", { EN_COK_SECILEN: EN_COK_SECILEN });
        secilen.push({ id: kimlikYap("s", yol), ad: dosyaAdi(yol), yol });
        try { yaz(); } catch (h) { secilen.pop(); throw dilHatasi("sunucu.kaydedilemedi", { hata: h }); }
        kayit.bilgi("Voicemeeter ayar dosyası eklendi", dosyaAdi(yol));
        return yay(false);
      }
      case "vmAyarSil": {
        if (!tanimYazabilir(ws)) return red(ws, "ayar dosyası çıkarma yetkisiz cihazdan", "Bu ayarı bilgisayar ya da Sahip cihaz değiştirir.");
        const i = secilen.findIndex((x) => x.id === m.id);
        if (i < 0) return;
        const [x] = secilen.splice(i, 1);
        try { yaz(); } catch (h) { secilen.splice(i, 0, x); throw dilHatasi("sunucu.kaydedilemedi", { hata: h }); }
        return yay(false);
      }
    }
  }
  function cihazGirdi(ws) {
    gonder(ws, mesaj());
    // İlk cihaz bağlanınca beklemeden bakılır (program açılışında kimse yokken arama yapılmaz)
    if (!dll && Date.now() - sonArama >= ARAMA_MS) setTimeout(korumali("voicemeeter", bul), 0);
  }

  setInterval(korumali("voicemeeter", () => {
    try { yokla(); }
    catch (h) { if (!hataYazildi) { hataYazildi = true; kayit.uyari("[voicemeeter] Voicemeeter okunamadı", h && h.message); } }
  }), KIRLI_MS);
  process.on("exit", () => vmBitirOku());
  bul();
  if (!dll) kayit.bilgi("Voicemeeter bulunamadı; Voicemeeter bölümü gizli", "kayıtta VB:Voicemeeter yok, Program Files altında VB/Voicemeeter kütüphanesi yok");
  return { TIPLER, mesaj: mesajAl, cihazGirdi, topuzAyarlari };
}
