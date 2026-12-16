// yongastream · sistem-windows-imlec.js · İmlecin altındaki değer: UI Automation ile sürgü/sayı kutusunu bir adım değiştirme, gerekirse sürükleyerek (topuz sürükleme modu).
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import koffi from "koffi";
import { CLSCTX_ALL, CoCreateInstance, F, birak, cagir, comBaslat, guid, hr, nesneAl, user32 } from "./sistem-windows-ortak.js";
import { FARE_TUSU, MOUSEEVENTF_MOVE, fareBasili, fareGirdisi, gonder } from "./sistem-windows-girdi.js";
import { GetWindowThreadProcessId } from "./sistem-windows-programlar.js";
import "./sistem-windows-ekranlar.js"; // koffi türü YS_POINT orada tanımlanır

// =====================================================================
// İMLECİN ALTINDAKİ DEĞER (O6 topuz, "sürükleme modu"): fare imlecinin altındaki sürgü / sayı kutusu bir adım artar ya da azalır.
//   1) Windows UI Automation (resmi erişilebilirlik arayüzü, UIAutomationCore): ElementFromPoint → RangeValuePattern (sürgü,
//      sayı kutusu) ya da ValuePattern (içinde sadece sayı olan yazı kutusu). Program kendi değerini kendisi değiştirir; tuş/fare gitmez.
//   2) Desteklemiyorsa ve profil izin verdiyse (surukle): sol fare tuşu basılır, imleç yatay kaydırılır (sayı alanını sürükleme);
//      SURUKLE_BITIR_MS boyunca yeni adım gelmezse tuş bırakılır ve imleç eski yerine konur. En uzun SURUKLE_EN_UZUN_MS.
//      fareBirak() (bağlantı koptu, Hepsini durdur) sürüklemeyi de bitirir.
// Sonuç: yeni değer (sayı) ya da null. Kontrolün adı, yazısı, pencere başlığı okunmaz / döndürülmez.
// Bu programın kendi penceresinde UI Automation çağrılmaz (sunucu Electron'un ana iş parçacığında; kendine sorarsa kilitlenebilir).
// COM sıra numaraları UIAutomationClient.h'deki sıradır (IUIAutomation, IUIAutomationElement, …Pattern).
// =====================================================================
const GetCursorPos = user32.func("int __stdcall GetCursorPos(_Out_ YS_POINT *nokta)");
const SetCursorPos = user32.func("int __stdcall SetCursorPos(int x, int y)");
const WindowFromPoint = user32.func("void * __stdcall WindowFromPoint(YS_POINT nokta)");
let oleaut32 = null, SysAllocString = null, SysFreeString = null;
try {
  oleaut32 = koffi.load("oleaut32.dll");
  SysAllocString = oleaut32.func("void * __stdcall SysAllocString(const char16_t *yazi)");
  SysFreeString = oleaut32.func("void __stdcall SysFreeString(void *yazi)");
} catch { /* ValuePattern kullanılmaz */ }
const CLSID_CUIAutomation8 = guid("E22AD333-B25F-460C-83D0-0581107395C9");
const CLSID_CUIAutomation = guid("FF48DBA4-60EF-4201-AA87-54103EEF594E");
const IID_IUIAutomation = guid("30CBE57D-D9D0-452A-AB13-7AC5AC4825EE");
const IID_IUIAutomation2 = guid("34723AFF-0C9D-49D0-9896-7AB52DF8CD8A");
const IID_RangeValue = guid("59213F4F-7346-49E5-B120-80555987A148");
const IID_Value = guid("A94CD8B1-0844-4CD6-9D2D-640537AB39E9");
const UIA_ValuePatternId = 10002, UIA_RangeValuePatternId = 10003;
const UF = {
  Noktadan: koffi.proto("int32 __stdcall YS_ElementFromPoint(void *o, YS_POINT nokta, _Out_ void **sonuc)"),
  SureYaz: koffi.proto("int32 __stdcall YS_PutTimeout(void *o, uint32 ms)"),
  DesenAl: koffi.proto("int32 __stdcall YS_GetCurrentPatternAs(void *o, int desen, void *iid, _Out_ void **sonuc)"),
  Ust: koffi.proto("int32 __stdcall YS_GetParentElement(void *o, void *oge, _Out_ void **sonuc)"),
  CiftOku: koffi.proto("int32 __stdcall YS_GetDouble(void *o, _Out_ double *deger)"),
  CiftYaz: koffi.proto("int32 __stdcall YS_SetDouble(void *o, double deger)"),
  BstrOku: koffi.proto("int32 __stdcall YS_GetBstr(void *o, _Out_ void **deger)"),
  BstrYaz: koffi.proto("int32 __stdcall YS_SetBstr(void *o, void *deger)"),
};
const UIA_SURE_MS = 400;
let uia = undefined, uiaYuruyucu = null;
function uiaAl() {
  if (uia !== undefined) return uia;
  uia = null;
  try {
    comBaslat();
    const c = [null];
    // Windows 8+: bağlantı / işlem süresi kısaltılır (yanıt vermeyen program sunucuyu bekletmesin)
    if (CoCreateInstance(CLSID_CUIAutomation8, null, CLSCTX_ALL, IID_IUIAutomation2, c) >= 0 && c[0]) {
      uia = c[0];
      try { cagir(uia, 61, UF.SureYaz, UIA_SURE_MS); cagir(uia, 63, UF.SureYaz, UIA_SURE_MS); } catch { /* varsayılan süre */ }
    } else if (CoCreateInstance(CLSID_CUIAutomation, null, CLSCTX_ALL, IID_IUIAutomation, c) >= 0 && c[0]) uia = c[0];
    if (uia) uiaYuruyucu = nesneAl(uia, 14, F.Nesne, "UI Automation ağacı açılamadı"); // get_ControlViewWalker
  } catch { uia = null; }
  return uia;
}
function sayiYuvarla(v) { return Math.round(v * 1000) / 1000; }
// Öğede (ya da en çok iki üst öğesinde) sürgü / sayı deseni: { tur: "aralik" | "yazi", desen }
function desenBul(oge) {
  let o = oge, sahip = false;
  for (let i = 0; i < 3 && o; i++) {
    for (const [id, iid, tur] of [[UIA_RangeValuePatternId, IID_RangeValue, "aralik"], [UIA_ValuePatternId, IID_Value, "yazi"]]) {
      if (tur === "yazi" && !SysAllocString) continue;
      const c = [null];
      if (cagir(o, 14, UF.DesenAl, id, iid, c) >= 0 && c[0]) { if (sahip) birak(o); return { tur, desen: c[0] }; }
    }
    if (!uiaYuruyucu) break;
    const u = [null];
    const s = cagir(uiaYuruyucu, 3, UF.Ust, o, u);
    if (sahip) birak(o);
    o = s >= 0 ? u[0] : null; sahip = true;
  }
  if (sahip && o) birak(o);
  return null;
}
function ciftOku(d, n) { const v = [0]; hr(cagir(d, n, UF.CiftOku, v), "UI Automation"); return v[0]; }
function aralikAdim(d, yon) {
  const salt = [0];
  if (cagir(d, 5, F.Tam, salt) >= 0 && salt[0]) return null; // get_CurrentIsReadOnly
  const simdi = ciftOku(d, 4), en = ciftOku(d, 7), enCok = ciftOku(d, 6);
  if (!Number.isFinite(simdi) || !Number.isFinite(en) || !Number.isFinite(enCok) || enCok <= en) return null;
  let adim = 0;
  try { adim = ciftOku(d, 9); } catch { adim = 0; } // SmallChange
  if (!(adim > 0) || adim > (enCok - en) / 2) adim = (enCok - en) / 100;
  const yeni = Math.max(en, Math.min(enCok, simdi + yon * adim));
  if (yeni === simdi) return sayiYuvarla(simdi);
  hr(cagir(d, 3, UF.CiftYaz, yeni), "UI Automation");
  return sayiYuvarla(yeni);
}
function bstrOku(d, n) {
  const c = [null];
  if (cagir(d, n, UF.BstrOku, c) < 0 || !c[0]) return null;
  try { return koffi.decode(c[0], "char16_t", -1).slice(0, 64); } finally { SysFreeString(c[0]); }
}
// Yazı kutusu: içinde sadece bir sayı (ve isteğe bağlı kısa birim: "%", "px", "°") varsa son basamak kadar artar
function yaziAdim(d, yon) {
  const salt = [0];
  if (cagir(d, 5, F.Tam, salt) >= 0 && salt[0]) return null;
  const y = bstrOku(d, 4);
  const m = y == null ? null : /^\s*(-?\d{1,9})(?:([.,])(\d{1,4}))?\s*(%|°|px|pt|ms|s|db|dB)?\s*$/.exec(y);
  if (!m) return null;
  const ondalik = m[3] ? m[3].length : 0, ayrac = m[2] || ".";
  const simdi = Number(m[1] + (ondalik ? "." + m[3] : "")), yeni = simdi + yon * Math.pow(10, -ondalik);
  let yazi = yeni.toFixed(ondalik);
  if (ayrac === ",") yazi = yazi.replace(".", ",");
  if (m[4]) yazi += (/\s\S+\s*$/.test(y) ? " " : "") + m[4];
  const b = SysAllocString(yazi);
  if (!b) return null;
  try { hr(cagir(d, 3, UF.BstrYaz, b), "UI Automation"); } finally { SysFreeString(b); }
  return sayiYuvarla(yeni);
}
// Son bulunan desen kısa süre saklanır (imleç yerinde durdukça her adımda yeniden aranmaz)
let sonDesen = null; // { x, y, z, tur, desen }
function sonDesenBirak() { if (sonDesen) { birak(sonDesen.desen); sonDesen = null; } }
function uiaAdim(nokta, yon) {
  const simdi = Date.now();
  if (!sonDesen || sonDesen.x !== nokta.x || sonDesen.y !== nokta.y || simdi - sonDesen.z > 1500) {
    sonDesenBirak();
    const u = uiaAl();
    if (!u) return null;
    const c = [null];
    if (cagir(u, 7, UF.Noktadan, nokta, c) < 0 || !c[0]) return null;
    let d = null;
    try { d = desenBul(c[0]); } finally { birak(c[0]); }
    if (!d) return null;
    sonDesen = { x: nokta.x, y: nokta.y, z: simdi, ...d };
  }
  sonDesen.z = simdi;
  try { return sonDesen.tur === "aralik" ? aralikAdim(sonDesen.desen, yon) : yaziAdim(sonDesen.desen, yon); }
  catch { sonDesenBirak(); return null; }
}

const SURUKLE_BITIR_MS = 350, SURUKLE_EN_UZUN_MS = 15000;
let surukleme = null; // { x, y, bitir, uzun }
export function suruklemeBitir() {
  if (!surukleme) return;
  const s = surukleme; surukleme = null;
  clearTimeout(s.bitir); clearTimeout(s.uzun);
  fareBasili.delete("sol");
  try { gonder([fareGirdisi(FARE_TUSU.sol[1], 0, 0)]); } catch { /* yapacak başka bir şey yok */ }
  try { SetCursorPos(s.x, s.y); } catch { /* imleç yerinde kalır */ }
}
function surukleAdim(nokta, yon, piksel) {
  const dx = yon * piksel;
  if (!surukleme) {
    if (fareBasili.size) return null; // dokunmatik yüzeyle zaten sürükleniyor
    surukleme = { x: nokta.x, y: nokta.y, bitir: null, uzun: setTimeout(suruklemeBitir, SURUKLE_EN_UZUN_MS) };
    fareBasili.add("sol");
    try { gonder([fareGirdisi(FARE_TUSU.sol[0], 0, 0), fareGirdisi(MOUSEEVENTF_MOVE, dx, 0)]); }
    catch (h) { suruklemeBitir(); throw h; }
  } else gonder([fareGirdisi(MOUSEEVENTF_MOVE, dx, 0)]);
  clearTimeout(surukleme.bitir);
  surukleme.bitir = setTimeout(suruklemeBitir, SURUKLE_BITIR_MS);
  return null;
}
function imlecSureci(nokta) {
  try { const p = WindowFromPoint(nokta); if (!p) return 0; const pid = [0]; GetWindowThreadProcessId(p, pid); return pid[0]; } catch { return 0; }
}
// yon: +1 / -1; o: { surukle: bool, piksel: 1…20 }
export function imlecDegeri(yon, o) {
  yon = yon < 0 ? -1 : 1;
  const surukle = !!(o && o.surukle), piksel = Math.max(1, Math.min(20, Math.trunc(Number(o && o.piksel)) || 3));
  if (surukleme) return surukleAdim(surukleme, yon, piksel); // sürükleme sürerken imleç kaymış olabilir: UIA'ya sorulmaz
  const n = [{ x: 0, y: 0 }];
  if (!GetCursorPos(n)) return null;
  const nokta = { x: n[0].x, y: n[0].y };
  const pid = imlecSureci(nokta);
  if (!pid || pid === process.pid) return null;
  const v = uiaAdim(nokta, yon);
  if (v != null) return v;
  return surukle ? surukleAdim(nokta, yon, piksel) : null;
}
