// Tıklama bekçisinin Göstergeler senaryosu (KD S3: isler/KD-kategori-duzeni.md "Bitti sayılır: S3 Göstergeler"; tiklama-senaryolar.cjs listesine ekler).
//   KD-S3  bilgisayar: Yayın'ın altında bant/sayaç/liste yerine tek "Göstergeler" satırı · sayfada üç açılır öbek alt alta
//          (Bilgi bantları, İlerleme çubukları, Sayaçlar, Yayın listeleri; dördü aynı kalıp: aynı kart sınıfı, aynı düzey, başlık + açılır ok,
//          iç alt başlık yok, kartlar arası motorun aralığı eşit), başlık "Yayın › Göstergeler" · her öbekte bugünkü satır düğmeleri
//          (göster/gizle, artır/azalt/sıfırla, düzenle, sil, bant öğesi sil) ve yazılı "Yeni …" düğmeleri · "Yeni sayaç" penceresi açılır ·
//          öbek kapanır, hâli hatırlanır, dzBolumAc("sayaclar") öbeği açar · eski kayıtla (dz_bolum=listeler) açılış Göstergeler'e ve
//          o öbek açık düşer.
// Kopya ortamdadır; deneme verisi sadece sayfada (sunucuya kayıt gitmez), sonunda eski hâline döner.
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc } = require("./tiklama-yardimci.cjs");

const GOR = `function (e) { return !!e && e.getClientRects().length > 0; }`;

async function s3(k, yer) {
  const neden = [];
  const r = await menudenAc(k, "yayin", "yayinEkranlari");
  if (r !== true) return r;

  // 1) Menü satırı, sayfa, başlık, öbekler
  const a = await k.js(`(function () { var gor = ${GOR};
    var alt = MENU_BASLIKLARI[0].alt(true), g = alt.filter(function (x) { return x.dz && dzGostergeMi(x.dz); });
    var sayfa = [].filter.call(document.querySelectorAll("#bolum-duzen .dz-bolum"), gor);
    var kartlar = sayfa.length === 1 ? [].filter.call(sayfa[0].querySelectorAll(":scope > .kart[data-gosterge]"), gor) : [];
    // Dört öbek aynı kalıpta (karar 14.12: "bant ve çubukların altında yerler birleşmiş"): aynı sınıf, ilk çocuk başlık (h2) + ok, içte alt başlık yok,
    // kartlar arası boşluk hep aynı ve sayfanın kendi (motor) aralığı
    var sinif = kartlar.map(function (x) { return x.className; }), ara = [];
    for (var i = 1; i < kartlar.length; i++) ara.push(Math.round(kartlar[i].getBoundingClientRect().top - kartlar[i - 1].getBoundingClientRect().bottom));
    // Motorun kartlar arası aralığı (duzenleyici.css .dz-kartlar gap: --a4): jeton ölçülür
    var olc = document.createElement("i"); olc.style.cssText = "position:absolute;visibility:hidden;height:var(--a4)"; (sayfa[0] || document.body).appendChild(olc);
    var motor = Math.round(olc.getBoundingClientRect().height); olc.remove();
    var kalip = { sinif: sinif.filter(function (x) { return x !== sinif[0]; }).length, bas: kartlar.filter(function (x) { return !(x.firstElementChild && x.firstElementChild.tagName === "H2"); }).length,
      altBaslik: kartlar.reduce(function (t, x) { return t + x.querySelectorAll(".p-merkez-baslik, h3").length; }, 0), ara: ara, motor: motor };
    return { gSayi: g.length, gAd: g[0] ? g[0].ad : "", eski: alt.filter(function (x) { return [T("sunucu.bolum.sayaclar"), T("sunucu.bolum.listeler"), T("a.duzenleyici.bantVeCubuklar")].indexOf(x.ad) >= 0; }).length,
      bolum: aktifBolum, sayfa: sayfa.length, sira: kartlar.map(function (x) { return x.dataset.obek; }).join(","), kalip: kalip,
      ok: kartlar.filter(function (x) { return !!x.querySelector(":scope > h2 > button.p-katla"); }).length,
      baslik: $("baslik").textContent, beklenen: T("a.menu.konum", { baslik: T("a.menu.yayin"), alt: T("a.menu.gostergeler") }) }; })()`);
  if (a.gSayi !== 1 || a.gAd !== (await k.js(`T("a.menu.gostergeler")`))) neden.push("Yayın listesinde tek Göstergeler satırı yok: " + JSON.stringify(a));
  if (a.eski) neden.push("Yayın listesinde eski bant/sayaç/liste satırı kaldı");
  if (a.bolum !== "duzen" || a.sayfa !== 1 || a.sira !== "bantlar,cubuklar,sayaclar,listeler") neden.push("Göstergeler sayfası dört öbeği sırayla göstermiyor: " + JSON.stringify(a));
  if (a.ok !== 4) neden.push("öbeklerin açılır oku eksik (" + a.ok + "/4)");
  const kl = a.kalip;
  if (kl.sinif || kl.bas || kl.altBaslik) neden.push("öbekler aynı kalıpta değil: " + JSON.stringify(kl));
  if (kl.motor <= 0 || kl.ara.some((x) => Math.abs(x - kl.motor) > 1)) neden.push("öbekler arası boşluk eşit / motor aralığı değil: " + JSON.stringify(kl));
  if (a.baslik !== a.beklenen) neden.push("başlık: " + a.baslik);

  // 2) Bugünkü işler her öbekte (deneme verisi sadece sayfada)
  const b = await k.js(`(async function () { var gor = ${GOR}, u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    window.__kdS3 = { B: BANT_TANIM, C: CUBUK_TANIM, S: SAYIM_TANIM, SL: SAYIMLAR, L: LISTE_TANIM, LL: LISTELER, BO: BANTLAR };
    BANT_TANIM = [Object.assign(yeniBant(), { id: "kdB", ad: "KDB", ogeler: [{ id: "o1", yazi: "!kd", resim: "" }] })]; BANTLAR = [{ id: "kdB", ad: "KDB", acik: false }];
    SAYIM_TANIM = [Object.assign(yeniSayim(), { id: "kdS", ad: "KDS" })]; SAYIMLAR = [{ id: "kdS", ad: "KDS", deger: 3 }];
    CUBUK_TANIM = [Object.assign(yeniCubuk(), { id: "kdC", ad: "KDC", sayac: "kdS" })];
    LISTE_TANIM = [Object.assign(yeniListe(), { id: "kdL", ad: "KDL" })]; LISTELER = [{ id: "kdL", ad: "KDL", maddeler: [] }];
    dzBolumIcerikCiz(); await u(300);
    var satir = function (kap, ad) { return [].find.call(document.querySelectorAll("#" + kap + " .p-satir"), function (s) { var b = s.querySelector(".p-satir-ad b"); return b && b.textContent.trim() === ad && gor(s); }); };
    var var_ = function (s, ad) { return !!s && [].some.call(s.querySelectorAll(".dugme"), function (x) { return x.getAttribute("data-ipucu") === ad && gor(x); }); };
    var yazili = function (kart, ad) { var kk = document.querySelector('.kart[data-obek="' + kart + '"]'); return !!kk && [].some.call(kk.querySelectorAll(".dugme"), function (x) { return x.textContent.trim() === ad && gor(x); }); };
    var eksik = [], sor = function (ok, ne) { if (!ok) eksik.push(ne); };
    var bs = satir("dzBantlar", "KDB"), og = satir("dzBantlar", "!kd"), cs = satir("dzCubuklar", "KDC"), ss = satir("dzSayaclar", "KDS"), ls = satir("dzListeler", "KDL");
    sor(var_(bs, T("a.obs.goster")), "bant göster"); sor(var_(bs, T("a.ayarPanelleri.duzenle")), "bant düzenle"); sor(var_(bs, T("a.ayarPanelleri.sil")), "bant sil");
    sor(var_(og, T("a.ayarPanelleri.sil")), "bant öğesi sil");
    sor(var_(cs, T("a.ayarPanelleri.duzenle")), "çubuk düzenle"); sor(var_(cs, T("a.ayarPanelleri.sil")), "çubuk sil"); sor(!!cs && cs.textContent.indexOf("KDS · 3/100") >= 0, "çubukta sayaç değeri");
    sor(var_(ss, T("a.parcalar.azaltEtiket", { ad: "KDS" })), "sayaç azalt"); sor(var_(ss, T("a.parcalar.artirEtiket", { ad: "KDS" })), "sayaç artır");
    sor(var_(ss, T("a.ayarlar.sifirla")), "sayaç sıfırla"); sor(var_(ss, T("a.ayarPanelleri.duzenle")), "sayaç düzenle"); sor(var_(ss, T("a.ayarPanelleri.sil")), "sayaç sil");
    sor(!!ss && ss.textContent.indexOf("3") >= 0, "sayaç değeri");
    sor(var_(ls, T("a.ayarPanelleri.duzenle")), "liste düzenle");
    sor(yazili("bantlar", T("a.yayinEkranlari.yeniBant")), "yazılı Yeni bant"); sor(yazili("cubuklar", T("a.yayinEkranlari.yeniCubuk")), "yazılı Yeni çubuk");
    sor(yazili("sayaclar", T("a.dugmePaneli.yeniSayac")), "yazılı Yeni sayaç"); sor(yazili("listeler", T("a.listeler.yeniListe")), "yazılı Yeni liste");
    return eksik; })()`);
  if (b.length) neden.push("Göstergeler'de eksik: " + b.join(", "));
  // Göze bakmak için: S3_GORUNTU=<klasör> verilirse deneme verisiyle sayfa kaydedilir
  if (process.env.S3_GORUNTU) { const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
    require("fs").writeFileSync(require("path").join(process.env.S3_GORUNTU, "gostergeler-" + String(yer).replace(/[^a-z0-9]+/gi, "-").slice(-14).replace(/^-/, "") + ".jpg"), Buffer.from(g.data, "base64")); }

  // 3) "Yeni sayaç" düğmesine basılır: pencere açılır, kapanır
  const yeni = await k.js(`T("a.dugmePaneli.yeniSayac")`);
  const s = await k.tikla(`$[].find.call(document.querySelectorAll('.kart[data-gosterge="sayaclar"] .dugme'), function (x) { return x.textContent.trim() === ${JSON.stringify(yeni)}; })`);
  if (s !== "tamam") neden.push("Yeni sayaç düğmesine basılamadı: " + s);
  else {
    await uyu(400);
    const bas = await k.js(`(function () { var h = document.querySelector("#katman .panel h3"); return h ? h.textContent.trim() : ""; })()`);
    if (bas !== yeni) neden.push("Yeni sayaç penceresi açılmadı (başlık: " + bas + ")");
    await k.katmanKapat("KD-S3", "vazgec");
  }
  await k.js(`(function () { var e = window.__kdS3; BANT_TANIM = e.B; CUBUK_TANIM = e.C; SAYIM_TANIM = e.S; SAYIMLAR = e.SL; LISTE_TANIM = e.L; LISTELER = e.LL; BANTLAR = e.BO; delete window.__kdS3; dzBolumIcerikCiz(); return true; })()`);

  // 4) Öbeği kapat (ok), hâli hatırlanır; dzBolumAc("sayaclar") açar
  const eskiKayit = await k.js(`({ b: localStorage.getItem("yongastream_bolum"), dz: localStorage.getItem("yongastream_dz_bolum"), g: localStorage.getItem(KAPALI_ANAHTAR) })`);
  await uyu(500); // kapanan pencerenin perdesi çekilsin
  const s2 = await k.tikla(`$document.querySelector('.kart[data-gosterge="sayaclar"] > h2 > button.p-katla')`);
  if (s2 !== "tamam") neden.push("Sayaçlar öbeğinin okuna basılamadı: " + s2);
  await uyu(200);
  const c = await k.js(`(function () { var kk = dzGostergeKart("sayaclar"), n = function () { return Object.keys(kapaliBolumler()).length; }, once = { katli: kk.classList.contains("katli"), kayit: n() };
    dzBolumAc("sayaclar"); return { once: once, sonra: kk.classList.contains("katli"), kayit: n() }; })()`);
  if (!c.once.katli) neden.push("Sayaçlar öbeği okla kapanmadı");
  if (c.sonra || c.kayit !== c.once.kayit - 1) neden.push("dzBolumAc(\"sayaclar\") öbeği açmadı ya da açık hâli kaydedilmedi: " + JSON.stringify(c));
  // Bilgi bantları öbeğini okla kapat (açılışta kapalı kalmalı)
  await k.tikla(`$document.querySelector('.kart[data-obek="bantlar"] > h2 > button.p-katla')`);
  const lk = await k.tikla(`$document.querySelector('.kart[data-gosterge="listeler"] > h2 > button.p-katla')`);
  if (lk !== "tamam") neden.push("Yayın listeleri öbeğinin okuna basılamadı: " + lk);

  // 5) Eski kayıtla açılış: dz_bolum=listeler (öbeği okla kapatılmışken) → Göstergeler, Yayın'da, Yayın listeleri öbeği açık; kapalı bırakılan bant öbeği kapalı kalır
  const p = k.durum().p;
  const yukle = async () => { await k.js("location.reload(); true").catch(() => {}); await uyu(800);
    const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000); await uyu(500); await k.yardimci(); return t; };
  try {
    await k.js(`(function () { localStorage.setItem("yongastream_bolum", JSON.stringify({ b: "duzen" })); localStorage.setItem("yongastream_dz_bolum", "listeler"); return true; })()`);
    if (!(await yukle())) neden.push("sayfa yeniden yüklenmedi");
    else {
      const d = await k.js(`(function () { var gor = ${GOR}, m = menuKonum();
        return { b: m ? m.baslik.id : "", a: m && m.alt ? m.alt.ad : "", ad: T("a.menu.gostergeler"), liste: !dzGostergeKart("listeler").classList.contains("katli") && gor(dzGostergeKart("listeler")),
          bant: dzGostergeKart("yayinEkranlari").classList.contains("katli") }; })()`);
      if (d.b !== "yayin" || d.a !== d.ad) neden.push("eski kayıt (listeler) Göstergeler'e düşmedi: " + JSON.stringify(d));
      if (!d.liste) neden.push("eski kayıtla açılışta Yayın listeleri öbeği açık değil");
      if (!d.bant) neden.push("kapalı bırakılan Bilgi bantları öbeği açılışta açılmış (hâl hatırlanmadı)");
    }
  } finally {
    await k.js(`(function () { var e = ${JSON.stringify(eskiKayit)};
      [["yongastream_bolum", e.b], ["yongastream_dz_bolum", e.dz], [KAPALI_ANAHTAR, e.g]].forEach(function (x) { if (x[1] == null) localStorage.removeItem(x[0]); else localStorage.setItem(x[0], x[1]); }); return true; })()`);
    await yukle();
  }
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "KD-S3 Göstergeler: tek satır, üç açılır öbek, bugünkü işler, yazılı Yeni düğmeleri, öbek hâli ve eski kayıt", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: s3 }
];
module.exports = { senaryolar };
