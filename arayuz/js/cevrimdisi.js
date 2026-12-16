// yongastream · cevrimdisi.js · Bilgisayara ulaşılamayınca açılan sayfanın işi (cevrimdisi.html; sw.js verir; C kartı)
// karar 6.12: "ağ değişince telefonda logo ekranında takılı kalıyor; hiç yükleniyor göstergesi yok". Sayfa askıda kalmaz:
//   bağlanıyor (dönen yıldız) → SURE içinde ulaşılamazsa "Bilgisayara ulaşılamıyor" + Tekrar dene; arkada ARALIK'ta bir kendiliğinden
//   yeniden dener → program cevap verince "Yükleniyor…" ve gerçek sayfa açılır (aynı adres yeniden yüklenir).
// Yoklama programın /saglik adresine (sunucu/istekler.js; 204). Görünüş motorun sorun durumu parçası (Parca.durum): satır biçimi
// (motif takımının sekiz köşeli yıldızı, dönerek) ve kart biçimi (kaya resmi + söz + düğme). Yazılar dil motorundan.
// Z7 A (12.12: telefonda yazıların yerine kod adları çıktı): dil motoru dil dosyasını senkron istekle alır; senkron istek service worker'a
//   hiç uğramaz (Chrome), bağlantı yokken düşer ve ekranda anahtar kalır. Bu sayfa dil dosyalarını önce kendisi alır (normal istek →
//   service worker önbellekten verir; DIL_HAZIR, dil/dil.js), sonra motor betiklerini sırayla yükler. Dil dosyası hiç gelmezse
//   (ya da önbellekteki eski dosyada bir yazı yoksa) aşağıdaki kısa yazılar kullanılır: ekranda kod adı görünmez.
"use strict";
(function () {
  var YEDEK = {
    tr: { "a.cevrimdisi.baglaniyor": "Bağlanıyor…", "a.cevrimdisi.ulasilamiyor": "Bilgisayara ulaşılamıyor", // dil-tr
      "a.cevrimdisi.ipucu": "Telefon bilgisayarla aynı Wi-Fi'de mi? Program açık mı?", // dil-tr
      "a.cevrimdisi.tekrarDene": "Tekrar dene", "a.cevrimdisi.yenidenKur": "Bağlantıyı yeniden kur" }, // dil-tr
    en: { "a.cevrimdisi.baglaniyor": "Connecting…", "a.cevrimdisi.ulasilamiyor": "Can't reach the computer",
      "a.cevrimdisi.ipucu": "Is the phone on the same Wi-Fi as the computer? Is the program open?",
      "a.cevrimdisi.tekrarDene": "Try again", "a.cevrimdisi.yenidenKur": "Set up the connection again" }
  };
  var BETIKLER = ["/dil/dil.js", "/turkmorfizm/dil.js", "/turkmorfizm/simgeler.js", "/turkmorfizm/motifler.js", "/turkmorfizm/parcalar.js", "/turkmorfizm/parcalar-durum.js", "/turkmorfizm/parcalar-girdi.js", "/turkmorfizm/parcalar-pencere.js", "/turkmorfizm/parcalar-panel.js", "/turkmorfizm/parcalar-duzen.js", "/turkmorfizm/parcalar-bilgisayar.js"];
  function dilAl(kod) {
    var iptal = typeof AbortController === "function" ? new AbortController() : null;
    var sure = setTimeout(function () { if (iptal) iptal.abort(); }, 3000);
    return fetch("/dil/" + kod + ".json", { signal: iptal ? iptal.signal : undefined }).then(function (y) { return y.ok ? y.json() : null; })
      .catch(function () { return null; }).then(function (h) {
        clearTimeout(sure);
        var t = {}, a;
        for (a in YEDEK[kod]) t[a] = YEDEK[kod][a];
        if (h && typeof h === "object" && !Array.isArray(h)) for (a in h) t[a] = h[a];
        return t;
      });
  }
  function betikYukle(i, bitti) {
    if (i >= BETIKLER.length) return bitti();
    var b = document.createElement("script");
    b.src = BETIKLER[i];
    b.onload = b.onerror = function () { betikYukle(i + 1, bitti); };
    document.body.appendChild(b);
  }
  // Hangi dil gerekir: dil.js'in seçimiyle aynı sırada adaylar (bu cihazın seçimi > bilgisayarın seçimi > sistem dilleri), sadece
  // programın bildirdiği diller (yongastream_diller). Türkçe her zaman; adaylardan en çok üçü alınır (dil.js aralarından seçer).
  function adaylar() {
    var kod = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/, bil = [], l = [], al = function (a) { try { return localStorage.getItem(a) || ""; } catch (e) { return ""; } };
    try { bil = (JSON.parse(al("yongastream_diller") || "null") || []).map(function (x) { return x && x.kod; }); } catch (e) { bil = []; }
    var dil = [al("yongastream_dil"), al("yongastream_dil_pc")];
    try { dil = dil.concat([].slice.call(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""])); } catch (e) { /* yok */ }
    dil.forEach(function (k) {
      k = String(k || "").toLowerCase();
      [k, k.split("-")[0]].forEach(function (x) { if (x !== "tr" && kod.test(x) && bil.indexOf(x) >= 0 && l.indexOf(x) < 0) l.push(x); });
    });
    // Programda olmayan dil: dil.js İngilizce seçer, dosyası da gelsin
    if (!l.length && !dil.some(function (k) { return /^tr\b/i.test(k || ""); })) l.push("en");
    return l.slice(0, 3);
  }
  var kodlar = ["tr"].concat(adaylar());
  Promise.all(kodlar.map(dilAl)).then(function (l) {
    window.DIL_HAZIR = {};
    kodlar.forEach(function (k, i) { window.DIL_HAZIR[k] = l[i]; });
    betikYukle(0, calis);
  });

  function calis() {
    var SURE = 4000, ARALIK = 3000, ARALIK_ARKADA = 30000, YOKLAMA_SURE = 4000; // sekme arka plandayken seyrek (dönünce hemen dener)
    var kok = document.getElementById("cevrimdisi");
    var durum = "", zaman = null, deneniyor = false, basla = Date.now();
    // Sertifika yenilendiyse telefon eskisine güveniyor olabilir: kurulum sayfası yeni sertifikayı yükletir (sunucu/sertifika.js).
    // Kurulum portu service worker'ın adresinde (baslat.js kaydederken verir).
    var kurulumPort = "";
    try {
      var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
      var p = sw ? new URL(sw.scriptURL).searchParams.get("p") || "" : "";
      if (/^\d{1,5}$/.test(p)) kurulumPort = p;
    } catch (e) { /* port yok: düğme de yok */ }

    function goster(d) {
      if (d === durum) return;
      durum = d;
      var o;
      if (d === "ulasilamiyor") {
        o = Parca.durum({ konu: "sunucu", tur: "kopuk", baslik: T("a.cevrimdisi.ulasilamiyor"), alt: T("a.cevrimdisi.ipucu"),
          dugme: { yazi: T("a.cevrimdisi.tekrarDene"), tikla: function () { dene(true); } },
          ikinci: kurulumPort ? { yazi: T("a.cevrimdisi.yenidenKur"), tikla: function () { location.href = "http://" + location.hostname + ":" + kurulumPort + "/kurulum.html?yeni=1"; } } : null });
      } else {
        o = Parca.durum({ bicim: "satir", konu: "sunucu", baslik: d === "yukleniyor" ? T("a.parcalar.yukleniyor") : T("a.cevrimdisi.baglaniyor"), deniyor: true, alt: false });
      }
      kok.replaceChildren(o);
    }
    function dene(elle) {
      clearTimeout(zaman);
      if (deneniyor) return;
      deneniyor = true;
      if (elle === true) basla = Date.now();
      if (elle === true || durum === "") goster("baglaniyor");
      var iptal = typeof AbortController === "function" ? new AbortController() : null;
      var sure = setTimeout(function () { if (iptal) iptal.abort(); }, YOKLAMA_SURE);
      fetch("/saglik", { cache: "no-store", signal: iptal ? iptal.signal : undefined }).then(function (y) {
        clearTimeout(sure);
        if (!y.ok) throw new Error(String(y.status));
        goster("yukleniyor");
        location.reload();
      }).catch(function () {
        clearTimeout(sure);
        deneniyor = false;
        // İlk SURE boyunca "bağlanıyor" kalır (kısa kopmada "ulaşılamıyor" yanıp sönmesin), sonra ulaşılamıyor + arkada yeniden deneme
        if (Date.now() - basla < SURE) { zaman = setTimeout(dene, 1000); return; }
        goster("ulasilamiyor");
        zaman = setTimeout(dene, document.hidden ? ARALIK_ARKADA : ARALIK);
      });
    }
    // Telefon kilitten açılınca, uygulamaya dönülünce ya da ağ gelince beklemeden dener
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && !deneniyor) dene(); });
    window.addEventListener("online", function () { if (!deneniyor) dene(); });
    dene();
  }
})();
