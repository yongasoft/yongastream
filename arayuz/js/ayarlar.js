// yongastream · ayarlar.js · Hata Ayıklama ve Ayarlar
"use strict";
// =====================================================================
// 9) HATA AYIKLAMA ve AYARLAR
// =====================================================================
function hataCiz() {
  // OBS bağlı değilken diğer bölümlerdeki gibi motorun sorun parçası (Z5): aynı figür, aynı söz
  var ib = $("istBaglanti"); ib.textContent = baglantiDurum === "bagli" ? T("a.ayarlar.bagli") : "";
  ib.classList.toggle("p-yazi-iyi", baglantiDurum === "bagli");
  if (baglantiDurum !== "bagli") ib.appendChild(Parca.durum({ bicim: "satir", konu: "obs", baslik: T("a.ayarlar.bagliDegil"), deniyor: true }));
  $("istKomut").textContent = ist.komut;
  $("istGecikme").textContent = ist.komut - ist.hata > 0 ? Math.round(ist.toplamMs / Math.max(1, ist.komut - ist.hata)) + " ms" : "–";
  $("istHata").textContent = ist.hata;
  var k = $("kayitlar"); k.innerHTML = "";
  // HG 2. parça: bilgisayarda ve Sahip cihazda sürekli günlük (gunluk.js); Temizle sadece bu cihazın bellekteki kaydı içindir
  var gunlukte = typeof gunlukListesiCiz === "function" && gunlukListesiCiz(k);
  $("kayitTemizle").hidden = gunlukte;
  if (typeof performansCiz === "function") performansCiz();
  if (gunlukte) return;
  var liste = KAYIT.filter(function (x) { return kayitFiltre === "hepsi" || x.tur === "hata"; });
  if (!liste.length) k.appendChild(el("div", {}, [el("time", { metin: "" }), el("span", { metin: T("a.ayarlar.henuzKayitYok") }), el("em", { metin: "" })]));
  liste.forEach(function (x) {
    k.appendChild(el("div", { sinif: x.tur }, [el("time", { metin: x.t.toTimeString().slice(0, 8) }), el("span", { metin: x.mesaj }), el("em", { metin: x.ek })]));
  });
}
document.querySelectorAll("#kayitFiltre button").forEach(function (b) {
  b.onclick = function () { kayitFiltre = b.dataset.f; document.querySelectorAll("#kayitFiltre button").forEach(function (x) { x.classList.toggle("secili", x === b); }); hataCiz(); };
});
$("kayitKopyala").onclick = function () {
  var metin = "yongastream hata kaydı · " + new Date().toLocaleString("tr-TR") + " · " + navigator.userAgent + "\n" + // dil-tr
    (typeof GUNLUK !== "undefined" && GUNLUK.satirlar ? GUNLUK.satirlar.join("\n") : // HG: sürekli günlük (zaten süzülmüş)
      KAYIT.map(function (x) { return x.t.toTimeString().slice(0, 8) + " [" + x.tur + "] " + x.mesaj + (x.ek ? " (" + x.ek + ")" : ""); }).join("\n"));
  var bitti = function () { toast(T("a.ayarlar.kayitPanoyaKopyalandi")); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(metin).then(bitti, eskiKopya);
  else eskiKopya();
  function eskiKopya() { var ta = el("textarea"); // parca-istisna: panoya kopyalama için görünmez geçici kutu
    ta.value = metin; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); bitti(); } catch (e) { toast(T("a.ayarlar.kopyalanamadi")); } ta.remove(); }
};
$("kayitTemizle").onclick = function () {
  onayIste(T("a.ayarlar.kaydiTemizle"), T("a.ayarlar.buradakiButunKayitlarVe"), T("h.dzPaneller.temizle"), function () { KAYIT.length = 0; ist = { komut: 0, toplamMs: 0, hata: 0 }; hataCiz(); });
};

function cihazlarCiz() {
  var k = $("cihazlar"); k.innerHTML = "";
  if (GERCEK_MOD) return gercekCihazlarCiz(k);
  [[T("h.cihaz.buCihaz"), T("a.ayarlar.suAnKullaniliyor"), false], [T("a.ayarlar.tablet"), T("a.ayarlar.2GunOnce"), true]].forEach(function (c) {
    k.appendChild(el("div", { sinif: "cihaz" }, [el("div", {}, [el("b", { metin: c[0] }), el("div", { sinif: "bilgi", metin: T("a.ayarlar.sonBaglantiBuyuk", { zaman: c[1] }) })]),
      c[2] ? Parca.dugme({ yazi: T("a.ayarlar.yetkiyiKaldir"), tur: "tehlike", tikla: function () { this.closest(".cihaz").remove(); toast(T("a.ayarlar.cihazinYetkisiKaldirildiSimulasy")); kayitEkle("uyari", "Cihaz yetkisi kaldırıldı: " + c[0]); } }) : el("span", { sinif: "rozet iyi", metin: T("h.cihaz.buCihaz") })])); // dil-tr
  });
}
// Gerçek sürüm: sunucudaki eşleşmiş cihazlar, bağlı olanlar, yetki kaldırma ve eşleştirme QR'ı
function gercekCihazlarCiz(k) {
  var buCihazKart = $("ayarBuCihaz").closest(".kart");
  if (buCihazKart) buCihazKart.classList.add("gizli"); // telefon kendini otomatik tanıtıyor
  var liste = baglanti.cihazListesi;
  // Ş2 Liste: bağlanana kadar yükleniyor (yıldız), boşsa Ş8 boş durum
  if (baglanti.sertifikaBilgi && baglanti.kimlik && baglanti.kimlik.yerel) k.appendChild(guvenlikSatiri(baglanti.sertifikaBilgi));
  if (!liste) { k.appendChild(Parca.yukleniyor(2, T("a.ayarlar.sunucuyaBaglanincaListeBurada"))); }
  else if (!liste.length) { k.appendChild(Parca.bos({ simge: "telefon", baslik: T("a.ayarlar.henuzEslesmisCihazYok") })); }
  else cihazSatirlari(k, liste);
  qrCiz();
}
// Bağlantı güvenliği (V kartı, sadece bilgisayar). İlk bakışta tek sade durum satırı; teknik ayrıntı (sunucunun gerçekte kullandığı
// sertifika, şifreli adres, CA parmak izi, Güvenlik raporu) göz düğmesinin arkasında (Parca.ayrinti; Z-8, karar 9.12). Parmak izi telefondaki
// sertifika ayrıntısıyla karşılaştırılır (GUVENLIK.md 7). Sertifika yenileniyorsa bekleyen cihaz sayısı ve
// "Yenilemeyi bitir" (yeni sertifikayı yüklememiş telefon bundan sonra bağlanamaz: onay penceresi söyler). Güvenlik davranışı değişmedi.
var GUVENLIK_ISTEK = 0, GUVENLIK_AYRINTI = false;
function guvenlikSatiri(b) {
  var ic = [el("div", { sinif: "bilgi", metin: T("a.ayarlar.sertifikaTuru", { tur: b.sunucu, gun: b.sunucuGun }) }),
    el("div", { sinif: "bilgi", metin: T("a.ayarlar.yerelCa", { tur: b.ca, gun: b.caGun }) })];
  if (b.adres) ic.push(el("div", { sinif: "bilgi", metin: b.adres }));
  if (b.parmakIzi) ic.push(el("div", { sinif: "bilgi", "data-canli": "", metin: T("a.ayarlar.parmakIzi", { iz: b.parmakIzi }) }));
  // Güvenlik raporu (V §8): tarihli, sır içermeyen tek dosya; anlatımı GUVENLIK.md 7
  ic.push(el("div", { sinif: "satir tus-secimleri ust-bosluk" }, [Parca.dugme({ yazi: T("sunucu.bolum.guvenlikRaporu"), simge: "kilit", tikla: function () {
    if (!pcPencere()) return;
    GUVENLIK_ISTEK = Date.now();
    if (!baglanti.gonder({ tip: "guvenlikRaporu", istek: GUVENLIK_ISTEK })) { GUVENLIK_ISTEK = 0; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
  } })]));
  var goz = Parca.ayrinti({ icerik: ic, acik: GUVENLIK_AYRINTI, degisince: function (a) { GUVENLIK_AYRINTI = a; } });
  var durum = b.gecis
    ? [Parca.rozet(T("a.ayarlar.sertifikaYenileniyor", { n: b.bekleyen }), b.bekleyen ? "kotu" : "iyi"),
      Parca.dugme({ yazi: T("a.ayarlar.simdiBitir"), tur: "kucuk", tikla: function () {
        onayIste(T("a.ayarlar.simdiBitir"), T("a.ayarlar.simdiBitirMetin", { n: b.bekleyen }), T("a.ayarlar.simdiBitir"), function () { baglanti.gonder({ tip: "sertifikaGecisBitir" }); });
      } })]
    : [Parca.rozet(T("a.ayarlar.baglantiSifreli"), "iyi")];
  return Parca.satir({ simge: "kilit", sinif: "cihaz", ad: T("a.ayarlar.baglantiGuvenligi"),
    alt: el("div", {}, [el("div", { sinif: "satir tus-secimleri" }, durum), goz.kutu]), sag: goz.dugme });
}
// Bir cihazın şu anki bağlantısı: sunucunun gördüğü gerçek değerler (TLS sürümü, şifre takımı, anahtar değişimi grubu)
// Grup sunucuda ölçülemez, telefonun teklifinden hesaplanır (sunucu/tls-ayar.js): ekranda "hesaplanan" diye yazar
function tlsYazi(t) { return [String(t.surum || "").replace("TLSv", "TLS "), t.takim, t.grup ? T("a.ayarlar.grupHesaplanan", { grup: t.grup }) : ""].filter(Boolean).join(" · "); }
// Cihaz satırları: bilgisayarda (Düzenleyici → Cihazlar) ve Sahip telefonda (Ayarlar → Bu cihaz). Rol: bilgisayar üçünü de verir;
// Sahip telefon sadece düşürür (Normal/Kilitli; sunucu da denetler: komutlar.js cihazRol). Yetki kaldırma ikisinde de var.
var ROL_SECENEK = [["sahip", T("a.ayarlar.sahip")], ["normal", T("h.genel.normal")], ["kilitli", T("a.ayarMenusu.kilitli")]];
function cihazSatirlari(k, liste) {
  var yerel = !!(baglanti.kimlik && baglanti.kimlik.yerel), benim = baglanti.kimlik ? baglanti.kimlik.id : "";
  liste.forEach(function (c) {
    var duzen = cihazBul(c.id), rol = c.rol || "normal", kl = klavyeAnahtari(c, yerel, rol);
    var secenekler = ROL_SECENEK.filter(function (x) { return x[0] !== "sahip" || (yerel && !c.sifresiz) || rol === "sahip"; });
    var son = c.bagli ? T("a.ayarlar.suAnBagli") : T("a.ayarlar.sonBaglanti", { zaman: new Date(c.sonGorulme).toLocaleString(Dil.aktif(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) });
    // Ş2 Liste satırı (Parca.satir): ad, altında bilgi ve denetimler (dar ekranda alt alta sarılır)
    k.appendChild(Parca.satir({ simge: duzen && /^(tablet|fold)$/.test(duzen.tur) ? duzen.tur : "telefon", sinif: "cihaz",
      ad: (duzen ? duzen.ad : Dil.hazir(c.ad)) + (duzen ? " · " + (duzen.olcu || { g: 0 }).g + "×" + (duzen.olcu || { y: 0 }).y : ""),
      alt: el("div", {}, [el("div", { sinif: "bilgi", "data-canli": "", metin: Dil.hazir(c.ad) + " · " + son }),
      c.bagli && c.tls ? el("div", { sinif: "bilgi", metin: tlsYazi(c.tls) }) : null,
      el("div", { sinif: "satir tus-secimleri ust-bosluk" }, [
        rol === "sahip" ? Parca.rozet(T("a.ayarlar.sahip"), "sahip") : null,
        c.sifresiz ? Parca.rozet(T("a.ayarlar.sifresiz"), "kotu") : null,
        c.bagli ? Parca.rozet(T("a.ayarlar.bagli"), "iyi") : null,
        c.sertifikaBekliyor ? Parca.rozet(T("a.ayarlar.sertifikaBekliyor"), "kotu") : null,
        c.id === benim ? Parca.rozet(T("h.cihaz.buCihaz"), "iyi") : null,
        Parca.secim({ etiket: T("a.ayarlar.rol"), deger: rol, secenekler: secenekler, degisince: function (d) {
          if (d === rol) return;
          if (d === "sahip" && !yerel) return;
          baglanti.gonder({ tip: "cihazRol", id: c.id, rol: d });
        } }),
        Parca.dugme({ yazi: T("a.ayarlar.yetkiyiKaldir"), tur: "tehlike", tikla: function () {
          onayIste(T("a.ayarlar.yetkiyiKaldir"), T("a.ayarlar.yetkiKaldirMetin", { ad: duzen ? duzen.ad : Dil.hazir(c.ad) }), T("a.ayarMenusu.kaldir"), function () {
            baglanti.gonder({ tip: "cihazIptal", id: c.id }); toast(T("a.ayarlar.yetkiKaldirildi"));
          });
        } })]),
      // "Bu cihaz ne göstersin" (iş kartı CC): cihazın ortak ayardaki kaydı varsa (cihaz bir kez açılınca kendini tanıtır). Sahip telefon
      // kendi satırında değiştiremez (kısıtını kaldıramaz; sunucu da reddeder: yonetici.js gorunumYaz). Yanında klavye izni (E2).
      duzen && (yerel || c.id !== benim) ? cihazGorunumSecimi(c.id, duzen, kl) : kl ? el("div", { sinif: "satir tus-secimleri ust-bosluk" }, [kl]) : null]) }));
  });
}
// Klavye izni (E2; sunucu: komutlar.js cihazKlavye, roller.js klavyeKullanabilir): sadece bilgisayarda ve sadece Normal (şifresiz
// işaretsiz) cihazda. Sahip hep kullanır, Kilitli hiç; Sahip telefon bu izni veremez (anahtar onda hiç görünmez). Anlatım Rehber'de.
function klavyeAnahtari(c, yerel, rol) {
  if (!yerel || rol !== "normal" || c.sifresiz) return null;
  return Parca.anahtar({ yazi: T("a.ayarlar.klavyeKullanabilsin"), acik: c.klavye === true, degisince: function (a) {
    if (!baglanti.gonder({ tip: "cihazKlavye", id: c.id, acik: a })) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  } });
}
// Sadece panel · Seçtiğim bölümler · Hepsi; "Seçtiğim bölümler"de bölüm kutuları. Değişiklik sunucuya gider; yeni hal ortak ayarla gelir
// (bu satır o zaman yeniden çizilir). Kurallar ortak.js bolumGorunur ve sunucu/roller.js'te.
var GORUNUM_SECENEK = [["panel", T("a.ayarlar.gosterPanel")], ["secili", T("a.ayarlar.gosterSecili")], ["hepsi", T("a.ayarlar.gosterHepsi")]];
var GORUNUM_BOLUM_ADI = { ekran: T("sunucu.bolum.ekranlar"), obs: "OBS", mikser: T("h.genel.mikser"), sohbet: T("h.genel.sohbet"), ayar: T("h.genel.ayarlar") };
function cihazGorunumSecimi(id, kayit, ek) {
  var tur = kayit.goster === "panel" || kayit.goster === "secili" ? kayit.goster : "hepsi";
  var secili = tur === "secili" && Array.isArray(kayit.bolumler) ? kayit.bolumler.slice() : [];
  var gonder = function (goster, bolumler) {
    if (!baglanti.gonder({ tip: "cihazGoster", id: id, goster: goster, bolumler: goster === "secili" ? bolumler : undefined })) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  };
  var kutular = tur === "secili" ? el("div", { sinif: "satir tus-secimleri", role: "group", "aria-label": T("h.genel.bolumler") }, GORUNUM_BOLUMLERI.map(function (b) {
    return Parca.onayKutusu({ yazi: GORUNUM_BOLUM_ADI[b], isaretli: secili.indexOf(b) >= 0, degisince: function (acik) {
      var l = GORUNUM_BOLUMLERI.filter(function (x) { return x === b ? acik : secili.indexOf(x) >= 0; });
      secili = l; gonder("secili", l);
    } });
  })) : null;
  return el("div", {}, [
    el("div", { sinif: "satir tus-secimleri ust-bosluk" }, [Parca.secim({ etiket: T("a.ayarlar.neGostersin"), deger: tur, secenekler: GORUNUM_SECENEK, degisince: function (d) {
      if (d === tur) return;
      // İlk kez "Seçtiğim bölümler": bütün bölümler işaretli başlar (hiçbir şey birden kaybolmaz), kullanıcı istemediğini kaldırır
      gonder(d, d === "secili" ? (secili.length ? secili : GORUNUM_BOLUMLERI.slice()) : []);
    } }), ek || null]), kutular]);
}
// Sahip telefon: Ayarlar → Bu cihaz altında cihaz listesi (rolü düşürme, yetki kaldırma). Bilgisayarda Düzenleyici'de durur.
function sahipCihazlarCiz(iste) {
  var kart = $("ayarCihazlarKart"); if (!kart || !GERCEK_MOD) return;
  var kim = baglanti.kimlik, sahip = !!(kim && !kim.yerel && kim.tanim);
  kart.classList.toggle("gizli", !sahip);
  if (!sahip) return;
  if (iste || !baglanti.cihazListesi) baglanti.gonder({ tip: "cihazListesi" });
  var k = $("ayarCihazlar"); k.innerHTML = "";
  if (baglanti.cihazListesi) cihazSatirlari(k, baglanti.cihazListesi);
}
// Ayar geçmişi (bilgisayar ve Sahip cihaz): son sürümler, "Geri al" (sunucu: ayar-gecmisi.js, komutlar.js ayarGeriAl)
// Kartta sadece en son AYAR_GECMIS_KART kayıt; fazlası "Hepsini göster" ile ortada pencerede (DA 14.12: 15–20 kayıtla kart çok uzuyordu).
// Pencere açıkken liste yenilenirse (geri alındı, başka cihaz değiştirdi) penceredeki liste de yenilenir.
var ayarGecmisListe = null, ayarGecmisPencere = null, AYAR_GECMIS_KART = 5;
function ayarGecmisSatir(g) {
  var z = g.zaman ? new Date(g.zaman).toLocaleString(Dil.aktif(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "—";
  return el("div", { sinif: "cihaz" }, [
    el("div", {}, [el("b", { metin: z }), el("div", { sinif: "bilgi", metin: Dil.hazir(g.degistiren || "") })]),
    Parca.dugme({ yazi: T("h.ekran.geriAl"), simge: "geriAl", sadeceSimge: true, tikla: function () {
      onayIste(T("h.ekran.geriAl"), T("a.ayarlar.geriAlMetin", { zaman: z }), T("h.ekran.geriAl"), function () {
        baglanti.gonder({ tip: "ayarGeriAl", no: g.no });
      });
    } })]);
}
function ayarGecmisPencereAc() {
  var liste = el("div", { sinif: "ayar-gecmis-tam" });
  ayarGecmisPencere = Parca.pencere({ baslik: T("h.genel.ayarGecmisi"), carpi: true, icerik: [liste], odak: false,
    kapaninca: function () { ayarGecmisPencere = null; },
    dugmeler: [{ yazi: T("a.ayarMenusu.kapat"), tur: "duz", tikla: function () { ayarGecmisPencere = null; } }] });
  ayarGecmisPencere.liste = liste;
  ayarGecmisPencereDoldur();
}
function ayarGecmisPencereDoldur() {
  var p = ayarGecmisPencere; if (!p || !p.isConnected) { ayarGecmisPencere = null; return; }
  p.liste.innerHTML = "";
  (ayarGecmisListe || []).forEach(function (g) { p.liste.appendChild(ayarGecmisSatir(g)); });
}
function ayarGecmisCiz(iste) {
  var kart = $("ayarGecmisKart"); if (!kart || !GERCEK_MOD) return;
  var kim = baglanti.kimlik, izin = !!(kim && (kim.yerel || kim.tanim));
  kart.classList.toggle("gizli", !izin);
  if (!izin) { if (ayarGecmisPencere) ayarGecmisPencere.kapat(); return; }
  if (iste) baglanti.gonder({ tip: "ayarGecmisi" });
  var k = $("ayarGecmis"); k.innerHTML = "";
  if (!ayarGecmisListe) return;
  ayarGecmisPencereDoldur();
  if (!ayarGecmisListe.length) { k.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarlar.henuzKayitliSurumYok") })); return; }
  ayarGecmisListe.slice(0, AYAR_GECMIS_KART).forEach(function (g) { k.appendChild(ayarGecmisSatir(g)); });
  if (ayarGecmisListe.length > AYAR_GECMIS_KART) k.appendChild(Parca.dugme({ yazi: T("a.duzenleyici.hepsiniGoster"), sinif: "ust-bosluk", tikla: ayarGecmisPencereAc }));
}
baglanti.on("ayarGecmisi", function (l) { ayarGecmisListe = l; ayarGecmisCiz(); });
function qrCiz() {
  var qr = document.querySelector("#bolum-duzen .qr");
  if (qr) qrDoldur(qr, qr.nextElementSibling, cihazlarCiz);
}
// "Ortak ağ" uyarısı (sunucu/ag.js): QR'ın yanında (Cihazlar, karşılama) ve Test botu raporunda aynı öğe; ağ düzelince boşalır
var AG_ORTAK = false;
function agUyariDoldur(k) {
  k.replaceChildren(); k.classList.toggle("gizli", !AG_ORTAK);
  if (AG_ORTAK) k.appendChild(Parca.satir({ simge: "uyari", ad: T("a.ayarlar.agOrtak"),
    sag: Parca.dugme({ yazi: T("a.ayarlar.agAyariAc"), tikla: function () { baglanti.gonder({ tip: "agAyariAc" }); } }) }));
}
function agUyari() { var k = el("div", { "data-ag-uyari": "" }); agUyariDoldur(k); return k; }
baglanti.on("agDurumu", function (m) {
  if (AG_ORTAK === (m.ortak === true)) return;
  AG_ORTAK = m.ortak === true; document.querySelectorAll("[data-ag-uyari]").forEach(agUyariDoldur);
});
// QR: sunucunun ürettiği tek kullanımlık eşleştirme adresi. Paneller → Cihazlar ve ilk açılış karşılaması (pencereler.js) aynı yoldan.
function qrDoldur(qr, aciklama, yenile) {
  qr.classList.add("buyuk"); qr.setAttribute("data-canli", ""); qr.innerHTML = "";
  var qrResim = el("img", { alt: T("a.ayarlar.eslestirmeQrKodu") });
  qr.appendChild(qrResim);
  // QR sadece yerel belirteçle verilir (sunucu/istekler.js, S4)
  if (baglanti.yerelBelirtec) baglanti.yerelBelirtec(function (b) { qrResim.src = "/eslestirme-qr.svg?t=" + Date.now() + "&y=" + encodeURIComponent(b || ""); });
  if (aciklama) {
    aciklama.innerHTML = "";
    aciklama.appendChild(agUyari());
    // QR'ın ne için olduğu (Z-8): başlık + nasıl okutulacağı
    aciklama.appendChild(el("b", { metin: T("a.ayarlar.yeniTelefonEslestir") }));
    aciklama.appendChild(el("div", { sinif: "bilgi", metin: T("a.ayarlar.telefonunKamerasiylaOkut") }));
    var kodYazi = el("div", { sinif: "eslesme-kod" }, [T("a.ayarlar.kameraOkumazsaTelefonaYazilacak"), el("b", { sinif: "p-secilir", metin: "…" })]);
    aciklama.appendChild(kodYazi);
    aciklama.appendChild(Parca.dugme({ yazi: T("a.ayarlar.koduYenile"), simge: "tekrar", sadeceSimge: true, sinif: "ust-bosluk", tikla: function () { yenile(); } }));
    baglanti.gonder({ tip: "eslestirmeAdresi" });
  }
}
// ---- Yedek (6b; sunucu/yedek.js) ----
// Bilgisayarda: bütün kullanıcı verisi tek sıkıştırılmış dosya (.yedek), otomatik yedeklerin listesi, tek tıkla geri yükleme
// (sunucu hazırlar, program kendini yeniden başlatır). Telefonda: sadece panel ayarlarının eski biçimdeki .json yedeği.
// Eski biçimdeki .json yedek (sürüm 1, sunucu tanımları "sunucu" alanında) aşağıdaki eski yoldan yüklenmeye devam eder.
var YEDEK_DURUM = null, YEDEK_PARCA = 4 * 1024 * 1024, YEDEK_EN_BUYUK = 100 * 1024 * 1024;
function yedekBoyut(n) { return n >= 1048576 ? Dil.sayi(n / 1048576, 1) + " MB" : Math.max(1, Math.round((n || 0) / 1024)) + " KB"; }
function yedekTarih(z) { return new Date(z).toLocaleString(Dil.aktif(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); }
function yedekCiz(iste) {
  var k = $("yedekListe"); if (!k) return;
  k.innerHTML = "";
  if (!pcPencere()) return;
  if (iste) baglanti.gonder({ tip: "yedekDurum" });
  if (!YEDEK_DURUM) return;
  YEDEK_DURUM.liste.forEach(function (y) {
    var ad = yedekTarih(y.zaman);
    k.appendChild(Parca.satir({ simge: y.tur === "once" ? "geriAl" : "saat", ad: ad,
      alt: (y.tur === "once" ? T("a.ayarlar.geriYuklemedenOnce") : T("a.ayarlar.otomatik")) + " · " + yedekBoyut(y.boyut),
      sag: Parca.dugme({ yazi: T("a.ayarlar.geriYukle"), tikla: function () { yedekYukleSor(ad, function () { return baglanti.gonder({ tip: "yedekGeriDon", id: y.id }); }); } }) }));
  });
  k.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarlar.yedekKlasoru", { boyut: yedekBoyut(YEDEK_DURUM.toplam) }) }));
}
function yedekYukleSor(ad, gonder) {
  onayIste(T("h.genel.yedegiYukle"), T("a.ayarlar.yedekYukleMetin", { ad: ad }), T("a.ayarlar.yukle"), function () {
    if (!gonder()) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  });
}
// Büyük dosya parça parça gider (WebSocket mesaj sınırı); sunucu parçaları birleştirir
function yedekParcaGonder(u) {
  var s = ""; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  var b = btoa(s), toplam = Math.max(1, Math.ceil(b.length / YEDEK_PARCA));
  for (var n = 0; n < toplam; n++) if (!baglanti.gonder({ tip: "yedekYukle", parca: n, toplam: toplam, veri: b.slice(n * YEDEK_PARCA, (n + 1) * YEDEK_PARCA) })) return false;
  return true;
}
baglanti.on("yedekDurum", function (m) { YEDEK_DURUM = m; yedekCiz(); });
baglanti.on("yedekSonuc", function (m) {
  if (!m.ok) return toast(m.hata || T("a.ayarlar.yedekYuklenemedi"));
  var eksik = m.eksik ? " " + T("a.ayarlar.eksikResim", { sayi: m.eksik }) : "";
  Parca.bilgi(T("a.ayarlar.yedekYuklendi"), (m.yeniden ? T("a.ayarlar.programSimdiYenidenBasliyor") : T("a.ayarlar.programiKapatipAcincaYedekteki")) + eksik);
});
baglanti.on("yedekDosya", function (m) {
  var b = atob(m.veri), u = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  var adres = URL.createObjectURL(new Blob([u], { type: "application/gzip" }));
  var a = el("a", { href: adres, download: m.ad || "yongastream-yedek.yedek" });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(adres); }, 10000);
});
$("yedekAl").onclick = function () {
  if (pcPencere()) { if (!baglanti.gonder({ tip: "yedekIndir" })) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return; }
  var temiz = JSON.parse(JSON.stringify(V));
  (temiz.ekranlar.liste || []).forEach(function (e) { delete e.arkaplanOnizleme; });
  if (temiz.ekranlar.genel) delete temiz.ekranlar.genel.logoOnizleme;
  var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(temiz, null, 2)], { type: "application/json" })), download: "yongastream_yedek.json" });
  document.body.appendChild(a); a.click(); a.remove();
};
$("yedekYukle").onchange = function () {
  var f = this.files && this.files[0]; if (!f) return;
  this.value = "";
  if (f.size > YEDEK_EN_BUYUK) return toast(T("a.ayarlar.buDosyaBirYongastream"));
  var r = new FileReader();
  r.onload = function () {
    var u = new Uint8Array(r.result);
    // Yeni biçim (sıkıştırılmış .yedek): sunucu açar, denetler, geri yükler
    if (u.length > 2 && u[0] === 0x1f && u[1] === 0x8b) {
      if (!pcPencere()) return toast(T("a.ayarlar.buYedekBilgisayardakiProgramdan"));
      return yedekYukleSor(f.name, function () { return yedekParcaGonder(u); });
    }
    try {
      var y = JSON.parse(new TextDecoder().decode(u));
      if (!yedekGecerli(y)) throw new Error("biçim"); // dil-tr
      var sv = y.sunucu && typeof y.sunucu === "object" ? y.sunucu : null; delete y.sunucu;
      if (sv && pcPencere()) return onayIste(T("h.genel.yedegiYukle"), T("a.ayarlar.makrolarProgramBaglamalariBaslat"), T("a.ayarlar.yukle"), function () { yedekPaneliYukle(y); yedekSunucuYukle(sv); });
      yedekPaneliYukle(y);
    } catch (e) { toast(T("a.ayarlar.buDosyaBirYongastream")); }
  };
  r.readAsArrayBuffer(f);
};
// Eski biçimdeki (.json) yedeğin biçim denetimi (sunucu da ayrıca denetler: komutlar.js vGecerli): bilinen alanların türü yanlışsa yüklenmez
function yedekGecerli(y) {
  if (!y || typeof y !== "object" || Array.isArray(y) || y.surum !== 1 || !Array.isArray(y.sayfalar) || !y.ekranlar || typeof y.ekranlar !== "object") return false;
  if (!y.sayfalar.every(function (p) { return p && typeof p === "object" && !Array.isArray(p); })) return false;
  var diziler = ["cihazlar", "sablonlar", "otomasyonlar", "kutuphane", "kategoriler", "gizliGruplar", "kameralar", "cihazGruplari"];
  var nesneler = ["duzenler", "taslaklar", "gorunum", "izgara"];
  for (var i = 0; i < diziler.length; i++) if (y[diziler[i]] !== undefined && !Array.isArray(y[diziler[i]])) return false;
  for (var j = 0; j < nesneler.length; j++) { var n = y[nesneler[j]]; if (n !== undefined && (!n || typeof n !== "object" || Array.isArray(n))) return false; }
  return true;
}
function yedekPaneliYukle(y) {
      V = vDuzelt(y); ekranGoc(V.ekranlar); if (!V.cihazlar) V.cihazlar = varsayilan().cihazlar; ["duzenler", "taslaklar"].forEach(function (k) { if (!V[k]) V[k] = {}; }); if (!V.kutuphane) V.kutuphane = []; if (!V.gorunum) V.gorunum = { canliYeri: "dugme" }; kaydet(); taslak = null; aktifSayfa = V.sayfalar[0].id; deckCiz(); toast(T("a.ayarlar.yedekYuklendi"));
}
// Sunucudaki tanımlar her zamanki kaydetme mesajlarıyla gider: sunucu "sadece bilgisayar" denetimini ve her adımın doğrulamasını yapar
function yedekSunucuYukle(sv) {
  var g = function (m) { if (!baglanti.gonder(m)) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); };
  if (sv.makrolar && Array.isArray(sv.makrolar.liste)) g({ tip: "makrolarKaydet", liste: sv.makrolar.liste, kontroller: Array.isArray(sv.makrolar.kontroller) ? sv.makrolar.kontroller : [] });
  if (sv.programlar && typeof sv.programlar === "object") g({ tip: "programTanimKaydet", otoGecis: !!sv.programlar.otoGecis, baglar: sv.programlar.baglar || [], modlar: sv.programlar.modlar || [], modEsleme: sv.programlar.modEsleme || [] });
  if (Array.isArray(sv.baslat)) g({ tip: "baslatKaydet", liste: sv.baslat });
  if (Array.isArray(sv.sayaclar)) g({ tip: "sayacKaydet", liste: sv.sayaclar });
}
// Bilgisayarda: "Verileri sıfırla" (gold 13; sunucu/yedek.js + yedek-ortak.js): önce otomatik yedek, program yeniden başlar ve ilk kurulum
// hâlinde açılır (sertifika kalır, telefonlar kodla yeniden eşleşir). Sunucusuz tasarım önizlemesinde eski yol: sadece bu sayfanın paneli.
$("sifirla").onclick = function () {
  if (pcPencere()) return onayIste(T("h.genel.verileriSifirla"), T("a.ayarlar.verileriSifirlaMetin"), T("a.ayarlar.sifirla"), function () {
    toast(T(baglanti.gonder({ tip: "verileriSifirla" }) ? "a.ayarlar.sifirlaHazirlaniyor" : "a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  });
  onayIste(T("h.genel.herSeyiSifirla"), T("a.ayarlar.butunDugmelerSayfalarSablonlar"), T("a.ayarlar.evetDevam"), function () {
    onayIste(T("a.ayarlar.sonOnay"), T("a.ayarlar.buGeriAlinamazGercekten"), T("a.ayarlar.sifirla"), sifirlaGercek);
  });
};
baglanti.on("sifirlaSonuc", function (m) {
  if (!m.ok) return;
  var kalan = Array.isArray(m.izinKaldi) ? m.izinKaldi : []; // izni platformda bitirilemeyen hesaplar
  Parca.bilgi(T("h.genel.verileriSifirla"), (kalan.length ? T("a.ayarlar.sifirlaIzinKaldi", { ad: kalan.join(", ") }) : T("a.ayarlar.sifirlaYenidenBasliyor")) + (m.hamKopya ? " " + T("a.ayarlar.sifirlaHamKopya") : ""));
});
function sifirlaGercek() {
  V = varsayilan(); ekranGoc(V.ekranlar); kaydet(); taslak = null; aktifSayfa = V.sayfalar[0].id; deckCiz(); toast(T("a.ayarlar.herSeySifirlandi"));
  if (aktifBolum === "ayar" || aktifBolum === "duzen") bolumAc(aktifBolum);
}

// ---- Ayarlar → Genel → OBS bağlantısı (sadece bilgisayar). Varsayılan: OBS'in kendi ayarından otomatik.
// Şifre bilgisayardaki sunucuda kalır; buraya sadece "var / yok" bilgisi gelir. ----
var obsAyarSon = null;
function obsBaglantiCiz() {
  var k = $("obsBaglantiIcerik"); if (!k) return;
  if (!GERCEK_MOD) { k.textContent = ""; k.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarlar.ornekVeriModuObs") })); return; }
  if (!baglanti.kimlik || !baglanti.kimlik.yerel) return;
  baglanti.gonder({ tip: "obsAyar" });
  if (!obsAyarSon) { k.textContent = ""; k.appendChild(Parca.yukleniyor(3, T("a.ayarlar.okunuyor"))); }
}
function obsBaglantiDoldur(m) {
  obsAyarSon = m;
  var k = $("obsBaglantiIcerik"); if (!k) return;
  if (k.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return; // yazarken silinmesin
  k.textContent = "";
  var b = m.bulunan;
  // Durum rozeti (Parca.rozet); hata nedeni rozetin altında uyarı satırı
  k.appendChild(el("div", { sinif: "rozet-satir" }, [m.bagli ? Parca.rozet(T("a.ayarlar.bagli"), "iyi", true) : Parca.rozet(T("a.ayarlar.bagliDegil"), "kotu", true)]));
  if (!m.bagli && m.hata) k.appendChild(el("p", { sinif: "bilgi uyari", metin: m.hataAnahtar ? T(m.hataAnahtar) : m.hata }));
  if (!m.bagli) k.appendChild(obsBaglaDugmesi());
  if (m.otomatik && !b) k.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.ayarlar.obsInWebsocketAyari") }));
  else if (m.otomatik && !b.acik) k.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.ayarlar.obsTeWebsocketKapali") }));
  var otoA = Parca.anahtar({ yazi: m.otomatik && b ? T("a.ayarlar.obsOtomatikBulPort", { port: b.port }) : T("a.ayarlar.obsOtomatikBul"), acik: m.otomatik, degisince: function (a) { elle.classList.toggle("gizli", a); } }), oto = otoA.girdi;
  var adresA = Parca.alan({ etiket: T("a.ayarMenusu.adres"), deger: m.adres || "ws://127.0.0.1:4455" }), adres = adresA.girdi;
  var sifreA = Parca.alan({ etiket: T("a.ayarlar.sifre"), tur: "password", yerTutucu: m.sifreVar ? T("a.ayarlar.kayitliDegistirmekIcinYaz") : T("a.ayarlar.obsWebsocketSifresi") }), sifre = sifreA.girdi;
  var elle = el("div", { sinif: oto.checked ? "gizli" : "" }, [adresA, sifreA]);
  k.appendChild(otoA);
  k.appendChild(elle);
  // Ayrı ayar: değişince hemen kaydedilir (Kaydet düğmesini beklemez)
  k.appendChild(Parca.anahtar({ yazi: T("a.ayarlar.obsIProgramlaBirlikte"), acik: !!m.birlikteAc, degisince: function (a) { baglanti.gonder({ tip: "obsBirlikteAc", acik: a }); } }));
  if (m.uzakSifresiz) k.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.ayarlar.obsBaskaBirBilgisayarda") }));
  if (m.kayitHata) k.appendChild(el("p", { sinif: "bilgi uyari", metin: m.kayitHata }));
  k.appendChild(el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ayarlar.kaydetVeYenidenBaglan"), tur: "ana", tikla: function () {
    var v = { tip: "obsAyarKaydet", otomatik: oto.checked, adres: adres.value.trim() };
    if (sifre.value) v.sifre = sifre.value;
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    baglanti.gonder(v); toast(T("a.ayarlar.obsEYenidenBaglaniliyor"));
  } })]));
}
baglanti.on("obsAyar", obsBaglantiDoldur);
// ---- "OBS'i bağla" (gold 13; sunucu/ilk-acilis.js obsBagla): karşılamanın OBS adımı ve Ayarlar → OBS bağlantısı aynı düğme.
// OBS'in kendi ayar dosyasında WebSocket'i açar, şifre boşsa güçlü şifre yazar (sadece bilgisayar; şifre buraya hiç gelmez).
// OBS kurulu değilse resmî indirme sayfası tarayıcıda açılır (program kendisi indirmez). Son sonuç kart yeniden çizilse de görünür.
var OBS_INDIRME = "https://obsproject.com/download", OBS_BAGLA_SON = null;
var OBS_BAGLA_YAZI = { baglandi: "a.ayarlar.obsBaglaAciliyor", hazir: "a.ayarlar.obsBaglaZatenAcik", sifresiz: "a.ayarlar.obsBaglaSifresiz", acik: "a.ayarlar.obsBaglaKapat", yok: "a.ayarlar.obsBaglaYok",
  bozuk: "a.ayarlar.obsBaglaBozuk", kuru: "a.ayarlar.obsBaglaKuru", yetki: "a.ayarlar.obsBaglaYetki", hata: "a.ayarlar.obsBaglaHata" };
function obsBaglaDurumYaz(d) {
  var m = OBS_BAGLA_SON; d.className = "bilgi"; d.textContent = "";
  if (!m || Date.now() - m.zaman > 120000) return;
  var iyi = m.durum === "baglandi" || m.durum === "hazir";
  d.className = "bilgi " + (iyi ? "p-yazi-iyi" : "uyari");
  d.textContent = T(OBS_BAGLA_YAZI[m.durum] || OBS_BAGLA_YAZI.hata) + (m.durum === "baglandi" && !m.obsAcildi ? " " + T("a.ayarlar.obsBaglaSenAc") : "");
}
function obsBaglaDugmesi() {
  var d = el("p", { sinif: "bilgi", role: "status" });
  obsBaglaDurumYaz(d);
  return el("div", { sinif: "obs-bagla" }, [Parca.dugme({ yazi: T("a.ayarlar.obsIBagla"), tur: "ana", tikla: function () {
    OBS_BAGLA_SON = null; d.className = "bilgi"; d.textContent = T("a.ayarlar.okunuyor");
    if (!baglanti.gonder({ tip: "obsBagla" })) { d.textContent = ""; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
  } }), d]);
}
baglanti.on("obsBaglaSonuc", function (m) {
  OBS_BAGLA_SON = { durum: String(m.durum || "hata"), obsAcildi: !!m.obsAcildi, zaman: Date.now() };
  if (m.durum === "yok") window.open(OBS_INDIRME, "_blank", "noopener");
  if (m.durum === "baglandi" || m.durum === "hazir" || m.durum === "sifresiz") { krsObsBagli = true; if (!$("karsilama").classList.contains("gizli")) krsCiz(); }
  document.querySelectorAll(".obs-bagla .bilgi").forEach(obsBaglaDurumYaz);
});
// ---- Sorun bildir (8b; sunucu/sorun-bildir.js) ----
// Sunucu raporu hazırlar ve süzer (sadece bilgisayar). Önce ne gideceğinin özeti; "Kaydet" programın kaydetme penceresini açar
// (masaustu/ana.mjs "rapor-kaydet": İndirilenler'de açılır, yeri kullanıcı seçer, sonra klasör gösterilir). Programın penceresi
// dışında (BASLAT.bat ile tarayıcıda) tarayıcı İndirilenler'e indirir. Telefonda kart görünmez (pc-yalniz), sunucu da reddeder.
var SORUN_ISTEK = 0;
(function sorunKur() {
  var yer = $("sorunYer"); if (!yer) return;
  yer.appendChild(el("div", { sinif: "satir" }, [Parca.dugme({ yazi: T("sunucu.bolum.sorun"), sinif: "tam-genis", tikla: function () {
    if (!pcPencere()) return;
    SORUN_ISTEK = Date.now();
    if (!baglanti.gonder({ tip: "sorunRapor", istek: SORUN_ISTEK })) { SORUN_ISTEK = 0; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
  } })]));
})();
// Hazır rapor: "bu dosyada ne var" özeti + Kaydet (sorun raporu ve güvenlik raporu aynı pencere ve kaydetme yolu; V §8)
function raporPenceresi(baslik, m) {
  if (!m.ok) return toast(m.hata || T("a.ayarlar.raporHazirlanamadi"));
  Parca.pencere({ baslik: baslik, icerik: (m.ozet || []).map(function (o) { return Parca.satir({ simge: o.simge, ad: o.ad, alt: o.alt }); }),
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }, { yazi: T("a.ayarMenusu.kaydet"), tur: "ana", simge: "kaydet", tikla: function () { raporKaydet(m); } }] });
}
baglanti.on("sorunRapor", function (m) {
  if (!SORUN_ISTEK || m.istek !== SORUN_ISTEK) return;
  SORUN_ISTEK = 0;
  raporPenceresi(T("sunucu.bolum.sorun"), m);
});
baglanti.on("guvenlikRaporu", function (m) {
  if (!GUVENLIK_ISTEK || m.istek !== GUVENLIK_ISTEK) return;
  GUVENLIK_ISTEK = 0;
  raporPenceresi(T("sunucu.bolum.guvenlikRaporu"), m);
});
function raporKaydet(m) {
  var M = window.yongaMasaustu;
  if (M && typeof M.raporKaydet === "function") {
    return M.raporKaydet(m.ad, m.metin).then(function (s) {
      if (s === "kaydedildi") kaydedildi(T("a.ayarlar.raporKaydedildi")); else if (s !== "vazgecti") toast(T("a.ayarlar.raporKaydedilemedi"));
    }, function () { toast(T("a.ayarlar.raporKaydedilemedi")); });
  }
  var adres = URL.createObjectURL(new Blob([m.metin], { type: "text/plain;charset=utf-8" }));
  var a = el("a", { href: adres, download: m.ad });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(adres); }, 10000);
}

// OBS bağlanınca/kopunca kart güncellensin
baglanti.on("baglanti", function () { if (aktifBolum === "ayar" && ayarGrup === "genel") obsBaglantiCiz(); });
baglanti.on("kimlik", function () { if (aktifBolum === "ayar") { obsBaglantiCiz(); yedekCiz(true); } surumSatiriCiz(); });
// Ayarlar'ın en altında sürüm satırı. Bu sayfa ilk bağlandığı programın sürümüyle açıldı (arayüz bilgisayardan gelir);
// sonradan başka sürümdeki bir bilgisayara bağlandıysa ikisi birden yazılır.
var sayfaSurumu = "";
function surumSatiriCiz() {
  var k = baglanti.kimlik, b = k && k.surum; if (!b) return;
  if (!sayfaSurumu) sayfaSurumu = b;
  var s = $("ayarSurum");
  s.textContent = b === sayfaSurumu ? T("a.ayarlar.surumSatiri", { surum: b }) : T("a.ayarlar.surumIkili", { buCihaz: sayfaSurumu, bilgisayar: b });
  // Aşama ibaresi ("beta"; tek kaynağı package.json "yongaAsama", sunucudan gelir): sürümün yanında rozet
  if (k.asama === "beta") s.append(" ", Parca.rozet(T("a.ayarlar.asamaBeta")));
}

// Tasarım vitrini ve Bitig kurulum paketine ve yayın kopyasına girmez (package.json build.files) ve telefonda açılmaz. Rehber'deki
// maddesi (iki bağlantı + açıklaması) baştan gizli gelir (index.html class="gizli"), sadece sayfa varsa görünür. Silinmez, gizli kalır:
// Rehber araması maddeleri yeniden dizdiği için silinen madde geri gelip olmayan sayfaya götürüyordu (0.6.4 hatası); arama gizliyi saymaz.
(function vitrinVarMi() {
  var m = document.getElementById("r-tasarim"); if (!m || !window.fetch) return;
  fetch("/vitrin.html", { method: "HEAD", cache: "no-store" }).then(function (y) { if (y.ok) m.classList.remove("gizli"); }).catch(function () {});
})();

// Rehber: maddeler başlıklar altında gruplanır, üstte arama kutusu (yazdıkça uymayan maddeler gizlenir)
(function rehberDuzenle() {
  var kap = document.querySelector(".ayar-grup.rehber"); if (!kap) return;
  var GRUPLAR = [[T("h.rehber.guvenlikVeRiskler"), T("a.ayarlar.baslarkenVeGuvenlik")], [T("h.rehber.panelDugmelerNasilCalisir"), T("a.ayarlar.panelVeTelefondaGezinme")],
    [T("a.ayarlar.makroPaneliKisayol"), T("a.ayarlar.makroPaneli")], [T("sunucu.bolum.sayaclar"), T("a.ayarlar.yayinAraclari")], [T("a.ayarlar.sahneSablonlari"), T("a.ayarlar.sahneProgramVeCihaz")],
    [T("a.ayarlar.guvenlikEslesmis"), T("a.ayarlar.guvenlikVeKurulum")], [T("a.ayarlar.kameralarVeTamEkran"), T("a.ayarlar.dugmelerVeSahneler")], [T("a.ayarlar.duzenleyiciBilgisayarda"), T("a.ayarlar.duzenleyiciVeCihazlar")],
    [T("h.rehber.ekranlarVeSosyalBant"), T("a.ayarlar.ekranlarObsVeSes")], [T("h.rehber.ayarlarSekmesi"), T("a.ayarlar.ayarlarVeSorunGiderme")]];
  var maddeler = [].slice.call(kap.querySelectorAll(":scope > details")), basliklar = [];
  maddeler.forEach(function (d) {
    var yazi = d.querySelector("summary").textContent;
    GRUPLAR.forEach(function (g) { if (yazi.indexOf(g[0]) === 0) { var h = el("h3", { sinif: "rehber-baslik", metin: g[1], "data-sira": maddeler.indexOf(d) }); d.before(h); basliklar.push(h); } });
  });
  var yer = $("rehberAraYer"); if (!yer) return;
  // Arama (Z3-33): Türkçe harfler harfsiz de eşleşir (baglanti = bağlantı), kelimelerden biri tutması yeter (uzun kelimede kökü:
  // "baglarim" → "bagla"), başlığında geçen ve çok kelime tutan madde üstte; hiçbiri tutmazsa "bulunamadı".
  var sade = function (s) { return String(s || "").toLocaleLowerCase(Dil.aktif()).replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, ""); };
  var ilkSira = maddeler.slice(), metinler = maddeler.map(function (d) { return { tum: sade(d.textContent), bas: sade(d.querySelector("summary").textContent) }; });
  var yok = el("p", { sinif: "bilgi gizli", role: "status" });
  yer.appendChild(Parca.alan({ etiket: T("a.ayarlar.rehberdeAra"), etiketGizli: true, tur: "search", yerTutucu: T("a.ayarlar.rehberdeAra"), enFazla: 60, degisince: function (v) {
    var tam = sade(v).split(/[^a-z0-9]+/).filter(function (k) { return k.length >= 3; });
    var kelimeler = tam.map(function (k) { return k.length > 5 ? k.slice(0, 5) : k; });
    // Kök tutarsa 1, kelimenin tamamı tutarsa +2; başlıkta geçen ayrıca +3 (tamamı) / +2 (kökü)
    var puan = metinler.map(function (m, i) {
      if (maddeler[i].classList.contains("gizli")) return 0; // bu kopyada olmayan madde (ör. tasarım vitrini) aramada da çıkmaz
      return kelimeler.reduce(function (t, k, i) {
        if (m.tum.indexOf(k) < 0) return t;
        return t + 1 + (m.tum.indexOf(tam[i]) >= 0 ? 2 : 0) + (m.bas.indexOf(tam[i]) >= 0 ? 3 : m.bas.indexOf(k) >= 0 ? 2 : 0);
      }, 0);
    });
    var sira = kelimeler.length ? ilkSira.map(function (d, i) { return [d, puan[i], i]; }).sort(function (a, b) { return b[1] - a[1] || a[2] - b[2]; }).map(function (x) { return x[0]; }) : ilkSira;
    sira.forEach(function (d) { kap.appendChild(d); }); // aramada puana göre, boşken ilk sırasıyla (başlıklar yerine döner)
    if (!kelimeler.length) basliklar.forEach(function (h) { var i = +h.dataset.sira; ilkSira[i].before(h); });
    var bulunan = 0;
    ilkSira.forEach(function (d, i) { d.hidden = !!kelimeler.length && !puan[i]; if (kelimeler.length && puan[i]) { d.open = bulunan === 0; bulunan++; } });
    basliklar.forEach(function (h) { h.hidden = !!kelimeler.length; });
    yok.textContent = T("a.ayarlar.rehberdeBulunamadi", { ara: (v || "").trim() });
    yok.classList.toggle("gizli", !kelimeler.length || bulunan > 0);
  } }));
  yer.appendChild(yok);
})();

// ---- Dil (MAKRO-PLAN.md §18; çekirdek dil/dil.js) ----
// Program dili: ortak ayar V.dil ("oto" = her cihaz kendi sistem dili, ya da bir dil kodu → bütün cihazlar). Bilgisayar ya da Sahip değiştirir.
// Bu cihazın dili: sadece bu tarayıcıda saklanır ("" = programla aynı).
// Dil değişince (bu cihazda, ya da bilgisayarın seçimi değişince bütün cihazlarda) arayüz temiz yeniden kurulur: sayfa yenilenir,
// her yazı, ipucu (title/placeholder/aria-label), widget adı ve çizilmiş bölüm yeni dilde gelir; bağlantı yeni dille kurulur.
// Açık bölüm (yongastream_bolum) ve kaydırma yeri korunur. Açık pencere, yazılan kutu ya da kaydedilmemiş Ekranlar
// değişikliği varsa yenileme onlar bitene kadar bekler (yarım iş kaybolmasın).
// Her dilin yanında bayrağı (motifler.js bayrak; tanımı olmayan dil bayraksız). "Sistem dili / programla aynı" seçeneklerinde bayrak yok.
function dilSecenekleri() {
  return Dil.diller().map(function (d) { return [d.kod, d.ad, function () { return bayrak(d.kod); }]; });
}
// Çeviri uyarısı (DL, karar 14.12): Türkçe dışındaki her dilde (İngilizce dahil) dil seçiminin altında ve ilk açılış karşılamasında tek satır.
// Programda ayrı geri bildirim yolu yok: adres. Türkçede null.
var GERI_BILDIRIM_ADRESI = "contact@yongasoft.com";
function ceviriUyarisi() {
  if (Dil.aktif() === Dil.ANA) return null;
  var n = Parca.kisaNot(T("ayar.dil.ceviriUyarisi", { adres: GERI_BILDIRIM_ADRESI }), { secilir: true });
  n.classList.add("ceviri-uyarisi");
  return n;
}
function dilAyarCiz() {
  var k = $("dilIcerik"); if (!k) return;
  k.innerHTML = "";
  var cihazK = $("dilCihazIcerik"); if (cihazK) cihazK.innerHTML = ""; // cihazın kendi dili Görünüm kartında (Z7 D)
  var uzak = document.body.classList.contains("uzak");
  var tanim = !uzak || !!(baglanti.kimlik && baglanti.kimlik.tanim);
  if (tanim) k.appendChild(Parca.alan({ etiket: T("ayar.dil.program"), deger: V.dil || "oto",
    secenekler: [["oto", T("ayar.dil.oto")]].concat(dilSecenekleri()),
    degisince: function (v) {
      // Hemen gönderilir; yeni dili taşıyan kayıt onaylanınca (yolda başka kayıt varsa onun ardından, en geç 8 sn) bu cihaz yenilenir.
      // Yeni seçim önce bu cihazda saklanır; yoksa yenilenen sayfa eski dilde açılıp sonra yarım geçerdi.
      V.dil = v; kaydet(); clearTimeout(ayarGonderZ); ayarGonder();
      var bitti = false, yenile = function (zorla) {
        if (bitti || (!zorla && (ayarGonderimde || ayarKirli || bekleyenAyar))) return;
        bitti = true; Dil.pcSecimiKoy(v); dilIcinYenile(true);
      };
      baglanti.on("ayarlarKaydedildi", function () { setTimeout(yenile, 0); }); setTimeout(function () { yenile(true); }, 8000);
    } }));
  var cu = ceviriUyarisi();
  if (tanim && cu) k.appendChild(cu);
  if (uzak && cihazK) {
    cihazK.appendChild(Parca.alan({ etiket: T("ayar.dil.cihaz"), deger: Dil.cihazSecimi(),
      secenekler: [["", T("ayar.dil.programlaAyni")], ["oto", T("ayar.dil.cihazSistem")]].concat(dilSecenekleri()),
      degisince: function (v) { Dil.cihazSecimiKoy(v); dilIcinYenile(true); } }));
    if ((cu = ceviriUyarisi())) cihazK.appendChild(cu);
  }
}
// Bilgisayarın seçimi her ayar mesajıyla gelir; değiştiyse bu cihaz da (programla aynıysa) yeni dile geçer
baglanti.on("ayarlar", function (m) { if (m && m.V) Dil.pcSecimiKoy(m.V.dil || "oto"); });
Dil.degisince(function () { dilIcinYenile(false); });
var DIL_KAYDIRMA = "yongastream_dilKaydirma", dilYenileZ = null;
function dilIcinYenile(hemen) {
  clearTimeout(dilYenileZ);
  var mesgul = function () {
    if (hemen) return false;
    var a = document.activeElement;
    var acik = [].some.call(document.querySelectorAll('[aria-modal="true"], .perde'), function (x) { return x.getClientRects().length > 0; });
    return acik || (typeof ekranDegisti !== "undefined" && ekranDegisti) ||
      !!(a && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && !/^(checkbox|radio|range|button)$/.test(a.type))));
  };
  (function dene() {
    if (mesgul()) { dilYenileZ = setTimeout(dene, 2000); return; }
    try {
      var b = $("bolum-" + aktifBolum), k = { b: aktifBolum, w: window.scrollY, m: (document.querySelector("main") || {}).scrollTop || 0, s: b ? b.scrollTop : 0, a: [] };
      document.querySelectorAll(".kaydir-alan, .dz-sol, .dz-sag").forEach(function (x) { k.a.push(x.scrollTop); });
      sessionStorage.setItem(DIL_KAYDIRMA, JSON.stringify(k));
    } catch (e) { /* kaydırma yeri önemsiz */ }
    location.reload();
  })();
}
// Dil için yenilendiyse kaydırma yerine dön (bölüm yongastream_bolum ile zaten açılır; ekran çizilince)
(function () {
  var k = null; try { k = JSON.parse(sessionStorage.getItem(DIL_KAYDIRMA) || "null"); sessionStorage.removeItem(DIL_KAYDIRMA); } catch (e) { k = null; }
  if (!k) return;
  var uygula = function () {
    if (k.b !== aktifBolum) return;
    window.scrollTo(0, k.w || 0);
    var m = document.querySelector("main"), b = $("bolum-" + k.b);
    if (m) m.scrollTop = k.m || 0; if (b) b.scrollTop = k.s || 0;
    document.querySelectorAll(".kaydir-alan, .dz-sol, .dz-sag").forEach(function (x, i) { if (k.a && k.a[i] != null) x.scrollTop = k.a[i]; });
  };
  [400, 1200].forEach(function (ms) { setTimeout(uygula, ms); });
})();
