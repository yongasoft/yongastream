// Tıklama senaryoları: bağlantı kopması ve süren iş (C-). Biçim ve sıra: tiklama-senaryolar.cjs.
const { uyu } = require("./pencere-ortak.cjs");

const senaryolar = [
  { ad: "C-1 Bağlantı kopunca şerit, panel basılmaz; gelince Bağlandı", cihaz: "telefon", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var bekle = async function (f, ms) { for (var t = 0; t < ms; t += 100) { try { if (f()) return true; } catch (e) {} await u(100); } return false; };
      var gor = function (e) { return !!e && e.getClientRects().length > 0; };
      if (!baglanti.sunucuBagli) return { hata: "başta programa bağlı değil" };
      bolumAc("deck", true);
      var s0 = V.sayfalar.filter(function (p) { return p.id === aktifSayfa; })[0] || V.sayfalar[0], ekle = s0 && !s0.dugmeler.length;
      if (ekle) { s0.dugmeler.push({ id: "cBaglantiDeneme", yazi: "C", simge: "yildiz", renk: Parca.palet.renk("civit"), w: 1, h: 1, gorev: { tur: "yayin" } }); deckCiz(); }
      var WS = window.WebSocket, acik = null, gonder = WS.prototype.send;
      WS.prototype.send = function () { acik = this; return gonder.apply(this, arguments); };
      baglanti.gonder({ tip: "bagYakala" }); WS.prototype.send = gonder;
      if (!acik) return { hata: "açık bağlantı yakalanamadı" };
      // Yeni bağlantılar programda olmayan bir adrese (aynı kapı: içerik güvenlik kuralı izin verir; program kabul etmez)
      window.WebSocket = function (adres) { return new WS(String(adres).replace(/[/]ws$/, "/ws-yok")); }; window.WebSocket.prototype = WS.prototype;
      acik.close(); delete window.__z5ws;
      var r = { cikti: await bekle(function () { return gor(document.getElementById("sunucuBant")); }, 5000) };
      var s = document.getElementById("sunucuBant"), t = document.querySelector("#bolum-deck .tus"), is = s && s.querySelector(".p-durum-isaret > svg.p-motif");
      r.parca = !!s && s.classList.contains("p-durum-serit");
      r.soz = s ? (s.querySelector(".p-durum-soz") || s).textContent : "";
      r.donen = !!(s && s.querySelector(".p-durum-isaret.doner"));
      r.yildiz = !!is && is.innerHTML === motif("yildiz").innerHTML;
      r.tusKopuk = t ? getComputedStyle(t).pointerEvents : "tuş yok";
      window.WebSocket = WS;
      document.dispatchEvent(new Event("visibilitychange")); // baglanti.js: sekmeye dönülünce beklemeden dener
      r.geldi = await bekle(function () { return baglanti.sunucuBagli && !!baglanti.kimlik; }, 15000);
      r.bagladi = await bekle(function () { var b = document.querySelector(".toast.acik"); return !!b && b.textContent.indexOf(T("a.ortak.baglandi")) >= 0; }, 2000);
      r.seritKalkti = !gor(document.getElementById("sunucuBant"));
      t = document.querySelector("#bolum-deck .tus"); r.tusSonra = t ? getComputedStyle(t).pointerEvents : "tuş yok";
      if (ekle) { s0.dugmeler = s0.dugmeler.filter(function (d) { return d.id !== "cBaglantiDeneme"; }); deckCiz(); }
      return r;
    })()`, 30000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    const kotu = [];
    if (!r.cikti) kotu.push("bağlantı kopunca şerit çıkmadı");
    else {
      if (!r.parca) kotu.push("şerit motorun sorun parçası (Parca.durum) değil");
      if (r.soz !== "Yeniden bağlanılıyor…") kotu.push(`şeridin sözü "${r.soz}"`);
      if (!r.donen || !r.yildiz) kotu.push("şeritte kütüphanedeki sekiz köşeli yıldız dönmüyor");
      if (r.tusKopuk !== "none") kotu.push("kopukken Panel düğmesi basılabiliyor (" + r.tusKopuk + ")");
    }
    if (!r.geldi) kotu.push("bağlantı geri gelmedi");
    else {
      if (!r.bagladi) kotu.push("geri gelince \"Bağlandı\" görünmedi");
      if (!r.seritKalkti) kotu.push("geri gelince şerit kalkmadı");
      if (r.tusSonra === "none") kotu.push("geri gelince Panel düğmeleri hâlâ basılmıyor");
    }
    return kotu.length ? kotu.join(" | ") : true;
  } },
  // C-2: süren işte düğmede dönen işaret (Parca.mesgul): iş sürerken işaret var ve ikinci basış yutulur, bitince kalkar. Resim yükleme:
  // dosya düğmesinde seçilen resim, düzenleme penceresi açılana kadar. OBS'ten çek → "Çek ve diz": kayıt bilgisayara ulaşana kadar
  // (hiçbir grup seçilmeden: sayfalar değişmez).
  { ad: "C-2 Süren işte düğmede dönen işaret, bitince kalkar", cihaz: "bilgisayar", birKez: true, genislikler: [1366], async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var bekle = async function (f, ms) { for (var t = 0; t < ms; t += 50) { try { if (f()) return true; } catch (e) {} await u(50); } return false; };
      var isaretli = function (b) { var s = b.querySelector(":scope > .p-mesgul-isaret > svg.p-motif"); return b.classList.contains("p-mesgul") && !!s && s.innerHTML === motif("yildiz").innerHTML; };
      var kotu = [];
      // 1) Söz verilen iş
      var basildi = 0, b = Parca.dugme({ yazi: "C", simge: "yukle", tikla: function () { basildi++; } }), bitir = null;
      document.body.appendChild(b);
      Parca.mesgul(b, new Promise(function (c) { bitir = c; }));
      if (!isaretli(b)) kotu.push("söz verilen işte düğmede yıldız yok");
      b.click(); if (basildi) kotu.push("iş sürerken düğme basılabiliyor");
      bitir(); await u(30);
      if (b.classList.contains("p-mesgul") || b.querySelector(".p-mesgul-isaret")) kotu.push("iş bitince işaret kalkmadı");
      b.click(); if (basildi !== 1) kotu.push("iş bitince düğme basılmıyor");
      b.remove();
      // 2) Resim yükleme (dosya düğmesi + resim düzenleme penceresi)
      var tuval = document.createElement("canvas"); tuval.width = 1600; tuval.height = 1200;
      var blob = await new Promise(function (c) { tuval.toBlob(c, "image/png"); });
      var d = Parca.dosyaDugme({ yazi: "C", simge: "fotograf", kabul: "image/*", secince: function (f) { Parca.resimDuzenle({ dosya: f, tamam: function () {} }); } });
      document.body.appendChild(d);
      var dt = new DataTransfer(); dt.items.add(new File([blob], "c.png", { type: "image/png" })); d.girdi.files = dt.files;
      var pencereOnce = document.querySelectorAll(".onay-perde").length;
      d.girdi.dispatchEvent(new Event("change"));
      if (!isaretli(d)) kotu.push("resim seçilince dosya düğmesinde yıldız yok");
      var acildi = await bekle(function () { return document.querySelectorAll(".onay-perde").length > pencereOnce; }, 5000);
      if (!acildi) kotu.push("resim düzenleme penceresi açılmadı");
      if (d.classList.contains("p-mesgul")) kotu.push("pencere açılınca dosya düğmesindeki işaret kalkmadı");
      [].slice.call(document.querySelectorAll(".onay-perde")).slice(pencereOnce).forEach(function (p) { if (p.kapat) p.kapat(); else p.remove(); });
      // Bozuk resim (resim türünde ama içi resim değil): okunamadı denir, işaret takılı kalmaz (C2 kartı 7. madde)
      dt = new DataTransfer(); dt.items.add(new File([new Uint8Array([1, 2, 3, 4])], "bozuk.png", { type: "image/png" })); d.girdi.files = dt.files;
      d.girdi.dispatchEvent(new Event("change"));
      if (!(await bekle(function () { return !d.classList.contains("p-mesgul"); }, 5000))) kotu.push("bozuk resimde dosya düğmesindeki işaret takılı kaldı");
      [].slice.call(document.querySelectorAll(".onay-perde")).slice(pencereOnce).forEach(function (p) { if (p.kapat) p.kapat(); else p.remove(); });
      d.remove();
      // 3) OBS'ten çek → Çek ve diz
      // OBS bağlı değilse (sahte OBS gelmediyse) bu bölüm atlanır: yalancı KALDI olmasın (C2 kartı)
      if (baglantiDurum === "bagli") {
        var sayfaOnce = JSON.stringify(V.sayfalar.map(function (p) { return [p.id, p.dugmeler.length]; }));
        obsCekPaneli(); await u(200);
        var panel = document.getElementById("katman");
        [].forEach.call(panel.querySelectorAll("input[type=checkbox]"), function (x) { if (x.checked) { x.checked = false; x.dispatchEvent(new Event("change", { bubbles: true })); } });
        var cek = [].filter.call(panel.querySelectorAll(".dugme.ana.tam-genis"), function (x) { return x.getClientRects().length > 0; })[0];
        if (!cek) kotu.push("Çek ve diz düğmesi bulunamadı");
        else {
          cek.click();
          if (!isaretli(cek)) kotu.push("Çek ve diz'e basınca düğmede yıldız yok");
          var kapandi = await bekle(function () { return !panel.children.length; }, 8000);
          if (!kapandi) { kotu.push("kayıttan sonra OBS'ten çek penceresi kapanmadı"); panelKapat(); }
          if (cek.classList.contains("p-mesgul")) kotu.push("iş bitince Çek ve diz'deki işaret kalkmadı");
        }
        if (JSON.stringify(V.sayfalar.map(function (p) { return [p.id, p.dugmeler.length]; })) !== sayfaOnce) kotu.push("hiçbir grup seçilmeden sayfalar değişti");
      }
      return { kotu: kotu };
    })()`, 30000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    return r.kotu.length ? r.kotu.join(" | ") : true;
  } },
  // C2 kartı 1. bulgu (karar 6.12: "ağ değişince telefonda takılı kalıyor"): ağ değişince eski adrese giden bağlantı cevapsız kalır
  // (el sıkışması dönmez; WebSocket "bağlanıyor"da asılı, kapanma olayı da gelmez). Benzetim: Electron'un ağ katmanında /ws istekleri
  // bekletilir (hiç cevap verilmez); 3 sn sonra "ağ gelir" (yeni istekler geçer, asılı olan asılı kalır). Telefon asılı bağlantıyı
  // bırakıp en geç ~10 sn'de yeniden bağlanmalı; bağlanınca şerit kalkar, Panel düğmeleri basılır.
  { ad: "C-3 Asılı kalan bağlantı bırakılır, yeniden bağlanır", cihaz: "telefon", birKez: true, async calis(k) {
    const { session } = require("electron");
    const wr = session.defaultSession.webRequest, tutulan = [];
    let tut = true;
    wr.onBeforeRequest((d, cb) => { if (tut && /[/]ws$/.test(new URL(d.url).pathname)) tutulan.push(cb); else cb({}); });
    try {
      const r = await k.js(`(async function () {
        var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        if (!baglanti.sunucuBagli) return { hata: "başta programa bağlı değil" };
        var WS = window.WebSocket, acik = null, gonder = WS.prototype.send;
        WS.prototype.send = function () { acik = this; return gonder.apply(this, arguments); };
        baglanti.gonder({ tip: "bagYakala" }); WS.prototype.send = gonder;
        if (!acik) return { hata: "açık bağlantı yakalanamadı" };
        acik.close(); delete window.__z5ws;
        await u(3000);
        return { asili: !baglanti.sunucuBagli && document.body.classList.contains("sunucu-yok") };
      })()`, 10000);
      if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
      if (!tutulan.length) return "bağlantı isteği bekletilemedi (benzetim kurulamadı)";
      tut = false; // ağ geldi
      const t0 = Date.now();
      const r2 = await k.js(`(async function () {
        var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        for (var t = 0; t < 25000; t += 100) { if (baglanti.sunucuBagli && baglanti.kimlik) break; await u(100); }
        var tt = document.querySelector("#bolum-deck .tus");
        return { an: Date.now(), geldi: !!(baglanti.sunucuBagli && baglanti.kimlik), kopuk: document.body.classList.contains("sunucu-yok"),
          inert: document.getElementById("izgara").inert, tus: tt ? getComputedStyle(tt).pointerEvents : "" };
      })()`, 30000);
      const sure = ((r2.an - t0) / 1000).toFixed(1);
      k.adim("telefon C-3 ölçüm", true, "asılı bağlantı " + (r.asili ? "üretildi" : "ÜRETİLEMEDİ") + "; ağ geldikten sonra " + (r2.geldi ? sure + " sn'de bağlandı" : "25 sn'de bağlanmadı"));
      const kotu = [];
      if (!r.asili) kotu.push("bağlantı kopunca şerit çıkmadı");
      if (!r2.geldi) kotu.push("asılı bağlantı bırakılmadı: ağ geldikten 25 sn sonra hâlâ bağlı değil");
      else {
        if (r2.an - t0 > 10000) kotu.push("yeniden bağlanma " + sure + " sn sürdü (en çok ~10 sn)");
        if (r2.kopuk || r2.inert || r2.tus === "none") kotu.push("bağlanınca Panel düğmeleri hâlâ kapalı");
      }
      return kotu.length ? kotu.join(" | ") : true;
    } finally { wr.onBeforeRequest(null); tutulan.forEach((cb) => cb({ cancel: true })); }
  } },
  // C2 kartı 6. bulgu: bağlantı yokken Panel düğmeleri klavyeyle de (odak + Enter) basılmaz. Önce bağlıyken Enter'ın düğmeye bastığı
  // doğrulanır (ölçü boşa çıkmasın), sonra bağlantı kesilip (yeni bağlantılar ağ katmanında reddedilir) aynısı denenir.
  { ad: "C-4 Bağlantı yokken Panel düğmesi klavyeyle de basılmaz", cihaz: "telefon", birKez: true, async calis(k) {
    const { session } = require("electron");
    const wr = session.defaultSession.webRequest, p = k.durum().p;
    const enter = async () => {
      await p.cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
      await p.cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      await uyu(300);
    };
    const hazir = await k.js(`(function () {
      if (!baglanti.sunucuBagli) return { hata: "başta programa bağlı değil" };
      bolumAc("deck", true);
      var s0 = V.sayfalar.filter(function (p) { return p.id === aktifSayfa; })[0] || V.sayfalar[0];
      window.__c4 = { ekle: !!s0 && !s0.dugmeler.length, sayi: 0, tetikle: window.tetikle };
      if (window.__c4.ekle) { s0.dugmeler.push({ id: "cKlavyeDeneme", yazi: "C", simge: "yildiz", renk: Parca.palet.renk("civit"), w: 1, h: 1, gorev: { tur: "yayin" } }); deckCiz(); }
      window.tetikle = function () { window.__c4.sayi++; };
      var t = document.querySelector("#izgara button.tus"); if (!t) return { hata: "Panel'de odaklanabilen düğme yok" };
      t.focus(); return { odak: document.activeElement === t };
    })()`);
    const geriAl = `(function () { if (!window.__c4) return true; window.tetikle = window.__c4.tetikle;
      if (window.__c4.ekle) V.sayfalar.forEach(function (s) { s.dugmeler = s.dugmeler.filter(function (d) { return d.id !== "cKlavyeDeneme"; }); });
      delete window.__c4; deckCiz(); return true; })()`;
    // Erken dönüşte de gerçek tetikle geri gelir (yoksa sonraki senaryoların basışları sayaca gider)
    if (!hazir || hazir.hata) { await k.js(geriAl).catch(() => {}); return (hazir && hazir.hata) || "ölçülemedi"; }
    let kes = false;
    wr.onBeforeRequest((d, cb) => cb(kes && /[/]ws$/.test(new URL(d.url).pathname) ? { cancel: true } : {}));
    try {
      const kotu = [];
      await enter();
      const bagliyken = await k.js(`window.__c4.sayi`);
      if (!hazir.odak || bagliyken !== 1) return "denetim kurulamadı: bağlıyken de odak + Enter düğmeye basmadı (" + bagliyken + ")";
      kes = true;
      const kopuk = await k.js(`(async function () {
        var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        var WS = window.WebSocket, acik = null, gonder = WS.prototype.send;
        WS.prototype.send = function () { acik = this; return gonder.apply(this, arguments); };
        baglanti.gonder({ tip: "bagYakala" }); WS.prototype.send = gonder;
        if (!acik) return { hata: "açık bağlantı yakalanamadı" };
        acik.close(); delete window.__z5ws;
        for (var t = 0; t < 5000 && !document.body.classList.contains("sunucu-yok"); t += 100) await u(100);
        var tt = document.querySelector("#izgara button.tus"); window.__c4.sayi = 0;
        if (tt) tt.focus();
        return { kopuk: document.body.classList.contains("sunucu-yok"), odak: !!tt && document.activeElement === tt };
      })()`, 10000);
      if (!kopuk || kopuk.hata) return (kopuk && kopuk.hata) || "ölçülemedi";
      if (!kopuk.kopuk) kotu.push("bağlantı kesilince Panel kapanmadı");
      await enter();
      const sayi = await k.js(`window.__c4.sayi`);
      if (kopuk.odak) kotu.push("bağlantı yokken Panel düğmesi odak alabiliyor");
      if (sayi) kotu.push("bağlantı yokken Enter ile Panel düğmesi basıldı");
      kes = false;
      const geldi = await k.js(`(async function () {
        var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        document.dispatchEvent(new Event("visibilitychange"));
        for (var t = 0; t < 15000; t += 100) { if (baglanti.sunucuBagli && baglanti.kimlik && !document.getElementById("izgara").inert) return true; await u(100); }
        return false;
      })()`, 20000);
      if (!geldi) kotu.push("bağlantı geri gelince Panel açılmadı");
      return kotu.length ? kotu.join(" | ") : true;
    } finally { wr.onBeforeRequest(null); await k.js(geriAl).catch(() => {}); }
  } },
  // C2 kartı 4. ve 5. bulgu: telefon açılırken programa ulaşılamıyor (ağ katmanında bütün istekler reddedilir = program kapalı).
  // Service worker çevrimdışı sayfasını verir: "Bağlanıyor…" (dönen yıldız) → "Bilgisayara ulaşılamıyor" + Tekrar dene → program
  // gelince uygulama kendiliğinden açılır. Yayın ekranları (/mevcut/) service worker'a hiç takılmaz: aynı anda açılan ekran çerçevesinde
  // çevrimdışı sayfası görünmez (karşılaştırma için ana sayfa çerçevesinde görünür). Takım önbellekte yoksa yedek sayfa da aynı akışta.
  { ad: "C-5 Açılışta program yokken: bağlanıyor, ulaşılamıyor, kendiliğinden açılır", cihaz: "telefon", birKez: true, async calis(k) {
    const { session } = require("electron");
    const { HAZIR } = require("./pencere-ortak.cjs");
    const wr = session.defaultSession.webRequest, p = k.durum().p;
    let kapali = false;
    wr.onBeforeRequest((d, cb) => cb(kapali ? { cancel: true } : {}));
    const bekle = async (kosul, ms) => { const t0 = Date.now(); for (; Date.now() - t0 < ms; await uyu(150)) { try { if (await p.js(kosul, 2000)) return Date.now() - t0; } catch { /* sayfa yükleniyor */ } } return -1; };
    const sn = (ms) => (ms / 1000).toFixed(1);
    try {
      const sw = await k.js(`(async function () {
        if (!("serviceWorker" in navigator)) return { hata: "service worker yok" };
        await navigator.serviceWorker.ready;
        for (var t = 0; t < 5000 && !navigator.serviceWorker.controller; t += 100) await new Promise(function (c) { setTimeout(c, 100); });
        var c = await caches.open("yongastream-cevrimdisi"), l = await c.keys();
        // Tam turda (10.12) bir kez denetçisiz kaldı, dar zincirlerde üretilemedi: kalırsa nedeni görünsün (kayıt hâli, sayfanın yaşı)
        var r = await navigator.serviceWorker.getRegistration(), d = function (w) { return w ? w.state + " " + w.scriptURL.replace(location.origin, "") : "-"; };
        return { denetci: !!navigator.serviceWorker.controller, takim: l.length, kayit: r ? { etkin: d(r.active), bekleyen: d(r.waiting), kuruluyor: d(r.installing) } : "yok",
          sayfaYasi: Math.round(performance.now() / 1000), yukleme: (performance.getEntriesByType("navigation")[0] || {}).type };
      })()`, 10000);
      if (!sw || sw.hata) return (sw && sw.hata) || "ölçülemedi";
      if (!sw.denetci || !sw.takim) return "service worker sayfayı denetlemiyor ya da çevrimdışı takımı önbellekte yok: " + JSON.stringify(sw);
      const kotu = [], olcum = [];
      // 1) Yayın ekranı çerçevesi (program yokken): çevrimdışı sayfası görünmemeli; ana sayfa çerçevesinde görünmeli (karşılaştırma)
      kapali = true;
      const ekran = await k.js(`(async function () {
        var cer = function (a) { var f = document.createElement("iframe"); f.src = a; f.style.cssText = "position:fixed;width:10px;height:10px;opacity:0"; document.body.appendChild(f); return f; };
        var e = cer("/mevcut/sosyal_bant.html?ekran=bant"), a = cer("/?c5=1");
        var cd = function (f) { try { return !!(f.contentDocument && f.contentDocument.getElementById("cevrimdisi")); } catch (x) { return false; } };
        for (var t = 0; t < 7000 && !cd(a); t += 100) await new Promise(function (c) { setTimeout(c, 100); });
        await new Promise(function (c) { setTimeout(c, 500); });
        var r = { ekran: cd(e), ana: cd(a) }; e.remove(); a.remove(); return r;
      })()`, 12000);
      if (!ekran.ana) kotu.push("karşılaştırma: ana sayfa çerçevesinde çevrimdışı sayfası çıkmadı (ölçü kurulamadı)");
      if (ekran.ekran) kotu.push("yayın ekranı (/mevcut/) çerçevesinde \"Bilgisayara ulaşılamıyor\" sayfası göründü");
      // 2) Açılış: program yokken sayfa yenilenir
      p.webContents.reload();
      const ilk = await bekle(`!!document.querySelector("#cevrimdisi .p-durum-isaret.doner")`, 4000);
      if (ilk < 0) kotu.push("açılışta \"Bağlanıyor…\" (dönen yıldız) görünmedi");
      const ulas = await bekle(`(function () { var b = [].slice.call(document.querySelectorAll("#cevrimdisi button")).filter(function (x) { return x.getClientRects().length; });
        return b.length >= 1 && b[0].textContent.indexOf(T("a.cevrimdisi.tekrarDene")) >= 0; })()`, 12000);
      if (ulas < 0) kotu.push("\"Bilgisayara ulaşılamıyor\" + Tekrar dene görünmedi");
      // Z7 A (12.12): deneme telefonunda yazıların yerine kod adları çıktı (a.cevrimdisi.ulasilamiyor…). Yukarıdaki düğme denetimi T()'yi
      // sayfada çağırdığı için dil dosyası gelmeyince "anahtar = anahtar" diye geçiyordu: burada ekrandaki yazı dil dosyasıyla karşılaştırılır.
      const dilDosyasi = (kod) => JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "arayuz", "dil", kod + ".json"), "utf8"));
      const yaziBak = async (kod, ne) => {
        const d = dilDosyasi(kod), y = await p.js(`(function () { var k = document.getElementById("cevrimdisi"), b = k && k.querySelector(".bos-durum b");
          return { baslik: b ? b.textContent : "", metin: k ? k.innerText : "", kod: ((k ? k.innerText : "").match(/\\b[a-z]+(\\.[A-Za-z0-9]+){2,}\\b/) || [""])[0] }; })()`).catch(() => null);
        if (!y) return kotu.push(ne + ": çevrimdışı sayfası okunamadı");
        if (y.kod) kotu.push(ne + ": yazı yerine kod adı göründü: " + y.kod);
        else if (y.baslik !== d["a.cevrimdisi.ulasilamiyor"]) kotu.push(ne + ": başlık beklenen dilde değil: " + JSON.stringify(y.baslik));
        else if (y.metin.indexOf(d["a.cevrimdisi.ipucu"]) < 0) kotu.push(ne + ": ipucu satırı görünmedi");
      };
      if (ulas >= 0) await yaziBak("tr", "Türkçe");
      const ikinci = ulas < 0 ? 0 : await p.js(`document.querySelectorAll("#cevrimdisi button").length`).catch(() => 0);
      // 3. bulgu: sertifika hatası sayfadan ayırt edilemez; kurulum portu biliniyorsa "Sertifikayı yenile" her "ulaşılamıyor"da ikinci seçenek
      const port = await p.js(`/[?&]p=\\d+/.test((navigator.serviceWorker.controller || {}).scriptURL || "")`).catch(() => false);
      if (ulas >= 0 && port && ikinci < 2) kotu.push("\"Sertifikayı yenile\" ikinci seçeneği görünmedi");
      olcum.push("bağlanıyor " + sn(Math.max(ilk, 0)) + " sn, ulaşılamıyor " + sn(ilk + ulas) + " sn (düğme " + ikinci + ")");
      kapali = false;
      const acildi = await bekle(HAZIR + " && !baglanti.kimlik.yerel", 15000);
      if (acildi < 0) kotu.push("program gelince uygulama 15 sn içinde kendiliğinden açılmadı");
      else olcum.push("program gelince " + sn(acildi) + " sn'de açıldı");
      // 2b) Z7 A: İngilizce seçiliyken ve dil dosyaları önbellekte yokken de kod adı görünmez (sayfanın kendi kısa yazıları)
      if (acildi >= 0) {
        await k.js(`caches.open("yongastream-cevrimdisi").then(function (c) { return Promise.all([c.delete("/dil/tr.json"), c.delete("/dil/en.json")]); }).then(function () { return true; })`);
        const eskiDil = await p.js(`localStorage.getItem("yongastream_dil")`).catch(() => null);
        await p.js(`(localStorage.setItem("yongastream_dil", "en"), true)`);
        kapali = true; p.webContents.reload();
        if (await bekle(`!!document.querySelector("#cevrimdisi .bos-durum b")`, 12000) < 0) kotu.push("dil dosyası yokken \"ulaşılamıyor\" görünmedi");
        else await yaziBak("en", "İngilizce, dil dosyası yok");
        await p.js(eskiDil === null ? `(localStorage.removeItem("yongastream_dil"), true)` : `(localStorage.setItem("yongastream_dil", ${JSON.stringify(eskiDil)}), true)`).catch(() => {});
        kapali = false;
        if (await bekle(HAZIR + " && !baglanti.kimlik.yerel", 15000) < 0) kotu.push("dil denemesinden sonra uygulama kendiliğinden açılmadı");
      }
      // 3) Takım önbellekte yokken: motorsuz yedek sayfa (betiği içerik güvenlik kuralıyla çalışır, program gelince kendiliğinden açılır)
      if (acildi >= 0) {
        await k.js(`caches.delete("yongastream-cevrimdisi").then(function () { return true; })`);
        kapali = true; p.webContents.reload();
        const yedek = await bekle(`!!document.getElementById("d") && document.getElementById("d").textContent.length > 0 && !!document.getElementById("b").textContent`, 9000);
        if (yedek < 0) kotu.push("takım yokken yedek sayfa yazılarıyla görünmedi (betik çalışmadı?)");
        kapali = false;
        const y2 = await bekle(HAZIR + " && !baglanti.kimlik.yerel", 15000);
        if (y2 < 0) kotu.push("yedek sayfadan program gelince uygulama kendiliğinden açılmadı");
        else olcum.push("yedek sayfadan " + sn(y2) + " sn'de açıldı");
        // Takımı geri koy: service worker yeniden kurulunca doldurur
        await k.js(`navigator.serviceWorker.getRegistration().then(function (r) { return r ? r.unregister() : true; }).then(function () { return true; })`).catch(() => {});
        p.webContents.reload();
        await bekle(HAZIR + " && !baglanti.kimlik.yerel", 15000);
        await bekle(`caches.open("yongastream-cevrimdisi").then(function (c) { return c.keys(); }).then(function (l) { return l.length > 0; })`, 10000);
      }
      k.adim("telefon C-5 ölçüm", true, olcum.join("; "));
      return kotu.length ? kotu.join(" | ") : true;
    } finally { wr.onBeforeRequest(null); kapali = false; }
  } },
  // C2 kartı 2. bulgu: bilgisayar yavaş (sağlık adresi hızlı, ana sayfa 8 sn'de geliyor; sayfa süre sınırı 5 sn). Telefon çevrimdışı
  // sayfasına düşer, sağlık iyi → yenile; yenileme yine süreye takılırsa döngü olur. Beklenen: en çok 3 sayfa isteğiyle uygulama açılır.
  { ad: "C-6 Yavaş bilgisayarda yenileme döngüsü olmaz", cihaz: "telefon", birKez: true, async calis(k) {
    const { session } = require("electron");
    const { HAZIR } = require("./pencere-ortak.cjs");
    const wr = session.defaultSession.webRequest, p = k.durum().p;
    let yavas = true, istek = 0;
    wr.onBeforeRequest((d, cb) => {
      const y = new URL(d.url).pathname;
      if (yavas && (y === "/" || y === "/index.html")) { istek++; setTimeout(() => cb({}), 8000); } else cb({});
    });
    try {
      const t0 = Date.now();
      p.webContents.reload();
      let acildi = -1;
      for (; Date.now() - t0 < 40000; await uyu(200)) { try { if (await p.js(HAZIR + " && !baglanti.kimlik.yerel", 2000)) { acildi = Date.now() - t0; break; } } catch { /* yükleniyor */ } }
      k.adim("telefon C-6 ölçüm", true, (acildi < 0 ? "40 sn'de açılmadı" : (acildi / 1000).toFixed(1) + " sn'de açıldı") + ", " + istek + " sayfa isteği");
      if (acildi < 0) return "yavaş bilgisayarda uygulama 40 sn'de açılmadı (" + istek + " sayfa isteği: yenileme döngüsü)";
      if (istek > 3) return istek + " sayfa isteği (yenileme döngüsü)";
      return true;
    } finally { yavas = false; wr.onBeforeRequest(null); }
  } },
  // L-1t Pencereler paneli (iş kartı L; sahte pencere listesi tiklama-denetim.mjs): telefonda panel açılır, ekranlar ve programlar görünür;
  // programa dokununca öne getirme gider (cevap tamam), basılı tutunca öne getirme GİTMEZ, ekran + yerleşim penceresi açılır, seçince taşıma
  // gider; pencere kapanır, sayfa kaymaz, sıralama (düzenleme) açılmaz. Panel sayfası yoksa sadece bu penceredeki V'ye eklenir.
];

module.exports = { senaryolar };
