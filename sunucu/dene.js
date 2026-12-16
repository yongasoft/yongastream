// Kendini dene parçası (Ayarlar → Kendini dene; sadece bilgisayarın kendisi, ws.yerel).
// Program kendini tehlikesizce dener ve { grup, ad, durum: "iyi"|"uyari"|"hata", deger } listesi döner:
//   bölümler (parça hataları), OBS'ten sadece okuma (Get… istekleri) ve süreleri, ekran sayfaları (mevcut/) sunucudan açılıyor mu,
//   cihazlar, sertifika ve şifreli saklama, veri klasöründeki ayar dosyaları okunabiliyor mu.
// Kesin sınır: OBS'te hiçbir şey değişmez (sadece Get… istekleri), tuş/fare gönderilmez, makro çalışmaz, dosya yazılmaz
// (rapor sadece bellekte, cevapla gider). Rapora pencere başlığı, dosya yolu, şifre ya da anahtar girmez: sadece sayılar,
// dosya adları ve sabit yazılar; hata yazılarındaki yollar silinir (gizle).
// Arayüzün istek→cevap yolu (sahne bilgisi, kısayol programları, kurulu programlar) arayuz/js/dene.js'te denenir.
// Test botu (iş kartı KT, Parça 1): program bilgisi (sürümler, dil dosyaları, işlem listesi, ev ağı adresi, yedek, veri klasörü
// yazılabilir mi), platform bağlantıları (bilinen durumdan, yeni dış istek yok) ve otomatik algılamalar (monitör, öndeki pencere,
// çalışan program sayısı, ses durumu, Voicemeeter) eklendi; hepsi salt okuma, sadece sayı / var-yok. Tek yazan yoklama veri
// klasöründeki geçici dosyadır: yazılır, okunur, silinir (finally); yarıda kalırsa açılışta silinir (deneKur). Sonuç diske yazılmaz.
// OBS denemesinden (sunucu/test-botu.js) kalan varsa burada sayısıyla görünür.
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import { X509Certificate } from "node:crypto";
import { kayit } from "./kayit.js";
import { KOK, VERI, ayar, PROGRAM_SURUM } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { parcaDurumlari } from "./parca.js";
import { sifrelemeVar } from "./sirlar.js";

import { dilHatasi, T, DIL_KLASORU } from "./dil.js";
const SURE = 5000;       // tek bir okuma en fazla bu kadar beklenir
const YAVAS_MS = 1000;   // bundan uzun süren okuma sarı
const BOLUM_ADI = {
  ayarlar: "Ayarlar", obs: "OBS bağlantısı", ekranlar: "Ekran sayfaları", otomasyon: "Otomasyon", makro: "Makro",
  programlar: "Program bağlama", mikser: "Mikser", sayaclar: "Sayaçlar", listeler: "Yayın listeleri", yayinEkranlari: "Bilgi bantları ve ilerleme çubukları", kisayollar: "Kısayol çekme", sahneler: "Sahne şablonları",
  yonetici: "Yönetici cihaz", baglanti: "Telefon bağlantısı", komutlar: "Komut dağıtımı", sertifika: "Sertifika",
  istekler: "Dosya sunma", dene: "Kendini dene", testBotu: "Test botu",
};
// Yazılabilirlik yoklamasının geçici dosyası (veri klasöründe; .json değil: yedeğe ve ayar okumasına girmez)
const GECICI = /^\.test-botu-[0-9a-f]{12}\.tmp$/;


// Hata yazısındaki dosya yolları ve adresler rapora girmez; yazı kısaltılır
function gizle(s) {
  return String(s || "").replace(/file:\/\/\S+/gi, "…").replace(/[A-Za-z]:[\\/][^\s'"]*/g, "…").replace(/\\\\[^\s'"]+/g, "…")
    .replace(/(^|[\s'"(])\/[^\s'"]+/g, "$1…").slice(0, 120);
}
function sureli(is, ms = SURE) {
  return Promise.race([is, new Promise((_, red) => setTimeout(() => red(dilHatasi("sunucu.dene.snIcindeCevapGelmedi", { ms: ms / 1000 })), ms))]);
}
// is() süresini ölçer; sonuç { deger, ms } ya da hata
async function olc(is) {
  const bas = Date.now();
  const deger = await sureli(is());
  return { deger, ms: Date.now() - bas };
}

// obs: ObsBaglanti; P: parça listesi; sertifika: sertifika.js'in { cert, caPem }
export function deneKur({ obs, P, sertifika }) {
  // Önceki yoklama yarıda kaldıysa (program kapandı) geçici dosyası silinir
  try { for (const ad of fs.readdirSync(VERI)) if (GECICI.test(ad)) fs.rmSync(path.join(VERI, ad), { force: true }); } catch { /* klasör yoksa yoklama söyler */ }
  function bolumler() {
    return Object.entries(parcaDurumlari()).map(([ad, d]) => ({ grup: "Bölümler", ad: BOLUM_ADI[ad] || ad,
      durum: d.calisiyor ? "iyi" : "hata", deger: d.calisiyor ? "Çalışıyor" : "Açılamadı: " + gizle(d.hata) }));
  }

  // OBS'ten sadece okuma: her biri tek Get… isteği; yazma yok
  async function obsOku() {
    const g = "OBS";
    if (!obs.bagli) return [{ grup: g, ad: "Bağlantı", durum: "uyari", deger: "OBS'e bağlı değil" + (obs.sonHata ? " (" + gizle(obs.sonHata) + ")" : "") }];
    const c = (istek, veri) => obs.obs.call(istek, veri);
    const okumalar = [
      ["Sürüm", () => c("GetVersion"), (r) => `OBS ${r.obsVersion} · WebSocket ${r.obsWebSocketVersion}`],
      ["Sahneler", () => c("GetSceneList"), (r) => `${r.scenes.length} sahne`],
      ["Kaynaklar", () => c("GetInputList"), (r) => `${r.inputs.length} kaynak`],
      ["Tuval", () => c("GetVideoSettings"), (r) => `${r.baseWidth}×${r.baseHeight}, ${Math.round(r.fpsNumerator / (r.fpsDenominator || 1))} fps`],
      ["Mikser", () => Promise.all([...obs.sesKimlik.values()].map((u) => c("GetInputVolume", { inputUuid: u }))), (r) => `${r.length} ses kaynağı okundu`],
    ];
    const liste = [{ grup: g, ad: "Bağlantı", durum: "iyi", deger: "Bağlı" }];
    for (const [ad, is, yaz] of okumalar) {
      try {
        const { deger, ms } = await olc(is);
        liste.push({ grup: g, ad, durum: ms > YAVAS_MS ? "uyari" : "iyi", deger: `${yaz(deger)} · ${ms} ms` });
      } catch (h) { liste.push({ grup: g, ad, durum: "hata", deger: "Okunamadı: " + gizle(h && h.message) }); }
    }
    return liste;
  }

  // Bilgisayarın kendi sunucusuna istek (OBS'in ekran sayfalarını açtığı yol). HEAD: dosyanın içi gelmez.
  function istekAt(mod, secenek) {
    return new Promise((coz, red) => {
      const i = mod.request({ host: "127.0.0.1", agent: false, ...secenek },(y) => { y.resume(); coz(y.statusCode); });
      i.on("error", red);
      i.setTimeout(SURE, () => i.destroy(dilHatasi("sunucu.dene.snIcindeCevapGelmedi2", { SURE: SURE / 1000 })));
      i.end();
    });
  }
  // Şifreli porta bağlanır; { kod, bizim }: bizim = gelen sertifika bizim sunucu sertifikamız ve CA'mızla imzalı
  function sifreliDene() {
    const bizimki = new X509Certificate(sertifika.cert), ca = new X509Certificate(sertifika.caPem);
    return new Promise((coz, red) => {
      const i = https.request({ host: "127.0.0.1", agent: false, port: ayar.httpsPort, path: "/saglik", method: "HEAD", rejectUnauthorized: false }, (y) => {
        const p = y.socket.getPeerX509Certificate && y.socket.getPeerX509Certificate();
        const bizim = !!p && p.fingerprint256 === bizimki.fingerprint256 && p.checkIssued(ca) && p.verify(ca.publicKey);
        y.resume(); coz({ kod: y.statusCode, bizim });
      });
      i.on("error", red);
      i.setTimeout(SURE, () => i.destroy(dilHatasi("sunucu.dene.snIcindeCevapGelmedi2", { SURE: SURE / 1000 })));
      i.end();
    });
  }
  async function sayfalar() {
    const g = "Ekran sayfaları";
    let adlar;
    try { adlar = fs.readdirSync(path.join(KOK, "mevcut")).filter((a) => a.endsWith(".html")).sort(); }
    catch (h) { return [{ grup: g, ad: "Ekran sayfaları klasörü", durum: "hata", deger: "Okunamadı: " + gizle(h.message) }]; }
    const yollar = [["Arayüz", "/index.html"], ...adlar.map((a) => [a, "/mevcut/" + a])];
    return Promise.all(yollar.map(async ([ad, yol]) => {
      try {
        const { deger: kod, ms } = await olc(() => istekAt(http, { port: ayar.port, path: yol, method: "HEAD" }));
        return { grup: g, ad, durum: kod !== 200 ? "hata" : ms > YAVAS_MS ? "uyari" : "iyi", deger: kod === 200 ? `Açılıyor · ${ms} ms` : `Açılmadı (${kod})` };
      } catch (h) { return { grup: g, ad, durum: "hata", deger: "Açılmadı: " + gizle(h.message) }; }
    }));
  }

  function cihazlar() {
    const g = "Cihazlar";
    const bagli = [...wss.clients].filter((w) => w.yetkili);
    // deneme (Cihazı dene) bu bilgisayarın penceresidir
    const tel = bagli.filter((w) => !w.yerel && !w.deneme && w.rol !== "ekran"), sifresiz = tel.filter((w) => !w.sifreli).length;
    let eslesmis = null;
    try { eslesmis = P.baglanti ? P.baglanti.cihazListesi().liste.length : null; } catch { /* aşağıda hata */ }
    return [
      { grup: g, ad: "Eşleşmiş telefon/tablet", durum: eslesmis === null ? "hata" : "iyi", deger: eslesmis === null ? "Okunamadı" : String(eslesmis) },
      { grup: g, ad: "Şu an bağlı telefon/tablet", durum: sifresiz ? "uyari" : "iyi",
        deger: `${tel.length}` + (sifresiz ? ` (${sifresiz} tanesi şifresiz bağlantıda)` : "") },
      { grup: g, ad: "Bu bilgisayardaki pencereler", durum: "iyi", deger: String(bagli.length - tel.length) },
    ];
  }

  async function guvenlik() {
    const g = "Güvenlik";
    const liste = [];
    liste.push(sifrelemeVar() ? { grup: g, ad: "Şifreli saklama", durum: "iyi", deger: "Açık (Windows)" }
      : process.versions.electron ? { grup: g, ad: "Şifreli saklama", durum: "hata", deger: "Kullanılamıyor" }
      : { grup: g, ad: "Şifreli saklama", durum: "uyari", deger: "Kapalı: program masaüstü uygulaması olarak açılmadı" });
    try {
      const gun = Math.floor((new Date(new X509Certificate(sertifika.cert).validTo).getTime() - Date.now()) / 86400000);
      liste.push({ grup: g, ad: "Sertifika", durum: gun < 0 ? "hata" : gun < 30 ? "uyari" : "iyi",
        deger: gun < 0 ? "Süresi dolmuş" : `${gun} gün geçerli` + (gun < 30 ? " (program yeniden açılınca yenilenir)" : "") });
    } catch (h) { liste.push({ grup: g, ad: "Sertifika", durum: "hata", deger: "Okunamadı: " + gizle(h.message) }); }
    // Şifreli bağlantı: telefonların kullandığı adrese bağlanılır; gelen sertifika bu bilgisayarın kendi sertifikası mı
    // (parmak izi) ve kendi CA'mızla imzalı mı diye elle denetlenir. Electron'un TLS'i (BoringSSL) CA'daki
    // "sadece ev ağı" IP kısıtını okuyamadığı için yerleşik doğrulama burada "unsupported name constraint type" der;
    // telefonlar kendi doğrulayıcılarını kullanır, onları etkilemez.
    try {
      const { deger: s, ms } = await olc(() => sifreliDene());
      liste.push({ grup: g, ad: "Şifreli bağlantı", durum: s.kod === 204 && s.bizim ? "iyi" : "hata",
        deger: !s.bizim ? "Başka bir sertifika geldi" : s.kod === 204 ? `Açık, sertifika doğrulandı · ${ms} ms` : `Beklenmeyen cevap (${s.kod})` });
    } catch (h) { liste.push({ grup: g, ad: "Şifreli bağlantı", durum: "hata", deger: "Bağlanılamadı: " + gizle(h.message) }); }
    // Şifresiz işaretli cihazlar (sadece bakabilir) ve uzaktaki şifresiz OBS adresi; ayrıntılı denetim: npm run guvenlik-denetim
    try {
      const n = P.baglanti ? P.baglanti.cihazListesi().liste.filter((c) => c.sifresiz).length : 0;
      liste.push({ grup: g, ad: "Şifresiz işaretli cihaz", durum: n ? "uyari" : "iyi", deger: n ? `${n} (sadece bakabilir)` : "Yok" });
    } catch { liste.push({ grup: g, ad: "Şifresiz işaretli cihaz", durum: "hata", deger: "Okunamadı" }); }
    const obsAdr = /^ws:\/\/([^\s/]+?)(:\d{1,5})?\/?$/i.exec(ayar.obsOtomatik === false ? String(ayar.obsAdres || "") : "");
    const obsUzak = !!obsAdr && !/^(localhost|127(\.\d{1,3}){3}|\[::1\])$/i.test(obsAdr[1]);
    liste.push({ grup: g, ad: "OBS bağlantısı", durum: obsUzak ? "uyari" : "iyi", deger: obsUzak ? "Başka bilgisayarda ve şifresiz (ws://)" : "Sorun yok" });
    return liste;
  }

  // Veri klasöründeki ayar dosyaları: sadece okunur ve biçimi (JSON) denetlenir; içeriği rapora girmez
  function ayarDosyalari() {
    const g = "Ayar dosyaları";
    let adlar;
    try { adlar = fs.readdirSync(VERI).filter((a) => a.endsWith(".json") && !/\.(eski|bozuk)\.json$/.test(a)).sort(); }
    catch (h) { return [{ grup: g, ad: "Veri klasörü", durum: "hata", deger: "Okunamadı: " + gizle(h.message) }]; }
    return adlar.map((ad) => {
      try {
        const icerik = fs.readFileSync(path.join(VERI, ad), "utf8");
        JSON.parse(icerik);
        return { grup: g, ad, durum: "iyi", deger: `Okunuyor · ${Math.max(1, Math.round(Buffer.byteLength(icerik) / 1024))} KB` };
      } catch (h) { return { grup: g, ad, durum: "hata", deger: h instanceof SyntaxError ? "Bozuk (okunamıyor)" : "Okunamadı: " + gizle(h.message) }; }
    });
  }


  // ---- Test botu, Parça 1: program bilgisi (salt okuma; tek yazan geçici dosya, hemen silinir) ----
  const S = (ws, a, d) => T(ws, "sunucu.dene." + a, d);
  async function program(ws) {
    const g = S(ws, "grupProgram"), l = [];
    let tm = ""; // Türkmorfizm sürümü tasarım kitabında yazar; kitap kurulu programda yoktur (package.json build.files), satırın sonucunu değiştirmez
    try { tm = (/SURUM\s*=\s*"([\d.]+)"/.exec(fs.readFileSync(path.join(KOK, "arayuz", "turkmorfizm", "bitig.js"), "utf8")) || [])[1] || ""; } catch { /* kitap yok */ }
    l.push({ grup: g, ad: S(ws, "surum"), durum: PROGRAM_SURUM ? "iyi" : "hata", deger: (PROGRAM_SURUM || "?") + (tm ? ` · Türkmorfizm ${tm}` : "") }); // dil-tr
    // Dil dosyaları: her dilde Türkçedeki bütün anahtarlar var mı (sayı; yazının kendisi rapora girmez)
    try {
      const oku = (ad) => Object.keys(JSON.parse(fs.readFileSync(path.join(DIL_KLASORU, ad), "utf8").replace(/^\uFEFF/, ""))).filter((k) => k !== "_dil");
      const ana = oku("tr.json"), adlar = fs.readdirSync(DIL_KLASORU).filter((a) => /^[a-z]{2,3}(-[a-z0-9]{2,8})?\.json$/.test(a));
      let eksikDil = 0, bozuk = 0;
      for (const ad of adlar) {
        try { const k = new Set(oku(ad)); if (ana.some((x) => !k.has(x))) eksikDil++; } catch { bozuk++; }
      }
      l.push({ grup: g, ad: S(ws, "dilDosyalari"), durum: bozuk ? "hata" : eksikDil ? "uyari" : "iyi",
        deger: bozuk ? S(ws, "dilBozuk", { sayi: bozuk }) : eksikDil ? S(ws, "dilEksik", { sayi: eksikDil }) : S(ws, "dilTam", { dil: adlar.length, yazi: ana.length }) });
    } catch (h) { l.push({ grup: g, ad: S(ws, "dilDosyalari"), durum: "hata", deger: S(ws, "okunamadi") }); }
    // Veri klasörü yazılabilir mi: geçici dosya yazılır, geri okunur, silinir (hata olsa da)
    const gecici = path.join(VERI, `.test-botu-${crypto.randomBytes(6).toString("hex")}.tmp`), ornek = crypto.randomBytes(16).toString("hex");
    try {
      fs.writeFileSync(gecici, ornek, { flag: "wx" });
      const ayni = fs.readFileSync(gecici, "utf8") === ornek;
      l.push({ grup: g, ad: S(ws, "veriYazilir"), durum: ayni ? "iyi" : "hata", deger: S(ws, ayni ? "yazildiSilindi" : "geriOkunamadi") });
    } catch (h) { l.push({ grup: g, ad: S(ws, "veriYazilir"), durum: "hata", deger: S(ws, "yazilamadi", { tur: String((h && h.code) || "?").slice(0, 12) }) }); }
    finally { try { fs.rmSync(gecici, { force: true }); } catch { /* açılışta silinir */ } }
    // İşlem listesi (sabit işlemler) ve ev ağı adresi (adresin kendisi yazılmaz)
    try { const { ISLEMLER } = await import("./islemler.js"); const n = Object.keys(ISLEMLER).length; l.push({ grup: g, ad: S(ws, "islemListesi"), durum: n ? "iyi" : "hata", deger: S(ws, "islemSayisi", { sayi: n }) }); }
    catch { l.push({ grup: g, ad: S(ws, "islemListesi"), durum: "hata", deger: S(ws, "yuklenemedi") }); }
    try { const { agAdresleri, agTuru } = await import("./ag.js"); const n = agAdresleri().length, tur = agTuru(); l.push({ grup: g, ad: S(ws, "evAgi"), durum: n ? "iyi" : "uyari", deger: n ? S(ws, "adresBulundu", { sayi: n }) : S(ws, "adresYok") });
      // Windows ağ türü: okunamadıysa satır yok; "Ortak" olduğu hâlde telefon bağlıysa (uyarı yok) da yazılmaz
      if (tur === "ozel") l.push({ grup: g, ad: S(ws, "agTuru"), durum: "iyi", deger: S(ws, "agOzel") });
      else if (tur === "ortak" && P.baglanti.agMesaji().ortak) l.push({ grup: g, ad: S(ws, "agTuru"), durum: "uyari", deger: S(ws, "agOrtak") }); }
    catch { l.push({ grup: g, ad: S(ws, "evAgi"), durum: "hata", deger: S(ws, "okunamadi") }); }
    // Yedek: son yedek ne zaman, yedek klasörü yazılabilir mi (yazmadan, izinle)
    if (P.yedek && typeof P.yedek.ozet === "function") {
      try {
        const y = P.yedek.ozet(), gun = y.son ? Math.floor((Date.now() - y.son) / 86400000) : -1;
        l.push({ grup: g, ad: S(ws, "yedek"), durum: !y.yazilabilir ? "hata" : y.sayi ? "iyi" : "uyari",
          deger: !y.yazilabilir ? S(ws, "yedekYazilamaz") : y.sayi ? S(ws, "yedekVar", { sayi: y.sayi, gun }) : S(ws, "yedekYok") });
      } catch { l.push({ grup: g, ad: S(ws, "yedek"), durum: "hata", deger: S(ws, "okunamadi") }); }
    } else l.push({ grup: g, ad: S(ws, "yedek"), durum: "atlandi", deger: S(ws, "bolumKapali") });
    return l;
  }

  // Platform hesapları: bağlantılar parçasının bildiği durumdan (yeni dış istek atılmaz; hesap/kanal adı yazılmaz)
  function platformlar(ws) {
    const g = S(ws, "grupPlatform");
    if (!P.baglantilar || typeof P.baglantilar.ozet !== "function") return [{ grup: g, ad: S(ws, "platformHesaplari"), durum: "atlandi", deger: S(ws, "bolumKapali") }];
    const o = P.baglantilar.ozet();
    if (!o.acik) return [{ grup: g, ad: S(ws, "platformHesaplari"), durum: "atlandi", deger: S(ws, "platformAcikYok", { sayi: o.toplam }) }];
    return [{ grup: g, ad: S(ws, "platformHesaplari"), durum: o.hata ? "uyari" : "iyi", deger: S(ws, "platformDurum", { acik: o.acik, bagli: o.bagli, hata: o.hata }) }];
  }

  // Otomatik algılamalar (salt okuma; ad, başlık, yol yazılmaz, sadece sayı ya da var/yok)
  async function algilamalar(ws) {
    const g = S(ws, "grupAlgilama"), l = [];
    let s;
    try { s = await import("./sistem.js"); } catch { return [{ grup: g, ad: S(ws, "windowsBagi"), durum: "hata", deger: S(ws, "yuklenemedi") }]; }
    const hazir = s.sistemDurumu().hazir;
    l.push({ grup: g, ad: S(ws, "windowsBagi"), durum: hazir ? "iyi" : "hata", deger: S(ws, hazir ? "calisiyor" : "acilamadi") });
    if (!hazir) return l;
    const satir = (ad, is, yaz) => { try { const r = is(); l.push({ grup: g, ad: S(ws, ad), ...yaz(r) }); } catch { l.push({ grup: g, ad: S(ws, ad), durum: "hata", deger: S(ws, "okunamadi") }); } };
    satir("monitorler", () => s.monitorSayisiOku(), (n) => ({ durum: n > 0 ? "iyi" : "hata", deger: S(ws, "buldu", { sayi: n }) }));
    satir("ondekiPencere", () => s.ondekiOku(), (r) => (r ? { durum: "iyi", deger: S(ws, "okunuyor") } : { durum: "uyari", deger: S(ws, "bulamadi") }));
    satir("calisanProgramlar", () => s.calisanSurecleriOku(), (r) => ({ durum: Array.isArray(r) && r.length ? "iyi" : "uyari", deger: S(ws, "buldu", { sayi: Array.isArray(r) ? r.length : 0 }) }));
    satir("sesDurumu", () => s.sesDurumuOku([]), (r) => (r ? { durum: "iyi", deger: S(ws, "okunuyor") } : { durum: "uyari", deger: S(ws, "bulamadi") }));
    satir("voicemeeter", () => s.vmBulOku(), (r) => (r ? { durum: "iyi", deger: S(ws, "kurulu") } : { durum: "atlandi", deger: S(ws, "kuruluDegil") }));
    return l;
  }

  // OBS denemesinden (test-botu.js) kalan öğe sayısı; OBS bağlı değilse satır yok (OBS satırı zaten söyler)
  let sonKalan = 0;
  async function obsKalan(ws) {
    sonKalan = 0;
    if (!obs.bagli || !P.testBotu || typeof P.testBotu.kalanSay !== "function") return [];
    const n = sonKalan = await sureli(P.testBotu.kalanSay());
    return [{ grup: "OBS", ad: S(ws, "obsKalan"), durum: n ? "uyari" : "iyi", deger: n ? S(ws, "obsKalanVar", { sayi: n }) : S(ws, "yok") }];
  }

  // Bölümlerden biri hata verse de diğerleri denenir
  async function guvenli(ad, is) {
    try { return await is(); } catch (h) { return [{ grup: ad, ad, durum: "hata", deger: "Denenemedi: " + gizle(h && h.message) }]; }
  }
  async function dene(ws) {
    const bas = Date.now();
    const parcalar = await Promise.all([
      guvenli("Program", () => program(ws)), guvenli("Bölümler", bolumler), guvenli("OBS", obsOku), guvenli("OBS", () => obsKalan(ws)),
      guvenli("Ekran sayfaları", sayfalar), guvenli("Cihazlar", cihazlar), guvenli("Güvenlik", guvenlik), guvenli("Ayar dosyaları", ayarDosyalari),
      guvenli("Platform", () => platformlar(ws)), guvenli("Algılama", () => algilamalar(ws)),
    ]);
    return { surum: PROGRAM_SURUM, liste: parcalar.flat(), ms: Date.now() - bas, obsKalan: sonKalan };
  }

  // Aynı anda tek deneme: üst üste basılırsa süren denemenin sonucu herkese gider
  let suren = null;
  const TIPLER = ["kendiniDene"];
  async function mesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (!ws.yerel) {
      kayit.uyari("[dene] İstek reddedildi: sadece bilgisayardan", ws.cihaz && ws.cihaz.ad);
      return gonder(ws, { tip: "deneSonuc", istek, hata: T(ws, "sunucu.dene.c.sadeceBilgisayar") });
    }
    if (!suren) suren = dene(ws).finally(() => { suren = null; });
    gonder(ws, { tip: "deneSonuc", istek, ...(await suren) });
  }

  return { TIPLER, mesaj };
}
