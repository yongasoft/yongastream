// yongastream · tekerlek-kaydirici.js · Tekerlek ve kaydırıcı: tanımlar, düzenleme penceresi, paneldeki görünüş, adımları biriktirip gönderme, dokunma/fare. Çağıran: panel.js, topuz.js, Düzenleyici, düğme ayarı.
"use strict";
// =====================================================================
// TEKERLEK VE KAYDIRICI (MAKRO-PLAN.md aşama 3)
//   Makro düğmesinin yanında ikinci giriş türü. Düğme gibi sayfaya konur (gorev { tur: "tekerlek" | "kaydirici", hedef: kontrolId }),
//   Düzenleyici ızgarasında büyütülür (tekerlek 2×2, kaydırıcı 1×3 başlar; genişliği yüksekliğinden büyükse kaydırıcı yatay olur).
//   Tanım (her yönde ne yapılacağı, hassasiyet) sadece bilgisayarda: makrolar.json → kontroller. Telefona sadece kimlik → tür ve
//   hassasiyet gelir (kontrolOzet). Telefon "şu kontrol şu yöne N adım" der; adımlar 40 ms biriktirilip tek mesajda gider.
//   Akıcı fare tekerleği (o yönün özetinde akici: true): adım yerine adımın yüzde biri (parca) 20 ms'de bir gider; sunucu çentik
//   yerine küçük parçalar halinde kaydırır.
//   Kaydırıcı göreli çalışır: sürükledikçe adım üretir, değer tutmaz. Durum yoktur; sadece görsel dönme ve titreşim.
//   Ses (O4): bir yöne Windows ana sesi, uygulama sesi ya da OBS ses kaynağı bağlanabilir (artır / azalt, adım). Kaydırıcının
//   "Ses seviyesi" modunda (tanımda seviye, özette mutlak) parmağın konumu ses seviyesi olur: telefon konumu (0…1000) yollar,
//   şu anki seviye bütün cihazlara makroSes → kontrol ile gelir ve kaydırıcıda dolu kısım olarak görünür.
// =====================================================================
var KONTROLLER = [];                                   // tanımlar (sadece bilgisayardaki sayfaya gelir)
var KONTROL_OZET = {}, kontrolOzetYuklendi = false;   // bütün cihazlara: kimlik → { tur, hassasiyet }
var KONTROL_TURLERI = {
  tekerlek: { ad: T("a.makro.tekerlek"), birim: "derece", en: 10, enCok: 180, varsayilan: 30, arti: T("a.makro.sagaCevirince"), eksi: T("a.makro.solaCevirince"), w: 2, h: 2 },
  kaydirici: { ad: T("a.makro.kaydirici"), birim: "piksel", en: 8, enCok: 150, varsayilan: 24, arti: T("a.makro.yukariSaga"), eksi: T("a.makro.asagiSola"), w: 1, h: 3 },
  // Dokunmatik yüzey: yön işlemi ve hassasiyet yok; hız / ivme / kaydırma (sunucu uygular). Ayrıntı dosyanın sonunda.
  dokunmatik: { ad: T("a.kutuphane.dokunmatikYuzey"), w: 3, h: 2 }
};
// Ayarlar ve sınırlar sunucu/dokunmatik.js DOKUNMATIK_TANIM ile aynı (sunucu ayrıca kırpar)
var DOKUNMATIK_AYAR = { hiz: { ad: T("a.ayarMenusu.hiz"), en: 20, enCok: 400, varsayilan: 100 }, ivme: { ad: T("a.makro.ivme"), en: 0, enCok: 100, varsayilan: 40 }, kaydirma: { ad: T("a.makro.kaydirmaHizi"), en: 20, enCok: 400, varsayilan: 100 } };
// Kütüphanedeki hazır "Dokunmatik yüzey" bu kimliğe bağlıdır; tanımı kaydedilmemişse sunucu varsayılan ayarı kullanır
var DOKUNMATIK_VARSAYILAN = "dokunmatik";
var KONTROL_ARALIK = 40, KONTROL_MESAJ_ADIM = 20, KONTROL_AKICI_ARALIK = 20, KONTROL_SEVIYE_ARALIK = 50;
// Ses yönleri: adım sınırları sunucudaki KONTROL_SES ile aynı (sunucu ayrıca kırpar)
var KONTROL_SES = {
  anaSes: { ad: T("a.makro.windowsAnaSesi"), en: 1, enCok: 20, varsayilan: 2, birim: "%" },
  programSes: { ad: T("a.makro.uygulamaSesi"), en: 1, enCok: 20, varsayilan: 2, birim: "%" },
  obsSes: { ad: T("a.makro.obsSesKaynagi"), en: 1, enCok: 6, varsayilan: 1, birim: "dB" },
  vmSes: { ad: T("a.makro.voicemeeterKanali"), en: 1, enCok: 6, varsayilan: 1, birim: "dB" }
};
// Tanımlar + (kaydedilmemişse) hazır dokunmatik yüzeyin varsayılanı
function kontrolListesi() {
  if (KONTROLLER.some(function (k) { return k.id === DOKUNMATIK_VARSAYILAN; })) return KONTROLLER;
  var v = yeniKontrol("dokunmatik"); v.id = DOKUNMATIK_VARSAYILAN; v.ad = KONTROL_TURLERI.dokunmatik.ad;
  return KONTROLLER.concat([v]);
}
function kontrolBul(id) { return kontrolListesi().filter(function (k) { return k.id === id; })[0] || null; }
function yeniKontrol(tur) {
  if (tur === "dokunmatik") { var y = { id: yeniId(), ad: "", tur: tur }; Object.keys(DOKUNMATIK_AYAR).forEach(function (a) { y[a] = DOKUNMATIK_AYAR[a].varsayilan; }); return y; }
  return { id: yeniId(), ad: "", tur: tur, hassasiyet: KONTROL_TURLERI[tur].varsayilan, arti: { tur: "tus", kodlar: [] }, eksi: { tur: "tus", kodlar: [] } }; }

baglanti.on("kontrolOzet", function (m) { KONTROL_OZET = m.liste || {}; kontrolOzetYuklendi = true; if (typeof topuzOzetEkle === "function") topuzOzetEkle(); makroYenidenCiz(); });
baglanti.on("kontrolSonuc", function (m) { if (!m.ok && m.hata) { kayitEkle("hata", "Tekerlek: " + m.hata); toast(m.hata); } });

// Panel düğmesinin durumu: okunacak durum yok; sadece tanımı bilgisayarda yoksa "MAKRO YOK"
function kontrolDurumu(id, s) {
  if (kontrolOzetYuklendi && !KONTROL_OZET[id]) { s.sonuk = true; s.etiket = T("a.makro.makroYok"); s.etiketTur = "kapali-e"; }
  return s;
}
function kontrolSesHedefYazi(a) { return a.tur === "anaSes" ? T("a.makro.windowsSesi") : a.tur === "programSes" ? a.program : a.tur === "vmSes" ? "VM " + (a.ad || "kanal") : (a.ad || T("a.makro.obsKaynagi")); }
function kontrolYonYazi(a) {
  if (a && KONTROL_SES[a.tur]) return kontrolSesHedefYazi(a) + " " + (a.islem === "azalt" ? "−" : "+") + a.deger + " " + KONTROL_SES[a.tur].birim;
  return a ? makroAdimYazi(a).replace(/^Klavye kısayolu: /, "") : "—";
}
function kontrolOzetYazi(k) {
  if (k.tur === "dokunmatik") return Object.keys(DOKUNMATIK_AYAR).map(function (a) { return DOKUNMATIK_AYAR[a].ad + " %" + k[a]; }).join(" · ");
  if (k.seviye) return T("a.makro.sesSeviyesiOzet", { hedef: kontrolSesHedefYazi(k.seviye) });
  var t = KONTROL_TURLERI[k.tur] || KONTROL_TURLERI.tekerlek;
  return (k.tur === "tekerlek" ? T("a.makro.saga") : T("a.makro.yukari")) + kontrolYonYazi(k.arti) + " · " + (k.tur === "tekerlek" ? T("a.makro.sola") : T("a.makro.asagi")) + kontrolYonYazi(k.eksi) +
    (k.orta ? " · " + T("a.makro.ortaOzet", { is: kontrolOrtaYazi(k.orta) }) : "") + " · " + k.hassasiyet + (t.birim === "derece" ? "°" : " px");
}
// Tekerleğin "Ortasına basınca" işi: makro adı ya da kısayol
function kontrolOrtaYazi(o) {
  if (o.tur === "makro") { var m = MAKROLAR.filter(function (x) { return x.id === o.id; })[0]; return m ? m.ad : T("a.makro.makroYok"); }
  return kontrolYonYazi(o);
}

// Fare tekerleği işleminin alanları (makro düzenleyicide de, tekerlek düzenleyicide de kullanılır)
// akiciSecenegi: tekerlek/kaydırıcı penceresinde "Akıcı" kutusu (makro adımında yok)
function fareTekerlekAlanlari(a, kutu, yon, akiciSecenegi) {
  if (akiciSecenegi) a.akici = a.akici !== false;
  a.tur = "fareTekerlek"; a.yon = a.yon === "asagi" || a.yon === "yukari" ? a.yon : (yon || "yukari"); a.miktar = a.miktar || 1; a.tuslar = Array.isArray(a.tuslar) ? a.tuslar : [];
  var ys = Parca.secim({ secenekler: [["yukari", T("a.makro.yukari2")], ["asagi", T("a.makro.asagi2")]], deger: a.yon, etiket: T("a.makro.tekerlekYonu"), degisince: function (v) { a.yon = v; makroBildir(ys); } });
  var mk = makroSayi({ etiket: T("a.cihazlar.centik"), min: 1, max: 10, deger: a.miktar, yazi: function (v) { return v + "×"; }, degisince: function (v) { a.miktar = v; } });
  var tuslar = el("div", { sinif: "satir tus-secimleri" });
  Object.keys(FARE_TUSLARI).forEach(function (k) {
    tuslar.appendChild(Parca.onayKutusu({ yazi: FARE_TUSLARI[k], isaretli: a.tuslar.indexOf(k) >= 0, sinif: "sik", degisince: function (acik) {
      a.tuslar = a.tuslar.filter(function (x) { return x !== k; }); if (acik) a.tuslar.push(k);
    } }));
  });
  if (akiciSecenegi) tuslar.appendChild(Parca.anahtar({ yazi: T("a.makro.akici"), acik: a.akici, sinif: "sik", degisince: function (acik) { a.akici = acik; } }));
  kutu.appendChild(el("div", { sinif: "ikili" }, [el("div", { sinif: "alan" }, [el("span", { metin: T("a.makro.yon") }), ys]), mk]));
  kutu.appendChild(tuslar);
}

// Ses hedefi: uygulama (ses çıkaran programlardan seçilir ya da adı yazılır) ya da OBS ses kaynağı (OBS kimliğiyle tutulur)
function kontrolSesHedefAlani(a, kutu, listeId) {
  if (a.tur === "programSes") {
    var progAlan = Parca.alan({ etiket: T("a.makro.uygulama"), yerTutucu: "chrome.exe", deger: a.program || "" }), prog = progAlan.girdi;
    var dl = el("datalist", { id: listeId });
    prog.setAttribute("list", listeId);
    prog.oninput = function () { a.program = prog.value.trim().toLocaleLowerCase("en"); };
    kutu.appendChild(progAlan); kutu.appendChild(dl);
    makroSesListesiIste(function (m) {
      dl.textContent = "";
      (m.programlar || []).forEach(function (p) { dl.appendChild(el("option", { value: p })); });
      if (!prog.value && m.programlar && m.programlar.length) { prog.value = m.programlar[0]; a.program = m.programlar[0]; }
    });
  } else if (a.tur === "vmSes") {
    vmKanalAlani(a, kutu);
  } else if (a.tur === "obsSes") {
    var sk = (typeof OBS !== "undefined" && OBS && OBS.sesKimlik) || {};
    var adlar = Object.keys(sk).sort(function (x, y) { return x.localeCompare(y, "tr"); });
    var kAlan = Parca.alan({ etiket: T("a.makro.obsSesKaynagi"), secenekler: [] }), sec = kAlan.girdi;
    if (a.kaynak && !adlar.some(function (n) { return sk[n] === a.kaynak; })) sec.appendChild(el("option", { value: a.kaynak, metin: T("a.makro.obsteYok", { ad: a.ad || T("a.ayarMenusu.kaynak") }) }));
    adlar.forEach(function (n) { sec.appendChild(el("option", { value: sk[n], metin: n })); });
    if (!sec.options.length) sec.appendChild(el("option", { value: "", metin: T("a.makro.obsTeSesKaynagi") }));
    var koy = function () { a.kaynak = sec.value; var n = adlar.filter(function (x) { return sk[x] === sec.value; })[0]; if (n) a.ad = n; };
    sec.value = a.kaynak || sec.options[0].value; koy(); sec.onchange = koy;
    kutu.appendChild(kAlan);
  }
}
// Ses yönü: hedef + artır/azalt + adım (Windows ve uygulama %, OBS dB)
function kontrolSesAlanlari(a, kutu, islem, listeId) {
  var t = KONTROL_SES[a.tur];
  kontrolSesHedefAlani(a, kutu, listeId);
  if (a.islem !== "artir" && a.islem !== "azalt") a.islem = islem;
  if (!(a.deger >= t.en && a.deger <= t.enCok)) a.deger = t.varsayilan;
  var ys = Parca.secim({ secenekler: [["artir", T("a.makro.artir")], ["azalt", T("a.makro.azalt")]], deger: a.islem, etiket: T("a.makro.artirYaDaAzalt"), degisince: function (v) { a.islem = v; } });
  var sayi = makroSayi({ etiket: T("a.makro.adim"), min: t.en, max: t.enCok, deger: a.deger, yazi: function (v) { return v + " " + t.birim; }, degisince: function (v) { a.deger = v; } });
  kutu.appendChild(el("div", { sinif: "ikili" }, [el("div", { sinif: "alan" }, [el("span", { metin: T("a.makro.neYapsin") }), ys]), sayi]));
}
function kontrolSesEksik(a) {
  if (a.tur === "programSes" && !/^[^\\/:*?"<>|]{1,100}\.exe$/i.test(a.program || "")) return T("a.makro.uygulamaninAdiExeIle");
  if (a.tur === "obsSes" && !a.kaynak) return T("a.makro.obsSesKaynagiSec");
  if (a.tur === "vmSes" && !a.kanal) return T("a.makro.voicemeeterKanaliSec");
  return "";
}

// ---- Tekerlek / kaydırıcı düzenleme penceresi (sadece bilgisayar) ----
function kontrolDuzenle(asil, yeni, sonra, calisma) {
  if (asil.tur === "dokunmatik") return dokunmatikDuzenle(asil, yeni, sonra);
  var k = calisma || JSON.parse(JSON.stringify(asil));
  var t = KONTROL_TURLERI[k.tur] || KONTROL_TURLERI.tekerlek;
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: k.ad || "", enFazla: 40, yerTutucu: k.tur === "tekerlek" ? T("a.makro.fircaBoyutu") : T("a.makro.yakinlastirma") }), ad = adAlan.girdi;
  ad.oninput = function () { k.ad = ad.value; };
  var turAlan = Parca.alan({ etiket: T("a.makro.tur"), deger: k.tur, secenekler: Object.keys(KONTROL_TURLERI).filter(function (x) { return x !== "dokunmatik"; }).map(function (x) { return [x, KONTROL_TURLERI[x].ad]; }) });
  var turSec = turAlan.girdi;
  turSec.onchange = function () { k.ad = ad.value; k.tur = turSec.value; k.hassasiyet = KONTROL_TURLERI[k.tur].varsayilan; if (k.tur !== "kaydirici") yonIslemineDon(); if (k.tur !== "tekerlek") delete k.orta; kontrolDuzenle(asil, yeni, sonra, k); };
  function yonIslemineDon() { if (!k.seviye) return; delete k.seviye; k.arti = { tur: "tus", kodlar: [] }; k.eksi = { tur: "tus", kodlar: [] }; }
  // Kaydırıcı: her adımda bir iş (yön işlemleri) ya da ses seviyesi (konum → seviye)
  var modSec = null, modAlan = null, seviyeAlani = null;
  if (k.tur === "kaydirici") {
    modAlan = Parca.alan({ etiket: T("a.makro.neYapsin"), secenekler: [["yon", T("a.makro.herAdimdaBirIs")], ["seviye", T("a.makro.sesSeviyesi")]], deger: k.seviye ? "seviye" : "yon" });
    modSec = modAlan.girdi;
    modSec.onchange = function () {
      k.ad = ad.value;
      if (modSec.value === "seviye") { k.seviye = { tur: "anaSes" }; k.arti = null; k.eksi = null; } else yonIslemineDon();
      kontrolDuzenle(asil, yeni, sonra, k);
    };
    if (k.seviye) {
      var hedefAlan = Parca.alan({ etiket: T("a.ayarMenusu.ses"), deger: k.seviye.tur, secenekler: Object.keys(KONTROL_SES).filter(function (x) { return kontrolSesGorunur(x) || k.seviye.tur === x; }).map(function (x) { return [x, KONTROL_SES[x].ad]; }) });
      var hedef = hedefAlan.girdi, hedefKutu = el("div");
      var hedefCiz = function () { hedefKutu.textContent = ""; if (k.seviye.tur !== hedef.value) k.seviye = { tur: hedef.value }; kontrolSesHedefAlani(k.seviye, hedefKutu, "kontrolProgramListe-seviye"); };
      hedef.onchange = hedefCiz; hedefCiz();
      seviyeAlani = el("div", {}, [hedefAlan, hedefKutu]);
    }
  }
  var hs = Parca.kaydirici({ etiket: T("a.makro.hassasiyetBirAdim"), min: t.en, max: t.enCok, deger: k.hassasiyet || t.varsayilan, yazi: function (v) { return v + " " + t.birim; },
    degisince: function (v) { k.hassasiyet = v; } });
  // Bir yönün işlemi: hiçbir şey / klavye kısayolu (tuşa basarak) / fare tekerleği
  function yonAlani(anahtar, baslik) {
    var kutu = el("div", { sinif: "ks-yon-ic" });
    var secAlan = Parca.alan({ etiket: baslik, etiketGizli: true, deger: k[anahtar] ? k[anahtar].tur : "",
      secenekler: [["", T("a.makro.hicbirSey")], ["tus", T("a.makro.klavyeKisayolu")], ["fareTekerlek", T("a.makro.fareTekerlegi")]].concat(Object.keys(KONTROL_SES).filter(function (x) { return kontrolSesGorunur(x) || (k[anahtar] && k[anahtar].tur === x); }).map(function (x) { return [x, KONTROL_SES[x].ad]; })) });
    var sec = secAlan.girdi;
    function ciz() {
      kutu.textContent = "";
      if (!sec.value) { k[anahtar] = null; return; }
      if (!k[anahtar] || k[anahtar].tur !== sec.value) k[anahtar] = { tur: sec.value };
      var a = k[anahtar];
      if (a.tur === "tus") { a.kodlar = a.kodlar || []; kutu.appendChild(tusYakalayici(a, function () {})); }
      else if (KONTROL_SES[a.tur]) kontrolSesAlanlari(a, kutu, anahtar === "arti" ? "artir" : "azalt", "kontrolProgramListe-" + anahtar);
      else fareTekerlekAlanlari(a, kutu, anahtar === "arti" ? "yukari" : "asagi", true);
    }
    sec.onchange = ciz; ciz();
    // Kurulu programın kısayol listesinden iş seçme (kisayollar.js); çifti varsa (fırçayı büyüt ↔ küçült) öbür yöne de konur
    var listeden = typeof kisayolTekSec === "function" && baglanti.kimlik && baglanti.kimlik.yerel ? Parca.dugme({ yazi: T("a.makro.listedenSec"), tur: "kucuk", tikla: function () {
      kisayolTekSec(function (is, cift) {
        k.ad = ad.value;
        k[anahtar] = { tur: "tus", kodlar: is.kodlar.slice(), etiket: is.etiket };
        var obur = anahtar === "arti" ? "eksi" : "arti", dolduruldu = false;
        if (cift && (!k[obur] || (k[obur].tur === "tus" && !(k[obur].kodlar || []).length))) {
          k[obur] = { tur: "tus", kodlar: cift.is.kodlar.slice(), etiket: cift.is.etiket }; dolduruldu = true;
        }
        if (!k.ad.trim() && cift && cift.ad) k.ad = (cift.programAd ? cift.programAd + ": " : "") + cift.ad;
        if (!k.ad.trim()) k.ad = is.ad;
        k.ad = k.ad.slice(0, 40);
        kontrolDuzenle(asil, yeni, sonra, k);
        toast(dolduruldu ? T("a.makro.icinKondu", { yon: t[obur], ad: cift.is.ad }) : T("a.makro.secildi", { ad: is.ad }));
      });
    } }) : null;
    return el("div", { sinif: "alan" }, [el("span", { metin: baslik }), el("div", { sinif: "satir ks-yon" }, [secAlan, listeden]), kutu]);
  }
  // Tekerleğin ortasına basınca (isteğe bağlı): hiçbir şey / klavye kısayolu / makro
  function ortaAlani() {
    var kutu = el("div", { sinif: "ks-yon-ic" });
    var secAlan = Parca.alan({ etiket: T("a.makro.ortasinaBasinca"), deger: k.orta ? k.orta.tur : "",
      secenekler: [["", T("a.makro.hicbirSey")], ["tus", T("a.makro.klavyeKisayolu")]].concat(MAKROLAR.length ? [["makro", T("a.makro.makro")]] : []) });
    var sec = secAlan.girdi;
    function ciz() {
      kutu.textContent = "";
      if (!sec.value) { delete k.orta; return; }
      if (!k.orta || k.orta.tur !== sec.value) k.orta = sec.value === "makro" ? { tur: "makro", id: MAKROLAR[0].id } : { tur: "tus", kodlar: [] };
      if (k.orta.tur === "tus") { k.orta.kodlar = k.orta.kodlar || []; kutu.appendChild(tusYakalayici(k.orta, function () {})); return; }
      var mAlan = Parca.alan({ etiket: T("a.makro.makro"), etiketGizli: true, deger: k.orta.id,
        secenekler: MAKROLAR.map(function (m) { return [m.id, m.ad]; }) });
      mAlan.girdi.onchange = function () { k.orta.id = mAlan.girdi.value; };
      if (!MAKROLAR.some(function (m) { return m.id === k.orta.id; })) k.orta.id = mAlan.girdi.value;
      kutu.appendChild(mAlan);
    }
    sec.onchange = ciz; ciz();
    return el("div", {}, [secAlan, kutu]);
  }
  panelAc(yeni ? T("a.makro.yeniTur", { tur: t.ad.toLocaleLowerCase(Dil.aktif()) }) : T("a.makro.turDuzenle", { tur: t.ad }), [
    adAlan,
    turAlan,
    modAlan,
    seviyeAlani,
    k.seviye ? null : hs,
    k.seviye ? null : yonAlani("arti", t.arti),
    k.seviye ? null : yonAlani("eksi", t.eksi),
    k.tur === "tekerlek" ? ortaAlani() : null,
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        k.ad = ad.value.trim().slice(0, 40);
        if (!k.ad) return adAlan.uyar(T("a.makro.birAdVer"));
        if (k.seviye) {
          var se = kontrolSesEksik(k.seviye);
          if (se) return toast(se);
          k.arti = null; k.eksi = null;
          k.hassasiyet = k.hassasiyet || t.varsayilan;
          return kontrolKaydet(asil, k, yeni, sonra);
        }
        if (!k.arti && !k.eksi) return toast(T("a.makro.enAzBirYone"));
        var bos = ["arti", "eksi"].filter(function (y) { return k[y] && k[y].tur === "tus" && !(k[y].kodlar || []).length; })[0];
        if (bos) return toast(T("a.makro.tusaBasYaDa", { yon: t[bos] }));
        if (k.orta && k.orta.tur === "tus" && !(k.orta.kodlar || []).length) return toast(T("a.makro.tusaBasYaDa", { yon: T("a.makro.ortasinaBasinca") }));
        var sesEksik = ["arti", "eksi"].map(function (y) { return k[y] && KONTROL_SES[k[y].tur] ? kontrolSesEksik(k[y]) : ""; }).filter(Boolean)[0];
        if (sesEksik) return toast(sesEksik);
        k.hassasiyet = Math.max(t.en, Math.min(t.enCok, Math.round(+hs.girdi.value) || t.varsayilan));
        kontrolKaydet(asil, k, yeni, sonra);
      } }),
      yeni ? null : kontrolSilDugmesi(asil)])
  ]);
}
// Tanımı kaydeder (makrolar.json; sunucu sadece bilgisayardan kabul eder)
function kontrolKaydet(asil, k, yeni, sonra) {
  var t = KONTROL_TURLERI[k.tur];
        var liste = KONTROLLER.slice(), i = liste.map(function (x) { return x.id; }).indexOf(k.id);
        if (i >= 0) liste[i] = k; else liste.push(k);
        makrolariGonder(MAKROLAR, function (hata) {
          if (hata) return;
          KONTROLLER = liste;
          // Bu kontrolün düğmeleri eski adıyla duruyorsa yeni adı ve türü alır
          var degisti = false;
          V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (d) {
            var g = d.gorev || {};
            if (!KONTROL_TURLERI[g.tur] || g.hedef !== k.id) return;
            if (g.tur !== k.tur) { g.tur = k.tur; d.simge = k.tur; degisti = true; }
            if (asil.ad && d.yazi === asil.ad && asil.ad !== k.ad) { d.yazi = k.ad; degisti = true; }
          }); });
          if (degisti) kaydet();
          panelKapat(); makroYenidenCiz(); if (aktifBolum === "duzen") dzCiz();
          toast(yeni ? T("a.makro.kontrolEklendi", { ad: t.ad }) : T("a.makro.kontrolKaydedildi", { ad: t.ad }));
          if (sonra) sonra(k);
        }, liste);
}
function kontrolSilDugmesi(asil) {
  var t = KONTROL_TURLERI[asil.tur];
  return Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
    onayIste(T("a.makro.turSil", { ad: t.ad }), T("a.ortak.silinsinMi", { ad: asil.ad }), T("a.ayarPanelleri.sil"), function () {
      var liste = KONTROLLER.filter(function (x) { return x.id !== asil.id; });
      makrolariGonder(MAKROLAR, function (hata) { if (hata) return; KONTROLLER = liste; panelKapat(); makroYenidenCiz(); if (aktifBolum === "duzen") dzCiz(); }, liste);
    });
  } });
}

// ---- Dokunmatik yüzey ayar penceresi (sadece bilgisayar): ad, hız, ivme, kaydırma hızı ----
function dokunmatikDuzenle(asil, yeni, sonra) {
  var k = JSON.parse(JSON.stringify(asil)), t = KONTROL_TURLERI.dokunmatik;
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: k.ad || "", enFazla: 40, yerTutucu: t.ad }), ad = adAlan.girdi;
  ad.oninput = function () { k.ad = ad.value; };
  var ayarlar = Object.keys(DOKUNMATIK_AYAR).map(function (a) {
    var o = DOKUNMATIK_AYAR[a];
    if (!(k[a] >= o.en)) k[a] = o.varsayilan;
    return Parca.kaydirici({ etiket: o.ad, min: o.en, max: o.enCok, adim: 5, deger: k[a], yazi: function (v) { return "%" + v; },
      degisince: function (v) { k[a] = v; }, canli: true });
  });
  // Hazır dokunmatik yüzey (kaydedilmemiş varsayılan) silinmez
  var kayitli = KONTROLLER.some(function (x) { return x.id === asil.id; });
  panelAc(yeni ? T("a.makro.yeniTur", { tur: t.ad.toLocaleLowerCase(Dil.aktif()) }) : T("a.makro.turDuzenle", { tur: t.ad }), [adAlan].concat(ayarlar, [
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        k.ad = ad.value.trim().slice(0, 40) || t.ad;
        kontrolKaydet(asil, k, yeni, sonra);
      } }),
      yeni || !kayitli ? null : kontrolSilDugmesi(asil)])]));
}

// ---- Panelde görünüş ----
// genislik/yukseklik: düğmenin piksel ölçüsü (deckCiz hesaplar)
function kontrolGorseli(tur, genislik, yukseklik) {
  var ic = Math.max(30, yukseklik - 30); // altta ad yazısına yer
  if (tur === "dokunmatik") return el("span", { sinif: "dokunmatik-yuzey", "aria-hidden": "true" });
  if (tur === "tekerlek") {
    var cap = Math.max(40, Math.floor(Math.min(genislik - 16, ic) * 0.92));
    return el("span", { sinif: "teker", "aria-hidden": "true", yer: { en: cap, boy: cap } });
  }
  var yatay = genislik > yukseklik;
  var st = yatay ? "width:" + Math.max(40, genislik - 24) + "px;height:" + Math.max(28, Math.min(64, Math.floor(ic * 0.6))) + "px"
                 : "width:" + Math.max(28, Math.min(64, Math.floor(genislik * 0.55))) + "px;height:" + Math.max(40, ic - 6) + "px";
  return el("span", { sinif: "kaydir" + (yatay ? " yatay" : ""), "aria-hidden": "true", stil: st }, [el("span", { sinif: "kaydir-iz" })]);
}

// ---- Adımları biriktirip gönderme ----
// Parmak dururken kuyruk kalmasın diye: en fazla KONTROL_ARALIK ms biriktirilir, fazlası (mesaj başına KONTROL_MESAJ_ADIM'ı aşan) atılır.
var kontrolBekleyen = {}, kontrolZ = null, kontrolUyariZ = 0;
function kontrolUyar(metin) { if (Date.now() - kontrolUyariZ > 3000) { kontrolUyariZ = Date.now(); toast(metin); } }
function kontrolAdimEkle(id, n) {
  kontrolBekleyen[id] = (kontrolBekleyen[id] || 0) + n;
  if (!kontrolZ) kontrolZ = setTimeout(kontrolGonderHemen, KONTROL_ARALIK);
}
// Akıcı: adımın yüzde biri cinsinden biriktirilir, 20 ms'de bir gider; küsurat bir sonrakine kalır
var kontrolParca = {}, kontrolParcaZ = null;
function kontrolParcaEkle(id, p) {
  kontrolParca[id] = (kontrolParca[id] || 0) + p;
  if (!kontrolParcaZ) kontrolParcaZ = setTimeout(kontrolParcaGonder, KONTROL_AKICI_ARALIK);
}
function kontrolParcaGonder(son) {
  clearTimeout(kontrolParcaZ); kontrolParcaZ = null;
  var b = kontrolParca; kontrolParca = {};
  Object.keys(b).forEach(function (id) {
    var p = b[id], n = p > 0 ? Math.floor(p) : Math.ceil(p);
    if (!son && p - n) kontrolParca[id] = p - n;
    if (!n) return;
    var m = { tip: "kontrol", id: id, yon: n > 0 ? "arti" : "eksi", parca: Math.min(KONTROL_MESAJ_ADIM * 100, Math.abs(n)) };
    if (typeof baglanti.gonder !== "function" || !baglanti.gonder(m)) kontrolUyar(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  });
}
function kontrolGonderHemen() {
  kontrolParcaGonder(true);
  clearTimeout(kontrolZ); kontrolZ = null;
  var b = kontrolBekleyen; kontrolBekleyen = {};
  Object.keys(b).forEach(function (id) {
    var n = b[id]; if (!n) return;
    var m = { tip: "kontrol", id: id, yon: n > 0 ? "arti" : "eksi", adim: Math.min(KONTROL_MESAJ_ADIM, Math.abs(n)) };
    if (typeof baglanti.gonder !== "function" || !baglanti.gonder(m)) kontrolUyar(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  });
}

// ---- Dokunma / fare ----
// Tekerlek: merkez etrafındaki açı değişimi; "hassasiyet" derece = bir adım; saat yönü (sağa) = arti.
// Kaydırıcı: eksen boyunca piksel; "hassasiyet" piksel = bir adım; yukarı (dikey) ya da sağa (yatay) = arti.
// Bilgisayarda fare tekerleği de çalışır (bir çentik = bir adım). Sürüklerken ekran yeniden çizilmez (basiliTutuluyor).
// o (isteğe bağlı, topuz): { ince: iki parmakla çevirince dörtte bir hız, ivme: hızlı çevirince 2-4 kat adım, yon(isaret): her adımda,
//   pasif(): true iken adım gönderilmez (programına bağlı akıllı tekerlek, programı önde değilken) }
function kontrolOlaylari(tus, d, gorsel, o) {
  if (d.gorev.tur === "dokunmatik") return dokunmatikOlaylari(tus, d, gorsel);
  if (d.gorev.tur === "kaydirici" && (KONTROL_OZET[d.gorev.hedef] || {}).mutlak) return kaydiriciSeviyeOlaylari(tus, d.gorev.hedef, gorsel);
  o = o || {};
  var tur = d.gorev.tur, id = d.gorev.hedef, yatay = gorsel.classList.contains("yatay");
  var aci = 0, kay = 0, birikim = 0, son = null, aktif = null, ikinci = null, sonZ = 0;
  // Tekerleğin ortasına basma (tanımda "orta" varsa; Z8 madde 21): ortadan başlayıp hiç adım üretmeden bırakılan dokunuş
  var ortaAday = false;
  function ortaVar() { return tur === "tekerlek" && !!(KONTROL_OZET[id] || {}).orta; }
  if (tur === "tekerlek") gorsel.classList.toggle("ortali", ortaVar());
  function hassasiyet() { var o = KONTROL_OZET[id], t = KONTROL_TURLERI[tur]; return (o && o.hassasiyet) || t.varsayilan; }
  function tanimsiz() { return kontrolOzetYuklendi && !KONTROL_OZET[id]; }
  function akiciMi(fark) { var o = KONTROL_OZET[id]; return !!(fark && o && o.akici && o.akici[fark > 0 ? "arti" : "eksi"]); }
  // pay: adım cinsinden (1 = bir adım); n: bu harekette dolan tam adım (sadece titreşim için)
  function akici(pay, n) {
    if (tanimsiz()) { kontrolUyar(T("a.makro.buKontrolunTanimiBilgisayarda")); return; }
    ortaAday = false;
    if (o.pasif && o.pasif()) return;
    kontrolParcaEkle(id, pay * 100); if (n) tik();
  }
  function gorselOynat(fark) {
    if (tur === "tekerlek") { aci += fark; yerlestir(gorsel, { kaydir: "rotate(" + aci + "deg)" }); }
    else { kay += fark; yerlestir(gorsel.firstChild, { zeminYeri: yatay ? kay + "px 0" : "0 " + (-kay) + "px" }); }
  }
  function adim(n) {
    if (!n) return;
    ortaAday = false;
    if (tanimsiz()) { kontrolUyar(T("a.makro.buKontrolunTanimiBilgisayarda")); return; }
    if (o.pasif && o.pasif()) return;
    kontrolAdimEkle(id, n); tik();
    if (o.yon) o.yon(n > 0 ? 1 : -1);
  }
  // Topuz: ince ayar (ikinci parmak basılıyken dörtte bir) ve ivme (hızlı çevirme; derece/ms). Görsel dönüş değişmez.
  function carpan(fark) {
    if (ikinci !== null) return 0.25;
    if (!o.ivme) return 1;
    var z = Date.now(), dt = Math.max(8, z - (sonZ || z)), v = Math.abs(fark) / dt;
    sonZ = z;
    return v > 1.6 ? 4 : v > 0.8 ? 2 : 1;
  }
  function ilerle(fark) {
    var h = hassasiyet(), n = 0;
    birikim += fark;
    while (birikim >= h) { birikim -= h; n++; }
    while (birikim <= -h) { birikim += h; n--; }
    if (akiciMi(fark)) { akici(fark / h, n); if (n && o.yon) o.yon(n > 0 ? 1 : -1); } else adim(n);
  }
  function konum(e) {
    if (tur !== "tekerlek") return { x: e.clientX, y: e.clientY };
    var r = gorsel.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    var u = Math.hypot(dx, dy);
    return { a: Math.atan2(dy, dx) * 180 / Math.PI, merkez: u < r.width * 0.12, orta: u < r.width * 0.23 };
  }
  tus.addEventListener("pointerdown", function (e) {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    if (o.ince && aktif !== null && aktif !== e.pointerId) { ikinci = e.pointerId; return; } // ikinci parmak: ince ayar
    try { tus.setPointerCapture(e.pointerId); } catch (x) {}
    aktif = e.pointerId; birikim = 0; son = konum(e); sonZ = 0;
    ortaAday = ortaVar() && son.orta; if (ortaAday) gorsel.classList.add("basili");
    basiliTutuluyor = true; tus.classList.add("donuyor");
  });
  tus.addEventListener("pointermove", function (e) {
    if (aktif !== e.pointerId) return;
    var k = konum(e);
    if (tur === "tekerlek") {
      // Merkeze çok yakınken açı zıplar: o bölgede sayılmaz
      if (k.merkez || son.merkez) { son = k; return; }
      var fark = k.a - son.a;
      if (fark > 180) fark -= 360; else if (fark < -180) fark += 360;
      son = k; gorselOynat(fark); ilerle(fark * carpan(fark));
    } else {
      var f = yatay ? k.x - son.x : son.y - k.y;
      son = k; gorselOynat(f); ilerle(f);
    }
  });
  function bitir(e) {
    if (ikinci === e.pointerId) { ikinci = null; return; }
    if (aktif !== e.pointerId) return;
    aktif = null; ikinci = null; birikim = 0; tus.classList.remove("donuyor"); gorsel.classList.remove("basili");
    kontrolGonderHemen(); tutmaBitti();
    if (ortaAday && e.type === "pointerup") {
      ortaAday = false;
      if (typeof baglanti.gonder !== "function" || !baglanti.gonder({ tip: "kontrol", id: id, yon: "orta" })) kontrolUyar(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
      else tik();
    }
    ortaAday = false;
  }
  tus.addEventListener("pointerup", bitir);
  tus.addEventListener("pointercancel", bitir);
  tus.addEventListener("lostpointercapture", bitir); // yakalama kaybolursa (tarayıcı kesti) kontrol "basılı" kalmaz, panel yeniden çizilebilir
  // Fare tekerleği: bir çentik (yaklaşık 100 piksel) = bir adım; dokunmatik yüzeyin küçük kaydırmaları birikir
  var tekerBirikim = 0;
  tus.addEventListener("wheel", function (e) {
    e.preventDefault();
    var px = -e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
    if (akiciMi(px)) { tekerBirikim = 0; gorselOynat(px / 100 * hassasiyet()); akici(px / 100, 0); return; }
    tekerBirikim += px;
    var n = 0;
    while (tekerBirikim >= 100) { tekerBirikim -= 100; n++; }
    while (tekerBirikim <= -100) { tekerBirikim += 100; n--; }
    if (!n) return;
    gorselOynat(n * hassasiyet()); adim(n);
  }, { passive: false });
  tus.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}

// Ses seviyesi modundaki kaydırıcı: parmağın konumu (alt/sol 0 … üst/sağ 1000) seviye olur. Dolu kısım şu anki seviyeyi gösterir;
// sürüklerken parmağı izler, bırakınca bilgisayardan gelen gerçek seviyeye döner. Konum KONTROL_SEVIYE_ARALIK ms'de bir gider (son değer).
function kaydiriciSeviyeOlaylari(tus, id, gorsel) {
  var yatay = gorsel.classList.contains("yatay"), aktif = null, son = null, z = null, sonGonder = 0, tekerBirikim = 0;
  var dolu = el("span", { sinif: "kaydir-dolu" });
  gorsel.insertBefore(dolu, gorsel.firstChild);
  function goster(v) { dolu.style[yatay ? "width" : "height"] = (v / 10) + "%"; }
  goster(kontrolSeviye[id] || 0);
  function yolla() {
    clearTimeout(z); z = null; sonGonder = Date.now();
    if (son == null) return;
    if (kontrolOzetYuklendi && !KONTROL_OZET[id]) { kontrolUyar(T("a.makro.buKontrolunTanimiBilgisayarda")); return; }
    if (typeof baglanti.gonder !== "function" || !baglanti.gonder({ tip: "kontrol", id: id, konum: son })) kontrolUyar(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  }
  function koy(v) {
    son = Math.max(0, Math.min(1000, Math.round(v))); goster(son);
    if (!z) z = setTimeout(yolla, Math.max(0, KONTROL_SEVIYE_ARALIK - (Date.now() - sonGonder)));
  }
  function konum(e) {
    var r = gorsel.getBoundingClientRect();
    return 1000 * (yatay ? (e.clientX - r.left) / r.width : (r.bottom - e.clientY) / r.height);
  }
  tus.addEventListener("pointerdown", function (e) {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    try { tus.setPointerCapture(e.pointerId); } catch (x) {}
    aktif = e.pointerId; basiliTutuluyor = true; tus.classList.add("donuyor");
    koy(konum(e)); titret(10);
  });
  tus.addEventListener("pointermove", function (e) { if (aktif === e.pointerId) koy(konum(e)); });
  function bitir(e) {
    if (aktif !== e.pointerId) return;
    aktif = null; tus.classList.remove("donuyor");
    if (z) yolla();
    tutmaBitti();
  }
  tus.addEventListener("pointerup", bitir);
  tus.addEventListener("pointercancel", bitir);
  tus.addEventListener("lostpointercapture", bitir); // yakalama kaybolursa "basılı" kalmaz
  // Bilgisayarda fare tekerleği: bir çentik = %2
  tus.addEventListener("wheel", function (e) {
    e.preventDefault();
    tekerBirikim += -e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
    var n = 0;
    while (tekerBirikim >= 100) { tekerBirikim -= 100; n++; }
    while (tekerBirikim <= -100) { tekerBirikim += 100; n--; }
    if (n) koy((son != null ? son : kontrolSeviye[id] || 0) + n * 20);
  }, { passive: false });
  tus.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}
