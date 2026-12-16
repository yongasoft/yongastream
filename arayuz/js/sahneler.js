// yongastream · sahneler.js · Sahne şablonları (Kolay seviye): OBS → Sahne ekle → Şablondan (pencere)
"use strict";
// =====================================================================
// SAHNE ŞABLONLARI (sadece bilgisayar; karar 14.12 S5: ayrı bölüm değil, OBS → Sahneler → "Sahne ekle" → "Şablondan" penceresi): hazır düzen seç → birkaç soru → OBS'te yeni sahne + Panel'e sahne düğmesi.
//   Düzenler ve yerler sunucudadır (sunucu/sahneler.js DUZENLER); buraya "sahneBilgi" ile gelir. Arayüz sadece düzenin kimliğini,
//   sahnenin adını ve her kutuya seçilen OBS kaynağını yollar ("sahneOlustur"); konum/boyutu sunucu OBS'in tuvalinden hesaplar.
//   Sahne OBS'te açılınca OBS'ten gelen durumla bütün cihazlarda görünür; Panel'e eklenen düğme ortak ayarla (kaydet) herkese gider.
//   Kendi şablonu (Lego seviyesi, iş kartı K): "Şablonlarım" kartı. Tuvalde kutu dizilir (Parca.tuvalDuzenleyici), ad verilip kaydedilir
//   ("sahneSablonKaydet"; sunucu her kutuyu kutuDogrula'dan geçirir, veri/sahne-sablonlari.json). Liste "sahneSablonlari" ile
//   bilgisayara ve Sahip cihazlara aynı anda gelir. Şablona basınca hazır şablondaki pencere açılır ("sahneOlustur" + sablon kimliği).
//   Sahip telefon OBS bölümündeki "Şablonlarım"dan sadece şablonun kimliğini ve adını yollar; kaynakları sunucu seçer.
// =====================================================================
var SAHNE_BILGI = null, sahneBekleyen = null, sahnePerde = null;
var SAHNE_SABLONLARI = [], sablonIstekNo = 0, sablonBekleyen = {};
var SAHNE_LOGO_YERI = { x: 0.86, y: 0.04, w: 0.11, h: 0.15 }; // sunucudaki LOGO_YERI'nin çizimi (sadece önizleme)
var EKRAN_TURLERI = ["monitor_capture", "window_capture", "game_capture", "screen_capture", "xshm_input", "pipewire-desktop-capture-source"];
// Şablon bilgisi isteği numaralıdır; sunucu numarayı cevapta aynen döndürür. Sadece son isteğin cevabı alınır; süre dolunca
// "okunamadı" + "Yeniden dene" görünür ve geç gelen cevap yok sayılır.
var SAHNE_SURE = 10000, sahneSira = 0, sahneIstek = 0, sahneZaman = null;
// Şablon penceresi açık mı (hazırlar + Şablonlarım). Eski "Düzenleyici → Sahneler" kaydı OBS'e düşer (duzenleyici-bolumler.js).
function sahneSecili() { return !!sahnePerde && document.body.contains(sahnePerde); }
function sahnePencereKapat() { if (sahneSecili()) sahnePerde.kapat(); sahnePerde = null; }
function sahneSablonPenceresi() {
  if (sahneSecili()) return;
  sahnePerde = Parca.pencere({ baslik: T("a.ayarlar.sahneSablonlari"), genis: true, carpi: true, sinif: "sahne-sablon-pencere",
    icerik: [el("div", { sinif: "kart" }, [el("h2", { metin: T("h.dzSahneler.yeniSahne") }), el("div", { id: "sahneHazirlari" })]),
      el("div", { sinif: "kart" }, [el("h2", { metin: T("h.dzSahneler.sablonlarim") }), el("div", { id: "sahneSablonlarim" })])],
    kapaninca: function () { sahnePerde = null; } });
  sahneBolumuCiz();
}
// Düzen adları sunucudan Türkçe gelir; ekranda seçili dilde (Z3-43a). Bilinmeyen kimlik olduğu gibi kalır.
var DUZEN_ADI = { tek: "a.sahneler.duzenTek", yanyana: "a.sahneler.duzenYanyana", dort: "a.sahneler.duzenDort", kose: "a.sahneler.duzenKose",
  podcast: "a.sahneler.duzenPodcast", ekranKamera: "a.sahneler.duzenEkranKamera" };
function sahneBilgiBitti(m) {
  (m && m.duzenler || []).forEach(function (d) { if (DUZEN_ADI[d.id]) d.ad = T(DUZEN_ADI[d.id]); });
  clearTimeout(sahneZaman); sahneIstek = 0; SAHNE_BILGI = m;
  if (sahneSecili()) sahneBolumuCiz(true);
}
function sahneBilgiIste() {
  clearTimeout(sahneZaman); SAHNE_BILGI = null;
  var no = sahneIstek = ++sahneSira;
  if (!baglanti.gonder({ tip: "sahneBilgi", istek: no })) { sahneIstek = 0; SAHNE_BILGI = { hata: T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil") }; return; }
  sahneZaman = setTimeout(function () { if (sahneIstek === no) sahneBilgiBitti({ hata: T("a.sahneler.obsOkunamadi") }); }, SAHNE_SURE);
}
baglanti.on("sahneBilgi", function (m) { if (m.istek && m.istek === sahneIstek) sahneBilgiBitti(m); });
baglanti.on("sahneOlusturSonuc", function (m) { if (sahneBekleyen) { var f = sahneBekleyen; sahneBekleyen = null; f(m); } });
baglanti.on("baglanti", function () { if (sahneSecili()) sahneBolumuCiz(); });
baglanti.on("sahneSablonlari", function (m) {
  SAHNE_SABLONLARI = Array.isArray(m.liste) ? m.liste : [];
  if (sahneSecili()) sablonlarimCiz();
  if (typeof aktifBolum !== "undefined" && aktifBolum === "obs" && typeof obsCiz === "function") obsCiz();
});
baglanti.on("sahneSablonSonuc", function (m) { var f = sablonBekleyen[m.istek]; if (f) { delete sablonBekleyen[m.istek]; f(m); } });
// Şablon kaydet/sil isteği: cevap istek numarasıyla gelir; 10 sn'de gelmezse "cevap vermedi"
function sablonIstek(m, bitince) {
  var no = ++sablonIstekNo;
  if (!baglanti.gonder(Object.assign({ istek: no }, m))) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return false; }
  var z = setTimeout(function () { if (sablonBekleyen[no]) { delete sablonBekleyen[no]; toast(T("a.sahneler.obsOkunamadi")); bitince(null); } }, SAHNE_SURE);
  sablonBekleyen[no] = function (c) { clearTimeout(z); bitince(c); };
  return true;
}
// Kutu türleri: ilk tür yeni kutunun türü. Kimlikler sunucudaki KUTU_TURLERI ile aynı. Sayaç ve yayın ekranı kutusu hangisi
// olduğunu kimlikle tutar (hedef; seçenekler: Düzenleyici → Sayaçlar ve Ekranlar bölümü); sunucu kimliği doğrular (iş kartı FK).
function sahneKutuTurleri() {
  var sayaclar = (typeof SAYIM_TANIM !== "undefined" ? SAYIM_TANIM : []).map(function (t) { return [t.id, t.ad]; });
  var ekranlar = ((V.ekranlar || {}).liste || []).map(function (e) { return [e.id, Dil.hazir(String(e.ad || ""))]; });
  return [["kamera", T("a.ayarMenusu.kamera")], ["ekran", T("a.obs.ekranYakalama")], ["resim", T("a.ekranGorunus.resim")],
    ["kayan", T("a.ayarMenusu.kayanBant")], ["sosyal", T("a.ekranlar.sosyalBant")],
    ["sayac", T("a.sahneler.kutuSayac"), sayaclar], ["yayinEkrani", T("a.sahneler.kutuYayinEkrani"), ekranlar]];
}
var SAHNE_PROGRAM_KUTUSU = { kayan: true, sosyal: true, sayac: true, yayinEkrani: true };
// Önizlemede kutunun görünüşü (Parca.duzenOnizleme türleri): resim ekran gibi, programın bantları bant gibi
function sahneOnizlemeTuru(t) { return SAHNE_PROGRAM_KUTUSU[t] ? "bant" : t === "resim" ? "ekran" : t; }
function sahneOran() { return SAHNE_BILGI && SAHNE_BILGI.tuval && SAHNE_BILGI.tuval.y ? SAHNE_BILGI.tuval.g / SAHNE_BILGI.tuval.y : 16 / 9; }

// "Şablonlarım" kartı (bilgisayar): kendi şablonları hazırların yanında; basınca OBS'e gönderme penceresi, altında düzenle / sil.
function sablonlarimCiz() {
  var k = $("sahneSablonlarim"); if (!k) return;
  k.textContent = "";
  var oran = sahneOran();
  if (SAHNE_SABLONLARI.length) k.appendChild(el("div", { sinif: "p-duzenler" }, SAHNE_SABLONLARI.map(function (s) {
    return el("div", {}, [
      Parca.duzenOnizleme({ ad: s.ad, oran: oran, etiket: T("a.sahneler.obsEGonderAd", { ad: s.ad }), tikla: function () { sablonGonder(s); },
        kutular: s.kutular.map(function (b, i) { return { x: b.x, y: b.y, w: b.w, h: b.h, tur: sahneOnizlemeTuru(b.tur), ad: String(i + 1) }; }) }),
      el("div", { sinif: "satir" }, [
        Parca.dugme({ yazi: T("a.sahneler.sablonuDuzenle", { ad: s.ad }), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { sablonDuzenleyici(s); } }),
        Parca.dugme({ yazi: T("a.sahneler.sablonuSil", { ad: s.ad }), simge: "cop", sadeceSimge: true, tur: "kucuk", tikla: function () { sablonSil(s); } })])]);
  })));
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.sahneler.kendiSablonunuYap"), simge: "cerceve", ekleme: true, tikla: function () { sablonDuzenleyici(null); } })]));
}
function sablonGonder(s) {
  if (!SAHNE_BILGI || SAHNE_BILGI.hata || !SAHNE_BILGI.kaynaklar) return toast(T("a.ekranlar.obsBagliDegil"));
  sahnePencereKapat(); sahneSihirbazi({ id: s.id, ad: s.ad, kutular: s.kutular, kendi: true });
}
function sablonSil(s) {
  onayIste(T("a.sahneler.sablonuSil", { ad: s.ad }), T("a.sahneler.sablonSilMetin", { ad: s.ad }), T("a.sahneler.sil"), function () {
    sablonIstek({ tip: "sahneSablonSil", id: s.id }, function (c) { if (c && !c.ok) toast(c.hata); else if (c) toast(T("a.sahneler.sablonSilindi", { ad: s.ad })); });
  });
}
// Kendi şablonunu yap / düzenle: ad + tuval; hazır şablona basınca tuvale onun kopyası gelir (hazır şablonun kendisi değişmez).
// Motorun geniş penceresinde, şablon listesinin üstünde açılır; kaydedince kapanır, liste "sahneSablonlari" ile yenilenir.
function sablonDuzenleyici(s) {
  var oran = sahneOran();
  var adlar = SAHNE_SABLONLARI.map(function (x) { return x.ad; }), taban = T("a.sahneler.sablonum"), yeniAd = taban, n = 2;
  while (adlar.indexOf(yeniAd) >= 0) yeniAd = taban + " " + n++;
  var adAlan = Parca.alan({ etiket: T("a.sahneler.sablonunAdi"), deger: s ? s.ad : yeniAd, enFazla: 40 });
  var tuval = Parca.tuvalDuzenleyici({ kutular: s ? s.kutular : [{ x: 0, y: 0, w: 1, h: 1, tur: "kamera" }], turler: sahneKutuTurleri(), oran: oran, enCok: 12,
    etiket: T("a.sahneler.tuval") });
  var hazirlar = (SAHNE_BILGI && SAHNE_BILGI.duzenler) || [];
  var basla = hazirlar.length ? el("div", { sinif: "alan" }, [el("span", { metin: T("a.sahneler.hazirdanBasla") }), el("div", { sinif: "p-duzenler" }, hazirlar.map(function (d) {
    return Parca.duzenOnizleme({ ad: d.ad, oran: oran, etiket: T("a.sahneler.hazirdanBaslaAd", { ad: d.ad }), tikla: function () { tuval.ayarla(d.kutular); },
      kutular: d.kutular.map(function (b) { return { x: b.x, y: b.y, w: b.w, h: b.h, tur: b.tur }; }) });
  }))]) : null;
  var kaydetD = Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", sinif: "tam-genis", tikla: function () {
    var ad = adAlan.girdi.value.trim();
    if (!ad) return adAlan.uyar(T("a.sahneler.sablonaBirAdVer"));
    var kutular = tuval.kutular();
    if (!kutular.length) return toast(T("a.sahneler.enAzBirKutu"));
    var sablon = { ad: ad, kutular: kutular }; if (s) sablon.id = s.id;
    kaydetD.disabled = true;
    if (!sablonIstek({ tip: "sahneSablonKaydet", sablon: sablon }, function (c) {
      kaydetD.disabled = false;
      if (!c) return;
      if (!c.ok) return toast(c.hata);
      perde.kapat(); kaydedildi(T("a.sahneler.sablonKaydedildi", { ad: ad }));
    })) kaydetD.disabled = false;
  } });
  var perde = Parca.pencere({ baslik: s ? T("a.sahneler.sablonuDuzenle", { ad: s.ad }) : T("a.sahneler.kendiSablonunuYap"), genis: true, carpi: true, kirliSor: true,
    sinif: "sahne-tuval-pencere", icerik: [adAlan, tuval, basla], dugmeler: [kaydetD], odak: adAlan.girdi });
}

// Telefon (Sahip): OBS bölümündeki "Şablonlarım" düğmesi ve listesi. Basınca sadece şablonun kimliği ve adı gider; aynı adla sahne
// varsa sunucunun önerdiği adla kurulsun mu diye sorulur.
function sahneSablonTelefonDugmesi() {
  if (!document.body.classList.contains("uzak") || !tanimYazar() || !SAHNE_SABLONLARI.length) return null;
  return Parca.dugme({ yazi: T("a.sahneler.sablonlarimSayi", { sayi: SAHNE_SABLONLARI.length }), simge: "katman", sinif: "tam-genis ust-bosluk", tikla: sahneSablonTelefonPenceresi });
}
function sahneSablonTelefonPenceresi() {
  var liste = el("div");
  SAHNE_SABLONLARI.forEach(function (s) {
    liste.appendChild(Parca.satir({ simge: "katman", ad: s.ad, sag: Parca.dugme({ yazi: T("a.sahneler.obsEGonder"), tur: "kucuk", tikla: function () { telefondanKur(s, s.ad); } }) }));
  });
  panelAc(T("a.sahneler.sablonlarim"), [liste]);
}
function telefondanKur(s, ad) {
  if (sahneBekleyen) return;
  if (!baglanti.gonder({ tip: "sahneOlustur", sablon: s.id, ad: ad })) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  var z = setTimeout(function () { sahneBekleyen = null; toast(T("a.sahneler.obs20SnIcinde")); }, 20000);
  sahneBekleyen = function (m) {
    clearTimeout(z);
    if (m.ok) { panelKapat(); return toast(T("a.sahneler.obsteAcildi", { ad: m.sahneAdi }) + (m.atlanan ? " · " + T("a.sahneler.kutuAtlandi", { sayi: m.atlanan }) : "")); }
    if (m.oneri) return onayIste(T("a.sahneler.obsEGonder"), T("a.sahneler.ayniAdVarSor", { ad: ad, oneri: m.oneri }), T("a.sahneler.olustur"), function () { telefondanKur(s, m.oneri); });
    toast(m.hata);
  };
}

// Şablon penceresinin içi: hazır düzenler (OBS bağlıyken) ve Şablonlarım. gelen: bilgi az önce geldi (yeniden istenmez)
function sahneBolumuCiz(gelen) {
  var k = $("sahneHazirlari"); if (!k) return;
  k.textContent = "";
  var obsVar = GERCEK_MOD && OBS && baglantiDurum === "bagli";
  sablonlarimCiz();
  if (!obsVar) { // motorun sorun parçası (Z5); ayarlara giderken pencere kapanır
    var d = obsBosDugme(); if (d) { var git = d.tikla; d.tikla = function () { sahnePencereKapat(); git(); }; }
    k.appendChild(Parca.durum({ konu: "obs", baslik: T("a.ekranlar.obsBagliDegil"), dugme: d })); return;
  }
  if (!gelen) sahneBilgiIste();
  if (!SAHNE_BILGI) { k.appendChild(Parca.yukleniyor(2, T("a.sahneler.obsOkunuyor"))); return; }
  if (SAHNE_BILGI.hata) { k.appendChild(Parca.bos({ simge: "uyari", baslik: SAHNE_BILGI.hata, dugme: { yazi: T("a.kisayollar.yenidenDene"), tikla: function () { sahneBolumuCiz(); } } })); return; }
  var oran = SAHNE_BILGI.tuval && SAHNE_BILGI.tuval.y ? SAHNE_BILGI.tuval.g / SAHNE_BILGI.tuval.y : 16 / 9;
  k.appendChild(el("div", { sinif: "p-duzenler" }, SAHNE_BILGI.duzenler.map(function (d) {
    return Parca.duzenOnizleme({ ad: d.ad, oran: oran, etiket: T("a.sahneler.yeniSahneAd", { ad: d.ad }), tikla: function () { sahnePencereKapat(); sahneSihirbazi(d); },
      kutular: d.kutular.map(function (b, i) { return { x: b.x, y: b.y, w: b.w, h: b.h, tur: b.tur, ad: String(i + 1) }; }) });
  })));
}

function sahneAdOner(ad) {
  var var_ = (OBS && OBS.sahneler) || [], a = ad, i = 2;
  while (var_.indexOf(a) >= 0) a = ad + " " + i++;
  return a;
}

// Kutu için varsayılan kaynak: kamera kutusuna sırayla Kameralarım'daki (yoksa OBS'teki) kameralar, ekran kutusuna ekran yakalama
function sahneVarsayilanlar(d, kaynaklar, ekranVar) {
  var kameralar = [];
  (V.kameralar || []).forEach(function (k) { if (kaynaklar.some(function (x) { return x.uuid === k.kaynakUuid; })) kameralar.push(k.kaynakUuid); });
  kaynaklar.forEach(function (x) { if (KAMERA_TURLERI.indexOf(x.tur) >= 0 && kameralar.indexOf(x.uuid) < 0) kameralar.push(x.uuid); });
  var ekran = kaynaklar.filter(function (x) { return EKRAN_TURLERI.indexOf(x.tur) >= 0; })[0];
  var ki = 0;
  var resim = kaynaklar.filter(function (x) { return /^image_source/.test(x.tur); })[0];
  return d.kutular.map(function (b) {
    if (SAHNE_PROGRAM_KUTUSU[b.tur]) return ""; // programın kendi ekranı: kaynak seçilmez
    if (b.tur === "resim") return resim ? resim.uuid : (kaynaklar[0] || {}).uuid || "";
    if (b.tur === "ekran") return ekran ? ekran.uuid : ekranVar ? "yeniEkran" : (kaynaklar[0] || {}).uuid || "";
    var u = kameralar.length ? kameralar[Math.min(ki, kameralar.length - 1)] : (kaynaklar[0] || {}).uuid || "";
    ki++; return u;
  });
}

function sahneSihirbazi(d) {
  var B = SAHNE_BILGI || {}, kaynaklar = B.kaynaklar || [], oran = B.tuval && B.tuval.y ? B.tuval.g / B.tuval.y : 16 / 9;
  var t = { kaynaklar: sahneVarsayilanlar(d, kaynaklar, B.ekranYakalama),
    cerceve: { acik: false, renk: RENKLER[1], kalinlik: 6, kose: 12, etiket: true }, kayanBant: false, sosyalBant: false, logoUuid: "" };
  var adAlan = Parca.alan({ etiket: T("a.sahneler.sahneninAdi"), deger: sahneAdOner(d.ad), enFazla: 60 }), adGir = adAlan.girdi;
  var onizleme = el("div");
  function kaynakAdi(u) {
    if (u === "yeniEkran") return T("a.sahneler.yeniEkranYakalama");
    if (!u) return "";
    var x = kaynaklar.filter(function (y) { return y.uuid === u; })[0];
    return x ? x.ad : "";
  }
  function onizlemeCiz() {
    var l = d.kutular.map(function (b, i) { return { x: b.x, y: b.y, w: b.w, h: b.h, tur: sahneOnizlemeTuru(b.tur), ad: (i + 1) + " · " + (SAHNE_PROGRAM_KUTUSU[b.tur] ? turAdi(b.tur, b.hedef) : kaynakAdi(t.kaynaklar[i])) }; });
    if (t.cerceve.acik) d.kutular.forEach(function (b) { if (b.tur === "kamera" && !(b.w >= 1 && b.h >= 1)) l.push({ x: b.x, y: b.y, w: b.w, h: b.h, tur: "ust" }); });
    if (t.logoUuid) l.push({ x: SAHNE_LOGO_YERI.x, y: SAHNE_LOGO_YERI.y, w: SAHNE_LOGO_YERI.w, h: SAHNE_LOGO_YERI.h, tur: "ust", ad: T("a.ekranlar.logo") });
    if (t.sosyalBant) l.push({ x: 0.3, y: 0.82, w: 0.4, h: 0.07, tur: "bant" });
    if (t.kayanBant) l.push({ x: 0, y: 0.92, w: 1, h: 0.08, tur: "bant" });
    onizleme.textContent = "";
    onizleme.appendChild(Parca.duzenOnizleme({ kutular: l, oran: oran }));
  }
  function turAdi(tur, hedef) {
    var t = sahneKutuTurleri().filter(function (x) { return x[0] === tur; })[0] || [tur, tur];
    var h = Array.isArray(t[2]) && t[2].filter(function (y) { return y[0] === hedef; })[0];
    return t[1] + (h ? " · " + h[1] : "");
  }
  // Her kutuya kaynak seçimi: OBS'teki görüntü kaynakları (kutunun türüne uyanlar başta) + istenirse yeni ekran yakalama.
  // Programın kendi ekranı (kayan/sosyal bant) kutusunda seçim yok: sunucu o sahneye kendi sayfasını kurar.
  var secimler = d.kutular.map(function (b, i) {
    if (SAHNE_PROGRAM_KUTUSU[b.tur]) return null;
    var a = Parca.alan({ etiket: T({ ekran: "a.sahneler.kutuEkran", resim: "a.sahneler.kutuResim" }[b.tur] || "a.sahneler.kutuKamera", { no: i + 1 }), secenekler: [] }), s = a.girdi;
    var sirali = kaynaklar.slice().sort(function (a, c) {
      var p = function (x) { return b.tur === "resim" ? (/^image_source/.test(x.tur) ? 0 : 1) : (b.tur === "ekran" ? EKRAN_TURLERI : KAMERA_TURLERI).indexOf(x.tur) >= 0 ? 0 : 1; };
      return p(a) - p(c);
    });
    sirali.forEach(function (x) { s.appendChild(el("option", { value: x.uuid, metin: x.ad })); });
    if (B.ekranYakalama) s.appendChild(el("option", { value: "yeniEkran", metin: T("a.sahneler.yeniEkranYakalamaAna") }));
    s.value = t.kaynaklar[i];
    s.onchange = function () { t.kaynaklar[i] = s.value; onizlemeCiz(); };
    return a;
  });
  var renkler = Parca.renkSecici({ deger: t.cerceve.renk, degisince: function (c) { t.cerceve.renk = c; } });
  var cerceveAyar = el("div", { sinif: t.cerceve.acik ? "" : "gizli" }, [
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.renk") }), renkler]),
    Parca.kaydirici({ etiket: T("a.sahneler.kalinlik"), min: 1, max: 20, deger: t.cerceve.kalinlik, degisince: function (v) { t.cerceve.kalinlik = v; } }),
    Parca.kaydirici({ etiket: T("a.sahneler.kose"), min: 0, max: 60, deger: t.cerceve.kose, degisince: function (v) { t.cerceve.kose = v; } }),
    Parca.anahtar({ yazi: T("a.sahneler.isimEtiketi"), acik: t.cerceve.etiket, degisince: function (a) { t.cerceve.etiket = a; } })]);
  var logoAlan = Parca.alan({ etiket: T("a.sahneler.logoObsTekiResim"), secenekler: [] }), logo = logoAlan.girdi;
  logo.appendChild(el("option", { value: "", metin: T("a.bolunmus.yok") }));
  (B.logolar || []).forEach(function (x) { logo.appendChild(el("option", { value: x.uuid, metin: x.ad })); });
  logo.onchange = function () { t.logoUuid = logo.value; onizlemeCiz(); };
  // Panel'e sahne düğmesi: varsayılan, içinde sahne düğmesi olan ilk sayfa
  var sayfaAlan = Parca.alan({ etiket: T("a.sahneler.panelEDugme"), secenekler: [] }), sayfa = sayfaAlan.girdi;
  V.sayfalar.forEach(function (p) { sayfa.appendChild(el("option", { value: p.id, metin: p.ad })); });
  sayfa.appendChild(el("option", { value: "", metin: T("a.sahneler.ekleme") }));
  var ilk = V.sayfalar.filter(function (p) { return (p.dugmeler || []).some(function (x) { return x.gorev && x.gorev.tur === "sahne"; }); })[0] || V.sayfalar[0];
  sayfa.value = ilk ? ilk.id : "";
  // kutuya: "OBS için ekle" (OG; sadece bilgisayar): sahne kurulmaz, tarifi saklanır ve gönderme kutusuna girer
  function istekGonder(kutuya) {
    var ad = adGir.value.trim();
    if (!ad) return adAlan.uyar(T("a.sahneler.sahneyeBirAdVer"));
    if (t.kaynaklar.some(function (u, i) { return !u && !SAHNE_PROGRAM_KUTUSU[d.kutular[i].tur]; })) return toast(T("a.sahneler.herKutuIcinBir"));
    var istek = { tip: "sahneOlustur", ad: ad, kaynaklar: t.kaynaklar, cerceve: t.cerceve, kayanBant: t.kayanBant, sosyalBant: t.sosyalBant, logoUuid: t.logoUuid };
    if (d.kendi) istek.sablon = d.id; else istek.duzen = d.id; // kendi şablonu kendi kimliğiyle, hazır düzen kendi kimliğiyle
    if (kutuya) istek.kutuya = true;
    if (!baglanti.gonder(istek)) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
    olusturD.disabled = true; if (kutuyaD) kutuyaD.disabled = true;
    var acKapa = function () { olusturD.disabled = false; if (kutuyaD) kutuyaD.disabled = false; };
    var z = setTimeout(function () { sahneBekleyen = null; acKapa(); toast(T("a.sahneler.obs20SnIcinde")); }, 20000);
    sahneBekleyen = function (m) {
      clearTimeout(z); acKapa();
      if (!m.ok) { if (m.oneri) adGir.value = m.oneri; return toast(m.hata + (m.oneri ? " · " + T("a.sahneler.onerilenAd") : "")); }
      if (m.kutuya) { panelKapat(); return obsKutuyaEkle("sahne", m.sahneAdi, T("a.ekranlar.hepsiSahneAd", { ad: m.sahneAdi })); }
      var p = V.sayfalar.filter(function (x) { return x.id === sayfa.value; })[0];
      // Düğme taslağa girer (Z3-39): Düzenleyici'den eklenen düğme gibi cihaza "Kaydet ve cihaza gönder"e basılınca gider
      if (p) {
        p.dugmeler.push({ id: yeniId(), yazi: m.sahneAdi.slice(0, 24), simge: d.kutular.some(function (b) { return b.tur === "ekran"; }) ? "ekran" : "kamera",
          resim: "", renk: RENKLER[2], w: 1, h: 1, taslakta: true, gorev: { tur: "sahne", hedef: m.sahneAdi, hedefUuid: m.sahneUuid } });
        kaydet(); if (aktifBolum === "duzen" && typeof dzCiz === "function") dzCiz(); else deckCiz();
      }
      kayitEkle("bilgi", "Şablondan sahne: " + m.sahneAdi, d.ad);
      // Kurulan sahne OBS'in Sahneler kartında seçili görünür (Z3-39; liste OBS'ten bütün cihazlara gelir)
      if (typeof obsSecili !== "undefined" && m.sahneUuid) { obsSecili = m.sahneUuid; obsGoruntu = null; obsSecilecek = { uuid: m.sahneUuid, son: Date.now() + 5000 }; }
      panelKapat(); if (aktifBolum === "obs" && typeof obsCiz === "function") obsCiz();
      toast(T("a.sahneler.obsteAcildi", { ad: m.sahneAdi }) + (p ? "; " + T("a.sahneler.dugmesiSayfada", { sayfa: p.ad }) : "") + (m.atlanan ? " · " + T("a.sahneler.kutuAtlandi", { sayi: m.atlanan }) : ""));
    };
  }
  var olusturD = Parca.dugme({ yazi: T("a.sahneler.olustur"), tur: "ana", sinif: "tam-genis", tikla: function () { istekGonder(false); } });
  var kutuyaD = document.body.classList.contains("uzak") || typeof obsKutuyaEkle !== "function" ? null
    : Parca.dugme({ yazi: T("a.ekranlar.obsIcinEkle"), simge: "katman", sinif: "tam-genis obs-kutu-ekle", tikla: function () { istekGonder(true); } });
  panelAc(T("a.sahneler.yeniSahneAd", { ad: d.ad }), [
    onizleme, adAlan, el("div", {}, secimler),
    Parca.anahtar({ yazi: T("a.sahneler.kameraCercevesi"), acik: t.cerceve.acik, degisince: function (a) { t.cerceve.acik = a; cerceveAyar.classList.toggle("gizli", !a); onizlemeCiz(); } }),
    cerceveAyar,
    Parca.anahtar({ yazi: T("a.ekranlar.sosyalBant"), acik: false, degisince: function (a) { t.sosyalBant = a; onizlemeCiz(); } }),
    Parca.anahtar({ yazi: T("a.ayarMenusu.kayanBant"), acik: false, degisince: function (a) { t.kayanBant = a; onizlemeCiz(); } }),
    logoAlan,
    sayfaAlan,
    el("div", { sinif: "satir ust-bosluk" }, [olusturD, kutuyaD])]);
  onizlemeCiz();
}

// =====================================================================
// KAMERA KONUMU DÜĞMESİ: seçilen kamerayı yayındaki sahnede hazır yerlere taşır (telefondan da).
//   Basınca sadece düğmenin kimliği gider; hangi kamera ve hangi yer bilgisayardaki ortak ayardan, yer sunucudaki sabit listeden
//   (sunucu/sahneler.js KONUMLAR) okunur. Aşağıdaki liste sadece ayar penceresindeki adlar ve şema içindir.
// =====================================================================
var KAMERA_KONUMLARI = [
  { id: "solAlt", ad: T("a.ekranGorunus.solAlt"), x: 0.03, y: 0.7, w: 0.25, h: 0.25 }, { id: "sagAlt", ad: T("a.ekranGorunus.sagAlt"), x: 0.72, y: 0.7, w: 0.25, h: 0.25 },
  { id: "solUst", ad: T("a.ekranGorunus.solUst"), x: 0.03, y: 0.05, w: 0.25, h: 0.25 }, { id: "sagUst", ad: T("a.ekranGorunus.sagUst"), x: 0.72, y: 0.05, w: 0.25, h: 0.25 },
  { id: "orta", ad: T("a.sahneler.ortadaBuyuk"), x: 0.15, y: 0.15, w: 0.7, h: 0.7 }, { id: "tam", ad: T("a.programlar.tamEkran"), x: 0, y: 0, w: 1, h: 1 }];

function kameraKonumCalistir(d) {
  var kam = kameraBul(d.gorev.hedef);
  if (!kam) { toast(T("a.ayarMenusu.buDugmeyeKameraSecilmemis")); return; }
  return komutGonder("kameraKonum", { id: d.id }, "Kamera konumu → " + kam.ad).then(function (s) { geriBildirim(d, s.konum ? s.konum + " ✓" : undefined); }, function () {});
}

// Düğmeye uzun basınca (telefonda da): hangi kamera, tek yer mi her basışta sıradaki mi, hangi yerler
function kameraKonumPenceresi(d) {
  var g = JSON.parse(JSON.stringify(d.gorev));
  if (g.konum !== "sira" && !KAMERA_KONUMLARI.some(function (k) { return k.id === g.konum; })) g.konum = "sagAlt";
  if (!Array.isArray(g.sira) || !g.sira.length) g.sira = ["sagAlt", "solAlt", "solUst", "sagUst"];
  var kameralar = el("div"), yerler = el("div", { sinif: "p-duzenler" });
  function kameraCiz() {
    kameralar.textContent = "";
    if (!(V.kameralar || []).length) kameralar.appendChild(Parca.bos({ simge: "kamera", baslik: T("a.obs.henuzKameraYok") }));
    (V.kameralar || []).forEach(function (k) {
      kameralar.appendChild(Parca.satir({ simge: "kamera", ad: k.ad, secili: g.hedef === k.id, tikla: function () { g.hedef = k.id; kameraCiz(); } }));
    });
  }
  function yerCiz() {
    yerler.textContent = "";
    KAMERA_KONUMLARI.forEach(function (k) {
      var secili = g.konum === "sira" ? g.sira.indexOf(k.id) >= 0 : g.konum === k.id;
      var sira = g.konum === "sira" && secili ? (g.sira.indexOf(k.id) + 1) + ". " : "";
      yerler.appendChild(Parca.duzenOnizleme({ ad: sira + k.ad, secili: secili, kutular: [{ x: k.x, y: k.y, w: k.w, h: k.h, vurgu: true }], tikla: function () {
        if (g.konum !== "sira") g.konum = k.id;
        else if (secili) { if (g.sira.length > 2) g.sira.splice(g.sira.indexOf(k.id), 1); else toast(T("a.sahneler.siradaEnAzIki")); }
        else g.sira.push(k.id);
        yerCiz();
      } }));
    });
  }
  var tur = Parca.secim({ secenekler: [["tek", T("a.sahneler.tekYer")], ["sira", T("a.sahneler.herBasistaSiradaki")]], deger: g.konum === "sira" ? "sira" : "tek", etiket: T("a.sahneler.basinca"),
    degisince: function (v) { g.konum = v === "sira" ? "sira" : (d.gorev.konum && d.gorev.konum !== "sira" ? d.gorev.konum : "sagAlt"); yerCiz(); } });
  panelAc(T("a.sahneler.kameraKonumu"), [
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.sahneler.hangiKamera") }), kameralar]),
    Parca.dugme({ yazi: T("a.obs.kameralarimiDuzenle"), simge: "kalem", sadeceSimge: true, sinif: "alt-bosluk", tikla: kameralarimPenceresi }),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.sahneler.basinca") }), tur]),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.sahneler.yer") }), yerler]),
    el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", sinif: "tam-genis", tikla: function () {
      if (!g.hedef || !kameraBul(g.hedef)) return toast(T("a.sahneler.birKameraSec"));
      var eski = kameraBul(d.gorev.hedef), yeni = kameraBul(g.hedef);
      if (!d.yazi || (eski && d.yazi.indexOf(eski.ad) === 0)) d.yazi = T("a.kutuphane.kameraYer", { ad: yeni.ad });
      d.gorev = g; kaydet(); panelKapat(); deckCiz(); if (aktifBolum === "duzen" && typeof dzCiz === "function") dzCiz();
      kaydedildi(T("a.sahneler.kameraKonumuKaydedildi"));
    } })])]);
  kameraCiz(); yerCiz();
}
