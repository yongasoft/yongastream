// yongastream · medya.js · Medya kontrolü düğmesi (O7)
"use strict";
// Bilgisayarda o an ne çalıyorsa (tarayıcı, müzik programı, oynatıcı…) panelde tek düğmede: ad, sanatçı, kapak, uygulama,
// süre çubuğu (sarma), önceki / oynat-duraklat / sonraki. Bilgi Windows'un ortak medya bilgisinden gelir (sunucu/medya.js);
// uygulama listesi yok. Durum ve seçili kaynak bütün cihazlarda aynı (sunucudan "medya" mesajı); kapak ayrı mesajla gelir.
// Düğme: gorev { tur: "medya" } (hedef yok). Görünüş Parca.medyaKontrol (parcalar.js).
var MEDYA = { destek: true, secili: "", oturumlar: [] };
var MEDYA_KAPAK = {}, medyaKapakSira = [], medyaSonIstek = 0;

function medyaTekMi(d) { return (d && d.gorev || {}).tur === "medya"; }
function medyaKapakAl(anahtar) { return MEDYA_KAPAK[anahtar] || ""; }
function medyaParcalariGuncelle() {
  document.querySelectorAll(".p-medya").forEach(function (m) { if (m.guncelle && !m.vitrin) m.guncelle(MEDYA); });
}
baglanti.on("medya", function (m) {
  MEDYA = { destek: m.destek !== false, secili: m.secili || "", oturumlar: Array.isArray(m.oturumlar) ? m.oturumlar : [] };
  medyaParcalariGuncelle();
});
baglanti.on("medyaKapak", function (m) {
  if (!m || !m.anahtar) return;
  if (!MEDYA_KAPAK[m.anahtar]) medyaKapakSira.push(m.anahtar);
  MEDYA_KAPAK[m.anahtar] = m.resim || "";
  while (medyaKapakSira.length > 10) delete MEDYA_KAPAK[medyaKapakSira.shift()];
  medyaParcalariGuncelle();
});
// Sunucu, panelde medya düğmesi yoksa (ör. Düzenleyici'de yeni sürüklenmiş, kaydedilmemiş düğme) yoklamaz: çizilince 20 sn'de bir istenir
function medyaIste() {
  if (Date.now() - medyaSonIstek < 20000 || !baglanti.gonder) return;
  if (baglanti.gonder({ tip: "medyaIste" })) medyaSonIstek = Date.now();
}
function medyaIslem(islem, saniye, id) {
  var v = { islem: islem };
  if (id) v.id = id;
  if (islem === "konum") v.saniye = saniye;
  titret();
  return komutGonder("medya", v, "Medya: " + ({ oynatDuraklat: T("a.medya.oynatDuraklat"), sonraki: "sonraki", onceki: T("a.medya.onceki"), konum: "sarma", sec: T("a.medya.kaynakSecildi") }[islem] || islem)).then(function () {}, function () {});
}
// Panel ve Düzenleyici önizlemesi: islevsiz (önizleme) iken düğmeler çalışmaz, sadece görünüş
function medyaParcasi(d, islevsiz) {
  medyaIste();
  var m = Parca.medyaKontrol({ durum: MEDYA, kapak: medyaKapakAl, islevsiz: !!islevsiz,
    islem: function (islem, saniye) { var s = m.oturum(); medyaIslem(islem, saniye, s ? s.id : ""); },
    sec: function (id) { medyaIslem("sec", 0, id); } });
  return m;
}
