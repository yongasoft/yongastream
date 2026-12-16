// Yerel HTTPS sertifikası.
// Telefonun tarayıcısı uygulamayı "gerçek uygulama" gibi kurabilsin (PWA), ekran kararmasın (Wake Lock) diye
// bağlantının şifreli olması gerekiyor. İnternette tanınan bir sertifika ev ağındaki bir IP için alınamaz;
// bu yüzden program bilgisayarda kendi küçük sertifika otoritesini (CA) üretir. Telefon bu CA'yı bir kez yükler.
//
// Güvenlik:
// - CA "isim kısıtlamalı" üretilir; sadece ev ağı adresleri (192.168.x.x, 10.x.x.x, 172.16-31.x.x, 127.x.x.x) ve "localhost" için
//   geçerlidir. Anahtarı çalınsa bile google.com gibi gerçek siteler için sahte sertifika üretmekte kullanılamaz.
// - Yöntem (V kartı, "2040"): CA ve sunucu sertifikası ECDSA P-384 + SHA-384 (x509.js). Sunucu sertifikası 1 yıllıktır, bitimine
//   30 gün kala, IP değişince ya da CA değişince kendiliğinden yenilenir. CA 5 yıllıktır.
// - Anahtar dosyaları (.key) şifreli saklanır (sirlar.js: AES-256-GCM + Windows DPAPI); sertifikalar (.crt) gizli değildir, düz kalır.
//
// Sertifika geçişi (eski RSA CA'dan ya da süresi dolmak üzere olan CA'dan yenisine; telefonlar kopmadan):
// 1. Yeni CA (ca-yeni.*) ve onunla imzalı sunucu sertifikası (sunucu-yeni.*) üretilir. Ana şifreli port eski CA'yla imzalı (ama
//    anahtarı ECDSA P-384 olan) sertifikayla çalışmaya devam eder: eski telefonlar hiçbir şey yapmadan bağlanır.
// 2. Kurulum portu (şifresiz, güvenlik duvarında zaten açık) şifreli gelen bağlantıya yeni sertifikayı verir (tls-ayar.js dinleyici).
//    Uygulama oradan küçük bir istek atar; geçerse telefon yeni CA'ya güveniyor demektir (baglanti.js). Geçmezse telefonda
//    "sertifikayı yenile" yönlendirmesi çıkar (kurulum.html?yeni=1, bir kez).
// 3. Son 60 günde görülen bütün (şifreli) cihazlar yeni CA'ya güvenince ya da bilgisayardan "Şimdi bitir" denince yeni CA asıl olur
//    (gecisiBitir), şifreli port yeni sertifikaya geçer. Eski CA'nın anahtarı silinir, sertifikası ca-eski.crt olarak kalır.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import forge from "node-forge";
import { kayit } from "./kayit.js";
import { sirYaz, sirOku } from "./sirlar.js";
import { sertifikaUret, ecAnahtar, sertifikaTuru, AD } from "./x509.js";
import { dilHatasi } from "./dil.js";

const { asn1 } = forge;
const CA_OMRU_GUN = 5 * 365 + 1, YAPRAK_GUN = 365, YENILE_GUN = 30, GECIS_GUN = 120;
const GUNCEL = "ECDSA P-384 + SHA-384";
const X = (pem) => new crypto.X509Certificate(pem);
const kalanGun = (pem) => Math.floor((new Date(X(pem).validTo).getTime() - Date.now()) / 864e5);
// CA parmak izi (kısa): cihaz kayıtlarında "bu cihaz şu CA'ya güveniyor" bilgisi
export const parmakIzi = (pem) => crypto.createHash("sha256").update(X(pem).raw).digest("hex").slice(0, 16);

// CA'nın izin verdiği adresler (tek liste): ad kısıtı, sunucu sertifikasına yazılan adresler ve telefona verilen adres (ag.js) buradan.
// Sertifikada bu aralıkların dışında tek bir adres bile olsa telefon sertifikanın tamamını reddeder.
const IZINLI_AGLAR = [["192.168.0.0", "255.255.0.0"], ["10.0.0.0", "255.0.0.0"], ["172.16.0.0", "255.240.0.0"], ["127.0.0.0", "255.0.0.0"]];
const sayi = (ip) => ip.split(".").reduce((t, x) => t * 256 + Number(x), 0);
export const ayniAg = (a, b, maske) => (sayi(a) & sayi(maske)) === (sayi(b) & sayi(maske));
export const adresIzinli = (ip) => /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) && IZINLI_AGLAR.some(([ag, maske]) => ayniAg(ip, ag, maske));

// NameConstraints (2.5.29.30): izin verilen adlar = özel ağ IP aralıkları + localhost
function isimKisiti() {
  const ipAgi = (ip, maske) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.CONTEXT_SPECIFIC, 7, false,
      String.fromCharCode(...ip.split(".").map(Number), ...maske.split(".").map(Number))),
  ]);
  const dns = (ad) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.CONTEXT_SPECIFIC, 2, false, ad),
  ]);
  const izinli = asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
    ...IZINLI_AGLAR.map(([ag, maske]) => ipAgi(ag, maske)),
    dns("localhost"),
  ]);
  return asn1.toDer(asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [izinli])).getBytes();
}

function caUret() {
  const k = ecAnahtar();
  const ad = [[AD.cn, `yongastream yerel (${os.hostname()}, ${new Date().getFullYear()})`.slice(0, 64)], [AD.o, "yongastream"]];
  const pem = sertifikaUret({ konu: ad, acik: k.publicKey, imzalayan: k.privateKey, gun: CA_OMRU_GUN, ca: true, kisit: isimKisiti() });
  return { pem, anahtar: k.privateKey };
}
function yaprakUret(ca, ipler) {
  const k = ecAnahtar();
  const pem = sertifikaUret({ konu: [[AD.cn, "yongastream"]], yayinciPem: ca.pem, acik: k.publicKey, imzalayan: ca.anahtar,
    gun: YAPRAK_GUN, adlar: { dns: ["localhost"], ip: ipler } });
  return { pem, anahtar: k.privateKey };
}

// Anahtar dosyasını okur (şifreli ya da eski düz PEM). Eski biçimdeyse ve şifreleme varsa yeni biçimle yeniden yazar.
// Şifreli dosya bu çalışmada çözülemiyorsa (Electron'suz açılış) program açılmaz: yeni CA üretilip telefonlardaki
// sertifika boşa çıkmasın diye. Başka nedenle çözülemiyorsa (Windows kullanıcısı değişti) eski dosya saklanır, yenisi üretilir.
function anahtarOku(dosya) {
  const ham = fs.readFileSync(dosya, "utf8");
  const s = sirOku(ham.trim());
  if (s.durum === "anahtarYok") throw Object.assign(dilHatasi("sunucu.sertifika.sertifikaAnahtariSifreliProgrami"), { kalici: true });
  if (s.durum === "cozulemedi") {
    try { fs.copyFileSync(dosya, dosya + ".cozulemedi"); } catch { /* önemsiz */ }
    kayit.hata("Sertifika anahtarı çözülemedi; eski dosya " + path.basename(dosya) + ".cozulemedi olarak saklandı, yenisi üretiliyor");
    throw dilHatasi("sunucu.sertifika.cozulemedi");
  }
  const anahtar = crypto.createPrivateKey(s.deger);
  if (s.yenile) {
    try { anahtarYaz(dosya, anahtar); kayit.bilgi("Sertifika anahtarı şifreli saklamaya (AES-256-GCM) geçirildi", path.basename(dosya)); }
    catch (h) { kayit.hata("Sertifika anahtarı şifreli kaydedilemedi", h.message); }
  }
  return anahtar;
}
function anahtarYaz(dosya, anahtar) {
  fs.writeFileSync(dosya + ".tmp", sirYaz(anahtar.export({ type: "pkcs8", format: "pem" })), { mode: 0o600 });
  fs.renameSync(dosya + ".tmp", dosya);
}
// Sertifika ile anahtar aynı çiftten mi (açık anahtarlar aynı mı)
const acikAyni = (pem, anahtar) => X(pem).publicKey.export({ type: "spki", format: "der" })
  .equals(crypto.createPublicKey(anahtar).export({ type: "spki", format: "der" }));
function ciftOku(klasor, ad) {
  const d = (u) => path.join(klasor, ad + u);
  const c = { pem: fs.readFileSync(d(".crt"), "utf8"), anahtar: anahtarOku(d(".key")) };
  if (!acikAyni(c.pem, c.anahtar)) throw Object.assign(new Error("certificate and key do not match"), { uyusmuyor: true });
  return c;
}
// İki dosya da önce yanına (.tmp) yazılır, sonra yerine alınır: yarıda kalan yazma eski dosyayı bozmaz. Çiftin ikisi arasında
// kesilirse açılıştaki eşleşme denetimi (ciftOku) bunu görür, toparlama (sertifikaHazirla) tamamlar.
function ciftYaz(klasor, ad, c) {
  const crt = path.join(klasor, ad + ".crt");
  fs.writeFileSync(crt + ".tmp", c.pem);
  anahtarYaz(path.join(klasor, ad + ".key"), c.anahtar);
  fs.renameSync(crt + ".tmp", crt);
}
// Var olan çifti okur; yoksa/bozuksa/uyuşmuyorsa null (kalıcı hata: program açılmaz)
function ciftDene(klasor, ad) {
  try { return ciftOku(klasor, ad); } catch (h) { if (h && h.kalici) throw h; return null; }
}
// Geçişi bitirir (ilk kez ya da yarıda kalmışsa açılışta yeniden): eski CA sertifikası saklanır, yeni çiftler asıl yerine yazılır,
// en son ca-yeni/sunucu-yeni silinir. Her adım tekrarlanabilir: ca-yeni dosyaları silinene kadar yeniden çalıştırmak güvenlidir.
function gecisiTamamla(klasor, caYeni, yaprakYeni) {
  const d = (ad) => path.join(klasor, ad);
  try {
    const eski = fs.readFileSync(d("ca.crt"), "utf8");
    if (!acikAyni(eski, caYeni.anahtar)) { fs.writeFileSync(d("ca-eski.crt.tmp"), eski); fs.renameSync(d("ca-eski.crt.tmp"), d("ca-eski.crt")); }
  } catch { /* eski sertifika yok: saklanacak bir şey yok */ }
  ciftYaz(klasor, "ca", caYeni);
  if (yaprakYeni) ciftYaz(klasor, "sunucu", yaprakYeni);
  for (const ad of ["ca-yeni", "sunucu-yeni"]) for (const u of [".crt", ".key"]) fs.rmSync(d(ad + u), { force: true });
}

// Sunucu sertifikası bu CA ve bu IP'ler için hâlâ uygun mu? Değilse yenisi üretilir.
function yaprakHazirla(klasor, ad, ca, ipler) {
  const y = ciftDene(klasor, ad);
  if (y) {
    try {
      const s = X(y.pem);
      const uygun = kalanGun(y.pem) > YENILE_GUN && s.checkIssued(X(ca.pem)) && s.verify(X(ca.pem).publicKey)
        && sertifikaTuru(y.pem).startsWith("ECDSA P-384") && kalanGun(y.pem) <= YAPRAK_GUN + 1
        && ipler.every((ip) => s.checkIP(ip) !== undefined)
        // İçinde izin dışı adres varsa (VPN kartı açıkken üretilmiş eski sertifika) telefon reddeder: yenilenir
        && [...String(s.subjectAltName).matchAll(/IP Address:([^,\s]+)/g)].every((m) => adresIzinli(m[1]));
      if (uygun) return y;
    } catch { /* bozuk: yenisi */ }
  }
  const yeni = yaprakUret(ca, ipler);
  ciftYaz(klasor, ad, yeni);
  kayit.bilgi("HTTPS sertifikası üretildi (ECDSA P-384)", ipler.join(", "));
  return yeni;
}

const derAl = (pem) => Buffer.from(X(pem).raw);

// Sertifikaları hazırlar. Döner: { key, cert, caPem, caDer, aktifIz, gecis, tur(), gecisiBitir(), adresleriYenile(ipler), degisince(f) }
// key/cert/caPem/caDer: ana şifreli port; gecis: null ya da { key, cert, caPem, caDer, iz } (yeni CA, kurulum portunda)
export function sertifikaHazirla(klasor, ipler) {
  const d = (ad) => path.join(klasor, ad);
  const yazilacak = (l) => [...new Set(["127.0.0.1", ...l.filter(adresIzinli)])];
  ipler = yazilacak(ipler);
  let ca = ciftDene(klasor, "ca");
  // ca.crt ile ca.key uyuşmuyor: geçişi bitirme yarıda kesilmiş olabilir (anahtar yenisine yazılmış, sertifika eskisi kalmış).
  // ca-yeni çifti duruyor ve tutarlıysa geçiş tamamlanır. Değilse dosyalar silinmez, yanına kopyalanır (.uyusmuyor), yenisi üretilir.
  if (!ca && fs.existsSync(d("ca.crt")) && fs.existsSync(d("ca.key"))) {
    const caYeni = ciftDene(klasor, "ca-yeni");
    if (caYeni && sertifikaTuru(caYeni.pem) === GUNCEL) {
      kayit.uyari("Yarıda kalmış sertifika geçişi bulundu; tamamlanıyor (yeni sertifika asıl oluyor)");
      gecisiTamamla(klasor, caYeni, ciftDene(klasor, "sunucu-yeni"));
      ca = ciftDene(klasor, "ca");
    } else {
      for (const ad of ["ca.crt", "ca.key"]) { try { fs.copyFileSync(d(ad), d(ad + ".uyusmuyor")); } catch { /* önemsiz */ } }
      kayit.hata("CA sertifikası ile anahtarı uyuşmuyor ya da okunamadı; eski dosyalar .uyusmuyor olarak saklandı, yenisi üretiliyor");
    }
  }
  if (!ca) {
    kayit.bilgi("Yerel sertifika otoritesi (CA) üretiliyor (bir kez, ECDSA P-384)");
    ca = caUret();
    ciftYaz(klasor, "ca", ca);
    for (const ad of ["ca-yeni", "sunucu-yeni"]) for (const u of [".crt", ".key"]) fs.rmSync(d(ad + u), { force: true });
  }

  // Geçiş gerekiyor mu: CA eski yöntemle (RSA / SHA-256) ya da bitimine 120 günden az kalmış
  let yeni = null;
  const gerekli = sertifikaTuru(ca.pem) !== GUNCEL || kalanGun(ca.pem) < GECIS_GUN;
  if (gerekli) {
    yeni = ciftDene(klasor, "ca-yeni");
    if (yeni && sertifikaTuru(yeni.pem) !== GUNCEL) yeni = null;
    if (!yeni) {
      yeni = caUret();
      ciftYaz(klasor, "ca-yeni", yeni);
      kayit.uyari("Sertifika yenileniyor: yeni CA üretildi (ECDSA P-384). Telefonlar bağlanmaya devam eder; her telefona bir kez yeni sertifika yüklenecek (telefonda yönlendirme çıkar)");
    }
  } else {
    for (const ad of ["ca-yeni", "sunucu-yeni"]) for (const u of [".crt", ".key"]) fs.rmSync(d(ad + u), { force: true });
  }

  const S = { dinleyiciler: [] };
  function doldur(caAktif, yaprak, caGecis, yaprakGecis) {
    S.caPem = caAktif.pem; S.caDer = derAl(caAktif.pem); S.aktifIz = parmakIzi(caAktif.pem);
    S.key = yaprak.anahtar.export({ type: "pkcs8", format: "pem" }); S.cert = yaprak.pem + caAktif.pem;
    S.gecis = caGecis ? { caPem: caGecis.pem, caDer: derAl(caGecis.pem), iz: parmakIzi(caGecis.pem),
      key: yaprakGecis.anahtar.export({ type: "pkcs8", format: "pem" }), cert: yaprakGecis.pem + caGecis.pem } : null;
  }
  const yapraklariHazirla = () => doldur(ca, yaprakHazirla(klasor, "sunucu", ca, ipler), yeni, yeni ? yaprakHazirla(klasor, "sunucu-yeni", yeni, ipler) : null);
  const haberVer = () => { for (const f of S.dinleyiciler) { try { f(); } catch (h) { kayit.hata("Sertifika değişikliği uygulanamadı", h.message); } } };
  yapraklariHazirla();

  // Ayarlar → Cihazlar ve güvenlik raporu için kısa tanım (sır yok)
  S.tur = () => {
    const y = S.cert.split("-----END CERTIFICATE-----")[0] + "-----END CERTIFICATE-----\n";
    return { ca: sertifikaTuru(S.caPem), sunucu: sertifikaTuru(y), caGun: kalanGun(S.caPem), sunucuGun: kalanGun(y), parmakIzi: X(S.caPem).fingerprint256,
      gecis: S.gecis ? { ca: sertifikaTuru(S.gecis.caPem) } : null };
  };
  S.degisince = (f) => S.dinleyiciler.push(f);
  // Program açıkken ağ değişti: sertifikada olmayan bir ev ağı adresi geldiyse sadece sunucu sertifikası yenilenir (CA aynı kalır, telefona
  // yeniden bir şey yüklenmez); geçiş sürüyorsa ikisi de. Adresler zaten yazılıysa dosyaya bakılmaz. Açık bağlantılar etkilenmez.
  S.adresleriYenile = (simdiki) => {
    const yeniler = yazilacak(simdiki), onceki = ipler;
    if (yeniler.every((ip) => onceki.includes(ip))) return false;
    ipler = yeniler;
    try { yapraklariHazirla(); } catch (h) { ipler = onceki; throw h; } // bir sonraki bakışta yeniden denenir
    haberVer();
    return true;
  };
  // Geçişi bitirir: yeni CA asıl olur. Bir kez çalışır; sonra şifreli port yeni sertifikayı verir.
  S.gecisiBitir = () => {
    if (!S.gecis) return false;
    const caYeni = ciftOku(klasor, "ca-yeni"), yaprakYeni = ciftOku(klasor, "sunucu-yeni");
    gecisiTamamla(klasor, caYeni, yaprakYeni);
    ca = caYeni; yeni = null;
    doldur(ca, yaprakYeni, null, null);
    kayit.uyari("Sertifika geçişi bitti: şifreli bağlantı yeni sertifikayla (ECDSA P-384) çalışıyor; eski sertifika artık kullanılmıyor");
    haberVer();
    return true;
  };
  return S;
}
