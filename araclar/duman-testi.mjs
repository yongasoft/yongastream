// Duman testi (7b): büyük işlerden sonra temel işler bozulmadı mı, kendi kendine yoklar.
// Çalıştırma: npm run duman-testi   (CLAUDE.md "Denetim": büyük işlerden sonra)
//
// Düzenek saldiri-denemesi.mjs ile aynı: programın sunucusu Electron olmadan, AYRI bir kopya olarak başlar.
// Kullanıcının programına ve verisine dokunmaz:
//   - geçici klasör (işletim sisteminin geçici klasöründe, sonunda silinir): <geçici>/veri (YONGA_VERI) ve yanında
//     <geçici>/yedekler (yedek.js yedekleri veri klasörünün yanına yazar); portlar 18787/18788
//   - gerçek OBS'e bağlanmaz (obsOtomatik kapalı, adres ws://127.0.0.1:1; 10. bölümde sahte OBS)
//   - kuru çalışma kipi (YONGA_KURU=1): gerçek tuş/fare/program/ses yok; yapılacak olan kuru-cagrilar.jsonl'a yazılır
// Yoklananlar: 1 sunucu açılıyor · 2 bilgisayar (yerel) ve telefon (şifreli) bağlantısı · 3 düğme/makro tetikleme (kuru)
//   4 ayar kaydedilip geri okunuyor, telefona da gidiyor · 5 yedek alınıp geri yükleniyor (yeniden açılışta uygulanıyor)
//   6 OBS yokken sayfalar/ekranlar açılıyor, OBS komutları cevapsız kalmıyor, sunucu çökmüyor
//   7 makro bölümü bilerek bozuk açılınca (YONGA_BOZUK_BOLUM, sadece kuru kipte) öbür bölümler ve bağlantı çalışıyor
//   8 canlı dil değişimi: Electron'un gizli penceresinde Türkçe → English, bütün bölümler ve Ayarlar sekmeleri taranır
//   9 sunucunun gönderip arayüzün dinlediği her mesaj tipi baglanti.js dağıtım listesinde (dosya taraması)
//  10 OBS bağlıyken (sahte-obs.mjs, port 18789; gerçek OBS'e dokunmaz): OBS durumu ve Mikser bilgisayara ve telefona bağlı gidiyor
//  11 bağlantı merkezi (deneme kaynağı, olay katmanı) · 12 foto ve klip (sahte OBS ile düğme ve sohbet komutu, sınırlar, eşzamanlılık)
//  13 çoklu yayın (sahte OBS → yerel alıcı → sahte platform; RTMP ve RTMPS, sonradan bağlanan hedef, işlemci ölçümü; Electron içinde)
//  14 kurgu işaretleri · 15 OBS'e hepsini gönder (sahte OBS okuma/yazma kipi: Yeni/Değişmiş/Aynı, sadece gerekenler, kullanıcının kaynağına dokunmaz,
//     sadece onaylanan, ad çakışması, aynı adlı sahne, istek sürerken kopma; FK: sayaç/liste/bant/çubuk, tek tek yolla aynı iz)
//  16 kendi sahne şablonu (iş kartı K; sahte OBS okuma/yazma kipi): kaydet, kapatıp açınca kalıyor, yedeğe giriyor, bütün cihazlara aynı anda;
//     "OBS'e gönder" yeni sahne kurar (var olana dokunmaz, hiçbir şey silmez), aynı adda yeni ad önerir; Sahip telefon sadece kimlikle kurar
//  17 yayın performans özeti (HG 4. parça; sahte OBS): oluşuyor, dosyada doğrulanan OBS alanları, son 20, kapatıp açınca duruyor, yedekte yok
// Sonuç: GEÇTİ / KALDI tablosu; KALDI varsa çıkış kodu 1.
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { mesajListesi } from "./mesaj-listesi.mjs";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.YONGA_DENEME_PORT) || 18787, HTTPS_PORT = PORT + 1; // YONGA_DENEME_PORT: 18787 başka oturumdaysa ayrı dizi (OBS +2, çoklu yayın +3..+5)
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));

// ---------- Ev ağı adresi (telefon gibi görünmek için; localhost "bilgisayarın kendisi" sayılır) ----------
function agAdresi() {
  for (const [ad, l] of Object.entries(os.networkInterfaces())) {
    if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(ad)) continue;
    for (const a of l || []) if (a.family === "IPv4" && !a.internal) return a.address;
  }
  return null;
}
const IP = agAdresi();
if (!IP) { console.error("Ev ağına bağlı ağ kartı yok: telefon gibi bağlanılamıyor, test yapılamadı."); process.exit(2); }

function portBos(p) {
  return new Promise((c) => { const s = net.createServer().once("error", () => c(false)).once("listening", () => s.close(() => c(true))).listen(p, "0.0.0.0"); });
}
if (!(await portBos(PORT)) || !(await portBos(HTTPS_PORT))) {
  console.error(`Port ${PORT} ya da ${HTTPS_PORT} kullanımda (önceki deneme açık kalmış olabilir). Kapatıp tekrar dene.`);
  process.exit(2);
}

// ---------- Geçici veri ----------
const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-duman-"));
const VERI = path.join(GECICI, "veri");
fs.mkdirSync(VERI);
const TELEFON = crypto.randomBytes(32).toString("base64url");
const SAHIP = crypto.randomBytes(32).toString("base64url"); // 16. bölüm: Sahip telefon (kendi sahne şablonundan sahne kurma)
const YEREL = crypto.randomBytes(32).toString("hex");
const simdi = new Date().toISOString();
fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HTTPS_PORT, obsAdres: "ws://127.0.0.1:1", obsSifre: "", obsOtomatik: false, obsBirlikteAc: false }));
fs.writeFileSync(path.join(VERI, "cihazlar.json"), JSON.stringify({ cihazlar: [
  { id: "cTelefon", ad: "Duman Telefon", ozet: crypto.createHash("sha256").update(TELEFON).digest("hex"), eklendi: simdi, sonGorulme: simdi, rol: "normal" },
  { id: "cSahipD", ad: "Duman Owner", ozet: crypto.createHash("sha256").update(SAHIP).digest("hex"), eklendi: simdi, sonGorulme: simdi, rol: "sahip" },
] }));
const V0 = { sayfalar: [{ id: "anaSayfa", ad: "Ana", dugmeler: [{ id: "d1", gorev: { tur: "makro", hedef: "mkMedya" } }] }], cihazlar: [], otomasyonlar: [] };
fs.writeFileSync(path.join(VERI, "ayarlar.json"), JSON.stringify({ surum: 1, V: V0 }));
fs.writeFileSync(path.join(VERI, "makrolar.json"), JSON.stringify({ bicim: 1, surum: 1, kontroller: [], liste: [
  { id: "mkMedya", ad: "Oynat", adimlar: [{ tur: "medya", tus: "oynat" }] },
  { id: "mkMetin", ad: "Yaz", adimlar: [{ tur: "metin", metin: "duman" }] },
] }));
const KURU = path.join(VERI, "kuru-cagrilar.jsonl");

// ---------- Kopya sunucu (geri yükleme denemesinde yeniden açılır) ----------
let sunucu = null, sunucuKapandi = true, cokme = 0;
const sunucuCikti = [];
function sunucuBaslat(ek = {}) {
  sunucuKapandi = false;
  const s = spawn(process.execPath, [path.join(KOK, "sunucu", "sunucu.js")], {
    cwd: path.join(KOK, "sunucu"), env: { ...process.env, YONGA_VERI: VERI, YONGA_KURU: "1", YONGA_YEREL: YEREL, ...ek }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  s.beklenen = false;
  s.on("exit", () => { sunucuKapandi = true; if (!s.beklenen) cokme++; });
  for (const a of [s.stdout, s.stderr]) a.on("data", (d) => { sunucuCikti.push(String(d)); if (sunucuCikti.length > 400) sunucuCikti.shift(); });
  sunucu = s;
}
async function sunucuHazir() {
  for (let i = 0; i < 120; i++) {
    if (sunucuKapandi) return false;
    if (!(await portBos(PORT)) && !(await portBos(HTTPS_PORT))) return true;
    await uyu(500);
  }
  return false;
}
async function sunucuDurdur() {
  if (!sunucu || sunucuKapandi) return;
  sunucu.beklenen = true;
  const bitti = new Promise((c) => sunucu.once("exit", c));
  sunucu.kill();
  await Promise.race([bitti, uyu(5000)]);
  for (let i = 0; i < 20 && (!(await portBos(PORT)) || !(await portBos(HTTPS_PORT))); i++) await uyu(250);
}
function temizle() {
  if (sunucu) { sunucu.beklenen = true; try { sunucu.kill(); } catch { /* zaten kapalı */ } }
  for (let i = 0; i < 10; i++) { try { fs.rmSync(GECICI, { recursive: true, force: true }); return; } catch { /* dosya kilitli olabilir */ } }
}
process.on("exit", temizle);
process.on("SIGINT", () => process.exit(130));

// ---------- İstemci ----------
function baglan({ sifreli = true, host = IP } = {}) {
  const port = sifreli ? HTTPS_PORT : PORT, sema = sifreli ? "wss" : "ws", hs = sifreli ? "https" : "http";
  const ws = new WebSocket(`${sema}://${host}:${port}/ws`, { rejectUnauthorized: false, maxPayload: 64 * 1024 * 1024, perMessageDeflate: false, headers: { Origin: `${hs}://${host}:${port}` } });
  const c = { ws, gelen: [], kapandi: false, surum: 0, acik: false };
  ws.on("message", (d) => {
    let m; try { m = JSON.parse(String(d)); } catch { return; }
    c.gelen.push(m);
    if ((m.tip === "ayarlar" || m.tip === "ayarlarKaydedildi") && typeof m.surum === "number") c.surum = m.surum;
  });
  ws.on("open", () => { c.acik = true; });
  ws.on("close", () => { c.kapandi = true; });
  ws.on("error", () => { c.kapandi = true; });
  c.acildi = () => new Promise((coz) => {
    if (c.acik) return coz(true);
    if (c.kapandi) return coz(false);
    ws.once("open", () => coz(true)); ws.once("close", () => coz(false)); ws.once("error", () => coz(false));
  });
  c.gonder = (m) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
  c.bekle = async (fn, ms = 3000, bas = 0) => {
    const son = Date.now() + ms;
    for (;;) {
      const m = c.gelen.slice(bas).find(fn);
      if (m || Date.now() > son || c.kapandi) return m || null;
      await uyu(20);
    }
  };
  c.kapat = () => { try { ws.terminate(); } catch { /* önemsiz */ } };
  return c;
}
async function giris(kim) {
  const c = kim === "bilgisayar" ? baglan({ sifreli: false, host: "localhost" }) : baglan();
  if (!(await c.acildi())) return null;
  c.gonder(kim === "bilgisayar" ? { tip: "merhaba", yerel: YEREL } : { tip: "merhaba", anahtar: TELEFON });
  const h = await c.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  if (!h || h.tip !== "hosgeldin") { c.kapat(); return null; }
  await c.bekle((m) => m.tip === "ayarlar", 3000);
  c.hosgeldin = h;
  return c;
}
let komutNo = 0;
async function komut(c, tur, veri = {}) {
  const id = "d" + (++komutNo), bas = c.gelen.length;
  c.gonder({ tip: "komut", id, tur, veri });
  return c.bekle((m) => m.tip === "sonuc" && m.id === id, 5000, bas);
}
async function istek(c, mesaj, cevapTip, ms = 5000) {
  const bas = c.gelen.length;
  c.gonder(mesaj);
  return c.bekle((m) => m.tip === cevapTip, ms, bas);
}
async function ayarKaydet(c, V) {
  await uyu(600); // bağlantı başına 500 ms aralık (komutlar.js)
  const bas = c.gelen.length;
  c.gonder({ tip: "ayarlarKaydet", V, temel: c.surum });
  return c.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 3000, bas);
}
async function sunucuV() {
  const c = await giris("bilgisayar");
  if (!c) return null;
  const m = c.gelen.filter((x) => x.tip === "ayarlar").pop();
  c.kapat();
  return m ? m.V : null;
}
const sayfaVar = (V, id) => !!V && Array.isArray(V.sayfalar) && V.sayfalar.some((s) => s.id === id);
function kuruCagrilar(sonra) {
  let l = [];
  try { l = fs.readFileSync(KURU, "utf8").split("\n").filter(Boolean).map((s) => JSON.parse(s)); } catch { /* henüz yok */ }
  return l.filter((x) => x.zaman >= sonra && x.islev !== "hepsiniBirak" && x.islev !== "fareBirak");
}
async function getir(yol) {
  try { const r = await fetch(`http://localhost:${PORT}${yol}`); return { durum: r.status, tur: r.headers.get("content-type") || "", metin: await r.text() }; }
  catch { return { durum: 0, tur: "", metin: "" }; }
}

// ---------- Sonuç tablosu ----------
const sonuclar = [];
function bolum(no, ad) {
  const d = { no, ad, kontroller: [] };
  sonuclar.push(d);
  console.log(`\n=== ${no}. ${ad} ===`);
  return (aciklama, gecti, ayrinti = "") => {
    d.kontroller.push({ aciklama, gecti: !!gecti });
    console.log(`  ${gecti ? "✓" : "✗"} ${aciklama}${ayrinti ? "  (" + ayrinti + ")" : ""}`);
  };
}
function bitir(kod) {
  console.log("\n================ SONUÇ ================");
  let kaldi = 0;
  for (const d of sonuclar) {
    const bozuk = d.kontroller.filter((k) => !k.gecti);
    if (bozuk.length) kaldi++;
    console.log(`${String(d.no).padStart(2)}. ${d.ad.padEnd(52)} ${bozuk.length ? "KALDI" : "GEÇTİ"}`);
    for (const k of bozuk) console.log(`      ✗ ${k.aciklama}`);
  }
  if (kaldi || kod) console.log("\nSunucunun son çıktısı:\n" + sunucuCikti.join("").slice(-2000));
  temizle();
  console.log(kaldi || kod ? `\n${kaldi} bölüm KALDI.` : "\nKALDI yok.");
  process.exit(kaldi || kod ? 1 : 0);
}

// =====================================================================
// ---------- 1. Sunucu açılıyor ----------
{
  const k = bolum(1, "Sunucu açılıyor (kuru kip, OBS yok)");
  console.log(`  (veri: ${VERI}, portlar ${PORT}/${HTTPS_PORT}, adres ${IP})`);
  sunucuBaslat();
  const hazir = await sunucuHazir();
  k("İki port da dinleniyor", hazir);
  if (!hazir) bitir(1);
  await uyu(500);
  const kuru = sunucuCikti.join("").includes("[kuru]");
  k("Kuru çalışma kipi açık (gerçek tuş/fare yok)", kuru);
  if (!kuru) { console.error("Kuru kip açılmadı; test güvenli değil, durduruldu."); bitir(1); }
}

// ---------- 2. Bağlantılar ----------
let pc = null, tel = null;
{
  const k = bolum(2, "Bilgisayar ve telefon bağlanıyor");
  pc = await giris("bilgisayar");
  k("Bilgisayar (yerel) bağlandı", pc && pc.hosgeldin.yerel === true);
  tel = await giris("telefon");
  k("Telefon (şifreli, ev ağı adresinden) bağlandı", tel && tel.hosgeldin.yerel !== true);
  k("İkisi de paneli (ortak ayarı) aldı", pc && tel && pc.gelen.some((m) => m.tip === "ayarlar") && tel.gelen.some((m) => m.tip === "ayarlar"));
  if (!pc || !tel) bitir(1);
}

// ---------- 3. Düğme ve makro ----------
{
  const k = bolum(3, "Düğme ve makro tetikleniyor (kuru kip)");
  let t0 = Date.now();
  const s1 = await komut(tel, "makro", { id: "mkMedya" });
  await uyu(800);
  k("Telefonda paneldeki düğme makroyu çalıştırdı", s1 && s1.ok && kuruCagrilar(t0).some((x) => x.islev === "medyaGonder"), s1 && !s1.ok ? s1.hata : kuruCagrilar(t0).map((x) => x.islev).join(","));
  t0 = Date.now();
  const s2 = await komut(pc, "makro", { id: "mkMetin" });
  await uyu(800);
  k("Bilgisayardan makro çalıştı (metin yazma)", s2 && s2.ok && kuruCagrilar(t0).length > 0, s2 && !s2.ok ? s2.hata : kuruCagrilar(t0).map((x) => x.islev).join(","));
  const s3 = await komut(tel, "makro", { id: "olmayanMakro" });
  k("Olmayan makro düzgün cevap verdi (çökme yok)", !!s3);
}

// ---------- 4. Ayar kaydı ----------
let Vyedek = null;
{
  const k = bolum(4, "Ayar kaydedilip geri okunuyor, telefona gidiyor");
  const V = JSON.parse(JSON.stringify(pc.gelen.filter((m) => m.tip === "ayarlar").pop().V));
  V.sayfalar.push({ id: "dumanSayfa", ad: "Duman", dugmeler: [] });
  V.dugmeDuzeni = { surum: 1, sira: ["y:dumanKat", "sahneler"], yeni: [{ id: "dumanKat", ad: "Duman" }] }; // DK 5: düğme listesinin kişisel düzeni
  const telBas = tel.gelen.length;
  const r = await ayarKaydet(pc, V);
  k("Bilgisayardan kayıt kabul edildi", r && r.tip === "ayarlarKaydedildi", r ? r.tip + (r.hata ? " " + r.hata : "") : "cevap yok");
  const telGelen = await tel.bekle((m) => m.tip === "ayarlar" && sayfaVar(m.V, "dumanSayfa"), 3000, telBas);
  k("Açık telefona yeni hali hemen gitti (eşzamanlılık)", !!telGelen);
  await uyu(1200);
  Vyedek = await sunucuV();
  k("Yeni bağlantı kaydedilen hali okuyor", sayfaVar(Vyedek, "dumanSayfa"));
  let dosya = null;
  try { dosya = JSON.parse(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")); } catch { /* yok */ }
  k("Diske yazıldı (ayarlar.json)", dosya && sayfaVar(dosya.V, "dumanSayfa"));
}

// ---------- 5. Yedek ----------
{
  const k = bolum(5, "Yedek alınıp geri yükleniyor, sorun raporu hazırlanıyor");
  const red = await istek(tel, { tip: "yedekIndir" }, "yedekSonuc");
  k("Telefondan yedek istenemiyor (sadece bilgisayar)", red && red.ok === false);
  // Sorun raporu (8b): sadece bilgisayar; içinde kullanıcı adı, kullanıcı klasörü ve IP adresi kalmamalı
  const sr = await istek(tel, { tip: "sorunRapor", istek: 1 }, "sorunRapor");
  k("Telefondan sorun raporu istenemiyor (sadece bilgisayar)", sr && sr.ok === false);
  const so = await istek(pc, { tip: "sorunRapor", istek: 2 }, "sorunRapor", 10000);
  const kAd = (() => { try { return os.userInfo().username; } catch { return ""; } })();
  const sizinti = !so || !so.ok ? "cevap yok" : (kAd.length >= 3 && so.metin.toLowerCase().includes(kAd.toLowerCase())) ? "kullanıcı adı"
    : /[A-Za-z]:\\Users\\(?!…)/i.test(so.metin) ? "kullanıcı klasörü" : /\b\d{1,3}(\.\d{1,3}){3}\b/.test(so.metin) ? "IP adresi" : "";
  k("Bilgisayardan sorun raporu alındı, süzgeçten geçmiş", so && so.ok === true && /yongastream sorun raporu/.test(so.metin) && Array.isArray(so.ozet) && !sizinti, sizinti);
  const y = await istek(pc, { tip: "yedekIndir" }, "yedekDosya", 10000);
  k("Bilgisayardan yedek dosyası alındı", y && typeof y.veri === "string" && y.veri.length > 0, y ? Math.round(y.veri.length * 0.75) + " bayt" : "cevap yok");
  // Yedekten sonra bir değişiklik: geri yüklenince gitmeli
  const V2 = JSON.parse(JSON.stringify(Vyedek));
  V2.sayfalar.push({ id: "sonradanSayfa", ad: "Sonradan", dugmeler: [] });
  delete V2.dugmeDuzeni; // yedekten sonra "Varsayılana dön": geri yüklenince düzen geri gelmeli
  pc.surum = pc.gelen.filter((m) => typeof m.surum === "number").pop()?.surum ?? pc.surum;
  const r2 = await ayarKaydet(pc, V2);
  k("Yedekten sonra ayar değişti", r2 && r2.tip === "ayarlarKaydedildi");
  if (y && y.veri) {
    const g = await istek(pc, { tip: "yedekYukle", parca: 0, toplam: 1, veri: y.veri }, "yedekSonuc", 10000);
    k("Yedek dosyası yüklendi, geri yükleme hazırlandı", g && g.ok === true, g ? g.hata || "" : "cevap yok");
    const d = await istek(pc, { tip: "yedekDurum" }, "yedekDurum");
    k("Geri yüklemeden önceki hal ayrıca yedeklendi", d && Array.isArray(d.liste) && d.liste.some((x) => x.tur === "once"), d ? d.liste.map((x) => x.tur).join(",") : "cevap yok");
    // Electron yokken program kendini yeniden başlatamaz: kopya sunucu elle kapatılıp açılır, açılışta uygulanır
    pc.kapat(); tel.kapat();
    await sunucuDurdur();
    sunucuBaslat();
    const hazir = await sunucuHazir();
    k("Sunucu yeniden açıldı", hazir);
    if (hazir) {
      await uyu(500);
      const V3 = await sunucuV();
      k("Yedekteki hal geri geldi, sonraki değişiklik gitti", sayfaVar(V3, "dumanSayfa") && !sayfaVar(V3, "sonradanSayfa"), V3 ? V3.sayfalar.map((s) => s.id).join(",") : "okunamadı");
      k("Düğme listesinin kişisel düzeni yedekten geri geldi (DK 5)", !!V3 && !!V3.dugmeDuzeni && JSON.stringify(V3.dugmeDuzeni.yeni) === JSON.stringify([{ id: "dumanKat", ad: "Duman" }]));
      let mk = null;
      try { mk = JSON.parse(fs.readFileSync(path.join(VERI, "makrolar.json"), "utf8")); } catch { /* yok */ }
      k("Makrolar yerinde", mk && Array.isArray(mk.liste) && mk.liste.some((x) => x.id === "mkMedya") && mk.liste.some((x) => x.id === "mkMetin"));
    }
  }
}

// ---------- 6. OBS yokken sayfalar ve ekranlar ----------
{
  const k = bolum(6, "OBS yokken sayfalar ve ekranlar açılıyor");
  const htmller = [
    ...["index.html", "kurulum.html", "vitrin.html", "turkmorfizm/vitrin.html"].filter((f) => fs.existsSync(path.join(KOK, "arayuz", f))).map((f) => "/" + f),
    ...fs.readdirSync(path.join(KOK, "mevcut")).filter((f) => f.endsWith(".html")).map((f) => "/mevcut/" + f),
  ];
  const bozukSayfa = [], bozukParca = [], denenen = new Set();
  for (const yol of htmller) {
    const r = await getir(yol);
    if (r.durum !== 200 || !/html/.test(r.tur)) { bozukSayfa.push(`${yol} (${r.durum})`); continue; }
    // Sayfanın kendi dosyaları (js/css/resim) da gelmeli
    for (const [, ref] of r.metin.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)/gi)) {
      if (/^(https?:|data:|mailto:|javascript:|\/\/|ws)/i.test(ref) || ref.includes("${")) continue;
      const tam = new URL(ref, `http://x${yol}`).pathname;
      if (denenen.has(tam)) continue;
      denenen.add(tam);
      const p = await getir(tam);
      if (p.durum !== 200) bozukParca.push(`${tam} (${p.durum}, ${yol})`);
    }
  }
  k(`${htmller.length} sayfa/ekran açılıyor`, bozukSayfa.length === 0, bozukSayfa.join(", "));
  k(`Sayfaların ${denenen.size} dosyası (js/css/resim) geliyor`, bozukParca.length === 0, bozukParca.slice(0, 5).join(", "));
  // Arayüz kodunda yazım hatası yok (tarayıcı sayfayı hiç açamazdı)
  const jsler = [path.join(KOK, "arayuz", "sw.js"), ...fs.readdirSync(path.join(KOK, "arayuz", "js")).filter((f) => f.endsWith(".js")).map((f) => path.join(KOK, "arayuz", "js", f)),
    ...fs.readdirSync(path.join(KOK, "arayuz", "turkmorfizm")).filter((f) => f.endsWith(".js")).map((f) => path.join(KOK, "arayuz", "turkmorfizm", f)),
    ...fs.readdirSync(path.join(KOK, "mevcut")).filter((f) => f.endsWith(".js")).map((f) => path.join(KOK, "mevcut", f))];
  const yazimHatasi = jsler.filter((f) => spawnSync(process.execPath, ["--check", f], { windowsHide: true }).status !== 0).map((f) => path.basename(f));
  k(`Arayüzün ${jsler.length} js dosyasında yazım hatası yok`, yazimHatasi.length === 0, yazimHatasi.join(", "));
  // OBS'e giden komutlar OBS yokken cevapsız kalmamalı
  const c = await giris("bilgisayar");
  k("Bilgisayar yeniden bağlandı", !!c);
  if (c) {
    const o = c.gelen.find((m) => m.tip === "obs" || m.tip === "durum");
    k("OBS durumu bildirildi", !!o, o ? o.tip : "");
    const cevapsiz = [];
    for (const tur of ["kaynakListesi", "sahneGoruntu", "kesIsareti"]) { if (!(await komut(c, tur, {}))) cevapsiz.push(tur); }
    k("OBS komutları OBS yokken cevap veriyor (askıda kalmıyor)", cevapsiz.length === 0, cevapsiz.join(","));
    c.kapat();
  }
  await uyu(500);
  k("Sunucu test boyunca hiç çökmedi", !sunucuKapandi && cokme === 0, cokme ? cokme + " kez kapandı" : "");
}

// ---------- 7. Bir bölüm bozukken öbürleri çalışıyor (hata yalıtımı, §18) ----------
{
  const k = bolum(7, "Bir bölüm bozukken öbür bölümler çalışıyor");
  await sunucuDurdur();
  const cikisBas = sunucuCikti.length;
  sunucuBaslat({ YONGA_BOZUK_BOLUM: "makro" });
  const hazir = await sunucuHazir();
  k("Makro bölümü bozukken sunucu açıldı", hazir);
  if (hazir) {
    await uyu(500);
    k("Bozuk bölüm kayda yazıldı", sunucuCikti.slice(cikisBas).join("").includes("[makro] bölümü açılamadı"));
    const c = await giris("bilgisayar");
    const t = await giris("telefon");
    k("Bilgisayar ve telefon bağlandı", !!c && !!t);
    if (c && t) {
      const s = await komut(t, "makro", { id: "mkMedya" });
      k("Makro düğmesi \"çalışmıyor\" diye cevap verdi (askıda kalmadı)", s && s.ok === false && !!s.hata, s ? s.hata || "ok" : "cevap yok");
      const V = JSON.parse(JSON.stringify(c.gelen.filter((m) => m.tip === "ayarlar").pop().V));
      V.sayfalar.push({ id: "bozukSayfa", ad: "Bozuk", dugmeler: [] });
      const r = await ayarKaydet(c, V);
      k("Ayar kaydı çalışıyor", r && r.tip === "ayarlarKaydedildi", r ? r.tip : "cevap yok");
      k("OBS komutu cevap veriyor", !!(await komut(c, "kaynakListesi", {})));
      await uyu(300);
      k("Telefonun bağlantısı açık kaldı", !t.kapandi && !c.kapandi);
      c.kapat(); t.kapat();
    }
  }
  await uyu(500);
  k("Sunucu çökmedi", !sunucuKapandi);
}

// Electron'u pencereli açmak için: bu komut başka bir Electron programının içinden çalışıyorsa ELECTRON_RUN_AS_NODE kalıtılmış olabilir
function ortamElectron() { const o = { ...process.env }; delete o.ELECTRON_RUN_AS_NODE; return o; }
// ---------- 8. Canlı dil değişimi (§18): program açıkken dil değişince hiçbir yazı eski dilde kalmıyor ----------
// Electron'un gizli penceresi (canli-dil-pencere.cjs) arayüzü bilgisayar gibi açar, Türkçeden English'e geçer, bütün bölümleri
// ve Ayarlar sekmelerini gezer. Görünen yazılar ve title/placeholder/aria-label dil-turkce.mjs'in kuralıyla taranır
// (kullanıcı içeriği ve bilerek Türkçe kayıt listesi hariç). Kalıcı: dil-denetim'in göremediği (veriden/sunucudan gelen,
// sonradan çizilen) yazıları yakalar.
{
  const k = bolum(8, "Canlı dil değişimi: hiçbir yazı eski dilde kalmıyor");
  await sunucuDurdur();
  sunucuBaslat();
  const hazir = await sunucuHazir();
  k("Sunucu açıldı", hazir);
  const c = hazir ? await giris("bilgisayar") : null;
  if (c) {
    const V = JSON.parse(JSON.stringify(c.gelen.filter((m) => m.tip === "ayarlar").pop().V));
    V.dil = "tr";
    const r = await ayarKaydet(c, V);
    k("Program dili Türkçeye alındı (başlangıç)", r && r.tip === "ayarlarKaydedildi", r ? r.tip : "cevap yok");
    c.kapat();
    const cikti = path.join(GECICI, "canli-dil.json");
    const { default: electron } = await import("electron");
    const e = spawnSync(electron, [path.join(KOK, "araclar", "canli-dil-pencere.cjs")], { windowsHide: true, timeout: 120000,
      env: { ...ortamElectron(), CANLI_ADRES: `http://localhost:${PORT}/#yerel=${YEREL}`, CANLI_CIKTI: cikti, CANLI_PROFIL: path.join(GECICI, "electron-profil") } });
    let s = null; try { s = JSON.parse(fs.readFileSync(cikti, "utf8")); } catch { /* aşağıda KALDI */ }
    k("Deneme penceresi çalıştı", s && !s.hata, s ? s.hata.split("\n")[0] : "sonuç yok (çıkış " + e.status + "): " + String(e.stderr || "").slice(-300));
    if (s) {
      for (const a of s.adimlar) k(a.ad, a.ok, a.bilgi);
      const { turkceMi, sozlukKur } = await import("./dil-turkce.mjs");
      sozlukKur(KOK);
      const dilAdlari = new Set(fs.readdirSync(path.join(KOK, "arayuz", "dil")).filter((f) => /^[a-z]{2}\.json$/.test(f))
        .map((f) => (JSON.parse(fs.readFileSync(path.join(KOK, "arayuz", "dil", f), "utf8"))._dil || {}).ad).filter(Boolean));
      // Kullanıcı içeriği: V'deki yazılar ve bu testin kendi verisi (makro adları/metni, telefon adı)
      // 3 harften kısa olanlar (dil kodu "en" gibi) silinmez: kelimenin içinden silinince ("blender" → "bl der") yanlış Türkçe çıkar
      const kullanici = [...new Set([...(s.kullanici || []), "Duman Telefon", "Oynat", "Yaz", "duman"])].filter((u) => String(u).length >= 3).sort((a, b) => b.length - a.length);
      // İngilizce dil dosyasında aynen geçen yazı programın kendi İngilizcesidir (Rehber'deki "Türkçe Q klavyede ş, ğ" örnekleri gibi)
      const enMetin = Object.values(JSON.parse(fs.readFileSync(path.join(KOK, "arayuz", "dil", "en.json"), "utf8"))).filter((v) => typeof v === "string")
        .map((v) => v.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ")).join("\n");
      const temiz = (m) => { for (const u of kullanici) m = m.split(u).join(" "); return m; };
      const turkce = [...new Set(s.yazilar.filter((y) => !dilAdlari.has(y.metin) && !enMetin.includes(y.metin) && turkceMi(temiz(y.metin))).map((y) => `${y.yer} ${y.tur}: ${y.metin.slice(0, 80)}`))];
      k(`English'te Türkçe yazı yok (${s.yazilar.length} yazı tarandı)`, s.yazilar.length > 200 && turkce.length === 0, turkce.length ? turkce.length + " tane" : "");
      for (const t of turkce.slice(0, 25)) console.log("      " + t);
      if (turkce.length > 25) console.log(`      … ${turkce.length - 25} tane daha`);
    }
  }
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
}

// ---------- 9. Sunucu mesajları arayüze ulaşıyor (dosya taraması) ----------
// Sunucunun gönderdiği ve arayüzde dinlenen her mesaj tipi baglanti.js'teki dağıtım listesinde olmalı
// (4b Voicemeeter: "vm" listede yoktu, kartlar hiç görünmedi; liste dışı mesaj artık kayda uyarı düşer ama listeye eklenmeli)
{
  const k = bolum(9, "Sunucu mesajları arayüz dağıtımında var");
  const { dinlenen, listede, eksik } = mesajListesi(KOK); // araclar/mesaj-listesi.mjs (tasarim-denetim de çağırır)
  k(`Dinlenen ${dinlenen.size} tipten sunucunun gönderdikleri listede`, listede.size > 30 && eksik.length === 0, eksik.join(", "));
  k("Voicemeeter durumu (vm) listede", listede.has("vm") && listede.has("vmRed"));
}

// ---------- 10. OBS bağlıyken (sahte OBS) ----------
// H. 0.5.2: önceki bölümler hep OBS'siz çalıştığı için "OBS bağlı ama Mikser 'OBS bağlı değil' diyor" görülemezdi. Burada gerçek OBS
// yerine sahte OBS (sahte-obs.mjs, 127.0.0.1:18789; sadece örnek cevap verir) bağlanır. Önce sayfalar bağlanır, OBS sonra açılır
// (program OBS'ten önce açıldığında olduğu gibi): bilgisayar ve telefon OBS'i bağlı görmeli, Mikser kaynakları gelmeli.
{
  const k = bolum(10, "OBS bağlıyken (sahte OBS): durum ve Mikser bütün cihazlarda");
  const OBS_PORT = PORT + 2;
  await sunucuDurdur();
  const ayarYolu = path.join(VERI, "ayar.json");
  const ayar0 = JSON.parse(fs.readFileSync(ayarYolu, "utf8"));
  fs.writeFileSync(ayarYolu, JSON.stringify({ ...ayar0, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsOtomatik: false }));
  const cikisBas = sunucuCikti.length;
  sunucuBaslat();
  const hazir = await sunucuHazir();
  k("Sunucu açıldı", hazir);
  const c = hazir ? await giris("bilgisayar") : null;
  const t = hazir ? await giris("telefon") : null;
  k("Bilgisayar ve telefon bağlandı", !!c && !!t);
  let sahte = null;
  if (c && t) {
    for (const x of [c, t]) { x.gonder({ tip: "mikserIste" }); x.gonder({ tip: "mikserAc" }); }
    k("OBS kapalıyken Mikser \"bağlı değil\" diyor", !!(await c.bekle((m) => m.tip === "mikser" && m.bagli === false, 3000)));
    const { sahteObsAc } = await import("./sahte-obs.mjs");
    try { sahte = await sahteObsAc(OBS_PORT); } catch (h) { k("Sahte OBS açıldı", false, h.message); }
    if (sahte) {
      for (const [ad, x] of [["Bilgisayar", c], ["Telefon", t]]) {
        k(`${ad} OBS'i bağlı gördü`, !!(await x.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
        const d = await x.bekle((m) => m.tip === "durum" && m.obs && Array.isArray(m.obs.sahneler), 3000);
        k(`${ad} OBS durumunu aldı (sahneler, sesler)`, !!d && d.obs.sahneler.length === 2 && Object.keys(d.obs.sesler || {}).length === 3);
        const mk = await x.bekle((m) => m.tip === "mikser" && m.bagli === true, 5000);
        k(`${ad} Mikser'i bağlı aldı, 3 ses kaynağı`, !!mk && mk.kanallar.length === 3, mk ? mk.kanallar.map((y) => y.ad).join(", ") : "mikser mesajı bağlı gelmedi");
      }
      // Sonradan açılan sayfa (mikserIste) da bağlı almalı
      const c2 = await giris("bilgisayar");
      const mk2 = c2 ? await istek(c2, { tip: "mikserIste" }, "mikser") : null;
      k("Sonradan bağlanan sayfa Mikser'i bağlı aldı", !!mk2 && mk2.bagli === true && mk2.kanallar.length === 3);
      if (c2) c2.kapat();
    }
    const kayit = sunucuCikti.slice(cikisBas).join("");
    const hatalar = kayit.split("\n").filter((l) => /\[hata\]/.test(l));
    k("Sunucu kaydında hata yok", hatalar.length === 0, hatalar.slice(0, 3).join(" · "));
    c.kapat(); t.kapat();
  }
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();
  if (sahte) await sahte.kapat();
  fs.writeFileSync(ayarYolu, JSON.stringify(ayar0));
}

// ---------- 11. Bağlantı merkezi (iş kartı X): deneme kaynağı, olay katmanı, eşzamanlılık ----------
// Deneme kaynağı (sunucu/baglantilar/deneme.js) sadece kuru kipte görünür, dışarıya bağlanmaz: her olay türünden bir tane,
// bozuk/aşırı uzun/tekrar olaylar ve bir anda 300 mesaj üretir. Çekirdek (sunucu/baglantilar.js) bu parçayı adıyla bilmez.
{
  const k = bolum(11, "Bağlantı merkezi: deneme kaynağı ve olay katmanı");
  const cikisBas = sunucuCikti.length;
  sunucuBaslat();
  const hazir = await sunucuHazir();
  k("Sunucu açıldı", hazir);
  const c = hazir ? await giris("bilgisayar") : null;
  const t = hazir ? await giris("telefon") : null;
  k("Bilgisayar ve telefon bağlandı", !!c && !!t);
  if (c && t) {
    const cekirdek = fs.readFileSync(path.join(KOK, "sunucu", "baglantilar.js"), "utf8");
    k("Çekirdek deneme parçasını adıyla bilmiyor (parça klasörden kendiliğinden yüklenir)", !/["']deneme["']/.test(cekirdek));
    const ilk = await t.bekle((m) => m.tip === "baglantilar", 3000);
    const dn = ilk && ilk.liste.find((b) => b.id === "deneme");
    k("Telefon bağlantı listesini aldı, deneme kaynağı kapalı", !!dn && dn.acik === false && dn.durum === "kapali");
    k("Telefona giden listede gizli bilgi yok, sadece 'girildi mi'", !!dn && dn.sirVar === false && !JSON.stringify(ilk).includes("yonga-sir"));
    const red = await istek(t, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    k("Telefondan aç/kapa reddedilir", !!red && red.ok === false);
    const tBas = t.gelen.length;
    const ac = await istek(c, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    k("Bilgisayardan açıldı", !!ac && ac.ok === true);
    const bagliT = await t.bekle((m) => m.tip === "baglantilar" && m.liste.some((b) => b.id === "deneme" && b.durum === "bagli"), 3000, tBas);
    k("Durum telefonda da 'bağlı' oldu (eşzamanlı)", !!bagliT);
    await uyu(2500); // sayaçlar en çok saniyede bir gider
    const son = await istek(c, { tip: "baglantiIste" }, "baglantilar");
    const s = son && son.liste.find((b) => b.id === "deneme");
    const a = s ? s.sayac.alinan : {}, r = s ? s.sayac.reddedilen : {};
    k("Her olay türü olay katmanına düştü (sohbet, komut, takip, abone, hediye abone, bağış)",
      ["sohbet", "komut", "takip", "abone", "hediyeAbone", "bagis"].every((x) => a[x] >= 1), JSON.stringify(a));
    k("Bozuk, aşırı uzun, sahte komut ve tekrar olay reddedildi", r.bozuk >= 3 && r.uzun >= 1 && r.tur >= 1 && r.tekrar >= 1, JSON.stringify(r));
    k("Çok hızlı gelen yığının fazlası atıldı (hız sınırı)", r.hiz >= 200 && a.sohbet <= 60, `atılan ${r.hiz}, alınan sohbet ${a.sohbet}`);
    const sir = await istek(c, { tip: "baglantiSir", id: "deneme", alan: "jeton", deger: "Duman-jetonu-9" }, "baglantiSonuc");
    const sirDosya = (() => { try { return fs.readFileSync(path.join(VERI, "baglanti-sirlari.json"), "utf8"); } catch { return ""; } })();
    k("Şifreleme yokken (Electron'suz) bilgi kaydedilmez, düz yazı diske düşmez", !!sir && sir.ok === false && !sirDosya.includes("Duman-jetonu-9"));
    const tRed = await istek(t, { tip: "baglantiSir", id: "deneme", alan: "jeton", deger: "x" }, "baglantiSonuc");
    k("Telefondan bilgi girme reddedilir", !!tRed && tRed.ok === false);
    const tBas2 = t.gelen.length;
    await istek(c, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
    k("Kapatınca telefonda da 'kapalı'", !!(await t.bekle((m) => m.tip === "baglantilar" && m.liste.some((b) => b.id === "deneme" && b.durum === "kapali"), 3000, tBas2)));
    const kayit = sunucuCikti.slice(cikisBas).join("");
    k("Kayda olay içeriği yazılmadı", !/merhaba|kolay gelsin|yeni_takipci|Duman-jetonu/.test(kayit));
    const hatalar = kayit.split("\n").filter((l) => /\[hata\]/.test(l));
    k("Sunucu kaydında hata yok", hatalar.length === 0, hatalar.slice(0, 3).join(" · "));
    c.kapat(); t.kapat();
  }
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();
}

// ---------- 12. Foto ve klip (iş kartı T): düğmeden ve sohbetten, sahte OBS ile ----------
// Sahte OBS (sahte-obs.mjs, replayKlasor ile): anlık tekrar açık görünür, ekran görüntüsü küçük bir JPEG, klip kaydı geçici klasöre
// sahte dosya + "ReplayBufferSaved" olayı. Gerçek OBS'e dokunulmaz. Sohbet komutu deneme kaynağından (deneme_mod: "!foto") gelir.
{
  const k = bolum(12, "Foto ve klip: düğme, sohbet komutu, sınırlar, eşzamanlılık");
  const OBS_PORT = PORT + 2, REPLAY = path.join(GECICI, "obs-replay");
  const ayarYolu = path.join(VERI, "ayar.json");
  const ayar0 = JSON.parse(fs.readFileSync(ayarYolu, "utf8"));
  fs.writeFileSync(ayarYolu, JSON.stringify({ ...ayar0, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsOtomatik: false }));
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { replayKlasor: REPLAY }); } catch (h) { k("Sahte OBS açıldı", false, h.message); }
  const cikisBas = sunucuCikti.length;
  sunucuBaslat();
  const hazir = await sunucuHazir();
  k("Sunucu açıldı", hazir);
  const c = hazir ? await giris("bilgisayar") : null;
  const t = hazir ? await giris("telefon") : null;
  k("Bilgisayar ve telefon bağlandı", !!c && !!t);
  const FK = path.join(VERI, "foto-klip");
  const dosyalar = () => { try { return fs.readdirSync(FK, { recursive: true }).map(String).filter((x) => /\.(jpg|mp4)$/.test(x)); } catch { return []; } };
  const durum = (x, fn, bas) => x.bekle((m) => m.tip === "fotoKlip" && fn(m), 6000, bas);
  if (c && t && sahte) {
    k("OBS bağlandı", !!(await c.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
    const ilk = await istek(t, { tip: "fotoKlipIste" }, "fotoKlip");
    k("Telefon foto/klip durumunu aldı (anlık tekrar açık, sohbet komutları kapalı)", !!ilk && ilk.oturum.foto === 0 && ilk.replay === true && ilk.ayar.sohbet === false, ilk ? JSON.stringify({ o: ilk.oturum, r: ilk.replay }) : "yok");
    // Düğmeden foto (telefon, şifreli) ve klip (bilgisayar)
    let bc = c.gelen.length, bt = t.gelen.length;
    const f = await komut(t, "fotoAl");
    k("Telefondan 'foto al' çalıştı", !!f && f.ok === true, f && f.hata);
    k("Sayı bilgisayarda ve telefonda aynı anda arttı (foto 1)", !!(await durum(c, (m) => m.oturum.foto === 1, bc)) && !!(await durum(t, (m) => m.oturum.foto === 1, bt)));
    bc = c.gelen.length; bt = t.gelen.length;
    const kl = await komut(c, "klipAl");
    k("Bilgisayardan 'klip al' çalıştı", !!kl && kl.ok === true, kl && kl.hata);
    k("Klip OBS'in klasöründen bizim klasöre taşındı, sayı iki tarafta arttı (klip 1)", !!(await durum(c, (m) => m.oturum.klip === 1, bc)) && !!(await durum(t, (m) => m.oturum.klip === 1, bt)) &&
      !fs.readdirSync(REPLAY).length, dosyalar().join(", "));
    k("Dosya adları programca üretildi", dosyalar().map((x) => path.basename(x)).sort().join() === "foto-001.jpg,klip-001.mp4", dosyalar().join(", "));
    k("OBS'e sadece beklenen istekler gitti (ekran görüntüsü, anlık tekrar kaydı)", sahte.istekler.includes("GetSourceScreenshot") && sahte.istekler.includes("SaveReplayBuffer"));
    // Sohbet komutu: kapalıyken tetiklemez
    await istek(c, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    await uyu(2500);
    let s = await istek(c, { tip: "fotoKlipIste" }, "fotoKlip");
    k("Sohbet komutları kapalıyken !foto tetiklemedi (sayıldı)", !!s && s.oturum.foto === 1 && s.red.kapali >= 1, s && JSON.stringify(s.red));
    const tRed = await istek(t, { tip: "fotoKlipAyar", ayar: { sohbet: true } }, "fotoKlipSonuc");
    k("Normal telefon sohbet komutlarını açamaz", !!tRed && tRed.ok === false);
    const ac = await istek(c, { tip: "fotoKlipAyar", ayar: { sohbet: true } }, "fotoKlipSonuc");
    k("Bilgisayardan açıldı", !!ac && ac.ok === true);
    const yeniden = async () => { await istek(c, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc"); await istek(c, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc"); await uyu(2500); };
    await yeniden();
    s = await istek(c, { tip: "fotoKlipIste" }, "fotoKlip");
    k("Açıkken !foto aynı işlemi tetikledi (foto 2)", !!s && s.oturum.foto === 2, s && JSON.stringify(s.oturum));
    await yeniden();
    s = await istek(c, { tip: "fotoKlipIste" }, "fotoKlip");
    k("Aynı kişi bekleme süresi dolmadan tekrar yazınca reddedildi", !!s && s.oturum.foto === 2 && s.red.bekleme >= 1, s && JSON.stringify(s.red));
    await istek(c, { tip: "fotoKlipAyar", ayar: { kisiFoto: 0, genelFoto: 0, ustFoto: 2 } }, "fotoKlipSonuc");
    await yeniden();
    s = await istek(c, { tip: "fotoKlipIste" }, "fotoKlip");
    k("Yayın başına üst sınır dolunca reddedildi", !!s && s.oturum.foto === 2 && s.red.sinir >= 1, s && JSON.stringify(s.red));
    await istek(c, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
    // Gün sınırı: en eski fotoğrafı 10 gün geriye al; ayar değişince temizlik çalışır
    const eski = dosyalar().find((x) => x.endsWith("foto-001.jpg"));
    if (eski) { const z = new Date(Date.now() - 10 * 86400000); fs.utimesSync(path.join(FK, eski), z, z); }
    await istek(c, { tip: "fotoKlipAyar", ayar: { gun: 7 } }, "fotoKlipSonuc");
    k("Gün sınırını geçen dosya kendiliğinden silindi", !!eski && !dosyalar().some((x) => x.endsWith("foto-001.jpg")) && dosyalar().length === 2, dosyalar().join(", "));
    const giden = JSON.stringify(t.gelen.filter((m) => m.tip === "fotoKlip"));
    k("Telefona dosya yolu gitmedi", !giden.includes(path.basename(GECICI)) && !/[A-Za-z]:\\\\|foto-0\d\d|klip-0\d\d/.test(giden));
    const kayit = sunucuCikti.slice(cikisBas).join("");
    k("Kayda sohbet içeriği (ad, mesaj) yazılmadı", !/deneme_mod|merhaba|kolay gelsin/.test(kayit));
    const hatalar = kayit.split("\n").filter((l) => /\[hata\]/.test(l));
    k("Sunucu kaydında hata yok", hatalar.length === 0, hatalar.slice(0, 3).join(" · "));
  }
  if (c) c.kapat(); if (t) t.kapat();
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();
  if (sahte) await sahte.kapat();
  fs.writeFileSync(ayarYolu, JSON.stringify(ayar0));
  // Z4 T-1, T-2: klip taşıma (kendi geçici klasöründe, sahte OBS nesnesiyle; foto-klip-yaris.mjs)
  const yr = spawnSync(process.execPath, [path.join(KOK, "araclar", "foto-klip-yaris.mjs")], { encoding: "utf8", windowsHide: true, timeout: 30000 });
  let ys = null; try { ys = JSON.parse(String(yr.stdout).trim().split("\n").pop()); } catch { /* aşağıda KALDI */ }
  k("Aynı anda iki klip üst üste yazmıyor (başka sürücüden yavaş kopya sürerken ikinci klip)", !!ys && ys.t1, ys ? JSON.stringify(ys.ayrinti) : String(yr.stderr).slice(-300));
  k("OBS'in bildirdiği yol kayıt klasörü dışındaysa ya da dosya eskiyse taşınmıyor", !!ys && ys.t2Disari && ys.t2Eski);
}

// ---------- 13. Çoklu yayın (iş kartı U; 2. adım tek hedef, 3. adım birden çok platform) ----------
// Sahte OBS ve sahte platformlar (sahte-rtmp.mjs) programın kendi protokol katmanıyla, hepsi 127.0.0.1'de; gerçek OBS'e ve gerçek platforma
// hiçbir şey gitmez, gerçek yayın anahtarı yok. A: Node kopya sunucu (varsayılan kapalı, yetki, eşzamanlılık, adres doğrulama ve red nedeni,
// liste sınırı, şifreleme yokken anahtar kaydedilmez). B: Electron içinde kopya sunucu (şifreli anahtar gerçekten saklanabildiği için aktarım
// burada): eski tek hedefli kurulumun taşınması, bölüm adsız RTMPS adresi (rtmps://sunucu/), iki platforma aynı anda bayt bayt aynı, birinin
// anahtarı yanlışken öbürü sürer, sonradan bağlanan hedef başlangıç bilgisi + anahtar kareden başlar, işlemci/bellek ölçümü.
{
  const k = bolum(13, "Çoklu yayın: yerel alıcı → birden çok platform (sahte OBS/platform)");
  const S = await import(new URL("./sahte-rtmp.mjs", import.meta.url).href);
  const R = await import(new URL("../sunucu/rtmp.js", import.meta.url).href);
  const YP = PORT + 3, PP = PORT + 4, PS = PORT + 5;
  const dinliyor = (host, port) => new Promise((c) => { const s = net.connect(port, host); s.once("connect", () => { s.destroy(); c(true); }); s.once("error", () => c(false)); setTimeout(() => { s.destroy(); c(false); }, 1500); });
  const sonCy = (c, bas = 0) => c.gelen.slice(bas).filter((m) => m.tip === "cokluYayin").pop() || null;
  const hedefi = (m, id) => (m && m.hedefler || []).find((h) => h.id === id) || null;
  // Bölüm adsız adres (U 3. adım): OBS "Özel" sunucudaki gibi uygulama boş, tcUrl adresin verildiği hâli
  const kick = R.adresCoz("rtmps://fa723fc1b171.global-contribute.live-video.net/"), kick2 = R.adresCoz("rtmps://ornek.live-video.net");
  k("Bölüm adsız adres (rtmps://sunucu/ ve rtmps://sunucu) kabul ediliyor: uygulama boş, tcUrl verildiği gibi, kapı 443",
    !!kick && kick.uygulama === "" && kick.tcUrl === "rtmps://fa723fc1b171.global-contribute.live-video.net/" && kick.port === 443 && !!kick2 && kick2.uygulama === "" && kick2.tcUrl === "rtmps://ornek.live-video.net");
  k("Yapıştırılan adresin başındaki/sonundaki boşluk ve görünmez işaret kırpılıyor", R.adresTemizle("\u200b rtmps://x.net/ \ufeff\n") === "rtmps://x.net/");
  fs.writeFileSync(path.join(VERI, "coklu-yayin.json"), JSON.stringify({ acik: false, adres: "", port: YP }));
  const cikisBas = sunucuCikti.length;
  sunucuBaslat();
  let c = null, t = null;
  if (await sunucuHazir()) { c = await giris("bilgisayar"); t = await giris("telefon"); }
  k("Bilgisayar ve telefon bağlandı", !!c && !!t);
  if (c && t) {
    const ilk = await t.bekle((m) => m.tip === "cokluYayin", 3000);
    k("Varsayılan kapalı: telefonda 'kapali', yerel kapı dinlenmiyor", !!ilk && ilk.acik === false && ilk.durum === "kapali" && !(await dinliyor("127.0.0.1", YP)));
    const tRed = await istek(t, { tip: "cokluYayinAc", acik: true }, "cokluYayinSonuc");
    k("Telefondan açılamıyor", !!tRed && tRed.ok === false && !(await dinliyor("127.0.0.1", YP)));
    const tBas = t.gelen.length;
    const ac = await istek(c, { tip: "cokluYayinAc", acik: true }, "cokluYayinSonuc");
    const pcM = await c.bekle((m) => m.tip === "cokluYayin" && m.durum === "obsBekleniyor", 3000);
    const tM = await t.bekle((m) => m.tip === "cokluYayin" && m.durum === "obsBekleniyor", 3000, tBas);
    k("Bilgisayardan açıldı; 'OBS bekleniyor' telefonda da aynı anda", !!ac && ac.ok && !!pcM && !!tM);
    k("Açıkken sadece 127.0.0.1'de dinliyor (ev ağı adresinden bağlanılamıyor)", (await dinliyor("127.0.0.1", YP)) && !(await dinliyor(IP, YP)));
    const yerel = pcM && pcM.obsAnahtar;
    k("Bilgisayar OBS'e girilecek yerel adres ve anahtarı aldı", !!pcM && pcM.obsSunucu === `rtmp://127.0.0.1:${YP}/yonga` && /^[0-9a-f]{32}$/.test(yerel || ""));
    const hA = await istek(c, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/app`, anahtar: "duman-platform-anahtari" }, "cokluYayinSonuc");
    const sirD = (() => { try { return fs.readFileSync(path.join(VERI, "coklu-yayin-sirlari.json"), "utf8"); } catch { return ""; } })();
    k("Şifreleme yokken (Electron'suz) yayın anahtarı kaydedilmez, diske düz yazı düşmez", !!hA && hA.ok === false && !sirD.includes("duman-platform-anahtari"));
    const hD = await istek(c, { tip: "cokluYayinHedef", adres: "rtmps://ingest.ornek-platform.com/app" }, "cokluYayinSonuc");
    k("Kopya ortamda dışarıdaki hedef reddedilir", !!hD && hD.ok === false);
    // Z4 U-2: bozuk % kodlu adres cevapsız kalmaz; U-1: anahtarlı tam adres şifreleme yokken kabul edilmez, diske düz yazı düşmez
    const hB = await istek(c, { tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1/%E0%A4%A" }, "cokluYayinSonuc");
    k("Bozuk % kodlu adres reddedilir (cevap geliyor)", !!hB && hB.ok === false);
    // U 3. adım: reddedilen adreste söz gerçek nedeni söyler ve adres kutusunun altına gider
    const neden = async (adres) => { const r = await istek(c, { tip: "cokluYayinHedef", adres }, "cokluYayinSonuc"); return r && !r.ok && r.alan === "adres" ? r.hata : "?"; };
    const nBosluk = await neden("rtmp://127.0.0.1/a pp"), nKul = await neden("rtmp://k:s@127.0.0.1/app"), nPro = await neden("http://127.0.0.1/app"), nSorgu = await neden("rtmp://127.0.0.1/app?x=1");
    k("Reddedilen adreste söz gerçek nedeni söylüyor (boşluk / kullanıcı adı / başlangıç / ?)", /boşluk/i.test(nBosluk) && /kullanıcı adı/i.test(nKul) && /rtmps?:\/\//.test(nPro) && !/rtmp/.test(nBosluk) && /\?/.test(nSorgu),
      [nBosluk, nKul, nPro, nSorgu].join(" | "));
    const hU = await istek(c, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/app/duman-tam-adres-anahtari` }, "cokluYayinSonuc");
    const ayD = (() => { try { return fs.readFileSync(path.join(VERI, "coklu-yayin.json"), "utf8"); } catch { return ""; } })();
    k("Anahtarlı tam adres şifreleme yokken kabul edilmez, ayar dosyasına düz yazı düşmez", !!hU && hU.ok === false && !ayD.includes("duman-tam-adres-anahtari"));
    const hT = await istek(t, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/app` }, "cokluYayinSonuc");
    k("Telefondan hedef eklenemez", !!hT && hT.ok === false);
    const hK = await istek(c, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/app` }, "cokluYayinSonuc");
    const hK2 = await istek(c, { tip: "cokluYayinHedef", adres: ` rtmps://127.0.0.1:${PS}/\u200b`, ad: "İkinci" }, "cokluYayinSonuc");
    const liste = await c.bekle((m) => m.tip === "cokluYayin" && (m.hedefler || []).length === 2, 3000);
    k("Bilgisayardan iki platform eklendi; bölüm adsız adres (rtmps://sunucu/) kabul edildi, boşluk kırpıldı",
      !!hK && hK.ok && !!hK2 && hK2.ok && !!liste && liste.hedefler[1].adres === `rtmps://127.0.0.1:${PS}/` && liste.hedefler[1].ad === "İkinci", JSON.stringify(hK2));
    const tL = await t.bekle((m) => m.tip === "cokluYayin" && (m.hedefler || []).length === 2, 3000, tBas);
    k("Telefon listeyi aynı anda görüyor (ad, sunucu adı, durum); adres yolu, anahtar bilgisi ve yerel anahtar gitmedi",
      !!tL && tL.hedefler[1].ad === "İkinci" && tL.hedefler[0].sunucu === "127.0.0.1" && typeof tL.hedefler[0].durum === "string"
      && !t.gelen.some((m) => m.tip === "cokluYayin" && ("obsAnahtar" in m || "adres" in m || "anahtarVar" in m || (m.hedefler || []).some((h) => "adres" in h || "anahtarVar" in h)))
      && !JSON.stringify(t.gelen).includes(yerel || "§") && !JSON.stringify(t.gelen).includes(`:${PP}/app`));
    const tAc = await istek(t, { tip: "cokluYayinHedefAc", id: hK && hK.id, acik: false }, "cokluYayinSonuc");
    const tSil = await istek(t, { tip: "cokluYayinHedefSil", id: hK && hK.id }, "cokluYayinSonuc");
    k("Telefondan platform kapatılamaz ve silinemez", !!tAc && tAc.ok === false && !!tSil && tSil.ok === false && (sonCy(c).hedefler || []).length === 2);
    // Üst sınır: en çok 10 platform; fazlası sade bir sözle reddedilir
    const ekler = [];
    for (let i = 0; i < 8; i++) { const r = await istek(c, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/app${i}` }, "cokluYayinSonuc"); if (r && r.ok) ekler.push(r.id); }
    const fazla = await istek(c, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/fazla` }, "cokluYayinSonuc");
    k("En çok 10 platform: 11. reddedildi, söz sınırı söylüyor", ekler.length === 8 && !!fazla && fazla.ok === false && /10/.test(fazla.hata || ""), fazla && fazla.hata);
    for (const id of ekler) await istek(c, { tip: "cokluYayinHedefSil", id }, "cokluYayinSonuc");
    k("Eklenenler silindi (liste 2)", (sonCy(c).hedefler || []).length === 2);
    const yanlis = await S.sahteObs(KOK, { port: YP, anahtar: "yanlis-anahtar" });
    k("Yanlış yerel anahtarla OBS yayını reddedildi", (await yanlis.bagli) === false);
    yanlis.kapat();
    const eksik = await S.sahteObs(KOK, { port: YP, anahtar: yerel });
    const tBas2 = t.gelen.length;
    const tH = (await eksik.bagli) === false ? await t.bekle((m) => m.tip === "cokluYayin" && m.durum === "hata" && (m.hedefler || []).every((h) => h.durum === "hata"), 3000, tBas2) : null;
    k("Platform anahtarı yokken OBS yayını kabul edilmez, telefonda genel ve her platformun hatası görünür", !!tH && !!tH.hedefler[0].hata);
    eksik.kapat();
    const kapa = await istek(c, { tip: "cokluYayinAc", acik: false }, "cokluYayinSonuc");
    await uyu(300);
    k("Kapatınca kapı kapandı, durum 'kapali'", !!kapa && kapa.ok && !(await dinliyor("127.0.0.1", YP)) && !!(await t.bekle((m) => m.tip === "cokluYayin" && m.durum === "kapali", 3000, tBas2)));
    const kayit = sunucuCikti.slice(cikisBas).join("");
    k("Kayda anahtar, adres ve platform adı yazılmadı", !kayit.includes(yerel || "§") && !kayit.includes("duman-platform-anahtari") && !kayit.includes("duman-tam-adres-anahtari") && !kayit.includes(String(PP)) && !kayit.includes("İkinci"));
    const hatalar = kayit.split("\n").filter((l) => /\[hata\]/.test(l));
    k("Sunucu kaydında hata yok", hatalar.length === 0, hatalar.slice(0, 3).join(" · "));
  }
  if (c) c.kapat(); if (t) t.kapat();
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();

  // ---- B: Electron içinde (şifreli saklama var) ----
  let electron = null;
  try { electron = (await import("electron")).default; } catch { electron = null; }
  if (!electron) k("Electron bulunamadı (aktarım denemesi yapılamadı)", false);
  else {
    const V2 = path.join(GECICI, "veri-cy"), PROFIL = path.join(GECICI, "profil-cy"), KAPAT = path.join(GECICI, "kapat-cy");
    fs.mkdirSync(V2);
    fs.writeFileSync(path.join(V2, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HTTPS_PORT, obsAdres: "ws://127.0.0.1:1", obsOtomatik: false, obsBirlikteAc: false }));
    fs.copyFileSync(path.join(VERI, "cihazlar.json"), path.join(V2, "cihazlar.json")); // deneme telefonu burada da girebilsin
    fs.writeFileSync(path.join(V2, "coklu-yayin.json"), JSON.stringify({ acik: false, adres: "", port: YP }));
    const sert = await S.denemeSertifikasi(KOK);
    const caYol = path.join(GECICI, "deneme-ca.pem"); fs.writeFileSync(caYol, sert.ca);
    const env = { ...ortamElectron(), YONGA_VERI: V2, YONGA_KURU: "1", YONGA_YEREL: YEREL, ELECTRON_PROFIL: PROFIL, ELECTRON_KAPAT: KAPAT, YONGA_DENEME_CA: caYol };
    let p = null, cikti = "";
    const eAc = async () => {
      try { fs.rmSync(KAPAT, { force: true }); } catch { /* yok */ }
      cikti = "";
      p = spawn(electron, [path.join(KOK, "araclar", "electron-sunucu.cjs")], { cwd: path.join(KOK, "sunucu"), env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
      p.stdout.on("data", (d) => { cikti += d; }); p.stderr.on("data", (d) => { cikti += d; });
      for (let i = 0; i < 150 && !/HAZIR|HATA/.test(cikti) && p.exitCode === null; i++) await uyu(200);
      await uyu(300);
      return /HAZIR/.test(cikti);
    };
    const eKapat = async () => {
      fs.writeFileSync(KAPAT, "1");
      for (let i = 0; i < 80 && p.exitCode === null; i++) await uyu(100);
      if (p.exitCode === null) p.kill();
      await uyu(500);
    };
    const oku2 = (ad) => { try { return fs.readFileSync(path.join(V2, ad), "utf8"); } catch { return ""; } };
    let tumCikti = "";
    // B1: tek platform kaydedilir (anahtar şifreli), program kapatılır; dosyalar 2. adımın tek hedefli biçimine çevrilir
    const acildi1 = await eAc();
    k("Electron içinde kopya sunucu açıldı", acildi1, acildi1 ? "" : cikti.slice(-300));
    let eskiHazir = false;
    if (acildi1) {
      const c1 = await giris("bilgisayar");
      const h = c1 ? await istek(c1, { tip: "cokluYayinHedef", adres: `rtmp://127.0.0.1:${PP}/app`, anahtar: "duman-platform-anahtari" }, "cokluYayinSonuc") : null;
      const sir0 = oku2("coklu-yayin-sirlari.json");
      k("Yayın anahtarı şifreli kaydedildi (diskte yonga-sir:2, düz yazı yok)", !!h && h.ok && /yonga-sir:2:/.test(sir0) && !sir0.includes("duman-platform-anahtari"));
      if (c1) c1.kapat();
      await eKapat(); tumCikti += cikti;
      try {
        const s = JSON.parse(sir0), sifreli = s.hedef && s.hedef[h.id];
        fs.writeFileSync(path.join(V2, "coklu-yayin.json"), JSON.stringify({ acik: false, adres: `rtmp://127.0.0.1:${PP}/app`, port: YP }));
        fs.writeFileSync(path.join(V2, "coklu-yayin-sirlari.json"), JSON.stringify({ ...(s.yerel ? { yerel: s.yerel } : {}), anahtar: sifreli }));
        eskiHazir = /^yonga-sir:2:/.test(sifreli || "");
      } catch { eskiHazir = false; }
    }
    // B2: eski tek hedefli dosyalarla açılış
    const acildi2 = eskiHazir && await eAc();
    k("Eski tek hedefli veri dosyasıyla Electron kopya sunucu açıldı", acildi2, acildi2 ? "" : cikti.slice(-300));
    const c2 = acildi2 ? await giris("bilgisayar") : null;
    const t2 = acildi2 ? await giris("telefon") : null;
    const plat = await S.sahtePlatform(KOK, { port: PP, anahtar: "duman-platform-anahtari" });
    const platS = await S.sahtePlatform(KOK, { port: PS, anahtar: "duman-kick-anahtari", tlsAyar: sert, uygulama: "" }); // bölüm adsız adres veren platform
    if (c2) {
      const m0 = await c2.bekle((x) => x.tip === "cokluYayin" && (x.hedefler || []).length >= 1, 3000);
      const h1 = m0 && m0.hedefler[0];
      const ay = oku2("coklu-yayin.json"), sr = oku2("coklu-yayin-sirlari.json");
      k("Eski kurulum listenin ilk satırı oldu: adres ve anahtar yeniden girilmeden yerinde, dosyalar yeni biçimde",
        !!h1 && m0.hedefler.length === 1 && h1.adres === `rtmp://127.0.0.1:${PP}/app` && h1.anahtarVar === true && h1.acik === true
        && /"hedefler"/.test(ay) && !/"adres": ?""|^\{[^[]*"adres"/.test(ay.split('"hedefler"')[0]) && /"hedef"/.test(sr) && !/"anahtar"/.test(sr), JSON.stringify(m0 && m0.hedefler));
      // O1 (U 3. inceleme): platformun "tam adres"i (rtmps://sunucu/ANAHTAR) yapıştırılır, anahtar kutuya da yazılır → adresten çıkarılır
      const hS = await istek(c2, { tip: "cokluYayinHedef", adres: `rtmps://localhost:${PS}/duman-kick-anahtari`, anahtar: "duman-kick-anahtari", ad: "Bölümsüz" }, "cokluYayinSonuc");
      const ayO1 = oku2("coklu-yayin.json");
      k("O1: anahtar adreste de yazılıysa adresten çıkarıldı (ayar dosyasında, yedeğe giren, düz yazı yok; adres rtmps://sunucu/)",
        !!hS && hS.ok && !ayO1.includes("duman-kick-anahtari") && ayO1.includes(`rtmps://localhost:${PS}/"`), hS && (hS.hata || ""));
      const hYok = await istek(c2, { tip: "cokluYayinHedef", adres: `rtmps://localhost:${PS}/duman-sadece-adreste` }, "cokluYayinSonuc");
      k("O1: şifreleme varken anahtarsız yeni platform kaydedilmez (anahtar sadece adresteyse diske düşmez), söz anahtar kutusunun altına",
        !!hYok && hYok.ok === false && hYok.alan === "anahtar" && !oku2("coklu-yayin.json").includes("duman-sadece-adreste"), hYok && hYok.hata);
      await istek(c2, { tip: "cokluYayinAc", acik: true }, "cokluYayinSonuc");
      const m = await c2.bekle((x) => x.tip === "cokluYayin" && x.durum === "obsBekleniyor" && (x.hedefler || []).length === 2 && x.hedefler.every((h) => h.anahtarVar), 4000);
      const id1 = h1 && h1.id, id2 = hS && hS.id;
      k("İkinci platform (bölüm adsız rtmps://sunucu/) eklendi, anahtarı ayrı şifreli; alıcı açıldı",
        !!hS && hS.ok && !!m && (() => { try { const s = JSON.parse(oku2("coklu-yayin-sirlari.json")).hedef; return /^yonga-sir:2:/.test(s[id1]) && /^yonga-sir:2:/.test(s[id2]) && s[id1] !== s[id2]; } catch { return false; } })());
      const kaynak = S.ornekYayin({ kare: 300, kbps: 8000 });
      const cpu = () => { const r = spawnSync("powershell", ["-NoProfile", "-Command", `$p=Get-Process -Id ${p.pid}; "$($p.CPU) $($p.WorkingSet64)"`], { encoding: "utf8", windowsHide: true }); const [a, b] = String(r.stdout).trim().split(/\s+/).map(Number); return { cpu: a, bellek: b }; };
      const obs = m ? await S.sahteObs(KOK, { port: YP, anahtar: m.obsAnahtar }) : null;
      const baglandi = obs ? await obs.bagli : false;
      const hb = baglandi ? await c2.bekle((x) => x.tip === "cokluYayin" && x.durum === "hedefeBagli" && hedefi(x, id1) && hedefi(x, id1).durum === "bagli" && hedefi(x, id2) && hedefi(x, id2).durum === "bagli", 6000) : null;
      k("Sahte OBS → yerel alıcı → iki sahte platform (RTMP + bölüm adsız RTMPS): ikisi de 'Bağlı'", baglandi && !!hb);
      const o1 = cpu(), t1 = Date.now();
      if (hb) await S.yayinGonder(obs, kaynak);
      await uyu(1500);
      const o2 = cpu(), sn = (Date.now() - t1) / 1000;
      const ayni = (g, kay) => g.length === kay.length && g.every((x, i) => x.tur === kay[i].tur && x.yuk.equals(kay[i].yuk));
      k("İki platforma aynı anda: gönderilen ses/görüntü/veri mesajları ikisine de bayt bayt aynı ulaştı", ayni(plat.gelen, kaynak) && ayni(platS.gelen, kaynak),
        `gönderilen ${kaynak.length}, ulaşan ${plat.gelen.length} / ${platS.gelen.length}`);
      const hiz = await c2.bekle((x) => x.tip === "cokluYayin" && x.gelenKbps > 4000 && x.gidenKbps > 8000, 100);
      k("Gelen, toplam giden ve platform başına hız ekrana gidiyor", (!!hiz || c2.gelen.some((x) => x.tip === "cokluYayin" && x.gidenKbps > 2000))
        && c2.gelen.some((x) => x.tip === "cokluYayin" && (x.hedefler || []).filter((h) => h.gidenKbps > 1000).length === 2));
      const cpuYuzde = o1.cpu != null && o2.cpu != null ? ((o2.cpu - o1.cpu) / sn * 100) : NaN;
      console.log(`  (ölçüm: ~8 Mbps × 2 platform, ${sn.toFixed(1)} sn; Electron ana süreç işlemci ${cpuYuzde.toFixed(1)}% tek çekirdek, bellek ${Math.round(o2.bellek / 1e6)} MB)`);
      k("İşlemci ölçüldü ve düşük (tek çekirdeğin %25'inden az)", Number.isFinite(cpuYuzde) && cpuYuzde < 25, `${cpuYuzde.toFixed(1)}%`);
      // Birinin anahtarı bilerek yanlış: o platform "Hata", öbürü sürer; telefonda da ayrı ayrı
      const devam = S.ornekYayin({ kare: 150, kbps: 4000, anahtarAralik: 60 }).slice(3).map((x) => ({ ...x, zaman: x.zaman + 10100 }));
      const ilkYari = devam.slice(0, 70), ikinciYari = devam.slice(70); // 35 kare: son anahtar kare 0. karede (devam'ın başı)
      const yBas = c2.gelen.length, tyBas = t2 ? t2.gelen.length : 0;
      await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmps://localhost:${PS}/`, anahtar: "bilerek-yanlis-anahtar" }, "cokluYayinSonuc");
      const yH = await c2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id2) && hedefi(x, id2).durum === "hata", 6000, yBas);
      await S.yayinGonder(obs, ilkYari, { hizli: true }); await uyu(800);
      const yS = sonCy(c2);
      const tY = t2 ? await t2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id2) && hedefi(x, id2).durum === "hata" && hedefi(x, id1) && hedefi(x, id1).durum === "bagli", 3000, tyBas) : null;
      k("Birinin anahtarı yanlışken o platform 'Hata' (sebebiyle), öbürü 'Bağlı' kalıp yayını almayı sürdürüyor",
        !!yH && !!hedefi(yH, id2).hata && !!yS && hedefi(yS, id1).durum === "bagli" && yS.durum === "hedefeBagli" && ayni(plat.gelen, kaynak.concat(ilkYari)),
        `${yH && hedefi(yH, id2).hata} | ${plat.gelen.length}/${kaynak.length + ilkYari.length}`);
      k("Telefonda her platformun durumu ayrı ayrı görünüyor", !!tY, t2 ? "" : "telefon bağlanamadı");
      // Sonradan bağlanan hedef: anahtar düzeltilir; önce başlangıç bilgisi, sonra anahtar kareden canlı akış
      const gBas = platS.gelen.length, dBas = c2.gelen.length;
      await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmps://localhost:${PS}/`, anahtar: "duman-kick-anahtari" }, "cokluYayinSonuc");
      const hs = await c2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id2) && hedefi(x, id2).durum === "bagli" && hedefi(x, id2).guvenli, 6000, dBas);
      await uyu(300);
      await S.yayinGonder(obs, ikinciYari, { hizli: true }); await uyu(1500);
      const g = platS.gelen.slice(gBas);
      const bas3 = [kaynak[0], kaynak[1], kaynak[2]];
      const anahtarIdx = devam.findIndex((x) => x.tur === 9 && x.yuk[0] === 0x17);
      const beklenen = bas3.concat(devam.slice(anahtarIdx));
      k("Anahtar düzeltilince yayın sürerken yeniden bağlandı (RTMPS, sertifika denetimi açık)", !!hs);
      k("Sonradan bağlanan hedef: önce onMetaData + ses/görüntü başlıkları, sonra anahtar kareden canlı akış", g.length >= 4 && bas3.every((x, i) => g[i] && g[i].yuk.equals(x.yuk)) && g[3].tur === 9 && g[3].yuk[0] === 0x17 && g[3].zaman === 0);
      k("Bölüm adsız RTMPS: anahtar kareden sonraki her mesaj bayt bayt aynı; öbür platform hiç kesilmedi", ayni(g, beklenen) && ayni(plat.gelen, kaynak.concat(devam)), `beklenen ${beklenen.length}, ulaşan ${g.length}; RTMP ${plat.gelen.length}/${kaynak.length + devam.length}`);
      // Bir platform kapatılınca öbürü sürer; silinen platformun anahtarı dosyadan da gider
      const kBas = c2.gelen.length;
      const kp = await istek(c2, { tip: "cokluYayinHedefAc", id: id1, acik: false }, "cokluYayinSonuc");
      const kM = await c2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id1) && hedefi(x, id1).durum === "kapali" && hedefi(x, id2).durum === "bagli", 3000, kBas);
      k("Bir platform kapatıldı ('Kapalı'), öbürü 'Bağlı' kaldı", !!kp && kp.ok && !!kM && plat.olaylar.some((x) => x.startsWith("bitti")));
      const sl = await istek(c2, { tip: "cokluYayinHedefSil", id: id1 }, "cokluYayinSonuc");
      await uyu(200);
      const srS = (() => { try { return JSON.parse(oku2("coklu-yayin-sirlari.json")).hedef || {}; } catch { return null; } })();
      k("Platform silindi; anahtarı şifreli dosyadan da gitti, öbürününki duruyor", !!sl && sl.ok && (sonCy(c2).hedefler || []).length === 1 && !!srS && !(id1 in srS) && /^yonga-sir:2:/.test(srS[id2] || ""));
      if (obs) obs.kapat();
      await uyu(500);
      // Z4 U-3: aynı OBS bağlantısından ikinci publish → eski hedef kapanır, yenisi kurulur (platform "anahtar kullanımda" demez)
      const hBas = c2.gelen.length;
      const ham = m ? await S.hamObs(KOK, { port: YP, anahtar: m.obsAnahtar }) : null;
      const hb3 = ham ? await c2.bekle((x) => x.tip === "cokluYayin" && x.durum === "hedefeBagli", 5000, hBas) : null;
      const pBas = platS.olaylar.length, c3 = c2.gelen.length;
      if (ham) await ham.publish();
      await uyu(1500);
      const sonDurum = c2.gelen.slice(c3).filter((x) => x.tip === "cokluYayin").map((x) => x.durum + "/" + (x.hedefler || []).map((h) => h.durum).join("+"));
      const ol = platS.olaylar.slice(pBas);
      k("Aynı OBS bağlantısından ikinci publish: eski hedef kapandı, yenisi bağlandı, hata yok", !!hb3 && !sonDurum.some((x) => x.includes("hata"))
        && ol.indexOf("basladi") > ol.findIndex((x) => x.startsWith("bitti")) && ol.findIndex((x) => x.startsWith("bitti")) >= 0, `${sonDurum.join(",")} | ${ol.join(",")}`);
      // Z4 U-4: yayın açmayan (publish'siz) bağlantı en çok 2 tane; publish'e kadar toplam süre 10 sn
      const bos1 = await S.hamObs(KOK, { port: YP, publishEt: false }), bos2 = await S.hamObs(KOK, { port: YP, publishEt: false });
      const bos3 = await S.hamObs(KOK, { port: YP, publishEt: false });
      await uyu(300);
      k("Yayın açmayan üçüncü yerel bağlantı reddedildi", bos3.kapandi && !bos1.kapandi && !bos2.kapandi);
      await uyu(10500);
      k("Yayın açmayan bağlantı 10 sn sonra kapandı (ping'le yuva tutulamaz)", bos1.kapandi && bos2.kapandi);
      for (const x of [bos1, bos2, bos3]) x.kapat();
      // O1 (b): anahtar kutusu boş, adresin yolunda bu platformun kayıtlı anahtarı → adresten çıkarılır, anahtar yerinde kalır
      const hB2 = await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmps://localhost:${PS}/duman-kick-anahtari` }, "cokluYayinSonuc");
      await uyu(200);
      const mB2 = sonCy(c2);
      k("O1: kutu boşken adresteki kayıtlı anahtar da adresten çıkarıldı, anahtar yerinde",
        !!hB2 && hB2.ok && !oku2("coklu-yayin.json").includes("duman-kick-anahtari") && !!hedefi(mB2, id2) && hedefi(mB2, id2).adres === `rtmps://localhost:${PS}/` && hedefi(mB2, id2).anahtarVar, hB2 && hB2.hata);
      // K2 (U 3. inceleme): sunucu adı aynı, rtmps → rtmp: kayıtlı anahtar şifresiz bağlantıyla gitmez, yeniden girilmesi istenir
      const sirK2 = (() => { try { return JSON.parse(oku2("coklu-yayin-sirlari.json")).hedef || {}; } catch { return {}; } })();
      const k2Bas = c2.gelen.length, platK2 = platS.olaylar.length;
      const hK2 = await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmp://localhost:${PS}/` }, "cokluYayinSonuc");
      const mK2 = await c2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id2) && hedefi(x, id2).anahtarVar === false, 3000, k2Bas);
      const sirK2b = (() => { try { return JSON.parse(oku2("coklu-yayin-sirlari.json")).hedef || {}; } catch { return {}; } })();
      k("K2: şifreli adresten şifresize inince kayıtlı anahtar silindi (şifresiz bağlantıyla gitmez), yeniden girilmesi sözle istendi",
        !!sirK2[id2] && !!hK2 && hK2.ok && !!hK2.uyari && !!mK2 && !sirK2b[id2] && !platS.olaylar.slice(platK2).includes("basladi"), hK2 && (hK2.uyari || hK2.hata));
      await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmps://localhost:${PS}/`, anahtar: "duman-kick-anahtari" }, "cokluYayinSonuc");
      await c2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id2) && hedefi(x, id2).anahtarVar, 3000, k2Bas);
      // Z4 U-5: sunucu adı değişip anahtar girilmezse eski anahtar silinir, yeni sunucuya gitmez
      const c4 = c2.gelen.length;
      const h5 = await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmps://127.0.0.1:${PS}/` }, "cokluYayinSonuc");
      const m5 = await c2.bekle((x) => x.tip === "cokluYayin" && hedefi(x, id2) && hedefi(x, id2).anahtarVar === false, 3000, c4);
      k("Sunucu adı değişince o platformun eski yayın anahtarı silindi", !!h5 && h5.ok && !!m5 && !((JSON.parse(oku2("coklu-yayin-sirlari.json")).hedef || {})[id2]));
      // Z4 U-1: anahtarlı tam adres → anahtar şifreli alana taşınır, adres kısalır; ayar dosyasında (yedeğe giren) anahtar yok; aktarım çalışır
      const c5 = c2.gelen.length;
      const hU1 = await istek(c2, { tip: "cokluYayinHedef", id: id2, adres: `rtmp://127.0.0.1:${PP}/app/duman-platform-anahtari` }, "cokluYayinSonuc");
      const m1 = await c2.bekle((x) => x.tip === "cokluYayin" && x.durum === "hedefeBagli" && hedefi(x, id2) && hedefi(x, id2).anahtarVar && hedefi(x, id2).durum === "bagli", 5000, c5);
      const ayar1 = oku2("coklu-yayin.json"), sir1 = oku2("coklu-yayin-sirlari.json");
      k("Anahtarlı tam adres düz saklanmıyor, yedeğe girmiyor: anahtar şifreli alana taşındı, adres kısaldı, platforma bağlandı",
        !!hU1 && hU1.ok && !!m1 && hedefi(m1, id2).adres === `rtmp://127.0.0.1:${PP}/app` && !ayar1.includes("duman-platform-anahtari") && !sir1.includes("duman-platform-anahtari") && /yonga-sir:2:/.test(sir1),
        `${m1 && hedefi(m1, id2).adres}`);
      if (ham) ham.kapat();
      await uyu(500);
      if (t2) k("Telefona hiçbir platformun adres yolu, anahtarı ya da yerel anahtar gitmedi", !t2.gelen.some((x) => x.tip === "cokluYayin" && ("obsAnahtar" in x || (x.hedefler || []).some((h) => "adres" in h || "anahtarVar" in h)))
        && !JSON.stringify(t2.gelen).includes("duman-platform-anahtari") && !JSON.stringify(t2.gelen).includes("duman-kick-anahtari") && !JSON.stringify(t2.gelen).includes(m ? m.obsAnahtar : "§"));
      c2.kapat(); if (t2) t2.kapat();
    }
    plat.kapat(); platS.kapat();
    if (acildi2) { await eKapat(); tumCikti += cikti; }
    // B3 (O1, U 3. inceleme): eski sürümün kaydettiği, yolunda kayıtlı anahtarı taşıyan adres açılışta düzeltilir (kullanıcı bir şey girmez)
    if (acildi2) {
      let hazir = false, gizliId = "";
      try {
        const ay = JSON.parse(oku2("coklu-yayin.json")), sr = JSON.parse(oku2("coklu-yayin-sirlari.json"));
        const h = ay.hedefler.find((x) => sr.hedef && sr.hedef[x.id]);
        if (h) { gizliId = h.id; h.adres = `rtmps://127.0.0.1:${PS}/duman-platform-anahtari`; fs.writeFileSync(path.join(V2, "coklu-yayin.json"), JSON.stringify(ay)); hazir = true; }
      } catch { hazir = false; }
      const acildi3 = hazir && await eAc();
      const c3 = acildi3 ? await giris("bilgisayar") : null;
      const m3 = c3 ? await c3.bekle((x) => x.tip === "cokluYayin" && (x.hedefler || []).length >= 1, 3000) : null;
      k("O1: kayıtlı adresin yolundaki anahtar açılışta adresten çıkarıldı, anahtarı yerinde",
        !!m3 && !!hedefi(m3, gizliId) && hedefi(m3, gizliId).adres === `rtmps://127.0.0.1:${PS}/` && hedefi(m3, gizliId).anahtarVar && !oku2("coklu-yayin.json").includes("duman-platform-anahtari"),
        JSON.stringify(m3 && m3.hedefler));
      if (c3) c3.kapat();
      if (acildi3) { await eKapat(); tumCikti += cikti; }
    }
    const kay = (fs.existsSync(path.join(V2, "kayit.log")) ? fs.readFileSync(path.join(V2, "kayit.log"), "utf8") : "") + tumCikti;
    k("Kayıtta platform anahtarları, yerel anahtar ve platform adı yok", !/duman-platform-anahtari|duman-kick-anahtari|bilerek-yanlis-anahtar|Bölümsüz/.test(kay));
    const hatalar = kay.split("\n").filter((l) => /\[hata\]/.test(l));
    k("Sunucu kaydında hata yok", hatalar.length === 0, hatalar.slice(0, 3).join(" · "));
  }
}


// ---------- 14. Kurgu işaretleri → kurgu programı (iş kartı J, 2. adım): sahte OBS'te kayıt ----------
// Sahte OBS (sahte-obs.mjs, kayitKlasor ile) kayıt başlatıp durdurur; gerçek OBS'e dokunulmaz. Kayıt bitince düz yazı dosyası ve
// seçilen programın dosyası (Premiere: xmeml .xml, Final Cut: .fcpxml) videonun yanında olmalı; her işaret OBS'e bölüm işareti
// isteği olarak da gitmeli; kullanıcı notu XML'i bozamamalı; kayda tam yol yazılmamalı. YONGA_KURGU_ORNEK verilirse üretilen
// dosyalar oraya kopyalanır (rapor için).
{
  const k = bolum(14, "Kurgu işaretleri: düz yazı + Premiere (xmeml) + Final Cut (FCPXML) + OBS bölüm işareti");
  const OBS_PORT = PORT + 2, KAYIT = path.join(GECICI, "obs-kayit");
  const ayarYolu = path.join(VERI, "ayar.json");
  const ayar0 = JSON.parse(fs.readFileSync(ayarYolu, "utf8"));
  fs.writeFileSync(ayarYolu, JSON.stringify({ ...ayar0, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsOtomatik: false }));
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { kayitKlasor: KAYIT }); } catch (h) { k("Sahte OBS açıldı", false, h.message); }
  const cikisBas = sunucuCikti.length;
  sunucuBaslat();
  const hazir = await sunucuHazir();
  const c = hazir ? await giris("bilgisayar") : null;
  const t = hazir ? await giris("telefon") : null;
  k("Bilgisayar ve telefon bağlandı", !!c && !!t);
  const NOT = '<b>&"x\'</sequence>]]>';
  fs.mkdirSync(KAYIT, { recursive: true });
  // Dosyadaki adlar programın dilinde (V.dil; önceki bölümler dili değiştirmiş olabilir): beklenen ad dil dosyasından (aşağıda ad())
  const dosyalar = () => { try { return fs.readdirSync(KAYIT).sort(); } catch { return []; } };
  const oku = (ad) => { try { return fs.readFileSync(path.join(KAYIT, ad), "utf8"); } catch { return ""; } };
  async function kayitAl() {
    sahte.kayitBaslat();
    await uyu(1500);
    const a = await komut(t, "kurguIsareti", { isaret: "dikey", not: NOT });
    const b = await komut(c, "kurguIsareti", { isaret: "ses" });
    await komut(c, "kesIsareti", { acik: true, katman: false });
    await uyu(2200);
    await komut(c, "kesIsareti", { acik: false, katman: false });
    await uyu(300);
    sahte.kayitDurdur();
    await uyu(1200);
    return !!a && a.ok && !!b && b.ok;
  }
  if (c && t && sahte) {
    k("OBS bağlandı", !!(await c.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
    const d = (await t.bekle((m) => m.tip === "kurgu" && m.bulunan, 6000)) || t.gelen.filter((m) => m.tip === "kurgu").pop();
    k("Kurgu programı seçenekleri telefonda da var (Düz yazı, Premiere Pro, Final Cut Pro)", !!d && ["duz", "premiere", "finalcut"].every((p) => (d.programlar || []).includes(p)), d && JSON.stringify(d.programlar));
    const V1 = c.gelen.filter((m) => m.tip === "ayarlar").pop().V;
    // Beklenen dosya adı dil dosyasından, programın o anki dilinde (8. bölüm dili English'e almış olabilir; "oto" ya da bilinmeyen dil → Türkçe)
    const dilYolu = (kod) => path.join(KOK, "arayuz", "dil", kod + ".json");
    const dosyaDili = typeof V1.dil === "string" && V1.dil !== "oto" && /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(V1.dil) && fs.existsSync(dilYolu(V1.dil)) ? V1.dil : "tr";
    const EK = JSON.parse(fs.readFileSync(dilYolu(dosyaDili), "utf8"))["sunucu.kurgu.dosyaEki"];
    const ad = (no, uzanti) => `Kayit ${no}${EK}${uzanti}`;
    const kp = await ayarKaydet(c, { ...V1, kurguProgrami: "premiere" });
    k("Bilgisayardan 'Premiere Pro' seçildi", !!kp && kp.tip === "ayarlarKaydedildi");
    k("Kayıt 1: Dikey (telefondan, notlu) ve Sesi düzelt işareti kondu", await kayitAl());
    const l1 = dosyalar();
    k("Kayıt 1 bitince videonun yanında düz yazı ve .xml var", l1.includes(ad(1, ".txt")) && l1.includes(ad(1, ".xml")), l1.join(", "));
    const txt = oku(ad(1, ".txt")), xml = oku(ad(1, ".xml"));
    const sozluk = JSON.parse(fs.readFileSync(dilYolu(dosyaDili), "utf8")), buyuk = (a) => sozluk["sunucu.kurgu." + a].toLocaleUpperCase(dosyaDili);
    k("Düz yazıda başlık ve Dikey, Sesi düzelt, Kes, Kes sonu satırları programın dilinde", txt.includes(sozluk["sunucu.kurgu.baslik"]) && ["adDikey", "adSes", "adKes", "adKesSonu"].every((a) => txt.split(/\r?\n/).some((l) => l.includes("  " + buyuk(a)))), txt.slice(0, 200));
    k("xmeml: kök, kare hızı 29,97 (timebase 30 + NTSC), video bağı, 3 işaret", /<xmeml version="5">/.test(xml) && /<timebase>30<\/timebase><ntsc>TRUE<\/ntsc>/.test(xml) &&
      /<pathurl>file:\/\/localhost\/[^<]*Kayit%201\.mp4<\/pathurl>/.test(xml) && (xml.match(/<marker>/g) || []).length === 3, (xml.match(/<marker>/g) || []).length + " işaret");
    k("xmeml: Dikey adı ve hazır notu, Kes aralık (out > in)", /<name>(Dikey|Vertical)<\/name>\s*<comment>(Dikeye çevrilecek|To be made vertical) \(Shorts \/ Reels\)/.test(xml) &&
      (() => { const m = /<name>(?:Kes|Cut)<\/name>\s*<comment><\/comment>\s*<in>(\d+)<\/in>\s*<out>(\d+)<\/out>/.exec(xml); return !!m && Number(m[2]) - Number(m[1]) >= 60; })());
    k("Kullanıcı notu XML'i bozamadı (kaçış yapıldı)", !xml.includes(NOT) && xml.includes("&lt;b&gt;&amp;&quot;x&apos;&lt;/sequence&gt;]]&gt;") && (xml.match(/<\/sequence>/g) || []).length === 1);
    k("Her işaret OBS'e bölüm işareti olarak gitti", sahte.istekler.filter((x) => x === "CreateRecordChapter").length === 4, String(sahte.istekler.filter((x) => x === "CreateRecordChapter").length));
    const V2 = await sunucuV();
    const kf = await ayarKaydet(c, { ...V2, kurguProgrami: "finalcut" });
    k("Bilgisayardan 'Final Cut Pro' seçildi", !!kf && kf.tip === "ayarlarKaydedildi");
    k("Kayıt 2 işaretleri kondu", await kayitAl());
    const l2 = dosyalar();
    const fcp = oku(ad(2, ".fcpxml"));
    k("Kayıt 2 bitince düz yazı ve .fcpxml var, .xml yazılmadı", l2.includes(ad(2, ".txt")) && !!fcp && !l2.includes(ad(2, ".xml")), l2.join(", "));
    k("FCPXML: sürüm 1.10, kare süresi 1001/30000s, asset dosya adresi, 3 işaret, not kaçışlı", /<fcpxml version="1\.10">/.test(fcp) && /frameDuration="1001\/30000s"/.test(fcp) &&
      /src="file:\/\/\/[^"]*Kayit%202\.mp4"/.test(fcp) && (fcp.match(/<marker /g) || []).length === 3 && !fcp.includes(NOT) && /value="(Dikey|Vertical)" note="(Dikeye çevrilecek|To be made vertical)/.test(fcp));
    const V3 = await sunucuV();
    const kd = await ayarKaydet(c, { ...V3, kurguProgrami: "<script>" });
    // Listede olmayan seçim yok sayılır: kurulu bulunan programa (bu bilgisayarda ne bulunduysa) ya da düz yazıya düşer
    const beklenen = [ad(3, ".txt"), "Kayit 3.mp4"].concat((t.gelen.filter((m) => m.tip === "kurgu").pop() || {}).bulunan === "premiere" ? [ad(3, ".xml")] : []).sort().join();
    k("Listede olmayan seçim yok sayıldı (kurulu bulunana ya da düz yazıya düştü)", !!kd && (await kayitAl()) && dosyalar().filter((x) => x.startsWith("Kayit 3")).sort().join() === beklenen, dosyalar().filter((x) => x.startsWith("Kayit 3")).join() + " · bulunan " + (t.gelen.filter((m) => m.tip === "kurgu").pop() || {}).bulunan);
    const kayit = sunucuCikti.slice(cikisBas).join("");
    k("Kayda tam yol ve kullanıcı notu yazılmadı", !kayit.includes(KAYIT) && !kayit.includes("&\"x"));
    k("Telefona dosya yolu gitmedi", !JSON.stringify(t.gelen.filter((m) => m.tip === "kurgu")).includes(path.basename(GECICI)));
    const hatalar = kayit.split("\n").filter((l) => /\[hata\]/.test(l));
    k("Sunucu kaydında hata yok", hatalar.length === 0, hatalar.slice(0, 3).join(" · "));
    if (process.env.YONGA_KURGU_ORNEK) for (const ad of dosyalar().filter((x) => x.includes(EK))) fs.copyFileSync(path.join(KAYIT, ad), path.join(process.env.YONGA_KURGU_ORNEK, ad));
  }
  if (c) c.kapat(); if (t) t.kapat();
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();
  if (sahte) await sahte.kapat();
  fs.writeFileSync(ayarYolu, JSON.stringify(ayar0));
}

// ---------- 15. OBS'e hepsini gönder (iş kartı F): karşılaştırma, sadece gerekenler, parmak izi, kullanıcının kaynağı ----------
// Sahte OBS okuma/yazma kipinde (sahte-obs.mjs yazilir); gerçek OBS'e dokunulmaz. Kullanıcının OBS'te kendi kurduğu "yongastream ·
// Mola" adlı kaynak (izsiz, başka adres) baştan vardır: adı aynı diye üstüne yazılmamalı. YONGA_ESITLE_RAPOR verilirse giden
// isteklerin listesi oraya yazılır (rapor için).
{
  const k = bolum(15, "OBS'e hepsini gönder: Yeni / Değişmiş / Aynı, sadece gerekenler");
  const OBS_PORT = PORT + 2;
  const ayarYolu = path.join(VERI, "ayar.json");
  const ayar0 = JSON.parse(fs.readFileSync(ayarYolu, "utf8"));
  fs.writeFileSync(ayarYolu, JSON.stringify({ ...ayar0, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsOtomatik: false }));
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { k("Sahte OBS açıldı", false, h.message); }
  const KULLANICI = { url: "https://ornek.invalid/benim-molam", width: 1280, height: 720 };
  if (sahte) sahte.kaynakKur("yongastream · Mola", "browser_source", KULLANICI);
  sunucuBaslat();
  const hazir = await sunucuHazir();
  const c = hazir ? await giris("bilgisayar") : null;
  const t = hazir ? await giris("telefon") : null;
  k("Bilgisayar ve telefon bağlandı", !!c && !!t);
  const ALM = JSON.parse(fs.readFileSync(path.join(KOK, "arayuz", "dil", "de.json"), "utf8"));
  const SOSYAL = "yongastream · " + ALM["a.ekranlar.sosyalBant"], KAYAN = "yongastream · " + ALM["a.ayarMenusu.kayanBant"], KESME = "yongastream · " + ALM["a.ekranlar.kesmeIsareti"], SES = "yongastream " + ALM["sunucu.obsAd.sesEfekti"];
  const rapor = [], butunGiden = []; // butunGiden: bu düğmenin komutları sürerken OBS'e giden bütün istekler
  const OKUMA = /^Get/, IZINLI = new Set(["GetVideoSettings", "GetInputList", "GetInputSettings", "GetInputDefaultSettings", "GetInputAudioMonitorType", "GetSceneList", "CreateScene", "CreateInput", "SetInputSettings", "SetInputAudioMonitorType"]);
  const ozet = (s) => Object.fromEntries((s && s.liste || []).map((x) => [x.ad + (x.durum === "cakisma" ? " (çakışan)" : ""), x.durum]));
  // Gönderirken arayüz gibi son karşılaştırmada gösterilen (onaylanan) adları yollar; veri verilirse o gider (araya giren değişiklik)
  let sonOnay = [];
  async function tur(ad, komutAdi, veri) {
    const bas = sahte.ayrinti.length, s = await komut(c, komutAdi, veri || (komutAdi === "obsHepsiGonder" ? { adlar: sonOnay } : {}));
    if (komutAdi === "obsHepsiBak" && s && s.liste) sonOnay = s.liste.filter((x) => x.durum === "yeni" || x.durum === "degismis").map((x) => x.ad);
    const giden = sahte.ayrinti.slice(bas);
    if (komutAdi !== "ekranKaynakEkle") butunGiden.push(...giden); // tek tek yol bu düğmenin isteği değil (FK)
    rapor.push(`## ${ad} (${komutAdi})`, ...giden.map((x) => `${x.tur} ${OKUMA.test(x.tur) ? "" : JSON.stringify(x.veri)}`.trim()), "");
    return { s, giden, yazan: giden.filter((x) => !OKUMA.test(x.tur)) };
  }
  if (c && t && sahte) {
    k("OBS bağlandı", !!(await c.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
    // Ekranlar (V.ekranlar): Başlıyor, Mola ve kendi eklenmiş bir ekran
    const V1 = c.gelen.filter((m) => m.tip === "ayarlar").pop().V;
    const ekranlar = { liste: [{ id: "basliyor", ad: "Başlıyor", tip: "sayacli" }, { id: "mola", ad: "Mola", tip: "sayacli" }, { id: "x9", ad: "Teşekkürler", tip: "sayacsiz" }], bant: { hesaplar: [] } };
    // Sabit öğelerin OBS'teki adı programın dilindedir (sunucu/obs-adlari.js): bölüm Almanca koşar, adlar dil dosyasından
    const ka = await ayarKaydet(c, { ...V1, dil: "de", ekranlar });
    k("Ekranlar kaydedildi", !!ka && ka.tip === "ayarlarKaydedildi", ka ? JSON.stringify(ka).slice(0, 300) : "cevap yok");
    // 1. basış: liste
    const b1 = await tur("1. basış: karşılaştırma", "obsHepsiBak");
    const o1 = ozet(b1.s);
    k("1. basış: liste geldi, OBS'e hiçbir şey yazılmadı", !!b1.s && b1.s.ok && b1.yazan.length === 0, JSON.stringify(o1));
    k("Yeni: Başlıyor, Teşekkürler, Sosyal bant, Kayan bant, Kesme işareti, ses efekti", ["yongastream · Başlıyor", "yongastream · Teşekkürler", SOSYAL, KAYAN, KESME, SES].every((a) => o1[a] === "yeni"));
    k("Kullanıcının kendi \"yongastream · Mola\" kaynağı \"dokunulmaz\" (adı aynı, izi yok)", o1["yongastream · Mola"] === "baska");
    // Onay: gönder
    const g1 = await tur("Onay: gönder", "obsHepsiGonder");
    const olusan = g1.yazan.filter((x) => x.tur === "CreateInput").map((x) => x.veri.inputName).sort();
    // PB 4b (5bc5d60): Uyarılar ekranı da programın kendi kaynağı (ekran-tanimlari.js "uyari"); ilk gönderimde o da Yeni. Adı arayüz
    // dilinde kurulur, o yüzden adresinden (uyari.html) tanınır; geri kalan altısı adıyla birebir.
    const uyariOl = g1.yazan.filter((x) => x.tur === "CreateInput" && /\/mevcut\/uyari\.html\?/.test(String(x.veri.inputSettings && x.veri.inputSettings.url)));
    const BEKLENEN = ["yongastream · Başlıyor", "yongastream · Teşekkürler", SOSYAL, KAYAN, KESME, SES];
    k("Onaylanınca sadece Yeni olanlar gitti (6 ekran kaynağı, Uyarılar dahil + ses efekti + 1 yongastream sahnesi)", !!g1.s && g1.s.ok && g1.s.gonderilen === 7 && olusan.length === 7 &&
      uyariOl.length === 1 && BEKLENEN.every((a) => olusan.includes(a)) && !olusan.includes("yongastream · Mola") && g1.yazan.filter((x) => x.tur === "CreateScene").length === 1, olusan.join(", "));
    const sesOl = g1.yazan.find((x) => x.tur === "CreateInput" && x.veri.inputName === SES);
    k("Ses efekti kaynağı medya kaynağı olarak kuruldu, izleme \"izle ve çıkış\" (yayıncı da duyar)", !!sesOl && sesOl.veri.inputKind === "ffmpeg_source" && g1.yazan.some((x) => x.tur === "SetInputAudioMonitorType" && x.veri.monitorType === "OBS_MONITORING_TYPE_MONITOR_AND_OUTPUT"));
    k("Yeni kaynaklar ayrı yongastream sahnesine kuruldu, parmak izi kaynağın kendisinde", g1.yazan.filter((x) => x.tur === "CreateInput" && x.veri.inputKind === "browser_source").every((x) => /^[0-9a-f]{16}$/.test(x.veri.inputSettings.yongastream_iz) && x.veri.inputSettings.url.startsWith(`http://localhost:${PORT}/mevcut/`)));
    const mola = sahte.ayrinti.filter((x) => !OKUMA.test(x.tur) && JSON.stringify(x.veri).includes("yongastream · Mola"));
    k("Kullanıcının kaynağına hiç yazılmadı", mola.length === 0);
    // 2. basış: hepsi Aynı, hiçbir şey gitmez
    const b2 = await tur("2. basış: karşılaştırma", "obsHepsiBak");
    const o2 = ozet(b2.s);
    k("2. basış: bizimkilerin hepsi Aynı", Object.entries(o2).every(([a, d]) => a === "yongastream · Mola" ? d === "baska" : d === "ayni"), JSON.stringify(o2));
    const g2 = await tur("2. onay: gönder", "obsHepsiGonder");
    k("2. onay: hiçbir şey gönderilmedi", !!g2.s && g2.s.ok && g2.s.gonderilen === 0 && g2.yazan.length === 0, g2.yazan.map((x) => x.tur).join(", "));
    // OBS'te elle değişiklik: kayan bandın kare hızı 30'a, sosyal bandın genişliği 1280'e (genişlik alanı silinince varsayılana döner)
    sahte.elleDegistir(KAYAN, { fps: 30 });
    sahte.elleDegistir(SOSYAL, { width: undefined });
    // Ses efekti: çalınınca dosyası değişir (Aynı kalmalı); izleme türü OBS'te elle kapatılırsa Değişmiş
    sahte.elleDegistir(SES, { local_file: "C:\\Deneme\\zil.mp3" });
    sahte.izlemeDegistir(SES, "OBS_MONITORING_TYPE_NONE");
    const b3 = await tur("OBS'te elle değişiklik sonrası karşılaştırma", "obsHepsiBak");
    const o3 = ozet(b3.s);
    k("OBS'te elle değiştirilen üç kaynak \"Değişmiş\" (ses efektinin dosyası değil, izlemesi), gerisi Aynı", o3[KAYAN] === "degismis" && o3[SOSYAL] === "degismis" && o3[SES] === "degismis" && o3["yongastream · Başlıyor"] === "ayni" && o3[KESME] === "ayni", JSON.stringify(o3));
    const g3 = await tur("Onay: sadece değişmişler", "obsHepsiGonder");
    k("Sadece değişen iki kaynağa SetInputSettings, ses efektine sadece izleme türü gitti (dosyasına dokunulmadı)", !!g3.s && g3.s.gonderilen === 3 && g3.yazan.length === 3 && g3.yazan.filter((x) => x.tur === "SetInputSettings").length === 2 && g3.yazan.filter((x) => x.tur === "SetInputAudioMonitorType").length === 1, g3.yazan.map((x) => x.tur).join(", "));
    const b4 = await tur("Düzeltme sonrası karşılaştırma", "obsHepsiBak");
    k("Düzeltmeden sonra yine hepsi Aynı", Object.entries(ozet(b4.s)).every(([a, d]) => a === "yongastream · Mola" || d === "ayni"));
    // Programda değişiklik: yeni bir ekran eklenince sadece o Yeni
    const V2 = await sunucuV();
    await ayarKaydet(c, { ...V2, ekranlar: { ...V2.ekranlar, liste: V2.ekranlar.liste.concat([{ id: "y2", ad: "Yemek arası", tip: "sayacsiz" }]) } });
    const o5 = ozet((await tur("Yeni ekran eklendikten sonra", "obsHepsiBak")).s);
    k("Programda yeni eklenen ekran Yeni, gerisi Aynı", o5["yongastream · Yemek arası"] === "yeni" && Object.entries(o5).filter(([a]) => a !== "yongastream · Yemek arası" && a !== "yongastream · Mola").every(([, d]) => d === "ayni"));
    // İnceleme 2 + OG (gönderme kutusu): onaydan sonra araya giren değişiklik (başka cihaz ekran ekledi). Eski onayla (kutuyla) gönderince
    // sadece kutudaki gider; kullanıcının görmediği yeni ekran kurulmaz. Liste tür + kimlik taşır (kutu bununla eşler).
    const eskiOnay = sonOnay.slice();
    const V3 = await sunucuV();
    await ayarKaydet(c, { ...V3, ekranlar: { ...V3.ekranlar, liste: V3.ekranlar.liste.concat([{ id: "g1", ad: "Görülmeyen", tip: "sayacsiz" }]) } });
    const a1 = await tur("Araya giren değişiklikten sonra eski onayla (kutuyla) gönder", "obsHepsiGonder", { adlar: eskiOnay });
    const a1Ad = a1.yazan.filter((x) => x.tur === "CreateInput").map((x) => x.veri.inputName).join("|");
    k("OG: kutuda olmayan (görülmeyen) ekran kurulmadı, kutudaki kuruldu; giden adlar cevapta", !!a1.s && a1.s.ok && a1.s.gonderilen === 1 && a1Ad === "yongastream · Yemek arası" && (a1.s.gidenler || []).join("|") === "yongastream · Yemek arası", a1Ad);
    const kim = (a1.s && a1.s.liste || []).find((x) => x.ad === "yongastream · Görülmeyen");
    k("OG: listede tür ve programdaki kimlik var (ekran g1)", !!kim && kim.tur === "ekran" && kim.kimlik === "g1" && (a1.s.liste || []).every((x) => x.kimlik != null), JSON.stringify(kim));
    const a2 = await tur("Boş kutuyla (adsız) gönder", "obsHepsiGonder", {});
    k("Boş kutu hiçbir şey kurmadı", !!a2.s && a2.s.ok && a2.s.gonderilen === 0 && a2.yazan.length === 0);
    const a2b = await tur("Sunucunun bilmediği adla gönder", "obsHepsiGonder", { adlar: ["yongastream · Uydurma", "yongastream · Başlıyor"] });
    k("OG: bilinmeyen ad ve gerekmeyen (Aynı) öğe gönderilmedi", !!a2b.s && a2b.s.gonderilen === 0 && a2b.yazan.length === 0);
    await tur("Yeniden karşılaştırma", "obsHepsiBak");
    const a3 = await tur("Kutuya eklenince gönder", "obsHepsiGonder");
    k("Kutuya eklenen ekran kuruldu", !!a3.s && a3.s.gonderilen === 1 && a3.yazan.filter((x) => x.tur === "CreateInput").map((x) => x.veri.inputName).join("|") === "yongastream · Görülmeyen", a3.yazan.map((x) => x.tur + " " + (x.veri.inputName || "")).join(", "));
    // İnceleme 1: ekranlara sabit öğelerin adı verilince (Sosyal bant, Kayan bant, Kesme işareti) bant kaynakları ezilmez, ekran "ad çakışıyor" görünür
    // İnceleme 3: OBS'te aynı adlı bir SAHNE (kullanıcının) varsa öğe gönderilmez, iş yarıda kalmaz
    sahte.sahneKur("yongastream · Konuk");
    const V4 = await sunucuV();
    await ayarKaydet(c, { ...V4, ekranlar: { ...V4.ekranlar, liste: V4.ekranlar.liste.concat([{ id: "c1", ad: "Sosyal bant", tip: "sayacsiz" }, { id: "c2", ad: "Kayan bant", tip: "sayacsiz" }, { id: "c3", ad: "Kesme işareti", tip: "sayacsiz" }, { id: "c4", ad: "Konuk", tip: "sayacsiz" }]) } });
    const c1 = await tur("Ad çakışması: karşılaştırma", "obsHepsiBak");
    const oc = ozet(c1.s);
    k("Sabit adı alan üç ekran ve OBS'teki sahneyle aynı adlı ekran \"ad çakışıyor\"; bantların kendisi Aynı", ["Sosyal bant", "Kayan bant", "Kesme işareti", "Konuk"].every((a) => oc["yongastream · " + a + " (çakışan)"] === "cakisma") && [SOSYAL, KAYAN, KESME].every((a) => oc[a] === "ayni"), JSON.stringify(oc));
    const c2 = await tur("Ad çakışması: gönder", "obsHepsiGonder");
    k("Ad çakışmasında OBS'e hiçbir şey yazılmadı (bant kaynağı mola ekranına dönmedi), iş yarıda kalmadı", !!c2.s && c2.s.ok && c2.s.gonderilen === 0 && c2.yazan.length === 0, c2.s && (c2.s.hata || c2.yazan.map((x) => x.tur).join(", ")));
    const c3 = await tur("Ad çakışması: ikinci basış", "obsHepsiGonder");
    k("İkinci basış da sorunsuz (her basışta hata yok)", !!c3.s && c3.s.ok && c3.yazan.length === 0, c3.s && c3.s.hata);
    // İş kartı FK: sayaç, yayın listesi, bilgi bandı, ilerleme çubuğu da listede. Sayacı önce kendi bölümündeki "OBS'e ekle" (tek tek
    // yol) kurar: toplu yol onu "Aynı" görmeli (iki yol aynı kaynak ayarı); ötekiler ilk gönderimde kurulur, ikinci basışta hepsi Aynı.
    const fk1 = await istek(c, { tip: "sayacKaydet", liste: [{ id: "fs1", ad: "Abone" }] }, "sayacKayitSonuc");
    const fk2 = await istek(c, { tip: "listeKaydet", istek: 71, liste: [{ id: "fl1", ad: "Görevler" }] }, "listeKayitSonuc");
    const fk3 = await istek(c, { tip: "yayinEkranKaydet", istek: 72, bantlar: [{ id: "fb1", ad: "Duyuru", ogeler: [{ yazi: "!discord" }] }], cubuklar: [{ id: "fc1", ad: "Hedef", sayac: "fs1", bas: 0, hedef: 100 }] }, "yayinEkranKayitSonuc");
    k("FK: sayaç, liste, bant ve çubuk kaydedildi", !!fk1 && fk1.ok && !!fk2 && fk2.ok && !!fk3 && fk3.ok, [fk1, fk2, fk3].map((x) => x && x.hata).filter(Boolean).join(" · "));
    const oyunUuid = ((c.gelen.filter((m) => m.tip === "durum" && m.obs && m.obs.sahneKimlik).pop() || {}).obs || {}).sahneKimlik?.Oyun || "";
    const tekTek = await tur("FK: sayaç tek tek (kendi bölümünde OBS'e ekle)", "ekranKaynakEkle", { ad: "Sayaç · Abone", sayacId: "fs1", sahneUuid: oyunUuid });
    k("FK: sayaç tek tek yolla OBS'e eklendi", !!tekTek.s && tekTek.s.ok === true && tekTek.s.yeni === true, tekTek.s && (tekTek.s.hata || JSON.stringify(tekTek.s)));
    const fkb1 = await tur("FK: karşılaştırma (sayaç tek tek kurulmuş)", "obsHepsiBak");
    const ofk1 = ozet(fkb1.s);
    const FK_ADLAR = ["yongastream · Liste · Görevler", "yongastream · Bant · Duyuru", "yongastream · Çubuk · Hedef"];
    k("FK: tek tek kurulan sayaç toplu listede \"Aynı\"; liste, bant, çubuk \"Yeni\"", ofk1["yongastream · Sayaç · Abone"] === "ayni" && FK_ADLAR.every((a) => ofk1[a] === "yeni"), JSON.stringify(ofk1));
    const fkg1 = await tur("FK: gönder", "obsHepsiGonder");
    const fkOl = fkg1.yazan.filter((x) => x.tur === "CreateInput").map((x) => [x.veri.inputName, x.veri.inputSettings.url]);
    const KOK = `http://localhost:${PORT}/mevcut/`;
    const beklenen = { "yongastream · Liste · Görevler": KOK + "liste.html?ekran=liste&liste=fl1", "yongastream · Bant · Duyuru": KOK + "bant.html?ekran=bilgiBandi&bant=fb1", "yongastream · Çubuk · Hedef": KOK + "ilerleme.html?ekran=ilerleme&cubuk=fc1" };
    k("FK: ilk gönderimde sadece liste, bant, çubuk kuruldu, adresleri tek tek yolunkiyle aynı", !!fkg1.s && fkg1.s.gonderilen === 3 && fkOl.length === 3 && fkOl.every(([a, u]) => beklenen[a] === u), JSON.stringify(fkOl));
    const fkb2 = await tur("FK: ikinci basış", "obsHepsiBak");
    const ofk2 = ozet(fkb2.s);
    k("FK: ikinci basışta dördü de \"Aynı\"", ["yongastream · Sayaç · Abone", ...FK_ADLAR].every((a) => ofk2[a] === "ayni"), JSON.stringify(ofk2));
    const tekTek2 = await tur("FK: çubuk tek tek yeniden eklenince", "ekranKaynakEkle", { ad: "Çubuk · Hedef", cubukId: "fc1", sahneUuid: oyunUuid });
    const ofk3 = ozet((await tur("FK: tek tek yeniden eklemeden sonra", "obsHepsiBak")).s);
    k("FK: toplu kurulan çubuk tek tek yeniden eklenince de \"Aynı\" kalıyor", !!tekTek2.s && tekTek2.s.ok && ofk3["yongastream · Çubuk · Hedef"] === "ayni", JSON.stringify(ofk3));
    // Dil sonradan değişince OBS'teki öğeler eski adlarıyla tanınır: yenisi kurulmaz
    const V5 = await sunucuV();
    await ayarKaydet(c, { ...V5, dil: "fr" });
    const od = ozet((await tur("Dil değişince: karşılaştırma", "obsHepsiBak")).s);
    const dg = await tur("Dil değişince: gönder", "obsHepsiGonder");
    k("Program dili Fransızcaya alınınca bantlar, kesme işareti ve ses efekti eski adıyla \"Aynı\"; kopya kurulmadı", [SOSYAL, KAYAN, KESME, SES].every((a) => od[a] === "ayni") && !!dg.s && dg.s.gonderilen === 0 && dg.yazan.length === 0, JSON.stringify(od));
    await ayarKaydet(c, { ...V5, dil: V1.dil || "tr" });
    await uyu(1300); // ayarlar 1 sn sonra diske yazılır; sunucu aşağıda zorla kapatılıyor
    // Güvenlik: bütün akışta silme, yayın/kayıt/profil/kodlayıcı isteği yok; sadece izinli istekler
    const yasak = butunGiden.filter((x) => /^(Remove|.*Stream|.*Record|.*Profile|.*Output|SetVideoSettings)/.test(x.tur));
    const izinsiz = butunGiden.filter((x) => !IZINLI.has(x.tur) && !/^Get/.test(x.tur));
    k("Silme, yayın anahtarı/yayın/kayıt/profil/kodlayıcı isteği hiç yok", yasak.filter((x) => !/^Get(Stream|Record)Status$/.test(x.tur)).length === 0, [...new Set(yasak.map((x) => x.tur))].join(", "));
    k("OBS'e yazan istekler sadece CreateScene / CreateInput / SetInputSettings / SetInputAudioMonitorType", izinsiz.length === 0, [...new Set(izinsiz.map((x) => x.tur))].join(", "));
    // Telefon (Normal) isteği reddedilir, OBS'e hiç sorulmaz (Sahip için saldiri-denemesi)
    const bas = sahte.ayrinti.length;
    const tb = await komut(t, "obsHepsiBak"), tg = await komut(t, "obsHepsiGonder");
    k("Telefondan istek reddedildi, OBS'e hiç istek gitmedi", !!tb && !tb.ok && !!tg && !tg.ok && sahte.ayrinti.length === bas, tb && tb.hata);
    // İnceleme 4: istek sürerken OBS koparsa iş "sürüyor" diye takılı kalmaz
    sahte.yavasla(3000);
    const sure = Date.now(), p = komut(c, "obsHepsiBak");
    await uyu(300);
    await sahte.kapat();
    const kp = await p;
    k("İstek sürerken OBS kopunca iş hata ile bitti (takılmadı)", !!kp && kp.ok === false && Date.now() - sure < 15000, kp && kp.hata);
    const kp2 = await komut(c, "obsHepsiBak");
    k("Kopunca düğme \"sürüyor\" demiyor (OBS'e bağlı değil cevabı)", !!kp2 && kp2.ok === false && !/sürüyor|still running/i.test(kp2.hata || ""), kp2 && kp2.hata);
    if (process.env.YONGA_ESITLE_RAPOR) fs.writeFileSync(process.env.YONGA_ESITLE_RAPOR, rapor.join("\n"));
  }
  if (c) c.kapat(); if (t) t.kapat();
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();
  if (sahte) await sahte.kapat();
  fs.writeFileSync(ayarYolu, JSON.stringify(ayar0));
}

// ---------- 16. Kendi sahne şablonu (iş kartı K): kayıt, kalıcılık, yedek, eşzamanlılık, OBS'e gönder (kuru) ----------
// Sahte OBS okuma/yazma kipinde; gerçek OBS'e dokunulmaz. Kullanıcının OBS'teki "Oyun" ve "Mola" sahnelerine hiçbir istek gitmemeli.
{
  const k = bolum(16, "Kendi sahne şablonu: kayıt, kalıcılık, yedek, OBS'e gönder");
  const bolumBas = new Date().toISOString();
  const OBS_PORT = PORT + 2;
  const ayarYolu = path.join(VERI, "ayar.json");
  const ayar0 = JSON.parse(fs.readFileSync(ayarYolu, "utf8"));
  fs.writeFileSync(ayarYolu, JSON.stringify({ ...ayar0, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsOtomatik: false }));
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { k("Sahte OBS açıldı", false, h.message); }
  const sahipGir = async () => {
    const c = baglan(); if (!(await c.acildi())) return null;
    c.gonder({ tip: "merhaba", anahtar: SAHIP });
    const h = await c.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
    if (!h || h.tip !== "hosgeldin") { c.kapat(); return null; }
    await c.bekle((m) => m.tip === "ayarlar", 3000); c.hosgeldin = h; return c;
  };
  sunucuBaslat();
  let c = null, c2 = null, sp = null, t = null;
  if (await sunucuHazir()) { c = await giris("bilgisayar"); c2 = await giris("bilgisayar"); sp = await sahipGir(); t = await giris("telefon"); }
  k("İki bilgisayar sayfası, Sahip ve Normal telefon bağlandı", !!c && !!c2 && !!sp && !!t && sp.hosgeldin.tanim === true);
  if (c && c2 && sp && t && sahte) {
    k("OBS bağlandı", !!(await c.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
    const SABLON = { ad: "Lego deneme", kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "ekran" }, { x: 0.7, y: 0.65, w: 0.28, h: 0.28, tur: "kamera" },
      { x: 0, y: 0.9, w: 1, h: 0.1, tur: "kayan" }, { x: 0.3, y: 0.05, w: 0.4, h: 0.225, tur: "sosyal" }] };
    const b2 = c2.gelen.length, bs = sp.gelen.length, bt = t.gelen.length;
    const r = await istek(c, { tip: "sahneSablonKaydet", istek: 1, sablon: SABLON }, "sahneSablonSonuc");
    k("Bilgisayar şablonu kaydetti", !!r && r.ok === true, r && (r.hata || r.id));
    const id = (r && r.id) || "yok";
    const g2 = await c2.bekle((m) => m.tip === "sahneSablonlari" && m.liste.some((x) => x.id === id), 2000, b2);
    const gs = await sp.bekle((m) => m.tip === "sahneSablonlari" && m.liste.some((x) => x.id === id), 2000, bs);
    await uyu(200);
    k("Öbür bilgisayar sayfası ve Sahip telefon aynı anda gördü; Normal telefona gitmedi", !!g2 && !!gs && !t.gelen.slice(bt).some((m) => m.tip === "sahneSablonlari"));
    // Yedek: indirilen yedekte şablon dosyası var
    const y = await istek(c, { tip: "yedekIndir" }, "yedekDosya", 10000);
    let yedekte = false;
    try { const zlib = await import("node:zlib"); const o = JSON.parse(zlib.gunzipSync(Buffer.from(y.veri, "base64")).toString("utf8")); yedekte = JSON.stringify(o.dosyalar["sahne-sablonlari.json"] || null).includes(id); } catch { /* yok */ }
    k("Şablon yedeğe girdi (veri/sahne-sablonlari.json)", yedekte);
    // OBS'e gönder (bilgisayar): sahnenin kaynakları seçilmiş gibi; kayan/sosyal kutuda kaynak yok
    const KAMERA = "a1000004-0000-4000-8000-000000000004";
    const EKRAN = (sahte.kaynakKur("Ekran yakalama 1", "monitor_capture") || {}).inputUuid; // kullanıcının OBS'teki ekran yakalaması
    const bas = sahte.ayrinti.length;
    const o1 = await istek(c, { tip: "sahneOlustur", sablon: id, ad: "Lego sahne", kaynaklar: [EKRAN, KAMERA, "", ""] }, "sahneOlusturSonuc", 15000);
    const giden = sahte.ayrinti.slice(bas).filter((x) => !/^Get/.test(x.tur));
    const yeni = giden.find((x) => x.tur === "CreateScene");
    const tarayici = giden.filter((x) => x.tur === "CreateInput" && x.veri.inputKind === "browser_source");
    k("OBS'e gönder: yeni sahne kuruldu", !!o1 && o1.ok === true && !!yeni && yeni.veri.sceneName === "Lego sahne", o1 && (o1.hata || o1.sahneAdi));
    k("Kamera ve ekran yakalama var olan kaynak olarak eklendi (yeni giriş açılmadı), bantlar programın sayfası (kayan kutu boyunda, sosyal tuval boyunda)",
      giden.some((x) => x.tur === "CreateSceneItem" && x.veri.sourceUuid === KAMERA) && giden.some((x) => x.tur === "CreateSceneItem" && x.veri.sourceUuid === EKRAN) &&
      !giden.some((x) => x.tur === "CreateInput" && x.veri.inputKind !== "browser_source") &&
      tarayici.length === 2 && tarayici.some((x) => /kayan_bant\.html/.test(x.veri.inputSettings.url) && x.veri.inputSettings.width === 1920 && x.veri.inputSettings.height === 108) &&
      tarayici.some((x) => /sosyal_bant\.html/.test(x.veri.inputSettings.url) && x.veri.inputSettings.width === 1920), JSON.stringify(tarayici.map((x) => [x.veri.inputName, x.veri.inputSettings.width, x.veri.inputSettings.height])));
    const sahneUuid = yeni && sahte.ayrinti.length ? (giden.find((x) => x.tur === "CreateInput") || { veri: {} }).veri.sceneUuid : "";
    const KULLANICI = ["5c000001-0000-4000-8000-000000000001", "5c000002-0000-4000-8000-000000000002"];
    k("Var olan sahnelere hiç dokunulmadı, hiçbir şey silinmedi; bütün istekler yeni sahneye", giden.every((x) => !/^Remove/.test(x.tur)) &&
      giden.every((x) => !KULLANICI.includes(x.veri.sceneUuid) && x.veri.sceneName !== "Oyun" && x.veri.sceneName !== "Mola") && !!sahneUuid &&
      giden.filter((x) => x.veri.sceneUuid).every((x) => x.veri.sceneUuid === sahneUuid), [...new Set(giden.map((x) => x.tur))].join(","));
    // Aynı ad: yeni ad önerilir, OBS'e hiçbir şey yazılmaz
    await c.bekle((m) => m.tip === "durum" && m.obs && (m.obs.sahneler || []).includes("Lego sahne"), 3000, 0);
    const bas2 = sahte.ayrinti.length;
    const o2 = await istek(c, { tip: "sahneOlustur", sablon: id, ad: "Oyun", kaynaklar: [EKRAN, KAMERA, "", ""] }, "sahneOlusturSonuc", 15000);
    k("Aynı adda sahne varsa (\"Oyun\") yeni ad önerildi, OBS'e hiçbir şey yazılmadı", !!o2 && o2.ok === false && o2.oneri === "Oyun 2" && sahte.ayrinti.slice(bas2).every((x) => /^Get/.test(x.tur)), o2 && (o2.hata + " · " + o2.oneri));
    // Sahip telefon: sadece kimlik + ad; gönderdiği kaynak/çerçeve/logo yok sayılır, kaynakları sunucu seçer
    const bas3 = sahte.ayrinti.length;
    const o3 = await istek(sp, { tip: "sahneOlustur", sablon: id, ad: "Telefondan", kaynaklar: ["b0gus-uuid", "b0gus-uuid", "", ""], logoUuid: "b0gus-uuid", cerceve: { acik: true } }, "sahneOlusturSonuc", 15000);
    const g3 = sahte.ayrinti.slice(bas3).filter((x) => !/^Get/.test(x.tur));
    k("Sahip telefon şablonun kimliğiyle yeni sahne kurdu; telefonun yolladığı kaynak/logo/çerçeve yok sayıldı", !!o3 && o3.ok === true &&
      g3.some((x) => x.tur === "CreateScene" && x.veri.sceneName === "Telefondan") && !JSON.stringify(g3).includes("b0gus") &&
      g3.some((x) => x.tur === "CreateSceneItem" && x.veri.sourceUuid === KAMERA) && g3.some((x) => x.tur === "CreateSceneItem" && x.veri.sourceUuid === EKRAN) && !g3.some((x) => /Çerçeve/.test(x.veri.inputName || "")), o3 && (o3.hata || o3.sahneAdi));
    const o4 = await istek(t, { tip: "sahneOlustur", sablon: id, ad: "Normalden" }, "sahneOlusturSonuc", 5000);
    k("Normal telefon şablondan sahne kuramadı", !!o4 && o4.ok === false);
    // Kalıcılık: program kapatılıp açılınca şablon duruyor ve bağlanan cihaza geliyor
    for (const x of [c, c2, sp, t]) x.kapat();
    await sunucuDurdur(); sunucuBaslat();
    c = (await sunucuHazir()) ? await giris("bilgisayar") : null;
    const kal = c && await c.bekle((m) => m.tip === "sahneSablonlari", 3000);
    k("Kapatıp açınca şablon duruyor (bağlanan bilgisayara geldi)", !!kal && kal.liste.some((x) => x.id === id && x.ad === SABLON.ad && x.kutular.length === 4));
    // Silme tek düğme
    const sl = c && await istek(c, { tip: "sahneSablonSil", istek: 2, id }, "sahneSablonSonuc");
    k("Şablon silindi (varsayılana dönüş)", !!sl && sl.ok === true && !fs.readFileSync(path.join(VERI, "sahne-sablonlari.json"), "utf8").includes(id));
    // İş kartı FK: kurulan sahnelerin tarifi saklanır; "OBS'e hepsini gönder" OBS'te olmayanı kurar, olana dokunmaz
    const tarifYol = path.join(VERI, "sahne-tarifleri.json");
    const tarif = fs.existsSync(tarifYol) ? JSON.parse(fs.readFileSync(tarifYol, "utf8")) : { liste: [] };
    const lego = tarif.liste.find((x) => x.ad === "Lego sahne");
    k("FK: kurulan iki sahnenin tarifi saklandı (şablon silinse de duruyor; kaynak adıyla)", !!lego && tarif.liste.some((x) => x.ad === "Telefondan") &&
      lego.kutular.length === 4 && lego.kaynaklar.some((x) => x && x.ad === "Kamera"), JSON.stringify(tarif.liste.map((x) => x.ad)));
    k("FK: OBS yeniden bağlandı", !!c && !!(await c.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
    await uyu(500);
    const telUuid = ((c.gelen.filter((m) => m.tip === "durum" && m.obs && m.obs.sahneKimlik).pop() || {}).obs || {}).sahneKimlik?.Telefondan || "yok";
    const KULLANICI_SAHNE = new Set(["Oyun", "Mola", "Telefondan", telUuid, ...KULLANICI]);
    const sahneyeDokunan = (giden) => giden.filter((x) => !/^Get/.test(x.tur) && (KULLANICI_SAHNE.has(x.veri.sceneUuid) || KULLANICI_SAHNE.has(x.veri.sceneName) || KULLANICI_SAHNE.has(x.veri.destinationSceneUuid)));
    let onay = [];
    const hepsi = async (komutAdi) => {
      const bas = sahte.ayrinti.length, s = await komut(c, komutAdi, komutAdi === "obsHepsiGonder" ? { adlar: onay } : {});
      if (komutAdi === "obsHepsiBak" && s && s.liste) onay = s.liste.filter((x) => x.durum === "yeni" || x.durum === "degismis").map((x) => x.ad);
      const giden = sahte.ayrinti.slice(bas);
      return { s, giden, yazan: giden.filter((x) => !/^Get/.test(x.tur)), d: Object.fromEntries(((s && s.liste) || []).filter((x) => x.tur === "sahne").map((x) => [x.ad, x.durum])) };
    };
    const h1 = await hepsi("obsHepsiBak");
    k("FK: OBS'te olan tarifli sahneler listede \"OBS'te var\"; karşılaştırma OBS'e hiçbir şey yazmadı", h1.d["Lego sahne"] === "obsteVar" && h1.d["Telefondan"] === "obsteVar" && h1.yazan.length === 0, JSON.stringify(h1.d));
    const h1g = await hepsi("obsHepsiGonder");
    k("FK: gönderince var olan sahnelere hiçbir istek gitmedi", !!h1g.s && h1g.s.ok && sahneyeDokunan(h1g.giden).length === 0 && !h1g.yazan.some((x) => x.veri.sceneName === "Lego sahne"), h1g.s && h1g.s.hata);
    // Yeni OBS benzetimi: kullanıcı "Lego sahne"yi OBS'te sildi, kameranın kimliği değişti (adı ve türü aynı)
    sahte.elleSahneSil("Lego sahne");
    const yeniKamera = sahte.elleGiris("Kamera", { yeniKimlik: true });
    const h2 = await hepsi("obsHepsiBak");
    k("FK: OBS'te olmayan tarifli sahne \"Yeni\", olan \"OBS'te var\"", h2.d["Lego sahne"] === "yeni" && h2.d["Telefondan"] === "obsteVar", JSON.stringify(h2.d));
    const h2a = await hepsi("obsHepsiGonder");
    const yeniSahne = h2a.yazan.find((x) => x.tur === "CreateScene" && x.veri.sceneName === "Lego sahne");
    const legoUuid = yeniSahne ? (h2a.yazan.find((x) => x.tur === "CreateSceneItem" && x.veri.sceneUuid) || { veri: {} }).veri.sceneUuid : "";
    k("FK: onaylanınca sahne kuruldu; kamera yeni kimliğiyle (adla bulundu) eklendi; bütün yazan istekler yeni sahneye", !!h2a.s && h2a.s.ok && !!yeniSahne &&
      h2a.yazan.some((x) => x.tur === "CreateSceneItem" && x.veri.sourceUuid === yeniKamera) && !h2a.yazan.some((x) => /^Remove/.test(x.tur)) &&
      h2a.yazan.filter((x) => x.veri.sceneUuid).every((x) => x.veri.sceneUuid === legoUuid), h2a.s && (h2a.s.hata || h2a.yazan.map((x) => x.tur).join(",")));
    k("FK: kurulurken kullanıcının sahnelerine (Oyun, Mola, Telefondan) hiçbir istek gitmedi", sahneyeDokunan(h2a.giden).length === 0, JSON.stringify(sahneyeDokunan(h2a.giden).slice(0, 2)));
    const h3 = await hepsi("obsHepsiBak"), h3g = await hepsi("obsHepsiGonder");
    k("FK: ikinci basışta \"OBS'te var\", hiçbir şey gitmedi", h3.d["Lego sahne"] === "obsteVar" && !!h3g.s && h3g.s.gonderilen === 0 && h3g.yazan.length === 0, JSON.stringify(h3.d) + " " + (h3g.s && h3g.s.gonderilen));
    // Kaynağı bu OBS'te olmayan tarif gönderilmez
    sahte.elleSahneSil("Lego sahne");
    sahte.elleGiris("Kamera", { yeniAd: "Başka kamera" });
    const h4 = await hepsi("obsHepsiBak"), h4g = await hepsi("obsHepsiGonder");
    k("FK: kaynağı OBS'te olmayan sahne \"Kaynağı yok\", gönderilmedi", h4.d["Lego sahne"] === "kaynakYok" && !!h4g.s && h4g.s.ok && !h4g.yazan.some((x) => x.veri.sceneName === "Lego sahne"), JSON.stringify(h4.d));
    const t2 = await giris("telefon"), tp = t2 && await komut(t2, "obsHepsiGonder", { adlar: ["Lego sahne"] });
    k("FK: telefondan toplu gönderme reddedildi", !!tp && tp.ok === false);
    if (t2) t2.kapat();
    // İş kartı FK 3: şablonda sayaç ve yayın ekranı kutusu (kimlikle); yanlış kimlik reddedilir; silinen ekranın kutusu atlanır
    const fs16 = await istek(c, { tip: "sayacKaydet", liste: [{ id: "s16", ad: "Takipçi" }] }, "sayacKayitSonuc");
    const V16 = await sunucuV();
    const ekranId = (((V16 || {}).ekranlar || {}).liste || [])[0]?.id || "";
    k("FK3: sayaç kaydedildi, Ekranlar'da bir yayın ekranı var", !!fs16 && fs16.ok && !!ekranId, ekranId);
    const SB3 = { ad: "Sayaçlı", kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "ekran" }, { x: 0.7, y: 0.05, w: 0.28, h: 0.2, tur: "sayac", hedef: "s16" },
      { x: 0.05, y: 0.7, w: 0.3, h: 0.25, tur: "yayinEkrani", hedef: ekranId }] };
    const kr = await istek(c, { tip: "sahneSablonKaydet", istek: 31, sablon: SB3 }, "sahneSablonSonuc");
    k("FK3: sayaç ve yayın ekranı kutulu şablon kaydedildi (kimlik dosyada)", !!kr && kr.ok === true && /"hedef":\s*"s16"/.test(fs.readFileSync(path.join(VERI, "sahne-sablonlari.json"), "utf8")), kr && kr.hata);
    const kyok = await istek(c, { tip: "sahneSablonKaydet", istek: 32, sablon: { ad: "Yok", kutular: [{ x: 0, y: 0, w: 0.5, h: 0.5, tur: "sayac", hedef: "yok99" }] } }, "sahneSablonSonuc");
    const kyok2 = await istek(c, { tip: "sahneSablonKaydet", istek: 33, sablon: { ad: "Yok", kutular: [{ x: 0, y: 0, w: 0.5, h: 0.5, tur: "yayinEkrani", hedef: "yok99" }] } }, "sahneSablonSonuc");
    k("FK3: var olmayan sayaç/ekran kimliği reddedildi", !!kyok && kyok.ok === false && !!kyok2 && kyok2.ok === false, (kyok && kyok.hata) + " · " + (kyok2 && kyok2.hata));
    const bas5 = sahte.ayrinti.length;
    const o5 = await istek(c, { tip: "sahneOlustur", sablon: (kr && kr.id) || "yok", ad: "FK kutu", kaynaklar: [EKRAN, "", ""] }, "sahneOlusturSonuc", 15000);
    const t5 = sahte.ayrinti.slice(bas5).filter((x) => x.tur === "CreateInput" && x.veri.inputKind === "browser_source").map((x) => x.veri.inputSettings);
    const KOK16 = `http://localhost:${PORT}/mevcut/`;
    k("FK3: OBS'e gönderince yeni sahnede sayaç ve yayın ekranı kendi yerel adresiyle kuruldu", !!o5 && o5.ok === true && !o5.atlanan &&
      t5.some((x) => x.url === KOK16 + "sayac.html?ekran=sayac&sayac=s16" && x.width === 1920) && t5.some((x) => x.url === KOK16 + "mola_ekrani.html?ekran=" + encodeURIComponent(ekranId) && x.width === 1920),
      o5 && (o5.hata || JSON.stringify(t5.map((x) => x.url))));
    await istek(c, { tip: "sayacKaydet", liste: [] }, "sayacKayitSonuc");
    const bas6 = sahte.ayrinti.length;
    const o6 = await istek(c, { tip: "sahneOlustur", sablon: (kr && kr.id) || "yok", ad: "FK kutu 2", kaynaklar: [EKRAN, "", ""] }, "sahneOlusturSonuc", 15000);
    k("FK3: sayaç sonradan silinince sahne yine kuruldu, o kutu atlandı ve bildirildi", !!o6 && o6.ok === true && o6.atlanan === 1 &&
      !sahte.ayrinti.slice(bas6).some((x) => x.tur === "CreateInput" && /sayac\.html/.test((x.veri.inputSettings || {}).url || "")), o6 && (o6.hata || o6.atlanan));
    // İş kartı OG: sahne kurarken "OBS için ekle": OBS'e hiçbir şey yazılmaz, tarif saklanır; gönderme kutusundan gönderilince kurulur
    const bas7 = sahte.ayrinti.length;
    const o7 = await istek(c, { tip: "sahneOlustur", sablon: (kr && kr.id) || "yok", ad: "OG kutu", kaynaklar: [EKRAN, "", ""], kutuya: true }, "sahneOlusturSonuc", 15000);
    const y7 = sahte.ayrinti.slice(bas7).filter((x) => !/^Get/.test(x.tur));
    k("OG: sahne \"OBS için ekle\": OBS'e hiçbir şey yazılmadı, tarif saklandı", !!o7 && o7.ok === true && o7.kutuya === true && y7.length === 0 &&
      JSON.parse(fs.readFileSync(tarifYol, "utf8")).liste.some((x) => x.ad === "OG kutu"), o7 && (o7.hata || y7.map((x) => x.tur).join(",")));
    const h7 = await hepsi("obsHepsiBak");
    const og = ((h7.s && h7.s.liste) || []).find((x) => x.tur === "sahne" && x.ad === "OG kutu");
    k("OG: kutudaki sahne listede \"Yeni\", kimliği adı", !!og && og.durum === "yeni" && og.kimlik === "OG kutu", JSON.stringify(og));
    const g7 = await komut(c, "obsHepsiGonder", { adlar: ["OG kutu"] });
    const y7g = sahte.ayrinti.slice(bas7).filter((x) => !/^Get/.test(x.tur));
    k("OG: kutudan gönderilince sadece o sahne kuruldu", !!g7 && g7.ok && g7.gonderilen === 1 && (g7.gidenler || []).join() === "OG kutu" &&
      y7g.filter((x) => x.tur === "CreateScene").map((x) => x.veri.sceneName).join() === "OG kutu", g7 && (g7.hata || y7g.map((x) => x.tur).join(",")));
    // Sadece bu bölümde yazılan hata satırları (satırın kendisi; " ¦ iz:" sonrası önceki olayların sözü)
    const hatalar = sunucuCikti.join("").split("\n").filter((l) => /\[hata\]/.test(l) && l.slice(0, 24) >= bolumBas && /şablon|sahne/i.test(l.split(" ¦ iz:")[0]));
    k("Sunucu kaydında şablon hatası yok", hatalar.length === 0, hatalar.slice(0, 2).join(" · "));
  }
  for (const x of [c, c2, sp, t]) if (x) x.kapat();
  await uyu(300);
  k("Sunucu çökmedi", !sunucuKapandi);
  await sunucuDurdur();
  if (sahte) await sahte.kapat();
  fs.writeFileSync(ayarYolu, JSON.stringify(ayar0));
}

// ---------- 17. Yayın performans özeti (HG 4. parça; performans-denetim.mjs, kendi kopya sunucusu ve sahte OBS'i) ----------
// Sahte OBS'te yayın + kayıt bitince özet oluşur ve bilgisayara gider; dosyada doğrulanan OBS alanları; sadece kayıt da özet olur;
// 21. özette en eskisi silinir; kapatıp açınca duruyor; yedekte yok. (Gizlilik ve ağ: guvenlik-denetim 10p.)
{
  const k = bolum(17, "Yayın performans özeti: oluşuyor, son 20, kalıcı, yedekte yok");
  const { performansDenemeleri } = await import("./performans-denetim.mjs");
  await performansDenemeleri({ kisim: "duman", PORT, baslik: () => {}, sonuc: (ad, gecti, ayrinti) => k(ad, gecti !== false, gecti === false ? ayrinti : "") });
}

bitir(0);
