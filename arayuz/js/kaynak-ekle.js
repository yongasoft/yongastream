// yongastream · kaynak-ekle.js · Sahneye kaynak ekleme penceresi (OBS'teki "Kaynak ekle" gibi)
"use strict";
// =====================================================================
// KAYNAK EKLE (Z8): seçili sahneye programın yayın ekranı, var olan bir kaynak ya da yeni kaynak.
// Pencere motordaki hazır pencereyle (Parca.pencere) açılır; arkada program görünür, boyu içeriği kadar.
// Yeni kaynakta türün asıl seçimi (hangi ekran, pencere, kamera, ses aygıtı, uygulama) OBS'in verdiği listeden sorulur
// (sunucu kaynakSecenekleri); seçilen şeyin adı kaynağın adı olarak önerilir. Dosya isteyen türde dosya sadece bilgisayardan seçilir.
// Sadece bilgisayar ya da Sahip (tanım); sunucu da aynı kapıdan geçirir ve seçimi OBS'in listesinde yeniden doğrular.
// =====================================================================
// Asıl seçimin etiketi: OBS'in ayar adına göre (türe özel sabit liste değil); ses türünde "window" uygulamadır
var KAYNAK_SES_TURU = /audio|wasapi|coreaudio|pulse|alsa|jack/i;
function asilSecimEtiketi(alan, tur) {
  if (/^(monitor_id|monitor|display_uuid|display)$/.test(alan)) return T("a.kaynakEkle.hangiMonitor");
  if (alan === "capture_mode") return T("a.kaynakEkle.yakalamaBicimi");
  if (alan === "window") return KAYNAK_SES_TURU.test(tur) ? T("a.kaynakEkle.hangiUygulama") : T("a.kaynakEkle.hangiPencere");
  if (alan === "video_device_id") return T("a.kaynakEkle.hangiKamera");
  return KAYNAK_SES_TURU.test(tur) ? T("a.kaynakEkle.hangiSesAygiti") : T("a.kaynakEkle.hangiAygit");
}
// Önerilen ad: seçilen şeyin adı (OBS pencereyi "[program.exe]: Başlık" diye verir; başlık kısmı alınır), çakışırsa sonuna sayı
function kaynakAdOner(temel, adlar) {
  var ad = String(temel || "").replace(/^\[[^\]]*\]:\s*/, "").trim().slice(0, 70) || T("a.ayarMenusu.kaynak"), n = 2, aday = ad;
  while (adlar.indexOf(aday) >= 0) aday = ad + " " + n++;
  return aday;
}
// ilk: açılışta seçili olan ("ekran" | "var" | "yeni"; yoksa "yeni"). sonra(): eklenince çağrılır
function kaynakEklePenceresi(sahneUuid, sahneAdi, sonra, ilk) {
  if (!tanimYazar()) return toast(T("sunucu.sahneler.c.yetki")); // Normal/Kilitli: pencere açılmaz (sunucu da reddeder)
  var hatira = { m: "kaynakEkle", sahneUuid: sahneUuid, sahneAdi: sahneAdi };
  var masa = window.yongaMasaustu;
  var govde = el("div", {}, [Parca.yukleniyor(3, T("a.ayarMenusu.obsTenOkunuyor"))]);
  var secim = ilk || "yeni", ekranlar = [], adlar = [], varSecili = null, yeni = { tur: "", alan: null, dosya: "" }, istekNo = 0;
  var ekranAlan = Parca.alan({ etiket: T("a.ayarMenusu.hangiEkran"), secenekler: [] }), ekranSec = ekranAlan.girdi;
  var turAlan = Parca.alan({ etiket: T("a.ayarMenusu.turu"), secenekler: [] }), tur = turAlan.girdi;
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), enFazla: 80, yerTutucu: T("a.ayarMenusu.kaynaginAdi") }), ad = adAlan.girdi;
  var asilKutu = el("div"), varUyari = el("p", { sinif: "bilgi uyari gizli", metin: T("a.ayarMenusu.birKaynakSec") });
  function adOner(temel) { if (!ad.dataset.elle) ad.value = kaynakAdOner(temel, adlar); }
  pencereHatirla(hatira);
  var perde = Parca.pencere({ baslik: T("a.ayarMenusu.kaynakEkle"), genis: true, carpi: true, sinif: "ks-pencere",
    icerik: [el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.sahnesine", { ad: sahneAdi }) }), govde],
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }, { yazi: T("a.ayarMenusu.onaylaVeEkle"), tur: "ana", kapatma: false, tikla: onayla }],
    kapaninca: function () { pencereUnut(hatira); } });
  function kapat() { pencereUnut(hatira); perde.kapat(); }
  function onayla() {
    if (secim === "ekran") {
      var e = ekranlar[+ekranSec.value];
      if (!e) return ekranAlan.uyar(T("a.ayarMenusu.birEkranSec"));
      komutGonder("sahneyeEkranEkle", { sahneUuid: sahneUuid, tur: e.tur, kimlik: e.kimlik, dil: Dil.aktif() }, "Yayın ekranı sahneye: " + e.ad).then(function (r) {
        toast(r.zatenVar ? T("a.ayarMenusu.ekranZatenSahnede", { ad: e.ad }) : T("a.ekranlar.sahneyeEklendi", { ad: r.kaynakAdi, sahne: r.sahneAdi })); if (sonra) sonra();
      }, function () {});
      return kapat();
    }
    if (secim === "var") {
      if (!varSecili) { varUyari.classList.remove("gizli"); return; }
      komutGonder("kaynakEkle", { sahneUuid: sahneUuid, kaynakUuid: varSecili }, T("a.ayarMenusu.varOlanKaynakSahneye")).then(function () { toast(T("a.ayarMenusu.kaynakSahneyeEklendi")); if (sonra) sonra(); }, function () {});
      return kapat();
    }
    if (!tur.value) return turAlan.uyar(T("a.kaynakEkle.turSec"));
    var veri = { sahneUuid: sahneUuid, tur: tur.value, ad: ad.value.trim() };
    if (yeni.alan) {
      var l = yeni.liste[+yeni.alan.girdi.value];
      if (!l) return yeni.alan.uyar(T("a.kaynakEkle.birSec"));
      veri.secim = { alan: yeni.alanAdi, deger: l.deger };
    }
    if (yeni.dosya) veri.dosya = yeni.dosya;
    if (!veri.ad) return adAlan.uyar(T("a.ayarMenusu.kaynagaBirAdVer"));
    // Günlüğe kaynağın adı yazılmaz (pencere başlığı olabilir)
    komutGonder("kaynakEkle", veri, T("a.kaynakEkle.yeniKaynakEklendi")).then(function (r) {
      toast(T("a.ayarMenusu.kaynakEklendiSimdiAyarlarini")); kaynakAyarPenceresi(r.kaynakUuid, sonra); if (sonra) sonra();
    }, function () {});
    kapat();
  }
  // Tür seçilince: asıl seçim OBS'ten (liste), dosya (bilgisayar) ya da sadece ad
  function turDegisti() {
    var t = tur.value, no = ++istekNo;
    yeni = { tur: t, alan: null, dosya: "" }; asilKutu.textContent = "";
    adOner(obsTur(t)[1]);
    if (!t) return;
    asilKutu.appendChild(Parca.yukleniyor(1, T("a.kaynakEkle.okunuyor")));
    komutGonder("kaynakSecenekleri", { sahneUuid: sahneUuid, tur: t }, T("a.kaynakEkle.seceneklerOkundu")).then(function (r) {
      if (no !== istekNo) return; // bu arada başka tür seçildi
      asilKutu.textContent = "";
      if (r.dosya !== undefined) return dosyaCiz(r.dosya);
      if (!r.alan) return; // seçim gerektirmeyen tür: sadece ad
      if (!r.liste) return asilKutu.appendChild(el("p", { sinif: "bilgi uyari", metin: T(r.uzak ? "a.kaynakEkle.sadeceBilgisayar" : "a.kaynakEkle.listeYok") }));
      var acik = r.liste.filter(function (i) { return i.acik; });
      if (!acik.length) return asilKutu.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.kaynakEkle.listeBos") }));
      yeni.alanAdi = r.alan; yeni.liste = r.liste;
      yeni.alan = Parca.alan({ etiket: asilSecimEtiketi(r.alan, t), secenekler: r.liste.map(function (i, n) { return [String(n), i.ad]; }) });
      r.liste.forEach(function (i, n) { if (!i.acik) yeni.alan.girdi.options[n].disabled = true; });
      yeni.alan.girdi.value = String(r.liste.indexOf(acik[0]));
      yeni.alan.girdi.onchange = function () { var i = r.liste[+yeni.alan.girdi.value]; if (i) adOner(i.ad); };
      asilKutu.appendChild(yeni.alan); adOner(acik[0].ad);
    }, function () {
      if (no !== istekNo) return;
      asilKutu.textContent = ""; asilKutu.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.kaynakEkle.listeYok") }));
    });
  }
  // Dosya isteyen tür: bilgisayarın kendi dosya seçme penceresi; telefonda (dosya null) sadece ad
  function dosyaCiz(alan) {
    if (!alan || !masa || typeof masa.dosyaSec !== "function") return asilKutu.appendChild(el("p", { sinif: "bilgi", metin: T("a.kaynakEkle.dosyaBilgisayardan") }));
    var yazi = el("div", { sinif: "bilgi", metin: T("a.kaynakEkle.dosyaYok") });
    asilKutu.appendChild(Parca.satir({ simge: "sayfa", ad: T("a.kaynakEkle.dosya"), alt: yazi,
      sag: Parca.dugme({ yazi: T("a.kaynakEkle.dosyaSec"), simge: "klasor", tikla: function () {
        masa.dosyaSec(false, /image/.test(tur.value) ? "resim" : "medya").then(function (y) {
          if (!y) return;
          yeni.dosya = y; yazi.textContent = String(y).split(/[\\/]/).pop();
          adOner(String(y).split(/[\\/]/).pop().replace(/\.[^.]+$/, ""));
        }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
      } }) }));
  }
  var icerik = ((OBS.sahneIcerik || {})[sahneUuid] || []).map(function (i) { return i.kaynakUuid; });
  var icerikAd = ((OBS.sahneIcerik || {})[sahneUuid] || []).map(function (i) { return i.ad; });
  Promise.all([komutGonder("kaynakTurleri", {}, T("a.ayarMenusu.kaynakTurleriOkundu")), komutGonder("kaynakListesi", {}, T("a.ayarMenusu.kaynakListesiOkundu")),
    komutGonder("ekranSecenekleri", { dil: Dil.aktif() }, "Yayın ekranları okundu")]).then(function (s) {
    govde.textContent = "";
    adlar = s[1].liste.map(function (k) { return k.ad; });
    // Yayın ekranları: bu sahnede zaten olan ve adı çakışan (seçilemeyen) ekran listede yok
    ekranlar = (s[2].liste || []).filter(function (e) { return !e.kullanilamaz && icerikAd.indexOf(e.kaynakAdi) < 0; });
    ekranlar.forEach(function (e, i) { ekranSec.appendChild(el("option", { value: String(i), metin: e.ad })); });
    // Yeni kaynak türleri: OBS'teki adlarıyla; adı bilinmeyenler (eklenti türleri) altta kendi adlarıyla
    var bilinen = el("optgroup", { label: T("a.ayarMenusu.kaynaklar") }), diger = el("optgroup", { label: T("a.ayarMenusu.digerEklentiler") });
    s[0].liste.forEach(function (t) { var b = OBS_TUR[t]; (b ? bilinen : diger).appendChild(el("option", { value: t, metin: b ? b[1] : t })); });
    [].slice.call(bilinen.children).sort(function (a, b) { return a.textContent.localeCompare(b.textContent, Dil.aktif()); }).forEach(function (o) { bilinen.appendChild(o); });
    // İlk açılışta tür seçili değil: OBS'e liste ancak kullanıcı bir tür seçince sorulur
    tur.appendChild(el("option", { value: "", metin: T("a.ayarMenusu.sec") }));
    tur.appendChild(bilinen); if (diger.childNodes.length) tur.appendChild(diger);
    tur.onchange = turDegisti;
    ad.oninput = function () { ad.dataset.elle = "1"; };
    // Var olan kaynaklar: türe göre gruplu, tür simgesiyle; sahneler en altta ayrı ("Başka bir sahne"), seçili sahne hiç yok
    var satirlar = [];
    function satirYap(k) {
      var s1 = Parca.satir({ simge: obsTur(k.tur)[0], ad: k.ad, tikla: function () {
        varSecili = k.uuid; varUyari.classList.add("gizli");
        satirlar.forEach(function (x) { x.classList.toggle("secili", x === s1); });
      } });
      satirlar.push(s1); return s1;
    }
    var gruplar = {}, sahneler = [];
    s[1].liste.filter(function (k) { return k.uuid !== sahneUuid && icerik.indexOf(k.uuid) < 0; })
      .sort(function (a, b) { return a.ad.localeCompare(b.ad, Dil.aktif()); })
      .forEach(function (k) { if (k.tur === "OBS_SOURCE_TYPE_SCENE") sahneler.push(k); else (gruplar[obsTur(k.tur)[1]] = gruplar[obsTur(k.tur)[1]] || { tur: k.tur, l: [] }).l.push(k); });
    var acilirlar = Object.keys(gruplar).sort(function (a, b) { return a.localeCompare(b, Dil.aktif()); }).map(function (g) {
      return Parca.acilir({ simge: obsTur(gruplar[g].tur)[0], ad: g, alt: String(gruplar[g].l.length), acik: true, icerik: gruplar[g].l.map(satirYap) });
    });
    if (sahneler.length) acilirlar.push(Parca.acilir({ simge: "katman", ad: T("a.kaynakEkle.baskaSahne"), alt: String(sahneler.length), icerik: function () { return sahneler.map(satirYap); } }));
    // Yeni kaynak / var olan kaynak / yayın ekranı: bölmeli seçim, altında sadece seçilenin alanları
    var k1 = el("div", { sinif: "kart" }, [turAlan, asilKutu, adAlan]);
    var k2 = el("div", { sinif: "kart gizli" }, acilirlar.length ? [el("div", { sinif: "ks-liste" }, acilirlar), varUyari] : [Parca.bos({ simge: "katman", baslik: T("a.ayarMenusu.buSahnedeOlmayanKaynak") })]);
    var k3 = el("div", { sinif: "kart gizli" }, [ekranlar.length ? ekranAlan : Parca.bos({ simge: "ekran", baslik: T("a.ayarMenusu.eklenecekEkranYok") })]);
    var secenekler = [["ekran", T("a.ayarMenusu.yayinEkrani")], ["var", T("a.ayarMenusu.varOlanKaynak")], ["yeni", T("a.ayarMenusu.yeniKaynak")]];
    function goster(v) { secim = v; k1.classList.toggle("gizli", v !== "yeni"); k2.classList.toggle("gizli", v !== "var"); k3.classList.toggle("gizli", v !== "ekran"); }
    govde.appendChild(Parca.secim({ secenekler: secenekler, deger: secim, etiket: T("a.ayarMenusu.neEklensin"), sinif: "tam", degisince: goster }));
    govde.appendChild(k3); govde.appendChild(k1); govde.appendChild(k2); goster(secim);
    turDegisti();
  }, function () { govde.textContent = ""; govde.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.ayarMenusu.obsTenOkunamadi") })); });
}
