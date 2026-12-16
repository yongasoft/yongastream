// yongastream · hata-yakalayici.js · Arayüzün hatalarını bilgisayardaki sürekli günlüğe yollar (HG 1. parça)
"use strict";
// Bilgisayardaki pencerede ve her telefonda/tablette çalışır; kayit.js, baglanti.js ve ortak.js'ten SONRA yüklenir.
// Yakalananlar: sayfa hatası, reddedilen söz, bölüm çizimi ve mesaj dinleyicisi hataları (arayuzHatasi'ya düşen her şey),
// konsol hatası, cevap gelmeyen komut (zaman aşımı), kopan bağlantı. Sunucunun reddettiği komutu sunucu kendisi yazar.
// Her kayıtla "az önce ne oldu" izi gider: açılan bölüm, basılan düğmenin adı (içerik değil, adım) ve hgOrtam (bölüm, pencere boyu,
// tema, dil, sürüm, cihaz türü). Yazılar burada kurulmaz: sadece olay türü ve hatanın kendi sözü gider, günlük satırını sunucu yazar
// (sunucu/hata-gunlugu.js; boy ve hız sınırı orada). Bağlı değilken en fazla 20 kayıt bekler, bağlanınca gider. Dışarı hiçbir şey gitmez.
(function () {
  if (window.hataYakalayiciKurulu) return; // iki kez yüklenirse ikinci kez sarmaz
  window.hataYakalayiciKurulu = true;
  var IZ = [], BEKLEYEN = [], SON_GIDEN = {}, bekleyenHata = null, gonderiyor = false;
  var IZ_SAYI = 12, BEKLEME_SINIRI = 20, TEKRAR_MS = 10000;

  function hgKisa(x, n) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, n); }
  function hgAdim(a) {
    a = hgKisa(a, 60); if (!a) return;
    var s = IZ[IZ.length - 1];
    if (s && s.a === a) { s.n++; return; }
    IZ.push({ a: a, n: 1 }); if (IZ.length > IZ_SAYI) IZ.shift();
  }
  function hgIzListesi() { return IZ.map(function (x) { return x.n > 1 ? x.a + " x" + x.n : x.a; }); }
  function hgCihazTuru() {
    if (typeof baglanti !== "undefined" && baglanti.kimlik && baglanti.kimlik.yerel) return "bilgisayar";
    var k = Math.min(screen.width || 0, screen.height || 0), dokunmatik = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    return !dokunmatik ? "bilgisayar" : k >= 600 ? "tablet" : "telefon";
  }
  function hgOrtam() {
    var h = document.documentElement;
    return {
      bolum: typeof aktifBolum !== "undefined" ? hgKisa(aktifBolum, 40) : "",
      pencere: innerWidth + "x" + innerHeight,
      tema: hgKisa(h.getAttribute("data-tema"), 40),
      dil: hgKisa(h.getAttribute("lang"), 10),
      surum: typeof baglanti !== "undefined" && baglanti.kimlik ? hgKisa(baglanti.kimlik.surum, 20) : "",
      cihaz: hgCihazTuru()
    };
  }
  function hgYolla(k) {
    if (typeof baglanti === "undefined" || typeof baglanti.gonder !== "function") return false;
    try { return baglanti.gonder(k) !== false; } catch (e) { return false; }
  }
  // Aynı söz 10 sn içinde bir kez gider (hata döngüsünde sunucu ve bağlantı yorulmasın; asıl sınır sunucuda)
  function hgKaydet(tur, olay, mesaj, yer, ek) {
    if (gonderiyor) return; // kendi hatası döngüye girmesin
    gonderiyor = true;
    try {
      mesaj = hgKisa(mesaj, 300);
      var anahtar = olay + "|" + mesaj, simdi = Date.now();
      if (SON_GIDEN[anahtar] && simdi - SON_GIDEN[anahtar] < TEKRAR_MS) return;
      SON_GIDEN[anahtar] = simdi;
      var k = { tip: "hataKaydi", tur: tur, olay: olay, mesaj: mesaj, yer: hgKisa(yer, 120), ek: String(ek == null ? "" : ek).slice(0, 1200), iz: hgIzListesi(), ortam: hgOrtam() };
      if (!hgYolla(k)) { BEKLEYEN.push(k); if (BEKLEYEN.length > BEKLEME_SINIRI) BEKLEYEN.shift(); }
    } catch (e) { /* yakalayıcı hiçbir zaman programı bozmaz */ }
    finally { gonderiyor = false; }
  }
  function hgBekleyenleriYolla() {
    while (BEKLEYEN.length) { if (!hgYolla(BEKLEYEN[0])) return; BEKLEYEN.shift(); }
  }
  function hgYigin(h) { return h && h.stack ? String(h.stack).split("\n").slice(0, 8).join(" <- ") : ""; }

  // 1) arayuzHatasi'ya düşen her şey (sayfa hatası, reddedilen söz, bölüm çizimi, mesaj dinleyicisi, tema): kayit.js ve ortak.js
  //    önce arayuzHatasi(söz), hemen ardından kayitEkle("hata", etiket, yığın) der; ikisi birleştirilip bir sonraki adımda gider.
  //    Sayfa hatası ve reddedilen sözde aşağıdaki dinleyiciler türü, yeri ve yığını ekler.
  function hgBekleyeniYolla() {
    var b = bekleyenHata; bekleyenHata = null;
    if (!b) return;
    // Etiket hatanın sözünü zaten içeriyorsa ("Sayfa hatası: …") söz bir daha yazılmaz
    hgKaydet("hata", b.olay, b.etiket && b.etiket.indexOf(b.mesaj) >= 0 ? b.etiket : (b.etiket ? b.etiket + ": " : "") + b.mesaj, b.yer, b.ek);
  }
  if (typeof arayuzHatasi === "function") {
    var eskiArayuzHatasi = arayuzHatasi;
    arayuzHatasi = function (mesaj) {
      try {
        hgBekleyeniYolla(); // önceki hata hâlâ bekliyorsa önce o gider (art arda iki hata birbirine karışmasın)
        bekleyenHata = { olay: "diger", mesaj: hgKisa(mesaj, 300), etiket: "", yer: "", ek: "" };
        setTimeout(hgBekleyeniYolla, 0);
      } catch (e) { /* önemsiz */ }
      return eskiArayuzHatasi.apply(this, arguments);
    };
    // Sayfa yüklenirken (bu dosyadan önce) düşen hatalar da gitsin
    try { (typeof ARAYUZ_HATALARI !== "undefined" ? ARAYUZ_HATALARI : []).forEach(function (m) { hgKaydet("hata", "sayfaHatasi", m, "", ""); }); } catch (e) { /* önemsiz */ }
  }
  if (typeof kayitEkle === "function") {
    var eskiKayitEkle = kayitEkle;
    kayitEkle = function (tur, mesaj, ek) {
      try { if (tur === "hata" && bekleyenHata && !bekleyenHata.etiket) { bekleyenHata.etiket = hgKisa(mesaj, 120); if (!bekleyenHata.ek) bekleyenHata.ek = hgKisa(ek, 1200); } } catch (e) { /* önemsiz */ }
      return eskiKayitEkle.apply(this, arguments);
    };
  }
  window.addEventListener("error", function (e) {
    if (!bekleyenHata) return;
    bekleyenHata.olay = "sayfaHatasi";
    bekleyenHata.yer = (e.filename || "").split("/").pop() + ":" + e.lineno + ":" + e.colno;
    bekleyenHata.ek = hgYigin(e.error) || bekleyenHata.ek;
  });
  window.addEventListener("unhandledrejection", function (e) {
    if (!bekleyenHata) return;
    bekleyenHata.olay = "soz";
    bekleyenHata.ek = hgYigin(e.reason) || bekleyenHata.ek;
  });

  // 2) Konsol hatası
  if (window.console && typeof console.error === "function") {
    var eskiConsoleError = console.error;
    console.error = function () {
      try { hgKaydet("hata", "konsol", Array.prototype.map.call(arguments, function (x) { return x && x.message ? x.message : typeof x === "object" ? "[nesne]" : String(x); }).join(" "), "", ""); } catch (e) { /* önemsiz */ }
      return eskiConsoleError.apply(console, arguments);
    };
  }

  if (typeof baglanti !== "undefined") {
    // 3) Cevap gelmeyen komut (zaman aşımı): sunucu bunu göremez, arayüz yazar. Reddedilen komutu sunucu yazar.
    if (typeof baglanti.komut === "function") {
      var eskiKomut = baglanti.komut;
      baglanti.komut = function (tur, veri) {
        hgAdim("komut:" + hgKisa(tur, 32));
        return eskiKomut.apply(this, arguments).catch(function (h) {
          try { if (typeof T === "function" && h && h.message === T("a.baglanti.cevapVermedi")) hgKaydet("uyari", "zamanAsimi", hgKisa(tur, 40), "", ""); } catch (e) { /* önemsiz */ }
          throw h;
        });
      };
    }
    // 4) Kopan / yeniden kurulan bağlantı: koptuğu an yazılamaz; kayıt bekler, bağlanınca gider
    if (typeof baglanti.on === "function") {
      baglanti.on("sunucu", function (bagli) {
        if (bagli === false) { hgAdim("baglanti:koptu"); hgKaydet("uyari", "baglanti", "sunucu", "", ""); }
      });
      baglanti.on("kimlik", function () { hgAdim("baglanti:kuruldu"); hgBekleyenleriYolla(); });
    }
  }

  // "Az önce ne oldu" izi: açılan bölüm ve basılan düğmenin adı
  if (typeof bolumAc === "function") {
    var eskiBolumAc = bolumAc;
    bolumAc = function (ad) { hgAdim("bolum:" + hgKisa(ad, 30)); return eskiBolumAc.apply(this, arguments); };
  }
  document.addEventListener("click", function (e) {
    try {
      var d = e.target && e.target.closest && e.target.closest("button, [role=button], a, summary, input[type=checkbox], select");
      if (!d) return;
      hgAdim("dugme:" + hgKisa(d.getAttribute("aria-label") || d.getAttribute("title") || d.id || d.textContent, 40));
    } catch (x) { /* önemsiz */ }
  }, true);

  // Sessiz arayüz sorunları (HG 2. parça; tıklama bekçisinin canlıdaki karşılığı). Her tür dakikada en çok bir kez yazılır.
  //   donma: 1 sn'lik nabız 4 sn'den geç gelir (uzun iş arayüzü kilitledi; arka plandaki sekme sayılmaz)
  //   ciftPencere: aynı adlı iki pencere aynı anda açık · karartma: içinde görünen pencere olmayan karartma 5 sn'den uzun kaldı
  //   bolum: bir bölüm hata yalıtımına düştü ("Bölüm açılamadı" kutusu; ortak.js bolumHataGoster)
  //   Cevapsız düğme: komutun zaman aşımı zaten "zamanAsimi" olarak gider (yukarıda 3).
  // Pencere adları günlüğe gitmez (kullanıcının yazdığı ad içerebilir): sadece sayı.
  var SESSIZ_SON = {};
  function hgSessiz(olay, mesaj, ek) {
    var s = Date.now(); if (SESSIZ_SON[olay] && s - SESSIZ_SON[olay] < 60000) return;
    SESSIZ_SON[olay] = s; hgKaydet("uyari", olay, mesaj, "", ek);
  }
  var nabiz = Date.now();
  document.addEventListener("visibilitychange", function () { nabiz = Date.now(); });
  setInterval(function () {
    var s = Date.now(), gecikme = s - nabiz - 1000; nabiz = s;
    if (gecikme > 3000 && !document.hidden) hgSessiz("donma", "", Math.round(gecikme / 100) / 10 + " sn"); // dil-tr: günlüğe giden söz
  }, 1000);
  function hgGorunur(e) { return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; }
  var karartmaIlk = 0;
  setInterval(function () {
    try {
      var acik = [].filter.call(document.querySelectorAll('[aria-modal="true"]'), hgGorunur), adlar = {}, cift = 0;
      acik.forEach(function (p) { var a = p.getAttribute("aria-label") || ""; if (a) { adlar[a] = (adlar[a] || 0) + 1; if (adlar[a] === 2) cift++; } });
      if (cift) hgSessiz("ciftPencere", "", String(cift));
      var bos = acik.filter(function (p) { return ![].some.call(p.children, hgGorunur); });
      if (!bos.length) karartmaIlk = 0;
      else if (!karartmaIlk) karartmaIlk = Date.now();
      else if (Date.now() - karartmaIlk > 5000) hgSessiz("karartma", "", String(bos.length));
    } catch (e) { /* yakalayıcı programı bozmaz */ }
  }, 2000);
  if (typeof bolumHataGoster === "function") {
    var eskiBolumHataGoster = bolumHataGoster;
    bolumHataGoster = function (ad) {
      try { if (bekleyenHata) bekleyenHata.olay = "bolum"; else hgSessiz("bolum", "", hgKisa(ad, 30)); } catch (e) { /* önemsiz */ }
      return eskiBolumHataGoster.apply(this, arguments);
    };
  }

  // "Bir şey ters gitti" (HG 2. parça): kullanıcı işaret koyar; günlüğe o anın izi (son basılanlar, açılan bölümler) ve ortamıyla
  // yazılır, "Sorun bildir" dosyasına da girer. Bilgisayarda pencere çubuğundaki simge ve Ctrl+Shift+H; telefonda Ayarlar'da.
  window.tersGittiIsaretle = function () {
    var k = { tip: "hataKaydi", tur: "uyari", olay: "isaret", mesaj: "Bir şey ters gitti", yer: "", ek: "", iz: hgIzListesi(), ortam: hgOrtam() }; // dil-tr: günlüğe giden söz
    var gitti = hgYolla(k);
    if (!gitti) { BEKLEYEN.push(k); if (BEKLEYEN.length > BEKLEME_SINIRI) BEKLEYEN.shift(); }
    if (typeof kaydedildi === "function" && typeof T === "function") kaydedildi(T(gitti ? "a.tersGitti.kaydedildi" : "a.tersGitti.bekliyor"));
  };
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.shiftKey && !e.altKey && (e.key === "H" || e.key === "h")) { e.preventDefault(); window.tersGittiIsaretle(); }
  });
})();
