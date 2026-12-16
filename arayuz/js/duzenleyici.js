// yongastream · duzenleyici.js · Düzenleyici ekranı: durum (dz), sanal cihaz çerçevesi ve kasası, ana çizim (cihaz listesi, önizleme, Cihazı dene, Paneller). Öbür duzenleyici-*.js dosyaları bunu kullanır.
"use strict";
// ---------------- Düzenleyici ekranı ----------------
var dz = { cihazId: "", durum: "dikey", sayfaId: "", secili: null, arama: "" };
function dzCihaz() { var c = cihazBul(dz.cihazId) || V.cihazlar[0]; if (c) dz.cihazId = c.id; return c; }
function dzSayfa() { var p = V.sayfalar.filter(function (x) { return x.id === dz.sayfaId; })[0] || V.sayfalar[0]; dz.sayfaId = p.id; return p; }

function dzTaslak(c, durum) {
  var k = duzenAnahtar(c, durum), canli = duzenAl(c, durum);
  if (!V.taslaklar[k]) V.taslaklar[k] = JSON.parse(JSON.stringify(canli));
  return V.taslaklar[k];
}
function dzSayfaHazirla(canli, taslak, p) {
  sayfaYerleri(canli, p);
  if (!taslak.sayfalar[p.id]) taslak.sayfalar[p.id] = JSON.parse(JSON.stringify(canli.sayfalar[p.id]));
  return sayfaYerleri(taslak, p, true);
}
// Bu duruşun taslağında cihaza gitmemiş değişiklik var mı ("kaydedilmemiş"; DT C3). Sadece gerçek fark sayılır: alanların ve sayfaların sırası,
// türetme imzası, düğmesi olmayan ya da silinmiş sayfanın girdisi ve taslağın henüz açmadığı sayfa (açılınca cihazdakinden kopyalanır) sayılmaz.
// bakilan: bu duruş şu an ekranda mı. Hiç kaydedilmemiş duruşun dokunulmamış türevi, sadece ona bakılırken farktır (cihazda başka görünür).
function dzFarkli(c, durum, bakilan) {
  var t = V.taslaklar[duzenAnahtar(c, durum)], canli = duzenAl(c, durum);
  if (!t || (!bakilan && !canli.elle && turevSaglam(t))) return false;
  // Alan sırası önemsiz metin
  var metin = function (x) { return JSON.stringify(x, function (a, v) { if (!v || typeof v !== "object" || Array.isArray(v)) return v; var s = {}; Object.keys(v).sort().forEach(function (k) { s[k] = v[k]; }); return s; }); };
  var ayar = function (d) { return metin(Object.assign({}, d, { sayfalar: null, turev: !!d.turev })); };
  if (ayar(t) !== ayar(canli)) return true;
  return V.sayfalar.some(function (p) {
    var a = t.sayfalar[p.id]; if (!a || !p.dugmeler.length) return false;
    return metin(a) !== metin(canli.sayfalar[p.id] || sayfaYerleri({ sutun: canli.sutun, elle: canli.elle, sayfalar: {} }, p));
  });
}
// Bir cihaz çerçevesi çizer. duzenlenebilir=false ise sadece gösterir (cihazda şu an kullanılan). s: çizim ölçeği (Parca.sanalCihazYerlesim)
// hazir: düğme almayan sayfada (Başlat, Pencereler, Dokunmatik yüzey; 13.12 not 3) düğme alanının yerine konacak panel; telefondaki
// genişlikte durur, bu yüzden telefondaki sütun sayısı ve dizilişiyle görünür
function cerceveCiz(c, durum, duzen, p, duzenlenebilir, s, hazir) {
  var sade = cihazSade(c); // sayfa atanmış ya da "Sadece panel" cihazda menü yok, alan ona göre hesaplanır
  var anaK = duzenAnahtar(c, anaDurus(c)), ana = (duzenlenebilir && V.taslaklar[anaK]) || duzenAl(c, anaDurus(c));
  var yerler = sayfaYerleri(duzen, p, duzenlenebilir), o = durumOlcu(c, durum), m = duzenOlcu(duzen, o.g, o.y, sade, durusKareUst(c, durum, duzen, ana)), a = m.a;
  var cer = el("div", { sinif: "cerceve" + (c.tur === "telefon" ? "" : " tablet-c") + (duzenlenebilir ? "" : " salt-okunur"), yer: { en: Math.round(o.g * s), boy: Math.round(o.y * s) } });
  var ic = el("div", { sinif: "ekran-ici", yer: { en: o.g, boy: o.y, kaydir: "scale(" + s + ")" } });
  var zemin = sayfaZemini(p); if (zemin) yerlestir(ic, { zemin: zemin }); // cihazdaki arka planın aynısı
  if (a.ust > 0) ic.appendChild(el("div", { sinif: "sahte ust-s", yer: { boy: a.ust, sol: a.mobil ? null : a.sol } }, ["Panel"]));
  if (sade || (!a.alt && !a.sol)) { /* menü çizilmez (sayfa atanmış cihaz ya da alt menüde açık bölüm yok) */ }
  else if (a.mobil) ic.appendChild(el("div", { sinif: "sahte alt-s", yer: { boy: a.alt } }, sahteMenu()));
  else ic.appendChild(el("div", { sinif: "sahte sol-s", yer: { en: a.sol } }, sahteMenu()));
  // Gerçek telefondaki gibi altta 3 parçalı gezinme çubuğu (işlevsiz görünüş)
  ic.appendChild(sahteCubuk(c, p, a, duzenlenebilir));
  // Üstte sayfa sekmesi satırı yok: gerçek telefon/tablette de yok (sayfa soldaki "Düğme sayfaları" listesinden seçilir)
  var satirlar = Math.max(m.sigan + (duzenlenebilir ? (duzen.ekSatir || 2) : 0), Object.keys(yerler).reduce(function (t, k) { return Math.max(t, yerler[k].y + yerler[k].h + (duzenlenebilir ? 1 : 0)); }, 0));
  // Kullanılabilir alan kendi içinde kayar (telefondaki gibi); altına "Satır ekle"
  var altSinir = (a.mobil ? o.y - a.alt : o.y) - 44; // alttaki gezinme çubuğunun (44) üstünde biter
  var kaydir = el("div", { sinif: "kaydir-alan", yer: { ust: m.oy, boy: Math.max(80, altSinir - m.oy - 6) } });
  if (hazir) {
    kaydir.appendChild(el("div", { sinif: "dz-hazir-panel", yer: { sol: a.x, ust: 8, en: a.w, boy: Math.max(80, altSinir - m.oy - 6) - 16 } }, [hazir]));
    ic.appendChild(kaydir); cer.appendChild(ic);
  if (duzenlenebilir || hazir) cer.appendChild(dzYardimIsareti(p, a.alt * s));
    return { cer: cer, kasa: cihazKasasi(c, durum, cer, s), m: m, s: s, yer: null, yerler: yerler, o: o };
  }
  // Kare ekranda iki dokunma boyundan küçükse seçili düğmede boy etiketi gizlenir (Z7 not 41; duzenleyici.css)
  var kucukKare = duzenlenebilir && m.kare * s < 2 * (Parca.jetonPx("--dokun") || 44);
  var yer = el("div", { sinif: "yerlesim" + (duzenlenebilir ? "" : " salt") + (kucukKare ? " kucuk-kare" : ""), yer: { sol: m.ox, ust: 8, en: m.gridW, boy: satirlar * m.adim - m.b, "--kare": m.kare + "px" } });
  if (duzenlenebilir) for (var ry = 0; ry < satirlar; ry++) for (var rx = 0; rx < m.sut; rx++)
    yer.appendChild(el("div", { sinif: "hucre" + (ry >= m.sigan ? " tasan" : ""), yer: { sol: rx * m.adim, ust: ry * m.adim, en: m.kare, boy: m.kare } }));
  if (satirlar > m.sigan) yer.appendChild(el("div", { sinif: "kaydirma", yer: { ust: m.sigan * m.adim - m.b / 2 }, metin: T("a.duzenleyici.altiKaydirincaGorunur") }));
  // Grup çerçeveleri önce (arkada), içindekiler üstte (Topuz 2)
  p.dugmeler.filter(grupMu).concat(p.dugmeler.filter(function (d) { return !grupMu(d); }))
    .forEach(function (d) { if (yerler[d.id]) yer.appendChild(dzTus(d, yerler, m, duzenlenebilir, p)); });
  kaydir.appendChild(yer);
  kaydir.appendChild(el("div", { sinif: "kaydir-pay", yer: { ust: satirlar * m.adim + 16, boy: duzenlenebilir ? 90 : 20 } }));
  if (duzenlenebilir) {
    var satirEkle = Parca.dugme({ yazi: T("a.duzenleyici.satirEkle"), simge: "arti", sinif: "satir-ekle", tikla: function () { duzen.ekSatir = (duzen.ekSatir || 2) + 1; kaydet(); var st = kaydir.scrollTop; dzCiz(); var yeni = $("dzSahne").querySelector(".kaydir-alan"); if (yeni) yeni.scrollTop = st + m.adim; } });
    yerlestir(satirEkle, { sol: m.ox, en: m.gridW, ust: satirlar * m.adim + 16 }); // konum: ızgaranın altı (hesap)
    kaydir.appendChild(satirEkle);
  }
  ic.appendChild(kaydir); cer.appendChild(ic);
  if (duzenlenebilir || hazir) cer.appendChild(dzYardimIsareti(p, a.alt * s));
  return { cer: cer, kasa: cihazKasasi(c, durum, cer, s), m: m, s: s, yer: yer, yerler: yerler, o: o };
}
// Taslak telefonun köşesindeki yardım işareti (13.12 not 45): sayfa türünün ne olduğu ve içine ne konduğu. Metin Rehber'deki maddenin
// kendisi (aynı dil anahtarı; iki yerde ayrı yazı yok)
var DZ_YARDIM = { "": "h.rehber.yayinSayfasi", makro: "h.rehber.makroSayfasi", dokunmatik: "h.rehber.tamEkranDokunmatikYuzey", pencereler: "h.rehber.pencerelerPaneli", baslat: "h.rehber.baslatPaneli" };
function dzYardimIsareti(p, alt) {
  var b = Parca.dugme({ yazi: T("a.duzenleyici.sayfaYardimi"), simge: "rehber", sadeceSimge: true, tur: "kucuk", sinif: "dz-yardim", tikla: function () {
    var metin = document.querySelector('.rehber [data-t-html="' + DZ_YARDIM[p.tur || ""] + '"]').cloneNode(true); // Rehber maddesinin kopyası (dili uygulanmış)
    metin.removeAttribute("data-t-html");
    Parca.pencere({ baslik: T("a.duzenleyici.sayfaYardimi"), icerik: [metin], carpi: true, dugmeler: [{ yazi: T("a.baslat.tamam"), tur: "ana" }] });
  } });
  yerlestir(b, { alt: alt });
  return b;
}
// Düğme dizilen sayfa mı (yayın ya da makro sayfası); hazır panellerin (dokunmatik, pencereler, başlat, deneme) kendi türü var
function dugmeSayfasiMi(x) { return !!x && (!x.tur || x.tur === "makro"); }
// Sanal cihazdaki alt gezinme çubuğu (Parca.altCubuk): bu sayfanın önceki/sonraki sayfasının renginde, menünün hemen üstünde.
// Taslakta (tiklanir) sol/sağ parçaya basınca taslak o sayfaya geçer (Z7 B3; telefondaki gibi); ortası ve canlı çerçeve işlevsiz.
function sahteCubuk(c, p, a, tiklanir) {
  var atanmis = cihazSayfaListesi(c);
  // Sadece düğme dizilen sayfalar arasında gezer (13.12 not 2): hazır paneller (Başlat, Pencereler, Dokunmatik yüzey) atlanır
  var l = atanmis.length ? V.sayfalar.filter(function (x) { return atanmis.indexOf(x.id) >= 0 && !x.gizli && dugmeSayfasiMi(x); })
    : V.sayfalar.filter(function (x) { return sayfaTuru(x) === sayfaTuru(p) && !x.gizli && dugmeSayfasiMi(x); });
  var i = l.indexOf(p), bilgi = function (x) { return x ? { ad: x.ad, renk: sayfaRengi(x) } : null; };
  var git = function (x) { if (x) { dz.sayfaId = x.id; dz.secili = null; dzCiz(); } };
  return el("div", { sinif: "sahte sahte-cubuk" + (tiklanir ? " tiklanir" : ""), "aria-hidden": tiklanir ? null : "true", yer: { sol: a.sol, alt: a.alt } },
    [Parca.altCubuk({ islevsiz: !tiklanir, onceki: i > 0 ? bilgi(l[i - 1]) : null, sonraki: i >= 0 ? bilgi(l[i + 1]) : null,
      oncekine: function () { git(l[i - 1]); }, sonrakine: function () { git(l[i + 1]); } })]);
}
// Sanal cihazdaki uygulama menüsü: telefonda/tablette gerçekte görünen bölümler (simge + ad; "sadece simgeler" ayarında
// yazısız), Panel seçili. Düzenleyici telefonlarda hiç görünmez; OBS ve Ekranlar Ayarlar'daki "telefonda görünecek bölümler"e göre.
function sahteMenu() {
  var yazisiz = !!gorunumAl("menuSimge");
  return [["deck", "izgara", "Panel"], ["makro", "klavye", T("sunucu.bolum.makro")], ["ekran", "ekran", T("sunucu.bolum.ekranlar")], ["obs", "katman", "OBS"], ["mikser", "mikser", T("h.genel.mikser")], ["ayar", "ayar", T("h.genel.ayarlar")]]
    .filter(function (x) { return telefonBolumAyari(x[0]); })
    .map(function (x) { return el("span", { sinif: "sahte-oge" + (x[0] === "deck" ? " secili" : "") }, [simge(x[1]), yazisiz ? null : el("b", { metin: x[2] })]); });
}
// Gerçek cihaz gibi kasa: ince çerçeve, ekran köşesi, durum çubuğu, kamera, alttaki gezinme çizgisi (TASARIM.md → Sanal cihaz).
// Düğme alanı (cer) aynen kalır; durum çubuğu ve gezinme alanı HER ZAMAN onun dışında durur (hiçbir şey altında kalmaz).
// Gezinme: "uc" (Android üç tuş: geri / ana / son uygulamalar), "cizgi" (hareketli gezinme, iPhone), "yok".
// Sanal cihaz yerleşimi için cihazın çizim bilgisi (Parca.sanalCihazYerlesim; kasa seçenekleriyle aynı)
function cihazYerlesimBilgisi(c, durum) {
  var g = cihazGorunusu(c), yatay = /yatay$/.test(durum), e = (!yatay && c.ekran) || {}, o = durumOlcu(c, durum);
  return { g: o.g, y: o.y, tur: c.tur, yatay: yatay, gezinme: g.gezinme, ust: e.ust };
}
function cihazKasasi(c, durum, cer, s) {
  var g = cihazGorunusu(c), yatay = /yatay$/.test(durum), e = (!yatay && c.ekran) || {};
  return Parca.sanalCihaz({ icerik: cer, s: s, tur: c.tur, yatay: yatay, kose: g.kose, kamera: g.kamera, gezinme: g.gezinme, ust: e.ust });
}
function canliDurus(id) {
  var l = baglanti.cihazListesi || [], c = l.filter(function (x) { return x.id === id && x.bagli; })[0];
  return c && c.durus ? c.durus : null;
}
// Düzenleyici her değişiklikte yeniden çizilir. Sol/sağ sütunun ve sayfanın kaydırma yeri ile sütundaki odak korunur
// (önceden içerik silinip yeniden kurulurken sütun kısalıyor, kaydırma en üste dönüyordu).
function dzCiz() {
  var bolum = $("bolum-duzen"), odak = document.activeElement, odakYer = null;
  var sutunlar = Array.prototype.map.call(document.querySelectorAll("#bolum-duzen .dz-sol, #bolum-duzen .dz-sag"), function (a) {
    var f = a.querySelectorAll("button, input, select, textarea, [tabindex]");
    if (a.contains(odak)) odakYer = { a: a, i: Array.prototype.indexOf.call(f, odak) };
    return { a: a, y: a.scrollTop };
  });
  var sayfaY = bolum ? bolum.scrollTop : 0;
  try { dzCizIc(); } finally {
    sutunlar.forEach(function (x) { x.a.scrollTop = x.y; });
    if (bolum) bolum.scrollTop = sayfaY;
    if (odakYer && odakYer.i >= 0 && (!document.activeElement || document.activeElement === document.body || !document.contains(odak))) {
      var yeni = odakYer.a.querySelectorAll("button, input, select, textarea, [tabindex]")[odakYer.i];
      if (yeni && yeni.focus) { try { yeni.focus({ preventScroll: true }); } catch (e) {} }
    }
  }
}
function dzCizIc() {
  makroListesiCiz(); // cihaz olmasa da makrolar tanımlanabilsin
  if (typeof programKartCiz === "function") programKartCiz();
  var c = dzCihaz();
  // --- Cihaz listesi: Paneller'in sağ sütununda (çerçevenin cihazı ve sayfa bırakma yeri) ve Cihazlar bölümünde aynı liste
  dzCihazListesiCiz($("dzCihazlar"), c);
  dzCihazListesiCiz($("dzCihazListe"), c);
  dzCihazOnizlemeCiz(c);
  // Cihaz yoksa: ortada tek iş "Cihaz ekle"; duruş bandı, bilgi satırı ve cihaza bağlı kartlar boş kalmasın diye gizlenir (dz-cihazsiz)
  $("bolum-duzen").classList.toggle("dz-cihazsiz", !c);
  if (!c) {
    $("dzDurusBant").innerHTML = ""; $("dzDurusKopya").innerHTML = ""; $("dzBilgi").textContent = "";
    $("dzSahne").innerHTML = "";
    // Asıl yol eşleştirmek (eşleşen cihaz ölçüsünü kendisi bildirir); elle ekleme bir adım geride (Z3-22)
    $("dzSahne").appendChild(Parca.bos({ simge: "telefon", baslik: T("a.duzenleyici.henuzCihazYok"),
      dugme: { yazi: T("a.duzenleyici.telefonuEslestir"), tikla: function () { dzBolumAc("cihazlar"); var q = $("cihazlar"); if (q) q.scrollIntoView({ block: "center" }); } },
      ikinci: { yazi: T("a.duzenleyici.elleEkle"), tikla: function () { cihazPaneli({ id: yeniId(), ad: T("a.duzenleyici.yeniCihaz"), tur: "telefon", olcu: { g: 390, y: 844 } }); } } }));
    return;
  }
  dzCizPaneller(c);
}
function dzCihazListesiCiz(kl, c) {
  if (!kl) return;
  var eskiKaydirma = kl.scrollLeft; kl.innerHTML = "";
  V.cihazlar.forEach(function (x) {
    var o = x.olcu || { g: 0, y: 0 }, ac = x.tur === "fold" && x.acik ? " · " + T("a.duzenleyici.acikOlcu", { olcu: x.acik.g + "×" + x.acik.y }) : "";
    var canli = canliDurus(x.id); // bağlıysa şu an dik mi yatay mı
    var atanmis = cihazSayfaListesi(x).map(function (id) { return V.sayfalar.filter(function (s) { return s.id === id; })[0].ad; });
    var grupAdlari = cihazGruplari(x).map(function (g) { return g.ad; });
    var cip = kl.appendChild(el("div", { sinif: "cihaz-cip" + (c && x.id === c.id ? " secili" : ""), role: "button", tabindex: "0", "aria-pressed": String(!!(c && x.id === c.id)), "data-birak": "cihaz:" + x.id,
      title: (canli ? T("a.duzenleyici.bagliSuAn", { durum: canli }) + " " : "") + (atanmis.length ? T("a.duzenleyici.buCihazdaSadece", { sayfalar: atanmis.join(", ") }) : T("a.duzenleyici.birSayfaSekmesiniBuraya")), onclick: function () {
      dz.cihazId = x.id; dz.secili = null;
      if (canli && x.tur !== "fold") dz.durum = canli;
      else if (!cihazDurumlari(x).some(function (d) { return d[0] === dz.durum; })) dz.durum = cihazDurumlari(x)[0][0];
      dzCiz();
    } }, [simge(x.tur), el("div", {}, [el("b", { metin: x.ad + (x.id === buCihazId() ? " (" + T("a.duzenleyici.buCihazKucuk") + ")" : "") }), el("small", { metin: o.g + "×" + o.y + ac + (x.olcuYatay && x.tur !== "fold" ? " · " + T("a.duzenleyici.yatayOlcu", { olcu: x.olcuYatay.g + "×" + x.olcuYatay.y }) : "") + (canli ? " · ● " + T("a.duzenleyici.suAnDurum", { durum: canli }) : "") + (atanmis.length ? " · " + T("a.duzenleyici.sadeceSayfalar", { sayfalar: atanmis.join(", ") }) : "") + (grupAdlari.length ? " · " + T("a.duzenleyici.grupAdlari", { gruplar: grupAdlari.join(", ") }) : "") })]),
      el("button", { sinif: "cip-ayar", title: T("a.ayarMenusu.ayarlariEtiket", { ad: x.ad }), "aria-label": T("a.ayarMenusu.ayarlariEtiket", { ad: x.ad }), onclick: function (e) { e.stopPropagation(); cihazPaneli(x); } }, [simge("ayar")])])); // parca-istisna: cihaz çipinin içindeki ayar simgesi
  });
  // --- Cihaz grupları: gruba bırakılan sayfa, gruptaki bütün cihazlarda görünür
  (V.cihazGruplari || []).forEach(function (g) {
    var uye = (g.cihazlar || []).filter(function (id) { return !!cihazBul(id); }).length;
    var gs = (g.sayfalar || []).map(function (id) { return V.sayfalar.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean).map(function (s) { return s.ad; });
    var yonAd = (g.yoneticiler || []).map(cihazBul).filter(Boolean).map(function (c) { return c.ad; });
    kl.appendChild(el("div", { sinif: "cihaz-cip grup-cip", role: "button", tabindex: "0", "data-birak": "grup:" + g.id, title: T("a.duzenleyici.cihazGrubuSayfayiBuraya"), onclick: function () { grupPaneli(g); } },
      [simge("katman"), el("div", {}, [el("b", { metin: g.ad }), el("small", { metin: T("a.duzenleyici.grupCihazSayisi", { sayi: uye }) + " · " + (gs.length ? T("a.duzenleyici.sadeceSayfalar", { sayfalar: gs.join(", ") }) : T("a.duzenleyici.henuzSayfaYok2")) + (yonAd.length ? " · " + T("a.duzenleyici.yoneticiAdlari", { adlar: yonAd.join(", ") }) : "") })]),
        el("button", { sinif: "cip-ayar", title: T("a.ayarMenusu.ayarlariEtiket", { ad: g.ad }), "aria-label": T("a.ayarMenusu.ayarlariEtiket", { ad: g.ad }), onclick: function (e) { e.stopPropagation(); grupPaneli(g); } }, [simge("ayar")])])); // parca-istisna: cihaz çipinin içindeki ayar simgesi
  });
  // Listenin altında "Yeni …" yazılı ikincil düğmeler (TASARIM.md Parca.satir notu)
  kl.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.duzenleyici.yeniCihaz"), simge: "telefon", ekleme: true, tikla: function () { cihazPaneli({ id: yeniId(), ad: T("a.duzenleyici.yeniCihaz"), tur: "telefon", olcu: { g: 390, y: 844 } }); } }),
    Parca.dugme({ yazi: T("a.duzenleyici.yeniGrup"), simge: "kartlar", ekleme: true, tikla: function () { grupPaneli({ id: yeniId(), ad: T("a.duzenleyici.grupNo", { no: (V.cihazGruplari || []).length + 1 }), cihazlar: [], sayfalar: [] }, true); } })]));
  kl.scrollLeft = eskiKaydirma; seritOklari();
  var sc = kl.querySelector(".secili"); if (sc && kl.offsetParent && (sc.offsetLeft < kl.scrollLeft || sc.offsetLeft + sc.offsetWidth > kl.scrollLeft + kl.clientWidth)) sc.scrollIntoView({ block: "nearest", inline: "nearest" });
}
// Cihazlar bölümündeki önizleme: seçili cihazın kasası, o cihazda görünen sayfalar ve seçili sayfanın düğmeleri cihazdaki
// (kaydedilmiş) düzeniyle. Salt görüntü: basılmaz, sürüklenmez. Cihaz seçimi Paneller ile ortaktır (dz.cihazId).
function dzCihazOnizlemeCiz(c) {
  var kutu = $("dzCihazOnizleme"); if (!kutu) return;
  kutu.innerHTML = "";
  if (!c) return;
  var atanmis = cihazSayfaListesi(c);
  var liste = V.sayfalar.filter(function (x) { return !x.gizli && (!atanmis.length || atanmis.indexOf(x.id) >= 0); });
  if (!liste.length) liste = V.sayfalar.slice(0, 1);
  if (!liste.length) return;
  var p = liste.filter(function (x) { return x.id === dz.onizSayfaId; })[0] || liste[0]; dz.onizSayfaId = p.id;
  var durum = cihazDurumlari(c).some(function (d) { return d[0] === dz.durum; }) ? dz.durum : cihazDurumlari(c)[0][0];
  var yb = Parca.sanalCihazYerlesim({ en: Math.min(kutu.clientWidth || 280, 280), boy: 440, cihazlar: [cihazYerlesimBilgisi(c, durum)] });
  var cer = cerceveCiz(c, durum, duzenAl(c, durum), p, false, yb.s);
  cer.kasa.setAttribute("aria-hidden", "true");
  var gecit = Parca.sayfaGecidi({ icerik: el("div", { sinif: "dz-onizleme-cihaz" }, [cer.kasa]), etiket: T("a.duzenleyici.sayfalariEtiket", { ad: c.ad }), secili: p.id,
    sayfalar: liste.map(function (x) { return { id: x.id, ad: x.ad, renk: sayfaRengi(x) }; }),
    sec: function (id) {
      var odak = kutu.contains(document.activeElement) ? (document.activeElement.classList.contains("p-gecit-nokta") ? ".p-gecit-nokta.secili" : ".p-gecit-alan") : "";
      dz.onizSayfaId = id; dzCihazOnizlemeCiz(dzCihaz());
      var y = odak && kutu.querySelector(odak); if (y) y.focus({ preventScroll: true });
    } });
  kutu.appendChild(el("div", { sinif: "dz-onizleme" }, [gecit,
    Parca.dugme({ yazi: T("a.duzenleyici.buCihaziPanellerDe"), tur: "ana", tikla: function () {
      dz.cihazId = c.id; dz.durum = durum; dz.secili = null; dz.sayfaId = p.id; dzBolumAc("paneller");
    } })]));
}
// ---- "Cihazı dene" (iş kartı R): sağ sütunda telefonun gerçek arayüzü (index.html'in kendisi, deneme.js kipi) cihaz kasasının içinde.
// Boy: seçili cihazın kendi ölçüsü ya da hazır telefon/tablet boyu; duruş araç çubuğundaki "Duruş"tan. Rol: Normal/Kilitli görünüşü
// (sadece görünüş; deneme bağlantısı sunucuda hiçbir işlem çalıştırmaz, hiçbir şey kaydetmez: sunucu/komutlar.js denemeMesaji).
var DZ_HAZIR_BOY = { telefon: { tur: "telefon", olcu: { g: 390, y: 844 } }, tablet: { tur: "tablet", olcu: { g: 820, y: 1180 } } };
function dzDenemeCihazi(c) {
  var h = dz.deneme && DZ_HAZIR_BOY[dz.deneme.boy];
  return h ? { c: h, durum: /yatay$/.test(dz.durum) ? "yatay" : "dikey", id: "" } : { c: c, durum: dz.durum, id: c.id };
}
function dzDenemeRol(c) {
  var roller = { normal: 1, kilitli: 1, sahip: 1 };
  if (dz.deneme && roller[dz.deneme.rol]) return dz.deneme.rol;
  var e = (baglanti.cihazListesi || []).filter(function (x) { return x.id === c.id; })[0]; // eşleşmiş cihazın kendi rolü
  return e && roller[e.rol] ? e.rol : "normal";
}
function dzDenemeAnahtar(c, s) {
  if (!dz.deneme || !GERCEK_MOD) return "";
  var d = dzDenemeCihazi(c), o = durumOlcu(d.c, d.durum);
  return [d.id, d.durum, dz.deneme.boy, dzDenemeRol(c), o.g, o.y, s.toFixed(3), d.c.cerceve ? JSON.stringify(d.c.cerceve) : ""].join("|");
}
function dzDenemeKolonu(c, dk, s) {
  var d = dzDenemeCihazi(c), o = durumOlcu(d.c, d.durum), rol = dzDenemeRol(c);
  var adres = "index.html?deneme=1&rol=" + rol + (d.id ? "&cihaz=" + encodeURIComponent(d.id) : "");
  var cer = el("div", { sinif: "cerceve" + (d.c.tur === "telefon" ? "" : " tablet-c"), yer: { en: Math.round(o.g * s), boy: Math.round(o.y * s) } },
    [el("iframe", { sinif: "ekran-ici cihaz-canli", src: adres, title: T("a.duzenleyici.denemeCercevesi", { ad: d.id ? c.ad : TUR_ADLARI[d.c.tur] }),
      yer: { en: o.g, boy: o.y, kaydir: "scale(" + s + ")" } })]);
  var kasa = cihazKasasi(d.c, d.durum, cer, s);
  var boy = Parca.secim({ etiket: T("a.duzenleyici.denemeBoyu"), deger: dz.deneme.boy,
    secenekler: [["cihaz", c.ad], ["telefon", TUR_ADLARI.telefon], ["tablet", TUR_ADLARI.tablet]], degisince: function (v) { dz.deneme.boy = v; dzCiz(); } });
  var rolSec = Parca.secim({ etiket: T("a.ayarlar.rol"), deger: rol, secenekler: [["sahip", T("a.ayarlar.sahip")], ["normal", T("h.genel.normal")], ["kilitli", T("a.ayarMenusu.kilitli")]],
    degisince: function (v) { dz.deneme.rol = v; dzCiz(); } });
  var kapat = Parca.dugme({ yazi: T("a.duzenleyici.denemeyiKapat"), simge: "kapat", sadeceSimge: true, tur: "kucuk", sinif: "dz-dene", tikla: function () { dz.deneme = null; dzCiz(); } });
  // Seçili cihazın boyu ve rolüyle sormadan açılır (13.12 not 27); başka ekran ya da rol bu düğmenin arkasında
  var ayar = el("div", { sinif: "dz-deneme-ayar" + (dz.deneme.ayar ? "" : " gizli") }, [boy, rolSec]);
  var ayarAc = Parca.dugme({ yazi: T("a.duzenleyici.denemeBaska"), simge: "ayar", sadeceSimge: true, tur: "kucuk", sinif: "dz-deneme-ac", tikla: function () {
    dz.deneme.ayar = !dz.deneme.ayar; ayar.classList.toggle("gizli", !dz.deneme.ayar); ayarAc.setAttribute("aria-expanded", String(!!dz.deneme.ayar)); } });
  ayarAc.setAttribute("aria-expanded", String(!!dz.deneme.ayar));
  var k = el("div", { sinif: "dz-kolon", "data-deneme": dk }, [el("div", { sinif: "dz-etiket" }, [el("b", { metin: d.id ? c.ad : TUR_ADLARI[d.c.tur] }), " · " + T("a.duzenleyici.denemeIslemCalismaz"), ayarAc, kapat]),
    ayar, kasa]);
  return k;
}
// Düğme almayan sayfa (13.12 not 3): tek sanal cihaz, içinde panel; bilgi satırı öbür sayfalardaki gibi
function dzHazirPanelCiz(c, p, panel) {
  var sahne = $("dzSahne"); sahne.innerHTML = "";
  var yb = Parca.sanalCihazYerlesim({ en: sahne.clientWidth, boy: Math.max(320, innerHeight - 330), cihazlar: [cihazYerlesimBilgisi(c, dz.durum)] });
  var cer = cerceveCiz(c, dz.durum, duzenAl(c, dz.durum), p, false, yb.s, panel);
  sahne.appendChild(el("div", { sinif: "dz-ikili" }, [el("div", { sinif: "dz-kolon dz-hazir" }, [cer.kasa])]));
  $("dzBilgi").textContent = c.ad + " · " + cihazDurumlari(c).filter(function (d) { return d[0] === dz.durum; })[0][1];
  $("dzBilgi").title = cer.o.g + "×" + cer.o.y;
}
// Panel türleri (P4, 14.12): Paneller listesinde her satırda tür simgesi + tür adı; "Panel ekle" penceresinde tür adı ve bir satır açıklama.
// Sıra, ekleme penceresindeki sıradır. tur: sayfaEkle'ye giden tür ("" = yayın düğmeleri sayfası).
var PANEL_TURLERI = [
  { tur: "", simge: "canli", ad: "a.duzenleyici.turYayin", aciklama: "a.duzenleyici.turYayinAciklama" },
  { tur: "makro", simge: "klavye", ad: "a.duzenleyici.turMakro", aciklama: "a.duzenleyici.turMakroAciklama" },
  { tur: "dokunmatik", simge: "dokunmatik", ad: "a.dokunmatikPanel.sayfaEkle", aciklama: "a.duzenleyici.turDokunmatikAciklama" },
  { tur: "pencereler", simge: "ekran", ad: "a.pencerelerPaneli.sayfaEkle", aciklama: "a.duzenleyici.turPencerelerAciklama" },
  { tur: "baslat", simge: "oynat", ad: "a.baslatPaneli.sayfaEkle", aciklama: "a.duzenleyici.turBaslatAciklama" }];
function panelTurBilgisi(p) { var t = p && p.tur || ""; return PANEL_TURLERI.filter(function (x) { return x.tur === t; })[0] || PANEL_TURLERI[0]; }
// "Panel ekle" penceresi: türler adıyla ve bir satır açıklamayla; seçilen tür bugünkü gibi eklenir (sayfaEkle; hazır paneller birer tane)
// Ekranın ortasında açılır (motorun Parca.pencere'si; P4 ek, karar 14.12: yan panel sağdan çıkıp düğmeden çok uzak duruyordu)
function panelEklePenceresi() {
  var perde = Parca.pencere({ baslik: T("a.duzenleyici.panelEkle"), carpi: true, sinif: "panel-ekle-pencere",
    icerik: PANEL_TURLERI.map(function (t) {
      return Parca.satir({ simge: t.simge, ad: T(t.ad), alt: T(t.aciklama), sinif: "panel-tur", tikla: function () { perde.kapat(); sayfaEkle(t.tur); } });
    }) });
}
function dzCizPaneller(c) {
  var p = dzSayfa(), canli = duzenAl(c, dz.durum), taslak = dzTaslak(c, dz.durum), anaD = anaDurus(c), anaT = null;
  // Ana dışı duruş (Z7 not 43): elle değiştirilmediyse ana duruşun taslağından yeniden türer (her çizimde; ana değişince bu da değişir),
  // elle değiştirildiyse (yerlerin imzası türetilenden farklı) yerleri korunur, sütun ve boşluk ana duruşa uyar
  if (dz.durum !== anaD) {
    anaT = dzTaslak(c, anaD);
    V.sayfalar.forEach(function (x) { if (dugmeSayfasiMi(x)) dzSayfaHazirla(duzenAl(c, anaD), anaT, x); });
    if (taslak.turev ? !turevSaglam(taslak) : durusKendiMi(taslak)) durusUydur(c, dz.durum, taslak, anaT);
    else {
      taslak = V.taslaklar[duzenAnahtar(c, dz.durum)] = duzenTuret(c, dz.durum, anaT, taslak);
      if (parcaBoylariniUygula(taslak, duzenOlcu(taslak, durumOlcu(c, dz.durum).g, durumOlcu(c, dz.durum).y, cihazSade(c), anaKare(c, anaT)))) taslak.turev = yerImza(taslak.sayfalar);
    }
  }
  // Eski kayıtta (ya da boşluk büyüyünce) bu cihazda dokunulamayacak kadar çok sütun: taslak sığan en çok sütuna iner (kaydedilmemiş değişiklik olarak görünür)
  var enCok = enCokSutun(c, dz.durum, taslak.bosluk);
  if (taslak.sutun > enCok) sutunDegistir(taslak, enCok);
  if (parcaBoylariniUygula(taslak, duzenOlcu(taslak, durumOlcu(c, dz.durum).g, durumOlcu(c, dz.durum).y, cihazSade(c), anaT ? anaKare(c, anaT) : 0))) { kaydet(); deckCiz(); }
  var yerler = dzSayfaHazirla(canli, taslak, p);
  dz.yerler = yerler;

  // --- Araç çubuğu
  var ss = $("dzSayfalar"); ss.innerHTML = "";
  // Her sekmede sayfanın rengi (telefondaki şeritte bu renk görünür). Seçili sekmeye tekrar tıklayınca renk seçilir.
  V.sayfalar.forEach(function (x) {
    var secili = x.id === p.id, cl = cihazSayfaListesi(c), yok = cl.length > 0 && cl.indexOf(x.id) < 0, tr = panelTurBilgisi(x), trAd = T(tr.ad);
    var sekme = ss.appendChild(el("button", { sinif: "sayfa-satir" + (secili ? " secili" : "") + (yok || x.gizli ? " bu-cihazda-yok" : ""), "data-birak": "sayfa:" + x.id, // parca-istisna: sürüklenen sayfa satırı (bırakma hedefi)
      // İpucu sadece durum (gizli / bu cihazda yok); uzun anlatım alttaki satırı örtüyordu (Z3-41), anlatım Rehber'de
      title: x.gizli ? T("a.duzenleyici.gizliHicbirCihazdaGorunmuyor").trim() : yok ? T("a.duzenleyici.seciliCihazdaGorunmuyor").trim() : null, onclick: function () {
      if (dz.surukBitti) return; // sürükleme bitişi tıklama sayılmasın
      if (secili) return sayfaRengiPaneli(x);
      dz.sayfaId = x.id; dz.secili = null; dzCiz();
    } }, [sayfaNoktasi(x), simge(tr.simge),
      // Tür adı adın altında (KARAR 14.12: simge tek başına bırakılmaz); ad türün adıyla başlıyorsa ("Pencereler" / "Pencereler paneli") tekrar yazılmaz
      el("span", { sinif: "sayfa-ad" }, [x.gizli ? T("a.duzenleyici.adGizli", { ad: x.ad }) : x.ad,
        trAd.toLocaleLowerCase().indexOf(x.ad.toLocaleLowerCase()) === 0 ? null : el("small", { sinif: "sayfa-tur", metin: trAd })]),
      el("span", { sinif: "sayfa-tutamak", "aria-hidden": "true", metin: "⠿" })]));
    sekme.addEventListener("pointerdown", function (e) { sayfaSurukleBasla(e, x); });
  });
  // Beş yazısız "+" yerine tek, yazılı "Panel ekle" (P4): türler pencerede adıyla ve bir satır açıklamayla
  ss.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.duzenleyici.panelEkle"), simge: "arti", sinif: "tam-genis dz-panel-ekle", tikla: panelEklePenceresi })]));
  var yy = $("dzYon"); yy.innerHTML = "";
  yy.appendChild(Parca.secim({ secenekler: cihazDurumlari(c), deger: dz.durum, etiket: T("h.dzPaneller.durus"), sinif: "tam", degisince: function (d) { dz.durum = d; dz.secili = null; dzCiz(); } }));

  // Dokunmatik yüzey sayfası (E): düğme almaz; çerçevede panelin kendisi işlevsiz (bilgisayarda dokunmak fareyi oynatmasın)
  // Pencereler paneli (L), Başlat paneli (Z7 B2): düğme almaz; panelin kendisi işlevsiz (bilgisayarda dokunmak pencere taşımasın,
  // program açmasın, fareyi oynatmasın), sanal cihazın içinde telefondaki genişlikte (13.12 not 3)
  if (p && (p.tur === "dokunmatik" || p.tur === "pencereler" || p.tur === "baslat")) {
    var hs = { dokunmatik: "dokunmatik", baslat: "oynat", pencereler: "ekran" }[p.tur];
    var hy = { dokunmatik: "a.dokunmatikPanel.dugmeAlmaz", baslat: "a.baslatPaneli.dugmeAlmaz", pencereler: "a.pencerelerPaneli.dugmeAlmaz" }[p.tur];
    $("dzPalet").innerHTML = "";
    $("dzPalet").appendChild(Parca.bos({ simge: hs, baslik: T(hy) }));
    dzHazirPanelCiz(c, p, p.tur === "dokunmatik" ? Parca.dokunmatikPanel({ islevsiz: true }) : pencerelerOnizleme(p.tur));
    return;
  }
  // --- Palet: en üstte arama, altında düğme listesi. Bu sayfanın yerleşmemiş düğmeleri kendi gruplarında durur (ayrı öbek yok; 13.12 not 44)
  var pl = $("dzPalet"); pl.innerHTML = "";
  var araAlan = Parca.alan({ etiket: T("a.duzenleyici.dugmeAra"), etiketGizli: true, tur: "search", yerTutucu: T("a.duzenleyici.dugmeAra2"), deger: dz.arama || "" }), ara = araAlan.girdi;
  var kutu = el("div");
  function kutuCiz() {
    kutu.innerHTML = "";
    var q = (dz.arama || "").toLocaleLowerCase(Dil.aktif());
    var disarida = p.dugmeler.filter(function (d) { return !yerler[d.id]; });
    kutu.appendChild(kutuphaneListesi(dz.arama, function (k) {
      if (disarida.indexOf(k) >= 0) return paletOgesi(k, (GOREVLER[(k.gorev || {}).tur] || {}).ad || "", function (yer) { var d2 = dzSayfa().dugmeler.filter(function (x) { return x.id === k.id; })[0] || k; if (grupMu(d2)) yer.cer = 1; dz.yerler[d2.id] = yer; dz.secili = d2.id; return d2; }, true);
      return paletOgesi(k, k.alt, function (yer) { var d = kutuphanedenDugme(k); d.w = yer.w; d.h = yer.h; d.taslakta = true; dzSayfa().dugmeler.push(d); dz.yerler[d.id] = yer; dz.secili = d.id; return d; });
    }, sayfaTuru(p), disarida));
    if (q && !kutu.querySelector(".palet-oge")) kutu.appendChild(el("p", { sinif: "bilgi", metin: T("a.duzenleyici.eslesenDugmeYok", { arama: dz.arama }) }));
  }
  ara.oninput = function () { dz.arama = ara.value; kutuCiz(); };
  // En üstte tek durum satırı (DK 2: bağlı olmayan program; listenin ortasında durum yazısı yok), altında arama
  // Arama kutusunun yanında kalem (DK 5: kendi kategorilerin; tanım yazamayan cihazda yok)
  pl.appendChild(el("div", { sinif: "dz-ara" }, [kutAramaSatiri(araAlan)])); kutuCiz(); pl.appendChild(kutu);

  // --- İki çerçeve: solda taslak (düzenlenir), sağda cihazda şu an kullanılan
  var sahne = $("dzSahne");
  // Yeniden çizerken kaydırma yerini koru (çerçevenin içi ve sayfanın kendisi); yoksa her tıkta en üste atlıyordu
  var bolumEl = $("bolum-duzen"), sayfaKay = bolumEl.scrollTop;
  var cerKay = Array.prototype.map.call(sahne.querySelectorAll(".kaydir-alan"), function (k) { return k.scrollTop; });
  yerlestir(sahne, { boyAz: sahne.offsetHeight });
  // İki cihazın ölçeği ve yan yana / alt alta düzeni tek kuraldan (Parca.sanalCihazYerlesim; TASARIM.md 7c, Z-17): sağdaki "Cihazı dene"
  // açıksa onun boyu, değilse aynı cihaz. Eski yerler, yeniden çizimden sonra yumuşak geçiş için saklanır.
  var dd = dz.deneme && GERCEK_MOD ? dzDenemeCihazi(c) : null;
  var yb = Parca.sanalCihazYerlesim({ en: sahne.clientWidth, boy: Math.max(320, innerHeight - 330),
    cihazlar: [cihazYerlesimBilgisi(c, dz.durum), dd ? cihazYerlesimBilgisi(dd.c, dd.durum) : cihazYerlesimBilgisi(c, dz.durum)] });
  var eskiKasalar = Array.prototype.map.call(sahne.querySelectorAll(".dz-kolon > .cihaz-kasa"), function (k) { return k.getBoundingClientRect(); });
  // "Cihazı dene" açıksa ve cihaz/duruş/boy/rol/ölçek aynıysa sağ sütun (canlı telefon arayüzü) yerinde kalır: her çizimde yeniden yüklenmesin
  var dk = dzDenemeAnahtar(c, yb.s), eskiIkili = sahne.querySelector(".dz-ikili"), eskiSag = eskiIkili && eskiIkili.children[1];
  var sagKalir = !!dk && !!eskiSag && eskiSag.getAttribute("data-deneme") === dk;
  if (!sagKalir) sahne.innerHTML = ""; // çerçeve belgeden bir an bile çıkarılırsa yeniden yüklenir: kalırken dokunulmaz
  var sol = cerceveCiz(c, dz.durum, taslak, p, true, yb.s);
  dz.olcek = sol.s; dz.m = sol.m; dz.yerlesimEl = sol.yer; dz.yerler = sol.yerler; dz.duzen = taslak; dz.cerceveEl = sol.cer;
  if (dz.vurgu && dz.vurgu.bitis > Date.now()) { var yeniEl = sol.yer.querySelector('[data-id="' + dz.vurgu.id + '"]'); if (yeniEl) yeniEl.classList.add("dz-yeni"); }
  // Kaydet bütün duruşları birlikte gönderir: herhangi birinde kaydedilmemiş değişiklik varsa görünür
  var farkli = cihazDurumlari(c).some(function (dd) { return dzFarkli(c, dd[0], dd[0] === dz.durum); });
  // Yerleşim araçları (DK 4): boş düğme ve sayfa geçişi listede değil, taslağın yanında küçük düğmeler
  var solKolon = el("div", { sinif: "dz-kolon" }, [el("div", { sinif: "dz-etiket" }, [el("b", { metin: T("a.duzenleyici.taslak") }), " · " + T("a.duzenleyici.buradaDuzenle"),
      yerlesimAraclari(dzAractanEkle, true, true), // KD AS-1: yazılı (ekleme düğmeleri yazısız olmaz)
      // Rozet hep yer tutar (yokken görünmez): çıkınca başlık satırı ikiye bölünüp çerçeveleri itmesin (Z-2)
      el("span", { sinif: "kaydedilmedi-rozet" + (farkli ? "" : " p-yer-tutar"), "aria-hidden": farkli ? null : "true", metin: T("a.duzenleyici.kaydedilmemisDegisiklikVar") })]), sol.kasa]);
  var sagKolon;
  if (sagKalir) sagKolon = eskiSag;
  else if (dk) sagKolon = dzDenemeKolonu(c, dk, yb.s);
  else {
    var sag = cerceveCiz(c, dz.durum, canli, p, false, yb.s);
    sagKolon = el("div", { sinif: "dz-kolon" }, [el("div", { sinif: "dz-etiket" }, [el("b", { metin: T("a.duzenleyici.cihazdaSuAn") }), " · " + T("a.duzenleyici.degistirilemez"),
      Parca.dugme({ yazi: T("a.duzenleyici.cihaziDene"), simge: "oynat", tur: "kucuk", ipucu: T("a.duzenleyici.cihaziDeneIpucu"), sinif: "dz-dene", tikla: function () { dz.deneme = { boy: "cihaz", rol: "" }; dzCiz(); } })]), sag.kasa]);
  }
  if (sagKalir) eskiIkili.replaceChild(solKolon, eskiIkili.children[0]);
  else sahne.appendChild(el("div", { sinif: "dz-ikili" }, [solKolon, sagKolon]));
  sahne.querySelector(".dz-ikili").classList.toggle("alt-alta", !yb.yanYana);
  Parca.yerDegisimiYumusat(eskiKasalar, Array.prototype.slice.call(sahne.querySelectorAll(".dz-kolon > .cihaz-kasa")));
  sahne.querySelectorAll(".kaydir-alan").forEach(function (k, i) { if (cerKay[i]) k.scrollTop = cerKay[i]; });
  yerlestir(sahne, { boyAz: null });
  bolumEl.scrollTop = sayfaKay;
  // Ad · duruş · sütun; piksel ölçüleri sadece üstüne gelince (Z3-50)
  $("dzBilgi").textContent = c.ad + " · " + cihazDurumlari(c).filter(function (d) { return d[0] === dz.durum; })[0][1] + " · " + T("a.duzenleyici.sutunSayisi", { sutun: sol.m.sut });
  $("dzBilgi").title = sol.o.g + "×" + sol.o.y + " · " + T("a.duzenleyici.sutunKare", { sutun: sol.m.sut, kare: sol.m.kare });
  durusBantCiz(c);
  var yokSay = obsteYokDugmeler().length;
  $("dzObsYok").classList.toggle("gizli", !yokSay); $("dzObsYok").textContent = T("a.duzenleyici.obsteOlmayanlariKaldir", { sayi: yokSay });
  var durAd = dz.durum === "yatay" ? T("a.duzenleyici.durumYatay") : dz.durum === "dikey" ? T("a.duzenleyici.durumDikey") : cihazDurumlari(c).filter(function (d) { return d[0] === dz.durum; })[0][1];
  // Durum düz bir satır (düğme değil; 13.12 not 25); ne yapılacağı altındaki düğmede
  $("dzDurum").textContent = T(farkli ? "a.duzenleyici.durumKaydedilmemis" : "a.duzenleyici.durumAyni", { durum: durAd });
  $("dzDurum").classList.toggle("dz-durum-bekliyor", farkli);
  Parca.sonukYap($("dzGonder"), farkli ? "" : T("a.duzenleyici.kaydetSebepAyni", { durum: durAd }));
  $("dzGeriAl").disabled = !farkli;

  // --- Izgara ayarları (taslağa uygulanır)
  // Kare boyu kendiliğinden (sütun + boşluk + ekran); sütun sayısı bu cihazda dokunulabilecek kadarla sınırlı (Z7 not 29)
  var duzen = taslak, m = sol.m, iz = $("dzIzgara"); iz.innerHTML = "";
  // Ana dışı duruşta sütun ve boşluk seçilmez: tuş boyu ana duruşla aynı, sütun bu ekrana sığan kadar (Z7 not 43)
  if (anaT) iz.appendChild(el("p", { sinif: "bilgi", metin: T("a.duzenleyici.tusBoyuAnaIleAyni", { ana: cihazDurumlari(c)[0][1].toLocaleLowerCase() }) }));
  else iz.appendChild(Parca.sayiSecici({ etiket: T("a.ayarPanelleri.sutunSayisi"), deger: duzen.sutun, min: SUTUN_EN_AZ, max: enCok,
    enCokSebep: enCok < SUTUN_EN_COK ? T("a.duzenleyici.sutunSiniri") : null, degisince: function (v) { sutunDegistir(duzen, v); dzCiz(); } }));
  if (!anaT) iz.appendChild(adimSecici(T("a.duzenleyici.boslukPx"), duzen.bosluk, 2, 24, function (v) { duzen.bosluk = v; kaydet(); dzCiz(); }, 2));
  iz.appendChild(el("p", { sinif: "bilgi", metin: T("a.duzenleyici.satirSigiyor", { sayi: m.sigan }) }));
}
