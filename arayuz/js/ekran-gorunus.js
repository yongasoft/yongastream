// yongastream · ekran-gorunus.js · Yayın ekranlarının ORTAK görünüş ayarı (O10; sadece bilgisayar)
"use strict";
// Yayın listesi ve sonraki yayın ekranları (bilgi bandı, ilerleme çubuğu…) aynı ayar formunu ve aynı canlı önizlemeyi kullanır.
// Alanlar ve sınırlar sunucu/ekran-gorunus.js'te; OBS sayfası mevcut/ekran-gorunus.js ile çizer.
//   ekranGorunusFormu(g, degisti, s)     → ayar formu (g'yi yerinde değiştirir; her değişiklikte degisti()). s.baslik === false: başlık
//                                          bölümü yok (ör. sayaç: yazısı sayacın adı)
//   ekranOnizleme(sayfa, tip, veriAl)    → { kutu, gonder() }: OBS sayfasının kendisi (?deneme=1), 1920×1080 çizilip küçültülür
var EKRAN_YAZI_TIPI = [["sistem", T("a.ekranGorunus.duzSegoeUi")], ["kalin", T("a.ekranGorunus.kalinArialBlack")], ["yuvarlak", T("a.ekranGorunus.yuvarlakTrebuchet")], ["serif", T("a.ekranGorunus.tirnakliGeorgia")], ["daktilo", T("a.ekranGorunus.daktiloConsolas")], ["el", T("a.ekranGorunus.elYazisi")]];
var EKRAN_KONUM = [["sol-ust", T("a.ekranGorunus.solUst")], ["ust", T("a.ekranGorunus.ustOrta")], ["sag-ust", T("a.ekranGorunus.sagUst")], ["sol", T("a.ekranGorunus.solOrta")], ["orta", T("h.genel.orta")], ["sag", T("a.ekranGorunus.sagOrta")], ["sol-alt", T("a.ekranGorunus.solAlt")], ["alt", T("a.ekranGorunus.altOrta")], ["sag-alt", T("a.ekranGorunus.sagAlt")]];
var EKRAN_ZEMIN_RESIM = 900000, EKRAN_BASLIK_RESIM = 400000; // sunucudaki sınırlar (karakter)

// Tek palet + "Kendi rengin" (Parca.renkSecici) etiketli alan içinde
function ekranRenkSecici(etiket, deger, uygula) {
  var renkler = Parca.renkSecici({ deger: deger, etiket: etiket, degisince: uygula });
  return el("div", { sinif: "alan" }, [el("span", { metin: etiket }), renkler]);
}
// Resim seç / yeniden ayarla / kaldır (O12 ortak resim düzenleme penceresi: resimAyarla)
function ekranResimSecici(etiket, deger, secenek, sinir, uygula) {
  var resim = deger || "";
  function pencere(f, kaynak) {
    resimAyarla(f, Object.assign({ kaynak: kaynak, baslik: etiket }, secenek), function (u) {
      if (u.length > sinir) return toast(T("a.ekranGorunus.resimCokBuyukDaha"));
      resim = u; r.goster(u); uygula(u);
    });
  }
  var r = Parca.resimSecici({ etiket: etiket, resim: resim, oran: secenek.oran || 1, yazi: T("a.duzenleyici.resimSec"),
    secince: function (f) { pencere(f, null); }, ayarla: function () { pencere(null, resim); },
    kaldir: function () { resim = ""; r.goster(""); uygula(""); } });
  return r;
}
function ekranKonumSecici(deger, uygula) {
  var k = el("div", { sinif: "konumlar", role: "group", "aria-label": T("a.ekranGorunus.ekrandakiYeri") });
  EKRAN_KONUM.forEach(function (x) {
    k.appendChild(el("button", { type: "button", sinif: deger === x[0] ? "secili" : "", "aria-label": x[1], title: x[1], onclick: function () { // parca-istisna: 3×3 yer ızgarası
      k.querySelectorAll("button").forEach(function (b) { b.classList.remove("secili"); }); this.classList.add("secili"); uygula(x[0]);
    } }));
  });
  return el("div", { sinif: "alan" }, [el("span", { metin: T("a.ekranGorunus.ekrandakiYeri") }), k]);
}
// Formdaki ara başlık: bütün panellerdeki küçük başlıkla aynı (Parca merkez başlığı)
function ekranAltBaslik(yazi) { return el("h3", { sinif: "p-merkez-baslik", metin: yazi }); }

function ekranGorunusFormu(g, degisti, s) {
  var baslikVar = !(s && s.baslik === false);
  var d = function () { if (degisti) degisti(); };
  var ata = function (ad) { return function (v) { g[ad] = v; d(); }; };
  // Arka plan: yok / renk / resim; seçime göre ilgili ayarlar görünür
  var renkKutu = el("div", {}, [
    ekranRenkSecici(T("a.ayarMenusu.arkaPlanRengi"), g.zeminRenk, ata("zeminRenk")),
    Parca.kaydirici({ etiket: T("a.ekranGorunus.kapalilik"), min: 10, max: 100, adim: 5, deger: g.zeminSaydam == null ? 80 : g.zeminSaydam, yazi: function (v) { return "%" + v; }, degisince: ata("zeminSaydam") })]);
  var resimKutu = ekranResimSecici(T("a.ekranGorunus.arkaPlanResmi"), g.zeminResim, { oran: 16 / 9, oranlar: [[16 / 9, "16:9"], [1, T("a.ayarPanelleri.kare")], [null, T("a.ayarPanelleri.kendiOrani")]], enFazla: 1920, tur: "image/jpeg", kalite: 0.85 },
    EKRAN_ZEMIN_RESIM, function (u) { g.zeminResim = u; if (!u && g.zemin === "resim") { g.zemin = "renk"; zeminSec.degerAyarla("renk"); zeminGoster(); } d(); });
  function zeminGoster() { renkKutu.classList.toggle("gizli", g.zemin !== "renk"); resimKutu.classList.toggle("gizli", g.zemin !== "resim"); }
  var zeminSec = Parca.secim({ secenekler: [["yok", T("a.bolunmus.yok")], ["renk", T("a.ayarMenusu.renk")], ["resim", T("a.ekranGorunus.resim")]], deger: g.zemin || "renk", etiket: T("a.duzenleyici.arkaPlan"),
    degisince: function (v) { g.zemin = v; zeminGoster(); d(); } });
  zeminGoster();
  // Başlığı taşıyan görsel: başlığın solunda, üstünde ya da arkasında (yazı görselin üstünde)
  var yerAlan = el("div", { sinif: "alan" }, [el("span", { metin: T("a.ekranGorunus.gorselinYeri") }), Parca.secim({ secenekler: [["sol", T("a.ekranGorunus.solda")], ["ust", T("a.ayarMenusu.ustte")], ["arka", T("a.ekranGorunus.arkada")]],
    deger: g.baslikResimYer || "sol", etiket: T("a.ekranGorunus.gorselinYeri"), degisince: ata("baslikResimYer") })]);
  yerAlan.classList.toggle("gizli", !g.baslikResim);
  var baslikResim = ekranResimSecici(T("a.ekranGorunus.baslikGorseli"), g.baslikResim, { oran: null, oranlar: [[null, T("a.ayarPanelleri.kendiOrani")], [1, T("a.ayarPanelleri.kare")], [3, "3:1"], [5, "5:1"]], enFazla: 800, tur: "image/webp", kalite: 0.9 },
    EKRAN_BASLIK_RESIM, function (u) { g.baslikResim = u; yerAlan.classList.toggle("gizli", !u); d(); });
  return el("div", { sinif: "ekran-gorunus" }, [
    baslikVar ? ekranAltBaslik(T("a.ekranGorunus.baslik")) : null,
    baslikVar ? Parca.anahtar({ yazi: T("a.ekranGorunus.baslikGorunsun"), acik: g.baslikGoster !== false, degisince: ata("baslikGoster") }) : null,
    baslikVar ? Parca.alan({ etiket: T("a.ekranGorunus.baslikYazisi"), deger: g.baslik || "", enFazla: 80, degisince: ata("baslik") }) : null,
    baslikVar ? baslikResim : null, baslikVar ? yerAlan : null,
    ekranAltBaslik(T("a.ayarMenusu.yazi")),
    ekranRenkSecici(T("a.ekranGorunus.icRenk"), g.yaziRenk, ata("yaziRenk")),
    ekranRenkSecici(T("a.ekranGorunus.disCizgiKonturRengi"), g.konturRenk, ata("konturRenk")),
    Parca.kaydirici({ etiket: T("a.ekranGorunus.disCizgiKalinligi"), min: 0, max: 8, deger: g.kontur || 0, yazi: function (v) { return v ? String(v) : T("a.bolunmus.yok"); }, degisince: ata("kontur") }),
    Parca.anahtar({ yazi: T("a.ekranGorunus.golge"), acik: g.golge !== false, degisince: ata("golge") }),
    Parca.alan({ etiket: T("a.ekranGorunus.yaziTipi"), secenekler: EKRAN_YAZI_TIPI, deger: g.yaziTipi || "sistem", degisince: ata("yaziTipi") }),
    Parca.kaydirici({ etiket: T("a.ekranGorunus.yaziBoyu"), min: 14, max: 120, adim: 2, deger: g.yaziBoyu || 36, degisince: ata("yaziBoyu") }),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.hizalama") }), Parca.secim({ secenekler: [["sol", T("a.ekranGorunus.sola")], ["orta", T("a.ekranGorunus.ortaya")], ["sag", T("a.ekranGorunus.saga")]], deger: g.hizala || "sol", etiket: T("a.ayarMenusu.hizalama"), degisince: ata("hizala") })]),
    ekranAltBaslik(T("a.ekranGorunus.arkaPlanVeYer")),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.duzenleyici.arkaPlan") }), zeminSec]),
    renkKutu, resimKutu,
    Parca.anahtar({ yazi: T("a.ekranGorunus.koselerYuvarlak"), acik: g.kose !== false, degisince: ata("kose") }),
    ekranKonumSecici(g.konum || "sol-ust", ata("konum"))
  ]);
}

// Canlı önizleme: OBS'teki sayfanın kendisi deneme kipinde (sunucuya bağlanmaz), görünüş postMessage ile gider (sadece aynı adres).
// Sayfa OBS'teki gibi 1920×1080 çizilir, kutuya sığacak kadar küçültülür; arka damalı (saydam yerler).
function ekranOnizleme(sayfa, tip, veriAl) {
  var fr = el("iframe", { src: "mevcut/" + sayfa + "?deneme=1", title: T("h.dzCihazlar.onizleme"), tabindex: "-1", width: "1920", height: "1080" });
  var bekle = el("div", { sinif: "onizleme-bekle" }, [Parca.yildiz({ etiket: T("a.ekranGorunus.onizlemeYukleniyor"), buyuk: true })]);
  var kutu = el("div", { sinif: "onizleme dama" }, [fr, bekle]);
  function olcekle() { if (kutu.clientWidth) yerlestir(fr, { kaydir: "scale(" + (kutu.clientWidth / 1920) + ")" }); }
  function gonder() {
    olcekle();
    try { fr.contentWindow.postMessage(Object.assign({ tip: tip }, veriAl()), location.origin); } catch (x) {}
  }
  fr.addEventListener("load", function () { if (bekle.parentNode) bekle.parentNode.removeChild(bekle); gonder(); });
  if (window.ResizeObserver) new ResizeObserver(olcekle).observe(kutu);
  return { kutu: kutu, gonder: gonder };
}
