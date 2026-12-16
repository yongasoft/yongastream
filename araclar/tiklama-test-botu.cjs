// Tıklama bekçisinin Test botu senaryoları (iş kartı KT; tiklama-senaryolar.cjs listesine ekler; tek başına: -- --senaryo KT-1,KT-2).
//   KT-1  bilgisayar: Ayarlar → Genel → "Test botu" kartı; en çok iki yazılı düğme (Kontrol et, Test botunu çalıştır) + kopyala simgesi.
//         "Kontrol et" → en az 10 satır (oldu/dikkat/hata/atlandı), özet rozeti; "Ayrıntıyı kopyala" panoya koyar; kopyalanan metinde
//         veri klasörü yolu, cihaz adı, sahne/kaynak adı yok. İz yok: yoklamadan önce ve sonra veri klasörünün dosya listesi ve içeriği aynı
//         (günlük ve ayar geçmişi dahil).
//   KT-2  bilgisayar: "Test botunu çalıştır" → pencere ne yapacağını sayar; onay kutusu işaretlenmeden Başlat kapalı; Vazgeç hiçbir şey
//         göndermez; işaretleyip Başlat → OBS denemesi gider, rapor (OBS denemesi grubu) gelir, kopyalanır; kalan varken "Kalanları
//         temizle" görünür ve temizleme isteğini gönderir. (OBS'in davranışı sahte OBS'in yazılır kipiyle saldırı denemesi 50'de.)
//   KT-3  bilgisayar denemesi (kuru çalışma; gerçek tuş, program, ses yok): onay penceresi "dokunma" der; Başlat'tan sonra giden tuşlar sadece
//         izinli liste ve sayım tutuyor; pencere, ses, program açılıp kapandı; veri klasörü önce/sonra aynı; raporda kişisel iz yok.
//         Pencere öne gelmezse hiç tuş gitmez; arada önden giderse kalan tuş gitmez; program açılamazsa da açılanlar kapanır. Gerçek
//         deneme penceresi (masaustu/test-penceresi.mjs) görünmeden açılır: sayfanın tuş sayması, sesin başlayıp bitmesi, kapanması.
//         OBS bağlıyken hiçbir harf gitmez, tuş satırları "atlandı"; ses çalarken pencere kapanırsa deneme takılmaz (TB).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { uyu } = require("./pencere-ortak.cjs");

const bekle = async (k, ifade, ms = 4000) => { for (let t = 0; t < ms; t += 100) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); } return false; };
const PERDE = `[].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor)`;
const KART = `document.getElementById("deneIcerik")`;
const yaziliDugmeler = `[].slice.call(${KART}.querySelector(".satir").querySelectorAll(".dugme")).filter(function (b) { return __tk.gor(b) && b.textContent.trim(); })`;
// Veri klasörü: kopya ortamın geçici klasöründe (KOPYA_PROFIL'in yanı)
const VERI = process.env.KOPYA_PROFIL ? path.join(path.dirname(process.env.KOPYA_PROFIL), "veri") : "";
function veriOzeti() {
  const l = [];
  (function gez(d, on) {
    for (const ad of fs.readdirSync(d).sort()) {
      const y = path.join(d, ad), s = fs.statSync(y);
      if (s.isDirectory()) gez(y, on + ad + "/");
      else l.push(on + ad + ":" + crypto.createHash("sha256").update(fs.readFileSync(y)).digest("hex").slice(0, 12));
    }
  })(VERI, "");
  return l.join("\n");
}
async function kartAc(k) {
  await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar"); return true; })()`);
  return bekle(k, `${KART} && __tk.gor(${KART}) && ${KART}.querySelector(".satir .dugme")`, 6000);
}

async function kt1(k) {
  const l = [];
  if (!VERI || !fs.existsSync(VERI)) return "kopya ortamın veri klasörü bulunamadı";
  if (!(await kartAc(k))) return "Ayarlar → Genel'de Test botu kartı görünmedi";
  const bas = await k.js(`(function () { var h = ${KART}.parentNode.querySelector("h2"); return h ? h.textContent.trim() : ""; })()`);
  if (bas !== (await k.js(`T("a.testBotu.baslik")`))) l.push("kartın başlığı \"Test botu\" değil: " + bas);
  const adlar = await k.js(`${yaziliDugmeler}.map(function (b) { return b.textContent.trim(); })`);
  if (!adlar || adlar.length !== 2) l.push("yazılı düğme sayısı 2 değil: " + JSON.stringify(adlar));
  // Dakikayı geçen bir tur olmasın diye saniyenin başında başlanır; günlük toplu yazımı (bilgi) 2 sn bekler
  await uyu(2500);
  const once = veriOzeti();
  if ((await k.tikla(`$${yaziliDugmeler}.filter(function (b) { return b.textContent.trim() === T("a.testBotu.kontrol"); })[0]`)) !== "tamam") return l.concat("\"Kontrol et\"e basılamadı").join(" | ");
  if (!(await bekle(k, `DENE && !deneCalisiyor`, 70000))) return l.concat("yoklama 70 sn içinde bitmedi").join(" | ");
  const r = await k.js(`(function () { return { n: DENE.liste.length, durumlar: DENE.liste.map(function (s) { return s.durum; }),
    ozet: !!${KART}.querySelector(".satir .rozet"), grup: ${KART}.querySelectorAll(".p-acilir, details").length, metin: deneMetni() }; })()`);
  if (r.n < 10) l.push("satır sayısı 10'dan az: " + r.n);
  const bilinmeyen = r.durumlar.filter((d) => !["iyi", "uyari", "hata", "atlandi"].includes(d));
  if (bilinmeyen.length) l.push("bilinmeyen durum: " + bilinmeyen.join(","));
  if (!r.ozet) l.push("özet rozeti yok");
  if (!r.grup) l.push("grup başlıkları çizilmedi");
  if (!/Program|Otomatik|OBS/.test(r.metin)) l.push("raporda yeni gruplar yok");
  await uyu(2500); // günlüğün toplu yazımı geçsin: yazılacak bir şey varsa diske düşsün
  const sonra = veriOzeti();
  if (sonra !== once) {
    const a = new Set(once.split("\n")), b = new Set(sonra.split("\n"));
    l.push("veri klasörü değişti: " + [...b].filter((x) => !a.has(x)).concat([...a].filter((x) => !b.has(x)).map((x) => "-" + x)).join(", "));
  }
  // Kişisel iz: veri yolu, cihaz adı, sahte OBS'in sahne/kaynak adları
  const iz = [VERI, VERI.replace(/\\/g, "/"), "Tıklama Denemesi Telefonu", "Oyun", "Mola", "Mikrofon", "Kamera", "127.0.0.1"].filter((x) => r.metin.includes(x));
  if (iz.length) l.push("kopyalanan metinde kişisel iz: " + iz.join(", "));
  // Kopyala
  await k.tikla(`$[].filter.call(${KART}.querySelectorAll(".satir .dugme"), function (b) { var a = T("a.dene.ayrintiyiKopyala"); return [b.getAttribute("aria-label"), b.getAttribute("data-ipucu"), b.title].indexOf(a) >= 0; })[0]`);
  if (!(await bekle(k, `document.body.textContent.indexOf(T("a.dene.raporPanoyaKopyalandi")) >= 0`, 3000))) l.push("kopyalandı bildirimi çıkmadı");
  k.adim("KT-1 Test botu: Kontrol et, satırlar, kopyala, iz yok", !l.length, l.join(" | "));
  return l.length ? l.join(" | ") : true;
}

async function kt2(k) {
  const l = [];
  try {
    if (!(await kartAc(k))) return "Ayarlar → Genel'de Test botu kartı görünmedi";
    // Giden testBotu mesajları sayılır (sunucuya yine gider)
    await k.js(`(function () { window.__kt2 = { giden: [], eski: baglanti.gonder };
      baglanti.gonder = function (m) { if (m && m.tip === "testBotu") window.__kt2.giden.push(m.islem); return window.__kt2.eski.apply(baglanti, arguments); }; return true; })()`);
    // Ayarlar yeniden açılınca (kartlar yeniden çizilir) sayfa oynamaz: dar satırlar ilk karede de dar, kaydırma yerinde. Oynarsa hemen
    // ardından gelen tıklama yandaki düğmeye düşer (15.12: KT-1'in ardından "Test botunu çalıştır" yerine "Kontrol et").
    const oyna = await k.js(`(async function () { var kare = function () { return new Promise(requestAnimationFrame); }, b = document.getElementById("bolum-ayar");
      ${KART}.querySelector(".satir").scrollIntoView({ block: "center" }); for (var i = 0; i < 20; i++) await kare();
      var l = [].slice.call(b.querySelectorAll("[id]")), boy = function () { return l.map(function (x) { return x.offsetHeight; }); };
      var h0 = boy(), s0 = b.scrollTop, iz = []; bolumAc("ayar");
      for (i = 0; i < 6; i++) { await kare(); boy().forEach(function (y, n) { if (y !== h0[n]) iz.push(l[n].id + " " + h0[n] + ">" + y); }); if (b.scrollTop !== s0) iz.push("kaydırma " + s0 + ">" + b.scrollTop); }
      return iz.slice(0, 6).join(", "); })()`);
    if (oyna) l.push("Ayarlar yeniden açılınca sayfa oynadı: " + oyna);
    const calistir = `$${yaziliDugmeler}.filter(function (b) { return b.textContent.trim() === T("a.testBotu.calistir"); })[0]`;
    if ((await k.tikla(calistir)) !== "tamam") return "\"Test botunu çalıştır\"a basılamadı";
    if (!(await bekle(k, `${PERDE}.length && ${PERDE}.pop().querySelector("input[type=checkbox]")`))) return "onay penceresi açılmadı";
    const p0 = await k.js(`(function () { var p = ${PERDE}.pop(); return { madde: p.querySelectorAll("li").length, basla: p.querySelector(".dugme.ana").disabled }; })()`);
    if (p0.madde < 4) l.push("pencere ne yapacağını saymıyor (" + p0.madde + " madde)");
    if (!p0.basla) l.push("onay işaretlenmeden Başlat açık");
    await k.tikla(`$[].filter.call(${PERDE}.pop().querySelectorAll(".dugme"), function (b) { return b.textContent.trim() === T("a.ayarMenusu.vazgec"); })[0]`);
    await uyu(300);
    if (await k.js(`${PERDE}.length > 0`)) l.push("Vazgeç pencereyi kapatmadı");
    if (await k.js(`window.__kt2.giden.length > 0`)) l.push("Vazgeç'ten sonra istek gitti");
    // İşaretle → Başlat açılır; kaldır → kapanır; işaretle → Başlat
    await k.tikla(calistir);
    if (!(await bekle(k, `${PERDE}.length && ${PERDE}.pop().querySelector("input[type=checkbox]")`))) return l.concat("onay penceresi ikinci kez açılmadı").join(" | ");
    await k.tikla(`$${PERDE}.pop().querySelector("label.onay")`);
    const ac = await k.js(`!${PERDE}.pop().querySelector(".dugme.ana").disabled`);
    await k.tikla(`$${PERDE}.pop().querySelector("label.onay")`);
    const kapa = await k.js(`${PERDE}.pop().querySelector(".dugme.ana").disabled`);
    if (!ac || !kapa) l.push("onay kutusu Başlat'ı açıp kapatmıyor (" + ac + "/" + kapa + ")");
    await k.tikla(`$${PERDE}.pop().querySelector("label.onay")`);
    await k.tikla(`$${PERDE}.pop().querySelector(".dugme.ana")`);
    if (!(await bekle(k, `window.__kt2.giden.indexOf("obs") >= 0`, 3000))) return l.concat("Başlat OBS denemesini göndermedi").join(" | ");
    if (!(await bekle(k, `!TB.calisiyor && DENE && DENE.baslik === T("a.testBotu.baslik")`, 60000))) return l.concat("deneme raporu 60 sn içinde gelmedi").join(" | ");
    const r = await k.js(`(function () { return { n: DENE.liste.length, grup: DENE.liste.filter(function (s) { return s.grup === T("sunucu.testBotu.grupObs"); }).length, metin: deneMetni() }; })()`);
    if (r.n < 2 || !r.grup) l.push("rapor satırları eksik: " + r.n + "/" + r.grup);
    const iz = [VERI, "Tıklama Denemesi Telefonu", "Oyun", "Mola", "Mikrofon", "127.0.0.1"].filter((x) => x && r.metin.includes(x));
    if (iz.length) l.push("raporda kişisel iz: " + iz.join(", "));
    // Kalan varken "Kalanları temizle"
    await k.js(`(function () { TB.kalan = 2; deneCiz(); return true; })()`);
    const temizle = `$${yaziliDugmeler}.filter(function (b) { return b.textContent.trim() === T("a.testBotu.temizle"); })[0]`;
    if ((await k.tikla(temizle)) !== "tamam") l.push("kalan varken \"Kalanları temizle\" yok");
    else if (!(await bekle(k, `window.__kt2.giden.indexOf("temizle") >= 0`, 3000))) l.push("\"Kalanları temizle\" isteği gitmedi");
    else if (!(await bekle(k, `!TB.calisiyor && TB.kalan === 0`, 30000))) l.push("temizlikten sonra düğme kalktı mı bilinmiyor (kalan " + (await k.js(`TB.kalan`)) + ")");
    k.adim("KT-2 Test botu: onay kutusu, Vazgeç, Başlat, rapor, temizle", !l.length, l.join(" | "));
    return l.length ? l.join(" | ") : true;
  } finally {
    await k.js(`(function () { if (window.__kt2) { baglanti.gonder = window.__kt2.eski; delete window.__kt2; } ${PERDE}.forEach(function (p) { if (p.kapat) p.kapat(); }); return true; })()`);
  }
}

const IZINLI = ["KeyJ", "KeyU", "KeyY", "\u011F", "KeyO"];
const KURU_DOSYA = "kuru-cagrilar.jsonl", SAHTE_DOSYA = "sahte-test-botu.json";
const kuruOku = () => { try { return fs.readFileSync(path.join(VERI, KURU_DOSYA), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; } };
const giden = (l) => l.flatMap((s) => (s.islev === "kisayolGonder" ? JSON.parse(s.arg)[0] : s.islev === "metinYaz" ? [...JSON.parse(s.arg)[0]] : []));
const olaylar = (l) => l.filter((s) => s.islev === "testBotu").map((s) => s.arg).join(",");
// Tuş, yazı ve test botu olayları dışında Windows'a giden iş (basılı tuş bırakma temizliktir)
const baska = (l) => [...new Set(l.map((s) => s.islev))].filter((x) => !["kisayolGonder", "metinYaz", "testBotu", "hepsiniBirak"].includes(x));
const veriOzetiSabit = () => veriOzeti().split("\n").filter((x) => !x.startsWith(KURU_DOSYA) && !x.startsWith(SAHTE_DOSYA)).join("\n");

async function kt3(k) {
  const l = [], sahte = path.join(VERI || ".", SAHTE_DOSYA), pencereler = path.join(VERI || ".", "sahte-pencereler.json");
  if (!VERI || !fs.existsSync(VERI)) return "kopya ortamın veri klasörü bulunamadı";
  const satir = (r, ad) => r.liste.find((s) => s.ad === r.adlar[ad]) || {};
  const rapor = async () => {
    if (!(await bekle(k, `!TB.calisiyor && DENE && DENE.baslik === T("a.testBotu.baslik")`, 90000))) return null;
    return k.js(`(function () { var a = {}; ["pencere", "makro", "otomasyon", "ses", "program", "ondekiAlgi", "kapatma", "sayac", "liste"].forEach(function (x) { a[x] = T("sunucu.testBotu." + x); });
      return { adlar: a, liste: DENE.liste.filter(function (s) { return s.grup === T("sunucu.testBotu.grupBilgisayar"); }), metin: deneMetni() }; })()`);
  };
  const dogrudan = async (durum) => {
    if (durum) fs.writeFileSync(sahte, JSON.stringify(durum)); else fs.rmSync(sahte, { force: true });
    const b = kuruOku().length;
    await k.js(`(function () { DENE = null; testBotuBaslat(["bilgisayar"]); return true; })()`);
    const r = await rapor();
    return { r, s: kuruOku().slice(b) };
  };
  try {
    fs.rmSync(sahte, { force: true });
    if (!(await kartAc(k))) return "Ayarlar → Genel'de Test botu kartı görünmedi";
    const adlar = await k.js(`${yaziliDugmeler}.map(function (b) { return b.textContent.trim(); })`);
    if (!adlar || adlar.length > 2) l.push("yazılı düğme sayısı 2'den çok: " + JSON.stringify(adlar));
    // OBS bağlıyken (kopya ortamın sahte OBS'i) hiçbir harf gitmez, tuş satırları "atlandı"; sonra OBS kapalı gibi
    const ob = await dogrudan();
    if (!ob.r || giden(ob.s).length || satir(ob.r, "makro").durum !== "atlandi" || satir(ob.r, "otomasyon").durum !== "atlandi" || satir(ob.r, "ses").durum !== "iyi" || ob.r.liste.some((x) => x.durum === "hata"))
      l.push("OBS bağlıyken: " + giden(ob.s).join() + " / " + JSON.stringify(ob.r && ob.r.liste).slice(0, 400));
    const obsAdres = async (adres) => k.js(`(baglanti.gonder({ tip: "obsAyarKaydet", otomatik: false, adres: ${JSON.stringify(adres)} }), true)`);
    fs.writeFileSync(pencereler, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: [] }));
    await obsAdres("ws://127.0.0.1:1");
    if (!(await bekle(k, "!baglanti.bagli", 8000))) l.push("OBS bağlantısı kesilmedi");
    await uyu(2500);
    const once = veriOzetiSabit(), b = kuruOku().length;
    await k.js("DENE = null; true");
    if ((await k.tikla(`$${yaziliDugmeler}.filter(function (b) { return b.textContent.trim() === T("a.testBotu.calistir"); })[0]`)) !== "tamam") return "\"Test botunu çalıştır\"a basılamadı";
    if (!(await bekle(k, `${PERDE}.length && ${PERDE}.pop().querySelector("input[type=checkbox]")`))) return "onay penceresi açılmadı";
    if (!(await k.js(`${PERDE}.pop().textContent.indexOf(T("a.testBotu.pcDokunma")) >= 0`))) l.push("pencere \"dokunma\" demiyor");
    if (kuruOku().length !== b) l.push("onaydan önce bilgisayara iş gitti");
    await k.tikla(`$${PERDE}.pop().querySelector("label.onay")`);
    await k.tikla(`$${PERDE}.pop().querySelector(".dugme.ana")`);
    const r = await rapor();
    if (!r) return l.concat("rapor 90 sn içinde gelmedi").join(" | ");
    const s = kuruOku().slice(b), g = giden(s);
    if (g.join() !== IZINLI.join()) l.push("giden tuşlar beklenen değil: " + g.join());
    if (baska(s).length) l.push("izinli liste dışında iş: " + baska(s).join());
    if (olaylar(s) !== "pencereAcildi,ses,programAcildi,programKapandi,pencereKapandi") l.push("olay sırası: " + olaylar(s));
    const kotu = r.liste.filter((x) => x.durum === "hata");
    if (kotu.length) l.push("raporda hata: " + JSON.stringify(kotu));
    for (const ad of Object.keys(r.adlar)) if (satir(r, ad).durum !== "iyi") l.push(ad + " satırı iyi değil: " + JSON.stringify(satir(r, ad)));
    if (!/4\/4/.test(satir(r, "makro").deger) || !/1\/1/.test(satir(r, "otomasyon").deger)) l.push("tuş sayımı tutmuyor");
    await uyu(2500);
    const sonra = veriOzetiSabit();
    if (sonra !== once) { const a = new Set(once.split("\n")); l.push("veri klasörü değişti: " + sonra.split("\n").filter((x) => !a.has(x)).join(", ")); }
    const iz = [VERI, "Tıklama Denemesi Telefonu", "Oyun", "Mola", "Mikrofon", "127.0.0.1", "winver", ".exe", "C:\\"].filter((x) => r.metin.includes(x));
    if (iz.length) l.push("raporda kişisel iz: " + iz.join(", "));

    // Pencere öne gelmiyor: hiç tuş gitmez, pencere kapanır, program açılmaz
    let d = await dogrudan({ onde: false });
    if (!d.r || giden(d.s).length || satir(d.r, "pencere").durum !== "hata" || olaylar(d.s) !== "pencereAcildi,pencereKapandi")
      l.push("öne gelmeyen pencerede: " + giden(d.s).join() + " / " + olaylar(d.s));
    // İki tuştan sonra başka pencere öne geldi: kalan tuş gitmez, deneme durur
    d = await dogrudan({ tusSonra: 2 });
    if (!d.r || giden(d.s).join() !== "KeyJ,KeyU" || satir(d.r, "makro").durum !== "hata" || olaylar(d.s) !== "pencereAcildi,pencereKapandi")
      l.push("pencere değişince durmadı: " + giden(d.s).join() + " / " + olaylar(d.s));
    // Program açılamadı: yine de pencere kapanır
    d = await dogrudan({ program: false });
    if (!d.r || satir(d.r, "program").durum !== "hata" || satir(d.r, "kapatma").durum !== "iyi" || !/pencereKapandi$/.test(olaylar(d.s))) l.push("program açılamayınca: " + olaylar(d.s));

    // Gerçek deneme penceresi, görünmeden (öne gelmez, Windows'a tuş gitmez: tuş Chromium'un içine verilir; denetimde ses kapalı)
    const { BrowserWindow } = require("electron"), { pathToFileURL } = require("url");
    const { testPenceresiKur } = await import(pathToFileURL(path.join(__dirname, "..", "masaustu", "test-penceresi.mjs")).href);
    const ham = new Set(BrowserWindow.getAllWindows());
    const p = await testPenceresiKur({ BrowserWindow, adres: () => new URL(process.env.KOPYA_PC).origin + "/", goster: false })({ baslik: "Deneme", metin: "Metin" });
    try {
      const w = BrowserWindow.getAllWindows().find((x) => !ham.has(x));
      if (!/^[1-9]\d*$/.test(p.no)) l.push("pencere numarası okunamadı: " + p.no);
      if (w.isVisible()) l.push("denetim penceresi görünür açıldı");
      for (const t of ["J", "U"]) { w.webContents.sendInputEvent({ type: "keyDown", keyCode: t }); w.webContents.sendInputEvent({ type: "keyUp", keyCode: t }); }
      await w.webContents.insertText("\u011F");
      let gel = null;
      for (let i = 0; i < 20; i++) { gel = await p.gelen(); if (gel.tuslar.length >= 2 && gel.yazi.includes("\u011F")) break; await uyu(100); }
      if (gel.tuslar.join() !== "KeyJ,KeyU" || !gel.yazi.includes("\u011F")) l.push("deneme penceresi tuşları saymadı: " + JSON.stringify(gel));
      if ((await p.sesCal()) !== true) l.push("deneme sesi başlayıp bitmedi");
    } finally { await p.kapat(); }
    if (p.acikMi()) l.push("deneme penceresi kapanmadı");
    // Ses çalarken kullanıcı pencereyi kapatır, sayfa çöker ya da donar: bekleyen iş biter, deneme takılı kalmaz
    for (const [ad, yap] of [["kapatılınca", (w2) => w2.close()], ["sayfa çökünce", (w2) => w2.webContents.forcefullyCrashRenderer()],
      ["sayfa donunca", (w2) => w2.webContents.executeJavaScript("for (;;) {}").catch(() => {})]]) {
      const ham2 = new Set(BrowserWindow.getAllWindows());
      const p2 = await testPenceresiKur({ BrowserWindow, adres: () => new URL(process.env.KOPYA_PC).origin + "/", goster: false })({ baslik: "Deneme", metin: "Metin" });
      const w2 = BrowserWindow.getAllWindows().find((x) => !ham2.has(x)), ses = p2.sesCal().then((x) => x, () => "hata");
      setTimeout(() => yap(w2), 50);
      const bitti = await Promise.race([ses, uyu(13000).then(() => "takıldı")]);
      if (bitti === true || bitti === "takıldı") l.push("ses çalarken pencere " + ad + ": " + bitti);
      p2.kapat();
      if (p2.acikMi()) l.push("deneme penceresi açık kaldı (" + ad + ")");
    }
    k.adim("KT-3 Test botu: bilgisayar denemesi", !l.length, l.join(" | "));
    return l.length ? l.join(" | ") : true;
  } finally {
    fs.rmSync(sahte, { force: true }); fs.rmSync(pencereler, { force: true });
    await k.js(`(baglanti.gonder({ tip: "obsAyarKaydet", otomatik: false, adres: ${JSON.stringify("ws://127.0.0.1:" + (Number(new URL(process.env.KOPYA_PC).port) + 2))} }), true)`);
    await bekle(k, "baglanti.bagli", 15000);
    await k.js(`(function () { ${PERDE}.forEach(function (p) { if (p.kapat) p.kapat(); }); return true; })()`);
  }
}

const senaryolar = [
  { ad: "KT-1 Test botu: Kontrol et, satırlar, kopyala, iz yok", cihaz: "bilgisayar", birKez: true, calis: kt1 },
  { ad: "KT-2 Test botu: onay kutusu, Vazgeç, Başlat, rapor, temizle", cihaz: "bilgisayar", birKez: true, calis: kt2 },
  { ad: "KT-3 Test botu: bilgisayar denemesi", cihaz: "bilgisayar", birKez: true, calis: kt3 },
];
module.exports = { senaryolar };
