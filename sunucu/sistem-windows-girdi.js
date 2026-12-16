// yongastream · sistem-windows-girdi.js · Tuş, fare ve yazı: fiziksel tuş → tarama kodu, kısayol ve medya tuşu gönderme, fare tekerleği/hareketi/tuşları, metin yazma, dosya/site açma, karakter tabanlı kısayol.
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import koffi from "koffi";
import { dilHatasi } from "./dil.js";
import { shell32, user32 } from "./sistem-windows-ortak.js";
import { GetForegroundWindow, GetWindowThreadProcessId, tarayiciYolu } from "./sistem-windows-programlar.js";
import { suruklemeBitir } from "./sistem-windows-imlec.js";

// ---------- Windows işlevleri ----------
const KEYBDINPUT = koffi.struct("YS_KEYBDINPUT", { wVk: "uint16", wScan: "uint16", dwFlags: "uint32", time: "uint32", dwExtraInfo: "uintptr_t" });
const MOUSEINPUT = koffi.struct("YS_MOUSEINPUT", { dx: "int32", dy: "int32", mouseData: "uint32", dwFlags: "uint32", time: "uint32", dwExtraInfo: "uintptr_t" });
const INPUT_U = koffi.union("YS_INPUT_U", { mi: MOUSEINPUT, ki: KEYBDINPUT });
const INPUT = koffi.struct("YS_INPUT", { type: "uint32", u: INPUT_U });
const INPUT_BOYUT = koffi.sizeof(INPUT);

const SendInput = user32.func("uint32 __stdcall SendInput(uint32 n, _In_ YS_INPUT *girdiler, int boyut)");
const AllowSetForegroundWindow = user32.func("int __stdcall AllowSetForegroundWindow(uint32 pid)");
const ShellExecuteW = shell32.func("intptr_t __stdcall ShellExecuteW(void *pencere, const char16_t *islem, const char16_t *dosya, const char16_t *degisken, const char16_t *klasor, int goster)");

const INPUT_MOUSE = 0, INPUT_KEYBOARD = 1;
const KEYEVENTF_EXTENDEDKEY = 0x1, KEYEVENTF_KEYUP = 0x2, KEYEVENTF_UNICODE = 0x4, KEYEVENTF_SCANCODE = 0x8;
const SW_SHOWNORMAL = 1, ASFW_ANY = 0xFFFFFFFF;

// ---------- Fiziksel tuş → tarama kodu ----------
// [tarama kodu, genişletilmiş mi]. Liste dışındaki tuş kaydedilemez (sunucu kayıtta reddeder).
const T = {};
function ekle(adlar, ilk, gen) { adlar.forEach((ad, i) => { T[ad] = [ilk + i, !!gen]; }); }
T.Escape = [0x01, false];
ekle(["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal", "Backspace", "Tab"], 0x02);
ekle(["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight", "Enter", "ControlLeft"], 0x10);
ekle(["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote", "Backquote", "ShiftLeft", "Backslash"], 0x1E);
ekle(["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash", "ShiftRight", "NumpadMultiply", "AltLeft", "Space", "CapsLock"], 0x2C);
ekle(["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "NumLock", "ScrollLock"], 0x3B);
ekle(["Numpad7", "Numpad8", "Numpad9", "NumpadSubtract", "Numpad4", "Numpad5", "Numpad6", "NumpadAdd", "Numpad1", "Numpad2", "Numpad3", "Numpad0", "NumpadDecimal"], 0x47);
T.IntlBackslash = [0x56, false]; T.F11 = [0x57, false]; T.F12 = [0x58, false];
ekle(["F13", "F14", "F15", "F16", "F17", "F18", "F19", "F20", "F21", "F22", "F23"], 0x64);
T.F24 = [0x76, false]; T.IntlRo = [0x73, false]; T.IntlYen = [0x7D, false];
// Genişletilmiş tuşlar (E0 önekli)
Object.assign(T, {
  NumpadEnter: [0x1C, true], ControlRight: [0x1D, true], NumpadDivide: [0x35, true], PrintScreen: [0x37, true], AltRight: [0x38, true],
  Home: [0x47, true], ArrowUp: [0x48, true], PageUp: [0x49, true], ArrowLeft: [0x4B, true], ArrowRight: [0x4D, true],
  End: [0x4F, true], ArrowDown: [0x50, true], PageDown: [0x51, true], Insert: [0x52, true], Delete: [0x53, true],
  MetaLeft: [0x5B, true], MetaRight: [0x5C, true], ContextMenu: [0x5D, true],
});

// Medya tuşları (sanal tuş kodu; bütün oynatıcılar dinler)
const MEDYA = { oynat: 0xB3, sonraki: 0xB0, onceki: 0xB1, durdur: 0xB2 };

export function tusGecerli(kod) { return Object.prototype.hasOwnProperty.call(T, kod); }
export function medyaGecerli(ad) { return Object.prototype.hasOwnProperty.call(MEDYA, ad); }

// ---- Kısayol çekme: programın ayar dosyasında YAZI olarak duran tuşu ("Ü", "*", "ı") fiziksel tuşa çevirir ----
// Klavye düzeni öndeki pencereninkidir (Düzenleyici açıkken yongastream penceresi: kullanıcının yazdığı düzen). Böylece Türkçe Q
// klavyede "Ü" doğru tuşa (BracketRight) düşer. Sonuç { kod, shift } ya da null (bu düzende o yazı yok ya da AltGr gerekiyor).
const VkKeyScanExW = user32.func("int16 __stdcall VkKeyScanExW(uint16 harf, void *duzen)");
const MapVirtualKeyExW = user32.func("uint32 __stdcall MapVirtualKeyExW(uint32 kod, uint32 tur, void *duzen)");
const GetKeyboardLayout = user32.func("void * __stdcall GetKeyboardLayout(uint32 is)");
const ToUnicodeEx = user32.func("int __stdcall ToUnicodeEx(uint32 vk, uint32 tarama, uint8_t *durum, _Out_ uint16_t *yazi, int boyut, uint32 bayrak, void *duzen)");
const MAPVK_VK_TO_VSC_EX = 4, MAPVK_VSC_TO_VK_EX = 3;
const TARAMA_ADI = new Map();
for (const [ad, [kod, gen]] of Object.entries(T)) { const k = (gen ? 0xE000 : 0) | kod; if (!TARAMA_ADI.has(k)) TARAMA_ADI.set(k, ad); }
function klavyeDuzeni() {
  try { const p = GetForegroundWindow(); if (p) { const is = GetWindowThreadProcessId(p, [0]); if (is) return GetKeyboardLayout(is); } } catch { /* sunucunun düzeni */ }
  return GetKeyboardLayout(0);
}
// Her tuşa (Shift'siz ve Shift'li) bu düzende ne yazdığı sorulur. Bayrak 4: Windows'un klavye durumu (ölü tuş) değişmez.
function tusTara(harf, duzen) {
  const yazi = new Uint16Array(4);
  for (const shift of [false, true]) {
    const durum = new Uint8Array(256); if (shift) durum[0x10] = 0x80;
    for (const [ad, [kod, gen]] of Object.entries(T)) {
      if (gen || /^(Numpad|Fd)/.test(ad)) continue;
      const vk = MapVirtualKeyExW(kod, MAPVK_VSC_TO_VK_EX, duzen);
      if (!vk) continue;
      try { if (ToUnicodeEx(vk, kod, durum, yazi, 4, 4, duzen) === 1 && String.fromCharCode(yazi[0]) === harf) return { kod: ad, shift }; } catch { return null; }
    }
  }
  return null;
}
export function karakterTusu(harf) {
  if (typeof harf !== "string" || harf.length !== 1) return null;
  const duzen = klavyeDuzeni();
  const r = VkKeyScanExW(harf.charCodeAt(0), duzen);
  const vk = r & 0xFF, durum = (r >> 8) & 0xFF;
  // Bulunamadı ya da Windows ilk eşleşme olarak AltGr'li tuşu verdi (Türkçe Q'da "i" AltGr+ı'da da var): tuşlar tek tek denenir
  if (r === -1 || (durum & 6)) return tusTara(harf, duzen);
  const tarama = MapVirtualKeyExW(vk, MAPVK_VK_TO_VSC_EX, duzen);
  const kod = TARAMA_ADI.get(((tarama & 0xFF00) === 0xE000 ? 0xE000 : 0) | (tarama & 0xFF));
  return kod ? { kod, shift: !!(durum & 1) } : null;
}

// ---------- Basılı tuş takibi ----------
// Gönderilen her "bas" burada işaretlenir, "bırak" ile silinir. hepsiniBirak() kalanları bırakır
// (makro bitince, durdurulunca, tetikleyen bağlantı kopunca, "Hepsini durdur" ile).
const basili = new Set();

function tusGirdisi(kod, birak) {
  const [tarama, gen] = T[kod];
  return { type: INPUT_KEYBOARD, u: { ki: { wVk: 0, wScan: tarama, dwFlags: KEYEVENTF_SCANCODE | (gen ? KEYEVENTF_EXTENDEDKEY : 0) | (birak ? KEYEVENTF_KEYUP : 0), time: 0, dwExtraInfo: 0 } } };
}
function vkGirdisi(vk, birak, gen) {
  return { type: INPUT_KEYBOARD, u: { ki: { wVk: vk, wScan: 0, dwFlags: (gen ? KEYEVENTF_EXTENDEDKEY : 0) | (birak ? KEYEVENTF_KEYUP : 0), time: 0, dwExtraInfo: 0 } } };
}
function gonder(girdiler) {
  if (!girdiler.length) return;
  const n = SendInput(girdiler.length, girdiler, INPUT_BOYUT);
  if (n !== girdiler.length) throw dilHatasi("sunucu.sistemWindows.windowsTuslariKabulEtmedi");
}

// Kısayol: tuşlar sırayla basılır, ters sırayla bırakılır (Ctrl+Shift+S gibi). Tek tuş da olabilir.
// Windows girdinin bir kısmını kabul etmezse (yarıda kaldı) birleşimin BÜTÜN tuşları hemen bırakılır (asıl tuş dahil; E2).
export function kisayolGonder(kodlar) {
  const l = kodlar.filter(tusGecerli);
  if (!l.length) throw dilHatasi("sunucu.sistemWindows.kisayoldaGecerliTusYok");
  l.forEach((k) => basili.add(k));
  try { gonder([...l.map((k) => tusGirdisi(k, false)), ...l.slice().reverse().map((k) => tusGirdisi(k, true))]); }
  catch (h) { try { gonder(l.slice().reverse().map((k) => tusGirdisi(k, true))); } catch { /* temizlik */ } throw h; }
  finally { l.forEach((k) => basili.delete(k)); }
}

export function medyaGonder(ad) {
  if (!medyaGecerli(ad)) throw dilHatasi("sunucu.sistemWindows.bilinmeyenMedyaTusu");
  gonder([vkGirdisi(MEDYA[ad], false, true), vkGirdisi(MEDYA[ad], true, true)]);
}

// Fare tekerleği (dikey): centik > 0 yukarı (uzaklaşma yönü), < 0 aşağı. Bir çentik = Windows'un WHEEL_DELTA'sı (120).
// degistiriciler: tekerlek dönerken basılı tutulacak fiziksel tuşlar (ControlLeft, ShiftLeft, AltLeft); hepsi tek SendInput'ta
// bas → tekerlek → bırak olarak gider, arada başka girdi karışmaz. Tekerlek Windows'ta fare imlecinin altındaki pencereye gider.
const MOUSEEVENTF_WHEEL = 0x0800, WHEEL_DELTA = 120;
export function fareTekerlegi(centik, degistiriciler) {
  const n = Math.max(-20, Math.min(20, Math.trunc(Number(centik) || 0)));
  if (n) tekerlekGonder(n * WHEEL_DELTA, degistiriciler);
}
// Akıcı tekerlek: çentik yerine doğrudan birim (WHEEL_DELTA'nın parçası; ör. 10–30). Üst sınır 20 çentiklik (2400) birim.
export function fareTekerlegiBirim(birim, degistiriciler) {
  const n = Math.max(-20 * WHEEL_DELTA, Math.min(20 * WHEEL_DELTA, Math.trunc(Number(birim) || 0)));
  if (n) tekerlekGonder(n, degistiriciler);
}
function tekerlekGonder(n, degistiriciler) {
  const l = (Array.isArray(degistiriciler) ? degistiriciler : []).filter(tusGecerli);
  l.forEach((k) => basili.add(k));
  try {
    gonder([...l.map((k) => tusGirdisi(k, false)),
      { type: INPUT_MOUSE, u: { mi: { dx: 0, dy: 0, mouseData: n >>> 0, dwFlags: MOUSEEVENTF_WHEEL, time: 0, dwExtraInfo: 0 } } },
      ...l.slice().reverse().map((k) => tusGirdisi(k, true))]);
  } finally { l.forEach((k) => basili.delete(k)); }
}

// ---------- Dokunmatik yüzey: göreli fare hareketi ve fare tuşları ----------
// Mutlak konum hiç kullanılmaz: imleç sadece bulunduğu yerden dx/dy kadar kayar (MOUSEEVENTF_MOVE, MOUSEEVENTF_ABSOLUTE yok).
// Windows'un "işaretçi hassasiyetini artır" ayarı bu harekete de uygulanır. Basılı fare tuşu fareBasili'de tutulur; fareBirak()
// kalanı bırakır (bağlantı kopunca, sayfa gizlenince, "Hepsini durdur", süre sınırı: sunucu/dokunmatik.js).
const MOUSEEVENTF_MOVE = 0x0001;
const FARE_TUSU = { sol: [0x0002, 0x0004], sag: [0x0008, 0x0010] }; // [bas, bırak]
const fareBasili = new Set();
function fareGirdisi(bayrak, dx, dy) {
  return { type: INPUT_MOUSE, u: { mi: { dx: dx | 0, dy: dy | 0, mouseData: 0, dwFlags: bayrak, time: 0, dwExtraInfo: 0 } } };
}
export function fareTusuGecerli(t) { return Object.prototype.hasOwnProperty.call(FARE_TUSU, t); }
// Tek seferde en çok 500 piksel (sunucu zaten daha küçük sınır koyar; bu son emniyet)
export function fareHareket(dx, dy) {
  const x = Math.max(-500, Math.min(500, Math.trunc(Number(dx) || 0))), y = Math.max(-500, Math.min(500, Math.trunc(Number(dy) || 0)));
  if (x || y) gonder([fareGirdisi(MOUSEEVENTF_MOVE, x, y)]);
}
// Tık: bas + bırak tek SendInput'ta (arada başka girdi karışmaz)
export function fareTikla(t) {
  if (!fareTusuGecerli(t)) throw dilHatasi("sunucu.sistemWindows.bilinmeyenFareTusu");
  gonder([fareGirdisi(FARE_TUSU[t][0], 0, 0), fareGirdisi(FARE_TUSU[t][1], 0, 0)]);
}
// Basılı tutup sürükleme için: bas (basili=true) ya da bırak
export function fareTus(t, basili) {
  if (!fareTusuGecerli(t)) throw dilHatasi("sunucu.sistemWindows.bilinmeyenFareTusu");
  if (basili) { fareBasili.add(t); gonder([fareGirdisi(FARE_TUSU[t][0], 0, 0)]); }
  else { fareBasili.delete(t); gonder([fareGirdisi(FARE_TUSU[t][1], 0, 0)]); }
}
// Basılı kalmış fare tuşlarını bırakır. Hata vermez (temizlik işidir).
export function fareBirak() {
  suruklemeBitir(); // topuzun "imlecin altındaki değer" sürüklemesi (aşağıda)
  if (!fareBasili.size) return;
  const l = [...fareBasili]; fareBasili.clear();
  try { gonder(l.map((t) => fareGirdisi(FARE_TUSU[t][1], 0, 0))); } catch { /* yapacak başka bir şey yok */ }
}

// Basılı kalmış her tuşu bırakır. Hata vermez (temizlik işidir).
export function hepsiniBirak() {
  if (!basili.size) return;
  const l = [...basili]; basili.clear();
  try { gonder(l.map((k) => tusGirdisi(k, true))); } catch { /* yapacak başka bir şey yok */ }
}
// Verilen tuşları bırakır (sadece bırakma; basma yok). Klavye (sunucu/klavye.js): yarıda kalmış bir birleşimin değiştirici
// tuşları. Listede olmayan ad atlanır. Hata vermez (temizlik işidir).
export function tuslariBirak(kodlar) {
  const l = (Array.isArray(kodlar) ? kodlar : []).filter(tusGecerli);
  l.forEach((k) => basili.delete(k));
  try { gonder(l.map((k) => tusGirdisi(k, true))); } catch { /* yapacak başka bir şey yok */ }
}

// Hazır metin: harfler klavye düzeninden bağımsız olarak doğrudan yazılır (pano kullanılmaz, panodaki şey bozulmaz).
// Uzun metin parça parça gönderilir; iptalMi() true dönerse yarıda kesilir.
export async function metinYaz(metin, iptalMi) {
  const s = String(metin).replace(/\r\n?/g, "\n");
  const PARCA = 80;
  for (let i = 0; i < s.length; i += PARCA) {
    if (iptalMi && iptalMi()) return;
    const g = [];
    for (const ch of s.slice(i, i + PARCA)) {
      if (ch === "\n") { g.push(vkGirdisi(0x0D, false), vkGirdisi(0x0D, true)); continue; }
      if (ch === "\t") { g.push(vkGirdisi(0x09, false), vkGirdisi(0x09, true)); continue; }
      for (let j = 0; j < ch.length; j++) {
        const kod = ch.charCodeAt(j);
        g.push({ type: INPUT_KEYBOARD, u: { ki: { wVk: 0, wScan: kod, dwFlags: KEYEVENTF_UNICODE, time: 0, dwExtraInfo: 0 } } });
        g.push({ type: INPUT_KEYBOARD, u: { ki: { wVk: 0, wScan: kod, dwFlags: KEYEVENTF_UNICODE | KEYEVENTF_KEYUP, time: 0, dwExtraInfo: 0 } } });
      }
    }
    gonder(g);
    await new Promise((c) => setTimeout(c, 15)); // karşı program yetişsin
  }
}

// Telefonun klavyesinden gelen yazı (sunucu/klavye.js; en çok 64 harf = en çok 128 UTF-16 birimi): TEK SendInput, beklemeden.
// Parçalara bölünmez: arkasından gelen Enter ya da başka yazı araya giremez, "Hepsini durdur"un keseceği yarım yazı kalmaz (E2).
export function klavyeYazisi(metin) {
  const s = String(metin);
  if (!s || s.length > 256 || /[\r\n\t]/.test(s)) throw dilHatasi("sunucu.sistemWindows.kisayoldaGecerliTusYok");
  const g = [];
  for (let j = 0; j < s.length; j++) {
    const kod = s.charCodeAt(j);
    g.push({ type: INPUT_KEYBOARD, u: { ki: { wVk: 0, wScan: kod, dwFlags: KEYEVENTF_UNICODE, time: 0, dwExtraInfo: 0 } } });
    g.push({ type: INPUT_KEYBOARD, u: { ki: { wVk: 0, wScan: kod, dwFlags: KEYEVENTF_UNICODE | KEYEVENTF_KEYUP, time: 0, dwExtraInfo: 0 } } });
  }
  gonder(g);
}

// Açılan program öne gelebilsin: Windows, arka plandaki programın başka pencereyi öne almasına izin vermez.
// Boş (hareketsiz) bir fare girdisi göndermek bu kilidi açar; sonra açılacak programa "öne gelebilirsin" denir.
function oneGelmeyeIzinVer() {
  try {
    SendInput(1, [{ type: INPUT_MOUSE, u: { mi: { dx: 0, dy: 0, mouseData: 0, dwFlags: 0, time: 0, dwExtraInfo: 0 } } }], INPUT_BOYUT);
    AllowSetForegroundWindow(ASFW_ANY);
  } catch { /* önemsiz */ }
}

const ACMA_HATASI = { 0: "Bellek yetmedi", 2: "Dosya bulunamadı", 3: "Klasör bulunamadı", 5: "Erişim engellendi", 8: "Bellek yetmedi",
  26: "Dosya kullanımda", 27: "Dosya türü tanınmadı", 31: "Bu dosyayı açacak program yok", 32: "Dosya bulunamadı" };
function ac(hedef) {
  oneGelmeyeIzinVer();
  const s = Number(ShellExecuteW(null, "open", hedef, null, null, SW_SHOWNORMAL));
  if (s <= 32) throw new Error(ACMA_HATASI[s] || "Açılamadı (Windows hata kodu " + s + ")");
}
// Program, dosya ya da klasör (yol kontrolü çağıran tarafta yapılır)
export function yolAc(yol) { ac(yol); }
// Windows'un ağ ayarları sayfası (sabit adres; "Ortak ağ" uyarısının düğmesi)
export function agAyariAc() { ac("ms-settings:network-status"); }
// İnternet sitesi: sadece http ve https (çağıran taraf da denetler; burada ikinci kez).
// tarayici: boşsa Windows'un varsayılan tarayıcısı; doluysa kayıttaki tarayıcının kimliği (aşama 4b). Adres tarayıcıya TEK PARÇA
// argüman olarak, tırnak içinde verilir; kabuk ya da komut satırı birleştirme yok. Adreste boşluk, tırnak ya da kontrol işareti
// olamaz (yoksa ek parametre gibi okunabilirdi).
export function siteAc(adres, tarayici) {
  if (!/^https?:\/\//i.test(adres)) throw dilHatasi("sunucu.sistemWindows.sadeceHttpVeHttps");
  if (!tarayici) return ac(adres);
  if (/[\s"\u0000-\u001f\u007f]/.test(adres)) throw dilHatasi("sunucu.sistemWindows.siteAdresindeBoslukYa");
  const exe = tarayiciYolu(tarayici);
  oneGelmeyeIzinVer();
  const s = Number(ShellExecuteW(null, "open", exe, '"' + adres + '"', null, SW_SHOWNORMAL));
  if (s <= 32) throw new Error(ACMA_HATASI[s] || "Tarayıcı açılamadı (Windows hata kodu " + s + ")");
}

// =====================================================================
// KARAKTER TABANLI KISAYOL (O6 topuz): profil tuşu yazı olarak söyler ("]", "*", "b"). O anki öndeki pencerenin klavye
// düzeninde bu yazının hangi tuşta olduğu ve Shift / AltGr gerekip gerekmediği Windows'a sorulur (VkKeyScanExW); tuş sanal
// tuş koduyla basılır. Böylece Türkçe Q'da "]" AltGr+ü olarak, ABD klavyesinde "]" tuşu olarak gider. Bu düzende yoksa hata.
// =====================================================================
const KARAKTER_DEGISTIRICI = new Set(["ControlLeft", "ControlRight", "ShiftLeft", "ShiftRight", "AltLeft", "AltRight", "MetaLeft"]);
export function karakterKisayolGonder(degistiriciler, karakter) {
  if (typeof karakter !== "string" || karakter.length !== 1) throw dilHatasi("sunucu.sistemWindows.kisayoldaGecerliTusYok");
  const duzen = klavyeDuzeni();
  const r = VkKeyScanExW(karakter.charCodeAt(0), duzen);
  if (r === -1) throw dilHatasi("sunucu.sistemWindows.karakterBuKlavyedeYok", { karakter });
  const vk = r & 0xFF, durum = (r >> 8) & 0xFF;
  const deg = (Array.isArray(degistiriciler) ? degistiriciler : []).filter((k) => KARAKTER_DEGISTIRICI.has(k) && tusGecerli(k));
  if ((durum & 6) === 6) { if (!deg.includes("ControlLeft")) deg.push("ControlLeft"); if (!deg.includes("AltRight")) deg.push("AltRight"); } // AltGr
  else { if ((durum & 2) && !deg.includes("ControlLeft")) deg.push("ControlLeft"); if ((durum & 4) && !deg.includes("AltLeft")) deg.push("AltLeft"); }
  if ((durum & 1) && !deg.includes("ShiftLeft")) deg.push("ShiftLeft");
  const tarama = MapVirtualKeyExW(vk, MAPVK_VK_TO_VSC_EX, duzen);
  const gen = (tarama & 0xFF00) === 0xE000;
  const tus = (birak) => ({ type: INPUT_KEYBOARD, u: { ki: { wVk: vk, wScan: tarama & 0xFF, dwFlags: (gen ? KEYEVENTF_EXTENDEDKEY : 0) | (birak ? KEYEVENTF_KEYUP : 0), time: 0, dwExtraInfo: 0 } } });
  deg.forEach((k) => basili.add(k));
  try { gonder([...deg.map((k) => tusGirdisi(k, false)), tus(false), tus(true), ...deg.slice().reverse().map((k) => tusGirdisi(k, true))]); }
  catch (h) { // yarıda kaldı (E2): asıl tuş ve Windows'un eklediği Shift/AltGr dahil bütün tuşlar hemen bırakılır
    try { gonder([tus(true), ...deg.slice().reverse().map((k) => tusGirdisi(k, true))]); } catch { /* temizlik */ }
    throw h;
  }
  finally { deg.forEach((k) => basili.delete(k)); }
}

// Öbür sistem-windows-*.js dosyalarının kullandıkları (dışarıya sistem-windows.js açar)
export { ACMA_HATASI, FARE_TUSU, MOUSEEVENTF_MOVE, ShellExecuteW, ac, basili, fareBasili, fareGirdisi, gonder, oneGelmeyeIzinVer, tusGirdisi };
