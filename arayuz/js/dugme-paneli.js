// yongastream · dugme-paneli.js · Düğme düzenleme penceresi
"use strict";
// OBS'ten gelen bir düğme düzenlenince kütüphanede "Düzenlenmiş OBS düğmeleri" grubuna kopyası konur (OBS grubundaki orijinal aynen kalır)
var OBS_GOREVLERI = ["sahne", "ses", "kaynak", "filtre", "gecis", "kisayol", "sanalKamera", "studyo", "ekranGoruntusu"];
var dugmeIlkHal = null;
function dugmeGorunusu(d) { return JSON.stringify([d.yazi, d.simge, d.resim, d.resimTam, d.yaziGizli, d.renk, d.w, d.h, d.yaziBoyu, d.basiliTut, d.tutSure, d.gecikme, d.gorev, d.parcalar]); }
function obsDuzenlenmisKaydet(d) {
  var ilk = dugmeIlkHal; dugmeIlkHal = null;
  if (!ilk || ilk.id !== d.id || ilk.json === dugmeGorunusu(d)) return;
  if (OBS_GOREVLERI.indexOf((d.gorev || {}).tur) < 0) return;
  var eski = V.kutuphane.filter(function (k) { return k.duzenlenmis && k.kaynak === d.id; })[0];
  var kopya = JSON.parse(JSON.stringify(d)); kopya.id = eski ? eski.id : yeniId(); kopya.duzenlenmis = true; kopya.kaynak = d.id; kopya.kategori = "";
  if (eski) V.kutuphane[V.kutuphane.indexOf(eski)] = kopya; else V.kutuphane.push(kopya);
  kaydet(); if (aktifBolum === "duzen") dzCiz();
  kaydedildi(T("a.dugmePaneli.duzenlenmiseKaydedildi", { ad: d.yazi }));
}
// ust: bölünmüş düğmenin (5b, bolunmus.js) parçası düzenleniyorsa parçanın düğmesi; parça sadece yazı, görev ve görünüş taşır
// Görevin hedefi yoksa (hiç makro / sayaç / yayın listesi / bilgi bandı / tekerlek yok) oraya götüren tek düğme: yenisini açar,
// kaydedilince sonra(yeni) çağrılır. Düğme paneli ve Kütüphane → düğme hazırlama aynı yolu kullanır (Z3-31). Tanımı bilgisayar kurar.
function hedefOlusturDugmesi(hedef, gorevTur, sonra) {
  if (!(baglanti.kimlik && baglanti.kimlik.yerel)) return null;
  var ac = { makro: [T("a.dugmePaneli.yeniMakro"), function () { makroDuzenle({ id: yeniId(), ad: "", adimlar: [] }, true, sonra); }],
    sayac: [T("a.dugmePaneli.yeniSayac"), function () { sayimDuzenle(yeniSayim(), true, sonra); }],
    liste: [T("a.dugmePaneli.yeniYayinListesi"), function () { listeDuzenle(yeniListe(), true, sonra); }],
    bant: [T("a.dugmePaneli.yeniBilgiBandi"), function () { bantDuzenle(yeniBant(), true, sonra); }],
    kontrol: GOREVLER[gorevTur] && [T("a.dugmePaneli.yeniTur", { ad: GOREVLER[gorevTur].ad.toLocaleLowerCase(Dil.aktif()) }), function () { kontrolDuzenle(yeniKontrol(gorevTur), true, sonra); }] }[hedef];
  return ac ? Parca.dugme({ yazi: ac[0], simge: "arti", tikla: ac[1] }) : null;
}
function dugmePaneli(d, gorunusDegisti, ust) {
  var parca = !!ust;
  if (!parca && (!dugmeIlkHal || dugmeIlkHal.id !== d.id)) dugmeIlkHal = { id: d.id, json: dugmeGorunusu(d) };
  var bcP = buCihazDurumu();
  var sutun = bcP ? bcP.duzen.sutun : V.izgara[cihazTuru()].sutun;
  var guncelle = function () { kaydet(); deckCiz(); if (aktifBolum === "duzen") dzCiz(); };
  var altBar = el("div", { sinif: "panel-alt" });
  function sablonaUyuyor() {
    var sb = V.sablonlar.filter(function (x) { return x.id === d.sablon; })[0];
    return sb && sb.renk === d.renk && sb.w === (d.w || 1) && sb.h === (d.h || 1) && sb.yaziBoyu === (d.yaziBoyu || 13);
  }
  function altCiz() {
    altBar.innerHTML = "";
    var bitti = Parca.dugme({ yazi: T("a.dugmePaneli.bitti"), tur: "ana", tikla: function () { if (parca) return dugmePaneli(ust); panelKapat(); seciliTus = null; obsDuzenlenmisKaydet(d); deckCiz(); } });
    if (!parca && gorunusDegisti && !sablonaUyuyor()) {
      altBar.appendChild(el("p", { metin: T("a.dugmePaneli.buDugmeyiYeniSablon") }));
      altBar.appendChild(el("div", { sinif: "satir" }, [
        Parca.dugme({ yazi: T("a.dugmePaneli.hayir"), tikla: function () { gorunusDegisti = false; altCiz(); } }),
        Parca.dugme({ yazi: T("a.dugmePaneli.sablonOlarakEkle"), tur: "ana", tikla: function () {
          adSor(T("a.dugmePaneli.sablonunAdi"), T("a.dugmePaneli.buGorunusRenkBoyut"), T("a.dugmePaneli.sablonuAd", { ad: d.yazi }), function (ad) {
            var sb = { id: yeniId(), ad: ad, renk: d.renk, w: d.w || 1, h: d.h || 1, yaziBoyu: d.yaziBoyu || 13 };
            V.sablonlar.push(sb); d.sablon = sb.id; gorunusDegisti = false; guncelle(); toast(T("a.dugmePaneli.sablonEklendi", { ad: sb.ad })); dugmePaneli(d);
          });
        } })
      ]));
    } else altBar.appendChild(el("div", { sinif: "satir" }, [bitti]));
  }
  var gorunusGuncelle = function () { gorunusDegisti = true; guncelle(); altCiz(); };
  function ayniUyar() {
    var e = ayniIsiYapanlar(d, sayfa().dugmeler.concat(aktifBolum === "duzen" ? dzSayfa().dugmeler : []));
    if (e.length) toast(T("a.dugmePaneli.dikkatAyniIs", { ad: e[0].yazi, gorev: gorevAdi(d) }));
  }

  var yaziAlan = Parca.alan({ etiket: T("a.ayarMenusu.yazi"), deger: d.yazi, enFazla: 24, degisince: function (v) { d.yazi = v; guncelle(); } });

  // Görev
  var gorevAlan = Parca.alan({ etiket: T("a.ayarPanelleri.gorev"), deger: (d.gorev && d.gorev.tur) || "sahne",
    secenekler: gorevSecenekleri(parca ? parcaGorevUygun : null) });
  var gorevSec = gorevAlan.girdi;
  var hedefKutu = el("div");
  function hedefOlusunca(t) { d.gorev = { tur: gorevSec.value, hedef: t.id }; guncelle(); dugmePaneli(d); }
  function hedefCiz() {
    hedefKutu.innerHTML = "";
    var g = GOREVLER[gorevSec.value], liste = [];
    if (!g) return; // bölünmüş düğmenin kendi görevi ("bolunmus") listede yok
    if (gorevSec.value === "coklu" && OBS) { hedefKutu.appendChild(molaAlanlari(d.gorev)); return; }
    if (gorevSec.value === "kurguIsareti" || gorevSec.value === "kesIsareti") { hedefKutu.appendChild(kurguAlanlari(d.gorev)); return; }
    if (!g.hedef) return;
    if (g.hedef === "sahne") liste = (OBS ? OBS.sahneler : []).map(function (s) { return [s, s]; });
    if (g.hedef === "ses") liste = Object.keys(OBS ? OBS.sesler : {}).map(function (s) { return [s, s]; });
    if (g.hedef === "kaynak") liste = Object.keys(OBS ? OBS.kaynaklar : {}).map(function (s) { return [s, s]; });
    if (g.hedef === "sayfa") liste = V.sayfalar.map(function (p) { return [p.id, p.ad]; });
    if (g.hedef === "kisayol") liste = (OBS ? OBS.kisayollar : []).map(function (s) { return [s, s]; });
    if (g.hedef === "filtre") liste = (OBS ? OBS.filtreler : []).map(function (s) { return [s, s]; });
    if (g.hedef === "gecis") liste = (OBS ? OBS.gecisler : []).map(function (s) { return [s, s]; });
    if (g.hedef === "kamera") liste = (V.kameralar || []).map(function (k) { return [k.id, k.ad]; });
    if (g.hedef === "topuz") liste = topuzNumaralari();
    if (g.hedef === "makro") {
      // Makro tanımları sadece bilgisayarda; telefonda düğmenin makrosu değiştirilemez (ve silinmesin diye dokunulmaz)
      if (!(baglanti.kimlik && baglanti.kimlik.yerel)) return;
      liste = MAKROLAR.map(function (m) { return [m.id, m.ad]; });
      if (!liste.length) { hedefKutu.appendChild(hedefOlusturDugmesi("makro", "makro", hedefOlusunca)); return; }
    }
    if (g.hedef === "sayac") {
      // Sayaç listesi (ad + değer) her cihaza gelir; yeni sayaç sadece bilgisayarda tanımlanır
      liste = (typeof SAYIMLAR !== "undefined" ? SAYIMLAR : []).map(function (x) { return [x.id, x.ad]; });
      if (!liste.length && baglanti.kimlik && baglanti.kimlik.yerel) { hedefKutu.appendChild(hedefOlusturDugmesi("sayac", gorevSec.value, hedefOlusunca)); return; }
    }
    if (g.hedef === "liste") {
      // Yayın listeleri (ad + maddeler) her cihaza gelir; yeni liste sadece bilgisayarda tanımlanır
      liste = (typeof LISTELER !== "undefined" ? LISTELER : []).map(function (x) { return [x.id, x.ad]; });
      if (!liste.length && baglanti.kimlik && baglanti.kimlik.yerel) { hedefKutu.appendChild(hedefOlusturDugmesi("liste", gorevSec.value, hedefOlusunca)); return; }
    }
    if (g.hedef === "bant") {
      // Bilgi bantları (ad + açık mı) her cihaza gelir; yeni bant bilgisayarda tanımlanır
      liste = (typeof BANTLAR !== "undefined" ? BANTLAR : []).map(function (x) { return [x.id, x.ad]; });
      if (!liste.length && baglanti.kimlik && baglanti.kimlik.yerel) { hedefKutu.appendChild(hedefOlusturDugmesi("bant", gorevSec.value, hedefOlusunca)); return; }
    }
    if (g.hedef === "kontrol") {
      // Tekerlek / kaydırıcı tanımı da sadece bilgisayarda
      if (!(baglanti.kimlik && baglanti.kimlik.yerel)) return;
      var ktur = gorevSec.value;
      liste = kontrolListesi().filter(function (k) { return k.tur === ktur; }).map(function (k) { return [k.id, k.ad]; });
      if (!liste.length) { hedefKutu.appendChild(hedefOlusturDugmesi("kontrol", ktur, function (k) { d.gorev = { tur: k.tur, hedef: k.id }; d.simge = k.tur; guncelle(); dugmePaneli(d); })); return; }
    }
    // OBS hedefi (OBS bağlı değilken liste boş gelir): kayıtlı hedef silinmez, listede kendi adıyla tek seçenek olarak durur (kütüphanedeki "Düzenle" gibi)
    if ({ sahne: 1, ses: 1, kaynak: 1, kisayol: 1, filtre: 1, gecis: 1 }[g.hedef] && d.gorev.hedef && !liste.some(function (x) { return x[0] === d.gorev.hedef; })) liste.unshift([d.gorev.hedef, d.gorev.hedef]);
    if (!d.gorev.hedef || !liste.some(function (x) { return x[0] === d.gorev.hedef; })) d.gorev.hedef = liste.length ? liste[0][0] : "";
    var etiket = { makro: T("a.dugmePaneli.hangiMakro"), kontrol: T("a.dugmePaneli.hangisi"), sayac: T("a.dugmePaneli.hangiSayac"), liste: T("a.dugmePaneli.hangiListe"), bant: T("a.dugmePaneli.hangiBant"), topuz: T("a.dugmePaneli.hangiTopuz"), sayfa: T("a.dugmePaneli.hangiSayfa") }[g.hedef] ||
      (g.hedef === "kamera" ? (liste.length ? T("a.dugmePaneli.hangiKameraObsKameralarim") : T("a.dugmePaneli.kameraYokOnceObs")) :
        T("a.dugmePaneli.hangiObsten." + ({ sahne: "sahne", ses: "ses", kaynak: "kaynak", kisayol: "kisayol", filtre: "filtre", gecis: "gecis" }[g.hedef] || "oge")));
    hedefKutu.appendChild(Parca.alan({ etiket: etiket, secenekler: liste, deger: d.gorev.hedef, degisince: function (v) { d.gorev.hedef = v; ayniUyar(); guncelle(); } }));
    if (g.hedef === "makro") hedefKutu.appendChild(Parca.dugme({ yazi: T("a.dugmePaneli.makroyuDuzenle"), simge: "kalem", sadeceSimge: true, tikla: function () { var mk = makroBul(d.gorev.hedef); if (mk) makroDuzenle(mk, false, function () { dugmePaneli(d); }); } }));
    if (g.hedef === "kontrol") hedefKutu.appendChild(Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tikla: function () { var kk = kontrolBul(d.gorev.hedef); if (kk) kontrolDuzenle(kk, false, function () { dugmePaneli(d); }); } }));
  }
  gorevSec.onchange = function () {
    d.gorev = { tur: gorevSec.value };
    if (GOREVLER[gorevSec.value].kilit) { d.basiliTut = true; kilitKutu.checked = true; }
    hedefCiz(); ayniUyar(); guncelle();
  };
  hedefCiz();

  var tutSureKutu = Parca.alan({ etiket: T("a.dugmePaneli.neKadarBasiliTutulsun"), secenekler: [[0.5, T("a.dugmePaneli.05Saniye")], [1, T("a.ortak.saniye", { sayi: 1 })], [2, T("a.ortak.saniye", { sayi: 2 })], [3, T("a.ortak.saniye", { sayi: 3 })]], deger: d.tutSure || 1,
    degisince: function (v) { d.tutSure = +v; guncelle(); } });
  tutSureKutu.classList.toggle("gizli", !d.basiliTut);
  var kilitAlan = Parca.anahtar({ yazi: T("a.ayarPanelleri.basiliTutarakCalissin"), acik: !!d.basiliTut, degisince: function (acik) {
    if (!acik && GOREVLER[d.gorev.tur].kilit) { kilitKutu.checked = true; return toast(T("a.dugmePaneli.yayinDugmesiHerZaman")); }
    d.basiliTut = acik; tutSureKutu.classList.toggle("gizli", !d.basiliTut); guncelle();
  } }), kilitKutu = kilitAlan.girdi;

  // Görünüş
  var renkler = Parca.renkSecici({ deger: d.renk, etiket: T("a.ayarMenusu.renk"), degisince: function (r) { d.renk = r; gorunusGuncelle(); } });
  var simgeler = el("div", { sinif: "simgeler" });
  SIMGE_SECIM.forEach(function (ad) {
    simgeler.appendChild(el("button", { type: "button", sinif: ad === d.simge ? "secili" : "", "aria-label": T("a.ortak.simgeAria", { ad: ad }), onclick: function () { // parca-istisna: simge ızgarası (seçili simge halkalı kare)
      d.simge = ad; d.resim = ""; simgeler.querySelectorAll("button").forEach(function (b) { b.classList.remove("secili"); }); this.classList.add("secili"); gorunusGuncelle();
    } }, [simge(ad)]));
  });

  // Kendi resmi (örn. Twitch / YouTube logosu): ortak resim düzenleme penceresinde düğmenin oranında kırpılıp cihazda saklanır (O12)
  function resimPenceresi(dosya, kaynak) {
    var w = Math.min(d.w || 1, 6), h = d.h || 1, oranlar = [[1, T("a.ayarPanelleri.kare")], [null, T("a.ayarPanelleri.kendiOrani")]];
    if (w !== h) oranlar.unshift([w / h, T("a.ayarPanelleri.dugme")]);
    resimAyarla(dosya, { kaynak: kaynak, oran: w / h, oranlar: oranlar, enFazla: Math.min(512, 256 * Math.max(w, h)), hareketliSinir: 300 * 1024 }, function (url) {
      d.resim = url; guncelle(); dugmePaneli(d, true); toast(kaynak ? T("a.dugmePaneli.resimAyarlandi") : T("a.ayarPanelleri.resimEklendi"));
    });
  }
  var programSimgeDugme = typeof programSimgesiDugmesi === "function" ? programSimgesiDugmesi(function (url) {
    d.resim = url; guncelle(); dugmePaneli(d, true); toast(T("a.ayarPanelleri.simgeEklendi"));
  }) : null;
  var resimBolum = el("div", { sinif: "alan" }, [
    Parca.resimSecici({ resim: d.resim, oran: (d.w || 1) / (d.h || 1), yazi: d.resim ? T("a.dugmePaneli.resmiDegistir") : T("a.ayarPanelleri.kendiResminiYukle"), ek: [programSimgeDugme],
      secince: function (f) { resimPenceresi(f, null); },
      ayarlaYazi: T("a.dugmePaneli.resmiAyarla"), ayarla: function () { resimPenceresi(null, d.resim); },
      kaldirYazi: T("a.dugmePaneli.resmiKaldir"), kaldir: function () { d.resim = ""; d.resimTam = false; guncelle(); dugmePaneli(d, true); } }),
    d.resim && !parca ? Parca.anahtar({ yazi: T("a.dugmePaneli.resimDugmeninTamaminiKaplasin"), acik: !!d.resimTam, degisince: function (a) { d.resimTam = a; gorunusGuncelle(); } }) : null,
    Parca.anahtar({ yazi: T("a.dugmePaneli.dugmedeYaziyiGostermeSadece"), acik: !!d.yaziGizli, degisince: function (a) { d.yaziGizli = a; gorunusGuncelle(); } })
  ]);

  // Geri sayım
  var gecikmeAlan = Parca.alan({ etiket: T("a.dugmePaneli.calismadanOnceGeriSayim"), deger: d.gecikme || 0,
    secenekler: [[0, T("a.dugmePaneli.geriSayimYokHemen")], [3, T("a.ortak.geriSay", { sayi: 3 })], [5, T("a.ortak.geriSay", { sayi: 5 })], [10, T("a.ortak.geriSay", { sayi: 10 })]],
    degisince: function (v) { d.gecikme = +v; guncelle(); } });

  // Boyut (kare kare)
  var onz = el("div", { sinif: "boyut-onizleme", "aria-hidden": "true" });
  function onzCiz() { onz.innerHTML = ""; onz.style.setProperty("--sutun", Math.min(sutun, 6)); for (var y = 0; y < 3; y++) for (var x = 0; x < Math.min(sutun, 6); x++) onz.appendChild(el("i", { sinif: x < (d.w || 1) && y < (d.h || 1) ? "dolu" : "" })); }
  onzCiz();
  var boyut = el("div", { sinif: "satir boyut-sira" }, [
    adimSecici(T("a.ayarPanelleri.genislikKare"), Math.min(d.w || 1, sutun), 1, sutun, function (v) { var e = d.w; d.w = v; if (!yerBoyutGuncelle(d)) { d.w = e; return dugmePaneli(d, true); } onzCiz(); gorunusGuncelle(); }),
    adimSecici(T("a.ayarPanelleri.yukseklikKare"), d.h || 1, 1, 3, function (v) { var e = d.h; d.h = v; if (!yerBoyutGuncelle(d)) { d.h = e; return dugmePaneli(d, true); } onzCiz(); gorunusGuncelle(); }),
    el("div", { sinif: "alan" }, [onz])
  ]);
  var yaziBoyu = adimSecici(T("a.ayarPanelleri.yaziBuyuklugu"), d.yaziBoyu || 13, 10, 24, function (v) { d.yaziBoyu = v; gorunusGuncelle(); });

  // Şablon
  var sablonAlan = Parca.alan({ etiket: T("a.ayarPanelleri.sablon"), deger: d.sablon || "", secenekler: [["", T("a.dugmePaneli.sablonSec")]].concat(V.sablonlar.map(function (s) { return [s.id, s.ad + " (" + s.w + "×" + s.h + ")"]; })) });
  var sablonSec = sablonAlan.girdi;
  sablonSec.onchange = function () {
    var s = V.sablonlar.filter(function (x) { return x.id === sablonSec.value; })[0];
    if (!s) return;
    d.sablon = s.id; d.renk = s.renk; d.w = s.w; d.h = s.h; d.yaziBoyu = s.yaziBoyu; guncelle(); dugmePaneli(d);
  };
  var sablonKaydet = Parca.dugme({ yazi: T("a.dugmePaneli.buGorunusuSablonYap"), simge: "kaydet", tikla: function () {
    adSor(T("a.dugmePaneli.sablonunAdi"), T("a.dugmePaneli.buGorunusRenkBoyut"), T("a.ayarPanelleri.sablonNo", { no: V.sablonlar.length + 1 }), function (ad) {
      var s = { id: yeniId(), ad: ad, renk: d.renk, w: d.w || 1, h: d.h || 1, yaziBoyu: d.yaziBoyu || 13 };
      V.sablonlar.push(s); d.sablon = s.id; guncelle(); kaydedildi(T("a.dugmePaneli.sablonKaydedildi")); dugmePaneli(d);
    });
  } });
  var sablonGuncelle = Parca.dugme({ yazi: T("a.dugmePaneli.sablonuBuGorunusleGuncelle"), simge: "kaydet", tikla: function () {
    var s = V.sablonlar.filter(function (x) { return x.id === d.sablon; })[0]; if (!s) return toast(T("a.dugmePaneli.onceBirSablonSec"));
    s.renk = d.renk; s.w = d.w; s.h = d.h; s.yaziBoyu = d.yaziBoyu;
    onayIste(T("a.dugmePaneli.sablonGuncellendi"), T("a.dugmePaneli.buSablonuKullananButun"), T("a.dugmePaneli.hepsiniGuncelle"), function () {
      var n = 0;
      V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (x) { if (x.sablon === s.id) { x.renk = s.renk; x.w = s.w; x.h = s.h; x.yaziBoyu = s.yaziBoyu; n++; } }); });
      guncelle(); toast(T("a.dugmePaneli.sablonVeDugme", { sayi: n }));
    }, true, Object.assign(function () { guncelle(); toast(T("a.dugmePaneli.sadeceSablonGuncellendi")); }, { yazi: T("a.dugmePaneli.sadeceSablon") }));
  } });

  // Sıra ve silme: düğmenin kendi sayfasında (Paneller'den açılınca seçili sayfa telefondaki açık sayfadan farklı olabilir)
  var evSayfa = V.sayfalar.filter(function (p) { return p.dugmeler.indexOf(d) >= 0; })[0] || sayfa();
  var liste = evSayfa.dugmeler;
  function tasi(yon) {
    var i = liste.indexOf(d), j = i + yon; if (j < 0 || j >= liste.length) return;
    liste.splice(i, 1); liste.splice(j, 0, d); guncelle();
  }
  var sira = el("div", {}, [
    el("div", { sinif: "satir" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.oneAl"), simge: "oneAl", sadeceSimge: true, tikla: function () { tasi(-1); } }),
      Parca.dugme({ yazi: T("a.ayarMenusu.arkayaAl"), simge: "arkayaAl", sadeceSimge: true, tikla: function () { tasi(1); } })]),
    el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.dugmePaneli.kopyala"), simge: "kopyala", sadeceSimge: true, tikla: function () {
      var k = parcaKimlikleriYenile(JSON.parse(JSON.stringify(d))); k.id = yeniId(); liste.splice(liste.indexOf(d) + 1, 0, k); seciliTus = k.id; guncelle(); dugmePaneli(k);
    } }),
    Parca.dugme({ yazi: T("a.dugmePaneli.kutuphaneyeKaydet"), simge: "yildiz", tikla: function () {
      var k = parcaKimlikleriYenile(JSON.parse(JSON.stringify(d))); k.id = yeniId(); delete k.sablon; delete k.duzenlenmis; delete k.kaynak; V.kutuphane.push(k); kaydet(); toast(T("a.dugmePaneli.kendiDugmelerimeEklendi", { ad: d.yazi }));
    } })]),
    el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.dugmePaneli.buDugmeyiSil"), simge: "cop", tur: "tehlike", sinif: "tam-genis", tikla: function () { dugmeSil(d, evSayfa); } })])
  ]);

  if (parca) {
    // Bölünmüş düğmenin parçası (5b): yazı, görev, renk, simge/resim; boyut, sıra, çalışma şekli düğmenin kendisinde
    return (function () {
      panelAc(T("a.dugmePaneli.parcayiDuzenle"), [
        yaziAlan,
        gorevAlan, hedefKutu,
        el("div", { sinif: "kart" }, [el("h2", { metin: T("a.dugmePaneli.gorunus") }),
          el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.renk") }), renkler]),
          el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarPanelleri.simge") }), simgeler]), resimBolum]),
        altBar
      ], function () { dugmePaneli(ust); });
      altCiz();
    })();
  }
  var bolunmus = bolunmusMu(d);
  // Paneller'den açılınca (P4, 14.12): eski "Seçili düğme" kartının içi bu pencerede bir bölüm; boyut orada bu cihazın düzenine yazılır
  var yerBolum = typeof dzYerBolumu === "function" ? dzYerBolumu(d) : null;
  panelAc(T("a.dugmePaneli.dugmeyiDuzenle"), [
    yaziAlan,
    bolunmus ? null : gorevAlan, bolunmus ? null : hedefKutu,
    typeof bolunmusKarti === "function" ? bolunmusKarti(d, guncelle) : null,
    yerBolum, // Paneller'de en sık iş (boyut) üstte kalsın
    bolunmus ? null : el("div", { sinif: "kart" }, [el("h2", { metin: T("a.dugmePaneli.calismaSekli") }),
      kilitAlan,
      tutSureKutu,
      gecikmeAlan
      ]),
    el("div", { sinif: "kart" }, [el("h2", { metin: T("a.dugmePaneli.gorunus") }),
      sablonAlan, el("div", { sinif: "satir alt-bosluk" }, [d.sablon ? sablonGuncelle : sablonKaydet]),
      el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.renk") }), renkler]),
      el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarPanelleri.simge") }), simgeler]), resimBolum,
      yerBolum ? null : boyut, yaziBoyu]),
    el("div", { sinif: "kart" }, [el("h2", { metin: T("a.dugmePaneli.siraVeIslemler") }),
      sira]),
    altBar
  ], function () { obsDuzenlenmisKaydet(d); });
  if (yerBolum) seciliTus = d.id; // silinince pencere de kapansın (dugmeSil)
  altCiz();
}
