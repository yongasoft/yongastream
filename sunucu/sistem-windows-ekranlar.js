// yongastream · sistem-windows-ekranlar.js · Ekranlar ve pencere yerleştirme: monitörler, pencereyi başka monitöre taşıma, monitörde yerleştirme, programı öne alma.
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import crypto from "node:crypto";
import koffi from "koffi";
import { user32 } from "./sistem-windows-ortak.js";
import { basili, gonder, oneGelmeyeIzinVer, tusGirdisi } from "./sistem-windows-girdi.js";
import { GetForegroundWindow, acikProgramlar, gorunurPencereler } from "./sistem-windows-programlar.js";
import { IsIconic, IsWindow, SW_RESTORE, SetForegroundWindow, ShowWindow } from "./sistem-windows-surecler.js";

// =====================================================================
// PENCERE YERLEŞTİRME (4d ek): monitörler, pencereyi başka monitöre taşıma, monitörde yerleştirme.
// Pencere öne alınmaz, odak değişmez: SetWindowPos SWP_NOACTIVATE | SWP_NOZORDER; büyütülmüş/küçültülmüş pencere
// SetWindowPlacement SW_SHOWNOACTIVATE ile. Büyütülmüş pencere büyük haliyle taşınır (geri alıp yeniden büyütmek öne alırdı).
// Tek istisna yerleşimdeki "tam": gerçek büyütme (SW_MAXIMIZE; aşağıda yerlestir'deki nota bak). Koordinatlar fiziksel piksel
// (Electron ana süreci monitör başına DPI farkındadır; düz Node'da denerken koordinatlar ölçeğe göre küçültülmüş gelir).
// Monitörler EnumDisplayMonitors ile okunur: geri çağrı aynı iş parçacığında, çağrı sürerken gelir (koffi.register ile kaydedilip
// hemen silinir); Windows'un başka iş parçacığından gelen bildirimlerinden farklıdır (ses bölümündeki uyarı bunun için değil).
// =====================================================================
const YS_RECT = koffi.struct("YS_RECT", { left: "int32", top: "int32", right: "int32", bottom: "int32" });
koffi.struct("YS_POINT", { x: "int32", y: "int32" });
koffi.struct("YS_MONITORINFO", { cbSize: "uint32", rcMonitor: "YS_RECT", rcWork: "YS_RECT", dwFlags: "uint32" });
koffi.struct("YS_WINDOWPLACEMENT", { length: "uint32", flags: "uint32", showCmd: "uint32", ptMinPosition: "YS_POINT", ptMaxPosition: "YS_POINT", rcNormalPosition: "YS_RECT" });
const MonitorProc = koffi.proto("int __stdcall YS_MonitorProc(void *mon, void *dc, YS_RECT *r, intptr_t veri)");
const EnumDisplayMonitors = user32.func("int __stdcall EnumDisplayMonitors(void *dc, void *kirp, YS_MonitorProc *islev, intptr_t veri)");
const GetMonitorInfoW = user32.func("int __stdcall GetMonitorInfoW(void *mon, _Inout_ YS_MONITORINFO *bilgi)");
const MonitorFromWindow = user32.func("void * __stdcall MonitorFromWindow(void *p, uint32 bayrak)");
const GetWindowRect = user32.func("int __stdcall GetWindowRect(void *p, _Out_ YS_RECT *r)");
const IsZoomed = user32.func("int __stdcall IsZoomed(void *p)");
const SetWindowPos = user32.func("int __stdcall SetWindowPos(void *p, void *sonra, int x, int y, int g, int y2, uint32 bayrak)");
const GetWindowPlacement = user32.func("int __stdcall GetWindowPlacement(void *p, _Inout_ YS_WINDOWPLACEMENT *yer)");
const SetWindowPlacement = user32.func("int __stdcall SetWindowPlacement(void *p, YS_WINDOWPLACEMENT *yer)");
let DwmCerceve = null; // pencerenin görünen çerçevesi (Windows 10/11'deki görünmez kenarlıklar hariç)
try { DwmCerceve = koffi.load("dwmapi.dll").func("int32 __stdcall DwmGetWindowAttribute(void *p, uint32 ozellik, _Out_ YS_RECT *deger, uint32 boyut)"); } catch { /* yoksa kenarlık düzeltilmez */ }
const MONITOR_DEFAULTTONEAREST = 2, MONITORINFOF_PRIMARY = 1, DWMWA_EXTENDED_FRAME_BOUNDS = 9;
const SWP_NOSIZE = 0x1, SWP_NOZORDER = 0x4, SWP_NOACTIVATE = 0x10, SWP_NOOWNERZORDER = 0x200, SW_SHOWNOACTIVATE = 4, SW_SHOWMINNOACTIVE_YER = 7, SW_MAXIMIZE = 3;
const SESSIZ = SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOOWNERZORDER;
const RECT_BOYUT = koffi.sizeof(YS_RECT), WP_BOYUT = koffi.sizeof("YS_WINDOWPLACEMENT");
const dikdortgen = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom, g: r.right - r.left, y: r.bottom - r.top });

// ---- Monitörün kendi adı ve kalıcı kimliği (QueryDisplayConfig + DisplayConfigGetDeviceInfo) ----
// Her etkin görüntü yolu için: kaynak adı ("\\.\DISPLAY1": GetMonitorInfo'nun szDevice'ı ile eşleşir), monitörün kendi adı
// ("DELL U2720Q") ve aygıt yolu. Aygıt yolu (ve seri no gibi bilgiler) bu dosyadan DIŞARI ÇIKMAZ: sadece SHA-256 özetinin ilk
// 16 hanesi kalıcı kimlik olarak kullanılır (kabloyu başka girişe takınca değişebilir; o zaman kayıtlı ekran "takılı değil" sayılır,
// yanlış ekrana gidilmez). Okunamazsa boş: adlar konuma göre verilir.
const GetDisplayConfigBufferSizes = user32.func("int32 __stdcall GetDisplayConfigBufferSizes(uint32 bayrak, _Out_ uint32 *yol, _Out_ uint32 *kip)");
const QueryDisplayConfig = user32.func("int32 __stdcall QueryDisplayConfig(uint32 bayrak, _Inout_ uint32 *yol, void *yollar, _Inout_ uint32 *kip, void *kipler, void *topoloji)");
const DisplayConfigGetDeviceInfo = user32.func("int32 __stdcall DisplayConfigGetDeviceInfo(void *paket)");
const GetMonitorInfoExW = user32.func("int __stdcall GetMonitorInfoW(void *mon, void *bilgi)");
const QDC_ONLY_ACTIVE_PATHS = 2, YOL_BOYUT = 72, KIP_BOYUT = 64;
function ekranAdlari() {
  const sonuc = new Map(); // "\\.\DISPLAY1" → { ad, kimlik }
  const np = [0], nk = [0];
  if (GetDisplayConfigBufferSizes(QDC_ONLY_ACTIVE_PATHS, np, nk) !== 0 || !np[0]) return sonuc;
  const yollar = Buffer.alloc(np[0] * YOL_BOYUT), kipler = Buffer.alloc(Math.max(1, nk[0]) * KIP_BOYUT);
  if (QueryDisplayConfig(QDC_ONLY_ACTIVE_PATHS, np, yollar, nk, kipler, null) !== 0) return sonuc;
  const yazi16 = (b, bas, uzun) => { const t = b.toString("utf16le", bas, bas + uzun); const i = t.indexOf("\0"); return (i >= 0 ? t.slice(0, i) : t).trim(); };
  for (let i = 0; i < np[0]; i++) {
    try {
      const o = i * YOL_BOYUT;
      // Kaynak adı (tip 1): başlık 20 bayt + 32 harf
      const k = Buffer.alloc(84);
      k.writeUInt32LE(1, 0); k.writeUInt32LE(84, 4); yollar.copy(k, 8, o, o + 8); k.writeUInt32LE(yollar.readUInt32LE(o + 8), 16);
      if (DisplayConfigGetDeviceInfo(k) !== 0) continue;
      const kaynak = yazi16(k, 20, 64);
      // Hedef (monitör) adı (tip 2): başlık + bayraklar + çıkış türü + EDID üretici/ürün + bağlantı no + 64 harf ad + 128 harf yol
      const h = Buffer.alloc(420), ho = o + 20;
      h.writeUInt32LE(2, 0); h.writeUInt32LE(420, 4); yollar.copy(h, 8, ho, ho + 8); h.writeUInt32LE(yollar.readUInt32LE(ho + 8), 16);
      if (DisplayConfigGetDeviceInfo(h) !== 0) continue;
      const ad = yazi16(h, 36, 128).replace(/[\u0000-\u001f]/g, "").slice(0, 60), aygit = yazi16(h, 164, 256);
      const kimlik = aygit ? crypto.createHash("sha256").update(aygit.toLowerCase()).digest("hex").slice(0, 16) : "";
      if (kaynak && !sonuc.has(kaynak)) sonuc.set(kaynak, { ad, kimlik });
    } catch { /* bu yol atlanır */ }
  }
  return sonuc;
}
function kaynakAdi(mon) {
  const b = Buffer.alloc(104); b.writeUInt32LE(104, 0);
  if (!GetMonitorInfoExW(mon, b)) return "";
  const t = b.toString("utf16le", 40, 104), i = t.indexOf("\0");
  return i >= 0 ? t.slice(0, i) : t;
}
const GENEL_AD = /generic|pnp|non-pnp|default monitor|varsayılan|genel/i;

// Monitörler: [{ anahtar, kimlik, ad, tam, calisma, birincil, dikey }], soldan sağa (aynı sütunda yukarıdan aşağı) sıralı.
// calisma: görev çubuğu hariç. anahtar: bu anki tanıtıcı (sadece karşılaştırma için); kimlik: kalıcı (yukarıda); ad: görünen ad
// (monitörün kendi adı; okunamaz ya da genelse konuma göre "Sol ekran"…; aynı modelden iki tane varsa yanına konum).
function monitorBilgisi(mon) {
  const b = { cbSize: koffi.sizeof("YS_MONITORINFO"), rcMonitor: {}, rcWork: {}, dwFlags: 0 };
  if (!mon || !GetMonitorInfoW(mon, b)) return null;
  const tam = dikdortgen(b.rcMonitor), calisma = dikdortgen(b.rcWork);
  let kaynak = "";
  try { kaynak = kaynakAdi(mon); } catch { /* ad konuma göre */ }
  return { anahtar: String(koffi.address(mon)), kaynak, tam, calisma, birincil: !!(b.dwFlags & MONITORINFOF_PRIMARY), dikey: tam.y > tam.g };
}
function konumAdlari(l) {
  if (l.length === 1) return ["Ekran"];
  if (l.length > 3) return l.map((m, i) => "Ekran " + (i + 1));
  // Üst üste mi (hepsi aynı sütunda: yatay aralıkları örtüşüyor) yoksa yan yana mı
  const ustUste = l.every((m) => l.every((n) => m.tam.l < n.tam.r && n.tam.l < m.tam.r));
  if (ustUste) {
    const s = l.slice().sort((a, b) => a.tam.t - b.tam.t), ad = l.length === 2 ? ["Üst ekran", "Alt ekran"] : ["Üst ekran", "Orta ekran", "Alt ekran"];
    return l.map((m) => ad[s.indexOf(m)]);
  }
  return l.length === 2 ? ["Sol ekran", "Sağ ekran"] : ["Sol ekran", "Orta ekran", "Sağ ekran"];
}
export function monitorler() {
  const l = [];
  const cb = koffi.register((mon) => { try { const m = monitorBilgisi(mon); if (m) l.push(m); } catch { /* atlanır */ } return 1; }, koffi.pointer(MonitorProc));
  try { EnumDisplayMonitors(null, null, cb, 0); } finally { koffi.unregister(cb); }
  l.sort((a, b) => (a.tam.l - b.tam.l) || (a.tam.t - b.tam.t));
  let adlar = new Map();
  try { adlar = ekranAdlari(); } catch { /* konuma göre */ }
  const konum = konumAdlari(l);
  l.forEach((m, i) => {
    const e = adlar.get(m.kaynak) || {};
    m.kimlik = e.kimlik || "";
    m.konum = konum[i];
    m.model = e.ad && !GENEL_AD.test(e.ad) ? e.ad : "";
  });
  l.forEach((m) => {
    const ayni = m.model && l.filter((n) => n.model === m.model).length > 1;
    m.ad = m.model ? (ayni ? m.model + " (" + m.konum.replace(/ ekran$/, "").toLocaleLowerCase("tr") + ")" : m.model) : m.konum;
    delete m.kaynak;
  });
  return l;
}
export function monitorSayisi() { try { return monitorler().length; } catch { return 1; } }
function penceresiMonitoru(p) { return monitorBilgisi(MonitorFromWindow(p, MONITOR_DEFAULTTONEAREST)); }

// Görünmez kenarlıklar: pencere dikdörtgeni ile görünen çerçeve arasındaki fark (her kenar için, piksel)
function kenarlar(p) {
  const w = {}, f = {};
  if (!GetWindowRect(p, w)) return { l: 0, t: 0, r: 0, b: 0, w: null };
  const pr = dikdortgen(w);
  if (!DwmCerceve || DwmCerceve(p, DWMWA_EXTENDED_FRAME_BOUNDS, f, RECT_BOYUT) < 0) return { l: 0, t: 0, r: 0, b: 0, w: pr, gorunen: pr };
  const gr = dikdortgen(f);
  return { l: gr.l - pr.l, t: gr.t - pr.t, r: pr.r - gr.r, b: pr.b - gr.b, w: pr, gorunen: gr };
}
// Pencerenin GÖRÜNEN çerçevesini r'ye (ekran koordinatı) koyar; öne almaz. İKİ ADIM:
//  1) Büyütülmüş/küçültülmüşse öne almadan normal hale getirilir (SetWindowPlacement; normal konum "çalışma alanı" koordinatıdır:
//     birincil monitörün çalışma alanının sol üstüne göre); değilse sadece hedefin köşesine taşınır (boyut aynı). Böylece pencere
//     hedef monitöre geçer; ölçeği farklı monitörde Windows/program boyutu yeniden ölçekler.
//  2) Pencere artık normal durumda ve hedef monitördeyken görünmez kenarlıklar YENİDEN ölçülür ve görünen çerçeve r'ye oturtulur.
// (Önceden kenarlık tek seferde ve büyütülmüş durumdayken ölçülüyordu: büyütülmüş pencere her yönde ~13 px taşar, normal pencerenin
// görünmez kenarı sağ/sol/altta ~11, üstte 0'dır; fark pencereyi yan monitöre kaydırıyordu.) Dönen: true/false (yönetici penceresi → false).
function konumla(p, r) {
  if (IsZoomed(p) || IsIconic(p)) {
    const wp = { length: WP_BOYUT, flags: 0, showCmd: 0, ptMinPosition: {}, ptMaxPosition: {}, rcNormalPosition: {} };
    if (!GetWindowPlacement(p, wp)) return false;
    const bir = monitorler().find((m) => m.birincil);
    const ox = bir ? bir.calisma.l - bir.tam.l : 0, oy = bir ? bir.calisma.t - bir.tam.t : 0;
    wp.length = WP_BOYUT; wp.flags = 0; wp.showCmd = SW_SHOWNOACTIVATE;
    wp.rcNormalPosition = { left: r.l - ox, top: r.t - oy, right: r.l + r.g - ox, bottom: r.t + r.y - oy };
    if (!SetWindowPlacement(p, wp)) return false;
  } else if (!SetWindowPos(p, null, Math.round(r.l), Math.round(r.t), 0, 0, SESSIZ | SWP_NOSIZE)) return false;
  const k = kenarlar(p);
  return !!SetWindowPos(p, null, Math.round(r.l - k.l), Math.round(r.t - k.t), Math.round(r.g + k.l + k.r), Math.round(r.y + k.t + k.b), SESSIZ);
}
function pencereBul(exe) { return acikProgramlar({ baslikYok: true }).find((x) => x.exe === exe) || null; }

// Programın penceresini sıradaki monitöre taşır (son monitörden sonra ilkine). Oran korunur: pencerenin kaynak monitörün çalışma
// alanındaki yeri ve boyu hedef monitörün çalışma alanına aynı oranla sığdırılır. Dönen: "tamam" | "yok" | "tek" | "yonetici" | "engel".
export function pencereDigerEkrana(exe) {
  const w = pencereBul(exe);
  if (!w || !IsWindow(w.pencere)) return "yok";
  if (w.yonetici) return "yonetici";
  const l = monitorler();
  if (l.length < 2) return "tek";
  const simdi = penceresiMonitoru(w.pencere);
  const i = Math.max(0, l.findIndex((m) => simdi && m.anahtar === simdi.anahtar));
  return monitoreTasi(w.pencere, l, (i + 1) % l.length);
}
// Pencereyi l[hedef] monitörüne taşır (l: monitorler()). Zaten oradaysa bir şey yapmaz. Öne almaz.
function monitoreTasi(p, l, hedef) {
  const simdi = penceresiMonitoru(p);
  const i = Math.max(0, l.findIndex((m) => simdi && m.anahtar === simdi.anahtar));
  if (i === hedef) return "tamam";
  const kay = l[i].calisma, hed = l[hedef].calisma;
  if (IsZoomed(p)) {
    // Büyük haliyle hedef monitörün çalışma alanına; öne almaz. İki adım: önce köşeye (boyut aynı) → pencere hedef monitöre geçer,
    // sonra taşan kenarlıklar orada yeniden ölçülüp boyut verilir (ölçeği farklı monitörde kenarlık kalınlığı değişir).
    if (!SetWindowPos(p, null, hed.l, hed.t, 0, 0, SESSIZ | SWP_NOSIZE)) return "engel";
    const k = kenarlar(p);
    return SetWindowPos(p, null, hed.l - k.l, hed.t - k.t, hed.g + k.l + k.r, hed.y + k.t + k.b, SESSIZ) ? "tamam" : "engel";
  }
  let r;
  if (IsIconic(p)) {
    // Küçültülmüş: normal konumu hedefe taşınır, küçük kalır (öne almadan)
    const wp = { length: WP_BOYUT, flags: 0, showCmd: 0, ptMinPosition: {}, ptMaxPosition: {}, rcNormalPosition: {} };
    if (!GetWindowPlacement(p, wp)) return "engel";
    const n = dikdortgen(wp.rcNormalPosition), sx = hed.g / kay.g, sy = hed.y / kay.y;
    const bir = l.find((m) => m.birincil), ox = bir ? bir.calisma.l - bir.tam.l : 0, oy = bir ? bir.calisma.t - bir.tam.t : 0;
    const g = Math.min(hed.g, Math.round(n.g * sx)), y = Math.min(hed.y, Math.round(n.y * sy));
    const x = Math.max(hed.l, Math.min(hed.r - g, Math.round(hed.l + (n.l + ox - kay.l) * sx)));
    const t = Math.max(hed.t, Math.min(hed.b - y, Math.round(hed.t + (n.t + oy - kay.t) * sy)));
    wp.length = WP_BOYUT; wp.flags = 0; wp.showCmd = SW_SHOWMINNOACTIVE_YER;
    wp.rcNormalPosition = { left: x - ox, top: t - oy, right: x + g - ox, bottom: t + y - oy };
    return SetWindowPlacement(p, wp) ? "tamam" : "engel";
  }
  const k = kenarlar(p), gr = k.gorunen;
  if (!gr) return "engel";
  const sx = hed.g / kay.g, sy = hed.y / kay.y;
  const g = Math.max(100, Math.min(hed.g, Math.round(gr.g * sx))), y = Math.max(80, Math.min(hed.y, Math.round(gr.y * sy)));
  const x = Math.max(hed.l, Math.min(hed.r - g, Math.round(hed.l + (gr.l - kay.l) * sx)));
  const t = Math.max(hed.t, Math.min(hed.b - y, Math.round(hed.t + (gr.t - kay.t) * sy)));
  r = { l: x, t, g, y };
  return konumla(p, r) ? "tamam" : "engel";
}

// ---- Monitörde yerleştirme. Adlar SABİT; telefon sadece bunlardan birini yollar. [sol, üst, genişlik, yükseklik] çalışma alanının oranı.
// "tam": GERÇEK büyütme. Önce pencere (öne almadan) o monitörün çalışma alanına konur ki Windows onu o monitörde büyütsün, sonra
// ShowWindow(SW_MAXIMIZE). Büyütülmemiş tam boy pencerenin Windows gölgesi çerçevenin dışına, yandaki monitöre düşüyordu (dikey
// monitör solda: gölge sağdaki monitörde "taşma" gibi görünüyordu). SW_MAXIMIZE pencereyi etkinleştirmek ister; Windows, öndeki
// program (oyun) başka süreçteyken ve bu program o an öne alma iznine sahip değilken öne almaya izin vermez (öne alma yine
// engellenir, görev çubuğunda yanıp sönebilir). Bu davranış denenmedi.
const YERLESIM = { tam: [0, 0, 1, 1], sol: [0, 0, 0.5, 1], sag: [0.5, 0, 0.5, 1], ust: [0, 0, 1, 0.5], alt: [0, 0.5, 1, 0.5],
  ust3: [0, 0, 1, 1 / 3], orta3: [0, 1 / 3, 1, 1 / 3], alt3: [0, 2 / 3, 1, 1 / 3] };
const YATAY_YERLESIM = ["tam", "sol", "sag"], DIKEY_YERLESIM = ["tam", "ust", "alt", "ust3", "orta3", "alt3"];
export function yerlesimGecerli(ad) { return typeof ad === "string" && Object.prototype.hasOwnProperty.call(YERLESIM, ad); }
// Her pencereli program için, penceresinin O AN bulunduğu monitörün duruşuna göre seçenekler: { exe: [ad] }
export function pencereYerlesimleri() {
  const s = {};
  for (const w of acikProgramlar({ baslikYok: true })) {
    try { const m = penceresiMonitoru(w.pencere); if (m) s[w.exe] = m.dikey ? DIKEY_YERLESIM : YATAY_YERLESIM; } catch { /* atlanır */ }
  }
  return s;
}
// Pencereler paneli (iş kartı L): her pencereli programın en üstteki penceresinin O AN bulunduğu monitör: { exe: sıra no } (1'den,
// monitorler() sırası: soldan sağa). Küçültülmüş pencere, küçültülmeden önceki yerine göre sayılır (Windows'un kendi kuralı).
export function pencereMonitorleri() {
  const l = monitorler(), s = {};
  for (const w of acikProgramlar({ baslikYok: true })) {
    try { const m = penceresiMonitoru(w.pencere), i = m ? l.findIndex((x) => x.anahtar === m.anahtar) : -1; if (i >= 0) s[w.exe] = i + 1; } catch { /* atlanır */ }
  }
  return s;
}
// Dönen: "tamam" | "yok" | "yonetici" | "uymaz" (bu monitörde o seçenek yok) | "engel"
export function pencereYerlestir(exe, ad) {
  if (!yerlesimGecerli(ad)) return "uymaz";
  const w = pencereBul(exe);
  if (!w || !IsWindow(w.pencere)) return "yok";
  if (w.yonetici) return "yonetici";
  return yerlestir(w.pencere, ad);
}
function yerlestir(p, ad) {
  const m = penceresiMonitoru(p);
  if (!m || !(m.dikey ? DIKEY_YERLESIM : YATAY_YERLESIM).includes(ad)) return "uymaz";
  const c = m.calisma, [x, y, g, h] = YERLESIM[ad];
  if (ad === "tam") {
    if (IsZoomed(p)) return "tamam"; // zaten bu monitörde büyütülmüş
    if (!konumla(p, { l: c.l, t: c.t, g: c.g, y: c.y })) return "engel";
    ShowWindow(p, SW_MAXIMIZE);
    return IsZoomed(p) ? "tamam" : "engel";
  }
  const l = Math.round(c.l + x * c.g), t = Math.round(c.t + y * c.y), r = Math.round(c.l + (x + g) * c.g), b = Math.round(c.t + (y + h) * c.y);
  return konumla(p, { l, t, g: r - l, y: b - t }) ? "tamam" : "engel";
}

// ---- Başlat listesi: "şu ekranda, şu yerleşimde aç" (4d ek). Taşıma/yerleştirme yukarıdaki işlevlerle yapılır.
// adres: programPencereleri()'nin verdiği tanıtıcı (yeni açılan pencere); boşsa programın en üstteki penceresi (zaten açıktı).
// Pencere O AN o programa ait görünen pencereler arasında yeniden aranır (eski tanıtıcıya güvenilmez). ekran: 1'den başlar,
// monitörler soldan sağa; 0 = taşıma yok. Kayıtlı ekran şu an takılı değilse taşınmaz ("ekranYok"); yerleşim o ekrana uymuyorsa
// yapılmaz. Dönen: "tamam" | "yok" | "yonetici" | "ekranYok" | "uymaz" | "engel".
export function baslatPenceresiniKoy(exe, adres, ekran, ad) {
  let p = null, yon = false;
  gorunurPencereler((x, s) => {
    if (p || s.exe !== exe) return;
    if (!adres || String(koffi.address(x)) === String(adres)) { p = x; yon = s.yonetici; }
  });
  if (!p || !IsWindow(p)) return "yok";
  if (yon) return "yonetici";
  let d = "tamam";
  if (ekran > 0) {
    const l = monitorler();
    if (ekran > l.length) return "ekranYok";
    d = monitoreTasi(p, l, ekran - 1);
    if (d !== "tamam") return d;
  }
  if (ad && yerlesimGecerli(ad)) d = yerlestir(p, ad);
  return d;
}
// Düzenleyici'deki seçim için: takılı monitörler soldan sağa { no, dikey, g, y } ve her duruşta uygun yerleşimler
// kimlik: kalıcı özet (aygıt yolu değil); ad: görünen ad; ana: Windows'un ana ekranı
export function monitorOzeti() {
  return { monitorler: monitorler().map((m, i) => ({ no: i + 1, kimlik: m.kimlik, ad: m.ad, dikey: m.dikey, ana: m.birincil })),
    yatay: YATAY_YERLESIM, dikey: DIKEY_YERLESIM };
}

// Programın penceresini öne alır: o programın ŞU AN en üstteki penceresi yeniden bulunur (eski tanıtıcıya güvenilmez).
// Küçültülmüşse geri açılır. Windows arka plandaki programın öne almasını kısıtlar: önce boş fare girdisi + izin denenir,
// olmazsa bilinen kısa Alt basımı yolu (Alt basılıyken SetForegroundWindow; GERÇEK TUŞ gönderir). Dönen: "tamam" | "yok" | "engel".
function ayniPencere(a, b) { try { return !!a && !!b && koffi.address(a) === koffi.address(b); } catch { return false; } }
export function programiOneAl(exe) {
  const p = (acikProgramlar({ baslikYok: true }).find((x) => x.exe === exe) || {}).pencere;
  if (!p || !IsWindow(p)) return "yok";
  if (IsIconic(p)) ShowWindow(p, SW_RESTORE);
  oneGelmeyeIzinVer();
  if (SetForegroundWindow(p) && ayniPencere(GetForegroundWindow(), p)) return "tamam";
  const alt = "AltLeft";
  basili.add(alt);
  try {
    gonder([tusGirdisi(alt, false)]);
    SetForegroundWindow(p);
  } catch { /* aşağıda bırakılır */ }
  finally {
    try { gonder([tusGirdisi(alt, true)]); } catch { /* hepsiniBirak yine dener */ }
    basili.delete(alt);
  }
  return ayniPencere(GetForegroundWindow(), p) ? "tamam" : "engel";
}
