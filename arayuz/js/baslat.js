// yongastream · baslat.js · Başlatma: olay bağlama ve ilk çizim
"use strict";
// =====================================================================
// Başlat
// =====================================================================
// Dil dosyası sorunları (dil/dil.js, kayıt açılmadan önce olmuş olabilir) kayda aktarılır
try { Dil.bekleyenKayitlar().forEach(function (k) { kayitEkle(k[0], k[1]); }); } catch (e) { /* dil yüklenemedi: ekran Türkçe */ }
zeminUygula();
temaUygula();
menuSimgeUygula();
koseUygula();
// Bu cihaz geçen sefer telefon/tablet olarak tanındıysa menü baştan öyle çizilir (bağlanınca düğmeler kaybolup ekran kaymasın)
try { if (GERCEK_MOD && localStorage.getItem("yongastream_uzak") === "1") { document.body.classList.add("uzak"); telefonBolumUygula(); } } catch (e) {}
deckCiz();
if (GERCEK_MOD) {
  // Gerçek sürüm: "Tasarım önizlemesi" işareti ve OBS kartındaki önizleme uyarısı kalkar
  $("rozetSim").classList.add("gizli");
  var obsUyari = document.querySelector("#ayarGenel .bilgi.uyari, .kart .bilgi.uyari");
  if (obsUyari && /Tasarım önizlemesi/.test(obsUyari.textContent)) obsUyari.textContent = "OBS adresi ve şifresi bilgisayarda, kullanıcı klasöründeki ayar dosyasında durur (%APPDATA%\\yongastream\\veri\\ayar.json); şifre telefona hiç gelmez. Yakında burada otomatik bulunacak."; // dil-tr

  // --- Kimlik: bilgisayarda açılan sayfa her şeyi düzenler; telefon/tablet sadece Panel'i görür
  // --- PWA: şifreli bağlantıda service worker kaydı; Chrome "kurulabilir" deyince menüde "Kur" düğmesi
  var kurOlayi = null, kurBtn = $("kurDugme");
  if (window.isSecureContext && "serviceWorker" in navigator && !DENEME) { // "Cihazı dene" çerçevesi service worker kurmaz
    // Kurulum portu service worker'a adresle verilir: bilgisayara ulaşılamayınca (ör. sertifika yenilenmiş, telefon eskisine güveniyor)
    // çıkan sayfada "Sertifikayı yenile" düğmesi kurulum sayfasını açar (sw.js)
    fetch("/kurulum-bilgi.json", { cache: "no-store" }).then(function (y) { return y.json(); }).catch(function () { return {}; }).then(function (b) {
      return navigator.serviceWorker.register("/sw.js" + (b && /^\d{1,5}$/.test(String(b.port)) ? "?p=" + b.port : ""));
    }).then(function (r) {
      // Seçili dilin dosyası çevrimdışı takımına girsin (sw.js DIL_DOSYASI; Türkçe zaten içinde). Bu istek service worker'dan geçer.
      if (Dil.aktif() !== Dil.ANA) fetch("/dil/" + Dil.aktif() + ".json").catch(function () {});
      // Uygulama arka plandan öne gelince (kapatıp açınca sayfa yeniden yüklenmeyebilir) yeni sürüm var mı diye bak
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") r.update().catch(function () {}); });
    }).catch(function (e) { kayitEkle("uyari", "Service worker kaydedilemedi: " + e.message); });
    // Yeni sürüm (sw.js SURUM) devralınca sayfa bir kez kendiliğinden yenilenir. İlk kurulumda (öncesinde denetçi yoktu) ve
    // ikinci kez yenilenmez: döngü olmaz. Ekranlar'da gönderilmemiş değişiklik varken beklenir (bir sonraki açılışta gelir).
    var swVardi = !!navigator.serviceWorker.controller, swYenilendi = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!swVardi || swYenilendi || (typeof ekranDegisti !== "undefined" && ekranDegisti)) return;
      swYenilendi = true; location.reload();
    });
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); kurOlayi = e;
    if (baglanti.kimlik && !baglanti.kimlik.yerel) kurBtn.classList.remove("gizli");
  });
  window.addEventListener("appinstalled", function () { kurOlayi = null; kurBtn.classList.add("gizli"); kuruldu = true; anaEkranCiz(); toast(T("a.baslat.kurulduArtikAnaEkrandaki")); });
  // Ayarlar → Genel → "Ana ekrana ekle" (telefon, tablet): tarayıcının kendi kurma penceresi; o yoksa kısa tarif. iPhone'da tarayıcı böyle
  // bir pencere vermez; ana ekran uygulaması Safari'nin kaydını görmez (WebKit), ilk açılışta yeniden kod ister: tarif bunu söyler.
  // Uygulama olarak açıksa, kurulduysa ya da bağlantı şifresizse (kurulamaz) satır yok; bilgisayarda gerekmez (tarayıcıda kullanılır).
  var kuruldu = false, uygulamaModu = window.matchMedia("(display-mode: standalone), (display-mode: minimal-ui)");
  function anaEkranCiz() {
    var k = $("anaEkranKart"), gor = !!baglanti.kimlik && !baglanti.kimlik.yerel && !DENEME && window.isSecureContext && isletimTuru() !== "bilgisayar" && !kuruldu && !uygulamaModu.matches && navigator.standalone !== true;
    k.classList.toggle("gizli", !gor);
    if (gor && !k.firstChild) k.appendChild(Parca.satir({ simge: "kur", ad: T("a.baslat.anaEkranaEkle"), tekSira: true, sag: Parca.dugme({ yazi: T("a.baslat.kurEkle"), tikla: function () {
      if (kurOlayi) return kurBtn.onclick();
      Parca.pencere({ baslik: T("a.baslat.anaEkranaEkle"), icerik: [el("ol", {}, (isletimTuru() === "ios" ? ["kurIos1", "kurIos2", "kurIos3"] : ["kurAndroid1", "kurAndroid2"])
        .map(function (a) { return el("li", { metin: T("a.baslat." + a) }); }))], dugmeler: [{ yazi: T("a.ayarMenusu.kapat"), tur: "ana" }] });
    } }) }));
  }
  uygulamaModu.addEventListener("change", anaEkranCiz);
  kurBtn.onclick = function () {
    if (!kurOlayi) return;
    kurOlayi.prompt();
    kurOlayi.userChoice.then(function () { kurOlayi = null; kurBtn.classList.add("gizli"); });
  };

  // --- Ekran kararmasın (Wake Lock): sadece telefon/tablette ve şifreli bağlantıda çalışır
  var uyanik = null;
  function uyanikTut() {
    if (!baglanti.kimlik || baglanti.kimlik.yerel || DENEME || !("wakeLock" in navigator) || document.visibilityState !== "visible" || uyanik) return;
    navigator.wakeLock.request("screen").then(function (w) {
      uyanik = w; w.addEventListener("release", function () { uyanik = null; });
    }).catch(function (e) { kayitEkle("uyari", "Ekranı açık tutma izni alınamadı: " + e.message); });
  }
  document.addEventListener("visibilitychange", uyanikTut);

  baglanti.on("kimlik", function (k) {
    document.body.classList.toggle("uzak", !k.yerel);
    try { localStorage.setItem("yongastream_uzak", k.yerel ? "0" : "1"); } catch (e) {}
    kurBtn.classList.toggle("gizli", k.yerel || !kurOlayi);
    anaEkranCiz();
    if (!k.yerel) {
      uyanikTut();
      if (!window.isSecureContext) kayitEkle("uyari", T("a.baslat.sifresizBaglantiUygulamaOlarak"));
    }
    pcPanelUygula();      // bilgisayar penceresi: Panel/Makro varsayılan gizli, Düzenleyici açılır
    telefonBolumUygula(); // telefonda izin verilmeyen bir bölümdeysek Panel'e döner
    gorevUygula();        // bu cihaza bir görev verildiyse (sahneler, sesler…) oraya geçer
    if (!k.yerel && aktifBolum === "ayar" && !ayarSekmeleri().some(function (x) { return x[0] === ayarGrup; })) { ayarGrup = "genel"; bolumAc("ayar", true); }
  });

  // --- Ortak ayarlar: sunucudan gelir, değişince bütün cihazlarda yenilenir
  baglanti.on("ayarlar", function (m) {
    var yerel = baglanti.kimlik && baglanti.kimlik.yerel;
    if (!m.V) {
      // Sunucuda henüz ayar yok: ilk kez bilgisayardan açılınca bu tarayıcıdaki ayarlar sunucuya taşınır.
      // Telefon kendi örnek ayarlarını göndermez; bilgisayar bağlanana kadar bekler.
      if (yerel) { sunucuSurum = m.surum || 0; sunucuAyarHazir = true; kaydet(); kayitEkle("bilgi", T("a.baslat.buBilgisayardakiAyarlarSunucuya")); }
      return;
    }
    // Bağlantı yokken burada yapılan değişiklik varsa ve sunucudaki ayarlar o arada DEĞİŞMEDİYSE gönderilir.
    // Değiştiyse (başka cihaz düzenlemiş) sunucudaki geçerli olur; buradaki eski kopya onun üstüne yazılmaz.
    var cakisma = !!m.cakisma || (bekleyenAyar && sunucuAyarHazir && m.surum !== sunucuSurum);
    if (bekleyenAyar && sunucuAyarHazir && !cakisma) { kaydet(); kayitEkle("bilgi", T("a.baslat.baglantiYokkenYapilanDegisiklikl")); return; }
    if (cakisma) {
      clearTimeout(ayarGonderZ); clearTimeout(ayarOnayZ); bekleyenAyar = false; ayarGonderimde = false; ayarKirli = false;
      kayitEkle("uyari", T("a.baslat.ayarlarBaskaBirCihazda"));
      if (m.sebep) toast(m.sebep);
      else if (ayarKullaniciDegisti) toast(T("a.baslat.ayarlarBaskaCihazdaDegismis"));
      ayarKullaniciDegisti = false;
    }
    sunucuSurum = m.surum;
    V = vDuzelt(m.V);
    ekranGoc(V.ekranlar);
    try { localStorage.setItem(ANAHTAR, JSON.stringify(V)); } catch (e) {}
    var ilk = !sunucuAyarHazir;
    sunucuAyarHazir = true;
    cihazGorunumTohumla(); // ilk ortak ayarla bu cihazın görünüşü bir kez kopyalanır (Z3-53)
    if (!V.sayfalar.some(function (p) { return p.id === aktifSayfa; })) aktifSayfa = kayitliSayfa();
    // Ekranlar bölümünde kaydedilmemiş değişiklik varsa ona dokunma
    if (typeof ekranDegisti !== "undefined" && !ekranDegisti) taslak = JSON.parse(JSON.stringify(V.ekranlar));
    else if (typeof taslakTemaRenginiEsitle === "function") taslakTemaRenginiEsitle(); // taslak kalsa da tema rengi güncel olsun (I11)
    menuSimgeUygula();
    koseUygula();
    temaUygula(); // tema rengi başka cihazda değiştiyse burada da hemen
    deckCiz();
    telefonBolumUygula();
    gorevUygula();
    if (aktifBolum === "duzen") { dzCiz(); dzBolumIcerikCiz(); }
    if (aktifBolum === "ayar") bolumAc("ayar", true);
    if (!ilk) kayitEkle("bilgi", T("a.baslat.ayarlarBaskaBirCihazdan"));
    if (!yerel) cihazKendiniTanit();
  });

  // Kayıt sunucuya ulaştı: yeni sürümü öğren; o sırada başka değişiklik yapıldıysa şimdi gönder
  baglanti.on("ayarlarKaydedildi", function (m) {
    sunucuSurum = m.surum; ayarGonderimde = false; clearTimeout(ayarOnayZ);
    if (ayarKirli) { ayarKirli = false; ayarGonder(); } else ayarKullaniciDegisti = false;
  });
  // Kayıt yoldayken bağlantı koptuysa ulaşıp ulaşmadığı bilinmez: bağlanınca sürüme bakılarak karar verilir
  baglanti.on("sunucu", function (acik) {
    if (!acik) clearTimeout(ayarOnayZ);
    if (!acik && (ayarGonderimde || ayarKirli)) { ayarGonderimde = false; ayarKirli = false; bekleyenAyar = true; }
  });

  // --- Telefon/tablet kendini tanıtır: Düzenleyici'deki "Cihazlarım" listesine kendiliğinden girer, ölçüsü de gider.
  //     Cihazın kimliği eşleştirmede verilen kimliktir; ayrıca "bu cihaz hangisi" seçmeye gerek kalmaz.
  var tanitZ = null;
  // Ekranın yapısı: güvenli alan boşlukları (kamera/çentik, durum çubuğu, alttaki gezinme çubuğu), piksel yoğunluğu, ekran ölçüsü.
  // Düzenleyici'deki sanal cihaz bunlardan köşe ve kamera tahmini yapar. Sadece dik dururken okunur (yatayda boşluklar yer değiştirir).
  function ekranYapisi() {
    var p = el("div", { sinif: "p-guvenli-olcer" }); // motor sınıfı (parcalar.css): görünmez, padding = güvenli alan
    document.body.appendChild(p);
    var s = getComputedStyle(p), r = function (v) { return Math.round(parseFloat(v) || 0); };
    var e = { ust: r(s.paddingTop), sag: r(s.paddingRight), alt: r(s.paddingBottom), sol: r(s.paddingLeft),
      dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100, sg: (screen && screen.width) || 0, sy: (screen && screen.height) || 0,
      os: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : /Android/i.test(navigator.userAgent) ? "android" : "" };
    p.remove();
    return e;
  }
  window.cihazKendiniTanit = function () {
    var k = baglanti.kimlik; if (!k || k.yerel || k.deneme || !sunucuAyarHazir) return; // "Cihazı dene" kendini tanıtmaz
    var g = innerWidth, y = innerHeight, yatay = g > y;
    var kisa = Math.min(g, y), uzun = Math.max(g, y);
    var c = cihazBul(k.id), degisti = false;
    if (!c) {
      c = { id: k.id, ad: kisa >= 600 ? T("a.baslat.tabletim") : T("a.baslat.telefonum"), tur: kisa >= 600 ? "tablet" : "telefon",
        olcu: yatay ? { g: kisa, y: uzun } : { g: g, y: y } };
      if (yatay) c.olcuYatay = { g: g, y: y };
      if (V.cihazlar.some(function (x) { return x.ad === c.ad; })) c.ad = c.ad + " " + (V.cihazlar.length + 1);
      V.cihazlar.push(c); degisti = true;
      kayitEkle("bilgi", "Bu cihaz Düzenleyici'ye eklendi: " + c.ad, g + "×" + y);
    } else if (c.tur !== "fold") {
      // Sadece şu anki duruşun ölçüsü güncellenir; diğeri korunur
      var hedef = yatay ? "olcuYatay" : "olcu", eski = c[hedef];
      if (!eski || eski.g !== g || eski.y !== y) { c[hedef] = { g: g, y: y }; degisti = true; }
    }
    if (!yatay) { var ey = ekranYapisi(); if (JSON.stringify(c.ekran || null) !== JSON.stringify(ey)) { c.ekran = ey; degisti = true; } }
    buCihazAyarla(c.id);
    if (degisti) { kaydet(true); deckCiz(); }
  };
  // Ekran döndürülünce ya da tarayıcı çubuğu açılıp kapanınca ölçü değişir; durulunca bir kez gönder
  window.addEventListener("resize", function () { clearTimeout(tanitZ); tanitZ = setTimeout(window.cihazKendiniTanit, 1500); });

  // Telefon dik/yatay çevrilince bilgisayardaki Düzenleyici aynı duruşa geçer (kaydedilmez, anlık bilgi)
  var sonDurus = null;
  function durusGonder() {
    var k = baglanti.kimlik; if (!k || k.yerel) return;
    var d = innerWidth > innerHeight ? "yatay" : "dikey";
    if (d === sonDurus) return;
    if (baglanti.gonder({ tip: "durus", durum: d })) sonDurus = d;
  }
  window.addEventListener("resize", durusGonder);
  // Bazı telefonlarda döndürmede resize gecikir; yön değişikliğini ayrıca dinle
  try { matchMedia("(orientation: landscape)").addEventListener("change", function () { setTimeout(function () { durusGonder(); window.cihazKendiniTanit(); }, 400); }); } catch (e) {}
  baglanti.on("kimlik", function () { sonDurus = null; durusGonder(); modelGonder(); });
  // Android Chrome cihazın modelini verebilir (şifreli bağlantıda); yoksa sessizce geçilir. Kaydedilmez, sadece bilgisayardaki Düzenleyici görür.
  function modelGonder() {
    var k = baglanti.kimlik; if (!k || k.yerel) return;
    try {
      var u = navigator.userAgentData;
      if (u && u.getHighEntropyValues) u.getHighEntropyValues(["model"]).then(function (v) { if (v && v.model) baglanti.gonder({ tip: "cihazModel", model: String(v.model).slice(0, 60) }); }, function () {});
    } catch (e) {}
  }

  baglanti.on("cihazDurus", function (m) {
    if (aktifBolum !== "duzen") return;
    var c = cihazBul(m.id); if (!c || c.tur === "fold" || dz.cihazId !== m.id) { if (c) dzCiz(); return; }
    // Telefon çevrilince Düzenleyici de o duruşa geçer; AMA bu duruşta kaydedilmemiş değişiklik (ör. az önce kopyalanan düzen)
    // varsa geçmez: yoksa "Kaydet" yanlış duruşu gönderiyordu ve kopyalanan düzen telefona hiç gitmiyordu.
    if (dz.durum !== m.durum && dzFarkli(c, dz.durum, false)) {
      toast(T("a.baslat.cevrildiAma", { ad: c.ad, durum: dz.durum === "yatay" ? T("a.duzenleyici.yatay") : T("a.duzenleyici.dikey") })); dzCiz(); return;
    }
    if (dz.durum !== m.durum) { dz.durum = m.durum; dz.secili = null; dzCiz(); toast(m.durum === "yatay" ? T("a.baslat.yatayaCevrildi", { ad: c.ad }) : T("a.baslat.dikeyeCevrildi", { ad: c.ad })); }
    else dzCiz();
  });

  // --- Eşleşmemiş telefon: ekranın ortasında açık bir uyarı + kodu elle yazma kutusu
  baglanti.on("red", function (sebep) {
    if (document.querySelector(".eslesme-perde")) return;
    // Karşılama eşleşmeden sonraya kalır (Z3-26: iki pencere üst üste açılıyordu); okundu sayılmaz, bağlanınca bir dahaki açılışta gelir
    var krs = $("karsilama"); if (krs) krs.classList.add("gizli");
    var kodAlan = Parca.alan({ etiket: T("a.baslat.eslesmeKodu"), etiketGizli: true, enFazla: 8, yerTutucu: T("a.baslat.orK7qm2xpa") }), kutu = kodAlan.girdi;
    kutu.classList.add("eslesme-girdi");
    kutu.setAttribute("autocapitalize", "characters"); kutu.setAttribute("autocomplete", "off"); kutu.setAttribute("spellcheck", "false");
    var perde = null;
    var gonderKod = function () {
      if (kutu.value.trim().length < 8) return toast(T("a.baslat.kod8Karakter"));
      perde.kapat(); baglanti.kodlaEslestir(kutu.value);
    };
    kutu.addEventListener("keydown", function (e) { if (e.key === "Enter") gonderKod(); });
    // Eşleşmeden kapatılamaz (dışarı dokunma ve Esc kapatmaz); telefonda klavye kendiliğinden açılmasın diye odak verilmez
    perde = Parca.pencere({ baslik: T("a.baslat.buTelefonHenuzBilgisayara"), perdeSinif: "eslesme-perde", disariKapat: false, escKapat: false, odak: false,
      icerik: [el("p", { metin: sebep }),
        el("p", { metin: T("a.baslat.bilgisayardaYongastreamDuzenleyi") }),
        kodAlan],
      dugmeler: [{ yazi: T("a.baslat.baglan"), tur: "ana", kapatma: false, tikla: gonderKod }] });
  });

  // --- Yeni cihaz onayı: telefonda bekleme bildirimi; bilgisayarda "İzin ver / Reddet" (karar sadece bilgisayardan, sunucu denetler).
  // Bilgisayardaki bütün pencerelerde aynı anda açılır; biri karar verince ya da süre dolunca hepsinde kapanır (eslesmeOnayBitti).
  // Doğrulama sayısı: telefonda ve bilgisayarda aynı sayı görünür; ne işe yaradığı Rehber'de.
  var bekleyenPencere = null;
  baglanti.on("eslesmeBekliyor", function (m) {
    if (!m.dogrulama) return Parca.bildirim(T("a.baslat.bilgisayardaOnayBekleniyor"), { sure: m.sure || 60000 });
    if (bekleyenPencere) bekleyenPencere.kapat();
    bekleyenPencere = Parca.pencere({ baslik: T("a.baslat.bilgisayardaOnayBekleniyor2"), rol: "alertdialog",
      icerik: [Parca.yildiz({ buyuk: true }), el("p", {}, [T("a.baslat.dogrulama"), el("b", { sinif: "dogrulama-kod", metin: m.dogrulama })])],
      dugmeler: [{ yazi: T("a.baslat.tamam"), tur: "ana" }] });
  });
  baglanti.on("kimlik", function () { if (bekleyenPencere) { bekleyenPencere.kapat(); bekleyenPencere = null; } });
  // Sertifika yenileme (V kartı): telefon yeni sertifikaya henüz güvenmiyor. Yayını bölmesin diye pencere değil, düğmeli bildirim;
  // düğme kurulum sayfasını "yeni sertifika" kipinde, eski sertifikayla doğrulanan bu şifreli adresten açar (yeni sertifika şifresiz
  // yoldan inmez); bittiğinde uygulamaya geri döner.
  baglanti.on("sertifikaYenile", function (m) {
    Parca.bildirim(T("a.baslat.sertifikaYenile"), { sure: 15000, dugmeYazi: T("a.baslat.sertifikaYenileDugme"),
      geriAl: function () { location.href = location.origin + "/kurulum.html?yeni=1"; } });
  });
  baglanti.on("red", function () { if (bekleyenPencere) { bekleyenPencere.kapat(); bekleyenPencere = null; } });
  var eslesmeOnaylari = {}, eslesmeUyarilari = {};
  // Aynı anda birden çok onay isteği: hepsinde uyarı rozeti
  function eslesmeUyariGuncelle() {
    var n = Object.keys(eslesmeOnaylari).length;
    Object.keys(eslesmeUyarilari).forEach(function (no) {
      var u = eslesmeUyarilari[no]; u.innerHTML = "";
      if (n > 1) u.appendChild(Parca.rozet(T("a.baslat.ayniAndaIstek", { sayi: n }), "kotu"));
    });
  }
  baglanti.on("eslesmeOnay", function (m) {
    if (!m.no || eslesmeOnaylari[m.no]) return;
    var secilenRol = "normal";
    var karar = function (izin) { delete eslesmeOnaylari[m.no]; delete eslesmeUyarilari[m.no]; eslesmeUyariGuncelle(); baglanti.gonder({ tip: "eslesmeKarar", no: m.no, izin: izin, rol: secilenRol }); };
    var rolSecim = Parca.secim({ etiket: T("a.ayarlar.rol"), deger: secilenRol, secenekler: (m.sifresiz ? [] : [["sahip", T("a.ayarlar.sahip")]]).concat([["normal", T("h.genel.normal")], ["kilitli", T("a.ayarMenusu.kilitli")]]),
      degisince: function (d) { secilenRol = d; } });
    var uyari = el("p");
    eslesmeUyarilari[m.no] = uyari;
    eslesmeOnaylari[m.no] = Parca.pencere({ baslik: T("a.baslat.yeniCihazBaglanmakIstiyor"), rol: "alertdialog", disariKapat: false, escKapat: false,
      icerik: [el("p", {}, [el("b", { metin: m.ad ? Dil.hazir(m.ad) : T("a.baslat.cihaz") }), m.sifresiz ? " " : null, m.sifresiz ? Parca.rozet(T("a.ayarlar.sifresiz"), "kotu") : null]),
        m.dogrulama ? el("p", {}, [T("a.baslat.dogrulama"), el("b", { sinif: "dogrulama-kod", metin: m.dogrulama })]) : null,
        m.tur || m.adres ? el("p", { metin: [m.tur, m.adres].filter(Boolean).join(" · ") }) : null,
        uyari, rolSecim],
      dugmeler: [{ yazi: T("a.baslat.reddet"), tikla: function () { karar(false); } }, { yazi: T("a.baslat.izinVer"), tur: "ana", tikla: function () { karar(true); } }] });
    eslesmeUyariGuncelle();
  });
  baglanti.on("eslesmeOnayBitti", function (m) {
    var p = eslesmeOnaylari[m.no]; delete eslesmeOnaylari[m.no]; delete eslesmeUyarilari[m.no];
    if (p) p.kapat();
    eslesmeUyariGuncelle();
  });

  // --- Eşleşmiş cihazlar (Düzenleyici → Cihazlar): gerçek liste
  baglanti.on("cihazListesi", function () { if (aktifBolum === "duzen" && dzBolum === "cihazlar") cihazlarCiz(); if (aktifBolum === "ayar") sahipCihazlarCiz(); });
  baglanti.on("kimlik", function () { if (aktifBolum === "ayar") { ayarSekmeCiz(); sahipCihazlarCiz(true); if (ayarGrup === "tanim") telTanimCiz(); } });
  baglanti.on("eslestirmeAdresi", function (m) {
    if (!m.adres) return;
    var k = /eslestir=([A-Z0-9]+)/.exec(m.adres);
    document.querySelectorAll(".eslesme-kod b").forEach(function (e) { e.textContent = k ? k[1] : "—"; }); // Cihazlar ve karşılama
  });
}
// Masaüstü programında açıldıysa: "Windows açılınca başlat" ayarı (sadece bu bilgisayarda)
if (window.yongaMasaustu) {
  // Kendi pencere çubuğu (çerçevesiz pencere; Parca.pencereCubugu): Windows başlık çubuğu yerine programın kendi çubuğu
  if (window.yongaMasaustu.pencere) {
    var pencereCubugu = Parca.pencereCubugu({ ad: document.title, api: window.yongaMasaustu.pencere,
      ekTuslar: SOHBET_PENCERESI ? [] : [{ simge: "bocek", etiket: T("a.tersGitti.dugme"), tikla: function () { if (window.tersGittiIsaretle) window.tersGittiIsaretle(); } },
        { simge: "fotograf", etiket: T("a.ekranGoruntusu.al"), tikla: ekranGoruntusuAl }] });
    document.body.prepend(pencereCubugu);
    // Adın yanında aşama ve sürüm ("beta 1.2.3"; tek kaynağı package.json "yongaAsama" + "version", sunucudan hosgeldin ile gelir; aşama yoksa rozet yok)
    baglanti.on("kimlik", function () { var k = baglanti.kimlik; pencereCubugu.rozet(k && k.asama === "beta" && !SOHBET_PENCERESI ? [T("a.ayarlar.asamaBeta"), k.surum].filter(Boolean).join(" ") : ""); });
  }
  $("masaustuKart").classList.remove("gizli");
  var otoKutu = $("otomatikBaslat");
  window.yongaMasaustu.otomatikBaslat().then(function (v) { otoKutu.checked = !!v; });
  otoKutu.onchange = function () {
    window.yongaMasaustu.otomatikBaslatAyarla(otoKutu.checked).then(function (v) {
      otoKutu.checked = !!v; toast(v ? T("a.baslat.windowsAcilincaBaslayacak") : T("a.baslat.windowsAcilincaBaslamayacak"));
    });
  };
}
// Yenilemeden önce hangi bölümdeysek oraya dön (telefonda izin verilmeyen bölüm olursa "kimlik" gelince Panel'e alınır)
try {
  var kayitliBolum = JSON.parse(localStorage.getItem("yongastream_bolum") || "null");
  if (kayitliBolum && kayitliBolum.b !== "deck" && $("bolum-" + kayitliBolum.b) && !SOHBET_PENCERESI) { // Sohbet'in ayrı penceresi kendi bölümünde kalır
    bolumAc(kayitliBolum.b === "hata" ? "ayar" : kayitliBolum.b, true); // Ayarlar yeniden açılışta Genel'den (sekme kayda yazılmaz)
  }
} catch (e) {}
pcPanelUygula(); // son bilinen: bu pencere bilgisayarsa Panel yerine Düzenleyici (son bölümüyle)
// Ekranı göster: örnek veride hemen; gerçek sürümde sunucudan ayarlar gelince (düğmeler bir kez, doğru haliyle çizilsin),
// sunucu cevap vermezse en geç 0,9 sn sonra
var ekraniGoster = function () {
  if (typeof pencereBekleniyor !== "undefined" && pencereBekleniyor) return;
  if (!document.documentElement.classList.contains("hazir")) Parca.ses.cal("acilis"); // Türkmorfizm sesi (Ayarlar'dan açıksa): ney
  document.documentElement.classList.add("hazir");
};
if (GERCEK_MOD) { baglanti.on("ayarlar", ekraniGoster); baglanti.on("red", ekraniGoster); setTimeout(ekraniGoster, 900); }
else ekraniGoster();
baglanti.baglan();
kayitEkle("bilgi", T("a.baslat.arayuzAcildi"), cihazTuru() + ", " + innerWidth + "×" + innerHeight);
// Açılış süreleri (yenileyince bekleme olursa nerede beklediği Ayarlar → Kayıt'ta görünsün). Sadece okur, davranışı değiştirmez.
(function () {
  try {
    var kok = document.documentElement, hazirMs = kok.classList.contains("hazir") ? performance.now() : 0;
    var gozcu = hazirMs ? null : new MutationObserver(function () { if (kok.classList.contains("hazir")) { hazirMs = performance.now(); gozcu.disconnect(); } });
    if (gozcu) gozcu.observe(kok, { attributes: true, attributeFilter: ["class"] });
    setTimeout(function () {
      if (gozcu) gozcu.disconnect();
      var n = performance.getEntriesByType("navigation")[0] || {}, b = performance.getEntriesByName("first-contentful-paint")[0];
      var ms = function (x) { return x ? Math.round(x) + " ms" : "—"; };
      kayitEkle("bilgi", T("a.baslat.acilisSureleri"), "service worker " + ms(n.workerStart) + " · istek " + ms(n.requestStart) + " · ilk bayt " + ms(n.responseStart) +
        " · sayfa " + ms(n.responseEnd) + " · ilk çizim " + ms(b && b.startTime) + " · betikler " + ms(n.domContentLoadedEventEnd) + " · ekran " + ms(hazirMs)); // dil-tr
    }, 6000);
  } catch (e) {}
})();
