// yongastream · uyarilar.js · Yayına giden uyarı ekranı: ayar yeri ve durum (iş kartı PB, 4b; sunucu/uyarilar.js, mevcut/uyari.html)
"use strict";
// Ayarlar → Platformlar → Uyarılar. Herkes (Sohbet'i alabilen cihaz) yayındaki uyarıyı ve sıradaki sayısını aynı anda görür.
// Tanım yazabilen cihaz (bilgisayar, Sahip) her türü "Dene" ile yayında dener (gerçek platform gerekmez). Düzenleme penceresi sadece
// bilgisayarda: türe göre yazı kalıbı, görsel (küçük GIF hareketli kalır), ses, süre; ortak görünüş (ekranGorunusFormu) + canlı
// önizleme (OBS sayfasının kendisi) + "OBS'e ekle" + "Varsayılana dön". Hangi türün uyarı vereceği Olay bildirimleri anahtarıyla aynı.
// Söz önizlemede de sunucudaki işlevle kurulur (js/uyari-soz.js). Anlatım Rehber → Uyarılar.
var UY = { tanim: null, varsayilan: null, surum: null, durum: null, istek: 0, bekleyen: {} };
var UY_TURLER = ["takip", "abone", "hediyeAbone", "bagis", "baskin"];
var UY_SIMGE = { takip: "kalp", abone: "yildiz", hediyeAbone: "yildiz", bagis: "kahve", baskin: "canli" };
var UY_GORSEL = 600000, UY_SES = 1400000; // sunucudaki sınırlar (karakter)

function uyBolumAcik() { return aktifBolum === "ayar" && ayarGrup === "platform"; }
baglanti.on("uyariTanim", function (m) { UY.tanim = m.tanim || null; UY.varsayilan = m.varsayilan || null; UY.surum = m.surum; if (uyBolumAcik()) bolumKoru("ayar", uyarilarCiz); });
baglanti.on("uyariDurum", function (m) { UY.durum = { simdi: m.simdi || null, sira: m.sira || 0 }; if (uyBolumAcik()) bolumKoru("ayar", uyarilarCiz); });
baglanti.on("uyariSonuc", function (m) {
  var b = UY.bekleyen[m.istek]; if (b) { delete UY.bekleyen[m.istek]; clearTimeout(b.z); }
  if (m.ok) { if (m.surum != null) UY.surum = m.surum; if (b) b.ok(m); }
  else { if (m.hata) toast(m.hata); if (b) b.red(new Error(m.hata || "")); }
});
function uyIstek(m) {
  return new Promise(function (ok, red) {
    var no = ++UY.istek;
    if (!baglanti.gonder(Object.assign({ istek: no }, m))) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return red(new Error("bağlı değil")); } // dil-tr
    UY.bekleyen[no] = { ok: ok, red: red, z: setTimeout(function () { delete UY.bekleyen[no]; toast(T("a.listeler.bilgisayarCevapVermedi")); red(new Error("cevap yok")); }, 10000) }; // dil-tr
  });
}
function uyariDene(tur, platform) { titret(); return uyIstek(platform ? { tip: "uyariDene", tur: tur, platform: platform } : { tip: "uyariDene", tur: tur }).catch(function () {}); }
// Bu olayın karşılığı olan platformlar (bağlı olması gerekmez; platform kendini tanıtırken verdiği olay türlerinden, S6 gibi)
function uyPlatformlar(tur) {
  if (typeof BG === "undefined" || !BG || !Array.isArray(BG.liste)) return [];
  return BG.liste.filter(function (b) { return !!b.giris && !b.deneme && (b.olaylar || []).indexOf(tur) >= 0; });
}
// Dene düğmeleri: platform başına bir tane ("▶ Twitch", "▶ YouTube"); platform yoksa tek "Dene". sonra(platform): önizleme için
function uyDeneDugmeleri(tur, sonra) {
  var l = uyPlatformlar(tur), ad = uyTurAdi(tur);
  if (!l.length) return [Parca.dugme({ yazi: T("a.uyarilar.dene"), simge: "oynat", sadeceSimge: true, tur: "kucuk", sinif: "uyari-dene", tikla: function () { if (sonra) sonra(""); uyariDene(tur); } })];
  return l.map(function (b) {
    var k = "a.olayKarsilik." + b.id + "." + tur, y = T(k), et = T("a.uyarilar.denePlatform", { platform: b.ad, olay: y !== k ? y : ad });
    return Parca.dugme({ yazi: b.ad, simge: "oynat", tur: "kucuk", sinif: "uyari-dene", etiket: et, ipucu: et, tikla: function () { if (sonra) sonra(b.id); uyariDene(tur, b.id); } });
  });
}
function uyTurAdi(tur) { return T("a.uyarilar.tur." + tur); }
function uyYerelMi() { return !!(baglanti.kimlik && baglanti.kimlik.yerel && !baglanti.kimlik.deneme); }

// Ayarlar → Platformlar → Uyarılar
function uyarilarCiz() {
  var kap = $("uyarilarIcerik"); if (!kap) return;
  kap.textContent = "";
  if (baglanti.kimlik && baglanti.kimlik.deneme) { kap.appendChild(el("p", { sinif: "bilgi", metin: T("sunucu.denemeCalismaz") })); return; }
  var d = UY.durum;
  if (d && d.simdi) kap.appendChild(Parca.satir({ simge: UY_SIMGE[d.simdi.tur] || "uyari", ad: d.simdi.yazi,
    alt: T("a.uyarilar.yayinda") + (d.sira ? " · " + T("a.uyarilar.sirada", { sayi: d.sira }) : ""), sag: Parca.rozet(T("a.uyarilar.simdi"), "iyi", true) }));
  var yazabilir = !!UY.tanim;
  UY_TURLER.forEach(function (t) {
    kap.appendChild(Parca.satir({ simge: UY_SIMGE[t], ad: uyTurAdi(t),
      sag: yazabilir ? uyDeneDugmeleri(t) : null }));
  });
  if (yazabilir && uyYerelMi()) kap.appendChild(el("div", { sinif: "satir ust-bosluk" }, [
    Parca.dugme({ yazi: T("a.uyarilar.duzenle"), simge: "kalem", tikla: function () { uyariDuzenle(UY.tanim); } })]));
}

// Önizlemeye giden örnek uyarı (sunucudaki sözle aynı işlev)
function uyOrnek(tanim, tur, platform) {
  var o = UyariOrnek(tur, T, platform);
  return { tur: tur, soz: UyariSoz(o, tanim.turler[tur].kalip, T, Dil.aktif()), metin: o.metin || "" };
}
function uySesCal(z) { if (z && z.tur !== "yok") sesCal(z); }

// Görsel: GIF küçükse olduğu gibi (hareketi kalsın); değilse ortak resim düzenleme penceresinden WebP
function uyGorselSec(dosya, kaynak, sonra) {
  if (dosya && dosya.type === "image/gif" && dosya.size <= UY_GORSEL * 0.74) {
    var r = new FileReader();
    r.onload = function () { if (String(r.result).length <= UY_GORSEL) sonra(String(r.result)); else toast(T("a.yayinEkranlari.gifCokBuyukDaha")); };
    r.readAsDataURL(dosya); return;
  }
  if (dosya && dosya.type === "image/gif") toast(T("a.yayinEkranlari.gifBuyukOlduguIcin"));
  resimAyarla(dosya, { kaynak: kaynak, oran: null, oranlar: [[null, T("a.ayarPanelleri.kendiOrani")], [1, T("a.ayarPanelleri.kare")]], enFazla: 512, tur: "image/webp", kalite: 0.9, baslik: T("a.uyarilar.gorsel") }, function (u) {
    if (u.length > UY_GORSEL) return toast(T("a.ekranGorunus.resimCokBuyukDaha"));
    sonra(u);
  });
}

function uyariDuzenle(asil) {
  var t = JSON.parse(JSON.stringify(asil)), tur = "takip", oynat = false, platform = "";
  var renk = function () { return ((typeof V !== "undefined" && V.ekranlar && V.ekranlar.genel) || {}).renk || ""; };
  var onizleme = ekranOnizleme("uyari.html", "uyariOnizleme", function () { var o = oynat; oynat = false; return { tanim: t, renk: renk(), uyari: uyOrnek(t, tur, platform), oynat: o }; });
  var turKutu = el("div", {});

  function turCiz() {
    var d = t.turler[tur];
    turKutu.textContent = "";
    var kalip = Parca.alan({ etiket: T("a.ayarMenusu.yazi"), deger: d.kalip, enFazla: 80, yerTutucu: T("sunucu.uyari.kalip." + tur), degisince: function (v) { d.kalip = v; onizleme.gonder(); } });
    var gorsel = Parca.resimSecici({ etiket: T("a.uyarilar.gorsel"), resim: d.gorsel, oran: 1, kutuphane: "gorsel",
      secince: function (f) { uyGorselSec(f, null, function (u) { d.gorsel = u; gorsel.goster(u); onizleme.gonder(); }); },
      ayarla: function () { uyGorselSec(null, d.gorsel, function (u) { d.gorsel = u; gorsel.goster(u); onizleme.gonder(); }); },
      kaldir: function () { d.gorsel = ""; gorsel.goster(""); onizleme.gonder(); } });
    // Ses: hazır tonlar, sessiz ya da kendi sesi (Yonga Kütüphanesi'nden de)
    var sesAd = el("p", { sinif: "bilgi" });
    var sesSec = Parca.alan({ etiket: T("a.ayarMenusu.ses"), secenekler: [["ikiTon", T("a.uyarilar.ikiTon")], ["tekBip", T("a.ekranlar.tekBip")], ["ucTon", T("a.ekranlar.ucTon")], ["gong", T("a.ekranlar.gong")], ["yok", T("a.uyarilar.sesYok")], ["ozel", T("a.ekranlar.kendiSesim")]],
      deger: d.ses.tur, degisince: function (v) {
        if (v === "ozel" && !(d.ses.veri || d.sesYedek)) { sesSec.girdi.value = d.ses.tur; return yukle.girdi.click(); }
        if (v === "ozel") d.ses = d.ses.veri ? d.ses : d.sesYedek; else { if (d.ses.veri) d.sesYedek = d.ses; d.ses = { tur: v }; }
        sesGoster(); uySesCal(d.ses);
      } });
    var yukle = Parca.dosyaDugme({ yazi: T("a.ekranlar.sesYukle"), simge: "yukle", sadeceSimge: true, kabul: "audio/*", kutuphane: "ses", secince: function (fl) {
      if (!/^audio\//.test(fl.type)) return toast(T("a.ekranlar.sadeceSesDosyasiMp3"));
      if (fl.size > 1024 * 1024) return toast(T("a.ekranlar.sesEnFazla1"));
      var r = new FileReader();
      r.onload = function () {
        if (String(r.result).length > UY_SES) return toast(T("a.ekranlar.sesEnFazla1"));
        d.ses = { tur: "ozel", ad: String(fl.name || "").slice(0, 60), veri: String(r.result) }; sesSec.girdi.value = "ozel"; sesGoster(); uySesCal(d.ses);
      };
      r.readAsDataURL(fl);
    } });
    function sesGoster() { sesAd.textContent = d.ses.tur === "ozel" ? T("a.ekranlar.yukluSes", { ad: d.ses.ad || T("a.ekranlar.kendiSesin") }) : ""; sesAd.classList.toggle("gizli", d.ses.tur !== "ozel"); }
    sesGoster();
    turKutu.appendChild(kalip);
    turKutu.appendChild(gorsel);
    turKutu.appendChild(sesSec);
    turKutu.appendChild(el("div", { sinif: "satir" }, [Parca.dugme({ simge: "ses", yazi: T("a.ekranlar.sesiDene"), sadeceSimge: true, tikla: function () { uySesCal(d.ses); } }), yukle]));
    turKutu.appendChild(sesAd);
    turKutu.appendChild(Parca.kaydirici({ etiket: T("a.ayarMenusu.sure"), min: 3, max: 30, deger: d.sure, yazi: function (v) { return T("a.ortak.sn", { sayi: v }); }, degisince: function (v) { d.sure = v; } }));
    // Dene: önizleme bu penceredeki hâliyle, OBS'teki kayıtlı hâliyle (Kaydet'ten sonra aynı)
    turKutu.appendChild(el("div", { sinif: "satir ust-bosluk" }, uyDeneDugmeleri(tur, function (p) { platform = p; oynat = true; onizleme.gonder(); })));
  }
  // Kaydedilen tanımda sesYedek (seçim değişirken eldeki kendi ses) olmaz
  function temiz() {
    var x = JSON.parse(JSON.stringify(t));
    UY_TURLER.forEach(function (k) { delete x.turler[k].sesYedek; });
    return x;
  }
  var turSec = Parca.secim({ secenekler: UY_TURLER.map(function (k) { return [k, uyTurAdi(k)]; }), deger: tur, etiket: T("a.uyarilar.olay"),
    degisince: function (v) { tur = v; turCiz(); onizleme.gonder(); } });
  turCiz();
  panelAc(T("a.uyarilar.baslik"), [
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.uyarilar.olay") }), turSec]),
    turKutu,
    ekranAltBaslik(T("a.listeler.yayindaGorunus")),
    onizleme.kutu,
    ekranGorunusFormu(t.gorunus, onizleme.gonder, { baslik: false }),
    // Bütün olaylar için tek liste; sunucu ayırır, süzer ve yıldızlar (sunucu/mesaj-suzgeci.js)
    Parca.alan({ etiket: T("a.uyarilar.yasakli"), tur: "cokSatir", satir: 2, deger: (t.yasakli || []).join(", "), enFazla: 8000, yerTutucu: T("a.uyarilar.yasakliOrnek"), degisince: function (v) { t.yasakli = v; } }),
    obsEkleAlani({ url: "http://localhost:" + location.port + "/mevcut/uyari.html?ekran=uyari&uyari=uyarilar", veri: { uyariId: "uyarilar" },
      ad: T("a.uyarilar.obsKaynakAdi"), kayit: "Uyarılar OBS'e eklendi" }),
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        uyIstek({ tip: "uyariKaydet", tanim: temiz(), temel: UY.surum }).then(function () { panelKapat(); kaydedildi(T("a.uyarilar.kaydedildi")); }, function () {});
      } }),
      // Varsayılana dön: pencerede hazır tasarım açılır (gizlenecek kelimeler tasarım değil, kalır); Kaydet'e basılmadıkça hiçbir şey değişmez (vazgeçmek = pencereyi kapatmak)
      UY.varsayilan ? Parca.dugme({ yazi: T("a.uyarilar.varsayilanaDon"), simge: "geriAl", tikla: function () { panelKapat(); uyariDuzenle(Object.assign({}, UY.varsayilan, { yasakli: UY.tanim.yasakli })); } }) : null])
  ]);
}
