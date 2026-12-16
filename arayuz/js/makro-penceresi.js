// yongastream · makro-penceresi.js · Makro düzenleme penceresi (adım dizici, adım ayarları), ses efekti, kayıtlı programdan seçme. Çağıran: Makrolar listesi, Düzenleyici ve düğme ayarı (makroDuzenle).
"use strict";
// ---- Makro düzenleme penceresi (sadece bilgisayar): sürükle-bırak, Parca.adimDizici ----
// Solda işlem kutuları (MAKRO_ISLEMLER, gruplu), sağda makronun adımları kutucuk olarak. Dosya biçimi değişmez:
// { id, ad, adimlar: [{ tur, … }], sadeceProgram }. Var olan adımlar olduğu gibi açılır; yeni adım varsayılan değerlerle eklenir,
// eksik olan (tuşa basılmamış, yol boş…) kutuda sarı görünür ve kaydederken ilk eksik açılır. Sunucu ayrıca doğrular (islemler.js).
function makroYeniAdim(tur) {
  var a = { tur: tur };
  if (tur === "tus") { a.kodlar = []; a.etiket = ""; }
  else if (tur === "medya") a.tus = "oynat";
  else if (tur === "ac") a.yol = "";
  else if (tur === "site") a.adres = "";
  else if (tur === "metin") a.metin = "";
  else if (tur === "anaSes") { a.islem = "sessiz"; a.deger = "degistir"; }
  else if (tur === "programSes") { a.program = ""; a.islem = "sessiz"; a.deger = "degistir"; }
  else if (tur === "mikrofon") a.mod = "degistir";
  else if (tur === "voicemeeter") { a.islem = "sessiz"; a.mod = "degistir"; a.kanal = ""; a.no = 0; }
  else if (tur === "cikis") a.aygitlar = [];
  else if (tur === "fareTekerlek") { a.yon = "yukari"; a.miktar = 1; a.tuslar = []; }
  else if (tur === "sesCal") { a.yol = ""; a.ses = 100; }
  else if (tur === "bekle") a.ms = 1000;
  return a;
}
// Kaydetmeden önce eksik var mı (boş = tamam)
function makroAdimEksik(a) {
  if (!a || !MAKRO_ISLEMLER[a.tur]) return T("a.makro.buIslemTaninmiyor");
  if (a.tur === "tus" && !(a.kodlar || []).length) return T("a.makro.tusaBas2");
  if (a.tur === "ac" && !a.yol) return T("a.makro.programDosyaYaDa2");
  if (a.tur === "sesCal" && !sesDosyasiMi(a.yol)) return T("a.makro.sesDosyasiSecUzanti", { uzantilar: SES_UZANTILARI.join(", ") });
  if (a.tur === "programSes" && !/^[^\\/:*?"<>|]{1,100}\.exe$/i.test(a.program || "")) return T("a.makro.programAdiExeIle");
  if (a.tur === "cikis" && !(a.aygitlar || []).length) return T("a.makro.enAzBirSes");
  if (a.tur === "site" && !/^https?:\/\/\S+$/i.test(a.adres || "")) return T("a.makro.adresHttp");
  if (a.tur === "site" && a.tarayici && /"/.test(a.adres)) return T("a.makro.adresteTirnakOlamaz");
  if (a.tur === "metin" && !a.metin) return T("a.makro.metniYaz");
  if (a.tur === "voicemeeter" && a.islem === "ayarYukle" && !a.ayar) return T("a.makro.voicemeeterAyarDosyasiSec");
  if (a.tur === "voicemeeter" && a.islem !== "ayarYukle" && !a.kanal) return T("a.makro.voicemeeterKanaliSec");
  return "";
}
// Kutudaki yazı: eksikse işlemin adı, değilse ayarıyla birlikte ("2 sn bekle", "Klavye kısayolu: Ctrl + S")
function makroKutuYazi(a) {
  var t = MAKRO_ISLEMLER[a.tur], e = makroAdimEksik(a);
  return { yazi: e ? (t ? t.ad : T("a.makro.bilinmeyenIslem")) : makroAdimYazi(a), simge: t ? t.simge : "uyari", eksik: e };
}
// Seçim alanı (etiketli; Parca.alan). liste: { deger: yazı }
function makroSecim(liste, deger, etiket, degis) {
  var ilk = Object.prototype.hasOwnProperty.call(liste, deger) ? deger : Object.keys(liste)[0];
  var a = Parca.alan({ etiket: etiket, secenekler: Object.keys(liste).map(function (k) { return [k, liste[k]]; }), deger: ilk });
  degis(a.girdi.value); a.girdi.addEventListener("change", function () { degis(a.girdi.value); });
  return a;
}
// Düğmeyle değişen parçalar (sayı seçici, bölmeli seçim) "change" olayı çıkarmaz; adım kutusunun yazısı yenilensin diye bildirilir
function makroBildir(e) { e.dispatchEvent(new Event("change", { bubbles: true })); }
function makroSayi(o) {
  var s = Parca.sayiSecici(Object.assign({}, o, { degisince: function (v) { o.degisince(v); makroBildir(s); } }));
  return s;
}
function yolTemizle(v) { return v.trim().replace(/^"(.*)"$/, "$1").trim(); } // Windows'un "Yol olarak kopyala"sı tırnak ekler (sunucu da atar)

// Voicemeeter adımının alanları: işlem, kanal (ayar yüklemede dosya), değer / mod / çıkış
function vmAdimAlanlari(a, kutu, degisti) {
  var govde = el("div");
  function ciz() {
    govde.textContent = "";
    if (a.islem === "ayarYukle") {
      var l = (typeof VM !== "undefined" && VM.ayarlar) || [];
      if (typeof vmAyarAdlari === "function") l = vmAyarAdlari(l); // Voicemeeter'ın kendi dosyaları anlaşılır adla (voicemeeter.js)
      var dosyaAlan = Parca.alan({ etiket: T("a.makro.ayarDosyasi"), secenekler: [] }), sec = dosyaAlan.girdi;
      if (a.ayar && !l.some(function (x) { return x.id === a.ayar; })) sec.appendChild(el("option", { value: a.ayar, metin: T("a.makro.listedeYok", { ad: a.ayarAd || T("a.makro.ayar") }) }));
      l.forEach(function (x) { sec.appendChild(el("option", { value: x.id, metin: x.ad })); });
      if (!sec.options.length) sec.appendChild(el("option", { value: "", metin: T("a.makro.ayarDosyasiYokMikser") }));
      var koy = function () { a.ayar = sec.value; var x = l.filter(function (y) { return y.id === sec.value; })[0]; if (x) a.ayarAd = x.ad; degisti(); };
      sec.value = a.ayar || sec.options[0].value; koy(); sec.onchange = koy;
      govde.appendChild(dosyaAlan);
      return;
    }
    var yonDegerCiz = function () {};
    vmKanalAlani(a, govde, function () { yonDegerCiz(); degisti(); });
    var alt = el("div"); govde.appendChild(alt);
    yonDegerCiz = function () {
      alt.textContent = "";
      if (a.islem === "sessiz") { alt.appendChild(makroSecim(SES_MODLARI, a.mod, T("a.makro.neOlsun"), function (v) { a.mod = v; })); return; }
      if (a.islem === "yon") {
        if (a.kanal !== "giris") { alt.appendChild(el("p", { sinif: "bilgi", metin: T("a.makro.birGirisSec") })); return; }
        var yollar = {}; ((typeof VM !== "undefined" && VM.yollar) || ["A1", "B1"]).forEach(function (y) { yollar[y] = y; });
        if (a.yol && !yollar[a.yol]) yollar[a.yol] = a.yol;
        alt.appendChild(makroSecim(yollar, a.yol, T("a.makro.cikis"), function (v) { a.yol = v; }));
        alt.appendChild(makroSecim(SES_MODLARI, a.mod, T("a.makro.neOlsun"), function (v) { a.mod = v; }));
        return;
      }
      var ses = a.islem === "ses", en = ses ? -60 : 0.5, enCok = ses ? 12 : 12;
      if (typeof a.deger !== "number" || a.deger < en || a.deger > enCok) a.deger = ses ? 0 : 3;
      var dbYaz = function (v) { return v + " dB"; }, dbKoy = function (v) { a.deger = v; degisti(); };
      alt.appendChild(ses ? Parca.kaydirici({ etiket: T("a.makro.sesDuzeyi"), min: en, max: enCok, adim: 0.5, deger: a.deger, yazi: dbYaz, degisince: dbKoy })
        : makroSayi({ etiket: T("a.makro.adim"), min: en, max: enCok, adim: 0.5, deger: a.deger, yazi: dbYaz, degisince: dbKoy }));
    };
    yonDegerCiz();
  }
  kutu.appendChild(makroSecim(VM_ISLEM_ADI, a.islem, T("a.makro.neYapilsin"), function (v) {
    if (v === a.islem) return;
    a.islem = v; a.deger = undefined;
    if ((v === "sessiz" || v === "yon") && !a.mod) a.mod = "degistir";
    ciz(); degisti();
  }));
  kutu.appendChild(govde); ciz();
}
// Bir adımın ayar alanları (kutuya tıklayınca açılır). a yerinde değişir; degisti() kutunun yazısını yeniler.
// Ayarı olmayan işlemde false döner (kutu açılmaz).
function makroAdimAlanlari(a, kutu, degisti) {
  var t = a.tur;
  kutu.addEventListener("input", degisti); kutu.addEventListener("change", degisti);
  if (t === "tus") { kutu.appendChild(tusYakalayici(a, degisti)); return true; }
  if (t === "medya") { kutu.appendChild(makroSecim(MEDYA_TUSLARI, a.tus, T("a.makro.tus"), function (v) { a.tus = v; })); return true; }
  if (t === "voicemeeter") { vmAdimAlanlari(a, kutu, degisti); return true; }
  if (t === "mikrofon") { kutu.appendChild(makroSecim(SES_MODLARI, a.mod, T("a.baglanti.mikrofon"), function (v) { a.mod = v; })); return true; }
  if (t === "ac") {
    var yolAlan = Parca.alan({ etiket: T("a.makro.programDosyaYaDa3"), yerTutucu: T("a.makro.yolOrnek"), deger: a.yol || "" }), yol = yolAlan.girdi;
    if (!makroYerel()) yol.readOnly = true; // telefondan elle yol yok: kayıtlı programlardan seçilir
    yol.oninput = function () { a.yol = yolTemizle(yol.value); };
    var koy = function (y) { yol.value = y; a.yol = y; degisti(); };
    kutu.appendChild(yolAlan);
    var sira = el("div", { sinif: "satir secme-sira" });
    // Seçme penceresi sadece yongastream programının kendi penceresinde var (masaustu/onyukle.cjs); tarayıcıda yol elle yazılır
    var masa = window.yongaMasaustu;
    if (masa && typeof masa.dosyaSec === "function") {
      var sec = function (klasor) { masa.dosyaSec(klasor).then(function (y) { if (y) koy(y); }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); }); };
      sira.appendChild(Parca.dugme({ yazi: T("a.makro.dosyaSec"), simge: "sayfa", tikla: function () { sec(false); } }));
      sira.appendChild(Parca.dugme({ yazi: T("a.makro.klasorSec"), simge: "klasor", tikla: function () { sec(true); } }));
    }
    // Kurulu programlardan seç (aşama 4b): sunucunun kurulu program listesi; yol makroya yazılır
    if (typeof kuruluProgramAcSec === "function" && baglanti.kimlik && baglanti.kimlik.yerel)
      sira.appendChild(Parca.dugme({ yazi: T("a.makro.kuruluProgramlardanSec"), simge: "liste", tikla: function () { kuruluProgramAcSec(function (p) { koy(p.yol); programListeyeEkle(p); }); } }));
    if (!makroYerel()) sira.appendChild(Parca.dugme({ yazi: T("a.makro.kayitliProgramlardanSec"), simge: "klasor", tikla: function () { kayitliProgramSec(function (p) { koy(p.yol); }); } }));
    if (sira.children.length) kutu.appendChild(sira);
    return true;
  }
  if (t === "anaSes" || t === "programSes") {
    if (t === "programSes") {
      // Program: şu an ses çıkaran programlar listesinden seçilir ya da adı elle yazılır (chrome.exe gibi)
      var progAlan = Parca.alan({ etiket: T("a.makro.program"), yerTutucu: "chrome.exe", deger: a.program || "" }), prog = progAlan.girdi;
      var progListe = el("datalist", { id: "makroProgramListe" });
      prog.setAttribute("list", "makroProgramListe");
      prog.oninput = function () { a.program = prog.value.trim().toLocaleLowerCase("en"); };
      kutu.appendChild(progAlan); kutu.appendChild(progListe);
      makroSesListesiIste(function (m) {
        progListe.textContent = "";
        (m.programlar || []).forEach(function (p) { progListe.appendChild(el("option", { value: p })); });
        if (!prog.value && m.programlar && m.programlar.length) { prog.value = m.programlar[0]; a.program = m.programlar[0]; degisti(); }
      });
    }
    var degerKutu = el("div");
    var degerCiz = function () {
      degerKutu.textContent = "";
      if (a.islem === "sessiz") { degerKutu.appendChild(makroSecim(SES_MODLARI, a.deger, T("a.makro.neOlsun"), function (v) { a.deger = v; })); return; }
      var ayar = a.islem === "ayarla", en = ayar ? 0 : 1, enCok = ayar ? 100 : 50;
      if (typeof a.deger !== "number" || a.deger < en || a.deger > enCok) a.deger = ayar ? 50 : 5;
      var yuzde = function (v) { return "%" + v; }, koy = function (v) { a.deger = v; degisti(); };
      degerKutu.appendChild(ayar ? Parca.kaydirici({ etiket: T("a.makro.seviye"), min: en, max: enCok, deger: a.deger, yazi: yuzde, degisince: koy })
        : makroSayi({ etiket: T("a.makro.adim"), min: en, max: enCok, deger: a.deger, yazi: yuzde, degisince: koy }));
    };
    var ilk = true;
    kutu.appendChild(makroSecim(SES_ISLEMLERI, a.islem, T("a.makro.neYapilsin"), function (v) {
      if (!ilk && v !== a.islem) a.deger = undefined; // işlem değişince değer o işlemin varsayılanına döner
      a.islem = v; if (!ilk) degerCiz();
    }));
    ilk = false;
    kutu.appendChild(degerKutu); degerCiz();
    return true;
  }
  if (t === "cikis") {
    // Bilgisayara bağlı çıkış aygıtları: işaretlenenler arasında sırayla geçilir; düğmede görünecek ad değiştirilebilir.
    // Kayıtlı olup şu an bağlı olmayan aygıt da listede kalır (işareti kaldırılmadıkça makrodan düşmez).
    var liste = el("div", { metin: "…" });
    kutu.appendChild(liste);
    makroSesListesiIste(function (m) {
      liste.textContent = "";
      var tum = (m.aygitlar || []).slice();
      (a.aygitlar || []).forEach(function (x) { if (!tum.some(function (y) { return y.id === x.id; })) tum.push({ id: x.id, ad: x.ad }); });
      var kayitli = {}; (a.aygitlar || []).forEach(function (x) { kayitli[x.id] = x.ad; });
      var secili = {};
      var guncelle = function () { a.aygitlar = tum.filter(function (x) { return secili[x.id]; }).map(function (x) { return { id: x.id, ad: secili[x.id].value.trim() || x.ad }; }); };
      if (!tum.length) { liste.appendChild(el("p", { sinif: "bilgi", metin: T("a.makro.sesCikisiBulunamadi") })); return; }
      tum.forEach(function (x) {
        var adAlan = Parca.alan({ etiket: T("a.makro.dugmedeGorunecekAd"), etiketGizli: true, enFazla: 40,
          deger: kayitli[x.id] != null ? kayitli[x.id] : x.ad.replace(/^Hoparlör \((.*)\)$/, "$1").slice(0, 40) }), ad = adAlan.girdi;
        if (kayitli[x.id] != null) secili[x.id] = ad;
        var isaret = Parca.onayKutusu({ yazi: x.ad, isaretli: kayitli[x.id] != null, degisince: function (acik) { if (acik) secili[x.id] = ad; else delete secili[x.id]; guncelle(); } });
        ad.oninput = function () { if (secili[x.id]) guncelle(); };
        liste.appendChild(el("div", { sinif: "cikis-satir" }, [isaret, adAlan]));
      });
    });
    return true;
  }
  if (t === "site") {
    kutu.appendChild(Parca.alan({ etiket: T("a.ayarMenusu.adres"), tur: "url", yerTutucu: "https://", deger: a.adres || "", degisince: function (v) { a.adres = v.trim(); } }));
    // Tarayıcı (aşama 4b): varsayılan ya da kurulu tarayıcılardan biri (Windows'un kaydından; sadece kimliği saklanır)
    if (typeof tarayicilariIste === "function" && baglanti.kimlik && baglanti.kimlik.yerel) {
      var tAlan = Parca.alan({ etiket: T("a.baglanti.tarayici"), secenekler: [["", T("a.makro.varsayilanTarayici")]].concat(a.tarayici ? [[a.tarayici, typeof tarayiciAdi === "function" ? tarayiciAdi(a.tarayici) : a.tarayici]] : []) }), tsec = tAlan.girdi;
      tsec.value = a.tarayici || "";
      tsec.onchange = function () { if (tsec.value) a.tarayici = tsec.value; else delete a.tarayici; };
      kutu.appendChild(tAlan);
      tarayicilariIste(function (l) {
        l.forEach(function (x) { if (x.id !== a.tarayici) tsec.appendChild(el("option", { value: x.id, metin: x.ad })); });
        tsec.value = a.tarayici || "";
      });
    }
    return true;
  }
  if (t === "metin") {
    kutu.appendChild(Parca.alan({ etiket: T("a.makro.yazilacakMetin"), etiketGizli: true, tur: "cokSatir", satir: 4, enFazla: 2000, deger: a.metin || "", degisince: function (v) { a.metin = v; } }));
    return true;
  }
  if (t === "fareTekerlek") { fareTekerlekAlanlari(a, kutu, "yukari"); return true; }
  if (t === "sesCal") { sesCalAlanlari(a, kutu, degisti); return true; }
  if (t === "bekle") {
    var sureler = [100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000, 30000], ms = +a.ms || 1000;
    if (sureler.indexOf(ms) < 0) { sureler.push(ms); sureler.sort(function (x, y) { return x - y; }); } // elle yazılmış eski süre kaybolmasın
    a.ms = ms;
    kutu.appendChild(Parca.alan({ etiket: T("a.ayarMenusu.sure"), secenekler: sureler.map(function (v) { return [v, makroBekleYazi(v)]; }), deger: ms, degisince: function (v) { a.ms = +v; } }));
    return true;
  }
  return false; // sesDurdur ve tanınmayan işlem: ayar yok
}

function makroDuzenle(asil, yeni, sonra) {
  var m = JSON.parse(JSON.stringify(asil));
  m.adimlar = Array.isArray(m.adimlar) ? m.adimlar : [];
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: m.ad || "", enFazla: 40, yerTutucu: T("a.makro.ornekNotDefteriKaydet") }), ad = adAlan.girdi;
  // "Sadece şu program öndeyken çalışsın" (sunucu uygular; program dosya adıyla: photoshop.exe)
  m.sadeceProgram = m.sadeceProgram || "";
  var spYazi = el("b", { metin: m.sadeceProgram || T("a.makro.herProgramda") });
  var spKaldir = Parca.dugme({ yazi: T("a.ayarMenusu.kaldir"), simge: "kapat", sadeceSimge: true, tur: "kucuk", sinif: m.sadeceProgram ? null : "gizli", tikla: function () {
    m.sadeceProgram = ""; spYazi.textContent = T("a.makro.herProgramda"); spKaldir.classList.add("gizli");
  } });
  var spAlan = typeof programSec === "function" ? el("div", { sinif: "alan" }, [el("span", { metin: T("a.makro.sadeceSuProgramOndeyken") }),
    el("div", { sinif: "satir secme-sira ortali" }, [spYazi,
      Parca.dugme({ yazi: T("a.ayarMenusu.sec"), tur: "kucuk", tikla: function () {
        var koy = function (s) { m.sadeceProgram = s.exe; spYazi.textContent = s.exe; spKaldir.classList.remove("gizli"); };
        if (makroYerel()) programSec(T("a.makro.sadeceSuProgramOndeyken2"), false, koy); else kayitliProgramSec(koy);
      } }), spKaldir])]) : null;
  // Soldaki kutular: işlem listesinden, gruplu (elle ikinci liste yok)
  var gruplar = [];
  Object.keys(MAKRO_ISLEMLER).filter(makroIslemGorunur).forEach(function (t) {
    var x = MAKRO_ISLEMLER[t], g = gruplar.filter(function (y) { return y.ad === x.kat; })[0];
    if (!g) { g = { ad: x.kat, ogeler: [] }; gruplar.push(g); }
    g.ogeler.push({ id: t, ad: x.ad, simge: x.simge });
  });
  var dizici = Parca.adimDizici({ gruplar: gruplar, ogeler: m.adimlar, enFazla: MAKRO_EN_COK_ADIM, etiket: T("a.makro.makronunIslemleri"),
    doluYazi: T("a.makro.enFazlaIslem", { sayi: MAKRO_EN_COK_ADIM }), bosYazi: T("a.makro.henuzIslemYok"),
    yeni: makroYeniAdim, kopya: function (a) { return JSON.parse(JSON.stringify(a)); }, yaz: makroKutuYazi,
    ayar: function (a, yenile) { var k = el("div"); return makroAdimAlanlari(a, k, yenile) ? k : null; },
    degisince: function (l) { m.adimlar = l; } });
  return Parca.pencere({ baslik: yeni ? T("a.dugmePaneli.yeniMakro") : T("a.dugmePaneli.makroyuDuzenle"), sinif: "p-makro-pencere", disariKapat: false, kirliSor: true, carpi: true, odak: ad,
    icerik: [el("div", { sinif: "p-makro-ust" }, [adAlan, spAlan]), dizici],
    dugmeler: [
      yeni ? null : { yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", sinif: "p-makro-sil", kapatma: false, tikla: function (kapat) {
        makroSil([asil.id], kapat);
      } },
      { yazi: T("a.ayarMenusu.vazgec") },
      { yazi: T("a.ayarMenusu.kaydet"), tur: "ana", kapatma: false, tikla: function (kapat) {
        m.ad = ad.value.trim().slice(0, 40);
        if (!m.ad) return adAlan.uyar(T("a.makro.makroyaBirAdVer"));
        if (!m.adimlar.length) return toast(T("a.makro.enAzBirIslem"));
        for (var i = 0; i < m.adimlar.length; i++) {
          var e = makroAdimEksik(m.adimlar[i]);
          if (e) { dizici.sec(i); return toast(T("a.makro.islemHata", { no: i + 1, hata: e })); }
        }
        var liste = MAKROLAR.slice(), j = liste.map(function (x) { return x.id; }).indexOf(m.id);
        if (j >= 0) liste[j] = m; else liste.push(m);
        makrolariGonder(liste, function (hata) {
          if (hata) return;
          MAKROLAR = liste;
          // Bu makronun düğmelerinin yazısı eski adıyla aynıysa yeni adı alır
          var degisti = false;
          V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (d) { if ((d.gorev || {}).tur === "makro" && d.gorev.hedef === m.id && d.yazi === asil.ad && asil.ad !== m.ad) { d.yazi = m.ad; degisti = true; } }); });
          if (degisti) kaydet();
          kapat(); makroYenidenCiz(); if (aktifBolum === "duzen") dzCiz();
          kaydedildi(yeni ? T("a.makro.makroEklendi") : T("a.makro.makroKaydedildi"));
          if (sonra) sonra(m);
        });
      } }] });
}

// ---- Ses efekti (makro işlemi "sesCal") ----
// Dosya sadece bilgisayarda seçilir: yongastream penceresinde seçme penceresi (masaustu/onyukle.cjs, sadece ses dosyaları),
// bilgisayarın tarayıcısında yol elle yazılır. Telefon makro tanımı yazamaz (sunucu reddeder), sadece düğmeye basar.
function sesCalAlanlari(taslak, kutu, degisti) {
  degisti = degisti || function () {};
  taslak.ses = taslak.ses != null ? taslak.ses : 100;
  var yolAlan = Parca.alan({ etiket: T("a.makro.sesDosyasi"), yerTutucu: T("a.makro.sesDosyasiOrnek"), deger: taslak.yol || "" }), yol = yolAlan.girdi;
  yol.oninput = function () { taslak.yol = yolTemizle(yol.value); };
  if (!makroYerel()) yol.readOnly = true; // ses dosyası sadece bilgisayardan seçilir
  kutu.appendChild(yolAlan);
  var masa = window.yongaMasaustu;
  // Yonga Kütüphanesi (yonga-kutuphanesi.js): bilgisayarda kütüphanedeki sesin yolu
  var kutSec = makroYerel() ? Parca.dugme({ yazi: T("a.parcalar.kutuphanedenSec"), simge: "klasor", sinif: "p-kut-dugme", tikla: function () {
    kutuphaneSesSec(function (y) { yol.value = y; taslak.yol = y; degisti(); });
  } }) : null;
  if ((masa && typeof masa.dosyaSec === "function") || kutSec) {
    kutu.appendChild(el("div", { sinif: "satir secme-sira" }, [
      masa && typeof masa.dosyaSec === "function" ? Parca.dugme({ yazi: T("a.makro.sesDosyasiSec"), simge: "nota", tikla: function () {
        masa.dosyaSec(false, "ses").then(function (y) { if (y) { yol.value = y; taslak.yol = y; degisti(); } }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
      } }) : null, kutSec]));
  }
  kutu.appendChild(Parca.kaydirici({ etiket: T("a.makro.sesDuzeyi"), min: 0, max: 100, deger: taslak.ses, yazi: function (v) { return "%" + v; }, degisince: function (v) { taslak.ses = v; degisti(); } }));
}
// "+ Ses efekti": dosya seçilince adı dosyadan gelen tek işlemli makro penceresi açılır
function yeniSesEfekti() {
  var masa = window.yongaMasaustu;
  var ac = function (y) {
    var ad = y ? dosyaAdi(y).replace(/\.[^.]+$/, "").slice(0, 40) : "";
    makroDuzenle({ id: yeniId(), ad: ad, adimlar: y ? [{ tur: "sesCal", yol: y, ses: 100 }] : [] }, true);
  };
  if (!masa || typeof masa.dosyaSec !== "function") return ac("");
  masa.dosyaSec(false, "ses").then(function (y) { if (y) ac(y); }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
}
function sesEfektiDurdur() {
  return komutGonder("sesDurdur", {}, T("a.makro.sesEfektiDurduruldu")).catch(function () {});
}
// ---- Kayıtlı programlardan seç (Sahip telefon): Başlat listesi + program bağlamaları; sunucu makro.js makroProgramListesi ----
var makroProgBekleyen = [];
baglanti.on("makroProgramListesi", function (m) { var l = makroProgBekleyen; makroProgBekleyen = []; l.forEach(function (b) { b(m.liste || []); }); });
function kayitliProgramSec(sonra) {
  var liste = el("div", { sinif: "prog-liste", metin: "…" });
  var perde = Parca.pencere({ baslik: T("a.makro.kayitliProgramlar"), icerik: [liste], dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }] });
  makroProgBekleyen.push(function (l) {
    liste.textContent = "";
    if (!l.length) return liste.appendChild(Parca.bos({ simge: "klasor", baslik: T("a.makro.kayitliProgramYok") }));
    l.forEach(function (p) {
      liste.appendChild(Parca.satir({ simge: "klasor", ad: p.ad, alt: p.exe, tikla: function () { perde.kapat(); sonra(p); } }));
    });
  });
  if (makroProgBekleyen.length === 1 && !baglanti.gonder({ tip: "makroProgramListesi" })) { makroProgBekleyen = []; perde.kapat(); toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}
