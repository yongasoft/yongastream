// yongastream · kutuphane.js · Düğme kütüphanesi
"use strict";
// ---------------- Düğme kütüphanesi (OBS'ten gelen listelerle çoğalır) ----------------
// hepsi: gizlenen gruplar da gelsin · bosDahil: içi boş gruplar da gelsin (Hazır düğmeler kartında anahtarı kaybolmasın)
function kutuphane(hepsi, bosDahil) {
  var sahneSimge = function (s) { s = s.toLowerCase(); return /başl|basl|start/.test(s) ? "baslat" : /oyun|game/.test(s) ? "oyun" : /mola|break/.test(s) ? "kahve" : /ara|geç|gec/.test(s) ? "gecis" : /18|uyar/.test(s) ? "uyari" : /kamera|cam/.test(s) ? "kamera" : "ekran"; };
  var RENK_SIRA = HAZIR_RENKLER.kutuphane;
  var o = OBS || { sahneler: [], sesler: {}, kaynaklar: {}, kisayollar: [], filtreler: [], gecisler: [] }, g = [];
  // Kullanıcının kategorileri (Benim), sonra OBS'ten gelenler, sonra programın hazırları
  var benimHazirla = function (k) { var x = JSON.parse(JSON.stringify(k)); x.alt = x.alt || (x.gorev.tur === "makro" ? "" : (GOREVLER[x.gorev.tur] || {}).ad) || ""; x.koken = "benim"; x.kutId = k.id; return x; };
  var kendi = V.kutuphane.filter(function (k) { return !k.duzenlenmis; });
  V.kategoriler.forEach(function (kt) { g.push({ id: "k:" + kt.id, ad: kt.ad, koken: "benim", katId: kt.id, liste: kendi.filter(function (k) { return k.kategori === kt.id; }).map(benimHazirla) }); });
  g.push({ id: "kendi", ad: T("h.dzKutuphane.kendiDugmelerim"), koken: "benim", katId: "", liste: kendi.filter(function (k) { return !k.kategori || !V.kategoriler.some(function (kt) { return kt.id === k.kategori; }); }).map(benimHazirla) });
  g.push({ id: "duzenlenmis", ad: T("a.kutuphane.duzenlediklerim"), koken: "duzen", liste: V.kutuphane.filter(function (k) { return k.duzenlenmis; }).map(function (k) { var x = benimHazirla(k); x.koken = "duzen"; return x; }) });
  // Klasörden düğmeler (DK Ek 2; klasor-dugmeleri.js): kullanıcının klasöründen onayladığı program ve oyun kısayolları
  g.push({ id: "klasor", ad: T("a.klasorDugmeleri.grup"), koken: "hazir", liste: typeof klasorKutuphaneOgeleri === "function" ? klasorKutuphaneOgeleri() : [] });
  // "Senin OBS'in": SADECE OBS'te gerçekten olanlar (OBS'te bir şey eklenince/silinince burası kendiliğinden değişir).
  // Sahne ve ses düğmeleri OBS'in kalıcı kimliğine (UUID) bağlanır; OBS'te adı değişse de çalışır.
  var sk = o.sahneKimlik || {}, sesK = o.sesKimlik || {};
  g.push({ id: "sahneler", ad: T("sunucu.bolum.sahneler"), koken: "obs", liste: o.sahneler.filter(function (s) { return !/^yongastream · Tam ekran /.test(s); }).map(function (s, i) {
    var ss = (V.sahneSimgeleri || {})[sk[s]] || {}; // OBS bölümünde sahneye verilen simge/resim
    return { yazi: s, simge: ss.simge || sahneSimge(s), resim: ss.resim || "", renk: RENK_SIRA[i % RENK_SIRA.length], gorev: { tur: "sahne", hedef: s, hedefUuid: sk[s] || "" }, alt: T("a.kutuphane.sahneyeGec") }; }) });
  // Ses (DK 3: işe göre; eski "Sahneye göre ses" grubu buraya katıldı): önce sesin kendisi, sonra "bu sahnede" aç / kapat
  g.push({ id: "ses", ad: T("a.ayarMenusu.ses"), koken: "obs", liste: Object.keys(o.sesler).map(function (k) { return { yazi: k, simge: /mik/i.test(k) ? "mikrofon" : "ses", renk: Parca.palet.renk("kursun"), gorev: { tur: "ses", hedef: k, hedefUuid: sesK[k] || "" }, alt: T("a.kutuphane.sesiKapatAc") }; })
    .concat(Object.keys(o.sesler).map(function (k) { return { yazi: T("a.kutuphane.buSahnede", { ad: k }), simge: /mik/i.test(k) ? "mikrofon" : "ses", renk: Parca.palet.renk("toprak"), gorev: { tur: "sahneSes", hedef: k }, alt: T("a.kutuphane.yayindakiSahnedeAcKapat") }; })) });
  g.push({ id: "kaynaklar", ad: T("a.ayarMenusu.kaynaklar"), koken: "obs", liste: Object.keys(o.kaynaklar).map(function (k) { var p = k.split(" › "), ad = p.slice(1).join(" › ") || k; return { yazi: ad, simge: /kamera|cam/i.test(ad) ? "kamera" : /takip|gif/i.test(ad) ? "kalp" : "goz", renk: Parca.palet.renk("halic"), gorev: { tur: "kaynak", hedef: k }, alt: T("a.kutuphane.gosterGizleAd", { ad: p[0] }) }; }) });
  g.push({ id: "filtreler", ad: T("a.ayarPanelleri.filtreler"), koken: "obs", liste: (o.filtreler || []).map(function (x) { var p = x.split(" › "); return { yazi: p.slice(1).join(" › ") || x, simge: "filtre", renk: Parca.palet.renk("halic"), gorev: { tur: "filtre", hedef: x }, alt: T("a.kutuphane.filtreAcKapatAd", { ad: p[0] }) }; }) });
  g.push({ id: "gecisler", ad: T("a.ayarPanelleri.gecisler"), koken: "obs", liste: (o.gecisler || []).map(function (x) { return { yazi: x, simge: "gecis", renk: Parca.palet.renk("patlican"), gorev: { tur: "gecis", hedef: x }, alt: T("a.kutuphane.gecisEfektiniSec") }; }) });
  // Kameralarım (OBS bölümünde tanıtılan kameralar): basınca tam ekran, tekrar basınca normal
  // Her kamera için iki düğme: tam ekran ve konum (her basışta sıradaki köşe; 1 sn basılı tutunca tek yer ya da başka sıra seçilir)
  g.push({ id: "kameralar", ad: T("a.kutuphane.kameralar"), koken: "hazir", liste: [].concat.apply([], (V.kameralar || []).map(function (k) { return [
    { yazi: k.ad, simge: "kamera", renk: Parca.palet.renk("semerkant"), gorev: { tur: "tamEkran", hedef: k.id }, alt: T("a.kutuphane.tamEkranYapNormale") },
    { yazi: T("a.kutuphane.kameraYer", { ad: k.ad }), simge: "tasi", renk: Parca.palet.renk("semerkant"), gorev: { tur: "kameraKonum", hedef: k.id, konum: "sira", sira: ["sagAlt", "solAlt", "solUst", "sagUst"] }, alt: T("a.kutuphane.herBasistaSiradakiKose") }]; })) });
  // Sabit (her yayıncıda aynı) düğmeler: her zaman burada
  g.push({ id: "yayinKayit", ad: T("a.kutuphane.yayinVeKayit"), koken: "hazir", liste: [
    { yazi: T("a.kutuphane.yayin"), simge: "canli", renk: Parca.palet.renk("kokboya"), w: 2, basiliTut: true, gorev: { tur: "yayin" }, alt: T("a.kutuphane.baslatDurdurBasiliTut") },
    { yazi: T("a.kutuphane.yayin321"), simge: "canli", renk: Parca.palet.renk("kokboya"), w: 2, basiliTut: true, gecikme: 3, gorev: { tur: "yayin" }, alt: T("a.kutuphane.basiliTut3Sn") },
    { yazi: T("a.kutuphane.kayit"), simge: "kayit", renk: Parca.palet.renk("kursun"), basiliTut: true, gorev: { tur: "kayit" }, alt: T("a.kutuphane.baslatDurdur") },
    { yazi: T("a.kutuphane.replay"), simge: "tekrar", renk: Parca.palet.renk("kursun"), gorev: { tur: "replay" }, alt: T("a.kutuphane.sonAniKaydet") },
    { yazi: T("a.fotoKlip.foto"), simge: "fotograf", renk: Parca.palet.renk("kursun"), gorev: { tur: "fotoAl" }, alt: T("a.fotoKlip.yayinaKaydeder") },
    { yazi: T("a.fotoKlip.klip"), simge: "kamera", renk: Parca.palet.renk("kursun"), gorev: { tur: "klipAl" }, alt: T("a.fotoKlip.yayinaKaydeder") },
    // DK 3: eski "OBS işlevleri" grubu (programın adını taşıyordu) işine göre buraya katıldı
    { yazi: T("a.kutuphane.ekranGoruntusu"), simge: "fotograf", renk: Parca.palet.renk("kursun"), gorev: { tur: "ekranGoruntusu" }, alt: T("a.kutuphane.obsKayitKlasoruneKaydeder") },
    { yazi: T("a.kutuphane.sanalKamera"), simge: "kamera", renk: Parca.palet.renk("kursun"), gorev: { tur: "sanalKamera" }, alt: T("a.kutuphane.acKapat") },
    { yazi: T("a.kutuphane.studyoModu"), simge: "ekran", renk: Parca.palet.renk("kursun"), gorev: { tur: "studyo" }, alt: T("a.kutuphane.acKapat") }] });
  // Otomasyonlar (Düzenleyici → Otomasyonlar'da hazırlanan adım listeleri): basınca çalışır, tekrar basınca durur
  g.push({ id: "otomasyonlar", ad: T("h.rehber.otomasyonlar"), koken: "hazir", liste: (V.otomasyonlar || []).map(function (o) { return { yazi: o.ad, simge: "oynat", renk: Parca.palet.renk("patlican"), gorev: { tur: "otomasyon", hedef: o.id }, alt: T("a.kutuphane.adimCalistirDurdur", { sayi: (o.adimlar || []).length }) }; }) });
  // Makrolar (Düzenleyici → Makrolar'da tanımlananlar; tanım listesi sadece bilgisayara gelir)
  g.push({ id: "makrolar", ad: T("h.dzMakrolar.makrolar"), koken: "hazir", liste: (typeof MAKROLAR !== "undefined" ? MAKROLAR : []).map(function (m) { return { yazi: m.ad, simge: "klavye", renk: Parca.palet.renk("menekse"), gorev: { tur: "makro", hedef: m.id }, alt: T("a.kutuphane.islemSayi", { sayi: m.adimlar.length }) }; })
    .concat(typeof MAKROLAR !== "undefined" && MAKROLAR.length ? [{ yazi: T("a.kutuphane.hepsiniDurdur"), simge: "kapat", renk: Parca.palet.renk("kokboya"), gorev: { tur: "makroDurdur" }, alt: T("a.kutuphane.butunMakrolariDurdur") }] : []) });
  // Ses efektleri: içinde "Ses efekti çal" işlemi olan makrolar (dosya bilgisayarda seçilir) ve çalan sesi durdurma düğmesi
  g.push({ id: "sesEfektleri", ad: T("a.kutuphane.sesEfektleri"), koken: "hazir", liste: (typeof MAKROLAR !== "undefined" ? MAKROLAR : []).filter(makroSesEfektiMi).map(function (m) { return { yazi: m.ad, simge: "ses", renk: Parca.palet.renk("kiremit"), gorev: { tur: "makro", hedef: m.id }, alt: T("a.kutuphane.sesEfektiBasCal") }; })
    .concat([{ yazi: T("a.kutuphane.sesiDurdur"), simge: "sesKapali", renk: Parca.palet.renk("kursun"), gorev: { tur: "sesDurdur" }, alt: T("a.kutuphane.calanSesEfektiniDurdur") }]) });
  // Sayaçlar (Düzenleyici → Sayaçlar'da tanımlananlar; özet bütün cihazlara gelir): her sayaç tek düğme (− · ad + değer · +; ortası basılı tut: sıfırla)
  // Eski üç ayrı düğme (sayacArti / sayacEksi / sayacSifirla) panellerde çalışmaya devam eder; yeni ekleme bu tek düğmedir.
  g.push({ id: "sayaclar", ad: T("sunucu.bolum.sayaclar"), koken: "hazir", liste: (typeof SAYIMLAR !== "undefined" ? SAYIMLAR : []).map(function (s) {
    return { yazi: s.ad, simge: "arti", renk: Parca.palet.renk("cam"), w: 2, gorev: { tur: "sayac", hedef: s.id }, alt: T("a.kutuphane.sayi") };
  }) });
  // Yayın listeleri (Düzenleyici → Yayın listeleri; özet bütün cihazlara gelir): her liste için Görevler (maddeler) ve "Görev tamamlandı"
  g.push({ id: "listeler", ad: T("sunucu.bolum.listeler"), koken: "hazir", liste: (typeof LISTELER !== "undefined" ? LISTELER : []).reduce(function (a, l) {
    return a.concat([{ yazi: l.ad, simge: "liste", renk: Parca.palet.renk("gece"), w: 2, h: 3, gorev: { tur: "gorevListesi", hedef: l.id }, alt: T("a.kutuphane.gorevlerDokunTamamlandi") },
      { yazi: T("a.kutuphane.gorevTamamlandi"), simge: "tamam", renk: Parca.palet.renk("cam"), gorev: { tur: "gorevTamam", hedef: l.id }, alt: T("a.kutuphane.siradakiMadde", { ad: l.ad }) }]);
  }, []) });
  // Tekerlek ve kaydırıcılar (Düzenleyici → Makrolar kartında tanımlananlar; tanım listesi sadece bilgisayara gelir)
  g.push({ id: "tekerlek", ad: T("a.kutuphane.tekerlekVeKaydirici"), koken: "hazir", liste: (typeof KONTROLLER !== "undefined" ? KONTROLLER : []).filter(function (k) { return k.id !== DOKUNMATIK_VARSAYILAN; }).map(function (k) {
    var t = KONTROL_TURLERI[k.tur] || KONTROL_TURLERI.tekerlek;
    return { yazi: k.ad, simge: k.tur, renk: Parca.palet.renk("lacivert"), w: t.w, h: t.h, gorev: { tur: k.tur, hedef: k.id }, alt: t.ad }; }) });
  g.push({ id: "bilgisayar", ad: T("h.genel.bilgisayar"), koken: "hazir", liste: [
    { yazi: T("a.kutuphane.programlar"), simge: "katman", renk: Parca.palet.renk("lacivert"), gorev: { tur: "programGecis" }, alt: T("a.kutuphane.acikProgramlarArasindaGec") },
    { yazi: T("sunucu.bolum.medya"), simge: "nota", renk: Parca.palet.renk("gece"), w: 3, h: 2, gorev: { tur: "medya" }, alt: T("a.kutuphane.calanSarkiVideoSure") },
    { yazi: T("h.genel.gorevCubugu"), simge: "izgara", renk: Parca.palet.renk("gece"), w: 4, h: 1, gorev: { tur: "gorevCubugu" }, alt: T("a.kutuphane.acikProgramlarCpuRam") },
    // Dokunmatik yüzey: hazır tanım (kimlik "dokunmatik"); ayarı Düzenleyici'de düğmeye sağ tık → İşlevi düzenle
    { yazi: T("a.kutuphane.dokunmatikYuzey"), simge: "dokunmatik", renk: Parca.palet.renk("gece"), w: 3, h: 2, gorev: { tur: "dokunmatik", hedef: "dokunmatik" }, alt: T("a.kutuphane.fareyiTelefondanKullan") }] });
  // Sanal topuz (O6): öndeki programa göre değişir; birden çok topuz (1…4 hazır) mikser gibi yan yana konur.
  // Programa bağlı tekerlekler (Z9 B): programın Kütüphane kategorisi varsa (aynı adlı, ör. "Kısayolları çek"in kurduğu) onun içinde,
  // yoksa bu grupta programın alt öbeğinde (topuzAltObekleri), kendi adlarıyla.
  var programTekerlekleri = [];
  (typeof topuzKutuphaneOgeleri === "function" ? topuzKutuphaneOgeleri() : []).forEach(function (k) {
    var kg = g.filter(function (x) { return x.katId && programAdEsit(x.ad, k.topuzProgram.ad); })[0];
    if (kg) kg.liste.push(k); else programTekerlekleri.push(k);
  });
  g.push({ id: "topuzlar", ad: T("a.kutuphane.topuzlar"), koken: "hazir", liste: [1, 2, 3, 4].map(function (n) {
    return { yazi: T("a.topuz.topuzNo", { no: n }), simge: "topuz", renk: Parca.palet.renk("lacivert"), w: 2, h: 3, gorev: { tur: "topuz", hedef: String(n) }, alt: T("a.kutuphane.programaGoreDegisir") }; })
    .concat(programTekerlekleri) });
  // Yayın ekranları (DK 3: eski "Ekranlar" adı değişti, "Bilgi bantları" grubu buraya katıldı). Bilgi bantları Düzenleyici → Bant ve
  // çubuklar'da tanımlanır (özet bütün cihazlara gelir): bas = göster / gizle
  g.push({ id: "yayinEkranlari", ad: T("a.veri.gorevGrubu.ekran"), eskiAd: [T("sunucu.bolum.ekranlar")], koken: "hazir", liste: [
    { yazi: T("a.ayarMenusu.mola1Dk"), simge: "arti", renk: Parca.palet.renk("ayva"), gorev: { tur: "molaUzat" }, alt: T("a.kutuphane.molayiUzat") },
    { yazi: T("a.ayarMenusu.mola1Dk2"), simge: "eksi", renk: Parca.palet.renk("ayva"), gorev: { tur: "molaKisalt" }, alt: T("a.kutuphane.molayiKisalt") },
    { yazi: T("a.ekranlar.sosyalBant"), simge: "yildiz", renk: Parca.palet.renk("semerkant"), gorev: { tur: "bantGoster" }, alt: T("a.kutuphane.bandiSimdiGoster") },
    { yazi: T("a.ayarMenusu.kayanBant"), simge: "bant", renk: Parca.palet.renk("semerkant"), gorev: { tur: "kayanBant" }, alt: T("a.kutuphane.akanYaziyiAcKapat") },
    { yazi: T("h.rehber.molaModu"), simge: "kahve", renk: Parca.palet.renk("kursun"), gorev: { tur: "coklu" }, alt: T("a.kutuphane.molaSahnesiMikrofonKapali") }]
    .concat((typeof BANTLAR !== "undefined" ? BANTLAR : []).map(function (b) {
      return { yazi: b.ad, simge: "bant", renk: Parca.palet.renk("semerkant"), gorev: { tur: "bilgiBandi", hedef: b.id }, alt: T("a.kutuphane.basGosterGizle") };
    })) });
  // Kurgu işaretleri (O9, kurgu.js): basınca kayıt süresi kaydın yanındaki yazı dosyasına
  g.push({ id: "kurgu", ad: T("a.kutuphane.kurgu"), koken: "hazir", liste: [
    { yazi: T("a.kutuphane.burayiKes"), simge: "makas", renk: Parca.palet.renk("kokboya"), gorev: { tur: "kesIsareti" }, alt: T("a.kutuphane.basiliTutKesBasi") },
    { yazi: T("a.kurgu.sesiDuzelt"), simge: "nota", renk: Parca.palet.renk("ayva"), gorev: { tur: "kurguIsareti", isaret: "ses" }, alt: T("a.kurgu.kurguIsareti") },
    { yazi: T("a.kurgu.goruntuEkle"), simge: "fotograf", renk: Parca.palet.renk("semerkant"), gorev: { tur: "kurguIsareti", isaret: "goruntu" }, alt: T("a.kurgu.kurguIsareti") },
    { yazi: T("a.kurgu.gecisEkle"), simge: "gecis", renk: Parca.palet.renk("patlican"), gorev: { tur: "kurguIsareti", isaret: "gecis" }, alt: T("a.kurgu.kurguIsareti") },
    { yazi: T("a.kurgu.dikey"), simge: "telefon", renk: Parca.palet.renk("turkuaz"), gorev: { tur: "kurguIsareti", isaret: "dikey" }, alt: T("a.kurgu.kurguIsareti") },
    { yazi: T("a.kurgu.not"), simge: "kalem", renk: Parca.palet.renk("kursun"), gorev: { tur: "kurguIsareti", isaret: "not" }, alt: T("a.kurgu.kurguIsareti") }] });
  g.push({ id: "gostergeler", ad: T("a.kutuphane.gostergeler"), koken: "hazir", liste: [
    { yazi: T("a.kutuphane.yayinDurumu"), simge: "canli", renk: Parca.palet.renk("orman"), w: 2, gorev: { tur: "yayinDurumu" }, alt: T("a.kutuphane.bitHiziDusenKare") },
    { yazi: T("h.genel.bilgisayar"), simge: "ayar", renk: Parca.palet.renk("gece-mavisi"), w: 2, gorev: { tur: "bilgisayarDurumu" }, alt: T("a.kutuphane.cpuFpsDusenKare") },
    { yazi: T("a.kutuphane.saat"), simge: "saat", renk: Parca.palet.renk("kul"), gorev: { tur: "saat" }, alt: T("a.kutuphane.saatYayinVeKayit") },
    { yazi: T("a.kutuphane.sayac"), simge: "saat", renk: Parca.palet.renk("kahve"), gorev: { tur: "sayacGosterge" }, alt: T("a.kutuphane.yayindakiMolaBasliyorSayaci") }] });
  g.forEach(function (gr) { gr.liste.forEach(function (k) { k.koken = k.koken || gr.koken; k.evGrup = gr.id; }); });
  g = kisiselDuzenUygula(g);
  return g.filter(function (x) { return (bosDahil || x.liste.length) && (hepsi || !grupGizliMi(x)); });
}
// Gizlenen gruplar: kişisel düzende kimlikle (V.dugmeDuzeni.gizli); eski kayıtta adla (V.gizliGruplar; Hazır düğmeler kartının eski
// anahtarı). Adı değişen grup eski adıyla gizlenmişse gizli kalır (DK 3).
function grupGizliMi(gr) {
  var l = V.gizliGruplar || [], ad = gr.hazirAd || gr.ad;
  return ((V.dugmeDuzeni || {}).gizli || []).indexOf(gr.id) >= 0 || l.indexOf(ad) >= 0 || (gr.eskiAd || []).some(function (a) { return l.indexOf(a) >= 0; });
}

// ---- Kişisel düzen (DK 5: kullanıcının kendi kategorileri; kalemle düzenleme hâli) ----
// Varsayılan gruplar yukarıda, kodda kalır; kullanıcının verisi sadece farkı tutar (V.dugmeDuzeni; veri/ayarlar.json, yedeğe girer):
//   { surum: 1, sira: [grup], gizli: [grup], ad: [[varsayılan grup, ad]], yeni: [{ id, ad }], tasi: [[düğme anahtarı, grup]] }
// Bilinmeyen (yeni eklenen) grup ve düğme varsayılan yerinde görünür. Yazma bilgisayar ya da Sahip; sunucu aynı biçimi denetler
// (sunucu/dugme-duzeni.js; KUT_GRUPLAR oradaki VARSAYILAN_GRUPLAR ile aynı olmalı, guvenlik-denetim bakar). Kullanıcının verdiği ad
// güvenilmeyen yazıdır: her yerde yazı olarak basılır (el metin, Parca.*), HTML olarak değil.
var KUT_GRUPLAR = ["kendi", "duzenlenmis", "klasor", "sahneler", "ses", "kaynaklar", "filtreler", "gecisler", "kameralar", "yayinKayit", "otomasyonlar", "makrolar",
  "sesEfektleri", "sayaclar", "listeler", "tekerlek", "bilgisayar", "topuzlar", "yayinEkranlari", "kurgu", "gostergeler"];
var KUT_SINIR = { yeni: 40, ad: 24, liste: 200, tasi: 2000, anahtar: 240 };
var KUT_KIMLIK = /^[A-Za-z0-9_-]{1,32}$/, KUT_KIRLI = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u034f\u2065]/u;
function kutAdGecerli(a) { return typeof a === "string" && a.trim().length > 0 && a.length <= KUT_SINIR.ad && !KUT_KIRLI.test(a); }
// Düğmenin düzendeki anahtarı: kendi düğmesi kimliğiyle; programın/OBS'in düğmesi görev türü + hedef (OBS'te kalıcı kimlik varsa o)
function dugmeAnahtari(k) {
  if (k.kutId) return "b:" + k.kutId;
  var g = k.gorev || {}, p = [g.tur || "", String(g.hedefUuid || g.hedef || ""), String(g.isaret || ""), String(k.gecikme || "")];
  while (p.length > 1 && !p[p.length - 1]) p.pop();
  return p.join(":");
}
function kutEslem(l) { var m = Object.create(null); (Array.isArray(l) ? l : []).forEach(function (x) { if (Array.isArray(x) && typeof x[0] === "string") m[x[0]] = x[1]; }); return m; }
function kisiselDuzenUygula(g) {
  var d = V.dugmeDuzeni || {};
  (Array.isArray(d.yeni) ? d.yeni : []).forEach(function (k) { if (k && kutAdGecerli(k.ad)) g.push({ id: "y:" + k.id, ad: k.ad, koken: "benim", yeniKategori: true, liste: [] }); });
  var adlar = kutEslem(d.ad), hedef = kutEslem(d.tasi), byId = Object.create(null);
  g.forEach(function (gr) { gr.hazirAd = gr.ad; if (KUT_GRUPLAR.indexOf(gr.id) >= 0 && kutAdGecerli(adlar[gr.id])) gr.ad = adlar[gr.id]; byId[gr.id] = gr; });
  g.forEach(function (gr) {
    gr.liste = gr.liste.filter(function (k) { var h = byId[hedef[dugmeAnahtari(k)]]; if (!h || h === gr) return true; h.liste.push(k); return false; });
  });
  var sira = (Array.isArray(d.sira) ? d.sira : []).map(function (id) { return byId[id]; }).filter(Boolean);
  if (!sira.length) return g;
  // Sırada olmayan grup (yeni eklenen ya da o an boş olan) varsayılan komşusunun arkasına
  g.forEach(function (gr, i) { if (sira.indexOf(gr) < 0) sira.splice(i ? sira.indexOf(g[i - 1]) + 1 : 0, 0, gr); });
  return sira;
}
// Gönderilmeden önce (veri.js ayarGonder): artık olmayan kategoriye/düğmeye bağlı kayıtlar ve sınır dışı olanlar düşer; düzen boşsa alan kalkar.
// Sunucu aynı kuralları kendisi de denetler; burada temizlenmezse bütün kayıt reddedilirdi.
function dugmeDuzeniTemizle(v) {
  var d = v.dugmeDuzeni;
  if (d == null) return;
  if (typeof d !== "object" || Array.isArray(d)) { delete v.dugmeDuzeni; return; }
  var tekil = function (l, f) { var gor = Object.create(null); return l.filter(function (x) { var a = f(x); if (gor[a]) return false; gor[a] = 1; return true; }); };
  var yeni = tekil((Array.isArray(d.yeni) ? d.yeni : []).filter(function (k) { return k && typeof k.id === "string" && KUT_KIMLIK.test(k.id) && kutAdGecerli(k.ad); })
    .map(function (k) { return { id: k.id, ad: k.ad }; }), function (k) { return k.id; }).slice(0, KUT_SINIR.yeni);
  var gruplar = Object.create(null);
  KUT_GRUPLAR.forEach(function (id) { gruplar[id] = 1; });
  (v.kategoriler || []).forEach(function (kt) { if (kt && typeof kt.id === "string" && KUT_KIMLIK.test(kt.id)) gruplar["k:" + kt.id] = 1; });
  yeni.forEach(function (k) { gruplar["y:" + k.id] = 1; });
  var kendi = Object.create(null); (v.kutuphane || []).forEach(function (k) { if (k && typeof k.id === "string") kendi[k.id] = 1; });
  var anahtarOk = function (a) {
    if (typeof a !== "string" || a.length > KUT_SINIR.anahtar || KUT_KIRLI.test(a)) return false;
    if (a.indexOf("b:") === 0) return !!kendi[a.slice(2)];
    var i = a.indexOf(":"); return Object.prototype.hasOwnProperty.call(GOREVLER, i < 0 ? a : a.slice(0, i));
  };
  var grupListesi = function (l) { return tekil((Array.isArray(l) ? l : []).filter(function (id) { return typeof id === "string" && gruplar[id]; }), function (x) { return x; }).slice(0, KUT_SINIR.liste); };
  var t = { surum: 1, sira: grupListesi(d.sira), gizli: grupListesi(d.gizli),
    ad: tekil((Array.isArray(d.ad) ? d.ad : []).filter(function (x) { return Array.isArray(x) && KUT_GRUPLAR.indexOf(x[0]) >= 0 && kutAdGecerli(x[1]); }).map(function (x) { return [x[0], x[1]]; }), function (x) { return x[0]; }),
    yeni: yeni,
    tasi: tekil((Array.isArray(d.tasi) ? d.tasi : []).filter(function (x) { return Array.isArray(x) && anahtarOk(x[0]) && typeof x[1] === "string" && gruplar[x[1]]; }).map(function (x) { return [x[0], x[1]]; }), function (x) { return x[0]; }).slice(0, KUT_SINIR.tasi) };
  ["sira", "gizli", "ad", "yeni", "tasi"].forEach(function (a) { if (!t[a].length) delete t[a]; });
  if (Object.keys(t).length === 1) delete v.dugmeDuzeni; else v.dugmeDuzeni = t;
}
function kutDuzenVeri() { if (!V.dugmeDuzeni || typeof V.dugmeDuzeni !== "object") V.dugmeDuzeni = { surum: 1 }; return V.dugmeDuzeni; }
// Hazır düğmeler kartının anahtarı ve düzenleme hâlindeki Gizle/Göster aynı kaydı yazar (kimlikle; eski adla kayıt kalkar)
function grupGizleAyarla(gr, gizli) {
  var d = kutDuzenVeri(), eski = [gr.hazirAd || gr.ad].concat(gr.eskiAd || []);
  d.gizli = (d.gizli || []).filter(function (x) { return x !== gr.id; });
  if (gizli) d.gizli.push(gr.id);
  V.gizliGruplar = (V.gizliGruplar || []).filter(function (a) { return eski.indexOf(a) < 0; });
  dugmeDuzeniTemizle(V);
}
// ---- Yerleşim araçları (DK 4): "Boş düğme" ve "Sayfa geçişi" listede değil; taslak telefonun yanındaki küçük araç düğmelerinden eklenir.
// Eklenen düğme eskisinin aynısıdır (şablonlu yeni düğme / "sayfa" görevi): eski kayıtlı sayfalardakiler aynen çalışır.
function bosDugmeOgeleri() {
  var o = OBS || { sahneler: [] };
  return V.sablonlar.map(function (sb) { return { yazi: T("a.ayarPanelleri.yeniDugme"), simge: "yildiz", renk: sb.renk, w: sb.w, h: sb.h, yaziBoyu: sb.yaziBoyu, sablon: sb.id, gorev: { tur: "sahne", hedef: (o.sahneler || [])[0] || "" }, alt: T("a.kutuphane.sablonAd", { ad: sb.ad }), menuAd: T("a.kutuphane.bosSablonla", { ad: sb.ad }) }; });
}
function sayfaGecisOgeleri() {
  return V.sayfalar.map(function (p) { return { yazi: p.ad, simge: "sayfa", renk: Parca.palet.renk("kursun"), gorev: { tur: "sayfa", hedef: p.id }, alt: T("a.kutuphane.buSayfayaGit"), menuAd: T("a.kutuphane.sayfayaGecen", { ad: p.ad }) }; });
}
// Araç düğmeleri: basınca seçenek menüsü (tek seçenek varsa doğrudan); ekle(öğe) kütüphane öğesiyle çağrılır.
// yazili: yazı da görünür (telefonda üstüne gelme ipucu yok); değilse sadece simge (Düzenleyici'de taslağın başlık satırı dar)
// cerceveli: Düzenleyici → Paneller'de üçüncü araç "Grup kutusu ekle" (grup çerçevesi; Topuz 2)
function yerlesimAraclari(ekle, yazili, cerceveli) {
  function arac(yazi, ipucu, simgeAdi, ogeler, sinifEk) {
    var b = Parca.dugme({ yazi: yazi, ipucu: ipucu, simge: simgeAdi, sadeceSimge: !yazili, tur: "kucuk", sinif: sinifEk, tikla: function () {
      var l = ogeler();
      if (!l.length) return toast(T("a.kutuphane.bulunamadi"));
      if (l.length === 1) return ekle(l[0]);
      Parca.menu({ ogeler: l.map(function (k) { return { yazi: k.menuAd, simge: k.simge, tikla: function () { ekle(k); } }; }), yer: b });
    } });
    return b;
  }
  return el("span", { sinif: "yerlesim-araclari" }, [
    arac(T("a.kutuphane.bosDugmeEkle"), T("a.kutuphane.bosDugmeIpucu"), "arti", bosDugmeOgeleri, "arac-bos"),
    arac(T("a.kutuphane.sayfaGecisiEkle"), T("a.kutuphane.sayfaGecisiIpucu"), "sayfa", sayfaGecisOgeleri, "arac-sayfa"),
    cerceveli ? arac(T("a.kutuphane.cerceveEkle"), T("a.kutuphane.cerceveIpucu"), "cerceve", cerceveOgeleri, "arac-cerceve") : null]);
}
// Grup çerçevesi: başlık + birkaç hücre; renk/simge kullanılmaz (çerçeve tasarım dilinde, Parca.grupCercevesi)
function cerceveOgeleri() {
  return [{ yazi: T("a.kutuphane.cerceveBasligi"), menuAd: T("a.kutuphane.cerceveEkle"), simge: "cerceve", renk: "", w: 3, h: 2, sablon: "", gorev: { tur: "grup" } }];
}
function kutuphanedenDugme(k) {
  return { id: yeniId(), yazi: k.yazi, simge: k.simge, resim: k.resim || "", resimTam: !!k.resimTam, yaziGizli: !!k.yaziGizli, renk: k.renk, w: k.w || 1, h: k.h || 1, yaziBoyu: k.yaziBoyu || 13,
    basiliTut: !!k.basiliTut, tutSure: k.tutSure || 1, gecikme: k.gecikme || 0, sablon: k.sablon || "", gorev: JSON.parse(JSON.stringify(k.gorev)),
    parcalar: Array.isArray(k.parcalar) ? parcaKimlikleriYenile({ parcalar: JSON.parse(JSON.stringify(k.parcalar)) }).parcalar : undefined };
}
var KAPALI_ANAHTAR = "yongastream_kapali_bolumler";
function kapaliBolumler() { try { return JSON.parse(localStorage.getItem(KAPALI_ANAHTAR)) || {}; } catch (e) { return {}; } }
function bolumDurumKaydet(ad, acik) { var k = kapaliBolumler(); if (acik) delete k[ad]; else k[ad] = 1; try { localStorage.setItem(KAPALI_ANAHTAR, JSON.stringify(k)); } catch (e) {} }
var KOKEN_AD = { hazir: T("h.dzKutuphane.hazir"), benim: T("h.dzKutuphane.benim"), duzen: T("a.kutuphane.duzenli") };
// Köken etiketi (Benim / Düzenli) sadece aramada (gruplar karışınca); programın hazır düğmeleri etiketsiz. Hangi programa bağlı olduğu
// köken değil: o, program etiketinde (dugmeProgramEtiketi).
function kokenEtiket(k) { if (!KOKEN_AD[k] || k === "hazir") return null; return el("em", { sinif: "rozet etiket koken koken-" + k, title: { benim: T("a.kutuphane.seninHazirladigin"), duzen: T("a.kutuphane.obsDugmesindenSeninDuzenledigin") }[k], metin: KOKEN_AD[k] }); }

// ---- Program etiketi ve bağlı değilken solukluk (DK 1–2) ----
// Başka bir programı yöneten düğmede o programın etiketi her zaman görünür (motor parçası Parca.programEtiketi); yongastream'in kendi
// işlevlerinde ve grup başlıklarında etiket yok. Hangi program olduğu görev türünden kendiliğinden bulunur: GOREVLER[tur].program
// (yoksa eski "obs: true" → "obs"). Yeni program = BAGLI_PROGRAMLAR'a bir kayıt; ekran kodu değişmez:
//   ad, exe (etiketteki simge kurulu programın kendi simgesinden kendiliğinden alınır; alınamazsa motor simgesi), simge (yedek),
//   bagli() (bağlı değilken o programın düğmeleri soluk). Listede ayrıca durum satırı yok: gösterge menüdeki OBS simgesinin rengi.
var BAGLI_PROGRAMLAR = {
  obs: { ad: T("h.genel.obs"), exe: ["obs64.exe", "obs32.exe", "obs.exe"], simge: "katman",
    bagli: function () { return !!OBS && baglantiDurum === "bagli"; } }
};
function dugmeProgrami(d) {
  var g = GOREVLER[((d && d.gorev) || {}).tur] || {}, id = g.program || (g.obs ? "obs" : "");
  return BAGLI_PROGRAMLAR[id] ? id : "";
}
function programBagliMi(id) { var p = BAGLI_PROGRAMLAR[id]; return !p || !GERCEK_MOD || p.bagli(); }
// Programın kendi simgesi: bilgisayardaki sayfa kurulu programdan bir kez ister (sunucunun var olan "programSimgesi" cevabı; telefona
// program listesi gitmez), bu cihazda saklanır. Telefonda ve simge alınamazsa etiket motor simgesiyle görünür.
var PROGRAM_SIMGE_ANAHTAR = "yongastream_program_simgeleri", programSimgeSoruldu = false;
var programSimgeleri = (function () { try { return JSON.parse(localStorage.getItem(PROGRAM_SIMGE_ANAHTAR)) || {}; } catch (e) { return {}; } })();
function programSimgeleriniSor() {
  if (programSimgeSoruldu || typeof progYerel !== "function" || !progYerel() || typeof progBekleyen === "undefined") return;
  if ((progBekleyen.programSimgesi || []).length) return; // kullanıcının "Programdan simge al" isteği sürüyor: onun cevabına karışma
  programSimgeSoruldu = true;
  Object.keys(BAGLI_PROGRAMLAR).forEach(function (id) {
    if (!programSimgeleri[id]) (BAGLI_PROGRAMLAR[id].exe || []).forEach(function (exe) { progGonder({ tip: "programSimgesi", exe: exe }); });
  });
}
baglanti.on("programSimgesi", function (m) {
  if (!m || !/^data:image\/png;base64,/.test(m.simge || "")) return;
  Object.keys(BAGLI_PROGRAMLAR).forEach(function (id) {
    if (programSimgeleri[id] || (BAGLI_PROGRAMLAR[id].exe || []).indexOf(m.exe) < 0) return;
    programSimgeleri[id] = m.simge;
    try { localStorage.setItem(PROGRAM_SIMGE_ANAHTAR, JSON.stringify(programSimgeleri)); } catch (e) {}
    document.querySelectorAll('.rozet.program[data-program="' + id + '"]').forEach(function (e) { e.replaceWith(dugmeProgramEtiketi(id)); });
  });
});
// Program adıyla eşleşme (büyük/küçük harf ayrımsız): programın tekerleği ile aynı adlı kategori burada, İşlevler → Programlar'da
// exe'si olmayan öbek (programlar-bolumu.js) aynı kuralla eşleşir
function programAdEsit(a, b) { return String(a || "").toLocaleLowerCase(Dil.aktif()) === String(b || "").toLocaleLowerCase(Dil.aktif()); }
// Herhangi bir kurulu programın simgesi, exe adıyla (Makrolar öbekleri: "photoshop.exe"). Aynı saklama ve aynı sunucu isteği;
// bilgisayardaki sayfa her exe'yi bir kez ister, gelince sonra() çağrılır. Telefonda ya da alınamazsa "" (yerine motor simgesi).
var exeSimgeBekleyen = {}, exeSimgeSoruldu = {};
function exeSimgesi(exe, sonra) {
  exe = String(exe || "").toLocaleLowerCase("en"); if (!exe) return "";
  if (programSimgeleri["exe:" + exe]) return programSimgeleri["exe:" + exe];
  if (exeSimgeSoruldu[exe] || typeof progYerel !== "function" || !progYerel()) return "";
  if (typeof progBekleyen !== "undefined" && (progBekleyen.programSimgesi || []).length) return ""; // "Programdan simge al" sürüyor: onun cevabına karışma
  exeSimgeSoruldu[exe] = true; exeSimgeBekleyen[exe] = sonra || null;
  progGonder({ tip: "programSimgesi", exe: exe });
  return "";
}
baglanti.on("programSimgesi", function (m) {
  var exe = m && String(m.exe || "").toLocaleLowerCase("en");
  if (!exe || !(exe in exeSimgeBekleyen)) return;
  var sonra = exeSimgeBekleyen[exe]; delete exeSimgeBekleyen[exe];
  if (!/^data:image\/png;base64,/.test(m.simge || "")) return;
  programSimgeleri["exe:" + exe] = m.simge;
  try { localStorage.setItem(PROGRAM_SIMGE_ANAHTAR, JSON.stringify(programSimgeleri)); } catch (e) {}
  if (sonra) sonra(m.simge);
});
// Öğenin (kütüphane öğesi ya da düğme) program etiketi; programın kendi işinde null
function dugmeProgramEtiketi(d) {
  var id = typeof d === "string" ? d : dugmeProgrami(d), p = BAGLI_PROGRAMLAR[id]; if (!p) return null;
  programSimgeleriniSor();
  var e = Parca.programEtiketi({ ad: p.ad, resim: programSimgeleri[id] || "", simge: p.simge });
  e.dataset.program = id; return e;
}
// Satırı programına işaretler: bağlı değilken soluk (Parca.programEtiketi kuralı: .p-program-kopuk; etiket olduğu gibi kalır)
function programIsaretle(oge, d) {
  var id = dugmeProgrami(d); if (!id) return oge;
  oge.dataset.dugmeProgrami = id; oge.classList.toggle("p-program-kopuk", !programBagliMi(id));
  return oge;
}
// Listenin en üstündeki tek durum satırı: bağlı olmayan her program için bir Parca.durum satırı (hepsi bağlıysa boş)
// Program bağlanınca / kopunca açık listeler yeniden çizilmeden güncellenir (bilgisayar ve bütün telefonlar aynı anda)
function programDurumYenile() {
  document.querySelectorAll("[data-dugme-programi]").forEach(function (e) { e.classList.toggle("p-program-kopuk", !programBagliMi(e.dataset.dugmeProgrami)); });
}
baglanti.on("baglanti", programDurumYenile);
baglanti.on("durum", programDurumYenile);
// Öğenin etiketleri: aramada (gruplar karışınca) kökeni de; program etiketi her zaman
function ogeEtiketleri(d, karisik) {
  var e = [];
  if (karisik && d.koken) e.push(kokenEtiket(d.koken));
  e.push(dugmeProgramEtiketi(d));
  // Programa bağlı akıllı tekerlek: programının etiketi (bilgisayarda programın kendi simgesiyle)
  if (d.topuzProgram) e.push(Parca.programEtiketi({ ad: d.topuzProgram.ad, resim: d.topuzProgram.exe ? exeSimgesi(d.topuzProgram.exe, kutMakroLogoGeldi) : "", simge: "topuz" }));
  return e.filter(Boolean);
}
// ---- Sayfa türüne göre süzme (Z6 Not 18; kalıcı karar: yayın panelleri ve makro panelleri ayrı tür) ----
// Düğmenin türü görevinden: görev seçim kutusunun "Bilgisayar" başlığı (veri.js GOREV_GRUPLARI) makro paneline, OBS/ekran/sayaç
// başlıkları ve OBS'e bağlı görevler yayın paneline; ötekiler (sayfa geçişi, saat…) ikisine de uyar (""). Otomasyon türüne göre:
// program otomasyonu makro, OBS otomasyonu yayın.
function dugmePanelTuru(k) {
  var tur = (k.gorev || {}).tur;
  if (tur === "otomasyon") return ((V.otomasyonlar || []).filter(function (o) { return o.id === k.gorev.hedef; })[0] || {}).tur === "program" ? "makro" : "yayin";
  if (!GOREVLER[tur]) return "";
  for (var i = 0; i < GOREV_GRUPLARI.length; i++) if (GOREV_GRUPLARI[i][1].indexOf(tur) >= 0) {
    if (GOREV_GRUPLARI[i][0] === "bilgisayar") return "makro";
    if (GOREV_GRUPLARI[i][0] !== "panel") return "yayin";
    break;
  }
  return GOREVLER[tur].obs ? "yayin" : "";
}
// Grubun türü içindeki düğmelerden: hepsi tek türdense o tür; iki tür karışıksa ya da hiçbiri türlü değilse "" (iki panelde de görünür).
// Kullanıcının kendi kategorisi de böyle: içine ne koyduysa ona göre.
function grupPanelTuru(gr) {
  var t = {}; gr.liste.forEach(function (k) { var x = dugmePanelTuru(k); if (x) t[x] = 1; });
  var l = Object.keys(t); return l.length === 1 ? l[0] : "";
}
// Öbür türün bölümü (kapalı gelir): bu program açıkken açık kaldıysa yeniden çizimde de açık kalır (düğme eklerken kapanmasın)
var kutOtekiAcik = {};
// Makrolar grubu programa göre alt öbekli (Makrolar ekranındaki öbekleme: makroObekleri, makro-listesi.js); öbekler kapalı gelir, açık
// olanlar bu cihazda hatırlanır. Sadece elle yazılmış makrolar varsa düz liste (Makrolar ekranıyla aynı kural).
// (makro-listesi.js bu dosyadan sonra yüklenir: durum ilk çizimde kurulur)
var KUT_MAKRO_OBEK = null;
var kutMakroLogoZ = null;
function kutMakroLogoGeldi() { clearTimeout(kutMakroLogoZ); kutMakroLogoZ = setTimeout(kutListeleriYenile, 150); }
function makroAltObekleri(l, q, ogeYap) {
  if (typeof makroObekleri !== "function") return null;
  if (!KUT_MAKRO_OBEK) KUT_MAKRO_OBEK = obekDurumu("yongastream_kut_makro_obekleri");
  var obekler = makroObekleri();
  if (!obekler.length || (obekler.length === 1 && obekler[0].id === "elle")) return null;
  var oge = {}; l.forEach(function (k) { if ((k.gorev || {}).tur === "makro") oge[k.gorev.hedef] = k; });
  return kutAltObekler(l, obekler.map(function (ob) {
    return { id: ob.id, ad: ob.ad, exe: ob.exe, simge: ob.id === "elle" ? "kalem" : "klavye", ogeler: ob.makrolar.map(function (m) { return oge[m.id]; }).filter(Boolean) };
  }), q, ogeYap, KUT_MAKRO_OBEK);
}
// Akıllı tekerlekler grubu (Z9 B): programa bağlı tekerlekler programın alt öbeğinde (makrolarla aynı düzen), yuva düğmeleri üstte.
// Programa bağlı tekerlek yoksa düz liste.
var KUT_TOPUZ_OBEK = null;
function topuzAltObekleri(l, q, ogeYap) {
  var obek = {}, sira = [];
  l.forEach(function (k) { var p = k.topuzProgram; if (!p) return; if (!obek[p.id]) { obek[p.id] = { id: "t:" + p.id, ad: p.ad, exe: p.exe, simge: "topuz", ogeler: [] }; sira.push(obek[p.id]); } obek[p.id].ogeler.push(k); });
  if (!sira.length) return null;
  if (!KUT_TOPUZ_OBEK) KUT_TOPUZ_OBEK = obekDurumu("yongastream_kut_topuz_obekleri");
  sira.sort(function (a, b) { return a.ad.localeCompare(b.ad, Dil.aktif()); });
  return kutAltObekler(l, sira, q, ogeYap, KUT_TOPUZ_OBEK);
}
// Listedeki açılır başlığın açık/kapalı hali değişince fn(acik). Basışta hemen söylenir ("toggle" biraz sonra gelir): düğme seçiliyken
// başlığa basmak seçimi bırakır ve listeyi yeniden çizer, yeni çizim açılan bölümü kapalı getirmesin (KU 3).
function kutAcilinca(d, fn) {
  d.querySelector("summary").addEventListener("click", function (e) { if (!e.defaultPrevented) fn(!d.open); });
  d.addEventListener("toggle", function () { fn(d.open); });
}
// Bir grubun alt öbekleri (programa göre; logo bilgisayarda programın kendi simgesi). obekler: [{ id, ad, exe, simge, ogeler }];
// öbeğe düşmeyenler (Hepsini durdur, yuva düğmeleri, başka yerden taşınan düğme) öbeklerin üstünde. Öbekler kapalı gelir, açık olanlar
// bu cihazda hatırlanır (durum: obekDurumu).
function kutAltObekler(l, obekler, q, ogeYap, durum) {
  var kalan = l.slice(), f = document.createDocumentFragment(), alt = [];
  obekler.forEach(function (ob) {
    var ogeler = ob.ogeler;
    if (!ogeler.length) return;
    ogeler.forEach(function (k) { kalan.splice(kalan.indexOf(k), 1); });
    var resim = ob.exe ? exeSimgesi(ob.exe, kutMakroLogoGeldi) : "";
    var d = el("details", { sinif: "kut-grup kut-alt-grup", "data-obek": ob.id, open: !!q || !!durum.acik[ob.id] });
    d.appendChild(el("summary", { sinif: "palet-baslik" }, [resim ? el("img", { sinif: "kut-alt-logo", src: resim, alt: "" }) : simge(ob.simge),
      el("span", { sinif: "grup-ad", metin: ob.ad }), el("span", { sinif: "grup-sayi", metin: String(ogeler.length) })]));
    kutAcilinca(d, function (acik) {
      if (q) return;
      if (acik) durum.acik[ob.id] = true; else delete durum.acik[ob.id];
      try { localStorage.setItem(durum.anahtar, JSON.stringify(durum.acik)); } catch (e) {}
    });
    ogeler.forEach(function (k) { d.appendChild(programIsaretle(ogeYap(k), k)); });
    alt.push(d);
  });
  kalan.forEach(function (k) { f.appendChild(programIsaretle(ogeYap(k), k)); });
  alt.forEach(function (d) { f.appendChild(d); });
  return f;
}
// Düğme listesi. Düzenleme hâlindeyse (kalem; sadece tanım yazabilen cihaz) aynı yerde düzenleyici çizilir. Kap .kut-liste:
// kap.yenile() yerinde yeniden çizer (düzen bu cihazda ya da başka cihazda değişince).
// sayfaTur ("yayin" | "makro"; düğmenin ekleneceği sayfanın türü, sayfaTuru): o türün grupları üstte, öbür türünkiler en altta tek
// dokunuşla açılan kapalı bölümde (kaybolmaz). Verilmezse hepsi tek listede.
// sayfaDugmeleri: sayfanın bu cihaza yerleşmemiş düğmeleri. Aynı işi yapan öğenin yerine geçer (kopya değil kendisi yerleşir);
// yoksa aynı türden öğelerin grubuna, o da yoksa Kendi düğmelerim'e eklenir. Kişisel düzene (dugme-duzeni.js) yazılmaz.
function kutSayfaDugmeleriKat(gruplar, sayfaDugmeleri) {
  var kalan = (sayfaDugmeleri || []).slice();
  if (!kalan.length) return gruplar;
  gruplar.forEach(function (g) {
    g.liste = g.liste.map(function (k) {
      if (grupMu(k)) return k;
      var i = kalan.findIndex(function (d) { return !grupMu(d) && gorevAnahtar(d) === gorevAnahtar(k); });
      return i < 0 ? k : kalan.splice(i, 1)[0];
    });
  });
  kalan.forEach(function (d) {
    var tur = (d.gorev || {}).tur;
    var g = gruplar.filter(function (x) { return x.liste.some(function (k) { return (k.gorev || {}).tur === tur; }); })[0] || gruplar.filter(function (x) { return x.id === "kendi"; })[0];
    if (!g) gruplar.push(g = { id: "kendi", ad: T("h.dzKutuphane.kendiDugmelerim"), koken: "benim", katId: "", liste: [] });
    g.liste.push(d);
  });
  return gruplar;
}
function kutuphaneListesi(arama, ogeYap, sayfaTur, sayfaDugmeleri) {
  var kap = el("div", { sinif: "kut-liste" });
  kap.yenile = function () {
    var f = document.createDocumentFragment();
    if (kutDuzenAcikMi()) kutDuzenCiz(f); else kutListeCiz(f, arama, ogeYap, sayfaTur, sayfaDugmeleri);
    kap.replaceChildren(f);
  };
  kap.yenile();
  return kap;
}
function kutListeCiz(kap, arama, ogeYap, sayfaTur, sayfaDugmeleri) {
  var q = (arama || "").toLocaleLowerCase(Dil.aktif()), kapali = kapaliBolumler(), n = 0, oteki = [], otekiSayi = 0;
  kutSayfaDugmeleriKat(kutuphane(), sayfaDugmeleri).forEach(function (grup) {
    var l = grup.liste.filter(function (k) { return !q || (k.yazi + " " + (k.alt || (GOREVLER[(k.gorev || {}).tur] || {}).ad || "") + " " + grup.ad).toLocaleLowerCase(Dil.aktif()).indexOf(q) >= 0; });
    if (!l.length) return;
    var d = el("details", { sinif: "kut-grup", "data-grup": grup.id, open: q ? true : !kapali["kut:" + grup.ad] });
    // Grup başlığında etiket yok (karar 9.12: "grup etiketine gerek yok")
    d.appendChild(el("summary", { sinif: "palet-baslik" }, [el("span", { sinif: "grup-ad", metin: grup.ad }), el("span", { sinif: "grup-sayi", metin: String(l.length) })]));
    kutAcilinca(d, function (acik) { if (!q) bolumDurumKaydet("kut:" + grup.ad, acik); });
    var alt = grup.id === "makrolar" ? makroAltObekleri(l, q, ogeYap) : grup.id === "topuzlar" ? topuzAltObekleri(l, q, ogeYap) : null;
    if (alt) d.appendChild(alt); else l.forEach(function (k) { d.appendChild(programIsaretle(ogeYap(k), k)); });
    var gt = sayfaTur ? grupPanelTuru(grup) : "";
    if (gt && gt !== sayfaTur) { oteki.push(d); otekiSayi += l.length; } else kap.appendChild(d);
    n++;
  });
  if (oteki.length) {
    var ot = sayfaTur === "makro" ? "yayin" : "makro";
    var b = el("details", { sinif: "kut-grup kut-oteki", "data-tur": ot, open: !!q || !!kutOtekiAcik[sayfaTur] });
    b.appendChild(el("summary", { sinif: "palet-baslik" }, [simge(ot === "makro" ? "klavye" : "canli"),
      el("span", { sinif: "grup-ad", metin: T(ot === "makro" ? "a.kutuphane.makroDugmeleri" : "a.kutuphane.yayinDugmeleri") }), el("span", { sinif: "grup-sayi", metin: String(otekiSayi) })]));
    kutAcilinca(b, function (acik) { if (!q) kutOtekiAcik[sayfaTur] = acik; });
    oteki.forEach(function (d) { b.appendChild(d); });
    kap.appendChild(b);
  }
  if (!n) kap.appendChild(Parca.bos({ simge: "ara", baslik: T("a.kutuphane.bulunamadi") }));
}
// ---- Kütüphaneden silme (Z7 13.12 not 8): Kendi düğmelerim listesi, Düzenleyici'deki kalem hâli ve düğme penceresi aynı yoldan.
// Kütüphane öğesi şablondur: panele eklenmiş kopyaları kalır. Makro düğmesi ise her yerden gider (Z9 B 4: makronun kendisi ve ona bağlı
// bütün düğmeler, boşalan program kategorisi; herYerdenSil, makro-listesi.js). ekMakrolar: kalem hâlinde kütüphane öğesi olmayan makro
// düğmeleri (Makrolar grubu, kendi kategorine taşınmış makro). Onaylı + Geri al.
function kutuphanedenSil(idler, sonra, ekMakrolar) {
  var kume = {}; idler.forEach(function (id) { kume[id] = true; });
  var ogeler = (V.kutuphane || []).filter(function (x) { return kume[x.id]; });
  var makrolar = (ekMakrolar || []).slice();
  ogeler.forEach(function (x) { var g = x.gorev || {}; if (g.tur === "makro" && makroBul(g.hedef) && makrolar.indexOf(g.hedef) < 0) makrolar.push(g.hedef); });
  var n = idler.length + (ekMakrolar || []).length; if (!n) return;
  var tek = n === 1 ? (ogeler[0] ? { ad: ogeler[0].yazi } : makroBul(makrolar[0])) : null;
  herYerdenSil({ kut: idler, makrolar: makrolar, baslik: tek ? T("a.ayarPanelleri.kutuphanedenSil") : T("a.kutuphane.dugmeleriSil"),
    mesaj: makrolar.length ? (tek ? T("a.ortak.silinsinMi", { ad: tek.ad }) : T("a.kutuphane.dugmeSilinsinMiMakro", { sayi: n }))
      : (tek ? T("a.ayarPanelleri.kutuphanedenSilMetin", { ad: tek.ad }) : T("a.kutuphane.dugmeSilinsinMi", { sayi: n })),
    bildirim: tek ? T("a.duzenleyici.silindiAd", { ad: tek.ad }) : T("a.kutuphane.dugmeSilindiSayi", { sayi: n }),
    sonra: function () { idler.forEach(function (id) { delete kutListe().secili[id]; }); if (sonra) sonra(); } });
}
// ---- Düzenleme hâli (kalem) ----
var kutDuzen = { acik: false, acikGruplar: {} };
function kutDuzenAcikMi() { return kutDuzen.acik && (typeof tanimYazar !== "function" || tanimYazar()); }
// Arama kutusunun yanındaki kalem: yazı yok, sadece simge. Tanım yazamayan cihazda yok (kaleme basmayan hiçbir fark görmez).
function kutDuzenDugmesi() {
  if (typeof tanimYazar === "function" && !tanimYazar()) return null;
  var b = Parca.dugme({ yazi: T("a.kutuphane.kategorileriDuzenle"), simge: "kalem", sadeceSimge: true, sinif: "kut-kalem", tikla: function () { kutDuzenAc(!kutDuzen.acik); } });
  b.setAttribute("aria-pressed", String(kutDuzenAcikMi()));
  return b;
}
// Bilgisayarda kalemin yanında klasör düğmesi (DK Ek 2, klasor-dugmeleri.js): klasörden program/oyun kısayolu ekleme penceresi
function kutAramaSatiri(araAlan) { return el("div", { sinif: "kut-ara-satir" }, [araAlan, typeof klasorDugmesi === "function" ? klasorDugmesi() : null, kutDuzenDugmesi()]); }
function kutDuzenAc(acik) {
  kutDuzen.acik = !!acik;
  document.querySelectorAll(".kut-kalem").forEach(function (b) { b.setAttribute("aria-pressed", String(kutDuzenAcikMi())); });
  // Düzenleyici'de palet bütün çizilir
  if (typeof aktifBolum !== "undefined" && aktifBolum === "duzen" && typeof dzCiz === "function") dzCiz();
  kutListeleriYenile();
}
function kutListeleriYenile() { document.querySelectorAll(".kut-liste").forEach(function (k) { if (k.yenile) k.yenile(); }); }
// Başka cihaz düzeni değiştirince açık listeler (telefonun Düğme ekle'si dahil) yerinde güncellenir; Düzenleyici'yi baslat.js çizer
baglanti.on("ayarlar", function () { setTimeout(kutListeleriYenile, 0); });
// Her adım geri alınabilir: değişiklikten önceki hal saklanır, bildirimde "Geri al"
function kutDuzenAnlik() {
  return JSON.stringify({ d: V.dugmeDuzeni || null, kat: V.kategoriler || [], giz: V.gizliGruplar || [],
    kut: (V.kutuphane || []).map(function (k) { return [k.id, k.kategori || ""]; }) });
}
function kutDuzenGeriYukle(a) {
  var o = JSON.parse(a);
  if (o.d) V.dugmeDuzeni = o.d; else delete V.dugmeDuzeni;
  V.kategoriler = o.kat; V.gizliGruplar = o.giz;
  var kat = kutEslem(o.kut);
  (V.kutuphane || []).forEach(function (k) { if (k.id in kat) k.kategori = kat[k.id]; });
}
function kutDuzenDegistir(is, mesaj) {
  var once = kutDuzenAnlik();
  is(kutDuzenVeri());
  dugmeDuzeniTemizle(V);
  if (kutDuzenAnlik() === once) return;
  kaydet(); kutListeleriYenile();
  Parca.bildirim(mesaj, { geriAl: function () { kutDuzenGeriYukle(once); dugmeDuzeniTemizle(V); kaydet(); kutListeleriYenile(); } });
}
function kutYeniKategori(sonra) {
  var d = kutDuzenVeri();
  if ((d.yeni || []).length >= KUT_SINIR.yeni) return toast(T("a.kutuphane.enCokKategori", { sayi: KUT_SINIR.yeni }));
  adSor(T("a.ayarPanelleri.yeniKategori"), "", "", function (a) {
    if (!kutAdGecerli(a)) return toast(T("a.kutuphane.adGecersiz"));
    var id = yeniId();
    kutDuzenDegistir(function (d) { d.yeni = (d.yeni || []).concat([{ id: id, ad: a }]); if (sonra) sonra(d, "y:" + id); }, T("a.ayarPanelleri.kategoriEklendi"));
  }, KUT_SINIR.ad);
}
function kutGrupAdi(gr) {
  adSor(T("a.ayarPanelleri.kategorininAdi"), "", gr.ad, function (a) {
    if (!kutAdGecerli(a)) return toast(T("a.kutuphane.adGecersiz"));
    kutDuzenDegistir(function (d) {
      var id = gr.id;
      if (id.indexOf("y:") === 0) (d.yeni || []).forEach(function (k) { if ("y:" + k.id === id) k.ad = a; });
      else if (id.indexOf("k:") === 0) (V.kategoriler || []).forEach(function (kt) { if ("k:" + kt.id === id) kt.ad = a; });
      else { d.ad = (d.ad || []).filter(function (x) { return x[0] !== id; }); if (a !== gr.hazirAd) d.ad.push([id, a]); }
    }, T("a.kutuphane.adDegisti"));
  }, KUT_SINIR.ad);
}
// Düğmeyi başka kategoriye taşı: kendi düğmesi Kütüphane kategorisine giderse kendi kaydında (Kütüphane kartıyla aynı), gerisi düzende
function kutTasi(k, hedefId, ad) {
  kutDuzenDegistir(function (d) {
    var a = dugmeAnahtari(k), kendi = k.kutId && k.koken === "benim" && (hedefId === "kendi" || hedefId.indexOf("k:") === 0);
    d.tasi = (d.tasi || []).filter(function (x) { return x[0] !== a; });
    if (kendi) (V.kutuphane || []).forEach(function (x) { if (x.id === k.kutId) x.kategori = hedefId === "kendi" ? "" : hedefId.slice(2); });
    else if (hedefId !== k.evGrup) d.tasi.push([a, hedefId]);
  }, T("a.kutuphane.dugmeTasindi", { ad: ad }));
}
function kutTasiPenceresi(k, gr) {
  var YENI = "+";
  var secenekler = kutuphane(true, true).filter(function (h) { return h.id !== gr.id; }).map(function (h) { return [h.id, h.ad]; }).concat([[YENI, T("a.ayarPanelleri.yeniKategori")]]);
  var alan = Parca.alan({ etiket: T("a.ayarPanelleri.kategori"), deger: secenekler[0][0], secenekler: secenekler });
  Parca.pencere({ baslik: T("a.kutuphane.baskaKategoriyeTasi"), icerik: [el("p", { metin: k.yazi }), alan], dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") },
    { yazi: T("a.kutuphane.tasi"), tur: "ana", tikla: function () {
      var id = alan.girdi.value;
      if (id === YENI) return kutYeniKategori(function (d, yid) {
        var a = dugmeAnahtari(k); d.tasi = (d.tasi || []).filter(function (x) { return x[0] !== a; }).concat([[a, yid]]);
      });
      kutTasi(k, id, (secenekler.filter(function (s) { return s[0] === id; })[0] || [])[1] || "");
    } }] });
}
function kutDuzenCiz(kap) {
  var gruplar = kutuphane(true, true).filter(function (gr) { return gr.liste.length || /^[ky]:/.test(gr.id); });
  kap.appendChild(el("div", { sinif: "satir kut-duzen-arac" }, [
    Parca.dugme({ yazi: T("a.dugmePaneli.bitti"), simge: "tamam", tur: "ana", sinif: "kut-bitti", tikla: function () { kutDuzenAc(false); } }),
    Parca.dugme({ yazi: T("a.ayarPanelleri.yeniKategori"), simge: "klasor", ekleme: true, sinif: "kut-yeni", tikla: function () { kutYeniKategori(); } }),
    Parca.dugme({ yazi: T("a.kutuphane.varsayilanaDon"), simge: "geriAl", tur: "duz", sinif: "kut-varsayilan", tikla: function () {
      kutDuzenDegistir(function () { delete V.dugmeDuzeni; V.gizliGruplar = []; }, T("a.kutuphane.varsayilanaDonuldu"));
    } }),
    sahipsizSayisi() ? Parca.dugme({ yazi: T("a.kutuphane.sahipsizleriSil", { sayi: sahipsizSayisi() }), simge: "cop", sinif: "kut-sahipsiz-sil", tikla: sahipsizleriSil }) : null]));
  kap.appendChild(Parca.siraListesi({ etiket: T("a.kutuphane.kategoriSirasi"), ogeler: gruplar.map(function (gr) { return { id: gr.id, oge: kutDuzenGrubu(gr) }; }),
    degisince: function (sira) { kutDuzenDegistir(function (d) { d.sira = sira; }, T("a.kutuphane.siraDegisti")); } }));
}
// Kütüphane öğesi olmayan makro düğmesi (Makrolar grubundan ya da oradan kendi kategorine taşınmış): silinince makrosu her yerden gider
function kutMakroOgesi(k) { var g = k.gorev || {}; return !k.kutId && g.tur === "makro" && typeof makroBul === "function" && !!makroBul(g.hedef); }
function kutDuzenGrubu(gr) {
  var gizli = grupGizliMi(gr);
  return Parca.acilir({ ad: gr.ad, alt: T("a.ayarPanelleri.dugmeSayisi", { sayi: gr.liste.length }), soluk: gizli, sinif: "kut-duzen-grup", acik: !!kutDuzen.acikGruplar[gr.id],
    degisince: function (a) { if (a) kutDuzen.acikGruplar[gr.id] = 1; else delete kutDuzen.acikGruplar[gr.id]; },
    icerik: function () {
      var islem = [
        Parca.dugme({ yazi: T("a.ayarPanelleri.adiniDegistir"), simge: "kalem", sadeceSimge: true, tur: "kucuk", sinif: "kut-ad", tikla: function () { kutGrupAdi(gr); } }),
        Parca.dugme({ yazi: gizli ? T("a.obs.goster") : T("a.obs.gizle"), simge: gizli ? "goz" : "gozKapali", sadeceSimge: true, tur: "kucuk", sinif: "kut-gizle", tikla: function () {
          kutDuzenDegistir(function () { grupGizleAyarla(gr, !gizli); }, gizli ? T("a.kutuphane.kategoriGorunuyor") : T("a.kutuphane.kategoriGizlendi"));
        } })];
      // Kendi düğmelerin (kütüphane öğeleri) ve makro düğmeleri bu kategoriden topluca silinir (makro her yerden; Z9 B 4); programın ve
      // OBS'in hazır düğmeleri silinmez
      var kendiIdler = gr.liste.filter(function (k) { return k.kutId; }).map(function (k) { return k.kutId; });
      var makroIdler = gr.liste.filter(kutMakroOgesi).map(function (k) { return k.gorev.hedef; });
      if (kendiIdler.length || makroIdler.length) islem.push(Parca.dugme({ yazi: T("a.makro.obekSil", { ad: gr.ad }), simge: "cop", tur: "kucuk", sinif: "tehlike kut-obek-sil", tikla: function () { kutuphanedenSil(kendiIdler, null, makroIdler); } }));
      if (gr.yeniKategori) islem.push(Parca.dugme({ yazi: T("a.ayarPanelleri.sil"), simge: "cop", tur: "kucuk", sinif: "tehlike kut-sil", tikla: function () {
        kutDuzenDegistir(function (d) { d.yeni = (d.yeni || []).filter(function (k) { return "y:" + k.id !== gr.id; }); }, T("a.kutuphane.kategoriSilindi"));
      } }));
      return [el("div", { sinif: "satir kut-duzen-islem" }, islem), el("div", { sinif: "kt-onizleme" }, gr.liste.map(function (k) {
        return programIsaretle(Parca.satir({ renk: k.renk, resim: k.resim, simge: k.simge || "yildiz", ad: k.yazi, alt: k.alt, sinif: "kut-duzen-dugme",
          sag: [dugmeProgramEtiketi(k), Parca.dugme({ yazi: T("a.kutuphane.baskaKategoriyeTasi"), simge: "klasor", sadeceSimge: true, tur: "kucuk", sinif: "kut-tasi", tikla: function () { kutTasiPenceresi(k, gr); } }),
            k.kutId || kutMakroOgesi(k) ? Parca.dugme({ yazi: T("a.ayarPanelleri.kutuphanedenSil"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "kut-dugme-sil", tikla: function () {
              if (k.kutId) kutuphanedenSil([k.kutId]); else kutuphanedenSil([], null, [k.gorev.hedef]); } }) : null].filter(Boolean) }), k);
      }))];
    } });
}
// Telefondaki "Düğme ekle": kütüphaneden seç. En üstte durum satırı ve yerleşim araçları (boş düğme, sayfa geçişi), sonra arama (yanında kalem) ve liste.
// sayfaTur: düğmenin ekleneceği sayfanın türü (öbür türün düğmeleri altta kapalı bölümde; kutuphaneListesi)
function kutuphanePaneli(ekle, sayfaTur) {
  var araAlan = Parca.alan({ etiket: T("a.kisayollar.ara"), tur: "search", yerTutucu: T("a.kutuphane.araMikrofonMolaYayin") }), ara = araAlan.girdi;
  var liste = el("div");
  function ciz() {
    liste.innerHTML = "";
    liste.appendChild(kutuphaneListesi(ara.value, function (k) {
      return Parca.satir({ simge: k.simge, renk: k.renk, ad: k.yazi, alt: k.alt + ((k.w || 1) > 1 || (k.h || 1) > 1 ? " · " + (k.w || 1) + "×" + (k.h || 1) : ""),
        sag: ogeEtiketleri(k, !!ara.value), tikla: function () { ekle(k); } });
    }, sayfaTur));
  }
  ara.oninput = ciz; ciz();
  panelAc(T("a.kutuphane.dugmeKutuphanesi"), [el("div", { sinif: "kut-araclar" }, [yerlesimAraclari(ekle, true)]), kutAramaSatiri(araAlan), liste]);
}
