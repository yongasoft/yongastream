// Tıklama senaryolarının ortak yardımcıları (Düzenleyici → Paneller akışı). Senaryo dosyaları içe aktarır.
const { uyu } = require("./pencere-ortak.cjs");

// Düzenleyici → Paneller'i açar; hazır olunca true
async function panellerAc(k) {
  // Zaten açıksa dokunma (yeniden çizdirmek, pencere boyu değişince çizilmeme hatasını gizlerdi: Z-2)
  await k.js(`(function () { if (aktifBolum === "duzen" && dzBolum === "paneller" && dz.yerlesimEl && dz.yerlesimEl.isConnected) return true; bolumAc("duzen", true); dzBolumAc("paneller"); return true; })()`);
  await uyu(500);
  await k.yardimci();
  // Cihaz yoksa (dz-cihazsiz) taslak çerçevesi de yok: önce bağlanan telefon kendini tanıtmış olmalı
  const d = await k.js(`({ cerceve: !!(dz.yerlesimEl && dz.yerlesimEl.isConnected), palet: document.querySelectorAll(".palet-oge").length, cihaz: V.cihazlar.length, bolum: aktifBolum + "/" + dzBolum })`);
  return d.cerceve && d.palet > 0 ? true : "Düzenleyici → Paneller açılmadı: " + JSON.stringify(d);
}
// Sol menünün başlığına basar (karar 15.12): alt maddeleri başlığın altında açılır, açıksa kapanır; sayfa değişmez.
// Döner: tikla'nın sonucu ("tamam" | "yok" | "ortulu: …").
const basligaBas = (k, baslik) => k.tikla(`$document.querySelector('nav.menu button[data-baslik="${baslik}"]')`);
const baslikAcik = (k, baslik) => k.js(`document.querySelector('nav.menu button[data-baslik="${baslik}"]').getAttribute("aria-expanded") === "true"`);
// Bilgisayarın sol menüsünden açar: başlık kapalıysa basar, altında açılan maddeye basar.
// baslik: MENU_BASLIKLARI id'si ("yayin", "islevler", "kutuphane", "paneller", "ayarlar"); alt: alt maddenin iç kimliği
// (bölüm adı "obs", Düzenleyici bölümü "sayaclar", Ayarlar sekmesi "platform" ya da Kütüphane kartı "ayarSablon"). Açıldıysa true.
async function menudenAc(k, baslik, alt) {
  if (!(await baslikAcik(k, baslik))) {
    const s = await basligaBas(k, baslik);
    if (s !== "tamam") return `menüde "${baslik}" başlığına basılamadı: ${s}`;
    await uyu(200);
  }
  const s2 = await k.tikla(`$document.querySelector('nav.menu .p-menu-grup[data-id="${baslik}"] button[data-alt="${alt}"]')`);
  if (s2 !== "tamam") return `"${baslik}" altında "${alt}" maddesine basılamadı: ${s2}`;
  await uyu(400);
  return true;
}
// Açılan yüzeyin bağlandığı öğeye uzaklığı (KD S1 ek 2; karar 14.12: "yapışık" bir daha olmasın; ad balonu, bildirim penceresi,
// sağ tık menüsü hepsi bunu çağırır): yüzey ile öğe arası motorun aralık jetonu (--a2) kadar olmalı, ne eksik ne fazla, binme yok.
// yuzey, baglanti: sayfada öğe veren ifade (bağlantı: yan banttaysa bandın kendisi). Yan yanaysa yatay, alt altaysa dikey boşluk ölçülür.
// Döner: true ya da KALDI nedeni ("<ad>: …").
async function aralikOlc(k, ad, yuzey, baglanti, jeton = "--a2") {
  const r = await k.js(`(function () { var s = ${yuzey}, b = ${baglanti}; if (!s || !b || !s.getClientRects().length || !b.getClientRects().length) return null;
    var a = s.getBoundingClientRect(), c = b.getBoundingClientRect(), j = Parca.jetonPx("${jeton}");
    return { yat: Math.max(a.left - c.right, c.left - a.right), dik: Math.max(a.top - c.bottom, c.top - a.bottom), j: j }; })()`);
  if (!r) return ad + ": yüzey ya da bağlandığı öğe görünmüyor";
  if (r.yat < -0.5 && r.dik < -0.5) return `${ad}: bağlandığı öğenin üstüne biniyor`;
  const bosluk = r.yat >= -0.5 ? r.yat : r.dik;
  if (Math.abs(bosluk - r.j) > 1) return `${ad}: bağlandığı öğeye ${Math.round(bosluk)} px uzakta, olması gereken ${Math.round(r.j)} px (${jeton})`;
  return true;
}
// Sayfadaki (taslaktaki) düğme sayısı
const dugmeSayisi = (k) => k.js(`Object.keys(dz.yerler || {}).length`);
// Paletteki bir öğenin ortası ve taslak çerçevesinde boş bir yerin ekrandaki noktası. var: "sayfada var" işaretli öğe mi
function hedefler(k, varMi) {
  return k.js(`(function () {
    var hep = [].slice.call(document.querySelectorAll(".palet-oge"));
    var o = hep.filter(function (e) { return __tk.gor(e) && !!e.querySelector(".palet-nokta.iyi") === ${!!varMi}; })[0];
    if (!o) return null;
    o.scrollIntoView({ block: "center" });
    var y = bosYerBul(dz.yerler, Math.min(2, dz.m.sut), 1, dz.m.sut); if (!y) return { dolu: true };
    dz.yerlesimEl.scrollIntoView({ block: "center" });
    var r = dz.yerlesimEl.getBoundingClientRect(), s = dz.olcek, m = dz.m;
    var hx = r.left + (y.x * m.adim + (y.w * m.kare + (y.w - 1) * m.b) / 2) * s, hy = r.top + (y.y * m.adim + m.kare / 2) * s;
    var ro = o.getBoundingClientRect();
    // Dar pencerede palet ile çerçeve aynı ekrana sığmaz (kullanıcı da sürükleyemez): klavyeyle (Enter) eklenir
    var ekranda = function (x, y) { return x > 0 && y > 0 && x < innerWidth && y < innerHeight; };
    var klavye = !ekranda(ro.left + ro.width / 2, ro.top + ro.height / 2) || !ekranda(hx, hy);
    return { ox: ro.left + ro.width / 2, oy: ro.top + ro.height / 2, hx: hx, hy: hy, ad: o.getAttribute("aria-label"), sira: hep.indexOf(o), klavye: klavye };
  })()`);
}
// Paletteki öğeyi taslağa koyar: sürükle-bırak, sığmıyorsa Enter
async function koy(k, h) {
  if (!h.klavye) return k.surukle(h.ox, h.oy, h.hx, h.hy);
  await k.js(`(function () { var o = document.querySelectorAll(".palet-oge")[${h.sira}]; o.scrollIntoView({ block: "center" }); o.focus(); return true; })()`);
  return k.tus("Enter", "Enter", 13);
}
const perdeSayisi = (k) => k.js(`[].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor).length`);
// Taslağı cihazdakine geri döndür (Taslağı geri al → onay): bir sonraki tur temiz başlasın; bu da bir akış denemesi
async function taslakGeriAl(k, yer) {
  const acik = await k.js(`!document.getElementById("dzGeriAl").disabled`);
  if (!acik) return true;
  const s = await k.tikla(`$document.getElementById("dzGeriAl")`);
  if (s !== "tamam") return "Taslağı geri al düğmesine basılamadı: " + s;
  await uyu(250);
  if ((await perdeSayisi(k)) !== 1) return "Taslağı geri al onay penceresi açılmadı";
  const s2 = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`);
  await uyu(300);
  if ((await perdeSayisi(k)) !== 0) return "Taslağı geri al penceresi kapanmadı";
  // Geri alınca taslak cihazdakiyle aynı olmalı ("Kaydedilmemiş değişiklik var" kalkar, düğme sönükleşir)
  if (await k.js(`!document.getElementById("dzGeriAl").disabled`)) return "Taslağı geri al'dan sonra hâlâ kaydedilmemiş değişiklik var (onay düğmesi: " + s2 + ")";
  return true;
}
// İki çerçevenin (Taslak, Cihazda şu an) yeri: Z-2
const kolonYeri = (k) => k.js(`(function () { var l = document.querySelectorAll("#dzSahne .dz-ikili > .dz-kolon"); if (l.length < 2) return null;
  var a = l[0].getBoundingClientRect(), b = l[1].getBoundingClientRect();
  var ic = [].slice.call(l[0].children).map(function (e) { return e.className.split(" ")[0] + ":" + Math.round(e.getBoundingClientRect().height); }).join(",");
  return { yan: Math.abs(a.top - b.top) < 4, dx: Math.round(b.left - a.left), dy: Math.round(b.top - a.top), ic: ic }; })()`);

// Açık cihazda "kaydedilmemiş" sayılan duruşların taslak / kayıtlı farkı (KALDI mesajı için; nedeni gösterir)
const DURUS_FARK = `(function () { var c = dzCihaz(); return cihazDurumlari(c).map(function (dd) { var t = V.taslaklar[duzenAnahtar(c, dd[0])], a = duzenAl(c, dd[0]), y = function (x) { return (JSON.stringify(x) || "yok").slice(0, 160); }; if (!t) return "";
  return Object.keys(Object.assign({}, t, a)).map(function (x) { if (x !== "sayfalar") return y(t[x]) === y(a[x]) ? "" : dd[0] + "." + x + ": " + y(t[x]) + " / " + y(a[x]);
    return Object.keys(Object.assign({}, t.sayfalar, a.sayfalar)).filter(function (p) { return JSON.stringify(t.sayfalar[p]) !== JSON.stringify(a.sayfalar[p]); }).map(function (p) { return dd[0] + ".sayfa " + p + ": " + y(t.sayfalar[p]) + " / " + y(a.sayfalar[p]); }).join("; "); }).filter(Boolean).join("; "); }).filter(Boolean).join(" || "); })()`;

module.exports = { DURUS_FARK, panellerAc, menudenAc, basligaBas, baslikAcik, aralikOlc, dugmeSayisi, hedefler, koy, perdeSayisi, taslakGeriAl, kolonYeri };
