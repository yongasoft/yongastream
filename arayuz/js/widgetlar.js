// yongastream · widgetlar.js · Görev çubuğu + widget'lar (5. iş)
"use strict";
// Windows'taki görev çubuğu gibi: açık programların simgeleri + kısa göstergeler (CPU, RAM, yayın). İki yerde görünür:
//   - panelde "Görev çubuğu" düğmesi (gorev { tur: "gorevCubugu" }, hedef yok; Parca.gorevCubugu),
//   - Panel merkezinde "Bilgisayar" başlığı altında.
// Basınca "Bilgisayar" sayfası açılır (Parca.altSayfa): her widget bir kart (Parca.widgetKart). Sadece bilgi; öne getirme/kapatma yok.
// Veri: sunucu/widgetlar.js (CPU, RAM, disk, ağ, açık programlar: sadece ad + simge, pencere başlığı yok). OBS yayın sağlığı
// zaten cihazda olan OBS istatistiklerinden (panel.js IST, gostergeIcerik). Yoklama sadece biri bakarken: görev çubuğu ekrandayken
// ya da Bilgisayar sayfası açıkken 8 sn'de bir "widgetIste" gider; bakan yoksa sunucu okumaz.
// Hangi widget görünsün ve sırası: V.gorevCubugu = { sira: [id], gizli: [id] } (ortak ayar; bütün cihazlarda aynı). Ayarı
// bilgisayar ya da Sahip cihaz değiştirir (Ayarlar → Genel → Görev çubuğu); sunucu komutlar.js vGecerli ile doğrular.
//
// YENİ WIDGET EKLEMEK (1.1: izleyici sayısı, takipçi, sohbet…): bu dosyanın sonundaki hazır widget'lar gibi
//   widgetEkle({ id, ad, simge, kaynak, kart(veri) → { ana, alt, yuzde, seviye, ogeler } | null, kisa(veri) → { simge, yazi, seviye } | null, genis })
//   id: kısa kimlik (a-z ile başlar, harf/rakam; V.gorevCubugu'da bu kimlik durur) · kaynak: sunucudaki widgetKaynagiEkle kimliği
//   (sunucu/widgetlar.js başındaki açıklama); verisi cihazda olan widget kaynak vermez, kart()/kisa() kendisi okur ve veri null gelir.
//   kart() null dönerse widget o an gösterilmez · kisa() görev çubuğundaki kısa gösterge (null: çubukta yok) · genis: kart tam satır.
//   Görünürlük/sıra listesi yeni widget'ı kendiliğinden alır.
var WIDGETLAR = [];
var WIDGET_VERI = {}, WIDGET_SIMGE = {}, widgetSonIstek = 0, widgetSayfasi = null;
var WIDGET_YAZI = { baslik: T("h.genel.bilgisayar"), cubuk: T("h.genel.gorevCubugu") };

function widgetEkle(w) {
  if (!w || !/^[a-z][a-zA-Z0-9]{1,23}$/.test(w.id || "") || WIDGETLAR.some(function (x) { return x.id === w.id; })) return;
  WIDGETLAR.push(w);
}
function gorevCubuguMu(d) { return (d && d.gorev || {}).tur === "gorevCubugu"; }
function gorevCubuguAyari() { var g = V.gorevCubugu || {}; return { sira: Array.isArray(g.sira) ? g.sira : [], gizli: Array.isArray(g.gizli) ? g.gizli : [] }; }
// Ayardaki sıraya göre bütün widget'lar (sırada olmayan yeni widget'lar sona)
function widgetSirali() {
  var s = gorevCubuguAyari().sira;
  return WIDGETLAR.slice().sort(function (a, b) {
    var i = s.indexOf(a.id), j = s.indexOf(b.id);
    return (i < 0 ? 999 + WIDGETLAR.indexOf(a) : i) - (j < 0 ? 999 + WIDGETLAR.indexOf(b) : j);
  });
}
function widgetGorunur() { var gz = gorevCubuguAyari().gizli; return widgetSirali().filter(function (w) { return gz.indexOf(w.id) < 0; }); }
function widgetVeri(w) { return w.kaynak ? (WIDGET_VERI[w.kaynak] === undefined ? null : WIDGET_VERI[w.kaynak]) : null; }
function widgetHesap(w, ad) { try { return w[ad] ? w[ad](widgetVeri(w)) : null; } catch (e) { return null; } }
// Veri sadece bilgisayara ve şifreli bağlantıya gelir ("Cihazı dene" bağlantısına gelmez: boş kutu durmasın; Z3-37)
function widgetAlabilir() { var k = baglanti.kimlik; return !!(k && !k.deneme && (k.yerel || !k.sifresiz)); }

// ---- Sunucudan veri ----
baglanti.on("widget", function (m) {
  if (!m || typeof m.id !== "string") return;
  WIDGET_VERI[m.id] = m.veri;
  widgetleriGuncelle();
});
baglanti.on("widgetSimge", function (m) {
  if (!m || !m.anahtar) return;
  WIDGET_SIMGE[m.anahtar] = m.resim || "";
  widgetleriGuncelle();
});
baglanti.on("istatistik", function () { widgetleriGuncelle(); });
// Biri bakıyorsa (görev çubuğu ekranda ya da Bilgisayar sayfası açık) görünen widget'ların kaynakları istenir
function widgetBakiliyor() { return !!widgetSayfasi || !!document.querySelector(".p-gorev-cubugu:not(.vitrin)"); }
function widgetIste(zorla) {
  if (!baglanti.gonder || !widgetAlabilir() || document.hidden) return;
  if (!zorla && Date.now() - widgetSonIstek < 8000) return;
  var ids = [];
  widgetGorunur().forEach(function (w) { if (w.kaynak && ids.indexOf(w.kaynak) < 0) ids.push(w.kaynak); });
  if (ids.length && baglanti.gonder({ tip: "widgetIste", ids: ids })) widgetSonIstek = Date.now();
}
setInterval(function () { if (widgetBakiliyor()) widgetIste(false); }, 2000);
document.addEventListener("visibilitychange", function () { if (!document.hidden && widgetBakiliyor()) widgetIste(true); });

// ---- Görev çubuğu ----
function gorevCubuguDurumu() {
  var pw = WIDGETLAR.filter(function (w) { return w.id === "programlar"; })[0], gorunur = widgetGorunur();
  var programlar = pw && gorunur.indexOf(pw) >= 0 ? (widgetVeri(pw) || []) : [];
  var gostergeler = [];
  gorunur.forEach(function (w) { var k = widgetHesap(w, "kisa"); if (k) gostergeler.push(k); });
  return { programlar: programlar.map(function (p) { return { ad: p.ad, resim: WIDGET_SIMGE[p.simge] || "" }; }), gostergeler: gostergeler };
}
// Panel düğmesi ve Düzenleyici önizlemesi: islevsiz iken basınca bir şey olmaz
function gorevCubuguParcasi(d, islevsiz) {
  var c = Parca.gorevCubugu(Object.assign({ islevsiz: !!islevsiz, dokun: widgetSayfasiAc }, gorevCubuguDurumu()));
  if (!islevsiz) widgetIste(false);
  return c;
}
function widgetleriGuncelle() {
  var dur = null;
  document.querySelectorAll(".p-gorev-cubugu").forEach(function (c) { if (c.guncelle && !c.classList.contains("vitrin")) { dur = dur || gorevCubuguDurumu(); c.guncelle(dur); } });
  if (widgetSayfasi) widgetSayfasiDoldur();
}

// ---- Bilgisayar sayfası (widget kartları) ----
function widgetSayfasiAc() {
  if (widgetSayfasi) return;
  titret();
  var kap = el("div", { sinif: "p-widgetler" });
  widgetSayfasi = { kap: kap, kartlar: {} };
  widgetSayfasi.perde = Parca.altSayfa({ baslik: WIDGET_YAZI.baslik, sinif: "widget-sayfasi", icerik: [kap], kapaninca: function () { widgetSayfasi = null; } });
  widgetIste(true);
  widgetSayfasiDoldur();
}
function widgetSayfasiDoldur() {
  var s = widgetSayfasi; if (!s) return;
  var goster = [];
  widgetGorunur().forEach(function (w) { var k = widgetHesap(w, "kart"); if (k) goster.push([w, k]); });
  var sira = goster.map(function (x) { return x[0].id; }).join(",");
  if (sira !== s.sira) {
    s.sira = sira; s.kartlar = {}; s.kap.textContent = "";
    goster.forEach(function (x) {
      var k = Parca.widgetKart(Object.assign({ ad: x[0].ad, simge: x[0].simge }, x[1]));
      if (x[0].genis) k.classList.add("genis");
      s.kartlar[x[0].id] = k; s.kap.appendChild(k);
    });
    if (!goster.length) s.kap.appendChild(Parca.bos({ simge: "kartlar", baslik: widgetAlabilir() ? T("a.widgetlar.bilgiBekleniyor") : T("a.widgetlar.sifreliBaglantiGerekli") }));
    return;
  }
  goster.forEach(function (x) { var k = s.kartlar[x[0].id]; if (k) { k.guncelle(x[1]); if (x[0].genis) k.classList.add("genis"); } });
}

// ---- Panel merkezi: "Bilgisayar" başlığı + görev çubuğu (kilitli cihazda ve şifresiz bağlantıda yok) ----
if (typeof MERKEZ_EKLERI !== "undefined") MERKEZ_EKLERI.push(function () {
  var g = typeof cihazGorevi === "function" ? cihazGorevi() : null;
  if ((g && g.kilit) || !widgetAlabilir() || !widgetGorunur().length) return null;
  var c = Parca.gorevCubugu(Object.assign({ dokun: function () { if (typeof merkezKapat === "function") merkezKapat(); widgetSayfasiAc(); } }, gorevCubuguDurumu()));
  widgetIste(false);
  return el("div", { sinif: "p-merkez-gorev-cubugu" }, [el("h4", { sinif: "p-merkez-baslik", metin: WIDGET_YAZI.baslik }), c]);
});

// ---- Ayarlar → Genel → Görev çubuğu: hangi widget görünsün, sırası (bilgisayar ya da Sahip cihaz) ----
function gorevCubuguAyarCiz() {
  var kart = $("gorevCubuguKart"), kap = $("gorevCubuguListe"); if (!kart || !kap) return;
  if (kap.querySelector(".suruklenen")) return; // sürüklerken yeniden çizilmez
  var k = baglanti.kimlik, yazar = !!(k && (k.yerel || k.tanim));
  kart.classList.toggle("gizli", !yazar);
  kap.textContent = "";
  if (!yazar) return;
  var gz = gorevCubuguAyari().gizli;
  kap.appendChild(Parca.siraListesi({ etiket: kart.querySelector("h2").textContent,
    ogeler: widgetSirali().map(function (w) {
      return { id: w.id, oge: Parca.satir({ simge: w.simge, ad: w.ad, soluk: gz.indexOf(w.id) >= 0,
        sag: Parca.anahtar({ etiket: w.ad, acik: gz.indexOf(w.id) < 0, degisince: function (acik) { gorevCubuguYaz(null, w.id, acik); } }) }) };
    }),
    degisince: function (ids) { gorevCubuguYaz(ids); }
  }));
}
function gorevCubuguYaz(sira, id, acik) {
  var a = gorevCubuguAyari(), g = { sira: sira ? sira.slice() : (a.sira.length ? a.sira.slice() : widgetSirali().map(function (w) { return w.id; })), gizli: a.gizli.slice() };
  if (id) { g.gizli = g.gizli.filter(function (x) { return x !== id; }); if (!acik) g.gizli.push(id); }
  V.gorevCubugu = g;
  kaydet();
  gorevCubuguAyarCiz();
  widgetleriGuncelle();
  if (typeof panelleriYenile === "function") panelleriYenile();
}
baglanti.on("kimlik", function () { if (aktifBolum === "ayar") gorevCubuguAyarCiz(); });

// ---- Hazır widget'lar ----
function widgetSeviye(v, sari, kirmizi) { return v == null ? "" : v >= kirmizi ? "kotu" : v >= sari ? "uyari" : "iyi"; }
widgetEkle({ id: "cpu", ad: T("a.widgetlar.islemci"), simge: "seviye", kaynak: "cpu",
  kart: function (v) { return v ? { ana: "%" + v.yuzde, yuzde: v.yuzde, seviye: widgetSeviye(v.yuzde, 80, 95), alt: [v.cekirdek ? T("a.widgetlar.cekirdek", { sayi: v.cekirdek }) : "", v.ad].filter(Boolean).join(" · ") } : null; },
  kisa: function (v) { return v ? { yazi: "CPU %" + v.yuzde, seviye: widgetSeviye(v.yuzde, 80, 95) } : null; } });
widgetEkle({ id: "ram", ad: T("a.widgetlar.bellekRam"), simge: "katman", kaynak: "ram",
  kart: function (v) { return v ? { ana: "%" + v.yuzde, yuzde: v.yuzde, seviye: widgetSeviye(v.yuzde, 85, 95), alt: v.kullanilan + " / " + v.toplam + " GB" } : null; },
  kisa: function (v) { return v ? { yazi: "RAM %" + v.yuzde, seviye: widgetSeviye(v.yuzde, 85, 95) } : null; } });
widgetEkle({ id: "disk", ad: T("a.panel.disk"), simge: "kaydet", kaynak: "disk",
  kart: function (v) {
    if (!v) return null;
    return { ana: T("a.widgetlar.gbBos", { sayi: v.bos }), yuzde: v.yuzde, seviye: v.bos < 5 ? "kotu" : v.bos < 20 ? "uyari" : "iyi", alt: v.surucu + " · " + v.toplam + " GB" };
  } });
// Ağ (10d): indirme/yükleme hızı; sunucudan bayt/sn gelir, bit/sn gösterilir (yayın bit hızıyla aynı birim)
function agHiz(b) { var k = b * 8 / 1000; return k < 1000 ? Math.round(k) + " kbps" : Dil.sayi(k / 1000, k < 10000 ? 1 : 0) + " Mbps"; }
widgetEkle({ id: "ag", ad: T("a.widgetlar.ag"), simge: "site", kaynak: "ag",
  kart: function (v) { return v ? { ana: "↓ " + agHiz(v.indirme), alt: "↑ " + agHiz(v.yukleme) } : null; },
  kisa: function (v) { return v ? { yazi: "↓" + agHiz(v.indirme) + " ↑" + agHiz(v.yukleme) } : null; } });
// OBS yayın sağlığı: verisi cihazda (panel.js IST); kaynak yok
widgetEkle({ id: "obs", ad: T("a.widgetlar.obsYayin"), simge: "canli",
  kart: function () {
    if (typeof gostergeIcerik !== "function") return null;
    var r = gostergeIcerik("yayinDurumu");
    return { ana: r.ana, seviye: r.seviye, alt: r.satirlar.map(function (x) { return (x[0] ? x[0] + " " : "") + x[1]; }).join(" · ") };
  },
  kisa: function () {
    if (typeof gostergeIcerik !== "function" || !(typeof IST !== "undefined" && IST && IST.yayin)) return null;
    var r = gostergeIcerik("yayinDurumu");
    return { simge: "canli", yazi: r.ana, seviye: r.seviye };
  } });
widgetEkle({ id: "programlar", ad: T("a.programlar.acikProgramlar"), simge: "izgara", kaynak: "programlar", genis: true,
  kart: function (v) {
    if (!Array.isArray(v)) return null;
    return { ana: v.length, ogeler: v.map(function (p) { return { ad: p.ad, resim: WIDGET_SIMGE[p.simge] || "" }; }) };
  } });
