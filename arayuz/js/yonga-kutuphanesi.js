// Yonga Kütüphanesi (iş kartı DK, Ek 3; sunucu/yonga-kutuphanesi.js): Türkmorfizm'in kütüphane seçicisini (Parca.kutuphaneSecici)
// sunucuya bağlar. Liste ve dosya sunucudan istenir (telefon sadece sunucunun verdiği kimliği gönderir, yol göndermez ve almaz).
// Kütüphaneden seçme bilgisayarda ve Sahip cihazda (tanım yazabilen; resim/ses seçme yetkisiyle aynı); "Klasörü aç" sadece bilgisayarda.
// Ses efekti makrosu dosyayı yoluyla çalar: bilgisayarda kutuphaneYol(id) sunucudan yolu alır (sadece bilgisayara verilir).
"use strict";
var kutuphaneIstekNo = 0, kutuphaneBekleyen = {};
function kutuphaneIste(m, geri, ms) {
  var no = ++kutuphaneIstekNo;
  m.istek = no;
  var bitti = false, zaman = setTimeout(function () { if (bitti) return; bitti = true; delete kutuphaneBekleyen[no]; geri({ ok: false, hata: T("a.yongaKutuphanesi.alinamadi") }); }, ms || 30000);
  kutuphaneBekleyen[no] = function (c) { if (bitti) return; bitti = true; clearTimeout(zaman); delete kutuphaneBekleyen[no]; geri(c); };
  if (!baglanti.gonder(m)) kutuphaneBekleyen[no]({ ok: false, hata: T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil") });
}
["kutuphaneListe", "kutuphaneDosya", "kutuphaneAc"].forEach(function (tip) {
  baglanti.on(tip, function (m) { var f = m && kutuphaneBekleyen[m.istek]; if (f) f(m); });
});
function kutuphaneYerel() { return !!(baglanti.kimlik && baglanti.kimlik.yerel); }
// base64 → File (tarayıcının kendi dosya seçmesiyle aynı yoldan işlensin)
function kutuphaneDosyasi(c) {
  var ikili = atob(c.veri), b = new Uint8Array(ikili.length);
  for (var i = 0; i < ikili.length; i++) b[i] = ikili.charCodeAt(i);
  return new File([b], c.ad || "dosya", { type: c.mime || "" });
}
// Ses efekti (makro.js): kütüphaneden seçilen sesin bilgisayardaki yolu
function kutuphaneYol(id, geri) {
  kutuphaneIste({ tip: "kutuphaneDosya", id: id, yol: true }, function (c) { geri(c && c.ok && c.yol ? c.yol : "", c && c.hata); });
}
function kutuphaneSesSec(secince) {
  Parca.kutuphaneSecici({ tur: "ses", dosyaIle: false, secince: function (o) {
    kutuphaneYol(o.id, function (y, hata) { if (y) secince(y, o.ad); else toast(hata || T("a.yongaKutuphanesi.alinamadi")); });
  } });
}
Parca.kutuphaneBagla({
  var: function () { return tanimYazar(); },
  ad: function (tur) { return T("a.yongaKutuphanesi.ad") + " · " + T(tur === "ses" ? "a.yongaKutuphanesi.sesler" : "a.yongaKutuphanesi.gorseller"); },
  liste: function (tur, geri) { kutuphaneIste({ tip: "kutuphaneListe", tur: tur }, geri); },
  dosya: function (id, geri) {
    kutuphaneIste({ tip: "kutuphaneDosya", id: id }, function (c) {
      if (!c || !c.ok || typeof c.veri !== "string") return geri(null, c && c.hata);
      try { geri(kutuphaneDosyasi(c)); } catch (x) { geri(null, T("a.yongaKutuphanesi.alinamadi")); }
    }, 60000);
  },
  // "Klasörü aç" sadece bilgisayarda (sunucu da denetler)
  get ac() { return kutuphaneYerel() ? function (tur) { kutuphaneIste({ tip: "kutuphaneAc", tur: tur }, function (c) { if (!c.ok) toast(c.hata || T("a.yongaKutuphanesi.alinamadi")); }); } : null; }
});
