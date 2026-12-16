// yongastream · ortak.js · Ortak arayüz parçaları: bölüm geçişi, toast, onay pencereleri, yardımcılar
"use strict";
// =====================================================================
// 5) ARAYÜZ: ortak
// =====================================================================
var aktifBolum = "deck";
// Panel iki bölümdür: yayın paneli (OBS düğmeleri) ve makro paneli (bilgisayar makroları). İkisi de aynı ızgarayı ve
// sayfa sistemini kullanır; makro sayfası p.tur === "makro" olan sayfadır. Menüde "Makro" düğmesi panelTuru'nu "makro" yapar.
var panelTuru = "yayin", panelSonSayfa = {};
try { panelTuru = localStorage.getItem("yongastream_panel") === "makro" ? "makro" : "yayin"; } catch (e) {}
function sayfaTuru(p) { return p && p.tur === "makro" ? "makro" : "yayin"; }
function panelTuruAyarla(t) {
  t = t === "makro" ? "makro" : "yayin";
  if (t === panelTuru) return;
  panelSonSayfa[panelTuru] = aktifSayfa;
  panelTuru = t;
  try { localStorage.setItem("yongastream_panel", t); } catch (e) {}
  var g = gorunurSayfalar(), son = panelSonSayfa[t];
  aktifSayfa = g.some(function (p) { return p.id === son; }) ? son : (g[0] ? g[0].id : aktifSayfa);
  seciliTus = null;
}
function menuSecimiGuncelle() {
  document.querySelectorAll("nav.menu button[data-bolum]").forEach(function (b) {
    var hedef = aktifBolum === "hata" ? "ayar" : aktifBolum === "deck" && panelTuru === "makro" ? "makro" : aktifBolum;
    // Düzenleyici'nin bölüm düğmeleri (data-dz): sadece açık bölüm işaretli
    var secili = b.dataset.bolum === hedef && (!b.dataset.dz || (typeof dzBolum !== "undefined" && b.dataset.dz === dzBolum));
    b.classList.toggle("secili", secili);
    b.setAttribute("aria-current", secili ? "page" : "false");
    // Telefonda alt menü kayar: seçili bölüm görünür alanda kalsın (bilgisayarda ray sığar, etkisiz)
    if (secili && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    // "Menüde sadece simgeler" açıkken yazı görünmez: fareyle üzerine gelince ad çıksın
    if (!b.title) b.title = b.textContent.trim();
  });
  if (typeof menuGruplariGuncelle === "function") menuGruplariGuncelle(); // bilgisayarın başlıkları (duzenleyici-bolumler.js)
}
// Elle yazılmış bölmeli seçimler (index.html, Ekranlar sekmeleri…) sadece .secili sınıfı alır: ekran okuyucu seçili olanı bilsin diye
// aria-pressed buradan tek yerden eşlenir (Parca.secim'in radyo düğmeleri ve sekmeler kendi rolünü taşır, dokunulmaz).
(function () {
  var SECICI = ".segment > button";
  function esle(b) { var r = b.getAttribute("role"); if (r === "radio" || r === "tab") return; var s = String(b.classList.contains("secili")); if (b.getAttribute("aria-pressed") !== s) b.setAttribute("aria-pressed", s); }
  function tara(kok) { if (kok.querySelectorAll) Array.prototype.forEach.call(kok.querySelectorAll(SECICI), esle); }
  new MutationObserver(function (l) {
    l.forEach(function (m) {
      if (m.type === "attributes") { if (m.target.matches && m.target.matches(SECICI)) esle(m.target); return; }
      m.addedNodes.forEach(function (n) { if (n.nodeType !== 1) return; if (n.matches(SECICI)) esle(n); tara(n); });
    });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  tara(document);
})();
// ---- Bilgisayar penceresinde Panel ve Makro (MAKRO-PLAN.md 3.2c): varsayılan gizli. Ayarlar → Görünüm'deki
// "Paneli bu bilgisayarda da göster" kutusuyla deneme için açılır (bu bilgisayarda saklanır). Gizliyken pencere panele hiç girmez:
// Panel'e giden her yol Düzenleyici'ye döner; otomatik ekran geçişi, oyun uyarısı, mod şeridi sadece Panel açıkken çalıştığı için ona uygulanmaz.
var PC_PANEL_ANAHTAR = "yongastream_pc_panel";
function pcPencere() {
  if (typeof GERCEK_MOD === "undefined" || !GERCEK_MOD) return false;
  var k = baglanti.kimlik; if (k) return !!k.yerel;
  try { return localStorage.getItem("yongastream_uzak") === "0"; } catch (e) { return false; } // kimlik gelmeden: son bilinen
}
function pcPanelAcik() { try { return localStorage.getItem(PC_PANEL_ANAHTAR) === "1"; } catch (e) { return false; } }
function pcPanelGizli() { return pcPencere() && !pcPanelAcik(); }
function pcPanelUygula() {
  document.body.classList.toggle("pc-pencere", pcPencere());
  document.body.classList.toggle("pc-panel-gizli", pcPanelGizli());
  var k = $("ayarPcPanel"); if (k) k.checked = pcPanelAcik();
  if (pcPanelGizli() && aktifBolum === "deck") bolumAc("duzen", true);
  obsDurumSimgesi();
}
// OBS durumu menüde motorun durum simgesiyle (.p-durum-simge): Panel öğesinde, telefonda OBS öğesinde, bilgisayarda Panel gizliyken Yayın başlığında;
// düğme öbürleriyle aynı. Ekranlara durum şeridi konmaz (karar 13.12): gösterge bu renk; Panel merkezindeki OBS satırı ve alt çubuğun
// orta çizgisi de aynı rengi taşır (gezinme.js)
function obsDurumSimgesi() {
  var gizli = document.body.classList.contains("pc-panel-gizli"), bagli = baglantiDurum === "bagli";
  [['[data-bolum="deck"]', !gizli], ['[data-bolum="obs"]', gizli || uzakMi()], ['[data-baslik="yayin"]', gizli && !uzakMi()]].forEach(function (x) {
    var b = document.querySelector("nav.menu button" + x[0]); if (!b) return;
    Parca.durumSimge(b, x[1] ? (bagli ? "iyi" : "kotu") : null);
  });
}
$("ayarPcPanel").onchange = function () {
  try { localStorage.setItem(PC_PANEL_ANAHTAR, this.checked ? "1" : "0"); } catch (e) {}
  pcPanelUygula();
};
var BASLIK = { deck: "Panel", duzen: T("a.gezinme.duzenleyici"), ekran: T("a.ortak.ekranAyarlari"), obs: "OBS", mikser: T("h.genel.mikser"), sohbet: T("h.genel.sohbet"), hata: T("a.ortak.ayarlarHataAyiklama"), ayar: T("h.genel.ayarlar") };
// Ayarlar'ın açık sekmesi sadece bellekte (13.12-f2): program açıkken bölüme dönünce son sekme (Sorun giderme dahil), kapanıp
// açılınca Genel. Kalıcı kayda (yongastream_bolum) yazılmaz.
var ayarGrup = "genel", ayarSonHata = false;
// Ayarlar'da sadece gerçek ayarlar; kütüphane, otomasyonlar, eşleşmiş cihazlar Düzenleyici'nin bölümlerinde (duzenleyici.js DZ_BOLUMLERI)
var AYAR_SEKMELERI = [["genel", T("a.mikser.genel")], ["tanim", T("h.dzMakrolar.makrolar")], ["cihaz", T("h.genel.telefonVeTablet")], ["platform", T("h.genel.platformlar")], ["baglanti", T("h.genel.baglantilar")], ["rehber", T("h.genel.rehber")], ["hata", T("a.ortak.hataAyiklama")]];
function ayarKartlariHazirla() {
  var kapali = kapaliBolumler();
  document.querySelectorAll("#bolum-ayar .kart > h2, .dz-sol .kart > h2, .dz-sag .kart > h2, .dz-bolum > .kart > h2, .dz-taraf > .kart > h2").forEach(function (h) {
    if (h.dataset.hazir || h.closest('[data-dz-bolum="kutuphane"]')) return; h.dataset.hazir = "1"; // Kütüphane'nin kartı tek başına sayfa: hep açık
    // Açık/kapalı durumunun anahtarı: Ayarlar'dan taşınan kartlarda (data-ayar) eskisi gibi "ayar:" kalır
    // Anahtar dilden bağımsız: başlığın dil anahtarı (data-t). Başlık yazısı (DA-1, 14.12: Rusçaya geçince anahtar değişip bütün kartlar
    // açılıyordu) sadece dil anahtarı olmayan başlıkta. Eski (yazıyla tutulmuş) kayıt bulunursa bir kez yeni anahtara taşınır.
    var k = h.parentNode, on = (h.closest("#bolum-duzen") && !k.hasAttribute("data-ayar") ? "dz:" : "ayar:");
    var ad = k.dataset.anahtar || on + (h.getAttribute("data-t") || h.textContent), eski = on + h.textContent;
    if (!k.dataset.anahtar && eski !== ad) ["", "!ac"].forEach(function (e) {
      if (kapali[eski + e]) { bolumDurumKaydet(eski + e, true); bolumDurumKaydet(ad + e, false); kapali[ad + e] = 1; delete kapali[eski + e]; }
    });
    // Açıp kapatan yer sadece başlığın sağındaki ok (Parca.katla; Z-13). data-kapali: kart başta kapalı, açılınca açık kalır (ad + "!ac")
    var basKapali = k.hasAttribute("data-kapali");
    Parca.katla(k, { kapali: basKapali ? !kapali[ad + "!ac"] : !!kapali[ad], degisince: function (acik) { if (basKapali) bolumDurumKaydet(ad + "!ac", !acik); else bolumDurumKaydet(ad, acik); } });
  });  // Çekmeceler sütun sütun (13.12 not 6): biri açılınca sadece kendi sütunu kayar
  document.querySelectorAll(".dz-kartlar").forEach(function (k) { Parca.sutunlar(k); });
}
// "Bu cihaz" kartı gerçek sürümde gizli (telefon kendini tanıtır); o zaman sekmesi de yok
function ayarSekmeleri() {
  var uzak = document.body.classList.contains("uzak");
  // "Makrolar" (makro ve otomasyon düzenleme): sadece Sahip telefonda; bilgisayarda bunlar Düzenleyici'de
  var tanim = !!(baglanti.kimlik && baglanti.kimlik.tanim);
  return AYAR_SEKMELERI.filter(function (x) {
    if (x[0] === "tanim") return uzak && tanim;
    if (x[0] === "platform" && !uzak) return false; // bilgisayarda Yayın'ın maddesi (YAYIN_AYAR_GRUPLARI)
    return (!uzak || x[0] === "genel" || x[0] === "platform" || x[0] === "baglanti" || x[0] === "rehber") && !(x[0] === "cihaz" && GERCEK_MOD);
  });
}
// Bilgisayarda Yayın'ın altından açılan Ayarlar grupları (KD S4; karar 14.12): yeni bölüm değil, Ayarlar bölümünün grubu.
// "platform": hesaplar, olay bildirimleri, uyarılar + Çoklu yayın; "komut": Sohbet komutları (iç adı foto-klip). Telefonda bu kartlar
// Ayarlar'ın bugünkü sekmelerinde (index.html data-grup-tel).
var YAYIN_AYAR_GRUPLARI = ["platform", "komut"];
function ayarGrupGecerli(g) {
  return ayarSekmeleri().some(function (x) { return x[0] === g; }) || (!document.body.classList.contains("uzak") && YAYIN_AYAR_GRUPLARI.indexOf(g) >= 0);
}
// Kart (içerik kabı id'si) şu an Ayarlar'da açık grupta mı: sunucu mesajı gelince sadece görünen kart yeniden çizilir
function ayarKartGorunur(id) {
  var k = $(id), g = k && k.closest(".ayar-grup");
  return aktifBolum === "ayar" && !!g && !g.classList.contains("gizli");
}
// OBS boş durumlarındaki çözüm düğmesi: Ayarlar → Genel → OBS bağlantısı (OBS ayarı sadece bilgisayardan)
function obsBosDugme() {
  if (document.body.classList.contains("uzak")) return null;
  return { yazi: T("a.ortak.obsAyarlarinaGit"), tikla: function () {
    ayarGrup = "genel"; bolumAc("ayar");
    var h = $("obsBaglantiIcerik"); if (h) h.scrollIntoView({ block: "center" });
  } };
}
function ayarSekmeCiz() {
  if (aktifBolum !== "hata" && !ayarGrupGecerli(ayarGrup)) ayarGrup = "genel"; // eski kayıt (Düğmeler, Otomasyon…)
  document.querySelectorAll(".ayar-sekme").forEach(function (k) {
    k.innerHTML = "";
    ayarSekmeleri().forEach(function (x) {
      var secili = aktifBolum === "hata" ? x[0] === "hata" : x[0] === ayarGrup;
      k.appendChild(el("button", { sinif: secili ? "secili" : "", metin: x[1], onclick: function () { // parca-istisna: Ayarlar sekme şeridi
        if (x[0] === "hata") return bolumAc("hata");
        ayarGrup = x[0]; bolumAc("ayar");
      } }));
    });
  });
  // data-grup-tel: telefonda başka sekmede duran kart öbeği (Çoklu yayın, Sohbet komutları telefonda Bağlantılar'da; KD S4)
  var uzak = document.body.classList.contains("uzak");
  document.querySelectorAll(".ayar-grup").forEach(function (g) { g.classList.toggle("gizli", (uzak && g.dataset.grupTel || g.dataset.grup) !== ayarGrup); });
  // Şerit yana taşınca (telefonda büyük yazı) seçili sekme görünür alana kayar (Z3-47; Parca.sekmeler'deki gibi), sayfa dikey kaymaz
  requestAnimationFrame(function () {
    document.querySelectorAll(".ayar-sekme").forEach(function (k) {
      var s = k.querySelector(".secili"); if (!s || k.scrollWidth <= k.clientWidth) return;
      var a = s.offsetLeft - k.offsetLeft, b = a + s.offsetWidth;
      if (a < k.scrollLeft) k.scrollLeft = a; else if (b > k.scrollLeft + k.clientWidth) k.scrollLeft = b - k.clientWidth;
    });
  });
}
document.querySelectorAll("nav.menu button[data-bolum]").forEach(function (b) {
  b.onclick = function () {
    var ad = b.dataset.bolum;
    if (ad === "makro" || ad === "deck") { panelTuruAyarla(ad === "makro" ? "makro" : "yayin"); return bolumAc("deck"); }
    bolumAc(ad === "ayar" && ayarSonHata ? "hata" : ad);
  };
});
// Üst başlık: bilgisayarda sol menüdeki yer ("Yayın › OBS"; karar 14.12); telefonda Düzenleyici'de açık bölümün kendi adı, Ayarlar → Rehber'de "Rehber"
function baslikYaz() {
  var ad = aktifBolum, yazi = BASLIK[ad], k = !document.body.classList.contains("uzak") && typeof menuKonum === "function" ? menuKonum() : null;
  if (k) yazi = k.alt ? T("a.menu.konum", { baslik: k.baslik.ad, alt: k.alt.ad }) : k.baslik.ad;
  else if (ad === "ayar" && ayarGrup === "rehber") yazi = T("h.genel.rehber");
  else if (ad === "duzen" && typeof DZ_BOLUMLERI !== "undefined") {
    var b = DZ_BOLUMLERI.filter(function (x) { return x.id === dzBolum; })[0];
    if (b) yazi = b.ad;
  }
  $("baslik").textContent = yazi;
}
function bolumAc(ad, zorla) {
  if (ad === "deck" && pcPanelGizli()) ad = "duzen"; // bilgisayarda panel gizli: açılış ve Panel'e giden yollar Düzenleyici'ye
  var gorevKilit = cihazGorevi();
  if (gorevKilit && gorevKilit.kilit && ad !== gorevKilit.bolum) return; // bu cihaz tek işe kilitli
  if (!rolBolumIzinli(ad)) ad = "deck"; // rolün açamayacağı bölüm (Ekranlar): Normal / Kilitli cihaz panele döner
  if (!bolumGorunur(ad)) ad = "deck"; // "Bu cihaz ne göstersin": bu cihazda kapalı bölüm (Sadece panel / Seçtiğim bölümler)
  if (!zorla && aktifBolum === "ekran" && ad !== "ekran" && ekranDegisti) {
    var hayir = function () { taslak = JSON.parse(JSON.stringify(V.ekranlar)); ekranDegisti = false; durumYaz(); bolumAc(ad, true); };
    hayir.yazi = T("a.ortak.kaydetmedenCik");
    return onayIste(T("a.ortak.kaydedilmemisDegisiklik"), T("a.ortak.ekranlardaYaptiginDegisikliklerH"), T("a.ortak.kaydetVeCik"), function () { $("ekranKaydet").click(); bolumAc(ad, true); }, true, hayir);
  }
  aktifBolum = ad;
  if (ad === "ayar" || ad === "hata") ayarSonHata = ad === "hata";
  // Sayfa yenilenince ya da uygulama kapatılıp açılınca aynı bölümde kalınsın (her cihaz kendi yerini hatırlar; Ayarlar'ın sekmesi ve Sohbet'in ayrı penceresi hariç)
  if (!window.SOHBET_PENCERESI) try { localStorage.setItem("yongastream_bolum", JSON.stringify({ b: ad })); } catch (e) {}
  var rehberde = ad === "ayar" && ayarGrup === "rehber";
  menuSecimiGuncelle();
  $("yardimDugme").classList.toggle("secili", rehberde);
  ["deck", "duzen", "ekran", "obs", "mikser", "sohbet", "hata", "ayar"].forEach(function (b) { $("bolum-" + b).classList.toggle("gizli", b !== ad); });
  if (ad === "obs") bolumKoru("obs", obsCiz);
  if (typeof mikserBolumDegisti === "function") bolumKoru("mikser", mikserBolumDegisti); // açılınca çizer ve canlı seviyeyi ister, çıkınca bırakır
  if (ad === "sohbet" && typeof sohbetAcildi === "function") bolumKoru("sohbet", sohbetAcildi); // son mesajları ister ve çizer (sohbet.js)
  if (typeof sohbetBakGuncelle === "function") sohbetBakGuncelle();
  bolumKoru(ad, baslikYaz);
  // Panelde üst başlık çubuğu yok: ekran düğmelere kalsın (Rehber ve OBS durumu menüde)
  document.querySelector(".ust").classList.toggle("gizli", ad === "deck");
  if (typeof altCubukCiz === "function") altCubukCiz(); // alt gezinme çubuğu (gezinme.js): telefonda her bölümde
  if (ad !== "deck") duzenlemeKapat();
  if (ad === "ekran") bolumKoru("ekran", function () { ekranAc(aktifEkran); });
  if (ad === "hata") { if (typeof gunlukIste === "function") gunlukIste(); if (typeof performansIste === "function") performansIste(); bolumKoru("hata", hataCiz); }
  if (ad === "ayar" || ad === "hata") bolumKoru(ad, function () { ayarSekmeCiz(); ayarKartlariHazirla(); });
  // Ayarlar'daki her kart ayrı korunur: biri bozuksa öbürleri çizilir
  if (ad === "ayar") [typeof mikserAyarCiz === "function" && mikserAyarCiz, obsBaglantiCiz, ayarBuCihazCiz, canliSeciciCiz, gorevYaziAyarCiz, telefonBolumAyarCiz,
    typeof cihazPanelAyarCiz === "function" && cihazPanelAyarCiz, typeof gorevCubuguAyarCiz === "function" && gorevCubuguAyarCiz,
    typeof sahipCihazlarCiz === "function" && function () { sahipCihazlarCiz(true); }, typeof ayarGecmisCiz === "function" && function () { ayarGecmisCiz(true); },
    typeof yedekCiz === "function" && function () { yedekCiz(true); }, typeof dilAyarCiz === "function" && dilAyarCiz, ayarGrup === "tanim" && telTanimCiz,
    ayarKartGorunur("platformlarIcerik") && typeof platformlarCiz === "function" && platformlarCiz,
    ayarKartGorunur("baglantilarIcerik") && typeof baglantilarCiz === "function" && baglantilarCiz,
    ayarKartGorunur("fotoKlipIcerik") && typeof fotoKlipCiz === "function" && fotoKlipCiz,
    ayarKartGorunur("cokluYayinIcerik") && typeof cokluYayinCiz === "function" && cokluYayinCiz
  ].forEach(function (f) { if (f) bolumKoru("ayar", f); });
  if (ad === "duzen") bolumKoru("duzen", function () { dzCiz(); dzBolumIcerikCiz(); });
  if (ad === "deck") bolumKoru("deck", deckCiz);
}
// ---- Hata yalıtımı (MAKRO-PLAN.md §18) ----
// Bir bölümün çizimi hata verirse sadece o bölüm etkilenir: hata kayda yazılır, bölümün başında "Bu bölüm açılamadı"
// (Parca.bos) ve bilgisayarda "Sorun bildir" düğmesi çıkar; bölümün geri kalanı ve öbür bölümler çalışmaya devam eder.
// Bölüm sonra hatasız çizilirse işaret kalkar. ad: "deck", "duzen", "ekran", "obs", "mikser", "hata", "ayar" (kap: #bolum-<ad>).
var BOLUM_HATALI = {};
function bolumKoru(ad, is) {
  try {
    is();
    if (BOLUM_HATALI[ad] === "temiz") bolumHataKaldir(ad);
    return true;
  } catch (e) {
    try { arayuzHatasi(ad + ": " + (e && e.message || e)); kayitEkle("hata", T("hata.bolumKayit", { bolum: ad }), String(e && e.stack || e).slice(0, 600)); } catch (x) { /* kayıt da bozuk */ }
    try { bolumHataGoster(ad); } catch (x) { /* gösterilemedi; kayıtta var */ }
    return false;
  }
}
function bolumHataGoster(ad) {
  var kap = document.getElementById("bolum-" + ad); if (!kap) return;
  BOLUM_HATALI[ad] = true;
  var eski = kap.querySelector(":scope > .bolum-hata"); if (eski) eski.remove();
  var uzak = document.body.classList.contains("uzak");
  var k = Parca.bos({ simge: "uyari", baslik: T("hata.bolumAcilamadi"), dugme: uzak ? null : { yazi: T("h.genel.sorunBildir"), tikla: function () {
    ayarGrup = "genel"; bolumAc("ayar", true);
    var y = document.getElementById("sorunYer"); if (y) y.scrollIntoView({ block: "center" });
  } } });
  k.classList.add("bolum-hata");
  kap.insertBefore(k, kap.firstChild);
  // Bir sonraki çizim hatasız olursa işaret kalkar
  setTimeout(function () { if (BOLUM_HATALI[ad] === true) BOLUM_HATALI[ad] = "temiz"; }, 0);
}
function bolumHataKaldir(ad) {
  delete BOLUM_HATALI[ad];
  var kap = document.getElementById("bolum-" + ad), eski = kap && kap.querySelector(":scope > .bolum-hata");
  if (eski) eski.remove();
}
// Bildirim ve pencereler hazır parçalardan (parcalar.js, TASARIM.md → "Hazır parçalar"). Bu adlar eski çağrılar için durur.
function toast(m) { Parca.bildirim(m); }
// Kaydetme sonucu: Türkmorfizm'de başta küçük lale açılır (TASARIM.md 7b-3)
function kaydedildi(m) { Parca.bildirim(m, { lale: true }); }
// Uygulamanın kendi pencereleri (tarayıcının confirm/prompt pencereleri kullanılmaz)
// tehlikesiz=true: onay düğmesi kırmızı değil, normal vurgu renginde olur. hayir.yazi varsa üç seçenekli pencere.
function onayIste(baslik, mesaj, evetYazi, evet, tehlikesiz, hayir) {
  return Parca.onay({ baslik: baslik, mesaj: mesaj, evet: evetYazi, evetIslev: evet, tehlikeli: !tehlikesiz,
    hayirIslev: hayir && !hayir.yazi ? hayir : null, ucuncu: hayir && hayir.yazi ? { yazi: hayir.yazi, islev: hayir } : null });
}
// Ad sorma penceresi (prompt yerine). tamam(ad) yalnız boş olmayan adla çağrılır.
function adSor(baslik, ipucu, varsayilan, tamam, enFazla) {
  return Parca.sor({ baslik: baslik, ipucu: ipucu, deger: varsayilan, tamam: tamam, enFazla: enFazla || 30 });
}
function dugmeSil(d, p) {
  onayIste(T("a.ortak.dugmeyiSil"), T("a.ortak.dugmeSilMetin", { ad: d.yazi }), T("a.ayarPanelleri.sil"), function () {
    var l = (p || sayfa()).dugmeler; l.splice(l.indexOf(d), 1); yerleriTemizle(d.id);
    if (typeof dz !== "undefined" && dz.secili === d.id) dz.secili = null;
    if (aktifBolum === "duzen") dzCiz();
    if (seciliTus === d.id) { seciliTus = null; panelKapat(); }
    kaydet(); deckCiz(); titret(20); toast(T("a.ortak.dugmeSilindi"));
  });
}
var TEMA_ANAHTAR = "yongastream_tema";
// Tek tema listesi (P2, karar 8.12): Koyu (Kara Yer + ceviz), OLED (gece gökyüzü), Gece (Semerkant laciverdi + firuze), Açık (Ak Keçe + çini),
// Beyaz (Açık'ın nötr eşi; data-tema="acik" + html'e .tema-beyaz, Z7 C5), Sade koyu (eski düz renk takımı; html'e .gorunum-sade), Cihaza göre. Eski ayrı "Görünüm" seçimi (yongastream_gorunum = Sade) bir kez
// "Sade koyu" temasına çevrilir; böylece hiçbir birleşim etkisiz kalmaz. index.html baştaki betik aynı kuralı ilk çizimden önce uygular.
var TEMALAR = ["koyu", "oled", "gece", "acik", "beyaz", "sade", "sistem"];
var GORUNUM_ANAHTAR = "yongastream_gorunum";
function zeminTemasi() {
  var t = "", g = ""; try { t = localStorage.getItem(TEMA_ANAHTAR) || ""; g = localStorage.getItem(GORUNUM_ANAHTAR) || ""; } catch (e) {}
  if (g) { if (g === "gorunum-sade" && t !== "acik" && t !== "sistem") t = "sade"; try { localStorage.removeItem(GORUNUM_ANAHTAR); if (t) localStorage.setItem(TEMA_ANAHTAR, t); } catch (e) {} }
  return TEMALAR.indexOf(t) >= 0 ? t : "koyu";
}
function zeminUygula() {
  var t = zeminTemasi(), gercek = t === "sistem" ? (matchMedia("(prefers-color-scheme: light)").matches ? "acik" : "koyu") : t === "sade" ? "koyu" : t === "beyaz" ? "acik" : t, h = document.documentElement;
  h.setAttribute("data-tema", gercek);
  // Parçalar her temada Türkmorfizm (.gorunum-yonga hep durur); Sade koyu sadece renk takımını ekler (tasarim.css 3d-2)
  h.classList.add("gorunum-yonga"); h.classList.toggle("gorunum-sade", t === "sade"); h.classList.toggle("tema-beyaz", t === "beyaz");
  // Açılıştaki geçici zemin (index.html) kalkar: zemini artık seçili tema verir
  yerlestir(h, { zemin: null });
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(h).getPropertyValue("--zemin").trim() || m.content;
  document.querySelectorAll("#temaSecici button").forEach(function (b) { b.classList.toggle("secili", b.dataset.tema === t); });
  Parca.tehlikeAyir(); // açık/koyu değişince tema rengi ile kırmızı arasındaki fark yeniden ölçülür (Z3-46)
}
// Köşeler (Keskin / Orta / Yuvarlak): bu cihazın seçimi (gorunumAl("kose"), Z3-53). Bilinmeyen değer "Keskin" (varsayılan, karar 8.12).
// html etiketine .kose-orta / .kose-yuvarlak (Keskin = sınıf yok); çarpan tasarim.css'te (3e). Sunucudan gelen V'de de çağrılır (baslat.js).
// ---- Görünüş bu cihazın (Z3-53, karar 9.12: "telefonla bilgisayarın tema ayarları karışmasın") ----
// Ayarlar → Görünüm'deki her seçim bu cihazda saklanır (localStorage), sunucuya yazılmaz, başka cihazı değiştirmez.
// Eskiden ortak olanlar (tema rengi, köşe, CANLI yeri, stüdyo, soluk sahne, görev yazısı, sadece simge) ilk kez ortak ayar
// gelince bir kez buraya kopyalanır (kimse görünüşünü kaybetmez); sonra ortak değer değişse de bu cihaz etkilenmez.
// Ekranlar → Tema ve logo'daki renk yayın ekranlarınındır (ortak), uygulamanın rengi buradadır.
var CIHAZ_GORUNUM_ANAHTAR = "yongastream_gorunum_cihaz";
var CIHAZ_GORUNUM_ALANLARI = ["renk", "kose", "canliYeri", "studyo", "soluk", "gorevYazi", "menuSimge"];
function cihazGorunum() { try { var o = JSON.parse(localStorage.getItem(CIHAZ_GORUNUM_ANAHTAR) || "null"); return o && typeof o === "object" ? o : null; } catch (e) { return null; } }
function ortakGorunum(ad) {
  if (ad === "renk") {
    var g = (typeof V !== "undefined" && V && V.ekranlar && V.ekranlar.genel) || {}, r = g.renk;
    return !r || (!g.renkSecildi && String(r).toLowerCase() === Parca.palet.renk("fistiki")) ? "" : r;
  }
  return typeof V !== "undefined" && V && V.gorunum ? V.gorunum[ad] : undefined;
}
function gorunumAl(ad) { var c = cihazGorunum(); return c && Object.prototype.hasOwnProperty.call(c, ad) ? c[ad] : ortakGorunum(ad); }
function gorunumKoy(ad, v) { var c = cihazGorunum() || {}; c[ad] = v; try { localStorage.setItem(CIHAZ_GORUNUM_ANAHTAR, JSON.stringify(c)); } catch (e) {} }
function cihazGorunumTohumla() {
  if (cihazGorunum()) return;
  var c = {}; CIHAZ_GORUNUM_ALANLARI.forEach(function (a) { var v = ortakGorunum(a); if (v !== undefined) c[a] = v; });
  try { localStorage.setItem(CIHAZ_GORUNUM_ANAHTAR, JSON.stringify(c)); } catch (e) {}
}
var KOSELER = ["keskin", "orta", "yuvarlak"];
function koseAl() { var k = gorunumAl("kose"); return KOSELER.indexOf(k) >= 0 ? k : "keskin"; }
function koseUygula() {
  var k = koseAl(), h = document.documentElement;
  KOSELER.forEach(function (x) { h.classList.toggle("kose-" + x, x === k && x !== "keskin"); });
  document.querySelectorAll("#koseSecici button").forEach(function (b) { b.classList.toggle("secili", b.dataset.kose === k); });
}
document.querySelectorAll("#koseSecici button").forEach(function (b) {
  b.onclick = function () { gorunumKoy("kose", b.dataset.kose); koseUygula(); };
});
document.querySelectorAll("#temaSecici button").forEach(function (b) {
  b.onclick = function () { try { localStorage.setItem(TEMA_ANAHTAR, b.dataset.tema); } catch (e) {} zeminUygula(); };
});
try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", zeminUygula); } catch (e) {}
// Türkmorfizm: arka plan deseni (Açık/Kapalı) ve sesler (varsayılan kapalı) bu cihazın seçimi; desen kapalıysa html.desen-yok (yonga.css)
var DESEN_ANAHTAR = "yongastream_desen";
function desenUygula() {
  var acik = true; try { acik = localStorage.getItem(DESEN_ANAHTAR) !== "0"; } catch (e) {}
  document.documentElement.classList.toggle("desen-yok", !acik);
  var a = document.getElementById("desenAnahtar"); if (a) a.checked = acik;
}
(function () {
  var a = document.getElementById("desenAnahtar"); if (a) a.onchange = function () { try { localStorage.setItem(DESEN_ANAHTAR, a.checked ? "1" : "0"); } catch (e) {} desenUygula(); };
  var s = document.getElementById("sesAnahtar"); if (s) { s.checked = Parca.ses.acik(); s.onchange = function () { Parca.ses.ayarla(s.checked); if (s.checked) Parca.ses.cal("tik"); }; }
  // Panel düğmesine basınca komuz tıkı (ses açıksa)
  document.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest(".tus") && !e.target.closest(".duzenleme")) Parca.ses.cal("tik"); }, true);
})();
desenUygula();
// Yazı tipi (bu cihazın seçimi): sistem (sınıf yok) / yuvarlak / klasik / dar; tasarim.css .yazi-tipi-*; ölçek motoru aynen geçerli
var YAZI_TIPI_ANAHTAR = "yongastream_yazi_tipi", YAZI_TIPLERI = ["yuvarlak", "klasik", "dar"];
function yaziTipiUygula() {
  var v = ""; try { v = localStorage.getItem(YAZI_TIPI_ANAHTAR) || ""; } catch (e) {}
  if (YAZI_TIPLERI.indexOf(v) < 0) v = "";
  YAZI_TIPLERI.forEach(function (x) { document.documentElement.classList.toggle("yazi-tipi-" + x, x === v); });
  document.querySelectorAll("#yaziTipiSecici button").forEach(function (b) { b.classList.toggle("secili", (b.dataset.tip || "") === v); });
}
document.querySelectorAll("#yaziTipiSecici button").forEach(function (b) {
  b.onclick = function () { try { localStorage.setItem(YAZI_TIPI_ANAHTAR, b.dataset.tip || ""); } catch (e) {} yaziTipiUygula(); };
});
yaziTipiUygula();
var YAZI_ANAHTAR = "yongastream_yazi";
function yaziUygula() {
  var v = "1"; try { v = localStorage.getItem(YAZI_ANAHTAR) || "1"; } catch (e) {}
  document.documentElement.style.setProperty("--yb", v);
  document.querySelectorAll("#yaziSecici button").forEach(function (b) { b.classList.toggle("secili", b.dataset.yb === v); });
}
document.querySelectorAll("#yaziSecici button").forEach(function (b) {
  b.onclick = function () { try { localStorage.setItem(YAZI_ANAHTAR, b.dataset.yb); } catch (e) {} yaziUygula(); };
});
yaziUygula();
// Alt gezinme çubuğunun belirginliği (Silik / Normal / Belirgin): bu cihazın kendi seçimi; değerler tasarim.css (.cubuk-silik, .cubuk-belirgin)
var CUBUK_ANAHTAR = "yongastream_cubuk";
function cubukUygula() {
  var v = ""; try { v = localStorage.getItem(CUBUK_ANAHTAR) || ""; } catch (e) {}
  if (v !== "silik" && v !== "belirgin" && v !== "kapali") v = "";
  document.documentElement.classList.toggle("cubuk-kapali", v === "kapali");
  document.documentElement.classList.toggle("cubuk-silik", v === "silik");
  document.documentElement.classList.toggle("cubuk-belirgin", v === "belirgin");
  document.querySelectorAll("#cubukSecici button").forEach(function (b) { b.classList.toggle("secili", (b.dataset.cubuk || "") === v); });
}
document.querySelectorAll("#cubukSecici button").forEach(function (b) {
  b.onclick = function () { try { localStorage.setItem(CUBUK_ANAHTAR, b.dataset.cubuk || ""); } catch (e) {} cubukUygula(); telefonBolumUygula(); }; // Kapalı → menü
});
cubukUygula();
// Alt çubuğun kalınlığı (İnce / Orta / Kalın): bu cihazın seçimi; ölçüler tasarim.css (.cubuk-boy-orta, .cubuk-boy-kalin)
var CUBUK_BOY_ANAHTAR = "yongastream_cubuk_boy";
function cubukBoyUygula() {
  var v = ""; try { v = localStorage.getItem(CUBUK_BOY_ANAHTAR) || ""; } catch (e) {}
  if (v !== "orta" && v !== "kalin") v = "";
  document.documentElement.classList.toggle("cubuk-boy-orta", v === "orta");
  document.documentElement.classList.toggle("cubuk-boy-kalin", v === "kalin");
  document.querySelectorAll("#cubukBoySecici button").forEach(function (b) { b.classList.toggle("secili", (b.dataset.boy || "") === v); });
}
document.querySelectorAll("#cubukBoySecici button").forEach(function (b) {
  b.onclick = function () { try { localStorage.setItem(CUBUK_BOY_ANAHTAR, b.dataset.boy || ""); } catch (e) {} cubukBoyUygula(); if (aktifBolum === "deck") deckCiz(); };
});
cubukBoyUygula();
// Alt çubukta basılı tutup gezinme hızı (Yavaş / Orta / Hızlı): bu cihazın görünüm kaydında (gorunumKoy; ortak ayara ve sunucuya gitmez).
// Parca.altCubuk hiz seçeneği (gezinme.js altCubukCiz); varsayılan Orta.
var GEZINME_HIZLARI = ["yavas", "orta", "hizli"];
function gezinmeHizi() { var h = gorunumAl("gezinmeHizi"); return GEZINME_HIZLARI.indexOf(h) >= 0 ? h : "orta"; }
function gezinmeHiziUygula() {
  var h = gezinmeHizi();
  document.querySelectorAll("#gezinmeHiziSecici button").forEach(function (b) { b.classList.toggle("secili", b.dataset.hiz === h); });
}
document.querySelectorAll("#gezinmeHiziSecici button").forEach(function (b) {
  b.onclick = function () { gorunumKoy("gezinmeHizi", b.dataset.hiz); gezinmeHiziUygula(); if (typeof altCubukCiz === "function") altCubukCiz(); };
});
gezinmeHiziUygula();
// Bu cihazdaki paneller (çubuk belirginliği gibi sadece bu cihazın seçimi, localStorage): gizli = bu cihazda gizlenen panellerin
// kimlikleri (silinmez), sira = elle verilen sıra, son = en son açılandan eskiye (kart görünümü). Cihaza görev verilmişse
// ya da kilitliyse (cihazGorevi) hiçbiri uygulanmaz: bilgisayarın verdiği ekranlar olduğu gibi görünür. Bağlantısı gezinme.js.
var CIHAZ_PANEL_ANAHTAR = "yongastream_paneller";
var cihazPanelOnbellek = null; // her çizimde localStorage okunmasın
function cihazPanelKaydi() {
  if (cihazPanelOnbellek) return cihazPanelOnbellek;
  var k = {}; try { k = JSON.parse(localStorage.getItem(CIHAZ_PANEL_ANAHTAR) || "{}") || {}; } catch (e) {}
  ["gizli", "sira", "son"].forEach(function (a) { if (!Array.isArray(k[a])) k[a] = []; k[a] = k[a].filter(function (x) { return typeof x === "string"; }); });
  return (cihazPanelOnbellek = k);
}
function cihazPanelYaz(k) { cihazPanelOnbellek = k; try { localStorage.setItem(CIHAZ_PANEL_ANAHTAR, JSON.stringify({ gizli: k.gizli, sira: k.sira, son: k.son })); } catch (e) {} }
function panelGizlemeKapali() { var g = cihazGorevi(); return !!(g && (g.kilit || g.sayfa)); }
function buCihazdaGizli(p) { return !!p && !panelGizlemeKapali() && cihazPanelKaydi().gizli.indexOf(p.id) >= 0; }
// Panelleri bu cihazın sırasına dizer: sırada olanlar o sırayla, sonradan eklenenler aslındaki sırayla arkaya
function cihazSirasi(liste) {
  if (panelGizlemeKapali()) return liste;
  var s = cihazPanelKaydi().sira; if (!s.length) return liste;
  return liste.map(function (p, i) { var j = s.indexOf(p.id); return { p: p, k: j < 0 ? s.length + i : j }; })
    .sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.p; });
}
// Ana renk: kullanıcı tema rengini seçtiyse (ya da eski varsayılandan farklıysa) o; seçmediyse görünümün kendi rengi
// (Yonga: çelik mavisi, Sade koyu: tasarim.css 2. bölümdeki yeşil). Yonga'da bu renk yüzeylere de hafifçe siner.
// Renk açık mı: parlakMi (turkmorfizm/simgeler.js; ortak.js'ten önce yüklenir, temaUygula sayfa yüklenirken çağırabilir)
function temaUygula() {
  var h = document.documentElement.style;
  var r = gorunumAl("renk"); // bu cihazın uygulama rengi (Z3-53); boşsa varsayılan
  var kok = document.documentElement.classList;
  // Son tema rengi bu cihazda saklanır; index.html'deki ilk betik onu CSS'ten önce uygular (açılışta bir an varsayılan renk görünmesin, I11)
  var sakla = function (v) { try { if (v) localStorage.setItem("yongastream_tema_rengi", v); else localStorage.removeItem("yongastream_tema_rengi"); } catch (e) {} };
  if (!r) { h.removeProperty("--vurgu"); h.removeProperty("--vurgu-yazi"); kok.remove("vurgu-koyu"); sakla(""); if (temaRengiSecici) temaRengiSecici.degerAyarla(""); Parca.tehlikeAyir(); return; }
  sakla(/^#[0-9a-f]{6}$/i.test(r) ? r : "");
  h.setProperty("--vurgu", r);
  var acikRenk = parlakMi(r);
  h.setProperty("--vurgu-yazi", acikRenk ? "var(--ustune-koyu)" : "var(--ustune-acik)");
  // Güçlü (koyu, doygun) renk: Açık temada yazı/çizgi tonu rengin kendisi (koyulaştırma çamurlaştırır); tasarim.css "vurgu-koyu"
  kok.toggle("vurgu-koyu", !acikRenk);
  if (temaRengiSecici) temaRengiSecici.degerAyarla(r);
  Parca.tehlikeAyir();
}
// Uygulamanın tema rengi bu cihazındır (gorunumAl("renk"), Z3-53); Ekranlar → Tema ve logo yayın ekranlarının rengini yazar. Eskiden: bütün cihazlara
// ortak ayarla gider (sunucu doğrular, Normal cihazda reddedilir). Ekranlar'da kaydedilmemiş taslak varsa onun rengi de güncellenir.
// Türkmorfizm takımı iki grup (adlar köşeli renk kartlarında; değerler tasarim.css --y-tema-* ile aynı): pasteller (Adaçayı varsayılan)
// ve güçlüler (P2, karar 8.12: sert, doygun tarihsel aileler; hepsi beyaz yazıyla 5.2:1, koyu zeminde ≥3.2:1, açık kartta ≥5:1).
var TEMA_RENKLERI = Parca.palet.renkler; // tek palet motorda (turkmorfizm/parcalar.js PALET)
var temaRengiSecici = null;
(function () {
  var kap = document.getElementById("temaRengiAlan"); if (!kap) return;
  temaRengiSecici = Parca.renkSecici({ notr: false, deger: "", etiket: T("h.genel.temaRengi"), anlik: false, degisince: function (c) {
    gorunumKoy("renk", c || ""); temaUygula(); // sadece bu cihaz (Z3-53); yayın ekranlarının rengi Ekranlar'da
  } });
  kap.appendChild(temaRengiSecici);
  // Yükleme sırasında burada bir hata olursa ortak.js'in geri kalanı (bağlantı dinleyicileri, menü listeleri) çalışmaz: hata kayda
  try { temaUygula(); } catch (e) { arayuzHatasi(e && e.message || e); kayitEkle("hata", "Tema rengi uygulanamadı", String(e && e.stack || e).slice(0, 600)); } // dil-tr
})();
function titret(ms) { try { if ($("ayarTitresim").checked && navigator.vibrate) navigator.vibrate(ms || 15); } catch (e) {} }
// Titreşim bu cihazın kendi tercihidir (ortak ayara yazılmaz). iPhone'da navigator.vibrate yok: titret() sessizce bir şey yapmaz.
// Neden bazen hiç titremez: Android'deki Chrome telefon sessiz moddayken titreşimi yok sayar; 10–20 ms'lik titreşimi de
// birçok telefonun motoru hissettirmez. Bu yüzden tekerlek/topuz adımı tik(): en az 30 ms titreşim + kısa tık sesi (Web Audio;
// sessiz modda da duyulur, ayrı açılıp kapanır). Çok sık çağrılırsa (45 ms'den sık) atlanır: art arda titreşim bir öncekini keser.
var tikSon = 0, tikSesi = null;
function tik() {
  var s = Date.now(); if (s - tikSon < 45) return; tikSon = s;
  titret(30);
  var k = $("ayarTikSesi"); if (!k || !k.checked) return;
  try {
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!tikSesi) tikSesi = new C();
    if (tikSesi.state === "suspended") tikSesi.resume();
    var t = tikSesi.currentTime, o = tikSesi.createOscillator(), g = tikSesi.createGain();
    o.type = "square"; o.frequency.value = 1900;
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
    o.connect(g); g.connect(tikSesi.destination); o.start(t); o.stop(t + 0.03);
  } catch (e) {}
}
(function () {
  [["ayarTitresim", "yongastream_titresim"], ["ayarTikSesi", "yongastream_tiksesi"]].forEach(function (x) {
    var k = $(x[0]); if (!k) return;
    try { if (localStorage.getItem(x[1]) === "0") k.checked = false; } catch (e) {}
    k.addEventListener("change", function () { try { localStorage.setItem(x[1], k.checked ? "1" : "0"); } catch (e) {} });
  });
})();

// Kaydırılan bütün alanlar kenarda zemine solar (Parca.kaydirSolma; Z-10, Z-11): bölümler, Ekranlar'ın içerik ızgarası (bilgisayarda
// sekmeler ve Kaydet çubuğu kaydırılan alanın dışında), Düzenleyici'nin yan sütunları (arama ve Kaydet çubukları yapışkan)
document.querySelectorAll("main > .bolum, #bolum-ekran > .ekran-izgara").forEach(function (b) { Parca.kaydirSolma(b); });
Parca.ozetOku(document.body); // bütün açılır özetler (details/summary) motorun tek okuyla (karar 14.12; ayar penceresi body'de)
Parca.desenUstu(document.querySelector("main")); // desen üstündeki yazının altında desen geri çekilir (Z5-5; motor kuralı)
document.querySelectorAll(".dz-sol, .dz-sag").forEach(function (b) { Parca.kaydirSolma(b, { ust: b.querySelector(".dz-ara"), alt: b.querySelector(".dz-kaydet") }); });
// OBS durumu
var OBS = null, baglantiDurum = "kopuk", obsSonBildirilen = null;
baglanti.on("baglanti", function (d) {
  baglantiDurum = d;
  var r = $("rozetBaglanti");
  r.className = "rozet gizli " + (d === "bagli" ? "iyi" : "kotu");
  // Panel öğesinin simgesi OBS durumunu gösterir: yeşil = bağlı, kırmızı = bağlı değil (obsDurumSimgesi, motorun durum simgesi)
  var pb = document.querySelector('nav.menu button[data-bolum="deck"]');
  if (pb) { pb.classList.toggle("obs-iyi", d === "bagli"); pb.classList.toggle("obs-kotu", d !== "bagli"); pb.title = d === "bagli" ? T("a.ortak.panelObsBagli") : T("a.ortak.panelObsBagliDegil"); }
  // Bilgisayarda Panel gizliyken aynı işaret OBS öğesinde
  var ob = document.querySelector('nav.menu button[data-bolum="obs"]');
  if (ob) { ob.classList.toggle("obs-iyi", d === "bagli"); ob.classList.toggle("obs-kotu", d !== "bagli"); ob.title = d === "bagli" ? T("a.ortak.obsBagli") : T("a.ortak.obsBagliDegil"); }
  obsDurumSimgesi();
  r.lastChild.textContent = d === "bagli" ? T("a.ortak.obsBagli2") : T("a.ekranlar.obsBagliDegil");
  // Durum bildirimi durum değişince bir kez (HG 3. düzeltme 5): yeniden bağlanan cihaz ya da yeniden deneme aynı durumu tekrar yazmaz
  if (d !== obsSonBildirilen) {
    // Açılışta OBS hiç bağlı değilse (OBS kapalı ya da kullanılmıyor) sakin türde bir kez; bağlıyken kopma uyarıdır
    var ilk = obsSonBildirilen === null;
    kayitEkle(d === "bagli" || ilk ? "bilgi" : "uyari", d === "bagli" ? T("a.ortak.obsBaglantisiKuruldu") : ilk ? T("a.baglanti.sunucuAcikAmaObs") : T("a.ortak.obsBaglantisiKoptu"));
    obsSonBildirilen = d;
  }
  deckCiz();
});
// Programın kendisine (bilgisayardaki sunucuya) ulaşılamıyorsa ayrı bir uyarı: kullanıcı ekranın neden
// tepki vermediğini bilsin. Kısa kopmalarda yanıp sönmesin diye 1,5 sn bekler.
// Panel açıkken kopan bağlantı (C kartı): şerit "Yeniden bağlanılıyor…" (dönen yıldız), Panel düğmeleri soluk ve basılmaz (yonga.css
// body.sunucu-yok; klavyeye karşı ızgara inert, C2 kartı); bağlantı gelince şerit kalkar, kısa "Bağlandı". Hiç bağlanamamış sayfa (ilk açılış) önceki uzun sözü gösterir.
var sunucuBantZ = null, sunucuBirKezBaglandi = false, sunucuBantYeniden = false;
function sunucuBantGuncelle(bagli) {
  clearTimeout(sunucuBantZ);
  if (bagli) {
    var kopuktu = document.body.classList.contains("sunucu-yok");
    sunucuBirKezBaglandi = true;
    $("sunucuBant").classList.add("gizli"); document.body.classList.remove("sunucu-yok"); $("izgara").inert = false;
    if (kopuktu) toast(T("a.ortak.baglandi"));
    return;
  }
  sunucuBantZ = setTimeout(function () {
    if (baglanti.reddedildi || baglanti.sunucuBagli) return; // eşleşmemiş cihazın kendi uyarısı var
    if (sunucuBirKezBaglandi !== sunucuBantYeniden) {
      sunucuBantYeniden = sunucuBirKezBaglandi;
      durumSeridiKur("sunucuBant", sunucuBantYeniden ? { konu: "sunucu", baslik: T("a.ortak.yenidenBaglaniliyor"), alt: false } : { konu: "sunucu", baslik: T("h.genel.yongastreamPrograminaBaglanilami") });
    }
    // Panel düğmeleri klavyeyle de (Enter/boşluk) basılmasın: ızgara etkisiz (inert); görünüş yonga.css'te
    $("sunucuBant").classList.remove("gizli"); document.body.classList.add("sunucu-yok"); $("izgara").inert = true;
  }, 1500);
}
baglanti.on("sunucu", sunucuBantGuncelle);
// Sunucu bağlantı şeridi (Z5): motorun sorun durumu parçası (Parca.durum, şerit biçimi: motif takımının dönen sekiz köşeli yıldızı +
// "<ad> bağlı değil · bağlanmayı deniyor"; önceki bant gibi düğmesiz). Yeri içerik alanının üstü, sol menüyle aynı üst çizgide (css/yonga.css);
// menünün yeri şerit olsa da olmasa da değişmez.
function durumSeridiKur(id, o) {
  var eski = $(id); if (!eski) return;
  var s = Parca.durum(Object.assign({ bicim: "serit", tur: "kopuk", deniyor: true }, o)); s.id = id; s.classList.add("gizli"); eski.replaceWith(s);
}
durumSeridiKur("sunucuBant", { konu: "sunucu", baslik: T("h.genel.yongastreamPrograminaBaglanilami") });
if (GERCEK_MOD) sunucuBantGuncelle(false);

// Menüde sadece simgeler (Ayarlar → Görünüm; bütün cihazlarda ortak, Düzenleyici'deki çerçeve de buna göre hesaplanır)
function menuSimgeUygula() { document.body.classList.toggle("menu-simge", !!gorunumAl("menuSimge")); }

// Telefon/tablette alt menüde (tablette yan menüde) hangi bölümler olsun (bilgisayarda Ayarlar → Genel → "Telefonda görünecek
// bölümler"; bütün cihazlarda ortak). Her yere Panel merkezinden gidildiği için (gezinme.js) yeni kurulumda hepsi KAPALI ve menü
// hiç görünmez. Bu ayarı eskiden değiştirmiş kurulum (kayıtta OBS/Ekranlar seçimi var) eski menüsünü korur: Panel, Makro, Ayarlar
// açık, OBS ve Ekranlar seçtiği gibi. Yeni ayar ekranı bütün bölümleri birlikte yazar. Düzenleyici telefonda hiç yoktur.
var TELEFON_BOLUMLERI = ["deck", "makro", "ekran", "obs", "mikser", "sohbet", "ayar"];
var TELEFON_BOLUM_ESKI = { deck: true, makro: true, ekran: false, obs: true, mikser: false, sohbet: false, ayar: true };
// "Alt menü" anahtarı (V.gorunum.altMenuKapali): kapalıyken menü hiç yok, bölüm seçimleri saklı kalır
function altMenuKapali() { return !!(V.gorunum && V.gorunum.altMenuKapali); }
function telefonBolumAyari(b) { return !altMenuKapali() && telefonBolumSecimi(b); }
function telefonBolumSecimi(b) {
  var t = (V.gorunum && V.gorunum.telefonBolum) || {};
  if (typeof t[b] === "boolean") return t[b];
  var eski = Object.keys(t).some(function (k) { return typeof t[k] === "boolean"; });
  return eski ? !!TELEFON_BOLUM_ESKI[b] : false;
}
function altMenuVar() { return TELEFON_BOLUMLERI.some(telefonBolumAyari); }
// ---- Cihaz görevi (çok cihazlı kullanım) ----
// Bilgisayardaki Düzenleyici → cihaz ayarından her telefon/tablete "açılınca ne göstersin" (c.acilis: "sayfa:<id>" ya da
// "bolum:obs|ekran|mikser|sohbet|ayar") ve "sadece bunu göstersin" (c.kilit) verilir. Ayar ortak dosyada durduğu için değişince
// o cihaz anında oraya geçer. Sadece telefon/tablette (body.uzak) uygulanır.
function buCihazKaydi() {
  if (!document.body.classList.contains("uzak")) return null;
  return cihazBul((baglanti.kimlik && baglanti.kimlik.id) || buCihazId()) || null;
}
// Bu cihazda görünen panel sayfaları: cihaza sayfa atanmışsa sadece onlar, yoksa hepsi
function gorunurSayfalar() {
  var l = cihazSayfaListesi(buCihazKaydi());
  // Cihaza sayfa atanmışsa atananlar (yayın ve makro birlikte); yoksa açık olan bölümün (yayın ya da makro) sayfaları
  var liste = l.length ? V.sayfalar.filter(function (p) { return l.indexOf(p.id) >= 0; })
    : V.sayfalar.filter(function (p) { return sayfaTuru(p) === panelTuru; });
  // Makro panelinde etkin mod varsa sadece o modun ekranları (cihaza sayfa atanmışsa mod etkilemez)
  if (!l.length && panelTuru === "makro" && typeof modSayfaFiltre === "function") liste = modSayfaFiltre(liste);
  // Gizlenen sayfalar (silinmeden kapatılanlar) hiçbir cihazda görünmez; bu cihazda gizlenenler (cihazPanelKaydi) sadece burada
  // görünmez; sıra bu cihazın sırası. Hepsi gizliyse ilki görünür (ekran boş kalmasın)
  liste = cihazSirasi(liste);
  var acik = liste.filter(function (p) { return !p.gizli && !buCihazdaGizli(p) && !yoneticiGizliMi(p); });
  if (acik.length) return acik;
  var genel = liste.filter(function (p) { return !p.gizli; });
  return (genel.length ? genel : liste).slice(0, 1);
}
// Yönetici cihazın verdiği kilit (c.yoneticiKilit = panel kimliği; yonetici.js, sunucu/yonetici.js aynı kuralı uygular):
// bilgisayarın verdiği kilidin içindeyse önce gelir; sayfa atanmış cihazda "sade" kalır.
function cihazGorevi() {
  var c = buCihazKaydi(); if (!c) return null;
  var g = bilgisayarGorevi(c), yk = c.yoneticiKilit;
  if (yk && V.sayfalar.some(function (s) { return s.id === yk; }) && (!g || !g.kilit || (g.sayfalar ? g.sayfalar.indexOf(yk) >= 0 : g.sayfa === yk)))
    return g && g.sade ? { bolum: "deck", sayfa: yk, sayfalar: [yk], kilit: true, sade: true, anahtar: "yonetici:" + yk } : { bolum: "deck", sayfa: yk, kilit: true, anahtar: "yonetici:" + yk };
  return g;
}
// Yönetici bu cihazda gizlediyse (c.yoneticiGizli) panel hiçbir listede görünmez; kilitli olduğu panel hariç
function yoneticiGizliMi(p) {
  var c = buCihazKaydi(); if (!c || !p || !Array.isArray(c.yoneticiGizli) || c.yoneticiGizli.indexOf(p.id) < 0) return false;
  var g = cihazGorevi(); return !(g && g.sayfa === p.id);
}
// Bilgisayarın Düzenleyici'de verdiği görev (sayfa ataması, açılış, kilit)
function bilgisayarGorevi(c) {
  // Sayfa atanmış cihaz: sadece o sayfalar, menü yok ("sade"), başka bölüme geçilmez
  var atanmis = cihazSayfaListesi(c);
  if (atanmis.length) return { bolum: "deck", sayfa: null, sayfalar: atanmis, kilit: true, sade: true, anahtar: "sayfalar:" + atanmis.join(",") };
  if (!c.acilis) return null;
  var p = String(c.acilis).split(":"), anahtar = c.acilis + "|" + !!c.kilit;
  if (p[0] === "sayfa" && V.sayfalar.some(function (s) { return s.id === p[1]; })) return { bolum: "deck", sayfa: p[1], kilit: !!c.kilit, anahtar: anahtar };
  if (p[0] === "bolum" && ["obs", "ekran", "mikser", "sohbet", "ayar"].indexOf(p[1]) >= 0) return { bolum: p[1], sayfa: null, kilit: !!c.kilit, anahtar: anahtar };
  return null; // sayfa silinmişse görev yok sayılır (cihaz kilitli kalmasın)
}
var sonGorev = null;
function gorevUygula() {
  var g = cihazGorevi(), kilitli = !!(g && g.kilit);
  document.body.classList.toggle("gorev-kilit", kilitli);
  document.body.classList.toggle("gorev-sayfa-kilit", kilitli && !!g.sayfa);
  var sadeydi = document.body.classList.contains("sade-cihaz");
  document.body.classList.toggle("sade-cihaz", !!(g && g.sade));
  if (g && g.sayfalar && (g.sayfalar.indexOf(aktifSayfa) < 0 || g.anahtar !== sonGorev)) {
    if (g.sayfalar.indexOf(aktifSayfa) < 0) aktifSayfa = g.sayfalar[0];
    if (aktifBolum === "deck") deckCiz();
  } else if (sadeydi && !(g && g.sade) && aktifBolum === "deck") deckCiz(); // atama kalktı: bütün sayfalar geri gelir
  document.querySelectorAll("nav.menu button[data-bolum]").forEach(function (b) { b.classList.toggle("gorev-gizli", kilitli && b.dataset.bolum !== g.bolum); });
  if (!g) { sonGorev = null; return; }
  var degisti = g.anahtar !== sonGorev; sonGorev = g.anahtar;
  if (!degisti && !kilitli) return; // serbest cihaz: sadece görev ilk verildiğinde/değiştiğinde oraya götürülür
  if (g.sayfa && aktifSayfa !== g.sayfa) { aktifSayfa = g.sayfa; if (aktifBolum === "deck") deckCiz(); }
  if (aktifBolum !== g.bolum) bolumAc(g.bolum, true);
}

// Rol kapısı (Z3-28; sunucudaki karşılığı sunucu/roller.js tanimYazabilir): tanım ve bütün cihazları etkileyen ayar sadece bilgisayar
// ya da Sahip cihazdan yazılır. Normal ve Kilitli cihaz yazamayacağı ekranı görmez: Ekranlar bölümü (ekran ayarları formu) ve
// Ayarlar'da data-ortak işaretli ayarlar (body.tanimsiz, duzenleyici.css). Kilitli rol sadece kendi sayfasının düğmelerine basar
// (sunucu/yonetici.js kilitDenetle diğer her tetiği reddeder): Makro, OBS, Mikser bölümleri de yok. Bilgisayar bu cihaza görev
// olarak bir bölüm verdiyse (Düzenleyici → cihaz → açılış) o bölüm açılır.
function tanimYazar() { var k = baglanti.kimlik; return !document.body.classList.contains("uzak") || !!(k && (k.yerel || k.tanim)); }
function kilitliRol() { var k = baglanti.kimlik; return document.body.classList.contains("uzak") && !!(k && !k.yerel && k.rol === "kilitli"); }
// Telefonun klavyesi (E2; sunucudaki karşılığı sunucu/roller.js klavyeKullanabilir): bilgisayar, Sahip ve bilgisayarın izin verdiği
// Normal cihaz. Sadece görünüş içindir (klavye düğmesi); sunucu izinsiz cihazdan geleni zaten reddeder.
function klavyeIzinli() { var k = baglanti.kimlik; return !document.body.classList.contains("uzak") || !!(k && (k.yerel || k.klavye)); }
var ROL_BOLUMLERI = { ekran: "tanim", makro: "kilitsiz", obs: "kilitsiz", mikser: "kilitsiz", sohbet: "kilitsiz" }; // sohbet: Kilitli cihaza sunucu da göndermez (sunucu/sohbet.js)
function rolBolumIzinli(b) {
  var kosul = ROL_BOLUMLERI[b];
  if (!kosul || (kosul === "tanim" ? tanimYazar() : !kilitliRol())) return true;
  var g = cihazGorevi(); return !!(g && g.bolum === b);
}
function rolUygula() {
  document.body.classList.toggle("tanimsiz", !tanimYazar());
  if (typeof aktifBolum !== "undefined" && !rolBolumIzinli(aktifBolum)) bolumAc("deck", true);
}
baglanti.on("kimlik", function () { rolUygula(); telefonBolumUygula(); });
// ---- "Bu cihaz ne göstersin" (iş kartı CC; sunucudaki karşılığı sunucu/roller.js, yonetici.js bolumDenetle) ----
// Bilgisayar ya da Sahip cihaz her eşleşmiş cihaz için seçer (Ayarlar → Cihazlar, ayarlar.js cihazSatirlari): Hepsi (varsayılan, alan yok),
// Sadece panel (c.goster "panel": menü ve bölümler yok, ekranın tamamı düğme paneli) ya da Seçtiğim bölümler (c.goster "secili" +
// c.bolumler). Kayıt ortak ayardaki cihaz kaydında: değişince bütün cihazlara aynı anda gelir; "Cihazı dene" taklit ettiği cihazın
// kaydını okuduğu için bu ayarı da kendiliğinden taklit eder. Panel (yayın ve makro sayfaları) her zaman görünür. Rol yetkiyi belirler
// (rolBolumIzinli ayrıca uygulanır); bilgisayarın kilitlediği bölüm görev olduğu için görünür sayılır. Sadece telefon/tablette.
var GORUNUM_BOLUMLERI = ["ekran", "obs", "mikser", "sohbet", "ayar"]; // sunucu/roller.js ile aynı
function buCihazGorunumu() {
  var c = buCihazKaydi(), tur = c && (c.goster === "panel" || c.goster === "secili") ? c.goster : "hepsi";
  return { tur: tur, bolumler: tur === "secili" && Array.isArray(c.bolumler) ? c.bolumler.filter(function (b) { return GORUNUM_BOLUMLERI.indexOf(b) >= 0; }) : [] };
}
function bolumGorunur(b) {
  // Sohbet (PB) sohbet veren bir platform bağlıyken var (sohbet.js sohbetVar); yokken bilgisayarda da telefonda da hiçbir yerde görünmez
  if (b === "sohbet" && !(typeof sohbetVar === "function" && sohbetVar())) return false;
  if (!document.body.classList.contains("uzak") || b === "deck") return true;
  var g = buCihazGorunumu(); if (g.tur === "hepsi") return true;
  var gorev = cihazGorevi(); if (gorev && gorev.kilit && gorev.bolum === b) return true;
  if (b === "makro") return g.tur !== "panel"; // makro sayfaları paneldir; "Sadece panel"de sadece menüdeki ayrı girişi yok
  return g.tur === "secili" && g.bolumler.indexOf(b) >= 0;
}
function telefonBolumAcik(b) {
  if (!rolBolumIzinli(b)) return false;
  var gorev = cihazGorevi(); if (gorev && gorev.kilit && gorev.bolum === b) return true; // kilitli görevi o bölümse menüde de görünür
  if (!bolumGorunur(b) || (b === "deck" && buCihazGorunumu().tur === "panel")) return false; // "Sadece panel": menü hiç yok
  return telefonBolumAyari(b);
}
function telefonBolumUygula() {
  var uzak = document.body.classList.contains("uzak"), menuVar = false;
  // Bu cihazda alt çubuk "Kapalı" ve menüde hiç bölüm yoksa eski menü kendiliğinden görünür (kullanıcı gezinmesiz kalmasın).
  // "Sadece panel"de menü bilerek yok (paneller arası kaydırarak geçilir).
  var zorla = document.documentElement.classList.contains("cubuk-kapali") && !TELEFON_BOLUMLERI.some(telefonBolumAcik) && buCihazGorunumu().tur !== "panel";
  var g = cihazGorevi(), kilit = !!(g && g.kilit);
  TELEFON_BOLUMLERI.forEach(function (b) {
    var d = document.querySelector('nav.menu button[data-bolum="' + b + '"]'), acik = telefonBolumAcik(b) || (zorla && !kilit && TELEFON_BOLUM_ESKI[b] && bolumGorunur(b));
    if (d) d.classList.toggle("tel-gizli", !acik);
    if (acik) menuVar = true;
  });
  document.body.classList.toggle("alt-menu-yok", uzak && !menuVar);
  if (typeof altCubukCiz === "function") altCubukCiz();
  if (!uzak) return;
  // Menüde kapalı bölümlere Panel merkezinden gidilir; telefonda sadece Düzenleyici ve Hata Ayıklama yok.
  // Bu cihazda kapatılan bölümdeyse (başka cihazdan az önce kapatıldı) panele döner.
  if (aktifBolum === "duzen" || aktifBolum === "hata" || !bolumGorunur(aktifBolum)) bolumAc("deck", true);
}
var TELEFON_BOLUM_KUTU = { deck: "telBolumDeck", makro: "telBolumMakro", ekran: "telBolumEkran", obs: "telBolumObs", mikser: "telBolumMikser", sohbet: "telBolumSohbet", ayar: "telBolumAyar" };
// Ayarlar → Genel → "Telefonda görünecek bölümler": telefonda da görünür (14.11.2026'ya kadar sadece bilgisayarda vardı; eski
// kurulumda açık kalan menü telefondan kapatılamıyordu). Üstte "Alt menü" anahtarı, altında bölümler (anahtar kapalıyken gizli).
function telefonBolumAyarCiz() {
  var kap = $("telAltMenu"), secim = $("telBolumSecim");
  if (kap) {
    kap.textContent = "";
    kap.appendChild(Parca.anahtar({ yazi: T("a.ortak.altMenu"), acik: !altMenuKapali(), degisince: function (acik) {
      if (acik) {
        delete V.gorunum.altMenuKapali;
        // Hiç bölüm seçili değilse menü yine boş kalırdı: eski menünün bölümleri açılır
        if (!TELEFON_BOLUMLERI.some(telefonBolumSecimi)) { var t0 = {}; TELEFON_BOLUMLERI.forEach(function (x) { t0[x] = !!TELEFON_BOLUM_ESKI[x]; }); V.gorunum.telefonBolum = t0; }
      } else V.gorunum.altMenuKapali = true;
      kaydet(); telefonBolumUygula(); telefonBolumAyarCiz();
      if (aktifBolum === "duzen") dzCiz();
    } }));
  }
  if (secim) secim.classList.toggle("gizli", altMenuKapali());
  TELEFON_BOLUMLERI.forEach(function (b) {
    var k = $(TELEFON_BOLUM_KUTU[b]); if (!k) return;
    k.checked = telefonBolumSecimi(b);
    k.onchange = function () {
      // Bütün bölümler birlikte yazılır: kayıt eksiksiz olur, eski/yeni varsayılan karışmaz
      var t = {}; TELEFON_BOLUMLERI.forEach(function (x) { t[x] = telefonBolumSecimi(x); });
      t[b] = k.checked;
      V.gorunum.telefonBolum = t; kaydet(); telefonBolumUygula();
      if (aktifBolum === "duzen") dzCiz();
    };
  });
}

baglanti.on("durum", function (d) { OBS = d; obsKimlikEsle(); deckCiz(); if (aktifBolum === "obs") obsCiz(); });

// Düğmeler OBS'teki sahne/sese kalıcı kimlikle (UUID) bağlıdır. OBS'te ad değişince düğmenin hedefi ve
// (adı OBS'teki adla aynıysa) yazısı da güncellenir. Kimliği olmayan eski düğmeler ada göre bir kez eşlenir.
// Kaydı sadece bilgisayardaki sayfa yapar (birden çok cihaz aynı anda yazmasın).
function obsKimlikEsle() {
  if (!GERCEK_MOD || !OBS || !baglanti.kimlik || !baglanti.kimlik.yerel || !sunucuAyarHazir) return;
  var ters = function (m) { var r = {}; Object.keys(m || {}).forEach(function (k) { r[m[k]] = k; }); return r; };
  var harita = { sahne: [OBS.sahneKimlik || {}, ters(OBS.sahneKimlik)], ses: [OBS.sesKimlik || {}, ters(OBS.sesKimlik)] };
  var degisti = false;
  var tumu = []; V.sayfalar.forEach(function (p) { tumu = tumu.concat(p.dugmeler); }); tumu = tumu.concat(V.kutuphane || []);
  tumu.forEach(function (d) {
    var g = d.gorev || {}, h = harita[g.tur]; if (!h) return;
    if (g.hedefUuid && h[1][g.hedefUuid] && h[1][g.hedefUuid] !== g.hedef) {
      var yeni = h[1][g.hedefUuid];
      if (d.yazi === g.hedef) d.yazi = yeni;
      kayitEkle("bilgi", T("a.ortak.obsTeAdiDegisti"), g.hedef + " → " + yeni);
      g.hedef = yeni; degisti = true;
    } else if (!g.hedefUuid && h[0][g.hedef]) { g.hedefUuid = h[0][g.hedef]; degisti = true; }
  });
  if (degisti) kaydet();
  if (typeof kameralariKendiliginden === "function") kameralariKendiliginden();
}

function gorevYazisiAcik() { return gorunumAl("gorevYazi") !== false; }
function kayitSureYazi() {
  if (!OBS || !OBS.kayit) return "0:00";
  var s = Math.floor((Date.now() - (OBS.kayitBaslangic || Date.now())) / 1000);
  return Math.floor(s / 60) + ":" + pad(s % 60);
}
function canliYeri() { return gorunumAl("canliYeri") || "dugme"; }
function canliSureYazi() {
  if (!OBS || !OBS.yayin) return "0:00";
  var s = Math.floor((Date.now() - OBS.yayinBaslangic) / 1000);
  return Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60) : Math.floor(s / 60) + ":" + pad(s % 60);
}
setInterval(function () {
  var canli = OBS && OBS.yayin;
  document.querySelectorAll(".canli-sure").forEach(function (n) { n.textContent = canliSureYazi(); });
  document.querySelectorAll(".kayit-sure").forEach(function (n) { n.textContent = kayitSureYazi(); });
  $("rozetCanli").classList.toggle("gizli", !canli || canliYeri() === "dugme");
  if (canli) {
    var s = Math.floor((Date.now() - OBS.yayinBaslangic) / 1000);
    $("canliSure").textContent = Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60) : Math.floor(s / 60) + ":" + pad(s % 60);
  }
}, 1000);
function pad(n) { return (n < 10 ? "0" : "") + n; }
