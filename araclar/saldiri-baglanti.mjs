// Saldırı denemesi, bağlantı: çökertme, bilgisayar taklidi, eşleştirme, HTTP, ekran sayfaları, sertifika, deneme bağlantısı.
// Bölümler: 5, 7, 8, 9, 10, 11, 12, 13. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import { PORT, HTTPS_PORT, uyu, IP, VERI, anahtar, K, YEREL, cihaz, sunucuKapandi, baglan, girisYap, komut, istek, sunucuV, kopya, ayni, kuruCagrilar, kuruBekle, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum5() {
// ---------- 5. Çökertme (S7/S8 hafif) ----------
if (calis(5)) {
  const d = deneme(5, "Çökertme: sunucu ayakta kalır, meşru cihaz çalışır (S7/S8)");
  // a) bozuk JSON (girişsiz ve girişli)
  const a = baglan();
  await a.acildi();
  for (const x of ["{", "null", "[]", "{\"tip\":5}", "\u0000\u0001", "{\"tip\":\"merhaba\",\"anahtar\":{\"a\":1}}"]) a.gonder(x);
  const n = await girisYap("normal");
  if (n) for (const x of ["{", "{\"tip\":\"komut\",\"tur\":{}}", "{\"tip\":\"ayarlarKaydet\",\"V\":\"x\"}", "{\"tip\":\"komut\",\"veri\":null}", "{\"tip\":\"__proto__\"}"]) n.gonder(x);
  await uyu(800);
  const p1 = n ? await komut(n, "kaynakListesi") : null;
  d.kontrol("Bozuk JSON sonrası sunucu ayakta, girişli bağlantı cevap veriyor", !sunucuKapandi && !!p1, p1 ? "" : "cevap yok");
  a.kapat();

  // b) girişsiz büyük mesaj: 16 KB'ı geçince kesilir
  const b = baglan();
  await b.acildi();
  b.gonder(JSON.stringify({ tip: "merhaba", anahtar: "x".repeat(200 * 1024) }));
  await uyu(800);
  d.kontrol("Girişsiz 200 KB mesaj gönderen bağlantı kesildi", b.kapandi);

  // c) girişli cihazdan çok büyük mesajlar (S7): 20 × ~11 MB; bu sırada başka cihazın cevap süresi
  if (n) {
    const olcen = await girisYap("sahip");
    const buyuk = JSON.stringify({ tip: "durus", durum: "x".repeat(11 * 1024 * 1024) });
    const sureler = [];
    const bas = Date.now();
    let gonderildi = 0;
    const gonderici = (async () => {
      for (let i = 0; i < 20 && !n.kapandi; i++) {
        // yuvaya yazılana kadar bekle (bellekte birikmesin)
        await new Promise((c) => { try { n.ws.send(buyuk, () => c()); } catch { c(); } });
        gonderildi++;
      }
    })();
    // Gönderim bittikten sonra da 3 sn ölçülür: sunucu büyük mesajları gönderimden sonra ayrıştırıyor olabilir
    let bitti = 0;
    while (Date.now() - bas < 60000) {
      const t = Date.now();
      const c = olcen ? await komut(olcen, "kaynakListesi") : null;
      sureler.push(c ? Date.now() - t : 4000);
      if (!bitti && (gonderildi >= 20 || n.kapandi)) bitti = Date.now();
      if (bitti && Date.now() - bitti > 3000) break;
      await uyu(50);
    }
    await gonderici;
    const enCok = Math.max(...sureler);
    console.log(`    (20 × 11 MB, ${Math.round((Date.now() - bas) / 100) / 10} sn; başka cihazın en uzun cevap süresi ${enCok} ms, ${sureler.length} ölçüm)`);
    d.kontrol("Büyük mesaj selinden sonra sunucu ayakta", !sunucuKapandi);
    d.kontrol("Küçük türde (durus) 11 MB mesaj gönderen girişli bağlantı kesildi (ayrıştırılmadan)", n.kapandi);
    if (enCok > 1000) d.zayif("Büyük mesaj selinde başka cihazların cevabı yavaşladı (S7)", `${enCok} ms`);
    if (olcen) olcen.kapat();
    n.kapat();
    // c2) izinli büyük tür (ayarlarKaydet) de bağlantı başına bütçeli: 10 sn'de 40 MB'ı geçen kopar (S7)
    const n2 = await girisYap("normal");
    if (n2) {
      const ayarBuyuk = JSON.stringify({ tip: "ayarlarKaydet", V: { sayfalar: [], dolgu: "x".repeat(11 * 1024 * 1024) }, temel: -1 });
      for (let i = 0; i < 6 && !n2.kapandi; i++) await new Promise((c) => { try { n2.ws.send(ayarBuyuk, () => c()); } catch { c(); } });
      await uyu(1500);
      d.kontrol("10 sn içinde 6 × 11 MB ayar kaydı gönderen bağlantı koparıldı (bütçe 40 MB)", n2.kapandi);
      n2.kapat();
    }
  }

  // d) kısa sürede çok mesaj: saniyede 300'ü geçen bağlantı koparılır
  const f = await girisYap("normal");
  if (f) {
    for (let i = 0; i < 400; i++) f.gonder({ tip: "durus", durum: "dikey" });
    await uyu(1000);
    d.kontrol("Saniyede 400 mesaj gönderen bağlantı koparıldı", f.kapandi, f.kod ? "kod " + f.kod : "");
    f.kapat();
  }

  // e) çok sayıda girişsiz bağlantı (S8): aynı adresten 12 bağlantı açık tutulurken meşru cihaz girebiliyor mu
  const yigin = [];
  for (let i = 0; i < 12; i++) { const c = baglan(); yigin.push(c); }
  await Promise.all(yigin.map((c) => c.acildi()));
  await uyu(300);
  const acikKalan = yigin.filter((c) => !c.kapandi).length;
  const mesru = await girisYap("normal");
  d.kontrol(`Girişsiz bağlantı sınırı çalışıyor (aynı adresten 12 denemeden ${acikKalan} tanesi açık kaldı, sınır 3)`, acikKalan <= 3);
  d.kontrol("Girişsiz bağlantılar yuvaları doldururken aynı adresteki eşleşmiş cihaz girdi (en eski kesilir, S8)", !!mesru);
  if (mesru) mesru.kapat();
  for (const c of yigin) c.kapat();
  // Kimliğini göstermeyen bağlantı 3 sn içinde kapanır (yuva uzun tutulamaz)
  const sessiz = baglan();
  await sessiz.acildi();
  await uyu(4000);
  d.kontrol("Hiç mesaj göndermeyen girişsiz bağlantı 3 sn sonra kapandı", sessiz.kapandi);
  sessiz.kapat();
  await uyu(500);

  // f) son: sunucu ayakta, meşru cihaz girip tetikleyebiliyor
  const t0 = Date.now();
  const son = await girisYap("normal");
  const k = son ? await komut(son, "makro", { id: "mkIzinli" }) : null;
  await uyu(800);
  d.kontrol("Saldırılardan sonra meşru cihaz bağlanıp tetikleyebiliyor", !sunucuKapandi && !!k && k.ok === true && kuruCagrilar(t0).some((x) => x.islev === "medyaGonder"), k && !k.ok ? k.hata : "");
  if (son) son.kapat();
}
}

export async function bolum7() {
// ---------- 7. Bilgisayar taklidi: localhost + Origin taklidi (S4) ----------
if (calis(7)) {
  const d = deneme(7, "Bu bilgisayardan belirteçsiz program tam yetki alamaz; OBS ekranı dar rolde (S4)");
  const yerelBaglan = () => baglan({ sifreli: false, host: "localhost" });
  // a) Origin taklidiyle belirteçsiz "merhaba" (tarayıcı olmayan program / başka Windows kullanıcısı)
  const a = yerelBaglan();
  await a.acildi();
  a.gonder({ tip: "merhaba" });
  const ra = await a.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  a.gonder({ tip: "makrolarKaydet", liste: [{ id: "kotuY", ad: "x", adimlar: [{ tur: "metin", metin: "YEREL-TAKLIT" }] }] });
  await uyu(500);
  d.kontrol("Belirteçsiz localhost bağlantısı reddedildi (hosgeldin yok)", !!ra && ra.tip === "red" && !a.gelen.some((m) => m.tip === "hosgeldin" || m.tip === "ayarlar"), ra ? ra.tip : "cevap yok");
  d.kontrol("Belirteçsiz localhost bağlantısının makro kaydına cevap gelmedi", !a.gelen.some((m) => m.tip === "makroKayitSonuc"));
  a.kapat();
  // b) Yanlış belirteç
  const b = yerelBaglan();
  await b.acildi();
  b.gonder({ tip: "merhaba", yerel: "0".repeat(64) });
  const rb = await b.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  d.kontrol("Yanlış belirteç reddedildi", !!rb && rb.tip === "red");
  b.kapat();
  // c) OBS ekran sayfası gibi (rol ekran): ekran ayarını alır, tanım yazamaz, tetikleyemez
  const t0 = Date.now();
  const e = yerelBaglan();
  await e.acildi();
  e.gonder({ tip: "merhaba", rol: "ekran" });
  const re = await e.bekle((m) => m.tip === "ayarlar", 3000);
  d.kontrol("OBS ekranı (rol ekran) belirteçsiz girdi ve ayarları aldı", !!re && !e.gelen.some((m) => m.tip === "red"));
  e.gonder({ tip: "makrolarKaydet", liste: [{ id: "kotuE", ad: "x", adimlar: [{ tur: "metin", metin: "EKRAN" }] }] });
  e.gonder({ tip: "komut", id: "e1", tur: "makro", veri: { id: "mkGizli" } });
  e.gonder({ tip: "cihazListesi" });
  await uyu(1000);
  d.kontrol("OBS ekranı makro kaydedemedi, tetikleyemedi, cihaz listesini alamadı",
    !e.gelen.some((m) => m.tip === "makroKayitSonuc" || m.tip === "sonuc" || m.tip === "cihazListesi") && kuruCagrilar(t0).length === 0);
  e.kapat();
  // d) Doğru belirteç: bilgisayarın kendisi
  const y = yerelBaglan();
  await y.acildi();
  y.gonder({ tip: "merhaba", yerel: YEREL });
  const ry = await y.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  d.kontrol("Doğru belirteçle bilgisayar olarak girdi", !!ry && ry.tip === "hosgeldin" && ry.yerel === true && ry.rol === "bilgisayar");
  y.kapat();
  // e) Belirteç ev ağı adresinden işe yaramaz (sadece localhost)
  const u = baglan();
  await u.acildi();
  u.gonder({ tip: "merhaba", yerel: YEREL });
  const ru = await u.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  d.kontrol("Belirteç ev ağı adresinden tam yetki vermedi", !!ru && ru.tip === "red");
  u.kapat();
  // f) Eşleştirme QR'ı (kodu içerir): belirteçsiz 403
  const qr = async (ek) => { try { return (await fetch(`http://localhost:${PORT}/eslestirme-qr.svg${ek}`)).status; } catch { return 0; } };
  const q1 = await qr(""), q2 = await qr("?y=" + YEREL);
  d.kontrol("Eşleştirme QR'ı belirteçsiz verilmedi, belirteçle verildi", q1 === 403 && (q2 === 200 || q2 === 404), `${q1} / ${q2}`);
}
}

export async function bolum8() {
// ---------- 8. Eşleştirme: doğrulama sayısı (S5), kod yakma (S9) ----------
if (calis(8)) {
  const d = deneme(8, "Eşleştirme onayında ayırt edici bilgi (S5); yanlış kodlar kodu yakmaz (S9)");
  const y = baglan({ sifreli: false, host: "localhost" });
  await y.acildi();
  y.gonder({ tip: "merhaba", yerel: YEREL });
  await y.bekle((m) => m.tip === "hosgeldin", 3000);
  const kodAl = async () => { const a = await istek(y, { tip: "eslestirmeAdresi" }, "eslestirmeAdresi"); const k = a && /eslestir=([A-Z0-9]+)/.exec(a.adres || ""); return k ? k[1] : null; };
  const kod1 = await kodAl();
  d.kontrol("Bilgisayar eşleştirme kodunu aldı", !!kod1);
  if (kod1) {
    const bas = y.gelen.length;
    const t = baglan();
    await t.acildi();
    t.gonder({ tip: "eslestir", kod: kod1, ad: "Deneme telefonu" });
    const bk = await t.bekle((m) => m.tip === "eslesmeBekliyor", 3000);
    const on = await y.bekle((m) => m.tip === "eslesmeOnay", 3000, bas);
    d.kontrol("Telefona 4 haneli doğrulama sayısı gitti", !!bk && /^\d{4}$/.test(bk.dogrulama || ""), bk && bk.dogrulama);
    d.kontrol("Bilgisayardaki onayda aynı doğrulama sayısı, adres ve cihaz türü var",
      !!on && !!bk && on.dogrulama === bk.dogrulama && on.adres === IP && on.tur === "Tarayıcı değil", on ? `${on.dogrulama} · ${on.tur} · ${on.adres}` : "onay yok");
    if (on) y.gonder({ tip: "eslesmeKarar", no: on.no, izin: false });
    const red = await t.bekle((m) => m.tip === "red", 3000);
    d.kontrol("Reddedilen cihaz anahtar almadı", !!red && !t.gelen.some((m) => m.tip === "anahtar"));
    t.kapat();
    // S9: aynı adresten 6 yanlış kod: adres bekletilir, ama kod değişmez (QR herkes için yanmaz)
    const kod2 = await kodAl();
    for (let i = 0; i < 6; i++) {
      const w = baglan(); await w.acildi();
      w.gonder({ tip: "eslestir", kod: "YANLIS" + i, ad: "x" });
      await w.bekle((m) => m.tip === "red", 2000); w.kapat();
    }
    const kod3 = await kodAl();
    d.kontrol("Yanlış denemelerden sonra bilgisayardaki kod aynı kaldı (yakılmadı)", !!kod2 && kod2 === kod3);
  }
  y.kapat();
  // S9 birim: 25 yanlış deneme de kodu yenilemez (birden çok adresi taklit eder; adres sınırı baglanti.js'te)
  const S9_VERI = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-s9-"));
  const birim = spawn(process.execPath, ["--input-type=module", "-e", `
    const { Cihazlar } = await import(${JSON.stringify(new URL("../sunucu/cihazlar.js", import.meta.url).href)});
    const c = new Cihazlar(process.env.YONGA_VERI); const k = c.gecerliKod();
    for (let i = 0; i < 25; i++) c.kodKullan("ZZZZZZZZ");
    console.log(c.gecerliKod() === k ? "AYNI" : "DEGISTI");`], { env: { ...process.env, YONGA_VERI: S9_VERI }, windowsHide: true });
  let cikti = ""; birim.stdout.on("data", (x) => { cikti += x; }); birim.stderr.on("data", (x) => { cikti += x; });
  await new Promise((c) => birim.on("exit", c));
  try { fs.rmSync(S9_VERI, { recursive: true, force: true }); } catch { /* önemsiz */ }
  d.kontrol("25 yanlış deneme kodu yenilemedi (birim)", /AYNI/.test(cikti), cikti.trim().slice(0, 120));
}
}

export async function bolum9() {
// ---------- 9. Yarım HTTP istekleri (S10) ----------
if (calis(9)) {
  const d = deneme(9, "Yarım HTTP istekleri (slowloris) sunucuyu tıkamaz, kısa sürede kesilir (S10)");
  const yarim = [];
  for (let i = 0; i < 60; i++) {
    const s = net.connect(PORT, IP);
    const o = { kapandi: false };
    s.on("connect", () => s.write(`GET / HTTP/1.1\r\nHost: ${IP}:${PORT}\r\nX-a: `));
    s.on("data", () => {}); // sunucunun 408 cevabı okunmazsa kapanış görülmez
    s.on("close", () => { o.kapandi = true; }); s.on("error", () => { o.kapandi = true; });
    o.s = s; yarim.push(o);
  }
  await uyu(500);
  let durum = 0;
  try { durum = (await fetch(`http://localhost:${PORT}/kurulum.html`)).status; } catch { durum = 0; }
  d.kontrol("60 yarım istek açıkken sayfa hâlâ sunuluyor", durum === 200, String(durum));
  await uyu(13000);
  const kapanan = yarim.filter((o) => o.kapandi).length;
  d.kontrol(`Yarım istekler ~10 sn içinde kesildi (${kapanan}/60)`, kapanan === 60);
  for (const o of yarim) o.s.destroy();
}
}

export async function bolum10() {
// ---------- 10. OBS ekran sayfalarının içerik kuralı (S13) ----------
if (calis(10)) {
  const d = deneme(10, "OBS ekran sayfaları dış adrese resim/ses isteği atamaz; eski adres desteği korunur (S13)");
  const csp = async (yol) => { try { return (await fetch(`http://localhost:${PORT}${yol}`)).headers.get("content-security-policy") || ""; } catch { return ""; } };
  const kural = (c, ad) => (c.split(";").map((x) => x.trim()).find((x) => x.startsWith(ad + " ")) || "");
  const c1 = await csp("/mevcut/sosyal_bant.html?ekran=bant");
  d.kontrol("Sosyal bant: img/media-src dış adres içermiyor", !!c1 && !/https?:/.test(kural(c1, "img-src")) && !/https?:/.test(kural(c1, "media-src")), kural(c1, "img-src"));
  const c2 = await csp("/mevcut/mola_ekrani.html?logo=" + encodeURIComponent("https://ornek.com/logo.png"));
  d.kontrol("Eski mola ekranı adresindeki dış logo: sadece o site izinli", kural(c2, "img-src").includes("https://ornek.com") && !/ https?: /.test(kural(c2, "img-src") + " "), kural(c2, "img-src"));
  const c3 = await csp("/mevcut/mola_ekrani.html?logo=" + encodeURIComponent("https://a.com; script-src *"));
  d.kontrol("Adresle içerik kuralına ek kural sokulamıyor", !/script-src \*/.test(c3) && kural(c3, "script-src").startsWith("script-src 'self'"), kural(c3, "img-src"));
}
}

export async function bolum11() {
// ---------- 11. Sertifika geçişinde yeni sertifikayı ağdan değiştirme (V bulgu 1) ----------
if (calis(11)) {
  const d = deneme(11, "Sertifika yenilemesinde aynı ağdaki saldırgan yeni sertifikayı şifresiz yoldan değiştiremez (V)");
  const hDurum = (yol) => new Promise((r) => { http.get({ host: IP, port: PORT, path: yol }, (y) => { y.resume(); r(y.statusCode); }).on("error", () => r(0)); });
  const hsDurum = (port, yol) => new Promise((r) => { https.get({ host: IP, port, path: yol, rejectUnauthorized: false }, (y) => { y.resume(); r(y.statusCode); }).on("error", (h) => r(h.code || 0)); });
  let bilgi = {}; try { bilgi = await (await fetch(`http://${IP}:${PORT}/kurulum-bilgi.json`)).json(); } catch { /* aşağıda kalır */ }
  d.kontrol("Kopya sunucu sertifika geçişi durumunda (eski RSA CA)", bilgi.gecis === true, JSON.stringify(bilgi));
  d.kontrol("Şifresiz adresten yeni sertifika istenemez (404)", (await hDurum("/yongastream-sertifika-yeni.crt")) === 404);
  d.kontrol("Kurulum portunun şifreli kapısından da istenemez (404)", (await hsDurum(PORT, "/yongastream-sertifika-yeni.crt")) === 404);
  d.kontrol("Sadece eski sertifikayla doğrulanan şifreli porttan iner (200)", (await hsDurum(HTTPS_PORT, "/yongastream-sertifika-yeni.crt")) === 200);
  const sahte = await hsDurum(PORT, "/saglik?g=" + "A".repeat(43));
  d.kontrol("Tahmin edilen belirteç cihazı işaretlemez (cevap aynı, cihaz durumu değişmez)", sahte === 204 && fs.existsSync(path.join(VERI, "ca-yeni.crt")));
}
}

export async function bolum12() {
// ---------- 12. "Cihazı dene" bağlantısı (iş kartı R) ----------
// Düzenleyici'deki deneme çerçevesi bilgisayarın kendisinden (yerel belirteç) "deneme" işaretiyle bağlanır. Sunucu o bağlantıdan gelen
// tetiği hiç çalıştırmaz, tanım yazmaz; işaret yetki kazandırmaz (telefon işaretle bir şey kazanamaz), sonradan yükseltilemez.
if (calis(12)) {
  const d = deneme(12, "Cihazı dene: deneme bağlantısı hiçbir işlem çalıştırmaz, tanım yazmaz; işaret yetki kazandırmaz");
  const vOnce = await sunucuV();
  const t0 = Date.now();
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi();
  x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cKilitli", rol: "sahip" } });
  const h = await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  d.kontrol("Bilgisayardan deneme bağlantısı kuruldu; yerel değil, tanım yazamaz, Sahip taklidi verilmedi",
    !!h && h.tip === "hosgeldin" && h.deneme === true && h.yerel === false && h.tanim === false && h.rol === "normal", h ? JSON.stringify({ tip: h.tip, yerel: h.yerel, tanim: h.tanim, rol: h.rol }) : "cevap yok");
  if (h && h.tip === "hosgeldin") {
    await x.bekle((m) => m.tip === "ayarlar", 3000);
    const k1 = await komut(x, "makro", { id: "mkIzinli" });
    const k2 = await komut(x, "makro", { id: "mkGizli" });
    const k3 = await komut(x, "medya", { islem: "oynatDuraklat" });
    const k4 = await komut(x, "sayac", { id: "olmayan", islem: "baslat" });
    x.gonder({ tip: "kontrol", id: "olmayan", deger: 50 });
    x.gonder({ tip: "dokunmatik", dx: 40, dy: 40 });
    d.kontrol("Tetik denemeleri 'deneme' cevabı aldı (basılma görünür)", [k1, k2, k3, k4].every((k) => k && k.ok === true && k.deneme === true));
    const calisti = await kuruBekle(t0, () => true, 2500);
    d.kontrol("Hiçbir işlem çalışmadı (kuru kayıtta çağrı yok)", !calisti, kuruCagrilar(t0).map((c) => c.islev).join(","));
    const V = kopya(vOnce); V.sayfalar.push({ id: "denemeSayfa", ad: "Deneme", dugmeler: [] });
    x.gonder({ tip: "ayarlarKaydet", V, temel: x.surum });
    const mk = await istek(x, { tip: "makrolarKaydet", liste: [{ id: "kotuD", ad: "x", adimlar: [{ tur: "metin", metin: "DENEME" }] }] }, "makroKayitSonuc", 1000);
    const rl = await istek(x, { tip: "cihazRol", id: "cNormal", rol: "sahip" }, "cihazRolSonuc", 1000);
    const cl = await istek(x, { tip: "cihazListesi" }, "cihazListesi", 800);
    d.kontrol("Tanım/rol/cihaz listesi isteklerine hiç cevap yok (sessizce düştü)", !mk && !rl && !cl);
    await uyu(800);
    d.kontrol("Sunucudaki ortak ayar değişmedi", ayni(await sunucuV(), vOnce));
    const bas = x.gelen.length;
    x.gonder({ tip: "merhaba", yerel: YEREL });
    const yuk = await x.bekle((m) => m.tip === "hosgeldin", 1000, bas);
    d.kontrol("Deneme bağlantısı sonradan bilgisayar olamaz", !yuk);
  }
  x.kapat();
  // İşaret telefona yetki kazandırmaz: eşleşmiş Normal telefon işaretle giremez; belirteç ev ağından deneme kurmaz
  const n = baglan();
  await n.acildi();
  n.gonder({ tip: "merhaba", anahtar: K.normal, deneme: { rol: "normal" } });
  const rn = await n.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  d.kontrol("Eşleşmiş telefon deneme işaretiyle reddedildi", !!rn && rn.tip === "red");
  n.kapat();
  const u = baglan();
  await u.acildi();
  u.gonder({ tip: "merhaba", yerel: YEREL, deneme: { rol: "normal" } });
  const ru = await u.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  d.kontrol("Belirteç ev ağı adresinden deneme bağlantısı kurmadı", !!ru && ru.tip === "red");
  u.kapat();
}
}

export async function bolum13() {
// ---------- 13. Bağlantı merkezi (iş kartı X) ----------
// Bağlantıyı açıp kapatmak ve jeton yazmak/silmek sadece bilgisayardan: Sahip telefon da, deneme bağlantısı da yapamaz.
// Bozuk ve dev boyutlu istek sunucuyu düşürmez; jeton telefona hiçbir biçimde gitmez.
if (calis(13)) {
  const d = deneme(13, "Bağlantı merkezi: telefon (Sahip dahil) ve deneme bağlantısı bağlantıyı açamaz, jeton yazamaz/silemez");
  const s = await girisYap("sahip");
  d.kontrol("Sahip telefon girdi", !!s);
  if (s) {
    const ac = await istek(s, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    const sir = await istek(s, { tip: "baglantiSir", id: "deneme", alan: "jeton", deger: "saldirgan-jetonu" }, "baglantiSonuc");
    const sil = await istek(s, { tip: "baglantiSirSil", id: "deneme" }, "baglantiSonuc");
    d.kontrol("Sahip telefondan aç / jeton yaz / jeton sil reddedildi", [ac, sir, sil].every((x) => x && x.ok === false), [ac, sir, sil].map((x) => x ? x.ok : "cevap yok").join(","));
    const l = await istek(s, { tip: "baglantiIste" }, "baglantilar");
    const dn = l && l.liste.find((b) => b.id === "deneme");
    d.kontrol("Bağlantı kapalı kaldı, telefona jeton gitmedi", !!dn && dn.acik === false && !JSON.stringify(s.gelen).includes("saldirgan-jetonu") && !JSON.stringify(s.gelen).includes("yonga-sir"));
    s.gonder({ tip: "baglantiAc", id: { toString: 1 }, acik: "evet" });
    s.gonder({ tip: "baglantiSir", id: "__proto__", alan: "__proto__", deger: {} });
    const bozukSonrasi = await istek(s, { tip: "baglantiIste" }, "baglantilar");
    d.kontrol("Bozuk bağlantı istekleri bağlantıyı da sunucuyu da düşürmedi", !!bozukSonrasi && !s.kapandi);
    s.gonder({ tip: "baglantiSir", id: "deneme", alan: "jeton", deger: "x".repeat(2 * 1024 * 1024) });
    await uyu(800);
    d.kontrol("Dev boyutlu bağlantı isteği gönderen telefon koparıldı (S7)", s.kapandi);
    s.kapat();
    const s2 = await girisYap("sahip");
    d.kontrol("Sunucu ayakta: telefon yeniden girip listeyi aldı", !sunucuKapandi && !!s2 && !!(await istek(s2, { tip: "baglantiIste" }, "baglantilar")));
    if (s2) s2.kapat();
  }
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi();
  x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cSahip", rol: "sahip" } });
  const h = await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  if (h && h.tip === "hosgeldin") {
    const ac = await istek(x, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc", 1000);
    d.kontrol("Deneme bağlantısından aç isteği hiçbir şey yapmadı (cevap yok)", !ac);
    const pc = baglan({ sifreli: false, host: "localhost" });
    await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
    await pc.bekle((m) => m.tip === "hosgeldin", 3000);
    const l = await istek(pc, { tip: "baglantiIste" }, "baglantilar");
    const dn = l && l.liste.find((b) => b.id === "deneme");
    d.kontrol("Bilgisayarda da bağlantı kapalı görünüyor", !!dn && dn.acik === false);
    pc.kapat();
  } else d.kontrol("Deneme bağlantısı kuruldu", false);
  x.kapat();
}
}
