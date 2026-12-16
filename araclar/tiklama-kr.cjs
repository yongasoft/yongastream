// KR 6 (karar 15.12; isler/KR-yedi-karar.md Parça 2): düğmeye 1 sn basılı tutunca açılan menü, tanım yetkisi olmayan (Normal) telefonda
// değiştiremeyeceği alanları göstermez (tiklama-senaryolar.cjs listesine ekler).
//   KR-6t telefon (360 dik): Normal'de ses aygıtı, izleme, filtre ayarı/silme/ekleme yok, geçiş düğmesinin menüsü ve ayar işareti yok; ses
//         seviyesi, sessiz, göster/gizle, filtre aç/kapat var ve "Onayla" gider. Aynı telefon Sahip olunca hepsi var.
//   KR-6b bilgisayar: hepsi var.
// OBS'e bir şey gitmez: OBS durumu ve komut gönderme taklit edilir, sonunda geri konur.
const { uyu } = require("./pencere-ortak.cjs");

// roller: [["Normal", false], ["Sahip", true]] telefonda; bilgisayarda [["Bilgisayar", null]] (kimliğe dokunulmaz)
function olc(roller) {
  return `(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, hata = [], olcum = [];
    var eskiO = OBS, eskiK = komutGonder, eskiKimlik = Object.assign({}, baglanti.kimlik), eskiD = baglantiDurum, giden = [];
    var AD = "KR Mikrofon", FA = {}; FA[AD + " › Kazanç"] = { kaynak: AD, filtre: "Kazanç", tur: "gain_filter", sira: 0, ayar: { db: 3 } };
    FA[AD + " › Gürültü"] = { kaynak: AD, filtre: "Gürültü", tur: "noise_suppress_filter_v2", sira: 1, ayar: { method: "rnnoise", suppress_level: -30 } };
    var acik = {}; Object.keys(FA).forEach(function (f) { acik[f] = true; });
    var ses = {}; ses[AD] = { seviye: -10, izleme: "kapali", cihaz: "c1", tur: "wasapi_input_capture" };
    var sessiz = {}; sessiz[AD] = false; var kay = {}; kay["KR Sahne › " + AD] = true;
    var sahte = Object.assign({}, eskiO || {}, { sesAyar: ses, sesler: sessiz, filtreAyar: FA, filtreAcik: acik, kaynaklar: kay, gecisSecili: "KR Solma", gecisSure: 300, gecisler: ["KR Solma"] });
    var dugme = function (tur, hedef) { return { id: "kr-" + tur, yazi: "KR", simge: "ayar", renk: "#335577", gorev: { tur: tur, hedef: hedef } }; };
    var menu = function () { return [].slice.call(document.querySelectorAll(".ayar-menu")).pop(); };
    var btn = function (m, y) { return [].filter.call(m.querySelectorAll("button"), function (b) { return (b.textContent.trim() || b.getAttribute("aria-label") || "") === y; }); };
    var yazi = function (m, a) { return m.textContent.indexOf(T(a)) >= 0; };
    komutGonder = window.komutGonder = function (tur, veri) { giden.push({ tur: tur, veri: veri }); return Promise.resolve({ liste: tur === "filtreTurleri" ? [{ tur: "gain_filter", ad: "Kazanç", ses: true }] : [{ deger: "c1", ad: "Aygıt 1" }], ayar: {} }); };
    try {
      for (var [rol, tanim] of ${JSON.stringify(roller)}) {
        if (tanim !== null) { baglanti.kimlik.rol = tanim ? "sahip" : "normal"; baglanti.kimlik.tanim = tanim; }
        var tam = tanim !== false, bek = function (ne, var_, olmali) { if (!!var_ !== olmali) hata.push(rol + ": " + ne + (olmali ? " yok" : " görünüyor")); };
        OBS = sahte; baglantiDurum = "bagli"; filtreTurOnbellek = null;
        for (var [tur, hedef] of [["ses", AD], ["filtre", AD + " › Kazanç"], ["kaynak", "KR Sahne › " + AD]]) {
          giden = []; ayarMenusu(dugme(tur, hedef)); await u(350);
          var m = menu(), yer = " (" + tur + ")"; if (!m) { hata.push(rol + ": menü açılmadı" + yer); continue; }
          var sesli = tur !== "kaynak";
          if (sesli) {
            bek("ses aygıtı" + yer, yazi(m, "a.ayarMenusu.girisAygiti"), tam); bek("izleme türü" + yer, yazi(m, "a.ayarMenusu.sesIzleme"), tam);
            bek("ses seviyesi" + yer, yazi(m, "a.ayarMenusu.sesSeviyesiObsMikserindeki"), true); bek("sessiz" + yer, yazi(m, "a.ayarMenusu.sessiz"), true);
          } else bek("göster/gizle" + yer, m.querySelector(".kart input[type=checkbox], .kart [role=switch]"), true);
          bek("filtre ekleme" + yer, m.querySelector(".filtre-ekle"), tam); bek("filtre silme" + yer, btn(m, T("a.ayarMenusu.filtreyiSil")).length, tam);
          bek("filtre ayarı" + yer, yazi(m, "a.ayarMenusu.kazanc") && m.querySelector(".filtre-ic"), tam);
          var blok = m.querySelectorAll(".filtre-blok"), anahtar = [].filter.call(blok, function (b) { var a = b.querySelector("input[type=checkbox], [role=switch]"); return a && b.getClientRects().length; });
          if (blok.length !== 2 || anahtar.length !== 2) hata.push(rol + ": filtre aç/kapat sayısı " + anahtar.length + "/" + blok.length + yer);
          if (!tam && m.querySelector("select")) hata.push(rol + ": menüde hâlâ açılır kutu var" + yer);
          if (!tam && giden.length) hata.push(rol + ": gereksiz okuma isteği " + giden.map(function (g) { return g.tur; }).join(",") + yer);
          var ic = m.querySelector(".ayar-govde"); if (ic.scrollWidth > ic.clientWidth + 1) hata.push(rol + ": menü sağa taşıyor" + yer);
          // Filtreyi kapatıp onayla: istek gider, filtrenin ayarı ve izleme değişmeden
          var a0 = blok[0].querySelector("input[type=checkbox], [role=switch]"); a0.click(); await u(50); giden = [];
          btn(m, T("a.ayarMenusu.onaylaVeGonder"))[0].click(); await u(150);
          var g = giden.filter(function (x) { return x.tur === "kaynakAyar"; })[0], f = g && g.veri.filtreler.filter(function (x) { return x.ad === "Kazanç"; })[0];
          if (!g || !f || f.acik !== false || f.ayar.db !== 3 || (sesli && (g.veri.sesAyar.izleme !== "kapali" || g.veri.sesAyar.cihaz !== "c1"))) hata.push(rol + ": filtre kapatma beklendiği gibi gitmedi " + JSON.stringify(g && g.veri) + yer);
          olcum.push(rol + " " + tur + ": " + blok.length + " filtre");
          if (menu()) menu().remove();
        }
        bek("geçiş düğmesinin ayar menüsü", ayarVarMi(dugme("gecis", "KR Solma")), tam);
        // Mola, kayan bant, kamera seçme ve kamera konumu: içindekiler tanım kaydıdır, Normal'de sunucu reddeder (KU 3)
        for (var t2 of ["coklu", "kayanBant", "tamEkran", "kameraKonum"]) bek(t2 + " düğmesinin ayar menüsü", ayarVarMi(dugme(t2, "kr")), tam);
        for (var t3 of ["sahne", "ses", "filtre", "kaynak"]) bek(t3 + " düğmesinin ayar menüsü", ayarVarMi(dugme(t3, "kr")), true);
        if (tam) { ayarMenusu(dugme("gecis", "KR Solma")); await u(200); bek("geçiş süresi", menu() && menu().querySelector("input[type=range]"), true); if (menu()) menu().remove(); }
      }
    } finally {
      [].forEach.call(document.querySelectorAll(".ayar-menu, .onay-perde"), function (x) { x.remove(); });
      OBS = eskiO; komutGonder = window.komutGonder = eskiK; baglantiDurum = eskiD; filtreTurOnbellek = null; baglanti.kimlik.rol = eskiKimlik.rol; baglanti.kimlik.tanim = eskiKimlik.tanim;
      pencereYaz(acikPencereler().filter(function (x) { return String(x.id || "").indexOf("kr-") !== 0; })); deckCiz();
    }
    return { hata: hata, olcum: olcum }; })()`;
}
async function kos(k, roller) {
  const r = await k.js(olc(roller), 40000);
  return !r ? "ölçülemedi" : r.hata.length ? r.hata.slice(0, 14).join(" | ") : true;
}
async function kr6t(k, yer, g) {
  await k.olcu(360, g[1]); await uyu(400);
  const s = await kos(k, [["Normal", false], ["Sahip", true]]);
  await k.olcu(g[0], g[1]);
  return s;
}

// BD 2 (karar 15.12): panelde boş yere basılı tutunca açılan sıralama tanım yazmadır; sunucu Normal'in kaydını reddeder, o yüzden Normal ve
// Kilitli telefonda hiç açılmaz. Sahip telefonda ve bilgisayarda açılır, boş yere dokununca kaydedip kapanır. Kayıt taklit edilir.
function siralamaOlc(roller) {
  return `(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }, hata = [];
    var eskiKimlik = Object.assign({}, baglanti.kimlik), eskiKaydet = kaydet, kayit = 0, deck = $("bolum-deck");
    var olay = function (ad) { var r = deck.getBoundingClientRect(); deck.dispatchEvent(new (ad === "click" ? MouseEvent : PointerEvent)(ad, { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: r.left + 3, clientY: r.top + 3 })); };
    kaydet = window.kaydet = function () { kayit++; };
    try {
      bolumAc("deck"); await u(200);
      for (var [rol, deger] of ${JSON.stringify(roller)}) {
        if (deger) { baglanti.kimlik.rol = deger; baglanti.kimlik.tanim = deger === "sahip"; }
        var acilmali = !deger || deger === "sahip"; kayit = 0; duzenleme = false; deckCiz();
        olay("pointerdown"); await u(900); olay("pointerup"); olay("click"); await u(50);
        var gorunur = !$("bittiDugme").classList.contains("gizli");
        if (duzenleme !== acilmali || gorunur !== acilmali || deck.classList.contains("duzenleme") !== acilmali) hata.push(rol + ": sıralama " + (acilmali ? "açılmadı" : "açıldı"));
        olay("click"); await u(50);
        if (duzenleme && acilmali) hata.push(rol + ": boş yere dokununca kapanmadı");
        if (kayit !== (acilmali ? 1 : 0)) hata.push(rol + ": kayıt isteği " + kayit);
      }
    } finally { duzenleme = false; kaydet = window.kaydet = eskiKaydet; baglanti.kimlik.rol = eskiKimlik.rol; baglanti.kimlik.tanim = eskiKimlik.tanim; deckCiz(); }
    return hata; })()`;
}
async function siralama(k, roller) {
  const h = await k.js(siralamaOlc(roller), 20000);
  return !h ? "ölçülemedi" : h.length ? h.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "KR-6t Telefon: Normal yetkide değiştirilemeyen OBS alanları gizli, Sahip'te var", cihaz: "telefon", birKez: true, calis: kr6t },
  { ad: "KR-6b Bilgisayar: OBS ayar menüsünde bütün alanlar var", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: (k) => kos(k, [["Bilgisayar", null]]) },
  { ad: "BD-2t Telefon: sıralama Normal ve Kilitli'de açılmaz, Sahip'te açılır", cihaz: "telefon", birKez: true, calis: (k) => siralama(k, [["Normal", "normal"], ["Kilitli", "kilitli"], ["Sahip", "sahip"]]) },
  { ad: "BD-2b Bilgisayar: sıralama açılır ve kapanınca kaydeder", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: (k) => siralama(k, [["Bilgisayar", null]]) },
] };
