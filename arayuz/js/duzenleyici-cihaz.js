// yongastream · duzenleyici-cihaz.js · Düzenleyici cihaz ayarları: cihaz paneli, düzen kopyalama, duruş bandı, sütun genişliği tutamacı, Ayarlar → Bu cihaz. Çağıran: duzenleyici.js çizimi, ayarlar.
"use strict";
// Yönetici cihazın bu cihaza verdiği kilit ve gizlediği paneller (yonetici.js): bilgisayardan kaldırılabilir
function yoneticiIzleri(c) {
  var ad = function (id) { var p = V.sayfalar.filter(function (s) { return s.id === id; })[0]; return p ? p.ad : ""; };
  var gizli = (c.yoneticiGizli || []).map(ad).filter(Boolean), kilit = c.yoneticiKilit ? ad(c.yoneticiKilit) : "";
  if (!kilit && !gizli.length) return null;
  var kap = el("div");
  if (kilit) kap.appendChild(Parca.satir({ simge: "kilit", ad: T("a.duzenleyici.yoneticiKilitledi", { ad: kilit }),
    sag: Parca.dugme({ yazi: T("a.duzenleyici.kilidiAc"), simge: "kilitAcik", sadeceSimge: true, tur: "kucuk", tikla: function () { delete c.yoneticiKilit; kaydet(); panelKapat(); cihazPaneli(c); } }) }));
  if (gizli.length) kap.appendChild(Parca.satir({ simge: "gozKapali", ad: T("a.duzenleyici.yoneticiGizledi", { adlar: gizli.join(", ") }),
    sag: Parca.dugme({ yazi: T("a.duzenleyici.hepsiniGoster"), simge: "goz", sadeceSimge: true, tur: "kucuk", tikla: function () { delete c.yoneticiGizli; kaydet(); panelKapat(); cihazPaneli(c); } }) }));
  return kap;
}
function cihazPaneli(c) {
  var yeni = !cihazBul(c.id);
  var ad = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: c.ad, enFazla: 30 });
  var tur = Parca.alan({ etiket: T("a.ayarMenusu.turu"), secenekler: Object.keys(TUR_ADLARI).map(function (k) { return [k, TUR_ADLARI[k]]; }), deger: c.tur });
  function sayi(etiket, v) { var a = Parca.alan({ etiket: etiket, tur: "number", deger: v }); a.girdi.min = "240"; a.girdi.max = "3000"; return a; }
  var g = sayi(c.tur === "fold" ? T("a.duzenleyici.genislikKapaliyken") : T("a.ayarMenusu.genislik"), (c.olcu || { g: 390 }).g), y = sayi(c.tur === "fold" ? T("a.duzenleyici.yukseklikKapaliyken") : T("a.ayarMenusu.yukseklik"), (c.olcu || { y: 844 }).y);
  var ag = sayi(T("a.duzenleyici.acikkenGenislik"), (c.acik || { g: 720 }).g), ay = sayi(T("a.duzenleyici.acikkenYukseklik"), (c.acik || { y: 800 }).y);
  var acikKutu = el("div", { sinif: "ikili" }, [ag, ay]);
  function turGoster() { acikKutu.classList.toggle("gizli", tur.girdi.value !== "fold"); }
  tur.girdi.addEventListener("change", turGoster); turGoster();
  // Yeni cihazda tür seçilince hazır boy gelir (Canlı dene'nin hazır boyları; ölçüler "Ölçüler ve görünüş"te)
  if (yeni) tur.girdi.addEventListener("change", function () { var h = DZ_HAZIR_BOY[tur.girdi.value]; if (h) { g.girdi.value = h.olcu.g; y.girdi.value = h.olcu.y; } });
  // Cihazın görevi: açılınca ne göstersin, sadece onu mu göstersin (çok cihazlı kullanım: her tablette ayrı sayfa)
  var acilisSec = [["", T("a.duzenleyici.serbestIstedigiYereGecer")]]
    .concat(V.sayfalar.map(function (p) { return ["sayfa:" + p.id, T("a.duzenleyici.panelSayfasi", { ad: p.ad })]; }))
    .concat([["bolum:obs", T("a.duzenleyici.obsBolumu")], ["bolum:ekran", T("a.duzenleyici.ekranlarBolumu")], ["bolum:mikser", T("h.genel.mikser")], ["bolum:sohbet", T("h.genel.sohbet")], ["bolum:ayar", T("h.genel.ayarlar")]]);
  var acilis = Parca.alan({ etiket: T("a.duzenleyici.acilincaNeGostersin"), secenekler: acilisSec, deger: c.acilis || "" });
  if (acilis.girdi.value !== (c.acilis || "")) acilis.girdi.value = "";
  var kilitSatir = Parca.anahtar({ yazi: T("a.duzenleyici.sadeceBunuGostersin"), acik: !!c.kilit });
  function gorevGoster() { kilitSatir.classList.toggle("gizli", !acilis.girdi.value); }
  acilis.girdi.addEventListener("change", gorevGoster); gorevGoster();
  // Sayfa atama: işaretli sayfa varsa cihaz SADECE onları gösterir (menü, diğer bölümler ve diğer sayfalar görünmez)
  var atananlar = cihazKendiSayfalari(c), sayfaKutulari = V.sayfalar.map(function (p) {
    var k = Parca.onayKutusu({ yazi: [sayfaNoktasi(p), p.ad], isaretli: atananlar.indexOf(p.id) >= 0 }); k.girdi.sayfaId = p.id;
    return { kutu: k.girdi, satir: k };
  });
  // Ekran görünüşü: tahminle dolu gelir; kullanıcı değiştirirse cihaz kaydına yazılır (bütün cihazlarda aynı görünür)
  var gor = cihazGorunusu(c), gorDokundu = false, gorTahmineDon = false;
  var dokundu = function () { gorDokundu = true; gorTahmineDon = false; };
  var kose = Parca.kaydirici({ etiket: T("a.duzenleyici.koseYuvarlakligi"), min: 0, max: 60, deger: gor.kose, degisince: dokundu });
  var kam = Parca.alan({ etiket: T("a.ayarMenusu.kamera"), secenekler: CIHAZ_KAMERA, deger: gor.kamera, degisince: dokundu });
  var gez = Parca.alan({ etiket: T("a.duzenleyici.gezinme"), secenekler: CIHAZ_GEZINME, deger: gor.gezinme, degisince: dokundu });
  var cBilgi = (baglanti.cihazListesi || []).filter(function (x) { return x.id === c.id; })[0], model = cBilgi && cBilgi.model;
  var gorKart = Parca.kart({ baslik: T("a.duzenleyici.ekranGorunusu"), icerik: [kose, kam, gez,
    model ? el("p", { sinif: "bilgi", metin: T("a.duzenleyici.model", { model: model }) }) : null,
    gor.elle ? Parca.dugme({ yazi: T("a.duzenleyici.tahmineDon"), simge: "geriAl", tur: "kucuk", tikla: function () {
      kose.girdi.value = String(gor.tahmin.kose); kose.girdi.dispatchEvent(new Event("input")); kam.girdi.value = gor.tahmin.kamera; gez.girdi.value = gor.tahmin.gezinme; gorTahmineDon = true; gorDokundu = false;
    } }) : null] });
  panelAc(yeni ? T("a.duzenleyici.cihazEkle") : T("a.duzenleyici.cihazAyarlari"), [
    ad, tur,
    // Ölçüler ve ekran görünüşü bir adım geride: yeni cihazda kapalı (Z3-22)
    Parca.acilir({ ad: T("a.duzenleyici.olculerVeGorunus"), acik: !yeni, icerik: [el("div", { sinif: "ikili" }, [g, y]), acikKutu, gorKart] }),
    Parca.kart({ baslik: T("a.duzenleyici.buCihazdaSadeceSu"), icerik: sayfaKutulari.map(function (s) { return s.satir; }) }),
    Parca.kart({ baslik: T("a.duzenleyici.buCihazinGorevi"), icerik: [acilis, kilitSatir, yoneticiIzleri(c)] }),
    el("div", { sinif: "satir" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        var gg = +g.girdi.value, yy = +y.girdi.value;
        if (!(gg >= 240 && yy >= 240)) return toast(T("a.duzenleyici.olculerEnAz240"));
        c.ad = (ad.girdi.value || T("a.baslat.cihaz")).slice(0, 30); c.tur = tur.girdi.value; c.olcu = { g: gg, y: yy };
        if (c.tur === "fold") c.acik = { g: +ag.girdi.value || 720, y: +ay.girdi.value || 800 }; else delete c.acik;
        if (acilis.girdi.value) { c.acilis = acilis.girdi.value; c.kilit = !!kilitSatir.girdi.checked; } else { delete c.acilis; delete c.kilit; }
        var secilenSayfalar = sayfaKutulari.filter(function (s) { return s.kutu.checked; }).map(function (s) { return s.kutu.sayfaId; });
        if (secilenSayfalar.length) c.sayfalar = secilenSayfalar; else delete c.sayfalar;
        if (gorTahmineDon) delete c.cerceve;
        else if (gorDokundu) c.cerceve = { kose: Math.max(0, Math.min(80, +kose.girdi.value || 0)), kamera: kam.girdi.value, gezinme: gez.girdi.value };
        if (yeni) V.cihazlar.push(c);
        dz.cihazId = c.id; dz.durum = cihazDurumlari(c)[0][0]; kaydet(); panelKapat(); dzCiz();
      } }),
      yeni || V.cihazlar.length < 2 ? null : Parca.dugme({ yazi: T("a.duzenleyici.duzeniKopyala"), simge: "kopyala", sadeceSimge: true, tikla: function () { duzenKopyalaPaneli(c); } }),
      yeni ? null : Parca.dugme({ yazi: T("a.duzenleyici.cihaziSil"), tur: "tehlike", tikla: function () {
        onayIste(T("a.duzenleyici.cihaziSil"), T("a.duzenleyici.cihazSilMetin", { ad: c.ad }), T("a.ayarPanelleri.sil"), function () {
          V.cihazlar.splice(V.cihazlar.indexOf(c), 1);
          (V.cihazGruplari || []).forEach(function (g) {
            g.cihazlar = (g.cihazlar || []).filter(function (id) { return id !== c.id; });
            if (g.yoneticiler) { g.yoneticiler = g.yoneticiler.filter(function (id) { return id !== c.id; }); if (!g.yoneticiler.length) delete g.yoneticiler; }
          });
          [V.duzenler, V.taslaklar].forEach(function (grup) { Object.keys(grup).forEach(function (k) { if (k.indexOf(c.id + "|") === 0) delete grup[k]; }); });
          if (buCihazId() === c.id) buCihazAyarla("");
          kaydet(); panelKapat(); dzCiz();
        });
      } })])
  ]);
}
function duzenKopyalaPaneli(kaynak) {
  var hedef = Parca.alan({ etiket: T("a.duzenleyici.hangiCihaza"), secenekler: V.cihazlar.filter(function (c) { return c.id !== kaynak.id; }).map(function (c) { return [c.id, c.ad]; }) });
  panelAc(T("a.duzenleyici.duzeniKopyala"), [
    el("p", { sinif: "bilgi", metin: T("a.duzenleyici.duzenKopyaBilgi", { ad: kaynak.ad }) }),
    hedef,
    Parca.dugme({ yazi: T("a.dugmePaneli.kopyala"), tur: "ana", tikla: function () {
      var h = cihazBul(hedef.girdi.value); if (!h) return;
      cihazDurumlari(h).forEach(function (hd) {
        var yon = /yatay$/.test(hd[0]) ? "yatay" : "dikey";
        var kd = cihazDurumlari(kaynak).map(function (x) { return x[0]; }).filter(function (x) { return new RegExp(yon + "$").test(x); })[0];
        if (!kd) return;
        var kopya = JSON.parse(JSON.stringify(duzenAl(kaynak, kd)));
        var hedefSutun = duzenAl(h, hd[0]).sutun;
        V.taslaklar[duzenAnahtar(h, hd[0])] = kopya;
        if (kopya.sutun > hedefSutun) sutunDegistir(kopya, hedefSutun);
      });
      kaydet(); panelKapat(); dz.cihazId = h.id; dz.durum = cihazDurumlari(h)[0][0]; dzCiz();
      toast(T("a.duzenleyici.kopyalandiKontrol", { ad: h.ad }));
    } })
  ]);
}
function durusBantCiz(c) {
  // Ortadaki bant sadece bilgi verir; duruş seçimi ve kopyalama düğmesi sağ sütundaki "Duruş" kartında
  var b = $("dzDurusBant"), kk = $("dzDurusKopya"); b.innerHTML = ""; kk.innerHTML = "";
  var dl = cihazDurumlari(c), ad = dl.filter(function (d) { return d[0] === dz.durum; })[0][1];
  b.appendChild(el("span", {}, ["“" + c.ad + "” · ", el("b", { metin: ad })]));
  // Ana dışı duruş kendiliğinden türer (Z7 not 43): elle düzeltildiyse ana duruşa göre yeniden dizmek tek düğme (kaydedilmemiş değişiklik)
  if (dz.durum !== anaDurus(c)) {
    var tas = dzTaslak(c, dz.durum), anaAd = dl[0][1];
    if (!tas.kendi) return;
    kk.appendChild(Parca.dugme({ yazi: T("a.duzenleyici.anayaGoreYenidenDiz", { ana: anaAd }), simge: "geriAl", tikla: function () {
      V.taslaklar[duzenAnahtar(c, dz.durum)] = duzenTuret(c, dz.durum, dzTaslak(c, anaDurus(c)), tas); dz.secili = null; kaydet(); dzCiz();
    } }));
    return;
  }
  var kaynakDurum = (dl[1] || [])[0];
  if (!kaynakDurum) return;
  var kAd = dl.filter(function (d) { return d[0] === kaynakDurum; })[0][1];
  kk.appendChild(Parca.dugme({ yazi: T("a.duzenleyici.duzeniBurayaKopyala", { ad: kAd }), tikla: function () {
    onayIste(T("a.duzenleyici.duzeniKopyala"), T("a.duzenleyici.duzenKopyalansinMi", { ad: kAd }), T("a.dugmePaneli.kopyala"), function () {
      var kopya = JSON.parse(JSON.stringify(dzTaslak(c, kaynakDurum)));
      var hedefSutun = dzTaslak(c, dz.durum).sutun;
      if (kopya.sutun !== hedefSutun) sutunDegistir(kopya, hedefSutun);
      kopya.elle = true;
      V.taslaklar[duzenAnahtar(c, dz.durum)] = kopya; dz.secili = null; kaydet(); dzCiz();
      toast(T("a.duzenleyici.kopyalandiKontrolEdipKaydet"));
    });
  } }));
}
// Sütun genişliği: tutamacı sürükle, çift tıkla sıfırla; bu cihazda hatırlanır
var GENISLIK_ANAHTAR = "yongastream_dz_genislik";
function genislikAl() { try { return JSON.parse(localStorage.getItem(GENISLIK_ANAHTAR)) || {}; } catch (e) { return {}; } }
function genislikUygula() {
  var g = genislikAl(), dzEl = document.querySelector(".dz");
  dzEl.style.setProperty("--dz-sol", (g.sol || 280) + "px"); dzEl.style.setProperty("--dz-sag", (g.sag || 290) + "px");
}
document.querySelectorAll(".dz-tutamac").forEach(function (t) {
  var yon = t.dataset.yon, dzEl = document.querySelector(".dz");
  t.addEventListener("pointerdown", function (e) {
    e.preventDefault(); t.setPointerCapture(e.pointerId);
    var g = genislikAl(), bas = e.clientX, ilk = g[yon] || (yon === "sol" ? 280 : 290);
    t.classList.add("surukle"); dzEl.classList.add("genisletiliyor");
    function hareket(ev) {
      var fark = (ev.clientX - bas) * (yon === "sol" ? 1 : -1);
      g[yon] = Math.round(Math.max(220, Math.min(520, ilk + fark)));
      dzEl.style.setProperty("--dz-" + yon, g[yon] + "px");
    }
    function bitir() {
      t.removeEventListener("pointermove", hareket); t.removeEventListener("pointerup", bitir); t.removeEventListener("pointercancel", bitir);
      t.classList.remove("surukle"); dzEl.classList.remove("genisletiliyor");
      try { localStorage.setItem(GENISLIK_ANAHTAR, JSON.stringify(g)); } catch (er) {}
      dzCiz();
    }
    t.addEventListener("pointermove", hareket); t.addEventListener("pointerup", bitir); t.addEventListener("pointercancel", bitir);
  });
  t.addEventListener("dblclick", function () { var g = genislikAl(); delete g[yon]; try { localStorage.setItem(GENISLIK_ANAHTAR, JSON.stringify(g)); } catch (er) {} genislikUygula(); dzCiz(); });
  t.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var g = genislikAl(), d = (e.key === "ArrowRight" ? 20 : -20) * (yon === "sol" ? 1 : -1);
    g[yon] = Math.max(220, Math.min(520, (g[yon] || (yon === "sol" ? 280 : 290)) + d));
    try { localStorage.setItem(GENISLIK_ANAHTAR, JSON.stringify(g)); } catch (er) {} genislikUygula(); dzCiz();
  });
  t.tabIndex = 0;
});
genislikUygula(); ayarKartlariHazirla();
// ---------------- Ayarlar → Bu cihaz ----------------
function ayarBuCihazCiz() {
  var k = $("ayarBuCihaz"); k.innerHTML = "";
  var yon = innerWidth > innerHeight ? "yatay" : "dikey";
  k.appendChild(Parca.satir({ simge: innerWidth > innerHeight ? "tablet" : "telefon", ad: innerWidth + " × " + innerHeight, alt: T("a.duzenleyici.ekraninOlcusu", { yon: yon }) }));
  var sec = Parca.alan({ etiket: T("a.duzenleyici.buCihazHangisi"), deger: buCihazId(), secenekler: [["", T("a.duzenleyici.secilmediOtomatikDuzen")]].concat(V.cihazlar.map(function (c) { return [c.id, c.ad + " (" + TUR_ADLARI[c.tur] + ")"]; })),
    degisince: function (v) { buCihazAyarla(v); deckCiz(); ayarBuCihazCiz(); toast(v ? T("a.duzenleyici.duzeniniKullaniyor", { ad: cihazBul(v).ad }) : T("a.duzenleyici.otomatikDuzeneDonuldu")); } });
  k.appendChild(sec);
  function gonder(acikMi) {
    var c = cihazBul(buCihazId());
    if (!c) {
      return adSor(T("a.duzenleyici.buCihazaBirAd"), T("a.duzenleyici.duzenleyicideBuAdlaGorunur"), Math.min(innerWidth, innerHeight) >= 600 ? T("a.baslat.tabletim") : T("a.baslat.telefonum"), function (ad) {
        var yeni = { id: yeniId(), ad: ad, tur: Math.min(innerWidth, innerHeight) >= 600 ? "tablet" : "telefon", olcu: { g: 0, y: 0 } };
        V.cihazlar.push(yeni); buCihazAyarla(yeni.id); gonder(acikMi);
      });
    }
    var o = { g: Math.min(innerWidth, innerHeight), y: Math.max(innerWidth, innerHeight) };
    if (acikMi) c.acik = { g: innerWidth < innerHeight ? innerWidth : innerHeight, y: Math.max(innerWidth, innerHeight) }; else c.olcu = o;
    kaydet(); deckCiz(); ayarBuCihazCiz();
    kayitEkle("bilgi", "Ölçü gönderildi: " + c.ad + (acikMi ? " (açık)" : ""), o.g + "×" + o.y);
    toast(T("a.duzenleyici.olcuGonderildi", { olcu: o.g + "×" + o.y }));
  }
  var c = cihazBul(buCihazId());
  if (c && c.tur === "fold") {
    k.appendChild(el("div", { sinif: "satir" }, [
      Parca.dugme({ yazi: T("a.duzenleyici.kapaliykenOlcumuGonder"), tur: "ana", tikla: function () { gonder(false); } }),
      Parca.dugme({ yazi: T("a.duzenleyici.acikkenOlcumuGonder"), tikla: function () { gonder(true); } })]));
  } else k.appendChild(Parca.dugme({ yazi: c ? T("a.duzenleyici.olcumuBilgisayaraGonder") : T("a.duzenleyici.buCihaziEkleVe"), tur: "ana", tikla: function () { gonder(false); } }));
}
