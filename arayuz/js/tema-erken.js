// yongastream · tema-erken.js · Açılışta, CSS'ten önce bu cihazın görünüş seçimleri (index.html ve cevrimdisi.html ortak; C kartı)
// Yarım çizilmiş ekran görünmesin diye tema hemen uygulanır. Kural ortak.js zeminTemasi/zeminUygula, desenUygula, yaziTipiUygula ile aynı.
"use strict";
(function () {
  var kok = document.documentElement;
  // Tek tema listesi (P2): Koyu, OLED, Gece, Açık, Beyaz (Açık + .tema-beyaz, Z7 C5), Sade koyu, Cihaza göre.
  // Eski ayrı "Görünüm: Sade koyu" seçimi (yongastream_gorunum) koyu temalardan biriyle birlikteyse "Sade koyu" temasına döner.
  var t = "", g = ""; try { t = localStorage.getItem("yongastream_tema") || ""; g = localStorage.getItem("yongastream_gorunum") || ""; } catch (e) {}
  if (g === "gorunum-sade" && t !== "acik" && t !== "sistem") t = "sade";
  if (!/^(koyu|acik|beyaz|oled|gece|sade|sistem)$/.test(t)) t = "koyu";
  if (t === "sistem") t = matchMedia("(prefers-color-scheme: light)").matches ? "acik" : "koyu";
  var sade = t === "sade"; if (sade) t = "koyu";
  var beyaz = t === "beyaz"; if (beyaz) t = "acik";
  kok.setAttribute("data-tema", t);
  kok.classList.add("gorunum-yonga"); // parçalar her temada Türkmorfizm; Sade koyu sadece renk takımı
  if (sade) kok.classList.add("gorunum-sade");
  if (beyaz) kok.classList.add("tema-beyaz");
  // Desen ve yazı tipi (bu cihazın seçimi)
  try { if (localStorage.getItem("yongastream_desen") === "0") kok.classList.add("desen-yok"); } catch (e) {}
  try { var yt = localStorage.getItem("yongastream_yazi_tipi") || ""; if (/^(yuvarlak|klasik|dar)$/.test(yt)) kok.classList.add("yazi-tipi-" + yt); } catch (e) {}
  // Cam (bulanık yüzey) zayıf cihazda kapalı: az çekirdek ya da az bellek
  try { if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 2)) kok.classList.add("cam-yok"); } catch (e) {}
  // Son tema rengi (ortak.js temaUygula saklar): ortak ayar gelmeden önce de doğru renk (I11)
  try { var vr = localStorage.getItem("yongastream_tema_rengi") || ""; if (/^#[0-9a-f]{6}$/i.test(vr)) kok.style.setProperty("--vurgu", vr); } catch (e) {}
})();
