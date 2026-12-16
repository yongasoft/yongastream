// yongastream · sohbet-pencere.js · Sohbet'i bilgisayarda ayrı pencereye alma (iş kartı PB, S2; masaustu/sohbet-pencere.mjs)
"use strict";
// Sadece masaüstü programında (window.yongaMasaustu.sohbetPencere); telefonda ve tarayıcıda hiçbir şey eklemez. İki kip:
// - Ana pencere: Sohbet bölümünün üstünde "Ayrı pencereye al". Pencere açıkken bölümde akış yerine "Sohbet ayrı pencerede" + "Yerine al".
// - Ayrı pencere (aynı sayfa, adres "?pencere=sohbet"): sadece Sohbet (menü, başlık, öbür bölümler yok); üstte "Her zaman üstte" anahtarı
//   ve "Yerine al" (pencerenin çarpısı da yerine alır). Bu pencere ses çalmaz (sesler ana pencerede, iki kez duyulmasın) ve açık bölümü
//   kayda yazmaz (ana pencere yenilenince kendi yerine dönsün; ortak.js bolumAc). Akış, sayı ve güvenilmeyen metin kuralları sohbet.js'te.
var SOHBET_PENCERESI = !!(window.yongaMasaustu && window.yongaMasaustu.sohbetPencere) && new URLSearchParams(location.search).get("pencere") === "sohbet";
var SP = { durum: { acik: false, ustte: false }, kap: null, ustte: null };

function sohbetPencereApi() { return window.yongaMasaustu && window.yongaMasaustu.sohbetPencere ? window.yongaMasaustu.sohbetPencere : null; }
function sohbetPencereUygula() {
  if (!SP.kap) return;
  SP.kap.classList.toggle("sohbet-ayrik", !SOHBET_PENCERESI && SP.durum.acik);
  if (SP.ustte && SP.ustte.girdi.checked !== SP.durum.ustte) SP.ustte.girdi.checked = SP.durum.ustte;
}
// sohbet.js bölümü kurunca çağırır: düğmeler bölümün araç satırına (yazı boyu düğmesinin önüne; ana pencerede "ayrı pencerede" durumu da)
function sohbetPencereEkle(kap) {
  var api = sohbetPencereApi(); if (!api || SP.kap) return;
  SP.kap = kap;
  var yerineAl = Parca.dugme({ yazi: T("a.sohbet.yerineAl"), simge: "geri", tur: "duz", tikla: function () { api.kapat(); } });
  var arac = kap.querySelector(".sohbet-arac");
  if (!arac) { arac = el("div", { sinif: "sohbet-arac" }); kap.insertBefore(arac, kap.firstChild); }
  var once = arac.firstChild;
  if (SOHBET_PENCERESI) {
    SP.ustte = Parca.anahtar({ yazi: T("a.sohbet.hepUstte"), acik: SP.durum.ustte, degisince: function (a) { api.ustte(a); } });
    arac.insertBefore(SP.ustte, once); arac.insertBefore(yerineAl, once);
  } else {
    arac.insertBefore(Parca.dugme({ yazi: T("a.sohbet.ayriPencere"), simge: "disaAktar", tur: "duz", tikla: function () { api.ac(); } }), once);
    var bos = Parca.bos({ simge: "sohbet", baslik: T("a.sohbet.ayriPencerede"), dugme: { yazi: T("a.sohbet.yerineAl"), tikla: function () { api.kapat(); } } });
    bos.classList.add("sohbet-ayrik-bos");
    kap.appendChild(bos);
  }
  sohbetPencereUygula();
}
(function () {
  var api = sohbetPencereApi(); if (!api) return;
  if (SOHBET_PENCERESI) {
    document.documentElement.classList.add("sohbet-penceresi");
    document.title = T("h.genel.sohbet");
    Parca.ses.cal = function () {}; // golge-istisna: bu pencerede ses yok (ana pencere çalar)
  }
  api.durum(function (d) { SP.durum = d; sohbetPencereUygula(); });
})();
