// yongastream · deneme.js · "Cihazı dene" kipi (iş kartı R): bilgisayardaki Düzenleyici, telefonun gerçek arayüzünü (bu sayfanın
// kendisi) bir çerçevenin içinde ?deneme=1&cihaz=<id>&rol=normal|kilitli|sahip ile açar. Her şeyden önce yüklenir.
// - Sahip sadece görünüştür (Z3-37): sunucu deneme bağlantısını Normal sayar ve hiçbir yazmayı kabul etmez; arayüz Sahip'in gördüğünü gösterir.
// - Sadece aynı adresteki bir pencerenin içinde geçerlidir; tek başına açılan adreste işaret yok sayılır.
// - Tarayıcı depoları (localStorage/sessionStorage) bellekteki bir kopyayla değiştirilir: deneme, bilgisayar penceresinin
//   kayıtlarına (tema, "bu cihaz", ayar yedeği) hiçbir şey yazmaz. Kopya açılışta bilgisayardaki değerlerden alınır (görünüş aynı olsun).
// - Yetki sunucudadır: deneme bağlantısı hiçbir işlem çalıştırmaz, hiçbir şey kaydetmez (sunucu/komutlar.js denemeMesaji).
"use strict";
var DENEME = (function () {
  var p; try { p = new URLSearchParams(location.search); } catch (e) { return null; }
  if (p.get("deneme") !== "1") return null;
  var ust = null;
  try { ust = window.parent !== window && window.parent.location.origin === location.origin ? window.parent : null; } catch (e) { ust = null; }
  if (!ust) return null;
  var cihaz = p.get("cihaz") || "", rol = { kilitli: "kilitli", sahip: "sahip" }[p.get("rol")] || "normal";
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(cihaz)) cihaz = "";
  function bellek(ilk) {
    var d = Object.create(null);
    Object.keys(ilk).forEach(function (k) { d[k] = String(ilk[k]); });
    return {
      getItem: function (k) { k = String(k); return k in d ? d[k] : null; },
      setItem: function (k, v) { d[String(k)] = String(v); },
      removeItem: function (k) { delete d[String(k)]; },
      clear: function () { Object.keys(d).forEach(function (k) { delete d[k]; }); },
      key: function (i) { return Object.keys(d)[i] || null; },
      get length() { return Object.keys(d).length; }
    };
  }
  var kopya = {};
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); kopya[k] = localStorage.getItem(k); } } catch (e) { kopya = {}; }
  delete kopya.yongastream_anahtar;
  delete kopya.yongastream_bolum; // bilgisayarda son açık bölüm (ör. Ayarlar) değil, telefon gibi panelle açılsın (Z3-37)
  kopya.yongastream_uzak = "1";
  if (cihaz) kopya.yongastream_bu_cihaz = cihaz; else delete kopya.yongastream_bu_cihaz;
  var gercek = null; try { gercek = window.localStorage; } catch (e) { /* depo kapalı */ }
  try {
    Object.defineProperty(window, "localStorage", { value: bellek(kopya), configurable: true });
    Object.defineProperty(window, "sessionStorage", { value: bellek({}), configurable: true });
  } catch (e) { /* aşağıda denetlenir */ }
  // Depo değiştirilemediyse deneme açılmaz (bilgisayar penceresinin kayıtları bozulmasın)
  if (gercek && window.localStorage === gercek) { location.replace("about:blank"); return null; }
  return { cihaz: cihaz, rol: rol, ust: ust };
})();
