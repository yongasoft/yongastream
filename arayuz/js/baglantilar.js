// yongastream · baglantilar.js · Ayarlar → Bağlantılar (iş kartı X; sunucu/baglantilar.js)
"use strict";
// Bağlantı listesi sunucudan "baglantilar" mesajıyla gelir; bütün cihazlarda aynı anda değişir. Bilgisayarda her bağlantının
// aç/kapa anahtarı ve gizli bilgi (jeton) alanı vardır; telefon sadece durumu görür. Gizli bilginin kendisi hiçbir zaman ekrana
// ve telefona gelmez, sadece "girildi" bilgisi. Anlatım Ayarlar → Rehber → Bağlantılar.
// Hesapla giriş yapan parçalar (b.giris: Twitch, YouTube…) ayrı yerde: Ayarlar → Platform hesapları (iş kartı PB). Bilgisayarda "Hesabı bağla"
// → kısa kod + onay sayfası → "Bağlı: <hesap>" / "Bağlantıyı kes"; telefon sadece durumu ve hesap adını görür (kod telefona hiç gelmez).
var BG = null, bgAcik = {};

baglanti.on("kimlik", function () { if (baglanti.gonder) baglanti.gonder({ tip: "baglantiIste" }); });
baglanti.on("baglantilar", function (m) {
  BG = m;
  if (ayarKartGorunur("baglantilarIcerik")) bolumKoru("ayar", baglantilarCiz);
  if (ayarKartGorunur("platformlarIcerik")) bolumKoru("ayar", platformlarCiz);
});
baglanti.on("baglantiSonuc", function (m) { if (!m.ok && m.hata) toast(m.hata); });

function bgGonder(m) { return !!(baglanti.gonder && baglanti.gonder(m)); }
var BG_ROZET = { bagli: "iyi", hata: "kotu", baglaniyor: "", kapali: "" };

function bgSayi(b, tur) { return Object.keys(b.sayac[tur] || {}).reduce(function (s, k) { return s + (b.sayac[tur][k] || 0); }, 0); }

// Bilgisayarda açılan içerik: gizli bilgi alanları ve olay sayıları
function bgIcerik(b) {
  var l = [];
  if (!BG.sifreleme && b.sirAlanlari.length) l.push(Parca.satir({ simge: "uyari", ad: T("a.baglantilar.sifrelemeYok") }));
  b.sirAlanlari.forEach(function (alan) {
    var a = Parca.alan({ etiket: T("a.baglantilar.alan." + alan), tur: "password", enFazla: 4096,
      yerTutucu: b.sirVar ? T("a.baglantilar.girildi") : "" });
    a.girdi.autocomplete = "off"; a.girdi.spellcheck = false;
    l.push(a);
    l.push(el("div", { sinif: "satir" }, [
      Parca.dugme({ yazi: T("a.baglantilar.kaydet"), tur: "ana", devreDisi: !BG.sifreleme, tikla: function () {
        var v = a.girdi.value.trim();
        if (!v) return a.hataGoster(T("a.baglantilar.bosOlamaz"));
        a.hataGoster("");
        bgGonder({ tip: "baglantiSir", id: b.id, alan: alan, deger: v });
        a.girdi.value = ""; // girilen değer ekranda kalmaz
      } }),
      b.sirVar ? Parca.dugme({ yazi: T("a.baglantilar.bilgiyiSil"), tur: "tehlike", tikla: function () {
        Parca.onay({ baslik: T("a.baglantilar.bilgiyiSilBaslik", { ad: b.ad }), evet: T("a.baglantilar.bilgiyiSil"),
          evetIslev: function () { bgGonder({ tip: "baglantiSirSil", id: b.id }); } });
      } }) : null]));
  });
  l.push(Parca.satir({ ad: T("a.baglantilar.alinan"), sag: Parca.rozet(String(bgSayi(b, "alinan"))) }));
  l.push(Parca.satir({ ad: T("a.baglantilar.reddedilen"), sag: Parca.rozet(String(bgSayi(b, "reddedilen"))) }));
  return l;
}

function baglantilarCiz() {
  var kap = $("baglantilarIcerik"); if (!kap) return;
  var uzak = document.body.classList.contains("uzak");
  kap.innerHTML = "";
  if (!BG) { kap.appendChild(Parca.yukleniyor(2)); return; }
  var liste = BG.liste.filter(function (b) { return !b.giris; });
  if (!liste.length) { kap.appendChild(Parca.bos({ simge: "site", baslik: T("a.baglantilar.henuzYok") })); return; }
  liste.forEach(function (b) {
    var rozetler = [Parca.rozet(T("a.baglantilar.durum." + b.durum), BG_ROZET[b.durum] || "", true)];
    if (b.deneysel) rozetler.unshift(Parca.rozet(T("a.baglantilar.deneysel"), "sim"));
    if (b.denenmedi) rozetler.unshift(Parca.rozet(T("a.baglantilar.denenmedi"), "sim"));
    if (b.deneme) rozetler.unshift(Parca.rozet(T("a.baglantilar.denemeRozet"), "sim"));
    if (!uzak) rozetler.push(Parca.anahtar({ acik: b.acik, etiket: b.ad, degisince: function (v) { bgGonder({ tip: "baglantiAc", id: b.id, acik: v }); } }));
    var alt = b.hata || (b.platformlar.length ? b.platformlar.join(" · ") : "");
    if (uzak) kap.appendChild(Parca.satir({ simge: b.simge, ad: b.ad, alt: alt, sag: rozetler }));
    else kap.appendChild(Parca.acilir({ simge: b.simge, ad: b.ad, alt: alt, sag: rozetler, acik: !!bgAcik[b.id],
      degisince: function (a) { bgAcik[b.id] = a; }, icerik: function () { return bgIcerik(b); } }));
  });
}

// ---------------------------------------------------------------- Platform hesapları (iş kartı PB)
// Sağda durum rozeti; altında hesap adı ya da son girişin sorunu. Bilgisayarda altında tek iş: "Hesabı bağla" / kısa kod + onay sayfası +
// Vazgeç / "Bağlantıyı kes". Uygulama kaydı yokken (hazir: false) sadece "Henüz hazır değil" ya da (parça öyle diyorsa) "Yakında" görünür.
function plRozet(b) {
  var g = b.giris;
  if (!b.hazir) return Parca.rozet(T(b.yakinda ? "a.baglantilar.yakinda" : "a.baglantilar.hazirDegil"), "sim");
  if (g.durum === "bekliyor") return Parca.rozet(T("a.baglantilar.kodBekleniyor"), "", true);
  if (g.durum === "yenidenBaglan") return Parca.rozet(T("a.baglantilar.yenidenBaglan"), "kotu", true);
  if (g.durum !== "bagli") return Parca.rozet(T("a.baglantilar.bagliDegil"), "", true);
  if (g.izinEksik) return Parca.rozet(T("a.baglantilar.yenidenBaglan"), "kotu", true); // eski giriş: çalışır, yeni olayların izni yok
  return Parca.rozet(T("a.baglantilar.durum." + b.durum), BG_ROZET[b.durum] || "", true);
}
function plAlt(b) {
  var g = b.giris;
  if (!b.hazir) return "";
  if (g.hata) return g.hata;
  if (!g.hesap || (g.durum !== "bagli" && g.durum !== "yenidenBaglan")) return "";
  var h = T("a.baglantilar.hesapAdi", { hesap: g.hesap });
  if (g.durum === "bagli" && g.izinEksik) return h + " · " + T("a.baglantilar.izinEksik");
  return g.durum === "bagli" && b.durum === "hata" && b.hata ? h + " · " + b.hata : h;
}
// Platformun şartları ve gizlilik politikası (parça verir: giris.sartlar; YouTube kuralı): bağlamadan önce tek cümle, sayfalar tarayıcıda
function plSartlar(b) {
  var s = b.giris.sartlar; if (!s) return null;
  var bag = function (yazi, adres) { return { yazi: yazi, simge: "site", tikla: function () { if (/^https:\/\//.test(adres)) window.open(adres, "_blank", "noopener"); } }; };
  return Parca.kisaNot(T("a.baglantilar.sartKabul", { ad: b.ad }), { bag: [bag(T("a.baglantilar.hizmetSartlari", { ad: b.ad }), s.hizmet),
    bag(T("a.baglantilar.gizlilikPolitikasi", { ad: s.gizlilik.ad }), s.gizlilik.adres)] });
}
function plIslem(b) {
  var g = b.giris, sira = function (l) { return el("div", { sinif: "satir" }, l); };
  if (g.durum === "bekliyor") {
    if (!g.kod) return [Parca.yukleniyor(1)];
    var a = Parca.alan({ etiket: T("a.baglantilar.kod"), deger: g.kod });
    a.girdi.readOnly = true; a.girdi.autocomplete = "off"; a.girdi.spellcheck = false;
    a.girdi.addEventListener("focus", function () { a.girdi.select(); });
    return [a, sira([
      Parca.dugme({ yazi: T("a.baglantilar.onaySayfasi"), simge: "site", tur: "ana", tikla: function () {
        if (/^https?:\/\//.test(g.adres || "")) window.open(g.adres, "_blank", "noopener"); // masaüstünde normal tarayıcıda açılır
      } }),
      Parca.dugme({ yazi: T("a.ayarMenusu.vazgec"), tikla: function () { bgGonder({ tip: "baglantiGirisVazgec", id: b.id }); } })])];
  }
  if (g.durum === "bagli") return [sira([g.izinEksik ? Parca.dugme({ yazi: T("a.baglantilar.yenidenBagla"), tur: "ana", tikla: function () { bgGonder({ tip: "baglantiGiris", id: b.id }); } }) : null,
    Parca.dugme({ yazi: T("a.baglantilar.baglantiyiKes"), tur: "tehlike", tikla: function () {
    Parca.onay({ baslik: T("a.baglantilar.baglantiyiKesBaslik", { ad: b.ad }), evet: T("a.baglantilar.baglantiyiKes"),
      evetIslev: function () { bgGonder({ tip: "baglantiCikis", id: b.id }); } });
  } })])];
  return [sira([Parca.dugme({ yazi: T("a.baglantilar.hesabiBagla"), tur: "ana", tikla: function () { bgGonder({ tip: "baglantiGiris", id: b.id }); } })]),
    Parca.kisaNot(T("a.baglantilar.hesapNeden"), { bag: { yazi: T("h.rehber.verilerVeIzinler"), tikla: function () { rehberAc("r-veriler", true); } } }), plSartlar(b)].filter(Boolean);
}
function platformlarCiz() {
  var kap = $("platformlarIcerik"); if (!kap) return;
  var uzak = document.body.classList.contains("uzak");
  kap.innerHTML = "";
  if (!BG) { kap.appendChild(Parca.yukleniyor(2)); return; }
  var liste = BG.liste.filter(function (b) { return !!b.giris; });
  if (!liste.length) { kap.appendChild(Parca.bos({ simge: "canli", baslik: T("a.baglantilar.platformYok") })); return; }
  liste.forEach(function (b) {
    var sag = [plRozet(b)];
    if (typeof platformEtiketBilgi === "function") sag.unshift(Parca.platformEtiketi(platformEtiketBilgi(b))); // Sohbet'teki etiketin aynısı (PB E)
    if (b.denenmedi && b.hazir && !(b.giris.durum === "bagli" && b.durum === "bagli")) sag.unshift(Parca.rozet(T("a.baglantilar.denenmedi"), "sim"));
    // Hesap resmi (PB S5): sunucunun resim yolundan; yoksa ya da yüklenemezse parçanın simgesi
    var resim = b.giris.durum === "bagli" && typeof RESIM_YOLU !== "undefined" && RESIM_YOLU.test(b.giris.resim || "") ? b.giris.resim : "";
    kap.appendChild(Parca.satir({ simge: b.simge, resim: resim, resimTam: true, ad: b.ad, alt: plAlt(b), sag: sag }));
    if (!uzak && b.hazir) plIslem(b).forEach(function (x) { kap.appendChild(x); });
  });
  if (typeof olayBildirimCiz === "function") olayBildirimCiz();
  if (typeof uyarilarCiz === "function") uyarilarCiz();
}
