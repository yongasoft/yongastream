// Yerel çoklu yayın (iş kartı U; 2. adım tek platform, 3. adım birden çok platform). OBS yayını yongastream'e gönderir (bu bilgisayarın
// içinde), yongastream aynı yayını yeniden kodlamadan listedeki her açık platforma iletir. Protokol sunucu/rtmp.js'te; burası ayar, gizli
// bilgi, durum ve yetki. Uygunluk uyarısı, ortak ayar önerisi, gecikmeli yayın sonraki parçalarda.
//
// VARSAYILAN KAPALI: kullanıcı açmadıkça hiçbir port dinlenmez. Açıkken yerel alıcı SADECE 127.0.0.1'i dinler ve rastgele üretilmiş
// yerel anahtarı ister (OBS'e girilir); başka bilgisayar bağlanamaz, bu bilgisayardaki başka bir program da anahtarsız yayın gönderemez.
// HEDEFLER: en çok EN_COK_HEDEF platform; her birinin ayrı açık/kapalı anahtarı ve ayrı durumu (bekliyor / bağlanıyor / bağlı / hata).
// Biri kopunca ya da anahtarı reddedilince öbürleri sürer. Yayın sürerken eklenen/açılan hedef başlangıç bilgisi + anahtar kareden katılır.
// KOPMA (kart YD E2): yayın sürerken kopan ya da bağlanamayan platform artan beklemeyle (BEKLEMELER) yeniden denenir. Anahtar reddi,
// adres reddi ve sertifika hatası kalıcı sayılır, denenmez; ama bu yayında bir kez bağlanmış platform kopmadan sonra reddederse (eski
// oturumu henüz kapatmamış olabilir) en çok EN_COK_RED kez denenir. Yükleme yetişmediği için kapanan platform (gönderme kuyruğu doldu)
// en erken YETISMEYEN_MS sonra denenir. Bir yayında EN_COK_YETISMEYEN denemeden sonra yine yetişmezse, SADECE o anda bağlı başka bir
// platform varsa bırakılır: her deneme hattı yeniden doldurup o platformun yayınını da bozar. Bağlı başka platform yoksa korunacak yayın
// da yoktur, sınırsız denenir: ikisi aynı anda yetişmezse önce işlenen bırakılır, öbürünün sırası gelince artık bağlı başka platform
// yoktur, o denenmeyi sürdürür. Yayın sürerken öbür platformlar kapatılır, silinir, değiştirilir ya da kalıcı bırakılır ve açık
// platformlardan bağlı, bağlanan ya da yeniden denenecek olan kalmazsa, bu nedenle bırakılmış olanlar YETISMEYEN_MS sonra yeniden
// denenir (birakilaniSurdur); anahtar, adres ya da sertifika yüzünden bırakılanlar denenmez. Yetişmeme sayımı uzun süre sağlam kalınca
// silinmez; yeni yayında, platform kapatılıp açılınca ya da adresi/anahtarı değişince baştan başlar.
// Bilgisayara ve telefonlara kopunca bir, geri gelip SAGLAM_MS ayakta kalınca bir bildirim gider; aradaki denemeler sessizdir. Bu yayında
// yüklemesi yetişmemiş platformda "geri geldi" YETISMEYEN_SAGLAM_MS ayakta kalınca söylenir, o zamana kadar yeni "koptu" da söylenmez
// (dakikada bir dolan hat bildirim yağdırmaz). Yayın sürerken bırakılan platform için nedeniyle bir "yayın gitmiyor" bildirimi gider.
// Son bildirimler açılan pencereye de verilir (zil; pencere kapalıyken kopmuşsa).
// SAKLAMA: veri/coklu-yayin.json (açık mı, yerel port, hedefler: id, ad, adres, açık mı; sır yok, yedeğe girer). veri/coklu-yayin-sirlari.json
// (her hedefin yayın anahtarı ayrı + yerel anahtar; sirlar.js ile AES-256-GCM + DPAPI; HARIC: yedeğe girmez). Şifreleme yokken (Electron'suz
// açılış) platform anahtarı hiç kaydedilmez; yerel anahtar sadece bellekte durur (her açılışta yenisi).
// ESKİ KURULUM (2. adım, tek hedef: { adres } + sırda { anahtar }): açılışta listenin ilk satırı olur, şifreli anahtar çözülmeden taşınır.
// YETKİ: durum herkese (bilgisayar ve giriş yapmış telefonlar; OBS ekran sayfaları hariç) aynı anda gider. Telefona sadece her hedefin
// adı, sunucu adı, durumu ve hızı gider; adres yolu, yayın anahtarı ve yerel anahtar gitmez. Aç/kapa, hedef ekleme/değiştirme/silme
// sadece bilgisayardan (ws.yerel); "Cihazı dene" bağlantısı (ws.deneme) hiçbir şeyi değiştiremez ve gizli bilgi görmez.
// KAYIT: anahtarlar, adres ve hedef adı kayda yazılmaz (sadece olay ve hedefin sıra numarası).
// KOPYA ORTAM (YONGA_KURU=1): sadece bu bilgisayardaki (127.0.0.1) hedefe bağlanılır; gerçek platforma hiçbir şey gitmez. Deneme için
// YONGA_DENEME_CA (sadece kopya ortamda okunur) sahte platformun sertifikasını güvenilir sayar; sertifika denetimi yine açıktır.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { sirYaz, sirOku, sifrelemeVar } from "./sirlar.js";
import { T } from "./dil.js";
import { DENEME } from "./ortam.js";
import { kaynakKoy } from "./yayin-durumu.js";
import { yerelAlici, hedefGonderici, adresCoz, adresIncele, adresTemizle, adrestenAnahtarCikar, BaslangicBilgisi } from "./rtmp.js";

const TIPLER = ["cokluYayinIste", "cokluYayinAc", "cokluYayinHedef", "cokluYayinHedefAc", "cokluYayinHedefSil"];
export const DURUMLAR = ["kapali", "obsBekleniyor", "yayinGeliyor", "hedefeBagli", "hata"];
export const EN_COK_HEDEF = 10; // 10 × ~8 Mbps ≈ 80 Mbps yükleme; daha fazlası ev internetinde anlamsız
export const UYGULAMA = "yonga";
export const VARSAYILAN_PORT = 1935;
const KURU = process.env.YONGA_KURU === "1";
const ANAHTAR = /^[\x21-\x7e]{1,512}$/; // platform yayın anahtarı: görünür ASCII, boşluksuz
const AD = /^[^\p{Cc}\p{Cf}]{0,40}$/u; // hedefin kullanıcı adı (boşsa ekranda sunucu adı)
const ID = /^[0-9a-f]{12}$/;
const YEREL_HOST = /^(127(\.\d{1,3}){3}|localhost|::1)$/i;
const BEKLEMELER = [5000, 15000, 30000, 60000]; // sonra hep sonuncusu
const KALICI = new Set(["reddedildi", "anahtarReddedildi", "sertifika"]);
const EN_COK_RED = 5, SAGLAM_MS = 5000, DURULDU_MS = 60000, EN_COK_BILDIRIM = 10;
const EN_COK_YETISMEYEN = 2, YETISMEYEN_MS = 60000, YETISMEYEN_SAGLAM_MS = 300000, YETISMEDI = "sunucu.cokluYayin.hedef.yetismiyor";
const yeniId = () => crypto.randomBytes(6).toString("hex");

// Tam adresle yapıştırılan anahtarı ayırır (Z4 U-1): "rtmp://sunucu/uygulama/ANAHTAR" → adres "rtmp://sunucu/uygulama" + anahtar.
// Platformlar tek satır tam adreste anahtarı yolun son parçasına koyar; adres düz yazı (yedeğe girer), anahtar sadece şifreli saklanır.
export function anahtarAyir(adres) {
  const a = adresCoz(adres);
  if (!a) return null;
  const i = a.uygulama.lastIndexOf("/");
  if (i < 0) return { adres, anahtar: "" };
  const uygulama = a.uygulama.slice(0, i).replace(/\/+$/, ""), anahtar = a.uygulama.slice(i + 1);
  const kisa = `${a.guvenli ? "rtmps" : "rtmp"}://${new URL(adres).host}/${uygulama}`;
  if (!uygulama || !adresCoz(kisa)) return null;
  return { adres: kisa, anahtar };
}

// Zamanlamaya dayanıklı eşitlik (yerel anahtar denetimi)
function esit(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export function cokluYayinKur() {
  const oku = (d) => { const j = JSON.parse(fs.readFileSync(d, "utf8")); if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("format"); return j; };
  const ayarDosya = veriDosyasi({ dosya: path.join(VERI, "coklu-yayin.json"), eski: path.join(VERI, "coklu-yayin.eski.json"), etiket: "cokluYayin",
    oku, geriYazi: "Çoklu yayın ayarı yedekten geri yüklendi", bosYazi: "çoklu yayın kapalı başlıyor" });
  const sirDosya = veriDosyasi({ dosya: path.join(VERI, "coklu-yayin-sirlari.json"), eski: path.join(VERI, "coklu-yayin-sirlari.eski.json"), etiket: "cokluYayin",
    oku, geriYazi: "Çoklu yayın bilgileri yedek kopyadan okundu", bosYazi: "çoklu yayın bilgileri boş başlıyor" });
  const a0 = ayarDosya.veri || {};
  const ayar = {
    acik: a0.acik === true,
    port: Number.isInteger(a0.port) && a0.port >= 1024 && a0.port <= 65535 ? a0.port : VARSAYILAN_PORT,
    hedefler: [], // { id, ad, adres, acik }
  };
  if (Array.isArray(a0.hedefler)) for (const h of a0.hedefler) {
    if (ayar.hedefler.length >= EN_COK_HEDEF) break;
    if (!h || typeof h !== "object" || typeof h.id !== "string" || !ID.test(h.id) || ayar.hedefler.some((x) => x.id === h.id)) continue;
    if (typeof h.adres !== "string" || !adresCoz(h.adres)) continue;
    ayar.hedefler.push({ id: h.id, ad: typeof h.ad === "string" && AD.test(h.ad) ? h.ad : "", adres: h.adres, acik: h.acik !== false });
  }
  // Eski tek hedefli kurulum (2. adım): adres listenin ilk satırı olur (kullanıcı hiçbir şeyi yeniden girmez)
  const eskiTek = !ayar.hedefler.length && typeof a0.adres === "string" && !!adresCoz(a0.adres);
  if (eskiTek) ayar.hedefler.push({ id: yeniId(), ad: "", adres: a0.adres, acik: true });
  const eskiAlanVar = "adres" in a0;
  // Bellekte de şifreli durur; çözme sadece kullanılacağı an
  const s0 = sirDosya.veri || {};
  const sir = { yerel: typeof s0.yerel === "string" ? s0.yerel : "", hedef: {} }; // hedef: { id: şifreli anahtar }
  if (s0.hedef && typeof s0.hedef === "object" && !Array.isArray(s0.hedef))
    for (const h of ayar.hedefler) if (typeof s0.hedef[h.id] === "string" && s0.hedef[h.id]) sir.hedef[h.id] = s0.hedef[h.id];
  // Eski tek anahtar: listenin ilk satırına (şifreli hâliyle, çözülmeden). Taşıma yarıda kaldıysa (ayar yazıldı, sır yazılmadı) da ilk satıra.
  const eskiSir = typeof s0.anahtar === "string" && !!s0.anahtar;
  if (eskiSir && ayar.hedefler[0] && !sir.hedef[ayar.hedefler[0].id]) sir.hedef[ayar.hedefler[0].id] = s0.anahtar;
  let yerelGecici = ""; // şifreleme yokken yerel anahtar sadece bellekte
  const ayarYaz = () => ayarDosya.yaz({ acik: ayar.acik, port: ayar.port, hedefler: ayar.hedefler.map((h) => ({ id: h.id, ad: h.ad, adres: h.adres, acik: h.acik })) });
  const sirYazDosya = () => {
    const hedef = {};
    for (const h of ayar.hedefler) if (sir.hedef[h.id]) hedef[h.id] = sir.hedef[h.id];
    sirDosya.yaz({ ...(sir.yerel ? { yerel: sir.yerel } : {}), hedef }, false);
  };
  // Taşıma sırası: önce ayar (yeni satırın kimliği diske), sonra sır (anahtar o kimliğe). Ayar yazılamazsa sır eski hâliyle kalır.
  if (eskiTek || eskiAlanVar || eskiSir) {
    let tamam = true;
    if (eskiTek || eskiAlanVar) { try { ayarYaz(); } catch (h) { tamam = false; kayit.hata("[cokluYayin] Eski kurulum taşınamadı", h.message); } }
    if (tamam && eskiSir) { try { sirYazDosya(); } catch (h) { kayit.hata("[cokluYayin] Eski yayın anahtarı taşınamadı", h.message); } }
    if (tamam && eskiTek) kayit.bilgi("[cokluYayin] Eski tek platform kurulumu listenin ilk satırı oldu");
  }
  // Eski sürümün kaydettiği anahtarlı tam adres (Z4 U-1): anahtar adresten çıkarılır; şifreleme varsa ve ayrı anahtar yoksa şifreli alana
  // taşınır. Sıra: önce sır, sonra ayar (adres düzeltilip anahtar kaybolmasın).
  {
    let degisti = false;
    for (const h of ayar.hedefler) {
      const ayri = anahtarAyir(h.adres);
      if (!ayri || !ayri.anahtar) continue;
      if (!sir.hedef[h.id] && sifrelemeVar() && ANAHTAR.test(ayri.anahtar)) sir.hedef[h.id] = sirYaz(ayri.anahtar);
      h.adres = ayri.adres; degisti = true;
    }
    if (degisti) {
      try { sirYazDosya(); ayarYaz(); kayit.uyari("[cokluYayin] Kayıtlı adresteki yayın anahtarı adresten çıkarıldı"); }
      catch (h) { kayit.hata("[cokluYayin] Kayıtlı adres düzeltilemedi", h.message); }
    }
  }
  const coz = (v) => { if (!v) return ""; const r = sirOku(v); return r.durum === "cozuldu" ? r.deger : ""; };
  // Eski sürümün kaydettiği, yolunda bu hedefin kayıtlı anahtarını taşıyan adres (rtmps://sunucu/ANAHTAR; U 3. inceleme O1): anahtar
  // adresten çıkarılır (anahtar zaten şifreli alanda). Şifreleme yoksa anahtar çözülemez, adres olduğu gibi kalır.
  {
    let degisti = false;
    for (const h of ayar.hedefler) {
      const yeniAdres = sir.hedef[h.id] ? adrestenAnahtarCikar(h.adres, coz(sir.hedef[h.id])) : h.adres;
      if (yeniAdres && yeniAdres !== h.adres) { h.adres = yeniAdres; degisti = true; }
    }
    if (degisti) {
      try { ayarYaz(); kayit.uyari("[cokluYayin] Kayıtlı adresteki yayın anahtarı adresten çıkarıldı"); }
      catch (h) { kayit.hata("[cokluYayin] Kayıtlı adres düzeltilemedi", h.message); }
    }
  }

  function yerelAnahtar() {
    if (sifrelemeVar()) {
      const v = coz(sir.yerel);
      if (v) return v;
      const yeni = crypto.randomBytes(16).toString("hex");
      sir.yerel = sirYaz(yeni);
      try { sirYazDosya(); } catch (h) { kayit.hata("[cokluYayin] Yerel anahtar kaydedilemedi", h.message); }
      return yeni;
    }
    if (!yerelGecici) yerelGecici = crypto.randomBytes(16).toString("hex");
    return yerelGecici;
  }
  let denemeCa = null;
  if (DENEME && process.env.YONGA_DENEME_CA) { try { denemeCa = [fs.readFileSync(process.env.YONGA_DENEME_CA, "utf8")]; } catch { denemeCa = null; } }

  // ---------- çalışma durumu ----------
  // d: yerel alıcı (OBS tarafı). cal: her hedefin çalışma durumu (id → { durum, hata, gonderici, katildi, giden, gidenKbps, nesil })
  const d = { durum: "kapali", hata: "", alici: null, baslangic: new BaslangicBilgisi(), yayinda: false, gelen: 0, gelenKbps: 0, gidenKbps: 0, olcum: null };
  const cal = new Map();
  // Bir hedefin bu yayındaki kopma geçmişi: kaçıncı deneme, hiç bağlandı mı, "koptu" söylendi mi, art arda kalıcı red sayısı, yükleme kaç kez yetişmedi
  const kopmaYok = () => ({ deneme: 0, baglandi: false, soylendi: false, red: 0, yetismeyen: 0 });
  const bildirimler = []; // son bildirimler: { no, ad, anahtar, neden } (sadece bellek; yayın anahtarı ve adres yolu girmez)
  function calisma(id) {
    let c = cal.get(id);
    if (!c) { c = { durum: "bekliyor", hata: "", gonderici: null, katildi: false, giden: 0, gidenKbps: 0, nesil: 0, kopma: kopmaYok() }; cal.set(id, c); }
    return c;
  }
  const hedefNo = (h) => ayar.hedefler.indexOf(h) + 1; // kayıt için (ad ve adres kayda yazılmaz)

  // ---------- durum mesajı ----------
  const alabilir = (w) => w.yetkili && w.rol !== "ekran";
  const bilgisayar = (w) => !!w.yerel && !w.deneme;
  function durumMesaji(ws) {
    const pc = bilgisayar(ws);
    const m = { tip: "cokluYayin", acik: ayar.acik, durum: d.durum, hata: d.hata ? T(ws, d.hata) : "",
      hedefVar: ayar.hedefler.some((h) => h.acik && !!sir.hedef[h.id]), enCok: EN_COK_HEDEF,
      gelenKbps: d.gelenKbps, gidenKbps: d.gidenKbps, sifreleme: sifrelemeVar(),
      hedefler: ayar.hedefler.map((h) => {
        const a = adresCoz(h.adres), c = cal.get(h.id), calisir = ayar.acik && h.acik;
        const x = { id: h.id, ad: h.ad, sunucu: a ? a.host : "", guvenli: !!(a && a.guvenli), acik: h.acik,
          durum: calisir ? (c ? c.durum : "bekliyor") : "kapali", hata: calisir && c && c.hata ? T(ws, c.hata) : "", gidenKbps: calisir && c ? c.gidenKbps : 0 };
        if (pc) Object.assign(x, { adres: h.adres, anahtarVar: !!sir.hedef[h.id] });
        return x;
      }) };
    if (pc) Object.assign(m, { obsSunucu: `rtmp://127.0.0.1:${ayar.port}/${UYGULAMA}`, obsAnahtar: ayar.acik ? yerelAnahtar() : "" });
    return m;
  }
  function herkeseGonder() { for (const w of wss.clients) if (alabilir(w)) gonder(w, durumMesaji(w)); }
  function durumKoy(dd, hata = "") {
    if (!DURUMLAR.includes(dd)) dd = "hata";
    if (d.durum === dd && d.hata === hata) return;
    d.durum = dd; d.hata = hata;
    herkeseGonder();
  }
  // Hedeflerden biri değişti: yayın sürüyorsa genel durum (en az biri bağlıysa "platforma bağlı") yenilenir, herkese gider
  function yenile() {
    birakilaniSurdur();
    if (d.yayinda && d.alici) { d.durum = [...cal.values()].some((c) => c.durum === "bagli") ? "hedefeBagli" : "yayinGeliyor"; d.hata = ""; }
    herkeseGonder();
  }

  // ---------- bildirim ----------
  const bildirimMesaji = (w, b, gecmis) => ({ tip: "cokluYayinBildirim", no: b.no, gecmis, metin: T(w, b.anahtar, { ad: b.ad, neden: b.neden ? T(w, b.neden) : "" }) });
  function bildir(h, ne, neden = "") {
    const a = adresCoz(h.adres), son = bildirimler[bildirimler.length - 1];
    const b = { no: Math.max(Date.now(), son ? son.no + 1 : 0), ad: h.ad || (a ? a.host : ""), anahtar: "sunucu.cokluYayin.bildirim." + ne, neden };
    bildirimler.push(b); if (bildirimler.length > EN_COK_BILDIRIM) bildirimler.shift();
    for (const w of wss.clients) if (alabilir(w) && !w.deneme) gonder(w, bildirimMesaji(w, b, false));
  }

  // ---------- hız ölçümü (saniyede bir; değişirse herkese) ----------
  function olcumBaslat() {
    if (d.olcum) return;
    d.olcum = setInterval(korumali("cokluYayin", () => {
      let degisti = false, toplam = 0;
      const g = Math.round(d.gelen * 8 / 1000); d.gelen = 0;
      if (g !== d.gelenKbps) { d.gelenKbps = g; degisti = true; }
      for (const c of cal.values()) {
        const k = Math.round(c.giden * 8 / 1000); c.giden = 0; toplam += k;
        if (k !== c.gidenKbps) { c.gidenKbps = k; degisti = true; }
      }
      if (toplam !== d.gidenKbps) { d.gidenKbps = toplam; degisti = true; }
      if (degisti) herkeseGonder();
    }), 1000);
    d.olcum.unref();
  }
  function olcumDurdur() {
    clearInterval(d.olcum); d.olcum = null; d.gelen = 0; d.gelenKbps = 0; d.gidenKbps = 0;
    for (const c of cal.values()) { c.giden = 0; c.gidenKbps = 0; }
  }

  // ---------- hedefler ----------
  function hedefKapat(id) {
    const c = cal.get(id); if (!c) return;
    c.nesil++; clearTimeout(c.zaman); c.zaman = null;
    const g = c.gonderici; c.gonderici = null; c.katildi = false; c.giden = 0; c.gidenKbps = 0;
    if (g) g.kapat();
  }
  function hedefBekle(id) { hedefKapat(id); const c = calisma(id); c.durum = "bekliyor"; c.hata = ""; }
  function gonder1(c, m, sifir) { if (c.gonderici && c.gonderici.gonder(m, sifir)) c.giden += m.yuk.length; }
  function baslangicGonder(c) {
    const b = d.baslangic;
    for (const m of [b.veri, b.ses, b.goruntu]) if (m) gonder1(c, m, true);
    for (const m of b.grup) gonder1(c, m, false);
    c.katildi = true;
  }
  // Tek hedefe bağlanır (öbürlerine dokunmaz). Döner: bağlanmaya başladı mı
  function hedefAc(h, yeniden = false) {
    hedefKapat(h.id); // aynı OBS bağlantısından ikinci publish ya da hedef değişti: eski bağlantı açık kalmaz (Z4 U-3)
    const c = calisma(h.id);
    if (!yeniden) c.kopma = kopmaYok();
    const a = adresCoz(h.adres), anahtar = coz(sir.hedef[h.id]);
    if (!a || !anahtar) { c.durum = "hata"; c.hata = "sunucu.cokluYayin.hedefEksik"; return false; }
    if (KURU && !YEREL_HOST.test(a.host)) { c.durum = "hata"; c.hata = "sunucu.cokluYayin.kopyaOrtam"; return false; }
    const nesil = ++c.nesil;
    if (!yeniden) { c.durum = "baglaniyor"; c.hata = ""; } // yeniden denerken ekranda "yeniden bağlanıyor" ve nedeni durur
    c.katildi = false;
    c.gonderici = hedefGonderici({ adres: a, anahtar, ca: denemeCa, durum: korumali("cokluYayin", (dd, kod) => {
      if (nesil !== c.nesil || cal.get(h.id) !== c) return;
      if (dd === "bagli") {
        kayit.bilgi(`[cokluYayin] Hedefe bağlandı (${hedefNo(h)}. platform), yayın aktarılıyor`);
        c.durum = "bagli"; c.hata = ""; c.kopma.baglandi = true;
        // Ayakta kaldıysa "geri geldi" söylenir (yetişmemiş platformda çok daha geç); uzun süre sağlamsa bekleme baştan başlar
        const sonra = (is, ms) => { c.zaman = setTimeout(korumali("cokluYayin", is), ms); c.zaman.unref(); };
        const geriGeldi = () => { if (c.kopma.soylendi) { c.kopma.soylendi = false; bildir(h, "geriGeldi"); } };
        const yetismemis = c.kopma.yetismeyen > 0;
        sonra(() => {
          if (!yetismemis) geriGeldi();
          sonra(() => { c.kopma.deneme = 0; c.kopma.red = 0; if (yetismemis) sonra(geriGeldi, YETISMEYEN_SAGLAM_MS - SAGLAM_MS - DURULDU_MS); }, DURULDU_MS);
        }, SAGLAM_MS);
        if (d.baslangic.hazir) baslangicGonder(c); // anahtar kare yoksa bir sonrakini bekler
        return yenile();
      }
      // "kapandi" burada platformun kapatmasıdır (bizim kapatmamızda nesil değişir, buraya gelmez)
      if (dd === "hata" || dd === "kapandi") return koptu(h, c, kod || "");
    }) });
    return true;
  }
  function koptu(h, c, kod) {
    const k = c.kopma;
    hedefKapat(h.id);
    c.hata = "sunucu.cokluYayin.hedef." + (/^[a-zA-Z]{2,24}$/.test(kod) ? kod : "baglanamadi");
    const yetismedi = kod === "yetismiyor";
    const baskaBagli = () => [...cal].some(([id, o]) => id !== h.id && o.durum === "bagli");
    const birak = yetismedi ? ++k.yetismeyen > EN_COK_YETISMEYEN && baskaBagli() : KALICI.has(kod) && (!k.baglandi || ++k.red >= EN_COK_RED);
    if (birak) {
      kayit.uyari(`[cokluYayin] Platforma yayın gitmiyor, yeniden denenmeyecek (${hedefNo(h)}. platform)`, kod);
      c.durum = "hata"; k.soylendi = false;
      bildir(h, "durdu", c.hata);
      return yenile();
    }
    const sira = BEKLEMELER[Math.min(k.deneme++, BEKLEMELER.length - 1)], ms = yetismedi ? Math.max(sira, YETISMEYEN_MS) : sira;
    sonraDene(h, c, ms);
    if (!k.soylendi) {
      k.soylendi = true;
      kayit.uyari(`[cokluYayin] Hedef bağlantısı kurulamadı ya da koptu, yeniden denenecek (${hedefNo(h)}. platform)`, kod);
      bildir(h, "koptu");
    }
    yenile();
  }
  function sonraDene(h, c, ms) {
    c.durum = "yenidenBaglaniyor";
    c.zaman = setTimeout(korumali("cokluYayin", () => { // yayın bitince, hedef kapatılınca ya da silinince hedefKapat bu zamanlayıcıyı siler
      if (hedefAc(h, true)) return;
      bildir(h, "durdu", c.hata); yenile();
    }), ms);
    c.zaman.unref();
  }
  // Yetişmediği için bırakılan platform, korunacak başka yayın kalmayınca yeniden denenir (yenile her durum değişikliğinde çağırır)
  function birakilaniSurdur() {
    const acik = d.yayinda && d.alici ? ayar.hedefler.filter((h) => h.acik) : [];
    if (acik.some((h) => ["bagli", "baglaniyor", "yenidenBaglaniyor"].includes(calisma(h.id).durum))) return;
    for (const h of acik) {
      const c = calisma(h.id);
      if (c.durum !== "hata" || c.hata !== YETISMEDI) continue;
      kayit.bilgi(`[cokluYayin] Bağlı başka platform kalmadı, bırakılan platform yeniden denenecek (${hedefNo(h)}. platform)`);
      c.kopma.soylendi = true; // gitmediği zaten söylendi: yeni "koptu" yok, ayakta kalınca "geri geldi" söylenir
      sonraDene(h, c, YETISMEYEN_MS);
    }
  }
  function hepsiniKapat() { for (const h of ayar.hedefler) hedefBekle(h.id); }

  // ---------- yerel alıcı ----------
  function aliciKapat() {
    d.yayinda = false;
    hepsiniKapat(); olcumDurdur();
    d.baslangic.temizle();
    if (d.alici) { d.alici.kapat(); d.alici = null; }
  }
  function aliciAc() {
    aliciKapat();
    if (!ayar.acik) return durumKoy("kapali");
    const yerel = yerelAnahtar();
    const alici = yerelAlici({ host: "127.0.0.1", port: ayar.port, uygulama: UYGULAMA,
      anahtarDogru: (ad) => esit(ad, yerel),
      yayinBasladi: () => {
        d.baslangic.temizle();
        const acik = ayar.hedefler.filter((h) => h.acik);
        let biri = false;
        for (const h of acik) if (hedefAc(h)) biri = true;
        if (!biri) { // açık ve kullanılabilir hedef yoksa OBS'in yayını kabul edilmez (OBS "bağlanamadı" der; boşa yayın sanılmaz)
          d.durum = "hata"; d.hata = acik.length ? calisma(acik[0].id).hata : "sunucu.cokluYayin.hedefEksik";
          herkeseGonder(); return false;
        }
        kayit.bilgi(`[cokluYayin] OBS yayını geldi (${acik.length} platform)`);
        d.yayinda = true;
        yenile();
        olcumBaslat();
        return true;
      },
      mesaj: (m) => {
        d.gelen += m.yuk.length;
        d.baslangic.ekle(m);
        for (const c of cal.values()) {
          if (!c.gonderici || !c.gonderici.bagli()) continue;
          if (!c.katildi) { if (d.baslangic.hazir) baslangicGonder(c); continue; } // sonradan bağlanan: başlangıç bilgisi + anahtar kareden
          gonder1(c, m, false);
        }
      },
      yayinBitti: (neden) => {
        kayit.bilgi("[cokluYayin] OBS yayını bitti", neden);
        d.yayinda = false;
        // Bağlı/bağlanan hedefler beklemeye döner; hata veren hedefin nedeni bir sonraki yayına kadar görünür kalır
        for (const h of ayar.hedefler) { const c = cal.get(h.id); hedefKapat(h.id); if (c && c.durum !== "hata") { c.durum = "bekliyor"; c.hata = ""; } }
        olcumDurdur(); d.baslangic.temizle();
        if (d.alici === alici) { d.durum = "obsBekleniyor"; d.hata = ""; }
        herkeseGonder();
      },
      uyari: (kod) => { if (kod === "anahtar") kayit.uyari("[cokluYayin] Yanlış yerel anahtarla yayın denendi, reddedildi"); },
    });
    d.alici = alici;
    alici.hazir.then(korumali("cokluYayin", () => { if (d.alici === alici) durumKoy("obsBekleniyor"); }),
      korumali("cokluYayin", (h) => {
        if (d.alici !== alici) return;
        d.alici = null;
        kayit.hata("[cokluYayin] Yerel alıcı açılamadı", h && h.code);
        durumKoy("hata", h && h.code === "EADDRINUSE" ? "sunucu.cokluYayin.portDolu" : "sunucu.cokluYayin.acilamadi");
      }));
  }

  // Bir hedef değişti/açıldı: OBS yayını sürüyorsa o hedef bağlanır (anahtar kareden katılır), öbürleri sürer; sürmüyorsa bekler
  function hedefYenile(h) {
    if (d.yayinda && d.alici && ayar.acik && h.acik) hedefAc(h);
    else hedefBekle(h.id);
    yenile();
  }

  // ---------- mesajlar ----------
  // Hatada alan: ekranda sözün hangi kutunun altına yazılacağı (adres / anahtar / ad); yoksa bildirim balonu
  const ALAN = [[/\.adres\.|adresAnahtarIki|kopyaOrtam/, "adres"], [/anahtarGecersiz|anahtarGerekli|sifrelemeYok/, "anahtar"], [/adGecersiz/, "ad"]];
  function sonuc(ws, m, ok, hataAnahtari, ek) {
    const alan = ok ? undefined : (ALAN.find(([r]) => r.test(hataAnahtari)) || [])[1];
    gonder(ws, { tip: "cokluYayinSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok,
      ...(ok ? ek || {} : { hata: T(ws, hataAnahtari, ek), ...(alan ? { alan } : {}) }) });
  }
  const bul = (id) => (typeof id === "string" && ID.test(id) ? ayar.hedefler.find((h) => h.id === id) || null : null);
  function mesaj(ws, m) {
    if (!alabilir(ws)) return;
    if (m.tip === "cokluYayinIste") return gonder(ws, durumMesaji(ws));
    if (!bilgisayar(ws)) {
      if (!ws.cokluYayinRedYazildi) { ws.cokluYayinRedYazildi = true; kayit.uyari("[cokluYayin] Telefondan gelen değiştirme isteği reddedildi (sadece bilgisayardan)", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`); }
      return sonuc(ws, m, false, "sunucu.cokluYayin.sadeceBilgisayar");
    }
    if (m.tip === "cokluYayinAc") {
      if (typeof m.acik !== "boolean") return sonuc(ws, m, false, "sunucu.cokluYayin.bozukIstek");
      if (ayar.acik !== m.acik) {
        ayar.acik = m.acik;
        try { ayarYaz(); } catch (h) { kayit.hata("[cokluYayin] Ayar kaydedilemedi", h.message); }
        kayit.bilgi(`[cokluYayin] ${ayar.acik ? "açıldı" : "kapatıldı"}`);
        aliciAc();
      }
      sonuc(ws, m, true); return herkeseGonder();
    }
    if (m.tip === "cokluYayinHedef") {
      // id yoksa yeni hedef, varsa o hedefin değiştirilmesi. Her hedef, kimden gelirse gelsin aynı adres doğrulamasından geçer.
      const yeni = m.id === undefined || m.id === null || m.id === "";
      const h = yeni ? null : bul(m.id);
      if (!yeni && !h) return sonuc(ws, m, false, "sunucu.cokluYayin.hedefYok");
      if (yeni && ayar.hedefler.length >= EN_COK_HEDEF) return sonuc(ws, m, false, "sunucu.cokluYayin.enCok", { sayi: EN_COK_HEDEF });
      if (m.ad !== undefined && (typeof m.ad !== "string" || !AD.test(m.ad.trim()))) return sonuc(ws, m, false, "sunucu.cokluYayin.adGecersiz");
      const ad = typeof m.ad === "string" ? m.ad.trim() : h ? h.ad : "";
      const temiz = adresTemizle(m.adres);
      const inc = adresIncele(temiz);
      if (!inc.a) return sonuc(ws, m, false, "sunucu.cokluYayin.adres." + inc.neden);
      let yeniAnahtar = "";
      const alan = m.anahtar !== undefined && m.anahtar !== "";
      if (alan && (typeof m.anahtar !== "string" || !ANAHTAR.test(m.anahtar.trim()))) return sonuc(ws, m, false, "sunucu.cokluYayin.anahtarGecersiz");
      // O1: yolda anahtar kutusundaki (kutu boşsa bu hedefin kayıtlı) anahtara eşit bölüm varsa adresten çıkarılır; anahtar düz yazı kalmaz
      const temiz2 = adrestenAnahtarCikar(temiz, alan ? m.anahtar.trim() : h && sir.hedef[h.id] ? coz(sir.hedef[h.id]) : "");
      const ayri = temiz2 ? anahtarAyir(temiz2) : null;
      if (!ayri) return sonuc(ws, m, false, "sunucu.cokluYayin.adres.yol");
      const adres = ayri.adres;
      if (KURU && !YEREL_HOST.test(adresCoz(adres).host)) return sonuc(ws, m, false, "sunucu.cokluYayin.kopyaOrtam");
      if (ayri.anahtar) { // anahtar adresin içinde geldi: ayrı alana da yazıldıysa hangisi belli değil, kabul edilmez
        if (alan || !ANAHTAR.test(ayri.anahtar)) return sonuc(ws, m, false, "sunucu.cokluYayin.adresAnahtarIki");
        yeniAnahtar = ayri.anahtar;
      } else if (alan) yeniAnahtar = m.anahtar.trim();
      if (yeniAnahtar && !sifrelemeVar()) return sonuc(ws, m, false, "sunucu.cokluYayin.sifrelemeYok"); // düz yazı olarak hiç kaydedilmez
      // Şifreleme varken anahtarsız platform kaydedilmez (arayüzle aynı kural): anahtar sadece adrese yazıldıysa (tek parçalı yol, ayırt
      // edilemez) düz yazı olarak diske düşmez (O1). Şifreleme yokken (Electron'suz açılış) anahtar hiç saklanamaz; adresle eklenir.
      if (sifrelemeVar() && !yeniAnahtar && !(h && sir.hedef[h.id])) return sonuc(ws, m, false, "sunucu.cokluYayin.anahtarGerekli");
      // Sunucu adı değişip (Z4 U-5) ya da şifreli adresten şifresize inilip (K2) yeni anahtar girilmediyse kayıtlı anahtar silinir:
      // eski platformun anahtarı yeni sunucuya ya da şifresiz bağlantıyla gitmez; kullanıcıdan yeniden girmesi istenir
      const eski = h ? adresCoz(h.adres) : null, yeniA = adresCoz(adres);
      const eskiSilindi = !!h && !yeniAnahtar && !!sir.hedef[h.id] && (!eski || eski.host.toLowerCase() !== yeniA.host.toLowerCase() || (eski.guvenli && !yeniA.guvenli));
      const once = h ? { ...h } : null, onceSir = h ? sir.hedef[h.id] : undefined;
      const hedef = h || { id: yeniId(), ad, adres, acik: true };
      hedef.ad = ad; hedef.adres = adres;
      if (yeniAnahtar) sir.hedef[hedef.id] = sirYaz(yeniAnahtar); else if (eskiSilindi) delete sir.hedef[hedef.id];
      if (!h) ayar.hedefler.push(hedef);
      try {
        // Yeni hedefte önce anahtar (sır), sonra ayar: ayar yazılamazsa sırdaki kimliksiz anahtar bir sonraki yazışta düşer
        if (yeniAnahtar || eskiSilindi) sirYazDosya();
        ayarYaz();
      } catch (hh) {
        if (!h) { ayar.hedefler.pop(); delete sir.hedef[hedef.id]; } else { Object.assign(h, once); if (onceSir) sir.hedef[h.id] = onceSir; else delete sir.hedef[h.id]; }
        kayit.hata("[cokluYayin] Hedef kaydedilemedi", hh.message); return sonuc(ws, m, false, "sunucu.cokluYayin.kaydedilemedi");
      }
      kayit.bilgi(`[cokluYayin] ${h ? "Hedef değiştirildi" : "Hedef eklendi"} (${hedefNo(hedef)}. platform)${yeniAnahtar ? " (anahtar şifreli)" : eskiSilindi ? " (sunucu değişti, eski anahtar silindi)" : ""}`); // adres, ad ve anahtar kayda yazılmaz
      // Sadece adı değiştiyse bağlantıya dokunulmaz; adres ya da anahtar değiştiyse o hedef yeniden bağlanır (öbürleri sürer)
      if (!once || once.adres !== adres || yeniAnahtar || eskiSilindi) hedefYenile(hedef); else herkeseGonder();
      return sonuc(ws, m, true, "", { id: hedef.id, ...(eskiSilindi ? { uyari: T(ws, "sunucu.cokluYayin.anahtarYeniden") } : {}) });
    }
    if (m.tip === "cokluYayinHedefAc") {
      const h = bul(m.id);
      if (!h) return sonuc(ws, m, false, "sunucu.cokluYayin.hedefYok");
      if (typeof m.acik !== "boolean") return sonuc(ws, m, false, "sunucu.cokluYayin.bozukIstek");
      if (h.acik !== m.acik) {
        h.acik = m.acik;
        try { ayarYaz(); } catch (hh) { h.acik = !m.acik; kayit.hata("[cokluYayin] Ayar kaydedilemedi", hh.message); return sonuc(ws, m, false, "sunucu.cokluYayin.kaydedilemedi"); }
        kayit.bilgi(`[cokluYayin] ${hedefNo(h)}. platform ${h.acik ? "açıldı" : "kapatıldı"}`);
        hedefYenile(h);
      }
      return sonuc(ws, m, true);
    }
    if (m.tip === "cokluYayinHedefSil") {
      const h = bul(m.id);
      if (!h) return sonuc(ws, m, false, "sunucu.cokluYayin.hedefYok");
      const no = hedefNo(h), i = ayar.hedefler.indexOf(h), onceSir = sir.hedef[h.id];
      ayar.hedefler.splice(i, 1); delete sir.hedef[h.id];
      // Önce ayar (satır gider), sonra sır (anahtar gider); sır yazılamazsa kimliksiz anahtar bir sonraki yazışta düşer
      try { ayarYaz(); } catch (hh) { ayar.hedefler.splice(i, 0, h); if (onceSir) sir.hedef[h.id] = onceSir; kayit.hata("[cokluYayin] Hedef silinemedi", hh.message); return sonuc(ws, m, false, "sunucu.cokluYayin.kaydedilemedi"); }
      try { sirYazDosya(); } catch (hh) { kayit.hata("[cokluYayin] Silinen hedefin anahtarı dosyadan silinemedi", hh.message); }
      hedefKapat(h.id); cal.delete(h.id);
      kayit.bilgi(`[cokluYayin] ${no}. platform silindi`);
      yenile();
      return sonuc(ws, m, true);
    }
  }
  function cihazGirdi(ws) {
    if (!alabilir(ws)) return;
    gonder(ws, durumMesaji(ws));
    if (bilgisayar(ws)) for (const b of bildirimler) gonder(ws, bildirimMesaji(ws, b, true));
  }

  kaynakKoy("coklu", () => d.yayinda);
  if (ayar.acik) aliciAc();
  return { TIPLER, mesaj, cihazGirdi };
}
