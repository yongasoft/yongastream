// Telefon komutlarının dağıtımı parçası: giriş yapmış cihazdan gelen her mesaj buraya gelir ve
// ilgili parçaya (ayarlar, eşleştirme, ekranlar, otomasyon, OBS) yönlendirilir.
// "Sadece bilgisayarın kendisi" (ws.yerel) kontrolleri burada, mesaj türüyle aynı satırdadır.
import { kayit } from "./kayit.js";
import { ayar, ayarYaz, obsWsAyari, ortakAl, ortakKoy, ayarlariYaz, obsSifreDegisti, sayfaTurleriGecerli, kalkanTurleriAyikla } from "./ayarlar.js";
import { wss, gonder, ayarMesaji, ayarlariHerkeseGonder } from "./yayin.js";
import { parcadaCalistir, parcaHatasi } from "./parca.js";
import { gecmiseYaz, gecmisListesi, gecmisOku } from "./ayar-gecmisi.js";
import { tanimYazabilir, OBS_TANIM_KOMUTLARI, kendiKaydi, rolGecerli, cihazRolu, ROL_ADI, gorunumAlanlariGecerli } from "./roller.js";
import { T, hataYazisi, dilGecerli, dilHatasi } from "./dil.js";
import { obsHataAnahtari, UZAK_ALANLAR } from "./obs-ortak.js";
import { dugmeDuzeniGecerli } from "./dugme-duzeni.js";
import { karsilamaBitir, obsBagla } from "./ilk-acilis.js";

// ekranlar.js'in karşıladığı komutlar (komut mesajındaki "tur"). Liste burada durur: ekranlar.js bozuk olsa da
// bu dosya açılabilsin diye ondan içe aktarılmaz.
const EKRAN_KOMUTLARI = ["ekranAyar", "molaUzat", "molaKisalt", "bantGoster", "kesIsareti", "kurguIsareti", "kayanBant", "ekranKaynakEkle"];

// OBS'te bir şey değiştirmeyen (sadece okuyan) komutlar: şifresiz bağlantıdan da gelebilir. Geri kalan her komut
// (sahne, ses, yayın, kayıt, kaynak ekleme/ayar, öğe silme, ekranlar…) sadece bilgisayardan ya da şifreli bağlantıdan (bölüm 9 madde 11).
// kaynakOzellik burada değil (DT E3): kaynağın ayarları sır taşır (tarayıcı kaynağı adresindeki anahtar, dosya yolu); tanım yetkisi ister
// (roller.js OBS_TANIM_KOMUTLARI) ve bilgisayar dışına süzülerek gider (uzakAyarSuz).
const OBS_OKUMA = ["sahneGoruntu", "sesCihazlari", "filtreTurleri", "filtreVarsayilan", "kaynakTurleri", "kaynakListesi"];

// Ortak ayarın (V) biçim denetimi: telefondan ya da yedekten gelen bozuk/kötü niyetli veri bütün cihazlara yayılmasın.
// Bilinen alanların türü, sayfa listesi, iç içe derinlik ve "__proto__" gibi tehlikeli adlar denetlenir.
const V_DIZILER = ["sayfalar", "cihazlar", "sablonlar", "otomasyonlar", "kutuphane", "kategoriler", "gizliGruplar", "kameralar", "cihazGruplari"];
const V_NESNELER = ["duzenler", "taslaklar", "gorunum", "izgara", "ekranlar", "dugmeDuzeni"];
const YASAK_AD = new Set(["__proto__", "constructor", "prototype"]);
// Ayar kaydının sınırları (bölüm 9, O13 O3): bir bağlantıdan saniyede en fazla 2 kayıt; fazlası bekletilir ve en son hali
// yazılır (kullanıcının değişikliği kaybolmaz, disk ve diğer cihazlar yorulmaz). Boyut: genel mesaj sınırı 12 MB (yayin.js);
// ayar en fazla 10 MB (ekran arka planları, logo, zil sesi ve düğme resimleriyle bugünkü en büyük ayarın birkaç katı).
const AYAR_ARALIK_MS = 500;
const AYAR_EN_BUYUK = 10 * 1024 * 1024;
export function derinGecerli(x, derinlik) {
  if (x === null || typeof x !== "object") return true;
  if (derinlik > 40) return false;
  if (Array.isArray(x)) return x.length <= 20000 && x.every((y) => derinGecerli(y, derinlik + 1));
  for (const k of Object.keys(x)) { if (YASAK_AD.has(k) || !derinGecerli(x[k], derinlik + 1)) return false; }
  return true;
}
// Görev çubuğu ayarı (widgetlar.js): { sira: [widget kimliği], gizli: [widget kimliği] }. Başka alan, tekrar, uzun liste yok.
const WIDGET_ID = /^[a-z][a-zA-Z0-9]{1,23}$/;
function gorevCubuguGecerli(g) {
  if (!g || typeof g !== "object" || Array.isArray(g)) return false;
  if (Object.keys(g).some((k) => k !== "sira" && k !== "gizli")) return false;
  return ["sira", "gizli"].every((k) => g[k] === undefined || (Array.isArray(g[k]) && g[k].length <= 40 &&
    g[k].every((x) => typeof x === "string" && WIDGET_ID.test(x)) && new Set(g[k]).size === g[k].length));
}
// Bölünmüş düğme (5b): düğmenin "parcalar" alanı 2, 4 ya da 6 küçük düğme. Her parça tek dokunuşla çalışan sıradan bir görev
// taşır (işin kendisi yine sabit listeden ve kendi komutunun denetiminden geçer). İçi dolu düğmeler (medya, topuz, tekerlek,
// göstergeler…), basılı tutmayı isteyen yayın ve kesme işareti parça olamaz; parçanın içinde parça olmaz.
const PARCA_SAYILARI = [2, 4, 6];
export const PARCA_YASAK_GOREV = ["yayin", "kesIsareti", "sayac", "tekerlek", "kaydirici", "dokunmatik", "topuz", "yayinDurumu",
  "bilgisayarDurumu", "saat", "sayacGosterge", "medya", "gorevCubugu", "gorevListesi"];
const PARCA_ID = /^[A-Za-z0-9_-]{1,64}$/;
function parcaGecerli(x) {
  if (!x || typeof x !== "object" || Array.isArray(x) || x.parcalar !== undefined) return false;
  if (typeof x.id !== "string" || !PARCA_ID.test(x.id)) return false;
  const g = x.gorev;
  if (!g || typeof g !== "object" || Array.isArray(g) || typeof g.tur !== "string" || !/^[A-Za-z]{1,32}$/.test(g.tur)) return false;
  return !PARCA_YASAK_GOREV.includes(g.tur);
}
function parcalarGecerli(V) {
  for (const k of ["sayfalar", "kutuphane"]) for (const p of (k === "sayfalar" ? V.sayfalar : [{ dugmeler: V.kutuphane }])) {
    if (!p || !Array.isArray(p.dugmeler)) continue;
    for (const d of p.dugmeler) {
      if (!d || typeof d !== "object" || d.parcalar === undefined) continue;
      const l = d.parcalar;
      if (!Array.isArray(l) || !PARCA_SAYILARI.includes(l.length) || !l.every(parcaGecerli)) return false;
      if (new Set(l.map((x) => x.id)).size !== l.length) return false;
    }
  }
  return true;
}
// Grup çerçevesi (Topuz 2; arayuz/js/cihazlar.js grupMu/cakisiyor): sayfadaki "grup" görevli öğe = çerçeve + başlık. Başlık güvenilmeyen
// düz metin (en çok GRUP_BASLIK_EN, kontrol / görünmez / yön değiştiren karakter yok; arayüz textContent ile yazar), görev sadece
// { tur: "grup" }, parça yok; sayfada en çok GRUP_SAYFA_EN_COK. Her cihaz düzeninde (duzenler, taslaklar): çerçevenin yeri ızgaranın
// içinde, iki çerçeve üst üste binmez (iç içe yok), içinde en çok GRUP_EN_COK öğe ve hepsi o sayfanın bilinen türde öğesi. İçindekiler
// ayrıca listelenmez (yeni biçim yok): çerçevenin içinde tamamen duran öğelerdir. Yedekten geri yüklemede de aynı denetim (vGecerli).
export const GRUP_BASLIK_EN = 32, GRUP_EN_COK = 16, GRUP_SAYFA_EN_COK = 24;
const DUZEN_SUTUN_EN = 12, DUZEN_SATIR_EN = 400, GRUP_BOY_EN = 8;
const GRUP_BASLIK_YASAK = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;
const GOREV_TUR = /^[A-Za-z]{1,32}$/;
function tamSayi(v, en, cok) { return Number.isInteger(v) && v >= en && v <= cok; }
function yerKesisir(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
function yerIcinde(a, b) { return a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h; }
function gruplarGecerli(V) {
  const sayfalar = new Map(); // sayfa kimliği → { g: çerçeve kimlikleri, oge: Map(öğe kimliği → görev türü) }
  for (const p of V.sayfalar) {
    if (!Array.isArray(p.dugmeler)) continue;
    const g = new Set(), oge = new Map();
    for (const d of p.dugmeler) {
      if (!d || typeof d !== "object" || Array.isArray(d)) continue;
      const gorev = d.gorev;
      if (!gorev || typeof gorev !== "object" || gorev.tur !== "grup") {
        if (typeof d.id === "string") oge.set(d.id, gorev && typeof gorev === "object" ? gorev.tur : undefined);
        continue;
      }
      if (typeof d.id !== "string" || !PARCA_ID.test(d.id) || g.has(d.id)) return false;
      if (Array.isArray(gorev) || Object.keys(gorev).some((k) => k !== "tur")) return false;
      if (typeof d.yazi !== "string" || !d.yazi.trim() || d.yazi.length > GRUP_BASLIK_EN || GRUP_BASLIK_YASAK.test(d.yazi)) return false;
      if (d.parcalar !== undefined) return false;
      g.add(d.id);
    }
    if (g.size > GRUP_SAYFA_EN_COK) return false;
    if (g.size) { if (typeof p.id !== "string") return false; sayfalar.set(p.id, { g, oge }); }
  }
  if (!sayfalar.size) return true; // çerçevesiz (eski) ayar: değişmeden geçer
  for (const k of ["duzenler", "taslaklar"]) {
    for (const duzen of Object.values(V[k] || {})) {
      if (!duzen || typeof duzen !== "object" || !duzen.sayfalar || typeof duzen.sayfalar !== "object") continue;
      for (const [pid, s] of sayfalar) {
        const yerler = Object.prototype.hasOwnProperty.call(duzen.sayfalar, pid) ? duzen.sayfalar[pid] : null;
        if (!yerler || typeof yerler !== "object" || Array.isArray(yerler)) continue;
        const cer = [];
        for (const id of s.g) {
          if (!Object.prototype.hasOwnProperty.call(yerler, id)) continue; // bu cihazın düzeninde yok
          const y = yerler[id];
          if (!y || typeof y !== "object" || !tamSayi(duzen.sutun, 1, DUZEN_SUTUN_EN) || !tamSayi(y.x, 0, DUZEN_SUTUN_EN) || !tamSayi(y.y, 0, DUZEN_SATIR_EN) ||
            !tamSayi(y.w, 1, DUZEN_SUTUN_EN) || !tamSayi(y.h, 1, GRUP_BOY_EN) || y.x + y.w > duzen.sutun) return false;
          cer.push(y);
        }
        for (let i = 0; i < cer.length; i++) {
          for (let j = i + 1; j < cer.length; j++) if (yerKesisir(cer[i], cer[j])) return false;
          let say = 0;
          for (const [id, o] of Object.entries(yerler)) {
            // Bilinmeyen kimlik (silinmiş düğmenin artığı) arayüzde çizilmez, sayılmaz
            if (s.g.has(id) || !s.oge.has(id) || !o || typeof o !== "object" || ![o.x, o.y, o.w, o.h].every(Number.isFinite)) continue;
            if (!yerIcinde(o, cer[i])) continue;
            const tur = s.oge.get(id);
            if (typeof tur !== "string" || !GOREV_TUR.test(tur)) return false; // içindeki öğe bilinen türde olmalı
            if (++say > GRUP_EN_COK) return false;
          }
        }
      }
    }
  }
  return true;
}
// Sayfa deseni (P3; arayuz/turkmorfizm/motifler.js SAYFA_DESENLERI ile aynı liste): sabit adlar dışında değer kabul edilmez
// (desen bir ad; çizim her zaman programın kendi sabit motifinden, veriden SVG/CSS gelmez)
export const SAYFA_DESENLERI = ["tema", "yok", "tunduk", "kocboynuzu", "ulzii", "tamga", "tarak", "koz", "orhun", "yildiz", "kundekari",
  "mukarnas", "gol", "goz", "suyolu", "cintemani", "lale", "servi"];
// Sayfa türü (Z7 B2): sabit adlar, özel panellerden birer tane (ayarlar.js sayfaTurleriGecerli); kimden gelirse gelsin aynı denetim.
// Tür telefonda hangi panelin çizileceğini seçer; işlemlerin yetkisi kendi mesajlarında (ör. Başlat paneli → pencereler.js).
export function vGecerli(V) {
  if (!V || typeof V !== "object" || Array.isArray(V)) return false;
  if (!Array.isArray(V.sayfalar) || V.sayfalar.length > 500) return false;
  if (!V.sayfalar.every((p) => p && typeof p === "object" && !Array.isArray(p))) return false;
  if (!V.sayfalar.every((p) => p.desen === undefined || (typeof p.desen === "string" && SAYFA_DESENLERI.includes(p.desen)))) return false;
  if (!sayfaTurleriGecerli(V.sayfalar)) return false;
  for (const k of V_DIZILER) if (V[k] !== undefined && !Array.isArray(V[k])) return false;
  for (const k of V_NESNELER) if (V[k] !== undefined && (V[k] === null || typeof V[k] !== "object" || Array.isArray(V[k]))) return false;
  if (V.gorevCubugu !== undefined && !gorevCubuguGecerli(V.gorevCubugu)) return false;
  // Cihaz kaydındaki "Bu cihaz ne göstersin" alanları (roller.js): sabit değerler dışında kabul edilmez
  if (Array.isArray(V.cihazlar) && !V.cihazlar.every(gorunumAlanlariGecerli)) return false;
  // Bilgisayarın dil seçimi (MAKRO-PLAN.md §18): "oto" ya da dil kodu; dosyası olmayan kod arayüzde Türkçeye düşer
  if (V.dil !== undefined && (typeof V.dil !== "string" || !/^(oto|[a-z]{2,3}(-[a-z0-9]{2,8})?)$/.test(V.dil))) return false;
  if (!parcalarGecerli(V)) return false;
  if (!gruplarGecerli(V)) return false; // grup çerçevesi (Topuz 2)
  // Düğme listesinin kişisel düzeni (DK 5; dugme-duzeni.js): sınırlar, bilinen kimlikler, güvenilmeyen ad
  if (!dugmeDuzeniGecerli(V)) return false;
  return derinGecerli(V, 0);
}

// Pencere başlıkları telefona gitmez (bölüm 9 madde 13): pencere/oyun yakalama, uygulama sesi gibi kaynakların seçenekleri
// açık pencerelerin başlığını "Başlık:Sınıf:program.exe" biçiminde taşır. Adı ne olursa olsun bu biçimdeki her ayar ve
// seçenek listesi çıkarılır; adı "window" / "capture_window" / "pencere" / "title" içerenler de.
const BASLIK_AD = /window|pencere|title/i;
const BASLIK_DEGER = /:[^:]*\.exe$/i;
function baslikMi(v) { return typeof v === "string" && BASLIK_DEGER.test(v); }
export function basliklariSuz(cevap) {
  if (cevap.ayar && typeof cevap.ayar === "object") {
    for (const [k, v] of Object.entries(cevap.ayar)) if (BASLIK_AD.test(k) || baslikMi(v)) delete cevap.ayar[k];
  }
  if (cevap.listeler && typeof cevap.listeler === "object") {
    for (const [k, l] of Object.entries(cevap.listeler)) {
      if (BASLIK_AD.test(k) || (Array.isArray(l) && l.some((i) => i && (baslikMi(i.deger) || baslikMi(i.ad) || baslikMi(i.value) || baslikMi(i.name))))) delete cevap.listeler[k];
    }
  }
}

// Kaynak ayarı (kaynakOzellik, DT E3): bilgisayar dışına sadece telefondan değiştirilebilen alanlar (obs-ortak.js UZAK_ALANLAR) gider.
// Tarayıcı kaynağı adresi (uyarı servislerinin gizli anahtarı), CSS, dosya yolları, listede olmayan tür telefona hiç gitmez.
export function uzakAyarSuz(cevap) {
  const taban = String(cevap.tur || "").replace(/_v\d+$/, ""), izinli = Object.hasOwn(UZAK_ALANLAR, taban) ? UZAK_ALANLAR[taban] : [];
  for (const alan of ["ayar", "listeler"]) {
    if (cevap[alan] && typeof cevap[alan] === "object") for (const k of Object.keys(cevap[alan])) if (!izinli.includes(k)) delete cevap[alan][k];
  }
}

// obs: ObsBaglanti; P: parça listesi (P.baglanti, P.ekranlar, P.otomasyon, P.makro; açılamamış olan null)
export function komutlarKur({ obs, P }) {
  // Ayarlar → Genel → OBS bağlantısı kartı için (sadece bilgisayar; şifrenin kendisi gönderilmez)
  // OBS başka bir bilgisayarda ve bağlantı şifresizse (ws://) OBS şifresi ev ağında düz gider: bilgisayarda uyarı gösterilir
  function obsUzakSifresiz() {
    const m = /^ws:\/\/([^\s/]+?)(:\d{1,5})?\/?$/i.exec(ayar.obsOtomatik === false ? String(ayar.obsAdres || "") : "");
    return !!m && !/^(localhost|127(\.\d{1,3}){3}|\[::1\])$/i.test(m[1]);
  }
  function obsAyarMesaji() {
    const b = obsWsAyari();
    return { tip: "obsAyar", otomatik: ayar.obsOtomatik !== false, adres: ayar.obsAdres, sifreVar: !!ayar.obsSifre, uzakSifresiz: obsUzakSifresiz(),
      bulunan: b.bulundu ? { acik: b.acik, port: b.port, dogrulama: b.dogrulama } : null,
      bagli: obs.bagli, hata: obs.bagli ? "" : obs.sonHata, hataAnahtar: obs.bagli ? "" : obsHataAnahtari(obs.sonHata), birlikteAc: ayar.obsBirlikteAc === true };
  }

  function calismiyor(ws, ad) { return T(ws, "sunucu.bolumCalismiyor", { bolum: T(ws, "sunucu.bolum." + ad) }); }
  function bolumYok(ws, m, bas, ad) {
    return { tip: "sonuc", id: m.id, ok: false, hata: calismiyor(ws, ad), ms: Date.now() - bas };
  }
  // Bir parçaya giden düğme komutları: tur → [parçanın adı (P), iş]. Yetki ve sınır denetimi her parçanın kendisinde:
  // topuz (O6): ne yapılacağına topuz.js öndeki programın profiline bakarak karar verir · sayac: "sadece bilgisayar ya da şifreli" ve
  // sınırlar sayaclar.js'te · liste (Yayın listesi / Görevler): yetki, sabit işlem listesi ve sıklık listeler.js'te · bilgiBandi:
  // yetki, sabit işlem listesi ve sıklık yayin-ekranlari.js'te · kameraKonum: yetki ve sabit yer listesi sahneler.js'te · medya: yetki,
  // sabit işlem listesi ve sıklık medya.js'te · klasorOgesi (DK Ek 2, DK3): onaylı öğe ve içerik özeti klasor-dugmeleri.js'te yeniden
  // denetlenir; denetlenen exe denetlenen argümanlarla kabuksuz başlatılır (sistem.js programBaslatOku), .url için denetlenen adres açılır ·
  // sesDurdur: ses efektini durdurur (makro.js; sadece durdurur) · fotoAl / klipAl (foto-klip.js, T): sabit iki işlem; şifresiz bağlantı
  // kontrolü komutun başında, kilitli cihaz yonetici.js'te.
  const PARCA_KOMUTLARI = {
    topuz: ["topuz", (ws, veri) => P.topuz.bas(ws, veri)],
    sayac: ["sayaclar", (ws, veri) => P.sayaclar.islem(ws, veri)],
    liste: ["listeler", (ws, veri) => P.listeler.islem(ws, veri)],
    bilgiBandi: ["yayinEkranlari", (ws, veri) => P.yayinEkranlari.islem(ws, veri)],
    kameraKonum: ["sahneler", (ws, veri) => P.sahneler.kameraKonum(ws, veri)],
    medya: ["medya", (ws, veri) => P.medya.komut(ws, veri)],
    klasorOgesi: ["klasorDugmeleri", (ws, veri) => P.klasorDugmeleri.calistir(ws, veri)],
    sesDurdur: ["makro", () => P.makro.sesDurdur()],
    fotoAl: ["fotoKlip", (ws, veri, tur) => P.fotoKlip.komut(ws, tur)],
    klipAl: ["fotoKlip", (ws, veri, tur) => P.fotoKlip.komut(ws, tur)],
  };
  // Hata yalıtımı: bir bölümün mesaj işleyicisi hata verirse (hemen ya da sonradan) sadece o bölüm etkilenir;
  // hata bölümün adıyla kayda yazılır, bağlantı ve öbür bölümler çalışmaya devam eder (MAKRO-PLAN.md §18).
  async function bolumde(ad, is) {
    try { return await is(); } catch (h) { parcaHatasi(ad, h); return undefined; }
  }

  // Kilitli cihazdan gelen ve reddedilen tetik: komuta cevap verilir, sık gelenler (tekerlek, dokunmatik) sessizce düşer
  function kilitReddet(ws, m, sebep) {
    if (m.tip === "komut") return gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: sebep, ms: 0 });
    if (m.tip === "modSec") return gonder(ws, { tip: "modSecSonuc", ok: false, hata: sebep });
    if (m.tip === "pencereIslem") return gonder(ws, { tip: "pencereSonuc", ok: false, hata: sebep });
    // Program geçişi (E2 7. madde), OBS mikseri ve yönetici işlemi: arayüzün o istek için beklediği red cevabı
    if (m.tip === "gecisListesi") return gonder(ws, { tip: "gecisListesi", ok: false, liste: [], hata: sebep });
    if (m.tip === "gecisSec") return gonder(ws, { tip: "gecisSonuc", ok: false, hata: sebep });
    if (m.tip === "gecisPencere") return gonder(ws, { tip: "gecisPencereSonuc", ok: false, hata: sebep });
    if (m.tip === "mikserSes" || m.tip === "mikserSessiz") return gonder(ws, { tip: "mikserRed", sebep });
    if (m.tip === "sahneOlustur") return gonder(ws, { tip: "sahneOlusturSonuc", ok: false, hata: sebep });
    if (m.tip === "sahneSablonKaydet" || m.tip === "sahneSablonSil") return gonder(ws, { tip: "sahneSablonSonuc", istek: Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined, ok: false, hata: sebep });
    if (m.tip === "yoneticiIslem") return gonder(ws, { tip: "yoneticiSonuc", istek: typeof m.istek === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(m.istek) ? m.istek : "", ok: false, hata: sebep });
  }

  // Rolü tanım yazmaya yetmeyen cihazın ayar kaydı reddi: bağlantı başına bir kez kayda yazılır
  function redKaydiYaz(ws) {
    if (ws.rolRedYazildi) return; ws.rolRedYazildi = true;
    kayit.uyari("Tanım yazma yetkisi olmayan cihazın ayar değişikliği yok sayıldı (rol: " + cihazRolu(ws) + ")", `${ws.cihaz.ad} (${ws.adres})`);
  }

  // boyut: mesajın ham uzunluğu (bayt; baglanti.js)
  // "Cihazı dene" bağlantısı (baglanti.js denemeGiris; iş kartı R): izinli liste, varsayılan kapalı. Hiçbir tetik çalışmaz,
  // hiçbir tanım ya da ayar yazılmaz, hiçbir parçaya iletilmez. Düğmeye basınca arayüz basılma hareketini göstersin diye "komut"a
  // çalıştırmadan "tamam (deneme)" cevabı gider; mod seçme reddedilir; geri kalan her şey (kayıt, tekerlek, dokunmatik, ölçü/duruş
  // bildirimi, panel durumu, istekler) sessizce düşer: cihaz listesine, yönetici listesine, ortak ayara hiçbir iz bırakmaz.
  function denemeMesaji(ws, m) {
    if (m.tip === "dil") { if (dilGecerli(m.kod)) ws.dil = m.kod; return; }
    if (m.tip === "komut") return gonder(ws, { tip: "sonuc", id: m.id, ok: true, deneme: true, ms: 0 });
    if (m.tip === "modSec") return gonder(ws, { tip: "modSecSonuc", ok: false, hata: T(ws, "sunucu.denemeCalismaz") });
  }

  // Cihazda kapalı bölümden gelen isteğin cevabı (roller.js mesajBolumu): her isteğe arayüzün beklediği türden red
  function bolumRedCevabi(m, hata) {
    if (m.tip === "komut") return { tip: "sonuc", id: m.id, ok: false, hata, ms: 0 };
    if (m.tip.startsWith("mikser")) return { tip: "mikserRed", sebep: hata };
    if (m.tip.startsWith("vm")) return { tip: "vmRed", sebep: hata };
    if (m.tip === "ayarGecmisi" || m.tip === "ayarGeriAl") return { tip: "ayarGecmisiSonuc", ok: false, hata };
    if (m.tip === "fotoKlipAyar") return { tip: "fotoKlipSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok: false, hata };
    if (m.tip === "olayBildirimAyar") return { tip: "olayBildirimSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok: false, hata };
    if (m.tip === "sohbetKomutKaydet") return { tip: "sohbetKomutSonuc", ok: false, hata };
    if (m.tip === "uyariDene") return { tip: "uyariSonuc", istek: Number.isSafeInteger(m.istek) ? m.istek : undefined, ok: false, hata };
    if (m.tip === "sahneOlustur") return { tip: "sahneOlusturSonuc", ok: false, hata };
    return { tip: "cihazRolSonuc", ok: false, hata }; // cihazListesi, cihazRol, cihazGoster, cihazIptal (Ayarlar → Cihazlar)
  }

  async function isle(ws, m, boyut = 0) {
    // Deneme bağlantısı her şeyden önce ayrılır: aşağıdaki hiçbir yola girmez (işaret sadece kısar)
    if (ws.deneme) return denemeMesaji(ws, m);
    // Bu cihazın dili (dil/dil.js): sadece telefona giden yazıları etkiler; yetki gerekmez, bilinmeyen kod yok sayılır
    if (m.tip === "dil") { if (dilGecerli(m.kod)) ws.dil = m.kod; return; }
    // Hata günlüğü (hata-gunlugu.js): arayüzün hata kaydı kilit denetiminden önce (kilitli cihazın hatası da yazılır);
    // okuma ve süre ayarı kendi yetki denetiminden geçer. "Bu cihaz ne göstersin" denetimi (aşağıda) bunlara bakmaz: günlük
    // telefonda hiçbir bölümden açılmaz (Hata Ayıklama sadece bilgisayarda; ortak.js ayarSekmeleri), okumayı rol sınırlar.
    if (P.gunluk && P.gunluk.TIPLER.includes(m.tip)) return bolumde("gunluk", () => P.gunluk.mesaj(ws, m, boyut));
    // Yayın performans özeti (performans.js; HG 4. parça): kendi yetki denetimi (okuma bilgisayar ve Sahip; Normal ve Kilitli okuyamaz)
    if (P.performans && P.performans.TIPLER.includes(m.tip)) return bolumde("performans", () => P.performans.mesaj(ws, m));
    // "Az önce ne oldu" izi (kayit.js): gelen mesajın sadece türü, içeriği değil
    kayit.adim(`${ws.yerel ? "bilgisayar" : "cihaz"} ${m.tip === "komut" ? "komut:" + String(m.tur || "").slice(0, 32) : String(m.tip).slice(0, 32)}`);
    // Cihaz kilidi sunucuda (yonetici.js kilitDenetle): kilitli telefonun panel/makro tetikleri kilitli panelle sınırlı.
    // Bilgisayarın kendisi denetlenmez. Yönetici parçası açılamadıysa kilit sadece arayüzde kalır (kayıtta parça hatası görünür).
    if (P.yonetici && !ws.yerel) {
      const red = P.yonetici.kilitDenetle(ws, m);
      if (red) return kilitReddet(ws, m, red);
      // "Bu cihaz ne göstersin" (roller.js mesajBolumu): cihazda kapalı bölümün işi kabul edilmez
      const kapali = P.yonetici.bolumDenetle(ws, m);
      // Cevap, arayüzün o istek için zaten beklediği red cevabıdır (bekleyen bir şey kalmaz); içinde sadece "bölüm kapalı" sözü var
      if (kapali) return gonder(ws, bolumRedCevabi(m, kapali.sebep));
    }
    if (m.tip === "ayarlarKaydet") {
      // Ortak ayarı sadece bilgisayar ya da şifreli bağlantı yazar (bölüm 9 madde 12); reddedilen cihaza güncel ayar geri gider
      if (!ws.yerel && !ws.sifreli) {
        if (!ws.ayarRedYazildi) { ws.ayarRedYazildi = true; kayit.uyari("Şifresiz bağlantıdan gelen ayar kaydı reddedildi", `${ws.cihaz.ad} (${ws.adres})`); }
        return gonder(ws, ayarMesaji({ cakisma: true }));
      }
      if (boyut > AYAR_EN_BUYUK) {
        kayit.uyari("Çok büyük ayar kaydı reddedildi", `${ws.cihaz.ad}: ${Math.round(boyut / 1048576)} MB`);
        return gonder(ws, ayarMesaji({ cakisma: true, sebep: T(ws, "sunucu.ayarCokBuyuk") }));
      }
      const bekle = (ws.ayarSon || 0) + AYAR_ARALIK_MS - Date.now();
      if (bekle > 0) {
        // Arada gelen eski kayıt düşer, sadece en yenisi yazılır
        const ilk = !ws.ayarBekleyen;
        ws.ayarBekleyen = { m, boyut };
        if (ilk) setTimeout(() => {
          const b = ws.ayarBekleyen; ws.ayarBekleyen = null;
          if (b && ws.yetkili) isle(ws, b.m, b.boyut).catch((h) => kayit.hata("[komutlar] Bekletilen ayar kaydı yazılamadı", h.message));
        }, bekle);
        return;
      }
      ws.ayarSon = Date.now();
      if (!vGecerli(m.V)) {
        kayit.uyari("Biçimi bozuk ayar kaydı reddedildi", ws.cihaz.ad);
        return gonder(ws, ayarMesaji({ cakisma: true }));
      }
      const ortak = ortakAl();
      // Cihaz eski bir sürümün üstüne yazmaya çalışıyorsa (o arada başka cihaz kaydetmiş) reddedilir ve güncel ayarlar geri gider
      if (typeof m.temel === "number" && m.temel !== ortak.surum && ortak.V) {
        kayit.uyari("Eski ayarların güncel ayarların üstüne yazılması engellendi", ws.cihaz.ad);
        return gonder(ws, ayarMesaji({ cakisma: true }));
      }
      // Rol (roller.js): Normal ve Kilitli cihaz ortak ayarı yazamaz; sadece kendi ölçü/ekran kaydı kabul edilir.
      if (!tanimYazabilir(ws)) {
        const r = kendiKaydi(ortak.V, m.V, ws.cihaz.id);
        const sebep = r.reddedildi && !ws.rolUyari ? T(ws, "sunucu.sadeceDugme") : undefined;
        if (r.reddedildi) { ws.rolUyari = true; redKaydiYaz(ws); }
        if (!r.V) return gonder(ws, r.reddedildi ? ayarMesaji({ cakisma: true, sebep }) : { tip: "ayarlarKaydedildi", surum: ortak.surum });
        m.V = r.V;
        ortakKoy({ surum: ortak.surum + 1, V: m.V, degistiren: ws.cihaz.ad, zaman: new Date().toISOString() });
        ayarlariYaz();
        gonder(ws, r.reddedildi ? ayarMesaji({ cakisma: true, sebep }) : { tip: "ayarlarKaydedildi", surum: ortakAl().surum });
        ayarlariHerkeseGonder(ws);
        return;
      }
      // Cihaz kilidi, cihaz görevi, gruplar ve yöneticiler telefondan değiştirilemez (yonetici.js korunanlariKoru):
      // telefonun kaydındaki bu alanlar sunucudaki haliyle değiştirilir; geri alındıysa telefona da güncel hali gider.
      let geriAlindi = P.yonetici ? P.yonetici.ayarKaydiDenetle(ws, ortak.V, m.V) : false;
      // Program otomasyonu ya da tetikleyicisi olan otomasyonun kaydı da telefondan değişmez (otomasyon.js vKoru)
      if (!ws.yerel && P.otomasyon && P.otomasyon.vKoru(ortak.V, m.V)) geriAlindi = true;
      gecmiseYaz(ortak, ws.cihaz.ad); // ayar geçmişi (ayar-gecmisi.js): sadece tanım yazan kayıtlar
      ortakKoy({ surum: ortak.surum + 1, V: m.V, degistiren: ws.cihaz.ad, zaman: new Date().toISOString() });
      ayarlariYaz();
      parcadaCalistir(P.ekranlar, "ekranlar", (e) => e.ayarlarKaydedildi(m.V));
      gonder(ws, { tip: "ayarlarKaydedildi", surum: ortakAl().surum });
      if (geriAlindi) gonder(ws, ayarMesaji());
      ayarlariHerkeseGonder(ws);
      parcadaCalistir(P.yonetici, "yonetici", (y) => y.durumYayinla());
      return;
    }

    // Ayar geçmişi ve geri al: bilgisayar ve Sahip cihaz (ayar-gecmisi.js). Geri alınan hal de korunan alanlardan geçer.
    if (m.tip === "ayarGecmisi" || m.tip === "ayarGeriAl") {
      if (!tanimYazabilir(ws)) {
        redKaydiYaz(ws);
        return gonder(ws, { tip: "ayarGecmisiSonuc", ok: false, hata: T(ws, "sunucu.gecmisYetki") });
      }
      if (m.tip === "ayarGecmisi") return gonder(ws, { tip: "ayarGecmisi", liste: gecmisListesi() });
      const ortak = ortakAl();
      let V;
      try { V = gecmisOku(m.no); kalkanTurleriAyikla(V); if (!vGecerli(V)) throw dilHatasi("sunucu.komutlar.surumDosyasiBozuk"); }
      catch (h) { return gonder(ws, { tip: "ayarGecmisiSonuc", ok: false, hata: hataYazisi(ws, h) }); }
      if (P.yonetici) P.yonetici.ayarKaydiDenetle(ws, ortak.V, V);
      if (!ws.yerel && P.otomasyon) P.otomasyon.vKoru(ortak.V, V);
      gecmiseYaz(ortak, ws.cihaz.ad, false);
      ortakKoy({ surum: ortak.surum + 1, V, degistiren: ws.cihaz.ad, zaman: new Date().toISOString() });
      ayarlariYaz();
      kayit.bilgi("Ayarlar eski bir sürüme geri alındı", `${ws.cihaz.ad}`);
      parcadaCalistir(P.ekranlar, "ekranlar", (e) => e.ayarlarKaydedildi(V));
      ayarlariHerkeseGonder(null);
      parcadaCalistir(P.yonetici, "yonetici", (y) => y.durumYayinla());
      gonder(ws, { tip: "ayarGecmisiSonuc", ok: true });
      return gonder(ws, { tip: "ayarGecmisi", liste: gecmisListesi() });
    }

    // Telefon kendi modelini bildirdi (Android Chrome verirse): kaydedilmez, kayda yazılmaz, sadece bilgisayardaki Düzenleyici'ye iletilir
    if (m.tip === "cihazModel" && !ws.yerel) {
      const model = typeof m.model === "string" ? m.model.replace(/[^\p{L}\p{N} ._()+-]/gu, "").trim().slice(0, 60) : "";
      if (!model || model === ws.model) return;
      ws.model = model;
      for (const w of wss.clients) if (w.yetkili && w.yerel) gonder(w, { tip: "cihazModel", id: ws.cihaz.id, model });
      return;
    }
    // Telefon dik/yatay çevrildi: kaydedilmez, sadece bilgisayardaki Düzenleyici'ye iletilir
    if (m.tip === "durus" && !ws.yerel) {
      ws.durus = m.durum === "yatay" ? "yatay" : "dikey";
      for (const w of wss.clients) if (w.yetkili && w.yerel) gonder(w, { tip: "cihazDurus", id: ws.cihaz.id, durum: ws.durus });
      return;
    }

    // Eşleşmiş cihazların listesi ve yetki kaldırma: sadece bilgisayarın kendisi
    // Eşleşmiş cihazlar: bilgisayar ve Sahip cihaz görür; yetki kaldırma ve rol DÜŞÜRME ikisi de yapar (kayıp telefon için
    // bilgisayara gitmek gerekmesin). Sahip rolü verme sadece bilgisayardan: çalınan cihaz kendine ya da başkasına sahip veremez.
    if (m.tip === "cihazListesi" && tanimYazabilir(ws)) return gonder(ws, P.baglanti.cihazListesi());
    if (m.tip === "cihazIptal" && tanimYazabilir(ws)) {
      if (!ws.yerel) kayit.uyari("Sahip cihaz bir cihazın yetkisini kaldırdı", `${ws.cihaz.ad} (${ws.adres})`);
      P.baglanti.cihazIptal(String(m.id || ""));
      return P.baglanti.yerelListeGonder();
    }
    if (m.tip === "cihazRol") {
      const id = String(m.id || ""), rol = m.rol;
      if (!rolGecerli(rol) || !tanimYazabilir(ws) || (!ws.yerel && rol === "sahip")) {
        kayit.uyari("Cihaz rolü değiştirme isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres}) → ${String(rol).slice(0, 10)}`);
        return gonder(ws, { tip: "cihazRolSonuc", ok: false, hata: T(ws, "sunucu.rolYetki") });
      }
      P.baglanti.rolDegistir(id, rol, ws.yerel ? "Bilgisayar" : ws.cihaz.ad);
      return gonder(ws, { tip: "cihazRolSonuc", ok: true });
    }
    // Klavye izni (iş kartı E2; roller.js klavyeKullanabilir): Normal cihaza sadece bilgisayarın kendisi verir ya da kaldırır
    // (Sahip rolü verme gibi). Cihazın kendisi ve Sahip cihaz değiştiremez; izin cihazlar.json'da durur (ortak ayar, geçmiş, yedek dışı).
    if (m.tip === "cihazKlavye") {
      const id = typeof m.id === "string" ? m.id.slice(0, 64) : "";
      if (!ws.yerel) {
        kayit.uyari("Klavye izni değiştirme isteği reddedildi (sadece bilgisayardan)", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`);
        return gonder(ws, { tip: "cihazRolSonuc", ok: false, hata: T(ws, "sunucu.klavyeIzniYetki") });
      }
      if (typeof m.acik !== "boolean" || !P.baglanti.cihazVar(id)) return gonder(ws, { tip: "cihazRolSonuc", ok: false, hata: T(ws, "sunucu.klavyeIzniCihazYok") });
      P.baglanti.klavyeIzniDegistir(id, m.acik);
      return gonder(ws, { tip: "cihazRolSonuc", ok: true });
    }
    // "Bu cihaz ne göstersin" (iş kartı CC): bilgisayar ya da Sahip (tanimYazabilir); cihaz kendi görünümünü değiştiremez.
    // Yetki, doğrulama, kayıt ve yayın yonetici.js gorunumYaz'da (tek yol: kimden gelirse gelsin aynı doğrulama)
    if (m.tip === "cihazGoster") {
      if (P.yonetici) return P.yonetici.gorunumYaz(ws, m);
      return gonder(ws, { tip: "cihazRolSonuc", ok: false, hata: tanimYazabilir(ws) ? calismiyor(ws, "yonetici") : T(ws, "sunucu.gorunumYetki") });
    }
    // Yeni cihaz eşleşme onayı ("İzin ver" / "Reddet") ve rol seçimi: sadece bilgisayarın kendisi
    if (m.tip === "eslesmeKarar" && ws.yerel) return P.baglanti.eslesmeKarar(m.no, m.izin === true, rolGecerli(m.rol) ? m.rol : "normal");
    // İlk açılış karşılaması bitti/atlandı (ilk-acilis.js): sadece bilgisayarın kendisi
    if (m.tip === "karsilamaBitti") { if (ws.yerel && !ws.deneme) karsilamaBitir(); return; }
    // "Windows ağ ayarını aç" (Ortak ağ uyarısı): sabit adres, sadece bilgisayarın kendisi
    if (m.tip === "agAyariAc") {
      if (!ws.yerel || ws.deneme) return;
      import("./sistem.js").then((s) => s.agAyariAcOku()).catch((h) => kayit.uyari("Windows ağ ayarı açılamadı", h && h.message));
      return gonder(ws, P.baglanti.agMesaji());
    }
    // "OBS'i bağla" (gold 13; ilk-acilis.js): OBS'in kendi ayar dosyasına yazar, sadece bilgisayarın kendisi. Sonuçta şifre yok.
    if (m.tip === "obsBagla") {
      if (!ws.yerel || ws.deneme) {
        kayit.uyari("Bilgisayar dışından gelen \"OBS'i bağla\" isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`);
        return gonder(ws, { tip: "obsBaglaSonuc", durum: "yetki" });
      }
      return obsBagla().then((r) => {
        if (r.durum === "baglandi" || r.durum === "hazir" || r.durum === "sifresiz") {
          if (ayar.obsOtomatik === false) { ayar.obsOtomatik = true; try { ayarYaz(); } catch (h) { kayit.hata("Ayar kaydedilemedi", h.message); } }
          obs.yeniden();
        }
        gonder(ws, { tip: "obsBaglaSonuc", durum: r.durum, obsAcildi: !!r.obsAcildi });
        for (const w of wss.clients) if (w.yetkili && w.yerel) gonder(w, obsAyarMesaji());
      }, (h) => { kayit.hata("OBS'i bağla yapılamadı", h && h.message); gonder(ws, { tip: "obsBaglaSonuc", durum: "hata" }); });
    }
    // OBS bağlantı ayarı: sadece bilgisayarın kendisi
    if (m.tip === "obsAyar" && ws.yerel) return gonder(ws, obsAyarMesaji());
    if (m.tip === "obsAyarKaydet" && ws.yerel) {
      const adres = String(m.adres || "").trim();
      if (m.otomatik === false && !/^wss?:\/\/[^\s/]+(:\d{1,5})?\/?$/.test(adres)) return gonder(ws, { ...obsAyarMesaji(), kayitHata: T(ws, "sunucu.obsAdresBicimi") });
      ayar.obsOtomatik = m.otomatik !== false;
      if (adres) ayar.obsAdres = adres;
      if (typeof m.sifre === "string") { ayar.obsSifre = m.sifre.slice(0, 200); obsSifreDegisti(); } // diske şifreli yazılır (ayarlar.js ayarYaz)
      try { ayarYaz(); } catch (h) { return gonder(ws, { ...obsAyarMesaji(), kayitHata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) }); }
      kayit.bilgi("OBS bağlantı ayarı değişti", ayar.obsOtomatik ? "OBS'ten otomatik" : ayar.obsAdres);
      if (obsUzakSifresiz()) kayit.uyari("OBS başka bir bilgisayarda ve bağlantı şifresiz (ws://): OBS şifresi ev ağında düz gider");
      obs.yeniden();
      return gonder(ws, obsAyarMesaji());
    }
    // "OBS'i programla birlikte aç" (açılışta sunucu.js uygular): sadece bilgisayarın kendisi. Sadece açık/kapalı; yol alınmaz.
    if (m.tip === "obsBirlikteAc" && ws.yerel) {
      ayar.obsBirlikteAc = m.acik === true;
      try { ayarYaz(); } catch (h) { return gonder(ws, { ...obsAyarMesaji(), kayitHata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) }); }
      kayit.bilgi("OBS'i programla birlikte açma " + (ayar.obsBirlikteAc ? "açıldı" : "kapatıldı"));
      for (const w of wss.clients) if (w.yetkili && w.yerel) gonder(w, obsAyarMesaji()); // bilgisayardaki bütün pencereler aynı anda
      return;
    }
    // Eşleştirme adresi (QR'ın içi): sadece bilgisayarın kendisi
    // Sertifika geçişini beklemeden bitir (Ayarlar → Cihazlar; sadece bilgisayar): yeni CA'yı yüklememiş telefonlar yönlendirilir
    if (m.tip === "sertifikaGecisBitir" && ws.yerel) return gonder(ws, P.baglanti.sertifikaGecisBitir());
    if (m.tip === "eslestirmeAdresi" && ws.yerel) {
      return gonder(ws, { tip: "eslestirmeAdresi", adres: P.baglanti.eslestirmeAdresi(), bitis: P.baglanti.kodBitis() });
    }

    // Makro tanımlarını kaydetme ve ses aygıtı/program listesi: "sadece bilgisayar" kontrolü makro.js'te (reddedilen istek kayda yazılır)
    if (m.tip === "makrolarKaydet" || m.tip === "makroSesListesi" || m.tip === "makroProgramListesi") {
      if (P.makro) await bolumde("makro", () => P.makro.mesaj(ws, m));
      else if (m.tip === "makrolarKaydet") gonder(ws, { tip: "makroKayitSonuc", ok: false, hata: calismiyor(ws, "makro") });
      return;
    }

    // Sanal topuz profilleri (topuz.js, O6): "bilgisayar ya da Sahip" kontrolü orada
    if (m.tip === "topuzKaydet" || m.tip === "topuzSabitle") {
      if (P.topuz) await bolumde("topuz", () => P.topuz.mesaj(ws, m));
      else gonder(ws, { tip: m.tip === "topuzSabitle" ? "topuzSabitSonuc" : "topuzKayitSonuc", ok: false, hata: calismiyor(ws, "topuz") });
      return;
    }

    // Otomasyon tanımları (program otomasyonu adımları, tetikleyiciler): "sadece bilgisayar" kontrolü otomasyon.js'te
    if (m.tip === "otomasyonTanimKaydet") {
      if (P.otomasyon) await bolumde("otomasyon", () => P.otomasyon.mesaj(ws, m));
      else gonder(ws, { tip: "otomasyonTanimSonuc", ok: false, hata: calismiyor(ws, "otomasyon") });
      return;
    }

    // Program bağlama, modlar, otomatik geçiş, öndeki program: programlar.js. "Sadece bilgisayar" (tanım yazma, program listeleri,
    // canlı gösterge) ve "sadece şifreli" (mod seçme) kontrolleri orada; reddedilen istek kayda yazılır.
    // Program geçişi (gecisListesi / gecisSec, 4d): "sadece bilgisayar ya da şifreli" kontrolü de orada (gecisMesaji).
    if (P.programlar && P.programlar.TIPLER.includes(m.tip)) {
      try { P.programlar.mesaj(ws, m); } catch (h) { kayit.hata("[programlar] Mesaj işlenemedi", h.message); }
      return;
    }
    if (!P.programlar && m.tip === "programTanimKaydet") return gonder(ws, { tip: "programKayitSonuc", ok: false, hata: calismiyor(ws, "programlar") });

    // Yönetici cihaz (yonetici.js): yönetici işlemleri, yöneticinin listesi, telefonun "şu an bu paneldeyim" bildirimi.
    // "Sadece bilgisayar ya da şifreli", "gönderen bu grupta yönetici mi", hedef/panel listede mi, sıklık ve kayıt orada.
    if (P.yonetici && P.yonetici.TIPLER.includes(m.tip)) {
      try { P.yonetici.mesaj(ws, m); } catch (h) { kayit.hata("[yonetici] Mesaj işlenemedi", h.message); }
      return;
    }

    // Medya kontrolü (medya.js): "medyaIste" sadece durum ister (herkes); komutlar aşağıda "medya" komutunda
    if (P.medya && P.medya.TIPLER.includes(m.tip)) return bolumde("medya", () => P.medya.mesaj(ws, m));

    // Voicemeeter (voicemeeter.js, 4b): durum isteği herkes; "sadece bilgisayar ya da şifreli" + kilit (vmIslem), "sadece bilgisayar"
    // (ayar dosyası ekleme) ve "bilgisayar ya da Sahip" (çıkarma) kontrolleri orada
    if (P.voicemeeter && P.voicemeeter.TIPLER.includes(m.tip)) return bolumde("voicemeeter", () => P.voicemeeter.mesaj(ws, m));

    // Görev çubuğu widget'ları (widgetlar.js): sadece okuma isteği; veri sadece bilgisayara ve şifreli bağlantıya gider
    if (P.widgetlar && P.widgetlar.TIPLER.includes(m.tip)) return bolumde("widgetlar", () => P.widgetlar.mesaj(ws, m));
    // Pencereler paneli (pencereler.js, iş kartı L): öne getir / ekrana taşı / Başlat'tan aç. Şifreli bağlantı, sunucunun listelediği
    // kimlikler, sabit yerleşim adları orada; Kilitli cihaz yukarıda (yonetici.js kilitDenetle) kesilir.
    if (P.pencereler && P.pencereler.TIPLER.includes(m.tip)) return bolumde("pencereler", () => P.pencereler.mesaj(ws, m));
    // Klasörden düğme (klasor-dugmeleri.js, DK Ek 2): klasör seçme, liste, onay SADECE bilgisayardan (denetim orada)
    if (P.klasorDugmeleri && P.klasorDugmeleri.TIPLER.includes(m.tip)) return bolumde("klasorDugmeleri", () => P.klasorDugmeleri.mesaj(ws, m));
    // Yonga Kütüphanesi (yonga-kutuphanesi.js, DK Ek 3): liste ve dosya bilgisayar + Sahip, "Klasörü aç" sadece bilgisayar (denetim orada)
    if (P.yongaKutuphanesi && P.yongaKutuphanesi.TIPLER.includes(m.tip)) return bolumde("yongaKutuphanesi", () => P.yongaKutuphanesi.mesaj(ws, m));
    // Bağlantı merkezi (baglantilar.js, X): durum herkese; aç/kapa ve bağlantı bilgisi sadece bilgisayardan (denetim orada)
    if (P.baglantilar && P.baglantilar.TIPLER.includes(m.tip)) return bolumde("baglantilar", () => P.baglantilar.mesaj(ws, m));
    // Sohbet akışı (sohbet.js, PB): sadece okuma; kimin alacağı orada (bilgisayar, şifreli cihaz, kilitsiz, Sohbet bölümü açık)
    if (P.sohbet && P.sohbet.TIPLER.includes(m.tip)) return bolumde("sohbet", () => P.sohbet.mesaj(ws, m));
    // Olay bildirimleri (olay-bildirim.js, PB 4a): ayar herkese; değiştirmek tanım yazabilen cihaz (denetim orada)
    if (P.olayBildirim && P.olayBildirim.TIPLER.includes(m.tip)) return bolumde("olayBildirim", () => P.olayBildirim.mesaj(ws, m));
    // Sohbet komutları (sohbet-komutlari.js, PB 5b): liste herkese; yazmak tanım yazabilen cihaz (denetim orada)
    if (P.sohbetKomutlari && P.sohbetKomutlari.TIPLER.includes(m.tip)) return bolumde("sohbetKomutlari", () => P.sohbetKomutlari.mesaj(ws, m));
    // Uyarılar (uyarilar.js, PB 4b): tanım bilgisayar/Sahip, Dene ayrıca şifreli/yerel; durum Sohbet'i alabilene (denetim orada)
    if (P.uyarilar && P.uyarilar.TIPLER.includes(m.tip)) return bolumde("uyarilar", () => P.uyarilar.mesaj(ws, m));
    // Foto ve klip (foto-klip.js, T): durum herkese; ayarı tanım yazabilen cihaz değiştirir (denetim orada)
    if (P.fotoKlip && P.fotoKlip.TIPLER.includes(m.tip)) return bolumde("fotoKlip", () => P.fotoKlip.mesaj(ws, m));
    // Çoklu yayın (coklu-yayin.js, U): durum herkese; aç/kapa, adres ve yayın anahtarı sadece bilgisayardan (denetim orada)
    if (P.cokluYayin && P.cokluYayin.TIPLER.includes(m.tip)) return bolumde("cokluYayin", () => P.cokluYayin.mesaj(ws, m));

    // "Yeni sürüm var" haberi (surum-bildirimi.js, YD C): durum ve anahtar sadece bilgisayarın kendisi (denetim orada)
    if (P.surumBildirimi && P.surumBildirimi.TIPLER.includes(m.tip)) return bolumde("surumBildirimi", () => P.surumBildirimi.mesaj(ws, m));

    // Ses mikseri (mikser.js): "sadece bilgisayar" (işaret, uyarı ayarı) ve "sadece bilgisayar ya da şifreli" (ses, sessiz) kontrolleri orada
    if (P.mikser && P.mikser.TIPLER.includes(m.tip)) return bolumde("mikser", () => P.mikser.mesaj(ws, m));

    // Kısayol çekme (kisayollar.js): kurulu programlar ve kısayol listesi; "sadece bilgisayar" kontrolü orada
    // istek: arayüzün istek numarası; hata cevabında da döner ki arayüz süre dolmasını beklemeden hatayı göstersin
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (m.tip === "kisayolProgramlari" || m.tip === "kisayolListesi") {
      if (P.kisayollar) { try { P.kisayollar.mesaj(ws, m); } catch (h) { kayit.hata("[kisayollar] Mesaj işlenemedi", h.message); gonder(ws, { tip: "kisayolHata", istek, hata: T(ws, "sunucu.kisayolOkunamadi") }); } }
      else gonder(ws, { tip: "kisayolHata", istek, hata: calismiyor(ws, "kisayollar") });
      return;
    }

    // Sahne şablonları (sahneler.js): şablon bilgisi, yeni sahne kurma, kendi şablonunu kaydetme/silme; yetki kontrolü orada
    if (m.tip === "sahneBilgi" || m.tip === "sahneOlustur" || m.tip === "sahneSablonKaydet" || m.tip === "sahneSablonSil") {
      if (P.sahneler) await P.sahneler.mesaj(ws, m);
      else gonder(ws, { tip: { sahneBilgi: "sahneBilgi", sahneOlustur: "sahneOlusturSonuc" }[m.tip] || "sahneSablonSonuc", istek, ok: false, hata: calismiyor(ws, "sahneler") });
      return;
    }

    // Kendini dene (dene.js): tehlikesiz deneme raporu; "sadece bilgisayar" kontrolü orada
    if (m.tip === "kendiniDene") {
      if (P.dene) { try { await P.dene.mesaj(ws, m); } catch (h) { kayit.hata("[dene] Mesaj işlenemedi", h.message); gonder(ws, { tip: "deneSonuc", istek, hata: T(ws, "sunucu.denemeYapilamadi") }); } }
      else gonder(ws, { tip: "deneSonuc", istek, hata: calismiyor(ws, "dene") });
      return;
    }

    // Test botu (test-botu.js, iş kartı KT): onaylı gerçek denemeler; "sadece bilgisayar" kontrolü orada
    if (P.testBotu && P.testBotu.TIPLER.includes(m.tip)) return bolumde("testBotu", () => P.testBotu.mesaj(ws, m));
    if (!P.testBotu && m.tip === "testBotu") return gonder(ws, { tip: "testBotuSonuc", istek, hata: calismiyor(ws, "testBotu") });

    // Sorun bildir (sorun-bildir.js, 8b): raporu hazırlayıp sadece bilgisayara gönderir; "sadece bilgisayar" kontrolü orada
    if (P.sorun && P.sorun.TIPLER.includes(m.tip)) return bolumde("sorun", () => P.sorun.mesaj(ws, m));
    if (!P.sorun && m.tip === "sorunRapor") return gonder(ws, { tip: "sorunRapor", ok: false, hata: calismiyor(ws, "sorun") });
    // Güvenlik raporu (guvenlik-raporu.js, V §8): "sadece bilgisayar" kontrolü orada
    if (P.guvenlikRaporu && P.guvenlikRaporu.TIPLER.includes(m.tip)) return bolumde("guvenlikRaporu", () => P.guvenlikRaporu.mesaj(ws, m));
    if (!P.guvenlikRaporu && m.tip === "guvenlikRaporu") return gonder(ws, { tip: "guvenlikRaporu", ok: false, hata: calismiyor(ws, "guvenlikRaporu") });

    // Yedek / geri yükle (yedek.js, 6b): "sadece bilgisayar" kontrolü orada
    if (m.tip === "yedekDurum" || m.tip === "yedekIndir" || m.tip === "yedekYukle" || m.tip === "yedekGeriDon" || m.tip === "verileriSifirla") {
      if (P.yedek) { try { P.yedek.mesaj(ws, m); } catch (h) { kayit.hata("[yedek] Mesaj işlenemedi", h.message); } }
      else gonder(ws, { tip: "yedekSonuc", ok: false, hata: calismiyor(ws, "yedek") });
      return;
    }

    // Sayaç tanımı kaydetme (sayaclar.js): "sadece bilgisayar" kontrolü orada
    if (m.tip === "sayacKaydet") {
      if (P.sayaclar) await bolumde("sayaclar", () => P.sayaclar.mesaj(ws, m));
      else gonder(ws, { tip: "sayacKayitSonuc", ok: false, hata: calismiyor(ws, "sayaclar") });
      return;
    }

    // Yayın listesi tanımı ve madde düzenleme (listeler.js): "sadece bilgisayar" kontrolü orada
    if (m.tip === "listeKaydet" || m.tip === "listeMadde") {
      if (P.listeler) P.listeler.mesaj(ws, m);
      else gonder(ws, { tip: m.tip === "listeKaydet" ? "listeKayitSonuc" : "listeMaddeSonuc", istek, ok: false, hata: calismiyor(ws, "listeler") });
      return;
    }

    // Bilgi bandı + ilerleme çubuğu tanımı (yayin-ekranlari.js): "bilgisayar ya da Sahip" kontrolü orada
    if (m.tip === "yayinEkranKaydet") {
      if (P.yayinEkranlari) P.yayinEkranlari.mesaj(ws, m);
      else gonder(ws, { tip: "yayinEkranKayitSonuc", istek, ok: false, hata: calismiyor(ws, "yayinEkranlari") });
      return;
    }

    // Tekerlek / kaydırıcı adımı: { id, yon, adim }. Ne yapılacağına makro.js bilgisayardaki tanıma bakarak karar verir;
    // şifresiz bağlantı ve sıklık sınırı orada. Çok sık geldiği için "komut" gibi her birine cevap verilmez.
    if (m.tip === "kontrol") {
      if (P.makro) P.makro.kontrolGirdi(ws, m);
      return;
    }
    // Dokunmatik yüzey: { id, dx, dy, k, e } (küçük göreli değer + sabit eylem adı). "Sadece bilgisayar ya da şifreli" kontrolü,
    // mesaj/saniye sınırları ve basılı tuşun bırakılması sunucu/dokunmatik.js'te. Sık gelir; cevap sadece hata olursa.
    if (m.tip === "dokunmatik") {
      if (P.makro) P.makro.dokunmatikGirdi(ws, m);
      return;
    }
    // Telefonun klavyesi (iş kartı E): { y | t | h, d, e }. İzin, sabit tuş listesi, sınırlar ve "yazı hiçbir yere yazılmaz"
    // sunucu/klavye.js'te; Kilitli cihaz yukarıda (yonetici.js kilitDenetle) kesilir. Sık gelir; cevap sadece hata olursa.
    if (m.tip === "klavye") {
      if (P.makro) P.makro.klavyeGirdi(ws, m);
      return;
    }

    if (m.tip === "komut") {
      const bas = Date.now();
      const tur = String(m.tur || "");
      const veri = m.veri && typeof m.veri === "object" ? m.veri : {};
      ws.sonKomut = { id: m.id, tur: tur.slice(0, 40) }; // reddedilirse günlüğe hangi komut olduğu yazılsın (yayin.js gonder)
      // Bir şey değiştiren her komut (OBS, ekranlar, otomasyon, makro, sayaç…) şifresiz bağlantıdan gelmez (bölüm 9 madde 11);
      // sadece okuma komutları serbest. Parçaların kendi denetimleri ayrıca durur.
      if (!ws.yerel && !ws.sifreli && !OBS_OKUMA.includes(tur)) {
        kayit.uyari("Şifresiz bağlantıdan gelen komut reddedildi", `${tur.slice(0, 40)}: ${ws.cihaz.ad} (${ws.adres})`);
        return gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: T(ws, "sunucu.sifreliGerek"), ms: Date.now() - bas });
      }
      // OBS'e tanım işi (ekleme, silme, kalıcı ayar; roller.js OBS_TANIM_KOMUTLARI): Normal, Kilitli, şifresiz Sahip ret; ekranlar.js'e ve OBS'e hiç gitmez
      if (OBS_TANIM_KOMUTLARI.includes(tur) && !tanimYazabilir(ws)) {
        kayit.uyari("Yetkisiz OBS ekleme isteği reddedildi", `${tur}: ${ws.cihaz.ad}`);
        return gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: T(ws, "sunucu.sahneler.c.yetki"), ms: Date.now() - bas });
      }
      // Ekran sayfaları, kesme işareti, kayan bant, ekran kaynağı ekleme: ekranlar.js
      if (EKRAN_KOMUTLARI.includes(tur)) {
        if (!P.ekranlar) return gonder(ws, bolumYok(ws, m, bas, "ekranlar"));
        return gonder(ws, await P.ekranlar.komut(ws, m, tur, veri, bas));
      }
      // Otomasyon düğmesi: çalışmıyorsa başlatır, çalışıyorsa durdurur
      if (tur === "otomasyon") {
        if (!P.otomasyon) return gonder(ws, bolumYok(ws, m, bas, "otomasyon"));
        const id = String(veri.id || "");
        try {
          if (P.otomasyon.otoDurdur(id)) return gonder(ws, { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, durdu: true });
          P.otomasyon.otoBaslat(id, ws.cihaz.ad);
          return gonder(ws, { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, basladi: true });
        } catch (h) { return gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: hataYazisi(ws, h), ms: Date.now() - bas }); }
      }
      // Makro düğmesi: mesajda sadece makronun kimliği var; ne yapılacağına makro.js bilgisayardaki tanıma bakarak karar verir.
      // Şifresiz bağlantı kontrolü makro.js'te. Tuş taklidi sadece buradan (makro panelinden) yapılır; OBS komutları aşağıda OBS'e gider.
      if (tur === "makro" || tur === "makroHepsiniDurdur") {
        if (!P.makro) return gonder(ws, bolumYok(ws, m, bas, "makro"));
        try {
          // "Hepsini durdur" çalışan otomasyonları da (elle ya da otomatik başlamış) durdurur
          if (tur === "makroHepsiniDurdur" && P.otomasyon) P.otomasyon.hepsiniDurdur(ws.cihaz.ad);
          const s = tur === "makro" ? P.makro.girdi(ws, veri.id) : P.makro.hepsiniDurdur(ws.cihaz.ad);
          return gonder(ws, { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ...s });
        } catch (h) { return gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: hataYazisi(ws, h), ms: Date.now() - bas }); }
      }
      // Bir parçaya giden düğme komutları (PARCA_KOMUTLARI): parça açılamamışsa "bölüm çalışmıyor", hata sonuçta yazı olarak döner
      const pk = Object.hasOwn(PARCA_KOMUTLARI, tur) ? PARCA_KOMUTLARI[tur] : null;
      if (pk) {
        if (!P[pk[0]]) return gonder(ws, bolumYok(ws, m, bas, pk[0]));
        try { return gonder(ws, { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ...(await pk[1](ws, veri, tur)) }); }
        catch (h) { return gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: hataYazisi(ws, h), ms: Date.now() - bas }); }
      }
      // Geri kalan her şey OBS'e gider
      try {
        // sahneIcerikAyar: tanım yetkisi olmayan cihaz sadece göster/gizle yapar; kaldırma, kilit, sıra obs-komut.js'te reddedilir
        const cevap = await obs.komut(tur, veri, !ws.yerel, { sadeceGoster: !tanimYazabilir(ws) });
        // Pencere başlıkları telefona gitmez (basliklariSuz)
        if (!ws.yerel && cevap && typeof cevap === "object") basliklariSuz(cevap);
        if (!ws.yerel && tur === "kaynakOzellik" && cevap && typeof cevap === "object") uzakAyarSuz(cevap);
        gonder(ws, { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ...(cevap && typeof cevap === "object" ? cevap : {}) });
      } catch (h) {
        kayit.hata(`Komut başarısız: ${tur}`, `${ws.cihaz.ad}: ${h.message}`);
        gonder(ws, { tip: "sonuc", id: m.id, ok: false, hata: hataYazisi(ws, h), ms: Date.now() - bas });
      }
    }
  }

  return { isle };
}
