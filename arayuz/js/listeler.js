// yongastream · listeler.js · Yayın listeleri / Görevler (O10a)
"use strict";
// =====================================================================
// YAYIN LİSTELERİ
//   OBS'te "Yayın listesi" ekranı (mevcut/liste.html): başlık + görsel, altında maddeler. Birden çok liste olabilir, her birinin kendi
//   ekranı ve görünüşü var (ortak yayın ekranı görünüşü: ekran-gorunus.js).
//   Tanım (ad, görünüş, tamamlananın biçimi, telefondan eklenebilir mi) ve maddeler sunucuda veri/listeler.json'da, ortak ayarda değil.
//   Tanımı ve madde düzenini (ekle, sil, düzelt, sırala) sadece bilgisayar yazar (Yayın → Göstergeler → Yayın listeleri).
//   Düğmeler: gorev { tur: "gorevListesi", hedef: listeId } (Görevler: maddeye dokun = tamamlandı / geri al; izin varsa "+" yeni madde)
//             gorev { tur: "gorevTamam", hedef: listeId } ("Görev tamamlandı": sıradaki maddeyi tamamlar).
//   Basınca sadece kimlik ve işlem gider (komut "liste"); sunucu bütün cihazlara ve OBS ekranına aynı anda yollar.
// =====================================================================
var LISTELER = [];                        // özet: [{ id, ad, telefonEkler, maddeler: [{ id, yazi, tamam }] }] (bütün cihazlara gelir)
var LISTE_TANIM = [], listeSurum = null;  // tanımların tamamı (sadece bilgisayardaki sayfaya gelir)
var listePanelYenile = null;              // açık düzenleme penceresi maddeleri yeniden çizsin diye

function listeBul(id) { return LISTELER.filter(function (x) { return x.id === id; })[0] || null; }
function listeYerelMi() { return !!(baglanti.kimlik && baglanti.kimlik.yerel); }
function listeKalanYazi(id) {
  var l = listeBul(id); if (!l) return "";
  var t = l.maddeler.filter(function (m) { return m.tamam; }).length;
  return l.maddeler.length ? t + "/" + l.maddeler.length : "0";
}

baglanti.on("listeOzet", function (m) {
  var once = JSON.stringify(LISTELER.map(function (x) { return [x.id, x.ad]; }));
  LISTELER = m.liste || [];
  // Sadece maddeler değiştiyse düğmeler baştan çizilmez: Görevler parçaları ve sayılar yerinde güncellenir
  if (once === JSON.stringify(LISTELER.map(function (x) { return [x.id, x.ad]; }))) listeGorunumleriGuncelle();
  else if (typeof deckCiz === "function") deckCiz();
  if (dzBolumAcik("listeler")) listeBolumuCiz();
  if (listePanelYenile) listePanelYenile();
});
baglanti.on("listeTanim", function (m) {
  LISTE_TANIM = m.liste || []; listeSurum = m.surum;
  if (dzBolumAcik("listeler")) listeBolumuCiz();
});
// Bilgisayardan giden tanım/madde istekleri: cevap istek numarasıyla döner
var listeIstekNo = 0, listeBekleyen = {};
function listeCevap(m) {
  var b = listeBekleyen[m.istek]; if (!b) return;
  delete listeBekleyen[m.istek]; clearTimeout(b.z);
  if (m.ok) b.ok(m); else { kayitEkle("hata", "Yayın listesi: " + m.hata); toast(m.hata); b.red(new Error(m.hata)); }
}
baglanti.on("listeKayitSonuc", listeCevap);
baglanti.on("listeMaddeSonuc", listeCevap);
function listeIste(m) {
  return new Promise(function (ok, red) {
    var no = ++listeIstekNo;
    m.istek = no;
    if (!baglanti.gonder(m)) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return red(new Error("bağlı değil")); } // dil-tr
    listeBekleyen[no] = { ok: ok, red: red, z: setTimeout(function () { delete listeBekleyen[no]; toast(T("a.listeler.bilgisayarCevapVermedi")); red(new Error("cevap yok")); }, 8000) }; // dil-tr
  });
}
function listeMaddeDuzenle(listeId, islem, ek) { return listeIste(Object.assign({ tip: "listeMadde", liste: listeId, islem: islem }, ek || {})); }

// ---- Düğme ve Görevler: tamamla / geri al / ekle (bilgisayar ya da şifreli bağlantı) ----
function listeIslem(id, islem, madde, yazi) {
  var l = listeBul(id);
  if (!l) { toast(T("a.listeler.buDugmeninListesiBilgisayarda")); return Promise.reject(new Error("liste yok")); } // dil-tr
  var v = { id: id, islem: islem };
  if (madde) v.madde = madde;
  if (yazi != null) v.yazi = yazi;
  titret();
  return komutGonder("liste", v, "Görevler: " + l.ad);
}
function gorevTamamla(id) {
  return listeIslem(id, "sonrakiTamamla").then(function (c) {
    if (c.bos) return toast(T("a.listeler.listedeTamamlanacakMaddeKalmadi"));
    Parca.bildirim(T("a.listeler.tamamlandiAd", { ad: c.yazi }), { geriAl: function () { listeIslem(id, "geriAl", c.madde).catch(function () {}); } });
  }, function () {});
}
function gorevYeniMadde(id) {
  var l = listeBul(id); if (!l) return;
  Parca.sor({ baslik: T("a.listeler.yeniMadde"), etiket: T("a.listeler.madde"), ipucu: T("a.listeler.ornek10KillAl"), enFazla: 120, tamam: function (yazi) {
    listeIslem(id, "ekle", null, yazi).catch(function () {});
  } });
}

// ---- Panelde ----
var LISTE_GOREV = { gorevListesi: true, gorevTamam: true };
function listeGorevMi(tur) { return !!LISTE_GOREV[tur]; }
function gorevListesiMi(d) { var g = d && d.gorev || {}; return g.tur === "gorevListesi" && !!listeBul(g.hedef); }
function listeKalanGosterir(d) { var g = d && d.gorev || {}; return g.tur === "gorevTamam" && !!listeBul(g.hedef); }
function listeDurumu(g, s) {
  if (!listeBul(g.hedef)) { s.sonuk = true; s.etiket = T("a.listeler.listeYok"); s.etiketTur = "kapali-e"; s.gorevOzel = T("a.listeler.bilgisayardaSilinmis"); }
  return s;
}
// Görevler düğmesinin içi (panel ve Düzenleyici önizlemesi; islevsiz iken dokunulmaz)
function gorevParcasi(d, islevsiz) {
  var id = d.gorev.hedef, l = listeBul(id) || { ad: "", maddeler: [] };
  var p = Parca.gorevListesi({ ad: d.yaziGizli ? "" : (d.yazi || l.ad), maddeler: l.maddeler, ekleyebilir: l.telefonEkler || listeYerelMi(), islevsiz: !!islevsiz,
    dokun: function (m) { listeIslem(id, m.tamam ? "geriAl" : "tamamla", m.id).catch(function () {}); },
    ekle: function () { gorevYeniMadde(id); } });
  p.setAttribute("data-liste", id);
  p.yaziGizli = !!d.yaziGizli; p.dugmeAdi = d.yazi || "";
  return p;
}
function listeGorunumleriGuncelle() {
  document.querySelectorAll(".p-gorev[data-liste]").forEach(function (p) {
    var l = listeBul(p.getAttribute("data-liste")); if (!l) return;
    p.guncelle({ ad: p.yaziGizli ? "" : (p.dugmeAdi || l.ad), maddeler: l.maddeler, ekleyebilir: l.telefonEkler || listeYerelMi() });
  });
  document.querySelectorAll(".liste-kalan[data-liste]").forEach(function (e) { e.textContent = listeKalanYazi(e.getAttribute("data-liste")); });
}

// ---- Yayın → Göstergeler → Yayın listeleri öbeği (sadece bilgisayar) ----
function yeniListe() {
  return { id: yeniId(), ad: T("a.listeler.yayinListesi"), telefonEkler: true, tamamBicim: "ciz", numara: false,
    gorunus: { baslik: T("a.listeler.yayinListesi"), baslikGoster: true, baslikResim: "", baslikResimYer: "sol", zemin: "renk", zeminRenk: Parca.palet.renk("is"), zeminSaydam: 80, zeminResim: "",
      kose: true, yaziRenk: Parca.palet.renk("ak"), konturRenk: Parca.palet.renk("kara"), kontur: 0, golge: true, yaziTipi: "sistem", yaziBoyu: 36, hizala: "sol", konum: "sol-ust" } };
}
function listeBolumuCiz() {
  var k = $("dzListeler"); if (!k) return;
  k.textContent = "";
  if (!LISTE_TANIM.length) {
    k.appendChild(Parca.bos({ simge: "liste", baslik: T("a.listeler.henuzYayinListesiYok"), dugme: { ekleme: true, yazi: T("a.listeler.yeniListe"), tikla: function () { listeDuzenle(yeniListe(), true); } } }));
    return;
  }
  LISTE_TANIM.forEach(function (t) {
    var o = listeBul(t.id), n = o ? o.maddeler.length : 0;
    k.appendChild(Parca.satir({ simge: "liste", ad: t.ad, alt: n ? T("a.listeler.kalanTamamlandi", { kalan: listeKalanYazi(t.id) }) : T("a.listeler.maddeYok"),
      sag: [Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { listeDuzenle(t, false); } })],
      tikla: function () { listeDuzenle(t, false); } }));
  });
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.listeler.yeniListe"), simge: "liste", ekleme: true, tikla: function () { listeDuzenle(yeniListe(), true); } })]));
}

function listeDuzenle(asil, yeni, sonra) {
  var t = JSON.parse(JSON.stringify(asil));
  var ilk = []; // yeni listenin (henüz kaydedilmemiş) maddeleri: kaydedince sunucuya ilkMaddeler olarak gider
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: t.ad, enFazla: 40, yerTutucu: T("a.listeler.yayinListesiHedefler") });
  // Başlık yazısı listenin adıyla aynıysa ad değişince başlık da değişir
  var baslikAdla = t.gorunus.baslik === t.ad;
  adAlan.girdi.addEventListener("input", function () { if (baslikAdla) { t.gorunus.baslik = adAlan.girdi.value.trim(); } onizleme.gonder(); });

  // Maddeler: kaydedilmiş listede her değişiklik hemen bilgisayara (ve yayına) gider; yeni listede kaydedince
  var maddeKutu = el("div", { sinif: "liste-maddeler" });
  function maddeler() { if (yeni) return ilk; var o = listeBul(t.id); return o ? o.maddeler : []; }
  function maddeleriCiz() {
    maddeKutu.textContent = "";
    var l = maddeler();
    if (!l.length) { maddeKutu.appendChild(el("p", { sinif: "bilgi", metin: T("a.listeler.maddeYok") })); return; }
    var satirlar = l.map(function (m) {
      var sag = [Parca.dugme({ yazi: T("a.listeler.yaziyiDuzelt"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () {
          Parca.sor({ baslik: T("a.listeler.maddeyiDuzelt"), etiket: T("a.listeler.madde"), deger: m.yazi, enFazla: 120, tamam: function (y) {
            if (yeni) { m.yazi = y; maddeleriCiz(); onizleme.gonder(); } else listeMaddeDuzenle(t.id, "yazi", { madde: m.id, yazi: y }).catch(function () {});
          } });
        } }),
        Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () {
          if (yeni) { ilk.splice(ilk.indexOf(m), 1); maddeleriCiz(); onizleme.gonder(); return; }
          listeMaddeDuzenle(t.id, "sil", { madde: m.id }).then(function () {
            Parca.bildirim(T("a.listeler.maddeSilindi"), { geriAl: function () { listeMaddeDuzenle(t.id, "ekle", { yazi: m.yazi }).catch(function () {}); } });
          }, function () {});
        } })];
      // Tamamlama solda onay kutusu (Z3-36: liste simgesine basmak gerekiyordu, belli değildi); kaydedilmiş listede hemen kaydolur
      var kutu = Parca.onayKutusu({ yazi: "", etiket: m.yazi, isaretli: !!m.tamam, degisince: function (a) {
        if (yeni) { m.tamam = a; maddeleriCiz(); onizleme.gonder(); return; }
        listeIslem(t.id, a ? "tamamla" : "geriAl", m.id).catch(function () {});
      } });
      return { id: m.id, oge: Parca.satir({ on: kutu, ad: m.yazi, alt: m.tamam ? T("a.listeler.tamamlandi") : "", soluk: m.tamam, sag: sag }) };
    });
    maddeKutu.appendChild(Parca.siraListesi({ ogeler: satirlar, etiket: T("a.listeler.maddelerinSirasi"), degisince: function (sira) {
      if (yeni) { ilk.sort(function (a, b) { return sira.indexOf(a.id) - sira.indexOf(b.id); }); onizleme.gonder(); return; }
      listeMaddeDuzenle(t.id, "sira", { sira: sira }).catch(function () {});
    } }));
  }
  // Yazı kutusu + "+" (motor: Parca.ekleSirasi; kutuda yazı varken Kaydet onu da ekler)
  var yeniMadde = Parca.ekleSirasi({ etiket: T("a.listeler.yeniMadde"), enFazla: 120, yerTutucu: T("a.listeler.ornek10KillAl"), ekleYazi: T("a.listeler.maddeyiEkle"),
    bosHata: T("a.listeler.birSeyYaz"), ekle: function (y) {
      if (yeni) { ilk.push({ id: yeniId(), yazi: y.slice(0, 120), tamam: false }); maddeleriCiz(); onizleme.gonder(); return; }
      return listeMaddeDuzenle(t.id, "ekle", { yazi: y });
    } });
  var topluDugmeler = yeni ? null : el("div", { sinif: "satir toplu-sira" }, [
    Parca.dugme({ yazi: T("a.listeler.hepsiniGeriAl"), tur: "kucuk", tikla: function () {
      Parca.onay({ baslik: T("a.listeler.hepsiniGeriAl"), mesaj: T("a.listeler.butunMaddelerTamamlanmamisOlsun"), evet: T("h.ekran.geriAl"), tehlikeli: false, evetIslev: function () { listeMaddeDuzenle(t.id, "hepsiniGeriAl").catch(function () {}); } });
    } }),
    Parca.dugme({ yazi: T("a.listeler.tamamlananlariSil"), tur: "kucuk", tikla: function () {
      Parca.onay({ baslik: T("a.listeler.tamamlananlariSil"), mesaj: T("a.listeler.tamamlanmisMaddelerListedenSilin"), evet: T("a.ayarPanelleri.sil"), evetIslev: function () { listeMaddeDuzenle(t.id, "tamamlananlariSil").catch(function () {}); } });
    } })]);

  // Canlı önizleme: OBS'teki liste sayfası (deneme kipi). Madde yoksa örnek maddelerle
  var onizleme = ekranOnizleme("liste.html", "listeOnizleme", function () {
    var l = maddeler();
    return { gorunus: t.gorunus, tamamBicim: t.tamamBicim, numara: t.numara,
      maddeler: l.length ? l : [{ id: "a", yazi: T("a.listeler.ornekMadde"), tamam: true }, { id: "b", yazi: T("a.listeler.ikinciMadde"), tamam: false }] };
  });
  var gorunusFormu = ekranGorunusFormu(t.gorunus, function () { if (t.gorunus.baslik !== adAlan.girdi.value.trim()) baslikAdla = false; onizleme.gonder(); });

  listePanelYenile = function () { if (!yeni) { maddeleriCiz(); onizleme.gonder(); } };
  maddeleriCiz();
  panelAc(yeni ? T("a.dugmePaneli.yeniYayinListesi") : T("a.listeler.yayinListesiniDuzenle"), [
    adAlan,
    ekranAltBaslik(T("a.listeler.maddeler")),
    maddeKutu,
    yeniMadde,
    topluDugmeler,
    yeni ? null : listeObsKarti(t),
    ekranAltBaslik(T("a.listeler.liste")),
    Parca.anahtar({ yazi: T("a.listeler.telefondanMaddeEklenebilir"), acik: t.telefonEkler !== false, degisince: function (a) { t.telefonEkler = a; } }),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.listeler.tamamlananMadde") }), Parca.secim({ secenekler: [["ciz", T("a.listeler.ustuCizili")], ["isaret", T("a.listeler.sadeceIsaret")], ["soluk", T("a.listeler.soluk")], ["gizle", T("a.listeler.gizlensin")]],
      deger: t.tamamBicim || "ciz", etiket: T("a.listeler.tamamlananMadde"), degisince: function (v) { t.tamamBicim = v; onizleme.gonder(); } })]),
    Parca.anahtar({ yazi: T("a.listeler.numarali"), acik: !!t.numara, degisince: function (a) { t.numara = a; onizleme.gonder(); } }),
    ekranAltBaslik(T("a.listeler.yayindaGorunus")),
    onizleme.kutu,
    gorunusFormu,
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        t.ad = adAlan.girdi.value.trim().slice(0, 40);
        if (!t.ad) return adAlan.hataGoster(T("a.listeler.listeyeBirAdVer"));
        var liste = LISTE_TANIM.slice(), i = liste.map(function (x) { return x.id; }).indexOf(t.id);
        if (i >= 0) liste[i] = t; else liste.push(t);
        var ilkMaddeler = {}; if (yeni) ilkMaddeler[t.id] = ilk.map(function (m) { return m.yazi; });
        listeIste({ tip: "listeKaydet", liste: liste, temel: listeSurum, ilkMaddeler: ilkMaddeler }).then(function (c) {
          listeSurum = c.surum; LISTE_TANIM = liste; listePanelYenile = null; panelKapat(); listeBolumuCiz();
          kaydedildi(yeni ? T("a.listeler.listeEklendiObsE") : T("a.listeler.listeKaydedildi"));
          if (sonra) sonra(t);
        }, function () {});
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
        Parca.onay({ baslik: T("a.listeler.listeyiSil"), mesaj: T("a.listeler.listeSilMetin", { ad: asil.ad }), evet: T("a.ayarPanelleri.sil"), evetIslev: function () {
          var liste = LISTE_TANIM.filter(function (x) { return x.id !== asil.id; });
          listeIste({ tip: "listeKaydet", liste: liste, temel: listeSurum }).then(function (c) { listeSurum = c.surum; LISTE_TANIM = liste; listePanelYenile = null; panelKapat(); listeBolumuCiz(); }, function () {});
        } });
      } })])
  ], function () { listePanelYenile = null; });
}
// Listenin yayın ekranını OBS'e koyma (sayaçtaki gibi: tarayıcı kaynağı, tam tuval, saydam)
function listeObsKarti(t) {
  return obsEkleAlani({ url: "http://localhost:" + location.port + "/mevcut/liste.html?ekran=liste&liste=" + encodeURIComponent(t.id),
    veri: { listeId: t.id }, ad: T("a.listeler.obsKaynakAdi", { ad: t.ad }), kayit: "Yayın listesi OBS'e eklendi: " + t.ad });
}
