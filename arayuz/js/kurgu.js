// yongastream · kurgu.js · Kurgu işaretleri (O9)
"use strict";
// =====================================================================
// KURGU İŞARETLERİ
//   Kayıt ya da yayın sürerken basınca o anın süresi + türü, bilgisayarda kayıt dosyasının yanındaki düz yazı dosyasına yazılır
//   (sunucu/kurgu.js). Düğme: gorev { tur: "kurguIsareti", isaret, not } ya da "Burayı kes" { tur: "kesIsareti", katman }.
//   isaret sabit listeden (sunucu/islemler.js KURGU_ISARETLERI); not düğmede yazılı kısa yazı. "Not" işaretinde basınca küçük
//   kutu açılır (anlık not, I7), süre basış anına göre yazılır. katman sadece "Burayı kes"te: OBS'te yazı görünsün mü (varsayılan
//   açık); diğer işaretlerde bu seçenek kalktı (I8), eski kayıtlı katman yok sayılır. Kaç işaret konduğu ve son işaret dosyasının
//   adı bütün cihazlara aynı anda gelir (mesaj "kurgu"); tam yol gelmez.
// =====================================================================
var KURGU_TURLERI = [["ses", T("a.kurgu.sesiDuzelt")], ["goruntu", T("a.kurgu.goruntuEkle")], ["gecis", T("a.kurgu.gecisEkle")], ["dikey", T("a.kurgu.dikey")], ["not", T("a.kurgu.not")]];
var KURGU = { acik: false, sayi: 0, son: "", sonAd: "", sonSayi: 0, programlar: [], bulunan: "duz" };
// Kurgu programı seçeneklerinin adları; hangi seçeneklerin olduğu sunucudan gelir (sunucu/kurgu-bicimler.js KURGU_PROGRAMLARI)
var KURGU_PROGRAM_ADI = { duz: T("a.kurgu.programDuz"), premiere: T("a.kurgu.programPremiere"), finalcut: T("a.kurgu.programFinalCut") };

baglanti.on("kurgu", function (m) {
  KURGU = { acik: !!m.acik, sayi: m.sayi || 0, son: m.son || "", sonAd: typeof m.sonAd === "string" ? m.sonAd.slice(0, 200) : "", sonSayi: m.sonSayi || 0,
    programlar: Array.isArray(m.programlar) ? m.programlar.filter(function (p) { return KURGU_PROGRAM_ADI[p]; }) : [],
    bulunan: KURGU_PROGRAM_ADI[m.bulunan] ? m.bulunan : "duz" };
  if (typeof deckCiz === "function") deckCiz();
  if (typeof obsCiz === "function" && typeof aktifBolum !== "undefined" && aktifBolum === "obs") obsCiz();
  kurguProgramCiz();
});
baglanti.on("ayarlar", function () { kurguProgramCiz(); });

// Ayarlar → Genel → Kurgu programı (iş kartı J): kayıt bitince işaretlerin ayrıca yazılacağı kurgu programı dosyası. Ortak ayar
// V.kurguProgrami (bilgisayar ya da Sahip; kart data-ortak). Seçilmemişse sunucunun bulduğu kurulu program seçili görünür.
function kurguProgramCiz() {
  var k = $("kurguProgramIcerik"); if (!k) return;
  k.textContent = "";
  var liste = KURGU.programlar.length ? KURGU.programlar : ["duz"];
  var secili = V && liste.indexOf(V.kurguProgrami) >= 0 ? V.kurguProgrami : KURGU.bulunan;
  k.appendChild(Parca.alan({ etiket: T("a.kurgu.kurguProgrami"), etiketGizli: true, deger: secili,
    secenekler: liste.map(function (p) { return [p, KURGU_PROGRAM_ADI[p]]; }),
    degisince: function (v) { V.kurguProgrami = v; kaydet(); } }));
}

// Düzenleyicideki alanlar (dugme-paneli.js): tür, not, OBS'te görünsün mü
function kurguAlanlari(g) {
  var parcalar = [];
  if (g.tur === "kurguIsareti") {
    if (!g.isaret) g.isaret = "ses";
    parcalar.push(Parca.alan({ etiket: T("a.kurgu.isaret"), secenekler: KURGU_TURLERI, deger: g.isaret, degisince: function (v) { g.isaret = v; } }));
    parcalar.push(Parca.alan({ etiket: T("a.kurgu.not"), deger: g.not || "", enFazla: 80, degisince: function (v) { g.not = String(v).slice(0, 80); } }));
    delete g.katman; // eski kayıttaki "OBS'te yazı görünsün" düşer
  } else parcalar.push(Parca.anahtar({ yazi: T("a.kurgu.obsTeYaziGorunsun"), acik: g.katman !== false, degisince: function (a) { g.katman = a; } }));
  return el("div", {}, parcalar);
}

// Düğmeye basınca (ayar-menusu.js calistir). "Not": kutu açılır (düğmedeki sabit not içinde hazır), Tamam'la gider;
// kutu açıkken geçen süre "gecikme" olarak gider, sunucu süreyi basış anına göre yazar. Vazgeç: işaret konmaz.
function kurguIsaretKoy(d) {
  var g = d.gorev || {}, isaret = g.isaret || "ses";
  function gonder(not, gecikme) {
    return komutGonder("kurguIsareti", { isaret: isaret, not: not, gecikme: gecikme }, T("a.kurgu.kurguIsareti")).then(function (s) {
      if (s.isaret) { geriBildirim(d, s.isaret.sure + " ✓"); toast(s.isaret.sure + " · " + s.isaret.ad); }
    }, function () {});
  }
  if (isaret !== "not") return gonder(g.not || "", 0);
  var basis = Date.now();
  Parca.sor({ baslik: T("a.kurgu.not"), etiket: T("a.kurgu.not"), deger: g.not || "", enFazla: 80, bosOlabilir: true,
    tamam: function (v) { gonder(v, Date.now() - basis); } });
  return Promise.resolve();
}

// Son kurgu işaretleri dosyası (I6): her cihazda dosya adı + işaret sayısı; bilgisayar penceresinde "Klasörde göster"
// (yol sayfaya gelmez, masaustu/onyukle.cjs kurguDosyasiGoster). Gösterecek dosya yoksa null.
function kurguSonDosyaSatiri() {
  if (!KURGU.sonAd) return null;
  var goster = window.yongaMasaustu && typeof window.yongaMasaustu.kurguDosyasiGoster === "function" && baglanti.kimlik && baglanti.kimlik.yerel;
  return Parca.satir({ simge: "kalem", ad: KURGU.sonAd, alt: T("a.kurgu.sonNotlarSayi", { sayi: KURGU.sonSayi }),
    sag: goster ? [Parca.dugme({ yazi: T("a.kurgu.sonNotlariAc"), simge: "klasor", sadeceSimge: true, tur: "kucuk", tikla: function () {
      window.yongaMasaustu.kurguDosyasiGoster().then(function (ok) { if (!ok) toast(T("a.kurgu.sonNotlarBulunamadi")); }, function () {});
    } })] : null });
}

// Düğmenin üstündeki rozet (panel.js durum): bu kayıtta/yayında kaç işaret var
function kurguDurumu(g, s) {
  if (g.tur !== "kurguIsareti" && g.tur !== "kesIsareti") return;
  if (KURGU.acik && KURGU.sayi) { s.etiket = T("a.kurgu.isaretSayi", { sayi: KURGU.sayi }); s.etiketTur = "acik-e"; }
}
