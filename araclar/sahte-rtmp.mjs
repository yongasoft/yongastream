// Sahte OBS ve sahte platform (iş kartı U denemeleri: duman testi 13, güvenlik denetimi, saldırı denemesi). Programda kullanılmaz.
// İkisi de programın kendi protokol katmanıyla (sunucu/rtmp.js) kurulur: gerçek OBS ve gerçek platform DEĞİLDİR; gerçek uçlarla deneme
// elle yapılır. Gerçek platforma hiçbir şey gönderilmez: hepsi 127.0.0.1 üstünde.
//   sahteObs({ port, anahtar })            → { bagli (Promise<bool>), gonder(m), kapat() }   yerel alıcıya yayın gönderen istemci
//   sahtePlatform({ port, anahtar, tls, uygulama ("app"; "" = bölüm adsız adres, U 3. adım) })  → { gelen[], kapat(), port }  RTMP alıcı; tls verilirse önünde TLS (RTMPS) kapısı
//   denemeSertifikasi(KOK)                 → { ca, key, cert }  "localhost" için geçici CA + yaprak (x509.js ile; sadece deneme)
//   ornekYayin({ kare, saniyede, kbps })   → [{ tur, zaman, yuk }]  onMetaData + AAC/AVC başlıkları + anahtar kareli görüntü ve ses
import net from "node:net";
import tls from "node:tls";
import crypto from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

export async function rtmpYukle(KOK) { return import(pathToFileURL(path.join(KOK, "sunucu", "rtmp.js")).href); }

export async function sahteObs(KOK, { port, anahtar, host = "127.0.0.1" }) {
  const R = await rtmpYukle(KOK);
  let coz; const bagli = new Promise((c) => { coz = c; });
  const g = R.hedefGonderici({ adres: R.adresCoz(`rtmp://${host}:${port}/yonga`), anahtar, durum: (d, kod) => {
    if (d === "bagli") coz(true); else if (d === "hata") { coz(false); g.hata = kod; } } });
  setTimeout(() => coz(false), 8000);
  return { bagli, gonder: (m) => g.gonder(m), kapat: () => g.kapat(), bekleyen: () => g.bekleyen(), get hata() { return g.hata; } };
}

// Ham sahte OBS (Z4 U-3, U-4 denemeleri): cevapları okumadan connect + createStream + publish gönderir; publish() aynı soketten
// tekrar çağrılabilir (FCUnpublish göndermeden ikinci publish). Sonuç sunucu tarafındaki durumdan okunur.
export async function hamObs(KOK, { port, anahtar, host = "127.0.0.1", publishEt = true }) {
  const R = await rtmpYukle(KOK);
  const s = net.connect(port, host), es = {};
  let kapandi = false; s.on("close", () => { kapandi = true; }); s.on("error", () => {});
  await new Promise((c) => { s.once("connect", c); s.once("error", c); });
  const el = new Promise((c) => {
    R._elSikismaIstemci(s, null, es);
    s.on("data", (v) => { if (es.asama !== 2 && R._elSikismaIstemci(s, v, es) !== null) c(); });
    setTimeout(c, 3000);
  });
  await el;
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  s.write(Buffer.concat([R._parcaBoyuMesaji(4096), R._komutMesaji(0, "connect", 1, { app: "yonga", type: "nonprivate", tcUrl: `rtmp://${host}:${port}/yonga` })]));
  await uyu(150);
  s.write(R._komutMesaji(0, "createStream", 2, null)); await uyu(150);
  const publish = async () => { s.write(R._komutMesaji(1, "publish", 3, null, anahtar, "live")); await uyu(400); };
  if (publishEt) await publish();
  return { publish, kapat: () => s.destroy(), get kapandi() { return kapandi; } };
}

export async function sahtePlatform(KOK, { port, anahtar, tlsAyar = null, uygulama = "app" }) {
  const R = await rtmpYukle(KOK);
  const gelen = [], olaylar = [];
  const ic = R.yerelAlici({ host: "127.0.0.1", port: tlsAyar ? 0 : port, uygulama, anahtarDogru: (k) => k === anahtar,
    yayinBasladi: () => { olaylar.push("basladi"); return true; }, mesaj: (m) => gelen.push(m), yayinBitti: (n) => olaylar.push("bitti:" + n) });
  await ic.hazir;
  let dis = null;
  if (tlsAyar) {
    dis = tls.createServer({ key: tlsAyar.key, cert: tlsAyar.cert, minVersion: "TLSv1.2" }, (s) => {
      const k = net.connect(ic.adres().port, "127.0.0.1");
      s.pipe(k).pipe(s); s.on("error", () => k.destroy()); k.on("error", () => s.destroy());
    });
    await new Promise((c, r) => { dis.once("error", r); dis.listen(port, "127.0.0.1", c); });
  }
  return { gelen, olaylar, kapat() { ic.kapat(); if (dis) dis.close(); } };
}

export async function denemeSertifikasi(KOK) {
  const x = await import(pathToFileURL(path.join(KOK, "sunucu", "x509.js")).href);
  const caK = x.ecAnahtar(), yK = x.ecAnahtar();
  const ca = x.sertifikaUret({ konu: [[x.AD.cn, "yongastream deneme CA"]], acik: caK.publicKey, imzalayan: caK.privateKey, gun: 2, ca: true });
  const cert = x.sertifikaUret({ konu: [[x.AD.cn, "localhost"]], yayinciPem: ca, acik: yK.publicKey, imzalayan: caK.privateKey, gun: 2, adlar: { dns: ["localhost"], ip: ["127.0.0.1"] } });
  return { ca, cert, key: yK.privateKey.export({ type: "pkcs8", format: "pem" }) };
}

// Gerçeğe benzer yayın: 30 kare/sn, her `anahtarAralik` karede bir anahtar kare; yükler rastgele (içerik önemsiz, bayt karşılaştırılır)
export function ornekYayin({ kare = 300, kbps = 8000, anahtarAralik = 60 } = {}) {
  const TUR = { ses: 8, goruntu: 9, veri: 18 };
  const amfYazi = (s) => Buffer.concat([Buffer.from([2, 0, s.length]), Buffer.from(s)]);
  const meta = Buffer.concat([amfYazi("@setDataFrame"), amfYazi("onMetaData"), Buffer.from([8, 0, 0, 0, 1, 0, 5]), Buffer.from("width"), Buffer.from([0, 0x40, 0x9e, 0, 0, 0, 0, 0, 0]), Buffer.from([0, 0, 9])]);
  const l = [
    { tur: TUR.veri, zaman: 0, yuk: meta },
    { tur: TUR.ses, zaman: 0, yuk: Buffer.from([0xaf, 0, 0x11, 0x90]) },
    { tur: TUR.goruntu, zaman: 0, yuk: Buffer.concat([Buffer.from([0x17, 0, 0, 0, 0, 1, 0x64, 0, 0x28]), crypto.randomBytes(24)]) },
  ];
  const kareBoy = Math.round(kbps * 1000 / 8 / 30);
  for (let t = 0; t < kare; t++) {
    const anahtar = t % anahtarAralik === 0, z = Math.round(t * 1000 / 30);
    l.push({ tur: TUR.goruntu, zaman: z, yuk: Buffer.concat([Buffer.from([anahtar ? 0x17 : 0x27, 1, 0, 0, 0]), crypto.randomBytes(anahtar ? kareBoy * 4 : kareBoy)]) });
    l.push({ tur: TUR.ses, zaman: z, yuk: Buffer.concat([Buffer.from([0xaf, 1]), crypto.randomBytes(370)]) });
  }
  return l;
}
// Yayını gerçek hızında gönderir (zaman damgasına göre); bitince döner
export async function yayinGonder(obs, liste, { hizli = false } = {}) {
  const bas = Date.now();
  for (const m of liste) {
    if (!hizli) { const bekle = m.zaman - (Date.now() - bas); if (bekle > 2) await new Promise((c) => setTimeout(c, bekle)); }
    obs.gonder(m);
  }
}
