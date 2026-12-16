// Türkmorfizm · tuval-duzenleyici.js · TUVAL DÜZENLEYİCİ (Parca.tuvalDuzenleyici; TASARIM.md 7d "Tuval düzenleyici", Bitig → Bileşenler)
// Tuvali (ör. OBS'in yayın ekranını) temsil eden dikdörtgende kutular: ekle, sürükle, sağ alt tutamaktan boyutlandır, seç; seçili kutunun
// türü değişir, kutu silinir. Fare ve dokunma (pointer olayları, yakalamalı); klavye: kutu odaktayken oklar taşır, Shift+oklar
// boyutlandırır (Ctrl ile beş kat adım), Delete siler. Kutu sırası katman sırasıdır (sonraki üstte).
// Kutular tuvalin oranıdır (0–1): ızgara %1, en küçük kutu %5, tuvalin dışına çıkmaz. Yerleşim yüzdedir (veri); renk/ölçü jetondan.
// Yükleme sırası: simgeler.js → parcalar.js → tuval-duzenleyici.js. Kuralları tuval-duzenleyici.css.
//
// Parca.tuvalDuzenleyici({
//   kutular: [{ x, y, w, h, tur, hedef }],  başlangıç (kopyalanır)
//   turler: [[id, ad, hedefler]],    kutu türleri (ilk tür yeni kutunun türü). hedefler (isteğe bağlı): [[kimlik, ad]]; verilen türde
//                                    kutu bunlardan birini gösterir: seçili kutunun yanında "Hangisi" seçimi çıkar, kutu kimliği
//                                    hedef'te tutar, kutunun yazısında adı görünür (ör. sahne şablonunda hangi sayaç / yayın ekranı)
//   oran: 16 / 9,                    tuvalin oranı
//   enCok: 12,                       en çok kutu
//   etiket: "Tuval",                 tuvalin adı (ekran okuyucu)
//   degisince: function (kutular) }) her değişiklikten sonra kutuların kopyası (sürüklerken değil, bırakınca)
//   → div.p-tuv   (t.kutular() → kutuKopya, t.ayarla(kutular) yeniden kurar)
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var T = Parca._ic.T; // yazı: programın T'si, anahtar orada yoksa kütüphanenin tablosu (turkmorfizm/dil.js)
  var EN_KUCUK = 0.05, ADIM = 0.01;
  function yuvarla(v) { return Math.round(v * 100) / 100; }
  function sinir(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function kutuKopya(k) { var c = { x: k.x, y: k.y, w: k.w, h: k.h, tur: k.tur }; if (k.doldur === true) c.doldur = true; if (typeof k.hedef === "string") c.hedef = k.hedef; return c; } // doldur: görüntü kutuyu doldurur (veri olduğu gibi taşınır)
  // Kutuyu tuvalin içinde ve ızgarada tutar. boyut: sol üst köşe yerinde kalır, genişlik/yükseklik sınırlanır
  function duzelt(k, boyut) {
    if (boyut) { k.x = sinir(yuvarla(k.x), 0, 1 - EN_KUCUK); k.y = sinir(yuvarla(k.y), 0, 1 - EN_KUCUK); k.w = sinir(yuvarla(k.w), EN_KUCUK, 1 - k.x); k.h = sinir(yuvarla(k.h), EN_KUCUK, 1 - k.y); }
    else { k.w = sinir(yuvarla(k.w), EN_KUCUK, 1); k.h = sinir(yuvarla(k.h), EN_KUCUK, 1); k.x = sinir(yuvarla(k.x), 0, yuvarla(1 - k.w)); k.y = sinir(yuvarla(k.y), 0, yuvarla(1 - k.h)); }
    return k;
  }
  function kutuYerlestir(b, k) { b.style.left = (k.x * 100) + "%"; b.style.top = (k.y * 100) + "%"; b.style.width = (k.w * 100) + "%"; b.style.height = (k.h * 100) + "%"; }

  function tuvalDuzenleyici(o) {
    var turler = o.turler && o.turler.length ? o.turler : [["kamera", T("a.parcalar.kutu")]];
    var enCok = o.enCok > 0 ? o.enCok : 12;
    var kutular = [], secili = -1;
    var turBul = function (id) { return turler.filter(function (x) { return x[0] === id; })[0]; };
    var turAdi = function (id) { var t = turBul(id); return t ? t[1] : id; };
    var hedefler = function (id) { var t = turBul(id); return t && Array.isArray(t[2]) ? t[2] : null; };
    // Kutunun yazısı: tür, hedefliyse yanında hedefin adı (hedef artık yoksa sadece tür)
    var kutuAdi = function (k) { var h = hedefler(k.tur), x = h && h.filter(function (y) { return y[0] === k.hedef; })[0]; return turAdi(k.tur) + (x ? " · " + x[1] : ""); };
    // Tür değişince hedef: hedefli türde ilk seçenek (seçenek yoksa boş kalır), öbür türlerde yok
    var hedefAyarla = function (k) { var h = hedefler(k.tur); if (!h) delete k.hedef; else if (!h.some(function (y) { return y[0] === k.hedef; })) { if (h.length) k.hedef = h[0][0]; else delete k.hedef; } };
    var kok = el("div", { sinif: "p-tuv" });
    var tuval = el("div", { sinif: "p-tuv-tuval", role: "group", "aria-label": o.etiket || T("a.parcalar.tuval") });
    tuval.style.aspectRatio = String(o.oran || 16 / 9);
    var ekleD = Parca.dugme({ yazi: T("a.parcalar.kutuEkle"), simge: "arti", tikla: ekle });
    var turAlan = Parca.alan({ etiket: T("a.parcalar.kutununTuru"), secenekler: turler.map(function (t) { return [t[0], t[1]]; }), degisince: function (v) {
      if (secili < 0) return;
      kutular[secili].tur = v; hedefAyarla(kutular[secili]); ciz(); bildir();
    } });
    var hedefAlan = Parca.alan({ etiket: T("a.parcalar.kutuIcerigi"), secenekler: [], degisince: function (v) {
      if (secili < 0) return;
      kutular[secili].hedef = v; ciz(); bildir();
    } });
    var silD = Parca.dugme({ yazi: T("a.parcalar.kutuyuSil"), simge: "cop", tur: "duz", tikla: function () { if (secili >= 0) sil(secili); } });
    kok.appendChild(el("div", { sinif: "p-tuv-arac" }, [ekleD, turAlan, hedefAlan, silD]));
    kok.appendChild(tuval);

    function bildir() { if (o.degisince) o.degisince(kutular.map(kutuKopya)); }
    function sec(i, odakla) {
      secili = i;
      [].forEach.call(tuval.children, function (b, j) { b.classList.toggle("secili", j === i); b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      araclar();
      if (odakla && tuval.children[i]) tuval.children[i].focus();
    }
    function araclar() {
      var g = turAlan.girdi || turAlan.querySelector("select");
      if (g) { g.disabled = secili < 0; if (secili >= 0) g.value = kutular[secili].tur; }
      // "Hangisi": sadece seçili kutunun türü hedefliyse; seçenekler o türün listesi
      var h = secili >= 0 ? hedefler(kutular[secili].tur) : null, hg = hedefAlan.girdi || hedefAlan.querySelector("select");
      hedefAlan.classList.toggle("gizli", !h);
      if (h && hg) {
        hg.textContent = "";
        h.forEach(function (y) { hg.appendChild(el("option", { value: y[0], metin: y[1] })); });
        hg.value = kutular[secili].hedef || "";
      }
      Parca.sonukYap(silD, secili < 0 ? T("a.parcalar.onceBirKutuSec") : "");
      Parca.sonukYap(ekleD, kutular.length >= enCok ? T("a.parcalar.enFazlaKutu", { n: enCok }) : "");
    }
    function ciz(odakla) {
      tuval.textContent = "";
      kutular.forEach(function (k, i) {
        var ad = (i + 1) + " · " + kutuAdi(k);
        var b = el("div", { sinif: "p-tuv-kutu " + k.tur, tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": ad, "data-i": String(i) }, [
          el("span", { metin: ad }), el("i", { sinif: "p-tuv-tutamak", "aria-hidden": "true" })]);
        kutuYerlestir(b, k);
        b.style.zIndex = String(i + 1);
        tuval.appendChild(b);
      });
      if (secili >= kutular.length) secili = kutular.length - 1;
      sec(secili, odakla);
    }
    function ekle() {
      if (kutular.length >= enCok) return;
      var n = kutular.length % 6;
      var yeni = duzelt({ x: 0.05 + n * 0.08, y: 0.05 + n * 0.08, w: 0.3, h: 0.3, tur: turler[0][0] }); hedefAyarla(yeni);
      kutular.push(yeni);
      secili = kutular.length - 1; ciz(true); bildir();
    }
    function sil(i) { kutular.splice(i, 1); secili = Math.min(i, kutular.length - 1); ciz(secili >= 0); bildir(); }

    // Sürükleme ve boyutlandırma (fare/dokunma): bırakınca bir kez bildirilir. Yakalama kaybolursa da bırakılmış sayılır.
    tuval.addEventListener("pointerdown", function (e) {
      var b = e.target.closest && e.target.closest(".p-tuv-kutu");
      if (!b || (e.button && e.button !== 0)) return;
      var i = Number(b.getAttribute("data-i")), boyut = !!e.target.closest(".p-tuv-tutamak");
      sec(i, false);
      var r = tuval.getBoundingClientRect(), bas = { x: e.clientX, y: e.clientY, k: kutuKopya(kutular[i]) }, oynadi = false;
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (x) { /* eski tarayıcı */ }
      function oyna(ev) {
        var dx = (ev.clientX - bas.x) / (r.width || 1), dy = (ev.clientY - bas.y) / (r.height || 1), k = kutular[i];
        if (boyut) { k.x = bas.k.x; k.y = bas.k.y; k.w = bas.k.w + dx; k.h = bas.k.h + dy; } else { k.w = bas.k.w; k.h = bas.k.h; k.x = bas.k.x + dx; k.y = bas.k.y + dy; }
        duzelt(k, boyut); kutuYerlestir(b, k); oynadi = true;
      }
      function bit() {
        b.removeEventListener("pointermove", oyna); b.removeEventListener("pointerup", bit); b.removeEventListener("pointercancel", bit); b.removeEventListener("lostpointercapture", bit);
        b.focus();
        if (oynadi) bildir();
      }
      b.addEventListener("pointermove", oyna); b.addEventListener("pointerup", bit); b.addEventListener("pointercancel", bit); b.addEventListener("lostpointercapture", bit);
    });
    // Klavye: oklar taşır, Shift+oklar boyutlandırır, Ctrl beş kat; Delete/Backspace siler
    tuval.addEventListener("keydown", function (e) {
      var b = e.target.closest && e.target.closest(".p-tuv-kutu"); if (!b) return;
      var i = Number(b.getAttribute("data-i")), k = kutular[i];
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); sil(i); return; }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sec(i, true); return; }
      var yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!yon) return;
      e.preventDefault();
      var a = ADIM * (e.ctrlKey || e.metaKey ? 5 : 1);
      if (e.shiftKey) { k.w += yon[0] * a; k.h += yon[1] * a; } else { k.x += yon[0] * a; k.y += yon[1] * a; }
      duzelt(k, e.shiftKey); kutuYerlestir(b, k); sec(i, false); bildir();
    });
    tuval.addEventListener("focusin", function (e) { var b = e.target.closest && e.target.closest(".p-tuv-kutu"); if (b) sec(Number(b.getAttribute("data-i")), false); });

    kok.kutular = function () { return kutular.map(kutuKopya); };
    kok.ayarla = function (l) { kutular = (l || []).slice(0, enCok).map(function (k) { return duzelt(kutuKopya(k)); }); secili = kutular.length ? 0 : -1; ciz(false); };
    kok.ayarla(o.kutular);
    return kok;
  }
  Parca.tuvalDuzenleyici = tuvalDuzenleyici;
})();
