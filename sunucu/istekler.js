// Dosya sunma ve HTTP istekleri parçası: arayüz ve OBS ekran sayfaları, eşleştirme QR'ı, telefona yüklenecek sertifika.
// İki port: şifresiz (port; kurulum sayfası ve bilgisayarın kendi penceresi) ve şifreli (httpsPort; telefon uygulaması).
// Şifresiz port, şifreli gelen bağlantıya sadece "/saglik" cevabı verir: sertifika geçişinde telefonun yeni sertifikaya güvenip
// güvenmediği buradan denenir (sertifika.js, tls-ayar.js). Telefon bağlantısı (WebSocket) baglanti.js'tedir.
import http from "node:http";
import https from "node:https";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { kayit } from "./kayit.js";
import { KOK, ayar } from "./ayarlar.js";
import { adresGecerli, yerelMi, yerelBelirtecDogru } from "./guvenlik.js";
import { parcaHatasi } from "./parca.js";
import { TLS_SECENEK, dinleyici } from "./tls-ayar.js";
import { resimIstegi, resimSun } from "./resim-yolu.js";
import { onizlemeKokenleri } from "./baglanti-onizleme.js";

const KLASORLER = [
  { onek: "/mevcut/", klasor: path.join(KOK, "mevcut") },
  { onek: "/", klasor: path.join(KOK, "arayuz") },
];
// Ayarlar → Genel → Hakkında'nın okuduğu iki belge (arayuz/js/hakkinda.js). Sabit liste: adres dosya yoluna çevrilmez. Pakette belgeler
// app.asar'ın içinde değil kurulum klasöründedir (package.json build.extraFiles): <kurulum>/resources/app.asar → iki üst klasör
const BELGE_KOK = path.basename(KOK) === "app.asar" ? path.join(KOK, "..", "..") : KOK;
const BELGELER = new Map([["/lisans.txt", "LICENSE"], ["/lisans-parcalar.txt", "THIRD-PARTY-LICENSES.md"]]);
const TURLER = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".webm": "video/webm", ".wav": "audio/wav",
  ".mp3": "audio/mpeg", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

// Her cevapta olan temel güvenlik başlıkları
const TEMEL_BASLIKLAR = {
  "X-Content-Type-Options": "nosniff",
  // Başka bir web sitesi paneli görünmez bir çerçeveye (iframe) koyup kullanıcıya düğme tıklatamasın
  "X-Frame-Options": "SAMEORIGIN",
  // Eşleştirme kodu adreste durduğu için başka sitelere adres sızdırılmaz
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "geolocation=(), payment=(), usb=(), serial=(), hid=()",
};

// İçerik güvenlik kuralı (CSP), arayüz sayfaları için: kod sadece programın kendi dosyalarından ve sayfadaki sabit
// <script> bloklarından (özetleriyle) çalışır; başka siteye bağlanılmaz, sayfa başka siteye çerçevelenmez.
// Satır içi stil serbest (arayüz öğelere stil yazıyor). Resimler: kendi dosyaları, data: ve blob: (kullanıcının düğme resmi).
// OBS ekran sayfaları (mevcut/) aynı kuralı alır; tek farkla: resim ve ses/video her http(s) adresinden olabilir (eski
// kurulumda adreste verilen logo/arka plan). Resim kod çalıştıramaz; kod yine sadece programın kendi dosyalarından.
const betikOzetleri = new Map(); // dosya yolu -> { zaman, ozetler }
function satirIciBetikler(tam, icerik, zaman) {
  const o = betikOzetleri.get(tam);
  if (o && o.zaman === zaman) return o.ozetler;
  const ozetler = [];
  // Tarayıcı özeti satır sonları LF'ye çevrilmiş metinden hesaplar
  for (const m of icerik.toString("utf8").replace(/\r\n?/g, "\n").matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    ozetler.push("'sha256-" + crypto.createHash("sha256").update(m[1], "utf8").digest("base64") + "'");
  }
  betikOzetleri.set(tam, { zaman, ozetler });
  return ozetler;
}
function icerikKurali(istek, ozetler, ekran) {
  const host = String(istek.headers.host || ""); // adresGecerli'den geçmiş: localhost ya da IP (+port)
  const ad = host.replace(/:\d+$/, "");
  // OBS ekran sayfaları dış adrese istek atmasın (yayıncının IP'si öğrenilebilirdi). Ekranların resimleri
  // ortak ayarda data: olarak durur. Tek istisna eski adres desteği: mola ekranı adresinde ?logo=… / ?arkaplan=… ile dış resim
  // verildiyse (eski yayın paneliyle kurulmuş OBS kaynağı) sadece o resmin sitesine izin verilir.
  let dis = "";
  if (ekran) {
    const kaynak = new Set();
    try {
      const p = new URL(istek.url, "http://x").searchParams;
      for (const k of ["logo", "arkaplan"]) {
        const v = p.get(k);
        if (v && /^https?:\/\//i.test(v)) { const o = new URL(v).origin; if (/^https?:\/\/[A-Za-z0-9.\-[\]:]+$/.test(o)) kaynak.add(o); }
      }
    } catch { /* bozuk adres: dış kaynak yok */ }
    dis = [...kaynak].map((o) => " " + o).join("");
  }
  return [
    "default-src 'self'",
    "script-src 'self' " + ozetler.join(" "),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:" + dis,
    "media-src 'self' data: blob:" + dis,
    "font-src 'self' data:",
    `connect-src 'self' ws://${host} wss://${host} https://${ad}:${ayar.httpsPort} https://${ad}:${ayar.port}`,
    "frame-src 'self'", "worker-src 'self'", "manifest-src 'self'",
    "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'",
  ].join("; ");
}

// Yayın önizlemesi sayfası (PB 7; arayuz/onizleme.html): sadece platformların resmî gömülü oynatıcısını taşıyan boş çerçeve. Kod
// çalıştırmaz (betik yok; oynatıcıyı programın kendi sayfası içine koyar), sadece programın kendi sayfasına çerçevelenir; çerçeve izni
// SADECE bağlantı parçalarının tanıttığı tam oynatıcı kökenlerine açılır. Oynatıcı Referer ister (YouTube "Hata 153"): bu sayfada
// adres yerine sadece köken gider (strict-origin-when-cross-origin; sayfanın adresinde sır yok). Öbür sayfaların başlıkları değişmez.
export const ONIZLEME_SAYFASI = "onizleme.html";
export function onizlemeKurali() {
  const kokenler = onizlemeKokenleri();
  return ["default-src 'none'", "style-src 'self'", "frame-src " + (kokenler.length ? kokenler.join(" ") : "'none'"),
    "script-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'self'"].join("; ");
}

function dosyaSun(istek, yanit) {
  let yol;
  try { yol = decodeURIComponent(new URL(istek.url, "http://x").pathname); }
  catch { return hataYaz(yanit, 400, "Geçersiz adres"); } // dil-tr
  // Windows'a özgü yazımlar: ":" (dosya akışı, ör. index.html::$DATA uzantı denetimini aşar) ve boş karakter reddedilir
  if (/[:\0]/.test(yol)) return hataYaz(yanit, 400, "Geçersiz adres"); // dil-tr
  const k = KLASORLER.find((x) => yol.startsWith(x.onek));
  let goreli = yol.slice(k.onek.length) || "index.html";
  const belge = BELGELER.get(yol), tam = belge ? path.join(BELGE_KOK, belge) : path.resolve(k.klasor, goreli);
  // Klasör dışına çıkma (../) denemelerini engelle
  if (!belge && !tam.startsWith(k.klasor + path.sep) && tam !== k.klasor) return hataYaz(yanit, 403, "Yasak");
  fs.stat(tam, (h, st) => {
    if (h || !st.isFile()) return hataYaz(yanit, 404, "Bulunamadı");
    const tur = belge ? "text/plain; charset=utf-8" : TURLER[path.extname(tam).toLowerCase()] || "application/octet-stream";
    const basliklar = {
      ...TEMEL_BASLIKLAR,
      "Content-Type": tur,
      "Content-Length": st.size,
      // Sayfa, stil ve kod dosyaları hep taze alınır (güncellemeden sonra eski ve yeni parçalar karışmasın)
      "Cache-Control": /^text\/(html|css|javascript)/.test(tur) ? "no-store" : "max-age=60",
    };
    // Arayüz ve OBS ekran sayfası: içerik güvenlik kuralı (satır içi betiklerin özeti için dosya okunur; küçük dosyalar)
    if (tur.startsWith("text/html")) {
      return fs.readFile(tam, (h2, icerik) => {
        if (h2) return hataYaz(yanit, 404, "Bulunamadı");
        basliklar["Content-Length"] = icerik.length;
        if (k.onek === "/" && goreli === ONIZLEME_SAYFASI) {
          basliklar["Content-Security-Policy"] = onizlemeKurali();
          basliklar["Referrer-Policy"] = "strict-origin-when-cross-origin";
        } else basliklar["Content-Security-Policy"] = icerikKurali(istek, satirIciBetikler(tam, icerik, st.mtimeMs), k.onek === "/mevcut/");
        yanit.writeHead(200, basliklar);
        yanit.end(istek.method === "HEAD" ? undefined : icerik);
      });
    }
    yanit.writeHead(200, basliklar);
    if (istek.method === "HEAD") return yanit.end();
    fs.createReadStream(tam).on("error", () => yanit.destroy()).pipe(yanit);
  });
}

function hataYaz(yanit, kod, mesaj) {
  yanit.writeHead(kod, { ...TEMEL_BASLIKLAR, "Content-Type": "text/plain; charset=utf-8" });
  yanit.end(mesaj);
}

// sertifika: sertifika.js'in hazırladığı { key, cert, caDer, gecis }
// eslestirmeAdresi: telefonun okuttuğu QR'daki adresi veren işlev (baglanti.js)
// gecisKaniti(belirtec): sertifika geçişinde telefon yeni sertifikayla bağlanabildi (baglanti.js)
export function isteklerKur({ sertifika, eslestirmeAdresi, gecisKaniti }) {
  async function istekIsle(istek, yanit, guvenli) {
    if (!adresGecerli(istek)) {
      kayit.uyari("Tanınmayan adresle gelen istek reddedildi", String(istek.headers.host || "").slice(0, 80));
      return hataYaz(yanit, 403, "Yasak");
    }
    if (istek.method !== "GET" && istek.method !== "HEAD") return hataYaz(yanit, 405, "İzin verilmiyor"); // dil-tr
    const url = new URL(istek.url, "http://x");
    const yol = url.pathname;
    // Eşleştirme QR'ı: sadece bilgisayarın kendi penceresine (Ayarlar → Cihazlar'da gösterilir; yerel belirteçle, S4)
    if (yol === "/eslestirme-qr.svg") {
      if (!yerelMi(istek) || !yerelBelirtecDogru(url.searchParams.get("y"))) return hataYaz(yanit, 403, "Yasak");
      const adres = eslestirmeAdresi();
      if (!adres) return hataYaz(yanit, 404, "Ağ bulunamadı"); // dil-tr
      const svg = await QRCode.toString(adres, { type: "svg", margin: 1 });
      yanit.writeHead(200, { ...TEMEL_BASLIKLAR, "Content-Type": "image/svg+xml", "Cache-Control": "no-store" });
      return yanit.end(svg);
    }
    // Telefona yüklenecek sertifika (gizli bir şey değil; sadece "bu bilgisayara güven" bilgisi)
    // Sertifika geçişinde yeni CA ayrı adresten iner (kurulum.html?yeni=1); dosya adı aynı kalır (kurulum adımları aynı).
    // Yeni CA sadece şifreli porttan verilir: telefon onu eski (zaten güvendiği) sertifikayla doğrulanmış bağlantıdan alır; aynı ağda
    // araya giren biri şifresiz yolda dosyayı kendi sertifikasıyla değiştiremez (geçiş bitince telefon kaçırdıysa şifresiz kurulum +
    // parmak izi karşılaştırması kalır, kurulum.html)
    if (yol === "/yongastream-sertifika.crt" || yol === "/yongastream-sertifika-yeni.crt") {
      const yeni = yol.endsWith("-yeni.crt");
      if (yeni && (!sertifika.gecis || !guvenli)) return hataYaz(yanit, 404, "Bulunamadı");
      yanit.writeHead(200, { ...TEMEL_BASLIKLAR, "Content-Type": "application/x-x509-ca-cert", "Content-Disposition": 'attachment; filename="yongastream-sertifika.crt"', "Cache-Control": "no-store" });
      return yanit.end(yeni ? sertifika.gecis.caDer : sertifika.caDer);
    }
    if (yol === "/kurulum-bilgi.json") {
      yanit.writeHead(200, { ...TEMEL_BASLIKLAR, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      return yanit.end(JSON.stringify({ httpsPort: ayar.httpsPort, port: ayar.port, gecis: !!sertifika.gecis }));
    }
    // Kurulum sayfası sertifikanın yüklü olup olmadığını bu adrese şifreli istek atarak anlar
    if (yol === "/saglik") { yanit.writeHead(204, { "Cache-Control": "no-store" }); return yanit.end(); }
    // Platform resimleri (rozet, hesap resmi; resim-yolu.js): sunucu indirir, buradan verir. Sadece bilgisayarın kendi penceresine ve
    // şifreli porta (eşleşmiş telefon); şifresiz porttan telefona hiç verilmez
    if (resimIstegi(yol)) {
      if (!guvenli && !yerelMi(istek)) return hataYaz(yanit, 403, "Yasak");
      return resimSun(yol, istek, yanit, TEMEL_BASLIKLAR);
    }
    // Tasarım vitrini ve Bitig (TASARIM.md) sadece bu bilgisayarın kendi tarayıcısında açılır; telefona gösterilmez
    // (Windows büyük/küçük harf, sondaki nokta ve ::$DATA gibi yazımlarla aşılmasın diye adın başına bakılır)
    if (!yerelMi(istek)) {
      let ad = ""; try { ad = path.basename(decodeURIComponent(yol)).toLowerCase(); } catch { ad = ""; }
      if (ad.startsWith("vitrin") || ad.startsWith("bitig")) return hataYaz(yanit, 403, "Yasak");
    }
    // Telefon şifresiz adresten uygulamayı açmaya çalışırsa kurulum sayfasına yönlendir
    if (!guvenli && !yerelMi(istek) && (yol === "/" || yol === "/index.html") && !url.searchParams.has("sertifikasiz")) {
      yanit.writeHead(302, { ...TEMEL_BASLIKLAR, Location: "/kurulum.html" + url.search, "Cache-Control": "no-store" });
      return yanit.end();
    }
    dosyaSun(istek, yanit);
  }

  // Bir istekte çıkan hata parçanın adıyla kayda yazılır; sunucu ve diğer istekler etkilenmez
  const isle = (guvenli) => (i, y) => {
    try { istekIsle(i, y, guvenli).catch((h) => parcaHatasi("istekler", h)); }
    catch (h) { parcaHatasi("istekler", h); }
  };
  // Yavaş/yarım istekle (slowloris) ya da çok sayıda bağlantıyla yorulmasın: başlıklar 10 sn, istek 30 sn,
  // boşta bekleyen bağlantı 5 sn, TLS el sıkışması 10 sn; en fazla 1000 açık bağlantı (telefonlar + OBS ekranları + sayfa dosyaları; düşük sınır saldırgana yuva doldurma imkânı verirdi;
  // WebSocket'e geçen bağlantılar bu zaman aşımlarından etkilenmez). Denetim aralığı 2 sn (varsayılan 30 sn).
  const SINIR = { headersTimeout: 10000, requestTimeout: 30000, keepAliveTimeout: 5000, connectionsCheckingInterval: 2000 };
  const sunucu = http.createServer(SINIR, isle(false));
  const guvenliSunucu = https.createServer({ ...SINIR, ...TLS_SECENEK, key: sertifika.key, cert: sertifika.cert, handshakeTimeout: 10000 }, isle(true));
  // Kurulum portunda şifreli gelen bağlantı: sadece sağlık ve geçiş kanıtı (uygulamanın kendisi bu adresten sunulmaz)
  const gecisKimlik = () => sertifika.gecis || sertifika;
  const kurulumTls = https.createServer({ ...SINIR, ...TLS_SECENEK, key: gecisKimlik().key, cert: gecisKimlik().cert, handshakeTimeout: 10000 }, (i, y) => {
    try {
      if (!adresGecerli(i)) return hataYaz(y, 403, "Yasak");
      const u = new URL(i.url, "http://x");
      if ((i.method !== "GET" && i.method !== "HEAD") || u.pathname !== "/saglik") return hataYaz(y, 404, "Bulunamadı");
      const b = u.searchParams.get("g");
      if (b && gecisKaniti) gecisKaniti(b);
      y.writeHead(204, { ...TEMEL_BASLIKLAR, "Cache-Control": "no-store" }); y.end();
    } catch (h) { parcaHatasi("istekler", h); }
  });
  for (const s of [sunucu, guvenliSunucu, kurulumTls]) Object.assign(s, { headersTimeout: SINIR.headersTimeout, requestTimeout: SINIR.requestTimeout, keepAliveTimeout: SINIR.keepAliveTimeout });
  // Geçiş bitince şifreli port yeni sertifikaya geçer (açık bağlantılar etkilenmez)
  sertifika.degisince(() => {
    guvenliSunucu.setSecureContext({ ...TLS_SECENEK, key: sertifika.key, cert: sertifika.cert });
    kurulumTls.setSecureContext({ ...TLS_SECENEK, key: gecisKimlik().key, cert: gecisKimlik().cert });
  });
  // Dinleyen portlar: gelen bağlantı TLS mi diye bakılıp ilgili sunucuya verilir (en fazla 1000 açık bağlantı, S10)
  const anaDinleyici = dinleyici({ tlsSunucu: guvenliSunucu });
  const kurulumDinleyici = dinleyici({ tlsSunucu: kurulumTls, duzSunucu: sunucu });
  return { sunucu, guvenliSunucu, anaDinleyici, kurulumDinleyici };
}
