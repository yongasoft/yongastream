// yongastream · arayuz/js/bildirimler.js · Bildirim merkezi (HG 2. parça; karar 9.12). Sadece bilgisayar; telefonda değişiklik yok.
// Sol menünün altında zil (Parca.zil): okunmamış hata/uyarı sayısı rozette. Tıklayınca son bildirimler (Parca.bildirimListesi);
// buradan Hata Ayıklama'ya geçilir. Kısa bildirim zilin yanında (sol altta) belirir, sonra listeye düşer.
// Kaynak: her kısa bildirim (Parca.bildirimDinle) ve hata/uyarı kaydı (kayit.js kayitEkle). Aynı söz kısa arayla iki yoldan gelirse
// tek satır olur, ağır tür kalır. Hata ve uyarı bakılana kadar kalır; olağanlar (kaydedildi, kopyalandı…) bir dakika sonra silinir.
var BILDIRIMLER = [], bildirimZili = null;
var BILDIRIM_AGIRLIK = { bilgi: 0, uyari: 1, hata: 2 }, BILDIRIM_OLAGAN_MS = 60000, BILDIRIM_EN_COK = 50;

function bildirimEkle(tur, metin) {
  metin = String(metin || "").trim().slice(0, 300);
  if (!metin || !BILDIRIM_AGIRLIK.hasOwnProperty(tur)) return;
  var simdi = new Date(), son = BILDIRIMLER[0];
  if (son && simdi - son.zaman < 3000 && (son.metin.indexOf(metin) >= 0 || metin.indexOf(son.metin) >= 0)) {
    if (BILDIRIM_AGIRLIK[tur] > BILDIRIM_AGIRLIK[son.tur]) son.tur = tur;
    if (metin.length < son.metin.length) son.metin = metin; // kullanıcıya giden kısa söz kalır
    son.zaman = simdi; son.yeni = true;
  } else {
    // Aynı söz listede zaten varsa (ör. aynı durum uyarısı) tek satır kalır: en üste gelir, tekrar sayısı artar
    var ayni = BILDIRIMLER.filter(function (b) { return b.metin === metin; })[0];
    if (ayni) {
      BILDIRIMLER.splice(BILDIRIMLER.indexOf(ayni), 1);
      ayni.sayi = (ayni.sayi || 1) + 1; ayni.zaman = simdi; ayni.yeni = true;
      if (BILDIRIM_AGIRLIK[tur] > BILDIRIM_AGIRLIK[ayni.tur]) ayni.tur = tur;
      BILDIRIMLER.unshift(ayni);
    } else BILDIRIMLER.unshift({ tur: tur, metin: metin, zaman: simdi, yeni: true, sayi: 1 });
  }
  if (BILDIRIMLER.length > BILDIRIM_EN_COK) BILDIRIMLER.length = BILDIRIM_EN_COK;
  zilGuncelle();
}
function bildirimSuz() {
  var sinir = Date.now() - BILDIRIM_OLAGAN_MS;
  BILDIRIMLER = BILDIRIMLER.filter(function (b) { return b.tur !== "bilgi" || b.zaman.getTime() >= sinir; });
}
function zilGuncelle() {
  if (!bildirimZili) return;
  bildirimSuz();
  var yeni = BILDIRIMLER.filter(function (b) { return b.yeni && b.tur !== "bilgi"; });
  bildirimZili.sayi(yeni.length, yeni.some(function (b) { return b.tur === "hata"; }));
}
function bildirimListesiAc() {
  if (document.querySelector(".p-bildirim-liste")) return Parca.bildirimListesi({ yer: bildirimZili }); // açıksa zil kapatır (parça aynı yerde kapatır)
  bildirimSuz();
  Parca.bildirimListesi({ baslik: T("a.bildirim.baslik"), ogeler: BILDIRIMLER.slice(), bos: T("a.bildirim.bos"), yer: bildirimZili, cubuk: bildirimZili.closest("nav"),
    dugmeler: [{ yazi: T("a.bildirim.gunluk"), simge: "bocek", tikla: function () { bolumAc("hata"); } }].concat(BILDIRIMLER.length ? [{ yazi: T("h.dzPaneller.temizle"), simge: "cop", tikla: function () { BILDIRIMLER = []; zilGuncelle(); } }] : []) });
  BILDIRIMLER.forEach(function (b) { b.yeni = false; });
  zilGuncelle();
}
// Kısa bildirim zilin yanında: sol menü çubuğunun dışında (--a2 aralık), altı çubuğun altıyla hizalı; yeri ölçüden (pencere boyu değişince yeniden)
function bildirimYeriAyarla() {
  if (!bildirimZili || !bildirimZili.isConnected) return;
  var r = (bildirimZili.closest("nav") || bildirimZili).getBoundingClientRect();
  yerlestir(document.body, { "--bildirim-sol": r.right + Parca.jetonPx("--a2"), "--bildirim-alt": Math.max(0, innerHeight - r.bottom) });
}
function zilKur() {
  if (bildirimZili || !pcPencere()) return;
  var alt = document.querySelector("nav.menu .menu-alt"); if (!alt) return;
  bildirimZili = Parca.zil({ etiket: T("a.bildirim.baslik"), tikla: bildirimListesiAc });
  alt.insertBefore(bildirimZili, alt.firstChild);
  document.body.classList.add("zil-var");
  bildirimYeriAyarla(); zilGuncelle();
  window.addEventListener("resize", bildirimYeriAyarla);
  setInterval(zilGuncelle, 15000); // olağanlar kendiliğinden düşsün
}
Parca.bildirimDinle(function (mesaj, o) { bildirimEkle("bilgi", mesaj); if (bildirimZili) bildirimYeriAyarla(); });
baglanti.on("kimlik", zilKur);
