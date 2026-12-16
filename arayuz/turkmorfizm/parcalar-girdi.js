// Türkmorfizm · parcalar-girdi.js · Liste ve girdi parçaları: kart, kaydırma solması, ayrıntı gözü, açılır kart, liste satırı, açılır satır, anahtar, onay kutusu, bölmeli seçim, kaydırıcı, renk seçici, sayı seçici, ses kanalı, giriş alanı, rozet, program etiketi.
// Yükleme sırası: parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js → parcalar-panel.js → parcalar-duzen.js →
// parcalar-bilgisayar.js (BENIOKU.md "Başka programa takmak"). Ortak yardımcılar çekirdeğin iç kapısından (Parca._ic).
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var ic = Parca._ic, T = ic.T, cocuklar = ic.cocuklar, dugme = ic.dugme, ekle = ic.ekle, katmanIzleyiciler = ic.katmanIzleyiciler, simgeYap = ic.simgeYap, sonukYap = ic.sonukYap, tiklanir = ic.tiklanir, ustKatmanda = ic.ustKatmanda;

  // ---- Kart ----
  // Parca.kart({ baslik, icerik: [öğe], sinif })  → div.kart (başlık BÜYÜK HARF, ana renk)
  function kart(o) {
    var k = el("div", { sinif: "kart" + (o.sinif ? " " + o.sinif : "") });
    if (o.baslik) k.appendChild(el("h2", { metin: o.baslik }));
    return ekle(k, o.icerik);
  }

  // ---- Kaydırma solması ----
  // Parca.kaydirSolma(kap, { ust: yapışkan üst çubuk, alt: yapışkan alt çubuk })  → kap (kaydırılan öğe)
  // Kaydırılan içerik kenarda zemine (desenli sayfa zemini) doğru yumuşakça kaybolur; düz renkli bant yok (Z-11). Solma sadece o yönde
  // daha içerik varken görünür: aşağıda içerik olduğu böyle belli olur (Z-10). Yapışkan çubuk verilirse (ör. Kaydet çubuğu) çubuk tam
  // görünür, solma çubuğun kenarından başlar, çubuğun dışında kalan kenar boşluğunda içerik görünmez. Ölçüler (çubuk yeri, kaydırma
  // durumu) kendiliğinden izlenir: kaydırma, boyut ve içerik değişince. Görünüş CSS'te (bilesenler.css "Kaydırma solması", --solma).
  // Solma tek başına desenli koyu zeminde fark edilmiyordu (Z-18, kullanıcının ekranı 1360×540): aşağıda içerik varken alanın alt ortasında
  // küçük bir "aşağıda devamı var" oku da durur (fareli bilgisayarda; basınca bir ekran aşağı kayar). Ok alanın dışında, sayfada sabit
  // durur (alanın maskesi onu soldurmasın, alanın düzenine katılmasın); yeri alanın ölçüsünden izlenir. Ekran okuyucuya söylenmez
  // (içerik zaten okunur), sekmeyle gelinmez. Ok yazı örtmez (Z3-21): okun durduğu alt şeritte içerik maskeyle gizlenir (solma şeridin
  // üstünden başlar); alanın altı pencerenin dışındaysa şerit pencerenin altına kayar. Alan en üstteki katmanda değilse (önünde
  // pencere ya da yan panel açık) ok gizlenir.
  function kaydirSolma(k, o) {
    o = o || {};
    if (!k || k._solma) return k;
    k._solma = true; k.classList.add("p-kaydir");
    var bekle = false, sonA = [0, 0];
    var ok = dugme({ yazi: T("a.parcalar.asagidaDevamiVar"), simge: "asagi", sadeceSimge: true, tur: "kucuk", sinif: "p-kaydir-ok", tikla: function () {
      k.scrollBy({ top: Math.max(k.clientHeight * .8 - sonA[0] - sonA[1], k.clientHeight / 3), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    } });
    ok.tabIndex = -1; ok.setAttribute("aria-hidden", "true"); ok.hidden = true;
    document.body.appendChild(ok);
    // Yapışkan çubuğun kenara uzaklığı ve boyu; sadece yapışmışken (akıştayken çevresindeki içerik görünür kalmalı)
    function cubuk(b, altMi, r) {
      if (!b || !b.isConnected || !b.getClientRects().length) return [0, 0];
      var c = b.getBoundingClientRect(), pay = parseFloat(getComputedStyle(b)[altMi ? "bottom" : "top"]) || 0;
      var bos = altMi ? r.bottom - c.bottom : c.top - r.top;
      return Math.abs(bos - pay) > 2 ? [0, 0] : [Math.max(0, bos), c.height];
    }
    function olc() {
      bekle = false;
      if (!k.isConnected) { ok.hidden = true; return; }
      var r = k.getBoundingClientRect(), u = cubuk(o.ust, false, r), a = cubuk(o.alt, true, r), alt = Math.ceil(k.scrollTop + k.clientHeight) < k.scrollHeight - 1;
      k.classList.toggle("kaydir-ust", k.scrollTop > 1);
      k.classList.toggle("kaydir-alt", alt);
      // Ok: alan görünür, ekranın içinde ve en üstteki katmandayken; alt kenarı (ya da yapışkan alt çubuğun üstü) pencerenin altındaysa
      // pencerenin altına. Okun şeridi (alt kenardan uzaklığı ve boyu) maskeye gider: orada içerik görünmez.
      var gorunur = alt && r.width > 0 && r.height > 0 && r.top < innerHeight && !k.closest("[inert], [hidden]") && ustKatmanda(k);
      ok.hidden = !gorunur; sonA = a;
      var seritAlt = a[0] + a[1], seritBoy = 0;
      if (gorunur) {
        var okY = Math.min(r.bottom - seritAlt, innerHeight);
        yerlestir(ok, { "--ok-x": r.left + k.clientLeft + k.clientWidth / 2, "--ok-y": okY });
        var or = ok.getBoundingClientRect(); // şerit: okun altındaki pay + ok + üstünde aynı pay
        seritAlt = r.bottom - okY; seritBoy = Math.max(0, 2 * okY - or.top - or.bottom);
      }
      yerlestir(k, { "--kaydir-ust-bos": u[0], "--kaydir-ust-cubuk": u[1], "--kaydir-alt-bos": a[0], "--kaydir-alt-cubuk": a[1],
        "--kaydir-ok-alt": Math.max(seritAlt, a[0] + a[1]), "--kaydir-ok-boy": seritBoy });
    }
    function iste() { if (!bekle) { bekle = true; requestAnimationFrame(olc); } }
    k.addEventListener("scroll", iste, { passive: true });
    // Alanın kendisi kaymasa da yeri değişebilir (dıştaki alan kayar, yapışkan sütun): her kaydırmada ok yeniden yerleşir
    document.addEventListener("scroll", function (e) { if (e.target !== k) iste(); }, { passive: true, capture: true });
    window.addEventListener("resize", iste);
    katmanIzleyiciler.push(iste);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(iste); ro.observe(k);
      var izle = function () { [].forEach.call(k.children, function (c) { ro.observe(c); }); };
      izle();
      if (window.MutationObserver) new MutationObserver(function () { izle(); iste(); }).observe(k, { childList: true, subtree: true });
    }
    iste();
    return k;
  }

  // ---- Ayrıntı gözü (göster/gizle) ----
  // Parca.ayrinti({ icerik: [öğe], acik, degisince(acik) })  → { dugme: göz düğmesi, kutu: div.p-ayrinti }
  // Teknik ayrıntı bir adım geride (Z-8, karar 9.12: "tıklasın; görmek isterse görebilir"): kutu varsayılan gizli, göz düğmesi açar/kapatır.
  // Düğme ekran okuyucuya "Ayrıntıyı göster/gizle" der, açık/kapalı (aria-expanded) ve hangi kutuyu açtığını (aria-controls) söyler.
  var ayrintiSayac = 0;
  function ayrinti(o) {
    var kutu = ekle(el("div", { sinif: "p-ayrinti p-secilir", id: "p-ayrinti-" + (++ayrintiSayac) }), o.icerik);
    var b = dugme({ yazi: T("a.parcalar.ayrintiyiGoster"), simge: "goz", sadeceSimge: true, tur: "duz", sinif: "p-ayrinti-goz" });
    b.setAttribute("aria-controls", kutu.id);
    function ayarla(acik, kullanici) {
      kutu.hidden = !acik; b.setAttribute("aria-expanded", String(acik)); b.classList.toggle("acik-d", acik);
      var y = T(acik ? "a.parcalar.ayrintiyiGizle" : "a.parcalar.ayrintiyiGoster");
      b.setAttribute("aria-label", y); b.setAttribute("data-ipucu", y);
      b.replaceChild(simgeYap(acik ? "gozKapali" : "goz"), b.firstChild);
      if (kullanici && o.degisince) o.degisince(acik);
    }
    b.addEventListener("click", function () { ayarla(kutu.hidden, true); });
    ayarla(!!o.acik, false);
    return { dugme: b, kutu: kutu };
  }

  // ---- Açılır kart (katlanır) ----
  // Parca.katla(kart, { kapali, degisince(acik) })  → kartın başlığının (h2) sağına ok düğmesi (button.p-katla) koyar.
  // Açıp kapatan yer SADECE ok (karar 9.12): başlığa ya da boşluğa basınca kart değişmez. Ok en az dokunma hedefi boyunda (--dokun),
  // klavyeyle (Tab + Enter/Boşluk) gelinir; ekran okuyucu başlığın adını okur (aria-labelledby, dil değişince de güncel) ve açık/kapalı söyler.
  // Kapalı kart: .kart.katli (başlıktan başka her şey gizli). k.katlaAyarla(acik) dışarıdan açar/kapatır (degisince çağrılmaz).
  var katlaSayac = 0;
  function katla(k, o) {
    o = o || {};
    var h = k.querySelector(":scope > h2"); if (!h || k.katlaAyarla) return k;
    if (!h.id) h.id = "p-katla-" + (++katlaSayac);
    var b = el("button", { type: "button", sinif: "p-katla", "aria-labelledby": h.id }, [simge("sayfa")]);
    function ayarla(acik, kullanici) {
      k.classList.toggle("katli", !acik); b.setAttribute("aria-expanded", String(acik));
      if (kullanici && o.degisince) o.degisince(acik);
    }
    b.addEventListener("click", function () { ayarla(k.classList.contains("katli"), true); });
    h.classList.add("p-katla-bas"); h.appendChild(b);
    ayarla(!o.kapali, false);
    k.katlaAyarla = function (acik) { ayarla(!!acik, false); };
    return k;
  }

  // ---- Liste satırı ----
  // Parca.satir({ simge: "ad"|svg, renk: "#..." (veri: kullanıcının rengi), resim: url, resimTam (1.32.0: resim kutuyu doldurur, ör. hesap
  //   resmi; yüklenemezse simge), on: öğe (soldaki kutu yerine), ad, alt: yazı | öğe,
  //   sag: öğe|[öğe] (sağdaki düğmeler/rozet), tikla, secili, soluk, tekSira, sinif })  → div.p-satir
  // tekSira (Z7 H): düğmeler alt satıra inmez; ad kısalır (…), dar satırda sol kutu ve program etiketi gizlenir (ada yer açılır).
  // Sol kutu verilmezse iki sütun (ad + sağ). tikla verilirse satır klavyeyle de seçilir (içindeki düğmeler kendi işini yapar).
  // Dar satır (Z3-29): ad + sağdaki düğmeler sığmıyorsa (ad --satir-ad-en-dar'ın altına inecekse) düğmeler alt satıra geçer.
  // Karar satırın kendi genişliğinden (kipten bağımsız, salınmaz); sağın doğal genişliği dar kipe geçmeden ölçülür.
  // Sınıf değişimi bir sonraki kareye ertelenir: gözcü kendi karesinde düzeni değiştirirse tarayıcı "ResizeObserver loop" hatası verir
  // Yeni satır, konduğu işin hemen sonunda (ekrana çizilmeden) bir kez ölçülür: yeniden çizilen liste bir kare geniş görünüp sonra dar
  // hale geçmesin, sayfa oynayıp tıklama yandaki düğmeye düşmesin (15.12). Sonradan konan ya da genişliği değişen satır gözcüden gelir.
  var satirYeni = null;
  function satirYeniBekle(s) {
    if (satirYeni) return satirYeni.push(s);
    satirYeni = [s];
    Promise.resolve().then(function () { var b = satirYeni; satirYeni = null; satirlariAyarla(b); });
  }
  // Önce hepsi ölçülür, sonra sınıflar değişir (uzun listede her satır için yeniden yerleşim hesaplanmasın)
  function satirlariAyarla(l) { l.map(satirDarOlc).forEach(function (f) { if (f) f(); }); }
  var satirBekleyen = [], satirKare = 0;
  var satirGozcu = window.ResizeObserver ? new ResizeObserver(function (l) {
    l.forEach(function (g) { if (satirBekleyen.indexOf(g.target) < 0) satirBekleyen.push(g.target); });
    if (!satirKare) satirKare = requestAnimationFrame(function () { satirKare = 0; var b = satirBekleyen; satirBekleyen = []; satirlariAyarla(b); });
  }) : null;
  function satirDarOlc(s) { // sınıf değişecekse değiştiren işlevi döner
    if (!s.isConnected || !s.clientWidth) return null;
    var darSinif = s.classList.contains("p-satir-tek") ? "p-satir-kisik" : "p-satir-dar";
    var cs = getComputedStyle(s), bos = parseFloat(cs.columnGap) || 0, dar = s.classList.contains(darSinif);
    if (!dar || s._sagEn == null) { s._sagEn = s._sag.getBoundingClientRect().width; s._onEn = s._on ? s._on.getBoundingClientRect().width : 0; }
    var on = s._on ? s._onEn + bos : 0; // gizlenen sol kutu (tek sıra) da hesaba girer: salınmaz
    var en = s.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var gerek = on + (parseFloat(cs.getPropertyValue("--satir-ad-en-dar")) || 0) + bos + s._sagEn;
    return (en < gerek) !== dar ? function () { s.classList.toggle(darSinif, en < gerek); } : null;
  }
  function satir(o) {
    var on = o.on || null;
    if (!on && (o.simge || o.renk || o.resim)) {
      on = el("i", { sinif: "p-satir-on" + (o.renk ? " renkli" : "") + (o.resim && o.resimTam ? " resim-tam" : "") });
      if (o.renk) { on.style.background = o.renk; on.style.color = typeof parlakMi === "function" && parlakMi(o.renk) ? "var(--ustune-koyu)" : "var(--ustune-acik)"; }
      if (o.resim) {
        var rs = el("img", { src: o.resim, alt: "" }); on.appendChild(rs);
        if (o.simge) rs.addEventListener("error", function () { on.classList.remove("resim-tam"); on.replaceChild(simgeYap(o.simge), rs); }, { once: true });
      } else if (o.simge) on.appendChild(simgeYap(o.simge));
    }
    var s = el("div", { sinif: "p-satir" + (on ? "" : " p-satir-yalin") + (o.on ? " p-satir-serbest" : "") + (o.secili ? " secili" : "") + (o.soluk ? " soluk" : "") + (o.tekSira ? " p-satir-tek" : "") + (o.sinif ? " " + o.sinif : "") });
    if (on) s.appendChild(on);
    // alt: yazı ya da öğe (ör. program çipleri); öğe olduğu gibi adın altına girer
    var alt = o.alt == null || o.alt === "" ? null : o.alt instanceof Node ? o.alt : el("div", { sinif: "bilgi", metin: o.alt });
    s.appendChild(el("div", { sinif: "p-satir-ad" }, [el("b", { metin: o.ad }), alt]));
    var sag = cocuklar(o.sag).filter(Boolean);
    if (sag.length) {
      s._sag = s.appendChild(sag.length === 1 ? sag[0] : ekle(el("div", { sinif: "satir p-satir-sag" }), sag));
      s._sag.classList.add("p-satir-son"); s._on = on;
      if (satirGozcu) { satirGozcu.observe(s); satirYeniBekle(s); }
    }
    if (o.tikla) tiklanir(s, o.tikla);
    if (o.secili) s.setAttribute("aria-current", "true");
    return s;
  }

  // ---- Açılır satır ----
  // Parca.acilir({ ...Parca.satir seçenekleri (simge, renk, resim, on, ad, alt, sag, sinif), acik, icerik: [öğe] | function () { return [öğe]; },
  //   degisince(acik) })  → div.p-acilir (a.acAyarla(acik) dışarıdan açar/kapatır)
  // Başlık bir liste satırıdır; satıra (içindeki düğme/anahtar dışında) basınca alttaki içerik açılır/kapanır, sağda ok döner.
  // icerik işlev verilirse ilk açılışta bir kez üretilir (uzun listeler kapalıyken çizilmez). icerik yoksa (boş grup) açılmaz, ok yeri boş kalır (hizalı).
  // a.bas başlık satırı (ör. soluk yapmak için).
  function acilir(o) {
    var a = el("div", { sinif: "p-acilir" + (o.acik ? " acik" : "") + (o.sinif ? " " + o.sinif : "") });
    var ic = el("div", { sinif: "p-acilir-ic" }), dolu = false, acik = !!o.acik;
    var ok = el("i", { sinif: "p-acilir-ok", "aria-hidden": "true" }, [simge("sayfa")]); // tek açılır ok: katlama okuyla aynı (1.28.1)
    var bosMu = o.icerik == null; if (bosMu) { ok.classList.add("bos"); acik = false; }
    var bas = satir({ simge: o.simge, renk: o.renk, resim: o.resim, on: o.on, ad: o.ad, alt: o.alt, soluk: o.soluk, sag: ekle(el("div", { sinif: "satir p-satir-sag p-acilir-sag" }), cocuklar(o.sag).concat([ok])), sinif: "p-acilir-bas",
      tikla: bosMu ? null : function () { ayarla(!acik, true); } });
    function doldur() { if (dolu) return; dolu = true; ekle(ic, typeof o.icerik === "function" ? o.icerik() : o.icerik); }
    function ayarla(d, kullanici) {
      if (bosMu) { ic.hidden = true; return; }
      acik = !!d; if (acik) doldur();
      a.classList.toggle("acik", acik); ic.hidden = !acik; bas.setAttribute("aria-expanded", String(acik));
      if (kullanici && o.degisince) o.degisince(acik);
    }
    a.appendChild(bas); a.appendChild(ic); ayarla(acik, false);
    a.acAyarla = function (d) { ayarla(d, false); }; a.bas = bas;
    return a;
  }

  // ---- Açılır özet (<details>/<summary>) ----
  // Parca.ozetOku(kok) → kok içindeki ve sonradan eklenen her details > summary'nin sağına tek açılır oku (Parca.acilir ile aynı
  // çizim, .p-acilir-ok) koyar; tarayıcının üçgeni ve yazı oku yok (karar 14.12: "oklar global olsun"). Açık/kapalı hâli details'in
  // kendisi tutar (open, toggle olayı): çağıranın hatırlama düzeni değişmez. Özetin yazısı sonradan değişirse (dil, sayı) ok geri
  // konur. Programda bir kez çağrılır (yongastream: ortak.js, body). Bekçi: tıklama "KS-1" (ok sayımı).
  function ozetOku(kok) {
    if (!kok || kok.dataset.ozetIzli) return; kok.dataset.ozetIzli = "1";
    function okla(s) {
      s.classList.add("p-ozet");
      if (!s.querySelector(":scope > .p-acilir-ok")) s.appendChild(el("i", { sinif: "p-acilir-ok", "aria-hidden": "true" }, [simge("sayfa")]));
    }
    function tara(x) {
      if (x.nodeType !== 1) return;
      if (x.matches("details > summary")) okla(x);
      x.querySelectorAll("details > summary").forEach(okla);
    }
    new MutationObserver(function (l) {
      l.forEach(function (m) {
        var s = m.target.nodeType === 1 ? m.target.closest("details > summary") : null; if (s) okla(s);
        m.addedNodes.forEach(tara);
      });
    }).observe(kok, { childList: true, subtree: true });
    tara(kok);
  }

  // ---- Anahtar (aç/kapa) ve onay kutusu ----
  // Parca.anahtar({ yazi, acik, degisince(acik), devreDisi, etiket })  → label.onay (label.girdi = input)
  // Parca.onayKutusu({ yazi, isaretli, degisince(isaretli), devreDisi, etiket })  → label.onay
  // Yazı bir öğe de olabilir (ör. etiket rozeti + yazı için dizi).
  function kutucuk(o, anahtarMi) {
    var g = el("input", { type: "checkbox", sinif: anahtarMi ? "anahtar" : "", role: anahtarMi ? "switch" : null, "aria-label": o.etiket || null, disabled: !!o.devreDisi });
    g.checked = !!(anahtarMi ? o.acik : o.isaretli);
    if (o.degisince) g.addEventListener("change", function () { o.degisince(g.checked, g); });
    var l = el("label", { sinif: "onay" + (o.sinif ? " " + o.sinif : "") }, [g]);
    cocuklar(o.yazi).forEach(function (y) { if (y != null) l.appendChild(typeof y === "string" ? document.createTextNode(" " + y) : y); });
    l.girdi = g;
    return l;
  }
  function anahtar(o) { return kutucuk(o, true); }
  function onayKutusu(o) { return kutucuk(o, false); }

  // ---- Bölmeli seçim (segment) ----
  // Parca.secim({ secenekler: [[deger, yazi], ...], deger, degisince(deger), etiket })  → div.segment
  // Ok tuşlarıyla gezilir. s.degerAyarla(d) dışarıdan seçer (degisince çağrılmaz).
  function secim(o) {
    var s = el("div", { sinif: "segment" + (o.sinif ? " " + o.sinif : ""), role: "radiogroup", "aria-label": o.etiket || null });
    var dugmeler = [];
    function ayarla(d) {
      dugmeler.forEach(function (b) { var se = b.dataset.deger === String(d); b.classList.toggle("secili", se); b.setAttribute("aria-checked", String(se)); b.tabIndex = se ? 0 : -1; });
    }
    o.secenekler.forEach(function (x) {
      var b = el("button", { type: "button", role: "radio", "data-deger": String(x[0]), metin: x[1], onclick: function () { ayarla(x[0]); if (o.degisince) o.degisince(x[0]); } });
      b.addEventListener("keydown", function (e) {
        var i = dugmeler.indexOf(b), y = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!y) return; e.preventDefault();
        var n = dugmeler[(i + y + dugmeler.length) % dugmeler.length]; n.focus(); n.click();
      });
      dugmeler.push(b); s.appendChild(b);
    });
    ayarla(o.deger != null ? o.deger : o.secenekler[0][0]);
    if (!s.querySelector("[tabindex='0']") && dugmeler[0]) dugmeler[0].tabIndex = 0;
    s.degerAyarla = ayarla;
    return s;
  }

  // ---- Kaydırıcı ----
  // Parca.kaydirici({ etiket, min, max, adim, deger, yazi(v) → "12 px", degisince(v), canli (true: sürüklerken de) })
  //   → label.alan (kaydirici.girdi = input)
  function kaydirici(o) {
    var g = el("input", { type: "range", min: String(o.min), max: String(o.max), step: String(o.adim || 1), value: String(o.deger), "aria-label": o.etiket || null });
    var yaz = function (v) { return o.yazi ? o.yazi(+v) : String(v); };
    var cikti = el("output", { sinif: "p-kaydirici-deger", metin: yaz(o.deger) });
    g.addEventListener("input", function () { cikti.textContent = yaz(g.value); if (o.canli !== false && o.degisince) o.degisince(+g.value); });
    if (o.canli === false && o.degisince) g.addEventListener("change", function () { o.degisince(+g.value); });
    var l = el("label", { sinif: "alan p-kaydirici" }, [o.etiket ? el("span", { metin: o.etiket }) : null, el("div", { sinif: "satir" }, [g, cikti])]);
    l.girdi = g;
    return l;
  }

  // ---- Renk seçici (hazır renk daireleri + "Kendi rengin") ----
  // Parca.renkSecici({ renkler: ["#…"], deger, degisince(renk), etiket, ozel (true: sonda renk paleti), anlik (true: paletten sürüklerken de;
  //   false: palet kapanınca bir kez), sinif })  → div.renkler
  //   (r.degerAyarla(renk) dışarıdan seçer). Renkler kullanıcının içeriğidir (veri); seçili daire halkalı. Hazır listede olmayan değer
  //   "Kendi rengin" dairesinde görünür. Oklarla gezilir (radyo grubu gibi).
  //   adlar: { "<renk>": "Adaçayı", … } (renk küçük harfle) verilirse köşeli renk kartları olur (adı kartın içinde; Türkmorfizm tema rengi seçicisi).
  //   gruplar: [10] → 10. renkten itibaren yeni grup (yeni satırdan başlar; ör. pasteller / güçlüler).
  // Tek renk paleti (P3, karar 8.12): bütün renk seçiciler yerinde aynı paleti açar: pasteller · güçlüler · nötrler (ak, kara) · kendi rengin.
  // Değerler tasarim.css --y-tema-* ile aynı; adlar parça yazısı (a.parcalar.renk.<ad>). renkler verilmezse renkSecici bunu kullanır.
  var PALET = {
    renkler: ["#9cc5ac", "#7fc8c4", "#8fb3de", "#efa08c", "#d9a3a8", "#e0868f", "#b7a6da", "#c5d394", "#a6d28c", "#e8c474", // tasarim-istisna: veri (pasteller)
      "#5366c1", "#2071a9", "#1e7b5a", "#cd2b37", "#a3592a", "#91613e", "#646d77", "#9e4f97"], // tasarim-istisna: veri (güçlüler)
    adlar: ["adacayi", "turkuaz", "cini", "mercan", "gulkurusu", "lal", "lavanta", "ihlamur", "fistiki", "ayva",
      "civit", "semerkant", "halic", "kokboya", "bakir", "ceviz", "kursun", "patlican"],
    notr: ["#ffffff", "#000000"], notrAdlar: ["ak", "kara"], // tasarim-istisna: veri (nötrler)
    // Hazır düğmelerin koyu zeminleri (Z7 I): Kütüphane'den eklenen düğmenin ilk rengi (veri; kullanıcı sonra paletten değiştirir). Seçicide yok
    koyular: ["#1d2430", "#2b3a55", "#1b2230", "#1b2a22", "#2f5d3a", "#3a2f26", "#2a2418", "#3d2f6b", "#7a3b2e", "#262626"], // tasarim-istisna: veri (hazır düğme zeminleri)
    koyuAdlar: ["gece", "lacivert", "gece-mavisi", "orman", "cam", "toprak", "kahve", "menekse", "kiremit", "kul"],
    // Yayın ekranlarının hazır tasarımı (Z7 I): bant/liste zemini, sayaç zemini, "burayı kes" işareti (veri; kullanıcı değiştirir). Seçicide yok
    ekran: ["#101418", "#3f74a8", "#ff00aa"], // tasarim-istisna: veri (yayın ekranı varsayılanları)
    ekranAdlar: ["is", "sayac-mavisi", "kes-pembesi"]
  };
  // Parca.palet.renk("lal") → paletteki renk (ak/kara, hazır düğme koyuları ve yayın ekranı varsayılanları dahil): hazır düğme/grup/sayfa renkleri hex yazmaz, paletten ad ile alır
  PALET.renk = function (ad) {
    var takim = [[PALET.adlar, PALET.renkler], [PALET.notrAdlar, PALET.notr], [PALET.koyuAdlar, PALET.koyular], [PALET.ekranAdlar, PALET.ekran]];
    for (var t = 0; t < takim.length; t++) { var i = takim[t][0].indexOf(ad); if (i >= 0) return takim[t][1][i]; }
    return PALET.renkler[16]; };
  function paletAdlari() {
    var a = {}; PALET.renkler.concat(PALET.notr).forEach(function (r, i) { a[r] = T("a.parcalar.renk." + PALET.adlar.concat(PALET.notrAdlar)[i]); }); return a;
  }
  // Parca.renkSecici({ deger, etiket, notr (true; tema rengi gibi yerde false), ozel, anlik, degisince })  → tek palet;
  // eski kullanım { renkler, adlar, gruplar } sadece motor dışı özel liste için (ekranlarda kullanılmaz)
  function renkSecici(o) {
    if (!o.renkler) {
      var n = o.notr !== false;
      o = Object.assign({}, o, { renkler: PALET.renkler.concat(n ? PALET.notr : []), adlar: paletAdlari(), gruplar: n ? [10, 18] : [10], paletMi: true });
    }
    var kap = el("div", { sinif: "renkler" + (o.adlar ? " adli" : "") + (o.sinif ? " " + o.sinif : ""), role: "radiogroup", "aria-label": o.etiket || T("a.ayarMenusu.renk") });
    var hazir = (o.renkler || []).map(function (r) { return String(r).toLowerCase(); });
    var daireler = [], ozelD = null, girdi = null;
    function ayarla(d) {
      var k = String(d || "").toLowerCase(), hazirMi = hazir.indexOf(k) >= 0;
      daireler.forEach(function (b) { var se = b.dataset.renk === k; b.classList.toggle("secili", se); b.setAttribute("aria-checked", String(se)); b.tabIndex = se ? 0 : -1; });
      if (ozelD) {
        var ozelMi = !!d && !hazirMi;
        ozelD.classList.toggle("secili", ozelMi); ozelD.style.background = ozelMi ? d : "";
        if (ozelMi && /^#[0-9a-f]{6}$/i.test(d)) girdi.value = d;
      }
      if (!kap.querySelector("[tabindex='0']") && daireler[0]) daireler[0].tabIndex = 0;
    }
    (o.renkler || []).forEach(function (r, ri) {
      if (o.gruplar && o.gruplar.indexOf(ri) >= 0) kap.appendChild(el("i", { sinif: "renk-grup-ayirici", "aria-hidden": "true" }));
      var ad = o.adlar && o.adlar[String(r).toLowerCase()];
      var b = el("button", { type: "button", role: "radio", "data-renk": String(r).toLowerCase(), "aria-label": ad || (o.etiket ? o.etiket + " " : T("a.parcalar.renk")) + r,
        onclick: function () { ayarla(r); if (o.degisince) o.degisince(r); } }, ad ? [el("span", { sinif: "renk-ad", metin: ad })] : []);
      if (ad && typeof parlakMi === "function" && !parlakMi(r)) b.classList.add("koyu-renk");
      b.style.background = r; // renk kullanıcının içeriği (veri)
      b.addEventListener("keydown", function (e) {
        var i = daireler.indexOf(b), y = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!y) return; e.preventDefault(); var n = daireler[(i + y + daireler.length) % daireler.length]; n.focus(); n.click();
      });
      daireler.push(b); kap.appendChild(b);
    });
    if (o.ozel !== false) {
      girdi = el("input", { type: "color", value: "#53fc18", "aria-label": T("a.parcalar.kendiRenginiSec") }); // tasarim-istisna: veri (renk paletinin ilk değeri)
      girdi.addEventListener("input", function () { ayarla(girdi.value); if (o.anlik !== false && o.degisince) o.degisince(girdi.value); });
      if (o.anlik === false) girdi.addEventListener("change", function () { if (o.degisince) o.degisince(girdi.value); });
      ozelD = el("label", { sinif: "ozel-renk", title: T("a.parcalar.kendiRengin") }, [girdi]);
      if (o.paletMi) kap.appendChild(el("i", { sinif: "renk-grup-ayirici", "aria-hidden": "true" })); // kendi rengin ayrı, en sonda
      kap.appendChild(ozelD);
    }
    ayarla(o.deger);
    kap.degerAyarla = ayarla;
    return kap;
  }

  // ---- Sayı seçici (− değer +) ----
  // Parca.sayiSecici({ etiket, deger, min, max, adim (1), yazi(v) → "4 sütun", degisince(v), enCokSebep: max bir engelden geliyorsa
  //   "+" sönük kalır ve basınca bu sebebi söyler })  → div.alan (s.deger(), s.degerAyarla(v))
  // Küçük tam sayılar için (sütun sayısı, boşluk); geniş aralıkta Parca.kaydirici. Sınırda ilgili düğme devre dışı.
  function sayiSecici(o) {
    var adim = o.adim || 1, v = +o.deger;
    var yaz = function (x) { return o.yazi ? o.yazi(x) : String(x); };
    var cikti = el("output", { "aria-live": "polite", metin: yaz(v) });
    var eksi = dugme({ yazi: T("a.parcalar.azaltEtiket", { ad: o.etiket || T("a.parcalar.deger") }), simge: "eksi", sadeceSimge: true, tikla: function () { kur(v - adim, true); } });
    var arti = dugme({ yazi: T("a.parcalar.artirEtiket", { ad: o.etiket || T("a.parcalar.deger") }), simge: "arti", sadeceSimge: true, tikla: function () { kur(v + adim, true); } });
    function kur(x, kullanici) {
      v = Math.max(o.min, Math.min(o.max, x)); cikti.textContent = yaz(v);
      eksi.disabled = v <= o.min;
      // enCokSebep: üst sınır bir engelden geliyorsa (ör. yandaki kare dolu) "+" sönük ama basınca sebebini söyler (Z3-41)
      sonukYap(arti, v >= o.max && o.enCokSebep ? o.enCokSebep : ""); if (!(v >= o.max && o.enCokSebep)) arti.disabled = v >= o.max;
      if (kullanici && o.degisince) o.degisince(v);
    }
    var s = el("div", { sinif: "alan p-sayi", role: "group", "aria-label": o.etiket || null }, [o.etiket ? el("span", { metin: o.etiket }) : null, el("div", { sinif: "p-sayi-ic" }, [eksi, cikti, arti])]);
    kur(v, false);
    s.deger = function () { return v; }; s.degerAyarla = function (x) { kur(x, false); };
    return s;
  }

  // ---- Ses kanalı (mikser satırı) ----
  // Parca.sesKanali({ ad, alt, simge, db (OBS seviyesi, dB), sessiz, kilitli (dokunulmaz), degisince(db) (sürüklerken seyrek, bırakınca son
  //   değer), sessizDegis(sessiz), sag: öğe|[öğe] (sessiz düğmesinden önce) })  → div.p-kanal
  //   k.guncelle({ ad, alt, db, sessiz, kilitli }) (sürüklerken kaydırıcı yerinden oynamaz) · k.seviyeAyarla(tepeDb) (-60…0; canlı çubuk)
  // Kaydırıcı OBS'in kendi sürgüsü gibi küpsel: konum v (0…1) → 60·log10(v) dB; en solda tamamen kısık (-100 dB).
  // Durum bir satırda: üstte simge + ad + dB + düğmeler, altta canlı seviye çubuğu ve kaydırıcı. Sessizken çubuk ve ad soluk, düğme kırmızı.
  // İsteğe bağlı: aralik: [en, enCok] (dB; doğrusal kaydırıcı, canlı çubuk yok; ör. Voicemeeter -60…+12) · yollar: [[ad, acik]] ve
  //   yolDegis(ad, acik): kaydırıcının altında aç/kapa düğme sırası (ör. A1 A2 B1); k.guncelle({ yollar }) ile yenilenir.
  function sesKanali(o) {
    var ar = Array.isArray(o.aralik) ? o.aralik : null;
    var dbYazi = function (db) { return !ar && db <= -100 ? T("a.parcalar.db") : Dil.sayi(db, 1) + " dB"; };
    var konum = ar ? function (db) { return Math.round(1000 * Math.max(0, Math.min(1, (db - ar[0]) / (ar[1] - ar[0])))); }
      : function (db) { return db <= -100 ? 0 : Math.round(1000 * Math.min(1, Math.pow(10, db / 60))); };
    var dbYap = ar ? function (v) { return Math.round((ar[0] + (v / 1000) * (ar[1] - ar[0])) * 10) / 10; }
      : function (v) { return v <= 0 ? -100 : Math.max(-100, Math.round(600 * Math.log10(v / 1000)) / 10); };
    var g = el("input", { type: "range", min: "0", max: "1000", step: "1", sinif: "p-kanal-kaydirici" });
    var cikti = el("output", { sinif: "p-kanal-db" });
    var ortu = el("i", { sinif: "p-kanal-ortu" });
    var olcer = el("div", { sinif: "p-kanal-olcer", "aria-hidden": "true" }, [ortu]);
    var sesD = el("button", { type: "button", sinif: "dugme simgeli p-kanal-sessiz" });
    var on = el("i", { sinif: "p-satir-on" }, [simgeYap(o.simge || "ses")]);
    var adB = el("b"), altD = el("div", { sinif: "bilgi" });
    var bas = el("div", { sinif: "p-kanal-bas" }, [on, el("div", { sinif: "p-satir-ad" }, [adB, altD]), cikti]);
    cocuklar(o.sag).filter(Boolean).forEach(function (x) { bas.appendChild(x); });
    bas.appendChild(sesD);
    var yolSira = el("div", { sinif: "p-kanal-yollar" }), yolDugmeleri = {};
    var k = el("div", { sinif: "p-kanal" }, ar ? [bas, g, yolSira] : [bas, olcer, g, yolSira]);
    var durum = {}, surukle = false, sonGonder = 0, bekleyenZ = null, birakZ = null;
    function gonder(son) {
      if (!o.degisince) return;
      clearTimeout(bekleyenZ);
      var simdi = Date.now();
      if (son || simdi - sonGonder >= 60) { sonGonder = simdi; o.degisince(dbYap(+g.value)); }
      else bekleyenZ = setTimeout(function () { gonder(true); }, 60 - (simdi - sonGonder));
    }
    g.addEventListener("input", function () { surukle = true; clearTimeout(birakZ); cikti.textContent = dbYazi(dbYap(+g.value)); gonder(false); });
    g.addEventListener("change", function () {
      gonder(true);
      // OBS'ten dönen değer gelene kadar kaydırıcı yerinde kalsın; sonra son bilinen değere oturur
      clearTimeout(birakZ); birakZ = setTimeout(function () { surukle = false; k.guncelle({}); }, 600);
    });
    sesD.addEventListener("click", function () { if (o.sessizDegis && !durum.kilitli) o.sessizDegis(!durum.sessiz); });
    k.guncelle = function (y) {
      Object.keys(y || {}).forEach(function (a) { durum[a] = y[a]; });
      adB.textContent = durum.ad || ""; altD.textContent = durum.alt || ""; altD.hidden = !durum.alt;
      var sessiz = !!durum.sessiz;
      k.classList.toggle("sessiz", sessiz);
      sesD.textContent = ""; sesD.appendChild(simge(sessiz ? "sessiz" : "ses"));
      sesD.setAttribute("aria-pressed", String(sessiz));
      sesD.setAttribute("aria-label", (durum.ad || "") + " · " + (sessiz ? T("a.parcalar.sesiAcKucuk") : T("a.parcalar.sessizeAlKucuk")));
      sesD.title = sessiz ? T("a.otomasyon.sesiAc") : T("a.parcalar.sessizeAl");
      g.disabled = sesD.disabled = !!durum.kilitli;
      g.setAttribute("aria-label", durum.ad || "");
      if (!surukle && typeof durum.db === "number") { g.value = String(konum(durum.db)); cikti.textContent = dbYazi(durum.db); }
      g.setAttribute("aria-valuetext", cikti.textContent);
      yolSira.hidden = !(durum.yollar || []).length;
      (durum.yollar || []).forEach(function (y) {
        var d = yolDugmeleri[y[0]];
        if (!d) {
          d = yolDugmeleri[y[0]] = el("button", { type: "button", sinif: "dugme p-kanal-yol", metin: y[0] });
          d.addEventListener("click", function () { if (o.yolDegis && !durum.kilitli) o.yolDegis(y[0], d.getAttribute("aria-pressed") !== "true"); });
          yolSira.appendChild(d);
        }
        d.setAttribute("aria-pressed", String(!!y[1]));
        d.setAttribute("aria-label", (durum.ad || "") + " → " + y[0]);
        d.disabled = !!durum.kilitli;
      });
    };
    k.seviyeAyarla = function (tepe) {
      var p = Math.max(0, Math.min(1, ((typeof tepe === "number" ? tepe : -60) + 60) / 60));
      ortu.style.transform = "scaleX(" + (1 - p).toFixed(3) + ")";
    };
    k.guncelle({ ad: o.ad, alt: o.alt, db: o.db, sessiz: o.sessiz, kilitli: o.kilitli, yollar: o.yollar || [] });
    k.seviyeAyarla(-60);
    return k;
  }

  // ---- Giriş alanı ----
  // Parca.alan({ etiket, tur ("text"; "cokSatir" → textarea, satir: 3), deger, yerTutucu, enFazla, secenekler: [[deger, yazi] | { grup, secenekler }] (seçim kutusu olur), girdi: öğe (hazır
  //   alan), degisince(deger), hata })  → label.alan (a.girdi; a.hataGoster("mesaj") / a.hataGoster(null); a.uyar("mesaj"): işaretle + odakla)
  //   Seçeneğin üçüncü öğesi resim işleviyse ([deger, yazi, function () { return svg/öğe ya da null; }]; ör. dilin bayrağı) yerel seçim kutusu
  //   resim gösteremediği için kutu simgeli seçime döner: aynı görünüşte düğme, basınca ortada seçim penceresi (Parca.pencere; DA 14.12:
  //   kutunun kenarında açılan liste "yetim" duruyordu): seçenekler alt alta, resmiyle, seçili olan ana renkte; seçince kapanır ve "change"
  //   gelir (select gibi; a.girdi.value okunur/yazılır), Vazgeç / Esc / dışarı basış değiştirmeden kapatır. Resmi olmayan seçenekte
  //   resmin yeri boş kalır (yazılar hizalı).
  function simgeliSecim(o) {
    var liste = o.secenekler.filter(function (x) { return Array.isArray(x); }), deger = o.deger != null ? String(o.deger) : String(liste[0] ? liste[0][0] : "");
    var resim = function (x) { var r = typeof x[2] === "function" ? x[2]() : null; return r || el("span", { sinif: "p-secim-resim-bos", "aria-hidden": "true" }); };
    var g = el("button", { type: "button", sinif: "p-simgeli-secim", "aria-haspopup": "menu" }); // parca-istisna: seçim kutusunun resimli hâli
    function ciz() {
      var x = liste.filter(function (y) { return String(y[0]) === deger; })[0];
      while (g.firstChild) g.removeChild(g.firstChild);
      if (x) { g.appendChild(resim(x)); g.appendChild(el("span", { metin: x[1] })); }
    }
    Object.defineProperty(g, "value", { get: function () { return deger; }, set: function (v) { deger = String(v); ciz(); } });
    g.addEventListener("click", function (e) {
      e.preventDefault();
      var perde = null, secili = null;
      var satirlar = liste.map(function (x) {
        var s = String(x[0]) === deger;
        var b = Parca.dugme({ yazi: x[1], tur: s ? "ana" : null, sinif: "simgeli", tikla: function () {
          var eski = deger; perde.kapat(); g.value = x[0]; g.focus(); if (eski !== deger) g.dispatchEvent(new Event("change", { bubbles: true }));
        } });
        b.textContent = ""; b.appendChild(resim(x)); b.appendChild(el("span", { sinif: "dugme-yazi", metin: x[1] }));
        if (s) { b.setAttribute("aria-current", "true"); secili = b; }
        return b;
      });
      perde = Parca.pencere({ baslik: o.etiket, sinif: "p-secim-pencere", dikey: true, kapaninca: function () { g.focus(); },
        dugmeler: satirlar.concat([{ yazi: T("a.ayarMenusu.vazgec"), tur: "duz", tikla: function () { g.focus(); } }]), odak: secili || undefined });
    });
    ciz();
    return g;
  }
  function alan(o) { // golge-istisna: Parca.alan; programın eski alan() sarmalayıcısından ayrı
    var g = o.girdi;
    if (!g && o.secenekler && o.secenekler.some(function (x) { return Array.isArray(x) && typeof x[2] === "function"; })) g = simgeliSecim(o);
    else if (!g && o.secenekler) {
      g = el("select", {});
      // Seçenek [deger, yazi] ya da grup { grup: "Başlık", secenekler: [[deger, yazi]] } (uzun listeler başlıklar altında; boş grup çizilmez)
      o.secenekler.forEach(function (x) {
        if (x && !Array.isArray(x) && x.grup) {
          if (!x.secenekler.length) return;
          var og = el("optgroup", { label: x.grup });
          x.secenekler.forEach(function (y) { og.appendChild(el("option", { value: String(y[0]), metin: y[1] })); });
          g.appendChild(og);
        } else g.appendChild(el("option", { value: String(x[0]), metin: x[1] }));
      });
      if (o.deger != null) g.value = String(o.deger);
    } else if (!g && o.tur === "cokSatir") {
      g = el("textarea", { rows: String(o.satir || 3), placeholder: o.yerTutucu || null, maxlength: o.enFazla ? String(o.enFazla) : null });
      g.value = o.deger != null ? String(o.deger) : "";
    } else if (!g) {
      g = el("input", { type: o.tur || "text", placeholder: o.yerTutucu || null, maxlength: o.enFazla ? String(o.enFazla) : null });
      g.value = o.deger != null ? String(o.deger) : "";
    }
    if (o.degisince) g.addEventListener(g.tagName === "SELECT" || g.classList.contains("p-simgeli-secim") ? "change" : "input", function () { o.degisince(g.value); });
    var hataId = "p-hata-" + Math.random().toString(36).slice(2, 8);
    var hata = el("p", { sinif: "p-hata gizli", id: hataId, role: "alert" });
    var etiket = o.etiket && !o.etiketGizli ? el("span", { metin: o.etiket }) : null;
    if (!etiket && o.etiket) g.setAttribute("aria-label", o.etiket);
    var l = el("label", { sinif: "alan" }, [etiket, g, hata]);
    l.girdi = g;
    l.hataGoster = function (m) {
      hata.textContent = m || ""; hata.classList.toggle("gizli", !m);
      if (m) { g.setAttribute("aria-invalid", "true"); g.setAttribute("aria-describedby", hataId); } else { g.removeAttribute("aria-invalid"); g.removeAttribute("aria-describedby"); }
    };
    // Uyarı tek biçim (Z3-40): yanlış/eksik alan işaretlenir, altında söz, odak alana gelir; kullanıcı düzeltmeye başlayınca kalkar.
    // Kaydet gibi yerlerde: if (!ad) return adAlan.uyar(T("...")); (bildirim balonu değil)
    l.uyar = function (m) {
      l.hataGoster(m);
      try { g.focus({ preventScroll: true }); l.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (x) {}
      return false;
    };
    ["input", "change"].forEach(function (t) { g.addEventListener(t, function () { if (!hata.classList.contains("gizli")) l.hataGoster(null); }); });
    if (o.hata) l.hataGoster(o.hata);
    return l;
  }

  // ---- Kısa not ----
  // Parca.kisaNot(yazi, { secilir })  → p.p-kisa-not: alanın altında tek kısa, soluk satır (ör. çeviri uyarısı). Açıklama yazısı yerine
  //   değildir (anlatım Rehber'de); sadece kullanıcının o an bilmesi gereken tek cümle. secilir: içindeki adres seçilip kopyalanabilir.
  //   bag: { yazi, tikla, simge } ya da bunların listesi → cümlenin ardında düz düğme: ayrıntının durduğu yere götürür (simge verilmezse
  //   rehber: Rehber'in ilgili sayfası; dış sayfa için "site").
  function kisaNot(yazi, o) {
    o = o || {};
    var p = el("p", { sinif: "p-kisa-not" + (o.secilir ? " p-secilir" : ""), metin: yazi });
    [].concat(o.bag || []).forEach(function (b) { p.appendChild(Parca.dugme({ yazi: b.yazi, simge: b.simge || "rehber", tur: "duz", sinif: "p-kisa-not-bag", tikla: b.tikla })); });
    return p;
  }

  // ---- Rozet ----
  // Parca.rozet(yazi, tur: "iyi"|"kotu"|"canli"|"sim"|"etiket"|"", nokta: true (başta yuvarlak nokta))  → span.rozet
  // "etiket": dolu renkli kısa ad (Benim, Hazır…); rengi --etiket-renk (ör. ek sınıfla: "etiket koken-benim")
  function rozet(yazi, tur, nokta) {
    return el("span", { sinif: "rozet" + (tur ? " " + tur : "") }, [nokta ? el("i") : null, yazi]);
  }
  // ---- Program etiketi (rozetin nötr türü; yongastream DK 1, karar 9.12: "programların yanında ayrı bir etiket olursa ayırt etmesi kolay olur") ----
  // Parca.programEtiketi({ ad: "OBS", resim (programın kendiliğinden alınan simgesi; data adresi), simge (resim yokken motor simgesi), ipucu })
  //   → span.rozet.program: nötr ton (yüzey + çizgi + yazı rengi; tek paletten, her temada okunur), başta programın simgesi, sonra adı.
  // Başka bir programı yöneten öğede durur (liste satırı, düğme ayarı); programın kendi işlevlerinde ve grup başlığında yok. Logo çizilmez.
  // Bağlı değilken etiket değişmez (kimlik): durum öğenin solukluğuyla söylenir: öğeye .p-program-kopuk (etiket dışındaki her şey sönük).
  function programEtiketi(o) {
    o = o || {};
    var on = o.resim ? el("img", { src: o.resim, alt: "" }) : o.simge ? simge(o.simge) : null;
    var e = el("span", { sinif: "rozet program" }, [on, el("span", { metin: o.ad || "" })]);
    if (o.ipucu) e.title = o.ipucu;
    return e;
  }
  // ---- Platform etiketi (rozetin "etiket" türü; 1.33.0, yongastream PB E: sohbet hızlı akarken mesajın hangi platformdan geldiği bir bakışta) ----
  // Parca.platformEtiketi({ yazi: "Twitch" (kısa ad), renk: paletin güçlü renklerinden biri adıyla ("patlican"…), ipucu })
  //   → span.rozet.etiket.p-platform-etiketi: dolu renkli zemin, beyaz yazı (güçlülerde karşıtlık ≥ 5:1, her temada; OLED dahil).
  //   Rengi aynı ad hep aynı; adı tanınmayan ya da verilmeyen renk nötr etikete düşer (pasteller beyaz yazıyı taşımaz: kabul edilmez).
  //   Logo dosyası yok: platformu yazı + renk ayırır (renk tek başına anlam taşımaz). Yazı textContent.
  function platformEtiketi(o) {
    o = o || {};
    var e = el("span", { sinif: "rozet etiket p-platform-etiketi", metin: o.yazi || "" });
    var i = PALET.adlar.indexOf(o.renk);
    if (i >= 10) e.style.setProperty("--etiket-renk", "var(--y-tema-" + PALET.adlar[i] + ")");
    if (o.ipucu) e.title = o.ipucu;
    return e;
  }

  Object.assign(Parca, { kart: kart, satir: satir, acilir: acilir, ozetOku: ozetOku, katla: katla, ayrinti: ayrinti, kaydirSolma: kaydirSolma, anahtar: anahtar, onayKutusu: onayKutusu, secim: secim, kaydirici: kaydirici, sayiSecici: sayiSecici, renkSecici: renkSecici, palet: PALET, sesKanali: sesKanali, alan: alan, kisaNot: kisaNot, rozet: rozet, programEtiketi: programEtiketi, platformEtiketi: platformEtiketi });
  Object.assign(ic, { alan: alan, anahtar: anahtar, kart: kart, kaydirici: kaydirici, rozet: rozet, satir: satir, secim: secim });
})();
