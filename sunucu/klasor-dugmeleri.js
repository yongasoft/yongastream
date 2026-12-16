// Klasörden düğme (iş kartı DK, Ek 2; karar 9.12: "Kullanıcı bir klasör oluştursun, içine kısayolları atsın; oraya attığı kısayol düğme
// olarak gelsin. Sadece program ve oyun kısayolları.")
//
// Akış: bilgisayarda bir klasör gösterilir; içindeki program/oyun kısayolları logo + ad + açacağı programın adı + onay kutusuyla
// listelenir; onaylananlar düğme listesinde kendi kategorisinde ("klasor") düğme olur (görev { tur: "klasorOgesi", hedef: <öğe kimliği> }).
// Klasöre sonradan atılan kısayol KENDİLİĞİNDEN düğme olmaz: bilgisayara "N yeni öğe var" gider, onaylanınca eklenir. Veri:
// veri/klasor-dugmeleri.json (yedeğe kendiliğinden girer): { bicim, klasor, ogeler: [{ id, dosya, ad, tur, exe, ozet }] }.
//
// Güvenlik (GUVENLIK.md "Klasörden düğme"; güvenlik incelemesi kararları isler/DK3 → arsiv/isler/DK3-…):
//   - Klasörü göstermek, listeyi okumak, öğe onaylamak/çıkarmak SADECE bilgisayardan (ws.yerel; "elle dosya/program yolu sadece
//     bilgisayardan"). Telefon (Sahip dahil) bunların hiçbirini yapamaz; telefona tam yol gitmez (sadece ad + simge + kimlik).
//   - Kabul: .lnk (hedefi yerel bir .exe), .exe, .url (sadece bilinen oyun mağazası adresleri: URL_KALIPLARI). Komut dosyaları
//     (KOMUT_UZANTILARI), hedefi komut yorumlayıcısı/sistem aracı olan (YORUMLAYICILAR: dosya adı, çözülmüş gerçek yol ve exe'nin
//     sürüm bilgisindeki asıl/iç ad; adı değiştirilmiş kopya da yakalanır), Windows klasöründeki her hedef, yönetici izni isteyen
//     (kısayoldaki "yönetici olarak çalıştır" bayrağı ya da exe'nin bildirimi), ağ yolu, bağlantı (symlink/junction) reddedilir.
//   - Argüman İZİN LİSTESİYLE denetlenir (argumanlarGecerli): her sözcük "-ad" ya da "--ad=değer" (harf, rakam, _ . -); yol, tırnak,
//     adres, dosya uzantısı, tek harfli ve adı tehlikeli bayrak (TEHLIKELI_ADLAR) yok. Şüphede ret.
//   - Onayda içerik özeti alınır (exe'nin SHA-256'sı + kısayolun hedefi/argümanı/bayrakları + kısayol dosyasının kendisi). Basılınca
//     yeniden incelenir; exe boy + değişme zamanı + değişim zamanı + dosya kimliği aynıysa özet önbellekten, değilse yeniden
//     hesaplanır. Tutmazsa düğme çalışmaz, bilgisayara "yeniden onay" gider.
//   - ÇALIŞTIRILAN ŞEY DENETLENEN ŞEYDİR: .lnk kabuğa yeniden okutulmaz; denetimden geçen exe, denetimden geçen argüman dizisiyle
//     kabuksuz başlatılır (sistem.js programBaslatOku; CreateProcess, yönetici izni penceresi açılmaz, çalışma klasörü exe'nin
//     klasörü). .url için dosya değil, denetimden geçen adres açılır (oyunAdresiAcOku). Program zaten açıksa öne getirilir.
//     Kilitli cihaz sadece kilitli sayfasındaki düğmeyi kullanır (yonetici.js kilitDenetle); şifresiz bağlantı tetikleyemez (komutlar.js).
//     Basma sıklık sınırı CİHAZ başına (yeniden bağlanmak sınırı sıfırlamaz).
//   - Kaynak sınırı: klasörden en çok EN_COK_TARAMA öğe okunur (okurken sınır), alt klasöre inilmez; inceleme öğe öğe, ana iş
//     parçacığına sıra vererek yapılır, içerik özeti akışla hesaplanır; değişiklik izleme seyreltilir (IZLE_BEKLE) ve çok sık değişen
//     klasörde izleme durur (bilgisayara "klasorIzlemeDurdu"; pencere yeniden açılınca izleme yeniden başlar).
//   - Kayda klasör yolu kullanıcı adı kısaltılarak yazılır (suzgec.js); öğe adları kayda yazılmaz, sadece sayılar.
//   - Kuru çalışmada (YONGA_KURU=1) başlatma/öne getirme Windows'a gitmez (sistem.js kuru-cagrilar.jsonl: "programBaslat" exe +
//     argüman dizisiyle); kısayol ve sürüm bilgisi okuma gerçek.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { VERI } from "./ayarlar.js";
import { kayit } from "./kayit.js";
import { wss, gonder } from "./yayin.js";
import { T, dilHatasi, hataYazisi } from "./dil.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { suz } from "./suzgec.js";
import { korumali } from "./parca.js";
import { tanimYazabilir } from "./roller.js";
import { yerelYolMu as yerelYolKurali, exeAdiGecerli, KOMUT_UZANTILARI } from "./program-yolu.js";
import { kisayolCozOku, programCozOku, exeSimgesiOku, acikProgramlariOku, programiOneAlOku, KURU, windowsAraciOku, surumBilgisiOku, yoneticiIsterOku,
  programBaslatOku, oyunAdresiAcOku } from "./sistem.js";

const TIPLER = ["klasorDurum", "klasorSec", "klasorOnayla"];
const DOSYA = path.join(VERI, "klasor-dugmeleri.json"), ESKI = path.join(VERI, "klasor-dugmeleri.eski.json");
const BICIM = 1, EN_COK_OGE = 100, EN_COK_TARAMA = 300, EN_COK_GIRDI = 2000, EN_COK_YOL = 400, EN_COK_AD = 60, EN_COK_ARG = 260;
const EN_COK_KUCUK_DOSYA = 1024 * 1024, EN_COK_EXE = 1024 * 1024 * 1024;
const SIMGE_BOY = 64, ISLEM_ARALIK = 400, IZLE_BEKLE = 2000, IZLE_PENCERE = 10000, IZLE_EN_COK = 300;
const KIMLIK = /^[A-Za-z0-9_-]{8,16}$/, OZET = /^[0-9a-f]{64}$/;
const KIRLI = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;

// Sadece bunlar düğme olur
const TURLER = { ".lnk": "lnk", ".exe": "exe", ".url": "url" };
// KOMUT_UZANTILARI (program-yolu.js) reddin sebebi "komut dosyası", diğer her şey "desteklenmeyen tür"
// Hedefi bunlardan biri olan öğe reddedilir: komut yorumlayıcıları ve argümanla her şeyi çalıştırabilen araçlar. Adın KÖKÜ (uzantısız,
// küçük harf, sondaki sürüm rakamları atılmış: python3.12 → python) karşılaştırılır; dosya adı, çözülmüş gerçek yol ve exe'nin sürüm
// bilgisindeki asıl ad (OriginalFilename) ile iç ad (InternalName) ayrı ayrı bakılır (yorumlayiciMi).
export const YORUMLAYICILAR = new Set(["cmd", "powershell", "powershell_ise", "pwsh", "wscript", "cscript", "mshta", "rundll", "regsvr", "msiexec",
  "conhost", "openconsole", "wt", "windowsterminal", "bash", "git-bash", "git", "sh", "zsh", "wsl", "wslhost", "ubuntu", "python", "pythonw", "py", "pyw",
  "node", "deno", "bun", "java", "javaw", "javaws", "perl", "ruby", "rubyw", "php", "php-cgi", "lua", "luajit", "tclsh", "wish", "explorer", "schtasks",
  "at", "certutil", "bitsadmin", "msbuild", "installutil", "regasm", "regsvcs", "forfiles", "hh", "wmic", "cmstp", "msxsl", "odbcconf", "pcalua",
  "control", "sc", "reg", "regedit", "regini", "curl", "wget", "ftp", "tftp", "ssh", "scp", "sftp", "plink", "pscp", "putty", "scriptrunner", "mmc",
  "presentationhost", "infdefaultinstall", "csc", "vbc", "jsc", "dotnet", "msdt", "ieexec", "addinprocess", "runonce", "runas", "taskkill",
  "shutdown", "netsh", "net", "bcdedit", "vssadmin", "wevtutil", "diskpart", "format", "cipher", "takeown", "icacls", "attrib", "xcopy",
  "robocopy", "mavinject", "syncappvpublishingserver", "appvlp", "dfsvc", "msconfig", "eventvwr", "fodhelper", "computerdefaults", "sdclt",
  "wusa", "pnputil", "dism", "bginfo", "cmdkey", "openwith", "pcwrun", "ftype", "assoc", "winrm", "winrs", "psexec", "paexec", "autoit",
  "autohotkey", "autohotkeyu", "nircmd", "nircmdc", "sqlcmd", "osql", "mysql", "psql", "sqlite", "adb", "fastboot", "7z", "7za", "7zg", "rar",
  "winrar", "unrar", "tar", "expand", "extrac", "makecab", "esentutl", "replace", "findstr", "print", "xwizard", "te", "tttracer", "verclsid", "wab",
  "wsreset", "rasautou", "diskshadow", "dnscmd", "register-cimprovider", "cdb", "windbg", "ntsd", "vsjitdebugger", "electron", "nw", "update"]);
// .url (İnternet kısayolu): sadece bilinen oyun mağazalarının "oyunu aç" adresleri. http(s), file:, ms-…, shell: vb. değil.
export const URL_KALIPLARI = [
  /^steam:\/\/(rungameid|run|launch)\/\d{1,12}\/?$/i,
  /^com\.epicgames\.launcher:\/\/apps\/[A-Za-z0-9%._:-]{1,200}\?action=launch(&silent=true)?$/i,
  /^uplay:\/\/launch\/\d{1,10}(\/\d{1,4})?\/?$/i,
  /^goggalaxy:\/\/openGameView\/\d{1,15}\/?$/i,
  /^battlenet:\/\/[A-Za-z0-9]{1,20}\/?$/i,
  /^origin2?:\/\/(launchgame\/[A-Za-z0-9._:-]{1,80}|game\/launch\?offerIds=[A-Za-z0-9._:,-]{1,200})$/i,
];
// Onay penceresinde .url'nin "açacağı program": mağazanın adı (marka adı; çevrilmez)
const MAGAZA_ADI = { steam: "Steam", "com.epicgames.launcher": "Epic Games", uplay: "Ubisoft Connect", goggalaxy: "GOG Galaxy", battlenet: "Battle.net", origin: "EA app", origin2: "EA app" };

// ---- Argüman: izin listesi (DK3 karar 1) ----
// Her sözcük: "-" ya da "--" + ad (en az 2 karakter) + isteğe bağlı "=değer". Değerde yol, tırnak, boşluk, adres, dosya uzantısı yok.
const ARG_SOZCUK = /^--?([A-Za-z0-9][A-Za-z0-9_.-]{1,47})(?:=([A-Za-z0-9_.-]{1,64}))?$/;
// Adında (küçük harf, "-_." atılmış) bunlardan biri geçen bayrak reddedilir: başka program/kod çalıştıran, eklenti/kitaplık yükleyen,
// uzaktan hata ayıklama açan, vekil/ağ yönlendiren, dosya/klasör/yapılandırma gösteren, korumayı kapatan bayraklar.
export const TEHLIKELI_ADLAR = ["launcher", "cmdprefix", "prefix", "cmd", "inspect", "extension", "remotedebug", "debug", "proxy", "processstart",
  "enc", "command", "exec", "eval", "require", "import", "loader", "preload", "script", "agent", "classpath", "jar", "plugin", "sandbox", "renderer",
  "utility", "gpu", "subprocess", "jsflags", "flags", "hostrules", "hostresolver", "websecurity", "fileaccess", "config", "cfg", "conf", "file",
  "path", "dir", "folder", "module", "inject", "hook", "dll", "lib", "shell", "exe", "url", "uri", "load", "dump", "output", "policy", "register",
  "install", "update", "elevat", "admin", "runas", "service", "task", "schedule", "sql", "query", "print", "start", "run", "open", "spawn", "child",
  "wrapper", "host", "server", "listen", "port", "connect", "remote", "socket", "pipe", "env", "user", "profile", "data", "cache", "temp", "log"];
const DEGER_UZANTI = /\.(exe|dll|com|bat|cmd|ps1|psm1|psd1|vbs|vbe|js|jse|mjs|cjs|wsf|wsh|hta|scr|msi|msp|cpl|reg|jar|py|pyw|sh|lnk|url|sys|drv|ocx|inf|msc|chm|lua|pl|rb|php|asar|node)(\.|$)/i;
export function argumanlarGecerli(arg) {
  const a = String(arg || "");
  if (!a.trim()) return { ok: true, argler: [] };
  if (a.length > EN_COK_ARG || /[^A-Za-z0-9_.=\- \t]/.test(a)) return { ok: false };
  const sozcukler = a.trim().split(/[ \t]+/);
  if (sozcukler.length > 16) return { ok: false };
  for (const s of sozcukler) {
    const m = ARG_SOZCUK.exec(s);
    if (!m) return { ok: false };
    const ad = m[1].toLowerCase().replace(/[-_.]/g, ""), deger = m[2] || "";
    if (ad.length < 2 || TEHLIKELI_ADLAR.some((t) => ad.includes(t))) return { ok: false };
    if (deger && (deger.includes("..") || DEGER_UZANTI.test(deger))) return { ok: false };
  }
  return { ok: true, argler: sozcukler };
}

const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
// Yerel sürücü yolu (C:\…); ağ yolu, aygıt yolu, adres değil
const yerelYolMu = (y) => yerelYolKurali(y, EN_COK_YOL); // kural program-yolu.js'te
function dosyaAdiGecerli(a) { return typeof a === "string" && a.length > 0 && a.length <= 255 && !/[\\/:*?"<>|]/.test(a) && !KIRLI.test(a) && a !== "." && a !== ".."; }
const gorunenAd = (dosya) => dosya.replace(/\.(lnk|exe|url)$/i, "").replace(/\s+/g, " ").trim().slice(0, EN_COK_AD) || "?";
// Adın kökü: küçük harf, ".mui" ve uzantı atılır; sondaki sürüm (rakam, nokta: python3.12, node18, psexec64) kök en az 3 harf
// kalıyorsa atılır (SC2.exe gibi kısa oyun adları "sc" sayılmasın)
function adKoku(x) {
  const s = String(x || "").toLowerCase().trim().replace(/\.mui$/, "").replace(/\.(exe|dll|com|bin)$/, "");
  const k = s.replace(/[\d.]+$/, "").replace(/[-_.]+$/, "");
  return k.length >= 3 ? k : s;
}
export function yorumlayiciMi(...adlar) { return adlar.some((a) => { const k = adKoku(a); return !!k && YORUMLAYICILAR.has(k); }); }
const kimlikAnahtari = (st) => [st.size, st.mtimeMs, st.ctimeMs, st.ino, st.dev].join("|");
const sira = () => new Promise((c) => setImmediate(c)); // uzun işte ana iş parçacığına sıra ver

// ---- İçerik özeti (DK3 karar 5): SHA-256, akışla (ana iş parçacığını takmaz). Boy + değişme/değişim zamanı + dosya kimliği aynıysa
// önbellekten. Değişme zamanı geri yazılsa da Windows'un değişim zamanı (ctime) değişir; o da geri yazılırsa: bilinen sınır (GUVENLIK.md).
const icerikOnbellek = new Map(); // gerçek yol (küçük harf) → { anahtar, ozet: Promise<string> }
function icerikOzeti(yol, st) {
  const a = yol.toLowerCase(), anahtar = kimlikAnahtari(st), o = icerikOnbellek.get(a);
  if (o && o.anahtar === anahtar) return o.ozet;
  const ozet = new Promise((coz, red) => {
    const h = crypto.createHash("sha256");
    fs.createReadStream(yol).on("error", red).on("data", (p) => h.update(p)).on("end", () => {
      // Okurken değiştiyse özet geçersiz
      try { if (kimlikAnahtari(fs.statSync(yol)) !== anahtar) return red(new Error("degisti")); } catch (e) { return red(e); }
      coz(h.digest("hex"));
    });
  });
  ozet.catch(() => { if (icerikOnbellek.get(a)?.ozet === ozet) icerikOnbellek.delete(a); });
  if (icerikOnbellek.size >= 500) icerikOnbellek.clear();
  icerikOnbellek.set(a, { anahtar, ozet });
  return ozet;
}

// ---- Exe denetimi (DK3 karar 2): dosya adına değil dosyanın kendisine bakar ----
// Döner: { ok: true, gercek, ad, icerik, st } ya da { ok: false, sebep }
async function exeIncele(yol) {
  if (!yerelYolMu(yol)) return { ok: false, sebep: "adres" };
  let gercek, st;
  try { gercek = fs.realpathSync.native(yol); st = fs.statSync(gercek); } catch { return { ok: false, sebep: "hedefYok" }; }
  if (!yerelYolMu(gercek)) return { ok: false, sebep: "adres" };
  if (!st.isFile()) return { ok: false, sebep: "hedefYok" };
  const ad = path.win32.basename(gercek).toLowerCase();
  if (!/\.exe$/.test(ad)) return { ok: false, sebep: KOMUT_UZANTILARI.has(path.extname(ad)) ? "komut" : "tur" };
  if (yorumlayiciMi(ad, path.win32.basename(yol))) return { ok: false, sebep: "yorumlayici" };
  if (windowsAraciOku(gercek)) return { ok: false, sebep: "sistem" }; // Windows'un kendi klasörü: program/oyun değil, araç
  const s = surumBilgisiOku(gercek);
  if (yorumlayiciMi(s.asil, s.ic)) return { ok: false, sebep: "yorumlayici" };
  if (yoneticiIsterOku(gercek)) return { ok: false, sebep: "yonetici" };
  if (st.size > EN_COK_EXE) return { ok: false, sebep: "okunamadi" };
  let icerik;
  try { icerik = await icerikOzeti(gercek, st); } catch { return { ok: false, sebep: "okunamadi" }; }
  return { ok: true, gercek, ad, icerik, st };
}

// Kısayol dosyasının başlığı (MS-SHLLINK 2.1): boy 0x4C, sınıf kimliği 00021401-0000-0000-C000-000000000046; bayraklar 0x14'te.
// RunAsUser (0x2000) = "yönetici olarak çalıştır".
const LNK_SINIF = Buffer.from("0114020000000000c000000000000046", "hex");
function lnkBasligi(b) {
  if (b.length < 0x4c || b.readUInt32LE(0) !== 0x4c || !b.subarray(4, 20).equals(LNK_SINIF)) return null;
  return { yonetici: (b.readUInt32LE(0x14) & 0x2000) !== 0 };
}

// Bir dosyayı inceler (çalıştırmaz). Döner: { ok: true, dosya, tam, tur, ad, exe, ozet, simgeYol, program, ekAyar, hedef, argler, adres }
// ya da { ok: false, dosya, ad, sebep }. sebep: "tur" | "komut" | "yorumlayici" | "arguman" | "adres" | "okunamadi" | "hedefYok" |
// "baglanti" | "sistem" | "yonetici". hedef + argler (.lnk/.exe) ya da adres (.url) BAŞLATILACAK OLANIN KENDİSİDİR (calistir).
export async function oge(klasor, dosya) {
  const ad = gorunenAd(dosya), red = (sebep) => ({ ok: false, dosya, ad, sebep });
  if (!dosyaAdiGecerli(dosya)) return red("tur");
  const uz = path.extname(dosya).toLowerCase(), tur = TURLER[uz];
  if (!tur) return red(KOMUT_UZANTILARI.has(uz) ? "komut" : "tur");
  const tam = path.win32.join(klasor, dosya);
  let st;
  try { st = fs.lstatSync(tam); } catch { return red("okunamadi"); }
  if (st.isSymbolicLink()) return red("baglanti");
  if (!st.isFile()) return red("tur");
  if (tur === "exe") {
    const e = await exeIncele(tam);
    if (!e.ok) return red(e.sebep);
    return { ok: true, dosya, tam, tur, ad, exe: e.ad, ozet: sha(["exe", e.gercek.toLowerCase(), e.icerik].join("\0")), simgeYol: e.gercek,
      program: path.win32.basename(e.gercek), ekAyar: false, hedef: e.gercek, argler: [], anahtar: kimlikAnahtari(e.st) };
  }
  if (st.size > EN_COK_KUCUK_DOSYA) return red("okunamadi");
  let icerik;
  try { icerik = fs.readFileSync(tam); } catch { return red("okunamadi"); }
  if (tur === "url") {
    const metin = icerik.toString("utf8");
    if (metin.includes("\u0000")) return red("okunamadi");
    const satirlar = metin.split(/\r?\n/).map((s) => s.trim());
    const bolum = satirlar.findIndex((s) => /^\[InternetShortcut\]$/i.test(s));
    const adresler = satirlar.filter((s) => /^URL\s*=/i.test(s));
    if (bolum < 0 || adresler.length !== 1) return red("okunamadi");
    const adres = adresler[0].replace(/^URL\s*=\s*/i, "");
    if (!URL_KALIPLARI.some((k) => k.test(adres))) return red("adres");
    const simge = (satirlar.find((s) => /^IconFile\s*=/i.test(s)) || "").replace(/^IconFile\s*=\s*/i, "");
    const sema = adres.slice(0, adres.indexOf(":")).toLowerCase();
    return { ok: true, dosya, tam, tur, ad, exe: "", ozet: sha(Buffer.concat([Buffer.from("url\0"), icerik])), simgeYol: yerelYolMu(simge) && /\.exe$/i.test(simge) ? simge : "",
      program: MAGAZA_ADI[sema] || sema, ekAyar: false, adres };
  }
  // .lnk: başlık (yönetici bayrağı) dosyadan; hedef ve argüman Windows'un kendi kısayol nesnesiyle (IShellLinkW) okunur
  const baslik = lnkBasligi(icerik);
  if (!baslik) return red("okunamadi");
  if (baslik.yonetici) return red("yonetici");
  let k;
  try { k = kisayolCozOku(tam); } catch { return red("okunamadi"); }
  const hedef = String(k.hedef || ""), arg = String(k.argumanlar || "");
  if (!hedef) return red("okunamadi"); // sanal hedef (Mağaza uygulaması gibi): neyi açtığı doğrulanamaz
  if (!yerelYolMu(hedef)) return red("adres");
  if (!/\.exe$/i.test(hedef)) return red(KOMUT_UZANTILARI.has(path.win32.extname(hedef).toLowerCase()) ? "komut" : "tur");
  if (yorumlayiciMi(path.win32.basename(hedef))) return red("yorumlayici");
  const a = argumanlarGecerli(arg);
  if (!a.ok) return red("arguman");
  const e = await exeIncele(hedef);
  if (!e.ok) return red(e.sebep);
  // Işık için programın asıl dosya adı (başlatıcıya giden kısayolda yok)
  let exe = "";
  try { const c = programCozOku(tam); exe = c && !c.baslatici && c.exe ? String(c.exe).toLowerCase() : ""; } catch { exe = ""; }
  if (exe && exe !== e.ad && exe !== path.win32.basename(hedef).toLowerCase()) exe = "";
  return { ok: true, dosya, tam, tur, ad, exe, ozet: sha(["lnk", e.gercek.toLowerCase(), a.argler.join(" "), e.icerik, sha(icerik)].join("\0")), simgeYol: e.gercek,
    program: path.win32.basename(e.gercek), ekAyar: a.argler.length > 0, ayar: a.argler.join(" "), hedef: e.gercek, argler: a.argler, anahtar: kimlikAnahtari(e.st) };
}

function oku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || o.bicim !== BICIM || typeof o.klasor !== "string" || (o.klasor && !yerelYolMu(o.klasor)) || !Array.isArray(o.ogeler) || o.ogeler.length > EN_COK_OGE) throw dilHatasi("sunucu.klasorDugmeleri.bozuk");
  const goruldu = new Set();
  const ogeler = o.ogeler.filter((x) => x && KIMLIK.test(x.id) && dosyaAdiGecerli(x.dosya) && TURLER[path.extname(x.dosya).toLowerCase()] === x.tur && OZET.test(x.ozet) &&
    typeof x.ad === "string" && x.ad.length <= EN_COK_AD && !KIRLI.test(x.ad) && typeof x.exe === "string" && x.exe.length <= 100 && (!x.exe || exeAdiGecerli(x.exe)) &&
    !goruldu.has(x.id) && !goruldu.has("d:" + x.dosya.toLowerCase()) && goruldu.add(x.id) && goruldu.add("d:" + x.dosya.toLowerCase()))
    .map((x) => ({ id: x.id, dosya: x.dosya, ad: x.ad, tur: x.tur, exe: x.exe, ozet: x.ozet }));
  return { bicim: BICIM, klasor: o.klasor, ogeler };
}

export function klasorDugmeleriKur({ P }) {
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "klasorDugmeleri", oku, geriYazi: "Klasörden düğmeler yedekten geri yüklendi", bosYazi: "klasörden düğmeler boş başlıyor" });
  let veri = dosya.veri || { bicim: BICIM, klasor: "", ogeler: [] };
  const degisen = new Set(); // basılınca özeti tutmayan öğeler (yeniden onay bekler; sadece bellekte, tarama da bulur)
  function yaz() { dosya.yaz(veri); }

  // ---- Liste (sadece bilgisayardaki sayfaya) ----
  const simgeler = new Map();
  function simge(yol) {
    if (!yol) return "";
    if (!simgeler.has(yol)) { if (simgeler.size > 300) simgeler.clear(); simgeler.set(yol, exeSimgesiOku(yol, SIMGE_BOY) || ""); }
    return simgeler.get(yol);
  }
  // Klasörün içeriği: en çok EN_COK_TARAMA dosya (okurken sınır; alt klasörlere inilmez), öğe öğe incelenir (arada sıra verilir).
  // Aynı anda tek tarama: süren taramaya yeni istek eklenir (sonuç paylaşılır).
  let surenTarama = null;
  function tara() {
    if (surenTarama) return surenTarama;
    surenTarama = (async () => {
      const klasor = veri.klasor;
      if (!klasor) return { var_: false, ogeler: [] };
      const adlar = [];
      let d;
      try { if (!fs.statSync(klasor).isDirectory()) return { var_: false, ogeler: [] }; d = fs.opendirSync(klasor); }
      catch { return { var_: false, ogeler: [] }; }
      try {
        for (let n = 0; n < EN_COK_GIRDI && adlar.length < EN_COK_TARAMA; n++) {
          const g = d.readSync();
          if (!g) break;
          if (!g.isDirectory()) adlar.push(g.name);
        }
      } catch { /* okunabildiği kadar */ } finally { try { d.closeSync(); } catch { /* kapalı */ } }
      const l = [];
      for (const a of adlar) { l.push(await oge(klasor, a)); await sira(); }
      // Tarama sürerken klasör değiştiyse sonuç bayat: boş say (çağıran yeniden ister)
      return veri.klasor === klasor ? { var_: true, ogeler: l } : { var_: false, ogeler: [] };
    })().finally(() => { surenTarama = null; });
    return surenTarama;
  }
  function durumu(i) {
    const kayitli = veri.ogeler.find((x) => x.dosya.toLowerCase() === i.dosya.toLowerCase());
    if (!i.ok) return kayitli ? "degisti" : "red";
    if (!kayitli) return "yeni";
    return kayitli.ozet === i.ozet && !degisen.has(kayitli.id) ? "onayli" : "degisti";
  }
  async function listeMesaji(ok = true, hata = "") {
    const t = await tara();
    // Klasörde artık olmayan onaylı öğe de listede görünür (çıkarılabilsin)
    const kimlik = (d) => (veri.ogeler.find((x) => x.dosya.toLowerCase() === d.toLowerCase()) || {}).id || "";
    const yok = veri.ogeler.filter((x) => !t.ogeler.some((i) => i.dosya.toLowerCase() === x.dosya.toLowerCase())).map((x) => ({ id: x.id, dosya: x.dosya, ad: x.ad, tur: x.tur, durum: "yok", sebep: "", simge: "", program: "", ekAyar: false, ayar: "" }));
    // program: açacağı programın dosya adı (yol değil) ya da mağaza adı; ekAyar/ayar: kısayolun denetimden geçmiş ek ayarı (sadece bilgisayara)
    const ogeler = t.ogeler.map((i) => ({ id: kimlik(i.dosya), dosya: i.dosya, ad: i.ad, tur: i.tur || "", durum: durumu(i), sebep: i.ok ? "" : i.sebep, simge: i.ok ? simge(i.simgeYol) : "",
      program: i.ok ? i.program || "" : "", ekAyar: !!(i.ok && i.ekAyar), ayar: i.ok && i.ayar ? i.ayar : "" }))
      .sort((a, b) => (a.durum === "red") - (b.durum === "red") || a.ad.localeCompare(b.ad, "tr"));
    return { tip: "klasorListe", ok, hata, klasor: veri.klasor, klasorAd: veri.klasor ? path.win32.basename(veri.klasor) : "", var_: t.var_, izlemeDurdu: izlemeDurdu, ogeler: ogeler.concat(yok) };
  }
  // ---- Düğmeler (bilgisayar ve tanım yazabilen cihaz: düğme listesinde gösterilir). Sadece kimlik, ad, simge, tür. ----
  function dugmeMesaji() {
    return { tip: "klasorDugmeleri", liste: veri.ogeler.map((x) => ({ id: x.id, ad: x.ad, tur: x.tur, simge: simge(simgeYollari.get(x.id + "|" + x.ozet) || "") })) };
  }
  // Simge yolu: sadece görünüş (güvenlik denetimi değil); tarama/onay sırasında dolar
  const simgeYollari = new Map();
  function simgeYoluSakla(x, i) { if (i && i.ok && i.ozet === x.ozet) { if (simgeYollari.size > 300) simgeYollari.clear(); simgeYollari.set(x.id + "|" + x.ozet, i.simgeYol || ""); } }
  const alabilir = (w) => w.yetkili && w.rol !== "ekran" && (w.yerel || tanimYazabilir(w));
  function dugmeleriGonder() { const m = dugmeMesaji(); for (const w of wss.clients) if (alabilir(w)) gonder(w, m); }
  function yerellere(m) { for (const w of wss.clients) if (w.yetkili && w.yerel) gonder(w, m); }

  // ---- "N yeni öğe var": klasör izlenir; onaysız uygun öğe ya da değişmiş öğe çıkınca bilgisayara bir kez söylenir ----
  let izleyici = null, izleZ = null, bildirilen = new Set(), izlemeDurdu = false, olaylar = [];
  async function bekleyenler() {
    const t = await tara();
    for (const i of t.ogeler) { const x = veri.ogeler.find((o) => o.dosya.toLowerCase() === i.dosya.toLowerCase()); if (x) simgeYoluSakla(x, i); }
    return t.ogeler.filter((i) => { const d = durumu(i); return d === "yeni" || (d === "degisti" && i.ok); });
  }
  const bekleyenAnahtar = (l) => new Set(l.map((i) => i.dosya.toLowerCase() + "|" + i.ozet));
  async function yeniKontrol() {
    const l = await bekleyenler(), anahtar = bekleyenAnahtar(l);
    if ([...anahtar].some((a) => !bildirilen.has(a))) yerellere({ tip: "klasorYeni", sayi: l.length });
    bildirilen = anahtar;
  }
  function izlemeyiKapat() { clearTimeout(izleZ); if (izleyici) { try { izleyici.close(); } catch { /* kapalı */ } izleyici = null; } }
  function izle() {
    izlemeyiKapat(); izlemeDurdu = false; olaylar = [];
    if (!veri.klasor) return;
    try {
      izleyici = fs.watch(veri.klasor, { persistent: false }, () => {
        // Çok sık değişen klasör (ör. indirme klasörü, derleme çıktısı): izleme durur, bilgisayara sade uyarı
        const s = Date.now(); olaylar.push(s); while (olaylar.length && s - olaylar[0] > IZLE_PENCERE) olaylar.shift();
        if (olaylar.length > IZLE_EN_COK) {
          izlemeyiKapat(); izlemeDurdu = true; olaylar = [];
          kayit.uyari("Klasörden düğme: klasör çok sık değişiyor, izleme durdu (pencere açılınca yeniden başlar)", "");
          return yerellere({ tip: "klasorIzlemeDurdu" });
        }
        clearTimeout(izleZ); izleZ = setTimeout(() => yeniKontrol().catch(korumaHatasi), IZLE_BEKLE);
      });
      izleyici.on("error", () => { try { izleyici.close(); } catch { /* kapalı */ } izleyici = null; });
    } catch { izleyici = null; }
  }
  const korumaHatasi = (h) => korumali("klasorDugmeleri", () => { throw h; })();
  izle();
  setTimeout(() => yeniKontrol().then(() => dugmeleriGonder()).catch(korumaHatasi), 3000);

  function reddet(ws, cevap) {
    if (!ws.klasorRedYazildi) { ws.klasorRedYazildi = true; kayit.uyari("Telefondan gelen klasörden düğme isteği reddedildi (sadece bilgisayar)", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`); }
    return gonder(ws, { tip: "klasorListe", ok: false, hata: T(ws, "sunucu.klasorDugmeleri.sadeceBilgisayar"), ogeler: [], ...cevap });
  }
  // Değiştiren istekler (klasör seçme, onay) sırayla işlenir: araya başka onay girmez
  let kuyruk = Promise.resolve();
  function sirayla(fn) { const p = kuyruk.then(fn, fn); kuyruk = p.catch(() => {}); return p; }
  async function mesaj(ws, m) {
    if (!TIPLER.includes(m.tip)) return;
    if (!ws.yerel) return reddet(ws, {});
    if (m.tip === "klasorDurum") {
      if (!izleyici && veri.klasor) izle(); // durmuş izleme pencere açılınca yeniden başlar
      return gonder(ws, await listeMesaji());
    }
    return sirayla(() => degistir(ws, m));
  }
  async function degistir(ws, m) {
    if (m.tip === "klasorSec") {
      const yol = typeof m.yol === "string" ? m.yol.trim().replace(/^"(.*)"$/, "$1").replace(/[\\/]+$/, "") : "";
      if (yol) {
        if (!yerelYolMu(yol + "\\")) return gonder(ws, await listeMesaji(false, T(ws, "sunucu.klasorDugmeleri.klasorGecersiz")));
        try { if (!fs.statSync(yol).isDirectory() || fs.lstatSync(yol).isSymbolicLink()) throw new Error("x"); }
        catch { return gonder(ws, await listeMesaji(false, T(ws, "sunucu.klasorDugmeleri.klasorYok"))); }
      }
      const ayni = yol.toLowerCase() === veri.klasor.toLowerCase();
      const onceki = veri;
      veri = { bicim: BICIM, klasor: yol, ogeler: ayni ? veri.ogeler : [] }; // başka klasör: eski onaylar düşer (yolları artık o klasörde değil)
      try { yaz(); } catch (h) { veri = onceki; return gonder(ws, await listeMesaji(false, T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }))); }
      kayit.bilgi("Klasörden düğme: klasör " + (yol ? "seçildi" : "bırakıldı"), suz(yol));
      degisen.clear(); simgeYollari.clear(); izle(); bildirilen = bekleyenAnahtar(await bekleyenler());
      if (!ayni) dugmeleriGonder();
      return gonder(ws, await listeMesaji());
    }
    // klasorOnayla { ekle: [dosya adı], cikar: [öğe kimliği] }: her eklenen dosya ŞİMDİ yeniden incelenir; sadece uygun olan girer
    const ekle = (Array.isArray(m.ekle) ? m.ekle : []).filter(dosyaAdiGecerli).slice(0, EN_COK_TARAMA);
    const cikar = new Set((Array.isArray(m.cikar) ? m.cikar : []).filter((x) => typeof x === "string" && KIMLIK.test(x)));
    if (!veri.klasor) return gonder(ws, await listeMesaji(false, T(ws, "sunucu.klasorDugmeleri.klasorYok")));
    const klasor = veri.klasor;
    const ogeler = veri.ogeler.filter((x) => !cikar.has(x.id));
    let eklenen = 0, reddedilen = 0;
    for (const d of ekle) {
      const i = await oge(klasor, d);
      if (!i.ok) { reddedilen++; continue; }
      const var_ = ogeler.find((x) => x.dosya.toLowerCase() === d.toLowerCase());
      if (var_) { var_.ozet = i.ozet; var_.exe = i.exe; var_.tur = i.tur; degisen.delete(var_.id); simgeYoluSakla(var_, i); } // yeniden onay: kimlik aynı
      else {
        if (ogeler.length >= EN_COK_OGE) { reddedilen++; continue; }
        const x = { id: crypto.randomBytes(9).toString("base64url"), dosya: i.dosya, ad: i.ad, tur: i.tur, exe: i.exe, ozet: i.ozet };
        ogeler.push(x); simgeYoluSakla(x, i);
      }
      eklenen++;
    }
    if (veri.klasor !== klasor) return gonder(ws, await listeMesaji(false, T(ws, "sunucu.klasorDugmeleri.klasorYok")));
    const onceki = veri;
    veri = { bicim: BICIM, klasor, ogeler };
    try { yaz(); } catch (h) { veri = onceki; return gonder(ws, await listeMesaji(false, T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }))); }
    kayit.bilgi("Klasörden düğme: onay", `${eklenen} öğe onaylandı, ${cikar.size} çıkarıldı, ${reddedilen} reddedildi`);
    bildirilen = bekleyenAnahtar(await bekleyenler());
    dugmeleriGonder();
    return gonder(ws, { ...(await listeMesaji()), eklenen, reddedilen });
  }

  // ---- Düğmeye basılınca (komutlar.js "komut" tur "klasorOgesi"; şifresiz bağlantı orada, Kilitli cihaz yonetici.js'te reddedilir) ----
  const sonBasma = new Map(); // cihaz kimliği (bilgisayar: "yerel") → zaman; sıklık sınırı cihaz başına
  async function calistir(ws, v) {
    const id = typeof v.id === "string" ? v.id : "";
    const o = KIMLIK.test(id) ? veri.ogeler.find((x) => x.id === id) : null;
    if (!o || !veri.klasor) throw dilHatasi("sunucu.klasorDugmeleri.yok");
    const s = Date.now(), cihaz = ws.yerel ? "yerel" : "c:" + String(ws.cihaz && ws.cihaz.id || ws.adres || "?");
    if (s - (sonBasma.get(cihaz) || 0) < ISLEM_ARALIK) throw dilHatasi("sunucu.klasorDugmeleri.cokSik");
    if (sonBasma.size > 200) sonBasma.clear();
    sonBasma.set(cihaz, s);
    const i = await oge(veri.klasor, o.dosya);
    if (!i.ok || i.ozet !== o.ozet) {
      if (!degisen.has(o.id)) {
        degisen.add(o.id);
        kayit.uyari("Klasörden düğme: onaydan sonra değişen kısayol çalıştırılmadı (yeniden onay bekliyor)", i.ok ? "hedef/argüman/içerik değişti" : "sebep: " + i.sebep);
        yeniKontrol().catch(korumaHatasi);
      }
      throw dilHatasi("sunucu.klasorDugmeleri.yenidenOnay");
    }
    // Program zaten açıksa öne getirilir (Başlat listesindeki gibi)
    if (i.exe) {
      let acik = false;
      try { acik = acikProgramlariOku({ baslikYok: true }).some((p) => String(p.exe || "").toLowerCase() === i.exe); } catch { acik = false; }
      if (acik) {
        let d; try { d = programiOneAlOku(i.exe); } catch { d = ""; }
        if (d === "tamam" || (d === undefined && KURU)) return { one: true };
      }
    }
    // Denetlenen şey başlatılır: .url → denetimden geçmiş adres; .lnk/.exe → denetimden geçmiş exe + argüman dizisi, kabuksuz.
    // Denetim ile başlatma arasında exe değiştiyse (boy/zaman/dosya kimliği) başlatılmaz.
    if (i.tur === "url") { oyunAdresiAcOku(i.adres); return { acildi: true }; }
    let st; try { st = fs.statSync(i.hedef); } catch { st = null; }
    if (!st || kimlikAnahtari(st) !== i.anahtar) throw dilHatasi("sunucu.klasorDugmeleri.yenidenOnay");
    await programBaslatOku(i.hedef, i.argler);
    return { acildi: true };
  }

  function cihazGirdi(ws) {
    if (alabilir(ws)) gonder(ws, dugmeMesaji());
    if (ws.yerel && bildirilen.size) gonder(ws, { tip: "klasorYeni", sayi: bildirilen.size });
    if (ws.yerel && izlemeDurdu) gonder(ws, { tip: "klasorIzlemeDurdu" });
  }
  // Program ışığı (program-isigi.js): [[öğe kimliği, programın dosya adı]]
  const programlar = () => veri.ogeler.filter((x) => x.exe).map((x) => [x.id, x.exe]);
  return { TIPLER, mesaj, calistir, cihazGirdi, programlar };
}
