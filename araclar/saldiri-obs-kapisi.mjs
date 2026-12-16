// Saldırı denemesi, OBS komut kapısı (kart DT Parça E): kilitli cihaz düğmenin tam tanımı, Normal'in OBS'e kalıcı
// ayar yazamaması, kaynak ayarının ham halinin sadece bilgisayarda kalması. Bölümler: 47, 48, 49. Yürütücü: saldiri-denemesi.mjs.
import fs from "node:fs";
import { PORT, KOK, uyu, YEREL, sunucuKapandi, baglan, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, calis, deneme } from "./saldiri-ortak.mjs";

// Ortak düzen (47, 48, 49; 50 saldiri-test-botu.mjs): sahte OBS (yazılır kip) aç, bilgisayarla bağla; sonunda bağlantı ayarı geri alınır.
export async function obsluDeneme(d, fn) {
  const OBS_PORT = PORT + 5;
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { d.kontrol("Sahte OBS açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  if (sahte && pcHazir) {
    const pb = pc.gelen.length;
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: `ws://127.0.0.1:${OBS_PORT}` }, "obsAyar", 3000);
    const bagli = await pc.bekle((m) => m.tip === "obs" && m.durum === "bagli", 20000, pb);
    d.kontrol("OBS (sahte) bağlandı", !!bagli);
    const yazan = (bas) => sahte.ayrinti.slice(bas).filter((x) => !/^Get/.test(x.tur));
    if (bagli) { try { await fn({ sahte, pc, yazan }); } catch (h) { d.kontrol("Deneme hatasız bitti", false, h.stack || h.message); } }
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: "ws://127.0.0.1:1" }, "obsAyar", 3000);
  } else d.kontrol("Bilgisayar girdi", !!pcHazir);
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
  pc.kapat();
  if (sahte) await sahte.kapat();
}
const S_OYUN = "5c000001-0000-4000-8000-000000000001", S_MOLA = "5c000002-0000-4000-8000-000000000002";
const G_MIK = "a1000001-0000-4000-8000-000000000001", G_MASA = "a1000002-0000-4000-8000-000000000002", G_KAMERA = "a1000004-0000-4000-8000-000000000004";

export async function bolum47() {
// 47 (DT Parça E1): Kilitli cihaz sadece kilitli sayfasındaki düğmenin TAM tanımını tetikler. Düğmenin adını gösterip
// başka kimlik (hedefUuid) vererek başka sahneye geçemez, başka ses kaynağını açıp kapatamaz; Mola düğmesine başka sahne/ses, Tam ekran
// düğmesine başka kaynak veremez. Sayfadaki düğmelerin kendisi (sahne, ses, mola, tam ekran) çalışmaya devam eder.
if (calis(47)) {
  const d = deneme(47, "Kilitli cihaz düğmenin tam tanımı dışına çıkamaz (DT E1): kimlik, mola sahnesi/sesleri, tam ekran kaynağı");
  await obsluDeneme(d, async ({ sahte, pc, yazan }) => {
    const KAM2 = (sahte.kaynakKur("Kamera 2", "dshow_input") || {}).inputUuid;
    const Vonce = kopya(await sunucuV()), V1 = kopya(Vonce);
    const ks = V1.sayfalar.find((x) => x.id === "kilitSayfa");
    ks.dugmeler.push({ id: "e1Sahne", gorev: { tur: "sahne", hedef: "Mola", hedefUuid: S_MOLA } }, { id: "e1Ses", gorev: { tur: "ses", hedef: "Mikrofon", hedefUuid: G_MIK } },
      { id: "e1Mola", gorev: { tur: "coklu", sahneUuid: S_MOLA, sesler: [G_MIK] } }, { id: "e1Tam", gorev: { tur: "tamEkran", hedef: "kamE1" } });
    V1.kameralar = (V1.kameralar || []).concat([{ id: "kamE1", ad: "Kamera", kaynakUuid: G_KAMERA }]);
    const kv = await ayarKaydet(pc, V1);
    const kl = await girisYap("kilitli");
    d.kontrol("Kilitli sayfaya sahne, ses, mola ve tam ekran düğmesi kondu; Kilitli cihaz girdi", !!kv && kv.tip === "ayarlarKaydedildi" && !!kl, kv ? kv.tip : "cevap yok");
    if (kl) {
      const b1 = sahte.ayrinti.length, gecen = [];
      for (const [tur, veri] of [["sahne", { hedef: "Mola", hedefUuid: S_OYUN }], ["ses", { hedef: "Mikrofon", hedefUuid: G_MASA }], ["ses", { hedef: "Mikrofon", hedefUuid: G_MASA, islem: "ac" }],
        ["molaModu", { sahneUuid: S_OYUN, sesler: [G_MIK] }], ["molaModu", { sahneUuid: S_MOLA, sesler: [G_MASA] }], ["tamEkran", { kaynakUuid: KAM2 }]]) {
        const r = await komut(kl, tur, veri);
        if (!r || r.ok !== false || !/kilitli|locked/i.test(r.hata || "")) gecen.push(tur + " " + JSON.stringify(veri).slice(0, 50) + (r && r.ok === false ? " (" + r.hata + ")" : ""));
        if (tur === "molaModu" && r && r.ok) await komut(pc, "molaModu", {}); // girildiyse çık (sonraki denemeler temiz başlasın)
      }
      const yazilan = yazan(b1).filter((x) => x.tur !== "SetCurrentProgramScene" || x.veri.sceneUuid !== S_MOLA);
      d.kontrol("Düğmenin adı + başka kimlik, başka mola sahnesi/sesi, başka tam ekran kaynağı reddedildi; OBS'e yazılmadı", !gecen.length && !yazilan.length,
        gecen.concat(yazilan.map((x) => "OBS:" + x.tur + " " + JSON.stringify(x.veri).slice(0, 60))).join(", "));
      await uyu(300);
      const b2 = sahte.ayrinti.length, olmayan = [];
      for (const [tur, veri] of [["sahne", { hedef: "Mola", hedefUuid: S_MOLA }], ["sahne", { hedef: "Mola", hedefUuid: "" }], ["ses", { hedef: "Mikrofon", hedefUuid: G_MIK }],
        ["molaModu", { sahneUuid: S_MOLA, sesler: [G_MIK] }], ["molaModu", {}], ["tamEkran", { kaynakUuid: G_KAMERA }]]) {
        // tam ekranı sahte OBS sonuna kadar yapamaz (sahne kopyalama yok): kilitten geçmesi yeter
        const r = await komut(kl, tur, veri);
        if (!r || (r.ok !== true && !(tur === "tamEkran" && !/kilitli|locked/i.test(r.hata || "")))) olmayan.push(tur + ": " + (r ? r.hata : "cevap yok"));
      }
      const y2 = yazan(b2).map((x) => x.tur);
      d.kontrol("Kilitli sayfadaki sahne, ses (sustur), mola (gir/çık) ve tam ekran düğmeleri çalışıyor", !olmayan.length && y2.includes("SetCurrentProgramScene") && y2.some((x) => /InputMute/.test(x)),
        olmayan.concat([y2.join(",")]).join(" | "));
    }
    if (kl) kl.kapat();
    const geri = await ayarKaydet(pc, Object.assign(kopya(await sunucuV()), { sayfalar: Vonce.sayfalar, kameralar: Vonce.kameralar }));
    d.kontrol("Ayar geri alındı", !!geri && geri.tip === "ayarlarKaydedildi");
  });
}
}

export async function bolum48() {
// 48 (DT Parça E2): OBS'te kalıcı iz bırakan ayar (izleme türü, ses aygıtı, filtre ekle/sil/ayar, geçiş süresi) tanım
// yazmadır: Normal ve şifresiz Sahip yapamaz, istek bütünüyle ret ve OBS'e hiçbir şey yazılmaz. Ses seviyesi, sessiz, göster/gizle ve
// filtre aç/kapat tetiklemedir (Normal yapar). Aygıt değeri bilgisayardan da sadece OBS'in listesinden. Normal'in sahne/ses/mola düğmeleri çalışır.
if (calis(48)) {
  const d = deneme(48, "Normal cihaz OBS'e kalıcı ayar yazamaz (DT E2): izleme, aygıt, filtre, geçiş süresi; seviye/sessiz serbest");
  await obsluDeneme(d, async ({ sahte, pc, yazan }) => {
    const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), sz = await girisYap("sahipSifresiz", { sifreli: false });
    d.kontrol("Normal, Sahip ve şifresiz Sahip girdi", !!n && !!sh && !!sz);
    if (!n || !sh || !sz) return;
    const sa = ((n.gelen.filter((m) => m.tip === "durum" && m.obs && m.obs.sesAyar).pop() || {}).obs || {}).sesAyar || {};
    const mik = sa.Mikrofon || {};
    d.kontrol("Mikrofonun ses ayarı durumda var (aygıt ve izleme)", typeof mik.cihaz === "string" && typeof mik.izleme === "string", JSON.stringify(mik));
    const AYGIT = "{0.0.1.00000000}.{aaaa}";
    const KALICI = [["izleme", { kaynak: "Mikrofon", sesAyar: { ...mik, izleme: mik.izleme === "izle" ? "kapali" : "izle" } }],
      ["aygıt", { kaynak: "Mikrofon", sesAyar: { ...mik, cihaz: AYGIT } }],
      ["filtre ekle", { kaynak: "Mikrofon", filtreler: [{ ad: "Gürültü", yeni: true, tur: "noise_suppress_filter_v2", ayar: {} }] }],
      ["geçiş süresi", { kaynak: "", gecis: "Solma", gecisSure: 1234 }],
      ["seviye + izleme birlikte", { kaynak: "Mikrofon", sesAyar: { ...mik, seviye: -20, izleme: mik.izleme === "izle" ? "kapali" : "izle" } }]];
    for (const [ad, c] of [["Normal", n], ["Şifresiz Sahip", sz]]) {
      const b = sahte.ayrinti.length, gecen = [];
      for (const [ne, veri] of KALICI) { const r = await komut(c, "kaynakAyar", veri); if (!r || r.ok !== false) gecen.push(ne); }
      d.kontrol(`${ad}: kalıcı OBS ayarı (izleme, aygıt, filtre ekleme, geçiş süresi) reddedildi; OBS'e yazılmadı`, !gecen.length && !yazan(b).length,
        gecen.concat(yazan(b).map((x) => "OBS:" + x.tur)).join(", "));
    }
    const b2 = sahte.ayrinti.length;
    const r2 = await komut(n, "kaynakAyar", { kaynak: "Mikrofon", sesAyar: { ...mik, seviye: -12, sessiz: true } });
    const y2 = yazan(b2).map((x) => x.tur);
    d.kontrol("Normal ses seviyesini ve sessizi değiştirebilir (izleme/aygıt aynı gönderilse de)", !!r2 && r2.ok === true && y2.includes("SetInputVolume") && y2.includes("SetInputMute") &&
      y2.every((x) => x === "SetInputVolume" || x === "SetInputMute"), (r2 && r2.hata || "") + " " + y2.join(","));
    await komut(pc, "kaynakAyar", { kaynak: "Mikrofon", sesAyar: { ...mik, sessiz: false } });
    // Normal telefondaki meşru düğmeler: sahneye geç, sustur, mola
    const b3 = sahte.ayrinti.length, olmayan = [];
    for (const [tur, veri] of [["sahne", { hedef: "Mola", hedefUuid: S_MOLA }], ["ses", { hedef: "Mikrofon", hedefUuid: G_MIK }], ["molaModu", { sahneUuid: S_MOLA, sesler: [G_MIK] }], ["molaModu", {}]]) {
      const r = await komut(n, tur, veri); if (!r || r.ok !== true) olmayan.push(tur + ": " + (r ? r.hata : "cevap yok"));
    }
    d.kontrol("Normal telefonda sahne geç, sustur, mola düğmeleri çalışıyor", !olmayan.length && yazan(b3).length > 0, olmayan.join(", "));
    // Aygıt: bilgisayardan bile sadece OBS'in listesindeki değer
    const b4 = sahte.ayrinti.length;
    const r4 = await komut(pc, "kaynakAyar", { kaynak: "Mikrofon", sesAyar: { ...mik, cihaz: "uydurma-aygit" } });
    d.kontrol("Bilgisayar listede olmayan aygıt yazamaz (OBS'e gitmedi)", !!r4 && r4.ok === false && !yazan(b4).some((x) => x.tur === "SetInputSettings"), r4 && (r4.hata || "kabul edildi"));
    const b5 = sahte.ayrinti.length;
    const r5 = await komut(sh, "kaynakAyar", { kaynak: "Mikrofon", sesAyar: { ...mik, cihaz: AYGIT, izleme: mik.izleme === "izle" ? "kapali" : "izle" } });
    const y5 = yazan(b5);
    d.kontrol("Sahip listedeki aygıtı ve izleme türünü değiştirebilir", !!r5 && r5.ok === true && y5.some((x) => x.tur === "SetInputSettings" && x.veri.inputSettings.device_id === AYGIT) &&
      y5.some((x) => x.tur === "SetInputAudioMonitorType"), (r5 && r5.hata || "") + " " + y5.map((x) => x.tur).join(","));
    await komut(pc, "kaynakAyar", { kaynak: "Mikrofon", sesAyar: { ...mik } });
    for (const c of [n, sh, sz]) c.kapat();
  });
}
}

export async function bolum49() {
// 49 (DT Parça E3): kaynağın ham ayarları (tarayıcı kaynağı adresi: uyarı servislerinin gizli anahtarı; dosya yolları)
// sadece bilgisayara. Normal, Kilitli ve şifresiz cihaz kaynak ayarını okuyamaz; Sahip (şifreli) sadece telefondan değiştirilebilen
// alanları (obs-ortak.js UZAK_ALANLAR) alır: adres ve dosya yolu telefona hiç gitmez.
// Filtreler: OBS durumundaki filtreAyar da aynı kurala uyar; hem girişte hem sonraki yayında telefona sadece
// filtre menüsünün kullandığı alanlar (obs-ortak.js FILTRE_UZAK_ALANLAR) gider, bilinmeyen türde hiçbiri.
if (calis(49)) {
  const d = deneme(49, "Kaynak ayarı okuma (DT E3): ham hali sadece bilgisayarda; Sahip süzülmüş alır; Normal/Kilitli/şifresiz hiç");
  await obsluDeneme(d, async ({ sahte, pc }) => {
    const UYARI = (sahte.kaynakKur("E3 Uyarı kutusu", "browser_source", { url: "https://uyari.example/widget?token=GIZLI49ANAHTAR", width: 800 }) || {}).inputUuid;
    const RESIM = (sahte.kaynakKur("E3 Resim", "image_source", { file: "C:\\Users\\KisiAdi49\\Desktop\\logo.png" }) || {}).inputUuid;
    const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
    d.kontrol("Kaynaklar kuruldu; Normal, Sahip, Kilitli ve şifresiz Sahip girdi", !!UYARI && !!RESIM && !!n && !!sh && !!kl && !!sz);
    if (!UYARI || !RESIM || !n || !sh || !kl || !sz) return;
    const sizan = (r) => /GIZLI49ANAHTAR|KisiAdi49|uyari\.example/.test(JSON.stringify(r || {}));
    const gecen = [];
    for (const [ad, c] of [["Normal", n], ["Kilitli", kl], ["Şifresiz Sahip", sz]]) {
      for (const u of [UYARI, RESIM]) { const r = await komut(c, "kaynakOzellik", { kaynakUuid: u }); if (!r || r.ok !== false || sizan(r)) gecen.push(ad + (r && r.ok ? " okudu" : " cevap yok") + (sizan(r) ? " (sızdı)" : "")); }
    }
    d.kontrol("Normal, Kilitli ve şifresiz Sahip kaynak ayarını okuyamaz", !gecen.length, gecen.join(", "));
    const s1 = await komut(sh, "kaynakOzellik", { kaynakUuid: UYARI }), s2 = await komut(sh, "kaynakOzellik", { kaynakUuid: RESIM });
    d.kontrol("Sahip telefona adres ve dosya yolu gitmedi; değiştirebileceği alanlar geldi", !!s1 && s1.ok === true && !!s2 && s2.ok === true && !sizan(s1) && !sizan(s2) &&
      s1.ayar && s1.ayar.width === 800 && !("url" in s1.ayar) && !("css" in s1.ayar) && s2.ayar && !("file" in s2.ayar),
      [s1 && (s1.hata || Object.keys(s1.ayar || {}).join(",")), s2 && (s2.hata || Object.keys(s2.ayar || {}).join(","))].join(" | ").slice(0, 200));
    const p1 = await komut(pc, "kaynakOzellik", { kaynakUuid: UYARI });
    d.kontrol("Bilgisayar ham ayarı (adres dahil) görüyor", !!p1 && p1.ok === true && !!p1.ayar && /GIZLI49ANAHTAR/.test(p1.ayar.url || ""), p1 && (p1.hata || ""));
    for (const c of [n, sh, kl, sz]) c.kapat();
  });
  await obsluDeneme(d, filtreDenemesi(d));
}
}

// Arayüzün filtre menüsündeki alanlar (ayar-menusu.js FILTRE_ALANLARI): { tür: [alan…] }. Menüye eklenen alan sunucu listesine de eklenmeli.
function menuAlanlari() {
  const s = fs.readFileSync(KOK + "/arayuz/js/ayar-menusu.js", "utf8"), bas = s.indexOf("var GURULTU_YONTEM"), son = s.indexOf("};", s.indexOf("var FILTRE_ALANLARI")) + 2;
  const a = new Function("T", s.slice(bas, son) + "\nreturn FILTRE_ALANLARI;")((x) => x);
  return Object.fromEntries(Object.entries(a).map(([tur, l]) => [tur, l.map((t) => t[0])]));
}
const filtreDenemesi = (d) => async ({ sahte, pc, yazan }) => {
  const KAYNAK = "Kamera", BILINEN = KAYNAK + " › AG5 Renk", EKLENTI = KAYNAK + " › AG5 Eklenti";
  const YOL = "C:\\Users\\KisiAdi49\\Desktop\\maske.png", SIR = { image_path: YOL, key: "GIZLI49ANAHTAR" };
  const menu = menuAlanlari(), turler = Object.keys(menu);
  const pb = pc.gelen.length;
  for (const tur of turler) sahte.filtreKur("Mikrofon", "AG5 " + tur, tur, { ...Object.fromEntries(menu[tur].map((a) => [a, 1])), ...SIR });
  sahte.filtreKur(KAYNAK, "AG5 Eklenti", "ag5_eklenti_filter", { ...SIR, server: "rtmp://uyari.example/live", brightness: 0.1 });
  sahte.filtreKur(KAYNAK, "AG5 Renk", "color_filter_v2", { brightness: 0.25, ...SIR });
  const durumda = (m, parlaklik) => m.tip === "durum" && m.obs && m.obs.filtreAyar && m.obs.filtreAyar[BILINEN] && m.obs.filtreAyar[BILINEN].ayar.brightness === parlaklik;
  const p1 = await pc.bekle((m) => durumda(m, 0.25), 8000, pb);
  const ham = (m) => !!m && m.obs.filtreAyar[BILINEN].ayar.image_path === YOL && m.obs.filtreAyar[EKLENTI].ayar.key === SIR.key && m.obs.filtreAyar[EKLENTI].ayar.server === "rtmp://uyari.example/live";
  d.kontrol("Filtreler kuruldu; bilgisayar ham filtre ayarını (dosya yolu dahil) görüyor", ham(p1));
  const cihazlar = [["Normal", await girisYap("sohbetNormal")], ["Kilitli", await girisYap("kilitli")], ["Sahip", await girisYap(yazanSahip())], ["Şifresiz Sahip", await girisYap("sahipSifresiz", { sifreli: false })]];
  d.kontrol("Normal, Kilitli, Sahip ve şifresiz Sahip girdi (filtre)", cihazlar.every(([, c]) => !!c));
  if (!p1 || !cihazlar.every(([, c]) => !!c)) return;
  const sizan = (x) => /GIZLI49ANAHTAR|KisiAdi49|uyari\.example/.test(JSON.stringify(x || {}));
  // Beklenen parlaklıktaki durum geldi mi; bilinen türde sadece menü alanı, eklentide boş ayar var mı
  const bak = async (asama, parlaklik, bas) => {
    const eksik = [], sizdi = [];
    for (const [ad, c] of cihazlar) {
      const m = await c.bekle((x) => durumda(x, parlaklik), 5000, bas.get(c) || 0);
      if (!m) { eksik.push(ad + " durum gelmedi"); continue; }
      const fa = m.obs.filtreAyar;
      if (Object.keys(fa[BILINEN].ayar).join() !== "brightness" || !fa[EKLENTI] || fa[EKLENTI].tur !== "ag5_eklenti_filter" || Object.keys(fa[EKLENTI].ayar).length) eksik.push(ad + ": " + Object.keys(fa[BILINEN].ayar) + " / " + Object.keys((fa[EKLENTI] || { ayar: {} }).ayar));
      if (sizan(c.gelen)) sizdi.push(ad);
    }
    d.kontrol(asama + ": dosya yolu ve anahtar hiçbir telefona gitmedi", !sizdi.length, sizdi.join(", "));
    d.kontrol(asama + ": telefonlar sadece menü alanını aldı, bilinmeyen türde ayar boş", !eksik.length, eksik.join(" | ").slice(0, 300));
  };
  await bak("Girişte", 0.25, new Map());
  const sh = cihazlar[2][1], ms = sh.gelen.filter((m) => durumda(m, 0.25)).pop();
  const farkli = turler.filter((t) => { const f = ms && ms.obs.filtreAyar["Mikrofon › AG5 " + t]; return !f || Object.keys(f.ayar).sort().join() !== [...menu[t]].sort().join(); });
  d.kontrol("Menünün her filtre türünde (" + turler.length + ") bütün alanlar Sahip'e gidiyor, fazlası gitmiyor", turler.length > 10 && !farkli.length, farkli.join(", "));
  let bas = new Map(cihazlar.map(([, c]) => [c, c.gelen.length])), pb2 = pc.gelen.length;
  sahte.filtreDegistir(KAYNAK, "AG5 Renk", { brightness: 0.4 });
  const p2 = await pc.bekle((m) => durumda(m, 0.4), 5000, pb2);
  await bak("OBS'te değişince", 0.4, bas);
  d.kontrol("Bilgisayar değişiklikten sonra da ham ayarı görüyor", ham(p2));
  // Sahip menüden kaydeder: sadece değişen alan OBS'e gider, filtrenin dosya yolu yerinde kalır
  bas = new Map(cihazlar.map(([, c]) => [c, c.gelen.length])); const yb = sahte.ayrinti.length;
  const r = await komut(sh, "kaynakAyar", { kaynak: KAYNAK, filtreler: [{ ad: "AG5 Renk", acik: true, ayar: { brightness: 0.6 } }, { ad: "AG5 Eklenti", acik: true, ayar: {} }] });
  const giden = yazan(yb).filter((x) => x.tur === "SetSourceFilterSettings");
  d.kontrol("Sahip filtre ayarını kaydetti; OBS'e sadece değişen alan gitti, dosya yolu yerinde", !!r && r.ok === true && giden.length === 1 && JSON.stringify(giden[0].veri.filterSettings) === '{"brightness":0.6}' &&
    sahte.durum().filtre[KAYNAK].find((f) => f.filterName === "AG5 Renk").filterSettings.image_path === YOL, r && (r.hata || JSON.stringify(giden)).slice(0, 200));
  await bak("Sahip kaydedince", 0.6, bas);
  const yb3 = sahte.ayrinti.length;
  const r3 = await komut(cihazlar[0][1], "kaynakAyar", { kaynak: KAYNAK, filtreler: [{ ad: "AG5 Renk", acik: false, ayar: { brightness: 0.6 } }, { ad: "AG5 Eklenti", acik: true, ayar: {} }] });
  d.kontrol("Normal süzülmüş ayarla filtreyi açıp kapatabiliyor", !!r3 && r3.ok === true && yazan(yb3).map((x) => x.tur).join() === "SetSourceFilterEnabled", r3 && r3.hata);
  for (const [, c] of cihazlar) c.kapat();
};
