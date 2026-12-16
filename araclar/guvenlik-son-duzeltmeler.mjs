// Güvenlik denetimi, yayın öncesi son düzeltmeler (kart YD B4–B6): makro komut dosyası açmaz (B4), programda olmayan dilde sayfa,
// program penceresi ve sunucu İngilizce açılır (B5), kaldırma sorusu silinenleri tam söyler (B6). Programın kendi kodu ayrı süreçte,
// geçici veri klasöründe, kuru çalışır: hiçbir dosya gerçekten açılmaz, kurulum exe'si çalıştırılmaz.
// Tek başına: node araclar/guvenlik-son-duzeltmeler.mjs [--sadece B4] (guvenlik-denetim.mjs de çağırır).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";
import { calistir } from "./guvenlik-yayin.mjs";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (...ad) => JSON.stringify(pathToFileURL(path.join(KOK, ...ad)).href);
const oku = (...ad) => fs.readFileSync(path.join(KOK, ...ad), "utf8");
const DILLER = ["tr", "en", "de", "es", "fr", "id", "ja", "pt-br", "ru"];

// ---------- B4: makrodaki "Aç" komut dosyası açmaz ----------
async function komutDosyasi({ sonuc }, tmp) {
  const r = await calistir(tmp, "b4", `
    const { spawnSync } = await import("node:child_process");
    const K = path.join(V, "kl"); fs.mkdirSync(path.join(K, "proje.js"), { recursive: true }); fs.mkdirSync(path.join(K, "bos"));
    const y = (ad) => path.join(K, ad);
    for (const ad of ["kotu.bat", "eski.bat", "betik.ps1", "kur.msi", "gizli.cmd", "Oyun.exe", "not.txt", "resim.png"]) fs.writeFileSync(y(ad), "x");
    fs.writeFileSync(y("kotu.url"), "[InternetShortcut]\\r\\nURL=file:///" + y("kotu.bat").replace(/\\\\/g, "/") + "\\r\\n");
    fs.writeFileSync(y("site.url"), "[InternetShortcut]\\r\\nURL=https://example.com/a.js\\r\\n");
    const lnk = (ad, hedef) => "$s=$w.CreateShortcut('" + y(ad) + "');$s.TargetPath='" + hedef + "';$s.Save();";
    spawnSync("powershell", ["-NoProfile", "-Command", "$w=New-Object -ComObject WScript.Shell;" + lnk("kotu.lnk", y("kotu.bat")) + lnk("oyun.lnk", y("Oyun.exe")) + lnk("klasor.lnk", y("proje.js"))], { windowsHide: true });
    // "gizli": uzantısız yazılınca Windows yanındaki gizli.cmd'yi açar; sondaki nokta ve boşluğu Windows atar
    const KOTU = ["kotu.bat", "KOTU.BAT", "kotu.bat.", "kotu.bat ", "betik.ps1", "kur.msi", "gizli", "kotu.lnk", "kotu.url"].map(y).concat(y("kotu.bat").replace(/\\\\/g, "/"), "olmayan.vbs");
    const IYI = ["Oyun.exe", "not.txt", "resim.png", "bos", "proje.js", "oyun.lnk", "klasor.lnk", "site.url"].map(y).concat("notepad.exe", "notepad", "C:\\\\");
    const yol = (p) => ({ tur: "ac", yol: p });
    // Kayıtta duran eski makro, otomasyon ve Başlat öğesi (yedekten gelen de bu dosyalarla aynı yoldan okunur)
    fs.writeFileSync(path.join(V, "makrolar.json"), JSON.stringify({ bicim: 1, surum: 3, liste: [{ id: "eski", ad: "Eski", adimlar: [{ tur: "bekle", ms: 50 }, yol(y("eski.bat"))] }], kontroller: [] }));
    fs.writeFileSync(path.join(V, "otomasyonlar.json"), JSON.stringify({ bicim: 1, surum: 3, liste: [{ id: "eski", adimlar: [{ tur: "islem", islem: yol(y("eski.bat")) }], tetik: null }] }));
    const { adimCalistir } = await import(${url("sunucu", "islemler.js")}), { makroKur } = await import(${url("sunucu", "makro.js")}), { otomasyonKur } = await import(${url("sunucu", "otomasyon.js")});
    const { programlarKur } = await import(${url("sunucu", "programlar.js")}), { EventEmitter } = await import("node:events");
    const acilan = () => { try { return fs.readFileSync(path.join(V, "kuru-cagrilar.jsonl"), "utf8").split("\\n").filter(Boolean).map((s) => JSON.parse(s)).filter((c) => c.islev === "yolAc").map((c) => JSON.parse(c.arg)[0]); } catch { return []; } };
    const sozler = new Set(), kacan = [], engel = [];
    for (const p of KOTU) { const n = acilan().length; try { await adimCalistir(yol(p), { iptal: false }, uyu); } catch (h) { sozler.add(h.dilAnahtar || h.message); } if (acilan().length > n) kacan.push(p); }
    for (const p of IYI) { const n = acilan().length; let hata = "açılmadı"; try { await adimCalistir(yol(p), { iptal: false }, uyu); } catch (h) { hata = h.message; } if (acilan().length !== n + 1) engel.push(p + ": " + hata); }
    const giden = [], ws = { yerel: true, sifreli: true, yetkili: true, dil: "tr", OPEN: 1, readyState: 1, adres: "127.0.0.1", cihaz: { id: "pc", ad: "Bilgisayar" }, send: (s) => giden.push(JSON.parse(s)) };
    const obs = Object.assign(new EventEmitter(), { bagli: false, durum: {} }), P = {}; P.makro = makroKur({ obs, P }); P.programlar = programlarKur({ obs, P }); P.otomasyon = otomasyonKur({ obs, P });
    const son = (tip) => giden.filter((m) => m.tip === tip).pop() || {};
    const diskte = (ad) => JSON.stringify(JSON.parse(fs.readFileSync(path.join(V, ad), "utf8"))).includes("eski.bat");
    const eskiMakro = { id: "eski", ad: "Eski", adimlar: [yol(y("eski.bat"))] };
    const kaydet = async (liste) => { giden.length = 0; await P.makro.mesaj(ws, { tip: "makrolarKaydet", liste }); return son("makroKayitSonuc"); };
    const yeniKotu = await kaydet([eskiMakro, { id: "yeni", ad: "Yeni", adimlar: [yol(y("kotu.bat"))] }]);
    const yeniIyi = await kaydet([eskiMakro, { id: "yeni", ad: "Yeni", adimlar: [yol(y("not.txt"))] }]);
    const eskiDurdu = P.makro.makroVarMi("eski") && diskte("makrolar.json");
    const n = acilan().length; let calisma = ""; try { P.makro.girdi(ws, "eski"); await uyu(600); P.makro.girdi(ws, "yeni"); await uyu(400); } catch (h) { calisma = h.message; }
    const calisinca = acilan().slice(n);
    const oto = async (p) => { giden.length = 0; await P.otomasyon.mesaj(ws, { tip: "otomasyonTanimKaydet", liste: [{ id: "eski", adimlar: [{ tur: "islem", islem: yol(y("eski.bat")) }], tetik: null }, { id: "yeni", adimlar: [{ tur: "islem", islem: yol(y(p)) }], tetik: null }] }); return son("otomasyonTanimSonuc"); };
    const otoKotu = await oto("kotu.bat"), otoIyi = await oto("not.txt");
    const bas = async (p) => { giden.length = 0; await P.programlar.mesaj(ws, { tip: "baslatKaydet", liste: [{ id: "b", tur: "dosya", ad: "B", yol: y(p) }] }); return son("baslatKayitSonuc"); };
    const basKotu = await bas("kotu.bat"), basIyi = await bas("not.txt");
    return { kacan, engel, sozler: [...sozler], yeniKotu, yeniIyi, eskiDurdu, otoDurdu: diskte("otomasyonlar.json"), calisma, calisinca, otoKotu, otoIyi, basKotu, basIyi };`);
  const soz = (x) => x.ok === false && /komut dosyası/.test(x.hata || "");
  sonuc("B4: komut dosyası açılmıyor (.bat .ps1 .msi, büyük harf, sondaki nokta/boşluk, uzantısız ad, kısayolun ve .url'nin hedefi)", !r.kacan.length, r.kacan.join(" | "));
  sonuc("B4: her seferinde aynı sade sözle duruyor", r.sozler.join() === "sunucu.islemler.komutDosyasi", r.sozler.join(" | "));
  sonuc("B4: karşı örnek: program, belge, klasör (adı .js ile biten de), kısayolları ve program adı bugünkü gibi açılıyor", !r.engel.length, r.engel.join(" | "));
  sonuc("B4: yeni makroya komut dosyası kaydedilmiyor (makro, otomasyon, Başlat listesi); belge kaydediliyor", soz(r.yeniKotu) && soz(r.otoKotu) && soz(r.basKotu) && r.yeniIyi.ok && r.otoIyi.ok && r.basIyi.ok,
    JSON.stringify([r.yeniKotu, r.otoKotu, r.basKotu, r.yeniIyi, r.otoIyi, r.basIyi]));
  sonuc("B4: içinde komut dosyası olan eski makro ve otomasyon silinmiyor, yanındakiler kaydedilebiliyor", r.eskiDurdu && r.otoDurdu, JSON.stringify([r.eskiDurdu, r.otoDurdu]));
  sonuc("B4: eski makro çalışınca dosya açılmıyor, öbür makro çalışıyor", !r.calisma && r.calisinca.length === 1 && /not\.txt$/.test(r.calisinca[0]), r.calisma + JSON.stringify(r.calisinca));
}

// ---------- B5: programda olmayan dilde İngilizce ----------
// Sayfadaki dil motoru (arayuz/dil/dil.js) sahte tarayıcıda: hangi dil seçildi
function sayfaDili(sistem, depo = {}) {
  const kap = { localStorage: { getItem: (a) => (a in depo ? depo[a] : null), setItem: (a, v) => { depo[a] = String(v); }, removeItem: (a) => { delete depo[a]; } }, navigator: { languages: sistem, language: sistem[0] },
    console, document: { documentElement: { setAttribute() {}, removeAttribute() {} }, querySelectorAll: () => [], addEventListener() {}, readyState: "complete" },
    XMLHttpRequest: class { open(_m, y) { this.y = y; } send() { try { this.responseText = oku("arayuz", ...this.y.split("/").filter(Boolean)); this.status = 200; } catch { this.status = 404; } } } };
  kap.window = kap.globalThis = kap; vm.createContext(kap);
  vm.runInContext(oku("arayuz", "dil", "dil.js"), kap);
  return kap.Dil;
}
async function dilSecimi({ sonuc }, tmp) {
  const liste = JSON.stringify(DILLER.map((kod) => ({ kod, ad: kod }))), depo = (ek) => ({ yongastream_diller: liste, ...ek });
  // [sistemin dil listesi, beklenen]
  const DURUM = [[["pl"], "en"], [["pl-PL", "pl"], "en"], [["zh-CN"], "en"], [["fil-PH"], "en"], [["pt-PT"], "en"], [[], "en"], [["pl", "de-DE"], "de"], [["pl", "tr"], "tr"], [["de-AT"], "de"], ...DILLER.map((k) => [[k], k])];
  // Pencere: ana.mjs'in kendi işlevleri, sahte app ile. Sunucu: kütüphane klasörünün adı ve kurgu dosyasının dili programın dilinden gelir.
  const ana = oku("masaustu", "ana.mjs"), al = (ad) => (new RegExp(`^function ${ad}\\(\\) \\{[\\s\\S]*?^\\}`, "m").exec(ana) || [""])[0];
  const r = await calistir(tmp, "b5", `
    const dilMod = await import(${url("sunucu", "dil.js")}), ayarMod = await import(${url("sunucu", "ayarlar.js")}), { yerler } = await import(${url("sunucu", "yonga-kutuphanesi.js")});
    const sonuc = [], V0 = ayarMod.ortakAl;
    for (const l of ${JSON.stringify(DURUM.map((d) => d[0]))}) {
      const app = { getLocale: () => l[0] || "", getPreferredSystemLanguages: () => l };
      const { bildir, kod } = new Function("app", "dilMod", "ayarMod", ${JSON.stringify(al("sistemDilleriniBildir") + "\n" + al("dilKodu") + "\nreturn { bildir: typeof sistemDilleriniBildir === 'function' ? sistemDilleriniBildir : () => {}, kod: dilKodu };")})(app, dilMod, ayarMod);
      bildir(); const pencere = kod(); const kok = yerler().kok; fs.rmSync(kok, { recursive: true, force: true });
      sonuc.push([pencere, path.basename(kok)]);
    }
    const secili = new Function("app", "dilMod", "ayarMod", ${JSON.stringify(al("dilKodu") + "\nreturn dilKodu();")})({ getLocale: () => "pl", getPreferredSystemLanguages: () => ["pl"] }, dilMod, { ortakAl: () => ({ V: { dil: "tr" } }) });
    return { sonuc, secili };`);
  const ad = Object.fromEntries(DILLER.map((k) => [k, JSON.parse(oku("arayuz", "dil", k + ".json"))["sunucu.kutuphane.klasorAdi"]]));
  const yanlis = (f) => DURUM.map(([l, b], i) => [l.join() || "(boş)", b, f(l, i)]).filter(([, b, x]) => x !== b).map((x) => x.join(" → ")).join(" | ");
  const sayfa = yanlis((l) => sayfaDili(l, depo()).aktif()), pencere = yanlis((_l, i) => r.sonuc[i][0]), sunucu = yanlis((_l, i) => ad[DURUM[i][1]] === r.sonuc[i][1] ? DURUM[i][1] : r.sonuc[i][1]);
  sonuc("B5: sayfa: listede olmayan dilde İngilizce, dokuz dil ve ikinci tercih aynı", !sayfa, sayfa);
  sonuc("B5: program penceresi aynı sonucu veriyor", !pencere, pencere);
  sonuc("B5: sunucunun kendi yazdığı adlar (kütüphane klasörü) aynı sonucu veriyor", !sunucu, sunucu);
  const sec = [sayfaDili(["pl"], depo({ yongastream_dil: "tr" })).aktif(), sayfaDili(["pl"], depo({ yongastream_dil_pc: "tr" })).aktif(), sayfaDili(["pl"], depo({ yongastream_dil_pc: "ja" })).aktif(), r.secili];
  sonuc("B5: kullanıcının açık seçimi değişmiyor (cihazda, bilgisayarda, pencerede)", sec.join() === "tr,tr,ja,tr", sec.join());
  const d = {}, ilk = sayfaDili(["de"], d), once = ilk.aktif(); ilk.dillerKoy(JSON.parse(liste));
  sonuc("B5: ilk açılışta dil listesi daha gelmemişken İngilizce, liste gelince kendi dili (Almanca)", once === "en" && ilk.aktif() === "de", once + " → " + ilk.aktif());
  const eksik = sayfaDili(["pl"], depo());
  sonuc("B5: yazılar gerçekten İngilizce", eksik.t("sunucu.kutuphane.klasorAdi") === ad.en);
}

// ---------- B6: kaldırma sorusu ----------
// Her dilde söylenmesi gerekenler: klip, fotoğraf, ekran görüntüsü, yedek (kütüphanenin adı dil dosyasından)
const SOZ = { tr: ["klip", "fotoğraf", "ekran görüntü", "yedek"], en: ["clip", "photo", "screenshot", "backup"], de: ["Clips", "Fotos", "Screenshots", "Sicherungen"], es: ["clips", "fotos", "capturas", "copias de seguridad"],
  fr: ["clips", "photos", "captures", "sauvegardes"], id: ["klip", "foto", "tangkapan layar", "cadangan"], ja: ["クリップ", "写真", "スクリーンショット", "バックアップ"], "pt-br": ["clipes", "fotos", "capturas", "backups"], ru: ["клипы", "фото", "снимки экрана", "резервные копии"] };
const NSIS = { tr: "TURKISH", en: "ENGLISH", de: "GERMAN", es: "SPANISHINTERNATIONAL", fr: "FRENCH", id: "INDONESIAN", ja: "JAPANESE", "pt-br": "PORTUGUESEBR", ru: "RUSSIAN" };
function kaldirmaSorusu({ sonuc }) {
  const nsh = oku("masaustu", "kurulum.nsh"), eksik = [], uzun = [], rehber = [];
  for (const k of DILLER) {
    const s = (new RegExp(`LangString yongaAyarSoru \\$\\{LANG_${NSIS[k]}\\} "(.*)"`).exec(nsh) || ["", ""])[1], dil = JSON.parse(oku("arayuz", "dil", k + ".json"));
    const gerekli = [...SOZ[k], dil["sunucu.kutuphane.klasorAdi"]], yok = (m) => gerekli.filter((x) => !m.toLowerCase().includes(x.toLowerCase()));
    if (yok(s).length) eksik.push(k + ": " + yok(s).join(", "));
    if (yok(dil["h.rehber.veriKaldirma"]).length) rehber.push(k + ": " + yok(dil["h.rehber.veriKaldirma"]).join(", "));
    const boy = s.replace(/\$\\r\$\\n/g, "\r\n").length; if (boy > 900) uzun.push(k + " " + boy); // NSIS'in en dar yazı sınırı 1024
  }
  sonuc("B6: kaldırma sorusu dokuz dilde klip, fotoğraf, ekran görüntüsü, kütüphane ve yedekleri söylüyor", !eksik.length, eksik.join(" | "));
  sonuc("B6: Rehber'deki karşılığı da", !rehber.length, rehber.join(" | "));
  sonuc("B6: yazı NSIS sınırının altında", !uzun.length, uzun.join(" | "));
  sonuc("B6: silme sadece Evet'te, varsayılan Hayır; silinen yer programın kendi klasörü", /MB_DEFBUTTON2 "\$\(yongaAyarSoru\)" \/SD IDNO IDNO yongaAyarKalsin/.test(nsh) && (nsh.match(/^\s*RMDir.*$/gm) || []).map((x) => x.trim()).join() === 'RMDir /r "$APPDATA\\yongastream"');
}

export async function sonDuzeltmeDenemeleri({ sonuc, baslik }, sadece = "") {
  baslik("Yayın öncesi son düzeltmeler (kart YD B4–B6)");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-son-"));
  try {
    for (const [ad, f] of [["B4", komutDosyasi], ["B5", dilSecimi], ["B6", kaldirmaSorusu]]) {
      if (sadece && sadece !== ad) continue;
      try { await f({ sonuc }, tmp); } catch (h) { sonuc(`${ad}: deneme yarıda kaldı`, false, h && h.message); }
    }
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Windows tutuyorsa kalsın */ } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0; const i = process.argv.indexOf("--sadece");
  await sonDuzeltmeDenemeleri({ baslik: (b) => console.log(b), sonuc: (ad, ok, bilgi) => { if (!ok) kaldi++; console.log(`  ${ok ? "GEÇTİ" : "KALDI"} ${ad}${!ok && bilgi ? " — " + bilgi : ""}`); } }, i > 0 ? process.argv[i + 1] : "");
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nHepsi GEÇTİ"); process.exitCode = kaldi ? 1 : 0;
}
