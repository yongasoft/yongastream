// Sohbet'in ayrı penceresi (iş kartı PB, S2): bilgisayarda Sohbet bölümü kendi penceresine alınır. Pencere programın kendi sayfasını
// aynı adresle açar ("?pencere=sohbet"); sayfa bu kipte sadece Sohbet'i gösterir (arayuz/js/sohbet-pencere.js), akış aynı yoldan gelir.
// Pencere belleği: yeri, boyu, "her zaman üstte" seçimi ve açık olup olmadığı masaustu.json'da (ana.mjs tercihOku/tercihYaz). Kayıtlı yer
// hiçbir ekrana düşmüyorsa (ekran söküldü) yer unutulur, boy kalır. Program kapanırken açıksa bir sonraki açılışta yine açılır.
// GÜVENLİK: yeni adres, yeni yetki yok. Pencere sadece programın kendi sayfasını gösterir; dış bağlantılar tarayıcıda açılır, başka
// sayfaya gidilmez (kural ana pencereyle ortak: gezinme.mjs). ana.mjs bu pencereye yerel belirteci ve pencere tuşlarını verir; dosya seçme, rapor kaydetme gibi işleri vermez.
import { gezinmeKur } from "./gezinme.mjs";

export const EN_KUCUK = Object.freeze({ width: 300, height: 360 });
export const VARSAYILAN = Object.freeze({ width: 420, height: 720 });
const sayi = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);

// Kayıtlı yer ve boydan açılacak pencerenin ölçüsü (alanlar: ekranların çalışma alanları, { x, y, width, height })
export function sohbetPencereYeri(k, alanlar) {
  const s = { width: VARSAYILAN.width, height: VARSAYILAN.height };
  const g = sayi(k && k.width), y = sayi(k && k.height);
  if (g && y) { s.width = Math.max(EN_KUCUK.width, Math.min(g, 10000)); s.height = Math.max(EN_KUCUK.height, Math.min(y, 10000)); }
  const x = sayi(k && k.x), yy = sayi(k && k.y);
  if (x === null || yy === null) return s;
  // Pencerenin üst kenarının (sürüklenen çubuğu) en az 80 piksellik parçası bir ekranın içinde kalıyorsa yer korunur
  const gorunur = (alanlar || []).some((a) => yy >= a.y && yy < a.y + a.height - 32 && Math.min(x + s.width, a.x + a.width) - Math.max(x, a.x) >= 80);
  if (gorunur) { s.x = x; s.y = yy; }
  return s;
}

export function sohbetPenceresiKur({ BrowserWindow, screen, shell, tercihOku, tercihYaz, adres, onyukle, simge, zemin, cikiliyor, anaPencere, gunlugeYaz, gizli, kokenler = () => [] }) {
  let w = null;
  function kayit() { const t = tercihOku(); return t.sohbetPencere && typeof t.sohbetPencere === "object" ? t.sohbetPencere : {}; }
  function kaydet(ek) { const t = tercihOku(); t.sohbetPencere = Object.assign({}, kayit(), ek); tercihYaz(t); }
  const acikMi = () => !!w && !w.isDestroyed();
  function durum() { return { acik: acikMi(), ustte: !!kayit().ustte }; }
  // Ana pencere ve sohbet penceresi aynı anda öğrenir (ana pencerede akışın yerine "ayrı pencerede" durumu)
  function durumGonder() {
    const d = durum();
    for (const p of [anaPencere(), w]) if (p && !p.isDestroyed()) p.webContents.send("sohbet-pencere-durum", d);
  }
  function yerSakla(p) {
    if (!p || p.isDestroyed()) return;
    const b = p.getNormalBounds(); // büyütülmüş ya da küçültülmüşken de son normal yer ve boy
    kaydet({ x: b.x, y: b.y, width: b.width, height: b.height });
  }
  function ac() {
    if (acikMi()) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); return durum(); }
    const k = kayit(), ana = adres();
    let alanlar = []; try { alanlar = screen.getAllDisplays().map((d) => d.workArea); } catch { /* ekran bilgisi yok: ortada açılır */ }
    const bu = w = new BrowserWindow({
      ...sohbetPencereYeri(k, alanlar), minWidth: EN_KUCUK.width, minHeight: EN_KUCUK.height, title: "yongastream", icon: simge,
      backgroundColor: zemin, autoHideMenuBar: true, show: false, frame: false, alwaysOnTop: !!k.ustte,
      webPreferences: { preload: onyukle, contextIsolation: true, sandbox: true, nodeIntegration: false },
    });
    bu.removeMenu();
    kaydet({ acik: true });
    gezinmeKur(bu.webContents, { ana: () => ana, disAc: (url) => shell.openExternal(url), kokenler });
    const buyukGonder = () => { if (!bu.isDestroyed()) bu.webContents.send("pencere-durum", bu.isMaximized()); };
    bu.on("maximize", buyukGonder); bu.on("unmaximize", buyukGonder);
    bu.once("ready-to-show", () => { if (!gizli && !bu.isDestroyed()) bu.show(); });
    // Kapanınca yeri saklanır; program kapanırken kapandıysa "açık" kalır (sonraki açılışta yine açılsın)
    bu.on("close", () => { yerSakla(bu); kaydet({ acik: !!cikiliyor() }); });
    bu.on("closed", () => { if (w === bu) w = null; durumGonder(); });
    bu.webContents.on("render-process-gone", (_e, d) => { if (gunlugeYaz) gunlugeYaz("hata", "Sohbet penceresinin süreci kapandı", d && d.reason); }); // dil-tr
    bu.loadURL(ana + "?pencere=sohbet");
    durumGonder();
    return durum();
  }
  function kapat() { if (acikMi()) w.close(); return durum(); }
  function ustte(acik) {
    kaydet({ ustte: !!acik });
    if (acikMi()) w.setAlwaysOnTop(!!acik);
    durumGonder();
    return durum();
  }
  // İstek bu pencerenin kendi sayfasından mı (ana.mjs gonderenBizMi'nin bu pencere için olanı)
  function gonderenMi(e) {
    return acikMi() && e.sender === w.webContents && !!e.senderFrame && typeof e.senderFrame.url === "string" && e.senderFrame.url.startsWith(adres());
  }
  function acilistaAc() { if (kayit().acik) ac(); }
  return { ac, kapat, ustte, durum, durumGonder, gonderenMi, acilistaAc, pencere: () => (acikMi() ? w : null) };
}
