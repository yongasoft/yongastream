// yongastream · ekranlar.js · Ekranlar bölümü (mola, başlıyor, sosyal bant…)
"use strict";
// =====================================================================
// 8) EKRAN AYARLARI
//    Ekranlar kullanıcıya ait bir listedir: istediği kadar ekran ekler (geri sayımlı ya da sayaçsız).
//    Sosyal bant da serbest bir hesap listesidir (platform + kullanıcı adı + renk + kendi simgesi).
// =====================================================================
var PLATFORMLAR = {
  kick: { ad: T("a.ekranlar.kick"), renk: Parca.palet.renk("fistiki"), davet: T("a.ekranlar.takipEt") },
  youtube: { ad: T("a.ekranlar.youtube"), renk: "#FF0033", davet: T("a.ekranlar.aboneOl") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  instagram: { ad: T("a.ekranlar.instagram"), renk: "#E1306C", davet: T("a.ekranlar.takipEt") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  twitch: { ad: T("a.ekranlar.twitch"), renk: "#9146FF", davet: T("a.ekranlar.takipEt") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  tiktok: { ad: T("a.ekranlar.tiktok"), renk: "#25F4EE", davet: T("a.ekranlar.takipEt") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  x: { ad: "X", renk: "#d9dde0", davet: T("a.ekranlar.takipEt") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  discord: { ad: T("a.ekranlar.discord"), renk: "#5865F2", davet: T("a.ekranlar.sunucuyaKatil") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  facebook: { ad: T("a.ekranlar.facebook"), renk: "#1877F2", davet: T("a.ekranlar.takipEt") }, // tasarim-istisna: veri (kullanıcının seçtiği/seçebileceği renk)
  diger: { ad: T("a.ekranlar.web"), renk: Parca.palet.renk("kursun"), davet: T("a.ekranlar.ziyaretEt") }
};
var PLATFORM_ADI = { kick: T("a.ekranlar.kick2"), youtube: "YouTube", instagram: T("a.ekranlar.instagram2"), twitch: T("a.ekranlar.twitch2"), tiktok: "TikTok", x: T("a.ekranlar.xTwitter"), discord: T("a.ekranlar.discord2"), facebook: T("a.ekranlar.facebook2"), diger: T("a.ekranlar.diger") };

function ekranGoc(e) {
  if (!e.liste) {
    e.liste = [
      { id: "basliyor", ad: T("a.baglanti.basliyor"), tip: "sayacli", etiket: T("a.ekranlar.yayinBasliyor"), baslik: (e.basliyor || {}).baslik || T("a.ekranlar.yayinBirazdanBasliyor"), alt: T("a.ekranlar.birazdanBasliyoruz"), dk: (e.basliyor || {}).dk || 5, ses: true, arkaplan: "" },
      { id: "mola", ad: T("a.baglanti.mola"), tip: "sayacli", etiket: T("a.ekranlar.mola"), baslik: (e.mola || {}).baslik || T("a.ekranlar.kisaBirMolaVeriyorum"), alt: T("a.ekranlar.birazdanBuradayim"), dk: (e.mola || {}).dk || 2, ses: true, arkaplan: "" },
      { id: "ara", ad: T("a.ekranlar.kisaAra"), tip: "sayacsiz", etiket: T("a.ekranlar.kisaAra2"), baslik: (e.ara || {}).baslik || T("a.ekranlar.sahneGeciliyor"), alt: T("a.ekranlar.hemenDonuyoruz"), dk: 0, ses: false, arkaplan: "" }
    ];
    delete e.basliyor; delete e.mola; delete e.ara;
  }
  var b = e.bant || {};
  if (!b.hesaplar) {
    b.hesaplar = [];
    ["kick", "instagram", "youtube", "twitch"].forEach(function (k) {
      if (b[k]) b.hesaplar.push({ id: yeniId(), platform: k, ad: PLATFORMLAR[k].ad, hesap: b[k], davet: PLATFORMLAR[k].davet, renk: PLATFORMLAR[k].renk, resim: "" });
      delete b[k];
    });
    b.sure = b.sure || 7; b.ara = b.ara || 45; b.konum = b.konum || "sol-alt";
  }
  e.bant = b;
  // Kesme işareti ("Burayı kes" düğmesi basılıyken OBS'te görünen katman)
  if (!e.kes) e.kes = { yazi: T("a.ekranlar.burayiKes"), renk: Parca.palet.renk("kes-pembesi"), saydam: 72 };
  // Kayan bant (şeridin üstünden akan yazı). "acik" paneldeki düğmeyle değişir.
  if (!e.kayan) e.kayan = { yazi: "", hiz: 2, boyut: "orta", yer: "alt", renk: Parca.palet.renk("is"), acik: false };
  if (e.kayan.kapanSure == null) e.kayan.kapanSure = 0; // saniye; 0 = kendiliğinden kapanmaz
  return e;
}
ekranGoc(V.ekranlar);

// Kayan bandı ya da sosyal bandı (tur: "kayan" | "bant") açar/kapatır: durum ortak ayarlarda durur (bütün cihazlar ve OBS'teki bant
// aynı şeyi görür). Açılırken sunucu bandı o anki sahnede görünür ve en üstte yapar; sahnede yoksa ekler (Z6 Not 29).
// Sosyal bant açıkken ayarlanan aralıkla kendiliğinden döner (kayan banttaki "yayında" anahtarıyla aynı yol).
function kayanAcKapat(acik) { return bantAcKapat("kayan", acik); }
function bantAcKapat(tur, acik) {
  var k = V.ekranlar[tur];
  if (acik && tur === "kayan" && !String(k.yazi || "").trim()) { toast(T("a.ekranlar.onceEkranlarKayanBant")); return Promise.resolve(); }
  k.acik = !!acik; if (taslak && taslak[tur]) taslak[tur].acik = k.acik;
  kaydet(); deckCiz();
  if (tur === "bant") { if (k.acik) return sosyalBantGoster(); toast(T("a.ekranlar.sosyalBantKapandi")); return Promise.resolve(); }
  var sn = k.acik ? (+k.kapanSure || 0) : 0, sonra = sn ? " · " + T("a.ekranlar.sonraKapanir", { sure: sn < 60 ? T("a.ortak.sn", { sayi: sn }) : T("a.ortak.dk", { sayi: sn / 60 }) }) : "";
  return komutGonder("kayanBant", { acik: k.acik, sure: sn }, k.acik ? T("a.ekranlar.kayanBantAcildi") : T("a.ekranlar.kayanBantKapandi")).then(function (s) {
    toast(!k.acik ? T("a.ekranlar.kayanBantKapandi") : s.eklendi ? T("a.ekranlar.kayanBantEklendi", { sahne: s.sahne }) : T("a.ekranlar.kayanBantAcildi") + sonra);
  }, function () {});
}
// Sosyal bandı şimdi bir tur gösterir (paneldeki düğme ve "yayında" anahtarı); sunucu bandı OBS'te görünür ve en üstte yapar
function sosyalBantGoster() {
  return komutGonder("bantGoster", {}, T("a.ayarMenusu.sosyalBantGosterildi")).then(function (s) {
    toast(s.bantDurum === "eklendi" ? T("a.ayarMenusu.sosyalBantEklendi", { sahne: s.sahne })
      : s.bantDurum === "yok" ? T("a.ayarMenusu.sosyalBantBuSahneye") : T("a.ayarMenusu.sosyalBantSimdiGorunuyor"));
  }, function () {});
}

var aktifEkran = V.ekranlar.liste[0].id, taslak = null, ekranDegisti = false, temaOnizlemeId = "";
// Tema rengi taslakta bu bölümden değiştirildi mi (I11). Değiştirilmediyse taslağın rengi hep ortak ayardaki renk olur:
// taslak açıkken renk Ayarlar'dan ya da başka cihazdan değişirse, Kaydet eski rengi geri yazmasın.
var taslakRenkDegisti = false;
function taslakTemaRenginiEsitle() {
  if (!taslak || !taslak.genel || taslakRenkDegisti || !V.ekranlar || !V.ekranlar.genel) return;
  taslak.genel.renk = V.ekranlar.genel.renk; taslak.genel.renkSecildi = V.ekranlar.genel.renkSecildi;
}
var obsSilinecekEkranlar = []; // silinen ekranların OBS kaynakları da Kaydet'te silinir
function ekranSekmeleri() {
  var k = $("ekranSecici"); k.innerHTML = "";
  var sira = taslak.liste.map(function (e) { return [e.id, Dil.hazir(e.ad)]; }).concat([["kes", T("a.ekranlar.kesmeIsareti")], ["kayan", T("a.ayarMenusu.kayanBant")], ["bant", T("a.ekranlar.sosyalBant")], ["genel", T("a.ekranlar.temaVeLogo")]]);
  sira.forEach(function (x) {
    var b = el("button", { type: "button", sinif: x[0] === aktifEkran ? "secili" : "", metin: x[1], "data-ekran": x[0], onclick: function () { if (sekmeSurukDurum.oldu) { sekmeSurukDurum.oldu = false; return; } ekranAc(x[0]); } }); // parca-istisna: sekme şeridi (uzun basınca sürüklenir)
    if (x[0] !== "bant" && x[0] !== "genel" && x[0] !== "kes" && x[0] !== "kayan") sekmeSuruklenebilir(b, x[0]);
    k.appendChild(b);
  });
  // Şeridin yanında yazılı "Yeni ekran" (şerit kaysa da görünür kalır)
  if (!$("ekranYeni")) { var yeniD = Parca.dugme({ yazi: T("a.ekranlar.yeniEkran"), simge: "ekran", ekleme: true, tikla: ekranEkle }); yeniD.id = "ekranYeni"; k.after(yeniD); }
  var s = k.querySelector(".secili"); if (s && s.scrollIntoView) s.scrollIntoView({ block: "nearest", inline: "nearest" });
  return sira.map(function (x) { return x[0]; });
}
// Ekran sekmesine uzun basınca sürükleyip sırası değiştirilir
var sekmeSurukDurum = { oldu: false };
function sekmeSuruklenebilir(b, id) {
  var z = null, aktif = false, sx = 0, sy = 0, hedef = null;
  b.addEventListener("pointerdown", function (e) {
    sx = e.clientX; sy = e.clientY; clearTimeout(z);
    z = setTimeout(function () { aktif = true; sekmeSurukDurum.oldu = true; b.classList.add("sekme-tasiniyor"); titret(20); try { b.setPointerCapture(e.pointerId); } catch (x) {} }, 450);
  });
  b.addEventListener("pointermove", function (e) {
    if (!aktif) { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) clearTimeout(z); return; }
    e.preventDefault();
    yerlestir(b, { kaydir: "translateX(" + (e.clientX - sx) + "px)" });
    var h = document.elementsFromPoint(e.clientX, e.clientY).filter(function (x) { return x !== b && x.dataset && x.dataset.ekran && x.dataset.ekran !== "bant" && x.dataset.ekran !== "genel" && x.dataset.ekran !== "kes" && x.dataset.ekran !== "kayan"; })[0] || null;
    if (hedef && hedef !== h) hedef.classList.remove("sekme-hedef");
    hedef = h; if (h) h.classList.add("sekme-hedef");
  });
  function bitir(birak) {
    clearTimeout(z); if (!aktif) return; aktif = false;
    setTimeout(function () { sekmeSurukDurum.oldu = false; }, 60);
    if (birak && hedef) {
      var l = taslak.liste, i = l.map(function (x) { return x.id; }).indexOf(id), j = l.map(function (x) { return x.id; }).indexOf(hedef.dataset.ekran);
      var e = l.splice(i, 1)[0]; l.splice(j, 0, e); ekranDegisti = true; durumYaz(); toast(T("a.ekranlar.siraDegistiKaydetmeyiUnutma"));
    }
    ekranSekmeleri();
  }
  b.addEventListener("pointerup", function () { bitir(true); });
  b.addEventListener("pointercancel", function () { bitir(false); });
  b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}
function ekranEkle() {
  adSor(T("a.ekranlar.yeniEkran"), T("a.ekranlar.ornekTesekkurlerYemekArasi"), T("a.ekranlar.yeniEkran"), ekranEkleAdli, 24);
}
function ekranEkleAdli(ad) {
  var e = { id: yeniId(), ad: ad, tip: "sayacli", etiket: ad.toLocaleUpperCase(Dil.aktif()), baslik: ad, alt: T("a.ekranlar.birazdanBuradayim"), dk: 5, ses: true, arkaplan: "" };
  taslak.liste.push(e); ekranDegisti = true; ekranAc(e.id);
}
// Parmakla sola/sağa kaydırınca ekran sekmeleri arasında geçilir
(function () {
  var sx = null, sy = 0, st = 0, b = $("bolum-ekran");
  b.addEventListener("touchstart", function (e) {
    if (e.touches.length > 1 || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.closest(".segment")) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  b.addEventListener("touchend", function (e) {
    if (sx == null) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - st > 700) return;
    var sira = taslak.liste.map(function (x) { return x.id; }).concat(["kes", "kayan", "bant", "genel"]), i = sira.indexOf(aktifEkran) + (dx < 0 ? 1 : -1);
    if (i >= 0 && i < sira.length) { ekranAc(sira[i]); var f = $("ekranForm"); f.classList.remove("kay-ileri", "kay-geri"); void f.offsetWidth; f.classList.add(dx < 0 ? "kay-ileri" : "kay-geri"); }
  });
})();

function ekranAc(ad) {
  if (!taslak) taslak = JSON.parse(JSON.stringify(V.ekranlar));
  var sira = taslak.liste.map(function (e) { return e.id; }).concat(["kes", "kayan", "bant", "genel"]);
  if (sira.indexOf(ad) < 0) ad = sira[0];
  if (ad !== aktifEkran) { $("bolum-ekran").scrollTop = 0; document.querySelector("#bolum-ekran > .ekran-izgara").scrollTop = 0; }
  aktifEkran = ad; ekranSekmeleri();
  var f = $("ekranForm"); f.innerHTML = "";
  var t = taslak, degis = function () { ekranDegisti = true; durumYaz(); onizlemeGuncelle(); };

  function metinAlani(etiket, nesne, anahtar, ipucu, sonra) {
    // Programın koyduğu ve değiştirilmemiş yazı seçili dilde görünür (Z3-43d: İngilizcede "Başlıyor" kalıyordu)
    return Parca.alan({ etiket: etiket, deger: Dil.hazir(nesne[anahtar] || ""), yerTutucu: ipucu || null, degisince: function (v) { nesne[anahtar] = v; degis(); if (sonra) sonra(); } });
  }
  function secimAlani(etiket, nesne, anahtar, liste, sonra) {
    return Parca.alan({ etiket: etiket, secenekler: liste, deger: nesne[anahtar], degisince: function (v) { nesne[anahtar] = isNaN(+v) ? v : +v; degis(); if (sonra) sonra(); } });
  }
  // Tek palet; hazir === TEMA_RENKLERI (tema rengi) ise nötrler (ak/kara) yok
  function renkAlani(etiket, hazir, nesne, anahtar, sonra) {
    return el("div", { sinif: "alan" }, [el("span", { metin: etiket }), Parca.renkSecici({ notr: hazir !== TEMA_RENKLERI, deger: nesne[anahtar], etiket: etiket,
      degisince: function (c) { nesne[anahtar] = c; if (sonra) sonra(); degis(); } })]);
  }
  function resimAlani(etiket, nesne, anahtar, tur) {
    // Seçilen resim ortak resim düzenleme penceresinde kırpılır (O12): arka plan 16:9 (en fazla 1920 px JPEG), logo serbest oran (800 px PNG)
    var arka = tur === "arkaplan";
    var r = Parca.resimSecici({ etiket: etiket, resim: nesne[anahtar + "Onizleme"] || "", oran: arka ? 16 / 9 : 1, yazi: T("a.duzenleyici.resimSec"),
      bilgi: nesne[anahtar] ? nesne[anahtar] : (arka ? T("a.ekranlar.enIyisi19201080") : T("a.ekranlar.seffafPngOnerilirYaklasik")),
      secince: function (fl) {
        var seffaf = /png|webp|svg|gif/.test(fl.type);
        resimAyarla(fl, arka ? { baslik: T("a.ekranlar.arkaPlaniAyarla"), oran: 16 / 9, oranlar: null, enFazla: 1920, tur: "image/jpeg", kalite: 0.82, enBuyukMB: 15 }
          : { baslik: T("a.ekranlar.logoyuAyarla"), oran: null, oranlar: [[null, T("a.ayarPanelleri.kendiOrani")], [3, "3:1"], [1, T("a.ayarPanelleri.kare")]], enFazla: 800, enBuyukMB: 15 }, function (u, b) {
          nesne[anahtar + "Onizleme"] = u; nesne[anahtar] = fl.name; r.goster(u); degis();
          var m = b.en + "×" + b.boy;
          r.bilgiYaz(arka || seffaf ? m + " ✓" : m + T("a.ekranlar.buFormatSeffafDegil"), !arka && !seffaf);
          kayitEkle("bilgi", "Resim seçildi: " + fl.name, Math.round(fl.size / 1024) + " KB (gerçek sürümde bilgisayara yüklenir)");
        });
      },
      kaldir: function () { nesne[anahtar] = ""; nesne[anahtar + "Onizleme"] = ""; r.goster(""); r.bilgiYaz(T("a.ekranlar.resimYok")); degis(); } });
    return r;
  }
  var kart = Parca.kart({}), kartlar = [kart], siraSatiri = null;

  var e = t.liste.filter(function (x) { return x.id === ad; })[0];
  if (e) {
    kart.appendChild(el("h2", { metin: T("a.ekranlar.ekraniBaslik", { ad: Dil.hazir(e.ad) }) }));
    kart.appendChild(el("div", { sinif: "ikili" }, [
      metinAlani(T("a.ekranlar.sekmeAdi"), e, "ad", "", function () { ekranSekmeleri(); }),
      secimAlani(T("a.ayarMenusu.turu"), e, "tip", [["sayacli", T("a.ekranlar.geriSayimli")], ["sayacsiz", T("a.ekranlar.sayacsiz")]], function () { ekranAc(e.id); })]));
    kart.appendChild(metinAlani(T("a.ekranlar.usttekiEtiket"), e, "etiket", T("a.ekranlar.ornMola")));
    kart.appendChild(metinAlani(T("a.ekranGorunus.baslik"), e, "baslik"));
    kart.appendChild(metinAlani(T("a.ekranlar.altYazi"), e, "alt", T("a.ekranlar.ornBirazdanBuradayim")));
    if (e.tip === "sayacli") {
      var sayimKart = Parca.kart({ baslik: T("a.ayarPanelleri.geriSayim") }); kartlar.push(sayimKart);
      sayimKart.appendChild(secimAlani(T("a.ayarMenusu.sure"), e, "dk", [1, 2, 3, 5, 10, 15, 20, 30, 45, 60].map(function (v) { return [v, T("a.ortak.dakika", { sayi: v })]; })));
      e.zil = e.zil || { tur: "ikiTon" };
      var zilSec = Parca.alan({ etiket: T("a.ayarMenusu.ses"), secenekler: [["ikiTon", T("a.ekranlar.ikiTonVarsayilan")], ["tekBip", T("a.ekranlar.tekBip")], ["ucTon", T("a.ekranlar.ucTon")], ["gong", T("a.ekranlar.gong")], ["ozel", T("a.ekranlar.kendiSesim")]], deger: e.zil.tur });
      var zilAd = el("p", { sinif: "bilgi" });
      var yukle = Parca.dosyaDugme({ yazi: T("a.ekranlar.sesYukle"), simge: "yukle", sadeceSimge: true, kabul: "audio/*", kutuphane: "ses", secince: function (fl) {
        if (!/^audio\//.test(fl.type)) return toast(T("a.ekranlar.sadeceSesDosyasiMp3"));
        if (fl.size > 1024 * 1024) return toast(T("a.ekranlar.sesEnFazla1"));
        var r = new FileReader(); r.onload = function () { e.zil = { tur: "ozel", ad: fl.name, veri: r.result }; zilSec.girdi.value = "ozel"; zilGoster(); degis(); sesCal(e.zil); toast(T("a.ekranlar.sesinYuklendiVeSecildi")); };
        r.readAsDataURL(fl);
      } });
      var zilAc = Parca.anahtar({ yazi: T("a.ekranlar.sureBitinceSesCal"), acik: e.ses !== false, degisince: function (acik) { e.ses = acik; zilGoster(); degis(); } });
      function zilGoster() {
        zilKutu.classList.toggle("gizli", !zilAc.girdi.checked);
        zilAd.textContent = zilSec.girdi.value === "ozel" ? (e.zil.ad || T("a.ekranlar.henuzSesYuklenmedi")) : (e.zil.veri ? T("a.ekranlar.yukluSes", { ad: e.zil.ad || T("a.ekranlar.kendiSesin") }) : T("a.ekranlar.mp3WavVeyaOgg"));
      }
      zilSec.girdi.addEventListener("change", function () { var v = zilSec.girdi.value; e.zil = v === "ozel" && e.zil.veri ? e.zil : { tur: v, ad: e.zil.ad, veri: e.zil.veri }; e.zil.tur = v; zilGoster(); degis(); if (v !== "ozel") sesCal(e.zil); });
      var dene = Parca.dugme({ simge: "oynat", yazi: T("a.ekranlar.sesiDene"), sadeceSimge: true, tikla: function () { sesCal(e.zil); } });
      var zilKutu = el("div", {}, [zilSec, el("div", { sinif: "satir" }, [dene, yukle]), zilAd]);
      sayimKart.appendChild(zilAc); sayimKart.appendChild(zilKutu); zilGoster();
    }
    var arkaKart = Parca.kart({ baslik: T("a.duzenleyici.arkaPlan") }); kartlar.push(arkaKart);
    arkaKart.appendChild(resimAlani(null, e, "arkaplan", "arkaplan"));
    var i = t.liste.indexOf(e), sonEkran = t.liste.length < 2;
    var sirala = function (y) { t.liste.splice(i, 1); t.liste.splice(i + y, 0, e); degis(); ekranAc(e.id); };
    var siraSatiri = el("div", { sinif: "satir ust-bosluk" }, [
      Parca.dugme({ yazi: T("a.ayarPanelleri.solaAl"), simge: "geri", sadeceSimge: true, devreDisi: i === 0, tikla: function () { sirala(-1); } }),
      Parca.dugme({ yazi: T("a.ayarPanelleri.sagaAl"), simge: "ileri", sadeceSimge: true, devreDisi: i === t.liste.length - 1, tikla: function () { sirala(1); } }),
      Parca.dugme({ yazi: T("a.ekranlar.buEkraniSil"), simge: "cop", tur: "tehlike", devreDisi: sonEkran, ipucu: sonEkran ? T("a.ekranlar.enAzBirEkran") : null, tikla: function () {
        var sil = function (obsten) { t.liste.splice(t.liste.indexOf(e), 1); if (obsten) obsSilinecekEkranlar.push(e.ad); degis(); ekranAc(t.liste[0].id); };
        var obsteVar = tanimYazar() && OBS && Object.keys(OBS.sahneIcerik || {}).some(function (u) { return OBS.sahneIcerik[u].some(function (i) { return i.ad === "yongastream · " + e.ad; }); });
        var sadeceBurada = function () { sil(false); }; sadeceBurada.yazi = T("a.ekranlar.sadeceBuradaSil");
        if (obsteVar) onayIste(T("a.ekranlar.ekraniSil"), T("a.ekranlar.ekranSilObsMetin", { ad: Dil.hazir(e.ad) }), T("a.ekranlar.silObsTenDe"), function () { sil(true); }, false, sadeceBurada);
        else onayIste(T("a.ekranlar.ekraniSil"), T("a.ekranlar.ekranSilMetin", { ad: Dil.hazir(e.ad) }), T("a.ayarPanelleri.sil"), function () { sil(false); });
      } })]);
  } else if (ad === "kes") {
    var ks = t.kes;
    kart.appendChild(el("h2", { metin: T("a.ekranlar.kesmeIsareti") }));
    kart.appendChild(metinAlani(T("a.ayarMenusu.yazi"), ks, "yazi", T("a.ekranlar.burayiKes")));
    kart.appendChild(renkAlani(T("a.ayarMenusu.renk"), null, ks, "renk"));
    kart.appendChild(secimAlani(T("a.ekranlar.zemin"), ks, "saydam", [[100, T("a.ekranlar.tamKapaliGoruntuGorunmez")], [72, T("a.ekranlar.yariSaydam")], [40, T("a.ekranlar.hafif")], [0, T("a.ekranlar.sadeceCerceveVeYazi")]]));
  } else if (ad === "kayan") {
    var ky = t.kayan;
    kart.appendChild(el("h2", { metin: T("a.ayarMenusu.kayanBant") }));
    var kyAcik = Parca.anahtar({ yazi: T("a.ekranlar.bantSuAnYayinda"), acik: !!V.ekranlar.kayan.acik, degisince: function (acik, g) {
      if (ekranDegisti) { g.checked = !acik; return toast(T("a.ekranlar.onceKaydetVeObs")); }
      kayanAcKapat(acik).then(function () { g.checked = !!V.ekranlar.kayan.acik; });
    } });
    kart.appendChild(kyAcik);
    kart.appendChild(Parca.alan({ etiket: T("a.ayarMenusu.akanYazi"), tur: "cokSatir", satir: 3, enFazla: 500, deger: ky.yazi || "", yerTutucu: T("a.ekranlar.ornekHosGeldinizTakip"),
      degisince: function (v) { ky.yazi = v; degis(); } }));
    kart.appendChild(el("div", { sinif: "ikili" }, [
      secimAlani(T("a.ayarMenusu.hiz"), ky, "hiz", [[1, T("a.ayarMenusu.yavas")], [2, T("h.genel.orta")], [3, T("a.ayarMenusu.hizli")]]),
      secimAlani(T("h.genel.yaziBoyutu"), ky, "boyut", [["kucuk", T("a.ayarMenusu.kucuk")], ["orta", T("h.genel.orta")], ["buyuk", T("h.genel.buyuk")]])]));
    kart.appendChild(el("div", { sinif: "ikili" }, [
      secimAlani(T("a.ayarMenusu.yeri"), ky, "yer", [["alt", T("a.ayarMenusu.altta")], ["ust", T("a.ayarMenusu.ustte")]]),
      secimAlani(T("a.ayarMenusu.acildiktanSonra"), ky, "kapanSure", [[0, T("a.ayarMenusu.kapanmasinBenKapatirim")], [30, T("a.ortak.snSonra", { sayi: 30 })], [60, T("a.ortak.dkSonra", { sayi: 1 })], [120, T("a.ortak.dkSonra", { sayi: 2 })], [300, T("a.ortak.dkSonra", { sayi: 5 })], [600, T("a.ortak.dkSonra", { sayi: 10 })]])]));
    kart.appendChild(renkAlani(T("a.ayarMenusu.bantRengi"), null, ky, "renk"));
  } else if (ad === "bant") {
    var b = t.bant;
    kart.appendChild(el("h2", { metin: T("a.ekranlar.sosyalMedyaBandi") }));
    kart.appendChild(Parca.anahtar({ yazi: T("a.ekranlar.bantSuAnYayinda"), acik: V.ekranlar.bant.acik !== false, degisince: function (acik, g) {
      if (ekranDegisti) { g.checked = !acik; return toast(T("a.ekranlar.onceKaydetVeObs")); }
      bantAcKapat("bant", acik).then(function () { g.checked = V.ekranlar.bant.acik !== false; });
    } }));
    var hesapEkle = function () { hesapPaneli({ id: yeniId(), platform: "kick", ad: T("a.ekranlar.kick"), hesap: "", davet: T("a.ekranlar.takipEt"), renk: PLATFORMLAR.kick.renk, resim: "", yeni: true }, degis); };
    var hesapKart = Parca.kart({ baslik: T("a.ekranlar.hesaplar") }); kartlar.push(hesapKart);
    b.hesaplar.forEach(function (h, j) {
      var on = dugmeRengi(el("i", { sinif: "p-satir-on renkli" }), h.renk, [h.resim ? el("img", { src: h.resim, alt: "" }) : el("b", { metin: (h.ad || "?").slice(0, 2) })]);
      hesapKart.appendChild(Parca.satir({ on: on, ad: PLATFORM_ADI[h.platform] || h.ad, alt: "@" + h.hesap + " · " + h.davet, tikla: function () { hesapPaneli(h, degis); }, sag: [
        Parca.dugme({ yazi: T("a.ayarPanelleri.yukariAl"), simge: "yukari", sadeceSimge: true, tur: "kucuk", devreDisi: j === 0, tikla: function () { b.hesaplar.splice(j, 1); b.hesaplar.splice(j - 1, 0, h); degis(); ekranAc("bant"); } }),
        Parca.dugme({ yazi: T("a.ekranlar.asagiAl"), simge: "asagi", sadeceSimge: true, tur: "kucuk", devreDisi: j === b.hesaplar.length - 1, tikla: function () { b.hesaplar.splice(j, 1); b.hesaplar.splice(j + 1, 0, h); degis(); ekranAc("bant"); } }),
        Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { hesapPaneli(h, degis); } })] }));
    });
    if (!b.hesaplar.length) hesapKart.appendChild(Parca.bos({ simge: "kalp", baslik: T("a.ekranlar.henuzHesapYok"), dugme: { ekleme: true, yazi: T("a.ekranlar.hesapEkle"), tikla: hesapEkle } }));
    else hesapKart.appendChild(el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ekranlar.yeniHesap"), simge: "site", ekleme: true, tikla: hesapEkle })]));
    var gosterKart = Parca.kart({ baslik: T("a.ekranlar.gosterim") }); kartlar.push(gosterKart);
    gosterKart.appendChild(el("div", { sinif: "ikili" }, [
      secimAlani(T("a.ekranlar.herHesapEkranda"), b, "sure", [5, 7, 10, 15].map(function (v) { return [v, T("a.ortak.sn", { sayi: v })]; })),
      secimAlani(T("a.ekranlar.turlarArasi"), b, "ara", [30, 45, 60, 120, 300, 600].map(function (v) { return [v, T("a.ortak.sn", { sayi: v })]; }))]));
    gosterKart.appendChild(ekranKonumSecici(b.konum, function (v) { b.konum = v; degis(); }));
  } else {
    var g = t.genel;
    kart.appendChild(el("h2", { metin: T("a.ekranlar.temaVeLogoButun") }));
    kart.appendChild(renkAlani(T("a.ekranlar.temaRengiYayinEkranlari"), TEMA_RENKLERI, g, "renk", function () { g.renkSecildi = true; taslakRenkDegisti = true; }));
    kart.appendChild(resimAlani(T("a.ekranlar.logo"), g, "logo", "logo"));
    kart.appendChild(metinAlani(T("a.ekranlar.enAlttakiHatirlatmaYazisi"), g, "hatirlatma"));
  }
  if (GERCEK_MOD && ad !== "genel" && ad !== "kes" && ad !== "kayan") {
    var ekr = ad === "bant" ? { id: "bant", ad: T("a.ekranlar.sosyalBant") } : t.liste.filter(function (x) { return x.id === ad; })[0];
    if (ekr) kartlar.push(obsEkranKarti(ekr));
  }
  // Ayar kutuları çekmece (13.12 not 7a): başlığın sağındaki okla açılıp kapanır; açık/kapalı hâli ekran başına hatırlanır
  var kapali = kapaliBolumler();
  kartlar.forEach(function (k) {
    f.appendChild(k);
    var h = k.querySelector(":scope > h2"); if (!h) return;
    var anahtar = "ekran:" + ad + ":" + h.textContent;
    Parca.katla(k, { kapali: !!kapali[anahtar], degisince: function (acik) { bolumDurumKaydet(anahtar, acik); } });
  });
  if (siraSatiri) f.appendChild(siraSatiri); // sıra ve silme en altta (ekranın kendi işleri bittikten sonra)
  durumYaz(); onizlemeGuncelle();
}

// Bu ekranı OBS'e koyma: sahne seç → "OBS'e ekle" (tarayıcı kaynağı olarak eklenir). Elle eklemek isteyene adres.
function obsEkranKarti(ekr) {
  var url = "http://localhost:" + location.port + "/mevcut/" + (ekr.id === "bant" ? "sosyal_bant.html" : "mola_ekrani.html") + "?ekran=" + encodeURIComponent(ekr.id);
  // Adı benzeyen sahneyi öner (Mola ekranı → Mola sahnesi); sosyal bant için şu an yayındaki sahne
  var benzer = OBS && OBS.sahneler ? OBS.sahneler.filter(function (s) { return ekr.id !== "bant" && s.toLocaleLowerCase(Dil.aktif()).indexOf((ekr.ad || "").toLocaleLowerCase(Dil.aktif())) >= 0; })[0] : null;
  return obsEkleAlani({ kart: true, url: url, veri: { ekranId: ekr.id }, ad: ekr.ad, kayit: "Ekran OBS'e eklendi: " + ekr.ad, oneri: benzer });
}
// Gönderme kutusunda tür + kimlik (sunucu/obs-esitle.js istenenler ile aynı): ekranKaynakEkle'ye giden kimlikten
function obsKutuTuru(v) {
  v = v || {};
  if (v.ekranId) return v.ekranId === "bant" ? ["bant", "bant"] : ["ekran", v.ekranId];
  if (v.sayacId) return ["sayac", v.sayacId];
  if (v.listeId) return ["liste", v.listeId];
  if (v.bantId) return ["bilgiBandi", v.bantId];
  if (v.cubukId) return ["ilerleme", v.cubukId];
  if (v.uyariId) return ["uyari", v.uyariId];
  return null;
}
// Bir yayın ekranını OBS'e koyma alanı (Ekranlar, sayaç, yayın listesi, bilgi bandı, ilerleme çubuğu: hepsi aynı).
// Sunucu tarayıcı kaynağını tam tuval ve saydam ekler; aynısı varsa adresini günceller.
//   o: { url, veri (ekranKaynakEkle'ye giden kimlik: ekranId / sayacId / listeId / bantId…), ad (kaynağın adı), kayit (kayıt yazısı),
//        oneri (önerilen sahnenin adı; yoksa yayındaki), kart (true: Parca.kart; yoksa formun içinde alan) }
function obsEkleAlani(o) {
  var kutu = o.kart ? Parca.kart({ baslik: T("a.ekranlar.obsTe") }) : el("div", { sinif: "alan" }, [el("span", { metin: T("a.ekranlar.obsTe") })]);
  if (!OBS || !OBS.sahneler || !OBS.sahneler.length) {
    kutu.appendChild(Parca.durum({ bicim: "satir", konu: "obs", baslik: T("a.ekranlar.obsBagliDegil"), deniyor: baglantiDurum !== "bagli", dugme: obsBosDugme() }));
  } else if (tanimYazar()) { // OBS'e kaynak eklemek tanım yazmadır: bilgisayar ya da Sahip (sunucu da reddeder; komutlar.js OBS_TANIM_KOMUTLARI)
    var oneri = o.oneri && OBS.sahneKimlik[o.oneri] ? o.oneri : OBS.program;
    var sec = Parca.alan({ etiket: T("a.ekranlar.hangiSahneye"), secenekler: OBS.sahneler.map(function (s) { return [OBS.sahneKimlik[s], s]; }), deger: oneri && OBS.sahneKimlik[oneri] ? OBS.sahneKimlik[oneri] : null });
    var ekle = Parca.dugme({ yazi: T("a.ekranlar.obsEEkle"), simge: "katman", ekleme: true, tikla: function () {
      ekle.disabled = true;
      komutGonder("ekranKaynakEkle", Object.assign({ ad: o.ad, sahneUuid: sec.girdi.value }, o.veri), o.kayit).then(function (s) {
        toast(s.yeni ? T("a.ekranlar.sahneyeEklendi", { ad: s.kaynakAdi, sahne: s.sahneAdi }) : T("a.ekranlar.zatenVardiGuncellendi", { sahne: s.sahneAdi }));
      }, function () {}).then(function () { ekle.disabled = false; });
    } });
    var kt = obsKutuTuru(o.veri);
    kutu.appendChild(el("div", { sinif: "satir obs-ekle-satir" }, [sec, ekle, kt ? obsKutuDugmesi(kt[0], kt[1], o.ad) : null]));
  }
  var adres = Parca.alan({ etiket: T("a.ayarMenusu.adres"), etiketGizli: true, deger: o.url }); adres.girdi.readOnly = true;
  kutu.appendChild(el("details", { sinif: "ust-bosluk" }, [el("summary", { metin: T("a.ekranlar.elleEklemekIstersenAdres") }),
    el("p", { sinif: "bilgi", metin: T("a.ekranlar.obsKaynaklarTarayiciUrl") }),
    el("div", { sinif: "satir adres-satir" }, [adres,
      Parca.dugme({ yazi: T("a.dugmePaneli.kopyala"), simge: "kopyala", sadeceSimge: true, tikla: function () {
        adres.girdi.select();
        (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(o.url) : Promise.reject()).then(function () { toast(T("a.ekranlar.adresKopyalandi")); }, function () { try { document.execCommand("copy"); toast(T("a.ekranlar.adresKopyalandi")); } catch (e) {} });
      } })])]));
  return kutu;
}

// Zil sesleri: hazır tonlar WebAudio ile, kendi ses dosyası doğrudan çalınır
function sesCal(z) {
  z = z || { tur: "ikiTon" };
  if (z.tur === "ozel") { if (!z.veri) return toast(T("a.ekranlar.onceBirSesYukle")); try { var a = new Audio(z.veri); a.play().catch(function () { toast(T("a.ekranlar.sesCalinamadi")); }); } catch (e) {} return; }
  try {
    var C = window.AudioContext || window.webkitAudioContext, ctx = new C();
    var notalar = { ikiTon: [[880, 0], [1320, .18]], tekBip: [[1000, 0]], ucTon: [[784, 0], [988, .16], [1319, .32]], gong: [[220, 0], [330, 0], [440, 0]] }[z.tur] || [[880, 0]];
    var uzun = z.tur === "gong" ? 2.2 : .6;
    notalar.forEach(function (n) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = z.tur === "gong" ? "triangle" : "sine"; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, ctx.currentTime + n[1]);
      g.gain.exponentialRampToValueAtTime(z.tur === "gong" ? 0.25 : 0.35, ctx.currentTime + n[1] + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n[1] + uzun);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + n[1]); o.stop(ctx.currentTime + n[1] + uzun + 0.05);
    });
  } catch (e) { toast(T("a.ekranlar.buTarayiciSesCalamiyor")); }
}
function hesapPaneli(h, degis) {
  var b = taslak.bant, yeni = !!h.yeni, renk = h.renk;
  var plat = Parca.alan({ etiket: T("a.ekranlar.platform"), secenekler: Object.keys(PLATFORMLAR).map(function (k) { return [k, PLATFORM_ADI[k]]; }), deger: h.platform });
  var hesap = Parca.alan({ etiket: T("a.ekranlar.kullaniciAdi"), deger: h.hesap, yerTutucu: T("a.ekranlar.kullaniciAdi2") });
  var gorunen = Parca.alan({ etiket: T("a.ekranlar.banttaGorunenAd"), deger: h.ad, enFazla: 14 });
  var davet = Parca.alan({ etiket: T("a.ekranlar.davetYazisi"), deger: h.davet, enFazla: 20 });
  var renkSec = Parca.renkSecici({ deger: renk, etiket: T("a.ayarMenusu.renk"), degisince: function (c) { renk = c; } });
  var simgeSec = Parca.resimSecici({ etiket: T("a.ayarPanelleri.simge"), resim: h.resim, yazi: T("a.ekranlar.simgeYukle"), simge: "yukle",
    secince: function (fl) { resimAyarla(fl, { enFazla: 128 }, function (u) { h.resim = u; simgeSec.goster(u); }); },
    kaldir: function () { h.resim = ""; simgeSec.goster(""); } });
  plat.girdi.addEventListener("change", function () { var p = PLATFORMLAR[plat.girdi.value]; gorunen.girdi.value = p.ad; davet.girdi.value = p.davet; renk = p.renk; renkSec.degerAyarla(p.renk); });
  panelAc(yeni ? T("a.ekranlar.hesapEkle") : T("a.ekranlar.hesabiDuzenle"), [
    plat, hesap,
    el("div", { sinif: "ikili" }, [gorunen, davet]),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.renk") }), renkSec]),
    simgeSec,
    el("div", { sinif: "satir" }, [
      Parca.dugme({ yazi: yeni ? T("a.ekranlar.ekle") : T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        var k = hesapTemizle(hesap.girdi.value); if (!k) return hesap.hataGoster(T("a.ekranlar.kullaniciAdiniYaz"));
        h.platform = plat.girdi.value; h.hesap = k; h.ad = (gorunen.girdi.value || PLATFORMLAR[plat.girdi.value].ad).slice(0, 14); h.davet = davet.girdi.value || T("a.ekranlar.takipEt"); h.renk = renk;
        if (yeni) { delete h.yeni; b.hesaplar.push(h); }
        panelKapat(); degis(); ekranAc("bant");
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", tur: "tehlike", tikla: function () { b.hesaplar.splice(b.hesaplar.indexOf(h), 1); panelKapat(); degis(); ekranAc("bant"); } })])
  ]);
}
function hesapTemizle(s) { return String(s || "").trim().replace(/^@/, "").replace(/^https?:\/\/[^\/]+\//i, "").replace(/^@/, "").replace(/[\/?#].*$/, "").slice(0, 40); }
function durumYaz() { $("kaydedilmedi").textContent = ekranDegisti ? T("a.duzenleyici.kaydedilmemisDegisiklikVar") : ""; }

var onizZ;
function onizlemeGuncelle() {
  clearTimeout(onizZ);
  onizZ = setTimeout(function () {
    var t = taslak, kutu = $("onizlemeKutu"), fr = $("onizleme"), q = new URLSearchParams(), dosya, mesaj = null;
    if (aktifEkran === "bant") {
      kutu.classList.add("bant"); fr.width = 1000; fr.height = 600;
      var liste = t.bant.hesaplar.map(function (h) { return { ad: h.ad, davet: h.davet, hesap: h.hesap, renk: h.renk }; });
      q.set("liste", JSON.stringify(liste)); q.set("sure", 3); q.set("ara", 2); dosya = "sosyal_bant.html";
      mesaj = { tip: "bantListe", liste: t.bant.hesaplar.map(function (h) { return { ad: h.ad, davet: h.davet, hesap: h.hesap, renk: h.renk, resim: h.resim || "" }; }) };
    } else if (aktifEkran === "kayan") {
      kutu.classList.remove("bant"); fr.width = 1920; fr.height = 1080;
      q.set("deneme", "1"); q.set("yazi", t.kayan.yazi || ""); q.set("renk", (t.kayan.renk || "").replace("#", ""));
      q.set("hiz", t.kayan.hiz); q.set("boyut", t.kayan.boyut); q.set("yer", t.kayan.yer);
      dosya = "kayan_bant.html";
    } else if (aktifEkran === "kes") {
      kutu.classList.remove("bant"); fr.width = 1920; fr.height = 1080;
      q.set("deneme", "1"); q.set("yazi", t.kes.yazi || ""); q.set("renk", (t.kes.renk || "").replace("#", "")); q.set("saydam", t.kes.saydam);
      dosya = "kes_isareti.html";
    } else {
      kutu.classList.remove("bant"); fr.width = 1920; fr.height = 1080;
      var gid = aktifEkran === "genel" ? temaOnizlemeId : aktifEkran;
      var e = t.liste.filter(function (x) { return x.id === gid; })[0] || t.liste[0];
      q.set("tip", e.tip === "sayacsiz" ? "ara" : "mola"); if (e.tip === "sayacli") q.set("dk", e.dk);
      q.set("etiket", e.etiket || ""); q.set("baslik", e.baslik || ""); q.set("alt", e.alt || ""); q.set("ses", "0");
      q.set("renk", t.genel.renk.replace("#", "")); q.set("hatirlatma", t.genel.hatirlatma);
      mesaj = { tip: "ekranGorsel", logo: t.genel.logoOnizleme || "", arkaplan: e.arkaplanOnizleme || "" };
      dosya = "mola_ekrani.html";
    }
    q.set("v", "o" + Date.now().toString(36));
    fr.onload = function () { if (mesaj) try { fr.contentWindow.postMessage(mesaj, "*"); } catch (x) {} };
    // Tema sekmesinde hangi ekranın önizleneceği seçilir
    var sec = $("onizlemeSecici"); sec.innerHTML = "";
    if (aktifEkran === "genel") {
      sec.appendChild(Parca.secim({ etiket: T("a.ekranlar.onizlemedeGoster"), secenekler: t.liste.map(function (x) { return [x.id, x.ad]; }), deger: (e || {}).id, degisince: function (id) { temaOnizlemeId = id; onizlemeGuncelle(); } }));
    }
    $("onizlemeNot").textContent = aktifEkran === "genel" ? T("a.ekranlar.onizlemeButunEkranlar") :
      aktifEkran === "kayan" ? T("a.ekranlar.kayanBantOnizlemesiYayinda") :
      aktifEkran === "kes" ? T("a.ekranlar.kesmeIsaretiOnizlemesiDugme") :
      aktifEkran === "bant" ? T("a.ekranlar.sosyalBantOnizlemesiSeffaf") : T("h.dzCihazlar.onizleme");
    fr.src = "../mevcut/" + dosya + "?" + q.toString();
    yerlestir(fr, { kaydir: "scale(" + (kutu.clientWidth / fr.width) + ")" });
  }, 300);
}
// Önizleme kutusu pencereyle ve yerleşimle küçülüp büyür (13.12 not 7e): içerik kutunun eniyle ölçeklenir
(function () {
  var olcekle = function () { var fr = $("onizleme"); yerlestir(fr, { kaydir: "scale(" + ($("onizlemeKutu").clientWidth / fr.width) + ")" }); };
  if (window.ResizeObserver) new ResizeObserver(olcekle).observe($("onizlemeKutu")); else window.addEventListener("resize", olcekle);
})();

$("ekranKaydet").onclick = function () {
  var btn = this; btn.disabled = true; btn.textContent = T("a.ekranlar.gonderiliyor");
  komutGonder("ekranAyar", {}, T("a.ekranlar.ekranAyarlariGonderildi")).then(function (s) {
    if (taslak.kayan && V.ekranlar.kayan) taslak.kayan.acik = !!V.ekranlar.kayan.acik;
    if (taslak.bant && V.ekranlar.bant) taslak.bant.acik = V.ekranlar.bant.acik;
    var kayanDegisti = JSON.stringify(taslak.kayan) !== JSON.stringify(V.ekranlar.kayan);
    taslakTemaRenginiEsitle(); taslakRenkDegisti = false;
    V.ekranlar = JSON.parse(JSON.stringify(taslak)); kaydet();
    // Bant açıkken ayarı değiştiyse süre şimdi baştan başlar
    if (kayanDegisti && V.ekranlar.kayan.acik) baglanti.komut("kayanBant", { acik: true, sure: +V.ekranlar.kayan.kapanSure || 0 }).catch(function () {}); ekranDegisti = false; durumYaz(); temaUygula();
    // OBS'teki kaynağı silmek tanım yazmadır (Ek 2): Normal/Kilitli'de istek hiç gitmez (sunucu da reddeder)
    obsSilinecekEkranlar.splice(0).forEach(function (ad) { if (tanimYazar()) komutGonder("ekranKaynagiSil", { ad: ad }, "OBS'teki ekran kaynağı silindi: " + ad).catch(function () {}); });
    kaydedildi(!GERCEK_MOD || s.ekranSayisi ? T("a.ekranlar.kaydedildiObsTekiEkranlar") : T("a.ekranlar.kaydedildiObsTeHenuz"));
  }, function () {}).then(function () { btn.disabled = false; btn.textContent = T("h.ekran.kaydetVeObsE"); });
};
$("ekranGeriAl").onclick = function () { taslak = JSON.parse(JSON.stringify(V.ekranlar)); ekranDegisti = false; taslakRenkDegisti = false; obsSilinecekEkranlar = []; ekranAc(aktifEkran); };

// OBS gönderme kutusu (iş kartı OG; F'nin "OBS'e hepsini gönder"inin yerinde; sadece bilgisayarda, telefonda gizli ve sunucu da reddeder).
// İki yol: öğenin kendi "OBS'e ekle"si hemen gönderir (değişmedi); yanındaki "OBS için ekle" öğeyi bu kutuya koyar, OBS'e hiçbir şey gitmez.
// Kutu bu bilgisayarın arayüzünde durur (program kapanınca boşalır); öğeler tür + programdaki kimlikle tutulur. Kutuya basınca
// "OBS'e gönderilecekler": sunucunun karşılaştırması (Yeni / Değişmiş / Aynı / OBS'te var / ad çakışıyor), her satırda çıkar,
// "Eksik olanların hepsini ekle", "Gönder (N)". Sunucu gelen adları kendi listesiyle kesiştirir (sadece daraltır); giden kutudan düşer,
// programda silinen öğe de (karşılaştırmada yoksa). Kaydedilmemiş değişiklik varken önce Kaydet istenir (OBS'e kaydedilmiş hal gider).
var HEPSI_DURUM = { yeni: ["a.ekranlar.hepsiYeni", "iyi"], degismis: ["a.ekranlar.hepsiDegismis", "sim"], cakisma: ["a.ekranlar.hepsiCakisma", "kotu"], kaynakYok: ["a.ekranlar.hepsiKaynakYok", "kotu"], obsteVar: ["a.ekranlar.hepsiObsteVar", ""], baska: ["a.ekranlar.hepsiBaska", ""], ayni: ["a.ekranlar.hepsiAyni", ""] };
var HEPSI_SIRA = ["yeni", "degismis", "cakisma", "kaynakYok", "baska", "obsteVar", "ayni"];
var OBS_KUTUSU = []; // [{ tur, kimlik, ad }]
function hepsiAd(x) {
  return x.tur === "bant" ? T("a.ekranlar.sosyalBant") : x.tur === "kayan" ? T("a.ayarMenusu.kayanBant") : x.tur === "kes" ? T("a.ekranlar.kesmeIsareti")
    : x.tur === "ses" ? T("a.makro.sesEfekti") : x.tur === "sahne" ? T("a.ekranlar.hepsiSahneAd", { ad: Dil.hazir(String(x.ad || "")) }) : Dil.hazir(String(x.ad || "").replace(/^yongastream · /, ""));
}
function obsKutuBul(tur, kimlik) { kimlik = String(kimlik); return OBS_KUTUSU.filter(function (x) { return x.tur === tur && x.kimlik === kimlik; })[0]; }
function obsKutuSayi() { hepsiDugme.sayi(OBS_KUTUSU.length); }
function obsKutuyaEkle(tur, kimlik, ad) {
  if (obsKutuBul(tur, kimlik)) return toast(T("a.ekranlar.kutudaZatenVar", { ad: ad }));
  OBS_KUTUSU.push({ tur: tur, kimlik: String(kimlik), ad: ad });
  obsKutuSayi();
  toast(T("a.ekranlar.kutuyaEklendi", { ad: ad }));
}
// Öğenin "OBS'e ekle"sinin yanındaki düğme (bilgisayarda; telefonda gizli: ekranlar.css)
function obsKutuDugmesi(tur, kimlik, ad) {
  return Parca.dugme({ yazi: T("a.ekranlar.obsIcinEkle"), simge: "katman", sinif: "obs-kutu-ekle", tikla: function () { obsKutuyaEkle(tur, kimlik, ad); } });
}
function obsHepsiniGonder() {
  if (ekranDegisti) return toast(T("a.ekranlar.onceKaydetVeObs"));
  var baslik = T("a.ekranlar.gonderilecekler");
  if (!OBS || !OBS.sahneler || !OBS.sahneler.length) {
    Parca.pencere({ baslik: baslik, icerik: [Parca.durum({ bicim: "satir", konu: "obs", baslik: T("a.ekranlar.obsBagliDegil"), deniyor: baglantiDurum !== "bagli", dugme: obsBosDugme() })],
      dugmeler: [{ yazi: T("a.baslat.tamam"), tur: "ana" }] });
    return;
  }
  hepsiDugme.disabled = true;
  komutGonder("obsHepsiBak", { dil: Dil.aktif() }, baslik).then(function (s) { obsKutuPenceresi(s.liste); }, function () {}).then(function () { hepsiDugme.disabled = false; });
}
// liste: sunucunun son karşılaştırması. Kutudaki her öğe listedeki karşılığıyla eşlenir; karşılığı yoksa (programda silindi) düşer.
function obsKutuPenceresi(liste) {
  liste = liste || [];
  var bul = function (k) { return liste.filter(function (x) { return x.tur === k.tur && String(x.kimlik) === k.kimlik; })[0]; };
  OBS_KUTUSU = OBS_KUTUSU.filter(function (k) { return !!bul(k); });
  obsKutuSayi();
  var gider = function (x) { return x.durum === "yeni" || x.durum === "degismis"; };
  var ogeler = OBS_KUTUSU.map(function (k) { return bul(k); }).sort(function (a, b) { return HEPSI_SIRA.indexOf(a.durum) - HEPSI_SIRA.indexOf(b.durum); });
  var adlar = ogeler.filter(gider).map(function (x) { return x.ad; });
  var eksik = liste.filter(function (x) { return gider(x) && x.kimlik != null && !obsKutuBul(x.tur, x.kimlik); });
  var perde;
  var yeniden = function () { perde.kapat(); obsKutuPenceresi(liste); };
  var satirlar = ogeler.map(function (x) {
    var d = HEPSI_DURUM[x.durum] || HEPSI_DURUM.ayni;
    return Parca.uzerindeOnizleme(Parca.satir({ ad: hepsiAd(x), soluk: !d[1], sinif: "obs-kutu-satir", sag: [Parca.rozet(T(d[0]), d[1], !!d[1]),
      Parca.dugme({ yazi: T("a.ekranlar.kutudanCikar", { ad: hepsiAd(x) }), simge: "kapat", sadeceSimge: true, tur: "kucuk", tikla: function () {
        OBS_KUTUSU = OBS_KUTUSU.filter(function (k) { return !(k.tur === x.tur && k.kimlik === String(x.kimlik)); });
        yeniden();
      } })] }), function () { return obsKutuOnizleme(x.onizleme); });
  });
  var hepsiniEkle = eksik.length ? Parca.dugme({ yazi: T("a.ekranlar.eksikleriEkle", { sayi: eksik.length }), simge: "arti", tikla: function () {
    eksik.forEach(function (x) { OBS_KUTUSU.push({ tur: x.tur, kimlik: String(x.kimlik), ad: hepsiAd(x) }); });
    yeniden();
  } }) : null;
  var icerik = ogeler.length ? satirlar : [Parca.bos({ simge: "katman", baslik: T("a.ekranlar.kutuBos") })];
  perde = Parca.pencere({ baslik: T("a.ekranlar.gonderilecekler"), sinif: "obs-kutu", icerik: icerik.concat(hepsiniEkle ? [el("div", { sinif: "satir ust-bosluk" }, [hepsiniEkle])] : []),
    dugmeler: adlar.length ? [{ yazi: T("a.ayarMenusu.vazgec") }, { yazi: T("a.ekranlar.hepsiGonderDugme", { sayi: adlar.length }), tur: "ana", tikla: function () { obsKutuGonder(adlar); } }]
      : [{ yazi: T("a.baslat.tamam"), tur: "ana" }] });
}
// Üstüne gelince önizleme (OG Ek): ekran sayfası canlı ve küçük (Ekranlar'daki Önizleme ile aynı sayfa, sesi kapalı); sahnede
// şablonun düzen çizimi; görüntüsü olmayanda (ses efekti, ad çakışan) yok
function obsKutuOnizleme(o) {
  if (!o) return null;
  if (o.sayfa) return { adres: "/mevcut/" + o.sayfa, en: o.en, boy: o.boy };
  if (o.kutular) return { oge: Parca.duzenOnizleme({ oran: typeof sahneOran === "function" ? sahneOran() : 16 / 9, kutular: o.kutular.map(function (b) {
    return { x: b.x, y: b.y, w: b.w, h: b.h, tur: typeof sahneOnizlemeTuru === "function" ? sahneOnizlemeTuru(b.tur) : b.tur };
  }) }) };
  return null;
}
function obsKutuGonder(adlar) {
  hepsiDugme.disabled = true;
  komutGonder("obsHepsiGonder", { adlar: adlar, dil: Dil.aktif() }, T("a.ekranlar.gonderilecekler")).then(function (s) {
    var giden = s.gidenler || [];
    var l = s.liste || [];
    OBS_KUTUSU = OBS_KUTUSU.filter(function (k) {
      var x = l.filter(function (y) { return y.tur === k.tur && String(y.kimlik) === k.kimlik; })[0];
      return x && giden.indexOf(x.ad) < 0;
    });
    obsKutuSayi();
    toast(T("a.ekranlar.hepsiGonderildi", { sayi: s.gonderilen || 0 }) + (s.sahne ? " · " + T("a.ekranlar.hepsiYeniSahne", { sahne: s.sahne }) : ""));
  }, function () {}).then(function () { hepsiDugme.disabled = false; });
}
var hepsiDugme = Parca.dugme({ yazi: T("a.ekranlar.gonderilecekler"), simge: "katman", sayi: 0, tikla: obsHepsiniGonder });
hepsiDugme.id = "ekranHepsiObs";
if (GERCEK_MOD) $("kaydedilmedi").before(hepsiDugme); // çubuğun solunda: Geri al / Kaydet kaydedilmemiş değişikliğin işi, bu ayrı
