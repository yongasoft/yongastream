// yongastream · obs.js · OBS bölümü: sahneler ve içindekiler
"use strict";
// =====================================================================
// 8b) OBS BÖLÜMÜ: sahneler ve içindekiler (telefondan da)
//     Eşzamanlılık: ekranda gösterilen her şey OBS'ten gelen durumdan çizilir. Bir düğmeye basınca komut OBS'e
//     gider; değişiklik OBS'ten olay olarak dönünce bütün cihazlarda birlikte güncellenir (tahmini gösterim yok).
// =====================================================================
var obsSecili = null, obsAdDuzenleniyor = false, obsGoruntu = null;
// Şablondan yeni kurulan sahne (sahneler.js): OBS'ten liste gelene kadar (en çok 5 sn) seçim korunur, sonra listede seçili görünür
var obsSecilecek = null;
var OBS_TUR = {
  game_capture: ["oyun", T("a.obs.oyunYakalama")], window_capture: ["ekran", T("a.obs.pencereYakalama")], monitor_capture: ["ekran", T("a.obs.ekranYakalama")],
  dshow_input: ["kamera", T("a.ayarMenusu.kamera")], wasapi_input_capture: ["mikrofon", T("a.obs.sesGirisi")], wasapi_output_capture: ["ses", T("a.obs.sesCikisi")],
  image_source: ["yildiz", T("a.ekranGorunus.resim")], browser_source: ["ekran", T("a.baglanti.tarayici")], ffmpeg_source: ["oynat", T("a.obs.medyaDosyasi")], vlc_source: ["oynat", T("a.obs.oynatmaListesi")],
  text_gdiplus: ["kalem", T("a.ayarMenusu.yazi")], text_gdiplus_v2: ["kalem", T("a.ayarMenusu.yazi")], text_gdiplus_v3: ["kalem", T("a.ayarMenusu.yazi")], color_source: ["yildiz", T("a.ayarMenusu.renk")], color_source_v3: ["yildiz", T("a.ayarMenusu.renk")],
  wasapi_process_output_capture: ["ses", T("a.makro.uygulamaSesi")], slideshow: ["yildiz", T("a.obs.slaytGosterisi")], slideshow_v2: ["yildiz", T("a.obs.slaytGosterisi")],
  text_ft2_source_v2: ["kalem", T("a.obs.yaziFreetype")], scene: ["katman", T("a.obs.sahne")],
  // macOS ve Linux'taki karşılıkları (aynı adlarla)
  screen_capture: ["ekran", T("a.obs.ekranYakalama")], av_capture_input: ["kamera", T("a.ayarMenusu.kamera")], v4l2_input: ["kamera", T("a.ayarMenusu.kamera")], xshm_input: ["ekran", T("a.obs.ekranYakalama")],
  coreaudio_input_capture: ["mikrofon", T("a.obs.sesGirisi")], coreaudio_output_capture: ["ses", T("a.obs.sesCikisi")], pulse_input_capture: ["mikrofon", T("a.obs.sesGirisi")], pulse_output_capture: ["ses", T("a.obs.sesCikisi")],
  grup: ["katman", T("a.duzenleyici.grup")], OBS_SOURCE_TYPE_SCENE: ["katman", T("a.obs.sahne")]
};
function obsTur(t) { return OBS_TUR[t] || ["goz", t || T("a.ayarMenusu.kaynak")]; }
function sahneSimgesi(uuid, adi) {
  var s = (V.sahneSimgeleri || {})[uuid];
  if (s && s.resim) return el("img", { src: s.resim, alt: "" });
  return simge((s && s.simge) || "ekran");
}
baglanti.on("baglanti", function () { if (aktifBolum === "obs") obsCiz(); });
// Program OBS'i başlattı: bağlanana kadar (en çok sunucunun verdiği süre) bütün cihazlarda aynı gösterge
var obsAciliyorAcik = false;
// Kısa "OBS bağlandı": programın OBS'i açtığı yol ile bağlantının kurulması aynı anda haber verir, bildirim bir kez çıkar (karar 15.12)
var obsBaglandiSon = 0, obsSunucuSon = null;
function obsBaglandiBildir() {
  if (Date.now() - obsBaglandiSon < 5000) return;
  obsBaglandiSon = Date.now();
  Parca.bildirim(T("a.obs.obsBaglandi"), { sure: 1800 });
}
// Bilgisayarda: bağlı olmayan OBS bağlanınca. Sayfa açılırken gelen ilk durum haber değildir
baglanti.on("obsSunucu", function (d) {
  if (d === "bagli" && obsSunucuSon !== null && obsSunucuSon !== "bagli" && pcPencere()) obsBaglandiBildir();
  obsSunucuSon = d;
});
baglanti.on("obsAciliyor", function (m) {
  if (m.acik) { obsAciliyorAcik = true; Parca.bildirim(T("a.obs.obsAciliyor"), { sure: m.kalan || 60000 }); return; }
  if (!obsAciliyorAcik) return;
  obsAciliyorAcik = false;
  if (m.ok) obsBaglandiBildir(); else Parca.bildirim(T("a.obs.obsEBaglanilamadi"), { sure: 4000 });
});

function obsCiz() {
  if (obsAdDuzenleniyor) return; // ad yazılırken ekranı yeniden çizip yazıyı silmeyelim
  var sol = $("obsSahneler"), sag = $("obsIcerik"); sol.innerHTML = ""; sag.innerHTML = "";
  // OBS bağlı değilken boş "Sahneler" kartı gizlenir; ortada tek iş kalır (Paneller'deki dz-cihazsiz gibi)
  $("bolum-obs").classList.toggle("obs-baglisiz", !OBS || baglantiDurum !== "bagli");
  if (!OBS || baglantiDurum !== "bagli") {
    // motorun sorun parçası (Z5); bu ekran parçanın örneği. Bilgisayarda şablonlar OBS'siz de düzenlenir (yap/düzenle/sil; karar 14.12 S5)
    var sablonYolu = !document.body.classList.contains("uzak") && tanimYazar() && typeof sahneSablonPenceresi === "function" ? { yazi: T("a.ayarlar.sahneSablonlari"), tikla: sahneSablonPenceresi } : null;
    sag.appendChild(Parca.durum({ konu: "obs", baslik: T("a.ekranlar.obsBagliDegil"), dugme: obsBosDugme(), ikinci: sablonYolu }));
    return;
  }
  var sk = OBS.sahneKimlik || {};
  var gelecek = !!obsSecilecek && obsSecilecek.uuid === obsSecili && Date.now() < obsSecilecek.son;
  if (!gelecek && (!obsSecili || !Object.keys(sk).some(function (k) { return sk[k] === obsSecili; }))) { obsSecili = sk[OBS.program] || sk[OBS.sahneler[0]]; obsGoruntu = null; }
  OBS.sahneler.forEach(function (ad) {
    var u = sk[ad];
    sol.appendChild(el("button", { type: "button", sinif: "obs-sahne" + (u === obsSecili ? " secili" : ""), onclick: function () { if (obsSecili !== u) { obsSecili = u; obsGoruntu = null; } obsCiz(); } }, [ // parca-istisna: sahne şeridi (telefonda yatay kayar)
      el("i", { sinif: "obs-simge" }, [sahneSimgesi(u, ad)]), el("span", { sinif: "ad", metin: ad }),
      OBS.program === ad ? el("em", { sinif: "obs-rozet yayin", metin: T("a.obs.yayinda") }) : (OBS.studyo && OBS.onizleme === ad ? el("em", { sinif: "obs-rozet oniz", metin: T("a.obs.onizleme") }) : null)]));
  });
  if (tanimYazar()) sol.appendChild(Parca.dugme({ yazi: T("a.obs.sahneEkle"), simge: "arti", sinif: "tam-genis ust-bosluk", tikla: obsSahneEkleSec })); // Z8 madde 5
  sol.appendChild(Parca.dugme({ yazi: T("a.obs.kameralarimSayi", { sayi: (V.kameralar || []).length }), simge: "kamera", sinif: "tam-genis ust-bosluk", tikla: kameralarimPenceresi }));
  var sablonD = typeof sahneSablonTelefonDugmesi === "function" ? sahneSablonTelefonDugmesi() : null; if (sablonD) sol.appendChild(sablonD); // Sahip telefon: kendi sahne şablonları (sahneler.js)
  var kurguSatir = kurguSonDosyaSatiri(); if (kurguSatir) { kurguSatir.classList.add("ust-bosluk"); sol.appendChild(kurguSatir); } // kurgu.js (I6)
  var ad = Object.keys(sk).filter(function (k) { return sk[k] === obsSecili; })[0];
  if (!ad) return;
  var yayinda = OBS.program === ad;

  // --- Başlık: simge (dokun: değiştir), ad (dokun: yeniden adlandır), sahneye geç, anlık görüntü
  var adDugme = el("button", { type: "button", sinif: "obs-ad", title: T("a.obs.adiniDegistirmekIcinDokun"), metin: ad }); // parca-istisna: yerinde yeniden adlandırma (başlık gibi görünür)
  adDugme.onclick = function () {
    obsAdDuzenleniyor = true;
    var girdi = el("input", { type: "text", sinif: "obs-ad", value: ad, maxlength: "80", "aria-label": T("a.obs.sahneninYeniAdi") }); // parca-istisna: başlığın yerine geçen ad kutusu
    adDugme.replaceWith(girdi); girdi.focus(); girdi.select();
    var bitti = false;
    function bitir(kaydet_) {
      if (bitti) return; bitti = true; obsAdDuzenleniyor = false;
      var yeni = girdi.value.trim();
      if (!kaydet_ || !yeni || yeni === ad) return obsCiz();
      komutGonder("sahneAdi", { sahneUuid: obsSecili, yeniAd: yeni }, "Sahnenin adı değişti: " + ad + " → " + yeni)
        .then(function () { toast(T("a.obs.sahneAdiOldu", { ad: yeni })); }, function () {}).then(obsCiz);
    }
    girdi.addEventListener("keydown", function (e) { if (e.key === "Enter") bitir(true); if (e.key === "Escape") bitir(false); });
    girdi.addEventListener("blur", function () { bitir(true); });
  };
  var gecYazi = OBS.studyo ? (OBS.onizleme === ad ? T("a.obs.yayinaAl") : T("a.obs.onizlemeyeAl")) : T("a.obs.buSahneyeGec");
  var basKart = el("div", { sinif: "kart" }, [
    el("div", { sinif: "obs-baslik" }, [
      el("button", { type: "button", sinif: "obs-simge", title: T("a.obs.sahneninSimgesiBuUygulamada"), "aria-label": T("a.obs.simgeyiDegistir"), onclick: function () { sahneSimgePaneli(obsSecili, ad); } }, [sahneSimgesi(obsSecili, ad)]), // parca-istisna: sahne simgesi kutusu
      tanimYazar() ? adDugme : el("span", { sinif: "obs-ad", metin: ad }), // ad değiştirmek tanım yazmadır (Ek 2, karar 14.12)
      yayinda ? el("em", { sinif: "obs-rozet yayin", metin: T("a.obs.yayinda") }) : null]),
    el("div", { sinif: "satir ust-bosluk" }, [
      yayinda && !OBS.studyo ? null : Parca.dugme({ yazi: gecYazi, tur: "ana", tikla: function () {
        var yer = OBS.studyo && OBS.onizleme !== ad ? "onizleme" : "yayin";
        komutGonder("sahne", { hedef: ad, hedefUuid: obsSecili, yer: OBS.studyo ? "onizleme" : "yayin", gecis: OBS.studyo && OBS.onizleme === ad }, "Sahne → " + ad).catch(function () {});
      } }),
      Parca.dugme({ yazi: obsGoruntu ? T("a.obs.goruntuyuYenile") : T("a.obs.anlikGoruntuAl"), simge: obsGoruntu ? "tekrar" : "fotograf", sadeceSimge: true, tikla: function () {
        var b = this; b.disabled = true;
        komutGonder("sahneGoruntu", { sahneUuid: obsSecili }, "Anlık görüntü: " + ad).then(function (s) { obsGoruntu = { uuid: obsSecili, resim: s.resim }; obsCiz(); }, function () { b.disabled = false; });
      } }),
      obsGoruntu && obsGoruntu.uuid === obsSecili ? Parca.dugme({ yazi: T("a.ayarMenusu.kapat"), simge: "kapat", tikla: function () { obsGoruntu = null; obsCiz(); } }) : null]),
    obsGoruntu && obsGoruntu.uuid === obsSecili ? el("div", { sinif: "obs-goruntu" }, [el("img", { src: obsGoruntu.resim, alt: T("a.obs.anlikGoruntusu", { ad: ad }) })]) : null,
    null]);
  sag.appendChild(basKart);

  // --- İçindekiler: üstteki en öndeki katman (OBS'teki sıra)
  var liste = (OBS.sahneIcerik || {})[obsSecili] || [];
  var icKart = el("div", { sinif: "kart" }, [el("h2", { metin: T("a.obs.icindekilerSayi", { sayi: liste.length }) })]);
  if (!liste.length) icKart.appendChild(Parca.bos({ simge: "katman", baslik: T("a.obs.buSahnedeKaynakYok") }));
  liste.forEach(function (o, i) {
    var t = obsTur(o.tur);
    var guv = function (tur, veri, etiket) { return komutGonder(tur, Object.assign({ sahneUuid: obsSecili, itemId: o.id }, veri || {}), etiket + ": " + o.ad).catch(function () {}); };
    icKart.appendChild(el("div", { sinif: "obs-oge" + (o.acik ? "" : " kapali-oge") }, [
      el("i", {}, [simge(t[0])]),
      el("div", { sinif: "obs-oge-bilgi" }, [el("b", { metin: o.ad }), el("small", { metin: [t[1]].concat(o.acik ? [] : [T("a.obs.ogeGizli")], o.kilitli ? [T("a.obs.ogeKilitli")] : []).join(" · ") })]),
      el("div", { sinif: "obs-oge-dugmeler" }, [
        Parca.dugme({ yazi: o.acik ? T("a.obs.gizle") : T("a.obs.goster"), etiket: (o.acik ? T("a.obs.gizle2") : T("a.obs.goster2")) + o.ad, simge: o.acik ? "goz" : "gozKapali", sadeceSimge: true, tur: "kucuk", sinif: o.acik ? "acik-d" : null,
          tikla: function () { guv("ogeGoster", { acik: !o.acik }, o.acik ? T("a.obs.gizlendi") : T("a.obs.gosterildi")); } }),
        // Kilit, sıra, kaldırma tanım yazmadır: Normal ve Kilitli cihazda çizilmez (sunucu da reddeder; roller.js OBS_TANIM_KOMUTLARI)
        tanimYazar() ? Parca.dugme({ yazi: o.kilitli ? T("a.duzenleyici.kilidiAc") : T("a.obs.kilitleObsTeYanlislikla"), etiket: T("a.obs.kilitEtiket", { ad: o.ad }), simge: o.kilitli ? "kilit" : "kilitAcik", sadeceSimge: true, tur: "kucuk",
          tikla: function () { guv("ogeKilit", { kilitli: !o.kilitli }, o.kilitli ? T("a.obs.kilitAcildi") : T("a.obs.kilitlendi")); } }) : null,
        tanimYazar() ? Parca.dugme({ yazi: T("a.obs.oneAlUsttekiKatman"), etiket: T("a.obs.yukariEtiket", { ad: o.ad }), simge: "yukari", sadeceSimge: true, tur: "kucuk", devreDisi: i === 0, tikla: function () { guv("ogeSira", { yon: 1 }, T("a.obs.oneAlindi")); } }) : null,
        tanimYazar() ? Parca.dugme({ yazi: T("a.ayarMenusu.arkayaAl"), etiket: T("a.obs.asagiEtiket", { ad: o.ad }), simge: "asagi", sadeceSimge: true, tur: "kucuk", devreDisi: i === liste.length - 1, tikla: function () { guv("ogeSira", { yon: -1 }, T("a.obs.arkayaAlindi")); } }) : null,
        tanimYazar() ? Parca.dugme({ yazi: T("a.obs.buSahnedenKaldir"), etiket: T("a.obs.kaldirEtiket", { ad: o.ad }), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "tehlike", tikla: function () {
          var baskaYerde = Object.keys(OBS.sahneIcerik || {}).some(function (u) { return u !== obsSecili && (OBS.sahneIcerik[u] || []).some(function (x) { return x.kaynakUuid === o.kaynakUuid; }); });
          onayIste(T("a.obs.sahnedenKaldir"), T("a.obs.sahnedenKaldirMetin", { ad: o.ad, sahne: ad }) + " " + (baskaYerde ? T("a.obs.baskaSahnedeDurur") : T("a.obs.obstenSilinir")) + (yayinda && OBS.yayin ? " " + T("a.obs.dikkatYayinda") : ""), T("a.ayarMenusu.kaldir"), function () { guv("ogeSil", {}, T("a.obs.sahnedenKaldirildi")); });
        } }) : null])]));
  });
  // Kaynak ekle (Z8 madde 5): programın yayın ekranları, OBS'teki kaynaklar ya da yeni kaynak; bilgisayar ve Sahip cihaz
  if (tanimYazar()) icKart.appendChild(Parca.dugme({ yazi: T("a.ayarMenusu.kaynakEkle"), simge: "arti", sinif: "ust-bosluk", tikla: function () { kaynakEklePenceresi(obsSecili, ad, null, "ekran"); } }));
  sag.appendChild(icKart);
}
// "Sahne ekle" (karar 14.12 S5): bilgisayarda küçük seçim: Boş sahne / Şablondan (sahne şablonları penceresi, sahneler.js).
// Telefonda (Sahip) bugünkü gibi doğrudan boş sahne; şablonları "Şablonlarım" düğmesinden.
function obsSahneEkleSec() {
  if (document.body.classList.contains("uzak") || typeof sahneSablonPenceresi !== "function") return obsSahneEkle();
  Parca.menu({ yer: this, etiket: T("a.obs.sahneEkle"), ogeler: [
    { yazi: T("a.obs.bosSahne"), simge: "arti", tikla: obsSahneEkle },
    { yazi: T("a.obs.sablondan"), simge: "katman", tikla: sahneSablonPenceresi }] });
}
// Sahne ekle: ad sorulur, OBS'te boş sahne açılır ve seçilir (kaynaklar altından eklenir). Liste OBS'ten bütün cihazlara gelir.
function obsSahneEkle() {
  var var_ = (OBS && OBS.sahneler) || [], taban = T("a.obs.yeniSahne"), oneri = taban, n = 2;
  while (var_.indexOf(oneri) >= 0) oneri = taban + " " + n++;
  adSor(T("a.obs.sahneEkle"), T("a.obs.yeniSahneAdi"), oneri, function (ad) {
    komutGonder("sahneEkle", { ad: ad }, "Sahne eklendi: " + ad).then(function (s) {
      obsSecili = s.sahneUuid; obsGoruntu = null; toast(T("a.obs.sahneEklendi", { ad: s.sahneAdi })); if (aktifBolum === "obs") obsCiz();
    }, function () {});
  }, 80);
}

// Sahnenin simgesi (sadece bu uygulamada; OBS'e yazılmaz). Bütün cihazlarda ortak (ayarlar dosyasında).
function sahneSimgePaneli(uuid, ad) {
  if (!V.sahneSimgeleri) V.sahneSimgeleri = {};
  function sec(deger) { if (deger) V.sahneSimgeleri[uuid] = deger; else delete V.sahneSimgeleri[uuid]; kaydet(); panelKapat(); obsCiz(); deckCiz(); }
  var dosya = Parca.resimSecici({ resim: (V.sahneSimgeleri[uuid] || {}).resim, yazi: T("a.ayarPanelleri.kendiResminiYukle"), secince: function (f) {
    resimAyarla(f, { enFazla: 128, oranlar: null, baslik: T("a.obs.sahneSimgesi") }, function (u) { sec({ resim: u }); });
  } });
  panelAc(T("a.obs.simgesiBaslik", { ad: ad }), [
    el("div", { sinif: "simgeler" }, SIMGE_SECIM.map(function (s) { return el("button", { type: "button", "aria-label": s, onclick: function () { sec({ simge: s }); } }, [simge(s)]); })), // parca-istisna: simge ızgarası
    dosya,
    el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.obs.simgeyiKaldir"), simge: "kapat", tikla: function () { sec(null); } })])
  ]);
}

// =====================================================================
// KAMERALARIM: kullanıcı kameralarını bir kez tanıtır (Kamera 1, Kamera 2…); düğmeler kameraya bu kimlikle bağlanır.
// TAM EKRAN: durum OBS'ten okunur. Yayındaki sahne "yongastream · Tam ekran A/B" ise en alttaki öğe asıl sahne,
// onun üstündeki tam ekran kameradır (sunucu/obs.js tamEkranKur).
// =====================================================================
// Sadece kamera türleri (OBS: Video Yakalama Aygıtı; telefon kamerası ve NDI eklentileri)
var KAMERA_TURLERI = ["dshow_input", "av_capture_input", "macos-avcapture", "v4l2_input", "droidcam_obs", "ndi_source"];
function kameraBul(id) { return (V.kameralar || []).filter(function (k) { return k.id === id; })[0] || null; }
function tamEkranSahnesiMi(ad) { return /^yongastream · Tam ekran /.test(ad || ""); }
function tamEkranBilgi() {
  if (!OBS || !tamEkranSahnesiMi(OBS.program)) return null;
  var l = (OBS.sahneIcerik || {})[(OBS.sahneKimlik || {})[OBS.program]] || [];
  if (l.length < 2) return null;
  var taban = l[l.length - 1], kam = l[l.length - 2];
  return { taban: taban.ad, kameraUuid: kam.kaynakUuid };
}
// OBS'teki sahnelerde bulunan kameralar (Kameralarım boşken ilk kurulum için)
function kameraAdaylari() {
  var gor = {}, l = [];
  Object.keys((OBS && OBS.sahneIcerik) || {}).forEach(function (u) {
    OBS.sahneIcerik[u].forEach(function (i) {
      if (KAMERA_TURLERI.indexOf(i.tur) >= 0 && i.kaynakUuid && !gor[i.kaynakUuid]) { gor[i.kaynakUuid] = 1; l.push({ kaynakUuid: i.kaynakUuid, kaynakAd: i.ad }); }
    });
  });
  return l;
}
// Sadece bilgisayar: Kameralarım hiç ayarlanmamışsa OBS'teki kameralar kendiliğinden Kamera 1, 2, 3 olarak eklenir
function kameralariKendiliginden() {
  if (!GERCEK_MOD || !OBS || !baglanti.kimlik || !baglanti.kimlik.yerel || !sunucuAyarHazir) return;
  if (V.kameralarElle || V.kameralar.length) return;
  var a = kameraAdaylari(); if (!a.length) return;
  V.kameralar = a.map(function (k, i) { return { id: yeniId(), ad: T("a.obs.kameraNo", { no: i + 1 }), kaynakUuid: k.kaynakUuid, kaynakAd: k.kaynakAd }; });
  kayitEkle("bilgi", "Kameralarım: OBS'teki " + a.length + " kamera eklendi");
  kaydet();
}
function kameralarimPenceresi() {
  var taslak = JSON.parse(JSON.stringify(V.kameralar || [])), kaynaklar = null;
  var liste = el("div");
  function secici(k) {
    // Listede sadece OBS'teki kameralar var; seçili kaynak kamera değilse (eski kayıt) açıkça yazar
    var a = Parca.alan({ etiket: T("a.obs.obsTekiKaynak"), secenekler: [] }), s = a.girdi, var_ = false;
    obsKameralari().forEach(function (x) {
      if (x.uuid === k.kaynakUuid) var_ = true;
      s.appendChild(el("option", { value: x.uuid, metin: x.ad }));
    });
    if (!var_) s.insertBefore(el("option", { value: "", metin: k.kaynakUuid ? T("a.obs.kameraDegilSec", { ad: k.kaynakAd || "?" }) : T("a.ayarMenusu.sec") }), s.firstChild);
    s.value = var_ ? k.kaynakUuid : "";
    if (!var_) k.kaynakUuid = "";
    s.onchange = function () { k.kaynakUuid = s.value; k.kaynakAd = s.options[s.selectedIndex].textContent; };
    return a;
  }
  function ciz() {
    liste.textContent = "";
    if (!kaynaklar) { liste.appendChild(Parca.yukleniyor(2, T("a.obs.obsTekiKameralarOkunuyor"))); return; }
    if (!obsKameralari().length) liste.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.obs.obsTeKameraBulunamadi") }));
    if (!taslak.length) liste.appendChild(Parca.bos({ simge: "kamera", baslik: T("a.obs.henuzKameraYok") }));
    taslak.forEach(function (k, i) {
      liste.appendChild(el("div", { sinif: "kart" }, [
        Parca.satir({ simge: "kamera", ad: T("a.obs.kameraNo", { no: i + 1 }), sinif: "alt-bosluk",
          sag: Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "tehlike", tikla: function () { taslak.splice(i, 1); ciz(); } }) }),
        Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: k.ad, enFazla: 24, degisince: function (v) { k.ad = v; } }), secici(k)]));
    });
    if (obsKameralari().length) liste.appendChild(Parca.dugme({ yazi: T("a.obs.kameraEkle"), simge: "arti", tikla: function () {
      taslak.push({ id: yeniId(), ad: T("a.obs.kameraNo", { no: taslak.length + 1 }), kaynakUuid: "", kaynakAd: "" }); ciz();
    } }));
  }
  var kaydetD = Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", sinif: "tam-genis", tikla: function () {
    if (taslak.some(function (k) { return !k.kaynakUuid; })) return toast(T("a.obs.herKameraIcinObs"));
    taslak.forEach(function (k, i) { k.ad = (k.ad || "").trim() || T("a.obs.kameraNo", { no: i + 1 }); });
    V.kameralar = taslak; V.kameralarElle = true; kaydet(); panelKapat(); deckCiz(); if (aktifBolum === "obs") obsCiz();
    kaydedildi(T("a.obs.kameralarimKaydedildi"));
  } });
  function obsKameralari() { return (kaynaklar || []).filter(function (x) { return KAMERA_TURLERI.indexOf(x.tur) >= 0; }); }
  panelAc(T("a.obs.kameralarim"), [liste, el("div", { sinif: "satir ust-bosluk" }, [kaydetD])]);
  ciz();
  komutGonder("kaynakListesi", {}, T("a.ayarMenusu.kaynakListesiOkundu")).then(function (r) { kaynaklar = r.liste || []; ciz(); }, function () { kaynaklar = []; ciz(); });
}
// Tam ekran düğmesine uzun basınca: hangi kamera?
function kameraSecPenceresi(d) {
  var govde = el("div");
  if (!V.kameralar.length) govde.appendChild(Parca.bos({ simge: "kamera", baslik: T("a.obs.henuzKameraYok") }));
  V.kameralar.forEach(function (k) {
    var secili = d.gorev.hedef === k.id;
    govde.appendChild(Parca.satir({ simge: "kamera", ad: k.ad, secili: secili, tikla: function () {
      var eski = kameraBul(d.gorev.hedef);
      if (!d.yazi || (eski && d.yazi === eski.ad)) d.yazi = k.ad;
      d.gorev.hedef = k.id; kaydet(); panelKapat(); deckCiz(); toast(T("a.obs.dugmeArtikTamEkran", { ad: k.ad }));
    } }));
  });
  govde.appendChild(Parca.dugme({ yazi: T("a.obs.kameralarimiDuzenle"), simge: "kalem", sadeceSimge: true, sinif: "ust-bosluk", tikla: kameralarimPenceresi }));
  panelAc(T("a.obs.hangiKameraTamEkran"), [govde]);
}
