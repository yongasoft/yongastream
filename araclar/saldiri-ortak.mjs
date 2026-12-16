// Saldırı denemesinin ortak parçası (saldiri-denemesi.mjs ve saldiri-*.mjs bölüm dosyaları): geçici veri klasörü, kopya sunucu,
// istemci yardımcıları ve sonuç tablosu. İçe aktarılınca kopya sunucu başlar.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import http from "node:http";
import https from "node:https";
import { pathToFileURL } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// YONGA_DENEME_PORT: başka bir oturum 18787'yi kullanıyorsa ayrı port çifti (HTTPS = +1)
const PORT = Number(process.env.YONGA_DENEME_PORT) || 18787, HTTPS_PORT = PORT + 1;
// Sahte Twitch (32. bölüm; araclar/sahte-twitch.mjs): kopya sunucunun Twitch parçası buraya bağlanır, gerçek Twitch'e hiç gidilmez
const TWITCH_PORT = PORT + 6;
// Sahte YouTube (36. bölüm; araclar/sahte-youtube.mjs)
const YOUTUBE_PORT = PORT + 7;
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));

// ---------- Ev ağı adresi (sunucu/baglanti.js agAdresleri ile aynı süzgeç) ----------
function agAdresi() {
  for (const [ad, l] of Object.entries(os.networkInterfaces())) {
    if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(ad)) continue;
    for (const a of l || []) if (a.family === "IPv4" && !a.internal) return a.address;
  }
  return null;
}
const IP = agAdresi();
if (!IP) { console.error("Ev ağına bağlı ağ kartı yok: telefon gibi bağlanılamıyor, deneme yapılamadı."); process.exit(2); }

// ---------- Portlar boş mu ----------
function portBos(p) {
  return new Promise((c) => { const s = net.createServer().once("error", () => c(false)).once("listening", () => s.close(() => c(true))).listen(p, "0.0.0.0"); });
}
if (!(await portBos(PORT)) || !(await portBos(HTTPS_PORT))) {
  console.error(`Port ${PORT} ya da ${HTTPS_PORT} kullanımda (önceki deneme açık kalmış olabilir). Kapatıp tekrar dene.`);
  process.exit(2);
}

// ---------- Geçici veri klasörü ----------
const VERI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-saldiri-"));
const anahtar = () => crypto.randomBytes(32).toString("base64url");
const ozet = (s) => crypto.createHash("sha256").update(s).digest("hex");
// sahip2: ikinci Sahip cihaz (18: iki Sahip birbirini kısıtlar). isikSahip / isikNormal: SADECE 26'nın cihazları (önceki denemeler
// cSahip ve cNormal'ı anahtarını şifresiz bağlantıda gönderttiği için "şifresiz" işaretliyor; işaretli cihaz ışık verisini bilerek almaz)
const K = { sahip: anahtar(), sahip2: anahtar(), normal: anahtar(), kilitli: anahtar(), isikSahip: anahtar(), isikNormal: anahtar(), sahipSifresiz: anahtar(), baslatNormal: anahtar(), sohbetNormal: anahtar(), resimNormal: anahtar() };
const YEREL = crypto.randomBytes(32).toString("hex"); // kopya sunucunun yerel belirteci (S4; BASLAT.bat gibi ortamdan verilir)
const simdi = new Date().toISOString();
const cihaz = (id, ad, rol, k = rol) => ({ id, ad, ozet: ozet(K[k]), eklendi: simdi, sonGorulme: simdi, rol });
fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HTTPS_PORT, obsAdres: "ws://127.0.0.1:1", obsSifre: "", obsOtomatik: false, obsBirlikteAc: false }));
fs.writeFileSync(path.join(VERI, "cihazlar.json"), JSON.stringify({ cihazlar: [cihaz("cSahip", "Deneme Sahip", "sahip"), cihaz("cNormal", "Deneme Normal", "normal"), cihaz("cKilitli", "Deneme Kilitli", "kilitli"), cihaz("cSahip2", "Deneme Sahip 2", "sahip", "sahip2"),
  cihaz("cIsikS", "Deneme Işık Sahip", "sahip", "isikSahip"), cihaz("cIsikN", "Deneme Işık Normal", "normal", "isikNormal"),
  cihaz("cSahipSifresiz", "Deneme Şifresiz Sahip", "sahip", "sahipSifresiz"), // sadece 28: şifresiz bağlanan Sahip
  cihaz("cBaslatN", "Deneme Başlat Normal", "normal", "baslatNormal"), // sadece 31: anahtarı hiç şifresiz gitmemiş Normal
  cihaz("cSohbetN", "Deneme Sohbet Normal", "normal", "sohbetNormal"), // sadece 33: anahtarı hiç şifresiz gitmemiş Normal
  cihaz("cResimN", "Deneme Resim Normal", "normal", "resimNormal")] })); // sadece 44: anahtarı hiç şifresiz gitmemiş Normal (21 cNormal'ı işaretler)
// Eski kurulum sertifikası (RSA CA): kopya sunucu sertifika geçişi durumunda açılır (11. deneme). Electron'suz çalıştığı için
// anahtar düz PEM'dir; diğer denemeler sertifikayı doğrulamaz (rejectUnauthorized: false), etkilenmez.
{
  const { sertifikaUret, AD } = await import(pathToFileURL(path.join(KOK, "sunucu", "x509.js")).href);
  const rsa = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  fs.writeFileSync(path.join(VERI, "ca.crt"), sertifikaUret({ konu: [[AD.cn, "yongastream yerel (eski, deneme)"], [AD.o, "yongastream"]], acik: rsa.publicKey, imzalayan: rsa.privateKey, gun: 1000, ca: true }));
  fs.writeFileSync(path.join(VERI, "ca.key"), rsa.privateKey.export({ type: "pkcs1", format: "pem" }));
}
const V0 = {
  sayfalar: [
    { id: "anaSayfa", ad: "Ana", dugmeler: [{ id: "d1", gorev: { tur: "makro", hedef: "mkIzinli" } }] },
    { id: "kilitSayfa", ad: "Kilit", dugmeler: [{ id: "d2", gorev: { tur: "makro", hedef: "mkKilit" } }] },
  ],
  cihazlar: [{ id: "cKilitli", ad: "Deneme Kilitli", tur: "telefon", kilit: true, sayfalar: ["kilitSayfa"] }],
  otomasyonlar: [],
};
fs.writeFileSync(path.join(VERI, "ayarlar.json"), JSON.stringify({ surum: 1, V: V0 }));
fs.writeFileSync(path.join(VERI, "coklu-yayin.json"), JSON.stringify({ acik: false, adres: "", port: 18790 })); // çoklu yayın (U): deneme kapısı, varsayılan kapalı
fs.writeFileSync(path.join(VERI, "makrolar.json"), JSON.stringify({ bicim: 1, surum: 1, kontroller: [], liste: [
  { id: "mkIzinli", ad: "İzinli", adimlar: [{ tur: "medya", tus: "oynat" }] },
  { id: "mkKilit", ad: "Kilit sayfası", adimlar: [{ tur: "medya", tus: "sonraki" }] },
  { id: "mkGizli", ad: "Gizli", adimlar: [{ tur: "metin", metin: "GIZLI-MAKRO" }] },
] }));

// ---------- Kopya sunucu ----------
const KURU = path.join(VERI, "kuru-cagrilar.jsonl");
// "OBS'i bağla" (46): OBS'in ayar dosyası kopya klasöre yönlendirilir; gerçek %APPDATA%\obs-studio okunmaz, yazılmaz
const OBS_KOPYA = path.join(VERI, "obs-kopya", "obs-studio", "plugin_config", "obs-websocket", "config.json");
const sunucuCikti = [];
const sunucu = spawn(process.execPath, [path.join(KOK, "sunucu", "sunucu.js")], {
  cwd: path.join(KOK, "sunucu"), env: { ...process.env, YONGA_VERI: VERI, YONGA_KURU: "1", YONGA_YEREL: YEREL, YONGA_SAHTE_TWITCH: `http://127.0.0.1:${TWITCH_PORT}`, YONGA_SAHTE_YOUTUBE: `http://127.0.0.1:${YOUTUBE_PORT}`, YONGA_OBS_AYAR: OBS_KOPYA }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
});
let sunucuKapandi = false;
sunucu.on("exit", () => { sunucuKapandi = true; });
for (const s of [sunucu.stdout, sunucu.stderr]) s.on("data", (d) => { sunucuCikti.push(String(d)); if (sunucuCikti.length > 400) sunucuCikti.shift(); });

function temizle() {
  try { sunucu.kill(); } catch { /* zaten kapalı */ }
  for (let i = 0; i < 10; i++) { try { fs.rmSync(VERI, { recursive: true, force: true }); return; } catch { /* dosya kilitli olabilir */ } }
}
process.on("exit", temizle);
process.on("SIGINT", () => process.exit(130));

async function sunucuHazir() {
  for (let i = 0; i < 120; i++) {
    if (sunucuKapandi) return false;
    if (!(await portBos(PORT)) && !(await portBos(HTTPS_PORT))) return true;
    await uyu(500);
  }
  return false;
}

// ---------- İstemci ----------
// sifreli: wss (18788) / ws (18787). origin: false ise Origin başlığı gönderilmez.
function baglan({ sifreli = true, host = IP, origin = true } = {}) {
  const port = sifreli ? HTTPS_PORT : PORT, sema = sifreli ? "wss" : "ws", hs = sifreli ? "https" : "http";
  const ws = new WebSocket(`${sema}://${host}:${port}/ws`, {
    rejectUnauthorized: false, maxPayload: 64 * 1024 * 1024, perMessageDeflate: false,
    headers: origin ? { Origin: `${hs}://${host}:${port}` } : {},
  });
  const c = { ws, gelen: [], kapandi: false, kod: null, surum: 0, acik: false };
  ws.on("message", (d) => {
    let m; try { m = JSON.parse(String(d)); } catch { return; }
    c.gelen.push(m);
    if ((m.tip === "ayarlar" || m.tip === "ayarlarKaydedildi") && typeof m.surum === "number") c.surum = m.surum;
  });
  ws.on("open", () => { c.acik = true; });
  ws.on("close", (kod) => { c.kapandi = true; c.kod = kod; });
  ws.on("error", () => { c.kapandi = true; });
  c.acildi = () => new Promise((coz) => {
    if (c.acik) return coz(true);
    if (c.kapandi) return coz(false);
    ws.once("open", () => coz(true)); ws.once("close", () => coz(false)); ws.once("error", () => coz(false));
  });
  c.gonder = (m) => { if (ws.readyState === WebSocket.OPEN) ws.send(typeof m === "string" ? m : JSON.stringify(m)); };
  // Koşula uyan mesajı bekler (önce gelmişse hemen döner); süre dolunca null
  c.bekle = async (fn, ms = 3000, bas = 0) => {
    const son = Date.now() + ms;
    for (;;) {
      const m = c.gelen.slice(bas).find(fn);
      if (m) return m;
      if (Date.now() > son || c.kapandi) return c.gelen.slice(bas).find(fn) || null;
      await uyu(20);
    }
  };
  c.kapat = () => { try { ws.terminate(); } catch { /* önemsiz */ } };
  return c;
}
async function girisYap(rol, ek = {}) {
  const c = baglan(ek);
  if (!(await c.acildi())) return null;
  c.gonder({ tip: "merhaba", anahtar: K[rol] });
  const h = await c.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  if (!h || h.tip !== "hosgeldin") { c.kapat(); return null; }
  await c.bekle((m) => m.tip === "ayarlar", 3000);
  return c;
}
// Tanım yazabilen Sahip anahtarı: önceki denemeler cSahip anahtarını bilerek şifresiz bağlantıdan gönderir (19, 21, 23, 27) ve
// sunucu o cihazı "şifresiz" işaretler (artık tanım yazamaz). Sahip rolünde ve şifresiz işareti olmayan ilk cihaz seçilir.
function yazanSahip() {
  let kayitli = []; try { kayitli = JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar; } catch { /* boş */ }
  const a = [["cSahip", "sahip"], ["cSahip2", "sahip2"]].find(([id]) => kayitli.some((c) => c.id === id && c.rol === "sahip" && !c.sifresiz));
  return a ? a[1] : "sahip";
}
let komutNo = 0;
async function komut(c, tur, veri = {}) {
  const id = "k" + (++komutNo), bas = c.gelen.length;
  c.gonder({ tip: "komut", id, tur, veri });
  return c.bekle((m) => m.tip === "sonuc" && m.id === id, 4000, bas);
}
async function istek(c, mesaj, cevapTip, ms = 3000) {
  const bas = c.gelen.length;
  c.gonder(mesaj);
  return c.bekle((m) => m.tip === cevapTip, ms, bas);
}
// Ayar kaydı: bağlantı başına 500 ms aralık (komutlar.js); cevap ayarlarKaydedildi ya da ayarlar (çakışma/ret)
async function ayarKaydet(c, V) {
  await uyu(600);
  const bas = c.gelen.length;
  c.gonder({ tip: "ayarlarKaydet", V, temel: c.surum });
  return c.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 3000, bas);
}
// Sunucudaki ortak ayarın şu anki hali: yeni bir Normal bağlantının girişte aldığı V
async function sunucuV() {
  const c = await girisYap("normal");
  if (!c) return null;
  const m = c.gelen.filter((x) => x.tip === "ayarlar").pop();
  c.kapat();
  return m ? m.V : null;
}
const kopya = (x) => JSON.parse(JSON.stringify(x));
const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Kuru çalışma kaydı: verilen zamandan sonra "yapılacaktı" denen çağrılar (tuş bırakma temizliği hariç: zararsız)
const BIRAKMA = new Set(["hepsiniBirak", "fareBirak"]);
function kuruCagrilar(sonra = 0) {
  let l = [];
  try { l = fs.readFileSync(KURU, "utf8").split("\n").filter(Boolean).map((s) => JSON.parse(s)); } catch { /* henüz yok */ }
  return l.filter((x) => x.zaman >= sonra && !BIRAKMA.has(x.islev));
}
// Beklenen kuru çağrı kayda düşene kadar bekler (sabit süre yerine olay; makro "tamam" cevabı adımlar çalışmadan döner).
// Süre dolarsa (ms) false: gerçekten çalışmadı demektir. (I15: sabit 800 ms yük altında yetmiyordu)
async function kuruBekle(sonra, fn, ms = 8000) {
  const son = Date.now() + ms;
  for (;;) {
    if (kuruCagrilar(sonra).some(fn)) return true;
    if (Date.now() > son) return false;
    await uyu(25);
  }
}

// ---------- Sadece bazı denemeler: npm run saldiri-denemesi -- --sadece 20,22 (iş sırasında hızlı tekrar; tam tur bayraksız) ----------
const SADECE = (() => { const i = process.argv.indexOf("--sadece"); return i > 0 ? String(process.argv[i + 1] || "").split(",").map(Number).filter(Boolean) : null; })();
function calis(no) { return !SADECE || SADECE.includes(no); }

// ---------- Sonuç tablosu ----------
const sonuclar = [];
function deneme(no, ad) {
  const d = { no, ad, kontroller: [], zayif: [] };
  sonuclar.push(d);
  console.log(`\n=== ${no}. ${ad} ===`);
  return {
    kontrol(aciklama, gecti, ayrinti = "") {
      d.kontroller.push({ aciklama, gecti });
      console.log(`  ${gecti ? "✓" : "✗"} ${aciklama}${ayrinti ? "  (" + ayrinti + ")" : ""}`);
    },
    zayif(aciklama, ayrinti = "") {
      d.zayif.push(aciklama);
      console.log(`  ~ ZAYIF: ${aciklama}${ayrinti ? "  (" + ayrinti + ")" : ""}`);
    },
  };
}

// Ortak ayarın deneme başındaki hali (2. bölümden itibaren karşılaştırma için; yürütücü 1. bölümden sonra bir kez alır)
let vBaslangic;
async function baslangicAl() { vBaslangic = await sunucuV(); }

export { OBS_KOPYA, PORT, HTTPS_PORT, TWITCH_PORT, YOUTUBE_PORT, KOK, uyu, IP, portBos, VERI, anahtar, ozet, K, YEREL, simdi, cihaz, V0, KURU, sunucuCikti, sunucuKapandi, temizle, sunucuHazir, baglan, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, ayni, kuruCagrilar, kuruBekle, SADECE, calis, sonuclar, deneme, vBaslangic, baslangicAl };
