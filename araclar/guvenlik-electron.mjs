// guvenlik-denetim'in 9. bölümü: kopya sunucu Electron'un İÇİNDE (programın gerçekte çalıştığı yer: Electron'un Node'u, BoringSSL,
// Windows şifreli saklama). Düz Node ile çalışan diğer bölümler bunları göremez. V kartı ("2040"):
//   - TLS: sadece 1.3; anahtar değişimi X25519MLKEM768 (destekleyen istemcide), klasik istemci X25519 ile bağlanır; sunucunun
//     Cihazlar'da gösterdiği grup istemcinin gerçekte kullandığıyla aynı; sertifika ECDSA P-384 + SHA-384, CA ad kısıtlı.
//   - Şifreli saklama: OBS şifresi ve sertifika anahtarları yonga-sir:2 (AES-256-GCM), düz yazı yok; cihaz anahtarı dosyada yok
//     (SHA-512 özeti var); yedekte şifre, anahtar, özet, sertifika yok.
//   - Eşleştirme: kod tek kullanımlık; kod ve QR adresi kayda ve veri klasörüne yazılmıyor.
//   - Sertifika geçişi: eski (RSA) CA'lı kurulumda eski cihaz kopmadan bağlanır, yeni sertifikayı kanıtlar, geçiş biter.
//   - Ekran görüntüsü (Z7 E): sadece programın kendi penceresi, sabit klasöre; başka yerden gelen istek red; junction klasöre yazılmaz; yedeğe girmez.
// Kullanıcının verisine ve Electron profiline dokunulmaz: geçici veri klasörü ve geçici profil, portlar 18787/18788, YONGA_KURU=1.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import https from "node:https";
import http from "node:http";
import { pathToFileURL } from "node:url";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import WebSocket from "ws";

const PORT = Number(process.env.YONGA_DENEME_PORT) || 18787, HPORT = PORT + 1; // YONGA_DENEME_PORT: 18787 başka oturumdaysa ayrı çift
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

export async function electronDenemeleri({ KOK, sonuc, baslik }) {
  baslik("9. Electron içinde: TLS, şifreli saklama, yedek, sertifika geçişi (V)");
  await tlsDavranis(KOK, sonuc);
  let electron;
  try { electron = (await import("electron")).default; } catch { return sonuc("Electron bulunamadı", null, "atlandı"); }
  const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-guvenlik-e-"));
  const YEREL = crypto.randomBytes(32).toString("hex");
  let p = null;
  async function ac(veri) {
    const env = { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1", YONGA_YEREL: YEREL, ELECTRON_PROFIL: path.join(GECICI, "profil"), ELECTRON_KAPAT: path.join(GECICI, "kapat") };
    delete env.ELECTRON_RUN_AS_NODE; delete env.OBS_SIFRE;
    fs.rmSync(env.ELECTRON_KAPAT, { force: true });
    p = spawn(electron, [path.join(KOK, "araclar", "electron-sunucu.cjs")], { cwd: path.join(KOK, "sunucu"), env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    p.cikti = ""; p.stdout.on("data", (d) => { p.cikti += d; }); p.stderr.on("data", (d) => { p.cikti += d; });
    for (let i = 0; i < 150 && !/HAZIR|HATA/.test(p.cikti) && p.exitCode === null; i++) await bekle(200);
    await bekle(300);
    return /HAZIR/.test(p.cikti) ? JSON.parse(p.cikti.match(/HAZIR (.*)/)[1]) : null;
  }
  async function kapat() {
    if (!p) return;
    fs.writeFileSync(path.join(GECICI, "kapat"), "1"); // düzgün kapanış: Electron şifreleme anahtarını profile yazar
    for (let i = 0; i < 80 && p.exitCode === null; i++) await bekle(100);
    if (p.exitCode === null) p.kill();
    for (let i = 0; i < 30 && p.exitCode === null; i++) await bekle(100);
    p = null; await bekle(300);
  }
  const veriKlasoru = (ad, ayarEk = {}) => {
    const v = path.join(GECICI, ad); fs.mkdirSync(v);
    fs.writeFileSync(path.join(v, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HPORT, obsOtomatik: false, obsAdres: "ws://127.0.0.1:1", obsBirlikteAc: false, ...ayarEk }));
    fs.writeFileSync(path.join(v, "coklu-yayin.json"), JSON.stringify({ acik: false, adres: "", port: 18790 })); // çoklu yayın (U): deneme kapısı
    return v;
  };
  const oku = (v, a) => { try { return fs.readFileSync(path.join(v, a), "utf8"); } catch { return ""; } };
  const tur = (pem) => { const c = new crypto.X509Certificate(pem), d = c.publicKey.asymmetricKeyDetails; return c.publicKey.asymmetricKeyType + "-" + (d.namedCurve || d.modulusLength); };
  function tlsBaglan(port, ca, ek = {}) {
    return new Promise((r) => {
      const c = tls.connect({ host: "127.0.0.1", port, ca, ...ek }, () => {
        r({ ok: true, surum: c.getProtocol(), takim: c.getCipher().standardName, grup: c.getEphemeralKeyInfo().name, yaprak: c.getPeerX509Certificate() }); c.end();
      });
      c.on("error", (h) => r({ ok: false, hata: h.code || h.message.slice(0, 80) }));
      c.setTimeout(4000, () => { c.destroy(); r({ ok: false, hata: "zaman aşımı" }); });
    });
  }
  function ws(url, o = {}) {
    const s = new WebSocket(url, { origin: url.replace(/^ws/, "http").replace(/\/ws$/, ""), handshakeTimeout: 4000, ...o });
    const c = { s, gelen: [], bekleyen: [] };
    s.on("message", (d) => { let m; try { m = JSON.parse(d); } catch { return; } c.gelen.push(m); c.bekleyen = c.bekleyen.filter((b) => (b.f(m) ? (clearTimeout(b.z), b.coz(m), false) : true)); });
    s.on("error", () => {});
    c.acik = new Promise((coz) => { s.once("open", () => coz(true)); s.once("close", () => coz(false)); s.once("error", () => coz(false)); });
    c.gonder = (m) => s.readyState === 1 && s.send(JSON.stringify(m));
    c.bekle = (f, ms = 2000) => new Promise((coz) => { const o2 = c.gelen.find(f); if (o2) return coz(o2); const b = { f, coz, z: setTimeout(() => { c.bekleyen = c.bekleyen.filter((x) => x !== b); coz(null); }, ms) }; c.bekleyen.push(b); });
    c.kapat = () => { try { s.terminate(); } catch { /* önemsiz */ } };
    return c;
  }
  const yerelAc = async () => { const c = ws(`ws://127.0.0.1:${PORT}/ws`); await c.acik; c.gonder({ tip: "merhaba", yerel: YEREL }); await c.bekle((m) => m.tip === "hosgeldin"); return c; };
  const istek = (port, yol, ca) => new Promise((r) => { const i = https.request({ host: "127.0.0.1", port, path: yol, ca }, (y) => { y.resume(); r(y.statusCode); }); i.on("error", (h) => r(h.code || "hata")); i.end(); });
  const istemciler = [];
  const httpDurum = (port, yol) => new Promise((r) => { http.get({ host: "127.0.0.1", port, path: yol }, (y) => { y.resume(); r(y.statusCode); }).on("error", () => r(0)); });
  const httpsGovde = (port, yol, ca) => new Promise((r) => {
    https.get({ host: "127.0.0.1", port, path: yol, ca }, (y) => { const p2 = []; y.on("data", (d) => p2.push(d)); y.on("end", () => r({ kod: y.statusCode, govde: Buffer.concat(p2) })); })
      .on("error", (h) => r({ kod: h.code || 0, govde: Buffer.alloc(0) }));
  });

  const { sertifikaUret, AD } = await import(pathToFileURL(path.join(KOK, "sunucu", "x509.js")).href);
  try {
    // ---------- A. Yeni kurulum ----------
    const V1 = veriKlasoru("yeni", { obsSifre: "Denetim-OBS-sifresi-42" });
    const surum = await ac(V1);
    if (!surum) return sonuc("Kopya sunucu Electron içinde açıldı", false, p && p.cikti.slice(-800));
    sonuc("Kopya sunucu Electron içinde açıldı", true, `Electron ${surum.electron}, Node ${surum.node}, TLS: ${surum.openssl === "0.0.0" ? "BoringSSL" : "OpenSSL " + surum.openssl}`);
    const ca = oku(V1, "ca.crt");
    sonuc("Yeni kurulum: yerel CA ECDSA P-384 + SHA-384", tur(ca) === "ec-secp384r1" && /ecdsa-with-SHA384|1\.2\.840\.10045\.4\.3\.3/.test(caImza(ca)), tur(ca) + " " + caImza(ca));
    sonuc("CA ad kısıtı (sadece ev ağı) duruyor ve kritik", adKisitiVar(ca));
    const pq = await tlsBaglan(HPORT, ca, { ecdhCurve: "X25519MLKEM768:X25519" });
    sonuc("TLS 1.3 + X25519MLKEM768 (kuantum sonrası karma) ile bağlanılıyor", pq.ok && pq.surum === "TLSv1.3" && pq.grup === "X25519MLKEM768", JSON.stringify({ ...pq, yaprak: undefined }));
    sonuc("Sunucu sertifikası ECDSA P-384, CA ile doğrulanıyor, ömrü ≤ 1 yıl", pq.ok && tur(pq.yaprak.toString()) === "ec-secp384r1" &&
      (new Date(pq.yaprak.validTo) - Date.now()) / 864e5 <= 366, pq.ok ? tur(pq.yaprak.toString()) + ", " + pq.yaprak.validTo : "");
    const kl = await tlsBaglan(HPORT, ca, { ecdhCurve: "X25519" });
    sonuc("Klasik istemci (X25519) kopmadan bağlanıyor", kl.ok && kl.grup === "X25519", JSON.stringify({ ...kl, yaprak: undefined }));
    const t12 = await tlsBaglan(HPORT, ca, { maxVersion: "TLSv1.2" });
    sonuc("TLS 1.2 ve altı reddedilir", !t12.ok, t12.hata || "bağlandı");
    // Şifre takımı: hedef AES-256-GCM ya da ChaCha20-Poly1305. AES-128-GCM GEÇTİ sayılmaz; çıkarsa ayrı, görünür "bilinen sınır" satırı
    const guclu = ["TLS_AES_256_GCM_SHA384", "TLS_CHACHA20_POLY1305_SHA256"];
    sonuc("Şifre takımı AES-256-GCM ya da ChaCha20-Poly1305 (istemci varsayılanı)", pq.ok && guclu.includes(pq.takim), pq.takim);
    const c128 = await tlsBaglan(HPORT, ca, { ciphers: "TLS_AES_128_GCM_SHA256:TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256" });
    if (c128.ok && c128.takim === "TLS_AES_128_GCM_SHA256") {
      sonuc("BİLİNEN SINIR: AES-128-GCM'yi önce isteyen istemcide (Chrome telefonlar gibi) Electron'un BoringSSL'i AES-128-GCM seçer; sunucudan değiştirilemez (GUVENLIK.md §9)", null, c128.takim);
    } else sonuc("AES-128-GCM'yi önce isteyen istemcide de 256 bit takım seçiliyor", c128.ok && guclu.includes(c128.takim), c128.takim || c128.hata);
    const sadece128 = await tlsBaglan(HPORT, ca, { ciphers: "TLS_AES_128_GCM_SHA256" });
    if (sadece128.ok) sonuc("BİLİNEN SINIR: sadece AES-128-GCM bilen istemci de bağlanır (BoringSSL TLS 1.3 takım listesi kısıtlanamaz)", null, sadece128.takim);
    else sonuc("Sadece AES-128-GCM bilen istemci reddedilir", true);

    // Eşleştirme (şifreli) ve canlı bağlantı bilgisi
    const yer = await yerelAc(); istemciler.push(yer);
    yer.gonder({ tip: "eslestirmeAdresi" });
    const ad = await yer.bekle((m) => m.tip === "eslestirmeAdresi");
    const kod = ad && /eslestir=([A-Z0-9]+)/.exec(ad.adres || "");
    const tel = ws(`wss://127.0.0.1:${HPORT}/ws`, { ca }); istemciler.push(tel); await tel.acik;
    tel.gonder({ tip: "eslestir", kod: kod && kod[1], ad: "Denetim telefonu" });
    const onay = await yer.bekle((m) => m.tip === "eslesmeOnay");
    if (onay) yer.gonder({ tip: "eslesmeKarar", no: onay.no, izin: true, rol: "normal" });
    const an = await tel.bekle((m) => m.tip === "anahtar");
    sonuc("Şifreli bağlantıyla eşleşildi", !!an);
    const tel2 = ws(`wss://127.0.0.1:${HPORT}/ws`, { ca }); istemciler.push(tel2); await tel2.acik;
    tel2.gonder({ tip: "eslestir", kod: kod && kod[1], ad: "İkinci deneme" });
    const red = await tel2.bekle((m) => m.tip === "red" || m.tip === "eslesmeBekliyor");
    sonuc("Eşleştirme kodu tek kullanımlık (ikinci kullanım reddedilir)", !!red && red.tip === "red");
    await bekle(300);
    yer.gelen.length = 0; yer.gonder({ tip: "cihazListesi" });
    const liste = await yer.bekle((m) => m.tip === "cihazListesi");
    const bilgi = liste && liste.liste.find((c) => c.bagli && c.tls);
    sonuc("Cihazlar listesinde canlı bağlantı bilgisi (sunucunun gördüğü değerler)", !!bilgi && bilgi.tls.surum === "TLSv1.3" && bilgi.tls.grup === "X25519MLKEM768" && !!bilgi.tls.takim,
      bilgi ? JSON.stringify(bilgi.tls) : "yok");
    sonuc("Bağlantı güvenliği satırı: sertifika türü ve parmak izi", !!liste && !!liste.sertifika && liste.sertifika.sunucu === "ECDSA P-384 + SHA-384" && /^[0-9A-F:]{95}$/.test(liste.sertifika.parmakIzi || ""));
    // Sunucunun bulduğu grup, istemcinin gerçekte kullandığıyla aynı mı (farklı istemci tercihleri)
    const farklar = [];
    for (const g of ["X25519:X25519MLKEM768", "P-384:X25519", "P-256", "X25519MLKEM768"]) {
      const c = ws(`wss://127.0.0.1:${HPORT}/ws`, { ca, ecdhCurve: g }); istemciler.push(c);
      if (!(await c.acik)) { farklar.push(g + ": bağlanamadı"); continue; }
      const gercek = c.s._socket && c.s._socket.getEphemeralKeyInfo ? c.s._socket.getEphemeralKeyInfo().name : "?";
      c.gonder({ tip: "merhaba", anahtar: an && an.anahtar }); await c.bekle((m) => m.tip === "hosgeldin");
      await bekle(150); yer.gelen.length = 0; yer.gonder({ tip: "cihazListesi" });
      const l = await yer.bekle((m) => m.tip === "cihazListesi");
      const gorulen = l && l.liste.find((x) => x.bagli && x.tls) ? l.liste.find((x) => x.bagli && x.tls).tls.grup : "";
      const ad2 = { secp384r1: "P-384", prime256v1: "P-256" }[gercek] || gercek;
      if (ad2 !== gorulen) farklar.push(`${g}: istemci ${ad2}, ekranda ${gorulen}`);
      c.kapat(); await bekle(150);
    }
    sonuc("Ekrandaki anahtar değişimi grubu istemcinin gerçek grubuyla aynı (4 istemci tercihi)", !farklar.length, farklar.join("; "));

    // Saklanan sırlar
    const ayar = JSON.parse(oku(V1, "ayar.json"));
    sonuc("OBS şifresi diskte AES-256-GCM (yonga-sir:2), düz yazı yok", String(ayar.obsSifre).startsWith("yonga-sir:2:") && !oku(V1, "ayar.json").includes("Denetim-OBS-sifresi-42"));
    sonuc("Sertifika anahtarları diskte yonga-sir:2", ["ca.key", "sunucu.key"].every((a) => oku(V1, a).startsWith("yonga-sir:2:") && !oku(V1, a).includes("PRIVATE KEY")));
    const cih = JSON.parse(oku(V1, "cihazlar.json") || "{}").cihazlar || [];
    sonuc("cihazlar.json'da anahtarın kendisi yok, SHA-512 özeti var", cih.length === 1 && /^[0-9a-f]{128}$/.test(cih[0].ozet) && !oku(V1, "cihazlar.json").includes(an ? an.anahtar : "§"));
    // Güvenlik raporu (V §8): sadece bilgisayar; ölçülen bağlantı; sır, kod, IP, cihaz adı yok
    tel.gelen.length = 0; tel.gonder({ tip: "guvenlikRaporu", istek: 8 });
    const grRed = await tel.bekle((m) => m.tip === "guvenlikRaporu", 4000);
    sonuc("Telefondan güvenlik raporu istenemiyor (sadece bilgisayar)", !!grRed && grRed.ok === false);
    yer.gelen.length = 0; yer.gonder({ tip: "eslestirmeAdresi" });
    const ad2 = await yer.bekle((m) => m.tip === "eslestirmeAdresi");
    const kod2 = ad2 && /eslestir=([A-Z0-9]+)/.exec(ad2.adres || "");
    yer.gelen.length = 0; yer.gonder({ tip: "guvenlikRaporu", istek: 7 });
    const gr = await yer.bekle((m) => m.tip === "guvenlikRaporu", 15000);
    const rm = (gr && gr.metin) || "";
    sonuc("Güvenlik raporu: kendi şifreli adresine bağlanıp ölçtü (TLS 1.3 + X25519MLKEM768), denetimlerde hata yok",
      !!gr && gr.ok && /\[✓\][^\r\n]*TLS 1\.3[^\r\n]*X25519MLKEM768/.test(rm) && !/\[✗\]/.test(rm) && /\d{8}-\d{6}\.txt$/.test(gr.ad || ""),
      rm.split("\r\n").filter((l) => /^\[(!|✗)\]/.test(l)).join(" | ") || (gr && gr.hata) || "cevap yok");
    const raporYasak = [["OBS şifresi", "Denetim-OBS-sifresi-42"], ["cihaz anahtarı", an && an.anahtar], ["anahtar özeti", cih[0] && cih[0].ozet],
      ["eşleştirme kodu", kod && kod[1]], ["yeni eşleştirme kodu", kod2 && kod2[1]], ["yerel belirteç", YEREL],
      ["özel anahtar", "PRIVATE KEY"], ["sertifika", "BEGIN CERTIFICATE"], ["cihaz adı", "Denetim telefonu"]].filter(([, v]) => v && rm.includes(v)).map(([a]) => a);
    if (/\b\d{1,3}(\.\d{1,3}){3}\b/.test(rm)) raporYasak.push("IP adresi");
    if (/yonga-sir:\d:[A-Za-z0-9+/=]{8}/.test(rm)) raporYasak.push("şifreli değer");
    sonuc("Güvenlik raporunda şifre, anahtar, özet, eşleştirme kodu, IP adresi, cihaz adı yok", !!rm && !raporYasak.length, raporYasak.join(", "));
    // Bağlantı merkezi (X): jeton şifreli saklanır, telefona/kayda/yedeğe gitmez; telefondan girilemez (deneme kaynağının alanı)
    const JETON = "Denetim-baglanti-jetonu-77";
    yer.gelen.length = 0; tel.gelen.length = 0;
    yer.gonder({ tip: "baglantiSir", id: "deneme", alan: "jeton", deger: JETON, istek: 31 });
    const bs = await yer.bekle((m) => m.tip === "baglantiSonuc", 4000);
    const bgDosya = oku(V1, "baglanti-sirlari.json");
    sonuc("Bağlantı jetonu bilgisayardan kaydedildi, diskte yonga-sir:2, düz yazı yok", !!bs && bs.ok === true && /"jeton": ?"yonga-sir:2:/.test(bgDosya) && !bgDosya.includes(JETON), bs && bs.hata);
    const tl = await tel.bekle((m) => m.tip === "baglantilar" && m.liste.some((b) => b.id === "deneme" && b.sirVar), 4000);
    sonuc("Telefon sadece 'girildi' bilgisini aldı, jetonun kendisini ya da şifreli halini değil", !!tl && !tel.gelen.some((m) => JSON.stringify(m).includes(JETON) || JSON.stringify(m).includes("yonga-sir:")));
    tel.gelen.length = 0; tel.gonder({ tip: "baglantiSir", id: "deneme", alan: "jeton", deger: "telefondan", istek: 32 });
    const tr = await tel.bekle((m) => m.tip === "baglantiSonuc", 4000);
    sonuc("Telefondan bağlantı jetonu girilemez", !!tr && tr.ok === false && !oku(V1, "baglanti-sirlari.json").includes("telefondan"));
    // Çoklu yayın (U): platform yayın anahtarı şifreli saklanır; telefona, kayda, yedeğe gitmez; telefondan girilemez/silinemez
    const YAYIN = "Denetim-yayin-anahtari-55";
    yer.gelen.length = 0; tel.gelen.length = 0;
    yer.gonder({ tip: "cokluYayinHedef", adres: "rtmps://127.0.0.1:18791/app", anahtar: YAYIN, istek: 41 });
    const cy = await yer.bekle((m) => m.tip === "cokluYayinSonuc", 4000);
    // U 3. adım: ikinci platform (bölüm adsız adres); her platformun anahtarı ayrı şifreli
    const YAYIN2 = "Denetim-ikinci-yayin-anahtari-66";
    yer.gonder({ tip: "cokluYayinHedef", adres: "rtmps://127.0.0.1:18792/", anahtar: YAYIN2, istek: 46 });
    const cy2 = await yer.bekle((m) => m.tip === "cokluYayinSonuc" && m.istek === 46, 4000);
    const cyDosya = oku(V1, "coklu-yayin-sirlari.json");
    const cyHedef = (() => { try { return JSON.parse(cyDosya).hedef || {}; } catch { return {}; } })();
    sonuc("İki platformun yayın anahtarı bilgisayardan kaydedildi; her biri ayrı yonga-sir:2, düz yazı yok",
      !!cy && cy.ok === true && !!cy2 && cy2.ok === true && /^yonga-sir:2:/.test(cyHedef[cy.id] || "") && /^yonga-sir:2:/.test(cyHedef[cy2.id] || "") && cyHedef[cy.id] !== cyHedef[cy2.id]
      && !cyDosya.includes(YAYIN) && !cyDosya.includes(YAYIN2) && !oku(V1, "coklu-yayin.json").includes(YAYIN) && !oku(V1, "coklu-yayin.json").includes(YAYIN2), (cy && cy.hata) || (cy2 && cy2.hata));
    yer.gonder({ tip: "cokluYayinAc", acik: true, istek: 42 });
    const cyT = await tel.bekle((m) => m.tip === "cokluYayin" && m.hedefVar && m.acik, 4000);
    const yerM = await yer.bekle((m) => m.tip === "cokluYayin" && m.acik && m.obsAnahtar, 4000);
    const YEREL_A = yerM ? yerM.obsAnahtar : "§";
    sonuc("Telefon çoklu yayın durumunu aldı; yayın anahtarı, yerel anahtar, adres yolu ve şifreli hali gitmedi",
      !!cyT && !tel.gelen.some((m) => { const j = JSON.stringify(m); return j.includes(YAYIN) || j.includes(YAYIN2) || j.includes(YEREL_A) || j.includes("yonga-sir:") || j.includes("18791/app") || j.includes("18792/"); }));
    tel.gelen.length = 0;
    tel.gonder({ tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1:1/app", anahtar: "telefondan-anahtar", istek: 43 });
    const cyTr = await tel.bekle((m) => m.tip === "cokluYayinSonuc", 4000);
    tel.gonder({ tip: "cokluYayinHedefSil", id: cy && cy.id, istek: 44 });
    const cyTs = await tel.bekle((m) => m.tip === "cokluYayinSonuc" && m.istek === 44, 4000);
    tel.gonder({ tip: "cokluYayinHedef", id: cy && cy.id, adres: "rtmp://127.0.0.1:1/app", anahtar: "telefondan-anahtar", istek: 47 });
    const cyTd = await tel.bekle((m) => m.tip === "cokluYayinSonuc" && m.istek === 47, 4000);
    tel.gonder({ tip: "cokluYayinHedefAc", id: cy2 && cy2.id, acik: false, istek: 48 });
    const cyTa = await tel.bekle((m) => m.tip === "cokluYayinSonuc" && m.istek === 48, 4000);
    const cySon = oku(V1, "coklu-yayin-sirlari.json");
    sonuc("Telefondan platform eklenemez, değiştirilemez, kapatılamaz, silinemez; başka platformun anahtarı ezilemez",
      [cyTr, cyTs, cyTd, cyTa].every((x) => !!x && x.ok === false) && (() => { try { return JSON.stringify(JSON.parse(cySon).hedef) === JSON.stringify(cyHedef); } catch { return false; } })() && !cySon.includes("telefondan") && /"acik": ?true[^}]*\}\s*\]/.test(oku(V1, "coklu-yayin.json")));
    yer.gonder({ tip: "cokluYayinAc", acik: false, istek: 45 });
    await yer.bekle((m) => m.tip === "cokluYayinSonuc" && m.istek === 45, 4000);
    // Yedek
    yer.gelen.length = 0; yer.gonder({ tip: "yedekIndir" });
    const yd = await yer.bekle((m) => m.tip === "yedekDosya" || m.tip === "yedekSonuc", 5000);
    let ham = "";
    try { ham = zlib.gunzipSync(Buffer.from(yd.veri, "base64")).toString("utf8"); } catch { /* aşağıda kalır */ }
    const yasak = ["Denetim-OBS-sifresi-42", "yonga-sir:", "PRIVATE KEY", "BEGIN CERTIFICATE", an ? an.anahtar : "§", cih[0] ? cih[0].ozet : "§", "obsSifre", JETON, YAYIN, YEREL_A, "coklu-yayin-sirlari"].filter((s) => ham.includes(s));
    sonuc("Yedekte OBS şifresi, cihaz anahtarı/özeti, sertifika, bağlantı jetonu, yayın anahtarı ve yerel anahtar yok", !!ham && !yasak.length, ham ? yasak.join(", ") : "yedek alınamadı");
    const pk = ham ? JSON.parse(ham) : {};
    sonuc("Yedek bütünlük özeti SHA-512 (sürüm 3)", pk.surum >= 3 && /^[0-9a-f]{128}$/.test(pk.ozet || ""));
    // Kayıt ve veri klasörü: eşleştirme kodu, anahtar, şifre yok
    const kayit = oku(V1, "kayit.log"), dosyalar = fs.readdirSync(V1).map((a) => a + ":" + oku(V1, a)).join("\n");
    sonuc("Eşleştirme kodu ve QR adresi kayda ve veri klasörüne yazılmıyor", !!kod && !dosyalar.includes(kod[1]) && !kayit.includes("eslestir="));
    sonuc("Kayıtta anahtar, şifre, bağlantı jetonu ve yayın anahtarları yok", !kayit.includes(an ? an.anahtar : "§") && !kayit.includes("Denetim-OBS-sifresi-42") && !kayit.includes(JETON) && !kayit.includes(YAYIN) && !kayit.includes(YEREL_A));
    for (const c of istemciler.splice(0)) c.kapat();
    await kapat();

    // ---------- B. Eski kurulumdan geçiş (RSA CA, SHA-256 özetli cihaz) ----------
    const V2 = veriKlasoru("eski");
    const rsa = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const eskiCa = sertifikaUret({ konu: [[AD.cn, "yongastream yerel (eski)"], [AD.o, "yongastream"]], acik: rsa.publicKey, imzalayan: rsa.privateKey, gun: 1000, ca: true });
    fs.writeFileSync(path.join(V2, "ca.crt"), eskiCa);
    fs.writeFileSync(path.join(V2, "ca.key"), rsa.privateKey.export({ type: "pkcs1", format: "pem" }));
    const K = crypto.randomBytes(32).toString("base64url"), simdi = new Date().toISOString();
    fs.writeFileSync(path.join(V2, "cihazlar.json"), JSON.stringify({ cihazlar: [{ id: "eski1", ad: "Eski telefon", ozet: crypto.createHash("sha256").update(K).digest("hex"), eklendi: simdi, sonGorulme: simdi, rol: "normal" }] }));
    if (!(await ac(V2))) return sonuc("Eski kurulum verisiyle açıldı", false, p && p.cikti.slice(-800));
    const yeniCa = oku(V2, "ca-yeni.crt");
    sonuc("Eski kurulum: yeni CA (ECDSA P-384) hazırlandı, eski CA yerinde", !!yeniCa && tur(yeniCa) === "ec-secp384r1" && oku(V2, "ca.crt") === eskiCa);
    const e1 = await tlsBaglan(HPORT, eskiCa);
    sonuc("Eski CA'ya güvenen cihaz kopmadan bağlanıyor (sunucu anahtarı ECDSA P-384)", e1.ok && tur(e1.yaprak.toString()) === "ec-secp384r1", e1.hata || "");
    const t = ws(`wss://127.0.0.1:${HPORT}/ws`, { ca: eskiCa }); istemciler.push(t); await t.acik;
    t.gonder({ tip: "merhaba", anahtar: K });
    const hg = await t.bekle((m) => m.tip === "hosgeldin"), gm = await t.bekle((m) => m.tip === "sertifikaGecisi");
    sonuc("Eski özetli cihaz giriş yaptı, özeti SHA-512'ye çevrildi", !!hg && /^[0-9a-f]{128}$/.test(JSON.parse(oku(V2, "cihazlar.json")).cihazlar[0].ozet));
    sonuc("Cihaza tek kullanımlık geçiş belirteci geldi (yönlendirme)", !!gm && !!gm.belirtec && gm.port === PORT);
    // Bulgu 1: yeni CA şifresiz yoldan inerse aynı ağdaki biri dosyayı kendi CA'sıyla değiştirebilirdi
    sonuc("Geçişte yeni sertifika şifresiz adresten inmez (404)", (await httpDurum(PORT, "/yongastream-sertifika-yeni.crt")) === 404);
    sonuc("Kurulum portunun şifreli kapısı da yeni sertifikayı vermez (sadece sağlık)", (await istek(PORT, "/yongastream-sertifika-yeni.crt", yeniCa)) === 404);
    const ys = await httpsGovde(HPORT, "/yongastream-sertifika-yeni.crt", eskiCa);
    sonuc("Yeni sertifika, eski sertifikayla doğrulanan şifreli adresten iner (aynı dosya)", ys.kod === 200 && ys.govde.equals(Buffer.from(new crypto.X509Certificate(yeniCa).raw)), String(ys.kod));
    sonuc("Yenileme sayfası şifreli adresten açılıyor", (await httpsGovde(HPORT, "/kurulum.html?yeni=1", eskiCa)).kod === 200);
    sonuc("Yeni sertifikayı yüklememiş telefon kanıt veremez (kurulum portu yeni CA ister)", (await istek(PORT, "/saglik?g=x", eskiCa)) !== 204);
    sonuc("Yanlış belirteç cihazı işaretlemez", (await istek(PORT, "/saglik?g=yanlis", yeniCa)) === 204 && !!oku(V2, "ca-yeni.crt"));
    await istek(PORT, "/saglik?g=" + encodeURIComponent(gm ? gm.belirtec : ""), yeniCa); await bekle(500);
    sonuc("Kanıttan sonra geçiş kendiliğinden bitti (tek cihaz)", !oku(V2, "ca-yeni.crt") && tur(oku(V2, "ca.crt")) === "ec-secp384r1" && !!oku(V2, "ca-eski.crt"));
    const e2 = await tlsBaglan(HPORT, yeniCa);
    sonuc("Şifreli port artık yeni CA ile", e2.ok && e2.surum === "TLSv1.3", e2.hata || "");
    sonuc("Açık bağlantı geçişte kopmadı", t.s.readyState === 1);
    sonuc("Geçişte kayda belirteç ve anahtar yazılmadı", !oku(V2, "kayit.log").includes(gm ? gm.belirtec : "§") && !oku(V2, "kayit.log").includes(K));
    for (const c of istemciler.splice(0)) c.kapat();
    await kapat();

    // ---------- C. Yarıda kalmış "geçişi bitir" (bulgu 4): ca.key yenisine yazılmış, ca.crt eskisi kalmış ----------
    const V3 = veriKlasoru("yarim");
    const rsa3 = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const eskiCa3 = sertifikaUret({ konu: [[AD.cn, "yongastream yerel (eski 3)"], [AD.o, "yongastream"]], acik: rsa3.publicKey, imzalayan: rsa3.privateKey, gun: 1000, ca: true });
    fs.writeFileSync(path.join(V3, "ca.crt"), eskiCa3);
    fs.writeFileSync(path.join(V3, "ca.key"), rsa3.privateKey.export({ type: "pkcs1", format: "pem" }));
    const simdi3 = new Date().toISOString(); // geçişi bekleten cihaz: yoksa geçiş açılışta hemen biterdi
    fs.writeFileSync(path.join(V3, "cihazlar.json"), JSON.stringify({ cihazlar: [{ id: "bekleyen", ad: "Bekleyen telefon", ozet: "a".repeat(128), eklendi: simdi3, sonGorulme: simdi3, rol: "normal" }] }));
    if (!(await ac(V3))) return sonuc("Yarım geçiş verisi hazırlandı", false, p && p.cikti.slice(-800));
    await kapat();
    const yeniCa3 = oku(V3, "ca-yeni.crt");
    fs.copyFileSync(path.join(V3, "ca-yeni.key"), path.join(V3, "ca.key")); // kesinti: anahtar yazıldı, sertifika yazılamadı
    const acildi3 = await ac(V3);
    const e3 = acildi3 ? await tlsBaglan(HPORT, yeniCa3) : { ok: false, hata: "açılmadı" };
    sonuc("Yarıda kalmış geçiş açılışta tamamlanıyor: CA yeni çift, eski sertifika ca-eski.crt'de, şifreli port çalışıyor",
      !!acildi3 && oku(V3, "ca.crt") === yeniCa3 && !oku(V3, "ca-yeni.crt") && oku(V3, "ca-eski.crt") === eskiCa3 && e3.ok,
      e3.hata || (p && p.cikti.slice(-400)));
    await kapat();

    // ---------- D. Uyuşmayan CA çifti, tamamlanacak geçiş yok: eski dosyalar silinmez, yanına saklanır ----------
    const V4 = veriKlasoru("uyusmayan");
    if (!(await ac(V4))) return sonuc("Uyuşmayan çift verisi hazırlandı", false, p && p.cikti.slice(-800));
    await kapat();
    const caOnce = oku(V4, "ca.crt"), anahtarOnce = oku(V4, "sunucu.key");
    fs.copyFileSync(path.join(V4, "sunucu.key"), path.join(V4, "ca.key")); // ca.crt ile uyuşmayan anahtar
    const acildi4 = await ac(V4);
    sonuc("CA sertifikası ile anahtarı uyuşmuyorsa fark ediliyor; eski dosyalar .uyusmuyor olarak saklanıp yenisi üretiliyor",
      !!acildi4 && oku(V4, "ca.crt.uyusmuyor") === caOnce && oku(V4, "ca.key.uyusmuyor") === anahtarOnce && oku(V4, "ca.crt") !== caOnce,
      p && p.cikti.slice(-400));
    await kapat();

    // ---------- E. Şifreleme anahtarı dosyası okunamıyor (bulgu 2): üstüne yeni anahtar yazılmaz, program açılmaz ----------
    const V5 = veriKlasoru("okunamayan");
    fs.mkdirSync(path.join(V5, "sir-anahtari.bin")); // okuma EISDIR verir (dosya yok değil)
    const acildi5 = await ac(V5);
    sonuc("Şifreleme anahtarı dosyası okunamazsa yenisi üretilmez, program anlaşılır hatayla durur",
      !acildi5 && fs.statSync(path.join(V5, "sir-anahtari.bin")).isDirectory() && !oku(V5, "ca.key") && /sir-anahtari\.bin/.test(oku(V5, "kayit.log") + (p ? p.cikti : "")),
      p && p.cikti.slice(-300));
    await kapat();

    // ---------- F. Ekran görüntüsü (Z7 E; masaustu/ekran-goruntusu.mjs): sadece kendi penceresi, sabit klasör, başkasından gelen red ----------
    const EG = path.join(GECICI, "eg"); fs.mkdirSync(path.join(EG, "veri"), { recursive: true });
    const egOrtam = { ...process.env, YONGA_VERI: path.join(EG, "veri"), KOPYA_PROFIL: path.join(EG, "profil"), EG_CIKTI: path.join(EG, "sonuc.json") };
    delete egOrtam.ELECTRON_RUN_AS_NODE;
    const egR = spawnSync(electron, [path.join(KOK, "araclar", "ekran-goruntusu-pencere.cjs")], { env: egOrtam, timeout: 90000, windowsHide: true });
    let eg = null; try { eg = JSON.parse(fs.readFileSync(egOrtam.EG_CIKTI, "utf8")); } catch { /* yok */ }
    if (!eg || eg.hata) sonuc("Ekran görüntüsü denemesi çalıştı", false, (eg && eg.hata) || String(egR.stderr || "").slice(-400));
    else for (const a of eg.adimlar) sonuc("Ekran görüntüsü: " + a.ad, a.ok, a.bilgi);
  } catch (h) {
    sonuc("Electron bölümü yarıda kaldı", false, h && h.stack || String(h));
  } finally {
    for (const c of istemciler) c.kapat();
    await kapat();
    try { fs.rmSync(GECICI, { recursive: true, force: true }); } catch { /* Windows dosyayı tutuyorsa kalsın */ }
  }
}

// Bulgu 5/7: TLS ayarı (TLS_SECENEK) ve CA ad kısıtı yazı eşleşmesiyle değil davranışla sınanır. Programın kendi sertifika kodu
// (sertifika.js) geçici klasörde düz Node ile CA üretir (şifreleme yok: anahtar düz PEM); izinli/izinsiz adlarla yaprak imzalanır,
// TLS_SECENEK'li sunucuya bağlanılır. Kimlik (ad) denetimi kapatılır ki sadece zincir ve ad kısıtı denensin.
async function tlsDavranis(KOK, sonuc) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-guvenlik-t-"));
  const sunucular = [];
  try {
    const hedef = path.join(tmp, "sertifika"); fs.mkdirSync(hedef);
    const kod = `import fs from "node:fs"; import { sertifikaHazirla } from ${JSON.stringify(pathToFileURL(path.join(KOK, "sunucu", "sertifika.js")).href)};
const S = sertifikaHazirla(process.env.HEDEF, ["192.168.0.10"]);
process.stdout.write("CIKTI" + JSON.stringify({ ca: S.caPem, anahtar: fs.readFileSync(process.env.HEDEF + "/ca.key", "utf8") }));`;
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", kod], { cwd: path.join(KOK, "sunucu"), encoding: "utf8", windowsHide: true, timeout: 60000,
      env: { ...process.env, YONGA_VERI: path.join(tmp, "veri"), YONGA_KURU: "1", HEDEF: hedef, ELECTRON_RUN_AS_NODE: "" } });
    const m = /CIKTI(.*)$/s.exec(r.stdout || "");
    if (!m) return sonuc("Davranış: programın sertifika kodu düz Node'da CA üretti", false, (r.stderr || r.stdout || "").slice(-600));
    const { ca, anahtar } = JSON.parse(m[1]);
    const x = await import(pathToFileURL(path.join(KOK, "sunucu", "x509.js")).href);
    const { TLS_SECENEK, PQ_VAR } = await import(pathToFileURL(path.join(KOK, "sunucu", "tls-ayar.js")).href);
    const caKey = crypto.createPrivateKey(anahtar);
    const yaprak = (adlar) => { const k = x.ecAnahtar(); return { key: k.privateKey.export({ type: "pkcs8", format: "pem" }), cert: x.sertifikaUret({ konu: [[x.AD.cn, "deneme"]], yayinciPem: ca, acik: k.publicKey, imzalayan: caKey, gun: 30, adlar }) }; };
    async function dene(y, istemci = {}) {
      const srv = tls.createServer({ ...TLS_SECENEK, key: y.key, cert: y.cert + ca }, (c) => c.end());
      srv.on("tlsClientError", () => {}); sunucular.push(srv);
      await new Promise((c) => srv.listen(0, "127.0.0.1", c));
      const sonucu = await new Promise((coz) => {
        const c = tls.connect({ host: "127.0.0.1", port: srv.address().port, ca, checkServerIdentity: () => undefined, ...istemci }, () => {
          coz({ ok: true, surum: c.getProtocol(), takim: c.getCipher().standardName, grup: c.getEphemeralKeyInfo().name }); c.end();
        });
        c.on("error", (h) => coz({ ok: false, hata: h.code || h.message.slice(0, 80) }));
        c.setTimeout(4000, () => { c.destroy(); coz({ ok: false, hata: "zaman aşımı" }); });
      });
      srv.close(); return sonucu;
    }
    const izinli = yaprak({ ip: ["192.168.0.10"], dns: ["localhost"] });
    const i1 = await dene(izinli);
    sonuc("Davranış: izinli adlı (ev ağı) yaprak CA ile doğrulanıyor (karşı örnek)", i1.ok, i1.hata || "");
    const y1 = await dene(yaprak({ ip: ["8.8.8.8"], dns: [] }));
    sonuc("Davranış: CA ad kısıtı ev ağı dışı IP (8.8.8.8) için imzalanmış yaprağı reddettiriyor", !y1.ok, y1.ok ? "bağlandı" : y1.hata);
    const y2 = await dene(yaprak({ ip: [], dns: ["ornek.com"] }));
    sonuc("Davranış: CA ad kısıtı başka alan adı (ornek.com) için imzalanmış yaprağı reddettiriyor", !y2.ok, y2.ok ? "bağlandı" : y2.hata);
    sonuc(`Davranış: TLS ayarı varsayılan istemciyle TLS 1.3${PQ_VAR ? " + X25519MLKEM768" : " (bu platformda kuantum sonrası yok, klasik)"} + 256 bit takım`,
      i1.ok && i1.surum === "TLSv1.3" && (!PQ_VAR || i1.grup === "X25519MLKEM768") && /AES_256_GCM|CHACHA20/.test(i1.takim), JSON.stringify(i1));
    const t12 = await dene(izinli, { maxVersion: "TLSv1.2" });
    sonuc("Davranış: TLS ayarı TLS 1.2 istemciyi reddediyor", !t12.ok, t12.ok ? t12.surum : t12.hata);
    const kl = await dene(izinli, { ecdhCurve: "P-384" });
    sonuc("Davranış: kuantum sonrası bilmeyen istemci klasik grupla kopmadan bağlanıyor (P-384)", kl.ok && kl.grup === "secp384r1", kl.hata || kl.grup);
    const a128 = await dene(izinli, { ciphers: "TLS_AES_128_GCM_SHA256" });
    sonuc("Davranış: OpenSSL'de (BASLAT.bat) sadece AES-128-GCM bilen istemci reddediliyor", !a128.ok, a128.ok ? a128.takim : a128.hata);
  } catch (h) {
    sonuc("Davranış denemeleri yarıda kaldı", false, h && h.stack || String(h));
  } finally {
    for (const v of sunucular) { try { v.close(); } catch { /* önemsiz */ } }
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* önemsiz */ }
  }
}

// CA'nın imza algoritması (openssl gerektirmez: DER'de imza algoritması OID'i)
function caImza(pem) {
  const der = Buffer.from(new crypto.X509Certificate(pem).raw);
  return der.includes(Buffer.from("06082a8648ce3d040303", "hex")) ? "ecdsa-with-SHA384" : der.includes(Buffer.from("06092a864886f70d01010b", "hex")) ? "sha256WithRSA" : "?";
}
// Ad kısıtı uzantısı (2.5.29.30) var ve kritik mi (OID 55 1d 1e, ardından BOOLEAN TRUE)
function adKisitiVar(pem) {
  const der = Buffer.from(new crypto.X509Certificate(pem).raw);
  const i = der.indexOf(Buffer.from("0603551d1e", "hex"));
  return i > 0 && der.subarray(i + 5, i + 8).equals(Buffer.from("0101ff", "hex"));
}
