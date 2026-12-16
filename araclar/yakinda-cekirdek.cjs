// guvenlik-yakinda.mjs'in Electron tarafı: bağlantı çekirdeğini geçici veri klasörüyle yükler, sonucu YAKINDA_CIKTI'ya yazar.
// Kimlik dosyaları hiç okunmaz: çekirdek onları "yok" (YouTube, YAKINDA_KIMLIK=1 ise sahte bir kimlik) görür. Her ağ isteği yakalanır, reddedilir.
const fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const { app } = require("electron");
const VERI = process.env.YONGA_VERI, KIMLIKLI = process.env.YAKINDA_KIMLIK === "1", SUNUCU = path.join(__dirname, "..", "sunucu");
const istekler = [], uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const statAsil = fs.statSync, okuAsil = fs.readFileSync, KIMLIK = /(youtube|twitch)-kimlik\.json$/;
const SAHTE = JSON.stringify({ installed: { client_id: "1-a.apps.googleusercontent.com", client_secret: "sahte-sir-1234" } });
const yok = () => Object.assign(new Error("yok"), { code: "ENOENT" });
const sahteMi = (d) => KIMLIKLI && /youtube/.test(path.basename(String(d)));
fs.statSync = function (d) { if (KIMLIK.test(String(d))) { if (!sahteMi(d)) throw yok(); return { isFile: () => true, size: SAHTE.length }; } return statAsil.apply(this, arguments); };
fs.readFileSync = function (d) { if (KIMLIK.test(String(d))) { if (!sahteMi(d)) throw yok(); return SAHTE; } return okuAsil.apply(this, arguments); };
globalThis.fetch = async (a) => { istekler.push(new URL(String(a)).hostname); throw new Error("ağ yok"); };
for (const m of [require("http"), require("https")]) m.request = m.get = () => { istekler.push("http(s)"); throw new Error("ağ yok"); };
app.setPath("userData", path.join(VERI, "..", "electron"));

async function calis() {
  const al = (d) => import(pathToFileURL(path.join(SUNUCU, d)).href);
  const { sirYaz, sifrelemeVar } = await al("sirlar.js");
  const SIR = path.join(VERI, "baglanti-sirlari.json"), girisVar = () => { try { return !!JSON.parse(okuAsil(SIR, "utf8")).youtube.giris; } catch { return false; } };
  // Eski kullanıcı: YouTube bağlı ve açıkken bu sürüme geçmiş
  fs.writeFileSync(SIR, JSON.stringify({ youtube: { giris: sirYaz(JSON.stringify({ erisim: "sahte-erisim-jetonu", yenileme: "sahte-yenileme-jetonu", bitis: Date.now() + 3600000, hesap: { ad: "Eski Kanal", kimlik: "UCeski1234567890" } })) } }));
  fs.writeFileSync(path.join(VERI, "baglantilar.json"), JSON.stringify({ acik: ["youtube"] }));
  const s = { sifreleme: sifrelemeVar(), girisOnce: girisVar(), cevap: {} };
  const B = (await al("baglantilar.js")).baglantilarKur();
  const gelen = [], ws = { yetkili: true, yerel: true, rol: "", readyState: 1, OPEN: 1, bufferedAmount: 0, send: (d) => gelen.push(JSON.parse(String(d))) };
  const durum = (id) => { B.mesaj(ws, { tip: "baglantiIste" }); return gelen.filter((m) => m.tip === "baglantilar").pop().liste.find((b) => b.id === id); };
  await uyu(500);
  s.ilk = durum("youtube"); s.twitch = durum("twitch");
  if (!KIMLIKLI) for (const m of [{ tip: "baglantiGiris" }, { tip: "baglantiCikis" }, { tip: "baglantiAc", acik: false }, { tip: "baglantiAc", acik: true }]) {
    B.mesaj(ws, { ...m, id: "youtube" }); await uyu(200);
    s.cevap[m.tip] = gelen.filter((x) => x.tip === "baglantiSonuc").pop().ok;
  }
  await uyu(500);
  return { ...s, son: durum("youtube"), girisSonra: girisVar(), istekler };
}
app.whenReady().then(calis).catch((h) => ({ hata: String((h && h.stack) || h) })).then((s) => { fs.writeFileSync(process.env.YAKINDA_CIKTI, JSON.stringify(s)); app.exit(0); });
