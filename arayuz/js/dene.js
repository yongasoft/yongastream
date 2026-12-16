// yongastream · dene.js · Ayarlar → Genel → Test botu → "Kontrol et" (sadece bilgisayar)
"use strict";
// =====================================================================
// KENDİNİ DENE: program kendini tehlikesizce dener, yeşil/sarı/kırmızı liste gösterir.
//   Sunucu tarafı (sunucu/dene.js): bölümler, OBS'ten sadece okuma, ekran sayfaları, cihazlar, sertifika/şifreleme, ayar dosyaları.
//   Bu dosya ayrıca arayüzün GERÇEK istek→cevap yolunu dener: sahne bilgisi, kısayol programları ve kurulu programlar istekleri
//   gönderilir, cevap baglanti.js'in dağıtımından geçip buraya süresinde ulaşıyor mu bakılır (dağıtımda eksik tip, cevap vermeyen
//   sunucu ya da yavaşlık burada görünür). Hiçbir şey değişmez: tuş/fare yok, OBS'e yazma yok, makro yok, dosya yazılmaz;
//   rapor bellekte kalır. "Ayrıntıyı kopyala" raporu düz yazı olarak panoya koyar (yol, pencere başlığı, şifre, anahtar yok).
//   Aynı kartın ikinci düğmesi ("Test botunu çalıştır", gerçek OBS denemesi) test-botu.js'tedir; o dosya bundan önce yüklenir.
// =====================================================================
var DENE = null, deneCalisiyor = false;
var DENE_SURE = 60000;       // sunucu raporu (OBS okumaları ve sayfalar birkaç saniye sürebilir)
var DENE_YAVAS_MS = 3000;    // istek→cevap bundan uzunsa sarı
var deneSira = 1000000, deneBekleyen = {}, deneProgramBekleyen = null; // istek numaraları diğer bölümlerinkiyle karışmaz
var DENE_DURUM = { iyi: [T("a.baslat.tamam"), "iyi"], uyari: [T("a.dene.dikkat"), "sim"], hata: [T("a.dene.hata"), "kotu"], atlandi: [T("a.dene.atlandi"), ""] };

function deneGizle(s) {
  return String(s || "").replace(/file:\/\/\S+/gi, "…").replace(/[A-Za-z]:[\\/][^\s'"]*/g, "…").replace(/\\\\[^\s'"]+/g, "…").slice(0, 120);
}
// Numaralı cevaplar (sunucu numarayı aynen döndürür). Diğer bölümlerin dinleyicileri bu numaraları tanımadığı için dokunmaz.
["deneSonuc", "sahneBilgi", "kisayolProgramlari", "kisayolHata"].forEach(function (t) {
  baglanti.on(t, function (m) { var f = deneBekleyen[m.istek]; if (f) { delete deneBekleyen[m.istek]; f(m); } });
});
// Kurulu programlar cevabı numara taşımaz: bekleyen tek isteğe ilk "kurulu" listesi gider
baglanti.on("programListesi", function (m) { if (deneProgramBekleyen && m.tur === "kurulu") { var f = deneProgramBekleyen; deneProgramBekleyen = null; f(m); } });
baglanti.on("sunucu", function (bagli) {
  if (bagli) return;
  Object.keys(deneBekleyen).forEach(function (no) { var f = deneBekleyen[no]; delete deneBekleyen[no]; f(null); });
  if (deneProgramBekleyen) { var f = deneProgramBekleyen; deneProgramBekleyen = null; f(null); }
});

// İsteği gönderir, cevabı bekler. sonra({ m, ms } | { m: null } (bağlantı koptu/yok) | { sureDoldu: true })
function deneIste(mesaj, sure, sonra) {
  var bas = Date.now(), bitti = false, z = null, no = 0, programMi = mesaj.tip === "programListesi";
  var al = function (m) { son({ m: m, ms: Date.now() - bas }); };
  function son(x) {
    if (bitti) return; bitti = true; clearTimeout(z);
    if (programMi) { if (deneProgramBekleyen === al) deneProgramBekleyen = null; } else delete deneBekleyen[no];
    sonra(x);
  }
  if (programMi) deneProgramBekleyen = al; // deneme aynı anda tek çalışır (deneCalisiyor)
  else { no = ++deneSira; mesaj.istek = no; deneBekleyen[no] = al; }
  z = setTimeout(function () { son({ sureDoldu: true }); }, sure);
  if (!baglanti.gonder(mesaj)) son({ m: null });
}

// Arayüzün istek→cevap yolu; her biri sırayla (süreler birbirini etkilemesin). Sonuç: [{ grup, ad, durum, deger }]
var DENE_ISTEKLER = [
  { ad: T("a.dene.sahneBilgisi"), mesaj: function () { return { tip: "sahneBilgi" }; }, sure: function () { return typeof SAHNE_SURE === "number" ? SAHNE_SURE : 10000; },
    yaz: function (m) { return m.hata ? { durum: baglantiDurum !== "bagli" ? "uyari" : "hata", deger: deneGizle(m.hata) } : { deger: T("a.dene.goruntuKaynagi", { sayi: (m.kaynaklar || []).length }) }; } },
  { ad: T("a.dene.kisayolProgramlari"), mesaj: function () { return { tip: "kisayolProgramlari", simgesiz: true }; }, sure: function () { return typeof KISAYOL_SURE === "number" ? KISAYOL_SURE : 15000; },
    yaz: function (m) { return m.tip === "kisayolHata" ? { durum: "hata", deger: deneGizle(m.hata) } : { deger: (m.liste || []).length + " desteklenen program kurulu" }; } },
  { ad: T("a.dene.kuruluProgramlar"), mesaj: function () { return { tip: "programListesi", tur: "kurulu" }; }, sure: function () { return 15000; },
    yaz: function (m) { return m.hata ? { durum: "hata", deger: deneGizle(m.hata) } : { deger: (m.liste || []).length + " program" }; } },
];
function deneIstekleri(bitti) {
  var sonuc = [], i = 0;
  (function sonraki() {
    if (i >= DENE_ISTEKLER.length) return bitti(sonuc);
    var d = DENE_ISTEKLER[i++], sure = d.sure();
    deneIste(d.mesaj(), sure, function (x) {
      var s = { grup: T("a.dene.istekCevap"), ad: d.ad };
      if (x.sureDoldu) { s.durum = "hata"; s.deger = T("a.dene.arayuzeUlasmadi", { sayi: Math.round(sure / 1000) }); }
      else if (!x.m) { s.durum = "hata"; s.deger = T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"); }
      else {
        var y = d.yaz(x.m);
        s.durum = y.durum || (x.ms > DENE_YAVAS_MS ? "uyari" : "iyi");
        s.deger = y.deger + " · " + x.ms + " ms";
      }
      sonuc.push(s); sonraki();
    });
  })();
}

// Bu sayfanın kendi hataları (kayit.js ARAYUZ_HATALARI): sayfa yüklenirken ya da bir bölüm çizilirken çıkan hata kırmızı görünür
function deneArayuz() {
  var l = typeof ARAYUZ_HATALARI !== "undefined" ? ARAYUZ_HATALARI : [];
  return { grup: T("a.dene.arayuzGrup"), ad: T("a.dene.buSayfa"), durum: l.length ? "hata" : "iyi",
    deger: l.length ? T("a.dene.arayuzHatasi", { sayi: l.length, ilk: deneGizle(l[0]) }) : T("a.dene.hataYok") };
}
function deneBaslat() {
  if (deneCalisiyor || TB.calisiyor) return;
  deneCalisiyor = true; DENE = null; deneCiz();
  var bas = Date.now();
  deneIste({ tip: "kendiniDene" }, DENE_SURE, function (x) {
    var r = x.m && !x.m.hata ? x.m : null, liste = r ? r.liste || [] : [];
    if (r) TB.kalan = r.obsKalan || 0;
    if (!r) liste = [{ grup: T("a.dene.sunucu"), ad: T("sunucu.bolum.dene"), durum: "hata",
      deger: x.sureDoldu ? T("a.dene.cevapGelmedi", { sayi: DENE_SURE / 1000 }) : x.m ? deneGizle(x.m.hata) : T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil") }];
    deneIstekleri(function (istekler) {
      DENE = { zaman: new Date(), surum: r ? r.surum : "", liste: [deneArayuz()].concat(liste, istekler), ms: Date.now() - bas };
      deneCalisiyor = false; deneCiz();
    });
  });
}

// Düz yazı rapor (hata bildirmek için): sadece rapordaki sabit yazılar ve sayılar
function deneMetni() {
  var ust = "yongastream · " + (DENE.baslik || T("a.testBotu.baslik")) + " · " + DENE.zaman.toLocaleString(Dil.aktif()) + (DENE.surum ? " · " + T("a.dene.surumYazi", { surum: DENE.surum }) : "") + " · " + Math.round(DENE.ms / 100) / 10 + " sn"; // dil-tr
  return ust + "\n" + DENE.liste.map(function (s) {
    return "[" + DENE_DURUM[s.durum][0].toLocaleUpperCase(Dil.aktif()) + "] " + s.grup + " › " + s.ad + ": " + s.deger;
  }).join("\n");
}
function deneKopyala() {
  if (!DENE) return;
  var metin = deneMetni(), bitti = function () { toast(T("a.dene.raporPanoyaKopyalandi")); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(metin).then(bitti, eskiKopya);
  else eskiKopya();
  function eskiKopya() { var ta = el("textarea"); ta.value = metin; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); bitti(); } catch (e) { toast(T("a.ayarlar.kopyalanamadi")); } ta.remove(); } // parca-istisna: panoya kopyalama yedeği, görünmez
}

function deneSay(liste, durum) { return liste.filter(function (s) { return s.durum === durum; }).length; }
function deneOzet(liste) {
  var h = deneSay(liste, "hata"), u = deneSay(liste, "uyari");
  if (!h && !u) return Parca.rozet(T("a.dene.hepsiTamam"), "iyi", true);
  return Parca.rozet([h ? h + " hata" : "", u ? u + " dikkat" : ""].filter(Boolean).join(", "), h ? "kotu" : "sim", true);
}

function deneCiz() {
  var k = $("deneIcerik"); if (!k) return;
  k.textContent = "";
  var mesgul = deneCalisiyor || TB.calisiyor;
  k.appendChild(el("div", { sinif: "satir" }, [
    Parca.dugme({ yazi: deneCalisiyor ? T("a.dene.deneniyor") : T("a.testBotu.kontrol"), tur: "ana", devreDisi: mesgul, tikla: deneBaslat })]
    .concat(testBotuDugmeleri(), [
    Parca.dugme({ yazi: T("a.dene.ayrintiyiKopyala"), simge: "kopyala", sadeceSimge: true, devreDisi: !DENE || mesgul, tikla: deneKopyala }),
    DENE && !mesgul ? deneOzet(DENE.liste) : null])));
  if (mesgul) return k.appendChild(Parca.yukleniyor(4, T("a.dene.deneniyor")));
  if (!DENE) return;
  k.appendChild(agUyari());
  var gruplar = [];
  DENE.liste.forEach(function (s) { if (gruplar.indexOf(s.grup) < 0) gruplar.push(s.grup); });
  gruplar.forEach(function (g) {
    var l = DENE.liste.filter(function (s) { return s.grup === g; });
    k.appendChild(Parca.acilir({ ad: g, sag: deneOzet(l), acik: deneSay(l, "iyi") < l.length,
      icerik: function () { return l.map(function (s) { var d = DENE_DURUM[s.durum]; return Parca.satir({ ad: s.ad, alt: s.deger, sag: Parca.rozet(d[0], d[1], true) }); }); } }));
  });
}
deneCiz();
