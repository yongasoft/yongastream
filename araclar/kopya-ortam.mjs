// Kopya ortam (Electron'lu arayüz bekçileri için ortak düzenek: tasma-denetim, tiklama-denetim).
// Programın sunucusu Electron olmadan, AYRI bir kopya olarak başlar; kullanıcının programına ve verisine dokunmaz:
// geçici veri klasörü (YONGA_VERI, sonunda silinir), portlar 18787/18788, kuru kip (YONGA_KURU=1: gerçek tuş/fare/program yok).
// Gerçek OBS yerine sahte OBS (sahte-obs.mjs, port 18789) ayrı süreçte açılır (bu süreç Electron'u spawnSync ile beklerken de cevap versin).
// Kullanım:
//   const o = await kopyaOrtamAc({ onek: "yonga-tasma-", cihazAdi: "…", makrolar: [...] });
//   if (o.hata) { console.error(o.hata); process.exit(2); }
//   const s = electronCalistir("araclar/x-pencere.cjs", { ...o.pencereOrtami, EK: "…" }, 900000);
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// YONGA_DENEME_PORT: başka bir oturum 18787–18790'ı kullanıyorsa ayrı dörtlü (HTTPS +1, sahte OBS +2, çoklu yayın yerel alıcısı +3)
// Çoklu yayının varsayılan kapısı (1935) kullanıcının açık programında kullanılıyor olabilir: kopya ortam kendi kapısını kullanır
export const PORT = Number(process.env.YONGA_DENEME_PORT) || 18787, HTTPS_PORT = PORT + 1, OBS_PORT = PORT + 2, COKLU_PORT = PORT + 3;
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));

export function agAdresi() {
  for (const [ad, l] of Object.entries(os.networkInterfaces())) {
    if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(ad)) continue;
    for (const a of l || []) if (a.family === "IPv4" && !a.internal) return a.address;
  }
  return null;
}
export function portBos(p) {
  return new Promise((c) => { const s = net.createServer().once("error", () => c(false)).once("listening", () => s.close(() => c(true))).listen(p, "0.0.0.0"); });
}

// o: { onek, cihazAdi, makrolar, obs (varsayılan true), sahtePencereler, baslat }
// Döner: { hata } ya da { VERI, GECICI, YEREL, TELEFON, IP, obsBagli, sunucuCikti, pencereOrtami, temizle, yenidenAc }
export async function kopyaOrtamAc(o = {}) {
  if (!(await portBos(PORT)) || !(await portBos(HTTPS_PORT)) || !(await portBos(OBS_PORT)))
    return { hata: `Port ${PORT}, ${HTTPS_PORT} ya da ${OBS_PORT} kullanımda (önceki deneme açık kalmış olabilir). Kapatıp tekrar dene.`, kod: 2 };
  const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), o.onek || "yonga-kopya-"));
  const VERI = path.join(GECICI, "veri");
  fs.mkdirSync(VERI);
  const TELEFON = crypto.randomBytes(32).toString("base64url");
  const YEREL = crypto.randomBytes(32).toString("hex");
  const simdi = new Date().toISOString();
  fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HTTPS_PORT, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsSifre: "", obsOtomatik: false, obsBirlikteAc: false }));
  fs.writeFileSync(path.join(VERI, "coklu-yayin.json"), JSON.stringify({ acik: false, adres: "", port: COKLU_PORT }));
  fs.writeFileSync(path.join(VERI, "cihazlar.json"), JSON.stringify({ cihazlar: [
    { id: "cTelefon", ad: o.cihazAdi || "Deneme Telefonu", ozet: crypto.createHash("sha256").update(TELEFON).digest("hex"), eklendi: simdi, sonGorulme: simdi, rol: "sahip" },
  ] }));
  if (o.makrolar) fs.writeFileSync(path.join(VERI, "makrolar.json"), JSON.stringify({ bicim: 1, surum: 1, kontroller: [], liste: o.makrolar }));
  // Sahte pencere/monitör listesi (Pencereler paneli, iş kartı L; sunucu/sistem.js kuru kipi): verilirse kopya sunucu bilgisayarın gerçek
  // pencerelerini okumaz, bu listeyi görür. Biçim: { monitorler: [{ ad, dikey, ana }], pencereler: [{ exe, ad, ekran, baslik }] }
  if (o.sahtePencereler) fs.writeFileSync(path.join(VERI, "sahte-pencereler.json"), JSON.stringify(o.sahtePencereler));
  // Başlat listesi (programlar.js; yollar "ac" doğrulamasından geçmeli: var olan program/klasör)
  if (o.baslat) fs.writeFileSync(path.join(VERI, "baglamalar.json"), JSON.stringify({ bicim: 1, surum: 1, otoGecis: false, baglar: [], modlar: [], modEsleme: [], etkinMod: "", baslat: o.baslat }));

  let sunucu = null, sunucuKapandi = true, sahteObs = null;
  const sunucuCikti = [];
  function temizle() {
    if (sunucu) { try { sunucu.kill(); } catch { /* zaten kapalı */ } }
    if (sahteObs) { try { sahteObs.kill(); } catch { /* zaten kapalı */ } }
    for (let i = 0; i < 10; i++) { try { fs.rmSync(GECICI, { recursive: true, force: true }); return; } catch { /* dosya kilitli olabilir */ } }
  }
  process.on("exit", temizle);
  process.on("SIGINT", () => process.exit(130));

  if (o.obs !== false) {
    sahteObs = spawn(process.execPath, [path.join(KOK, "araclar", "sahte-obs.mjs"), String(OBS_PORT)], { stdio: ["pipe", "pipe", "inherit"], windowsHide: true });
    await new Promise((c) => { sahteObs.stdout.once("data", c); setTimeout(c, 5000); });
  }
  async function sunucuAc() {
    sunucu = spawn(process.execPath, [path.join(KOK, "sunucu", "sunucu.js")], {
      cwd: path.join(KOK, "sunucu"), env: { ...process.env, YONGA_VERI: VERI, YONGA_KURU: "1", YONGA_YEREL: YEREL }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
    });
    sunucuKapandi = false;
    sunucu.on("exit", () => { sunucuKapandi = true; });
    for (const a of [sunucu.stdout, sunucu.stderr]) a.on("data", (d) => { sunucuCikti.push(String(d)); if (sunucuCikti.length > 400) sunucuCikti.shift(); });
    for (let i = 0; i < 120 && !sunucuKapandi; i++) { if (!(await portBos(PORT)) && !(await portBos(HTTPS_PORT))) { await uyu(500); return true; } await uyu(500); }
    return false;
  }
  // Programı kapatıp açma taklidi (guvenlik-sifirlama.mjs): sunucu durur, "arada" çalışır (veri klasörüne dokunulabilir), yeniden açılır
  async function yenidenAc(arada) {
    sunucu.kill();
    for (let i = 0; i < 60 && !sunucuKapandi; i++) await uyu(100);
    if (arada) arada();
    return sunucuAc();
  }
  const hazir = await sunucuAc();
  if (!hazir || !sunucuCikti.join("").includes("[kuru]"))
    return { hata: "Kopya sunucu kuru kipte açılamadı; denetim yapılmadı.\n" + sunucuCikti.join("").slice(-1500), kod: 2, temizle };
  let obsBagli = false;
  if (o.obs !== false) for (let i = 0; i < 40 && !obsBagli; i++) { obsBagli = sunucuCikti.join("").includes("OBS'e bağlanıldı"); if (!obsBagli) await uyu(250); }
  const IP = agAdresi();
  return {
    VERI, GECICI, YEREL, TELEFON, IP, obsBagli, sunucuCikti, temizle, yenidenAc,
    // Pencere betiğine (…-pencere.cjs) giden adresler: pencere-ortak.cjs bunları okur
    pencereOrtami: { KOPYA_PC: `http://localhost:${PORT}/#yerel=${YEREL}`, KOPYA_TEL: IP ? `https://${IP}:${HTTPS_PORT}/` : "", KOPYA_ANAHTAR: TELEFON, KOPYA_PROFIL: path.join(GECICI, "electron-profil") },
  };
}

// Electron'da bir pencere betiğini çalıştırır, bitene kadar bekler (ELECTRON_RUN_AS_NODE kaldırılır)
export async function electronCalistir(betik, env, sure) {
  const ortam = { ...process.env }; delete ortam.ELECTRON_RUN_AS_NODE;
  const { default: electron } = await import("electron");
  return spawnSync(electron, [path.join(KOK, betik)], { windowsHide: true, timeout: sure, maxBuffer: 64 * 1024 * 1024, env: { ...ortam, ...env } });
}
