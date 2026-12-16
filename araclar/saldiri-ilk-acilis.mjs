// Saldırı denemesi 46: ilk açılış (gold 13; sunucu/ilk-acilis.js). Yürütücü saldiri-denemesi.mjs.
// "OBS'i bağla": sadece bilgisayar; OBS'in ayar dosyası kopya klasöre yönlendirilir (YONGA_OBS_AYAR, saldiri-ortak.mjs OBS_KOPYA) ve
// OBS'in açık olup olmadığı sahte pencere listesinden gelir: gerçek OBS ve gerçek %APPDATA%\obs-studio'ya dokunulmaz. Denenen: OBS yoksa
// yazılmaz; OBS açıksa yazılmaz; kapalıyken WebSocket açılır, boş şifreye güçlü şifre, dolu şifreye dokunulmaz, bilinmeyen alan korunur,
// bozuk dosyanın üstüne yazılmaz; şifre kayda, sunucu çıktısına ve hiçbir mesaja düşmez; yönlendirme yoksa kuru çalışmada hiç yazılmaz.
// "Verileri sıfırla": sadece bilgisayar; önce otomatik yedek (içinde veriler), işaret konur; açılışta (ayrı süreçte geçici klasör) kullanıcı
// verisi, eşleşmiş cihazlar, platform sırları, ayar geçmişi silinir (eski cihaz anahtarı geçmez), karşılama yeniden açılır;
// sertifika (kart YD B2: parmak izi aynı), ayar.json, şifreleme anahtarı, günlük, kullanıcının dosyaları ve yedekler kalır.
// Karşılama: boş veri klasöründe (ilk kurulum) istenir, eski kurulumda (ayar.json var) istenmez, bitince bir daha istenmez; telefona hiç
// gitmez; telefon "karsilamaBitti" yazamaz. İlk açılış kararı ayrı bir Node sürecinde geçici klasörle sınanır (port açılmaz: boş veri
// klasöründe sunucu varsayılan 8787/8788'i açardı, o portlar kullanıcının programınındır).
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { KOK, VERI, YEREL, OBS_KOPYA, uyu, baglan, girisYap, istek, kuruCagrilar, sunucuCikti, calis, deneme } from "./saldiri-ortak.mjs";

const url = (d) => pathToFileURL(path.join(KOK, "sunucu", d)).href;
// Geçici veri klasöründe ayrı süreç: ayarlarKur + verilen betik; döner: betiğin yazdığı JSON (ya da { hata })
export function surecte(veri, govde, ek = {}) {
  const betik = `const A = await import(${JSON.stringify(url("ayarlar.js"))}); const I = await import(${JSON.stringify(url("ilk-acilis.js"))});
    A.ayarlarKur(); const r = await (async () => { ${govde} })(); process.stdout.write("\\n@@" + JSON.stringify(r));`;
  const s = spawnSync(process.execPath, ["--input-type=module", "-e", betik], { cwd: path.join(KOK, "sunucu"), encoding: "utf8", timeout: 30000,
    env: { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1", ...ek }, windowsHide: true });
  const i = String(s.stdout || "").lastIndexOf("\n@@");
  try { return JSON.parse(s.stdout.slice(i + 3)); } catch { return { hata: String(s.stderr || s.stdout || s.error).slice(-400) }; }
}
const okuJson = (d) => { try { return JSON.parse(fs.readFileSync(d, "utf8")); } catch { return null; } };

export async function bolum46() {
if (!calis(46)) return;
const d = deneme(46, "İlk açılış (gold 13): karşılama sadece ilk kurulumda ve sadece bilgisayara");

// ---- İlk açılış kararı (ayrı süreç, geçici klasör)
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-ilk-"));
try {
  const v1 = path.join(gecici, "bos", "veri");
  const r1 = surecte(v1, "return { gerekli: I.karsilamaGerekli() };");
  d.kontrol("Boş veri klasörü (ilk kurulum): karşılama istenir", r1.gerekli === true, JSON.stringify(r1));
  d.kontrol("İlk kurulumda karşılama bilgisi { bitti: false } yazılır", okuJson(path.join(v1, "karsilama.json"))?.bitti === false);
  const r2 = surecte(v1, "return { gerekli: I.karsilamaGerekli() };");
  d.kontrol("İlk açılışta pencere açılmadan kapatılsa da ikinci açılışta yine istenir", r2.gerekli === true, JSON.stringify(r2));
  const r3 = surecte(v1, "I.karsilamaBitir(); return { gerekli: I.karsilamaGerekli() };");
  const r4 = surecte(v1, "return { gerekli: I.karsilamaGerekli() };");
  d.kontrol("Bitince bir daha istenmez (sonraki açılış dahil)", r3.gerekli === false && r4.gerekli === false, JSON.stringify([r3, r4]));
  const v2 = path.join(gecici, "eski", "veri");
  fs.mkdirSync(v2, { recursive: true });
  fs.writeFileSync(path.join(v2, "ayar.json"), JSON.stringify({ port: 1 }));
  const r5 = surecte(v2, "return { gerekli: I.karsilamaGerekli() };");
  d.kontrol("Eski kurulum güncellenince (ayar.json var, karşılama bilgisi yok) karşılama istenmez", r5.gerekli === false && okuJson(path.join(v2, "karsilama.json"))?.bitti === true, JSON.stringify(r5));
  fs.writeFileSync(path.join(v2, "karsilama.json"), "{bozuk");
  const r6 = surecte(v2, "return { gerekli: I.karsilamaGerekli() };");
  d.kontrol("Bozuk karşılama bilgisi eski kurulumda karşılama açtırmaz", r6.gerekli === false, JSON.stringify(r6));
  const { yedeklenirMi } = await import(url("yedek-ortak.js"));
  d.kontrol("Karşılama bilgisi yedeğe girmez (eski yedek karşılamayı yeniden açtırmaz)", yedeklenirMi("karsilama.json") === false);
} finally { fs.rmSync(gecici, { recursive: true, force: true }); }

// ---- Kopya sunucu: bilgisayar ve telefon
const pc = baglan({ sifreli: false, host: "localhost" });
await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
const h = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
d.kontrol("Bilgisayar girdi; eski kurulum gibi açılan kopya sunucu karşılama istemiyor", !!h && h.karsilama === false, JSON.stringify(h && h.karsilama));
fs.writeFileSync(path.join(VERI, "karsilama.json"), JSON.stringify({ bitti: false }));
const tel = await girisYap("normal");
const th = tel && tel.gelen.find((m) => m.tip === "hosgeldin");
d.kontrol("Telefona karşılama istenmez", !!th && th.karsilama !== true, JSON.stringify(th && th.karsilama));
if (tel) { tel.gonder({ tip: "karsilamaBitti" }); await uyu(400); }
d.kontrol("Telefon karşılamayı 'bitti' yazamaz (dosyaya dokunulmaz)", okuJson(path.join(VERI, "karsilama.json"))?.bitti === false);
pc.gonder({ tip: "karsilamaBitti" }); await uyu(400);
d.kontrol("Bilgisayar karşılamayı 'bitti' yazar", okuJson(path.join(VERI, "karsilama.json"))?.bitti === true);

// ---- "OBS'i bağla"
const SAHTE = path.join(VERI, "sahte-pencereler.json");
const sahte = (obsAcik) => fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: obsAcik ? [{ exe: "obs64.exe", ad: "OBS", ekran: 1 }] : [] }));
const bagla = async (c = pc) => (await istek(c, { tip: "obsBagla" }, "obsBaglaSonuc", 5000)) || {};
const ham = () => { try { return fs.readFileSync(OBS_KOPYA, "utf8"); } catch { return null; } };
try {
  const kr = surecte(path.join(os.tmpdir(), "yonga-ilk-kuru-" + process.pid), "return await I.obsBagla();");
  d.kontrol("Kuru çalışmada dosya yönlendirilmemişse OBS ayarına hiç yazılmaz", kr.durum === "kuru", JSON.stringify(kr));
  fs.rmSync(path.join(os.tmpdir(), "yonga-ilk-kuru-" + process.pid), { recursive: true, force: true });
  sahte(false);
  const t1 = tel ? await bagla(tel) : {};
  d.kontrol("Telefondan \"OBS'i bağla\" reddedilir", t1.durum === "yetki" && ham() === null, JSON.stringify(t1));
  const r1 = await bagla();
  d.kontrol("OBS kurulu değilse yazılmaz (indirme sayfası arayüzde açılır)", r1.durum === "yok" && ham() === null, JSON.stringify(r1));
  fs.mkdirSync(path.join(VERI, "obs-kopya", "obs-studio"), { recursive: true });
  sahte(true);
  const r2 = await bagla();
  d.kontrol("OBS açıkken yazılmaz (kapatılması istenir)", r2.durum === "acik" && ham() === null, JSON.stringify(r2));
  sahte(false);
  const once = Date.now();
  const r3 = await bagla(), c3 = JSON.parse(ham() || "{}");
  d.kontrol("OBS kapalıyken WebSocket açılır, şifre istenir, güçlü şifre yazılır", r3.durum === "baglandi" && c3.server_enabled === true && c3.auth_required === true &&
    /^[A-Za-z0-9]{32}$/.test(c3.server_password || "") && c3.server_port === 4455 && c3.first_load === false, JSON.stringify({ r3, alanlar: Object.keys(c3) }));
  d.kontrol("Yazdıktan sonra OBS açılır (kuru çalışmada istek kayda düşer)", kuruCagrilar(once).some((x) => x.islev === "obsBirlikteBaslat"));
  const sifre = c3.server_password || "YOK";
  const r4 = await bagla();
  d.kontrol("İkinci basışta dokunulmaz, şifre değişmez", r4.durum === "hazir" && JSON.parse(ham()).server_password === sifre, JSON.stringify(r4));
  fs.writeFileSync(OBS_KOPYA, JSON.stringify({ server_enabled: false, auth_required: false, server_password: "KendiSifrem77", server_port: 4466, alerts_enabled: true, ek_alan: 7 }));
  const r5 = await bagla(), c5 = JSON.parse(ham());
  d.kontrol("Dolu şifreye dokunulmaz; WebSocket açılırken şifresiz bırakılmaz; port ve bilinmeyen alan korunur", r5.durum === "baglandi" && c5.server_password === "KendiSifrem77" &&
    c5.server_enabled === true && c5.auth_required === true && c5.server_port === 4466 && c5.ek_alan === 7 && c5.alerts_enabled === true, JSON.stringify(r5));
  fs.writeFileSync(OBS_KOPYA, "{bozuk");
  const r6 = await bagla();
  d.kontrol("Bozuk dosyanın üstüne yazılmaz", r6.durum === "bozuk" && ham() === "{bozuk", JSON.stringify(r6));
  await uyu(300);
  let kayitYazi = ""; try { kayitYazi = fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { /* yok */ }
  const mesajlar = JSON.stringify(pc.gelen) + JSON.stringify(tel ? tel.gelen : []);
  d.kontrol("Üretilen şifre kayda, sunucu çıktısına ve mesajlara düşmez", sifre !== "YOK" && ![kayitYazi, sunucuCikti.join(""), mesajlar].some((s) => s.includes(sifre) || s.includes("KendiSifrem77")));
} finally { fs.rmSync(SAHTE, { force: true }); }

// ---- "Verileri sıfırla": açılışta uygulama (ayrı süreç, geçici klasör)
const g2 = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-sifir-"));
try {
  const v = path.join(g2, "veri"), y = (ad, icerik = "{}") => { fs.mkdirSync(path.dirname(path.join(v, ad)), { recursive: true }); fs.writeFileSync(path.join(v, ad), icerik); };
  fs.mkdirSync(v, { recursive: true });
  y("ayar.json", JSON.stringify({ port: 1, httpsPort: 2, obsOtomatik: true }));
  const ESKI = crypto.randomBytes(32).toString("base64url"), simdi = new Date().toISOString(); // sıfırlamadan önce eşleşmiş telefonun anahtarı
  y("cihazlar.json", JSON.stringify({ cihazlar: [{ id: "cEski", ad: "Eski", ozet: crypto.createHash("sha512").update(ESKI).digest("hex"), eklendi: simdi, sonGorulme: simdi, rol: "sahip" }] }));
  const sertifika = `const S = (await import(${JSON.stringify(url("sertifika.js"))})).sertifikaHazirla(A.VERI, []); const { Cihazlar } = await import(${JSON.stringify(url("cihazlar.js"))});
    return { iz: S.aktifIz, eskiAnahtar: !!new Cihazlar(A.VERI).dogrula(${JSON.stringify(ESKI)}), karsilama: I.karsilamaGerekli() };`;
  const s1 = surecte(v, sertifika);
  for (const ad of ["ayarlar.json", "ayarlar.eski.json", "makrolar.json", "baglanti-sirlari.json", "coklu-yayin-sirlari.json", "performans.json", "karsilama.json"]) y(ad, JSON.stringify({ bitti: true }));
  y("ayar-gecmisi/1.json"); y("geri-yukle/makrolar.json"); y("foto-klip/oturum/foto-1.jpg", "x"); y("ekran-goruntuleri/a.png", "x"); y("kayit.log", "satir");
  fs.mkdirSync(path.join(g2, "yedekler"), { recursive: true }); fs.writeFileSync(path.join(g2, "yedekler", "oto-20260101-000000.yedek"), "x");
  const varMi = (ad) => fs.existsSync(path.join(v, ad));
  const sertOnce = ["ca.crt", "ca.key", "sunucu.crt", "sunucu.key"].every(varMi), anahtarVar = varMi("sir-anahtari.bin");
  y("sifirla-bekliyor.json", JSON.stringify({ tarih: "x" }));
  const s2 = surecte(v, sertifika);
  const silindi = ["ayarlar.json", "ayarlar.eski.json", "makrolar.json", "cihazlar.json", "baglanti-sirlari.json", "coklu-yayin-sirlari.json", "performans.json", "ayar-gecmisi", "geri-yukle", "sifirla-bekliyor.json"].filter(varMi);
  d.kontrol("Sıfırlamada kullanıcı verisi, eşleşmiş cihazlar, platform sırları, ayar geçmişi ve yarım geri yükleme silinir", silindi.length === 0, "kalan: " + silindi.join(", "));
  const kalan = ["ayar.json", "foto-klip/oturum/foto-1.jpg", "ekran-goruntuleri/a.png", "kayit.log"].filter((a) => !varMi(a));
  d.kontrol("Sıfırlamada ayar.json, günlük ve kullanıcının dosyaları kalır; yedekler veri klasörünün dışında kalır", kalan.length === 0 && fs.existsSync(path.join(g2, "yedekler", "oto-20260101-000000.yedek")) &&
    (!anahtarVar || varMi("sir-anahtari.bin")), "eksik: " + kalan.join(", "));
  d.kontrol("Sıfırlamada sertifika kalır (parmak izi aynı; telefona yeniden yüklenmez)", sertOnce && !!s1.iz && s1.iz === s2.iz, JSON.stringify({ sertOnce, s1: s1.iz && s1.iz.slice(0, 12), s2: s2.iz && s2.iz.slice(0, 12), h: s2.hata }));
  d.kontrol("Sıfırlamada eski cihaz anahtarı ölür: önce geçiyordu, sonra geçmiyor", s1.eskiAnahtar === true && s2.eskiAnahtar === false, JSON.stringify([s1, s2]));
  const iz1 = okuJson(path.join(v, "sifirlama-izi.json"))?.iz;
  y("sifirla-bekliyor.json", JSON.stringify({ tarih: "x" }));
  surecte(v, sertifika);
  const iz2 = okuJson(path.join(v, "sifirlama-izi.json"))?.iz, { yedeklenirMi: girer } = await import(url("yedek-ortak.js"));
  d.kontrol("Her sıfırlama yeni bir numara yazar (pencereler kendi kaydını temizler); numara yedeğe girmez", !!iz1 && !!iz2 && iz1 !== iz2 && girer("sifirlama-izi.json") === false, JSON.stringify([iz1, iz2]));
  d.kontrol("Sıfırlamadan sonra ilk açılış karşılaması yeniden açılır", s2.karsilama === true && okuJson(path.join(v, "karsilama.json"))?.bitti === false);
} finally { fs.rmSync(g2, { recursive: true, force: true }); }

// ---- "Verileri sıfırla": istek (kopya sunucu)
const ISARET = path.join(VERI, "sifirla-bekliyor.json"), YEDEKLER = path.join(path.dirname(VERI), "yedekler");
const yedekler = () => { try { return fs.readdirSync(YEDEKLER).filter((a) => /^once-.*\.yedek$/.test(a)); } catch { return []; } };
const onceki = new Set(yedekler());
if (tel) {
  const t = await istek(tel, { tip: "verileriSifirla" }, "yedekSonuc", 3000);
  d.kontrol("Telefondan \"Verileri sıfırla\" reddedilir (işaret konmaz, yedek alınmaz)", !!t && t.ok === false && !fs.existsSync(ISARET) && yedekler().every((a) => onceki.has(a)), JSON.stringify(t));
}
const s = await istek(pc, { tip: "verileriSifirla" }, "yedekSonuc", 8000);
d.kontrol("Bilgisayardan: kendini yeniden başlatamayan programda (kopya sunucu) sıfırlama hazırlanmaz; başarılı yol 56'da", !!s && s.ok === false && !!s.hata && !fs.existsSync(ISARET) && yedekler().every((x) => onceki.has(x)), JSON.stringify(s));

pc.kapat(); if (tel) tel.kapat();
}

// ---------- 56: sıfırlamanın kenarları ve şifresiz OBS kapısı (KU Parça 1) ----------
// Sıfırlama isteği ayrı bir süreçte sınanır (gerçek bağlantı merkezi ve yedek parçası, sahte Twitch ve YouTube, deneme "yeniden başlatıcısı";
// port açılmaz): kopya sunucu kendini yeniden başlatamaz. Denenen: yeniden başlatılamayan açılışta ve kopyası alınamayan bozuk bölümde hiçbir şey
// hazırlanmaz, hesaplar bağlı kalır; kopyası alınabilen bozuk bölüm sıfırlamayı kilitlemez; sıfırlamada hesapların izni platformda da biter; platform hata verirse ya da hiç cevap vermezse
// sıfırlama sonsuza dek beklemez ve hangi platformda izin kaldığı söylenir. Bu işlev yazıya çevrilip alt süreçte çalışır: dışarıdan değişken almaz.
async function sifirlamaSenaryosu(A, o) {
  const fs = await import("node:fs"), path = await import("node:path"), zlib = await import("node:zlib");
  const { sahteTwitchAc } = await import(o.arac + "sahte-twitch.mjs"), { sahteYoutubeAc } = await import(o.arac + "sahte-youtube.mjs");
  const tw = await sahteTwitchAc(o.twitch), yt = await sahteYoutubeAc(o.youtube);
  const { wss } = await import(o.sunucu + "yayin.js"), O = await import(o.sunucu + "yedek-ortak.js");
  const B = (await import(o.sunucu + "baglantilar.js")).baglantilarKur(), { yedekKur } = await import(o.sunucu + "yedek.js");
  const gelen = [], ws = { yetkili: true, yerel: true, rol: "", OPEN: 1, readyState: 1, send: (s) => gelen.push(JSON.parse(s)) };
  wss.clients.add(ws);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const bekle = async (fn, ms) => { for (const son = Date.now() + ms; Date.now() < son; await uyu(40)) { const x = fn(); if (x) return x; } return fn(); };
  const platform = (id) => { const l = [...gelen].reverse().find((m) => m.tip === "baglantilar"); return l && l.liste.find((b) => b.id === id); };
  const bagli = (id) => { const b = platform(id); return !!b && b.giris.durum === "bagli"; };
  const bagla = async (id, t) => {
    B.mesaj(ws, { tip: "baglantiGiris", id });
    if (!(await bekle(() => (platform(id) || { giris: {} }).giris.kod, 8000))) return false;
    t.onayla();
    return !!(await bekle(() => bagli(id), 12000));
  };
  const v = (ad) => path.join(A.VERI, ad), isaret = () => fs.existsSync(v("sifirla-bekliyor.json"));
  const yedekler = () => { try { return fs.readdirSync(path.join(path.dirname(A.VERI), "yedekler")).filter((a) => /^once-.*\.yedek$/.test(a)); } catch { return []; } };
  const basla = [];
  const sifirla = async (ms) => {
    const bas = gelen.length, t0 = Date.now(); basla.length = 0;
    yedekKur({ P: { baglantilar: B } }).mesaj(ws, { tip: "verileriSifirla" });
    const c = await bekle(() => gelen.slice(bas).find((m) => m.tip === "sifirlaSonuc" || m.tip === "yedekSonuc"), ms);
    return { c: c || null, sure: Date.now() - t0, isaret: isaret(), yedek: yedekler().length, tw: bagli("twitch"), yt: bagli("youtube") };
  };
  const r = { giris: [await bagla("twitch", tw), await bagla("youtube", yt)] };
  // K3: yeniden başlatılamayan açılış
  r.k3 = await sifirla(3000);
  fs.rmSync(v("sifirla-bekliyor.json"), { force: true });
  // K2: okunamayan bölüm kopyalanamıyor da (dosya yerinde klasör var): sıfırlama durur
  O.yenidenBaslatmaKur(() => basla.push(Date.now()));
  const saglam = fs.readFileSync(v("makrolar.json"), "utf8"), onceki = yedekler().length;
  fs.mkdirSync(v("kopyalanamaz.json"));
  r.k2 = await sifirla(3000); r.k2.yeniYedek = yedekler().length - onceki;
  await uyu(1500); r.k2.basladi = basla.length;
  fs.rmSync(v("sifirla-bekliyor.json"), { force: true }); fs.rmSync(v("kopyalanamaz.json"), { recursive: true, force: true });
  // K2: okunamayan bölüm, sağlam kopyası .eski'de: ham hâlleri yedekler klasörüne kopyalanır, sıfırlama sürer; HARIC dosyalar kopyalanmaz,
  // eski ham kopyalardan en çok üçü kalır
  const YEDEK = path.join(path.dirname(A.VERI), "yedekler"), hamlar = () => { try { return fs.readdirSync(YEDEK).filter((x) => x.startsWith("bozuk-")).sort(); } catch { return []; } };
  for (const n of [1, 2, 3, 4]) fs.mkdirSync(path.join(YEDEK, `bozuk-2020010${n}-000000`), { recursive: true });
  const eskiHam = hamlar(), bozuk = Buffer.from([0x7b, 0xff, 0x00, 0x62, 0x6f, 0x7a]);
  fs.writeFileSync(v("makrolar.eski.json"), saglam); fs.writeFileSync(v("makrolar.json"), bozuk);
  for (const ad of ["cihazlar.json", "performans.json", "coklu-yayin-sirlari.json"]) fs.writeFileSync(v(ad), "{bozuk-sir");
  r.ham = await sifirla(20000);
  const yeniHam = hamlar().filter((x) => !eskiHam.includes(x)), ic = yeniHam.length === 1 ? fs.readdirSync(path.join(YEDEK, yeniHam[0])).sort() : [];
  const oku = (ad) => { try { return fs.readFileSync(path.join(YEDEK, yeniHam[0], ad)); } catch { return Buffer.alloc(0); } };
  r.ham.ic = ic; r.ham.ayni = oku("makrolar.json").equals(bozuk) && oku("makrolar.eski.json").equals(Buffer.from(saglam)); r.ham.klasor = hamlar().length;
  for (const ad of ["cihazlar.json", "performans.json", "coklu-yayin-sirlari.json", "makrolar.eski.json", "sifirla-bekliyor.json"]) fs.rmSync(v(ad), { force: true });
  fs.writeFileSync(v("makrolar.json"), saglam);
  await bekle(() => basla.length, 17000); r.ham.basladi = basla.length;
  // K1: hesaplar platformda da kesilir
  if (!bagli("twitch")) await bagla("twitch", tw);
  if (!bagli("youtube")) await bagla("youtube", yt);
  const eskiler = new Set(yedekler()), jeton = [tw.sonYenileme, yt.sonYenileme];
  r.k1 = await sifirla(20000);
  r.k1.yasayan = [tw.erisimler.size, yt.erisimler.size, tw.yenilemeler.has(jeton[0]), yt.yenilemeler.has(jeton[1])];
  await bekle(() => basla.length, 3000); r.k1.basladi = basla.length;
  const yeni = yedekler().filter((a) => !eskiler.has(a));
  r.k1.yeniYedek = yeni.length;
  try { r.k1.yedekte = Object.keys(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(path.dirname(A.VERI), "yedekler", yeni[0])))).dosyalar); } catch { r.k1.yedekte = []; }
  const bas = gelen.length; yedekKur({ P: { baglantilar: B } }).mesaj(ws, { tip: "yedekDurum" });
  r.k1.listede = (gelen.slice(bas).find((m) => m.tip === "yedekDurum") || { liste: [] }).liste.some((x) => yeni.includes(x.id));
  fs.rmSync(v("sifirla-bekliyor.json"), { force: true });
  // K1: Twitch hata verir, YouTube hiç cevap vermez
  r.giris2 = [await bagla("twitch", tw), await bagla("youtube", yt)];
  tw.iptalHatasi = 500; yt.iptalBekle = 60000;
  r.hata = await sifirla(25000);
  await uyu(3000); r.hata.erkenBasladi = basla.length; // uyarı okunacak kadar dursun
  await bekle(() => basla.length, 20000); r.hata.basladi = basla.length;
  const hepsi = JSON.stringify(gelen);
  r.sizinti = [...tw.verilen, ...yt.verilen].filter((j) => hepsi.includes(j)).length;
  return r;
}
// Boş port işletim sisteminden: aynı anda başka bir deneme çalışıyorsa çakışmasın
const bosPort = () => new Promise((c) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => c(p)); }); });
function sifirlamaSureci(veri, twitch, youtube) {
  const o = { arac: pathToFileURL(path.join(KOK, "araclar")).href + "/", sunucu: pathToFileURL(path.join(KOK, "sunucu")).href + "/", twitch, youtube };
  const betik = `const A = await import(${JSON.stringify(url("ayarlar.js"))}); A.ayarlarKur();
    const r = await (${sifirlamaSenaryosu.toString()})(A, ${JSON.stringify(o)}).catch((h) => ({ hata: String(h && h.stack) }));
    process.stdout.write("\\n@@" + JSON.stringify(r), () => process.exit(0));`;
  return new Promise((coz) => {
    const s = spawn(process.execPath, ["--input-type=module", "-e", betik], { cwd: path.join(KOK, "sunucu"), windowsHide: true, timeout: 150000,
      env: { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1", YONGA_SAHTE_TWITCH: `http://127.0.0.1:${twitch}`, YONGA_SAHTE_YOUTUBE: `http://127.0.0.1:${youtube}` } });
    let c = "", e = "";
    s.stdout.on("data", (d) => { c += d; }); s.stderr.on("data", (d) => { e += d; });
    s.on("close", () => { const i = c.lastIndexOf("\n@@"); try { coz(JSON.parse(c.slice(i + 3))); } catch { coz({ hata: (e || c).slice(-600) }); } });
  });
}

export async function bolum56() {
if (!calis(56)) return;
const d = deneme(56, "Verileri sıfırla platform iznini de bitirir, eksik yedekle ya da yeniden başlatılamadan sıfırlamaz; şifresiz OBS kapısında uyarır");
const g = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-sifir56-"));
try {
  const v = path.join(g, "veri"); fs.mkdirSync(v, { recursive: true });
  fs.writeFileSync(path.join(v, "ayar.json"), JSON.stringify({ port: 1, httpsPort: 2 }));
  for (const ad of ["ayarlar.json", "makrolar.json"]) fs.copyFileSync(path.join(VERI, ad), path.join(v, ad));
  const r = await sifirlamaSureci(v, await bosPort(), await bosPort()), y = (x) => JSON.stringify(x);
  const { k1 = {}, k2 = {}, k3 = {}, ham = {}, hata: h = {} } = r, hs = typeof h === "string" ? {} : h;
  const ok = (k) => !!k.c && k.c.tip === "sifirlaSonuc" && k.c.ok === true, red = (k) => !!k.c && k.c.ok === false && !!k.c.hata;
  d.kontrol("Ayrı süreçte iki sahte hesap bağlandı", !!r.giris && r.giris.every(Boolean) && !!r.giris2 && r.giris2.every(Boolean), y(r).slice(0, 600));
  d.kontrol("Program kendini yeniden başlatamıyorsa sıfırlama hazırlanmaz (işaret ve yedek yok, sade söz)", red(k3) && !k3.isaret && k3.yedek === 0, y(k3));
  d.kontrol("Yeniden başlatılamadığında hesaplar bağlı kalır", k3.tw === true && k3.yt === true, y(k3));
  d.kontrol("Okunamayan bölüm kopyalanamıyorsa da sıfırlama durur (işaret yok, eksik yedek yazılmaz, program yeniden başlamaz)", red(k2) && !k2.isaret && k2.yeniYedek === 0 && k2.basladi === 0, y(k2));
  d.kontrol("Okunamayan bölüm yüzünden durunca hesaplar bağlı kalır", k2.tw === true && k2.yt === true, y(k2));
  d.kontrol("Bozuk bölüm sıfırlamayı kilitlemez: bozuk dosya ve sağlam eski kopyası bayt bayt yedekler klasöründe, sonra sıfırlama sürer", ok(ham) && ham.isaret && ham.ayni === true && ham.basladi === 1, y(ham));
  d.kontrol("Ham kopyada sadece o bölüm var (cihaz, performans ve yayın sırrı dosyaları yok); kullanıcıya söylenir; en çok 3 ham kopya kalır", y(ham.ic) === '["makrolar.eski.json","makrolar.json"]' && !!ham.c && ham.c.hamKopya === true && ham.klasor === 3, y(ham));
  d.kontrol("Sıfırlamada bağlı hesapların izni platformda da biter (erişim ve kayıtlı yenileme jetonu ölür)", ok(k1) && y(k1.yasayan) === "[0,0,false,false]", y(k1));
  d.kontrol("Platform doğrulayınca uyarı yok; işaret konur, program yeniden başlar", ok(k1) && k1.isaret && k1.basladi === 1 && !(k1.c.izinKaldi || []).length && !k1.c.hamKopya, y(k1));
  d.kontrol("Önce yedek alınır: içinde veriler var ve Yedek listesinde", k1.yeniYedek === 1 && (k1.yedekte || []).includes("ayarlar.json") && (k1.yedekte || []).includes("makrolar.json") && k1.listede === true, y(k1));
  d.kontrol("Platform hata verince ya da cevap vermeyince sıfırlama takılmaz (15 sn içinde biter)", ok(hs) && hs.isaret && hs.sure < 15000 && hs.basladi === 1, y(hs));
  d.kontrol("İznin hangi platformlarda kaldığı söylenir ve yeniden başlamadan önce okunacak süre var", y(((hs.c || {}).izinKaldi || []).slice().sort()) === '["Twitch","YouTube"]' && hs.erkenBasladi === 0, y(hs));
  d.kontrol("Yerelde iki hesap da kesildi; jeton hiçbir mesajda yok", hs.tw === false && hs.yt === false && r.sizinti === 0, y({ hs, s: r.sizinti }));
} finally { fs.rmSync(g, { recursive: true, force: true }); }

// ---- "OBS'i bağla": WebSocket açık ama şifre istemiyor
const pc = baglan({ sifreli: false, host: "localhost" });
await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL }); await pc.bekle((m) => m.tip === "hosgeldin", 3000);
const SAHTE = path.join(VERI, "sahte-pencereler.json");
fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: [] }));
fs.mkdirSync(path.dirname(OBS_KOPYA), { recursive: true });
try {
  for (const [ad, icerik, beklenen] of [["şifre yazılı", { server_enabled: true, auth_required: false, server_password: "KendiSifrem77", server_port: 4455 }, "sifresiz"],
    ["şifre boş", { server_enabled: true, auth_required: false, server_password: "", server_port: 4455 }, "sifresiz"],
    ["şifre isteniyor", { server_enabled: true, auth_required: true, server_password: "KendiSifrem77", server_port: 4455 }, "hazir"]]) {
    const yazi = JSON.stringify(icerik); fs.writeFileSync(OBS_KOPYA, yazi);
    const c = (await istek(pc, { tip: "obsBagla" }, "obsBaglaSonuc", 5000)) || {};
    d.kontrol(`OBS kapısı açık, ${ad}: "${beklenen}" denir ve OBS'in ayarına dokunulmaz`, c.durum === beklenen && fs.readFileSync(OBS_KOPYA, "utf8") === yazi, JSON.stringify(c));
  }
} finally { fs.rmSync(SAHTE, { force: true }); fs.rmSync(OBS_KOPYA, { force: true }); }
pc.kapat();
}
