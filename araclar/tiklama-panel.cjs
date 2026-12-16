// Tıklama senaryoları: telefon panelleri (L-1t, Z7B, E2). Biçim ve sıra: tiklama-senaryolar.cjs.
const { uyu } = require("./pencere-ortak.cjs");
const { panellerAc } = require("./tiklama-yardimci.cjs");

const senaryolar = [
  // Arkasını temizler (DT Parça C2): eklediği panel sayfasını siler, önceki sayfayı geri açar; yoksa Pencereler paneli etkin sayfa kalıyor,
  // sonraki telefon senaryoları onun üstünde kuruluyordu (M-1t zaman aşımı, T2-2t "çerçeve çizilmedi").
  { ad: "L-1t Pencereler paneli: dokun öne getirir, basılı tut taşır", cihaz: "telefon", birKez: true, async calis(k) {
    try { return await this.govde(k); }
    finally { await k.js(`(function () { var o = window.__l1tOnce; if (!o) return true; delete window.__l1tOnce;
      if (o.eklenen) V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== o.eklenen; }); aktifSayfa = o.sayfa; deckCiz(); return true; })()`); }
  }, async govde(k) {
    const p = k.durum().p;
    const ac = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var s = V.sayfalar.filter(function (x) { return x.tur === "pencereler"; })[0];
      window.__l1tOnce = { sayfa: aktifSayfa, eklenen: s ? null : "tkPencereler" };
      if (!s) { s = { id: "tkPencereler", ad: "Pencereler", tur: "pencereler", simge: "ekran", dugmeler: [] }; V.sayfalar.push(s); }
      if (!window.__pnSon) { window.__pnSon = []; baglanti.on("pencereSonuc", function (m) { window.__pnSon.push(m); }); }
      bolumAc("deck", true); aktifSayfa = s.id; deckCiz();
      for (var i = 0; i < 40 && document.querySelectorAll(".p-pencereler .p-pn-ekran").length < 2; i++) await u(200);
      return { ekran: document.querySelectorAll(".p-pencereler .p-pn-ekran").length, program: document.querySelectorAll(".p-pn-ekran .p-panel-oge").length, sayfa: s.id };
    })()`);
    if (!ac || ac.ekran !== 2 || ac.program < 2) return "Pencereler paneli açılmadı ya da liste gelmedi: " + JSON.stringify(ac);
    const sonSayi = () => k.js(`window.__pnSon.length`);
    // 1) Dokun: öne getir
    const s1 = await k.tikla(`$document.querySelector(".p-pn-ekran .p-panel-oge")`);
    if (s1 !== "tamam") return "Programa dokunulamadı: " + s1;
    await uyu(800);
    const c1 = await k.js(`window.__pnSon.slice(-1)[0] || null`);
    if (!c1 || !c1.ok) return "Dokununca öne getirme cevabı gelmedi ya da tamam değil: " + JSON.stringify(c1);
    // 2) Basılı tut (parmak 700 ms): öne getirme gitmez, seçim penceresi açılır
    await uyu(400);
    const once = await sonSayi();
    const n = await k.js(`__tk.nokta(document.querySelectorAll(".p-pn-ekran")[1].querySelector(".p-panel-oge"))`);
    if (!n || !n.ok) return "İkinci ekrandaki programa ulaşılamadı: " + JSON.stringify(n);
    await p.cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: n.x, y: n.y }] });
    await uyu(700);
    await p.cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await uyu(500);
    if ((await sonSayi()) !== once) return "Basılı tutunca öne getirme de gitti (bırakınca gelen tıklama susturulmadı)";
    const sec = async (ne) => {
      const kat = await k.katmanlar();
      if (kat.length !== 1) return `${ne}: ${kat.length} pencere açık (1 bekleniyordu)`;
      const s = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme")).filter(__tk.gor)[0]`);
      if (s !== "tamam") return `${ne}: seçeneğe basılamadı: ${s}`;
      await uyu(400);
      return true;
    };
    const e1 = await sec("Ekran seçimi"); if (e1 !== true) return e1;
    const e2 = await sec("Yerleşim seçimi"); if (e2 !== true) return e2;
    await uyu(600);
    const c2 = await k.js(`window.__pnSon.slice(-1)[0] || null`);
    if ((await sonSayi()) !== once + 1 || !c2 || !c2.ok) return "Taşıma cevabı gelmedi ya da tamam değil: " + JSON.stringify(c2);
    const son = await k.js(`({ katman: __tk.katmanlar().length, sayfa: aktifSayfa, duzenleme: duzenleme, bolum: aktifBolum })`);
    if (son.katman || son.sayfa !== ac.sayfa || son.duzenleme || son.bolum !== "deck") return "Taşımadan sonra durum bozuk: " + JSON.stringify(son);
    return true;
  } },
  // Z7B-1t Başlat paneli (Z7 B2; Başlat listesi tiklama-denetim.mjs): telefonda panel açılır, listedeki öğe simge + ad düğmesidir; telefona
  // gelen listede yol yok; dokununca açma isteği gider (cevap tamam); Kilitli cihazda panel yerine "kullanılamaz" görünür, düğme yok.
  // Panel sayfası yoksa sadece bu penceredeki V'ye eklenir.
  // Arkasını temizler (DT Parça C1): eklediği panel sayfasını siler, önceki sayfayı geri açar; yoksa sonraki telefon senaryoları
  // (T2-2t, SR-1t) Başlat panelinin üstünde kurulup kalıyordu.
  { ad: "Z7B-1t Başlat paneli: telefonda düğme, dokun açar, Kilitli kullanamaz", cihaz: "telefon", birKez: true, async calis(k) {
    try { return await this.govde(k); }
    finally { await k.js(`(function () { var o = window.__z7b1tOnce; if (!o) return true; delete window.__z7b1tOnce;
      if (o.eklenen) V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== o.eklenen; }); aktifSayfa = o.sayfa; deckCiz(); return true; })()`); }
  }, async govde(k) {
    const ac = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var s = V.sayfalar.filter(function (x) { return x.tur === "baslat"; })[0];
      window.__z7b1tOnce = { sayfa: aktifSayfa, eklenen: s ? null : "tkBaslatPaneli" };
      if (!s) { s = { id: "tkBaslatPaneli", ad: "Başlat", tur: "baslat", simge: "oynat", dugmeler: [] }; V.sayfalar.push(s); }
      if (!window.__pnSon) { window.__pnSon = []; baglanti.on("pencereSonuc", function (m) { window.__pnSon.push(m); }); }
      bolumAc("deck", true); aktifSayfa = s.id; deckCiz();
      for (var i = 0; i < 40 && !document.querySelector("#izgara .p-panel-oge"); i++) await u(200);
      var v = WIDGET_VERI.pencereler || {};
      return { oge: document.querySelectorAll("#izgara .p-panel-oge").length, ad: (document.querySelector("#izgara .p-panel-oge") || {}).textContent || "",
        ekranKarti: document.querySelectorAll("#izgara .p-pn-ekran").length, yolVar: JSON.stringify(v.baslat || []).indexOf("yol") >= 0 || /[A-Za-z]:\\\\/.test(JSON.stringify(v.baslat || [])) };
    })()`);
    if (!ac || ac.oge !== 1 || ac.ekranKarti) return "Başlat paneli açılmadı ya da yanlış çizildi: " + JSON.stringify(ac);
    if (ac.ad.indexOf("Deneme programı") < 0) return "Düğmede programın adı yok: " + JSON.stringify(ac);
    if (ac.yolVar) return "Telefona gelen Başlat listesinde yol var";
    const once = await k.js(`window.__pnSon.length`);
    const s1 = await k.tikla(`$document.querySelector("#izgara .p-panel-oge")`);
    if (s1 !== "tamam") return "Başlat düğmesine dokunulamadı: " + s1;
    await uyu(1200);
    const c1 = await k.js(`window.__pnSon.slice(${once})`);
    if (c1.length !== 1 || !c1[0].ok) return "Dokununca açma cevabı gelmedi ya da tamam değil: " + JSON.stringify(c1);
    // Kilitli cihaz: panel kullanılamaz görünür (sunucu da reddeder: pencereler.js alabilir, yonetici.js kilitDenetle)
    const kl = await k.js(`(function () {
      var eski = kilitliRol; kilitliRol = function () { return true; };
      try { deckCiz(); return { oge: document.querySelectorAll("#izgara .p-panel-oge").length, bos: !!document.querySelector("#izgara .bos-durum") }; }
      finally { kilitliRol = eski; deckCiz(); }
    })()`);
    if (kl.oge || !kl.bos) return "Kilitli cihazda Başlat paneli kullanılabilir göründü: " + JSON.stringify(kl);
    return true;
  } },
  // Z7B-2 Bilgisayar (Z7 B1, B3): İşlevler → Programlar → Başlat listesi satırında yol yazmaz (üstüne gelince ipucunda); Düzenleyici → Paneller'de
  // "Başlat paneli" düğmesi var; taslak telefonun altındaki çubuğun sağ/sol parçasına basınca taslak o sayfaya geçer.
  { ad: "Z7B-2 Başlat listesinde yol yok, taslak alt çubuğu sayfa değiştirir", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const bl = await k.js(`(async function () {
      bolumAc("duzen", true); dzBolumAc("programlar"); PB_ACIK.$baslat = true; programlarBolumuCiz(); // KD S6a-1 (14.12): Başlat listesi Programlar'da
      for (var i = 0; i < 20 && !document.querySelector("#dzBaslat .p-satir"); i++) await new Promise(function (c) { setTimeout(c, 200); });
      var s = document.querySelector("#dzBaslat .p-satir");
      return s ? { yazi: s.textContent, ipucu: s.title || "", bilgi: document.querySelectorAll("#dzBaslat .p-satir-ad .bilgi").length } : null;
    })()`);
    if (!bl) return "Programlar → Başlat listesinde satır yok";
    if (/[\\\\/]/.test(bl.yazi) || bl.bilgi) return "Başlat listesi satırında yol görünüyor: " + JSON.stringify(bl);
    if (!/[\\\\/]/.test(bl.ipucu)) return "Yol ipucunda da yok: " + JSON.stringify(bl);
    { const a = await panellerAc(k); if (a !== true) return a; }
    const d = await k.js(`(function () {
      // P4: Başlat paneli tek "Panel ekle" penceresindeki türlerden biri
      var dg = [].slice.call(document.querySelectorAll("#dzSayfalar .dz-panel-ekle")).filter(function (b) { return b.textContent.trim() === T("a.duzenleyici.panelEkle"); }).length && PANEL_TURLERI.some(function (t) { return t.tur === "baslat"; }) ? 1 : 0;
      // Yan yana iki düz düğme sayfası (özel panellerin taslağında telefon çizilmez): sadece bu penceredeki V'ye, sona eklenir
      ["tkIlk", "tkSonraki"].forEach(function (id) { if (!V.sayfalar.some(function (x) { return x.id === id; })) V.sayfalar.push({ id: id, ad: id, dugmeler: [] }); });
      dz.sayfaId = "tkIlk"; dzCiz();
      return { dugme: dg, ilk: "tkIlk", ikinci: "tkSonraki" };
    })()`);
    if (d.dugme !== 1) return "Paneller'de Başlat paneli düğmesi yok: " + JSON.stringify(d);
    const atanmis = await k.js(`cihazSayfaListesi(dzCihaz()).length`);
    if (atanmis) return true; // sayfa atanmış cihazda sıra cihazın listesinden; bu denemede atanmamış cihaz bekleniyor
    const s1 = await k.tikla(`$document.querySelector("#dzSahne .sahte-cubuk.tiklanir .p-ac-sag")`);
    if (s1 !== "tamam") return "Taslaktaki çubuğun sağ parçasına basılamadı: " + s1;
    await uyu(300);
    const s2 = await k.js(`dz.sayfaId`);
    if (s2 !== d.ikinci) return "Sağ parçaya basınca taslak sonraki sayfaya geçmedi: " + s2 + " (beklenen " + d.ikinci + ")";
    const s3 = await k.tikla(`$document.querySelector("#dzSahne .sahte-cubuk.tiklanir .p-ac-sol")`);
    if (s3 !== "tamam") return "Taslaktaki çubuğun sol parçasına basılamadı: " + s3;
    await uyu(300);
    const s4 = await k.js(`({ id: dz.sayfaId, canli: document.querySelectorAll(".sahte-cubuk:not(.tiklanir)").length, canliTik: [].slice.call(document.querySelectorAll(".sahte-cubuk:not(.tiklanir)")).every(function (x) { return getComputedStyle(x).pointerEvents === "none"; }) })`);
    if (s4.id !== d.ilk) return "Sol parçaya basınca taslak önceki sayfaya dönmedi: " + JSON.stringify(s4);
    if (!s4.canliTik) return "Canlı (salt okunur) çerçevenin çubuğu tıklanır oldu";
    return true;
  } },
  // E2-1 Klavye izni (iş kartı E2): Düzenleyici → Cihazlar'da "Klavye kullanabilsin" anahtarı sadece Normal cihazın satırında (Sahip ve
  // Kilitli satırında yok); basınca sunucuya sadece { cihazKlavye, id, acik } gider, pencere açılmaz, arayüz kilitlenmez. Liste sunucudan
  // gelmiş gibi verilir (gerçek telefonun rolü değişmesin); sonunda gerçek liste yeniden istenir.
  { ad: "E2-1 Düzenleyici → Cihazlar: klavye izni anahtarı sadece Normal cihazda", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var ws = null, g = WebSocket.prototype.send;
      WebSocket.prototype.send = function () { ws = this; return g.apply(this, arguments); };
      baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = g;
      if (!ws || typeof ws.onmessage !== "function") return { hata: "bağlantı yakalanamadı" };
      bolumAc("duzen", true); dzBolumAc("cihazlar"); await u(400);
      var z = new Date().toISOString(), liste = (baglanti.cihazListesi || []).concat([
        { id: "tkNormal", ad: "Tik Normal", rol: "normal", sonGorulme: z, bagli: false, klavye: false },
        { id: "tkKilitli", ad: "Tik Kilitli", rol: "kilitli", sonGorulme: z, bagli: false, klavye: false }]);
      ws.onmessage({ data: JSON.stringify({ tip: "cihazListesi", liste: liste, sertifika: baglanti.sertifikaBilgi }) });
      await u(400);
      var satir = function (ad) { return [].slice.call(document.querySelectorAll("#cihazlar .cihaz")).filter(function (x) { return x.textContent.indexOf(ad) >= 0; })[0]; };
      var say = function (ad) { var s = satir(ad); return s ? s.querySelectorAll("input.anahtar").length : -1; };
      window.__e2Giden = []; window.__e2Gonder = baglanti.gonder;
      baglanti.gonder = function (m) { if (m && m.tip === "cihazKlavye") window.__e2Giden.push(m); return window.__e2Gonder.apply(baglanti, arguments); };
      return { normal: say("Tik Normal"), kilitli: say("Tik Kilitli"), sahip: (baglanti.cihazListesi || []).filter(function (c) { return c.rol === "sahip"; }).map(function (c) { return say(c.ad); }) };
    })()`, 15000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    try {
      if (r.normal !== 1 || r.kilitli !== 0 || r.sahip.some((x) => x !== 0)) return "anahtar yanlış satırlarda: " + JSON.stringify(r);
      const t = await k.tikla(`$[].slice.call(document.querySelectorAll("#cihazlar .cihaz")).filter(function (x) { return x.textContent.indexOf("Tik Normal") >= 0; })[0].querySelector("input.anahtar").closest("label")`);
      if (t !== "tamam") return "anahtara basılamadı: " + t;
      await uyu(500);
      const s = await k.js(`({ giden: window.__e2Giden, katman: __tk.katmanlar().length })`);
      if (s.giden.length !== 1 || s.giden[0].id !== "tkNormal" || s.giden[0].acik !== true || Object.keys(s.giden[0]).sort().join() !== "acik,id,tip") return "giden istek yanlış: " + JSON.stringify(s.giden);
      if (s.katman) return "anahtara basınca pencere açıldı/kaldı";
      return true;
    } finally {
      await k.js(`(function () { if (window.__e2Gonder) baglanti.gonder = window.__e2Gonder; baglanti.gonder({ tip: "cihazListesi" }); return true; })()`);
    }
  } },
  // E2-2t Klavye izni telefonda: tam ekran dokunmatik yüzeyde tek klavye düğmesi (E3: panelde başka düğme yok) izin varken
  // var; izin kalkınca (sunucudan "rol" gelir) panel yerinde klavyesiz kurulur (yüzey kalır, pencere açılmaz), izin gelince geri gelir.
  { ad: "E2-2t Dokunmatik panel: klavye düğmesi izne göre", cihaz: "telefon", birKez: true, async calis(k) {
    const r = await k.js(`(async function () {
      var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
      var ws = null, g = WebSocket.prototype.send;
      WebSocket.prototype.send = function () { ws = this; return g.apply(this, arguments); };
      baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = g;
      if (!ws || typeof ws.onmessage !== "function") return { hata: "bağlantı yakalanamadı" };
      var s = V.sayfalar.filter(function (x) { return x.tur === "dokunmatik"; })[0], onceSayfa = aktifSayfa, ekledi = !s;
      if (!s) { s = { id: "tkDokunmatik", ad: "Dokunmatik", tur: "dokunmatik", simge: "dokunmatik", dugmeler: [] }; V.sayfalar.push(s); }
      bolumAc("deck", true); aktifSayfa = s.id; deckCiz(); await u(300);
      var bak = function () { var p = document.querySelector(".p-dokunmatik-panel"); return { panel: !!p, yuzey: !!(p && p.querySelector(".p-dp-yuzey")), klavye: !!(p && p.querySelector(".p-dp-klavye")),
        cubuk: p ? p.querySelectorAll("button").length : -1, girdiKapali: !!(p && p.querySelector(".p-dp-girdi").disabled), katman: __tk.katmanlar().length }; };
      // Rol bilgisinin KOPYASI: "rol" mesajı baglanti.kimlik'i yerinde değiştirir; nesnenin kendisi saklanırsa geri verirken de "normal"
      // okunur ve telefon tam turun geri kalanında Normal kalır (YK-1t, K-1t … Sahip araçlarını bulamaz)
      var k0 = { rol: baglanti.kimlik.rol, tanim: baglanti.kimlik.tanim, klavye: baglanti.kimlik.klavye }, ilk = bak();
      ws.onmessage({ data: JSON.stringify({ tip: "rol", rol: "normal", tanim: false, klavye: false }) }); await u(400);
      var kapali = bak();
      ws.onmessage({ data: JSON.stringify({ tip: "rol", rol: k0.rol, tanim: k0.tanim, klavye: true }) }); await u(400);
      var acik = bak(), sayfa = aktifSayfa === s.id;
      if (!k0.klavye) { ws.onmessage({ data: JSON.stringify({ tip: "rol", rol: k0.rol, tanim: k0.tanim, klavye: false }) }); await u(100); }
      // Başlangıç durumu geri: eklenen dokunmatik sayfa kalkar, Panel önceki sayfasında (sonraki senaryolar düğmeli sayfada başlar)
      if (ekledi) V.sayfalar = V.sayfalar.filter(function (x) { return x.id !== s.id; });
      aktifSayfa = V.sayfalar.some(function (x) { return x.id === onceSayfa; }) && onceSayfa !== s.id ? onceSayfa : V.sayfalar[0].id; deckCiz();
      return { ilk: ilk, kapali: kapali, acik: acik, sayfa: sayfa };
    })()`, 15000);
    if (!r || r.hata) return (r && r.hata) || "ölçülemedi";
    if (!r.ilk.panel || !r.ilk.klavye || r.ilk.cubuk !== 1) return "izin varken klavye düğmesi yok (ya da fazladan düğme var): " + JSON.stringify(r.ilk);
    if (!r.kapali.panel || !r.kapali.yuzey || r.kapali.klavye || r.kapali.cubuk !== 0 || !r.kapali.girdiKapali || r.kapali.katman) return "izin kalkınca panel klavyesiz kurulmadı: " + JSON.stringify(r.kapali);
    if (!r.acik.klavye || r.acik.cubuk !== 1 || r.acik.girdiKapali || !r.sayfa) return "izin gelince klavye geri gelmedi: " + JSON.stringify(r.acik);
    return true;
  } },
];

module.exports = { senaryolar };
