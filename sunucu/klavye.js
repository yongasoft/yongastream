// Telefonun klavyesiyle bilgisayara yazma (iş kartı E; tam ekran dokunmatik yüzey panelinin klavye düğmesi; güvenlik düzeltmesi E2).
//
// Telefon sadece şunlardan birini yollar (tek mesajda tek iş):
//   { tip: "klavye", y }       yazı: canlı modda her harf / parça (en çok EN_COK_HARF harf)
//   { tip: "klavye", t, d }    SABİT listedeki tuş (TUSLAR) + isteğe bağlı değiştiriciler (DEGISTIRICILER): Enter, Ctrl+Sil, Alt+Tab…
//   { tip: "klavye", h, d }    tek harf + en az bir değiştirici (Ctrl+C gibi; harfin bu klavye düzenindeki tuşu Windows'a sorulur)
//   { tip: "klavye", e: "birak" }  panel kapandı / sayfa gizlendi: yarıda kalmış değiştirici varsa bırakılır
// Güvenlik (hepsi burada; arayüzdeki denetimler sadece görünüş içindir):
//   - İZİN (E2): klavye izni olan cihaz bilgisayarı klavyeyle tamamen kullanabilir (Win+R, yazı, Enter = istediği komut). Bu yüzden
//     sadece bilgisayar ve Sahip cihaz; Normal cihaz sadece bilgisayarın verdiği izinle (roller.js klavyeKullanabilir; izin
//     cihazlar.json'da, yazan tek yol komutlar.js cihazKlavye → sadece ws.yerel). Şifresiz bağlantı/cihaz hiç. İzinsiz her mesaj
//     (bırakma dahil) reddedilir, kayda içeriksiz red olayı düşer. Tam ekran yüzeyin fare/tık/kaydırma izni bundan etkilenmez
//     (dokunmatik.js). Kilitli cihaz (Kilitli rolü ya da kilitli sayfa/bölüm) hiç yazamaz: yonetici.js kilitDenetle bu mesajı bu
//     dosyaya gelmeden keser; klavyeKullanabilir de Kilitli rolü reddeder.
//   - Tuş adları ve değiştiriciler sabit listeden; listede olmayan ad, fazla alan, yanlış tür reddedilir. Serbest tuş kodu yok.
//   - Yazı: sadece yazılabilir karakter (denetim karakteri, satır sonu, yarım vekil yok; Enter ayrı tuştur), en çok EN_COK_HARF harf.
//     Görünmez biçim ve yön çevirme karakterleri (U+202E, U+2066…, sıfır genişlikli boşluk; \p{Cf}) sessizce süzülür: ekranda
//     görünenden başka bir şey yazdıramaz. Sadece birleşik emoji ve bazı yazılar için gereken U+200C/U+200D kalır.
//   - Hız: CİHAZ başına (aynı cihazın bütün bağlantıları ortak) saniyede EN_COK_SANIYE_MESAJ mesaj ve EN_COK_SANIYE_HARF harf;
//     aşan atılır (kuyruk yok), telefona "kısıldı" (3 sn'de bir).
//   - SIRA (E2): her iş tek ve senkron SendInput'tur (yazı da tek parça: sistem-windows.js klavyeYazisi). Sunucuda bekleyen yazı
//     hiç olmaz; mesajlar geldiği sırayla gider (uzun yazının arkasından gelen Enter araya giremez). "Hepsini durdur" telefonlara
//     "iptal" yollar (telefondaki gönderme sırası boşalır), ardından 1 sn yolda olanlar atılır (kesikMi).
//   - Değiştirici tuş sunucuda basılı BEKLETİLMEZ: her birleşim tek SendInput'ta bas → tuş → bırak (kisayolGonder,
//     karakterKisayolGonder). Gönderme yarıda kalırsa o birleşimin BÜTÜN tuşları (değiştiriciler, asıl tuş, Windows'un eklediği
//     Shift/AltGr) sistem-windows.js'te hemen bırakılır; burada da değiştiriciler ve asıl tuş bir kez daha bırakılır. Kalan olursa
//     bağlantı kopunca, panel kapanınca ("birak") ve "Hepsini durdur"da bırakılır. Telefondaki Ctrl/Alt/Shift/Win seçimi telefonda durur.
//   - YAZILAN YAZI HİÇBİR YERE YAZILMAZ: kayda, hata günlüğüne, "az önce ne oldu" izine (o sadece mesajın türünü yazar), bildirime,
//     telefona giden hata yazısına. Kayda düşen tek şey içeriksiz olaylardır: "Klavye kullanıldı" (bağlantı başına bir kez) ve
//     red/hata olayları. Windows'un hata yazısı bile kullanılmaz (harfi içerebilir), yerine sabit söz.
//   - Öndeki program yönetici olarak çalışıyorsa yazılmaz (Windows o pencereye tuş gönderilmesine izin vermez); telefona kısa söz.
import { T } from "./dil.js";
import { klavyeKullanabilir } from "./roller.js";

export const EN_COK_HARF = 64, EN_COK_SANIYE_MESAJ = 50, EN_COK_SANIYE_HARF = 400;
const ONDE_ARALIK = 250; // öndeki program bu sıklıkta okunur (mesajlar sık)
// Telefonun basabileceği tuşlar (SABİT). Değer: sistem-windows.js tarama kodu listesindeki fiziksel tuş adı.
export const TUSLAR = { enter: "Enter", sil: "Backspace", tab: "Tab", esc: "Escape",
  sol: "ArrowLeft", sag: "ArrowRight", yukari: "ArrowUp", asagi: "ArrowDown" };
export const DEGISTIRICILER = { ctrl: "ControlLeft", alt: "AltLeft", shift: "ShiftLeft", win: "MetaLeft" };
// Denetim karakteri (satır sonu, sekme dahil), yarım vekil, satır/paragraf ayırıcı: yazılamaz
const YAZILAMAZ = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u;
// Görünmez biçim / yön çevirme karakterleri (U+200C ZWNJ ve U+200D ZWJ hariç: birleşik emoji ve bazı yazılar onlarla yazılır)
const GORUNMEZ = /(?![‌‍])\p{Cf}/gu, GORUNMEZ_VAR = /(?![‌‍])\p{Cf}/u;
const ALANLAR = new Set(["tip", "y", "t", "h", "d", "e"]);
const var_ = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// Değiştirici listesi → fiziksel tuş adları (tekrarsız) ya da null (bozuk)
function degistiriciler(d) {
  if (d === undefined) return [];
  if (!Array.isArray(d) || d.length > 4) return null;
  const l = [];
  for (const x of d) {
    if (typeof x !== "string" || !var_(DEGISTIRICILER, x)) return null;
    if (!l.includes(DEGISTIRICILER[x])) l.push(DEGISTIRICILER[x]);
  }
  return l;
}
// Yazı → { y (süzülmüş), n (harf sayısı) } ya da { hata }. Süzülünce boş kalan yazı { y: "" } (hiçbir şey gitmez, hata da yok).
function yaziDenetle(y) {
  if (typeof y !== "string" || !y) return { hata: "gecersiz" };
  if (y.length > EN_COK_HARF * 4) return { hata: "uzun" };
  const s = y.replace(GORUNMEZ, "");
  const n = [...s].length;
  if (n > EN_COK_HARF) return { hata: "uzun" };
  if (YAZILAMAZ.test(s)) return { hata: "gecersiz" };
  return { y: s, n };
}

// d: { islem(ad, a, b), sifreliMi(ws), ondekiOku(), kesikMi(), gonder, kayit, simdi?, izinli?(ws) }
// izinli: deneme için değiştirilebilir; verilmezse roller.js klavyeKullanabilir
export function klavyeKur(d) {
  const simdi = d.simdi || Date.now;
  const izinli = d.izinli || klavyeKullanabilir;
  const basili = new Set(); // yarıda kalmış birleşimin değiştiricileri (normalde hep boş)
  const sayaclar = new Map(); // cihaz kimliği → { bas, mesaj, harf } (aynı cihazın bütün bağlantıları ortak)
  const kullananlar = new Set(); // klavyeyi kullanmış açık bağlantılar ("Hepsini durdur" onlara iptal yollar)
  const cihazAdi = (ws) => (ws.cihaz ? ws.cihaz.ad : "?");

  function birak() {
    if (!basili.size) return false;
    const l = [...basili]; basili.clear();
    try { d.islem("birak", l); } catch { /* temizlik */ }
    return true;
  }
  // Telefona kısa söz (aynısı 3 sn'de bir); kayda (verilirse) 10 sn'de bir. İçinde yazının kendisi hiç yok.
  function hata(ws, anahtar, kayda, deger) {
    const t = simdi(), s = ws.klavyeHata || (ws.klavyeHata = { cevap: 0, kayit: 0, anahtar: "" });
    if (s.anahtar !== anahtar || t - s.cevap > 3000) { s.cevap = t; d.gonder(ws, { tip: "klavyeSonuc", ok: false, hata: T(ws, "sunucu.klavye.c." + anahtar, deger) }); }
    if (kayda && (s.anahtar !== anahtar || t - s.kayit > 10000)) { s.kayit = t; kayda(); }
    s.anahtar = anahtar;
  }
  function sayac(ws, t) {
    const k = ws.yerel ? "\u0000bilgisayar" : ws.cihaz ? String(ws.cihaz.id) : "\u0000?"; // dil-tr
    let s = sayaclar.get(k);
    if (!s) { s = { bas: t, mesaj: 0, harf: 0 }; sayaclar.set(k, s); }
    if (t - s.bas >= 1000) { s.bas = t; s.mesaj = 0; s.harf = 0; }
    return s;
  }
  function onde(ws, t) {
    if (!ws.klavyeOnde || t - ws.klavyeOnde.z > ONDE_ARALIK) ws.klavyeOnde = { z: t, o: d.ondekiOku() };
    return ws.klavyeOnde.o;
  }

  function girdi(ws, m) {
    if (!d.sifreliMi(ws)) {
      return hata(ws, "sifresiz", () => d.kayit.uyari("Şifresiz bağlantıdan gelen klavye komutu reddedildi", `${cihazAdi(ws)} (${ws.adres})`));
    }
    if (!izinli(ws)) {
      return hata(ws, "izinYok", () => d.kayit.uyari("Klavye izni olmayan cihazdan gelen klavye komutu reddedildi (izin sadece bilgisayardan verilir)", `${cihazAdi(ws)} (${ws.adres})`));
    }
    // Bırakma hiçbir şey basmaz: sınıra takılmaz
    if (m.e !== undefined) { if (m.e === "birak") birak(); return; }
    if (d.kesikMi()) return; // "Hepsini durdur"dan hemen sonra yolda olanlar
    const t = simdi(), s = sayac(ws, t);
    if (++s.mesaj > EN_COK_SANIYE_MESAJ) return hata(ws, "kisildi");
    // Biçim: tek iş, bilinen alanlar
    const isler = ["y", "t", "h"].filter((k) => m[k] !== undefined);
    if (isler.length !== 1 || Object.keys(m).some((k) => !ALANLAR.has(k))) return hata(ws, "gecersiz");
    const deg = degistiriciler(m.d);
    if (!deg) return hata(ws, "listeDisi", () => d.kayit.uyari("Klavye: listede olmayan değiştirici reddedildi", cihazAdi(ws)));
    let is, harf = 1, ana = null;
    if (m.y !== undefined) {
      if (deg.length) return hata(ws, "gecersiz");
      const r = yaziDenetle(m.y);
      if (r.hata) return hata(ws, r.hata, null, { n: EN_COK_HARF });
      if (!r.n) return; // sadece görünmez karakterdi: gidecek bir şey yok
      harf = r.n;
      is = () => d.islem("yaz", r.y);
    } else if (m.t !== undefined) {
      if (typeof m.t !== "string" || !var_(TUSLAR, m.t)) return hata(ws, "listeDisi", () => d.kayit.uyari("Klavye: listede olmayan tuş reddedildi", cihazAdi(ws)));
      ana = TUSLAR[m.t];
      is = () => d.islem("tus", [...deg, TUSLAR[m.t]]);
    } else {
      // Harf + değiştirici: tek UTF-16 birimi, yazılabilir, görünür, boşluk değil; değiştiricisiz harf "y" ile gelir
      if (!deg.length || typeof m.h !== "string" || m.h.length !== 1 || YAZILAMAZ.test(m.h) || GORUNMEZ_VAR.test(m.h) || /\s/.test(m.h)) return hata(ws, "gecersiz");
      is = () => d.islem("harf", deg, m.h);
    }
    if (s.harf + harf > EN_COK_SANIYE_HARF) return hata(ws, "kisildi");
    s.harf += harf;
    const o = onde(ws, t);
    if (o && o.yonetici) return hata(ws, "yonetici");
    if (!ws.klavyeKullanildi) { ws.klavyeKullanildi = true; d.kayit.bilgi("Klavye kullanıldı", cihazAdi(ws)); }
    kullananlar.add(ws);
    // Hata olursa: sabit söz (Windows'un yazısı harfi içerebilir); yarıda kalan birleşimin değiştiricileri ve asıl tuşu hemen
    // bırakılır (Windows'un eklediği Shift/AltGr'yi sistem-windows.js zaten bırakır)
    const olmadi = () => {
      deg.forEach((k) => basili.add(k)); if (ana) basili.add(ana); birak();
      hata(ws, "olmadi", () => d.kayit.hata("[klavye] Tuş bilgisayara gönderilemedi", cihazAdi(ws)));
    };
    try {
      const p = is();
      if (p && typeof p.then === "function") p.then(null, olmadi);
    } catch { olmadi(); }
  }

  // Bağlantı kopunca / "Hepsini durdur": yarıda kalmış değiştirici varsa bırakılır
  function baglantiKapandi(ws) {
    kullananlar.delete(ws);
    if (ws.klavyeKullanildi && birak()) d.kayit.uyari("Bağlantı koptu, klavyede basılı kalan tuş bırakıldı", cihazAdi(ws));
  }
  // "Hepsini durdur": telefonlardaki gönderme sırası boşaltılır (sunucuda bekleyen yazı yok; yolda olanları kesikMi atar)
  function durdur() {
    for (const ws of kullananlar) { if (ws.readyState === undefined || ws.readyState === 1) d.gonder(ws, { tip: "klavyeSonuc", ok: false, iptal: true }); else kullananlar.delete(ws); }
    return birak();
  }

  return { girdi, baglantiKapandi, durdur };
}
