// Güvenlik denetimi, ortak parça: sonuç tablosu, kopya sunucu, HTTP/WebSocket yardımcıları.
// Yürütücü: guvenlik-denetim.mjs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUNUCU = path.join(KOK, "sunucu");
const PORT = Number(process.env.YONGA_DENEME_PORT) || 18787, HPORT = PORT + 1; // YONGA_DENEME_PORT: 18787 başka oturumdaysa ayrı çift
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

// ---------------------------------------------------------------- sonuçlar
const sonuclar = [];
let grup = "";
function sonuc(ad, gecti, ayrinti) {
  sonuclar.push({ grup, ad, durum: gecti === null ? "atlandi" : gecti ? "gecti" : "kaldi", ayrinti });
  const isaret = gecti === null ? "–" : gecti ? "✓" : "✗";
  console.log(`  ${isaret} ${ad}${ayrinti && gecti !== true ? "  (" + ayrinti + ")" : ""}`);
}
function baslik(ad) { grup = ad; console.log("\n" + ad); }
function grupAyarla(ad) { grup = ad; } // başlık yazmadan grup adı (onSaniyeSonucu)

// ---------------------------------------------------------------- ağ adresi (uzak telefon taklidi)
function agAdresi() {
  for (const [ad, l] of Object.entries(os.networkInterfaces())) {
    if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(ad)) continue;
    for (const a of l || []) if (a.family === "IPv4" && !a.internal) return a.address;
  }
  return null;
}
const AG = agAdresi();

// ---------------------------------------------------------------- sunucu
let sunucu = null, VERI = null, sunucuCikti = "";
const YEREL = crypto.randomBytes(32).toString("hex"); // yerel belirteç (S4; sunucu/guvenlik.js)
async function sunucuAc() {
  VERI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-guvenlik-"));
  fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HPORT, obsOtomatik: false,
    obsAdres: "ws://127.0.0.1:1", obsSifre: "", obsBirlikteAc: false }));
  // Kuru kip (YONGA_KURU=1): bilgisayara gerçek iş (pencere/klasör açma, tuş, program) gitmez; ölçümü 4c (Z7 L)
  const env = { ...process.env, YONGA_VERI: VERI, YONGA_YEREL: YEREL, YONGA_KURU: "1" };
  delete env.OBS_SIFRE;
  sunucu = spawn(process.execPath, [path.join(SUNUCU, "sunucu.js")], { cwd: SUNUCU, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  sunucuCikti = "";
  sunucu.stdout.on("data", (d) => { sunucuCikti += d; });
  sunucu.stderr.on("data", (d) => { sunucuCikti += d; });
  for (let i = 0; i < 100; i++) {
    if (sunucu.exitCode !== null) throw new Error("Sunucu açılamadı:\n" + sunucuCikti.slice(-2000));
    try { await istek({ yol: "/saglik" }); return; } catch { await bekle(150); }
  }
  throw new Error("Sunucu 15 sn içinde açılmadı:\n" + sunucuCikti.slice(-2000));
}
function sunucuKapat() {
  try { sunucu && sunucu.kill(); } catch { /* önemsiz */ }
  try { VERI && fs.rmSync(VERI, { recursive: true, force: true }); } catch { /* Windows dosyayı tutuyorsa kalsın */ }
}
function kayitOku() { try { return fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { return ""; } }

// ---------------------------------------------------------------- HTTP
// adres: bağlanılacak IP (varsayılan 127.0.0.1); host: Host başlığı (varsayılan adres:port)
function istek({ yol, guvenli = false, adres = "127.0.0.1", host, yontem = "GET", ham = false }) {
  const port = guvenli ? HPORT : PORT;
  return new Promise((coz, red) => {
    const secenek = { host: adres, port, method: yontem, path: yol, headers: { Host: host || `${adres}:${port}` }, rejectUnauthorized: false, timeout: 4000 };
    const i = (guvenli ? https : http).request(secenek, (y) => {
      let govde = ""; y.setEncoding("utf8"); y.on("data", (d) => { if (govde.length < 20000) govde += d; });
      y.on("end", () => coz({ durum: y.statusCode, basliklar: y.headers, govde }));
    });
    i.on("timeout", () => i.destroy(new Error("zaman aşımı")));
    i.on("error", red);
    i.end();
  });
}
// Yol olduğu gibi gitsin (http modülü %2e gibi kodları değiştirmez ama "..", "\" için ham soket daha kesin)
function hamIstek(satir, adres = "127.0.0.1") {
  return new Promise((coz) => {
    const s = net.connect(PORT, adres, () => s.write(`${satir}\r\nHost: ${adres}:${PORT}\r\nConnection: close\r\n\r\n`));
    let v = ""; s.on("data", (d) => { v += d; }); s.on("close", () => coz(+(/^HTTP\/1\.1 (\d+)/.exec(v) || [])[1] || 0)); s.on("error", () => coz(0));
    s.setTimeout(4000, () => s.destroy());
  });
}

// ---------------------------------------------------------------- WebSocket istemcisi
// o: { guvenli, adres, origin (false: hiç gönderme), host, yol }
function wsAc(o = {}) {
  const guvenli = !!o.guvenli, adres = o.adres || "127.0.0.1", port = guvenli ? HPORT : PORT;
  const url = `${guvenli ? "wss" : "ws"}://${adres}:${port}${o.yol || "/ws"}`;
  const headers = {};
  if (o.host) headers.Host = o.host;
  const secenek = { headers, rejectUnauthorized: false, handshakeTimeout: 4000 };
  if (o.origin !== false) secenek.origin = o.origin || `${guvenli ? "https" : "http"}://${o.host || adres + ":" + port}`;
  const ws = new WebSocket(url, secenek);
  const c = { ws, gelen: [], kapandi: false, kapanmaKodu: null, acildi: false, bekleyenler: [] };
  ws.on("open", () => { c.acildi = true; });
  ws.on("message", (d) => {
    let m; try { m = JSON.parse(d.toString()); } catch { return; }
    c.gelen.push(m);
    c.bekleyenler = c.bekleyenler.filter((b) => { if (b.f(m)) { clearTimeout(b.z); b.coz(m); return false; } return true; });
  });
  ws.on("close", (kod) => { c.kapandi = true; c.kapanmaKodu = kod; for (const b of c.bekleyenler) { clearTimeout(b.z); b.coz(null); } c.bekleyenler = []; });
  ws.on("error", () => { /* kapanış olarak görülür */ });
  c.ac = () => new Promise((coz) => {
    if (c.acildi) return coz(true);
    if (c.kapandi) return coz(false);
    ws.once("open", () => coz(true)); ws.once("close", () => coz(false));
  });
  c.gonder = (m) => { if (ws.readyState === 1) ws.send(typeof m === "string" ? m : JSON.stringify(m)); };
  // Koşula uyan mesajı bekler (önceden gelmişse hemen döner); süre dolarsa ya da bağlantı kapanırsa null
  c.bekle = (f, ms = 1500, eskiler = true) => new Promise((coz) => {
    const once = eskiler && c.gelen.find(f);
    if (once) return coz(once);
    if (c.kapandi) return coz(null);
    const b = { f, coz, z: setTimeout(() => { c.bekleyenler = c.bekleyenler.filter((x) => x !== b); coz(null); }, ms) };
    c.bekleyenler.push(b);
  });
  c.kapanis = (ms = 1500) => new Promise((coz) => {
    if (c.kapandi) return coz(true);
    const z = setTimeout(() => coz(false), ms);
    ws.once("close", () => { clearTimeout(z); coz(true); });
  });
  c.kapat = () => { try { ws.terminate(); } catch { /* önemsiz */ } };
  return c;
}
const acikIstemciler = [];
async function girisYap(o, merhaba) {
  const c = wsAc(o); acikIstemciler.push(c);
  if (!(await c.ac())) return c;
  c.gonder(merhaba || { tip: "merhaba", anahtar: o.anahtar || null });
  c.hosgeldin = await c.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 2500);
  if (c.hosgeldin && c.hosgeldin.tip !== "hosgeldin") c.hosgeldin = null;
  return c;
}
const yerelAc = () => girisYap({}, { tip: "merhaba", yerel: YEREL });

// Bilgisayardan eşleştirme kodu alır, uzak cihazı eşleştirir; bilgisayar onay kararını verir. Döner: { anahtar, istemci, onay }
async function eslestir(yerel, { guvenli, karar = true, kapatmadanOnce = false }) {
  yerel.gelen.length = 0;
  yerel.gonder({ tip: "eslestirmeAdresi" });
  const a = await yerel.bekle((m) => m.tip === "eslestirmeAdresi");
  const kod = a && /[#?]eslestir=([A-Z0-9]+)/.exec(a.adres || "");
  if (!kod) return { hata: "eşleştirme adresi alınamadı" };
  const c = wsAc({ guvenli, adres: AG }); acikIstemciler.push(c);
  if (!(await c.ac())) return { hata: "bağlanılamadı" };
  c.gonder({ tip: "eslestir", kod: kod[1], ad: "Denetim cihazı" });
  const ilk = await c.bekle((m) => m.tip === "eslesmeBekliyor" || m.tip === "anahtar" || m.tip === "red", 2000);
  const onay = await yerel.bekle((m) => m.tip === "eslesmeOnay", 2000);
  const sonuc = { istemci: c, ilk, onay, adres: a.adres };
  if (kapatmadanOnce) return sonuc;
  if (onay && karar !== null) yerel.gonder({ tip: "eslesmeKarar", no: onay.no, izin: karar });
  const an = await c.bekle((m) => m.tip === "anahtar" || m.tip === "red", 2000);
  sonuc.anahtar = an && an.tip === "anahtar" ? an.anahtar : null;
  sonuc.hosgeldin = sonuc.anahtar ? await c.bekle((m) => m.tip === "hosgeldin", 2000) : null;
  return sonuc;
}

async function sunucuAyar() { const k = await yerelAc(); const a = await k.bekle((m) => m.tip === "ayarlar", 1500); k.kapat(); return a || { surum: 0, V: { sayfalar: [] } }; }
async function sunucuSurum() { return (await sunucuAyar()).surum; }
async function sunucuV() { return JSON.parse(JSON.stringify((await sunucuAyar()).V || { sayfalar: [] })); }

const K = {}; // kimlikler: yerel, sifreli (uzak, şifreli eşleşmiş), sifresiz (uzak, şifresiz eşleşmiş, şifresiz bağlı), sifresizWss

export { grupAyarla, KOK, SUNUCU, PORT, HPORT, bekle, sonuclar, sonuc, baslik, AG, VERI, sunucuCikti, YEREL, sunucuAc, sunucuKapat, kayitOku, istek, hamIstek, wsAc, acikIstemciler, girisYap, yerelAc, eslestir, sunucuSurum, sunucuV, K };
