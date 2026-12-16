// yongastream · mikser.js · Mikser bölümü: OBS'teki ses kaynakları, kaydırıcı, canlı seviye, sessiz (MAKRO-PLAN.md 3.2g)
"use strict";
// Kullanıcı bir şey tanımlamaz: kaynak listesi, sınıfı ve yayındaki sahnede olup olmadığı sunucudan (sunucu/mikser.js, "mikser" mesajı) gelir.
// Seviye (dB) ve sessiz durumu OBS durumundan (OBS.sesAyar, OBS.sesler) okunur. Eşzamanlılık: kaydırıcı ya da sessiz düğmesi komutu OBS'e
// gider; değişiklik OBS'ten olay olarak dönünce bütün cihazlarda birlikte güncellenir (tahmini gösterim yok).
// Canlı seviye ("mikserSeviye") sadece bölüm açıkken ve sayfa görünürken istenir (mikserAc / mikserKapat).
// Görünüm (bu sahne / bütün sesler) bu cihazın kendi tercihidir (localStorage); "her sahnede / hiç gösterme" işareti bilgisayardan yazılır.
var MIKSER_YAZI = {
  bolum: "Mikser", buSahne: T("a.mikser.buSahne"), hepsi: T("a.mikser.butunSesler"), obsYok: T("a.ekranlar.obsBagliDegil"), bos: T("a.mikser.buSahnedeSesYok"), hicBos: T("a.makro.obsTeSesKaynagi"),
  genel: T("a.mikser.genel"), her: T("a.mikser.herSahnede"), hic: T("a.mikser.gizli"), isaret: T("a.mikser.gorunurluk"), sahneyeGore: T("a.mikser.sahneyeGore"), herSahnede: T("a.mikser.herSahnedeGoster"), hicGosterme: T("a.mikser.hicGosterme"),
  tamam: T("a.baslat.tamam"), uyari: T("a.mikser.mikrofonKapaliAmaSes"), uyariAyar: T("a.mikser.mikrofonKapaliykenKonusursamUyar")
};
var MIKSER_SINIF = {
  mikrofon: [T("a.baglanti.mikrofon"), "mikrofon"], bilgisayar: [T("a.makro.bilgisayarSesi"), "ses"], uygulama: [T("a.makro.uygulamaSesi"), "ses"], medya: [T("sunucu.bolum.medya"), "oynat"],
  kamera: [T("a.mikser.kameraSesi"), "kamera"], tarayici: [T("a.mikser.tarayiciKaynagi"), "ekran"], diger: [T("a.ekranlar.diger"), "ses"]
};
var MIKSER_GRUP = { oyun: [T("a.baglanti.oyun"), "oyun"], tarayici: [T("a.baglanti.tarayici"), "ekran"], muzik: [T("a.mikser.muzik"), "oynat"], sohbet: [T("a.mikser.sesliSohbet"), "mikrofon"], uygulama: [T("a.makro.uygulama"), "ses"] };
var MIKSER = { kanallar: [], bagli: false, konusmaUyari: false, geldi: false };
var mikserSatirlar = {}, mikserAnahtar = "", mikserAcikGonderildi = false;

function mikserGorunum() { try { return localStorage.getItem("yongastream_mikser_gorunum") === "hepsi" ? "hepsi" : "sahne"; } catch (e) { return "sahne"; } }
function mikserGorunumYaz(g) { try { localStorage.setItem("yongastream_mikser_gorunum", g); } catch (e) {} }
function mikserYerel() { return !!(baglanti.kimlik && baglanti.kimlik.yerel); }
// Ses değiştirmek tetiklemedir: sunucu sadece bilgisayarın kendisinden ya da şifreli bağlantıdan (ve "şifresiz" işaretsiz cihazdan)
// kabul eder; burada sadece görünüş
function mikserKilitli() { return GERCEK_MOD && (location.protocol !== "https:" || !!(baglanti.kimlik && baglanti.kimlik.sifresiz)) && !mikserYerel(); }
function mikserGonder(m) { return !!(baglanti.gonder && baglanti.gonder(m)); }

// Bölüm açık ve sayfa görünürken canlı seviye istenir; değilse bırakılır (sunucu kimse bakmıyorsa OBS aboneliğini kapatır)
function mikserIzleGuncelle() {
  var ac = aktifBolum === "mikser" && document.visibilityState === "visible" && !!baglanti.kimlik;
  if (ac === mikserAcikGonderildi) return;
  if (mikserGonder({ tip: ac ? "mikserAc" : "mikserKapat" })) mikserAcikGonderildi = ac;
  if (!ac) Object.keys(mikserSatirlar).forEach(function (u) { mikserSatirlar[u].seviyeAyarla(-60); });
}
document.addEventListener("visibilitychange", mikserIzleGuncelle);
baglanti.on("kimlik", function () { mikserAcikGonderildi = false; mikserGonder({ tip: "mikserIste" }); mikserIzleGuncelle(); });
baglanti.on("sunucu", function (b) { if (!b) mikserAcikGonderildi = false; });

baglanti.on("mikser", function (m) {
  MIKSER = { kanallar: Array.isArray(m.kanallar) ? m.kanallar : [], bagli: !!m.bagli, konusmaUyari: !!m.konusmaUyari, geldi: true };
  if (aktifBolum === "mikser") mikserCiz();
  mikserAyarCiz();
});
baglanti.on("durum", function () { if (aktifBolum === "mikser") mikserCiz(); });
baglanti.on("baglanti", function () { if (aktifBolum === "mikser") mikserCiz(); });
baglanti.on("mikserSeviye", function (m) {
  if (aktifBolum !== "mikser") return;
  var s = m.s || {};
  Object.keys(mikserSatirlar).forEach(function (u) { mikserSatirlar[u].seviyeAyarla(s[u] ? s[u][0] : -60); });
});
var mikserRedZaman = 0;
baglanti.on("mikserRed", function (m) {
  if (Date.now() - mikserRedZaman < 3000) return;
  mikserRedZaman = Date.now(); toast(m.sebep || T("a.mikser.yapilamadi"));
});
// Konuşma uyarısı bütün cihazlarda, hangi bölümde olunursa olsun
baglanti.on("mikserUyari", function (m) { titret([60, 60, 60]); Parca.bildirim(MIKSER_YAZI.uyari + (m.ad || ""), { sure: 6000 }); });

function mikserGorunurMu(k, gorunum) {
  if (gorunum === "hepsi") return true;
  if (k.isaret === "hic") return false;
  return k.isaret === "her" || k.sahnede || k.genel;
}
function mikserAlt(k) {
  var p = [];
  if (k.sinif === "uygulama" && MIKSER_GRUP[k.grup]) p.push(MIKSER_GRUP[k.grup][0]);
  if (k.genel) p.push(MIKSER_YAZI.genel);
  if (k.isaret === "her") p.push(MIKSER_YAZI.her);
  if (k.isaret === "hic") p.push(MIKSER_YAZI.hic);
  return p.join(" · ");
}
function mikserSimge(k) { return k.sinif === "uygulama" && MIKSER_GRUP[k.grup] ? MIKSER_GRUP[k.grup][1] : (MIKSER_SINIF[k.sinif] || MIKSER_SINIF.diger)[1]; }
function mikserDurum(k) {
  var a = (OBS && OBS.sesAyar && OBS.sesAyar[k.ad]) || {};
  return { ad: k.ad, alt: mikserAlt(k), db: typeof a.seviye === "number" ? a.seviye : -100, sessiz: !!(OBS && OBS.sesler && OBS.sesler[k.ad]), kilitli: mikserKilitli() };
}

// Görünürlük işareti (sadece bilgisayar): sahneye göre / her sahnede / hiç gösterme
function mikserIsaretAc(k) {
  var deger = k.isaret || "";
  var s = Parca.secim({ etiket: MIKSER_YAZI.isaret, secenekler: [["", MIKSER_YAZI.sahneyeGore], ["her", MIKSER_YAZI.herSahnede], ["hic", MIKSER_YAZI.hicGosterme]],
    deger: deger, degisince: function (d) { deger = d; } });
  Parca.pencere({ baslik: k.ad, icerik: [s], dugmeler: [{ yazi: MIKSER_YAZI.tamam, tur: "ana", tikla: function () {
    if (deger !== (k.isaret || "")) mikserGonder({ tip: "mikserIsaret", uuid: k.uuid, isaret: deger || null });
  } }] });
}

function mikserCiz() {
  mikserIzleGuncelle();
  var kap = $("mikserIcerik"), ust = $("mikserUst"); if (!kap || !ust) return;
  var gorunum = mikserGorunum();
  var bagli = baglantiDurum === "bagli" && MIKSER.bagli;
  var liste = bagli ? MIKSER.kanallar.filter(function (k) { return mikserGorunurMu(k, gorunum); }) : [];
  var sahne = (OBS && OBS.program) || "";
  // Liste, görünüm ya da sahne değişmediyse satırlar yeniden kurulmaz: sadece seviye/sessiz güncellenir (kaydırıcı sürüklenirken bozulmasın)
  var anahtar = [bagli, gorunum, sahne, mikserKilitli(), mikserYerel(), JSON.stringify(liste)].join("|");
  if (anahtar === mikserAnahtar) {
    liste.forEach(function (k) { var s = mikserSatirlar[k.uuid]; if (s) s.guncelle(mikserDurum(k)); });
    return;
  }
  mikserAnahtar = anahtar;
  ust.textContent = ""; kap.textContent = ""; mikserSatirlar = {};
  // Boş ve sorun durumu, Voicemeeter'ınki gibi kendi kartında (aynı ızgara, aynı tip; Z-12). Bağlı değil: motorun sorun parçası (Z5)
  var bosKart = function (b) { kap.appendChild(Parca.kart({ baslik: T("h.genel.obs"), sinif: "mikser-kart", icerik: [b] })); };
  // OBS bağlı değilken "Bu sahne / Bütün sesler" sekmeleri hiçbir şey değiştirmez: gösterilmez (Z8 madde 20, karar 13.12)
  if (!bagli) { bosKart(Parca.durum({ konu: "obs", baslik: MIKSER_YAZI.obsYok, dugme: obsBosDugme() })); return; }
  ust.appendChild(Parca.secim({ etiket: MIKSER_YAZI.bolum, secenekler: [["sahne", sahne || MIKSER_YAZI.buSahne], ["hepsi", MIKSER_YAZI.hepsi]], deger: gorunum,
    degisince: function (g) { mikserGorunumYaz(g); mikserCiz(); } }));
  if (!liste.length) { bosKart(Parca.bos({ simge: "ses", baslik: MIKSER.kanallar.length ? MIKSER_YAZI.bos : MIKSER_YAZI.hicBos })); return; }
  // Sınıf sınıf kartlar (sıra sunucudan: mikrofon önce)
  var kartlar = {}, sira = [];
  liste.forEach(function (k) {
    var sinif = MIKSER_SINIF[k.sinif] ? k.sinif : "diger";
    if (!kartlar[sinif]) { kartlar[sinif] = []; sira.push(sinif); }
    var d = mikserDurum(k);
    var satir = Parca.sesKanali({ simge: mikserSimge(k), ad: d.ad, alt: d.alt, db: d.db, sessiz: d.sessiz, kilitli: d.kilitli,
      sag: mikserYerel() ? Parca.dugme({ simge: "goz", tur: "duz", etiket: MIKSER_YAZI.isaret + " · " + k.ad, ipucu: MIKSER_YAZI.isaret, tikla: function () { mikserIsaretAc(k); } }) : null,
      degisince: function (db) { mikserGonder({ tip: "mikserSes", uuid: k.uuid, db: db }); },
      sessizDegis: function (sessiz) { titret(10); mikserGonder({ tip: "mikserSessiz", uuid: k.uuid, sessiz: sessiz }); } });
    mikserSatirlar[k.uuid] = satir;
    kartlar[sinif].push(satir);
  });
  sira.forEach(function (s) { kap.appendChild(Parca.kart({ baslik: MIKSER_SINIF[s][0], sinif: "mikser-kart", icerik: kartlar[s] })); });
}

// Ayarlar → Genel → Mikser kartı (sadece bilgisayar): konuşma uyarısı aç/kapa
function mikserAyarCiz() {
  var kap = $("mikserAyar"); if (!kap) return;
  kap.textContent = "";
  kap.appendChild(Parca.anahtar({ yazi: MIKSER_YAZI.uyariAyar, acik: MIKSER.konusmaUyari, devreDisi: !MIKSER.geldi || !mikserYerel(),
    degisince: function (acik) { mikserGonder({ tip: "mikserUyariAyar", acik: acik }); } }));
}

// Panel merkezinden ve menüden açılınca (ortak.js bolumAc çağırır)
function mikserBolumDegisti() {
  if (aktifBolum === "mikser") { mikserAnahtar = ""; mikserCiz(); if (typeof vmCiz === "function") vmCiz(true); }
  else mikserIzleGuncelle();
}
