// Tıklama bekçisinin Rehber yol tarifi senaryosu (KD S9: isler/KD-kategori-duzeni.md "Bitti sayılır: S9 Rehber yol tarifleri"; tiklama-senaryolar.cjs listesine ekler).
//   KD-S9   bilgisayar: Rehber'deki yol tariflerinin her biri sol menüden tıklanarak izlenir; varılan sayfada tarifin adını verdiği kart, öbek
//           ya da düğme yazısıyla görünür · Rehber'de (tr ve en) eski "Düzenleyici → …" yolu kalmamış.
//   KD-S9t  telefon: telefona yazılan yollar (Ayarlar'ın sekmeleri, Panel merkezi) telefonda aynı adla görünür.
//   S9_DOK=<dosya> verilirse ziyaret edilen her sayfanın görünen başlık ve düğme yazıları dosyaya yazılır (yol tarifini yazarken bakmak için).
// Kopya ortamdadır; açılan pencereler kapatılır, hiçbir şey kaydedilmez.
const fs = require("fs");
const { uyu } = require("./pencere-ortak.cjs");
const { menudenAc } = require("./tiklama-yardimci.cjs");

const GOR = `function (e) { return !!e && e.getClientRects().length > 0 && !e.closest("[hidden]"); }`;
// Sayfada görünen başlık, öbek ve düğme yazıları
const YAZILAR = `(function () { var gor = ${GOR}, s = {};
  [].forEach.call(document.querySelectorAll("main h1, main h2, main h3, main h4, main summary, main legend, main button, main label, main .kart-baslik, .pencere h2, .pencere h3, .pencere button, .pencere label, dialog h2, dialog button, dialog label"), function (e) {
    if (!gor(e)) return; var t = (e.getAttribute("aria-label") && !e.textContent.trim() ? e.getAttribute("aria-label") : e.textContent).replace(/\\s+/g, " ").trim();
    if (/^H[1-4]$/.test(e.tagName) || e.tagName === "SUMMARY") t = "#" + t; if (t && t.length < 70) s[t] = 1; });
  return Object.keys(s); })()`;

// [başlık, alt madde (kimlik), sayfada görünmesi gereken yazılar (dil anahtarı ya da düz yazı)]. Yazılar Rehber'in o sayfa için verdiği
// kart, öbek, sekme ve düğme adlarıdır (kopya ortamın boş verisinde görünenler); sayfanın görünen yazısında aranır.
const YOLLAR = [
  ["yayin", "obs", ["a.obs.sahneEkle", "a.obs.kameralarim"]],
  ["yayin", "mikser", ["Voicemeeter"]],
  ["yayin", "ekran", ["a.ayarMenusu.kayanBant", "a.ekranlar.sosyalBant", "a.ekranlar.temaVeLogo", "a.ekranlar.obsEEkle"]],
  ["yayin", "yayinEkranlari", ["h.dzYayinEkranlari.bilgiBantlari", "a.yayinEkranlari.yeniBant", "h.dzYayinEkranlari.ilerlemeCubuklari", "a.yayinEkranlari.yeniCubuk",
    "sunucu.bolum.sayaclar", "a.dugmePaneli.yeniSayac", "sunucu.bolum.listeler", "a.listeler.yeniListe"]],
  ["yayin", "platform", ["h.genel.platformHesaplari", "h.genel.olayBildirimleri", "h.genel.uyarilar", "sunucu.bolum.cokluYayin"]],
  ["yayin", "komut", ["h.genel.fotoKlip", "a.sohbetKomut.yeni"]],
  ["islevler", "makrolar", ["a.dugmePaneli.yeniMakro", "a.makro.tekerlekKaydiriciDokunmatikYuzey", "a.makro.yeniTekerlek", "a.makro.yeniKaydirici"]],
  ["islevler", "programlar", ["a.programlarBolumu.programEkle", "h.dzMakrolar.baslatListesi"]],
  ["islevler", "sesler", ["a.makro.yeniSesEfekti"]],
  ["islevler", "otomasyonlar", ["a.otomasyon.yeniOtomasyon"]],
  ["kutuphane", "ayarHazir", ["h.dzKutuphane.hazirDugmeler"]],
  ["paneller", "paneller", ["a.duzenleyici.panelEkle", "h.dzPaneller.dugmeler", "a.kutuphane.kameralar", "a.kutuphane.yayinVeKayit", "a.veri.gorevGrubu.ekran",
    "a.kutuphane.kurgu", "h.genel.bilgisayar", "a.kutuphane.cerceveEkle", "a.duzenleyici.cihaziDene", "h.dzPaneller.kaydetVeCihazaGonder"]],
  ["paneller", "modlar", []],
  ["paneller", "cihazlar", ["h.dzCihazlar.eslesmisCihazlar"]],
  ["ayarlar", "genel", ["h.hata.obsBaglantisi", "h.genel.gorunum", "h.genel.menudeSadeceSimgelerButun", "a.menu.varsayilanSira", "a.kurgu.kurguProgrami", "h.genel.kendiniDene",
    "h.genel.sorunBildir", "h.genel.telefondaGorunecekBolumler", "h.genel.gorevCubugu", "h.genel.mikser", "h.genel.ayarGecmisi"]],
  ["ayarlar", "baglanti", ["h.genel.baglantilar"]],
  ["ayarlar", "rehber", ["h.genel.rehber"]],
  ["ayarlar", "hata", ["a.ortak.hataAyiklama"]]
];
const SAYFA_YAZISI = `[].filter.call(document.querySelectorAll("main"), function (m) { return m.getClientRects().length; }).map(function (m) { return m.innerText; }).join("\\n")`;
const COZ = (l) => `${JSON.stringify(l)}.map(function (a) { return /^[a-z]+\\./.test(a) ? T(a) : a; })`;
// Açık pencere ya da menüde görünen yazı
const ACIKTA = (y) => `[].some.call(document.querySelectorAll("button, h2, h3, [role=menuitem], .p-satir"), function (e) { return e.getClientRects().length && e.textContent.replace(/\\s+/g, " ").trim().indexOf(${JSON.stringify(y)}) >= 0; })`;
const BAS = (y) => `$[].find.call(document.querySelectorAll("button, [role=menuitem]"), function (e) { return e.getClientRects().length && e.textContent.replace(/\\s+/g, " ").trim() === ${JSON.stringify(y)}; })`;

async function s9(k) {
  const neden = [], dok = [];
  await k.olcu(1366, 900); await uyu(300);
  for (const [baslik, alt, yazilar] of YOLLAR) {
    const r = await menudenAc(k, baslik, alt);
    if (r !== true) { neden.push(r); continue; }
    await uyu(400);
    if (alt === "programlar") for (let t = 0; t < 3000 && !(await k.js(`!!document.querySelector("#dzProgramlar [data-program='$baslat']")`)); t += 250) await uyu(250);
    if (process.env.S9_DOK) dok.push(`${baslik} › ${alt}\n  ` + (await k.js(YAZILAR)).join(" · "));
    const metin = (await k.js(YAZILAR)).join("\n") + "\n" + (await k.js(SAYFA_YAZISI)), bek = await k.js(COZ(yazilar));
    const yok = bek.filter((y) => metin.indexOf(y) < 0);
    if (yok.length) neden.push(`${baslik} › ${alt}: görünmüyor ${JSON.stringify(yok)}`);
    // Pencereli yollar: OBS → Sahne ekle → Şablondan → Kendi şablonunu yap; Paneller → Panel ekle → panel türleri
    if (alt === "obs" || alt === "paneller") {
      const [d1, d2, son] = alt === "obs" ? ["a.obs.sahneEkle", "a.obs.sablondan", ["a.sahneler.kendiSablonunuYap"]]
        : ["a.duzenleyici.panelEkle", null, ["a.duzenleyici.turMakro", "a.dokunmatikPanel.sayfaEkle", "a.pencerelerPaneli.sayfaEkle", "a.baslatPaneli.sayfaEkle"]];
      const [a1, a2] = await k.js(COZ([d1, d2 || d1]));
      let s1 = await k.tikla(BAS(a1)); await uyu(400);
      if (s1 === "tamam" && d2) { s1 = await k.tikla(BAS(a2)); await uyu(600); }
      if (s1 !== "tamam") neden.push(`${baslik} › ${alt}: "${d2 ? a1 + " → " + a2 : a1}" basılamadı: ${s1}`);
      else for (const y of await k.js(COZ(son))) if (!(await k.js(ACIKTA(y)))) neden.push(`${baslik} › ${alt} → ${a1}${d2 ? " → " + a2 : ""}: "${y}" görünmüyor`);
      for (let i = 0; i < 3; i++) { await k.tus("Escape", "Escape", 27); await uyu(250); }
    }
  }
  // Rehber: yeni madde (menünün sırası) yerinde; tr ve en'de eski "Düzenleyici →" / "Editor →" yolu yok
  const rb = await k.js(`(function () { var li = document.querySelector('[data-t-html="h.rehber.menuSirasi"]'); var eski = [];
    ["tr", "en"].forEach(function (d) { var x = new XMLHttpRequest(); x.open("GET", "/dil/" + d + ".json", false); x.send(); var j = JSON.parse(x.responseText);
      Object.keys(j).forEach(function (a) { if (/^(h\\.rehber|a\\.gosterim|kurulum)\\./.test(a) && /Düzenleyici →|Editor →/.test(j[a])) eski.push(d + ":" + a); }); });
    return { madde: !!li && li.textContent.indexOf(T("a.menu.varsayilanSira")) >= 0, eski: eski }; })()`);
  if (!rb.madde) neden.push("Rehber'de menü sırası maddesi yok");
  if (rb.eski.length) neden.push("Rehber'de eski Düzenleyici yolu: " + rb.eski.join(", "));
  if (process.env.S9_DOK) fs.writeFileSync(process.env.S9_DOK, dok.join("\n\n"));
  return neden.length ? neden.join(" | ") : true;
}

// Telefon: Ayarlar'ın sekmeleri (sekme şeridinden basılarak) ve Panel merkezi
const TEL_YOLLAR = [
  ["genel", ["h.genel.gorunum", "a.duzenleyici.paneller", "h.genel.telefondaGorunecekBolumler"]],
  ["platform", ["h.genel.platformHesaplari", "h.genel.olayBildirimleri", "h.genel.uyarilar"]],
  ["baglanti", ["h.genel.baglantilar", "h.genel.fotoKlip", "sunucu.bolum.cokluYayin"]],
  ["rehber", ["h.genel.rehber"]]
];
const TEL_MERKEZ = ["h.genel.bolumler", "h.genel.ayarlar"];
const TEL_YAZILAR = YAZILAR.replace(/main /g, "#bolum-ayar ");
async function s9t(k) {
  const neden = [], dok = [];
  await k.js(`bolumAc("ayar", true), true`); await uyu(400);
  for (const [grup, yazilar] of TEL_YOLLAR) {
    const ad = await k.js(`(ayarSekmeleri().filter(function (x) { return x[0] === ${JSON.stringify(grup)}; })[0] || [])[1] || null`);
    if (!ad) { neden.push(`telefonda Ayarlar'da "${grup}" sekmesi yok`); continue; }
    const s = await k.tikla(`$[].find.call(document.querySelectorAll("#bolum-ayar .ayar-sekme button"), function (b) { return b.getClientRects().length && b.textContent.trim() === ${JSON.stringify(ad)}; })`);
    if (s !== "tamam") { neden.push(`telefonda "${ad}" sekmesine basılamadı: ${s}`); continue; }
    await uyu(400);
    const gorunen = await k.js(TEL_YAZILAR);
    dok.push(`telefon Ayarlar › ${ad}\n  ` + gorunen.join(" · "));
    const bek = await k.js(`${JSON.stringify(yazilar)}.map(function (a) { return /^[a-z]+\\./.test(a) ? T(a) : a; })`);
    const yok = bek.filter((y) => !gorunen.some((g) => g.indexOf(y) >= 0));
    if (yok.length) neden.push(`telefon Ayarlar › ${ad}: görünmüyor ${JSON.stringify(yok)}`);
  }
  await k.js(`bolumAc("deck", true), panelMerkeziAc(), true`); await uyu(500);
  const merkez = [await k.js(`[].filter.call(document.querySelectorAll(".panel-merkezi"), function (e) { return e.getClientRects().length; }).map(function (e) { return e.textContent; }).join("\\n")`)];
  dok.push("telefon Panel merkezi\n  " + merkez.join(" · "));
  const myok = (await k.js(`${JSON.stringify(TEL_MERKEZ)}.map(function (a) { return /^[a-z]+\\./.test(a) ? T(a) : a; })`)).filter((y) => !merkez.some((g) => g.indexOf(y) >= 0));
  if (myok.length) neden.push("telefon Panel merkezi: görünmüyor " + JSON.stringify(myok));
  await k.tus("Escape", "Escape", 27); await uyu(300);
  if (process.env.S9_DOK) fs.writeFileSync(process.env.S9_DOK + ".tel", dok.join("\n\n"));
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "KD-S9t Rehber yol tarifleri telefonda: Ayarlar sekmeleri ve Panel merkezi tarifteki adla görünür", cihaz: "telefon", birKez: true, calis: s9t },
  { ad: "KD-S9 Rehber yol tarifleri: her yol sol menüden izlenir, adı geçen kart ve düğme görünür, Düzenleyici yolu kalmamış", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: s9 }
];
module.exports = { senaryolar };
