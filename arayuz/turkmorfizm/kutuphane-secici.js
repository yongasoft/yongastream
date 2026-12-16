// Türkmorfizm · kutuphane-secici.js · KÜTÜPHANE SEÇİCİ (Parca.kutuphaneSecici; TASARIM.md 7d "Kütüphane seçici", Bitig → Bileşenler)
// Kullanıcının dosya kütüphanesinden (yongastream: Yonga Kütüphanesi) bir görsel ya da ses seçtiren tek ortak pencere. Dosyalar küçük
// önizleme (görselde resmin kendisi, seste nota) + adla ızgarada; kütüphanedeki alt klasörler başlık olur. Liste her açılışta yeniden
// istenir. Görsel önizlemeleri görünür oldukça ikişer ikişer gelir. Ad metin olarak basılır (HTML değil).
// Kütüphanenin nereden okunacağını program söyler (Parca.kutuphaneBagla); parça sadece gösterir ve seçtirir.
// Yükleme sırası: simgeler.js → parcalar.js → kutuphane-secici.js. Kuralları kutuphane-secici.css.
//
// Parca.kutuphaneBagla({
//   var: function () → bool,              bu cihazda kütüphaneden seçilebilir mi (yoksa "Kütüphaneden seç" hiç görünmez)
//   ad: function (tur) → yazı,             pencere başlığı
//   liste: function (tur, geri),            geri({ ok, hata, basliklar: [{ ad ("" = kök), ogeler: [{ id, ad }] }], dolu })
//   dosya: function (id, geri),             geri(File | null, hata)
//   ac: function (tur) | null })            "Klasörü aç" (sadece verilen cihazda)
// Parca.kutuphaneSecici({ tur: "gorsel" | "ses", dosyaIle (varsayılan true), secince(File | { id, ad }), baslik })  → perde
//   dosyaIle: true → seçilen dosya File olarak gelir (dosya düğmesinin yolu); false → sadece { id, ad } (program kendisi işler).
// Parca.kutuphaneYaninda(dosyaDugmesi, o, ver): Parca.dosyaDugme({ kutuphane }) çağırır: yanına "Kütüphaneden seç" koyar.
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var T = Parca._ic.T; // yazı: programın T'si, anahtar orada yoksa kütüphanenin tablosu (turkmorfizm/dil.js)
  var kaynak = null, AYNI_ANDA = 2;
  function bagli() { return !!kaynak && (!kaynak.var || kaynak.var()); }

  function kutuphaneSecici(o) {
    var k = kaynak;
    if (!k) return null;
    var dosyaIle = o.dosyaIle !== false, tur = o.tur === "ses" ? "ses" : "gorsel";
    var adresler = [], onbellek = {}, sira = [], suren = 0, kapandi = false, gozcu = null;
    var govde = el("div", { sinif: "p-kut" }, [Parca.yukleniyor(3)]);
    function temizle() {
      if (kapandi) return; kapandi = true;
      if (gozcu) gozcu.disconnect();
      adresler.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (x) { /* önemsiz */ } });
    }
    function dosyaAl(id) {
      if (onbellek[id]) return onbellek[id];
      onbellek[id] = new Promise(function (coz) { k.dosya(id, function (f, hata) { coz({ f: f || null, hata: hata }); }); });
      onbellek[id].then(function (s) { if (!s.f) delete onbellek[id]; });
      return onbellek[id];
    }
    // Görsel önizlemesi: görünür olan öğeler sırayla, en çok AYNI_ANDA
    function sonraki() {
      while (!kapandi && suren < AYNI_ANDA && sira.length) {
        var is = sira.shift(); suren++;
        dosyaAl(is.id).then(function (is) {
          return function (s) {
            suren--;
            if (!kapandi && s.f) { var u = URL.createObjectURL(s.f); adresler.push(u); is.img.src = u; is.on.classList.add("hazir"); }
            sonraki();
          };
        }(is));
      }
    }
    function sec(oge, b) {
      if (!dosyaIle) { p.kapat(); temizle(); o.secince({ id: oge.id, ad: oge.ad }); return; }
      Parca.mesgul(b, dosyaAl(oge.id).then(function (s) {
        if (kapandi) return;
        if (!s.f) { Parca.bildirim(s.hata || T("a.parcalar.kutuphaneBos")); return; }
        p.kapat(); temizle(); o.secince(s.f);
      }));
    }
    function ogeYap(oge) {
      var on = el("span", { sinif: "p-kut-on", "aria-hidden": "true" }, [simge(tur === "ses" ? "nota" : "fotograf")]);
      var b = el("button", { type: "button", sinif: "p-kut-oge", "data-id": oge.id, title: oge.ad }, [on, el("span", { sinif: "p-kut-ad", metin: oge.ad })]);
      b.addEventListener("click", function () { sec(oge, b); });
      if (tur === "gorsel") {
        var img = el("img", { alt: "", decoding: "async", draggable: "false" });
        on.appendChild(img);
        b._is = { id: oge.id, img: img, on: on };
        if (gozcu) gozcu.observe(b); else { sira.push(b._is); }
      }
      return b;
    }
    function goster(c) {
      if (kapandi) return;
      govde.textContent = "";
      if (!c || !c.ok) { govde.appendChild(Parca.bos({ simge: "uyari", baslik: (c && c.hata) || T("a.parcalar.kutuphaneBos") })); return; }
      var bl = (c.basliklar || []).filter(function (b) { return b && b.ogeler && b.ogeler.length; });
      if (!bl.length) { govde.appendChild(Parca.bos({ simge: tur === "ses" ? "nota" : "fotograf", baslik: T("a.parcalar.kutuphaneBos") })); return; }
      if (tur === "gorsel" && typeof IntersectionObserver === "function") {
        gozcu = new IntersectionObserver(function (l) {
          l.forEach(function (g) { if (g.isIntersecting && g.target._is) { sira.push(g.target._is); g.target._is = null; gozcu.unobserve(g.target); } });
          sonraki();
        }, { root: govde, rootMargin: "25%" });
      }
      bl.forEach(function (b) {
        if (bl.length > 1 || b.ad) govde.appendChild(el("h5", { sinif: "p-kut-baslik", metin: b.ad || T("a.parcalar.kutuphaneGenel") }));
        govde.appendChild(el("div", { sinif: "p-kut-izgara" + (tur === "ses" ? " ses" : "") }, b.ogeler.map(ogeYap)));
      });
      if (c.dolu) Parca.bildirim(T("a.parcalar.kutuphaneDolu"));
      sonraki();
    }
    var p = Parca.pencere({ baslik: o.baslik || (k.ad ? k.ad(tur) : T("a.parcalar.kutuphanedenSec")), sinif: "p-kut-pencere", icerik: [govde], odak: false,
      kapaninca: temizle,
      dugmeler: [k.ac ? { yazi: T("a.parcalar.klasoruAc"), simge: "klasor", kapatma: false, tikla: function () { k.ac(tur); } } : null,
        { yazi: T("a.ayarMenusu.vazgec"), tur: "duz", tikla: temizle }] });
    k.liste(tur, goster);
    return p;
  }

  // Dosya düğmesinin yanına "Kütüphaneden seç": seçilen dosya dosya düğmesinin kendi yolundan (ver) geçer
  function kutuphaneYaninda(l, o, ver) {
    if (!bagli()) return l;
    var b = Parca.dugme({ yazi: T("a.parcalar.kutuphanedenSec"), simge: "klasor", tur: o.tur, sadeceSimge: !!o.sadeceSimge, sinif: "p-kut-dugme",
      tikla: function () { kutuphaneSecici({ tur: o.kutuphane, secince: function (f) { ver(f); } }); } });
    var s = el("span", { sinif: "p-kut-ikili" }, [l, b]);
    s.girdi = l.girdi; s.dosyaDugmesi = l; s.kutuphaneDugmesi = b;
    return s;
  }

  Parca.kutuphaneBagla = function (k) { kaynak = k || null; };
  Parca.kutuphaneSecici = kutuphaneSecici;
  Parca.kutuphaneYaninda = kutuphaneYaninda;
})();
