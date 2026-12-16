// Saldırı denemesi 45: yayın önizlemesi (iş kartı PB, 7; sunucu/baglanti-onizleme.js, istekler.js onizlemeKurali, arayuz/onizleme.html).
// Denenen: önizleme sayfasının başlıkları (çerçeve izni SADECE parçaların tanıttığı oynatıcı kökenleri, betik yok, sadece kendi sayfasına
// çerçevelenir, Referer sadece köken); programın öbür sayfalarının başlıkları değişmedi (no-referrer, frame-src 'self', oynatıcı kökeni yok);
// oynatıcı listesi sadece Sohbet'i alan cihaza gider (bilgisayar, şifreli Normal; Kilitli, şifresiz, Sohbet'i kapalı cihaz boş liste),
// bilgisayarda Twitch oynatıcısı parent=localhost, ev ağı adresinden bağlanan telefonda oynatıcı yok ("uygulamada aç" adresi var),
// listede sadece bilinen alanlar; yayın kapanınca ve çıkışta liste boşalır. Çekirdeğin süzgeci doğrudan da sınanır (parçanın kökeni
// dışındaki oynatıcı adresi, https olmayan köken, bozuk kimlik, tırnaklı adres atılır).
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TWITCH_PORT, PORT, HTTPS_PORT, IP, KOK, YEREL, uyu, sunucuKapandi, baglan, girisYap, istek, ayarKaydet, sunucuV, kopya, calis, deneme } from "./saldiri-ortak.mjs";

function basliklar(adres) {
  return new Promise((coz) => {
    const mod = adres.startsWith("https:") ? https : http;
    const i = mod.get(adres, { rejectUnauthorized: false }, (c) => { c.resume(); c.on("end", () => coz({ durum: c.statusCode, b: c.headers })); });
    i.on("error", () => coz({ durum: 0, b: {} }));
    i.setTimeout(10000, () => i.destroy());
  });
}
const OYNATICILAR = ["https://player.twitch.tv", "https://www.youtube.com"];
const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;

export async function bolum45() {
if (!calis(45)) return;
const d = deneme(45, "Yayın önizlemesi: sayfa başlıkları sadece oynatıcı kökenlerine, öbür sayfalar aynı, liste sadece Sohbet'i alana, telefonda Twitch oynatıcısı yok");
// 1) Başlıklar
const oz = await basliklar(`http://localhost:${PORT}/onizleme.html`), ozT = await basliklar(`https://${IP}:${HTTPS_PORT}/onizleme.html?x=1`);
const csp = (r) => String(r.b["content-security-policy"] || "");
const frame = (r) => ((/frame-src ([^;]*)/.exec(csp(r)) || ["", ""])[1]).trim();
const ozDogru = (r) => r.durum === 200 && frame(r) === OYNATICILAR.join(" ") && /script-src 'none'/.test(csp(r)) && /default-src 'none'/.test(csp(r)) &&
  /frame-ancestors 'self'/.test(csp(r)) && /form-action 'none'/.test(csp(r)) && r.b["referrer-policy"] === "strict-origin-when-cross-origin" && r.b["x-frame-options"] === "SAMEORIGIN";
d.kontrol("Önizleme sayfası: çerçeve izni sadece iki oynatıcı kökeni, betik yok, sadece kendi sayfasına çerçevelenir, Referer sadece köken (bilgisayar ve telefon portu)",
  ozDogru(oz) && ozDogru(ozT), `${frame(oz)} | ${oz.b["referrer-policy"]} | ${frame(ozT)}`);
const obur = [];
for (const a of [`http://localhost:${PORT}/`, `http://localhost:${PORT}/index.html`, `https://${IP}:${HTTPS_PORT}/`, `http://localhost:${PORT}/mevcut/bant.html`,
  `http://localhost:${PORT}/onizleme.css`, `http://localhost:${PORT}/css/onizleme.css`, `http://localhost:${PORT}/js/onizleme.js`]) {
  const r = await basliklar(a);
  if (r.b["referrer-policy"] !== "no-referrer" || OYNATICILAR.some((o) => csp(r).includes(o)) || (csp(r) && frame(r) !== "'self'")) obur.push(a + " → " + r.b["referrer-policy"] + " / " + frame(r));
}
d.kontrol("Programın öbür sayfaları ve dosyaları: Referer kapalı, çerçeve izni sadece kendisi, oynatıcı kökeni yok (değişmedi)", !obur.length, obur.join(" | "));

// 2) Çekirdeğin süzgeci (doğrudan)
try {
  const m = await import(pathToFileURL(path.join(KOK, "sunucu", "baglanti-onizleme.js")).href + "?d45");
  m.onizlemeTanit("kotu1", { koken: "http://player.ornek.tv", oynatici: () => "http://player.ornek.tv/x", izle: () => "https://ornek.tv/x" });
  m.onizlemeTanit("kotu2", { koken: "https://player.ornek.tv", oynatici: (k) => "https://baska.ornek.tv/?c=" + k, izle: () => "javascript:alert(1)" });
  m.onizlemeTanit("kotu3", { koken: "https://player.ornek.tv", oynatici: (k) => `https://player.ornek.tv/?c=${k}"><script>`, izle: () => "https://ornek.tv/a b" });
  m.onizlemeTanit("iyi", { koken: "https://player.ornek.tv", oynatici: (k, ad) => (ad === "localhost" ? "https://player.ornek.tv/?c=" + k : ""), izle: (k) => "https://ornek.tv/" + k });
  for (const id of ["kotu1", "kotu2", "kotu3", "iyi"]) m.onizlemeKoy(id, "kanal_1");
  m.onizlemeKoy("iyi", "kanal_1");
  const yerel = m.onizlemeListesi("localhost"), ag = m.onizlemeListesi("192.168.1.2");
  const kokenler = m.onizlemeKokenleri();
  m.onizlemeKoy("iyi", "../x"); const bozuk = m.onizlemeListesi("localhost");
  d.kontrol("Süzgeç: https olmayan köken tanıtılmaz, parçanın kökeni dışındaki ve tırnaklı oynatıcı adresi, https olmayan izleme adresi, bozuk kimlik atılır; IP'de oynatıcı yok",
    kokenler.join(",") === "https://player.ornek.tv" && JSON.stringify(yerel) === JSON.stringify([{ kaynak: "iyi", oynatici: "https://player.ornek.tv/?c=kanal_1", izle: "https://ornek.tv/kanal_1" }]) &&
    JSON.stringify(ag) === JSON.stringify([{ kaynak: "iyi", oynatici: "", izle: "https://ornek.tv/kanal_1" }]) && !bozuk.length,
    JSON.stringify({ kokenler, yerel, ag, bozuk }));
} catch (h) { d.kontrol("Süzgeç doğrudan sınandı", false, h.message); }

// 3) Liste: kim alır, ne gider (sahte Twitch)
const { sahteTwitchAc, SAHTE_HESAP } = await import("./sahte-twitch.mjs");
let tw = null;
try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
const pc = baglan({ sifreli: false, host: "localhost" });
await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
const n = await girisYap("sohbetNormal"), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
d.kontrol("Bilgisayar, Normal (şifreli, ev ağı adresi), Kilitli ve şifresiz Sahip girdi", !!pcHazir && !!n && !!kl && !!sz);
if (tw && pcHazir && n && kl && sz) {
  const son = (c) => { const l = c.gelen.filter((m) => m.tip === "onizleme"); return l.length ? l[l.length - 1].liste : undefined; };
  const iste = async (c) => { const b = c.gelen.length; c.gonder({ tip: "onizlemeIste" }); const m = await c.bekle((x) => x.tip === "onizleme", 3000, b); return m ? m.liste : undefined; };
  async function bekle(c, kosul, ms) { const s0 = Date.now(); while (Date.now() - s0 < ms) { if (kosul(son(c))) return true; await uyu(100); } return false; }
  const pBas = pc.gelen.length;
  await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
  await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
  tw.onayla();
  const bagli = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli"; }, 10000, pBas);
  d.kontrol("Twitch bağlandı", !!bagli);
  const bos0 = await iste(pc);
  d.kontrol("Yayın kapalıyken liste boş", Array.isArray(bos0) && !bos0.length, JSON.stringify(bos0));
  tw.yayin = { izleyici: 5 };
  const kanal = SAHTE_HESAP.login;
  const pcOyn = `https://player.twitch.tv/?channel=${kanal}&parent=localhost&muted=true`, izle = `https://www.twitch.tv/${kanal}`;
  const p1 = await bekle(pc, (l) => !!l && l.length === 1, 6000), n1 = await bekle(n, (l) => !!l && l.length === 1, 6000);
  d.kontrol("Yayın açılınca liste kendiliğinden geldi; bilgisayarda Twitch oynatıcısı parent=localhost (kanal bağlı hesaptan)",
    p1 && son(pc)[0].kaynak === "twitch" && son(pc)[0].oynatici === pcOyn && son(pc)[0].izle === izle, JSON.stringify(son(pc)));
  d.kontrol("Ev ağı adresinden bağlanan telefonda Twitch oynatıcısı yok (Twitch IP kabul etmiyor), sadece 'uygulamada aç' adresi",
    n1 && son(n)[0].oynatici === "" && son(n)[0].izle === izle, JSON.stringify(son(n)));
  const klL = await iste(kl), szL = await iste(sz);
  d.kontrol("Kilitli cihaza ve şifresiz bağlantıya boş liste (oynatıcı ve kanal gitmedi)", Array.isArray(klL) && !klL.length && Array.isArray(szL) && !szL.length &&
    !kl.gelen.concat(sz.gelen).some((m) => m.tip === "onizleme" && m.liste.length), `${JSON.stringify(klL)} / ${JSON.stringify(szL)}`);
  const ALAN = new Set(["kaynak", "oynatici", "izle"]);
  d.kontrol("Listede sadece bilinen alanlar (jeton, kullanıcı kimliği yok)", son(pc).concat(son(n)).every((x) => Object.keys(x).every((k) => ALAN.has(k))) &&
    !JSON.stringify(son(pc)).includes(SAHTE_HESAP.user_id), JSON.stringify(son(pc)));
  // "Bu cihaz ne göstersin"de Sohbet kapalı telefon almaz
  const V1 = kopya(await sunucuV());
  if (!V1.cihazlar.some((c) => c.id === "cSohbetN")) { V1.cihazlar.push({ id: "cSohbetN", ad: "Deneme Sohbet Normal", tur: "telefon" }); await ayarKaydet(pc, V1); }
  const g1 = await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "secili", bolumler: ["mikser"] }, "cihazRolSonuc", 2000);
  const nKapali = await iste(n);
  d.kontrol("Sohbet bölümü kapalı telefona boş liste", !!g1 && g1.ok && Array.isArray(nKapali) && !nKapali.length, JSON.stringify(nKapali));
  await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "hepsi" }, "cihazRolSonuc", 2000);
  const nAcik = await iste(n);
  d.kontrol("Sohbet yeniden açılınca telefon listeyi alır", Array.isArray(nAcik) && nAcik.length === 1, JSON.stringify(nAcik));
  // Yayın kapanınca ve çıkışta boşalır
  tw.yayin = null;
  d.kontrol("Yayın kapanınca iki cihazda liste boşaldı", await bekle(pc, (l) => !!l && !l.length, 6000) && await bekle(n, (l) => !!l && !l.length, 6000));
  tw.yayin = { izleyici: 6 };
  await bekle(pc, (l) => !!l && l.length === 1, 6000);
  await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
  d.kontrol("Bağlantı kesilince liste boşaldı", await bekle(pc, (l) => !!l && !l.length, 4000) && await bekle(n, (l) => !!l && !l.length, 4000));
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
for (const c of [pc, n, kl, sz]) if (c) c.kapat();
if (tw) await tw.kapat();
}
