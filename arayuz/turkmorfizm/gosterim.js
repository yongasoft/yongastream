// Türkmorfizm · gosterim.js · CANLI GÖSTERİM OYNATICISI (Parca.gosterim; TASARIM.md 7d "Canlı gösterim", Bitig → Bileşenler)
// Video/GIF değil: programın kendi parçalarıyla (Parca.*) çizilmiş küçük bir sahne, sahte bir el (imleç) gelir, basar, sürükler, çevirir;
// adım adım oynar. Yazılar dil motorundan, renk ve köşe temadan gelir (sahne sayfanın içinde çizildiği için tema ve koyu/açık kendiliğinden yansır).
// Bağımsız parça: Rehber'e gömülü değildir; hangi sayfa yüklerse (Rehber, ilk açılış kurulumu, tanıtım sunumu) Parca.gosterim({...}) ile çağırır.
// Sadece çizim: sahne "inert" + aria-hidden (gerçek tıklama, odak, ekran okuyucu almaz); oynatıcı hiçbir yere mesaj göndermez
// (bekçi: tiklama-denetim "M-1"). Sahneyi kuran da gönderici işlev (bağlantı) çağırmaz; sadece öğe kurar.
// Yükleme sırası: simgeler.js → parcalar.js → gosterim.js. Kuralları gosterim.css.
//
// Parca.gosterim({
//   sahne: function () → { kok: öğe, h: { ad: öğe } }   her çağrıda temiz sahne (adıma atlarken baştan kurulur, önceki adımlar uygulanır)
//   adimlar: [{ yazi: "…" | function () → "…",              adımın sözü (sahnenin altında; ekran okuyucu bunu okur)
//               hedef: "ad" | function (s) → öğe,             elin gideceği yer (s.h'den); yoksa el gizlenir
//               eylem: "bas" | "tut" | "surukle" | "cevir" | "bak" (varsayılan "bas"),
//               hedef2: "ad" | function (s) → öğe,            sürüklemenin bırakıldığı yer
//               yap: function (s) }],                         eylemden sonra sahnede olan değişiklik (yeni öğeyi s.h'ye koyar)
//   etiket: "Telefonu eşleştir",                             grubun adı (ekran okuyucu)
//   kendiliginden: true (göründüğü an bir kez oynar), azalt: true (numaralı resimleri zorla; yoksa "hareketi azalt" ayarı),
//   hiz: 1 (bekçi hızlandırır) })
//   → div.p-gos  (g.oynat(), g.duraklat(), g.atla(i), g.durum() → { adim, oynuyor, bitti, toplam })
// "Hareketi azalt" açıkken: animasyon yok; her adım numaralı, durağan bir resim (sahne o adımdaki hâliyle, el hedefin üstünde) + sözü.
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var T = Parca._ic.T; // yazı: programın T'si, anahtar orada yoksa kütüphanenin tablosu (turkmorfizm/dil.js)
  // "Hareketi azalt": programın kendi ayarı yok (Görünüş ayarlarında böyle bir seçenek bulunmuyor); sadece sistem tercihi
  var AZALT = matchMedia("(prefers-reduced-motion: reduce)");
  // Canlı oynatıcılar: dil, tema ya da "hareketi azalt" değişince yeniden kurulur; sayfadan kalkan oynatıcı kümeden çıkar (_birak)
  var canlilar = new Set();
  function supur() { canlilar.forEach(function (g) { if (!g.isConnected) g._birak(); }); }
  function hepsiniYenile() { supur(); canlilar.forEach(function (g) { g._yenile(); }); }
  if (window.Dil && typeof Dil.degisince === "function") Dil.degisince(hepsiniYenile);
  if (AZALT.addEventListener) AZALT.addEventListener("change", hepsiniYenile);
  // Tema (data-tema) ya da görünüş sınıfları (köşe, sade) değişince sahne yeni renklerle kurulur
  var temaIz = "";
  function temaImza() { var k = document.documentElement; return (k.getAttribute("data-tema") || "") + "|" + k.className; }
  if (typeof MutationObserver === "function") {
    temaIz = temaImza();
    new MutationObserver(function () { var y = temaImza(); if (y !== temaIz) { temaIz = y; hepsiniYenile(); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema", "class"] });
  }
  // Sekme gizlenince oynatıcılar durur, görününce (ekranda duruyorsa) kaldığı yerden sürer
  document.addEventListener("visibilitychange", function () { canlilar.forEach(function (g) { g._sekme(document.hidden); }); });

  // Hareket süreleri jetondan (--sure-4 sayfa geçişi; "hareketi azalt"ta oynatılmaz zaten); jeton okunamazsa komşu jeton
  function jetonMs(ad) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(ad).trim();
    var ms = parseFloat(v) * (/ms$/.test(v) ? 1 : 1000);
    return ms > 0 ? ms : 0;
  }
  function sureOlc() { return jetonMs("--sure-4") || jetonMs("--sure-3") || jetonMs("--sure-5") || 1; }
  // Okuma payı: sözün her harfi için yarım basma süresi (--sure-1 / 2)
  function harfMs() { return (jetonMs("--sure-1") || 1) / 2; }
  function yaziAl(a) { return typeof a.yazi === "function" ? a.yazi() : String(a.yazi || ""); }
  function hedefAl(s, h) { return !h ? null : typeof h === "function" ? h(s) : s.h[h] || null; }

  function gosterim(o) {
    supur(); // yeni oynatıcı kurulurken sayfadan kalkmış eskiler kümeden temizlenir
    var adimlar = o.adimlar || [], toplam = adimlar.length, hiz = o.hiz > 0 ? o.hiz : 1;
    var g = el("div", { sinif: "p-gos", role: "group", "aria-label": o.etiket || T("a.parcalar.gosterim") });
    var sahneKap = el("div", { sinif: "p-gos-sahne", "aria-hidden": "true", inert: true });
    var imlec = el("span", { sinif: "p-gos-imlec gizli" }, [el("i", { sinif: "p-gos-halka" }), simge("isaretParmak")]);
    var soz = el("p", { sinif: "p-gos-soz", "aria-live": "polite" });
    var oynatD = Parca.dugme({ yazi: T("a.parcalar.oynat"), simge: "oynat", sadeceSimge: true, tur: "kucuk", tikla: function () { if (d.oynuyor) duraklat(); else oynat(); } });
    var bastanD = Parca.dugme({ yazi: T("a.parcalar.bastanOynat"), simge: "tekrar", sadeceSimge: true, tur: "kucuk", tikla: function () { atla(0); oynat(); } });
    var noD = adimlar.map(function (a, i) {
      return Parca.dugme({ yazi: String(i + 1), tur: "kucuk", sinif: "p-gos-no", etiket: T("a.parcalar.adimaGit", { n: i + 1 }), tikla: function () { atla(i); } });
    });
    var denetim = el("div", { sinif: "p-gos-denetim" }, [oynatD, el("div", { sinif: "p-gos-nolar" }, noD), bastanD]);
    var resimler = el("ol", { sinif: "p-gos-resimler" });
    // d: adim = gösterilen adım, uygulandi = o adımın değişikliği sahnede mi, nesil = süren zamanlayıcıların kimliği (duraklatınca artar)
    var d = { adim: 0, uygulandi: false, oynuyor: false, bitti: false, nesil: 0, s: null, oynadi: false };

    function bekle(ms, f) { var n = d.nesil; setTimeout(function () { if (n === d.nesil && g.isConnected) f(); }, ms / hiz); }
    function elKoy(hedef, gecis) {
      if (!hedef || !hedef.isConnected) { imlec.classList.add("gizli"); return; }
      var k = sahneKap.getBoundingClientRect(), r = hedef.getBoundingClientRect();
      imlec.classList.toggle("gecissiz", !gecis); imlec.classList.remove("gizli");
      yerlestir(imlec, { kaydir: "translate(" + Math.round(r.left - k.left + r.width / 2) + "px," + Math.round(r.top - k.top + r.height / 2) + "px)" });
    }
    function vurgula(hedef) {
      Array.prototype.forEach.call(sahneKap.querySelectorAll(".p-gos-vurgu"), function (x) { x.classList.remove("p-gos-vurgu"); });
      if (hedef) hedef.classList.add("p-gos-vurgu");
    }
    function sahneKur(n, kap) {
      var s = o.sahne();
      kap.replaceChildren(s.kok);
      for (var i = 0; i < n; i++) if (adimlar[i].yap) adimlar[i].yap(s);
      return s;
    }
    // Düzen kaymasın (M3; karar 10.12 "şeyler kayıyor, düzen kayıyor"): adımlarda beliren kart, liste, menü sahnedeki parçayı (pencere,
    // telefon) büyütüp öteki parçaları, sözü ve düğmeleri aşağı itiyordu. Sahne bu genişlikte her hâliyle (0..toplam adım uygulanmış)
    // görünmez bir kopyada bir kez kurulur; her parçanın en uzun boyu o parçanın en az boyu olur. Genişlik değişince yeniden ölçülür.
    // Oynatıcının tamamı (sahne + söz + düğmeler) görünür yüksekliğe sığsın (M3 2. tur): sığmıyorsa sahnedeki parçalar orantılı küçülür
    // (--gos-olcek, gosterim.css zoom; en az OLCEK_TABAN). Görünür yükseklik: pencere boyu eksi üstte ve altta sabit duran çubuklar.
    var parcaBoy = [], olcuAnahtar = "", olcek = 1, OLCEK_TABAN = .6;
    function parcaBoyuUygula(kap) {
      Array.prototype.forEach.call(kap.children, function (c, j) { if (c !== imlec && parcaBoy[j]) yerlestir(c, { boyAz: Math.ceil(parcaBoy[j] / olcek) }); });
    }
    function gorunurBoy() {
      var alt = window.visualViewport ? visualViewport.height : innerHeight, ust = 0, W = innerWidth;
      Array.prototype.forEach.call(document.querySelectorAll("body *"), function (e) {
        if (g.contains(e)) return;
        var p = getComputedStyle(e).position; if (p !== "fixed" && p !== "sticky") return;
        var r = e.getBoundingClientRect(); if (r.width < W * .5 || r.height < 1 || r.height > alt * .5) return;
        if (r.top <= 1) ust = Math.max(ust, r.bottom); else if (r.bottom >= alt - 1) alt = Math.min(alt, r.top);
      });
      // Bölüm kendi içinde kayıyorsa görünür alan o kutunun içi (menü ve alt çubuk akışta da durabilir)
      for (var x = g.parentElement; x && x !== document.documentElement; x = x.parentElement) {
        var o = getComputedStyle(x).overflowY; if (o !== "auto" && o !== "scroll") continue;
        var k = x.getBoundingClientRect(); ust = Math.max(ust, k.top + x.clientTop); alt = Math.min(alt, k.top + x.clientTop + x.clientHeight);
      }
      return alt - ust;
    }
    function parcaBoyuOlc() {
      var en = sahneKap.getBoundingClientRect().width, anahtar = en + "x" + innerHeight;
      if (!toplam || !en || anahtar === olcuAnahtar || !g.isConnected) return;
      olcuAnahtar = anahtar;
      var kap = el("div", { sinif: "p-gos-sahne p-gos-olcum", "aria-hidden": "true", inert: true });
      g.appendChild(kap);
      // z ölçeğinde her hâlin parça boyları ve sahnenin en uzun boyu
      function olc(z) {
        yerlestir(kap, { "--gos-olcek": String(z) });
        var l = [], H = 0;
        for (var n = 0; n <= toplam; n++) {
          sahneKur(n, kap);
          Array.prototype.forEach.call(kap.children, function (c, j) { l[j] = Math.max(l[j] || 0, c.getBoundingClientRect().height); });
          H = Math.max(H, kap.getBoundingClientRect().height);
        }
        return { l: l, H: H };
      }
      var disi = g.getBoundingClientRect().height - sahneKap.getBoundingClientRect().height; // söz, düğmeler ve aralar
      var yer = gorunurBoy() - parseFloat(getComputedStyle(sahneKap).paddingTop) * 2, z = 1, r = olc(1);
      if (r.H + disi > yer) {
        var lo = OLCEK_TABAN, hi = 1, en_iyi = null;
        for (var i = 0; i < 6; i++) { var m = (lo + hi) / 2, q = olc(m); if (q.H + disi <= yer) { lo = m; en_iyi = q; } else hi = m; }
        z = lo; r = en_iyi || olc(lo);
      }
      kap.remove();
      olcek = z; yerlestir(sahneKap, { "--gos-olcek": z < 1 ? z.toFixed(3) : null });
      parcaBoy = r.l; parcaBoyuUygula(sahneKap);
    }
    function goster(i) {
      d.adim = i; soz.textContent = yaziAl(adimlar[i]);
      noD.forEach(function (b, k) { b.classList.toggle("secili", k === i); b.classList.toggle("gecti", k < i); b.setAttribute("aria-current", k === i ? "step" : "false"); });
    }
    function denetimYaz() {
      oynatD.replaceChildren(simge(d.oynuyor ? "duraklat" : "oynat"));
      var a = T(d.oynuyor ? "a.parcalar.duraklat" : "a.parcalar.oynat");
      oynatD.setAttribute("aria-label", a); oynatD.setAttribute("data-ipucu", a);
      g.classList.toggle("oynuyor", d.oynuyor);
    }
    // Adıma atla: sahne baştan kurulur, önceki adımlar uygulanır; el o adımın hedefinin üstünde bekler
    function atla(i) {
      duraklat(); d.bitti = false;
      if (!toplam) { sahneKap.replaceChildren(imlec); imlec.classList.add("gizli"); soz.textContent = ""; return; } // adımsız oynatıcı: boş sahne
      d.s = sahneKur(i, sahneKap); parcaBoyuOlc(); parcaBoyuUygula(sahneKap); sahneKap.appendChild(imlec);
      d.uygulandi = false; goster(i);
      var h = hedefAl(d.s, adimlar[i].hedef); vurgula(h);
      requestAnimationFrame(function () { elKoy(h, false); });
    }
    // Duraklatınca yarım kalan basma ve sürükleme izi de temizlenir (basılı işareti, elin altındaki kopya)
    function izTemizle() {
      imlec.classList.remove("basili", "tutuyor");
      Array.prototype.forEach.call(imlec.querySelectorAll(".p-gos-tasinan"), function (t) { t.remove(); });
      Array.prototype.forEach.call(sahneKap.querySelectorAll(".p-gos-basildi"), function (x) { x.classList.remove("p-gos-basildi"); });
    }
    function duraklat() { d.nesil++; d.oynuyor = false; izTemizle(); denetimYaz(); }
    function oynat() {
      if (!toplam) return;
      d.oynadi = true;
      if (d.bitti) atla(0);
      d.nesil++; d.oynuyor = true; denetimYaz();
      if (d.uygulandi) sonraki(); else adimOyna();
    }
    function sonraki() {
      if (d.adim + 1 >= toplam) { d.bitti = true; d.oynuyor = false; denetimYaz(); return; }
      goster(d.adim + 1); d.uygulandi = false; adimOyna();
    }
    function adimOyna() {
      var a = adimlar[d.adim], s = d.s, sure = sureOlc(), eylem = a.eylem || "bas";
      goster(d.adim);
      var h = hedefAl(s, a.hedef); vurgula(h);
      elKoy(h, true);
      var uygula = function () {
        izTemizle();
        if (a.yap) a.yap(s);
        d.uygulandi = true;
        // yeni öğe çıktıysa el ona değil yerinde kalır; okuma süresi sözün uzunluğuna göre
        bekle(Math.max(sure * 6, yaziAl(a).length * harfMs()), sonraki);
      };
      bekle(sure * 2.2, function () {
        if (!h || eylem === "bak") return uygula();
        imlec.classList.add("basili");
        if (eylem === "bas") { h.classList.add("p-gos-basildi"); bekle(sure * 1.2, function () { h.classList.remove("p-gos-basildi"); uygula(); }); }
        else if (eylem === "tut") { imlec.classList.add("tutuyor"); bekle(sure * 3, uygula); }
        else if (eylem === "cevir") {
          if (h.animate && !AZALT.matches) h.animate([{ transform: "rotate(0)" }, { transform: "rotate(120deg)" }, { transform: "rotate(60deg)" }], { duration: sure * 4 / hiz, easing: "ease-in-out" });
          bekle(sure * 4, uygula);
        } else if (eylem === "surukle") {
          Array.prototype.forEach.call(imlec.querySelectorAll(".p-gos-tasinan"), function (t) { t.remove(); });
          // Kopya asıl öğenin boyunda (elin içi sıfır genişlikte: boyu verilmezse yazı harf harf alt alta dökülüyordu) ve elin altında ortalı
          var kr = h.getBoundingClientRect(), kw = kr.width / olcek, kh = kr.height / olcek;
          var kopya = h.cloneNode(true); kopya.classList.remove("p-gos-vurgu"); kopya.classList.add("p-gos-tasinan");
          yerlestir(kopya, { en: kw, boy: kh, sol: -kw / 2, ust: -kh / 2 }); imlec.insertBefore(kopya, imlec.firstChild);
          bekle(sure, function () { elKoy(hedefAl(s, a.hedef2), true); bekle(sure * 2.4, uygula); });
        } else uygula();
      });
    }
    // "Hareketi azalt": her adım numaralı durağan resim (sahne o adımdaki hâliyle, el hedefte, hedef vurgulu) + sözü
    function resimleriKur() {
      resimler.replaceChildren();
      adimlar.forEach(function (a, i) {
        var kap = el("div", { sinif: "p-gos-sahne", "aria-hidden": "true", inert: true });
        var s = sahneKur(i, kap), el2 = el("span", { sinif: "p-gos-imlec gecissiz" }, [el("i", { sinif: "p-gos-halka" }), simge("isaretParmak")]);
        kap.appendChild(el2);
        var h = hedefAl(s, a.hedef); if (h) h.classList.add("p-gos-vurgu");
        resimler.appendChild(el("li", { sinif: "p-gos-resim" }, [kap, el("p", { sinif: "p-gos-soz" }, [el("b", { sinif: "p-gos-no-rozet", metin: String(i + 1) }), yaziAl(a)])]));
        // El, resim ölçüsü her değiştiğinde (Rehber kapalıyken kurulup açılınca, pencere boyu, dönüş, yazı boyu) hedefin üstüne yeniden konur
        kap._elYer = function () {
          if (!h || !h.isConnected) { el2.classList.add("gizli"); return; }
          var k = kap.getBoundingClientRect(), r = h.getBoundingClientRect();
          if (!k.width) return; // henüz görünmüyor; görününce olcu gözlemcisi yeniden çağırır
          el2.classList.remove("gizli");
          yerlestir(el2, { kaydir: "translate(" + Math.round(r.left - k.left + r.width / 2) + "px," + Math.round(r.top - k.top + r.height / 2) + "px)" });
        };
        olcu.observe(kap);
        requestAnimationFrame(kap._elYer);
      });
    }
    // Ölçü değişince (pencere boyu, dönüş, yazı boyu, bölüm açılınca) el hedefinde kalsın: canlı sahnede ve numaralı resimlerde
    var olcu = typeof ResizeObserver === "function" ? new ResizeObserver(function (l) {
      l.forEach(function (x) {
        if (x.target._elYer) x.target._elYer();
        else if (x.target === sahneKap) requestAnimationFrame(parcaBoyuOlc); // gözlemcinin içinde boy değiştirilmez (döngü uyarısı)
        if (!x.target._elYer && d.s && !d.oynuyor && !g.classList.contains("p-gos-azalt")) elKoy(hedefAl(d.s, (adimlar[d.adim] || {}).hedef), false);
      });
    }) : { observe: function () {}, disconnect: function () {} };
    function olcuSifirla() { olcu.disconnect(); olcu.observe(sahneKap); }
    function kur() {
      var azalt = !!o.azalt || AZALT.matches;
      g.classList.toggle("p-gos-azalt", azalt); olcuAnahtar = ""; // tema, dil, yazı değişti: parça boyları yeniden ölçülür
      if (azalt) { duraklat(); olcuSifirla(); g.replaceChildren(resimler); resimleriKur(); return; }
      olcuSifirla();
      g.replaceChildren(sahneKap, soz, denetim);
      var oynuyordu = d.oynuyor; atla(Math.min(d.adim, Math.max(0, toplam - 1)));
      if (oynuyordu) oynat();
    }
    g._yenile = kur;
    // Sayfadan kalkan oynatıcı: zamanlayıcıları durur, gözlemcileri kapanır, kümeden çıkar
    var gorunurGoz = null;
    g._birak = function () { d.nesil++; d.oynuyor = false; canlilar.delete(g); olcu.disconnect(); if (gorunurGoz) gorunurGoz.disconnect(); };
    g._sekme = function (gizli) {
      if (gizli && d.oynuyor) { duraklat(); d.devam = true; }
      else if (!gizli && d.devam && d.gorunur !== false && g.isConnected) { d.devam = false; g.oynat(); }
    };
    g.oynat = function () { if (!g.classList.contains("p-gos-azalt")) oynat(); };
    g.duraklat = duraklat;
    g.atla = function (i) { if (!g.classList.contains("p-gos-azalt") && i >= 0 && i < toplam) atla(i); };
    g.durum = function () { return { adim: d.adim, oynuyor: d.oynuyor, bitti: d.bitti, toplam: toplam, azalt: g.classList.contains("p-gos-azalt") }; };
    canlilar.add(g);
    kur();
    // Göründüğü an bir kez kendiliğinden oynar; görünmez olunca (bölüm kapandı, kaydırıldı) durur; sekme gizlenince de durur (g._sekme)
    if (typeof IntersectionObserver === "function") {
      gorunurGoz = new IntersectionObserver(function (l) {
        var gorunur = l[l.length - 1].isIntersecting; d.gorunur = gorunur;
        if (!g.isConnected) { g._birak(); return; }
        if (!gorunur && d.oynuyor) { duraklat(); d.devam = true; }
        else if (gorunur && !document.hidden && (d.devam || (o.kendiliginden !== false && !d.oynadi))) { d.devam = false; g.oynat(); }
      }, { threshold: .4 });
      gorunurGoz.observe(g);
    }
    return g;
  }
  Parca.gosterim = gosterim;
  Parca.gosterimSayisi = function () { return canlilar.size; }; // canlı (kümede kalan) oynatıcı sayısı; bekçi "konu değişince birikmez" der
})();
