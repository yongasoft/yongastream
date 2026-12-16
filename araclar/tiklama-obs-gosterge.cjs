// Z7 not 32 (13.12.2026): OBS durumu ekranlara şerit yazmaz, tek gösterge OBS simgesinin rengi (tiklama-senaryolar.cjs listesine ekler).
//   OG-1t telefon (360; dik ve yan): şerit yok, Panel merkezindeki OBS simgesi ve alt çubuğun orta çizgisi yeşil/kırmızı (aynı jeton),
//         sözü düğmenin adında; OBS kopuk da olsa düğmelere kalan yükseklik aynı. Düğme ayarının resim sırası tek ya da düzgün iki satır.
//   OG-2 bilgisayar: şerit ve Düzenleyici "Düğmeler" kartındaki durum satırı yok, sol menüdeki OBS simgesi renkli; OBS bölümünün kendi
//         boş durumu duruyor; "Kısayolları çek" listesinde yatay kaydırma yok.
const { uyu } = require("./pencere-ortak.cjs");

const HAZIRLA = `
  var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
  if (!window.__z5ws) { var __g = WebSocket.prototype.send; WebSocket.prototype.send = function () { window.__z5ws = this; return __g.apply(this, arguments); };
    baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = __g; }
  if (!window.__z5ws || typeof window.__z5ws.onmessage !== "function") return { hata: ["bağlantı yakalanamadı"] };
  var obsVer = async function (d) { window.__z5ws.onmessage({ data: JSON.stringify({ tip: "obs", durum: d }) }); await u(350); };
  var gor = function (e) { return !!e && e.getClientRects().length > 0; };
  var renk = function (ad) { var x = document.createElement("i"); x.style.color = "var(" + ad + ")"; document.body.appendChild(x); var c = getComputedStyle(x).color; x.remove(); return c; };
  var IYI = renk("--durum-simge-iyi"), KOTU = renk("--durum-simge-kotu"), hata = [];
  var simgeRengi = function (e) { var s = e && e.querySelector("svg .s-durum") || e && e.querySelector("svg > *"); return s ? getComputedStyle(s).fill : ""; };
  var resimSirasi = async function () {
      var nokta = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpKIwAAAABJRU5ErkJggg==";
      dugmePaneli({ yazi: "OG", simge: "yildiz", resim: nokta, renk: Parca.palet.renk("civit"), w: 1, h: 1, yaziBoyu: 13, gorev: { tur: "makroDurdur" }, id: "z7og" }); await u(500);
      var s = [].find.call(document.querySelectorAll(".p-resim-sec"), gor);
      if (!s) hata.push("düğme ayarında resim sırası yok");
      else {
        var sira = {}; [].forEach.call(s.querySelectorAll(".p-resim-on, .dugme"), function (x) { if (!gor(x)) return; var b = x.getBoundingClientRect(), y = Math.round((b.top + b.height / 2) / 10); sira[y] = (sira[y] || 0) + 1; });
        var l = Object.keys(sira).map(function (y) { return sira[y]; });
        if (l.length > 2 || (l.length === 2 && Math.min.apply(null, l) < 2)) hata.push("resim sırası düzensiz sarıyor (" + l.join("+") + ", genişlik " + Math.round(s.clientWidth) + ", parça " + [].map.call(s.querySelectorAll(".p-resim-on, .dugme"), function (x) { return Math.round(x.getBoundingClientRect().width); }).join("/") + ", ara " + getComputedStyle(s).columnGap + ")");
        if (s.scrollWidth > s.clientWidth + 1) hata.push("resim sırası yatay taşıyor");
      }
      panelKapat(); await u(300);
  };
  var seritYok = function (yer) { if (document.getElementById("kopukBant") || [].some.call(document.querySelectorAll(".p-durum-serit[data-konu=obs]"), gor)) hata.push(yer + ": OBS şeridi duruyor"); };
`;

async function og1t(k, yer, g) {
  const neden = [];
  for (const [w, h, ad] of [[360, g[1], "dik"], [780, 360, "yan"]]) {
    await k.olcu(w, h); await k.js(`window.dispatchEvent(new Event("resize")); true`); await uyu(400);
    const r = await k.js(`(async function () { ${HAZIRLA}
      var boy = {}, orta;
      for (var d of ["bagli", "kopuk"]) {
        var bek = d === "bagli" ? IYI : KOTU, soz = T(d === "bagli" ? "a.ortak.obsBagli" : "a.ortak.obsBagliDegil"), sinif = d === "bagli" ? "iyi" : "kotu";
        bolumAc("deck", true); await obsVer(d); seritYok(d);
        boy[d] = document.getElementById("bolum-deck").clientHeight;
        orta = document.querySelector("#altCubuk .p-ac-orta");
        if (!gor(orta)) hata.push("alt çubuk yok");
        else {
          if (getComputedStyle(orta.querySelector("i"), "::before").backgroundColor !== bek) hata.push(d + ": alt çubuğun orta çizgisi " + sinif + " renginde değil");
          if (getComputedStyle(orta.querySelector("i"), "::before").backgroundImage !== "none") hata.push(d + ": alt çubuğun orta çizgisi kesik");
          if ((orta.getAttribute("aria-label") || "").indexOf(soz) < 0) hata.push(d + ": orta düğmenin adı durumu söylemiyor");
        }
        panelMerkeziAc(); await u(350);
        var satir = [].find.call(document.querySelectorAll(".panel-merkezi .p-satir"), function (s) { return s.getAttribute("aria-label") === soz; });
        if (!satir) hata.push(d + ": Panel merkezinde OBS satırı durumu söylemiyor");
        else if (simgeRengi(satir.querySelector(".p-satir-on")) !== bek) hata.push(d + ": Panel merkezindeki OBS simgesi " + sinif + " renginde değil");
        if (document.querySelector(".p-durum-simge .s-cizik")) hata.push(d + ": OBS simgesinde çizik var");
        merkezKapat(); await u(300);
      }
      if (boy.bagli !== boy.kopuk) hata.push("OBS kopukken düğme alanı değişiyor (" + boy.bagli + " → " + boy.kopuk + ")");
      await resimSirasi();
      await obsVer("bagli");
      return { hata: hata }; })()`, 30000);
    if (!r || r.hata.length) neden.push(ad + ": " + (r ? r.hata.join("; ") : "ölçülemedi"));
  }
  await k.olcu(g[0], g[1]);
  return neden.length ? neden.join(" | ") : true;
}

async function og2(k) {
  const r = await k.js(`(async function () { ${HAZIRLA}
    await obsVer("kopuk");
    bolumAc("duzen", true); await u(500); seritYok("Düzenleyici");
    if ([].some.call(document.querySelectorAll("#bolum-duzen .p-durum[data-konu=obs]"), gor)) hata.push("Düzenleyici'de OBS durum satırı duruyor");
    var m = document.querySelector(document.body.classList.contains("pc-panel-gizli") ? 'nav.menu button[data-baslik="yayin"]' : 'nav.menu button[data-bolum="deck"]'); // KD S1: Yayın başlığında
    if (simgeRengi(m) !== KOTU) hata.push("sol menüdeki simge kırmızı değil");
    bolumAc("ekran", true); await u(250); seritYok("Ekranlar");
    bolumAc("obs", true); await u(250);
    if (![].some.call(document.querySelectorAll("#bolum-obs .p-durum[data-konu=obs] .dugme"), gor)) hata.push("OBS bölümünün boş durumu (söz + ayarlara git) yok");
    if (m.querySelector(".s-cizik")) hata.push("sol menüdeki simgede çizik var");
    await obsVer("bagli");
    if (simgeRengi(m) !== IYI) hata.push("sol menüdeki simge yeşil değil");
    bolumAc("deck", true); await resimSirasi();
    kisayolProgramSec(T("a.kisayollar.kisayollariCek"), kisayolSecimPenceresi); var l = null; // KD S6a-1: Kısayolları çek İşlevler → Programlar'da, aynı pencere
    for (var i = 0; i < 120 && !l; i++) { await u(100); var x = document.querySelector(".ks-liste"); if (x && x.querySelector(".p-satir, .bos-durum")) l = x; }
    if (!l) hata.push("Kısayolları çek listesi gelmedi");
    else if (l.scrollWidth > l.clientWidth) hata.push("Kısayolları çek listesinde yatay kaydırma (" + l.scrollWidth + " > " + l.clientWidth + ")");
    // Pencere kendi kapat()'ıyla kapanır: remove() pencere yığınında kayıt bırakıp sonraki Esc'leri yutuyor (DT Parça C1)
    [].forEach.call(document.querySelectorAll(".onay-perde, .p-pencere-perde"), function (p) { if (p.kapat) p.kapat(); else p.remove(); });
    bolumAc("ayar", true);
    return { hata: hata }; })()`, 40000);
  return !r || r.hata.length ? (r ? r.hata.join(" | ") : "ölçülemedi") : true;
}

// YM-4 (karar 15.12): kopan ya da açılışta bağlı olmayan OBS bağlanınca tek kısa "OBS bağlandı"; programın OBS'i açtığı yolda da bir kez;
// sayfa açılırken OBS zaten bağlıysa ve programla bağlantı kopup gelince çıkmaz. Telefonda bağlantı bildirimi yok (YM-4t).
async function ym4(k) {
  const p = k.durum().p, neden = [], telefon = await k.js(`document.body.classList.contains("uzak")`);
  const SAY = `BILDIRIMLER.filter(function (b) { return b.metin.indexOf(T("a.obs.obsBaglandi")) >= 0; }).length`;
  const r = await k.js(`(async function () { ${HAZIRLA}
    var soz = T("a.obs.obsBaglandi"), n = 0, sonuc = {}; Parca.bildirimDinle(function (m) { if (m === soz) n++; });
    var acilis = function (o) { window.__z5ws.onmessage({ data: JSON.stringify(Object.assign({ tip: "obsAciliyor" }, o)) }); };
    var olc = async function (ad, is) { obsBaglandiSon = 0; n = 0; await is(); sonuc[ad] = n; };
    await obsVer("bagli");
    await olc("bagliykenAyni", function () { return obsVer("bagli"); });
    await olc("kopBaglan", async function () { await obsVer("kopuk"); await obsVer("bagli"); var t = document.getElementById("toast"); sonuc.ekranda = !!t && t.classList.contains("acik") && t.textContent.indexOf(soz) >= 0; });
    await olc("programActi1", async function () { await obsVer("kopuk"); acilis({ acik: true, kalan: 5000 }); await obsVer("bagli"); acilis({ acik: false, ok: true }); await u(100); });
    await olc("programActi2", async function () { await obsVer("kopuk"); acilis({ acik: true, kalan: 5000 }); acilis({ acik: false, ok: true }); await obsVer("bagli"); });
    await olc("programlaKopma", async function () { window.__z5ws.close(); await u(300); document.dispatchEvent(new Event("visibilitychange"));
      for (var i = 0; i < 100 && !(baglanti.sunucuBagli && baglanti.kimlik); i++) await u(100); await u(700); delete window.__z5ws; sonuc.geldi = baglantiDurum; });
    return { hata: hata, sonuc: sonuc }; })()`, 40000);
  if (!r || r.hata.length) return r ? r.hata.join(" | ") : "ölçülemedi";
  const bek = { bagliykenAyni: 0, kopBaglan: telefon ? 0 : 1, ekranda: !telefon, programActi1: 1, programActi2: 1, programlaKopma: 0, geldi: "bagli" };
  for (const x in bek) if (r.sonuc[x] !== bek[x]) neden.push(x + ": " + r.sonuc[x] + " (beklenen " + bek[x] + ")");
  if (!telefon) {
    await k.js("location.reload(); true").catch(() => {}); await uyu(800);
    await p.bekle(`document.documentElement.classList.contains("hazir") && baglantiDurum === "bagli" && !!baglanti.kimlik`, 15000); await uyu(1000); await k.yardimci();
    if (await k.js(SAY)) neden.push("sayfa açılırken OBS zaten bağlıyken bildirim çıktı");
  }
  return neden.length ? neden.join(" | ") : true;
}

module.exports = { senaryolar: [
  { ad: "YM-4 OBS bağlanınca tek kısa bildirim, açılışta bağlıyken yok", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: ym4 },
  { ad: "YM-4t OBS bağlantı bildirimi telefonda bugünkü gibi", cihaz: "telefon", birKez: true, calis: ym4 },
  { ad: "OG-1t Telefon: OBS durumu simge renginde, şerit yok; resim sırası (360 dik, yan)", cihaz: "telefon", birKez: true, calis: og1t },
  { ad: "OG-2 Bilgisayar: şerit ve durum satırı yok, menü simgesi renkli; Kısayolları çek yatay kaymaz", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: og2 },
] };
