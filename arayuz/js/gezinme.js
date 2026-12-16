// yongastream · gezinme.js · Yeni gezinme (MAKRO-PLAN.md 3.2d): alttaki 3 parçalı çubuk, Panel merkezi, bölümlerde geri,
// kart görünümü (son paneller), paneli bu cihazda gizleme / geri açma, Ayarlar → "Bu cihazdaki paneller"
"use strict";
// Panel = düğme sayfası. Alt çubuk: sol önceki panel, orta Panel merkezi (basılı tutunca renk şeridi), sağ sonraki panel.
// Sağa/sola kaydırarak geçiş panel.js'te aynen duruyor. Cihaza "sadece şu ekranı göster" görevi verilmişse (ortak.js cihazGorevi)
// çubuk ve merkez o göreve uyar: atanmış sayfaların dışına, kilitli bölümün dışına götürmez.
// Bu cihazda gizleme ve sıra telefonun kendi kaydıdır (ortak.js cihazPanelKaydi, localStorage); sunucuya bir şey gitmez, panel silinmez.
// Görev verilmiş ya da kilitli cihazda kapalı (panelGizlemeKapali). Gizli panel çubukta, renk şeridinde ve kaydırmada yok
// (ortak.js gorunurSayfalar), Panel merkezinde soluk, kart görünümünde altta "Gizlenenler" şeridinde.
var GEZ_YAZI = { merkez: T("a.gezinme.panelMerkezi"), mod: T("h.deck.mod"), hepsi: T("h.hata.hepsi"), paneller: T("a.duzenleyici.paneller"), bolumler: T("h.genel.bolumler"), kur: T("h.genel.uygulamaOlarakKur"),
  sonPaneller: T("a.gezinme.sonPaneller"), gizlenenler: T("a.gezinme.gizlenenler"), gizlendi: T("a.gezinme.panelGizlendi"), sonPanel: T("a.gezinme.sonPanelGizlenemez"), yenile: T("a.gezinme.yenile") };
// Panel merkezindeki bölümler. Yeni bölüm (Mikser vb.) yazılınca buraya eklenir; olmayan bölüm için yer tutucu konmaz.
var MERKEZ_BOLUMLERI = [
  { id: "makro", ad: T("sunucu.bolum.makro"), simge: "klavye" },
  { id: "ekran", ad: T("sunucu.bolum.ekranlar"), simge: "ekran" },
  { id: "obs", ad: "OBS", simge: "katman" },
  { id: "mikser", ad: T("h.genel.mikser"), simge: "mikser" },
  { id: "sohbet", ad: T("h.genel.sohbet"), simge: "sohbet" },
  { id: "duzen", ad: T("a.gezinme.duzenleyici"), simge: "cerceve", bilgisayar: true },
  { id: "ayar", ad: T("h.genel.ayarlar"), simge: "ayar" }
];
// Panel merkezine sonradan eklenecek parçalar: function () → öğe | null (paneller ile bölümler arasına konur)
var MERKEZ_EKLERI = [];

function uzakMi() { return document.body.classList.contains("uzak"); }
function cubukPanel(p) { return p ? { ad: p.ad, renk: sayfaRengi(p) } : null; }

// Herhangi bir bölümden bir panele gitme (Panel merkezi, alt çubuk). Panel içindeyken sayfayaGit (bölüm değiştirmeyi o yapar).
function paneleGit(id) {
  var p = V.sayfalar.filter(function (x) { return x.id === id; })[0]; if (!p) return;
  var g = cihazGorevi();
  if (g && g.kilit && (g.bolum !== "deck" || (g.sayfa && id !== g.sayfa))) return;
  if (aktifBolum === "deck") return sayfayaGit(id);
  if (!cihazSayfaListesi(buCihazKaydi()).length) panelTuruAyarla(sayfaTuru(p));
  aktifSayfa = id; seciliTus = null;
  bolumAc("deck");
}
function bolumeGec(id) {
  if (id === "makro") { panelTuruAyarla("makro"); return bolumAc("deck"); }
  bolumAc(id);
}

// ---- Alt çubuk ----
var altCubukEl = null;
function altCubukCiz() {
  sonAcilanKaydet(); bolumGeriGuncelle();
  if (typeof panelDurumGonder === "function") panelDurumGonder(); // yönetici cihaz bu cihazın hangi panelde olduğunu görür (yonetici.js)
  var kap = $("altCubuk"); if (!kap) return;
  var goster = aktifBolum === "deck" || uzakMi(); // telefonda her bölümde (alt menü kapalıyken tek yol), bilgisayarda sadece Panel'de
  kap.classList.toggle("gizli", !goster);
  if (!goster) return;
  var g = cihazGorevi(), sayfaKilit = !!(g && g.kilit && g.sayfa);
  var l = sayfaKilit ? [] : gorunurSayfalar(), i = l.map(function (p) { return p.id; }).indexOf(aktifSayfa);
  var o = {
    onceki: i > 0 ? cubukPanel(l[i - 1]) : null, sonraki: i >= 0 && i < l.length - 1 ? cubukPanel(l[i + 1]) : null,
    paneller: l.map(cubukPanel), secili: Math.max(0, i),
    oncekine: function () { if (l[i - 1]) cubukGit(l[i - 1].id, -1); },
    sonrakine: function () { if (l[i + 1]) cubukGit(l[i + 1].id, 1); },
    merkez: panelMerkeziAc,
    // Menü kapalıyken de OBS durumu görülsün (telefonda): orta çizgi yeşil / kırmızı, sözü düğmenin adında
    durum: uzakMi() ? (baglantiDurum === "bagli" ? "iyi" : "kotu") : null, durumSoz: T(baglantiDurum === "bagli" ? "a.ortak.obsBagli" : "a.ortak.obsBagliDegil"),
    secince: function (j) { if (l[j]) paneleGit(l[j].id); },
    adim: function () { titret(8); },
    hiz: gezinmeHizi(), // Ayarlar → Görünüm → Gezinme hızı (bu cihaz; ortak.js)
    onizle: function (j) { if (!l[j]) return null; var v = panelKartVerisi(l[j]); v.secili = false; return v; } // basılı gezinirken küçük görünüş
  };
  if (!altCubukEl) { altCubukEl = Parca.altCubuk(o); kap.appendChild(altCubukEl); }
  else altCubukEl.guncelle(o);
}

// ---- Bölümlerden geri dönüş (telefon): üst çubuğun başındaki geri düğmesi ve Android'in geri tuşu son açık panele götürür ----
// Panel olmayan bir bölüme girince geçmişe bir adım konur (Parca.geriKaydet); Panel merkezi/kart görünümü açıksa geri tuşu önce
// onları kapatır (altSayfa kendi adımını koyar). Panele başka yoldan dönülünce adım geri alınır. Panelde iken geri tuşuna bir şey bağlanmaz.
var bolumGeri = null;
function sonPaneleDon() { if (sayfaBul(aktifSayfa)) paneleGit(aktifSayfa); else bolumAc("deck"); } // aktifSayfa bölümdeyken değişmez: son açık panel
function bolumGeriGuncelle() {
  var g = cihazGorevi(), olur = uzakMi() && aktifBolum !== "deck" && !(g && g.kilit && g.bolum !== "deck");
  var d = $("ustGeri"); if (d) d.classList.toggle("gizli", !olur);
  if (olur && !bolumGeri) bolumGeri = Parca.geriKaydet(function () { bolumGeri = null; sonPaneleDon(); bolumGeriGuncelle(); }); // bölümde kalındıysa (kaydedilmemiş Ekranlar sorusu) adım yeniden
  else if (!olur && bolumGeri) { var c = bolumGeri; bolumGeri = null; c(); }
}
function cubukGit(id, yon) { if (aktifBolum === "deck") sayfaKaydir(yon); else paneleGit(id); }

// ---- Panel merkezi (Parca.altSayfa) ----
var merkez = null; // { perde, ic } açıkken
function panelMerkeziAc() {
  if (merkez) return;
  var ic = el("div", { sinif: "panel-merkezi-ic" });
  merkez = { ic: ic };
  merkez.perde = Parca.altSayfa({ baslik: GEZ_YAZI.merkez, sinif: "panel-merkezi", icerik: [ic], kapaninca: function () { merkez = null; } });
  merkezDoldur();
}
function merkezKapat() { if (!merkez) return; var m = merkez; merkez = null; m.perde.kapat(); }
// Bu cihazda merkezde görünen paneller: cihaza sayfa atanmışsa sadece onlar; sayfaya kilitliyse o; yoksa bütün yayın panelleri
// ve (etkin moda göre) makro ekranları. Gizlenen (silinmeden kapatılan) paneller görünmez.
function merkezPanelleri() {
  var acik = function (p) { return !p.gizli && !yoneticiGizliMi(p); };
  var atanmis = cihazSayfaListesi(buCihazKaydi());
  if (atanmis.length) return V.sayfalar.filter(function (p) { return atanmis.indexOf(p.id) >= 0 && acik(p); });
  var g = cihazGorevi();
  if (g && g.kilit) return g.sayfa ? V.sayfalar.filter(function (p) { return p.id === g.sayfa; }) : [];
  var yayin = V.sayfalar.filter(function (p) { return sayfaTuru(p) === "yayin" && acik(p); });
  var makro = V.sayfalar.filter(function (p) { return sayfaTuru(p) === "makro"; });
  if (typeof modSayfaFiltre === "function") makro = modSayfaFiltre(makro);
  return cihazSirasi(yayin.concat(makro.filter(acik))); // bu cihazda gizlenenler de içinde (merkezde soluk)
}
function panelOgesi(p, soluk) {
  var r = sayfaRengi(p);
  return { id: p.id, ad: p.ad, simge: p.simge || (sayfaTuru(p) === "makro" ? "klavye" : "izgara"), renk: r, koyuYazi: parlakMi(r),
    secili: !soluk && aktifBolum === "deck" && p.id === aktifSayfa, soluk: soluk };
}
function merkezDoldur() {
  if (!merkez) return;
  // Basılı tutarken ya da sürüklerken yeniden çizilmez (kutu yerinden gider, kalkma olmaz): biraz sonra yeniden denenir, bırakınca da çizilir
  if (merkez.izgara && merkez.izgara.suruklemede()) { if (!merkez.bekleyen) setTimeout(function () { if (merkez && merkez.bekleyen) merkezDoldur(); }, 700); merkez.bekleyen = true; return; }
  merkez.bekleyen = false;
  // Yeni içerik önce dışarıda kurulur; açıkken gelen mesaj (ayarlar, mod, kimlik) hiçbir şeyi değiştirmiyorsa satırlar yeniden
  // kurulmaz (yeniden kurmak açık sayfada görünür sıçrama yapıyordu), değiştiyse tek seferde yer değiştirir.
  var eskiIzgara = merkez.izgara; merkez.izgara = null;
  var ic = el("div");
  var g = cihazGorevi(), kilit = !!(g && g.kilit);
  // Etkin mod: var olan "modSec" mesajıyla gider; sonuç bütün cihazlara "makroMod" ile aynı anda gelir
  if (typeof MOD !== "undefined" && MOD.modlar.length && !cihazKisitli()) {
    ic.appendChild(el("h4", { sinif: "p-merkez-baslik", metin: GEZ_YAZI.mod }));
    ic.appendChild(Parca.secim({ etiket: GEZ_YAZI.mod, secenekler: [["", GEZ_YAZI.hepsi]].concat(MOD.modlar.map(function (m) { return [m.id, m.ad]; })),
      deger: MOD.etkin, degisince: function (id) { if (id !== MOD.etkin) modSec(id); } }));
  }
  var l = merkezPanelleri();
  if (l.length) {
    var bas = el("div", { sinif: "p-merkez-bas-satir" }, [el("h4", { sinif: "p-merkez-baslik", metin: GEZ_YAZI.paneller })]);
    if (l.length > 1) bas.appendChild(Parca.dugme({ yazi: GEZ_YAZI.sonPaneller, simge: "kartlar", tur: "kucuk", tikla: kartGorunumuAc }));
    ic.appendChild(bas);
    var sirali = l.length > 1 && !panelGizlemeKapali() && !cihazSayfaListesi(buCihazKaydi()).length;
    merkez.izgara = Parca.panelIzgara({
      ogeler: l.map(function (p) { return panelOgesi(p, buCihazdaGizli(p)); }),
      secince: function (o) { if (o.soluk) return panelGoster(o.id, true); merkezKapat(); paneleGit(o.id); }, // soluk = bu cihazda gizli: geri gelir ve açılır
      // Basılı tutup sürükleyerek sıra (sadece bu cihaz; Ayarlar → "Bu cihazdaki paneller" ile aynı kayıt)
      siralayinca: sirali ? function (ids, degisti) { if (degisti) merkezSirasiKaydet(ids); else if (merkez && merkez.bekleyen) merkezDoldur(); } : null,
      kalkinca: function () { titret(15); }
    });
    ic.appendChild(merkez.izgara);
  }
  MERKEZ_EKLERI.forEach(function (f) { var x = f(); if (x) ic.appendChild(x); });
  var uzak = uzakMi();
  var bolumler = MERKEZ_BOLUMLERI.filter(function (b) {
    if (b.bilgisayar && uzak) return false;
    if (b.id === "makro" && pcPanelGizli()) return false; // bilgisayarda panel gizliyken Makro menüde de yok (duzenleyici.css)
    if (kilit && b.id !== g.bolum) return false; // kilitli cihaz başka bölüme geçemez (bolumAc da reddeder)
    if (!rolBolumIzinli(b.id)) return false; // rolün açamayacağı bölüm (ortak.js rol kapısı)
    if (!bolumGorunur(b.id)) return false; // bu cihazda kapalı bölüm (ortak.js "Bu cihaz ne göstersin")
    return !!$("bolum-" + (b.id === "makro" ? "deck" : b.id));
  });
  var kur = $("kurDugme"), kurVar = kur && !kur.classList.contains("gizli");
  ic.appendChild(el("h4", { sinif: "p-merkez-baslik", metin: GEZ_YAZI.bolumler }));
  bolumler.forEach(function (b) {
    var secili = b.id === "makro" ? aktifBolum === "deck" && panelTuru === "makro" : aktifBolum === b.id || (b.id === "ayar" && aktifBolum === "hata");
    var satir = Parca.satir({ simge: b.simge, ad: b.ad, secili: secili, tikla: function () { merkezKapat(); bolumeGec(b.id); } });
    if (b.id === "obs") { // sol menüdeki OBS simgesiyle aynı parça ve jeton (.p-durum-simge)
      var bagli = baglantiDurum === "bagli", soz = T(bagli ? "a.ortak.obsBagli" : "a.ortak.obsBagliDegil");
      Parca.durumSimge(satir.querySelector(".p-satir-on"), bagli ? "iyi" : "kotu"); satir.title = soz; satir.setAttribute("aria-label", soz);
    }
    ic.appendChild(satir);
  });
  // Yönetici cihazda gruptaki cihazlar (yonetici.js)
  if (typeof yoneticiMerkezSatiri === "function") { var ys = yoneticiMerkezSatiri(); if (ys) ic.appendChild(ys); }
  if (kurVar) ic.appendChild(Parca.satir({ simge: "kur", ad: GEZ_YAZI.kur, tikla: function () { merkezKapat(); kur.click(); } }));
  // Aşağı çekip yenileme kapalı olduğu için (temel.css overscroll-behavior) sayfayı yeniden yüklemenin yolu
  ic.appendChild(Parca.satir({ simge: "tekrar", ad: GEZ_YAZI.yenile, tikla: function () { location.reload(); } }));
  var anahtar = ic.innerHTML + "|" + (typeof MOD !== "undefined" ? MOD.etkin : "");
  if (merkez.anahtar === anahtar) { merkez.izgara = eskiIzgara; return; }
  merkez.anahtar = anahtar;
  var kap = merkez.ic; kap.textContent = "";
  while (ic.firstChild) kap.appendChild(ic.firstChild);
}
// Açıkken başka cihazdan gelen değişiklik (mod, ayarlar, görev) merkezde de hemen görünsün. Ayarlar baslat.js'te işlendikten sonra.
["makroMod", "ayarlar", "kimlik", "baglanti"].forEach(function (t) { baglanti.on(t, function () { setTimeout(function () {
  if (t === "ayarlar") cihazPanelTemizle();
  merkezDoldur(); kartlarDoldur(); altCubukCiz(); cihazPanelAyarCiz();
}, 0); }); });

// ---- Bu cihazdaki paneller: son açılanlar, gizleme, geri açma, sıra (kayıt: ortak.js cihazPanelKaydi) ----
function sayfaBul(id) { return V.sayfalar.filter(function (x) { return x.id === id; })[0] || null; }
function sonAcilanKaydet() {
  if (aktifBolum !== "deck" || !aktifSayfa || !sayfaBul(aktifSayfa)) return;
  var k = cihazPanelKaydi(); if (k.son[0] === aktifSayfa) return;
  k.son = [aktifSayfa].concat(k.son.filter(function (x) { return x !== aktifSayfa; })).slice(0, 40); cihazPanelYaz(k);
}
// Bilgisayarda silinen panellerin kaydı temizlenir (veri henüz gelmediyse dokunulmaz)
function cihazPanelTemizle() {
  if (!V.sayfalar.length) return;
  var ids = V.sayfalar.map(function (p) { return p.id; }), k = cihazPanelKaydi(), degisti = false;
  ["gizli", "sira", "son"].forEach(function (a) { var y = k[a].filter(function (x) { return ids.indexOf(x) >= 0; }); if (y.length !== k[a].length) { k[a] = y; degisti = true; } });
  if (degisti) cihazPanelYaz(k);
}
function panelleriYenile() {
  if (aktifBolum === "deck") deckCiz(); else altCubukCiz();
  merkezDoldur(); kartlarDoldur(); cihazPanelAyarCiz();
}
// Bu cihazda gizle. Aynı türden (yayın / makro) görünen son panel gizlenemez: o bölümün ekranı boş kalmasın. → true: gizlendi
function panelGizle(id) {
  var p = sayfaBul(id); if (!p || panelGizlemeKapali() || buCihazdaGizli(p)) return false;
  var ayni = merkezPanelleri().filter(function (x) { return !buCihazdaGizli(x) && sayfaTuru(x) === sayfaTuru(p); });
  if (ayni.length < 2) { Parca.bildirim(GEZ_YAZI.sonPanel); return false; }
  var etkin = aktifBolum === "deck" && aktifSayfa === id, i = gorunurSayfalar().map(function (x) { return x.id; }).indexOf(id);
  var k = cihazPanelKaydi(); k.gizli = k.gizli.concat([id]); cihazPanelYaz(k);
  if (etkin) { var l = gorunurSayfalar(); if (l.length) { aktifSayfa = l[Math.min(Math.max(0, i), l.length - 1)].id; seciliTus = null; } }
  panelleriYenile();
  Parca.bildirim(GEZ_YAZI.gizlendi, { geriAl: function () { panelGoster(id, etkin); } });
  return true;
}
// Panel merkezinde sürüklenerek verilen sıra. Merkezde panellerin bir kısmı görünebilir (moda göre makrolar): görünmeyenler
// bütün sıradaki yerlerinde kalır, görünenler kendi yerlerine yeni sırayla dizilir.
function merkezSirasiKaydet(ids) {
  var tum = cihazSirasi(V.sayfalar.filter(function (p) { return !p.gizli; })).map(function (p) { return p.id; }), j = 0;
  var k = cihazPanelKaydi(); k.sira = tum.map(function (id) { return ids.indexOf(id) >= 0 ? ids[j++] : id; }); cihazPanelYaz(k);
  panelleriYenile();
}
// Geri getir; ac: hemen o panele geç (Gizlenenler şeridi, merkezdeki soluk panel)
function panelGoster(id, ac) {
  var k = cihazPanelKaydi(); k.gizli = k.gizli.filter(function (x) { return x !== id; }); cihazPanelYaz(k);
  if (ac) { merkezKapat(); kartlarKapat(); paneleGit(id); }
  panelleriYenile();
}

// Panelin küçük görünüşü (Parca.panelKartlari kartı; kart görünümü ve alt çubuğun basılı gezinme önizlemesi): düğmelerin rengi,
// resmi ve bu cihazdaki yeri. Bu cihazın düzeni yoksa düğmeler sırayla akar.
function panelKartVerisi(p) {
  var bc = typeof buCihazDurumu === "function" ? buCihazDurumu() : null;
  var o = panelOgesi(p, false), yer = bc && bc.duzen.sayfalar && bc.duzen.sayfalar[p.id];
  o.sutun = bc ? bc.duzen.sutun : ((V.izgara && V.izgara[cihazTuru()]) || {}).sutun || 4;
  o.dugmeler = (p.dugmeler || []).filter(function (d) { return !yer || yer[d.id]; }).map(function (d) {
    return yer ? { x: yer[d.id].x, y: yer[d.id].y, w: yer[d.id].w, h: yer[d.id].h, renk: d.renk, resim: d.resim } : { w: d.w, h: d.h, renk: d.renk, resim: d.resim };
  });
  return o;
}

// ---- Kart görünümü (Parca.panelKartlari): Panel merkezindeki "Son paneller" düğmesiyle açılır ----
var kartGor = null; // { perde, ic } açıkken
function kartGorunumuAc() {
  merkezKapat();
  if (kartGor) return;
  var ic = el("div", { sinif: "kart-gorunumu-ic" });
  kartGor = { ic: ic };
  kartGor.perde = Parca.altSayfa({ baslik: GEZ_YAZI.sonPaneller, sinif: "kart-gorunumu", icerik: [ic], kapaninca: function () { kartGor = null; } });
  kartlarDoldur();
  var sec = ic.querySelector(".p-kart.secili") || ic.querySelector(".p-kart");
  if (sec) { sec.focus({ preventScroll: true }); if (sec.scrollIntoView) sec.scrollIntoView({ block: "nearest", inline: "center" }); }
}
function kartlarKapat() { if (!kartGor) return; var m = kartGor; kartGor = null; m.perde.kapat(); }
function kartlarDoldur() {
  if (!kartGor) return;
  var ic = kartGor.ic, eski = ic.querySelector(".p-kartlar"), kaydirma = eski ? eski.scrollLeft : 0;
  ic.textContent = "";
  var hepsi = merkezPanelleri(), kapali = panelGizlemeKapali(), son = cihazPanelKaydi().son;
  var gorunen = hepsi.filter(function (p) { return !buCihazdaGizli(p); }), gizli = hepsi.filter(buCihazdaGizli);
  // En son açılandan eskiye; hiç açılmamışlar bu cihazın sırasıyla arkada
  gorunen = gorunen.map(function (p, i) { var j = son.indexOf(p.id); return { p: p, k: j < 0 ? son.length + i : j }; })
    .sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.p; });
  var kartlar = Parca.panelKartlari({
    kartlar: gorunen.map(function (p) { return panelKartVerisi(p); }),
    secince: function (o) { kartlarKapat(); paneleGit(o.id); },
    atinca: kapali ? null : function (o) { if (!panelGizle(o.id)) kartlarDoldur(); }
  });
  ic.appendChild(kartlar); kartlar.scrollLeft = kaydirma;
  if (gizli.length && !kapali) {
    ic.appendChild(el("h4", { sinif: "p-merkez-baslik", metin: GEZ_YAZI.gizlenenler }));
    ic.appendChild(Parca.panelIzgara({ serit: true, etiket: GEZ_YAZI.gizlenenler, ogeler: gizli.map(function (p) { return panelOgesi(p, true); }),
      secince: function (o) { panelGoster(o.id, true); } }));
  }
}

// ---- Ayarlar → Genel → "Bu cihazdaki paneller": aç/kapa ve sürükleyerek sıra (sadece bu cihaz) ----
function cihazPanelAyarCiz() {
  var kart = $("cihazPanelKart"), kap = $("cihazPanelListe"); if (!kart || !kap) return;
  if (kap.querySelector(".suruklenen")) return; // sürüklerken yeniden çizilmez
  var kapali = panelGizlemeKapali(), l = kapali ? [] : cihazSirasi(V.sayfalar.filter(function (p) { return !p.gizli && !yoneticiGizliMi(p); }));
  kart.classList.toggle("gizli", !l.length);
  kap.textContent = "";
  if (!l.length) return;
  kap.appendChild(Parca.siraListesi({ etiket: kart.querySelector("h2").textContent,
    ogeler: l.map(function (p) {
      var o = panelOgesi(p, buCihazdaGizli(p));
      return { id: p.id, oge: Parca.satir({ renk: o.renk, simge: o.simge, ad: p.ad, soluk: o.soluk,
        sag: Parca.anahtar({ etiket: p.ad, acik: !o.soluk, degisince: function (acik, g) {
          if (acik) panelGoster(p.id, false); else if (!panelGizle(p.id)) g.checked = true;
        } }) }) };
    }),
    degisince: function (ids) { var k = cihazPanelKaydi(); k.sira = ids; cihazPanelYaz(k); panelleriYenile(); }
  }));
}

// ---- Bölümlerin üst çubuğunun başındaki geri düğmesi (sol üstteki merkez düğmesi 15.11.2026'da kalktı) ----
(function () { var u = document.querySelector(".ust"); if (!u) return;
  var d = Parca.geriDugme({ tikla: sonPaneleDon }); d.id = "ustGeri"; d.classList.add("gizli"); u.insertBefore(d, u.firstChild); bolumGeriGuncelle(); })();
