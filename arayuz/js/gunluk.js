// yongastream · arayuz/js/gunluk.js · Ayarlar → Hata Ayıklama'nın sürekli günlük yüzü (HG 2. parça)
// Bilgisayarda ve Sahip cihazda liste bilgisayardaki sürekli günlükten gelir (gunlukOku; sunucu/hata-gunlugu.js): ne zaman, nerede,
// kısa söz; ek ve "az önce ne oldu" izi bir adım geride (Parca.ayrinti). Günlüğün kaç gün tutulacağı sadece bilgisayarda seçilir
// (gunlukAyar, 1–30). Normal cihaz günlüğü okuyamaz: ekran bu cihazın kendi bellekteki kaydını gösterir (kayit.js KAYIT).
var GUNLUK = { satirlar: null, gun: 7, istek: 0 };
var GUNLUK_SURELER = [1, 3, 7, 14, 30];

function gunlukIste() {
  if (!baglanti.kimlik || !baglanti.kimlik.tanim) { GUNLUK.satirlar = null; return; }
  GUNLUK.istek = Date.now();
  baglanti.gonder({ tip: "gunlukOku", istek: GUNLUK.istek, n: 500 });
}
baglanti.on("gunluk", function (m) {
  if (!GUNLUK.istek || m.istek !== GUNLUK.istek) return;
  GUNLUK.istek = 0;
  GUNLUK.satirlar = m.ok ? (m.satirlar || []) : null;
  if (m.ok) GUNLUK.gun = m.gun;
  if (aktifBolum === "hata") hataCiz();
});
baglanti.on("gunlukAyar", function (m) {
  if (!m.ok) return toast(m.hata || T("a.ayarlar.kopuk"));
  GUNLUK.gun = m.gun; kaydedildi(T("a.gunluk.sureKaydedildi", { gun: m.gun }));
});

// "zaman [tur] [taraf] mesaj – ek ¦ iz: a › b" (sunucu/kayit.js)
function gunlukSatiriCoz(s) {
  var m = /^(\S+) \[(\w+)\] \[([^\]]*)\] (.*)$/.exec(s); if (!m) return null;
  var govde = m[4], iz = "", ek = "", i = govde.indexOf(" ¦ iz: ");
  if (i >= 0) { iz = govde.slice(i + 7); govde = govde.slice(0, i); }
  i = govde.indexOf(" – ");
  if (i >= 0) { ek = govde.slice(i + 3); govde = govde.slice(0, i); }
  var t = new Date(m[1]);
  return { t: isNaN(t) ? null : t, tur: m[2], taraf: m[3], mesaj: govde, ek: ek, iz: iz };
}
function gunlukNerede(taraf) {
  var t = String(taraf || "");
  return T(/^arayuz-cihaz/.test(t) ? "a.gunluk.nerede.telefon" : /^arayuz/.test(t) ? "a.gunluk.nerede.ekran" : /^(masaustu|ana)$/.test(t) ? "a.gunluk.nerede.pencere" : "a.gunluk.nerede.program");
}
function gunlukZaman(t) {
  if (!t) return "";
  var bugun = new Date().toDateString() === t.toDateString();
  return bugun ? t.toTimeString().slice(0, 5) : t.toLocaleDateString(Dil.aktif(), { day: "numeric", month: "short" }) + " " + t.toTimeString().slice(0, 5);
}
// hataCiz (ayarlar.js) çağırır: günlük varsa listeyi çizer ve true döner; yoksa false (bellekteki kayıt çizilir)
function gunlukListesiCiz(k) {
  gunlukSureCiz();
  if (!GUNLUK.satirlar) return false;
  var l = GUNLUK.satirlar.map(gunlukSatiriCoz).filter(function (x) { return x && x.tur !== "adim"; }).reverse();
  $("istHata").textContent = l.filter(function (x) { return x.tur === "hata"; }).length;
  l = l.filter(function (x) { return kayitFiltre === "hepsi" || x.tur === "hata"; });
  // Art arda aynı kayıt (HG 3. düzeltme 5): tek satır, en yenisinin zamanı, tekrar sayısıyla
  l = l.reduce(function (a, x) {
    var s = a[a.length - 1];
    if (s && s.tur === x.tur && s.taraf === x.taraf && s.mesaj === x.mesaj) s.sayi++; else a.push(Object.assign({ sayi: 1 }, x));
    return a;
  }, []);
  if (!l.length) k.appendChild(el("div", {}, [el("time", { metin: "" }), el("span", { metin: T("a.ayarlar.henuzKayitYok") }), el("em", { metin: "" })]));
  l.forEach(function (x) {
    var ayr = (x.ek || x.iz) ? Parca.ayrinti({ icerik: [x.ek ? el("p", { metin: x.ek }) : null, x.iz ? el("p", { metin: T("a.gunluk.oncesi") + " " + x.iz }) : null] }) : null;
    k.appendChild(el("div", { sinif: x.tur }, [el("time", { metin: gunlukZaman(x.t) }),
      el("span", {}, [x.mesaj, x.sayi > 1 ? el("small", { sinif: "tekrar", metin: T("a.bildirim.tekrar", { sayi: x.sayi }) }) : null, ayr ? ayr.kutu : null]), el("em", {}, [gunlukNerede(x.taraf), ayr ? ayr.dugme : null])]));
  });
  return true;
}
// Günlüğün süresi: sadece bilgisayarda
function gunlukSureCiz() {
  var y = $("gunlukSure"); if (!y) return;
  y.textContent = "";
  if (!pcPencere() || !GUNLUK.satirlar) return;
  var secenekler = GUNLUK_SURELER.concat(GUNLUK_SURELER.indexOf(GUNLUK.gun) < 0 ? [GUNLUK.gun] : []).sort(function (a, b) { return a - b; })
    .map(function (g) { return [String(g), T("a.gunluk.gun", { gun: g })]; });
  y.appendChild(Parca.alan({ etiket: T("a.gunluk.sure"), deger: String(GUNLUK.gun), secenekler: secenekler,
    degisince: function (v) { baglanti.gonder({ tip: "gunlukAyar", gun: Number(v) }); } }));
}
// Bölüm açılınca ve bağlanınca günlük yeniden istenir
baglanti.on("kimlik", function () { if (aktifBolum === "hata") gunlukIste(); });

// "Bir şey ters gitti" (HG 2. parça): telefonda Hata Ayıklama'nın başında düğme (bilgisayarda pencere çubuğunda simge + Ctrl+Shift+H).
// Bilgisayarın kendi penceresinde aynı yerde "Ekran görüntüsü al" + "Klasörü aç" (Z7 E; ekranGoruntusuDugmeleri).
function tersGittiCiz() {
  var y = $("tersGittiYer"); if (!y) return;
  y.textContent = ""; y.hidden = pcPencere() && !ekranGoruntusuVar();
  if (pcPencere()) { if (ekranGoruntusuVar()) ekranGoruntusuDugmeleri(y); return; }
  y.appendChild(Parca.dugme({ yazi: T("a.tersGitti.dugme"), simge: "bocek", sinif: "tam-genis", tikla: function () { if (window.tersGittiIsaretle) window.tersGittiIsaretle(); } }));
}
baglanti.on("kimlik", tersGittiCiz);

// Ekran görüntüsü (Z7 E): sadece bilgisayarın kendi penceresinde (masaüstü köprüsü; masaustu/ekran-goruntusu.mjs). Program kendi penceresini
// panoya kopyalar ve sabit klasöre tarih adlı dosya olarak kaydeder; yol sayfaya gelmez, hiçbir yere gönderilmez. Telefonda ve tarayıcıda düğme yok, köprü yok.
// Ctrl+Shift+S her ekranda çalışır (sorunu gördüğün ekranın görüntüsü; düğme Hata Ayıklama'nın kendisini çeker).
function ekranGoruntusuVar() { var M = window.yongaMasaustu; return pcPencere() && !!M && typeof M.ekranGoruntusuAl === "function"; }
function ekranGoruntusuAl() {
  if (!ekranGoruntusuVar()) return;
  window.yongaMasaustu.ekranGoruntusuAl().then(function (s) {
    if (s !== "tamam" && s !== "pano" && s !== "dosya") return toast(T("a.ekranGoruntusu.alinamadi"));
    var o = { lale: true };
    if (s !== "pano") { o.dugmeYazi = T("a.parcalar.klasoruAc"); o.geriAl = ekranKlasoruAc; } // klasöre yazılamadıysa düğme yok
    Parca.bildirim(T(s === "dosya" ? "a.ekranGoruntusu.kaydedildi" : "a.ekranGoruntusu.panoda"), o);
  }, function () { toast(T("a.ekranGoruntusu.alinamadi")); });
}
function ekranKlasoruAc() {
  var M = window.yongaMasaustu; if (!M || typeof M.ekranGoruntusuKlasoru !== "function") return;
  M.ekranGoruntusuKlasoru().then(function (ok) { if (!ok) toast(T("sunucu.kutuphane.acilamadi")); }, function () {});
}
function ekranGoruntusuDugmeleri(y) {
  y.appendChild(Parca.dugme({ yazi: T("a.ekranGoruntusu.al"), simge: "fotograf", sadeceSimge: true, tikla: ekranGoruntusuAl }));
  y.appendChild(Parca.dugme({ yazi: T("a.parcalar.klasoruAc"), simge: "klasor", sadeceSimge: true, tikla: ekranKlasoruAc }));
}
document.addEventListener("keydown", function (e) {
  if (e.ctrlKey && e.shiftKey && !e.altKey && (e.key === "S" || e.key === "s") && ekranGoruntusuVar()) { e.preventDefault(); ekranGoruntusuAl(); }
});
