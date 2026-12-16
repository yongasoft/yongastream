// yongastream · hakkinda.js · Ayarlar → Genel → Hakkında (sadece bilgisayar): sürüm, yeni sürüm haberi, lisans, kullanılan parçalar, gizlilik, iletişim
"use strict";
// Metinler programın kendi dosyalarıdır (LICENSE, THIRD-PARTY-LICENSES.md; sunucu/istekler.js BELGELER); burada yorumlanmaz, gösterilir.
var LISANS_ADI = "PolyForm Noncommercial License 1.0.0 + YongaSoft Additional Terms"; // LICENSE'taki adlar, çevrilmez

// Markdown işaretleri düz yazıya: başlık ve kod işareti kalkar, tablo satırı "ad · sürüm · lisans · hak sahibi" olur
function belgeDuzYazi(metin) {
  return metin.replace(/\r/g, "").split("\n").filter(function (s) { return !/^\|[-| ]+\|$/.test(s); }).map(function (s) {
    if (/^\|.*\|$/.test(s)) s = s.slice(1, -1).split("|").map(function (x) { return x.trim(); }).join(" · ");
    return s.replace(/^#+ /, "").replace(/`/g, "");
  }).join("\n");
}
function belgeAc(baslik, adres, duzelt) {
  fetch(adres, { cache: "no-store" }).then(function (y) { if (!y.ok) throw new Error(String(y.status)); return y.text(); }).then(function (metin) {
    Parca.pencere({ baslik: baslik, carpi: true, genis: true,
      icerik: [el("div", { sinif: "ks-liste p-akis-ic p-akis-metin p-secilir", tabindex: "0", lang: "en", metin: duzelt ? duzelt(metin) : metin })],
      dugmeler: [{ yazi: T("a.ayarMenusu.kapat") }] });
  }).catch(function () { toast(T("a.hakkinda.acilamadi")); });
}
var GIZLILIK_SAYFASI = { tr: "https://github.com/yongasoft/yongastream/blob/main/PRIVACY.tr.md", en: "https://github.com/yongasoft/yongastream/blob/main/PRIVACY.md" }; // sayfanın iki dili var
// "Yeni sürüm var" (sunucu/surum-bildirimi.js, YD C): program sadece haber verir; indirme sayfası sabit adrestir, normal tarayıcıda açılır
var SURUM_SAYFASI = "https://github.com/yongasoft/yongastream/releases", SURUM = null;
function surumSatirlari() {
  if (!SURUM) return [];
  return [SURUM.yeni ? Parca.satir({ ad: T("a.hakkinda.yeniSurum", { surum: SURUM.yeni }), sag: [Parca.dugme({ yazi: T("a.hakkinda.indirmeSayfasi"), simge: "site", tur: "ana", tikla: function () { window.open(SURUM_SAYFASI, "_blank", "noopener"); } })] }) : null,
    Parca.satir({ ad: T("a.hakkinda.haberVer"), sag: [Parca.anahtar({ acik: SURUM.acik, etiket: T("a.hakkinda.haberVer"), degisince: function (v) { if (!baglanti.gonder({ tip: "surumAyar", acik: v })) hakkindaCiz(); } })] })].filter(Boolean);
}
baglanti.on("surumDurumu", function (m) {
  SURUM = { acik: m.acik === true, yeni: /^[0-9.]{5,20}$/.test(m.yeni || "") ? m.yeni : "" };
  hakkindaCiz();
  if (m.bildir && SURUM.yeni) bildirimEkle("uyari", T("a.hakkinda.yeniSurumBildirim", { surum: SURUM.yeni, yer: [T("h.genel.ayarlar"), T("a.mikser.genel"), T("h.genel.hakkinda")].join(" → ") }));
});
function hakkindaCiz() {
  var k = baglanti.kimlik, kap = $("hakkindaIcerik"); if (!k || !k.surum || !kap) return;
  kap.replaceChildren.apply(kap, [].concat(
    Parca.satir({ ad: T("a.ayarlar.surumSatiri", { surum: k.surum }), alt: "YongaSoft", sag: k.asama === "beta" ? [Parca.rozet(T("a.ayarlar.asamaBeta"))] : [] }),
    surumSatirlari(),
    Parca.satir({ ad: T("a.hakkinda.lisans"), alt: LISANS_ADI, sag: [Parca.dugme({ yazi: T("a.hakkinda.lisansOku"), tikla: function () { belgeAc(T("a.hakkinda.lisans"), "/lisans.txt"); } })] }),
    Parca.satir({ ad: T("a.hakkinda.parcalar"), sag: [Parca.dugme({ yazi: T("a.hakkinda.listeyiOku"), tikla: function () { belgeAc(T("a.hakkinda.parcalar"), "/lisans-parcalar.txt", belgeDuzYazi); } })] }),
    Parca.satir({ ad: T("a.hakkinda.gizlilik"), sag: [Parca.dugme({ yazi: T("a.hakkinda.gizlilikAc"), simge: "site", tikla: function () { window.open(Dil.aktif() === "tr" ? GIZLILIK_SAYFASI.tr : GIZLILIK_SAYFASI.en, "_blank", "noopener"); } })] }),
    Parca.satir({ ad: T("a.hakkinda.iletisim"), alt: el("div", { sinif: "bilgi p-secilir", metin: GERI_BILDIRIM_ADRESI }) })));
}
baglanti.on("kimlik", function () { hakkindaCiz(); if (pcPencere() && !SOHBET_PENCERESI && baglanti.gonder) baglanti.gonder({ tip: "surumIste" }); }); // zili olan pencere: haber buraya gelir
