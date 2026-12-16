// Güvenlik denetimi, "yeni sürüm var" haberi (kart YD C; sunucu/surum-bildirimi.js): günde tek istek, kendini tanıtmaz, cevaba güvenmez,
// aksilikte susar, kapalıyken istek atmaz, yayındayken bekler, sadece bilgisayara haber verir; yazılar davranışı doğru anlatır.
// Programın kendi kodu ayrı süreçte, geçici veri klasöründe, kuru çalışır; GitHub'ın yerine sahte sunucu (127.0.0.1). Gerçek adrese istek
// atılmaz: gerçek adresin denendiği maddede ağ çağrısı (fetch) taklittir.
// Tek başına: node araclar/guvenlik-surum.mjs (guvenlik-denetim.mjs de çağırır).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { calistir } from "./guvenlik-yayin.mjs";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (...ad) => JSON.stringify(pathToFileURL(path.join(KOK, ...ad)).href);
const oku = (...ad) => fs.readFileSync(path.join(KOK, ...ad), "utf8");
const SURUM = JSON.parse(oku("package.json")).version, [B, O] = SURUM.split(".").map(Number);
const YENI = `${B}.${O + 10}.0`, ARA = `${B}.${O + 9}.9`; // yazı sırasıyla ARA daha büyük görünür, sayı sırasıyla YENI büyük
const etiket = (...l) => JSON.stringify(l.map((t) => ({ tag_name: t, draft: false, prerelease: true, body: "ACIKLAMA", html_url: "https://kotu.ornek/" })));

// Ayrı süreçte: sahte GitHub (cevap: durum, başlıklar, gövde), sahte pencereler, hızlı saat. kod bunların üstünde çalışır.
const ORTAM = `const http = await import("node:http"); const istekler = []; let cevap = { durum: 200, govde: "[]" };
  const s = http.createServer((i, c) => { istekler.push({ yol: i.url, yontem: i.method, bas: i.headers }); if (cevap.asili) { c.writeHead(200); return c.write("["); }
    c.writeHead(cevap.durum, cevap.bas || { "content-type": "application/json" }); c.end(cevap.govde); });
  await new Promise((c) => s.listen(0, "127.0.0.1", c)); const kapi = s.address().port; process.env.YONGA_SAHTE_SURUM = "http://127.0.0.1:" + kapi;
  const { surumBildirimiKur } = await import(${url("sunucu", "surum-bildirimi.js")}), { wss } = await import(${url("sunucu", "yayin.js")}), { kaynakKoy } = await import(${url("sunucu", "yayin-durumu.js")});
  const istemci = (ek) => { const c = { yetkili: true, readyState: 1, OPEN: 1, gelen: [], send(v) { this.gelen.push(JSON.parse(v)); }, ...ek }; wss.clients.add(c); return c; };
  const pc = istemci({ yerel: true }), son = (c) => c.gelen.filter((m) => m.tip === "surumDurumu").pop(), haber = (c) => c.gelen.filter((m) => m.bildir).map((m) => m.yeni);
  let an = Date.now(); const D = surumBildirimiKur.bind(null, { ilkMs: 20, tikMs: 20, saat: () => an }), sor = (p, c = pc) => p.mesaj(c, { tip: "surumIste" });`;

export async function surumDenemeleri({ sonuc, baslik }) {
  baslik("Yeni sürüm haberi (kart YD C)");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-surum-"));
  const dene = async (ad, f) => { try { await f(); } catch (h) { sonuc(`${ad}: deneme yarıda kaldı`, false, h && h.message); } };
  try {
    await dene("yeni sürüm", async () => {
      const liste = JSON.stringify([...JSON.parse(etiket("v" + ARA, "v" + YENI, `v${B + 5}.0.0"><b>`, `v${B + 5}.0`, `v${B + 5}.0.0-rc1`, 99, null)), null, { tag_name: `v${B + 9}.0.0`, draft: true }]);
      const r = await calistir(tmp, "yeni", `${ORTAM} cevap.govde = ${JSON.stringify(liste)};
        const tel = istemci({ sifreli: true, cihaz: { id: "t" } }), dn = istemci({ yerel: true, deneme: true }), ekran = istemci({ rol: "ekran" }), sormayan = istemci({ yerel: true });
        const p = D(); for (const c of [tel, dn]) { sor(p, c); p.mesaj(c, { tip: "surumAyar", acik: false }); }
        await bekle(() => istekler.length); await uyu(200); const penceresiz = haber(pc).length; sor(p); await bekle(() => haber(pc).length); await uyu(300);
        const gun1 = { istek: istekler.length, haber: haber(pc), durum: son(pc) }; an += 25 * 3600e3; await bekle(() => istekler.length > 1); await uyu(200);
        return { penceresiz, gun1, ertesi: { istek: istekler.length, haber: haber(pc) }, ilk: istekler[0], oteki: [tel, dn, ekran, sormayan].map((c) => c.gelen.length), hepsi: JSON.stringify(pc.gelen), disk: fs.readFileSync(path.join(V, "surum-bildirimi.json"), "utf8") };`);
      sonuc("En büyük geçerli sürüm sayı sayı bulunuyor (ön sürüm sayılır; taslak, ekli ve bozuk etiket sayılmaz)", r.gun1.durum.yeni === YENI, JSON.stringify(r.gun1));
      sonuc("Aynı gün tek istek, ertesi gün bir daha; aynı sürümün haberi bir kez; pencere yokken bekliyor", r.penceresiz === 0 && r.gun1.istek === 1 && r.ertesi.istek === 2 && r.ertesi.haber.join() === YENI, JSON.stringify([r.penceresiz, r.gun1, r.ertesi]));
      sonuc("Telefona, 'Cihazı dene' bağlantısına, ekran sayfasına haber gitmiyor; telefon anahtarı değiştiremiyor", r.oteki.every((n) => n === 0) && JSON.parse(r.disk).acik === true, JSON.stringify(r.oteki));
      const b = r.ilk.bas, izinli = ["host", "connection", "user-agent", "accept", "accept-language", "accept-encoding", "sec-fetch-mode"];
      sonuc("İstek kendini tanıtmıyor: sürüm, dil, bilgisayar bilgisi, kimlik yok; tanıtım başlığı sadece program adı", r.ilk.yontem === "GET" && r.ilk.yol === "/releases?per_page=10" && b["user-agent"] === "yongastream" &&
        (b["accept-language"] || "*") === "*" && Object.keys(b).every((x) => izinli.includes(x)) && !JSON.stringify(b).includes(SURUM), JSON.stringify(r.ilk));
      sonuc("Cevaptaki açıklama ve adres pencereye gitmiyor, saklanmıyor", !/ACIKLAMA|kotu\.ornek|<b>/.test(r.hepsi + r.disk));
      const r2 = await calistir(tmp, "yeni", `${ORTAM} an += 26 * 3600e3; const p = D(); sor(p); await uyu(300); const ayni = { istek: istekler.length, yeni: son(pc).yeni, haber: haber(pc).length };
        an -= 400 * 24 * 3600e3; await bekle(() => istekler.length, 3000); return { ayni, geri: istekler.length };`);
      sonuc("Program yeniden açılınca aynı gün istek yok, haber tekrarlanmıyor, Hakkında'daki satır duruyor", r2.ayni.istek === 0 && r2.ayni.haber === 0 && r2.ayni.yeni === YENI, JSON.stringify(r2));
      sonuc("Bilgisayarın saati geri alınınca bakış kilitlenmiyor", r2.geri === 1, JSON.stringify(r2));
    });
    await dene("aynı/eski sürüm ve aksilikler", async () => {
      const buyuk = etiket("v" + YENI).slice(0, -1) + "," + JSON.stringify({ x: "y".repeat(3 * 1024 * 1024) }) + "]";
      const haller = { ayni: { durum: 200, govde: etiket("v" + SURUM) }, eski: { durum: 200, govde: etiket("v0.0.1") }, bos: { durum: 200, govde: "[]" }, json: { durum: 200, govde: "<html>" }, nesne: { durum: 200, govde: `{"tag_name":"v${YENI}"}` },
        yok: { durum: 404, govde: etiket("v" + YENI) }, cokIstek: { durum: 403, govde: "{}" }, sunucu: { durum: 500, govde: "" }, buyuk: { durum: 200, govde: buyuk }, asili: { asili: true } };
      for (const [ad, c] of Object.entries(haller)) {
        fs.writeFileSync(path.join(tmp, "cevap.json"), JSON.stringify(c));
        const r = await calistir(tmp, "hal-" + ad, `${ORTAM} cevap = JSON.parse(fs.readFileSync(${JSON.stringify(path.join(tmp, "cevap.json"))}, "utf8")); const p = D(); sor(p); await bekle(() => istekler.length); await uyu(${ad === "asili" ? 11000 : 400}); sor(p);
          return { istek: istekler.length, yeni: son(pc).yeni, haber: haber(pc).length };`);
        sonuc(`Cevap "${ad}": haber yok, yeniden istek yok, kayda hata düşmüyor`, r.istek === 1 && r.yeni === "" && r.haber === 0 && !/hata|uyarı|⚠|Reddedilen/i.test(r.cikti), JSON.stringify(r).slice(0, 400));
      }
      const r = await calistir(tmp, "yonlendirme", `${ORTAM} let oteki = 0; const h = http.createServer((i, c) => { oteki++; c.end(${JSON.stringify(etiket("v" + YENI))}); }); await new Promise((c) => h.listen(0, "127.0.0.1", c));
        cevap = { durum: 302, bas: { location: "http://127.0.0.1:" + h.address().port + "/" }, govde: "" }; const p = D(); sor(p); await bekle(() => istekler.length); await uyu(400); return { oteki, yeni: son(pc).yeni };`);
      sonuc("Yönlendirme izlenmiyor", r.oteki === 0 && r.yeni === "", JSON.stringify(r));
      const n = await calistir(tmp, "internetsiz", `${ORTAM} await new Promise((c) => s.close(c)); const p = D(); await bekle(() => fs.existsSync(path.join(V, "surum-bildirimi.json"))); await uyu(400); sor(p); return { m: son(pc) };`);
      sonuc("İnternet yokken sessiz", n.m.yeni === "" && n.m.acik === true && !/hata|uyarı|Reddedilen/i.test(n.cikti), JSON.stringify(n));
    });
    await dene("kapalı ayar", async () => {
      fs.mkdirSync(path.join(tmp, "kapali")); fs.writeFileSync(path.join(tmp, "kapali", "surum-bildirimi.json"), JSON.stringify({ acik: false, yeni: YENI }));
      const r = await calistir(tmp, "kapali", `${ORTAM} cevap.govde = ${JSON.stringify(etiket("v" + YENI))}; const p = D(); sor(p); await uyu(400); const kapali = { istek: istekler.length, m: son(pc), haber: haber(pc).length };
        p.mesaj(pc, { tip: "surumAyar", acik: "evet" }); const bozuk = son(pc).acik; p.mesaj(pc, { tip: "surumAyar", acik: true }); await bekle(() => haber(pc).length); const acik = { istek: istekler.length, haber: haber(pc) };
        p.mesaj(pc, { tip: "surumAyar", acik: false }); const sonra = son(pc); an += 25 * 3600e3; await uyu(300); return { kapali, bozuk, acik, sonra, istek: istekler.length, disk: JSON.parse(fs.readFileSync(path.join(V, "surum-bildirimi.json"), "utf8")).acik };`);
      sonuc("Anahtar kapalıyken istek yok, haber yok, satır yok", r.kapali.istek === 0 && r.kapali.haber === 0 && r.kapali.m.acik === false && r.kapali.m.yeni === "", JSON.stringify(r.kapali));
      sonuc("Açılınca bakıyor; yeniden kapatılınca ertesi gün de istek yok, ayar diskte", r.bozuk === false && r.acik.istek === 1 && r.acik.haber.join() === YENI && r.sonra.yeni === "" && r.istek === 1 && r.disk === false, JSON.stringify(r));
    });
    await dene("yayındayken", async () => {
      const r = await calistir(tmp, "yayin", `${ORTAM} cevap.govde = ${JSON.stringify(etiket("v" + YENI))}; let y = true; kaynakKoy("obs", () => y); const p = D(); sor(p); await bekle(() => istekler.length); await uyu(400);
        const yayinda = haber(pc).length; y = false; await bekle(() => haber(pc).length); return { yayinda, sonra: haber(pc) };`);
      sonuc("Yayındayken haber bekliyor, yayın bitince çıkıyor", r.yayinda === 0 && r.sonra.join() === YENI, JSON.stringify(r));
    });
    await dene("adres", async () => {
      const kod = (ilk) => `const l = []; globalThis.fetch = async (a, o) => { l.push([String(a), o.redirect]); return { status: 404, body: null }; }; ${ilk}
        const { surumBildirimiKur } = await import(${url("sunucu", "surum-bildirimi.js")}); surumBildirimiKur({ ilkMs: 20, tikMs: 20 }); await uyu(400); return { l };`;
      const kuru = await calistir(tmp, "adres-kuru", kod("")), disari = await calistir(tmp, "adres-disari", kod(`process.env.YONGA_SAHTE_SURUM = "http://kotu.ornek:8080";`));
      const gercek = await calistir(tmp, "adres-gercek", kod(`process.env.YONGA_SAHTE_SURUM = "http://127.0.0.1:9999";`), { YONGA_KURU: "" });
      sonuc("Kuru çalışmada gerçek adrese istek yok; sahte adres sadece 127.0.0.1", !kuru.l.length && !disari.l.length, JSON.stringify([kuru.l, disari.l]));
      sonuc("Deneme dışında adres sabit, ortam değişkeniyle değişmiyor", JSON.stringify(gercek.l) === JSON.stringify([["https://api.github.com/repos/yongasoft/yongastream/releases?per_page=10", "error"]]), JSON.stringify(gercek.l));
      const h = oku("arayuz", "js", "hakkinda.js");
      sonuc("İndirme sayfası sabit adres", /SURUM_SAYFASI = "https:\/\/github\.com\/yongasoft\/yongastream\/releases"/.test(h) && /window\.open\(SURUM_SAYFASI,/.test(h));
    });
    await dene("yazılar", async () => {
      const eksik = [], ESKI = /güncelleme denetimi|no update check|not check for updates|keine Update-Prüfung|no busca actualizaciones|ni recherche de mises à jour|tidak ada pemeriksaan pembaruan|アップデートの確認も|não há verificação de atualizações|проверки обновлений/i;
      for (const d of ["tr", "en", "de", "es", "fr", "id", "ja", "pt-br", "ru"]) {
        const j = JSON.parse(oku("arayuz", "dil", d + ".json")), k = oku("masaustu", "kurulum", `license_${d.replace("br", "BR").replace("-", "_")}.txt`), ad = j["a.hakkinda.haberVer"];
        if (ESKI.test(JSON.stringify(j) + k)) eksik.push(d + ": eski söz");
        for (const [yer, m] of [["Rehber", j["h.rehber.veriInternet"]], ["kurulum", k]]) if (![ad, "GitHub", "IP"].every((x) => m.includes(x))) eksik.push(d + " " + yer);
      }
      for (const f of ["README.md", "README.tr.md", "PRIVACY.md", "PRIVACY.tr.md", "SECURITY.md", "github-hazirlik/SURUM-SAYFASI.md"]) if (fs.existsSync(path.join(KOK, f)) && (ESKI.test(oku(f)) || !oku(f).includes("GitHub"))) eksik.push(f);
      for (const f of ["PRIVACY.md", "PRIVACY.tr.md"]) if (!oku(f).includes("api.github.com/repos/yongasoft/yongastream/releases")) eksik.push(f + " adres");
      sonuc("Yazılar (Rehber ve kurulum dokuz dilde, README, PRIVACY, SECURITY): ne gittiği ve kapatma yolu yazıyor, 'güncelleme denetimi yok' kalmadı", !eksik.length, eksik.join(" | "));
    });
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Windows tutuyorsa kalsın */ } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0;
  await surumDenemeleri({ baslik: (b) => console.log(b), sonuc: (ad, ok, bilgi) => { if (!ok) kaldi++; console.log(`  ${ok ? "GEÇTİ" : "KALDI"} ${ad}${!ok && bilgi ? " — " + bilgi : ""}`); } });
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nHepsi GEÇTİ"); process.exitCode = kaldi ? 1 : 0;
}
