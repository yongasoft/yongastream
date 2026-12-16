// yongastream · veri.js · Veri: düğmeler, şablonlar, ekran ayarları, kaydetme
"use strict";
// =====================================================================
// 3) VERİ: düğmeler, şablonlar, ekran ayarları (cihazda saklanır)
// =====================================================================
// Hazır renk paletleri tek yerde (TEMIZLIK B2). Sıra önemli: düğme, kütüphane grubu ve sayfa renkleri sıra numarasıyla seçilir.
// Kullanıcının kaydettiği renklere dokunmaz; sadece seçicide sunulan ve yeni öğeye verilen hazır renkler.
var HAZIR_RENKLER = {
  dugme: [Parca.palet.renk("kursun"), Parca.palet.renk("fistiki"), Parca.palet.renk("semerkant"), Parca.palet.renk("patlican"), Parca.palet.renk("ayva"), Parca.palet.renk("bakir"), Parca.palet.renk("kokboya"), Parca.palet.renk("halic"), Parca.palet.renk("kursun"), Parca.palet.renk("ak")],
  kutuphane: [Parca.palet.renk("civit"), Parca.palet.renk("turkuaz"), Parca.palet.renk("ayva"), Parca.palet.renk("lavanta"), Parca.palet.renk("bakir"), Parca.palet.renk("halic"), Parca.palet.renk("kokboya"), Parca.palet.renk("kursun")],
  sayfa: [Parca.palet.renk("kokboya"), Parca.palet.renk("ayva"), Parca.palet.renk("ak"), Parca.palet.renk("semerkant"), Parca.palet.renk("fistiki"), Parca.palet.renk("patlican"), Parca.palet.renk("halic"), Parca.palet.renk("bakir")]
};
var RENKLER = HAZIR_RENKLER.dugme;
// obs: true → OBS bağlıyken çalışır; Düzenleyici/Kütüphane'de "OBS" rozeti buradan (telefon panelinde gösterilmez)
var GOREVLER = {
  sahne:     { ad: T("a.kutuphane.sahneyeGec"), obs: true, hedef: "sahne" },
  ses:       { ad: T("a.kutuphane.sesiKapatAc"), obs: true, hedef: "ses" },
  sahneSes:  { ad: T("a.veri.yayindakiSahnedeSesiAc"), obs: true, hedef: "ses" },
  kaynak:    { ad: T("a.veri.kaynagiGosterGizle"), obs: true, hedef: "kaynak" },
  yayin:     { ad: T("a.veri.yayiniBaslatDurdur"), obs: true, kilit: true },
  kayit:     { ad: T("a.veri.kaydiBaslatDurdur"), obs: true },
  replay:    { ad: T("a.baglanti.replayKaydet"), obs: true },
  molaUzat:  { ad: T("a.veri.molayi1DkUzat") },
  molaKisalt:{ ad: T("a.veri.molayi1DkKisalt") },
  bantGoster:{ ad: T("a.otomasyon.sosyalBandiSimdiGoster"), obs: true },
  kayanBant: { ad: T("a.veri.kayanBandiAcKapat"), obs: true },
  otomasyon: { ad: T("a.veri.otomasyonuCalistirDurdur") },
  kesIsareti:{ ad: T("a.veri.kesmeIsaretiBasiliTutunca"), obs: true },
  // Kurgu işareti (O9): kayıt/yayın süresi kaydın yanındaki yazı dosyasına (kurgu.js); isaret, not, katman düğmede
  kurguIsareti:{ ad: T("a.veri.kurguIsaretiSesiDuzelt"), obs: true },
  sayfa:     { ad: T("a.veri.baskaSayfayaGit"), hedef: "sayfa" },
  coklu:     { ad: T("a.veri.molaModuSahneMikrofon"), obs: true },
  kisayol:   { ad: T("a.veri.obsKisayolunuCalistir"), obs: true, hedef: "kisayol" },
  filtre:    { ad: T("a.veri.filtreyiAcKapat"), obs: true, hedef: "filtre" },
  gecis:     { ad: T("a.kutuphane.gecisEfektiniSec"), obs: true, hedef: "gecis" },
  sanalKamera: { ad: T("a.veri.sanalKamerayiAcKapat"), obs: true },
  studyo:    { ad: T("a.veri.studyoModunuAcKapat"), obs: true },
  ekranGoruntusu: { ad: T("a.baglanti.ekranGoruntusuAl"), obs: true },
  // Foto al / klip al (T): yayın oturumuna kaydedilir (sunucu/foto-klip.js); yayın sonu ekranı bunları kullanacak
  fotoAl:    { ad: T("a.fotoKlip.fotoAl"), obs: true },
  klipAl:    { ad: T("a.fotoKlip.klipAl"), obs: true },
  tamEkran:  { ad: T("a.veri.kamerayiTamEkranYap"), obs: true, hedef: "kamera" },
  // Kamera konumu: yer sunucudaki sabit listeden (sunucu/sahneler.js KONUMLAR); düğmede konum (tek yer) ya da "sira" + sira [yer]
  kameraKonum: { ad: T("a.veri.kamerayiHazirYereTasi"), obs: true, hedef: "kamera" },
  // Makro paneli: tanım bilgisayardaki makrolar.json'da, düğme sadece kimliği taşır
  makro:     { ad: T("a.veri.makroyuCalistirDurdur"), hedef: "makro" },
  makroDurdur: { ad: T("a.kutuphane.butunMakrolariDurdur") },
  // Ses efekti: çalma düğmesi makrodur (işlem "sesCal"); bu görev sadece çalan sesi durdurur
  sesDurdur: { ad: T("a.makro.sesEfektiniDurdur") },
  // Sayaçlar (ölüm, galibiyet…): tanım ve değer bilgisayarda (veri/sayaclar.json), düğme sadece kimliği taşır
  sayac: { ad: T("a.veri.sayacSayi"), hedef: "sayac" },
  sayacArti: { ad: T("a.veri.sayaciArtir"), hedef: "sayac" },
  sayacEksi: { ad: T("a.veri.sayaciAzalt"), hedef: "sayac" },
  sayacSifirla: { ad: T("a.sayaclar.sayaciSifirla"), hedef: "sayac" },
  // Program geçişi: basınca açık programların listesi (sunucudan, sadece bu cihaza); dokunulan program bilgisayarda öne gelir
  programGecis: { ad: T("a.veri.programGecisiAcikProgramlar") },
  // Klasörden düğme (DK Ek 2): hedef onaylı öğenin kimliği (sunucu/klasor-dugmeleri.js); düğme sadece listeden gelir, elle seçilmez
  klasorOgesi: { ad: T("a.klasorDugmeleri.programiAc"), gizli: true },
  // Tekerlek ve kaydırıcı: tanım bilgisayardaki makrolar.json'da ("kontroller"), düğme sadece kimliği taşır
  tekerlek:  { ad: T("a.makro.tekerlek"), hedef: "kontrol" },
  kaydirici: { ad: T("a.makro.kaydirici"), hedef: "kontrol" },
  // Dokunmatik yüzey (touchpad): ayarı (hız, ivme) yine makrolar.json "kontroller"de; hazır olanın kimliği "dokunmatik"
  dokunmatik: { ad: T("a.kutuphane.dokunmatikYuzey"), hedef: "kontrol" },
  // Sanal topuz (O6): hedef topuz numarası "1"…"8"; ne yaptığı bilgisayardaki profilde (veri/topuz.json), öndeki programa göre
  topuz: { ad: T("a.veri.topuzProgramaGore"), hedef: "topuz" },
  // Göstergeler (widget): basınca bir şey yapmaz, bilgi gösterir
  yayinDurumu: { ad: T("a.veri.gostergeYayinDurumuBit"), obs: true },
  bilgisayarDurumu: { ad: T("a.veri.gostergeBilgisayarCpuFps") },
  saat: { ad: T("a.veri.gostergeSaatVeYayin") },
  sayacGosterge: { ad: T("a.veri.gostergeMolaBasliyorSayaci") },
  // Medya kontrolü: bilgisayarda o an ne çalıyorsa (ad, uygulama, süre, oynat/duraklat, önceki/sonraki, sarma); hedef yok
  medya: { ad: T("a.veri.medyaKontroluCalanSarki") },
  // Görev çubuğu (5. iş): açık programlar + CPU/RAM/yayın; basınca Bilgisayar sayfası (widgetlar.js); hedef yok
  gorevCubugu: { ad: T("a.veri.gorevCubuguAcikProgramlar") },
  // Yayın listeleri (O10a): tanım ve maddeler bilgisayarda (veri/listeler.json), düğme sadece listenin kimliğini taşır
  gorevListesi: { ad: T("a.veri.gorevlerYayinListesininMaddeleri"), hedef: "liste" },
  gorevTamam: { ad: T("a.veri.gorevTamamlandiSiradakiMadde"), hedef: "liste" },
  // Bilgi bandı (O10b): tanım bilgisayarda (veri/yayin-ekranlari.json), düğme sadece bandın kimliğini taşır
  bilgiBandi: { ad: T("a.veri.bilgiBandiGosterGizle"), hedef: "bant" },
  // Grup çerçevesi (Topuz 2): basınca bir şey yapmaz; başlık düğmenin yazısı, içindekiler her cihazın düzeninde çerçevenin içinde
  // duranlar (cihazlar.js grupIcindekiler). Sadece Düzenleyici → Paneller'deki "Çerçeve ekle"den gelir, görev olarak seçilmez.
  grup: { ad: T("a.veri.grupCercevesi"), gizli: true }
};
// Görev seçim kutusunda başlıklar (Z3-31: 47 görev tek düz listedeydi). Burada olmayan görev "Diğer"e düşer (yeni görev kaybolmaz).
var GOREV_GRUPLARI = [
  ["obs", ["sahne", "ses", "sahneSes", "kaynak", "yayin", "kayit", "replay", "coklu", "kisayol", "filtre", "gecis", "sanalKamera", "studyo", "ekranGoruntusu", "fotoAl", "klipAl", "tamEkran", "kameraKonum"]],
  ["ekran", ["molaUzat", "molaKisalt", "bantGoster", "kayanBant", "bilgiBandi", "gorevListesi", "gorevTamam", "kesIsareti", "kurguIsareti"]],
  ["sayac", ["sayac", "sayacArti", "sayacEksi", "sayacSifirla"]],
  ["bilgisayar", ["makro", "makroDurdur", "sesDurdur", "otomasyon", "programGecis", "klasorOgesi", "medya", "tekerlek", "kaydirici", "dokunmatik", "topuz"]],
  ["panel", ["sayfa", "yayinDurumu", "bilgisayarDurumu", "saat", "sayacGosterge", "gorevCubugu"]]
];
// Parca.alan için gruplu görev seçenekleri; uygun(tur) verilirse sadece uyanlar
function gorevSecenekleri(uygun) {
  var kullanilan = {}, ok = function (t) { return !!GOREVLER[t] && !GOREVLER[t].gizli && (!uygun || uygun(t)); };
  var l = GOREV_GRUPLARI.map(function (g) {
    return { grup: T("a.veri.gorevGrubu." + g[0]), secenekler: g[1].filter(ok).map(function (t) { kullanilan[t] = 1; return [t, GOREVLER[t].ad]; }) };
  });
  l.push({ grup: T("a.veri.gorevGrubu.diger"), secenekler: Object.keys(GOREVLER).filter(function (t) { return !kullanilan[t] && ok(t); }).map(function (t) { return [t, GOREVLER[t].ad]; }) });
  return l;
}
var GOREV_KISA = { sahne: T("a.kutuphane.sahneyeGec"), ses: T("a.veri.sesiAcKapat"), sahneSes: T("a.veri.buSahnedeAcKapat"), kaynak: T("a.veri.gosterGizle"), yayin: T("a.kutuphane.yayin"), kayit: T("a.veri.kayitAcKapat"), replay: T("a.kutuphane.sonAniKaydet"),
  molaUzat: T("a.veri.molayi1DkUzat"), molaKisalt: T("a.veri.molayi1DkKisalt"), bantGoster: T("a.kutuphane.bandiSimdiGoster"), kesIsareti: T("a.veri.basiliTutBurayiKes"), kurguIsareti: T("a.kurgu.kurguIsareti"), kayanBant: T("a.veri.kayanBantAcKapat"), otomasyon: T("sunucu.bolum.otomasyon"), sayfa: T("a.veri.sayfayaGit"), coklu: T("a.kutuphane.molaSahnesiMikrofonKapali"),
  kisayol: T("a.veri.obsKisayolu"), filtre: T("a.veri.filtreAcKapat"), gecis: T("a.ayarMenusu.gecisEfekti"), sanalKamera: T("a.kutuphane.sanalKamera"), studyo: T("a.kutuphane.studyoModu"), ekranGoruntusu: T("a.kutuphane.ekranGoruntusu"), fotoAl: T("a.fotoKlip.fotoAl"), klipAl: T("a.fotoKlip.klipAl"), tamEkran: T("a.veri.tamEkranNormal"), kameraKonum: T("a.sahneler.kameraKonumu"),
  makro: T("sunucu.bolum.makro"), makroDurdur: T("a.kutuphane.hepsiniDurdur"), sesDurdur: T("a.kutuphane.sesiDurdur"), sayacArti: T("a.makro.artir"), sayacEksi: T("a.makro.azalt"), sayacSifirla: T("a.ayarlar.sifirla"), programGecis: T("a.kutuphane.programlar"), klasorOgesi: T("a.klasorDugmeleri.programiAc"), gorevTamam: T("a.veri.siradakiniTamamla"), bilgiBandi: T("a.veri.bandiGosterGizle") };
function yeniId() { return Math.random().toString(36).slice(2, 9); }

function varsayilan() {
  return {
    surum: 1,
    izgara: { telefon: { sutun: 3, kare: 0, bosluk: 10 }, yatay: { sutun: 6, kare: 0, bosluk: 8 }, tablet: { sutun: 5, kare: 0, bosluk: 12 } },
    cihazlar: [
      { id: "c1", ad: T("a.baslat.telefonum"), tur: "telefon", olcu: { g: 390, y: 844 } },
      { id: "c2", ad: T("a.baslat.tabletim"), tur: "tablet", olcu: { g: 820, y: 1180 } }
    ],
    duzenler: {}, taslaklar: {}, kutuphane: [], kategoriler: [], gizliGruplar: [], gorunum: { canliYeri: "dugme" },
    sablonlar: [
      { id: "s1", ad: T("a.veri.sahneDugmesi"), renk: Parca.palet.renk("kursun"), w: 1, h: 1, yaziBoyu: 13 },
      { id: "s2", ad: T("a.veri.buyukKirmizi"), renk: Parca.palet.renk("kokboya"), w: 2, h: 1, yaziBoyu: 16 }
    ],
    sayfalar: [
      { id: "p1", ad: T("sunucu.bolum.sahneler"), dugmeler: [
        { id: yeniId(), yazi: T("a.baglanti.basliyor"), simge: "baslat", renk: Parca.palet.renk("semerkant"), w: 1, h: 1, gorev: { tur: "sahne", hedef: T("a.baglanti.basliyor") } },
        { id: yeniId(), yazi: T("a.baglanti.oyun"), simge: "oyun", renk: Parca.palet.renk("fistiki"), w: 1, h: 1, gorev: { tur: "sahne", hedef: T("a.baglanti.oyun") } },
        { id: yeniId(), yazi: T("a.baglanti.mola"), simge: "kahve", renk: Parca.palet.renk("ayva"), w: 1, h: 1, gorev: { tur: "sahne", hedef: T("a.baglanti.mola") } },
        { id: yeniId(), yazi: T("a.baglanti.kisaAra"), simge: "gecis", renk: Parca.palet.renk("patlican"), w: 1, h: 1, gorev: { tur: "sahne", hedef: T("a.baglanti.kisaAra") } },
        { id: yeniId(), yazi: T("a.baglanti.18Uyari"), simge: "uyari", renk: Parca.palet.renk("bakir"), w: 1, h: 1, gorev: { tur: "sahne", hedef: T("a.baglanti.18Uyari") } },
        { id: yeniId(), yazi: T("a.baglanti.mikrofon"), simge: "mikrofon", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "ses", hedef: T("a.baglanti.mikrofon") } },
        { id: yeniId(), yazi: T("a.kutuphane.yayin"), simge: "canli", renk: Parca.palet.renk("kokboya"), w: 2, h: 1, basiliTut: true, gorev: { tur: "yayin" } },
        { id: yeniId(), yazi: T("h.rehber.molaModu"), simge: "kahve", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "coklu" } }
      ]},
      { id: "p2", ad: T("a.veri.sesVeKaynak"), dugmeler: [
        { id: yeniId(), yazi: T("a.baglanti.mikrofon"), simge: "mikrofon", renk: Parca.palet.renk("kursun"), w: 2, h: 2, gorev: { tur: "ses", hedef: T("a.baglanti.mikrofon") } },
        { id: yeniId(), yazi: T("a.veri.oyunSesi"), simge: "ses", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "ses", hedef: T("a.veri.oyunSesi") } },
        { id: yeniId(), yazi: T("a.veri.masaustu"), simge: "ses", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "ses", hedef: T("a.baglanti.masaustuSes") } },
        { id: yeniId(), yazi: T("a.veri.takipEtGorseli"), simge: "kalp", renk: Parca.palet.renk("halic"), w: 1, h: 1, gorev: { tur: "kaynak", hedef: T("a.veri.takipEtGif") } },
        { id: yeniId(), yazi: T("a.ayarMenusu.kamera"), simge: "kamera", renk: Parca.palet.renk("halic"), w: 1, h: 1, gorev: { tur: "kaynak", hedef: T("a.ayarMenusu.kamera") } },
        { id: yeniId(), yazi: T("a.kutuphane.kayit"), simge: "kayit", renk: Parca.palet.renk("kursun"), w: 1, h: 1, basiliTut: true, gorev: { tur: "kayit" } },
        { id: yeniId(), yazi: T("a.kutuphane.replay"), simge: "tekrar", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "replay" } }
      ]},
      { id: "p3", ad: T("sunucu.bolum.ekranlar"), dugmeler: [
        { id: yeniId(), yazi: T("a.ayarMenusu.mola1Dk"), simge: "arti", renk: Parca.palet.renk("ayva"), w: 1, h: 1, gorev: { tur: "molaUzat" } },
        { id: yeniId(), yazi: T("a.ayarMenusu.mola1Dk2"), simge: "eksi", renk: Parca.palet.renk("ayva"), w: 1, h: 1, gorev: { tur: "molaKisalt" } },
        { id: yeniId(), yazi: T("a.ekranlar.sosyalBant"), simge: "yildiz", renk: Parca.palet.renk("semerkant"), w: 1, h: 1, gorev: { tur: "bantGoster" } },
        { id: yeniId(), yazi: T("a.veri.sahnelereDon"), simge: "sayfa", renk: Parca.palet.renk("kursun"), w: 1, h: 1, gorev: { tur: "sayfa", hedef: "p1" } }
      ]}
    ],
    ekranlar: {
      genel: { renk: Parca.palet.renk("fistiki"), logo: "", hatirlatma: T("a.veri.buAradaTakipEtmeyi") },
      basliyor: { baslik: T("a.ekranlar.yayinBirazdanBasliyor"), dk: 5, ses: true, arkaplan: "" },
      mola: { baslik: T("a.ekranlar.kisaBirMolaVeriyorum"), dk: 2, ses: true, arkaplan: "" },
      ara: { baslik: T("a.ekranlar.sahneGeciliyor"), arkaplan: "" },
      bant: { kick: "", instagram: "ornekhesap", youtube: "ornekkanal", twitch: "", sure: 7, ara: 45, konum: "sol-alt" }
    }
  };
}
// Gerçek sürümde ilk kurulum BOŞ başlar: örnek düğme, örnek cihaz ve kişisel hesap yok.
// Düğmeler OBS'ten (Düzenleyici → Kütüphane → OBS'ten çek) ya da Düzenleyici'deki kütüphaneden eklenir.
var _ornekVarsayilan = varsayilan;
varsayilan = function () {
  var v = _ornekVarsayilan();
  if (!GERCEK_MOD) return v;
  v.cihazlar = [];
  v.sayfalar = [{ id: "p1", ad: "Panel", dugmeler: [] }];
  v.ekranlar.bant = { kick: "", instagram: "", youtube: "", twitch: "", sure: 7, ara: 45, konum: "sol-alt" };
  v.ekranlar.basliyor.baslik = T("a.ekranlar.yayinBirazdanBasliyor");
  return v;
};
var ANAHTAR = "yongastream_v1";
var V;
try { V = JSON.parse(localStorage.getItem(ANAHTAR)); } catch (e) {}
if (!V || V.surum !== 1) V = varsayilan();
// Eski kayıtlara yeni alanları ekle (sunucudan gelen ayarlar için de çalışır)
function vDuzelt(V) {
  if (!V.cihazlar) V.cihazlar = [];
  if (!V.sablonlar) V.sablonlar = [];
  if (!V.otomasyonlar) V.otomasyonlar = []; // [{ id, ad, adimlar: [{ tur, hedef, hedefUuid, sn }] }]
  if (!V.duzenler) V.duzenler = {};
  if (!V.taslaklar) V.taslaklar = {};
  if (!V.kutuphane) V.kutuphane = [];
  if (!V.kategoriler) V.kategoriler = [];
  if (!V.gizliGruplar) V.gizliGruplar = [];
  if (!V.kameralar) V.kameralar = []; // Kameralarım: [{id, ad, kaynakUuid, kaynakAd}]
  if (!V.gorunum) V.gorunum = { canliYeri: "dugme" };
  if (!V.izgara) V.izgara = {};
  ["telefon", "yatay", "tablet"].forEach(function (t) {
    if (!V.izgara[t]) V.izgara[t] = { sutun: t === "yatay" ? 6 : t === "tablet" ? 5 : 3 };
    if (V.izgara[t].kare == null) V.izgara[t].kare = 0;
    if (V.izgara[t].bosluk == null) V.izgara[t].bosluk = 10;
  });
  // Programın koyduğu hazır adlar (kullanıcı değiştirmediyse) bu cihazın dilinde (dil.js Dil.hazir); kaydedilirse o dilde kalır
  try {
    var hz = function (o, alanlar) { if (o) alanlar.forEach(function (a) { if (typeof o[a] === "string") o[a] = Dil.hazir(o[a]); }); };
    (V.sayfalar || []).forEach(function (s) { hz(s, ["ad"]); (s.dugmeler || []).forEach(function (d) { hz(d, ["yazi", "alt"]); }); });
    (V.kutuphane || []).forEach(function (d) { hz(d, ["yazi", "alt"]); });
    [V.sablonlar, V.cihazlar, V.kategoriler, V.kameralar].forEach(function (l) { (l || []).forEach(function (o) { hz(o, ["ad"]); }); });
  } catch (e) { /* adlar olduğu gibi kalır */ }
  return V;
}
vDuzelt(V);
// Gerçek sürümde ayarlar bilgisayardaki sunucuda tek dosyada durur (sunucu/veri/ayarlar.json).
// Tarayıcıdaki kopya sadece sunucuya ulaşılamadığında açılış için yedektir.
// Ezilmeye karşı: her kayıt, bu cihazın en son gördüğü sunucu sürümünü (sunucuSurum) taşır. Sunucudaki sürüm
// o arada başka bir cihaz yüzünden ilerlediyse sunucu kaydı reddeder ve güncel ayarları geri yollar.
// Aynı anda tek kayıt yolda olur (ayarGonderimde); o sırada yapılan değişiklik onay gelince gönderilir (ayarKirli).
var ayarGonderZ = null, sunucuAyarHazir = false, bekleyenAyar = false, sunucuSurum = null, ayarGonderimde = false, ayarKirli = false;
// ayarKullaniciDegisti: gönderilmeyi bekleyen kayıtta kullanıcının kendi yaptığı bir değişiklik var mı?
// (telefonun ölçüsünü bildirmesi gibi kendiliğinden kayıtlar çakışırsa "değişikliğin uygulanmadı" uyarısı çıkmasın diye)
var ayarKullaniciDegisti = false, ayarOnayZ = null;
function kaydet(otomatik) {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(V)); } catch (e) {}
  if (!GERCEK_MOD || !sunucuAyarHazir || DENEME) return; // "Cihazı dene" hiçbir şey kaydetmez (sunucu da kabul etmez)
  if (!otomatik) ayarKullaniciDegisti = true;
  clearTimeout(ayarGonderZ);
  ayarGonderZ = setTimeout(ayarGonder, 300);
}
function ayarGonder() {
  if (ayarGonderimde) { ayarKirli = true; return; }
  if (typeof dugmeDuzeniTemizle === "function") dugmeDuzeniTemizle(V); // DK 5: silinen kategoriye/düğmeye bağlı kayıt sunucuya gitmesin
  if (baglanti.gonder({ tip: "ayarlarKaydet", V: V, temel: sunucuSurum })) {
    bekleyenAyar = false; ayarGonderimde = true;
    // Onay 6 sn içinde gelmezse kayıt takılı kalmasın: yeniden gönderilir
    clearTimeout(ayarOnayZ);
    ayarOnayZ = setTimeout(function () { if (ayarGonderimde) { ayarGonderimde = false; ayarKirli = false; ayarGonder(); } }, 6000);
  }
  else { bekleyenAyar = true; kayitEkle("uyari", T("a.veri.ayarSunucuyaGonderilemediBaglant")); }
}
