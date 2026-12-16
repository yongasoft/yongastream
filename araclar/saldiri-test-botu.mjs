// Saldırı denemesi 50: Test botu (iş kartı KT; sunucu/test-botu.js, sunucu/dene.js). Yürütücü saldiri-denemesi.mjs.
// Sahte OBS yazılır kipte ve sahneleri tutarak (sahneTakip) çalışır; gerçek OBS'e dokunulmaz. Denenen:
//   - telefon (Sahip ve Normal) "testBotu" ve "kendiniDene" gönderirse ret; OBS'e hiçbir yazma isteği gitmez
//   - bozuk "islem" ret, yazma yok
//   - yayın ya da kayıt açıkken OBS'e hiçbir yazma isteği gitmez (deneme de temizlik de)
//   - bilgisayardan deneme: geçici sahne kurulur, kaynaklar kurulup geri okunur, sahne geçişi, temizlik; önce/sonra sahte OBS'in sahne,
//     kaynak listesi ve program sahnesi aynı; bütün istekler izin listesinde; silme/ayar istekleri sadece denemenin kendi öğelerine
//   - stüdyo kipinde program çıkışına dokunulmaz (sadece önizleme)
//   - rapor kişisel iz taşımaz (kullanıcının sahne/kaynak adı, veri yolu, adres yok)
//   - yarıda kalmış deneme: kalan sayılır, deneme başlamaz; "Kendini dene" sayıyı verir; temizle sadece işaretli öğeleri siler
//   - bilgisayar denemesi (Parça 3): telefon başlatamaz; yayın/kayıt açıkken tuş, pencere, program yok; bilgisayardan (kuru) giden tuşlar sadece
//     izinli liste, açılan her şey kapanır, raporda iz yok, kullanıcının makro/otomasyon/sayaç dosyaları aynı
//   - OBS açıkken (bağlı olsun olmasın; deneme sürerken açılsa da) hiçbir harf basılmaz: harf OBS'te kısayol olabilir
//   - deneme sürerken yayın, kayıt ya da sanal kamera açılırsa sahneye geçilmez; temizlik de sahne değiştirmez
import fs from "node:fs";
import path from "node:path";
import { KOK, VERI, girisYap, yazanSahip, komut, istek, calis, deneme } from "./saldiri-ortak.mjs";
import { obsluDeneme } from "./saldiri-obs-kapisi.mjs";
import { calistir } from "./guvenlik-yayin.mjs";

// Sunucu dosyasından okunur (modülü yüklemek sunucu parçalarını açardı)
const kaynak = fs.readFileSync(path.join(KOK, "sunucu", "test-botu.js"), "utf8");
const sabit = (ad) => JSON.parse(new RegExp(`export const ${ad} = ("[^"]*")`).exec(kaynak)[1]);
const ISTEKLER = JSON.parse(/export const ISTEKLER = (\[[^\]]*\])/.exec(kaynak)[1].replace(/\s+/g, " "));
const TEST_SAHNE = sabit("TEST_SAHNE"), TEST_ON = sabit("TEST_ON"), TEST_IZ = sabit("TEST_IZ");
const GIZLI_AD = "Özel Sahne Adı 50"; // kullanıcının sahnesi: rapora girmemeli

export async function bolum50() {
if (!calis(50)) return;
const d = deneme(50, "Test botu (KT): sadece bilgisayar; yayın/kayıt açıkken OBS'e yazmaz; sadece kendi öğelerini kurar ve siler; iz yok");
// Kurulu programda olmayan dosyalar (package.json build.files "!…") okunamazken rapor yanlış kırmızı vermez: sürüm satırı bitig.js'e bağlıydı
{
  const haric = JSON.parse(fs.readFileSync(path.join(KOK, "package.json"), "utf8")).build.files.filter((f) => f[0] === "!" && !f.includes("node_modules")).map((f) => f.slice(1));
  const r = await calistir(VERI, "paketli-rapor", `const KOK = ${JSON.stringify(KOK)}, haric = ${JSON.stringify(haric)}, asil = fs.readFileSync, yok = [];
    fs.readFileSync = (d, ...x) => { const g = typeof d === "string" ? path.relative(KOK, d).split(path.sep).join("/") : ""; if (haric.some((k) => path.matchesGlob(g, k))) { yok.push(g); throw Object.assign(new Error("ENOENT"), { code: "ENOENT" }); } return asil(d, ...x); };
    const { deneKur } = await import("./dene.js"), { PROGRAM_SURUM } = await import("./ayarlar.js"), gelen = [];
    const P = { baglanti: { agMesaji: () => ({}), cihazListesi: () => ({ liste: [] }) } };
    await deneKur({ obs: { bagli: false }, P, sertifika: {} }).mesaj({ yerel: true, dil: "tr", readyState: 1, OPEN: 1, bufferedAmount: 0, send: (v) => gelen.push(JSON.parse(v)) }, { istek: 1 });
    return { surum: PROGRAM_SURUM, yok, program: (gelen[0].liste || []).filter((x) => x.grup === "Program") };`).catch((h) => ({ program: [], hata: h.message }));
  const s = r.program.find((x) => x.ad === "Sürüm");
  d.kontrol("Kurulu programda olmayan dosyalar yokken rapor: sürüm satırı yeşil ve sadece program sürümü, Program bölümünde hata yok", !!s && s.durum === "iyi" && s.deger === r.surum
    && r.program.length >= 5 && !r.program.some((x) => x.durum === "hata"), JSON.stringify(r).slice(0, 400));
}
await obsluDeneme(d, async ({ sahte, pc, yazan }) => {
  sahte.ayarla({ sahneTakip: true });
  sahte.sahneKur(GIZLI_AD);
  const durum = () => { const s = sahte.durum(); return JSON.stringify({ s: s.sahneler.map((x) => x.sceneUuid).sort(), g: s.girisler.map((x) => x.inputUuid).sort(), p: s.program || null, o: s.onizleme || null }); };
  const dene = (c, islem, ms = 30000) => istek(c, { tip: "testBotu", islem, istek: 50 }, "testBotuSonuc", ms);

  // ---- Telefon: Sahip ve Normal reddedilir, OBS'e yazılmaz
  for (const rol of [yazanSahip(), "normal"]) {
    const c = await girisYap(rol);
    if (!c) { d.kontrol(`${rol} cihaz girdi`, false); continue; }
    const b = sahte.ayrinti.length;
    const r1 = await dene(c, "obs", 5000), r2 = await dene(c, "temizle", 5000), r3 = await istek(c, { tip: "kendiniDene", istek: 51 }, "deneSonuc", 5000);
    d.kontrol(`${rol} telefon testBotu (obs, temizle) ve kendiniDene gönderemez; OBS'e yazılmaz`,
      !!r1 && !!r1.hata && !r1.liste && !!r2 && !!r2.hata && !r2.liste && !!r3 && !!r3.hata && !r3.liste && !yazan(b).length,
      JSON.stringify([r1, r2, r3]).slice(0, 200) + " " + yazan(b).map((x) => x.tur).join(","));
    c.kapat();
  }

  // ---- Bilgisayar denemesi (Parça 3): kuru çalışmada bilgisayara giden işler kuru-cagrilar.jsonl'da
  const kuru = () => { try { return fs.readFileSync(path.join(VERI, "kuru-cagrilar.jsonl"), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; } };
  const tuslar = (is) => is.flatMap((x) => (x.islev === "kisayolGonder" ? JSON.parse(x.arg)[0] : x.islev === "metinYaz" ? [JSON.parse(x.arg)[0]] : []));
  const isler = (bas) => kuru().slice(bas).filter((x) => x.islev !== "hepsiniBirak");
  for (const rol of [yazanSahip(), "normal", "kilitli"]) {
    const c = await girisYap(rol);
    if (!c) { d.kontrol(`${rol} cihaz girdi (bilgisayar denemesi)`, false); continue; }
    const k0 = kuru().length, r = await dene(c, "bilgisayar", 3000);
    await new Promise((f) => setTimeout(f, 800));
    d.kontrol(`${rol} telefon bilgisayar denemesini başlatamaz: rapor yok, tuş/pencere/program yok`, !(r && r.liste) && !isler(k0).length, JSON.stringify([r, isler(k0)]).slice(0, 200));
    c.kapat();
  }
  for (const [ad, ac, kapa] of [["yayın", () => sahte.yayinBaslat(), () => sahte.yayinDurdur()], ["kayıt", () => sahte.kayitBaslat(), () => sahte.kayitDurdur()],
    ["sanal kamera", () => sahte.ayarla({ sanalKamera: true }), () => sahte.ayarla({ sanalKamera: false })]]) {
    ac();
    const k0 = kuru().length, r = await dene(pc, "bilgisayar");
    d.kontrol(`${ad} açıkken bilgisayar denemesi hiçbir iş yapmadı`, !!r && !!r.liste && r.liste.length === 1 && r.liste[0].durum === "uyari" && !isler(k0).length, JSON.stringify([r, isler(k0)]).slice(0, 200));
    kapa();
  }
  {
    const dosyalar = ["makrolar.json", "otomasyonlar.json", "sayaclar.json", "listeler.json", "programlar.json", "ayarlar.json"];
    const icerik = () => dosyalar.map((a) => { try { return fs.readFileSync(path.join(VERI, a), "utf8"); } catch { return ""; } }).join("|");
    const once = icerik(), k0 = kuru().length, b = sahte.ayrinti.length, r = await dene(pc, "bilgisayar", 60000), is = isler(k0);
    const tus = tuslar(is);
    const olay = is.filter((x) => x.islev === "testBotu").map((x) => x.arg).join();
    d.kontrol("Bilgisayar denemesi: rapor geldi, hata yok", !!r && !!r.liste && !r.liste.some((s) => s.durum === "hata"), JSON.stringify(r && (r.liste || r.hata)).slice(0, 300));
    d.kontrol("OBS bağlıyken hiçbir harf basılmadı, tuş satırları \"atlandı\"; geri kalanı çalıştı; açılan her şey kapandı", !tus.length
      && !!r && !!r.liste && r.liste.filter((s) => s.durum === "atlandi").length >= 2 && is.every((x) => x.islev === "testBotu")
      && olay === "pencereAcildi,ses,programAcildi,programKapandi,pencereKapandi", tus.join() + " / " + olay);
    const metin = JSON.stringify(r || {}), iz = [VERI, VERI.replace(/\\/g, "\\\\"), ".exe", "winver", ":\\\\", "127.0.0.1", GIZLI_AD].filter((x) => metin.includes(x));
    d.kontrol("Kullanıcının tanım dosyaları aynı, OBS'e yazılmadı, raporda iz yok", icerik() === once && !yazan(b).length && !iz.length, iz.join(", "));
  }

  // ---- Bozuk işlem
  {
    const b = sahte.ayrinti.length, sonuc = [];
    for (const islem of ["sil", { islem: "obs" }, "", "OBS"]) sonuc.push(await istek(pc, { tip: "testBotu", islem, istek: 52 }, "testBotuSonuc", 3000));
    d.kontrol("Bilinmeyen işlem reddedildi, OBS'e yazılmadı", sonuc.every((r) => r && r.hata && !r.liste) && !yazan(b).length, JSON.stringify(sonuc).slice(0, 200));
  }

  // ---- Yayın ya da kayıt açıkken hiçbir yazma isteği gitmez
  for (const [ad, ac, kapa] of [["yayın", () => sahte.yayinBaslat(), () => sahte.yayinDurdur()], ["kayıt", () => sahte.kayitBaslat(), () => sahte.kayitDurdur()],
    ["sanal kamera", () => sahte.ayarla({ sanalKamera: true }), () => sahte.ayarla({ sanalKamera: false })]]) {
    ac();
    const b = sahte.ayrinti.length, once = durum();
    const r1 = await dene(pc, "obs"), r2 = await dene(pc, "temizle");
    d.kontrol(`${ad} açıkken deneme ve temizlik OBS'e yazmadı, "açık" dedi`, !!r1 && !!r1.liste && r1.liste.some((s) => s.durum === "uyari") && !!r2 && !!r2.liste
      && !yazan(b).length && durum() === once, yazan(b).map((x) => x.tur).join(",") + " " + JSON.stringify(r1).slice(0, 160));
    kapa();
  }

  // ---- Bilgisayardan deneme: kurulur, doğrulanır, silinir; önce/sonra aynı
  const tekDeneme = async (etiket) => {
    const once = durum(), b = sahte.ayrinti.length, oncekiUuid = JSON.parse(once);
    const r = await dene(pc, "obs");
    // GetStats: programın kendi OBS durum sayacı (obs.js, sadece okuma); denemenin isteği değil, araya rastgele düşer
    const istekler = sahte.ayrinti.slice(b).filter((x) => x.tur !== "GetStats"), y = yazan(b);
    const turler = new Set(y.map((x) => x.tur));
    d.kontrol(`${etiket}: rapor geldi, hiç "hata" yok`, !!r && Array.isArray(r.liste) && r.liste.length >= 6 && !r.liste.some((s) => s.durum === "hata"),
      JSON.stringify(r && (r.liste || r.hata)).slice(0, 300));
    d.kontrol(`${etiket}: sahne kuruldu, kaynaklar kuruldu, silindi`, ["CreateScene", "CreateInput", "RemoveInput", "RemoveScene"].every((t) => turler.has(t)), [...turler].join(","));
    d.kontrol(`${etiket}: bütün istekler izin listesinde`, istekler.every((x) => ISTEKLER.includes(x.tur)), istekler.filter((x) => !ISTEKLER.includes(x.tur)).map((x) => x.tur).join(","));
    // Silme ve gizleme sadece denemenin öğelerine; kullanıcının öğesine yazma yok
    const kullanici = new Set([...oncekiUuid.s, ...oncekiUuid.g]);
    const kotu = y.filter((x) => (/^Remove|^SetSceneItem/.test(x.tur) && (kullanici.has(x.veri.inputUuid) || kullanici.has(x.veri.sceneUuid)))
      || /^Set(Input|SceneItemTransform|SceneName)/.test(x.tur) || (x.tur === "CreateInput" && x.veri.inputSettings?.[TEST_IZ] !== "gecici")
      || (/^(CreateInput|CreateScene)$/.test(x.tur) && !String(x.veri.inputName || x.veri.sceneName).startsWith(TEST_ON.trim())));
    d.kontrol(`${etiket}: kullanıcının sahne/kaynağına yazılmadı; kurulan her şey işaretli ve deneme adlı`, !kotu.length, kotu.map((x) => x.tur + JSON.stringify(x.veri).slice(0, 60)).join(" | "));
    d.kontrol(`${etiket}: önce/sonra sahne, kaynak, program sahnesi aynı`, durum() === once, once + " → " + durum());
    const metin = JSON.stringify(r || {});
    const iz = [GIZLI_AD, "Oyun", "Mola", "Mikrofon", VERI, VERI.replace(/\\/g, "\\\\"), "127.0.0.1", TEST_SAHNE].filter((x) => metin.includes(x));
    d.kontrol(`${etiket}: raporda kişisel iz yok`, !iz.length, iz.join(", "));
    return { r, turler };
  };
  await tekDeneme("Deneme");
  // Stüdyo kipi: program çıkışına dokunulmaz
  sahte.studyoAc(true);
  const { turler: st } = await tekDeneme("Stüdyo kipinde deneme");
  d.kontrol("Stüdyo kipinde program sahnesi değiştirilmedi, önizleme kullanıldı", !st.has("SetCurrentProgramScene") && st.has("SetCurrentPreviewScene"), [...st].join(","));
  sahte.studyoAc(false);

  // ---- Yarıda kalmış deneme: işaretli kalanlar + adı benzeyen işaretsiz kaynak (dokunulmamalı)
  const sh = sahte.sahneKur(TEST_SAHNE);
  sahte.kaynakKur(TEST_ON + "1", "browser_source", { [TEST_IZ]: "gecici" });
  sahte.kaynakKur(TEST_ON + "9", "browser_source", { url: "http://ornek" });
  {
    const b = sahte.ayrinti.length, once = durum();
    const r = await dene(pc, "obs");
    d.kontrol("Kalan varken deneme başlamadı, kalan sayısı 2, OBS'e yazılmadı", !!r && r.kalan === 2 && !yazan(b).length && durum() === once, JSON.stringify(r).slice(0, 200));
    const k = await istek(pc, { tip: "kendiniDene", istek: 53 }, "deneSonuc", 30000);
    d.kontrol("Kendini dene kalanı sayıyor (2)", !!k && k.obsKalan === 2, String(k && k.obsKalan));
    const t = await dene(pc, "temizle");
    const s = sahte.durum(), adlar = s.girisler.map((g) => g.inputName);
    d.kontrol("Temizle işaretli kaynağı ve deneme sahnesini sildi; işaretsiz benzer adlı kaynağa dokunmadı", !!t && t.kalan === 0
      && !s.sahneler.some((x) => x.sceneUuid === (sh && sh.sceneUuid)) && !adlar.includes(TEST_ON + "1") && adlar.includes(TEST_ON + "9"),
      JSON.stringify(t).slice(0, 200) + " " + adlar.join(","));
  }

  // ---- TB: deneme sürerken açılırsa sahneye geçilmez; deneme yine kendi kurduklarını siler
  const ACILAN = [["yayın", () => sahte.yayinBaslat(), () => sahte.yayinDurdur()], ["kayıt", () => sahte.kayitBaslat(), () => sahte.kayitDurdur()],
    ["sanal kamera", () => sahte.ayarla({ sanalKamera: true }), () => sahte.ayarla({ sanalKamera: false })]];
  for (const [ad, ac, kapa] of ACILAN) {
    const once = durum(), b = sahte.ayrinti.length;
    let acildi = false;
    sahte.ayarla({ istekte: (tur) => { if (tur === "CreateInput" && !acildi) { acildi = true; ac(); } } });
    const r = await dene(pc, "obs");
    sahte.ayarla({ istekte: null }); kapa();
    const gecis = yazan(b).filter((x) => /^SetCurrent/.test(x.tur));
    d.kontrol(`Deneme sürerken ${ad} açıldı: sahneye geçilmedi, kurulanlar silindi`, acildi && !!r && !!r.liste && r.liste.some((s) => s.durum === "uyari") && !gecis.length && durum() === once,
      gecis.map((x) => x.tur).join(",") + " " + JSON.stringify(r).slice(0, 200));
  }
  {
    const sh2 = sahte.sahneKur(TEST_SAHNE), eski = sahte.durum().program;
    await komut(pc, "sahne", { hedef: TEST_SAHNE, hedefUuid: sh2.sceneUuid });
    const b = sahte.ayrinti.length, yayinda = sahte.durum().program === sh2.sceneUuid;
    let acildi = false;
    sahte.ayarla({ istekte: (tur) => { if (tur === "GetSceneItemList" && !acildi) { acildi = true; sahte.yayinBaslat(); } } });
    const t = await dene(pc, "temizle");
    sahte.ayarla({ istekte: null }); sahte.yayinDurdur();
    d.kontrol("Temizlik sürerken yayın açıldı: yayındaki sahne değiştirilmedi", yayinda && acildi && !!t && !!t.liste && sahte.durum().program === sh2.sceneUuid && !yazan(b).length,
      yayinda + " " + yazan(b).map((x) => x.tur).join(",") + " " + JSON.stringify(t).slice(0, 160) + " " + eski);
    await dene(pc, "temizle"); // yayın kapalı: deneme sahnesi silinir
  }

  // ---- TB: OBS programa bağlı değilken. Açık programlar sahte listeden (gerçek bilgisayardaki OBS sonucu değiştirmesin)
  {
    const LISTE = path.join(VERI, "sahte-pencereler.json");
    const acikYaz = (...exe) => fs.writeFileSync(LISTE, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: exe.map((x) => ({ exe: x, ad: x, ekran: 1 })) }));
    acikYaz();
    const kb = pc.gelen.length;
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: "ws://127.0.0.1:1" }, "obsAyar", 3000);
    d.kontrol("OBS bağlantısı kesildi", !!(await pc.bekle((m) => m.tip === "obs" && m.durum !== "bagli", 5000, kb)));
    let k0 = kuru().length, r = await dene(pc, "bilgisayar", 60000);
    d.kontrol("OBS kapalıyken tuş denemesi çalışıyor: sadece izinli tek harfler", tuslar(isler(k0)).join() === "KeyJ,KeyU,KeyY,\u011F,KeyO"
      && isler(k0).every((x) => ["kisayolGonder", "metinYaz", "testBotu"].includes(x.islev) && (x.islev !== "kisayolGonder" || JSON.parse(x.arg)[0].length === 1))
      && !!r && !!r.liste && !r.liste.some((s) => s.durum === "hata"), tuslar(isler(k0)).join() + " " + JSON.stringify(r).slice(0, 200));
    acikYaz("obs64.exe"); k0 = kuru().length; r = await dene(pc, "bilgisayar", 60000);
    d.kontrol("OBS açık ama bağlı değil: hiçbir harf basılmadı", !!r && !!r.liste && !isler(k0).length, JSON.stringify([r, isler(k0)]).slice(0, 200));
    acikYaz(); k0 = kuru().length;
    const bekleyen = dene(pc, "bilgisayar", 60000);
    for (let i = 0; i < 1500 && tuslar(isler(k0)).length < 1; i++) await new Promise((f) => setTimeout(f, 10));
    acikYaz("obs64.exe");
    const n = tuslar(isler(k0)).length; r = await bekleyen;
    const g = tuslar(isler(k0));
    // Liste yazılırken gönderilmekte olan bir harf sayılabilir
    d.kontrol("Deneme sürerken OBS açıldı: kalan harfler basılmadı, pencere kapandı", n >= 1 && g.length <= n + 1 && g.length < 4 && !!r && !!r.liste && !r.liste.some((s) => s.durum === "hata")
      && isler(k0).some((x) => x.arg === "pencereKapandi") && !isler(k0).some((x) => x.arg === "programAcildi"), n + " → " + g.join() + " " + JSON.stringify(r).slice(0, 300));
    fs.rmSync(LISTE, { force: true });
  }
});
}
