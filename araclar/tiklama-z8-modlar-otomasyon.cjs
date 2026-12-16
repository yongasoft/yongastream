// Z8 onaylı sadeleştirmeler: "Programa göre sayfa" ve Otomasyon tek liste (isler/Z8-acik-isler.md "Modlar sayfası + Otomasyon tek liste";
// tiklama-senaryolar.cjs listesine ekler).
//   Z8M-1 bilgisayar: Modlar bölümünde üstte tek anahtar; anahtar kapalıyken sayfa ↔ program listesi yok, açıkken var; "öndeki program"
//         satırı yok; modlar kapalı başlayan "Sayfa grupları" kartında; seçme penceresinde yongastream'in kendisi (kopyada Başlat
//         listesindeki node.exe) yok. Otomasyonlar tek listede, tek "Yeni otomasyon"; adım türü OBS / Program / Bekle başlıklı; program
//         adımı konan yeni otomasyon bilgisayarın dosyasına gider (V'de sadece taslak). Eski biçimdeki kayıtlar (OBS otomasyonu,
//         program otomasyonu, tetikleyicili OBS otomasyonu, mod, bağlantı, eşleşme) sayfa yeniden yüklenince de listede.
//   Z8M-1t telefon (Sahip, 360 dik): Ayarlar → Makrolar'da tek liste; bilgisayara özel otomasyon kilit simgeli ve kalemsiz; yeni
//         otomasyonda Program başlığı yok. Normal telefonda Makrolar sekmesi yok.
const { uyu } = require("./pencere-ortak.cjs");

const ORTAK = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var bekle = async function (f, ms) { for (var i = 0; i < (ms || 4000) / 100; i++) { if (f()) return true; await u(100); } return !!f(); };
  var hata = [];
  var adlar = function (k) { return [].map.call(document.querySelectorAll("#" + k + " .p-satir-ad > b"), function (b) { return b.textContent; }); };
  var gruplar = function () { var s = document.querySelector("#katman .oto-yeni select"); return s ? [].map.call(s.querySelectorAll("optgroup"), function (g) { return g.label; }) : null; };
`;

async function z8m1(k) {
  // 1) Modlar + Otomasyon: eski biçimde kayıtlar yazılır
  const r1 = await k.js(`(async function () { ${ORTAK}
    bolumAc("duzen", true); dzBolumAc("modlar"); await u(300);
    if (!await bekle(function () { return PROG.yuklendi; })) return { hata: ["program tanımları yüklenmedi"] };
    if (!PROG.kendiExe) hata.push("programTanim'da kendiExe yok");
    if (!makroSayfalari().length) { sayfaEkleAdli("Z8M sayfa", "makro"); await u(600); }
    var p = makroSayfalari()[0];
    if (!p) return { hata: hata.concat(["makro sayfası yok"]) };
    window.__z8m = { prog: tanimKopya(), sayfa: p.id, baslat: BASLAT_TANIM.slice() };
    var kaydetP = function (t) { return new Promise(function (c) { programlariGonder(t, function (h) { c(h || null); }); setTimeout(function () { c("zaman aşımı"); }, 4000); }); };
    var t = tanimKopya();
    t.otoGecis = false;
    t.baglar.push({ sayfa: p.id, exe: "deneme.exe", baslik: "", yol: "" });
    t.modlar.push({ id: "z8mMod", ad: "Z8M grup", sayfalar: [p.id] });
    t.modEsleme.push({ mod: "z8mMod", exe: "grup.exe", baslik: "", yol: "" });
    var h = await kaydetP(t); if (h) hata.push("program tanımı kaydedilemedi: " + h);
    // Otomasyonlar: OBS (V'de), program (dosyada adımlı), tetikleyicili OBS (dosyada sadece tetik)
    var V0 = (V.otomasyonlar || []).slice();
    window.__z8m.oto = V0; window.__z8m.otoTanim = OTO_TANIM.liste.slice();
    V.otomasyonlar = V0.concat([
      { id: "z8mObs", ad: "Z8M OBS", adimlar: [{ tur: "bekle", sn: 1 }] },
      { id: "z8mProg", ad: "Z8M Program", tur: "program", adimlar: [{ tur: "bekle" }] },
      { id: "z8mTetik", ad: "Z8M Tetik", adimlar: [{ tur: "bekle", sn: 2 }] }]);
    kaydet(); await u(500);
    var bitti = false;
    otoTanimKaydet(OTO_TANIM.liste.concat([{ id: "z8mProg", adimlar: [{ tur: "bekle", sn: 1 }], tetik: null },
      { id: "z8mTetik", adimlar: null, tetik: { tur: "yayinBasla", acik: true, bekleme: 60 } }]), function () { bitti = true; });
    if (!await bekle(function () { return bitti; })) hata.push("otomasyon tanımı kaydedilemedi");
    return { hata: hata }; })()`, 30000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";

  // 2) Eski veriyle açılış: sayfa yeniden yüklenir, sonra görünüş ve akış denenir
  await k.js("location.reload(); true").catch(() => {}); await uyu(2500);
  const r = await k.js(`(async function () { ${ORTAK}
    bolumAc("duzen", true); dzBolumAc("modlar"); await u(300);
    if (!await bekle(function () { return PROG.yuklendi && OTO_TANIM.yuklendi; }, 8000)) return { hata: ["tanımlar yüklenmedi"] };
    // --- Programa göre sayfa ---
    var k1 = document.getElementById("dzProgramaGore"), kg = document.getElementById("dzSayfaGruplari");
    var kart1 = k1.closest(".kart"), kartG = kg.closest(".kart");
    if (kart1.querySelector("h2").textContent.indexOf(T("h.dzModlar.programBaglamaVeModlar")) !== 0) hata.push("kart başlığı Programa göre sayfa değil");
    if (document.querySelector(".ondeki") || document.getElementById("ondekiAd")) hata.push("öndeki program satırı duruyor");
    var anahtar = k1.querySelector("input[role=switch]");
    if (!anahtar || k1.firstElementChild !== anahtar.closest("label")) hata.push("anahtar en üstte değil");
    if (PROG.otoGecis) hata.push("otomatik geçiş kapalı kaydedilmişti, açık geldi");
    if (k1.querySelectorAll(".p-satir").length) hata.push("anahtar kapalıyken sayfa ↔ program listesi görünüyor");
    if (!kartG.classList.contains("katli")) hata.push("Sayfa grupları kartı kapalı başlamadı");
    if (adlar("dzSayfaGruplari").indexOf("Z8M grup") < 0) hata.push("kayıtlı mod Sayfa grupları kartında yok");
    if (!PROG.baglar.some(function (b) { return b.exe === "deneme.exe"; }) || !PROG.modEsleme.some(function (e) { return e.exe === "grup.exe"; })) hata.push("kayıtlı bağlantı/eşleşme kayboldu");
    anahtar.click();
    if (!await bekle(function () { return PROG.otoGecis && document.querySelectorAll("#dzProgramaGore .p-satir").length > 0; })) hata.push("anahtar açılınca sayfa ↔ program listesi gelmedi");
    if (![].some.call(document.querySelectorAll("#dzProgramaGore .prog-cip"), function (c) { return /deneme/.test(c.textContent); })) hata.push("kayıtlı bağlantı listede yok");
    // Seçme penceresinde kendisi yok (kopyada Başlat listesindeki program node.exe = sunucunun kendisi)
    var kendi = BASLAT_TANIM.filter(function (b) { return b.exe === PROG.kendiExe; }).length;
    if (!kendi) hata.push("kopyada Başlat listesinde sunucunun kendisi yok: kendisi süzgeci denenemedi");
    programSec("Z8M", { kelimeli: true, kendisiYok: true }, function () {}); await u(300);
    var satirlar = [].map.call(document.querySelectorAll(".prog-liste .p-satir-ad > b"), function (b) { return b.textContent; });
    if (kendi && satirlar.some(function (a) { return BASLAT_TANIM.some(function (b) { return b.ad === a && b.exe === PROG.kendiExe; }); })) hata.push("seçme penceresinde yongastream'in kendisi var");
    if (!document.querySelector(".prog-secim")) hata.push("seçme penceresi açılmadı");
    var vaz = [].filter.call(document.querySelectorAll("button"), function (b) { return gor(b) && b.textContent.trim() === T("a.ayarMenusu.vazgec"); }).pop(); if (vaz) vaz.click(); await u(300);
    // Topuz ve makro yolu: nesnesiz çağrı listede bırakır (sadece bu iki çağrı süzer)
    if (kendi) { programSec("Z8M2", false, function () {}); await u(300);
      var s2 = [].map.call(document.querySelectorAll(".prog-liste .p-satir-ad > b"), function (b) { return b.textContent; });
      if (!s2.length) hata.push("eski çağrıda Başlat listesi boş kaldı");
      vaz = [].filter.call(document.querySelectorAll("button"), function (b) { return gor(b) && b.textContent.trim() === T("a.ayarMenusu.vazgec"); }).pop(); if (vaz) vaz.click(); await u(300); }
    // --- Otomasyonlar: tek liste ---
    dzBolumAc("otomasyonlar"); await u(400);
    if (document.getElementById("ayarProgOtomasyon")) hata.push("ikinci otomasyon kutusu duruyor");
    var l = adlar("ayarOtomasyon");
    ["Z8M OBS", "Z8M Program", "Z8M Tetik"].forEach(function (a) { if (l.indexOf(a) < 0) hata.push("listede yok: " + a); });
    var yeniler = [].filter.call(document.querySelectorAll("#ayarOtomasyon .dugme"), function (b) { return (b.getAttribute("data-ipucu") || b.textContent).indexOf(T("a.otomasyon.yeniOtomasyon")) >= 0; });
    if (yeniler.length !== 1) hata.push("Yeni otomasyon düğmesi " + yeniler.length + " tane");
    if (document.querySelector("#ayarOtomasyon .p-satir use[href*=kilit], #ayarOtomasyon [data-simge=kilit]")) hata.push("bilgisayarda kilit simgesi var");
    // Yeni otomasyon: başlıklar OBS / Program / Bekle; program adımıyla kaydedince bilgisayarın dosyasına gider
    var bitti = false;
    baslatKaydet(BASLAT_TANIM.concat([{ id: "z8mNot", tur: "program", ad: "Z8M Not", yol: "C:\\\\Windows\\\\System32\\\\notepad.exe" }]));
    await bekle(function () { return BASLAT_TANIM.some(function (b) { return b.id === "z8mNot"; }); });
    yeniler[0] && yeniler[0].click(); await u(400);
    var g = gruplar();
    if (!g || g.join("/") !== ["OBS", T("a.makro.program"), T("a.makro.bekle")].join("/")) hata.push("adım türü başlıkları: " + (g && g.join("/")));
    var pan = document.getElementById("katman");
    var ad = pan.querySelector("input[type=text], input:not([type])"); ad.value = "Z8M Yeni";
    var tur = pan.querySelector(".oto-yeni select"); tur.value = "programAc"; tur.dispatchEvent(new Event("change")); await u(100);
    var hed = pan.querySelector("[data-rol=hedef]");
    var notExe = (BASLAT_TANIM.filter(function (b) { return b.id === "z8mNot"; })[0] || {}).exe;
    if (!hed || !notExe) hata.push("program hedefi seçilemedi"); else { hed.value = notExe; }
    var btn = function (y) { return [].filter.call(pan.querySelectorAll("button"), function (b) { return gor(b) && ((b.getAttribute("data-ipucu") || "") + b.textContent).indexOf(y) >= 0; })[0]; };
    btn(T("a.otomasyon.adimEkle")).click(); await u(100);
    btn(T("a.ayarMenusu.kaydet")).click();
    await bekle(function () { return (V.otomasyonlar || []).some(function (o) { return o.ad === "Z8M Yeni"; }); }, 5000);
    var yo = (V.otomasyonlar || []).filter(function (o) { return o.ad === "Z8M Yeni"; })[0];
    if (!yo) hata.push("program adımlı yeni otomasyon kaydedilmedi");
    else {
      if (yo.tur !== "program" || yo.adimlar.some(function (a) { return a.exe; })) hata.push("program adımlı otomasyonun ayrıntısı ortak ayarda");
      var ty = otoTanimBul(yo.id);
      if (!ty || !ty.adimlar || ty.adimlar[0].exe !== notExe) hata.push("program adımlı otomasyon bilgisayarın dosyasına gitmedi");
      window.__z8mYeni = yo.id;
    }
    // Sadece OBS adımlı yeni otomasyon ortak ayarda kalır
    otomasyonDuzenle({ id: yeniId(), ad: "", adimlar: [] }, true); await u(300);
    pan = document.getElementById("katman");
    pan.querySelector("input[type=text], input:not([type])").value = "Z8M Yeni OBS";
    tur = pan.querySelector(".oto-yeni select"); tur.value = "bekle"; tur.dispatchEvent(new Event("change")); await u(100);
    btn(T("a.otomasyon.adimEkle")).click(); await u(100); btn(T("a.ayarMenusu.kaydet")).click();
    await bekle(function () { return (V.otomasyonlar || []).some(function (o) { return o.ad === "Z8M Yeni OBS"; }); }, 5000);
    var yo2 = (V.otomasyonlar || []).filter(function (o) { return o.ad === "Z8M Yeni OBS"; })[0];
    if (!yo2 || yo2.tur === "program" || otoTanimBul(yo2.id)) hata.push("OBS adımlı yeni otomasyon ortak ayarda değil");
    // Temizlik
    var sil = function (o) { return !/^Z8M/.test(o.ad || ""); };
    V.otomasyonlar = (V.otomasyonlar || []).filter(sil); kaydet(); await u(400);
    bitti = false;
    otoTanimKaydet(OTO_TANIM.liste.filter(function (t) { return (V.otomasyonlar || []).some(function (o) { return o.id === t.id; }); }), function () { bitti = true; });
    await bekle(function () { return bitti; });
    baslatKaydet(BASLAT_TANIM.filter(function (b) { return b.id !== "z8mNot"; })); await u(300);
    var t = tanimKopya(); t.otoGecis = false;
    t.baglar = t.baglar.filter(function (b) { return b.exe !== "deneme.exe"; }); t.modlar = t.modlar.filter(function (m) { return m.id !== "z8mMod"; });
    t.modEsleme = t.modEsleme.filter(function (e) { return e.mod !== "z8mMod"; });
    bitti = false; programlariGonder(t, function () { bitti = true; }); await bekle(function () { return bitti; });
    if (V.sayfalar.some(function (p) { return p.ad === "Z8M sayfa"; })) { V.sayfalar = V.sayfalar.filter(function (p) { return p.ad !== "Z8M sayfa"; }); kaydet(); await u(400); }
    bolumAc("deck", true);
    return { hata: hata }; })()`, 60000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function z8m1t(k, yer, g) {
  await k.olcu(360, g[1]); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
  const r = await k.js(`(async function () { ${ORTAK}
    var kim = baglanti.kimlik, eskiTanim = kim.tanim;
    if (!kim.tanim) hata.push("kopya telefon Sahip değil");
    kim.tanim = true;
    // Telefona gelen biçim: program otomasyonu V'de taslak (tur: program), OBS otomasyonu adımlarıyla. Sadece bu sayfada (kaydedilmez).
    var V0 = V.otomasyonlar;
    V.otomasyonlar = (V0 || []).concat([{ id: "z8mObsT", ad: "Z8M OBS", adimlar: [{ tur: "bekle", sn: 1 }] }, { id: "z8mProgT", ad: "Z8M Program", tur: "program", adimlar: [{ tur: "bekle" }] }]);
    ayarGrup = "tanim"; bolumAc("ayar", true); await u(400); otomasyonAyarCiz(); await u(200);
    if (document.getElementById("telProgOtomasyon")) hata.push("telefonda ikinci otomasyon kutusu duruyor");
    var satir = function (a) { return [].filter.call(document.querySelectorAll("#telOtomasyon .p-satir"), function (s) { var b = s.querySelector(".p-satir-ad > b"); return b && b.textContent === a; })[0]; };
    var sp = satir("Z8M Program"), so = satir("Z8M OBS");
    if (!sp || !so) hata.push("telefonda tek listede iki otomasyon yok");
    else {
      var kalem = function (s) { return [].some.call(s.querySelectorAll(".dugme"), function (b) { return (b.getAttribute("data-ipucu") || b.getAttribute("aria-label") || "") === T("a.ayarPanelleri.duzenle"); }); };
      var simgeAd = function (s) { var on = s.querySelector(".p-satir-on svg"); return on ? on.innerHTML : ""; };
      if (simgeAd(sp) !== simge("kilit").innerHTML) hata.push("bilgisayara özel otomasyonda kilit simgesi yok");
      if (simgeAd(so) === simge("kilit").innerHTML) hata.push("OBS otomasyonunda kilit var");
      if (kalem(sp)) hata.push("bilgisayara özel otomasyon telefonda düzenlenebiliyor");
      if (!kalem(so)) hata.push("OBS otomasyonunda kalem yok");
    }
    otomasyonDuzenle({ id: "z8mYeniT", ad: "", adimlar: [] }, true); await u(300);
    var g = gruplar();
    if (!g || g.join("/") !== ["OBS", T("a.makro.bekle")].join("/")) hata.push("telefonda adım türü başlıkları: " + (g && g.join("/")));
    panelKapat();
    V.otomasyonlar = V0;
    // Normal telefon: Makrolar sekmesi yok
    kim.tanim = false;
    if (ayarSekmeleri().some(function (x) { return x[0] === "tanim"; })) hata.push("Normal telefonda Makrolar sekmesi var");
    kim.tanim = eskiTanim;
    otomasyonAyarCiz(); ayarGrup = "genel"; bolumAc("deck", true);
    return { hata: hata }; })()`, 30000);
  await k.olcu(g[0], g[1]);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

module.exports = { senaryolar: [
  { ad: "Z8M-1 Bilgisayar: Programa göre sayfa (anahtar, Sayfa grupları, kendisi seçilmez), Otomasyon tek liste, eski veriyle açılış", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: z8m1 },
  { ad: "Z8M-1t Telefon: Otomasyon tek liste, bilgisayara özel olan kilitli, Program başlığı yok, Normal telefonda yok (360 dik)", cihaz: "telefon", birKez: true, calis: z8m1t },
] };
