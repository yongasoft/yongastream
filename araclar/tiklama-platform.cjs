// İş kartı PB (1.–3. parça, 4a olay bildirimleri aşağıda PB-4a): Ayarlar → Platformlar; Sohbet bölümü (aşağıda PB-2); izleyici sayısı (PB-3) (platform hesapları; tiklama-senaryolar.cjs listesine ekler).
//   PB-1 bilgisayar: ayrı sekme var; Twitch bağlı değil (uygulama kimliği yoksa "Henüz hazır değil" ve düğmesiz); Bağlantılar sekmesinde
//        Twitch yok (karışmaz). Durumlar sunucu mesajıyla verilir: "Hesabı bağla" → giriş isteği; kod alanı + "Onay sayfasını aç" + Vazgeç →
//        vazgeç isteği; "Bağlı" + hesap adı → "Bağlantıyı kes" onay penceresi → çıkış isteği. İstekler sunucuya gitmez, sayılır.
//        "Onay sayfasını aç"a basılmaz (masaüstünde gerçek tarayıcıyı açardı); sadece görünür olduğu ölçülür.
//   PB-1t telefon: sekme var; bağlı durum ve hesap adı görünür; hiçbir düğme yok (giriş/çıkış sadece bilgisayarda).
// Tam akış (sahte Twitch'le giriş, sohbet, yenileme, yalıtım) saldiri-denemesi 32. bölümde.
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc } = require("./tiklama-yardimci.cjs");

// Sayfada: sunucu mesajı verme (bağlantı yakalanır), Twitch'in giriş isteklerini sayma (sunucuya gitmez), görünürlük
const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [], giden = [], asil = baglanti.gonder;
  baglanti.gonder = function (m) { if (m && /^baglanti(Giris|GirisVazgec|Cikis)$/.test(m.tip)) { giden.push(m.tip + ":" + m.id); return true; } return asil.apply(this, arguments); };
  var tw = function (giris, ek) { return Object.assign({ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], acik: false, durum: "kapali", hata: "", deneysel: false,
    denenmedi: true, deneme: false, sirAlanlari: [], sirVar: false, sirGerekli: false, hazir: true, giris: giris,
    sayac: { alinan: {}, reddedilen: {} } }, ek || {}); };
  var ver = async function (b) { window.__z5ws.onmessage({ data: JSON.stringify({ tip: "baglantilar", sifreleme: true, liste: [b] }) }); await u(300); };
  var kap = function () { return document.getElementById("platformlarIcerik"); };
  var dugmeler = function () { return [].filter.call(kap().querySelectorAll("button.dugme"), gor); };
  var dugme = function (yazi) { return dugmeler().filter(function (d) { return d.textContent.trim() === yazi; })[0] || null; };
  // Bilgisayarda Platformlar Yayın'ın altında (KD S4; Ayarlar'ın öbür sekmeleri Ayarlar'ın listesinde: KD S1), telefonda Ayarlar'ın şeridinde
  var sekme = function (yazi) { if (!document.body.classList.contains("uzak")) return MENU_BASLIKLARI.filter(function (m) { return m.id === "yayin"; })[0].alt().some(function (a) { return a.ad === yazi; }) || null;
    return [].filter.call(document.querySelectorAll(".ayar-sekme button"), function (b) { return gor(b) && b.textContent === yazi; })[0] || null; };
`;
// Bilgisayarda Sohbet sol menüde Yayın'ın altında (KD S1): platform bağlıyken satırı var
const MENUDE = `MENU_BASLIKLARI[0].alt().some(function (a) { return a.bolum === "sohbet"; })`;
// DT F1: çıkışta platformdaki izin bitirilemediyse uyarı satırın altında, bütünüyle okunur (kesilmeden) görünür
const UYARI = `await ver(tw({ durum: "yok", hesap: "", hata: T("sunucu.baglantilar.izinKaldi") }));
    var uy = [].filter.call(kap().querySelectorAll(".bilgi"), function (e) { return e.textContent === T("sunucu.baglantilar.izinKaldi"); })[0];
    if (!gor(uy)) hata.push("çıkış uyarısı görünmüyor");
    else if (uy.scrollWidth > uy.clientWidth + 1 || uy.scrollHeight > uy.clientHeight + 1) hata.push("çıkış uyarısı kesiliyor");`;
const BITIR = `baglanti.gonder = asil; baglanti.gonder({ tip: "baglantiIste" }); await u(400);`;

async function pb1(k) {
  // 1) Ayrı sekme; gerçek sunucunun durumu (kopya ortam: uygulama kimliği yok)
  const r1 = await k.js(`(async function () { ${HAZIRLA}
    ayarGrup = "platform"; bolumAc("ayar", true); await u(600);
    if (!sekme(T("h.genel.platformlar"))) hata.push("Platformlar sekmesi yok");
    if (!gor(kap())) hata.push("Platform hesapları kartı görünmüyor");
    var gercek = BG && BG.liste.filter(function (b) { return b.id === "twitch"; })[0];
    if (!gercek || gercek.giris.durum === "bagli") hata.push("kopya ortamda Twitch satırı yok ya da bağlı: " + JSON.stringify(gercek && { hazir: gercek.hazir, giris: gercek.giris }));
    var t = kap().textContent;
    if (t.indexOf("Twitch") < 0) hata.push("Twitch satırı yok: " + t.slice(0, 120));
    // uygulama kaydı yokken "Henüz hazır değil" ve düğmesiz
    if (gercek && !gercek.hazir && (t.indexOf(T("a.baglantilar.hazirDegil")) < 0 || dugmeler().length)) hata.push("hazır değilken 'Henüz hazır değil' yok ya da düğme var");
    // "Yakında" (kart YD F; parçanın kendi bilgisi): rozet var; "henüz hazır değil", düğme, şart cümlesi, hata yok
    var yk = { id: "ornek", ad: "Ornek", simge: "canli", platformlar: [], olaylar: ["sohbet"], acik: false, durum: "kapali", hata: "", denenmedi: true, sirAlanlari: [], sirVar: false, hazir: false, yakinda: true,
      giris: { durum: "yok", hesap: "", hata: "", sartlar: { hizmet: "https://example.com/a", gizlilik: { ad: "Ornek", adres: "https://example.com/b" } } }, sayac: { alinan: {}, reddedilen: {} } };
    await ver(yk);
    var yt = kap().textContent;
    if (yt.indexOf(T("a.baglantilar.yakinda")) < 0 || yt.indexOf(T("a.baglantilar.hazirDegil")) >= 0 || yt.indexOf(T("a.baglantilar.denenmedi")) >= 0 || dugmeler().length || yt.indexOf(T("a.baglantilar.sartKabul", { ad: "Ornek" })) >= 0) hata.push("'Yakında' yok ya da yanında düğme/şart/başka rozet var: " + yt.slice(0, 160));
    yk.yakinda = false; await ver(yk);
    if (kap().textContent.indexOf(T("a.baglantilar.hazirDegil")) < 0 || kap().textContent.indexOf(T("a.baglantilar.yakinda")) >= 0) hata.push("'yakinda' demeyen hazır olmayan platformda 'Henüz hazır değil' yok");
    ayarGrup = "baglanti"; bolumAc("ayar", true); await u(500);
    var bg = document.getElementById("baglantilarIcerik");
    if (!bg || bg.textContent.indexOf("Twitch") >= 0) hata.push("Bağlantılar sekmesinde Twitch de görünüyor (ayar yerleri karışık)");
    ayarGrup = "platform"; bolumAc("ayar", true); await u(400);
    ${UYARI}
    // 2) Bağlı değil → "Hesabı bağla"
    await ver(tw({ durum: "yok", hesap: "", hata: "" }));
    window.__plGiden = giden; window.__plAsil = asil;
    return { hata: hata, bagla: !!dugme(T("a.baglantilar.hesabiBagla")), rozet: kap().textContent.indexOf(T("a.baglantilar.bagliDegil")) >= 0 }; })()`, 20000);
  if (!r1) return "ölçülemedi";
  if (r1.hata.length) { await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }; var asil = window.__plAsil; if (asil) { ${BITIR} } return true; })()`); return r1.hata.join(" | "); }
  if (!r1.bagla || !r1.rozet) return "bağlı değilken 'Hesabı bağla' ya da 'Bağlı değil' yok";
  const neden = [];
  const tikla = async (yazi) => k.tikla(`$[].filter.call(document.querySelectorAll("#platformlarIcerik button.dugme"), function (d) { return d.getClientRects().length && d.textContent.trim() === T(${JSON.stringify(yazi)}); })[0]`);
  if ((await tikla("a.baglantilar.hesabiBagla")) !== "tamam") neden.push("'Hesabı bağla'ya basılamadı");
  await uyu(300);
  // 3) Kod bekleniyor: kod alanı + onay sayfası + Vazgeç
  const r2 = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var gor = function (e) { return !!e && e.getClientRects().length > 0; }, kap = document.getElementById("platformlarIcerik"), hata = [];
    window.__z5ws.onmessage({ data: JSON.stringify({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], acik: false, durum: "kapali", hata: "",
      denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bekliyor", hesap: "", hata: "", kod: "ABCD1234", adres: "https://www.twitch.tv/activate?device-code=ABCD1234" }, sayac: { alinan: {}, reddedilen: {} } }] }) });
    await u(300);
    var girdi = [].filter.call(kap.querySelectorAll("input"), gor)[0];
    if (!girdi || girdi.value !== "ABCD1234" || !girdi.readOnly) hata.push("kod alanı yok ya da düzenlenebilir: " + (girdi ? girdi.value + "/" + girdi.readOnly : "yok"));
    var yazilar = [].filter.call(kap.querySelectorAll("button.dugme"), gor).map(function (d) { return d.textContent.trim(); });
    if (yazilar.indexOf(T("a.baglantilar.onaySayfasi")) < 0 || yazilar.indexOf(T("a.ayarMenusu.vazgec")) < 0) hata.push("onay sayfası ya da Vazgeç yok: " + yazilar.join(","));
    if (kap.textContent.indexOf(T("a.baglantilar.kodBekleniyor")) < 0) hata.push("'Onay bekleniyor' rozeti yok");
    return { hata: hata }; })()`, 10000);
  if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "kod durumu ölçülemedi");
  // İsteğe bağlı görüntü (göze bakmak için): TIKLAMA_RESIM=<klasör> → kod ekranı koyu ve açık temada
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "acik"]) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); return true; })()`); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb1-kod-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  if ((await tikla("a.ayarMenusu.vazgec")) !== "tamam") neden.push("Vazgeç'e basılamadı");
  await uyu(300);
  // 4) Bağlı: hesap adı + "Bağlantıyı kes" → onay penceresi → çıkış isteği
  const r3 = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    var kap = document.getElementById("platformlarIcerik"), hata = [];
    window.__z5ws.onmessage({ data: JSON.stringify({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], acik: true, durum: "bagli", hata: "",
      denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] }) });
    await u(300);
    var t = kap.textContent;
    if (t.indexOf(T("a.baglantilar.hesapAdi", { hesap: "denemekanal" })) < 0 || t.indexOf(T("a.baglantilar.durum.bagli")) < 0) hata.push("bağlı durumda hesap adı ya da 'Bağlı' yok: " + t.slice(0, 140));
    if (kap.querySelector("input")) hata.push("bağlıyken kod alanı kaldı");
    return { hata: hata }; })()`, 10000);
  if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "bağlı durumu ölçülemedi");
  if ((await tikla("a.baglantilar.baglantiyiKes")) !== "tamam") neden.push("'Bağlantıyı kes'e basılamadı");
  await uyu(300);
  const perde = await k.js(`[].filter.call(document.querySelectorAll(".onay-perde"), function (e) { return e.getClientRects().length > 0; }).length`);
  if (perde !== 1) neden.push("'Bağlantıyı kes' onay penceresi açılmadı");
  else if ((await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme")).filter(function (d) { return d.getClientRects().length && d.textContent.trim() === T("a.baglantilar.baglantiyiKes"); }).pop()`)) !== "tamam") neden.push("onay penceresinde 'Bağlantıyı kes'e basılamadı");
  await uyu(300);
  const giden = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }; var asil = window.__plAsil, g = window.__plGiden.slice(); ${BITIR} return g; })()`, 10000);
  const bek = ["baglantiGiris:twitch", "baglantiGirisVazgec:twitch", "baglantiCikis:twitch"];
  if (JSON.stringify(giden) !== JSON.stringify(bek)) neden.push("giden istekler beklenenden farklı: " + JSON.stringify(giden));
  return neden.length ? neden.join(" | ") : true;
}

async function pb1t(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    ayarGrup = "platform"; bolumAc("ayar", true); await u(600);
    if (!sekme(T("h.genel.platformlar"))) hata.push("telefonda Platformlar sekmesi yok");
    await ver(tw({ durum: "bagli", hesap: "denemekanal", hata: "" }, { acik: true, durum: "bagli" }));
    var t = kap().textContent;
    if (t.indexOf(T("a.baglantilar.hesapAdi", { hesap: "denemekanal" })) < 0 || t.indexOf(T("a.baglantilar.durum.bagli")) < 0) hata.push("telefonda bağlı durum ya da hesap adı yok");
    if (dugmeler().length) hata.push("telefonda düğme var: " + dugmeler().map(function (d) { return d.textContent; }).join(","));
    await ver(tw({ durum: "yok", hesap: "", hata: "" }));
    if (dugmeler().length) hata.push("telefonda 'Hesabı bağla' görünüyor");
    ${UYARI}
    if (giden.length) hata.push("telefondan giriş isteği gitti");
    ${BITIR}
    return { hata: hata }; })()`, 20000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

// ---------------------------------------------------------------- PB-2: Sohbet bölümü
// PB-2 bilgisayar: hiçbir sohbet veren platform bağlı değilken Sohbet menüde yok ve açılmaz. Deneme kaynağı (kopya ortamda, sohbet verir)
//   gerçek sunucudan açılınca menüde çıkar; basınca bölüm açılır, deneme kaynağının mesajları sunucudan gelir (yön çeviren karakter
//   süzülmüş, rol rozeti yazılı). Yazı kutusu yok. HTML'li mesaj ve ad yazı olarak görünür (etiket, resim yok). Yeni satırda en altta
//   kalır; yukarı kaydırınca durur, "Yeni mesajlar" düğmesi sayıyla çıkar, basınca en alta iner. Baskın ve ödül ayrı görünüşlü.
//   Yoğun sohbet: 30 × 100 satır art arda; ekranda en çok 100 satır, her toplu ekleme ölçülür. Deneme kaynağı kapanınca bölüm kaybolur.
// PB-2t telefon: platform yokken Panel merkezinde Sohbet yok; platform bağlı (sunucu mesajı verilir) olunca merkezde çıkar, basınca
//   açılır, satırlar görünür, yazı kutusu yok; "Bu cihaz ne göstersin"de Sohbet seçilebilir bölüm.
const SOHBET_HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [], ver = function (m) { window.__z5ws.onmessage({ data: JSON.stringify(m) }); };
  var bolum = function () { return document.getElementById("bolum-sohbet"); };
  var liste = function () { return bolum().querySelector(".p-akis-liste"); };
  var satirlar = function () { var l = liste(); return l ? l.querySelectorAll(".p-akis-satir") : []; };
  // numara çağrılar arasında sürer (ekran aynı numarayı tekrar sayıp atar)
  var satir = function (ek) { window.__shNo = Math.max(window.__shNo || 0, SH.son, 1000000) + 1; return Object.assign({ no: window.__shNo, tur: "sohbet", kaynak: "deneme", platform: "deneme", kullanici: "izleyici", metin: "mesaj " + window.__shNo, roller: [], zaman: Date.now() }, ek || {}); };
  var yaziKutusu = function () { return [].filter.call(bolum().querySelectorAll("input, textarea, [contenteditable]"), gor).length; };
`;

async function pb2(k) {
  // 1) Platform yokken bölüm yok; deneme kaynağı gerçek sunucudan açılır
  const r1 = await k.js(`(async function () { ${SOHBET_HAZIRLA}
    var d = document.querySelector('nav.menu button[data-bolum="sohbet"]');
    if (!d) hata.push("menüde Sohbet düğmesi hiç yok");
    else if (${MENUDE}) hata.push("platform bağlı değilken menüde Sohbet görünüyor");
    if (bolumGorunur("sohbet")) hata.push("platform yokken bölüm görünür sayılıyor");
    bolumAc("sohbet"); await u(200); if (aktifBolum === "sohbet") hata.push("platform yokken Sohbet açıldı");
    baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: true });
    for (var i = 0; i < 30 && !${MENUDE}; i++) await u(200);
    if (!${MENUDE}) hata.push("deneme kaynağı açılınca menüde Sohbet çıkmadı");
    return { hata: hata }; })()`, 20000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
  const neden = [];
  { const m = await menudenAc(k, "yayin", "sohbet"); if (m !== true) return m; }
  await uyu(1200);
  // 2) Sunucudan gelen satırlar; yazı kutusu yok; HTML yazı olarak; rozet; baskın/ödül
  const r2 = await k.js(`(async function () { ${SOHBET_HAZIRLA}
    if (aktifBolum !== "sohbet" || !gor(bolum())) hata.push("Sohbet bölümü açılmadı");
    if (bolum().querySelector(".bolum-hata")) hata.push("bölüm hata verdi");
    var t = liste() ? liste().textContent : "";
    if (satirlar().length < 2 || t.indexOf("merhaba") < 0) hata.push("deneme kaynağının mesajları sunucudan gelmedi: " + satirlar().length);
    if (t.indexOf("Denemeizleyici") < 0 || t.indexOf(String.fromCharCode(0x202e)) >= 0) hata.push("yön çeviren karakter süzülmemiş ya da ad yok");
    if (t.indexOf(T("a.sohbet.rol.abone")) < 0 || t.indexOf(T("a.sohbet.rol.moderator")) < 0) hata.push("rol rozeti (Abone/Moderatör) yazı olarak yok");
    if (satirlar().length > 100) hata.push("100'den fazla satır: " + satirlar().length);
    if (yaziKutusu()) hata.push("Sohbet bölümünde yazı kutusu var");
    window.__xss = 0;
    ver({ tip: "sohbet", yeni: [satir({ kullanici: "<b>kalin</b>", metin: "<img src=x onerror=window.__xss=1><script>window.__xss=2</script>", roller: ["yayinci"] })] });
    await u(300);
    var son = satirlar()[satirlar().length - 1];
    if (!son || son.textContent.indexOf("<img src=x") < 0 || son.textContent.indexOf("<b>kalin</b>") < 0) hata.push("HTML'li mesaj yazı olarak görünmedi");
    if (bolum().querySelector(".p-akis-liste img, .p-akis-liste script, .p-akis-ad b") || window.__xss) hata.push("mesajdaki etiket ekrana HTML olarak girdi");
    if (son && son.textContent.indexOf(T("a.sohbet.rol.yayinci")) < 0) hata.push("Yayıncı rozeti yok");
    ver({ tip: "sohbet", yeni: [satir({ tur: "baskin", kullanici: "Baskinci", metin: undefined, adet: 42 }), satir({ tur: "odul", kullanici: "Odulcu", baslik: "Su iç", metin: "bir türkü" })] });
    await u(300);
    var olay = [].map.call(liste().querySelectorAll(".p-akis-satir.olay"), function (e) { return e.textContent; }).join(" | ");
    if (olay.indexOf(T("a.sohbet.baskin", { adet: (42).toLocaleString(document.documentElement.lang || "tr") })) < 0 || olay.indexOf(T("a.sohbet.odul", { baslik: "Su iç" })) < 0) hata.push("baskın/ödül ayrı satır değil: " + olay.slice(0, 120));
    // 3) Kendiliğinden kayma, yukarıda durma, "Yeni mesajlar" düğmesi
    var l = liste(), altta = function () { return l.scrollHeight - l.scrollTop - l.clientHeight <= 2; };
    ver({ tip: "sohbet", yeni: [1, 2, 3, 4, 5, 6, 7, 8].map(function () { return satir(); }) }); await u(300);
    if (!altta()) hata.push("yeni satırda en alta kaymadı");
    l.scrollTop = 0; l.dispatchEvent(new Event("scroll")); await u(150);
    ver({ tip: "sohbet", yeni: [satir(), satir(), satir()] }); await u(300);
    var yeni = bolum().querySelector(".p-akis-yeni");
    if (l.scrollTop > 2) hata.push("yukarıdayken kaydı: " + l.scrollTop);
    if (!gor(yeni)) hata.push("yukarıdayken 'Yeni mesajlar' düğmesi çıkmadı");
    else if ((yeni.querySelector(".p-dugme-sayi") || {}).textContent !== "3") hata.push("düğmedeki sayı 3 değil: " + (yeni.querySelector(".p-dugme-sayi") || {}).textContent);
    return { hata: hata }; })()`, 20000);
  if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "ekran ölçülemedi");
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "acik"]) { // göze bakmak için: TIKLAMA_RESIM=<klasör>
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); return true; })()`); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb2-sohbet-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  if ((await k.tikla(`$document.querySelector("#bolum-sohbet .p-akis-yeni")`)) !== "tamam") neden.push("'Yeni mesajlar'a basılamadı");
  await uyu(400);
  // 4) En alta indi; yoğun sohbet ölçümü; deneme kaynağı kapanınca bölüm kaybolur
  const r3 = await k.js(`(async function () { ${SOHBET_HAZIRLA}
    var l = liste();
    if (l.scrollHeight - l.scrollTop - l.clientHeight > 2) hata.push("'Yeni mesajlar'a basınca en alta inmedi");
    if (gor(bolum().querySelector(".p-akis-yeni"))) hata.push("en altta 'Yeni mesajlar' düğmesi kaldı");
    var sureler = [];
    for (var i = 0; i < 30; i++) { var yigin = []; for (var j = 0; j < 100; j++) yigin.push(satir()); var t0 = performance.now(); ver({ tip: "sohbet", yeni: yigin }); sureler.push(performance.now() - t0); }
    await u(300);
    sureler.sort(function (a, b) { return a - b; });
    var olcum = { satir: satirlar().length, ortanca: Math.round(sureler[15]), enCok: Math.round(sureler[29]) };
    if (olcum.satir > 100) hata.push("yoğun sohbette ekranda 100'den fazla satır: " + olcum.satir);
    if (olcum.ortanca > 100) hata.push("100 satırlık ekleme yavaş (ortanca " + olcum.ortanca + " ms)");
    if (SH.satirlar.length !== 100) hata.push("yoğun sohbet ekrana ulaşmadı (bellekte " + SH.satirlar.length + " satır)");
    baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: false });
    var d = document.querySelector('nav.menu button[data-bolum="sohbet"]');
    for (var k2 = 0; k2 < 30 && ${MENUDE}; k2++) await u(200);
    if (${MENUDE}) hata.push("deneme kaynağı kapanınca menüde Sohbet kaldı");
    if (aktifBolum === "sohbet") hata.push("platform kalmayınca Sohbet bölümü açık kaldı");
    return { hata: hata, olcum: olcum }; })()`, 30000);
  if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "yoğun sohbet ölçülemedi");
  else if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb2-olcum.json`, JSON.stringify(r3.olcum));
  return neden.length ? neden.join(" | ") : true;
}

async function pb2t(k) {
  const r1 = await k.js(`(async function () { ${SOHBET_HAZIRLA}
    if (sohbetVar()) hata.push("telefonda platform bağlı görünüyor (deneme kaynağı açık kalmış olabilir)");
    panelMerkeziAc(); await u(500);
    var sat = function () { return [].filter.call(document.querySelectorAll(".panel-merkezi .p-satir"), function (e) { return gor(e) && e.textContent.trim() === T("h.genel.sohbet"); })[0] || null; };
    if (sat()) hata.push("platform yokken Panel merkezinde Sohbet var");
    merkezKapat(); await u(300);
    // Platform bağlandı (sunucu mesajı): hesapla giriş yapan, sohbet veren parça
    ver({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "",
      denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] });
    await u(300);
    if (GORUNUM_BOLUMLERI.indexOf("sohbet") < 0) hata.push("'Bu cihaz ne göstersin' listesinde Sohbet yok");
    panelMerkeziAc(); await u(500);
    if (!sat()) hata.push("platform bağlıyken Panel merkezinde Sohbet yok");
    return { hata: hata }; })()`, 20000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
  const neden = [];
  if ((await k.tikla(`$[].filter.call(document.querySelectorAll(".panel-merkezi .p-satir"), function (e) { return e.getClientRects().length && e.textContent.trim() === T("h.genel.sohbet"); })[0]`)) !== "tamam") neden.push("merkezdeki Sohbet'e basılamadı");
  await uyu(800);
  if (process.env.TIKLAMA_RESIM) await k.js(`(async function () { ${SOHBET_HAZIRLA} ver({ tip: "sohbet", yeni: [satir({ kaynak: "twitch", kullanici: "Yayinci", metin: "hoş geldiniz", roller: ["yayinci"] }), satir({ kaynak: "twitch", tur: "baskin", kullanici: "Komsu", metin: undefined, adet: 25 }), satir({ kaynak: "twitch", kullanici: "Uzun", metin: "uzun bir mesaj ".repeat(12), roller: ["moderator", "abone"] })] }); await u(300); return true; })()`);
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "acik"]) { // göze bakmak için: TIKLAMA_RESIM=<klasör>
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); return true; })()`); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb2t-sohbet-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  const r2 = await k.js(`(async function () { ${SOHBET_HAZIRLA}
    if (aktifBolum !== "sohbet" || !gor(bolum())) hata.push("telefonda Sohbet açılmadı");
    ver({ tip: "sohbet", yeni: [satir({ kaynak: "twitch", platform: "twitch", kullanici: "TelIzleyici", metin: "telefondan merhaba", roller: ["vip"] })] });
    await u(300);
    var t = liste() ? liste().textContent : "";
    if (t.indexOf("telefondan merhaba") < 0 || t.indexOf(T("a.sohbet.rol.vip")) < 0) hata.push("telefonda satır ya da VIP rozeti görünmedi");
    if (yaziKutusu()) hata.push("telefonda yazı kutusu var");
    var l = liste(); if (l && l.scrollWidth > l.clientWidth + 1) hata.push("akış yatay taşıyor");
    // Sunucunun gerçek durumuna dön: platform yok → bölüm kapanır
    baglanti.gonder({ tip: "baglantiIste" }); await u(600);
    if (aktifBolum === "sohbet") hata.push("platform kalmayınca telefonda Sohbet açık kaldı");
    return { hata: hata }; })()`, 20000);
  if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "ölçülemedi");
  return neden.length ? neden.join(" | ") : true;
}

// ---------------------------------------------------------------- PB-3: İzleyici sayısı
// PB-3 bilgisayar: deneme kaynağı (kopya ortamda, sabit 7 izleyici verir) gerçek sunucudan açılır; Sohbet açılınca üstteki şeritte 7
//   sunucudan gelir (tek platform: toplam yok); görev çubuğu widget'ı "İzleyici" kısa göstergede ve kartta sayıyı verir. İki platform
//   (sunucu mesajı) → şeritte iki rozet + "Toplam"; yayın kapalı → şerit gizli, gösterge yok, kart "Yayında değil" (sıfır yazılmaz);
//   alınamadı → kart "Sayı alınamadı"; veri yok → widget yok. Şerit yatay taşmaz. Deneme kaynağı kapanınca sayı kalkar.
// PB-3t telefon: platform bağlı + sayı (sunucu mesajı) → Panel merkezinden açılan Sohbet'in üstünde sayı; taşma yok.
const IZ_HAZIRLA = SOHBET_HAZIRLA + `
  var serit = function () { return bolum().querySelector(".p-sayi-seridi"); };
  var iz = function (veri) { ver({ tip: "widget", id: "izleyici", veri: veri, zaman: Date.now() }); };
  var izW = function () { return WIDGETLAR.filter(function (w) { return w.id === "izleyici"; })[0]; };
  var kisaVar = function () { return gorevCubuguDurumu().gostergeler.some(function (g) { return g.simge === "goz"; }); };
  var tasiyor = function (e) { return !!e && e.scrollWidth > e.clientWidth + 1; };
`;
async function pb3(k) {
  const r1 = await k.js(`(async function () { ${IZ_HAZIRLA}
    if (!izW()) hata.push("görev çubuğunda 'İzleyici' widget'ı kayıtlı değil");
    baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: true });
    var d = document.querySelector('nav.menu button[data-bolum="sohbet"]');
    for (var i = 0; i < 30 && !${MENUDE}; i++) await u(200);
    if (!${MENUDE}) hata.push("deneme kaynağı açılınca menüde Sohbet çıkmadı");
    return { hata: hata }; })()`, 20000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
  const neden = [];
  { const m = await menudenAc(k, "yayin", "sohbet"); if (m !== true) return m; }
  const r2 = await k.js(`(async function () { ${IZ_HAZIRLA}
    for (var i = 0; i < 40 && !(serit() && gor(serit())); i++) await u(200);
    var s = serit();
    if (!s || !gor(s)) hata.push("sunucudan gelen sayıyla şerit görünmedi");
    else {
      if (s.textContent.indexOf("7") < 0) hata.push("şeritte deneme kaynağının 7'si yok: " + s.textContent);
      if (s.querySelector(".rozet.canli")) hata.push("tek platformda toplam gösterildi");
      if (!s.querySelector(".rozet.program svg")) hata.push("sayının yanında platform simgesi yok");
    }
    if (!kisaVar()) hata.push("görev çubuğunda izleyici göstergesi yok");
    // Bundan sonra veri bu sayfadan verilir: cihazın kendi istekleri (sunucunun gerçek cevabı araya girmesin) durdurulur, sonda geri açılır
    if (!window.__izAsil) { window.__izAsil = baglanti.gonder; baglanti.gonder = function (m) { return m && m.tip === "widgetIste" ? true : window.__izAsil.apply(this, arguments); }; }
    await u(1500);
    // İki platform: toplam
    iz({ liste: [{ kaynak: "deneme", durum: "canli", sayi: 1234 }, { kaynak: "twitch", durum: "canli", sayi: 7 }], toplam: 1241 }); await u(200);
    var tt = serit().textContent, top = serit().querySelector(".rozet.canli");
    if (serit().querySelectorAll(".rozet.program").length !== 2 || !top || top.textContent.indexOf(T("a.izleyici.toplam")) < 0 || top.textContent.indexOf(Parca.sayiBicim(1241)) < 0) hata.push("iki platformda iki rozet + toplam yok: " + tt);
    var kart = izW().kart(izleyiciVeri());
    if (!kart || kart.ana !== Parca.sayiBicim(1241)) hata.push("widget kartında toplam yok");
    if (tasiyor(serit()) || tasiyor(bolum())) hata.push("şerit yatay taşıyor");
    return { hata: hata }; })()`, 20000);
  if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "ölçülemedi");
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "acik"]) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); return true; })()`); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb3-izleyici-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  const r3 = await k.js(`(async function () { ${IZ_HAZIRLA}
    iz({ liste: [{ kaynak: "deneme", durum: "kapali" }] }); await u(200);
    if (gor(serit())) hata.push("yayın kapalıyken şerit görünüyor");
    if (kisaVar()) hata.push("yayın kapalıyken görev çubuğunda gösterge var");
    var k1 = izW().kart(izleyiciVeri());
    if (!k1 || k1.ana !== T("a.izleyici.yayindaDegil") || /\\d/.test(k1.ana)) hata.push("yayın kapalıyken kart 'Yayında değil' değil: " + (k1 && k1.ana));
    iz({ liste: [{ kaynak: "deneme", durum: "bilinmiyor" }] }); await u(200);
    var k2 = izW().kart(izleyiciVeri());
    if (gor(serit()) || !k2 || k2.ana !== T("a.izleyici.alinamadi")) hata.push("sayı alınamayınca şerit/kart yanlış");
    iz(null); await u(200);
    if (izW().kart(izleyiciVeri()) !== null) hata.push("platform yokken widget kartı çıktı");
    if (window.__izAsil) { baglanti.gonder = window.__izAsil; window.__izAsil = null; }
    baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: false });
    var d = document.querySelector('nav.menu button[data-bolum="sohbet"]');
    for (var i = 0; i < 30 && ${MENUDE}; i++) await u(200);
    if (${MENUDE}) hata.push("deneme kaynağı kapanınca menüde Sohbet kaldı");
    return { hata: hata }; })()`, 20000);
  if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "ölçülemedi");
  return neden.length ? neden.join(" | ") : true;
}

async function pb3t(k) {
  const r1 = await k.js(`(async function () { ${IZ_HAZIRLA}
    ver({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"], izleyici: true, acik: true, durum: "bagli", hata: "",
      denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] });
    await u(300); panelMerkeziAc(); await u(500);
    return { hata: hata }; })()`, 20000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
  const neden = [];
  if ((await k.tikla(`$[].filter.call(document.querySelectorAll(".panel-merkezi .p-satir"), function (e) { return e.getClientRects().length && e.textContent.trim() === T("h.genel.sohbet"); })[0]`)) !== "tamam") return "merkezdeki Sohbet'e basılamadı";
  await uyu(1200); // açılışta sunucu gerçek durumu (platform yok) gönderir; sayı ondan sonra verilir
  await k.js(`(async function () { ${IZ_HAZIRLA} iz({ liste: [{ kaynak: "twitch", durum: "canli", sayi: 98765 }], toplam: 98765 }); await u(300); return true; })()`);
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "acik"]) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); return true; })()`); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb3t-izleyici-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  const r2 = await k.js(`(async function () { ${IZ_HAZIRLA}
    if (aktifBolum !== "sohbet") hata.push("telefonda Sohbet açılmadı");
    var s = serit();
    if (!s || !gor(s) || s.textContent.indexOf(Parca.sayiBicim(98765)) < 0) hata.push("telefonda şeritte sayı yok: " + (s ? s.textContent : "şerit yok"));
    if (tasiyor(s) || tasiyor(bolum())) hata.push("telefonda şerit yatay taşıyor");
    baglanti.gonder({ tip: "baglantiIste" }); await u(600);
    return { hata: hata }; })()`, 20000);
  if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "ölçülemedi");
  return neden.length ? neden.join(" | ") : true;
}

// ---------------------------------------------------------------- PB-4a: Platform olayları ve kısa bildirim
// PB-4a bilgisayar: Ayarlar → Platformlar → Olay bildirimleri kartında dört anahtar (bilgisayar yazabilir); "Takip" anahtarına basılır →
//   gerçek sunucu kaydeder, durum geri gelir; geri açılır. Eski girişli Twitch (sunucu mesajı, izinEksik) → "Yeniden bağlan" rozeti +
//   "Yeniden bağla" düğmesi → giriş isteği (sunucuya gitmez, sayılır). Sohbet bölümü açık DEĞİLKEN "bildir"li satır → kısa bildirim
//   (ad · olay); "bildir"siz satır → bildirim yok. Yağmur: 50 satır 20 ms arayla → en çok 2 bildirim, sonuncusu toplu; her ekleme ölçülür.
//   Sohbet açılınca olaylar ayrı görünüşlü satır (takip, yeniden abone, gizli destekçinin hediyesi, bit).
// PB-4at telefon: kartta Normal rolde anahtar yok (durum rozeti), Sahip'te dört anahtar; "Yeniden bağla" yok; bildirim telefonda da
//   çıkar ve ekrana sığar. (Sunucu tarafı, iki cihaza aynı anda ve anahtar kapalıyken işaretsiz satır: saldiri-denemesi 35.)
const OB_HAZIRLA = SOHBET_HAZIRLA + `
  var oSatir = function (ek) { return satir(Object.assign({ kaynak: "twitch", platform: "twitch", metin: undefined, bildir: true }, ek)); };
  if (!window.__obSay) { window.__obSay = []; Parca.bildirimDinle(function (m) { window.__obSay.push(m); }); }
  var toastYazi = function () { var t = document.getElementById("toast"); return t && t.classList.contains("acik") ? t.textContent : ""; };
  var twBagli = function (ek) { ver({ tip: "baglantilar", sifreleme: true, liste: [{ id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet", "takip", "abone", "hediyeAbone", "bagis"], acik: true, durum: "bagli", hata: "",
    denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: Object.assign({ durum: "bagli", hesap: "denemekanal", hata: "", izinEksik: false }, ek || {}), sayac: { alinan: {}, reddedilen: {} } }] }); };
  var obKap = function () { return document.getElementById("olayBildirimIcerik"); };
  var anahtarlar = function () { return [].filter.call(obKap().querySelectorAll("input.anahtar"), gor); };
`;

async function pb4a(k) {
  const r1 = await k.js(`(async function () { ${OB_HAZIRLA}
    ayarGrup = "platform"; bolumAc("ayar", true); await u(600);
    if (!gor(obKap())) hata.push("Olay bildirimleri kartı görünmüyor");
    for (var i = 0; i < 20 && !(OB.ayar && anahtarlar().length); i++) await u(150);
    if (anahtarlar().length !== 5) hata.push("bilgisayarda 5 anahtar yok (4b: baskın): " + anahtarlar().length);
    if (OB.ayar && !anahtarlar().every(function (a) { return a.checked; })) hata.push("varsayılan hepsi açık değil: " + JSON.stringify(OB.ayar));
    var ilk = anahtarlar()[0], et = ilk ? ilk.getAttribute("aria-label") : "";
    if (et !== T("a.olayBildirim.tur.takip")) hata.push("ilk anahtar Takip değil: " + et);
    return { hata: hata }; })()`, 20000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";
  const neden = [];
  // Anahtar gerçek sunucuya gider, durum geri gelir; sonra geri açılır
  const anahtar = `$[].filter.call(document.querySelectorAll("#olayBildirimIcerik input.anahtar"), function (a) { return a.getClientRects().length; })[0]`;
  if ((await k.tikla(anahtar)) !== "tamam") neden.push("'Takip' anahtarına basılamadı");
  const r2 = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    for (var i = 0; i < 20 && !(OB.ayar && OB.ayar.takip === false); i++) await u(150);
    return { kapandi: !!OB.ayar && OB.ayar.takip === false, digerAcik: !!OB.ayar && OB.ayar.abone === true }; })()`);
  if (!r2 || !r2.kapandi || !r2.digerAcik) neden.push("anahtar sunucuya gidip 'Takip kapalı' olarak dönmedi: " + JSON.stringify(r2));
  if ((await k.tikla(anahtar)) !== "tamam") neden.push("'Takip' anahtarı geri açılamadı");
  await uyu(600);
  // Eski giriş: Yeniden bağlan rozeti + Yeniden bağla düğmesi; Sohbet kapalıyken bildirim; yağmur
  const r3 = await k.js(`(async function () { ${OB_HAZIRLA}
    if (!OB.ayar || OB.ayar.takip !== true) hata.push("Takip geri açılmadı");
    var giden = [], asil = baglanti.gonder;
    baglanti.gonder = function (m) { if (m && m.tip === "baglantiGiris") { giden.push(m.id); return true; } return asil.apply(this, arguments); };
    twBagli({ izinEksik: true }); await u(300);
    var pk = document.getElementById("platformlarIcerik"), t = pk.textContent;
    if (t.indexOf(T("a.baglantilar.yenidenBaglan")) < 0 || t.indexOf(T("a.baglantilar.izinEksik")) < 0) hata.push("eski girişte 'Yeniden bağlan' rozeti ya da sözü yok: " + t.slice(0, 120));
    var yb = [].filter.call(pk.querySelectorAll("button.dugme"), function (d) { return gor(d) && d.textContent.trim() === T("a.baglantilar.yenidenBagla"); })[0];
    if (!yb) hata.push("'Yeniden bağla' düğmesi yok"); else { yb.click(); await u(100); }
    if (giden.join() !== "twitch") hata.push("'Yeniden bağla' giriş isteği göndermedi: " + giden.join());
    twBagli(); await u(300);
    // S6 (4b): anahtarın altında bağlı platformda olayın adı
    if (obKap().textContent.indexOf("Twitch: " + T("a.olayKarsilik.twitch.abone")) < 0 || obKap().textContent.indexOf("Twitch: " + T("a.olayKarsilik.twitch.bagis")) < 0) hata.push("S6 karşılık satırı yok: " + obKap().textContent.slice(0, 160));
    if ([].some.call(pk.querySelectorAll("button.dugme"), function (d) { return gor(d) && d.textContent.trim() === T("a.baglantilar.yenidenBagla"); })) hata.push("izin tamamken 'Yeniden bağla' kaldı");
    baglanti.gonder = asil;
    // Sohbet bölümü açık değil: bildirim yine çıkar
    if (aktifBolum === "sohbet") hata.push("deneme için Sohbet kapalı olmalıydı");
    var b0 = window.__obSay.length;
    ver({ tip: "sohbet", yeni: [oSatir({ tur: "takip", kullanici: "Takipci" })] }); await u(700);
    var beklenen = T("a.olayBildirim.tek", { ad: "Takipci", olay: T("a.sohbet.takip") });
    if (window.__obSay.length !== b0 + 1 || window.__obSay[b0] !== beklenen || toastYazi() !== beklenen) hata.push("Sohbet kapalıyken takip bildirimi çıkmadı: " + window.__obSay.slice(b0).join(" / "));
    await u(1600);
    var b1 = window.__obSay.length;
    ver({ tip: "sohbet", yeni: [oSatir({ tur: "abone", kullanici: "Sessiz", bildir: undefined })] }); await u(1800);
    if (window.__obSay.length !== b1) hata.push("'bildir'siz satır bildirim verdi");
    // Yağmur: 50 satır, 20 ms arayla
    var b2 = window.__obSay.length, sureler = [];
    for (var j = 0; j < 50; j++) { var t0 = performance.now(); ver({ tip: "sohbet", yeni: [oSatir({ tur: "hediyeAbone", kullanici: "Comert" + j, adet: 1 })] }); sureler.push(performance.now() - t0); await u(20); }
    await u(2500);
    sureler.sort(function (a, b) { return a - b; });
    var gelen = window.__obSay.slice(b2), olcum = { bildirim: gelen.length, enCokMs: Math.round(sureler[49]), ortancaMs: Math.round(sureler[25]) };
    if (gelen.length < 1 || gelen.length > 3) hata.push("yağmurda bildirim sayısı 1–3 değil: " + gelen.length);
    if (gelen.length && gelen[gelen.length - 1].indexOf(T("a.olayBildirim.sayi.hediyeAbone", { sayi: "" }).trim()) < 0) hata.push("toplu bildirim sayıyı vermiyor: " + gelen.join(" / "));
    if (olcum.enCokMs > 50) hata.push("satır ekleme yavaş: " + olcum.enCokMs + " ms");
    // Sohbet açılınca: ayrı görünüşlü satırlar
    bolumAc("sohbet"); await u(800); // açılışta sunucunun gerçek (boş) listesi gelir; satırlar ondan sonra verilir
    ver({ tip: "sohbet", yeni: [oSatir({ tur: "takip", kullanici: "Takipci2", bildir: undefined }), oSatir({ tur: "abone", kullanici: "EskiAbone", adet: 7, metin: "yedi ay" }), oSatir({ tur: "hediyeAbone", anonim: true, adet: 3 }), oSatir({ tur: "bagis", kullanici: "Bitci", tutar: 100, birim: "bits", metin: "selam" })] }); await u(400);
    if (aktifBolum !== "sohbet") hata.push("Sohbet açılmadı");
    var olay = liste() ? [].map.call(liste().querySelectorAll(".p-akis-satir.olay"), function (e) { return e.textContent; }).join(" | ") : "";
    [T("a.sohbet.takip"), T("a.sohbet.aboneAy", { adet: "7" }), T("a.sohbet.anonim"), T("a.sohbet.hediyeAbone", { adet: "3" }), T("a.sohbet.bagis", { tutar: "100 " + T("a.sohbet.birim.bits") })].forEach(function (y) {
      if (olay.indexOf(y) < 0) hata.push("olay satırında yok: " + y); });
    return { hata: hata, olcum: olcum }; })()`, 30000);
  if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "ölçülemedi");
  else if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb4a-olcum.json`, JSON.stringify(r3.olcum));
  if (process.env.TIKLAMA_RESIM) for (const tema of ["koyu", "acik"]) {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); return true; })()`); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb4a-sohbet-${tema}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  }
  await k.js(`(async function () { baglanti.gonder({ tip: "baglantiIste" }); await new Promise(function (c) { setTimeout(c, 600); }); return true; })()`);
  return neden.length ? neden.join(" | ") : true;
}

async function pb4at(k) {
  const r = await k.js(`(async function () { ${OB_HAZIRLA}
    twBagli({ izinEksik: true });
    ayarGrup = "platform"; bolumAc("ayar", true); await u(600);
    for (var i = 0; i < 20 && !OB.ayar; i++) await u(150);
    if (!gor(obKap())) hata.push("telefonda Olay bildirimleri kartı görünmüyor");
    var beklenen = OB.yazabilir ? 5 : 0;
    if (anahtarlar().length !== beklenen) hata.push("telefonda anahtar sayısı " + anahtarlar().length + " (yazabilir: " + OB.yazabilir + ")");
    if (!OB.yazabilir && obKap().textContent.indexOf(T("a.olayBildirim.acik")) < 0) hata.push("yazamayan telefonda durum rozeti yok");
    var pk = document.getElementById("platformlarIcerik");
    if ([].some.call(pk.querySelectorAll("button.dugme"), gor)) hata.push("telefonda platform düğmesi var");
    if (pk.textContent.indexOf(T("a.baglantilar.yenidenBaglan")) < 0) hata.push("telefonda 'Yeniden bağlan' durumu görünmüyor");
    var b0 = window.__obSay.length;
    ver({ tip: "sohbet", yeni: [oSatir({ tur: "bagis", kullanici: "UzunAdliBirDestekciIzleyici", tutar: 12345, birim: "bits" })] }); await u(700);
    var t = document.getElementById("toast");
    if (window.__obSay.length !== b0 + 1 || !toastYazi()) hata.push("telefonda bildirim çıkmadı");
    else { var rr = t.getBoundingClientRect(); if (rr.left < 0 || rr.right > innerWidth + 1) hata.push("telefonda bildirim ekrana sığmıyor"); }
    baglanti.gonder({ tip: "baglantiIste" }); await u(600);
    return { hata: hata }; })()`, 20000);
  if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb4at-platform.png`, (await k.durum().p.webContents.capturePage()).toPNG());
  return !r ? "ölçülemedi" : r.hata.length ? r.hata.join(" | ") : true;
}

// ---------------------------------------------------------------- PB-5: 13.12 gece bulunan görünüş kusurları (geniş pencere)
// Sohbet / olay mesajları "listede yok" uyarısı düşürmez; bağlı hesapta "Denenmedi" yazmaz; "Bağlantıyı kes" üstündeki çizgiye
// yapışmaz; Sohbet akışı Ayarlar sütunuyla aynı yerde durur (tek sayfa yerleşimi kuralı).
async function pb5(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    var yer = function (e) { var r = e.getBoundingClientRect(); return { sol: Math.round(r.left), gen: Math.round(r.width) }; };
    ayarGrup = "platform"; bolumAc("ayar", true); await u(600);
    window.__z5ws.onmessage({ data: JSON.stringify({ tip: "sohbet", yeni: [] }) });
    window.__z5ws.onmessage({ data: JSON.stringify({ tip: "olayBildirimSonuc", ok: true }) });
    baglanti.gonder({ tip: "olayBildirimIste" }); await u(400);
    var uyari = KAYIT.filter(function (x) { return String(x.mesaj).indexOf("Mesaj listede yok") >= 0; }).map(function (x) { return x.mesaj; });
    if (uyari.length) hata.push("zile uyarı düştü: " + uyari.join(", "));
    await ver(tw({ durum: "bagli", hesap: "denemekanal", hata: "" }, { acik: true, durum: "bagli" }));
    if (kap().textContent.indexOf(T("a.baglantilar.denenmedi")) >= 0) hata.push("bağlı hesapta 'Denenmedi' rozeti var");
    var d = dugme(T("a.baglantilar.baglantiyiKes")), s = kap().querySelector(".p-satir");
    var bosluk = d && s ? Math.round(d.getBoundingClientRect().top - s.getBoundingClientRect().bottom) : -1;
    if (bosluk < 8) hata.push("'Bağlantıyı kes' üstündeki çizgiye yapışık: " + bosluk + "px");
    var ayar = yer(document.querySelector('#bolum-ayar .ayar-grup[data-grup="platform"]'));
    bolumAc("deck", true); baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: true });
    var n = document.querySelector('nav.menu button[data-bolum="sohbet"]');
    for (var i = 0; i < 30 && !${MENUDE}; i++) await u(200);
    bolumAc("sohbet"); await u(900);
    var akis = document.querySelector("#bolum-sohbet .p-akis");
    var sohbet = gor(akis) ? yer(akis) : null;
    var zemin = gor(akis) ? getComputedStyle(akis.querySelector(".p-akis-liste")).backgroundColor : "";
    if (!zemin || zemin === "transparent" || /, 0\\)$/.test(zemin)) hata.push("Sohbet yazıları desenin üstünde (yüzey yok): " + zemin);
    if (!sohbet || Math.abs(sohbet.sol - ayar.sol) > 2 || Math.abs(sohbet.gen - ayar.gen) > 2) hata.push("Sohbet sütunu Ayarlar sütunuyla aynı değil: " + JSON.stringify({ sohbet: sohbet, ayar: ayar }));
    return { hata: hata, bosluk: bosluk, sohbet: sohbet, ayar: ayar }; })()`, 25000);
  if (process.env.TIKLAMA_RESIM) {
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb5-sohbet.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    await k.js(`(async function () { ${HAZIRLA} ayarGrup = "platform"; bolumAc("ayar", true); await ver(tw({ durum: "bagli", hesap: "denemekanal", hata: "" }, { acik: true, durum: "bagli" })); return true; })()`, 10000); await uyu(400);
    require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/pb5-platform.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    console.log("PB-5 ölçüm " + JSON.stringify(r));
  }
  await k.js(`(async function () { baglanti.gonder({ tip: "baglantiAc", id: "deneme", acik: false }); baglanti.gonder({ tip: "baglantiIste" }); return true; })()`, 10000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

// ---------------------------------------------------------------- PB-L: rozet resmi ve hesap resmi (S4, S5)
// Resimler sunucunun resim yolundan gelir (/resim/<anahtar>; sunucu indirir, saldiri-denemesi 44). Kopya ortamda sahte platform yok: anahtar
// sunucuda kayıtlı değil, resim 404 döner. Ölçülen: resim kutusu yüklenmeden önce motorun boyunda (rozet --simge-2, hesap resmi satırın
// sol kutusunu doldurur); yüklenemeyince satır bugünkü gibi (rozet yerine rol yazısı, hesap resmi yerine parçanın simgesi); programın resim
// yolu dışındaki adres (dış site, javascript:) hiç basılmaz.
//   PB-L bilgisayar: Yayın → Platformlar → Platform hesapları satırı + Yayın → Sohbet satırı.  PB-Lt telefon: Sohbet satırı, taşma yok.
const RESIM_HAZIRLA = SOHBET_HAZIRLA + `
  var anahtar = function (h) { return "/resim/" + new Array(23).join(h); };
  var px = function (j) { return Parca.jetonPx(j); };
  var yakin = function (a, b) { return Math.abs(a - b) <= 1; };
  var platform = function (giris) { return { id: "twitch", ad: "Twitch", simge: "canli", platformlar: ["twitch"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "",
    denenmedi: false, deneme: false, sirAlanlari: [], sirVar: false, sirGerekli: false, hazir: true, giris: giris, sayac: { alinan: {}, reddedilen: {} } }; };
  var disResim = function (kok) { return [].filter.call(kok.querySelectorAll("img"), function (i) { return i.getAttribute("src").indexOf("/resim/") !== 0; }).length; };
  var rozetDene = async function () {
    var l = liste(); if (!l) { hata.push("Sohbet akışı yok"); return; }
    ver({ tip: "sohbet", yeni: [satir({ kaynak: "twitch", platform: "twitch", kullanici: "Rozetli", roller: ["moderator", "abone"],
      rozetler: [{ ad: "Moderatör", resim: anahtar("B") }, { ad: "Abone", resim: anahtar("C") }] })] });
    var r = l.lastElementChild, im = r ? r.querySelectorAll(".p-akis-rozet") : [];
    if (im.length !== 2) hata.push("rozet resmi sayısı " + im.length + " (2 bekleniyor)");
    [].forEach.call(im, function (i) { var b = i.getBoundingClientRect(); if (!yakin(b.width, px("--simge-2")) || !yakin(b.height, px("--simge-2"))) hata.push("rozet boyu " + Math.round(b.width) + "×" + Math.round(b.height) + " (motor " + px("--simge-2") + ")"); });
    if (im[0] && (im[0].alt !== "Moderatör" || im[0].title !== "Moderatör")) hata.push("rozetin adı (ipucu/ekran okuyucu) yok");
    if (r && r.querySelector(".p-akis-ust .rozet")) hata.push("rozet resmi varken rol yazısı da çıktı");
    if (r && im.length && r.querySelector(".p-akis-ust").firstElementChild !== im[0]) hata.push("rozet adın önünde değil");
    for (var i = 0; i < 30 && r && r.querySelector(".p-akis-rozet"); i++) await u(100);
    if (r && r.querySelector(".p-akis-rozet")) hata.push("yüklenemeyen rozet resmi ekranda kaldı");
    if (r && r.querySelectorAll(".p-akis-ust .rozet").length !== 2) hata.push("rozet yüklenemeyince rol yazıları çıkmadı");
    ver({ tip: "sohbet", yeni: [satir({ kaynak: "twitch", platform: "twitch", kullanici: "Disci", roller: ["vip"],
      rozetler: [{ ad: "Dis", resim: "https://ornek.invalid/r.png" }, { ad: "Js", resim: "javascript:window.__xss=3" }, { ad: "Yol", resim: "/resim/../index.html" }] })] });
    r = l.lastElementChild;
    if (r && r.querySelector("img")) hata.push("programın resim yolu dışındaki adres basıldı");
    if (r && r.querySelectorAll(".p-akis-ust .rozet").length !== 1) hata.push("geçersiz rozette rol yazısı yok");
    if (disResim(bolum())) hata.push("Sohbet'te dış adresli resim var");
    if (l.scrollWidth > l.clientWidth + 1) hata.push("akış yana taştı");
  };
`;

async function pbL(k) {
  const r1 = await k.js(`(async function () { ${RESIM_HAZIRLA}
    ayarGrup = "platform"; bolumAc("ayar", true); await u(300);
    ver({ tip: "baglantilar", sifreleme: true, liste: [platform({ durum: "bagli", hesap: "denemekanal", hata: "", resim: anahtar("A") })] });
    var kap = document.getElementById("platformlarIcerik"), on = kap && kap.querySelector(".p-satir-on");
    var im = on && on.querySelector("img");
    if (!im) hata.push("Platform hesapları satırında hesap resmi yok");
    else {
      var b = im.getBoundingClientRect(), o = on.getBoundingClientRect();
      if (!on.classList.contains("resim-tam") || !yakin(b.width, o.width) || !yakin(b.height, o.height)) hata.push("hesap resmi sol kutuyu doldurmuyor (" + Math.round(b.width) + " / " + Math.round(o.width) + ")");
      if (!yakin(o.width, px("--satir-on"))) hata.push("satırın sol kutusu motor boyunda değil");
      for (var i = 0; i < 30 && on.querySelector("img"); i++) await u(100);
      if (on.querySelector("img") || !on.querySelector("svg") || on.classList.contains("resim-tam")) hata.push("hesap resmi yüklenemeyince parçanın simgesine dönmedi");
    }
    ver({ tip: "baglantilar", sifreleme: true, liste: [platform({ durum: "bagli", hesap: "denemekanal", hata: "", resim: "https://ornek.invalid/a.png" })] });
    if (disResim(document.getElementById("platformlarIcerik"))) hata.push("hesap resminde dış adres basıldı");
    ver({ tip: "baglantilar", sifreleme: true, liste: [platform({ durum: "yok", hesap: "", hata: "", resim: anahtar("A") })] });
    if (document.getElementById("platformlarIcerik").querySelector(".p-satir-on img")) hata.push("bağlı değilken hesap resmi görünüyor");
    ver({ tip: "baglantilar", sifreleme: true, liste: [platform({ durum: "bagli", hesap: "denemekanal", hata: "" })] });
    bolumAc("sohbet"); await u(400);
    if (aktifBolum !== "sohbet") hata.push("Sohbet açılmadı");
    else await rozetDene();
    return { hata: hata }; })()`, 30000);
  await k.js(`(async function () { bolumAc("deck", true); baglanti.gonder({ tip: "baglantiIste" }); return true; })()`, 10000);
  await uyu(500);
  return !r1 || r1.hata.length ? (r1 ? r1.hata.join(" | ") : "ölçülemedi") : true;
}
async function pbLt(k) {
  const r1 = await k.js(`(async function () { ${RESIM_HAZIRLA}
    ver({ tip: "baglantilar", sifreleme: true, liste: [platform({ durum: "bagli", hesap: "denemekanal", hata: "" })] }); await u(300);
    bolumAc("sohbet"); await u(400);
    if (aktifBolum !== "sohbet") hata.push("telefonda Sohbet açılmadı");
    else await rozetDene();
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) hata.push("sayfa yana taştı");
    return { hata: hata }; })()`, 30000);
  await k.js(`(async function () { bolumAc("deck", true); baglanti.gonder({ tip: "baglantiIste" }); return true; })()`, 10000);
  await uyu(500);
  return !r1 || r1.hata.length ? (r1 ? r1.hata.join(" | ") : "ölçülemedi") : true;
}

module.exports = { senaryolar: [
  { ad: "PB-L Rozet ve hesap resmi: motor boyu, yüklenemeyince bugünkü görünüş, dış adres basılmaz (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pbL },
  { ad: "PB-Lt Rozet resmi telefonda: boy, yüklenemeyince rol yazısı, taşma yok", cihaz: "telefon", birKez: true, calis: pbLt },
  { ad: "PB-1 Platformlar: ayrı sekme, hazır değil, bağla / kod / vazgeç / bağlantıyı kes (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb1 },
  { ad: "PB-1t Platformlar: telefon sadece durumu görür", cihaz: "telefon", birKez: true, calis: pb1t },
  { ad: "PB-2 Sohbet: platform yokken yok, deneme kaynağıyla açılır, metin yazı olarak, kayma ve yeni düğmesi, yoğun sohbet (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb2 },
  { ad: "PB-2t Sohbet: telefonda Panel merkezinden açılır, yazı kutusu yok", cihaz: "telefon", birKez: true, calis: pb2t },
  { ad: "PB-3 İzleyici sayısı: Sohbet üstünde şerit, toplam, görev çubuğu widget'ı, yayın kapalıyken sayı yok (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb3 },
  { ad: "PB-3t İzleyici sayısı: telefonda Sohbet üstünde sayı, taşma yok", cihaz: "telefon", birKez: true, calis: pb3t },
  { ad: "PB-4a Olaylar: bildirim anahtarları, eski girişte yeniden bağla, Sohbet kapalıyken bildirim, yağmurda toplanır, olay satırları (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb4a },
  { ad: "PB-5 Sohbet ve Platformlar görünüşü: uyarı yok, boşluk, rozet, sütun (geniş pencere)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: pb5 },
  { ad: "PB-4at Olaylar: telefonda anahtar yetkisi, düğme yok, bildirim sığar", cihaz: "telefon", birKez: true, calis: pb4at },
  ...require("./tiklama-sohbet-pencere.cjs").senaryolar, // S2: Sohbet ayrı pencere + üç küçük
] };
