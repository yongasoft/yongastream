// Foto ve klip (iş kartı T, 2. adım): o anın fotoğrafını ya da kısa klibini alır, yayın oturumuna göre saklar.
// Yayın sonu ekranı (sonraki adım) bu dosyaları kullanacak; bu adımda sadece altyapı.
//
// TETİKLEME (iki yol, ikisi de sadece bu dosyadaki iki SABİT işleme gider: fotoAl, klipAl):
//   1. Düğme (görev "fotoAl" / "klipAl"): komutlar.js → komut(ws, tur). Şifresiz bağlantı, kilitli cihaz ve "Cihazı dene" (ws.deneme)
//      kontrolleri komutlar.js'te ve yonetici.js'te (diğer görevlerle aynı); burada da deneme ayrıca reddedilir.
//   2. Sohbet komutu: bağlantı merkezinin olay katmanı (baglantilar.js) "komut" olayı verir (mesajın TAMAMI "!ad" ise; argüman yok).
//      Komut adı sadece ayardaki sabit adlarla birebir karşılaştırılır. Sohbetten gelen hiçbir metin dosya adına, yola, komuta, kayda
//      girmez; kullanıcı adı sadece bellekteki bekleme tablosunda anahtar olur. Varsayılan KAPALI; kişi başı ve genel bekleme,
//      yayın oturumu başına üst sınır.
//
// OBS: sunucu/obs*.js'e dokunulmaz. Var olan bağlantının kendi OBS WebSocket nesnesi (obs.obs) kullanılır:
//   foto: GetSourceScreenshot (yayındaki sahnenin o anki görüntüsü, jpg) → dosyayı bu program yazar (OBS'e yol verilmez).
//   klip: SaveReplayBuffer → OBS "ReplayBufferSaved" olayıyla dosya yolunu verir → dosya bizim klasöre taşınır. Anlık tekrar (replay)
//         OBS'te açık değilse klip alınmaz, sebebi söylenir (kendiliğinden açılmaz: OBS ayarı gerekir, kartta ## Kalan).
//
// SAKLAMA: veri/foto-klip/<oturum>/(foto|klip)-NNN.<uzantı>. Oturum adı programca üretilir: yayın sürerken yayının başladığı an
// ("2026-12-09_21-30-05"), yayın yokken o gün ("2026-12-09"). Toplam boyut ve gün sınırı aşılınca en eskiler kendiliğinden silinir;
// sadece bu biçimdeki dosyalara ve klasörlere dokunulur. Klasör yedeğe girmez (yedek sadece veri/*.json alır; dosyalar büyük).
// Ayar veri/foto-klip.json (yedeğe girer). Telefona tam yol gitmez: sadece sayılar ve oturum adları.
// YETKİ: durum herkese (bilgisayar ve giriş yapmış telefonlar; OBS ekran sayfaları hariç) aynı anda; ayarı tanım yazabilen cihaz
// (bilgisayar ya da Sahip, roller.js tanimYazabilir) değiştirir; deneme bağlantısı hiçbir şey değiştiremez.
import fs from "node:fs";
import path from "node:path";
import { kayit } from "./kayit.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { tanimYazabilir } from "./roller.js";
import { T, dilHatasi, hataYazisi } from "./dil.js";

const TIPLER = ["fotoKlipIste", "fotoKlipAyar"];
export const ISLEMLER = ["fotoAl", "klipAl"];
export const KLASOR_ADI = "foto-klip";
// Dosya ve oturum adları (sadece bu biçimler okunur, sayılır, silinir)
export const DOSYA = /^(foto|klip)-(\d{3,5})\.(jpg|mp4|mkv|mov|flv|ts|m4v)$/;
export const OTURUM = /^\d{4}-\d{2}-\d{2}(_\d{2}-\d{2}-\d{2})?$/;
const KLIP_UZANTI = ["mp4", "mkv", "mov", "flv", "ts", "m4v"];
const EN_COK_FOTO = 30 * 1024 * 1024, EN_COK_KLIP = 4 * 1024 * 1024 * 1024;
const KOMUT_ADI = /^[\p{L}\p{N}_]{1,24}$/u;

// ---------------------------------------------------------------- ayar (saf; denetimler doğrudan çağırır)
// Süreler saniye. Komut adları iki dilde hazır gelir; kullanıcı değiştirebilir (her işlem için 1–3 ad).
export const VARSAYILAN = Object.freeze({
  sohbet: false,
  komutlar: { foto: ["foto", "photo"], klip: ["klip", "clip"] },
  kisiFoto: 60, kisiKlip: 300, genelFoto: 10, genelKlip: 30,
  ustFoto: 30, ustKlip: 10,
  diskMb: 2048, gun: 7,
});
export const ARALIK = { kisiFoto: [0, 3600], kisiKlip: [0, 3600], genelFoto: [0, 600], genelKlip: [0, 600], ustFoto: [1, 500], ustKlip: [1, 200], diskMb: [100, 102400], gun: [1, 365] };
function adListesi(l, yedek) {
  if (!Array.isArray(l)) return [...yedek];
  const s = [...new Set(l.filter((x) => typeof x === "string").map((x) => x.trim().replace(/^!/, "").toLocaleLowerCase("tr")).filter((x) => KOMUT_ADI.test(x)))].slice(0, 3);
  return s.length ? s : [...yedek];
}
// Gelen (dosyadan ya da cihazdan) ayarı süzer: bilinmeyen alan atılır, sayılar aralığa çekilir, bozuk ad varsayılana döner.
export function ayarSuz(ham) {
  const h = ham && typeof ham === "object" && !Array.isArray(ham) ? ham : {};
  const a = { sohbet: h.sohbet === true, komutlar: {} };
  const k = h.komutlar && typeof h.komutlar === "object" ? h.komutlar : {};
  a.komutlar.foto = adListesi(k.foto, VARSAYILAN.komutlar.foto);
  a.komutlar.klip = adListesi(k.klip, VARSAYILAN.komutlar.klip).filter((x) => !a.komutlar.foto.includes(x));
  if (!a.komutlar.klip.length) a.komutlar.klip = VARSAYILAN.komutlar.klip.filter((x) => !a.komutlar.foto.includes(x));
  for (const [ad, [en, enCok]] of Object.entries(ARALIK)) {
    const n = Math.round(Number(h[ad]));
    a[ad] = Number.isFinite(n) ? Math.max(en, Math.min(enCok, n)) : VARSAYILAN[ad];
  }
  return a;
}
// Sohbet komut adından işlem: "fotoAl" | "klipAl" | ""
export function komuttanIslem(ayar, ad) {
  if (typeof ad !== "string") return "";
  if (ayar.komutlar.foto.includes(ad)) return "fotoAl";
  if (ayar.komutlar.klip.includes(ad)) return "klipAl";
  return "";
}

// ---------------------------------------------------------------- oturum ve temizlik (saf)
const iki = (n) => String(n).padStart(2, "0");
export function oturumAdi(yayin, yayinBaslangic, simdi = Date.now()) {
  const t = new Date(yayin && yayinBaslangic > 0 ? yayinBaslangic : simdi);
  const gun = `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
  return yayin && yayinBaslangic > 0 ? `${gun}_${iki(t.getHours())}-${iki(t.getMinutes())}-${iki(t.getSeconds())}` : gun;
}
// dosyalar: [{ oturum, ad, bayt, zaman }]. Döner: silinecekler (önce günü geçenler, sonra toplam sınıra inene kadar en eskiler).
export function temizlikPlani(dosyalar, { enCokBayt, gunMs, simdi = Date.now() }) {
  const sirali = [...dosyalar].sort((a, b) => a.zaman - b.zaman);
  const sil = [], kalan = [];
  for (const d of sirali) (simdi - d.zaman > gunMs ? sil : kalan).push(d);
  let toplam = kalan.reduce((s, d) => s + d.bayt, 0);
  while (kalan.length && toplam > enCokBayt) { const d = kalan.shift(); toplam -= d.bayt; sil.push(d); }
  return sil;
}
// Sıradaki dosya adı: aynı türün en büyük numarası + 1
export function siradakiAd(adlar, tur, uzanti) {
  let en = 0;
  for (const a of adlar) { const m = DOSYA.exec(a); if (m && m[1] === tur) en = Math.max(en, Number(m[2])); }
  if (en >= 99999) return "";
  return `${tur}-${String(en + 1).padStart(3, "0")}.${uzanti}`;
}

// ---------------------------------------------------------------- kur
export function fotoKlipKur({ obs, P }) {
  const KOK = path.join(VERI, KLASOR_ADI);
  const dosya = veriDosyasi({ dosya: path.join(VERI, "foto-klip.json"), eski: path.join(VERI, "foto-klip.eski.json"), etiket: "fotoKlip",
    oku: (d) => { const j = JSON.parse(fs.readFileSync(d, "utf8")); if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("format"); return j; },
    geriYazi: "Foto/klip ayarı yedekten geri yüklendi", bosYazi: "foto/klip ayarı varsayılanla başlıyor" });
  let ayar = ayarSuz(dosya.veri);
  // Sayaçlar sadece sayı (içerik yok): reddedilen sohbet komutları nedenine göre
  const red = { kapali: 0, bekleme: 0, sinir: 0, hata: 0 };
  const kisiSon = new Map(); // "kaynak|platform|ad" → { fotoAl: zaman, klipAl: zaman } (bellekte; kayda/diske gitmez)
  const genelSon = { fotoAl: 0, klipAl: 0 };
  let bekleyenKlip = null; // { oturum, zamanlayici }
  let ozet = { oturumlar: [], toplamBayt: 0 };

  // ---------- disk ----------
  function tara() {
    const dosyalar = [];
    let oturumlar = [];
    try { oturumlar = fs.readdirSync(KOK, { withFileTypes: true }).filter((d) => d.isDirectory() && OTURUM.test(d.name)).map((d) => d.name); }
    catch (h) { if (h.code !== "ENOENT") kayit.uyari("[fotoKlip] Klasör okunamadı", h.message); }
    for (const o of oturumlar) {
      let adlar = [];
      try { adlar = fs.readdirSync(path.join(KOK, o)).filter((a) => DOSYA.test(a)); } catch { continue; }
      for (const ad of adlar) {
        try { const s = fs.statSync(path.join(KOK, o, ad)); if (s.isFile()) dosyalar.push({ oturum: o, ad, bayt: s.size, zaman: s.mtimeMs }); } catch { /* silinmiş */ }
      }
    }
    return dosyalar;
  }
  function ozetle(dosyalar) {
    const m = new Map();
    for (const d of dosyalar) {
      const x = m.get(d.oturum) || { ad: d.oturum, foto: 0, klip: 0 };
      x[d.ad.startsWith("foto") ? "foto" : "klip"]++; m.set(d.oturum, x);
    }
    return { oturumlar: [...m.values()].sort((a, b) => (a.ad < b.ad ? 1 : -1)), toplamBayt: dosyalar.reduce((s, d) => s + d.bayt, 0) };
  }
  // Gün ve toplam boyut sınırı: en eskiden başlayarak siler; boş kalan oturum klasörünü de kaldırır
  function temizle() {
    const dosyalar = tara();
    const sil = temizlikPlani(dosyalar, { enCokBayt: ayar.diskMb * 1024 * 1024, gunMs: ayar.gun * 86400000 });
    for (const d of sil) {
      try { fs.unlinkSync(path.join(KOK, d.oturum, d.ad)); } catch (h) { if (h.code !== "ENOENT") kayit.uyari("[fotoKlip] Eski dosya silinemedi", h.message); }
    }
    const kalan = sil.length ? tara() : dosyalar;
    if (sil.length) {
      kayit.bilgi(`[fotoKlip] Sınır: ${sil.length} eski dosya silindi`);
      const dolu = new Set(kalan.map((d) => d.oturum));
      for (const o of new Set(sil.map((d) => d.oturum))) {
        if (dolu.has(o)) continue;
        try { if (!fs.readdirSync(path.join(KOK, o)).length) fs.rmdirSync(path.join(KOK, o)); } catch { /* başka dosya var ya da yok */ }
      }
    }
    ozet = ozetle(kalan);
  }
  function oturumKlasoru() {
    const o = oturumAdi(!!(obs && obs.durum && obs.durum.yayin), obs && obs.durum ? obs.durum.yayinBaslangic : 0);
    const k = path.join(KOK, o);
    fs.mkdirSync(k, { recursive: true });
    return { oturum: o, klasor: k };
  }
  function oturumSayisi(tur) {
    const o = oturumAdi(!!(obs && obs.durum && obs.durum.yayin), obs && obs.durum ? obs.durum.yayinBaslangic : 0);
    const x = ozet.oturumlar.find((y) => y.ad === o);
    return x ? x[tur] : 0;
  }

  // ---------- durum (herkese aynı; yol yok) ----------
  const alabilir = (w) => w.yetkili && w.rol !== "ekran";
  function durumMesaji() {
    const o = oturumAdi(!!(obs && obs.durum && obs.durum.yayin), obs && obs.durum ? obs.durum.yayinBaslangic : 0);
    const simdiki = ozet.oturumlar.find((y) => y.ad === o) || { ad: o, foto: 0, klip: 0 };
    return { tip: "fotoKlip", oturum: simdiki, oturumlar: ozet.oturumlar.slice(0, 10), toplamMb: Math.round(ozet.toplamBayt / 1048576),
      replay: !!(obs && obs.bagli && obs.durum && obs.durum.replay), obs: !!(obs && obs.bagli), klipBekliyor: !!bekleyenKlip,
      ayar, red: { ...red } };
  }
  function herkeseGonder() { const m = durumMesaji(); for (const w of wss.clients) if (alabilir(w)) gonder(w, m); }
  let bekleyen = null;
  function yakindaGonder() { if (!bekleyen) bekleyen = setTimeout(korumali("fotoKlip", () => { bekleyen = null; herkeseGonder(); }), 1000); }

  // ---------- işlemler ----------
  function obsHazir() {
    if (!obs || !obs.bagli || !obs.obs) throw dilHatasi("sunucu.fotoKlip.obsBagliDegil");
  }
  async function fotoAl() {
    obsHazir();
    if (oturumSayisi("foto") >= 99999) throw dilHatasi("sunucu.fotoKlip.sinirDoldu");
    const sahne = obs.durum.program;
    const uuid = sahne && obs.sahneKimlik && obs.sahneKimlik.get(sahne);
    if (!uuid) throw dilHatasi("sunucu.fotoKlip.sahneYok");
    const r = await obs.obs.call("GetSourceScreenshot", { sourceUuid: uuid, imageFormat: "jpg", imageCompressionQuality: 90 });
    const m = /^data:image\/[a-z]{3,5};base64,([A-Za-z0-9+/=]+)$/.exec(r && typeof r.imageData === "string" ? r.imageData : "");
    const veri = m ? Buffer.from(m[1], "base64") : null;
    // Sadece gerçek JPEG kabul edilir (FF D8 FF ile başlar), boyu sınırlı
    if (!veri || veri.length < 4 || veri.length > EN_COK_FOTO || veri[0] !== 0xff || veri[1] !== 0xd8 || veri[2] !== 0xff) throw dilHatasi("sunucu.fotoKlip.fotoAlinamadi");
    const { oturum, klasor } = oturumKlasoru();
    const ad = siradakiAd(fs.readdirSync(klasor), "foto", "jpg");
    if (!ad) throw dilHatasi("sunucu.fotoKlip.sinirDoldu");
    fs.writeFileSync(path.join(klasor, ad) + ".tmp", veri);
    fs.renameSync(path.join(klasor, ad) + ".tmp", path.join(klasor, ad));
    kayit.bilgi(`[fotoKlip] Foto alındı (${oturum})`);
    temizle(); herkeseGonder();
    return { foto: true };
  }
  async function klipAl() {
    obsHazir();
    if (!obs.durum.replay) throw dilHatasi("sunucu.fotoKlip.replayKapali");
    if (bekleyenKlip) throw dilHatasi("sunucu.fotoKlip.klipSuruyor");
    const { oturum } = oturumKlasoru();
    // OBS dosyayı yazınca "ReplayBufferSaved" olayı gelir; 30 sn içinde gelmezse bekleme bırakılır
    bekleyenKlip = { oturum, zamanlayici: setTimeout(korumali("fotoKlip", () => {
      if (!bekleyenKlip) return;
      bekleyenKlip = null; kayit.uyari("[fotoKlip] OBS klibin kaydedildiğini 30 sn içinde bildirmedi"); herkeseGonder();
    }), 30000) };
    try { await obs.obs.call("SaveReplayBuffer"); }
    catch (h) { clearTimeout(bekleyenKlip.zamanlayici); bekleyenKlip = null; throw h; }
    herkeseGonder();
    return { klip: true, bekliyor: true };
  }
  // OBS'in bildirdiği dosyayı bizim klasöre taşır. Yol OBS'ten gelir; yine de biçimi, boyu, yeri ve yeniliği denetlenir (Z4 T-2):
  // dosya OBS'in kayıt klasörünün (GetRecordDirectory) altında olmalı ve son 60 sn'de yazılmış olmalı; değilse kullanıcının başka bir
  // dosyası olabilir, dokunulmaz. Kayıt klasörü okunamazsa (eski OBS) sadece yenilik denetimi kalır.
  const ayrilan = new Set(); // taşınması süren klip hedefleri (Z4 T-1: aynı ad iki kez seçilmesin)
  const ic = (kok, yol) => { const r = path.relative(path.resolve(kok), path.resolve(yol)); return !!r && !r.startsWith("..") && !path.isAbsolute(r); };
  async function klipTasi(kaynak, b) {
    const uzanti = typeof kaynak === "string" ? path.extname(kaynak).slice(1).toLowerCase() : "";
    if (!kaynak || !path.isAbsolute(kaynak) || !KLIP_UZANTI.includes(uzanti)) throw dilHatasi("sunucu.fotoKlip.klipAlinamadi");
    let kayitKlasoru = "";
    try { const r = await obs.obs.call("GetRecordDirectory"); kayitKlasoru = r && typeof r.recordDirectory === "string" ? r.recordDirectory : ""; } catch { /* eski OBS */ }
    if (kayitKlasoru && path.isAbsolute(kayitKlasoru) && !ic(kayitKlasoru, kaynak)) {
      kayit.uyari("[fotoKlip] OBS'in bildirdiği klip kayıt klasörü dışında; taşınmadı");
      throw dilHatasi("sunucu.fotoKlip.klipAlinamadi");
    }
    const s = fs.lstatSync(kaynak);
    if (!s.isFile() || s.size > EN_COK_KLIP) throw dilHatasi("sunucu.fotoKlip.klipAlinamadi");
    if (Math.abs(Date.now() - s.mtimeMs) > 60000) {
      kayit.uyari("[fotoKlip] OBS'in bildirdiği klip yeni yazılmamış; taşınmadı");
      throw dilHatasi("sunucu.fotoKlip.klipAlinamadi");
    }
    const klasor = path.join(KOK, b.oturum);
    fs.mkdirSync(klasor, { recursive: true });
    const ayrilanAdlar = [...ayrilan].filter((y) => path.dirname(y) === klasor).map((y) => path.basename(y));
    const ad = siradakiAd([...fs.readdirSync(klasor), ...ayrilanAdlar], "klip", uzanti);
    if (!ad) throw dilHatasi("sunucu.fotoKlip.sinirDoldu");
    const hedef = path.join(klasor, ad);
    if (fs.existsSync(hedef)) throw dilHatasi("sunucu.fotoKlip.klipAlinamadi");
    ayrilan.add(hedef);
    try {
      try { fs.renameSync(kaynak, hedef); }
      catch (h) {
        if (h.code !== "EXDEV") throw h; // başka sürücü: kopyala, sonra OBS'in kopyasını sil
        await fs.promises.copyFile(kaynak, hedef + ".tmp", fs.constants.COPYFILE_EXCL);
        if (fs.existsSync(hedef)) { try { fs.unlinkSync(hedef + ".tmp"); } catch { /* önemsiz */ } throw dilHatasi("sunucu.fotoKlip.klipAlinamadi"); }
        fs.renameSync(hedef + ".tmp", hedef);
        try { fs.unlinkSync(kaynak); } catch { /* OBS'in klasöründe kalır; önemsiz */ }
      }
    } finally { ayrilan.delete(hedef); }
    kayit.bilgi(`[fotoKlip] Klip alındı (${b.oturum})`);
  }
  if (obs && obs.obs && typeof obs.obs.on === "function") {
    obs.obs.on("ReplayBufferSaved", korumali("fotoKlip", (e) => {
      const b = bekleyenKlip;
      if (!b) return; // bizim istemediğimiz kayıt (OBS'teki ya da paneldeki "Replay" düğmesi): dokunulmaz
      clearTimeout(b.zamanlayici); bekleyenKlip = null;
      klipTasi(e && e.savedReplayPath, b).catch((h) => kayit.uyari("[fotoKlip] Klip taşınamadı", h && h.message))
        .finally(() => { try { temizle(); } catch { /* önemsiz */ } herkeseGonder(); });
    }));
  }
  // OBS bağlantısı ve replay durumu değişince göstergeler de değişir
  let sonObs = "";
  if (obs && typeof obs.on === "function") {
    const bak = korumali("fotoKlip", () => {
      const s = `${!!obs.bagli}|${!!(obs.durum && obs.durum.replay)}|${!!(obs.durum && obs.durum.yayin)}`;
      if (s !== sonObs) { sonObs = s; yakindaGonder(); }
    });
    obs.on("durum", bak); obs.on("baglanti", bak);
  }

  // Düğmeden (komutlar.js; şifresiz/kilitli/deneme kontrolleri orada) ya da sohbetten
  async function calistir(islem) {
    if (islem === "fotoAl") return fotoAl();
    if (islem === "klipAl") return klipAl();
    throw dilHatasi("sunucu.fotoKlip.bilinmeyenIslem");
  }
  async function komut(ws, tur) {
    if (!ws || ws.deneme) throw dilHatasi("sunucu.denemeCalismaz");
    if (!ISLEMLER.includes(tur)) throw dilHatasi("sunucu.fotoKlip.bilinmeyenIslem");
    return calistir(tur);
  }

  // ---------- sohbet komutu (olay katmanı) ----------
  function sohbetKomutu(o) {
    if (!o || o.tur !== "komut") return;
    const islem = komuttanIslem(ayar, o.komut);
    if (!islem) return; // bu parçanın komutu değil
    if (!ayar.sohbet) { red.kapali++; return yakindaGonder(); }
    const simdi = Date.now(), foto = islem === "fotoAl";
    const anahtar = `${o.kaynak}|${o.platform}|${String(o.kullanici).toLocaleLowerCase("tr")}`;
    const kisi = kisiSon.get(anahtar) || { fotoAl: 0, klipAl: 0 };
    const kisiBekle = (foto ? ayar.kisiFoto : ayar.kisiKlip) * 1000, genelBekle = (foto ? ayar.genelFoto : ayar.genelKlip) * 1000;
    if (simdi - kisi[islem] < kisiBekle || simdi - genelSon[islem] < genelBekle) { red.bekleme++; return yakindaGonder(); }
    if (oturumSayisi(foto ? "foto" : "klip") >= (foto ? ayar.ustFoto : ayar.ustKlip)) { red.sinir++; return yakindaGonder(); }
    kisi[islem] = simdi; genelSon[islem] = simdi; kisiSon.set(anahtar, kisi);
    if (kisiSon.size > 2000) { for (const [k, v] of kisiSon) if (simdi - Math.max(v.fotoAl, v.klipAl) > 3600000) kisiSon.delete(k); }
    calistir(islem).catch((h) => { red.hata++; kayit.uyari(`[fotoKlip] Sohbet komutu çalışmadı (${islem})`, hataYazisi("tr", h)); yakindaGonder(); });
  }
  if (P && P.baglantilar && typeof P.baglantilar.olayDinle === "function") P.baglantilar.olayDinle(sohbetKomutu);
  else kayit.uyari("[fotoKlip] Bağlantı merkezi açık değil; sohbet komutları çalışmaz");

  // ---------- mesajlar ----------
  function sonuc(ws, m, ok, hataAnahtari) {
    gonder(ws, { tip: "fotoKlipSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok, ...(ok ? {} : { hata: T(ws, hataAnahtari) }) });
  }
  function mesaj(ws, m) {
    if (!alabilir(ws)) return;
    if (m.tip === "fotoKlipIste") return gonder(ws, durumMesaji());
    if (m.tip === "fotoKlipAyar") {
      if (ws.deneme || !tanimYazabilir(ws)) return sonuc(ws, m, false, "sunucu.fotoKlip.yetkiYok");
      if (!m.ayar || typeof m.ayar !== "object" || Array.isArray(m.ayar)) return sonuc(ws, m, false, "sunucu.fotoKlip.bozukIstek");
      let json = ""; try { json = JSON.stringify(m.ayar); } catch { /* döngü */ }
      if (!json || json.length > 4000) return sonuc(ws, m, false, "sunucu.fotoKlip.bozukIstek");
      ayar = ayarSuz({ ...ayar, ...m.ayar, komutlar: { ...ayar.komutlar, ...(m.ayar.komutlar && typeof m.ayar.komutlar === "object" ? m.ayar.komutlar : {}) } });
      try { dosya.yaz(ayar); } catch (h) { kayit.hata("[fotoKlip] Ayar kaydedilemedi", h.message); return sonuc(ws, m, false, "sunucu.fotoKlip.kaydedilemedi"); }
      kayit.bilgi(`[fotoKlip] Ayar değişti (sohbet komutları ${ayar.sohbet ? "açık" : "kapalı"})`);
      try { temizle(); } catch (h) { kayit.uyari("[fotoKlip] Temizlik yapılamadı", h.message); }
      sonuc(ws, m, true); return herkeseGonder();
    }
  }

  // Açılışta ve saatte bir: sınırları uygula
  try { temizle(); } catch (h) { kayit.uyari("[fotoKlip] Temizlik yapılamadı", h.message); }
  setInterval(korumali("fotoKlip", () => { temizle(); yakindaGonder(); }), 3600000).unref();
  // Sohbet komutları (sohbet-komutlari.js) aynı adı kullanmasın: bu parçanın adları önce gelir
  return { TIPLER, mesaj, komut, komutAdlari: () => [...ayar.komutlar.foto, ...ayar.komutlar.klip] };
}
