// yongastream · uyari-soz.js · Uyarı sözünü kurar (iş kartı PB, 4b). Sunucu (sunucu/uyarilar.js, yayına giden uyarı) ve bilgisayardaki
// ayar penceresinin önizlemesi (js/uyarilar.js) AYNI işlevi kullanır: tek yer. DOM kullanmaz; dil.js gibi globalThis'e konur.
//   UyariSoz(olay, kalip, ceviri, dilKodu) → [{ y: yazı, v: vurgulu mu }]
//   kalip boşsa dilin hazır sözü: önce platformun kendi sözü (sunucu.uyari.kalip.<platform kimliği>.<tür>; ör. YouTube'da abonelik
//   "kanala üye oldu"), yoksa ortak söz (sunucu.uyari.kalip.<tür>). {ad} {adet} {tutar} vurgulu parça olur, değeri yoksa düşer.
//   Ad ve mesaj güvenilmeyen metindir: burada sadece yazı olarak taşınır, ekran textContent ile basar.
(function (kok) {
  "use strict";
  function tutarYazi(o, ceviri, dil) {
    if (typeof o.tutar !== "number" || !isFinite(o.tutar)) return "";
    var b = String(o.birim || "");
    if (/^[A-Z]{3}$/.test(b)) { try { return new Intl.NumberFormat(dil || "tr", { style: "currency", currency: b }).format(o.tutar); } catch (x) { /* aşağıda */ } }
    if (/^[a-z]{2,12}$/.test(b)) return ceviri("sunucu.uyari.birim." + b, { sayi: o.tutar });
    return String(o.tutar) + (b ? " " + b.slice(0, 8) : "");
  }
  kok.UyariSoz = function (o, kalip, ceviri, dil) {
    var ad = o.anonim ? ceviri("sunucu.uyari.gizliDestekci") : String(o.kullanici || "").slice(0, 64);
    var adet = typeof o.adet === "number" && o.adet > 0 ? String(o.adet) : "";
    var tutar = tutarYazi(o, ceviri, dil);
    var k = kalip;
    if (!k) {
      var anahtar = o.tur;
      if (o.tur === "abone" && o.adet > 1) anahtar = "aboneAy";
      if (o.tur === "baskin" && !adet) anahtar = "baskinSayisiz";
      if (o.tur === "bagis" && !tutar) anahtar = "bagisTutarsiz";
      var pk = /^[a-z0-9_-]{1,24}$/.test(String(o.platform || "")) ? "sunucu.uyari.kalip." + o.platform + "." + anahtar : "";
      k = pk && ceviri(pk) !== pk ? ceviri(pk) : ceviri("sunucu.uyari.kalip." + anahtar);
    }
    var degerler = { ad: ad, adet: adet, tutar: tutar }, parcalar = [];
    String(k).split(/(\{ad\}|\{adet\}|\{tutar\})/).forEach(function (p) {
      if (!p) return;
      var m = /^\{(ad|adet|tutar)\}$/.exec(p);
      if (m) { if (degerler[m[1]]) parcalar.push({ y: degerler[m[1]], v: true }); }
      else parcalar.push({ y: p });
    });
    return parcalar;
  };
  // Dene ve önizleme için örnek olay (gerçek platform gerekmez). platform: hangi platformun örneği (söz ve bağış birimi ona göre)
  kok.UyariOrnek = function (tur, ceviri, platform) {
    var o = { tur: tur, kullanici: ceviri("sunucu.uyari.ornekAd") };
    if (/^[a-z0-9_-]{1,24}$/.test(String(platform || ""))) o.platform = platform;
    if (tur === "abone") { o.adet = 3; o.metin = ceviri("sunucu.uyari.ornekMesaj"); }
    if (tur === "hediyeAbone") o.adet = 5;
    if (tur === "bagis") {
      // Örnek birim platformun kendisinden (dil dosyası: sunucu.uyari.ornekBirim.<platform>; ör. bit), yoksa dilin para birimi
      var pb = o.platform ? "sunucu.uyari.ornekBirim." + o.platform : "", b = pb && ceviri(pb) !== pb ? ceviri(pb) : ceviri("sunucu.uyari.ornekBirim");
      o.birim = b; o.tutar = /^[A-Z]{3}$/.test(b) ? 50 : 100; o.metin = ceviri("sunucu.uyari.ornekMesaj");
    }
    if (tur === "baskin") o.adet = 12;
    return o;
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
