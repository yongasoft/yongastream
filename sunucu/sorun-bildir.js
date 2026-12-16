// yongastream · sunucu/sorun-bildir.js · "Sorun bildir" raporu (8b; Ayarlar → Genel → Sorun bildir, sadece bilgisayar)
// Tek düz yazı dosyası için bilgi toplar: program sürümü, Windows/Electron/Node sürümü, bellek, açılamayan bölümler, OBS bağlı mı,
// eşleşmiş/bağlı cihazların sayısı, rolü, tarayıcısı ve son kayıtlar (sürekli günlüğün sonu, kayit.js). Hepsi suzgec.js'ten geçer
// (şifre/anahtar/sertifika, kullanıcı adı, IP, bilgisayar adı, cihaz adları → "Cihaz 1"); kayıtların ek kısmındaki tırnaklı yazı da
// kapanır. Pencere başlığı ve kişisel içerik (liste maddeleri, bant yazıları, makro adımları) zaten kayda yazılmaz, rapora konmaz.
// Yetki: sadece bilgisayarın kendisi (ws.yerel); telefondan gelen istek reddedilir ve kayda yazılır. Sunucu dosya YAZMAZ: raporu
// programın penceresine gönderir; kaydetme penceresi ve klasörü gösterme masaustu/ana.mjs'te ("rapor-kaydet", sadece kendi penceresi).
// Rapor veri/ altına yazılmaz, yedeğe girmez.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { kayit } from "./kayit.js";
import { VERI, PROGRAM_SURUM_YAZI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { cihazRolu, ROL_ADI } from "./roller.js";
import { suz, tirnakGizle } from "./suzgec.js";
import { T } from "./dil.js";

const KAYIT_SATIR = 400;
const iki = (n) => String(n).padStart(2, "0");
const mb = (n) => Math.round(n / 1048576) + " MB";

export function windowsAdi() { // performans.js de kullanır
  const r = os.release(), yapi = Number(r.split(".")[2]) || 0;
  if (process.platform !== "win32") return `${os.type()} ${r}`;
  const surum = /^10\./.test(r) ? (yapi >= 22000 ? "Windows 11" : "Windows 10") : "Windows";
  const baski = (() => { try { return (os.version() || "").replace(/^Windows\s+\d+\s*/i, "").trim(); } catch { return ""; } })();
  return `${surum}${baski ? " " + baski : ""} (${r})`;
}
// Tarayıcı kimliğinden sadece kaba bilgi (tam kimlik rapora girmez): "Chrome 131 · Android 14"
export function tarayiciOzeti(ua) {
  ua = String(ua || "");
  const t = /Edg\/(\d+)/.exec(ua) ? "Edge " + /Edg\/(\d+)/.exec(ua)[1] : /SamsungBrowser\/(\d+)/.exec(ua) ? "Samsung Internet " + /SamsungBrowser\/(\d+)/.exec(ua)[1]
    : /Firefox\/(\d+)/.exec(ua) ? "Firefox " + /Firefox\/(\d+)/.exec(ua)[1] : /Electron\/(\d+)/.exec(ua) ? "Electron " + /Electron\/(\d+)/.exec(ua)[1]
    : /(?:Chrome|CriOS)\/(\d+)/.exec(ua) ? "Chrome " + /(?:Chrome|CriOS)\/(\d+)/.exec(ua)[1] : /Version\/(\d+).*Safari/.exec(ua) ? "Safari " + /Version\/(\d+).*Safari/.exec(ua)[1] : "Bilinmeyen tarayıcı"; // dil-tr
  const s = /Android (\d+(?:\.\d+)?)/.exec(ua) ? "Android " + /Android (\d+(?:\.\d+)?)/.exec(ua)[1] : /(?:iPhone|iPad).*OS (\d+)/.exec(ua) ? "iOS " + /(?:iPhone|iPad).*OS (\d+)/.exec(ua)[1]
    : /Windows NT/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return t + (s ? " · " + s : "");
}

function eslesmisCihazlar() {
  try { const l = JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar; return Array.isArray(l) ? l.filter((c) => c && typeof c === "object") : []; }
  catch { return []; }
}
// Son kayıtlar: sürekli günlüğün sonu (kayit.js; önceki açılışlar ve önceki parçalar da görünür); okunamazsa bellekteki son kayıtlar
function sonKayitlar() {
  const l = kayit.satirlar(KAYIT_SATIR);
  if (l.length) return l;
  return kayit.son().slice(-KAYIT_SATIR).map((s) => `${s.t} [${s.tur}] [${s.taraf}] ${s.mesaj}${s.ek ? " – " + s.ek : ""}`);
}

// Günlük satırları dosyaya girmeden önce (Sorun bildir, Deneme sonuçları): süzgeç + cihaz adları "Cihaz N" + ek kısmında tırnaklı yazı
// ve artık eşleşmiş olmayan cihazın adı ("Eski tablet (x.x.x.x, şifreli)") "[cihaz]". adlar verilmezse eşleşmiş cihazlardan kurulur.
export function kayitSatirlariniSuz(satirlar, adlar) {
  if (!adlar) adlar = eslesmisCihazlar().map((c, i) => [String(c.ad || ""), "Cihaz " + (i + 1)]);
  const s = (x) => suz(x, { adlar });
  return satirlar.map((satir) => {
    const i = satir.indexOf(" – ");
    if (i < 0) return s(satir);
    const ek = tirnakGizle(s(satir.slice(i + 3))).replace(/^(?!Bu bilgisayar\b)(?!Cihaz \d)[^()–]{1,60}(?= \((?:x\.x\.x\.x|x:x))/u, "[cihaz]");
    return s(satir.slice(0, i)) + " – " + ek;
  });
}

export function sorunBildirKur({ obs, P }) {
  const TIPLER = ["sorunRapor"];

  // dil-tr-basla: dosyanın kendisi geliştirici içindir, Türkçe kalır; sonundaki not kullanıcının dilinde de yazar
  // metin: dosyaya giren rapor (Türkçe); ozet: ekrandaki satırlar (cihazın dilinde)
  function hazirla(ws) {
    const Y = (a, d) => T(ws, "sunucu.sorunBildir.ozet." + a, d);
    const simdi = new Date();
    const eslesmis = eslesmisCihazlar();
    // Cihaz adları rapora girmez: eşleşme sırasına göre "Cihaz 1, 2…"
    const adlar = eslesmis.map((c, i) => [String(c.ad || ""), "Cihaz " + (i + 1)]);
    const no = (id) => { const i = eslesmis.findIndex((c) => c.id === id); return i < 0 ? "Cihaz ?" : "Cihaz " + (i + 1); };
    const s = (x) => suz(x, { adlar });

    const roller = { sahip: 0, normal: 0, kilitli: 0 }; let sifresiz = 0;
    for (const c of eslesmis) { roller[ROL_ADI[c.rol] ? c.rol : "normal"]++; if (c.sifresiz) sifresiz++; }
    const bagli = [], pc = { pencere: 0, ekran: 0 };
    for (const w of wss.clients) {
      if (!w.yetkili) continue;
      if (w.rol === "ekran") { pc.ekran++; continue; }
      if (w.yerel || w.deneme) { pc.pencere++; continue; } // deneme (Cihazı dene) bu bilgisayarın penceresidir
      const r = cihazRolu(w);
      bagli.push(`${no(w.cihaz && w.cihaz.id)} · ${ROL_ADI[r] || r} · ${w.sifreli ? "şifreli" : "şifresiz"} · ${tarayiciOzeti(w.ua)}${w.model ? " · " + s(w.model) : ""}${w.durus ? " · " + w.durus : ""}`);
    }
    const acilmayan = Object.entries(P || {}).filter(([, v]) => v == null).map(([k]) => k);
    const kayitlar = kayitSatirlariniSuz(sonKayitlar(), adlar);
    const hata = kayitlar.filter((x) => / \[hata\] /.test(x)).length, uyari = kayitlar.filter((x) => / \[uyari\] /.test(x)).length;

    const bilgisayar = windowsAdi() + " · " + os.arch();
    const surumler = (process.versions.electron ? `Electron ${process.versions.electron} · Chromium ${String(process.versions.chrome || "").split(".")[0]} · ` : "Electron yok (tarayıcıyla açıldı) · ") + `Node ${process.versions.node}`;
    const telefonlar = `${eslesmis.length} eşleşmiş (Sahip ${roller.sahip}, Normal ${roller.normal}, Kilitli ${roller.kilitli}${sifresiz ? ", şifresiz " + sifresiz : ""}) · ${bagli.length} bağlı`;
    const obsDurum = obs && obs.bagli ? "bağlı" : "bağlı değil";

    const tarih = `${simdi.getFullYear()}-${iki(simdi.getMonth() + 1)}-${iki(simdi.getDate())} ${iki(simdi.getHours())}:${iki(simdi.getMinutes())}`;
    const metin = [
      "yongastream sorun raporu",
      "========================",
      `Tarih        : ${tarih}`,
      `Program      : ${PROGRAM_SURUM_YAZI}`,
      `Bilgisayar   : ${s(bilgisayar)}`,
      `Sürümler     : ${surumler}`,
      `Bellek       : ${mb(os.totalmem())} toplam, ${mb(os.freemem())} boş · program ${mb(process.memoryUsage().rss)} · ${os.cpus().length} çekirdek`,
      `Açık kalma   : ${Math.round(process.uptime() / 60)} dk`,
      `Bölümler     : ${acilmayan.length ? "açılamayan: " + acilmayan.join(", ") : "hepsi açık"}`,
      `OBS          : ${obsDurum}`,
      `Cihazlar     : ${telefonlar}`,
      `Bilgisayarda : ${pc.pencere} program penceresi · ${pc.ekran} OBS yayın ekranı`,
      ...bagli.map((b) => "  - " + b),
      "",
      `Son kayıtlar (${kayitlar.length} satır, ${hata} hata, ${uyari} uyarı)`,
      "------------------------------------------",
      ...kayitlar,
      "",
      T("tr", "sunucu.sorunBildir.dosyaNotu"),
      ...(ws.dil && ws.dil !== "tr" ? [T(ws, "sunucu.sorunBildir.dosyaNotu")] : []), // okuyan kişi ne gönderdiğini kendi dilinde görsün
      "",
    ].join("\r\n");
    // dil-tr-bitir
    const ozet = [
      { simge: "bocek", ad: Y("program"), alt: `${PROGRAM_SURUM_YAZI} · ${Y(obs && obs.bagli ? "obsBagli" : "obsBagliDegil")}` + (acilmayan.length ? " · " + Y("acilmayan", { sayi: acilmayan.length }) : "") },
      { simge: "ekran", ad: Y("bilgisayar"), alt: s(bilgisayar) + " · " + surumler },
      { simge: "telefon", ad: Y("cihazlar"), alt: Y("cihazAlt", { eslesen: eslesmis.length, ...roller, bagli: bagli.length }) + (sifresiz ? " · " + Y("sifresiz", { sayi: sifresiz }) : "") },
      { simge: "liste", ad: Y("kayitlar"), alt: Y("kayitAlt", { satir: kayitlar.length, hata, uyari }) },
    ];
    const ad = `yongastream-sorun-${simdi.getFullYear()}${iki(simdi.getMonth() + 1)}${iki(simdi.getDate())}-${iki(simdi.getHours())}${iki(simdi.getMinutes())}${iki(simdi.getSeconds())}.txt`; // dil-tr
    return { ad, ozet, metin };
  }

  function mesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (!ws.yerel) {
      kayit.uyari("[sorun] İstek reddedildi: sadece bilgisayardan", ws.cihaz && ws.cihaz.ad);
      return gonder(ws, { tip: "sorunRapor", istek, ok: false, hata: T(ws, "sunucu.sorunBildir.c.sadeceBilgisayar") });
    }
    try { gonder(ws, { tip: "sorunRapor", istek, ok: true, ...hazirla(ws) }); }
    catch (h) { kayit.hata("[sorun] Rapor hazırlanamadı", h && h.message); gonder(ws, { tip: "sorunRapor", istek, ok: false, hata: T(ws, "sunucu.sorunBildir.c.hazirlanamadi") }); }
  }

  return { TIPLER, mesaj };
}
