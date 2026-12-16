// yongastream · js/test-penceresi.js · Test botunun deneme penceresi (iş kartı KT, Parça 3; arayuz/test-penceresi.html). Gelen tuşları ve yazıyı
// bellekte sayar, kısa deneme sesini kısık çalar. Sonucu ana süreç okur (masaustu/test-penceresi.mjs); sayfa hiçbir yere göndermez.
"use strict";
var testPenceresi = (function () {
  var SES = "mevcut/sahne_onay.wav", SEVIYE = 0.25, EN_COK = 5000;
  var tuslar = [], girdi = document.getElementById("girdi");
  // Kodu olmayan tuş (doğrudan gönderilen yazı) burada sayılmaz, yazı kutusundan okunur
  window.addEventListener("keydown", function (e) { if (e.code && !e.repeat) tuslar.push(e.code); });
  function odakla() { girdi.focus(); }
  window.addEventListener("focus", odakla);
  girdi.addEventListener("blur", function () { setTimeout(odakla, 0); });
  odakla();
  return {
    yazilar: function (y) { document.title = y.baslik; document.getElementById("baslik").textContent = y.baslik; document.getElementById("metin").textContent = y.metin; },
    gelen: function () { return { tuslar: tuslar.slice(), yazi: girdi.value }; },
    // true: çalmaya başladı ve sonuna geldi
    sesCal: function () {
      return new Promise(function (coz) {
        var s = new Audio(SES), basladi = false, z = setTimeout(function () { s.pause(); coz(false); }, EN_COK);
        function bitti(ok) { clearTimeout(z); coz(ok); }
        s.volume = SEVIYE;
        s.onplaying = function () { basladi = true; };
        s.onended = function () { bitti(basladi); };
        s.onerror = function () { bitti(false); };
        s.play().catch(function () { bitti(false); });
      });
    },
  };
})();
