// ---- Sol menüde başlıkların sırası (bilgisayar; KD S8, isler/KD-kategori-duzeni.md "S8 Menüde sürükleyerek sıralama") ----
// Beş başlık (duzenleyici-bolumler.js MENU_BASLIKLARI) basılı tutulup sürüklenerek sıralanır (Parca.basiliSirala); zil yerinde kalır,
// başlık maddeleriyle birlikte taşınır, kısa basış aynı. Sıra bu cihazın görünüm kaydında (gorunumKoy("menuSira")): sunucuya ve başka cihaza gitmez.
// Kayıtta sadece bilinen başlık kimlikleri, her biri bir kez ve hepsi; bozuk ya da eksik kayıt varsayılan sıradır.
// Ayarlar → Genel'de görünüm ayarlarının yanında "Varsayılan sıraya dön" (sıra varsayılanken sönük).
var MENU_SIRA_VARSAYILAN = MENU_BASLIKLARI.map(function (m) { return m.id; });
function menuSiraAl() {
  var c = cihazGorunum(), l = c && c.menuSira, v = MENU_SIRA_VARSAYILAN;
  var gecerli = Array.isArray(l) && l.length === v.length && l.every(function (id, i) { return v.indexOf(id) >= 0 && l.indexOf(id) === i; });
  return gecerli ? l.slice() : v.slice();
}
function menuSiraVarsayilanMi() { return menuSiraAl().join("|") === MENU_SIRA_VARSAYILAN.join("|"); }
function menuSiraUygula() {
  menuSiraAl().forEach(function (id) { menuGruplari.appendChild(menuGruplari.querySelector('.p-menu-grup[data-id="' + id + '"]')); });
  var d = $("menuSiraDon"); if (d) d.disabled = menuSiraVarsayilanMi();
}
(function () {
  Parca.basiliSirala(menuGruplari, { secici: ".p-menu-grup", tutamac: "button.menu-baslik", siralayinca: function (l) { gorunumKoy("menuSira", l); menuSiraUygula(); } });
  var d = Parca.dugme({ yazi: T("a.menu.varsayilanSira"), tikla: function () { gorunumKoy("menuSira", null); menuSiraUygula(); } });
  d.id = "menuSiraDon"; d.classList.add("menu-sira-don");
  var y = $("ayarMenuSimge"), lbl = y && y.closest("label");
  if (lbl) lbl.after(d);
  menuSiraUygula();
})();
