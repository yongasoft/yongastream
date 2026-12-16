// Kurulum ekranının görselleri (npm run kurulum-gorseli): gizli Electron penceresinde logo (logo/yonga-logo.svg) ve motorun kendi
// deseni, motifi ve renkleriyle (arayuz/turkmorfizm) çizilir, masaustu/kurulum/ altına 24 bit BMP yazılır (NSIS sadece BMP okur; ölçüler
// NSIS'in). Bakmak için PNG kopyaları gorsel-fark/kurulum/ altına. Burada renk ve çizim tanımlanmaz; sadece yerleşim var.
// Sunucu açmaz, ağa çıkmaz, programın verisine dokunmaz (ayrı geçici profil). Görsel değişince çalıştırılır; paketleme hazır BMP'yi kullanır.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow } = require("electron");

const KOK = path.join(__dirname, ".."), CIKTI = path.join(KOK, "masaustu", "kurulum"), BAK = path.join(KOK, "gorsel-fark", "kurulum");
const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-kurulum-gorseli-"));
app.setPath("userData", GECICI);
app.commandLine.appendSwitch("force-device-scale-factor", "1");
app.disableHardwareAcceleration();
app.on("window-all-closed", () => {});

// [dosya, genişlik, yükseklik, tema, yerleşim]. Üst şerit beyaz temada: NSIS'in üst bölümü beyazdır, kenarı belli olmaz.
const TAKIM = [
  ["yan-kurulum", 164, 314, "tema-oled", "yan"],
  ["yan-kaldirma", 164, 314, "tema-acik", "yan"],
  ["ust-serit", 150, 57, "tema-acik tema-beyaz", "serit"],
];
const adres = (...y) => pathToFileURL(path.join(KOK, ...y)).href;
function sayfa(tema, yer) {
  const css = ["turkmorfizm/olcu.css", "css/tasarim.css", "turkmorfizm/turkmorfizm.css", "turkmorfizm/bilesenler.css"].map((x) => `<link rel="stylesheet" href="${adres("arayuz", x)}">`).join("");
  const logo = `<img src="${adres("logo", "yonga-logo.svg")}" alt="">`;
  return `<!doctype html><html class="gorunum-yonga desen-yok"><meta charset="utf-8">${css}<style>
    html, body { margin: 0; overflow: hidden; } html::before, body::before { content: none; }
    #k { position: fixed; inset: 0; display: flex; align-items: center; background: var(--zemin); color: var(--yazi); font-family: var(--yazi-tipi); }
    #k::before { content: ""; position: absolute; inset: 0; background: var(--desen-renk); -webkit-mask: var(--desen-cini) center / var(--kare) repeat; opacity: var(--guc); }
    #k > * { position: relative; } img { display: block; }
    .yan { flex-direction: column; justify-content: center; gap: 18px; --kare: 41px; --guc: .2; }
    .yan .s { display: grid; place-items: center; } .yan .s > * { grid-area: 1 / 1; }
    .yan .p-motif { width: 148px; height: 148px; stroke-width: .35; color: var(--vurgu-cizgi); } .yan img { width: 74px; height: 74px; }
    .yan b { font-size: 17px; font-weight: 600; background: var(--zemin); padding: 2px 8px; }
    .serit { justify-content: flex-end; padding: 0 10px; background: var(--ustune-acik) !important; --kare: 28.5px; --guc: .28; }
    .serit::before { -webkit-mask: linear-gradient(90deg, transparent, var(--siyah) 70%), var(--desen-cini) right center / var(--kare) repeat !important; -webkit-mask-composite: source-in !important; }
    .serit img { width: 41px; height: 41px; }
  </style><body><div id="k" class="gorunum-yonga ${tema} ${yer}">${yer === "yan" ? `<div class="s">${logo}</div><b>yongastream</b>` : logo}</div>
  <script src="${adres("arayuz", "turkmorfizm", "motifler.js")}"></script>
  <script>var s = document.querySelector(".s"); if (s) { var m = motif("yildiz"); m.removeAttribute("stroke-width"); s.prepend(m); }</script></body></html>`;
}
// nativeImage (BGRA, üstten alta) → 24 bit BMP (BGR, alttan üste, satırlar 4 bayta tamamlanır)
function bmp(g, en, boy) {
  const p = g.toBitmap(), satir = Math.ceil(en * 3 / 4) * 4, b = Buffer.alloc(54 + satir * boy);
  if (p.length !== en * boy * 4) throw new Error("görüntü ölçüsü beklenen değil");
  b.write("BM", 0); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14); b.writeInt32LE(en, 18); b.writeInt32LE(boy, 22);
  b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28); b.writeUInt32LE(satir * boy, 34);
  for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) p.copy(b, 54 + (boy - 1 - y) * satir + x * 3, (y * en + x) * 4, (y * en + x) * 4 + 3);
  return b;
}
app.whenReady().then(async () => {
  fs.mkdirSync(BAK, { recursive: true });
  for (const [ad, en, boy, tema, yer] of TAKIM) {
    const p = new BrowserWindow({ show: false, frame: false, useContentSize: true, width: en, height: boy, minWidth: 1, minHeight: 1, webPreferences: { offscreen: true, sandbox: true } });
    const html = path.join(GECICI, ad + ".html"); fs.writeFileSync(html, sayfa(tema, yer));
    await p.loadFile(html);
    await p.webContents.executeJavaScript("Promise.all([].map.call(document.images, function (i) { return i.decode(); })).then(function () { return document.fonts.ready; }).then(function () { return true; })");
    await new Promise((c) => setTimeout(c, 400));
    const g = await p.webContents.capturePage({ x: 0, y: 0, width: en, height: boy });
    fs.writeFileSync(path.join(CIKTI, ad + ".bmp"), bmp(g, en, boy));
    fs.writeFileSync(path.join(BAK, ad + ".png"), g.toPNG());
    console.log(`${ad}: ${en}x${boy}`); p.destroy();
  }
}).catch((h) => { console.error(h); process.exitCode = 1; }).finally(() => app.exit(process.exitCode || 0));
app.on("quit", () => { try { fs.rmSync(GECICI, { recursive: true, force: true }); } catch { /* kilitli olabilir */ } });
