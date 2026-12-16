// Tıklama senaryoları: kullanıcı denemesi bulguları (Z3-, Y2c-). Biçim ve sıra: tiklama-senaryolar.cjs.
const { uyu } = require("./pencere-ortak.cjs");
const { panellerAc, perdeSayisi } = require("./tiklama-yardimci.cjs");

const senaryolar = [
  // ---- Z3 (Z2 kullanıcı denemesi bulguları) ----
  // Z3-27: (a) Yayın listesinde kutuya yazılıp "+"a basılmayan madde Kaydet'te eklenir; (b) dolu form Esc ile sormadan kapanmaz
  { ad: "Z3-27 Yazılıp eklenmeyen madde ve dolu form", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("listeler"); window.__z27 = yeniListe(); listeDuzenle(window.__z27, true); return true; })()`); await uyu(500);
    const yazildi = await k.js(`(function () { var g = document.querySelector("#katman .ekle-sira input"); if (!g) return false; g.value = "Bossu yen"; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    if (!yazildi) return "Yayın listesi panelinde madde kutusu yok";
    let s = await k.tikla(`$document.querySelector("#katman .panel-alt .dugme.ana")`);
    if (s !== "tamam") return "Kaydet'e basılamadı: " + s;
    if (!(await k.durum().p.bekle(`LISTELER.some(function (x) { return x.id === window.__z27.id && (x.maddeler || []).some(function (m) { return m.yazi === "Bossu yen"; }); })`, 4000)))
      return "kutuda yazılı madde Kaydet'le eklenmedi (sessizce kayboldu)";
    await k.katmanKapat("Z3-27a", "vazgec");
    await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("listeler"); bantDuzenle(yeniBant(), true); return true; })()`); await uyu(500);
    await k.js(`(function () { var g = document.querySelector("#katman .panel input[type=text], #katman .panel input:not([type])"); g.value = g.value + " z"; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await k.tus("Escape", "Escape", 27); await uyu(400);
    if ((await perdeSayisi(k)) !== 1) return "dolu form Esc ile sormadan kapandı (ya da soru açılmadı)";
    s = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme")).filter(function (d) { return __tk.gor(d) && d.textContent.trim() === ${JSON.stringify("Kaydetmeden çık")}; })[0]`);
    if (s !== "tamam") return "Kaydetmeden çık'a basılamadı: " + s;
    await uyu(400);
    return (await k.katmanlar()).length === 0 ? true : "Kaydetmeden çık'tan sonra pencere kaldı";
  } },

  // Z3-30: ad sorma penceresinde Enter pencereyi kapatır ve yeniden açmaz (odak açan düğmeye dönüp aynı Enter'la basıyordu)
  { ad: "Z3-30 Ekranlar: Yeni ekran'da Enter bir kez", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await k.js(`(function () { bolumAc("ekran", true); return true; })()`); await uyu(600);
    const once = await k.js(`taslak.liste.length`);
    let s = await k.tikla(`$document.getElementById("ekranYeni")`);
    if (s !== "tamam") return "Yeni ekran düğmesine basılamadı: " + s;
    await uyu(300);
    const yazildi = await k.js(`(function () { var g = document.querySelector(".onay-perde input"); if (!g) return false; g.focus(); g.value = "Bekci"; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    if (!yazildi) return "Yeni ekran penceresi açılmadı";
    // Gerçek klavye gibi (yazı karakteriyle; tarayıcı odaktaki düğmeye Enter'ı bu karakterle basar)
    await k.durum().p.cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await k.durum().p.cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await uyu(600);
    const n = await perdeSayisi(k), sonra = await k.js(`taslak.liste.length`);
    // Taslağı eski haline getir (kaydedilmedi; sonraki senaryolar temiz başlasın)
    await k.js(`(function () { while (taslak.liste.length > ${once}) taslak.liste.pop(); ekranDegisti = false; return true; })()`);
    if (n) return `Enter'dan sonra ${n} pencere açık (Yeni ekran yeniden açıldı)`;
    return sonra === once + 1 ? true : `Enter ${sonra - once} ekran ekledi (1 beklenirdi)`;
  } },

  // Z3-31: Kütüphane → Yeni düğme hazırla: hedefi olmayan görevde (hiç sayaç yok) yenisini açan düğme var (ölü uç yok)
  { ad: "Z3-31 Kütüphane: boş hedefte yol gösterilir", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const d = await k.js(`(function () { var yedek = SAYIMLAR; SAYIMLAR = [];
      try { kutuphaneOgesiPaneli({ id: yeniId(), yazi: "Selam", gorev: { tur: "sayacArti", hedef: "" }, w: 1, h: 1, yeni: true }); var p = document.querySelector("#katman .panel");
        return { var: !!p && [].some.call(p.querySelectorAll(".dugme"), function (b) { return b.textContent.trim() === ${JSON.stringify("Yeni sayaç")}; }) };
      } finally { SAYIMLAR = yedek; } })()`);
    await k.js(`panelKapat(); true`);
    return d.var ? true : "Sayacı artır görevinde sayaç yokken \"Yeni sayaç\" düğmesi yok";
  } },

  // Z3-37: Cihazı dene panelde açılır (bilgisayarın son bölümü kopyalanmaz) ve Sahip rolü denenebilir
  { ad: "Z3-37 Cihazı dene: panelde ve Sahip rolüyle", cihaz: "bilgisayar", birKez: true, async calis(k) {
    { const a = await panellerAc(k); if (a !== true) return a; }
    // Kullanıcının akışı: Ayarlar'dan gelip Cihazı dene (bilgisayarın son bölümü Ayarlar)
    const eskiBolum = await k.js(`(function () { var e = localStorage.getItem("yongastream_bolum"); localStorage.setItem("yongastream_bolum", JSON.stringify({ b: "ayar", g: "baglantilar" })); return e; })()`);
    let s = await k.tikla(`$[].slice.call(document.querySelectorAll("#dzSahne .dz-dene")).filter(__tk.gor)[0]`);
    await k.js(`(function () { var e = ${JSON.stringify(eskiBolum)}; if (e == null) localStorage.removeItem("yongastream_bolum"); else localStorage.setItem("yongastream_bolum", e); return true; })()`);
    if (s !== "tamam") return "Cihazı dene düğmesine basılamadı: " + s;
    if (!(await k.durum().p.bekle(`!!document.querySelector("#dzSahne iframe.cihaz-canli")`, 5000))) return "deneme ekranı açılmadı";
    await k.durum().p.bekle(`(function () { try { return document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow.document.documentElement.classList.contains("hazir"); } catch (x) { return false; } })()`, 6000);
    const b = await k.js(`(function () { try { return document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow.aktifBolum; } catch (x) { return "?"; } })()`);
    // Sormadan açılır (13.12 not 27): boy ve rol seçimi "Başka ekran ya da rol dene"nin arkasında
    if (!(await k.js(`document.querySelector("#dzSahne .dz-deneme-ayar").classList.contains("gizli")`))) return "deneme açılır açılmaz boy/rol seçimi görünüyor";
    s = await k.tikla(`$document.querySelector("#dzSahne .dz-deneme-ac")`);
    if (s !== "tamam") return "Başka ekran ya da rol dene düğmesine basılamadı: " + s;
    // Rol seçimi (Sahip / Normal / Kilitli) oradan açılır; Sahip seçilince deneme ekranı Sahip gibi çizilir (sunucu yine Normal sayar)
    const sahipD = `$[].slice.call(document.querySelectorAll("#bolum-duzen button")).filter(function (d) { return __tk.gor(d) && d.textContent.trim() === ${JSON.stringify("Sahip")}; })[0]`;
    s = await k.tikla(sahipD);
    let rol = null;
    if (s === "tamam") {
      await k.durum().p.bekle(`(function () { try { var w = document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow; return w.baglanti.kimlik.rol === "sahip"; } catch (x) { return false; } })()`, 6000);
      rol = await k.js(`(function () { try { return document.querySelector("#dzSahne iframe.cihaz-canli").contentWindow.baglanti.kimlik.rol; } catch (x) { return "?"; } })()`);
      await k.tikla(`$[].slice.call(document.querySelectorAll("#bolum-duzen button")).filter(function (d) { return __tk.gor(d) && d.textContent.trim() === ${JSON.stringify("Normal")}; })[0]`); await uyu(600);
    }
    await k.tikla(`$[].slice.call(document.querySelectorAll("#dzSahne .dz-dene")).filter(__tk.gor)[0]`); await uyu(300);
    if (b !== "deck") return "deneme telefonu panel yerine \"" + b + "\" bölümünde açıldı (bilgisayarın son bölümü)";
    if (s !== "tamam") return "deneme rol seçiminde Sahip yok (" + s + ")";
    return rol === "sahip" ? true : "Sahip seçilince deneme ekranı " + rol + " rolünde";
  } },

  // Z3-39: şablondan kurulan sahne OBS'in Sahneler kartında seçili görünür (KD S5: şablonlar OBS → Sahne ekle → Şablondan); düğmesi taslağa girer (cihaza kendiliğinden gitmez)
  { ad: "Z3-39 Sahneler: kurulan sahne görünür", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await k.js(`(function () { bolumAc("obs", true); sahneSablonPenceresi(); return true; })()`);
    if (!(await k.durum().p.bekle(`!!document.querySelector("#sahneHazirlari .p-duzenler > *")`, 6000))) return "sahne şablonları gelmedi (sahte OBS?)";
    let s = await k.tikla(`$document.querySelector("#sahneHazirlari .p-duzenler > *")`);
    if (s !== "tamam") return "şablona basılamadı: " + s;
    await uyu(500);
    const ad = await k.js(`(function () { var g = document.querySelector("#katman .panel input"); g.value = "Bekci sahne " + Date.now() % 10000; g.dispatchEvent(new Event("input", { bubbles: true })); return g.value; })()`);
    s = await k.tikla(`$document.querySelector("#katman .panel-alt .dugme.ana")`);
    if (s !== "tamam") return "Oluştur'a basılamadı: " + s;
    // Kurulan sahne seçilir; OBS'ten liste gelince Sahneler kartında seçili görünür (tıklamadaki sahte OBS salt okunur: sahne listeye girmez,
    // kimlik de gelmez; kimlik gelirse seçimin kurulan sahnede beklediğine bakılır)
    const se = await k.durum().p.bekle(`(function () { var x = null; V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (b) { if (b.gorev && b.gorev.tur === "sahne" && b.gorev.hedef === ${JSON.stringify(ad)}) x = b; }); });
      if (!x || aktifBolum !== "obs") return false; if (!x.gorev.hedefUuid) return "kimliksiz"; if (OBS.sahneler.indexOf(${JSON.stringify(ad)}) >= 0) return [].some.call(document.querySelectorAll("#obsSahneler .obs-sahne.secili"), function (r) { return r.textContent.indexOf(${JSON.stringify(ad)}) >= 0; });
      return obsSecili === x.gorev.hedefUuid && !!obsSecilecek; })()`, 6000);
    if (!se) return "kurulan sahne OBS'in Sahneler kartında seçili değil";
    if (se === "kimliksiz") k.adim("Z3-39 sahte OBS salt okunur: sahne kimliği gelmedi, listede seçim denenemedi", true);
    const d = await k.js(`(function () { var x = null; V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (b) { if (b.gorev && b.gorev.tur === "sahne" && b.gorev.hedef === ${JSON.stringify(ad)}) x = b; }); }); return x ? { taslakta: !!x.taslakta } : null; })()`);
    if (d && !d.taslakta) return "sahne düğmesi taslağa değil doğrudan cihaza gitti";
    return true;
  } },

  // Z3-33: Rehber araması Türkçe harfsiz yazınca da bulur, birkaç kelimeden biri tutması yeter; hiç yoksa "bulunamadı" der
  { ad: "Z3-33 Rehber araması", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await k.js(`(function () { bolumAc("ayar", true); return true; })()`); await uyu(300);
    const ara = (q) => k.js(`(async function () { var g = document.querySelector("#rehberAraYer input"); if (!g) return null; g.value = ${JSON.stringify(q)};
      g.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(function (c) { setTimeout(c, 120); });
      var kap = document.querySelector(".ayar-grup.rehber"), gor = [].filter.call(kap.querySelectorAll(":scope > details"), function (d) { return !d.hidden; }).length;
      var yok = document.querySelector("#rehberAraYer p.bilgi"); return { gor: gor, yok: !!yok && !yok.classList.contains("gizli") }; })()`);
    const hatalar = [];
    for (const q of ["sifre", "baglanti", "eslestir", "telefonu nasil baglarim"]) {
      const r = await ara(q); if (!r) return "Rehber arama kutusu yok";
      if (!r.gor || r.yok) hatalar.push(`"${q}": ${r.gor} sonuç`);
    }
    const r = await ara("zzqxwv");
    if (r.gor || !r.yok) hatalar.push(`olmayan kelimede ${r.gor} sonuç, "bulunamadı" ${r.yok ? "var" : "yok"}`);
    await ara("");
    return hatalar.length ? hatalar.join(" | ") : true;
  } },

  // Z3-46: paletteki her tema rengi × her temada son onay (kırmızı) düğmesi ana düğmeden ayırt edilir (CIELAB ΔE ≥ 30)
  { ad: "Z3-46 Tehlike düğmesi tema renginden ayrışır", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var temalar = [].map.call(document.querySelectorAll("#temaSecici button"), function (b) { return b.dataset.tema; }).filter(function (t) { return t !== "sistem"; });
      if (!temalar.length || !Parca.renkFarki) return { hata: "tema seçici ya da Parca.renkFarki yok" };
      var eskiT = document.querySelector("#temaSecici button.secili"), eskiR = V.ekranlar.genel.renk, eskiS = V.ekranlar.genel.renkSecildi;
      var a = Parca.dugme({ yazi: "a", tur: "ana" }), t = Parca.dugme({ yazi: "t", tur: "kirmizi" });
      a.style.transition = t.style.transition = "none"; document.body.append(a, t);
      var kotu = [];
      for (var tm of temalar) {
        document.querySelector('#temaSecici button[data-tema="' + tm + '"]').click(); await u(40);
        for (var c of Parca.palet.renkler) {
          V.ekranlar.genel.renk = c; V.ekranlar.genel.renkSecildi = true; temaUygula();
          var f = Parca.renkFarki(getComputedStyle(a).backgroundColor, getComputedStyle(t).backgroundColor);
          if (f < 30) kotu.push(tm + " " + c + " ΔE " + f.toFixed(1));
        }
      }
      a.remove(); t.remove();
      V.ekranlar.genel.renk = eskiR; V.ekranlar.genel.renkSecildi = eskiS; if (eskiT) eskiT.click(); temaUygula();
      return { kotu: kotu };
    })()`);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    return r.kotu.length ? "ana ile kırmızı düğme ayırt edilmiyor: " + r.kotu.slice(0, 6).join(" | ") : true;
  } },

  // Z3-47: telefonda en büyük yazıda Ayarlar sekme şeridi yana taşar; seçili sekme hep tam görünür
  { ad: "Z3-47 Büyük yazıda seçili sekme görünür", cihaz: "telefon", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var h = document.documentElement, eski = h.style.getPropertyValue("--yb"); h.style.setProperty("--yb", "1.3");
      var kotu = [], tasti = false;
      for (var g of ayarSekmeleri()) {
        if (g[0] === "hata") continue;
        ayarGrup = g[0]; bolumAc("ayar", true); await u(400);
        var k = document.querySelector("#bolum-ayar .ayar-sekme"); if (!k) return { hata: "sekme şeridi yok" };
        if (k.scrollWidth > k.clientWidth + 1) tasti = true;
        var s = k.querySelector(".secili"), p = k.getBoundingClientRect(), x = s.getBoundingClientRect();
        if (x.left < p.left - 1 || x.right > p.right + 1) kotu.push(g[1] + " kesik");
      }
      if (eski) h.style.setProperty("--yb", eski); else h.style.removeProperty("--yb");
      ayarGrup = "genel"; bolumAc("ayar", true);
      return { kotu: kotu, tasti: tasti };
    })()`);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    return r.kotu.length ? r.kotu.join(" | ") : true;
  } },

  // Y2c-1: sürüm satırı (Ayarlar'ın en altı) sürümü ve package.json "yongaAsama"dan gelen beta rozetini gösterir; bilgisayar ve telefon
  { ad: "Y2c-1 Ayarlar: sürüm satırında beta (bilgisayar)", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const pk = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "package.json"), "utf8"));
    await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(500);
    const r = await k.js(`(function () { var s = document.getElementById("ayarSurum"); if (!s) return null; var z = s.querySelector(".rozet");
      return { yazi: s.textContent, rozet: z ? z.textContent : "", beklenen: T("a.ayarlar.asamaBeta"), gor: __tk.gor(s) }; })()`);
    if (!r) return "sürüm satırı yok";
    if (!r.gor) return "sürüm satırı görünmüyor";
    if (r.yazi.indexOf(pk.version) < 0) return "sürüm numarası yok: " + r.yazi;
    if (pk.yongaAsama === "beta" && r.rozet !== r.beklenen) return "beta rozeti yok ya da yanlış: " + JSON.stringify(r);
    if (pk.yongaAsama !== "beta" && r.rozet) return "aşama yokken rozet var: " + r.rozet;
    return true;
  } },
  { ad: "Y2c-1 Ayarlar: sürüm satırında beta (telefon)", cihaz: "telefon", birKez: true, async calis(k) {
    const pk = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "package.json"), "utf8"));
    await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(500);
    const r = await k.js(`(function () { var s = document.getElementById("ayarSurum"); if (!s) return null; var z = s.querySelector(".rozet");
      return { yazi: s.textContent, rozet: z ? z.textContent : "", beklenen: T("a.ayarlar.asamaBeta"), gor: __tk.gor(s) }; })()`);
    if (!r) return "sürüm satırı yok";
    if (!r.gor) return "sürüm satırı görünmüyor";
    if (r.yazi.indexOf(pk.version) < 0) return "sürüm numarası yok: " + r.yazi;
    if (pk.yongaAsama === "beta" && r.rozet !== r.beklenen) return "beta rozeti yok ya da yanlış: " + JSON.stringify(r);
    if (pk.yongaAsama !== "beta" && r.rozet) return "aşama yokken rozet var: " + r.rozet;
    return true;
  } },
  // Y2c-2: masaüstü pencere çubuğunda program adının yanında "beta" rozeti (package.json "yongaAsama"dan, hosgeldin ile). Gizli denetim
  // penceresinde masaüstü köprüsü yok: sayfa açılmadan önce sadece pencere tuşlarını taklit eden boş bir köprü konur, sayfa yenilenir;
  // geniş ve en dar (380) pencerede ad + rozet + tuşlar taşmaz, rozet kısalmaz, çubuk sürüklenir kalır. Sonunda köprü kaldırılıp sayfa geri yüklenir.
  { ad: "Y2c-2 Pencere çubuğu: adın yanında beta", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    const pk = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "package.json"), "utf8"));
    const p = k.durum().p;
    await p.cdp("Page.enable").catch(() => {});
    const kopru = await p.cdp("Page.addScriptToEvaluateOnNewDocument", { source: "window.yongaMasaustu = { pencere: { kucult: function () {}, buyut: function () {}, kapat: function () {}, durum: function (g) { g(false); } }, otomatikBaslat: function () { return Promise.resolve(false); }, otomatikBaslatAyarla: function () { return Promise.resolve(false); } };" });
    const yukle = async () => { await k.js("location.reload(); true").catch(() => {}); await uyu(500);
      return p.bekle("document.documentElement.classList.contains(\"hazir\") && !!(window.baglanti && baglanti.kimlik && baglanti.kimlik.surum)", 15000); };
    const hatalar = [];
    try {
      if (!(await yukle())) return "sayfa yenilenince hazır olmadı";
      for (const [w, h] of [[1366, 800], [380, 700]]) {
        await k.olcu(w, h); await uyu(400);
        const r = await k.js(`(function () {
          var c = document.querySelector(".p-pencere-cubugu:not(.p-pc-gomulu)"); if (!c) return { hata: "pencere çubuğu yok (köprü: " + !!window.yongaMasaustu + ", kendi-cubuk: " + document.documentElement.classList.contains("kendi-cubuk") + ")" };
          var ad = c.querySelector(".p-pc-ad-yazi"), z = c.querySelector(".p-pc-ad .rozet"), t = c.querySelector(".p-pc-tuslar");
          var cr = c.getBoundingClientRect(), tr = t.getBoundingClientRect(), zr = z ? z.getBoundingClientRect() : null;
          return { ad: ad ? ad.textContent : "", adGenis: ad ? ad.getBoundingClientRect().width : 0, rozet: z ? z.textContent : "", beklenen: T("a.ayarlar.asamaBeta") + " " + ${JSON.stringify(pk.version)},
            rozetTasar: zr ? (zr.right > tr.left + 0.5 || zr.top < cr.top - 0.5 || zr.bottom > cr.bottom + 0.5 || z.scrollWidth > z.clientWidth + 1) : false,
            tusTasar: tr.right > window.innerWidth + 0.5, yatayTasma: c.scrollWidth > c.clientWidth + 1,
            surukle: getComputedStyle(c).getPropertyValue("-webkit-app-region") || getComputedStyle(c).webkitAppRegion || "",
            tusSurukle: getComputedStyle(t).getPropertyValue("-webkit-app-region") || getComputedStyle(t).webkitAppRegion || "" };
        })()`);
        const yerA = w + "px: ";
        if (!r || r.hata) { hatalar.push(yerA + ((r && r.hata) || "ölçülemedi")); continue; }
        if (!r.ad) hatalar.push(yerA + "ad yok");
        if (pk.yongaAsama === "beta" && r.rozet !== r.beklenen) hatalar.push(yerA + "beta rozeti yok ya da yanlış: " + JSON.stringify(r.rozet));
        if (pk.yongaAsama !== "beta" && r.rozet) hatalar.push(yerA + "aşama yokken rozet var");
        if (r.rozetTasar) hatalar.push(yerA + "rozet tuşların altına giriyor ya da kesik");
        if (r.tusTasar || r.yatayTasma) hatalar.push(yerA + "çubuk taşıyor");
        if (r.adGenis < 1) hatalar.push(yerA + "ad hiç görünmüyor");
        if (r.surukle && r.surukle !== "drag") hatalar.push(yerA + "çubuk sürüklenmiyor (" + r.surukle + ")");
        if (r.tusSurukle && r.tusSurukle !== "no-drag") hatalar.push(yerA + "tuşlar sürükleme alanında");
      }
    } finally {
      await p.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: kopru.identifier }).catch(() => {});
      await yukle();
      if (g) await k.olcu(g[0], g[1]);
    }
    return hatalar.length ? hatalar.join(" | ") : true;
  } },
  // Y2c-3 (0.6.4 hatası, karar 11.12): tasarım vitrini ve Bitig pakete girmez. Dosyaları yokken (paket, yayın kopyası) Rehber → Görünüm'deki
  // bağlantılar ve açıklaması hiç görünmez; Rehber'de arayıp aramayı silince de geri gelmez. Dosyalar varken (çalışma deposu) görünür.
  // "Dosya yok" hâli: denetim penceresi bu sayfaların isteğini 404'e çevirir (CDP Fetch), sayfa yenilenir. Sonunda engel kalkar, sayfa geri yüklenir.
  { ad: "Y2c-3 Rehber: vitrin ve Bitig bağlantıları sadece dosyaları varken", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const p = k.durum().p, hata = p.webContents.debugger;
    const engelle = (olay, yontem, a) => {
      if (yontem === "Fetch.requestPaused") p.cdp("Fetch.fulfillRequest", { requestId: a.requestId, responseCode: 404, body: "" }).catch(() => {});
    };
    const yukle = async () => {
      await k.js("location.reload(); true").catch(() => {}); await uyu(500);
      return p.bekle(`document.documentElement.classList.contains("hazir") && !!(window.baglanti && baglanti.kimlik)`, 15000);
    };
    const ara = (v) => k.js(`(function () { var i = document.querySelector("#rehberAraYer input"); if (!i) return false;
      i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    // Boş, "bitig", "vitrin" ve yeniden boş aramada görünen bağlantı sayısı
    const bak = async () => {
      await k.js(`(function () { ayarGrup = "rehber"; bolumAc("ayar", true); return true; })()`); await uyu(1200);
      const r = [];
      for (const v of ["", "bitig", "vitrin", ""]) {
        await ara(v); await uyu(300);
        r.push(await k.js(`(function () { var t = document.getElementById("r-tasarim"); if (t) t.open = true;
          return [].slice.call(document.querySelectorAll('#bolum-ayar a[href*="vitrin"], #bolum-ayar a[href*="bitig"]')).filter(function (a) { return __tk.gor(a); }).length; })()`));
      }
      return r;
    };
    const hatalar = [];
    hata.on("message", engelle);
    try {
      await p.cdp("Fetch.enable", { patterns: [{ urlPattern: "*vitrin*.html*" }, { urlPattern: "*bitig*" }] });
      if (!(await yukle())) return "sayfa yenilenince hazır olmadı";
      // Engel tuttu mu (denetimin kendisi): sayfadan sorulan vitrin 404 olmalı
      const durum = await k.js(`fetch("/vitrin.html", { method: "HEAD", cache: "no-store" }).then(function (y) { return y.status; }, function () { return "hata"; })`);
      if (durum === 200) return "denetim hatası: vitrin isteği 404'e çevrilemedi";
      const yok = await bak();
      if (yok.some((n) => n > 0)) hatalar.push("dosyalar yokken bağlantı görünüyor (boş/bitig/vitrin/boş aramada: " + yok.join("/") + "; vitrin isteği " + durum + ")");
    } finally {
      hata.off("message", engelle);
      await p.cdp("Fetch.disable").catch(() => {});
    }
    if (!(await yukle())) return hatalar.concat("engel kalkınca sayfa hazır olmadı").join(" | ");
    const varken = await bak();
    if (varken[0] < 2) hatalar.push("dosyalar varken iki bağlantı görünmüyor (" + varken.join("/") + ")");
    await ara(""); await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`);
    return hatalar.length ? hatalar.join(" | ") : true;
  } },
  // Z3-53: görünüş cihaza özel. Telefon (önce çalışır) köşeyi değiştirir ve bir içerik değişikliği yapar; bilgisayar
  // içeriği görür ama görünüşü değişmez (ortak ayara görünüş yazılmadı).
];

module.exports = { senaryolar };
