// Z7 13.12-p (notlar 33-38): görsel bütünlük (tiklama-senaryolar.cjs listesine ekler).
//   GB-1 simge çizgisi tek jetondan (ölçekli çizimler dahil); boş durum: kutulu simge yok, kaya resmi, artı + yazı.
//   GB-2 Ayarlar, Mikser, Hata Ayıklama ve Paneller'in sütunlu sekmeleri aynı yerleşim: ortada, sağ-sol boşluk eşit.
//   GB-3 OBS durumu bütün tema × tema renginde koyuda en az 4.5, açık temalarda en az 3 karşıtlık (simge grafik öğe, WCAG 1.4.11; 13.12 gece: açıkta gri simgeden ayrışsın diye); simge temiz kalır (çizik sadece istenirse).
const GB1 = `(async function () {
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var hata = [], kok = getComputedStyle(document.documentElement), kalin = parseFloat(kok.getPropertyValue("--simge-cizgi"));
  if (!(kalin > 2)) hata.push("simge çizgisi kalınlaşmamış (" + kalin + ")");
  var d = document.createElement("div"); document.body.appendChild(d);
  ["arti", "eksi", "goz", "kronometre", "uyari", "cop"].forEach(function (ad) {
    var s = simge(ad); d.appendChild(s);
    var g = s.querySelector("g[transform^=matrix]"), a = g ? parseFloat(g.getAttribute("transform").slice(7)) : 1;
    var etkin = parseFloat(getComputedStyle(g || s).strokeWidth) * a;
    if (Math.abs(etkin - kalin) > 0.05) hata.push(ad + " çizgisi " + etkin.toFixed(2) + " (beklenen " + kalin + ")");
  });
  var kart = Parca.bos({ simge: "bant", baslik: "x", dugme: { yazi: "y", ekleme: true, tikla: function () {} } }); d.appendChild(kart);
  var svg = [].filter.call(kart.children, function (c) { return c.tagName.toLowerCase() === "svg"; });
  if (svg.length !== 1 || !svg[0].classList.contains("bos-kaya") || !svg[0].getClientRects().length) hata.push("boş durumda tek çizim kaya resmi değil");
  if (!kart.querySelector(":scope > .dugme.ana svg")) hata.push("boş durumun ekleme düğmesinde artı yok");
  d.remove();
  return { hata: hata };
})()`;
const GB2 = `(async function () {
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var hata = [], olc = [innerWidth];
  var say = function (ad, bolum, secici) {
    var b = document.getElementById("bolum-" + bolum), l = [].filter.call(b.querySelectorAll(secici), function (e) { return e.getClientRects().length; });
    if (!l.length) return;
    var br = b.getBoundingClientRect(), s = getComputedStyle(b), sol = 1e9, sag = -1e9;
    l.forEach(function (e) { var r = e.getBoundingClientRect(); sol = Math.min(sol, r.left); sag = Math.max(sag, r.right); });
    var a = sol - (br.left + parseFloat(s.paddingLeft)), c = (br.left + b.clientWidth - parseFloat(s.paddingRight)) - sag;
    olc.push(ad + " " + Math.round(a) + "/" + Math.round(c));
    if (Math.abs(a - c) > 3) hata.push(ad + ": sol " + Math.round(a) + " sağ " + Math.round(c));
  };
  bolumAc("ayar", true); await u(400); say("ayar", "ayar", ".ayar-grup:not(.gizli) .kart");
  bolumAc("mikser", true); await u(400); say("mikser", "mikser", ".kart");
  bolumAc("hata", true); await u(400); say("hata", "hata", ".kart, .istatistik");
  bolumAc("duzen", true); await u(400);
  for (var id of ["makrolar", "sayaclar", "listeler", "yayinEkranlari", "otomasyonlar"]) { dzBolumAc(id); await u(400); say(id, "duzen", '.dz-bolum[data-dz-bolum~="' + id + '"] > .kart'); }
  dzBolumAc("paneller"); bolumAc("ayar", true);
  return { hata: hata, olc: olc };
})()`;
const GB3 = `(async function () {
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var hata = [], enAz = 99;
  var renkOlc = function (ad) { var x = document.createElement("i"); x.style.color = "var(" + ad + ")"; document.body.appendChild(x); var c = getComputedStyle(x).color; x.remove(); return c; };
  var eski = gorunumAl("renk"), tema = zeminTemasi();
  var renkler = [""].concat(Parca.palet.renkler.reduce(function (a, g) { return a.concat(g.renkler || g); }, []).map(function (r) { return Array.isArray(r) ? r[0] : r.renk || r; }));
  for (var t of ["koyu", "oled", "gece", "acik", "beyaz", "sade"]) {
    localStorage.setItem(TEMA_ANAHTAR, t); zeminUygula();
    for (var r of renkler) {
      gorunumKoy("renk", r); temaUygula();
      ["iyi", "kotu"].forEach(function (d) {
        ["--zemin", "--yuzey", "--yuzey2"].forEach(function (y) {
          var k = Parca.karsitlik(renkOlc("--durum-simge-" + d), renkOlc(y));
          if (k != null) { enAz = Math.min(enAz, k); if (k < ((t === "acik" || t === "beyaz") ? 2.95 : 4.45)) hata.push(t + " " + r + " " + d + " " + y + " " + k.toFixed(2)); }
        });
      });
    }
  }
  localStorage.setItem(TEMA_ANAHTAR, tema); gorunumKoy("renk", eski || ""); zeminUygula(); temaUygula();
  var b = document.createElement("span"); b.appendChild(simge("katman")); document.body.appendChild(b);
  Parca.durumSimge(b, "kotu"); if (b.querySelector(".s-cizik")) hata.push("bağlı değil simgesinde istenmeden çizik var");
  Parca.durumSimge(b, "kotu", { cizik: true }); if (!b.querySelector(".s-cizik")) hata.push("çizik seçeneği çalışmıyor");
  Parca.durumSimge(b, "iyi"); if (b.querySelector(".s-cizik")) hata.push("bağlı simgesinde çizik kalmış");
  b.remove();
  return { hata: hata.slice(0, 6), renk: renkler.length, enAz: Math.round(enAz * 100) / 100 };
})()`;
const calistir = (kod) => async (k) => {
  const r = await k.js(kod, 40000);
  if (!r || !r.hata) return "ölçülemedi";
  if (process.env.GB_OLCU) require("node:fs").appendFileSync(process.env.GB_OLCU, JSON.stringify(r) + "\n");
  return r.hata.length ? r.hata.join(" | ") : true;
};
module.exports = { senaryolar: [
  { ad: "GB-1 Simge çizgisi tek kalınlık; boş durum kaya resimli, artı + yazı", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: calistir(GB1) },
  { ad: "GB-2 Sütunlu sayfalar aynı yerleşim (ortada, sağ-sol eşit)", cihaz: "bilgisayar", birKez: true, genislikler: [1920], calis: async (k, yer, g) => { await k.olcu(2200, 1100); await k.js(`window.dispatchEvent(new Event("resize")); true`); const r = await calistir(GB2)(k); await k.olcu(1366, 800); return r; } },
  { ad: "GB-3 Durum rengi her tema renginde karşıtlıklı, simge temiz", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: calistir(GB3) },
] };
