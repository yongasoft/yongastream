// Güvenlik denetimi, ağ parçası (kart YD Parça A): sunucu sertifikası sadece CA'nın izin verdiği ev ağı adreslerini taşır, VPN kartı
// (100.x, 26.x, 169.254.x, genel IP) sertifikayı bozmaz; eski bozuk sertifika kendiliğinden yenilenir, CA aynı kalır; telefona verilen
// adresin sırası; dolu kapıda programın nedeni söylemesi. Programın kendi kodu ayrı süreçte, geçici klasörde çalışır; gerçek ağ ayarına,
// açık programa dokunulmaz. Tek başına: node araclar/guvenlik-ag.mjs (guvenlik-denetim.mjs de çağırır).
import fs from "node:fs";
import os from "node:os";
import net from "node:net";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUNUCU = path.join(KOK, "sunucu");
const url = (ad) => JSON.stringify(pathToFileURL(path.join(SUNUCU, ad)).href);
const EV = "192.168.1.5", DISARI = ["100.101.1.2", "26.10.20.30", "25.1.2.3", "169.254.7.7", "84.20.30.40"];

// Kodu düz Node ile ayrı süreçte çalıştırır; kodun döndürdüğü değer (JSON) gelir
function calistir(veri, kod, ekEnv = {}) {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `const deger = await (async () => {${kod}})(); process.stdout.write("CIKTI" + JSON.stringify(deger), () => process.exit(0));`],
    { cwd: SUNUCU, encoding: "utf8", windowsHide: true, timeout: 60000, env: { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1", ELECTRON_RUN_AS_NODE: "", ...ekEnv } });
  const m = /CIKTI(.*)$/s.exec(r.stdout || "");
  if (!m) throw new Error((r.stderr || r.stdout || "çıktı yok").slice(-600));
  return JSON.parse(m[1]);
}
// Telefon gibi: CA'ya güvenen istemci, sunucunun verdiği sertifika (S.key / S.cert) ve bağlandığı ev ağı adresinin kimlik denetimi
const TLS_DENE = `
  const tls = await import("node:tls"), crypto = await import("node:crypto"), fs = await import("node:fs");
  const { sertifikaHazirla } = await import(${url("sertifika.js")});
  const baglan = (S, ip) => new Promise((coz) => {
    const srv = tls.createServer({ key: S.key, cert: S.cert }, (c) => c.end()); srv.on("tlsClientError", () => {});
    srv.listen(0, "127.0.0.1", () => {
      const bit = (v) => { srv.close(); coz(v); };
      const c = tls.connect({ host: "127.0.0.1", port: srv.address().port, ca: S.caPem, checkServerIdentity: (_a, s) => tls.checkServerIdentity(ip, s) }, () => { c.end(); bit("kabul"); });
      c.on("error", (h) => bit(h.code || h.message));
    });
  });
  const adlar = (S) => new crypto.X509Certificate(S.cert).subjectAltName;
  const V = process.env.YONGA_VERI;`;

function sertifikaDenemeleri({ sonuc }, tmp) {
  const yeni = calistir(path.join(tmp, "yeni"), `${TLS_DENE} fs.mkdirSync(V, { recursive: true });
    const tek = await baglan(sertifikaHazirla(V, ["${EV}"]), "${EV}"), S = sertifikaHazirla(V, ${JSON.stringify([EV, ...DISARI])});
    return { tek, hepsi: await baglan(S, "${EV}"), adlar: adlar(S) };`);
  sonuc("Karşı örnek: sadece ev ağı adresiyle sertifika kabul ediliyor", yeni.tek === "kabul", yeni.tek);
  sonuc("VPN / 169.254 / genel adresli kart varken de telefon sertifikayı kabul ediyor", yeni.hepsi === "kabul", yeni.hepsi + " · " + yeni.adlar);
  const eski = calistir(path.join(tmp, "eski"), `${TLS_DENE} fs.mkdirSync(V, { recursive: true });
    const { sertifikaUret, ecAnahtar, AD } = await import(${url("x509.js")});
    const iz = (S) => new crypto.X509Certificate(S.caPem).fingerprint256;
    const ilk = sertifikaHazirla(V, ["${EV}"]), k = ecAnahtar();
    // Eski sürümün ürettiği bozuk sertifika: aynı CA'dan, VPN adresi de içinde
    fs.writeFileSync(V + "/sunucu.crt", sertifikaUret({ konu: [[AD.cn, "yongastream"]], yayinciPem: ilk.caPem, acik: k.publicKey,
      imzalayan: crypto.createPrivateKey(fs.readFileSync(V + "/ca.key", "utf8")), gun: 365, adlar: { dns: ["localhost"], ip: ["127.0.0.1", "${EV}", "100.101.1.2"] } }));
    fs.writeFileSync(V + "/sunucu.key", k.privateKey.export({ type: "pkcs8", format: "pem" }));
    const bozuk = await baglan({ key: fs.readFileSync(V + "/sunucu.key"), cert: fs.readFileSync(V + "/sunucu.crt", "utf8") + ilk.caPem, caPem: ilk.caPem }, "${EV}");
    const S = sertifikaHazirla(V, ["${EV}", "100.101.1.2"]), S2 = sertifikaHazirla(V, ["${EV}", "100.101.1.2"]);
    return { bozuk, sonra: await baglan(S, "${EV}"), caAyni: iz(ilk) === iz(S), yaprakKalici: S.cert === S2.cert, adlar: adlar(S) };`);
  sonuc("Karşı örnek: eski sürümün VPN adresli sertifikası gerçekten reddediliyor", eski.bozuk !== "kabul", eski.bozuk);
  sonuc("Eski kurulumdaki bozuk sertifika açılışta kendiliğinden yenileniyor, telefon kabul ediyor", eski.sonra === "kabul", eski.sonra + " · " + eski.adlar);
  sonuc("Yenilemede CA değişmiyor (telefonlara yeniden sertifika yüklenmez)", eski.caAyni);
  sonuc("Sağlam sertifika her açılışta yeniden üretilmiyor", eski.yaprakKalici);
}

// Sahte ağ kartlarıyla telefona (QR) verilecek adresin sırası
function siraDenemeleri({ sonuc }, tmp) {
  const k = (address, netmask = "255.255.255.0", mac = "a4:bb:6d:00:00:01") => ({ family: "IPv4", internal: false, address, netmask, mac });
  const durumlar = [
    ["VPN ve 169.254 kartları QR'a girmiyor", { Tailscale: [k("100.101.1.2", "255.255.255.255")], Radmin: [k("26.1.1.1", "255.0.0.0")], Ethernet: [k("169.254.7.7", "255.255.0.0")], "Wi-Fi": [k(EV)] }, ["192.168.1.1"], [EV]],
    ["Windows mobil erişim noktası (192.168.137.1) sonda", { "Yerel Ağ Bağlantısı* 2": [k("192.168.137.1")], "Wi-Fi": [k("10.0.0.5")] }, [], ["10.0.0.5", "192.168.137.1"]],
    ["Ağ geçidi olan kart önde (192.168'li sanal ağ öne geçmiyor)", { "Ethernet 5": [k("192.168.56.1")], Ethernet: [k("10.1.2.3")] }, ["10.1.2.1"], ["10.1.2.3", "192.168.56.1"]],
    ["Tünel kartı (10.x, tek adreslik ağ) ağ geçidi olsa da sonda", { yol: [k("10.8.0.2", "255.255.255.255", "00:00:00:00:00:00")], "Wi-Fi": [k("172.20.10.4", "255.255.255.240")] }, ["10.8.0.2"], ["172.20.10.4", "10.8.0.2"]],
    ["Ağ geçidi okunamazsa 192.168 önde (eski davranış)", { A: [k("10.0.0.9")], B: [k("192.168.0.9")] }, [], ["192.168.0.9", "10.0.0.9"]],
    ["Hyper-V iç ağı yok sayılıyor, dış ağa bağlı köprüsü kullanılıyor", { "vEthernet (Default Switch)": [k("172.22.0.1", "255.255.240.0")], "vEthernet (Dis)": [k("192.168.1.8")] }, ["192.168.1.1"], ["192.168.1.8"]],
  ];
  let cikan;
  try { cikan = calistir(path.join(tmp, "sira"), `const { agAdresleri } = await import(${url("ag.js")}); return ${JSON.stringify(durumlar.map((d) => [d[1], d[2]]))}.map(([a, g]) => agAdresleri(a, g));`); }
  catch (h) { return sonuc("Telefona verilen adresin sırası", false, h.message.slice(0, 200)); }
  durumlar.forEach((d, i) => sonuc("Adres: " + d[0], JSON.stringify(cikan[i]) === JSON.stringify(d[3]), JSON.stringify(cikan[i])));
}

// Program açıkken ağ değişir (A6). Önce sertifika parçası (geçiş sürerken de), sonra bütün sunucu: sahte ağ kartıyla açılır, kart değişir,
// program yeniden açılmadan yeni adres kabul edilir, bilgisayar penceresine yeni adres gider.
const EV2 = "10.0.0.7";
function agDegisimDenemeleri({ sonuc }, tmp) {
  const a = calistir(path.join(tmp, "degisim"), `${TLS_DENE} fs.mkdirSync(V, { recursive: true });
    const { sertifikaUret, ecAnahtar, AD } = await import(${url("x509.js")});
    const S = sertifikaHazirla(V, ["${EV}"]), ca = S.caPem, ilk = S.cert; let haber = 0; S.degisince(() => haber++);
    const ayni = S.adresleriYenile(["${EV}"]), bos = S.adresleriYenile([]), disari = S.adresleriYenile(["${EV}", "100.101.1.2"]), kalan = S.cert === ilk && haber === 0;
    const degisti = S.adresleriYenile(["${EV2}"]);
    const r = { ayni, bos, disari, kalan, degisti, haber, caAyni: S.caPem === ca, yeni: await baglan(S, "${EV2}"), diskte: sertifikaHazirla(V, ["${EV2}"]).cert === S.cert };
    // Geçiş sürerken: bitimine az kalmış CA
    const G = V + "/gecis"; fs.mkdirSync(G); const k = ecAnahtar(), ad = [[AD.cn, "eski"]];
    fs.writeFileSync(G + "/ca.crt", sertifikaUret({ konu: ad, acik: k.publicKey, imzalayan: k.privateKey, gun: 60, ca: true }));
    fs.writeFileSync(G + "/ca.key", k.privateKey.export({ type: "pkcs8", format: "pem" }));
    const T = sertifikaHazirla(G, ["${EV}"]), izler = [T.aktifIz, T.gecis && T.gecis.iz];
    T.adresleriYenile(["${EV2}"]);
    r.gecis = { var: !!T.gecis, izAyni: izler[0] === T.aktifIz && izler[1] === T.gecis.iz, asil: await baglan(T, "${EV2}"), yeni: await baglan(T.gecis, "${EV2}") };
    T.gecisiBitir(); r.gecis.bitti = [T.aktifIz === izler[1], await baglan(T, "${EV2}")];
    T.adresleriYenile(["${EV}"]); r.gecis.sonra = [T.aktifIz === izler[1], T.gecis === null, await baglan(T, "${EV}")];
    return r;`);
  sonuc("Ağ değişimi: adres aynıyken, ağ yokken ve VPN açılınca sertifika üretilmiyor", !a.ayni && !a.bos && !a.disari && a.kalan, JSON.stringify(a));
  sonuc("Ağ değişimi: yeni adres için sertifika yenileniyor, CA aynı", a.degisti && a.haber === 1 && a.caAyni && a.yeni === "kabul" && a.diskte, JSON.stringify(a));
  const g = a.gecis;
  sonuc("Ağ değişimi: sertifika geçişi sürerken iki sertifika da yenileniyor, geçiş bozulmuyor", g.var && g.izAyni && g.asil === "kabul" && g.yeni === "kabul" && g.bitti[0] && g.bitti[1] === "kabul" && g.sonra.join() === "true,true,kabul", JSON.stringify(g));
}
function agDegisimSunucu({ sonuc }, tmp) {
  const P = Number(process.env.YONGA_DENEME_PORT) || 18787, veri = path.join(tmp, "degisim-sunucu"), YEREL = "a".repeat(64);
  fs.mkdirSync(veri, { recursive: true });
  fs.writeFileSync(path.join(veri, "ayar.json"), JSON.stringify({ port: P, httpsPort: P + 1, obsOtomatik: false, obsAdres: "ws://127.0.0.1:1", obsSifre: "", obsBirlikteAc: false }));
  const r = calistir(veri, `const os = (await import("node:os")).default, tls = await import("node:tls"), fs = await import("node:fs"), { WebSocket } = await import("ws");
    const uyu = (ms) => new Promise((c) => setTimeout(c, ms)), V = process.env.YONGA_VERI;
    let adres = "${EV}"; os.networkInterfaces = () => ({ "Wi-Fi": [{ family: "IPv4", internal: false, address: adres, netmask: "255.255.255.0", mac: "a4:bb:6d:00:00:01" }] });
    await (await import(${url("sunucu.js")})).hazir;
    const ca = fs.readFileSync(V + "/ca.crt", "utf8");
    const baglan = (ip, tut) => new Promise((coz) => { const c = tls.connect({ host: "127.0.0.1", port: ${P + 1}, ca, checkServerIdentity: (_a, s) => tls.checkServerIdentity(ip, s) }, () => { if (tut) coz(c); else { c.destroy(); coz("kabul"); } }); c.on("error", (h) => coz(h.code || h.message)); });
    const ws = new WebSocket("ws://localhost:${P}/ws", { origin: "http://localhost:${P}" }), gelen = []; ws.on("message", (m) => { const x = JSON.parse(m); if (x.tip === "agDurumu") gelen.push(x.adres); });
    await new Promise((c, h) => { ws.on("open", c); ws.on("error", h); }); ws.send(JSON.stringify({ tip: "merhaba", yerel: "${YEREL}" }));
    const acik = await baglan("${EV}", true); let koptu = false; acik.on("close", () => { koptu = true; });
    const once = await baglan("${EV2}"); adres = "${EV2}";
    let sonra = ""; for (let i = 0; i < 30 && sonra !== "kabul"; i++) { await uyu(500); sonra = await baglan("${EV2}"); }
    await uyu(300);
    return { once, sonra, koptu, caAyni: ca === fs.readFileSync(V + "/ca.crt", "utf8"), gelen };`, { YONGA_YEREL: YEREL });
  sonuc("Ağ değişimi: program yeniden açılmadan telefon yeni adresten kabul ediyor, CA aynı", r.once !== "kabul" && r.sonra === "kabul" && r.caAyni, JSON.stringify(r));
  sonuc("Ağ değişimi: açık bağlantı kopmuyor, bilgisayar penceresine yeni adres gidiyor", !r.koptu && r.gelen.at(-1) === EV2, JSON.stringify(r));
}

// Dolu kapı: deneme kapılarından biri başka bir dinleyicideyken kopya sunucu Electron'un içinde açılır (pencere yok); hazır sayılmamalı,
// nedeni (hangi kapı) kullanıcının diline çevrilebilir anahtarla gelmeli. Nedenin pencerede görünmesi: kullanilamaz-pencere.cjs.
async function kapiDenemeleri({ sonuc }, tmp) {
  const exe = path.join(KOK, "node_modules", "electron", "dist", process.platform === "win32" ? "electron.exe" : "electron");
  if (!fs.existsSync(exe)) return sonuc("Dolu kapı", null, "Electron yok, atlandı");
  const P = Number(process.env.YONGA_DENEME_PORT) || 18787;
  for (const [ad, dolu] of [["kurulum kapısı", P], ["şifreli kapı", P + 1]]) {
    const veri = path.join(tmp, "kapi-" + dolu), tutan = net.createServer();
    fs.mkdirSync(veri, { recursive: true });
    fs.writeFileSync(path.join(veri, "ayar.json"), JSON.stringify({ port: P, httpsPort: P + 1, obsOtomatik: false, obsAdres: "ws://127.0.0.1:1", obsSifre: "", obsBirlikteAc: false }));
    await new Promise((c, r) => tutan.once("error", r).listen(dolu, "0.0.0.0", c));
    try {
      const env = { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1", ELECTRON_PROFIL: path.join(veri, "profil") };
      delete env.ELECTRON_RUN_AS_NODE;
      // Sunucu hazır sayılırsa süreç kendi kapanmaz: süre dolunca biter
      const r = spawnSync(exe, [path.join(KOK, "araclar", "electron-sunucu.cjs")], { env, encoding: "utf8", windowsHide: true, timeout: 15000 });
      const c = String(r.stdout || ""), m = /KAPI (\{.*\})/.exec(c), k = m ? JSON.parse(m[1]) : {};
      sonuc(`Dolu ${ad}: program açılmış sayılmıyor, nedeni kapının numarasıyla geliyor`, !/HAZIR/.test(c) && k.anahtar === "masaustu.kullanilamaz.kapiDolu" && k.deger && k.deger.kapi === dolu,
        (/HAZIR/.test(c) ? "açılmış sayıldı; " : "") + (m ? m[1] : (/HATA[^\n]*/.exec(c) || ["neden yok"])[0]).slice(0, 200));
    } finally { await new Promise((c) => tutan.close(c)); }
  }
}

export async function agDenemeleri({ sonuc, baslik }) {
  baslik("Ağ ve telefon bağlantısı (kart YD Parça A)");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-ag-"));
  try {
    for (const f of [sertifikaDenemeleri, siraDenemeleri, agDegisimDenemeleri, agDegisimSunucu, kapiDenemeleri]) { try { await f({ sonuc }, tmp); } catch (h) { sonuc("Deneme yarıda kaldı: " + f.name, false, h && h.message); } }
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Windows tutuyorsa kalsın */ } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0;
  await agDenemeleri({ baslik: (b) => console.log(b), sonuc: (ad, ok, bilgi) => { if (ok === false) kaldi++; console.log(`  ${ok ? "GEÇTİ" : ok === null ? "atlandı" : "KALDI"} ${ad}${!ok && bilgi ? "  (" + bilgi + ")" : ""}`); } });
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nHepsi GEÇTİ"); process.exitCode = kaldi ? 1 : 0;
}
