// Güvenlik denetimi, yayın sırası parçası (kart YD Parça E): kısa kopmada yayın bitmiş sayılmaz (E1), çoklu yayında kopan platform geri
// gelir (E2), yayındayken kapatma sorulur ve sıfırlama/geri yükleme sunucuda reddedilir (E3), boşta YouTube hakkı harcanmaz (E4).
// Programın kendi kodu ayrı süreçte, geçici veri klasöründe, kuru çalışır; karşı uçlar sahte ve sadece 127.0.0.1'de.
// Tek başına: node araclar/guvenlik-yayin.mjs [-- --sadece E1] (guvenlik-denetim.mjs de çağırır).
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (...ad) => JSON.stringify(pathToFileURL(path.join(KOK, ...ad)).href);

// Kodu düz Node ile ayrı süreçte çalıştırır; kodun döndürdüğü değer (JSON) gelir
function calistir(tmp, ad, kod, ekEnv = {}) {
  const veri = path.join(tmp, ad); fs.mkdirSync(veri, { recursive: true });
  const giris = `import net from "node:net"; import fs from "node:fs"; import path from "node:path";
    const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
    const bekle = async (fn, ms = 8000) => { const s = Date.now() + ms; while (Date.now() < s) { if (fn()) return true; await uyu(40); } return false; };
    const bosKapi = () => new Promise((c) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => c(p)); }); });
    const V = process.env.YONGA_VERI;`;
  return new Promise((coz, red) => {
    const s = spawn(process.execPath, ["--input-type=module", "-e", `${giris} const deger = await (async () => {${kod}})(); process.stdout.write("CIKTI" + JSON.stringify(deger), () => process.exit(0));`],
      { cwd: path.join(KOK, "sunucu"), windowsHide: true, env: { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1", ELECTRON_RUN_AS_NODE: "", ...ekEnv } });
    let c = "", h = ""; const z = setTimeout(() => s.kill(), 90000);
    s.stdout.on("data", (v) => { c += v; }); s.stderr.on("data", (v) => { h += v; });
    s.on("close", () => { clearTimeout(z); const m = /CIKTI(.*)$/s.exec(c); if (!m) return red(new Error((h || c || "çıktı yok").slice(-600))); coz({ ...JSON.parse(m[1]), cikti: c.slice(0, m.index) + h }); });
  });
}

// ---------- E1: platform bağı kısa kopunca yayın sürüyor ----------
async function kisaKopma({ sonuc }, tmp) {
  const r = await calistir(tmp, "e1", `
    const { sahteObsAc } = await import(${url("araclar", "sahte-obs.mjs")}), { ObsBaglanti } = await import(${url("sunucu", "obs.js")});
    const { tetikKur } = await import(${url("sunucu", "otomasyon-tetik.js")}), { oturumAdi } = await import(${url("sunucu", "foto-klip.js")});
    const kapi = await bosKapi(), o = await sahteObsAc(kapi), obs = new ObsBaglanti({ adres: "ws://127.0.0.1:" + kapi, sifre: "" });
    const calisan = [], hal = () => ({ yayin: obs.durum.yayin, bas: obs.durum.yayinBaslangic, yb: !!obs.durum.yayinYenidenBaglaniyor, klasor: oturumAdi(obs.durum.yayin, obs.durum.yayinBaslangic) });
    tetikKur({ obs, kendiExe: () => "x.exe", calisiyor: () => false, baslat: (id) => calisan.push(id),
      tanimlar: () => ["yayinBasla", "yayinBit"].map((tur) => ({ id: tur, tetik: { tur, acik: true, bekleme: 0 } })) });
    obs.baslat(); if (!(await bekle(() => obs.bagli))) throw new Error("OBS bağlanmadı");
    await uyu(5200); obs.degisti(); // bağlanınca ilk saniyeler ve ilk durum otomasyonda başlangıç sayılır
    o.yayinBaslat(); await bekle(() => obs.durum.yayin); const ilk = hal(); await uyu(1200);
    o.yayinKopar(); await uyu(300); const kopuk = hal();
    o.yayinGeriGel(); await uyu(300); const geri = hal(), ara = calisan.slice();
    o.yayinKopar(); await uyu(300); o.obsKopar(); await bekle(() => !obs.bagli); await bekle(() => obs.bagli); const bag = hal();
    o.yayinGeriGel(); await uyu(300); const bag2 = hal();
    await uyu(5200); obs.degisti(); o.yayinKopar(); await uyu(300); o.yayinDurdur(); await uyu(300);
    return { ilk, kopuk, geri, ara, bag, bag2, son: hal(), calisan };`);
  const ayni = (x) => x.yayin && x.bas === r.ilk.bas && x.klasor === r.ilk.klasor;
  sonuc("E1: platform bağı kopunca yayın sürüyor sayılıyor, süre ve fotoğraf/klip klasörü aynı, 'yeniden bağlanıyor' görünüyor", ayni(r.kopuk) && r.kopuk.yb, JSON.stringify([r.ilk, r.kopuk]));
  sonuc("E1: geri gelince yeni yayın sayılmıyor", ayni(r.geri) && !r.geri.yb, JSON.stringify(r.geri));
  sonuc("E1: kopup geri gelmede otomasyon çalışmadı", r.ara.join() === "yayinBasla", r.ara.join());
  sonuc("E1: yeniden bağlanırken OBS ile bağ da kopup gelince gerçek durum okunuyor, süre sürüyor", ayni(r.bag) && r.bag.yb && ayni(r.bag2) && !r.bag2.yb, JSON.stringify([r.bag, r.bag2]));
  sonuc("E1: karşı örnek: yayın gerçekten bitince bitiyor, 'yayın bitince' bir kez çalışıyor", !r.son.yayin && !r.son.bas && !r.son.yb && r.calisan.join() === "yayinBasla,yayinBit", r.calisan.join());
}

// ---------- E2: çoklu yayında kopan platform geri geliyor ----------
// Şifreli saklama Electron ister; burada denenen o değil: sirlar.js yerine aynı arayüzlü düz bir taklit konur
const SIR_TAKLIT = `const { registerHooks } = await import("node:module");
  registerHooks({ load: (u, c, s) => (u.endsWith("/sunucu/sirlar.js") ? { format: "module", shortCircuit: true,
    source: "export const sifrelemeVar = () => true, sifreliMi = () => true, sirYaz = (x) => 't:' + x, sirOku = (x) => ({ durum: 'cozuldu', deger: x.slice(2) }), sirBilgisi = () => ({});" } : s(u, c)) });`;
async function kopanPlatform({ sonuc }, tmp) {
  const r = await calistir(tmp, "e2", `${SIR_TAKLIT}
    const S = await import(${url("araclar", "sahte-rtmp.mjs")}), KOK = ${JSON.stringify(KOK)};
    const [YP, A, B] = [await bosKapi(), await bosKapi(), await bosKapi()], IA = "aaaaaaaaaaaa", IB = "bbbbbbbbbbbb", YEREL = "yereldenemeanahtari", KA = "birinciplatformsirri", KB = "ikinciplatformsirri";
    fs.writeFileSync(path.join(V, "coklu-yayin.json"), JSON.stringify({ acik: true, port: YP, hedefler: [{ id: IA, ad: "Birinci", adres: "rtmp://127.0.0.1:" + A + "/app", acik: true }, { id: IB, ad: "Ikinci", adres: "rtmp://127.0.0.1:" + B + "/app", acik: true }] }));
    fs.writeFileSync(path.join(V, "coklu-yayin-sirlari.json"), JSON.stringify({ yerel: "t:" + YEREL, hedef: { [IA]: "t:" + KA, [IB]: "t:" + KB } }));
    const { wss } = await import(${url("sunucu", "yayin.js")}), cy = (await import(${url("sunucu", "coklu-yayin.js")})).cokluYayinKur();
    const istemci = (ek) => { const c = { yetkili: true, readyState: 1, OPEN: 1, bufferedAmount: 0, dil: "tr", gelen: [], send(v) { this.gelen.push(JSON.parse(v)); }, ...ek }; wss.clients.add(c); return c; };
    const pc = istemci({ yerel: true }), tel = istemci({ sifreli: true, cihaz: { id: "t", ad: "Telefon" } }), dn = istemci({ yerel: true, deneme: true }), ekran = istemci({ rol: "ekran" });
    const bild = (c) => c.gelen.filter((m) => m.tip === "cokluYayinBildirim").map((m) => m.metin);
    const hal = (id) => { const m = pc.gelen.filter((x) => x.tip === "cokluYayin").pop(), h = m && m.hedefler.find((x) => x.id === id); return h ? h.durum : ""; };
    const sayan = (p) => new Promise((c) => { let n = 0; const s = net.createServer((x) => { n++; x.on("error", () => {}); x.destroy(); }).listen(p, "127.0.0.1", () => c({ n: () => n, kapat: () => new Promise((k) => s.close(k)) })); });
    const obsAc = async () => { const o = await S.sahteObs(KOK, { port: YP, anahtar: YEREL }); if (!(await o.bagli)) throw new Error("sahte OBS bağlanmadı"); const l = S.ornekYayin({ kare: 30, kbps: 300, anahtarAralik: 15 }); let z = 0, i = 3;
      for (const m of l.slice(0, 3)) o.gonder(m); const t = setInterval(() => { const m = l[i]; z += 16; o.gonder({ ...m, zaman: z }); i = i + 1 < l.length ? i + 1 : 3; }, 16); return { kapat() { clearInterval(t); o.kapat(); } }; };
    await uyu(200);
    let pa = await S.sahtePlatform(KOK, { port: A, anahtar: KA }); const pb = await S.sahtePlatform(KOK, { port: B, anahtar: KB });
    let obs = await obsAc(); const ilk = await bekle(() => hal(IA) === "bagli" && hal(IB) === "bagli");
    pa.kapat(); await bekle(() => hal(IA) !== "bagli"); const kopukHal = hal(IA), bOnce = pb.gelen.length, s1 = await sayan(A); await uyu(6500);
    const kopuk = { hal: kopukHal, deneme: s1.n(), pc: bild(pc), tel: bild(tel), bAkti: pb.gelen.length > bOnce + 100, bHal: hal(IB) }; await s1.kapat();
    pa = await S.sahtePlatform(KOK, { port: A, anahtar: KA }); const donduMu = await bekle(() => hal(IA) === "bagli" && pa.gelen.length > 50, 20000); await uyu(6000);
    const geri = { donduMu, pc: bild(pc), tel: bild(tel), oteki: [...bild(dn), ...bild(ekran)], bKesinti: pb.olaylar.join() };
    // Yayın bitince ve platform kapatılınca deneme durur
    pa.kapat(); await bekle(() => hal(IA) !== "bagli"); const s2 = await sayan(A); cy.mesaj(pc, { tip: "cokluYayinHedefAc", id: IA, acik: false }); await uyu(6500); const kapaliDeneme = s2.n(); await s2.kapat();
    pa = await S.sahtePlatform(KOK, { port: A, anahtar: KA }); cy.mesaj(pc, { tip: "cokluYayinHedefAc", id: IA, acik: true }); await bekle(() => hal(IA) === "bagli");
    pa.kapat(); await bekle(() => hal(IA) !== "bagli"); const s3 = await sayan(A); obs.kapat(); await uyu(6500); const bittiDeneme = s3.n(), bittiHal = hal(IA); await s3.kapat();
    // Anahtar reddi: bir kez söylenir, denenmez
    pa = await S.sahtePlatform(KOK, { port: A, anahtar: "baska" }); const once = bild(pc).length; obs = await obsAc(); await bekle(() => hal(IA) === "hata"); pa.kapat(); const s4 = await sayan(A); await uyu(6500);
    const red = { hal: hal(IA), deneme: s4.n(), pc: bild(pc).slice(once), bHal: hal(IB) }; obs.kapat(); await s4.kapat(); await uyu(200);
    return { ilk, kopuk, geri, kapaliDeneme, bittiDeneme, bittiHal, red, hepsi: JSON.stringify([bild(pc), bild(tel)]) };`);
  sonuc("E2: karşı örnek: iki platform da bağlandı", r.ilk === true);
  sonuc("E2: platform kopunca yeniden deneniyor, 'yeniden bağlanıyor' görünüyor; öbür platform kesintisiz", r.kopuk.hal === "yenidenBaglaniyor" && r.kopuk.deneme >= 1 && r.kopuk.bAkti && r.kopuk.bHal === "bagli" && r.geri.bKesinti === "basladi", JSON.stringify([r.kopuk, r.geri.bKesinti]));
  sonuc("E2: koptuğunda bilgisayara ve telefona birer bildirim (platform adıyla), aradaki denemeler sessiz", [r.kopuk.pc, r.kopuk.tel].every((l) => l.length === 1 && l[0].includes("Birinci")), JSON.stringify([r.kopuk.pc, r.kopuk.tel]));
  sonuc("E2: platform açılınca kendiliğinden geri geliyor, birer 'geri geldi' bildirimi", r.geri.donduMu && [r.geri.pc, r.geri.tel].every((l) => l.length === 2 && l[1].includes("Birinci")), JSON.stringify(r.geri));
  sonuc("E2: ekran sayfasına ve 'Cihazı dene' bağlantısına bildirim gitmiyor", !r.geri.oteki.length, r.geri.oteki.join());
  sonuc("E2: platform kapatılınca ve yayın bitince deneme duruyor", r.kapaliDeneme === 0 && r.bittiDeneme === 0 && r.bittiHal === "bekliyor", JSON.stringify([r.kapaliDeneme, r.bittiDeneme, r.bittiHal]));
  sonuc("E2: anahtar reddinde bir kez söyleniyor, yeniden denenmiyor; öbür platform bağlı", r.red.hal === "hata" && r.red.deneme === 0 && r.red.pc.length === 1 && r.red.bHal === "bagli", JSON.stringify(r.red));
  sonuc("E2: yayın anahtarı bildirimde ve kayıtta yok", !/platformsirri|yereldeneme/.test(r.hepsi + r.cikti));
  await yetismeyenPlatform({ sonuc }, tmp);
}
// Yükleme yetişmeyince (kuyruk dolunca) sayılı ve seyrek deneme, sonra vazgeçme: hattı hep o platform doldurup sağlam platformu aç bırakmaz.
// Birinci platform bir süre okur (uzun süre sağlam sayılır), sonra okumayı bırakır. Beklemeler bu süreçte OLCEK kat kısaltılır, kuyruk 1 MB.
async function yetismeyenPlatform({ sonuc }, tmp) {
  const r = await calistir(tmp, "e2y", `${SIR_TAKLIT}
    const OLCEK = 40, asil = setTimeout; globalThis.setTimeout = (f, ms, ...x) => asil(f, [5000, 15000, 30000, 60000].includes(ms) ? ms / OLCEK : ms, ...x);
    const { SINIR } = await import(${url("sunucu", "rtmp.js")}); SINIR.hedefKuyruk = 1024 * 1024; SINIR.elSikisma = 9000;
    const S = await import(${url("araclar", "sahte-rtmp.mjs")}), KOK = ${JSON.stringify(KOK)};
    const [YP, A, AI, B] = [await bosKapi(), await bosKapi(), await bosKapi(), await bosKapi()], IA = "aaaaaaaaaaaa", IB = "bbbbbbbbbbbb", K = "denemeanahtari";
    fs.writeFileSync(path.join(V, "coklu-yayin.json"), JSON.stringify({ acik: true, port: YP, hedefler: [[IA, "Birinci", A], [IB, "Ikinci", B]].map(([id, ad, p]) => ({ id, ad, adres: "rtmp://127.0.0.1:" + p + "/app", acik: true })) }));
    fs.writeFileSync(path.join(V, "coklu-yayin-sirlari.json"), JSON.stringify({ yerel: "t:" + K, hedef: { [IA]: "t:" + K, [IB]: "t:" + K } }));
    const { wss } = await import(${url("sunucu", "yayin.js")}), cy = (await import(${url("sunucu", "coklu-yayin.js")})).cokluYayinKur();
    const gecis = [], bild = [], pc = { yetkili: true, yerel: true, readyState: 1, OPEN: 1, bufferedAmount: 0, dil: "tr", send(v) { const m = JSON.parse(v);
      if (m.tip === "cokluYayinBildirim") bild.push(m.metin);
      if (m.tip === "cokluYayin") { const h = m.hedefler.find((x) => x.id === IA); if (!gecis.length || gecis.at(-1).hal !== h.durum) gecis.push({ hal: h.durum, hata: h.hata, z: Date.now() }); } } }; wss.clients.add(pc);
    const hal = () => (gecis.length ? gecis.at(-1).hal : ""), kopma = () => gecis.filter((g) => g.hal === "yenidenBaglaniyor").length;
    await S.sahtePlatform(KOK, { port: AI, anahtar: K }); const pb = await S.sahtePlatform(KOK, { port: B, anahtar: K }), baglanma = []; let onceki = null;
    await new Promise((c) => net.createServer((x) => { baglanma.push(Date.now()); if (onceki) onceki.destroy(); const k = onceki = net.connect(AI, "127.0.0.1"); x.on("error", () => {}); k.on("error", () => {}); x.pipe(k).pipe(x);
      asil(() => { x.unpipe(k); x.pause(); }, 2500); }).listen(A, "127.0.0.1", c));
    const obsAc = async () => { const o = await S.sahteObs(KOK, { port: YP, anahtar: K }); if (!(await o.bagli)) throw new Error("sahte OBS bağlanmadı"); const l = S.ornekYayin({ kare: 30, kbps: 12000, anahtarAralik: 15 }); let z = 0, i = 3;
      for (const m of l.slice(0, 3)) o.gonder(m); const t = setInterval(() => { const m = l[i]; z += 16; o.gonder({ ...m, zaman: z }); i = i + 1 < l.length ? i + 1 : 3; }, 16); return { kapat() { clearInterval(t); o.kapat(); } }; };
    await uyu(200); let obs = await obsAc();
    const vazgecti = await bekle(() => hal() === "hata", 30000), bOnce = pb.gelen.length; await uyu(4000);
    const ara = gecis.filter((g) => g.hal === "yenidenBaglaniyor").map((g) => Math.round(((baglanma.find((b) => b >= g.z) || Infinity) - g.z) * OLCEK / 1000));
    const ilk = { vazgecti, baglanti: baglanma.length, ara, hata: gecis.at(-1).hata, bild: bild.slice(), bAkti: pb.gelen.length > bOnce + 100, b: pb.olaylar.join() };
    // Kapatıp açınca ve yeni yayında sayım baştan: yeni yayında iki kez daha yetişmeyince de hâlâ deniyor
    for (const acik of [false, true]) cy.mesaj(pc, { tip: "cokluYayinHedefAc", id: IA, acik });
    let n = kopma(); const acKapa = await bekle(() => hal() === "bagli") && await bekle(() => kopma() > n || hal() === "hata", 10000) && hal();
    obs.kapat(); await bekle(() => hal() === "bekliyor"); n = kopma(); obs = await obsAc(); await bekle(() => kopma() > n + 1 || hal() === "hata", 20000); const yeniYayin = hal(); obs.kapat();
    return { ilk, acKapa, yeniYayin };`);
  const i = r.ilk, durdu = i.bild.filter((m) => /gitmiyor: /.test(m));
  sonuc("E2: yükleme yetişmeyen platform bu yayında en çok 2 kez, en az 60 sn arayla deneniyor, sonra bırakılıyor", i.vazgecti && i.baglanti === 3 && i.ara.length === 2 && i.ara.every((x) => x >= 60), JSON.stringify(i));
  sonuc("E2: bırakınca nedeniyle tek 'yayın gitmiyor' bildirimi; öbür platform kesintisiz", durdu.length === 1 && i.bild.at(-1) === durdu[0] && durdu[0].includes("Birinci") && /yetişmiyor/.test(durdu[0]) && /yetişmiyor/.test(i.hata) && i.bAkti && i.b === "basladi", JSON.stringify(i));
  sonuc("E2: karşı örnek: platform kapatılıp açılınca ve yeni yayında deneme hakkı baştan", r.acKapa === "yenidenBaglaniyor" && r.yeniYayin === "yenidenBaglaniyor", JSON.stringify([r.acKapa, r.yeniYayin]));
  await yetismeyenYalniz({ sonuc }, tmp);
  await yetismeyenSurdurme({ sonuc }, tmp);
}
// Vazgeçme sağlam platformu korumak içindir: o anda bağlı başka platform yoksa yetişmeyen platform bırakılmaz (birkaç dakikalık kötü
// internet yayının geri kalanında her platformu bırakılmış hâlde bırakmasın). Bütün platformlar kısa süre okur, sonra okumayı bırakır;
// iki platformda bu aynı anda olur. Beklemeler ve kuyruk yukarıdaki gibi küçültülür.
async function yetismeyenYalniz({ sonuc }, tmp) {
  const dene = (ad, sayi) => calistir(tmp, ad, `${SIR_TAKLIT}
    const OLCEK = 40, asil = setTimeout; globalThis.setTimeout = (f, ms, ...x) => asil(f, [5000, 15000, 30000, 60000].includes(ms) ? ms / OLCEK : ms, ...x);
    const { SINIR } = await import(${url("sunucu", "rtmp.js")}); SINIR.hedefKuyruk = 1024 * 1024; SINIR.elSikisma = 9000;
    const S = await import(${url("araclar", "sahte-rtmp.mjs")}), KOK = ${JSON.stringify(KOK)}, K = "denemeanahtari", YP = await bosKapi(), P = [];
    for (const harf of "ab".slice(0, ${sayi})) {
      const ic = await bosKapi(), p = { id: harf.repeat(12), baglanma: [], gecis: [], onceki: null }; await S.sahtePlatform(KOK, { port: ic, anahtar: K });
      p.kapi = await new Promise((c) => { const s = net.createServer((x) => { p.baglanma.push(Date.now()); if (p.onceki) p.onceki.destroy(); const k = p.onceki = net.connect(ic, "127.0.0.1"); x.on("error", () => {}); k.on("error", () => {}); x.pipe(k).pipe(x);
        asil(() => { x.unpipe(k); x.pause(); }, 800); }).listen(0, "127.0.0.1", () => c(s.address().port)); });
      P.push(p);
    }
    fs.writeFileSync(path.join(V, "coklu-yayin.json"), JSON.stringify({ acik: true, port: YP, hedefler: P.map((p) => ({ id: p.id, ad: "Platform " + p.id[0], adres: "rtmp://127.0.0.1:" + p.kapi + "/app", acik: true })) }));
    fs.writeFileSync(path.join(V, "coklu-yayin-sirlari.json"), JSON.stringify({ yerel: "t:" + K, hedef: Object.fromEntries(P.map((p) => [p.id, "t:" + K])) }));
    const { wss } = await import(${url("sunucu", "yayin.js")}); (await import(${url("sunucu", "coklu-yayin.js")})).cokluYayinKur();
    let hepsiBirakildi = false; const durdu = [];
    wss.clients.add({ yetkili: true, yerel: true, readyState: 1, OPEN: 1, bufferedAmount: 0, dil: "tr", send(v) { const m = JSON.parse(v);
      if (m.tip === "cokluYayinBildirim" && /gitmiyor: /.test(m.metin)) durdu.push(m.metin);
      if (m.tip !== "cokluYayin") return; if (m.hedefler.every((h) => h.durum === "hata")) hepsiBirakildi = true;
      for (const p of P) { const h = m.hedefler.find((x) => x.id === p.id); if (!p.gecis.length || p.gecis.at(-1).hal !== h.durum) p.gecis.push({ hal: h.durum, hata: h.hata, z: Date.now() }); } } });
    await uyu(200); const o = await S.sahteObs(KOK, { port: YP, anahtar: K }); if (!(await o.bagli)) throw new Error("sahte OBS bağlanmadı");
    const l = S.ornekYayin({ kare: 30, kbps: 12000, anahtarAralik: 15 }); let z = 0, i = 3; for (const m of l.slice(0, 3)) o.gonder(m);
    const t = setInterval(() => { const m = l[i]; z += 16; o.gonder({ ...m, zaman: z }); i = i + 1 < l.length ? i + 1 : 3; }, 16);
    // 5. bağlantı = 4 kez yetişmedikten sonra hâlâ deneniyor; bırakılan platform için beklenmez
    const suren = await bekle(() => hepsiBirakildi || P.every((p) => p.gecis.at(-1).hal === "hata" || p.baglanma.length >= 5), 60000) && !hepsiBirakildi; clearInterval(t); o.kapat();
    return { suren, hepsiBirakildi, durdu, platformlar: P.map((p) => ({ hal: p.gecis.at(-1).hal, baglanti: p.baglanma.length, hata: [...new Set(p.gecis.filter((g) => g.hal === "yenidenBaglaniyor").map((g) => g.hata))],
      ara: p.gecis.filter((g) => g.hal === "yenidenBaglaniyor").map((g) => p.baglanma.find((b) => b >= g.z) - g.z).filter((x) => x >= 0).map((x) => Math.round(x * OLCEK / 1000)) })) };`);
  const seyrek = (r) => r.platformlar.every((p) => p.ara.every((x) => x >= 60) && p.hata.every((h) => /yetişmiyor/.test(h)));
  const bir = await dene("e2y1", 1), iki = await dene("e2y2", 2), suren = iki.platformlar.filter((p) => p.baglanti >= 5);
  sonuc("E2: tek platform yetişmeyince bırakılmıyor: 3. ve 4. dolmadan sonra da en az 60 sn arayla deneniyor, 'yayın gitmiyor: neden' bildirimi yok", bir.suren && bir.platformlar[0].baglanti >= 5 && bir.platformlar[0].ara.length >= 4 && seyrek(bir) && !bir.durdu.length, JSON.stringify(bir));
  sonuc("E2: iki platform aynı anda yetişmeyince ikisi birden bırakılmıyor, en az biri en az 60 sn arayla denenmeyi sürdürüyor", iki.suren && !iki.hepsiBirakildi && suren.length >= 1 && suren.some((p) => p.ara.length >= 4) && seyrek(iki) && iki.durdu.length <= 1, JSON.stringify(iki));
}
// Bırakılan platform, korunacak başka yayın kalmayınca (komşu kapatıldı, silindi ya da kalıcı bırakıldı) yeniden denenir; anahtarı reddedilen
// hiç denenmez. Hep yetişmeyen tek platform bildirim yağdırmaz: "koptu" bir kez, "yeniden gidiyor" ancak 5 dakika ayakta kalınca söylenir.
async function yetismeyenSurdurme({ sonuc }, tmp) {
  const dene = (ad, turler, govde) => calistir(tmp, ad, `${SIR_TAKLIT}
    const OLCEK = 40, asil = setTimeout; globalThis.setTimeout = (f, ms, ...x) => asil(f, [5000, 15000, 30000, 60000].includes(ms) || ms > 100000 ? ms / OLCEK : ms, ...x);
    const { SINIR } = await import(${url("sunucu", "rtmp.js")}); SINIR.hedefKuyruk = 1024 * 1024; SINIR.elSikisma = 9000;
    const S = await import(${url("araclar", "sahte-rtmp.mjs")}), KOK = ${JSON.stringify(KOK)}, K = "denemeanahtari", YP = await bosKapi(), P = [], sn = (ms) => Math.round(ms * OLCEK / 1000);
    for (const [i, tur] of ${JSON.stringify(turler)}.entries()) {
      const ic = await bosKapi(), p = { id: "abc"[i].repeat(12), yavas: tur === "yavas", baglanma: [], gecis: [], kes() {} }; await S.sahtePlatform(KOK, { port: ic, anahtar: tur === "red" ? "baska" : K });
      p.kapi = await new Promise((c) => { const s = net.createServer((x) => { p.baglanma.push(Date.now()); p.kes(); const k = net.connect(ic, "127.0.0.1"); p.kes = () => { k.destroy(); x.destroy(); }; x.on("error", () => {}); k.on("error", () => {}); x.pipe(k).pipe(x);
        asil(() => { if (p.yavas) { x.unpipe(k); x.pause(); } }, 800); }).listen(0, "127.0.0.1", () => c(s.address().port)); });
      p.adres = "rtmp://127.0.0.1:" + p.kapi + "/app"; p.hal = () => (p.gecis.length ? p.gecis.at(-1).hal : ""); P.push(p);
    }
    fs.writeFileSync(path.join(V, "coklu-yayin.json"), JSON.stringify({ acik: true, port: YP, hedefler: P.map((p) => ({ id: p.id, ad: "Platform " + p.id[0], adres: p.adres, acik: true })) }));
    fs.writeFileSync(path.join(V, "coklu-yayin-sirlari.json"), JSON.stringify({ yerel: "t:" + K, hedef: Object.fromEntries(P.map((p) => [p.id, "t:" + K])) }));
    const { wss } = await import(${url("sunucu", "yayin.js")}), cy = (await import(${url("sunucu", "coklu-yayin.js")})).cokluYayinKur(), bild = [];
    const pc = { yetkili: true, yerel: true, readyState: 1, OPEN: 1, bufferedAmount: 0, dil: "tr", send(v) { const m = JSON.parse(v);
      if (m.tip === "cokluYayinBildirim") bild.push({ metin: m.metin, z: Date.now() });
      if (m.tip === "cokluYayin") for (const p of P) { const h = m.hedefler.find((x) => x.id === p.id); if (h && p.hal() !== h.durum) p.gecis.push({ hal: h.durum, z: Date.now() }); } } }; wss.clients.add(pc);
    await uyu(200); const o = await S.sahteObs(KOK, { port: YP, anahtar: K }); if (!(await o.bagli)) throw new Error("sahte OBS bağlanmadı");
    const l = S.ornekYayin({ kare: 30, kbps: 12000, anahtarAralik: 15 }); let zaman = 0, sira = 3; for (const m of l.slice(0, 3)) o.gonder(m);
    setInterval(() => { const m = l[sira]; zaman += 16; o.gonder({ ...m, zaman }); sira = sira + 1 < l.length ? sira + 1 : 3; }, 16);
    const [a, b, c] = P; ${govde}`);
  const k = await dene("e2y3", ["yavas", "saglam", "red"], `
    const birakildi = () => bekle(() => b.hal() === "bagli" && a.hal() === "hata", 25000), don = { bas: await birakildi() };
    // Komşu giderken yavaş platforma ne oluyor: hali ve bir sonraki bağlanmasına kadar geçen süre (sn)
    const iste = async (m) => { const z = Date.now(); cy.mesaj(pc, m); const denenecek = await bekle(() => a.hal() === "yenidenBaglaniyor", 2000); await bekle(() => a.baglanma.at(-1) > z, 3000); return { denenecek, ara: a.baglanma.at(-1) > z ? sn(a.baglanma.at(-1) - z) : 0 }; };
    const ac = { tip: "cokluYayinHedefAc", id: b.id }, anahtar = (x) => ({ tip: "cokluYayinHedef", id: b.id, ad: "Platform b", adres: b.adres, anahtar: x });
    don.kapat = await iste({ ...ac, acik: false }); cy.mesaj(pc, { ...ac, acik: true }); don.yine = await birakildi();
    don.red = await iste(anahtar("yanlisanahtar")); cy.mesaj(pc, anahtar(K)); don.yine2 = await birakildi();
    don.sil = await iste({ tip: "cokluYayinHedefSil", id: b.id });
    return { ...don, redli: { hal: c.hal(), baglanti: c.baglanma.length }, gecis: a.gecis.map((g) => g.hal).join(">") };`);
  const dondu = (x) => x.denenecek && x.ara >= 60;
  sonuc("E2: yetişmediği için bırakılan platform, sağlam komşu kapatılınca en az 60 sn sonra yeniden deneniyor", k.bas && dondu(k.kapat), JSON.stringify(k));
  sonuc("E2: komşunun anahtarı değişip reddedilince de yeniden deneniyor", k.yine && dondu(k.red), JSON.stringify(k));
  sonuc("E2: komşu silinince de yeniden deneniyor", k.yine2 && dondu(k.sil), JSON.stringify(k));
  sonuc("E2: karşı örnek: anahtarı reddedilen platform bu sırada hiç yeniden denenmiyor", k.redli.hal === "hata" && k.redli.baglanti === 1, JSON.stringify(k));
  const t = await dene("e2y4", ["yavas"], `
    await bekle(() => a.baglanma.length >= 4, 40000); a.yavas = false; const ilk = bild.map((x) => x.metin); await bekle(() => a.hal() === "bagli");
    // Hat düzeldi. 100 sn sonra başka nedenle kopuyor: bekleme baştan başlamış olmalı (5 sn; baştan başlamasaydı 60 sn), yeni bildirim yok
    await uyu(2500); const n = a.baglanma.length, z = Date.now(); a.kes(); await bekle(() => a.baglanma.length > n, 4000); const ara = sn(a.baglanma.at(-1) - z);
    await bekle(() => a.hal() === "bagli"); const bagli = a.gecis.at(-1).z, once = bild.length; await bekle(() => bild.length > once, 12000); await uyu(500);
    return { ilk, ara, once, sonra: bild.slice(once).map((x) => ({ metin: x.metin, sn: sn(x.z - bagli) })), gecis: a.gecis.map((g) => g.hal).join(">") };`);
  sonuc("E2: hep yetişmeyen tek platformda bir 'koptu' bildirimi var, 'yeniden gidiyor' ve ikinci 'koptu' yok", t.ilk.length === 1 && /yeniden bağlanacak/.test(t.ilk[0]) && t.once === 1, JSON.stringify(t));
  sonuc("E2: hat düzelince 'yeniden gidiyor' 5 dakika ayakta kalınca bir kez söyleniyor", t.sonra.length === 1 && /yeniden gidiyor/.test(t.sonra[0].metin) && t.sonra[0].sn >= 299, JSON.stringify(t));
  sonuc("E2: karşı örnek: yetişmeyen platform bir dakika sağlam kalınca bekleme süresi yine baştan başlıyor", t.ara < 30, JSON.stringify(t));
}

// ---------- E3: yayındayken kapatma sorulur; sıfırlama ve geri yükleme sunucuda reddedilir ----------
async function yayindaKapatma({ sonuc }, tmp) {
  const r = await calistir(tmp, "e3/veri", `
    const { sahteObsAc } = await import(${url("araclar", "sahte-obs.mjs")}), { ObsBaglanti } = await import(${url("sunucu", "obs.js")});
    const O = await import(${url("sunucu", "yedek-ortak.js")}), { yedekKur } = await import(${url("sunucu", "yedek.js")});
    fs.writeFileSync(path.join(V, "ayarlar.json"), JSON.stringify({ surum: 1, V: { sayfalar: [], ekranlar: {} } }));
    const basla = []; O.yenidenBaslatmaKur(() => basla.push(1));
    const kapi = await bosKapi(), o = await sahteObsAc(kapi), obs = new ObsBaglanti({ adres: "ws://127.0.0.1:" + kapi, sifre: "" });
    obs.baslat(); await bekle(() => obs.bagli);
    const ws = { yetkili: true, yerel: true, readyState: 1, OPEN: 1, dil: "tr", gelen: [], send(v) { this.gelen.push(JSON.parse(v)); } };
    const Y = yedekKur({ P: {} }), isaret = () => fs.existsSync(path.join(V, O.SIFIRLA)) || fs.existsSync(path.join(V, O.GERI_YUKLE));
    const iste = async (m, tip = "yedekSonuc") => { const n = ws.gelen.length; Y.mesaj(ws, m); await bekle(() => ws.gelen.slice(n).some((x) => x.tip === tip || x.tip === "yedekSonuc"), 4000); return ws.gelen.slice(n).filter((x) => x.tip === tip || x.tip === "yedekSonuc").pop() || null; };
    const dosya = await iste({ tip: "yedekIndir" }, "yedekDosya");
    const YK = path.join(path.dirname(V), "yedekler"); fs.mkdirSync(YK, { recursive: true }); const id = "oto-20260101-000000.yedek"; fs.writeFileSync(path.join(YK, id), Buffer.from(dosya.veri, "base64"));
    const yukle = { tip: "yedekYukle", parca: 0, toplam: 1, veri: dosya.veri }, hepsi = async () => { const l = []; for (const m of [{ tip: "verileriSifirla" }, yukle, { tip: "yedekGeriDon", id }]) l.push(await iste(m)); return l; };
    o.yayinBaslat(); await bekle(() => obs.durum.yayin); const yayinda = await hepsi(), isaretYayinda = isaret();
    o.yayinKopar(); await uyu(200); const kopuk = await hepsi();
    const onay = await import(${url("masaustu", "kapat-onay.mjs")}).catch(() => null), durum = await import(${url("sunucu", "yayin-durumu.js")}).catch(() => null);
    const dene = async (cevap, yayin) => { const p = [], k = []; if (!onay) return null;
      const iste = onay.kapatOnayKur({ dialog: { showMessageBox: async (s) => { p.push(s); await uyu(50); return { response: cevap }; } }, T: (a) => a, ad: "x", yayin, kapat: () => k.push(1) });
      await Promise.all([iste(), iste()]); return { soru: p.map((s) => [s.message, s.detail]), varsayilan: p[0] && [p[0].defaultId, p[0].cancelId], kapandi: k.length }; };
    const gercek = durum ? durum.yayinDurumu() : null;
    const kapat = { vazgec: await dene(0, async () => gercek), kapat: await dene(1, async () => gercek), coklu: await dene(0, async () => ({ obs: true, coklu: true })), yok: await dene(0, async () => ({ obs: false, coklu: false })), bozuk: await dene(0, async () => { throw new Error("x"); }) };
    o.yayinGeriGel(); o.yayinDurdur(); await bekle(() => !obs.durum.yayin);
    const sonra = await iste(yukle), isaretSonra = isaret();
    return { yayinda, kopuk, isaretYayinda, sonra, isaretSonra, kapat, gercek };`);
  const reddi = (l) => l.every((x) => x && x.ok === false && /[Yy]ayındasın/.test(x.hata || ""));
  sonuc("E3: yayındayken sıfırlama, yedek dosyası yükleme ve kayıtlı yedeğe dönme sunucuda sade sözle reddediliyor, hiçbir şey hazırlanmıyor", reddi(r.yayinda) && !r.isaretYayinda, JSON.stringify([r.yayinda, r.isaretYayinda]));
  sonuc("E3: platforma yeniden bağlanırken de reddediliyor", reddi(r.kopuk), JSON.stringify(r.kopuk));
  sonuc("E3: karşı örnek: yayın bitince aynı yedek yükleniyor", !!r.sonra && r.sonra.ok === true && r.isaretSonra, JSON.stringify(r.sonra));
  const k = r.kapat;
  sonuc("E3: yayındayken 'Tamamen kapat' bir kez soruyor; varsayılan ve Esc vazgeçiyor; vazgeçince açık kalıyor, onaylayınca kapanıyor", !!k.vazgec && !!r.gercek && r.gercek.obs && k.vazgec.soru.length === 1 && k.vazgec.kapandi === 0 && k.vazgec.varsayilan.join() === "0,0" && k.kapat.kapandi === 1, JSON.stringify(k));
  sonuc("E3: çoklu yayında sözü çoklu yayının kesileceğini söylüyor", !!k.coklu && k.coklu.soru[0][1] === "masaustu.yayindaKapatCoklu" && k.vazgec.soru[0][1] === "masaustu.yayindaKapatObs", JSON.stringify(k));
  sonuc("E3: karşı örnek: yayın yokken (ya da durum okunamazken) sormadan kapanıyor", !!k.yok && k.yok.soru.length === 0 && k.yok.kapandi >= 1 && k.bozuk.soru.length === 0 && k.bozuk.kapandi >= 1, JSON.stringify(k));
  const ana = fs.readFileSync(path.join(KOK, "masaustu", "ana.mjs"), "utf8");
  sonuc("E3: tepsideki 'Tamamen kapat' bu yoldan gidiyor; Windows kapanışı engellenmiyor (çıkış olayları durdurulmuyor)", /T\("masaustu\.tamamenKapat"\), click: \(\) => kapatIste\(\)/.test(ana) && !/(before-quit|will-quit|query-session-end)"[^\n]*preventDefault/.test(ana));
}

// ---------- E4: boşta YouTube'a hiç istek gitmez ----------
async function bostaHak({ sonuc }, tmp) {
  const kapi = await new Promise((c) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => c(p)); }); });
  const r = await calistir(tmp, "e4", `
    const { sahteYoutubeAc, SAHTE_KANAL } = await import(${url("araclar", "sahte-youtube.mjs")}), yt = await sahteYoutubeAc(${kapi}); yt.erisimler.add("deneme-jetonu");
    const { kaynakKoy } = await import(${url("sunucu", "yayin-durumu.js")}), { wss } = await import(${url("sunucu", "yayin.js")});
    const { sohbetKur } = await import(${url("sunucu", "sohbet.js")}), { parca } = await import(${url("sunucu", "baglantilar", "youtube.js")});
    let canli = false; kaynakKoy("obs", () => canli);
    const ws = { yetkili: true, yerel: true, readyState: 1, OPEN: 1, dil: "tr", send() {} }; wss.clients.add(ws); const S = sohbetKur({ P: {} });
    const durum = [], olay = []; let izleyici, jetonVar = true;
    const ctx = { jeton: async () => (jetonVar ? "deneme-jetonu" : ""), hesap: () => ({ ad: "x", kimlik: SAHTE_KANAL.id }), olay: (o) => olay.push(o), durum: (d) => durum.push(d), izleyici: (v) => { izleyici = v; }, onizleme() {}, durduruldu: () => false };
    const olc = async (ms) => { const n = yt.apiIstekleri(); await uyu(ms); return yt.apiIstekleri() - n; };
    const p = parca.baslat(ctx), bosta = await olc(4000), bostaDurum = durum.at(-1);
    S.mesaj(ws, { tip: "sohbetIste", acik: true }); const sohbetAcik = await olc(4000);
    S.mesaj(ws, { tip: "sohbetIste", acik: false }); await uyu(100); const sohbetKapali = await olc(4000);
    S.mesaj(ws, { tip: "sohbetIste", acik: true }); wss.clients.delete(ws); await uyu(100); const kopanCihaz = await olc(4000); wss.clients.add(ws); S.mesaj(ws, { tip: "sohbetIste", acik: false });
    canli = true; const yayinda = await olc(4000);
    yt.yayinAc({ izleyici: 7 }); const bulundu = await bekle(() => izleyici === 7, 5000); yt.sohbet("merhaba", { ad: "Biri" }); const sohbet = await bekle(() => olay.some((o) => o.metin === "merhaba"), 5000);
    canli = false; const surer = await olc(3000); // platformdaki yayın bitene kadar yayın içi yoklama aynı
    yt.yayinKapat(); await bekle(() => izleyici === null, 6000); await uyu(400); const sonra = await olc(4000); p.durdur();
    jetonVar = false; durum.length = 0; const g = parca.baslat(ctx); await uyu(500); g.durdur();
    return { bosta, bostaDurum, sohbetAcik, sohbetKapali, kopanCihaz, yayinda, bulundu, sohbet, surer, sonra, gecersiz: durum };`, { YONGA_SAHTE_YOUTUBE: "http://127.0.0.1:" + kapi });
  const b = JSON.stringify(r);
  sonuc("E4: yayın yokken ve Sohbet kapalıyken YouTube'a istek 0; bağlantı 'bağlı' görünüyor", r.bosta === 0 && r.bostaDurum === "bagli", b);
  sonuc("E4: Sohbet açıkken seyrek arama var; kapanınca ve bakan cihaz kopunca 0", r.sohbetAcik >= 1 && r.sohbetAcik <= 4 && r.sohbetKapali === 0 && r.kopanCihaz === 0, b);
  sonuc("E4: OBS yayındayken arama, sohbet ve izleyici sayısı çalışıyor; platformdaki yayın sürdükçe sürüyor", r.yayinda >= 1 && r.yayinda <= 4 && r.bulundu && r.sohbet && r.surer >= 3, b);
  sonuc("E4: yayın bitince istek yine 0", r.sonra === 0, b);
  sonuc("E4: girişi düşmüş hesap boşta 'bağlı' görünmüyor", !r.gecersiz.includes("bagli"), b);
}

export async function yayinDenemeleri({ sonuc, baslik }, sadece = "") {
  baslik("Yayın sırasında (kart YD Parça E)");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-yayin-"));
  try {
    for (const [ad, f] of [["E1", kisaKopma], ["E2", kopanPlatform], ["E3", yayindaKapatma], ["E4", bostaHak]]) {
      if (sadece && sadece !== ad) continue;
      try { await f({ sonuc }, tmp); } catch (h) { sonuc(`${ad}: deneme yarıda kaldı`, false, h && h.message); }
    }
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Windows tutuyorsa kalsın */ } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0; const i = process.argv.indexOf("--sadece");
  await yayinDenemeleri({ baslik: (b) => console.log(b), sonuc: (ad, ok, bilgi) => { if (!ok) kaldi++; console.log(`  ${ok ? "GEÇTİ" : "KALDI"} ${ad}${!ok && bilgi ? " — " + bilgi : ""}`); } }, i > 0 ? process.argv[i + 1] : "");
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nHepsi GEÇTİ"); process.exitCode = kaldi ? 1 : 0;
}

export { calistir }; // ayrı süreç düzeneği guvenlik-son-duzeltmeler.mjs ile ortak
