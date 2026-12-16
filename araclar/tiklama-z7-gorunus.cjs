// Tıklama bekçisinin Z7 görünüş paketi senaryoları (J, N, M; 12.12.2026; tiklama-senaryolar.cjs bunu listesine ekler).
//   Z7J-1 bilgisayar: Ayarlar → Rehber'de arama kutusu ile "Tanıtımı yeniden göster" aynı satırda, üst ve alt kenarları eşit (±1 px);
//          dar ekranda alt alta (üst üste binmez).
//   Z7N-1 bilgisayar (Panel gizli, menüde OBS öğesi; 13.12 not 1 düzeltmesi): düğme öbür menü düğmeleriyle aynı (balon ve simge rengi
//          komşuyla aynı, eski durum karesi yok); sadece simgenin ortasındaki şekil (.s-durum) içi dolu: bağlı yeşil, bağlı değil kırmızı.
//   Z7M-1 bilgisayar / Z7M-1t telefon: onay penceresi (Parca.onay) açılır: Çuvaş şeridi pencerenin ALTINDA (::after, düğmelerin altında,
//          alt kenara yakın), üstte şerit yok; şeridin iki rengi de pencere zemininde seçilir (KARAR 12.12: koyu temada kayboluyordu,
//          karşıtlık ≥ 3, köşebent de); pencere dört köşedeki köşebentle ayrılır (--pencere-ayrim-renk, 4 yay + 8 kol); perde arkayı bulandırır (zayıf
//          cihazda .cam-yok: bulanıklık yok, karartma var). Telefonda alttan açılan sayfada da köşebent. Vazgeç'le kapanır.
//   Z7-13-6 bilgisayar (13.12 not 6): Düzenleyici → Makrolar'da çekmeceler sütun sütun (Parca.sutunlar; 14.12'den beri bölüm .tek-sutun: tek sütun beklenir): aynı sütunda alt alttaki iki
//          çekmece arasında sadece ızgara boşluğu (±2 px); her çekmece açılıp kapanınca da öyle ve hiçbiri sütun değiştirmez.
//   Z7-13-7 bilgisayar (13.12 not 7): Ekranlar'da (a) soldaki ayar kutuları çekmece (kapanır, ekran yeniden çizilince kapalı kalır);
//          (e) önizleme sekmelerle alttaki çubuk arasına sığar (kaydırmasız), oranı 16:9; (b) açılır kutuda tema renginde ok (motor);
//          (c) seçili sekme tema renginde, öbürlerinden ayrı; (d) Sesi dene / Ses yükle simge + isim etiketi, ana eylemler yazılı.
//   Z7-13-12 bilgisayar (13.12 not 12): Ekranlar sekmelerinde resim seçme alanları tek motor parçası (Parca.resimSecici); önizleme ve
//          düğmeler aynı boyda, tek hizada; alttaki yazıya binmiyor.
//   Z7-13-10 bilgisayar / Z7-13-10t telefon (13.12 not 10–11 ve ekleri): bütün temalarda pencere, onay, yan pencere (Kaydet şeritli, uzun),
//          alttan açılan sayfa: köşebent sadece dış dört köşede (kenar bandında, köşe yayını izler), içeride (Kaydet şeridi dahil) yok, binme
//          yok, şerit koldan içeride biter; çarpı içerikle aynı sağ hizada; kendi pencere çubuğunda pencereler çubuğun altında başlar.
//   Z7-13-11b bilgisayar (13.12 not 11b): yükleniyor, büyük yıldız, düğmede süren iş, bağlanıyor şeridi ve "Programlar taranıyor…" aynı
//          bekleme işareti (Parca.bekleIsareti: aynı çizim, aynı dönüş); motor dışında dönen işaret yok.
//   Z7-13-9b bilgisayar (13.12 not 9b): silme simgesi bütün temalarda bütün düğme türlerinde ve Düğme ayarı, Makrolar, Ekranlar'da
//          tehlike renginde (--silme-simge-renk); dolu kırmızı düğmede düğmenin yazı rengi.
//   Z7-13-9a bilgisayar (13.12 not 9a/9c): İşlevler → Programlar → Başlat listesinde her program tek satır (simge, ad, kalem, sil, tutacak); Ekran ve
//          Yerleşim satırda yok, kaleme ya da satıra basınca açılan pencerede; seçim eski kayıt yolundan (baslatKaydet) gider, liste
//          yenilenince pencere açık kalır ve yeni değeri gösterir; üç ekleme düğmesi simge + ipucu, tek sırada, 360–1366 px taşma yok.
//   Z7-13-f2 bilgisayar (13.12-f2): Ayarlar son sekmeyi bellekte hatırlar: başka bölüme gidip menüden dönünce aynı sekme (Sorun giderme
//          dahil); kalıcı kayda (yongastream_bolum) sekme yazılmaz, kayıtta Sorun giderme olsa da açılış Ayarlar'a (Genel) gider.
//   Z7-13-23 bilgisayar (13.12 not 2–3): Düzenleyici → Paneller'de taslağın alt çubuğu sadece düğme sayfaları arasında gezer (aradaki
//          Başlat paneli atlanır); Başlat sayfası seçilince sanal telefon kaybolmaz, programlar telefonun içinde (çerçevenin sınırında).
//   Z7-13-4t telefon (13.12 not 4): Pencereler paneli (Parca.pencerelerPanel, işlevsiz, telefon genişliğinde): boş ekran kapalı dar satır;
//          dolu ekranda programlar yan yana, liste sınırlı boyda (9 programda da) ve Başlat görünen alanda kalır; ekran kartı okla
//          kapanır ve liste yenilenince (guncelle) kapalı kalır.
const { uyu } = require("./pencere-ortak.cjs");
const { DURUS_FARK } = require("./tiklama-yardimci.cjs");

async function z7j1(k) {
  await k.js(`(function () { ayarGrup = "rehber"; bolumAc("ayar", true); return true; })()`); await uyu(500);
  const r = await k.js(`(function () { var g = document.querySelector("#rehberAraYer input"), d = document.getElementById("karsilamaTekrar");
    if (!g || !d || d.offsetParent === null) return null; var a = g.getBoundingClientRect(), b = d.getBoundingClientRect();
    return { gu: a.top, ga: a.bottom, du: b.top, da: b.bottom }; })()`);
  if (!r) return "Rehber arama kutusu ya da Tanıtımı yeniden göster düğmesi yok";
  if (r.du >= r.ga - 1) return true; // dar ekranda bilerek alt alta (temel.css): üst üste binmiyor
  if (Math.abs(r.gu - r.du) > 1 || Math.abs(r.ga - r.da) > 1) return `arama kutusu ile düğme kayık: kutu ${r.gu}–${r.ga}, düğme ${r.du}–${r.da}`;
  return true;
}

// OBS durumunu taşıyan menü öğesi: bilgisayarda Panel gizliyken Yayın başlığı (KD S1), yoksa OBS öğesi
const OBS_OGE = `(document.body.classList.contains("pc-panel-gizli") ? 'nav.menu button[data-baslik="yayin"]' : 'nav.menu button[data-bolum="obs"]')`;
// Durumsuz komşu: bilgisayarda İşlevler başlığı, yoksa Mikser öğesi (KD S1)
const KOMSU = `(document.body.classList.contains("uzak") ? 'nav.menu button[data-bolum="mikser"]' : 'nav.menu button[data-baslik="islevler"]')`;
const KOMSU_AC = `if (document.body.classList.contains("uzak")) bolumAc("mikser", true); else { bolumAc("duzen", true); dzBolumAc("makrolar"); menuGruplari.ac(null); }`; // grup kapalı: seçili görünüş başlıkta (YM)
async function z7n1(k) {
  const bagli = await k.js(`(function () { var b = document.querySelector(${OBS_OGE}); return !!b && b.classList.contains("iyi"); })()`);
  if (!bagli) {
    // sahte OBS'e bağlanması birkaç saniye sürebilir
    for (let i = 0; i < 20 && !(await k.js(`!!document.querySelector(${OBS_OGE} + '.p-durum-simge.iyi')`)); i++) await uyu(250);
    if (!(await k.js(`!!document.querySelector(${OBS_OGE} + '.p-durum-simge.iyi')`))) return "sahte OBS'e bağlıyken menüdeki OBS öğesinde durum simgesi (iyi) yok";
  }
  // OBS öğesi ile durumsuz bir komşu öğe (Kütüphane) aynı hâlde karşılaştırılır: balon, simge rengi aynı; sadece .s-durum dolu
  const olc = (sec) => k.js(`(async function () { ${sec ? 'bolumAc("obs", true); if (!document.body.classList.contains("uzak")) menuGruplari.ac(null);' : 'bolumAc("kutuphane", true);'} await new Promise(function (c) { setTimeout(c, 500); });
    var b = document.querySelector(${OBS_OGE}), on = getComputedStyle(b, "::before"), kok = getComputedStyle(b);
    var renk = function (v) { var d = document.createElement("i"); d.style.color = v; document.body.appendChild(d); var c = getComputedStyle(d).color; d.remove(); return c; };
    var sd = b.querySelector("svg .s-durum"), diger = [].filter.call(b.querySelectorAll("svg > *"), function (x) { return x !== sd; });
    return { gorunur: b.offsetParent !== null, zemin: on.backgroundColor, resim: on.backgroundImage, simge: getComputedStyle(b.querySelector("svg")).color,
      dolgu: sd ? getComputedStyle(sd).fill : "yok", cizgi: sd ? getComputedStyle(sd).stroke : "yok", digerDolgu: diger.map(function (x) { return getComputedStyle(x).fill; }),
      yaricap: sd ? parseFloat(getComputedStyle(sd).r) : 0, ic: [].some.call(b.querySelectorAll("svg .s-durum-ic"), function (x) { return getComputedStyle(x).display !== "none"; }), icVar: !!b.querySelector("svg .s-durum-ic"),
      iyi: renk(kok.getPropertyValue("--durum-simge-iyi")), kotu: renk(kok.getPropertyValue("--durum-simge-kotu")) /* açık temada koyu yeşil (KN-4) */ }; })()`);
  const hata = [];
  const bak = (ad, r, beklenen, ref) => {
    if (!r.gorunur) { hata.push(ad + ": OBS öğesi görünmüyor"); return; }
    if (r.dolgu !== r[beklenen]) hata.push(ad + ": simgenin ortasındaki şekil " + (beklenen === "iyi" ? "yeşil" : "kırmızı") + " dolu değil (" + r.dolgu + ")");
    if (r.cizgi !== r[beklenen]) hata.push(ad + ": durum şeklinin kenarı durum renginde değil");
    if (r.digerDolgu.some((f) => f !== "none")) hata.push(ad + ": simgenin öbür şekilleri de dolu");
    // KD S1 ek 5 (karar: "iki tane yerine bir tane BÜYÜK nokta"): iç dalga gizli, ortadaki nokta büyük (dış dalgaya kadar)
    if (!r.icVar || r.ic) hata.push(ad + ": durum noktasının çevresindeki iç dalga görünüyor (tek büyük nokta değil)");
    if (r.yaricap < 4.5) hata.push(ad + ": durum noktası küçük (yarıçap " + r.yaricap + ")");
    if (ref && (r.zemin !== ref.zemin || r.resim !== ref.resim || r.simge !== ref.simge)) hata.push(ad + ": düğme öbür düğmelerden farklı (balon " + r.zemin + " / " + ref.zemin + ", simge " + r.simge + " / " + ref.simge + ")");
  };
  // seçili değil: komşu seçili değilken ölçülür (Düzenleyici açıkken Kütüphane seçili değil)
  let r = await olc(false); bak("bağlı", r, "iyi", null);
  const refSecsiz = await k.js(`(function () { var n = document.querySelector(${KOMSU}); var on = getComputedStyle(n, "::before"); return { zemin: on.backgroundColor, resim: on.backgroundImage, simge: getComputedStyle(n.querySelector("svg")).color }; })()`);
  bak("bağlı (komşuyla)", r, "iyi", refSecsiz);
  r = await olc(true); bak("bağlı seçili", r, "iyi", null);
  const refSecili = await k.js(`(async function () { ${KOMSU_AC} await new Promise(function (c) { setTimeout(c, 500); }); var n = document.querySelector(${KOMSU}); var on = getComputedStyle(n, "::before"); return { zemin: on.backgroundColor, resim: on.backgroundImage, simge: getComputedStyle(n.querySelector("svg")).color }; })()`);
  bak("bağlı seçili (komşuyla)", r, "iyi", refSecili);
  await k.js(`(function () { var b = document.querySelector(${OBS_OGE}); b.classList.remove("iyi"); b.classList.add("kotu"); return true; })()`);
  r = await olc(false); bak("bağlı değil", r, "kotu", refSecsiz);
  await k.js(`(function () { var b = document.querySelector(${OBS_OGE}); b.classList.remove("kotu"); b.classList.add("iyi"); bolumAc("kutuphane", true); return true; })()`);
  return hata.length ? hata.join(" | ") : true;
}

async function z7136(k) {
  const olc = () => k.js(`(async function () { await new Promise(function (c) { setTimeout(c, 400); });
    var kap = document.querySelector('[data-dz-bolum="makrolar"]'); if (!kap || !kap.clientWidth) return null;
    var bosluk = parseFloat(getComputedStyle(kap).columnGap) || 0, kartlar = [].filter.call(kap.children, function (c) { return c.offsetParent !== null; });
    var o = kartlar.map(function (c) { var r = c.getBoundingClientRect(); return { ad: c.querySelector("h2") ? c.querySelector("h2").textContent.trim() : "?", sol: Math.round(r.left), ust: r.top, alt: r.bottom }; });
    return { bosluk: bosluk, o: o, en: innerWidth, tekSutun: kap.classList.contains("tek-sutun") }; })()`);
  const bak = (r, ad, hata, sutunlar) => {
    if (!r) { hata.push(ad + ": Makrolar bölümü açılmadı"); return; }
    const gruplar = {};
    r.o.forEach((x) => { (gruplar[x.sol] = gruplar[x.sol] || []).push(x); });
    Object.values(gruplar).forEach((g) => { g.sort((a, b) => a.ust - b.ust); for (let i = 1; i < g.length; i++) { const ara = g[i].ust - g[i - 1].alt; if (Math.abs(ara - r.bosluk) > 2) hata.push(`${ad}: "${g[i - 1].ad}" ile "${g[i].ad}" arası ${Math.round(ara)} px (beklenen ${r.bosluk})`); } });
    if (sutunlar) r.o.forEach((x) => { if (sutunlar[x.ad] !== undefined && sutunlar[x.ad] !== x.sol) hata.push(`${ad}: "${x.ad}" sütun değiştirdi`); });
  };
  await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("makrolar"); return true; })()`);
  const hata = [];
  const ilk = await olc(); bak(ilk, "ilk açılış", hata, null);
  if (!ilk) return hata.join(" | ");
  // Arayüz düzeltme #1 ve KD S6a-1 (14.12): tek/iki kartlı Düzenleyici bölümleri bilerek ortalı tek sütun (.tek-sutun); öbürleri geniş ekranda en az iki sütun
  const sutunSayisi = new Set(ilk.o.map((x) => x.sol)).size;
  if (ilk.tekSutun && sutunSayisi !== 1) return `tek sütunlu bölümde çekmeceler ${sutunSayisi} sütuna dağılmış`;
  if (!ilk.tekSutun && ilk.en >= 1200 && sutunSayisi < 2) return "1366 px'te çekmeceler tek sütunda (en az iki sütun bekleniyordu)";
  const sutun = {}; ilk.o.forEach((x) => { sutun[x.ad] = x.sol; });
  for (let i = 0; i < ilk.o.length; i++) {
    for (const tur of ["kapat", "aç"]) {
      await k.js(`(function () { var c = [].filter.call(document.querySelector('[data-dz-bolum="makrolar"]').children, function (c) { return c.offsetParent !== null; })[${i}];
        var b = c && c.querySelector(".p-katla"); if (b) b.click(); return true; })()`);
      bak(await olc(), `"${ilk.o[i].ad}" ${tur}`, hata, sutun);
    }
  }
  return hata.length ? hata.join(" | ") : true;
}

async function z7137(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    bolumAc("ekran", true); ekranAc(taslak.liste[0].id); await bekle(600);
    var renk = function (v) { var d = document.createElement("i"); d.style.color = v; document.body.appendChild(d); var c = getComputedStyle(d).color; d.remove(); return c; };
    var s = { en: innerWidth };
    var g = document.querySelector("#bolum-ekran > .ekran-izgara"), kutu = document.getElementById("onizlemeKutu"), gr = g.getBoundingClientRect(), kr = kutu.getBoundingClientRect();
    s.onizleme = { ust: kr.top, alt: kr.bottom, en: kr.width, boy: kr.height, gUst: gr.top, gAlt: gr.bottom };
    g.scrollTop = g.scrollHeight; await bekle(300); var kr2 = kutu.getBoundingClientRect(); s.kaydirinca = { ust: kr2.top, alt: kr2.bottom }; g.scrollTop = 0;
    var kartlar = [].filter.call(document.querySelectorAll("#ekranForm > .kart"), function (c) { return c.querySelector(":scope > h2"); });
    s.kartSayisi = kartlar.length; s.oksuz = kartlar.filter(function (c) { return !c.querySelector(":scope > h2 .p-katla"); }).length;
    var ok = kartlar[0] && kartlar[0].querySelector(".p-katla"); if (ok) ok.click(); await bekle(200);
    s.kapandi = !!kartlar[0] && kartlar[0].classList.contains("katli");
    ekranAc(taslak.liste[0].id); await bekle(300);
    var yeni = document.querySelector("#ekranForm > .kart"); s.kapaliKaldi = !!yeni && yeni.classList.contains("katli");
    var ok2 = yeni && yeni.querySelector(".p-katla"); if (ok2) ok2.click(); await bekle(200); s.acildi = !!yeni && !yeni.classList.contains("katli");
    var sec = document.querySelector("#ekranForm select"); s.secim = sec ? { gorunus: getComputedStyle(sec).appearance, resim: getComputedStyle(sec).backgroundImage, okRenk: renk(getComputedStyle(sec).getPropertyValue("--acilir-ok-renk")), vurgu: renk(getComputedStyle(sec).getPropertyValue("--vurgu-metin")) } : null;
    var sk = document.querySelector("#ekranSecici button.secili"), sd = document.querySelector("#ekranSecici button:not(.secili)");
    s.sekme = sk && sd ? { seciliYazi: getComputedStyle(sk).color, seciliZemin: getComputedStyle(sk).backgroundImage + getComputedStyle(sk).backgroundColor, digerZemin: getComputedStyle(sd).backgroundImage + getComputedStyle(sd).backgroundColor,
      beklenenYazi: renk(getComputedStyle(sk).getPropertyValue("--sekme-secili-yazi")) } : null;
    var dugme = function (ad) { return [].find.call(document.querySelectorAll("#bolum-ekran .dugme"), function (b) { return (b.getAttribute("data-ipucu") || b.textContent).trim() === ad; }); };
    s.yardimci = [T("a.ekranlar.sesiDene"), T("a.ekranlar.sesYukle")].map(function (ad) { var b = dugme(ad); return { ad: ad, var: !!b, simge: !!b && b.classList.contains("simge-d"), okunur: !!b && !!(b.getAttribute("aria-label") || (b.querySelector("input") && b.querySelector("input").getAttribute("aria-label"))) }; });
    s.yazili = ["ekranKaydet", "ekranYeni"].map(function (id) { var b = document.getElementById(id); return { id: id, yazi: !!b && !b.classList.contains("simge-d") && !!b.textContent.trim() }; });
    return s; })()`);
  const hata = [];
  if (r.en >= 761) {
    const o = r.onizleme;
    if (o.ust < o.gUst - 1 || o.alt > o.gAlt + 1) hata.push(`önizleme görünen alana sığmıyor (önizleme ${Math.round(o.ust)}–${Math.round(o.alt)}, alan ${Math.round(o.gUst)}–${Math.round(o.gAlt)})`);
    if (Math.abs(o.en / o.boy - 16 / 9) > 0.02) hata.push("önizleme oranı 16:9 değil (" + (o.en / o.boy).toFixed(3) + ")");
    if (Math.abs(r.kaydirinca.ust - o.ust) > 1) hata.push("sol sütun kayınca önizleme de kayıyor");
  }
  if (!r.kartSayisi) hata.push("Ekranlar'da ayar kutusu yok");
  if (r.oksuz) hata.push(r.oksuz + " ayar kutusunda çekmece oku yok");
  if (!r.kapandi) hata.push("ayar kutusu okla kapanmadı");
  if (!r.kapaliKaldi) hata.push("ekran yeniden çizilince kapalı kutu açıldı (hatırlanmadı)");
  if (!r.acildi) hata.push("kapalı kutu okla açılmadı");
  if (!r.secim) hata.push("Ekranlar'da açılır kutu yok");
  else {
    if (r.secim.gorunus !== "none") hata.push("açılır kutu sistemin okunu kullanıyor");
    if (!/linear-gradient/.test(r.secim.resim)) hata.push("açılır kutuda motorun oku yok");
    if (r.secim.okRenk !== r.secim.vurgu) hata.push("açılır kutu oku tema renginde değil");
  }
  if (!r.sekme) hata.push("ekran sekmeleri bulunamadı");
  else {
    if (r.sekme.seciliYazi !== r.sekme.beklenenYazi) hata.push("seçili sekme yazısı tema renginde değil (" + r.sekme.seciliYazi + ")");
    if (r.sekme.seciliZemin === r.sekme.digerZemin) hata.push("seçili sekme öbürlerinden ayrılmıyor");
  }
  r.yardimci.forEach((y) => { if (!y.var) hata.push(`"${y.ad}" düğmesi yok`); else { if (!y.simge) hata.push(`"${y.ad}" simgeye inmemiş`); if (!y.okunur) hata.push(`"${y.ad}" ekran okuyucu adı yok`); } });
  r.yazili.forEach((y) => { if (!y.yazi) hata.push(`${y.id} yazılı değil (ana eylem yazılı kalmalı)`); });
  return hata.length ? hata.join(" | ") : true;
}

async function z71323(k) {
  { const a = await require("./tiklama-senaryolar.cjs").panellerAc(k); if (a !== true) return a; }
  const hata = [];
  const kur = await k.js(`(function () {
    ["tkA", "tkHazir", "tkB"].forEach(function (id) { if (!V.sayfalar.some(function (x) { return x.id === id; })) V.sayfalar.push(id === "tkHazir" ? { id: id, ad: id, tur: "baslat", dugmeler: [] } : { id: id, ad: id, dugmeler: [] }); });
    // aradaki hazır panel ikisinin arasında dursun (başka bir Başlat sayfası varsa o da atlanmalı)
    var sira = ["tkA", "tkHazir", "tkB"].map(function (id) { return V.sayfalar.filter(function (x) { return x.id === id; })[0]; });
    V.sayfalar = V.sayfalar.filter(function (x) { return sira.indexOf(x) < 0; }).concat(sira);
    dz.sayfaId = "tkA"; dz.secili = null; dzCiz(); return cihazSayfaListesi(dzCihaz()).length; })()`);
  if (!kur) {
    const s1 = await k.tikla(`$document.querySelector("#dzSahne .sahte-cubuk.tiklanir .p-ac-sag")`);
    if (s1 !== "tamam") hata.push("taslak çubuğunun sağ parçasına basılamadı: " + s1);
    await uyu(300);
    const id = await k.js(`dz.sayfaId`);
    if (id !== "tkB") hata.push("sağ parça hazır paneli atlamadı (geçilen: " + id + ", beklenen tkB)");
  }
  const r = await k.js(`(async function () {
    // Önizleme çizilirken sunucudan liste ister (pnIste); kopya ortamın kendi Başlat listesi (1 program) gelip bu 7'lik listenin üstüne yazmasın
    var eskiG = baglanti.gonder; baglanti.gonder = function (m) { return m && m.tip === "widgetIste" ? true : eskiG.apply(this, arguments); };
    WIDGET_VERI.pencereler = { monitorler: [{ no: 1, ad: "1" }], programlar: [], baslat: [1, 2, 3, 4, 5, 6, 7].map(function (i) { return { id: "tk" + i, ad: "Program " + i, tur: "program" }; }) };
    try { dz.sayfaId = "tkHazir"; dzCiz(); await new Promise(function (c) { setTimeout(c, 400); }); } finally { baglanti.gonder = eskiG; }
    var cer = document.querySelector("#dzSahne .cihaz-kasa .cerceve"), ogeler = document.querySelectorAll("#dzSahne .dz-hazir-panel .p-panel-oge");
    if (!cer) return { cerceve: false };
    var cr = cer.getBoundingClientRect(), disarida = [].filter.call(ogeler, function (o) { var b = o.getBoundingClientRect(); return b.left < cr.left - 1 || b.right > cr.right + 1 || b.top < cr.top - 1 || b.bottom > cr.bottom + 1; }).length;
    var soller = {}; [].forEach.call(ogeler, function (o) { soller[Math.round(o.getBoundingClientRect().left)] = 1; });
    return { cerceve: true, oge: ogeler.length, disarida: disarida, sutun: Object.keys(soller).length }; })()`);
  if (!r.cerceve) hata.push("Başlat sayfasında sanal telefon yok");
  else {
    if (r.oge !== 7) hata.push("Başlat önizlemesinde " + r.oge + " program (beklenen 7)");
    if (r.disarida) hata.push(r.disarida + " program telefonun dışında");
    if (r.sutun < 2) hata.push("programlar tek sütuna dizilmiş");
  }
  await k.js(`(function () { V.sayfalar = V.sayfalar.filter(function (x) { return ["tkA", "tkHazir", "tkB"].indexOf(x.id) < 0; }); dz.sayfaId = V.sayfalar[0].id; delete WIDGET_VERI.pencereler; dzCiz(); return true; })()`);
  return hata.length ? hata.join(" | ") : true;
}

async function z7134t(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var veri = function () { return { ekranlar: [{ id: 1, no: 1, ad: "E1", programlar: [] }, { id: 2, no: 2, ad: "E2", programlar: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return { id: "p" + i, ad: "P" + i }; }) }],
      baslat: [1, 2, 3].map(function (i) { return { id: "b" + i, ad: "B" + i, simge: "oynat" }; }) }; };
    var kap = document.createElement("div"); kap.className = "izgara pencereler-izgara"; document.querySelector("main").appendChild(kap);
    var panel = pnPanel(veri(), true, "pencereler"); kap.appendChild(panel); await bekle(300);
    var kartlar = panel.querySelectorAll(".p-pn-ekran"), bos = kartlar[0], dolu = kartlar[1], liste = dolu.querySelector(".p-pn-liste");
    var soller = {}; [].forEach.call(dolu.querySelectorAll(".p-panel-oge"), function (o) { soller[Math.round(o.getBoundingClientRect().left)] = 1; });
    var s = { en: innerWidth, bosKatli: bos.classList.contains("katli"), bosBoy: bos.getBoundingClientRect().height, doluBoy: dolu.getBoundingClientRect().height,
      yanyana: Object.keys(soller).length, listeBoy: liste.clientHeight, listeIc: liste.scrollHeight, sinir: parseFloat(getComputedStyle(liste).maxHeight),
      baslatAlt: panel.querySelector(".p-pn-baslat").getBoundingClientRect().bottom - panel.getBoundingClientRect().top, ekranBoy: innerHeight,
      sayi: (dolu.querySelector(".p-pn-sayi") || {}).textContent };
    var ok = dolu.querySelector(".p-katla"); if (ok) ok.click(); await bekle(100);
    panel.guncelle(veri()); await bekle(100);
    s.kapaliKaldi = panel.querySelectorAll(".p-pn-ekran")[1].classList.contains("katli");
    kap.remove(); return s; })()`);
  const hata = [];
  if (!r.bosKatli) hata.push("programı olmayan ekran kapalı (dar satır) değil");
  if (!(r.bosBoy < r.doluBoy / 2)) hata.push(`boş ekran dar değil (${Math.round(r.bosBoy)} px)`);
  if (r.yanyana < 2) hata.push("programlar ekran kartında yan yana dizilmiyor");
  if (r.listeBoy > r.sinir + 1) hata.push("program listesi sınırlı boyu aşıyor");
  if (!(r.listeIc > r.listeBoy)) hata.push("9 programda liste kendi içinde kaymıyor (sınır yok)");
  if (r.baslatAlt > r.ekranBoy) hata.push(`Başlat ekranın dışına itildi (alt kenar ${Math.round(r.baslatAlt)} px, ekran ${r.ekranBoy})`);
  if (r.sayi !== "9") hata.push("ekran başlığında program sayısı yok");
  if (!r.kapaliKaldi) hata.push("kapatılan ekran liste yenilenince açıldı");
  return hata.length ? hata.join(" | ") : true;
}

// Z7-13-12 (13.12 not 12): Ekranlar sekmelerindeki bütün resim seçme alanları tek motor parçası (Parca.resimSecici): önizleme ve
// düğmeler aynı boyda ve tek hizada (±1 px), alttaki yazı sıranın altında (binmez); eski elle kurulmuş alan (.resim-sec, .sayim-resim-sec) yok
async function z71312(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    bolumAc("ekran", true); await bekle(400);
    var sekmeler = [].slice.call(document.querySelectorAll("#ekranSecici button")).filter(function (b) { return b.offsetParent !== null && !b.classList.contains("simge-d") && !/ekranYeni/.test(b.id); });
    var hata = [], sayi = 0;
    for (var i = 0; i < sekmeler.length; i++) {
      var ad = sekmeler[i].textContent.trim(); sekmeler[i].click(); await bekle(400);
      [].forEach.call(document.querySelectorAll("#ekranForm .kart.katli > h2 .p-katla"), function (o) { o.click(); }); await bekle(150);
      if (document.querySelector("#ekranForm .resim-sec, #ekranForm .sayim-resim-sec")) hata.push(ad + ": elle kurulmuş resim seçme alanı var");
      [].forEach.call(document.querySelectorAll("#ekranForm .p-resim-sec"), function (sira) {
        if (sira.offsetParent === null) return; sayi++;
        var ogeler = [].filter.call(sira.querySelectorAll(".p-resim-on, .dugme"), function (x) { return x.offsetParent !== null; }).map(function (x) { return x.getBoundingClientRect(); });
        var boy = ogeler.map(function (b) { return b.height; }), ust = ogeler.map(function (b) { return b.top; });
        if (Math.max.apply(null, boy) - Math.min.apply(null, boy) > 1) hata.push(ad + ": kutu boyları farklı (" + boy.map(Math.round).join("/") + ")");
        if (Math.max.apply(null, ust) - Math.min.apply(null, ust) > 1) hata.push(ad + ": kutular tek hizada değil");
        ogeler.slice(1).forEach(function (b) { if (Math.abs(b.width - b.height) > 1) hata.push(ad + ": düğme kare değil (" + Math.round(b.width) + "×" + Math.round(b.height) + ")"); });
        var bilgi = sira.parentNode.querySelector(":scope > .bilgi:not(.gizli)");
        if (bilgi && bilgi.getBoundingClientRect().top < sira.getBoundingClientRect().bottom - 0.5) hata.push(ad + ": alttaki yazının üstüne biniyor");
      });
    }
    return { hata: hata, sayi: sayi, sekme: sekmeler.length }; })()`, 60000);
  if (!r.sekme) return "Ekranlar sekmeleri bulunamadı";
  if (!r.sayi) return "Ekranlar'da resim seçme alanı bulunamadı";
  return r.hata.length ? r.hata.join(" | ") : true;
}

// Z7-13-10 / Z7-13-10t (13.12 not 10–11 ve ekleri): bütün temalarda her pencere türünde (pencere, düzenleme penceresi, onay, yan pencere,
// alttan açılan sayfa) köşebent sadece dış dört köşede: pencerenin kenar bandında 4 köşe (yuvarlaklığı izleyen yay + iki kol), içerideki
// hiçbir parçada (Kaydet şeridi dahil) köşebent yok; içerik ve kaydırma çubuğu kenar bandının içinde (binme yok); şerit köşebent kolundan
// içeride biter. Çarpı içerikle aynı sağ hizada (±1 px), genişlemez. Kendi pencere çubuğu varken pencereler çubuğun altında başlar.
const Z7K_OLC = `function (kutu, ad) {
  var cs = getComputedStyle(kutu), hata = [], r = kutu.getBoundingClientRect();
  var renk = function (v) { var d = document.createElement("i"); d.style.color = v; document.body.appendChild(d); var c = getComputedStyle(d).color; d.remove(); return c; };
  var px = function (v) { var d = document.createElement("i"); d.style.cssText = "position:absolute;width:" + v; kutu.appendChild(d); var w = d.getBoundingClientRect().width; d.remove(); return w; };
  var ayrim = renk(cs.getPropertyValue("--pencere-ayrim-renk")), bi = cs.backgroundImage, kalin = px("var(--pk-k)"), kol = px("var(--pencere-kose-boy)");
  var yay = (bi.match(/radial-gradient/g) || []).length, cizgi = (bi.match(/linear-gradient/g) || []).length;
  if (yay !== 4 || cizgi !== 8 || bi.indexOf(ayrim) < 0) hata.push(ad + ": dış köşelerde köşebent takımı yok (yay " + yay + ", kol " + cizgi + ")");
  if (cs.backgroundOrigin.indexOf("border-box") < 0) hata.push(ad + ": köşebent pencerenin dış kenarına oturmuyor");
  ["Top", "Right", "Bottom", "Left"].forEach(function (y) { if (Math.abs(parseFloat(cs["border" + y + "Width"]) - kalin) > 0.6) hata.push(ad + ": kenar bandı köşebent kalınlığında değil (" + y + ")"); });
  // köşebent köşe yuvarlaklığını izler: yayın dış yarıçapı pencerenin köşe yarıçapı
  var yu = px("var(--pk-u)"), ya = px("var(--pk-a)");
  if (Math.abs(parseFloat(cs.borderTopLeftRadius) - yu) > 0.6 || Math.abs(parseFloat(cs.borderBottomRightRadius) - ya) > 0.6) hata.push(ad + ": köşebent yayı pencere köşesiyle uyumsuz");
  // içeride köşebent yok
  [].forEach.call(kutu.querySelectorAll("*"), function (x) { var b = getComputedStyle(x).backgroundImage; if (b !== "none" && b.indexOf(ayrim) >= 0 && /gradient/.test(b)) hata.push(ad + ": içerideki parçada köşebent (" + (x.className || x.tagName) + ")"); });
  // binme: kaydırma çubuğu ve içerik kenar bandının içinde (yatayda); şerit kolun ucundan içeride
  var icSol = r.left + kalin - 0.6, icSag = r.right - kalin + 0.6;
  [].forEach.call(kutu.children, function (x) { var b = x.getBoundingClientRect(); if (!b.width) return; if (b.left < icSol || b.right > icSag) hata.push(ad + ": içerik kenar bandına biniyor (" + (x.className || x.tagName) + ")"); });
  var sb = kutu.offsetWidth - kutu.clientWidth - 2 * kalin; if (sb < -0.6) hata.push(ad + ": kaydırma çubuğu ölçülemedi");
  var son = getComputedStyle(kutu, "::after");
  if (son.content !== "none" && son.display !== "none" && parseFloat(son.height) > 0) {
    var basla = kalin + parseFloat(cs.paddingLeft) + parseFloat(son.marginLeft), bit = kalin + parseFloat(cs.paddingRight) + parseFloat(son.marginRight) + sb;
    if (basla < kol || bit < kol) hata.push(ad + ": alttaki şerit köşebent koluna değiyor (" + Math.round(basla) + "/" + Math.round(bit) + " px, kol " + Math.round(kol) + ")");
  }
  return hata;
}`;
const Z7K_CARPI = `function (kutu, dug, ad) {
  if (!dug) return [ad + ": çarpı yok"];
  var g = [].filter.call(kutu.querySelectorAll("input, select, textarea, .dugme"), function (x) { return x !== dug && x.offsetParent !== null && !x.closest(".p-pencere-bas, h3, .p-alt-bas"); }).map(function (x) { return x.getBoundingClientRect().right; });
  var s = dug.querySelector("svg").getBoundingClientRect(), b = dug.getBoundingClientRect(), h = [];
  if (g.length && Math.abs(s.right - Math.max.apply(null, g)) > 1) h.push(ad + ": çarpı içerikle aynı sağ hizada değil (" + Math.round(s.right) + " / " + Math.round(Math.max.apply(null, g)) + ")");
  if (b.width > b.height + 1) h.push(ad + ": çarpı düğmesi genişlemiş (" + Math.round(b.width) + " px)");
  return h;
}`;
async function z7k(k, tel) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, olc = ${Z7K_OLC}, carpi = ${Z7K_CARPI}, hata = [], sayi = 0;
    var eskiT = localStorage.getItem("yongastream_tema"), kok = document.documentElement;
    var temalar = [].map.call(document.querySelectorAll("#temaSecici button"), function (b) { return b.dataset.tema; }).filter(function (t) { return t !== "sistem"; });
    if (!temalar.length) temalar = ["koyu", "acik"];
    for (var ti = 0; ti < temalar.length; ti++) {
      var tm = temalar[ti]; localStorage.setItem("yongastream_tema", tm); zeminUygula(); temaUygula(); await bekle(150);
      var p1 = Parca.pencere({ baslik: "Z7K", carpi: true, kirliSor: true, icerik: [Parca.alan({ etiket: "Z7K" })], dugmeler: [{ yazi: "Vazgeç", tur: "duz" }, { yazi: "Kaydet", tur: "ana" }] }); await bekle(350);
      hata = hata.concat(olc(p1.kutu, tm + " pencere"), carpi(p1.kutu, p1.kutu.querySelector(".p-kapat"), tm + " pencere")); p1.kapat(); sayi++;
      // Onay kendi kapat()'ıyla kapanır (DT Parça C1): remove() ile silinince pencere yığınında kaydı kalıyor, sonraki her Esc'i o alıyordu (IZ-3)
      var o1 = Parca.onay({ baslik: "Z7K", mesaj: "Z7K", evet: "Z7K", evetIslev: function () {} }); await bekle(350);
      var op = [].slice.call(document.querySelectorAll(".onay-perde")).pop(); hata = hata.concat(olc(op.querySelector(".onay-kutu"), tm + " onay")); o1.kapat(); sayi++;
      var yp = Parca.yanPanel({ baslik: "Z7K", icerik: [Parca.alan({ etiket: "Z7K" }), el("div", { style: "height:1400px" }), Parca.dugme({ yazi: "Kaydet", tur: "ana" })], kapat: function () { yp.remove(); perde && perde.remove(); } });
      var perde = yp.previousElementSibling; await bekle(400);
      if (!yp.querySelector(":scope > .panel-alt")) hata.push(tm + " yan pencere: Kaydet şeridi kurulmadı");
      hata = hata.concat(olc(yp, tm + " yan pencere"), carpi(yp, yp.querySelector("h3 > .dugme"), tm + " yan pencere"));
      if (yp.scrollHeight <= yp.clientHeight) hata.push(tm + " yan pencere: uzun içerikte kaymıyor (ölçüm eksik)");
      var pr = yp.getBoundingClientRect();
      if (innerWidth > 760 && (pr.bottom > innerHeight - 1 || pr.right > innerWidth - 1)) hata.push(tm + " yan pencere: kenarlardan ayrık değil");
      yp.remove(); if (perde && perde.classList.contains("perde")) perde.remove(); sayi++;
      var a = Parca.altSayfa({ baslik: "Z7K", icerik: [Parca.alan({ etiket: "Z7K" })] }); await bekle(450);
      var ak = document.querySelector(".p-alt-perde .p-alt-sayfa"); hata = hata.concat(olc(ak, tm + " alttan sayfa"), carpi(ak, ak.querySelector(".p-alt-bas > .dugme:last-child"), tm + " alttan sayfa")); a.kapat(); sayi++;
      await bekle(250);
    }
    if (eskiT) localStorage.setItem("yongastream_tema", eskiT); else localStorage.removeItem("yongastream_tema"); zeminUygula(); temaUygula();
    // Kendi pencere çubuğu (masaüstü): pencereler çubuğun altında başlar (üstü kesilmez)
    if (!${tel ? "true" : "false"}) {
      var vardi = kok.classList.contains("kendi-cubuk"); kok.classList.add("kendi-cubuk");
      var cb = (function () { var d = document.createElement("i"); d.style.cssText = "position:fixed;height:var(--ust-pay)"; document.body.appendChild(d); var h = d.getBoundingClientRect().height; d.remove(); return h; })();
      var y2 = Parca.yanPanel({ baslik: "Z7K", icerik: [Parca.alan({ etiket: "Z7K" })], kapat: function () {} }); var pe = y2.previousElementSibling; await bekle(400);
      if (!(cb > 0) || y2.getBoundingClientRect().top < cb - 0.5) hata.push("kendi çubukta yan pencere çubuğun altında başlamıyor (üst " + Math.round(y2.getBoundingClientRect().top) + ", çubuk " + Math.round(cb) + ")");
      y2.remove(); if (pe && pe.classList.contains("perde")) pe.remove();
      var p2 = Parca.onay({ baslik: "Z7K", mesaj: "Z7K", evet: "Z7K", evetIslev: function () {} }); await bekle(300);
      var op2 = [].slice.call(document.querySelectorAll(".onay-perde")).pop(); if (op2.getBoundingClientRect().top < cb - 0.5) hata.push("kendi çubukta pencere perdesi çubuğun altında başlamıyor"); p2.kapat();
      if (!vardi) kok.classList.remove("kendi-cubuk");
    }
    return { hata: hata, sayi: sayi }; })()`, 120000);
  if (!r.sayi) return "hiç pencere açılmadı";
  return r.hata.length ? r.hata.slice(0, 8).join(" | ") + (r.hata.length > 8 ? " | … (" + r.hata.length + " bulgu)" : "") : true;
}

// Z7-13-11b (13.12 not 11b): bekleme işaretleri (Parca.yukleniyor, Parca.yildiz, düğmede Parca.mesgul, bağlanıyor Parca.durum, "Programlar
// taranıyor…") aynı tek motor parçası: aynı çizim (Parca.bekleIsareti), aynı dönüş; sayfada başka dönen bekleme işareti yok
async function z7b(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var kap = el("div", {}); document.body.appendChild(kap);
    var b = Parca.dugme({ yazi: "Z7B", simge: "yukle" }); kap.appendChild(b); Parca.mesgul(b, true);
    kap.appendChild(Parca.yukleniyor(2, "Z7B")); kap.appendChild(Parca.yildiz({ etiket: "Z7B", buyuk: true }));
    kap.appendChild(Parca.durum({ bicim: "satir", konu: "sunucu", baslik: "Z7B", deniyor: true }));
    var ornek = Parca.bekleIsareti(), hata = [];
    if (!ornek) return { hata: ["Parca.bekleIsareti çizim vermedi"] };
    var ad = getComputedStyle(kap.appendChild(ornek)).animationName, sure = getComputedStyle(ornek).animationDuration;
    var bak = function (x, yer) { if (!x) return hata.push(yer + ": bekleme işareti yok"); if (x.innerHTML !== ornek.innerHTML) hata.push(yer + ": çizim farklı");
      var c = getComputedStyle(x); if (c.animationName !== ad || c.animationDuration !== sure) hata.push(yer + ": dönüş farklı (" + c.animationName + " " + c.animationDuration + ")"); };
    bak(b.querySelector(".p-mesgul-isaret > svg"), "düğmede süren iş"); bak(kap.querySelector(".p-yukleniyor svg"), "yükleniyor");
    bak(kap.querySelector(".p-yildiz.buyuk svg"), "büyük yıldız"); bak(kap.querySelector(".p-durum-isaret svg"), "bağlanıyor");
    // Kısayolları çek: "Programlar taranıyor…"
    // KD S6a-1: kisayolCekAc kalktı; aynı pencere kisayolProgramSec ile açılır (eski typeof koşulu bu ölçümü sessizce atlıyordu)
    if (baglanti.kimlik && baglanti.kimlik.yerel) {
      kisayolProgramSec(T("a.kisayollar.kisayollariCek"), kisayolSecimPenceresi); var t = null; for (var i = 0; i < 20 && !t; i++) { t = [].find.call(document.querySelectorAll(".ks-pencere .p-yukleniyor, .onay-kutu .p-yukleniyor"), function (x) { return true; }); if (!t) await bekle(25); }
      if (t) bak(t.querySelector("svg"), "Programlar taranıyor");
      [].slice.call(document.querySelectorAll(".onay-perde")).forEach(function (p) { if (p.kapat) p.kapat(); else p.remove(); });
    }
    // sayfada dönen başka bekleme işareti (yıldız dönüşü motor parçası dışında) yok
    [].forEach.call(document.querySelectorAll("svg"), function (x) { var c = getComputedStyle(x); if (c.animationName === ad && !x.classList.contains("p-bekle-don")) hata.push("motor dışı dönen işaret: " + (x.parentNode.className || x.parentNode.tagName)); });
    Parca.mesgul(b, false); kap.remove();
    return { hata: hata }; })()`, 30000);
  return r.hata.length ? r.hata.join(" | ") : true;
}

// Z7-13-9b (13.12 not 9b): silme simgesi (çöp kutusu) bütün temalarda her yerde tehlike renginde (--silme-simge-renk): ikincil, küçük, düz,
// tehlike ve simgeli düğmede, gerçek ekranlarda (Düğme ayarı, Makrolar, Ekranlar); dolu kırmızı düğmede düğmenin yazı rengi
async function z79b(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var renk = function (v, kok) { var d = document.createElement("i"); d.style.color = v; (kok || document.body).appendChild(d); var c = getComputedStyle(d).color; d.remove(); return c; };
    var cop = simge("cop").innerHTML, hata = [], sayi = 0, eskiT = localStorage.getItem("yongastream_tema");
    var tara = function (tm, yer) {
      [].forEach.call(document.querySelectorAll("svg"), function (x) {
        if (x.innerHTML !== cop || !x.getClientRects().length) return; sayi++;
        var dolu = x.closest(".dugme.kirmizi-ana"), c = getComputedStyle(x).color, bek = dolu ? getComputedStyle(dolu).color : renk("var(--silme-simge-renk)", x.parentNode);
        if (c !== bek) hata.push(tm + " " + yer + ": silme simgesi tehlike renginde değil (" + ((x.closest(".dugme, button") || x.parentNode).className || "?") + ")");
      });
    };
    var temalar = [].map.call(document.querySelectorAll("#temaSecici button"), function (b) { return b.dataset.tema; }).filter(function (t) { return t !== "sistem"; });
    for (var ti = 0; ti < temalar.length; ti++) {
      var tm = temalar[ti]; localStorage.setItem("yongastream_tema", tm); zeminUygula(); temaUygula(); await bekle(120);
      var kap = el("div", {}); document.body.appendChild(kap);
      [{}, { tur: "kucuk" }, { tur: "duz" }, { tur: "tehlike" }, { sadeceSimge: true }, { tur: "kucuk", sadeceSimge: true }, { tur: "kirmizi" }].forEach(function (o) {
        kap.appendChild(Parca.dugme(Object.assign({ yazi: "Z7S", simge: "cop" }, o))); });
      tara(tm, "düğme türleri"); kap.remove();
    }
    if (eskiT) localStorage.setItem("yongastream_tema", eskiT); else localStorage.removeItem("yongastream_tema"); zeminUygula(); temaUygula();
    bolumAc("deck", true); await bekle(300);
    dugmePaneli({ yazi: "YK", simge: "yildiz", resim: "", renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "makroDurdur" }, id: "z7s" }); await bekle(500);
    tara("", "Düğme ayarı"); panelKapat(); await bekle(200);
    bolumAc("makro", true); await bekle(500); tara("", "Makrolar");
    bolumAc("ekran", true); await bekle(500); tara("", "Ekranlar");
    return { hata: hata, sayi: sayi }; })()`, 60000);
  if (!r.sayi) return "hiç silme simgesi bulunamadı";
  return r.hata.length ? r.hata.slice(0, 6).join(" | ") + (r.hata.length > 6 ? " | … (" + r.hata.length + ")" : "") : true;
}

// Z7-13-9a (13.12 not 9a/9c): Başlat listesi satırı tek sıra, ayar pencerede; ekleme düğmeleri simge + yazı (KD S6a, 14.12)
async function z7139a(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var hata = [], eskiT = BASLAT_TANIM, eskiG = baglanti.gonder, giden = [];
    // KD S6a-1 (14.12): Başlat listesi İşlevler → Programlar'da, kendi açılır öbeğinde
    bolumAc("duzen", true); dzBolumAc("programlar"); PB_ACIK.$baslat = true; programlarBolumuCiz(); await bekle(400);
    var k = $("dzBaslat"); if (!k || !k.isConnected) return ["Programlar → Başlat listesi öbeği açılmadı"];
    var kart = k.closest(".kart"); if (kart && kart.katlaAyarla) kart.katlaAyarla(true);
    baglanti.gonder = function (m) { giden.push(m); return true; };
    // klasör/dosya düğmeleri sadece masaüstü köprüsü varken çıkar: üçü birden ölçülsün diye seçme işlevi taklit edilir (hiçbir şey seçmez)
    var eskiM = window.yongaMasaustu; window.yongaMasaustu = Object.assign({}, eskiM || {}, { dosyaSec: function () { return Promise.resolve(""); } });
    BASLAT_TANIM = [{ id: "z9a1", tur: "program", ad: "Z9A program", yol: "C:\\z\\a.exe" }, { id: "z9a2", tur: "klasor", ad: "Z9A klasör", yol: "C:\\z" }];
    baslatListesiCiz(); await bekle(300);
    try {
      var satirlar = [].slice.call(k.querySelectorAll(".p-sira-yer"));
      if (satirlar.length !== 2) hata.push("satır sayısı " + satirlar.length);
      if (satirlar.length && !satirlar[0].getBoundingClientRect().width) hata.push("Başlat listesi görünmüyor (ölçülemedi)");
      satirlar.forEach(function (y, i) {
        if (y.querySelector("select")) hata.push("satır " + (i + 1) + ": satırda açılır kutu var");
        var s = y.querySelector(".p-satir"), kalem = s && [].filter.call(s.querySelectorAll("button"), function (b) { return b.querySelector("svg") && b.querySelector("svg").innerHTML === simge("kalem").innerHTML; });
        if (i === 0 && (!kalem || kalem.length !== 1)) hata.push("programda kalem yok");
        if (i === 1 && kalem && kalem.length) hata.push("klasörde kalem var (ayarı yok)");
        var dugmeler = [].slice.call(y.querySelectorAll("button, .p-satir-on, b")).filter(function (x) { return x.getClientRects().length; });
        var ustler = dugmeler.map(function (x) { var r = x.getBoundingClientRect(); return r.top + r.height / 2; });
        if (Math.max.apply(null, ustler) - Math.min.apply(null, ustler) > 2) hata.push("satır " + (i + 1) + " tek sırada değil");
      });
      var acikPencere = function () { var p = document.querySelectorAll(".p-perde, .onay-perde"); return p[p.length - 1]; };
      var kalemD = [].filter.call(satirlar[0].querySelectorAll("button"), function (b) { return b.querySelector("svg") && b.querySelector("svg").innerHTML === simge("kalem").innerHTML; })[0];
      if (kalemD && !kalemD.getAttribute("aria-label")) hata.push("kalemin ekran okuyucu adı yok");
      if (kalemD) kalemD.click(); await bekle(400);
      var p = acikPencere(), sec = p ? p.querySelectorAll("select") : [];
      if (!p || sec.length !== 2) hata.push("kalemle pencere açılmadı (Ekran + Yerleşim)");
      else {
        var yer = sec[1], deger = [].map.call(yer.options, function (o) { return o.value; }).filter(Boolean)[0];
        if (!deger) hata.push("yerleşim seçeneği yok");
        else {
          yer.value = deger; yer.dispatchEvent(new Event("change", { bubbles: true }));
          var g = giden.filter(function (m) { return m.tip === "baslatKaydet"; }).pop();
          if (!g || !g.liste[0] || g.liste[0].yerlesim !== deger) hata.push("seçim baslatKaydet yolundan gitmedi");
          else { BASLAT_TANIM = g.liste; baslatListesiCiz(); await bekle(300); // sunucunun kaydedip geri göndermesi gibi
            var s2 = p.querySelectorAll("select"); if (!document.body.contains(p)) hata.push("liste yenilenince pencere kapandı");
            else if (s2.length !== 2 || s2[1].value !== deger) hata.push("pencere yeni değeri göstermiyor"); }
        }
        var kap = [].filter.call(p.querySelectorAll(".dugme"), function (d) { return d.classList.contains("ana"); })[0]; if (kap) kap.click(); await bekle(300);
        if (document.body.contains(p)) hata.push("Kapat ile kapanmadı");
      }
      var satirAd = satirlar[0].querySelector(".p-satir-ad"); if (satirAd) satirAd.click(); await bekle(400);
      p = acikPencere(); if (!p || p.querySelectorAll("select").length !== 2) hata.push("satıra basınca pencere açılmadı"); else { p.kapat ? p.kapat() : document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await bekle(300); }
      // ekleme düğmeleri: simge + yazı (KD S6a, 14.12: "Başlat listesi öbeğinde aynı üç düğme, artık yazılı"). Kartın eni 360'tan 1366'ya: taşma, kesilen yazı
      // ve üst üste binme hiçbir ende yok; 768 ve üstünde tek sıra, dar pencerede en çok iki satır (KR 7, karar 15.12)
      var alt = k.lastElementChild, ekle = alt ? [].slice.call(alt.querySelectorAll("button")) : [];
      if (ekle.length !== 3) hata.push("ekleme düğmesi sayısı " + ekle.length);
      ekle.forEach(function (b) {
        var yazi = b.querySelector(".dugme-yazi");
        if (b.classList.contains("simge-d") || !yazi || !yazi.textContent.trim()) hata.push("ekleme düğmesi yazısız");
        if (!b.querySelector("svg")) hata.push("ekleme düğmesinde simge yok");
      });
      var eskiEn = kart.style.width;
      [360, 768, 1366].forEach(function (en) {
        var gercek = Math.min(en, window.innerWidth); kart.style.width = gercek + "px"; kart.style.maxWidth = "none";
        var tepe = ekle.map(function (b) { return Math.round(b.getBoundingClientRect().top); }), kr = kart.getBoundingClientRect();
        var sira = tepe.filter(function (t, i) { return !tepe.slice(0, i).some(function (o) { return Math.abs(t - o) <= 1; }); }).length;
        if (gercek >= 768 && sira > 1) hata.push(en + " px: ekleme düğmeleri tek sırada değil");
        if (sira > 2) hata.push(en + " px: ekleme düğmeleri " + sira + " satır (en çok 2)");
        ekle.forEach(function (b, i) {
          var r = b.getBoundingClientRect(), y = document.createRange(); y.selectNodeContents(b.querySelector(".dugme-yazi") || b); var yr = y.getBoundingClientRect();
          if (r.right > kr.right + 0.5 || r.left < kr.left - 0.5) hata.push(en + " px: ekleme düğmesi taşıyor");
          if (b.scrollWidth > b.clientWidth + 1 || yr.right > r.right + 0.5 || yr.left < r.left - 0.5 || yr.bottom > r.bottom + 0.5) hata.push(en + " px: ekleme düğmesinin yazısı kesiliyor: " + b.textContent.trim());
          ekle.slice(i + 1).forEach(function (o) { var q = o.getBoundingClientRect(); if (r.left < q.right - 0.5 && q.left < r.right - 0.5 && r.top < q.bottom - 0.5 && q.top < r.bottom - 0.5) hata.push(en + " px: ekleme düğmeleri üst üste biniyor"); });
        });
        [].forEach.call(k.querySelectorAll(".p-sira-yer"), function (y) { if (y.scrollWidth > y.clientWidth + 1) hata.push(en + " px: satır taşıyor"); });
      });
      kart.style.width = eskiEn; kart.style.maxWidth = "";
    } finally { baglanti.gonder = eskiG; BASLAT_TANIM = eskiT; window.yongaMasaustu = eskiM; baslatListesiCiz(); }
    return hata; })()`, 30000);
  // EG_GORUNTU klasörü verilirse gözle bakış: liste ve açık ayar penceresi (o anki tema)
  const nereye = process.env.EG_GORUNTU;
  if (nereye && !r.length) {
    const tema = await k.js(`(async function () { var b = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      bolumAc("duzen", true); dzBolumAc("makrolar"); await b(300); var eskiG = baglanti.gonder; baglanti.gonder = function () { return true; }; window.__z9aG = eskiG; window.__z9aT = BASLAT_TANIM;
      BASLAT_TANIM = [{ id: "z9a1", tur: "program", ad: "OBS Studio", yol: "C:\\\\z\\\\a.exe" }, { id: "z9a2", tur: "klasor", ad: "Klipler", yol: "C:\\\\z" }, { id: "z9a3", tur: "dosya", ad: "notlar.txt", yol: "C:\\\\z\\\\n.txt" }];
      baslatListesiCiz(); $("dzBaslat").scrollIntoView({ block: "center" }); await b(300); baslatAyarPenceresi(BASLAT_TANIM[0]); await b(600);
      return document.documentElement.getAttribute("data-tema") || "x"; })()`);
    const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
    require("fs").writeFileSync(require("path").join(nereye, "baslat-" + tema + ".jpg"), Buffer.from(g.data, "base64"));
    await k.js(`(function () { var p = document.querySelectorAll(".onay-perde"); if (p.length && p[p.length - 1].kapat) p[p.length - 1].kapat(); baglanti.gonder = window.__z9aG; BASLAT_TANIM = window.__z9aT; baslatListesiCiz(); return true; })()`);
  }
  return r.length ? r.join(" | ") : true;
}

// Z7-13-f2: Ayarlar'da son sekme program açıkken hatırlanır, kalıcı kayda yazılmaz
// Z7-13-f3a: yeni simgeler 24'lük ızgarada; göster/gizle gözü yatık iç içe elmas ve 16–20 px'te iç elmas ayrı okunur (orta satırda 4 ayrı çizgi);
// yazılı yardımcı düğmeler (öne/arkaya al, sola/sağa al, programdan simge al, paketi dışa/içe aktar) simge + ipucu
async function z713f3a(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, hata = [];
    ["goz", "gozKapali", "oneAl", "arkayaAl", "ileri", "programSimgesi", "disaAktar", "resimYukle"].forEach(function (ad) {
      if (!SIMGE[ad]) { hata.push("simge yok: " + ad); return; }
      var s = simge(ad); s.setAttribute("width", "24"); s.setAttribute("height", "24"); document.body.appendChild(s); var b = s.getBBox(); s.remove();
      if (b.x < 1.99 || b.y < 1.99 || b.x + b.width > 22.01 || b.y + b.height > 22.01) hata.push(ad + " ızgara dışında: " + [b.x, b.y, b.x + b.width, b.y + b.height].map(function (v) { return v.toFixed(1); }).join(","));
      if (ad === "goz" && !(b.width > b.height * 1.3)) hata.push("göz yatık değil: " + b.width.toFixed(1) + "×" + b.height.toFixed(1));
    });
    var cizgiSayisi = function (px) { return new Promise(function (c) {
      var x = new XMLSerializer().serializeToString(simge("goz")).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" ').replace(/currentColor/g, "#000");
      var im = new Image(); im.onload = function () { var cv = document.createElement("canvas"); cv.width = cv.height = px; var g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, px, px); g.drawImage(im, 0, 0);
        var d = g.getImageData(0, Math.floor(px / 2), px, 1).data, n = 0, ici = false; for (var i = 0; i < px; i++) { var m = d[i * 4] < 160; if (m && !ici) n++; ici = m; } c(n); };
      im.onerror = function () { c(-1); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x); }); };
    for (var px of [16, 20]) { var n = await cizgiSayisi(px); if (n < 4) hata.push("göz " + px + " px'te iç elmas ayrılmıyor (orta satırda " + n + " çizgi)"); }
    var bul = function (kap, ad) { return [].find.call((kap || document).querySelectorAll(".dugme"), function (b) { return b.getAttribute("data-ipucu") === ad; }); };
    var bak = function (kap, anah, simgeAd) { var ad = T(anah), b = bul(kap, ad); if (!b) { hata.push("simge düğmesi yok: " + ad); return; }
      if (!b.classList.contains("simge-d")) hata.push("simgeye inmemiş: " + ad); if (!(b.getAttribute("aria-label") || (b.querySelector("input") || {}).getAttribute && b.querySelector("input").getAttribute("aria-label"))) hata.push("okunmuyor: " + ad);
      if (b.textContent.trim()) hata.push("yazı kalmış: " + ad); if (simgeAd && b.querySelector("svg").innerHTML !== simge(simgeAd).innerHTML) hata.push("simge yanlış: " + ad); };
    bolumAc("ekran", true); ekranAc(taslak.liste[0].id); await bekle(500);
    bak(document.getElementById("bolum-ekran"), "a.ayarPanelleri.solaAl", "geri"); bak(document.getElementById("bolum-ekran"), "a.ayarPanelleri.sagaAl", "ileri");
    bolumAc("deck", true); dugmePaneli({ yazi: "F3", simge: "yildiz", resim: "", renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "makroDurdur" }, id: "z7f3a" }); await bekle(500);
    // Düğme panelinin içinde aranır (DT Parça C1): OBS kaynak listesi ve ayar menüsü listesi de aynı adlı (aşağı oklu) sıralama
    // düğmesi taşır; turda önceden çizilmişlerse bütün sayfada ilk bulunan onlardı ("simge yanlış: Arkaya al")
    var katman = document.getElementById("katman");
    bak(katman, "a.ayarMenusu.oneAl", "oneAl"); bak(katman, "a.ayarMenusu.arkayaAl", "arkayaAl");
    panelKapat(); await bekle(300);
    bolumAc("ayar", true); kutuphaneAyarCiz(); await bekle(300);
    bak(null, "a.ayarPanelleri.paketiDisaAktar", "disaAktar"); bak(null, "a.ayarPanelleri.paketiIceAktar", "yukle");
    var p = programSimgesiDugmesi(function () {}); if (p) { document.body.appendChild(p); bak(null, "a.programlar.programdanSimgeAl2", "programSimgesi"); p.remove(); } else hata.push("programdan simge al düğmesi bilgisayarda yok");
    return hata; })()`, 30000);
  return Array.isArray(r) && r.length ? r.join(" | ") : r === undefined ? "senaryo sonuç vermedi" : true;
}
// Z7-13-f3b: hazır simgeli yardımcı düğmeler simge + ipucu; resim satırları Parca.resimSecici (tek sıra, resim yükle simgesi)
async function z713f3b(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, hata = [];
    var ayni = function (b, ad) { var s = b.querySelector("svg"); return !!s && s.innerHTML === simge(ad).innerHTML; };
    var bak = function (kap, anah, simgeAd) { var ad = T(anah), b = [].find.call((kap || document).querySelectorAll(".dugme"), function (x) { return x.getAttribute("data-ipucu") === ad; });
      if (!b) { hata.push("simge düğmesi yok: " + ad); return; }
      if (!b.classList.contains("simge-d") || b.textContent.trim()) hata.push("simgeye inmemiş: " + ad); if (!ayni(b, simgeAd)) hata.push("simge yanlış: " + ad); };
    var resim = function (ad, adet) { var s = [].find.call(document.querySelectorAll(".p-resim-sec"), function (x) { return x.offsetParent !== null; });
      if (!s) { hata.push("resim seçme alanı yok: " + ad); return; }
      var d = [].filter.call(s.querySelectorAll(".dugme"), function (x) { return x.offsetParent !== null; }), ust = d.map(function (x) { return x.getBoundingClientRect().top; });
      var gerek = [].reduce.call(s.querySelectorAll(".p-resim-on, .dugme"), function (t, x) { return x.offsetParent === null ? t : t + x.getBoundingClientRect().width + 8; }, -8); // sığıyorsa tek sıra; dar kartta alta sarar
      if (d.length < adet) hata.push(ad + ": " + d.length + " düğme"); if (gerek <= s.clientWidth && Math.max.apply(null, ust) - Math.min.apply(null, ust) > 2) hata.push(ad + ": tek sıra değil");
      if (!ayni(d[0], "resimYukle")) hata.push(ad + ": yükle simgesi yanlış"); d.forEach(function (x) { if (!x.getAttribute("data-ipucu")) hata.push(ad + ": ipucu yok"); }); };
    [["dzGeriAl", "h.dzPaneller.taslagiGeriAl", "geriAl"], ["ekranGeriAl", "h.ekran.geriAl", "geriAl"], ["kayitKopyala", "h.hata.kaydiKopyala", "kopyala"]].forEach(function (x) {
      var b = document.getElementById(x[0]); if (b.getAttribute("data-ipucu") !== T(x[1]) || b.getAttribute("aria-label") !== T(x[1]) || b.textContent.trim() || !ayni(b, x[2])) hata.push("sabit düğme: " + x[0]); });
    var nokta = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>');
    bolumAc("deck", true); dugmePaneli({ yazi: "F3", simge: "yildiz", resim: nokta, renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "makroDurdur" }, id: "z7f3b" }); await bekle(500);
    bak(null, "a.dugmePaneli.kopyala", "kopyala"); resim("düğme ayarı", 3); panelKapat(); await bekle(300);
    var sayfa = { id: "z7f3bs", ad: "F3", arka: nokta }; sayfaRengiPaneli(sayfa); await bekle(500); resim("sayfa arka planı", 2); panelKapat(); await bekle(300);
    sahneSimgePaneli("z7f3b", "F3"); await bekle(500); resim("sahne simgesi", 1); panelKapat(); await bekle(300);
    bolumAc("ayar", true); kutuphaneAyarCiz(); await bekle(300);
    kutuphaneOgesiPaneli({ id: "z7f3bk", yazi: "F3", simge: "yildiz", renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "makroDurdur" }, yeni: true }); await bekle(500); resim("yeni düğme", 1); panelKapat();
    return hata; })()`, 30000);
  return Array.isArray(r) && r.length ? r.join(" | ") : r === undefined ? "senaryo sonuç vermedi" : true;
}
// Z7 13.12-h: esnemeyen simge düğmesi (13), aynı tabanlı günlük şeridi (17), ekleme düğmeleri simge + ipucu (14-16)
async function z713l(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, hata = [];
    bolumAc("duzen", true); dzBolumAc("paneller"); await bekle(300);
    V.sayfalar.push({ id: "z7l", ad: "Z7L", dugmeler: [] }); dz.sayfaId = "z7l"; dz.secili = null; dzCiz(); await bekle(300);
    var durum = document.getElementById("dzDurum"), gonder = document.getElementById("dzGonder"), geri = document.getElementById("dzGeriAl");
    var durAd = T(/yatay/.test(dz.durum) ? "a.duzenleyici.durumYatay" : "a.duzenleyici.durumDikey");
    if (durum.textContent !== T("a.duzenleyici.durumAyni", { durum: durAd }) || !geri.disabled) hata.push("değişiklik yokken durum: " + durum.textContent + " / geri al " + geri.disabled + " " + ${DURUS_FARK});
    [["arac-bos", "a.kutuphane.bosDugmeIpucu"], ["arac-sayfa", "a.kutuphane.sayfaGecisiIpucu"], ["arac-cerceve", "a.kutuphane.cerceveIpucu"]].forEach(function (x) {
      var b = document.querySelector("#dzSahne ." + x[0]); if (!b || b.getAttribute("title") !== T(x[1])) hata.push("ipucu yok: " + x[0]); }); // KD AS-1: yazılı, ipucu title
    // P4: beş yazısız "+" yerine tek, yazılı "Panel ekle"
    var pe = document.querySelectorAll("#dzSayfalar .dugme");
    if (pe.length !== 1 || pe[0].textContent.trim() !== T("a.duzenleyici.panelEkle")) hata.push("Paneller listesinde tek yazılı Panel ekle yok: " + pe.length);
    document.querySelector("#dzSahne .arac-cerceve").click(); await bekle(300);
    if (!document.querySelector("#dzSahne .yerlesim .dz-yeni")) hata.push("eklenen öğe vurgulanmadı");
    if (document.body.textContent.indexOf(T("a.duzenleyici.grupEklendi", { sayfa: "Z7L" })) < 0) hata.push("ekleme bildirimi yok");
    durum = document.getElementById("dzDurum");
    if (durum.textContent !== T("a.duzenleyici.durumKaydedilmemis", { durum: durAd }) || geri.disabled) hata.push("değişiklik varken durum: " + durum.textContent + " / geri al " + geri.disabled);
    var a = gonder.getBoundingClientRect(), b = geri.getBoundingClientRect(), d = durum.getBoundingClientRect();
    if (gonder.textContent.trim() !== T("h.dzPaneller.kaydetVeCihazaGonder") || Math.abs((a.top + a.bottom) - (b.top + b.bottom)) > 4 || d.bottom > a.top + 1) hata.push("kaydet alanı dizilişi: " + JSON.stringify([a.top, b.top, d.bottom]));
    [V.duzenler, V.taslaklar].forEach(function (t) { Object.keys(t).forEach(function (x) { if (t[x].sayfalar) delete t[x].sayfalar.z7l; }); });
    V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== "z7l"; }); dz.sayfaId = V.sayfalar[0].id; dz.secili = null; kaydet(); deckCiz(); dzCiz();
    return hata;
  })()`);
  return r.length ? r.join(" · ") : true;
}
async function z713h(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, hata = [];
    var kare = function (b, ad) { var r = b.getBoundingClientRect(); if (!r.width) hata.push(ad + ": görünmüyor"); else if (r.width > r.height * 2 || r.height > r.width * 1.2) hata.push(ad + ": " + Math.round(r.width) + "x" + Math.round(r.height)); };
    var simgeli = function (anah, simgeAd, ekleme) { var ad = T(anah), b = [].find.call(document.querySelectorAll(".dugme"), function (x) { return x.getAttribute("data-ipucu") === ad && x.offsetParent !== null; });
      if (!b) { hata.push("simge düğmesi yok: " + ad); return null; }
      var s = b.querySelectorAll("svg"); if (b.textContent.trim() || s.length !== (ekleme ? 2 : 1) || s[s.length - 1].innerHTML !== simge(simgeAd).innerHTML) hata.push("simge yanlış: " + ad);
      kare(b, ad); return b; };
    // KD AS-1 (14.12): bir şey ekleyen düğmeler yazılı (simge + yazı; yazısız simge sadece satır içi küçük işlerde)
    var yazili = function (anah, simgeAd) { var ad = T(anah), b = [].find.call(document.querySelectorAll(".dugme"), function (x) { return x.textContent.trim() === ad && x.offsetParent !== null; });
      if (!b) { hata.push("yazılı düğme yok: " + ad); return null; }
      var s = b.querySelectorAll("svg"); if (s.length !== 1 || s[0].innerHTML !== simge(simgeAd).innerHTML) hata.push("simge yanlış: " + ad); return b; };
    bolumAc("duzen", true); dzBolumAc("paneller"); await bekle(500); kare(document.getElementById("dzGeriAl"), "Taslağı geri al");
    bolumAc("hata", true); await bekle(700);
    var alt = [].map.call(document.querySelectorAll(".kayit-ust select, .kayit-ust #kayitKopyala, .kayit-ust #kayitTemizle"), function (x) { return x.getBoundingClientRect(); });
    var kayik = alt.some(function (a) { return alt.some(function (b) { return a.top < b.bottom && b.top < a.bottom && Math.abs(a.bottom - b.bottom) > 2; }); }); // dar ekranda alta saran ayrı satırdır
    if (alt.length !== 3 || kayik) hata.push("günlük şeridi hizasız: " + alt.map(function (a) { return Math.round(a.bottom); }).join(","));
    var eskiM = MAKROLAR, eskiS = SAYIM_TANIM;
    MAKROLAR = [{ id: "z7h", ad: "Z7H", adimlar: [{ tur: "ac", yol: "c:/z7h/a.exe" }] }];
    bolumAc("duzen", true); dzBolumAc("makrolar"); await bekle(300); makroListesiCiz(); await bekle(300);
    yazili("a.dugmePaneli.yeniMakro", "klavye"); // "Yeni ses efekti" kendi sayfasında, yazılı (KD S6b; SE-1)
    var dur = simgeli("a.kutuphane.hepsiniDurdur", "durdur"); if (dur && !dur.classList.contains("tehlike")) hata.push("Hepsini durdur kırmızı değil");
    yazili("a.makro.yeniTekerlek", "tekerlek"); yazili("a.makro.yeniKaydirici", "kaydirici");
    // "Kısayolları çek" İşlevler → Programlar'da, yazılı (KD S6a)
    if (document.getElementById("dzMakrolar").textContent.indexOf("z7h/a.exe") >= 0) hata.push("makro satırında dosya yolu var");
    MAKROLAR = eskiM; makroListesiCiz();
    SAYIM_TANIM = [Object.assign(yeniSayim(), { ad: "Z7H" })]; dzBolumAc("sayaclar"); await bekle(300); sayimListesiCiz(); await bekle(200);
    // KD S3 (14.12): Göstergeler'deki "Yeni …" düğmeleri yazılı (simge + yazı)
    (function () { var ad = T("a.dugmePaneli.yeniSayac"), b = [].find.call(document.querySelectorAll("#dzSayaclar .dugme"), function (x) { return x.textContent.trim() === ad && x.offsetParent !== null; });
      if (!b) hata.push("yazılı Yeni sayaç düğmesi yok"); else if ([].slice.call(b.querySelectorAll("svg")).pop().innerHTML !== simge("kronometre").innerHTML) hata.push("Yeni sayaç simgesi yanlış"); })();
    SAYIM_TANIM = eskiS; sayimListesiCiz();
    bolumAc("obs", true); sahneSablonPenceresi(); await bekle(500); yazili("a.sahneler.kendiSablonunuYap", "cerceve"); sahnePencereKapat(); bolumAc("duzen", true); // KD S5: şablonlar OBS'in penceresinde
    dzBolumAc("modlar"); await bekle(500); var sgk = $("dzSayfaGruplari").closest(".kart"), sgKatli = sgk.classList.contains("katli"); sgk.katlaAyarla(true); // Sayfa grupları kartı başta kapalı
    yazili("a.programlar.yeniMod", "gecis"); if (sgKatli) sgk.katlaAyarla(false);
    dzBolumAc("paneller"); await bekle(300); yazili("a.duzenleyici.yeniCihaz", "telefon"); yazili("a.duzenleyici.yeniGrup", "kartlar");
    return hata; })()`, 30000);
  return Array.isArray(r) && r.length ? r.join(" | ") : r === undefined ? "senaryo sonuç vermedi" : true;
}
async function z713f2(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var hata = [], menu = function (ad) { var b = document.querySelector('nav.menu button[data-bolum="' + ad + '"]'); if (b) b.click(); else bolumAc(ad); return bekle(300); };
    var sekme = function (anah) { var ad = (ayarSekmeleri().filter(function (x) { return x[0] === anah; })[0] || [])[1];
      var b = [].filter.call(document.querySelectorAll("#bolum-" + aktifBolum + " .ayar-sekme button"), function (x) { return x.textContent === ad; })[0]; if (b) b.click(); return !!b; };
    var seciliYazi = function () { var b = document.querySelector("#bolum-" + aktifBolum + " .ayar-sekme .secili"); return b ? b.textContent : ""; };
    var adi = function (anah) { return (ayarSekmeleri().filter(function (x) { return x[0] === anah; })[0] || [])[1]; };
    await menu("ayar");
    if (!sekme("baglanti")) return ["Bağlantılar sekmesi yok"]; await bekle(300);
    await menu("ekran"); await menu("ayar");
    if (aktifBolum !== "ayar" || ayarGrup !== "baglanti" || seciliYazi() !== adi("baglanti")) hata.push("dönünce Bağlantılar açık değil (" + aktifBolum + "/" + ayarGrup + "/" + seciliYazi() + ")");
    var g = document.querySelector('.ayar-grup[data-grup="baglanti"]'); if (g && g.classList.contains("gizli")) hata.push("Bağlantılar grubu gizli");
    var kayit = localStorage.getItem("yongastream_bolum") || ""; if (/"g"/.test(kayit)) hata.push("sekme kalıcı kayda yazıldı: " + kayit);
    if (adi("hata")) {
      if (!sekme("hata")) hata.push("Sorun giderme sekmesine basılamadı"); await bekle(300);
      await menu("duzen"); await menu("ayar");
      if (aktifBolum !== "hata") hata.push("dönünce Sorun giderme açık değil (" + aktifBolum + ")");
      if (/"g"/.test(localStorage.getItem("yongastream_bolum") || "")) hata.push("sekme kalıcı kayda yazıldı");
    }
    await menu("ayar"); sekme("genel"); await bekle(200);
    return hata; })()`, 30000);
  // yeniden açılış: kayıtta "hata" (ya da eski "g") olsa da Ayarlar → Genel'den başlar (baslat.js açılış kodu kayıttaki sekmeyi okumaz)
  const kod = require("fs").readFileSync(require("path").join(__dirname, "..", "arayuz", "js", "baslat.js"), "utf8");
  const ac = kod.slice(kod.indexOf("var kayitliBolum"), kod.indexOf("var kayitliBolum") + 400);
  if (/kayitliBolum\.g/.test(ac)) r.push("açılış kayıttaki sekmeyi okuyor");
  if (!/kayitliBolum\.b === "hata" \? "ayar"/.test(ac)) r.push("açılışta Sorun giderme Ayarlar'a dönmüyor");
  return r.length ? r.join(" | ") : true;
}

async function z7m1(k) {
  const hata = [];
  const olc = () => k.js(`(async function () {
    var eski = document.querySelectorAll(".onay-perde").length;
    Parca.onay({ baslik: "Z7M", mesaj: "Z7M", evet: "Z7M", evetIslev: function () {} });
    await new Promise(function (c) { setTimeout(c, 500); });
    var perdeler = document.querySelectorAll(".onay-perde"); if (perdeler.length <= eski) return null;
    var p = perdeler[perdeler.length - 1], kutu = p.querySelector(".onay-kutu"), son = getComputedStyle(kutu, "::after"), on = getComputedStyle(kutu, "::before");
    var kr = kutu.getBoundingClientRect(), dg = [].slice.call(kutu.querySelectorAll(".dugme")).map(function (d) { return d.getBoundingClientRect().bottom; });
    var kok = document.documentElement, renk = function (v) { var d = document.createElement("i"); d.style.color = v; document.body.appendChild(d); var c = getComputedStyle(d).color; d.remove(); return c; };
    var tuval = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    var rgb = function (c) { tuval.clearRect(0, 0, 1, 1); tuval.fillStyle = c; tuval.fillRect(0, 0, 1, 1); return [].slice.call(tuval.getImageData(0, 0, 1, 1).data, 0, 3); };
    var parlak = function (c) { var x = rgb(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; };
    var karsit = function (a, b) { var p = parlak(a), q = parlak(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); };
    var zemin = getComputedStyle(kutu).backgroundColor, ks = getComputedStyle(kutu);
    var sonuc = { seritAlt: son.maskImage || son.webkitMaskImage || "", seritBoy: parseFloat(son.height), seritUst: on.maskImage || on.backgroundImage,
      seritKarsit: [ks.getPropertyValue("--serit-renk"), ks.getPropertyValue("--serit-renk-alt"), ks.getPropertyValue("--pencere-ayrim-renk")].map(function (v) { return Math.round(karsit(renk(v), zemin) * 100) / 100; }),
      kutuAlt: kr.bottom, dugmeAlt: Math.max.apply(null, dg), kose: ks.backgroundImage, ayrim: renk(ks.getPropertyValue("--pencere-ayrim-renk")),
      bulanik: getComputedStyle(p).backdropFilter || getComputedStyle(p).webkitBackdropFilter || "", perde: getComputedStyle(p).backgroundColor, camYok: kok.classList.contains("cam-yok"),
      azalt: matchMedia("(prefers-reduced-motion: reduce)").matches };
    // zayıf cihaz: bulanıklık kalkar, karartma kalır
    var vardi = kok.classList.contains("cam-yok"); kok.classList.add("cam-yok"); await new Promise(function (c) { setTimeout(c, 600); }); /* perdenin bulanıklık geçişi (OG) */ sonuc.zayifBulanik = getComputedStyle(p).backdropFilter || ""; sonuc.zayifPerde = getComputedStyle(p).backgroundColor;
    if (!vardi) kok.classList.remove("cam-yok");
    var vaz = [].find.call(kutu.querySelectorAll(".dugme"), function (d) { return !d.classList.contains("kirmizi") && !d.classList.contains("ana"); }); if (vaz) vaz.click();
    await new Promise(function (c) { setTimeout(c, 300); }); sonuc.kapandi = !document.body.contains(p);
    return sonuc; })()`);
  const r = await olc();
  if (!r) return "onay penceresi açılmadı";
  if (!/data:image\/svg/.test(r.seritAlt)) hata.push("Çuvaş şeridi pencerenin altında yok");
  if (/data:image\/svg/.test(r.seritUst)) hata.push("üstte hâlâ şerit var");
  if (r.seritKarsit.some((x) => !(x >= 3))) hata.push("şerit ya da köşebent pencere zemininde seçilmiyor (karşıtlık zikzak, alt üçgen, köşebent: " + r.seritKarsit.join(", ") + ")");
  if (!(r.seritBoy > 0)) hata.push("şerit boyu 0");
  if (r.kutuAlt - r.dugmeAlt < r.seritBoy) hata.push(`şerit düğmelerin altına sığmıyor (düğme ${r.dugmeAlt}, kutu ${r.kutuAlt})`);
  if ((r.kose.match(/linear-gradient/g) || []).length !== 8 || (r.kose.match(/radial-gradient/g) || []).length !== 4 || !r.kose.includes(r.ayrim)) hata.push("pencerede köşebent yok: " + r.kose.slice(0, 120));
  const bekleBulanik = !r.camYok && !r.azalt;
  if (bekleBulanik && !/blur/.test(r.bulanik)) hata.push("perde arkayı bulandırmıyor");
  if (!bekleBulanik && /blur/.test(r.bulanik)) hata.push("zayıf cihazda / hareketi azalt'ta bulanıklık var");
  if (/blur/.test(r.zayifBulanik)) hata.push("cam-yok iken bulanıklık kalkmıyor");
  if (r.zayifPerde === "rgba(0, 0, 0, 0)") hata.push("cam-yok iken karartma yok");
  if (!r.kapandi) hata.push("pencere Vazgeç'le kapanmadı");
  return hata.length ? hata.join(" | ") : true;
}
async function z7m1t(k) {
  const s = await z7m1(k); if (s !== true) return s;
  const r = await k.js(`(async function () { var a = Parca.altSayfa({ baslik: "Z7M", icerik: [Parca.satir({ ad: "Z7M" })] }); await new Promise(function (c) { setTimeout(c, 500); });
    var y = document.querySelector(".p-alt-perde .p-alt-sayfa"); var g = y ? getComputedStyle(y).backgroundImage : ""; var p = document.querySelector(".p-alt-perde");
    var b = p ? (getComputedStyle(p).backdropFilter || "") : ""; if (a && a.kapat) a.kapat(); else if (p) p.remove(); return { g: g, b: b, cam: document.documentElement.classList.contains("cam-yok") }; })()`);
  if ((r.g.match(/linear-gradient/g) || []).length !== 8 || (r.g.match(/radial-gradient/g) || []).length !== 4) return "alttan açılan sayfada köşebent yok";
  if (!r.cam && !/blur/.test(r.b)) return "alttan açılan sayfanın perdesi arkayı bulandırmıyor";
  return true;
}
// Z7 13.12-j (not 22–24, Bantlar sayfası): sayacı silinmiş çubuk satırdan silinir (Geri al) ve pencereden var olan sayaca bağlanır;
// sayaç silinirken bağlı çubuk uyarısı; bant satırı içeriği özetler ve satırdan silinir (Geri al); var olanı düzenlerken başlık "Yeni …" değil.
async function z713j(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var bekleKosul = async function (f, ms) { for (var i = 0; i < (ms || 4000) / 100; i++) { if (f()) return true; await bekle(100); } return false; };
    var hata = [], tag = "z7j" + Date.now().toString(36);
    var baslik = function () { var h = document.querySelector("#katman .panel h3"); return h ? h.textContent.trim() : ""; };
    var ipucu = function (kap, ad) { return [].find.call(kap.querySelectorAll(".dugme"), function (x) { return x.getAttribute("data-ipucu") === ad && x.offsetParent !== null; }); };
    var onayEvet = async function (mesajIcerir) {
      await bekle(250); var o = [].slice.call(document.querySelectorAll("[role=alertdialog]")).pop();
      if (!o) { hata.push("onay penceresi açılmadı"); return; }
      if (mesajIcerir && o.textContent.indexOf(mesajIcerir) < 0) hata.push("onayda uyarı yok (" + mesajIcerir + "): " + o.textContent.trim().slice(0, 120));
      var b = [].find.call(o.querySelectorAll("button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.sil"); }); if (b) b.click(); else hata.push("onayda Sil yok");
    };
    var geriAl = async function () { if (!(await bekleKosul(function () { var b = document.querySelector("#toast.etkin .toast-dugme"); return b && b.offsetParent !== null; }, 3000))) return false;
      document.querySelector("#toast.etkin .toast-dugme").click(); return true; };
    var satir = function (kapId, ad) { return [].find.call(document.querySelectorAll("#" + kapId + " .p-satir"), function (x) { var a = x.querySelector(".p-satir-ad b"); return a && a.textContent.trim() === ad; }); };
    var sayacAd = tag + "S", cubukAd = tag + "C", bantAd = tag + "B";
    // Kur: sayaç + ona bağlı çubuk + iki öğeli bant (gerçek sunucu yoluyla)
    var s = Object.assign(yeniSayim(), { ad: sayacAd });
    await new Promise(function (c) { sayimlariGonder(SAYIM_TANIM.concat([s]), c); });
    if (!(await bekleKosul(function () { return !!sayimBul(s.id); }))) return ["sayaç kurulamadı"];
    var b = Object.assign(yeniBant(), { ad: bantAd, ogeler: [{ id: "o1", yazi: "!discord", resim: "" }, { id: "o2", yazi: "!clip", resim: "" }] });
    var c = Object.assign(yeniCubuk(), { ad: cubukAd, sayac: s.id });
    await yayinEkranKaydet(BANT_TANIM.concat([b]), CUBUK_TANIM.concat([c]));
    bolumAc("duzen", true); dzBolumAc("yayinEkranlari"); await bekle(500); yayinEkranBolumuCiz(); await bekle(200);
    // Not 23: bandın altında öğeleri düz liste, her birinde sil (onay + Geri al); satırda sil var
    var bs = satir("dzBantlar", bantAd);
    var ogeListe = function () { var x = satir("dzBantlar", bantAd); x = x && x.nextElementSibling; return x && x.classList.contains("liste-maddeler") ? [].map.call(x.querySelectorAll(".p-satir-ad b"), function (b) { return b.textContent; }).join(",") : ""; };
    if (!bs) hata.push("bant satırı yok"); else {
      if (ogeListe() !== "!discord,!clip") hata.push("bandın öğeleri satırın altında listelenmiyor: " + ogeListe());
      var os = satir("dzBantlar", "!clip"), osil = os && ipucu(os, T("a.ayarPanelleri.sil"));
      if (!osil) hata.push("öğe satırında sil yok"); else {
        osil.click(); await onayEvet();
        if (!(await bekleKosul(function () { return ogeListe() === "!discord"; }))) hata.push("öğe silinmedi: " + ogeListe());
        if (!(await geriAl())) hata.push("öğe silince Geri al çıkmadı");
        else if (!(await bekleKosul(function () { return ogeListe() === "!discord,!clip"; }))) hata.push("öğe Geri al ile dönmedi: " + ogeListe());
      }
      bs = satir("dzBantlar", bantAd);
      // Not 24: var olanı düzenlerken başlık
      bs.click(); await bekle(400);
      if (baslik() !== T("a.yayinEkranlari.bilgiBandiniDuzenle")) hata.push("bant düzenleme başlığı: " + baslik());
      var ogeSil = document.querySelectorAll("#katman .liste-maddeler .p-satir .dugme[data-ipucu='" + T("a.ayarPanelleri.sil") + "']");
      if (ogeSil.length !== 2) hata.push("pencerede öğe silme düğmesi " + ogeSil.length);
      panelKapat(); await bekle(300);
      var sil = ipucu(satir("dzBantlar", bantAd), T("a.ayarPanelleri.sil"));
      if (!sil) hata.push("bant satırında sil yok"); else {
        var kir = document.createElement("i"); kir.style.color = "var(--silme-simge-renk)"; sil.appendChild(kir); var bek = getComputedStyle(kir).color; kir.remove();
        if (getComputedStyle(sil.querySelector("svg")).color !== bek) hata.push("bant sil kırmızı değil");
        sil.click(); await onayEvet();
        if (!(await bekleKosul(function () { return !BANT_TANIM.some(function (x) { return x.id === b.id; }); }))) hata.push("bant silinmedi");
        if (!(await geriAl())) hata.push("bant silince Geri al çıkmadı");
        else if (!(await bekleKosul(function () { return BANT_TANIM.some(function (x) { return x.id === b.id; }) && !!satir("dzBantlar", bantAd); }))) hata.push("bant Geri al ile dönmedi");
      }
    }
    // Yeni bant: yeni penceresi "Yeni", kaydettikten sonra açınca "düzenle"
    bantDuzenle(yeniBant(), true); await bekle(400);
    if (baslik() !== T("a.dugmePaneli.yeniBilgiBandi")) hata.push("yeni bant başlığı: " + baslik());
    var adG = document.querySelector("#katman .panel input"); adG.value = bantAd + "2"; adG.dispatchEvent(new Event("input"));
    [].find.call(document.querySelectorAll("#katman .panel .dugme"), function (x) { return x.textContent.trim() === T("a.ayarMenusu.kaydet"); }).click();
    if (!(await bekleKosul(function () { return !!satir("dzBantlar", bantAd + "2"); }))) hata.push("yeni bant kaydedilmedi"); else {
      await bekle(300); satir("dzBantlar", bantAd + "2").click(); await bekle(400);
      if (baslik() !== T("a.yayinEkranlari.bilgiBandiniDuzenle")) hata.push("kaydedilen bant yeniden açılınca başlık: " + baslik());
      panelKapat(); await bekle(200);
    }
    // Not 22: sayaç silinirken bağlı çubuk uyarısı; sayaç satırında da sil var
    dzBolumAc("sayaclar"); await bekle(300); sayimListesiCiz(); await bekle(200);
    if (!ipucu(satir("dzSayaclar", sayacAd), T("a.ayarPanelleri.sil"))) hata.push("sayaç satırında sil yok");
    sayimDuzenle(SAYIM_TANIM.filter(function (x) { return x.id === s.id; })[0], false); await bekle(400);
    if (baslik() !== T("a.sayaclar.sayaciDuzenle")) hata.push("sayaç düzenleme başlığı: " + baslik());
    ipucu(document.querySelector("#katman .panel"), T("a.ayarPanelleri.sil")).click(); await onayEvet(cubukAd);
    if (!(await bekleKosul(function () { return !sayimBul(s.id); }))) hata.push("sayaç silinmedi");
    dzBolumAc("yayinEkranlari"); await bekle(400);
    var eskiS = SAYIMLAR; SAYIMLAR = []; // hiç sayaç kalmamış hâli (kullanıcının durumu)
    var cs = satir("dzCubuklar", cubukAd);
    if (!cs) hata.push("çubuk satırı yok"); else {
      var sv = cs.querySelector(".p-satir-on svg"); if (!sv || sv.innerHTML !== simge("cubuk").innerHTML) hata.push("çubuk satırının simgesi ilerleme çubuğu değil");
      ipucu(cs, T("a.ayarPanelleri.duzenle")).click(); await bekle(400);
      if (baslik() !== T("a.yayinEkranlari.ilerlemeCubugunuDuzenle")) hata.push("sayaçsız çubuk kalemle açılınca başlık: " + baslik());
      if (!ipucu(document.querySelector("#katman .panel"), T("a.ayarPanelleri.sil"))) hata.push("sayaçsız çubuk penceresinde sil yok");
      panelKapat(); await bekle(200);
    }
    SAYIMLAR = eskiS;
    // Var olan bir sayaca bağlanır
    var s2 = Object.assign(yeniSayim(), { ad: sayacAd + "2" });
    await new Promise(function (c) { sayimlariGonder(SAYIM_TANIM.concat([s2]), c); });
    await bekleKosul(function () { return !!sayimBul(s2.id); }); yayinEkranBolumuCiz(); await bekle(200);
    cs = satir("dzCubuklar", cubukAd);
    ipucu(cs, T("a.ayarPanelleri.duzenle")).click(); await bekle(400);
    if (baslik() !== T("a.yayinEkranlari.ilerlemeCubugunuDuzenle")) hata.push("çubuk kalemle açılınca başlık: " + baslik());
    var sec = document.querySelector("#katman .panel select");
    if (!sec || ![].some.call(sec.options, function (o) { return o.value === s2.id; })) hata.push("pencerede var olan sayaç seçilemiyor"); else {
      sec.value = s2.id; sec.dispatchEvent(new Event("change"));
      [].find.call(document.querySelectorAll("#katman .panel .dugme"), function (x) { return x.textContent.trim() === T("a.ayarMenusu.kaydet"); }).click();
      if (!(await bekleKosul(function () { var t = CUBUK_TANIM.filter(function (x) { return x.id === c.id; })[0]; return t && t.sayac === s2.id; }))) hata.push("çubuk yeni sayaca bağlanmadı");
    }
    // Çubuk satırdan silinir + Geri al
    await bekle(300); cs = satir("dzCubuklar", cubukAd);
    var csil = cs && ipucu(cs, T("a.ayarPanelleri.sil"));
    if (!csil) hata.push("çubuk satırında sil yok"); else {
      csil.click(); await onayEvet();
      if (!(await bekleKosul(function () { return !CUBUK_TANIM.some(function (x) { return x.id === c.id; }); }))) hata.push("çubuk silinmedi");
      if (!(await geriAl())) hata.push("çubuk silince Geri al çıkmadı");
      else if (!(await bekleKosul(function () { return CUBUK_TANIM.some(function (x) { return x.id === c.id; }); }))) hata.push("çubuk Geri al ile dönmedi");
    }
    // Temizle
    await bekle(300);
    await yayinEkranKaydet(BANT_TANIM.filter(function (x) { return x.ad.indexOf(tag) !== 0; }), CUBUK_TANIM.filter(function (x) { return x.ad.indexOf(tag) !== 0; })).catch(function () {});
    await new Promise(function (c2) { sayimlariGonder(SAYIM_TANIM.filter(function (x) { return x.ad.indexOf(tag) !== 0; }), c2); });
    return hata; })()`, 60000);
  return Array.isArray(r) && r.length ? r.join(" | ") : r === undefined ? "senaryo sonuç vermedi" : true;
}

// Z7-13-r (TK-A): tek program listesi. Program seçme penceresi Başlat listesiyle açılır; oradan seçilen program yeniden eklenmez;
// başka yoldan gelen program Başlat listesine bir kez eklenir (aynı exe/yol iki kez girmez, mağaza exe'si eklenmez).
async function z713r(k) {
  const r = await k.js(`(async function () {
    var bekle = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var hata = [], eskiT = BASLAT_TANIM, eskiG = baglanti.gonder, giden = [], secilen = null;
    baglanti.gonder = function (m) { giden.push(m); return true; };
    BASLAT_TANIM = [{ id: "r1", tur: "program", ad: "R program", exe: "r.exe", yol: "C:\\\\z\\\\r.exe" }, { id: "r2", tur: "klasor", ad: "R klasör", yol: "C:\\\\z" }];
    var perdeler = function () { return document.querySelectorAll(".p-perde, .onay-perde"); };
    var once = perdeler().length;
    try {
      programSec("R", false, function (s) { secilen = s; }); await bekle(400);
      var p = perdeler()[perdeler().length - 1];
      if (perdeler().length !== once + 1 || !p) { hata.push("program seçme penceresi açılmadı"); return hata; }
      var satirlar = [].slice.call(p.querySelectorAll(".prog-liste .p-satir"));
      if (satirlar.length !== 1) hata.push("pencere Başlat listesindeki programla açılmadı (satır " + satirlar.length + ")");
      else {
        satirlar[0].click(); await bekle(100);
        var tamam = [].filter.call(p.querySelectorAll(".dugme"), function (d) { return d.classList.contains("ana"); })[0];
        if (!tamam || tamam.disabled) hata.push("seçince Tamam açılmadı"); else { tamam.click(); await bekle(300); }
        if (!secilen || secilen.exe !== "r.exe" || secilen.yol !== "C:\\\\z\\\\r.exe") hata.push("seçilen program yanlış: " + JSON.stringify(secilen));
        if (giden.some(function (m) { return m.tip === "baslatKaydet"; })) hata.push("listede olan program yeniden eklendi");
      }
      if (document.body.contains(p)) { hata.push("Tamam ile pencere kapanmadı"); if (p.kapat) p.kapat(); }
      giden.length = 0;
      programListeyeEkle({ exe: "yeni.exe", ad: "Yeni", yol: "C:\\\\z\\\\yeni.exe" });
      var g = giden.filter(function (m) { return m.tip === "baslatKaydet"; });
      if (g.length !== 1 || g[0].liste.length !== 3 || g[0].liste[2].yol !== "C:\\\\z\\\\yeni.exe" || g[0].liste[2].tur !== "program") hata.push("başka yoldan gelen program Başlat listesine eklenmedi");
      giden.length = 0;
      programListeyeEkle({ exe: "R.EXE", ad: "R", yol: "C:\\\\baska\\\\r.exe" });
      programListeyeEkle({ ad: "R", yol: "c:\\\\Z\\\\R.exe" });
      programListeyeEkle({ exe: "m.exe", ad: "M", yol: "C:\\\\Program Files\\\\WindowsApps\\\\m_1\\\\m.exe" });
      programListeyeEkle({ exe: "y.exe", ad: "Y", yol: "" });
      if (giden.some(function (m) { return m.tip === "baslatKaydet"; })) hata.push("aynı program / mağaza exe'si / yolsuz program listeye eklendi");
    } finally { baglanti.gonder = eskiG; BASLAT_TANIM = eskiT; baslatListesiCiz(); }
    return hata; })()`, 20000);
  return r.length ? r.join(" | ") : true;
}

const senaryolar = [
  { ad: "Z7J-1 Rehber: arama kutusu ile Tanıtım düğmesi aynı çizgide", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7j1 },
  { ad: "Z7N-1 Sol menü: OBS düğmesi öbürleriyle aynı, sadece simgenin ortası dolu yeşil / kırmızı", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7n1 },
  { ad: "Z7-13-6 Makrolar: çekmeceler sütun sütun, açılınca öbür sütunla arada boşluk yok", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7136 },
  { ad: "Z7-13-7 Ekranlar: çekmece kutular, önizleme sığar, belirgin ok ve sekme, yardımcı düğmeler simge", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7137 },
  { ad: "Z7-13-23 Paneller: alt çubuk hazır paneli atlar, Başlat telefonun içinde", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z71323 },
  { ad: "Z7-13-4t Pencereler paneli: ekran çekmece, programlar yan yana, Başlat dışarı itilmez", cihaz: "telefon", birKez: true, calis: z7134t },
  { ad: "Z7-13-12 Ekranlar: resim seçme alanı tek parça, kutular aynı boyda, yazıya binmiyor", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z71312 },
  { ad: "Z7-13-10 Köşebent sadece dış dört köşede, köşeyle uyumlu, binme yok; çarpı hizalı (bütün temalar)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: (k) => z7k(k, false) },
  { ad: "Z7-13-10t Köşebent telefonda (bütün temalar)", cihaz: "telefon", birKez: true, calis: (k) => z7k(k, true) },
  { ad: "Z7-13-11b Bekleme işareti her yerde tek motor parçası (aynı çizim, aynı dönüş)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7b },
  { ad: "Z7-13-9a Başlat listesi: satır tek sıra, Ekran/Yerleşim pencerede, ekleme düğmeleri simge + yazı", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7139a },
  { ad: "Z7-13-f2 Ayarlar: son sekme program açıkken hatırlanır, kalıcı kayda yazılmaz", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713f2 },
  { ad: "Z7-13-f3a Simgeler: yatık göz (16–20 px okunur), yeni simgeler ızgarada, yardımcı düğmeler simge + ipucu", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713f3a },
  { ad: "Z7-13-f3b Yardımcı düğmeler simge + ipucu, resim satırları tek parça", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713f3b },
  { ad: "Z7-13-h Ekleme düğmeleri simge + ipucu, simge düğmesi esnemez, günlük şeridi hizalı", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713h },
  { ad: "Z7-13-l Paneller: durum satırı, araç ipuçları, eklenen vurgulanır, tek yazılı Panel ekle (P4)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713l },
  { ad: "Z7-13-9b Silme simgesi her yerde tehlike renginde (bütün temalar)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z79b },
  { ad: "Z7-13-j Bantlar: sayacı silinmiş çubuk silinir/bağlanır, bant içeriği ve silme (Geri al), düzenle başlıkları", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713j },
  { ad: "Z7M-1 Açılır pencere: şerit altta (renkleri temadan), köşebent, arka bulanık (zayıf cihazda karartma)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z7m1 },
  { ad: "Z7M-1t Açılır pencere telefonda (onay + alttan açılan sayfa)", cihaz: "telefon", birKez: true, calis: z7m1t },
  { ad: "Z7-13-r Tek program listesi: seçme penceresi Başlat listesiyle açılır, başka yoldan gelen program listeye bir kez eklenir", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z713r },
];
module.exports = { senaryolar };
