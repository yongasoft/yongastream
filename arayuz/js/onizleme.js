// yongastream · onizleme.js · Sohbet'te yayın önizlemesi (iş kartı PB, 7; sunucu/baglanti-onizleme.js, onizleme.html)
"use strict";
// Sohbet'in araç satırında "Yayını izle": açılınca bağlı platformların yayını, platformun resmî gömülü oynatıcısıyla, sohbetin üstünde.
// Platformu adıyla bilmez: liste sunucudan ("onizleme" mesajı) yayını açık platform başına { kaynak, oynatici, izle } gelir; simge ve ad
// bağlantı parçasından (BG). Oynatıcı adresini sunucudaki parça kurar (kullanıcıdan alınmaz); bu cihazda açılmayan platformda (adres boş)
// sadece "Uygulamada aç". "Tekini oynat" (varsayılan; üstte platform seçimi) / "Hepsini oynat" (önce ısınma, pil ve veri uyarısı).
// Oynatıcı onizleme.html'in içine konur: o sayfanın başlıkları sadece parçaların tanıttığı oynatıcı kökenlerine çerçeve izni verir ve
// oynatıcının istediği Referer'ı (sadece köken) gönderir; bu sayfanın (index.html) başlıkları değişmez. Oynatıcı sessiz başlar.
// Durma: kapatınca, bölümden çıkınca, Sohbet ayrı pencereye alınınca ya da uygulama arka plana geçince oynatıcılar tamamen kaldırılır.
// Sohbet'in kuralları aynen geçer (sunucu aynı alıcılara gönderir: bilgisayar ya da şifreli, kilitsiz, "Bu cihaz ne göstersin"de açık).
var OZ = { liste: [], acik: false, kip: "tek", secili: "", kap: null, dugme: null };
var OZ_ADRES = /^https:\/\/[A-Za-z0-9.-]+\/[^\s"'<>\\`]*$/;

function yayinIzleGecerli(x) {
  return !!x && typeof x.kaynak === "string" && (x.oynatici === "" || OZ_ADRES.test(x.oynatici)) && (x.izle === "" || OZ_ADRES.test(x.izle));
}
// Oynatıcı: önizleme sayfası yüklenince içine resmî oynatıcı konur (aynı köken; o sayfada betik yok)
function yayinIzleOynatici(adres) {
  var kutu = el("div", { sinif: "oz-oynatici" });
  var f = el("iframe", { src: "onizleme.html", title: T("a.onizleme.izle"), allow: "autoplay; fullscreen" });
  f.allowFullscreen = true;
  f.addEventListener("load", function () {
    var d = f.contentDocument; // önizleme sayfası değilse (boş ilk belge) ya da oynatıcı zaten konduysa bir şey yapılmaz
    if (!d || !d.body || !/\/onizleme\.html$/.test(d.location.pathname) || d.body.querySelector("iframe")) return;
    var o = d.createElement("iframe");
    o.src = adres; o.allow = "autoplay; fullscreen"; o.allowFullscreen = true; o.referrerPolicy = "strict-origin-when-cross-origin";
    // Kısıtlı çerçeve (KU 2): oynatıcının içindeki içerik (reklam dahil) programın sayfasını başka yere götüremez, pencere ya da tarayıcı
    // açtıramaz, dosya indirtemez. Platformda açmak için üstteki "Uygulamada aç" var.
    o.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
    d.body.appendChild(o);
  });
  kutu.appendChild(f);
  return kutu;
}
function yayinIzleUygulamadaAc(adres) { if (OZ_ADRES.test(adres)) window.open(adres, "_blank", "noopener,noreferrer"); }
function yayinIzleKart(x) {
  var p = sohbetParca(x.kaynak), ad = p ? p.ad : "", simge = p ? p.simge : "site";
  if (!x.oynatici) return Parca.bos({ simge: simge, baslik: ad + " · " + T("a.onizleme.oynatilamiyor"),
    dugme: x.izle ? { yazi: T("a.onizleme.uygulamadaAc"), tikla: function () { yayinIzleUygulamadaAc(x.izle); } } : undefined });
  var kart = el("div", { sinif: "oz-kart" });
  var ust = el("div", { sinif: "oz-ust" }, [el("span", { sinif: "oz-ad", metin: ad })]);
  if (x.izle) ust.appendChild(Parca.dugme({ yazi: T("a.onizleme.uygulamadaAc"), simge: "disaAktar", tur: "duz", tikla: function () { yayinIzleUygulamadaAc(x.izle); } }));
  kart.appendChild(ust); kart.appendChild(yayinIzleOynatici(x.oynatici));
  return kart;
}
function yayinIzleCiz() {
  var k = OZ.kap; if (!k) return;
  k.textContent = "";
  k.classList.toggle("gizli", !OZ.acik);
  if (OZ.dugme) OZ.dugme.guncelle();
  if (!OZ.acik) return;
  var l = OZ.liste;
  if (!l.length) { k.appendChild(Parca.bos({ simge: "canli", baslik: T("a.onizleme.yayinYok") })); return; }
  if (!l.some(function (x) { return x.kaynak === OZ.secili; })) OZ.secili = l[0].kaynak;
  if (l.length > 1) {
    var arac = el("div", { sinif: "oz-arac" });
    arac.appendChild(Parca.secim({ etiket: T("a.onizleme.izle"), deger: OZ.kip, secenekler: [["tek", T("a.onizleme.tekini")], ["hepsi", T("a.onizleme.hepsini")]],
      degisince: function (d) {
        if (d === "tek") { OZ.kip = "tek"; return yayinIzleCiz(); }
        Parca.onay({ baslik: T("a.onizleme.hepsini"), mesaj: T("a.onizleme.hepsiniUyari"), evet: T("a.onizleme.hepsini"), tehlikeli: false,
          evetIslev: function () { OZ.kip = "hepsi"; yayinIzleCiz(); }, hayirIslev: function () { if (OZ.kip === "tek") yayinIzleCiz(); } }); // vazgeçince seçim "Tekini"ne döner
      } }));
    if (OZ.kip === "tek") arac.appendChild(Parca.secim({ etiket: T("h.genel.platformlar"), deger: OZ.secili,
      secenekler: l.map(function (x) { var p = sohbetParca(x.kaynak); return [x.kaynak, p ? p.ad : x.kaynak]; }),
      degisince: function (d) { OZ.secili = d; yayinIzleCiz(); } }));
    k.appendChild(arac);
  }
  (OZ.kip === "hepsi" ? l : l.filter(function (x) { return x.kaynak === OZ.secili; })).forEach(function (x) { k.appendChild(yayinIzleKart(x)); });
}
function yayinIzleKapat() { if (!OZ.acik) return; OZ.acik = false; yayinIzleCiz(); }
function yayinIzleAcKapa() {
  OZ.acik = !OZ.acik;
  if (OZ.acik && baglanti.gonder) baglanti.gonder({ tip: "onizlemeIste" });
  yayinIzleCiz();
}
// sohbet.js bölümü kurunca çağırır: araç satırına düğme, araç satırının altına önizleme alanı
function yayinIzleEkle(kap, arac, once) {
  if (OZ.kap) return;
  var d = Parca.dugme({ yazi: T("a.onizleme.izle"), simge: "oynat", tur: "duz", sinif: "oz-ac", tikla: yayinIzleAcKapa });
  d.guncelle = function () {
    var y = T(OZ.acik ? "a.onizleme.kapat" : "a.onizleme.izle"), s = d.querySelector(".dugme-yazi");
    if (s) s.textContent = y;
    d.setAttribute("aria-pressed", OZ.acik ? "true" : "false");
  };
  OZ.dugme = d; arac.insertBefore(d, once || null);
  OZ.kap = el("div", { sinif: "sohbet-onizleme gizli" });
  kap.insertBefore(OZ.kap, arac.nextSibling);
  // Bölüm gizlenince ya da Sohbet ayrı pencereye alınınca oynatıcılar durur (kaldırılır)
  new MutationObserver(function () { if (kap.classList.contains("gizli") || kap.classList.contains("sohbet-ayrik")) yayinIzleKapat(); })
    .observe(kap, { attributes: true, attributeFilter: ["class"] });
  d.guncelle();
}
document.addEventListener("visibilitychange", function () { if (document.hidden) yayinIzleKapat(); });
baglanti.on("onizleme", function (m) {
  OZ.liste = m && Array.isArray(m.liste) ? m.liste.filter(yayinIzleGecerli) : [];
  if (OZ.acik) yayinIzleCiz();
});
// Sohbet hakkı kapanınca (rol, "Bu cihaz ne göstersin", kilit) liste silinir, önizleme kapanır (sohbet.js sohbetHakDenetle ile aynı kural)
function yayinIzleHakDenetle() {
  if (rolBolumIzinli("sohbet") && (!sohbetVar() || bolumGorunur("sohbet"))) return;
  OZ.liste = []; yayinIzleKapat();
}
baglanti.on("ayarlar", function () { setTimeout(yayinIzleHakDenetle, 0); });
baglanti.on("kimlik", function () { setTimeout(yayinIzleHakDenetle, 0); });
