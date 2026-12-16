// yongastream · kisayollar.js · Kurulu programdan kısayol çekme (sadece bilgisayar)
"use strict";
// =====================================================================
// KISAYOL ÇEKME (MAKRO-PLAN aşama 5)
//   İşlevler → Programlar → programın başlığı → Kısayollar → "Kısayolları çek…" (KD S6a; programlar-bolumu.js): sunucu kurulu ve desteklenen programları
//   listeler (sunucu/kisayollar.js; her program için bir tanıma parçası). Program seçilince işler kategorili gelir; kullanıcı
//   işaretler, "Nereye" seçer (kütüphanede program adlı kategori, yeni makro sayfası ya da var olan bir sayfa).
//   Her iş tek adımlı bir makro olur (bugünkü "tus" işlemi; yeni gönderme yolu yok), isteğe bağlı "sadece bu program öndeyken"
//   (makro.sadeceProgram, aşama 4a ile aynı). Düğme makroya bağlanır: gorev { tur: "makro", hedef: makroId }.
//   Tekerlek/kaydırıcı penceresinde her yönde "Listeden seç…" (kisayolTekSec): artır/azalt çifti öbür yöne de önerilir.
//   Liste ve tuşlar telefona gitmez; sunucu sadece bilgisayardaki sayfaya (ws.yerel) cevap verir.
// =====================================================================
// Her istek numaralıdır; sunucu numarayı cevapta aynen döndürür. Cevap süresinde gelmezse, bağlantı koparsa ya da pencere
// kapanırsa istek düşer: geç gelen cevap hiçbir pencereye gitmez.
var KISAYOL_SURE = 15000; // kurulu programlar ve simgeleri yavaş bilgisayarda birkaç saniye sürebilir
var kisayolSira = 0, kisayolBekleyen = {}; // istek numarası → { tip, fn, z }
// fn(cevap) ya da fn(null, hata, sureDoldu). Döner: isteği düşüren işlev.
function kisayolIste(m, fn) {
  var no = ++kisayolSira;
  m.istek = no;
  if (!baglanti.gonder(m)) { fn(null, T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return function () {}; }
  kisayolBekleyen[no] = { tip: m.tip, fn: fn, z: setTimeout(function () { kisayolBitir(no, null, "", true); }, KISAYOL_SURE) };
  return function () { var b = kisayolBekleyen[no]; if (b) { clearTimeout(b.z); delete kisayolBekleyen[no]; } };
}
function kisayolBitir(no, m, hata, sureDoldu) {
  var b = kisayolBekleyen[no]; if (!b) return;
  clearTimeout(b.z); delete kisayolBekleyen[no];
  b.fn(m, hata, sureDoldu);
}
["kisayolProgramlari", "kisayolListesi"].forEach(function (t) {
  baglanti.on(t, function (m) { var b = kisayolBekleyen[m.istek]; if (b && b.tip === t) kisayolBitir(m.istek, m); });
});
baglanti.on("kisayolHata", function (m) { kisayolBitir(m.istek, null, m.hata || ""); });
baglanti.on("sunucu", function (bagli) {
  if (!bagli) Object.keys(kisayolBekleyen).forEach(function (no) { kisayolBitir(no, null, T("a.baglanti.bilgisayardakiSunucuylaBaglantiK")); });
});

// ---- Program seçme penceresi: kurulu programlar → seçilen programın kısayolları; sonra(p, l) liste gelince ----
// exe (isteğe bağlı; İşlevler → Programlar'da programın başlığından): listede o program tekse seçilmiş gibi doğrudan kısayolları okunur,
// birkaç kurulumu varsa (sürüm sürüm) liste sadece onları gösterir; listede yoksa bütün liste gelir.
function kisayolProgramSec(baslik, sonra, exe) {
  var secExe = String(exe || "").toLowerCase();
  if (!baglanti.kimlik || !baglanti.kimlik.yerel) { toast(T("a.kisayollar.kisayolCekmeSadeceBilgisayardan")); return; }
  var liste = el("div", { sinif: "ks-liste" }), birak = function () {};
  var perde = Parca.pencere({ baslik: baslik, genis: true, sinif: "ks-pencere", icerik: [liste], kapaninca: function () { birak(); },
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec"), tikla: function () { birak(); } }] });
  function bekle(yazi) { liste.textContent = ""; liste.appendChild(Parca.yukleniyor(2, yazi)); }
  function okunamadi(yazi, tekrar) {
    liste.textContent = "";
    liste.appendChild(Parca.bos({ simge: "uyari", baslik: yazi, dugme: { yazi: T("a.kisayollar.yenidenDene"), tikla: tekrar } }));
  }
  // O14: bütün kurulu programlar ve oyunlar (sunucu kendisi tarar). Arama kutusu; yardımcı programlar kapalı "Diğer"de.
  var hepsi = [], arama = "";
  var araKutu = Parca.alan({ etiket: T("a.kisayollar.ara"), etiketGizli: true, tur: "search", yerTutucu: T("a.kisayollar.ara"), enFazla: 60, degisince: function (v) { arama = v; ciz(); } });
  var ust = el("div", { sinif: "satir ks-ust" }, [araKutu, Parca.dugme({ yazi: T("a.kisayollar.yenidenTara"), simge: "tekrar", sadeceSimge: true, tikla: function () { programlar(true); } })]);
  liste.before(ust);
  function satirYap(p) {
    var alt = p.surum ? T("a.kisayollar.surum", { surum: p.surum }) : "";
    return Parca.satir({ resim: p.simge || "", simge: p.simge ? "" : (p.oyun ? "oyun" : "klavye"), ad: p.ad, alt: alt,
      sag: p.oyun ? Parca.rozet(T("a.baglanti.oyun"), "sim") : null, tikla: function () { kisayollar(p); } });
  }
  function ciz() {
    liste.textContent = "";
    var a = arama.trim().toLocaleLowerCase(Dil.aktif());
    var uyan = hepsi.filter(function (p) { return !a || p.ad.toLocaleLowerCase(Dil.aktif()).indexOf(a) >= 0; });
    var asil = uyan.filter(function (p) { return !p.yardimci; }), diger = uyan.filter(function (p) { return p.yardimci; });
    if (!uyan.length) { liste.appendChild(Parca.bos({ simge: "klavye", baslik: a ? T("a.kisayollar.buAdlaProgramYok") : T("a.kisayollar.kuruluProgramBulunamadi") })); return; }
    asil.forEach(function (p) { liste.appendChild(satirYap(p)); });
    if (diger.length) liste.appendChild(Parca.acilir({ ad: T("a.ekranlar.diger"), alt: diger.length + " program", acik: !!a && !asil.length,
      icerik: function () { return diger.map(satirYap); } }));
  }
  // Bağlantı istek sürerken koptuysa pencere beklemede kalır, bağlantı gelince aynı istek yeniden sorulur (Z9 A Ek: tarama bitince
  // pencere kapanıyor / boş kalıyordu). Pencere kapanınca bekleme biter.
  function baglaninca(fn) {
    var z = setInterval(function () {
      if (!document.contains(perde)) return clearInterval(z);
      if (baglanti.kimlik) { clearInterval(z); fn(); }
    }, 500);
    birak = function () { clearInterval(z); };
  }
  function programlar(yenile) {
    ust.hidden = true;
    bekle(T("a.kisayollar.programlarTaraniyor"));
    birak = kisayolIste({ tip: "kisayolProgramlari", yenile: yenile === true }, function (m, hata) {
      if (!m && !baglanti.kimlik) return baglaninca(function () { programlar(false); });
      if (!m) return okunamadi(hata || T("a.kisayollar.kuruluProgramlarOkunamadi"), programlar);
      hepsi = m.liste || [];
      var uyan = secExe ? hepsi.filter(function (p) { return String(p.exe || "").toLowerCase() === secExe; }) : []; secExe = "";
      if (uyan.length === 1) return kisayollar(uyan[0]);
      if (uyan.length) hepsi = uyan;
      ust.hidden = false; ciz();
    });
  }
  // Süre dolduysa aynı program yeniden sorulur; sunucu hata verdiyse (program kaldırılmış olabilir) program listesine dönülür
  function kisayollar(p) {
    ust.hidden = true;
    bekle(T("a.kisayollar.kisayollarOkunuyor"));
    birak = kisayolIste({ tip: "kisayolListesi", id: p.id }, function (l, hata, sureDoldu) {
      if (!l) { ust.hidden = true; return okunamadi(hata || T("a.kisayollar.kisayollarOkunamadi"), sureDoldu ? function () { kisayollar(p); } : programlar); }
      perde.kapat(); sonra(p, l);
    });
  }
  programlar();
}
// Liste başındaki durum rozetleri: özel okuyuculu programda kullanıcının kendi ayarı; her programda kaynak başına sayı
// (programın dosyalarından, menüsünden, ortak kısayollar)
function kisayolDurumu(l) {
  var r = [], n = l.sayilar || {};
  if (l.ozel) {
    if (l.kullanici === "okundu") r.push(Parca.rozet(l.degisen ? T("a.kisayollar.degistirdiginOkundu", { sayi: l.degisen }) : T("a.kisayollar.kendiKisayolAyarinOkundu"), "iyi", true));
    else if (l.kullanici === "okunamadi") r.push(Parca.rozet(T("a.kisayollar.kendiKisayolAyarinOkunamadi"), "kotu", true));
    else r.push(Parca.rozet(T("a.kisayollar.standartKisayollar"), "sim", true));
  }
  if (n.program) r.push(Parca.rozet(T("a.kisayollar.programdanSayi", { sayi: n.program }), "iyi", true));
  if (n.menu) r.push(Parca.rozet(T("a.kisayollar.menudenSayi", { sayi: n.menu }), "iyi", true));
  if (n.ortak) r.push(Parca.rozet(T("a.kisayollar.ortakSayi", { sayi: n.ortak }), "sim", true));
  return el("div", { sinif: "satir ks-durum" }, r);
}
var KISAYOL_KAYNAK = { menu: T("a.kisayollar.menuden"), ortak: "ortak" };
function kisayolAlt(is) { return (is.etiket || T("a.kisayollar.kisayoluYok")) + (is.degisti ? " · " + T("a.kisayollar.degistirdigin") : "") + (KISAYOL_KAYNAK[is.kaynak] ? " · " + KISAYOL_KAYNAK[is.kaynak] : ""); }

// ---- "Kısayolları çek…": çoklu seçim, düğme olarak ekleme (kisayolProgramSec'in sonrası; programlar-bolumu.js) ----
function kisayolSecimPenceresi(p, l) {
  var secili = {}, sayac = null, ekleDugme = null;
  function say() { return Object.keys(secili).length; }
  // Seçim yokken Ekle sönük ama basılabilir: basınca ve pencerede altta nedeni yazar (Z9 A3)
  var sebep = el("p", { sinif: "ks-sebep", metin: T("a.kisayollar.onceIsSec") });
  function guncelle() { var n = say(); ekleDugme.textContent = n ? T("a.kisayollar.dugmeEkleSayi", { sayi: n }) : T("a.ekranlar.ekle"); Parca.sonukYap(ekleDugme, n ? "" : T("a.kisayollar.onceIsSec")); sebep.hidden = !!n; }
  var gruplar = l.kategoriler.map(function (k) {
    var kutular = [];
    var alt = function () { var n = k.isler.filter(function (is) { return secili[is.id]; }).length; return T("a.kisayollar.isSayisi", { sayi: k.isler.length }) + (n ? " · " + T("a.kisayollar.seciliSayi", { sayi: n }) : ""); };
    var acilir = null;
    function kutuAyarla(is, kutu, deger) { kutu.girdi.checked = deger; if (deger) secili[is.id] = is; else delete secili[is.id]; }
    // "Hepsi": kategorinin seçilebilir işlerinin hepsi seçiliyken motorun seçili hâlinde (Z9 A4)
    function yenile() {
      acilir.bas.querySelector(".p-satir-ad .bilgi").textContent = alt(); guncelle();
      var sec = k.isler.filter(function (is) { return is.kodlar.length; }), tam = sec.length > 0 && sec.every(function (is) { return secili[is.id]; });
      hepsi.classList.toggle("hap-secili", tam); hepsi.setAttribute("aria-pressed", String(tam));
    }
    var hepsi = Parca.dugme({ yazi: T("h.hata.hepsi"), tur: "kucuk", tikla: function () {
      var bos = k.isler.some(function (is) { return is.kodlar.length && !secili[is.id]; });
      k.isler.forEach(function (is) { if (!is.kodlar.length) return; if (bos) secili[is.id] = is; else delete secili[is.id]; });
      kutular.forEach(function (x) { x[1].girdi.checked = !!secili[x[0].id]; });
      yenile();
    } });
    hepsi.setAttribute("aria-pressed", "false");
    acilir = Parca.acilir({ ad: k.ad, alt: alt(), sag: hepsi, icerik: function () {
      return k.isler.map(function (is) {
        var kutu = Parca.onayKutusu({ etiket: is.ad, isaretli: !!secili[is.id], devreDisi: !is.kodlar.length, degisince: function (d) { kutuAyarla(is, kutu, d); yenile(); } });
        kutular.push([is, kutu]);
        return Parca.satir({ simge: is.simge, ad: is.ad, alt: kisayolAlt(is), soluk: !is.kodlar.length, sag: kutu,
          tikla: is.kodlar.length ? function () { kutuAyarla(is, kutu, !kutu.girdi.checked); yenile(); } : null });
      });
    } });
    return acilir;
  });
  var sayfalar = V.sayfalar.map(function (s) { return ["s:" + s.id, T("a.kisayollar.sayfaAd", { ad: s.ad })]; });
  var nereye = Parca.alan({ etiket: T("a.ayarPanelleri.nereye"), secenekler: [["kutuphane", T("a.kisayollar.kutuphaneOk", { ad: l.kisaAd })], ["yeni", T("a.kisayollar.yeniMakroSayfasi", { ad: l.kisaAd })]].concat(sayfalar) });
  var sadece = Parca.onayKutusu({ yazi: T("a.kisayollar.sadeceOndeyken", { ad: l.kisaAd }), isaretli: true });
  // Düğmenin resmi (kullanıcının içeriği, sonra değiştirilebilir): işin simgesi, programın ikonu ya da sadece yazı
  var resimSec = Parca.alan({ etiket: T("a.kisayollar.dugmeResmi"), deger: "simge", secenekler: [["simge", T("a.kisayollar.isinSimgesiYoksaProgram")]]
    .concat(l.simgeBuyuk ? [["program", T("a.kisayollar.programIkonu")]] : []).concat([["yazi", T("a.kisayollar.sadeceYazi")]]) });
  ekleDugme = Parca.dugme({ yazi: T("a.ekranlar.ekle"), tur: "ana", tikla: function () {
    var isler = []; l.kategoriler.forEach(function (k) { k.isler.forEach(function (is) { if (secili[is.id]) isler.push(is); }); });
    kisayolDugmeleriEkle(l, isler, nereye.girdi.value, sadece.girdi.checked, function () { perde.kapat(); }, resimSec.girdi.value);
  } });
  var perde = Parca.pencere({ baslik: l.ad + (l.surum ? " · " + l.surum : ""), genis: true, sinif: "ks-pencere", disariKapat: false,
    icerik: [kisayolDurumu(l), el("div", { sinif: "ks-liste" }, gruplar), nereye, resimSec, sadece, sebep],
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }, ekleDugme] });
  guncelle();
}

// Seçilen işleri makro + düğme yapar. Aynı işi yapan makro (aynı ad, aynı tuşlar, aynı program şartı) zaten varsa o kullanılır.
function kisayolMakrosu(is, exe) {
  var kodlar = is.kodlar.join("+");
  return MAKROLAR.filter(function (m) {
    return m.ad === is.ad.slice(0, 40) && (m.sadeceProgram || "") === exe && m.adimlar.length === 1 && m.adimlar[0].tur === "tus" && (m.adimlar[0].kodlar || []).join("+") === kodlar;
  })[0] || null;
}
function kisayolDugmeleriEkle(l, isler, nereye, sadece, bitti, resimTuru) {
  if (!isler.length) return;
  var exe = sadece ? l.exe : "", liste = MAKROLAR.slice(), eslesen = {};
  isler.forEach(function (is) {
    var m = kisayolMakrosu(is, exe);
    if (!m) { m = { id: yeniId(), ad: is.ad.slice(0, 40), adimlar: [{ tur: "tus", kodlar: is.kodlar.slice(), etiket: is.etiket }], sadeceProgram: exe }; liste.push(m); }
    eslesen[is.id] = m;
  });
  if (liste.length > 300) return toast(T("a.kisayollar.enFazla300", { sayi: liste.length - 300 }));
  makrolariGonder(liste, function (hata) {
    if (hata) return;
    MAKROLAR = liste;
    // Düğme rengi kullanıcının içeriği: kategoriye göre hazır renk listesinden (sonra değiştirilebilir)
    var renk = {}; l.kategoriler.forEach(function (k, i) { renk[k.ad] = RENKLER[i % (RENKLER.length - 1)]; });
    var katAdi = {}; l.kategoriler.forEach(function (k) { k.isler.forEach(function (is) { katAdi[is.id] = k.ad; }); });
    var ikon = l.simgeBuyuk || "";
    var yap = function (is) {
      var simge = is.simge || "", resim = "";
      if (resimTuru === "program" && ikon) { simge = ""; resim = ikon; }
      else if (resimTuru === "yazi") simge = "";
      else if (!simge) resim = ikon;
      return { id: yeniId(), yazi: is.ad.slice(0, 24), simge: simge, resim: resim, renk: renk[katAdi[is.id]], w: 1, h: 1, yaziBoyu: 13,
        gorev: { tur: "makro", hedef: eslesen[is.id].id } };
    };
    var eklenen = 0, vardi = 0, yer = "";
    if (nereye === "kutuphane") {
      var kt = V.kategoriler.filter(function (x) { return x.ad === l.kisaAd; })[0];
      if (!kt) { kt = { id: yeniId(), ad: l.kisaAd }; V.kategoriler.push(kt); }
      isler.forEach(function (is) {
        if (V.kutuphane.some(function (x) { return x.gorev && x.gorev.tur === "makro" && x.gorev.hedef === eslesen[is.id].id; })) { vardi++; return; }
        var d = yap(is); d.kategori = kt.id; V.kutuphane.push(d); eklenen++;
      });
      yer = T("a.kisayollar.kutuphanedeYer", { ad: kt.ad });
    } else {
      var sayfa = null;
      if (nereye === "yeni") {
        if (typeof sayfaRenkleriniSabitle === "function") sayfaRenkleriniSabitle();
        sayfa = { id: yeniId(), ad: l.kisaAd.slice(0, 20), dugmeler: [], tur: "makro" };
        if (typeof bosSayfaRengi === "function") sayfa.renk = bosSayfaRengi();
        V.sayfalar.push(sayfa);
      } else sayfa = V.sayfalar.filter(function (s) { return "s:" + s.id === nereye; })[0];
      if (!sayfa) return toast(T("a.kisayollar.sayfaBulunamadi"));
      isler.forEach(function (is) {
        if (sayfa.dugmeler.some(function (d) { return d.gorev && d.gorev.tur === "makro" && d.gorev.hedef === eslesen[is.id].id; })) { vardi++; return; }
        sayfa.dugmeler.push(yap(is)); eklenen++;
      });
      if (aktifBolum === "duzen" && typeof dz !== "undefined") dz.sayfaId = sayfa.id;
      yer = T("a.kisayollar.sayfasindaYer", { ad: sayfa.ad });
    }
    kaydet(); makroYenidenCiz(); if (typeof kutuphaneAyarCiz === "function" && $("ayarKutuphane")) kutuphaneAyarCiz();
    if (aktifBolum === "duzen") dzCiz(); else deckCiz();
    kayitEkle("bilgi", "Kısayol çekildi: " + l.ad, eklenen + " düğme" + (vardi ? ", " + vardi + " zaten vardı" : ""));
    toast(eklenen ? T("a.kisayollar.dugmeYerde", { sayi: eklenen, yer: yer }) + (vardi ? " (" + T("a.ayarPanelleri.zatenVardi", { sayi: vardi }) + ")" : "") : T("a.kisayollar.hepsiZaten", { yer: yer }));
    bitti();
  });
}

// ---- Tekerlek / kaydırıcı: bir yön için listeden tek iş seçme ----
// sonra(is, cift): cift = aynı çiftin öbür yönü (artır ↔ azalt) ve çiftin adı ({ is, ad }) ya da null
function kisayolTekSec(sonra) {
  kisayolProgramSec(T("a.kisayollar.listedenSec"), function (p, l) {
    var butun = []; l.kategoriler.forEach(function (k) { butun = butun.concat(k.isler); });
    var perde = null;
    var gruplar = l.kategoriler.map(function (k) {
      return Parca.acilir({ ad: k.ad, alt: T("a.kisayollar.isSayisi", { sayi: k.isler.length }), icerik: function () {
        return k.isler.map(function (is) {
          var cift = is.cift ? butun.filter(function (x) { return x.cift === is.cift && x.id !== is.id && x.kodlar.length; })[0] : null;
          return Parca.satir({ simge: is.simge, ad: is.ad, alt: kisayolAlt(is) + (cift ? " · " + T("a.kisayollar.cifti", { ad: cift.ad }) : ""), soluk: !is.kodlar.length,
            sag: cift ? Parca.rozet(T("a.kisayollar.cift"), "sim") : null,
            tikla: is.kodlar.length ? function () { perde.kapat(); sonra(is, cift ? { is: cift, ad: l.ciftler[is.cift] || "", programAd: l.kisaAd } : null); } : null });
        });
      } });
    });
    perde = Parca.pencere({ baslik: l.ad, genis: true, sinif: "ks-pencere", icerik: [kisayolDurumu(l), el("div", { sinif: "ks-liste" }, gruplar)], dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }] });
  });
}

