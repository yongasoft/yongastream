// yongastream · sohbet-komutlari.js · Sohbet komutları (iş kartı PB, 5b; sunucu/sohbet-komutlari.js): bilgisayarda Yayın → Sohbet komutları,
// telefonda Ayarlar → Bağlantılar (Foto ve klip kartının altında)
"use strict";
// Sohbette "!ad" yazılınca önceden seçilmiş makro çalışır. Liste sunucudan "sohbetKomutlari" mesajıyla gelir; bütün cihazlarda aynı anda
// değişir. Yeni komut / düzenle / sil sadece tanım yazabilen cihazda (bilgisayar ya da Sahip; sunucu da denetler); öbürleri listeyi görür.
// Mesajın geri kalanı makroya gitmez, program sohbete yazmaz. Anlatım Ayarlar → Rehber → Sohbet komutları.
var SK = null, skBekleyen = null;
var SK_KIMLER = ["herkes", "abone", "moderator", "yayinci"];
var SK_BEKLEMELER = [5, 10, 30, 60, 300, 600, 1800, 3600];

baglanti.on("kimlik", function () { if (baglanti.gonder) baglanti.gonder({ tip: "sohbetKomutIste" }); });
baglanti.on("sohbetKomutlari", function (m) {
  SK = m;
  if (ayarKartGorunur("sohbetKomutIcerik")) bolumKoru("ayar", sohbetKomutCiz);
});
baglanti.on("sohbetKomutSonuc", function (m) {
  var b = skBekleyen; skBekleyen = null;
  if (b) b(m); else if (!m.ok && m.hata) toast(m.hata);
});

function skMakroAd(id) {
  var m = (typeof MAKROLAR !== "undefined" ? MAKROLAR : []).filter(function (x) { return x.id === id; })[0];
  return m ? m.ad : "";
}
function skGonder(liste, sonra) {
  if (skBekleyen) return toast(T("a.otomasyon.oncekiKayitBekleniyor"));
  if (!(baglanti.gonder && baglanti.gonder({ tip: "sohbetKomutKaydet", liste: liste, temel: SK.surum }))) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  skBekleyen = sonra;
}

function sohbetKomutCiz() {
  var kap = $("sohbetKomutIcerik"); if (!kap) return;
  kap.textContent = "";
  if (!SK) { // şifresiz bağlantıya liste gelmez; kilidi sonradan açılan cihaz burada ister (KU 2)
    if (baglanti.kimlik && baglanti.kimlik.deneme) return;
    if (!widgetAlabilir()) kap.appendChild(Parca.bos({ simge: "liste", baslik: T("a.widgetlar.sifreliBaglantiGerekli") }));
    else if (baglanti.gonder) baglanti.gonder({ tip: "sohbetKomutIste" });
    return;
  }
  var yeni = function () { sohbetKomutDuzenle(null); };
  if (!SK.liste.length) {
    kap.appendChild(Parca.bos({ simge: "liste", baslik: T("a.sohbetKomut.henuzYok"), dugme: SK.yazabilir ? { ekleme: true, yazi: T("a.sohbetKomut.yeni"), tikla: yeni } : null }));
    return;
  }
  SK.liste.forEach(function (k) {
    var mAd = skMakroAd(k.makro);
    kap.appendChild(Parca.satir({ simge: "liste", ad: "!" + k.ad,
      alt: [mAd || (SK.yazabilir ? T("a.sohbetKomut.makroYok") : ""), T("a.sohbetKomut.kim." + k.kim), T("a.sohbetKomut.beklemeOzet", { sure: otoSureYazi(k.bekleme) })].filter(Boolean).join(" · "),
      sag: SK.yazabilir ? Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tikla: function () { sohbetKomutDuzenle(k); } }) : null }));
  });
  if (SK.yazabilir && SK.liste.length < SK.sinir.komut) kap.appendChild(el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.sohbetKomut.yeni"), simge: "arti", ekleme: true, tikla: yeni })]));
}

// Yeni ya da var olan komutun penceresi: ad, makro, kim, bekleme
function sohbetKomutDuzenle(asil) {
  var k = asil ? JSON.parse(JSON.stringify(asil)) : { id: yeniId(), ad: "", makro: "", kim: "herkes", bekleme: 30 };
  var makrolar = (typeof MAKROLAR !== "undefined" ? MAKROLAR : []).map(function (m) { return [m.id, m.ad]; });
  if (k.makro && !makrolar.some(function (m) { return m[0] === k.makro; })) makrolar.unshift([k.makro, T("a.sohbetKomut.makroYok")]);
  var ad = Parca.alan({ etiket: T("a.sohbetKomut.komut"), deger: k.ad ? "!" + k.ad : "", enFazla: SK.sinir.ad + 1, yerTutucu: "!" + T("a.sohbetKomut.ornekAd") });
  ad.girdi.autocomplete = "off"; ad.girdi.spellcheck = false;
  var makro = makrolar.length ? Parca.alan({ etiket: T("a.sohbetKomut.makro"), secenekler: makrolar, deger: k.makro || makrolar[0][0] })
    : el("p", { sinif: "bilgi", metin: T("a.otomasyon.makroYok") });
  var kim = Parca.alan({ etiket: T("a.sohbetKomut.kimKullanir"), secenekler: SK_KIMLER.map(function (x) { return [x, T("a.sohbetKomut.kim." + x)]; }), deger: k.kim });
  var bekle = Parca.alan({ etiket: T("a.otomasyon.tekrarEnErken"), secenekler: SK_BEKLEMELER.map(function (s) { return [s, otoSureYazi(s)]; }), deger: k.bekleme });
  var digerleri = SK.liste.filter(function (x) { return x.id !== k.id; });
  var dugmeler = [{ yazi: T("a.ayarMenusu.vazgec"), tur: "duz" }];
  if (asil) dugmeler.push({ yazi: T("a.ayarPanelleri.sil"), tur: "kirmizi", kapatma: false, tikla: function (kapat) {
    onayIste(T("a.sohbetKomut.sil"), T("a.sohbetKomut.silMetin", { ad: "!" + asil.ad }), T("a.ayarPanelleri.sil"), function () {
      skGonder(digerleri, function (m) { if (!m.ok) return toast(m.hata); kapat(); });
    });
  } });
  dugmeler.push({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", kapatma: false, tikla: function (kapat) {
    var a = String(ad.girdi.value || "").trim().replace(/^!+/, "").toLocaleLowerCase(Dil.aktif()); // sunucu da süzer
    if (!a) return ad.uyar(T("a.sohbetKomut.adYaz"));
    if (!/^[\p{L}\p{N}_]+$/u.test(a) || a.length > SK.sinir.ad) return ad.uyar(T("a.sohbetKomut.adGecersiz", { n: SK.sinir.ad }));
    if (digerleri.some(function (x) { return x.ad === a; })) return ad.uyar(T("a.sohbetKomut.adVar"));
    if (!makrolar.length) return toast(T("a.otomasyon.makroYok"));
    var y = { id: k.id, ad: a, makro: makro.girdi.value, kim: kim.girdi.value, bekleme: +bekle.girdi.value };
    var liste = asil ? SK.liste.map(function (x) { return x.id === k.id ? y : x; }) : SK.liste.concat([y]);
    skGonder(liste, function (m) {
      if (!m.ok) return ad.uyar(m.hata);
      kapat(); kaydedildi(asil ? T("a.sohbetKomut.kaydedildi") : T("a.sohbetKomut.eklendi", { ad: "!" + a }));
    });
  } });
  Parca.pencere({ baslik: asil ? T("a.sohbetKomut.duzenle") : T("a.sohbetKomut.yeni"), icerik: [ad, makro, kim, bekle], dugmeler: dugmeler, carpi: true, kirliSor: true });
}
