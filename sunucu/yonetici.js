// Yönetici cihaz ve cihaz kilidinin sunucu tarafı (MAKRO-PLAN 3.2d "Yönetici cihaz", bölüm 9 madde 2'nin "bu cihaz sadece
// şu sayfayı göstersin" kısmı).
//
// Nerede ne durur (yeni dosya yok; eski kurulumlar dönüşümsüz açılır):
//  - Yöneticiler: ortak ayarda V.cihazGruplari[].yoneticiler = [cihaz kimliği]. Bilgisayar yazar (Düzenleyici → Cihazlar → grup).
//  - Kilit ve görev: V.cihazlar[].acilis ("sayfa:<id>" | "bolum:<ad>"), .kilit, .sayfalar (bilgisayarın verdiği; anlamı değişmedi),
//    yeni .yoneticiKilit (yöneticinin kilitlediği panelin kimliği; bilgisayarın kilidinin içinde kalır, önce gelir) ve
//    .yoneticiGizli (yöneticinin o cihazda gizlediği paneller). Yönetici sadece kendi verdiği kilidi açar.
//  - Ortak ayarı eşleşmiş her cihaz yazabildiği için (komutlar.js ayarlarKaydet) bu alanlar telefondan gelen kayıtta KORUNUR
//    (korunanlariKoru): telefon kendi kilidini açamaz, kendini yönetici yapamaz, kendi kaydını silip kilitten çıkamaz.
//    Bu alanları sadece bilgisayar (ws.yerel) ve bu dosyadaki yönetici işlemleri değiştirir.
//
// Güvenlik denetimleri (hepsi sunucunun kendi kaydına bakar; telefonun söylediğine güvenilmez):
//  - yoneticiIslem / yoneticiListe: sadece ws.yerel ya da ws.sifreli (sifreliMi)
//  - her istekte: gönderen cihaz, hedef cihazın bulunduğu grupta yönetici mi (yetkiDenetle); hedef eşleşmiş cihaz listesinde ve
//    grupta mı; panel kimliği ortak ayarda ve hedefin görebileceği paneller arasında mı
//  - istek sıklığı sınırı (siklikAsildi); reddedilen istekler ve her yönetici işlemi kayda yazılır (cihaz adları, işlem, panel adı;
//    pencere başlığı vb. yok; zamanı kayit.js koyar)
//  - kilitli cihazın panel/makro tetikleri kilitli panelle sınırlanır (kilitDenetle; komutlar.js isle'nin başında çağrılır)
import { kayit } from "./kayit.js";
import { ortakAl } from "./ayarlar.js";
import { wss, gonder, ortakYayinla } from "./yayin.js";
import { kilitliRolMu, tanimYazabilir, OBS_TANIM_KOMUTLARI, gorunumDogrula, cihazGorunumu, bolumGorunur, mesajBolumu } from "./roller.js";
import { T } from "./dil.js";

// Telefonun "şu an buradayım" bildiriminde kabul edilen bölümler (arayuz/js/ortak.js bölüm adları)
const BOLUMLER = ["deck", "makro", "ekran", "obs", "mikser", "sohbet", "ayar"];
// Bir cihazın kilitlenebileceği bölümler (arayüzdeki cihazGorevi ile aynı liste)
const KILIT_BOLUMLERI = ["obs", "ekran", "mikser", "sohbet", "ayar"];
// Telefondan gelen ortak ayar kaydında değiştirilemeyen cihaz alanları
// (goster, bolumler: "Bu cihaz ne göstersin", roller.js; sadece gorunumYaz değiştirir)
const KORUNAN_CIHAZ_ALANLARI = ["acilis", "kilit", "sayfalar", "yoneticiKilit", "yoneticiGizli", "goster", "bolumler"];
const ISLEMLER = ["ac", "kilitle", "kilitAc", "gizle", "goster", "mod"];
const ISLEM_ADI = { ac: "paneli açtı", kilitle: "panele kilitledi", kilitAc: "kilidi açtı", gizle: "paneli gizledi", goster: "paneli gösterdi", mod: "modu değiştirdi" }; // dil-tr
// Sıklık: yönetici isteği 10 sn'de en çok 20; panel bildirimi 5 sn'de en çok 15 (fazlası yok sayılır)
const SIKLIK_ISLEM = { pencere: 10000, enCok: 20 };
const SIKLIK_DURUM = { pencere: 5000, enCok: 15 };
const SIKLIK_LISTE = { pencere: 5000, enCok: 10 };

// Kilitli cihazdaki tetikler: komut türü → bu komutu üreten düğme görevleri (arayuz/js/ayar-menusu.js calistir).
// hedef: true ise komuttaki hedef düğmenin hedefiyle aynı olmalı; kimlik (hedefUuid) de gönderilmişse o da düğmeninkiyle aynı (DT E1:
// OBS önce kimliğe bakar; ad aynı kimlik başka olunca başka sahneye/sese gidiyordu). Mola ve Tam ekran düğmesinin argümanları
// (sahne, sesler, kaynak) da düğmenin kaydıyla karşılaştırılır (kilitDenetle molaModu / tamEkran).
const KOMUT_GOREV = {
  sahne: { gorev: ["sahne"], hedef: true }, ses: { gorev: ["ses"], hedef: true }, sahneSes: { gorev: ["sahneSes"], hedef: true },
  kaynak: { gorev: ["kaynak"], hedef: true }, kisayol: { gorev: ["kisayol"], hedef: true }, filtre: { gorev: ["filtre"], hedef: true },
  gecis: { gorev: ["gecis"], hedef: true }, yayin: { gorev: ["yayin"] }, kayit: { gorev: ["kayit"] }, replay: { gorev: ["replay"] },
  sanalKamera: { gorev: ["sanalKamera"] }, studyo: { gorev: ["studyo"] }, ekranGoruntusu: { gorev: ["ekranGoruntusu"] },
  molaUzat: { gorev: ["molaUzat"] }, molaKisalt: { gorev: ["molaKisalt"] },
  bantGoster: { gorev: ["bantGoster"] }, kayanBant: { gorev: ["kayanBant"] }, kesIsareti: { gorev: ["kesIsareti"] },
  kurguIsareti: { gorev: ["kurguIsareti"] }, fotoAl: { gorev: ["fotoAl"] }, klipAl: { gorev: ["klipAl"] },
};
// Bilgisayarda iş yapan tetikler (tuş, program, fare…): kilitli cihazda sadece kilitli paneldeki düğmeden
const KONTROL_GOREV = ["tekerlek", "kaydirici", "dokunmatik"];
const SAYAC_GOREV = ["sayac", "sayacArti", "sayacEksi", "sayacSifirla"]; // "sayac": tek düğme (artır, azalt, sıfırla üçü de)
const LISTE_GOREV = ["gorevListesi", "gorevTamam"]; // yayın listesi: Görevler düğmesi ve "Görev tamamlandı" düğmesi
const BANT_GOREV = ["bilgiBandi"]; // bilgi bandı (O10b): göster / gizle
// Bir bölüme kilitli cihaz (karar 14.12): o bölümün ekranından giden tetikler ve okumalar (arayuz/js/obs.js, ekranlar.js).
// Listede olmayan komut (yayın, kısayol, ses ayarı, başka bölümün işi) reddedilir; tanım işleri zaten hiç geçmez.
const BOLUM_KOMUTLARI_KILITLI = { obs: ["sahne", "ogeGoster", "sahneGoruntu", "kaynakListesi"], ekran: ["ekranAyar", "kayanBant"] };
// Her zaman serbest: sadece durdurur
const HEP_SERBEST = ["makroHepsiniDurdur", "sesDurdur"];
// kilitDenetle'nin baktığı mesaj tipleri: bilgisayarda ya da OBS'te bir şey DEĞİŞTİREN ve şifreli bağlantıya açık olan her tip.
// Sahne şablonu işleri tanım yazmadır ama OBS'e sahne de kurar: OBS_TANIM_KOMUTLARI gibi kilitli cihaza kapalı (KU 3).
// Geri kalanlar ya sadece okur (durum istekleri, panel bildirimi) ya da zaten bilgisayar/Sahip ister (tanım kayıtları; Kilitli
// cihaz hiçbirini geçemez). Yeni bir "şifreli yeter" tetik tipi eklenirse buraya da eklenir (E2 taraması; araclar/saldiri-denemesi.mjs 22).
const KILIT_MESAJLARI = new Set(["komut", "kontrol", "dokunmatik", "klavye", "modSec", "pencereIslem", "gecisListesi", "gecisSec", "gecisPencere",
  "mikserSes", "mikserSessiz", "yoneticiIslem", "sahneOlustur", "sahneSablonKaydet", "sahneSablonSil"]);

function kimlikGecerli(x) { return typeof x === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(x); }
function kisa(x) { return String(x == null ? "" : x).replace(/[\r\n\t]/g, " ").slice(0, 40); }

export function yoneticiKur({ P, obs }) {
  const V = () => ortakAl().V || {};
  const sifreliMi = (ws) => ws.yerel || ws.sifreli;

  // ---------- Ortak ayardan okuma (sunucunun kendi kaydı) ----------
  function gruplar(v) { return Array.isArray(v.cihazGruplari) ? v.cihazGruplari.filter((g) => g && typeof g === "object" && kimlikGecerli(g.id)) : []; }
  function liste(x) { return Array.isArray(x) ? x.filter(kimlikGecerli) : []; }
  function cihazKaydi(v, id) { return (Array.isArray(v.cihazlar) ? v.cihazlar : []).find((c) => c && c.id === id) || null; }
  function sayfalar(v) { return Array.isArray(v.sayfalar) ? v.sayfalar.filter((p) => p && kimlikGecerli(p.id)) : []; }
  function sayfaBul(v, id) { return sayfalar(v).find((p) => p.id === id) || null; }
  // Eşleşmiş cihazlar (cihazlar.json): hedef her zaman bu listede olmalı
  function eslesmisler() {
    try { return new Map(P.baglanti.cihazListesi().liste.map((c) => [c.id, c])); } catch { return new Map(); }
  }
  function cihazAdi(v, id, es) { const c = cihazKaydi(v, id); return kisa((c && c.ad) || (es && es.get(id) && es.get(id).ad) || "Cihaz"); }
  // Bilgisayarın atadığı sayfalar (cihazın kendisi + grupları), ortak ayardaki sırayla; arayuz/js/cihazlar.js cihazSayfaListesi ile aynı
  function atanmisSayfalar(v, c) {
    if (!c) return [];
    const hepsi = new Set(liste(c.sayfalar));
    for (const g of gruplar(v)) if (liste(g.cihazlar).includes(c.id)) for (const s of liste(g.sayfalar)) hepsi.add(s);
    return sayfalar(v).map((p) => p.id).filter((id) => hepsi.has(id));
  }
  function acilisSayfasi(v, c) {
    const p = String((c && c.acilis) || "").split(":");
    return p[0] === "sayfa" && sayfaBul(v, p[1]) ? p[1] : "";
  }
  // Bilgisayarın verdiği kilit: null (serbest) ya da { bolum, sayfalar } – sayfalar boşsa bir bölüme kilitli.
  // arayuz/js/ortak.js cihazGorevi ile aynı kural: atanmış sayfa varsa cihaz sadece onları gösterir (kilitli sayılır).
  function bilgisayarKilidi(v, c) {
    if (!c) return null;
    const atanmis = atanmisSayfalar(v, c);
    if (atanmis.length) return { bolum: "deck", sayfalar: atanmis };
    if (!c.kilit) return null;
    const acilis = acilisSayfasi(v, c);
    if (acilis) return { bolum: "deck", sayfalar: [acilis] };
    const p = String(c.acilis || "").split(":");
    if (p[0] === "bolum" && KILIT_BOLUMLERI.includes(p[1])) return { bolum: p[1], sayfalar: [] };
    return null;
  }
  // Cihazın geçerli kilidi: yönetici kilidi (bilgisayarın kilidinin içindeyse) önce gelir, yoksa bilgisayarınki.
  // arayuz/js/ortak.js cihazGorevi ile aynı kural.
  function kilitBilgisi(v, id) {
    const c = cihazKaydi(v, id); if (!c) return null;
    const pc = bilgisayarKilidi(v, c), yk = kimlikGecerli(c.yoneticiKilit) && sayfaBul(v, c.yoneticiKilit) ? c.yoneticiKilit : "";
    if (yk && (!pc || pc.sayfalar.includes(yk))) return { bolum: "deck", sayfalar: [yk], yonetici: true };
    return pc;
  }
  // Yöneticinin bu cihaz için seçebileceği paneller: bilgisayar kilitlediyse ya da sayfa atadıysa onların içinden (bir bölüme
  // kilitliyse hiçbiri), yoksa genelde gizlenmemiş bütün paneller
  function izinliPaneller(v, id) {
    const pc = bilgisayarKilidi(v, cihazKaydi(v, id));
    return pc ? pc.sayfalar : sayfalar(v).filter((p) => !p.gizli).map((p) => p.id);
  }
  function yonetimGruplari(v, ws) {
    if (ws.yerel) return gruplar(v);
    return gruplar(v).filter((g) => liste(g.yoneticiler).includes(ws.cihaz.id));
  }

  // ---------- Sıklık ve kayıt ----------
  function siklikAsildi(ws, ad, s) {
    const simdi = Date.now(); ws.ySiklik = ws.ySiklik || {};
    const k = ws.ySiklik[ad] && simdi - ws.ySiklik[ad].t < s.pencere ? ws.ySiklik[ad] : (ws.ySiklik[ad] = { t: simdi, n: 0 });
    return ++k.n > s.enCok;
  }
  // Aynı türden red kaydı bağlantı başına 5 sn'de bir (kayıt dosyası şişmesin)
  function redKaydi(ws, anahtar, metin) {
    const simdi = Date.now(); ws.yRedKayit = ws.yRedKayit || {};
    if (ws.yRedKayit[anahtar] && simdi - ws.yRedKayit[anahtar] < 5000) return;
    ws.yRedKayit[anahtar] = simdi;
    kayit.uyari(metin, `${kisa(ws.cihaz && ws.cihaz.ad)} (${ws.adres})`);
  }

  // ---------- Telefondan gelen ortak ayar kaydında korunan alanlar ----------
  // eskiV: sunucudaki son hali, yeniV: telefonun gönderdiği (yerinde düzeltilir). Bir şey geri alındıysa true döner.
  function korunanlariKoru(eskiV, yeniV) {
    if (!eskiV || !yeniV || typeof yeniV !== "object") return false;
    let degisti = false;
    const ayni = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
    if (!ayni(eskiV.cihazGruplari, yeniV.cihazGruplari)) {
      degisti = true;
      if (eskiV.cihazGruplari === undefined) delete yeniV.cihazGruplari; else yeniV.cihazGruplari = eskiV.cihazGruplari;
    }
    const eskiler = Array.isArray(eskiV.cihazlar) ? eskiV.cihazlar.filter((c) => c && typeof c === "object") : [];
    if (!Array.isArray(yeniV.cihazlar)) { if (eskiler.length) { yeniV.cihazlar = eskiler; degisti = true; } return degisti; }
    const gelenIdler = new Set();
    for (const c of yeniV.cihazlar) {
      if (!c || typeof c !== "object") continue;
      gelenIdler.add(c.id);
      const e = eskiler.find((x) => x.id === c.id) || {};
      for (const a of KORUNAN_CIHAZ_ALANLARI) {
        if (ayni(c[a], e[a])) continue;
        degisti = true;
        if (e[a] === undefined) delete c[a]; else c[a] = e[a];
      }
    }
    // Cihaz silme sadece bilgisayardan: telefonun kaydında olmayan cihaz kaydı geri konur
    for (const e of eskiler) if (!gelenIdler.has(e.id)) { yeniV.cihazlar.push(e); degisti = true; }
    return degisti;
  }
  function ayarKaydiDenetle(ws, eskiV, yeniV) {
    if (ws.yerel) return false;
    const geriAlindi = korunanlariKoru(eskiV, yeniV);
    if (geriAlindi) redKaydi(ws, "ayar", "Telefondan gelen cihaz kilidi / grup / yönetici değişikliği yok sayıldı (sadece bilgisayardan)");
    return geriAlindi;
  }

  // ---------- Kilitli cihazın tetikleri ----------
  function izinliDugmeler(v, k) {
    const ids = new Set(k.sayfalar), l = [];
    const ekle = (d) => { if (d && d.gorev && typeof d.gorev === "object") l.push(d); };
    // Bölünmüş düğmenin (5b) her parçası kendi görevi olan ayrı düğme sayılır
    for (const p of sayfalar(v)) if (ids.has(p.id) && Array.isArray(p.dugmeler)) for (const d of p.dugmeler) {
      if (d && Array.isArray(d.parcalar)) d.parcalar.forEach(ekle); else ekle(d);
    }
    return l;
  }
  // Döner: null (serbest) ya da red sebebi. ws.yerel hiç denetlenmez.
  // dil-tr-basla: red(…) içindeki nedenler sadece kayda gider
  function kilitDenetle(ws, m) {
    if (ws.yerel || !ws.cihaz) return null;
    if (!KILIT_MESAJLARI.has(m.tip)) return null;
    const v = V(), k = kilitBilgisi(v, ws.cihaz.id);
    const red = (ne) => { redKaydi(ws, "kilit:" + ne, `Kilitli cihazdan gelen istek reddedildi: ${ne}`); return T(ws, "sunucu.yonetici.cihazKilitli"); };
    // Klavye (iş kartı E): Kilitli rolü ya da kilitli sayfa/bölüm hiç yazamaz (kilitli sayfasında ne olursa olsun)
    if (m.tip === "klavye") return k || kilitliRolMu(ws) ? red("klavye") : null;
    // Pencereler paneli (iş kartı L): Kilitli cihaz hiç kullanamaz (kilitli sayfası Pencereler paneli olsa bile)
    if (m.tip === "pencereIslem") return k || kilitliRolMu(ws) ? red("pencereler") : null;
    // Program geçişi penceresi (Programlar düğmesi; E2 7. madde): Pencereler paneliyle aynı, Kilitli cihaz hiç kullanamaz
    if (m.tip === "gecisListesi" || m.tip === "gecisSec" || m.tip === "gecisPencere") return k || kilitliRolMu(ws) ? red("program geçişi") : null;
    // Şablondan sahne kurma, şablon kaydetme ve silme: OBS'e tanım işi gibi, kilitli cihaz rolü Sahip olsa da yapamaz (karar 14.12)
    if (m.tip === "sahneOlustur" || m.tip === "sahneSablonKaydet" || m.tip === "sahneSablonSil") return k || kilitliRolMu(ws) ? red("sahne şablonu") : null;
    // Yönetici işlemi (başka cihazı kilitleme/açma): Kilitli rolündeki cihaz yapamaz (bilgisayar onu yönetici atamış olsa bile)
    if (m.tip === "yoneticiIslem") return kilitliRolMu(ws) ? red("yönetici işlemi") : null;
    // Rolü "Kilitli" olup henüz sayfası atanmamış cihaz: sadece durdurma düğmeleri (roller.js)
    if (!k) return kilitliRolMu(ws) && !(m.tip === "komut" && HEP_SERBEST.includes(String(m.tur || ""))) ? red("sayfası atanmamış kilitli cihaz") : null;
    // OBS mikseri (sesi/sessizi değiştirme; E2 taraması): Voicemeeter gibi sadece Mikser bölümüne kilitli cihaz
    if (m.tip === "mikserSes" || m.tip === "mikserSessiz") return k.bolum === "mikser" ? null : red("mikser");
    if (m.tip === "modSec") return red("mod seçme");
    const dugmeler = izinliDugmeler(v, k);
    const var_ = (fn) => dugmeler.some((d) => fn(d.gorev, d));
    if (m.tip === "kontrol" || m.tip === "dokunmatik") {
      const id = String(m.id || "");
      const tn = /^topuz-([1-8](?::[A-Za-z0-9_-]{1,24})?)$/.exec(id); // sanal topuz (O6): kilitli sayfasında o topuz (numara ya da programa bağlı) varsa
      if (tn) return var_((g) => g.tur === "topuz" && g.hedef === tn[1]) ? null : red("topuz");
      return var_((g) => KONTROL_GOREV.includes(g.tur) && (g.hedef === id || (g.tur === "dokunmatik" && !g.hedef && id === "dokunmatik"))) ? null : red(m.tip === "kontrol" ? "tekerlek/kaydırıcı" : "dokunmatik yüzey");
    }
    const tur = String(m.tur || ""), veri = m.veri && typeof m.veri === "object" ? m.veri : {};
    if (HEP_SERBEST.includes(tur)) return null;
    // OBS'e tanım işi (ekleme, silme, kalıcı ayar): kilitli cihaz hiç yapamaz, rolü Sahip olsa da (karar 14.12)
    if (OBS_TANIM_KOMUTLARI.includes(tur)) return red("tanım işi (" + tur + ")");
    const vid = String(veri.id || "");
    if (tur === "makro") return var_((g) => g.tur === "makro" && g.hedef === vid) ? null : red("makro");
    if (tur === "klasorOgesi") return var_((g) => g.tur === "klasorOgesi" && g.hedef === vid) ? null : red("klasörden düğme");
    if (tur === "topuz") return var_((g) => g.tur === "topuz" && g.hedef === String(veri.no || "")) ? null : red("topuz");
    if (tur === "otomasyon") return var_((g) => g.tur === "otomasyon" && g.hedef === vid) ? null : red("otomasyon");
    if (tur === "sayac") return var_((g) => SAYAC_GOREV.includes(g.tur) && g.hedef === vid) ? null : red("sayaç");
    if (tur === "liste") return var_((g) => LISTE_GOREV.includes(g.tur) && g.hedef === vid) ? null : red("yayın listesi");
    if (tur === "bilgiBandi") return var_((g) => BANT_GOREV.includes(g.tur) && g.hedef === vid) ? null : red("bilgi bandı");
    if (tur === "medya") return var_((g) => g.tur === "medya") ? null : red("medya");
    // Voicemeeter mikseri (4b): sadece Mikser bölümüne kilitli cihaz (panel sayfasına kilitli cihazda Voicemeeter düğmesi makrodur)
    if (tur === "vmMikser") return k.bolum === "mikser" ? null : red("Voicemeeter");
    if (tur === "kameraKonum") return var_((g, d) => g.tur === "kameraKonum" && d.id === vid) ? null : red("kamera konumu");
    // Bir bölüme kilitli cihaz (OBS, Ekranlar…) sadece o bölümün tetiklerini kullanır (BOLUM_KOMUTLARI_KILITLI)
    if (!k.sayfalar.length) return (BOLUM_KOMUTLARI_KILITLI[k.bolum] || []).includes(tur) ? null : red("bölümde olmayan iş (" + tur + ")");
    // Mola düğmesi (DT E1): girerken sahne ve susturulacak sesler düğmenin tanımından (molaTanimi); boş sahne = moladan çıkış
    if (tur === "molaModu") {
      const su = String(veri.sahneUuid || ""), sesler = Array.isArray(veri.sesler) ? veri.sesler.map(String) : [];
      return var_((g) => g.tur === "coklu" && (!su || ((t) => t.sahne === su && sesler.every((u) => t.sesler.includes(u)))(molaTanimi(g)))) ? null : red("panelde olmayan düğme (molaModu)");
    }
    // Tam ekran düğmesi (DT E1): kaynak, düğmenin kamerasının (Kameralarım) kaynağı olmalı
    if (tur === "tamEkran") {
      const ku = String(veri.kaynakUuid || ""), kameralar = Array.isArray(v.kameralar) ? v.kameralar : [];
      return !!ku && var_((g) => g.tur === "tamEkran" && kameralar.some((x) => x && x.id === g.hedef && x.kaynakUuid === ku)) ? null : red("panelde olmayan düğme (tamEkran)");
    }
    const kg = KOMUT_GOREV[tur];
    if (kg) {
      const ok = var_((g) => kg.gorev.includes(g.tur) && (!kg.hedef || (g.hedef === veri.hedef && (!veri.hedefUuid || g.hedefUuid === veri.hedefUuid))));
      return ok ? null : red("panelde olmayan düğme (" + tur + ")");
    }
    // Sayfasındaki hiçbir düğmenin göndermediği komut (OBS bölümünün işleri, okumalar, ayar menüsü…): ret (karar 14.12; eskiden geçiyordu)
    return red("panelde olmayan iş (" + tur + ")");
  }
  // dil-tr-bitir

  // Mola düğmesinin (coklu) sunucudaki karşılığı: arayüzdeki molaHedefi ile aynı kural (arayuz/js/ayar-menusu.js). Düğmede sahne
  // seçilmemişse (ya da OBS'te yoksa) adında "mola/break" geçen ilk sahne; sesler seçilmemişse bütün mikrofonlar.
  function molaTanimi(g) {
    const sk = obs && obs.sahneKimlik instanceof Map ? obs.sahneKimlik : new Map(), uuidler = [...sk.values()];
    let sahne = typeof g.sahneUuid === "string" && uuidler.includes(g.sahneUuid) ? g.sahneUuid : "";
    if (!sahne) { const ad = ((obs && obs.durum && obs.durum.sahneler) || []).find((s) => /mola|break/i.test(s)); sahne = ad ? sk.get(ad) || "" : ""; }
    const sa = (obs && obs.durum && obs.durum.sesAyar) || {};
    const sesler = Array.isArray(g.sesler) ? g.sesler.map(String)
      : Object.keys(sa).filter((ad) => /input_capture|coreaudio_input|pulse_input|alsa_input/.test(sa[ad].tur || "")).map((ad) => obs.sesKimlik.get(ad)).filter(Boolean);
    return { sahne, sesler };
  }

  // Kayda yazmadan sorgu: bu bağlantı kilitli mi (Kilitli rolü ya da bilgisayarın/yöneticinin kilidi). Bilgisayar hiçbir zaman.
  // Pencereler paneli (iş kartı L) listeyi kilitli cihaza göndermemek için sorar.
  function kilitliMi(ws) {
    if (!ws || ws.yerel) return false;
    if (!ws.cihaz) return true;
    return kilitliRolMu(ws) || !!kilitBilgisi(V(), ws.cihaz.id);
  }

  // ---------- "Bu cihaz ne göstersin" (iş kartı CC; kurallar roller.js) ----------
  // Cihazın görmediği bölümün işi o cihazdan kabul edilmez. Bilgisayarın kilitlediği bölüm (kilitBilgisi) görünür sayılır: görev
  // ayarın önüne geçer (arayuz/js/ortak.js bolumGorunur ile aynı kural). Döner: null (serbest) ya da { bolum, sebep }.
  function bolumDenetle(ws, m) {
    if (ws.yerel || !ws.cihaz) return null;
    const bolum = mesajBolumu(m); if (!bolum) return null;
    const v = V(), c = cihazKaydi(v, ws.cihaz.id);
    if (bolumGorunur(c, bolum)) return null;
    const k = kilitBilgisi(v, ws.cihaz.id);
    if (k && k.bolum === bolum && !k.sayfalar.length) return null;
    redKaydi(ws, "gorunum:" + bolum, `Bu cihazda kapalı bölümden gelen istek reddedildi (${bolum}: ${kisa(m.tip === "komut" ? m.tur : m.tip)})`);
    return { bolum, sebep: T(ws, "sunucu.bolumKapali") };
  }
  // Bölüm bu cihazda açık mı (gönderim yolları sorar, ör. sohbet.js; yan etkisiz, kayıt yazmaz). bolumDenetle ile aynı kural;
  // farkı: kaydı olmayan bağlantı için "kapalı" (gönderimde varsayılan kapalı).
  function bolumAcik(ws, bolum) {
    if (!ws) return false;
    if (ws.yerel) return true;
    if (!ws.cihaz) return false;
    const v = V(), c = cihazKaydi(v, ws.cihaz.id);
    if (bolumGorunur(c, bolum)) return true;
    const k = kilitBilgisi(v, ws.cihaz.id);
    return !!(k && k.bolum === bolum && !k.sayfalar.length);
  }
  // Ayarı yazan tek yol: bilgisayar ya da Sahip cihaz (tanimYazabilir); Sahip kendi görünümünü değiştiremez (kısıtını kaldıramaz).
  // Hedef eşleşmiş cihaz olmalı ve ortak ayarda kaydı bulunmalı (cihaz bir kez açılınca kendini tanıtır). Cevap "cihazRolSonuc"
  // (Ayarlar → Cihazlar'daki öbür cihaz ayarıyla aynı cevap; başarıda yeni hal ortak ayarla bütün cihazlara aynı anda gider).
  function gorunumYaz(ws, m) {
    const cevap = (ok, hata) => gonder(ws, { tip: "cihazRolSonuc", ok, hata: hata || "" });
    const id = kimlikGecerli(m.id) ? m.id : "";
    if (!tanimYazabilir(ws) || (!ws.yerel && ws.cihaz && id === ws.cihaz.id)) {
      redKaydi(ws, "gorunumYetki", "Cihaz görünümü değiştirme isteği reddedildi (sadece bilgisayardan ya da Sahip cihazdan; cihaz kendi görünümünü değiştiremez)");
      return cevap(false, T(ws, "sunucu.gorunumYetki"));
    }
    if (siklikAsildi(ws, "gorunum", SIKLIK_ISLEM)) return cevap(false, T(ws, "sunucu.gorunumSik"));
    const g = gorunumDogrula(m.goster, m.bolumler);
    if (!g) { redKaydi(ws, "gorunumBozuk", "Bozuk cihaz görünümü isteği reddedildi"); return cevap(false, T(ws, "sunucu.gorunumBozuk")); }
    const es = eslesmisler(), v = V(), c = id && es.has(id) ? cihazKaydi(v, id) : null;
    if (!c) return cevap(false, T(ws, "sunucu.gorunumKayitYok"));
    const eski = cihazGorunumu(c);
    if (eski.tur === g.tur && eski.bolumler.join() === g.bolumler.join()) return cevap(true);
    if (g.tur === "hepsi") { delete c.goster; delete c.bolumler; }
    else { c.goster = g.tur; if (g.tur === "secili") c.bolumler = g.bolumler; else delete c.bolumler; }
    const kim = ws.yerel ? "Bilgisayar" : kisa(ws.cihaz.ad);
    ortakYayinla(kim + " (görünüm)"); // sürüm ilerler, diske yazılır, bütün cihazlara aynı anda gider
    kayit.bilgi("Cihaz görünümü değişti", `${cihazAdi(v, id, es)} → ${g.tur}${g.tur === "secili" ? " (" + g.bolumler.join(", ") + ")" : ""} (${kim})`);
    cevap(true);
    durumYayinla();
  }

  // ---------- Yöneticinin gördüğü liste ----------
  function bagliler() {
    const m = new Map();
    for (const w of wss.clients) if (w.yetkili && w.cihaz && !w.yerel && w.rol !== "ekran") m.set(w.cihaz.id, w);
    return m;
  }
  function gorunum(ws) {
    const v = V(), es = eslesmisler(), bagli = bagliler(), benim = ws.yerel ? "" : ws.cihaz.id;
    return { tip: "yoneticiDurum", gruplar: yonetimGruplari(v, ws).map((g) => {
      const yon = liste(g.yoneticiler);
      return { id: g.id, ad: kisa(g.ad || "Grup"), cihazlar: liste(g.cihazlar)
        .filter((id) => es.has(id) && id !== benim && (ws.yerel || !yon.includes(id)))
        .map((id) => {
          const c = cihazKaydi(v, id) || {}, w = bagli.get(id), d = (w && w.panelDurum) || {}, k = kilitBilgisi(v, id);
          const gizli = [...new Set([...(d.gizli || []), ...liste(c.yoneticiGizli)])].filter((s) => sayfaBul(v, s));
          return { id, ad: cihazAdi(v, id, es), bagli: !!w, bolum: w ? d.bolum || "" : "", sayfa: w ? d.sayfa || "" : "",
            kilit: k ? { bolum: k.bolum, sayfa: k.sayfalar.length === 1 ? k.sayfalar[0] : "", sayfalar: k.sayfalar, yonetici: !!k.yonetici } : null,
            gizli, yoneticiGizli: liste(c.yoneticiGizli), paneller: izinliPaneller(v, id) };
        }) };
    }) };
  }
  let yayinZaman = null;
  // Değişiklik olunca (bağlanma/kopma, panel bildirimi, ayar kaydı, yönetici işlemi) bilgisayara ve yöneticilere güncel liste.
  // Yöneticilikten çıkarılan cihaz bir kez boş liste alır (ekranı temizlensin).
  function durumYayinla() {
    clearTimeout(yayinZaman);
    yayinZaman = setTimeout(() => {
      try {
        const v = V();
        for (const w of wss.clients) {
          if (!w.yetkili || !w.cihaz || w.rol === "ekran") continue;
          const yon = w.yerel || yonetimGruplari(v, w).length > 0;
          if (!yon && !w.yoneticiyDi) continue;
          w.yoneticiyDi = yon;
          if (!sifreliMi(w)) continue;
          gonder(w, gorunum(w));
        }
      } catch (h) { kayit.hata("[yonetici] Liste gönderilemedi", h && h.message); }
    }, 150);
  }

  // ---------- Mesajlar ----------
  const TIPLER = ["yoneticiIslem", "yoneticiListe", "panelDurum"];
  function cevap(ws, m, ok, hata) { gonder(ws, { tip: "yoneticiSonuc", istek: kimlikGecerli(m.istek) ? m.istek : "", ok, hata: hata || "" }); }
  function reddet(ws, m, sebep, kullaniciya, hedefAd) {
    redKaydi(ws, "yon:" + sebep, `Yönetici isteği reddedildi (${sebep}${hedefAd ? ", hedef: " + hedefAd : ""}${ISLEMLER.includes(m.islem) ? ", " + m.islem : ""})`);
    cevap(ws, m, false, kullaniciya);
  }

  function mesaj(ws, m) {
    // Telefon şu an hangi bölümde / panelde olduğunu bildirir (ekranın içi değil; sadece kimlikler). Kaydedilmez.
    if (m.tip === "panelDurum") {
      if (ws.yerel || siklikAsildi(ws, "durum", SIKLIK_DURUM)) return;
      const v = V();
      const bolum = BOLUMLER.includes(m.bolum) ? m.bolum : "";
      const sayfa = kimlikGecerli(m.sayfa) && sayfaBul(v, m.sayfa) ? m.sayfa : "";
      const gizli = Array.isArray(m.gizli) ? m.gizli.slice(0, 200).filter((s) => kimlikGecerli(s) && sayfaBul(v, s)) : [];
      const k = kilitBilgisi(v, ws.cihaz.id);
      if (k && (bolum !== k.bolum || (k.sayfalar.length && sayfa && !k.sayfalar.includes(sayfa))))
        redKaydi(ws, "kilitDisi", "Kilitli cihaz kilitli olduğu panelin dışında görünüyor (tetikleri yine sunucuda sınırlı)");
      ws.panelDurum = { bolum, sayfa, gizli };
      return durumYayinla();
    }
    if (m.tip === "yoneticiListe") {
      if (!sifreliMi(ws)) return redKaydi(ws, "liste", "Şifresiz bağlantıdan gelen yönetici listesi isteği reddedildi");
      if (siklikAsildi(ws, "liste", SIKLIK_LISTE)) return;
      ws.yoneticiyDi = ws.yerel || yonetimGruplari(V(), ws).length > 0;
      return gonder(ws, gorunum(ws));
    }
    if (m.tip !== "yoneticiIslem") return;

    // 1) Sadece bilgisayar ya da şifreli bağlantı
    if (!sifreliMi(ws)) return reddet(ws, m, "şifresiz bağlantı", "Yönetici işlemleri sadece şifreli bağlantıdan yapılır. Uygulamayı telefondaki kısayoldan (https) aç.");
    // 2) Sıklık
    if (siklikAsildi(ws, "islem", SIKLIK_ISLEM)) return reddet(ws, m, "çok sık istek", "Çok hızlı; bir an bekle");
    // 3) İşlem sabit listeden, grup sunucudaki listede
    const islem = String(m.islem || "");
    if (!ISLEMLER.includes(islem)) return reddet(ws, m, "bilinmeyen işlem", "Bilinmeyen işlem");
    const v = V(), es = eslesmisler();
    const grup = kimlikGecerli(m.grup) ? gruplar(v).find((g) => g.id === m.grup) : null;
    if (!grup) return reddet(ws, m, "grup yok", "Bu grup bilgisayarda yok; silinmiş olabilir");
    // 4) Gönderen bu grupta yönetici mi (bilgisayarın kendisi her zaman)
    const yoneticiler = liste(grup.yoneticiler);
    if (!ws.yerel && !yoneticiler.includes(ws.cihaz.id)) return reddet(ws, m, "yönetici değil", "Bu cihaz bu grubun yöneticisi değil");
    const kim = ws.yerel ? "Bilgisayar" : kisa(ws.cihaz.ad);

    // Mod: genel (bütün cihazlarda aynı); grubun yöneticisi değiştirebilir
    if (islem === "mod") {
      const pr = P.programlar;
      if (!pr) return cevap(ws, m, false, "Modlar bölümü çalışmıyor (ayrıntı kayıtta)");
      const id = typeof m.mod === "string" ? m.mod : "";
      if (id && !(kimlikGecerli(id) && pr.modVarMi(id))) return reddet(ws, m, "mod yok", "Bu mod bilgisayarda yok; silinmiş olabilir");
      try { pr.modDegistir(id, kim + ", yönetici"); } catch (h) { return cevap(ws, m, false, h.message); }
      kayit.bilgi("Yönetici işlemi", `${kim} → grup ${kisa(grup.ad)}: modu değiştirdi`);
      cevap(ws, m, true); return durumYayinla();
    }

    // 5) Hedef: eşleşmiş cihaz listesinde ve bu grupta; kendisi ya da grubun başka bir yöneticisi değil
    const hedef = kimlikGecerli(m.hedef) ? m.hedef : "";
    if (!hedef || !es.has(hedef)) return reddet(ws, m, "hedef eşleşmiş cihaz değil", "Bu cihaz bulunamadı");
    const hedefAd = cihazAdi(v, hedef, es);
    if (!liste(grup.cihazlar).includes(hedef)) return reddet(ws, m, "hedef bu grupta değil", "Bu cihaz bu grupta değil", hedefAd);
    if (!ws.yerel && (hedef === ws.cihaz.id || yoneticiler.includes(hedef))) return reddet(ws, m, "hedef yönetici", "Yönetici cihazlar birbirini değiştiremez", hedefAd);
    const c = cihazKaydi(v, hedef);
    if (!c) return reddet(ws, m, "cihaz kaydı yok", "Bu cihazın düzeni bilgisayarda yok; cihazı bir kez aç", hedefAd);
    // 6) Panel: ortak ayarda ve bu cihazın görebileceği paneller arasında
    let sayfa = "";
    if (islem !== "kilitAc") {
      sayfa = kimlikGecerli(m.sayfa) && izinliPaneller(v, hedef).includes(m.sayfa) ? m.sayfa : "";
      if (!sayfa) return reddet(ws, m, "panel geçersiz", "Bu panel bu cihazda yok", hedefAd);
    }
    const panelAd = sayfa ? kisa((sayfaBul(v, sayfa) || {}).ad || "") : "";
    const hedefBaglantilari = [...wss.clients].filter((w) => w.yetkili && w.cihaz && w.cihaz.id === hedef && !w.yerel);
    const k = kilitBilgisi(v, hedef);
    let ayarDegisti = false;

    if (islem === "ac") {
      if (!hedefBaglantilari.length) return cevap(ws, m, false, "Cihaz şu an bağlı değil");
      // Yöneticinin kilitlediği cihazda "aç" kilidi o panele taşır (kilit kalır). Bilgisayarın kilidi izinliPaneller'de sınırlı.
      if (k && k.yonetici && k.sayfalar[0] !== sayfa) { c.yoneticiKilit = sayfa; ayarDegisti = true; }
    } else if (islem === "kilitle") {
      if (c.yoneticiKilit !== sayfa) { c.yoneticiKilit = sayfa; ayarDegisti = true; }
      if (liste(c.yoneticiGizli).includes(sayfa)) { c.yoneticiGizli = liste(c.yoneticiGizli).filter((s) => s !== sayfa); if (!c.yoneticiGizli.length) delete c.yoneticiGizli; ayarDegisti = true; }
    } else if (islem === "kilitAc") {
      if (!c.yoneticiKilit) return cevap(ws, m, false, k ? "Bu kilit bilgisayardan verildi; bilgisayardan açılır" : "Cihaz kilitli değil");
      delete c.yoneticiKilit; ayarDegisti = true;
    } else if (islem === "gizle") {
      if (k && k.sayfalar.length === 1 && k.sayfalar[0] === sayfa) return cevap(ws, m, false, "Cihazın kilitli olduğu panel gizlenemez");
      const l = liste(c.yoneticiGizli);
      if (!l.includes(sayfa)) { c.yoneticiGizli = l.concat([sayfa]).slice(-200); ayarDegisti = true; }
    } else if (islem === "goster") {
      const l = liste(c.yoneticiGizli);
      if (l.includes(sayfa)) { c.yoneticiGizli = l.filter((s) => s !== sayfa); if (!c.yoneticiGizli.length) delete c.yoneticiGizli; ayarDegisti = true; }
    }

    // Gizle/göster zaten o haldeyse bir şey değişmez: kayda ve hedefe bir şey gitmez
    if ((islem === "gizle" || islem === "goster") && !ayarDegisti) { cevap(ws, m, true); return; }
    if (ayarDegisti) ortakYayinla(kim + " (yönetici)"); // sürüm ilerler, diske yazılır, bütün cihazlara aynı anda gider
    for (const w of hedefBaglantilari) {
      if (islem === "ac" || islem === "kilitle") gonder(w, { tip: "yoneticiAc", sayfa });
      if (islem === "goster") gonder(w, { tip: "yoneticiGoster", sayfa });
      gonder(w, { tip: "yoneticiBildirim", islem });
    }
    kayit.bilgi("Yönetici işlemi", `${kim} → ${hedefAd}: ${ISLEM_ADI[islem]}${panelAd ? " (" + panelAd + ")" : ""}`);
    cevap(ws, m, true);
    durumYayinla();
  }

  function cihazGirdi(ws) { if (!ws.yerel) delete ws.panelDurum; durumYayinla(); }

  // Bu cihazın panelinde görünen düğmelerin görevleri (program ışığı, DK3 karar 7): kilitliyse kilitli sayfaları, değilse gizli
  // olmayan bütün sayfalar; bölünmüş düğmenin parçaları ayrı. Bilgisayar: null (hepsi). Yan etkisiz.
  function panelGorevleri(ws) {
    if (!ws || ws.yerel) return null;
    if (!ws.cihaz) return [];
    const v = V(), k = kilitBilgisi(v, ws.cihaz.id);
    const ids = k ? k.sayfalar : sayfalar(v).filter((p) => !p.gizli).map((p) => p.id);
    return izinliDugmeler(v, { sayfalar: ids }).map((d) => d.gorev);
  }
  // Bu cihazın panelinde görünen sayfaların türleri (Pencereler/Başlat paneli, Z7 B güvenlik): panelGorevleri ile aynı sayfa kuralı.
  // Bilgisayar: null (hepsi). Yan etkisiz.
  function panelSayfaTurleri(ws) {
    if (!ws || ws.yerel) return null;
    if (!ws.cihaz) return new Set();
    const v = V(), k = kilitBilgisi(v, ws.cihaz.id);
    const ids = new Set(k ? k.sayfalar : sayfalar(v).filter((p) => !p.gizli).map((p) => p.id));
    return new Set(sayfalar(v).filter((p) => ids.has(p.id) && typeof p.tur === "string").map((p) => p.tur));
  }

  return { TIPLER, mesaj, kilitDenetle, kilitliMi, bolumDenetle, bolumAcik, gorunumYaz, ayarKaydiDenetle, durumYayinla, cihazGirdi,
    // deneme ve başka parçalar için (yan etkisiz)
    kilitBilgisi: (id) => kilitBilgisi(V(), id), korunanlariKoru, panelGorevleri, panelSayfaTurleri };
}
