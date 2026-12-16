// yongastream · sistem-windows-ses.js · Ses: ana ses, mikrofon, ses çıkışı seçme, program bazında ses, ses durumu okuma (Windows Core Audio, COM).
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import koffi from "koffi";
import { dilHatasi } from "./dil.js";
import { CLSCTX_ALL, CloseHandle, CoCreateInstance, CoTaskMemFree, F, OpenProcess, PropVariantClear, QueryFullProcessImageNameW, birak, cagir, comBaslat, guid, hr, nesneAl } from "./sistem-windows-ortak.js";

// =====================================================================
// SES: bilgisayar ana sesi, mikrofon, ses çıkışı, program bazında ses
// Windows'un Core Audio arayüzleri (COM) koffi ile doğrudan çağrılır. Her COM nesnesinin ilk alanı işlev tablosunu
// gösterir; işlevler tablodaki sıra numarasıyla çağrılır (sıra numaraları Windows SDK başlıklarındaki sıradır:
// mmdeviceapi.h, endpointvolume.h, audiopolicy.h). Bütün çağrılar ana iş parçacığında ve eşzamanlıdır. Windows'tan
// bildirim (geri çağrı) alınmaz: bildirimler Windows'un kendi iş parçacığından gelir ve koffi bunları ana iş parçacığını
// bekleterek iletir; bildirim kaydını kaldırırken program kilitlenebilir. Bu yüzden durum, makro.js'in seyrek yoklamasıyla okunur.
// Çıkış aygıtını değiştirmenin belgelenmiş bir yolu yok: Windows'un kendi Ses ayarlarının kullandığı IPolicyConfig
// arayüzü kullanılır (SoundSwitch, EarTrumpet gibi programlar da bunu kullanır). Çalışmazsa sadece o işlem hata verir.
// =====================================================================
const CLSID_MMDeviceEnumerator = guid("BCDE0395-E52F-467C-8E3D-C4579291692E");
const IID_IMMDeviceEnumerator = guid("A95664D2-9614-4F35-A746-DE8DB63617E6");
const IID_IAudioEndpointVolume = guid("5CDF2C82-841E-4546-9722-0CF74078229A");
const IID_IAudioSessionManager2 = guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F");
const IID_IAudioSessionControl2 = guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D");
const IID_ISimpleAudioVolume = guid("87CE5498-68D6-44E5-9215-6DA47EF883D8");
const CLSID_PolicyConfigClient = guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9");
const IID_IPolicyConfig = guid("F8679F50-850A-41CF-9C72-430F290290C8");
const PKEY_Device_FriendlyName = Buffer.concat([guid("A45C254E-DF1C-4EFD-8020-67D146A850E0"), Buffer.from([14, 0, 0, 0])]);
const eRender = 0, eCapture = 1, eConsole = 0, eMultimedia = 1, DEVICE_STATE_ACTIVE = 1, STGM_READ = 0, VT_LPWSTR = 31;

let numaralayici = null;
function sesBaslat() {
  if (numaralayici) return numaralayici;
  comBaslat();
  const c = [null];
  hr(CoCreateInstance(CLSID_MMDeviceEnumerator, null, CLSCTX_ALL, IID_IMMDeviceEnumerator, c), "Windows ses aygıtları okunamadı");
  numaralayici = c[0];
  return numaralayici;
}
// Varsayılan aygıtı alır, fn(aygit) çalıştırır, sonra bırakır. Aygıt yoksa (örneğin mikrofon takılı değilse) null döner.
function varsayilanla(akis, fn) {
  const c = [null];
  if (cagir(sesBaslat(), 4, F.Varsayilan, akis, eConsole, c) < 0 || !c[0]) return null;
  try { return fn(c[0]); } finally { birak(c[0]); }
}
function aygitKimligi(aygit) {
  const c = [null];
  hr(cagir(aygit, 5, F.Kimlik, c), "Aygıt kimliği okunamadı");
  try { return koffi.decode.string16(c[0]); } finally { CoTaskMemFree(c[0]); }
}
function aygitAdi(aygit) {
  const ps = nesneAl(aygit, 4, F.Ozellik, "Aygıt adı okunamadı", STGM_READ);
  const pv = Buffer.alloc(24);
  try {
    hr(cagir(ps, 5, F.Deger, PKEY_Device_FriendlyName, pv), "Aygıt adı okunamadı");
    return pv.readUInt16LE(0) === VT_LPWSTR ? koffi.decode.string16(pv.readBigUInt64LE(8)) : "";
  } finally { PropVariantClear(pv); birak(ps); }
}
function hacimle(aygit, fn) {
  const v = nesneAl(aygit, 3, F.Activate, "Ses seviyesi okunamadı", IID_IAudioEndpointVolume, CLSCTX_ALL, null);
  try { return fn(v); } finally { birak(v); }
}
function hacimOku(v) {
  const s = [0], m = [0];
  hr(cagir(v, 9, F.SeviyeOku, s), "Ses seviyesi okunamadı");
  hr(cagir(v, 15, F.SessizOku, m), "Sessiz durumu okunamadı");
  return { seviye: Math.round(s[0] * 100), sessiz: !!m[0] };
}
const sinirla = (x) => Math.max(0, Math.min(100, Math.round(Number(x) || 0)));
// mod: "degistir" | "kapat" | "ac"; dönen değer yeni sessiz durumu
function sessizUygula(simdi, mod) { return mod === "kapat" ? true : mod === "ac" ? false : !simdi; }
const SEVIYE_ISLEMI = { ayarla: 1, artir: 1, azalt: 1 };

// ---- Ana ses (varsayılan çıkış aygıtı) ----
// islem: "ayarla" (deger 0-100) | "artir" / "azalt" (deger: adım) | "sessiz" (deger: degistir/kapat/ac)
export function anaSes(islem, deger) {
  const r = varsayilanla(eRender, (a) => hacimle(a, (v) => {
    const d = hacimOku(v);
    if (SEVIYE_ISLEMI[islem]) {
      const yeni = islem === "ayarla" ? sinirla(deger) : sinirla(d.seviye + (islem === "artir" ? 1 : -1) * deger);
      hr(cagir(v, 7, F.SeviyeYaz, yeni / 100, null), "Ses seviyesi değiştirilemedi");
      // Ses açılınca (artır ya da seviye ver) sessiz de kalkar: Windows'un ses tuşları da böyle yapar
      if (d.sessiz && islem !== "azalt") hr(cagir(v, 14, F.SessizYaz, 0, null), "Sessiz kaldırılamadı");
    } else hr(cagir(v, 14, F.SessizYaz, sessizUygula(d.sessiz, deger) ? 1 : 0, null), "Ses kapatılamadı");
    return true;
  }));
  if (!r) throw dilHatasi("sunucu.sistemWindows.bilgisayardaSesCikisAygiti");
}
// ---- Mikrofon (Windows'un varsayılan kayıt aygıtı) ----
export function mikrofon(mod) {
  const r = varsayilanla(eCapture, (a) => hacimle(a, (v) => {
    const d = hacimOku(v);
    hr(cagir(v, 14, F.SessizYaz, sessizUygula(d.sessiz, mod) ? 1 : 0, null), "Mikrofon değiştirilemedi");
    return true;
  }));
  if (!r) throw dilHatasi("sunucu.sistemWindows.bilgisayardaMikrofonYok");
}
// ---- Ses çıkışı: etkin çıkış aygıtları ve seçme ----
function aygitlarla(fn) {
  const kol = nesneAl(sesBaslat(), 3, F.Enum, "Ses aygıtları okunamadı", eRender, DEVICE_STATE_ACTIVE);
  try {
    const n = [0];
    hr(cagir(kol, 3, F.Sayi, n), "Ses aygıtları okunamadı");
    for (let i = 0; i < n[0]; i++) {
      const a = nesneAl(kol, 4, F.Oge, "Ses aygıtı okunamadı", i);
      try { fn(a); } finally { birak(a); }
    }
  } finally { birak(kol); }
}
export function cikisAygitlari() {
  const l = [];
  aygitlarla((a) => { l.push({ id: aygitKimligi(a), ad: aygitAdi(a) }); });
  return l;
}
export function cikisSec(id) {
  if (!cikisAygitlari().some((a) => a.id === id)) throw dilHatasi("sunucu.sistemWindows.buSesCikisiSu");
  const c = [null];
  const s = CoCreateInstance(CLSID_PolicyConfigClient, null, CLSCTX_ALL, IID_IPolicyConfig, c);
  if (s < 0) throw dilHatasi("sunucu.sistemWindows.buWindowsSurumundeSes", { kod: (s >>> 0).toString(16) });
  try {
    // Windows'un Ses ayarlarındaki "varsayılan aygıt" gibi: genel ve çoklu ortam rolü (iletişim aygıtına dokunulmaz)
    hr(cagir(c[0], 13, F.VarsayilanYap, id, eConsole), "Ses çıkışı değiştirilemedi");
    hr(cagir(c[0], 13, F.VarsayilanYap, id, eMultimedia), "Ses çıkışı değiştirilemedi");
  } finally { birak(c[0]); }
}
// ---- Program bazında ses (ses karıştırıcısındaki oturumlar, bütün etkin çıkış aygıtlarında) ----
// Program, dosya adıyla tanınır (chrome.exe gibi; küçük harf), pencere başlığıyla ya da kurulduğu klasörle değil.
function programAdi(pid) {
  if (!pid) return "";
  const h = OpenProcess(0x1000, 0, pid); // PROCESS_QUERY_LIMITED_INFORMATION
  if (!h) return "";
  try {
    const b = Buffer.alloc(2080), n = [1040];
    if (!QueryFullProcessImageNameW(h, 0, b, n)) return "";
    const yol = b.toString("utf16le", 0, n[0] * 2);
    return yol.slice(yol.lastIndexOf("\\") + 1).toLowerCase();
  } finally { CloseHandle(h); }
}
// fn(exe, basitSes) her oturum için; süresi dolmuş oturumlar ve sistem sesleri atlanır
function oturumlarla(fn) {
  aygitlarla((a) => {
    let yon = null, num = null;
    try {
      yon = nesneAl(a, 3, F.Activate, "Ses karıştırıcısı okunamadı", IID_IAudioSessionManager2, CLSCTX_ALL, null);
      num = nesneAl(yon, 5, F.Nesne, "Ses karıştırıcısı okunamadı");
      const n = [0];
      hr(cagir(num, 3, F.Tam, n), "Ses karıştırıcısı okunamadı");
      for (let i = 0; i < n[0]; i++) {
        let ot = null, ot2 = null, bs = null;
        try {
          ot = nesneAl(num, 4, F.TamOge, "Oturum okunamadı", i);
          const durum = [0];
          if (cagir(ot, 3, F.Tam, durum) < 0 || durum[0] === 2) continue; // 2: süresi dolmuş
          ot2 = nesneAl(ot, 0, F.QI, "Oturum okunamadı", IID_IAudioSessionControl2);
          const pid = [0];
          if (cagir(ot2, 14, F.Pid, pid) < 0) continue;
          const exe = programAdi(pid[0]);
          if (!exe) continue;
          bs = nesneAl(ot, 0, F.QI, "Oturum okunamadı", IID_ISimpleAudioVolume);
          fn(exe, bs);
        } catch { /* bu oturum atlanır */ } finally { birak(bs); birak(ot2); birak(ot); }
      }
    } finally { birak(num); birak(yon); }
  });
}
function basitOku(bs) {
  const s = [0], m = [0];
  hr(cagir(bs, 4, F.SeviyeOku, s), "Program sesi okunamadı");
  hr(cagir(bs, 6, F.SessizOku, m), "Program sesi okunamadı");
  return { seviye: Math.round(s[0] * 100), sessiz: !!m[0] };
}
// Şu an ses karıştırıcısında görünen programlar (sadece bilgisayardaki seçme listesi için; telefona gönderilmez)
export function sesliProgramlar() {
  const l = new Set();
  oturumlarla((exe) => l.add(exe));
  return [...l].sort();
}
export function programSes(exe, islem, deger) {
  exe = String(exe).toLowerCase();
  // Programın birden çok oturumu olabilir (tarayıcılar gibi): önce hepsi okunur, hepsi aynı yeni değere gider
  let ilk = null;
  oturumlarla((ad, bs) => { if (ad === exe && !ilk) ilk = basitOku(bs); });
  if (!ilk) throw new Error(exe + " şu an açık değil ya da ses çıkarmıyor");
  const seviye = SEVIYE_ISLEMI[islem] ? (islem === "ayarla" ? sinirla(deger) : sinirla(ilk.seviye + (islem === "artir" ? 1 : -1) * deger)) : null;
  const sessiz = SEVIYE_ISLEMI[islem] ? (islem === "azalt" ? ilk.sessiz : false) : sessizUygula(ilk.sessiz, deger);
  oturumlarla((ad, bs) => {
    if (ad !== exe) return;
    if (seviye != null) hr(cagir(bs, 3, F.SeviyeYaz, seviye / 100, null), "Program sesi değiştirilemedi");
    hr(cagir(bs, 5, F.SessizYaz, sessiz ? 1 : 0, null), "Program sesi değiştirilemedi");
  });
}

// ---- Durum okuma (makro.js'in yoklaması) ----
// programlar: sadece düğmelere bağlı programların adları. Okunamayan parça null kalır (düğme yanlış durum göstermez).
export function sesDurumu(programlar) {
  const sonuc = { ana: null, mikrofon: null, cikis: null, programlar: {} };
  try { sonuc.ana = varsayilanla(eRender, (a) => { sonuc.cikis = aygitKimligi(a); return hacimle(a, hacimOku); }); } catch { /* okunamadı */ }
  try { sonuc.mikrofon = varsayilanla(eCapture, (a) => hacimle(a, hacimOku)); } catch { /* okunamadı */ }
  if (programlar && programlar.length) {
    const ist = new Set(programlar.map((p) => String(p).toLowerCase()));
    try {
      oturumlarla((exe, bs) => {
        if (!ist.has(exe) || sonuc.programlar[exe]) return;
        try { sonuc.programlar[exe] = basitOku(bs); } catch { /* okunamadı */ }
      });
    } catch { /* okunamadı */ }
  }
  return sonuc;
}
