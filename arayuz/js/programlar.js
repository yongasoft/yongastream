// yongastream · programlar.js · Program bağlama, modlar, otomatik geçiş (MAKRO-PLAN.md 3.2 ve 3.2b; aşama 4a)
"use strict";
// =====================================================================
// PROGRAM BAĞLAMA VE MODLAR
//   Makro ekranına (tur:"makro" sayfası) bir ya da birden çok program bağlanır; program dosya adıyla tanınır (photoshop.exe),
//   isteğe bağlı "pencere başlığında şu kelime" şartı vardır. Tanımlar sunucuda veri/baglamalar.json'da; sadece bilgisayardaki
//   sayfa görür ve değiştirir (sunucu telefondan gelen yazma isteğini reddeder).
//   Modlar: her mod bazı makro ekranlarını içerir. Etkin mod sunucudadır; bütün cihazlara "makroMod" ile aynı anda gelir.
//   Telefona program adı ya da pencere başlığı GELMEZ: sadece mod adları/ekran listeleri ve otomatik geçişte "şu ekranı aç".
//   Cihaza "sadece şu ekranı göster" görevi verildiyse (sayfa ataması ya da kilit) mod ve otomatik geçiş o cihazı etkilemez.
//   İstisna PROGRAM GEÇİŞİ düğmesi (aşama 4d, görev "programGecis"): basınca açık programların adı ve simgesi sadece bu cihaza,
//   sadece o an istenince gelir (pencere başlığı hiç gelmez). Seçince sunucuya sadece listedeki kısa ömürlü kimlik gider.
// =====================================================================
var PROG = { yuklendi: false, surum: null, otoGecis: false, baglar: [], modlar: [], modEsleme: [], kendiExe: "" }; // sadece bilgisayarda dolar
var MOD = { modlar: [], etkin: "" };                     // bütün cihazlarda
var progBulunamayan = {}, progKontrolZaman = 0;

function progYerel() { return !!(baglanti.kimlik && baglanti.kimlik.yerel); }
function progGonder(m) { return typeof baglanti.gonder === "function" && baglanti.gonder(m); }
// Tek cevap bekleyen istekler (Yakala, listeler, kısayol çözme): cevap tipi → bekleyen işlevler
var progBekleyen = {};
function progIste(mesaj, cevapTip, fn) {
  (progBekleyen[cevapTip] = progBekleyen[cevapTip] || []).push(fn);
  if (!progGonder(mesaj)) { progBekleyen[cevapTip] = []; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}
["ondekiCevap", "programListesi", "programCozSonuc", "tarayiciListesi", "programSimgesi"].forEach(function (t) {
  baglanti.on(t, function (m) { var l = progBekleyen[t] || []; progBekleyen[t] = []; l.forEach(function (f) { f(m); }); });
});

function modBul(id) { return MOD.modlar.filter(function (m) { return m.id === id; })[0] || null; }
function makroSayfalari() { return V.sayfalar.filter(function (p) { return sayfaTuru(p) === "makro"; }); }
function sayfaAdi(id) { return (V.sayfalar.filter(function (p) { return p.id === id; })[0] || {}).ad || ""; }
function cihazKisitli() { var g = cihazGorevi(); return !!(g && g.kilit) || cihazSayfaListesi(buCihazKaydi()).length > 0; }

// ---- Mod: panelde hangi makro ekranları görünür (ortak.js → gorunurSayfalar) ----
function modSayfaFiltre(liste) {
  var m = modBul(MOD.etkin); if (!m) return liste;
  var f = liste.filter(function (p) { return m.sayfalar.indexOf(p.id) >= 0; });
  return f.length ? f : liste;
}
// Makro panelinin üstündeki mod şeridi (en az bir mod tanımlıysa). Telefondan da bilgisayardan da seçilir.
function modSeritCiz() {
  var k = $("modSerit"); if (!k) return;
  oyunSorGerekirse(); // makro paneli açıkken: öndeki program oyun mu (bir kez sorulur, uyarı oturumda bir kez)
  var goster = aktifBolum === "deck" && panelTuru === "makro" && MOD.modlar.length > 0 && !cihazKisitli();
  k.classList.toggle("gizli", !goster); k.textContent = "";
  if (!goster) return;
  [{ id: "", ad: T("h.hata.hepsi") }].concat(MOD.modlar).forEach(function (m) {
    var secili = m.id === MOD.etkin;
    k.appendChild(el("button", { sinif: secili ? "secili" : "", role: "tab", "aria-selected": String(secili), metin: m.ad, onclick: function () { if (!secili) modSec(m.id); } })); // parca-istisna: mod sekme şeridi
  });
}
function modSec(id) {
  if (!progGonder({ tip: "modSec", id: id })) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
}
baglanti.on("modSecSonuc", function (m) { if (!m.ok) { kayitEkle("hata", "Mod seçilemedi: " + m.hata); toast(m.hata); } });
var modIlk = true;
baglanti.on("makroMod", function (m) {
  var once = MOD.etkin;
  MOD = { modlar: m.modlar || [], etkin: m.etkin || "" };
  if (!modIlk && once !== MOD.etkin && !cihazKisitli()) toast(T("a.programlar.modAd", { ad: (modBul(MOD.etkin) || {}).ad || T("h.hata.hepsi") }));
  modIlk = false;
  // Bulunulan ekran yeni modda yoksa modun ilk ekranına geçilir
  if (panelTuru === "makro" && !cihazKisitli()) {
    var g = gorunurSayfalar();
    if (g.length && !g.some(function (p) { return p.id === aktifSayfa; })) aktifSayfa = g[0].id;
  }
  if (aktifBolum === "deck") deckCiz();
  if (aktifBolum === "duzen") programKartCiz();
});

// ---- Otomatik geçiş: sunucu "şu ekranı aç" der (öndeki programın adı gelmez) ----
baglanti.on("makroGecis", function (m) {
  if (cihazKisitli() || duzenleme || basiliTutuluyor || aktifBolum !== "deck") return;
  var p = V.sayfalar.filter(function (x) { return x.id === m.sayfa; })[0];
  if (!p || sayfaTuru(p) !== "makro" || p.gizli) return;
  if (panelTuru !== "makro") panelTuruAyarla("makro");
  if (aktifSayfa === p.id) { menuSecimiGuncelle(); return; }
  aktifSayfa = p.id; seciliTus = null;
  menuSecimiGuncelle(); deckCiz();
});

// ---- Tanımlar (sadece bilgisayar) ----
baglanti.on("programTanim", function (m) {
  PROG = { yuklendi: true, surum: m.surum, otoGecis: !!m.otoGecis, baglar: m.baglar || [], modlar: m.modlar || [], modEsleme: m.modEsleme || [],
    yoluOkunamayan: m.yoluOkunamayan || [], kendiExe: String(m.kendiExe || "") };
  progKontrolZaman = 0;
  if (aktifBolum === "duzen") programKartCiz();
  if (aktifBolum === "ayar") otoGecisAyarCiz();
});
var progKayitBekleyen = null;
baglanti.on("programKayitSonuc", function (m) {
  var b = progKayitBekleyen; progKayitBekleyen = null;
  if (m.ok) { PROG.surum = m.surum; if (b) b(null); }
  else { kayitEkle("hata", "Program bağlantıları kaydedilemedi: " + m.hata); toast(m.hata); if (b) b(m.hata); }
});
baglanti.on("programKontrol", function (m) {
  progBulunamayan = {}; (m.bulunamayan || []).forEach(function (x) { progBulunamayan[x] = true; });
  if (aktifBolum === "duzen") programKartCiz(true);
});
function tanimKopya() { return JSON.parse(JSON.stringify({ otoGecis: PROG.otoGecis, baglar: PROG.baglar, modlar: PROG.modlar, modEsleme: PROG.modEsleme })); }
function programlariGonder(t, sonra) {
  if (!progYerel()) { toast(T("a.programlar.buAyarSadeceBilgisayardan")); return; }
  if (!PROG.yuklendi) { toast(T("a.programlar.programBaglantilariHenuzYuklenme")); return; }
  // Silinmiş ekranlara ait bağlantılar ve mod ekranları temizlenir
  var var_ = {}; makroSayfalari().forEach(function (p) { var_[p.id] = true; });
  t.baglar = t.baglar.filter(function (b) { return var_[b.sayfa]; });
  t.modlar.forEach(function (m) { m.sayfalar = m.sayfalar.filter(function (id) { return var_[id]; }); });
  if (!progGonder({ tip: "programTanimKaydet", otoGecis: !!t.otoGecis, baglar: t.baglar, modlar: t.modlar, modEsleme: t.modEsleme, temel: PROG.surum })) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return; }
  progKayitBekleyen = function (hata) {
    if (!hata) { PROG.otoGecis = !!t.otoGecis; PROG.baglar = t.baglar; PROG.modlar = t.modlar; PROG.modEsleme = t.modEsleme; progKontrolZaman = 0; }
    if (aktifBolum === "duzen") programKartCiz();
    if (sonra) sonra(hata);
  };
}
function otoGecisDegistir(acik) {
  var t = tanimKopya(); t.otoGecis = !!acik;
  programlariGonder(t, function (h) { if (!h) toast(acik ? T("a.programlar.otomatikGecisAcik") : T("a.programlar.otomatikGecisKapali")); otoGecisAyarCiz(); });
}
// Eski Ayarlar → Genel → Otomatik geçiş kutusu (#ayarOtoGecis) kalktı; aynı anahtar Düzenleyici → Modlar kartında. Kutu yoksa bir şey yapmaz.
function otoGecisAyarCiz() {
  var k = $("ayarOtoGecis"); if (!k) return;
  k.checked = PROG.otoGecis; k.disabled = !PROG.yuklendi || !progYerel();
  k.onchange = function () { otoGecisDegistir(k.checked); };
}

// Ekranda program adı dosya uzantısız (chrome.exe → chrome); tam dosya adı ipucunda ve kayıtta (Z3-42)
function progAdi(exe) { return String(exe || "").replace(/\.exe$/i, ""); }

// ---- Düzenleyici → "Programa göre sayfa" (Z8 madde 18, Öneri A) ----
// Üstte tek anahtar (otomatik geçiş); sayfa ↔ program listesi yalnız anahtar açıkken. Modlar altta, başta kapalı "Sayfa grupları"
// kartında (#dzSayfaGruplari; index.html data-kapali). Kayıt yolu ve tanımlar aynı (programlariGonder); sadece görünüş değişti.
function progCip(t, sil) {
  // yok: program bu bilgisayarda bulunamadı; yolsuz: eski kayıttaki yolu (içinde % olan) okunamadı, yolu yeniden seçilmeli
  var yok = progBulunamayan[t.exe], yolsuz = !yok && (PROG.yoluOkunamayan || []).indexOf(t.exe) >= 0;
  return el("span", { sinif: "prog-cip" + (yok || yolsuz ? " yok" : ""), title: t.yol || t.exe }, [ // dil-tr
    el("span", { metin: progAdi(t.exe) + (t.baslik ? " · “" + t.baslik + "”" : "") }),
    yok || yolsuz ? el("em", { metin: T(yok ? "a.programlar.bulunamadi" : "a.programlar.yoluYenidenSec") }) : null,
    el("button", { type: "button", sinif: "prog-cip-sil", "aria-label": T("a.ayarMenusu.kaldir"), title: T("a.ayarMenusu.kaldir"), metin: "×", onclick: sil })]); // parca-istisna: çipin içindeki küçük kaldır
}
function programKartCiz(kontrolsuz) {
  var k = $("dzProgramaGore"), kg = $("dzSayfaGruplari"); if (!k || !kg) return;
  k.textContent = ""; kg.textContent = "";
  if (!progYerel()) return;
  if (!PROG.yuklendi) { k.appendChild(Parca.yukleniyor(3, T("a.programlar.yukleniyor"))); return; }
  // Bulunamayan programlar arada bir sorulur (tarama birkaç yüz kısayol okur)
  if (!kontrolsuz && (PROG.baglar.length || PROG.modEsleme.length) && Date.now() - progKontrolZaman > 60000) { progKontrolZaman = Date.now(); progGonder({ tip: "programKontrol" }); }
  // Hepsi hazır parçalarla (Parca.satir / anahtar / rozet / dugme / bos); başlıklar kartın küçük başlık kalıbı (.p-merkez-baslik)
  k.appendChild(Parca.anahtar({ yazi: T("a.programlar.otomatikGecis"), acik: PROG.otoGecis, degisince: otoGecisDegistir }));

  var cipler = function (l, sil) { return l.length ? el("div", { sinif: "prog-cipler" }, l.map(function (x) { return progCip(x, function () { sil(x); }); })) : null; };
  var ayni = function (a, b) { return a.exe === b.exe && a.baslik === b.baslik; };

  // Sayfa ↔ program listesi yalnız anahtar açıkken (kapalıyken bağlantı etkisiz; kayıtlı bağlantılar silinmez)
  if (PROG.otoGecis) {
    k.appendChild(el("h3", { sinif: "p-merkez-baslik", metin: T("a.programlar.makroSayfalari") }));
    var sayfalar = makroSayfalari();
    if (!sayfalar.length) k.appendChild(Parca.bos({ simge: "klavye", baslik: T("a.programlar.henuzMakroSayfasiYok"), dugme: { ekleme: true, yazi: T("a.duzenleyici.yeniMakroSayfasi"), tikla: function () { sayfaEkle("makro"); } } }));
    sayfalar.forEach(function (p) {
      var baglar = PROG.baglar.filter(function (b) { return b.sayfa === p.id; });
      k.appendChild(Parca.satir({ simge: "klavye", ad: p.ad,
        alt: cipler(baglar, function (b) { var t = tanimKopya(); t.baglar = t.baglar.filter(function (x) { return !(x.sayfa === b.sayfa && ayni(x, b)); }); programlariGonder(t); }) || T("a.programlar.bagliProgramYok"),
        sag: Parca.dugme({ yazi: T("a.programlar.programBagla"), simge: "arti", sadeceSimge: true, tur: "kucuk", tikla: function () { programBagla(p); } }) }));
    });
  }

  // Sayfa grupları (modlar): etkin olan seçili satır + "Etkin" rozeti; diğerlerinde "Seç"
  [{ id: "", ad: T("h.hata.hepsi") }].concat(PROG.modlar).forEach(function (m) {
    var secili = (MOD.etkin || "") === m.id;
    var ekranlar = m.id ? m.sayfalar.map(sayfaAdi).filter(Boolean).join(", ") : T("a.programlar.butunSayfalar");
    var eslesme = PROG.modEsleme.filter(function (e) { return e.mod === m.id; });
    var alt = eslesme.length ? el("div", {}, [el("div", { sinif: "bilgi", metin: ekranlar }),
      cipler(eslesme, function (e) { var t = tanimKopya(); t.modEsleme = t.modEsleme.filter(function (x) { return !(x.mod === e.mod && ayni(x, e)); }); programlariGonder(t); })]) : ekranlar;
    kg.appendChild(Parca.satir({ simge: "katman", ad: m.ad, alt: alt, secili: secili, sag: [
      secili ? Parca.rozet(T("a.ayarMenusu.etkin"), "iyi", true) : Parca.dugme({ yazi: T("a.programlar.sec"), tur: "kucuk", tikla: function () { modSec(m.id); } }),
      m.id ? Parca.dugme({ yazi: T("a.ayarPanelleri.duzenle"), simge: "kalem", sadeceSimge: true, tur: "kucuk", tikla: function () { modDuzenle(m, false); } }) : null] }));
  });
  kg.appendChild(el("div", { sinif: "satir" }, [
    Parca.dugme({ yazi: T("a.programlar.yeniMod"), simge: "gecis", ekleme: true, tikla: function () { modDuzenle({ id: yeniId(), ad: "", sayfalar: [] }, true); } })]));
}
function programBagla(p) {
  programSec(T("a.programlar.programBaglaAd", { ad: p.ad }), { kelimeli: true, kendisiYok: true }, function (s) {
    var t = tanimKopya();
    if (t.baglar.some(function (b) { return b.sayfa === p.id && b.exe === s.exe && b.baslik === s.baslik; })) return toast(T("a.programlar.buProgramZatenBagli"));
    t.baglar.push({ sayfa: p.id, exe: s.exe, baslik: s.baslik, yol: s.yol || "" });
    programlariGonder(t, function (h) { if (!h) toast(T("a.programlar.ekranBaglandi", { ad: p.ad, exe: progAdi(s.exe) })); });
  });
}

// ---- Mod düzenleme penceresi (sadece bilgisayar) ----
function modDuzenle(asil, yeni) {
  var m = JSON.parse(JSON.stringify(asil));
  var esleme = PROG.modEsleme.filter(function (e) { return e.mod === m.id; }).map(function (e) { return JSON.parse(JSON.stringify(e)); });
  var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.adi"), deger: m.ad || "", enFazla: 30, yerTutucu: T("a.programlar.ornekAdobeYayinNormal") }), ad = adAlan.girdi;
  var ekranKutu = el("div");
  var sayfalar = makroSayfalari();
  if (!sayfalar.length) ekranKutu.appendChild(Parca.bos({ simge: "klavye", baslik: T("a.programlar.henuzMakroSayfasiYok"), dugme: { ekleme: true, yazi: T("a.duzenleyici.yeniMakroSayfasi"), tikla: function () { panelKapat(); sayfaEkle("makro"); } } }));
  sayfalar.forEach(function (p) {
    ekranKutu.appendChild(Parca.onayKutusu({ yazi: p.ad, isaretli: m.sayfalar.indexOf(p.id) >= 0, degisince: function (a) {
      m.sayfalar = m.sayfalar.filter(function (x) { return x !== p.id; }); if (a) m.sayfalar.push(p.id);
    } }));
  });
  var esKutu = el("div", { sinif: "prog-cipler" });
  function esCiz() {
    esKutu.textContent = "";
    esleme.forEach(function (e, i) { esKutu.appendChild(progCip(e, function () { esleme.splice(i, 1); esCiz(); })); });
  }
  esCiz();
  panelAc(yeni ? T("a.programlar.yeniMod") : T("a.programlar.moduDuzenle"), [
    adAlan,
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.programlar.buModdakiEkranlar") }), ekranKutu]),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.programlar.otomatikGecisteBuModa") }), esKutu,
      Parca.dugme({ yazi: T("a.programlar.programEkle"), simge: "arti", sinif: "ust-bosluk", tikla: function () {
        programSec(T("a.programlar.buModaGecirenProgram"), { kelimeli: true, kendisiYok: true }, function (s) {
          if (esleme.some(function (e) { return e.exe === s.exe && e.baslik === s.baslik; })) return toast(T("a.programlar.buProgramZatenEkli"));
          esleme.push({ mod: m.id, exe: s.exe, baslik: s.baslik, yol: s.yol || "" }); esCiz();
        });
      } })]),
    el("div", { sinif: "satir kaydet-sira" }, [
      Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: function () {
        m.ad = ad.value.trim().slice(0, 30);
        if (!m.ad) return adAlan.uyar(T("a.programlar.modaBirAdVer"));
        var t = tanimKopya(), i = t.modlar.map(function (x) { return x.id; }).indexOf(m.id);
        if (i >= 0) t.modlar[i] = m; else t.modlar.push(m);
        // Başka moda bağlı aynı program bu moda taşınır (bir program tek moda geçirir)
        var anahtar = function (e) { return e.exe + "|" + e.baslik; }, yeniler = {};
        esleme.forEach(function (e) { yeniler[anahtar(e)] = true; });
        t.modEsleme = t.modEsleme.filter(function (e) { return e.mod !== m.id && !yeniler[anahtar(e)]; }).concat(esleme);
        programlariGonder(t, function (h) { if (h) return; panelKapat(); kaydedildi(yeni ? T("a.programlar.modEklendi") : T("a.programlar.modKaydedildi")); });
      } }),
      yeni ? null : Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", sadeceSimge: true, tur: "tehlike", tikla: function () {
        onayIste(T("a.programlar.moduSil"), T("a.programlar.modSilMetin", { ad: asil.ad }), T("a.ayarPanelleri.sil"), function () {
          var t = tanimKopya();
          t.modlar = t.modlar.filter(function (x) { return x.id !== asil.id; });
          t.modEsleme = t.modEsleme.filter(function (e) { return e.mod !== asil.id; });
          programlariGonder(t, function (h) { if (!h) { panelKapat(); toast(T("a.programlar.modSilindi")); } });
        });
      } })])
  ]);
}

// ---- Program seçme penceresi (sadece bilgisayar) ----
// Tek program listesi (TK-A): pencere Başlat listesindeki programlarla açılır; başka yoldan seçilen program Başlat listesine de
// eklenir (programListeyeEkle). Öbür yollar: Yakala, şu an açık programlar, kurulu programlar, dosyadan seç, sürükle-bırak.
// Program bağlama, mod eşleşmesi, topuz profili ve makronun "sadece şu program öndeyken"i bu pencereyi kullanır.
// kelimeli: "pencere başlığında şu kelime" alanı gösterilsin mi. Nesne de verilebilir: { kelimeli, kendisiYok } (kendisiYok:
// yongastream'in kendisi seçme listesinde yok; Programa göre sayfa, Z8 madde 18). sonra({ exe, yol, ad, baslik })
function programSec(baslik, kelimeli, sonra) {
  var kendisiYok = !!(kelimeli && kelimeli.kendisiYok);
  if (kelimeli && typeof kelimeli === "object") kelimeli = !!kelimeli.kelimeli;
  var kendisi = function (exe) { return kendisiYok && !!PROG.kendiExe && String(exe || "").toLowerCase() === PROG.kendiExe; };
  var secim = null, sayZ = null, perde = null;
  function kapat() { clearInterval(sayZ); if (perde) perde.kapat(); }
  var secimYazi = el("p", { sinif: "prog-secim", metin: "—" });
  var kelimeAlan = Parca.alan({ etiket: T("a.programlar.pencereBasligindaSuKelime"), enFazla: 60, yerTutucu: T("a.programlar.ornekYoutube") }), kelime = kelimeAlan.girdi;
  var liste = el("div", { sinif: "prog-liste" });
  var bagla = Parca.dugme({ yazi: T("a.baslat.tamam"), tur: "ana", devreDisi: true, tikla: function () {
    if (!secim) return;
    kapat(); sonra({ exe: secim.exe, yol: secim.yol || "", ad: secim.ad || secim.exe, baslik: kelimeli ? kelime.value.trim().slice(0, 60) : "" });
    programListeyeEkle({ exe: secim.exe, ad: secim.ad, yol: secim.acYol || secim.yol });
  } });
  function sec(s) {
    secim = s;
    // Seçilen program adıyla (kurulu listede ürün adı, yoksa uzantısız dosya adı); açık pencerenin başlığı burada yazmaz
    secimYazi.textContent = (s.ad || progAdi(s.exe)) + (s.yonetici ? " (" + T("a.programlar.yonetici") + ")" : "");
    secimYazi.title = s.exe;
    bagla.disabled = false;
  }
  function satir(ust, alt, s) {
    return Parca.satir({ ad: ust, alt: alt, tikla: function () { sec(s); } });
  }
  // 0) Başlat listesindeki programlar (tek liste; pencere bununla açılır). Bağlamada yol sadece .exe olarak gider (kısayolun yolu
  // Başlat listesinde kalır; otomasyon ve makro onu oradan bulur).
  function listemCiz() {
    liste.textContent = "";
    var l = BASLAT_TANIM.filter(function (b) { return b.tur === "program" && b.exe && !kendisi(b.exe); });
    if (!l.length) return liste.appendChild(Parca.bos({ simge: "oynat", baslik: T("a.programlar.listeBos") }));
    l.forEach(function (b) { liste.appendChild(satir(b.ad, progAdi(b.exe), { exe: b.exe, ad: b.ad, yol: /\.exe$/i.test(b.yol) ? b.yol : "" })); });
  }
  var listem = Parca.dugme({ yazi: T("h.dzMakrolar.baslatListesi"), simge: "oynat", tikla: listemCiz });
  // 1) Yakala: geri sayım, sonra öndeki program
  var yakala = Parca.dugme({ yazi: T("a.programlar.yakala"), simge: "kronometre", tikla: function () {
    clearInterval(sayZ);
    var n = 5; yakala.lastChild.textContent = T("a.programlar.programinaGec", { sayi: n });
    sayZ = setInterval(function () {
      n--;
      if (n > 0) { yakala.lastChild.textContent = T("a.programlar.programinaGec", { sayi: n }); return; }
      clearInterval(sayZ); yakala.lastChild.textContent = T("a.programlar.yakala");
      progIste({ tip: "ondekiSor" }, "ondekiCevap", function (o) {
        if (o.okunamadi || (!o.exe && !o.kendisi)) return toast(T("a.programlar.ondekiProgramOkunamadi"));
        if (o.kendisi) return toast(T("a.programlar.ondekiPencereYongastreamDi"));
        sec({ exe: o.exe, yol: o.yol, yonetici: o.yonetici });
      });
    }, 1000);
  } });
  // 2) Şu an açık programlar
  var acik = Parca.dugme({ yazi: T("a.programlar.acikProgramlar"), tikla: function () {
    liste.textContent = "…";
    progIste({ tip: "programListesi", tur: "acik" }, "programListesi", function (m) {
      liste.textContent = "";
      if (m.hata) return liste.appendChild(el("p", { sinif: "bilgi uyari", metin: m.hata }));
      if (!m.liste.length) liste.appendChild(Parca.bos({ simge: "liste", baslik: T("a.programlar.acikProgramYok") }));
      // Açık pencere: üstte başlığı (hangisi olduğu tanınsın), altta program; seçilince sadece program (pencereye bağlanmaz)
      m.liste.forEach(function (p) { liste.appendChild(satir(p.ad || progAdi(p.exe), progAdi(p.exe) + (p.yonetici ? " (" + T("a.programlar.yonetici") + ")" : ""), { exe: p.exe, yol: p.yol, yonetici: p.yonetici })); });
    });
  } });
  // 3) Kurulu programlar (arama kutusuyla)
  var kurulu = Parca.dugme({ yazi: T("a.dene.kuruluProgramlar"), tikla: function () {
    liste.textContent = "…";
    progIste({ tip: "programListesi", tur: "kurulu" }, "programListesi", function (m) {
      liste.textContent = "";
      if (m.hata) return liste.appendChild(el("p", { sinif: "bilgi uyari", metin: m.hata }));
      kuruluListeKur(liste, m.liste, function (p) { return satir(p.ad, progAdi(p.exe), p); }, T("a.programlar.bulunamadiYakalaYiDene"));
    });
  } });
  // 4) Dosyadan seç ve 5) sürükle-bırak: sadece yongastream penceresinde (masaustu/onyukle.cjs yolu verir)
  var masa = window.yongaMasaustu;
  function cozVeSec(yol) {
    if (!yol) return;
    progIste({ tip: "programCoz", yol: yol }, "programCozSonuc", function (m) {
      if (!m.ok) return toast(m.hata || T("a.programlar.programTaninamadi"));
      if (m.baslatici) return toast(T("a.programlar.buKisayolBirBaslaticiya"));
      if (kendisi(m.exe)) return toast(T("a.programlar.kendisiSecilemez"));
      sec({ exe: m.exe, yol: m.yol, ad: m.ad });
    });
  }
  var dosya = masa && typeof masa.dosyaSec === "function" ? Parca.dugme({ yazi: T("a.programlar.dosyadanSec"), simge: "klasor", tikla: function () {
    masa.dosyaSec(false).then(cozVeSec, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
  } }) : null;
  var birak = el("div", { sinif: "prog-birak", metin: T("a.programlar.kisayoluYaDaProgrami") });
  birak.addEventListener("dragover", function (e) { e.preventDefault(); birak.classList.add("ustunde"); });
  birak.addEventListener("dragleave", function () { birak.classList.remove("ustunde"); });
  birak.addEventListener("drop", function (e) {
    e.preventDefault(); birak.classList.remove("ustunde");
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    var yol = f && masa && typeof masa.dosyaYolu === "function" ? masa.dosyaYolu(f) : "";
    if (!f) return;
    if (!yol) return toast(T("a.programlar.surukleBirakSadeceYongastream"));
    cozVeSec(yol);
  });
  perde = Parca.pencere({ baslik: baslik, genis: true, odak: yakala, kapaninca: function () { clearInterval(sayZ); }, icerik: [
    el("div", { sinif: "satir prog-yollar" }, [listem, yakala, acik, kurulu, dosya]),
    birak, liste,
    el("div", { sinif: "alan sola" }, [el("span", { metin: T("a.programlar.secilenProgram") }), secimYazi]),
    kelimeli ? el("div", { sinif: "sola" }, [kelimeAlan]) : null
  ], dugmeler: [{ yazi: T("a.ayarMenusu.vazgec"), tikla: function () { clearInterval(sayZ); } }, bagla] });
  listemCiz();
  // Pencerenin başka yerine bırakılan dosya sayfayı değiştirmesin
  perde.addEventListener("dragover", function (e) { e.preventDefault(); });
  perde.addEventListener("drop", function (e) { e.preventDefault(); });
}

// ---- "Aç" işlemi için kurulu programlardan seçme (aşama 4b; sadece bilgisayar) ----
// Sunucunun kurulu programlar listesi (programListesi tur:"kurulu") kullanılır. Her öğenin acYol'u açılacak yoldur (Başlat menüsü
// kısayolu ya da exe). Mağaza uygulamalarında acYol boştur: listede görünür ama seçilemez. sonra({ ad, yol })
function kuruluProgramAcSec(sonra) {
  var liste = el("div", { sinif: "prog-liste", metin: "…" });
  var perde = Parca.pencere({ baslik: T("a.programlar.kuruluProgramlardanSec"), genis: true, icerik: [liste], dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }] });
  var kapat = function () { perde.kapat(); };
  progIste({ tip: "programListesi", tur: "kurulu" }, "programListesi", function (m) {
    liste.textContent = "";
    if (m.hata) return liste.appendChild(el("p", { sinif: "bilgi uyari", metin: m.hata }));
    kuruluListeKur(liste, m.liste, function (p) {
      var acilir = !!p.acYol;
      return Parca.satir({ ad: p.ad, alt: acilir ? p.exe : p.exe + " · " + T("a.programlar.acilamaz"), soluk: !acilir, tikla: acilir ? function () { kapat(); sonra({ ad: p.ad, yol: p.acYol, exe: p.exe }); } : null });
    }, T("a.programlar.bulunamadi2"));
  });
}

// ---- Düğme resmi: kurulu programdan simge al (sadece bilgisayar). sonra(dataUrl): PNG, sunucunun okuduğu boyda ----
function programSimgesiSec(sonra) {
  var liste = el("div", { sinif: "prog-liste", metin: "…" });
  var perde = Parca.pencere({ baslik: T("a.programlar.programdanSimgeAl"), genis: true, icerik: [liste], dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }] });
  progIste({ tip: "programListesi", tur: "kurulu" }, "programListesi", function (m) {
    liste.textContent = "";
    if (m.hata) return liste.appendChild(el("p", { sinif: "bilgi uyari", metin: m.hata }));
    kuruluListeKur(liste, m.liste, function (p) {
      var kaynakVar = !!(p.yol || p.acYol);
      return Parca.satir({ ad: p.ad, alt: p.exe, soluk: !kaynakVar, tikla: kaynakVar ? function () {
        progIste({ tip: "programSimgesi", exe: p.exe }, "programSimgesi", function (c) {
          if (!c.simge || !/^data:image\/png;base64,/.test(c.simge)) return toast(T("a.programlar.buPrograminSimgesiOkunamadi"));
          perde.kapat(); sonra(c.simge);
        });
      } : null });
    }, T("a.programlar.bulunamadi2"));
  });
}
// "Programdan simge al" düğmesi; telefonda yok (liste ve yollar sadece bilgisayara gider)
function programSimgesiDugmesi(sonra) {
  return progYerel() ? Parca.dugme({ yazi: T("a.programlar.programdanSimgeAl2"), simge: "programSimgesi", sadeceSimge: true, tikla: function () { programSimgesiSec(sonra); } }) : null;
}

// Kurulu programlar listesi (iki pencerede ortak): arama kutusu + asıl programlar + kapalı duran "Diğer" bölümü (sunucunun
// yardimci işaretlediği kaldırıcı, güncelleyici, yardım, Windows araçları…). Hiçbiri silinmez; arama ikisinde de çalışır,
// aramada eşleşen yardımcı varsa "Diğer" açılır. oge(p) bir satır öğesi döndürür.
function kuruluListeKur(kap, tumu, oge, bosYazi) {
  var araAlan = Parca.alan({ etiket: T("a.programlar.kuruluProgramlardaAra"), etiketGizli: true, tur: "search", yerTutucu: T("a.kisayollar.ara") }), ara = araAlan.girdi;
  var ic = el("div"), digerBaslik = el("summary"), digerIc = el("div"), diger = el("details", null, [digerBaslik, digerIc]);
  var ciz = function () {
    ic.textContent = ""; digerIc.textContent = "";
    var q = ara.value.trim().toLocaleLowerCase(Dil.aktif()), n = 0, d = 0;
    (tumu || []).forEach(function (p) {
      if (q && (p.ad + " " + p.exe).toLocaleLowerCase(Dil.aktif()).indexOf(q) < 0) return;
      if (p.yardimci) { if (d++ < 300) digerIc.appendChild(oge(p)); }
      else if (n++ < 300) ic.appendChild(oge(p));
    });
    if (!n && !d) ic.appendChild(Parca.bos({ simge: "liste", baslik: bosYazi }));
    diger.hidden = !d; digerBaslik.textContent = T("a.programlar.digerSayi", { sayi: d });
    if (q && d && !n) diger.open = true;
  };
  ara.oninput = ciz; kap.appendChild(araAlan); kap.appendChild(ic); kap.appendChild(diger); ciz(); ara.focus();
}

// ---- Kurulu tarayıcılar ("Site aç" işleminde tarayıcı seçimi; sadece bilgisayar) ----
var TARAYICILAR = null; // [{ id, ad }] — ilk istekte dolar
function tarayicilariIste(sonra) {
  if (TARAYICILAR) return sonra(TARAYICILAR);
  progIste({ tip: "tarayiciListesi" }, "tarayiciListesi", function (m) {
    if (m.hata) { toast(m.hata); return sonra([]); }
    TARAYICILAR = m.liste || []; sonra(TARAYICILAR);
  });
}
function tarayiciAdi(id) { var t = (TARAYICILAR || []).filter(function (x) { return x.id === id; })[0]; return t ? t.ad : id; }

// ---- Oyun uyarısı (aşama 4b) ----
// Sunucu öndeki program bilinen bir oyunsa sadece { oyun: true } söyler (adı söylemez). Uyarı bu cihazda oturum başına bir kez çıkar;
// engelleme yok. Makro paneli açılınca bir kez sorulur (30 sn'de en çok bir kez); düğmeye basınca da cevapta gelir.
var oyunUyarildi = false, oyunSorZaman = 0;
try { oyunUyarildi = sessionStorage.getItem("yongastream_oyunUyari") === "1"; } catch (e) { /* önemsiz */ }
function oyunUyar() {
  if (oyunUyarildi) return;
  oyunUyarildi = true;
  try { sessionStorage.setItem("yongastream_oyunUyari", "1"); } catch (e) { /* önemsiz */ }
  Parca.bildirim(T("a.programlar.oyunAcikkenMakroKullanmak"), { sure: 5000 });
}
baglanti.on("makroOyun", function (m) { if (m.oyun && aktifBolum === "deck" && panelTuru === "makro") oyunUyar(); });
function oyunSorGerekirse() {
  if (oyunUyarildi || aktifBolum !== "deck" || panelTuru !== "makro" || Date.now() - oyunSorZaman < 30000) return;
  oyunSorZaman = Date.now(); progGonder({ tip: "oyunSor" });
}

// ---- Program geçişi (aşama 4d) ----
// Not: Parca.altSayfa'nın perde.kapat() işlevi sessiz kapatır (kapaninca çağrılmaz). Bu yüzden kapatma hep gecisKapat'tan geçer;
// önceden gecisSayfa seçimden sonra dolu kalıyordu ve düğme bir daha açılmıyordu.
var gecisSayfa = null; // { perde, ic, z } açıkken
var GECIS_CEVAP_MS = 6000;
function gecisKapat() { var g = gecisSayfa; gecisSayfa = null; if (g) { clearTimeout(g.z); g.perde.kapat(); } }
function programGecisAc() {
  if (gecisSayfa && gecisSayfa.perde && gecisSayfa.perde.isConnected) return;
  gecisSayfa = null;
  var ic = el("div", { sinif: "gecis-listesi" }, [Parca.yukleniyor(4)]);
  var g = { ic: ic };
  gecisSayfa = g;
  g.perde = Parca.altSayfa({ baslik: T("a.kutuphane.programlar"), sinif: "program-gecisi", icerik: [ic], kapaninca: function () { clearTimeout(g.z); if (gecisSayfa === g) gecisSayfa = null; } });
  if (!progGonder({ tip: "gecisListesi" })) return gecisIcerik([Parca.durum({ konu: "sunucu", baslik: T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil") })]);
  // Cevap gelmezse sonsuza kadar "yükleniyor"da kalmasın
  g.z = setTimeout(function () { if (gecisSayfa === g && !g.doldu) gecisIcerik([Parca.durum({ konu: "sunucu", tur: "hata", baslik: T("a.listeler.bilgisayarCevapVermedi") })]); }, GECIS_CEVAP_MS);
}
function gecisIcerik(ogeler) {
  if (!gecisSayfa) return;
  gecisSayfa.doldu = true; clearTimeout(gecisSayfa.z);
  gecisSayfa.ic.textContent = "";
  ogeler.forEach(function (o) { gecisSayfa.ic.appendChild(o); });
}
// İki sekme: "Açık programlar" ve (Başlat listesi boş değilse) "Başlat". Seçili sekme pencere kapanınca da hatırlanır.
var gecisSekme = "acik";
baglanti.on("gecisListesi", function (m) {
  if (!gecisSayfa) return;
  if (!m.ok) return gecisIcerik([Parca.bos({ simge: "uyari", baslik: m.hata || T("a.programlar.listeOkunamadi") })]);
  gecisSayfa.son = m;
  gecisCiz();
});
// Başlat listesi bilgisayarda değişince sunucu herkese haber verir: açık pencere listeyi yeniden ister
baglanti.on("gecisYenile", function () { if (gecisSayfa && gecisSayfa.son) progGonder({ tip: "gecisListesi" }); });
function gecisCiz() {
  var m = gecisSayfa && gecisSayfa.son; if (!m) return;
  var baslat = m.baslat || [];
  if (!baslat.length) gecisSekme = "acik";
  var ust = baslat.length ? [Parca.sekmeler({ etiket: T("a.kutuphane.programlar"), secili: gecisSekme,
    ogeler: [{ id: "acik", ad: T("a.programlar.acikProgramlar") }, { id: "baslat", ad: T("a.programlar.baslat") }],
    secince: function (id) { gecisSekme = id; gecisCiz(); } })] : [];
  gecisIcerik(ust.concat(gecisSekme === "baslat" ? baslatSatirlari(baslat) : acikSatirlari(m)));
}
// Başlat sekmesi: sunucuya sadece kimlik gider (yol bilgisayarda kalır). Program zaten açıksa öne gelir.
var BASLAT_SIMGE = { program: "oynat", klasor: "kartlar", dosya: "sayfa" };
function baslatSatirlari(liste) {
  var mon = (gecisSayfa && gecisSayfa.son && gecisSayfa.son.monitorler) || [];
  return liste.map(function (b) {
    var ac = function (ek) {
      if (!progGonder(Object.assign({ tip: "gecisSec", id: b.id }, ek || {}))) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
      titret(15);
      gecisKapat();
    };
    // Program öğesinde, birden çok ekran varsa: tek seferlik "şu ekranda, şu yerleşimde aç" (kayıtlı varsayılan değişmez)
    var sag = b.tur === "program" && mon.length > 1 ? [Parca.dugme({ simge: "izgara", tur: "duz", etiket: T("a.programlar.ekranSecerekBaslat"), tikla: function () {
      secimPenceresi(b.ad, mon.map(function (x) { return [x, ekranYazisi(x)]; }), function (x) {
        secimPenceresi(b.ad, [["", T("a.programlar.olduguGibi")]].concat((x.dikey ? DIKEY_YERLESIM : YATAY_YERLESIM).map(function (y) { return [y, YERLESIM_YAZI[y]]; })),
          function (y) { ac({ ekran: x.no, yerlesim: y }); });
      });
    } })] : [];
    return Parca.satir({ resim: b.simge || "", simge: b.simge ? "" : BASLAT_SIMGE[b.tur] || "oynat", ad: b.ad, sag: sag, tikla: function () { ac(); } });
  });
}
function acikSatirlari(m) {
  if (!(m.liste || []).length) return [Parca.bos({ simge: "ekran", baslik: T("a.programlar.acikProgramYok") })];
  var cokEkran = (m.monitorSayisi || 1) > 1;
  gecisOgeleri = {};
  return m.liste.map(function (p) {
    // Pencereli satırda: diğer ekrana gönder (sadece birden çok monitör varsa). Öne almaz; liste açık kalır.
    var sag = [];
    if (p.pencereli && cokEkran) sag.push(Parca.dugme({ simge: "gecis", tur: "duz", etiket: T("a.programlar.digerEkranaGonder"), tikla: function () { gecisPencereIslem(p, "digerEkran"); } }));
    if (p.pencereli && (p.yerlesimler || []).length) sag.push(Parca.dugme({ simge: "izgara", tur: "duz", etiket: T("a.programlar.pencereyiYerlestir"), tikla: function () { gecisYerlesimSec(p); } }));
    gecisOgeleri[p.id] = p;
    return Parca.satir({ resim: p.simge || "", simge: p.simge ? "" : "ekran", ad: p.ad, alt: p.pencereli ? "" : T("a.programlar.arkaPlanda"), soluk: !p.pencereli, sag: sag,
      tikla: function () {
        if (!progGonder({ tip: "gecisSec", id: p.id })) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
        titret(15);
        gecisKapat();
      } });
  });
}
baglanti.on("gecisSonuc", function (m) { if (!m.ok && m.hata) toast(m.hata); });

// ---- Başlat listesi tanımı (İşlevler → Programlar → "Başlat listesi" öbeği ve programın başlığında anahtar, KD S6a; sadece bilgisayar) ----
// Kurulu program (kurulu programlar listesinden), klasör ya da dosya (programın kendi seçme penceresiyle). Değişince hemen
// kaydedilir; sunucu "ac" işleminin doğrulamasıyla denetler ve bütün cihazlara "listeyi yenile" der.
var BASLAT_TANIM = [], BASLAT_SIMGELER = {}; // BASLAT_SIMGELER: öğe kimliği → programın simgesi (baslatTanim)
baglanti.on("baslatTanim", function (m) { BASLAT_TANIM = Array.isArray(m.liste) ? m.liste : []; BASLAT_SIMGELER = m.simgeler || {}; programlarBolumuCiz(); }); // anahtarlar ve liste (programlar-bolumu.js)
baglanti.on("baslatKayitSonuc", function (m) { if (!m.ok && m.hata) toast(m.hata); }); // liste ancak sunucu kaydedince (baslatTanim) değişir
function baslatKaydet(liste) {
  if (!progYerel()) return toast(T("a.programlar.buListeSadeceBilgisayardan"));
  if (!progGonder({ tip: "baslatKaydet", liste: liste })) toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
}
function baslatAdi(yol) { var s = String(yol || "").replace(/[\\/]+$/, ""); return s.slice(Math.max(s.lastIndexOf("\\"), s.lastIndexOf("/")) + 1).replace(/\.(lnk|exe)$/i, "") || s; }
function baslatEkle(tur, ad, yol) {
  if (!yol) return;
  baslatKaydet(BASLAT_TANIM.concat([{ id: yeniId(), tur: tur, ad: String(ad || baslatAdi(yol)).slice(0, 40), yol: yol }]));
}
// Tek program listesi (TK-A): başka bir yerden (program bağlama, mod, topuz, makro) seçilen program Başlat listesinde yoksa oraya da
// eklenir. Aynı program (dosya adı ya da yol aynı) iki kez girmez; liste doluysa (sunucu sınırı 40) eklenmez. Yol sunucuda yine
// "ac" işleminin denetiminden geçer (program-yolu.js); sadece bilgisayardan.
var BASLAT_EN_COK = 40;
function programListeyeEkle(p) {
  var yol = String((p && p.yol) || ""), exe = String((p && p.exe) || "").toLowerCase();
  // Mağaza uygulamasının exe'si (WindowsApps klasörü) yoluyla açılamaz: Başlat listesine kurulu programlardan eklenir
  if (!progYerel() || !yol || /\\windowsapps\\/i.test(yol) || BASLAT_TANIM.length >= BASLAT_EN_COK) return;
  if (BASLAT_TANIM.some(function (b) { return b.tur === "program" && ((exe && b.exe === exe) || String(b.yol).toLowerCase() === yol.toLowerCase()); })) return;
  var ad = String(p.ad || baslatAdi(yol)).slice(0, 40);
  baslatEkle("program", ad, yol);
  toast(T("a.programlar.baslatListesineEklendi", { ad: ad }));
}
// Programda "Ekran" ve "Yerleşim" seçimi. Monitörler soldan sağa numaralı (sunucudan; sadece şu an takılı olanlar + kayıtlı
// değer). Yerleşimler seçilen ekranın duruşuna göre; "Windows karar versin"de yatay ve dikey seçeneklerin hepsi (uymayan
// yerleşim açılırken yapılmaz). Klasör ve dosyada seçim yok (pencerelerinin hangi programa ait olduğu güvenilir bulunamaz).
var MONITOR_OZET = null, monitorOzetIstendi = false;
// Monitörün görünen adı: kendi adı (ya da "Sol ekran" gibi konumu) + duruş + ana ekransa "ana". Numara gösterilmez.
function ekranYazisi(m) { return (m.ad || T("a.ayarMenusu.ekran")) + " (" + T(m.dikey ? "a.programlar.dikey" : "a.programlar.yatay") + (m.ana ? T("a.programlar.ana") : "") + ")"; }
baglanti.on("monitorOzeti", function (m) { MONITOR_OZET = m.ok ? m : { monitorler: [], yatay: [], dikey: [] }; baslatListesiCiz(); });
function baslatEkranSecimi(b) {
  var oz = MONITOR_OZET || { monitorler: [], yatay: [], dikey: [] };
  // Değer: kalıcı kimlik. Eski kayıt (sadece numara, soldan sağa sıra) o sıradaki takılı monitör olarak gösterilir.
  var mon = b.ekranKimlik ? oz.monitorler.filter(function (m) { return m.kimlik === b.ekranKimlik; })[0]
    : b.ekran > 0 ? oz.monitorler.filter(function (m) { return m.no === b.ekran; })[0] : null;
  var secili = b.ekranKimlik || (mon && mon.kimlik) || (b.ekran > 0 ? "no:" + b.ekran : "0");
  var ekranlar = [["0", T("a.programlar.windowsKararVersin")]].concat(oz.monitorler.filter(function (m) { return m.kimlik; }).map(function (m) { return [m.kimlik, ekranYazisi(m)]; }));
  if (b.ekranKimlik && !mon) ekranlar.push([b.ekranKimlik, T("a.programlar.takiliDegil", { ad: b.ekranAd || T("a.programlar.kayitliEkran") })]);
  if (!b.ekranKimlik && b.ekran > 0 && !mon) ekranlar.push(["no:" + b.ekran, T("a.programlar.kayitliEkranTakiliDegil")]);
  var uygun = mon ? (mon.dikey ? oz.dikey : oz.yatay) : oz.yatay.concat(oz.dikey.filter(function (y) { return oz.yatay.indexOf(y) < 0; }));
  var yerler = [["", T("a.programlar.olduguGibi")]].concat(uygun.map(function (y) { return [y, YERLESIM_YAZI[y] || y]; }));
  if (b.yerlesim && uygun.indexOf(b.yerlesim) < 0) yerler.push([b.yerlesim, T("a.programlar.buEkranaUymaz", { ad: YERLESIM_YAZI[b.yerlesim] || b.yerlesim })]);
  var degistir = function (alanAdi, deger) {
    baslatKaydet(BASLAT_TANIM.map(function (x) {
      if (x.id !== b.id) return x;
      var y = JSON.parse(JSON.stringify(x));
      if (alanAdi === "ekran") {
        var m = oz.monitorler.filter(function (z) { return z.kimlik === deger; })[0];
        y.ekran = 0; y.ekranKimlik = m ? m.kimlik : ""; y.ekranAd = m ? m.ad : "";
        y.yerlesim = ""; // duruş değişebilir: yerleşim yeniden seçilir
      } else y[alanAdi] = deger;
      return y;
    }));
  };
  return el("div", { sinif: "satir kt-islemler" }, [
    Parca.alan({ etiket: T("a.ayarMenusu.ekran"), secenekler: ekranlar, deger: secili, degisince: function (v) { degistir("ekran", v); } }),
    Parca.alan({ etiket: T("a.programlar.yerlesim"), secenekler: yerler, deger: b.yerlesim || "", degisince: function (v) { degistir("yerlesim", v); } })]);
}
// Programın "Ekran" ve "Yerleşim" ayarı satırda durmaz (Z7 13.12 not 9a): satıra ya da kaleme basınca pencerede açılır. Değişiklik
// yine baslatEkranSecimi'nin kayıt yolundan gider; sunucu kaydedip listeyi gönderince (baslatTanim) açık pencerenin içi yenilenir.
var baslatAyarAcik = null; // { id, kap, perde }
function baslatAyarPenceresi(b) {
  var kap = el("div", {}, [baslatEkranSecimi(b)]);
  baslatAyarAcik = { id: b.id, kap: kap };
  baslatAyarAcik.perde = Parca.pencere({ baslik: b.ad, icerik: [kap], carpi: true,
    dugmeler: [{ yazi: T("a.ayarMenusu.kapat"), tur: "ana" }],
    kapaninca: function () { baslatAyarAcik = null; } });
}
function baslatAyarYenile() {
  if (!baslatAyarAcik) return;
  var a = baslatAyarAcik, b = BASLAT_TANIM.filter(function (x) { return x.id === a.id; })[0];
  if (!b || !progYerel()) { baslatAyarAcik = null; if (a.perde) a.perde.kapat(); return; }
  if (a.kap.isConnected) { a.kap.textContent = ""; a.kap.appendChild(baslatEkranSecimi(b)); } else baslatAyarAcik = null;
}
function baslatListesiCiz() {
  baslatAyarYenile();
  var k = $("dzBaslat"); if (!k) return;
  k.textContent = "";
  if (!progYerel()) return;
  if (!MONITOR_OZET && !monitorOzetIstendi) { monitorOzetIstendi = progGonder({ tip: "monitorOzeti" }); }
  if (!BASLAT_TANIM.length) k.appendChild(Parca.bos({ simge: "oynat", baslik: T("a.programlar.listeBos") }));
  else k.appendChild(Parca.siraListesi({ etiket: T("h.dzMakrolar.baslatListesi"),
    ogeler: BASLAT_TANIM.map(function (b) {
      // Yol satırda yazmaz (Z7 B1): üstüne gelince ipucu olarak görünür
      // Tek sıra: simge, ad, (programda) kalem, sil; tutacak sıra listesinden. Programda satıra basmak da kalem gibi ayarı açar.
      var ayar = b.tur === "program" ? function () { baslatAyarPenceresi(b); } : null;
      // Programın kendi simgesi (sunucu okur; okunamazsa türün simgesi)
      var resim = BASLAT_SIMGELER[b.id] || "";
      var satir = Parca.satir({ resim: resim, simge: resim ? "" : BASLAT_SIMGE[b.tur] || "oynat", ad: b.ad, tekSira: true, tikla: ayar,
        sag: [ayar ? Parca.dugme({ simge: "kalem", tur: "duz", yazi: T("a.ayarPanelleri.duzenle"), sadeceSimge: true, tikla: function (e) { e.stopPropagation(); ayar(); } }) : null,
          Parca.dugme({ simge: "cop", tur: "duz", etiket: T("a.ayarPanelleri.sil"), tikla: function (e) {
            e.stopPropagation(); baslatKaydet(BASLAT_TANIM.filter(function (x) { return x.id !== b.id; }));
          } })] });
      satir.title = b.yol || "";
      return { id: b.id, oge: satir };
    }),
    degisince: function (sira) {
      var l = sira.map(function (id) { return BASLAT_TANIM.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
      baslatKaydet(l);
    } }));
  var masa = window.yongaMasaustu, secebilir = masa && typeof masa.dosyaSec === "function";
  var sec = function (klasor) {
    masa.dosyaSec(klasor).then(function (y) { if (y) baslatEkle(klasor ? "klasor" : "dosya", "", y); }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
  };
  k.appendChild(el("div", { sinif: "satir kt-islemler" }, [
    Parca.dugme({ yazi: T("a.programlar.kuruluProgram"), simge: "program", tikla: function () { kuruluProgramAcSec(function (p) { baslatEkle("program", p.ad, p.yol); }); } }),
    secebilir ? Parca.dugme({ yazi: T("a.programlar.klasor"), simge: "klasor", tikla: function () { sec(true); } }) : null,
    secebilir ? Parca.dugme({ yazi: T("a.programlar.dosya"), simge: "dosya", tikla: function () { sec(false); } }) : null]));
}
// Pencere işlemi: sunucuya sadece listedeki kimlik ve sabit işlem adı gider
function gecisPencereIslem(p, islem) {
  if (!progGonder({ tip: "gecisPencere", id: p.id, islem: islem })) return toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil"));
  titret(10);
}
// Yerleşim seçimi: seçenekler sunucudan gelir (pencerenin bulunduğu monitörün duruşuna göre); burada sadece adların yazısı
var gecisOgeleri = {};
var YERLESIM_YAZI = { tam: T("a.programlar.tamEkran"), sol: T("a.programlar.solYari"), sag: T("a.programlar.sagYari"), ust: T("a.programlar.ustYari"), alt: T("a.programlar.altYari"),
  ust3: T("a.programlar.ustteUcteBir"), orta3: T("a.programlar.ortadaUcteBir"), alt3: T("a.programlar.alttaUcteBir") };
// Sunucudaki sabit yerleşim listesinin duruşa göre eşi (sadece seçenekleri göstermek için; sunucu yine denetler)
var YATAY_YERLESIM = ["tam", "sol", "sag"], DIKEY_YERLESIM = ["tam", "ust", "alt", "ust3", "orta3", "alt3"];
// Küçük seçim penceresi (Parca.pencere, alt alta düğmeler + Vazgeç): yerleşimde ve Başlat'ta ekran seçmede ortak
function secimPenceresi(baslik, secenekler, sec) {
  Parca.pencere({ baslik: baslik, dikey: true, disariKapat: true,
    dugmeler: secenekler.map(function (x) { return { yazi: x[1], tikla: function () { sec(x[0]); } }; }).concat([{ yazi: T("a.ayarMenusu.vazgec"), tur: "duz" }]) });
}
function gecisYerlesimSec(p) {
  secimPenceresi(p.ad, (p.yerlesimler || []).filter(function (y) { return YERLESIM_YAZI[y]; }).map(function (y) { return [y, YERLESIM_YAZI[y]]; }),
    function (y) { gecisPencereIslem(p, y); });
}
baglanti.on("gecisPencereSonuc", function (m) {
  if (!m.ok && m.hata) return toast(m.hata);
  var p = m.id && gecisOgeleri[m.id];
  if (p && Array.isArray(m.yerlesimler)) p.yerlesimler = m.yerlesimler; // başka ekrana gidince seçenekler değişebilir
});
