// İş kartı PB, 5. parça: platform olayıyla makro (tiklama-senaryolar.cjs listesine ekler). Sunucu tarafı (yetki, makro çalışır,
// bekleme, yalıtım) saldiri-denemesi 42'de.
//   PB-5a bilgisayar: İşlevler → Otomasyonlar → Yeni otomasyon → "Kendiliğinden başlasın" → "Ne zaman" listesinde bağlı parçanın
//         tanıttığı olaylar (sohbet ve komut yok; platform adı elle yazılmaz: sahte parçanın türleri değişince liste de değişir);
//         kanal puanı ödülünde "Ödül adı" alanı; kaydedince tanım bilgisayarın dosyasına gider, satırda tetikleyici yazar; yeniden
//         açınca seçim ve ödül adı yerinde; parça kapanınca kayıtlı seçim kaybolmaz.
//   PB-5b bilgisayar: Yayın → Sohbet komutları: boşken "Yeni komut"; pencerede komut, makro, kim, bekleme; geçersiz ad alanda uyarı
//         (gönderilmez); Kaydet → satır "!ad" + makro + kim; düzenle → kim değişir; Sil → onay → liste boş; Esc pencereyi kapatır.
//   PB-5bt telefon: yazamayan cihazda liste görünür, düğme yok, taşma yok; yazabilen (Sahip) cihazda "Yeni komut" var.

const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var hata = [];
  var bekle = async function (f, ms) { for (var i = 0; i < (ms || 4000) / 100; i++) { if (f()) return true; await u(100); } return false; };
  var parca = function (olaylar, acik) { return { id: "sahtepb", ad: "Sahte", simge: "canli", platformlar: ["sahte"], olaylar: olaylar, acik: acik, durum: acik ? "bagli" : "kapali", hata: "",
    deneysel: false, denenmedi: false, deneme: false, sirAlanlari: [], sirVar: false, sirGerekli: false, hazir: true, sayac: { alinan: {}, reddedilen: {} } }; };
  var ver = async function (l) { window.__z5ws.onmessage({ data: JSON.stringify({ tip: "baglantilar", sifreleme: true, liste: l }) }); await u(200); };
  var pan = function () { return document.getElementById("katman"); };
  var btn = function (y) { return [].filter.call(pan().querySelectorAll("button"), function (b) { return (b.getAttribute("data-ipucu") || b.getAttribute("aria-label") || b.textContent).trim() === y; })[0]; };
  var neZaman = function () { return [].filter.call(pan().querySelectorAll("select"), function (s) { return [].some.call(s.options, function (o) { return o.value === "saat"; }); })[0]; };
  var secenek = function () { var s = neZaman(); return s ? [].map.call(s.options, function (o) { return o.value; }) : []; };
`;

async function pb5a(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    await ver([parca(["sohbet", "komut", "takip", "abone", "baskin", "odul"], true)]);
    dzBolum = "otomasyonlar"; bolumAc("duzen", true); await u(300);
    otomasyonDuzenle({ id: yeniId(), ad: "", adimlar: [] }, true); await u(300);
    pan().querySelector("input[type=text], input:not([type])").value = "PB5a Ödül";
    var tur = pan().querySelector(".oto-yeni select"); tur.value = "bekle"; tur.dispatchEvent(new Event("change")); await u(100);
    btn(T("a.otomasyon.adimEkle")).click(); await u(100);
    var an = [].filter.call(pan().querySelectorAll("label.onay"), function (l) { return l.textContent.indexOf(T("a.otomasyon.kendiligindenBaslasin")) >= 0; })[0];
    if (!an) return { hata: ["'Kendiliğinden başlasın' anahtarı yok"] };
    an.querySelector("input").click(); await u(200);
    var l = secenek();
    ["platform:takip", "platform:abone", "platform:baskin", "platform:odul"].forEach(function (v) { if (l.indexOf(v) < 0) hata.push("listede yok: " + v); });
    if (l.indexOf("platform:sohbet") >= 0 || l.indexOf("platform:komut") >= 0) hata.push("sohbet/komut tetikleyici olarak çıktı");
    if (l.indexOf("platform:hediyeAbone") >= 0) hata.push("parçanın tanıtmadığı tür çıktı (elle yazılmış liste)");
    var s = neZaman(); s.value = "platform:odul"; s.dispatchEvent(new Event("change")); await u(200);
    var od = [].filter.call(pan().querySelectorAll("label.alan"), function (a) { return a.textContent.indexOf(T("a.otomasyon.odulAdi")) >= 0; })[0];
    if (!od) hata.push("ödülde 'Ödül adı' alanı yok");
    else { od.girdi = od.querySelector("input"); od.girdi.value = "Su iç"; od.girdi.dispatchEvent(new Event("input")); }
    btn(T("a.ayarMenusu.kaydet")).click();
    await bekle(function () { return (V.otomasyonlar || []).some(function (o) { return o.ad === "PB5a Ödül"; }); }, 5000);
    var o = (V.otomasyonlar || []).filter(function (x) { return x.ad === "PB5a Ödül"; })[0];
    var t = o && otoTanimBul(o.id);
    if (!t || !t.tetik || t.tetik.tur !== "platform" || t.tetik.olay !== "odul" || t.tetik.odul !== "Su iç") hata.push("tetikleyici bilgisayarın dosyasına doğru gitmedi: " + JSON.stringify(t && t.tetik));
    await u(300);
    var satir = [].filter.call(document.querySelectorAll("#ayarOtomasyon .p-satir"), function (x) { return x.textContent.indexOf("PB5a Ödül") >= 0; })[0];
    if (!satir || satir.textContent.indexOf(T("a.otomasyon.olay.odul") + ": Su iç") < 0) hata.push("satırda tetikleyici yazmıyor: " + (satir && satir.textContent));
    // Parça kapanınca: platform seçenekleri gider, kayıtlı seçim kalır
    await ver([parca(["sohbet", "takip", "odul"], false)]);
    if (o) { otomasyonDuzenle(o, false); await u(300); }
    var l2 = secenek();
    if (!neZaman() || neZaman().value !== "platform:odul") hata.push("yeniden açınca seçim kayboldu: " + (neZaman() && neZaman().value));
    if (l2.indexOf("platform:takip") >= 0) hata.push("kapalı parçanın türü listede");
    var od2 = [].filter.call(pan().querySelectorAll("label.alan input"), function (i) { return i.value === "Su iç"; })[0];
    if (!od2) hata.push("ödül adı yeniden açınca yok");
    // Temizlik (silme penceresi bu işin konusu değil: doğrudan)
    panelKapat();
    if (o) {
      V.otomasyonlar = (V.otomasyonlar || []).filter(function (x) { return x.id !== o.id; }); kaydet(); await u(400);
      var bitti = false; otoTanimKaydet(OTO_TANIM.liste.filter(function (x) { return x.id !== o.id; }), function () { bitti = true; });
      await bekle(function () { return bitti; });
    }
    baglanti.gonder({ tip: "baglantiIste" }); await u(300);
    return { hata: hata }; })()`, 30000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function pb5b(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    var kap = function () { return document.getElementById("sohbetKomutIcerik"); };
    var gorunen = function (e) { return !!e && e.getClientRects().length > 0; };
    var dg = function (kok, y) { return [].filter.call(kok.querySelectorAll("button"), function (b) { return gorunen(b) && (b.getAttribute("data-ipucu") || b.getAttribute("aria-label") || b.textContent).trim() === y; })[0]; };
    var pen = function () { return [].filter.call(document.querySelectorAll(".p-pencere"), gorunen).pop(); };
    // Makro: kopya ortamda bir tane yazılır
    var eski = MAKROLAR.slice(), bitti = false;
    makrolariGonder(eski.concat([{ id: "mkPB5bt", ad: "PB5b Makro", adimlar: [{ tur: "bekle", sn: 1 }] }]), function () { bitti = true; });
    await bekle(function () { return bitti && MAKROLAR.some(function (m) { return m.id === "mkPB5bt"; }); }, 5000);
    ayarGrup = "komut"; bolumAc("ayar", true); await u(500);
    await bekle(function () { return !!SK && gorunen(kap()); }, 4000);
    if (!gorunen(kap())) return { hata: ["Sohbet komutları listesi görünmüyor"] };
    if (SK.liste.length) hata.push("başta liste boş değil");
    var y = dg(kap(), T("a.sohbetKomut.yeni"));
    if (!y) return { hata: ["boşken 'Yeni komut' yok"] };
    y.click(); await u(300);
    var p = pen(); if (!p) return { hata: ["pencere açılmadı"] };
    var g = p.querySelector("input"), sec = p.querySelectorAll("select");
    if (sec.length !== 3) hata.push("pencerede 3 seçim yok: " + sec.length);
    g.value = "iki kelime"; g.dispatchEvent(new Event("input")); dg(p, T("a.ayarMenusu.kaydet")).click(); await u(300);
    if (!pen() || !p.querySelector(".p-hata:not(.gizli)")) hata.push("geçersiz adda alan uyarısı yok ya da pencere kapandı");
    g.value = "!PB5b"; g.dispatchEvent(new Event("input"));
    sec[0].value = "mkPB5bt"; sec[1].value = "moderator"; sec[2].value = "60";
    dg(p, T("a.ayarMenusu.kaydet")).click();
    await bekle(function () { return SK.liste.some(function (x) { return x.ad === "pb5b"; }); }, 4000); await u(300);
    var x = SK.liste.filter(function (x) { return x.ad === "pb5b"; })[0];
    if (!x || x.makro !== "mkPB5bt" || x.kim !== "moderator" || x.bekleme !== 60) hata.push("kayıt yanlış: " + JSON.stringify(x));
    if (pen()) hata.push("kaydedince pencere kapanmadı");
    var satir = kap().querySelector(".p-satir");
    if (!satir || satir.textContent.indexOf("!pb5b") < 0 || satir.textContent.indexOf("PB5b Makro") < 0 || satir.textContent.indexOf(T("a.sohbetKomut.kim.moderator")) < 0) hata.push("satır yanlış: " + (satir && satir.textContent));
    // Düzenle
    dg(kap(), T("a.ayarPanelleri.duzenle")).click(); await u(300);
    p = pen(); sec = p.querySelectorAll("select"); sec[1].value = "herkes"; sec[1].dispatchEvent(new Event("change"));
    dg(p, T("a.ayarMenusu.kaydet")).click();
    await bekle(function () { return SK.liste.some(function (x) { return x.kim === "herkes"; }); }, 4000);
    if (!SK.liste.some(function (x) { return x.ad === "pb5b" && x.kim === "herkes"; }) || SK.liste.length !== 1) hata.push("düzenleme kaydedilmedi");
    // Esc pencereyi kapatır
    await u(300); dg(kap(), T("a.ayarPanelleri.duzenle")).click(); await u(300);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await u(300);
    if (pen()) hata.push("Esc pencereyi kapatmadı");
    // Sil → onay
    dg(kap(), T("a.ayarPanelleri.duzenle")).click(); await u(300);
    dg(pen(), T("a.ayarPanelleri.sil")).click(); await u(300);
    var onay = pen(); var evet = onay && dg(onay, T("a.ayarPanelleri.sil"));
    if (!evet) hata.push("silme onayı yok"); else evet.click();
    await bekle(function () { return !SK.liste.length; }, 4000); await u(300);
    if (SK.liste.length) hata.push("silinmedi");
    if (pen()) hata.push("silince pencere açık kaldı");
    if (!dg(kap(), T("a.sohbetKomut.yeni"))) hata.push("silince boş ekranda 'Yeni komut' yok");
    bitti = false; makrolariGonder(eski, function () { bitti = true; }); await bekle(function () { return bitti; }, 4000);
    return { hata: hata }; })()`, 40000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

async function pb5bt(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    var gorunen = function (e) { return !!e && e.getClientRects().length > 0; };
    ayarGrup = "baglanti"; bolumAc("ayar", true); await u(600);
    await bekle(function () { return !!SK; }, 4000);
    var kap = document.getElementById("sohbetKomutIcerik");
    var yazabilir = SK.yazabilir;
    var sahte = { tip: "sohbetKomutlari", surum: 0, yazabilir: false, sinir: SK.sinir, liste: [{ id: "x1", ad: "uzunbirkomutadi_123456789", makro: "yok", kim: "moderator", bekleme: 1800 }] };
    window.__z5ws.onmessage({ data: JSON.stringify(sahte) }); await u(400);
    if (!gorunen(kap) || kap.textContent.indexOf("!uzunbirkomutadi_123456789") < 0) hata.push("telefonda liste görünmüyor");
    if ([].some.call(kap.querySelectorAll("button"), gorunen)) hata.push("yazamayan telefonda düğme var");
    [].forEach.call(kap.querySelectorAll("*"), function (e) { var b = e.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > innerWidth + 1)) hata.push("taşma: " + e.className); });
    baglanti.gonder({ tip: "sohbetKomutIste" }); await u(500);
    if (yazabilir && !document.querySelector("#sohbetKomutIcerik button")) hata.push("Sahip telefonda 'Yeni komut' yok");
    return { hata: hata.slice(0, 5) }; })()`, 20000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

module.exports = { senaryolar: [
  { ad: "PB-5b Sohbet komutları: yeni, geçersiz ad, kaydet, düzenle, Esc, sil (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb5b },
  { ad: "PB-5bt Sohbet komutları: telefonda liste, yazamayan cihazda düğme yok, taşma yok", cihaz: "telefon", birKez: true, calis: pb5bt },
  { ad: "PB-5a Otomasyon: platform olayı tetikleyicisi, türler parçadan, ödül adı, kayıt ve yeniden açma (bilgisayar)", cihaz: "bilgisayar", birKez: true, calis: pb5a },
] };
