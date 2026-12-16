// yongastream · masaustu/kullanilamaz.mjs · "Program kullanılamaz" penceresi (HG 3. parça; karar 9.12: "program tamamen çökerse /
// kullanılamaz hâle gelirse ayrı bir pencere açılıp programın üstünde durur; pencere açılamayacak kadar çöktüyse bir sonraki açılışta").
// Ne zaman: program penceresinin süreci çöktü, pencere DONMA_MS boyunca cevap vermedi, sunucu başlatılamadı ya da başka bir sebeple
// (bilinmeyen işaret) kullanılamaz kaldı. Pencere küçük, programın üstünde; ne olduğu tek sade cümle, iki düğme: "Sorun bildir" ve "Yeniden başlat".
// Önce bu bilgisayara bir işaret yazılır (<veri>/gunluk/kullanilamaz.json); pencere gerçekten göründüğünde silinir. Pencere açılamadıysa
// işaret kalır ve bir sonraki açılışta aynı bilgi "geçen sefer" olarak gösterilir (orada "Yeniden başlat" yerine "Kapat").
// Güvenlik: ana pencereyle aynı ayarlar (contextIsolation, sandbox, nodeIntegration kapalı); sayfa dosyadan yüklenir, başka adrese gidemez,
// yeni pencere açamaz. İstekler sadece bu pencerenin kendi sayfasından kabul edilir ve sabit üç iştir (sorun, yeniden, kapat); parametre yok.
// Sorun raporu: günlüğün sonu süzgeçten geçer (sunucu/sorun-bildir.js ile aynı süzme), dosyanın yerini kullanıcı seçer; dışarı gönderilmez.
import { BrowserWindow, ipcMain, powerMonitor } from "electron";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const BURASI = path.dirname(fileURLToPath(import.meta.url));
const SAYFA = path.join(BURASI, "..", "arayuz", "kullanilamaz.html");
export const DONMA_MS = 20000; // pencere bu kadar cevap vermezse "kullanılamaz" sayılır (kısa takılmalar sadece günlüğe yazılır)
const YOKLAMA_MS = 3000; // süre dolunca sayfaya son bir kez sorulur; bu kadar içinde cevap gelirse donmuş sayılmaz
const UYANMA_PAYI_MS = 30000; // bilgisayar uykudan uyanınca bu süre içinde dolan donma sayacı yeniden başlar
const NEDEN = { cokme: "masaustu.kullanilamaz.cokme", donma: "masaustu.kullanilamaz.donma", baslatilamadi: "masaustu.kullanilamaz.baslatilamadi", ana: "masaustu.kullanilamaz.ana" };
const YAZILAR = ["masaustu.kullanilamaz.baslik", "masaustu.kullanilamaz.gecenBaslik", "masaustu.kullanilamaz.sorunBildir", "masaustu.kullanilamaz.yenidenBaslat",
  "masaustu.kullanilamaz.kapat", "masaustu.kullanilamaz.kaydedildi", "masaustu.kullanilamaz.kaydedilemedi"];
const KAYIT_SATIR = 400;
const iki = (n) => String(n).padStart(2, "0");

// "Yeniden başlat": donmuş pencere kapanışı bekletmesin diye bütün pencereler önce zorla kapatılır, sonra program kendini yeniden açar
// (app.relaunch yeni kopyayı bu süreç bittikten sonra başlatır; tek kopya kilidi serbest kalmış olur). Program penceresi ve deneme aynı yolu kullanır.
export function yenidenBaslat(app, secenek) {
  app.relaunch(secenek);
  for (const w of BrowserWindow.getAllWindows()) { try { w.destroy(); } catch { /* zaten kapalı */ } }
  app.quit();
}

// o: { veri(): veri klasörü, T(anahtar), dil(): dil kodu, dilHazir(): dil dosyaları yüklensin, gunluk(): sunucu/kayit.js ya da null, kaydet(sahip, ad, metin) → "kaydedildi"|"vazgecti"|"hata",
//      yenidenBaslat(), kapandi(neden) (pencere kapanınca), cikiliyor(): program kapanıyor mu (o sırada izlenen pencere uyarı açmaz),
//      simge, zemin, gizli (deneme: pencere gösterilmez), donmaMs, yoklamaMs, sayfa (deneme) }
export function kullanilamazKur(o) {
  let uyari = null, durum = null;
  const sayfa = o.sayfa || SAYFA, sayfaAdres = pathToFileURL(sayfa).href;
  const donmaMs = o.donmaMs || DONMA_MS, yoklamaMs = o.yoklamaMs || YOKLAMA_MS;
  const kapaniyor = () => { try { return !!(o.cikiliyor && o.cikiliyor()); } catch { return false; } };
  let uyandi = 0;
  try { powerMonitor.on("resume", () => { uyandi = Date.now(); }); } catch { /* güç olayları yoksa sadece yoklama */ }
  const isaretYolu = () => path.join(o.veri(), "gunluk", "kullanilamaz.json");
  const gunlugeYaz = (tur, m, e) => { try { const g = o.gunluk && o.gunluk(); if (g) g.kayit.taraftan("ana", tur, m, e); } catch { /* günlük yoksa da pencere açılsın */ } };

  function isaretYaz(neden) { try { fs.mkdirSync(path.dirname(isaretYolu()), { recursive: true }); fs.writeFileSync(isaretYolu(), JSON.stringify({ neden, t: new Date().toISOString() })); } catch { /* yazılamazsa sadece pencere */ } }
  function isaretSil() { try { fs.rmSync(isaretYolu(), { force: true }); } catch { /* önemsiz */ } }

  // Rapor: sürüm, durum ve günlüğün süzülmüş sonu. Sunucu çalışmıyorsa da yazılır (günlük okunamazsa satırsız).
  async function raporMetni() {
    const simdi = new Date();
    let satirlar = [];
    try { const g = o.gunluk && o.gunluk(); if (g) satirlar = g.kayit.satirlar(KAYIT_SATIR); } catch { /* satırsız */ }
    try { satirlar = (await import("../sunucu/sorun-bildir.js")).kayitSatirlariniSuz(satirlar); }
    catch { try { const { suz } = await import("../sunucu/suzgec.js"); satirlar = satirlar.map((s) => suz(s)); } catch { satirlar = []; } }
    let surum = "?";
    try { surum = String(JSON.parse(fs.readFileSync(path.join(BURASI, "..", "package.json"), "utf8")).version || "?"); } catch { /* ? */ }
    const metin = [
      "yongastream sorun raporu", // dil-tr (rapor dosyası; sorun-bildir.js ile aynı biçim)
      "========================",
      `Tarih        : ${simdi.getFullYear()}-${iki(simdi.getMonth() + 1)}-${iki(simdi.getDate())} ${iki(simdi.getHours())}:${iki(simdi.getMinutes())}`, // dil-tr
      `Program      : yongastream ${surum}`,
      `Durum        : program kullanılamaz (${durum ? durum.neden : "?"}${durum && durum.gecen ? ", geçen sefer" : ""})`, // dil-tr
      `Bilgisayar   : ${os.type()} ${os.release()} · ${os.arch()}`, // dil-tr
      `Sürümler     : Electron ${process.versions.electron} · Chromium ${String(process.versions.chrome || "").split(".")[0]} · Node ${process.versions.node}`, // dil-tr
      "",
      `Son kayıtlar (${satirlar.length} satır)`, // dil-tr
      "------------------------------------------",
      ...satirlar,
      "",
      "Bu dosyada şifre, anahtar, sertifika, pencere başlığı, IP adresi, kullanıcı adı, cihaz adı ve kişisel içerik yoktur.", // dil-tr
      "",
    ].join("\r\n");
    const ad = `yongastream-sorun-${simdi.getFullYear()}${iki(simdi.getMonth() + 1)}${iki(simdi.getDate())}-${iki(simdi.getHours())}${iki(simdi.getMinutes())}${iki(simdi.getSeconds())}.txt`; // dil-tr (dosya adı, sorun-bildir.js ile aynı)
    return { ad, metin };
  }

  // İstek bu pencerenin kendi sayfasından mı (başka pencere, çerçeve ya da adres değil)?
  const bizden = (e) => !!uyari && !uyari.isDestroyed() && e.sender === uyari.webContents && !!e.senderFrame && e.senderFrame.url === sayfaAdres;
  ipcMain.removeHandler("kullanilamaz-bilgi"); ipcMain.removeHandler("kullanilamaz-is");
  ipcMain.handle("kullanilamaz-bilgi", async (e) => {
    if (!bizden(e) || !durum) return null;
    try { if (o.dilHazir) await o.dilHazir(); } catch { /* Türkçe kalır */ }
    return { dil: o.dil ? o.dil() : "tr", neden: [o.T(NEDEN[durum.neden]), durum.ek && o.T(durum.ek.anahtar, durum.ek.deger)].filter(Boolean).join(" "), gecen: durum.gecen, yazilar: Object.fromEntries(YAZILAR.map((a) => [a, o.T(a)])) };
  });
  ipcMain.handle("kullanilamaz-is", async (e, is) => {
    if (!bizden(e)) return false;
    if (is === "sorun") { const r = await raporMetni(); return o.kaydet(uyari, r.ad, r.metin); }
    if (is === "yeniden" && !durum.gecen) { gunlugeYaz("bilgi", "Kullanılamaz penceresinden yeniden başlatıldı"); isaretSil(); o.yenidenBaslat(); return true; } // dil-tr
    if (is === "kapat") { uyari.close(); return true; }
    return false;
  });

  // neden: cokme | donma | baslatilamadi | ana. gecen: bir önceki açılıştan kalan bilgi. ek: { anahtar, deger } nedenin ardına eklenen cümle (ör. dolu kapı).
  function goster(neden, gecen = false, ek = null) {
    if (!NEDEN[neden]) neden = "ana";
    if (!gecen) { isaretYaz(neden); gunlugeYaz("hata", "Program kullanılamaz penceresi açıldı", neden); } // dil-tr
    durum = { neden, gecen, ek };
    if (uyari && !uyari.isDestroyed()) { uyari.webContents.reload(); if (!o.gizli) { uyari.show(); uyari.focus(); } isaretSil(); return uyari; }
    uyari = new BrowserWindow({
      width: 480, height: 340, useContentSize: true, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
      alwaysOnTop: true, autoHideMenuBar: true, show: false, title: o.T("masaustu.kullanilamaz.baslik"), icon: o.simge, backgroundColor: o.zemin,
      webPreferences: { preload: path.join(BURASI, "kullanilamaz-onyukle.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false },
    });
    const p = uyari;
    p.removeMenu();
    p.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    p.webContents.on("will-navigate", (ev) => ev.preventDefault());
    p.once("ready-to-show", () => { if (!o.gizli) { p.show(); p.focus(); } isaretSil(); });
    p.on("closed", () => { if (uyari === p) { uyari = null; const d = durum; durum = null; if (o.kapandi) o.kapandi(d); } });
    p.loadFile(sayfa).catch(() => { /* yüklenemedi: işaret kalır, sonraki açılışta gösterilir */ });
    return p;
  }

  // Program penceresini izler: süreç çökmesi ve uzun donma. Dönüş: izlemeyi bırak (pencere bilerek kapatılırken).
  function izle(win) {
    let birakildi = false, donma = null;
    const wc = win.webContents;
    wc.on("render-process-gone", (_e, d) => { if (!birakildi && !kapaniyor() && d && d.reason !== "clean-exit") goster("cokme"); });
    // Süre dolunca: program kapanıyorsa ya da bilgisayar az önce uyandıysa (zamanlayıcı kaymış olabilir) beklenmez/yeniden sayılır;
    // sonra sayfaya son bir kez sorulur, cevap verirse donmuş sayılmaz (uykudan uyanma, kayan zamanlayıcı)
    const sure = () => {
      donma = null;
      if (birakildi || kapaniyor() || win.isDestroyed()) return;
      if (uyandi && Date.now() - uyandi < UYANMA_PAYI_MS) { donma = setTimeout(sure, donmaMs); return; }
      let cevap = false;
      wc.executeJavaScript("1", true).then(() => { cevap = true; }, () => {});
      donma = setTimeout(() => { donma = null; if (!cevap && !birakildi && !kapaniyor() && !win.isDestroyed()) goster("donma"); }, yoklamaMs);
    };
    wc.on("unresponsive", () => { clearTimeout(donma); donma = setTimeout(sure, donmaMs); });
    wc.on("responsive", () => {
      clearTimeout(donma); donma = null;
      if (durum && durum.neden === "donma" && !durum.gecen && uyari && !uyari.isDestroyed()) uyari.close(); // kendine geldi
    });
    win.on("closed", () => { birakildi = true; clearTimeout(donma); });
    return () => { birakildi = true; clearTimeout(donma); };
  }

  // Açılışta: önceki açılışta pencere gösterilemediyse aynı bilgi şimdi
  function acilistaBak() {
    let o_ = null;
    try { o_ = JSON.parse(fs.readFileSync(isaretYolu(), "utf8")); } catch { return false; }
    goster(o_ && NEDEN[o_.neden] ? o_.neden : "ana", true);
    return true;
  }

  return { goster, izle, acilistaBak, acikMi: () => !!uyari && !uyari.isDestroyed(), pencere: () => uyari, isaretYolu };
}
