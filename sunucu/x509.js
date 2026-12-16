// X.509 sertifika üretimi (ECDSA P-384 + SHA-384; eski RSA CA ile imza da olur).
// node-forge sadece RSA bilir; burada forge yalnızca ASN.1 kodlaması (DER) için kullanılır. Anahtar üretimi ve imza
// Node'un kendi şifreleme kütüphanesindedir (crypto.generateKeyPairSync, crypto.sign): kendi şifreleme yöntemimiz yok.
// Okuma (süre, adres, kim imzaladı) Node'un X509Certificate'iyle yapılır.
import crypto from "node:crypto";
import forge from "node-forge";

const { asn1 } = forge;
const U = asn1.Class.UNIVERSAL, T = asn1.Type;
const dizi = (l) => asn1.create(U, T.SEQUENCE, true, l);
const oid = (o) => asn1.create(U, T.OID, false, asn1.oidToDer(o).getBytes());
const tamsayi = (bayt) => asn1.create(U, T.INTEGER, false, bayt);
const sekizli = (bayt) => asn1.create(U, T.OCTETSTRING, false, bayt);
const bitler = (bayt) => asn1.create(U, T.BITSTRING, false, "\x00" + bayt);
const evet = () => asn1.create(U, T.BOOLEAN, false, "\xff");
const der = (n) => asn1.toDer(n).getBytes();
const ikili = (s) => Buffer.from(s, "binary");
// DER çöz; BIT STRING içi çözülmez (açık anahtar baytları olduğu gibi kalsın)
const derAc = (b) => asn1.fromDer(b, { decodeBitStrings: false });

const OID = {
  ecdsaSha384: "1.2.840.10045.4.3.3", rsaSha384: "1.2.840.113549.1.1.12",
  cn: "2.5.4.3", o: "2.5.4.10",
  basicConstraints: "2.5.29.19", keyUsage: "2.5.29.15", extKeyUsage: "2.5.29.37", serverAuth: "1.3.6.1.5.5.7.3.1",
  san: "2.5.29.17", ski: "2.5.29.14", aki: "2.5.29.35", nameConstraints: "2.5.29.30",
};

// Yeni anahtar çifti: ECDSA P-384 (Node KeyObject)
export function ecAnahtar() { return crypto.generateKeyPairSync("ec", { namedCurve: "P-384" }); }

// İmza algoritması imzalayan anahtarın türünden: EC → ecdsa-with-SHA384, RSA (eski CA) → sha384WithRSAEncryption
function imzaAlgoritmasi(anahtar) {
  if (anahtar.asymmetricKeyType === "ec") return dizi([oid(OID.ecdsaSha384)]);
  if (anahtar.asymmetricKeyType === "rsa") return dizi([oid(OID.rsaSha384), asn1.create(U, T.NULL, false, "")]);
  throw new Error("unsupported key type");
}

function ad(alanlar) {
  return dizi(alanlar.map(([o, deger]) => asn1.create(U, T.SET, true, [dizi([oid(o), asn1.create(U, T.UTF8, false, forge.util.encodeUtf8(deger))])])));
}
function zaman(t) { return t.getUTCFullYear() < 2050 ? asn1.create(U, T.UTCTIME, false, asn1.dateToUtcTime(t)) : asn1.create(U, T.GENERALIZEDTIME, false, asn1.dateToGeneralizedTime(t)); }
function uzanti(o, kritik, deger) { return dizi([oid(o), ...(kritik ? [evet()] : []), sekizli(der(deger))]); }

// Anahtar kimliği (SKI): açık anahtar bit dizisinin SHA-256'sı, ilk 160 bit (RFC 7093 yöntem 1). Güvenlik amacı yok, sadece eşleme.
function anahtarKimligi(acik) {
  const spki = derAc(acik.export({ type: "spki", format: "der" }).toString("binary"));
  return crypto.createHash("sha256").update(ikili(spki.value[1].value.slice(1))).digest().subarray(0, 20).toString("binary");
}

// Var olan bir sertifikanın kendi anahtar kimliği (SKI uzantısı); yoksa null. Alt sertifikanın "kim imzaladı" (AKI) alanı bununla aynı olmalı.
export function skiOku(pem) {
  try {
    const c = derAc(ikili(new crypto.X509Certificate(pem).raw).toString("binary"));
    const tbs = c.value[0];
    const uz = tbs.value.find((x) => x.tagClass === asn1.Class.CONTEXT_SPECIFIC && x.type === 3);
    for (const e of uz ? uz.value[0].value : []) {
      if (asn1.derToOid(e.value[0].value) === OID.ski) return derAc(e.value[e.value.length - 1].value).value;
    }
  } catch { /* yok */ }
  return null;
}

// Var olan bir sertifikanın "konu" adı, baytı baytına (alt sertifikanın "yayıncı" adı bununla birebir aynı olmalı)
function konuOku(pem) {
  const tbs = derAc(ikili(new crypto.X509Certificate(pem).raw).toString("binary")).value[0];
  return tbs.value[tbs.value[0].tagClass === asn1.Class.CONTEXT_SPECIFIC ? 5 : 4];
}

// IP adresini 4 bayta çevirir
const ip4 = (ip) => String.fromCharCode(...ip.split(".").map(Number));

// Sertifika üretir ve PEM döndürür.
// s: { konu: [[oid,değer]], yayinciPem: yayıncı CA'nın PEM'i | yok (kendi imzalı), acik, imzalayan (yayıncının özel anahtarı),
//      gun, ca: bool, adlar: { dns: [], ip: [] } (yaprak), kisit: DER bayt (CA ad kısıtı) }
export function sertifikaUret(s) {
  const seri = "\x01" + crypto.randomBytes(15).toString("binary"); // 120 bit rastgele; baştaki 0x01 seriyi pozitif ve 16 bayt tutar
  const simdi = Date.now();
  const ski = anahtarKimligi(s.acik);
  const uz = [];
  if (s.ca) {
    uz.push(uzanti(OID.basicConstraints, true, dizi([evet(), tamsayi("\x00")]))); // CA, altına ara CA yok
    uz.push(uzanti(OID.keyUsage, true, asn1.create(U, T.BITSTRING, false, "\x01\x06"))); // keyCertSign + cRLSign
    uz.push(uzanti(OID.ski, false, sekizli(ski)));
    if (s.kisit) uz.push(dizi([oid(OID.nameConstraints), evet(), sekizli(s.kisit)]));
  } else {
    uz.push(uzanti(OID.basicConstraints, true, dizi([])));
    uz.push(uzanti(OID.keyUsage, true, asn1.create(U, T.BITSTRING, false, "\x07\x80"))); // digitalSignature
    uz.push(uzanti(OID.extKeyUsage, false, dizi([oid(OID.serverAuth)])));
    const adlar = [...(s.adlar.dns || []).map((d) => asn1.create(asn1.Class.CONTEXT_SPECIFIC, 2, false, d)),
      ...(s.adlar.ip || []).map((ip) => asn1.create(asn1.Class.CONTEXT_SPECIFIC, 7, false, ip4(ip)))];
    uz.push(uzanti(OID.san, false, dizi(adlar)));
    uz.push(uzanti(OID.ski, false, sekizli(ski)));
  }
  const yayinciSki = s.yayinciPem ? skiOku(s.yayinciPem) : null;
  if (yayinciSki) uz.push(uzanti(OID.aki, false, dizi([asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, false, yayinciSki)])));
  const alg = imzaAlgoritmasi(s.imzalayan);
  const tbs = dizi([
    asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [tamsayi("\x02")]), // v3
    tamsayi(seri), alg, s.yayinciPem ? konuOku(s.yayinciPem) : ad(s.konu),
    dizi([zaman(new Date(simdi - 24 * 3600 * 1000)), zaman(new Date(simdi + s.gun * 24 * 3600 * 1000))]),
    ad(s.konu), derAc(s.acik.export({ type: "spki", format: "der" }).toString("binary")),
    asn1.create(asn1.Class.CONTEXT_SPECIFIC, 3, true, [dizi(uz)]),
  ]);
  const tbsDer = ikili(der(tbs));
  const imza = crypto.sign("sha384", tbsDer, s.imzalayan); // EC: DER biçimli ECDSA imzası; RSA: PKCS#1 v1.5
  const sertifika = ikili(der(dizi([tbs, imzaAlgoritmasi(s.imzalayan), bitler(imza.toString("binary"))])));
  return "-----BEGIN CERTIFICATE-----\n" + sertifika.toString("base64").match(/.{1,64}/g).join("\n") + "\n-----END CERTIFICATE-----\n";
}

export const AD = OID;

// Sertifikanın kısa tanımı (Ayarlar, güvenlik raporu): "ECDSA P-384 + SHA-384" gibi. Sır içermez.
export function sertifikaTuru(pem) {
  const c = new crypto.X509Certificate(pem), k = c.publicKey;
  const d = k.asymmetricKeyDetails || {};
  const anahtar = k.asymmetricKeyType === "ec" ? "ECDSA " + ({ secp384r1: "P-384", prime256v1: "P-256", "P-384": "P-384", "P-256": "P-256" }[d.namedCurve] || d.namedCurve)
    : k.asymmetricKeyType === "rsa" ? "RSA " + d.modulusLength : String(k.asymmetricKeyType);
  const alg = asn1.derToOid(derAc(ikili(c.raw).toString("binary")).value[1].value[0].value);
  const ozet = { [OID.ecdsaSha384]: "SHA-384", [OID.rsaSha384]: "SHA-384", "1.2.840.113549.1.1.11": "SHA-256", "1.2.840.10045.4.3.2": "SHA-256" }[alg] || alg;
  return anahtar + " + " + ozet;
}
