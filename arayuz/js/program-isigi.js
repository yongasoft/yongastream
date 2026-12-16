// yongastream · program-isigi.js · Program ışığı (iş kartı DK, Ek 1; karar 9.12)
"use strict";
// Program açan düğme (makro, klasörden düğme) o program açıkken çerçevesinde tema renginde ışık + nokta gösterir; öndeyse daha belirgin
// (motor: Parca.panelDugmesi durum.program, Parca.panelDugmesiIsik). Veri sunucunun "programIsigi" widget kaynağından (sunucu/program-isigi.js):
// panelde program düğmesi varken PI_ISTEK_MS'de bir "widgetIste" gider; sunucu sadece değişince ve bütün cihazlara aynı anda gönderir.
// Gelen veri sadece düğme kimliği → 1 (açık) / 2 (önde); program adı ve pencere başlığı gelmez. Kilitli cihaza gelmez.
var PI_KAYNAK = "programIsigi", PI_ISTEK_MS = 3000, PI_GOREV = { makro: "m:", klasorOgesi: "k:" };

// Düğmenin ışığı: 0 kapalı, 1 açık, 2 önde
function programIsigi(d) {
  var g = (d && d.gorev) || {}, v = typeof WIDGET_VERI !== "undefined" ? WIDGET_VERI[PI_KAYNAK] : null, on = PI_GOREV[g.tur];
  if (!v || !on || typeof g.hedef !== "string") return 0;
  var n = v[on + g.hedef];
  return n === 2 ? 2 : n === 1 ? 1 : 0;
}
function piDugmeler() {
  if (typeof aktifBolum === "undefined" || aktifBolum !== "deck" || typeof sayfa !== "function") return [];
  var s = sayfa(); return s && Array.isArray(s.dugmeler) ? s.dugmeler.filter(function (d) { return PI_GOREV[(d.gorev || {}).tur]; }) : [];
}
function piIste() {
  if (document.hidden || typeof widgetAlabilir !== "function" || !widgetAlabilir() || typeof baglanti.gonder !== "function") return;
  if (piDugmeler().length) baglanti.gonder({ tip: "widgetIste", ids: [PI_KAYNAK] });
}
// Gelen veri ekrandaki düğmelere yerinde uygulanır (panel yeniden çizilmez)
function piUygula() {
  piDugmeler().forEach(function (d) {
    var t = document.querySelector('#izgara .tus[data-id="' + String(d.id).replace(/["\\]/g, "") + '"]');
    if (t) Parca.panelDugmesiIsik(t, programIsigi(d));
  });
}
baglanti.on("widget", function (m) { if (m && m.id === PI_KAYNAK) piUygula(); });
setInterval(piIste, PI_ISTEK_MS);
document.addEventListener("visibilitychange", piIste);
