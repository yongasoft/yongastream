// Taşma denetiminin penceresi (npm run tasma-denetim): Electron'un gizli penceresi kopya sunucudaki arayüzü açar, her yeri
// birçok yazı boyu / genişlik / tema / köşe birleşiminde tarar. Kendi başına çalıştırılmaz; tasma-denetim.mjs başlatır
// (adresler kopya-ortam.mjs'den KOPYA_*, sonuç dosyası ortam değişkeniyle: TASMA_CIKTI, TASMA_RESIM, TASMA_DIL; ortak düzenek pencere-ortak.cjs).
// Genişlik Chromium'un cihaz taklidiyle (DevTools'taki gibi) verilir; telefon geçişinde dokunmatik ekran da taklit edilir
// (pointer: coarse). Gerçek tuş/fare yok: yerler sayfanın kendi işlevleriyle açılır, pencere Esc olayıyla kapanır.
const fs = require("node:fs");
const path = require("node:path");
const { app, uyu, zamanli, HAZIR, SAGLIK, uygulamaKur, pencereAc, olcuVer, cihazAc } = require("./pencere-ortak.cjs");

const CIKTI = process.env.TASMA_CIKTI, RESIM = process.env.TASMA_RESIM || "";
const DIL = process.env.TASMA_DIL || "tr";
// İlerleme (takılırsa nerede kaldığı görünsün): sonuç dosyasının yanına
const ilerleme = (m) => { try { fs.appendFileSync(CIKTI + ".ilerleme", new Date().toISOString().slice(11, 19) + " " + m + "\n"); } catch { /* önemsiz */ } };
const sonuc = { adimlar: [], bulgular: [], taranan: 0, birlesimSayisi: 0, cihazlar: [], hata: "" };
const adim = (ad, ok, bilgi = "") => sonuc.adimlar.push({ ad, ok: !!ok, bilgi: String(bilgi) });

const YAZI = [["Normal", "1"], ["Büyük", "1.15"], ["Çok büyük", "1.3"]];
const GENIS = [[360, 780], [768, 1024], [1366, 900]];
// [yazı, genişlik, tema, köşe]: önce bütün yazı × genişlik (koyu, orta), sonra en zor durumda tema × köşe
const BIRLESIM = [];
for (const y of YAZI) for (const g of GENIS) BIRLESIM.push([y, g, "koyu", "orta"]);
for (const t of ["koyu", "acik"]) for (const k of ["keskin", "orta", "yuvarlak"]) if (!(t === "koyu" && k === "orta")) BIRLESIM.push([YAZI[2], GENIS[0], t, k]);
// Hızlı deneme (TASMA_HIZLI=1): sadece en zor birleşim
if (process.env.TASMA_HIZLI) BIRLESIM.splice(0, BIRLESIM.length, [YAZI[2], GENIS[0], "koyu", "orta"]);
// Görsel karşılaştırma (TASMA_GORSEL=1, npm run gorsel-denetim): Normal yazı, Keskin köşe, bütün temalar; bilgisayar 1366, telefon 360;
// her yerin görüntüsü alınır, hareketler durdurulur ve canlı değerler (CPU/RAM, açık programlar; uygulamada data-canli işaretli: parmak izi, QR, son bağlantı saati) gizlenir (kare kare aynı çıksın)
const GORSEL = !!process.env.TASMA_GORSEL;
if (GORSEL) BIRLESIM.splice(0, BIRLESIM.length, ...["koyu", "oled", "gece", "acik"].map((t) => [YAZI[0], null, t, "keskin"]));
// Ekran görüntüsü alınan birleşimler (--resim): en zor ve en rahat
const RESIMLI = (y, g, t, k) => GORSEL || k === "orta" && t === "koyu" && ((y[1] === "1.3" && g[0] === 360) || (y[1] === "1" && g[0] === 1366) || (y[1] === "1.3" && g[0] === 768));

// Sayfada çalışır: taşan öğeler. Kural tasma-denetim.mjs başında.
const TARA = `(function () {
  var W = innerWidth, l = [], de = document.documentElement;
  if (de.scrollWidth > W + 1) l.push({ oge: "html", neden: "sayfa yana kayıyor", fark: de.scrollWidth - W });
  function ad(e) {
    var s = e.tagName.toLowerCase(); if (e.id) s += "#" + e.id;
    var c = (typeof e.className === "string" ? e.className : (e.className && e.className.baseVal) || "").trim().split(/\\s+/).filter(Boolean).slice(0, 3);
    if (c.length) s += "." + c.join(".");
    return s;
  }
  function yol(e) { var p = [], x = e; for (var i = 0; i < 4 && x && x !== document.body; i++, x = x.parentElement) { p.unshift(ad(x)); if (x.id) break; } return p.join(" > "); }
  function metin(e) { for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return n.nodeValue.trim(); return ""; }
  function kirpici(e) { for (var x = e.parentElement; x && x !== de && x !== document.body; x = x.parentElement) { var s = getComputedStyle(x); if (s.overflowX !== "visible" || s.contain.indexOf("paint") >= 0) return x; } return null; }
  var ATLA = /^(INPUT|SELECT|TEXTAREA|IMG|CANVAS|VIDEO|IFRAME|OPTION|BR)$/;
  var hepsi = document.body.querySelectorAll("*");
  for (var i = 0; i < hepsi.length; i++) {
    var e = hepsi[i], tag = e.tagName.toUpperCase();
    if (ATLA.test(tag) || e.closest("script,style,template,#kayitlar,[aria-hidden=true]") || (e.ownerSVGElement)) continue;
    var r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    var cs = getComputedStyle(e);
    if (cs.visibility === "hidden" || cs.opacity === "0" || e.closest(".p-okuyucu")) continue; // sadece ekran okuyucuya (görünmez)
    if (r.right <= 0 || r.left >= W) continue; // tamamen ekran dışı: kapalı çekmece, kayan şeridin görünmeyen kısmı
    var y = metin(e), klamp = cs.webkitLineClamp && cs.webkitLineClamp !== "none", ucnokta = cs.textOverflow === "ellipsis";
    if (y && tag !== "SVG") {
      // Yazı kutusundan geniş: görünürse dışarı taşar, gizliyse "…" olmadan kesilir
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && !ucnokta && !klamp && cs.overflowX !== "auto" && cs.overflowX !== "scroll")
        l.push({ oge: yol(e), neden: cs.overflowX === "visible" ? "yazı kutusundan taşıyor" : "yazı \\u2026 olmadan kesiliyor", fark: e.scrollWidth - e.clientWidth, yazi: y.slice(0, 40) });
      else if ((cs.overflowY === "hidden" || cs.overflowY === "clip") && e.scrollHeight > e.clientHeight + 2 && !klamp)
        l.push({ oge: yol(e), neden: "yazı alttan kesiliyor", fark: e.scrollHeight - e.clientHeight, yazi: y.slice(0, 40) });
    }
    // Kutusunun dışına yarım çıkan öğe (kaydırılan şeridin içi sayılmaz)
    var k = cs.position === "fixed" ? null : kirpici(e), sol = 0, sag = W;
    if (k) {
      var ks = getComputedStyle(k);
      if (ks.overflowX === "auto" || ks.overflowX === "scroll") continue;
      var kr = k.getBoundingClientRect(); sol = Math.max(0, kr.left + k.clientLeft); sag = Math.min(W, kr.left + k.clientLeft + k.clientWidth);
    }
    if (r.right > sag + 1.5 || r.left < sol - 1.5) {
      // Odak halkası, gölge, süs (kendi kutusu çok küçük ve yazısız) değil; görünen içerik
      if (!y && !e.querySelector("*") && r.width < 12) continue;
      l.push({ oge: yol(e), neden: k ? "kutusunun dışına çıkıyor (kesiliyor)" : "ekranın dışına çıkıyor", fark: Math.round(Math.max(r.right - sag, sol - r.left)), yazi: (y || e.textContent || "").trim().slice(0, 40) });
    }
  }
  // Aynı öğenin içindekiler için tekrar yazma: en üstteki yeter
  return l;
})()`;

// Aynı sorun birçok yerde/birleşimde tekrarlanırsa tek satır (ilk görüldüğü yer)
const saglikGorulen = new Set();
function saglikBulgusu(cihaz, yer, metin) {
  const k = cihaz + " " + metin.slice(0, 300);
  if (saglikGorulen.has(k)) return;
  saglikGorulen.add(k);
  adim(`${cihaz} ${yer}: bölüm sağlığı`, false, metin.slice(0, 600));
}
let konsol = [];

async function cihazTara(p, cihaz) {
  const js = (k) => p.js(k);
  const bekle = (k, ms) => p.bekle(k, ms);
  const tel = cihaz === "telefon";
  const olcu = (g, h) => olcuVer(p, g, h, tel);
  const acildi = await cihazAc(p, cihaz, GENIS[0][0], GENIS[0][1], ilerleme);
  adim(`${cihaz}: arayüz açıldı`, acildi);
  if (!acildi) return;
  sonuc.cihazlar.push(cihaz);
  // İlk açılış karşılaması bu cihazda görülmüş sayılır (aşağıda ayrıca pencere olarak taranır)
  // Açılışta (ilk çizimde) kayda düşen hata ve konsol hatası
  try { const s = await js(SAGLIK); for (const h of s.hatalar) saglikBulgusu(cihaz, "açılış", "kayıtta hata: " + h); for (const b of s.isaret) saglikBulgusu(cihaz, "açılış", "\"bölüm açılamadı\" işareti: #" + b); } catch (h) { saglikBulgusu(cihaz, "açılış", "sağlık yoklaması çalışmadı: " + h.message); }
  for (const m of konsol.splice(0)) saglikBulgusu(cihaz, "açılış", "konsol hatası: " + m);
  // Kullanıcının verisiyle açılış (H. 0.5.2): tema rengi seçili ayarlar bu cihazda kayıtlıyken sayfa yeniden yüklenir. Varsayılan
  // veriyle açılışta çalışmayan yollar (ör. temaUygula'nın yükleme sırasında başka dosyadaki işlevi çağırması) burada patlar.
  await js(`(function () { localStorage.setItem("yongastream_dil", ${JSON.stringify(DIL)}); return true; })()`); // bu cihazın dil seçimi: yeniden yüklemede uygulanır
  await js(`(function () { var v = JSON.parse(JSON.stringify(V)); v.ekranlar = v.ekranlar || {}; v.ekranlar.genel = v.ekranlar.genel || {};
    v.ekranlar.genel.renk = "#FF2D55"; v.ekranlar.genel.renkSecildi = true; localStorage.setItem("yongastream_v1", JSON.stringify(v));
    var yaz = Storage.prototype.setItem; Storage.prototype.setItem = function (a) { if (a !== "yongastream_v1") return yaz.apply(this, arguments); }; // sayfa kapanırken eskisini yazmasın
    return true; })()`); // tasarim-istisna: deneme verisi (kullanıcının seçebileceği renk)
  // Aynı adres yeniden yüklenir (bilgisayarda #yerel= ile yüklemek sadece adres parçası değişimi sayılır, sayfa yenilenmez)
  p.webContents.reload(); await uyu(1500);
  const yeniden = await bekle(HAZIR + (tel ? " && !baglanti.kimlik.yerel" : " && baglanti.kimlik.yerel"));
  adim(`${cihaz}: tema rengi seçiliyken yeniden açıldı`, yeniden);
  if (!yeniden) return;
  await uyu(500);
  const etkin = await js("Dil.aktif()");
  adim(`${cihaz}: arayüz dili ${DIL}`, etkin === DIL, "etkin dil: " + etkin);
  const ad2 = "açılış (tema rengi seçili)";
  try { const s = await js(SAGLIK); for (const h of s.hatalar) saglikBulgusu(cihaz, ad2, "kayıtta hata: " + h); for (const b of s.isaret) saglikBulgusu(cihaz, ad2, "\"bölüm açılamadı\" işareti: #" + b); } catch (h) { saglikBulgusu(cihaz, ad2, "sağlık yoklaması çalışmadı: " + h.message); }
  for (const m of konsol.splice(0)) saglikBulgusu(cihaz, ad2, "konsol hatası: " + m);
  await js(`(function () { try { localStorage.setItem("yongastream_karsilama_v1", "tasma"); } catch (e) {} var k = document.getElementById("karsilama"); if (k) k.classList.add("gizli"); return true; })()`);

  for (const [y, g0, tema, kose] of BIRLESIM) {
    const g = g0 || (cihaz === "telefon" ? GENIS[0] : GENIS[2]);
    const birlesim = `${y[0]} · ${g[0]}px · ${tema === "acik" ? "açık" : tema} · ${kose}`;
    sonuc.birlesimSayisi++;
    ilerleme(cihaz + " · " + birlesim);
    await olcu(g[0], g[1]);
    await js(`(function () {
      try { localStorage.setItem("yongastream_yazi", "${y[1]}"); localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {}
      yaziUygula(); zeminUygula();
      if (!V.gorunum) V.gorunum = {}; V.gorunum.kose = "${kose}"; koseUygula();
      window.dispatchEvent(new Event("resize")); return true;
    })()`);
    if (GORSEL) await js(`(function () { if (document.getElementById("gorsel-dur")) return true; var s = document.createElement("style"); s.id = "gorsel-dur";
      s.textContent = "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; } .p-gc-gostergeler, .p-gc-programlar, .p-widgetler, [data-canli] { visibility: hidden !important; }"; document.head.appendChild(s); return true; })()`);
    await uyu(250);
    // Gezilecek yerler: menüdeki bölümler, Düzenleyici bölümleri, Ayarlar sekmeleri; sonra açılan pencereler
    const yerler = await js(`(function () {
      var l = [];
      ["deck", "ekran", "obs", "mikser"].forEach(function (b) { var m = document.getElementById("bolum-" + b); if (m) l.push([b, 'bolumAc("' + b + '", true)']); });
      if (!document.body.classList.contains("uzak") && typeof DZ_BOLUMLERI !== "undefined") DZ_BOLUMLERI.forEach(function (d) { (d.id === "kutuphane" ? KUT_KARTLARI : [""]).forEach(function (kt) { l.push(["duzen/" + d.id + (kt ? "/" + kt : ""), 'bolumAc("duzen", true); dzBolumAc("' + d.id + '"' + (kt ? ', false, "' + kt + '"' : "") + ')']); }); });
      ayarSekmeleri().forEach(function (x) { l.push(["ayar/" + x[0], x[0] === "hata" ? 'bolumAc("hata", true)' : 'ayarGrup = "' + x[0] + '"; bolumAc("ayar", true)']); });
      // Yayın'ın altındaki Ayarlar grupları (KD S4; bilgisayar): Platformlar, Sohbet komutları
      if (!document.body.classList.contains("uzak") && typeof YAYIN_AYAR_GRUPLARI !== "undefined") YAYIN_AYAR_GRUPLARI.forEach(function (g) { l.push(["ayar/" + g, 'ayarGrup = "' + g + '"; bolumAc("ayar", true)']); });
      // Rehber'deki canlı gösterim (M): madde kapalıyken çizilmez; açılıp oynatıcı da taranır
      if (document.getElementById("r-gosterim")) l.push(["ayar/rehber · gösterim", 'ayarGrup = "rehber"; bolumAc("ayar", true); var gd = document.getElementById("r-gosterim"); gd.open = true; gd.scrollIntoView({ block: "start" })']);
      // Çoklu yayın (U 3. adım): açık kart; platform listesi (iki örnek satır, sadece bu ekranda çizilir, sunucuya gitmez) + ekleme kutusu
      if (typeof cokluYayinCiz === "function") l.push(["ayar/baglanti · çoklu yayın", 'ayarGrup = document.body.classList.contains("uzak") ? "baglanti" : "platform"; bolumAc("ayar", true); cyAcik = true; cyForm = "yeni"; cyTaslak = null;'
        + ' CY = Object.assign({ sifreleme: true, enCok: 10, gelenKbps: 15300, hata: "", obsSunucu: "rtmp://127.0.0.1:1935/yonga", obsAnahtar: "0123456789abcdef" }, CY, { acik: true, durum: "hedefeBagli", gidenKbps: 15200, hedefler: ['
        + '{ id: "a1", ad: "", sunucu: "fa723fc1b171.global-contribute.live-video.net", guvenli: true, acik: true, durum: "bagli", hata: "", gidenKbps: 7600, adres: "rtmps://x/", anahtarVar: true },'
        + '{ id: "a2", ad: "Uzun bir platform adı örneği burada", sunucu: "live.ornek.tv", guvenli: false, acik: false, durum: "hata", hata: "Platform yayını reddetti (yayın anahtarını kontrol et)", gidenKbps: 0, adres: "rtmp://x/app", anahtarVar: true }] });'
        + ' cokluYayinCiz(); document.getElementById("cokluYayinIcerik").scrollIntoView({ block: "start" })']);
      l.push(["pencere/Panel merkezi", 'bolumAc("deck", true); panelMerkeziAc()']);
      if (typeof karsilamaGoster === "function") l.push(["pencere/Karşılama", "karsilamaGoster()"]);
      var d = (V.sayfalar[0] || { dugmeler: [] }).dugmeler[0];
      if (d && !document.body.classList.contains("uzak")) l.push(["pencere/Düğme ayarı", 'bolumAc("deck", true); dugmePaneli(V.sayfalar[0].dugmeler[0])']);
      // Topuz ayarı yan paneli (Z-15): çok seçenekli "Çevirince" seçimi panelden taşmamalı
      if (!document.body.classList.contains("uzak") && typeof topuzAtamaAc === "function" && typeof TOPUZ_TANIM !== "undefined" && TOPUZ_TANIM.profiller && TOPUZ_TANIM.profiller.length) {
        var tp = TOPUZ_TANIM.profiller[1] || TOPUZ_TANIM.profiller[0];
        l.push(["pencere/Topuz ayarı", 'bolumAc("duzen", true); dzBolumAc("makrolar"); topuzAtamaAc(1, ' + JSON.stringify(tp.id) + ')']);
      }
      // Kendi sahne şablonu (K): tuval düzenleyici yan panelde (araç satırı, tuval, hazırdan başla)
      if (!document.body.classList.contains("uzak") && typeof sablonDuzenleyici === "function") l.push(["pencere/Kendi sahne şablonu", 'bolumAc("obs", true); sablonDuzenleyici(null)']);
      return l;
    })()`);
    for (const [yer, kod] of yerler) {
      try { await js(kod + "; true"); } catch (h) { adim(`${cihaz} ${yer}: açıldı`, false, h.message); continue; }
      await uyu(yer.startsWith("pencere/") ? 500 : 300);
      let l = [];
      try { l = await js(TARA); } catch (h) { adim(`${cihaz} ${yer}: tarandı`, false, h.message); }
      sonuc.taranan++;
      // Geliştirirken: TASMA_INCELE="ifade" her yerde sayfada çalışır, sonucu adımlara yazılır (tasma-denetim --incele "…")
      if (process.env.TASMA_INCELE) { try { adim(`${cihaz} ${yer}: incele`, false, JSON.stringify(await js(process.env.TASMA_INCELE)).slice(0, 1500)); } catch (h) { adim(`${cihaz} ${yer}: incele`, false, h.message); } }
      for (const b of l) sonuc.bulgular.push({ cihaz, yer, birlesim, ...b });
      // Bölüm sağlığı (H. 0.5.2): görünen "Bu bölüm açılamadı" işareti, kayda düşen yeni hata ve OBS bağlıyken Mikser'in
      // "OBS bağlı değil" demesi KALDI sayılır (taşma denetimi her yeri açtığı için en geniş yoklama burası)
      try {
        const s = await js(SAGLIK);
        for (const h of s.hatalar) saglikBulgusu(cihaz, yer, "kayıtta hata: " + h);
        for (const b of s.isaret) saglikBulgusu(cihaz, yer, "\"bölüm açılamadı\" işareti: #" + b);
        if (s.mikserYanlis) saglikBulgusu(cihaz, yer, "OBS bağlıyken Mikser \"OBS bağlı değil\" diyor");
      } catch (h) { saglikBulgusu(cihaz, yer, "sağlık yoklaması çalışmadı: " + h.message); }
      for (const m of konsol.splice(0)) saglikBulgusu(cihaz, yer, "konsol hatası: " + m);
      if (RESIM && RESIMLI(y, g, tema, kose)) {
        try {
          p.webContents.invalidate(); await uyu(150);
          const r = await zamanli(p.webContents.capturePage(), 5000, "ekran görüntüsü");
          const ad = GORSEL ? `${cihaz}-${tema}-${yer.replace(/[\/ ]+/g, "_")}.png` : `${cihaz}-${g[0]}-${y[1].replace(".", "")}-${yer.replace(/[\\/ ]+/g, "_")}.png`;
          fs.writeFileSync(path.join(RESIM, ad), r.toPNG());
        } catch { /* görüntü alınamadı: önemsiz */ }
      }
      if (yer.startsWith("pencere/")) {
        await js(`(function () { for (var i = 0; i < 3; i++) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); if (typeof merkezKapat === "function") merkezKapat(); var k = document.getElementById("karsilama"); if (k) k.classList.add("gizli"); return true; })()`);
        await uyu(300);
      }
    }
  }
  if (tel) await dokunmatikPaneli(p);
  if (tel) await pencerelerPaneli(p);
}

// Pencereler paneli (iş kartı L): telefon dik (360×780), yan (780×360) ve tablet (768×1024), Çok büyük yazı, koyu ve açık temada taşma yok;
// sahte listedeki (tasma-denetim.mjs sahtePencereler) üç ekran yan yana, programlar kendi ekranının altında, Başlat listesi altta.
// Panel sayfası yoksa sadece bu penceredeki V'ye eklenir (sunucuya kaydedilmez).
const PN_AC = `(function () {
  var p = V.sayfalar.filter(function (x) { return x.tur === "pencereler"; })[0];
  if (!p) { p = { id: "tasmaPencereler", ad: "Pencereler", tur: "pencereler", simge: "ekran", dugmeler: [] }; V.sayfalar.push(p); }
  bolumAc("deck", true); aktifSayfa = p.id; deckCiz(); return true; })()`;
const PN_OLC = `(function () {
  var k = document.querySelector(".p-pencereler"); if (!k) return null;
  var ekranlar = [].map.call(k.querySelectorAll(".p-pn-ekran"), function (e) { return { ad: e.querySelector("h2").textContent, programlar: [].map.call(e.querySelectorAll(".p-panel-oge span"), function (s) { return s.textContent; }) }; });
  var b = k.querySelector(".p-pn-baslat");
  return { ekranlar: ekranlar, baslat: b ? [].map.call(b.querySelectorAll(".p-panel-oge span"), function (s) { return s.textContent; }) : [] }; })()`;
async function pencerelerPaneli(p) {
  const js = (k) => p.js(k);
  let olc = null;
  for (const [yon, g, h, tema] of [["dik", 360, 780, "koyu"], ["yan", 780, 360, "koyu"], ["tablet", 768, 1024, "koyu"], ["dik", 360, 780, "acik"]]) {
    await olcuVer(p, g, h, true);
    await js(`(function () { localStorage.setItem("yongastream_yazi", "1.3"); localStorage.setItem("yongastream_tema", "${tema}"); yaziUygula(); zeminUygula(); window.dispatchEvent(new Event("resize")); return true; })()`);
    await uyu(300);
    try { await js(PN_AC); } catch (h) { adim(`telefon pencereler paneli (${yon}): açıldı`, false, h.message); continue; }
    // Liste sunucudan gelir (widgetIste → widget); gelene kadar bekle
    for (let i = 0; i < 30; i++) { olc = await js(PN_OLC); if (olc && olc.ekranlar.length) break; await uyu(200); }
    await uyu(300);
    const yer = `deck/pencereler paneli (${yon})`, birlesim = `Çok büyük · ${g}×${h} · ${tema === "acik" ? "açık" : tema}`;
    ilerleme("telefon · " + yer + " · " + tema);
    let l = [];
    try { l = await js(TARA); } catch (h) { adim(`telefon ${yer}: tarandı`, false, h.message); }
    sonuc.taranan++;
    for (const b of l) sonuc.bulgular.push({ cihaz: "telefon", yer, birlesim, ...b });
    try { const s = await js(SAGLIK); for (const x of s.hatalar) saglikBulgusu("telefon", yer, "kayıtta hata: " + x); for (const b of s.isaret) saglikBulgusu("telefon", yer, "\"bölüm açılamadı\" işareti: #" + b); } catch (x) { saglikBulgusu("telefon", yer, "sağlık yoklaması çalışmadı: " + x.message); }
    for (const m of konsol.splice(0)) saglikBulgusu("telefon", yer, "konsol hatası: " + m);
    if (RESIM) {
      try { p.webContents.invalidate(); await uyu(150); const r = await zamanli(p.webContents.capturePage(), 5000, "ekran görüntüsü"); fs.writeFileSync(path.join(RESIM, `telefon-pencereler-${yon}-${tema}.png`), r.toPNG()); } catch { /* önemsiz */ }
    }
  }
  const e = olc && olc.ekranlar || [];
  adim("Pencereler paneli: üç ekran yan yana, programlar kendi ekranında, Başlat listesi altta",
    e.length === 3 && e[0].programlar.length === 3 && e[1].programlar.join() === "Kurgu,Müzik" && !e[2].programlar.length && olc.baslat.length === 2, JSON.stringify(olc));
}


// Tam ekran dokunmatik yüzey paneli (iş kartı E; "yatayda 3×2 kutu küçülüyor"): telefon dik (360×780) ve yan (780×360) tutulurken,
// Çok büyük yazıda, klavye kapalı ve açıkken taşma yok; yüzey iki yönde de küçülmüyor; E3: yüzey bütün panel, tek klavye düğmesi üstünde.
// Panel sayfası yoksa sadece bu penceredeki V'ye eklenir (sunucuya kaydedilmez).
const DP_AC = `(function () {
  var p = V.sayfalar.filter(function (x) { return x.tur === "dokunmatik"; })[0];
  if (!p) { p = { id: "tasmaDokunmatik", ad: "Dokunmatik yüzey", tur: "dokunmatik", simge: "dokunmatik", dugmeler: [] }; V.sayfalar.push(p); }
  bolumAc("deck", true); aktifSayfa = p.id; deckCiz(); return true; })()`;
const DP_OLC = `(function () {
  var k = document.querySelector(".p-dokunmatik-panel"); if (!k) return null;
  var r = function (e) { var b = e.getBoundingClientRect(); return { x: b.left, y: b.top, g: b.width, h: b.height }; };
  var d = k.querySelector(".p-dp-klavye");
  return { W: innerWidth, H: innerHeight, panel: r(k), yuzey: r(k.yuzey), klavye: d ? r(d) : null, dugme: k.querySelectorAll("button").length }; })()`;
async function dokunmatikPaneli(p) {
  const js = (k) => p.js(k), olc = {};
  for (const [yon, g, h] of [["dik", 360, 780], ["yan", 780, 360]]) {
    await olcuVer(p, g, h, true);
    await js(`(function () { localStorage.setItem("yongastream_yazi", "1.3"); localStorage.setItem("yongastream_tema", "koyu"); yaziUygula(); zeminUygula(); window.dispatchEvent(new Event("resize")); return true; })()`);
    await uyu(300);
    try { await js(DP_AC); } catch (h) { adim(`telefon dokunmatik paneli (${yon}): açıldı`, false, h.message); continue; }
    await uyu(400);
    for (const klavye of [false, true]) {
      const yer = `deck/dokunmatik paneli (${yon}${klavye ? ", klavye açık" : ""})`, birlesim = `Çok büyük · ${g}×${h} · koyu`;
      ilerleme("telefon · " + yer);
      await js(`(function () { var k = document.querySelector(".p-dokunmatik-panel"); if (k) k.classList.toggle("klavye-acik", ${klavye}); return true; })()`);
      await uyu(200);
      let l = [];
      try { l = await js(TARA); } catch (h) { adim(`telefon ${yer}: tarandı`, false, h.message); }
      sonuc.taranan++;
      for (const b of l) sonuc.bulgular.push({ cihaz: "telefon", yer, birlesim, ...b });
      try { const s = await js(SAGLIK); for (const x of s.hatalar) saglikBulgusu("telefon", yer, "kayıtta hata: " + x); for (const b of s.isaret) saglikBulgusu("telefon", yer, "\"bölüm açılamadı\" işareti: #" + b); } catch (x) { saglikBulgusu("telefon", yer, "sağlık yoklaması çalışmadı: " + x.message); }
      for (const m of konsol.splice(0)) saglikBulgusu("telefon", yer, "konsol hatası: " + m);
      if (RESIM) {
        try { p.webContents.invalidate(); await uyu(150); const r = await zamanli(p.webContents.capturePage(), 5000, "ekran görüntüsü"); fs.writeFileSync(path.join(RESIM, `telefon-dokunmatik-${yon}${klavye ? "-klavye" : ""}.png`), r.toPNG()); } catch { /* önemsiz */ }
      }
    }
    await js(`(function () { var k = document.querySelector(".p-dokunmatik-panel"); if (k) k.classList.remove("klavye-acik"); return true; })()`);
    olc[yon] = await js(DP_OLC);
  }
  const oran = (o) => (o.yuzey.g * o.yuzey.h) / (o.W * o.H), yuzde = (x) => Math.round(x * 100);
  adim("Dokunmatik panel: dik ve yan açıldı", !!olc.dik && !!olc.yan);
  if (!olc.dik || !olc.yan) return;
  const d = oran(olc.dik), y = oran(olc.yan);
  adim("Dokunmatik panel: yüzey iki yönde de küçülmüyor", d >= 0.4 && y >= 0.4 && y >= d * 0.75, `yüzey ekranın %${yuzde(d)}'i (dik), %${yuzde(y)}'i (yan)`);
  // E3: yüzey panelin neredeyse hepsi; tek klavye düğmesi yüzeyin üstünde (alan çalmaz), başka düğme yok
  const ic = (o) => o.klavye && o.klavye.x >= o.yuzey.x - 1 && o.klavye.y >= o.yuzey.y - 1 && o.klavye.x + o.klavye.g <= o.yuzey.x + o.yuzey.g + 1 && o.klavye.y + o.klavye.h <= o.yuzey.y + o.yuzey.h + 1;
  const tam = (o) => (o.yuzey.g * o.yuzey.h) / (o.panel.g * o.panel.h) >= 0.97;
  adim("Dokunmatik panel: yüzey bütün panel, tek klavye düğmesi yüzeyin üstünde (dik ve yan)", ic(olc.dik) && ic(olc.yan) && tam(olc.dik) && tam(olc.yan) && olc.dik.dugme === 1 && olc.yan.dugme === 1,
    JSON.stringify({ dik: olc.dik, yan: olc.yan }));
}

async function calis() {
  if (RESIM) fs.mkdirSync(RESIM, { recursive: true });
  for (const cihaz of ["bilgisayar", "telefon"]) {
    if (cihaz === "telefon" && !process.env.KOPYA_TEL) { adim("telefon: ev ağı adresi yok, telefon geçişi yapılamadı", false); continue; }
    // Gizli pencere de her karede çizilsin (yoksa ekran görüntüsü eski kareyi verir); konsol hataları bölüm sağlığına girer
    const p = pencereAc();
    konsol = p.konsol;
    p.webContents.on("did-fail-load", (o, kod, aciklama, adres) => ilerleme(cihaz + ": yüklenemedi " + kod + " " + aciklama + " " + adres));
    try { await cihazTara(p, cihaz); } finally { p.destroy(); }
  }
}

uygulamaKur().then(async () => {
  const z = setTimeout(() => { sonuc.hata = "zaman aşımı (12 dk)"; bitir(); }, 720000);
  try { await calis(); } catch (h) { sonuc.hata = String(h && h.stack || h); }
  clearTimeout(z);
  bitir();
});
function bitir() {
  try { fs.writeFileSync(CIKTI, JSON.stringify(sonuc)); } catch { /* tasma-denetim "sonuç yok" der */ }
  app.exit(0);
}
