// yongastream · makro-listesi.js · Makrolar listesi: programa göre öbekler, silme ve geri alma (öbekli silme düzeni ortak parça: silDuzeni; sahipsiz düğmeler), Ayarlar → Makrolar (Sahip telefon). Çağıran: Düzenleyici Makrolar bölümü, ortak.js ayar sekmeleri.
"use strict";
// Ayarlar → Makrolar sekmesi (sadece Sahip telefon; ortak.js ayarSekmeleri): makrolar + otomasyonlar
function telTanimCiz() {
  makroListesiCiz();
  if (typeof telOtomasyonCiz === "function") telOtomasyonCiz();
}

// ---- Makro öbekleri (Z6 Not 2): programa göre ----
// Öbek, Kütüphane'deki kategoriden gelir (ikinci bir düzen yok): makroya bağlı kütüphane öğesinin kategorisi; kategorisiz ama
// "sadece şu program öndeyken" (sadeceProgram) olan makro, aynı programın kategorisine ya da o programın adlı öbeğine düşer.
// İkisi de yoksa "Elle yazılanlar" (en üstte). Öbek başlığında programın kendi logosu (exeSimgesi, kutuphane.js), her makroda
// program etiketi (Parca.programEtiketi). Öbekler kapalı gelir; açık olanlar bu cihazda hatırlanır.
var MAKRO_LISTE = obekDurumu("yongastream_makro_obekleri");
// Kategorisi olmayan programın öbek adı dosya adından: "photoshop.exe" → "Photoshop"
function makroExeAdi(exe) { var a = exe.replace(/\.exe$/i, ""); return a.charAt(0).toLocaleUpperCase(Dil.aktif()) + a.slice(1); }
function makroObekleri(liste) {
  var katAd = {}, kat = {}, exeKat = {};
  (V.kategoriler || []).forEach(function (kt) { katAd[kt.id] = kt.ad; });
  (V.kutuphane || []).forEach(function (d) { var g = d.gorev || {}; if (g.tur === "makro" && katAd[d.kategori] && !kat[g.hedef]) kat[g.hedef] = d.kategori; });
  MAKROLAR.forEach(function (m) { if (kat[m.id] && m.sadeceProgram && !exeKat[m.sadeceProgram]) exeKat[m.sadeceProgram] = kat[m.id]; });
  var elle = { id: "elle", ad: T("a.makro.elleYazilanlar"), exe: "", makrolar: [] }, obek = {}, sira = [];
  (liste || MAKROLAR).forEach(function (m) {
    var k = kat[m.id] || exeKat[m.sadeceProgram || ""] || "", id = k ? "k:" + k : m.sadeceProgram ? "p:" + m.sadeceProgram : "";
    if (!id) { elle.makrolar.push(m); return; }
    var o = obek[id];
    if (!o) { o = obek[id] = { id: id, ad: k ? katAd[k] : makroExeAdi(m.sadeceProgram), exe: "", makrolar: [] }; sira.push(o); }
    if (!o.exe && m.sadeceProgram) o.exe = m.sadeceProgram;
    o.makrolar.push(m);
  });
  sira.sort(function (x, y) { return x.ad.localeCompare(y.ad, Dil.aktif()); });
  return (elle.makrolar.length ? [elle] : []).concat(sira);
}
// Logo sonradan gelirse liste bir kez yeniden çizilir (birkaç logo art arda gelince tek çizim)
var makroLogoZ = null;
function makroLogoGeldi() { clearTimeout(makroLogoZ); makroLogoZ = setTimeout(makroYenidenCiz, 150); }

// ---- Silme (Z6 Not 3): satırda, öbekte, seçilenler, hepsi. Hepsi aynı kayıt yolundan (makrolarKaydet: tanimYazabilir + makroDogrula) ----
// Silinen makroya bağlı düğmeler de kalkar (Kütüphane ve sayfalar; Z7 13.12 not 8: sahipsiz "→ ?" düğme kalıyordu); ortak yol herYerdenSil.
function makroyaBagli(kume) { return function (d) { var g = (d && d.gorev) || {}; return g.tur === "makro" && !!kume[g.hedef]; }; }
function makroBagliDugmeSayisi(kume) {
  var bagli = makroyaBagli(kume), n = 0;
  (V.sayfalar || []).forEach(function (p) { n += (p.dugmeler || []).filter(bagli).length; });
  return n + (V.kutuphane || []).filter(bagli).length;
}
// Düğmeleri çıkarır; Geri al için her birinin eski sırası ve cihaz düzenlerindeki yerleri saklanır. sadeceKutuphane: sayfalara dokunmaz.
function dugmeleriAyir(bagli, sadeceKutuphane) {
  var kayit = { kut: [], say: [], yer: [] };
  (V.kutuphane || []).forEach(function (d, i) { if (bagli(d)) kayit.kut.push([i, d]); });
  if (kayit.kut.length) V.kutuphane = V.kutuphane.filter(function (d) { return !bagli(d); });
  if (!sadeceKutuphane) (V.sayfalar || []).forEach(function (p) {
    for (var i = p.dugmeler.length - 1; i >= 0; i--) {
      var d = p.dugmeler[i]; if (!bagli(d)) continue;
      kayit.say.unshift([p.id, i, d]); p.dugmeler.splice(i, 1);
      ["duzenler", "taslaklar"].forEach(function (a) { var grup = V[a] || {}; Object.keys(grup).forEach(function (c) { var sf = grup[c].sayfalar || {};
        Object.keys(sf).forEach(function (pid) { if (sf[pid][d.id]) kayit.yer.push([a, c, pid, d.id, sf[pid][d.id]]); }); }); });
      yerleriTemizle(d.id);
      if (typeof dz !== "undefined" && dz.secili === d.id) dz.secili = null;
      if (seciliTus === d.id) { seciliTus = null; panelKapat(); }
    }
  });
  kayit.n = kayit.kut.length + kayit.say.length;
  return kayit;
}
// Geri koyar: arada silinen sayfanın düğmesi geri gelmez; yeri başka düğmeyle dolmuşsa düğme sayfada yersiz döner (boş yere dizilir)
function dugmeleriGeriKoy(kayit) {
  var kutVar = {}; (V.kutuphane || []).forEach(function (d) { kutVar[d.id] = 1; });
  if (!V.kutuphane) V.kutuphane = [];
  kayit.kut.forEach(function (x) { if (!kutVar[x[1].id]) V.kutuphane.splice(Math.min(x[0], V.kutuphane.length), 0, x[1]); });
  kayit.say.forEach(function (x) {
    var p = V.sayfalar.filter(function (s) { return s.id === x[0]; })[0];
    if (p && !p.dugmeler.some(function (d) { return d.id === x[2].id; })) p.dugmeler.splice(Math.min(x[1], p.dugmeler.length), 0, x[2]);
  });
  kayit.yer.forEach(function (x) {
    var du = (V[x[0]] || {})[x[1]], yerler = du && du.sayfalar && du.sayfalar[x[2]], y = x[4];
    if (yerler && !yerler[x[3]] && !cakisiyor(yerler, x[3], y.x, y.y, y.w, y.h, du.sutun)) turevKoru(du, function () { yerler[x[3]] = y; });
  });
}
// ---- Her yerden silme (Z9 B 4, karar 14.12: "bir yerden silinen her yerden silinsin"): Makrolar listesinden, Kütüphane'den (Kendi
// düğmelerim, kalem hâli, düğme penceresi) ya da Düzenleyici'nin kalem hâlinden silinen makro düğmesinde makronun kendisi, ona bağlı
// bütün düğmeler (Kütüphane, sayfalar) ve boş kalan program kategorisi (V.kategoriler) birlikte gider. Ayrıca soru yok: var olan onay ve
// "bağlı N düğme" uyarısı aynen; Geri al hepsini (kategori ve düzendeki yeri dahil) birlikte getirir. Makrolar makrolariGonder
// (tanimYazabilir + makroDogrula), düğmeler ortak ayarla (kaydet: tanimYazabilir + vGecerli); yeni bir kayıt yolu yok.
// o: { makrolar: [makro kimliği], kut: [kütüphane öğesi kimliği], baslik, mesaj, bildirim, sonra }
function herYerdenSil(o) {
  var kume = {}, kut = {};
  (o.makrolar || []).forEach(function (id) { if (makroBul(id)) kume[id] = true; });
  (o.kut || []).forEach(function (id) { kut[id] = true; });
  var n = Object.keys(kume).length, makroBagli = makroyaBagli(kume);
  var kutOgeleri = (V.kutuphane || []).filter(function (x) { return kut[x.id]; });
  // Kütüphane öğesi kendi kimliğiyle (panele eklenmiş kopyaları ayrı kimlikli, makroya bağlı değilse kalır); makroya bağlı her düğme
  var bagli = function (d) { return kutOgeleri.indexOf(d) >= 0 || makroBagli(d); };
  var ek = 0; (V.sayfalar || []).forEach(function (p) { ek += (p.dugmeler || []).filter(makroBagli).length; });
  ek += (V.kutuphane || []).filter(function (x) { return makroBagli(x) && !kut[x.id]; }).length;
  onayIste(o.baslik, o.mesaj + (ek ? " " + T("a.makro.bagliDugmeEtkilenir", { sayi: ek }) : ""), T("a.ayarPanelleri.sil"), function () {
    var once = MAKROLAR.slice(), liste = once.filter(function (m) { return !kume[m.id]; });
    function bitir() {
      if (n) { MAKROLAR = liste; Object.keys(kume).forEach(function (id) { delete MAKRO_LISTE.secili[id]; }); if (!liste.length) MAKRO_LISTE.secim = false; }
      var dolu = kategoriDolulugu(), dugmeler = dugmeleriAyir(bagli), bosalan = kategoriDolulugu();
      // Bu silmeyle boşalan program kategorisi kalkar (önceden de boş olan kullanıcı kategorisine dokunulmaz)
      var kat = { sira: [], duzen: JSON.stringify(V.dugmeDuzeni || null) };
      (V.kategoriler || []).forEach(function (kt, i) { if (dolu[kt.id] && !bosalan[kt.id]) kat.sira.push([i, kt]); });
      if (kat.sira.length) { V.kategoriler = V.kategoriler.filter(function (kt) { return !kat.sira.some(function (x) { return x[1] === kt; }); }); dugmeDuzeniTemizle(V); }
      if (dugmeler.n || kat.sira.length) kaydet();
      if (o.sonra) o.sonra();
      dugmeListeleriniYenile(); makroYenidenCiz();
      Parca.bildirim(o.bildirim, { sure: 10000, geriAl: function () { herYerdenGeriGetir(once, kume, n, dugmeler, kat); } });
    }
    if (!n) return bitir();
    makrolariGonder(liste, function (hata) { if (!hata) bitir(); });
  });
}
function kategoriDolulugu() { var d = {}; (V.kutuphane || []).forEach(function (x) { if (x.kategori) d[x.kategori] = (d[x.kategori] || 0) + 1; }); return d; }
// Silinenler eski sıralarına döner; arada eklenen ya da değişen makrolar olduğu gibi kalır
function herYerdenGeriGetir(once, kume, n, dugmeler, kat) {
  function koy() {
    if (kat && kat.sira.length) {
      if (!V.kategoriler) V.kategoriler = [];
      kat.sira.forEach(function (x) { if (!V.kategoriler.some(function (kt) { return kt.id === x[1].id; })) V.kategoriler.splice(Math.min(x[0], V.kategoriler.length), 0, x[1]); });
      var d = JSON.parse(kat.duzen); if (d) V.dugmeDuzeni = d; else delete V.dugmeDuzeni;
    }
    if (dugmeler.n) dugmeleriGeriKoy(dugmeler);
    if (dugmeler.n || (kat && kat.sira.length)) kaydet();
    dugmeListeleriniYenile(); makroYenidenCiz();
    kaydedildi(n ? T("a.makro.makroGeriGeldi", { sayi: n }) : T("a.kutuphane.dugmeGeriGeldi", { sayi: dugmeler.n }));
  }
  if (!n) return koy();
  var simdi = {}; MAKROLAR.forEach(function (m) { simdi[m.id] = m; });
  var liste = once.filter(function (m) { return simdi[m.id] || kume[m.id]; }).map(function (m) { return simdi[m.id] || m; });
  MAKROLAR.forEach(function (m) { if (!once.some(function (x) { return x.id === m.id; })) liste.push(m); });
  makrolariGonder(liste, function (hata) { if (hata) return; MAKROLAR = liste; koy(); });
}
function makroSil(idler, sonra) {
  if (!idler.length) return;
  var n = idler.length, tek = n === 1 ? makroBul(idler[0]) : null;
  herYerdenSil({ makrolar: idler, sonra: sonra, baslik: tek ? T("a.makro.makroyuSil") : T("a.makro.makrolariSil"),
    mesaj: tek ? T("a.ortak.silinsinMi", { ad: tek.ad }) : T("a.makro.makroSilinsinMi", { sayi: n }),
    bildirim: tek ? T("a.duzenleyici.silindiAd", { ad: tek.ad }) : T("a.makro.makroSilindi", { sayi: n }) });
}

// ---- Sahipsiz düğmeler (Z7 13.12 not 8): makrosu artık olmayan ("→ ?") kütüphane ve sayfa düğmeleri; eski kurulumda kalmış olabilir.
// Makrolar yüklenmeden hiçbiri sahipsiz sayılmaz (yanlışlıkla silinmesin). Silme onaylı + Geri al; kayıt ortak ayarla (kaydet).
function sahipsizMakroDugmesi(d) { var g = (d && d.gorev) || {}; return makroYuklendi && g.tur === "makro" && !makroBul(g.hedef); }
function sahipsizSayisi() {
  var n = (V.kutuphane || []).filter(sahipsizMakroDugmesi).length;
  (V.sayfalar || []).forEach(function (p) { n += (p.dugmeler || []).filter(sahipsizMakroDugmesi).length; });
  return n;
}
function dugmeListeleriniYenile() {
  deckCiz();
  if ($("ayarKutuphane") && typeof kutuphaneAyarCiz === "function") kutuphaneAyarCiz();
  if (typeof kutListeleriYenile === "function") kutListeleriYenile();
  if (aktifBolum === "duzen" && typeof dzCiz === "function") dzCiz();
}
function sahipsizleriSil() {
  var n = sahipsizSayisi(); if (!n) return;
  onayIste(T("a.kutuphane.sahipsizleriSil", { sayi: n }), T("a.kutuphane.sahipsizMetin", { sayi: n }), T("a.ayarPanelleri.sil"), function () {
    var kayit = dugmeleriAyir(sahipsizMakroDugmesi); if (!kayit.n) return;
    kaydet(); dugmeListeleriniYenile();
    Parca.bildirim(T("a.kutuphane.dugmeSilindiSayi", { sayi: kayit.n }), { sure: 10000, geriAl: function () {
      dugmeleriGeriKoy(kayit); kaydet(); dugmeListeleriniYenile(); kaydedildi(T("a.kutuphane.dugmeGeriGeldi", { sayi: kayit.n }));
    } });
  });
}

// ---- Öbekli silme düzeni (ortak parça: Makrolar listesi ve Kütüphane → Kendi düğmelerim) ----
// d: listenin kalıcı durumu (obekDurumu): seçim açık mı, seçilenler, bu cihazda açık kalan öbekler.
// o: { sinif: sınıf öneki, idler: listedeki bütün kimlikler, sil(idler): onaylı silme, ciz(): listeyi yeniden çiz, hepsiniSil: yazı }
// Döner: araclar [Seç, Seçilenleri sil, Hepsini sil], say() (seçilen sayısını yazar), kutu(id, ad) satırdaki seçim kutusu,
// obek({ id, ad, alt, resim, simge, idler, icerik }) öbek satırı (seçim kutusu + öbeği sil).
function obekDurumu(anahtar) {
  var acik = {}; try { acik = JSON.parse(localStorage.getItem(anahtar)) || {}; } catch (e) {}
  return { secim: false, secili: {}, acik: acik, anahtar: anahtar };
}
function silDuzeni(d, o) {
  var var_ = {}; o.idler.forEach(function (id) { var_[id] = 1; });
  Object.keys(d.secili).forEach(function (id) { if (!var_[id]) delete d.secili[id]; });
  if (!o.idler.length) d.secim = false;
  var silSecili = d.secim ? Parca.dugme({ yazi: T("a.makro.secilenleriSil", { sayi: 0 }), simge: "cop", tur: "tehlike", sinif: o.sinif + "-secilenleri-sil", tikla: function () { o.sil(Object.keys(d.secili)); } }) : null;
  function say() {
    if (!silSecili) return;
    var n = Object.keys(d.secili).length, y = silSecili.querySelector(".dugme-yazi");
    if (y) y.textContent = T("a.makro.secilenleriSil", { sayi: n });
    silSecili.disabled = !n;
  }
  return {
    araclar: [
      o.idler.length ? Parca.dugme({ yazi: d.secim ? T("a.makro.secimiBitir") : T("a.makro.sec"), simge: "secim", sadeceSimge: true, sinif: o.sinif + "-sec", tikla: function () { d.secim = !d.secim; if (!d.secim) d.secili = {}; o.ciz(); } }) : null,
      silSecili,
      d.secim ? Parca.dugme({ yazi: o.hepsiniSil, simge: "cop", sinif: o.sinif + "-hepsini-sil", tikla: function () { o.sil(o.idler.slice()); } }) : null],
    say: say,
    kutu: function (id, ad) {
      return d.secim ? Parca.onayKutusu({ etiket: ad, isaretli: !!d.secili[id], degisince: function (e) { if (e) d.secili[id] = true; else delete d.secili[id]; say(); } }) : null;
    },
    obek: function (ob) {
      var sag = [];
      if (d.secim) sag.push(Parca.onayKutusu({ etiket: T("a.makro.obekSec", { ad: ob.ad }), isaretli: ob.idler.every(function (id) { return d.secili[id]; }), degisince: function (e) {
        ob.idler.forEach(function (id) { if (e) d.secili[id] = true; else delete d.secili[id]; }); o.ciz();
      } }));
      sag.push(Parca.dugme({ yazi: T("a.makro.obekSil", { ad: ob.ad }), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: o.sinif + "-obek-sil", tikla: function () { o.sil(ob.idler); } }));
      return Parca.acilir({ resim: ob.resim, simge: ob.simge, ad: ob.ad, alt: ob.alt, sinif: o.sinif + "-obek", acik: !!d.acik[ob.id], sag: sag, icerik: ob.icerik,
        degisince: function (a) { if (a) d.acik[ob.id] = true; else delete d.acik[ob.id]; try { localStorage.setItem(d.anahtar, JSON.stringify(d.acik)); } catch (e) {} } });
    }
  };
}

// ---- Düzenleyici → "Makrolar" kartı (bilgisayar) · Ayarlar → Makrolar (Sahip telefon) ----
function makroSatiri(m, ob, sd, simgeAdi) {
  var c = makroCalisan[m.id], sag = [sd.kutu(m.id, m.ad)];
  if (ob && ob.id !== "elle") sag.push(Parca.programEtiketi({ ad: ob.ad, resim: ob.resim, simge: "klavye" }));
  sag.push(Parca.dugme({ yazi: c ? T("a.makro.durdur") : T("a.makro.dene"), simge: c ? "durdur" : "oynat", sadeceSimge: true, tur: c ? "tehlike" : "kucuk", sinif: c ? "kucuk-d" : null, tikla: function () { makroCalistir(m.id); } }),
    Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { makroDuzenle(m, false); } }),
    Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "makro-sil", tikla: function () { makroSil([m.id]); } }));
  return Parca.satir({ simge: simgeAdi || "klavye", ad: m.ad, alt: c ? T("a.makro.calisiyorAdim", { adim: c.adim, toplam: c.toplam }) : makroOzet({ adimlar: m.adimlar.filter(function (a) { return a.tur !== "ac"; }) }), /* dosya yolu listede görünmez, düzenlerken görünür */ secili: !!c, tekSira: true, sag: sag });
}
// Ses efektleri (KD S6b; karar 14.12): bilgisayarda İşlevler → Ses efektleri ayrı sayfa. Veri aynı (makrolar.json'da ses çalan makro,
// makroSesEfektiMi; Kütüphane'nin "Ses efektleri" grubuyla aynı süzgeç). Makrolar sayfası onları göstermez; Sahip telefondaki Ayarlar →
// Makrolar hepsini bugünkü gibi tek listede gösterir. Silme ve Geri al aynı yoldan (makroSil → herYerdenSil).
var SES_LISTE = obekDurumu("yongastream_ses_obekleri");
function sesEfektleriCiz() {
  var k = $("dzSesler"); if (!k) return;
  k.textContent = "";
  var liste = MAKROLAR.filter(makroSesEfektiMi), yazi = T("a.makro.yeniSesEfekti");
  var sd = silDuzeni(SES_LISTE, { sinif: "ses", idler: liste.map(function (m) { return m.id; }), sil: function (idler) { makroSil(idler); }, ciz: sesEfektleriCiz,
    hepsiniSil: T("a.makro.butunSesEfektleriniSil") });
  if (!liste.length) return k.appendChild(Parca.bos({ simge: "nota", baslik: T("a.makro.henuzSesEfektiYok"), dugme: { ekleme: true, yazi: yazi, tikla: yeniSesEfekti } }));
  k.appendChild(el("div", { sinif: "satir" }, [
    Parca.dugme({ yazi: yazi, simge: "nota", ekleme: true, tur: "ana", sinif: "ses-yeni", tikla: yeniSesEfekti }),
    sd.araclar[0],
    Parca.dugme({ yazi: T("a.kutuphane.hepsiniDurdur"), simge: "durdur", sadeceSimge: true, tur: "tehlike", tikla: makroHepsiniDurdur }),
    sd.araclar[1], sd.araclar[2]]));
  sd.say();
  liste.forEach(function (m) { k.appendChild(makroSatiri(m, null, sd, "nota")); });
}
function makroListesiCiz() {
  var tel = document.body.classList.contains("uzak");
  var k = $(tel ? "telMakrolar" : "dzMakrolar"); if (!k) return;
  k.textContent = "";
  if (!tel) {
    sesEfektleriCiz();
    if (typeof programlarBolumuCiz === "function") programlarBolumuCiz(); // İşlevler → Programlar'daki kısayol sayıları (programlar-bolumu.js)
  }
  if (tel && !makroYazar()) return;
  if (!makroSistem.hazir && makroSistem.hata) k.appendChild(el("p", { sinif: "bilgi uyari", metin: makroSistem.hata }));
  var yeniMakro = function () { makroDuzenle({ id: yeniId(), ad: "", adimlar: [] }, true); };
  // Bilgisayarda ses efektleri kendi sayfasında (yukarıda); telefonda hepsi burada
  var liste = tel ? MAKROLAR : MAKROLAR.filter(function (m) { return !makroSesEfektiMi(m); });
  // Üstte, liste ne kadar uzun olursa olsun: Yeni makro, Seç, Hepsini durdur ("Hepsini durdur" acil durdurmadır; takılı tuşu da bırakır)
  var sd = silDuzeni(MAKRO_LISTE, { sinif: "makro", idler: liste.map(function (m) { return m.id; }), sil: function (idler) { makroSil(idler); }, ciz: makroListesiCiz,
    hepsiniSil: T("a.makro.butunMakrolariSil") });
  k.appendChild(el("div", { sinif: "satir" }, [
    liste.length ? Parca.dugme({ yazi: T("a.dugmePaneli.yeniMakro"), simge: "klavye", ekleme: true, tur: "ana", tikla: yeniMakro }) : null,
    sd.araclar[0],
    Parca.dugme({ yazi: T("a.kutuphane.hepsiniDurdur"), simge: "durdur", sadeceSimge: true, tur: "tehlike", tikla: makroHepsiniDurdur }),
    sd.araclar[1], sd.araclar[2]]));
  sd.say();
  if (!liste.length) k.appendChild(Parca.bos({ simge: "klavye", baslik: T("a.makro.henuzMakroYok"), dugme: { ekleme: true, yazi: T("a.dugmePaneli.yeniMakro"), tikla: yeniMakro } }));
  var obekler = makroObekleri(liste);
  // Sadece elle yazılmış makrolar varsa öbek başlığı gerekmez: düz liste
  if (obekler.length === 1 && obekler[0].id === "elle") obekler[0].makrolar.forEach(function (m) { k.appendChild(makroSatiri(m, null, sd)); });
  else obekler.forEach(function (ob) {
    ob.resim = ob.exe ? exeSimgesi(ob.exe, makroLogoGeldi) : "";
    k.appendChild(sd.obek({ id: ob.id, ad: ob.ad, resim: ob.resim, simge: ob.resim ? null : ob.id === "elle" ? "kalem" : "klavye", alt: T("a.makro.makroSayisi", { sayi: ob.makrolar.length }),
      idler: ob.makrolar.map(function (m) { return m.id; }), icerik: function () { return ob.makrolar.map(function (m) { return makroSatiri(m, ob, sd); }); } }));
  });
  // Tekerlek, kaydırıcı ve dokunmatik yüzey tanımları
  k.appendChild(el("h3", { sinif: "p-merkez-baslik", metin: T("a.makro.tekerlekKaydiriciDokunmatikYuzey") }));
  KONTROLLER.forEach(function (x) {
    k.appendChild(Parca.satir({ simge: x.tur, ad: x.ad, alt: kontrolOzetYazi(x), sag:
      Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { kontrolDuzenle(x, false); } }) }));
  });
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.makro.yeniTekerlek"), simge: "tekerlek", ekleme: true, tikla: function () { kontrolDuzenle(yeniKontrol("tekerlek"), true); } }),
    Parca.dugme({ yazi: T("a.makro.yeniKaydirici"), simge: "kaydirici", ekleme: true, tikla: function () { kontrolDuzenle(yeniKontrol("kaydirici"), true); } })]));
  // "Yeni dokunmatik yüzey" yok (Z8 madde 21): hazır yüzey panele Düğmeler listesinden konur, hızı düğmenin ayarında. Var olan yüzey tanımları yukarıdaki listede kalır.
}
