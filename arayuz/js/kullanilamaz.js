// yongastream · js/kullanilamaz.js · "Program kullanılamaz" penceresinin sayfası (HG 3. parça; arayuz/kullanilamaz.html).
// Sadece masaustu/kullanilamaz.mjs'in açtığı ayrı pencerede çalışır (dosyadan; sunucu çalışmasa da açılır). Yazılar ana süreçten,
// dil motorundan (sunucu/dil.js) hazır gelir; sayfa sadece şunları isteyebilir: sorun raporunu kaydet, yeniden başlat
// (geçen seferi anlatırken yeniden başlatmanın yerine: pencereyi kapat). Yazılar textContent ile basılır.
(function () {
  "use strict";
  var k = window.yongaKullanilamaz;
  if (!k) return;
  function oge(id) { return document.getElementById(id); }
  function yaz(o, s) { if (o && typeof s === "string" && s) o.textContent = s; }
  k.bilgi().then(function (b) {
    if (!b) return;
    var y = b.yazilar || {};
    document.documentElement.lang = b.dil || "tr";
    document.querySelectorAll("[data-t]").forEach(function (o) { yaz(o, y[o.getAttribute("data-t")]); });
    yaz(oge("neden"), b.neden);
    if (b.gecen) { yaz(oge("baslik"), y["masaustu.kullanilamaz.gecenBaslik"]); yaz(oge("yeniden"), y["masaustu.kullanilamaz.kapat"]); }
    var durum = oge("durum"), sorun = oge("sorun"), yeniden = oge("yeniden");
    sorun.onclick = function () {
      sorun.disabled = true;
      k.sorunBildir().then(function (s) {
        sorun.disabled = false;
        if (s === "vazgecti") return;
        durum.classList.remove("gizli");
        durum.classList.toggle("p-yazi-iyi", s === "kaydedildi");
        durum.classList.toggle("p-yazi-kotu", s !== "kaydedildi");
        yaz(durum, y[s === "kaydedildi" ? "masaustu.kullanilamaz.kaydedildi" : "masaustu.kullanilamaz.kaydedilemedi"]);
      });
    };
    yeniden.onclick = function () { yeniden.disabled = true; if (b.gecen) k.kapat(); else k.yenidenBaslat(); };
    yeniden.focus();
  });
})();
