// yongastream · olay-bildirim.js · Platform olaylarının kısa bildirimi ve anahtarları (iş kartı PB, 4a; sunucu/olay-bildirim.js)
"use strict";
// Takip, abone, hediye abone, bağış/bit gelince telefonda ve bilgisayarda kısa bildirim (Parca.bildirim; bilgisayarda zilin listesine de
// düşer). Sohbet bölümü açık olmasa da: satırlar "sohbet" mesajıyla her zaman gelir; hangisinin bildirileceğini sunucu "bildir"
// işaretiyle söyler (bütün cihazlar aynı kararı görür). Olay yağmurunda bildirimler toplanır: en çok OB_ARA ms'de bir, birden çoksa
// tek bildirimde sayılarıyla. Platformu adıyla bilmez (S6 karşılık satırı platformun kendi tanıtımından). Anahtarlar Ayarlar → Platformlar → Olay bildirimleri: bilgisayar ve Sahip
// değiştirir, öbürleri durumu görür. Anlatım Rehber → Sohbet.
var OB = { ayar: null, yazabilir: false, bekleyen: [], z: null, son: 0 };
var OB_TURLER = ["takip", "abone", "hediyeAbone", "bagis", "baskin"], OB_SIMGE = { takip: "kalp", abone: "yildiz", hediyeAbone: "yildiz", bagis: "kahve", baskin: "canli" };
var OB_ARA = 1500, OB_SURE = 3000, OB_BEKLE = 300;

baglanti.on("kimlik", function () { if (baglanti.gonder) baglanti.gonder({ tip: "olayBildirimIste" }); });
baglanti.on("olayBildirim", function (m) {
  OB.ayar = m.ayar || null; OB.yazabilir = !!m.yazabilir;
  if (aktifBolum === "ayar" && ayarGrup === "platform") bolumKoru("ayar", olayBildirimCiz);
});
baglanti.on("olayBildirimSonuc", function (m) { if (!m.ok && m.hata) toast(m.hata); });

// Gelen satırlardan "bildir" işaretlileri sıraya al (girişteki bütün liste "hepsi" bildirilmez: sadece yeni gelenler)
baglanti.on("sohbet", function (m) {
  if (!Array.isArray(m.yeni)) return;
  var l = m.yeni.filter(function (s) { return s && s.bildir === true && OB_TURLER.indexOf(s.tur) >= 0; });
  if (!l.length) return;
  OB.bekleyen = OB.bekleyen.concat(l).slice(-200);
  if (!OB.z) OB.z = setTimeout(olayBildir, Math.max(OB_BEKLE, OB.son + OB_ARA - Date.now()));
});
function olayBildir() {
  OB.z = null;
  var l = OB.bekleyen; OB.bekleyen = [];
  if (!l.length) return;
  OB.son = Date.now();
  var metin;
  if (l.length === 1) metin = T("a.olayBildirim.tek", { ad: sohbetAd(l[0]), olay: sohbetOlayYazi(l[0]) });
  else {
    var say = {};
    l.forEach(function (s) { say[s.tur] = (say[s.tur] || 0) + 1; });
    metin = T("a.olayBildirim.toplu", { liste: OB_TURLER.filter(function (t) { return say[t]; }).map(function (t) { return T("a.olayBildirim.sayi." + t, { sayi: say[t] }); }).join(", ") });
  }
  Parca.bildirim(metin, { sure: OB_SURE });
}

// S6: anahtarın altında bağlı platformlarda bu olayın adı ("Twitch: abone · YouTube: kanal üyeliği"). Platformu adıyla bilmez: platform
// kendini tanıtırken verdiği olay türlerinden (BG.liste[].olaylar) ve kimliğine göre dil anahtarından (a.olayKarsilik.<kimlik>.<tür>);
// anahtarı yoksa olayın ortak adı. Bağlı platform yoksa satır yok. Anahtar uyarı ekranını da yönetir (4b; Rehber → Uyarılar).
function obKarsilik(t) {
  if (typeof BG === "undefined" || !BG || !Array.isArray(BG.liste)) return "";
  return BG.liste.filter(function (b) { return (b.giris ? b.giris.durum === "bagli" : b.acik && b.durum === "bagli") && (b.olaylar || []).indexOf(t) >= 0; }).map(function (b) {
    var k = "a.olayKarsilik." + b.id + "." + t, y = T(k);
    return b.ad + ": " + (y && y !== k ? y : T("a.olayBildirim.tur." + t).toLocaleLowerCase(Dil.aktif()));
  }).join(" · ");
}
// Ayarlar → Platformlar → Olay bildirimleri
function olayBildirimCiz() {
  var kap = $("olayBildirimIcerik"); if (!kap) return;
  kap.textContent = "";
  // "Cihazı dene" bağlantısına durum gelmez: hep "Yükleniyor" kalmasın (foto-klip.js gibi)
  // Şifresiz bağlantıya da gelmez; kilidi sonradan açılan cihaz burada ister (KU 2)
  if (!OB.ayar) {
    if (baglanti.kimlik && baglanti.kimlik.deneme) kap.appendChild(el("p", { sinif: "bilgi", metin: T("sunucu.denemeCalismaz") }));
    else if (!widgetAlabilir()) kap.appendChild(Parca.bos({ simge: "zil", baslik: T("a.widgetlar.sifreliBaglantiGerekli") }));
    else { kap.appendChild(Parca.yukleniyor(2)); if (baglanti.gonder) baglanti.gonder({ tip: "olayBildirimIste" }); }
    return;
  }
  OB_TURLER.forEach(function (t) {
    var ad = T("a.olayBildirim.tur." + t), acik = OB.ayar[t] !== false;
    var sag = OB.yazabilir
      ? Parca.anahtar({ acik: acik, etiket: ad, degisince: function (v) { var a = {}; a[t] = v; if (baglanti.gonder) baglanti.gonder({ tip: "olayBildirimAyar", ayar: a }); } })
      : Parca.rozet(acik ? T("a.olayBildirim.acik") : T("a.olayBildirim.kapali"), acik ? "iyi" : "", true);
    kap.appendChild(Parca.satir({ simge: OB_SIMGE[t], ad: ad, alt: obKarsilik(t) || undefined, sag: sag }));
  });
}
