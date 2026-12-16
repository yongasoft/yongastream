// Saldırı denemesi 44: platform resim yolu (iş kartı PB, S4 rozetler + S5 hesap resmi; sunucu/resim-yolu.js). Yürütücü saldiri-denemesi.mjs.
// Sunucu platform resmini kendisi indirir ve /resim/<anahtar> adresinden verir. Denenen: sadece parçanın tanıttığı kökenden indirilir
// (listede olmayan site ve iç ağ adresi rozeti atılır), büyük dosya / SVG / resim olmayan dosya / yönlendirme verilmez, aynı olmayan resim
// tekrar tekrar indirilmez, tahmin edilen ya da bozuk anahtar 404, şifresiz porttan telefona 403; telefona ve bilgisayara giden mesajda dış
// adres yok; adres kayda ve diske düşmez; iç ağ denetimi (IPv4, IPv6, IPv4 eşlemeli; ad çözülünce) ve köken kuralı doğrudan da sınanır.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import { TWITCH_PORT, PORT, HTTPS_PORT, IP, uyu, VERI, YEREL, sunucuCikti, sunucuKapandi, baglan, girisYap, istek, calis, deneme } from "./saldiri-ortak.mjs";

const RESIM = /^\/resim\/[A-Za-z0-9_-]{22}$/;
// HTTP isteği: { durum, tur, govde }
function al(adres) {
  return new Promise((coz) => {
    const mod = adres.startsWith("https:") ? https : http;
    const i = mod.get(adres, { rejectUnauthorized: false, headers: { Host: new URL(adres).host } }, (c) => {
      const p = []; c.on("data", (x) => p.push(x));
      c.on("end", () => coz({ durum: c.statusCode, tur: String(c.headers["content-type"] || ""), baslik: c.headers, govde: Buffer.concat(p) }));
    });
    i.on("error", () => coz({ durum: 0, tur: "", baslik: {}, govde: Buffer.alloc(0) }));
    i.setTimeout(15000, () => i.destroy());
  });
}
const png = (r) => r.durum === 200 && r.tur === "image/png" && r.govde.length > 8 && r.govde[0] === 0x89 && r.govde[1] === 0x50;
function diskteVar(yazi) {
  const bak = (k) => {
    let l = []; try { l = fs.readdirSync(k, { withFileTypes: true }); } catch { return false; }
    return l.some((d) => {
      const p = path.join(k, d.name);
      if (d.isDirectory()) return bak(p);
      try { return fs.statSync(p).size < 20 * 1024 * 1024 && fs.readFileSync(p, "utf8").includes(yazi); } catch { return false; }
    });
  };
  return bak(VERI);
}
const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;

export async function bolum44() {
if (!calis(44)) return;
const d = deneme(44, "Platform resim yolu (S4/S5): köken listesi, iç ağ, boy, tür, yönlendirme, anahtar, şifresiz port, sızıntı");

// ---- doğrudan: iç ağ ve köken kuralı (sunucudan bağımsız, saf işlevler)
const { icAdres, kokenGecerli, resimAdresi, resimIndir } = await import("../sunucu/resim-yolu.js");
const ic = ["127.0.0.1", "10.0.0.5", "172.20.1.1", "192.168.1.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:192.168.1.1", "::ffff:127.0.0.1", "bozuk"];
const dis = ["8.8.8.8", "151.101.1.1", "2606:4700:4700::1111"];
d.kontrol("İç ağ adresleri tanınır (IPv4, IPv6, IPv4 eşlemeli, bozuk)", ic.every(icAdres), ic.filter((a) => !icAdres(a)).join(", "));
d.kontrol("Dış adresler iç sayılmaz", dis.every((a) => !icAdres(a)));
d.kontrol("Köken kuralı: sadece https + alan adı (IP, http, yol, port yok)", kokenGecerli("https://static-cdn.jtvnw.net") &&
  !["https://1.2.3.4", "http://static-cdn.jtvnw.net", "https://a.b/yol", "https://a.b:8443", "https://localhost", "javascript:1"].some(kokenGecerli));
d.kontrol("Tanıtılmamış parçanın adresi kaydedilmez", resimAdresi("yokparca", "https://static-cdn.jtvnw.net/x.png") === "");
const t0 = Date.now();
const ssrf = await Promise.all([`https://localhost:${HTTPS_PORT}/`, `https://127.0.0.1:${HTTPS_PORT}/`, `https://[::1]:${HTTPS_PORT}/`, `https://${IP}:${HTTPS_PORT}/`].map(resimIndir));
d.kontrol("İndirme iç ağa gitmez (localhost adı çözülünce, IP yazılı adres, ev ağı adresi)", ssrf.every((x) => x === null), `süre ${Date.now() - t0} ms`);

// ---- uçtan uca: sahte Twitch + kopya sunucu
const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
let tw = null;
try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
const pc = baglan({ sifreli: false, host: "localhost" });
await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
const pcOk = !!(await pc.bekle((m) => m.tip === "hosgeldin", 3000));
// Kendi cihazı: 21 cNormal'ı bilerek şifresiz bağlantıdan sokar, sunucu onu "şifresiz" işaretler ve işaretli cihaz resim ve sohbet
// almaz (doğru davranış). Tam turda 44 bu yüzden kalıyordu (DT madde 4); tek başına geçiyordu.
const tel = await girisYap("resimNormal");
d.kontrol("Bilgisayar ve telefon (şifreli) girdi", pcOk && !!tel);
if (tw && pcOk && tel) {
  const kok = `http://127.0.0.1:${TWITCH_PORT}`;
  const pBas = pc.gelen.length, tBas = tel.gelen.length;
  await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
  await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
  tw.onayla();
  const bagli = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli" && b.giris.durum === "bagli" && RESIM.test(b.giris.resim || ""); }, 15000, pBas);
  d.kontrol("Hesap resmi bilgisayara resim yolu adresiyle geldi", !!bagli);
  const telH = await tel.bekle((m) => { const b = twOf(m); return !!b && b.giris.durum === "bagli" && RESIM.test(b.giris.resim || ""); }, 5000, tBas);
  d.kontrol("Şifreli telefona da resim yolu adresi geldi", !!telH);
  const hesapR = bagli && twOf(bagli).giris.resim;
  if (hesapR) {
    d.kontrol("Hesap resmi şifreli porttan (telefon) PNG olarak verilir", png(await al(`https://${IP}:${HTTPS_PORT}${hesapR}`)));
    d.kontrol("Hesap resmi bilgisayarın kendi penceresine verilir", png(await al(`http://localhost:${PORT}${hesapR}`)));
    d.kontrol("Şifresiz porttan telefona verilmez (403)", (await al(`http://${IP}:${PORT}${hesapR}`)).durum === 403);
    const r = await al(`https://${IP}:${HTTPS_PORT}${hesapR}`);
    d.kontrol("Cevapta kendi içerik kuralı (sandbox) ve nosniff", r.durum === 200 && /sandbox/.test(String(r.baslik["content-security-policy"])) && r.baslik["x-content-type-options"] === "nosniff");
    d.kontrol("Resim önbelleğe alınmaz (no-store): program penceresi hesap resmini ve rozeti diske yazmaz", r.durum === 200 && r.baslik["cache-control"] === "no-store", String(r.baslik["cache-control"]));
  }
  d.kontrol("Tahmin edilen ve bozuk anahtar 404", (await al(`https://${IP}:${HTTPS_PORT}/resim/AAAAAAAAAAAAAAAAAAAAAA`)).durum === 404 &&
    (await al(`https://${IP}:${HTTPS_PORT}/resim/..%2Findex.html`)).durum === 404 && (await al(`https://${IP}:${HTTPS_PORT}/resim/`)).durum === 404);
  // Rozetler: rozet tablosu bağlandıktan sonra yüklenir
  await uyu(1500);
  const sBas = pc.gelen.length, stBas = tel.gelen.length;
  tw.sohbet("rozet bir", { ad: "PBRozet1", roller: ["moderator", "subscriber", "buyuk", "svg"] });
  tw.sohbet("rozet iki", { ad: "PBRozet2", roller: ["sahte", "yonlen", "disari", "ic"] });
  const satirBul = (ad) => (m) => m.tip === "sohbet" && Array.isArray(m.yeni) && m.yeni.some((s) => s.kullanici === ad);
  const m1 = await pc.bekle(satirBul("PBRozet2"), 5000, sBas);
  const satirlar = pc.gelen.slice(sBas).filter((m) => m.tip === "sohbet" && Array.isArray(m.yeni)).flatMap((m) => m.yeni);
  const s1 = satirlar.find((s) => s.kullanici === "PBRozet1"), s2 = satirlar.find((s) => s.kullanici === "PBRozet2");
  d.kontrol("Sohbet satırı rozetleriyle geldi (4 rozet, hepsi resim yolu adresi)", !!m1 && !!s1 && Array.isArray(s1.rozetler) && s1.rozetler.length === 4 && s1.rozetler.every((r) => RESIM.test(r.resim)),
    JSON.stringify(s1 && s1.rozetler));
  d.kontrol("Listede olmayan site ve iç ağ adresli rozet atıldı (sadece 2 kaldı)", !!s2 && Array.isArray(s2.rozetler) && s2.rozetler.length === 2, JSON.stringify(s2 && s2.rozetler));
  // (girişteki onay sayfası adresi bilgisayara bilerek gider; aranan sadece resim adresleri)
  const ekranaGiden = JSON.stringify(pc.gelen.slice(pBas)) + JSON.stringify(tel.gelen.slice(tBas));
  d.kontrol("Bilgisayara ve telefona giden mesajlarda platformun resim adresi yok", !ekranaGiden.includes(kok + "/resim") && !ekranaGiden.includes("ornek.invalid") && !ekranaGiden.includes("127.0.0.1:1/"));
  d.kontrol("Telefona da rozetli satır gitti", !!(await tel.bekle(satirBul("PBRozet1"), 3000, stBas)));
  if (s1 && s1.rozetler && s1.rozetler.length === 4 && s2 && s2.rozetler && s2.rozetler.length === 2) {
    const ad = (s, a) => s.rozetler.find((r) => r.ad === a);
    const yol = (r) => `https://${IP}:${HTTPS_PORT}${r ? r.resim : "/resim/x"}`;
    d.kontrol("Bilinen rozet PNG olarak verilir", png(await al(yol(ad(s1, "Moderator")))));
    d.kontrol("Kanal rozeti (abone) genel tablonun üstüne yazıldı ve verilir", !!ad(s1, "Abone") && png(await al(yol(ad(s1, "Abone")))));
    const buyuk = await al(yol(ad(s1, "Buyuk"))), buyuk2 = await al(yol(ad(s1, "Buyuk")));
    d.kontrol("Büyük dosya (2 MB) verilmez", buyuk.durum === 404 && buyuk2.durum === 404);
    d.kontrol("Olmayan resim kısa süre hatırlanır (ikinci istek platforma gitmez)", tw.resimIstekleri.filter((y) => y === "/resim/buyuk.png").length === 1,
      String(tw.resimIstekleri.filter((y) => y === "/resim/buyuk.png").length));
    d.kontrol("SVG verilmez", (await al(yol(ad(s1, "Svg")))).durum === 404);
    d.kontrol("Resim olmayan dosya (PNG diye gelen HTML) verilmez", (await al(yol(ad(s2, "Sahte")))).durum === 404);
    d.kontrol("Yönlendirme izlenmez", (await al(yol(ad(s2, "Yonlen")))).durum === 404);
    const iki = tw.resimIstekleri.filter((y) => y === "/resim/moderator.png").length;
    await al(yol(ad(s1, "Moderator")));
    d.kontrol("İndirilen resim bellekten verilir (platforma tekrar gidilmez)", tw.resimIstekleri.filter((y) => y === "/resim/moderator.png").length === iki);
  }
  d.kontrol("Resim adresi kayda düşmedi", !sunucuCikti.join("").includes("/resim/moderator.png") && !sunucuCikti.join("").includes("/resim/profil.png"));
  d.kontrol("Resim adresi ve resim diske yazılmadı", !diskteVar("/resim/profil.png") && !diskteVar("/resim/moderator.png"));
  // Çıkışta hesap resmi gider
  const cBas = pc.gelen.length;
  await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
  const cikti = await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.durum === "yok"; }, 5000, cBas);
  d.kontrol("Bağlantı kesilince hesap resmi gönderilmez", !!cikti && !twOf(cikti).giris.resim);
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
for (const c of [pc, tel]) if (c) c.kapat();
if (tw) await tw.kapat();
}
