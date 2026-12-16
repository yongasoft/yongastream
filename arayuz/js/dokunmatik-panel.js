// yongastream · dokunmatik-panel.js · Tam ekran dokunmatik yüzey paneli + telefonun klavyesi (iş kartı E)
"use strict";
// Sayfa türü "dokunmatik" (Düzenleyici → Paneller → "Dokunmatik yüzey paneli"; bir tane). Düğme almaz: bütün ekran yüzey
// (Parca.dokunmatikPanel). panel.js deckCizIc her çizimde dokunmatikSayfasiCiz'i sorar; panel yerindeyse yeniden kurulmaz
// (durum değişikliğinde klavye kapanmasın, dokunuş kesilmesin).
//   Fare: makro.js dokunmatikOlaylari (paneldeki 3×2 yüzeyle aynı mesaj ve aynı tanım: DOKUNMATIK_VARSAYILAN; hız/ivme/kaydırma ortak).
//   Ekranda sadece yüzey + tek klavye düğmesi (E3): tık, sağ tık (iki parmak dokunma), kaydırma (iki parmak) yüzeyin hareketleriyle.
//   Klavye: telefonun kendi klavyesi (görünmez yazı kutusu). Canlı: kutudaki her değişiklik farkıyla gider (eklenen yazı "y",
//   silinen her harf için "sil"; klavyenin Enter/Tab/oklar tuşları "t"). Kutuda hep bir işaret harfi (ISARET) durur: boş kutuda silme
//   de algılansın. Uzun yapıştırma KL_PARCA harflik parçalara bölünür; gönderme saniyede
//   KL_MESAJ mesaj / KL_HARF harfle sınırlı sırayla akar (sunucunun sınırının altında; sunucu ayrıca kısar).
// Güvenlik sunucuda (sunucu/klavye.js: şifreli bağlantı, izin (E2: bilgisayar, Sahip ve bilgisayarın izin verdiği Normal cihaz;
// izinsiz cihazda klavye düğmesi görünmez: klavyeIzinli), Kilitli cihaz yok, sabit tuş listesi, sınırlar). Burada yazılan yazı hiçbir
// yere yazılmaz (kayıt, hata, bildirim): sadece mesajla gider. Kilitli cihazda panel kullanılamaz görünür (sunucu da reddeder).
var KL_PARCA = 64, KL_HARF = 300, KL_MESAJ = 40, KL_KUYRUK = 4000, KL_ISARET = String.fromCharCode(0x200B), KL_SIFIRLA = 40;
var dpAktif = null; // { kok, sayfa, klavye: kullanıldı mı }

// ---- Gönderme: sırayla, saniyelik bütçeyle (yapıştırılan uzun yazı kaybolmasın) ----
var kKuyruk = [], kBekleyen = 0, kPencere = { bas: 0, harf: 0, mesaj: 0 }, kZ = null;
function klavyeYolla(m, harf) {
  if (kBekleyen + harf > KL_KUYRUK) { kontrolUyar(T("sunucu.klavye.c.kisildi")); return; }
  kKuyruk.push({ m: m, n: harf }); kBekleyen += harf;
  if (dpAktif) dpAktif.klavye = true;
  klavyeBosalt();
}
function klavyeBosalt() {
  clearTimeout(kZ); kZ = null;
  while (kKuyruk.length) {
    var t = Date.now(); if (t - kPencere.bas >= 1000) kPencere = { bas: t, harf: 0, mesaj: 0 };
    var x = kKuyruk[0];
    if (kPencere.mesaj + 1 > KL_MESAJ || kPencere.harf + x.n > KL_HARF) { kZ = setTimeout(klavyeBosalt, 1005 - (t - kPencere.bas)); return; }
    kKuyruk.shift(); kBekleyen -= x.n; kPencere.mesaj++; kPencere.harf += x.n;
    if (typeof baglanti.gonder !== "function" || !baglanti.gonder(x.m)) {
      kKuyruk = []; kBekleyen = 0; kontrolUyar(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return;
    }
  }
}
// Yazı: denetim karakterleri atılır (Enter ayrı tuş), KL_PARCA harflik parçalar
function yaziYolla(y) {
  var l = Array.from(String(y).replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ""));
  for (var i = 0; i < l.length; i += KL_PARCA) { var p = l.slice(i, i + KL_PARCA); klavyeYolla({ tip: "klavye", y: p.join("") }, p.length); }
}
function tusYolla(ad, d) { var m = { tip: "klavye", t: ad }; if (d && d.length) m.d = d; klavyeYolla(m, 1); }
baglanti.on("klavyeSonuc", function (m) {
  // "Hepsini durdur" (E2): gönderilmeyi bekleyen yazı atılır
  if (m.iptal) { clearTimeout(kZ); kZ = null; kKuyruk = []; kBekleyen = 0; return; }
  if (!m.ok && m.hata) toast(m.hata);
});
// İzin değişince (bilgisayar Düzenleyici'de açtı/kapattı; rol değişti) açık panel klavyeli/klavyesiz yeniden kurulur
baglanti.on("kimlik", function () { if (dpAktif && dpAktif.klavyeVar !== klavyeIzinli() && typeof deckCiz === "function" && aktifBolum === "deck") deckCiz(); });

// ---- Panel ----
function dokunmatikKilitli() { var g = typeof cihazGorevi === "function" ? cihazGorevi() : null; return kilitliRol() || !!(g && g.kilit); }
// izg: #izgara, sy: gösterilecek sayfa. Dokunmatik sayfasıysa çizer (ya da yerinde bırakır) ve true döner; değilse açık paneli kapatır.
function dokunmatikSayfasiCiz(izg, sy) {
  var bu = !!(sy && sy.tur === "dokunmatik");
  $("bolum-deck").classList.toggle("dokunmatik-sayfa", bu);
  izg.classList.toggle("dokunmatik-izgara", bu);
  var klavyeVar = klavyeIzinli();
  if (dpAktif && (!bu || dpAktif.sayfa !== sy.id || !izg.contains(dpAktif.kok) || dokunmatikKilitli() || dpAktif.klavyeVar !== klavyeVar)) dokunmatikPaneliKapat();
  if (!bu) return false;
  if (dpAktif) return true; // yerinde: yeniden kurulmaz
  izg.innerHTML = "";
  if (dokunmatikKilitli()) { izg.appendChild(Parca.bos({ simge: "dokunmatik", baslik: T("a.dokunmatikPanel.kilitli") })); return true; }
  // Klavye izni yoksa (E2; Normal cihaz, bilgisayar izin vermedi) klavye düğmesi yok: panel sadece yüzeydir
  var id = DOKUNMATIK_VARSAYILAN, kok = Parca.dokunmatikPanel({
    klavyesiz: !klavyeVar,
    klavye: function (acik) { if (acik) girdiSifirla(); else if (dpAktif && dpAktif.klavye) klavyeBirak(); }
  });
  dpAktif = { kok: kok, sayfa: sy.id, klavye: false, klavyeVar: klavyeVar };
  izg.appendChild(kok);
  // Fare: paneldeki dokunmatik yüzeyle aynı olaylar (aynı tanım): dokunma sol tık, iki parmak dokunma sağ tık, iki parmak kaydırma
  dokunmatikOlaylari(kok.yuzey, { gorev: { tur: "dokunmatik", hedef: id } }, kok.yuzey);
  if (klavyeVar) klavyeOlaylari(kok);
  return true;

  function girdiSifirla() { kok.girdi.value = KL_ISARET; try { kok.girdi.setSelectionRange(1, 1); } catch (x) {} kok.onceki = KL_ISARET; }
}
// Panelden çıkılınca (başka panel, sayfa gizlendi): klavye kapanır, yarıda kalmış değiştirici varsa sunucu bırakır
function dokunmatikPaneliKapat() {
  var a = dpAktif; dpAktif = null;
  if (!a) return;
  a.kok.klavyeKapat();
  if (a.klavye) klavyeBirak();
}
function klavyeBirak() { if (typeof baglanti.gonder === "function") baglanti.gonder({ tip: "klavye", e: "birak" }); }
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && dpAktif) { dpAktif.kok.klavyeKapat(); if (dpAktif.klavye) klavyeBirak(); } });
window.addEventListener("pagehide", function () { if (dpAktif && dpAktif.klavye) klavyeBirak(); });
// Başka bölüme geçilince (Panel bölümü gizlenir) klavye tamamen kapanır (E3)
(function () {
  var b = document.getElementById("bolum-deck");
  if (b && typeof MutationObserver === "function") new MutationObserver(function () { if (dpAktif && b.classList.contains("gizli")) dpAktif.kok.klavyeKapat(); }).observe(b, { attributes: true, attributeFilter: ["class"] });
})();

// ---- Klavye: canlı yazma ----
var DP_KLAVYE_TUSU = { Enter: "enter", Tab: "tab", Escape: "esc", ArrowLeft: "sol", ArrowRight: "sag", ArrowUp: "yukari", ArrowDown: "asagi" };
function klavyeOlaylari(kok) {
  var g = kok.girdi, yaziyor = false;
  kok.onceki = g.value = KL_ISARET;
  g.addEventListener("compositionstart", function () { yaziyor = true; });
  g.addEventListener("compositionend", function () { yaziyor = false; setTimeout(sifirlaGerekirse, 0); });
  g.addEventListener("input", function () {
    var eski = kok.onceki || "", yeni = g.value, i = 0;
    while (i < eski.length && i < yeni.length && eski[i] === yeni[i]) i++;
    var c = eski.charCodeAt(i - 1); if (i > 0 && c >= 0xD800 && c <= 0xDBFF) i--; // vekil çiftini ortadan bölme
    var silinen = Array.from(eski.slice(i)).length, eklenen = yeni.slice(i);
    kok.onceki = yeni;
    for (var k = 0; k < silinen; k++) tusYolla("sil");
    if (eklenen) yaziYolla(eklenen);
    sifirlaGerekirse();
  });
  g.addEventListener("keydown", function (e) {
    var ad = DP_KLAVYE_TUSU[e.key];
    if (!ad) return;
    e.preventDefault();
    // Kelime yazılırken gelen Enter: önce kelime kutuya düşsün (sıra korunur)
    if (yaziyor) setTimeout(function () { tusYolla(ad); }, 30); else tusYolla(ad);
  });
  // Kutu boşaldıysa ya da çok uzadıysa (kelime bitmişken) yeniden işaret harfine
  function sifirlaGerekirse() {
    if (yaziyor) return;
    if (g.value === "" || g.value.length > KL_SIFIRLA) { g.value = KL_ISARET; try { g.setSelectionRange(1, 1); } catch (x) {} kok.onceki = KL_ISARET; }
  }
}
