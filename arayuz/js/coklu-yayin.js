// yongastream · coklu-yayin.js · Çoklu yayın: bilgisayarda Yayın → Platformlar, telefonda Ayarlar → Bağlantılar (iş kartı U; sunucu/coklu-yayin.js)
"use strict";
// Durum sunucudan "cokluYayin" mesajıyla gelir; bütün cihazlarda aynı anda değişir: genel durum (kapalı / OBS bekleniyor / yayın geliyor /
// platforma bağlı / hata), gelen ve giden hız, platform listesi (her birinin adı, sunucu adı, durumu, hızı). Bilgisayarda: aç/kapa,
// OBS'e girilecek yerel sunucu ve yerel anahtar (kopyalanır), platform ekle / düzenle / aç-kapa / sil. Telefon sadece durumu görür;
// anahtarlar ve adres yolu telefona hiç gelmez. Girilen yayın anahtarı ekranda bir daha görünmez, sadece "girildi".
// Anlatım Ayarlar → Rehber → Çoklu yayın.
var CY = null, cyAcik = false, cyAnahtarBekle = false, cyAdresGirdi = null, cyOdakSon = 0;
// cyForm: açık düzenleme kutusu (null | "yeni" | hedef id). cyTaslak: kutudaki yazılar (saniyede bir gelen hız mesajı ekranı yeniden
// çizerken yazılan kaybolmasın; kutu kapanınca silinir)
var cyForm = null, cyTaslak = null, cyIstekNo = 0, cyBekleyen = {};
// Platform listesi boş mu (bilgisayar ve telefon bilir: listede sadece ad, sunucu adı ve durum var)
function cyPlatformYok() { return !!CY && !!CY.acik && !(CY.hedefler || []).length; }

baglanti.on("kimlik", function () { if (baglanti.gonder) baglanti.gonder({ tip: "cokluYayinIste" }); });
baglanti.on("cokluYayin", function (m) {
  CY = m;
  if (cyForm && cyForm !== "yeni" && !cyHedef(cyForm)) { cyForm = null; cyTaslak = null; } // düzenlenen platform başka yerden silindi
  if (ayarKartGorunur("cokluYayinIcerik")) bolumKoru("ayar", cokluYayinCiz);
});
baglanti.on("cokluYayinSonuc", function (m) {
  var geri = m.istek != null ? cyBekleyen[m.istek] : null;
  if (geri) { delete cyBekleyen[m.istek]; geri(m); return; }
  if (!m.ok && m.hata) toast(m.hata);
});

// Platform koptu / geri geldi: o an kısa bildirim; bilgisayarda zilde de durur (pencere kapalıyken olanlar açılınca gelir, bir kez eklenir)
baglanti.on("cokluYayinBildirim", function (m) {
  if (!m.gecmis) toast(m.metin);
  if (!pcPencere() || SOHBET_PENCERESI) return;
  var son = 0;
  try { son = Number(localStorage.getItem("yongastream_cy_bildirim")) || 0; } catch (e) {}
  if (!(m.no > son)) return;
  bildirimEkle("uyari", m.metin);
  try { localStorage.setItem("yongastream_cy_bildirim", String(m.no)); } catch (e) {}
});

function cyGonder(m, geri) {
  if (geri) { m.istek = ++cyIstekNo; cyBekleyen[m.istek] = geri; }
  return !!(baglanti.gonder && baglanti.gonder(m));
}
function cyHedef(id) { return (CY && CY.hedefler || []).filter(function (h) { return h.id === id; })[0] || null; }
function cyHedefAd(h) { return h.ad || h.sunucu; }
var CY_ROZET = { kapali: "", obsBekleniyor: "", yayinGeliyor: "canli", hedefeBagli: "iyi", hata: "kotu" };
var CY_HEDEF_ROZET = { kapali: "", bekliyor: "", baglaniyor: "canli", yenidenBaglaniyor: "kotu", bagli: "iyi", hata: "kotu" };
function cyHiz(kbps) { return T("a.cokluYayin.mbps", { sayi: (kbps / 1000).toLocaleString(Dil.aktif(), { maximumFractionDigits: 1 }) }); }

// Salt okunur alan + kopyala düğmesi (OBS'e girilecek bilgiler; sadece bilgisayarda)
function cyKopyaAlan(etiket, deger, gizli) {
  var a = Parca.alan({ etiket: etiket, deger: deger, tur: gizli ? "password" : "text" });
  a.girdi.readOnly = true; a.girdi.autocomplete = "off"; a.girdi.spellcheck = false;
  a.girdi.addEventListener("focus", function () { a.girdi.select(); });
  return el("div", { sinif: "satir" }, [a, Parca.dugme({ simge: "kopyala", yazi: T("a.cokluYayin.kopyala"), sadeceSimge: true, tikla: function () {
    var ok = function () { toast(T("a.cokluYayin.kopyalandi")); }, olmadi = function () { toast(T("a.ayarlar.kopyalanamadi")); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(deger).then(ok, olmadi); else olmadi();
  } })]);
}

// Platformun liste satırı: ad (boşsa sunucu adı), altında hata ya da şifreli/şifresiz; sağda durum, hız, (bilgisayarda) aç/kapa, düzenle, sil
function cyHedefSatir(h, uzak) {
  var alt = h.hata || (!uzak && !h.anahtarVar ? T("a.cokluYayin.anahtarYok")
    : h.ad ? T(h.guvenli ? "a.cokluYayin.sifreliHedef" : "a.cokluYayin.sifresizHedef", { sunucu: h.sunucu }) : T(h.guvenli ? "a.cokluYayin.sifreli" : "a.cokluYayin.sifresiz"));
  var sag = [];
  if (h.durum === "bagli") sag.push(Parca.rozet(cyHiz(h.gidenKbps)));
  sag.push(Parca.rozet(T("a.cokluYayin.hedefDurum." + h.durum), CY_HEDEF_ROZET[h.durum] || "", true));
  if (!uzak) {
    sag.push(Parca.anahtar({ acik: h.acik, etiket: cyHedefAd(h), degisince: function (v) { cyGonder({ tip: "cokluYayinHedefAc", id: h.id, acik: v }); } }));
    sag.push(Parca.dugme({ yazi: T("a.cokluYayin.duzenle"), simge: "kalem", sadeceSimge: true, tikla: function () {
      cyForm = h.id; cyTaslak = null; cokluYayinCiz(); if (cyAdresGirdi) cyAdresGirdi.focus(); } }));
    sag.push(Parca.dugme({ yazi: T("a.cokluYayin.hedefiSil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
      Parca.onay({ baslik: T("a.cokluYayin.hedefiSilBaslik"), mesaj: cyHedefAd(h), evet: T("a.cokluYayin.hedefiSil"), evetIslev: function () {
        if (cyForm === h.id) { cyForm = null; cyTaslak = null; }
        cyGonder({ tip: "cokluYayinHedefSil", id: h.id });
      } });
    } }));
  }
  return Parca.satir({ simge: "site", ad: cyHedefAd(h), alt: alt, sag: sag, soluk: !h.acik, sinif: "cy-hedef" });
}

// Ekleme/düzenleme kutusu: önce adres (platformun verdiği gibi), sonra yayın anahtarı, sonra ad (isteğe bağlı)
function cyFormCiz(h) {
  var t = cyTaslak && cyTaslak.id === (h ? h.id : "yeni") ? cyTaslak : (cyTaslak = { id: h ? h.id : "yeni", adres: h ? h.adres || "" : "", anahtar: "", ad: h ? h.ad || "" : "", odak: "" });
  var adres = Parca.alan({ etiket: T("a.cokluYayin.platformSunucu"), deger: t.adres, enFazla: 512, yerTutucu: "rtmps://" });
  var anahtar = Parca.alan({ etiket: T("a.cokluYayin.platformAnahtar"), tur: "password", deger: t.anahtar, enFazla: 512, yerTutucu: h && h.anahtarVar ? T("a.cokluYayin.girildi") : "" });
  var ad = Parca.alan({ etiket: T("a.cokluYayin.ad"), deger: t.ad, enFazla: 40, yerTutucu: h ? h.sunucu : "" });
  [["adres", adres], ["anahtar", anahtar], ["ad", ad]].forEach(function (x) {
    var g = x[1].girdi; g.autocomplete = "off"; g.spellcheck = false; g.setAttribute("data-cy", x[0]);
    g.addEventListener("input", function () { t[x[0]] = g.value; });
    g.addEventListener("focus", function () { t.odak = x[0]; });
  });
  cyAdresGirdi = adres.girdi;
  var kutular = { adres: adres, anahtar: anahtar, ad: ad };
  var kaydet = Parca.dugme({ yazi: T("a.cokluYayin.kaydet"), tur: "ana", tikla: function () {
    var ad1 = adres.girdi.value.trim(), an = anahtar.girdi.value.trim();
    if (!ad1) return adres.uyar(T("a.cokluYayin.bosOlamaz"));
    if (CY.sifreleme && !an && !(h && h.anahtarVar)) return anahtar.uyar(T("a.cokluYayin.bosOlamaz"));
    if (an && !CY.sifreleme) return anahtar.uyar(T("a.cokluYayin.sifrelemeYok"));
    var m = { tip: "cokluYayinHedef", adres: ad1, anahtar: an, ad: ad.girdi.value.trim() };
    if (h) m.id = h.id;
    kaydet.disabled = true;
    // Adres sunucuda doğrulanır; reddedilirse gerçek neden ilgili kutunun altına yazılır
    cyGonder(m, function (c) {
      kaydet.disabled = false;
      if (c.ok) { cyForm = null; cyTaslak = null; cokluYayinCiz(); if (c.uyari) toast(c.uyari); return; } // uyarı: "anahtarı yeniden gir" (sunucu değişti)
      // Kutu bu arada yeniden çizilmiş olabilir (hız mesajı): ekrandaki kutu bulunur
      var k = c.alan && kutular[c.alan];
      if (k && !k.girdi.isConnected) { var g = document.querySelector('#cokluYayinIcerik input[data-cy="' + c.alan + '"]'); k = g && g.closest("label.alan"); }
      if (k && k.uyar) k.uyar(c.hata); else toast(c.hata);
    });
    anahtar.girdi.value = ""; t.anahtar = ""; // girilen anahtar ekranda kalmaz
  } });
  var dugmeler = [kaydet];
  if (h || (CY.hedefler || []).length) dugmeler.push(Parca.dugme({ yazi: T("a.ayarMenusu.vazgec"), tur: "duz", tikla: function () { cyForm = null; cyTaslak = null; cokluYayinCiz(); } }));
  var l = [adres];
  if (CY.sifreleme) l.push(anahtar, Parca.kisaNot(T("a.cokluYayin.anahtarNeden"), { bag: { yazi: T("h.rehber.verilerVeIzinler"), tikla: function () { rehberAc("r-veriler", true); } } })); else l.push(Parca.satir({ simge: "uyari", ad: T("a.cokluYayin.sifrelemeYok") }));
  l.push(ad, el("div", { sinif: "satir" }, dugmeler));
  return l;
}

function cyIcerik() {
  var l = [], hedefler = CY.hedefler || [];
  // Önce Platformlar (girilecek), sonra OBS'e girilecek (kopyalanacak)
  var ekle = Parca.dugme({ yazi: T("a.cokluYayin.platformEkle"), simge: "canli", ekleme: true, tikla: function () {
    cyForm = "yeni"; cyTaslak = null; cokluYayinCiz(); if (cyAdresGirdi) cyAdresGirdi.focus(); } });
  if (hedefler.length >= (CY.enCok || Infinity)) Parca.sonukYap(ekle, T("a.cokluYayin.enCok", { sayi: CY.enCok }));
  l.push(Parca.satir({ simge: "site", ad: T("a.cokluYayin.platformlar"), sag: cyForm === "yeni" || !hedefler.length ? null : ekle }));
  hedefler.forEach(function (h) { if (cyForm === h.id) l.push.apply(l, cyFormCiz(h)); else l.push(cyHedefSatir(h, false)); });
  if (cyForm === "yeni" || !hedefler.length) l.push.apply(l, cyFormCiz(null));
  if (CY.acik && CY.obsSunucu) {
    l.push(Parca.satir({ simge: "kamera", ad: T("a.cokluYayin.obsIcin") }));
    l.push(cyKopyaAlan(T("a.cokluYayin.obsSunucu"), CY.obsSunucu, false));
    l.push(cyKopyaAlan(T("a.cokluYayin.obsAnahtar"), CY.obsAnahtar, true));
  }
  l.push(Parca.satir({ ad: T("a.cokluYayin.gelen"), sag: Parca.rozet(cyHiz(CY.gelenKbps)) }));
  l.push(Parca.satir({ ad: T("a.cokluYayin.giden"), sag: Parca.rozet(cyHiz(CY.gidenKbps)) }));
  return l;
}

function cokluYayinCiz() {
  var kap = $("cokluYayinIcerik"); if (!kap) return;
  var uzak = document.body.classList.contains("uzak");
  // Yeniden çizimde odaktaki kutu ve imleç yeri korunur (hız mesajı saniyede bir gelir)
  var oda = document.activeElement, odakAlan = cyTaslak && oda && kap.contains(oda) && oda.tagName === "INPUT" && !oda.readOnly ? cyTaslak.odak : "";
  var imlec = odakAlan ? [oda.selectionStart, oda.selectionEnd] : null;
  kap.innerHTML = "";
  cyAdresGirdi = null;
  if (!CY) { kap.appendChild(Parca.yukleniyor(2)); return; }
  // Anahtar açılınca satır kendiliğinden açılır (sunucu "açık" diyince; reddederse açılmaz)
  if (cyAnahtarBekle && !uzak && CY.acik) { cyAnahtarBekle = false; cyAcik = true; cyOdakSon = Date.now() + 2000; }
  var durumAd = CY.durum === "obsBekleniyor" && cyPlatformYok() ? "platformYok" : CY.durum;
  var rozetler = [Parca.rozet(T("a.cokluYayin.durum." + durumAd), CY_ROZET[durumAd] || "", true)];
  if (CY.durum === "yayinGeliyor" || CY.durum === "hedefeBagli") rozetler.unshift(Parca.rozet(cyHiz(CY.gidenKbps || CY.gelenKbps)));
  if (!uzak) rozetler.push(Parca.anahtar({ acik: CY.acik, etiket: T("h.genel.cokluYayin"), degisince: function (v) {
    cyAnahtarBekle = v; cyGonder({ tip: "cokluYayinAc", acik: v }); } }));
  var alt = CY.hata || (CY.hedefler || []).map(cyHedefAd).join(" · ");
  var ad = T("h.genel.cokluYayin");
  if (uzak) {
    // Telefon: genel satır + her platformun durumu (sadece görür)
    kap.appendChild(Parca.satir({ simge: "canli", ad: ad, alt: alt, sag: rozetler }));
    if (CY.acik) (CY.hedefler || []).forEach(function (h) { kap.appendChild(cyHedefSatir(h, true)); });
  } else kap.appendChild(Parca.acilir({ simge: "canli", ad: ad, alt: alt, sag: rozetler, acik: cyAcik,
    degisince: function (a) { cyAcik = a; }, icerik: cyIcerik }));
  if (odakAlan) {
    var hedefG = kap.querySelector('input[data-cy="' + odakAlan + '"]');
    if (hedefG) { hedefG.focus(); try { hedefG.setSelectionRange(imlec[0], imlec[1]); } catch (x) { /* şifre kutusu */ } }
    return;
  }
  // Platform listesi boşsa odak platform adresi kutusuna: anahtarın açtığı andan ~2 sn (alıcı açılırken gelen ardışık durum
  // mesajları satırı yeniden çizer), odak başka bir yerdeyse (kullanıcı başka yere bastı) çalınmaz
  oda = document.activeElement;
  if (Date.now() < cyOdakSon && cyPlatformYok() && cyAdresGirdi && cyAdresGirdi.isConnected && (!oda || oda === document.body || kap.contains(oda) || !oda.isConnected))
    cyAdresGirdi.focus();
}
