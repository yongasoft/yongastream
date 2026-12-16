// yongastream · yayın performans özeti denemeleri (HG 4. parça; sunucu/performans.js)
// guvenlik-denetim.mjs (kisim "guvenlik") ve duman-testi.mjs (kisim "duman") çağırır; kendi başına: node araclar/performans-denetim.mjs
// Kopya ortamda, kullanıcının programına, verisine ve OBS'ine dokunmadan: geçici veri klasörü, kuru kip, sahte OBS (sahte-obs.mjs, canlı
// sayaçlar), sunucu ağ izleyiciyle (ag-izleyici.mjs) açılır.
//   ortak  : sahte OBS'te yayın + kayıt başlatılıp durdurulur → özet oluşur, listeye düşer, dosyası doğrulanan OBS alanlarını içerir
//   duman  : sadece kayıt da özet olur; 21. özette en eskisi silinir (son 20); kapatıp açınca liste duruyor; yedekte yok
//   guvenlik: OBS'in serbest metinlerine ve donanım adlarına konan yasaklı yazılar (bilgisayar/kullanıcı adı, IP, başlık, kanal, anahtar)
//             dosyada ve kayıtta yok; özet sırasında sunucu yeni ağ bağlantısı açmıyor; OBS'e sadece Get istekleri gidiyor; kaynak kodda
//             ağ modülü yok; izin listesi bilinmeyen alanı atıyor; dosya yedeğe girmiyor
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";
import WebSocket from "ws";
import { sahteObsAc } from "./sahte-obs.mjs";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUNUCU = path.join(KOK, "sunucu");
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));

export async function performansDenemeleri({ sonuc, baslik, kisim = "hepsi", PORT = Number(process.env.YONGA_DENEME_PORT) || 18787 }) {
  const HPORT = PORT + 1, OBS_PORT = PORT + 2;
  const duman = kisim === "hepsi" || kisim === "duman", guvenlik = kisim === "hepsi" || kisim === "guvenlik";
  baslik(guvenlik && !duman ? "10p. Yayın performans özeti: gizlilik, ağ yok, OBS'e yazılmaz (HG 4. parça)" : "Yayın performans özeti (HG 4. parça)");
  const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-perf-"));
  const VERI = path.join(GECICI, "veri"); fs.mkdirSync(VERI);
  const AG_IZ = path.join(GECICI, "ag.jsonl");
  const YEREL = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(path.join(VERI, "ayar.json"), JSON.stringify({ port: PORT, httpsPort: HPORT, obsAdres: `ws://127.0.0.1:${OBS_PORT}`, obsSifre: "", obsOtomatik: false, obsBirlikteAc: false }));
  const YASAK = ["YAYINBASLIGI-GIZLI-7731", "KANALADI-GIZLI-7731", "live_7731_gizlianahtar", "sohbet-gizli-7731"];
  const obsAyar = { canli: true };
  let sahte = null, sunucu = null, cikti = "";
  const istemciler = [];
  const ac = () => {
    const env = { ...process.env, YONGA_VERI: VERI, YONGA_KURU: "1", YONGA_YEREL: YEREL, YONGA_AG_IZ: AG_IZ };
    delete env.OBS_SIFRE;
    sunucu = spawn(process.execPath, ["--import", pathToFileURL(path.join(KOK, "araclar", "ag-izleyici.mjs")).href, path.join(SUNUCU, "sunucu.js")],
      { cwd: SUNUCU, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    for (const a of [sunucu.stdout, sunucu.stderr]) a.on("data", (d) => { cikti += d; });
  };
  const kapat = async () => { if (!sunucu) return; const s = sunucu; sunucu = null; const b = new Promise((c) => s.once("exit", c)); try { s.kill(); } catch { /* kapalı */ } await Promise.race([b, uyu(5000)]); };
  async function bilgisayar() {
    for (let i = 0; i < 80; i++) {
      const c = await new Promise((coz) => {
        const ws = new WebSocket(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } });
        const k = { ws, gelen: [] };
        ws.on("message", (d) => { try { k.gelen.push(JSON.parse(String(d))); } catch { /* yok */ } });
        ws.on("open", () => coz(k)); ws.on("error", () => coz(null));
      });
      if (!c) { await uyu(250); continue; }
      c.gonder = (m) => c.ws.send(JSON.stringify(m));
      c.bekle = async (fn, ms = 4000, bas = 0) => { const son = Date.now() + ms; for (;;) { const m = c.gelen.slice(bas).find(fn); if (m || Date.now() > son) return m || null; await uyu(25); } };
      c.istek = (m, tip, ms = 4000) => { const bas = c.gelen.length; c.gonder(m); return c.bekle((x) => x.tip === tip, ms, bas); };
      c.gonder({ tip: "merhaba", yerel: YEREL });
      if (!(await c.bekle((m) => m.tip === "hosgeldin", 5000))) { c.ws.terminate(); return null; }
      istemciler.push(c);
      return c;
    }
    return null;
  }
  const agSatirlari = () => { try { return fs.readFileSync(AG_IZ, "utf8").split("\n").filter(Boolean).map((s) => JSON.parse(s)); } catch { return []; } };
  const dosyaJson = () => { try { return fs.readFileSync(path.join(VERI, "performans.json"), "utf8"); } catch { return ""; } };

  try {
    sahte = await sahteObsAc(OBS_PORT, obsAyar);
    ac();
    let pc = await bilgisayar();
    sonuc("Kopya sunucu açıldı, bilgisayar bağlandı", !!pc, cikti.slice(-500));
    if (!pc) return;
    sonuc("Sahte OBS bağlandı", !!(await pc.bekle((m) => m.tip === "obs" && m.durum === "bagli", 25000)));
    const l0 = await pc.istek({ tip: "performansIste", istek: 1 }, "performans");
    sonuc("Başta liste boş", !!l0 && l0.ok === true && Array.isArray(l0.liste) && l0.liste.length === 0, JSON.stringify(l0).slice(0, 120));

    // ---- 1. yayın + kayıt (canlı sayaçlar) ----
    const agBas = agSatirlari().length, obsBas = sahte.ayrinti.length, kayitBas = cikti.length;
    let bas = pc.gelen.length;
    sahte.yayinBaslat(); await uyu(300); sahte.kayitBaslat();
    await uyu(5200); // en az iki 2 sn'lik ölçüm
    sahte.kayitDurdur(); await uyu(300); sahte.yayinDurdur();
    const yeni = await pc.bekle((m) => m.tip === "performans" && !m.istek && m.liste && m.liste.length === 1, 8000, bas);
    sonuc("Yayın + kayıt bitince özet oluştu ve bilgisayara kendiliğinden geldi", !!yeni && yeni.liste[0].tur === "ikisi" && yeni.liste[0].sure >= 5, yeni ? JSON.stringify(yeni.liste) : "gelmedi");
    const id1 = yeni && yeni.liste[0].id;
    const d1 = id1 ? await pc.istek({ tip: "performansDosya", istek: 2, id: id1 }, "performansDosya") : null;
    const m1 = (d1 && d1.metin) || "";
    sonuc("Dosya tek, kısa, okunur (adı kalıpta, 40 satırdan az)", !!d1 && d1.ok === true && /^yongastream-performans-\d{8}-\d{6}\.txt$/.test(d1.ad) && m1.split("\r\n").length < 40, d1 && d1.ad);
    const beklenen = ["Yayın + kayıt", "30.2.3 (obs-websocket 5.5.4)", "tuval 1920×1080 → çıkış 1920×1080, 29,97 kare/sn", "OBS işlemci yükü", "Kare hızı", "Kare çizim süresi",
      "Çizimde atlanan kare", "Kodlamada atlanan kare", "Ağda düşen kare", "En yüksek ağ tıkanması", "Ortalama bit hızı", "İşlemci", "Bellek", "Windows", "Açık yongastream özellikleri"];
    const eksik = beklenen.filter((x) => !m1.includes(x));
    sonuc("Dosyada doğrulanan OBS alanları ve donanım özeti var", !eksik.length, "eksik: " + eksik.join(", ") + "\n" + m1);
    const giden = sahte.ayrinti.slice(obsBas).map((x) => x.tur);
    sonuc("Özet için OBS'e sadece okuma (Get) istekleri gitti; hiçbir şey yazılmadı", giden.length > 0 && giden.every((t) => /^Get/.test(t)) && giden.includes("GetVersion") && giden.includes("GetVideoSettings"),
      [...new Set(giden)].join(","));

    if (guvenlik) {
      // ---- 2. yasaklı yazılarla (OBS'in serbest metinleri) ----
      obsAyar.sizinti = [YASAK[0], YASAK[1], YASAK[2], os.hostname(), os.userInfo().username, "10.20.30.40", "C:\\Users\\" + os.userInfo().username];
      bas = pc.gelen.length;
      sahte.yayinBaslat(); await uyu(2600); sahte.yayinDurdur();
      const y2 = await pc.bekle((m) => m.tip === "performans" && !m.istek && m.liste && m.liste.length === 2, 8000, bas);
      const d2 = y2 ? await pc.istek({ tip: "performansDosya", istek: 3, id: y2.liste[0].id }, "performansDosya") : null;
      const m2 = (d2 && d2.metin) || "";
      const yerelIp = Object.values(os.networkInterfaces()).flat().filter(Boolean).map((a) => a.address).filter((a) => a && a !== "::1");
      const yasakli = [...YASAK, os.hostname(), os.userInfo().username, "10.20.30.40", "127.0.0.1", ...yerelIp, "Oyun", "Mola", "Mikrofon", "Masaüstü ses", "Kayit 1", "Deneme", GECICI, "Users"]
        .filter((x) => x && x.length >= 3);
      const tara = (s) => yasakli.filter((x) => s.toLowerCase().includes(x.toLowerCase()));
      sonuc("Yasaklı yazı OBS'ten gelse de özette yok; geçersiz OBS sürümü hiç yazılmadı", !!d2 && d2.ok && m2.length > 0 && !tara(m2).length && !/30\.2\.3/.test(m2), tara(m2).join(", ") || m2.slice(0, 200));
      const dj = dosyaJson();
      sonuc("veri/performans.json'da da yasaklı yazı yok", dj.length > 0 && !tara(dj).length, tara(dj).join(", "));
      const kayitYeni = cikti.slice(kayitBas) + (() => { try { return fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { return ""; } })();
      sonuc("Kayda (günlük) OBS'in serbest metni yazılmadı", !YASAK.some((x) => kayitYeni.includes(x)));
      obsAyar.sizinti = undefined;
      // ---- ağ: özet boyunca (iki yayın, iki dosya) yeni dışa bağlantı yok ----
      const ag = agSatirlari().slice(agBas);
      sonuc("Özet hazırlanırken ve dosya verilirken sunucu hiçbir yere bağlanmadı (ağ izleyici)", ag.length === 0, ag.map((x) => x.tur + " " + x.hedef).join(", "));
      sonuc("Ağ izleyici çalışıyor (açılışta OBS bağlantısını gördü)", agSatirlari().slice(0, agBas).some((x) => x.tur === "tcp" && String(x.hedef).endsWith(":" + OBS_PORT)));
      // ---- kaynak kod: ağ modülü yok ----
      const kod = fs.readFileSync(path.join(SUNUCU, "performans.js"), "utf8").replace(/^\s*\/\/.*$/gm, "");
      const agKod = [/from "node:(http|https|net|tls|dgram|dns|http2|child_process)"/, /from "(ws|undici|node-fetch|nodemailer)"/, /\bfetch\(/, /new WebSocket|WebSocket\(/, /XMLHttpRequest/, /sendBeacon/, /mailto:/, /\.connect\(/, /shell\.openExternal/]
        .filter((d) => d.test(kod)).map(String);
      sonuc("sunucu/performans.js ağ modülü kullanmıyor (http, net, tls, dgram, dns, fetch, WebSocket, e-posta yok)", !agKod.length, agKod.join(" "));
      const okuma = /const OKUMA = \[([^\]]*)\]/.exec(kod);
      sonuc("OBS'e giden istekler sabit listede ve hepsi okuma (Get)", !!okuma && [...okuma[1].matchAll(/"(\w+)"/g)].every((x) => /^Get/.test(x[1])) && !/obs\.obs\.call\((?!tur\))/.test(kod), okuma && okuma[1]);
      // ---- izin listesi ve donanım adı süzgeci (ayrı süreçte, kendi geçici klasörüyle) ----
      const birim = `const p = await import(${JSON.stringify(pathToFileURL(path.join(SUNUCU, "performans.js")).href)});
        const os = await import("node:os"); const h = os.hostname(), k = os.userInfo().username;
        const ad = [["AMD Ryzen 7 5800X 8-Core Processor", true], ["NVIDIA GeForce RTX 4070 Ti SUPER", true], ["Intel(R) Core(TM) i7-9700K CPU @ 3.60GHz", true],
          ["GPU " + h, false], ["Kart " + k, false], ["AMD 192.168.1.20", false], ["NVIDIA <img src=x>", false], ["C:\\\\Users\\\\x\\\\kart", false], ["a@b.com GPU", false], ["x".repeat(81), false]];
        const kotu = ad.filter(([s, iyi]) => (p.temizAd(s) === s) !== iyi || (!iyi && p.temizAd(s) !== "")).map((x) => x[0]);
        const o = p.ozetSuz({ id: "p1", bas: 1, tur: "yayin", baslik: "X", kanal: "Y", anahtar: "Z", sohbet: ["a"], obs: "30.1 X", islemci: "CPU " + h, ozellikler: ["cokluYayin", "kotu"], kare: 60 });
        console.log(JSON.stringify({ kotu, alanlar: Object.keys(o).sort(), oz: o.ozellikler }));`;
      const env = { ...process.env, YONGA_VERI: path.join(GECICI, "birim"), YONGA_KURU: "1" }; fs.mkdirSync(env.YONGA_VERI);
      const r = spawnSync(process.execPath, ["--input-type=module", "-e", birim], { cwd: SUNUCU, env, encoding: "utf8", windowsHide: true, timeout: 30000 });
      let b = null; try { b = JSON.parse(String(r.stdout).trim().split("\n").pop()); } catch { /* aşağıda KALDI */ }
      sonuc("Donanım adı süzgeci: bilgisayar/kullanıcı adı, IP, yol, e-posta, HTML ya da uzun yazı içeren ad hiç yazılmaz; gerçek adlar geçer", !!b && !b.kotu.length, b ? b.kotu.join(" | ") : String(r.stderr).slice(-400));
      sonuc("İzin listesi: listede olmayan alan (başlık, kanal, anahtar, sohbet) ve biçimi tutmayan değer atılır", !!b && JSON.stringify(b.alanlar) === JSON.stringify(["bas", "id", "kare", "ozellikler", "tur"]) && JSON.stringify(b.oz) === "[\"cokluYayin\"]",
        b ? b.alanlar.join(",") : "");
    }

    if (duman) {
      // ---- sadece kayıt; 21. özette en eskisi gider ----
      const simdiki = ((await pc.istek({ tip: "performansIste", istek: 4 }, "performans")) || { liste: [] }).liste.length;
      const ilkId = id1;
      for (let i = simdiki; i < 21; i++) { sahte.kayitBaslat(); await uyu(250); sahte.kayitDurdur(); await uyu(450); }
      await uyu(800);
      const l21 = await pc.istek({ tip: "performansIste", istek: 5 }, "performans");
      sonuc("Sadece kayıt da özet oluyor", !!l21 && l21.liste.length > 0 && l21.liste[0].tur === "kayit");
      let dosyada = []; try { dosyada = JSON.parse(dosyaJson()).liste; } catch { /* aşağıda KALDI */ }
      sonuc("21. özette en eskisi silindi: listede ve dosyada son 20", !!l21 && l21.enCok === 20 && l21.liste.length === 20 && !l21.liste.some((x) => x.id === ilkId) && dosyada.length === 20 && !dosyada.some((x) => x.id === ilkId),
        l21 ? `liste ${l21.liste.length}, dosya ${dosyada.length}` : "cevap yok");
      // ---- yedekte yok ----
      const y = await pc.istek({ tip: "yedekIndir" }, "yedekDosya", 10000);
      let yedekte = null; try { yedekte = Object.keys(JSON.parse(zlib.gunzipSync(Buffer.from(y.veri, "base64")).toString("utf8")).dosyalar); } catch { /* aşağıda KALDI */ }
      sonuc("Özet yedeğe girmedi (indirilen yedekte performans.json yok)", !!yedekte && fs.existsSync(path.join(VERI, "performans.json")) && !yedekte.includes("performans.json"), yedekte && yedekte.join(","));
      // ---- kapatıp açınca duruyor ----
      for (const c of istemciler.splice(0)) c.ws.terminate();
      await kapat(); ac();
      pc = await bilgisayar();
      const lk = pc && await pc.istek({ tip: "performansIste", istek: 6 }, "performans");
      sonuc("Program kapatılıp açılınca son 20 özet duruyor", !!lk && lk.liste.length === 20);
    }
    const hatalar = cikti.split("\n").filter((l) => /\[hata\]/.test(l) && /performans/i.test(l));
    sonuc("Sunucu kaydında özet hatası yok", !hatalar.length, hatalar.slice(0, 2).join(" · "));
  } catch (h) {
    sonuc("Yayın performansı denemesi yarıda kaldı", false, h && h.stack || String(h));
  } finally {
    for (const c of istemciler) { try { c.ws.terminate(); } catch { /* önemsiz */ } }
    await kapat();
    if (sahte) await sahte.kapat();
    for (let i = 0; i < 10; i++) { try { fs.rmSync(GECICI, { recursive: true, force: true }); break; } catch { await uyu(300); } }
  }
}

// Kendi başına: node araclar/performans-denetim.mjs [duman|guvenlik]
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0;
  await performansDenemeleri({ kisim: process.argv[2] || "hepsi", baslik: (a) => console.log("\n" + a),
    sonuc: (ad, g, ay) => { if (g === false) kaldi++; console.log(`  ${g === null ? "–" : g ? "✓" : "✗"} ${ad}${ay && g === false ? "  (" + ay + ")" : ""}`); } });
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nKALDI yok");
  process.exit(kaldi ? 1 : 0);
}
