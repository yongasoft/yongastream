// yongastream · panel.js · Panel (düğmelerin kullanıldığı ekran)
"use strict";
// =====================================================================
// 6) STREAM DECK
// =====================================================================
// Son açık sayfa hatırlanır: yenileyince ya da uygulama kapatılıp açılınca aynı sayfada kalır
function kayitliSayfa() {
  var s = null; try { s = localStorage.getItem("yongastream_sayfa"); } catch (e) {}
  return V.sayfalar.some(function (p) { return p.id === s; }) ? s : (V.sayfalar[0] && V.sayfalar[0].id);
}
var aktifSayfa = kayitliSayfa(), duzenleme = false, seciliTus = null, sonKare = 0, kayYon = 0;
var TUR_AD = { telefon: T("a.panel.telefonDikey"), yatay: T("a.panel.telefonYatay"), tablet: "tablet" };
function cihazTuru() {
  if (Math.min(innerWidth, innerHeight) >= 600) return "tablet";
  return innerWidth > innerHeight ? "yatay" : "telefon";
}
// Makro bölümünde henüz makro sayfası yoksa boş bir sayfa gösterilir (kaydedilmez)
var BOS_MAKRO_SAYFA = { id: "_makro", ad: T("sunucu.bolum.makro"), tur: "makro", dugmeler: [] };
// Düğme gibi sayfaya konan ama basılmayıp çevrilen / sürüklenen kontroller (ayrıntı makro.js sonunda)
var KONTROL_GOREV = { tekerlek: 1, kaydirici: 1, dokunmatik: 1 };
function sayfa() { var g = gorunurSayfalar(); return g.filter(function (p) { return p.id === aktifSayfa; })[0] || g[0] || (panelTuru === "makro" ? BOS_MAKRO_SAYFA : V.sayfalar[0]); }

// Düğme boyutu: sütun sayısı + boşluk + ekran genişliğinden (cihazlar.js kareHesapla; ekrandan hiç taşmaz). Eski kayıtlardaki
// elle kare boyu yok sayılır (Z7 not 29). Sığmayan satırlar aşağı kayar.
function izgaraBoyutla() {
  var kap = $("bolum-deck");
  if (kap.classList.contains("gizli")) return;
  var bc = buCihazDurumu();
  var ay = bc ? bc.duzen : V.izgara[cihazTuru()], sutun = ay.sutun, bosluk = ay.bosluk || 10;
  var st = getComputedStyle(kap);
  var gen = kap.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
  var kare = kareHesapla(gen, sutun, bosluk);
  // Türemiş ya da elle düzeltilmiş ana dışı duruşta tuş boyu ana duruşunki (Z7 not 43; cihazlar.js durusKareUst)
  var ust = bc ? durusKareUst(bc.c, bc.durum, bc.duzen, duzenAl(bc.c, anaDurus(bc.c))) : 0; if (ust) kare = Math.min(kare, ust);
  sonKare = kare;
  var izg = $("izgara");
  izg.style.setProperty("--sutun", sutun);
  izg.style.setProperty("--kare", kare + "px");
  izg.style.setProperty("--kk", Math.max(1, Math.min(1.8, kare / 110)).toFixed(3));
  izg.style.setProperty("--bosluk", bosluk + "px");
}
var boyutZ;
window.addEventListener("resize", function () { clearTimeout(boyutZ); boyutZ = setTimeout(function () { deckCiz(); if (aktifBolum === "duzen") dzCiz(); if (aktifBolum === "ayar") ayarBuCihazCiz(); }, 80); });

// Düğmenin bağlı olduğu şey OBS'te artık yok mu? (Sadece OBS bağlıyken bakılır; sabit düğmeler hiç işaretlenmez)
function obsteYok(d) {
  if (!OBS || baglantiDurum !== "bagli" || !GERCEK_MOD) return false;
  var g = d.gorev || {}, h = g.hedef;
  if (g.tur === "sahne") return (OBS.sahneler || []).indexOf(h) < 0;
  if (g.tur === "ses" || g.tur === "sahneSes") return !(h in (OBS.sesler || {}));
  if (g.tur === "kaynak") return !(h in (OBS.kaynaklar || {}));
  if (g.tur === "filtre") return !(h in (OBS.filtreAcik || {}));
  if (g.tur === "gecis") return (OBS.gecisler || []).indexOf(h) < 0;
  return false;
}
function obsteYokDugmeler() {
  var l = []; V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (d) { if (obsteYok(d)) l.push([p, d]); }); });
  return l;
}
function obsteYoklariKaldir() {
  var l = obsteYokDugmeler(); if (!l.length) return toast(T("a.panel.obsTeOlmayanDugme"));
  onayIste(T("a.panel.obsTeOlmayanDugmeleri"), T("a.panel.dugmeKaldirilsinMi", { sayi: l.length, adlar: l.map(function (x) { return x[1].yazi; }).slice(0, 8).join(", ") + (l.length > 8 ? "…" : "") }), T("a.ayarMenusu.kaldir"), function () {
    l.forEach(function (x) { var i = x[0].dugmeler.indexOf(x[1]); if (i >= 0) x[0].dugmeler.splice(i, 1); yerleriTemizle(x[1].id); });
    kaydet(); deckCiz(); if (aktifBolum === "duzen") dzCiz(); toast(T("a.panel.dugmeKaldirildi", { sayi: l.length }));
  });
}
function tusDurumu(d) {
  var g = d.gorev || {}, s = { aktif: false, kapali: false, sonuk: false, yanip: false, alt: "" };
  if (g.tur === "makro") return makroDurumu(g.hedef, s); // makrolar OBS'ten bağımsız
  if (typeof sayimGorevMi === "function" && sayimGorevMi(g.tur)) return sayimDurumu(g, s); // sayaçlar OBS'ten bağımsız (sayaclar.js)
  if (typeof listeGorevMi === "function" && listeGorevMi(g.tur)) return listeDurumu(g, s); // yayın listeleri OBS'ten bağımsız (listeler.js)
  if (typeof bantGorevMi === "function" && bantGorevMi(g.tur)) return bantDurumu(g, s); // bilgi bandı OBS'ten bağımsız (yayin-ekranlari.js)
  if (g.tur === "topuz") return typeof topuzDurumu === "function" ? topuzDurumu(g, s) : s; // sanal topuz (topuz.js)
  if (KONTROL_GOREV[g.tur]) return typeof kontrolDurumu === "function" ? kontrolDurumu(g.hedef, s) : s; // tekerlek / kaydırıcı (makro.js)
  if (!OBS) return s;
  kurguDurumu(g, s); // kurgu.js: bu kayıttaki işaret sayısı
  if (obsteYok(d)) { s.yok = true; s.etiket = T("a.panel.obsTeYok"); s.etiketTur = "kapali-e"; s.gorevOzel = T("a.panel.obsTeSilinmisYa"); return s; }
  if (g.tur === "sahne") {
    // Tam ekran kameradayken asıl sahne hâlâ yayında sayılır (kamera onun üstünde)
    var te = tamEkranBilgi();
    s.aktif = OBS.program === g.hedef || !!(te && te.taban === g.hedef); s.sahne = true; if (s.aktif) s.etiket = T("a.panel.yayinda");
    // Stüdyo modu: OBS'teki gibi önizleme yeşil, yayın kırmızı. Aynı sahne ikisindeyse YAYINDA öncelikli.
    if (OBS.studyo && OBS.onizleme === g.hedef && !s.aktif) {
      s.onizleme = true; s.etiket = T("a.obs.onizleme"); s.etiketTur = "onizleme-e";
      if (studyoDavranis() === "onizleme") s.gorevOzel = T("a.panel.yayinaAlmakIcinTekrar");
    }
  }
  if (g.tur === "ses") s.kapali = !!OBS.sesler[g.hedef];
  if (g.tur === "sahneSes") {
    // Sahneye göre ses: yayındaki sahnede bu kaynak gizliyse o sahnede sesi yayına gitmez (diğer sahneler etkilenmez)
    var su = (OBS.sahneKimlik || {})[OBS.program], oge = ((OBS.sahneIcerik || {})[su] || []).filter(function (i) { return i.ad === g.hedef; })[0];
    if (!oge) { s.sonuk = true; s.etiket = T("a.panel.buSahnedeYok"); s.etiketTur = "kapali-e"; }
    else { s.kapali = !oge.acik || !!OBS.sesler[g.hedef]; s.etiket = oge.acik ? T("a.panel.buSahnedeAcik") : T("a.panel.buSahnedeKapali"); s.etiketTur = oge.acik ? "acik-e" : "kapali-e"; }
  }
  if (g.tur === "kaynak") { s.sonuk = !OBS.kaynaklar[g.hedef]; s.etiket = s.sonuk ? T("a.panel.gizli") : T("a.panel.gorunur"); s.etiketTur = s.sonuk ? "kapali-e" : "acik-e"; }
  if (g.tur === "otomasyon" && typeof otoCalisan !== "undefined" && otoCalisan[g.hedef]) { s.aktif = true; s.etiket = T("a.panel.calisiyorAdim", { adim: otoCalisan[g.hedef].adim, toplam: otoCalisan[g.hedef].toplam }); s.gorevOzel = T("a.makro.durdurmakIcinBas"); }
  if (g.tur === "kayanBant") { var kaAcik = !!((V.ekranlar.kayan || {}).acik); s.sonuk = !kaAcik; s.etiket = kaAcik ? T("a.makro.acik") : T("a.panel.kapali"); s.etiketTur = kaAcik ? "acik-e" : "kapali-e"; }
  if (g.tur === "yayin") { s.yanip = OBS.yayin; s.canli = OBS.yayin; s.alt = OBS.yayinYenidenBaglaniyor ? T("a.cokluYayin.hedefDurum.yenidenBaglaniyor") : OBS.yayin ? T("a.panel.durdurmakIcinBasiliTut") : T("a.panel.baslatmakIcinBasiliTut"); }
  if (g.tur === "kayit") { s.yanip = OBS.kayit; s.kayit = OBS.kayit; }
  if (g.tur === "coklu") { var mm = molaMi(); s.aktif = mm; s.etiket = mm ? T("a.makro.acik") : T("a.panel.kapali"); if (mm) s.gorevOzel = T("a.panel.cikmakIcinTekrarBas"); s.etiketTur = mm ? "acik-e" : "kapali-e"; }
  if (g.tur === "filtre") { s.aktif = !!(OBS.filtreAcik && OBS.filtreAcik[g.hedef]); s.etiket = s.aktif ? T("a.makro.acik") : T("a.panel.kapali"); s.etiketTur = s.aktif ? "acik-e" : "kapali-e"; }
  if (g.tur === "gecis") s.aktif = OBS.gecisSecili === g.hedef;
  if (g.tur === "tamEkran") {
    var kam = kameraBul(g.hedef), te2 = tamEkranBilgi();
    if (!kam) { s.sonuk = true; s.etiket = T("a.panel.kameraSec"); s.etiketTur = "kapali-e"; s.gorevOzel = T("a.panel.1SnBasiliTut"); }
    else {
      s.aktif = !!(te2 && te2.kameraUuid === kam.kaynakUuid);
      s.etiket = s.aktif ? T("a.panel.tamEkran") : T("a.panel.normal"); s.etiketTur = s.aktif ? "acik-e" : "kapali-e";
      s.gorevOzel = s.aktif ? T("a.panel.normaleDonmekIcinBas") : T("a.panel.tamEkranOlur", { ad: kam.ad });
    }
  }
  if (g.tur === "sanalKamera") { s.aktif = OBS.sanalKamera; s.etiket = s.aktif ? T("a.makro.acik") : T("a.panel.kapali"); s.etiketTur = s.aktif ? "acik-e" : "kapali-e"; }
  if (g.tur === "studyo") { s.aktif = OBS.studyo; s.etiket = s.aktif ? T("a.makro.acik") : T("a.panel.kapali"); s.etiketTur = s.aktif ? "acik-e" : "kapali-e"; }
  return s;
}
// ---- Mola / başlıyor sayacı düğmede: OBS'te yayında görünen sayaçlı ekranın kalan süresi ----
// Sunucu kalan süreyi (ms) yollar; bitiş zamanı bu cihazın saatiyle hesaplanır, her saniye sadece sayaç yazıları güncellenir.
var sayacBitis = null; // yayındaki sayacın bitiş anı (bu cihazın saatiyle) ya da null
baglanti.on("sayaclar", function (liste) {
  var a = (liste || []).filter(function (s) { return s.yayinda; })[0];
  var yeni = a ? Date.now() + a.kalan : null;
  var degisti = (yeni === null) !== (sayacBitis === null);
  sayacBitis = yeni;
  if (degisti && typeof deckCiz === "function") deckCiz(); else sayacYazilari();
});
function sayacYazi() {
  var k = Math.max(0, Math.round((sayacBitis - Date.now()) / 1000));
  return k === 0 ? T("a.panel.sureDoldu") : Math.floor(k / 60) + ":" + (k % 60 < 10 ? "0" : "") + (k % 60);
}
function sayacYazilari() {
  document.querySelectorAll(".tus-sayac:not(.kayan-sayac):not(.sayim-deger)").forEach(function (e) { if (sayacBitis !== null) e.textContent = sayacYazi(); });
  document.querySelectorAll(".kayan-sayac").forEach(function (e) { if (kayanBitis !== null) e.textContent = kayanSayacYazi(); });
}
// ---- Kayan bant süreli açıldıysa düğmesinde kapanmasına kalan süre (sunucu kalan ms yollar) ----
var kayanBitis = null;
baglanti.on("kayanSure", function (kalan) {
  kayanBitis = kalan == null ? null : Date.now() + kalan;
  if (typeof deckCiz === "function") deckCiz();
});
function kayanSayacYazi() {
  var k = Math.max(0, Math.round((kayanBitis - Date.now()) / 1000));
  return Math.floor(k / 60) + ":" + (k % 60 < 10 ? "0" : "") + (k % 60);
}
function kayanSayacGosterir(d) { return kayanBitis !== null && (d.gorev || {}).tur === "kayanBant" && !!((V.ekranlar.kayan || {}).acik); }
setInterval(function () { sayacYazilari(); gostergeleriGuncelle(); }, 1000);
// ---- Göstergeler (uygulama içi widget'lar): düğme gibi sayfaya konur, boyutlandırılır; basınca bir şey yapmaz ----
var GOSTERGE = { yayinDurumu: 1, bilgisayarDurumu: 1, saat: 1, sayacGosterge: 1 };
var IST = null, istIlkBekleme = 0; // sunucudan 2 sn'de bir gelen OBS istatistikleri
baglanti.on("istatistik", function (s) { IST = s; gostergeleriGuncelle(); });
function sureYaz(ms) { var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; s %= 60; return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s; }
// Gösterge içeriği: ana yazı, alt satırlar ve seviye (iyi / uyari / kotu)
function gostergeIcerik(tur) {
  var s = IST, r = { ana: "", satirlar: [], seviye: "" };
  function esik(v, sari, kirmizi) { return v == null ? "" : v >= kirmizi ? "kotu" : v >= sari ? "uyari" : "iyi"; }
  function kotusu(a, b) { var sira = ["", "iyi", "uyari", "kotu"]; return sira[Math.max(sira.indexOf(a), sira.indexOf(b))]; }
  if (tur === "saat") {
    var t = new Date(); r.ana = (t.getHours() < 10 ? "0" : "") + t.getHours() + ":" + (t.getMinutes() < 10 ? "0" : "") + t.getMinutes();
    if (OBS && OBS.yayin && OBS.yayinBaslangic) r.satirlar.push([T("a.panel.yayinda2"), sureYaz(Date.now() - OBS.yayinBaslangic)]);
    if (OBS && OBS.kayit && OBS.kayitBaslangic) r.satirlar.push([T("a.kutuphane.kayit"), sureYaz(Date.now() - OBS.kayitBaslangic)]);
    return r;
  }
  if (tur === "sayacGosterge") { r.ana = sayacBitis !== null ? sayacYazi() : "—"; if (sayacBitis === null) r.satirlar.push(["", T("a.panel.yayindaSayacYok")]); return r; }
  if (!OBS || baglantiDurum !== "bagli") { r.ana = T("a.ekranlar.obsBagliDegil"); return r; }
  if (!s) {
    // OBS bağlı ama istatistik gelmiyor: büyük ihtimalle program yeni sürüme geçmek için yeniden başlatılmadı
    if (!istIlkBekleme) istIlkBekleme = Date.now();
    r.ana = Date.now() - istIlkBekleme > 6000 ? T("a.panel.bilgiGelmiyor") : T("a.panel.bekleniyor");
    if (Date.now() - istIlkBekleme > 6000) r.satirlar.push(["", T("a.panel.programiKapatipYenidenAc")]);
    return r;
  }
  if (tur === "yayinDurumu") {
    if (!s.yayin) { r.ana = T("a.panel.yayinKapali"); r.satirlar.push([T("a.panel.fps"), s.fps]); return r; }
    if (s.yenidenBaglaniyor) { r.ana = T("a.panel.yenidenBaglaniyor"); r.seviye = "kotu"; return r; }
    r.ana = s.kbps == null ? "…" : s.kbps + " kbps";
    r.satirlar.push([T("a.panel.dusen"), "%" + s.agDusen], [T("a.panel.tikanma"), "%" + s.tikanma], [T("a.panel.fps"), s.fps]);
    r.seviye = kotusu(kotusu(esik(s.agDusen, 1, 5), esik(s.tikanma, 30, 70)), s.kbps === 0 ? "kotu" : "iyi");
    return r;
  }
  // bilgisayarDurumu
  r.ana = "CPU %" + s.cpu;
  r.satirlar.push([T("a.panel.fps"), s.fps], [T("a.panel.cizim"), "%" + s.cizimDusen], [T("a.panel.kodlama"), "%" + s.kodlamaDusen], [T("a.panel.disk"), s.diskGb + " GB"]);
  r.seviye = kotusu(kotusu(esik(s.cpu, 80, 95), esik(s.cizimDusen, 1, 5)), kotusu(esik(s.kodlamaDusen, 1, 5), s.diskGb < 5 ? "kotu" : s.diskGb < 20 ? "uyari" : "iyi"));
  return r;
}
function gostergeDoldur(kutu, tur) {
  var r = gostergeIcerik(tur);
  kutu.className = "gosterge-ic" + (r.seviye ? " " + r.seviye : "");
  kutu.textContent = "";
  kutu.appendChild(el("div", { sinif: "gosterge-ana", metin: String(r.ana) }));
  // Satırlar ızgara: geniş göstergede yan yana iki sütun, dar olanda alt alta (taşmasın diye)
  if (r.satirlar.length) kutu.appendChild(el("div", { sinif: "gosterge-satirlar" }, r.satirlar.map(function (x) { return el("div", { sinif: "gosterge-satir" }, [el("span", { metin: x[0] }), el("b", { metin: String(x[1]) })]); })));
}
function gostergeleriGuncelle() { document.querySelectorAll(".gosterge-ic[data-gtur]").forEach(function (k) { gostergeDoldur(k, k.getAttribute("data-gtur")); }); }
// Sayacı gösteren düğmeler: yayındaki sahnenin düğmesi, mola modu (açıkken) ve mola ±1 dk
function sayacGosterir(d) {
  if (sayacBitis === null || !OBS) return false;
  var g = d.gorev || {};
  return (g.tur === "sahne" && OBS.program === g.hedef) || g.tur === "molaUzat" || g.tur === "molaKisalt" || (g.tur === "coklu" && molaMi());
}
// parlakMi (renk açık mı) ortak.js'te: tema rengi sayfa yüklenirken ondan önce kullanılıyor (H. 0.5.2)
// Kullanıcının düğme rengini taşıyan küçük kutu (liste satırı, palet): zemin veri rengi (--renk), yazı/simge okunur renkte (.dugme-rengi, parcalar.css)
function dugmeRengi(kutu, renk, cocuk) {
  kutu.classList.add("dugme-rengi"); kutu.classList.toggle("koyu-yazi", parlakMi(renk)); kutu.style.setProperty("--renk", renk);
  (cocuk || []).forEach(function (c) { if (c) kutu.appendChild(c); });
  return kutu;
}

function sayfalariCiz() {
  var k = $("sayfalar"); k.innerHTML = "";
  var gorunen = gorunurSayfalar(); // bu cihaza sayfa atanmışsa sadece onlar
  gorunen.forEach(function (p) {
    var b = el("button", { sinif: p.id === aktifSayfa ? "secili" : "", metin: p.ad, onclick: function () { // parca-istisna: sayfa sekme şeridi
      sayfayaGit(p.id);
    } });
    k.appendChild(b);
  });
  var sec = k.querySelector(".secili"); if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: "nearest", inline: "nearest" });
  if (typeof modSeritCiz === "function") modSeritCiz();
  if (typeof altCubukCiz === "function") altCubukCiz(); // alttaki 3 parçalı gezinme çubuğu (gezinme.js)
}
// Sayfanın rengi: Düzenleyici'den seçilir; seçilmemişse sırasına göre birbirinden ayrı bir renk
var SAYFA_RENKLERI = HAZIR_RENKLER.sayfa;
function sayfaRengi(p) {
  if (p.renk) return p.renk;
  var i = V.sayfalar.indexOf(p); return SAYFA_RENKLERI[(i < 0 ? 0 : i) % SAYFA_RENKLERI.length];
}
// Rengi seçilmemiş (sıraya göre renk alan) sayfaların rengini sabitler: sıra değişince ya da sayfa silinince renkler kaymasın
function sayfaRenkleriniSabitle() { V.sayfalar.forEach(function (s) { if (!s.renk) s.renk = sayfaRengi(s); }); }
// Yeni sayfa için başka sayfada kullanılmayan ilk renk
function bosSayfaRengi(haric) {
  var kullanilan = V.sayfalar.filter(function (s) { return s !== haric; }).map(function (s) { return sayfaRengi(s).toLowerCase(); });
  return SAYFA_RENKLERI.filter(function (r) { return kullanilan.indexOf(r.toLowerCase()) < 0; })[0] || SAYFA_RENKLERI[V.sayfalar.length % SAYFA_RENKLERI.length];
}
// Sayfanın arka planı (panelde ve Düzenleyici'deki çerçevede aynı): kendi resmi varsa o (üstüne karartma, düğmeler
// okunsun diye); yoksa sayfa renginin hafif tonu. p.zeminRenk === false ise düz zemin.
function sayfaZemini(p) {
  if (!p) return "";
  if (typeof p.arka === "string" && /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/.test(p.arka)) {
    var k = (p.arkaKoyuluk == null ? 45 : Math.max(0, Math.min(85, +p.arkaKoyuluk || 0))) / 100;
    return "linear-gradient(rgba(0,0,0," + k + "),rgba(0,0,0," + k + ")), url(" + JSON.stringify(p.arka) + ") center / cover no-repeat"; // tasarim-istisna: hesaplanan ya da veri rengi
  }
  if (p.zeminRenk === false) return "";
  var r = sayfaRengi(p);
  if (!/^#[0-9a-f]{3,8}$/i.test(r)) return "";
  return "linear-gradient(180deg, color-mix(in srgb, " + r + " 24%, var(--zemin)), color-mix(in srgb, " + r + " 7%, var(--zemin)))";
}
// Arka plan dosyasını saklanacak hale getirir. Sabit resim: en fazla 1280 px JPEG'e küçültülür.
// Hareketli resim (GIF / WebP / APNG) 600 KB'a kadar olduğu gibi saklanır; daha büyüğü sabit resme çevrilir
// (ayarlar bütün cihazlara birlikte gittiği için büyük dosya her kayıtta telefonu yorar).
var ARKA_HAREKETLI_SINIR = 600 * 1024;
function arkaPlanHazirla(dosya, sonra) {
  var hareketliOlabilir = /^image\/(gif|webp|apng)$/.test(dosya.type);
  if (hareketliOlabilir && dosya.size <= ARKA_HAREKETLI_SINIR) {
    var o = new FileReader();
    o.onload = function () { sonra(String(o.result), null); };
    o.onerror = function () { toast(T("a.panel.resimOkunamadi")); };
    return o.readAsDataURL(dosya);
  }
  var url = URL.createObjectURL(dosya), im = new Image();
  im.onload = function () {
    var olcek = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
    var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * olcek)); c.height = Math.max(1, Math.round(im.naturalHeight * olcek));
    var g = c.getContext("2d"); g.fillStyle = "#0b0e0f"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); // tasarim-istisna: hesaplanan ya da veri rengi
    URL.revokeObjectURL(url);
    try {
      sonra(c.toDataURL("image/jpeg", 0.82), hareketliOlabilir && dosya.type === "image/gif"
        ? T("a.panel.hareketliResimBuyuk", { boyut: (dosya.size / 1048576).toFixed(1) }) : null);
    } catch (e) { toast(T("a.panel.buResimKullanilamadi")); }
  };
  im.onerror = function () { toast(T("a.panel.resimOkunamadi")); };
  im.src = url;
}
// Sayfa değişince ortada kısa süre adı: dokunmayı engellemez, art arda kaydırınca anında güncellenir
var sayfaAdiZ = null;
function sayfaAdiGoster() {
  var p = sayfa(), e = $("sayfaAdi"); if (!p || gorunurSayfalar().length < 2) return;
  e.textContent = p.ad; e.style.setProperty("--renk", sayfaRengi(p));
  e.classList.add("acik"); clearTimeout(sayfaAdiZ);
  sayfaAdiZ = setTimeout(function () { e.classList.remove("acik"); }, 550);
}
function sayfayaGit(id) {
  var gorevKilit = cihazGorevi();
  if (gorevKilit && gorevKilit.kilit && gorevKilit.sayfa && id !== gorevKilit.sayfa) return; // bu cihaz tek sayfaya kilitli
  // Düğme öbür bölümün (yayın ↔ makro) sayfasına götürüyorsa o bölüme geçilir
  var hedefSayfa = V.sayfalar.filter(function (p) { return p.id === id; })[0];
  if (hedefSayfa && sayfaTuru(hedefSayfa) !== panelTuru && !cihazSayfaListesi(buCihazKaydi()).length) {
    panelTuruAyarla(sayfaTuru(hedefSayfa)); aktifSayfa = id; menuSecimiGuncelle(); deckCiz(); return;
  }
  var gorunenIds = gorunurSayfalar().map(function (p) { return p.id; });
  if (gorunenIds.indexOf(id) < 0) return; // bu cihaza atanmamış sayfa
  var i = gorunenIds.indexOf(aktifSayfa), j = gorunenIds.indexOf(id);
  if (i === j) return;
  kayYon = j > i ? 1 : -1; aktifSayfa = id; seciliTus = null; deckCiz();
}
function sayfaKaydir(yon) {
  var ids = gorunurSayfalar().map(function (p) { return p.id; }), i = ids.indexOf(aktifSayfa) + yon;
  if (i < 0 || i >= ids.length) { $("izgara").classList.remove("sinir"); void $("izgara").offsetWidth; $("izgara").classList.add("sinir"); return; }
  sayfayaGit(ids[i]);
}
// Parmakla sola/sağa kaydırınca sayfa değişir (düzenleme modunda kapalı: orada sürükleme var)
(function () {
  var sx = null, sy = 0, st = 0, alanEl = $("bolum-deck");
  alanEl.addEventListener("touchstart", function (e) {
    // Kontrol (tekerlek, kaydırıcı, topuz, medya süre çubuğu, dokunmatik yüzey) üstünden başlayan hareket kontrolündür: sayfa değişmez
    if (duzenleme || e.touches.length > 1 || (e.target.closest && e.target.closest(".kontrol, .topuz, .p-medya-cubuk, .p-dokunmatik-panel, .p-pn-ekranlar"))) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  alanEl.addEventListener("touchend", function (e) {
    if (sx == null || duzenleme) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 700) { sonKaydirma = Date.now(); sayfaKaydir(dx < 0 ? 1 : -1); }
  });
})();
var sonKaydirma = 0;

// Panel her durum mesajında yeniden çizilir; yanıp sönen düğme ve noktalar her seferinde baştan başlayıp sıçramasın diye
// hepsi aynı saate göre (sayfa açıldığından beri geçen süre) hareketin ortasından devam eder. Süreler tasarim.css'ten okunur.
function nabizEsitle(tus) {
  var st = getComputedStyle(document.documentElement), sure = function (ad, yedek) { var v = st.getPropertyValue(ad).trim(); var n = parseFloat(v); return n > 0 ? (/ms$/.test(v) ? n : n * 1000) : yedek; };
  var t = performance.now(), nabiz = sure("--sure-nabiz", 1200), yavas = sure("--sure-nabiz-yavas", 1600);
  if (tus.classList.contains("yanip")) yerlestir(tus, { gecikme: -(t % nabiz) });
  else if (tus.classList.contains("kapali")) yerlestir(tus, { gecikme: -(t % yavas) });
  Array.prototype.forEach.call(tus.querySelectorAll(".tus-rozet i"), function (n) { yerlestir(n, { gecikme: -(t % nabiz) }); });
}
// Kaydırma konumu: ızgara boşaltılınca (aşağıda izgaraBoyutla ölçü okurken içerik kısa kalır) tarayıcı #bolum-deck'in kaydırmasını
// 0'a atıyordu; her durum değişikliğinde (kayan bant, OBS durumu, geri bildirim…) panel başa dönüyordu. Aynı sayfa yeniden
// çizilirken konum korunur; başka sayfaya geçilince baştan başlar.
var deckSonSayfa = null;
function deckCiz() {
  if (basiliTutuluyor) { bekleyenCizim = true; return; }
  var deckKap = $("bolum-deck"), ayniSayfa = deckSonSayfa === aktifSayfa, deckKay = deckKap.scrollTop;
  try { deckCizIc(); } finally {
    if (ayniSayfa && deckKay) deckKap.scrollTop = deckKay;
    deckSonSayfa = aktifSayfa;
  }
}
function deckCizIc() {
  if (typeof denemeEskiKareleriKaldir === "function") denemeEskiKareleriKaldir();
  try { localStorage.setItem("yongastream_sayfa", aktifSayfa); } catch (e) {}
  sayfalariCiz();
  var sy = sayfa(), zm = sayfaZemini(sy);
  // Düğme sayfası zemini desenli (P3): sayfa renginin tonu düz zemin olmasın, üstünde desen (motor .desenli). Sayfanın kendi
  // resmi varsa desen yok; ton yoksa (düz zemin) sayfanın arkasındaki genel desen zaten görünür (iki desen üst üste binmesin).
  // Sayfa deseni (P3, Düzenleyici → sayfa → Desen): "tema" temanın deseni, "yok" desensiz (düz zemin), motif adı o motifin karosu.
  var desen = sy && sy.desen && SAYFA_DESENLERI.indexOf(sy.desen) >= 0 ? sy.desen : "tema", motifli = motifDesen(desen);
  if (desen === "yok" && !zm && !(sy && sy.arka)) zm = "var(--zemin)";
  if (motifli && !zm) zm = "var(--zemin)";
  yerlestir($("bolum-deck"), { zemin: zm, "--desen-cini": motifli, "--desen-boy": motifli ? "calc(48 * var(--uc))" : null });
  $("bolum-deck").classList.toggle("desenli", !!zm && desen !== "yok" && !(sy && sy.arka));
  // Dokunmatik yüzey sayfası (E; dokunmatik-panel.js): ızgara yok, bütün alan yüzey; panel yerindeyse yeniden kurulmaz (klavye kapanmasın)
  // Pencereler paneli (L; pencereler-paneli.js) de aynı yoldan: ızgara yok, panel yerindeyse yeniden kurulmaz (liste kendisi güncellenir)
  var izg = $("izgara"), dpSayfa = typeof dokunmatikSayfasiCiz === "function" && dokunmatikSayfasiCiz(izg, sy);
  if (typeof pencerelerSayfasiCiz === "function" && pencerelerSayfasiCiz(izg, sy)) dpSayfa = true;
  if (!dpSayfa) izg.innerHTML = "";
  izg.classList.remove("p-grup-alani"); // grup çerçevesinin başlık payı (aşağıda, sadece düğme ızgarasında)
  $("bolum-deck").classList.toggle("duzenleme", duzenleme);
  $("bittiDugme").classList.toggle("gizli", !duzenleme);
  izgaraBoyutla();
  if (dpSayfa) {
    if (kayYon) { izg.classList.remove("kay-ileri", "kay-geri"); void izg.offsetWidth; izg.classList.add(kayYon > 0 ? "kay-ileri" : "kay-geri"); kayYon = 0; sayfaAdiGoster(); }
    return;
  }
  var bc = buCihazDurumu(), yerler = bc ? sayfaYerleri(bc.duzen, sayfa()) : null;
  var sutun = bc ? bc.duzen.sutun : V.izgara[cihazTuru()].sutun;
  // Grup çerçeveleri (Topuz 2; Parca.grupCercevesi): önce, arkada; içindekiler kendi yerlerinde üstte çizilir. Düzeni olmayan
  // (cihazı tanımlı değil, sıralı akış) görünümde çerçeve çizilmez. İlk satırda çerçeve varsa üstte başlık payı.
  var grupUst = false;
  if (yerler) sayfa().dugmeler.forEach(function (d) {
    var gy = grupMu(d) && yerler[d.id]; if (!gy) return;
    if (gy.y === 0) grupUst = true;
    izg.appendChild(Parca.grupCercevesi({ baslik: d.yazi, oz: { "data-grup": d.id },
      konum: { "grid-column": (gy.x + 1) + " / span " + gy.w, "grid-row": (gy.y + 1) + " / span " + gy.h } }));
  });
  izg.classList.toggle("p-grup-alani", grupUst);
  sayfa().dugmeler.forEach(function (d) {
    if (grupMu(d)) return; // çerçeve yukarıda çizildi
    if (yerler && !yerler[d.id]) return; // bu cihazın düzeninde yok
    var s = tusDurumu(d), w = Math.min(d.w || 1, sutun), gs = geriSayim[d.id];
    if (typeof programIsigi === "function") s.program = programIsigi(d); // program-isigi.js: açtığı program açık / önde
    var konum = yerler ? { "grid-column": (yerler[d.id].x + 1) + " / span " + yerler[d.id].w, "grid-row": (yerler[d.id].y + 1) + " / span " + yerler[d.id].h }
                       : { "grid-column": "span " + w, "grid-row": "span " + (d.h || 1) };
    var resimli = !!d.resim, tam = resimli && d.resimTam;
    var simgeAdi = d.simge;
    if (s.kapali && d.simge === "mikrofon") simgeAdi = "mikrofonKapali";
    else if (s.kapali && d.simge === "ses") simgeAdi = "sesKapali";
    var gorsel = resimli ? el("img", { sinif: "tus-resim", src: d.resim, alt: "" }) : simge(simgeAdi);
    // Medya düğmesi (O7): içinde gerçek düğmeler ve süre çubuğu var, kendisi düğme değil (div, role=group)
    // Bölünmüş düğme (5b): içinde 2/4/6 ayrı küçük düğme (bolunmus.js); kendi görevi kullanılmaz
    var bolTek = typeof bolunmusMu === "function" && bolunmusMu(d);
    if (bolTek) s = {};
    var medyaTek = !bolTek && typeof medyaTekMi === "function" && medyaTekMi(d);
    // Görevler düğmesi (O10a): içinde maddeler (her biri düğme) ve "+" var; kendisi düğme değil
    var gorevTek = !bolTek && typeof gorevListesiMi === "function" && gorevListesiMi(d);
    // Sanal topuz (O6): içinde topuz ve düğmeler var (topuz.js)
    var topuzTek = !bolTek && typeof topuzMu === "function" && topuzMu(d);
    // Görev çubuğu (5. iş): içinde tek düğme var, basınca Bilgisayar sayfası (widgetlar.js)
    var cubukTek = !bolTek && typeof gorevCubuguMu === "function" && gorevCubuguMu(d);
    var icliTek = medyaTek || gorevTek || topuzTek || cubukTek || bolTek;
    var tus = Parca.panelDugmesi({ dugme: d, durum: s, gorsel: gorsel, kap: icliTek ? "div" : "button", sinif: seciliTus === d.id ? "secili-tus" : "", konum: konum, tur: (d.gorev || {}).tur === "makro" ? "makro" : null,
      etiket: d.yazi + (d.basiliTut ? " (" + T("a.panel.basiliTutKucuk") + ")" : "") + (d.gecikme ? " (" + T("a.panel.snGeriSayim", { sayi: d.gecikme }) + ")" : ""),
      oz: { "data-id": d.id } });
    // Tekerlek / kaydırıcı: simgenin yerine çevrilen / sürüklenen görsel
    var kontrolEl = null;
    if (!bolTek && KONTROL_GOREV[(d.gorev || {}).tur] && typeof kontrolGorseli === "function") {
      var kw = yerler ? yerler[d.id].w : w, kh = yerler ? yerler[d.id].h : (d.h || 1);
      kontrolEl = kontrolGorseli(d.gorev.tur, sonKare * kw + 10 * (kw - 1), sonKare * kh + 10 * (kh - 1));
      tus.replaceChild(kontrolEl, gorsel); tus.classList.add("kontrol");
    }
    // Tek sayaç düğmesi: simge ve ad yerine "−" · ad + değer · "+" (sayaclar.js)
    var sayimTek = !bolTek && typeof sayimTekMi === "function" && sayimTekMi(d);
    if (sayimTek) {
      var sw = yerler ? yerler[d.id].w : w, sh = yerler ? yerler[d.id].h : (d.h || 1), dikey = sw === 1 && sh >= 2;
      tus.textContent = ""; if (tam) tus.appendChild(gorsel); sayimTekIcerik(d, dikey).forEach(function (c) { tus.appendChild(c); });
      tus.classList.add("sayim-tek"); if (dikey) tus.classList.add("dikey");
      tus.setAttribute("aria-label", T("a.panel.sayaciEtiket", { ad: d.yazi }));
    }
    if (medyaTek) {
      tus.textContent = ""; if (tam) tus.appendChild(gorsel); tus.appendChild(medyaParcasi(d, false));
      tus.classList.add("medya-tus"); tus.setAttribute("role", "group"); tus.setAttribute("aria-label", d.yazi || T("sunucu.bolum.medya"));
    }
    if (topuzTek) {
      var tw = yerler ? yerler[d.id].w : w, th = yerler ? yerler[d.id].h : (d.h || 1);
      tus.textContent = ""; if (tam) tus.appendChild(gorsel);
      tus.appendChild(topuzParcasi(d, sonKare * tw + 10 * (tw - 1), sonKare * th + 10 * (th - 1), !duzenleme));
      tus.classList.add("topuz-tus"); tus.setAttribute("role", "group"); tus.setAttribute("aria-label", d.yazi || T("sunucu.bolum.topuz"));
    }
    if (bolTek) {
      var bolW = yerler ? yerler[d.id].w : w, bolH = yerler ? yerler[d.id].h : (d.h || 1);
      tus.textContent = ""; if (tam) tus.appendChild(gorsel);
      tus.appendChild(bolunmusParcasi(d, sonKare * bolW + 10 * (bolW - 1), sonKare * bolH + 10 * (bolH - 1), !!duzenleme));
      tus.classList.add("medya-tus"); tus.setAttribute("role", "group"); tus.setAttribute("aria-label", d.yazi || T("a.panel.bolunmusDugme"));
    }
    if (cubukTek) {
      tus.textContent = ""; if (tam) tus.appendChild(gorsel); tus.appendChild(gorevCubuguParcasi(d, !!duzenleme));
      tus.classList.add("medya-tus"); tus.setAttribute("role", "group"); tus.setAttribute("aria-label", d.yazi || T("h.genel.gorevCubugu"));
    }
    if (gorevTek) {
      tus.textContent = ""; if (tam) tus.appendChild(gorsel); tus.appendChild(gorevParcasi(d, false));
      tus.classList.add("medya-tus"); tus.setAttribute("role", "group"); tus.setAttribute("aria-label", d.yazi || T("a.panel.gorevler"));
    }
    if (sayacGosterir(d)) tus.appendChild(el("span", { sinif: "tus-sayac", metin: sayacYazi(), "aria-live": "off" }));
    if (kayanSayacGosterir(d)) tus.appendChild(el("span", { sinif: "tus-sayac kayan-sayac", metin: kayanSayacYazi(), "aria-live": "off" }));
    var sayimVar = typeof sayimGosterir === "function" && sayimGosterir(d);
    if (sayimVar) tus.appendChild(el("span", { sinif: "tus-sayac sayim-deger", "data-sayim": d.gorev.hedef, metin: sayimDegerYazi(d.gorev.hedef), "aria-live": "off" }));
    // "Görev tamamlandı" düğmesinde tamamlanan / toplam (listeler.js)
    var listeKalanVar = typeof listeKalanGosterir === "function" && listeKalanGosterir(d);
    if (listeKalanVar) { tus.appendChild(el("span", { sinif: "tus-sayac liste-kalan", "data-liste": d.gorev.hedef, metin: listeKalanYazi(d.gorev.hedef), "aria-live": "off" })); sayimVar = true; }
    if (GOSTERGE[(d.gorev || {}).tur]) { var gk = el("div", { "data-gtur": d.gorev.tur }); gostergeDoldur(gk, d.gorev.tur); tus.classList.add("gosterge"); tus.appendChild(gk); }
    // Boyut sınıfı: küçük düğmede yazılar ve etiketler sadeleşir (dar telefonlar)
    var bw = sonKare * (yerler ? yerler[d.id].w : w) + 10 * ((yerler ? yerler[d.id].w : w) - 1), bh = sonKare * (yerler ? yerler[d.id].h : (d.h || 1));
    var enKisa = Math.min(bw, bh), kucuk = enKisa < 118, cokKucuk = enKisa < 84;
    if (kucuk) tus.classList.add("kucuk");
    if (cokKucuk) tus.classList.add("cok-kucuk");
    if (kucuk && s.gorevOzel) s.gorevOzel = T("a.panel.cikisTekrarBas");
    if (kucuk && s.etiket && !s.sahne) s.etiket = (s.etiket === T("a.panel.gorunur") ? T("a.makro.acik") : s.etiket === T("a.panel.gizli") ? T("a.panel.gizli") : s.etiket);
    if (s.alt && (d.w || 1) * (d.h || 1) > 1) tus.appendChild(el("span", { sinif: "alt", metin: s.alt }));
    else if (s.gorevOzel && !cokKucuk) tus.appendChild(el("span", { sinif: "gorev-yazi ozel", metin: s.gorevOzel }));
    else if (!kucuk && !(enKisa < 150 && ayarVarMi(d) && (s.etiket || s.kapali)) && gorevYazisiAcik() && GOREV_KISA[(d.gorev || {}).tur] && !s.kayit && !sayacGosterir(d) && !kayanSayacGosterir(d) && !sayimVar) tus.appendChild(el("span", { sinif: "gorev-yazi", metin: GOREV_KISA[d.gorev.tur] }));
    if (s.sahne && !s.aktif && OBS && OBS.program && gorunumAl("soluk") && !d.resim) tus.classList.add("sahne-pasif");
    if (sonBasilan && sonBasilan.id === d.id && Date.now() - sonBasilan.zaman < 1200) tus.appendChild(el("span", { sinif: "onay-isaret", metin: sonBasilan.metin }));

    if (s.canli && canliYeri() !== "ust") {
      // Yayındayken düğme baştan kurulur: büyük süre, simge, altta büyük talimat; durum rozeti "CANLI" (aşağıda)
      tus.classList.add("canli-mod");
      Array.prototype.slice.call(tus.childNodes).forEach(function (n) { if (!n.classList || !n.classList.contains("kilit")) n.remove(); });
      tus.appendChild(el("span", { sinif: "canli-sure canli-buyuk", metin: canliSureYazi() }));
      tus.appendChild(simge(d.simge));
      tus.appendChild(el("span", { sinif: "canli-talimat", metin: d.basiliTut ? T("a.panel.durdurmakIcinBasiliTut2") : T("a.panel.durdurmakIcinDokun") }));
    }
    if (ayarVarMi(d) && !d.basiliTut) tus.classList.add("ayarli");
    if (ayarVarMi(d) && !d.basiliTut) tus.appendChild(el("span", { sinif: "ayar-isaret", title: T("a.panel.ayarlarIcin1Sn"), "aria-hidden": "true" }, [simge("ayar")]));
    tusRozetleriEkle(tus, d, s, kucuk, cokKucuk, !!gs);
    if (gs) tus.appendChild(el("span", { sinif: "sayac-ust", id: "gs-" + d.id }, [el("b", { metin: String(gs.kalan) }), el("small", { metin: T("a.panel.iptalIcinDokun") })]));
    var dolum = el("span", { sinif: "dolum" }); tus.appendChild(dolum);
    // Sırala modunda tekerlek de düğme gibi taşınır; normalde çevrilir
    if (kontrolEl && !duzenleme) kontrolOlaylari(tus, d, kontrolEl);
    else if (sayimTek && !duzenleme) sayimOlaylari(tus, d, dolum);
    else if (icliTek && !duzenleme) { /* kendi düğmeleri (Parca.medyaKontrol, Parca.gorevListesi, Parca.gorevCubugu) */ }
    else tusOlaylari(tus, d, dolum);
    nabizEsitle(tus);
    izg.appendChild(tus);
  });
  yerlestir(izg, { satirBoyu: null });
  if (!izg.querySelector(".tus")) {
    yerlestir(izg, { satirBoyu: "auto" });
    // Boş panel (Ş8): kaya resmi, kısa başlık, tek "Düğme ekle" (tanım yazabilen cihazda; Normal/Kilitli cihazda düğmesiz)
    var yazabilir = baglanti.kimlik && (baglanti.kimlik.yerel || baglanti.kimlik.tanim);
    var bosD = Parca.bos({ simge: "izgara", baslik: T("a.panel.buSayfadaHenuzDugme"),
      dugme: yazabilir && typeof dugmeEkle === "function" ? { ekleme: true, yazi: T("a.ayarPanelleri.yeniDugme"), tikla: dugmeEkle } : null });
    izg.appendChild(bosD);
  }
  if (kayYon) { izg.classList.remove("kay-ileri", "kay-geri"); void izg.offsetWidth; izg.classList.add(kayYon > 0 ? "kay-ileri" : "kay-geri"); kayYon = 0; sayfaAdiGoster(); }
}

// ---- Durum rozetleri (TASARIM.md 7e): tek kalıp, sol üstte; basılı tut / geri sayım bilgisi aynı kalıpla sağ üstte ----
// Rozet türü sadece durum rengini seçer (yayinda, onizleme, kayit, kapali, acik, notr). Düğmenin rengi ve resmi değişmez.
var ETIKET_ROZET = { "yayinda-e": "yayinda", "onizleme-e": "onizleme", "acik-e": "acik", "kapali-e": "notr" };
function tusRozetleriEkle(tus, d, s, kucuk, cokKucuk, geriSayimda) {
  var sol = [], sag = [];
  if (tus.classList.contains("canli-mod")) sol.push(Parca.tusRozet(T("h.genel.canli"), "yayinda", true));
  else {
    if (s.etiket) {
      if (s.sahne) sol.push(Parca.tusRozet(cokKucuk ? T("h.genel.canli") : String(s.etiket).replace(/^●\s*/, ""), "yayinda", true));
      else sol.push(Parca.tusRozet(s.etiket, ETIKET_ROZET[s.etiketTur] || (s.aktif ? "acik" : "notr")));
    }
    if (s.kapali && !/KAPALI/.test(s.etiket || "")) sol.push(Parca.tusRozet(T("a.panel.kapali"), "kapali"));
    if (s.kayit) sol.push(Parca.tusRozet([kucuk ? "" : T("a.panel.kayit"), el("span", { sinif: "kayit-sure", metin: kayitSureYazi() })], "kayit", true));
    if ((d.gecikme || d.basiliTut) && !geriSayimda) {
      var r = Parca.tusRozet([d.basiliTut ? simge("el") : null, d.basiliTut ? T("a.panel.tutSure", { sn: d.tutSure || 1 }) : null, d.basiliTut && d.gecikme ? el("span", { sinif: "ayrac" }) : null,
        d.gecikme ? simge("kronometre") : null, d.gecikme ? (kucuk ? T("a.ortak.snKisa", { sayi: d.gecikme }) : T("a.ortak.snSonraKisa", { sayi: d.gecikme })) : null], "bilgi");
      r.title = (d.basiliTut ? T("a.panel.snBasiliTut", { sayi: d.tutSure || 1 }) : "") + (d.basiliTut && d.gecikme ? T("a.panel.sonra") : "") + (d.gecikme ? T("a.panel.snGeriSayim", { sayi: d.gecikme }) : "");
      sag.push(r);
    }
  }
  // Tek satır: durumlar solda, basılı tut bilgisi sağa yaslı (sığmazsa alt satıra iner, üst üste binmez)
  sag.forEach(function (r) { r.classList.add("sagda"); });
  if (sol.length || sag.length) { tus.appendChild(el("span", { sinif: "tus-rozetler" }, sol.concat(sag))); tus.classList.add("ust-rozetli"); }
}

// ---- Geri sayımlı düğmeler ----
var geriSayim = {};
function tetikle(d) {
  if (!(d.gecikme > 0)) return calistir(d);
  var g = { kalan: d.gecikme };
  g.z = setInterval(function () {
    g.kalan--; titret(10);
    var n = document.getElementById("gs-" + d.id);
    if (g.kalan <= 0) { clearInterval(g.z); delete geriSayim[d.id]; titret(40); calistir(d); deckCiz(); return; }
    if (n) n.firstChild.textContent = g.kalan;
  }, 1000);
  geriSayim[d.id] = g;
  kayitEkle("bilgi", d.yazi + ": " + d.gecikme + " sn geri sayım başladı");
  deckCiz();
}
function geriSayimIptal(d) {
  var g = geriSayim[d.id]; if (!g) return false;
  clearInterval(g.z); delete geriSayim[d.id];
  kayitEkle("uyari", d.yazi + ": geri sayım iptal edildi"); toast(T("a.panel.iptalEdildi")); deckCiz();
  return true;
}

// Basılı tutulurken ekran yeniden çizilmez (gelen değişiklik bekletilir, tutma bitince uygulanır)
var basiliTutuluyor = false, bekleyenCizim = false;
function tutmaBitti() { if (!basiliTutuluyor) return; basiliTutuluyor = false; if (bekleyenCizim) { bekleyenCizim = false; setTimeout(deckCiz, 0); } }
// Basılı tutma dolumu: "basılı tut" düğmeleri ve tek sayaç düğmesinin ortası aynı görünür (oran 0: temizle)
// Basılı tutma parıltısı: panel.css .tus.tut-parilti / .uzun-parilti, güç --tut (0..1); parilti(tus) temizler
function parilti(tus, tur, oran) {
  tus.classList.toggle("tut-parilti", tur === "tut" && !!oran); tus.classList.toggle("uzun-parilti", tur === "uzun" && !!oran);
  if (oran) tus.style.setProperty("--tut", oran.toFixed(3)); else tus.style.removeProperty("--tut");
}
function tutmaGoster(tus, dolum, oran) {
  yerlestir(dolum, { en: oran ? (oran * 100) + "%" : 0 });
  parilti(tus, "tut", oran);
}
function efekt(tus, e) {
  var r = tus.getBoundingClientRect(), b = Math.max(r.width, r.height);
  var dl = el("span", { sinif: "dalga", yer: { en: b, boy: b, sol: e.clientX - r.left - b / 2, ust: e.clientY - r.top - b / 2 } });
  tus.appendChild(dl); setTimeout(function () { dl.remove(); }, 520);
  tus.classList.remove("basildi"); void tus.offsetWidth; tus.classList.add("basildi");
}
function tusOlaylari(tus, d, dolum) {
  var zaman = null, basla = 0;
  var sur = { aktif: false, x: 0, y: 0, z: null, hedef: null, oldu: false, id: null };
  function tutmaIptal() { if (zaman) { cancelAnimationFrame(zaman); zaman = null; } yerlestir(dolum, { en: 0 }); parilti(tus); tutmaBitti(); }
  function surukBasla() {
    sur.aktif = true; titret(20); tus.classList.add("surukleniyor");
    try { tus.setPointerCapture(sur.id); } catch (x) {}
  }
  var uzun = null;
  function uzunIptal() { if (uzun) { cancelAnimationFrame(uzun); uzun = null; yerlestir(dolum, { en: 0 }); parilti(tus); tutmaBitti(); } }
  // Kesme işareti ("Burayı kes"): parmak düğmedeyken OBS'teki katman görünür, kalkınca kapanır
  var kesMi = (d.gorev || {}).tur === "kesIsareti", kesBasili = false;
  function kesBas(id) {
    if (kesBasili) return;
    kesBasili = true; basiliTutuluyor = true; titret(20); tus.classList.add("kes-basili");
    try { tus.setPointerCapture(id); } catch (x) {}
    komutGonder("kesIsareti", { acik: true, katman: (d.gorev || {}).katman !== false }, T("a.ekranlar.kesmeIsareti")).then(function (s) {
      if (s.isaret) kayitEkle("bilgi", T("a.panel.kesmeNoktasi"), s.isaret.sure);
      if (s.eklendi) toast(T("a.panel.kesmeIsaretiBuSahneye"));
    }, function () {});
  }
  function kesBirak() {
    if (!kesBasili) return;
    kesBasili = false; tus.classList.remove("kes-basili"); tutmaBitti();
    baglanti.komut("kesIsareti", { acik: false, katman: (d.gorev || {}).katman !== false }).then(function (s) {
      if (s && s.isaret) geriBildirim(d, s.isaret.sure + " ✓");
    }, function () {});
  }
  tus.addEventListener("pointerdown", function (e) {
    efekt(tus, e);
    if (kesMi && !duzenleme) { e.preventDefault(); kesBas(e.pointerId); return; }
    if (!duzenleme && !d.basiliTut && !geriSayim[d.id]) {
      // Parmağı oynatmadan 1 saniye basılı tutunca ayar menüsü açılır (ayarı olan düğmelerde)
      sur.x = e.clientX; sur.y = e.clientY; sur.id = e.pointerId;
      if (!ayarVarMi(d)) return;
      var bas0 = performance.now();
      basiliTutuluyor = true;
      var adim2 = function (t) {
        if (!uzun) return;
        var oran = Math.min(1, (t - bas0) / 1000);
        if (oran > 0.25) { yerlestir(dolum, { en: ((oran - 0.25) / 0.75 * 100) + "%" }); parilti(tus, "uzun", oran); }
        if (oran >= 1) { uzun = null; yerlestir(dolum, { en: 0 }); parilti(tus); sur.oldu = true; titret(30); tutmaBitti(); ayarMenusu(d); return; }
        uzun = requestAnimationFrame(adim2);
      };
      uzunIptal(); uzun = requestAnimationFrame(adim2);
      return;
    }
    if (duzenleme) {
      sur.x = e.clientX; sur.y = e.clientY; sur.oldu = false; sur.id = e.pointerId;
      clearTimeout(sur.z); sur.z = setTimeout(surukBasla, 250);
      return;
    }
    if (!d.basiliTut || geriSayim[d.id]) return;
    e.preventDefault();
    basiliTutuluyor = true;
    basla = performance.now(); titret(10);
    var adim = function (t) {
      var oran = Math.min(1, (t - basla) / ((d.tutSure || 1) * 1000));
      tutmaGoster(tus, dolum, oran);
      if (oran >= 1) { zaman = null; yerlestir(dolum, { en: 0 }); parilti(tus); titret(40); tutmaBitti(); tetikle(d); return; }
      zaman = requestAnimationFrame(adim);
    };
    zaman = requestAnimationFrame(adim);
  });
  tus.addEventListener("pointermove", function (e) {
    if (uzun && Math.hypot(e.clientX - sur.x, e.clientY - sur.y) > 10) uzunIptal();
    if (!duzenleme) return;
    var dx = e.clientX - sur.x, dy = e.clientY - sur.y;
    if (!sur.aktif) {
      if (Math.hypot(dx, dy) > 8) { if (e.pointerType === "mouse" && e.buttons) { clearTimeout(sur.z); surukBasla(); } else clearTimeout(sur.z); }
      if (!sur.aktif) return;
    }
    yerlestir(tus, { kaydir: "translate(" + dx + "px," + dy + "px) scale(1.05)" });
    var hedef = document.elementsFromPoint(e.clientX, e.clientY).filter(function (x) {
      return x !== tus && x.classList && x.classList.contains("tus") && x.dataset.id;
    })[0] || null;
    if (sur.hedef && sur.hedef !== hedef) sur.hedef.classList.remove("hedef");
    sur.hedef = hedef; if (hedef) hedef.classList.add("hedef");
  });
  function surukBitir(birak) {
    clearTimeout(sur.z);
    if (!sur.aktif) return;
    sur.aktif = false; sur.oldu = true;
    var bcD = buCihazDurumu();
    if (birak && sur.hedef && bcD) {
      var yl = sayfaYerleri(bcD.duzen, sayfa()), a1 = yl[d.id], a2 = yl[sur.hedef.dataset.id];
      if (a1 && a2) {
        var k1 = { x: a2.x, y: a2.y, w: a1.w, h: a1.h }, k2 = { x: a1.x, y: a1.y, w: a2.w, h: a2.h };
        var gecici = JSON.parse(JSON.stringify(yl)); delete gecici[d.id]; delete gecici[sur.hedef.dataset.id];
        if (!cakisiyor(gecici, null, k1.x, k1.y, k1.w, k1.h, bcD.duzen.sutun) && (gecici[d.id] = k1) && !cakisiyor(gecici, d.id, k2.x, k2.y, k2.w, k2.h, bcD.duzen.sutun)) {
          yl[d.id] = k1; yl[sur.hedef.dataset.id] = k2; kaydet(); titret(15);
        } else toast(T("a.panel.boyutlariFarkliOlduguIcin"));
      }
    } else if (birak && sur.hedef) {
      var l = sayfa().dugmeler, i = l.indexOf(d), j = l.map(function (x) { return x.id; }).indexOf(sur.hedef.dataset.id);
      if (i >= 0 && j >= 0) { l.splice(i, 1); l.splice(j, 0, d); kaydet(); titret(15); }
    }
    deckCiz();
  }
  tus.addEventListener("pointerup", function () { kesBirak(); uzunIptal(); if (duzenleme) surukBitir(true); else tutmaIptal(); });
  tus.addEventListener("pointercancel", function () { kesBirak(); uzunIptal(); if (duzenleme) surukBitir(false); else tutmaIptal(); });
  tus.addEventListener("pointerleave", function () { kesBirak(); if (!duzenleme) { uzunIptal(); tutmaIptal(); } });
  tus.addEventListener("click", function () {
    if (Date.now() - sonKaydirma < 400) return;
    if (sur.oldu) { sur.oldu = false; return; }
    if (duzenleme) return;
    if (kesMi) return; // bas-bırak düğmesi: iş pointerdown/pointerup'ta
    if (geriSayimIptal(d)) return;
    if (d.basiliTut) { toast(T("a.panel.buDugmeIcinBasili")); return; }
    titret(); tetikle(d);
  });
  tus.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}
