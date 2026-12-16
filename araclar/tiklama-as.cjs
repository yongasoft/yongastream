// Tıklama bekçisinin "yapay zekâ yapmış görünen yerler" senaryoları (KD AS; tiklama-senaryolar.cjs listesine ekler).
//   KD-AS1  Bilgisayar: Paneller (Paneller, Programa göre sayfa, Cihazlar) ve İşlevler (Makrolar, Programlar, Ses efektleri, Otomasyonlar) sayfalarında bir şey ekleyen
//           düğmelerin hepsi yazılı: görünen yazısız ekleme düğmesi (.p-ekleme.simge-d ya da adı BEKLENEN'de olan) yok; listedeki ekleme düğmeleri yazısıyla
//           görünür ve basınca işini yapar (Yeni cihaz paneli açılır, kapatılınca bir şey eklenmez). Yazısız simge kalan düğmelerin
//           hepsinde ad (aria-label + üstüne gelince çıkan ad) var.
//           AS_GORUNTU=<klasör> verilirse her sayfa 1366 genişlikte kaydedilir (öncesi/sonrası gözle bakış için); AS_DOK=<dosya>
//           verilirse sayfalardaki yazısız düğmelerin listesi yazılır.
const fs = require("fs"), path = require("path");
const { uyu } = require("./pencere-ortak.cjs");

const SAYFALAR = ["paneller", "cihazlar", "modlar", "makrolar", "programlar", "sesler", "otomasyonlar"];
const GOR = `function (e) { return !!e && e.getClientRects().length > 0 && !e.closest("[hidden]"); }`;
// Ekleme düğmesi: motorun ekleme işareti (p-ekleme) ya da adı "Yeni …/… ekle" olan düğme (yazıyla görünmesi gereken)
// Bu sayfalarda yazılı görünmesi gereken ekleme düğmeleri (kopya ortamın boş verisinde görünenler)
const BEKLENEN = [["paneller", "a.duzenleyici.panelEkle"], ["paneller", "a.kutuphane.bosDugmeEkle"], ["paneller", "a.kutuphane.sayfaGecisiEkle"], ["paneller", "a.kutuphane.cerceveEkle"],
  ["paneller", "a.klasorDugmeleri.klasordenEkle"], ["paneller", "a.duzenleyici.yeniCihaz"], ["cihazlar", "a.duzenleyici.yeniCihaz"], ["cihazlar", "a.duzenleyici.yeniGrup"],
  ["makrolar", "a.makro.yeniTekerlek"], ["makrolar", "a.makro.yeniKaydirici"], ["programlar", "a.programlarBolumu.programEkle"], ["modlar", "a.programlar.yeniMod"],
  ["otomasyonlar", "a.otomasyon.yeniOtomasyon"]];
const DUGMELER = `[].filter.call(document.querySelectorAll("#bolum-duzen .dugme, #bolum-duzen label.dugme"), ${GOR})`;

async function as1(k) {
  const neden = [], p = k.durum().p, dok = [];
  const goruntu = process.env.AS_GORUNTU;
  try {
    await k.olcu(1366, 800); await uyu(300);
    const eklemeAdlari = await k.js(`${JSON.stringify(BEKLENEN.map((x) => x[1]))}.map(function (a) { return T(a); })`);
    for (const id of SAYFALAR) {
      await k.js(`bolumAc("duzen"), dzBolumAc(${JSON.stringify(id)}), true`); await uyu(500);
      if (!(await k.js(`aktifBolum === "duzen" && dzBolum === ${JSON.stringify(id)}`))) { neden.push(id + " sayfası açılmadı"); continue; }
      // "Sayfa grupları" kartı başta kapalı (index.html data-kapali): Yeni mod içinde; kart açılır, senaryo sonunda eski hâline döner
      if (id === "modlar") await k.js(`(function () { var c = $("dzSayfaGruplari").closest(".kart"); window.__asKatli = c.classList.contains("katli"); c.katlaAyarla(true); return true; })()`);
      // Programlar / Programa göre sayfa: program listesi sunucudan gelince çizilir; beklenen yazılar görünene dek (en çok 5 sn) beklenir
      const bekAd = BEKLENEN.map((x, i) => (x[0] === id ? eklemeAdlari[i] : null)).filter(Boolean);
      for (let t = 0; t < 5000 && bekAd.length; t += 250) {
        if (await k.js(`(function () { var y = ${DUGMELER}.map(function (b) { return b.textContent.trim(); }); return ${JSON.stringify(bekAd)}.every(function (a) { return y.indexOf(a) >= 0; }); })()`)) break;
        if (t === 2500) await k.js(`typeof programKartCiz === "function" && dzBolum === "modlar" && programKartCiz(true), typeof programlarBolumuCiz === "function" && dzBolum === "programlar" && programlarBolumuCiz(), true`);
        await uyu(250);
      }
      const r = await k.js(`(function () { var d = ${DUGMELER}, EKLE = ${JSON.stringify(eklemeAdlari)};
        return { yazisizEkleme: d.filter(function (b) { return b.classList.contains("simge-d") && (b.classList.contains("p-ekleme") || EKLE.indexOf(b.getAttribute("aria-label")) >= 0); }).map(function (b) { return b.getAttribute("aria-label"); }),
          adsiz: d.filter(function (b) { return b.classList.contains("simge-d") && !b.getAttribute("aria-label"); }).length,
          ipucusuz: d.filter(function (b) { return b.classList.contains("simge-d") && !b.getAttribute("data-ipucu"); }).map(function (b) { return b.getAttribute("aria-label"); }),
          yazisiz: d.filter(function (b) { return b.classList.contains("simge-d"); }).map(function (b) { return b.getAttribute("aria-label"); }),
          eklemeYazili: d.filter(function (b) { return !b.classList.contains("simge-d") && EKLE.indexOf(b.textContent.trim()) >= 0; }).map(function (b) { return b.textContent.trim(); }) }; })()`);
      for (const [sayfa, anah] of BEKLENEN) if (sayfa === id && !r.eklemeYazili.includes(eklemeAdlari[BEKLENEN.findIndex((x) => x[1] === anah)])) neden.push(id + ": yazılı \"" + eklemeAdlari[BEKLENEN.findIndex((x) => x[1] === anah)] + "\" yok");
      if (r.yazisizEkleme.length) neden.push(id + ": yazısız ekleme düğmesi " + JSON.stringify(r.yazisizEkleme));
      if (r.adsiz) neden.push(id + ": " + r.adsiz + " yazısız düğmenin adı yok");
      if (r.ipucusuz.length) neden.push(id + ": üstüne gelince adı çıkmayan yazısız düğme " + JSON.stringify(r.ipucusuz));
      dok.push(id + "\n  yazısız: " + r.yazisiz.join(" · ") + "\n  yazılı ekleme: " + r.eklemeYazili.join(" · "));
      const dosya = goruntu && path.join(goruntu, "as1-" + id + ".jpg");
      if (dosya && !fs.existsSync(dosya) && (await k.js(`innerWidth`)) >= 1300) { // tek kez, ilk geniş turda (koyu tema)
        await k.js(`window.scrollTo(0, 0), true`); await uyu(200);
        const g = await p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 70, captureBeyondViewport: true,
          clip: await k.js(`({ x: 0, y: 0, width: 1366, height: Math.min(3000, document.documentElement.scrollHeight), scale: 1 })`) });
        fs.writeFileSync(dosya, Buffer.from(g.data, "base64"));
      }
    }
    // Cihazlar: "Yeni cihaz" yazısıyla görünür, basınca cihaz paneli açılır; vazgeçince cihaz eklenmez
    await k.js(`bolumAc("duzen"), dzBolumAc("cihazlar"), true`); await uyu(400);
    const ad = await k.js(`T("a.duzenleyici.yeniCihaz")`), once = await k.js(`(V.cihazlar || []).length`);
    const yc = `${DUGMELER}.filter(function (b) { return b.textContent.trim() === ${JSON.stringify(ad)}; })[0]`;
    if (!(await k.js(`!!(${yc})`))) neden.push("Cihazlar'da yazılı \"" + ad + "\" düğmesi yok");
    else {
      await k.js(`(${yc}).scrollIntoView({ block: "center" }), true`); await uyu(150);
      await k.tikla("$" + yc); await uyu(400);
      if (!(await k.js(`$("katman").children.length > 0`))) neden.push("\"" + ad + "\" basınca panel açılmadı");
      await k.js(`typeof panelKapat === "function" && panelKapat(), true`); await uyu(300);
      if ((await k.js(`(V.cihazlar || []).length`)) !== once) neden.push("panel kapatılınca cihaz eklendi");
    }
  } finally {
    if (process.env.AS_DOK && !fs.existsSync(process.env.AS_DOK)) fs.writeFileSync(process.env.AS_DOK, dok.join("\n"));
    await k.js(`(function () { if (window.__asKatli) $("dzSayfaGruplari").closest(".kart").katlaAyarla(false); delete window.__asKatli; bolumAc("obs"); return true; })()`).catch(() => {});
  }
  return neden.length ? neden.join(" | ") : true;
}

// KD-AS2  Bilgisayar: Yayın (OBS, Mikser, Ekranlar, Göstergeler, Platformlar, Sohbet komutları), Kütüphane ve Ayarlar sekmelerinde aynı ölçü:
//         görünen yazısız ekleme düğmesi yok, BEKLENEN2'deki ekleme düğmeleri yazısıyla görünür, yazısız kalanların hepsinde ad var.
//         Sayfadaki kapalı kartlar ölçüm için açılır, sonra eski hâline döner. "Kategori ekle"ye basınca ad sorusu açılır, kapatınca
//         kategori eklenmez. AS_GORUNTU / AS_DOK KD-AS1'deki gibi (dosya adları as2-*).
const SAYFALAR2 = [["obs", `bolumAc("obs")`], ["mikser", `bolumAc("mikser")`], ["ekran", `bolumAc("ekran")`], ["gostergeler", `bolumAc("duzen"), dzBolumAc("yayinEkranlari")`],
  ["platform", `ayarGrup = "platform", bolumAc("ayar")`], ["komut", `ayarGrup = "komut", bolumAc("ayar")`], ["kutuphane", `bolumAc("duzen"), dzBolumAc("kutuphane")`],
  ["kategoriler", `dzBolumAc("kutuphane", false, "ayarKategoriler")`], ["sablonlar", `dzBolumAc("kutuphane", false, "ayarSablon")`], ["hazir", `dzBolumAc("kutuphane", false, "ayarHazir")`],
  ["genel", `ayarGrup = "genel", bolumAc("ayar")`], ["cihaz", `ayarGrup = "cihaz", bolumAc("ayar")`], ["baglanti", `ayarGrup = "baglanti", bolumAc("ayar")`],
  ["rehber", `ayarGrup = "rehber", bolumAc("ayar")`], ["hata", `bolumAc("hata")`]];
const BEKLENEN2 = [["ekran", "a.ekranlar.yeniEkran"], ["ekran", "a.ekranlar.obsEEkle"], ["sablonlar", "a.ayarPanelleri.yeniSablon"], ["kategoriler", "a.ayarPanelleri.kategoriEkle"], ["kutuphane", "a.ayarPanelleri.yeniDugmeHazirla"]];
const DUGMELER2 = `[].filter.call(document.querySelectorAll("#bolum-" + aktifBolum + " .dugme, #bolum-" + aktifBolum + " label.dugme"), ${GOR})`;
const EKLEME_ADLARI2 = ["a.ekranlar.yeniEkran", "a.ekranlar.yeniHesap", "a.ekranlar.obsEEkle", "a.sahneler.kendiSablonunuYap", "a.ayarPanelleri.yeniSablon",
  "a.ayarPanelleri.kategoriEkle", "a.ayarPanelleri.yeniDugmeHazirla", "a.cokluYayin.platformEkle", "a.voicemeeter.dosyaEkle"];

async function as2(k) {
  const neden = [], p = k.durum().p, dok = [];
  const goruntu = process.env.AS_GORUNTU;
  try {
    await k.olcu(1366, 800); await uyu(300);
    const ekle = await k.js(`${JSON.stringify(EKLEME_ADLARI2)}.map(function (a) { return T(a); })`);
    for (const [id, ac] of SAYFALAR2) {
      await k.js(`(${ac}), true`); await uyu(500);
      // Kapalı kartlar açılır (ekleme düğmeleri içlerinde olabilir); sayfa bitince eski hâline döner
      await k.js(`(function () { window.__asKatli = [].filter.call(document.querySelectorAll("#bolum-" + aktifBolum + " .kart.katli"), function (c) { return c.katlaAyarla && ${GOR}(c); });
        window.__asKatli.forEach(function (c) { c.katlaAyarla(true); }); return true; })()`); await uyu(300);
      const bekAd = BEKLENEN2.filter((x) => x[0] === id).map((x) => ekle[EKLEME_ADLARI2.indexOf(x[1])]);
      for (let t = 0; t < 3000 && bekAd.length; t += 250) {
        if (await k.js(`(function () { var y = ${DUGMELER2}.map(function (b) { return b.textContent.trim(); }); return ${JSON.stringify(bekAd)}.every(function (a) { return y.indexOf(a) >= 0; }); })()`)) break;
        await uyu(250);
      }
      const r = await k.js(`(function () { var d = ${DUGMELER2}, EKLE = ${JSON.stringify(ekle)};
        return { yazisizEkleme: d.filter(function (b) { return b.classList.contains("simge-d") && (b.classList.contains("p-ekleme") || EKLE.indexOf(b.getAttribute("aria-label")) >= 0); }).map(function (b) { return b.getAttribute("aria-label"); }),
          adsiz: d.filter(function (b) { return b.classList.contains("simge-d") && !ad(b); }).length,
          ipucusuz: d.filter(function (b) { return b.classList.contains("simge-d") && !b.getAttribute("data-ipucu"); }).map(ad),
          yazisiz: d.filter(function (b) { return b.classList.contains("simge-d"); }).map(ad),
          eklemeYazili: d.filter(function (b) { return !b.classList.contains("simge-d") && EKLE.indexOf(b.textContent.trim()) >= 0; }).map(function (b) { return b.textContent.trim(); }) };
        // Dosya düğmesinin (label.dugme) adı içindeki dosya girdisinde (Parca.dosyaDugme)
        function ad(b) { var g = b.querySelector("input[aria-label]"); return b.getAttribute("aria-label") || (g && g.getAttribute("aria-label")) || ""; } })()`);
      for (const a of bekAd) if (!r.eklemeYazili.includes(a)) neden.push(id + ": yazılı \"" + a + "\" yok");
      if (r.yazisizEkleme.length) neden.push(id + ": yazısız ekleme düğmesi " + JSON.stringify(r.yazisizEkleme));
      if (r.adsiz) neden.push(id + ": " + r.adsiz + " yazısız düğmenin adı yok");
      if (r.ipucusuz.length) neden.push(id + ": üstüne gelince adı çıkmayan yazısız düğme " + JSON.stringify(r.ipucusuz));
      dok.push(id + "\n  yazısız: " + r.yazisiz.join(" · ") + "\n  yazılı ekleme: " + r.eklemeYazili.join(" · "));
      const dosya = goruntu && path.join(goruntu, "as2-" + id + ".jpg");
      if (dosya && !fs.existsSync(dosya) && (await k.js(`innerWidth`)) >= 1300) {
        await k.js(`window.scrollTo(0, 0), true`); await uyu(200);
        const g = await p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 70, captureBeyondViewport: true,
          clip: await k.js(`({ x: 0, y: 0, width: 1366, height: Math.min(3000, document.documentElement.scrollHeight), scale: 1 })`) });
        fs.writeFileSync(dosya, Buffer.from(g.data, "base64"));
      }
      await k.js(`(function () { (window.__asKatli || []).forEach(function (c) { c.katlaAyarla(false); }); delete window.__asKatli; return true; })()`);
    }
    // Kütüphane: "Kategori ekle" yazısıyla görünür, basınca ad sorusu açılır; kapatınca kategori eklenmez
    await k.js(`bolumAc("duzen"), dzBolumAc("kutuphane", false, "ayarKategoriler"), true`); await uyu(400);
    const ad = await k.js(`T("a.ayarPanelleri.kategoriEkle")`), once = await k.js(`(V.kategoriler || []).length`);
    const kd = `${DUGMELER2}.filter(function (b) { return b.textContent.trim() === ${JSON.stringify(ad)}; })[0]`;
    if (!(await k.js(`!!(${kd})`))) neden.push("Kütüphane'de yazılı \"" + ad + "\" düğmesi yok");
    else {
      await k.js(`(${kd}).scrollIntoView({ block: "center" }), true`); await uyu(150);
      await k.tikla("$" + kd); await uyu(400);
      if (!(await k.js(`!!document.querySelector(".onay-perde")`))) neden.push("\"" + ad + "\" basınca ad sorusu açılmadı");
      await k.js(`(function () { var p = document.querySelector(".onay-perde"); if (p && p.kapat) p.kapat(); return true; })()`); await uyu(300);
      if ((await k.js(`(V.kategoriler || []).length`)) !== once) neden.push("ad sorusu kapatılınca kategori eklendi");
    }
  } finally {
    if (process.env.AS_DOK && !fs.existsSync(process.env.AS_DOK)) fs.writeFileSync(process.env.AS_DOK, dok.join("\n"));
    await k.js(`(function () { (window.__asKatli || []).forEach(function (c) { c.katlaAyarla(false); }); delete window.__asKatli; ayarGrup = "genel"; bolumAc("obs"); return true; })()`).catch(() => {});
  }
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "KD-AS1 Paneller ve İşlevler sayfalarında ekleme düğmeleri yazılı, yazısız düğmelerin adı var", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: as1 },
  { ad: "KD-AS2 Yayın, Kütüphane ve Ayarlar sayfalarında ekleme düğmeleri yazılı, yazısız düğmelerin adı var", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: as2 }
];
module.exports = { senaryolar };
