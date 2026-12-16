// Türkmorfizm · parcalar-panel.js · Panel ve gezinme parçaları: pencere çubuğu, panel düğmesi, desen seçici, adım göstergesi, grup çerçevesi, sekmeler, alttan sayfa, alt gezinme çubuğu, geri düğmesi, panel ızgarası, panel kartları, ekleme satırı, sıralanan liste.
// Yükleme sırası: parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js → parcalar-panel.js → parcalar-duzen.js →
// parcalar-bilgisayar.js (BENIOKU.md "Başka programa takmak"). Ortak yardımcılar çekirdeğin iç kapısından (Parca._ic).
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var ic = Parca._ic, T = ic.T, alan = ic.alan, anahtar = ic.anahtar, disaridan = ic.disaridan, dugme = ic.dugme, ekle = ic.ekle, geriKaydet = ic.geriKaydet, kart = ic.kart, katmanKaydet = ic.katmanKaydet, odaklanabilir = ic.odaklanabilir, rozet = ic.rozet, simgeYap = ic.simgeYap;

  // ---- Pencere çubuğu (masaüstü, çerçevesiz pencere) ----
  // Parca.pencereCubugu({ ad, rozet, gomulu, api: { kucult(), buyut(), kapat(), durum(geriCagir(buyuk)) }, ekTuslar: [{ simge, etiket, tikla }] })  → header.p-pencere-cubugu
  // rozet: adın hemen yanında motorun rozeti (Parca.rozet; ör. "beta"); sonradan c.rozet(yazi) ile konur, boş yazıyla kalkar.
  // Dar pencerede rozet ve tuşlar yerinde kalır, sadece ad "…" ile kısalır.
  // ekTuslar: küçült'ün solunda aynı biçimde küçük simge düğmeler (HG: "Bir şey ters gitti").
  // Programın kendi başlık alanı: sürüklenir, çift tıkla büyür (Windows'un kendi davranışı: Aero Snap, kenardan boyutlandırma, klavye korunur),
  // sağda küçült / büyüt (büyükken önceki boyut) / kapat. Renk temadan; ekran dosyası bunu çağırır, html'e "kendi-cubuk" sınıfı eklenir.
  function pencereCubugu(o) {
    var api = o.api || {}, buyuk = false;
    function tus(sinif, ad, anahtar, is) {
      return el("button", { type: "button", sinif: "p-pc-tus " + sinif, "aria-label": T("a.parcalar." + anahtar), title: T("a.parcalar." + anahtar), onclick: is }, [simge(ad)]);
    }
    var b = tus("p-pc-buyut", "pencereBuyut", "pencereBuyut", function () { if (api.buyut) api.buyut(); });
    function durum(d) {
      buyuk = !!d; var a = buyuk ? "pencereGeri" : "pencereBuyut";
      b.replaceChildren(simge(a)); b.setAttribute("aria-label", T("a.parcalar." + a)); b.title = T("a.parcalar." + a);
      document.documentElement.classList.toggle("pencere-buyuk", buyuk);
    }
    var adKap = el("span", { sinif: "p-pc-ad" }, [el("span", { sinif: "p-pc-ad-yazi", metin: o.ad || "" })]);
    function rozetKoy(yazi) {
      var eski = adKap.querySelector(".rozet"); if (eski) eski.remove();
      if (yazi) adKap.appendChild(rozet(yazi));
    }
    rozetKoy(o.rozet);
    var c = el("header", { sinif: "p-pencere-cubugu" + (o.gomulu ? " p-pc-gomulu" : ""), role: "banner", "aria-label": T("a.parcalar.pencereCubugu") }, [
      adKap,
      el("div", { sinif: "p-pc-tuslar" }, (o.ekTuslar || []).map(function (x) {
        return el("button", { type: "button", sinif: "p-pc-tus p-pc-ek", "aria-label": x.etiket, title: x.etiket, onclick: function () { if (x.tikla) x.tikla(); } }, [simge(x.simge)]);
      }).concat([
        tus("p-pc-kucult", "eksi", "pencereKucult", function () { if (api.kucult) api.kucult(); }), b,
        tus("p-pc-kapat", "kapat", "pencereKapat", function () { if (api.kapat) api.kapat(); })]))]);
    c.rozet = rozetKoy;
    if (api.durum) api.durum(durum);
    if (!o.gomulu) document.documentElement.classList.add("kendi-cubuk"); // gomulu: Bitig/vitrinde sayfa içinde örnek
    return c;
  }

  // ---- Panel düğmesi (P3 0b, karar 8.12): panel ekranı, Düzenleyici önizlemesi ve telefon aynı parça ----
  // Parca.panelDugmesi({ dugme: { renk, simge, resim, resimTam, yazi, yaziGizli, yaziBoyu }, durum: { aktif, kapali, sonuk, yanip, onizleme, yok, program },
  //   simgeAdi (durumla değişen simge), gorsel (hazır öğe), kap ("button" | "div"), sinif (ek), etiket (aria), oz (ek öznitelik), konum ({ özellik: değer }),
  //   tur ("makro": makro düğmesi; sağ alt köşede küçük köşe işareti, Z6 Not 18) })
  // Biçim (köşe, ışık, mukarnas gölge, basınca çökme, rozet, ölçüler; temaya göre parlama/gölge) motor kuralı: .tus (panel.css + yonga.css, TASARIM.md 7d).
  // Renk, resim, simge, yazı kullanıcının içeriği (veri).
  // durum.program (DK Ek 1, program ışığı): 1 = düğmenin açtığı program açık, 2 = önde. Işık çerçevede (tema rengi) + sol altta nokta;
  // düğmenin rengi/resmi değişmez. Parca.panelDugmesiIsik(t, n) var olan düğmede yerinde değiştirir (yeniden çizmeden).
  // Parca.desenSecici({ deger ("tema" | "yok" | motif adı), etiket, degisince(ad) }) → div.p-desen-secici (P3 sayfa deseni):
  // her seçenek desenin kendisini gösteren küçük karo; adı ekran okuyucuya ve üzerine gelince (title). Tek seçim.
  function desenSecici(o) {
    var g = el("div", { sinif: "p-desen-secici", role: "radiogroup", "aria-label": o.etiket || T("a.parcalar.desen") });
    SAYFA_DESENLERI.forEach(function (ad) {
      var adi = ad === "tema" ? T("a.parcalar.desenTema") : ad === "yok" ? T("a.parcalar.desenYok") : MOTIF[ad].ad;
      var b = el("button", { type: "button", role: "radio", sinif: "p-desen-karo" + (ad === "yok" ? "" : " desenli") + (ad === (o.deger || "tema") ? " secili" : ""),
        "aria-checked": ad === (o.deger || "tema") ? "true" : "false", "aria-label": adi, title: adi,
        onclick: function () {
          Array.prototype.forEach.call(g.children, function (c) { c.classList.toggle("secili", c === b); c.setAttribute("aria-checked", c === b ? "true" : "false"); });
          if (o.degisince) o.degisince(ad);
        } });
      if (ad !== "yok") yerlestir(b, { "--desen-cini": motifDesen(ad) }); // "tema": temanın kendi deseni; karoda tek örnek ortada (parcalar.css)
      if (ad === "yok") b.appendChild(simge("kapat"));
      g.appendChild(b);
    });
    return g;
  }
  // Parca.adimGostergesi({ sayi, secili, etiket }) → div.p-adimlar (Ş9 Karşılama/kurulum): kaçıncı adımda olunduğu; seçili adım uzun çubuk.
  // g.sec(i) seçiliyi değiştirir. Ekran okuyucuya "Adım 2 / 4".
  function adimGostergesi(o) {
    var g = el("div", { sinif: "p-adimlar", role: "progressbar", "aria-valuemin": "1", "aria-valuemax": String(o.sayi) });
    for (var i = 0; i < o.sayi; i++) g.appendChild(el("i"));
    g.sec = function (s) {
      Array.prototype.forEach.call(g.children, function (c, k) { c.classList.toggle("secili", k === s); c.classList.toggle("gecti", k < s); });
      g.setAttribute("aria-valuenow", String(s + 1));
      g.setAttribute("aria-label", (o.etiket ? o.etiket + " · " : "") + T("a.parcalar.adimSira", { n: s + 1, toplam: o.sayi }));
    };
    g.sec(o.secili || 0);
    return g;
  }
  function panelDugmesi(o) {
    var d = o.dugme || {}, s = o.durum || {}, tam = !!d.resim && !!d.resimTam;
    var parlak = typeof parlakMi === "function" && /^#[0-9a-f]{6}$/i.test(d.renk || "") && parlakMi(d.renk);
    var sinif = "tus" + (parlak && !tam ? " koyu-yazi" : "") + (s.aktif ? " aktif" : "") + (s.kapali ? " kapali" : "") + (s.sonuk ? " sonuk" : "") +
      (s.yanip ? " yanip" : "") + (s.onizleme ? " onizlemede" : "") + (s.yok ? " obs-yok" : "") + (tam ? " resim-tam" : "") + (o.sinif ? " " + o.sinif : "");
    var gorsel = o.gorsel || (d.resim ? el("img", { sinif: "tus-resim", src: d.resim, alt: "" }) : simge(o.simgeAdi || d.simge || "yildiz"));
    var t = el(o.kap || "button", Object.assign({ sinif: sinif, "aria-label": o.etiket || d.yazi || null }, o.oz || {}),
      [gorsel, d.yaziGizli ? null : el("span", { sinif: "ad", metin: d.yazi || "" })]);
    if (d.renk) t.style.setProperty("--renk", d.renk); // renk kullanıcının içeriği (veri)
    t.style.setProperty("--yazi-boyu", (d.yaziBoyu || 13) + "px");
    if (o.konum) Object.keys(o.konum).forEach(function (k) { t.style.setProperty(k, o.konum[k]); });
    if (s.program) panelDugmesiIsik(t, s.program);
    // Türün köşe işareti (Z6 Not 18: makro düğmesi yayın düğmesinden ayrılsın): sağ alt köşede üçgen + küçük simge; renk ve resim aynı kalır
    if (o.tur === "makro") t.appendChild(el("i", { sinif: "tus-tur", role: "img", "aria-label": T("a.parcalar.makroDugmesi") }, [simge("klavye")]));
    return t;
  }
  function panelDugmesiIsik(t, n) {
    n = n === 2 ? 2 : n ? 1 : 0;
    t.classList.toggle("program-acik", n === 1); t.classList.toggle("program-onde", n === 2);
    var i = t.querySelector(":scope > .tus-isik");
    if (!n) { if (i) i.remove(); return; }
    if (!i) { i = el("i", { sinif: "tus-isik", role: "img" }); t.appendChild(i); }
    i.setAttribute("aria-label", T(n === 2 ? "a.parcalar.programOnde" : "a.parcalar.programAcik"));
  }

  // ---- Grup çerçevesi (Topuz 2, ikinci parça; TASARIM.md 7d) ----
  // Parca.grupCercevesi({ baslik, konum: { css özelliği: değer }, sinif, oz })  → div.p-grup (+ span.p-grup-baslik)
  // Panelde birkaç hücreyi kaplayan ince çerçeve + üst kenarda küçük başlık. İçindekiler (topuz, sürgü, tekerlek, düğme) çerçevenin
  // içinde değil, ızgarada kendi yerlerinde ve üstünde durur: çerçeve sadece arka plan. Çizgi hücre arasındaki boşluğun ortasından
  // geçer (--bosluk); panelde dokunmaya kapalı (hareket alttaki sayfaya geçer). Düzenleyici'de seçilip taşınır: sinif "p-grup-secilir".
  function grupCercevesi(o) {
    var k = el("div", Object.assign({ sinif: "p-grup" + (o.sinif ? " " + o.sinif : "") }, o.oz || {}),
      [o.baslik ? el("span", { sinif: "p-grup-baslik", metin: o.baslik }) : null]);
    if (o.konum) Object.keys(o.konum).forEach(function (a) { k.style.setProperty(a, o.konum[a]); });
    return k;
  }
  // ---- Sekmeler / yan liste ----
  // Parca.sekmeler({ ogeler: [{ id, ad, simge, rozet }], secili, secince(id), dikey (true: solda dikey liste), etiket })
  //   → nav (role=tablist). Oklar, Home/End ile gezilir. s.secimAyarla(id) dışarıdan seçer.
  // Düzenleyici'nin soldaki bölüm listesi (dikey) ve Ayarlar'daki üst sekmeler (yatay) için.
  function sekmeler(o) {
    var s = el("nav", { sinif: o.dikey ? "p-yanliste" : "p-sekmeler", role: "tablist", "aria-label": o.etiket || null, "aria-orientation": o.dikey ? "vertical" : "horizontal" });
    var l = [];
    function ayarla(id) { l.forEach(function (b) { var se = b.dataset.id === String(id); b.classList.toggle("secili", se); b.setAttribute("aria-selected", String(se)); b.tabIndex = se ? 0 : -1;
      if (se && b.isConnected) b.scrollIntoView({ block: "nearest", inline: "nearest" }); }); } // kaydırma çubuğu gizli: seçili sekme görünsün
    o.ogeler.forEach(function (x) {
      var b = el("button", { type: "button", role: "tab", "data-id": String(x.id), onclick: function () { ayarla(x.id); if (o.secince) o.secince(x.id); } },
        [x.simge ? simgeYap(x.simge) : null, el("span", { metin: x.ad }), x.rozet != null ? el("em", { sinif: "p-sekme-rozet", metin: String(x.rozet) }) : null]);
      b.addEventListener("keydown", function (e) {
        var i = l.indexOf(b), ileri = o.dikey ? "ArrowDown" : "ArrowRight", geri = o.dikey ? "ArrowUp" : "ArrowLeft";
        var j = e.key === ileri ? i + 1 : e.key === geri ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? l.length - 1 : null;
        if (j == null) return; e.preventDefault(); l[(j + l.length) % l.length].focus();
      });
      l.push(b); s.appendChild(b);
    });
    ayarla(o.secili != null ? o.secili : (o.ogeler[0] || {}).id);
    s.secimAyarla = ayarla;
    return s;
  }

  // ---- Alttan açılan sayfa (Panel merkezi gibi) ----
  // Parca.altSayfa({ baslik, icerik: [öğe], kapaninca(), sinif, yerinde })  → perde (perde.kapat(), perde.kutu)
  // Telefonda alttan tam genişlik, bilgisayarda ortalı ve sınırlı genişlik. Aşağı çekince (tutamaçtan ya da içerik en üstteyken her yerden),
  // Esc ile, dışarı dokununca, geri tuşuyla (geriKaydet) kapanır. İçerik kaydırılmışsa aşağı çekme önce içeriği kaydırır.
  function altSayfa(o) {
    var kutu = el("div", { sinif: "p-alt-sayfa" + (o.sinif ? " " + o.sinif : ""), role: "dialog", "aria-modal": "true", "aria-label": o.baslik || T("a.ayarPanelleri.sayfa") });
    var tutamac = el("div", { sinif: "p-tutamac", "aria-hidden": "true" }, [el("i")]);
    var acik = true, cikar = null, geriCikar = null, perde = null;
    function kapat(sessiz) { if (!acik) return; acik = false; if (perde) perde.remove(); if (cikar) cikar(); if (geriCikar) geriCikar(); if (!sessiz && o.kapaninca) o.kapaninca(); }
    kutu.appendChild(tutamac);
    if (o.baslik) kutu.appendChild(el("div", { sinif: "p-alt-bas" }, [el("h3", { metin: o.baslik }),
      el("button", { type: "button", sinif: "dugme duz p-kapat", "aria-label": T("a.ayarMenusu.kapat"), onclick: function () { kapat(); } }, [simge("kapat")])]));
    ekle(kutu, o.icerik);
    if (o.yerinde) { kutu.removeAttribute("aria-modal"); return kutu; }
    perde = el("div", { sinif: "p-alt-perde" }, [kutu]);
    // Açan dokunuşun tıklaması içeri düşmesin: sayfa parmak kalkarken (pointerup) açılınca tarayıcının ardından gönderdiği tıklama
    // parmağın altına yeni gelen öğeye (Panel merkezinin en alt satırı: Ayarlar) gider. İçeride yeni bir basış olana kadar
    // parmak/fare tıklaması yutulur; klavye tıklaması (detail 0) geçer.
    var tazeBasis = false;
    perde.addEventListener("pointerdown", function () { tazeBasis = true; perde.classList.add("basildi"); }, true);
    perde.addEventListener("click", function (e) { if (!tazeBasis && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } }, true);
    perde.addEventListener("click", function (e) { if (disaridan(e, perde)) kapat(); });
    // Tutamaçtan aşağı çekme: 80 px'ten fazla çekilirse kapanır, azsa yerine döner
    var y0 = null;
    tutamac.addEventListener("pointerdown", function (e) { y0 = e.clientY; tutamac.setPointerCapture(e.pointerId); kutu.classList.add("cekiliyor"); });
    tutamac.addEventListener("pointermove", function (e) { if (y0 != null) kutu.style.transform = "translateY(" + Math.max(0, e.clientY - y0) + "px)"; });
    var birak = function (e) { if (y0 == null) return; var d = e.clientY - y0; y0 = null; kutu.classList.remove("cekiliyor"); kutu.style.transform = ""; if (d > 80) kapat(); };
    tutamac.addEventListener("pointerup", birak); tutamac.addEventListener("pointercancel", birak);
    // Parmakla her yerden aşağı çekme: ilk hareket aşağıysa (yanadan çok) ve parmağın altındaki hiçbir kaydırma kutusu kaydırılmış
    // değilse sayfa çekilir; değilse tarayıcı içeriği kaydırır. Kart görünümündeki yukarı atma yukarı hareket olduğu için karışmaz.
    var tc = null;
    function enUstte(n) { for (; n && n !== perde; n = n.parentElement) if (n.scrollTop > 0) return false; return true; }
    kutu.addEventListener("touchstart", function (e) {
      tc = e.touches.length === 1 && !tutamac.contains(e.target) ? { x0: e.touches[0].clientX, y0: e.touches[0].clientY, mod: null, dy: 0 } : null;
    }, { passive: true });
    kutu.addEventListener("touchmove", function (e) {
      if (!tc || e.touches.length !== 1) return;
      var t = e.touches[0], dx = t.clientX - tc.x0, dy = t.clientY - tc.y0;
      if (!tc.mod) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        tc.mod = dy > 0 && dy > Math.abs(dx) && enUstte(e.target) ? "cek" : "yok";
        if (tc.mod === "cek") { tc.y0 = t.clientY; kutu.classList.add("cekiliyor"); }
      }
      if (tc.mod !== "cek") return;
      if (e.cancelable) e.preventDefault();
      tc.dy = Math.max(0, t.clientY - tc.y0); kutu.style.transform = "translateY(" + tc.dy + "px)";
    }, { passive: false });
    var dokunBitti = function (e) {
      var t = tc; tc = null; if (!t || t.mod !== "cek") return;
      kutu.classList.remove("cekiliyor"); kutu.style.transform = "";
      if (e.type === "touchend" && t.dy > 80) kapat();
    };
    kutu.addEventListener("touchend", dokunBitti); kutu.addEventListener("touchcancel", dokunBitti);
    // Perdenin boş yerinde parmak kaydırma sayfayı oynatmasın (yenileme hareketi)
    perde.addEventListener("touchmove", function (e) { if (e.target === perde && e.cancelable) e.preventDefault(); }, { passive: false });
    document.body.appendChild(perde);
    cikar = katmanKaydet(kutu, function () { kapat(); });
    geriCikar = geriKaydet(function () { geriCikar = null; kapat(); });
    var ilk = odaklanabilir(kutu)[0]; if (ilk) ilk.focus();
    perde.kapat = function () { kapat(true); }; perde.kutu = kutu;
    return perde;
  }

  // ---- Alt gezinme çubuğu (TASARIM.md 7e) ----
  // Parca.altCubuk({ onceki: { ad, renk } | null, sonraki: { ad, renk } | null, paneller: [{ ad, renk }], secili: sıra,
  //   oncekine(), sonrakine(), merkez(), secince(sıra), adim() (şeritte panel değişince: titreşim), islevsiz: true (sanal cihaz, vitrin),
  //   hiz: "yavas" | "orta" | "hizli" (basılı gezinme hızı; cihaz başına), onizle(sıra) → panelKartlari kart verisi | null,
  //   durum: "iyi" | "kotu" | null (orta çizgi yeşil / kırmızı; .p-durum-simge ile aynı jeton), durumSoz (rengin sözü: orta düğmenin adında) })
  //   → div.p-altcubuk, .guncelle(aynı seçenekler). Sol %35 önceki, orta %30 Panel merkezi, sağ %35 sonraki.
  //   Ortaya kısa dokunuş merkez(); basılı tutunca orta parça kalınlaşır, içinde panellerin renkleri şerit olur, parmak sağa/sola
  //   kaydıkça renkler akar, ortadaki çizginin üstündeki panel seçilir; parmağın üstünde o panelin küçük görünüşü (onizle verilirse;
  //   panelKartlari'nın kartı), altında balonda adı; bırakınca secince(sıra).
  //   Hız: orta parçanın genişliği kadar parmak yolu CUBUK_HIZ[hiz] panel geçer; ivme: parmak hızlandıkça (orta parça genişliği / sn,
  //   CUBUK_IVME.esik üstü) her px daha çok panel sayılır (en çok CUBUK_IVME.tavan kat). Konum artarak tutulur: geri dönüş hemen işler.
  //   Gerçek parmakta kısa dokunuş biraz uzun sürebilir ve birkaç px kayar: 450 ms'den kısa ve 18 px'ten az kayan basış dokunuştur;
  //   basılı tutulup şerit açıldıktan sonra parmak hiç kaydırılmadan bırakılırsa o da dokunuş sayılır (merkez açılır, panel değişmez).
  //   Kesilen dokunuş (pointercancel) panel değiştirmez; yakalama kaybolursa bırakılmış sayılır (şerit açık kalmaz).
  var CUBUK_TUTMA_MS = 450, CUBUK_OYNAMA = 18, CUBUK_HIZ = { yavas: 3, orta: 5, hizli: 8 }, CUBUK_IVME = { esik: 4, kat: 0.25, tavan: 4 }, CUBUK_TITRESIM_MS = 35;
  function altCubuk(o) {
    var c = el("div", { sinif: "p-altcubuk", role: "group", "aria-label": T("a.duzenleyici.paneller") });
    function parca(ad, etiket) {
      var b = el("button", { type: "button", sinif: "p-ac-parca p-ac-" + ad, "aria-label": etiket }, [el("i")]);
      if (o.islevsiz) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
      c.appendChild(b); return b;
    }
    var sol = parca("sol", T("a.parcalar.oncekiPanel")), orta = parca("orta", T("a.gezinme.panelMerkezi")), sag = parca("sag", T("a.parcalar.sonrakiPanel"));
    var serit = el("span", { sinif: "p-ac-serit" }), balon = el("span", { sinif: "p-ac-balon" });
    var onizleme = el("span", { sinif: "p-ac-onizleme", "aria-hidden": "true" }, [balon]); // parmağın üstünde: küçük görünüş + ad
    orta.firstChild.appendChild(serit); c.appendChild(onizleme);
    var d = o, bekleyen = null, tut = null;
    function yan(b, p, ad) {
      b.classList.toggle("bos", !p);
      if (p && p.renk) b.style.setProperty("--renk", p.renk); else b.style.removeProperty("--renk");
      if (!o.islevsiz) { b.setAttribute("aria-label", p ? ad + ": " + p.ad : ad); b.disabled = !p; }
    }
    function guncelle(y) {
      if (tut && tut.aktif) { bekleyen = y; return; } // şerit kaydırılırken gelen değişiklik bırakınca uygulanır
      d = y || d;
      yan(sol, d.onceki, T("a.parcalar.oncekiPanel")); yan(sag, d.sonraki, T("a.parcalar.sonrakiPanel"));
      orta.classList.toggle("iyi", d.durum === "iyi"); orta.classList.toggle("kotu", d.durum === "kotu");
      if (!o.islevsiz) { var ad = T("a.gezinme.panelMerkezi") + (d.durum ? ", " + d.durumSoz : ""); orta.setAttribute("aria-label", ad); orta.title = d.durum ? d.durumSoz : ""; }
    }
    c.guncelle = guncelle;
    guncelle(o);
    if (o.islevsiz) return c;
    sol.addEventListener("click", function () { if (d.oncekine) d.oncekine(); });
    sag.addEventListener("click", function () { if (d.sonrakine) d.sonrakine(); });
    // Klavyeyle (Enter/Boşluk) orta parça: tıklama olayı ayrıntısız (detail 0) gelir; parmak/fare pointerup'ta işlenir
    orta.addEventListener("click", function (e) { if (e.detail === 0 && d.merkez) d.merkez(); });
    c.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    function seritCiz() {
      serit.textContent = "";
      (d.paneller || []).forEach(function (p) { var b = el("b"); if (p.renk) b.style.setProperty("--renk", p.renk); b.style.width = tut.dilim + "px"; serit.appendChild(b); });
    }
    // Önizleme parmağı izler; ekranın kenarında içeride kalır (konum ölçülerek bulunur)
    function onizlemeYeri(x) {
      var r = c.getBoundingClientRect(), y = onizleme.offsetWidth / 2, sinir = document.documentElement.clientWidth;
      yerlestir(onizleme, { sol: Math.max(y - r.left, Math.min(sinir - r.left - y, x - r.left)) });
    }
    function goster() {
      var n = d.paneller.length, i = Math.round(tut.poz);
      serit.style.transform = "translateX(" + (orta.firstChild.clientWidth / 2 - (tut.poz + 0.5) * tut.dilim) + "px)";
      if (i === tut.i) return;
      tut.i = i; balon.textContent = d.paneller[i].ad;
      var eski = onizleme.querySelector(".p-kart");
      if (d.onizle) {
        var k = tut.kartlar[i];
        if (k === undefined) { var v = d.onizle(i); k = tut.kartlar[i] = v ? panelKarti(v, true) : null; }
        if (k !== eski) { if (eski) eski.remove(); if (k) onizleme.insertBefore(k, balon); }
      }
      var z = Date.now();
      if (d.adim && n > 1 && z - tut.titredi >= CUBUK_TITRESIM_MS) { tut.titredi = z; d.adim(); }
    }
    function ilerle(e) {
      var n = d.paneller.length, gen = Math.max(1, orta.clientWidth), z = e.timeStamp || performance.now(); // olay saati performance.now ile aynı sayımda
      var fark = e.clientX - tut.sx, dt = Math.max(1, z - tut.sz);
      tut.sx = e.clientX; tut.sz = z;
      tut.hiz = tut.hiz * 0.3 + (Math.abs(fark) / gen) * (1000 / dt) * 0.7; // orta parça genişliği / sn (yumuşatılmış)
      var kat = Math.min(CUBUK_IVME.tavan, 1 + Math.max(0, tut.hiz - CUBUK_IVME.esik) * CUBUK_IVME.kat);
      tut.poz = Math.max(0, Math.min(n - 1, tut.poz - fark / tut.adimPx * kat));
      onizlemeYeri(e.clientX); goster();
    }
    function seriBasla() {
      if (!tut) return;
      tut.uzun = true;
      if (!d.paneller || d.paneller.length < 2) return; // seçilecek başka panel yok: bırakınca bir şey olmaz
      tut.aktif = true; tut.poz = Math.max(0, Math.min(d.paneller.length - 1, d.secili || 0)); tut.i = -1; tut.hiz = 0; tut.titredi = 0; tut.kartlar = {};
      tut.sz = performance.now();
      tut.dilim = Math.max(28, orta.clientWidth / 3); // şeritte bir panelin rengi (görünüş)
      tut.adimPx = Math.max(1, orta.clientWidth / (CUBUK_HIZ[d.hiz] || CUBUK_HIZ.orta)); // parmağın bir panel için yolu
      c.classList.add("seriyor"); seritCiz(); onizlemeYeri(tut.sx); goster();
    }
    function bitir(sec) {
      if (!tut) return;
      clearTimeout(tut.z);
      var t = tut; tut = null;
      if (t.aktif) {
        c.classList.remove("seriyor"); serit.style.transform = "";
        var k = onizleme.querySelector(".p-kart"); if (k) k.remove(); yerlestir(onizleme, { sol: "" });
        if (sec && t.oynadi && t.i >= 0 && d.secince) d.secince(t.i);
        else if (sec && !t.oynadi && d.merkez) d.merkez();
        if (bekleyen) { var b = bekleyen; bekleyen = null; guncelle(b); }
      } else if (sec && !t.iptal && d.merkez) d.merkez();
    }
    orta.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (tut) bitir(false);
      tut = { x0: e.clientX, y0: e.clientY, sx: e.clientX, aktif: false, uzun: false, iptal: false, oynadi: false };
      try { orta.setPointerCapture(e.pointerId); } catch (x) {}
      tut.z = setTimeout(seriBasla, CUBUK_TUTMA_MS);
    });
    orta.addEventListener("pointermove", function (e) {
      if (!tut) return;
      var dx = e.clientX - tut.x0;
      if (tut.aktif) { e.preventDefault(); if (Math.abs(dx) > CUBUK_OYNAMA) tut.oynadi = true; ilerle(e); return; }
      tut.sx = e.clientX;
      if (!tut.uzun && (Math.abs(dx) > CUBUK_OYNAMA || Math.abs(e.clientY - tut.y0) > CUBUK_OYNAMA)) { clearTimeout(tut.z); tut.iptal = true; }
    });
    orta.addEventListener("pointerup", function () { bitir(true); });
    orta.addEventListener("pointercancel", function () { bitir(false); });
    orta.addEventListener("lostpointercapture", function () { if (tut) bitir(tut.aktif); });
    return c;
  }

  // ---- Geri düğmesi (telefonda panel olmayan bölümlerin üst çubuğunun başında; son açık panele döner) ----
  // Parca.geriDugme({ tikla, etiket ("Geri") })  → button.merkez-dugme.p-geri (merkez düğmesiyle aynı kalıp, simge "geri")
  function geriDugme(o) {
    return dugme({ simge: "geri", tur: "duz", etiket: o.etiket || T("h.karsilama.geri"), sinif: "merkez-dugme p-geri", tikla: o.tikla });
  }

  // ---- Panel ızgarası (Panel merkezi: panellerin simge + adı) ----
  // Parca.panelIzgara({ ogeler: [{ id, ad, simge, resim, renk, koyuYazi, secili, soluk }], secince(oge), islevsiz, serit, etiket,
  //   siralayinca([id], degisti), kalkinca(), tutunca(oge) })  → div.p-paneller, .suruklemede() (kutuya basılı ya da sürükleniyor mu)
  // Simgenin rengi kullanıcının panel rengidir (veri); soluk: bu cihazda gizli panel. serit: tek sıra, sağa sola kayar (Gizlenenler).
  // siralayinca verilirse sürükleyerek sıralama: PANEL_TUTMA_MS basılı tutunca kutu kalkar (kalkinca: titreşim), parmakla başka kutunun
  // üstüne götürülünce yer değiştirir, bırakınca siralayinca(yeni sıra, değişti mi). Kısa dokunuş eskisi gibi secince. Tutma süresi
  // dolmadan PANEL_OYNAMA px'ten fazla kayan parmak sürükleme değildir (sayfa kayar, alt sayfa aşağı çekilir). Kalkmışken sayfa kaymaz
  // ve alt sayfanın aşağı çekme hareketi çalışmaz (touchmove burada durdurulur); bırakınca gelen tıklama panele gitmez.
  // tutunca(oge) verilirse (siralayinca yokken): kutuya PANEL_TUTMA_MS basılı tutmak (farede sağ tık) ayrı bir iştir (uzunBasma).
  var PANEL_TUTMA_MS = 380, PANEL_OYNAMA = 14;
  // Basılı tutma: tut() PANEL_TUTMA_MS sonra bir kez; parmak PANEL_OYNAMA px'ten fazla kayarsa (sayfa kaydırılıyor) sayılmaz. Farede
  // sağ tık (ve telefonun kendi uzun basma menüsü olayı) da basılı tutmadır; aynı basışta iki kez çalışmaz. bas(): her basışın başında.
  function uzunBasma(b, tut, bas) {
    var z = null, x0 = 0, y0 = 0, son = 0;
    function iptal() { clearTimeout(z); z = null; }
    function calis() { z = null; if (Date.now() - son < 800) return; son = Date.now(); tut(); }
    b.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (bas) bas();
      x0 = e.clientX; y0 = e.clientY; iptal(); z = setTimeout(calis, PANEL_TUTMA_MS);
    });
    b.addEventListener("pointermove", function (e) { if (z && (Math.abs(e.clientX - x0) > PANEL_OYNAMA || Math.abs(e.clientY - y0) > PANEL_OYNAMA)) iptal(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ad) { b.addEventListener(ad, iptal); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); iptal(); calis(); });
  }
  function panelIzgara(o) {
    var k = el("div", { sinif: "p-paneller" + (o.serit ? " p-serit" : "") + (o.siralayinca && !o.islevsiz ? " p-siralanir" : ""), role: "list", "aria-label": o.etiket || null });
    var s = null; // basılı tutma / sürükleme durumu (aynı anda tek parmak)
    k.suruklemede = function () { return !!s; }; // basılıyken de: tutma süresi dolmadan yeniden çizilirse kalkma hiç olmaz
    function sira() { return Array.prototype.map.call(k.children, function (c) { return c.dataset.id; }); }
    function merkez(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function kayma(b) { var t = getComputedStyle(b).transform, n = t && t !== "none" ? t.slice(t.indexOf("(") + 1).match(/-?[\d.]+(?:e-?\d+)?/g).map(Number) : null;
      return !n ? { x: 0, y: 0 } : n.length === 16 ? { x: n[12], y: n[13] } : { x: n[4], y: n[5] }; }
    function tasi(e) {
      var yer = s.yer, b = s.b;
      // Parmağın altındaki kutu: sürüklenen yerinden sökülmez (sökülse parmağın bağı kopar), aradakiler öbür yanına alınır.
      // Takas sadece parmak hedef kutunun ortasına (her yandan dörtte biri dışarıda kalan alan) girince: kenarda ileri geri takas olmaz.
      var cocuk = Array.prototype.slice.call(k.children), i = cocuk.indexOf(yer), j = -1;
      cocuk.forEach(function (c, n) { if (n === i) return; var r = c.firstChild.getBoundingClientRect(), px = r.width / 4, py = r.height / 4;
        if (e.clientX >= r.left + px && e.clientX <= r.right - px && e.clientY >= r.top + py && e.clientY <= r.bottom - py) j = n; });
      if (j >= 0 && j < i) { var ref = yer.nextSibling; cocuk.slice(j, i).forEach(function (c) { k.insertBefore(c, ref); }); }
      else if (j > i) cocuk.slice(i + 1, j + 1).forEach(function (c) { k.insertBefore(c, yer); });
      // Kutu parmağı izler: yerleşimdeki (kaydırılmamış) merkezine göre kayma. Taban konum, ekrandaki konumdan o anki
      // gerçek kayma (hesaplanmış transform) çıkarılarak bulunur; ölçek merkezi oynatmaz
      var m = merkez(b.getBoundingClientRect()), km = kayma(b), tx = m.x - km.x, ty = m.y - km.y;
      s.tx = e.clientX - s.gx - tx; s.ty = e.clientY - s.gy - ty;
      b.style.transform = "translate(" + s.tx + "px, " + s.ty + "px) scale(1.15)";
    }
    function bitir(iptal) {
      if (!s) return; var t = s; s = null; clearTimeout(t.zaman);
      if (!t.aktif) return;
      t.yer.classList.remove("suruklenen"); k.classList.remove("suruklemede"); t.b.style.transform = "";
      var yeni = sira();
      if (iptal && yeni.join("|") !== t.once) { // iptalde eski sıraya dön
        t.once.split("|").forEach(function (id) { var c = k.querySelector('[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); if (c) k.appendChild(c); });
        yeni = sira();
      }
      o.siralayinca(yeni, yeni.join("|") !== t.once);
    }
    (o.ogeler || []).forEach(function (p) {
      var kutu = el("i", { sinif: p.koyuYazi ? "koyu-yazi" : "" }, [p.resim ? el("img", { src: p.resim, alt: "", draggable: "false" }) : simgeYap(p.simge || "izgara")]);
      if (p.renk) kutu.style.setProperty("--renk", p.renk);
      var b = el(o.islevsiz ? "div" : "button", { sinif: "p-panel-oge" + (p.secili ? " secili" : "") + (p.soluk ? " soluk" : ""), role: o.islevsiz ? "listitem" : null,
        type: o.islevsiz ? null : "button", "aria-current": p.secili ? "true" : null, title: p.ad }, [kutu, el("span", { metin: p.ad })]);
      var yer = o.islevsiz ? b : el("div", { role: "listitem", sinif: "p-panel-yer", "data-id": String(p.id) }, [b]);
      var sustur = false; // sürüklemeden sonra gelen tıklama panele gitmesin
      if (!o.islevsiz && o.secince) b.addEventListener("click", function (e) { if (sustur) { sustur = false; e.preventDefault(); return; } o.secince(p); });
      // tutunca (sıralama yokken): basılı tutma ayrı iş (Pencereler paneli: başka ekrana taşı); bırakınca gelen tıklama secince'ye gitmez
      if (!o.islevsiz && o.tutunca && !o.siralayinca) uzunBasma(b, function () { sustur = true; o.tutunca(p); }, function () { sustur = false; });
      k.appendChild(yer);
      if (o.islevsiz || !o.siralayinca) return;
      b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      // Parmak dokunma olaylarıyla, fare/kalem işaretçi olaylarıyla izlenir. Parmakta işaretçi olayı kullanılmaz: Android Chrome
      // kutu kalktıktan sonra parmak oynayınca hareketi kaydırma sayıp pointercancel gönderiyor, sürükleme orada bitiyordu.
      function basla(x, y, id) {
        sustur = false;
        var t = s = { b: b, yer: yer, id: id, x0: x, y0: y, aktif: false, tx: 0, ty: 0 };
        t.zaman = setTimeout(function () {
          if (s !== t) return;
          var m = merkez(b.getBoundingClientRect());
          t.aktif = true; t.once = sira().join("|"); t.gx = t.x0 - m.x; t.gy = t.y0 - m.y; sustur = true;
          if (id != null) try { b.setPointerCapture(id); } catch (z) {}
          yer.classList.add("suruklenen"); k.classList.add("suruklemede"); b.style.transform = "scale(1.15)";
          if (o.kalkinca) o.kalkinca();
        }, PANEL_TUTMA_MS);
      }
      function oyna(x, y) { // → true: sürükleme sürüyor (olayın varsayılanı engellenmeli)
        if (!s.aktif) { if (Math.abs(x - s.x0) > PANEL_OYNAMA || Math.abs(y - s.y0) > PANEL_OYNAMA) { clearTimeout(s.zaman); s = null; } return false; }
        tasi({ clientX: x, clientY: y }); return true;
      }
      var benim = function (id) { return s && s.b === b && s.id === id; };
      b.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "touch" || s || (e.pointerType === "mouse" && e.button !== 0)) return;
        basla(e.clientX, e.clientY, e.pointerId);
      });
      b.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" && benim(e.pointerId) && oyna(e.clientX, e.clientY)) e.preventDefault(); });
      b.addEventListener("pointerup", function (e) { if (e.pointerType !== "touch" && benim(e.pointerId)) bitir(false); });
      b.addEventListener("pointercancel", function (e) { if (e.pointerType !== "touch" && benim(e.pointerId)) bitir(false); });
      b.addEventListener("lostpointercapture", function (e) { if (e.pointerType !== "touch" && benim(e.pointerId) && s.aktif) bitir(false); });
      b.addEventListener("touchstart", function (e) {
        if (e.touches.length > 1) { if (s && s.b === b) bitir(true); return; }
        if (s) return;
        var t = e.changedTouches[0]; basla(t.clientX, t.clientY, null); s.dokunus = t.identifier;
      }, { passive: true });
      function dokunus(e) { if (!s || s.b !== b) return null; for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === s.dokunus) return e.changedTouches[i]; return null; }
      // Kalkmışken parmak hareketi sayfayı kaydırmasın, alt sayfanın aşağı çekmesine (kutudaki touchmove) ulaşmasın
      b.addEventListener("touchmove", function (e) {
        var t = dokunus(e); if (!t) return;
        if (oyna(t.clientX, t.clientY)) { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }
      }, { passive: false });
      b.addEventListener("touchend", function (e) { if (dokunus(e)) bitir(false); });
      b.addEventListener("touchcancel", function (e) { if (dokunus(e)) bitir(false); });
    });
    return k;
  }

  // ---- Panel kartları (kart görünümü: telefonların "son uygulamalar" ekranı gibi, TASARIM.md 7e) ----
  // Parca.panelKartlari({ kartlar: [{ id, ad, simge, renk, koyuYazi, secili, sutun, dugmeler: [{ x, y, w, h, renk, resim }] }], secince(kart),
  //   atinca(kart) (yukarı atıldı; yoksa atma kapalı), islevsiz })  → div.p-kartlar (yan yana, sağa sola kayar)
  // Küçük görünüş canlı değil: düğmelerin rengi ve yeri (x/y yoksa sırayla akar). Renkler kullanıcının verisi.
  // Hareketler: sağa sola tarayıcının kendi kaydırması; karta dokun → secince; kartı yukarı at → atinca. Ekran kenarına
  // KENAR px'ten yakın başlayan dokunuş atma sayılmaz (Android/iPhone kenar hareketleriyle çakışmasın). Klavye: Enter seçer, Delete / ↑ atar.
  var KART_ATMA = 90, KART_KARAR = 10, KART_KENAR = 24;
  // Tek kart (kart görünümü ve alt çubuğun basılı gezinme önizlemesi aynı çizimi kullanır). Düğmede resim varsa küçük görünüşte de resim.
  function panelKarti(p, islevsiz) {
    var ekran = el("span", { sinif: "p-kart-ekran" + (p.koyuYazi ? " koyu-yazi" : "") }), izg = el("span", { sinif: "p-kart-izgara" });
    var sutun = Math.max(1, p.sutun || 4);
    izg.style.setProperty("--sutun", sutun);
    (p.dugmeler || []).forEach(function (d) {
      var b = el("i", null, d.resim ? [el("img", { src: d.resim, alt: "", draggable: "false" })] : []), w = Math.min(d.w || 1, sutun), h = d.h || 1;
      b.style.gridColumn = d.x != null ? (d.x + 1) + " / span " + w : "span " + w;
      b.style.gridRow = d.y != null ? (d.y + 1) + " / span " + h : "span " + h;
      if (d.renk) b.style.setProperty("--renk", d.renk);
      izg.appendChild(b);
    });
    ekran.appendChild(izg);
    if (p.renk) ekran.style.setProperty("--renk", p.renk);
    var ust = el("span", { sinif: "p-kart-ad" }, [el("i", { sinif: p.koyuYazi ? "koyu-yazi" : "" }, [simgeYap(p.simge || "izgara")]), el("span", { metin: p.ad })]);
    if (p.renk) ust.firstChild.style.setProperty("--renk", p.renk);
    return el(islevsiz ? "div" : "button", { sinif: "p-kart" + (p.secili ? " secili" : ""), type: islevsiz ? null : "button",
      "aria-current": p.secili ? "true" : null, "aria-label": islevsiz ? null : p.ad }, [ust, ekran]);
  }
  function panelKartlari(o) {
    var k = el("div", { sinif: "p-kartlar", role: "list" });
    (o.kartlar || []).forEach(function (p) {
      var kart = panelKarti(p, o.islevsiz);
      k.appendChild(el("div", { role: "listitem", sinif: "p-kart-yer" }, [kart]));
      if (o.islevsiz) return;
      var t = null, atildi = false;
      function at() {
        if (atildi) return; atildi = true;
        kart.classList.add("atiliyor"); kart.style.transform = ""; kart.style.opacity = "";
        setTimeout(function () { o.atinca(p); }, 180);
      }
      kart.addEventListener("click", function () { if (t && t.sustur) { t = null; return; } if (!atildi && o.secince) o.secince(p); });
      kart.addEventListener("keydown", function (e) { if (o.atinca && (e.key === "Delete" || e.key === "ArrowUp")) { e.preventDefault(); at(); } });
      if (!o.atinca) return;
      kart.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        var kenar = e.clientY < KART_KENAR || e.clientY > innerHeight - KART_KENAR || e.clientX < KART_KENAR || e.clientX > innerWidth - KART_KENAR;
        t = { x0: e.clientX, y0: e.clientY, z0: Date.now(), dikey: false, iptal: kenar, sustur: false, id: e.pointerId };
      });
      kart.addEventListener("pointermove", function (e) {
        if (!t || t.iptal || atildi) return;
        var dx = e.clientX - t.x0, dy = e.clientY - t.y0;
        if (!t.dikey) {
          if (Math.abs(dx) > KART_KARAR && Math.abs(dx) >= Math.abs(dy)) { t.iptal = true; return; } // yana: tarayıcı kaydırır
          if (dy < -KART_KARAR && -dy > Math.abs(dx)) { t.dikey = true; t.sustur = true; kart.classList.add("cekiliyor"); try { kart.setPointerCapture(e.pointerId); } catch (x) {} }
          else return;
        }
        e.preventDefault();
        var y = Math.min(0, dy);
        kart.style.transform = "translateY(" + y + "px)"; kart.style.opacity = String(Math.max(.25, 1 + y / 260));
      });
      var birak = function (e, iptal) {
        if (!t || !t.dikey) { if (t && !t.sustur) t = null; return; }
        var dy = e.clientY - t.y0, hiz = dy / Math.max(1, Date.now() - t.z0);
        kart.classList.remove("cekiliyor");
        if (!iptal && (dy < -KART_ATMA || (dy < -KART_KARAR * 3 && hiz < -0.6))) at();
        else { kart.style.transform = ""; kart.style.opacity = ""; }
        setTimeout(function () { t = null; }, 0); // ardından gelen tıklama seçim sayılmasın
      };
      kart.addEventListener("pointerup", function (e) { birak(e, false); });
      kart.addEventListener("pointercancel", function (e) { birak(e, true); });
      kart.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    });
    return k;
  }

  // ---- Ekleme satırı (yazı kutusu + "+"; yayın listesi maddeleri, bilgi bandı öğeleri) ----
  // Parca.ekleSirasi({ etiket, enFazla, yerTutucu, ekleYazi ("+" düğmesinin adı), bosHata, ekle(yazi) → hata yazısı | Promise | void })
  //   → div.satir.ekle-sira (k.alan, k.bekleyeniEkle() → true: kutu boş ya da eklendi, false: eklenemedi, hata kutunun altında)
  // Enter ve "+" ekler; eklenince kutu boşalır. Promise dönerse (hemen sunucuya yazan ekleme) kutu o bitince boşalır, değilse ekleme
  // panelin kaydedilmemiş değişikliği sayılır. Kutuda yazı varken yan panelin Kaydet'i önce onu ekler (yanPanel; Z3-27).
  function ekleSirasi(o) {
    var a = alan({ etiket: o.etiket, enFazla: o.enFazla, yerTutucu: o.yerTutucu });
    var k = el("div", { sinif: "satir ekle-sira" });
    function ekleYap(bosSessiz) {
      var y = a.girdi.value.trim();
      if (!y) { if (!bosSessiz) a.hataGoster(o.bosHata || T("a.parcalar.birSeyYaz")); return !!bosSessiz; }
      var h = o.ekle(y);
      if (typeof h === "string" && h) { a.hataGoster(h); return false; }
      a.hataGoster(null);
      if (h && typeof h.then === "function") { h.then(function () { if (a.girdi.value.trim() === y) a.girdi.value = ""; }, function () {}); return true; }
      a.girdi.value = "";
      k.dispatchEvent(new CustomEvent("p-degisti", { bubbles: true }));
      return true;
    }
    a.girdi.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); if (ekleYap()) a.girdi.focus(); } });
    ekle(k, [a, dugme({ yazi: o.ekleYazi, simge: "arti", sadeceSimge: true, tikla: function () { if (ekleYap()) a.girdi.focus(); } })]);
    k.alan = a;
    k.bekleyeniEkle = function () { return ekleYap(true); };
    return k;
  }

  // ---- Sürükleyerek sıralanan liste (Ayarlar → Bu cihazdaki paneller) ----
  // Parca.siraListesi({ ogeler: [{ id, oge: satır öğesi }], degisince([id]), etiket })  → div.p-sira-liste
  // Her satırın sağında tutamaç: parmakla/fareyle sürükle, klavyede ↑/↓ taşır. Sadece tutamaç sürükler (liste kaymaya devam eder).
  function siraListesi(o) {
    var k = el("div", { sinif: "p-sira-liste", role: "list", "aria-label": o.etiket || T("a.parcalar.sira") });
    function sira() { return Array.prototype.map.call(k.children, function (c) { return c.dataset.id; }); }
    function bildir() { if (o.degisince) o.degisince(sira()); }
    (o.ogeler || []).forEach(function (x) {
      var tut = el("button", { type: "button", sinif: "dugme duz p-sira-tut", "aria-label": T("a.parcalar.sirasiniDegistir") }, [simge("tasi")]);
      var yer = el("div", { sinif: "p-sira-yer", role: "listitem", "data-id": String(x.id) }, [x.oge, tut]);
      k.appendChild(yer);
      tut.addEventListener("keydown", function (e) {
        var hedef = e.key === "ArrowUp" ? yer.previousElementSibling : e.key === "ArrowDown" ? yer.nextElementSibling : null;
        if (!hedef) return; e.preventDefault();
        if (e.key === "ArrowUp") k.insertBefore(yer, hedef); else k.insertBefore(hedef, yer);
        tut.focus(); bildir();
      });
      var s = null;
      tut.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        s = { y0: e.clientY, once: sira().join("|") };
        try { tut.setPointerCapture(e.pointerId); } catch (z) {}
        yer.classList.add("suruklenen");
      });
      tut.addEventListener("pointermove", function (e) {
        if (!s) return;
        e.preventDefault();
        for (var adim = 0; adim < 50; adim++) { // parmak hızlı kaydıysa birkaç satır birden geçer
          var onc = yer.previousElementSibling, son = yer.nextElementSibling;
          // Sürüklenen satır yerinden sökülmez (sökülse parmağın bağı kopar): komşusu öbür yanına alınır
          if (onc && e.clientY < onc.getBoundingClientRect().top + onc.offsetHeight / 2) k.insertBefore(onc, yer.nextSibling);
          else if (son && e.clientY > son.getBoundingClientRect().top + son.offsetHeight / 2) k.insertBefore(son, yer);
          else break;
        }
      });
      var bitir = function () { if (!s) return; var once = s.once; s = null; yer.classList.remove("suruklenen"); if (sira().join("|") !== once) bildir(); };
      tut.addEventListener("pointerup", bitir); tut.addEventListener("pointercancel", bitir); tut.addEventListener("lostpointercapture", bitir);
    });
    return k;
  }

  // ---- Var olan öğeleri basılı tutup sürükleyerek sıralama (bilgisayarın sol menüsü, KD S8) ----
  // Parca.basiliSirala(kap, { secici, tutamac, siralayinca([id]) })  → kap. Sıralanan öğeler kap'ın secici'ye uyan doğrudan çocukları (data-id ya da
  // data-baslik kimlik), yan yana dizilmiş olmalı. Fare/kalemle PANEL_TUTMA_MS basılı tutunca öğe kalkar (.suruklenen;
  // tutamac verilirse sadece öğenin o parçasından tutulur), komşusunun ortasını geçince yer değiştirir (siraListesi gibi), bırakınca sıra değiştiyse siralayinca.
  // Tutma süresi dolmadan PANEL_OYNAMA px'ten fazla kayan fare sürükleme değildir; kısa basış öğenin kendi işini yapar, sürüklemeden
  // sonra gelen tıklama öğeye gitmez. Öğenin görünüşü ve kendi olayları değişmez.
  function basiliSirala(kap, o) {
    var s = null, sustur = false;
    kap.classList.add("p-basili-sirala");
    function ogeler() { return Array.prototype.filter.call(kap.children, function (c) { return c.matches(o.secici); }); }
    function kimlik(c) { return c.dataset.id || c.dataset.baslik; }
    function sira() { return ogeler().map(kimlik); }
    function dikey() { var l = ogeler(); return l.length < 2 || Math.abs(l[1].getBoundingClientRect().top - l[0].getBoundingClientRect().top) > 1; }
    function orta(c, d) { var r = c.getBoundingClientRect(); return d ? r.top + r.height / 2 : r.left + r.width / 2; }
    function bitir() {
      if (!s) return; var t = s; s = null; clearTimeout(t.zaman);
      if (!t.aktif) return;
      t.b.classList.remove("suruklenen"); kap.classList.remove("suruklemede");
      var yeni = sira(); if (yeni.join("|") !== t.once) o.siralayinca(yeni);
    }
    kap.addEventListener("click", function (e) { if (sustur) { sustur = false; e.preventDefault(); e.stopPropagation(); } }, true);
    kap.addEventListener("pointerdown", function (e) {
      var b = e.target.closest && e.target.closest(o.secici);
      if (!b || o.tutamac && !e.target.closest(o.tutamac) || b.parentNode !== kap || s || e.pointerType === "touch" || e.button !== 0) return;
      sustur = false;
      var t = s = { b: b, id: e.pointerId, x0: e.clientX, y0: e.clientY, aktif: false };
      t.zaman = setTimeout(function () {
        if (s !== t) return;
        t.aktif = true; t.once = sira().join("|"); t.dikey = dikey(); sustur = true;
        try { b.setPointerCapture(t.id); } catch (z) {}
        b.classList.add("suruklenen"); kap.classList.add("suruklemede");
      }, PANEL_TUTMA_MS);
    });
    kap.addEventListener("pointermove", function (e) {
      if (!s || s.id !== e.pointerId) return;
      if (!s.aktif) { if (Math.abs(e.clientX - s.x0) > PANEL_OYNAMA || Math.abs(e.clientY - s.y0) > PANEL_OYNAMA) { clearTimeout(s.zaman); s = null; } return; }
      e.preventDefault();
      var b = s.b, d = s.dikey, p = d ? e.clientY : e.clientX;
      for (var adim = 0; adim < 50; adim++) { // fare hızlı kaydıysa birkaç öğe birden geçer; sürüklenen yerinden sökülmez, komşusu öbür yanına alınır
        var onc = b.previousElementSibling, son = b.nextElementSibling;
        if (onc && onc.matches(o.secici) && p < orta(onc, d)) kap.insertBefore(onc, b.nextSibling);
        else if (son && son.matches(o.secici) && p > orta(son, d)) kap.insertBefore(son, b);
        else break;
      }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ad) { kap.addEventListener(ad, function (e) { if (s && s.id === e.pointerId) bitir(); }); });
    return kap;
  }

  Object.assign(Parca, { pencereCubugu: pencereCubugu, panelDugmesi: panelDugmesi, grupCercevesi: grupCercevesi, panelDugmesiIsik: panelDugmesiIsik, adimGostergesi: adimGostergesi, desenSecici: desenSecici, sekmeler: sekmeler, altSayfa: altSayfa, altCubuk: altCubuk, geriDugme: geriDugme, panelIzgara: panelIzgara, panelKartlari: panelKartlari, siraListesi: siraListesi, basiliSirala: basiliSirala, ekleSirasi: ekleSirasi });
  Object.assign(ic, { panelIzgara: panelIzgara });
})();
