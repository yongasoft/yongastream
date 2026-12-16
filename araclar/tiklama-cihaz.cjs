// Tıklama senaryoları: "Bu cihaz ne göstersin", Rehber gösterimleri, Yeni ses efekti penceresi (CC, M-1, PD-1). Biçim ve sıra: tiklama-senaryolar.cjs.
const { uyu } = require("./pencere-ortak.cjs");
const { panellerAc } = require("./tiklama-yardimci.cjs");

const senaryolar = [];
// CC: "Bu cihaz ne göstersin" (iş kartı CC, Parça 1). Telefonda üç seçimin etkisi: Sadece panel (menü ve bölümler yok, panel ve Deneme
// sayfası kalır), Seçtiğim bölümler (sadece seçilen bölüm açılır), Hepsi (eskisi gibi). Kayıt telefonun kendi kopyasında değiştirilir
// (sunucuya gitmez; sunucunun denetimi guvenlik-denetim 10g ve saldiri-denemesi 18'de), sonunda eski haline döner.
async function ccTelefon(k) {
  const r = await k.js(`(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var c = buCihazKaydi(); if (!c) return { hata: "bu cihazın ortak ayarda kaydı yok" };
    var eskiG = c.goster, eskiB = c.bolumler, kotu = [];
    var adlar = {}; MERKEZ_BOLUMLERI.forEach(function (b) { adlar[b.ad] = b.id; });
    var merkezde = function () { panelMerkeziAc(); var l = [].map.call(document.querySelectorAll(".panel-merkezi .p-satir"), function (s) { return adlar[s.textContent.trim()]; }).filter(Boolean); merkezKapat(); return l; };
    var menuGorunur = function () { var n = document.querySelector("nav.menu"); return !!n && getComputedStyle(n).display !== "none" && n.getBoundingClientRect().height > 0; };
    var ac = function (b) { bolumAc(b, true); return aktifBolum; };
    var uygula = async function (g, b) { if (g) c.goster = g; else delete c.goster; if (b) c.bolumler = b; else delete c.bolumler; telefonBolumUygula(); gorevUygula(); await u(250); };
    try {
      await uygula("panel");
      if (ac("obs") !== "deck" || ac("ayar") !== "deck" || ac("mikser") !== "deck") kotu.push("Sadece panel: bölüm açılabildi (" + aktifBolum + ")");
      if (menuGorunur()) kotu.push("Sadece panel: menü görünüyor");
      await u(300); var m1 = merkezde(); if (m1.length) kotu.push("Sadece panel: Panel merkezinde bölüm var (" + m1.join(",") + ")");
      panelTuruAyarla("yayin"); bolumAc("deck", true);
      if (!gorunurSayfalar().length) kotu.push("Sadece panel: hiç panel yok");
      await uygula("secili", ["mikser"]);
      if (ac("obs") !== "deck") kotu.push("Seçtiğim bölümler: kapalı OBS açıldı");
      if (ac("mikser") !== "mikser") kotu.push("Seçtiğim bölümler: seçili Mikser açılmadı (" + aktifBolum + ")");
      await uygula("secili", ["obs"]); // açıkken kapatılan bölümden panele döner
      if (aktifBolum !== "deck") kotu.push("Seçtiğim bölümler: kapatılan bölümde kalındı (" + aktifBolum + ")");
      await u(300); var m2 = merkezde(); if (m2.indexOf("obs") < 0 || m2.indexOf("mikser") >= 0 || m2.indexOf("ayar") >= 0) kotu.push("Seçtiğim bölümler: Panel merkezi yanlış (" + m2.join(",") + ")");
      await uygula(null, null);
      if (ac("obs") !== "obs" || ac("ayar") !== "ayar") kotu.push("Hepsi: bölüm açılmadı (" + aktifBolum + ")");
    } finally {
      if (eskiG === undefined) delete c.goster; else c.goster = eskiG;
      if (eskiB === undefined) delete c.bolumler; else c.bolumler = eskiB;
      telefonBolumUygula(); gorevUygula(); bolumAc("deck", true);
    }
    return { kotu: kotu };
  })()`, 20000);
  if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
  return r.kotu.length ? r.kotu.join(" | ") : true;
}
// Bilgisayarda Düzenleyici → Cihazlar: telefonun satırında üç seçim kullanıcı gibi seçilir (sunucuya gider, ortak ayarla geri gelir),
// "Seçtiğim bölümler"de bölüm kutusu; "Canlı dene" seçilen cihazın bu ayarını da taklit eder; sonunda Hepsi.
async function ccBilgisayar(k) {
  const p = k.durum().p;
  const kayitJs = `(function () { var c = (V.cihazlar || []).filter(function (x) { return (baglanti.cihazListesi || []).some(function (e) { return e.id === x.id; }); })[0]; return c ? { id: c.id, goster: c.goster || "", bolumler: c.bolumler || null } : null; })()`;
  await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("cihazlar"); return true; })()`);
  if (!(await p.bekle(`!!document.querySelector('#cihazlar .segment[aria-label="Ne göstersin"]')`, 6000))) return "Cihazlar'da 'Ne göstersin' seçimi yok";
  const c0 = await k.js(kayitJs); if (!c0) return "eşleşmiş cihazın kaydı yok";
  const sec = (yazi) => k.tikla(`$[].slice.call(document.querySelectorAll('#cihazlar .segment[aria-label="Ne göstersin"] button')).filter(function (b) { return b.textContent.trim() === ${JSON.stringify(yazi)}; })[0]`);
  const bekleG = (g) => p.bekle(`(${kayitJs} || {}).goster === ${JSON.stringify(g)}`, 5000);
  let s = await sec("Sadece panel");
  if (s !== "tamam" || !(await bekleG("panel"))) return "Sadece panel seçilemedi: " + s;
  s = await sec("Seçtiğim bölümler");
  if (s !== "tamam" || !(await bekleG("secili"))) return "Seçtiğim bölümler seçilemedi: " + s;
  const c1 = await k.js(kayitJs);
  // PB-2 (13.12) Sohbet bölümünü ekledi: beklenen liste sabit 4 değil, arayüzün GORUNUM_BOLUMLERI'nin tamamı (aynı sırayla)
  const hepsi = await k.js(`JSON.stringify(GORUNUM_BOLUMLERI)`);
  if (!c1.bolumler || JSON.stringify(c1.bolumler) !== hepsi) return "Seçtiğim bölümler bütün bölümlerle başlamadı: " + JSON.stringify(c1.bolumler) + " (beklenen " + hepsi + ")";
  s = await k.tikla(`$[].slice.call(document.querySelectorAll('#cihazlar [role=group] label.onay')).filter(function (l) { return l.textContent.trim() === "OBS"; })[0]`);
  if (s !== "tamam" || !(await p.bekle(`(${kayitJs} || {}).bolumler.indexOf("obs") < 0`, 5000))) return "OBS kutusu kaldırılamadı: " + s;
  // Canlı dene: taklit edilen cihazda OBS kapalı, Mikser açık
  { const a = await panellerAc(k); if (a !== true) return a; }
  s = await k.tikla(`$[].slice.call(document.querySelectorAll("#dzSahne .dz-dene")).filter(__tk.gor)[0]`);
  let dene = "Canlı dene açılamadı: " + s;
  if (s === "tamam" && await p.bekle(`(function () { try { return document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow.document.documentElement.classList.contains("hazir"); } catch (x) { return false; } })()`, 8000)) {
    await p.bekle(`(function () { try { return document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow.buCihazGorunumu().tur === "secili"; } catch (x) { return false; } })()`, 5000);
    dene = await k.js(`(function () { try { var w = document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow;
      return w.bolumGorunur("obs") === false && w.bolumGorunur("mikser") === true ? true : "Canlı dene ayarı taklit etmedi: " + JSON.stringify(w.buCihazGorunumu()); } catch (x) { return "Canlı dene okunamadı: " + x.message; } })()`);
    await k.tikla(`$[].slice.call(document.querySelectorAll("#dzSahne .dz-dene")).filter(__tk.gor)[0]`); await uyu(300);
  }
  await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("cihazlar"); return true; })()`);
  await p.bekle(`!!document.querySelector('#cihazlar .segment[aria-label="Ne göstersin"]')`, 6000);
  s = await sec("Hepsi");
  if (s !== "tamam" || !(await bekleG(""))) return "Hepsi'ne dönülemedi: " + s;
  return dene;
}
senaryolar.push(
  { ad: "CC-1t Bu cihaz ne göstersin: üç seçimin telefondaki etkisi", cihaz: "telefon", birKez: true, calis: ccTelefon },
  { ad: "CC-1 Bu cihaz ne göstersin: Cihazlar'da seçim, Canlı dene", cihaz: "bilgisayar", birKez: true, calis: ccBilgisayar }
);

// M-1 (M kartı): Ayarlar → Rehber → "Adım adım gösterimler". Her konu hızlı oynatılır ve her adıma atlanır: söz boş ya da anahtar
// kalmamalı, el hedefini bulmalı, oynatma sonuna varmalı, "hareketi azalt"ta her adım numaralı resim olmalı, sahne inert olmalı.
// Gösterim sunucuya hiçbir şey göndermemeli: WebSocket.send, baglanti.gonder, fetch ve XMLHttpRequest izlenir; yığınında gösterim
// dosyası (gosterim.js, gosterimler.js) geçen her çağrı KALDI. Ayrıca iki dosyanın kodunda (yorumlar hariç) gönderici çağrı aranır.
async function m1Gosterim(k) {
  const r = await k.js(`(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var kotu = [], izler = [];
    var kaynak = await Promise.all(["turkmorfizm/gosterim.js", "js/gosterimler.js"].map(function (a) { return fetch(a).then(function (x) { return x.text(); }); }));
    kaynak.forEach(function (s, i) {
      var kod = s.split("\\n").map(function (l) { return l.replace(/(^|\\s)\\/\\/.*$/, ""); }).join("\\n");
      var m = kod.match(/\\b(gonder|send|fetch|XMLHttpRequest|sendBeacon|WebSocket|komutGonder)\\s*\\(/);
      if (m) kotu.push((i ? "gosterimler.js" : "gosterim.js") + " kodunda gönderici çağrı: " + m[0]);
    });
    var eskiSend = WebSocket.prototype.send, eskiGonder = baglanti.gonder, eskiFetch = window.fetch, eskiAc = XMLHttpRequest.prototype.open;
    var yaz = function (tur) { var y = new Error().stack || ""; if (/gosterim/.test(y)) izler.push(tur + ": " + y.split("\\n").slice(2, 4).join(" | ")); };
    WebSocket.prototype.send = function () { yaz("ws"); return eskiSend.apply(this, arguments); };
    baglanti.gonder = function () { yaz("gonder"); return eskiGonder.apply(this, arguments); };
    window.fetch = function () { yaz("fetch"); return eskiFetch.apply(this, arguments); };
    XMLHttpRequest.prototype.open = function () { yaz("xhr"); return eskiAc.apply(this, arguments); };
    var konular = [], onceBolum = aktifBolum, onceGrup = ayarGrup;
    try {
      ayarGrup = "rehber"; bolumAc("ayar", true); await u(500);
      var d = document.getElementById("r-gosterim"), yer = document.getElementById("rehberGosterim");
      if (!d || !yer) return { kotu: ["Rehber'de 'Adım adım gösterimler' maddesi yok"], izler: izler };
      d.open = true; d.scrollIntoView({ block: "start" }); await u(400);
      var secim = yer.querySelector(".segment");
      if (!secim) return { kotu: ["madde açılınca konu seçimi kurulmadı"], izler: izler };
      konular = [].map.call(secim.querySelectorAll("[data-deger]"), function (b) { return b.dataset.deger; });
      if (konular.length < 5) kotu.push("konu sayısı " + konular.length + " (en az 5)");
      for (var ki = 0; ki < konular.length; ki++) {
        var id = konular[ki];
        secim.querySelector('[data-deger="' + id + '"]').click(); await u(150);
        var g = yer.querySelector(".p-gos-yer > .p-gos");
        if (!g) { kotu.push(id + ": oynatıcı kurulmadı"); continue; }
        var sahne = g.querySelector(".p-gos-sahne");
        if (!sahne || !sahne.hasAttribute("inert") || sahne.getAttribute("aria-hidden") !== "true") kotu.push(id + ": sahne inert/aria-hidden değil");
        var top = g.durum().toplam;
        for (var i = 0; i < top; i++) {
          g.atla(i); await u(80);
          var soz = (g.querySelector(".p-gos-soz") || {}).textContent || "";
          if (!soz.trim() || /a\\.gosterim\\./.test(soz)) kotu.push(id + " adım " + (i + 1) + ": söz boş ya da anahtar: " + soz);
          var el = g.querySelector(".p-gos-sahne > .p-gos-imlec");
          if (!el || el.classList.contains("gizli")) kotu.push(id + " adım " + (i + 1) + ": el hedefini bulamadı");
          if (!g.querySelector(".p-gos-sahne .p-gos-vurgu")) kotu.push(id + " adım " + (i + 1) + ": hedef vurgulanmadı");
        }
        // hızlı oynat: sonuna kadar varmalı
        var hizli = gosterimKur(id, { hiz: 30, kendiliginden: false });
        yer.querySelector(".p-gos-yer").replaceChildren(hizli); hizli.oynat();
        var t0 = Date.now(); while (!hizli.durum().bitti && Date.now() - t0 < 15000) await u(100);
        if (!hizli.durum().bitti) kotu.push(id + ": hızlı oynatma 15 sn'de bitmedi (adım " + (hizli.durum().adim + 1) + "/" + hizli.durum().toplam + ")");
        // hareketi azalt: her adım numaralı resim
        var az = gosterimKur(id, { azalt: true });
        yer.querySelector(".p-gos-yer").replaceChildren(az); await u(100);
        var resim = az.querySelectorAll(".p-gos-resim"), no = az.querySelectorAll(".p-gos-resim .p-gos-no-rozet");
        if (resim.length !== top || no.length !== top) kotu.push(id + ": hareketi azalt'ta " + resim.length + " resim (beklenen " + top + ")");
        if (az.querySelector(".p-gos-denetim")) kotu.push(id + ": hareketi azalt'ta oynatma düğmeleri görünüyor");
      }
      // M2-7a: gösterim oynarken sahnedeki düğmeye basılamaz, odak sahneye girmez, gerçek işleyici çalışmaz
      secim.querySelector('[data-deger="' + konular[0] + '"]').click(); await u(200);
      var gk = yer.querySelector(".p-gos-yer > .p-gos"); gk.atla(0); gk.oynat(); await u(300);
      var sk = gk.querySelector(".p-gos-sahne"), tus = sk.querySelector("button"), onceIz = izler.length;
      if (!tus) kotu.push("sahnede düğme yok (basma denemesi yapılamadı)");
      else {
        var rt = tus.getBoundingClientRect(), ust = document.elementFromPoint(rt.left + rt.width / 2, rt.top + rt.height / 2);
        if (ust && sk.contains(ust)) kotu.push("sahnedeki düğme tıklama alıyor (pointer-events/inert yok)");
        tus.focus(); if (sk.contains(document.activeElement)) kotu.push("odak sahnedeki düğmeye girdi");
        tus.click(); await u(100);
        if (izler.length !== onceIz) kotu.push("sahnedeki düğmeye basınca gerçek işleyici çalıştı");
      }
      // M2-7b: konu on kez değişince canlı oynatıcı sayısı artmaz (kalkanlar kümeden çıkar)
      for (var ti = 0; ti < 10; ti++) { secim.querySelector('[data-deger="' + konular[ti % konular.length] + '"]').click(); await u(60); }
      await u(500);
      var sayi = Parca.gosterimSayisi();
      if (sayi > 3) kotu.push("konu on kez değişince canlı oynatıcı sayısı " + sayi + " (biriktiğine işaret; en çok 3)");
      // M2-1: gerçek 1. topuz ataması varken gösterimdeki sahte topuzun yazıları değişmez
      var tp = konular.indexOf("topuz");
      if (tp >= 0 && typeof TOPUZ !== "undefined") {
        secim.querySelector('[data-deger="topuz"]').click(); await u(200);
        var gt = yer.querySelector(".p-gos-yer > .p-gos"), sahteT = gt.querySelector(".topuz");
        if (!sahteT) kotu.push("topuz sahnesinde topuz yok");
        else {
          if (sahteT.hasAttribute("data-topuz")) kotu.push("sahte topuz data-topuz taşıyor (gerçek topuz sayılır)");
          var yedekT = TOPUZ, onceYazi = sahteT.textContent;
          TOPUZ = { profil: "x", profilId: "x", topuzlar: { "1": { kaynak: "ZZGercekProgram", ad: "ZZGercekAd", bas: "ZZBas", sol: "ZZSol", sag: "ZZSag" } } };
          try { topuzEtiketleriYaz(); } finally { TOPUZ = yedekT; }
          if (sahteT.textContent !== onceYazi || /ZZ/.test(sahteT.textContent)) kotu.push("gerçek 1. topuz ataması gösterimdeki sahte topuzun yazılarını değiştirdi");
        }
      }
    } finally {
      WebSocket.prototype.send = eskiSend; baglanti.gonder = eskiGonder; window.fetch = eskiFetch; XMLHttpRequest.prototype.open = eskiAc;
      // Ayarlar → Rehber açık kalmasın (tam turda sonraki telefon senaryosu T2-2t Panel'i gizli buluyordu)
      ayarGrup = onceGrup; bolumAc(onceBolum && onceBolum !== "ayar" ? onceBolum : "deck", true);
    }
    return { kotu: kotu, izler: izler, konular: konular };
  // Süre (DT Parça C2): beş konunun adımları + hızlı oynatmalar tek başına ~9 sn sürüyor; sayfa betiğinin varsayılan 10 sn'si turda
  // aşılıyordu (zaman aşımı). Ürünün süre şartı yukarıda, konu başına "hızlı oynatma 15 sn'de bitmeli"; bu sadece bekleme payı.
  })()`, 60000);
  if (!r) return "senaryo sonuç vermedi";
  k.adim("M-1 gösterim konuları", true, (r.konular || []).join(", "));
  const l = (r.kotu || []).concat((r.izler || []).map((x) => "gösterim sunucuya gönderdi: " + x));
  return l.length ? l.slice(0, 8).join(" | ") : true;
}
senaryolar.push(
  { ad: "M-1 Rehber gösterimleri: oynar, adıma atlar, hareketi azalt, sunucuya bir şey göndermez", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: m1Gosterim },
  { ad: "M-1t Rehber gösterimleri (telefon)", cihaz: "telefon", birKez: true, calis: m1Gosterim }
);
// PD-1: dışarı tıklaması bilerek kapalı pencere (makro penceresi: adımlar sürüklenirken yanlışlıkla kapanmasın) motorda işaretli
// (data-disari="hayir"); bekçi onu dışarı tıklamayla kapatmayı beklemez, Vazgeç'le kapatır. İşaret yokken genel tarama
// Düzenleyici → Makrolar → "Yeni ses efekti"nde "pencere kapanmadı (dışarı tıklama ile)" diyordu (10.12 tam tur).
senaryolar.push({ ad: "PD-1 Yeni ses efekti: dışarı tıklaması kapalı pencere işaretli, Vazgeç'le kapanır", cihaz: "bilgisayar", birKez: true, async calis(k) {
  const ac = await k.js(`(function () { if (typeof yeniSesEfekti !== "function") return "yok"; yeniSesEfekti(); return true; })()`);
  if (ac !== true) return "Yeni ses efekti açılamadı";
  await uyu(400);
  const d = await k.js(`(function () { var p = [].slice.call(document.querySelectorAll(".onay-perde")).filter(function (x) { return x.querySelector(".p-makro-pencere") || x.classList.contains("p-makro-pencere"); }).pop();
    return p ? { disari: p.getAttribute("data-disari"), esc: p.getAttribute("data-esc") } : null; })()`);
  if (!d) { await k.katmanKapat("PD-1", "vazgec"); return "makro penceresi açılmadı"; }
  if (d.disari !== "hayir") { await k.katmanKapat("PD-1", "vazgec"); return "dışarı tıklaması kapalı pencere işaretsiz (data-disari: " + d.disari + ")"; }
  return (await k.katmanKapat("PD-1", "disari")) ? true : "pencere kapanmadı";
} });

module.exports = { senaryolar };
