// yongastream · duzenleyici-sayfa.js · Düzenleyici: sayfayı cihaza/gruba sürükleyip bırakma, cihaz grubu paneli, sayfa rengi, sayfa silme. Çağıran: duzenleyici.js çizimi.
"use strict";
// ---- Sayfayı cihazın / grubun üstüne sürükleyip bırakma ----
// Tarayıcının kendi sürükle-bırak'ı düğmelerde her tarayıcıda çalışmadığı için fare/parmak hareketi elle izlenir.
// Bırakılabilecek yerler "data-birak" taşır: "cihaz:<id>" ya da "grup:<id>".
function sayfaSurukleBasla(e, x) {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  var bx = e.clientX, by = e.clientY, hayalet = null, hedef = null;
  function hedefAyarla(h) { if (h === hedef) return; if (hedef) hedef.classList.remove("birak"); hedef = h; if (hedef) hedef.classList.add("birak"); }
  function hareket(ev) {
    if (!hayalet) {
      if (Math.abs(ev.clientX - bx) + Math.abs(ev.clientY - by) < 8) return; // küçük oynama = tıklama
      hayalet = document.body.appendChild(el("div", { sinif: "sayfa-hayalet" }, [el("i", { sinif: "sayfa-renk-nokta", yer: { "--renk": sayfaRengi(x) } }), x.ad]));
      document.body.classList.add("sayfa-surukleniyor");
    }
    ev.preventDefault();
    yerlestir(hayalet, { sol: ev.clientX + 14, ust: ev.clientY + 14 });
    var alt = document.elementFromPoint(ev.clientX, ev.clientY);
    hedefAyarla(alt && alt.closest ? alt.closest("[data-birak]") : null);
  }
  function bitir(ev) {
    document.removeEventListener("pointermove", hareket); document.removeEventListener("pointerup", bitir); document.removeEventListener("pointercancel", bitir);
    if (!hayalet) return;
    hayalet.remove(); document.body.classList.remove("sayfa-surukleniyor");
    dz.surukBitti = true; setTimeout(function () { dz.surukBitti = false; }, 0); // bu bırakışın ardından gelen tıklama sayılmasın
    var kod = hedef && ev.type === "pointerup" ? hedef.getAttribute("data-birak") : null;
    hedefAyarla(null);
    if (kod) sayfaBirak(kod, x.id); else if (ev.type === "pointerup") toast(T("a.duzenleyici.sirasiniDegistirmekIcinBaska"));
  }
  document.addEventListener("pointermove", hareket); document.addEventListener("pointerup", bitir); document.addEventListener("pointercancel", bitir);
}
function sayfaBirak(kod, sayfaId) {
  var sy = V.sayfalar.filter(function (s) { return s.id === sayfaId; })[0]; if (!sy) return;
  var tur = kod.split(":")[0], id = kod.slice(tur.length + 1);
  var adlar = function (l) { return l.map(function (i) { return (V.sayfalar.filter(function (s) { return s.id === i; })[0] || {}).ad; }).filter(Boolean).join(", "); };
  if (tur === "sayfa") {
    // Sıra değiştirme: bırakılan sayfanın yerine geçer (yukarıdan aşağı sürüklenince onun altına, aşağıdan yukarı onun üstüne)
    var i = V.sayfalar.indexOf(sy), hedefS = V.sayfalar.filter(function (s) { return s.id === id; })[0];
    if (!hedefS || hedefS === sy) return;
    var j = V.sayfalar.indexOf(hedefS);
    sayfaRenkleriniSabitle();
    V.sayfalar.splice(i, 1); V.sayfalar.splice(j, 0, sy);
    kaydet(); deckCiz(); dzCiz();
    return;
  }
  if (tur === "cihaz") {
    var c = cihazBul(id); if (!c) return;
    if (cihazSayfaListesi(c).indexOf(sayfaId) >= 0) return toast(T("a.duzenleyici.zatenCihazdaGorunuyor", { sayfa: sy.ad, cihaz: c.ad }));
    c.sayfalar = cihazKendiSayfalari(c).concat([sayfaId]); kaydet(); dzCiz();
    toast(T("a.duzenleyici.cihazArtikSadece", { cihaz: c.ad, sayfalar: adlar(cihazSayfaListesi(c)) }));
  } else if (tur === "grup") {
    var g = (V.cihazGruplari || []).filter(function (z) { return z.id === id; })[0]; if (!g) return;
    if ((g.sayfalar || []).indexOf(sayfaId) >= 0) return toast(T("a.duzenleyici.zatenGrupta", { sayfa: sy.ad, grup: g.ad }));
    g.sayfalar = (g.sayfalar || []).concat([sayfaId]); kaydet(); dzCiz();
    toast(T("a.duzenleyici.grupArtikGosterir", { grup: g.ad, sayfalar: adlar(g.sayfalar) }) + (g.cihazlar && g.cihazlar.length ? "" : " " + T("a.duzenleyici.grubaCihazEkle")));
  }
}
// Cihaz grubu ekle / düzenle
function grupPaneli(g, yeni) {
  var ad = Parca.alan({ etiket: T("a.duzenleyici.grubunAdi"), deger: g.ad, enFazla: 30 });
  function kutular(liste, secili, etiketFn) {
    return liste.map(function (o) {
      var k = Parca.onayKutusu({ yazi: etiketFn(o), isaretli: (secili || []).indexOf(o.id) >= 0 });
      k.girdi.ogeId = o.id;
      return { kutu: k.girdi, satir: k };
    });
  }
  var cihazAdi = function (c) { return c.ad + " (" + TUR_ADLARI[c.tur] + ")"; };
  var ck = kutular(V.cihazlar, g.cihazlar, cihazAdi);
  // Yönetici cihazlar: Panel merkezi → Cihazlar'dan bu gruptaki cihazların panelini açar, kilitler, gizler; grubun modunu değiştirir
  // (yetkiyi sunucu her istekte bu listeden denetler: sunucu/yonetici.js). Sadece eşleşmiş (bağlanmış) cihazlar.
  var eslesmis = (baglanti.cihazListesi || []).map(function (x) { return x.id; });
  var yk = kutular(V.cihazlar.filter(function (c) { return eslesmis.indexOf(c.id) >= 0 || (g.yoneticiler || []).indexOf(c.id) >= 0; }), g.yoneticiler, cihazAdi);
  var sk = kutular(V.sayfalar, g.sayfalar, function (p) { return [sayfaNoktasi(p), p.ad]; });
  var sec = function (l) { return l.filter(function (s) { return s.kutu.checked; }).map(function (s) { return s.kutu.ogeId; }); };
  var satirlar = function (l, bosYazi) { return l.length ? l.map(function (s) { return s.satir; }) : [el("p", { sinif: "bilgi", metin: bosYazi })]; };
  panelAc(yeni ? T("a.duzenleyici.cihazGrubuEkle") : T("a.duzenleyici.cihazGrubu"), [
    ad,
    Parca.kart({ baslik: T("a.duzenleyici.buGruptakiCihazlar"), icerik: satirlar(ck, T("a.duzenleyici.henuzCihazYokOnce")) }),
    Parca.kart({ baslik: T("a.duzenleyici.buGruptaGorunecekSayfalar"), icerik: satirlar(sk, T("a.duzenleyici.henuzSayfaYok")) }),
    Parca.kart({ baslik: T("a.duzenleyici.yoneticiCihazlar"), icerik: satirlar(yk, T("a.duzenleyici.henuzEslesmisCihazYok")) }),
    el("div", { sinif: "satir" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        g.ad = (ad.girdi.value || T("a.duzenleyici.grup")).trim().slice(0, 30) || T("a.duzenleyici.grup"); g.cihazlar = sec(ck); g.sayfalar = sec(sk);
        var yon = sec(yk); if (yon.length) g.yoneticiler = yon; else delete g.yoneticiler;
        V.cihazGruplari = V.cihazGruplari || [];
        if (yeni) V.cihazGruplari.push(g);
        kaydet(); panelKapat(); dzCiz();
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.duzenleyici.grubuSil"), tur: "tehlike", tikla: function () {
        onayIste(T("a.duzenleyici.grubuSil"), T("a.duzenleyici.grupSilMetin", { ad: g.ad }), T("a.ayarPanelleri.sil"), function () {
          V.cihazGruplari = (V.cihazGruplari || []).filter(function (z) { return z.id !== g.id; }); kaydet(); panelKapat(); dzCiz();
        });
      } })])
  ]);
}
// Sayfanın renk noktası (listelerde adın önünde; renk kullanıcının verisi)
function sayfaNoktasi(p) { var i = el("i", { sinif: "sayfa-renk-nokta" }); i.style.setProperty("--renk", sayfaRengi(p)); return i; }

function sayfaRengiPaneli(p) {
  function yenile(mesaj) { kaydet(); dzCiz(); deckCiz(); if (mesaj) toast(mesaj); }
  function yenidenAc() { panelKapat(); sayfaRengiPaneli(p); }
  function sec(r) { p.renk = r; yenile(T("a.duzenleyici.renkDegisti", { ad: p.ad })); yenidenAc(); }
  var adGir = Parca.alan({ etiket: T("a.ayarPanelleri.sayfaAdi"), deger: p.ad, enFazla: 20 });
  adGir.girdi.onchange = function () { var v = adGir.girdi.value.trim().slice(0, 20); if (!v) { adGir.girdi.value = p.ad; return; } p.ad = v; kaydet(); deckCiz(); dzCiz(); };
  var gizle = Parca.anahtar({ yazi: T("a.duzenleyici.buSayfayiGizle"), acik: !!p.gizli, degisince: function (acik, g) {
    var acikKalan = V.sayfalar.filter(function (s) { return s !== p && !s.gizli; }).length;
    if (acik && !acikKalan) { g.checked = false; return toast(T("a.duzenleyici.enAzBirSayfa")); }
    if (acik) p.gizli = true; else delete p.gizli;
    kaydet(); deckCiz(); dzCiz(); toast(p.gizli ? T("a.duzenleyici.sayfaGizlendi", { ad: p.ad }) : T("a.duzenleyici.sayfaGorunuyor", { ad: p.ad }));
  } });
  var renkler = Parca.renkSecici({ deger: sayfaRengi(p), etiket: T("a.duzenleyici.sayfaRengi"), anlik: false, degisince: sec });
  panelAc(T("a.duzenleyici.sayfasiBaslik", { ad: p.ad }), [
    adGir,
    gizle,
    Parca.kart({ baslik: T("a.ayarMenusu.renk"), icerik: [renkler,
      p.renk ? el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.duzenleyici.otomatikRengeDon"), simge: "geriAl", tikla: function () { p.renk = bosSayfaRengi(p); yenile(); yenidenAc(); } })]) : null] }),
    Parca.kart({ baslik: T("a.duzenleyici.arkaPlan"), icerik: [
      Parca.anahtar({ yazi: T("a.duzenleyici.sayfaRengiyleHafifceBoya"), acik: p.zeminRenk !== false, degisince: function (acik) { p.zeminRenk = acik; yenile(); } }),
      // Resim seçicinin kendi küçük önizlemesi yeter; ayrı büyük önizleme yok (Z8 karar 51, 13.12)
      Parca.resimSecici({ resim: p.arka, oran: 16 / 9, yazi: p.arka ? T("a.dugmePaneli.resmiDegistir") : T("a.duzenleyici.resimSec"),
        secince: function (f) { arkaPlanHazirla(f, function (veri, not) { p.arka = veri; yenile(not || T("a.duzenleyici.arkaPlanEklendiTelefonda")); yenidenAc(); }); },
        kaldirYazi: T("a.dugmePaneli.resmiKaldir"), kaldir: p.arka ? function () { delete p.arka; delete p.arkaKoyuluk; yenile(T("a.duzenleyici.arkaPlanResmiKaldirildi")); yenidenAc(); } : null }),
      p.arka ? Parca.kaydirici({ etiket: T("a.duzenleyici.resmiKarart"), min: 0, max: 85, adim: 5, deger: p.arkaKoyuluk == null ? 45 : p.arkaKoyuluk, yazi: function (v) { return "%" + v; },
        degisince: function (v) { p.arkaKoyuluk = v; deckCiz(); } }) : null
    ] }),
    Parca.kart({ baslik: T("a.duzenleyici.sayfaDeseni"), icerik: [Parca.desenSecici({ deger: p.desen || "tema", etiket: T("a.duzenleyici.sayfaDeseni"),
      degisince: function (ad) { if (ad === "tema") delete p.desen; else p.desen = ad; yenile(); } })] }),
    Parca.dugme({ yazi: T("a.duzenleyici.buSayfayiSil"), tur: "tehlike", simge: "cop", sinif: "tam-genis", tikla: function () { sayfaSil(p); } })
  ]);
}
// Sayfayı ve ona bağlı her şeyi (cihaz/grup atamaları, cihaz düzenlerindeki yerleşim) siler. Son sayfa silinemez.
function sayfaSil(p) {
  if (V.sayfalar.length === 1) return toast(T("a.duzenleyici.sonSayfaSilinemezEn"));
  // Sayfa hiçbir cihazın kayıtlı (canlı) düzeninde yer almıyorsa (yeni, taslak) "bütün cihazlardan silinir" denmez (Z3-41)
  var cihazda = Object.keys(V.duzenler || {}).some(function (k) { var s = ((V.duzenler[k] || {}).sayfalar || {})[p.id]; return s && Object.keys(s).length; });
  onayIste(T("a.duzenleyici.sayfaSilinsinMi"), cihazda ? T("a.duzenleyici.sayfaSilMetin", { ad: p.ad, sayi: p.dugmeler.length }) : T("a.duzenleyici.taslakSayfaSilMetin", { ad: p.ad }), T("a.ayarPanelleri.sil"), function () {
    var i = V.sayfalar.indexOf(p);
    if (i < 0) return;
    sayfaRenkleriniSabitle();
    V.sayfalar.splice(i, 1);
    V.cihazlar.forEach(function (c) {
      if (c.sayfalar) c.sayfalar = c.sayfalar.filter(function (id) { return id !== p.id; });
      if (c.acilis === "sayfa:" + p.id) { delete c.acilis; delete c.kilit; }
      if (c.yoneticiKilit === p.id) delete c.yoneticiKilit;
      if (c.yoneticiGizli) { c.yoneticiGizli = c.yoneticiGizli.filter(function (id) { return id !== p.id; }); if (!c.yoneticiGizli.length) delete c.yoneticiGizli; }
    });
    (V.cihazGruplari || []).forEach(function (g) { g.sayfalar = (g.sayfalar || []).filter(function (id) { return id !== p.id; }); });
    [V.duzenler, V.taslaklar].forEach(function (t) {
      Object.keys(t || {}).forEach(function (k) {
        var d = t[k]; if (!d || !d.sayfalar) return;
        turevKoru(d, function () { delete d.sayfalar[p.id]; });
      });
    });
    if (aktifSayfa === p.id) aktifSayfa = V.sayfalar[Math.max(0, i - 1)].id;
    kaydet(); panelKapat(); deckCiz(); if (typeof dzCiz === "function") dzCiz();
    toast(T("a.duzenleyici.silindiAd", { ad: p.ad }));
  });
}
