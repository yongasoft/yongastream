// Voicemeeter köprüsü (4b): Voicemeeter'ın kendi resmi Remote API kütüphanesi (VoicemeeterRemote64.dll) koffi ile doğrudan çağrılır.
// Ek kurulum yok: kütüphane Voicemeeter'ın kendi kurulum klasöründe durur. Kurulu değilse vmBul "" döner, başka hiçbir şey yapılmaz.
//
// Kurulum klasörü: Windows'un "Programlar ve Özellikler" kaydı (Uninstall altında "VB:Voicemeeter …" anahtarı, UninstallString'in
// klasörü), bulunamazsa bilinen yer (Program Files (x86)\VB\Voicemeeter). Standard / Banana / Potato aynı kütüphaneyi kullanır.
// Bu dosya sistem-windows.js üzerinden açılır (sistem.js): kuru çalışma kipinde yazma işlevleri (vmYaz, vmKomut) çağrılmaz.
// Parametre adı ve komut burada da sabit kalıpla denetlenir (islemler.js'teki doğrulamanın üstüne ikinci kat).
import fs from "node:fs";
import path from "node:path";
import koffi from "koffi";

import { dilHatasi } from "./dil.js";
const advapi32 = koffi.load("advapi32.dll");
const RegOpenKeyExW = advapi32.func("int32 __stdcall RegOpenKeyExW(intptr_t kok, const char16_t *alt, uint32 sec, uint32 erisim, _Out_ intptr_t *sonuc)");
const RegEnumKeyExW = advapi32.func("int32 __stdcall RegEnumKeyExW(intptr_t k, uint32 i, void *ad, _Inout_ uint32 *uzunluk, void *a, void *b, void *c, void *d)");
const RegGetValueW = advapi32.func("int32 __stdcall RegGetValueW(intptr_t k, const char16_t *alt, const char16_t *deger, uint32 bayrak, void *tur, void *veri, _Inout_ uint32 *boyut)");
const RegCloseKey = advapi32.func("int32 __stdcall RegCloseKey(intptr_t k)");
const HKLM = -2147483646, KEY_READ = 0x20019, KEY_WOW64_32KEY = 0x0200, KEY_WOW64_64KEY = 0x0100, RRF_RT_REG_SZ = 0x2;
const UNINSTALL = "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall";
const DLL = process.arch === "ia32" ? "VoicemeeterRemote.dll" : "VoicemeeterRemote64.dll";

// Parametre adı: Strip[n] / Bus[n] + bilinen alanlar. Komut: sadece kayıtlı ayar yükleme.
const PARAMETRE = /^(Strip|Bus)\[[0-7]\]\.(Gain|Mute|Label|A[1-5]|B[1-3])$/;
const KOMUT = /^Command\.Load="[^"\r\n;]{4,400}\.xml";$/i;

function kayittanKlasorler() {
  const l = [];
  for (const gorunum of [KEY_WOW64_32KEY, KEY_WOW64_64KEY]) {
    const k = [0];
    if (RegOpenKeyExW(HKLM, UNINSTALL, 0, KEY_READ | gorunum, k) !== 0) continue;
    try {
      const b = Buffer.alloc(512);
      for (let i = 0; i < 3000; i++) {
        const n = [256];
        const s = RegEnumKeyExW(k[0], i, b, n, null, null, null, null);
        if (s === 259) break; // ERROR_NO_MORE_ITEMS
        if (s !== 0) continue;
        const ad = b.toString("utf16le", 0, n[0] * 2);
        if (!/^VB:Voicemeeter/i.test(ad)) continue;
        const d = Buffer.alloc(2048), m = [2048];
        if (RegGetValueW(k[0], ad, "UninstallString", RRF_RT_REG_SZ, null, d, m) !== 0) continue;
        const yol = d.toString("utf16le", 0, Math.max(0, m[0] - 2)).replace(/\0.*$/, "").trim().replace(/^"([^"]*)".*$/, "$1");
        if (yol && path.isAbsolute(yol)) l.push(path.dirname(yol));
      }
    } finally { RegCloseKey(k[0]); }
  }
  return l;
}

// Kütüphanenin tam yolu; Voicemeeter kurulu değilse ""
export function vmBul() {
  const adaylar = [];
  try { adaylar.push(...kayittanKlasorler()); } catch { /* kayıt okunamadı: bilinen yerlere bakılır */ }
  for (const d of [process.env["ProgramFiles(x86)"], process.env.ProgramFiles]) if (d) adaylar.push(path.join(d, "VB", "Voicemeeter"));
  for (const d of adaylar) {
    const y = path.join(d, DLL);
    try { if (fs.statSync(y).isFile()) return y; } catch { /* yok */ }
  }
  return "";
}

let F = null, girdi = false;
// Kütüphaneyi yükler ve Voicemeeter'a bağlanır (Login). 0: bağlandı, 1: bağlandı ama Voicemeeter şu an kapalı, eksi: hata.
export function vmBaslat(dll) {
  if (girdi) return 0;
  if (!F) {
    if (typeof dll !== "string" || path.basename(dll).toLowerCase() !== DLL.toLowerCase()) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterKutuphanesiGecersiz");
    const lib = koffi.load(dll);
    F = {
      Login: lib.func("int32 __stdcall VBVMR_Login()"),
      Logout: lib.func("int32 __stdcall VBVMR_Logout()"),
      Tur: lib.func("int32 __stdcall VBVMR_GetVoicemeeterType(_Out_ int32 *tur)"),
      Kirli: lib.func("int32 __stdcall VBVMR_IsParametersDirty()"),
      SayiOku: lib.func("int32 __stdcall VBVMR_GetParameterFloat(const char *ad, _Out_ float *deger)"),
      YaziOku: lib.func("int32 __stdcall VBVMR_GetParameterStringW(const char *ad, void *yazi)"),
      SayiYaz: lib.func("int32 __stdcall VBVMR_SetParameterFloat(const char *ad, float deger)"),
      KomutYaz: lib.func("int32 __stdcall VBVMR_SetParametersW(const char16_t *betik)"),
    };
  }
  const s = F.Login();
  if (s >= 0) girdi = true;
  return s;
}
// Program kapanırken (Logout). Hata vermez.
export function vmBitir() {
  if (!F || !girdi) return;
  girdi = false;
  try { F.Logout(); } catch { /* kapanıyor */ }
}
// 1 Standard, 2 Banana, 3 Potato (64 bit sürümleri de aynı sayıya indirilir); 0: Voicemeeter açık değil
export function vmTur() {
  if (!F || !girdi) return 0;
  const t = [0];
  if (F.Tur(t) !== 0) return 0;
  const n = t[0];
  return n >= 1 && n <= 6 ? ((n - 1) % 3) + 1 : 0;
}
// 1: değişiklik var, 0: yok, eksi: Voicemeeter kapalı / hata
export function vmKirli() { return F && girdi ? F.Kirli() : -2; }
export function vmSayi(ad) {
  if (!F || !girdi || !PARAMETRE.test(ad)) return null;
  const d = [0];
  return F.SayiOku(ad, d) === 0 && Number.isFinite(d[0]) ? d[0] : null;
}
export function vmYazi(ad) {
  if (!F || !girdi || !PARAMETRE.test(ad)) return "";
  const b = Buffer.alloc(1024);
  if (F.YaziOku(ad, b) !== 0) return "";
  const s = b.toString("utf16le");
  const son = s.indexOf("\0");
  return (son >= 0 ? s.slice(0, son) : s).replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 60);
}
// ---- Yazma (kuru çalışma kipinde çağrılmaz) ----
export function vmYaz(ad, deger) {
  if (!F || !girdi) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterABagliDegil");
  if (!PARAMETRE.test(ad) || /\.Label$/.test(ad) || !Number.isFinite(deger)) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterAyariGecersiz");
  if (F.SayiYaz(ad, deger) !== 0) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterBuAyariKabul");
}
export function vmKomut(betik) {
  if (!F || !girdi) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterABagliDegil");
  if (typeof betik !== "string" || !KOMUT.test(betik)) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterKomutuGecersiz");
  if (F.KomutYaz(betik) < 0) throw dilHatasi("sunucu.voicemeeterWindows.voicemeeterAyarDosyasiniYukleyemedi");
}
