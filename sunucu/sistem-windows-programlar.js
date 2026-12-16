// yongastream · sistem-windows-programlar.js · Programlar: öndeki program, açık programlar ve pencereleri, program kapatma, kısayol (.lnk) çözme, kurulu programlar, kurulu tarayıcılar.
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import fs from "node:fs";
import koffi from "koffi";
import { dilHatasi } from "./dil.js";
import { CloseHandle, CoCreateInstance, F, OpenProcess, QueryFullProcessImageNameW, birak, cagir, comBaslat, guid, hr, kernel32, nesneAl, user32 } from "./sistem-windows-ortak.js";

// =====================================================================
// ÖNDEKİ PROGRAM, AÇIK PROGRAMLAR, KURULU PROGRAMLAR (aşama 4: program bağlama)
// Program DOSYA ADIYLA tanınır (photoshop.exe; küçük harf): güncellenince ya da başka klasöre kurulunca bağlantı kopmaz.
// Pencere başlığı sadece "başlıkta şu kelime" şartı ve bilgisayardaki seçme listesi için okunur; kayda yazılmaz, telefona gitmez
// (bu kural çağıran tarafta, programlar.js ve makro.js'te uygulanır; burası sadece okur).
// Windows'tan geri çağrı alınmaz: pencereler GetTopWindow/GetWindow ile sırayla gezilir, öndeki pencere yoklamayla okunur.
// Yönetici olarak çalışan program: süreç adı çoğu zaman yine okunur (QUERY_LIMITED izni); yönetici olup olmadığı sürecin
// erişim anahtarından okunur. Hiç açılamayan süreç de "yönetici" sayılır (Windows o pencereye tuş göndermemize izin vermez).
// Bu programın kendisi yönetici olarak çalışıyorsa hiçbir pencere "yönetici" sayılmaz (o zaman tuşlar gider).
// =====================================================================
const advapi32 = koffi.load("advapi32.dll");
const GetForegroundWindow = user32.func("void * __stdcall GetForegroundWindow()");
const GetWindowThreadProcessId = user32.func("uint32 __stdcall GetWindowThreadProcessId(void *p, _Out_ uint32 *pid)");
const GetWindowTextW = user32.func("int __stdcall GetWindowTextW(void *p, void *yazi, int boyut)");
const GetWindowTextLengthW = user32.func("int __stdcall GetWindowTextLengthW(void *p)");
const IsWindowVisible = user32.func("int __stdcall IsWindowVisible(void *p)");
const GetTopWindow = user32.func("void * __stdcall GetTopWindow(void *p)");
const GetWindow = user32.func("void * __stdcall GetWindow(void *p, uint32 komut)");
const GetWindowLongPtrW = user32.func("intptr_t __stdcall GetWindowLongPtrW(void *p, int sira)");
const FindWindowExW = user32.func("void * __stdcall FindWindowExW(void *ust, void *sonra, const char16_t *sinif, const char16_t *ad)");
const GetCurrentProcess = kernel32.func("void * __stdcall GetCurrentProcess()");
const OpenProcessToken = advapi32.func("int __stdcall OpenProcessToken(void *h, uint32 erisim, _Out_ void **anahtar)");
const GetTokenInformation = advapi32.func("int __stdcall GetTokenInformation(void *anahtar, int sinif, _Out_ uint32 *bilgi, uint32 boyut, _Out_ uint32 *donen)");
const RegOpenKeyExW = advapi32.func("int32 __stdcall RegOpenKeyExW(intptr_t kok, const char16_t *alt, uint32 sec, uint32 erisim, _Out_ intptr_t *sonuc)");
const RegEnumKeyExW = advapi32.func("int32 __stdcall RegEnumKeyExW(intptr_t k, uint32 i, void *ad, _Inout_ uint32 *uzunluk, void *a, void *b, void *c, void *d)");
const RegGetValueW = advapi32.func("int32 __stdcall RegGetValueW(intptr_t k, const char16_t *alt, const char16_t *deger, uint32 bayrak, void *tur, void *veri, _Inout_ uint32 *boyut)");
const RegCloseKey = advapi32.func("int32 __stdcall RegCloseKey(intptr_t k)");
let DwmGetWindowAttribute = null;
try { DwmGetWindowAttribute = koffi.load("dwmapi.dll").func("int32 __stdcall DwmGetWindowAttribute(void *p, uint32 ozellik, _Out_ uint32 *deger, uint32 boyut)"); } catch { /* yoksa gizli pencere süzülmez */ }

const TOKEN_QUERY = 0x8, TokenElevation = 20, GW_HWNDNEXT = 2, GW_OWNER = 4, GWL_EXSTYLE = -20, WS_EX_TOOLWINDOW = 0x80, DWMWA_CLOAKED = 14;

function anahtarYonetici(h) { // h: süreç tutamağı. true/false; okunamazsa null
  const t = [null];
  if (!OpenProcessToken(h, TOKEN_QUERY, t) || !t[0]) return null;
  try {
    const e = [0], n = [0];
    return GetTokenInformation(t[0], TokenElevation, e, 4, n) ? !!e[0] : null;
  } finally { CloseHandle(t[0]); }
}
let kendimYonetici = false;
try { kendimYonetici = !!anahtarYonetici(GetCurrentProcess()); } catch { /* sıradan kullanıcı sayılır */ }

// Süreç kimliğinden: dosya adı (küçük harf), tam yolu ve yönetici olup olmadığı
function surecBilgisi(pid) {
  if (!pid) return { exe: "", yol: "", yonetici: false };
  const h = OpenProcess(0x1000, 0, pid); // PROCESS_QUERY_LIMITED_INFORMATION
  if (!h) return { exe: "", yol: "", yonetici: !kendimYonetici };
  try {
    const b = Buffer.alloc(2080), n = [1040];
    const yol = QueryFullProcessImageNameW(h, 0, b, n) ? b.toString("utf16le", 0, n[0] * 2) : "";
    let yon = null;
    try { yon = anahtarYonetici(h); } catch { /* okunamadı */ }
    return { exe: yol.slice(yol.lastIndexOf("\\") + 1).toLowerCase(), yol, yonetici: !kendimYonetici && yon !== false };
  } finally { CloseHandle(h); }
}
function pencerePid(p) { const pid = [0]; GetWindowThreadProcessId(p, pid); return pid[0]; }
function pencereBasligi(p) {
  const n = GetWindowTextLengthW(p);
  if (n <= 0) return "";
  const b = Buffer.alloc(Math.min(n + 1, 512) * 2);
  const k = GetWindowTextW(p, b, b.length / 2);
  return k > 0 ? b.toString("utf16le", 0, k * 2) : "";
}
// Mağaza uygulamalarının penceresi ApplicationFrameHost.exe'ye aittir; asıl uygulama içindeki CoreWindow'dadır
// UWP (Mağaza) uygulamaları ApplicationFrameHost penceresi içinde durur; uygulama küçültülünce/askıya alınınca iç pencere (CoreWindow)
// bir süre bulunamaz. Son bulunan uygulama süreci pencere başına hatırlanır (açık programlar listesi "Application Frame Host"a dönüp
// titremesin); süreç artık yoksa unutulur.
const UWP_SUREC = new Map(); // pencere adresi → pid
function pencereSureci(p) {
  let pid = pencerePid(p), s = surecBilgisi(pid);
  if (s.exe === "applicationframehost.exe") {
    const anahtar = String(koffi.address(p));
    const c = FindWindowExW(p, null, "Windows.UI.Core.CoreWindow", null);
    let pid2 = c ? pencerePid(c) : 0;
    if (!pid2 || pid2 === pid) pid2 = UWP_SUREC.get(anahtar) || 0;
    if (pid2 && pid2 !== pid) {
      const s2 = surecBilgisi(pid2);
      if (s2.exe && s2.exe !== "applicationframehost.exe") {
        pid = pid2; s = s2;
        if (UWP_SUREC.size > 200) UWP_SUREC.clear();
        UWP_SUREC.set(anahtar, pid2);
      } else UWP_SUREC.delete(anahtar);
    }
  }
  return { pid, ...s };
}

// Öndeki program: { exe, yol, yonetici, baslik, pid }. Öndeki pencere yoksa exe boş.
export function ondekiProgram() {
  const p = GetForegroundWindow();
  if (!p) return { exe: "", yol: "", yonetici: false, baslik: "", pid: 0 };
  const s = pencereSureci(p);
  return { exe: s.exe, yol: s.yol, yonetici: s.yonetici, baslik: pencereBasligi(p), pid: s.pid };
}
// Öndeki programın sadece dosya adı (program ışığı, DK Ek 1): pencere başlığı hiç okunmaz. Öndeki pencere yoksa "".
export function ondekiExe() {
  const p = GetForegroundWindow();
  return p ? pencereSureci(p).exe || "" : "";
}

// Öndeki pencerenin tanıtıcı numarası (yazı; alt 32 bit, Windows tanıtıcıları o kadardır). Başlık okunmaz. Test botu kendi deneme
// penceresinin önde olduğunu bununla yoklar (süreç numarası yetmez: programın ana penceresi de aynı süreçtedir). Yoksa "".
export function ondekiPencereNo() {
  const p = GetForegroundWindow();
  return p ? String(koffi.address(p) & 0xFFFFFFFFn) : "";
}
// Verilen süreç numarasının görünen bir penceresi var mı (başlık okunmaz)
export function surecPenceresiVar(pid) {
  let var_ = false;
  gorunurPencereler((p, s) => { if (s.pid === pid) var_ = true; });
  return var_;
}

// Şu an açık (görev çubuğunda görünen) programlar: [{ exe, yol, baslik, yonetici, pid, pencere }], dosya adına göre tekil.
// Aynı programın birden çok penceresi varsa en üstteki (en son kullanılan) alınır. o.baslikYok: pencere başlığı hiç okunmaz
// (program geçişi, aşama 4d). pencere: Windows pencere tanıtıcısı; sadece sunucu içinde kalır, telefona gitmez.
export function acikProgramlar(o) {
  const baslikYok = !!(o && o.baslikYok);
  const goruldu = new Map();
  gorunurPencereler((p, s) => {
    if (s.exe && !goruldu.has(s.exe)) goruldu.set(s.exe, { exe: s.exe, yol: s.yol, baslik: baslikYok ? "" : pencereBasligi(p), yonetici: s.yonetici, pid: s.pid, pencere: p });
  });
  return [...goruldu.values()].sort((a, b) => a.exe.localeCompare(b.exe));
}
// Görev çubuğunda görünen her pencere için fn(pencere, süreç), üstten alta (en son kullanılan önce). Başlık okunmaz.
function gorunurPencereler(fn) {
  let p = GetTopWindow(null), n = 0;
  while (p && n++ < 4000) {
    try {
      if (IsWindowVisible(p) && !GetWindow(p, GW_OWNER) && GetWindowTextLengthW(p) > 0 &&
          !(Number(GetWindowLongPtrW(p, GWL_EXSTYLE)) & WS_EX_TOOLWINDOW)) {
        const gizli = [0];
        if (!(DwmGetWindowAttribute && DwmGetWindowAttribute(p, DWMWA_CLOAKED, gizli, 4) >= 0 && gizli[0])) fn(p, pencereSureci(p));
      }
    } catch { /* bu pencere atlanır */ }
    p = GetWindow(p, GW_HWNDNEXT);
  }
}
// Bir programın görünen bütün pencereleri: tanıtıcı adresleri (yazı olarak; sadece sunucu içinde, "yeni pencere hangisi" için)
export function programPencereleri(exe) {
  const l = [];
  gorunurPencereler((p, s) => { if (s.exe === exe) l.push(String(koffi.address(p))); });
  return l;
}
// Programı kapat (otomasyon adımı): görünen pencerelerine "kapat" iletisi (WM_CLOSE) gider; pencerenin X düğmesine basmak gibidir,
// program kaydedilmemiş iş için soru sorabilir. Süreç zorla sonlandırılmaz. Dönen: kaç pencereye gönderildi (0: açık penceresi yok).
const PostMessageW = user32.func("int __stdcall PostMessageW(void *p, uint32 ileti, uintptr_t w, intptr_t l)");
const WM_CLOSE = 0x0010;
export function programKapat(exe) {
  const l = [];
  gorunurPencereler((p, s) => { if (s.exe === exe) l.push(p); });
  let n = 0;
  for (const p of l) { try { if (PostMessageW(p, WM_CLOSE, 0, 0)) n++; } catch { /* atlanır */ } }
  return n;
}

// ---- Kısayol (.lnk) çözme: Windows'un kendi IShellLinkW nesnesiyle ----
const CLSID_ShellLink = guid("00021401-0000-0000-C000-000000000046");
const IID_IShellLinkW = guid("000214F9-0000-0000-C000-000000000046");
const IID_IPersistFile = guid("0000010B-0000-0000-C000-000000000046");
const F_LINK = {
  Yol: koffi.proto("int32 __stdcall YS_LinkGetPath(void *o, void *yol, int boyut, void *bul, uint32 bayrak)"),
  Arg: koffi.proto("int32 __stdcall YS_LinkGetArguments(void *o, void *arg, int boyut)"),
  Simge: koffi.proto("int32 __stdcall YS_LinkGetIconLocation(void *o, void *yol, int boyut, _Out_ int *sira)"),
  Yukle: koffi.proto("int32 __stdcall YS_PersistLoad(void *o, const char16_t *dosya, uint32 mod)"),
};
const yaziBuf = (x) => { const s = x.toString("utf16le"); const i = s.indexOf("\0"); return i < 0 ? s : s.slice(0, i); };
// { hedef: tam yol ("" olabilir: Mağaza uygulaması gibi sanal hedef), argumanlar, simge: { yol, sira } }
// simge: kısayolun kendi simge yeri (yazıldığı gibi; boş olabilir). Sadece simge okumak için (sistem-windows-surecler.js exeSimgesi).
export function kisayolCoz(dosya) {
  comBaslat();
  const c = [null];
  hr(CoCreateInstance(CLSID_ShellLink, null, 1, IID_IShellLinkW, c), "Kısayol okunamadı");
  let pf = null;
  try {
    pf = nesneAl(c[0], 0, F.QI, "Kısayol okunamadı", IID_IPersistFile);
    hr(cagir(pf, 5, F_LINK.Yukle, String(dosya), 0), "Kısayol okunamadı");
    const b = Buffer.alloc(2080), a = Buffer.alloc(2080);
    const hedef = cagir(c[0], 3, F_LINK.Yol, b, 1040, null, 0) === 0 ? yaziBuf(b) : "";
    const argumanlar = cagir(c[0], 10, F_LINK.Arg, a, 1040) === 0 ? yaziBuf(a) : "";
    const sb = Buffer.alloc(2080), sira = [0];
    const simge = { yol: cagir(c[0], 16, F_LINK.Simge, sb, 1040, sira) === 0 ? yaziBuf(sb) : "", sira: sira[0] | 0 };
    return { hedef, argumanlar, simge };
  } finally { birak(pf); birak(c[0]); }
}

// Kısayol bir başlatıcıya gidiyorsa asıl program bilinemez (Steam, Epic oyunları gibi): kullanıcıya "Yakala ile tanıtın" denir
const BASLATICILAR = new Set(["steam.exe", "epicgameslauncher.exe", "battle.net.exe", "battle.net launcher.exe", "upc.exe", "ubisoftconnect.exe",
  "eadesktop.exe", "origin.exe", "galaxyclient.exe", "riotclientservices.exe", "explorer.exe", "cmd.exe", "powershell.exe", "pwsh.exe",
  "wscript.exe", "cscript.exe", "rundll32.exe", "msiexec.exe", "conhost.exe", "wt.exe"]);
const exeAdi = (yol) => String(yol).slice(String(yol).lastIndexOf("\\") + 1).toLowerCase();
const adiAl = (yol) => String(yol).slice(String(yol).lastIndexOf("\\") + 1).replace(/\.(lnk|exe|url)$/i, "");
// Sürükle-bırak ya da dosya seçme ile gelen yol → { exe, yol, ad } ya da { baslatici: true, ad }
export function programCoz(yol) {
  const s = String(yol || "");
  if (/\.exe$/i.test(s)) return { exe: exeAdi(s), yol: s, ad: adiAl(s) };
  if (/\.url$/i.test(s)) return { baslatici: true, ad: adiAl(s) };
  if (!/\.lnk$/i.test(s)) throw dilHatasi("sunucu.sistemWindows.buBirProgramYa");
  const k = kisayolCoz(s);
  if (!/\.exe$/i.test(k.hedef)) return { baslatici: true, ad: adiAl(s) };
  const exe = exeAdi(k.hedef);
  // Discord, Slack gibi programlar Update.exe ile açılır; asıl program adı kısayolun içinde yazar
  const sq = exe === "update.exe" && /--processStart\s+"?([^"\s]+\.exe)/i.exec(k.argumanlar);
  if (sq) return { exe: sq[1].toLowerCase(), yol: "", ad: adiAl(s) };
  if (BASLATICILAR.has(exe)) return { baslatici: true, ad: adiAl(s) };
  return { exe, yol: k.hedef, ad: adiAl(s) };
}

// ---- Kurulu programlar: Başlat menüsü kısayolları + Windows kaydı (Uninstall) + Mağaza uygulamaları ----
// Aşama 4b (program açma düğmesinde listeden seçme) de bunu kullanır. Tarama birkaç yüz dosya okur; sonuç 5 dakika saklanır.
const HKLM = -2147483646, HKCU = -2147483647; // 0x80000002, 0x80000001 (64 bitte işaretli genişletilir)
const KEY_READ = 0x20019, KEY_WOW64_64KEY = 0x0100, RRF_RT_REG_SZ = 0x2, RRF_RT_DWORD = 0x18;
function anahtarAc(kok, yol) { const k = [0]; return RegOpenKeyExW(kok, yol, 0, KEY_READ | KEY_WOW64_64KEY, k) === 0 ? k[0] : null; }
function altAnahtarlar(k, enCok) {
  const l = [], b = Buffer.alloc(512);
  for (let i = 0; i < enCok; i++) {
    const n = [256];
    const s = RegEnumKeyExW(k, i, b, n, null, null, null, null);
    if (s === 259) break; // ERROR_NO_MORE_ITEMS
    if (s === 0) l.push(b.toString("utf16le", 0, n[0] * 2));
  }
  return l;
}
function yaziDegeri(k, alt, ad) {
  const b = Buffer.alloc(4096), n = [4096];
  return RegGetValueW(k, alt, ad, RRF_RT_REG_SZ, null, b, n) === 0 ? yaziBuf(b.subarray(0, n[0])) : "";
}
function sayiDegeri(k, alt, ad) { const b = Buffer.alloc(8), n = [8]; return RegGetValueW(k, alt, ad, RRF_RT_DWORD, null, b, n) === 0 ? b.readUInt32LE(0) : 0; }
const KALDIRICI = /unins|^(setup|install|installer|update|updater|helper)\.exe$/i;

// Kaynaklar üreteçtir (function*): her dosya/klasörden sonra "yield" ile durulabilir. kuruluProgramlar sonuna kadar tek seferde
// yürütür; kuruluProgramlarArkada dilim dilim (araya sunucunun ve pencerenin öbür işleri girer: tarama programı dondurmaz, Z9 A1).
function* baslatMenusu(ekle) {
  const kokler = [process.env.ProgramData && process.env.ProgramData + "\\Microsoft\\Windows\\Start Menu\\Programs",
    process.env.APPDATA && process.env.APPDATA + "\\Microsoft\\Windows\\Start Menu\\Programs"].filter(Boolean);
  let sayi = 0;
  const gez = function* (k, derin) {
    let ogeler = [];
    try { ogeler = fs.readdirSync(k, { withFileTypes: true }); } catch { return; }
    yield;
    for (const o of ogeler) {
      if (sayi > 1500) return;
      const y = k + "\\" + o.name;
      if (o.isDirectory()) { if (derin < 4) yield* gez(y, derin + 1); continue; }
      if (!/\.lnk$/i.test(o.name)) continue;
      sayi++;
      try {
        const c = programCoz(y);
        // acYol: program açma düğmesi için kısayolun kendisi (argümanları ve çalışma klasörüyle açılır; Update.exe'li programlar da)
        if (c.exe && !KALDIRICI.test(c.exe) && !/\\Windows\\Installer\\/i.test(c.yol || "")) ekle(c.ad, c.exe, c.yol, y);
      } catch { /* okunamayan kısayol atlanır */ }
      yield;
    }
  };
  for (const k of kokler) yield* gez(k, 0);
}
function* windowsKaydi(ekle) {
  for (const [kok, yol] of [[HKLM, "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall"], [HKLM, "SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall"],
    [HKCU, "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall"]]) {
    const k = anahtarAc(kok, yol); if (k == null) continue;
    try {
      for (const alt of altAnahtarlar(k, 2000)) {
        try {
          const ad = yaziDegeri(k, alt, "DisplayName");
          if (!ad || sayiDegeri(k, alt, "SystemComponent") === 1 || yaziDegeri(k, alt, "ParentKeyName")) continue;
          const simge = yaziDegeri(k, alt, "DisplayIcon").replace(/^"([^"]*)".*$/, "$1").replace(/,\s*-?\d+$/, "").trim();
          if (!/\.exe$/i.test(simge) || KALDIRICI.test(exeAdi(simge))) continue;
          ekle(ad, exeAdi(simge), simge, simge);
        } catch { /* atlanır */ }
        yield;
      }
    } finally { RegCloseKey(k); }
  }
}
function* magazaUygulamalari(ekle) {
  const k = anahtarAc(HKCU, "Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\Repository\\Packages");
  if (k == null) return;
  try {
    for (const paket of altAnahtarlar(k, 1500)) {
      try {
        const kok = yaziDegeri(k, paket, "PackageRootFolder");
        if (!kok || /\\SystemApps\\/i.test(kok)) continue; // Windows'un kendi parçaları
        let xml = "";
        try { xml = fs.readFileSync(kok + "\\AppxManifest.xml", "utf8"); } catch { continue; }
        const e = /<Application\b[^>]*\bExecutable="([^"]+\.exe)"/i.exec(xml);
        if (!e || /AppListEntry="none"/i.test(xml)) continue; // çerçeve paketi ya da Başlat'ta görünmeyen parça
        let ad = (/<DisplayName>([^<]+)<\/DisplayName>/i.exec(xml) || [])[1] || "";
        if (!ad || /^ms-resource:/i.test(ad)) { const r = yaziDegeri(k, paket, "DisplayName"); ad = r && !/^@\{|^ms-resource:/i.test(r) ? r : paket.split("_")[0].replace(/^[^.]*\./, ""); }
        // Mağaza uygulamasının exe'si doğrudan açılamaz (WindowsApps klasörü kilitli): acYol boş, açma listesinde seçilemez
        ekle(ad, exeAdi(e[1]), kok + "\\" + e[1].replace(/\//g, "\\"), "");
      } catch { /* atlanır */ }
      yield;
    }
  } finally { RegCloseKey(k); }
}
// Oyun kütüphaneleri (O14): Başlat menüsüne kısayol koymayan oyunlar. Steam: kütüphane klasörleri (libraryfolders.vdf) →
// appmanifest_*.acf (ad, klasör); oyunun exe'si klasörde en büyük asıl exe (yardımcı/kurulum/hile koruma exe'leri sayılmaz).
// Epic: Manifests\*.item (ad, klasör, başlatılan exe). Hepsi salt okuma; bulunamayan kütüphane sessizce atlanır.
const OYUN_YARDIMCI = /unins|crash|report|redist|setup|install|dxsetup|directx|anticheat|battleye|be_?service|prereq|helper|update|launcherpatcher|cef|vc_?redist|dotnet|physx|eac_|watchdog|restarter|vconsole|console|server|dedicated|editor|benchmark|modding|sdk|tool|companion|artbook|soundtrack/i;
const sadeAd = (s) => String(s || "").toLowerCase().replace(/(-win64-shipping|-win32-shipping|_x64|x64|_dx1[12])/g, "").replace(/[^a-z0-9]+/g, "");
// Oyunun asıl exe'si: adı oyunun adına ya da klasörüne benzeyen önce, sonra en büyük
function* oyunExesi(klasor, oyunAdi) {
  let en = null, sayi = 0;
  const kl = sadeAd(klasor.slice(klasor.lastIndexOf("\\") + 1)), oa = sadeAd(oyunAdi);
  const puan = (dosya, b) => {
    const e = sadeAd(dosya.replace(/\.exe$/i, ""));
    const benzer = e.length >= 3 && (kl.includes(e) || oa.includes(e) || (kl.length >= 6 && e.includes(kl.slice(0, 6))) || (oa.length >= 6 && e.includes(oa.slice(0, 6))));
    return (benzer ? 1e12 : 0) + b;
  };
  const gez = function* (k, derin) {
    let ogeler = [];
    try { ogeler = fs.readdirSync(k, { withFileTypes: true }); } catch { return; }
    yield;
    for (const o of ogeler) {
      if (++sayi > 3000) return;
      const y = k + "\\" + o.name;
      if (o.isDirectory() && !o.isSymbolicLink()) { if (derin < 3 && !/^(_commonredist|redist|redistributables?|directx|support|engine\\extras)$/i.test(o.name)) yield* gez(y, derin + 1); continue; }
      if (!o.isFile() || !/\.exe$/i.test(o.name) || OYUN_YARDIMCI.test(o.name)) continue;
      try { const b = puan(o.name, fs.statSync(y).size); if (!en || b > en.b) en = { y, b }; } catch { /* atlanır */ }
    }
  };
  yield* gez(klasor, 0);
  return en ? en.y : "";
}
function* oyunKutuphaneleri(ekle) {
  // Steam
  try {
    const kok = anahtarAc(HKCU, "Software\\Valve\\Steam");
    let steam = "";
    if (kok != null) { try { steam = yaziDegeri(kok, null, "SteamPath").replace(/\//g, "\\"); } finally { RegCloseKey(kok); } }
    if (steam) {
      const kutuphaneler = new Set([steam]);
      try {
        const vdf = fs.readFileSync(steam + "\\steamapps\\libraryfolders.vdf", "utf8");
        for (const m of vdf.matchAll(/"path"\s+"([^"]+)"/g)) kutuphaneler.add(m[1].replace(/\\\\/g, "\\"));
      } catch { /* sadece ana klasör */ }
      for (const kut of [...kutuphaneler].slice(0, 20)) {
        let dosyalar = [];
        try { dosyalar = fs.readdirSync(kut + "\\steamapps").filter((d) => /^appmanifest_\d+\.acf$/i.test(d)).slice(0, 1000); } catch { continue; }
        for (const d of dosyalar) {
          try {
            const acf = fs.readFileSync(kut + "\\steamapps\\" + d, "utf8");
            const ad = (/"name"\s+"([^"]+)"/.exec(acf) || [])[1], klasor = (/"installdir"\s+"([^"]+)"/.exec(acf) || [])[1];
            if (!ad || !klasor || /redistributable|steamworks common|proton|steam linux runtime/i.test(ad)) continue;
            const exe = yield* oyunExesi(kut + "\\steamapps\\common\\" + klasor, ad);
            if (exe) ekle(ad, exeAdi(exe), exe, exe, true);
          } catch { /* atlanır */ }
          yield;
        }
      }
    }
  } catch { /* Steam yok */ }
  // Epic
  try {
    const k = (process.env.ProgramData || "C:\\ProgramData") + "\\Epic\\EpicGamesLauncher\\Data\\Manifests";
    for (const d of fs.readdirSync(k).filter((x) => /\.item$/i.test(x)).slice(0, 1000)) {
      try {
        const j = JSON.parse(fs.readFileSync(k + "\\" + d, "utf8"));
        if (!j || j.bIsIncompleteInstall || typeof j.DisplayName !== "string" || typeof j.InstallLocation !== "string" || typeof j.LaunchExecutable !== "string") continue;
        const exe = (j.InstallLocation + "\\" + j.LaunchExecutable).replace(/\//g, "\\");
        if (/\.exe$/i.test(exe) && fs.existsSync(exe)) ekle(j.DisplayName, exeAdi(exe), exe, exe, true);
      } catch { /* atlanır */ }
      yield;
    }
  } catch { /* Epic yok */ }
}
let kuruluOnbellek = null, kuruluZaman = 0, kuruluSuren = null;
// [{ ad, exe, yol, acYol }] dosya adına göre tekil, ada göre sıralı. Bir kaynak okunamazsa diğerleri yine gelir.
// acYol (aşama 4b): "Aç" işleminde kullanılacak yol (Başlat menüsü kısayolu ya da exe); boşsa o program buradan açılamaz.
function* kuruluTara() {
  const l = new Map();
  // oyun: oyun kütüphanesinden geldi (aynı exe Başlat menüsünde de varsa işaret yine konur)
  const ekle = (ad, exe, yol, acYol, oyun) => {
    ad = String(ad || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
    if (oyun && l.has(exe)) { l.get(exe).oyun = true; return; }
    if (!exe || !ad || l.has(exe) || l.size >= 2000) return;
    acYol = String(acYol || "");
    if (acYol.length > 400 || /[\u0000-\u001f<>|"*?]/.test(acYol)) acYol = "";
    l.set(exe, { ad, exe, yol: String(yol || "").slice(0, 400), acYol, ...(oyun ? { oyun: true } : {}) });
  };
  for (const kaynak of [baslatMenusu, windowsKaydi, magazaUygulamalari, oyunKutuphaneleri]) { try { yield* kaynak(ekle); } catch { /* bu kaynak atlanır */ } }
  return [...l.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
}
function onbellegeYaz(l) { kuruluOnbellek = l; kuruluZaman = Date.now(); return l; }
export function kuruluProgramlar(yenile) {
  if (!yenile && kuruluOnbellek && Date.now() - kuruluZaman < 5 * 60 * 1000) return kuruluOnbellek;
  const g = kuruluTara();
  let r;
  do r = g.next(); while (!r.done);
  return onbellegeYaz(r.value);
}
// Aynı tarama, sunucuyu ve programın penceresini kilitlemeden (Z9 A1: soğuk diskte yüzlerce kısayol ve oyun klasörü saniyeler sürüyordu,
// pencere "Yanıt vermiyor" oluyordu): en çok DILIM_MS çalışır, araya öbür işler girer. Promise → aynı liste. yenile yoksa son tarama
// (süresi dolmuş olsa da) hemen döner: liste hazır olanı gösterir, yeniden tarama sadece istenince. Süren tarama varsa ona katılır.
const DILIM_MS = 12;
export function kuruluProgramlarArkada(yenile) {
  if (!yenile && kuruluOnbellek) return Promise.resolve(kuruluOnbellek);
  if (kuruluSuren) return kuruluSuren;
  kuruluSuren = new Promise((tamam) => {
    const g = kuruluTara();
    const adim = () => {
      let r = { done: false };
      try {
        const bas = performance.now();
        do r = g.next(); while (!r.done && performance.now() - bas < DILIM_MS);
      } catch { r = { done: true, value: kuruluOnbellek || [] }; }
      if (!r.done) return void setImmediate(adim);
      kuruluSuren = null;
      tamam(onbellegeYaz(r.value));
    };
    setImmediate(adim);
  });
  return kuruluSuren;
}

// ---- Kurulu tarayıcılar (aşama 4b: siteyi seçilen tarayıcıda açma) ----
// Windows'un kurulu tarayıcı kaydı: HKCU / HKLM \SOFTWARE\Clients\StartMenuInternet\<kimlik>\shell\open\command.
// Makroda sadece KİMLİK (kayıt anahtarının adı: "Google Chrome", "OperaStable"…) saklanır; programın yolu her açılışta
// kayıttan yeniden okunur. Komuttaki ek parametreler kullanılmaz, sadece exe alınır.
const TARAYICI_KIMLIK = /^[^\\/"\u0000-\u001f]{1,100}$/;
export function tarayiciKimligiGecerli(id) { return typeof id === "string" && TARAYICI_KIMLIK.test(id); }
// [{ id, ad, yol }] kimliğe göre tekil (HKCU önce: kullanıcıya özel kurulum), ada göre sıralı. Exe'si diskte olmayan atlanır.
export function tarayicilar() {
  const l = new Map();
  for (const [kok, yol] of [[HKCU, "SOFTWARE\\Clients\\StartMenuInternet"], [HKLM, "SOFTWARE\\Clients\\StartMenuInternet"],
    [HKLM, "SOFTWARE\\WOW6432Node\\Clients\\StartMenuInternet"]]) {
    const k = anahtarAc(kok, yol); if (k == null) continue;
    try {
      for (const id of altAnahtarlar(k, 100)) {
        try {
          if (!tarayiciKimligiGecerli(id) || l.has(id)) continue;
          const komut = yaziDegeri(k, id + "\\shell\\open\\command", null).trim();
          const m = /^"([^"]+\.exe)"/i.exec(komut) || /^([^"\s][^"]*?\.exe)(\s|$)/i.exec(komut);
          if (!m || !/^[A-Za-z]:\\/.test(m[1]) || !fs.existsSync(m[1])) continue;
          let ad = yaziDegeri(k, id, null).replace(/[\u0000-\u001f]/g, "").trim();
          if (!ad || /^@/.test(ad)) ad = id;
          l.set(id, { id, ad: ad.slice(0, 60), yol: m[1] });
        } catch { /* atlanır */ }
      }
    } finally { RegCloseKey(k); }
  }
  return [...l.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
}
// Seçilen tarayıcının yolu (çalıştırma anında). Kaldırılmışsa hata: varsayılan tarayıcıya sessizce düşülmez.
function tarayiciYolu(id) {
  if (!tarayiciKimligiGecerli(id)) throw dilHatasi("sunucu.sistemWindows.tarayiciSecimiGecersiz");
  const t = tarayicilar().find((x) => x.id === id);
  if (!t) throw dilHatasi("sunucu.sistemWindows.secilenTarayiciBuBilgisayarda");
  return t.yol;
}

// Öbür sistem-windows-*.js dosyalarının kullandıkları (dışarıya sistem-windows.js açar)
export { GetForegroundWindow, GetWindowThreadProcessId, HKCU, HKLM, RegCloseKey, anahtarAc, exeAdi, gorunurPencereler, surecBilgisi, tarayiciYolu, yaziDegeri };
