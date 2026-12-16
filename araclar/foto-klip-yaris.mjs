// Foto/klip klip taşıma denemesi (Z4 T-1, T-2; duman testi 12 çağırır). Programda kullanılmaz.
// Kendi geçici veri klasöründe (YONGA_VERI) foto-klip.js'i sahte bir OBS nesnesiyle kurar; gerçek OBS'e ve kullanıcının verisine dokunmaz.
//   T-1: OBS kayıtları başka sürücüde gibi (taşıma EXDEV verir, kopya yavaş): ikinci klip birincinin kopyası sürerken istenir;
//        iki klip ayrı adla ve kendi içeriğiyle kalmalı.
//   T-2: OBS'in bildirdiği yol kayıt klasörü dışındaysa ya da dosya eskiyse (son ~60 sn'de yazılmamış) taşınmaz, yerinde kalır.
// Çıktı: tek satır JSON { t1, t2Disari, t2Eski, ayrinti }.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-klip-yaris-"));
const VERI = path.join(GECICI, "veri"), OBS_KLASOR = path.join(GECICI, "obs-kayit"), DISARI = path.join(GECICI, "kullanici");
for (const k of [VERI, OBS_KLASOR, DISARI]) fs.mkdirSync(k, { recursive: true });
process.env.YONGA_VERI = VERI; process.env.YONGA_KURU = "1";
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));

// Başka sürücü taklidi: OBS klasöründen taşıma EXDEV verir; kopya 600 ms sürer
const asilRename = fs.renameSync, asilKopya = fs.promises.copyFile;
fs.renameSync = (a, b) => {
  if (path.resolve(String(a)).startsWith(OBS_KLASOR + path.sep)) { const h = new Error("EXDEV taklidi"); h.code = "EXDEV"; throw h; }
  return asilRename(a, b);
};
fs.promises.copyFile = async (a, b, m) => { await uyu(600); return asilKopya(a, b, m); };

const dinleyiciler = new Map();
let sira = 0, siradakiYol = null;
const obs = {
  bagli: true, durum: { replay: true, yayin: false, program: "" },
  on() {},
  obs: {
    on(ad, f) { dinleyiciler.set(ad, f); },
    async call(tur) {
      if (tur === "GetRecordDirectory") return { recordDirectory: OBS_KLASOR };
      if (tur === "SaveReplayBuffer") {
        const yol = siradakiYol || path.join(OBS_KLASOR, `Replay ${++sira}.mp4`);
        if (!siradakiYol) fs.writeFileSync(yol, Buffer.alloc(4096, sira));
        siradakiYol = null;
        setTimeout(() => dinleyiciler.get("ReplayBufferSaved")({ savedReplayPath: yol }), 20);
        return {};
      }
      return {};
    },
  },
};

const { fotoKlipKur, KLASOR_ADI } = await import(pathToFileURL(path.join(KOK, "sunucu", "foto-klip.js")).href);
const fk = fotoKlipKur({ obs, P: {} });
const pc = { yerel: true, yetkili: true, readyState: 3 };
const klipler = () => {
  const k = path.join(VERI, KLASOR_ADI), l = [];
  for (const o of fs.existsSync(k) ? fs.readdirSync(k) : []) for (const a of fs.readdirSync(path.join(k, o))) l.push(path.join(k, o, a));
  return l.sort();
};
const sonuc = { t1: false, t2Disari: false, t2Eski: false, ayrinti: {} };
try {
  // T-1: birinci klibin kopyası sürerken ikinci klip
  await fk.komut(pc, "klipAl");
  await uyu(200); // birincinin kopyası başladı (600 ms sürüyor)
  await fk.komut(pc, "klipAl");
  await uyu(1800);
  const l = klipler();
  const icerik = l.map((d) => fs.readFileSync(d)[0]);
  sonuc.ayrinti.t1 = l.map((d) => path.basename(d)).join(",");
  sonuc.t1 = l.length === 2 && l.every((d) => /klip-00[12]\.mp4$/.test(d)) && new Set(icerik).size === 2 && !fs.readdirSync(OBS_KLASOR).length;

  // T-2a: kayıt klasörü dışındaki dosya (kullanıcının kendi dosyası) taşınmaz
  const ozel = path.join(DISARI, "ozel.mp4"); fs.writeFileSync(ozel, Buffer.alloc(1024, 7));
  siradakiYol = ozel;
  await fk.komut(pc, "klipAl"); await uyu(1200);
  sonuc.t2Disari = fs.existsSync(ozel) && klipler().length === 2;
  // T-2b: kayıt klasöründe ama eski (10 dk önce yazılmış) dosya taşınmaz
  const eski = path.join(OBS_KLASOR, "Eski kayit.mp4"); fs.writeFileSync(eski, Buffer.alloc(1024, 8));
  const t = new Date(Date.now() - 600000); fs.utimesSync(eski, t, t);
  siradakiYol = eski;
  await fk.komut(pc, "klipAl"); await uyu(1200);
  sonuc.t2Eski = fs.existsSync(eski) && klipler().length === 2;
  sonuc.ayrinti.son = klipler().map((d) => path.basename(d)).join(",");
} catch (h) { sonuc.ayrinti.hata = String(h && (h.message || h)); }
console.log(JSON.stringify(sonuc));
try { fs.rmSync(GECICI, { recursive: true, force: true }); } catch { /* önemsiz */ }
process.exit(0);
