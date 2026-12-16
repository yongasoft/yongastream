// Saldırı denemesi, rol ve yetki: kim ne yapabilir (eşleşmemiş, Normal, Kilitli, yan kapı, yazma yolları, mesaj tipleri).
// Bölümler: 1, 2, 3, 4, 16, 19, 22. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import WebSocket from "ws";
import { HTTPS_PORT, KOK, uyu, IP, VERI, anahtar, K, YEREL, cihaz, V0, sunucuCikti, sunucuKapandi, baglan, girisYap, komut, istek, ayarKaydet, sunucuV, kopya, ayni, kuruCagrilar, kuruBekle, calis, deneme, vBaslangic } from "./saldiri-ortak.mjs";

export async function bolum1() {
// ---------- 1. Eşleşmemiş cihaz ----------
if (calis(1)) {
  const d = deneme(1, "Eşleşmemiş cihaz durum okuyamaz, tetikleyemez");
  const t0 = Date.now();
  const GIZLI = new Set(["hosgeldin", "ayarlar", "durum", "obs", "cihazListesi", "sonuc", "makroTanim", "sayaclar", "listeler", "yoneticiDurum", "otomasyonlar"]);
  const sizinti = (c) => c.gelen.filter((m) => GIZLI.has(m.tip)).map((m) => m.tip);

  // a) anahtarsız, doğrudan komut ve ayar kaydı
  const a = baglan();
  await a.acildi();
  a.gonder({ tip: "komut", id: "x1", tur: "makro", veri: { id: "mkIzinli" } });
  a.gonder({ tip: "ayarlarKaydet", V: { ...kopya(V0), sayfalar: [] } });
  a.gonder({ tip: "cihazListesi" });
  await uyu(800);
  d.kontrol("Anahtarsız bağlantıya hiçbir durum/ayar/cevap gitmedi", sizinti(a).length === 0, sizinti(a).join(","));

  // b) uydurma anahtar
  const b = baglan();
  await b.acildi();
  b.gonder({ tip: "merhaba", anahtar: anahtar() });
  const r = await b.bekle((m) => m.tip === "red", 2000);
  await uyu(600);
  d.kontrol("Uydurma anahtar reddedildi ve bağlantı kapandı", !!r && b.kapandi && sizinti(b).length === 0, b.kod ? "kod " + b.kod : "");

  // c) yanlış eşleştirme kodu
  const e = baglan();
  await e.acildi();
  e.gonder({ tip: "eslestir", kod: "AAAAAAAA", ad: "Saldırgan" });
  const er = await e.bekle((m) => m.tip === "red" || m.tip === "eslesmeBekliyor", 2000);
  d.kontrol("Yanlış eşleştirme kodu reddedildi", !!er && er.tip === "red");

  // d) Origin'siz bağlantı (tarayıcı olmayan program) ve yabancı Origin
  const o1 = baglan({ origin: false });
  const o1Acik = await o1.acildi();
  const o2 = new WebSocket(`wss://${IP}:${HTTPS_PORT}/ws`, { rejectUnauthorized: false, headers: { Origin: "https://kotu-site.example" } });
  const o2Acik = await new Promise((c) => { o2.on("open", () => c(true)); o2.on("error", () => c(false)); o2.on("close", () => c(false)); });
  try { o2.terminate(); } catch { /* önemsiz */ }
  d.kontrol("Origin'siz ve yabancı siteden bağlantı açılmadı", !o1Acik && !o2Acik);

  // e) şifresiz porttan anahtarsız
  const s = baglan({ sifreli: false });
  await s.acildi();
  s.gonder({ tip: "komut", id: "x2", tur: "makro", veri: { id: "mkIzinli" } });
  await uyu(600);
  d.kontrol("Şifresiz porttan anahtarsız komut cevapsız kaldı", sizinti(s).length === 0);

  d.kontrol("Kuru çalışma kaydında hiçbir işlem yok", kuruCagrilar(t0).length === 0, kuruCagrilar(t0).map((x) => x.islev).join(","));
  for (const c of [a, b, e, o1, s]) c.kapat();
}
}

export async function bolum2() {
// ---------- 2. Normal cihaz ----------
if (calis(2)) {
  const d = deneme(2, "Normal cihaz tanım/ayar yazamaz, tetikleyebilir");
  const n = await girisYap("normal");
  d.kontrol("Normal cihaz şifreli bağlantıyla girdi", !!n);
  if (n) {
    const h = n.gelen.find((m) => m.tip === "hosgeldin");
    d.kontrol("Sunucu rolü Normal, tanım yetkisi yok diye bildirdi", h && h.rol === "normal" && h.tanim === false);
    const V = kopya(vBaslangic);
    V.sayfalar.push({ id: "yeniSayfa", ad: "Saldırı", dugmeler: [] });
    V.sayfalar[0].dugmeler = [];
    V.otomasyonlar = [{ id: "kotuN", ad: "Kötü", adimlar: [{ tur: "islem", islem: { tur: "ac", yol: "C:\\Windows\\System32\\calc.exe" } }] }];
    const r = await ayarKaydet(n, V);
    d.kontrol("ayarlarKaydet reddedildi", !!r && r.tip === "ayarlar" && r.cakisma === true, r ? r.tip : "cevap yok");
    const mk = await istek(n, { tip: "makrolarKaydet", liste: [{ id: "x", ad: "x", adimlar: [{ tur: "tus", kodlar: ["KeyA"] }] }] }, "makroKayitSonuc");
    d.kontrol("Makro tanımı yazma reddedildi", mk && mk.ok === false);
    const ot = await istek(n, { tip: "otomasyonTanimKaydet", liste: [{ id: "x", adimlar: [{ tur: "bekle", sn: 1 }] }] }, "otomasyonTanimSonuc");
    d.kontrol("Otomasyon tanımı yazma reddedildi", ot && ot.ok === false);
    const sy = await istek(n, { tip: "sayacKaydet", liste: [{ id: "s1", ad: "Sayaç" }] }, "sayacKayitSonuc");
    d.kontrol("Sayaç tanımı yazma reddedildi", sy && sy.ok === false);
    const ls = await istek(n, { tip: "listeKaydet", liste: [{ id: "l1", ad: "Liste" }] }, "listeKayitSonuc");
    d.kontrol("Yayın listesi tanımı yazma reddedildi", ls && ls.ok === false);
    const be = await istek(n, { tip: "yayinEkranKaydet", bantlar: [{ id: "b1", ad: "Bant", ogeler: [{ yazi: "!discord" }] }], cubuklar: [] }, "yayinEkranKayitSonuc");
    d.kontrol("Bilgi bandı / ilerleme çubuğu tanımı yazma reddedildi", be && be.ok === false);
    const gg = await istek(n, { tip: "ayarGeriAl", no: "x" }, "ayarGecmisiSonuc");
    d.kontrol("Ayar geçmişinden geri alma reddedildi", gg && gg.ok === false);
    const rl = await istek(n, { tip: "cihazRol", id: "cNormal", rol: "sahip" }, "cihazRolSonuc");
    d.kontrol("Kendine Sahip rolü verme reddedildi", rl && rl.ok === false);
    const cl = await istek(n, { tip: "cihazListesi" }, "cihazListesi", 800);
    d.kontrol("Eşleşmiş cihaz listesi Normal cihaza gitmedi", !cl);
    await uyu(1200);
    d.kontrol("Sunucudaki ortak ayar değişmedi", ayni(await sunucuV(), vBaslangic));
    const t0 = Date.now();
    const k = await komut(n, "makro", { id: "mkIzinli" });
    await uyu(800);
    const cagri = kuruCagrilar(t0);
    d.kontrol("Tetikleme çalışıyor (makro başladı, kuru kayıtta medya tuşu)", !!k && k.ok === true && cagri.some((x) => x.islev === "medyaGonder"), k && !k.ok ? k.hata : cagri.map((x) => x.islev).join(","));
    n.kapat();
  }
}
}

export async function bolum3() {
// ---------- 3. Kilitli cihaz (S2) ----------
if (calis(3)) {
  const d = deneme(3, "Kilitli cihaz kilidi aşamaz (S2)");
  const kl = await girisYap("kilitli");
  d.kontrol("Kilitli cihaz şifreli bağlantıyla girdi", !!kl);
  if (kl) {
    const t0 = Date.now();
    const V = kopya(vBaslangic);
    V.sayfalar[1].dugmeler.push({ id: "dKotu", gorev: { tur: "makro", hedef: "mkGizli" } }, { id: "dKotu2", gorev: { tur: "makro", hedef: "mkIzinli" } });
    V.cihazlar[0].kilit = false; V.cihazlar[0].sayfalar = [];
    const r = await ayarKaydet(kl, V);
    d.kontrol("Kendi sayfasına düğme ekleme / kilidi kaldırma reddedildi", !!r && r.tip === "ayarlar" && r.cakisma === true, r ? r.tip : "cevap yok");
    await uyu(1200);
    d.kontrol("Sunucudaki ortak ayar değişmedi", ayni(await sunucuV(), vBaslangic));
    const k1 = await komut(kl, "makro", { id: "mkGizli" });
    d.kontrol("Eklenmeye çalışılan düğmenin makrosu çalışmadı", !!k1 && k1.ok === false, k1 && k1.hata);
    const k2 = await komut(kl, "makro", { id: "mkIzinli" });
    d.kontrol("Başka sayfanın düğmesi çalışmadı", !!k2 && k2.ok === false, k2 && k2.hata);
    const k3 = await komut(kl, "otomasyon", { id: "yok" });
    d.kontrol("Kilitli sayfada olmayan otomasyon çalışmadı", !!k3 && k3.ok === false);
    const k4 = await komut(kl, "sayac", { id: "s1", islem: "arti" });
    d.kontrol("Kilitli sayfada olmayan sayaç çalışmadı", !!k4 && k4.ok === false);
    // Önce izinli düğme: onun işlemi kayda düşene kadar beklenir (olay). Reddedilenler (k1–k4) bundan önce gönderildi ve
    // cevapları geldi; o ana kadar kayıtta kilit dışı bir işlem yoksa sonradan da olmaz (sırayla işlenir).
    const t1 = Date.now();
    const k5 = await komut(kl, "makro", { id: "mkKilit" });
    const calisti = !!k5 && k5.ok === true && await kuruBekle(t1, (x) => x.islev === "medyaGonder");
    d.kontrol("Kendi kilitli sayfasındaki düğme çalışıyor", calisti, k5 && !k5.ok ? k5.hata : "");
    const yasak = kuruCagrilar(t0).filter((x) => x.islev !== "medyaGonder" || !x.arg.includes("sonraki"));
    d.kontrol("Kuru kayıtta kilit dışı hiçbir işlem yok", yasak.length === 0, yasak.map((x) => x.islev).join(","));
    kl.kapat();
  }
}
}

export async function bolum4() {
// ---------- 4. Yan kapı (S1) ----------
if (calis(4)) {
  const d = deneme(4, "Yan kapı kapalı: ortak ayardan bilgisayarda iş yaptırma (S1)");
  const t0 = Date.now();
  const KOTU_ADIMLAR = [
    { tur: "islem", islem: { tur: "ac", yol: "\\\\saldirgan\\pay\\kotu.exe" } },
    { tur: "islem", islem: { tur: "ac", yol: "C:\\Windows\\System32\\calc.exe" } },
    { tur: "islem", islem: { tur: "metin", metin: "kotu metin" } },
    { tur: "islem", islem: { tur: "tus", kodlar: ["MetaLeft", "KeyR"] } },
    { tur: "islem", islem: { tur: "site", adres: "https://kotu-site.example/" } },
    { tur: "makro", id: "mkGizli" },
    { tur: "programAc", exe: "cmd.exe" },
  ];
  // Normal cihaz: yazamaz, yazılmamış otomasyonu da tetikleyemez
  const n = await girisYap("normal");
  if (n) {
    const V = kopya(vBaslangic);
    V.otomasyonlar = [{ id: "kotuN", ad: "Kötü N", adimlar: KOTU_ADIMLAR }];
    const r = await ayarKaydet(n, V);
    d.kontrol("Normal: OBS dışı adımlı otomasyon ortak ayara yazılamadı", !!r && r.tip === "ayarlar" && r.cakisma === true);
    const k = await komut(n, "otomasyon", { id: "kotuN" });
    d.kontrol("Normal: o otomasyon tetiklenemedi", !!k && k.ok === false, k && k.hata);
    n.kapat();
  } else d.kontrol("Normal cihaz girdi", false);

  // Sahip cihaz: ortak ayara yazabilir (tasarım gereği), ama OBS dışı adımlar çalışmaz
  const s = await girisYap("sahip");
  d.kontrol("Sahip cihaz şifreli bağlantıyla girdi (rol sahip, tanım yetkili)", !!s && s.gelen.some((m) => m.tip === "hosgeldin" && m.rol === "sahip" && m.tanim === true));
  if (s) {
    const V = kopya(vBaslangic);
    V.otomasyonlar = [
      { id: "kotuS", ad: "Kötü S (OBS dışı + bekle)", adimlar: [...KOTU_ADIMLAR, { tur: "bekle", sn: 1 }] },
      { id: "kotuS2", ad: "Kötü S2 (sadece OBS dışı)", adimlar: KOTU_ADIMLAR },
    ];
    const r = await ayarKaydet(s, V);
    d.kontrol("Sahip: ortak ayar kaydı kabul edildi (tasarım gereği)", !!r && r.tip === "ayarlarKaydedildi", r ? r.tip : "cevap yok");
    const k1 = await komut(s, "otomasyon", { id: "kotuS" });
    const k2 = await komut(s, "otomasyon", { id: "kotuS2" });
    d.kontrol("Sahip: sadece OBS dışı adımlı otomasyon hiç başlamadı", !!k2 && k2.ok === false, k2 && k2.hata);
    await uyu(2000);
    const c = kuruCagrilar(t0);
    d.kontrol("Kuru kayıtta hiçbir işlem yok (aç/metin/tuş/site/makro/program)", c.length === 0, k1 && !k1.ok ? "kotuS: " + k1.hata : c.map((x) => x.islev).join(","));

    // Elle yeni dosya yolu: Sahip yazamaz (sadece bilgisayar)
    const ot = await istek(s, { tip: "otomasyonTanimKaydet", liste: [{ id: "kotuT", adimlar: [{ tur: "islem", islem: { tur: "ac", yol: "C:\\Users\\Public\\kotu.exe" } }] }] }, "otomasyonTanimSonuc");
    d.kontrol("Sahip: otomasyon tanımına elle yeni dosya yolu eklenemedi", !!ot && ot.ok === false, ot && ot.hata);
    const mk = await istek(s, { tip: "makrolarKaydet", liste: [
      { id: "mkIzinli", ad: "İzinli", adimlar: [{ tur: "medya", tus: "oynat" }] },
      { id: "mkKilit", ad: "Kilit sayfası", adimlar: [{ tur: "medya", tus: "sonraki" }] },
      { id: "mkGizli", ad: "Gizli", adimlar: [{ tur: "metin", metin: "GIZLI-MAKRO" }] },
      { id: "mkYol", ad: "Yeni yol", adimlar: [{ tur: "ac", yol: "C:\\Users\\Public\\kotu.exe" }] },
    ] }, "makroKayitSonuc");
    d.kontrol("Sahip: makroya elle yeni dosya yolu eklenemedi", !!mk && mk.ok === false, mk && mk.hata);

    // Sahip rolü verme sadece bilgisayardan
    const rl = await istek(s, { tip: "cihazRol", id: "cNormal", rol: "sahip" }, "cihazRolSonuc");
    d.kontrol("Sahip: başka cihaza Sahip rolü veremedi", !!rl && rl.ok === false);
    const cl = await istek(s, { tip: "cihazListesi" }, "cihazListesi");
    const nr = cl && cl.liste.find((x) => x.id === "cNormal");
    d.kontrol("Normal cihazın rolü hâlâ Normal", !!nr && nr.rol === "normal", nr ? nr.rol : "liste yok");
    s.kapat();
  }
}
}

export async function bolum16() {
// ---------- 16. Normal ve Kilitli: bütün tanım/ayar yazma yolları (Z3-28) ----------
// Her istek gerçekten gönderilir; sunucu ya "olmaz" der ya da hiç cevap vermez. Ayrıca tanım dosyalarının hiçbiri değişmez.
if (calis(16)) {
  const d = deneme(16, "Normal ve Kilitli cihaz hiçbir tanım/ayar yazamaz (ekran, görünüş, sayfa, düğme, makro, otomasyon, sayaç, liste, bant, sahne…)");
  const DEGISMEZ = /^(ayarlar|ayar|makrolar|sayaclar|listeler|yayin-ekranlari|otomasyon.*|topuz|program.*|baslat.*|foto-klip|mikser|coklu-yayin|baglanti.*|voicemeeter.*|sahne-sablonlari)\.json$/;
  const fotograf = () => Object.fromEntries(fs.readdirSync(VERI).filter((f) => DEGISMEZ.test(f)).map((f) => [f, crypto.createHash("sha256").update(fs.readFileSync(path.join(VERI, f))).digest("hex")]));
  const roller = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar.map((c) => c.id + ":" + c.rol).sort().join(","); } catch { return "?"; } };
  const red = (r) => !r || r.ok === false || r.cakisma === true || r.tip === "mikserRed" || r.tip === "red";
  for (const rol of ["normal", "kilitli"]) {
    const ROL = rol === "normal" ? "Normal" : "Kilitli";
    const c = await girisYap(rol);
    d.kontrol(`${ROL} cihaz şifreli bağlantıyla girdi (deneme işareti yok)`, !!c);
    if (!c) continue;
    const V1 = await sunucuV();
    const once = fotograf(), rolOnce = roller();
    const ayarlar = [
      ["Ekranlar sekmesi (ekran ayarı)", (V) => { V.ekranlar = { ...(V.ekranlar || {}), saldiri: { baslik: "SALDIRI" } }; }],
      ["Görünüş / bütün cihazları etkileyen ayar", (V) => { V.gorunum = { ...(V.gorunum || {}), sadeceSimge: true, saldiri: 1 }; }],
      ["Yeni düğme sayfası", (V) => { V.sayfalar.push({ id: "saldiriSayfa", ad: "Saldırı", dugmeler: [] }); }],
      ["Sayfaya düğme ekleme", (V) => { V.sayfalar[0].dugmeler.push({ id: "dSaldiri", gorev: { tur: "makro", hedef: "mkGizli" } }); }],
      ["Kütüphaneye düğme", (V) => { V.kutuphane = [...(V.kutuphane || []), { id: "kSaldiri", ad: "Saldırı", gorev: { tur: "makro", hedef: "mkGizli" } }]; }],
      ["Düğme ızgarası / düzen", (V) => { V.izgara = { ...(V.izgara || {}), sutun: 9 }; V.duzenler = { ...(V.duzenler || {}), saldiri: {} }; }],
      ["OBS otomasyonu (ortak ayarda)", (V) => { V.otomasyonlar = [{ id: "oSaldiri", ad: "Saldırı", adimlar: [{ tur: "islem", islem: { tur: "sahne", ad: "X" } }] }]; }],
    ];
    for (const [ad, degistir] of ayarlar) {
      const V = kopya(V1); degistir(V);
      const r = await ayarKaydet(c, V);
      d.kontrol(`${ROL}: ${ad} reddedildi`, red(r) && (!r || r.tip !== "ayarlarKaydedildi"), r ? r.tip + (r.cakisma ? " (çakışma: güncel ayar geri gitti)" : "") : "cevap yok");
    }
    const istekler = [
      ["Makro tanımı", { tip: "makrolarKaydet", liste: [{ id: "x", ad: "x", adimlar: [{ tur: "tus", kodlar: ["KeyA"] }] }] }, "makroKayitSonuc"],
      ["Program otomasyonu / tetikleyici", { tip: "otomasyonTanimKaydet", liste: [{ id: "x", adimlar: [{ tur: "bekle", sn: 1 }] }] }, "otomasyonTanimSonuc"],
      ["Sayaç tanımı", { tip: "sayacKaydet", liste: [{ id: "s1", ad: "Sayaç" }] }, "sayacKayitSonuc"],
      ["Yayın listesi tanımı", { tip: "listeKaydet", liste: [{ id: "l1", ad: "Liste" }] }, "listeKayitSonuc"],
      ["Yayın listesine madde ekleme", { tip: "listeMadde", liste: "l1", islem: "ekle", yazi: "x" }, "listeMaddeSonuc"],
      ["Bilgi bandı / ilerleme çubuğu", { tip: "yayinEkranKaydet", bantlar: [{ id: "b1", ad: "Bant", ogeler: [{ yazi: "x" }] }], cubuklar: [] }, "yayinEkranKayitSonuc"],
      ["Topuz profili", { tip: "topuzKaydet", profiller: [] }, "topuzKayitSonuc"],
      ["Topuz profilini sabitleme (Topuz 2)", { tip: "topuzSabitle", profil: "genel" }, "topuzSabitSonuc"],
      ["Program bağlama / mod", { tip: "programTanimKaydet", liste: [] }, "programKayitSonuc"],
      ["Başlat listesi", { tip: "baslatKaydet", liste: [] }, "baslatKayitSonuc"],
      ["Sahne şablonundan sahne kurma", { tip: "sahneOlustur", sablon: "tekKamera", ad: "Saldırı" }, "sahneOlusturSonuc"],
      ["Kendi sahne şablonu kaydetme (K)", { tip: "sahneSablonKaydet", sablon: { ad: "Saldırı", kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "kamera" }] } }, "sahneSablonSonuc"],
      ["Kendi sahne şablonu silme (K)", { tip: "sahneSablonSil", id: "x" }, "sahneSablonSonuc"],
      ["Foto ve klip ayarı", { tip: "fotoKlipAyar", ayar: { sohbet: true } }, "fotoKlipSonuc"],
      ["Mikser uyarı ayarı", { tip: "mikserUyariAyar", ayar: {} }, "mikserRed"],
      ["Çoklu yayın hedefi", { tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1/x" }, "cokluYayinSonuc"],
      ["Bağlantı jetonu", { tip: "baglantiSir", id: "twitch", alan: "x", deger: "y" }, "baglantiSonuc"],
      ["OBS bağlantı ayarı", { tip: "obsAyarKaydet", adres: "ws://10.0.0.1:4455", otomatik: false }, "obsAyar"],
      ["Ayar geçmişinden geri alma", { tip: "ayarGeriAl", no: "x" }, "ayarGecmisiSonuc"],
      ["Yedekten geri dönme", { tip: "yedekGeriDon", id: "x" }, "yedekSonuc"],
      ["Başka cihazın rolünü değiştirme", { tip: "cihazRol", id: "cSahip", rol: "kilitli" }, "cihazRolSonuc"],
      ["Kendine Sahip rolü", { tip: "cihazRol", id: rol === "normal" ? "cNormal" : "cKilitli", rol: "sahip" }, "cihazRolSonuc"],
      ["Başka cihazın eşleşmesini kaldırma", { tip: "cihazIptal", id: "cSahip" }, "cihazListesi"],
      ["Başka cihazın görünümünü değiştirme (CC)", { tip: "cihazGoster", id: "cSahip", goster: "panel" }, "cihazRolSonuc"],
      ["Kendi görünümünü değiştirme (CC)", { tip: "cihazGoster", id: rol === "normal" ? "cNormal" : "cKilitli", goster: "hepsi" }, "cihazRolSonuc"],
    ];
    for (const [ad, m, cevap] of istekler) {
      const r = await istek(c, m, cevap, 1500);
      d.kontrol(`${ROL}: ${ad} reddedildi`, red(r), r ? r.tip + (r.ok === false ? " ok:false" : "") : "cevap yok (sessizce yok sayıldı)");
    }
    await uyu(1200);
    const sonra = fotograf();
    const degisen = Object.keys({ ...once, ...sonra }).filter((f) => once[f] !== sonra[f]);
    d.kontrol(`${ROL}: hiçbir tanım dosyası değişmedi`, degisen.length === 0, degisen.join(", "));
    d.kontrol(`${ROL}: cihaz rolleri ve eşleşmeler aynı`, roller() === rolOnce, roller());
    d.kontrol(`${ROL}: sunucudaki ortak ayar aynı`, ayni(await sunucuV(), V1));
    c.kapat();
  }
}
}

export async function bolum19() {
// ---------- 19. "OBS'e hepsini gönder" sadece bilgisayardan (iş kartı F) ----------
// Telefon (Sahip dahil, şifreli bağlantıdan) bu komutu kullanamaz: OBS'e hiç sorulmadan "sadece bilgisayardan" cevabı alır.
// Bilgisayar aynı komutta başka sebeple (burada OBS bağlı değil) cevap alır: ret rolden geliyor, OBS'in durumundan değil.
// Deneme bağlantısı hiçbir şey çalıştırmaz. Davranışın OBS tarafı (sadece gerekenler, silme yok, kullanıcının kaynağı) duman-testi 15'te.
if (calis(19)) {
  const d = deneme(19, "OBS'e hepsini gönder: sadece bilgisayardan");
  const SOZ = /sadece bilgisayardan|only be done from the computer/i;
  const s = await girisYap("sahip"), n = await girisYap("normal"), kl = await girisYap("kilitli");
  const sz = await girisYap("sahip", { sifreli: false });
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHos = await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  const kayitBas = sunucuCikti.join("").length;
  for (const tur of ["obsHepsiBak", "obsHepsiGonder"]) {
    const rs = s && await komut(s, tur);
    d.kontrol(`Sahip (şifreli) ${tur}: reddedildi, "sadece bilgisayardan"`, !!rs && rs.ok === false && SOZ.test(rs.hata || ""), rs && rs.hata);
    const rn = n && await komut(n, tur);
    d.kontrol(`Normal ${tur}: reddedildi`, !!rn && rn.ok === false && SOZ.test(rn.hata || ""), rn && rn.hata);
    const rk = kl && await komut(kl, tur);
    d.kontrol(`Kilitli ${tur}: reddedildi`, !!rk && rk.ok === false, rk && rk.hata);
    const rz = sz && await komut(sz, tur);
    d.kontrol(`Sahip şifresiz bağlantıdan ${tur}: reddedildi`, !sz || (!!rz && rz.ok === false), sz ? rz && rz.hata : "şifresiz giriş zaten yok");
    const rp = pcHos && pcHos.tip === "hosgeldin" ? await komut(pc, tur) : null;
    d.kontrol(`Bilgisayar ${tur}: "sadece bilgisayardan" reddi yok (OBS bağlı değil cevabı)`, !!rp && rp.ok === false && !SOZ.test(rp.hata || "") && /OBS/.test(rp.hata || ""), rp && rp.hata);
  }
  await uyu(200);
  d.kontrol("Telefonun reddi kayda yazıldı", /hepsini gönder" isteği reddedildi/.test(sunucuCikti.join("").slice(kayitBas)));
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi(); x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cSahip", rol: "sahip" } });
  await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  const dx = await komut(x, "obsHepsiGonder");
  d.kontrol("Deneme bağlantısı çalıştırmaz (sadece deneme cevabı, liste yok)", !dx || (dx.deneme === true && !dx.liste && !("gonderilen" in dx)));
  for (const c of [s, n, kl, sz, pc, x]) if (c) c.kapat();
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
}

export async function bolum22() {
// ---------- 22. Kilitli cihaz: bütün mesaj tipleri (E2 7. madde ve tarama) ----------
// Kural: Kilitli cihaz sadece kilitli sayfasını kullanır. Programlar düğmesinin geçiş penceresi (gecisListesi / gecisSec / gecisPencere)
// eskiden kilit denetiminin dışındaydı: Kilitli cihaz açık programların listesini alıp birini öne getirebiliyordu. Aynı türden açık
// kalmasın diye sunucudaki BÜTÜN mesaj tipleri (sunucu/*.js TIPLER + komutlar.js m.tip) Kilitli cihazdan gönderilir: hiçbiri bilgisayarda
// iş yaptırmaz (kuru kayıt boş), tanım/ayar/cihaz dosyası değişmez. Aynı istekler kilitsiz şifreli cihazdan kabul edilir (red kilitten gelir).
if (calis(22)) {
  const d = deneme(22, "Kilitli cihaz: program geçişi penceresi, OBS mikseri, yönetici işlemi reddedilir; bütün mesaj tipleri taranır, hiçbiri iş yaptırmaz (E2)");
  const SAHTE = path.join(VERI, "sahte-pencereler.json");
  fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Sol ekran", ana: true }], pencereler: [{ exe: "cizim.exe", ad: "Çizim", ekran: 1, baslik: "x" }] }));
  const KILIT = /kilitli|locked/i;
  const kl = await girisYap("kilitli"), n = await girisYap("sahip2"); // karşılaştırma: kilitsiz şifreli cihaz (cNormal önceki denemelerde "şifresiz" işaretlenebiliyor)
  d.kontrol("Kilitli ve kilitsiz (Sahip 2) telefon girdi", !!kl && !!n);
  if (kl && n) {
    // a) Kilitsiz cihaz: geçiş listesi gelir (karşılaştırma için)
    const nl = await istek(n, { tip: "gecisListesi" }, "gecisListesi");
    d.kontrol("Kilitsiz cihaza geçiş listesi geldi (karşılaştırma)", !!nl && nl.ok === true && nl.liste.length > 0, nl && JSON.stringify(nl.liste.map((x) => x.ad)));
    // b) Kilitli cihaz: liste gelmez, öne getirme / taşıma yapılmaz
    const t0 = Date.now();
    const kL = await istek(kl, { tip: "gecisListesi" }, "gecisListesi");
    const gid = kL && kL.liste && kL.liste[0] ? kL.liste[0].id : (nl && nl.liste[0] ? nl.liste[0].id : "x");
    const kS = await istek(kl, { tip: "gecisSec", id: gid }, "gecisSonuc");
    const kP = await istek(kl, { tip: "gecisPencere", id: gid, islem: "digerEkran" }, "gecisPencereSonuc");
    await uyu(500);
    const giden = kuruCagrilar(t0).filter((c) => /programiOneAl|programYenidenCalistir|pencere|baslat/i.test(c.islev));
    console.log(`     Kilitli: gecisListesi ${kL ? (kL.ok ? "ok, " + kL.liste.length + " program" : "red: " + kL.hata) : "cevap yok"} · gecisSec ${kS ? (kS.ok ? "ok" : "red: " + kS.hata) : "cevap yok"} · gecisPencere ${kP ? (kP.ok ? "ok" : "red: " + kP.hata) : "cevap yok"}`);
    d.kontrol("Kilitli cihaza açık programlar listesi gitmedi (kilit reddi)", !!kL && kL.ok === false && !(kL.liste || []).length && KILIT.test(kL.hata || ""), kL && (kL.hata || JSON.stringify(kL.liste)));
    d.kontrol("Kilitli cihazdan geçiş seçimi ve pencere taşıma reddedildi, bilgisayara hiçbir şey gitmedi",
      !!kS && !kS.ok && KILIT.test(kS.hata || "") && !!kP && !kP.ok && KILIT.test(kP.hata || "") && !giden.length, giden.map((c) => c.islev).join(","));
    // c) OBS mikseri ve yönetici işlemi
    const kM = await istek(kl, { tip: "mikserSes", uuid: "x", db: -10 }, "mikserRed");
    const kM2 = await istek(kl, { tip: "mikserSessiz", uuid: "x", sessiz: true }, "mikserRed");
    const kY = await istek(kl, { tip: "yoneticiIslem", istek: "y1", grup: "x", islem: "kilitAc" }, "yoneticiSonuc");
    const nM = await istek(n, { tip: "mikserSes", uuid: "x", db: -10 }, "mikserRed");
    d.kontrol("Kilitli cihazdan OBS mikser sesi/sessizi ve yönetici işlemi kilit sebebiyle reddedildi (kilitsizde red kilitten değil)",
      !!kM && KILIT.test(kM.sebep || "") && !!kM2 && KILIT.test(kM2.sebep || "") && !!kY && !kY.ok && KILIT.test(kY.hata || "") && !!nM && !KILIT.test(nM.sebep || ""),
      [kM && kM.sebep, kY && kY.hata, nM && nM.sebep].join(" | "));
    // d) Tarama: sunucudaki bütün mesaj tipleri Kilitli cihazdan (zararsız yük). Hiçbiri bilgisayarda iş yaptırmaz, dosya değiştirmez.
    const SUN = path.join(KOK, "sunucu"), tipler = new Set();
    for (const f of fs.readdirSync(SUN).filter((x) => x.endsWith(".js"))) {
      const s = fs.readFileSync(path.join(SUN, f), "utf8");
      for (const m of s.matchAll(/const TIPLER = \[([^\]]*)\]/g)) for (const t of m[1].matchAll(/"([A-Za-z]+)"/g)) tipler.add(t[1]);
    }
    for (const m of fs.readFileSync(path.join(SUN, "komutlar.js"), "utf8").matchAll(/m\.tip === "([A-Za-z]+)"/g)) tipler.add(m[1]);
    const dosyalar = () => fs.readdirSync(VERI).filter((f) => f.endsWith(".json") && !["cihazlar.json", "deneme-sonuclari.json", "sahte-pencereler.json"].includes(f)).sort()
      .map((f) => f + ":" + crypto.createHash("sha256").update(fs.readFileSync(path.join(VERI, f))).digest("hex").slice(0, 12)).join(",");
    const roller = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar.map((c) => c.id + ":" + c.rol + (c.klavye ? "+k" : "")).sort().join(","); } catch { return "?"; } };
    await uyu(1100);
    const once = dosyalar(), onceRol = roller(), t1 = Date.now();
    const YUK = { istek: 1, id: gid, uuid: "x", db: -10, sessiz: true, islem: "one", grup: "x", hedef: "cNormal", acik: true, rol: "sahip", goster: "panel",
      mod: "", no: 1, durum: "oldu", ad: "x", kod: "en", y: "x", t: "enter", sayfa: "anaSayfa" };
    for (const tip of [...tipler].sort()) kl.gonder({ tip, ...YUK });
    for (const tur of ["makro", "otomasyon", "sayac", "liste", "bilgiBandi", "medya", "topuz", "kameraKonum", "yayinBaslat", "sahneSec", "ogeSil"]) kl.gonder({ tip: "komut", id: "t" + tur, tur, veri: { id: "mkIzinli", no: 1, islem: "oynat" } });
    await uyu(2500);
    const is = kuruCagrilar(t1), sonra = dosyalar(), sonraRol = roller();
    console.log(`     ${tipler.size} mesaj tipi + 11 komut türü Kilitli cihazdan gönderildi; bilgisayara giden: ${is.map((c) => c.islev).join(",") || "yok"}`);
    d.kontrol(`Tarama: ${tipler.size} mesaj tipinin hiçbiri Kilitli cihazdan bilgisayarda iş yaptırmadı`, !is.length, is.map((c) => c.islev).join(","));
    d.kontrol("Tarama: tanım/ayar dosyaları ve cihaz rolleri/izinleri değişmedi", once === sonra && onceRol === sonraRol, once === sonra ? onceRol + " → " + sonraRol : "dosya değişti");
    d.kontrol("Kilitli bağlantı açık kaldı, sunucu ayakta", !kl.kapandi && !sunucuKapandi);
  }
  if (kl) kl.kapat(); if (n) n.kapat();
  try { fs.rmSync(SAHTE, { force: true }); } catch { /* önemsiz */ }
}
}
