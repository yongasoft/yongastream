// yongastream · dil/dil.js · DİL ALTYAPISI (MAKRO-PLAN.md §18; kural: TASARIM.md → "Yazılar ve dil")
// Her dil ayrı dosya: arayuz/dil/<kod>.json (düz "anahtar": "yazı"; "_dil": { "ad": "English" }). Yeni dil = yeni dosya.
// Bu dosya hem tarayıcıda (ilk betik; global Dil ve T — "t" değil: kodda çok yerde yerel değişken adı) hem sunucuda (sunucu/dil.js içe aktarır: globalThis.DilOlustur) çalışır.
// Dayanıklılık kuralları (hiçbiri dışarı hata atmaz):
//   - Türkçe (tr) ana dildir; seçili dil yüklenemez ya da bozuksa Türkçe kullanılır, bozukluk kayda yazılır.
//   - Seçili dilde olmayan (ya da {değişkeni} Türkçeyle uyuşmayan) anahtar tek tek Türkçeden gelir.
//   - Türkçede de yoksa ekranda boşluk olmasın diye HTML'deki yedek yazı kalır; JS'te anahtarın kendisi döner.
//   - Yazılar sadece textContent / setAttribute ile basılır. data-t-html sadece <b> <i> <br> <code> <kbd> kabul eder (innerHTML yok).
"use strict";
(function (kok) {
  var ANA = "tr";
  var KOD = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/;
  var DEGISKEN = /\{([A-Za-z0-9_]+)\}/g;

  function degiskenler(s) {
    var l = {}, m; DEGISKEN.lastIndex = 0;
    while ((m = DEGISKEN.exec(s))) l[m[1]] = true;
    return l;
  }
  // Ham dosya içeriğinden temiz tablo: sadece yazı değerleri; ana dil verilirse değişkenleri onunla uyuşmayanlar atılır
  function temizle(ham, ana, sorun) {
    var tablo = {};
    if (!ham || typeof ham !== "object" || Array.isArray(ham)) { sorun("dosya bir nesne değil"); return null; }
    var atilan = 0;
    Object.keys(ham).forEach(function (a) {
      if (a === "_dil") return;
      var s = ham[a];
      if (typeof s !== "string" || s.length > 20000) { atilan++; return; }
      if (ana && typeof ana[a] === "string") {
        var d1 = degiskenler(ana[a]), d2 = degiskenler(s), uy = true;
        Object.keys(d2).forEach(function (k) { if (!d1[k]) uy = false; });
        if (!uy) { atilan++; return; }
      }
      tablo[a] = s;
    });
    if (atilan) sorun(atilan + " yazı kullanılamadı (yanlış tür ya da {değişken} Türkçeyle uyuşmuyor); onların yerine Türkçe gösterilir");
    return tablo;
  }
  function bicimle(s, d) {
    if (!d) return s;
    return s.replace(DEGISKEN, function (hepsi, ad) {
      return d[ad] === undefined || d[ad] === null ? "" : String(d[ad]);
    });
  }

  // yukle(kod) → ham nesne ya da null (atabilir; burada yakalanır). kayit(seviye, yazi) → isteğe bağlı.
  function DilOlustur(yukle, kayit) {
    var tablolar = {}, adlar = {}, bozuk = {};
    function yaz(seviye, y) { try { if (kayit) kayit(seviye, y); } catch (e) { /* kayıt da bozuksa sessiz */ } }
    function getir(kod) {
      if (typeof kod !== "string" || !KOD.test(kod)) return null;
      if (tablolar[kod] !== undefined) return tablolar[kod];
      var ham = null, sorunlar = [];
      try { ham = yukle(kod); } catch (h) { sorunlar.push("okunamadı: " + (h && h.message || h)); }
      var tablo = null;
      if (ham !== null && ham !== undefined) {
        tablo = temizle(ham, kod === ANA ? null : getir(ANA), function (s) { sorunlar.push(s); });
        if (tablo && ham._dil && typeof ham._dil.ad === "string") adlar[kod] = ham._dil.ad.slice(0, 40);
      }
      if (sorunlar.length) { bozuk[kod] = sorunlar.join("; "); yaz(tablo ? "uyari" : "hata", "[dil] " + kod + ".json: " + bozuk[kod] + (tablo ? "" : " (Türkçe kullanılıyor)")); }
      tablolar[kod] = tablo || null;
      return tablolar[kod];
    }
    // kod dilinde çevir; yoksa Türkçe; o da yoksa yedek ya da anahtar
    function cevir(kod, anahtar, d, yedek) {
      var s;
      try {
        var t1 = kod && kod !== ANA ? getir(kod) : null;
        if (t1 && typeof t1[anahtar] === "string") s = t1[anahtar];
        else { var t0 = getir(ANA); if (t0 && typeof t0[anahtar] === "string") s = t0[anahtar]; }
      } catch (h) { s = undefined; }
      if (s === undefined) return yedek !== undefined ? yedek : anahtar;
      return bicimle(s, d);
    }
    // kod dilindeki bir yazının ana dildeki (Türkçe) karşılığı; bulunamazsa yazının kendisi (içerik Türkçeyken eşleştirme için)
    function anaDilde(kod, yazi) {
      if (!kod || kod === ANA || typeof yazi !== "string") return yazi;
      var t1 = getir(kod), t0 = getir(ANA);
      if (!t1 || !t0) return yazi;
      for (var a in t1) if (t1[a] === yazi && typeof t0[a] === "string") return t0[a];
      return yazi;
    }
    function var_(kod, anahtar) {
      var t1 = getir(kod);
      return !!(t1 && typeof t1[anahtar] === "string");
    }
    return {
      ANA: ANA, KOD: KOD,
      getir: getir, cevir: cevir, varMi: var_, anaDilde: anaDilde,
      ad: function (kod) { getir(kod); return adlar[kod] || kod; },
      kullanilabilir: function (kod) { return !!getir(kod); },
      sorun: function (kod) { return bozuk[kod] || ""; },
      degiskenler: degiskenler
    };
  }
  kok.DilOlustur = DilOlustur;

  // Sistem dili: sistemin dil listesinde (tercih sırasıyla) programda olan ilk dil; hiçbiri yoksa İngilizce (kart YD B5).
  // Sayfa, program penceresi ve sunucu aynı işlevi kullanır. Yüklenemeyen dosyada ve eksik yazıda düşülen yer yine Türkçedir.
  var YABANCI = "en";
  function DilSistemSec(sistem, bilinen) {
    for (var i = 0; i < sistem.length; i++) {
      var k = String(sistem[i] || "").toLowerCase(), b = k.split("-")[0];
      if (bilinen.indexOf(k) >= 0) return k;
      if (bilinen.indexOf(b) >= 0) return b;
    }
    return YABANCI;
  }
  kok.DilSistemSec = DilSistemSec;

  // ---------- Tarayıcı ----------
  if (typeof document === "undefined" || typeof XMLHttpRequest === "undefined") return;

  var bellek = (function () { var x = {}; return {
    al: function (a) { try { return localStorage.getItem(a); } catch (e) { return x[a] || null; } },
    koy: function (a, v) { try { if (v === null) localStorage.removeItem(a); else localStorage.setItem(a, v); } catch (e) { x[a] = v; } }
  }; })();
  var KAYITLAR = []; // kayit.js açılmadan önce düşen dil sorunları; kayit.js hazır olunca aktarılır
  function kayitYaz(seviye, y) {
    if (typeof kayitEkle === "function") { try { kayitEkle(seviye, y); return; } catch (e) { /* aşağıda */ } }
    KAYITLAR.push([seviye, y]);
    try { console.warn(y); } catch (e) { /* yok */ }
  }
  // Senkron yükleme: dil dosyası betiklerden önce hazır olmalı (bütün modüller açılırken t() çağırabilir). Küçük, yerel dosya.
  // Önceden alınmış dil tabloları (DIL_HAZIR = { kod: ham nesne }) varsa sadece onlar kullanılır, istek gitmez: çevrimdışı sayfası
  // (js/cevrimdisi.js) dosyaları kendisi alır, çünkü senkron istek service worker'a uğramaz, bağlantı yokken düşer (Z7 A, 12.12).
  function xhrYukle(kod) {
    if (kok.DIL_HAZIR && typeof kok.DIL_HAZIR === "object") return Object.prototype.hasOwnProperty.call(kok.DIL_HAZIR, kod) ? kok.DIL_HAZIR[kod] : null;
    var x = new XMLHttpRequest();
    x.open("GET", "/dil/" + kod + ".json", false);
    x.send(null);
    if (x.status === 404) return null;
    if (x.status !== 200) throw new Error("sunucu cevabı " + x.status);
    return JSON.parse(x.responseText);
  }
  var cekirdek = DilOlustur(xhrYukle, kayitYaz);
  var aktif = ANA;

  // Bilinen diller (sunucu bildirir; tarayıcıda saklanır): olmayan dosyayı boşuna istemeyelim
  function bilinenler() {
    try { var l = JSON.parse(bellek.al("yongastream_diller") || "null"); if (Array.isArray(l)) return l.map(function (x) { return x && x.kod; }); } catch (e) { /* yok */ }
    return [ANA, YABANCI];
  }
  // Sistem dili: tarayıcının (bilgisayarda Electron'un = Windows'un) dil listesi
  function sistemDili() {
    var l = [];
    try { l = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]); } catch (e) { l = []; }
    return DilSistemSec(l, bilinenler());
  }
  // Seçim: bu cihazın kendi seçimi (yongastream_dil: "" = bilgisayarla aynı) > bilgisayarın seçimi (son bilinen V.dil) > sistem dili
  function istenen() {
    var cihaz = bellek.al("yongastream_dil") || "";
    if (cihaz && cihaz !== "oto" && KOD.test(cihaz)) return cihaz;
    if (cihaz === "oto") return sistemDili();
    var pc = bellek.al("yongastream_dil_pc") || "oto";
    if (pc !== "oto" && KOD.test(pc)) return pc;
    return sistemDili();
  }
  function kur(kod) {
    aktif = kod && kod !== ANA && cekirdek.kullanilabilir(kod) ? kod : ANA;
    try { document.documentElement.setAttribute("lang", aktif); } catch (e) { /* yok */ }
    return aktif;
  }

  function t(anahtar, d) { return cekirdek.cevir(aktif, anahtar, d); } // dışarıda T(anahtar, { değişken })

  // Güvenli zengin yazı: sadece <b> <i> <br> <code> <kbd>; gerisi düz yazı olarak görünür
  function zenginKoy(o, s) {
    while (o.firstChild) o.removeChild(o.firstChild);
    var yigin = [o], re = /<(\/?)(b|i|code|kbd|br)\s*\/?>/g, son = 0, m;
    function yazi(x) { if (x) yigin[yigin.length - 1].appendChild(document.createTextNode(x)); }
    while ((m = re.exec(s))) {
      yazi(s.slice(son, m.index)); son = re.lastIndex;
      if (m[2] === "br") { yigin[yigin.length - 1].appendChild(document.createElement("br")); continue; }
      if (m[1]) { if (yigin.length > 1 && yigin[yigin.length - 1].tagName.toLowerCase() === m[2]) yigin.pop(); }
      else { var e = document.createElement(m[2]); yigin[yigin.length - 1].appendChild(e); yigin.push(e); }
    }
    yazi(s.slice(son));
  }
  // data-t yazısı: içinde simge gibi çocuk öğe varsa onlara dokunmaz, son yazı düğümünü değiştirir
  function yaziKoy(o, s) {
    if (!o.children.length) { o.textContent = s; return; }
    for (var i = o.childNodes.length - 1; i >= 0; i--) {
      var n = o.childNodes[i];
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.match(/^\s*/)[0] + s + n.nodeValue.match(/\s*$/)[0]; return; }
    }
    o.appendChild(document.createTextNode(s));
  }
  var OZELLIK = [["data-t-title", "title"], ["data-t-aria", "aria-label"], ["data-t-yer", "placeholder"], ["data-t-ipucu", "data-ipucu"]];
  // Bir öğe bozuksa öbürleri yine doldurulur. Türkçede de olmayan anahtar: HTML'deki yazı kalır.
  function doldur(kokOge) {
    kokOge = kokOge || document;
    if (!kokOge.querySelectorAll) return;
    function her(secici, f) {
      var l = kokOge.querySelectorAll(secici);
      for (var i = 0; i < l.length; i++) { try { f(l[i]); } catch (e) { /* tek öğe */ } }
    }
    her("[data-t]", function (o) { var a = o.getAttribute("data-t"), s = cekirdek.cevir(aktif, a, null, null); if (s !== null) yaziKoy(o, s); });
    her("[data-t-html]", function (o) { var a = o.getAttribute("data-t-html"), s = cekirdek.cevir(aktif, a, null, null); if (s !== null) zenginKoy(o, s); });
    OZELLIK.forEach(function (c) {
      her("[" + c[0] + "]", function (o) { var s = cekirdek.cevir(aktif, o.getAttribute(c[0]), null, null); if (s !== null) o.setAttribute(c[1], s); });
    });
  }

  var dinleyiciler = [];
  var Dil = {
    ANA: ANA,
    t: t,
    anaDilde: function (yazi) { return cekirdek.anaDilde(aktif, yazi); }, // etkin dildeki yazının Türkçesi (Türkçe içerikle eşleştirme)
    aktif: function () { return aktif; },
    doldur: doldur,
    zenginKoy: zenginKoy,
    ad: function (kod) { return cekirdek.ad(kod); },
    // Sunucudan gelen yazı: { anahtar, d } ya da düz yazı
    mesaj: function (m) {
      if (m && typeof m === "object" && typeof m.anahtar === "string") return t(m.anahtar, m.d);
      return m === undefined || m === null ? "" : String(m);
    },
    cihazSecimi: function () { return bellek.al("yongastream_dil") || ""; },
    pcSecimi: function () { return bellek.al("yongastream_dil_pc") || "oto"; },
    sistemDili: sistemDili,
    diller: function () {
      try { var l = JSON.parse(bellek.al("yongastream_diller") || "null"); if (Array.isArray(l) && l.length) return l; } catch (e) { /* yok */ }
      return [{ kod: ANA, ad: "Türkçe" }];
    },
    // Sunucunun bildirdiği dil listesi (kimlik mesajı). İlk açılışta liste daha yokken İngilizce seçilmiş olabilir: yeniden seçilir.
    dillerKoy: function (l) {
      if (!Array.isArray(l)) return;
      var temiz = l.filter(function (x) { return x && typeof x.kod === "string" && KOD.test(x.kod) && typeof x.ad === "string"; }).slice(0, 60);
      if (!temiz.length) return;
      bellek.koy("yongastream_diller", JSON.stringify(temiz));
      Dil.yenidenSec();
    },
    // Bilgisayarın seçimi (V.dil) geldi. Değiştiyse ve bu cihaz "bilgisayarla aynı" ise yeni dil seçilir; dinleyici (ayarlar.js) sayfayı yeniler.
    pcSecimiKoy: function (kod) {
      kod = typeof kod === "string" && (kod === "oto" || KOD.test(kod)) ? kod : "oto";
      if (kod === (bellek.al("yongastream_dil_pc") || "oto")) return false;
      bellek.koy("yongastream_dil_pc", kod);
      return Dil.yenidenSec();
    },
    // Bu cihazın kendi seçimi ("" = bilgisayarla aynı, "oto" = bu cihazın sistem dili, ya da kod)
    cihazSecimiKoy: function (kod) {
      bellek.koy("yongastream_dil", kod ? String(kod) : null);
      return Dil.yenidenSec();
    },
    yenidenSec: function () {
      var eski = aktif;
      kur(istenen());
      if (eski === aktif) return false;
      doldur(document);
      dinleyiciler.forEach(function (f) { try { f(aktif); } catch (e) { kayitYaz("hata", "[dil] dil değişimi uygulanamadı: " + (e && e.message)); } });
      return true;
    },
    degisince: function (f) { dinleyiciler.push(f); },
    sorun: function () { return cekirdek.sorun(aktif); },
    bekleyenKayitlar: function () { var l = KAYITLAR.slice(); KAYITLAR.length = 0; return l; }
  };
  // Hazır adlar: programın kendi koyduğu adlar (hazır düğme, sayfa, şablon, cihaz, topuz profili…) kayıtta o anki dilde durur.
  // Kullanıcı adını değiştirmediyse (ad bir dil dosyasındaki kısa yazıyla birebir aynıysa) seçili dilde gösterilir; değilse olduğu gibi.
  // Bütün dillerin kısa yazıları taranır: İngilizce kaydedilmiş "Record" Türkçe cihazda "Kayıt" görünür.
  var hazirHarita = null;
  Dil.hazir = function (ad) {
    if (typeof ad !== "string" || !ad || ad.length > 40) return ad;
    try {
      if (!hazirHarita) {
        hazirHarita = {};
        var kodlar = [ANA].concat(Dil.diller().map(function (d) { return d.kod; }).filter(function (k) { return k !== ANA; }));
        kodlar.forEach(function (kod) {
          var t = cekirdek.getir(kod) || {};
          // Önce programın hazır içerik adları (aynı Türkçe yazı başka yerde başka anlamda olabilir)
          var once = /^(hz\.|a\.kutuphane\.|a\.veri\.|a\.baglanti\.|a\.baslat\.|a\.duzenleyici\.yeniCihaz)/;
          Object.keys(t).sort(function (x, y) { return (once.test(x) ? 0 : 1) - (once.test(y) ? 0 : 1); }).forEach(function (a) {
            var v = t[a];
            if (a === "_dil" || typeof v !== "string" || v.length > 40 || /[{<\n]/.test(v) || hazirHarita[v]) return;
            hazirHarita[v] = a;
          });
        });
      }
      var k = hazirHarita[ad];
      return k ? cekirdek.cevir(aktif, k, null, ad) : ad;
    } catch (e) { return ad; }
  };
  // Sayı seçili dilin biçiminde (ondalık virgül/nokta): basamak verilirse tam o kadar, verilmezse en çok 2
  Dil.sayi = function (x, basamak) {
    var n = +x || 0;
    try { return n.toLocaleString(aktif, basamak == null ? { maximumFractionDigits: 2, useGrouping: false } : { minimumFractionDigits: basamak, maximumFractionDigits: basamak, useGrouping: false }); }
    catch (e) { return basamak == null ? String(n) : n.toFixed(basamak); }
  };
  kur(istenen());
  kok.Dil = Dil;
  kok.T = t;
  try { doldur(document); } catch (e) { /* ekran Türkçe kalır */ }
})(typeof globalThis !== "undefined" ? globalThis : this);
