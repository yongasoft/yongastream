// İş kartı PB, 4b: yayına giden uyarı ekranı (tiklama-senaryolar.cjs listesine ekler).
//   PB-4b bilgisayar: Ayarlar → Platformlar → Uyarılar kartında beş tür, her birinde "Dene", altta "Uyarıları düzenle". Sayfada gizli bir
//        çerçevede OBS sayfası (mevcut/uyari.html, gerçek sunucuya "ekran" olarak bağlanır) açılır. "Dene" (takip, abone, baskın art arda)
//        → kartta "Yayında" satırı ve sıradaki sayısı; OBS sayfasında uyarılar sırayla, hiçbir an ikisi birden değil, süre dolunca kaybolur.
//        Düzenle: pencere, beş olay, canlı önizleme (OBS sayfasının kendisi), "Varsayılana dön". Yazı kalıbı değişince önizlemede görünür;
//        Kaydet → sunucuda; Dene → OBS sayfasında yeni söz. Varsayılana dön + Kaydet → hazır söze döner. Ad ve mesaj yazı olarak basılır.
//   PB-4bt telefon: kart görünür, Dene ve Düzenle yok (Normal rol); yayındaki uyarı satırı (sunucu mesajı) görünür ve ekrana sığar.
// Sunucu tarafı (sıra sınırı, olay yağmuru, yetki, bozuk tanım, iki cihaza aynı anda): saldiri-denemesi 36.
const fs = require("node:fs");
const { uyu } = require("./pencere-ortak.cjs");

const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var hata = [];
  var kap = function () { return document.getElementById("uyarilarIcerik"); };
  var dugmeler = function (k) { return [].filter.call((k || kap()).querySelectorAll("button.dugme, label.dugme"), gor); };
  var obs = function () { var f = document.getElementById("__uyariObs"); return f && f.contentDocument; };
  // Dene düğmesi: olay + platform (platform yoksa ilk platform; hiç yoksa tek "Dene")
  var deneBul = function (tur, pid, k) {
    var l = uyPlatformlar(tur), b = pid ? l.filter(function (x) { return x.id === pid; })[0] : l[0], et = T("a.uyarilar.dene");
    if (b) { var a = "a.olayKarsilik." + b.id + "." + tur, y = T(a); et = T("a.uyarilar.denePlatform", { platform: b.ad, olay: y !== a ? y : uyTurAdi(tur) }); }
    return [].filter.call((k || kap()).querySelectorAll(".uyari-dene"), function (d) { return gor(d) && d.getAttribute("aria-label") === et; })[0] || null;
  };
  var obsDurum = function () { var d = obs(), k = d && d.getElementById("kutu"); return k ? { acik: k.classList.contains("acik"), soz: d.getElementById("soz").textContent } : null; };
`;

async function pb4b(k) {
  const neden = [];
  // 0) Önce sunucudaki uyarı sırası boşalsın (DT Parça C2): tam turda PB-2/PB-3 deneme kaynağını açıyor, sahte takip/abone/bağış olayları
  // sıraya giriyor (en çok 10, her biri 5–8 sn) ve bu senaryonun üç Dene'sinin önünde oynuyordu. Beklentiler aynı; bu sadece kurulum.
  const bos = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
    ayarGrup = "platform"; bolumAc("ayar", true);
    for (var i = 0; i < 450; i++) { if (i % 25 === 0) baglanti.gonder({ tip: "uyariIste" }); await u(200);
      if (UY.durum && !UY.durum.simdi && !UY.durum.sira) return true; }
    return JSON.stringify(UY.durum || null); })()`, 100000);
  if (bos !== true) return "önceki senaryoların uyarı sırası 90 sn'de boşalmadı: " + bos;
  // 1) Kart, düğmeler; OBS sayfası gizli çerçevede (gerçek sunucuya ekran olarak bağlanır)
  const r1 = await k.js(`(async function () { ${HAZIRLA}
    ayarGrup = "platform"; bolumAc("ayar", true); await u(600);
    for (var i = 0; i < 20 && !UY.tanim; i++) await u(150);
    if (!gor(kap())) hata.push("Uyarılar kartı görünmüyor");
    if (!UY.tanim || !UY.varsayilan) hata.push("tanım ya da varsayılan gelmedi");
    // Hazır tasarım: arka plansız, siyah dış çizgi 2 (karar 13.12)
    var vg = (UY.varsayilan && UY.varsayilan.gorunus) || {};
    if (vg.zemin !== "yok" || vg.kontur !== 2 || vg.konturRenk !== "#000000") hata.push("hazır uyarı tasarımı saydam/dış çizgili değil: " + vg.zemin + " " + vg.kontur + " " + vg.konturRenk);
    ["takip", "abone", "hediyeAbone", "bagis", "baskin"].forEach(function (t) {
      var l = uyPlatformlar(t);
      if (!deneBul(t)) hata.push(t + " için Dene yok");
      l.forEach(function (b) { if (!deneBul(t, b.id)) hata.push(t + " için " + b.ad + " Dene'si yok"); });
    });
    if (!uyPlatformlar("abone").some(function (b) { return b.id === "youtube"; }) || !uyPlatformlar("abone").some(function (b) { return b.id === "twitch"; })) hata.push("abonelikte Twitch ve YouTube seçimi yok: " + uyPlatformlar("abone").map(function (b) { return b.id; }));
    if (uyPlatformlar("takip").some(function (b) { return b.id === "youtube"; })) hata.push("YouTube'da takip yok ama Dene'si var");
    if (kap().textContent.indexOf(T("a.uyarilar.tur.baskin")) < 0) hata.push("Baskın satırı yok");
    if (!dugmeler().some(function (d) { return d.textContent.trim() === T("a.uyarilar.duzenle"); })) hata.push("'Uyarıları düzenle' yok");
    var f = document.createElement("iframe"); f.id = "__uyariObs"; f.src = "mevcut/uyari.html?ekran=uyari&uyari=uyarilar";
    f.style.cssText = "position:fixed;left:-3000px;top:0;width:1920px;height:1080px"; document.body.appendChild(f);
    for (var j = 0; j < 30 && !(obs() && obs().getElementById("kutu")); j++) await u(150);
    await u(800);
    if (!obsDurum()) hata.push("OBS sayfası açılmadı");
    else if (obsDurum().acik) hata.push("OBS sayfası olay yokken uyarı gösteriyor");
    return { hata: hata }; })()`, 20000);
  if (!r1 || r1.hata.length) return r1 ? r1.hata.join(" | ") : "ölçülemedi";

  // 2) Dene × 3 (takip, abone, baskın): sırayla, üst üste binmeden; kartta durum
  const r2 = await k.js(`(async function () { ${HAZIRLA}
    deneBul("takip").click(); await u(600); deneBul("bagis", "youtube").click(); await u(600); deneBul("baskin").click();
    var gorulen = [], ikisi = false, durumSatiri = false, sira = 0, bas = Date.now();
    while (Date.now() - bas < 22000) {
      var o = obsDurum();
      if (o && o.acik && gorulen[gorulen.length - 1] !== o.soz) gorulen.push(o.soz);
      if (obs() && obs().querySelectorAll("#kutu.acik").length > 1) ikisi = true;
      if (UY.durum && UY.durum.simdi && kap().textContent.indexOf(T("a.uyarilar.yayinda")) >= 0) durumSatiri = true;
      if (UY.durum && UY.durum.sira > sira) sira = UY.durum.sira;
      if (gorulen.length === 3 && UY.durum && !UY.durum.simdi) break;
      await u(100);
    }
    var ornek = T("sunucu.uyari.ornekAd");
    if (gorulen.length !== 3) hata.push("OBS'te 3 uyarı sırayla görünmedi: " + JSON.stringify(gorulen));
    else {
      if (gorulen[0] !== T("sunucu.uyari.kalip.takip").replace("{ad}", ornek)) hata.push("takip sözü yanlış: " + gorulen[0]);
      if (gorulen[1].indexOf(T("sunucu.uyari.kalip.youtube.bagis").split("{tutar}")[1].trim()) < 0 || gorulen[1].indexOf("50") < 0) hata.push("YouTube bağış örneği yanlış: " + gorulen[1]);
      if (gorulen[2].indexOf(ornek) < 0 || gorulen[2].indexOf("12") < 0) hata.push("baskın sözü yanlış: " + gorulen[2]);
    }
    if (ikisi) hata.push("iki uyarı aynı anda");
    if (!durumSatiri) hata.push("kartta 'Yayında' satırı görünmedi");
    if (sira < 1) hata.push("sıradaki sayısı hiç gelmedi");
    await u(800);
    if (obsDurum() && obsDurum().acik) hata.push("süre dolunca uyarı kaybolmadı");
    if (kap().textContent.indexOf(T("a.uyarilar.yayinda")) >= 0) hata.push("uyarı bitince 'Yayında' satırı kalmadı mı: kaldı");
    return { hata: hata, gorulen: gorulen, sure: Date.now() - bas }; })()`, 40000);
  if (!r2 || r2.hata.length) neden.push(r2 ? r2.hata.join(" | ") : "ölçülemedi");

  // 3) Düzenle: pencere, önizleme, yazı kalıbı, Kaydet, Dene, Varsayılana dön
  const r3 = await k.js(`(async function () { ${HAZIRLA}
    var duz = dugmeler().filter(function (d) { return d.textContent.trim() === T("a.uyarilar.duzenle"); })[0];
    duz.click(); await u(1500);
    var panel = [].filter.call(document.querySelectorAll(".panel, .yan-panel, .p-yan, [role=dialog]"), gor).pop() || document.body;
    var fr = panel.querySelector(".onizleme iframe");
    if (!fr) hata.push("önizleme yok");
    var od = function () { return fr && fr.contentDocument; };
    for (var i = 0; i < 30 && !(od() && od().getElementById("soz") && od().getElementById("soz").textContent); i++) await u(150);
    var ornek = T("sunucu.uyari.ornekAd");
    if (!od() || od().getElementById("soz").textContent !== T("sunucu.uyari.kalip.takip").replace("{ad}", ornek)) hata.push("önizlemede takip örneği yok: " + (od() && od().getElementById("soz").textContent));
    if (od() && !od().querySelector("#gorsel svg")) hata.push("önizlemede hazır görsel (kaya resmi) yok");
    var secim = [].filter.call(panel.querySelectorAll(".p-secim button, [role=radio]"), gor);
    if (secim.length < 5) hata.push("olay seçimi 5 değil: " + secim.length);
    var kalip = [].filter.call(panel.querySelectorAll("input"), function (g) { return gor(g) && g.placeholder === T("sunucu.uyari.kalip.takip"); })[0];
    if (!kalip) hata.push("yazı kalıbı alanı yok");
    else { kalip.value = "{ad} geldi <b>!</b>"; kalip.dispatchEvent(new Event("input", { bubbles: true })); kalip.dispatchEvent(new Event("change", { bubbles: true })); await u(400); }
    if (od() && od().getElementById("soz").textContent !== ornek + " geldi <b>!</b>") hata.push("önizleme kalıbı izlemedi: " + od().getElementById("soz").textContent);
    if (od() && od().querySelector("#soz b")) hata.push("kalıp HTML olarak basıldı");
    // Pencerede platform seçerek Dene: önizleme o platformun sözüyle (abone, YouTube: kanal üyeliği)
    var aboneSec = secim.filter(function (b) { return b.textContent.trim() === uyTurAdi("abone"); })[0];
    if (aboneSec) { aboneSec.click(); await u(400); var yd = deneBul("abone", "youtube", panel); if (!yd) hata.push("pencerede YouTube Dene'si yok"); else { yd.click(); await u(500); }
      var ytSoz = UyariSoz(UyariOrnek("abone", T, "youtube"), "", T, Dil.aktif()).map(function (p) { return p.y; }).join("");
      if (ytSoz === UyariSoz(UyariOrnek("abone", T), "", T, Dil.aktif()).map(function (p) { return p.y; }).join("")) hata.push("YouTube aboneliğinin sözü ortak sözle aynı");
      if (od() && od().getElementById("soz").textContent !== ytSoz) hata.push("önizleme YouTube sözünü göstermedi: " + od().getElementById("soz").textContent);
      var tk = secim.filter(function (b) { return b.textContent.trim() === uyTurAdi("takip"); })[0]; if (tk) { tk.click(); await u(400); } }
    else hata.push("olay seçiminde Abonelik yok");
    kalip = [].filter.call(panel.querySelectorAll("input"), function (g) { return gor(g) && g.placeholder === T("sunucu.uyari.kalip.takip"); })[0];
    var vd = [].filter.call(panel.querySelectorAll("button.dugme"), function (d) { return gor(d) && d.textContent.trim() === T("a.uyarilar.varsayilanaDon"); })[0];
    if (!vd) hata.push("'Varsayılana dön' yok");
    var kay = [].filter.call(panel.querySelectorAll("button.dugme"), function (d) { return gor(d) && d.textContent.trim() === T("a.ayarMenusu.kaydet"); })[0];
    var s0 = UY.surum; kay.click();
    for (var j = 0; j < 30 && UY.surum === s0; j++) await u(150);
    await u(400);
    if (!UY.tanim || UY.tanim.turler.takip.kalip !== "{ad} geldi <b>!</b>") hata.push("kalıp sunucuya kaydedilmedi: " + JSON.stringify(UY.tanim && UY.tanim.turler.takip));
    // Dene: OBS sayfasında yeni söz, yazı olarak (penceredeki YouTube Dene'sinin uyarısı önce biter)
    for (var w = 0; w < 80 && UY.durum && (UY.durum.simdi || UY.durum.sira); w++) await u(150);
    await u(800);
    uyariDene("takip");
    var gordu = "";
    for (var k2 = 0; k2 < 30 && !gordu; k2++) { await u(150); var o = obsDurum(); if (o && o.acik) gordu = o.soz; }
    if (gordu !== ornek + " geldi <b>!</b>") hata.push("OBS'te yeni söz yok: " + gordu);
    if (obs() && obs().querySelector("#soz b")) hata.push("OBS'te kalıp HTML olarak basıldı");
    // Varsayılana dön + Kaydet
    duz = dugmeler().filter(function (d) { return d.textContent.trim() === T("a.uyarilar.duzenle"); })[0];
    duz.click(); await u(1200);
    panel = [].filter.call(document.querySelectorAll(".panel, .yan-panel, .p-yan, [role=dialog]"), gor).pop() || document.body;
    vd = [].filter.call(panel.querySelectorAll("button.dugme"), function (d) { return gor(d) && d.textContent.trim() === T("a.uyarilar.varsayilanaDon"); })[0];
    vd.click(); await u(1200);
    panel = [].filter.call(document.querySelectorAll(".panel, .yan-panel, .p-yan, [role=dialog]"), gor).pop() || document.body;
    kalip = [].filter.call(panel.querySelectorAll("input"), function (g) { return gor(g) && g.placeholder === T("sunucu.uyari.kalip.takip"); })[0];
    if (!kalip || kalip.value !== "") hata.push("varsayılana dönünce kalıp boş değil");
    kay = [].filter.call(panel.querySelectorAll("button.dugme"), function (d) { return gor(d) && d.textContent.trim() === T("a.ayarMenusu.kaydet"); })[0];
    s0 = UY.surum; kay.click();
    for (var m = 0; m < 30 && UY.surum === s0; m++) await u(150);
    if (!UY.tanim || UY.tanim.turler.takip.kalip !== "") hata.push("varsayılan kaydedilmedi");
    await u(6500);
    return { hata: hata }; })()`, 60000);
  if (!r3 || r3.hata.length) neden.push(r3 ? r3.hata.join(" | ") : "ölçülemedi");

  // Varsayılan tasarımın görüntüsü (gözle bakılacak): OBS sayfası önizleme kipinde, pencereyi kaplar
  if (process.env.TIKLAMA_RESIM) {
    for (const tur of ["takip", "bagis"]) {
      await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        var f = document.getElementById("__uyariResim");
        if (!f) { f = document.createElement("iframe"); f.id = "__uyariResim"; f.src = "mevcut/uyari.html?deneme=1";
          f.style.cssText = "position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:99999;border:0;background:#3a4048;transform-origin:0 0;transform:scale(" + (innerWidth / 1920) + ")"; document.body.appendChild(f);
          await new Promise(function (c) { f.onload = c; }); }
        var g = (V.ekranlar && V.ekranlar.genel) || {};
        var o = UyariOrnek("${tur}", T);
        f.contentWindow.postMessage({ tip: "uyariOnizleme", tanim: UY.varsayilan, renk: g.renk, uyari: { tur: "${tur}", soz: UyariSoz(o, "", T, Dil.aktif()), metin: o.metin || "" }, oynat: true }, location.origin);
        await u(1800); return true; })()`, 10000);
      fs.writeFileSync(`${process.env.TIKLAMA_RESIM}/pb4b-uyari-${tur}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    }
    await k.js(`(function () { var f = document.getElementById("__uyariResim"); if (f) f.remove(); return true; })()`);
  }
  await k.js(`(function () { var f = document.getElementById("__uyariObs"); if (f) f.remove(); if (typeof panelKapat === "function") panelKapat(); return true; })()`);
  await uyu(300);
  return neden.length ? neden.join(" | ") : true;
}

async function pb4bt(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    ayarGrup = "platform"; bolumAc("ayar", true); await u(800);
    if (!gor(kap())) hata.push("telefonda Uyarılar kartı görünmüyor");
    var yazabilir = !!UY.tanim;
    var d = dugmeler();
    if (!yazabilir && d.length) hata.push("Normal telefonda düğme var: " + d.length);
    if (d.some(function (x) { return x.textContent.trim() === T("a.uyarilar.duzenle"); })) hata.push("telefonda 'Uyarıları düzenle' var");
    // Yayındaki uyarı (sunucu mesajı): satır görünür ve sığar
    if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
      baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
    window.__z5ws.onmessage({ data: JSON.stringify({ tip: "uyariDurum", simdi: { tur: "hediyeAbone", yazi: "CokUzunAdliBirComertIzleyici 25 abonelik hediye etti" }, sira: 4 }) });
    await u(400);
    var t = kap().textContent;
    if (t.indexOf("CokUzunAdliBirComertIzleyici") < 0 || t.indexOf(T("a.uyarilar.sirada", { sayi: 4 })) < 0) hata.push("telefonda yayındaki uyarı satırı yok: " + t.slice(0, 120));
    [].forEach.call(kap().querySelectorAll("*"), function (e) { var r = e.getBoundingClientRect(); if (gor(e) && (r.left < -1 || r.right > innerWidth + 1)) hata.push("taşıyor: " + e.className); });
    window.__z5ws.onmessage({ data: JSON.stringify({ tip: "uyariDurum", simdi: null, sira: 0 }) }); await u(300);
    if (kap().textContent.indexOf(T("a.uyarilar.yayinda")) >= 0) hata.push("uyarı bitince satır kalmadı mı: kaldı");
    return { hata: hata.slice(0, 6) }; })()`, 20000);
  return !r ? "ölçülemedi" : r.hata.length ? r.hata.join(" | ") : true;
}

// KR-2 (karar 15.12): "Yayında gizlenecek kelimeler" tek alan; yazılıp kaydedilen kelime OBS sayfasında yıldızlı, listede yokken aynen;
// "Varsayılana dön" listeyi silmez; alan pencereye sığar. (Adres süzgeci ve birleşme sunucuda: saldırı denemesi 53.)
async function kr2(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    var bosalsin = async function () { for (var i = 0; i < 450; i++) { if (i % 25 === 0) baglanti.gonder({ tip: "uyariIste" }); await u(200); if (UY.durum && !UY.durum.simdi && !UY.durum.sira) return; } hata.push("sıra boşalmadı"); };
    ayarGrup = "platform"; bolumAc("ayar", true); await bosalsin();
    var f = document.createElement("iframe"); f.id = "__uyariObs"; f.src = "mevcut/uyari.html?ekran=uyari&uyari=uyarilar";
    f.style.cssText = "position:fixed;left:-3000px;top:0;width:1920px;height:1080px"; document.body.appendChild(f);
    for (var j = 0; j < 30 && !(obs() && obs().getElementById("kutu")); j++) await u(150);
    await u(1000);
    var dugme = function (kok, y) { return dugmeler(kok).filter(function (d) { return d.textContent.trim() === T(y); })[0]; };
    var pencere = function () { return [].filter.call(document.querySelectorAll(".panel, .yan-panel, .p-yan, [role=dialog]"), gor).pop() || document.body; };
    var alan = function () { return [].filter.call(pencere().querySelectorAll("textarea"), function (g) { return gor(g) && g.placeholder === T("a.uyarilar.yasakliOrnek"); })[0]; };
    var kaydet = async function (v) {
      var a = alan(); if (!a) { hata.push("gizlenecek kelimeler alanı yok"); return; }
      var b = a.getBoundingClientRect(); if (b.left < 0 || b.right > innerWidth + 1) hata.push("alan taşıyor");
      a.value = v; a.dispatchEvent(new Event("input", { bubbles: true }));
      var s0 = UY.surum; dugme(pencere(), "a.ayarMenusu.kaydet").click();
      for (var i = 0; i < 30 && UY.surum === s0; i++) await u(150); await u(500);
    };
    var mesajGor = async function () {
      uyariDene("bagis"); for (var i = 0; i < 40; i++) { await u(100); var o = obsDurum(); if (o && o.acik) return obs().getElementById("mesaj").textContent; } return null;
    };
    var asil = T("sunucu.uyari.ornekMesaj"), kelime = asil.split(" ")[0];
    var m1 = await mesajGor(); if (m1 !== asil) hata.push("liste boşken mesaj aynen çıkmadı: " + m1);
    await bosalsin(); await u(700);
    dugme(null, "a.uyarilar.duzenle").click(); await u(1200);
    await kaydet(kelime.toLocaleUpperCase("tr") + ", baska");
    if (!UY.tanim || (UY.tanim.yasakli || []).length !== 2) hata.push("liste kaydedilmedi: " + JSON.stringify(UY.tanim && UY.tanim.yasakli));
    var m2 = await mesajGor(); if (m2 !== asil.replace(kelime, "*".repeat(kelime.length))) hata.push("kelime yayında yıldızlanmadı: " + m2);
    await bosalsin();
    dugme(null, "a.uyarilar.duzenle").click(); await u(1200);
    dugme(pencere(), "a.uyarilar.varsayilanaDon").click(); await u(1200);
    if (!alan() || alan().value.indexOf("baska") < 0) hata.push("'Varsayılana dön' kelime listesini sildi");
    await kaydet("");
    if (UY.tanim.yasakli.length) hata.push("liste boşaltılamadı");
    document.getElementById("__uyariObs").remove();
    return { hata: hata }; })()`, 200000);
  return !r ? "ölçülemedi" : r.hata.length ? r.hata.join(" | ") : true;
}

// KR-3 (16.12): OBS sayfası (window.obsstudio var) obsSourceActiveChanged olayını hiç almadıysa ses çalmadan önce programa "yayında mıyım"
// diye sorar; cevap "yayında" ise çalar, "değil" ya da bilinmiyorsa susar. Olay gelirse sormadan onun dediği olur. Mola ekranının zili de böyle.
async function kr3(k) {
  const r = await k.js(`(async function () { var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); }; var hata = [];
    async function sayfa(adres) {
      var f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-3000px;top:0;width:640px;height:360px"; f.src = adres; document.body.appendChild(f);
      for (var i = 0; i < 40 && !(f.contentWindow && f.contentWindow.yongaBildir); i++) await u(100);
      var w = f.contentWindow, asil = w.yongaBildir, d = { f: f, w: w, ses: 0, soru: [] };
      w.obsstudio = {}; w.AudioContext = function () { d.ses++; throw new Error("deneme"); }; w.webkitAudioContext = w.AudioContext;
      w.yongaBildir = function (m) { if (m.tip === "yayindaMi") d.soru.push(m.yol); else asil(m); };
      return d;
    }
    var olay = function (d, a) { d.w.dispatchEvent(new d.w.CustomEvent("obsSourceActiveChanged", { detail: { active: a } })); };
    var d = await sayfa("mevcut/uyari.html?ekran=uyari&uyari=uyarilar");
    d.w.yongaZil({ tur: "ikiTon" }); await u(50);
    if (d.ses) hata.push("durum bilinmiyorken cevap gelmeden çaldı");
    if (d.soru.length !== 1 || d.soru[0] !== "/mevcut/uyari.html?ekran=uyari&uyari=uyarilar") hata.push("programa sorulmadı: " + JSON.stringify(d.soru));
    d.w.yayindaCevap(null); if (d.ses) hata.push("bilinmiyor cevabında çaldı");
    d.w.yongaZil({ tur: "ikiTon" }); d.w.yayindaCevap(true); if (d.ses !== 1) hata.push("yayında cevabında çalmadı: " + d.ses);
    olay(d, false); d.w.yongaZil({ tur: "ikiTon" }); if (d.ses !== 1) hata.push("yayından çıkınca çaldı");
    olay(d, true); d.w.yongaZil({ tur: "ikiTon" }); if (d.ses !== 2) hata.push("yayına girince çalmadı");
    if (d.soru.length !== 2) hata.push("durum bilinirken de soruldu: " + d.soru.length);
    d.f.remove();
    d = await sayfa("mevcut/uyari.html?ekran=uyari&uyari=uyarilar");
    d.w.yongaZil({ tur: "ikiTon" }); d.w.yayindaCevap(false); if (d.ses) hata.push("arka plandaki ekran çaldı");
    d.f.remove();
    // Gerçek yol: sayfa → sunucu → cevap (kopya ortamın sahte OBS'inde böyle bir kaynak yok: cevap gelir, "bilinmiyor", ses yok)
    var f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-3000px;top:0;width:640px;height:360px"; f.src = "mevcut/uyari.html?ekran=uyari&uyari=uyarilar"; document.body.appendChild(f);
    for (var i = 0; i < 40 && !(f.contentWindow && f.contentWindow.yongaBildir); i++) await u(100);
    await u(800); var w = f.contentWindow, cevap = [], es = w.yayindaCevap, ses = 0; w.obsstudio = {}; w.AudioContext = function () { ses++; throw new Error("deneme"); };
    w.yayindaCevap = function (a) { cevap.push(a); es(a); };
    w.yongaZil({ tur: "ikiTon" }); for (var j = 0; j < 30 && !cevap.length; j++) await u(100);
    if (cevap.length !== 1 || cevap[0] !== null) hata.push("sunucudan beklenen cevap gelmedi: " + JSON.stringify(cevap));
    if (ses) hata.push("OBS'te olmayan kaynak çaldı");
    f.remove();
    // Mola ekranının zili
    d = await sayfa("mevcut/mola_ekrani.html?ekran=mola");
    d.w.tip = "mola"; d.w.calindi = false; d.w.ayar("mola").ses = true; d.w.bitis = Date.now() - 1000; clearTimeout(d.w.zamanlayici); d.w.tik(); await u(50);
    if (d.w.calindi === true) { if (d.soru.length !== 1) hata.push("mola zili sormadı: " + d.soru.length); d.w.yayindaCevap(true); if (d.ses !== 1) hata.push("mola zili çalmadı: " + d.ses); }
    else hata.push("mola süresi bitti ama zil denenmedi");
    d.f.remove();
    return { hata: hata }; })()`, 40000);
  return !r ? "ölçülemedi" : r.hata.length ? r.hata.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "KR-3 Ekran sesi: açık sahneye eklenen ekran da çalar, arka plandaki susar (bilgisayar)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kr3 },
  { ad: "KR-2 Uyarılar: yayında gizlenecek kelimeler yazılır, OBS sayfasında yıldızlanır, varsayılana dönünce kalır (bilgisayar)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kr2 },
  { ad: "PB-4b Uyarılar: kart, Dene, OBS sayfasında sırayla, düzenle / kaydet / varsayılana dön (bilgisayar)", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: pb4b },
  { ad: "PB-4bt Uyarılar: telefonda durum, düğme yok, sığar", cihaz: "telefon", birKez: true, calis: pb4bt },
] };
