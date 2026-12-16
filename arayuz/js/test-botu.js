// yongastream · test-botu.js · Ayarlar → Genel → Test botu: onay kutusuyla başlayan gerçek deneme (sadece bilgisayar)
"use strict";
// =====================================================================
// TEST BOTU (iş kartı KT). İki düğme: "Kontrol et" (dene.js; hiçbir şeye dokunmayan yoklama) ve "Test botunu çalıştır" (bu dosya).
//   "Test botunu çalıştır" önce ne yapacağını sayan bir pencere açar; onay kutusu işaretlenmeden başlamaz. Sırayla iki iş
//   (TB_ISLER): OBS denemesi (sunucu/test-botu.js islem "obs") ve bilgisayar denemesi (islem "bilgisayar": deneme penceresi, tuş, ses, program).
//   Önceki denemeden OBS'te kalan varsa "Kalanları temizle" görünür (islem "temizle"; sadece işaretli deneme öğeleri).
//   Rapor dene.js'in listesiyle aynı biçimde (DENE) gösterilir ve kopyalanır; diske yazılmaz.
// =====================================================================
var TB = { calisiyor: false, kalan: 0 };
var TB_SURE = 180000; // OBS'te kaynak kurma, geri okuma ve temizlik (yavaş OBS'te birkaç on saniye sürebilir)
// Pencerede sayılan işler (sırayla çalışır)
var TB_ISLER = [{ islem: "obs", maddeler: ["a.testBotu.obsSahne", "a.testBotu.obsGecis", "a.testBotu.obsSil"] },
  { islem: "bilgisayar", maddeler: ["a.testBotu.pcPencere", "a.testBotu.pcProgram", "a.testBotu.pcIz", "a.testBotu.obsYayin", "a.testBotu.pcDokunma"] }];

// Numaralı cevap dene.js'in bekleyen listesine gider (deneIste)
baglanti.on("testBotuSonuc", function (m) { var f = deneBekleyen[m.istek]; if (f) { delete deneBekleyen[m.istek]; f(m); } });

function testBotuPencere() {
  if (TB.calisiyor || deneCalisiyor) return;
  var basla = Parca.dugme({ yazi: T("a.testBotu.basla"), tur: "ana", devreDisi: true, tikla: function () { perde.kapat(); testBotuBaslat(TB_ISLER.map(function (x) { return x.islem; })); } });
  var kutu = Parca.onayKutusu({ yazi: T("a.testBotu.eminim"), degisince: function (isaretli) { basla.disabled = !isaretli; } });
  var maddeler = [];
  TB_ISLER.forEach(function (x) { x.maddeler.forEach(function (k) { maddeler.push(el("li", { metin: T(k) })); }); });
  var perde = Parca.pencere({ baslik: T("a.testBotu.baslik"), carpi: true,
    icerik: [el("p", { metin: T("a.testBotu.neYapacak") }), el("ul", {}, maddeler), kutu],
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }, basla] });
}

// İşleri sırayla çalıştırır; satırlar tek raporda birleşir (DENE). islemler: ["obs"] ya da ["temizle"]
function testBotuBaslat(islemler) {
  if (TB.calisiyor || deneCalisiyor) return;
  TB.calisiyor = true; deneCiz();
  var bas = Date.now(), liste = [], i = 0;
  (function sonraki() {
    if (i >= islemler.length) {
      DENE = { zaman: new Date(), surum: DENE ? DENE.surum : "", baslik: T("a.testBotu.baslik"), liste: liste, ms: Date.now() - bas };
      TB.calisiyor = false; deneCiz();
      return;
    }
    var islem = islemler[i++];
    deneIste({ tip: "testBotu", islem: islem, dil: Dil.aktif() }, TB_SURE, function (x) {
      var r = x.m && !x.m.hata ? x.m : null;
      if (r) { liste = liste.concat(r.liste || []); if (typeof r.kalan === "number") TB.kalan = r.kalan; }
      else liste.push({ grup: T("a.testBotu.baslik"), ad: T("a.testBotu.is." + islem), durum: "hata",
        deger: x.sureDoldu ? T("a.dene.cevapGelmedi", { sayi: TB_SURE / 1000 }) : x.m ? deneGizle(x.m.hata) : T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil") });
      sonraki();
    });
  })();
}

// dene.js deneCiz'in düğme satırına: gerçek deneme ve (kalan varsa) temizle
function testBotuDugmeleri() {
  var mesgul = TB.calisiyor || deneCalisiyor;
  return [
    Parca.dugme({ yazi: TB.calisiyor ? T("a.dene.deneniyor") : T("a.testBotu.calistir"), simge: "bocek", devreDisi: mesgul, tikla: testBotuPencere }),
    TB.kalan ? Parca.dugme({ yazi: T("a.testBotu.temizle"), simge: "cop", devreDisi: mesgul, tikla: function () { testBotuBaslat(["temizle"]); } }) : null,
  ];
}
