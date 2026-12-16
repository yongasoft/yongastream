// yongastream · duzenleyici-palet.js · Düzenleyici paleti: aynı işi yapan düğmeler, palet öğesi, yerleşim aracından ekleme, sütun sayısı, Düzenle penceresindeki "bu cihazdaki yeri" bölümü. Çağıran: duzenleyici.js çizimi.
"use strict";
// ---- Aynı işi yapan düğmeleri bulma ----
// Aynı işi yapan düğme: türün bütün asıl alanları aynıysa (hedef, kurgu işareti/notu, kamera konumu/sırası…). hedefUuid sadece hedefin OBS kimliği, karşılaştırmaya girmez.
var GOREV_ANAHTAR_DISI = { tur: 1, hedefUuid: 1 };
function gorevAnahtar(d) {
  var g = d.gorev || {};
  if (g.tur === "bolunmus") return "bolunmus|" + d.id;
  var alanlar = Object.keys(g).filter(function (k) { return !GOREV_ANAHTAR_DISI[k] && g[k] !== undefined && g[k] !== "" && g[k] !== null; }).sort();
  return (g.tur || "") + "|" + JSON.stringify(alanlar.map(function (k) { return [k, g[k]]; }));
}
function ayniIsiYapanlar(d, liste) { if (grupMu(d)) return []; var k = gorevAnahtar(d); return liste.filter(function (x) { return x !== d && x.id !== d.id && gorevAnahtar(x) === k; }); }
function gorevAdi(d) {
  var g = d.gorev || {}, ad = (GOREVLER[g.tur] || {}).ad || "";
  var h = g.tur === "sayfa" ? (V.sayfalar.filter(function (p) { return p.id === g.hedef; })[0] || {}).ad
    : g.tur === "makro" ? (makroBul(g.hedef) || { ad: "?" }).ad
    : g.tur === "topuz" ? (typeof topuzGorevAdi === "function" ? topuzGorevAdi(g) : T("a.topuz.topuzNo", { no: g.hedef }))
    : g.tur === "klasorOgesi" ? (typeof klasorOgesiAdi === "function" ? klasorOgesiAdi(g.hedef) : "?")
    : KONTROL_GOREV[g.tur] ? (kontrolBul(g.hedef) || { ad: "?" }).ad
    : (typeof sayimGorevMi === "function" && sayimGorevMi(g.tur)) ? (sayimBul(g.hedef) || { ad: "?" }).ad
    : g.tur === "otomasyon" ? ((V.otomasyonlar || []).filter(function (o) { return o.id === g.hedef; })[0] || { ad: "?" }).ad
    : (g.tur === "tamEkran" || g.tur === "kameraKonum") ? ((V.kameralar || []).filter(function (k) { return k.id === g.hedef; })[0] || { ad: "?" }).ad : g.hedef;
  return ad + (h ? " → " + h : "");
}
// Ekleme sonrası (13.12 not 26): ne nereye eklendi söylenir, taslakta kısa süre vurgulanır
function dzEklendi(d) {
  dz.vurgu = { id: d.id, bitis: Date.now() + 2500 };
  dzCiz();
  var t = dz.yerlesimEl && dz.yerlesimEl.querySelector('[data-id="' + d.id + '"]');
  if (t) t.scrollIntoView({ block: "nearest", inline: "nearest" });
  toast(T(grupMu(d) ? "a.duzenleyici.grupEklendi" : "a.duzenleyici.dugmeEklendi", { ad: d.yazi, sayfa: dzSayfa().ad }));
}
// Yerleşim aracından (DK 4: boş düğme, sayfa geçişi) taslağa ilk boş yere ekler; sonra taslakta sürüklenir. Aynı sayfaya geçiş zaten
// varsa paletteki gibi sorulur.
function dzAractanEkle(k) {
  var ekle = function () {
    var yer = bosYerBul(dz.yerler, Math.min(k.w || 1, dz.m.sut), k.h || 1, dz.m.sut);
    if (!yer) return toast(T("a.duzenleyici.sayfadaBosYerYok"));
    var d = kutuphanedenDugme(k); d.w = yer.w; d.h = yer.h; d.taslakta = true;
    if (grupMu(d)) { yer.cer = 1; delete d.parcalar; }
    dzSayfa().dugmeler.push(d); dz.yerler[d.id] = yer; dz.secili = d.id;
    kaydet(); deckCiz(); dzEklendi(d);
  };
  var ayni = k.sablon ? [] : ayniIsiYapanlar(k, dzSayfa().dugmeler.filter(function (x) { return dz.yerler && dz.yerler[x.id]; }));
  if (ayni.length) return onayIste(T("a.duzenleyici.buDugmeZatenVar"), T("a.duzenleyici.ayniDugmeVarMetin", { ad: ayni[0].yazi, gorev: gorevAdi(k) }), T("a.duzenleyici.yineDeEkle"), ekle);
  ekle();
}
function paletOgesi(d, alt, birakinca, sayfanin) { // sayfanin: bu sayfanın yerleşmemiş düğmesi
  var o = el("div", { sinif: "palet-oge", role: "button", tabindex: "0", "aria-label": T("a.duzenleyici.cerceveyeEkle", { ad: d.yazi }) }, [
    dugmeRengi(el("i"), d.renk, [d.resim ? el("img", { src: d.resim, alt: "" }) : simge(d.simge)]),
    el("span", { sinif: "palet-ad" }, [d.yazi, el("small", { metin: alt })])]);
  // Etiketler (köken, OBS gerekir): grup başlığının söylediği tekrarlanmaz; aramada gruplar karışınca köken de görünür
  ogeEtiketleri(d, !!dz.arama).forEach(function (e) { o.appendChild(e); });

  var metinKol = o.children[1];
  var sayfadaki = dzSayfa().dugmeler.filter(function (x) { return dz.yerler && dz.yerler[x.id]; });
  var ayni = sayfanin || d.sablon ? [] : ayniIsiYapanlar(d, sayfadaki);
  // Küçük nokta: bu cihazda yerleşmiş (yeşil) / yerleşmemiş (kırmızı); renk motorun durum rengi, ne olduğu ipucunda (13.12 not 44)
  var ipucu = ayni.length ? T("a.duzenleyici.yerlesmis", { adlar: ayni.map(function (x) { return x.yazi; }).join(", ") }) : T("a.duzenleyici.yerlesmemis");
  o.appendChild(el("b", { sinif: "palet-nokta " + (ayni.length ? "iyi" : "kotu"), role: "img", title: ipucu, "aria-label": ipucu }));
  // Adı motorun yerlestir'inden (simgeler.js, hesaplanan yer kapısı) farklı olmalı: aynı ad onu gölgeler, sürüklerken her harekette
  // pencere açılırdı (Z-1). tiklama-denetim bu tür gölgelemeyi de arar.
  function paleteEkle(yer) {
    // Onay beklerken başka cihazdan ayar gelip taslak yeniden çizilmiş olabilir (Z-4): ekleme o anki sayfaya/taslağa (dzSayfa, dz.yerler)
    // yapılır; seçilen yer bu arada dolduysa ilk boş yere
    var git = function () {
      if (cakisiyor(dz.yerler, null, yer.x, yer.y, yer.w, yer.h, dz.m.sut, grupMu(d))) { var bos = bosYerBul(dz.yerler, yer.w, yer.h, dz.m.sut); if (!bos) return toast(T("a.duzenleyici.orasiDoluBosBir")); yer = bos; }
      var dd = birakinca(yer); kaydet(); deckCiz(); dzEklendi(dd);
    };
    if (ayni.length) return onayIste(T("a.duzenleyici.buDugmeZatenVar"), T("a.duzenleyici.ayniDugmeVarMetin", { ad: ayni[0].yazi, gorev: gorevAdi(d) }), T("a.duzenleyici.yineDeEkle"), git);
    git();
  }
  function ilkBosaEkle() { var yer = bosYerBul(dz.yerler, Math.min(d.w || 1, dz.m.sut), d.h || 1, dz.m.sut); if (yer) paleteEkle(yer); else toast(T("a.duzenleyici.sayfadaBosYerYok")); }
  o.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault();
    ilkBosaEkle();
  });
  o.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    var m = dz.m, s = dz.olcek, w = Math.min(d.w || 1, m.sut), h = d.h || 1, hedef = null;
    var hay = el("div", { sinif: "tus hayalet" + (parlakMi(d.renk) ? " koyu-yazi" : ""), yer: { "--renk": d.renk, "--kare": m.kare * s + "px", en: (w * m.kare + (w - 1) * m.b) * s, boy: (h * m.kare + (h - 1) * m.b) * s, sol: e.clientX, ust: e.clientY } },
      [simge(d.simge), el("span", { sinif: "ad", metin: d.yazi })]);
    document.body.appendChild(hay);
    try { o.setPointerCapture(e.pointerId); } catch (x) {}
    function hareket(ev) {
      yerlestir(hay, { sol: ev.clientX, ust: ev.clientY });
      var r = dz.yerlesimEl.getBoundingClientRect();
      var px = (ev.clientX - r.left) / s, py = (ev.clientY - r.top) / s;
      var g = dz.yerlesimEl.querySelector(".golge");
      if (px < -m.adim || py < -m.adim || px > r.width / s + m.adim || py > r.height / s + m.adim) { hedef = null; if (g) g.remove(); return; }
      var x = Math.max(0, Math.min(m.sut - w, Math.round(px / m.adim - w / 2))), y = Math.max(0, Math.round(py / m.adim - h / 2));
      hedef = { x: x, y: y, w: w, h: h, kotu: cakisiyor(dz.yerler, null, x, y, w, h, m.sut, grupMu(d)) }; // çerçeve başka çerçevenin içine bırakılmaz
      dzGolge(x, y, w, h, hedef.kotu);
    }
    function bitti(ev) {
      o.removeEventListener("pointermove", hareket); o.removeEventListener("pointerup", bitti); o.removeEventListener("pointercancel", bitti);
      hay.remove();
      var g = dz.yerlesimEl.querySelector(".golge"); if (g) g.remove();
      // Dar ekranda (sütunlar alt alta; Z3-29) liste ile taslak aynı anda görünmez: sürüklemeden dokunmak düğmeyi ilk boş yere koyar
      // Sürüklemeden bırakılan tık: dar (tek sütun) düzende ilk boş yere konur; genişte nasıl ekleneceği söylenir (Z3-20)
      if (!hedef && ev.type === "pointerup" && Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) < m.adim * s / 2)
        return dzTekSutun() ? ilkBosaEkle() : toast(T("a.duzenleyici.surukleyipTaslagaBirak"));
      if (!hedef) return;
      if (hedef.kotu) return toast(T("a.duzenleyici.orasiDoluBosBir"));
      paleteEkle({ x: hedef.x, y: hedef.y, w: hedef.w, h: hedef.h });
    }
    o.addEventListener("pointermove", hareket); o.addEventListener("pointerup", bitti); o.addEventListener("pointercancel", bitti);
  });
  return o;
}
// Paneller sütunları alt alta mı (dar ekran; kural duzenleyici.css'te, ölçü tek yerde kalsın diye düzenden okunur)
function dzTekSutun() { var k = dz.yerlesimEl && dz.yerlesimEl.closest(".dz"); return !!k && getComputedStyle(k).gridTemplateColumns.trim().split(/\s+/).length === 1; }
function sutunDegistir(duzen, v) {
  duzen.sutun = v; var cikan = 0;
  Object.keys(duzen.sayfalar).forEach(function (pid) {
    var yerler = duzen.sayfalar[pid];
    Object.keys(yerler).forEach(function (id) {
      var y = yerler[id];
      if (y.w > v) y.w = v;
      if (y.x + y.w > v || cakisiyor(yerler, id, y.x, y.y, y.w, y.h, v)) {
        delete yerler[id];
        var yeni = bosYerBul(yerler, y.w, y.h, v); if (yeni) yerler[id] = yeni; else cikan++;
      }
    });
  });
  kaydet(); deckCiz();
  if (cikan) toast(T("a.duzenleyici.dugmeSigmadi", { sayi: cikan }));
}
// Parçaların en küçük boyu (Z7 not 29): düzende en küçük boyun altında kalan parça (eski kayıt, sütun/boşluk değişimi, 1×1 bırakılan)
// yerinde büyütülür; yer yoksa ilk boş yere taşınır; o da yoksa olduğu gibi kalır (içeriği motorun sadeleştirmesiyle görünür). Değişen varsa true.
function parcaBoylariniUygula(duzen, m) {
  var degisti = false;
  Object.keys(duzen.sayfalar || {}).forEach(function (pid) {
    var p = V.sayfalar.filter(function (x) { return x.id === pid; })[0], yerler = duzen.sayfalar[pid]; if (!p) return;
    p.dugmeler.forEach(function (d) {
      var y = yerler[d.id]; if (!y || grupMu(d)) return;
      var ek = parcaEnKucuk(d, m), w = Math.max(y.w, ek.w), h = Math.max(y.h, ek.h); if (w === y.w && h === y.h) return;
      if (y.x + w <= m.sut && !cakisiyor(yerler, d.id, y.x, y.y, w, h, m.sut)) { y.w = w; y.h = h; degisti = true; return; }
      var eski = yerler[d.id]; delete yerler[d.id];
      var yeni = bosYerBul(yerler, w, h, m.sut);
      yerler[d.id] = yeni || eski; if (yeni) degisti = true;
    });
  });
  return degisti;
}
// Düzenle penceresindeki "bu cihazdaki yeri" bölümü (P4, 14.12): eski "Seçili düğme" kartının içi (bu cihazdaki boyut, aynı işi yapanlar,
// Bu cihazdan kaldır). Sadece Paneller'de, taslakta yeri olan düğme/çerçeve için; panelden ya da telefondan açılınca yok (null).
function dzYerBolumu(d) {
  if (typeof aktifBolum === "undefined" || aktifBolum !== "duzen" || !dz.yerler || !dz.yerler[d.id] || dzSayfa().dugmeler.indexOf(d) < 0) return null;
  var k = el("div", { sinif: "kart dz-yer-bolum" });
  function ciz() {
    var p = dzSayfa(), y = dz.yerler && dz.yerler[d.id], m = dz.m; k.innerHTML = "";
    if (!y || !m) return;
    var ek = grupMu(d) ? { w: 1, h: 1 } : parcaEnKucuk(d, m); // parçanın en küçük boyu (cihazlar.js PARCA_EN_KUCUK)
    k.appendChild(el("h2", { metin: T("a.duzenleyici.buCihazdaYeri", { cihaz: (dzCihaz() || {}).ad || "" }) }));
    function boyut(w, h) {
      w = Math.min(w, m.sut - y.x);
      if (cakisiyor(dz.yerler, d.id, y.x, y.y, w, h, m.sut)) { toast(T("a.duzenleyici.buBoyutIcinYer2")); dzCiz(); ciz(); return; }
      y.w = w; y.h = h; kaydet(); deckCiz(); dzCiz(); ciz();
    }
    // Büyüyebileceği en çok boy: sağ kenar ve yandaki/alttaki dolu kare (Z3-41: "+" sessizce bir şey yapmıyordu; artık sebebini söyler)
    var enCokW = y.w, enCokH = y.h;
    while (enCokW < m.sut - y.x && !cakisiyor(dz.yerler, d.id, y.x, y.y, enCokW + 1, y.h, m.sut)) enCokW++;
    while (enCokH < 8 && !cakisiyor(dz.yerler, d.id, y.x, y.y, y.w, enCokH + 1, m.sut)) enCokH++;
    var engel = T("a.duzenleyici.buBoyutIcinYer");
    k.appendChild(el("div", { sinif: "ikili" }, [
      Parca.sayiSecici({ etiket: T("a.ayarPanelleri.genislikKare"), deger: y.w, min: Math.min(ek.w, y.w), max: enCokW, enCokSebep: enCokW < m.sut - y.x ? engel : null, degisince: function (v) { boyut(v, y.h); } }),
      Parca.sayiSecici({ etiket: T("a.ayarPanelleri.yukseklikKare"), deger: y.h, min: Math.min(ek.h, y.h), max: enCokH, enCokSebep: enCokH < 8 ? engel : null, degisince: function (v) { boyut(y.w, v); } })]));
    var esl = ayniIsiYapanlar(d, p.dugmeler.filter(function (x) { return dz.yerler[x.id]; }));
    if (esl.length) k.appendChild(el("div", { sinif: "ayni-liste" }, [el("b", { metin: T("a.duzenleyici.ayniDahaVar", { sayi: esl.length }) + " " }), esl.map(function (x) { return "“" + x.yazi + "”"; }).join(", ")]));
    k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
      Parca.dugme({ yazi: T("a.duzenleyici.buCihazdanKaldir"), simge: "geriAl", sinif: "dz-yer-kaldir", tikla: function () { panelKapat(); seciliTus = null; dzKaldir(d); } })]));
  }
  ciz();
  return k;
}
// Grup çerçevesinin Düzenle penceresi (P4): başlık, bu cihazdaki yeri, tamamen sil
function dzGrupPaneli(d) {
  var baslik = Parca.alan({ etiket: T("a.duzenleyici.cerceveBasligi"), deger: d.yazi, enFazla: 32, degisince: function (v) {
    v = (v || "").trim(); if (!v) return; d.yazi = v; kaydet(); deckCiz(); dzCiz(); } });
  panelAc(T("a.duzenleyici.cerceveyiDuzenle"), [
    baslik,
    dzYerBolumu(d),
    Parca.dugme({ yazi: T("a.duzenleyici.tamamenSil"), simge: "cop", tur: "tehlike", sinif: "tam-genis", tikla: function () { dugmeSil(d, dzSayfa()); } }),
    el("div", { sinif: "panel-alt" }, [el("div", { sinif: "satir" }, [Parca.dugme({ yazi: T("a.dugmePaneli.bitti"), tur: "ana", tikla: function () { panelKapat(); seciliTus = null; deckCiz(); } })])])
  ]);
  seciliTus = d.id; // silinince pencere de kapansın (dugmeSil)
}
