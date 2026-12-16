// Saldırı denemesi 57: sohbet ve platform bağlantısının küçük bulguları (iş kartı KU Parça 2). Yürütücü saldiri-denemesi.mjs.
// Doğrudan: üst üste binen harf işareti sınırı gerçek dilleri bozmadan; iç ağ süzgecinin IPv6 aralıkları; deneme yönlendirmeleri
//   (sahte platform, sahte OBS ayarı, yerel http kökeni) paketli programda okunmaz, kopya ortamda okunur (ayrı süreçte, iki hâl).
// Kopya sunucu + sahte YouTube: yeniden bulunan yayında ve yeniden başlayan bağlantıda eski komut ve Süper Sohbet yeniden işlenmez, arada
//   yazılan yeni mesaj kaybolmaz; sohbet seli bağışı düşürmez; komut listesi ve bildirim ayarı Kilitli ve şifresiz cihaza gitmez.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { YOUTUBE_PORT, KOK, YEREL, uyu, sunucuKapandi, baglan, girisYap, yazanSahip, istek, calis, deneme } from "./saldiri-ortak.mjs";

const kaynak = (yol) => pathToFileURL(path.join(KOK, "sunucu", yol)).href;
// Deneme yönlendirmelerini okuyan modüller ayrı süreçte yüklenir; paketli: Electron'un içinde, "defaultApp" yok
function ortamOlc(paketli) {
  const kl = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-ortam-"));
  const kod = `${paketli ? `Object.defineProperty(process, "versions", { value: { ...process.versions, electron: "1.0.0" } });` : ""}
    const al = (y) => import(y);
    const tw = (await al(${JSON.stringify(kaynak("baglantilar/twitch.js"))})).parca, yt = (await al(${JSON.stringify(kaynak("baglantilar/youtube.js"))})).parca;
    const a = await al(${JSON.stringify(kaynak("ayarlar.js"))}), r = await al(${JSON.stringify(kaynak("resim-yolu.js"))}), g = await al(${JSON.stringify(kaynak("baglanti-giris.js"))});
    console.log("SONUC" + JSON.stringify({ twitch: !tw.dis || tw.resimKaynaklari.some((k) => k.startsWith("http:")), youtube: !yt.dis || yt.resimKaynaklari.some((k) => k.startsWith("http:")),
      obs: a.OBS_WS_DOSYA.includes("sahte-obs"), koken: r.kokenGecerli("http://127.0.0.1:5000"), onay: g.adresGecerli("http://127.0.0.1:5000/device") }));
    process.exit(0);`;
  try {
    const c = execFileSync(process.execPath, ["--input-type=module", "-e", kod], { cwd: path.join(KOK, "sunucu"), timeout: 20000, windowsHide: true, encoding: "utf8",
      env: { ...process.env, YONGA_VERI: kl, YONGA_KURU: "1", YONGA_SAHTE_TWITCH: "http://127.0.0.1:5000", YONGA_SAHTE_YOUTUBE: "http://127.0.0.1:5000", YONGA_OBS_AYAR: path.join(kl, "sahte-obs", "config.json") } });
    return JSON.parse(/SONUC(.*)/.exec(c)[1]);
  } catch (h) { return { hata: String(h.message).slice(0, 300) }; }
  finally { fs.rmSync(kl, { recursive: true, force: true }); }
}

export async function bolum57() {
if (!calis(57)) return;
const d = deneme(57, "Sohbet ve platform (KU 2): eski olay yeniden işlenmez, harf işareti, sel bağışı düşürmez, alıcılar, IPv6, deneme yönlendirmesi");

// ---- harf işaretleri
const { temizle } = await import("../sunucu/baglanti-olay.js");
const enCok = (s) => Math.max(0, ...(s.match(/\p{M}+/gu) || []).map((x) => [...x].length));
const sel = { latin: "a" + "̴̧́̐".repeat(40) + "b", tay: "ส" + "็".repeat(80), arap: "ب" + "ًّۖ".repeat(40), karisik: "x" + "‍́".repeat(60) };
const tasan = Object.entries(sel).filter(([, s]) => enCok(temizle(s)) > 4).map(([a, s]) => `${a} ${enCok(temizle(s))}`);
d.kontrol("Üst üste binen yüzlerce işaret en çok dörde iner (Latin, Tay, Arap, araya görünmez karakter)", !tasan.length && temizle(sel.latin).startsWith("á") && temizle(sel.latin).endsWith("b"), tasan.join(", "));
const diller = { arapca: "ٱلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ ٱللَّٰهِ", ibranice: "בְּרֵאשִׁ֖ית בָּרָ֣א", hintce: "क्षत्रिय विद्यार्थियों हिन्दी श्रृंखला ज़िंदगी", vietnamca: "Tiếng Việt rất đẹp ệ ữ".normalize("NFD"),
  tayca: "ที่นี่น้ำผู้ใหญ่", birmanca: "မြွှေ့ လျှော့ ညွှန့် လွှဲ့", tibetce: "བསྒྲུབས་ ཧཱུྃ་ བརྒྱུད་", kmerce: "ស្ត្រី ខ្ញុំ", tamilce: "ஸ்ரீ கொள்கை", turkce: "ğüşıöç İĞÜŞÖÇ".normalize("NFD"), tus: "1️⃣ ❤️" };
const bozulan = Object.entries(diller).filter(([, s]) => temizle(s) !== s).map(([a]) => a);
d.kontrol("Gerçek dillerin yazısı değişmez (" + Object.keys(diller).length + " örnek)", !bozulan.length, bozulan.join(", "));

// ---- iç ağ süzgeci
const { icAdres } = await import("../sunucu/resim-yolu.js");
const ic = ["::127.0.0.1", "::c0a8:101", "2002:c0a8:101::1", "2001:0:1234::1", "fec0::1", "64:ff9b:1::a00:1", "::ffff:7f00:1"], dis = ["2606:4700:4700::1111", "2001:4860:4860::8888", "2a00:1450:4001::1", "::ffff:8.8.8.8"];
d.kontrol("IPv4 uyumlu, 6to4, Teredo, site-yerel ve yerel NAT64 adresleri iç ağ sayılır; gerçek dış adresler sayılmaz", ic.every(icAdres) && !dis.some(icAdres), ic.filter((a) => !icAdres(a)).concat(dis.filter(icAdres)).join(", "));

// ---- deneme yönlendirmeleri
const kopyaO = ortamOlc(false), paketO = ortamOlc(true);
d.kontrol("Kopya ortamda deneme yönlendirmeleri çalışır", !kopyaO.hata && Object.values(kopyaO).every((x) => x === true), JSON.stringify(kopyaO));
d.kontrol("Paketli programda sahte platform, sahte OBS ayarı ve yerel http adresi hiç kabul edilmez", !paketO.hata && Object.values(paketO).every((x) => x === false), JSON.stringify(paketO));

// ---- alıcılar
const pc = baglan({ sifreli: false, host: "localhost" });
await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
const hazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
const sh = await girisYap(yazanSahip()), n = await girisYap("sohbetNormal"), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
d.kontrol("Bilgisayar, Sahip, Normal, Kilitli ve şifresiz cihaz girdi", !!hazir && !!sh && !!n && !!kl && !!sz);
if (hazir && sh && n && kl && sz) {
  const TIP = ["sohbetKomutlari", "olayBildirim"], gelen = (c) => TIP.filter((t) => c.gelen.some((m) => m.tip === t));
  for (const c of [n, kl, sz]) for (const tip of ["sohbetKomutIste", "olayBildirimIste"]) c.gonder({ tip });
  const eskiK = await istek(pc, { tip: "sohbetKomutIste" }, "sohbetKomutlari");
  const y1 = await istek(pc, { tip: "olayBildirimAyar", ayar: { takip: false } }, "olayBildirimSonuc"), y2 = await istek(pc, { tip: "olayBildirimAyar", ayar: { takip: true } }, "olayBildirimSonuc");
  const y3 = await istek(pc, { tip: "sohbetKomutKaydet", liste: eskiK ? eskiK.liste : [] }, "sohbetKomutSonuc");
  await uyu(600);
  d.kontrol("Şifreli Normal telefon komut listesini ve bildirim ayarını alır", !!y1 && y1.ok && !!y2 && y2.ok && !!y3 && y3.ok && gelen(n).length === 2 && gelen(sh).length === 2, gelen(n).join(", "));
  d.kontrol("Kilitli ve şifresiz cihaza ikisi de gitmez (girişte, isteyince, değişince)", !gelen(kl).length && !gelen(sz).length, `kilitli: ${gelen(kl).join(", ")} · şifresiz: ${gelen(sz).join(", ")}`);
  const r1 = await istek(kl, { tip: "sohbetKomutKaydet", liste: [] }, "sohbetKomutSonuc"), r2 = await istek(sz, { tip: "olayBildirimAyar", ayar: { takip: false } }, "olayBildirimSonuc");
  d.kontrol("Onların yazma isteği açık cevapla reddedilir", !!r1 && r1.ok === false && !!r2 && r2.ok === false);
}

// ---- YouTube: yeniden bağlanma ve sel
const { sahteYoutubeAc } = await import("./sahte-youtube.mjs");
let yt = null;
try { yt = await sahteYoutubeAc(YOUTUBE_PORT); } catch (h) { d.kontrol("Sahte YouTube açıldı", false, h.message); }
if (yt && hazir) {
  const ytOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "youtube")) || null;
  const oku = async () => ytOf(await istek(pc, { tip: "baglantiIste" }, "baglantilar"));
  const sagla = async (fn, ms) => { for (const son = Date.now() + ms; Date.now() < son; await uyu(150)) if (await fn()) return true; return false; };
  const satir = (bas, metin) => pc.gelen.slice(bas).filter((m) => m.tip === "sohbet").flatMap((m) => m.yeni || []).filter((x) => x.metin === metin).length;
  let bas = pc.gelen.length;
  await istek(pc, { tip: "baglantiGiris", id: "youtube" }, "baglantiSonuc");
  await pc.bekle((m) => { const b = ytOf(m); return !!b && !!b.giris.kod; }, 8000, bas);
  yt.onayla();
  const bagli = await pc.bekle((m) => { const b = ytOf(m); return !!b && b.durum === "bagli"; }, 10000, bas);
  pc.gonder({ tip: "sohbetIste", acik: true }); // yayın araması Sohbet açıkken yapılır (kart YD E4)
  yt.yayinAc({ izleyici: 5 });
  const o0 = await oku();
  yt.sohbet("!kueski", { ad: "KUeski" }); yt.superSohbet("KUbagisci", 5000000, "USD", "ku eski bagis");
  for (let i = 0; i < 230; i++) { yt.sohbet("ku dolgu " + i, { ad: "KU" + i }); await uyu(60); } // saniyede ~16: hız sınırının altında, son 200 kimlikten çok
  const fark = async () => { const o = await oku(); return { sohbet: o.sayac.alinan.sohbet - o0.sayac.alinan.sohbet, komut: o.sayac.alinan.komut - o0.sayac.alinan.komut, bagis: o.sayac.alinan.bagis - o0.sayac.alinan.bagis }; };
  const doldu = await sagla(async () => (await fark()).sohbet === 231, 6000), f0 = await fark();
  d.kontrol("Hazırlık: YouTube bağlı, 231 mesaj, 1 komut, 1 Süper Sohbet alındı", !!bagli && doldu && f0.komut === 1 && f0.bagis === 1, JSON.stringify(f0));

  // Yayın "yok" sanılıp aynı yayın yeniden bulunur
  bas = pc.gelen.length; yt.yayinKapat(); await uyu(2200);
  yt.sohbet("ku arada bir", { ad: "KUyeni" }); yt.yayinAc({ izleyici: 5 });
  const g1 = await sagla(() => satir(bas, "ku arada bir") > 0, 8000); await uyu(1500);
  const f1 = await fark();
  d.kontrol("Aynı yayın yeniden bulununca eski komut ve Süper Sohbet yeniden işlenmedi", f1.komut === 1 && f1.bagis === 1 && f1.sohbet === 232, JSON.stringify(f1));
  d.kontrol("Arada yazılan yeni mesaj bir kez geldi", g1 && satir(bas, "ku arada bir") === 1, satir(bas, "ku arada bir") + " kez");

  // Bağlantı parçası hatadan sonra yeniden başlar (5 sn bekler)
  bas = pc.gelen.length; yt.bozuk = true;
  const dustu = await pc.bekle((m) => { const b = ytOf(m); return !!b && b.durum === "hata"; }, 8000, bas);
  yt.sohbet("ku arada iki", { ad: "KUyeni" }); yt.superSohbet("KUbagisci", 1000000, "USD", "ku yeni bagis"); yt.bozuk = false;
  const g2 = await sagla(() => satir(bas, "ku arada iki") > 0 && satir(bas, "ku yeni bagis") > 0, 15000); await uyu(1500);
  const f2 = await fark();
  d.kontrol("Bağlantı yeniden başlayınca eski komut ve Süper Sohbet yeniden işlenmedi", !!dustu && f2.komut === 1 && f2.bagis === 2 && f2.sohbet === 233, JSON.stringify(f2));
  d.kontrol("Kopukken yazılan mesaj ve yeni Süper Sohbet bir kez geldi", g2 && satir(bas, "ku arada iki") === 1 && satir(bas, "ku yeni bagis") === 1);

  // Sohbet seli: tek sayfada 400 mesaj, ardından bağış ve üyelik
  bas = pc.gelen.length;
  for (let i = 0; i < 400; i++) yt.sohbet("ku sel " + i, { ad: "KUsel" });
  yt.superSohbet("KUgercek", 9000000, "USD", "ku selde bagis"); yt.uyelik("KUuye");
  const g3 = await sagla(() => satir(bas, "ku selde bagis") === 1, 5000), f3 = await fark();
  d.kontrol("Sohbet seli sürerken gelen Süper Sohbet düşmedi; sohbetin fazlası yine atıldı", g3 && f3.bagis === 3 && f3.sohbet < 233 + 200, JSON.stringify(f3));
  await istek(pc, { tip: "baglantiCikis", id: "youtube" }, "baglantiSonuc"); await uyu(300);
}
if (yt) await yt.kapat();
d.kontrol("Sunucu ayakta", !sunucuKapandi);
for (const c of [pc, sh, n, kl, sz]) if (c) c.kapat();
}
