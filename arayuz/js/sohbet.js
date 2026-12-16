// yongastream · sohbet.js · Sohbet bölümü (iş kartı PB, 2. parça; sunucu/sohbet.js)
"use strict";
// Bağlı platformların sohbeti, baskını, kanal puanı ödülü ve (4a) takip/abone/hediye abone/bağış olayları tek akışta (Parca.akis, Ş2 Liste'nin akış hâli). Platformu adıyla bilmez:
// satırın simgesi ve adı mesajı getiren bağlantı parçasından gelir (BG listesi, baglantilar.js). Yazı kutusu yok: program sohbete yazmaz.
// Bölüm, "sohbet" olayı veren bir parça bağlıyken var (hesapla girilen parçada hesap bağlı, öbüründe açık); yokken menüde, Panel
// merkezinde ve "Bu cihaz ne göstersin"de görünse de açılmaz (ortak.js bolumGorunur). Mesaj metni ve ad güvenilmeyen girdidir:
// Parca.akis metin olarak basar. Bellekte en çok SOHBET_N satır; ekran sadece bölüm açıkken çizilir.
var SOHBET_N = 100;
var RESIM_YOLU = /^\/resim\/[A-Za-z0-9_-]{22}$/; // sunucunun resim yolu (sunucu/resim-yolu.js); başka adres basılmaz
var SH = { satirlar: [], son: 0, akis: null, bos: null, gorunur: false, izleyici: null, donulecek: false, bakiyor: false };
// Sayfa yenilenince Sohbet'te kalınsın: açılışta platform listesi henüz gelmediği için Sohbet "yok" sayılır ve Panel açılır; son bölüm
// Sohbet'se ilk saniyelerde Sohbet görününce oraya dönülür (kullanıcı bu arada başka bölüme geçtiyse dönülmez).
try { SH.donulecek = !SOHBET_PENCERESI && (JSON.parse(localStorage.getItem("yongastream_bolum") || "null") || {}).b === "sohbet"; } catch (e) {}
// Ekran çizilsin mi: bölüm açık ya da bu sayfa Sohbet'in ayrı penceresi (sohbet-pencere.js)
function sohbetEkranda() { return (aktifBolum === "sohbet" || SOHBET_PENCERESI) && !!SH.akis; }

function sohbetVar() {
  return !!(typeof BG !== "undefined" && BG && BG.liste.some(function (b) {
    return (b.olaylar || []).indexOf("sohbet") >= 0 && (b.giris ? b.giris.durum === "bagli" : b.acik);
  }));
}
function sohbetParca(id) { return (BG && BG.liste.filter(function (b) { return b.id === id; })[0]) || null; }
function sohbetSayi(n) { return Number(n).toLocaleString(document.documentElement.lang || "tr"); }
// Bağış tutarı: üç büyük harfli birim para birimidir (TRY, USD…), öbürü platformun birimi (bits…): dil motorunda adı varsa o
function sohbetTutar(s) {
  var b = String(s.birim || "");
  if (/^[A-Z]{3}$/.test(b)) { try { return new Intl.NumberFormat(document.documentElement.lang || "tr", { style: "currency", currency: b }).format(s.tutar); } catch (x) { /* bilinmeyen birim */ } }
  var k = "a.sohbet.birim." + b.toLowerCase(), ad = T(k);
  return sohbetSayi(s.tutar) + " " + (ad === k ? b : ad);
}
// Ayrı görünüşlü satırın (ve kısa bildirimin) yazısı; sohbet mesajında yok. Bildirim de bunu kullanır (olay-bildirim.js).
function sohbetOlayYazi(s) {
  if (s.tur === "baskin") return s.adet ? T("a.sohbet.baskin", { adet: sohbetSayi(s.adet) }) : T("a.sohbet.baskinSayisiz");
  if (s.tur === "odul") return T("a.sohbet.odul", { baslik: s.baslik || "" });
  if (s.tur === "takip") return T("a.sohbet.takip");
  if (s.tur === "abone") return s.adet ? T("a.sohbet.aboneAy", { adet: sohbetSayi(s.adet) }) : T("a.sohbet.abone");
  if (s.tur === "hediyeAbone") return T("a.sohbet.hediyeAbone", { adet: sohbetSayi(s.adet || 1) });
  if (s.tur === "bagis") return T("a.sohbet.bagis", { tutar: sohbetTutar(s) });
  return null;
}
function sohbetAd(s) { return s.anonim ? T("a.sohbet.anonim") : s.kullanici || ""; }
// Platform etiketi (PB E): yazısı ve rengi parçanın tanıtımından; tanıtmayan parça adıyla nötr etiket (Platform hesapları da kullanır)
function platformEtiketBilgi(p) { return p ? { yazi: (p.etiket && p.etiket.yazi) || p.ad, renk: p.etiket ? p.etiket.renk : "" } : null; }
function sohbetSatir(s) {
  var p = sohbetParca(s.kaynak);
  return { simge: p ? p.simge : "site", kaynak: p ? p.ad : "", etiket: platformEtiketBilgi(p), ad: sohbetAd(s), metin: s.metin || "", olay: sohbetOlayYazi(s),
    roller: (s.roller || []).map(function (r) { return T("a.sohbet.rol." + r); }),
    // Platform rozetleri (PB S4): sadece programın kendi resim yolundan (sunucu indirir; arayüz dış adrese gitmez)
    rozetler: (s.rozetler || []).filter(function (r) { return r && RESIM_YOLU.test(r.resim); }).map(function (r) { return { ad: String(r.ad || ""), resim: r.resim }; }) };
}

// ---- Yazı boyu (PB S3): Sohbet'in kendi yazı boyu, araç satırındaki küçük düğmeden (bir adım geride) ----
// Bu cihazın görünüm kaydında (gorunumKoy("sohbetBoy"); sunucuya ve başka cihaza gitmez); "Normal" varsayılandır ve kaydı siler.
// Kademelerin çarpanı panel.css'te (#bolum-sohbet[data-boy]); yazı, platform simgesi ve rozetler birlikte büyür.
var SOHBET_BOYLAR = [["kucuk", "a.ayarMenusu.kucuk"], ["normal", "h.genel.normal"], ["buyuk", "h.genel.buyuk"], ["cokBuyuk", "h.genel.cokBuyuk"]];
function sohbetBoyAl() { var b = gorunumAl("sohbetBoy"); return SOHBET_BOYLAR.some(function (x) { return x[0] === b; }) ? b : "normal"; }
function sohbetBoyUygula() { var k = $("bolum-sohbet"); if (k) k.dataset.boy = sohbetBoyAl(); }
function sohbetBoyMenusu(d) {
  Parca.menu({ yer: d, baslik: T("h.genel.yaziBoyutu"), ogeler: SOHBET_BOYLAR.map(function (x) {
    return { yazi: T(x[1]), secili: x[0] === sohbetBoyAl(), tikla: function () { gorunumKoy("sohbetBoy", x[0] === "normal" ? null : x[0]); sohbetBoyUygula(); } };
  }) });
}

// ---- Akış hızı (PB A): sadece bu ekranın gösterme hızı; sunucu ve bellekteki liste (SH.satirlar) her mesajı geldiği anda alır ----
// Hızlı (varsayılan): geldiği gibi. Yavaş: sohbet mesajları sırayla, okunabilir aralıkla gelir; birikince her adımda daha çok satır çıkar
// (bekleyenin beşte biri), SOHBET_N/2'yi geçerse hepsi birden: ekran sonsuza dek geride kalmaz, mesaj kaybolmaz, sıra bozulmaz.
// Olay satırları (takip, abone, baskın…) bekletilmez: hemen çıkar (öne alınır). Seçim bu cihazın görünüm kaydında ("Hızlı" kaydı siler).
var SOHBET_HIZLAR = [["hizli", "a.ayarMenusu.hizli"], ["yavas", "a.ayarMenusu.yavas"]], SOHBET_ARALIK = 1200;
function sohbetHizAl() { return gorunumAl("sohbetHiz") === "yavas" ? "yavas" : "hizli"; }
function sohbetHizMenusu(d) {
  Parca.menu({ yer: d, baslik: T("a.sohbet.akisHizi"), ogeler: SOHBET_HIZLAR.map(function (x) {
    return { yazi: T(x[1]), secili: x[0] === sohbetHizAl(), tikla: function () { gorunumKoy("sohbetHiz", x[0] === "hizli" ? null : x[0]); if (x[0] === "hizli") sohbetKuyrukBosalt(true); } };
  }) });
}
SH.kuyruk = []; SH.hizSaat = 0;
function sohbetGoster(l) { if (l.length && SH.akis) { SH.akis.ekle(l.map(sohbetSatir)); sohbetBosGuncelle(); } }
// Bir adım: hepsi ise bekleyenlerin hepsi (Hızlı'ya geçiş, ekran baştan çizildi), değilse en az bir satır. Saat, bir adım boyunca hiçbir
// şey çıkmayınca durur (son çıkan satırdan sonra da bir aralık beklenir); kuyruğa düşen yeni mesaj saati yeniden kurar.
function sohbetKuyrukBosalt(hepsi) {
  var k = SH.kuyruk, n = hepsi || k.length > SOHBET_N / 2 ? k.length : Math.max(1, Math.ceil(k.length / 5));
  var l = sohbetEkranda() ? k.splice(0, n) : k.splice(0, k.length); // ekran kapalıysa bekleyen gösterilmez: açılınca bellekten çizilir
  if (l.length && sohbetEkranda()) bolumKoru("sohbet", function () { sohbetGoster(l); });
  if (SH.hizSaat && (hepsi || !l.length)) { clearInterval(SH.hizSaat); SH.hizSaat = 0; }
}
// Yeni satırlar ekrana: Hızlı'da hemen; Yavaş'ta olaylar hemen, mesajlar sıraya (saat duruyorsa ilki hemen çıkar, sonra aralık işler)
function sohbetYeniGoster(yeni) {
  if (sohbetHizAl() !== "yavas") { sohbetKuyrukBosalt(true); return sohbetGoster(yeni); }
  sohbetGoster(yeni.filter(function (s) { return !!sohbetOlayYazi(s); }));
  SH.kuyruk = SH.kuyruk.concat(yeni.filter(function (s) { return !sohbetOlayYazi(s); }));
  if (!SH.hizSaat && SH.kuyruk.length) {
    sohbetGoster(SH.kuyruk.splice(0, 1));
    SH.hizSaat = setInterval(function () { sohbetKuyrukBosalt(false); }, SOHBET_ARALIK);
  }
}

// Bölüm açılınca: kurulur, bellektekiler çizilir, güncel liste istenir (bölüm kapalıyken sunucu bu cihaza göndermemiş olabilir)
function sohbetAcildi() {
  var kap = $("bolum-sohbet"); if (!kap) return;
  if (!SH.akis) {
    SH.bos = Parca.bos({ simge: "sohbet", baslik: T("a.sohbet.bos") });
    SH.izleyici = Parca.sayiSeridi(izleyiciSerit());
    SH.akis = Parca.akis({ etiket: T("h.genel.sohbet"), yeniYazi: T("a.sohbet.yeniMesajlar"), enCok: SOHBET_N });
    var boy = Parca.dugme({ yazi: T("h.genel.yaziBoyutu"), simge: "yazi", sadeceSimge: true, tur: "duz", sinif: "sohbet-boy", tikla: function () { sohbetBoyMenusu(boy); } });
    var hiz = Parca.dugme({ yazi: T("a.sohbet.akisHizi"), simge: "saat", sadeceSimge: true, tur: "duz", sinif: "sohbet-hiz", tikla: function () { sohbetHizMenusu(hiz); } });
    var arac = el("div", { sinif: "sohbet-arac" }, [hiz, boy]);
    kap.textContent = ""; kap.appendChild(arac);
    kap.appendChild(SH.izleyici); kap.appendChild(SH.bos); kap.appendChild(SH.akis);
    if (typeof yayinIzleEkle === "function") yayinIzleEkle(kap, arac, hiz); // yayın önizlemesi (PB 7): düğme ve alanı (onizleme.js)
    sohbetBoyUygula();
    if (typeof sohbetPencereEkle === "function") sohbetPencereEkle(kap); // bilgisayarda: ayrı pencereye al / yerine al
  }
  sohbetHepsiniCiz();
  if (baglanti.gonder) baglanti.gonder({ tip: "sohbetIste" });
  sohbetBakGuncelle();
  izleyiciIste();
}
// Sunucu bu cihazın Sohbet'e bakıp bakmadığını bilir (yayın yokken YouTube'a boşuna sorulmasın): bölüm açık ve sayfa görünürken "açık"
function sohbetBakGuncelle() {
  var bak = sohbetEkranda() && document.visibilityState === "visible" && !!baglanti.kimlik;
  if (bak === SH.bakiyor) return;
  if (baglanti.gonder && baglanti.gonder({ tip: "sohbetIste", acik: bak })) SH.bakiyor = bak;
}
document.addEventListener("visibilitychange", sohbetBakGuncelle);
baglanti.on("kimlik", function () { SH.bakiyor = false; sohbetBakGuncelle(); });
baglanti.on("sunucu", function (b) { if (!b) SH.bakiyor = false; });
function sohbetBosGuncelle() {
  var bos = !SH.satirlar.length;
  SH.bos.classList.toggle("gizli", !bos); SH.akis.classList.toggle("gizli", bos);
}
function sohbetHepsiniCiz() {
  if (!SH.akis) return;
  SH.kuyruk = []; sohbetKuyrukBosalt(true); // bekleyenler bellekte: baştan çizimde hepsi yerinde
  SH.akis.hepsi(SH.satirlar.map(sohbetSatir)); sohbetBosGuncelle();
}

baglanti.on("sohbet", function (m) {
  var acik = sohbetEkranda();
  if (Array.isArray(m.hepsi)) {
    SH.satirlar = m.hepsi.slice(-SOHBET_N);
    SH.son = SH.satirlar.length ? SH.satirlar[SH.satirlar.length - 1].no : 0;
    if (acik) bolumKoru("sohbet", sohbetHepsiniCiz);
    return;
  }
  if (!Array.isArray(m.yeni)) return;
  var yeni = m.yeni.filter(function (s) { return s && s.no > SH.son; }); // aynı satır iki kez gelmesin
  if (!yeni.length) return;
  SH.son = yeni[yeni.length - 1].no;
  SH.satirlar = SH.satirlar.concat(yeni).slice(-SOHBET_N);
  if (acik) bolumKoru("sohbet", function () { sohbetYeniGoster(yeni); });
});

// Platform bağlanınca / kopunca bölüm görünür ya da kaybolur (bütün cihazlarda aynı anda: durum "baglantilar" mesajıyla gelir)
baglanti.on("baglantilar", function () {
  var v = sohbetVar();
  var d = document.querySelector('nav.menu button[data-bolum="sohbet"]'); if (d) d.classList.toggle("gizli", !v);
  menuSecimiGuncelle(); // bilgisayarda Yayın'ın Sohbet maddesi
  if (SH.donulecek && v) {
    SH.donulecek = false;
    if (performance.now() < 15000 && (aktifBolum === "deck" || aktifBolum === "duzen")) setTimeout(function () { bolumAc("sohbet"); }, 0);
  }
  if (v === SH.gorunur) return;
  SH.gorunur = v;
  if (v && typeof gorevUygula === "function") gorevUygula(); // Sohbet'e kilitli cihaz platform bağlanınca oraya geçer
  if (typeof telefonBolumUygula === "function") telefonBolumUygula();
  if (!v && aktifBolum === "sohbet") bolumAc("deck", true);
  if (typeof merkezDoldur === "function") merkezDoldur();
});

// Bu cihazın Sohbet hakkı kapanınca (rol, "Bu cihaz ne göstersin", kilit) bellekteki sohbet ve son izleyici sayısı silinir: ekranda
// (bölümde, Panel merkezinde, görev çubuğunda) eski satır ya da eski sayı kalmaz. Hak geri gelince bölüm açılınca güncel liste istenir.
function sohbetHakDenetle() {
  if (rolBolumIzinli("sohbet") && (!sohbetVar() || bolumGorunur("sohbet"))) return;
  if (!SH.satirlar.length && !(typeof WIDGET_VERI !== "undefined" && WIDGET_VERI.izleyici)) return;
  SH.satirlar = [];
  if (typeof WIDGET_VERI !== "undefined" && WIDGET_VERI.izleyici) { delete WIDGET_VERI.izleyici; if (typeof widgetleriGuncelle === "function") widgetleriGuncelle(); }
  if (SH.izleyici) SH.izleyici.guncelle(izleyiciSerit());
  sohbetHepsiniCiz();
}
// Ayar ve kimlik öbür dinleyicilerde (V, rol) işlendikten sonra bakılır
baglanti.on("ayarlar", function () { setTimeout(sohbetHakDenetle, 0); });
baglanti.on("kimlik", function () { setTimeout(sohbetHakDenetle, 0); });

// ---- İzleyici sayısı (iş kartı PB, 3. parça; sunucu/izleyici.js) ----
// Yayın açıkken platform platform + toplam: Sohbet'in üstünde şerit (Parca.sayiSeridi) ve görev çubuğu widget'ı "İzleyici". Veri widget
// kaynağı "izleyici"den gelir (sunucu Sohbet'in alıcı kuralını kullanır); platformu adıyla bilmez: simge ve ad bağlantı parçasından (BG).
// Sayı yokken (yayın kapalı / alınamadı) şerit görünmez, görev çubuğunda gösterge yok; sıfır yazılmaz.
function izleyiciVeri() { return typeof WIDGET_VERI !== "undefined" && WIDGET_VERI.izleyici ? WIDGET_VERI.izleyici : null; }
function izleyiciCanli(v) { return v && Array.isArray(v.liste) ? v.liste.filter(function (x) { return x && x.durum === "canli" && typeof x.sayi === "number"; }) : []; }
function izleyiciSerit() {
  var v = izleyiciVeri(), canli = izleyiciCanli(v);
  return { etiket: T("a.izleyici.ad"), simge: "goz",
    ogeler: canli.map(function (x) { var p = sohbetParca(x.kaynak); return { simge: p ? p.simge : "site", ad: p ? p.ad : "", sayi: x.sayi }; }),
    toplam: canli.length > 1 ? { yazi: T("a.izleyici.toplam"), sayi: v.toplam } : null };
}
// Sohbet açıkken sunucu sayıyı okumayı sürdürsün (widget yolu: son istekten 20 sn sonra okunmaz)
function izleyiciIste() {
  if (!sohbetEkranda() || document.hidden || !baglanti.gonder || typeof widgetAlabilir !== "function" || !widgetAlabilir()) return;
  baglanti.gonder({ tip: "widgetIste", ids: ["izleyici"] });
}
setInterval(izleyiciIste, 8000);
if (SOHBET_PENCERESI) sohbetAcildi(); // ayrı pencere: bölüm açılmadan, sayfa açılır açılmaz kurulur
baglanti.on("widget", function (m) { if (m && m.id === "izleyici" && SH.izleyici) SH.izleyici.guncelle(izleyiciSerit()); });
if (typeof widgetEkle === "function") widgetEkle({ id: "izleyici", ad: T("a.izleyici.ad"), simge: "goz", kaynak: "izleyici",
  kart: function (v) {
    if (!v || !Array.isArray(v.liste) || !v.liste.length) return null; // izleyici sayısı veren bağlı platform yok
    var canli = izleyiciCanli(v);
    if (!canli.length) return { ana: v.liste.some(function (x) { return x.durum === "kapali"; }) ? T("a.izleyici.yayindaDegil") : T("a.izleyici.alinamadi") };
    return { ana: Parca.sayiBicim(v.toplam), alt: canli.map(function (x) { var p = sohbetParca(x.kaynak); return (p ? p.ad + " " : "") + Parca.sayiBicim(x.sayi); }).join(" · ") };
  },
  kisa: function (v) { return izleyiciCanli(v).length ? { simge: "goz", yazi: Parca.sayiBicim(v.toplam) } : null; } });
