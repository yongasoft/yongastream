// yongastream · sunucu/performans.js · Yayın performans özeti (HG 4. parça; iş kartı isler/HG-hata-gunlugu.md)
// Her yayın/kayıt bitince bu bilgisayarda kısa bir özet tutulur: süre, OBS'in kendi bildirdiği yük ve atlanan kareler, o sırada açık olan
// yongastream özellikleri, donanım özeti. Kullanıcı Ayarlar → Hata Ayıklama → "Yayın performansı"nda görür, isterse tek dosya olarak
// kaydedip KENDİSİ gönderir. Program bu özet için hiçbir yere bağlanmaz, hiçbir şey göndermez (ağ modülü kullanılmaz; guvenlik-denetim).
//
// İZİN LİSTESİ: özete sadece aşağıdaki ALANLAR'da adı olan alanlar girer; her alanın türü ve biçimi denetlenir (sayı, evet/hayır, sabit
// listeden seçim, sürüm kalıbı, donanım adı). Serbest metin olarak sadece işlemci ve ekran kartı adı vardır: harf/rakam/az sayıda işaret,
// en çok 80 harf ve suzgec.js'ten DEĞİŞMEDEN geçmeli (içinde bilgisayar adı, kullanıcı adı, IP, e-posta, yol varsa alan hiç yazılmaz).
// OBS'ten sadece sayılar ve sürüm numarası alınır; sahne/kaynak adı, dosya yolu, platform açıklaması, yayın bilgisi okunmaz.
// Girmeyenler: yayın başlığı, kanal adı, yayın anahtarı, sohbet, pencere başlıkları, IP/ağ adresi, kullanıcı adı, bilgisayar adı,
// kurulu program listesi, dosya yolları.
//
// OBS'e yazılmaz: sadece OKUMA listesindeki üç Get isteği (sürüm, görüntü ayarı, sayaçlar). Doğrulanan alanlar (obs-websocket 5):
//   GetStats: cpuUsage, memoryUsage, activeFps, averageFrameRenderTime, renderSkippedFrames/renderTotalFrames, outputSkippedFrames/outputTotalFrames
//   GetVideoSettings: baseWidth/baseHeight, outputWidth/outputHeight, fpsNumerator/fpsDenominator · GetVersion: obsVersion, obsWebSocketVersion
//   GetStreamStatus (obs.js "istatistik", 2 sn'de bir): outputSkippedFrames/outputTotalFrames, outputCongestion, outputReconnecting, bit hızı
//   OBS kodlama gecikmesini vermez; yerine kare çizim süresi ve kodlamada atlanan kare yazılır.
// Donanım: Node os (işlemci adı, çekirdek, bellek, Windows sürümü); ekran kartı Electron'un app.getGPUInfo("basic") (sadece programın
// penceresiyle açılışta; Electron'suz açılışta yazılmaz).
//
// YETKİ: okuma bilgisayar ve Sahip cihaz (tanimYazabilir; hata günlüğüyle aynı); Normal ve Kilitli okuyamaz.
// SAKLAMA: veri/performans.json, son 20 özet. Kullanıcı verisi değil: yedeğe girmez (yedek-ortak.js HARIC).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { kayit } from "./kayit.js";
import { VERI, KOK, PROGRAM_SURUM } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { tanimYazabilir } from "./roller.js";
import { suz } from "./suzgec.js";
import { windowsAdi } from "./sorun-bildir.js";
import { korumali } from "./parca.js";
import { T } from "./dil.js";

export const EN_COK = 20;
const DOSYA = path.join(VERI, "performans.json");
const OKUMA = ["GetVersion", "GetVideoSettings", "GetStats"]; // OBS'e giden tek istekler (sadece okuma)
const TURLER = ["yayin", "kayit", "ikisi"];
export const OZELLIKLER = ["cokluYayin", "anlikTekrar", "sanalKamera", "sesSeviyesi", "studyo"];

// ---------- İzin listesi ----------
const SURUM = /^\d{1,4}(\.\d{1,6}){0,3}(-[0-9A-Za-z.]{1,20})?$/;
const ADI = /^[\p{L}\p{N} ()@.,+\-/®™_]{1,80}$/u;
// Donanım adı: kalıba uymuyorsa ya da süzgeç bir şeyi değiştiriyorsa (bilgisayar/kullanıcı adı, IP, yol, e-posta) hiç yazılmaz
export function temizAd(s) {
  s = String(s ?? "").replace(/\s+/g, " ").trim();
  if (!s || !ADI.test(s) || suz(s) !== s) return "";
  return s;
}
const sayi = (x, en = 1e12) => (typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= en ? Math.round(x * 10) / 10 : undefined);
const tam = (x, en = 1e12) => (Number.isSafeInteger(x) && x >= 0 && x <= en ? x : undefined);
const surum = (x) => (typeof x === "string" && SURUM.test(x) ? x : undefined);
const ad = (x) => (typeof x === "string" ? temizAd(x) || undefined : undefined);
const cozunurluk = (x) => (typeof x === "string" && /^\d{1,5}x\d{1,5}$/.test(x) ? x : undefined);
const ortEn = (x) => (x && typeof x === "object" && sayi(x.ort) !== undefined && sayi(x.en) !== undefined ? { ort: sayi(x.ort), en: sayi(x.en) } : undefined);
const oran = (x) => (x && typeof x === "object" && tam(x.sayi) !== undefined && tam(x.toplam) !== undefined && x.sayi <= x.toplam ? { sayi: x.sayi, toplam: x.toplam } : undefined);
const ALANLAR = {
  id: (x) => (typeof x === "string" && /^p[0-9a-z]{1,16}$/.test(x) ? x : undefined),
  bas: (x) => tam(x, 9e15), sure: (x) => tam(x, 1e8), tur: (x) => (TURLER.includes(x) ? x : undefined),
  program: surum, obs: surum, obsWs: surum,
  tuval: cozunurluk, cikis: cozunurluk, kare: (x) => (sayi(x, 1000) !== undefined ? Math.round(x * 100) / 100 : undefined),
  windows: ad, islemci: ad, cekirdek: (x) => tam(x, 4096), bellekGb: (x) => tam(x, 1e5), ekranKarti: ad, surucu: surum,
  obsIslemci: ortEn, pcIslemci: ortEn, pcBellek: ortEn, obsBellek: ortEn, kareHizi: ortEn, cizimMs: ortEn,
  cizimAtlanan: oran, kodlamaAtlanan: oran,
  agDusen: (x) => sayi(x, 100), tikanma: (x) => sayi(x, 100), yenidenBaglanma: (x) => tam(x, 1e6), kbps: (x) => tam(x, 1e7),
  ozellikler: (x) => (Array.isArray(x) ? OZELLIKLER.filter((o) => x.includes(o)) : undefined),
  baglanti: (x) => tam(x, 100), cihaz: (x) => tam(x, 1000), ekran: (x) => tam(x, 1000), obsKoptu: (x) => (x === true ? true : undefined), olcum: (x) => tam(x, 1e7),
};
// Bir özeti izin listesinden yeniden kurar (yazmadan önce ve dosyadan okurken): listede olmayan alan, türü tutmayan değer düşer
export function ozetSuz(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const s = {};
  for (const [k, f] of Object.entries(ALANLAR)) { const v = f(o[k]); if (v !== undefined) s[k] = v; }
  return s.id && s.bas !== undefined && s.tur ? s : null;
}

// ---------- Donanım özeti (bir kez) ----------
const DONANIM = (() => {
  const c = (() => { try { return os.cpus(); } catch { return []; } })();
  return {
    windows: temizAd(windowsAdi()) || undefined,
    islemci: c.length ? temizAd(c[0].model) || undefined : undefined, cekirdek: c.length || undefined,
    bellekGb: Math.round(os.totalmem() / 1073741824) || undefined,
  };
})();
// Ekran kartı: Electron'un temel GPU bilgisi (Microsoft'un yazılım sürücüsü atlanır); Electron yoksa yazılmaz
if (process.versions.electron) {
  import("electron").then(({ app }) => app.whenReady().then(() => app.getGPUInfo("basic"))).then((g) => {
    const l = (g && Array.isArray(g.gpuDevice) ? g.gpuDevice : []).filter((d) => d && d.vendorId !== 0x1414);
    const d = l.find((x) => x.active) || l[0];
    if (!d) return;
    DONANIM.ekranKarti = temizAd(d.deviceString) || undefined;
    DONANIM.surucu = surum(d.driverVersion);
  }).catch((h) => kayit.uyari("[performans] Ekran kartı bilgisi okunamadı", h && h.message));
}


// Bilgisayarın toplam işlemci yükü: iki ölçüm arasındaki çekirdek zamanlarından
function islemciZamani() {
  let bos = 0, top = 0;
  try { for (const c of os.cpus()) { const t = c.times; bos += t.idle; top += t.user + t.nice + t.sys + t.idle + t.irq; } } catch { /* yok */ }
  return { bos, top };
}

function dosyaOku() {
  try {
    const v = JSON.parse(fs.readFileSync(DOSYA, "utf8"));
    return (Array.isArray(v && v.liste) ? v.liste : []).map(ozetSuz).filter(Boolean).slice(-EN_COK);
  } catch (h) {
    if (h.code !== "ENOENT") kayit.uyari("[performans] veri/performans.json okunamadı; boş başlanıyor", h.code || h.name);
    return [];
  }
}
function dosyaYaz(liste) {
  const gecici = DOSYA + ".tmp";
  fs.writeFileSync(gecici, JSON.stringify({ surum: 1, liste }));
  fs.renameSync(gecici, DOSYA);
}

// ---------- Yazı (dosya ve ekran ortak) ----------
const iki = (n) => String(n).padStart(2, "0");
function tarih(ms) { const d = new Date(ms); return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())} ${iki(d.getHours())}:${iki(d.getMinutes())}`; }
function dosyaAdi(ms) { const d = new Date(ms); return `yongastream-performans-${d.getFullYear()}${iki(d.getMonth() + 1)}${iki(d.getDate())}-${iki(d.getHours())}${iki(d.getMinutes())}${iki(d.getSeconds())}.txt`; }
// Özetin satırları: [etiket, değer]; sadece özette olan alanlar
export function satirlar(o, dil) {
  const t = (k, d) => T(dil, "sunucu.performans." + k, d);
  // Sayı ve yüzde seçili dilin biçiminde (Intl; yüzde işaretinin yeri ve boşluğu dilden: tr "%12,5", en "12.5%", de "12,5 %").
  // Dil kodu Intl'in tanımadığı bir şeyse Türkçe biçim.
  let yerel = "tr";
  try { if (typeof dil === "string" && dil) { new Intl.NumberFormat(dil); yerel = dil; } } catch { yerel = "tr"; }
  const nf = new Intl.NumberFormat(yerel, { maximumFractionDigits: 1 });
  const n = (x) => nf.format(x);
  const n2 = (x) => new Intl.NumberFormat(yerel, { maximumFractionDigits: 2 }).format(x);
  const yf = new Intl.NumberFormat(yerel, { style: "percent", maximumFractionDigits: 1 });
  const yz = (x) => yf.format(x / 100);
  const yuzde = (a, b) => (b > 0 ? n(Math.round((a / b) * 1000) / 10) : "0");
  const sure = (sn) => { const sa = Math.floor(sn / 3600), dk = Math.floor((sn % 3600) / 60); return sa ? t("saDk", { sa, dk }) : dk ? t("dkSn", { dk, sn: sn % 60 }) : t("sn", { sn }); };
  const l = [];
  const ekle = (k, v) => { if (v !== undefined && v !== "") l.push([t(k), v]); };
  ekle("tur", t("tur." + o.tur));
  ekle("baslangic", tarih(o.bas));
  ekle("sure", o.sure !== undefined ? sure(o.sure) : undefined);
  ekle("program", o.program ? "yongastream " + o.program : undefined);
  ekle("obs", o.obs ? o.obs + (o.obsWs ? ` (obs-websocket ${o.obsWs})` : "") : undefined);
  ekle("goruntu", o.tuval ? t("goruntuDeger", { tuval: o.tuval.replace("x", "×"), cikis: (o.cikis || o.tuval).replace("x", "×"), kare: o.kare !== undefined ? n2(o.kare) : "?" }) : undefined);
  ekle("windows", o.windows);
  ekle("islemci", o.islemci ? o.islemci + (o.cekirdek ? " · " + t("cekirdek", { sayi: o.cekirdek }) : "") : undefined);
  ekle("ekranKarti", o.ekranKarti ? o.ekranKarti + (o.surucu ? " · " + t("surucu", { surum: o.surucu }) : "") : undefined);
  ekle("bellek", o.bellekGb ? n(o.bellekGb) + " GB" : undefined);
  const oe = (x, birim = "") => (x ? t("ortEn", { ort: n(x.ort) + birim, en: n(x.en) + birim }) : undefined);
  const oy = (x) => (x ? t("ortEn", { ort: yz(x.ort), en: yz(x.en) }) : undefined);
  ekle("obsIslemci", oy(o.obsIslemci));
  ekle("pcIslemci", oy(o.pcIslemci));
  ekle("pcBellek", oy(o.pcBellek));
  ekle("obsBellek", oe(o.obsBellek, " MB"));
  ekle("kareHizi", o.kareHizi ? t("ortEnAz", { ort: n(o.kareHizi.ort), en: n(o.kareHizi.en) }) : undefined);
  ekle("cizimMs", oe(o.cizimMs, " ms"));
  const or = (x) => (x ? t("oran", { sayi: n(x.sayi), toplam: n(x.toplam), yuzde: yuzde(x.sayi, x.toplam) }) : undefined);
  ekle("cizimAtlanan", or(o.cizimAtlanan));
  ekle("kodlamaAtlanan", or(o.kodlamaAtlanan));
  ekle("agDusen", o.agDusen !== undefined ? yz(o.agDusen) : undefined);
  ekle("tikanma", o.tikanma !== undefined ? yz(o.tikanma) : undefined);
  ekle("yenidenBaglanma", o.yenidenBaglanma !== undefined ? t("kez", { sayi: o.yenidenBaglanma }) : undefined);
  ekle("bitHizi", o.kbps !== undefined ? n(o.kbps) + " kbps" : undefined);
  const oz = (o.ozellikler || []).map((k) => t("oz." + k)).concat(o.baglanti ? [t("oz.baglanti", { sayi: o.baglanti })] : []);
  ekle("ozellikler", oz.length ? oz.join(", ") : t("hicbiri"));
  ekle("cihaz", o.cihaz !== undefined ? String(o.cihaz) : undefined);
  ekle("ekran", o.ekran !== undefined ? String(o.ekran) : undefined);
  ekle("obsBaglanti", o.obsKoptu ? t("koptu") : undefined);
  ekle("olcum", o.olcum !== undefined ? t("olcumDeger", { sayi: o.olcum }) : undefined);
  return l;
}
export function metin(o, dil) {
  const l = satirlar(o, dil), en = Math.max(...l.map((x) => x[0].length));
  const bas = T(dil, "sunucu.performans.baslik");
  return [bas, "=".repeat(bas.length), ...l.map(([a, v]) => a.padEnd(en) + " : " + v), "", T(dil, "sunucu.performans.dipnot"), ""].join("\r\n");
}

// ---------- Parça ----------
export function performansKur({ obs }) {
  const TIPLER = ["performansIste", "performansDosya"];
  let liste = dosyaOku();
  let oturum = null;

  // OBS'e giden tek yol: OKUMA listesinde olmayan istek hiç gönderilmez
  function oku(tur) {
    if (!OKUMA.includes(tur) || !obs || !obs.bagli || !obs.obs) return Promise.resolve(null);
    return obs.obs.call(tur).catch(() => null);
  }
  const birlestir = (a, v) => { if (typeof v !== "number" || !Number.isFinite(v)) return a; a = a || { top: 0, n: 0, en: v, az: v }; a.top += v; a.n++; a.en = Math.max(a.en, v); a.az = Math.min(a.az, v); return a; };
  const ortEnYap = (a, azMi) => (a && a.n ? { ort: Math.round((a.top / a.n) * 10) / 10, en: Math.round((azMi ? a.az : a.en) * 10) / 10 } : undefined);

  function ozellikleriTopla(o) {
    const d = obs.durum || {};
    if (d.replay) o.ozellikler.add("anlikTekrar");
    if (d.sanalKamera) o.ozellikler.add("sanalKamera");
    if (d.studyo) o.ozellikler.add("studyo");
    if (obs.seviyeIstek) o.ozellikler.add("sesSeviyesi");
    try { if (JSON.parse(fs.readFileSync(path.join(VERI, "coklu-yayin.json"), "utf8")).acik === true) o.ozellikler.add("cokluYayin"); } catch { /* kapalı */ }
    try { const a = JSON.parse(fs.readFileSync(path.join(VERI, "baglantilar.json"), "utf8")).acik; if (Array.isArray(a)) o.baglanti = Math.max(o.baglanti || 0, a.length); } catch { /* yok */ }
    let cihaz = 0, ekran = 0;
    for (const w of wss.clients) { if (!w.yetkili || w.deneme) continue; if (w.rol === "ekran") ekran++; else if (!w.yerel) cihaz++; }
    o.cihaz = Math.max(o.cihaz || 0, cihaz); o.ekran = Math.max(o.ekran || 0, ekran);
  }

  function baslat(d) {
    const o = oturum = { bas: Date.now(), yayin: !!d.yayin, kayit: !!d.kayit, ozellikler: new Set(), olcum: 0, yb: 0, sonYb: false, cpu: islemciZamani() };
    ozellikleriTopla(o);
    o.hazir = Promise.all(OKUMA.map(oku)).then(([v, g, s]) => {
      o.surum = v; o.goruntu = g; o.ilkSayac = s;
    });
  }
  function olcum(s) {
    const o = oturum; if (!o || !s) return;
    o.olcum++;
    o.obsIslemci = birlestir(o.obsIslemci, s.cpu); o.obsBellek = birlestir(o.obsBellek, s.ramMb);
    o.kareHizi = birlestir(o.kareHizi, s.fps); o.cizimMs = birlestir(o.cizimMs, s.cizimMs);
    if (s.yayin) {
      if (typeof s.agDusen === "number") o.agDusen = s.agDusen;
      if (typeof s.tikanma === "number") o.tikanma = Math.max(o.tikanma || 0, s.tikanma);
      if (typeof s.kbps === "number") o.kbps = birlestir(o.kbps, s.kbps);
      if (s.yenidenBaglaniyor && !o.sonYb) o.yb++;
      o.sonYb = !!s.yenidenBaglaniyor;
    }
    const c = islemciZamani(), dt = c.top - o.cpu.top;
    if (dt > 0) o.pcIslemci = birlestir(o.pcIslemci, Math.max(0, Math.min(100, 100 * (1 - (c.bos - o.cpu.bos) / dt))));
    o.cpu = c;
    const top = os.totalmem(); if (top > 0) o.pcBellek = birlestir(o.pcBellek, 100 * (1 - os.freemem() / top));
    ozellikleriTopla(o);
  }
  async function bitir(koptu) {
    const o = oturum; if (!o) return; oturum = null;
    await o.hazir;
    const son = koptu ? null : await oku("GetStats");
    const ilk = o.ilkSayac, v = o.surum || {}, g = o.goruntu || {};
    const fark = (a, b) => (ilk && son && Number.isSafeInteger(son[a]) && Number.isSafeInteger(ilk[a]) && son[b] - ilk[b] >= son[a] - ilk[a] && son[a] >= ilk[a]
      ? { sayi: son[a] - ilk[a], toplam: son[b] - ilk[b] } : undefined);
    const ham = {
      id: "p" + o.bas.toString(36), bas: o.bas, sure: Math.round((Date.now() - o.bas) / 1000), tur: o.yayin && o.kayit ? "ikisi" : o.yayin ? "yayin" : "kayit",
      program: PROGRAM_SURUM, obs: v.obsVersion, obsWs: v.obsWebSocketVersion,
      tuval: g.baseWidth ? `${g.baseWidth}x${g.baseHeight}` : undefined, cikis: g.outputWidth ? `${g.outputWidth}x${g.outputHeight}` : undefined,
      kare: g.fpsDenominator > 0 ? g.fpsNumerator / g.fpsDenominator : undefined,
      ...DONANIM,
      obsIslemci: ortEnYap(o.obsIslemci), pcIslemci: ortEnYap(o.pcIslemci), pcBellek: ortEnYap(o.pcBellek), obsBellek: ortEnYap(o.obsBellek),
      kareHizi: ortEnYap(o.kareHizi, true), cizimMs: ortEnYap(o.cizimMs),
      cizimAtlanan: fark("renderSkippedFrames", "renderTotalFrames"), kodlamaAtlanan: fark("outputSkippedFrames", "outputTotalFrames"),
      agDusen: o.yayin ? o.agDusen : undefined, tikanma: o.yayin ? o.tikanma : undefined, yenidenBaglanma: o.yayin ? o.yb : undefined,
      kbps: o.kbps && o.kbps.n ? Math.round(o.kbps.top / o.kbps.n) : undefined,
      ozellikler: [...o.ozellikler], baglanti: o.baglanti || undefined, cihaz: o.cihaz, ekran: o.ekran, obsKoptu: !!koptu, olcum: o.olcum,
    };
    const ozet = ozetSuz(ham);
    if (!ozet) return;
    liste = liste.filter((x) => x.id !== ozet.id).concat(ozet).slice(-EN_COK);
    try { dosyaYaz(liste); } catch (h) { kayit.uyari("[performans] Özet yazılamadı", h && (h.code || h.name)); }
    kayit.bilgi("[performans] Yayın özeti kaydedildi", `${ozet.tur}, ${ozet.sure} sn`);
    for (const w of wss.clients) if (w.yetkili && !w.deneme && w.rol !== "ekran" && tanimYazabilir(w)) gonder(w, listeMesaji());
  }

  const durumBak = korumali("performans", (d) => {
    if (!d) return;
    const aktif = !!(d.yayin || d.kayit);
    if (aktif && !oturum) baslat(d);
    else if (oturum) {
      if (d.yayin) oturum.yayin = true;
      if (d.kayit) oturum.kayit = true;
      if (!aktif) bitir(false);
    }
  });
  obs.on("durum", durumBak);
  obs.on("baglanti", korumali("performans", (b) => {
    if (b === "kopuk" && oturum) return bitir(true);
    if (b === "bagli") durumBak(obs.durum); // program yayın sürerken açıldıysa
  }));
  obs.on("istatistik", korumali("performans", olcum));

  const listeMesaji = (istek) => ({ tip: "performans", istek, ok: true, enCok: EN_COK, liste: liste.map((x) => ({ id: x.id, bas: x.bas, sure: x.sure, tur: x.tur })).reverse() });
  function mesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    const cevapTip = m.tip === "performansDosya" ? "performansDosya" : "performans";
    if (!tanimYazabilir(ws)) {
      if (!ws.performansRed) { ws.performansRed = true; kayit.uyari("[performans] Okuma yetkisi olmayan cihazın isteği reddedildi"); }
      return gonder(ws, { tip: cevapTip, istek, ok: false, hata: T(ws, "sunucu.performans.c.okumaYetki") });
    }
    if (m.tip === "performansIste") return gonder(ws, listeMesaji(istek));
    const o = typeof m.id === "string" ? liste.find((x) => x.id === m.id) : null;
    if (!o) return gonder(ws, { tip: cevapTip, istek, ok: false, hata: T(ws, "sunucu.performans.c.bulunamadi") });
    const dil = ws.dil || "tr";
    gonder(ws, { tip: cevapTip, istek, ok: true, id: o.id, ad: dosyaAdi(o.bas), satirlar: satirlar(o, dil), metin: metin(o, dil) });
  }
  return { TIPLER, mesaj };
}
