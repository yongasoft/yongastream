// yongastream · parcalar.js · HAZIR PARÇALAR: arayüzün tekrar eden bütün kalıpları tek yerden (TASARIM.md → "Hazır parçalar")
// Yeni arayüz yazan önce buradakini kullanır; yoksa önce buraya ekler, TASARIM.md'ye yazar ve vitrine koyar.
// Kurallar:
//   - Her işlev DOM öğesi döndürür. Kullanıcıdan gelen yazı her zaman textContent ile girer (HTML olarak basılmaz).
//   - Sınıflar TASARIM.md 7. bölümdeki kalıplar (temel.css, panel.css, duzenleyici.css) + turkmorfizm/parcalar.css. Renk/ölçü yazılmaz.
//   - Erişilebilirlik: rol/aria, klavye (Enter, Boşluk, oklar, Esc), odak halkası, dokunmatikte 44 px.
// Yükleme sırası: simgeler.js (el, simge, iskelet) → parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js →
// parcalar-panel.js → parcalar-duzen.js → parcalar-bilgisayar.js → ortak.js ve diğerleri. Sadece global "Parca" nesnesi tanımlanır;
// bu dosya çekirdektir (yazı, ipucu, katmanlar, geri, düğme, dosya düğmesi), öbür parçalar kendi dosyalarında Parca'ya eklenir.
"use strict";
var Parca = (function () {
  // Yazılar: programın T'si (dil dosyası) varsa o; anahtar orada yoksa kütüphanenin kendi tablosu (turkmorfizm/dil.js)
  function T(anahtar, d) {
    var programT = typeof window.T === "function" ? window.T : null; // global T (dil/dil.js); buradaki T onu gölgeler
    var v = programT ? programT(anahtar, d) : anahtar;
    if (v !== anahtar || typeof TURKMORFIZM_DIL === "undefined") return v;
    var dil = (document.documentElement.lang || "tr").slice(0, 2), ad = anahtar.replace(/^a\.parcalar\./, "");
    var s = (TURKMORFIZM_DIL[dil] || {})[ad] || TURKMORFIZM_DIL.tr[ad];
    if (typeof s !== "string") return anahtar;
    return d ? s.replace(/\{([A-Za-z0-9_]+)\}/g, function (m, k) { return k in d ? d[k] : m; }) : s;
  }
  // Pencerenin dışına tıklayınca kapanma: sadece basış da dışarıda başladıysa (yazı seçerken fare dışarıda bırakılınca kapanmasın)
  var basis = null;
  document.addEventListener("pointerdown", function (e) { basis = e.target; }, true);
  function disaridan(e, perde) { return e.target === perde && basis === perde; }

  // Kısalan yazının tamamı (TASARIM.md 6b): düğme yazısı 2 satırdan, ses kanalı adı 1 satırdan uzunsa "…" ile kısalır; fare üstüne gelince
  // ya da odakta, yazı gerçekten sığmıyorsa title tam yazı olur (ekran okuyucu zaten tam yazıyı okur). Elle konan title'a dokunulmaz.
  var KISALAN = ".dugme, .p-kanal .p-satir-ad > b, .p-kanal .p-satir-ad > .bilgi";
  function tamYaziGoster(e) {
    var o = e.target.closest && e.target.closest(KISALAN); if (!o) return;
    var y = o.querySelector(":scope > .dugme-yazi") || o, oto = o.hasAttribute("data-tam-yazi");
    if ((o.title || o.hasAttribute("data-ipucu")) && !oto) return;
    var tam = y.textContent.trim(), tasti = tam && (y.scrollHeight > y.clientHeight + 1 || y.scrollWidth > y.clientWidth + 1);
    if (tasti) { o.title = tam; o.setAttribute("data-tam-yazi", ""); }
    else if (oto) { o.removeAttribute("title"); o.removeAttribute("data-ipucu"); o.removeAttribute("data-tam-yazi"); }
  }
  document.addEventListener("pointerover", tamYaziGoster);
  document.addEventListener("focusin", tamYaziGoster);

  // İsim etiketi (TASARIM.md 7f): sadece fareli bilgisayarda. Fare bir öğenin üstünde kısa süre durunca (ya da klavye odağında) adı
  // programın kendi baloncuğunda görünür. Kaynak: title (ilk üstüne gelişte data-ipucu'ya taşınır, tarayıcının gri etiketi çıkmasın),
  // data-ipucu (Parca.dugme({ sadeceSimge })) ya da yazısı gizli bant düğmesinin adı. Telefonda ve dokunmatikte hiç çıkmaz.
  var IPUCU_KAYNAK = "[title], [data-ipucu], nav.menu button";
  var ipucuFare = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;
  var ipucuKutu = null, ipucuHedef = null, ipucuZaman = 0, ipucuSon = 0;
  function ipucuYazisi(o) {
    var t = o.getAttribute("title");
    if (t) {
      o.setAttribute("data-ipucu", t); o.removeAttribute("title");
      if (!o.hasAttribute("aria-label") && !o.textContent.trim()) o.setAttribute("aria-label", t);
    }
    return o.getAttribute("data-ipucu") || (o.closest("nav.menu") ? (o.getAttribute("aria-label") || o.textContent).trim() : "");
  }
  function ipucuGizle() {
    clearTimeout(ipucuZaman);
    if (ipucuHedef) ipucuSon = Date.now();
    ipucuHedef = null;
    if (ipucuKutu) ipucuKutu.classList.remove("acik");
  }
  // İsim etiketini öğenin yanına koyar: yan bantta (dikey menü) sağına, ortası öğenin ortasına; başka yerde üstüne, sığmazsa altına.
  function ipucuYerlestir(o) {
    var kutu = ipucuKutu;
    var r = o.getBoundingClientRect(), k = kutu.getBoundingClientRect(), ara = Parca.jetonPx("--a2"), x, y; // açılan her yüzeyin aralığı
    var bant = o.closest("nav.menu");
    var yan = !!bant && getComputedStyle(bant).flexDirection === "column";
    kutu.classList.toggle("yan", yan);
    if (yan) { x = bant.getBoundingClientRect().right + ara; y = r.top + (r.height - k.height) / 2; } // bandın dışında: düğmeye ve banda yapışmaz
    else {
      x = r.left + (r.width - k.width) / 2; y = r.top - k.height - ara;
      if (y < 4) y = r.bottom + ara;
    }
    x = Math.max(4, Math.min(x, innerWidth - k.width - 4)); y = Math.max(4, Math.min(y, innerHeight - k.height - 4));
    kutu.style.transform = "translate(" + Math.round(x) + "px, " + Math.round(y) + "px)";
  }
  // Etiketin açılma beklemesi: yan bantta kısa, başka yerde biraz daha; bir etiket az önce kapandıysa hemen
  function ipucuBekleme(o) { return Date.now() - ipucuSon < 600 ? 0 : o.closest("nav.menu") ? 120 : 350; }
  function ipucuGoster(o, hemen) {
    var y = o.getAttribute("aria-haspopup") === "menu" ? "" : ipucuYazisi(o); if (!y) return ipucuGizle(); // listesi açılan düğme (seçim kutusu): adı yanında yazar
    if (o === ipucuHedef) return;
    ipucuGizle(); ipucuHedef = o;
    ipucuZaman = setTimeout(function () {
      if (ipucuHedef !== o || !document.contains(o)) return;
      if (!ipucuKutu) { ipucuKutu = el("div", { sinif: "p-ipucu", role: "tooltip", "aria-hidden": "true" }); document.body.appendChild(ipucuKutu); }
      // Önce yerine konur, sonra bir sonraki karede açılır: kayma her açılışta baştan başlar
      ipucuKutu.classList.remove("acik"); ipucuKutu.textContent = y; ipucuYerlestir(o);
      void ipucuKutu.offsetWidth; ipucuKutu.classList.add("acik");
    }, hemen ? 0 : ipucuBekleme(o));
  }
  function ipucuAcik() { return !ipucuFare || ipucuFare.matches; }
  document.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse" || !ipucuAcik()) return;
    var o = e.target.closest && e.target.closest(IPUCU_KAYNAK);
    if (o) ipucuGoster(o); else ipucuGizle();
  });
  document.addEventListener("mouseout", function (e) { if (!e.relatedTarget) ipucuGizle(); });
  document.addEventListener("focusin", function (e) {
    var o = e.target;
    if (!ipucuAcik() || !o.matches || !o.matches(":focus-visible") || !o.matches(IPUCU_KAYNAK)) return;
    ipucuGoster(o, true);
  });
  document.addEventListener("focusout", ipucuGizle);
  ["pointerdown", "keydown", "wheel"].forEach(function (t) { document.addEventListener(t, ipucuGizle, true); });
  document.addEventListener("scroll", ipucuGizle, true);

  // Açık katmanlar (pencere, alttan sayfa, yan panel) yığını: Esc ve odak tuzağı sadece en üsttekine işler
  var yigin = [];
  document.addEventListener("keydown", function (e) {
    var ust = yigin[yigin.length - 1]; if (!ust) return;
    if (e.key === "Escape" && ust.esc && !e.defaultPrevented) { e.preventDefault(); ust.esc(); }
    else if (e.key === "Tab" && !e.defaultPrevented) odakTuzagi(e, ust.kutu); // makro "tuşa bas" gibi tuşu yakalayan yerler preventDefault yapar
  });
  // ---- Geri (Android geri tuşu/hareketi, tarayıcının geri düğmesi) ----
  // Parca.geriKaydet(islev) → cikar(). Her kayıt tarayıcı geçmişine bir adım koyar; geri basılınca en son kaydın islev'i çalışır.
  // İş başka yoldan biterse (kapat düğmesi, çekme) cikar() o adımı geçmişten geri alır. Adımların hepsi aynı (sadece sayı önemli):
  // ortadan biri çıkınca da en üstteki geçmiş adımı alınır. Bekleyen geri alma varken gelen yeni kayıt o adımı yeniden kullanır.
  // Chrome, kullanıcı dokunmadan (açılışta) konan geçmiş adımını geri tuşunda atlar (uygulamadan çıkar): öyle bir adım ilk dokunuşa ertelenir.
  var geriler = [], geriBorc = 0, geriYoksay = 0, geriBekleyen = 0;
  function geriItebilir() { var u = navigator.userActivation; return !u || u.isActive; }
  function geriIt() { try { history.pushState({ yongaGeri: true }, ""); } catch (x) {} }
  ["pointerup", "keydown", "click"].forEach(function (t) { document.addEventListener(t, function () {
    while (geriBekleyen > 0 && geriItebilir()) { geriBekleyen--; geriIt(); }
  }, true); });
  function geriKaydet(islev) {
    var k = { islev: islev }; geriler.push(k);
    if (geriBorc > 0) geriBorc--; else if (geriItebilir()) geriIt(); else geriBekleyen++;
    return function () {
      var i = geriler.indexOf(k); if (i < 0) return;
      geriler.splice(i, 1);
      if (geriBekleyen > 0) { geriBekleyen--; return; }
      geriBorc++;
      setTimeout(function () { if (!geriBorc) return; var n = geriBorc; geriBorc = 0; geriYoksay++; history.go(-n); }, 0);
    };
  }
  window.addEventListener("popstate", function () {
    if (geriYoksay) { geriYoksay--; return; }
    var k = geriler.pop(); if (k) k.islev();
  });
  function odaklanabilir(kok) {
    return Array.prototype.filter.call(kok.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"),
      function (x) { return !x.disabled && x.offsetParent !== null; });
  }
  function odakTuzagi(e, kutu) {
    var l = odaklanabilir(kutu); if (!l.length) return;
    var ilk = l[0], son = l[l.length - 1], a = document.activeElement;
    if (!kutu.contains(a)) { e.preventDefault(); ilk.focus(); }
    else if (e.shiftKey && a === ilk) { e.preventDefault(); son.focus(); }
    else if (!e.shiftKey && a === son) { e.preventDefault(); ilk.focus(); }
  }
  // Katman açılıp kapanınca haber alanlar (ör. kaydırma oku: arkada kalan alanın oku gizlenir)
  var katmanIzleyiciler = [];
  function katmanDegisti() { katmanIzleyiciler.forEach(function (f) { f(); }); }
  // Öğe en üstteki katmanın içinde mi (katman yoksa sayfa en üsttedir)
  function ustKatmanda(e) { var u = yigin[yigin.length - 1]; return !u || u.kutu.contains(e); }
  // Katmanı yığına koyar; kapatınca yığından çıkar ve odağı açılmadan önceki öğeye geri verir
  function katmanKaydet(kutu, esc, odakGeriVerme) {
    var k = { kutu: kutu, esc: esc, onceki: odakGeriVerme ? null : document.activeElement };
    yigin.push(k); katmanDegisti();
    return function () {
      var i = yigin.indexOf(k); if (i < 0) return false;
      yigin.splice(i, 1); katmanDegisti();
      if (k.onceki && k.onceki.focus && document.contains(k.onceki)) { try { k.onceki.focus({ preventScroll: true }); } catch (x) {} }
      return true;
    };
  }
  function cocuklar(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }
  function ekle(kap, x) { cocuklar(x).forEach(function (c) { if (c != null && c !== false) kap.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }); return kap; }
  function simgeYap(s) { return typeof s === "string" ? simge(s) : s; }
  // Enter/Boşluk ile tıklanabilen div (içinde başka düğme olan satırlar <button> olamaz)
  function tiklanir(e, tikla) {
    e.setAttribute("role", "button"); e.setAttribute("tabindex", "0");
    e.addEventListener("click", function (ev) { if (ev.target.closest("button, a, input, select, label") && ev.target.closest("button, a, input, select, label") !== e) return; tikla(ev); });
    e.addEventListener("keydown", function (ev) { if (ev.target === e && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); tikla(ev); } });
  }

  // ---- Tehlike ayrışması (Z3-46) ----
  // Parca.tehlikeAyir() → { fark, ayri }: ana düğmenin dolgusu (tema rengi) ile son onay (kırmızı) dolgusu arasındaki renk farkı
  // (CIELAB ΔE) ölçülür; eşiğin altındaysa html.tehlike-ayri (bilesenler.css: kırmızı düğme çerçeveli biçime geçer).
  // Tema rengi ya da açık/koyu tema değişince çağrılır. Parca.renkFarki(a, b): iki CSS renginin ΔE'si (bekçi de kullanır).
  var TEHLIKE_ESIK = 30;
  function labRengi(css) {
    var m = String(css).match(/[\d.]+/g); if (!m || m.length < 3) return null;
    var olcek = /^color\(/.test(String(css)) ? 1 : 255; // color-mix sonucu "color(srgb 0.8 0.2 0.3)" gelir
    var r = [m[0], m[1], m[2]].map(function (v) { v = v / olcek; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; });
    var x = (r[0] * 0.4124 + r[1] * 0.3576 + r[2] * 0.1805) / 0.95047, y = r[0] * 0.2126 + r[1] * 0.7152 + r[2] * 0.0722, z = (r[0] * 0.0193 + r[1] * 0.1192 + r[2] * 0.9505) / 1.08883;
    var f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  }
  function renkFarki(a, b) {
    var p = labRengi(a), q = labRengi(b); if (!p || !q) return Infinity;
    return Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2) + Math.pow(p[2] - q[2], 2));
  }
  function dolguOlc(degisken) {
    var s = el("span", { "aria-hidden": "true" }); s.style.cssText = "position:absolute;visibility:hidden;background:var(" + degisken + ")";
    document.body.appendChild(s); var c = getComputedStyle(s).backgroundColor; s.remove(); return c;
  }
  function tehlikeAyir() {
    if (!document.body) return { fark: Infinity, ayri: false };
    durumRengiAyarla(); // zemin de tema rengiyle değişir: durum renkleri aynı anda yeniden hesaplanır
    var fark = renkFarki(dolguOlc("--vurgu-dolgu"), dolguOlc("--durum-yayinda"));
    var ayri = fark < TEHLIKE_ESIK;
    document.documentElement.classList.toggle("tehlike-ayri", ayri);
    return { fark: fark, ayri: ayri };
  }

  // ---- Durum rengi ve şekli (13.12 not 33) ----
  // Parca.durumRengi(): --durum-simge-iyi / -kotu, göstergenin durduğu bütün yüzeylerde (tema rengi onlara siner) en az DURUM_KARSITLIK
  // (açık zeminde DURUM_KARSITLIK_ACIK: simge grafik öğe, WCAG 1.4.11; 13.12 gece: 4.5 için kararan yeşil gri simgelerden ayrışmıyordu)
  // olana kadar temanın durum rengini (CSS'teki --durum-simge-*; yoksa görev rengi) beyaza (koyu zeminde) ya da siyaha yaklaştırır. tehlikeAyir ile birlikte (tema / tema rengi değişince) çalışır.
  // Parca.durumSimge(e, "iyi" | "kotu" | null, { cizik }) simgeyi durum rengine boyar. Şekil farkı isteğe bağlı (cizik: true → "kötü"de çizik), varsayılan kapalı:
  // OBS göstergesi temiz kalır (karar 13.12). Başka göstergeler de bunu kullanır.
  var DURUM_KARSITLIK = 4.5, DURUM_KARSITLIK_ACIK = 3, DURUM_YUZEYLER = ["--zemin", "--yuzey", "--yuzey2"];
  function parlaklik(css) {
    var m = String(css).match(/[\d.]+/g); if (!m || m.length < 3) return null;
    var olcek = /^color\(/.test(String(css)) ? 1 : 255;
    var r = [m[0], m[1], m[2]].map(function (v) { v = v / olcek; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; });
    return r[0] * 0.2126 + r[1] * 0.7152 + r[2] * 0.0722;
  }
  function karsitlik(a, b) { var x = parlaklik(a), y = parlaklik(b); return x == null || y == null ? null : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function durumRengiAyarla() {
    if (!document.body) return;
    var kok = document.documentElement.style, yuzeyler = DURUM_YUZEYLER.map(dolguOlc);
    var koyu = (parlaklik(yuzeyler[0]) || 0) < 0.18, uc = koyu ? "var(--ustune-acik)" : "var(--ustune-koyu)", esik = koyu ? DURUM_KARSITLIK : DURUM_KARSITLIK_ACIK;
    ["iyi", "kotu"].forEach(function (d) {
      var ad = "--durum-simge-" + d; kok.removeProperty(ad);
      var taban = dolguOlc(ad);
      for (var pay = 100; pay >= 0; pay -= 8) {
        if (pay < 100) kok.setProperty(ad, "color-mix(in srgb, " + taban + " " + pay + "%, " + uc + ")");
        var renk = dolguOlc(ad);
        if (yuzeyler.every(function (y) { var k = karsitlik(renk, y); return k == null || k >= esik; })) break;
      }
    });
  }
  function durumSimge(e, durum, secenek) {
    e.classList.toggle("p-durum-simge", !!durum); e.classList.toggle("iyi", durum === "iyi"); e.classList.toggle("kotu", durum === "kotu");
    var s = e.querySelector("svg"); if (!s) return;
    s.querySelectorAll(".s-cizik, .s-cizik-alt").forEach(function (c) { c.remove(); });
    if (durum === "kotu" && secenek && secenek.cizik) ["s-cizik-alt", "s-cizik"].forEach(function (sinif) {
      var c = document.createElementNS("http://www.w3.org/2000/svg", "path"); c.setAttribute("d", "M3 21L21 3"); c.setAttribute("class", sinif); s.appendChild(c);
    });
  }

  // ---- Düğme ----
  // tur: "ana" | "tehlike" (kırmızı yazı) | "kirmizi" (dolu kırmızı, son onay) | "duz" (sessiz) | "kucuk" | "" (ikincil)
  // Parca.dugme({ yazi, tur, simge, tikla, devreDisi, etiket, ipucu, sadeceSimge })
  // sadeceSimge: true → sadece simge görünür (TASARIM.md 7f: herkesin bildiği işler); yazı ekran okuyucuya ve bilgisayarda isim etiketine gider.
  // sayi: köşede sayı rozeti (ör. gönderme kutusundaki öğe sayısı); b.sayi(n) ile değişir, 0'da gizlenir; ekran okuyucu adı "yazı · n".
  function dugme(o) {
    var tur = { ana: " ana", tehlike: " tehlike", kirmizi: " ana kirmizi-ana", duz: " duz", kucuk: " kucuk-d" }[o.tur] || "";
    var yalniz = !!(o.sadeceSimge && o.simge && o.yazi != null);
    var b = el("button", { type: "button", sinif: "dugme" + tur + (o.simge ? " simgeli" : "") + (yalniz ? " simge-d" : "") + (o.sinif ? " " + o.sinif : ""),
      "aria-label": o.etiket || (yalniz ? String(o.yazi) : null), title: yalniz ? null : o.ipucu || null,
      "data-ipucu": yalniz ? o.ipucu || String(o.yazi) : null, disabled: !!o.devreDisi, onclick: o.tikla || null });
    // ekleme: sadece simgeli ekleme düğmesinde küçük artı + eklenen şeyin kendi simgesi (hepsi aynı artı olmasın)
    if (yalniz && o.ekleme) { b.classList.add("p-ekleme"); b.appendChild(simgeYap("arti")); }
    if (o.simge) b.appendChild(simgeYap(o.simge));
    if (yalniz) return b;
    // "…" önceki kelimeye bölünmez boşlukla yapışır; simgeli düğmede yazı ayrı kutuda (2 satırda kısalabilsin, temel.css)
    if (o.yazi != null) { var y = String(o.yazi).replace(/ (?=…$)/, "\u00A0"); b.appendChild(o.simge ? el("span", { sinif: "dugme-yazi", metin: y }) : document.createTextNode(y)); }
    if (o.sayi !== undefined) {
      var sr = el("span", { sinif: "p-dugme-sayi", "aria-hidden": "true" });
      b.classList.add("p-sayili"); b.appendChild(sr);
      b.sayi = function (n) {
        sr.hidden = !n; sr.textContent = n > 99 ? "99+" : String(n || "");
        if (o.yazi != null) b.setAttribute("aria-label", n ? o.yazi + " · " + n : String(o.yazi));
      };
      b.sayi(o.sayi);
    }
    return b;
  }

  // ---- Sönük düğme (sebebini söyler) ----
  // Parca.sonukYap(düğme, sebep): sebep varsa düğme sönük görünür ama basılabilir kalır; basınca/üstüne gelince sebep görünür,
  // asıl işi çalışmaz. sebep boşsa düğme eski haline döner. (disabled düğme tıklama ve üstüne gelme almadığı için kullanılmaz.)
  function sonukYap(b, sebep) {
    b.disabled = false;
    if (!b._sonukDinle) {
      b._sonukDinle = true;
      b.addEventListener("click", function (e) {
        if (b.getAttribute("aria-disabled") !== "true") return;
        e.preventDefault(); e.stopImmediatePropagation(); bildirim(b.dataset.sebep || "");
      }, true);
    }
    if (sebep) { b.setAttribute("aria-disabled", "true"); b.dataset.sebep = sebep; b.title = sebep; }
    else { b.removeAttribute("aria-disabled"); delete b.dataset.sebep; b.removeAttribute("title"); }
    return b;
  }

  // ---- Süren iş (C kartı, karar 6.12: "hiç yükleniyor göstergesi yok, donmuş gibi") ----
  // Parca.mesgul(düğme, iş): iş bir Promise ise o bitene (ya da hata verene) kadar, true/false ise elle (iç içe çağrı sayılır).
  // Düğmeye motif takımının sekiz köşeli yıldızı (motif("yildiz")) dönerek girer, varsa simgesinin yerine; o sürede düğme basılmaz
  // (aria-busy; tıklama yutulur, dosya düğmesinde dosya penceresi açılmaz). Promise verilince aynı Promise döner.
  // Dosya düğmesi (Parca.dosyaDugme) kendiliğinden kullanır: secince Promise döndürürse, ya da seçilen resim düzenleme penceresi
  // (Parca.resimDuzenle) açılana kadar.
  function mesgul(b, is) {
    if (!b) return is;
    if (is && typeof is.then === "function") {
      mesgul(b, true);
      var bitir = function () { mesgul(b, false); };
      is.then(bitir, bitir);
      return is;
    }
    b._mesgul = Math.max(0, (b._mesgul || 0) + (is ? 1 : -1));
    var acik = b._mesgul > 0, isaret = b.querySelector(":scope > .p-mesgul-isaret");
    b.classList.toggle("p-mesgul", acik);
    if (acik) b.setAttribute("aria-busy", "true"); else b.removeAttribute("aria-busy");
    if (acik && !isaret) b.insertBefore(el("span", { sinif: "p-mesgul-isaret", "aria-hidden": "true" }, [ic.bekleIsareti ? ic.bekleIsareti() : null]), b.firstChild);
    if (!acik && isaret) isaret.remove();
    if (!b._mesgulDinle) {
      b._mesgulDinle = true;
      b.addEventListener("click", function (e) { if (b._mesgul > 0) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    }
    return is;
  }
  var secilenDosyaDugmesi = null; // dosyaDugme secince'yi çağırırken: içinde açılan resim düzenleyici beklerken düğmede işaret gösterir

  // ---- Dosya seçme düğmesi ----
  // Parca.dosyaDugme({ yazi, simge, tur, kabul ("image/*"), secince(dosya, girdi), sinif, sadeceSimge })  → label.dugme (l.girdi = gizli input)
  // kutuphane: "gorsel" | "ses" verilirse ve kütüphane kaynağı bağlıysa: span.p-kut-ikili [dosya düğmesi + "Kütüphaneden seç"] (aynı .girdi;
  //   kütüphaneden seçilen dosya da aynı secince'ye File olarak gelir)
  // Görünüşü Parca.dugme; içindeki gizli dosya girişi tıklamayı alır. Seçimden sonra giriş boşalır (aynı dosya yeniden seçilebilsin).
  // secince Promise döndürürse iş bitene kadar düğmede dönen işaret (Parca.mesgul); içinde Parca.resimDuzenle açılırsa pencere gelene kadar.
  function dosyaDugme(o) {
    var tur = { ana: " ana", tehlike: " tehlike", duz: " duz", kucuk: " kucuk-d" }[o.tur] || "";
    var g = el("input", { type: "file", accept: o.kabul || null, sinif: "gorunmez-girdi", "aria-label": o.yazi });
    function ver(f) {
      if (f && o.secince) {
        secilenDosyaDugmesi = l;
        try { var r = o.secince(f, g); if (r && typeof r.then === "function") mesgul(l, r); }
        finally { secilenDosyaDugmesi = null; }
      }
    }
    g.addEventListener("change", function () { ver(g.files && g.files[0]); g.value = ""; });
    var yalniz = !!(o.sadeceSimge && o.simge);
    var l = el("label", { sinif: "dugme" + tur + (o.simge ? " simgeli" : "") + (yalniz ? " simge-d" : "") + (o.sinif ? " " + o.sinif : ""), "data-ipucu": yalniz ? o.yazi : null },
      [o.simge ? simgeYap(o.simge) : null, yalniz ? null : o.simge ? el("span", { sinif: "dugme-yazi", metin: o.yazi }) : document.createTextNode(o.yazi), g]);
    l.girdi = g;
    // kutuphane: "gorsel" | "ses" → yanına "Kütüphaneden seç" (kutuphane-secici.js; kaynak bağlı değilse sadece bu düğme)
    if (o.kutuphane && typeof Parca !== "undefined" && Parca.kutuphaneYaninda) return Parca.kutuphaneYaninda(l, o, ver);
    return l;
  }

  // ---- Resim seçme alanı (1.23.0, 13.12 not 12) ----
  // Parca.resimSecici({ etiket, resim (adres | ""), oran (önizlemenin en/boy oranı; varsayılan 1), yazi, simge ("resimYukle"), ek ([ögeler]: yükle düğmesinin yanına), ayarlaYazi, kaldirYazi, kabul ("image/*"),
  //   kutuphane ("gorsel"), secince(dosya), ayarla() (verilirse "Resmi ayarla"), kaldir() (verilirse "Resmi kaldır"), bilgi (alttaki kısa yazı) })
  //   → div.alan; .goster(adres) önizlemeyi değiştirir (boşsa ayarla/kaldır gizlenir), .bilgiYaz(yazi, uyari) alttaki yazıyı.
  // Tek sıra: küçük önizleme + simge düğmeleri, hepsi düğme boyunda (--dugme-boy) ve tek hizada; yazı sıranın altında, hiçbir şey ona binmez.
  function resimSecici(o) {
    var img = el("img", { alt: "" });
    var on = el("div", { sinif: "p-resim-on", "aria-hidden": "true" }, [img, simgeYap(o.simge || "resimYukle")]);
    on.style.setProperty("--p-resim-oran", String(o.oran || 1));
    var sec = dosyaDugme({ yazi: o.yazi || T("a.parcalar.resimSec"), simge: o.simge || "resimYukle", sadeceSimge: true, kabul: o.kabul || "image/*",
      kutuphane: o.kutuphane === false ? null : o.kutuphane || "gorsel", secince: o.secince });
    var ayar = o.ayarla ? dugme({ yazi: o.ayarlaYazi || T("a.parcalar.resmiAyarla"), simge: "kirp", sadeceSimge: true, tikla: function () { o.ayarla(); } }) : null;
    var kaldir = o.kaldir ? dugme({ yazi: o.kaldirYazi || T("a.parcalar.resmiKaldir"), simge: "kapat", sadeceSimge: true, tikla: function () { o.kaldir(); } }) : null;
    var bilgi = el("p", { sinif: "bilgi" + (o.bilgi ? "" : " gizli"), metin: o.bilgi || "" });
    var a = el("div", { sinif: "alan p-resim-sec-alan" }, [o.etiket ? el("span", { metin: o.etiket }) : null, el("div", { sinif: "p-resim-sec" }, [on, sec].concat(o.ek || [], [ayar, kaldir]).filter(Boolean)), bilgi]);
    a.goster = function (adres) {
      if (adres) img.src = adres; else img.removeAttribute("src");
      on.classList.toggle("dolu", !!adres);
      [ayar, kaldir].forEach(function (x) { if (x) x.classList.toggle("gizli", !adres); });
    };
    a.bilgiYaz = function (yazi, uyari) { bilgi.textContent = yazi || ""; bilgi.className = "bilgi" + (uyari ? " uyari" : "") + (yazi ? "" : " gizli"); };
    a.goster(o.resim || "");
    return a;
  }

  // Bildirim parcalar-pencere.js'te (sonra yüklenir); sönük düğme ona bu yönlendiriciyle ulaşır
  function bildirim() { return ic.bildirim.apply(null, arguments); }
  // Kütüphanenin kendi dosyaları arasındaki iç kapı (Parca._ic): sonraki parcalar-*.js dosyaları ortak yardımcıları buradan alır,
  // kendi verdiklerini buraya ekler. Program kullanmaz.
  var ic = { T: T, cocuklar: cocuklar, disaridan: disaridan, dugme: dugme, ekle: ekle, geriKaydet: geriKaydet, katmanIzleyiciler: katmanIzleyiciler, katmanKaydet: katmanKaydet, mesgul: mesgul, odaklanabilir: odaklanabilir, secilenDosyaDugmesi: function () { return secilenDosyaDugmesi; }, /* o anki değer (değişken her seçimde değişir) */ simgeYap: simgeYap, sonukYap: sonukYap, tiklanir: tiklanir, ustKatmanda: ustKatmanda };

  return { dugme: dugme, sonukYap: sonukYap, mesgul: mesgul, dosyaDugme: dosyaDugme, resimSecici: resimSecici, tehlikeAyir: tehlikeAyir, durumRengi: durumRengiAyarla, durumSimge: durumSimge, karsitlik: karsitlik, renkFarki: renkFarki, disaridan: disaridan, geriKaydet: geriKaydet, _ic: ic };
})();
