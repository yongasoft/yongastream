// "Program kullanılamaz" penceresinin denemesi (HG 3. parça): hata-gunlugu-denetim.mjs başlatır, kendi başına çalıştırılmaz.
// Kullanıcının programı çalıştırılmaz (masaustu/ana.mjs gerçek veri klasörünü kullanır): sadece masaustu/kullanilamaz.mjs geçici veri klasörü
// ve geçici profille kurulur. Gizli bir deneme penceresi bilerek çökertilir (forcefullyCrashRenderer) ve dondurulur ("unresponsive"
// olayı, kısa bekleme); açılan uyarı penceresi gizli kalır (ekranda bir şey belirmez). Düğmelere sayfanın içinden basılır (gerçek fare yok);
// kaydetme penceresi yerine dosya geçici klasöre yazılır, yeniden başlatma yerine işaret konur (kuru çalışma). Sonuç KL_CIKTI dosyasına.
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow } = require("electron");

const CIKTI = process.env.KL_CIKTI, VERI = process.env.YONGA_VERI, GECICI = path.dirname(CIKTI);
if (process.env.KOPYA_PROFIL) app.setPath("userData", process.env.KOPYA_PROFIL);
app.disableHardwareAcceleration();
app.on("window-all-closed", () => {});
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const s = { adimlar: {}, hata: "" };
const not = (ad, ok, bilgi) => { s.adimlar[ad] = { ok: !!ok, bilgi: bilgi === undefined ? "" : String(bilgi).slice(0, 400) }; };
async function bekleKadar(f, ms = 15000) { for (let i = 0; i < ms / 100; i++) { try { if (await f()) return true; } catch { /* yeniden */ } await uyu(100); } return false; }

app.whenReady().then(async () => {
  try {
    const dil = await import(pathToFileURL(path.join(__dirname, "..", "sunucu", "dil.js")).href);
    const { kullanilamazKur } = await import(pathToFileURL(path.join(__dirname, "..", "masaustu", "kullanilamaz.mjs")).href);
    const kayitlar = [];
    const sahteGunluk = { kayit: { taraftan: (t, tur, m, e) => kayitlar.push(`[${tur}] [${t}] ${m} – ${e || ""}`), satirlar: () => ["2026-12-09 [hata] [sunucu] deneme satırı sifre=gizli123"] } };
    let yeniden = 0, kapanan = [], kapanis = false;
    const RAPOR = path.join(GECICI, "rapor.txt");
    const k = kullanilamazKur({
      veri: () => VERI, T: (a, d) => dil.T("tr", a, d), dil: () => "tr", gunluk: () => sahteGunluk, gizli: true, donmaMs: 600, yoklamaMs: 1500, cikiliyor: () => kapanis,
      kaydet: async (_p, ad, metin) => { fs.writeFileSync(RAPOR, ad + "\n" + metin); return "kaydedildi"; },
      yenidenBaslat: () => { yeniden++; }, kapandi: (d) => kapanan.push(d && d.neden),
    });
    const sayfa = () => k.pencere().webContents;
    const oku = () => sayfa().executeJavaScript(`({ baslik: document.getElementById("baslik").textContent, neden: document.getElementById("neden").textContent,
      yeniden: document.getElementById("yeniden").textContent, sorun: document.getElementById("sorun").textContent, durum: document.getElementById("durum").textContent,
      css: getComputedStyle(document.querySelector(".krs-kutu")).borderTopLeftRadius, dugmeCss: getComputedStyle(document.getElementById("yeniden")).cursor,
      require: typeof require, process: typeof process, api: Object.keys(window.yongaKullanilamaz || {}).sort().join(",") })`);
    const hazir = () => bekleKadar(async () => k.acikMi() && !sayfa().isLoading() && (await sayfa().executeJavaScript(`document.getElementById("neden").textContent !== "Programda beklenmedik bir sorun oldu." || !!document.documentElement.lang`)));

    // 1) Çökme: gizli deneme penceresinin süreci bilerek çökertilir
    const w1 = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
    await w1.loadURL("about:blank");
    k.izle(w1);
    w1.webContents.forcefullyCrashRenderer();
    const acildi = await bekleKadar(() => k.acikMi(), 10000);
    await hazir(); await uyu(400);
    const o1 = acildi ? await oku() : {};
    not("cokmeAcildi", acildi && o1.neden === "Program penceresi beklenmedik şekilde kapandı.", JSON.stringify(o1));
    not("motorCss", o1.css && o1.css !== "0px" && o1.dugmeCss === "pointer", `${o1.css} ${o1.dugmeCss}`);
    not("yazilar", o1.baslik === "yongastream kullanılamıyor" && o1.sorun === "Sorun bildir" && o1.yeniden === "Yeniden başlat", JSON.stringify(o1));
    not("guvenli", o1.require === "undefined" && o1.process === "undefined" && o1.api === "bilgi,kapat,sorunBildir,yenidenBaslat", JSON.stringify(o1));
    const ayar = k.pencere().webContents.getLastWebPreferences();
    not("ayarlar", ayar.contextIsolation === true && ayar.sandbox === true && ayar.nodeIntegration === false && k.pencere().isAlwaysOnTop(), JSON.stringify({ ci: ayar.contextIsolation, sb: ayar.sandbox, ni: ayar.nodeIntegration }));
    if (process.env.KL_GORUNTU) fs.writeFileSync(process.env.KL_GORUNTU, (await k.pencere().webContents.capturePage()).toPNG()); // isteğe bağlı görüntü (rapor için)
    not("isaretSilindi", !fs.existsSync(k.isaretYolu()));
    not("gunlukte", kayitlar.some((l) => l.includes("[hata] [ana] Program kullanılamaz penceresi açıldı – cokme")), kayitlar.join(" | "));
    // Başka adrese gidemez, yeni pencere açamaz
    const adres = sayfa().getURL();
    await sayfa().executeJavaScript(`try { window.open("https://example.com"); } catch (e) {} location.href = "https://example.com"; true`).catch(() => {});
    await uyu(800);
    not("gezinmeYok", sayfa().getURL() === adres && BrowserWindow.getAllWindows().length === 2, sayfa().getURL() + " · " + BrowserWindow.getAllWindows().length);
    // Sorun bildir: rapor süzülmüş, kaydedildi yazısı
    await sayfa().executeJavaScript(`document.getElementById("sorun").click(); true`);
    await bekleKadar(() => fs.existsSync(RAPOR));
    await uyu(300);
    const rapor = fs.existsSync(RAPOR) ? fs.readFileSync(RAPOR, "utf8") : "";
    const o2 = await oku();
    not("sorunBildir", /^yongastream-sorun-\d{8}-\d{6}\.txt\n/.test(rapor) && rapor.includes("Durum        : program kullanılamaz (cokme)") && rapor.includes("deneme satırı") && !rapor.includes("gizli123") && o2.durum === "Rapor kaydedildi.", rapor.slice(0, 300) + " · " + o2.durum);
    // Yeniden başlat (kuru: sadece sayılır)
    await sayfa().executeJavaScript(`document.getElementById("yeniden").click(); true`);
    await bekleKadar(() => yeniden > 0, 5000);
    not("yenidenBaslat", yeniden === 1, yeniden);
    k.pencere().close(); await bekleKadar(() => !k.acikMi(), 5000);
    not("kapandi", kapanan[0] === "cokme", kapanan.join(","));

    // 2) Donma: deneme penceresinin sayfası gerçekten donar (4 sn meşgul döngü) ve "cevap vermiyor" olur; süre dolunca
    // sayfa yoklanır, cevap gelmeyince pencere açılır; döngü bitip kendine gelince kapanır
    const w2 = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
    await w2.loadURL("about:blank");
    k.izle(w2);
    w2.webContents.executeJavaScript("var t = Date.now(); while (Date.now() - t < 4000) {} true").catch(() => {});
    await uyu(100);
    w2.webContents.emit("unresponsive");
    const donmaAcildi = await bekleKadar(() => k.acikMi(), 5000);
    await hazir(); await uyu(300);
    const o3 = donmaAcildi ? await oku() : {};
    not("donmaAcildi", donmaAcildi && o3.neden === "Program uzun süredir cevap vermiyor.", JSON.stringify(o3));
    await uyu(1500); w2.webContents.emit("responsive");
    not("donmaKapandi", await bekleKadar(() => !k.acikMi(), 5000));
    // Uykudan uyanma / kayan zamanlayıcı: "cevap vermiyor" geldi ama sayfa aslında cevap veriyor → pencere açılmaz
    w2.webContents.emit("unresponsive"); await uyu(2500);
    not("sahteDonmaSessiz", !k.acikMi(), kayitlar.slice(-2).join(" | "));
    w2.webContents.emit("responsive");
    // Program kapanırken (ya da yeniden başlarken) pencere süreci öldürülürse uyarı açılmaz
    kapanis = true;
    const w5 = new BrowserWindow({ show: false }); await w5.loadURL("about:blank"); k.izle(w5);
    w5.webContents.forcefullyCrashRenderer(); await uyu(1500);
    not("kapanirkenSessiz", !k.acikMi());
    w5.destroy(); kapanis = false;
    // Kısa takılma pencere açmaz
    w2.webContents.emit("unresponsive"); await uyu(200); w2.webContents.emit("responsive"); await uyu(800);
    not("kisaTakilmaSessiz", !k.acikMi());
    // Bilerek kapatılan (bırakılan) pencere çökme sayılmaz
    const w3 = new BrowserWindow({ show: false }); await w3.loadURL("about:blank");
    const birak = k.izle(w3); birak(); w3.destroy(); await uyu(800);
    not("birakilanSessiz", !k.acikMi());

    // 2b) Dolu kapı (kart YD A3): nedeni pencerede, kapının numarasıyla; dokuz dilde de pencereye sığar; kapanışta neden "baslatilamadi" kalır
    k.goster("baslatilamadi", false, { anahtar: "masaustu.kullanilamaz.kapiDolu", deger: { kapi: 8788 } });
    await hazir(); await uyu(300);
    const ok = await oku();
    if (process.env.KL_GORUNTU_KAPI) fs.writeFileSync(process.env.KL_GORUNTU_KAPI, (await k.pencere().webContents.capturePage()).toPNG());
    const sigmayan = [];
    for (const l of ["tr", "en", "de", "es", "fr", "id", "ja", "pt-br", "ru"]) {
      const y = dil.T(l, "masaustu.kullanilamaz.baslatilamadi") + " " + dil.T(l, "masaustu.kullanilamaz.kapiDolu", { kapi: 8788 });
      const t = await sayfa().executeJavaScript(`(function () { document.getElementById("neden").textContent = ${JSON.stringify(y)}; var a = document.querySelector(".krs-alt").getBoundingClientRect(), e = document.documentElement, k = document.querySelector(".krs-kutu");
        return Math.max(a.bottom - innerHeight, k.scrollHeight - k.clientHeight, e.scrollWidth - innerWidth); })()`);
      if (t > 1 || !y.includes("8788")) sigmayan.push(l + ":" + Math.round(t));
    }
    not("kapiDolu", ok.neden.startsWith("Program başlatılamadı.") && ok.neden.includes("8788") && !sigmayan.length, ok.neden + " · sığmayan: " + sigmayan.join(","));
    k.pencere().close(); await bekleKadar(() => !k.acikMi(), 5000);
    not("kapiKapandi", kapanan[kapanan.length - 1] === "baslatilamadi", kapanan.join(","));

    // 3) Pencere açılamadı → sonraki açılışta: işaret kalmış (çökme anında yazılır), açılışta "geçen sefer" olarak gösterilir
    fs.mkdirSync(path.dirname(k.isaretYolu()), { recursive: true });
    fs.writeFileSync(k.isaretYolu(), JSON.stringify({ neden: "baslatilamadi", t: new Date().toISOString() }));
    const gosterildi = k.acilistaBak();
    await hazir(); await uyu(400);
    const o4 = gosterildi ? await oku() : {};
    not("sonrakiAcilis", gosterildi && o4.baslik === "Geçen sefer bir sorun oldu" && o4.neden === "Program başlatılamadı." && o4.yeniden === "Kapat" && !fs.existsSync(k.isaretYolu()), JSON.stringify(o4));
    await sayfa().executeJavaScript(`document.getElementById("yeniden").click(); true`);
    not("sonrakiKapat", await bekleKadar(() => !k.acikMi(), 5000) && yeniden === 1 && kapanan[kapanan.length - 1] === "baslatilamadi", `${yeniden} ${kapanan.join(",")}`);
    not("isaretYokSessiz", k.acilistaBak() === false && !k.acikMi());
    // Başka pencereden istek reddedilir
    const w4 = new BrowserWindow({ show: false, webPreferences: { preload: path.join(__dirname, "..", "masaustu", "kullanilamaz-onyukle.cjs"), sandbox: true, contextIsolation: true } });
    await w4.loadURL("about:blank");
    k.goster("cokme"); await hazir();
    const yabanci = await w4.webContents.executeJavaScript(`window.yongaKullanilamaz ? Promise.all([window.yongaKullanilamaz.bilgi(), window.yongaKullanilamaz.yenidenBaslat()]) : ["onyukleme-yok"]`);
    not("yabanciRed", yabanci[0] === null && yabanci[1] === false && yeniden === 1, JSON.stringify(yabanci));
    // 4) Türkçe karakterli klasör: sayfa orada olsa da düğmeler çalışır (adres karşılaştırması aynı yoldan)
    k.pencere() && k.pencere().destroy(); await uyu(300);
    const TR = path.join(GECICI, "Çalışma İğüş klasörü", "arayuz");
    fs.cpSync(path.join(__dirname, "..", "arayuz", "css"), path.join(TR, "css"), { recursive: true });
    fs.cpSync(path.join(__dirname, "..", "arayuz", "turkmorfizm"), path.join(TR, "turkmorfizm"), { recursive: true });
    fs.mkdirSync(path.join(TR, "js"), { recursive: true });
    fs.copyFileSync(path.join(__dirname, "..", "arayuz", "js", "kullanilamaz.js"), path.join(TR, "js", "kullanilamaz.js"));
    fs.copyFileSync(path.join(__dirname, "..", "arayuz", "kullanilamaz.html"), path.join(TR, "kullanilamaz.html"));
    const RAPOR2 = path.join(GECICI, "rapor2.txt");
    const k2 = kullanilamazKur({ veri: () => VERI, T: (a, d) => dil.T("tr", a, d), dil: () => "tr", gunluk: () => sahteGunluk, gizli: true, sayfa: path.join(TR, "kullanilamaz.html"),
      kaydet: async (_p, ad, metin) => { fs.writeFileSync(RAPOR2, metin); return "kaydedildi"; }, yenidenBaslat: () => {} });
    k2.goster("cokme");
    const trAcildi = await bekleKadar(async () => k2.acikMi() && !k2.pencere().webContents.isLoading() && (await k2.pencere().webContents.executeJavaScript(`document.documentElement.lang === "tr"`)), 8000);
    if (trAcildi) { await k2.pencere().webContents.executeJavaScript(`document.getElementById("sorun").click(); true`); await bekleKadar(() => fs.existsSync(RAPOR2), 5000); }
    not("turkceYol", trAcildi && fs.existsSync(RAPOR2), (trAcildi ? "" : "yazılar gelmedi; ") + (k2.pencere() ? k2.pencere().webContents.getURL() : ""));
  } catch (h) { s.hata = h && h.stack || String(h); }
  fs.writeFileSync(CIKTI, JSON.stringify(s, null, 1));
  app.exit(0);
});
