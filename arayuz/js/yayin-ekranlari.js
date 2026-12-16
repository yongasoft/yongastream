// yongastream · yayin-ekranlari.js · Bilgi bantları + ilerleme çubukları (O10b)
"use strict";
// =====================================================================
// BİLGİ BANTLARI VE İLERLEME ÇUBUKLARI
//   OBS'te: mevcut/bant.html?bant=<kimlik> (kullanıcının öğeleri, sırayla / hepsi / kayan) ve mevcut/ilerleme.html?cubuk=<kimlik>
//   (bir sayaçtan beslenir, hedefte kutlama). İkisi de ortak yayın ekranı görünüşünü kullanır (ekran-gorunus.js).
//   Tanımlar sunucuda veri/yayin-ekranlari.json'da; bilgisayar ya da Sahip cihaz yazar (Yayın → Göstergeler → Bant ve çubuklar).
//   Düğme: gorev { tur: "bilgiBandi", hedef: bantId } (bas: göster / gizle). Basınca sadece kimlik ve işlem gider (komut "bilgiBandi");
//   açık/kapalı durumu sunucu bütün cihazlara ve OBS ekranına aynı anda yollar. İlerleme çubuğunun düğmesi yok: sayaç düğmeleri yürütür.
// =====================================================================
var BANTLAR = [];                                   // özet: [{ id, ad, acik }] (bütün cihazlara gelir)
var BANT_TANIM = [], CUBUK_TANIM = [], yeSurum = null; // tanımların tamamı (sadece tanım yazabilen cihaza gelir)
var YE_OGE_RESIM = 120000;                          // sunucudaki öğe simgesi sınırı (karakter)

function bantBul(id) { return BANTLAR.filter(function (x) { return x.id === id; })[0] || null; }
function yeBolumAcikMi() { return dzBolumAcik("yayinEkranlari"); }

baglanti.on("bantOzet", function (m) {
  BANTLAR = m.liste || [];
  // Düğmelerdeki AÇIK / KAPALI (OBS durumu değişince olduğu gibi panel yeniden çizilir)
  if (typeof deckCiz === "function") deckCiz();
  if (yeBolumAcikMi()) yayinEkranBolumuCiz();
});
baglanti.on("yayinEkranTanim", function (m) {
  BANT_TANIM = m.bantlar || []; CUBUK_TANIM = m.cubuklar || []; yeSurum = m.surum;
  if (yeBolumAcikMi()) yayinEkranBolumuCiz();
});
var yeIstekNo = 0, yeBekleyen = {};
baglanti.on("yayinEkranKayitSonuc", function (m) {
  var b = yeBekleyen[m.istek]; if (!b) return;
  delete yeBekleyen[m.istek]; clearTimeout(b.z);
  if (m.ok) { yeSurum = m.surum; b.ok(m); } else { kayitEkle("hata", "Bant / çubuk: " + m.hata); toast(m.hata); b.red(new Error(m.hata)); }
});
// Bütün tanımlar tek seferde kaydedilir (sürüm denetimli); başarılı olursa yerel kopya da güncellenir
function yayinEkranKaydet(bantlar, cubuklar) {
  return new Promise(function (ok, red) {
    var no = ++yeIstekNo;
    if (!baglanti.gonder({ tip: "yayinEkranKaydet", istek: no, bantlar: bantlar, cubuklar: cubuklar, temel: yeSurum })) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return red(new Error("bağlı değil")); } // dil-tr
    yeBekleyen[no] = { ok: function (c) { BANT_TANIM = bantlar; CUBUK_TANIM = cubuklar; ok(c); }, red: red,
      z: setTimeout(function () { delete yeBekleyen[no]; toast(T("a.listeler.bilgisayarCevapVermedi")); red(new Error("cevap yok")); }, 10000) }; // dil-tr
  });
}
function yeYerine(liste, t) {
  var l = liste.slice(), i = l.map(function (x) { return x.id; }).indexOf(t.id);
  if (i >= 0) l[i] = t; else l.push(t);
  return l;
}

// ---- Panelde: bilgi bandı düğmesi (göster / gizle) ----
function bantGorevMi(tur) { return tur === "bilgiBandi"; }
function bantDurumu(g, s) {
  var b = bantBul(g.hedef);
  if (!b) { s.sonuk = true; s.etiket = T("a.yayinEkranlari.bantYok"); s.etiketTur = "kapali-e"; s.gorevOzel = T("a.listeler.bilgisayardaSilinmis"); return s; }
  s.aktif = !!b.acik; s.etiket = b.acik ? T("a.makro.acik") : T("a.panel.kapali"); s.etiketTur = b.acik ? "acik-e" : "kapali-e";
  return s;
}
function bantIslem(id, islem) {
  var b = bantBul(id);
  if (!b) { toast(T("a.yayinEkranlari.buDugmeninBandiBilgisayarda")); return Promise.resolve(); }
  titret();
  return komutGonder("bilgiBandi", { id: id, islem: islem || "degistir" }, "Bilgi bandı: " + b.ad).catch(function () {});
}

// ---- OBS'e koyma (yayın listesi ve sayaçtaki gibi: tarayıcı kaynağı, tam tuval, saydam) ----
function yeObsKarti(sayfa, anahtar, adresAnahtar, t, onEk) {
  var veri = {}; veri[anahtar] = t.id;
  return obsEkleAlani({ url: "http://localhost:" + location.port + "/mevcut/" + sayfa + "?ekran=" + (anahtar === "bantId" ? "bilgiBandi" : "ilerleme") + "&" + adresAnahtar + "=" + encodeURIComponent(t.id),
    veri: veri, ad: onEk + " · " + t.ad, kayit: onEk + " OBS'e eklendi: " + t.ad });
}

// ---- Yayın → Göstergeler → Bant ve çubuklar öbeği ----
function yayinEkranBolumuCiz() {
  var kb = $("dzBantlar"), kc = $("dzCubuklar"); if (!kb || !kc) return;
  kb.textContent = ""; kc.textContent = "";
  if (!BANT_TANIM.length) kb.appendChild(Parca.bos({ simge: "bant", baslik: T("a.yayinEkranlari.henuzBilgiBandiYok"), dugme: { ekleme: true, yazi: T("a.yayinEkranlari.yeniBant"), tikla: function () { bantDuzenle(yeniBant(), true); } } }));
  else {
    BANT_TANIM.forEach(function (t) {
      var o = bantBul(t.id), acik = !!(o && o.acik);
      kb.appendChild(Parca.satir({ simge: "bant", ad: t.ad, alt: (acik ? T("a.yayinEkranlari.acik") : "") + T("a.yayinEkranlari.ogeSayi", { sayi: t.ogeler.length }) + (t.aralik ? " · " + T("a.yayinEkranlari.herDk", { sayi: t.aralik }) : ""),
        sag: [Parca.dugme({ yazi: acik ? T("a.obs.gizle") : T("a.obs.goster"), simge: acik ? "gozKapali" : "goz", sadeceSimge: true, tur: "kucuk", tikla: function () { bantIslem(t.id, acik ? "gizle" : "goster"); } }),
          Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { bantDuzenle(t, false); } }),
          Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () { yeSil("bant", t); } })],
        tikla: function () { bantDuzenle(t, false); } }));
      if (t.ogeler.length) kb.appendChild(bantOgeListesi(t));
    });
    kb.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
      Parca.dugme({ yazi: T("a.yayinEkranlari.yeniBant"), simge: "bant", ekleme: true, tikla: function () { bantDuzenle(yeniBant(), true); } })]));
  }
  if (!CUBUK_TANIM.length) kc.appendChild(Parca.bos({ simge: "cubuk", baslik: T("a.yayinEkranlari.henuzIlerlemeCubuguYok"), dugme: { ekleme: true, yazi: T("a.yayinEkranlari.yeniCubuk"), tikla: function () { cubukDuzenle(yeniCubuk(), true); } } }));
  else {
    CUBUK_TANIM.forEach(function (t) {
      var s = typeof sayimBul === "function" ? sayimBul(t.sayac) : null;
      kc.appendChild(Parca.satir({ simge: "cubuk", ad: t.ad, alt: s ? s.ad + " · " + s.deger + "/" + t.hedef : T("a.yayinEkranlari.sayaciSilinmis"),
        sag: [Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { cubukDuzenle(t, false); } }),
          Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () { yeSil("cubuk", t); } })],
        tikla: function () { cubukDuzenle(t, false); } }));
    });
    kc.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
      Parca.dugme({ yazi: T("a.yayinEkranlari.yeniCubuk"), simge: "cubuk", ekleme: true, tikla: function () { cubukDuzenle(yeniCubuk(), true); } })]));
  }
}
// Bandın altında öğeleri düz liste; her birinde sil (onay + Geri al). Z7 13.12 not 23: "neyin bandı" satırdan anlaşılsın
function bantOgeListesi(t) {
  return el("div", { sinif: "liste-maddeler" }, t.ogeler.map(function (o) {
    return Parca.satir({ simge: "bant", resim: o.resim || null, ad: o.yazi || T("a.yayinEkranlari.sadeceSimge"),
      sag: [Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () { yeOgeSil(t, o); } })] });
  }));
}
function yeOgeSil(t, o) {
  var ad = o.yazi || T("a.yayinEkranlari.sadeceSimge");
  Parca.onay({ baslik: T("a.ayarPanelleri.sil"), mesaj: T("a.ortak.silinsinMi", { ad: ad }), evet: T("a.ayarPanelleri.sil"), evetIslev: function () {
    var yeni = JSON.parse(JSON.stringify(t)), yer = t.ogeler.indexOf(o);
    yeni.ogeler.splice(yer, 1);
    yayinEkranKaydet(yeYerine(BANT_TANIM, yeni), CUBUK_TANIM).then(function () {
      yayinEkranBolumuCiz();
      Parca.bildirim(T("a.duzenleyici.silindiAd", { ad: ad }), { sure: 10000, geriAl: function () {
        var b = BANT_TANIM.filter(function (x) { return x.id === t.id; })[0];
        if (!b || b.ogeler.some(function (x) { return x.id === o.id; }) || b.ogeler.length >= 12) return;
        b = JSON.parse(JSON.stringify(b)); b.ogeler.splice(Math.min(yer, b.ogeler.length), 0, o);
        yayinEkranKaydet(yeYerine(BANT_TANIM, b), CUBUK_TANIM).then(function () { yayinEkranBolumuCiz(); }, function () {});
      } });
    }, function () {});
  } });
}
// Bant / çubuk silme: onay + Geri al (Makrolar satırındaki gibi). Panele konmuş bant düğmesi kalır ("bant yok" durumu), Geri al'da yeniden çalışır.
function yeSil(tur, asil, sonra) {
  var bantMi = tur === "bant";
  Parca.onay({ baslik: bantMi ? T("a.yayinEkranlari.bandiSil") : T("a.yayinEkranlari.cubuguSil"), mesaj: T("a.ortak.silinsinMi", { ad: asil.ad }), evet: T("a.ayarPanelleri.sil"), evetIslev: function () {
    var liste = bantMi ? BANT_TANIM : CUBUK_TANIM, yer = liste.map(function (x) { return x.id; }).indexOf(asil.id);
    var kalan = liste.filter(function (x) { return x.id !== asil.id; });
    yayinEkranKaydet(bantMi ? kalan : BANT_TANIM, bantMi ? CUBUK_TANIM : kalan).then(function () {
      if (sonra) sonra(); yayinEkranBolumuCiz();
      Parca.bildirim(T("a.duzenleyici.silindiAd", { ad: asil.ad }), { sure: 10000, geriAl: function () {
        var l = (bantMi ? BANT_TANIM : CUBUK_TANIM).slice();
        if (l.some(function (x) { return x.id === asil.id; })) return;
        l.splice(Math.min(Math.max(yer, 0), l.length), 0, asil);
        yayinEkranKaydet(bantMi ? l : BANT_TANIM, bantMi ? CUBUK_TANIM : l).then(function () { yayinEkranBolumuCiz(); }, function () {});
      } });
    }, function () {});
  } });
}
function yeVarsayilanGorunus(baslik, konum) {
  return { baslik: baslik, baslikGoster: !!baslik, baslikResim: "", baslikResimYer: "sol", zemin: "renk", zeminRenk: Parca.palet.renk("is"), zeminSaydam: 80, zeminResim: "",
    kose: true, yaziRenk: Parca.palet.renk("ak"), konturRenk: Parca.palet.renk("kara"), kontur: 0, golge: true, yaziTipi: "sistem", yaziBoyu: 36, hizala: "sol", konum: konum };
}
function yeniBant() { return { id: yeniId(), ad: T("sunucu.bolum.yayinEkranlari"), ogeler: [], akis: "sirayla", ogeSure: 5, gorunSure: 30, aralik: 0, gorunus: yeVarsayilanGorunus("", "alt") }; }
function yeniCubuk() {
  var s = typeof SAYIMLAR !== "undefined" && SAYIMLAR[0];
  return { id: yeniId(), ad: T("a.ayarPanelleri.hedef"), sayac: s ? s.id : "", bas: 0, hedef: 100, yazi: "sayi", cubukRenk: Parca.palet.renk("fistiki"), yolRenk: Parca.palet.renk("ak"), kalinlik: 28, genislik: 640,
    kutlama: true, kutlamaYazi: T("a.yayinEkranlari.hedefTamam"), gorunus: yeVarsayilanGorunus(T("a.ayarPanelleri.hedef"), "ust") };
}
// Ad yazılırken başlık da (başlık adla aynıysa) değişir
function yeAdAlani(t, yerTutucu, sonra) {
  var a = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: t.ad, enFazla: 40, yerTutucu: yerTutucu });
  var adla = t.gorunus.baslik === t.ad;
  a.girdi.addEventListener("input", function () { if (adla) t.gorunus.baslik = a.girdi.value.trim(); sonra(); });
  a.adlaBitti = function () { if (t.gorunus.baslik !== a.girdi.value.trim()) adla = false; };
  return a;
}
// Kaydet + Sil satırı (ikisinde ortak)
function yeAltDugmeler(asil, yeni, adAlan, tur, sonraKaydet) {
  return el("div", { sinif: "satir kaydet-sira" }, [
    Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: sonraKaydet }),
    yeni ? null : yeSilDugmesi(tur, asil)]);
}
function yeSilDugmesi(tur, asil) {
  return Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () { yeSil(tur, asil, panelKapat); } });
}

// Öğe simgesi: GIF küçükse olduğu gibi (hareketi kalsın); değilse ortak resim düzenleme penceresinden kare WebP
function yeOgeResmiSec(dosya, kaynak, sonra) {
  if (dosya && dosya.type === "image/gif" && dosya.size <= YE_OGE_RESIM * 0.74) {
    var r = new FileReader();
    r.onload = function () { if (String(r.result).length <= YE_OGE_RESIM) sonra(String(r.result)); else toast(T("a.yayinEkranlari.gifCokBuyukDaha")); };
    r.readAsDataURL(dosya); return;
  }
  if (dosya && dosya.type === "image/gif") toast(T("a.yayinEkranlari.gifBuyukOlduguIcin"));
  resimAyarla(dosya, { kaynak: kaynak, oran: 1, oranlar: [[1, T("a.ayarPanelleri.kare")], [null, T("a.ayarPanelleri.kendiOrani")]], enFazla: 160, tur: "image/webp", kalite: 0.9, baslik: T("a.yayinEkranlari.ogeSimgesi") }, function (u) {
    if (u.length > YE_OGE_RESIM) return toast(T("a.yayinEkranlari.resimCokBuyukDaha"));
    sonra(u);
  });
}

function bantDuzenle(asil, yeni, sonra) {
  var t = JSON.parse(JSON.stringify(asil));
  var onizleme = ekranOnizleme("bant.html", "bantOnizleme", function () {
    return { bant: Object.assign({}, t, { ogeler: t.ogeler.length ? t.ogeler : [{ id: "a", yazi: "!discord", resim: "" }, { id: "b", yazi: "!clip", resim: "" }] }) };
  });
  var adAlan = yeAdAlani(t, T("a.yayinEkranlari.komutlarSosyal"), onizleme.gonder);

  // Öğeler: yazı + isteğe bağlı simge (GIF olabilir); sıralanır
  var ogeKutu = el("div", { sinif: "liste-maddeler" });
  function ogeleriCiz() {
    ogeKutu.textContent = "";
    if (!t.ogeler.length) { ogeKutu.appendChild(Parca.bos({ simge: "bant", baslik: T("a.yayinEkranlari.henuzOgeYok") })); return; }
    var satirlar = t.ogeler.map(function (o) {
      var sag = [
        Parca.dosyaDugme({ yazi: T("a.yayinEkranlari.simgeSec"), simge: "fotograf", tur: "kucuk", sadeceSimge: true, kabul: "image/*", kutuphane: "gorsel", secince: function (f) { yeOgeResmiSec(f, null, function (u) { o.resim = u; ogeleriCiz(); onizleme.gonder(); }); } }),
        o.resim ? Parca.dugme({ yazi: T("a.obs.simgeyiKaldir"), simge: "kapat", sadeceSimge: true, tur: "kucuk", tikla: function () { o.resim = ""; ogeleriCiz(); onizleme.gonder(); } }) : null,
        Parca.dugme({ yazi: T("a.listeler.yaziyiDuzelt"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () {
          Parca.sor({ baslik: T("a.yayinEkranlari.ogeyiDuzelt"), etiket: T("a.ayarMenusu.yazi"), deger: o.yazi, enFazla: 60, tamam: function (y) { o.yazi = y; ogeleriCiz(); onizleme.gonder(); } });
        } }),
        Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () { t.ogeler.splice(t.ogeler.indexOf(o), 1); ogeleriCiz(); onizleme.gonder(); } })];
      return { id: o.id, oge: Parca.satir({ simge: "bant", resim: o.resim || null, ad: o.yazi || T("a.yayinEkranlari.sadeceSimge"), sag: sag }) };
    });
    ogeKutu.appendChild(Parca.siraListesi({ ogeler: satirlar, etiket: T("a.yayinEkranlari.ogelerinSirasi"), degisince: function (sira) {
      t.ogeler.sort(function (a, b) { return sira.indexOf(a.id) - sira.indexOf(b.id); }); onizleme.gonder();
    } }));
  }
  // Yazı kutusu + "+" (motor: Parca.ekleSirasi; kutuda yazı varken Kaydet onu da ekler)
  var yeniOge = Parca.ekleSirasi({ etiket: T("a.yayinEkranlari.yeniOge"), enFazla: 60, yerTutucu: "!discord", ekleYazi: T("a.yayinEkranlari.ogeyiEkle"),
    bosHata: T("a.listeler.birSeyYaz"), ekle: function (y) {
      if (t.ogeler.length >= 12) return T("a.yayinEkranlari.birBanttaEnFazla");
      t.ogeler.push({ id: yeniId(), yazi: y.slice(0, 60), resim: "" }); ogeleriCiz(); onizleme.gonder();
    } });

  var ogeSure = Parca.kaydirici({ etiket: T("a.yayinEkranlari.herOge"), min: 2, max: 30, deger: t.ogeSure || 5, yazi: function (v) { return T("a.ortak.sn", { sayi: v }); }, degisince: function (v) { t.ogeSure = v; onizleme.gonder(); } });
  ogeSure.classList.toggle("gizli", t.akis !== "sirayla");
  var gorunus = ekranGorunusFormu(t.gorunus, function () { adAlan.adlaBitti(); onizleme.gonder(); });
  ogeleriCiz();
  panelAc(yeni ? T("a.dugmePaneli.yeniBilgiBandi") : T("a.yayinEkranlari.bilgiBandiniDuzenle"), [
    adAlan,
    ekranAltBaslik(T("a.yayinEkranlari.ogeler")),
    ogeKutu,
    yeniOge,
    ekranAltBaslik(T("a.yayinEkranlari.akis")),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.yayinEkranlari.ogeler") }), Parca.secim({ secenekler: [["sirayla", T("a.yayinEkranlari.sirayla")], ["hepsi", T("a.yayinEkranlari.hepsiYanYana")], ["kayan", T("a.yayinEkranlari.kayanSerit")]], deger: t.akis, etiket: T("a.yayinEkranlari.ogeler"),
      degisince: function (v) { t.akis = v; ogeSure.classList.toggle("gizli", v !== "sirayla"); onizleme.gonder(); } })]),
    ogeSure,
    Parca.kaydirici({ etiket: T("a.yayinEkranlari.acikKalma"), min: 0, max: 600, adim: 5, deger: t.gorunSure, yazi: function (v) { return v ? (v >= 60 ? (v % 60 ? T("a.ortak.dkSn", { dk: Math.floor(v / 60), sn: v % 60 }) : T("a.ortak.dk", { sayi: v / 60 })) : T("a.ortak.sn", { sayi: v })) : T("a.yayinEkranlari.kapatanaKadar"); },
      degisince: function (v) { t.gorunSure = v; } }),
    Parca.kaydirici({ etiket: T("a.yayinEkranlari.kendiligindenGoster"), min: 0, max: 120, deger: t.aralik || 0, yazi: function (v) { return v ? T("a.ortak.herDk", { sayi: v }) : T("h.genel.kapali"); }, degisince: function (v) { t.aralik = v; } }),
    ekranAltBaslik(T("a.listeler.yayindaGorunus")),
    onizleme.kutu,
    gorunus,
    yeni ? null : yeObsKarti("bant.html", "bantId", "bant", t, T("a.yayinEkranlari.bant")),
    yeAltDugmeler(asil, yeni, adAlan, "bant", function () {
      t.ad = adAlan.girdi.value.trim().slice(0, 40);
      if (!t.ad) return adAlan.hataGoster(T("a.yayinEkranlari.bandaBirAdVer"));
      yayinEkranKaydet(yeYerine(BANT_TANIM, t), CUBUK_TANIM).then(function () {
        panelKapat(); yayinEkranBolumuCiz();
        kaydedildi(yeni ? T("a.yayinEkranlari.bantEklendiObsE") : T("a.yayinEkranlari.bantKaydedildi"));
        if (sonra) sonra(t);
      }, function () {});
    })
  ]);
}

function cubukDuzenle(asil, yeni, sonra) {
  var t = JSON.parse(JSON.stringify(asil)), kutla = false;
  var sayaclar = typeof SAYIMLAR !== "undefined" ? SAYIMLAR : [];
  function ornekDeger() { var s = sayimBul(t.sayac); return s ? s.deger : Math.round(t.bas + (t.hedef - t.bas) * 0.37); }
  var onizleme = ekranOnizleme("ilerleme.html", "cubukOnizleme", function () { var k = kutla; kutla = false; return { cubuk: t, deger: ornekDeger(), kutla: k }; });
  var adAlan = yeAdAlani(t, T("a.yayinEkranlari.aboneHedefiBagis"), onizleme.gonder);
  var baslik = yeni ? T("a.yayinEkranlari.yeniIlerlemeCubugu") : T("a.yayinEkranlari.ilerlemeCubugunuDuzenle");
  if (!sayaclar.length) {
    // Çubuk bir sayaçtan beslenir: sayaç yoksa önce sayaç. Var olan çubuk (sayacı silinmiş) kendi adıyla açılır, yeni sayaca bağlanır ya da silinir (Z7 13.12 not 22)
    return panelAc(baslik, [Parca.bos({ simge: "kronometre", baslik: T("a.yayinEkranlari.onceBirSayacGerekli"), dugme: { ekleme: true, yazi: T("a.dugmePaneli.yeniSayac"), tikla: function () {
      panelKapat(); sayimDuzenle(yeniSayim(), true, function (s) { cubukDuzenle(yeni ? yeniCubuk() : Object.assign({}, asil, { sayac: s.id }), yeni, sonra); });
    } } }), yeni ? null : el("div", { sinif: "satir kaydet-sira" }, [yeSilDugmesi("cubuk", asil)])]);
  }
  // Sayacı silinmişse seçim boş kalır, kullanıcı var olanlardan seçer
  var sayacYok = !sayimBul(t.sayac);
  if (sayacYok) t.sayac = yeni ? sayaclar[0].id : "";
  var sayac = Parca.alan({ etiket: T("a.dugmePaneli.hangiSayac"), secenekler: (t.sayac ? [] : [["", T("a.yayinEkranlari.sayacSec")]]).concat(sayaclar.map(function (s) { return [s.id, s.ad]; })), deger: t.sayac,
    degisince: function (v) { t.sayac = v; sayac.hataGoster(null); onizleme.gonder(); } });
  var sayiAlan = function (etiket, ad) {
    var a = Parca.alan({ etiket: etiket, tur: "number", deger: t[ad] });
    a.girdi.step = "1";
    a.girdi.addEventListener("input", function () { var n = Math.round(+a.girdi.value); if (a.girdi.value.trim() !== "" && isFinite(n)) { t[ad] = n; onizleme.gonder(); } });
    return a;
  };
  var basAlan = sayiAlan(T("a.sayaclar.baslangic"), "bas"), hedefAlan = sayiAlan(T("a.ayarPanelleri.hedef"), "hedef");
  var kutlamaYazi = Parca.alan({ etiket: T("a.yayinEkranlari.kutlamaYazisi"), deger: t.kutlamaYazi || "", enFazla: 40, degisince: function (v) { t.kutlamaYazi = v; } });
  kutlamaYazi.classList.toggle("gizli", t.kutlama === false);
  var gorunus = ekranGorunusFormu(t.gorunus, function () { adAlan.adlaBitti(); onizleme.gonder(); });
  var ata = function (ad) { return function (v) { t[ad] = v; onizleme.gonder(); }; };
  panelAc(baslik, [
    adAlan,
    sayac,
    el("div", { sinif: "ikili" }, [basAlan, hedefAlan]),
    ekranAltBaslik(T("a.yayinEkranlari.cubuk")),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.yazi") }), Parca.secim({ secenekler: [["sayi", "37/100"], ["yuzde", "%37"], ["ikisi", T("a.yayinEkranlari.ikisi")], ["yok", T("a.bolunmus.yok")]], deger: t.yazi, etiket: T("a.ayarMenusu.yazi"), degisince: ata("yazi") })]),
    ekranRenkSecici(T("a.yayinEkranlari.doluKisim"), t.cubukRenk, ata("cubukRenk")),
    ekranRenkSecici(T("a.yayinEkranlari.bosKisim"), t.yolRenk, ata("yolRenk")),
    Parca.kaydirici({ etiket: T("a.sahneler.kalinlik"), min: 8, max: 80, adim: 2, deger: t.kalinlik, degisince: ata("kalinlik") }),
    Parca.kaydirici({ etiket: T("a.yayinEkranlari.uzunluk"), min: 200, max: 1800, adim: 20, deger: t.genislik, degisince: ata("genislik") }),
    Parca.anahtar({ yazi: T("a.yayinEkranlari.hedefteKutlama"), acik: t.kutlama !== false, degisince: function (a) { t.kutlama = a; kutlamaYazi.classList.toggle("gizli", !a); } }),
    kutlamaYazi,
    Parca.dugme({ yazi: T("a.yayinEkranlari.kutlamayiDene"), simge: "yildiz", tur: "kucuk", tikla: function () { kutla = true; onizleme.gonder(); } }),
    ekranAltBaslik(T("a.listeler.yayindaGorunus")),
    onizleme.kutu,
    gorunus,
    yeni ? null : yeObsKarti("ilerleme.html", "cubukId", "cubuk", t, T("a.yayinEkranlari.cubuk")),
    yeAltDugmeler(asil, yeni, adAlan, "cubuk", function () {
      t.ad = adAlan.girdi.value.trim().slice(0, 40);
      if (!t.ad) return adAlan.hataGoster(T("a.yayinEkranlari.cubugaBirAdVer"));
      if (!sayimBul(t.sayac)) return sayac.hataGoster(T("a.yayinEkranlari.sayacSec"));
      if (!(t.hedef > t.bas)) return hedefAlan.hataGoster(T("a.yayinEkranlari.hedefBaslangictanBuyukOlmali"));
      hedefAlan.hataGoster("");
      yayinEkranKaydet(BANT_TANIM, yeYerine(CUBUK_TANIM, t)).then(function () {
        panelKapat(); yayinEkranBolumuCiz();
        kaydedildi(yeni ? T("a.yayinEkranlari.cubukEklendiObsE") : T("a.yayinEkranlari.cubukKaydedildi"));
        if (sonra) sonra(t);
      }, function () {});
    })
  ]);
}
