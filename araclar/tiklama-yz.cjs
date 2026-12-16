// İş kartı YZ, Parça 1 (isler/YZ-yazilar-ve-ceviri.md): Rehber'de "Verilerin ve izinler" ve ekrandaki iki "neden" satırı (tiklama-senaryolar.cjs listesine ekler).
//   YZ-1 bilgisayar: Yayın › Platformlar'da bağlı olmayan platformun "Hesabı bağla" düğmesinin altında tek satır neden yazısı ve Rehber düğmesi var;
//        basınca Ayarlar › Rehber açılır, "Verilerin ve izinler" sayfası açık ve ekranda, içinde 10 soru-cevap · Çoklu yayın'da platform
//        ekleme kutusunda yayın anahtarı kutusunun hemen altında neden satırı, düğmesi aynı sayfaya götürür · Rehber'de eski "Güvenliği kendin
//        doğrula" bölümü ve modem/port cümleleri yok.
// Kopya ortamdadır; platform ve çoklu yayın durumu sahte mesajla verilir, sonunda gerçek durum yeniden istenir. Hiçbir şey kaydedilmez.
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc } = require("./tiklama-yardimci.cjs");

const HAZIRLA = `
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return "bağlantı yakalanamadı";
  var ver = function (m) { window.__z5ws.onmessage({ data: JSON.stringify(m) }); };`;
const PLATFORM = `ver({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"],
  acik: false, durum: "kapali", hata: "", sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "yok", hesap: null, hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] });`;
// Rehber'in "Verilerin ve izinler" sayfası açık, ekranda ve dolu mu
const REHBER = `(function () { var r = document.getElementById("r-veriler"); if (!r) return "Rehber'de r-veriler yok";
  if (aktifBolum !== "ayar" || ayarGrup !== "rehber") return "Rehber açılmadı: " + aktifBolum + "/" + ayarGrup;
  if (!r.open) return "sayfa kapalı geldi"; var b = r.getBoundingClientRect();
  if (!r.getClientRects().length || b.top < 0 || b.top > innerHeight - 40) return "sayfa ekranda değil (üst " + Math.round(b.top) + ")";
  var li = [].filter.call(r.querySelectorAll("li"), function (x) { return x.textContent.trim().length > 20; }).length;
  if (r.querySelector("summary").textContent.trim() !== T("h.rehber.verilerVeIzinler")) return "başlık yanlış";
  return li === 10 ? true : "soru-cevap sayısı " + li; })()`;
const BAG = (kap) => `$[].find.call(document.querySelectorAll("#${kap} .p-kisa-not .p-kisa-not-bag"), function (e) { return e.getClientRects().length; })`;

async function yz1(k) {
  const neden = [];
  await k.olcu(1366, 900); await uyu(300);
  try {
    // 1) Hesap bağlama
    let r = await menudenAc(k, "yayin", "platform");
    if (r !== true) return r;
    await uyu(300);
    r = await k.js(`(function () { ${HAZIRLA} ${PLATFORM} return true; })()`);
    if (r !== true) return r;
    await uyu(400);
    const p = await k.js(`(function () { var n = [].filter.call(document.querySelectorAll("#platformlarIcerik .p-kisa-not"), function (e) { return e.getClientRects().length; });
      if (n.length !== 1) return "neden satırı sayısı " + n.length;
      var d = [].find.call(document.querySelectorAll("#platformlarIcerik button"), function (b) { return b.textContent.trim() === T("a.baglantilar.hesabiBagla"); });
      if (!d) return "Hesabı bağla düğmesi yok";
      if (n[0].getBoundingClientRect().top < d.getBoundingClientRect().bottom) return "neden satırı düğmenin altında değil (" + Math.round(n[0].getBoundingClientRect().top) + " < " + Math.round(d.getBoundingClientRect().bottom) + ", satır alt " + Math.round(d.parentNode.getBoundingClientRect().bottom) + ")";
      if (n[0].textContent.indexOf(T("a.baglantilar.hesapNeden")) !== 0) return "yazı yanlış: " + n[0].textContent;
      var b = n[0].querySelector(".p-kisa-not-bag"); return b && b.textContent.trim() === T("h.rehber.verilerVeIzinler") ? true : "Rehber düğmesi yok"; })()`);
    if (p !== true) neden.push("hesap bağlama: " + p);
    else {
      const t = await k.tikla(BAG("platformlarIcerik"));
      if (t !== "tamam") neden.push("hesap bağlama Rehber düğmesine basılamadı: " + t);
      else { await uyu(500); const g = await k.js(REHBER); if (g !== true) neden.push("hesap bağlamadan: " + g); }
    }
    // 2) Çoklu yayın: platform ekleme kutusu, yayın anahtarı kutusunun altı
    r = await menudenAc(k, "yayin", "platform");
    if (r !== true) return r;
    await uyu(300);
    r = await k.js(`(function () { ${HAZIRLA} if (!CY) return "çoklu yayın durumu gelmedi";
      var m = JSON.parse(JSON.stringify(CY)); m.tip = "cokluYayin"; m.sifreleme = true; m.hedefler = []; ver(m);
      cyAcik = true; cokluYayinCiz(); return true; })()`);
    if (r !== true) return r;
    await uyu(400);
    const c = await k.js(`(function () { var kap = document.getElementById("cokluYayinIcerik");
      var a = kap.querySelector("input[type=password]"); if (!a) return "yayın anahtarı kutusu yok";
      var n = [].filter.call(kap.querySelectorAll(".p-kisa-not"), function (e) { return e.textContent.indexOf(T("a.cokluYayin.anahtarNeden")) === 0; });
      if (n.length !== 1) return "neden satırı sayısı " + n.length;
      var alan = a.closest("label.alan"); if (alan.nextElementSibling !== n[0]) return "neden satırı anahtar kutusunun hemen altında değil";
      if (!n[0].getClientRects().length) return "neden satırı görünmüyor"; return true; })()`);
    if (c !== true) neden.push("çoklu yayın: " + c);
    else {
      const t = await k.tikla(BAG("cokluYayinIcerik"));
      if (t !== "tamam") neden.push("çoklu yayın Rehber düğmesine basılamadı: " + t);
      else { await uyu(500); const g = await k.js(REHBER); if (g !== true) neden.push("çoklu yayından: " + g); }
    }
    // 3) Rehber'den çıkanlar
    const e = await k.js(`(function () { var y = [];
      if (document.getElementById("r-dogrula")) y.push("Güvenliği kendin doğrula bölümü duruyor");
      if (/Modemde port|X25519|AES-|TLS 1|F12 →|8787|8788/.test(document.querySelector(".rehber").textContent)) y.push("Rehber'de port, kapı ya da şifreleme adı kaldı");
      if (!document.querySelector("#r-guvenlik [data-t-html='h.rehber.dogrulaSatir']") || !document.querySelector("#r-guvenlik [data-t-html='h.rehber.dogrulaRapor']")) y.push("Bağlantı güvenliği satırı / Güvenlik raporu Güvenlik sayfasına geçmedi");
      return y.length ? y.join("; ") : true; })()`);
    if (e !== true) neden.push(e);
  } finally {
    await k.js(`(function () { cyForm = null; cyTaslak = null; baglanti.gonder({ tip: "cokluYayinIste" }); baglanti.gonder({ tip: "baglantiIste" }); cyAcik = false; return true; })()`);
    await uyu(300);
  }
  return neden.length ? neden.join(" | ") : true;
}

// İş kartı YZ, Parça 2: Rehber dışındaki uyarı ve hata yazıları.
//   YZ-2 bilgisayar: Ayarlar › Verileri sıfırla penceresi "önce yedek, geri dönebilirsin" der, "geri alınamaz" demez; telefondaki
//        sıfırlamanın son sorusu da "geri alınamaz" demez (eski hâl Ayar geçmişi'ne yazılır) · Parça 2'de düzelen yazılarda npm, dosya adı,
//        "(https)", "düz gider", "çizilemedi", "görünmeyen işaret", "sunucu" kalmadı; şifreli bağlantı uyarıları ana ekrandaki simgeyi
//        ve QR ile kurulumu söyler · iki yazım hatası ("bölümünde da", "tekerlek da") yok. Pencere Vazgeç ile kapanır, hiçbir şey silinmez.
const YZ2_ANAHTAR = ["a.ayarlar.obsBaskaBirBilgisayarda", "a.baglantilar.sifrelemeYok", "a.cokluYayin.sifrelemeYok", "sunucu.baglantilar.sifrelemeYok",
  "sunucu.cokluYayin.sifrelemeYok", "a.baslat.sifresizBaglantiUygulamaOlarak", "kurulum.genel.sifresizSonuc", "a.gosterim.obs.5",
  "a.veri.ayarSunucuyaGonderilemediBaglant", "a.ayarlar.sunucuyaBaglanincaListeBurada", "a.ayarlar.bilgisayardakiSunucuyaBagliDegil",
  "a.baglanti.sunucuAcikAmaObs", "a.baglanti.bilgisayardakiSunucuylaBaglantiK", "a.baglanti.sunucuBaglantisiKoptuYeniden",
  "a.baslat.buBilgisayardakiAyarlarSunucuya", "a.baslat.baglantiYokkenYapilanDegisiklikl", "hata.bolumKayit", "hata.dinleyici",
  "sunucu.makro.ortaGecersiz", "sunucu.obsSahne.sahneAdiGecersiz", "sunucu.sertifika.sertifikaAnahtariSifreliProgrami", "sunucu.sirlar.anahtarOkunamadi",
  "h.rehber.hepsiniDurdurKutuphanedekiMakrol", "h.rehber.topuzProgramDosyasi"];
const YZ2_SIFRELI = ["sunucu.sifreliGerek", "sunucu.klavye.c.sifresiz", "sunucu.listeler.gorevlerSadeceSifreliBaglantidan", "sunucu.makro.makrolarSadeceSifreliBaglantidan",
  "sunucu.makro.topuzSadeceSifreliBaglantidan", "sunucu.makro.tekerlekSadeceSifreli", "sunucu.medya.medyaSadeceSifreliBaglantidan", "sunucu.programlar.c.sifreli",
  "sunucu.programlar.c.modSifreli", "sunucu.sahneler.kameraKonumuSadeceSifreli", "sunucu.sayaclar.sayaclarSadeceSifreliBaglantidan",
  "sunucu.topuz.topuzSadeceSifreliBaglantidan", "sunucu.yayinEkranlari.bilgiBandiSadeceSifreli"];
async function yz2(k) {
  const neden = [];
  await k.olcu(1366, 900); await uyu(300);
  const y = await k.js(`(function () { var a = ${JSON.stringify(YZ2_ANAHTAR)}, s = ${JSON.stringify(YZ2_SIFRELI)}, n = [];
    var YASAK = /npm|\\.bin\\b|\\.json\\b|\\(https\\)|düz gider|çizilemedi|görünmeyen işaret|[Ss]unucu|bölümünde da|tekerlek da/;
    a.concat(s).forEach(function (x) { var v = T(x); if (v === x) n.push(x + " yok"); else if (YASAK.test(v)) n.push(x + ": " + v.match(YASAK)[0]); });
    s.forEach(function (x) { var v = T(x); if (v.indexOf("ana ekrandaki") < 0 || v.indexOf("QR") < 0) n.push(x + ": simge/QR yolu yok"); });
    if (/geri alınamaz/i.test(T("a.ayarlar.buGeriAlinamazGercekten"))) n.push("telefon sıfırlaması hâlâ 'geri alınamaz' diyor");
    return n.length ? n.join(" · ") : true; })()`);
  if (y !== true) neden.push(y);
  const p = await k.js(`(function () { var once = document.querySelectorAll(".onay-perde").length; document.getElementById("sifirla").onclick();
    var d = [].slice.call(document.querySelectorAll(".onay-perde")); if (d.length <= once) return "sıfırlama penceresi açılmadı";
    var son = d[d.length - 1], m = son.textContent, r = true;
    if (m.indexOf(T("a.ayarlar.verileriSifirlaMetin")) < 0) r = "bilgisayarda yedekli sıfırlama yazısı yok";
    else if (/geri alınamaz/i.test(m)) r = "pencere hem yedek hem 'geri alınamaz' diyor";
    var v = [].find.call(son.querySelectorAll("button"), function (b) { return b.textContent.trim() === T("a.ayarMenusu.vazgec"); });
    if (!v) return "Vazgeç yok"; v.click(); return r; })()`);
  if (p !== true) neden.push(p);
  await uyu(300);
  const kapali = await k.js(`[].filter.call(document.querySelectorAll(".onay-perde"), function (e) { return e.getClientRects().length; }).length`);
  if (kapali) neden.push("pencere Vazgeç ile kapanmadı");
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "YZ-1 Verilerin ve izinler: hesap bağlama ve yayın anahtarı altındaki neden satırı Rehber'deki sayfaya götürür; doğrula bölümü ve port cümleleri yok", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: yz1 },
  { ad: "YZ-2 Uyarı yazıları: sıfırlama çelişkisi yok, düzelen yazılarda teknik söz ve iki yazım hatası yok, şifreli bağlantı uyarısı yolu söyler", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: yz2 }
];
module.exports = { senaryolar };
