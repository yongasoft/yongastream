// Tıklama bekçisinin ızgara ve seçim senaryoları (Z7 not 29 + 30, 13.12-k; tiklama-senaryolar.cjs listesine ekler).
//   IZ-1t telefon (360 px dik): sütun sayısı 2…10 (Düzenleyici'nin sütun değişimiyle; ve eski kayıtlardaki elle kare boyu) ızgara ekran dışına
//         taşmaz; o cihazda seçilebilen en çok sütunda kare dokunma hedefinden (--dokun) küçük değil, düğme yazısı karenin içinde.
//         Kullanıcının bulduğu: 10 sütunda kare 44 px'te kalıyor, ızgara ortalandığı için sola doğru ekran dışına kayıyordu.
//   IZ-2  bilgisayar: Düzenleyici → Paneller'de sütun seçici o telefonda dokunulamayacak sütunu sunmaz, "kare boyutu" ayarı yok;
//         parçanın (medya, görev çubuğu…) en küçük boyunun altına küçültülemez; sütun sayısı değişince sınır yeniden uygulanır.
//   IZ-3  bilgisayar: seçili düğmeden çıkış: boş yere dokunma, Esc, Düzenle penceresinde Esc (önce pencere), Kaydet seçimi bırakır; kaydedilmemiş
//         değişiklik kaybolmaz. Not 42: telefonun dışı, sol/sağ sütundaki kart ve başka kontrol de bırakır; seçim kartının içi
//         bırakmaz; başka taslak düğmesi onu seçer.
//   IZ-5  bilgisayar: seçili düğmede tutamaç ve çerçeve dışında öğe yok; boy karttaki seçicilerle değişir.
//   IZ-6  bilgisayar: yatay dikeyden türer, tek Kaydet ikisini gönderir, tuş boyu aynı; elle düzeltilen yatay ezilmez; eski kayıt kopmaz.
//   IZ-4  bilgisayar: düğme başka düğmenin üstüne bırakılınca yer değiştirirler, Geri al döndürür; sığmıyorsa kımıldamaz, nedeni yazar.
// Kopya ortamdadır; gerçek tuş gönderilmez. Değiştirilen düzen sonunda eski hâline döner.
const { uyu } = require("./pencere-ortak.cjs");
const { DURUS_FARK } = require("./tiklama-yardimci.cjs");

async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}

// Panelde ölçüm: ızgaranın ve düğmelerin ekran içinde kalıp kalmadığı, kare, yazının karede kalıp kalmadığı
const OLC = `(function () {
  var iz = document.getElementById("izgara"), r = iz.getBoundingClientRect(), W = document.documentElement.clientWidth, dis = [], yazi = [];
  [].slice.call(iz.querySelectorAll(".tus")).forEach(function (t) {
    var b = t.getBoundingClientRect(); if (!b.width) return;
    if (b.left < -0.5 || b.right > W + 0.5) dis.push((t.getAttribute("aria-label") || t.textContent).slice(0, 12) + "@" + Math.round(b.left) + "–" + Math.round(b.right));
    var a = t.querySelector(":scope > .ad"); if (a && a.getBoundingClientRect().width) { var ab = a.getBoundingClientRect();
      if (ab.left < b.left - 1 || ab.right > b.right + 1 || ab.bottom > b.bottom + 1) yazi.push(a.textContent.slice(0, 12)); }
  });
  var p = document.createElement("span"); p.style.cssText = "position:absolute;visibility:hidden;width:var(--dokun)"; document.body.appendChild(p);
  var dokun = p.getBoundingClientRect().width; p.remove();
  return { sol: Math.round(r.left), sag: Math.round(r.right), W: W, kare: sonKare, dokun: dokun, dis: dis, yazi: yazi,
    enCok: typeof enCokSutun === "function" ? enCokSutun(buCihazDurumu().c, buCihazDurumu().durum, buCihazDurumu().duzen.bosluk) : 0 };
})()`;

async function iz1t(k, yer, g) {
  if (g[0] !== 360) return undefined;
  const neden = [];
  const yedek = await k.js(`(function () { bolumAc("deck", true); var bc = buCihazDurumu(); if (!bc) return null;
    var s0 = sayfa(); window.__izYedek = { duzen: JSON.stringify(bc.duzen), n: s0.dugmeler.length };
    for (var i = 0; i < 12; i++) s0.dugmeler.push({ id: "izD" + i, yazi: "Masaüstü " + i, simge: "yildiz", w: 1, h: 1, gorev: { tur: "yayin" } });
    deckCiz(); return true; })()`);
  if (!yedek) return "telefonda bu cihazın düzeni yok (senaryo kurulamadı)";
  try {
    for (const [n, kare] of [[2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [10, 0], [10, 200], [4, 200]]) {
      await k.js(`(function () { var d = buCihazDurumu().duzen; sutunDegistir(d, ${n}); d.kare = ${kare}; deckCiz(); return true; })()`);
      await uyu(700);
      const o = await k.js(OLC);
      const ad = n + " sütun" + (kare ? " (eski elle kare " + kare + ")" : "");
      if (o.sol < -0.5 || o.sag > o.W + 0.5) neden.push(`${ad}: ızgara ekran dışına taşıyor (${o.sol}–${o.sag}, ekran ${o.W})`);
      if (o.dis.length) neden.push(`${ad}: ekran dışında düğme: ${o.dis.slice(0, 3).join(", ")}`);
      if (o.enCok && n <= o.enCok && o.kare < o.dokun - 0.5) neden.push(`${ad}: kare ${o.kare} px dokunma hedefinden (${o.dokun}) küçük`);
      if (o.enCok && n <= o.enCok && o.yazi.length) neden.push(`${ad}: düğme yazısı karenin dışına taşıyor: ${o.yazi.slice(0, 3).join(", ")}`);
      if (!o.enCok && n === 2) neden.push("enCokSutun yok (o cihazda seçilebilecek en çok sütun hesaplanmıyor)");
    }
  } finally {
    // Temizlik sunucuya da yazılır (DT kalan bulgular 15.12): deneme düğmeleri senaryo sırasında ortak ayarla sunucuya gidiyordu, sadece
    // ekrandan silinince sayfa yenilendiğinde geri geliyordu; telefon taraması "Masaüstü 0…11"e (görevi yayın) basıp kayda hata düşürüyordu.
    await k.js(`(function () { var bc = buCihazDurumu(), y = window.__izYedek; Object.assign(bc.duzen, JSON.parse(y.duzen));
      V.sayfalar.forEach(function (s) { s.dugmeler = s.dugmeler.filter(function (d) { return !/^izD/.test(d.id); }); }); kaydet(); deckCiz(); return true; })()`);
    await uyu(800);
  }
  return neden.length ? neden.join(" | ") : true;
}

// Düzenleyici'yi 360 px'lik bir telefon cihazıyla, boş bir deneme sayfasında açar. dzTopla açık cihazı ve duruşu geri koyar: IZ-6 "yatay"da
// bırakınca bağlı telefonun hiç kaydedilmemiş yatayı açılıyor, sonraki senaryo (Z7-13-l) onu kaydedilmemiş değişiklik görüyordu (DT C3).
const SAYFA = "izDeneme";
async function dzKur(k) {
  await k.olcu(1366, 900); await uyu(300);
  const ok = await k.js(`(function () {
    if (!V.cihazlar.some(function (c) { return c.id === "izTel"; })) V.cihazlar.push({ id: "izTel", ad: "IZ telefon", tur: "telefon", olcu: { g: 360, y: 780 } });
    V.sayfalar = V.sayfalar.filter(function (p) { return p.id !== "${SAYFA}"; }); V.sayfalar.push({ id: "${SAYFA}", ad: "IZ", dugmeler: [] });
    bolumAc("duzen", true); dzBolumAc("paneller"); if (dz.cihazId !== "izTel") window.__izOnce = { cihaz: dz.cihazId, durum: dz.durum }; dz.cihazId = "izTel"; dz.durum = "dikey"; dz.sayfaId = "${SAYFA}"; dz.secili = null; dzCiz(); return true; })()`);
  await uyu(500); await k.yardimci();
  return ok && (await bekle(k, `dz.yerlesimEl && dz.yerlesimEl.isConnected && dzSayfa().id === "${SAYFA}" && dzCihaz().id === "izTel"`));
}
async function dzTopla(k) {
  await k.js(`(function () { V.sayfalar = V.sayfalar.filter(function (p) { return p.id !== "${SAYFA}"; }); V.cihazlar = V.cihazlar.filter(function (c) { return c.id !== "izTel"; });
    Object.keys(V.duzenler).concat(Object.keys(V.taslaklar)).forEach(function (kk) { if (/^izTel\\|/.test(kk)) { delete V.duzenler[kk]; delete V.taslaklar[kk]; } });
    var o = window.__izOnce || {}; delete window.__izOnce; dz.cihazId = o.cihaz || null; dz.durum = o.durum || "dikey"; dz.secili = null; kaydet(); dzCiz(); return true; })()`);
  await uyu(300);
}
// Taslağa bir parça koyar (sayfaya ekler, taslakta yerini verir)
const PARCA_KOY = `function (id, tur, w, h, x, y) { var p = dzSayfa(); p.dugmeler.push({ id: id, yazi: tur, simge: "nota", w: w, h: h, gorev: { tur: tur } });
  dz.duzen.sayfalar[p.id] = dz.duzen.sayfalar[p.id] || {}; dz.duzen.sayfalar[p.id][id] = { x: x, y: y, w: w, h: h }; kaydet(); dzCiz(); return true; }`;

async function iz2(k) {
  const neden = [];
  try {
    if (!(await dzKur(k))) return "Düzenleyici 360 px telefonla açılmadı";
    // 1) Sütun seçici: en çok değer o cihazda dokunulabilecek kadar; kare boyutu ayarı yok
    const s = await k.js(`(function () { var iz = document.getElementById("dzIzgara"), en = [].slice.call(iz.querySelectorAll("input[type=range]")).length;
      var sec = iz.querySelector(".p-adim-secici, .adim-secici"); var dg = iz.querySelector("[data-en-cok], input[type=number]");
      var yazi = iz.textContent, kare = T("a.duzenleyici.kareBoyutu"), oto = T("a.duzenleyici.kareBoyutuOtomatik");
      return { kareVar: yazi.indexOf(kare) >= 0 || yazi.indexOf(oto) >= 0, enCok: typeof enCokSutun === "function" ? enCokSutun(dzCihaz(), dz.durum, dz.duzen.bosluk) : 0 }; })()`);
    if (s.kareVar) neden.push("Izgara kartında hâlâ kare boyutu ayarı var");
    if (!s.enCok || s.enCok >= 10) neden.push("360 px telefonda en çok sütun sınırı yok (" + s.enCok + ")");
    // Seçicide en çok değerin üstüne çıkılamıyor: + düğmesine en çok değerde basılamaz
    if (s.enCok) {
      await k.js(`(function () { sutunDegistir(dz.duzen, ${s.enCok}); dzCiz(); return true; })()`); await uyu(300);
      const t = await k.tikla(`$document.querySelector("#dzIzgara .p-sayi-ic button:last-child")`);
      await uyu(300);
      const sut = await k.js(`dz.duzen.sutun`);
      if (t !== "tamam") neden.push("sütun seçicinin artısına basılamadı: " + t);
      else if (sut !== s.enCok) neden.push(`en çok sütunda (${s.enCok}) artıya basınca sütun ${sut} oldu`);
    }
    // 2) Eski kayıt: 10 sütun + elle kare → Düzenleyici açılınca kopmaz, taslak o cihazın en çok sütununa iner
    await k.js(`(function () { dz.duzen.sutun = 10; dz.duzen.kare = 180; dzCiz(); return true; })()`); await uyu(300);
    const e = await k.js(`({ sutun: dz.duzen.sutun, m: dz.m.sut, gridW: dz.m.gridW, aw: dz.m.a.w })`);
    if (s.enCok && e.m > s.enCok) neden.push(`eski 10 sütunlu kayıt taslakta ${e.m} sütunla çiziliyor`);
    if (e.gridW > e.aw + 0.5) neden.push(`taslakta ızgara ekrandan geniş (${e.gridW} > ${e.aw})`);
    // 3) Parçaların en küçük boyu: medya ve görev çubuğu 1×1 konunca en küçük boya çıkar; seçim kartında altına inilmez
    await k.js(`(function () { sutunDegistir(dz.duzen, 4); dzCiz(); return true; })()`); await uyu(200);
    await k.js(`(${PARCA_KOY})("izMedya", "medya", 1, 1, 0, 0)`);
    await k.js(`(${PARCA_KOY})("izGc", "gorevCubugu", 1, 1, 0, 4)`);
    await uyu(300);
    const p = await k.js(`(function () { var f = typeof parcaEnKucuk === "function" ? parcaEnKucuk : null; if (!f) return null;
      return { medya: f({ gorev: { tur: "medya" } }, dz.m), gc: f({ gorev: { tur: "gorevCubugu" } }, dz.m), duz: f({ gorev: { tur: "yayin" } }, dz.m),
        yM: dz.yerler.izMedya, yG: dz.yerler.izGc }; })()`);
    if (!p) neden.push("parcaEnKucuk yok (parçaların en küçük boyu tek yerde tanımlı değil)");
    else {
      if (p.duz.w !== 1 || p.duz.h !== 1) neden.push("sıradan düğmenin en küçük boyu 1×1 değil: " + JSON.stringify(p.duz));
      if (!(p.medya.w > 1 || p.medya.h > 1)) neden.push("medyanın en küçük boyu 1×1");
      if (p.yM.w < p.medya.w || p.yM.h < p.medya.h) neden.push("1×1 konan medya en küçük boya çıkarılmadı: " + JSON.stringify(p.yM) + " < " + JSON.stringify(p.medya));
      if (p.yG.w < p.gc.w || p.yG.h < p.gc.h) neden.push("1×1 konan görev çubuğu en küçük boya çıkarılmadı: " + JSON.stringify(p.yG));
      // En küçük boyda içerik tam: medyada üst satır, süre ve tuşlar; görev çubuğunda iki kat, hiçbiri parçanın dışına taşmıyor
      // Bir şey çalıyormuş gibi ölçülür (DT kalan bulgular 15.12): çalan yokken süre çubuğu bilerek gizli (Parca.medyaKontrol); medya durumu
      // kopya sunucuda bilgisayarın o anki gerçek çalanından geliyordu, senaryo ona bağlı kalıyordu. Ölçümden sonra eski durum geri konur.
      const ic = await k.js(`(function () { var gor = function (e) { return !!e && getComputedStyle(e).display !== "none"; }, n = [];
        var eskiMedya = MEDYA; MEDYA = { destek: true, secili: "izm", oturumlar: [{ id: "izm", uygulama: "Deneme", simdiki: true, baslik: "Deneme şarkı", sanatci: "Deneme", album: "",
          durum: "caliyor", konum: 30, toplam: 180, yetenek: { oynat: true, duraklat: true, onceki: true, sonraki: true, sarma: true } }] }; medyaParcalariGuncelle();
        try {
        var md = dz.yerlesimEl.querySelector('[data-id="izMedya"]'), gc = dz.yerlesimEl.querySelector('[data-id="izGc"]');
        ["p-medya-ust", "p-medya-sure", "p-medya-dugmeler"].forEach(function (s) { if (!gor(md && md.querySelector("." + s))) n.push("medyada ." + s + " gizli"); });
        var gd = gc && gc.querySelector(".p-gc-dugme"); if (!gd || getComputedStyle(gd).flexDirection !== "column") n.push("görev çubuğu iki kat değil");
        [md, gc].forEach(function (t) { if (!t) return; var r = t.getBoundingClientRect();
          [].slice.call(t.querySelectorAll(".p-medya > *, .p-gc-dugme > *")).forEach(function (c) { var b = c.getBoundingClientRect();
            if (b.width && (b.bottom > r.bottom + 1 || b.right > r.right + 1)) n.push(t.getAttribute("data-id") + " içinde taşan ." + c.className); }); });
        } finally { MEDYA = eskiMedya; medyaParcalariGuncelle(); }
        return n; })()`);
      if (ic.length) neden.push("en küçük boyda içerik eksik: " + ic.join(", "));
      // Düzenle penceresi (P4): bu cihazdaki yer bölümünde genişlik seçicisinin en küçüğü parçanın en küçüğü
      await k.js(`(function () { dz.secili = "izMedya"; dzCiz(); return true; })()`); await uyu(250);
      await k.js(`(function () { var y = dz.yerler.izMedya; y.w = parcaEnKucuk({ gorev: { tur: "medya" } }, dz.m).w; y.h = parcaEnKucuk({ gorev: { tur: "medya" } }, dz.m).h; dzCiz(); return true; })()`);
      await uyu(250);
      const acM = await k.js(`(function () { var t = dz.yerlesimEl.querySelector('[data-id="izMedya"]'); if (!t) return "düğme yok"; t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.duzenle"); }); if (!b) return "sağ tık menüsünde Düzenle yok"; b.click(); return document.querySelector("#katman .dz-yer-bolum") ? true : "Düzenle penceresinde bu cihazdaki yer bölümü yok"; })()`); await uyu(250);
      const kart = acM === true ? await k.js(`[].slice.call(document.querySelectorAll("#katman .dz-yer-bolum .p-sayi-ic")).map(function (s) { return s.querySelector("button").disabled; })`) : [];
      await k.js(`(function () { panelKapat(); return true; })()`);
      if (acM !== true) neden.push("medya: " + acM);
      else if (kart.length < 2) neden.push("Düzenle penceresinde genişlik/yükseklik seçicisi yok");
      else if (!kart[0] || !kart[1]) neden.push("Düzenle penceresinde medya en küçük boyda ama eksi hâlâ basılır: " + JSON.stringify(kart));
      // Sütun sayısı değişince sınır yeniden uygulanır (daha çok sütun = daha küçük kare = daha çok kare gerekir)
      const s2 = s.enCok || 6;
      await k.js(`(function () { dz.secili = null; sutunDegistir(dz.duzen, ${s2}); dzCiz(); return true; })()`); await uyu(300);
      const p2 = await k.js(`({ en: parcaEnKucuk({ gorev: { tur: "medya" } }, dz.m), y: dz.yerler.izMedya || null })`);
      if (p2.y && (p2.y.w < p2.en.w || p2.y.h < p2.en.h)) neden.push(`${s2} sütuna geçince medya en küçük boyun altında kaldı: ` + JSON.stringify(p2));
    }
  } finally { await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

async function iz3(k) {
  const neden = [];
  try {
    if (!(await dzKur(k))) return "Düzenleyici 360 px telefonla açılmadı";
    await k.js(`(${PARCA_KOY})("izA", "yayin", 1, 1, 0, 0)`);
    await k.js(`(${PARCA_KOY})("izB", "yayin", 1, 1, 2, 0)`);
    await uyu(300);
    const sec = async () => {
      const t = await k.tikla(`$dz.yerlesimEl.querySelector('[data-id="izA"]')`);
      await uyu(500);
      return t === "tamam" && (await k.js(`dz.secili === "izA"`));
    };
    const birakildi = (ne) => k.js(`(function () { return dz.secili === null && !document.querySelector("#katman .dz-yer-bolum") ? true : "${ne}: seçim kalkmadı (dz.secili=" + dz.secili + ")"; })()`);
    // 1) Boş yere dokunma (boş hücre)
    if (!(await sec())) return "düğmeye dokununca seçilmedi";
    await k.js(`(function () { dz.duzen.sayfalar["${SAYFA}"].izB.x = 3; kaydet(); dzCiz(); return true; })()`); // kaydedilmemiş değişiklik
    await uyu(200);
    const bos = await k.js(`(function () { var r = dz.yerlesimEl.getBoundingClientRect(), s = dz.olcek, m = dz.m; return { x: r.left + (1 * m.adim + m.kare / 2) * s, y: r.top + (2 * m.adim + m.kare / 2) * s }; })()`);
    await k.fareBas(bos.x, bos.y); await uyu(400);
    let r = await birakildi("boş yere dokunma"); if (r !== true) neden.push(r);
    // 2) Esc
    if (!(await sec())) return "düğmeye dokununca seçilmedi (2)";
    await k.esc(); await uyu(300);
    r = await birakildi("Esc"); if (r !== true) neden.push(r);
    // 3) Düzenle penceresi (P4): ilk Esc pencereyi kapatır, seçim kalır; ikinci Esc seçimi bırakır
    if (!(await sec())) return "düğmeye dokununca seçilmedi (3)";
    const acA = await k.js(`(function () { var t = dz.yerlesimEl.querySelector('[data-id="izA"]'); if (!t) return "düğme yok"; t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.duzenle"); }); if (!b) return "sağ tık menüsünde Düzenle yok"; b.click(); return document.querySelector("#katman .dz-yer-bolum") ? true : "Düzenle penceresinde bu cihazdaki yer bölümü yok"; })()`); await uyu(300);
    if (acA !== true) neden.push(acA);
    else {
      await k.esc(); await uyu(300);
      if (!(await k.js(`!document.querySelector("#katman .dz-yer-bolum") && dz.secili === "izA"`))) neden.push("Düzenle penceresinde Esc: pencere kapanmadı ya da seçim kalktı");
      await k.esc(); await uyu(300); r = await birakildi("pencereden sonra Esc"); if (r !== true) neden.push(r);
    }
    // Seçimi bırakmak kaydedilmemiş değişikliği silmez
    if (!(await k.js(`JSON.stringify(V.taslaklar[duzenAnahtar(dzCihaz(), dz.durum)]) !== JSON.stringify(V.duzenler[duzenAnahtar(dzCihaz(), dz.durum)]) && dz.duzen.sayfalar["${SAYFA}"].izB.x === 3`)))
      neden.push("seçimi bırakınca kaydedilmemiş değişiklik kayboldu");
    // 4) Kaydet seçimi bırakır
    if (!(await sec())) return "düğmeye dokununca seçilmedi (4)";
    await k.js(`(function () { dzGonderGercek(); return true; })()`); await uyu(400);
    r = await birakildi("Kaydet"); if (r !== true) neden.push(r);
    // Not 42: telefonun dışına, sol/sağ sütundaki karta, başka bir kontrole dokunmak da bırakır; başka taslak düğmesi onu seçer
    const nokta = (kosul) => k.js(`(function () { var b = document.getElementById("bolum-duzen").getBoundingClientRect();
      for (var y = b.top + 20; y < Math.min(b.bottom, innerHeight) - 10; y += 14) for (var x = b.left + 10; x < b.right - 10; x += 14) {
        var n = document.elementFromPoint(x, y); if (!n || !document.getElementById("bolum-duzen").contains(n)) continue;
        if (${kosul}) return { x: x, y: y, ne: n.className || n.tagName };
      } return null; })()`);
    const yollar = [
      ["telefonun dışındaki boş alan", `!n.closest(".cerceve, .dz-sol, .dz-sag, button, input, select, a, [tabindex], [data-id]") && !n.closest("[class*=sanal]")`],
      ["sol sütundaki kart (boş yeri)", `n.closest(".dz-sol") && !n.closest("button, input, select, a, [tabindex], [role=button], label, details, summary")`],
      ["sağ sütundaki başka kart", `n.closest(".dz-sag") && !n.closest("button, input, select, a, [tabindex], [role=button], label")`],
    ];
    for (const [ne, kosul] of yollar) {
      if (!(await sec())) return "düğmeye dokununca seçilmedi (" + ne + ")";
      const n = await nokta(kosul);
      if (!n) { neden.push(ne + ": dokunacak yer bulunamadı"); continue; }
      await k.fareBas(n.x, n.y); await uyu(400);
      r = await birakildi(ne); if (r !== true) neden.push(r + " [" + n.ne + "]");
    }
    // Başka bir kontrol ("Satır ekle"): kendi işi de yapılır (bırakma tıklamayı yutmaz), seçim kalkar
    if (!(await sec())) return "düğmeye dokununca seçilmedi (kontrol)";
    const ek0 = await k.js(`dz.duzen.ekSatir || 2`);
    const ts = await k.tikla(`$document.querySelector("#dzSahne .satir-ekle")`); await uyu(500);
    if (ts !== "tamam") neden.push("Satır ekle'ye basılamadı: " + ts);
    else { r = await birakildi("Satır ekle"); if (r !== true) neden.push(r);
      if ((await k.js(`dz.duzen.ekSatir || 2`)) !== ek0 + 1) neden.push("seçiliyken Satır ekle'nin kendi işi yapılmadı"); }
    // Düzenle penceresinin içine dokunmak seçimi bırakmaz; başka taslak düğmesine dokunmak onu seçer
    if (!(await sec())) return "düğmeye dokununca seçilmedi (pencere)";
    if ((await k.js(`(function () { var t = dz.yerlesimEl.querySelector('[data-id="izA"]'); if (!t) return "düğme yok"; t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.duzenle"); }); if (!b) return "sağ tık menüsünde Düzenle yok"; b.click(); return document.querySelector("#katman .dz-yer-bolum") ? true : "Düzenle penceresinde bu cihazdaki yer bölümü yok"; })()`)) === true) {
      await uyu(300);
      const ic = await k.js(`(function () { var h = document.querySelector("#katman .dz-yer-bolum > h2"); if (!h) return null; h.scrollIntoView({ block: "center" }); var b = h.getBoundingClientRect(); return { x: b.left + 4, y: b.top + b.height / 2 }; })()`);
      if (ic) { await k.fareBas(ic.x, ic.y); await uyu(400); if (!(await k.js(`dz.secili === "izA"`))) neden.push("Düzenle penceresinin içine dokununca seçim kalktı"); }
      await k.js(`(function () { panelKapat(); return true; })()`);
    } else neden.push("pencere testi için Düzenle açılmadı");
    const tb = await k.tikla(`$dz.yerlesimEl.querySelector('[data-id="izB"]')`); await uyu(500);
    if (tb !== "tamam" || !(await k.js(`dz.secili === "izB"`))) neden.push("başka taslak düğmesine dokununca o seçilmedi (dz.secili=" + (await k.js("dz.secili")) + ")");
  } finally { await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

// IZ-4 (not 40): taslakta düğmeyi başka bir düğmenin üstüne bırakınca yer değiştirirler; Geri al eski hâline döndürür;
// boyları farklı ve sığmıyorsa hiçbir şey kımıldamaz, nedeni bildirimde yazar.
async function iz4(k) {
  const neden = [];
  try {
    if (!(await dzKur(k))) return "Düzenleyici 360 px telefonla açılmadı";
    for (const [id, w, h, x, y] of [["izA", 1, 1, 0, 0], ["izB", 1, 1, 2, 0], ["izE", 1, 1, 3, 0], ["izC", 2, 2, 0, 2]]) await k.js(`(${PARCA_KOY})("${id}", "yayin", ${w}, ${h}, ${x}, ${y})`);
    await uyu(300);
    const merkez = (id) => k.js(`(function () { var b = dz.yerlesimEl.querySelector('[data-id="${id}"]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
    const yer = (id) => k.js(`(function () { var o = dz.duzen.sayfalar["${SAYFA}"]["${id}"]; return o.x + "," + o.y; })()`);
    const toastYazi = () => k.js(`(function () { var t = document.getElementById("toast"); return t && t.classList.contains("acik") ? t.textContent : ""; })()`);
    // 1) A'yı B'nin üstüne bırak: yer değiştirirler
    let a = await merkez("izA"), b = await merkez("izB");
    await k.surukle(a.x, a.y, b.x, b.y, 12); await uyu(500);
    if ((await yer("izA")) !== "2,0" || (await yer("izB")) !== "0,0") neden.push("A B'nin üstüne bırakılınca yer değişmedi (A=" + (await yer("izA")) + ", B=" + (await yer("izB")) + ")");
    if (!(await k.js(`JSON.stringify(V.taslaklar[duzenAnahtar(dzCihaz(), dz.durum)]) !== JSON.stringify(V.duzenler[duzenAnahtar(dzCihaz(), dz.durum)])`))) neden.push("yer değiştirme taslağa kaydedilmemiş değişiklik olarak düşmedi");
    // 2) Geri al
    const ga = await k.tikla(`$document.querySelector("#toast.acik .toast-dugme")`); await uyu(400);
    if (ga !== "tamam") neden.push("yer değiştirdikten sonra Geri al yok: " + ga);
    else if ((await yer("izA")) !== "0,0" || (await yer("izB")) !== "2,0") neden.push("Geri al eski yerlere döndürmedi");
    // 3) 2×2 C'yi 1×1 B'nin üstüne bırak: B'nin yerinde E var, C sığmaz → kımıldamaz, nedeni yazar
    const c = await merkez("izC"); b = await merkez("izB");
    await k.surukle(c.x, c.y, b.x, b.y, 12); await uyu(500);
    if ((await yer("izC")) !== "0,2" || (await yer("izB")) !== "2,0") neden.push("sığmayan yer değiştirme yapıldı (C=" + (await yer("izC")) + ", B=" + (await yer("izB")) + ")");
    const ty = await toastYazi();
    if (!/sığmıyor/.test(ty)) neden.push("sığmayınca nedeni görünmedi (bildirim: " + JSON.stringify(ty.slice(0, 80)) + ")");
    // 4) Boş yere taşıma eskisi gibi çalışır
    a = await merkez("izA"); const bos = await k.js(`(function () { var r = dz.yerlesimEl.getBoundingClientRect(), s = dz.olcek, m = dz.m; return { x: r.left + (1 * m.adim + m.kare / 2) * s, y: r.top + (0 * m.adim + m.kare / 2) * s }; })()`);
    await k.surukle(a.x, a.y, bos.x, bos.y, 12); await uyu(500);
    if ((await yer("izA")) !== "1,0") neden.push("boş yere taşıma bozuldu (A=" + (await yer("izA")) + ")");
  } finally { await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

// IZ_GORUNTU=<klasör> verilince IZ-5 ve IZ-6 taslağın görüntüsünü oraya yazar (gözle bakmak için; verilmezse hiçbir şey yapmaz)
async function goruntu(k, ad, ifade) {
  const KLASOR = process.env.IZ_GORUNTU; if (!KLASOR) return;
  const r = await k.js(`(function () { var b = (${ifade}).getBoundingClientRect(); return { x: Math.max(0, b.left), y: Math.max(0, b.top), width: b.width, height: b.height, scale: 1 }; })()`);
  const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 70, clip: r });
  require("fs").writeFileSync(require("path").join(KLASOR, ad + ".jpg"), Buffer.from(g.data, "base64"));
}
// IZ-5 (not 41, son karar): seçili düğmede hiçbir kare boyunda tutamaç yok, çerçevenin dışında öğe yok, sağ tık menüsünde
// Boyutlandır yok; boy sağ tık → Düzenle penceresindeki (P4) + seçicileriyle değişir.
const TUT_OLC = `(function (id) {
  var t = dz.yerlesimEl.querySelector('[data-id="' + id + '"]'), b = t.getBoundingClientRect();
  var tut = [].slice.call(t.querySelectorAll(".tutamac, .dz-x")).filter(function (h) { return getComputedStyle(h).display !== "none"; }).map(function (h) { return h.className; });
  var dis = [].slice.call(t.querySelectorAll("*")).filter(function (h) { var r = h.getBoundingClientRect(); return r.width && r.height && getComputedStyle(h).visibility !== "hidden" &&
    (r.left < b.left - 1 || r.top < b.top - 1 || r.right > b.right + 1 || r.bottom > b.bottom + 1); }).map(function (h) { return (h.getAttribute("class") || h.tagName) + ""; });
  var acik = 0, top = 0;
  for (var i = 0; i < 12; i++) for (var j = 0; j < 12; j++) { var u = document.elementFromPoint(b.left + (i + .5) * b.width / 12, b.top + (j + .5) * b.height / 12); top++;
    if (u && t.contains(u) && !u.closest(".tutamac, .dz-x")) acik++; }
  return { kare: Math.round(b.width), tut: tut, dis: dis, acik: acik / top };
})`;
async function iz5(k) {
  const neden = [];
  try {
    if (!(await dzKur(k))) return "Düzenleyici açılmadı";
    await k.js(`(function () { V.cihazlar.push({ id: "izTab", ad: "IZ tablet", tur: "tablet", olcu: { g: 800, y: 1280 } }); return true; })()`);
    const denemeler = [["izTel", 3], ["izTel", 5], ["izTel", 6], ["izTab", 7], ["izTab", 8]];
    for (const [cihaz, sut] of denemeler) {
      const kur = await k.js(`(function () { dz.cihazId = "${cihaz}"; dz.durum = "dikey"; dz.secili = null; dzCiz(); var en = enCokSutun(dzCihaz(), dz.durum, dz.duzen.bosluk);
        if (${sut} > en) return "en çok " + en; dz.duzen.sutun = ${sut}; var p = dzSayfa(); if (!p.dugmeler.some(function (d) { return d.id === "izA"; })) p.dugmeler.push({ id: "izA", yazi: "Deneme", simge: "nota", w: 1, h: 1, gorev: { tur: "yayin" } });
        dz.duzen.sayfalar[p.id] = { izA: { x: 1, y: 1, w: 1, h: 1 } }; kaydet(); dzCiz(); return true; })()`);
      if (kur !== true) { neden.push(cihaz + " " + sut + " sütun kurulamadı (" + kur + ")"); continue; }
      await uyu(300);
      if ((await k.tikla(`$dz.yerlesimEl.querySelector('[data-id="izA"]')`)) !== "tamam") { neden.push(sut + " sütun: düğmeye basılamadı"); continue; }
      await uyu(400);
      const o = await k.js(`(${TUT_OLC})("izA")`);
      await goruntu(k, "iz5-" + cihaz + "-" + sut, `dz.cerceveEl`);
      const ad = cihaz + " " + sut + " sütun (kare " + o.kare + " px)";
      if (o.tut.length) neden.push(ad + ": düğmede tutamaç var: " + o.tut.join(", "));
      if (o.dis.length) neden.push(ad + ": çerçevenin dışında öğe: " + o.dis.slice(0, 3).join(", "));
      if (o.acik < 0.9) neden.push(ad + ": düğmenin sadece %" + Math.round(o.acik * 100) + "'i açık");
      // Sağ tık menüsünde boy satırı ve tutamaç açılmaz; boy Düzenle penceresindeki seçicilerle (P4)
      const menu = await k.js(`(function () { dz.yerlesimEl.querySelector('[data-id="izA"]').dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        var v = { satir: document.querySelectorAll(".dz-menu button").length, tut: document.querySelectorAll(".yerlesim .tutamac").length }; dzMenuKapat(); return v; })()`);
      if (!menu.satir || menu.tut) neden.push(ad + ": sağ tık " + JSON.stringify(menu));
      // k.tikla: baştaki "$" işareti "bu bir ifade, seçici değil" demektir
      const acY = await k.js(`(function () { var t = dz.yerlesimEl.querySelector('[data-id="izA"]'); if (!t) return "düğme yok"; t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.duzenle"); }); if (!b) return "sağ tık menüsünde Düzenle yok"; b.click(); return document.querySelector("#katman .dz-yer-bolum") ? true : "Düzenle penceresinde bu cihazdaki yer bölümü yok"; })()`); await uyu(300);
      if (acY !== true) neden.push(ad + ": " + acY);
      for (const n of [0, 1]) { await k.tikla(`$document.querySelector("#katman .dz-yer-bolum").querySelectorAll(".p-sayi")[${n}].querySelectorAll("button")[1]`); await uyu(400); }
      await k.js(`(function () { panelKapat(); return true; })()`);
      const yer = await k.js(`(function () { var o = dz.duzen.sayfalar[dzSayfa().id].izA; return o.w + "×" + o.h; })()`);
      if (yer !== "2×2") neden.push(ad + ": seçicilerle boy " + yer + " oldu (2×2 beklenir)");
    }
  } finally { await k.js(`(function () { V.cihazlar = V.cihazlar.filter(function (c) { return c.id !== "izTab"; }); Object.keys(V.duzenler).concat(Object.keys(V.taslaklar)).forEach(function (kk) { if (/^izTab\\|/.test(kk)) { delete V.duzenler[kk]; delete V.taslaklar[kk]; } }); return true; })()`); await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

// IZ-6 (not 43 + 29 eki 3): dikeyde kurulan düzenden yatay kendiliğinden türer; tek Kaydet ikisini gönderir; tuş boyu iki duruşta aynı,
// yatayın sütunu ekrandan; yatayda sütun/boşluk seçilmez; elle düzeltilen yatay ezilmez, tek düğmeyle yeniden türetilir; eski kayıt kopmaz.
async function iz6(k) {
  const neden = [];
  const J = (ifade) => k.js(ifade);
  try {
    if (!(await dzKur(k))) return "Düzenleyici açılmadı";
    for (const [id, x, y] of [["izA", 0, 0], ["izB", 1, 0], ["izC", 2, 0], ["izD", 3, 0], ["izE", 0, 1], ["izF", 1, 1]]) await J(`(${PARCA_KOY})("${id}", "yayin", 1, 1, ${x}, ${y})`);
    await J(`(function () { sutunDegistir(dz.duzen, 4); dzCiz(); return true; })()`);
    const yat = `V.duzenler["izTel|yatay"]`, dik = `V.duzenler["izTel|dikey"]`, S = `["${SAYFA}"]`;
    // 1) Dikeyden Kaydet: yatay türedi, bütün düğmeler orada, tuş boyu aynı, sütun ekrandan
    await J(`(function () { dzGonderGercek(); return true; })()`); await uyu(300);
    const o1 = await J(`(function () { var c = dzCihaz(), y = ${yat}, d = ${dik}; if (!y) return { yok: true };
      var oy = durumOlcu(c, "yatay"), od = durumOlcu(c, "dikey");
      return { turev: !!y.turev, sutun: y.sutun, beklenen: turevSutun(c, "yatay", d), say: Object.keys(y.sayfalar${S} || {}).length,
        kareY: duzenOlcu(y, oy.g, oy.y, cihazSade(c), durusKareUst(c, "yatay", y, d)).kare, kareD: duzenOlcu(d, od.g, od.y, cihazSade(c)).kare,
        panel: durusKareUst(c, "yatay", y, d) }; })()`);
    if (o1.yok) return "dikeyden kaydedince yatay düzen oluşmadı";
    if (!o1.turev) neden.push("yatay türemiş işaretli değil");
    if (o1.sutun !== o1.beklenen || o1.sutun <= 4) neden.push("yatay sütunu " + o1.sutun + " (ekrandan beklenen " + o1.beklenen + ")");
    if (o1.say !== 6) neden.push("yatayda " + o1.say + " düğme var (6 beklenir)");
    if (o1.kareY !== o1.kareD || o1.panel !== o1.kareD) neden.push("tuş boyu farklı: dikey " + o1.kareD + ", yatay " + o1.kareY + ", telefon üst sınırı " + o1.panel);
    // 2) Yatayı açınca kaydedilmemiş değişiklik yok; sütun/boşluk seçici yok, yerine bilgi satırı
    await J(`(function () { dz.durum = "yatay"; dz.secili = null; dzCiz(); return true; })()`); await uyu(300);
    const o2 = await J(`({ rozet: !document.querySelector(".kaydedilmedi-rozet.p-yer-tutar"), secici: !!document.querySelector("#dzIzgara .p-sayi-secici, #dzIzgara input"), bilgi: (document.querySelector("#dzIzgara .bilgi") || {}).textContent || "" })`);
    if (o2.rozet) neden.push("yatayı açınca 'kaydedilmemiş değişiklik' çıktı: " + (await J(`(function () { var c = dzCihaz(); return JSON.stringify(cihazDurumlari(c).map(function (dd) { var kk = duzenAnahtar(c, dd[0]), t = V.taslaklar[kk], a = duzenAl(c, dd[0]); if (!t || JSON.stringify(t) === JSON.stringify(a)) return null;
      var f = Object.keys(Object.assign({}, t, a)).filter(function (x) { return JSON.stringify(t[x]) !== JSON.stringify((a || {})[x]); }); return dd[0] + ": " + f.map(function (x) { return x + "=" + JSON.stringify(t[x]).slice(0, 300) + " / " + JSON.stringify((a || {})[x]).slice(0, 1500); }).join("; "); }).filter(Boolean)); })()`).catch((h) => h.message)));
    if (o2.secici) neden.push("yatayda sütun/boşluk seçici duruyor");
    await goruntu(k, "iz6-yatay", `document.querySelector("#bolum-duzen .dz")`);
    // 3) Dikeyde yeni düğme → yatayda kendiliğinden görünür; yataydan Kaydet ikisini gönderir
    await J(`(function () { dz.durum = "dikey"; dzCiz(); return true; })()`);
    await J(`(${PARCA_KOY})("izG", "yayin", 1, 1, 2, 1)`);
    await J(`(function () { dz.durum = "yatay"; dzCiz(); return true; })()`); await uyu(200);
    if (!(await J(`!!dz.duzen.sayfalar${S}.izG`))) neden.push("dikeye eklenen düğme yatay taslakta görünmedi");
    await J(`(function () { dzGonderGercek(); return true; })()`); await uyu(300);
    if (!(await J(`!!(${dik}.sayfalar${S}.izG && ${yat}.sayfalar${S}.izG)`))) neden.push("yataydan Kaydet dikeyi ve yatayı birlikte göndermedi");
    // 4) Yatayda elle düzeltme korunur; dikey değişip kaydedilince ezilmez
    await J(`(function () { var o = dz.duzen.sayfalar${S}.izA; o.x = dz.duzen.sutun - 1; o.y = 2; kaydet(); dzCiz(); return true; })()`); await uyu(200);
    if (!(await J(`!!dz.duzen.kendi`))) neden.push("yatayda elle taşıma 'elle düzeltildi' sayılmadı");
    const elleX = await J(`dz.duzen.sutun - 1`);
    await J(`(function () { dzGonderGercek(); dz.durum = "dikey"; dzCiz(); var o = dz.duzen.sayfalar${S}.izB; o.x = 3; o.y = 2; kaydet(); dzGonderGercek(); return true; })()`); await uyu(300);
    const o4 = await J(`(function () { var a = ${yat}.sayfalar${S}.izA; return { x: a.x, y: a.y, kendi: !!${yat}.kendi, sutun: ${yat}.sutun, b: turevSutun(dzCihaz(), "yatay", ${dik}) }; })()`);
    if (o4.x !== elleX || o4.y !== 2 || !o4.kendi) neden.push("elle düzeltilmiş yatay dikey kaydedilince ezildi (" + JSON.stringify(o4) + ")");
    if (o4.sutun !== o4.b) neden.push("elle düzeltilmiş yatayın sütunu dikeye uymadı");
    // 5) Yatayda "Dikey düzene göre yeniden diz" tek düğme; Geri al ile geri döner
    await J(`(function () { dz.durum = "yatay"; dzCiz(); return true; })()`); await uyu(200);
    const yd = await k.tikla(`$document.querySelector("#dzDurusKopya button")`); await uyu(300);
    if (yd !== "tamam") neden.push("elle düzeltilmiş yatayda yeniden diz düğmesi yok: " + yd);
    else if (!(await J(`!dz.duzen.kendi && !!dz.duzen.turev && dz.duzen.sayfalar${S}.izA.x === 0`))) neden.push("yeniden diz yatayı dikeyden türetmedi");
    // 6) Eski kayıt (işaretsiz, elle kaydedilmiş, 9 sütun): açılır, kendi sayılır, yeri korunur, sütun ekrana uyar
    await J(`(function () { var y = { sutun: 9, kare: 0, bosluk: 10, elle: true, sayfalar: {} }; y.sayfalar["${SAYFA}"] = { izA: { x: 1, y: 3, w: 1, h: 1 } };
      V.duzenler["izTel|yatay"] = y; delete V.taslaklar["izTel|yatay"]; dz.durum = "yatay"; dzCiz(); dzGonderGercek(); return true; })()`); await uyu(300);
    const o6 = await J(`(function () { var y = ${yat}, a = y.sayfalar${S}.izA; return { kendi: !!y.kendi, a: a ? a.x + "," + a.y : "yok", sutun: y.sutun, b: turevSutun(dzCihaz(), "yatay", ${dik}) }; })()`);
    if (!o6.kendi || o6.a !== "1,3" || o6.sutun !== o6.b) neden.push("eski kayıt bozuldu ya da uymadı (" + JSON.stringify(o6) + ")");
  } catch (e) { neden.push("hata: " + e.message); } finally { await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

// IZ-7 (DT C3): değişiklik yokken "kaydedilmemiş değişiklik" denmez. Kullanıcının yolları: boş sayfa ekle, panelde sayfaya bak, yön değiştir,
// sayfa sil (gerçek sil onayıyla). Sayfa silmek türemiş yatayı "elle düzeltilmiş" saydırmaz. Gerçek değişiklik ise görünmeye devam eder.
async function iz7(k) {
  const neden = [];
  const J = (ifade) => k.js(ifade);
  // Açık çizimdeki rozet, durum satırı ve Geri al birlikte okunur; beklenen: kirli mi
  const bak = async (ad, kirli) => { await uyu(200);
    const o = await J(`({ r: !document.querySelector(".kaydedilmedi-rozet.p-yer-tutar"), g: !document.getElementById("dzGeriAl").disabled, fark: ${DURUS_FARK} })`);
    if (o.r !== kirli || o.g !== kirli) neden.push(ad + ": " + (kirli ? "değişiklik var ama görünmüyor" : "değişiklik yokken kaydedilmemiş diyor " + o.fark)); };
  const durus = (d) => J(`(function () { dz.durum = "${d}"; dz.secili = null; dzCiz(); return true; })()`);
  const sil = async (id) => { await J(`(function () { sayfaSil(V.sayfalar.filter(function (x) { return x.id === "${id}"; })[0]); return true; })()`); await uyu(300);
    const s = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`); if (s !== "tamam") neden.push("sayfa silme onayına basılamadı: " + s); await uyu(300); };
  // Kullanıcının "Sayfa ekle"deki adı yazıp onayladığı işlev; eklenen sayfanın kimliğini verir
  const ekle = async () => { const id = await J(`(function () { sayfaEkleAdli("IZ7", ""); panelKapat(); dzCiz(); return dz.sayfaId; })()`); await uyu(300); return id; };
  try {
    if (!(await dzKur(k))) return "Düzenleyici açılmadı";
    // Hiç kaydedilmemiş cihazda yatayı açıp dikeye dönmek değişiklik değildir
    await bak("yeni cihazda", false);
    await durus("yatay"); await uyu(200); if (await J(`typeof dzFarkli !== "function" || dzFarkli(dzCihaz(), "yatay", false)`)) neden.push("telefon geri çevrilince Düzenleyici takip etmez (yatay değişmiş sayılıyor)");
    await durus("dikey"); await bak("yeni cihazda yatayı açıp dikeye dönünce", false);
    await J(`(${PARCA_KOY})("izA", "yayin", 1, 1, 0, 0)`);
    await J(`(function () { dzGonderGercek(); return true; })()`);
    await bak("kaydedince", false);
    const bos = await ekle();
    await bak("boş sayfa ekleyince (dikey)", false);
    await durus("yatay"); await bak("boş sayfa ekleyip yatayı açınca", false);
    await durus("dikey"); await bak("dikeye dönünce", false);
    await sil(bos); await bak("boş sayfayı silince", false);
    await durus("yatay"); await bak("boş sayfayı silip yatayı açınca", false);
    if (await J(`!!dz.duzen.kendi`)) neden.push("boş sayfa silmek yatayı elle düzeltilmiş saydı");
    // Dolu sayfa: ekle, düğme koy, kaydet, sil
    await durus("dikey"); const dolu = await ekle();
    await J(`(${PARCA_KOY})("izB", "yayin", 1, 1, 0, 0)`);
    await bak("düğme ekleyince", true);
    await J(`(function () { dzGonderGercek(); return true; })()`); await durus("yatay"); await bak("dolu sayfayı kaydedince", false);
    await durus("dikey"); await sil(dolu); await durus("yatay"); await bak("dolu sayfayı silip yatayı açınca", false);
    if (await J(`!!dz.duzen.kendi`)) neden.push("dolu sayfa silmek yatayı elle düzeltilmiş saydı");
    // Panelde gezmek: panel baktığı sayfanın girdisini cihazın kayıtlı düzenine, baktığı sırayla koyar (telefon ve bilgisayar paneli)
    await durus("dikey");
    await J(`(function () { var d = duzenAl(dzCihaz(), "dikey"); ["iz7s1", "iz7s2"].forEach(function (id) { V.sayfalar.push({ id: id, ad: id, dugmeler: [] }); });
      ["iz7s2", "iz7s1"].forEach(function (id) { sayfaYerleri(d, V.sayfalar.filter(function (x) { return x.id === id; })[0]); }); dzCiz(); return true; })()`);
    await bak("panelde yeni sayfalara bakınca", false);
    await J(`(function () { dz.sayfaId = "iz7s1"; dzCiz(); return true; })()`); await bak("bakılan sayfayı Düzenleyici'de açınca", false);
    // Dolu sayfayı boşaltmak gerçek değişikliktir
    await J(`(function () { dz.sayfaId = "${SAYFA}"; dzCiz(); dz.duzen.sayfalar["${SAYFA}"] = {}; dzCiz(); return true; })()`); await bak("dolu sayfayı boşaltınca", true);
  } catch (e) { neden.push("hata: " + e.message); } finally {
    await J(`(function () { var g = V.sayfalar.filter(function (x) { return /^iz7s/.test(x.id) || x.ad === "IZ7"; }).map(function (x) { return x.id; });
      V.sayfalar = V.sayfalar.filter(function (x) { return g.indexOf(x.id) < 0; });
      ["duzenler", "taslaklar"].forEach(function (t) { Object.keys(V[t]).forEach(function (kk) { g.forEach(function (id) { delete V[t][kk].sayfalar[id]; }); }); }); return true; })()`);
    await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

// IZ-8 (KU 3): düğme seçiliyken soldaki listede kapalı başlığa tek basış bölümü açar ve açık bırakır (seçimi bırakan yeniden çizim
// kapatmasın); ikinci basış kapatır. Üç başlık türü de ölçülür: grup, öbür türün bölümü, Makrolar'ın programa göre alt öbeği.
async function iz8(k) {
  const neden = [];
  try {
    if (!(await dzKur(k))) return "Düzenleyici açılmadı";
    await k.js(`(function () { window.__iz8 = MAKROLAR; MAKROLAR = [{ id: "iz8a", ad: "IZ8", adimlar: [], sadeceProgram: "iz8resim.exe" }];
      kutOtekiAcik = {}; dz.arama = ""; (${PARCA_KOY})("izA", "yayin", 1, 1, 0, 0); return true; })()`);
    const D = (s) => `document.querySelector('#dzPalet ${s}')`;
    for (const [ad, s] of [["öbür türün bölümü", ".kut-oteki"], ["programa göre alt öbek", '.kut-grup[data-grup="makrolar"] > .kut-alt-grup'], ["grup", ".kut-liste > .kut-grup:not(.kut-oteki)"]]) {
      // Üstündekiler açık, kendisi kapalı başlar
      await k.js(`(function () { var b = ${D(s)}; for (var e = b; e; e = e.parentElement) if (e.tagName === "DETAILS") e.open = e !== b; return !!b; })()`); await uyu(200);
      for (const [soz, beklenen] of [["tek basış açmadı", true], ["ikinci basış kapatmadı", false]]) {
        await k.js(`(function () { dz.secili = "izA"; dzCiz(); return true; })()`); await uyu(200);
        const b = await k.tikla("$" + D(s + " > summary")); if (b !== "tamam") { neden.push(ad + ": başlığa basılamadı: " + b); continue; }
        await uyu(350);
        const o = await k.js(`({ acik: !!(${D(s)} || {}).open, secili: dz.secili })`);
        if (o.acik !== beklenen) neden.push(ad + ": " + soz);
        if (o.secili) neden.push(ad + ": seçim bırakılmadı");
      }
    }
  } catch (e) { neden.push("hata: " + e.message); } finally {
    await k.js(`(function () { if (window.__iz8) MAKROLAR = window.__iz8; window.__iz8 = null; kutOtekiAcik = {}; return true; })()`);
    await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

// IZ-9 (KU 3): düğmeyi silmek (gerçek onayıyla) türemiş yatayı "elle düzeltilmiş" yapmaz; yatay dikeyden türemeye devam eder. Elle
// düzeltilmiş yatay, başka düğme silinince de elle düzeltilmiş kalır.
async function iz9(k) {
  const neden = [], J = (i) => k.js(i);
  const durus = (d) => J(`(function () { dz.durum = "${d}"; dz.secili = null; dzCiz(); return true; })()`);
  const sil = async (id) => { await J(`(function () { var p = dzSayfa(); dugmeSil(p.dugmeler.filter(function (x) { return x.id === "${id}"; })[0], p); return true; })()`); await uyu(300);
    const s = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`); if (s !== "tamam") neden.push("silme onayına basılamadı: " + s); await uyu(300); };
  const turemis = () => J(`!!dz.duzen.turev && !dz.duzen.kendi`);
  try {
    if (!(await dzKur(k))) return "Düzenleyici açılmadı";
    for (const [id, x] of [["izA", 0], ["izB", 1], ["izC", 2], ["izD", 3]]) await J(`(${PARCA_KOY})("${id}", "yayin", 1, 1, ${x}, 0)`);
    await J(`(function () { dzGonderGercek(); return true; })()`); await durus("yatay"); await uyu(200);
    if (!(await turemis())) neden.push("hazırlık: yatay türemiş değil");
    await durus("dikey"); await sil("izA"); await durus("yatay"); await uyu(200);
    if (!(await turemis())) neden.push("dikeyde silmek yatayı elle düzeltilmiş yaptı");
    await sil("izB");
    if (!(await turemis())) neden.push("yatayda silmek yatayı elle düzeltilmiş yaptı");
    await J(`(function () { dz.duzen.sayfalar["${SAYFA}"].izC.x = 4; kaydet(); dzCiz(); return true; })()`);
    await sil("izD");
    if (await J(`!dz.duzen.kendi || dz.duzen.sayfalar["${SAYFA}"].izC.x !== 4`)) neden.push("elle düzeltilmiş yatay silmeden sonra korunmadı");
  } catch (e) { neden.push("hata: " + e.message); } finally { await dzTopla(k); }
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "IZ-1t Telefon 360 px: hiçbir sütun sayısında ızgara ekran dışına taşmaz (not 29)", cihaz: "telefon", birKez: true, calis: iz1t },
  { ad: "IZ-2 Düzenleyici: sütun sınırı, kare boyu ayarı yok, parçaların en küçük boyu (not 29)", cihaz: "bilgisayar", birKez: true, calis: iz2 },
  { ad: "IZ-3 Düzenleyici: seçili düğmeden çıkış (not 30, 42)", cihaz: "bilgisayar", birKez: true, calis: iz3 },
  { ad: "IZ-4 Düzenleyici: düğmeyi başka düğmenin üstüne bırakınca yer değiştirir (not 40)", cihaz: "bilgisayar", birKez: true, calis: iz4 },
  { ad: "IZ-5 Düzenleyici: tutamaç yok, boy Düzenle penceresinden (not 41, P4)", cihaz: "bilgisayar", birKez: true, calis: iz5 },
  { ad: "IZ-6 Düzenleyici: yatay dikeyden kendiliğinden türer, tuş boyu aynı (not 43)", cihaz: "bilgisayar", birKez: true, calis: iz6 },
  { ad: "IZ-7 Düzenleyici: değişiklik yokken kaydedilmemiş demez (sayfa ekle, sil, yön değiştir)", cihaz: "bilgisayar", birKez: true, calis: iz7 },
  { ad: "IZ-8 Düzenleyici: düğme seçiliyken listedeki başlık tek basışla açılır", cihaz: "bilgisayar", birKez: true, calis: iz8 },
  { ad: "IZ-9 Düzenleyici: düğme silmek türemiş yatayı elle düzeltilmiş yapmaz", cihaz: "bilgisayar", birKez: true, calis: iz9 },
];
module.exports = { senaryolar };
