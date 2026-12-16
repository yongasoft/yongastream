// Ağ ölçümü (npm run ag-olcumu [-- --dakika 5] [-- --cikti <dosya.json>]): programın kendisi kopya ortamda açıkken dışarıya
// (internete) bağlanıyor mu? Program (Electron + masaustu/ana.mjs, araclar/ag-olcumu-pencere.cjs ile) geçici veri klasörüyle,
// YONGA_KURU=1, portlar 18787/18788 ve sahte OBS (18789) ile açılır; en az 5 dakika açık tutulur. Üç kaynaktan kayıt:
//   1) İşletim sistemi: programın bütün süreçlerinin (ana, pencere, GPU, ağ hizmeti…) TCP bağlantıları ve UDP uçları, yarım saniyede bir
//      (PowerShell Get-NetTCPConnection / Get-NetUDPEndpoint; yönetici izni gerekmez). Çok kısa süren bağlantı arada kaçabilir.
//   2) Chromium'un kendi ağ günlüğü (--log-net-log): pencerenin ve Electron'un açtığı her istek, ad çözme ve soket.
//   3) Ana süreçteki Node bağlantıları (araclar/ag-izleyici.mjs): TCP/TLS, UDP gönderimi, ad çözme, fetch.
// Yerel sayılanlar: bu bilgisayar (127/8, ::1, localhost, kendi ağ adresleri), ev ağı (10/8, 172.16/12, 192.168/16, 169.254/16, fe80::/10,
// fc00::/7) ve çok noktaya yayın. Gerisi "dış hedef". Kullanıcının programına, verisine ve Windows açılış kaydına dokunulmaz.
// Çıkış: 0 dış hedef yok, 1 dış hedef var, 2 aracın kendi hatası, 3 port dolu (başka bir deneme açık; bekleyip yeniden çalıştır).
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { KOK, PORT, HTTPS_PORT, OBS_PORT, portBos } from "./kopya-ortam.mjs";

const arg = process.argv.slice(2);
const deger = (ad, v) => (arg.includes(ad) ? arg[arg.indexOf(ad) + 1] : v);
const DAKIKA = Math.max(0.5, Number(deger("--dakika", 5)) || 5);
const CIKTI = path.resolve(deger("--cikti", path.join(os.tmpdir(), "yonga-ag-olcumu-sonuc.json")));
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));

// ---- yerel mi?
const kendi = new Set(["localhost", os.hostname().toLowerCase()]);
for (const l of Object.values(os.networkInterfaces())) for (const a of l || []) kendi.add(a.address.toLowerCase().replace(/%.*$/, ""));
function hostAyir(h) {
  h = String(h).trim().toLowerCase();
  if (/^\\\\/.test(h) || h.startsWith("/")) return { host: "(yerel boru)", port: "" };
  if (h.startsWith("[")) { const i = h.indexOf("]"); return { host: h.slice(1, i), port: h.slice(i + 2) }; }
  const n = (h.match(/:/g) || []).length;
  if (n === 1) { const [a, b] = h.split(":"); return { host: a, port: b }; }
  return { host: h, port: "" };
}
function yerelMi(host) {
  let h = host.replace(/%.*$/, "");
  if (!h || h === "(yerel boru)" || h === "*" || kendi.has(h) || h.endsWith(".localhost") || h === "0.0.0.0" || h === "::") return true;
  if (h.startsWith("::ffff:")) h = h.slice(7);
  const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (v4) {
    const a = +v4[1], b = +v4[2];
    return a === 127 || a === 10 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224;
  }
  if (/^(::1|fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:|ff[0-9a-f]{2}:)/.test(h)) return true;
  return false;
}

// Bu bilgisayarın kendi adresleri ve adı çıktıya yazılmaz (ev ağı adresi, genel IPv6 adresi kişisel izdir)
const gizle = (s) => String(s).replace(/(\[?)([0-9a-f:.]+|[\w-]+)(\]?)/gi, (t, a, h, b) => (kendi.has(h.toLowerCase()) && h.toLowerCase() !== "localhost" ? a + "<bu bilgisayar>" + b : t));
// Dışarıya yönelik olmayan tek etiketli ad (ör. WPAD yoklaması "wpad"): sadece yerel ağdaki ad çözücüye sorulur
const yerelAdMi = (h) => !h.includes(".") && !h.includes(":") || /\.(local|lan|home\.arpa)$/.test(h);

// ---- 2) Chromium ağ günlüğü: olay olay çözülür. Ayrılanlar: istek adresleri, TCP bağlantıları, UDP (gönderilen bayt var mı),
// ad sorguları. UDP "connect" tek başına paket göndermez (Chromium'un IPv6 erişim yoklaması böyledir); bayt gönderildiyse bağlantı sayılır.
function netlogCoz(t) {
  let j;
  try { j = JSON.parse(t); } catch {
    const i = t.lastIndexOf("},\n");
    try { j = JSON.parse(t.slice(0, i + 1) + "]}"); } catch { return { bozuk: true, boyut: t.length, dis: [], bilgi: [] }; }
  }
  const tur = Object.fromEntries(Object.entries(j.constants.logEventTypes).map(([k, v]) => [v, k]));
  const istek = new Set(), tcp = new Set(), adlar = new Set(), udp = new Map();
  for (const e of j.events || []) {
    const ad = tur[e.type], p = e.params || {};
    if (ad === "URL_REQUEST_START_JOB" && p.url) { const m = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]+)/i.exec(p.url); if (m && /^(https?|wss?|ftp)$/i.test(m[1])) istek.add(m[1] + "://" + m[2]); }
    else if ((ad === "TCP_CONNECT_ATTEMPT" || ad === "TCP_CONNECT") && p.address) tcp.add(p.address);
    else if (ad === "HOST_RESOLVER_MANAGER_REQUEST" && p.host) adlar.add(p.host);
    else if (ad === "UDP_CONNECT" && p.address) udp.set(e.source.id, { adres: p.address, bayt: (udp.get(e.source.id) || {}).bayt || false });
    else if (ad === "UDP_BYTES_SENT") udp.set(e.source.id, { ...(udp.get(e.source.id) || { adres: p.address || "?" }), bayt: true });
  }
  const dis = [], bilgi = [];
  const host = (x) => hostAyir(String(x).replace(/^[a-z]+:\/\//i, "")).host;
  for (const u of istek) if (!yerelMi(host(u))) dis.push("istek " + u);
  for (const a of tcp) if (!yerelMi(host(a))) dis.push("TCP " + a);
  for (const { adres, bayt } of udp.values()) if (!yerelMi(host(adres))) (bayt ? dis : bilgi).push(`UDP ${adres}` + (bayt ? "" : " (sadece yoklama: connect, paket gönderilmedi)"));
  for (const a of adlar) { const h = host(a); if (!yerelMi(h)) (yerelAdMi(h) ? bilgi : dis).push(`ad sorgusu ${a}` + (yerelAdMi(h) ? " (tek etiketli yerel ad)" : "")); }
  return { boyut: t.length, istekler: [...istek].sort().map(gizle), tcp: [...tcp].sort().map(gizle), adSorgulari: [...adlar].sort().map(gizle),
    udp: [...udp.values()].map((u) => gizle(u.adres) + (u.bayt ? " (bayt gönderildi)" : " (bayt yok)")), dis: dis.map(gizle), bilgi: [...new Set(bilgi)].map(gizle) };
}

// ---- 1) işletim sistemi izleyicisi (PowerShell betiği geçici klasöre yazılır)
const PS_BETIK = String.raw`param([int]$kok, [int]$saniye, [string]$cikti)
$son = (Get-Date).AddSeconds($saniye); $gor = @{}; $tur = @{}; $agac = @{}; $sonAgac = [datetime]::MinValue
while ((Get-Date) -lt $son) {
  if (((Get-Date) - $sonAgac).TotalSeconds -ge 3) {
    $tum = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,CommandLine
    $agac = @{}; $agac[$kok] = 1
    do { $n = $agac.Count; foreach ($p in $tum) { if ($agac.ContainsKey([int]$p.ParentProcessId) -and -not $agac.ContainsKey([int]$p.ProcessId)) { $agac[[int]$p.ProcessId] = 1 } } } while ($agac.Count -ne $n)
    foreach ($p in $tum) { if ($agac.ContainsKey([int]$p.ProcessId)) {
      $c = [string]$p.CommandLine; $t = 'ana'
      if ($c -match '--type=([\w-]+)') { $t = $Matches[1] }
      if ($c -match '--utility-sub-type=([\w.]+)') { $t = $t + ':' + $Matches[1] }
      $tur[[int]$p.ProcessId] = $p.Name + ' ' + $t } }
    $sonAgac = Get-Date
  }
  $ids = @($agac.Keys)
  $satir = @()
  foreach ($b in @(Get-NetTCPConnection -OwningProcess $ids -ErrorAction SilentlyContinue)) {
    $s = "tcp|$($tur[[int]$b.OwningProcess])|$($b.State)|$($b.LocalAddress)|$($b.LocalPort)|$($b.RemoteAddress)|$($b.RemotePort)"
    if (-not $gor.ContainsKey($s)) { $gor[$s] = 1; $satir += "$((Get-Date).ToString('HH:mm:ss'))|$s" } }
  foreach ($b in @(Get-NetUDPEndpoint -OwningProcess $ids -ErrorAction SilentlyContinue)) {
    $s = "udp|$($tur[[int]$b.OwningProcess])|uc|$($b.LocalAddress)|$($b.LocalPort)||"
    if (-not $gor.ContainsKey($s)) { $gor[$s] = 1; $satir += "$((Get-Date).ToString('HH:mm:ss'))|$s" } }
  if ($satir.Count) { Add-Content -Path $cikti -Value $satir -Encoding utf8 }
  Start-Sleep -Milliseconds 500
}
"BITTI" | Add-Content -Path $cikti -Encoding utf8
`;

async function calis() {
  for (const p of [PORT, HTTPS_PORT, OBS_PORT]) if (!(await portBos(p))) {
    console.log(`Port ${p} kullanımda (başka bir deneme açık olabilir). Bitmesini bekleyip yeniden çalıştır; zorla kapatılmaz.`);
    return 3;
  }
  const GEC = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-ag-"));
  const APPDATA = path.join(GEC, "appdata"), VERI = path.join(APPDATA, "yongastream", "veri");
  fs.mkdirSync(VERI, { recursive: true });
  fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HTTPS_PORT, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsSifre: "", obsOtomatik: false, obsBirlikteAc: false }));
  fs.writeFileSync(path.join(APPDATA, "yongastream", "masaustu.json"), JSON.stringify({ otomatikSoruldu: true, tepsiBildirildi: true }));
  const NETLOG = path.join(GEC, "netlog.json"), NODE_IZ = path.join(GEC, "node-iz.jsonl"), OS_IZ = path.join(GEC, "os-iz.txt"), KAPAT = path.join(GEC, "kapat");
  const PS = path.join(GEC, "izle.ps1");
  fs.writeFileSync(PS, "﻿" + PS_BETIK);

  const obs = spawn(process.execPath, [path.join(KOK, "araclar", "sahte-obs.mjs"), String(OBS_PORT)], { stdio: ["pipe", "ignore", "ignore"], windowsHide: true });
  await uyu(800);
  const electron = createRequire(import.meta.url)("electron");
  const env = { ...process.env, YONGA_KURU: "1", APPDATA, AG_OLCUM_KLASOR: GEC, YONGA_AG_IZ: NODE_IZ, ELECTRON_KAPAT: KAPAT };
  delete env.ELECTRON_RUN_AS_NODE; delete env.YONGA_VERI; delete env.YONGA_YEREL;
  const baslangic = new Date();
  const p = spawn(electron, [path.join(KOK, "araclar", "ag-olcumu-pencere.cjs"), "--log-net-log=" + NETLOG], { cwd: KOK, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let cikti = "", kapandi = false;
  p.stdout.on("data", (x) => { cikti += x; }); p.stderr.on("data", (x) => { cikti += x; });
  p.on("exit", () => { kapandi = true; });
  console.log(`Program kopya ortamda açıldı (süreç ${p.pid}); ${DAKIKA} dakika ölçülüyor…`);

  const ps = await new Promise((bitti) => {
    const w = spawn("powershell", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", PS, String(p.pid), String(Math.round(DAKIKA * 60)), OS_IZ],
      { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    let stderr = ""; w.stderr.on("data", (x) => { stderr += x; });
    const zaman = setTimeout(() => { try { w.kill(); } catch { /* kapalı */ } }, (DAKIKA * 60 + 120) * 1000);
    w.on("close", () => { clearTimeout(zaman); bitti({ stderr }); });
  });
  const bitis = new Date();
  fs.writeFileSync(KAPAT, "1");
  for (let i = 0; i < 60 && !kapandi; i++) await uyu(500);
  if (!kapandi) spawnSync("taskkill", ["/PID", String(p.pid), "/T", "/F"], { windowsHide: true });
  try { obs.kill(); } catch { /* kapalı */ }
  await uyu(500);

  // ---- kayıtları oku
  const sonuc = { yontem: "isletim sistemi (TCP/UDP, 500 ms), Chromium net-log, Node ag-izleyici", dakika: DAKIKA, baslangic: baslangic.toISOString(), bitis: bitis.toISOString(),
    program: (/BASLADI (\{.*\})/.exec(cikti) || [])[1] || null, pencereYuklendi: /YUKLENDI http:\/\/localhost:/.test(cikti), duzgunKapandi: kapandi,
    os: { satir: [], dis: [] }, chromium: { dis: [], bilgi: [] }, node: { kayit: [], dis: [] } };
  const osHam = fs.existsSync(OS_IZ) ? fs.readFileSync(OS_IZ, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter(Boolean) : [];
  sonuc.izleyiciBitti = osHam.includes("BITTI");
  for (const s of osHam.filter((x) => x !== "BITTI")) {
    const [saat, tur, surec, durum, yerelA, yerelP, uzakA, uzakP] = s.split("|");
    const kayit = { saat, tur, surec, durum, yerel: gizle(`${yerelA}:${yerelP}`), uzak: uzakA ? gizle(`${uzakA}:${uzakP}`) : "" };
    sonuc.os.satir.push(kayit);
    if (tur === "tcp" && uzakA && !yerelMi(uzakA.toLowerCase())) sonuc.os.dis.push(kayit);
  }
  if (fs.existsSync(NETLOG)) Object.assign(sonuc.chromium, netlogCoz(fs.readFileSync(NETLOG, "utf8")));
  else sonuc.chromium.yok = true;
  if (fs.existsSync(NODE_IZ)) {
    const satir = fs.readFileSync(NODE_IZ, "utf8").split("\n").filter(Boolean).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
    const ozet = new Map();
    for (const k of satir) { const a = `${k.tur} ${k.hedef}`; ozet.set(a, (ozet.get(a) || 0) + 1); }
    sonuc.node.kayit = [...ozet].map(([a, n]) => gizle(`${a} ×${n}`)).sort();
    sonuc.node.dis = [...new Set(satir.filter((k) => !yerelMi(hostAyir(k.tur === "fetch" ? String(k.hedef).replace(/^[a-z]+:\/\/([^/]+).*$/i, "$1") : k.hedef).host)).map((k) => gizle(`${k.tur} ${k.hedef}`)))];
  } else sonuc.node.yok = true;
  sonuc.cikti = cikti.split(/\r?\n/).filter((s) => /^(BASLADI|YUKLENDI|HATA)/.test(s)).slice(0, 20);
  fs.writeFileSync(CIKTI, JSON.stringify(sonuc, null, 2) + "\n");
  if (!arg.includes("--sakla")) try { fs.rmSync(GEC, { recursive: true, force: true }); } catch { /* sonra silinir */ }

  const dis = [...sonuc.os.dis.map((k) => `işletim sistemi: ${k.surec} → ${k.uzak} (${k.durum})`), ...sonuc.chromium.dis.map((h) => `Chromium: ${h}`), ...sonuc.node.dis.map((h) => `Node: ${h}`)];
  console.log(`Süre: ${baslangic.toLocaleTimeString()} – ${bitis.toLocaleTimeString()} (${((bitis - baslangic) / 60000).toFixed(1)} dk); program ${sonuc.program || "?"}; pencere yüklendi: ${sonuc.pencereYuklendi ? "evet" : "HAYIR"}; düzgün kapandı: ${kapandi ? "evet" : "hayır (zorla)"}`);
  console.log(`İşletim sistemi: ${sonuc.os.satir.length} ayrı bağlantı/uç (izleyici sonuna kadar çalıştı: ${sonuc.izleyiciBitti ? "evet" : "HAYIR"}); Chromium günlüğü: ${sonuc.chromium.yok || sonuc.chromium.bozuk ? "YOK/OKUNAMADI" : `${sonuc.chromium.istekler.length} istek adresi, ${sonuc.chromium.tcp.length} TCP hedefi, ${sonuc.chromium.adSorgulari.length} ad sorgusu, ${sonuc.chromium.udp.length} UDP soketi`}; Node: ${sonuc.node.yok ? "kayıt yok" : sonuc.node.kayit.length + " ayrı kayıt"}`);
  for (const b of sonuc.chromium.bilgi || []) console.log("  bilgi (dışarı bağlantı değil): Chromium " + b);
  console.log(`Ham sonuç: ${CIKTI}`);
  if (!sonuc.pencereYuklendi || !sonuc.izleyiciBitti || sonuc.chromium.yok || sonuc.chromium.bozuk) { console.log("ÖLÇÜM EKSİK: " + sonuc.cikti.join(" | ") + (ps.stderr ? " | " + ps.stderr.slice(0, 300) : "")); return 2; }
  if (dis.length) { console.log(`DIŞ HEDEF VAR (${dis.length}):\n  ` + dis.join("\n  ")); return 1; }
  console.log("SONUÇ: dış hedef yok (sadece bu bilgisayar ve ev ağı).");
  return 0;
}

calis().then((k) => process.exit(k), (h) => { console.error("ag-olcumu hata: " + (h && h.stack || h)); process.exit(2); });
