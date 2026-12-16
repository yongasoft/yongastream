// Tıklama bekçisinin Platformlar ve Sohbet komutları senaryosu (KD S4: isler/KD-kategori-duzeni.md "Bitti sayılır: S4"; tiklama-senaryolar.cjs listesine ekler).
//   KD-S4  bilgisayar: Yayın'ın altında "Platformlar" ve "Sohbet komutları" (bugünkü Foto ve klip) · Ayarlar'ın listesinde Platformlar yok,
//          Bağlantılar var · Yayın → Platformlar: dört öbek sırayla (Platform hesapları, Olay bildirimleri, Uyarılar, Çoklu yayın), dördü aynı
//          kalıp (aynı kart sınıfı, başlık + açılır ok, aralar motorun eşit aralığı), başlık "Yayın › Platformlar", her öbekte bugünkü işler
//          (hesap satırı, olay anahtarları, uyarı düğmeleri, çoklu yayın anahtarı) · Yayın → Sohbet komutları: tek öbek, foto/klip sayıları ve
//          komut anahtarı · Ayarlar → Bağlantılar'da sadece Bağlantılar kartı · bellekteki eski grup (ayarGrup=platform) Yayın → Platformlar'a düşer.
//   KD-S4t telefon: değişmez: Ayarlar şeridinde Platformlar ve Bağlantılar; Bağlantılar'da Bağlantılar + Sohbet komutları + Çoklu yayın,
//          Platformlar'da üç öbek.
// Kopya ortamdadır; sunucuya istek gitmez.
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc } = require("./tiklama-yardimci.cjs");

const GOR = `function (e) { return !!e && e.getClientRects().length > 0; }`;
// Görünen kartların içerik kabı id'leri, sırayla
const KARTLAR = `[].filter.call(document.querySelectorAll("#bolum-ayar .ayar-grup > .kart"), gor).map(function (k) { var i = k.querySelector("[id$=Icerik]"); return i ? i.id : "?"; }).join(",")`;

// Göze bakmak için: S4_GORUNTU=<klasör> verilirse sayfa kaydedilir
async function goruntu(k, yer, ad) {
  if (!process.env.S4_GORUNTU) return;
  const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
  require("fs").writeFileSync(require("path").join(process.env.S4_GORUNTU, ad + "-" + String(yer).replace(/[^a-z0-9]+/gi, "-").slice(-14).replace(/^-/, "") + ".jpg"), Buffer.from(g.data, "base64"));
}
async function s4(k, yer) {
  const neden = [];
  // 1) Menü satırları
  const m = await k.js(`(function () { var al = function (id) { return MENU_BASLIKLARI.filter(function (m) { return m.id === id; })[0].alt(true); };
    var y = al("yayin"), a = al("ayarlar");
    return { p: y.filter(function (x) { return x.ayar === "platform"; }).map(function (x) { return x.ad; })[0] || "", s: y.filter(function (x) { return x.ayar === "komut"; }).map(function (x) { return x.ad; })[0] || "",
      pAd: T("h.genel.platformlar"), sAd: T("a.fotoKlip.sohbetKomutlari"), ayarP: a.some(function (x) { return x.ayar === "platform"; }), ayarB: a.some(function (x) { return x.ayar === "baglanti"; }) }; })()`);
  if (m.p !== m.pAd) neden.push("Yayın listesinde Platformlar satırı yok: " + JSON.stringify(m));
  if (m.s !== m.sAd) neden.push("Yayın listesinde Sohbet komutları satırı yok ya da adı farklı: " + JSON.stringify(m));
  if (m.ayarP) neden.push("Ayarlar listesinde Platformlar hâlâ var");
  if (!m.ayarB) neden.push("Ayarlar listesinde Bağlantılar yok");

  // 2) Yayın → Platformlar (menüden basılarak)
  let r = await menudenAc(k, "yayin", "platform");
  if (r !== true) return r;
  await uyu(400);
  const p = await k.js(`(function () { var gor = ${GOR};
    var kartlar = [].filter.call(document.querySelectorAll("#bolum-ayar .ayar-grup > .kart"), gor), ara = [];
    for (var i = 1; i < kartlar.length; i++) ara.push(Math.round(kartlar[i].getBoundingClientRect().top - kartlar[i - 1].getBoundingClientRect().bottom));
    var olc = document.createElement("i"); olc.style.cssText = "position:absolute;visibility:hidden;height:var(--a4)"; kartlar[0].appendChild(olc);
    var motor = Math.round(olc.getBoundingClientRect().height); olc.remove();
    var sinif = kartlar.map(function (x) { return x.className.replace(/\\s*katli/, ""); });
    var islem = function (id, sec) { var e = document.getElementById(id); return e ? [].filter.call(e.querySelectorAll(sec), gor).length : 0; };
    var bg = (window.BG && BG.liste || []).filter(function (b) { return !!b.giris; })[0];
    return { bolum: aktifBolum, grup: ayarGrup, kartlar: ${KARTLAR}, ara: ara, motor: motor,
      sinif: sinif.filter(function (x) { return x !== sinif[0]; }).length, ok: kartlar.filter(function (x) { return !!x.querySelector(":scope > h2 > button.p-katla"); }).length,
      baslik: $("baslik").textContent, beklenen: T("a.menu.konum", { baslik: T("a.menu.yayin"), alt: T("h.genel.platformlar") }),
      hesap: !bg || document.getElementById("platformlarIcerik").textContent.indexOf(bg.ad) >= 0,
      olay: islem("olayBildirimIcerik", "input.anahtar"), uyari: islem("uyarilarIcerik", ".dugme"), coklu: islem("cokluYayinIcerik", ".p-acilir-sag input.anahtar"),
      secili: (document.querySelector(".p-menu-grup:has(button.secili)") || { dataset: {} }).dataset.id || "" }; })()`);
  if (p.bolum !== "ayar" || p.grup !== "platform") neden.push("Platformlar satırı Ayarlar'ın platform grubunu açmadı: " + p.bolum + "/" + p.grup);
  if (p.kartlar !== "platformlarIcerik,olayBildirimIcerik,uyarilarIcerik,cokluYayinIcerik") neden.push("Platformlar öbekleri: " + p.kartlar);
  if (p.sinif || p.ok !== 4) neden.push("öbekler aynı kalıpta değil (sınıf farkı " + p.sinif + ", açılır ok " + p.ok + "/4)");
  if (p.motor <= 0 || p.ara.some((x) => Math.abs(x - p.motor) > 1)) neden.push("öbekler arası boşluk eşit / motor aralığı değil: " + JSON.stringify({ ara: p.ara, motor: p.motor }));
  if (p.baslik !== p.beklenen) neden.push("başlık: " + p.baslik);
  if (p.secili !== "yayin") neden.push("sol menüde Yayın seçili değil: " + p.secili);
  if (!p.hesap) neden.push("platform hesabı satırı yok");
  if (!p.olay) neden.push("olay bildirimi anahtarları yok");
  if (!p.uyari) neden.push("uyarı düğmeleri yok");
  if (!p.coklu) neden.push("çoklu yayın aç/kapa anahtarı yok");

  await goruntu(k, yer, "platformlar");
  // 3) Yayın → Sohbet komutları
  r = await menudenAc(k, "yayin", "komut");
  if (r !== true) return r;
  await uyu(400);
  const s = await k.js(`(function () { var gor = ${GOR}, kap = document.getElementById("fotoKlipIcerik"), kart = kap && kap.closest(".kart");
    return { grup: ayarGrup, kartlar: ${KARTLAR}, h2: kart ? kart.querySelector("h2").textContent.trim() : "", ad: T("h.genel.fotoKlip"),
      baslik: $("baslik").textContent, beklenen: T("a.menu.konum", { baslik: T("a.menu.yayin"), alt: T("h.genel.fotoKlip") }),
      satir: kap ? [].filter.call(kap.querySelectorAll(".p-satir, .p-acilir"), gor).length : 0, anahtar: kap ? [].filter.call(kap.querySelectorAll("input.anahtar"), gor).length : 0,
      deneme: !!(baglanti.kimlik && baglanti.kimlik.deneme) }; })()`);
  if (s.grup !== "komut" || s.kartlar !== "fotoKlipIcerik") neden.push("Sohbet komutları sayfası: " + JSON.stringify({ grup: s.grup, kartlar: s.kartlar }));
  if (s.h2 !== s.ad) neden.push("Sohbet komutları kartının başlığı: " + s.h2);
  if (s.baslik !== s.beklenen) neden.push("başlık: " + s.baslik);
  if (!s.deneme && (s.satir < 4 || s.anahtar < 1)) neden.push("foto/klip sayıları ya da komut anahtarı eksik: " + JSON.stringify(s));

  await goruntu(k, yer, "komutlar");
  // 4) Ayarlar → Bağlantılar: sadece Bağlantılar kartı
  r = await menudenAc(k, "ayarlar", "baglanti");
  if (r !== true) return r;
  await uyu(300);
  const b = await k.js(`(function () { var gor = ${GOR}; return ${KARTLAR}; })()`);
  if (b !== "baglantilarIcerik") neden.push("Bağlantılar sayfasında: " + b);

  // 5) Bellekteki eski grup: ayarGrup=platform → Yayın › Platformlar (menüde Yayın seçili)
  const e = await k.js(`(function () { bolumAc("deck", true); ayarGrup = "platform"; bolumAc("ayar"); var m = menuKonum(); var gor = ${GOR};
    return { b: m ? m.baslik.id : "", a: m && m.alt ? m.alt.ayar : "", kartlar: ${KARTLAR} }; })()`);
  if (e.b !== "yayin" || e.a !== "platform" || e.kartlar.indexOf("cokluYayinIcerik") < 0) neden.push("eski grup (platform) Yayın › Platformlar'a düşmedi: " + JSON.stringify(e));
  return neden.length ? neden.join(" | ") : true;
}

// Telefon: Ayarlar'ın sekmeleri bugünkü gibi (KD S7'ye kadar)
async function s4t(k) {
  const neden = [];
  const t = await k.js(`(async function () { var gor = ${GOR}, u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, sonuc = {};
    sonuc.sekmeler = ayarSekmeleri().map(function (x) { return x[0]; }).join(",");
    for (var g of ["baglanti", "platform", "komut"]) { ayarGrup = g; bolumAc("ayar", true); await u(400); sonuc[g] = ayarGrup + ":" + ${KARTLAR}; }
    sonuc.serit = [].filter.call(document.querySelectorAll("#bolum-ayar .ayar-sekme button"), gor).map(function (x) { return x.textContent; }).join(",");
    ayarGrup = "genel"; bolumAc("deck", true); return sonuc; })()`, 15000);
  if (!/(^|,)platform(,|$)/.test(t.sekmeler) || !/(^|,)baglanti(,|$)/.test(t.sekmeler)) neden.push("telefonda Ayarlar sekmeleri: " + t.sekmeler);
  if (t.baglanti !== "baglanti:baglantilarIcerik,fotoKlipIcerik,cokluYayinIcerik") neden.push("telefonda Bağlantılar: " + t.baglanti);
  if (t.platform !== "platform:platformlarIcerik,olayBildirimIcerik,uyarilarIcerik") neden.push("telefonda Platformlar: " + t.platform);
  if (t.komut.indexOf("komut:") === 0) neden.push("telefonda 'komut' grubu açıldı (olmamalı): " + t.komut);
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "KD-S4 Platformlar ve Sohbet komutları Yayın'da: satırlar, dört eş öbek, bugünkü işler, Bağlantılar sade, eski grup", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: s4 },
  { ad: "KD-S4t Platformlar ve Sohbet komutları: telefonda Ayarlar sekmeleri bugünkü gibi", cihaz: "telefon", birKez: true, calis: s4t }
];
module.exports = { senaryolar };
