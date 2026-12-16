// Tıklama bekçisinin Z6 Not 18 senaryoları (makro ve yayın düğmeleri ayrı; tiklama-senaryolar.cjs bunları listesine ekler).
// Ölçülenler sayıdır, görüntü değil:
//   Z6-18   Düzenleyici → Paneller düğme listesi: yayın sayfasında makro türü gruplar en alttaki kapalı "Makro düğmeleri" bölümünde,
//           makro sayfasında yayın türü gruplar kapalı "Yayın düğmeleri" bölümünde (kaybolmaz; dokununca açılır, yeniden çizimde açık
//           kalır); Makrolar grubu programa göre alt öbekli, öbekler kapalı, aramada açılır; makro düğmesinde köşe işareti (.tus-tur)
//           düğmenin içinde ve yazıya binmez, öbür düğmelerde yok
//   Z6-18t  telefon Düğme ekle: sayfanın türüne göre öbür tür en altta kapalı bölümde; paneldeki makro düğmelerinde köşe işareti
// Veri sadece bu penceredeki değişkenlerde geçici değişir (MAKROLAR, V.sayfalar, dz.sayfaId); sonunda geri konur, sunucuya bir şey gitmez.
const { uyu } = require("./pencere-ortak.cjs");

const panellerAc = (k) => require("./tiklama-senaryolar.cjs").panellerAc(k);

// Listede (kok) bölüm kuralı: öbür tür bölümü var, en altta, türü doğru; dışarıda öbür türün grubu yok, içeride bu türün grubu yok
const BOLUM_DENETIM = `function (kok, tur, ad) {
  var h = [], gruplar = {}; kutuphane().forEach(function (g) { gruplar[g.id] = grupPanelTuru(g); });
  var ot = kok.querySelector(":scope > .kut-oteki");
  if (!ot) return [ad + ": öbür tür bölümü yok"];
  if (ot.dataset.tur === tur) h.push(ad + ": öbür bölümün türü yanlış (" + ot.dataset.tur + ")");
  if (ot !== kok.lastElementChild) h.push(ad + ": öbür bölüm en altta değil");
  kok.querySelectorAll(":scope > .kut-grup:not(.kut-oteki)").forEach(function (g) { var t = gruplar[g.dataset.grup]; if (t && t !== tur) h.push(ad + ": dışarıda öbür türün grubu " + g.dataset.grup); });
  ot.querySelectorAll(":scope > .kut-grup").forEach(function (g) { var t = gruplar[g.dataset.grup]; if (!t || t === tur) h.push(ad + ": öbür bölümde bu türün grubu " + g.dataset.grup); });
  return h;
}`;

async function z18(k) {
  { const a = await panellerAc(k); if (a !== true) return a; }
  const hatalar = [];
  await k.js(`(function () {
    window.__z18 = { s: V.sayfalar, m: MAKROLAR, id: dz.sayfaId, ara: dz.arama, acik: JSON.stringify(KUT_MAKRO_OBEK ? KUT_MAKRO_OBEK.acik : {}) };
    MAKROLAR = [{ id: "z18a", ad: "Z18 Fırça", adimlar: [], sadeceProgram: "z18resim.exe" }, { id: "z18b", ad: "Z18 Kes", adimlar: [], sadeceProgram: "z18kurgu.exe" },
      { id: "z18c", ad: "Z18 Elle", adimlar: [] }];
    V.sayfalar = V.sayfalar.concat([{ id: "z18y", ad: "Z18 Yayın", dugmeler: [] }, { id: "z18m", ad: "Z18 Makro", tur: "makro", dugmeler: [] }]);
    if (KUT_MAKRO_OBEK) KUT_MAKRO_OBEK.acik = {};
    kutOtekiAcik = {}; dz.arama = ""; dz.sayfaId = "z18y"; dzCiz(); return true;
  })()`);
  try {
    await uyu(250);
    // 1) Yayın sayfası: makro grupları en altta kapalı bölümde
    const y = await k.js(`(function () {
      var kok = document.querySelector("#dzPalet .kut-liste"); if (!kok) return ["liste yok"];
      var h = (${BOLUM_DENETIM})(kok, "yayin", "yayın sayfası"), ot = kok.querySelector(":scope > .kut-oteki");
      if (ot && ot.open) h.push("yayın sayfası: öbür bölüm açık geldi");
      if (ot && !ot.querySelector('.kut-grup[data-grup="makrolar"]')) h.push("yayın sayfası: Makrolar grubu öbür bölümde değil");
      return h;
    })()`);
    hatalar.push(...y);
    // Tek dokunuşla açılır; yeniden çizimde açık kalır
    if ((await k.tikla(`$document.querySelector("#dzPalet .kut-oteki > summary")`)) !== "tamam") hatalar.push("öbür bölümün başlığına basılamadı");
    await uyu(250);
    hatalar.push(...await k.js(`(function () {
      var h = [], ot = document.querySelector("#dzPalet .kut-oteki");
      if (!ot || !ot.open) return ["dokununca öbür bölüm açılmadı"];
      var mk = ot.querySelector('.kut-grup[data-grup="makrolar"] > summary'); if (!mk || !__tk.gor(mk)) h.push("açılınca Makrolar grubu görünmüyor");
      dzCiz(); ot = document.querySelector("#dzPalet .kut-oteki"); if (!ot || !ot.open) h.push("yeniden çizimde öbür bölüm kapandı");
      return h;
    })()`));
    // 2) Makro sayfası: yayın grupları kapalı bölümde; Makrolar dışarıda, programa göre alt öbekli ve öbekler kapalı
    hatalar.push(...await k.js(`(function () {
      dz.sayfaId = "z18m"; dzCiz();
      var kok = document.querySelector("#dzPalet .kut-liste"); if (!kok) return ["makro sayfası: liste yok"];
      var h = (${BOLUM_DENETIM})(kok, "makro", "makro sayfası"), ot = kok.querySelector(":scope > .kut-oteki");
      if (ot && ot.open) h.push("makro sayfası: öbür bölüm açık geldi");
      if (ot && !ot.querySelector('.kut-grup[data-grup="sahneler"], .kut-grup[data-grup="yayinKayit"]')) h.push("makro sayfası: yayın grupları öbür bölümde değil");
      var mk = kok.querySelector(':scope > .kut-grup[data-grup="makrolar"]'); if (!mk) return h.concat(["makro sayfası: Makrolar grubu dışarıda değil"]);
      var alt = mk.querySelectorAll(":scope > .kut-alt-grup");
      if (alt.length !== 3) h.push("Makrolar alt öbek sayısı " + alt.length + " (3 beklenirdi)");
      if ([].some.call(alt, function (a) { return a.open; })) h.push("alt öbek açık geldi");
      var adlar = [].map.call(alt, function (a) { return a.querySelector(".grup-ad").textContent; }).join("|");
      if (adlar !== T("a.makro.elleYazilanlar") + "|Z18kurgu|Z18resim") h.push("alt öbek sırası/adı: " + adlar);
      if (mk.querySelectorAll(":scope > .kut-alt-grup > .palet-oge").length !== 3) h.push("alt öbeklerde makro sayısı yanlış");
      if (mk.querySelectorAll(":scope > .palet-oge").length !== 1) h.push("öbek dışında (Hepsini durdur) öğe sayısı " + mk.querySelectorAll(":scope > .palet-oge").length);
      // Aramada öbek açılır, eşleşen tek makro görünür
      dz.arama = "Z18 Fırça"; dzCiz();
      var a2 = document.querySelectorAll('#dzPalet .kut-grup[data-grup="makrolar"] > .kut-alt-grup');
      if (a2.length !== 1 || !a2[0].open || !__tk.gor(a2[0].querySelector(".palet-oge"))) h.push("aramada eşleşen öbek açık görünmedi (" + a2.length + ")");
      dz.arama = ""; dzCiz();
      return h;
    })()`));
    // 3) Köşe işareti: önizleme düğmesi (dzTus) makroda var, sahnede yok; düğmenin içinde, yazıya binmez
    hatalar.push(...await k.js(`(function () {
      var h = [], y = { z18t1: { x: 0, y: 0, w: 1, h: 1 }, z18t2: { x: 1, y: 0, w: 1, h: 1 } }, kap = dz.yerlesimEl;
      var mk = dzTus({ id: "z18t1", yazi: "Z18 Fırça", simge: "klavye", renk: Parca.palet.renk("menekse"), gorev: { tur: "makro", hedef: "z18a" } }, y, dz.m, false, dzSayfa());
      var sh = dzTus({ id: "z18t2", yazi: "Sahne", simge: "ekran", renk: Parca.palet.renk("ak"), gorev: { tur: "sahne", hedef: "x" } }, y, dz.m, false, dzSayfa());
      kap.appendChild(mk); kap.appendChild(sh);
      try {
        var i = mk.querySelector(":scope > .tus-tur");
        if (!i) h.push("makro düğmesinde köşe işareti yok");
        if (sh.querySelector(".tus-tur")) h.push("sahne düğmesinde köşe işareti var");
        if (i) {
          var r = i.getBoundingClientRect(), t = mk.getBoundingClientRect(), a = mk.querySelector(".ad").getBoundingClientRect();
          if (!r.width || r.left < t.left - 0.5 || r.top < t.top - 0.5 || r.right > t.right + 0.5 || r.bottom > t.bottom + 0.5) h.push("köşe işareti düğmenin dışında");
          if (r.width > t.width * 0.3) h.push("köşe işareti büyük (" + Math.round(r.width) + "/" + Math.round(t.width) + ")");
          // Üçgen sağ altta: yazının kutusu üçgenin köşegeninin üstünde kalmalı (yazının sağ alt köşesi üçgenin içine girmez)
          var ix = a.right - r.left, iy = a.bottom - r.top;
          if (ix > 0 && iy > 0 && ix / r.width + iy / r.height > 1) h.push("köşe işareti yazıya biniyor");
          if (!i.getAttribute("aria-label")) h.push("köşe işaretinin ekran okuyucu adı yok");
        }
      } finally { mk.remove(); sh.remove(); }
      return h;
    })()`));
  } finally {
    await k.js(`(function () { var z = window.__z18; if (!z) return true; V.sayfalar = z.s; MAKROLAR = z.m; dz.sayfaId = z.id; dz.arama = z.ara; kutOtekiAcik = {};
      if (KUT_MAKRO_OBEK) KUT_MAKRO_OBEK.acik = JSON.parse(z.acik); delete window.__z18; dzCiz(); return true; })()`);
  }
  return hatalar.length ? hatalar.join("; ") : true;
}

async function z18t(k) {
  const hatalar = [];
  for (const tur of ["yayin", "makro"]) {
    await k.js(`(function () { bolumAc("deck", true); kutOtekiAcik = {}; kutuphanePaneli(function () { panelKapat(); }, "${tur}"); return true; })()`);
    await uyu(400);
    hatalar.push(...await k.js(`(function () {
      var kok = document.querySelector("#katman .kut-liste"); if (!kok) return ["${tur}: Düğme ekle listesi yok"];
      var h = (${BOLUM_DENETIM})(kok, "${tur}", "telefon ${tur}"), ot = kok.querySelector(":scope > .kut-oteki");
      if (ot && ot.open) h.push("telefon ${tur}: öbür bölüm açık geldi");
      return h;
    })()`));
    await k.js(`(function () { panelKapat(); return true; })()`);
    await uyu(200);
  }
  // Paneldeki düğmeler: köşe işareti sadece makro düğmesinde
  hatalar.push(...await k.js(`(function () {
    var h = [], tum = {}; V.sayfalar.forEach(function (p) { (p.dugmeler || []).forEach(function (d) { tum[d.id] = d; }); });
    document.querySelectorAll("#deck .tus[data-id]").forEach(function (t) {
      var d = tum[t.dataset.id]; if (!d) return;
      var makro = (d.gorev || {}).tur === "makro", var_ = !!t.querySelector(":scope > .tus-tur");
      if (makro !== var_) h.push((makro ? "makro düğmesinde köşe işareti yok: " : "makro olmayan düğmede köşe işareti: ") + d.yazi);
    });
    return h;
  })()`));
  return hatalar.length ? hatalar.join("; ") : true;
}

const senaryolar = [
  { ad: "Z6-18 Düğme listesi sayfa türüne göre: öbür tür altta kapalı, Makrolar programa göre öbekli, makro köşe işareti", cihaz: "bilgisayar", birKez: true, calis: z18 },
  { ad: "Z6-18t Telefon Düğme ekle: öbür tür altta kapalı; paneldeki makro düğmesinde köşe işareti", cihaz: "telefon", birKez: true, calis: z18t },
];

module.exports = { senaryolar };
