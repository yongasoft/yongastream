// yongastream · ayar-panelleri.js · Izgara, şablon, OBS'ten çek, kütüphane ve sayfa pencereleri
"use strict";
function izgaraKontrolleri(yenile) {
  var tur = cihazTuru(), ay = V.izgara[tur];
  var uygula = function () { kaydet(); deckCiz(); yaz(); if (yenile) yenile(); };
  var bilgiK = el("p", { sinif: "bilgi" });
  // Kare boyu kendiliğinden (sütun + boşluk + ekran; Z7 not 29); sütun sayısı bu ekranda dokunulabilecek kadarla sınırlı
  function yaz() { bilgiK.textContent = sonKare ? T("a.ayarPanelleri.kenarOtomatik", { px: sonKare }) : ""; }
  var enCok = Math.max(Math.min(ay.sutun, SUTUN_EN_COK), sutunSiniri(alanHesapla(innerWidth, innerHeight, false).w, ay.bosluk || 10));
  yaz();
  return [
    el("p", { sinif: "bilgi", metin: T("a.ayarPanelleri.buCihazTur", { tur: TUR_AD[tur] }) }),
    adimSecici(T("a.ayarPanelleri.sutunSayisi"), ay.sutun, SUTUN_EN_AZ, enCok, function (v) { ay.sutun = v; uygula(); }),
    adimSecici(T("a.ayarPanelleri.dugmelerArasiBoslukPx"), ay.bosluk || 10, 2, 24, function (v) { ay.bosluk = v; uygula(); }, 2),
    bilgiK
  ];
}

function sablonYonetimi() {
  var k = $("ayarSablon"); k.innerHTML = "";
  V.sablonlar.forEach(function (sb) {
    var kullanan = 0; V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (x) { if (x.sablon === sb.id) kullanan++; }); });
    k.appendChild(Parca.satir({ renk: sb.renk, ad: sb.ad, alt: T("a.ayarPanelleri.sablonOzet", { olcu: sb.w + "×" + sb.h, yazi: sb.yaziBoyu, sayi: kullanan }),
      sag: Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tikla: function () { sablonPaneli(sb); } }) }));
  });
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ayarPanelleri.yeniSablon"), simge: "cerceve", ekleme: true, tikla: function () {
    var sb = { id: yeniId(), ad: T("a.ayarPanelleri.sablonNo", { no: V.sablonlar.length + 1 }), renk: Parca.palet.renk("kursun"), w: 1, h: 1, yaziBoyu: 13 };
    V.sablonlar.push(sb); kaydet(); sablonYonetimi(); sablonPaneli(sb);
  } })]));
}
function sablonPaneli(sb) {
  var yenile = function () { kaydet(); sablonYonetimi(); };
  var renkler = Parca.renkSecici({ deger: sb.renk, etiket: T("a.ayarMenusu.renk"), degisince: function (r) { sb.renk = r; yenile(); } });
  panelAc(T("a.ayarPanelleri.sablonuDuzenle"), [
    Parca.alan({ etiket: T("a.ayarPanelleri.sablonAdi"), deger: sb.ad, enFazla: 30, degisince: function (v) { sb.ad = v || T("a.ayarPanelleri.sablon"); yenile(); } }),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.renk") }), renkler]),
    el("div", { sinif: "ikili" }, [
      adimSecici(T("a.ayarPanelleri.genislikKare"), sb.w, 1, 6, function (v) { sb.w = v; yenile(); }),
      adimSecici(T("a.ayarPanelleri.yukseklikKare"), sb.h, 1, 3, function (v) { sb.h = v; yenile(); })]),
    adimSecici(T("a.ayarPanelleri.yaziBuyuklugu"), sb.yaziBoyu, 10, 24, function (v) { sb.yaziBoyu = v; yenile(); }),
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarPanelleri.kullananDugmelereUygula"), tur: "ana", tikla: function () {
        var n = 0; V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (x) { if (x.sablon === sb.id) { x.renk = sb.renk; x.w = sb.w; x.h = sb.h; x.yaziBoyu = sb.yaziBoyu; n++; } }); });
        kaydet(); toast(T("a.ayarPanelleri.dugmeGuncellendi", { sayi: n }));
      } }),
      Parca.dugme({ yazi: T("a.ayarPanelleri.sablonuSil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
        onayIste(T("a.ayarPanelleri.sablonuSil"), T("a.ayarPanelleri.sablonSilMetin", { ad: sb.ad }), T("a.ayarPanelleri.sil"), function () {
          V.sablonlar.splice(V.sablonlar.indexOf(sb), 1);
          V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (x) { if (x.sablon === sb.id) x.sablon = ""; }); });
          panelKapat(); yenile();
        });
      } })])
  ]);
}
// Ortak ayar kaydı bilgisayara ulaşınca (ayarlarKaydedildi) ya da en geç 6 sn sonra biten söz; kayıt yola çıkmıyorsa (örnek veri,
// "Cihazı dene", bağlantı yok) hemen. Süren işin düğmesinde dönen işaret için (Parca.mesgul).
var kayitBekleyenler = [];
baglanti.on("ayarlarKaydedildi", function () { var l = kayitBekleyenler; kayitBekleyenler = []; l.forEach(function (f) { f(); }); });
function kayitBekle() {
  return new Promise(function (coz) {
    if (!GERCEK_MOD || !sunucuAyarHazir || DENEME || !baglanti.sunucuBagli) return coz();
    var z = setTimeout(coz, 6000);
    kayitBekleyenler.push(function () { clearTimeout(z); coz(); });
  });
}
function obsCekPaneli() {
  if (!OBS || baglantiDurum !== "bagli") return toast(T("a.ayarPanelleri.onceObsEBaglan"));
  var gruplar = [[T("sunucu.bolum.sahneler"), T("sunucu.bolum.sahneler")], [T("a.ayarMenusu.ses"), T("a.ayarPanelleri.sesKaynaklari")], [T("a.ayarMenusu.kaynaklar"), T("a.ayarPanelleri.gorselKaynaklarGosterGizle")], [T("a.ayarPanelleri.filtreler"), T("a.ayarPanelleri.filtreler")], [T("a.ayarPanelleri.gecisler"), T("a.ayarPanelleri.gecisEfektleri")]];
  var secim = {}; gruplar.forEach(function (g) { secim[g[0]] = true; });
  var kutular = gruplar.map(function (g) { return Parca.onayKutusu({ yazi: g[1], isaretli: true, degisince: function (a) { secim[g[0]] = a; } }); });
  var modAlan = Parca.alan({ etiket: T("a.ayarPanelleri.nereye"), secenekler: [["yeni", T("a.ayarPanelleri.herGrupIcinYeni")], ["mevcut", T("a.ayarPanelleri.suAnkiSayfalaraEkle")]] }), mod = modAlan.girdi;
  var toplam = 0; V.sayfalar.forEach(function (p) { toplam += p.dugmeler.length; });
  var yokSay = obsteYokDugmeler().length;
  var yokKaldirK = Parca.onayKutusu({ yazi: T("a.ayarPanelleri.olmayanlariKaldir", { sayi: yokSay }), isaretli: yokSay > 0 }), yokKaldir = yokKaldirK.girdi;
  var sifirlaK = Parca.onayKutusu({ yazi: T("a.ayarPanelleri.sayfalariSifirlaButunSayfalari"), isaretli: toplam === 0 }), sifirla = sifirlaK.girdi;
  panelAc(T("a.ayarPanelleri.obsTenCek"), [
    el("div", { sinif: "kart" }, [el("h2", { metin: T("a.ayarPanelleri.nelerCekilsin") })].concat(kutular)),
    modAlan,
    yokKaldirK,
    sifirlaK,
    el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ayarPanelleri.cekVeDiz"), tur: "ana", sinif: "tam-genis", tikla: function () {
      var cekDugme = this;
      if (sifirla.checked) {
        V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (d) { yerleriTemizle(d.id); }); });
        V.sayfalar = mod.value === "yeni" ? [] : [{ id: yeniId(), ad: "Panel", dugmeler: [] }];
      } else if (yokKaldir.checked) {
        obsteYokDugmeler().forEach(function (x) { var i = x[0].dugmeler.indexOf(x[1]); if (i >= 0) x[0].dugmeler.splice(i, 1); yerleriTemizle(x[1].id); });
      }
      var eklenen = 0, atlanan = 0, butun = []; V.sayfalar.forEach(function (p) { butun = butun.concat(p.dugmeler); });
      kutuphane(true).forEach(function (gr) {
        if (!secim[gr.ad]) return;
        var hedefSayfa = null;
        gr.liste.forEach(function (k) {
          if (ayniIsiYapanlar(k, butun).length) { atlanan++; return; }
          if (!hedefSayfa) {
            if (mod.value === "yeni") { hedefSayfa = { id: yeniId(), ad: gr.ad.slice(0, 20), dugmeler: [] }; V.sayfalar.push(hedefSayfa); }
            else hedefSayfa = sayfa();
          }
          var d = kutuphanedenDugme(k); hedefSayfa.dugmeler.push(d); butun.push(d); eklenen++;
        });
      });
      if (!V.sayfalar.length) V.sayfalar.push({ id: yeniId(), ad: "Panel", dugmeler: [] });
      if (!V.sayfalar.some(function (p) { return p.id === aktifSayfa; })) aktifSayfa = V.sayfalar[0].id;
      if (dz.sayfaId && !V.sayfalar.some(function (p) { return p.id === dz.sayfaId; })) dz.sayfaId = "";
      kaydet(); deckCiz(); if (aktifBolum === "duzen") dzCiz();
      kayitEkle("bilgi", T("a.ayarPanelleri.obsTenCekildi"), eklenen + " yeni düğme, " + atlanan + " zaten vardı");
      // Kayıt bilgisayara ulaşana kadar düğmede dönen işaret (C kartı), sonra pencere kapanır
      Parca.mesgul(cekDugme, kayitBekle()).then(function () {
        panelKapat();
        toast(eklenen ? T("a.ayarPanelleri.dugmeEklendi", { sayi: eklenen }) + (atlanan ? ", " + T("a.ayarPanelleri.zatenVardi", { sayi: atlanan }) : "") : T("a.ayarPanelleri.yeniBirSeyYok", { sayi: atlanan }));
      });
    } })])
  ]);
}
function kategorilerCiz() {
  var k = $("ayarKategoriler"); k.innerHTML = "";
  V.kategoriler.forEach(function (kt, i) {
    var n = V.kutuphane.filter(function (x) { return x.kategori === kt.id; }).length;
    k.appendChild(Parca.satir({ on: kokenEtiket("benim"), ad: kt.ad, alt: T("a.ayarPanelleri.dugmeSayisi", { sayi: n }), sag: [
      Parca.dugme({ yazi: T("a.ayarPanelleri.yukariAl"), simge: "yukari", sadeceSimge: true, tur: "kucuk", devreDisi: i === 0, tikla: function () { V.kategoriler.splice(i, 1); V.kategoriler.splice(i - 1, 0, kt); kaydet(); kategorilerCiz(); } }),
      Parca.dugme({ yazi: T("a.ayarPanelleri.adiniDegistir"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { adSor(T("a.ayarPanelleri.kategorininAdi"), "", kt.ad, function (a) { kt.ad = a; kaydet(); kategorilerCiz(); kutuphaneAyarCiz(); }, 24); } }),
      Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "tehlike", tikla: function () {
        onayIste(T("a.ayarPanelleri.kategoriyiSil"), T("a.ayarPanelleri.kategoriSilMetin", { ad: kt.ad, sayi: n }), T("a.ayarPanelleri.sil"), function () {
          V.kategoriler.splice(V.kategoriler.indexOf(kt), 1); V.kutuphane.forEach(function (x) { if (x.kategori === kt.id) x.kategori = ""; }); kaydet(); kategorilerCiz(); kutuphaneAyarCiz();
        });
      } })] }));
  });
  k.appendChild(el("div", { sinif: "satir kt-islemler" }, [Parca.dugme({ yazi: T("a.ayarPanelleri.kategoriEkle"), simge: "klasor", ekleme: true, tikla: function () {
    adSor(T("a.ayarPanelleri.yeniKategori"), T("a.ayarPanelleri.ornekEfektlerSponsorPodcast"), "", function (a) {
      V.kategoriler.push({ id: yeniId(), ad: a }); kaydet(); kategorilerCiz(); toast(T("a.ayarPanelleri.kategoriEklendi"));
    }, 24);
  } })]));
}
// ---- Kütüphane → Kendi düğmelerim (Z7 13.12 not 8): Makrolar listesiyle aynı düzen (silDuzeni, makro-listesi.js): programa göre öbek,
// satırda sil, öbeği sil, Seç → seçilenleri / hepsini sil, makrosu silinmiş düğmeler için "Sahipsizleri sil". Hepsi onaylı + Geri al.
// Öbek: Kütüphane kategorisi; yoksa makronun programı (sadeceProgram); yoksa düğmenin yönettiği program (OBS); hiçbiri yoksa "Diğer" (en üstte).
// Durum ilk kullanımda kurulur (obekDurumu makro-listesi.js'te, bu dosyadan sonra yüklenir)
var KUT_LISTE = null;
function kutListe() { return KUT_LISTE || (KUT_LISTE = obekDurumu("yongastream_kutuphane_obekleri")); }
function kutuphaneObekleri() {
  var katAd = {}; (V.kategoriler || []).forEach(function (kt) { katAd[kt.id] = kt.ad; });
  var diger = { id: "diger", ad: T("a.kutuphane.diger"), exe: "", liste: [] }, obek = {}, sira = [];
  V.kutuphane.forEach(function (x) {
    var g = x.gorev || {}, m = g.tur === "makro" ? makroBul(g.hedef) : null, exe = (m && m.sadeceProgram) || "", prog = dugmeProgrami(x);
    var id = katAd[x.kategori] ? "k:" + x.kategori : exe ? "p:" + exe : prog ? "b:" + prog : "";
    if (!id) { diger.liste.push(x); return; }
    var o = obek[id];
    if (!o) { o = obek[id] = { id: id, ad: katAd[x.kategori] || (exe ? makroExeAdi(exe) : BAGLI_PROGRAMLAR[prog].ad), exe: "", liste: [] }; sira.push(o); }
    if (!o.exe && exe) o.exe = exe;
    o.liste.push(x);
  });
  sira.sort(function (a, b) { return a.ad.localeCompare(b.ad, Dil.aktif()); });
  return (diger.liste.length ? [diger] : []).concat(sira);
}
var kutLogoZ = null;
function kutLogoGeldi() { clearTimeout(kutLogoZ); kutLogoZ = setTimeout(kutuphaneAyarCiz, 150); }
function kutuphaneSatiri(x, sd) {
  return programIsaretle(Parca.satir({ renk: x.renk, resim: x.resim, simge: x.simge || "yildiz", ad: x.yazi, alt: gorevAdi(x), soluk: sahipsizMakroDugmesi(x), tekSira: true,
    sag: [sd.kutu(x.id, x.yazi), dugmeProgramEtiketi(x),
      Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { kutuphaneOgesiPaneli(x); } }),
      Parca.dugme({ yazi: T("a.ayarPanelleri.kutuphanedenSil"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "kut-dugme-sil", tikla: function () { kutuphanedenSil([x.id]); } })].filter(Boolean) }), x);
}
function kutuphaneAyarCiz() {
  kategorilerCiz();
  var k = $("ayarKutuphane"); k.innerHTML = "";
  var sd = silDuzeni(kutListe(), { sinif: "kut-dugme", idler: V.kutuphane.map(function (x) { return x.id; }), sil: function (idler) { kutuphanedenSil(idler); }, ciz: kutuphaneAyarCiz,
    hepsiniSil: T("a.kutuphane.butunDugmeleriSil") });
  var sahipsiz = sahipsizSayisi();
  if (V.kutuphane.length || sahipsiz) k.appendChild(el("div", { sinif: "satir" }, sd.araclar.concat([sahipsiz ? Parca.dugme({ yazi: T("a.kutuphane.sahipsizleriSil", { sayi: sahipsiz }),
    simge: "cop", sinif: "kut-sahipsiz-sil", tikla: sahipsizleriSil }) : null])));
  sd.say();
  if (!V.kutuphane.length) k.appendChild(Parca.bos({ simge: "yildiz", baslik: T("a.ayarPanelleri.henuzKendiDugmenYok") }));
  var obekler = kutuphaneObekleri();
  // Sadece "Diğer" varsa öbek başlığı gerekmez: düz liste (Makrolar'daki gibi)
  if (obekler.length === 1 && obekler[0].id === "diger") obekler[0].liste.forEach(function (x) { k.appendChild(kutuphaneSatiri(x, sd)); });
  else obekler.forEach(function (ob) {
    var resim = ob.exe ? exeSimgesi(ob.exe, kutLogoGeldi) : "";
    k.appendChild(sd.obek({ id: ob.id, ad: ob.ad, resim: resim, simge: resim ? null : "yildiz", alt: T("a.ayarPanelleri.dugmeSayisi", { sayi: ob.liste.length }),
      idler: ob.liste.map(function (x) { return x.id; }), icerik: function () { return ob.liste.map(function (x) { return kutuphaneSatiri(x, sd); }); } }));
  });
  k.appendChild(el("div", { sinif: "satir kt-islemler" }, [
    Parca.dugme({ yazi: T("a.ayarPanelleri.yeniDugmeHazirla"), simge: "izgara", ekleme: true, tikla: function () {
      kutuphaneOgesiPaneli({ id: yeniId(), yazi: T("a.ayarPanelleri.yeniDugme"), simge: "yildiz", renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "sahne", hedef: (OBS && OBS.sahneler && OBS.sahneler[0]) || "" }, yeni: true });
    } }),
    Parca.dugme({ yazi: T("a.ayarPanelleri.paketiDisaAktar"), simge: "disaAktar", sadeceSimge: true, tikla: paketDisa }),
    Parca.dosyaDugme({ yazi: T("a.ayarPanelleri.paketiIceAktar"), simge: "yukle", sadeceSimge: true, kabul: ".json", secince: function (f) { return paketIce(f); } })]));
  // Hazır düğmeler: OBS'ten kendiliğinden gelenler ve programın hazırları. Burada düzenlenmez, sadece görüntülenir.
  var h = $("ayarHazir"); h.innerHTML = "";
  // Her OBS/Hazır grubu (içi boş olsa da) kendi satırında anahtar alır; ileride eklenen grup da kendiliğinden gelir.
  // Kendi düğmelerim, kategoriler ve Düzenlenmiş OBS düğmeleri (kullanıcının içeriği, Benim tarafında) burada yok.
  var gruplar = kutuphane(true, true).filter(function (gr) { return gr.koken === "obs" || gr.koken === "hazir"; });
  gruplar.forEach(function (gr) {
    var gizli = grupGizliMi(gr), satirOge = null;
    // Z3-44: anahtarın işi adında ve ipucunda (kapalıysa grup Paneller'deki düğme listesinde çıkmaz); satır satır yazı tekrarı yok
    var anahtar = Parca.anahtar({ etiket: T("a.ayarPanelleri.kutuphanedeGorunsun", { ad: gr.ad }), acik: !gizli, degisince: function (acik) {
      // Kişisel düzenle aynı kayıt (DK 5; kimlikle): açınca eski adıyla gizlenmiş kayıt da kalkar
      grupGizleAyarla(gr, !acik); kaydet();
      satirOge.bas.classList.toggle("soluk", !acik);
    } });
    anahtar.title = T("a.ayarPanelleri.kutuphanedeGorunsun", { ad: gr.ad });
    // Grup satırında etiket yok (DK 1: "grup etiketine gerek yok"); program etiketi önizlemedeki düğme satırlarında
    var o = { ad: gr.ad, alt: T("a.ayarPanelleri.dugmeSayisi", { sayi: gr.liste.length }), soluk: gizli, sag: [anahtar] };
    if (gr.liste.length) o.icerik = function () {
      return [el("div", { sinif: "kt-onizleme" }, gr.liste.map(function (x) { return programIsaretle(Parca.satir({ renk: x.renk, resim: x.resim, simge: x.simge || "yildiz", ad: x.yazi, alt: x.alt, sag: dugmeProgramEtiketi(x) }), x); }))];
    };
    satirOge = Parca.acilir(o);
    h.appendChild(satirOge);
  });
}
// taslakK: hedef oluşturmaya gidip dönünce panel yarım kalan haliyle yeniden açılır (Z3-31)
function kutuphaneOgesiPaneli(x, taslakK, yeniHedef) {
  var yeni = !!x.yeni, k = taslakK || JSON.parse(JSON.stringify(x)); delete k.yeni;
  var yaziAlan = Parca.alan({ etiket: T("a.ayarMenusu.yazi"), deger: k.yazi, enFazla: 24 }), yazi = yaziAlan.girdi;
  if (!k.gorev) k.gorev = { tur: "sahne" };
  var gorevAlan = Parca.alan({ etiket: T("a.ayarPanelleri.gorev"), deger: k.gorev.tur, secenekler: gorevSecenekleri() }), gorevSec = gorevAlan.girdi;
  var hedefKutu = el("div"), hedefAlan = null;
  function hedefCiz() {
    hedefKutu.innerHTML = ""; hedefAlan = null; var g = GOREVLER[gorevSec.value]; if (!g || !g.hedef) return;
    // OBS bağlı değilken (OBS null) liste boş gelir; kayıtlı hedef silinmez, listede kendi adıyla tek seçenek olarak durur
    var o = OBS || {}, adlar = function (l) { return (l || []).map(function (v) { return [v, v]; }); };
    var kimlikli = function (l) { return (l || []).map(function (x) { return [x.id, x.ad]; }); };
    var liste = g.hedef === "sahne" ? adlar(o.sahneler) : g.hedef === "ses" ? adlar(Object.keys(o.sesler || {})) : g.hedef === "kaynak" ? adlar(Object.keys(o.kaynaklar || {})) :
      g.hedef === "kisayol" ? adlar(o.kisayollar) : g.hedef === "filtre" ? adlar(o.filtreler) : g.hedef === "gecis" ? adlar(o.gecisler) :
      g.hedef === "sayfa" ? kimlikli(V.sayfalar) : g.hedef === "kamera" ? kimlikli(V.kameralar) :
      g.hedef === "makro" ? kimlikli(typeof MAKROLAR !== "undefined" ? MAKROLAR : []) : g.hedef === "kontrol" ? kimlikli(typeof kontrolListesi === "function" ? kontrolListesi().filter(function (x) { return x.tur === gorevSec.value; }) : []) :
      g.hedef === "sayac" ? kimlikli(typeof SAYIMLAR !== "undefined" ? SAYIMLAR : []) : g.hedef === "liste" ? kimlikli(typeof LISTELER !== "undefined" ? LISTELER : []) :
      g.hedef === "bant" ? kimlikli(typeof BANTLAR !== "undefined" ? BANTLAR : []) : g.hedef === "topuz" ? topuzNumaralari() : [];
    // Az önce oluşturulan hedef (yeniHedef) sunucudan liste dönmeden de kendi adıyla görünür
    if (k.gorev.hedef && !liste.some(function (x) { return x[0] === k.gorev.hedef; })) liste.unshift([k.gorev.hedef, yeniHedef && yeniHedef.id === k.gorev.hedef && yeniHedef.ad || k.gorev.hedef]);
    hedefAlan = Parca.alan({ etiket: T("a.ayarPanelleri.hedef"), secenekler: liste }); var sel = hedefAlan.girdi;
    // Hedef yoksa oraya götüren tek düğme (yeni sayaç / makro / liste…); oluşunca bu panel yarım haliyle o hedefle döner
    if (!liste.length) {
      var yd = hedefOlusturDugmesi(g.hedef, gorevSec.value, function (t) {
        k.gorev = { tur: g.hedef === "kontrol" && t.tur ? t.tur : gorevSec.value, hedef: t.id }; k.yazi = yazi.value; kutuphaneOgesiPaneli(x, k, { id: t.id, ad: t.ad });
      });
      k.gorev.hedef = ""; hedefKutu.appendChild(hedefAlan);
      if (yd) hedefKutu.appendChild(el("div", { sinif: "satir alt-bosluk" }, [yd]));
      return;
    }
    if (k.gorev.hedef) sel.value = k.gorev.hedef; k.gorev.hedef = sel.value;
    // Hedef değişince eski OBS kimliği (UUID) bırakılır; yoksa düğme eski sahneye geri dönerdi. Yeni kimliği obsKimlikEsle bağlar.
    sel.onchange = function () { k.gorev.hedef = sel.value; delete k.gorev.hedefUuid; };
    hedefKutu.appendChild(hedefAlan);
  }
  gorevSec.onchange = function () { k.gorev = { tur: gorevSec.value }; if (GOREVLER[gorevSec.value].kilit) k.basiliTut = true; hedefCiz(); };
  hedefCiz();
  var renkler = Parca.renkSecici({ deger: k.renk, etiket: T("a.ayarMenusu.renk"), degisince: function (r) { k.renk = r; } });
  var simgeler = el("div", { sinif: "simgeler" });
  SIMGE_SECIM.concat(["klavye", "filtre", "fotograf"]).forEach(function (ad) { simgeler.appendChild(el("button", { type: "button", sinif: ad === k.simge ? "secili" : "", "aria-label": T("a.ortak.simgeAria", { ad: ad }), onclick: function () { // parca-istisna: simge ızgarası (dugme-paneli.js ile aynı)
    k.simge = ad; k.resim = ""; dosya.goster(""); simgeler.querySelectorAll("button").forEach(function (b) { b.classList.remove("secili"); }); this.classList.add("secili"); } }, [simge(ad)])); });
  var programSimgeDugme = typeof programSimgesiDugmesi === "function" ? programSimgesiDugmesi(function (u) { k.resim = u; dosya.goster(u); toast(T("a.ayarPanelleri.simgeEklendi")); }) : null;
  var dosya = Parca.resimSecici({ resim: k.resim, yazi: T("a.ayarPanelleri.kendiResminiYukle"), ek: [programSimgeDugme],
    secince: function (fl) { resimAyarla(fl, null, function (u) { k.resim = u; dosya.goster(u); toast(T("a.ayarPanelleri.resimEklendi")); }); } });
  var tutSK = Parca.alan({ etiket: T("a.ayarPanelleri.basiliTutmaSuresi"), secenekler: [[0.5, T("a.ayarPanelleri.05Sn")], [1, T("a.ortak.sn", { sayi: 1 })], [2, T("a.ortak.sn", { sayi: 2 })], [3, T("a.ortak.sn", { sayi: 3 })]], deger: k.tutSure || 1, degisince: function (v) { k.tutSure = +v; } });
  tutSK.classList.toggle("gizli", !k.basiliTut);
  var tut = Parca.anahtar({ yazi: T("a.ayarPanelleri.basiliTutarakCalissin"), acik: !!k.basiliTut, degisince: function (a) { k.basiliTut = a; tutSK.classList.toggle("gizli", !a); } });
  var katAlan = Parca.alan({ etiket: T("a.ayarPanelleri.kategori"), deger: k.kategori || "", secenekler: [["", T("h.dzKutuphane.kendiDugmelerim")]].concat(V.kategoriler.map(function (kt) { return [kt.id, kt.ad]; })),
    degisince: function (v) { k.kategori = v; } });
  var gecAlan = Parca.alan({ etiket: T("a.ayarPanelleri.geriSayim"), deger: k.gecikme || 0, secenekler: [[0, T("a.ayarPanelleri.hemenCalissin")], [3, T("a.ortak.geriSay", { sayi: 3 })], [5, T("a.ortak.geriSay", { sayi: 5 })], [10, T("a.ortak.geriSay", { sayi: 10 })]],
    degisince: function (v) { k.gecikme = +v; } });
  panelAc(yeni ? T("a.ayarPanelleri.yeniDugmeHazirla") : T("a.ayarPanelleri.kutuphaneDugmesi"), [
    yaziAlan, katAlan, gorevAlan, hedefKutu,
    tut, tutSK, gecAlan,
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.renk") }), renkler]),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarPanelleri.simge") }), simgeler]),
    dosya,
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: yeni ? T("a.ayarPanelleri.kutuphaneyeEkle") : T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        // Hedef isteyen görevde hedef boşsa kaydedilmez: alan işaretlenir (hedefsiz düğme "→ ?" olarak kalıyordu)
        if (hedefAlan && !k.gorev.hedef) { hedefAlan.hataGoster(T("a.ayarPanelleri.birHedefSec")); hedefAlan.girdi.focus(); return; }
        k.yazi = (yazi.value || T("a.ayarPanelleri.dugme")).slice(0, 24);
        if (yeni) V.kutuphane.push(k); else V.kutuphane[V.kutuphane.indexOf(x)] = k;
        kaydet(); panelKapat(); kutuphaneAyarCiz(); toast(T("a.ayarPanelleri.kutuphaneGuncellendi"));
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.kutuphanedenSil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
        kutuphanedenSil([x.id], panelKapat);
      } })])
  ]);
}
function paketDisa() {
  var paket = { tur: "yongastream-paket", surum: 1, kutuphane: V.kutuphane, sablonlar: V.sablonlar };
  var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(paket, null, 2)], { type: "application/json" })), download: "yongastream_paket.json" });
  document.body.appendChild(a); a.click(); a.remove();
}
// Döner: dosya okunup kayıt bilgisayara ulaşınca biten söz (Kütüphane'deki düğmede dönen işaret; C kartı)
function paketIce(f) {
  if (!f) return null;
  var r = new FileReader(), bitir = null, soz = new Promise(function (c) { bitir = c; });
  r.onerror = function () { toast(T("a.ayarPanelleri.buDosyaBirYongastream")); bitir(); };
  r.onload = function () {
    try {
      var p = JSON.parse(r.result); if (p.tur !== "yongastream-paket") throw 0;
      var n = 0;
      // Başkasından gelen pakette renk sadece renk kodu, resim sadece gömülü resim olabilir
      var temizle = function (x) {
        if (!x || typeof x !== "object") return;
        if (typeof x.renk !== "string" || !/^#[0-9a-f]{3,8}$/i.test(x.renk)) x.renk = Parca.palet.renk("kursun");
        if (x.resim != null && !(typeof x.resim === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(x.resim))) delete x.resim;
        if (x.yazi != null) x.yazi = String(x.yazi).slice(0, 24);
      };
      (p.kutuphane || []).forEach(temizle); (p.sablonlar || []).forEach(temizle);
      (p.kutuphane || []).forEach(function (x) { if (x && x.gorev && x.yazi) { x.id = yeniId(); V.kutuphane.push(x); n++; } });
      (p.sablonlar || []).forEach(function (x) { if (x && x.renk) { x.id = yeniId(); V.sablonlar.push(x); n++; } });
      kaydet(); kutuphaneAyarCiz(); sablonYonetimi(); toast(T("a.ayarPanelleri.ogeEklendi", { sayi: n }));
      kayitBekle().then(bitir);
    } catch (e) { toast(T("a.ayarPanelleri.buDosyaBirYongastream")); bitir(); }
  };
  r.readAsText(f);
  return soz;
}
function gorevYaziAyarCiz() {
  var k = $("ayarGorevYazi"); k.checked = gorevYazisiAcik();
  // Görünüm kartı bu cihazın (Z3-53): sunucuya yazılmaz
  k.onchange = function () { gorunumKoy("gorevYazi", k.checked); deckCiz(); };
  var sl = $("ayarSoluk"); sl.checked = !!gorunumAl("soluk");
  sl.onchange = function () { gorunumKoy("soluk", sl.checked); deckCiz(); };
  var ms = $("ayarMenuSimge"); ms.checked = !!gorunumAl("menuSimge");
  ms.onchange = function () { gorunumKoy("menuSimge", ms.checked); menuSimgeUygula(); deckCiz(); };
}
$("obsCekDugme").onclick = obsCekPaneli;
function canliSeciciCiz() {
  document.querySelectorAll("#canliSecici button").forEach(function (b) {
    b.classList.toggle("secili", b.dataset.yer === canliYeri());
    b.onclick = function () { gorunumKoy("canliYeri", b.dataset.yer); canliSeciciCiz(); deckCiz(); };
  });
  document.querySelectorAll("#studyoSecici button").forEach(function (b) {
    b.classList.toggle("secili", b.dataset.yer === studyoDavranis());
    b.onclick = function () { gorunumKoy("studyo", b.dataset.yer); canliSeciciCiz(); };
  });
}
// Stüdyo modunda sahne düğmesi: "yayin" = doğrudan yayına (varsayılan), "onizleme" = 1. dokunuş önizleme, 2. dokunuş yayına
function studyoDavranis() { return gorunumAl("studyo") || "onizleme"; }
var sonSahneTik = { hedef: null, t: 0 };
function ayarlarCiz() {
  var k = $("ayarDuzen"); k.innerHTML = "";
  izgaraKontrolleri().forEach(function (e) { k.appendChild(e); });
  sablonYonetimi();
}

// Resim seçilince ortak düzenleme penceresi (Parca.resimDuzenle; O12): kırp, yakınlaştır, sürükleyip konumla. Çıktı PNG, uzun kenarı en
// fazla secenek.enFazla (256). secenek: Parca.resimDuzenle seçenekleri (oran, oranlar, baslik, kaynak: var olan resmi yeniden ayarlamak için).
function resimAyarla(dosya, secenek, sonra) {
  var o = Object.assign({ dosya: dosya, enFazla: 256, oran: 1, oranlar: [[1, T("a.ayarPanelleri.kare")], [null, T("a.ayarPanelleri.kendiOrani")]] }, secenek || {});
  o.tamam = sonra;
  Parca.resimDuzenle(o);
}

