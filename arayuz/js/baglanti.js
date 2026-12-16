// yongastream · baglanti.js · Bağlantı katmanı: örnek veri (SimuleSunucu) ve gerçek sunucu (GercekSunucu)
"use strict";
// Hata yalıtımı (MAKRO-PLAN.md §18): bir mesaj dinleyicisi hata verirse öbür dinleyiciler ve bağlantı çalışmaya devam eder; hata kayda yazılır
function dinleyiciCalistir(olay, f, veri) {
  try { f(veri); }
  catch (e) { try { arayuzHatasi(olay + ": " + (e && e.message || e)); kayitEkle("hata", T("hata.dinleyici", { olay: olay }), String(e && e.stack || e).slice(0, 600)); } catch (x) { /* kayıt hazır değil */ } }
}
// =====================================================================
// 2) BAĞLANTI KATMANI (şimdilik örnek veri, OBS yok)
//    Tasarım aşamasında "SimuleSunucu" sadece örnek sahne isimleri verir ve
//    düğmelerin görünüşü değişsin diye durumu hafızada tutar. Gerçek sürümde bunun yerine
//    bilgisayardaki sunucuya WebSocket ile bağlanan "GercekSunucu" gelecek.
//    Arayüzün geri kalanı sadece bu üç şeyi kullanır:
//      baglanti.komut(tur, veri)  -> Promise (sonuç ya da hata)
//      baglanti.on("durum", fn)   -> OBS'in anlık durumu
//      baglanti.on("baglanti", fn)-> "bagli" | "kopuk"
// =====================================================================
function SimuleSunucu() {
  var dinleyici = {}, self = this;
  this.gecikme = [40, 120];
  this.bagli = false; this.sonrakiHata = false; this.molaDk = 2;
  this.obs = {
    sahneler: [T("a.baglanti.basliyor"), T("a.baglanti.oyun"), T("a.baglanti.mola"), T("a.baglanti.kisaAra"), T("a.baglanti.18Uyari")],
    program: T("a.baglanti.basliyor"),
    sesler: { "Mikrofon": false, "Oyun sesi": false, "Masaüstü ses": false }, // true = kapalı // dil-tr
    kaynaklar: { "Takip et GIF": true, "Kamera": true, "Sosyal bant": true },   // true = görünür // dil-tr (önizleme örneği)
    // Gerçek sürümde bu listeler OBS'ten okunur: kısayollar (GetHotkeyList), filtreler (GetSourceFilterList), geçişler (GetSceneTransitionList)
    kisayollar: [T("a.baglanti.ekranGoruntusuAl"), T("a.baglanti.replayKaydet"), T("a.baglanti.basKonusMikrofon"), T("a.baglanti.kameraYakinlastir")],
    filtreler: [T("a.baglanti.kameraArkaPlanBulaniklastir"), T("a.baglanti.masaustuSesKazanc"), T("a.baglanti.mikrofonGurultuEngelleme"), T("a.baglanti.mikrofonGurultuKapisi"), T("a.baglanti.mikrofonKompresor"), T("a.baglanti.oyunRenkDuzeltme")],
    gecisler: [T("a.baglanti.kesme"), T("a.baglanti.solma"), T("a.baglanti.kaydirma"), T("a.baglanti.stinger")],
    gecisSecili: T("a.baglanti.solma"), sanalKamera: false, studyo: false, gecisSure: 300,
    // Sunucudaki biçimle aynı: sesAyar[kaynak] (seviye dB, izleme, cihaz = aygıt kimliği ya da null) ve
    // filtreAyar["Kaynak › Filtre"] (OBS filtre türü ve OBS'in ayar adları). Aygıt listesi "sesCihazlari" komutuyla gelir.
    sesAyar: {
      "Mikrofon": { seviye: -4, izleme: "kapali", cihaz: "quadcast", tur: "wasapi_input_capture" },
      "Oyun sesi": { seviye: -12, izleme: "kapali", cihaz: null, tur: "wasapi_process_output_capture" }, // dil-tr
      "Masaüstü ses": { seviye: -15, izleme: "kapali", cihaz: "default", tur: "wasapi_output_capture" } // dil-tr
    },
    filtreAyar: {
      "Kamera › Arka plan bulanıklaştır": { kaynak: T("a.ayarMenusu.kamera"), filtre: T("a.baglanti.arkaPlanBulaniklastir"), tur: "eklenti_bulaniklik", sira: 0, ayar: { guc: 40 } }, // dil-tr
      "Mikrofon › Gürültü engelleme": { kaynak: T("a.baglanti.mikrofon"), filtre: T("a.baglanti.gurultuEngelleme"), tur: "noise_suppress_filter_v2", sira: 0, ayar: { method: "rnnoise", suppress_level: -30, intensity: 1 } }, // dil-tr
      "Mikrofon › Gürültü kapısı": { kaynak: T("a.baglanti.mikrofon"), filtre: T("a.baglanti.gurultuKapisi"), tur: "noise_gate_filter", sira: 1, ayar: { close_threshold: -32, open_threshold: -26 } }, // dil-tr
      "Mikrofon › Kompresör": { kaynak: T("a.baglanti.mikrofon"), filtre: T("a.baglanti.kompresor"), tur: "compressor_filter", sira: 2, ayar: { ratio: 10, threshold: -18, output_gain: 0 } }, // dil-tr
      "Masaüstü ses › Kazanç": { kaynak: T("a.baglanti.masaustuSes"), filtre: T("a.ayarMenusu.kazanc"), tur: "gain_filter", sira: 0, ayar: { db: 2 } }, // dil-tr
      "Oyun › Renk düzeltme": { kaynak: T("a.baglanti.oyun"), filtre: T("a.baglanti.renkDuzeltme"), tur: "color_filter_v2", sira: 0, ayar: { brightness: 0, contrast: 0, saturation: 0, gamma: 0, opacity: 1 } } // dil-tr
    },
    filtreAcik: { "Kamera › Arka plan bulanıklaştır": true, "Mikrofon › Gürültü engelleme": true, "Mikrofon › Gürültü kapısı": true, "Mikrofon › Kompresör": false, "Masaüstü ses › Kazanç": true, "Oyun › Renk düzeltme": true }, // dil-tr
    yayin: false, yayinBaslangic: 0, kayit: false, replay: true,
    molaBitis: 0
  };
  function yay(olay, veri) { (dinleyici[olay] || []).forEach(function (f) { dinleyiciCalistir(olay, f, veri); }); }
  this.on = function (olay, f) { (dinleyici[olay] = dinleyici[olay] || []).push(f); };
  this.durumGonder = function () { yay("durum", JSON.parse(JSON.stringify(self.obs))); };
  this.baglan = function () {
    setTimeout(function () { self.bagli = true; yay("baglanti", "bagli"); self.durumGonder(); }, 400);
  };
  this.kopar = function () {
    self.bagli = false; yay("baglanti", "kopuk");
    setTimeout(function () { self.bagli = true; yay("baglanti", "bagli"); self.durumGonder(); }, 4000);
  };
  this.komut = function (tur, veri) {
    return new Promise(function (coz, reddet) {
      if (!self.bagli) return reddet(new Error("OBS'e bağlı değil")); // dil-tr
      var ms = self.gecikme[0] + Math.random() * (self.gecikme[1] - self.gecikme[0]);
      setTimeout(function () {
        if (self.sonrakiHata) { self.sonrakiHata = false; return reddet(new Error("OBS komutu reddetti (simüle hata)")); } // dil-tr
        var o = self.obs, d = veri || {};
        switch (tur) {
          case "sahne":
            if (o.sahneler.indexOf(d.hedef) < 0) return reddet(new Error("Sahne bulunamadı: " + d.hedef)); // dil-tr
            o.program = d.hedef;
            if (d.hedef === "Mola") o.molaBitis = Date.now() + self.molaDk * 60000;
            break;
          case "ses":
            if (!(d.hedef in o.sesler)) return reddet(new Error("Ses kaynağı bulunamadı: " + d.hedef)); // dil-tr
            o.sesler[d.hedef] = d.islem === "kapat" ? true : d.islem === "ac" ? false : !o.sesler[d.hedef]; break;
          case "kaynak":
            if (!(d.hedef in o.kaynaklar)) return reddet(new Error("Kaynak bulunamadı: " + d.hedef)); // dil-tr
            o.kaynaklar[d.hedef] = !o.kaynaklar[d.hedef]; break;
          case "yayin": o.yayin = !o.yayin; o.yayinBaslangic = o.yayin ? Date.now() : 0; break;
          case "kayit": o.kayit = !o.kayit; o.kayitBaslangic = o.kayit ? Date.now() : 0; break;
          case "replay": case "fotoAl": case "klipAl": break;
          case "molaUzat": case "molaKisalt": d = { dk: tur === "molaUzat" ? 1 : -1 }; // (örnek veri) aşağıdaki gibi
          case "molaSure":
            o.molaBitis = Math.max(o.molaBitis || Date.now(), Date.now()) + (d.dk || 1) * 60000; break;
          case "bantGoster": case "kesIsareti": case "kurguIsareti": case "kayanBant": case "otomasyon": break;
          case "kisayol": case "ekranGoruntusu": case "kameraKonum": break;
          case "filtre": o.filtreAcik = o.filtreAcik || {}; o.filtreAcik[d.hedef] = !o.filtreAcik[d.hedef]; break;
          case "gecis": o.gecisSecili = d.hedef; break;
          case "sanalKamera": o.sanalKamera = !o.sanalKamera; break;
          case "studyo": o.studyo = !o.studyo; break;
          case "sesCihazlari":
            self.durumGonder();
            return coz({ ms: Math.round(ms), liste: [{ deger: "default", ad: T("a.baglanti.varsayilanWindowsTaSecili") }, { deger: "quadcast", ad: T("a.baglanti.hyperxQuadcast") },
              { deger: "usb", ad: T("a.baglanti.kulaklikMikrofonuUsb") }, { deger: "realtek", ad: T("a.baglanti.realtekMikrofon") }] });
          case "filtreTurleri":
            return coz({ ms: Math.round(ms), liste: [["noise_suppress_filter_v2", T("a.baglanti.gurultuEngelleme"), 1], ["noise_gate_filter", T("a.baglanti.gurultuKapisi"), 1], ["compressor_filter", T("a.baglanti.kompresor"), 1],
              ["gain_filter", T("a.ayarMenusu.kazanc"), 1], ["color_filter_v2", T("a.baglanti.renkDuzeltme"), 0], ["chroma_key_filter_v2", T("a.baglanti.yesilPerdeChromaKey"), 0], ["crop_filter", T("a.baglanti.kirp"), 0]]
              .map(function (x) { return { tur: x[0], ad: x[1], ses: !!x[2] }; }) });
          case "filtreVarsayilan": return coz({ ms: Math.round(ms), ayar: {} });
          case "kaynakAyar":
            var k0 = d.kaynak;
            if (d.sesAyar && o.sesAyar[k0]) {
              var sa = o.sesAyar[k0], dv = d.sesAyar;
              sa.seviye = dv.seviye; sa.izleme = dv.izleme; if (sa.cihaz != null && dv.cihaz) sa.cihaz = dv.cihaz;
              if (dv.sessiz != null) o.sesler[k0] = dv.sessiz;
            }
            if (d.oge && typeof d.gorunur === "boolean") o.kaynaklar[d.oge] = d.gorunur;
            (d.filtreler || []).forEach(function (f) {
              var k = k0 + " › " + f.ad;
              if (f.sil) { delete o.filtreAyar[k]; delete o.filtreAcik[k]; o.filtreler = o.filtreler.filter(function (x) { return x !== k; }); return; }
              if (f.yeni) { o.filtreAyar[k] = { kaynak: k0, filtre: f.ad, tur: f.tur, sira: 99, ayar: {} }; o.filtreler.push(k); }
              if (!o.filtreAyar[k]) return;
              if (typeof f.acik === "boolean") o.filtreAcik[k] = f.acik;
              Object.assign(o.filtreAyar[k].ayar, f.ayar || {});
            });
            if (d.gecis) o.gecisSecili = d.gecis;
            if (d.gecisSure) o.gecisSure = d.gecisSure;
            break;
          case "ekranAyar": var mo = (d.liste || []).filter(function (x) { return /mola/i.test(x.ad); })[0]; if (mo && mo.dk) self.molaDk = mo.dk; break;
          default: return reddet(new Error(T("a.baglanti.bilinmeyenKomut", { tur: tur })));
        }
        self.durumGonder();
        coz({ ms: Math.round(ms) });
      }, ms);
    });
  };
}
// ---------------------------------------------------------------------
// GercekSunucu: bilgisayardaki yongastream sunucusuna WebSocket (/ws) ile bağlanır.
// Sayfa sunucudan açıldıysa (http://...) bu kullanılır; dosyadan açıldıysa (file://) örnek veri.
//   Eşleştirme: QR'daki adres #eslestir=KOD taşır (sunucuya giden istekte yok) -> bilgisayarda "İzin ver" denince
//   sunucu kalıcı anahtar verir -> tarayıcıda saklanır.
// ---------------------------------------------------------------------
function GercekSunucu() {
  var dinleyici = {}, self = this, ws = null, sira = 0, bekleyen = {}, bekleme = 1000, zaman = null, listeDisi = {};
  var ANAHTAR = "yongastream_anahtar";
  this.bagli = false;           // OBS'e bağlı mı (sunucu üzerinden)
  this.sunucuBagli = false;     // sunucuya bağlı mı
  this.reddedildi = false;
  function yay(olay, veri) { (dinleyici[olay] || []).forEach(function (f) { dinleyiciCalistir(olay, f, veri); }); }
  function not(tur, m) { try { kayitEkle(tur, m); } catch (e) {} }
  function anahtarOku() { try { return localStorage.getItem(ANAHTAR); } catch (e) { return null; } }
  function anahtarYaz(a) { try { localStorage.setItem(ANAHTAR, a); } catch (e) {} }
  function cihazAdi() {
    var u = navigator.userAgent;
    if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "iPad";
    if (/iPhone/.test(u)) return "iPhone";
    if (/Android/.test(u)) return /Mobile/.test(u) ? T("a.baglanti.androidTelefon") : T("a.baglanti.androidTablet");
    return T("a.baglanti.tarayici");
  }
  // Eşleştirme kodunu ve yerel belirteci adresten ("#" sonrası) al ve adresten sil (geçmişte/ekran görüntüsünde kalmasın)
  var eslestirKodu = null, YEREL = "yongastream_yerel";
  var buBilgisayar = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  try {
    var hp = new URLSearchParams(location.hash.slice(1));
    eslestirKodu = hp.get("eslestir");
    // Electron'suz açılış (BASLAT.bat): yerel belirteç adresle gelir, sekme kapanana kadar sessionStorage'da durur
    if (buBilgisayar && hp.get("yerel")) sessionStorage.setItem(YEREL, hp.get("yerel"));
    if (eslestirKodu || hp.get("yerel")) history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}
  // Bilgisayarın kendi penceresi: yerel belirteç (Electron ön yüklemesinden ya da sekmeden). Telefonda hiç çağrılmaz.
  function yerelBelirtec(sonra) {
    if (!buBilgisayar) return sonra("");
    // "Cihazı dene" (deneme.js): belirteç, çerçeveyi açan bilgisayar penceresinden alınır (kendi deposu bellekte, boş)
    if (typeof DENEME !== "undefined" && DENEME) {
      try { return DENEME.ust.baglanti.yerelBelirtec(sonra); } catch (e) { return sonra(""); }
    }
    var y = ""; try { y = sessionStorage.getItem(YEREL) || ""; } catch (e) {}
    if (window.yongaMasaustu && typeof window.yongaMasaustu.yerelBelirtec === "function") {
      return window.yongaMasaustu.yerelBelirtec().then(function (b) { sonra(b || y); }, function () { sonra(y); });
    }
    sonra(y);
  }
  // QR resmi gibi bilgisayara özel istekler için (ayarlar.js)
  this.yerelBelirtec = yerelBelirtec;

  // "Verileri sıfırla"dan sonra (kart YD B1; sunucu/yedek-ortak.js sifirlama-izi.json): sunucunun numarası bu sayfanın açılırken
  // okuduğundan farklıysa sayfa eski düzeni hâlâ hafızasında ve tarayıcı kaydında tutuyor demektir. Bilgisayarda bütün kayıt, telefonda
  // düzenin kopyası silinir (telefonun görünüş seçimleri ve eşleşme anahtarı kendisinindir, durur) ve sayfa temiz açılır; eski düzen
  // sunucuya geri yazılamaz. Numarası olmayan (hiç sıfırlanmamış) programda hiçbir şey yapılmaz: ilk kurulumdaki taşıma yolu aynı.
  var IZ_ANAHTAR = "yongastream_sifirlama", bilinenIz = null, yenileniyor = false;
  try { bilinenIz = localStorage.getItem(IZ_ANAHTAR); } catch (e) { /* depo kapalı: temizlenecek kayıt da yok */ }
  function sifirlandiysaTemizle(m) {
    if (typeof m.sifirlama !== "string" || !m.sifirlama || m.sifirlama === bilinenIz || (typeof DENEME !== "undefined" && DENEME)) return false;
    try {
      var eskiVar = !!m.yerel || !!localStorage.getItem("yongastream_v1");
      if (m.yerel) localStorage.clear();
      else ["yongastream_v1", "yongastream_sayfa"].forEach(function (a) { localStorage.removeItem(a); });
      localStorage.setItem(IZ_ANAHTAR, m.sifirlama);
      if (localStorage.getItem(IZ_ANAHTAR) !== m.sifirlama) return false; // yazılamıyorsa yenileme döngüsü olmasın
    } catch (e) { return false; }
    bilinenIz = m.sifirlama;
    if (!eskiVar) return false; // ilk kez eşleşen telefon: yenilemeye gerek yok
    yenileniyor = true; // arkadan gelen "ayarlar" eski sayfada işlenmesin
    location.reload();
    return true;
  }

  var ilkDurum = true;
  function obsDurum(d) {
    var yeni = d === "bagli";
    if (yeni === self.bagli && !ilkDurum) return;
    ilkDurum = false;
    self.bagli = yeni; yay("baglanti", yeni ? "bagli" : "kopuk");
  }
  function hepsiniReddet(mesaj) {
    Object.keys(bekleyen).forEach(function (id) { bekleyen[id].reddet(new Error(mesaj)); clearTimeout(bekleyen[id].z); });
    bekleyen = {};
  }
  function yenidenDene() {
    clearTimeout(zaman);
    if (self.reddedildi) return;
    zaman = setTimeout(self.baglan, bekleme);
    bekleme = Math.min(bekleme * 1.6, 10000);
  }
  // Açılma süre sınırı (C2 kartı; karar 6.12 "ağ değişince telefonda takılı kalıyor"): ağ değişince eski adrese giden bağlantı
  // "bağlanıyor"da onlarca saniye asılı kalabilir, kapanma olayı da gelmez. Süresinde açılmayan bağlantı bırakılır ve yeniden denenir;
  // her başarısız açılışta süre biraz uzar (yavaş ağda hiç bağlanamama olmasın), bağlanınca başa döner.
  var ACILIS_SURE = 6000, ACILIS_EN_COK = 15000, acilisSure = ACILIS_SURE, acilisZaman = null, acilisBasi = 0;
  function birak(bu) {
    if (!bu || ws !== bu || bu.readyState !== 0) return false;
    bu.onopen = bu.onmessage = bu.onclose = bu.onerror = null;
    try { bu.close(); } catch (e) { /* zaten kapanıyor */ }
    acilisSure = Math.min(acilisSure + 3000, ACILIS_EN_COK);
    kapandi(bu);
    return true;
  }
  function kapandi(bu) {
    if (ws !== bu) return;
    clearTimeout(acilisZaman);
    var oncedenBagli = self.sunucuBagli;
    self.sunucuBagli = false; ws = null; self.kimlik = null; yay("sunucu", false);
    hepsiniReddet(T("a.baglanti.bilgisayardakiSunucuylaBaglantiK"));
    obsDurum("kopuk");
    if (oncedenBagli && !self.reddedildi) not("uyari", T("a.baglanti.sunucuBaglantisiKoptuYeniden"));
    yenidenDene();
  }
  this.on = function (olay, f) { (dinleyici[olay] = dinleyici[olay] || []).push(f); };
  this.baglan = function () {
    clearTimeout(zaman);
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    try { ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws"); }
    catch (e) { return yenidenDene(); }
    var bu = ws;
    acilisBasi = Date.now();
    clearTimeout(acilisZaman);
    acilisZaman = setTimeout(function () { birak(bu); }, acilisSure);
    ws.onopen = function () {
      clearTimeout(acilisZaman); acilisSure = ACILIS_SURE;
      self.sunucuBagli = true; bekleme = 1000; yay("sunucu", true);
      if (typeof Parca !== "undefined" && Parca.ses) Parca.ses.cal("baglandi"); // Türkmorfizm sesi (Ayarlar'dan açıksa): homus
      if (eslestirKodu) { ws.send(JSON.stringify({ tip: "eslestir", kod: eslestirKodu, ad: cihazAdi(), dil: Dil.aktif() })); eslestirKodu = null; }
      else {
        var bu = ws;
        yerelBelirtec(function (b) {
          if (bu.readyState !== 1) return;
          var m = { tip: "merhaba", anahtar: anahtarOku(), dil: Dil.aktif() };
          if (b) m.yerel = b;
          if (typeof DENEME !== "undefined" && DENEME) { delete m.anahtar; m.deneme = { cihaz: DENEME.cihaz, rol: DENEME.rol }; }
          bu.send(JSON.stringify(m));
        });
      }
    };
    ws.onmessage = function (e) {
      if (yenileniyor) return;
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      switch (m.tip) {
        case "anahtar": anahtarYaz(m.anahtar); not("bilgi", T("a.baglanti.buCihazBilgisayarlaEslesti")); break;
        case "hosgeldin":
          if (sifirlandiysaTemizle(m)) return;
          // Program güncellendiyse (arayüz dosyaları değişmiş) eski sayfa yeni düğmeleri tanımaz: sayfayı yenile
          // Açık pencere varken yenilenmez, pencere kapanınca yenilenir: içindeki iş (bekleyen liste, yarım form) kaybolmasın (Z9 A Ek)
          if (m.arayuzKod) {
            if (self.arayuzKod && self.arayuzKod !== m.arayuzKod) {
              if (!document.querySelector(".onay-perde")) { location.reload(); return; }
              if (!self.yenileZ) self.yenileZ = setInterval(function () { if (!document.querySelector(".onay-perde")) location.reload(); }, 1000);
            } else self.arayuzKod = m.arayuzKod;
          }
          try { Dil.dillerKoy(m.diller); } catch (x) { /* liste gelmezse eldeki kalır */ }
          self.reddedildi = false; self.kimlik = { id: m.cihaz.id, ad: m.cihaz.ad, yerel: !!m.yerel, sifresiz: !!m.sifresiz, rol: m.rol || "normal", tanim: !!m.tanim, klavye: !!m.klavye, deneme: !!m.deneme, surum: typeof m.surum === "string" ? m.surum.slice(0, 20) : "", asama: m.asama === "beta" ? "beta" : "" };
          // "Cihazı dene"de Sahip sadece görünüş (Z3-37): sunucu deneme bağlantısını Normal sayar, hiçbir yazmayı kabul etmez
          if (m.deneme && typeof DENEME !== "undefined" && DENEME && DENEME.rol === "sahip") { self.kimlik.rol = "sahip"; self.kimlik.tanim = true; self.kimlik.klavye = true; }
          self.karsilamaIste = !!m.karsilama; // ilk açılış karşılaması (sadece bilgisayar; pencereler.js)
          not("bilgi", "Sunucuya bağlanıldı (" + m.cihaz.ad + ")"); yay("kimlik", self.kimlik); break;
        case "rol": if (self.kimlik) { self.kimlik.rol = m.rol || "normal"; self.kimlik.tanim = !!m.tanim; self.kimlik.klavye = !!m.klavye; yay("kimlik", self.kimlik); } break;
        case "ayarGecmisi": yay("ayarGecmisi", m.liste || []); break;
        case "ayarGecmisiSonuc": if (m.ok === false && m.hata) { try { toast(m.hata); } catch (x) {} } else { try { toast(T("a.baglanti.geriAlindi")); } catch (x) {} } break;
        case "cihazRolSonuc": if (m.ok === false && m.hata) { try { toast(m.hata); } catch (x) {} } break;
        case "ayarlar": yay("ayarlar", m); break;
        case "ayarlarKaydedildi": yay("ayarlarKaydedildi", m); break;
        case "cihazListesi": self.cihazListesi = m.liste; self.sertifikaBilgi = m.sertifika || null; yay("cihazListesi", m.liste); break;
        // Sertifika geçişi (sunucu/sertifika.js): telefon yeni sertifikaya güveniyor mu? Kurulum portuna şifreli istek atılır;
        // ulaşırsa sunucu cihazı işaretler. Ulaşmazsa telefonda "yeni sertifikayı yükle" yönlendirmesi çıkar (baslat.js).
        case "sertifikaGecisi":
          if (m.tamam || !m.belirtec || location.protocol !== "https:") break;
          (function (m) {
            var adres = "https://" + location.hostname + ":" + m.port + "/saglik?g=" + encodeURIComponent(m.belirtec);
            var sure = new Promise(function (_, red) { setTimeout(red, 5000); });
            Promise.race([fetch(adres, { mode: "no-cors", cache: "no-store" }), sure]).catch(function () { yay("sertifikaYenile", m); });
          })(m);
          break;
        case "eslestirmeAdresi": yay("eslestirmeAdresi", m); break;
        // Yeni cihaz onayı: telefonda "bekleniyor", bilgisayarda "İzin ver / Reddet" penceresi (baslat.js)
        case "eslesmeBekliyor": case "eslesmeOnay": case "eslesmeOnayBitti": yay(m.tip, m); break;
        case "agDurumu": yay("agDurumu", m); break;
        case "surumDurumu": yay("surumDurumu", m); break;
        case "obsAyar": yay("obsAyar", m); break;
        case "obsBaglaSonuc": yay("obsBaglaSonuc", m); break;
        case "sifirlaSonuc": yay("sifirlaSonuc", m); break;
        case "cihazDurus":
          (self.cihazListesi || []).forEach(function (c) { if (c.id === m.id) c.durus = m.durum; });
          yay("cihazDurus", m); break;
        case "cihazModel":
          (self.cihazListesi || []).forEach(function (c) { if (c.id === m.id) c.model = m.model; });
          yay("cihazModel", m); break;
        case "red":
          self.reddedildi = true; not("hata", m.sebep);
          try { toast(m.sebep); } catch (x) {}
          yay("red", m.sebep); break;
        case "obs": obsDurum(m.durum); yay("obsSunucu", m.durum); break; // kayıt ortak.js "baglanti" dinleyicisinde; obsSunucu: programın bildirdiği durum ("OBS bağlandı", obs.js; programla bağlantının kopması karışmaz)
        case "durum": yay("durum", m.obs); break;
        case "obsAciliyor": yay(m.tip, m); break;
        case "sayaclar": yay("sayaclar", m.liste || []); break;
        case "kayanSure": yay("kayanSure", m.kalan); break;
        case "kurgu": yay("kurgu", m); break;
        case "otomasyon": yay("otomasyon", m.liste || []); break;
        case "otomasyonSonuc": yay("otomasyonSonuc", m); break;
        // Program otomasyonlarının adımları ve tetikleyiciler: sadece bilgisayara gelir
        case "otomasyonTanim": case "otomasyonTanimSonuc": yay(m.tip, m); break;
        case "makroDurum": yay("makroDurum", m); break;
        case "makrolar": yay("makrolar", m); break;
        case "makroKayitSonuc": yay("makroKayitSonuc", m); break;
        case "makroSes": yay("makroSes", m); break;
        case "makroSesListesi": yay("makroSesListesi", m); break;
        case "kontrolOzet": yay("kontrolOzet", m); break;
        case "kontrolSonuc": yay("kontrolSonuc", m); break;
        // Sanal topuz (topuz.js): etiketler herkese; profillerin tamamı ve kayıt cevabı tanım yazabilen cihaza
        case "topuzDurum": case "topuzTanim": case "topuzKayitSonuc": case "topuzSabitSonuc": yay(m.tip, m); break;
        // Program bağlama, modlar, otomatik geçiş (programlar.js). "ondekiCevap", "programListesi" gibi program adı taşıyanlar sadece bilgisayara gelir.
        case "makroMod": case "makroGecis": case "modSecSonuc": case "programTanim": case "programKayitSonuc": case "ondekiCevap":
        case "programListesi": case "programCozSonuc": case "programKontrol": case "programSimgesi": yay(m.tip, m); break;
        // Program geçişi (4d): liste sadece isteyen cihaza gelir (ad + simge, başlık yok)
        case "gecisListesi": case "gecisSonuc": case "gecisPencereSonuc": case "pencereSonuc": case "gecisYenile": case "baslatTanim": case "baslatKayitSonuc": case "monitorOzeti": yay(m.tip, m); break;
        case "istatistik": yay("istatistik", m.s || {}); break;
        // Ses mikseri (mikser.js): kaynak listesi herkese; canlı seviye sadece mikseri açık cihaza; konuşma uyarısı herkese
        case "mikser": case "mikserSeviye": case "mikserUyari": case "mikserRed": yay(m.tip, m); break;
        // Kullanıcının sayaçları (sayaclar.js): özet (ad + değer) herkese; tanımın tamamı sadece bilgisayara
        case "sayacOzet": case "sayacTanim": case "sayacKayitSonuc": yay(m.tip, m); break;
        // Yayın listeleri (listeler.js): özet (ad + maddeler) herkese; tanımın tamamı ve düzenleme cevapları sadece bilgisayara
        case "listeOzet": case "listeTanim": case "listeKayitSonuc": case "listeMaddeSonuc": yay(m.tip, m); break;
        // Bilgi bantları + ilerleme çubukları (yayin-ekranlari.js): bant özeti (ad + açık mı) herkese; tanımlar tanım yazabilen cihaza
        case "bantOzet": case "yayinEkranTanim": case "yayinEkranKayitSonuc": yay(m.tip, m); break;
        // Medya kontrolü (medya.js): çalan medya durumu ve kapak resmi herkese
        case "medya": case "medyaKapak": yay(m.tip, m); break;
        // Görev çubuğu widget'ları (widgetlar.js): veri ve program simgeleri (sadece bilgisayar ve şifreli bağlantı alır)
        case "widget": case "widgetSimge": yay(m.tip, m); break;
        // Klasörden düğme (klasor-dugmeleri.js): onaylı öğeler (ad + simge) bilgisayara ve tanım yazabilen cihaza; liste ve "yeni öğe" sadece bilgisayara
        case "klasorDugmeleri": case "klasorListe": case "klasorYeni": case "klasorIzlemeDurdu": yay(m.tip, m); break;
        // Yonga Kütüphanesi (js/yonga-kutuphanesi.js): liste ve dosya sadece isteyene, isteğin numarasıyla
        case "kutuphaneListe": case "kutuphaneDosya": case "kutuphaneAc": yay(m.tip, m); break;
        // Sahne şablonları (sahneler.js) ve kısayol çekme (kisayollar.js): sadece bilgisayardaki sayfaya, isteğin numarasıyla
        case "sahneBilgi": case "sahneOlusturSonuc": case "kisayolProgramlari": case "kisayolListesi": case "kisayolHata": yay(m.tip, m); break;
        // Kendi sahne şablonları (sahneler.js): liste bilgisayara ve Sahip cihazlara, kaydet/sil cevabı isteyene
        case "sahneSablonlari": case "sahneSablonSonuc": yay(m.tip, m); break;
        // Test botu (sunucu/dene.js yoklama, sunucu/test-botu.js gerçek deneme): rapor sadece isteyen bilgisayardaki sayfaya, isteğin numarasıyla
        case "deneSonuc": case "testBotuSonuc": yay(m.tip, m); break;
        // Yedek / geri yükle (sunucu/yedek.js): sadece bilgisayardaki sayfaya
        case "yedekDurum": case "yedekDosya": case "yedekSonuc": yay(m.tip, m); break;
        case "sorunRapor": case "guvenlikRaporu": yay(m.tip, m); break;
        // HG: sürekli günlük (Hata Ayıklama)
        case "gunluk": case "gunlukAyar": yay(m.tip, m); break;
        // HG 4. parça: yayın performans özeti (js/performans.js): liste bilgisayara ve Sahip cihazlara, dosya isteyene
        case "performans": case "performansDosya": yay(m.tip, m); break;
        // Yönetici cihaz (yonetici.js): yöneticinin cihaz listesi ve işlem sonucu; hedef cihazda panel aç / göster / kısa bildirim
        case "yoneticiDurum": case "yoneticiSonuc": case "yoneticiAc": case "yoneticiGoster": case "yoneticiBildirim": yay(m.tip, m); break;
        // Voicemeeter (voicemeeter.js): kanal durumu herkese; reddedilen işlem sadece isteyene
        case "vm": case "vmRed": yay(m.tip, m); break;
        // Bağlantı merkezi (X; js/baglantilar.js)
        case "baglantilar": case "baglantiSonuc": yay(m.tip, m); break;
        // Foto ve klip (T; js/foto-klip.js)
        case "fotoKlip": case "fotoKlipSonuc": yay(m.tip, m); break;
        // Sohbet ve olay bildirimleri (PB; js/sohbet.js, js/olay-bildirim.js)
        case "sohbet": case "onizleme": case "olayBildirim": case "olayBildirimSonuc": yay(m.tip, m); break;
        case "sohbetKomutlari": case "sohbetKomutSonuc": yay(m.tip, m); break; // PB 5b (js/sohbet-komutlari.js)
        // Çoklu yayın (U; js/coklu-yayin.js)
        case "cokluYayin": case "cokluYayinSonuc": case "cokluYayinBildirim": yay(m.tip, m); break;
        // Yayına giden uyarı ekranı (PB 4b; js/uyarilar.js)
        case "uyariDurum": case "uyariTanim": case "uyariSonuc": yay(m.tip, m); break;
        // Dokunmatik yüzey, klavye (E), topuz/kaydırıcı değeri, oyun uyarısı, makro/program seçme listeleri
        case "dokunmatikSonuc": case "klavyeSonuc": case "kontrolDeger": case "makroOyun": case "makroProgramListesi": case "tarayiciListesi": yay(m.tip, m); break;
        case "sonuc":
          var b = bekleyen[m.id]; if (!b) break;
          clearTimeout(b.z); delete bekleyen[m.id];
          if (m.deneme) { try { toast(T("sunucu.denemeCalismaz")); } catch (x) {} } // "Cihazı dene": basıldı ama hiçbir şey çalışmadı (Z3-37)
          if (m.ok) b.coz(m); else b.reddet(new Error(m.hata || T("a.baglanti.komutBasarisiz")));
          break;
        default:
          // Yukarıdaki listeye eklenmeyi unutulmuş mesaj sessizce kaybolmasın (4b Voicemeeter böyle görünmedi):
          // dinleyicisi varsa yine iletilir, kayda bir kez uyarı düşer; duman testi de listeyi denetler
          if (typeof m.tip !== "string" || !dinleyici[m.tip]) break;
          if (!listeDisi[m.tip]) { listeDisi[m.tip] = true; not("uyari", "Mesaj listede yok, yine de iletildi: " + m.tip); }
          yay(m.tip, m);
      }
    };
    ws.onclose = function () { kapandi(bu); };
  };
  // Telefon kilitten açılınca, sekmeye dönülünce ya da ağ gelince beklemeden yeniden bağlan. Bu sırada eski ağdan kalma, bir süredir
  // "bağlanıyor"da duran bağlantı varsa bırakılır (yeni ağdan baştan denenir).
  function simdiDene() {
    if (self.sunucuBagli || self.reddedildi) return;
    bekleme = 1000;
    if (ws && ws.readyState === 0 && Date.now() - acilisBasi > 2000 && birak(ws)) return; // birak hemen yeniden dener (1 sn)
    self.baglan();
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") simdiDene(); });
  window.addEventListener("online", simdiDene);
  // Elle yazılan eşleştirme koduyla yeniden bağlan (QR okutulamadığında)
  this.kodlaEslestir = function (kod) {
    eslestirKodu = String(kod || "").trim().toUpperCase(); self.reddedildi = false; bekleme = 1000;
    if (ws) { try { ws.close(); } catch (e) {} } else self.baglan();
  };
  // Komut dışındaki mesajlar (ayar kaydı, cihaz listesi). Bağlı değilse false döner.
  this.gonder = function (mesaj) {
    if (!ws || ws.readyState !== 1 || !self.kimlik) return false;
    // "Cihazı dene": sunucu zaten yok sayar; yola hiç çıkmasın (mod seçme ve dil hariç: cevabı görünür)
    if (self.kimlik.deneme && mesaj && mesaj.tip !== "modSec" && mesaj.tip !== "dil") return true;
    ws.send(JSON.stringify(mesaj)); return true;
  };
  this.komut = function (tur, veri) {
    return new Promise(function (coz, reddet) {
      if (!ws || ws.readyState !== 1) return reddet(new Error(self.reddedildi ? T("a.baglanti.buCihazEslesmemis") : T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")));
      // OBS gerekip gerekmediğine burada bakılmaz: program her şey için (topuz, makro, medya, Voicemeeter…); OBS'e giden
      // komutta "OBS'e bağlı değil" cevabını sunucu verir (sunucu/obs-komut.js). Yeni özellik eklerken burada liste tutulmaz.
      var id = ++sira;
      bekleyen[id] = { coz: coz, reddet: reddet, z: setTimeout(function () {
        if (bekleyen[id]) { delete bekleyen[id]; reddet(new Error(T("a.baglanti.cevapVermedi"))); }
      }, 8000) };
      ws.send(JSON.stringify({ tip: "komut", id: id, tur: tur, veri: veri || {} }));
    });
  };
}
var GERCEK_MOD = /^https?:$/.test(location.protocol) && !/[?&]simule=1/.test(location.search);
var baglanti = GERCEK_MOD ? new GercekSunucu() : new SimuleSunucu();
