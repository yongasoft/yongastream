// Z6 Not 14 ve Not 29 denemesi: OBS'e gönderilen bantlar. Kopya sunucu (kuru) + sahte OBS (yazılır kip, olaylarıyla; gerçek OBS'e dokunmaz).
// Kullanım: node araclar/bant-obs-deneme.mjs   (portlar 18787 dizisi; başka denetim açıkken çalıştırma)
//  1 Bilgi bandı "OBS'e ekle" → kaynak seçilen sahneye girer, bant açılır (Not 14); yayındaki sahneye dokunulmaz
//  2 Sosyal bant düğmesi: sahnede yoksa eklenir; gizlenmiş ve en alta alınmışsa görünür ve en üstte olur, uyarı yok (Not 29)
//  3 Kayan bant: aynısı
//  4 Bilgi bandı düğmesi: aynısı (sahnede yoksa eklenir, gizli/altta ise öne alınır)
import { createRequire } from "node:module";
import { kopyaOrtamAc, PORT, OBS_PORT } from "./kopya-ortam.mjs";
import { sahteObsAc } from "./sahte-obs.mjs";

const gerek = createRequire(import.meta.url);
const WebSocket = gerek("ws");
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const OYUN = "Oyun", OYUN_UUID = "5c000001-0000-4000-8000-000000000001", MOLA_UUID = "5c000002-0000-4000-8000-000000000002";
const SOSYAL = "yongastream · Sosyal bant", KAYAN = "yongastream · Kayan bant", BILGI = "yongastream · Bant · Deneme bandı";
let kalan = 0;
const k = (ad, iyi, ek = "") => { if (!iyi) kalan++; console.log(`  ${iyi ? "✓" : "✗"} ${ad}${!iyi && ek ? "  (" + ek + ")" : ""}`); };

const o = await kopyaOrtamAc({ onek: "bant-obs-", obs: false });
if (o.hata) { console.log(o.hata); process.exit(o.kod || 2); }
const obs = await sahteObsAc(OBS_PORT, { yazilir: true, olaylar: true });
let bagli = false;
for (let i = 0; i < 120 && !bagli; i++) { bagli = o.sunucuCikti.join("").includes("OBS'e bağlanıldı"); if (!bagli) await uyu(250); }
if (!bagli) { console.log("Kopya sunucu sahte OBS'e bağlanmadı"); await obs.kapat(); o.temizle(); process.exit(2); }

function baglan(merhaba) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } });
  const c = { gelen: [], no: 0 };
  ws.on("message", (d) => { try { c.gelen.push(JSON.parse(String(d))); } catch { /* önemsiz */ } });
  c.hazir = new Promise((r) => ws.on("open", () => { ws.send(JSON.stringify(merhaba)); setTimeout(r, 800); }));
  c.gonder = (m) => ws.send(JSON.stringify(m));
  c.komut = async (tur, veri) => {
    const id = "b" + (++c.no); c.gonder({ tip: "komut", id, tur, veri });
    for (let i = 0; i < 50; i++) { const m = c.gelen.find((x) => x.tip === "sonuc" && x.id === id); if (m) return m; await uyu(100); }
    return null;
  };
  c.kapat = () => ws.terminate();
  return c;
}
// Sahte OBS'teki sahne: üstten alta (OBS'teki gibi) ve görünürlük
const sahne = () => { const l = obs.durum().icerik[OYUN_UUID] || []; const kapali = obs.durum().kapali || {}; return l.slice().reverse().map((ad) => ({ ad, acik: !kapali[OYUN_UUID + "|" + ad] })); };
const ustteVeAcik = (ad) => { const l = sahne(); return l.length > 0 && l[0].ad === ad && l[0].acik; };
const bekle = async (f, ms = 4000) => { for (let i = 0; i < ms / 100; i++) { if (f()) return true; await uyu(100); } return f(); };

const pc = baglan({ tip: "merhaba", yerel: o.YEREL }); await pc.hazir;
const ekr = baglan({ tip: "merhaba", rol: "ekran" }); await ekr.hazir;
try {
  pc.gonder({ tip: "yayinEkranKaydet", istek: 1, bantlar: [{ id: "b1", ad: "Deneme bandı", ogeler: [{ yazi: "!deneme" }] }], cubuklar: [] });
  await uyu(800);

  console.log("1 Bilgi bandı OBS'e ekle (Not 14)");
  const s1 = await pc.komut("ekranKaynakEkle", { ad: "Bant · Deneme bandı", sahneUuid: MOLA_UUID, bantId: "b1" });
  k("kaynak Mola sahnesine eklendi", s1 && s1.ok && s1.sahneAdi === "Mola", JSON.stringify(s1));
  const d1 = ekr.gelen.filter((m) => m.tur === "bantDurum").at(-1);
  k("bant açıldı (OBS'teki sayfa boş kalmaz)", s1 && s1.bantAcildi === true && d1 && d1.veri.liste.some((b) => b.id === "b1" && b.acik), JSON.stringify(d1));
  await uyu(500);
  k("yayındaki sahneye (Oyun) dokunulmadı", !sahne().some((x) => x.ad === BILGI), JSON.stringify(sahne()));
  await pc.komut("bilgiBandi", { id: "b1", islem: "gizle" });

  console.log("2 Sosyal bant (Not 29)");
  const s2 = await pc.komut("bantGoster", {});
  k("sahnede yoktu: eklendi, en üstte", s2 && s2.bantDurum === "eklendi" && (await bekle(() => ustteVeAcik(SOSYAL))), JSON.stringify([s2, sahne()]));
  await uyu(400);
  obs.ogeDegistir(OYUN, SOSYAL, { acik: false, enAlta: true }); await uyu(500);
  const s2b = await pc.komut("bantGoster", {});
  k("gizli ve en altta: görünür ve en üstte, uyarı yok", s2b && s2b.bantDurum === "tamam" && (await bekle(() => ustteVeAcik(SOSYAL))), JSON.stringify([s2b, sahne()]));

  console.log("3 Kayan bant (Not 29)");
  const s3 = await pc.komut("kayanBant", { acik: true, sure: 0 });
  k("sahnede yoktu: eklendi, en üstte", s3 && s3.eklendi === true && (await bekle(() => ustteVeAcik(KAYAN))), JSON.stringify([s3, sahne()]));
  await uyu(3200); // katmanEkle'nin art arda basış beklemesi
  obs.ogeDegistir(OYUN, KAYAN, { acik: false, enAlta: true }); await uyu(500);
  const s3b = await pc.komut("kayanBant", { acik: true, sure: 0 });
  k("gizli ve en altta: görünür ve en üstte, uyarı yok", s3b && s3b.ok && !("gizli" in s3b) && (await bekle(() => ustteVeAcik(KAYAN))), JSON.stringify([s3b, sahne()]));

  console.log("4 Bilgi bandı düğmesi (Not 29)");
  const s4 = await pc.komut("bilgiBandi", { id: "b1", islem: "goster" });
  k("sahnede yoktu: eklendi, en üstte", s4 && s4.ok && (await bekle(() => ustteVeAcik(BILGI))), JSON.stringify([s4, sahne()]));
  await uyu(400);
  await pc.komut("bilgiBandi", { id: "b1", islem: "gizle" });
  obs.ogeDegistir(OYUN, BILGI, { acik: false, enAlta: true }); await uyu(500);
  const s4b = await pc.komut("bilgiBandi", { id: "b1", islem: "goster" });
  k("gizli ve en altta: görünür ve en üstte", s4b && s4b.ok && (await bekle(() => ustteVeAcik(BILGI))), JSON.stringify([s4b, sahne()]));
  k("sahnede her bant bir kez", ["SOSYAL", "KAYAN", "BILGI"].every((x, i) => sahne().filter((y) => y.ad === [SOSYAL, KAYAN, BILGI][i]).length === 1), JSON.stringify(sahne()));
} finally {
  pc.kapat(); ekr.kapat();
  await obs.kapat(); o.temizle();
}
console.log(kalan ? `\nKALDI: ${kalan} madde` : "\nGEÇTİ");
process.exit(kalan ? 1 : 0);
