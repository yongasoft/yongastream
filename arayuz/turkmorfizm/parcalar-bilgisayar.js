// Türkmorfizm · parcalar-bilgisayar.js · Bilgisayar ve yayın panelleri: medya kontrolü, görevler, görev çubuğu, bölünmüş düğme, dokunmatik yüzey paneli, pencereler paneli, widget kartı, panel düğmesi rozeti.
// Yükleme sırası: parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js → parcalar-panel.js → parcalar-duzen.js →
// parcalar-bilgisayar.js (BENIOKU.md "Başka programa takmak"). Ortak yardımcılar çekirdeğin iç kapısından (Parca._ic).
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var ic = Parca._ic, T = ic.T, bos = ic.bos, cocuklar = ic.cocuklar, dugme = ic.dugme, geriKaydet = ic.geriKaydet, kart = ic.kart, panelIzgara = ic.panelIzgara, pencere = ic.pencere, satir = ic.satir;

  // ---- Medya kontrolü (O7; TASARIM.md 7d) ----
  // Parca.medyaKontrol({ durum: { destek, secili, oturumlar: [{ id, uygulama, simdiki, baslik, sanatci, album, durum, konum, toplam,
  //   yetenek: { oynat, duraklat, oynatDuraklat, sonraki, onceki, sarma }, kapak }] }, kapak(anahtar) → adres | "",
  //   islem(ad, saniye) (ad: oynatDuraklat, sonraki, onceki, konum), sec(id), islevsiz })  → div.p-medya
  //   m.guncelle(durum) · m.oturum() (gösterilen oturum)
  // Gösterilen oturum: seçilen; yoksa Windows'un şu anki; yoksa çalan; yoksa ilki. Birden çok oturum varsa uygulama adı düğmesi
  // seçim penceresini açar. Konum her saniye gelmez: çalıyorsa parça kendisi ileri sayar (durum geldiği andan). Çubuk sürüklenirken
  // gelen durum çubuğu oynatmaz; bırakınca islem("konum", saniye). Oynatıcıya göre şekil: önceki/sonraki yoksa ama sarılabiliyorsa yerlerinde 10 sn geri/ileri (konum ayarı), ikisi de yoksa sadece oynat/duraklat. Boyuta göre sadeleşir (CSS).
  function medyaKontrol(o) {
    var sureYazi = function (sn) { sn = Math.max(0, Math.floor(sn || 0)); var s = Math.floor(sn / 3600), d = Math.floor(sn % 3600 / 60), k = sn % 60;
      return (s ? s + ":" + (d < 10 ? "0" : "") : "") + d + ":" + (k < 10 ? "0" : "") + k; };
    var kapakKutu = el("span", { sinif: "p-medya-kapak", "aria-hidden": "true" });
    var baslikB = el("b", { sinif: "p-medya-baslik" }), altD = el("span", { sinif: "p-medya-alt" });
    var uygD = el("button", { type: "button", sinif: "p-medya-uygulama" });
    var ust = el("div", { sinif: "p-medya-ust" }, [kapakKutu, el("div", { sinif: "p-medya-yazi" }, [baslikB, altD, uygD])]);
    var cubuk = el("input", { type: "range", min: "0", max: "1", step: "1", value: "0", sinif: "p-medya-cubuk" });
    var gecenS = el("span", { sinif: "p-medya-zaman" }), toplamS = el("span", { sinif: "p-medya-zaman" });
    var sure = el("div", { sinif: "p-medya-sure" }, [gecenS, cubuk, toplamS]);
    function kd(ad, sim, yazi) { var b = el("button", { type: "button", sinif: "p-medya-d " + ad, "aria-label": yazi, title: yazi }, [simge(sim)]); b.setAttribute("data-islem", ad); return b; }
    var onceD = kd("onceki", "onceki", T("a.parcalar.onceki")), oynD = kd("oynatDuraklat", "oynat", T("a.parcalar.oynat")), sonD = kd("sonraki", "sonraki", T("a.parcalar.sonraki"));
    var geriD = kd("geri10", "geri10", T("a.parcalar.geri10")), ileriD = kd("ileri10", "ileri10", T("a.parcalar.ileri10"));
    var dugmeler = el("div", { sinif: "p-medya-dugmeler" }, [onceD, geriD, oynD, ileriD, sonD]);
    var m = el("div", { sinif: "p-medya", role: "group", "aria-label": T("sunucu.bolum.medya") }, [ust, sure, dugmeler]);
    var durum = { destek: true, secili: "", oturumlar: [] }, alindi = Date.now(), surukle = false, birakZ = null, sonKapak = null;

    function goster() {
      var l = durum.oturumlar || [];
      return l.filter(function (x) { return x.id === durum.secili; })[0] || l.filter(function (x) { return x.simdiki; })[0] ||
        l.filter(function (x) { return x.durum === "caliyor"; })[0] || l[0] || null;
    }
    function simdikiKonum(s) {
      var k = s.konum + (s.durum === "caliyor" ? (Date.now() - alindi) / 1000 : 0);
      return s.toplam > 0 ? Math.min(k, s.toplam) : k;
    }
    function zamanCiz() {
      var s = goster();
      if (!s || !(s.toplam > 0)) { gecenS.textContent = toplamS.textContent = ""; return; }
      if (!surukle) cubuk.value = String(Math.round(simdikiKonum(s)));
      gecenS.textContent = sureYazi(+cubuk.value); toplamS.textContent = sureYazi(s.toplam);
      cubuk.setAttribute("aria-valuetext", gecenS.textContent + " / " + toplamS.textContent);
    }
    m.oturum = goster;
    m.guncelle = function (y) {
      if (y) { durum = y; alindi = Date.now(); }
      var s = goster(), l = durum.oturumlar || [], y2 = (s && s.yetenek) || {};
      m.classList.toggle("bos", !s);
      m.classList.toggle("caliyor", !!s && s.durum === "caliyor");
      baslikB.textContent = s ? (s.baslik || s.uygulama) : (durum.destek === false ? T("a.parcalar.buBilgisayardaYok") : T("a.parcalar.calanYok"));
      altD.textContent = s ? [s.sanatci, s.album].filter(Boolean).join(" · ") : ""; altD.hidden = !altD.textContent;
      uygD.textContent = "";
      uygD.hidden = !s;
      if (s) {
        uygD.appendChild(el("span", { metin: s.uygulama }));
        if (l.length > 1) { uygD.appendChild(simge("gecis")); uygD.appendChild(el("span", { sinif: "p-medya-sayi", metin: String(l.length) })); }
        uygD.disabled = l.length < 2 || !!o.islevsiz;
        uygD.setAttribute("aria-label", s.uygulama + (l.length > 1 ? " · " + T("a.parcalar.kaynaktanSec", { sayi: l.length }) : ""));
      }
      var kapak = s && s.kapak && o.kapak ? o.kapak(s.kapak) : "";
      if (kapak !== sonKapak) {
        sonKapak = kapak; kapakKutu.textContent = "";
        kapakKutu.appendChild(kapak ? el("img", { src: kapak, alt: "" }) : simge("nota"));
      }
      var calar = !!s && s.durum === "caliyor";
      oynD.textContent = ""; oynD.appendChild(simge(calar ? "duraklat" : "oynat"));
      oynD.setAttribute("aria-label", calar ? T("a.parcalar.duraklat") : T("a.parcalar.oynat")); oynD.title = oynD.getAttribute("aria-label");
      oynD.disabled = !s || !(y2.oynatDuraklat || (calar ? y2.duraklat : y2.oynat));
      // Oynatıcıya göre şekil: önceki/sonraki varsa onlar; yoksa ama sarılabiliyorsa 10 sn geri/ileri; ikisi de yoksa sadece oynat
      var sarilir = !!s && s.toplam > 0 && !!y2.sarma;
      onceD.hidden = !(s && y2.onceki); sonD.hidden = !(s && y2.sonraki);
      geriD.hidden = !onceD.hidden || !sarilir; ileriD.hidden = !sonD.hidden || !sarilir;
      onceD.disabled = sonD.disabled = geriD.disabled = ileriD.disabled = false;
      cubuk.max = String(Math.max(1, Math.round(s && s.toplam || 0)));
      cubuk.disabled = !s || !(s.toplam > 0) || !y2.sarma;
      sure.hidden = !s || !(s.toplam > 0);
      cubuk.setAttribute("aria-label", T("a.parcalar.konum"));
      if (o.islevsiz) [onceD, geriD, oynD, ileriD, sonD, cubuk].forEach(function (b) { b.disabled = true; });
      zamanCiz();
    };
    dugmeler.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-islem]");
      if (!b || b.disabled || !o.islem) return;
      e.stopPropagation();
      var ad = b.getAttribute("data-islem"), s = goster();
      if ((ad === "geri10" || ad === "ileri10") && s) {
        var yeni = Math.max(0, Math.min(s.toplam, Math.round(simdikiKonum(s) + (ad === "geri10" ? -10 : 10))));
        if (!surukle) cubuk.value = String(yeni); zamanCiz(); o.islem("konum", yeni); return;
      }
      o.islem(ad);
    });
    cubuk.addEventListener("input", function () { surukle = true; clearTimeout(birakZ); zamanCiz(); });
    cubuk.addEventListener("change", function () {
      if (o.islem) o.islem("konum", +cubuk.value);
      // Bilgisayardan yeni konum gelene kadar çubuk bırakılan yerde kalır
      clearTimeout(birakZ); birakZ = setTimeout(function () { surukle = false; zamanCiz(); }, 1500);
    });
    uygD.addEventListener("click", function (e) {
      e.stopPropagation();
      var l = durum.oturumlar || [], s = goster();
      if (l.length < 2 || !o.sec) return;
      var perde = pencere({ baslik: T("a.parcalar.medyaKaynagi"), icerik: [el("div", { sinif: "p-medya-liste" }, l.map(function (x) {
        return satir({ simge: x.durum === "caliyor" ? "oynat" : "nota", ad: x.uygulama, alt: x.baslik || "", secili: !!s && x.id === s.id,
          tikla: function () { perde.kapat(); o.sec(x.id); } });
      }))], dugmeler: [{ yazi: T("a.ayarMenusu.kapat") }] });
    });
    // Çalarken süre yazısı ve çubuk her yarım saniyede ilerler; öğe sayfadan çıkınca durur
    var z = setInterval(function () { if (!m.isConnected) { if (m.ayrildi) clearInterval(z); m.ayrildi = true; return; } m.ayrildi = false; if (m.classList.contains("caliyor")) zamanCiz(); }, 500);
    m.guncelle(o.durum || durum);
    return m;
  }

  // ---- Görevler: yayın listesinin maddeleri (O10a; TASARIM.md 7d) ----
  // Parca.gorevListesi({ ad, maddeler: [{ id, yazi, tamam }], ekleyebilir, islevsiz, dokun(madde), ekle() })  → div.p-gorev
  //   g.guncelle({ ad, maddeler, ekleyebilir }) (kaydırma yeri korunur)
  // Üstte ad + "tamamlanan / toplam" + (ekleyebilirse) "+"; altta maddeler: her madde bir düğme (aria-pressed = tamamlandı), basınca
  // dokun(madde). Tamamlanan madde işaretli, üstü çizili ve soluk. Renk çevreden (panel düğmesinin yazı rengi); çizgiler currentColor'dan.
  function gorevListesi(o) {
    var adB = el("b", { sinif: "p-gorev-ad" }), sayi = el("span", { sinif: "p-gorev-sayi" });
    var ekleD = el("button", { type: "button", sinif: "p-gorev-ekle", "aria-label": T("a.listeler.yeniMadde"), title: T("a.listeler.yeniMadde") }, [simge("arti")]);
    var liste = el("ul", { sinif: "p-gorev-liste" });
    var g = el("div", { sinif: "p-gorev", role: "group" }, [el("div", { sinif: "p-gorev-ust" }, [adB, sayi, ekleD]), liste]);
    var durum = {};
    g.guncelle = function (y) {
      durum = Object.assign({}, durum, y || {});
      var l = durum.maddeler || [], tamam = l.filter(function (x) { return x.tamam; }).length, kay = liste.scrollTop;
      adB.textContent = durum.ad || ""; g.setAttribute("aria-label", durum.ad || T("a.panel.gorevler"));
      sayi.textContent = l.length ? tamam + "/" + l.length : "";
      ekleD.hidden = !durum.ekleyebilir; ekleD.disabled = !!o.islevsiz;
      liste.textContent = "";
      if (!l.length) liste.appendChild(el("li", { sinif: "p-gorev-bos" }, [bos({ simge: "liste", baslik: T("a.parcalar.henuzMaddeYok") })]));
      l.forEach(function (m) {
        var b = el("button", { type: "button", sinif: "p-gorev-madde" + (m.tamam ? " tamam" : ""), "aria-pressed": m.tamam ? "true" : "false", disabled: !!o.islevsiz },
          [el("span", { sinif: "p-gorev-kutu", "aria-hidden": "true" }, [m.tamam ? simge("tamam") : null]), el("span", { sinif: "p-gorev-yazi", metin: m.yazi })]);
        b.addEventListener("click", function (e) { e.stopPropagation(); if (o.dokun) o.dokun(m); });
        liste.appendChild(el("li", {}, [b]));
      });
      liste.scrollTop = kay;
    };
    ekleD.addEventListener("click", function (e) { e.stopPropagation(); if (o.ekle) o.ekle(); });
    g.guncelle({ ad: o.ad, maddeler: o.maddeler, ekleyebilir: o.ekleyebilir });
    return g;
  }

  // ---- Görev çubuğu (5. iş; TASARIM.md 7d; js/widgetlar.js) ----
  // Parca.gorevCubugu({ programlar: [{ ad, resim }], gostergeler: [{ simge, yazi, seviye }], islevsiz, dokun() })  → div.p-gorev-cubugu
  // Windows'taki görev çubuğu gibi tek sıra: solda açık programların simgeleri (sığmayan "+N"), sağda kısa göstergeler
  // (CPU %, RAM %…). Bütünü tek düğme: basınca dokun() (Bilgisayar sayfası). Renk çevreden (currentColor); seviye: iyi, uyari, kotu.
  // .guncelle({ programlar, gostergeler })
  function gorevCubugu(o) {
    var progKutu = el("span", { sinif: "p-gc-programlar" }), gosKutu = el("span", { sinif: "p-gc-gostergeler" });
    var d = el("button", { type: "button", sinif: "p-gc-dugme", disabled: !!o.islevsiz }, [progKutu, gosKutu]);
    var g = el("div", { sinif: "p-gorev-cubugu" }, [d]);
    var durum = {};
    // Sığmayan program simgeleri gizlenir, yerine "+N" (kaç tane gizlendi)
    function sigdir() {
      var l = progKutu.children, n = l.length - 1, fazla = l[n], en = progKutu.clientWidth;
      if (!fazla || !progKutu.clientWidth) return;
      if (n) l[0].hidden = false; // ölçü gizli simgeden alınırsa 0 çıkar, hepsi sığıyor sanılır (yarım simge)
      var ara = parseFloat(getComputedStyle(progKutu).columnGap) || 0, bir = n ? l[0].offsetWidth + ara : 0;
      var sigan = bir ? Math.floor((en + ara) / bir) : n, gizli = n > sigan ? n - Math.max(0, sigan - 1) : 0;
      for (var i = 0; i < n; i++) l[i].hidden = i >= n - gizli;
      fazla.hidden = !gizli; fazla.textContent = "+" + gizli;
    }
    g.guncelle = function (y) {
      durum = Object.assign({}, durum, y || {});
      var pl = durum.programlar || [], gl = durum.gostergeler || [];
      progKutu.textContent = ""; gosKutu.textContent = "";
      pl.forEach(function (p) {
        progKutu.appendChild(el("span", { sinif: "p-gc-program", title: p.ad }, [p.resim ? el("img", { src: p.resim, alt: "" }) : simge("izgara")]));
      });
      progKutu.appendChild(el("span", { sinif: "p-gc-program p-gc-fazla", hidden: true }));
      gl.forEach(function (x) {
        gosKutu.appendChild(el("span", { sinif: "p-gc-gosterge" + (x.seviye ? " " + x.seviye : "") }, [x.simge ? simge(x.simge) : null, el("b", { metin: String(x.yazi) })]));
      });
      d.setAttribute("aria-label", T("a.parcalar.gorevCubuguEtiket", { adlar: "" }) + pl.map(function (p) { return p.ad; }).concat(gl.map(function (x) { return x.yazi; })).join(", "));
      requestAnimationFrame(sigdir);
    };
    d.addEventListener("click", function (e) { e.stopPropagation(); if (!o.islevsiz && o.dokun) o.dokun(); });
    // Genişlik sonradan değişince (perde açılırken, yazı boyutu, döndürme, göstergeler uzayınca) simgeler yeniden sığdırılır: yarım simge kalmaz
    if (window.ResizeObserver) new ResizeObserver(function () { sigdir(); }).observe(progKutu);
    g.guncelle({ programlar: o.programlar, gostergeler: o.gostergeler });
    return g;
  }

  // ---- Bölünmüş düğme (5b; TASARIM.md 7d; js/bolunmus.js) ----
  // Parca.bolunmusDugme({ parcalar: [{ id, yazi, simge, resim, renk, koyu, yaziGizli }], sutun, satir, islevsiz, dokun(parca) })  → div.p-bolunmus
  // Bir düğme karesinin içinde 2/4/6 ayrı küçük düğme (her biri en az --dokun). Parçanın rengi/simgesi/resmi kullanıcının içeriği.
  function bolunmusDugme(o) {
    var g = el("div", { sinif: "p-bolunmus", role: "group", stil: "grid-template-columns:repeat(" + (o.sutun || 2) + ",minmax(0,1fr));grid-template-rows:repeat(" + (o.satir || 1) + ",minmax(0,1fr))" });
    (o.parcalar || []).forEach(function (x) {
      var b = el("button", { type: "button", sinif: "p-bolunmus-d" + (x.koyu ? " koyu-yazi" : "") + (x.renk ? "" : " renksiz"), stil: x.renk ? "--parca-renk:" + x.renk : "",
        "aria-label": x.yazi || T("a.ayarPanelleri.dugme"), title: x.yazi || "", disabled: !!o.islevsiz, "data-id": x.id },
        [x.resim ? el("img", { src: x.resim, alt: "" }) : simge(x.simge || "izgara"), x.yaziGizli ? null : el("span", { sinif: "p-bolunmus-yazi", metin: x.yazi || "" })]);
      b.addEventListener("click", function (e) { e.stopPropagation(); if (!o.islevsiz && o.dokun) o.dokun(x, b); });
      g.appendChild(b);
    });
    return g;
  }

  // ---- Tam ekran dokunmatik yüzey paneli (iş kartı E, E3; TASARIM.md 7d; js/dokunmatik-panel.js) ----
  // Parca.dokunmatikPanel({ klavye(acik), klavyesiz, islevsiz })  → div.p-dokunmatik-panel
  //   Ekranda sadece yüzey (bütün alan) ve köşede, yüzeyin üstünde duran tek küçük klavye düğmesi (E3, karar 10.12: "sadece klavye
  //   açılacaktı, klavyeyi kapatacaktık"). Tık, sağ tık, kaydırma, sürükleme yüzeyin kendi parmak hareketleriyle (ekran bağlar).
  //   klavyesiz: klavye düğmesi yok, yazı kutusu hiç odak almaz; panel sadece yüzeydir.
  //   .yuzey: dokunma alanı · .girdi: telefonun kendi klavyesini açan görünmez yazı kutusu · .klavyeKapat()
  // Klavye: düğme bir basışta açar, bir basışta kapatır. Ayrıca tamamen kapanır (yazı kutusu odağı bırakır, "klavye-acik" kalkar):
  // yüzeye dokununca (yüzey dokunuşunu kendisi tuttuğu için tarayıcı odağı kendiliğinden bırakmaz), geri tuşunda (geriKaydet),
  // telefonun klavyesi kendi başına inince (görünen alan eski boyuna döner; Android'de geri klavyeyi indirir ama kutu odakta kalır),
  // ekran .klavyeKapat() deyince (başka panel ya da bölüm, uygulama arka planda).
  function dokunmatikPanel(o) {
    var yuzey = el("div", { sinif: "p-dp-yuzey", role: "application", "aria-label": T("a.parcalar.dpYuzey") });
    var girdi = el("input", { type: "text", sinif: "p-dp-girdi", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false",
      enterkeyhint: "enter", tabindex: "-1", disabled: !!o.klavyesiz, "aria-label": T("a.parcalar.dpKlavye") });
    var klavyeD = o.klavyesiz ? null : dugme({ yazi: T("a.parcalar.dpKlavye"), simge: "klavye", sadeceSimge: true, tur: "kucuk", sinif: "p-dp-klavye", tikla: function () {
      if (o.islevsiz) return;
      if (document.activeElement === girdi) girdi.blur(); else girdi.focus({ preventScroll: true });
    } });
    if (klavyeD) klavyeD.setAttribute("aria-pressed", "false");
    var kok = el("div", { sinif: "p-dokunmatik-panel" + (o.islevsiz ? " islevsiz" : "") }, [el("div", { sinif: "p-dp-alan" }, [yuzey, girdi, klavyeD])]);
    // Klavye açıkken: düğmeye basmak odağı almasın (tık gelir ve kapatır); başka her yere (yüzeye) dokunmak klavyeyi kapatır
    ["pointerdown", "mousedown"].forEach(function (ad) {
      kok.addEventListener(ad, function (e) {
        if (document.activeElement !== girdi) return;
        if (klavyeD && klavyeD.contains(e.target)) e.preventDefault(); else girdi.blur();
      }, true);
    });
    var vv = window.visualViewport, vvTaban = 0, vvCikti = false, geriCikar = null;
    function vvBak() {
      if (document.activeElement !== girdi) return;
      if (vv.height < vvTaban * 0.85) vvCikti = true; // telefonun klavyesi çıktı
      else if (vvCikti && vv.height >= vvTaban * 0.95) girdi.blur(); // klavye indi ama kutu odakta kaldı
    }
    girdi.addEventListener("focus", function () {
      kok.classList.add("klavye-acik"); if (klavyeD) klavyeD.setAttribute("aria-pressed", "true");
      if (vv) { vvTaban = vv.height; vvCikti = false; vv.addEventListener("resize", vvBak); }
      if (!geriCikar) geriCikar = geriKaydet(function () { geriCikar = null; girdi.blur(); });
      if (o.klavye) o.klavye(true);
    });
    girdi.addEventListener("blur", function () {
      kok.classList.remove("klavye-acik"); if (klavyeD) klavyeD.setAttribute("aria-pressed", "false");
      if (vv) vv.removeEventListener("resize", vvBak);
      if (geriCikar) { var c = geriCikar; geriCikar = null; c(); }
      if (o.klavye) o.klavye(false);
    });
    kok.yuzey = yuzey; kok.girdi = girdi;
    kok.klavyeKapat = function () { if (document.activeElement === girdi) girdi.blur(); };
    return kok;
  }

  // ---- Pencereler paneli (iş kartı L; TASARIM.md 7d; js/pencereler-paneli.js) ----
  // Parca.pencerelerPanel({ ekranlar: [{ id, ad, programlar: [{ id, ad, resim, simge }] }], baslat: [{ id, ad, resim, simge }], baslatBaslik,
  //   bosYazi, dokun(program, ekran), tut(program, ekran), baslatDokun(oge), islevsiz, kapali(ekran) → bool, katlaninca(ekran, acik) })
  //   → div.p-pencereler · .guncelle({ ekranlar, baslat })
  // Üstte ekranlar (her biri Parca.kart: başlıkta ekranın adı ve program sayısı; altında o ekrandaki programlar Parca.panelIzgara ile simge
  // + ad). Ekran kartı çekmecedir (Parca.katla; 1.22.0, 13.12 not 4): kapalıyken sadece ad + sayı; programı olmayan ekran kendiliğinden
  // kapalı (dar satır). Programlar kartın içinde yan yana dizilir, liste sınırlı boyda kendi içinde kayar: program çoğalınca Başlat
  // ekranın dışına itilmez. Ekranlar sığdığı kadar yan yana, dar ekranda alt alta (tam genişlik). Açık/kapalı hâli yeniden kurulumda
  // korunur; kapali / katlaninca verilirse çağıran saklar. Altta Başlat listesi (Parca.kart + Parca.panelIzgara; liste boşsa hiç yok). Programa dokun →
  // dokun, basılı tut (farede sağ tık) → tut; Başlat öğesine dokun → baslatDokun. Programı olmayan ekranda sadece bosYazi (soluk).
  // Simge yoksa (resim gelmedi) öğenin simgesi, o da yoksa "ekran". Liste değişince .guncelle ile yerinde yeniden kurulur.
  function pencerelerPanel(o) {
    var kok = el("div", { sinif: "p-pencereler" + (o.islevsiz ? " islevsiz" : "") });
    var oge = function (x) { return { id: x.id, ad: x.ad, resim: x.resim || "", simge: x.simge || "ekran" }; };
    var acik = {}; // ekran id → kullanıcının seçtiği açık/kapalı (yeniden kurulumda korunur)
    function kur(v) {
      kok.textContent = "";
      var ekranlar = el("div", { sinif: "p-pn-ekranlar", role: "list" }, (v.ekranlar || []).map(function (e) {
        var n = (e.programlar || []).length;
        var ic = n ? panelIzgara({ ogeler: e.programlar.map(oge), etiket: e.ad, islevsiz: o.islevsiz,
          secince: function (p) { if (o.dokun) o.dokun(p, e); }, tutunca: o.tut ? function (p) { o.tut(p, e); } : null })
          : el("p", { sinif: "p-pn-bos", metin: o.bosYazi || "" });
        var k = kart({ baslik: e.ad, sinif: "p-pn-ekran", icerik: [el("div", { sinif: "p-pn-liste" }, [ic])] });
        k.querySelector(":scope > h2").appendChild(el("span", { sinif: "p-pn-sayi", metin: String(n) }));
        k.setAttribute("role", "listitem");
        var kapali = e.id in acik ? !acik[e.id] : !n || (o.kapali ? !!o.kapali(e) : false);
        Parca.katla(k, { kapali: kapali, degisince: function (a) { acik[e.id] = a; if (o.katlaninca) o.katlaninca(e, a); } });
        return k;
      }));
      kok.appendChild(ekranlar);
      if ((v.baslat || []).length) kok.appendChild(kart({ baslik: o.baslatBaslik || "", sinif: "p-pn-baslat", icerik: [panelIzgara({ ogeler: v.baslat.map(oge),
        etiket: o.baslatBaslik, islevsiz: o.islevsiz, secince: function (b) { if (o.baslatDokun) o.baslatDokun(b); } })] }));
    }
    kur(o);
    kok.guncelle = kur;
    return kok;
  }

  // ---- Widget kartı (Bilgisayar sayfası; 5. iş; TASARIM.md 7d) ----
  // Parca.widgetKart({ ad, simge, ana, alt, yuzde (0–100 | null), seviye (iyi, uyari, kotu), ogeler: [{ ad, resim }] })  → section.p-widget
  // Başlık (simge + ad), büyük değer, isteğe bağlı doluluk çubuğu (seviye rengiyle), alt satır, isteğe bağlı simge + ad listesi.
  // .guncelle({ … }) — sadece verilen alanlar değişir
  function widgetKart(o) {
    var anaB = el("b", { sinif: "p-widget-ana" }), altS = el("span", { sinif: "p-widget-alt" });
    var dolgu = el("i"), cubuk = el("span", { sinif: "p-widget-cubuk", "aria-hidden": "true" }, [dolgu]);
    var liste = el("ul", { sinif: "p-widget-liste" });
    var k = el("section", { sinif: "p-widget", "aria-label": o.ad }, [
      el("h4", { sinif: "p-widget-baslik" }, [o.simge ? simge(o.simge) : null, el("span", { metin: o.ad })]), anaB, cubuk, altS, liste]);
    var durum = {};
    k.guncelle = function (y) {
      durum = Object.assign({}, durum, y || {});
      anaB.textContent = durum.ana == null ? "—" : String(durum.ana);
      altS.textContent = durum.alt || ""; altS.hidden = !durum.alt;
      var var_ = typeof durum.yuzde === "number";
      cubuk.hidden = !var_; dolgu.style.width = var_ ? Math.max(0, Math.min(100, durum.yuzde)) + "%" : "0";
      k.className = "p-widget" + (durum.seviye ? " " + durum.seviye : "");
      var l = durum.ogeler || [];
      liste.hidden = !l.length; liste.textContent = "";
      l.forEach(function (p) { liste.appendChild(el("li", {}, [p.resim ? el("img", { src: p.resim, alt: "" }) : simge("izgara"), el("span", { metin: p.ad })])); });
    };
    k.guncelle(o);
    return k;
  }

  // ---- Panel düğmesindeki durum rozeti (TASARIM.md 7e) ----
  // Parca.tusRozet(yazi | [öğe], tur, nokta)  → span.tus-rozet · tur: yayinda, onizleme, kayit, kapali, acik, notr, bilgi
  // Düğmenin içindeki .tus-rozetler kutusuna konur (sol üst; birden çoksa yan yana). Anlam sadece durum renginden.
  function tusRozet(yazi, tur, nokta) {
    var r = el("span", { sinif: "tus-rozet" + (tur ? " " + tur : "") }, nokta ? [el("i")] : []);
    cocuklar(yazi).forEach(function (y) { if (y != null) r.appendChild(typeof y === "string" ? document.createTextNode(y) : y); });
    return r;
  }

  Object.assign(Parca, { tusRozet: tusRozet, medyaKontrol: medyaKontrol, gorevListesi: gorevListesi, gorevCubugu: gorevCubugu, bolunmusDugme: bolunmusDugme, dokunmatikPanel: dokunmatikPanel, pencerelerPanel: pencerelerPanel, widgetKart: widgetKart });
})();
