// yongastream · duzenleyici-taslak.js · Düzenleyici taslağındaki düğmeler: grup çerçevesi, seçme, sağ tık menüsü, taşıma, boyutlandırma, kaldırma. Çağıran: duzenleyici.js (dzCizPaneller).
"use strict";
// Grup çerçevesi (Topuz 2): Parca.grupCercevesi; düğme gibi seçilir, taşınır (içindekilerle), boyutlanır, kaldırılır
function dzGrup(d, yerler, m, duzenlenebilir) {
  var y = yerler[d.id];
  var t = Parca.grupCercevesi({ baslik: d.yazi, sinif: duzenlenebilir ? "p-grup-secilir" + (dz.secili === d.id ? " secili secili-dz" : "") : "",
    oz: { role: duzenlenebilir ? "button" : null, tabindex: duzenlenebilir ? "0" : null, "data-id": duzenlenebilir ? d.id : null,
      "aria-label": T("a.duzenleyici.dugmeAria", { ad: d.yazi, w: y.w, h: y.h }) },
    konum: { left: y.x * m.adim + "px", top: y.y * m.adim + "px", width: (y.w * m.kare + (y.w - 1) * m.b) + "px", height: (y.h * m.kare + (y.h - 1) * m.b) + "px", "--bosluk": m.b + "px" } });
  return duzenlenebilir ? dzTusOlaylari(t, d, y, yerler, m) : t;
}
// Taslakta yer değiştirme (ok tuşları): çerçeve içindekilerle birlikte gider. Dönüş: yer uygun muydu
function dzYerDene(d, nx, ny) {
  var y = dz.yerler[d.id], m = dz.m, ic = grupMu(d) ? grupIcindekiler(dz.yerler, d.id) : [];
  if (grupTasimaKotu(dz.yerler, d.id, ic, nx - y.x, ny - y.y, m.sut)) return false;
  ic.forEach(function (k) { dz.yerler[k].x += nx - y.x; dz.yerler[k].y += ny - y.y; });
  y.x = nx; y.y = ny; return true;
}
// Çerçeve taşınırken içindekiler de aynı kadar kayar: yeni yerde çakışma var mı
function grupTasimaKotu(yerler, id, ic, dx, dy, sut) {
  var g = yerler[id], gecici = {};
  Object.keys(yerler).forEach(function (k) { gecici[k] = yerler[k]; });
  ic.forEach(function (k) { var o = yerler[k]; gecici[k] = { x: o.x + dx, y: o.y + dy, w: o.w, h: o.h }; });
  return cakisiyor(gecici, id, g.x + dx, g.y + dy, g.w, g.h, sut);
}
function dzTus(d, yerler, m, duzenlenebilir, sayfa) {
  if (grupMu(d)) return dzGrup(d, yerler, m, duzenlenebilir);
  var y = yerler[d.id], resimli = !!d.resim, tam = resimli && d.resimTam;
  // Panel düğmesi parçası (Parca.panelDugmesi): panelde nasıl görünüyorsa önizlemede de aynı
  var t = Parca.panelDugmesi({ dugme: d, kap: "div", sinif: dz.secili === d.id ? "secili-dz" : "", tur: (d.gorev || {}).tur === "makro" ? "makro" : null, etiket: T("a.duzenleyici.dugmeAria", { ad: d.yazi, w: y.w, h: y.h }),
    oz: { role: duzenlenebilir ? "button" : null, tabindex: duzenlenebilir ? "0" : null, "data-id": duzenlenebilir ? d.id : null },
    konum: { left: y.x * m.adim + "px", top: y.y * m.adim + "px", width: (y.w * m.kare + (y.w - 1) * m.b) + "px", height: (y.h * m.kare + (y.h - 1) * m.b) + "px" } });
  // Tek sayaç düğmesi panelde nasıl görünecekse öyle (sayaclar.js)
  if (typeof sayimTekMi === "function" && sayimTekMi(d)) {
    var dikey = y.w === 1 && y.h >= 2;
    t.textContent = ""; sayimTekIcerik(d, dikey).forEach(function (c) { t.appendChild(c); });
    t.classList.add("sayim-tek"); if (dikey) t.classList.add("dikey");
  }
  // Bölünmüş düğme: panelde göründüğü gibi, parçalar çalışmaz (bolunmus.js)
  if (typeof bolunmusMu === "function" && bolunmusMu(d)) {
    t.textContent = ""; if (tam) t.appendChild(el("img", { sinif: "tus-resim", src: d.resim, alt: "" }));
    t.appendChild(bolunmusParcasi(d, y.w * m.kare + (y.w - 1) * m.b, y.h * m.kare + (y.h - 1) * m.b, true)); t.classList.add("medya-tus");
  }
  // Medya düğmesi: panelde göründüğü gibi, düğmeleri çalışmaz (medya.js)
  if (typeof medyaTekMi === "function" && medyaTekMi(d)) {
    t.textContent = ""; if (tam) t.appendChild(el("img", { sinif: "tus-resim", src: d.resim, alt: "" }));
    t.appendChild(medyaParcasi(d, true)); t.classList.add("medya-tus");
  }
  // Görev çubuğu: panelde göründüğü gibi, basınca bir şey olmaz (widgetlar.js)
  if (typeof gorevCubuguMu === "function" && gorevCubuguMu(d)) {
    t.textContent = ""; if (tam) t.appendChild(el("img", { sinif: "tus-resim", src: d.resim, alt: "" }));
    t.appendChild(gorevCubuguParcasi(d, true)); t.classList.add("medya-tus");
  }
  // Görevler düğmesi: panelde göründüğü gibi, maddelere dokunulmaz (listeler.js)
  if (typeof gorevListesiMi === "function" && gorevListesiMi(d)) {
    t.textContent = ""; if (tam) t.appendChild(el("img", { sinif: "tus-resim", src: d.resim, alt: "" }));
    t.appendChild(gorevParcasi(d, true)); t.classList.add("medya-tus");
  }
  var esler = ayniIsiYapanlar(d, (sayfa || dzSayfa()).dugmeler.filter(function (x) { return yerler[x.id]; }));
  if (esler.length) t.appendChild(el("span", { sinif: "ayni-rozet", title: T("a.duzenleyici.ayniIsiYapan", { adlar: esler.map(function (x) { return x.yazi; }).join(", ") }), metin: T("a.duzenleyici.ayniKat", { sayi: esler.length + 1 }) }));
  if (!duzenlenebilir) return t;
  return dzTusOlaylari(t, d, y, yerler, m);
}
function dzTusOlaylari(t, d, y, yerler, m) {
  t.appendChild(el("span", { sinif: "boyut-etiket", metin: y.w + "×" + y.h }));
  t.addEventListener("pointerdown", function (e) { if (e.button && e.button !== 0) return; e.preventDefault(); dzTasiBasla(e, d, t); });
  t.addEventListener("keydown", function (e) {
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); return dzKaldir(d); }
    if (e.key === "Enter") { e.preventDefault(); return dzMenuAc(d, t); }
  });
  t.addEventListener("contextmenu", function (e) { e.preventDefault(); dz.secili = d.id; dzMenuAc(d, t); });
  t.addEventListener("keydown", function (e) {
    var yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!yon) return; e.preventDefault();
    var nx = y.x + yon[0], ny = y.y + yon[1];
    if (dzYerDene(d, nx, ny)) { kaydet(); dz.secili = d.id; dzCiz(); var n = dz.yerlesimEl.querySelector('[data-id="' + d.id + '"]'); if (n) n.focus(); }
  });
  return t;
}
function dzKaldir(d) {
  dzMenuKapat();
  var y = dz.yerler[d.id]; if (!y) return;
  var yedek = JSON.parse(JSON.stringify(y));
  delete dz.yerler[d.id]; dz.duzen.elle = true; dz.secili = null; kaydet(); dzCiz();
  Parca.bildirim(T("a.duzenleyici.buCihazdanKaldirildi", { ad: d.yazi }), { geriAl: function () { dz.yerler[d.id] = yedek; dz.secili = d.id; kaydet(); dzCiz(); } });
}
// Seçili düğmeden çıkış (Z7 not 30): boş yere dokunma, Esc ve Kaydet seçimi bırakır. Sadece seçim kalkar;
// taslaktaki kaydedilmemiş değişiklik olduğu gibi kalır.
function dzSecimBirak() { if (!dz.secili) return false; dz.secili = null; dzMenuKapat(); dzCiz(); return true; }
// Taslaktaki düğmeler ve açık pencere dışında ekranın herhangi bir yerine tıklamak seçimi bırakır (Z7 not 42). Karar basışta
// verilir (o anki seçim), bırakma tıklamanın kendi işi bittikten sonra yapılır: yeniden çizim tıklanan düğmeyi tıklama gelmeden silmesin.
// Açık pencere/menü varken dokunuş onundur (dışına basmak onu kapatır, seçimi değil).
var DZ_SECIMDE_KALIR = ".yerlesim [data-id], .dz-menu, .onay-perde, .p-pencere, #katman, #toast"; // #katman: Düzenle penceresi ve perdesi (P4)
document.addEventListener("pointerdown", function (e) {
  dz.disTik = dz.secili && aktifBolum === "duzen" && (!e.button || e.button === 0) && !document.querySelector(".dz-menu, .onay-perde")
    && !(e.target.closest && e.target.closest(DZ_SECIMDE_KALIR)) ? dz.secili : null;
}, true);
document.addEventListener("pointerup", function () {
  var id = dz.disTik; if (!id) return; dz.disTik = null;
  // Bu dokunuş başka bir şey seçtiyse (soldaki listeden taslağa bırakılan yeni düğme) o seçim kalır; bir menü ya da pencere açtıysa
  // (ör. "Boş düğme ekle" menüsü) seçim de kalır: bırakmak yeniden çizip menüyü kapatırdı
  setTimeout(function () { if (aktifBolum === "duzen" && dz.secili === id && !document.querySelector(".dz-menu, .onay-perde")) dzSecimBirak(); }, 0);
});
document.addEventListener("keydown", function (e) {
  // Açık pencere/menü varsa Esc önce onu kapatır (Parca katman yığını preventDefault yapar)
  if (e.key !== "Escape" || e.defaultPrevented || aktifBolum !== "duzen" || document.querySelector(".dz-menu")) return;
  if (dzSecimBirak()) e.preventDefault();
});
function dzMenuKapat() { var m = document.querySelector(".dz-menu"); if (m && m.kapat) m.kapat(); else if (m) m.remove(); }
// Sağ tık "İşlevi düzenle": makro düğmesinde makronun, tekerlek/kaydırıcıda onun penceresi; makrosu/tanımı yoksa yenisi açılır
// ve kaydedilince bu düğmeye bağlanır (dugmePaneli'ndeki "+ Yeni makro" ile aynı işlevler). OBS ve diğer görevlerde null: satır yok.
function dzIslevAc(d) {
  var g = d.gorev || {}, hedef = (GOREVLER[g.tur] || {}).hedef;
  var bitti = function () { kaydet(); deckCiz(); dzCiz(); };
  if (hedef === "makro") {
    var mk = makroBul(g.hedef);
    return mk ? function () { makroDuzenle(mk, false, bitti); }
      : function () { makroDuzenle({ id: yeniId(), ad: "", adimlar: [] }, true, function (m) { d.gorev = { tur: "makro", hedef: m.id }; bitti(); }); };
  }
  if (hedef === "sayac" && typeof sayimDuzenle === "function") {
    var st = sayimTanimBul(g.hedef);
    return st ? function () { sayimDuzenle(st, false, bitti); }
      : function () { sayimDuzenle(yeniSayim(), true, function (t) { d.gorev = { tur: g.tur, hedef: t.id }; bitti(); }); };
  }
  if (hedef === "topuz" && typeof topuzAtamaAc === "function") return function () { topuzAtamaAc(g.hedef || "1"); };
  if (hedef === "kontrol") {
    var kk = kontrolBul(g.hedef);
    return kk && kk.tur === g.tur ? function () { kontrolDuzenle(kk, false, bitti); }
      : function () { kontrolDuzenle(yeniKontrol(g.tur), true, function (k) { d.gorev = { tur: k.tur, hedef: k.id }; d.simge = k.tur; bitti(); }); };
  }
  return null;
}
function dzMenuAc(d, t) {
  if (grupMu(d)) return Parca.menu({ yer: t, etiket: T("a.duzenleyici.menusuEtiket", { ad: d.yazi }), ogeler: [
    { yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", tikla: function () { dzGrupPaneli(d); } },
    { yazi: T("a.duzenleyici.buCihazdanKaldir"), simge: "geriAl", tikla: function () { dzKaldir(d); } },
    { yazi: T("a.duzenleyici.tamamenSil"), simge: "cop", tehlike: true, tikla: function () { dugmeSil(d, dzSayfa()); } }] });
  var islev = dzIslevAc(d);
  Parca.menu({ yer: t, etiket: T("a.duzenleyici.menusuEtiket", { ad: d.yazi }), ogeler: [
    // "Düzenle" (P4): düğmenin bütün ayarları ve bu cihazdaki yeri tek pencerede (dugme-paneli.js + dzYerBolumu)
    { yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", tikla: function () { dugmePaneli(d); } },
    islev ? { yazi: T("a.duzenleyici.isleviDuzenle"), simge: "ayar", tikla: islev } : null,
    { yazi: T("a.duzenleyici.kopyasiniYaninaKoy"), simge: "kopyala", tikla: function () {
      var p = dzSayfa(), k = parcaKimlikleriYenile(JSON.parse(JSON.stringify(d))); k.id = yeniId(); p.dugmeler.push(k);
      var y = dz.yerler[d.id], yer = bosYerBul(dz.yerler, y.w, y.h, dz.m.sut); if (yer) dz.yerler[k.id] = yer; dz.secili = k.id; kaydet(); dzCiz(); } },
    { yazi: T("a.duzenleyici.buCihazdanKaldir"), simge: "geriAl", tikla: function () { dzKaldir(d); } },
    { yazi: T("a.duzenleyici.tamamenSil"), simge: "cop", tehlike: true, tikla: function () { dugmeSil(d, dzSayfa()); } }
  ] });
}
function dzGolge(x, y, w, h, kotu) {
  var m = dz.m, g = dz.yerlesimEl.querySelector(".golge");
  if (!g) { g = el("div", { sinif: "golge" }); dz.yerlesimEl.appendChild(g); }
  g.className = "golge" + (kotu ? " kotu" : "");
  yerlestir(g, { sol: x * m.adim, ust: y * m.adim, en: w * m.kare + (w - 1) * m.b, boy: h * m.kare + (h - 1) * m.b });
}
function dzTasiBasla(e, d, t) {
  var y = dz.yerler[d.id], m = dz.m, s = dz.olcek, sx = e.clientX, sy = e.clientY, oynadi = false, hedef = { x: y.x, y: y.y, kotu: false };
  // Grup çerçevesi içindekilerle birlikte taşınır (Topuz 2)
  var ic = grupMu(d) ? grupIcindekiler(dz.yerler, d.id) : [];
  var icEl = ic.map(function (k) { return dz.yerlesimEl.querySelector('[data-id="' + k + '"]'); }).filter(Boolean);
  dz.secili = d.id;
  dz.yerlesimEl.querySelectorAll(".secili-dz").forEach(function (n) { n.classList.remove("secili-dz"); }); t.classList.add("secili-dz");
  try { t.setPointerCapture(e.pointerId); } catch (x) {}
  // Sürüklenen düğme telefon ekranının (görünen düğme alanı) sınırında durur, dışarı taşıp kesilmez; imleç çerçevenin dışındaysa o kenarda
  // "bırakınca bu cihazdan kalkar" hâlinde (.disari) görünür (Z-7). Sınır ölçüleri başta bir kez alınır.
  var r0 = t.getBoundingClientRect(), alan = t.closest(".kaydir-alan"), sn = (alan || dz.cerceveEl).getBoundingClientRect(), pay = 4;
  var sinirla = function (v, az, cok) { return Math.max(az, Math.min(cok, v)); };
  function hareket(ev) {
    var dx = (ev.clientX - sx) / s, dy = (ev.clientY - sy) / s;
    if (!oynadi && Math.hypot(dx * s, dy * s) < 8) return;
    var gx = sinirla(ev.clientX - sx, sn.left + pay - r0.left, sn.right - pay - r0.right), gy = sinirla(ev.clientY - sy, sn.top + pay - r0.top, sn.bottom - pay - r0.bottom);
    oynadi = true; t.classList.add("tasiniyor"); yerlestir(t, { kaydir: "translate(" + gx / s + "px," + gy / s + "px)" });
    icEl.forEach(function (n) { n.classList.add("tasiniyor"); yerlestir(n, { kaydir: "translate(" + gx / s + "px," + gy / s + "px)" }); });
    hedef.x = Math.max(0, Math.min(m.sut - y.w, Math.round(y.x + dx / m.adim)));
    hedef.y = Math.max(0, Math.round(y.y + dy / m.adim));
    // Çerçevenin dışına (ya da soldaki listeye) sürüklenirse bırakınca bu cihazdan kalkar
    var cr = dz.cerceveEl.getBoundingClientRect();
    hedef.disari = ev.clientX < cr.left - 10 || ev.clientX > cr.right + 10 || ev.clientY < cr.top - 10 || ev.clientY > cr.bottom + 10;
    hedef.kotu = !hedef.disari && grupTasimaKotu(dz.yerler, d.id, ic, hedef.x - y.x, hedef.y - y.y, m.sut);
    // Başka bir düğmenin üstüne bırakılıyorsa ikisi yer değiştirir (Z7 not 40): öbürü bu düğmenin eski yerine kayarak gösterilir
    var dg = hedef.kotu && !ic.length ? dzDegisHedefi(d, ev) : null;
    if (hedef.degis && (!dg || dg.id !== hedef.degis.id)) { var eski = dz.yerlesimEl.querySelector('[data-id="' + hedef.degis.id + '"]'); if (eski) yerlestir(eski, { kaydir: "" }); }
    hedef.degis = dg;
    if (dg && dg.uyar === null) { var bel = dz.yerlesimEl.querySelector('[data-id="' + dg.id + '"]'); if (bel) yerlestir(bel, { kaydir: "translate(" + (y.x - dg.y.x) * m.adim + "px," + (y.y - dg.y.y) * m.adim + "px)" }); }
    t.classList.toggle("cakisma", hedef.kotu && !(dg && dg.uyar === null)); t.classList.toggle("disari", hedef.disari);
    if (hedef.disari) { var g = dz.yerlesimEl.querySelector(".golge"); if (g) g.remove(); }
    else if (dg) dzGolge(dg.y.x, dg.y.y, y.w, y.h, dg.uyar !== null);
    else dzGolge(hedef.x, hedef.y, y.w, y.h, hedef.kotu);
  }
  function bitti() {
    t.removeEventListener("pointermove", hareket); t.removeEventListener("pointerup", bitti); t.removeEventListener("pointercancel", bitti);
    if (oynadi && hedef.disari) return dzKaldir(d);
    if (oynadi && hedef.degis) { dzYerDegistir(d, hedef.degis); dzCiz(); return; }
    if (oynadi && !hedef.kotu) { ic.forEach(function (k) { dz.yerler[k].x += hedef.x - y.x; dz.yerler[k].y += hedef.y - y.y; }); y.x = hedef.x; y.y = hedef.y; kaydet(); }
    else if (oynadi) toast(T("a.duzenleyici.orasiDoluBaskaBir"));
    // Tek tık: sadece seç (ok tuşlarıyla taşınır). Menü sağ tıkla, Düzenle penceresi çift tıkla açılır.
    // (Her tıkta çerçeve yeniden çizildiği için çift tık elle sayılır)
    if (!oynadi) {
      var simdi = Date.now(), cift = dz.sonTik && dz.sonTik.id === d.id && simdi - dz.sonTik.t < 400;
      dz.sonTik = cift ? null : { id: d.id, t: simdi };
      dzCiz();
      if (cift) { dzMenuKapat(); if (grupMu(d)) dzGrupPaneli(d); else dugmePaneli(d); }
      return;
    }
    dzCiz();
  }
  t.addEventListener("pointermove", hareket); t.addEventListener("pointerup", bitti); t.addEventListener("pointercancel", bitti);
}
// Sürüklenen düğmenin (çerçeve değil) imlecin altındaki düğmeyle yer değiştirmesi: A öbürünün yerine, öbürü A'nın eski yerine.
// Boyları farklıysa ikisi de yeni yerine sığıyorsa olur; sığmayan varsa uyar o düğmeyi söyler. Dönüş: { id, y, uyar } ya da null
function dzDegisHedefi(d, ev) {
  var yerler = dz.yerler, a = yerler[d.id], m = dz.m, r = dz.yerlesimEl.getBoundingClientRect();
  var cx = Math.floor((ev.clientX - r.left) / dz.olcek / m.adim), cy = Math.floor((ev.clientY - r.top) / dz.olcek / m.adim);
  var id = Object.keys(yerler).filter(function (k) { var o = yerler[k]; return k !== d.id && !o.cer && cx >= o.x && cx < o.x + o.w && cy >= o.y && cy < o.y + o.h; })[0];
  if (!id || a.cer) return null;
  var b = yerler[id], gecici = {};
  Object.keys(yerler).forEach(function (k) { gecici[k] = yerler[k]; });
  gecici[d.id] = { x: b.x, y: b.y, w: a.w, h: a.h }; gecici[id] = { x: a.x, y: a.y, w: b.w, h: b.h };
  var uyar = cakisiyor(gecici, d.id, b.x, b.y, a.w, a.h, m.sut) ? d.id : cakisiyor(gecici, id, a.x, a.y, b.w, b.h, m.sut) ? id : null;
  return { id: id, y: b, uyar: uyar };
}
function dzYerDegistir(d, dg) {
  var p = dzSayfa(), ad = function (k) { var x = p.dugmeler.filter(function (o) { return o.id === k; })[0]; return x ? x.yazi : ""; };
  var a = dz.yerler[d.id], b = dz.yerler[dg.id];
  if (dg.uyar !== null) return toast(T("a.duzenleyici.yerineSigmiyor", { kim: ad(dg.uyar), yer: ad(dg.uyar === d.id ? dg.id : d.id) }));
  var once = { a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } };
  a.x = once.b.x; a.y = once.b.y; b.x = once.a.x; b.y = once.a.y; kaydet();
  Parca.bildirim(T("a.duzenleyici.yerDegisti", { a: ad(d.id), b: ad(dg.id) }), { geriAl: function () {
    var a2 = dz.yerler[d.id], b2 = dz.yerler[dg.id]; if (!a2 || !b2) return;
    a2.x = once.a.x; a2.y = once.a.y; b2.x = once.b.x; b2.y = once.b.y; kaydet(); dzCiz(); } });
}
