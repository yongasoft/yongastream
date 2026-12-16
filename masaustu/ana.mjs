// yongastream masaüstü programı (Electron)
// - Sunucuyu kendi içinde çalıştırır (ayrı siyah pencere ya da tarayıcı yok).
// - Pencere kapatılınca sistem tepsisinde çalışmaya devam eder (telefon bağlı kalsın); "Tamamen kapat" tepsiden.
// - Windows açılınca başlama: ilk açılışta sorulur, tepsiden ve Ayarlar'dan açılıp kapatılır.
import { app, BrowserWindow, Tray, Menu, dialog, nativeImage, shell, Notification, ipcMain, session, clipboard, ClipboardItem, screen } from "electron";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kullanilamazKur, yenidenBaslat } from "./kullanilamaz.mjs";
import { ekranGoruntusuKur, panoyaYaz } from "./ekran-goruntusu.mjs";
import { testPenceresiKur } from "./test-penceresi.mjs";
import { sohbetPenceresiKur } from "./sohbet-pencere.mjs";
import { gezinmeKur } from "./gezinme.mjs";
import { kapatOnayKur } from "./kapat-onay.mjs";

const BURASI = path.dirname(fileURLToPath(import.meta.url));
const AD = "yongastream";

// Aynı anda tek kopya: ikinci kez açılırsa var olan pencere öne gelir
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.setAppUserModelId("com.yongastream.app");

// Veri klasörü: %APPDATA%\yongastream\veri (sunucu da aynı yeri kullanır)
const KLASOR = path.join(app.getPath("appData"), AD);
process.env.YONGA_VERI = path.join(KLASOR, "veri");
const TERCIH = path.join(KLASOR, "masaustu.json");
function tercihOku() { try { return JSON.parse(fs.readFileSync(TERCIH, "utf8")); } catch { return {}; } }
function tercihYaz(t) { try { fs.mkdirSync(KLASOR, { recursive: true }); fs.writeFileSync(TERCIH, JSON.stringify(t, null, 2)); } catch { /* önemsiz */ } }

const gizliBasla = process.argv.includes("--gizli"); // Windows açılışında: sadece tepside başla
let pencere = null, tepsi = null, cikiliyor = false, sunucuBilgi = null, bosaltZamani = null, izBirak = null;
let oynaticiKokenleri = () => []; // yayın önizlemesinin resmî oynatıcıları; sunucu açılınca bağlanır (baglanti-onizleme.js)
const BOSALT_BEKLE_MS = 2 * 60 * 1000; // gizlenen pencere bu kadar sonra gerçekten kapatılır (bellek boşalır)
const simgeYolu = path.join(BURASI, "simge.png");
// Windows'ta pencere ve tepsi simgesi bütün boyutları içeren .ico'dan (16…256; görev çubuğu kendi boyutunu seçer, küçültülmüş PNG bulanıklaşmaz)
const pencereSimgesi = process.platform === "win32" ? path.join(BURASI, "simge.ico") : simgeYolu;
const ZEMIN = "#0b0e0f"; // pencere açılırken görünen zemin (tasarim.css --zemin); sayfa yüklenince motorun rengi geçerli

// Dil (MAKRO-PLAN.md §18): bilgisayarın seçtiği dil (Ayarlar → Dil, ortak ayar V.dil), "oto" ise Windows'un dili, programda yoksa İngilizce.
// Dil dosyaları sunucu başladıktan sonra yüklenir (sunucu/dil.js); yüklenemezse Türkçe.
let dilMod = null, ayarMod = null;
async function dilYukle() {
  try { dilMod = dilMod || await import("../sunucu/dil.js"); } catch { /* Türkçe kalır */ }
  try { ayarMod = ayarMod || await import("../sunucu/ayarlar.js"); } catch { /* sistem dili */ }
}
function dilKodu() {
  if (!dilMod) return "tr";
  try { const V = ayarMod && ayarMod.ortakAl().V; if (V && V.dil && V.dil !== "oto" && dilMod.dilGecerli(V.dil)) return V.dil; } catch { /* sistem dili */ }
  return dilMod.sistemDili();
}
// Windows'un dil listesi, sayfanın gördüğü sırayla (navigator.languages): sunucu başlamadan bildirilir, üçü de aynı dili seçsin (sunucu/dil.js)
function sistemDilleriniBildir() {
  process.env.YONGA_SISTEM_DILLERI = [app.getLocale(), ...app.getPreferredSystemLanguages()].join(",");
}
function T(anahtar, d) { return dilMod ? dilMod.T(dilKodu(), anahtar, d) : anahtar; }

// Sürekli hata günlüğü (sunucu/kayit.js; HG): ana sürecin olayları "ana" tarafı olarak aynı günlüğe yazılır. Sunucu yüklenince bağlanır;
// yüklenemezse (program açılamadıysa) sadece ekrana. Dışarı hiçbir şey gönderilmez.
let gunluk = null;
function gunlugeYaz(tur, mesaj, ek) { try { if (gunluk) gunluk.kayit.taraftan("ana", tur, mesaj, ek); } catch { /* günlük yoksa program durmasın */ } }
function adim(a) { try { if (gunluk) gunluk.kayit.adim("pencere " + a); } catch { /* önemsiz */ } }

// "Program kullanılamaz" penceresi (HG 3. parça; masaustu/kullanilamaz.mjs): pencere çökünce, uzun donunca, program başlatılamayınca;
// açılamadıysa bir sonraki açılışta. "Yeniden başlat" programı kapatıp açar; başlatılamadı penceresi kapanınca program kapanır.
const kullanilamaz = kullanilamazKur({
  veri: () => process.env.YONGA_VERI, T, dil: () => dilKodu(), dilHazir: () => dilYukle(), gunluk: () => gunluk,
  kaydet: (sahip, ad, metin) => raporYaz(sahip, ad, metin), simge: pencereSimgesi, zemin: ZEMIN,
  cikiliyor: () => cikiliyor,
  yenidenBaslat: () => { cikiliyor = true; yenidenBaslat(app); }, // donmuş pencere de zorla kapanır
  kapandi: (d) => { if (d && d.neden === "baslatilamadi" && !d.gecen) { cikiliyor = true; app.quit(); } },
});

function otomatikMi() { return app.getLoginItemSettings().openAtLogin; }
function otomatikAyarla(acik) {
  app.setLoginItemSettings({ openAtLogin: !!acik, args: ["--gizli"] });
  tepsiMenusu();
  return otomatikMi();
}

// Gizli pencerenin sayfasını (renderer) kapatır: bellek boşalır, tepsiden açınca yeni pencere kurulur. Ekranlar bölümünde
// kaydedilmemiş değişiklik varsa ya da sayfaya sorulamazsa gizli kalır ve bir süre sonra yine bakar.
function bosaltPlanla() {
  clearTimeout(bosaltZamani);
  bosaltZamani = setTimeout(async () => {
    const p = pencere;
    if (!p || p.isDestroyed() || p.isVisible() || cikiliyor) return;
    let degisti = true;
    try { degisti = await p.webContents.executeJavaScript('typeof ekranDegisti!=="undefined"&&ekranDegisti'); } catch { /* sorulamadı: gizli kalsın */ }
    if (p !== pencere || p.isDestroyed() || p.isVisible()) return;
    if (degisti !== false) return bosaltPlanla();
    adim("boşaltıldı"); // dil-tr
    if (izBirak) izBirak(); // bilerek kapatılıyor: çökme sayılmaz
    p.destroy(); // "close" olayını tetiklemez; "closed" pencere = null yapar
  }, BOSALT_BEKLE_MS);
}

function pencereAc(sayfa) {
  clearTimeout(bosaltZamani);
  if (pencere) {
    if (pencere.isMinimized()) pencere.restore();
    pencere.show(); pencere.focus();
    if (sayfa) pencere.webContents.executeJavaScript(sayfa).catch(() => {});
    return;
  }
  pencere = new BrowserWindow({
    width: 1360, height: 860, minWidth: 380, minHeight: 500, title: AD, icon: pencereSimgesi,
    backgroundColor: ZEMIN, autoHideMenuBar: true, show: false,
    frame: false, // kendi pencere çubuğu (Parca.pencereCubugu); kenardan boyutlandırma, Aero Snap ve klavye Windows'ta korunur
    webPreferences: { preload: path.join(BURASI, "onyukle.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  pencere.removeMenu();
  adim("açıldı"); // dil-tr
  izBirak = kullanilamaz.izle(pencere); // çökme ve uzun donma → "program kullanılamaz" penceresi
  // Pencere sürecinin sorunları günlüğe: donma (cevap vermiyor / yeniden cevap veriyor), ön yükleme hatası.
  // Pencere sürecinin çökmesi app "render-process-gone" ile yakalanır (aşağıda).
  pencere.webContents.on("unresponsive", () => gunlugeYaz("uyari", "Program penceresi cevap vermiyor (donma)")); // dil-tr
  pencere.webContents.on("responsive", () => gunlugeYaz("bilgi", "Program penceresi yeniden cevap veriyor")); // dil-tr
  pencere.webContents.on("preload-error", (_e, _yol, h) => gunlugeYaz("hata", "Pencerenin ön yükleme dosyası çalışmadı", h && h.stack || String(h))); // dil-tr
  const durumGonder = () => { if (pencere && !pencere.isDestroyed()) pencere.webContents.send("pencere-durum", pencere.isMaximized()); };
  pencere.on("maximize", durumGonder); pencere.on("unmaximize", durumGonder);
  pencere.loadURL(`http://localhost:${sunucuBilgi.port}/`);
  pencere.once("ready-to-show", () => {
    pencere.show();
    if (sayfa) pencere.webContents.executeJavaScript(sayfa).catch(() => {});
  });
  // Sayfadaki dış bağlantılar (rehber, bağış…) normal tarayıcıda açılır; program içinde başka site açılmaz
  // (gezinme.mjs; gömülü çerçeveler dahil, Sohbet'in ayrı penceresiyle aynı kural)
  gezinmeKur(pencere.webContents, { ana: () => `http://localhost:${sunucuBilgi.port}/`, disAc: (url) => shell.openExternal(url), kokenler: () => oynaticiKokenleri() });
  // Kendi sunucusundaki olmayan ya da hatalı bir sayfaya gidilirse (ör. pakette bulunmayan tasarım vitrini: 404) çerçevesiz pencerede
  // geri dönüşü olmayan boş ekranda kalınmaz: arayüze dönülür. Sadece kendi adresi; arayüzün kendisi açılamıyorsa dokunulmaz (döngü olmasın).
  const anaAdres = `http://localhost:${sunucuBilgi.port}/`;
  const arayuzeDon = (url) => {
    if (!pencere || pencere.isDestroyed()) return;
    let yol = ""; try { yol = new URL(url).pathname; } catch { yol = "?"; }
    gunlugeYaz("uyari", "Açılamayan sayfadan arayüze dönüldü", yol); // dil-tr
    pencere.loadURL(anaAdres);
  };
  const donulecekMi = (url) => typeof url === "string" && url.startsWith(anaAdres) && url !== anaAdres && !url.startsWith(anaAdres + "?") && !url.startsWith(anaAdres + "#");
  pencere.webContents.on("did-navigate", (_e, url, kod) => { if (kod >= 400 && donulecekMi(url)) arayuzeDon(url); });
  pencere.webContents.on("did-fail-load", (_e, kod, _a, url, anaCerceve) => { if (anaCerceve && kod !== -3 && donulecekMi(url)) arayuzeDon(url); });
  // Kapatınca tepsiye iner; ilk seferde bunu söyler
  pencere.on("close", (e) => {
    if (cikiliyor) return;
    e.preventDefault();
    pencere.hide();
    adim("gizlendi"); // dil-tr
    bosaltPlanla();
    const t = tercihOku();
    if (!t.tepsiBildirildi) {
      t.tepsiBildirildi = true; tercihYaz(t);
      new Notification({ title: T("masaustu.arkaPlanda", { ad: AD }), body: T("masaustu.arkaPlandaMetin"), icon: simgeYolu }).show();
    }
  });
  pencere.on("closed", () => { clearTimeout(bosaltZamani); pencere = null; });
}

// "Tamamen kapat": yayındayken önce sorar (kapat-onay.mjs)
const kapatIste = kapatOnayKur({ dialog, T, ad: AD, yayin: async () => (await import("../sunucu/yayin-durumu.js")).yayinDurumu(),
  kapat: () => { cikiliyor = true; app.quit(); } });

// Menü her sağ tıkta yeniden kurulur: dil değişince de güncel
function tepsiMenusu() {
  if (!tepsi) return;
  tepsi.setToolTip(T("masaustu.ipucu", { ad: AD }));
  return Menu.buildFromTemplate([
    { label: T("masaustu.ac"), click: () => pencereAc() },
    { label: T("masaustu.telefonuBagla"), click: () => pencereAc('ayarGrup="cihaz"; bolumAc("ayar");') },
    { type: "separator" },
    { label: T("masaustu.windowsBaslat"), type: "checkbox", checked: otomatikMi(), click: (m) => otomatikAyarla(m.checked) },
    { type: "separator" },
    { label: T("masaustu.tamamenKapat"), click: () => kapatIste() },
  ]);
}

function tepsiKur() {
  tepsi = new Tray(nativeImage.createFromPath(pencereSimgesi).resize({ width: 16, height: 16 }));
  tepsi.setToolTip(AD);
  tepsi.on("click", () => pencereAc());
  tepsi.on("right-click", () => { const m = tepsiMenusu(); if (m) tepsi.popUpContextMenu(m); });
  tepsiMenusu();
}

// İlk açılışta bir kez: "Windows açılınca başlasın mı?" (varsayılan: hayır)
async function otomatikSor() {
  const t = tercihOku();
  if (t.otomatikSoruldu) return;
  const r = await dialog.showMessageBox(pencere || undefined, {
    type: "question", title: AD, buttons: [T("masaustu.hayir"), T("masaustu.evetBaslasin")], defaultId: 0, cancelId: 0,
    message: T("masaustu.otoSoru"),
    detail: T("masaustu.otoAciklama"),
  });
  otomatikAyarla(r.response === 1);
  t.otomatikSoruldu = true; tercihYaz(t);
}

// İstek programın kendi penceresindeki, programın kendi sayfasından mı geliyor (başka çerçeve ya da sayfa değil)?
const bizimAdres = (url) => !!sunucuBilgi && typeof url === "string" && url.startsWith(`http://localhost:${sunucuBilgi.port}/`);
function gonderenBizMi(e) { return !!pencere && e.sender === pencere.webContents && !!e.senderFrame && bizimAdres(e.senderFrame.url); }
// Sohbet'in ayrı penceresi (iş kartı PB, S2; masaustu/sohbet-pencere.mjs): aynı sayfa, sadece Sohbet. Ona sadece yerel belirteç, kendi
// pencere tuşları ve kendi aç/kapat/üstte işi verilir; dosya seçme, rapor, ekran görüntüsü gibi işler sadece ana pencereden.
const sohbetPenceresi = sohbetPenceresiKur({ BrowserWindow, screen, shell, tercihOku, tercihYaz, adres: () => `http://localhost:${sunucuBilgi.port}/`,
  onyukle: path.join(BURASI, "onyukle.cjs"), simge: pencereSimgesi, zemin: ZEMIN, cikiliyor: () => cikiliyor, anaPencere: () => pencere, gunlugeYaz, kokenler: () => oynaticiKokenleri() });
function gonderenPencereMi(e) { return gonderenBizMi(e) || sohbetPenceresi.gonderenMi(e); }
// Yerel belirteç (sunucu/guvenlik.js): sunucuya "bilgisayarın kendisi" olarak bağlanmak için. Sadece programın
// kendi penceresindeki kendi sayfasına verilir; diske, kayda ve telefona gitmez.
ipcMain.handle("yerel-belirtec", async (e) => {
  if (!gonderenPencereMi(e)) return "";
  try { return (await import("../sunucu/guvenlik.js")).YEREL_BELIRTEC; } catch { return ""; }
});
// Sayfa (Ayarlar → Genel) bu iki işlevi ve sorun raporunu kaydetmeyi, Düzenleyici (makro) dosya seçmeyi kullanır; başka hiçbir şey açılmaz
// Kendi pencere çubuğu: sadece programın kendi sayfasından; kapat eskisi gibi "close" (tepsiye iner)
ipcMain.handle("pencere", (e, is) => {
  const p = gonderenBizMi(e) ? pencere : sohbetPenceresi.gonderenMi(e) ? sohbetPenceresi.pencere() : null; // isteyen pencerenin kendisi
  if (!p) return false;
  if (is === "kucult") p.minimize();
  else if (is === "buyut") { if (p.isMaximized()) p.unmaximize(); else p.maximize(); }
  else if (is === "kapat") { p.close(); if (p.isDestroyed()) return false; } // sohbet penceresi gerçekten kapanır: sohbet yerine döner
  return p.isMaximized();
});
// Sohbet'i ayrı pencereye al / yerine al / her zaman üstte; dönüş { acik, ustte } (değişince iki pencereye de "sohbet-pencere-durum")
ipcMain.handle("sohbet-pencere", (e, is, deger) => {
  if (!gonderenPencereMi(e)) return null;
  if (is === "ac") return sohbetPenceresi.ac();
  if (is === "kapat") return sohbetPenceresi.kapat();
  if (is === "ustte") return sohbetPenceresi.ustte(deger === true);
  return sohbetPenceresi.durum();
});
ipcMain.handle("oto-al", (e) => gonderenBizMi(e) && otomatikMi());
ipcMain.handle("oto-ayarla", (e, acik) => gonderenBizMi(e) ? otomatikAyarla(acik) : otomatikMi());
// Makro "Aç" işlemi için dosya/klasör seçme penceresi: sadece programın kendi penceresindeki sayfadan, sadece seçilen yolu döner
ipcMain.handle("dosya-sec", async (e, klasor, tur) => {
  if (!gonderenBizMi(e)) return "";
  // ses efekti: uzantı listesi sunucu/islemler.js SES_UZANTILARI ile aynı. resim/medya: OBS kaynağı (Kaynak ekle; OBS'in açtığı türler)
  const SUZGEC = { ses: ["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus", "wma"], resim: ["png", "jpg", "jpeg", "gif", "bmp", "tga", "webp", "psd", "jxr"],
    medya: ["mp4", "mkv", "mov", "webm", "flv", "ts", "m4v", "avi", "gif", "mp3", "wav", "ogg", "aac", "m4a", "flac"] };
  const YAZI = { ses: ["masaustu.sesSec", "masaustu.sesDosyasi"], resim: ["masaustu.resimSec", "masaustu.resimDosyasi"], medya: ["masaustu.medyaSec", "masaustu.medyaDosyasi"] };
  const t = !klasor && Object.hasOwn(SUZGEC, String(tur)) ? tur : "";
  const s = await dialog.showOpenDialog(pencere, { title: klasor ? T("masaustu.klasorSec") : t ? T(YAZI[t][0]) : T("masaustu.programSec"), properties: [klasor ? "openDirectory" : "openFile"],
    ...(t ? { filters: [{ name: T(YAZI[t][1]), extensions: SUZGEC[t] }] } : {}) });
  return s.canceled || !s.filePaths.length ? "" : s.filePaths[0];
});
// "Sorun bildir" raporu (sunucu/sorun-bildir.js hazırlar ve süzer): kaydetme penceresi İndirilenler'de açılır, kullanıcı yeri seçer,
// dosya yazılır ve klasörü gösterilir. Sadece programın kendi penceresinden; ad sabit kalıpta, içerik düz yazı ve boyutu sınırlı.
// Sayfa yol veremez: yeri sadece kullanıcı kaydetme penceresinde seçer. Dönüş: "kaydedildi" | "vazgecti" | "hata"
// Ad: sorun raporu ya da yayın performans özeti (sunucu/performans.js; aynı ilke: kullanıcı yeri seçer, hiçbir yere gönderilmez)
const RAPOR_AD = /^yongastream-(sorun|deneme|performans)-\d{8}-\d{6}\.txt$/, RAPOR_EN_BUYUK = 4 * 1024 * 1024;
ipcMain.handle("rapor-kaydet", (e, ad, metin) => gonderenBizMi(e) ? raporYaz(pencere, ad, metin) : "hata");
// Kaydetme penceresi + yazma (program penceresi ve "kullanılamaz" penceresi ortak; sahip: kaydetme penceresinin bağlı olduğu pencere)
async function raporYaz(sahip, ad, metin) {
  if (typeof ad !== "string" || !RAPOR_AD.test(ad) || typeof metin !== "string" || metin.length > RAPOR_EN_BUYUK) return "hata";
  const s = await dialog.showSaveDialog(sahip && !sahip.isDestroyed() ? sahip : undefined, { title: T("masaustu.raporKaydet"), defaultPath: path.join(app.getPath("downloads"), ad),
    filters: [{ name: T("masaustu.yaziDosyasi"), extensions: ["txt"] }] });
  if (s.canceled || !s.filePath) return "vazgecti";
  const yol = /\.txt$/i.test(s.filePath) ? s.filePath : s.filePath + ".txt";
  try { fs.writeFileSync(yol, metin, "utf8"); } catch { return "hata"; }
  shell.showItemInFolder(yol);
  return "kaydedildi";
}

// Son kurgu işaretleri dosyasını klasöründe seçili göster (I6): sabit işlem, parametresiz; yol sunucunun belleğinden gelir,
// sayfadan ya da telefondan yol alınmaz. Sadece programın kendi penceresinden.
ipcMain.handle("kurgu-goster", async (e) => {
  if (!gonderenBizMi(e)) return false;
  try {
    const yol = (await import("../sunucu/kurgu.js")).sonKurguDosyasi();
    if (!yol || !/\.txt$/i.test(yol)) return false;
    shell.showItemInFolder(yol);
    return true;
  } catch { return false; }
});

// Ekran görüntüsü (Z7 E; masaustu/ekran-goruntusu.mjs): programın kendi penceresi, panoya ve sabit klasöre (veri klasöründe ekran-goruntuleri);
// sayfa yol veremez, sadece programın kendi penceresinden; dosya hiçbir yere gitmez, yedeğe girmez.
ekranGoruntusuKur({ ipcMain, shell, pano: panoyaYaz({ clipboard, ClipboardItem }), pencere: () => pencere, izinli: gonderenBizMi, veri: () => process.env.YONGA_VERI, gunlugeYaz });

app.on("second-instance", () => pencereAc());
app.on("window-all-closed", () => { /* tepside çalışmaya devam */ });
app.on("before-quit", () => { cikiliyor = true; });
// Düzgün kapanış: günlüğün bekleyen satırları yazılır, "açık" işareti kalkar (kalırsa sonraki açılışta "düzgün kapanmadı" yazılır)
app.on("will-quit", () => { try { if (gunluk) gunluk.kapanis(); } catch { /* önemsiz */ } });
// Pencere sürecinin ya da yardımcı süreçlerin (GPU, ağ…) çökmesi
app.on("render-process-gone", (_e, _wc, d) => gunlugeYaz("hata", "Program penceresinin süreci kapandı", `${d && d.reason} (çıkış kodu ${d && d.exitCode})`)); // dil-tr
app.on("child-process-gone", (_e, d) => { if (d && d.reason !== "clean-exit") gunlugeYaz("hata", "Yardımcı süreç kapandı: " + d.type, `${d.reason} (çıkış kodu ${d.exitCode})`); }); // dil-tr

app.whenReady().then(async () => {
  try { sistemDilleriniBildir(); } catch { /* sunucu bölge diline bakar */ }
  try {
    const s = await import("../sunucu/sunucu.js");
    sunucuBilgi = s.bilgi;
    try { gunluk = await import("../sunucu/kayit.js"); } catch { /* günlüksüz devam */ }
    await s.hazir;
    try { oynaticiKokenleri = (await import("../sunucu/baglanti-onizleme.js")).onizlemeKokenleri; } catch { /* önizleme açılmaz, program çalışır */ }
    await dilYukle();
    // Test botunun deneme penceresi (masaustu/test-penceresi.mjs): sunucudaki deneme bu işlevle açar
    try {
      (await import("../sunucu/test-botu-bilgisayar.js")).denemePenceresiBagla(testPenceresiKur({ BrowserWindow, adres: () => `http://localhost:${sunucuBilgi.port}/`,
        simge: pencereSimgesi, zemin: ZEMIN, anaPencere: () => pencere }));
    } catch { /* bağlanamazsa test botu bu bölümü "atlandı" gösterir */ }
    // Yedek geri yüklenince program kendini yeniden başlatır (sunucu/yedek-ortak.js): veriler açılışta yerine konur
    try {
      const yo = await import("../sunucu/yedek-ortak.js");
      yo.yenidenBaslatmaKur(() => { cikiliyor = true; app.relaunch(); app.quit(); });
      if (yo.sifirlandiMi()) { const t = tercihOku(); delete t.sohbetPencere; tercihYaz(t); } // Sohbet penceresi de ilk hâline (kart YD B1)
    } catch { /* yedek parçası yoksa geri yükleme "kapatıp aç" ile uygulanır */ }
  } catch (h) {
    gunlugeYaz("hata", "Program başlatılamadı", h && h.message); // dil-tr
    await dilYukle();
    // "Program kullanılamaz" penceresi (Sorun bildir / Yeniden başlat); kapanınca program kapanır. Açılamazsa eski uyarı kutusu.
    try { kullanilamaz.goster("baslatilamadi", false, h && h.dilAnahtar ? { anahtar: h.dilAnahtar, deger: h.dilDeger } : null); return; } catch { /* aşağıda */ }
    await dialog.showMessageBox({ type: "error", title: AD, message: dilMod ? T("masaustu.baslatilamadi") : "yongastream başlatılamadı", detail: h && h.dilAnahtar && dilMod ? T(h.dilAnahtar, h.dilDeger) : h.message }); // dil-tr
    cikiliyor = true; app.quit(); return;
  }
  // Sayfa kamera, mikrofon, konum, bildirim gibi izinleri alamaz; sadece panoya yazma ("Kopyala" düğmeleri), sadece kendi sayfasında
  const IZINLER = new Set(["clipboard-sanitized-write"]);
  session.defaultSession.setPermissionRequestHandler((_wc, izin, cevap, ayrinti) => cevap(IZINLER.has(izin) && bizimAdres(ayrinti && ayrinti.requestingUrl)));
  session.defaultSession.setPermissionCheckHandler((_wc, izin, kaynak) => IZINLER.has(izin) && bizimAdres(String(kaynak) + "/"));
  tepsiKur();
  if (!gizliBasla) { pencereAc(); sohbetPenceresi.acilistaAc(); } // sohbet penceresi geçen kapanışta açıksa yine açılır
  kullanilamaz.acilistaBak(); // geçen sefer "kullanılamaz" penceresi gösterilemediyse şimdi
  otomatikSor();
});
