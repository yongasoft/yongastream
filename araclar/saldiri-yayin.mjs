// Saldırı denemesi, yayın: çoklu yayın, performans özeti, uyarı ekranı.
// Bölümler: 15, 25, 37. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TWITCH_PORT, KOK, uyu, IP, VERI, anahtar, YEREL, sunucuKapandi, baglan, girisYap, yazanSahip, komut, istek, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum15() {
// ---------- 15. Çoklu yayın (iş kartı U) ----------
// Aç/kapa, platform adresi ve anahtar sadece bilgisayardan (Sahip telefon da, deneme bağlantısı da yapamaz). Yerel alıcı açıkken ev ağı
// adresinden bağlanılamaz; bozuk el sıkışma, dev parça boyu, dev komut, çok akış, iç içe AMF, sessiz bağlantı, yuva doldurma ve yanlış
// yerel anahtar sadece o bağlantıyı kapatır, sunucu ayakta kalır. Hiçbir şey gerçek platforma gitmez (her şey 127.0.0.1).
if (calis(15)) {
  const d = deneme(15, "Çoklu yayın: sadece bilgisayardan; yerel alıcı bozuk/kötü niyetli akışta düşmüyor, dışarıdan bağlanılamıyor");
  const R = await import(pathToFileURL(path.join(KOK, "sunucu", "rtmp.js")).href);
  const YP = 18790;
  const dinliyor = (host, port) => new Promise((c) => { const s = net.connect(port, host); s.once("connect", () => { s.destroy(); c(true); }); s.once("error", () => c(false)); setTimeout(() => { s.destroy(); c(false); }, 1500); });
  const s = await girisYap("sahip");
  if (s) {
    const r = await Promise.all([istek(s, { tip: "cokluYayinAc", acik: true }, "cokluYayinSonuc"),
      istek(s, { tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1:1/app", anahtar: "saldirgan" }, "cokluYayinSonuc"),
      istek(s, { tip: "cokluYayinHedefSil", id: "000000000000" }, "cokluYayinSonuc"),
      istek(s, { tip: "cokluYayinHedefAc", id: "000000000000", acik: true }, "cokluYayinSonuc")]);
    d.kontrol("Sahip telefondan aç / hedef yaz / hedef sil / hedef aç-kapa reddedildi", r.every((x) => x && x.ok === false), r.map((x) => x ? x.ok : "cevap yok").join(","));
    d.kontrol("Kapı kapalı kaldı (varsayılan kapalı)", !(await dinliyor("127.0.0.1", YP)));
    s.gonder({ tip: "cokluYayinAc", acik: { valueOf: 1 } }); s.gonder({ tip: "cokluYayinHedef", adres: ["rtmp://x"], anahtar: {} });
    d.kontrol("Bozuk çoklu yayın istekleri sunucuyu düşürmedi", !!(await istek(s, { tip: "cokluYayinIste" }, "cokluYayin")) && !s.kapandi);
    s.kapat();
  } else d.kontrol("Sahip telefon girdi", false);
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi(); x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cSahip", rol: "sahip" } });
  const h = await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  if (h && h.tip === "hosgeldin") {
    const ac = await istek(x, { tip: "cokluYayinAc", acik: true }, "cokluYayinSonuc", 1000);
    const dm = await istek(x, { tip: "cokluYayinIste" }, "cokluYayin", 1000);
    d.kontrol("Deneme bağlantısı açamadı ve yerel anahtarı göremedi", !(ac && ac.ok) && !(await dinliyor("127.0.0.1", YP)) && !(dm && "obsAnahtar" in dm));
  } else d.kontrol("Deneme bağlantısı kuruldu", false);
  x.kapat();
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await istek(pc, { tip: "cokluYayinAc", acik: true }, "cokluYayinSonuc");
  const durum = await pc.bekle((m) => m.tip === "cokluYayin" && m.durum === "obsBekleniyor", 3000);
  d.kontrol("Bilgisayardan açıldı; sadece 127.0.0.1'de dinliyor, ev ağı adresinden bağlanılamıyor", !!durum && (await dinliyor("127.0.0.1", YP)) && !(await dinliyor(IP, YP)));
  // Ham bağlantı: el sıkışma yapıp verilen baytları gönderir; sunucu bağlantıyı kapatırsa true
  const ham = (fn, ms = 3000) => new Promise((coz) => {
    const so = net.connect(YP, "127.0.0.1"); let alinan = 0, bitti = false;
    const son = (v) => { if (!bitti) { bitti = true; so.destroy(); coz(v); } };
    so.on("close", () => son(true)); so.on("error", () => son(true));
    setTimeout(() => son(false), ms);
    so.on("connect", () => fn(so, () => { so.write(Buffer.concat([Buffer.from([3]), crypto.randomBytes(1536)])); }));
    so.on("data", (b) => { const once = alinan; alinan += b.length; if (once < 3073 && alinan >= 3073) { so.write(crypto.randomBytes(1536)); so.emit("elSikisti"); } });
  });
  const komutYuk = (...v) => R.parcala({ csid: 3, tur: 20, akis: 0, zaman: 0, yuk: R.amfYaz(...v) }, 128);
  const sonuclar15 = {
    "bozuk sürüm baytı": await ham((so) => so.write(Buffer.concat([Buffer.from([6]), crypto.randomBytes(1536)]))),
    "dev parça boyu": await ham((so, es) => { es(); so.once("elSikisti", () => { const b = Buffer.alloc(4); b.writeUInt32BE(0x7fffffff); so.write(R.parcala({ csid: 2, tur: 1, yuk: b })); }); }),
    "dev komut (1 MB)": await ham((so, es) => { es(); so.once("elSikisti", () => so.write(R.parcala({ csid: 3, tur: 20, yuk: Buffer.alloc(1024 * 1024, 2) }, 128))); }),
    "çok akış (100 csid)": await ham((so, es) => { es(); so.once("elSikisti", () => { const l = []; for (let i = 3; i < 103; i++) l.push(Buffer.from(i < 64 ? [i] : [0, i - 64]), Buffer.from([0, 0, 0, 0, 0, 1, 9, 1, 0, 0, 0, 0x27])); so.write(Buffer.concat(l)); }); }),
    "iç içe AMF (derinlik 40)": await ham((so, es) => { es(); so.once("elSikisti", () => {
      let ic = Buffer.from([5]); for (let i = 0; i < 40; i++) ic = Buffer.concat([Buffer.from([3, 0, 1, 0x61]), ic, Buffer.from([0, 0, 9])]);
      so.write(R.parcala({ csid: 3, tur: 20, yuk: Buffer.concat([R.amfYaz("connect", 1), ic]) }, 128)); }); }),
    "anahtarsız publish": await ham((so, es) => { es(); so.once("elSikisti", () => so.write(Buffer.concat([komutYuk("connect", 1, { app: "yonga" }), komutYuk("createStream", 2, null), komutYuk("publish", 0, null, "tahmin-edilen", "live")]))); }),
    "yanlış uygulama adı": await ham((so, es) => { es(); so.once("elSikisti", () => so.write(komutYuk("connect", 1, { app: "../../etc" }))); }),
    "sessiz bağlantı (10 sn)": await ham(() => {}, 13000),
  };
  const kapanmayan = Object.entries(sonuclar15).filter(([, v]) => !v).map(([k]) => k);
  d.kontrol("Bozuk/kötü niyetli her akışta sadece o bağlantı kapandı", !kapanmayan.length, kapanmayan.join(", "));
  const yuvalar = await Promise.all(Array.from({ length: 12 }, () => new Promise((c) => { const so = net.connect(YP, "127.0.0.1"); so.on("error", () => {}); so.on("connect", () => c(so)); setTimeout(() => c(so), 1500); })));
  await uyu(500);
  const acikKalan = yuvalar.filter((so) => !so.destroyed && so.readyState === "open").length;
  yuvalar.forEach((so) => so.destroy());
  await uyu(300);
  d.kontrol("Yuva doldurma: aynı anda en çok 4 bağlantı açık kaldı", acikKalan <= 4, `açık ${acikKalan}/12`);
  const yanlis = R.hedefGonderici({ adres: R.adresCoz(`rtmp://127.0.0.1:${YP}/yonga`), anahtar: "yanlis", durum: () => {} });
  await uyu(1500); const yb = yanlis.bagli(); yanlis.kapat();
  d.kontrol("Yanlış yerel anahtarla yayın kabul edilmedi", !yb);
  const son = await istek(pc, { tip: "cokluYayinIste" }, "cokluYayin");
  d.kontrol("Sunucu ayakta, yerel alıcı hâlâ dinliyor", !sunucuKapandi && !!son && son.acik === true && (await dinliyor("127.0.0.1", YP)));
  await istek(pc, { tip: "cokluYayinAc", acik: false }, "cokluYayinSonuc");
  await uyu(300);
  d.kontrol("Kapatınca kapı kapandı", !(await dinliyor("127.0.0.1", YP)));
  // U 3. adım: birden çok platform. Bilgisayar iki platform ekler; Sahip telefon başkasının satırını değiştiremez, kapatamaz, silemez,
  // adresini göremez; bozuk kimlik/ad sunucuyu düşürmez; liste sınırı (10) aşılamaz.
  const ekle = (yuk) => istek(pc, { tip: "cokluYayinHedef", ...yuk }, "cokluYayinSonuc");
  const e1 = await ekle({ adres: "rtmp://127.0.0.1:1/app" }), e2 = await ekle({ adres: "rtmps://127.0.0.1:2/", ad: "İkinci" });
  const s2 = await girisYap("sahip");
  if (s2 && e1 && e2 && e1.id && e2.id) {
    const ilkL = await istek(s2, { tip: "cokluYayinIste" }, "cokluYayin");
    const r2 = await Promise.all([istek(s2, { tip: "cokluYayinHedef", id: e1.id, adres: "rtmp://127.0.0.1:9/ele", anahtar: "saldirgan" }, "cokluYayinSonuc"),
      istek(s2, { tip: "cokluYayinHedefAc", id: e2.id, acik: false }, "cokluYayinSonuc"),
      istek(s2, { tip: "cokluYayinHedefSil", id: e1.id }, "cokluYayinSonuc")]);
    const sonL = await istek(pc, { tip: "cokluYayinIste" }, "cokluYayin");
    d.kontrol("Sahip telefon bilgisayarın eklediği platformu değiştiremedi, kapatamadı, silemedi; adres yolunu göremedi",
      r2.every((x) => x && x.ok === false) && !!sonL && sonL.hedefler.length === 2 && sonL.hedefler[0].adres === "rtmp://127.0.0.1:1/app" && sonL.hedefler[1].acik === true
      && !!ilkL && ilkL.hedefler.length === 2 && !ilkL.hedefler.some((h) => "adres" in h || "anahtarVar" in h), r2.map((x) => x ? x.ok : "cevap yok").join(","));
    s2.kapat();
  } else d.kontrol("Sahip telefon girdi, bilgisayar iki platform ekledi", false);
  // K1 (U 3. adım incelemesi): ortası çok uzun boşluklu adres sunucuyu kilitlemez (bilgisayar arayüzü bile olsa)
  const k1Bas = Date.now();
  pc.gonder({ tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1/" + " ".repeat(300000) + "a" });
  const k1Cevap = await istek(pc, { tip: "cokluYayinIste" }, "cokluYayin", 5000);
  d.kontrol("Ortası 300 bin boşluklu adres sunucuyu kilitlemedi (bir saniyeden kısa sürede cevap)", !!k1Cevap && Date.now() - k1Bas < 1000, `${Date.now() - k1Bas} ms`);
  pc.gonder({ tip: "cokluYayinHedefSil", id: { toString: 1 } }); pc.gonder({ tip: "cokluYayinHedefAc", id: ["x"], acik: "evet" });
  pc.gonder({ tip: "cokluYayinHedef", id: "../../x", adres: "rtmp://127.0.0.1/x" }); pc.gonder({ tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1/x", ad: { a: 1 } });
  pc.gonder({ tip: "cokluYayinHedef", adres: "rtmp://127.0.0.1/x", ad: "a b" });
  const bozukL = await istek(pc, { tip: "cokluYayinIste" }, "cokluYayin");
  d.kontrol("Bozuk kimlik, ad ve tipler sunucuyu düşürmedi, listeye satır eklemedi", !sunucuKapandi && !!bozukL && bozukL.hedefler.length === 2);
  const fazlaR = [];
  for (let i = 0; i < 10; i++) fazlaR.push(await ekle({ adres: `rtmp://127.0.0.1:3/a${i}` }));
  const doluL = await istek(pc, { tip: "cokluYayinIste" }, "cokluYayin");
  d.kontrol("Platform sayısı sınırı: en çok 10, fazlası reddedildi", !!doluL && doluL.hedefler.length === 10 && fazlaR.filter((x) => x && x.ok).length === 8 && fazlaR.slice(8).every((x) => x && x.ok === false));
  for (const h of (doluL ? doluL.hedefler : [])) await istek(pc, { tip: "cokluYayinHedefSil", id: h.id }, "cokluYayinSonuc");
  pc.kapat();
}
}

export async function bolum25() {
// ---------- 25. Yayın performans özeti (HG 4. parça; sunucu/performans.js) ----------
// Özeti (liste ve dosya) sadece bilgisayar ve Sahip okur; Normal ve Kilitli okuyamaz: cevapta liste/metin yok, red sözü var.
// Yayın olmadığı için liste boştur; olmayan kimlikle dosya istenirse Sahip'e de "bulunamadı" döner, hiçbir dosya yazılmaz.
if (calis(25)) {
  const d = deneme(25, "Yayın performans özeti: bilgisayar ve Sahip okur; Normal ve Kilitli okuyamaz (HG 4. parça)");
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  // Önceki denemeler Sahip cihazın rolünü düşürmüş olabilir: Sahip rolünü bilgisayar geri verir (sadece bilgisayar verebilir)
  await istek(pc, { tip: "cihazRol", id: "cSahip", rol: "sahip" }, "cihazRolSonuc");
  const pl = await istek(pc, { tip: "performansIste", istek: 1 }, "performans");
  d.kontrol("Bilgisayar listeyi okur", !!pl && pl.ok === true && Array.isArray(pl.liste), pl && JSON.stringify(pl).slice(0, 120));
  // Sahip olarak hâlâ Sahip ve şifresiz işareti olmayan cihaz seçilir (önceki denemeler cSahip anahtarını şifresiz bağlantıdan göndermiş olabilir)
  const kayitli = (() => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar; } catch { return []; } })();
  const sahipAnahtar = [["cSahip", "sahip"], ["cSahip2", "sahip2"]].find(([id]) => kayitli.some((c) => c.id === id && c.rol === "sahip" && !c.sifresiz));
  for (const rol of ["sahip", "normal", "kilitli"]) {
    const c = await girisYap(rol === "sahip" && sahipAnahtar ? sahipAnahtar[1] : rol);
    d.kontrol(`${rol}: girdi`, !!c, rol === "sahip" ? JSON.stringify(kayitli.filter((x) => /Sahip/.test(x.id)).map((x) => [x.id, x.rol, !!x.sifresiz])) : "");
    if (!c) continue;
    const l = await istek(c, { tip: "performansIste", istek: 2 }, "performans");
    const f = await istek(c, { tip: "performansDosya", istek: 3, id: "p1" }, "performansDosya");
    if (rol === "sahip") d.kontrol("Sahip listeyi okur; olmayan özet için dosya gelmez", !!l && l.ok === true && Array.isArray(l.liste) && !!f && f.ok === false && !f.metin, JSON.stringify([l, f]).slice(0, 300));
    else d.kontrol(`${rol}: listeyi ve dosyayı okuyamaz`, !!l && l.ok === false && !l.liste && !!f && f.ok === false && !f.metin && /Sahip/.test(l.hata || ""), l ? JSON.stringify(l).slice(0, 120) : "cevap yok");
    c.kapat();
  }
  d.kontrol("Hiçbir özet dosyası yazılmadı (yayın yok)", !fs.existsSync(path.join(VERI, "performans.json")));
  pc.kapat();
}
}

export async function bolum37() {
// ---------- 37. Yayına giden uyarı ekranı (iş kartı PB, 4b; sahte Twitch + deneme kaynağı) ----------
// OBS ekran sayfası (rol ekran) tanımı alır; tanım ve Dene sadece bilgisayar/Sahip (Normal ve şifresiz reddedilir). Bozuk tanım
// varsayılana döner (dış adresli görsel, HTML/ses olmayan ses, uzun kalıp, aşırı süre); toplamı çok büyük tanım reddedilir.
// Sahte Twitch'in takip, abone, hediye abone, bit ve baskını ekrana doğru sözle, sırayla gider (üst üste binmez: aralık ≥ süre);
// deneme kaynağının bağışı para birimiyle. Yayındaki uyarı Sohbet'i alabilen cihaza gider (Kilitli almaz). Olay bildirimi anahtarı
// kapalı tür uyarı vermez. Olay yağmurunda sıra en çok 10, cihaza giden durum mesajı sınırlı, sunucu hızlı cevap verir.
if (calis(37)) {
  const d = deneme(37, "Uyarı ekranı (4b): yetki, bozuk tanım, her olay türü sırayla doğru sözle, anahtar, alıcılar, yağmur");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
  const e = baglan({ sifreli: false, host: "localhost" }); await e.acildi(); e.gonder({ tip: "merhaba", rol: "ekran" });
  const eTanim = await e.bekle((m) => m.tip === "ekranKomut" && m.tur === "uyariTanim", 3000);
  d.kontrol("Bilgisayar, Normal, Sahip, Kilitli, şifresiz Sahip ve OBS ekranı girdi; ekran tanımı aldı",
    !!pcHazir && !!n && !!sh && !!kl && !!sz && !!eTanim && !!eTanim.veri.tanim.turler.baskin);
  const goster = (bas) => e.gelen.slice(bas).filter((m) => m.tip === "ekranKomut" && m.tur === "uyariGoster").map((m) => m.veri);
  const soz = (u) => u.soz.map((p) => p.y).join("");
  if (tw && pcHazir && n && sh && kl && sz && eTanim) {
    // 1) Yetki
    const rN = await istek(n, { tip: "uyariKaydet", tanim: {} }, "uyariSonuc"), rND = await istek(n, { tip: "uyariDene", tur: "takip" }, "uyariSonuc");
    const rZ = await istek(sz, { tip: "uyariDene", tur: "takip" }, "uyariSonuc"), rK = await istek(kl, { tip: "uyariKaydet", tanim: {} }, "uyariSonuc");
    const nT = n.gelen.some((m) => m.tip === "uyariTanim"), pT = pc.gelen.find((m) => m.tip === "uyariTanim");
    d.kontrol("Normal, Kilitli ve şifresiz Sahip tanım yazamaz ve Dene yapamaz; tanım sadece yazabilene gider (varsayılanıyla)",
      rN && rN.ok === false && rND && rND.ok === false && rZ && rZ.ok === false && (!rK || rK.ok === false) && !nT && !!pT && !!pT.varsayilan, JSON.stringify([rN, rND, rZ, rK].map((x) => x && x.ok)));
    // 2) Bozuk tanım varsayılana döner; çok büyük toplam reddedilir
    const rB = await istek(pc, { tip: "uyariKaydet", tanim: { turler: { takip: { kalip: "<script>x</script>" + "y".repeat(500), gorsel: "http://198.51.100.1/x.png", ses: { tur: "ozel", veri: "data:text/html;base64,PHNjcmlwdD4=" }, sure: 999 },
      abone: { ses: { tur: "ozel", veri: "data:audio/mpeg;base64,QUFB", ad: "a‮b" } }, bilinmeyen: { kalip: "x" } }, gorunus: { zeminResim: "http://198.51.100.1/a.png", zemin: "resim" } } }, "uyariSonuc");
    const kayitli = JSON.parse(fs.readFileSync(path.join(VERI, "uyarilar.json"), "utf8"));
    const tk = kayitli.turler.takip;
    d.kontrol("Bozuk tanım: dış adresli görsel/arka plan ve ses olmayan dosya atıldı, kalıp 80 harf, süre 30, bilinmeyen tür yok; gerçek ses kaldı, adındaki yön karakteri süzüldü",
      rB && rB.ok === true && tk.gorsel === "" && tk.ses.tur === "ikiTon" && tk.kalip.length === 80 && tk.sure === 30 && !kayitli.turler.bilinmeyen && kayitli.gorunus.zemin === "renk" &&
      kayitli.gorunus.zeminResim === "" && kayitli.turler.abone.ses.tur === "ozel" && kayitli.turler.abone.ses.ad === "ab", JSON.stringify(tk).slice(0, 160));
    const buyuk = { turler: {} };
    for (const t of ["takip", "abone", "hediyeAbone", "bagis", "baskin"]) buyuk.turler[t] = { gorsel: "data:image/png;base64," + "A".repeat(599000), ses: { tur: "ozel", veri: "data:audio/mpeg;base64," + "A".repeat(1390000) } };
    const rC = await istek(pc, { tip: "uyariKaydet", tanim: buyuk }, "uyariSonuc", 8000);
    d.kontrol("Toplamı çok büyük tanım reddedildi (dosya değişmedi)", rC && rC.ok === false && JSON.parse(fs.readFileSync(path.join(VERI, "uyarilar.json"), "utf8")).turler.takip.sure === 30, rC && rC.hata);
    // Deneme için: kısa süreler, hazır sözler
    const kisa = { turler: {} };
    for (const t of ["takip", "abone", "hediyeAbone", "bagis", "baskin"]) kisa.turler[t] = { sure: 3 };
    const rKisa = await istek(pc, { tip: "uyariKaydet", tanim: kisa }, "uyariSonuc");
    const eYeni = await e.bekle((m) => m.tip === "ekranKomut" && m.tur === "uyariTanim" && m.veri.tanim.turler.takip.sure === 3, 3000);
    d.kontrol("Kaydedilen tanım OBS ekranına hemen gitti", rKisa && rKisa.ok && !!eYeni);
    // Tam turda önceki bölümlerin olayları da sıraya girer: sıra boşalmadan bu bölümün sayımı başlamaz
    for (const s0 = Date.now(); Date.now() - s0 < 90000; await uyu(1000)) { const dr = await istek(pc, { tip: "uyariIste" }, "uyariDurum"); if (dr && !dr.simdi && !dr.sira) break; }
    // Dene platform seçerek (bağlı olması gerekmez): Sahip YouTube aboneliğini dener; bozuk platform adı reddedilir
    const ebD = e.gelen.length;
    const rP = await istek(sh, { tip: "uyariDene", tur: "abone", platform: "youtube" }, "uyariSonuc"), rPB = await istek(pc, { tip: "uyariDene", tur: "abone", platform: "../x" }, "uyariSonuc");
    const gD = await e.bekle((m) => m.tip === "ekranKomut" && m.tur === "uyariGoster", 3000, ebD);
    d.kontrol("Dene platformla: Sahip 'YouTube aboneliği' örneği yayına gitti (platformun sözüyle), bozuk platform adı reddedildi",
      rP && rP.ok && rPB && rPB.ok === false && !!gD && gD.veri.soz.map((x) => x.y).join("") === "Örnek izleyici 3 aydır kanal üyesi", gD && gD.veri.soz.map((x) => x.y).join(""));
    await uyu(3800);
    // 3) Sahte Twitch: her tür sırayla, doğru sözle
    const pBas = pc.gelen.length;
    const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;
    await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
    tw.onayla();
    const bagli = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli" && b.giris.durum === "bagli" && !b.giris.kod; }, 10000, pBas);
    await uyu(1500);
    const eb = e.gelen.length, nb = n.gelen.length, kb = kl.gelen.length;
    tw.takip("Takipci37"); tw.abone("EskiAbone", { ay: 7, mesaj: "yedi <b>ay</b>" }); tw.hediyeAbone(null, 5); tw.bit("Bitci", 100, "selam"); tw.baskin("Akinci", 42);
    const s0 = Date.now();
    while (Date.now() - s0 < 25000 && goster(eb).length < 5) await uyu(100);
    const g = goster(eb);
    const sozler = g.map(soz).join(" | ");
    const BEKLENEN = "Takipci37 takip etti | EskiAbone 7 aydır abone | Gizli destekçi 5 abonelik hediye etti | Bitci 100 bit gönderdi | Akinci 42 kişiyle baskın yaptı";
    d.kontrol("Twitch'in beş olay türü ekrana sırayla doğru sözle gitti; mesaj yazı olarak", !!bagli && sozler === BEKLENEN && g[1].metin === "yedi <b>ay</b>" && g[3].metin === "selam", sozler);
    // Sunucu her uyarıyı bir öncekinin süresi (3 sn) + ara dolunca yollar: beşi en az 4 × 3 sn sürer
    d.kontrol("Üst üste binmedi: her uyarı bir öncekinin süresi dolmadan gelmedi (5 uyarı ≥ 4 × 3 sn)", g.length === 5 && Date.now() - s0 >= 4 * 3000 - 500, `${Date.now() - s0} ms`);
    const nDurum = n.gelen.slice(nb).filter((m) => m.tip === "uyariDurum"), kDurum = kl.gelen.slice(kb).filter((m) => m.tip === "uyariDurum");
    d.kontrol("Şifreli Normal telefon yayındaki uyarıyı gördü; Kilitli görmedi", nDurum.some((m) => m.simdi && m.simdi.yazi === "Akinci 42 kişiyle baskın yaptı") && !kDurum.length, `${nDurum.length}/${kDurum.length}`);
    // 4) Deneme kaynağı: bağış para birimiyle (Süper Sohbet biçimi)
    await uyu(3800);
    const eb2 = e.gelen.length;
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    const s1 = Date.now();
    while (Date.now() - s1 < 20000 && !goster(eb2).some((u) => u.tur === "bagis")) await uyu(100);
    const bg = goster(eb2).find((u) => u.tur === "bagis");
    // Tam turda deneme kaynağının bağışı (kimlik d-1) önceki bölümde görülmüştür: tekrar sayıldığı için uyarı olmaz; biçim o zaman sözün kendisinden denetlenir
    let bgSoz = bg && soz(bg);
    const TRD = JSON.parse(fs.readFileSync(new URL("../arayuz/dil/tr.json", import.meta.url), "utf8"));
    if (!bg) { await import("./../arayuz/js/uyari-soz.js"); bgSoz = globalThis.UyariSoz({ tur: "bagis", platform: "deneme", kullanici: "bagisci", tutar: 12.5, birim: "TRY" }, "", (k, v) => String(TRD[k] ?? k).replace(/\{(\w+)\}/g, (x, y) => (v && v[y] !== undefined ? v[y] : x)), "tr").map((p) => p.y).join(""); }
    d.kontrol("Para birimli bağış biçimlendi (12,50 TL), aynı kimlikli ikinci bağış uyarı olmadı", /12,50/.test(bgSoz || "") && goster(eb2).filter((u) => u.tur === "bagis").length === (bg ? 1 : 0), (bg ? "" : "tekrar: ") + bgSoz);
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
    // 5) Anahtar kapalı tür uyarı vermez
    while (Date.now() - s1 < 40000) { const dr = pc.gelen.filter((m) => m.tip === "uyariDurum").pop(); if (dr && !dr.simdi && !dr.sira) break; await uyu(200); }
    await istek(sh, { tip: "olayBildirimAyar", ayar: { takip: false } }, "olayBildirimSonuc");
    const eb3 = e.gelen.length;
    tw.takip("Gorunmeyen"); tw.baskin("Gorunen", 3);
    await uyu(1500);
    d.kontrol("Takip anahtarı kapalıyken takip uyarı vermedi, baskın verdi", goster(eb3).map(soz).join(" | ") === "Gorunen 3 kişiyle baskın yaptı", goster(eb3).map(soz).join(" | "));
    await istek(sh, { tip: "olayBildirimAyar", ayar: { takip: true } }, "olayBildirimSonuc");
    // 6) Yağmur: 50 takip → sıra en çok 10, cihaza giden durum sınırlı, sunucu hızlı
    await uyu(3800);
    const eb4 = e.gelen.length, nb4 = n.gelen.length, ty = Date.now();
    for (let i = 0; i < 50; i++) tw.takip("Yagmur" + i);
    await uyu(2500);
    const dl = n.gelen.slice(nb4).filter((m) => m.tip === "uyariDurum"), enCokSira = Math.max(0, ...dl.map((m) => m.sira));
    const t0 = Date.now(); const rI = await istek(n, { tip: "uyariIste" }, "uyariDurum"); const cevapMs = Date.now() - t0;
    d.kontrol("Yağmur: ekranda tek uyarı, sırada en çok 10, telefona en çok 15 durum mesajı, sunucu 300 ms içinde cevap verdi",
      goster(eb4).length === 1 && enCokSira === 10 && dl.length <= 15 && !!rI && cevapMs <= 300, `${goster(eb4).length} uyarı, sıra ${enCokSira}, ${dl.length} durum, ${cevapMs} ms, ${Date.now() - ty} ms`);
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, n, sh, kl, sz, e]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}
