// yongastream · pencereler.js · Sıralama modu, karşılama ekranı, durum açıklamaları, açılır pencere altyapısı
"use strict";
// ---- Düzenleme modu ----
$("bittiDugme").onclick = function () { duzenlemeKapat(); };
// ---- İlk açılış karşılaması (gold 13; Ş9) ----
// Bilgisayarda sadece ilk açılışta: sunucu "hosgeldin"de söyler (sunucu/ilk-acilis.js), bitince/atlanınca "karsilamaBitti" gider.
// Adımlar: tanıtım (dolu örnek telefon paneli) → telefonu bağla (QR) → OBS'i bağla (isteğe bağlı) → hazır. data-yerel adımlar
// sadece bilgisayarda; telefonda Rehber'deki "Tanıtımı yeniden göster" tanıtım + hazır'ı açar. Her adım İleri/Atla ile geçilir.
var krsAdim = 0;
function krsSayfalar() {
  var yerel = !!(baglanti.kimlik && baglanti.kimlik.yerel);
  return [].filter.call(document.querySelectorAll("#karsilama .krs-sayfa"), function (sf) { return yerel || !sf.hasAttribute("data-yerel"); });
}
function karsilamaGoster() {
  krsAdim = 0; $("karsilama").classList.remove("gizli");
  var o = $("krsOrnek"), ob = $("krsObs");
  if (o && !o.firstChild) o.appendChild(krsOrnekPanel());
  if (ob && !ob.firstChild) ob.appendChild(obsBaglaDugmesi());
  var ilk = document.querySelector("#karsilama .krs-sayfa"), cu = ceviriUyarisi(); // Türkçe dışında çeviri uyarısı (ayarlar.js)
  if (ilk && cu && !ilk.querySelector(".ceviri-uyarisi")) ilk.insertBefore(cu, $("krsOrnek"));
  krsCiz();
  setTimeout(function () { $("krsIleri").focus(); }, 50);
}
// Tanıtımdaki örnek telefon: gösterimlerin telefon maketi ve gerçek panel düğmeleri (gosterimler.js); önce OBS'siz işler
function krsOrnekPanel() {
  return gsTelefon([gsIzgara([gsTus("h.genel.makro", "degnek", "semerkant"), gsTus("a.mikser.muzik", "nota", "kokboya"),
    gsTus("a.pencerelerPaneli.ad", "ekran", "halic"), gsTus("a.kutuphane.ekranGoruntusu", "fotograf", "ayva"),
    gsTus("a.obs.sahne", "katman", "civit"), gsTus("a.kutuphane.yayin", "canli", "lal")])]);
}
function krsCiz() {
  var sayfalar = krsSayfalar(), son = sayfalar.length - 1;
  if (krsAdim > son) krsAdim = son;
  document.querySelectorAll("#karsilama .krs-sayfa").forEach(function (sf) { sf.classList.toggle("gizli", sf !== sayfalar[krsAdim]); });
  var a = $("krsAdimlar"); // Parca.adimGostergesi (Ş9)
  if (!a.sec || a.children.length !== sayfalar.length) { var y = Parca.adimGostergesi({ sayi: sayfalar.length, secili: krsAdim }); y.id = "krsAdimlar"; a.replaceWith(y); a = y; }
  a.sec(krsAdim);
  $("krsGeri").classList.toggle("p-yer-tutar", krsAdim === 0); // ilk adımda görünmez ama yerini korur (ileri düğmesi kaymasın)
  var ad = sayfalar[krsAdim].dataset.adim;
  if (ad === "obs" && typeof baglantiDurum !== "undefined" && baglantiDurum === "bagli") krsObsBagli = true; // OBS zaten bağlı
  if (ad === "telefon") { var qr = $("krsQr"); if (qr && !qr.firstChild) qrDoldur(qr, qr.nextElementSibling, function () { qr.textContent = ""; krsCiz(); }); }
  // İsteğe bağlı adımlar atlanabilir: düğme "Atla"; adım yapılınca "İleri"
  $("krsIleri").textContent = krsAdim === son ? T("a.pencereler.basla") : ((ad === "telefon" && !krsTelBagli) || (ad === "obs" && !krsObsBagli)) ? T("h.karsilama.atla") : T("h.karsilama.ileri");
}
var krsObsBagli = false, krsTelBagli = false;
// Telefon QR'ı okutunca eşleşme onayı gelir (baslat.js; pencere karşılamanın üstünde açılır): adım "İleri" olur
// Bilgisayarın ağ adresi değişti: karşılamadaki QR eski adresi göstermesin (Cihazlar sayfası yeni cihaz listesiyle kendiliğinden çizilir)
var krsAgAdresi = null;
baglanti.on("agDurumu", function (m) {
  var degisti = krsAgAdresi !== null && krsAgAdresi !== m.adres;
  krsAgAdresi = m.adres;
  if (!degisti || !$("krsQr")) return;
  $("krsQr").textContent = "";
  if (!$("karsilama").classList.contains("gizli")) krsCiz();
});
baglanti.on("eslesmeOnay", function () { krsTelBagli = true; if (!$("karsilama").classList.contains("gizli")) krsCiz(); });
$("krsGeri").onclick = function () { if (krsAdim > 0) { krsAdim--; krsCiz(); } };
$("krsIleri").onclick = function () {
  if (krsAdim < krsSayfalar().length - 1) { krsAdim++; return krsCiz(); }
  $("karsilama").classList.add("gizli");
  if (baglanti.kimlik && baglanti.kimlik.yerel) baglanti.gonder({ tip: "karsilamaBitti" });
};
// İlk açılış: sunucu söyler (sadece bilgisayarın kendi penceresine; Sohbet'in ayrı penceresinde ve "Cihazı dene"de yok)
baglanti.on("kimlik", function () {
  if (baglanti.karsilamaIste && !DENEME && !SOHBET_PENCERESI && $("karsilama").classList.contains("gizli")) { baglanti.karsilamaIste = false; karsilamaGoster(); }
});

// ---- Üstteki durum noktalarına dokununca ne demek oldukları ----
function rozetAciklama(baslik, metin) { Parca.bilgi(baslik, metin); }
[["rozetBaglanti", function () {
  return baglantiDurum === "bagli" ? [T("a.ortak.obsBagli2"), T("a.pencereler.programObsEBagli")] : [T("a.ekranlar.obsBagliDegil"), T("a.pencereler.obsKapaliYaDa")];
}], ["rozetSim", function () { return [T("h.genel.tasarimOnizlemesi"), T("a.pencereler.buSurumSadeceArayuzu")]; }]].forEach(function (x) {
  var e = $(x[0]); e.setAttribute("role", "button"); e.setAttribute("tabindex", "0");
  var ac = function () { var t = x[1](); rozetAciklama(t[0], t[1]); };
  e.addEventListener("click", ac); e.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); ac(); } });
});
$("karsilamaTekrar").onclick = karsilamaGoster;
// Rehber'i açar; sayfa adı (details id, ör. "r-veriler") verilirse o sayfa açık gelir, kaydir ise ekrana kaydırılır. Üst çubuktaki
// Rehber düğmesi ve ekrandaki "ayrıntı Rehber'de" düğmeleri (Parca.kisaNot bag) bunu çağırır.
function rehberAc(sayfa, kaydir) {
  ayarGrup = "rehber"; bolumAc("ayar");
  var r = sayfa && document.getElementById(sayfa); if (!r) return;
  r.open = true; if (kaydir) try { r.scrollIntoView({ block: "start" }); } catch (x) {}
}
$("yardimDugme").onclick = function () { rehberAc("r-panel"); };
// Sıralama: panelde boş bir yere (düğme ya da sekme olmayan yere) 0,6 sn basılı tutunca açılır.
// Sıralama modunda boş bir yere dokununca da kapanır.
// Sırayı kaydetmek tanım yazmadır (sunucu da reddeder): Normal ve Kilitli cihazda hiç açılmaz.
var bosBasZ = null, bosBasNokta = null, bosBasActi = false;
$("bolum-deck").addEventListener("pointerdown", function (e) {
  if (duzenleme || !tanimYazar() || e.button > 0 || e.target.closest(".tus, button, .sayfalar, a, input, .p-dokunmatik-panel, .p-pencereler")) return;
  bosBasNokta = [e.clientX, e.clientY];
  clearTimeout(bosBasZ);
  bosBasZ = setTimeout(function () {
    bosBasZ = null; bosBasActi = true;
    duzenleme = true; titret(30); deckCiz();
    toast(T("a.pencereler.siralamaAcikDugmeyiBasili"));
  }, 600);
});
function bosBasIptal() { clearTimeout(bosBasZ); bosBasZ = null; }
$("bolum-deck").addEventListener("pointermove", function (e) {
  if (bosBasZ && bosBasNokta && Math.hypot(e.clientX - bosBasNokta[0], e.clientY - bosBasNokta[1]) > 10) bosBasIptal();
});
["pointerup", "pointercancel", "pointerleave"].forEach(function (o) { $("bolum-deck").addEventListener(o, bosBasIptal); });
$("bolum-deck").addEventListener("contextmenu", function (e) { if (!e.target.closest(".tus")) e.preventDefault(); });
$("bolum-deck").addEventListener("click", function (e) {
  if (bosBasActi) { bosBasActi = false; return; } // açan basışın bırakılması hemen kapatmasın
  if (duzenleme && !e.target.closest(".tus") && !e.target.closest("#bittiDugme")) duzenlemeKapat();
});
function duzenlemeKapat() { if (!duzenleme) return; duzenleme = false; seciliTus = null; kaydet(); deckCiz(); kaydedildi(T("a.pencereler.siralamaKaydedildi")); }
// tur: "makro" ise sayfa Makro bölümünde görünür (yayın panelinde değil)
function sayfaEkle(tur) {
  // Tek sayfalık hazır paneller: dokunmatik yüzey (E; dokunmatik-panel.js), Pencereler (L) ve Başlat (Z7 B2; pencereler-paneli.js).
  // Ad sorulmaz, bir tane; zaten varsa ona gidilir
  var HAZIR = { dokunmatik: ["a.dokunmatikPanel.ad", "a.dokunmatikPanel.sayfaVar"], pencereler: ["a.pencerelerPaneli.ad", "a.pencerelerPaneli.sayfaVar"],
    baslat: ["a.baslatPaneli.ad", "a.baslatPaneli.sayfaVar"] };
  var hazir = Object.prototype.hasOwnProperty.call(HAZIR, tur) ? HAZIR[tur] : null;
  if (hazir) {
    var mevcut = V.sayfalar.filter(function (x) { return x.tur === tur; })[0];
    if (!mevcut) return sayfaEkleAdli(T(hazir[0]), tur);
    if (aktifBolum === "duzen") { dz.sayfaId = mevcut.id; dzCiz(); } else { aktifSayfa = mevcut.id; deckCiz(); }
    return toast(T(hazir[1]));
  }
  var makroMu = tur === "makro";
  adSor(makroMu ? T("a.duzenleyici.yeniMakroSayfasi") : T("a.duzenleyici.yeniSayfa"), makroMu ? T("a.pencereler.ornekPhotoshopKisayollarMuzik") : T("a.pencereler.ornekSahnelerSesEfektler"),
    (makroMu ? T("a.pencereler.makro") : T("a.pencereler.sayfa")) + (V.sayfalar.length + 1), function (ad) { sayfaEkleAdli(ad, makroMu ? "makro" : ""); }, 20);
}
function sayfaEkleAdli(ad, tur) {
  sayfaRenkleriniSabitle();
  var p = { id: yeniId(), ad: ad, dugmeler: [], renk: bosSayfaRengi() };
  if (tur === "makro") p.tur = "makro";
  if (tur === "dokunmatik") { p.tur = "dokunmatik"; p.simge = "dokunmatik"; }
  if (tur === "pencereler") { p.tur = "pencereler"; p.simge = "ekran"; }
  if (tur === "baslat") { p.tur = "baslat"; p.simge = "oynat"; }
  var renksiz = tur === "dokunmatik" || tur === "pencereler" || tur === "baslat"; // bu sayfaların rengi seçilmez
  V.sayfalar.push(p); kaydet();
  if (aktifBolum === "duzen") {
    // Düzenleyici'de yeni sayfa eklenince rengi ve arka planı da hemen seçilebilsin
    dz.sayfaId = p.id; dzCiz(); if (!renksiz) sayfaRengiPaneli(p);
  } else { kayYon = 1; aktifSayfa = p.id; deckCiz(); }
  toast(T("a.pencereler.sayfaEklendi", { ad: p.ad }) + (aktifBolum === "duzen" && !renksiz ? T("a.pencereler.renginiVeArkaPlanini") : ""));
}


function dugmeEkle() { kutuphanePaneli(function (k) { panelKapat(); dugmeEkleKutuphaneden(k); }, sayfaTuru(sayfa())); }
function dugmeEkleKutuphaneden(k) {
  var ayni = ayniIsiYapanlar(k, sayfa().dugmeler);
  if (ayni.length && !k._onaylandi) return onayIste(T("a.duzenleyici.buDugmeZatenVar"), T("a.pencereler.ayniDugmeVar", { ad: ayni[0].yazi }), T("a.duzenleyici.yineDeEkle"), function () { k._onaylandi = true; dugmeEkleKutuphaneden(k); });
  var d = kutuphanedenDugme(k);
  sayfa().dugmeler.push(d);
  var bc = buCihazDurumu();
  if (bc) { var yl = sayfaYerleri(bc.duzen, sayfa()), yer = bosYerBul(yl, d.w, d.h, bc.duzen.sutun); if (yer) yl[d.id] = yer; }
  seciliTus = d.id; kaydet(); deckCiz(); dugmePaneli(d);
}

function panelKapat() { $("katman").innerHTML = ""; }
// Yan panel (bilgisayarda sağdan, telefonda alttan): hazır parça Parca.yanPanel, #katman içinde
function panelAc(baslik, govde, kapaninca) {
  panelKapat();
  Parca.yanPanel({ baslik: baslik, icerik: govde, kap: $("katman"), escKapat: true, kapat: function () { panelKapat(); seciliTus = null; if (kapaninca) kapaninca(); deckCiz(); } });
}
function alan(etiket, girdi) { return el("label", { sinif: "alan" }, [el("span", { metin: etiket }), girdi]); } // parca-istisna: eski alan() sarmalayıcısı; yeni kod Parca.alan
// Eski ad: Parca.sayiSecici'ye geçer (−/+ ile küçük tam sayı)
function adimSecici(etiket, deger, min, max, degis, adim) {
  return Parca.sayiSecici({ etiket: etiket, deger: deger, min: min, max: max, adim: adim, degisince: degis });
}
