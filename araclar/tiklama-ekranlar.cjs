// Tıklama senaryoları: bölüm geçişi, bildirim, görünüş, OBS ve Çoklu yayın ekranları (SG, HG, Z3-53, Z5, U). Biçim ve sıra: tiklama-senaryolar.cjs.
const { uyu } = require("./pencere-ortak.cjs");

const senaryolar = [
  { ad: "SG-1 Bölüm ve sekme geçişi: hızlı değiştirme, geçişte tıklama", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: sgGecis },
  { ad: "SG-1t Bölüm ve sekme geçişi (telefon)", cihaz: "telefon", birKez: true, calis: sgGecis },

  // HG-5: aynı bildirim sürekli tekrarlanmaz (HG 3. düzeltme 5; karar 9.12: "OBS bağlı değil, OBS bağlantısı koptu gibi şeyler sürekli
  // aynı bildirimi veriyor"). Sunucu her yeniden bağlanmada OBS durumunu yeniden gönderir: aynı durum yeni kayıt/bildirim üretmez,
  // değişince bir kez; zilde aynı söz tek satır + "n kez"; Hata Ayıklama günlüğünde art arda aynı satır tek satır + "n kez".
  { ad: "HG-5 Aynı durum bildirimi tekrarlanmaz", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      // sayfanın kendi bağlantısını yakala (bir sonraki gönderimde), sunucudan gelmiş gibi mesaj ver
      var ws = null, gonder = WebSocket.prototype.send;
      WebSocket.prototype.send = function () { ws = this; return gonder.apply(this, arguments); };
      baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = gonder;
      if (!ws || typeof ws.onmessage !== "function") return { hata: "bağlantı yakalanamadı" };
      var ver = function (d) { ws.onmessage({ data: JSON.stringify({ tip: "obs", durum: d }) }); };
      var kopuk = T("a.ortak.obsBaglantisiKoptu"), acik = T("a.baglanti.sunucuAcikAmaObs"), kuruldu = T("a.ortak.obsBaglantisiKuruldu");
      var say = function (m) { return KAYIT.filter(function (x) { return x.mesaj === m; }).length; };
      var satir = function (m) { return BILDIRIMLER.filter(function (b) { return b.metin === m; }).length; };
      var once = { kopuk: say(kopuk), acik: say(acik), kuruldu: say(kuruldu) };
      // aynı "kopuk" durumu dört kez (her biri ayrı yeniden bağlanma gibi, 3 sn'lik birleştirme penceresinin dışında)
      for (var i = 0; i < 4; i++) { ver("kopuk"); await u(50); if (BILDIRIMLER[0]) BILDIRIMLER[0].zaman = new Date(Date.now() - 10000); }
      var sonra = { kopuk: say(kopuk) - once.kopuk, acik: say(acik) - once.acik, zilKopuk: satir(kopuk), zilAcik: satir(acik) };
      ver("bagli"); await u(50); ver("bagli"); await u(50);
      var kur = say(kuruldu) - once.kuruldu;
      // zil: aynı söz aradan zaman geçse de tek satır, sayısıyla
      bildirimEkle("uyari", "HG-5 deneme"); BILDIRIMLER[0].zaman = new Date(Date.now() - 10000); bildirimEkle("uyari", "HG-5 deneme");
      var hg = BILDIRIMLER.filter(function (b) { return b.metin === "HG-5 deneme"; });
      BILDIRIMLER = BILDIRIMLER.filter(function (b) { return b.metin !== "HG-5 deneme"; }); zilGuncelle();
      // günlük listesi: art arda aynı üç satır tek satır
      var eski = GUNLUK.satirlar, t = new Date().toISOString();
      GUNLUK.satirlar = [0, 1, 2].map(function () { return t + " [uyari] [sunucu] HG-5 gunluk"; });
      var kap = document.createElement("div"); gunlukListesiCiz(kap); GUNLUK.satirlar = eski;
      var g = [].filter.call(kap.children, function (d) { return d.textContent.indexOf("HG-5 gunluk") >= 0; });
      return { sonra: sonra, kur: kur, zilSatir: hg.length, zilSayi: hg[0] && hg[0].sayi, gunlukSatir: g.length, gunlukSayi: g[0] ? (g[0].querySelector("small.tekrar") || {}).textContent : "" };
    })()`, 20000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    if (r.sonra.kopuk > 1 || r.sonra.acik > 0) return "aynı OBS durumu tekrar kayıt üretti (koptu " + r.sonra.kopuk + ", sunucu açık " + r.sonra.acik + ")";
    if (r.sonra.zilKopuk > 1 || r.sonra.zilAcik > 1) return "zilde aynı söz birden çok satır (" + r.sonra.zilKopuk + "/" + r.sonra.zilAcik + ")";
    if (r.kur !== 1) return "OBS yeniden bağlanınca bir kez yazılmadı (" + r.kur + ")";
    if (r.zilSatir !== 1 || r.zilSayi !== 2) return "zilde aynı söz tek satır + sayı değil (" + r.zilSatir + " satır, sayı " + r.zilSayi + ")";
    if (r.gunlukSatir !== 1 || !/3/.test(r.gunlukSayi || "")) return "günlükte art arda aynı satır tek satır + sayı değil (" + r.gunlukSatir + " satır, \"" + r.gunlukSayi + "\")";
    return true;
  } },
  // HG-2: bildirim zili (HG 2. parça). Bilgisayarda sol menünün altında; uyarı gelince rozet; basınca liste zilin yanında açılır,
  // rozet söner, Esc ile kapanır; kısa bildirim zilin yanında (sol altta) belirir. Telefonda zil yok (HG-2t).
  { ad: "HG-2 Bildirim zili: rozet, liste, yer", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const a = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var z = document.querySelector("nav.menu .menu-alt .p-zil"); if (!z || !__tk.gor(z)) return { hata: "zil yok" };
      kayitEkle("uyari", "HG-2 deneme uyarısı"); await u(50);
      var r = z.querySelector(".p-zil-rozet");
      toast("HG-2 kısa bildirim"); await u(100);
      var t = document.getElementById("toast").getBoundingClientRect(), zr = z.getBoundingClientRect();
      return { rozet: !r.hidden && r.textContent !== "", yan: t.left >= zr.right - 1 && t.left < zr.right + 60 };
    })()`);
    if (!a || a.hata) return (a && a.hata) || "ölçülemedi";
    if (!a.rozet) return "uyarı gelince zilde rozet yok";
    if (!a.yan) return "kısa bildirim zilin yanında değil";
    if ((await k.tikla(`$document.querySelector("nav.menu .p-zil")`)) !== "tamam") return "zile basılamadı";
    await uyu(250);
    const b = await k.js(`(function () { var l = document.querySelector(".p-bildirim-liste"); return { acik: !!l && __tk.gor(l), metin: !!l && l.textContent.indexOf("HG-2 deneme uyarısı") >= 0, rozet: !document.querySelector("nav.menu .p-zil .p-zil-rozet").hidden }; })()`);
    await k.esc(); await uyu(250);
    const kapandi = await k.js(`!document.querySelector(".p-bildirim-liste")`);
    if (!b.acik) return "bildirim listesi açılmadı";
    if (!b.metin) return "listede uyarı yok";
    if (b.rozet) return "liste açılınca rozet sönmedi";
    return kapandi ? true : "bildirim listesi Esc ile kapanmadı";
  } },
  { ad: "HG-2t Telefonda bildirim zili yok", cihaz: "telefon", birKez: true, async calis(k) {
    return (await k.js(`!document.querySelector(".p-zil")`)) ? true : "telefonda zil var";
  } },
  { ad: "Z3-53a Telefonda görünüş değişir, ortak ayara yazılmaz", cihaz: "telefon", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      ayarGrup = "genel"; bolumAc("ayar", true); await u(300);
      var once = gorunumAl("kose"), ortakOnce = V.gorunum && V.gorunum.kose;
      var b = document.querySelector('#koseSecici button[data-kose="yuvarlak"]'); if (!b) return { hata: "köşe seçici yok" };
      b.click(); await u(200);
      var uygulandi = document.documentElement.classList.contains("kose-yuvarlak"), ortakSonra = V.gorunum && V.gorunum.kose;
      V.sayfalar[0].ad = "Z353 içerik"; kaydet(); await u(1500);
      gorunumKoy("kose", once || "keskin"); koseUygula();
      return { uygulandi: uygulandi, ortakDegisti: ortakOnce !== ortakSonra };
    })()`);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    if (!r.uygulandi) return "telefonda köşe değişmedi";
    return r.ortakDegisti ? "köşe ortak ayara yazıldı" : true;
  } },
  // onKosul: telefondaki Z3-53a'nın değişikliğini denetler; parçalı turda (--parca) ya da tek başına koşulunca Z3-53a da kendi yerinde koşar
  { ad: "Z3-53b Bilgisayarın görünüşü telefondan etkilenmez, içerik eşzamanlı", cihaz: "bilgisayar", birKez: true, onKosul: "Z3-53a", async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      for (var i = 0; i < 40 && V.sayfalar[0].ad !== "Z353 içerik"; i++) await u(150);
      var icerik = V.sayfalar[0].ad === "Z353 içerik";
      var sonuc = { icerik: icerik, ortak: V.gorunum && V.gorunum.kose, bende: document.documentElement.classList.contains("kose-yuvarlak") && gorunumAl("kose") !== "yuvarlak" };
      if (icerik) { V.sayfalar[0].ad = "Panel"; kaydet(); await u(800); }
      return sonuc;
    })()`);
    if (!r) return "ölçülemedi";
    if (!r.icerik) return "telefondaki içerik değişikliği bilgisayara gelmedi";
    if (r.ortak === "yuvarlak" || r.bende) return "telefonun köşe seçimi bilgisayara geçti";
    return true;
  } },
  // Z5 (karar 9.12 akşam, gerçek programda): sorun bildiren ekranlar ortak (örnek OBS ekranı), OBS şeridi sol menüyü itmez, şeritte kütüphanedeki sekizgen,
  // Hata Ayıklama'da Deneme satırı kutu ailesinde, desen üstünde çıplak yazı yok. OBS durumu sunucudan gelmiş gibi verilir (Z5_OBS).
  { ad: "Z5-2 OBS ekranı önceki görünüşünde", cihaz: "bilgisayar", birKez: true, genislikler: [1366], async calis(k) {
    const r = await k.js(`(async function () {
      ${Z5_OBS}
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var gor = function (e) { return !!e && e.getClientRects().length > 0; };
      var kotu = [];
      if (MOTIF.yildiz.cizim !== '<rect x="5" y="5" width="14" height="14"/><path d="M12 2l10 10-10 10L2 12z"/>') kotu.push("kütüphanedeki sekiz köşeli yıldızın çizimi değişmiş");
      await obsVer("kopuk");
      // OBS bölümünün "OBS bağlı değil" ekranı: kaya resmi (geyik) + söz + ana düğme, dönen yıldız yok (işten önceki hâli)
      bolumAc("obs", true); await u(250);
      var e = document.querySelector("#bolum-obs .bos-durum");
      if (!gor(e)) kotu.push("OBS bölümünde bağlı değil ekranı yok");
      else {
        var ky = e.querySelector(":scope > .bos-kaya");
        if (!gor(ky) || ky.getAttribute("data-kaya") !== "geyik") kotu.push("OBS ekranının kaya resmi (geyik) görünmüyor");
        if (!e.querySelector(":scope > b") || e.querySelector(":scope > b").textContent !== T("a.ekranlar.obsBagliDegil")) kotu.push("OBS ekranının sözü değişmiş");
        if (!e.querySelector(":scope > .dugme.ana")) kotu.push("OBS ekranında ana düğme yok");
        if (e.querySelector(".p-yildiz, .p-durum-isaret")) kotu.push("OBS ekranına yıldız girmiş");
      }
      await obsVer("bagli"); bolumAc("ayar", true);
      return { kotu: kotu };
    })()`, 20000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    return r.kotu.length ? r.kotu.join(" | ") : true;
  } },
  { ad: "Z5-3 Bağlı değil / kapalı durumları tek parçadan, OBS ekranı gibi", cihaz: "bilgisayar", birKez: true, genislikler: [1366], async calis(k) {
    const r = await k.js(`(async function () {
      ${Z5_OBS}
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var gor = function (e) { return !!e && e.getClientRects().length > 0; };
      var soz = function (e) { var b = e && e.querySelector(".p-durum-soz > b, :scope > b"); return b ? b.textContent : ""; };
      var kotu = [], sozler = {}, kaya = {};
      await obsVer("kopuk");
      for (var b of ["obs", "mikser", "hata"]) {
        bolumAc(b, true); await u(250);
        var bol = document.getElementById("bolum-" + b), d = bol.querySelector(".p-durum[data-konu=obs]");
        if (!gor(d)) { kotu.push(b + ": OBS bağlı değil durumu motorun parçasından gelmiyor"); continue; }
        sozler[b] = soz(d);
        if (b === "obs" || b === "mikser") {
          if (!d.classList.contains("p-durum-kart")) kotu.push(b + ": bölüm kartı değil");
          if (!d.querySelector(".dugme.ana")) kotu.push(b + ": çözüme götüren ana düğme yok");
          var ky = d.querySelector(":scope > .bos-kaya"); kaya[b] = ky && ky.getAttribute("data-kaya");
          if (!gor(ky)) kotu.push(b + ": OBS ekranındaki gibi kaya resmi görünmüyor");
        }
        [].forEach.call(bol.querySelectorAll(".bos-durum:not(.p-durum), .rozet.kotu"), function (x) { if (gor(x) && /OBS/.test(x.textContent)) kotu.push(b + ": elle durum kutusu kaldı: " + x.textContent.trim().slice(0, 40)); });
        if (b === "mikser" && typeof VM !== "undefined" && !VM.calisiyor) {
          var vm = bol.querySelector(".p-durum[data-konu=voicemeeter]");
          if (!gor(vm)) kotu.push("mikser: Voicemeeter kapalı durumu motorun parçasından gelmiyor");
          else if (!gor(vm.querySelector(":scope > .bos-kaya"))) kotu.push("mikser: Voicemeeter kapalı kartında kaya resmi görünmüyor");
        }
      }
      if (kaya.obs && kaya.mikser && kaya.obs !== kaya.mikser) kotu.push("OBS bağlı değil resmi OBS'te ve Mikser'de farklı (" + kaya.obs + " / " + kaya.mikser + ")");
      // OBS'e ekle alanı (Ekranlar, sayaç, liste, bant): OBS yokken aynı parçanın satırı
      var eskiObs = OBS; OBS = null;
      var al = obsEkleAlani({ url: "x", veri: {}, ad: "x" });
      OBS = eskiObs;
      sozler.obsEkle = soz(al.querySelector(".p-durum-satir[data-konu=obs]")); if (!sozler.obsEkle) kotu.push("OBS'e ekle alanında motorun durum satırı yok");
      var ilk = sozler.obs; Object.keys(sozler).forEach(function (b) { if (b !== "hata" && sozler[b] !== ilk) kotu.push(b + " sözü farklı: \\"" + sozler[b] + "\\" (OBS: \\"" + ilk + "\\")"); });
      await obsVer("bagli"); bolumAc("ayar", true);
      return { kotu: kotu };
    })()`, 30000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    return r.kotu.length ? r.kotu.join(" | ") : true;
  } },
  { ad: "Z5-5 Desen üstünde çıplak yazı yok (açık tema)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], async calis(k) { return z5Desen(k); } },
  { ad: "Z5-5t Desen üstünde çıplak yazı yok (telefon, açık tema)", cihaz: "telefon", birKez: true, async calis(k) { return z5Desen(k); } },
  // U-küçük: çoklu yayın anahtarı açılınca satır kendiliğinden açılır, platform kutuları görünür (önce Platform, sonra OBS'e girilecek),
  // platform boşken durum "Platform bilgisi girilmedi", odak platform adresi kutusunda (karar 9.12: "Platform diye bir şey yok bende")
  { ad: "U-küçük Çoklu yayın: anahtar açılınca platform kutuları görünür", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const dur = (js) => k.js(js);
    await dur(`(function () { ayarGrup = "platform"; bolumAc("ayar", true); if (typeof ayarSekmeCiz === "function") ayarSekmeCiz(); return true; })()`); await uyu(600);
    // Temiz başlangıç: kapalı, platform bilgisi yok, satır kapalı
    await dur(`(function () { cyGonder({ tip: "cokluYayinAc", acik: false }); (CY && CY.hedefler || []).forEach(function (h) { cyGonder({ tip: "cokluYayinHedefSil", id: h.id }); }); cyForm = null; cyTaslak = null; cyAcik = false; return true; })()`); await uyu(800);
    await dur(`(function () { cokluYayinCiz(); return true; })()`); await uyu(300);
    const gor = () => dur(`(function () { var k = document.getElementById("cokluYayinIcerik"); if (!k) return null;
      var s = [].slice.call(k.querySelectorAll("input")).filter(function (e) { return e.type !== "checkbox" && __tk.gor(e); });
      var ad = [].slice.call(k.querySelectorAll(".p-satir-ad, .p-satir .ad")).map(function (e) { return e.textContent.trim(); });
      var rozet = k.querySelector(".p-acilir-sag .p-rozet, .p-acilir-sag [class*=rozet]");
      var a = k.querySelector(".p-acilir"), obs = s.filter(function (e) { return e.readOnly; }), pl = s.filter(function (e) { return !e.readOnly; });
      var obsY = obs[0] ? obs[0].getBoundingClientRect().top : null, plY = pl[0] ? pl[0].getBoundingClientRect().top : null;
      return { acilir: !!a, acik: !!(a && a.classList.contains("acik")), platform: pl.length, obs: obs.length, odak: !!(pl[0] && document.activeElement === pl[0]),
        sira: obsY == null || plY == null ? null : plY < obsY, sunucuDurum: CY && CY.durum, sunucuHata: CY && CY.hata, durum: rozet ? rozet.textContent.trim() : "", yazi: k.querySelector(".p-acilir-sag") ? k.querySelector(".p-acilir-sag").textContent.trim() : "" }; })()`);
    const bas = await gor();
    if (!bas || !bas.acilir) return "Çoklu yayın satırı bulunamadı (Ayarlar → Bağlantılar)";
    if (bas.acik) return "başlangıçta satır açık kalmış (temiz başlangıç sağlanamadı): " + JSON.stringify(bas);
    const s = await k.tikla(`$document.querySelector("#cokluYayinIcerik .p-acilir-sag input.anahtar")`);
    if (s !== "tamam") return "Çoklu yayın anahtarına basılamadı: " + s;
    await uyu(1200);
    const son = await gor();
    // Eski davranışı geri yükle (sonraki senaryolar temiz başlasın)
    await dur(`(function () { cyGonder({ tip: "cokluYayinAc", acik: false }); cyAcik = false; return true; })()`); await uyu(600);
    if (!son.acik) return "anahtar açılınca satır kendiliğinden açılmadı: " + JSON.stringify(son);
    if (son.platform < 2) return "platform kutuları görünmüyor: " + JSON.stringify(son);
    if (son.sira !== true) return "kutu sırası yanlış (önce Platform, sonra OBS'e girilecek olmalı): " + JSON.stringify(son);
    if (!/Platform bilgisi girilmedi|Platform details not entered/.test(son.yazi)) return "durum sözü 'Platform bilgisi girilmedi' değil: " + JSON.stringify({ yazi: son.yazi, durum: son.sunucuDurum, hata: son.sunucuHata });
    if (!son.odak) return "odak platform adresi kutusunda değil";
    return true;
  } },
  // U 3. adım (karar 10.12: "Sunucu adı rtmps ile başlamalı diyor. Zaten öyle başlıyor. Ama eklemiyor." · "Yeni platform ekleyemiyorum ki"):
  // bölüm adsız adres (rtmps://sunucu/) kabul edilir; bozuk adreste söz gerçek nedeni kutunun altında söyler; platform ekle → ikinci platform
  // ekle → birini kapat → birini sil. Kopya ortam Electron'suz: şifreli saklama yok, anahtar kutusu yerine uyarı; adresle eklenir.
  { ad: "U-3 Çoklu yayın: platform ekle, ikinci platform, kapat, sil", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const dur = (js) => k.js(js);
    const temizle = async () => {
      await dur(`(function () { cyGonder({ tip: "cokluYayinAc", acik: false }); (CY && CY.hedefler || []).forEach(function (h) { cyGonder({ tip: "cokluYayinHedefSil", id: h.id }); });
        cyForm = null; cyTaslak = null; cyAcik = false; return true; })()`); await uyu(800);
    };
    await dur(`(function () { ayarGrup = "platform"; bolumAc("ayar", true); if (typeof ayarSekmeCiz === "function") ayarSekmeCiz(); return true; })()`); await uyu(600);
    await temizle();
    await dur(`(function () { cokluYayinCiz(); return true; })()`); await uyu(300);
    const yaz = async (alan, deger) => {
      const s = await k.tikla(`$document.querySelector('#cokluYayinIcerik input[data-cy="${alan}"]')`);
      if (s !== "tamam") return s;
      await dur(`(function () { var g = document.querySelector('#cokluYayinIcerik input[data-cy="${alan}"]'); g.value = ${JSON.stringify(deger)}; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
      return "tamam";
    };
    const kaydet = () => k.tikla(`$[].slice.call(document.querySelectorAll("#cokluYayinIcerik .dugme.ana")).filter(__tk.gor)[0]`);
    const gor = () => dur(`(function () { var k = document.getElementById("cokluYayinIcerik");
      var satirlar = [].slice.call(k.querySelectorAll(".cy-hedef")).map(function (s) { var r = s.querySelectorAll(".rozet"); return { ad: s.querySelector(".p-satir-ad b").textContent, durum: r.length ? r[r.length - 1].textContent.trim() : "", soluk: s.classList.contains("soluk") }; });
      var hata = [].slice.call(k.querySelectorAll(".p-hata")).filter(function (e) { return !e.classList.contains("gizli"); }).map(function (e) { return e.textContent; });
      return { satirlar: satirlar, form: !!k.querySelector('input[data-cy="adres"]'), hata: hata, sunucu: (CY.hedefler || []).length }; })()`);
    try {
      const s = await k.tikla(`$document.querySelector("#cokluYayinIcerik .p-acilir-sag input.anahtar")`);
      if (s !== "tamam") return "Çoklu yayın anahtarına basılamadı: " + s;
      await uyu(1200);
      let g = await gor();
      if (!g.form) return "platform listesi boşken ekleme kutusu görünmüyor: " + JSON.stringify(g);
      // Bozuk adres: söz gerçek nedeni söyler (boşluk), "rtmps ile başlamalı" demez
      if ((await yaz("adres", "rtmps://127.0.0.1/a b")) !== "tamam") return "adres kutusuna yazılamadı";
      await kaydet(); await uyu(800);
      g = await gor();
      if (!g.hata.some((h) => /boşluk|space/i.test(h)) || g.hata.some((h) => /ile başlamalı|must start/.test(h))) return "bozuk adreste söz gerçek nedeni söylemiyor: " + JSON.stringify(g.hata);
      // Bölüm adsız adres (platformun verdiği gibi): kabul edilir, listeye girer
      await yaz("adres", " rtmps://127.0.0.1:1/ ");
      await kaydet(); await uyu(1000);
      g = await gor();
      if (g.satirlar.length !== 1 || g.form) return "bölüm adsız adres (rtmps://sunucu/) eklenmedi: " + JSON.stringify(g);
      // İkinci platform
      const e = await k.tikla(`$[].slice.call(document.querySelectorAll("#cokluYayinIcerik .dugme")).filter(function (b) { return __tk.gor(b) && /Platform ekle|Add platform/.test(b.textContent + " " + (b.getAttribute("aria-label") || "")); })[0]`);
      if (e !== "tamam") return "'Platform ekle' düğmesine basılamadı: " + e;
      await uyu(400);
      await yaz("adres", "rtmp://127.0.0.1:2/app");
      await yaz("ad", "İkinci");
      await kaydet(); await uyu(1000);
      g = await gor();
      if (g.satirlar.length !== 2 || g.satirlar[1].ad !== "İkinci") return "ikinci platform eklenmedi: " + JSON.stringify(g);
      // Birini kapat
      const a = await k.tikla(`$document.querySelectorAll("#cokluYayinIcerik .cy-hedef input.anahtar")[0]`);
      if (a !== "tamam") return "platformun aç/kapa düğmesine basılamadı: " + a;
      await uyu(800);
      g = await gor();
      if (!g.satirlar[0].soluk || !/Kapalı|Off/.test(g.satirlar[0].durum) || g.satirlar[1].soluk) return "platform kapatılamadı (ya da öbürü de kapandı): " + JSON.stringify(g);
      // Birini sil (onaylı)
      const sl = await k.tikla(`$document.querySelectorAll("#cokluYayinIcerik .cy-hedef .dugme.tehlike")[1]`);
      if (sl !== "tamam") return "sil düğmesine basılamadı: " + sl;
      await uyu(500);
      const ev = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`);
      if (ev !== "tamam") return "silme onayına basılamadı: " + ev;
      await uyu(900);
      g = await gor();
      if (g.satirlar.length !== 1 || g.sunucu !== 1 || g.satirlar[0].ad === "İkinci") return "platform silinmedi: " + JSON.stringify(g);
      return true;
    } finally { await temizle(); }
  } },
  // C kartı (karar 6.12: "ağ değişince telefonda logo ekranında takılı kalıyor; hiç yükleniyor göstergesi yok, donmuş gibi").
  // C-1: panel açıkken programla bağlantı kopar (sayfanın açık bağlantısı yakalanıp kapatılır, yenileri kapalı bir porta gider) →
  // motorun şeridi "Yeniden bağlanılıyor…" (kütüphanedeki sekiz köşeli yıldız döner), Panel düğmeleri basılmaz; bağlantı dönünce şerit
  // kalkar, kısa "Bağlandı", düğmeler basılır. Açılıştaki "bağlanıyor / ulaşılamıyor" sayfası service worker'da (sw.js, cevrimdisi.html).
];
// Z5: OBS durumunu sunucudan gelmiş gibi ver (sayfanın kendi bağlantısı yakalanır; HG-5 ile aynı yol). obsVer("kopuk" | "bagli")
const Z5_OBS = `
  var __u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: "bağlantı yakalanamadı" };
  var obsVer = async function (d) { window.__z5ws.onmessage({ data: JSON.stringify({ tip: "obs", durum: d }) }); await __u(300); };`;
// Z5-5: açık temada görünen her bölümde, hiçbir yüzeyin içinde olmayan (desenin üstünde duran) yazıda desen geri çekilmiş mi (hale);
// yüzeyin içindeki yazıda hale yok mu (kirli gölge olmasın)
async function z5Desen(k) {
  // Motorun işaretine (data-desen-ustu) bakılmaz: sonuç hesaplanmış stilden ölçülür. Çapa: desenin üstünde durduğu bilinen iki yazı
  // (Hata Ayıklama "Günlük kaç gün tutulsun", Ekranlar "Önizleme") yazı gölgesi taşımalı; motor kapalıysa senaryo KALDI verir.
  const r = await k.js(`(async function () {
    var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var eskiT = localStorage.getItem("yongastream_tema"); localStorage.setItem("yongastream_tema", "acik"); zeminUygula(); await u(100);
    var desenYok = document.documentElement.classList.contains("desen-yok"); document.documentElement.classList.remove("desen-yok"); // desen açıkken ölçülür
    var yuzey = function (e) { var cs = getComputedStyle(e); return cs.backgroundImage !== "none" || !/^(transparent|rgba[(][0-9]+, [0-9]+, [0-9]+, 0[)])$/.test(cs.backgroundColor); };
    var uzak = document.body.classList.contains("uzak"); // telefonda alt menü düğmeleri ölçü anında görünmeyebilir: bölümler adından
    // Bilgisayarda bölümler sol menünün altında (KD S1): Yayın'ın bölümleri + Düzenleyici; telefonda menü düğmeleri
    var yerler = (uzak ? [].filter.call(document.querySelectorAll("nav.menu button[data-bolum]"), function (b) { return b.dataset.bolum !== "duzen"; }).map(function (b) { return b.dataset.bolum; })
      : MENU_BASLIKLARI[0].alt().filter(function (a) { return a.bolum; }).map(function (a) { return a.bolum; }).concat(["duzen", "ayar"]))
      .filter(function (b, i, l) { return l.indexOf(b) === i; }).map(function (b) { return [b]; });
    if (typeof AYAR_SEKMELERI !== "undefined") AYAR_SEKMELERI.forEach(function (x) { yerler.push(["ayar", x[0]]); });
    var capa = { hata: T("a.gunluk.sure"), ekran: null }, capaSonuc = {}, ciplak = [], hale = null, haleli = [];
    for (var y of yerler) {
      if (y[0] === "ayar") { ayarGrup = y[1]; bolumAc(y[1] === "hata" ? "hata" : "ayar", true); if (typeof ayarSekmeCiz === "function") ayarSekmeCiz(); } else bolumAc(y[0], true);
      await u(350);
      // Düzenleyici'nin "kaydedilmemiş" rozeti sadece değişiklik varken görünür: her koşuda ölçülsün diye görünür yapılır (DT C3)
      if (y[0] === "duzen" && !uzak) { dzBolumAc("paneller"); await u(350); var kr = document.querySelector(".kaydedilmedi-rozet"); if (kr) kr.classList.remove("p-yer-tutar"); }
      var w = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT), gor = new Set();
      for (var n; (n = w.nextNode());) {
        var e = n.parentElement; if (!e || gor.has(e) || !n.nodeValue.trim()) continue; gor.add(e);
        if (!e.getClientRects().length || e.closest("svg")) continue;
        var r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.width < 1) continue;
        var cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
        var ust = true; for (var a = e; a && a !== document.body; a = a.parentElement) if (yuzey(a)) { ust = false; break; }
        var ad = y.join("/") + ": \\"" + n.nodeValue.trim().slice(0, 30) + "\\"";
        if (ust && cs.textShadow === "none") ciplak.push(ad);
        if (ust && cs.textShadow !== "none" && !hale) hale = cs.textShadow;
        if (!ust && cs.textShadow !== "none") haleli.push([ad, cs.textShadow]);
      }
      var bol = y[0] === "ayar" && y[1] === "hata" ? "hata" : y[0];
      if (bol === "hata") { var g = [].find.call(document.querySelectorAll("#bolum-hata *"), function (x) { return x.children.length === 0 && x.textContent.trim() === capa.hata && x.getClientRects().length; });
        if (g || !document.body.classList.contains("uzak")) capaSonuc.hata = g ? getComputedStyle(g).textShadow : "bulunamadı"; } // süre seçimi sadece bilgisayarda
      if (bol === "ekran") { var o = document.getElementById("onizlemeNot"); capaSonuc.ekran = o && o.getClientRects().length ? getComputedStyle(o).textShadow : "bulunamadı"; }
    }
    if (desenYok) document.documentElement.classList.add("desen-yok");
    localStorage.setItem("yongastream_tema", eskiT || "koyu"); if (!eskiT) localStorage.removeItem("yongastream_tema"); zeminUygula(); bolumAc("ayar", true); ayarGrup = "genel";
    // yüzey içinde desen halesinin aynısını taşıyan yazı (başka gölgeler, ör. önizleme ekranı, sayılmaz)
    var kirli = hale ? haleli.filter(function (x) { return x[1] === hale; }).map(function (x) { return x[0]; }) : [];
    return { ciplak: ciplak, kirli: kirli, capa: capaSonuc, hale: hale, uzak: uzak };
  })()`, 60000);
  if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
  const kotu = [];
  for (const [b, g] of Object.entries(r.capa)) if (!g || g === "none" || g === "bulunamadı") kotu.push(`${b}: desen üstündeki bilinen yazıda hale yok (${g})`);
  // bilgisayarda çapa yazıları hep var: hiçbiri ölçülemediyse senaryo boş kalmıştır. Telefonda desen üstünde çıplak yazı yoksa ölçülecek bir şey yok (bekçi, çıplak yazı çıkarsa yakalar)
  if (!r.uzak && !r.hale && !Object.keys(r.capa).length) kotu.push("desen üstünde haleli hiç yazı ölçülemedi (senaryo boş kaldı)");
  if (r.ciplak.length) kotu.push(r.ciplak.length + " yazı desenin üstünde çıplak: " + r.ciplak.slice(0, 6).join(" | "));
  if (r.kirli.length) kotu.push(r.kirli.length + " yüzey içindeki yazıda hale: " + r.kirli.slice(0, 4).join(" | "));
  return kotu.length ? kotu.join(" · ") : true;
}
// SG: bölüm ve sekme geçişi. Arka arkaya hızlı değiştirince tek bölüm/sekme açık kalır, yarım (saydam) sayfa takılmaz;
// geçiş sürerken yeni sayfanın düğmesi tıklamayı alır (örtü yok); bilerek gecikme yok (bolumAc eşzamanlı, kullanılabilir süre ms ölçülür)
async function sgGecis(k) {
  const r = await k.js(`(async function () {
    var u = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var sira = ["ayar", "duzen", "deck", "ayar", "duzen"], hatalar = [];
    for (var i = 0; i < 3; i++) for (var j = 0; j < sira.length; j++) { try { bolumAc(sira[j]); } catch (e) { hatalar.push(String(e)); } await u(30); }
    bolumAc("ayar"); ayarGrup = "genel"; var gr = ["baglanti", "genel", "tanim", "genel"]; var t0 = performance.now();
    for (var g = 0; g < gr.length; g++) { ayarGrup = gr[g]; bolumAc("ayar"); await u(25); }
    var ms = performance.now() - t0;
    await u(600);
    var acik = Array.prototype.filter.call(document.querySelectorAll("main > .bolum"), function (b) { return !b.classList.contains("gizli"); });
    if (acik.length !== 1) hatalar.push("açık bölüm sayısı " + acik.length);
    var ag = Array.prototype.filter.call(document.querySelectorAll(".ayar-grup"), function (b) { return !b.classList.contains("gizli"); });
    if (aktifBolum === "ayar" && ag.length !== 1) hatalar.push("açık ayar sekmesi " + ag.length);
    var opak = getComputedStyle(acik[0]).opacity; if (opak !== "1") hatalar.push("bölüm yarım saydam kaldı: " + opak);
    if (ag[0] && getComputedStyle(ag[0]).opacity !== "1") hatalar.push("sekme yarım saydam kaldı");
    // geçiş sürerken tıklama: bölümü aç, hemen ortadaki noktaya bak (örtü yok, eleman bölümün içinde)
    var ort = [];
    for (var m = 0; m < ["duzen", "ayar", "deck"].length; m++) {
      var ad = ["duzen", "ayar", "deck"][m]; var a0 = performance.now(); bolumAc(ad);
      var kap = document.getElementById("bolum-" + ad); var rc = kap.getBoundingClientRect();
      var nokta = function () { var q = document.elementFromPoint(rc.left + rc.width / 2, Math.min(rc.top + rc.height / 2, innerHeight - 5)); return q; };
      var e = nokta(), eIc = !!e && kap.contains(e); await u(400); var son = nokta(); // bölüm yeniden çizilince eski eleman kopar: içeride mi, geçişte ve sonra aynı olmalı
      if (eIc !== kap.contains(son)) hatalar.push(ad + ": geçiş sürerken tıklama bölümün dışındaki bir örtüye gidiyor (" + (e ? e.tagName + "." + e.className : "yok") + ")"); // 6 birimlik kayma yüzünden komşu satır gelmesi örtü değildir
      ort.push(Math.round(performance.now() - a0 - 400));
    }
    bolumAc("deck");
    return { hatalar: hatalar, ms: Math.round(ms), acilis: ort };
  })()`);
  if (!r || r.hatalar === undefined) return "SG senaryosu sonuç vermedi";
  console.log("  SG ölçüm: sekme değişim " + r.ms + " ms (4 değişim, 25 ms bekleme dahil); bolumAc eşzamanlı çağrı süreleri (ms): " + r.acilis.join("/"));
  return r.hatalar.length ? r.hatalar.join(" | ") : true;
}

module.exports = { senaryolar };
