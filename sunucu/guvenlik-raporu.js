// yongastream · sunucu/guvenlik-raporu.js · "Güvenlik raporu" (V kartı §8; Düzenleyici → Cihazlar → Bağlantı güvenliği, sadece bilgisayar)
// Soran birine verilebilecek tarihli, tek düz yazı dosyası: kullanılan yöntemler (TLS ayarı, sertifikalar, şifreli saklama, cihaz
// anahtarı özeti, yedek) ve rapor hazırlanırken çalışan canlı denetimlerin sonucu:
//   - program kendi şifreli portuna telefon gibi bağlanır; TLS sürümü, şifre takımı ve anahtar değişimi grubu BURADA ÖLÇÜLÜR
//     (istemci tarafında Node grubu söyler; Cihazlar listesindeki telefon grubu ise hesaplanır, tls-ayar.js)
//   - TLS 1.2 ile bağlanma reddediliyor mu; sunucu sertifikası CA ile doğrulanıyor mu; CA ad kısıtı var ve kritik mi
//   - diskte şifre/anahtarlar şifreli mi (yonga-sir:2), cihaz kayıtlarında sadece SHA-512 özet mi, kayıtta eşleştirme kodu var mı
// Rapora girmeyenler: şifre, anahtar, özet, eşleştirme kodu, belirteç, pencere başlığı, IP adresi, cihaz adı (cihazlar "Cihaz 1, 2…").
// Bunlar raporda hiç okunmaz ya da sadece "var mı" diye karşılaştırılır; guvenlik-denetim raporun metnini ayrıca tarar.
// Sunucu dosya yazmaz: rapor programın penceresine gider, kaydetme penceresi sorun raporuyla aynı yoldan (masaustu "rapor-kaydet").
import fs from "node:fs";
import path from "node:path";
import tls from "node:tls";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { VERI, ayar, PROGRAM_SURUM_YAZI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { sifrelemeVar, sirBilgisi } from "./sirlar.js";
import { TLS_SECENEK, PQ_VAR, BORINGSSL } from "./tls-ayar.js";
import { T } from "./dil.js";

const iki = (n) => String(n).padStart(2, "0");
const oku = (ad) => { try { return fs.readFileSync(path.join(VERI, ad), "utf8"); } catch { return null; } };
const GRUP_ADI = { secp384r1: "P-384", prime256v1: "P-256" };

// Kendi şifreli portuna bağlanma (telefon gibi). Döner: { ok, surum, takim, grup } ya da { ok: false, hata }
// Zinciri TLS kütüphanesine doğrulatmaz (Electron'un BoringSSL'i CA ad kısıtındaki IP adlarını okuyamaz, bağlantıyı keser);
// onun yerine gelen sertifikanın bayt bayt bizim sunucu sertifikamız olduğu karşılaştırılır. Zincir ayrı maddede doğrulanır.
function baglan(yaprakDer, ek = {}) {
  return new Promise((coz) => {
    let bitti = false;
    const s = tls.connect({ host: "127.0.0.1", port: ayar.httpsPort, rejectUnauthorized: false, ecdhCurve: TLS_SECENEK.ecdhCurve, ...ek }, () => {
      const g = (() => { try { return s.getEphemeralKeyInfo() || {}; } catch { return {}; } })();
      const gelen = (() => { try { return Buffer.from(s.getPeerX509Certificate().raw); } catch { return null; } })();
      bitti = true;
      if (!gelen || !gelen.equals(yaprakDer)) { coz({ ok: false, hata: "baska-sertifika" }); s.destroy(); return; }
      coz({ ok: true, surum: s.getProtocol(), takim: (s.getCipher() || {}).standardName || "", grup: GRUP_ADI[g.name] || g.name || "" });
      s.end();
    });
    s.on("error", (h) => { if (!bitti) { bitti = true; coz({ ok: false, hata: (h && h.code) || "hata" }); } });
    s.setTimeout(4000, () => { if (!bitti) { bitti = true; coz({ ok: false, hata: "zaman" }); } s.destroy(); });
  });
}
// Ad kısıtı uzantısı (2.5.29.30) var ve kritik mi
function adKisitiKritik(pem) {
  const der = Buffer.from(new crypto.X509Certificate(pem).raw);
  const i = der.indexOf(Buffer.from("0603551d1e", "hex"));
  return i > 0 && der.subarray(i + 5, i + 8).equals(Buffer.from("0101ff", "hex"));
}

export function guvenlikRaporuKur({ P, sertifika }) {
  const TIPLER = ["guvenlikRaporu"];

  async function hazirla(ws) {
    const t = (a, d) => T(ws, "sunucu.guvenlikRaporu." + a, d);
    const simdi = new Date();
    const tur = sertifika.tur();
    const yaprak = sertifika.cert.split("-----END CERTIFICATE-----")[0] + "-----END CERTIFICATE-----\n";

    // ---- Canlı denetimler
    const d = []; // { ad, durum: "iyi"|"uyari"|"hata", deger }
    const ekle = (ad, durum, deger) => d.push({ ad: t(ad), durum, deger });
    const yaprakDer = Buffer.from(new crypto.X509Certificate(yaprak).raw);
    const b = await baglan(yaprakDer);
    const olculen = b.ok ? [String(b.surum).replace("TLSv", "TLS "), String(b.takim).replace(/^TLS_/, "").replace(/_SHA\d+$/, "").replace(/_/g, "-"), b.grup].filter(Boolean).join(" · ") : b.hata;
    ekle("dBaglanti", b.ok && b.surum === "TLSv1.3" && (!PQ_VAR || b.grup === "X25519MLKEM768") ? "iyi" : b.ok ? "uyari" : "hata", olculen);
    const b12 = await baglan(yaprakDer, { maxVersion: "TLSv1.2" });
    ekle("dTls12", b12.ok ? "hata" : "iyi", b12.ok ? t("baglandi") : t("reddedildi"));
    let zincir = false;
    try { const x = new crypto.X509Certificate(yaprak), ca = new crypto.X509Certificate(sertifika.caPem); zincir = x.checkIssued(ca) && x.verify(ca.publicKey); } catch { zincir = false; }
    ekle("dSertifika", zincir ? "iyi" : "hata", zincir ? t("tamam") : t("dogrulanamadi"));
    const kisit = (() => { try { return adKisitiKritik(sertifika.caPem); } catch { return false; } })();
    ekle("dKisit", kisit ? "iyi" : "hata", kisit ? t("tamam") : t("yok"));
    // Diskteki sırlar: sadece önek karşılaştırılır, değer okunmaz/yazılmaz
    const sifreli = sifrelemeVar();
    const ayarHam = (() => { try { return JSON.parse(oku("ayar.json") || "{}"); } catch { return {}; } })();
    const obs = typeof ayarHam.obsSifre === "string" ? ayarHam.obsSifre : "";
    const anahtarlar = ["ca.key", "sunucu.key"].map(oku).filter((x) => x !== null);
    const duz = (obs && !obs.startsWith("yonga-sir:2:")) || anahtarlar.some((x) => !x.trim().startsWith("yonga-sir:2:"));
    ekle("dSirlar", !sifreli ? "uyari" : duz ? "hata" : "iyi", !sifreli ? t("sifrelemeKapali") : duz ? t("duzVar") : t("tamam"));
    const cihazlar = (() => { try { const l = JSON.parse(oku("cihazlar.json") || "{}").cihazlar; return Array.isArray(l) ? l : []; } catch { return []; } })();
    const eski = cihazlar.filter((c) => !/^[0-9a-f]{128}$/.test(String(c && c.ozet))).length;
    const anahtarAlani = cihazlar.some((c) => c && Object.hasOwn(c, "anahtar"));
    ekle("dOzet", anahtarAlani ? "hata" : eski ? "uyari" : "iyi", anahtarAlani ? t("anahtarVar") : eski ? t("eskiOzet", { n: eski }) : t("tamam"));
    const adres = P.baglanti && P.baglanti.eslestirmeAdresi ? P.baglanti.eslestirmeAdresi() : null;
    const kod = adres ? (/eslestir=([^&#]+)/.exec(adres) || [])[1] : null;
    const log = oku("kayit.log") || "";
    ekle("dKayit", kod && log.includes(kod) ? "hata" : "iyi", kod && log.includes(kod) ? t("kodKayitta") : t("tamam"));

    // ---- Bilgiler (sır yok; adlar ve adresler yok)
    const eslesmis = cihazlar.length;
    const bagli = [];
    for (const w of wss.clients) {
      if (!w.yetkili || w.yerel || w.deneme || w.rol === "ekran" || !w.tls) continue;
      const i = cihazlar.findIndex((c) => w.cihaz && c.id === w.cihaz.id);
      bagli.push(`${t("cihaz", { n: i < 0 ? "?" : i + 1 })} · ${String(w.tls.surum).replace("TLSv", "TLS ")} · ${w.tls.takim}${w.tls.grup ? " · " + w.tls.grup + " " + t("hesaplanan") : ""}`);
    }
    const tlsKutuphanesi = BORINGSSL ? "BoringSSL" : "OpenSSL " + process.versions.openssl;
    const platform = (process.versions.electron ? `Electron ${process.versions.electron} · ` : "") + `Node ${process.versions.node} · ${tlsKutuphanesi}`;
    const iyi = d.filter((x) => x.durum === "iyi").length, uyari = d.filter((x) => x.durum === "uyari").length, hata = d.filter((x) => x.durum === "hata").length;
    const isaret = { iyi: "[✓]", uyari: "[!]", hata: "[✗]" };
    const tarih = `${simdi.getFullYear()}-${iki(simdi.getMonth() + 1)}-${iki(simdi.getDate())} ${iki(simdi.getHours())}:${iki(simdi.getMinutes())}`;
    const satir = (a, v) => `${t(a).padEnd(22)}: ${v}`;
    const metin = [
      t("baslik"),
      "=".repeat(t("baslik").length),
      satir("tarih", tarih),
      satir("program", PROGRAM_SURUM_YAZI),
      satir("platform", platform),
      "",
      satir("baglanti", `TLS 1.3 · ${TLS_SECENEK.ciphers.split(":").join(", ")}`),
      satir("anahtarDegisimi", TLS_SECENEK.ecdhCurve.split(":").join(", ") + (PQ_VAR ? "" : " · " + t("pqYok"))),
      satir("sunucuSertifikasi", `${tur.sunucu} · ${t("gun", { n: tur.sunucuGun })}`),
      satir("yerelCa", `${tur.ca} · ${t("gun", { n: tur.caGun })}`),
      satir("parmakIzi", tur.parmakIzi),
      ...(tur.gecis ? [satir("gecis", tur.gecis.ca)] : []),
      satir("saklananSirlar", sirBilgisi().katman),
      satir("cihazAnahtari", t("cihazAnahtariDeger")),
      satir("yedek", t("yedekDeger")),
      satir("cihazlar", t("cihazlarDeger", { eslesmis, bagli: bagli.length })),
      ...bagli.map((x) => "  - " + x),
      "",
      `${t("denetimler")} (${t("sonuc", { iyi, uyari, hata })})`,
      "-".repeat(40),
      ...d.map((x) => `${isaret[x.durum]} ${x.ad}: ${x.deger}`),
      "",
      t("icermez"),
      "",
    ].join("\r\n");
    const ozet = [
      { simge: "kilit", ad: t("baglanti"), alt: olculen },
      { simge: "kilit", ad: t("sunucuSertifikasi"), alt: `${tur.sunucu} · ${t("gun", { n: tur.sunucuGun })}` },
      { simge: hata ? "uyari" : "tamam", ad: t("denetimler"), alt: t("sonuc", { iyi, uyari, hata }) },
    ];
    const ad = `yongastream-guvenlik-${simdi.getFullYear()}${iki(simdi.getMonth() + 1)}${iki(simdi.getDate())}-${iki(simdi.getHours())}${iki(simdi.getMinutes())}${iki(simdi.getSeconds())}.txt`;
    return { ad, ozet, metin };
  }

  async function mesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (!ws.yerel) {
      kayit.uyari("[güvenlik raporu] İstek reddedildi: sadece bilgisayardan", ws.cihaz && ws.cihaz.ad);
      return gonder(ws, { tip: "guvenlikRaporu", istek, ok: false, hata: T(ws, "sunucu.sorunBildir.c.sadeceBilgisayar") });
    }
    try { gonder(ws, { tip: "guvenlikRaporu", istek, ok: true, ...(await hazirla(ws)) }); }
    catch (h) { kayit.hata("[güvenlik raporu] Hazırlanamadı", h && h.message); gonder(ws, { tip: "guvenlikRaporu", istek, ok: false, hata: T(ws, "sunucu.sorunBildir.c.hazirlanamadi") }); }
  }

  return { TIPLER, mesaj };
}
