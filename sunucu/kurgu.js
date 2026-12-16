// Kurgu işaretleri (O9): kayıt ya da yayın sürerken telefondan konan "burada şunu yap" işaretleri.
// Her işaret o anın süresiyle (dk:sn; OBS'in kendi sayacı, duraklatma dahil) okunur düz yazı dosyasına bir satır olarak yazılır.
// Dosya OBS'in kayıt klasöründe durur; kayıt bitince OBS'in verdiği kayıt dosyası adıyla yeniden adlandırılır
// ("<kayıt adı> - işaretler.txt"; adlar programın dilinde, dil dosyasından), böylece kurgu programında videonun hemen yanında bulunur.
// Kayıt yoksa ama yayın varsa işaretler yayının süresiyle "yongastream yayın işaretleri <tarih>.txt" dosyasına yazılır.
// Kurgu programı (iş kartı J): kayıt bitince Ayarlar'da seçilen programın açabileceği işaret dosyası da videonun yanına yazılır
// (kurgu-bicimler.js: Premiere için xmeml "<kayıt adı> - işaretler.xml", Final Cut için "… .fcpxml"). Seçim ortak ayarda
// (V.kurguProgrami); seçilmemişse kurulu program kendiliğinden bulunur (kurulu programlar kaydı), bulunamazsa sadece düz yazı.
// Ortak taban: kayıtta her işaret OBS'e bölüm işareti olarak da gider (CreateRecordChapter; kayıt biçimi Hybrid MP4/MOV değilse
// ya da OBS eskiyse OBS reddeder, sessizce atlanır). Kullanıcının OBS ayarı değiştirilmez.
// obs*.js değişmedi: OBS'e okuma istekleri (GetRecordDirectory, GetRecordStatus, GetStreamStatus, GetVideoSettings) ve bölüm
// işareti isteği obs.obs üstünden gider; kayıt dosyasının adı "RecordStateChanged" olayından okunur. Dosya yolları telefona ve kayda gitmez.
import fs from "node:fs";
import path from "node:path";
import { kayit } from "./kayit.js";
import { kurguIsaretDogrula } from "./islemler.js";
import { ortakAl } from "./ayarlar.js";
import { kuruluProgramlariOku } from "./sistem.js";
import { KURGU_PROGRAMLARI, kurguProgrami, kuruluKurguProgrami, kareHizi, isaretDosyasiUret } from "./kurgu-bicimler.js";

import { T, dilHatasi, diller } from "./dil.js";
import { programDili as dosyaDili } from "./program-dili.js";
const AD = { kes: "KES", kesSonu: "KES SONU", ses: "SESİ DÜZELT", goruntu: "GÖRÜNTÜ EKLE", gecis: "GEÇİŞ EKLE", dikey: "DİKEY", not: "NOT" }; // dil-tr
// Kurgu programı dosyasındaki ve OBS bölüm işaretindeki ad (programın dilinde; anahtarlar dil-denetim için açık yazılı)
const DOSYA_AD = { kes: "sunucu.kurgu.adKes", kesSonu: "sunucu.kurgu.adKesSonu", ses: "sunucu.kurgu.adSes", goruntu: "sunucu.kurgu.adGoruntu",
  gecis: "sunucu.kurgu.adGecis", dikey: "sunucu.kurgu.adDikey", not: "sunucu.kurgu.adNot" };
// İşaretin dosyada ve ekranda görünen adı (kayıt günlüğünde AD, Türkçe)
const dosyadakiAd = (isaret) => T(dosyaDili(), DOSYA_AD[isaret]).toLocaleUpperCase(dosyaDili());
// Dikey işaretinin hazır notu (dil motorundan); kullanıcı ayrıca not yazdıysa ardına eklenir
function isaretNotu(isaret, not, dil) {
  return isaret === "dikey" ? [T(dil, "sunucu.kurgu.dikeyNot"), not].filter(Boolean).join(" · ") : not || "";
}
// OBS'in "01:02:03.456" süresi → milisaniye (outputDuration gelmezse)
function tcMs(tc) {
  const m = /^(\d+):(\d{2}):(\d{2})(?:\.(\d{1,3}))?/.exec(String(tc || ""));
  return m ? ((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] || "0").padEnd(3, "0")) : 0;
}
// Dosya adları programın dilinde (dil dosyası sunucu.kurgu.dosya*). Klasör taraması bütün dillerdeki adları tanır (dil sonradan değişmiş olabilir).
const EK = () => T(dosyaDili(), "sunucu.kurgu.dosyaEki");
const kac = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function iki(n) { return String(n).padStart(2, "0"); }
function tarihAdi(ms) { const t = new Date(ms); return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())} ${iki(t.getHours())}-${iki(t.getMinutes())}-${iki(t.getSeconds())}`; }
function tarihYazi(ms) { const t = new Date(ms); return `${iki(t.getDate())}.${iki(t.getMonth() + 1)}.${t.getFullYear()} ${iki(t.getHours())}:${iki(t.getMinutes())}:${iki(t.getSeconds())}`; }
// Aynı adda dosya varsa " (2)", " (3)"… eklenir; var olan hiçbir dosyanın üstüne yazılmaz
function bosAd(yol) {
  if (!fs.existsSync(yol)) return yol;
  const u = path.extname(yol), k = yol.slice(0, -u.length);
  for (let i = 2; i < 100; i++) { const y = `${k} (${i})${u}`; if (!fs.existsSync(y)) return y; }
  throw dilHatasi("sunucu.kurgu.isaretDosyasiIcinBos");
}
// OBS'in "01:02:03.456" biçimindeki süresi → "1:02:03" ya da (bir saatten kısaysa) "02:03". Basış anına göre (I7): not kutusu
// açıkken geçen süre (gecikmeMs) o anki süreden düşülür
function sureGeri(tc, gecikmeMs) {
  const m = /^(\d+):(\d{2}):(\d{2})/.exec(String(tc || ""));
  if (!m) return null;
  const t = Math.max(0, Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) - Math.round((gecikmeMs || 0) / 1000));
  const s = Math.floor(t / 3600), d = Math.floor((t % 3600) / 60), n = t % 60;
  return s ? `${s}:${iki(d)}:${iki(n)}` : `${iki(d)}:${iki(n)}`;
}
// Son kurgu işaretleri dosyası (I6): tam yolu sadece bilgisayarda kalır; cihazlara yalnız dosya adı ve işaret sayısı gider.
// "Klasörde göster" bilgisayar penceresinden (masaustu/ana.mjs) sonKurguDosyasi() ile açılır; yol hiçbir yerden gelmez.
let dosyaKalibi = null;
function dosyaKalibiAl() {
  if (dosyaKalibi) return dosyaKalibi;
  const ekler = new Set(), adlar = new Set();
  for (const { kod } of diller()) {
    ekler.add(kac(T(kod, "sunucu.kurgu.dosyaEki")));
    adlar.add(kac(T(kod, "sunucu.kurgu.dosyaKayit"))).add(kac(T(kod, "sunucu.kurgu.dosyaYayin")));
  }
  return (dosyaKalibi = new RegExp(`^(?:.*(?:${[...ekler].join("|")})(?: \\(\\d+\\))?|(?:${[...adlar].join("|")}) .*)\\.txt$`));
}
const SATIR_KALIBI = /^\d+:\d{2}(?::\d{2})?\s/;
let sonDosya = "", sonSayi = 0;
function isaretSay(dosya) {
  try { return fs.readFileSync(dosya, "utf8").split(/\r?\n/).filter((l) => SATIR_KALIBI.test(l)).length; } catch { return 0; }
}
export function sonKurguDosyasi() { return sonDosya && fs.existsSync(sonDosya) ? sonDosya : ""; }
function tasi(eski, yeni) {
  try { fs.renameSync(eski, yeni); }
  catch { fs.copyFileSync(eski, yeni, fs.constants.COPYFILE_EXCL); fs.unlinkSync(eski); } // başka sürücüye taşıma
}

// bildir(durum): bütün cihazlara işaret sayısı ve son işaret (eşzamanlılık); dosya yolu içermez
export function kurguKur({ obs, bildir }) {
  let oturum = null;   // { dosya, kaynak: "kayit" | "yayin", anahtar, sayi, son }
  let kayitYolu = "";  // OBS kaydın dosya adını başlarken verdiyse (yeni sürümler)
  let sira = Promise.resolve(); // yazmalar sırayla (aynı anda iki basış dosyayı karıştırmasın)
  // Kaydın süresi (kurgu programı dosyası için): son okunan OBS süresi (ms) + okunduğu an; duraklatmalar düşülür
  let capa = null, duraklamaBas = 0, duraklamaToplam = 0, durmaAn = 0;
  // Kurulu kurgu programı: açılıştan biraz sonra bir kez taranır (sadece okuma); bulunamazsa "duz"
  let bulunan = "duz";
  setTimeout(() => {
    try { bulunan = kuruluKurguProgrami(kuruluProgramlariOku(false)); } catch { bulunan = "duz"; }
    if (bulunan !== "duz") kayit.bilgi("Kurgu programı bulundu", bulunan);
    yay();
  }, 4000).unref();
  // Seçilen program: ortak ayar V.kurguProgrami (tablodaki bir kimlik), yoksa kurulu bulunan
  function etkinProgram() {
    const V = ortakAl().V, sec = V && typeof V.kurguProgrami === "string" ? kurguProgrami(V.kurguProgrami) : null;
    return sec ? sec.id : bulunan;
  }

  function durum() {
    const d = sonKurguDosyasi();
    return { tip: "kurgu", acik: !!oturum, sayi: oturum ? oturum.sayi : 0, son: oturum ? oturum.son : "", sonAd: d ? path.basename(d) : "", sonSayi: d ? sonSayi : 0,
      programlar: KURGU_PROGRAMLARI.map((p) => p.id), bulunan };
  }
  const yay = () => { try { bildir(durum()); } catch { /* bildirim yapılamadıysa işaret yine yazılmıştır */ } };

  // Kayıt bitince dosya, kayıt dosyasının adını alır (kaydın klasörüne taşınır)
  function kayitBitti(cikis) {
    if (!oturum || oturum.kaynak !== "kayit") { kayitYolu = ""; return; }
    const o = oturum; oturum = null; kayitYolu = "";
    if (cikis && path.isAbsolute(cikis)) {
      try {
        const hedef = path.join(path.dirname(cikis), path.basename(cikis, path.extname(cikis)) + EK() + ".txt");
        if (path.resolve(hedef) !== path.resolve(o.dosya)) {
          fs.appendFileSync(o.dosya, `\r\n${T(dosyaDili(), "sunucu.kurgu.kayitDosyasi", { ad: path.basename(cikis) })}\r\n`);
          const yeni = bosAd(hedef);
          tasi(o.dosya, yeni);
          o.dosya = yeni; sonDosya = yeni;
        }
      } catch (h) { kayit.uyari("Kurgu işaretleri dosyası kaydın adıyla adlandırılamadı", h.message); }
    }
    kayit.bilgi("Kurgu işaretleri kaydedildi", `${o.sayi} işaret · ${path.basename(o.dosya)}`);
    if (cikis && path.isAbsolute(cikis)) programDosyasiYaz(o, cikis);
    capa = null;
    yay();
  }
  // Seçilen kurgu programının dosyası videonun yanına (yeni ad; var olan dosyanın üstüne yazılmaz). Kayda sadece dosya adı.
  function programDosyasiYaz(o, cikis) {
    const p = kurguProgrami(etkinProgram());
    if (!p || !p.bicim || !o.isaretler || !o.isaretler.length) return;
    try {
      const an = durmaAn || Date.now();
      let sureMs = 0;
      if (capa) {
        const duraklama = duraklamaToplam - capa.duraklama + (duraklamaBas ? an - Math.max(duraklamaBas, capa.an) : 0);
        sureMs = capa.ms + Math.max(0, an - capa.an - Math.max(0, duraklama));
      }
      const icerik = isaretDosyasiUret(p.bicim, { videoYolu: cikis, sureMs, hiz: o.hiz, genislik: o.genislik, yukseklik: o.yukseklik, isaretler: o.isaretler });
      const yeni = bosAd(path.join(path.dirname(cikis), path.basename(cikis, path.extname(cikis)) + EK() + p.uzanti));
      fs.writeFileSync(yeni, icerik, { flag: "wx" });
      kayit.bilgi("Kurgu programı işaret dosyası yazıldı", `${o.isaretler.length} işaret · ${path.basename(yeni)} · ${o.hizKaynak}`);
    } catch (h) { kayit.uyari("Kurgu programı işaret dosyası yazılamadı", h.message); }
  }
  obs.obs.on("RecordStateChanged", (e) => {
    if (e.outputActive && e.outputPath) kayitYolu = String(e.outputPath);
    const st = e.outputState;
    if (st === "OBS_WEBSOCKET_OUTPUT_STARTED") { capa = null; duraklamaBas = 0; duraklamaToplam = 0; durmaAn = 0; }
    if (st === "OBS_WEBSOCKET_OUTPUT_PAUSED") duraklamaBas = Date.now();
    if (st === "OBS_WEBSOCKET_OUTPUT_RESUMED" && duraklamaBas) { duraklamaToplam += Date.now() - duraklamaBas; duraklamaBas = 0; }
    // Dururken kaydın son süresi bir kez daha okunur (dosya bu süreyle kapanır)
    if (st === "OBS_WEBSOCKET_OUTPUT_STOPPING") {
      durmaAn = Date.now();
      if (oturum && oturum.kaynak === "kayit") obs.obs.call("GetRecordStatus").then((r) => capaKoy(r), () => {});
    }
    if (st === "OBS_WEBSOCKET_OUTPUT_STOPPED") { kayitBitti(String(e.outputPath || "")); durmaAn = 0; duraklamaBas = 0; duraklamaToplam = 0; }
  });
  function capaKoy(r) {
    const ms = r && typeof r.outputDuration === "number" ? r.outputDuration : tcMs(r && r.outputTimecode);
    if (ms > 0 && (!capa || ms >= capa.ms)) capa = { ms, an: Date.now(), duraklama: duraklamaToplam };
    return ms;
  }
  // Yayın bittiyse yayın oturumu kapanır; OBS koptuysa açık oturum da kapanır (dosya olduğu yerde kalır)
  obs.on("durum", (d) => {
    if (oturum && oturum.kaynak === "yayin" && !d.yayin) { oturum = null; yay(); }
  });
  obs.on("baglanti", (b) => {
    if (b !== "bagli" && oturum) { oturum = null; kayitYolu = ""; yay(); }
    if (b === "bagli" && !sonKurguDosyasi()) sonDosyaTara().catch(() => {});
  });
  // Program yeniden açıldıysa son dosya bellekte yok: OBS'in kayıt klasöründeki en yeni işaret dosyası bulunur (sadece okuma)
  async function sonDosyaTara() {
    const { recordDirectory } = await obs.obs.call("GetRecordDirectory");
    const klasor = String(recordDirectory || "");
    if (!klasor || !path.isAbsolute(klasor) || !fs.existsSync(klasor)) return;
    let en = null;
    for (const ad of fs.readdirSync(klasor)) {
      if (!dosyaKalibiAl().test(ad)) continue;
      try { const t = fs.statSync(path.join(klasor, ad)).mtimeMs; if (!en || t > en.t) en = { ad, t }; } catch { /* okunamayan dosya atlanır */ }
    }
    if (en && !sonKurguDosyasi()) { sonDosya = path.join(klasor, en.ad); sonSayi = isaretSay(sonDosya); yay(); }
  }

  // O anki kaynak (kayıt öncelikli) ve süresi
  async function simdi(gecikmeMs) {
    if (!obs.bagli) throw dilHatasi("sunucu.kurgu.obsBagliDegilIsaret");
    const d = obs.durum;
    if (d.kayit) {
      const r = await obs.obs.call("GetRecordStatus");
      const ms = capaKoy(r);
      return { kaynak: "kayit", anahtar: d.kayitBaslangic, sure: sureGeri(r.outputTimecode, gecikmeMs) || "00:00", ms: Math.max(0, ms - (gecikmeMs || 0)) };
    }
    if (d.yayin) {
      const r = await obs.obs.call("GetStreamStatus");
      return { kaynak: "yayin", anahtar: d.yayinBaslangic, sure: sureGeri(r.outputTimecode, gecikmeMs) || "00:00" };
    }
    throw dilHatasi("sunucu.kurgu.kayitYaDaYayin");
  }

  async function oturumAc(s) {
    if (oturum && oturum.kaynak === s.kaynak && oturum.anahtar === s.anahtar && fs.existsSync(oturum.dosya)) return oturum;
    const { recordDirectory } = await obs.obs.call("GetRecordDirectory");
    let klasor = String(recordDirectory || "");
    let dosya;
    if (s.kaynak === "kayit" && kayitYolu && path.isAbsolute(kayitYolu)) {
      klasor = path.dirname(kayitYolu);
      dosya = path.join(klasor, path.basename(kayitYolu, path.extname(kayitYolu)) + EK() + ".txt");
    }
    if (!klasor || !path.isAbsolute(klasor) || !fs.existsSync(klasor)) throw dilHatasi("sunucu.kurgu.obsInKayitKlasoru");
    const bas = s.anahtar || Date.now();
    dosya = bosAd(dosya || path.join(klasor, `${T(dosyaDili(), s.kaynak === "kayit" ? "sunucu.kurgu.dosyaKayit" : "sunucu.kurgu.dosyaYayin")} ${tarihAdi(bas)}.txt`));
    // Başta BOM: Windows'taki eski programlar da Türkçe harfleri doğru göstersin
    fs.writeFileSync(dosya, `﻿${T(dosyaDili(), "sunucu.kurgu.baslik")}\r\n${T(dosyaDili(), s.kaynak === "kayit" ? "sunucu.kurgu.kayitBasladi" : "sunucu.kurgu.yayinBasladi", { zaman: tarihYazi(bas) })}\r\n${T(dosyaDili(), "sunucu.kurgu.sutunSure")}  ${T(dosyaDili(), "sunucu.kurgu.sutunIsaret")}\r\n\r\n`, { flag: "wx" });
    oturum = { dosya, kaynak: s.kaynak, anahtar: s.anahtar, sayi: 0, son: "", isaretler: [], hiz: kareHizi(30, 1), hizKaynak: "30 kare (OBS'ten okunamadı)", genislik: 0, yukseklik: 0 }; // dil-tr
    // Kurgu programı dosyası için kare hızı ve boyut OBS'in görüntü ayarından (kayıt bu hızla alınır)
    if (s.kaynak === "kayit") {
      try {
        const v = await obs.obs.call("GetVideoSettings");
        if (v && v.fpsNumerator > 0) { oturum.hiz = kareHizi(v.fpsNumerator, v.fpsDenominator); oturum.hizKaynak = `${oturum.hiz.pay}/${oturum.hiz.payda} kare (OBS)`; } // dil-tr
        oturum.genislik = Number(v && v.outputWidth) || 0; oturum.yukseklik = Number(v && v.outputHeight) || 0;
      } catch { /* 30 kare, 1920×1080 varsayılır */ }
    }
    sonDosya = dosya; sonSayi = 0;
    kayit.bilgi("Kurgu işaretleri dosyası açıldı", path.basename(dosya));
    return oturum;
  }

  // isaret: KURGU_ISARETLERI'nden biri ya da "kesSonu" (basılı tutulan "Burayı kes" bırakılınca). Döner: { sure, ad }
  // gecikmeMs: basıştan bu yana geçen süre (not kutusu açıkken), 0–10 dk; süre basış anına göre yazılır
  function yaz(isaret, not, cihazAd, gecikmeMs) {
    const is = sira.then(async () => {
      const g = isaret === "kesSonu" ? { isaret, not: "" } : kurguIsaretDogrula(isaret, not);
      const g2 = Number(gecikmeMs);
      const s = await simdi(Number.isFinite(g2) ? Math.min(600000, Math.max(0, g2)) : 0);
      const o = await oturumAc(s);
      const satir = `${s.sure.padEnd(12)}  ${dosyadakiAd(g.isaret)}${g.not ? "  " + g.not : ""}`;
      fs.appendFileSync(o.dosya, satir + "\r\n");
      o.sayi++; o.son = `${s.sure} · ${dosyadakiAd(g.isaret)}`; sonSayi = isaretSay(o.dosya);
      if (o.kaynak === "kayit") kurguProgramiIsareti(o, g, s.ms);
      kayit.bilgi("Kurgu işareti", `${AD[g.isaret]} ${s.sure} · ${cihazAd}`);
      yay();
      return { sure: s.sure, ad: dosyadakiAd(g.isaret) };
    });
    sira = is.catch(() => {});
    return is;
  }

  // Kayıtta: işaret kurgu programı dosyası için saklanır ("kesSonu" son açık "kes"in bitişi olur) ve OBS'e bölüm işareti gider.
  // Bölüm işaretini OBS sadece Hybrid MP4/MOV kayıtta kabul eder; reddederse sessizce atlanır (kayda oturumda bir kez bilgi).
  function kurguProgramiIsareti(o, g, ms) {
    const dil = dosyaDili(), ad = T(dil, DOSYA_AD[g.isaret]), not = isaretNotu(g.isaret, g.not, dil);
    if (g.isaret === "kesSonu") {
      const kes = [...o.isaretler].reverse().find((i) => i.isaret === "kes" && i.bitisMs == null);
      if (kes && ms > kes.ms) kes.bitisMs = ms; else o.isaretler.push({ isaret: g.isaret, ms, ad, not });
    } else if (o.isaretler.length < 5000) o.isaretler.push({ isaret: g.isaret, ms, ad, not });
    obs.obs.call("CreateRecordChapter", { chapterName: (not ? `${ad} · ${not}` : ad).slice(0, 200) }).catch(() => {
      if (!o.bolumAtlandi) { o.bolumAtlandi = true; kayit.bilgi("OBS bölüm işareti bırakılmadı (kayıt biçimi Hybrid MP4/MOV değil ya da OBS eski); diğer dosyalar yazılıyor"); }
    });
  }

  return { yaz, durum, AD };
}
