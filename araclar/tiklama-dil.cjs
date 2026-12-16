// Tıklama bekçisinin dil seçimi senaryoları (DL A, 14.12; tiklama-senaryolar.cjs listesine ekler).
//   DL-A   bilgisayar: Ayarlar → Genel → Dil: seçim kutusuna basınca ortada seçim penceresi açılır (DA 14.12; önceden kenarda liste), bayrağı tanımlı her dilin yanında bayrak, "Otomatik"te yok;
//          Türkçeyken çeviri uyarısı ne dil seçiminde ne ilk açılış karşılamasında var. (Program dili değiştirilmez: kayıtlı veriye dokunmaz.)
//   DL-At  telefon: bu cihazın dil seçiminde aynı bayraklar; listeden English seçilince sayfa İngilizce açılır, dil seçiminin altında ve
//          karşılamada uyarı İngilizce görünür; Türkçeye dönünce kalkar. Bu cihazın seçimi sadece bu tarayıcıda (veri değişmez), sonda silinir.
const { uyu } = require("./pencere-ortak.cjs");
// TIKLAMA_RESIM=<klasör> verilirse açık pencerenin görüntüsü yazılır (gözle bakmak için; denetimin sonucunu etkilemez)
const resim = async (k, ad) => { if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/${ad}.png`, (await k.durum().p.webContents.capturePage()).toPNG()); };

const ac = async (k) => { await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(600); };
// Seçim kutusunu açar, pencereyi okur, Esc ile kapatır: [{ kod, bayrak }] (kod: satırın yazısından dil listesiyle eşlenir) + pencere ortada mı,
// seçili olan işaretli mi, Esc değiştirmeden kapattı mı
const LISTE = (kap) => `(function () {
  var b = document.querySelector("${kap} .p-simgeli-secim"); if (!b) return null;
  var once = b.value; b.click();
  var m = document.querySelector(".p-secim-pencere"); if (!m || !__tk.gor(m)) return "acilmadi";
  var adlar = {}; Dil.diller().forEach(function (d) { adlar[d.ad] = d.kod; });
  var satir = m.querySelectorAll(".dugme.simgeli");
  var l = [].map.call(satir, function (s) { var y = s.textContent.trim(), f = s.querySelector("svg.p-bayrak");
    return { yazi: y, kod: adlar[y] || "", bayrak: f ? f.getAttribute("data-bayrak") : "", secili: s.getAttribute("aria-current") === "true" }; });
  var r = m.getBoundingClientRect(), orta = Math.abs(r.left + r.width / 2 - innerWidth / 2) <= 2 && Math.abs(r.top + r.height / 2 - innerHeight / 2) <= innerHeight / 4;
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  var kapandi = !document.querySelector(".p-secim-pencere");
  var secili = l.filter(function (x) { return x.secili; });
  return { l: l, orta: orta, kapandi: kapandi, degismedi: b.value === once, seciliDogru: secili.length === 1 && (secili[0].kod || "") === (adlar[b.textContent.trim()] || ""),
    tanimli: Dil.diller().map(function (d) { return d.kod; }).filter(function (k) { return !!bayrak(k); }) };
})()`;
function bayrakDenetle(r) {
  if (!r) return "bayraklı seçim kutusu yok";
  if (r === "acilmadi") return "seçim kutusuna basınca ortada pencere açılmadı";
  if (!r.orta) return "seçim penceresi ortada değil";
  if (!r.seciliDogru) return "pencerede seçili dil işaretli değil ya da yanlış: " + JSON.stringify(r.l.filter((x) => x.secili));
  if (!r.kapandi) return "Esc seçim penceresini kapatmadı";
  if (!r.degismedi) return "Esc ile kapanınca seçim değişti";
  const yanlis = r.l.filter((x) => (x.kod ? (r.tanimli.includes(x.kod) ? x.bayrak !== x.kod : !!x.bayrak) : !!x.bayrak));
  if (yanlis.length) return "bayrak yanlış ya da yersiz: " + JSON.stringify(yanlis);
  const eksik = r.tanimli.filter((k) => !r.l.some((x) => x.kod === k));
  if (eksik.length) return "listede olmayan dil: " + eksik.join(",");
  if (!r.l.some((x) => !x.kod)) return "Otomatik / programla aynı seçeneği yok";
  return "";
}
const UYARI = `[].filter.call(document.querySelectorAll(".ceviri-uyarisi"), function (e) { return __tk.gor(e); }).map(function (e) { return e.textContent; })`;
const KARSILAMA = `(function () { karsilamaGoster(); var u = [].filter.call(document.querySelectorAll("#karsilama .ceviri-uyarisi"), function (e) { return __tk.gor(e); }).length;
  $("karsilama").classList.add("gizli"); return u; })()`;

const senaryolar = [
  { ad: "DL-A Dil seçimi: bayraklar, Türkçede çeviri uyarısı yok (bilgisayar)", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await ac(k);
    if ((await k.js(`Dil.aktif()`)) !== "tr") return true; // deneme ortamı Türkçe değilse bu adım anlamsız
    const s = bayrakDenetle(await k.js(LISTE("#dilIcerik")));
    if (s) return s;
    const u = await k.js(UYARI);
    if (u.length) return "Türkçede çeviri uyarısı görünüyor: " + JSON.stringify(u);
    if (await k.js(KARSILAMA)) return "Türkçede karşılamada çeviri uyarısı görünüyor";
    return true;
  } },
  { ad: "DL-At Dil seçimi: bayraklar, İngilizcede uyarı var, Türkçede yok (telefon)", cihaz: "telefon", birKez: true, async calis(k) {
    const p = k.durum().p;
    const hazir = async () => { await uyu(800); const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000);
      await uyu(500); await k.yardimci(); return t; };
    const neden = [];
    try {
      await ac(k);
      const s = bayrakDenetle(await k.js(LISTE("#dilCihazIcerik")));
      if (s) return s;
      if ((await k.js(`Dil.aktif()`)) === "tr" && (await k.js(UYARI)).length) neden.push("Türkçede çeviri uyarısı görünüyor");
      // Kullanıcı gibi: listeden English (sayfa kendiliğinden yenilenir)
      const secildi = await k.js(`(function () { var b = document.querySelector("#dilCihazIcerik .p-simgeli-secim"); b.click();
        var hedef = Dil.ad("en"), s = [].filter.call(document.querySelectorAll(".p-secim-pencere .dugme.simgeli"), function (x) { return x.textContent.trim() === hedef; })[0];
        if (!s) { document.querySelector(".p-secim-pencere").closest(".onay-perde").kapat(); return false; } s.click(); return true; })()`).catch(() => true);
      if (!secildi) return "listede English yok";
      if (!(await hazir())) return "English seçilince sayfa yeniden açılmadı";
      if ((await k.js(`Dil.aktif()`)) !== "en") return "English seçildi ama dil " + (await k.js(`Dil.aktif()`));
      await ac(k);
      const u = await k.js(UYARI);
      if (!u.length) neden.push("İngilizcede dil seçiminin altında çeviri uyarısı yok");
      else if (u.some((x) => /[çğışöüÇĞİŞÖÜ]/.test(x) || x.indexOf("contact@yongasoft.com") < 0)) neden.push("uyarı İngilizce değil ya da adres yok: " + JSON.stringify(u));
      if (!(await k.js(KARSILAMA))) neden.push("İngilizcede karşılamada çeviri uyarısı yok");
    } finally {
      await k.js(`(function () { localStorage.removeItem("yongastream_dil"); location.reload(); return true; })()`).catch(() => {});
      await hazir();
    }
    if (!neden.length && (await k.js(`Dil.aktif()`)) === "tr") { await ac(k); if ((await k.js(UYARI)).length) neden.push("Türkçeye dönünce uyarı hâlâ görünüyor"); }
    return neden.length ? neden.join("; ") : true;
  } },
  // DA-2 (karar 14.12 gece): dil listesi kutunun kenarında "yetim" açılıyordu → ortada pencere. Bayrak, ortada, Esc: DL-A / DL-At.
  //   Burada: dışarı basış değiştirmeden kapatır; pencereden Русский seçilince program dili değişir (kopya veri), sonda "Otomatik"e döner.
  { ad: "DA-2 Dil seçimi ortada pencere: dışarı basınca kapanır, seçince dil değişir (bilgisayar)", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const p = k.durum().p;
    const hazir = async () => { await uyu(800); const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 20000);
      await uyu(800); await k.yardimci(); return t; };
    const SEC = (kod) => `(function () { var b = document.querySelector("#dilIcerik .p-simgeli-secim"); b.click();
      var hedef = ${kod ? `Dil.ad("${kod}")` : `T("ayar.dil.oto")`}, s = [].filter.call(document.querySelectorAll(".p-secim-pencere .dugme.simgeli"), function (x) { return x.textContent.trim() === hedef; })[0];
      if (!s) { document.querySelector(".p-secim-pencere").closest(".onay-perde").kapat(); return false; } s.click(); return true; })()`;
    await ac(k);
    if (process.env.TIKLAMA_RESIM) { await k.js(`(function () { document.querySelector("#dilIcerik .p-simgeli-secim").click(); return true; })()`); await uyu(400);
      await resim(k, "da-dil-penceresi"); await k.js(`(function () { var m = document.querySelector(".p-secim-pencere"); if (m) m.closest(".onay-perde").kapat(); return true; })()`); }
    const disari = await k.js(`(function () { var b = document.querySelector("#dilIcerik .p-simgeli-secim"); if (!b) return "kutu yok"; var once = b.value; b.click();
      var m = document.querySelector(".p-secim-pencere"); if (!m) return "pencere açılmadı";
      var perde = m.closest(".onay-perde"); perde.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); perde.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      if (document.querySelector(".p-secim-pencere")) return "dışarı basınca pencere kapanmadı"; return b.value === once ? "" : "dışarı basınca seçim değişti"; })()`);
    if (disari) return disari;
    let neden = "";
    try {
      if (!(await k.js(SEC("ru")).catch(() => true))) return "pencerede Русский yok";
      if (!(await hazir())) return "Русский seçilince sayfa yeniden açılmadı";
      if ((await k.js(`Dil.aktif()`)) !== "ru") neden = "Русский seçildi ama dil " + (await k.js(`Dil.aktif()`));
    } finally {
      await ac(k);
      await k.js(SEC("")).catch(() => true);
      await hazir();
    }
    if (!neden && (await k.js(`V.dil || "oto"`)) !== "oto") neden = "Otomatik'e dönülemedi";
    return neden || true;
  } },
  // DA-3 (karar 14.12 gece): Ayar geçmişi kartı 15–20 kayıtla çok uzuyordu → kartta son 5, fazlası "Hepsini göster" penceresinde.
  //   Sunucu iki dakika içindeki değişiklikleri birleştirdiği için liste sayfada kurulur (12 kayıt); "Geri al" gönderilen mesajla denetlenir
  //   (gönderim yakalanır, sunucuya gitmez: veri değişmez). Sonda gerçek liste yeniden istenir.
  { ad: "DA-3 Ayar geçmişi kartta 5 kayıt, Hepsini göster penceresinden Geri al (bilgisayar)", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await ac(k);
    if (process.env.TIKLAMA_RESIM) {
      await k.js(`(function () { ayarGecmisListe = []; for (var i = 0; i < 12; i++) ayarGecmisListe.push({ no: 900 + i, zaman: Date.now() - i * 3600e3, degistiren: "Deneme " + i });
        ayarGecmisCiz(); $("ayarGecmisKart").scrollIntoView({ block: "start" }); return true; })()`); await uyu(300); await resim(k, "da-ayar-gecmisi-kart");
      await k.js(`(function () { ayarGecmisPencereAc(); return true; })()`); await uyu(400); await resim(k, "da-ayar-gecmisi");
      await k.js(`(function () { ayarGecmisPencere.kapat(); return true; })()`);
    }
    const r = await k.js(`(function () {
      var gonder = baglanti.gonder, giden = [];
      try {
        ayarGecmisListe = []; for (var i = 0; i < 12; i++) ayarGecmisListe.push({ no: 900 + i, zaman: Date.now() - i * 3600e3, degistiren: "Deneme " + i });
        ayarGecmisCiz();
        var kart = $("ayarGecmis"), satir = kart.querySelectorAll(":scope > .cihaz").length;
        if (satir !== 5) return "kartta 5 değil " + satir + " kayıt";
        var hepsi = [].filter.call(kart.querySelectorAll(".dugme"), function (b) { return b.textContent.trim() === T("a.duzenleyici.hepsiniGoster"); })[0];
        if (!hepsi || !__tk.gor(hepsi)) return "Hepsini göster düğmesi yok";
        hepsi.click();
        var p = document.querySelector(".onay-perde .ayar-gecmis-tam"); if (!p || !__tk.gor(p)) return "Hepsini göster pencere açmadı";
        var kr = p.closest(".p-pencere").getBoundingClientRect();
        if (Math.abs(kr.left + kr.width / 2 - innerWidth / 2) > 2) return "pencere ortada değil";
        var ps = p.querySelectorAll(".cihaz"); if (ps.length !== 12) return "pencerede 12 değil " + ps.length + " kayıt";
        baglanti.gonder = function (m) { giden.push(m); return true; };
        ps[7].querySelector(".dugme").click();
        var evet = [].filter.call(document.querySelectorAll(".onay-perde .dugme"), function (b) { return b.textContent.trim() === T("h.ekran.geriAl") && !b.closest(".cihaz"); }).pop();
        if (!evet) return "Geri al onayı açılmadı"; evet.click();
        var g = giden.filter(function (m) { return m.tip === "ayarGeriAl"; });
        if (g.length !== 1 || g[0].no !== 907) return "Geri al doğru kaydı göndermedi: " + JSON.stringify(g);
        var acik = document.querySelector(".onay-perde .ayar-gecmis-tam");
        if (!acik) return "Geri al onayından sonra geçmiş penceresi kapandı";
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        if (document.querySelector(".ayar-gecmis-tam")) return "Esc geçmiş penceresini kapatmadı";
        return "";
      } finally { baglanti.gonder = gonder; ayarGecmisListe = null; ayarGecmisCiz(true); }
    })()`);
    return r || true;
  } },
  // DA-1 (karar 14.12 gece): kartlar kapalıyken dil değişince (Türkçe → Rusça) bütün kartlar yeniden açılıyordu; açık/kapalı kaydı
  //   başlığın o dildeki yazısıyla tutuluyordu. Bu cihazın dili değiştirilir (kayıtlı veriye dokunmaz), sonda eski hâline döner.
  { ad: "DA-1 Dil değişince kartlar açık/kapalı ve kaydırma yeri aynı kalır (bilgisayar)", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const p = k.durum().p;
    const hazir = async () => { await uyu(800); const t = await p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000);
      await uyu(1500); await k.yardimci(); return t; };
    // Görünen Genel kartlarının katlı hâli (sırayla) + kaydırma yerleri
    const DURUM = `(function () {
      var kartlar = [].filter.call(document.querySelectorAll("#bolum-ayar .kart"), function (x) { return __tk.gor(x) && x.querySelector(":scope > h2 > .p-katla"); });
      var y = [window.scrollY, (document.querySelector("main") || {}).scrollTop || 0, ($("bolum-ayar") || {}).scrollTop || 0];
      return { katli: kartlar.map(function (x) { return x.classList.contains("katli"); }), yer: y.map(Math.round), dil: Dil.aktif(), bolum: aktifBolum };
    })()`;
    const eskiKapali = await k.js(`localStorage.getItem(KAPALI_ANAHTAR)`);
    let once, sonra;
    try {
      await ac(k);
      if ((await k.js(`Dil.aktif()`)) !== "tr") return true;
      // Kullanıcı gibi: Dil kartı dışındaki bütün kartları okla kapat, sayfayı biraz aşağı kaydır
      await k.js(`(function () { [].forEach.call(document.querySelectorAll("#bolum-ayar .kart"), function (x) {
        var ok = x.querySelector(":scope > h2 > .p-katla"); if (!ok || !__tk.gor(x) || x.contains($("dilIcerik"))) return;
        if (!x.classList.contains("katli")) ok.click(); }); return true; })()`);
      await uyu(400);
      await k.js(`(function () { var e = [$("bolum-ayar"), document.querySelector("main"), document.scrollingElement].filter(function (x) { return x && x.scrollHeight > x.clientHeight + 40; })[0];
        if (e) e.scrollTop = 40; return true; })()`);
      await uyu(300);
      once = await k.js(DURUM);
      if (!once.katli.some(Boolean)) return "kartlar kapatılamadı";
      await k.js(`(function () { Dil.cihazSecimiKoy("ru"); dilIcinYenile(true); return true; })()`).catch(() => true);
      if (!(await hazir())) return "dil değişince sayfa yeniden açılmadı";
      sonra = await k.js(DURUM);
    } finally {
      await k.js(`(function (e) { localStorage.removeItem("yongastream_dil"); if (e == null) localStorage.removeItem(KAPALI_ANAHTAR); else localStorage.setItem(KAPALI_ANAHTAR, e);
        location.reload(); return true; })(${JSON.stringify(eskiKapali)})`).catch(() => {});
      await hazir();
    }
    if (sonra.dil !== "ru") return "Rusça seçildi ama dil " + sonra.dil;
    if (sonra.bolum !== "ayar") return "yenilenince Ayarlar açık değil: " + sonra.bolum;
    if (JSON.stringify(once.katli) !== JSON.stringify(sonra.katli)) return "kartların açık/kapalı hâli değişti: önce " + JSON.stringify(once.katli) + ", sonra " + JSON.stringify(sonra.katli);
    if (JSON.stringify(once.yer) !== JSON.stringify(sonra.yer)) return "kaydırma yeri değişti: önce " + JSON.stringify(once.yer) + ", sonra " + JSON.stringify(sonra.yer);
    return true;
  } },
];
module.exports = { senaryolar };
