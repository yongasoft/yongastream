// yongastream · arayuz/js/performans.js · Ayarlar → Hata Ayıklama → "Yayın performansı" (HG 4. parça; sunucu/performans.js)
// Her yayın/kayıt için bilgisayarda tutulan kısa özet. Liste bilgisayarda ve Sahip cihazda görünür (Normal ve Kilitli okuyamaz, satır
// hiç çizilmez). Bir yayına basınca dosyada yazacak olanın aynısı satır satır görünür; "Kaydet" (sadece bilgisayarda) önce uyarıyı
// gösterir, sonra Sorun bildir'in kaydetme yolu (raporKaydet: yeri kullanıcı seçer). Program bu özeti hiçbir yere göndermez.
var PERFORMANS = { liste: null, istek: 0, dosyaIstek: 0, pencere: null };

function performansOkuyabilir() { return !!(baglanti.kimlik && baglanti.kimlik.tanim); }
function performansIste() {
  if (!performansOkuyabilir()) { PERFORMANS.liste = null; return; }
  PERFORMANS.istek = Date.now();
  baglanti.gonder({ tip: "performansIste", istek: PERFORMANS.istek });
}
baglanti.on("performans", function (m) {
  // Cevap (isteğin numarasıyla) ya da yeni özet kaydedilince sunucunun kendiliğinden gönderdiği liste (numarasız)
  if (m.istek && m.istek !== PERFORMANS.istek) return;
  if (m.istek) PERFORMANS.istek = 0;
  PERFORMANS.liste = m.ok ? (m.liste || []) : null;
  if (aktifBolum === "hata") performansCiz();
});
baglanti.on("kimlik", function () { if (aktifBolum === "hata") performansIste(); });

function performansSure(sn) {
  var sa = Math.floor(sn / 3600), dk = Math.floor((sn % 3600) / 60);
  return sa ? T("sunucu.performans.saDk", { sa: sa, dk: dk }) : dk ? T("sunucu.performans.dkSn", { dk: dk, sn: sn % 60 }) : T("sunucu.performans.sn", { sn: sn });
}
function performansTarih(ms) {
  return new Date(ms).toLocaleString(Dil.aktif(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// Hata Ayıklama'daki tek satır (hataCiz çağırır)
function performansCiz() {
  var k = $("performansYer"); if (!k) return;
  k.textContent = ""; k.hidden = !PERFORMANS.liste;
  if (!PERFORMANS.liste) return;
  var l = PERFORMANS.liste;
  k.appendChild(Parca.satir({ simge: "seviye", ad: T("a.performans.baslik"),
    alt: l.length ? T("a.performans.ozet", { sayi: l.length, tarih: performansTarih(l[0].bas) }) : T("a.performans.bos"), tikla: performansListesi }));
}

// Yayınların listesi (en yeni üstte); birine basınca dosyanın içi
function performansListesi() {
  var l = PERFORMANS.liste || [];
  var icerik = l.length ? l.map(function (x) {
    return Parca.satir({ simge: x.tur === "kayit" ? "kayit" : "canli", ad: performansTarih(x.bas),
      alt: T("a.performans.alt", { tur: T("sunucu.performans.tur." + x.tur), sure: performansSure(x.sure) }), tikla: function () { performansDosyaIste(x.id); } });
  }) : [Parca.bos({ simge: "seviye", baslik: T("a.performans.bos") })];
  PERFORMANS.pencere = Parca.pencere({ baslik: T("a.performans.baslik"), icerik: icerik, dugmeler: [{ yazi: T("a.ayarMenusu.kapat") }] });
}
function performansDosyaIste(id) {
  PERFORMANS.dosyaIstek = Date.now();
  if (!baglanti.gonder({ tip: "performansDosya", istek: PERFORMANS.dosyaIstek, id: id })) { PERFORMANS.dosyaIstek = 0; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}
baglanti.on("performansDosya", function (m) {
  if (!PERFORMANS.dosyaIstek || m.istek !== PERFORMANS.dosyaIstek) return;
  PERFORMANS.dosyaIstek = 0;
  if (!m.ok) return toast(m.hata || T("a.ayarlar.raporHazirlanamadi"));
  if (PERFORMANS.pencere && PERFORMANS.pencere.kapat) PERFORMANS.pencere.kapat();
  // Dosyada ne yazacaksa aynısı: her satır etiket + değer (dosyaya girmeyenler Rehber → Yayın performansı'nda)
  var icerik = (m.satirlar || []).map(function (s) { return Parca.satir({ ad: s[0], alt: s[1] }); });
  var dugmeler = [{ yazi: T("a.ayarMenusu.kapat") }];
  if (pcPencere()) dugmeler.push({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", simge: "kaydet", tikla: function () { performansKaydet(m); } });
  Parca.pencere({ baslik: T("a.performans.baslik"), icerik: icerik, dugmeler: dugmeler });
});
// Kaydetmeden önce uyarı sözü (iş kartı HG "Ek fikir"); sonra yeri kullanıcının seçtiği kaydetme penceresi
function performansKaydet(m) {
  Parca.onay({ baslik: T("a.performans.uyariBaslik"), mesaj: T("a.performans.uyari"), evet: T("a.ayarMenusu.kaydet"), tehlikeli: false,
    evetIslev: function () { raporKaydet(m); } });
}
