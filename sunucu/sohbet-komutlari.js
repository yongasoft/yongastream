// Sohbet komutları (iş kartı PB, 5b): sohbette "!ad" yazılınca önceden seçilmiş makro çalışır (ekran: arayuz/js/sohbet-komutlari.js,
// bilgisayarda Yayın → Sohbet komutları, telefonda Ayarlar → Bağlantılar). Platformu adıyla bilmez: "komut" olayı bağlantı çekirdeğinin
// olay katmanından gelir (baglantilar.js olayDinle); çekirdek onu ancak mesajın TAMAMI "!ad" ise türetir, yani mesajdan argüman alınmaz.
// Program sohbete YAZMAZ (cevap yok); yeni platform izni istenmez.
// GÜVENLİK:
//   - Tanım veri/sohbet-komutlari.json'da (yedeğe kendiliğinden girer): { id, ad, makro, bekleme, kim }. Tetiklenen şey sadece var olan
//     makronun kimliğidir (serbest komut yok); kaydederken makronun varlığına bakılır, çalışırken makro parçası yeniden bakar.
//   - Yazmak tanım yazabilen cihaz (bilgisayar ya da Sahip; roller.js tanimYazabilir), kimden gelirse gelsin aynı doğrulama;
//     "Cihazı dene" (ws.deneme) yazamaz. Listeyi bilgisayar ve şifreli bağlı, kilitsiz cihaz alır.
//   - Komut adı harf/rakam/alt çizgi, en çok AD_EN_COK; eşleşme tam ad (küçük harfe çevrilmiş); en çok EN_COK_KOMUT komut.
//   - Kim kullanabilir: parçanın verdiği rol işaretinden (herkes / abone / moderatör / yayıncı; üst rol alttakini kapsar).
//   - Bekleme: komut başına BEKLEME_EN_AZ–BEKLEME_EN_COK sn; dolmadan gelen tetik sayılmaz. Bütün komutlar için dakikada EN_COK_DAKIKA.
//   - Kişi başı bekleme (karar 15.12): bir izleyici (kaynak + platform + ad), hangi komut olursa olsun KISI_BEKLEME sn'de bir komut
//     çalıştırır; tek kişi dakikalık ortak hakkı bitiremez. Yayıncı ve moderatör beklemez. Çalışmaya başlayamayan makro (silinmiş,
//     zaten çalışıyor, şartı tutmuyor) ne komutun, ne kişinin, ne dakikanın hakkını harcar; kaydı komut başına dakikada bir yazılır.
//   - Sohbet metni ve kullanıcı adı diske ve kayda yazılmaz (kayda sadece komutun kendi adı ve makro adı gider).
//   - Foto ve klip komutlarıyla (foto-klip.js) aynı ad kaydedilemez; çalışırken de onların adı önce gelir.
import fs from "node:fs";
import path from "node:path";
import { VERI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { dilHatasi, hataYazisi, T } from "./dil.js";

export const KIMLER = Object.freeze(["herkes", "abone", "moderator", "yayinci"]);
// Kim → izin verilen rol işaretleri (baglanti-olay.js ROLLER); herkes: işaret gerekmez
const KIM_ROLLERI = { abone: ["abone", "moderator", "yayinci"], moderator: ["moderator", "yayinci"], yayinci: ["yayinci"] };
export const AD_EN_COK = 24, EN_COK_KOMUT = 50, BEKLEME_EN_AZ = 5, BEKLEME_EN_COK = 3600, BEKLEME_VARSAYILAN = 30, EN_COK_DAKIKA = 20, KISI_BEKLEME = 30;
const AD = /^[\p{L}\p{N}_]{1,24}$/u; // çekirdeğin komut biçimiyle aynı (baglanti-olay.js KOMUT)
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;
const TIPLER = ["sohbetKomutIste", "sohbetKomutKaydet"];
const BICIM = 1;

export const komutAdiSuz = (s) => String(s == null ? "" : s).trim().replace(/^!+/, "").toLocaleLowerCase("tr");
// Bir komutu süzer (bozuksa hata). makroVar: kaydederken makronun varlığına bakan işlev (dosyadan okurken yok)
export function komutDogrula(k, makroVar) {
  if (!k || typeof k !== "object" || Array.isArray(k)) throw dilHatasi("sunucu.sohbetKomut.bozuk");
  const id = String(k.id || "");
  if (!KIMLIK.test(id)) throw dilHatasi("sunucu.sohbetKomut.bozuk");
  const ad = komutAdiSuz(k.ad);
  if (!AD.test(ad)) throw dilHatasi("sunucu.sohbetKomut.adGecersiz", { n: AD_EN_COK });
  const makro = String(k.makro || "");
  if (!KIMLIK.test(makro)) throw dilHatasi("sunucu.sohbetKomut.makroSecilmedi");
  if (makroVar && !makroVar(makro)) throw dilHatasi("sunucu.sohbetKomut.makroYok");
  if (!KIMLER.includes(k.kim)) throw dilHatasi("sunucu.sohbetKomut.bozuk");
  const b = Math.round(Number(k.bekleme));
  return { id, ad, makro, kim: k.kim, bekleme: Number.isFinite(b) ? Math.max(BEKLEME_EN_AZ, Math.min(BEKLEME_EN_COK, b)) : BEKLEME_VARSAYILAN };
}
export function kimUyar(kim, roller) {
  if (kim === "herkes") return true;
  const l = KIM_ROLLERI[kim];
  return !!l && Array.isArray(roller) && roller.some((r) => l.includes(r));
}

export function sohbetKomutlariKur({ P }) {
  const dosya = veriDosyasi({ dosya: path.join(VERI, "sohbet-komutlari.json"), eski: path.join(VERI, "sohbet-komutlari.eski.json"), etiket: "sohbetKomut",
    oku: (d) => {
      const j = JSON.parse(fs.readFileSync(d, "utf8"));
      if (!j || typeof j !== "object" || !Array.isArray(j.liste)) throw new Error("format");
      const liste = [];
      for (const x of j.liste.slice(0, EN_COK_KOMUT)) {
        try { const k = komutDogrula(x, null); if (!liste.some((y) => y.id === k.id || y.ad === k.ad)) liste.push(k); }
        catch (h) { kayit.uyari("[sohbetKomut] Bozuk komut tanımı yok sayıldı", hataYazisi("tr", h)); }
      }
      return { bicim: BICIM, surum: Number(j.surum) || 0, liste };
    },
    geriYazi: "Sohbet komutları yedekten geri yüklendi", bosYazi: "sohbet komutları boş başlıyor" });
  let veri = dosya.veri || { bicim: BICIM, surum: 0, liste: [] };

  // ---------- çalıştırma (sadece bellek: son tetik zamanları) ----------
  const kisiSon = new Map(); // "kaynak|platform|ad" → son çalışan komutu
  const hataSon = new Map(); // komut kimliği → çalışamadı kaydının zamanı
  const son = new Map(); // komut kimliği → son tetik
  let dakika = { bas: 0, n: 0 }, fazlaUyari = 0;
  const fotoKlipAdi = (ad) => !!(P.fotoKlip && typeof P.fotoKlip.komutAdlari === "function" && P.fotoKlip.komutAdlari().includes(ad));
  function komutAl(o) {
    if (!o || o.tur !== "komut") return;
    const k = veri.liste.find((x) => x.ad === o.komut);
    if (!k || fotoKlipAdi(k.ad)) return; // bu parçanın komutu değil
    if (!kimUyar(k.kim, o.roller)) return;
    const simdi = Date.now();
    if (simdi - (son.get(k.id) || 0) < k.bekleme * 1000) return;
    const kisi = kimUyar("moderator", o.roller) ? "" : `${o.kaynak}|${o.platform}|${String(o.kullanici).toLocaleLowerCase("tr")}`;
    if (kisi && simdi - (kisiSon.get(kisi) || 0) < KISI_BEKLEME * 1000) return;
    if (simdi - dakika.bas > 60000) dakika = { bas: simdi, n: 0 };
    if (dakika.n >= EN_COK_DAKIKA) {
      if (simdi - fazlaUyari > 60000) { fazlaUyari = simdi; kayit.uyari("[sohbetKomut] Çok sık sohbet komutu", `dakikada en fazla ${EN_COK_DAKIKA}; fazlası atlandı`); }
      return;
    }
    const kim = "sohbet komutu !" + k.ad; // kullanıcı adı yok
    try {
      if (!P.makro) throw dilHatasi("sunucu.otomasyon.makroBolumuCalismiyorAyrinti");
      Promise.resolve(P.makro.otomasyondan(k.makro, kim, () => false)).catch((h) => kayit.uyari(`[sohbetKomut] !${k.ad}: makro durdu`, hataYazisi("tr", h)));
    } catch (h) { // makro başlamadı: hak harcanmaz
      if (simdi - (hataSon.get(k.id) || 0) > 60000) { hataSon.set(k.id, simdi); kayit.uyari(`[sohbetKomut] !${k.ad}: makro çalıştırılamadı`, hataYazisi("tr", h)); }
      return;
    }
    son.set(k.id, simdi); dakika.n++;
    if (kisi) {
      kisiSon.set(kisi, simdi);
      if (kisiSon.size > 500) for (const [a, z] of kisiSon) if (simdi - z > KISI_BEKLEME * 1000) kisiSon.delete(a);
    }
  }
  if (P.baglantilar && typeof P.baglantilar.olayDinle === "function") P.baglantilar.olayDinle(komutAl);
  else kayit.uyari("[sohbetKomut] Bağlantı merkezi açık değil; sohbet komutları çalışmaz");

  // ---------- mesajlar ----------
  // Alan (KU 2): bilgisayar ya da şifreli bağlı, kilitsiz cihaz. Sohbet bölümü kapalı cihaz da alır (Ayarlar'da görünür).
  const alabilir = (w) => w.yetkili && w.rol !== "ekran" && (w.yerel === true || (w.sifreli === true && !!P.yonetici && !P.yonetici.kilitliMi(w)));
  const durum = (ws) => ({ tip: "sohbetKomutlari", surum: veri.surum, liste: veri.liste, yazabilir: !ws.deneme && tanimYazabilir(ws),
    sinir: { komut: EN_COK_KOMUT, ad: AD_EN_COK, beklemeEnAz: BEKLEME_EN_AZ, beklemeEnCok: BEKLEME_EN_COK } });
  function herkeseGonder() { for (const w of wss.clients) if (alabilir(w)) gonder(w, durum(w)); }
  function mesaj(ws, m) {
    if (!ws.yetkili || ws.rol === "ekran") return;
    if (m.tip === "sohbetKomutIste") return alabilir(ws) ? gonder(ws, durum(ws)) : undefined;
    if (m.tip !== "sohbetKomutKaydet") return;
    const cevap = (ok, hata) => gonder(ws, { tip: "sohbetKomutSonuc", ok, ...(ok ? {} : { hata }) });
    if (ws.deneme || !tanimYazabilir(ws) || !alabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen sohbet komutu yazma isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`);
      return cevap(false, T(ws, "sunucu.sohbetKomut.yetkiYok"));
    }
    if (typeof m.temel === "number" && m.temel !== veri.surum) { gonder(ws, durum(ws)); return cevap(false, T(ws, "sunucu.otomasyon.c.cakisma")); }
    let liste;
    try {
      let json = ""; try { json = JSON.stringify(m.liste); } catch { /* döngü */ }
      if (!Array.isArray(m.liste) || !json || json.length > 20000) throw dilHatasi("sunucu.sohbetKomut.bozuk");
      if (m.liste.length > EN_COK_KOMUT) throw dilHatasi("sunucu.sohbetKomut.enFazla", { n: EN_COK_KOMUT });
      const makroVar = (id) => !!(P.makro && P.makro.makroVarMi(id));
      liste = m.liste.map((x) => komutDogrula(x, makroVar));
      const ad = liste.map((x) => x.ad);
      if (new Set(ad).size !== ad.length || new Set(liste.map((x) => x.id)).size !== liste.length) throw dilHatasi("sunucu.sohbetKomut.ayniAd");
      const cakisan = ad.find(fotoKlipAdi);
      if (cakisan) throw dilHatasi("sunucu.sohbetKomut.fotoKlipAdi", { ad: cakisan });
    } catch (h) { return cevap(false, hataYazisi(ws, h)); }
    const yeni = { bicim: BICIM, surum: veri.surum + 1, liste };
    try { dosya.yaz(yeni); } catch (h) { kayit.hata("[sohbetKomut] Kaydedilemedi", h.message); return cevap(false, T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) })); }
    veri = yeni;
    for (const id of [...son.keys()]) if (!liste.some((x) => x.id === id)) son.delete(id);
    for (const id of [...hataSon.keys()]) if (!liste.some((x) => x.id === id)) hataSon.delete(id);
    kayit.bilgi("Sohbet komutları kaydedildi", `${liste.length} komut (${ws.cihaz ? ws.cihaz.ad : "?"})`);
    cevap(true);
    herkeseGonder();
  }
  function cihazGirdi(ws) { if (alabilir(ws)) gonder(ws, durum(ws)); }
  return { TIPLER, mesaj, cihazGirdi };
}
