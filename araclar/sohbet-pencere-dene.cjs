// Sohbet'in ayrı penceresinin denemesi (iş kartı PB, S2; masaustu/sohbet-pencere.mjs). Kendi başına çalışır:
//   node_modules\.bin\electron araclar\sohbet-pencere-dene.cjs
// Kullanıcının programı ve verisi kullanılmaz: tercih dosyası bellekte, pencere gizli (ekranda bir şey belirmez), sayfa yerine geçici yerel
// sunucunun boş sayfası, dış adres açıcı taklit. Yer/boy belleği, ekran dışı yer, her zaman üstte, kapatınca/çıkarken "açık" bilgisi,
// gönderen denetimi ve başka siteye gidilmemesi ölçülür. Sonuç ekrana; KALDI varsa çıkış kodu 1.
const http = require("node:http");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow, screen, session } = require("electron");

app.disableHardwareAcceleration();
app.setPath("userData", path.join(require("node:os").tmpdir(), "yonga-sohbet-pencere-dene"));
app.on("window-all-closed", () => {});
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, bilgi) => sonuc.push({ ad, ok: !!ok, bilgi: bilgi === undefined ? "" : JSON.stringify(bilgi) });

app.whenReady().then(async () => {
  let kod = 0;
  const sunucu = http.createServer((i, c) => {
    if (i.url === "/yonlendir") { c.writeHead(302, { Location: "https://kotu.example/yonlendirme" }); return c.end(); }
    c.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); c.end("<!DOCTYPE html><title>t</title><p>sohbet"); });
  try {
    await new Promise((c) => sunucu.listen(0, "127.0.0.1", c));
    const ADRES = `http://127.0.0.1:${sunucu.address().port}/`;
    const m = await import(pathToFileURL(path.join(__dirname, "..", "masaustu", "sohbet-pencere.mjs")).href);
    let tercih = {}, cikis = false;
    const disari = [], anaya = [];
    const ana = { isDestroyed: () => false, webContents: { send: (kanal, d) => anaya.push([kanal, d]) } };
    const sp = m.sohbetPenceresiKur({ BrowserWindow, screen, shell: { openExternal: (u) => disari.push(u) },
      tercihOku: () => JSON.parse(JSON.stringify(tercih)), tercihYaz: (t) => { tercih = JSON.parse(JSON.stringify(t)); },
      adres: () => ADRES, onyukle: undefined, simge: undefined, zemin: "#000000", cikiliyor: () => cikis, anaPencere: () => ana, gunlugeYaz: null, gizli: true, kokenler: () => ["https://oynatici.example"] });
    // https adresleri bu süreçte taklit edilir: hiçbir dış siteye gidilmez
    session.defaultSession.protocol.handle("https", () => new Response("<!DOCTYPE html><p>dis", { headers: { "Content-Type": "text/html" } }));

    // 1) Yer hesabı (ekran bilgisinden bağımsız)
    const alan = [{ x: 0, y: 0, width: 1920, height: 1040 }];
    const y0 = m.sohbetPencereYeri({}, alan), y1 = m.sohbetPencereYeri({ x: 100, y: 50, width: 500, height: 800 }, alan);
    const y2 = m.sohbetPencereYeri({ x: 5000, y: 50, width: 500, height: 800 }, alan), y3 = m.sohbetPencereYeri({ x: 10, y: 10, width: 20, height: 20 }, alan);
    const y4 = m.sohbetPencereYeri({ x: "1", y: null, width: "a", height: {} }, alan);
    not("varsayılan boy, yer yok", y0.width === m.VARSAYILAN.width && y0.height === m.VARSAYILAN.height && y0.x === undefined, y0);
    not("ekrandaki kayıtlı yer korunur", y1.x === 100 && y1.y === 50 && y1.width === 500 && y1.height === 800, y1);
    not("ekran dışı yer unutulur, boy kalır", y2.x === undefined && y2.width === 500, y2);
    not("çok küçük boy en küçüğe çıkar", y3.width === m.EN_KUCUK.width && y3.height === m.EN_KUCUK.height, y3);
    not("bozuk kayıt varsayılana döner", y4.x === undefined && y4.width === m.VARSAYILAN.width, y4);

    // 2) Aç: kendi adresi + ?pencere=sohbet, üstte değil, "açık" kaydı, ana pencere haber alır
    let d = sp.ac(); const w = sp.pencere();
    await new Promise((c) => w.webContents.once("did-finish-load", c));
    not("pencere açıldı", d.acik && !!w && !w.isVisible(), d);
    not("kendi sayfası ?pencere=sohbet ile", w.webContents.getURL() === ADRES + "?pencere=sohbet", w.webContents.getURL());
    not("varsayılan: her zaman üstte kapalı", !w.isAlwaysOnTop() && d.ustte === false);
    not("açık bilgisi kayda yazıldı", tercih.sohbetPencere && tercih.sohbetPencere.acik === true, tercih);
    not("ana pencereye durum gitti", anaya.some(([k, x]) => k === "sohbet-pencere-durum" && x.acik === true), anaya);
    not("ikinci aç yeni pencere açmaz", sp.ac().acik && sp.pencere() === w);

    // 3) Her zaman üstte
    d = sp.ustte(true);
    not("her zaman üstte açıldı ve hatırlandı", w.isAlwaysOnTop() && d.ustte && tercih.sohbetPencere.ustte === true);

    // 4) Gönderen denetimi
    const sahte = (s, u) => ({ sender: s, senderFrame: { url: u } });
    not("kendi sayfası gönderen sayılır", sp.gonderenMi(sahte(w.webContents, ADRES + "?pencere=sohbet")));
    not("başka adres gönderen sayılmaz", !sp.gonderenMi(sahte(w.webContents, "https://kotu.example/")));
    not("başka pencere gönderen sayılmaz", !sp.gonderenMi(sahte({}, ADRES)));

    // 5) Başka siteye gidilmez (tarayıcıya verilir), yeni pencere açılmaz
    await w.webContents.executeJavaScript(`window.open("https://example.com/a"); location.href = "https://example.com/b"; true`);
    await uyu(500);
    not("dış adres pencerede açılmadı", w.webContents.getURL().startsWith(ADRES), w.webContents.getURL());
    not("dış adresler tarayıcıya verildi", disari.includes("https://example.com/a") && disari.includes("https://example.com/b"), disari);
    not("yeni pencere açılmadı", BrowserWindow.getAllWindows().length === 1, BrowserWindow.getAllWindows().length);

    // 5b) Gömülü çerçeve (KU 3; masaustu/gezinme.mjs): programın sayfası ve resmî oynatıcı açılır, başka adres ve yönlendirme açılmaz;
    // oynatıcının içindeki çerçeve https'e gidebilir, programın sayfasına ve bu bilgisayara gidemez
    const cerceveler = () => w.webContents.mainFrame.framesInSubtree.slice(1).map((f) => f.url);
    const dene = async (f, url) => { await f.executeJavaScript(`(function () { document.querySelectorAll("iframe").forEach(function (x) { x.remove(); }); var c = document.createElement("iframe"); c.src = ${JSON.stringify(url)}; document.body.appendChild(c); return true; })()`);
      await uyu(350); return cerceveler().includes(url); };
    const kok = w.webContents.mainFrame, OYN = "https://oynatici.example/oyna";
    not("çerçeve: programın kendi sayfası açılır", await dene(kok, ADRES + "ic"));
    not("çerçeve: başka site açılmaz", !(await dene(kok, "https://kotu.example/a")), cerceveler());
    await dene(kok, ADRES + "yonlendir");
    not("çerçeve: yönlendirme başka siteye götüremez", !cerceveler().some((u) => u.includes("kotu.example")), cerceveler());
    not("çerçeve: resmî oynatıcı açılır", await dene(kok, OYN), cerceveler());
    const oyn = kok.framesInSubtree.find((f) => f.url === OYN);
    not("oynatıcının içinde https açılır", !!oyn && await dene(oyn, "https://reklam.example/r"), cerceveler());
    not("oynatıcının içinde programın sayfası ve bu bilgisayar açılmaz", !!oyn && !(await dene(oyn, ADRES + "ic")) && !(await dene(oyn, "https://localhost:8788/")), cerceveler());
    if (oyn) await oyn.executeJavaScript(`location.href = "https://kotu.example/b"; true`).catch(() => {});
    await uyu(400);
    not("oynatıcı çerçevesi başka siteye gidemez", !cerceveler().includes("https://kotu.example/b"), cerceveler());
    not("çerçeve denemeleri tarayıcı açtırmadı", disari.length === 2, disari);
    await w.webContents.executeJavaScript(`location.href = "/yonlendir"; true`); await uyu(500);
    not("sunucu yönlendirmesi pencereyi dışarı çıkaramaz", w.webContents.getURL().startsWith(ADRES), w.webContents.getURL());

    // 6) Yer ve boy: kapatınca saklanır, yeniden açınca aynı yer, üstte hâlâ açık; "açık" bilgisi kalkar
    const isA = screen.getPrimaryDisplay().workArea;
    const hedef = { x: isA.x + 60, y: isA.y + 40, width: 460, height: 640 };
    w.setBounds(hedef); await uyu(200);
    d = sp.kapat(); await uyu(400);
    not("yerine al: pencere kapandı", !sp.pencere() && sp.durum().acik === false);
    not("kapatınca açık bilgisi kalktı", tercih.sohbetPencere.acik === false, tercih);
    not("ana pencere kapandığını öğrendi", anaya.length && anaya[anaya.length - 1][1].acik === false, anaya[anaya.length - 1]);
    const k = tercih.sohbetPencere;
    not("yer ve boy saklandı", k.x === hedef.x && k.y === hedef.y && k.width === hedef.width && k.height === hedef.height, k);
    sp.ac(); const w2 = sp.pencere(); await uyu(300);
    const b2 = w2.getBounds();
    not("yeniden açınca aynı yer ve boy", b2.x === hedef.x && b2.y === hedef.y && b2.width === hedef.width && b2.height === hedef.height, b2);
    not("yeniden açınca her zaman üstte hatırlandı", w2.isAlwaysOnTop());

    // 7) Program kapanırken açıksa "açık" kalır; sonraki açılışta yine açılır. Kullanıcı kapattıysa açılmaz.
    cikis = true; w2.close(); await uyu(400); cikis = false;
    not("çıkarken açık bilgisi korundu", tercih.sohbetPencere.acik === true, tercih.sohbetPencere);
    sp.acilistaAc(); await uyu(200);
    not("açılışta yine açıldı", !!sp.pencere());
    sp.kapat(); await uyu(400);
    sp.acilistaAc(); await uyu(200);
    not("kullanıcı kapattıysa açılışta açılmaz", !sp.pencere());
  } catch (h) { not("deneme çalıştı", false, String(h && h.stack || h)); }
  for (const s of sonuc) { if (!s.ok) kod = 1; console.log((s.ok ? "  GEÇTİ " : "  KALDI ") + s.ad + (s.ok ? "" : "  " + s.bilgi)); }
  console.log(kod ? "SONUÇ: KALDI" : `SONUÇ: GEÇTİ (${sonuc.length} madde)`);
  sunucu.close();
  app.exit(kod);
});
