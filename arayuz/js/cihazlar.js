// yongastream · cihazlar.js · Cihazlar ve cihaza göre düzenler
"use strict";
// =====================================================================
// 7) CİHAZLAR ve DÜZENLEYİCİ
//    Her cihazın (ve her duruşunun: dikey/yatay, katlanabilirde kapalı/açık)
//    kendi düğme yerleşimi olur. Düğmelerin kendisi (yazı, görev, renk) ortaktır.
// =====================================================================
var BU_CIHAZ_ANAHTAR = "yongastream_bu_cihaz";
function buCihazId() { try { return localStorage.getItem(BU_CIHAZ_ANAHTAR) || ""; } catch (e) { return ""; } }
function buCihazAyarla(id) { try { if (id) localStorage.setItem(BU_CIHAZ_ANAHTAR, id); else localStorage.removeItem(BU_CIHAZ_ANAHTAR); } catch (e) {} }
var TUR_ADLARI = { telefon: T("a.cihazlar.telefon"), tablet: T("a.ayarlar.tablet"), fold: T("a.cihazlar.katlanabilir") };

function cihazBul(id) { return V.cihazlar.filter(function (c) { return c.id === id; })[0]; }
function cihazDurumlari(c) {
  if (c.tur === "fold") return [["kapali-dikey", T("a.cihazlar.kapaliDikey")], ["kapali-yatay", T("a.cihazlar.kapaliYatay")], ["acik-dikey", T("a.cihazlar.acikDikey")], ["acik-yatay", T("a.cihazlar.acikYatay")]];
  return [["dikey", T("a.cihazlar.dikey")], ["yatay", T("a.cihazlar.yatay")]];
}
function durumOlcu(c, durum) {
  // Tarayıcının kendi çubukları dik ve yatayda farklı yer kapladığı için telefon iki ölçüyü ayrı gönderir.
  // olcuYatay varsa yatay düzen onu kullanır; yoksa dikey ölçü çevrilir.
  if (c.tur !== "fold" && /yatay$/.test(durum) && c.olcuYatay) return { g: c.olcuYatay.g, y: c.olcuYatay.y };
  var o = durum.indexOf("acik") === 0 ? (c.acik || c.olcu) : c.olcu;
  var kisa = Math.min(o.g, o.y), uzun = Math.max(o.g, o.y);
  if (c.tur === "fold" && durum.indexOf("acik") === 0) { kisa = o.g; uzun = o.y; } // açık katlanabilir kareye yakın; girildiği gibi kullan
  return /yatay$/.test(durum) ? { g: uzun, y: kisa } : { g: kisa, y: uzun };
}
// Uygulamanın kendi parçalarının (üst başlık, menü, sekmeler) kapladığı yer çıkınca kalan alan
// Bir cihaza atanmış sayfalar (Düzenleyici'de sayfa sekmesini cihazın üstüne bırakarak ya da cihaz ayarından).
// Boş değilse o cihaz SADECE bu sayfaları gösterir: menü yok, başka bölüm yok. Silinmiş sayfalar sayılmaz.
// Cihaz grupları (V.cihazGruplari = [{ id, ad, cihazlar: [cihaz id], sayfalar: [sayfa id] }]): bir gruba verilen
// sayfalar o gruptaki bütün cihazlarda görünür. Bir cihazın gösterdiği sayfalar = kendi sayfaları + gruplarından gelenler.
function cihazKendiSayfalari(c) {
  if (!c || !Array.isArray(c.sayfalar)) return [];
  return c.sayfalar.filter(function (id) { return V.sayfalar.some(function (p) { return p.id === id; }); });
}
function cihazGruplari(c) {
  if (!c) return [];
  return (V.cihazGruplari || []).filter(function (g) { return (g.cihazlar || []).indexOf(c.id) >= 0; });
}
function cihazSayfaListesi(c) {
  if (!c) return [];
  var hepsi = cihazKendiSayfalari(c);
  cihazGruplari(c).forEach(function (g) { hepsi = hepsi.concat(g.sayfalar || []); });
  // V.sayfalar sırasıyla, tekrarsız, silinmiş sayfalar hariç
  return V.sayfalar.map(function (p) { return p.id; }).filter(function (id) { return hepsi.indexOf(id) >= 0; });
}
// sade = true: cihaz sadece atanmış sayfaları gösteriyor, menü çizilmiyor (bütün alan düğmelere kalır)
function alanHesapla(g, y, sade) {
  // CSS ile aynı kural: alt menü sadece dik telefonda; yatay telefon "alçak ekran" düzenini (yan menü) kullanır
  var mobil = g <= 760 && y >= g, alcak = !mobil && y <= 520 && g > y;
  // Panelde üst başlık çubuğu yok (ust = 0); menü dik telefonda altta, diğerlerinde solda
  // "Menüde sadece simgeler" açıksa menü daha dar/alçak (css/obs.css body.menu-simge ile aynı sayılar)
  var simge = !!gorunumAl("menuSimge");
  var ust = 0, sol = mobil ? 0 : (alcak ? (simge ? 56 : 76) : (simge ? 60 : 92)), alt = mobil ? (simge ? 53 : 70) : 0;
  // Alt menü (tablette yan menü) sadece "Telefonda görünecek bölümler"de en az bir bölüm açıksa var (ortak.js altMenuVar; yeni varsayılan: yok)
  if (sade || (typeof altMenuVar === "function" && !altMenuVar())) { sol = 0; alt = 0; }
  var pad = mobil ? 12 : (alcak ? 14 : 18), padT = mobil ? 12 : (alcak ? 10 : 16);
  // sekme: Panel'in üst satırı. Telefon/tablette sayfa sekmeleri ve merkez düğmesi yok; sadece boş .deck-bas'ın alt boşluğu kalır
  // (css/panel.css .deck-bas margin-bottom --a2 = 8). nokta: alttaki gezinme çubuğunun ayırdığı yer (--cubuk-yer 22, İnce;
  // css/panel.css .alt-cubuk-kap; alt güvenli boşluk burada sayılmaz)
  var sekme = 8, nokta = 22, deckAlt = 0;
  return { mobil: mobil, ust: ust, sol: sol, alt: alt, sekmeY: ust + padT, x: sol + pad, y: ust + padT + sekme,
    w: g - sol - 2 * pad, h: Math.max(80, y - ust - alt - padT - sekme - nokta - deckAlt - 12) };
}
function duzenAnahtar(c, durum) { return c.id + "|" + durum; }
function duzenAl(c, durum) {
  var k = duzenAnahtar(c, durum);
  if (!V.duzenler[k]) {
    var o = durumOlcu(c, durum);
    V.duzenler[k] = { sutun: o.g <= 430 ? 3 : o.g <= 760 ? 6 : (o.g <= 1000 ? 5 : 6), kare: 0, bosluk: o.g <= 760 ? 10 : 12, sayfalar: {} };
  }
  return V.duzenler[k];
}
// Kare boyu kendiliğinden: sütun sayısı + boşluk + ekran (Z7 not 29; elle kare boyu yok, eski kayıtlardaki "kare" yok sayılır).
// Kare ekrandan taşacak kadar büyütülmez, karenin altına da sınır konmaz (taşmasın); dokunulamayacak kadar küçülten sütun sayısı
// seçtirilmez: en çok sütun, boyut motorunun --panel-kare-en-kucuk'u sığacak kadardır (sutunSiniri). Panel (panel.js) ve Düzenleyici aynı hesabı kullanır.
var SUTUN_EN_AZ = 2, SUTUN_EN_COK = 10;
function kareHesapla(en, sutun, bosluk) { return Math.max(1, Math.min(Math.floor((en - bosluk * (sutun - 1)) / sutun), 240)); }
function sutunSiniri(en, bosluk) {
  var k = Parca.jetonPx("--panel-kare-en-kucuk") || 1;
  return Math.max(SUTUN_EN_AZ, Math.min(SUTUN_EN_COK, Math.floor((en + bosluk) / (k + bosluk))));
}
// Parçaların en küçük boyu (Z7 not 29; tek yer): içi tuşlu/satırlı parça bu boydan küçükte tuş ya da satır kaybeder. Ölçüler boyut
// motorunun jetonlarıyla (ekran px'i değil); kareye çevirme o düzenin kare boyuyla yapılır, sütun sayısı ya da boşluk değişince sınır
// yeniden hesaplanır (parcaEnKucuk). Listede olmayan görev = sıradan düğme, en küçüğü 1×1. Yeni parça türü buraya bir satır ekler.
var PARCA_EN_KUCUK = {
  medya: { en: "calc(4 * var(--dokun))", boy: "calc(3 * var(--dokun))" },        // kapak + başlık, süre çubuğu, üç tuş
  gorevCubugu: { en: "calc(6 * var(--dokun))", boy: "calc(2 * var(--dokun))" },   // iki kat: program simgeleri, altında CPU/RAM (panel-dugmesi.css)
  dokunmatik: { en: "calc(3 * var(--dokun))", boy: "calc(2 * var(--dokun))" },
  tekerlek: { en: "calc(2 * var(--dokun))", boy: "calc(2 * var(--dokun))" },
  topuz: { en: "calc(2 * var(--dokun))", boy: "calc(3 * var(--dokun))" },
  gorevListesi: { en: "calc(3 * var(--dokun))", boy: "calc(3 * var(--dokun))" },
  yayinDurumu: { en: "calc(3 * var(--dokun))", boy: "var(--dokun)" },
  bilgisayarDurumu: { en: "calc(3 * var(--dokun))", boy: "var(--dokun)" }
};
// m: duzenOlcu sonucu (kare, b, sut) → { w, h } kare cinsinden; en çok sütun sayısı ve 8 satır
function parcaEnKucuk(d, m) {
  var t = PARCA_EN_KUCUK[(d && d.gorev || {}).tur]; if (!t || !m) return { w: 1, h: 1 };
  var kare = function (j) { return Math.max(1, Math.ceil((Parca.jetonPx(j) + m.b) / (m.kare + m.b) - 0.001)); };
  return { w: Math.min(kare(t.en), m.sut), h: Math.min(kare(t.boy), 8) };
}
// ---- Duruşlar (Z7 not 43 + 29 eki 3): kullanıcı tek düzen kurar (ana duruş: dikey; katlanabilirde kapalı dikey), öbür duruşlar
// ondan kendiliğinden türer. Tuş boyu bütün duruşlarda ana duruşun karesi; sütun sayısı o duruşun ekranına sığdığı kadar (en çok 10).
// Düzen işaretleri: turev = "<imza>" (ana düzenden türedi; imza türetilen yerlerin özeti, taslak bundan farklılaşırsa kullanıcı elle
// değiştirmiştir) · kendi = true (elle düzeltilmiş: yerleri korunur, sadece sütunu ve boşluğu ana duruşa uyar). İşaretsiz eski kayıt:
// daha önce o duruşta kaydedilmişse (elle) kendi sayılır, hiç kaydedilmemişse türer. İşaretsiz düzen telefonda eskisi gibi çizilir.
function anaDurus(c) { return c && c.tur === "fold" ? "kapali-dikey" : "dikey"; }
function durusKendiMi(duzen) { return !!duzen && (!!duzen.kendi || (!duzen.turev && !!duzen.elle)); }
// ana: ana duruşun düzeni (taslak ya da canlı; çağıran verir)
function anaKare(c, ana) { var o = durumOlcu(c, anaDurus(c)); return kareHesapla(alanHesapla(o.g, o.y, cihazSade(c)).w, ana.sutun, ana.bosluk); }
function turevSutun(c, durum, ana) {
  var o = durumOlcu(c, durum), b = ana.bosluk, k = anaKare(c, ana);
  return Math.max(SUTUN_EN_AZ, Math.min(SUTUN_EN_COK, Math.floor((alanHesapla(o.g, o.y, cihazSade(c)).w + b) / (k + b))));
}
// Türemiş ya da (yeni düzende) elle düzeltilmiş ana dışı duruşta karenin üst sınırı; öbür durumlarda yok (eskisi gibi)
function durusKareUst(c, durum, duzen, ana) {
  if (!c || durum === anaDurus(c) || !duzen || !(duzen.turev || duzen.kendi) || !ana) return 0;
  return anaKare(c, ana);
}
function metinImza(s) {
  for (var i = 0, h = 5381; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
// Boş sayfa girdisi imzaya girmez: boş sayfa eklemek ya da silmek yer değişikliği değildir (DT C3)
function yerImza(sayfalar) {
  var dolu = {};
  Object.keys(sayfalar || {}).forEach(function (p) { if (Object.keys(sayfalar[p] || {}).length) dolu[p] = sayfalar[p]; });
  return metinImza(JSON.stringify(dolu));
}
// Türemiş düzenin yerlerine elle dokunulmamış mı (ikinci koşul: boş girdileri de sayan eski kayıtların imzası)
function turevSaglam(duzen) {
  return !!duzen.turev && (duzen.turev === yerImza(duzen.sayfalar) || duzen.turev === metinImza(JSON.stringify(duzen.sayfalar || {})));
}
// Düğme ya da sayfa silmek (ve geri almak) türemiş duruşu "elle düzeltilmiş" yapmaz: imza yenilenir (DT C3, KU 3)
function turevKoru(duzen, is) { var saglam = turevSaglam(duzen); is(); if (saglam) duzen.turev = yerImza(duzen.sayfalar); }
// Ana düzenden öbür duruşun düzeni: her sayfada öğeler okuma sırasıyla (üstten alta, soldan sağa) ilk boş yere dizilir; grup
// çerçevesi içindekilerle tek blok gider. Sığmayan genişlik sütuna iner; yeri bulunamayan öğe o duruşta yerleşmez.
function duzenTuret(c, durum, ana, eski) {
  var sut = turevSutun(c, durum, ana), sayfalar = {};
  Object.keys(ana.sayfalar || {}).forEach(function (pid) {
    var kaynak = ana.sayfalar[pid] || {}, yeni = {}, blokta = {};
    var gruplar = Object.keys(kaynak).filter(function (k) { return kaynak[k].cer; });
    gruplar.forEach(function (g) { grupIcindekiler(kaynak, g).forEach(function (k) { blokta[k] = g; }); });
    Object.keys(kaynak).filter(function (k) { return !blokta[k]; })
      .sort(function (a, b) { return kaynak[a].y - kaynak[b].y || kaynak[a].x - kaynak[b].x; })
      .forEach(function (k) {
        var o = kaynak[k], ic = o.cer ? grupIcindekiler(kaynak, k) : [];
        var yer = o.w <= sut ? bosYerBul(yeni, o.w, o.h, sut) : null;
        if (yer) {
          yeni[k] = { x: yer.x, y: yer.y, w: o.w, h: o.h }; if (o.cer) yeni[k].cer = 1;
          ic.forEach(function (i) { var q = kaynak[i]; yeni[i] = { x: q.x - o.x + yer.x, y: q.y - o.y + yer.y, w: q.w, h: q.h }; });
        } else {
          // Ana duruştan geniş öğe (ya da çerçeve): sütuna iner, çerçevenin içindekiler tek tek dizilir
          [k].concat(ic).forEach(function (i) { var q = kaynak[i], w = Math.min(q.w, sut), y2 = bosYerBul(yeni, w, q.h, sut);
            if (y2) { yeni[i] = { x: y2.x, y: y2.y, w: w, h: q.h }; if (q.cer) yeni[i].cer = 1; } });
        }
      });
    sayfalar[pid] = yeni;
  });
  var d = { sutun: sut, kare: 0, bosluk: ana.bosluk, sayfalar: sayfalar, elle: true, turev: yerImza(sayfalar) };
  if (eski && eski.ekSatir) d.ekSatir = eski.ekSatir;
  return d;
}
// Elle düzeltilmiş duruş: yerler kalır, sütun ve boşluk ana duruşa uyar (sütun azalınca sığmayan öğe ilk boş yere). Değiştiyse true.
function durusUydur(c, durum, duzen, ana) {
  var sut = turevSutun(c, durum, ana), degisti = !duzen.kendi || duzen.bosluk !== ana.bosluk || duzen.sutun !== sut;
  duzen.kendi = true; delete duzen.turev; duzen.bosluk = ana.bosluk;
  if (duzen.sutun !== sut) sutunDegistir(duzen, sut);
  return degisti;
}
function cihazSade(c) { return cihazSayfaListesi(c).length > 0 || c.goster === "panel"; }
function enCokSutun(c, durum, bosluk) { var o = durumOlcu(c, durum); return sutunSiniri(alanHesapla(o.g, o.y, cihazSade(c)).w, bosluk); }
// ust: kare bundan büyük olmaz (türemiş duruşta ana duruşun karesi; durusKareUst)
function duzenOlcu(duzen, g, y, sade, ust) {
  var a = alanHesapla(g, y, sade), b = duzen.bosluk, sut = duzen.sutun;
  var kare = Math.min(kareHesapla(a.w, sut, b), ust || Infinity);
  var gridW = sut * kare + (sut - 1) * b;
  return { a: a, kare: kare, b: b, sut: sut, adim: kare + b, sigan: Math.max(1, Math.floor((a.h + b) / (kare + b))), ox: a.x + Math.max(0, (a.w - gridW) / 2), oy: a.y, gridW: gridW };
}
// Grup çerçevesi (Topuz 2): sayfadaki "grup" görevli öğe; içindekiler, çerçevenin içinde TAMAMEN duran öğelerdir (her cihazın kendi
// düzeninde). Düzende çerçevenin yerinde "cer: 1" işareti durur (sayfaYerleri koyar); çakışma kuralı ona bakar:
//   - iki düğme ya da iki çerçeve üst üste binmez (iç içe çerçeve yok); düğme çerçeveye ya tamamen içinde ya tamamen dışında durur
//   - bir çerçevenin içinde en çok GRUP_EN_COK öğe. Sunucu aynı kuralı denetler (sunucu/komutlar.js gruplarGecerli).
// kati: boş yer ararken çerçevenin içi de dolu sayılır (yeni öğe kendiliğinden bir çerçevenin içine düşmesin).
var GRUP_EN_COK = 16;
function grupMu(d) { return !!d && (d.gorev || {}).tur === "grup"; }
function icinde(a, x, y, w, h) { return a.x >= x && a.y >= y && a.x + a.w <= x + w && a.y + a.h <= y + h; }
function grupIcindekiler(yerler, id) {
  var g = yerler[id]; if (!g) return [];
  return Object.keys(yerler).filter(function (k) { return k !== id && !yerler[k].cer && icinde(yerler[k], g.x, g.y, g.w, g.h); });
}
function cakisiyor(yerler, id, x, y, w, h, sut, kati) {
  if (x < 0 || y < 0 || x + w > sut) return true;
  var cer = !!(id && yerler[id] && yerler[id].cer), icerde = 0;
  var cakisan = Object.keys(yerler).some(function (k) {
    if (k === id) return false;
    var o = yerler[k];
    if (!(x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h)) return false;
    if (kati || cer === !!o.cer) return true;
    if (cer) { if (icinde(o, x, y, w, h)) { icerde++; return false; } return true; }
    return !icinde({ x: x, y: y, w: w, h: h }, o.x, o.y, o.w, o.h) || grupIcindekiler(yerler, k).filter(function (i) { return i !== id; }).length >= GRUP_EN_COK;
  });
  return cakisan || icerde > GRUP_EN_COK;
}
function bosYerBul(yerler, w, h, sut) {
  w = Math.min(w, sut);
  for (var y = 0; y < 60; y++) for (var x = 0; x + w <= sut; x++) if (!cakisiyor(yerler, null, x, y, w, h, sut, true)) return { x: x, y: y, w: w, h: h };
  return null;
}
// taslakMi: Düzenleyici'nin taslağı. Düzenleyici'den eklenip henüz kaydedilmemiş düğme (d.taslakta) canlı düzene kendiliğinden yerleşmez.
function sayfaYerleri(duzen, p, taslakMi) {
  if (!duzen.sayfalar[p.id]) {
    var yerler = {};
    p.dugmeler.forEach(function (d) { if (!taslakMi && d.taslakta) return; var y = bosYerBul(yerler, d.w || 1, d.h || 1, duzen.sutun); if (y) yerler[d.id] = y; });
    duzen.sayfalar[p.id] = yerler;
  }
  // Silinmiş düğmelerin yerini temizle
  var ids = p.dugmeler.map(function (d) { return d.id; }), yer = duzen.sayfalar[p.id];
  Object.keys(yer).forEach(function (k) { if (ids.indexOf(k) < 0) delete yer[k]; });
  // Bu düzen hiç elle düzenlenmediyse yeni düğmeler kendiliğinden boş yere yerleşir
  if (!duzen.elle) p.dugmeler.forEach(function (d) { if (!yer[d.id] && (taslakMi || !d.taslakta)) { var y = bosYerBul(yer, d.w || 1, d.h || 1, duzen.sutun); if (y) yer[d.id] = y; } });
  // Grup çerçevesinin işareti (çakışma kuralı için): sadece "grup" görevli öğede
  p.dugmeler.forEach(function (d) { var y = yer[d.id]; if (!y) return; if (grupMu(d)) { if (!y.cer) y.cer = 1; } else if (y.cer) delete y.cer; });
  return yer;
}
// Uygulamanın açık olduğu cihaz hangisi, hangi duruşta?
function enYakinCihaz() {
  var kisa = Math.min(innerWidth, innerHeight), uzun = Math.max(innerWidth, innerHeight), tur = cihazTuru(), en = null, enP = 1e9;
  V.cihazlar.forEach(function (c) {
    var o = c.olcu || { g: 0, y: 0 }; if (!o.g) return;
    var p = Math.abs(Math.min(o.g, o.y) - kisa) + Math.abs(Math.max(o.g, o.y) - uzun) + (c.tur === tur || (tur === "telefon" && c.tur === "fold") ? 0 : 400);
    if (p < enP) { enP = p; en = c; }
  });
  return en;
}
function buCihazDurumu() {
  // Bu tarayıcı bir cihaz olarak tanımlı değilse ölçüsü en yakın cihazın düzeni kullanılır (Düzenleyicideki ile aynı görünsün)
  var c = cihazBul(buCihazId()) || enYakinCihaz(); if (!c) return null;
  var yon = innerWidth > innerHeight ? "yatay" : "dikey", durum = yon;
  if (c.tur === "fold") {
    var kisa = Math.min(innerWidth, innerHeight), o0 = c.olcu || { g: 390, y: 844 }, esik = (Math.min(o0.g, o0.y) + Math.min((c.acik || o0).g, (c.acik || o0).y)) / 2;
    durum = (kisa >= esik ? "acik-" : "kapali-") + yon;
  }
  return { c: c, durum: durum, duzen: duzenAl(c, durum) };
}
function yerBoyutGuncelle(d) {
  var bc = buCihazDurumu(); if (!bc) return true;
  var yerler = sayfaYerleri(bc.duzen, sayfa()), y = yerler[d.id]; if (!y) return true;
  var w = Math.min(d.w || 1, bc.duzen.sutun), h = d.h || 1;
  if (cakisiyor(yerler, d.id, y.x, y.y, w, h, bc.duzen.sutun)) { toast(T("a.cihazlar.buBoyutIcinYaninda")); return false; }
  y.w = w; y.h = h; return true;
}
function yerleriTemizle(id) {
  [V.duzenler, V.taslaklar].forEach(function (grup) { Object.keys(grup).forEach(function (k) {
    turevKoru(grup[k], function () { Object.keys(grup[k].sayfalar).forEach(function (p) { delete grup[k].sayfalar[p][id]; }); });
  }); });
}

// ---- Sanal cihazın görünüşü (Düzenleyici'deki çerçeve) ----
// Tarayıcı köşe yuvarlaklığını ve kamera deliğini bildirmez: telefonun gönderdiği ekran yapısından (c.ekran) ve
// ölçüden tahmin edilir. Kullanıcı Düzenleyici'de düzeltirse c.cerceve'ye yazılır (bütün cihazlarda aynı görünür).
var CIHAZ_GEZINME = [["uc", T("a.cihazlar.ucTus")], ["cizgi", T("a.cihazlar.cizgi")], ["yok", T("a.bolunmus.yok")]];
var CIHAZ_KAMERA = [["yok", T("a.bolunmus.yok")], ["orta", T("a.cihazlar.ortadaDelik")], ["sol", T("a.cihazlar.soldaDelik")], ["centik", T("a.cihazlar.centik")]];
function cihazTahmini(c) {
  var o = c.olcu || {}, kisa = Math.min(o.g || 390, o.y || 844), e = c.ekran || null;
  var tablet = c.tur === "tablet" || kisa >= 600;
  var kose = tablet ? Math.round(Math.max(12, Math.min(32, kisa * 0.03))) : Math.round(Math.max(20, Math.min(56, kisa * 0.11)));
  var kamera = tablet ? "yok" : "orta";
  // Üst boşluk belirgin ve yanlarda boşluk yoksa kamera üstte, ortada (en yaygın). Solda boşluk varsa (bazı modeller) solda.
  if (!tablet && e && e.ust > 0 && e.sol > e.sag + 8) kamera = "sol";
  // Tarayıcı gezinme türünü söylemez: iPhone/iPad çizgi, Android üç tuş (en yaygın), bilinmiyorsa çizgi
  var gezinme = e && e.os === "android" ? "uc" : "cizgi";
  return { kose: kose, kamera: kamera, gezinme: gezinme };
}
function cihazGorunusu(c) {
  var t = cihazTahmini(c), k = c.cerceve || {};
  var kose = typeof k.kose === "number" ? Math.max(0, Math.min(80, k.kose)) : t.kose;
  var kamera = CIHAZ_KAMERA.some(function (x) { return x[0] === k.kamera; }) ? k.kamera : t.kamera;
  var gezinme = CIHAZ_GEZINME.some(function (x) { return x[0] === k.gezinme; }) ? k.gezinme : t.gezinme;
  return { kose: kose, kamera: kamera, gezinme: gezinme, elle: !!c.cerceve, tahmin: t };
}
