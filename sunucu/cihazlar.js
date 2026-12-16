// Eşleştirme ve cihaz anahtarları.
// - Bilgisayar tek kullanımlık bir eşleştirme kodu üretir (QR'da adresin "#" sonrasında; sunucuya giden istekte yer almaz).
// - Kodu getiren cihaz bilgisayarda onaylanınca (baglanti.js) kalıcı bir anahtar alır (256 bit rastgele); dosyaya anahtarın kendisi değil,
//   özeti (SHA-512) yazılır. Eski kurulumların SHA-256 özetleri, cihaz ilk bağlandığında SHA-512'ye çevrilir (V kartı).
// - "ca": cihazın güvendiğini kanıtladığı yerel sertifika otoritesinin (CA) parmak izi (sertifika.js; sertifika geçişinde kullanılır).
// - Anahtarı olmayan cihazın her isteği reddedilir.
// - "sifresiz" işareti: şifresiz bağlantıda eşleşen ya da anahtarını şifresiz bağlantıda gönderen cihaz. Anahtarı ağda düz
//   gitmiş olabileceği için şifreli bağlantıyla gelse de sadece bakar (baglanti.js girisYap). İşaret kalıcıdır; kalkması için
//   cihaz silinip şifreli bağlantıyla yeniden eşleştirilir.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { kayit } from "./kayit.js";
import { rolGecerli } from "./roller.js";

const KOD_OMRU = 30 * 60 * 1000; // eşleştirme kodu 30 dk geçerli (telefona sertifika yüklemek zaman alabiliyor)
const EN_COK_CIHAZ = 64; // eşleşmiş cihaz sınırı (dosya ve liste şişmesin)
const HARFLER = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // karışan harfler (0/O, 1/I) yok

export class Cihazlar {
  constructor(klasor) {
    this.dosya = path.join(klasor, "cihazlar.json");
    this.liste = [];
    this.kod = null;
    this.kodBitis = 0;
    this.yanlisDeneme = 0;
    this.oku();
  }

  // Bozuk dosya sessizce boş listeye dönüp ilk kayıtta üstüne yazılmasın: kopyası saklanır.
  // Her kayıt alan alan denetlenir; eksik/yanlış türdeki kayıt atılır (anahtar özeti 64 haneli onaltılık olmalı).
  oku() {
    let ham;
    try { ham = JSON.parse(fs.readFileSync(this.dosya, "utf8")); }
    catch (h) {
      this.liste = [];
      if (h.code !== "ENOENT") {
        kayit.hata("veri/cihazlar.json okunamadı (bozuk); kopyası cihazlar.bozuk.json olarak saklandı, telefonları yeniden eşleştirmek gerekebilir", h.message);
        try { fs.copyFileSync(this.dosya, this.dosya.replace(/\.json$/, ".bozuk.json")); } catch { /* önemsiz */ }
      }
      return;
    }
    const l = ham && Array.isArray(ham.cihazlar) ? ham.cihazlar : [];
    this.liste = l.filter((c) => c && typeof c === "object" && typeof c.id === "string" && c.id.length <= 64 &&
      typeof c.ozet === "string" && /^([0-9a-f]{64}|[0-9a-f]{128})$/.test(c.ozet)).slice(0, EN_COK_CIHAZ)
      .map((c) => ({ id: c.id, ad: temizAd(c.ad) || "Cihaz", ozet: c.ozet,
        eklendi: typeof c.eklendi === "string" ? c.eklendi.slice(0, 40) : "", sonGorulme: typeof c.sonGorulme === "string" ? c.sonGorulme.slice(0, 40) : "",
        rol: rolGecerli(c.rol) ? c.rol : "normal", // rolü olmayan eski kayıt Normal olur (roller.js)
        ...(c.klavye === true ? { klavye: true } : {}), // klavye izni (E2; roller.js klavyeKullanabilir): sadece tam true
        ...(typeof c.ca === "string" && /^[0-9a-f]{16}$/.test(c.ca) ? { ca: c.ca } : {}),
        ...(c.sifresiz === true ? { sifresiz: true } : {}) }));
    if (this.liste.length !== l.length) kayit.uyari("cihazlar.json içinde geçersiz kayıtlar atıldı", String(l.length - this.liste.length));
  }

  kaydet() {
    const gecici = this.dosya + ".tmp";
    fs.writeFileSync(gecici, JSON.stringify({ cihazlar: this.liste }, null, 2));
    fs.renameSync(gecici, this.dosya);
  }

  yeniKod() {
    const b = crypto.randomBytes(8);
    this.kod = Array.from(b, (x) => HARFLER[x % HARFLER.length]).join("");
    this.kodBitis = Date.now() + KOD_OMRU;
    this.yanlisDeneme = 0;
    return this.kod;
  }

  gecerliKod() {
    if (!this.kod || Date.now() > this.kodBitis) this.yeniKod();
    return this.kod;
  }

  // Kod doğruysa kodu harcar (tek kullanımlık) ve true döner. Cihaz, bilgisayardaki onaydan sonra ekle() ile eklenir.
  kodKullan(kod) {
    if (!this.kod || Date.now() > this.kodBitis) return false;
    const dogru = typeof kod === "string" && kod.length === this.kod.length &&
      crypto.timingSafeEqual(Buffer.from(kod.toUpperCase()), Buffer.from(this.kod));
    if (!dogru) {
      // Yanlış deneme kodu YAKMAZ (yakmak, birkaç adresle eşleştirmeyi sürekli engellemeye yarıyordu). Kod 40 bit ve
      // adres başına 10 dakikada 5 deneme (baglanti.js): tahminle bulunamaz. 20. yanlışta bilgisayarın kaydına bir kez uyarı düşer;
      // ancak çok sayıda adresten (200 yanlış) gelirse kod yenilenir.
      ++this.yanlisDeneme;
      if (this.yanlisDeneme === 20) kayit.uyari("Birisi yanlış eşleştirme kodu deniyor (kod geçerli kalıyor)");
      if (this.yanlisDeneme >= 200) { kayit.uyari("Çok fazla yanlış eşleştirme denemesi, kod yenilendi"); this.yeniKod(); }
      return false;
    }
    this.yeniKod();
    return true;
  }

  doluMu() { return this.liste.length >= EN_COK_CIHAZ; }

  // Yeni cihaz ve anahtarı; sınır doluysa null
  ekle(ad, sifresiz, rol) {
    if (this.doluMu()) { kayit.uyari("Eşleşmiş cihaz sınırına ulaşıldı; kullanmadığın cihazları bilgisayardan kaldır", String(EN_COK_CIHAZ)); return null; }
    const anahtar = crypto.randomBytes(32).toString("base64url");
    const cihaz = {
      id: crypto.randomUUID(),
      ad: temizAd(ad) || "Yeni cihaz", // dil-tr
      ozet: ozet(anahtar),
      eklendi: new Date().toISOString(),
      sonGorulme: new Date().toISOString(),
      rol: rolGecerli(rol) ? rol : "normal",
      ...(sifresiz ? { sifresiz: true } : {}),
    };
    this.liste.push(cihaz);
    this.kaydet();
    kayit.bilgi("Yeni cihaz eşleşti", cihaz.ad + (sifresiz ? " (şifresiz)" : ""));
    return { anahtar, cihaz };
  }

  // Anahtarı şifresiz bağlantıda gelen cihazı kalıcı olarak işaretler
  sifresizIsaretle(c) {
    if (c.sifresiz) return;
    c.sifresiz = true;
    try { this.kaydet(); } catch { /* bir sonraki kayıtta yazılır */ }
    kayit.uyari("Cihaz anahtarını şifresiz bağlantıda gönderdi; bundan sonra sadece bakabilir", c.ad);
  }

  // Anahtar geçerliyse cihazı döndürür. Karşılaştırma sabit sürelidir. Eski (SHA-256) özetle eşleşen cihazın özeti SHA-512'ye çevrilir.
  dogrula(anahtar) {
    if (typeof anahtar !== "string" || anahtar.length < 20 || anahtar.length > 128) return null;
    const esit = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
    const o = ozet(anahtar);
    let c = this.liste.find((x) => x && typeof x.ozet === "string" && esit(x.ozet, o));
    let yaz = false;
    if (!c) {
      const e = eskiOzet(anahtar);
      c = this.liste.find((x) => x && typeof x.ozet === "string" && esit(x.ozet, e));
      if (c) { c.ozet = o; yaz = true; kayit.bilgi("Cihaz anahtarının özeti SHA-512'ye çevrildi", c.ad); }
    }
    // Son görülme dosyaya dakikada en fazla bir kez yazılır
    if (c) { const t = new Date().toISOString(); yaz = yaz || String(c.sonGorulme).slice(0, 16) !== t.slice(0, 16); c.sonGorulme = t; if (yaz) try { this.kaydet(); } catch { /* önemsiz */ } }
    return c || null;
  }

  // Cihazın güvendiği CA'yı kaydeder (sertifika geçişi; baglanti.js). Değiştiyse true.
  caIsaretle(c, parmakIzi) {
    if (!c || !/^[0-9a-f]{16}$/.test(parmakIzi) || c.ca === parmakIzi) return false;
    c.ca = parmakIzi;
    try { this.kaydet(); } catch { /* bir sonraki kayıtta yazılır */ }
    return true;
  }

  // Rolü değiştirir (yetki denetimi çağıran tarafta: komutlar.js cihazRol). Değiştiyse true.
  rolDegistir(id, rol) {
    const c = this.liste.find((x) => x.id === id);
    if (!c || !rolGecerli(rol) || c.rol === rol) return false;
    c.rol = rol;
    this.kaydet();
    return true;
  }

  // Klavye izni (E2; roller.js klavyeKullanabilir). Yetki denetimi çağıran tarafta (komutlar.js cihazKlavye: sadece ws.yerel).
  // Alan sadece bu dosyada (cihazlar.json) durur: ortak ayara, ayar geçmişine ve yedeğe girmez. Değiştiyse true.
  klavyeIzni(id, acik) {
    const c = this.liste.find((x) => x.id === id);
    if (!c || typeof acik !== "boolean" || (c.klavye === true) === acik) return false;
    if (acik) c.klavye = true; else delete c.klavye;
    this.kaydet();
    return true;
  }

  iptal(id) {
    const once = this.liste.length;
    this.liste = this.liste.filter((x) => x.id !== id);
    if (this.liste.length !== once) { this.kaydet(); return true; }
    return false;
  }
}

function ozet(s) { return crypto.createHash("sha512").update(s).digest("hex"); }
function eskiOzet(s) { return crypto.createHash("sha256").update(s).digest("hex"); } // sadece eski kayıtları tanıyıp çevirmek için
export function temizAd(s) { return String(s || "").replace(/[<>&"'`\u0000-\u001f]/g, "").trim().slice(0, 40); }
