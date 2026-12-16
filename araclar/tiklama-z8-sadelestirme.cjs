// Z8 onaylı sadeleştirmeler (isler/Z8-acik-isler.md "Mikser sekmeleri + büyük önizleme + tekerlek adları"; tiklama-senaryolar.cjs listesine ekler).
//   Z8S-1 bilgisayar: Mikser'de OBS bağlı değilken "Bu sahne / Bütün sesler" sekmeleri yok, bağlıyken var; Makrolar'da "Yeni dokunmatik yüzey"
//         yok (Yeni tekerlek ve Yeni kaydırıcı duruyor); sayfa ayarının Arka plan kartında büyük önizleme yok, resim seçicinin küçüğü var;
//         topuzun görünen adı "Akıllı tekerlek"; tekerleğe "Ortasına basınca" kaydedilir ve geri gelir, alansız tekerlek alansız kalır,
//         paneldeki tekerleğin ortasına basınca { yon: "orta" } gider, çevirince gitmez.
//   Z8S-1t telefon (360 dik): Mikser sekmeleri aynı kurala uyar; ortası olan tekerlekte ortaya basış gider.
const { uyu } = require("./pencere-ortak.cjs");

const ORTAK = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [];
  // Mikser: bağlı değil → sekme yok; bağlı (boş liste) → sekme var
  async function mikserDene() {
    var eski = { b: MIKSER.bagli, k: MIKSER.kanallar };
    bolumAc("mikser", true); await u(300);
    MIKSER.bagli = false; mikserAnahtar = ""; mikserCiz(); await u(100);
    if (document.getElementById("mikserUst").children.length) hata.push("OBS bağlı değilken Mikser sekmeleri görünüyor");
    if (!document.querySelector("#mikserIcerik .mikser-kart")) hata.push("OBS bağlı değilken durum kartı yok");
    if (baglantiDurum === "bagli") {
      MIKSER.bagli = true; MIKSER.kanallar = []; mikserAnahtar = ""; mikserCiz(); await u(100);
      if (!document.getElementById("mikserUst").children.length) hata.push("OBS bağlıyken Mikser sekmeleri yok");
    }
    MIKSER.bagli = eski.b; MIKSER.kanallar = eski.k; mikserAnahtar = ""; mikserCiz();
  }
  // Paneldeki tekerleğin ortasına basma: giden mesaj yakalanır. sunucuya: tanım bilgisayarda varsa sunucuya da gider (kuru çalışmada tuş basılmaz)
  async function ortaDene(id, sunucuya) {
    var giden = [], asilGonder = baglanti.gonder;
    baglanti.gonder = function (m) { if (m && m.tip === "kontrol") { giden.push(m); return sunucuya ? asilGonder.call(baglanti, m) : true; } return asilGonder.call(baglanti, m); };
    var g = kontrolGorseli("tekerlek", 200, 200), tus = el("div", { sinif: "tus kontrol" }, [g]);
    tus.style.cssText = "position:fixed;left:20px;top:20px"; document.body.appendChild(tus);
    kontrolOlaylari(tus, { gorev: { tur: "tekerlek", hedef: id } }, g);
    if (!g.classList.contains("ortali")) hata.push("ortası olan tekerlekte orta görünmüyor (ortali yok)");
    var r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var ev = function (t, px, py) { tus.dispatchEvent(new PointerEvent(t, { pointerId: 7, bubbles: true, clientX: px, clientY: py, button: 0, isPrimary: true })); };
    ev("pointerdown", x, y); ev("pointerup", x, y); await u(150);
    if (!giden.some(function (m) { return m.id === id && m.yon === "orta"; })) hata.push("ortaya basınca { yon: orta } gitmedi");
    // Kenardan çevirme: orta gitmez
    giden.length = 0;
    ev("pointerdown", x + r.width * 0.4, y); ev("pointermove", x, y + r.height * 0.4); ev("pointermove", x - r.width * 0.4, y); ev("pointerup", x - r.width * 0.4, y); await u(150);
    if (giden.some(function (m) { return m.yon === "orta"; })) hata.push("çevirince orta gitti");
    if (!giden.length) hata.push("çevirince adım gitmedi");
    baglanti.gonder = asilGonder; tus.remove();
  }
`;

async function z8s1(k) {
  const r = await k.js(`(async function () { ${ORTAK}
    await mikserDene();
    // Makrolar: Yeni dokunmatik yüzey yok
    bolumAc("duzen", true); dzBolumAc("makrolar"); await u(400); makroListesiCiz(); await u(200);
    // KD AS-1: ekleme düğmeleri yazılı (ipucu yok); düğmenin adı ipucu ya da görünen yazısı
    var dAd = function (b) { return b.getAttribute("data-ipucu") || b.textContent.trim(); };
    var ipuclari = [].map.call(document.querySelectorAll("#dzMakrolar .dugme"), dAd);
    if (ipuclari.indexOf(T("a.makro.yeniTekerlek")) < 0 || ipuclari.indexOf(T("a.makro.yeniKaydirici")) < 0) hata.push("Yeni tekerlek / Yeni kaydırıcı düğmesi yok");
    if ([].some.call(document.querySelectorAll("#dzMakrolar .dugme"), function (b) { return gor(b) && b.querySelector("svg:last-child") && b.querySelector("svg:last-child").innerHTML === simge("dokunmatik").innerHTML && /yeni|new/i.test(dAd(b)); }))
      hata.push("Makrolar'da Yeni dokunmatik yüzey düğmesi duruyor");
    // Topuzun görünen adı
    if (T("a.kutuphane.topuzlar").indexOf("Akıllı tekerlek") !== 0 || T("a.topuz.topuzNo", { no: 1 }) !== "Akıllı tekerlek 1") hata.push("topuzun görünen adı Akıllı tekerlek değil");
    // Sayfa ayarı: büyük arka plan önizlemesi yok, küçüğü var
    var p = V.sayfalar[0], eskiArka = p.arka;
    p.arka = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
    sayfaRengiPaneli(p); await u(300);
    if (document.querySelector(".arka-onizleme")) hata.push("sayfa ayarında büyük arka plan önizlemesi duruyor");
    if (![].some.call(document.querySelectorAll(".p-resim-on.dolu"), gor)) hata.push("resim seçicinin küçük önizlemesi yok");
    if (eskiArka === undefined) delete p.arka; else p.arka = eskiArka;
    panelKapat(); await u(200);
    // Tekerlek "Ortasına basınca": kaydet → geri gelir; alansız tekerlek alansız kalır; geçersiz orta reddedilir
    for (var i = 0; i < 50 && !makroYuklendi; i++) await u(100);
    var eskiK = KONTROLLER.slice();
    var kaydetBekle = function (liste) { return new Promise(function (c) { makrolariGonder(MAKROLAR, function (h) { c(h || null); }, liste); setTimeout(function () { c("zaman aşımı"); }, 4000); }); };
    var ortali = { id: "z8sOrta", ad: "Z8S orta", tur: "tekerlek", hassasiyet: 30, arti: { tur: "tus", kodlar: ["ArrowRight"] }, eksi: { tur: "tus", kodlar: ["ArrowLeft"] }, orta: { tur: "tus", kodlar: ["Enter"] } };
    var eski = { id: "z8sEski", ad: "Z8S eski", tur: "tekerlek", hassasiyet: 30, arti: { tur: "tus", kodlar: ["ArrowRight"] }, eksi: null };
    var h = await kaydetBekle(eskiK.concat([ortali, eski])); await u(400);
    if (h) hata.push("ortalı tekerlek kaydedilemedi: " + h);
    var a = KONTROLLER.filter(function (x) { return x.id === "z8sOrta"; })[0], b = KONTROLLER.filter(function (x) { return x.id === "z8sEski"; })[0];
    if (!a || !a.orta || a.orta.tur !== "tus") hata.push("tekerleğin ortası kayıttan geri gelmedi");
    if (!b || "orta" in b) hata.push("ortası olmayan tekerlek değişti");
    if (!(KONTROL_OZET.z8sOrta || {}).orta || (KONTROL_OZET.z8sEski || {}).orta) hata.push("özette orta işareti yanlış");
    if (a && kontrolOzetYazi(a).indexOf(T("a.makro.ortaOzet", { is: "" })) < 0) hata.push("satır özetinde orta yok");
    if (a) await ortaDene("z8sOrta", true);
    h = await kaydetBekle(eskiK); await u(400);
    if (KONTROLLER.some(function (x) { return /^z8s/.test(x.id); })) hata.push("deneme tekerlekleri silinemedi");
    bolumAc("deck", true);
    return { hata: hata }; })()`, 40000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function z8s1t(k, yer, g) {
  await k.olcu(360, g[1]); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
  const r = await k.js(`(async function () { ${ORTAK}
    await mikserDene();
    // Ortası olan tekerlek özeti telefona gelmiş gibi (tanım bilgisayarda; burada sadece dokunuş yolu denenir)
    var eskiOzet = KONTROL_OZET.z8sTel;
    KONTROL_OZET.z8sTel = { tur: "tekerlek", hassasiyet: 30, akici: { arti: false, eksi: false }, orta: true };
    await ortaDene("z8sTel", false);
    if (eskiOzet === undefined) delete KONTROL_OZET.z8sTel; else KONTROL_OZET.z8sTel = eskiOzet;
    bolumAc("deck", true);
    return { hata: hata }; })()`, 30000);
  await k.olcu(g[0], g[1]);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

module.exports = { senaryolar: [
  { ad: "Z8S-1 Bilgisayar: Mikser sekmeleri OBS'e göre, dokunmatik yüzey düğmesi yok, büyük önizleme yok, Akıllı tekerlek, tekerlek ortası", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z8s1 },
  { ad: "Z8S-1t Telefon: Mikser sekmeleri OBS'e göre, tekerleğin ortasına basma (360 dik)", cihaz: "telefon", birKez: true, calis: z8s1t },
] };
