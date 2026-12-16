// Ekran görüntüsü denemesi (Z7 E; masaustu/ekran-goruntusu.mjs), Electron'un içinde. Kendi başına çalıştırılmaz: guvenlik-electron.mjs
// başlatır (electron ekran-goruntusu-pencere.cjs). Pano taklittir: gerçek panoya dokunulmaz. Veri klasörü ve profil geçicidir (YONGA_VERI, KOPYA_PROFIL); sonuç EG_CIKTI'ya JSON yazılır.
// Gizli bir deneme penceresi açılır (ekranda görünmez); kullanıcının programına, verisine ve ekranına dokunulmaz, klasör gerçekten açılmaz
// (shell.openPath yerine kayıt). Denenen: kendi penceresinden gelen istek pencerenin görüntüsünü sabit klasöre tarih adlı PNG olarak yazar;
// başka yerden gelen istek reddedilir, dosya yazılmaz, klasör açılmaz; aynı saniyede ikinci görüntü öncekinin üstüne yazılmaz; klasör bir
// bağlantıysa (junction) yazılmaz; klasör yedeğe girmez.
const { app, BrowserWindow, clipboard, ClipboardItem } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

if (process.env.KOPYA_PROFIL) app.setPath("userData", process.env.KOPYA_PROFIL);
app.on("window-all-closed", () => { /* kapanış aşağıda */ });
const VERI = process.env.YONGA_VERI, CIKTI = process.env.EG_CIKTI;
const sonuc = { adimlar: [] };
const adim = (ad, ok, bilgi) => sonuc.adimlar.push({ ad, ok: !!ok, bilgi: bilgi || "" });
const bitir = () => { try { fs.writeFileSync(CIKTI, JSON.stringify(sonuc)); } catch { /* çıktı yok: denetim "çalışmadı" der */ } app.exit(0); };
setTimeout(() => { sonuc.hata = "zaman aşımı"; bitir(); }, 60000);

app.whenReady().then(async () => {
  try {
    const kok = path.join(__dirname, "..");
    const eg = await import(pathToFileURL(path.join(kok, "masaustu", "ekran-goruntusu.mjs")).href);
    const { yedeklenirMi } = await import(pathToFileURL(path.join(kok, "sunucu", "yedek-ortak.js")).href);
    const pencere = new BrowserWindow({ show: false, width: 640, height: 400, paintWhenInitiallyHidden: true, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    await pencere.loadURL("data:text/html,<body style='margin:0;background:%23c0392b'><h1 style='color:white'>Z7 E</h1></body>");
    await new Promise((c) => setTimeout(c, 500));
    const islev = {}, acilan = [];
    const ipcMain = { handle: (ad, fn) => { islev[ad] = fn; } };
    const shell = { openPath: async (p) => { acilan.push(p); return ""; } };
    const gunluk = [];
    const panoya = []; let panoBozuk = false;
    // Gerçek ClipboardItem, taklit pano: programın yazdığı öğe aynen incelenir
    const pano = eg.panoyaYaz({ clipboard: { write: async (l) => { if (panoBozuk) throw new Error("pano yok"); panoya.push(l); } }, ClipboardItem });
    adim("Electron'un panoya resim yazma yolu var (write + ClipboardItem)", typeof clipboard.write === "function" && typeof ClipboardItem === "function", "");
    eg.ekranGoruntusuKur({ ipcMain, shell, pano, pencere: () => pencere, izinli: (e) => !!e && e.sender === pencere.webContents, veri: () => VERI, gunlugeYaz: (...a) => gunluk.push(a.join(" ")) });
    adim("İki istek kuruldu, başka yok", Object.keys(islev).sort().join(",") === "ekran-goruntusu-al,ekran-goruntusu-klasor", Object.keys(islev).join(","));

    const KL = path.join(VERI, eg.KLASOR_ADI);
    const dosyalar = () => { try { return fs.readdirSync(KL); } catch { return []; } };
    // Başka yerden (başka sayfa/pencere ya da gönderen yok) gelen istek
    const yabanci = { sender: { id: -1 } };
    const r1 = await islev["ekran-goruntusu-al"](yabanci), r2 = await islev["ekran-goruntusu-klasor"](yabanci);
    adim("Başka yerden gelen istek reddedilir: dosya yazılmaz, klasör açılmaz", r1 === "hata" && r2 === false && !dosyalar().length && !acilan.length && !panoya.length, `${r1} ${r2} ${dosyalar().length} ${acilan.length}`);
    // Programın kendi penceresinden
    const biz = { sender: pencere.webContents };
    const r3 = await islev["ekran-goruntusu-al"](biz);
    const l = dosyalar();
    const ad = l[0] || "", yol = path.join(KL, ad);
    const bas = ad ? fs.readFileSync(yol).subarray(0, 8).toString("hex") : "";
    const { nativeImage } = require("electron");
    const boy = ad ? nativeImage.createFromPath(yol).getSize() : {};
    const ic = await pencere.webContents.executeJavaScript("[innerWidth * devicePixelRatio, innerHeight * devicePixelRatio]");
    adim("Kendi penceresinden: sabit klasöre tarih adlı PNG", r3 === "tamam" && l.length === 1 && /^yongastream-ekran-\d{8}-\d{6}\.png$/.test(ad) && bas === "89504e470d0a1a0a",
      `${r3} ${JSON.stringify(l)} ${bas} ${gunluk.join(" | ")}`);
    adim("Görüntü pencerenin kendisi (ölçüsü sayfanın ölçüsü, boş değil)", boy.width > 0 && Math.abs(boy.width - ic[0]) <= 2 && Math.abs(boy.height - ic[1]) <= 2, JSON.stringify({ boy, ic }));
    const oge = panoya[0] && panoya[0][0];
    const pr = oge && oge.types.includes("image/png") ? nativeImage.createFromBuffer(Buffer.from(await (await oge.getType("image/png")).arrayBuffer())) : null;
    const pb = pr ? pr.getSize() : {};
    adim("Aynı görüntü panoya da kopyalanır", panoya.length === 1 && pb.width === boy.width && pb.height === boy.height, JSON.stringify(pb));
    panoBozuk = true;
    const r5 = await islev["ekran-goruntusu-al"](biz);
    adim("Pano yazılamazsa dosya yine kaydedilir", r5 === "dosya" && dosyalar().length === 2, r5 + " " + dosyalar().length);
    panoBozuk = false;
    // Aynı saniyede iki görüntü: üstüne yazılmaz
    const z = new Date(2026, 11, 12, 10, 11, 12);
    const a1 = await eg.ekranGoruntusuKaydet(pencere.webContents, VERI, z), a2 = await eg.ekranGoruntusuKaydet(pencere.webContents, VERI, z);
    adim("Aynı saniyede ikincisi ayrı adla (-2), üstüne yazılmaz", a1 === "yongastream-ekran-20261212-101112.png" && a2 === "yongastream-ekran-20261212-101112-2.png", a1 + " " + a2);
    const r4 = await islev["ekran-goruntusu-klasor"](biz);
    adim("Klasörü aç: sadece sabit klasör", r4 === true && acilan.length === 1 && acilan[0] === KL, JSON.stringify(acilan));
    adim("Klasör yedeğe girmez", !yedeklenirMi(eg.KLASOR_ADI) && !yedeklenirMi(ad), "");
    // Klasör bir bağlantıysa (junction) yazılmaz
    const V2 = path.join(path.dirname(VERI), "veri-baglanti"), HEDEF = path.join(path.dirname(VERI), "baska-yer");
    fs.mkdirSync(V2, { recursive: true }); fs.mkdirSync(HEDEF, { recursive: true });
    fs.symlinkSync(HEDEF, path.join(V2, eg.KLASOR_ADI), "junction");
    let red = false; try { await eg.ekranGoruntusuKaydet(pencere.webContents, V2); } catch { red = true; }
    adim("Klasör bağlantıysa (junction) yazılmaz", red && !fs.readdirSync(HEDEF).length, String(fs.readdirSync(HEDEF)));
    pencere.destroy();
  } catch (h) { sonuc.hata = h && h.stack || String(h); }
  bitir();
});
