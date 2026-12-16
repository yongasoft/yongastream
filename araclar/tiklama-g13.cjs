// Tıklama bekçisinin ilk açılış senaryoları (gold 13; tiklama-senaryolar.cjs listesine ekler).
//   G13-1   Bilgisayar: kopya ortamda ayar.json önceden var (eski kurulum gibi): karşılama kendiliğinden açılmaz. Açılınca dört adım
//           (tanıtım → telefonu bağla → OBS'i bağla → hazır); tanıtımda dolu örnek telefon paneli, telefon adımında QR, OBS adımı
//           "isteğe bağlı", "OBS'i bağla" düğmesi sonucunu yazar (kopya ortamda OBS ayarına yazılmaz: "kuru"), adım geçilir; Geri çalışır; Başla kapatır ve sunucuya "karsilamaBitti" gider.
//           Karşılama açıkken açılan pencere (telefonun eşleşme onayı) üstte görünür.
//   G13-2   Bilgisayar: Ayarlar → Genel → Sıfırlama'da "Verileri sıfırla"; basınca kırmızı onaylı pencere; Vazgeç'te sunucuya bir şey gitmez,
//           onayda "verileriSifirla" gider (deneme bu isteği sunucuya ulaştırmaz: kopya ortam sıfırlanmasın) ve pencere kapanır.
//   G13-1t  Telefon: Rehber'den açılan tanıtım sadece tanıtım + hazır (bilgisayar adımları yok); kapanınca sunucuya bir şey gitmez.
// Sunucunun "ilk açılış" kararı (boş veri klasörü) ve yetkiler saldırı denemesi 46'da sınanır (araclar/saldiri-ilk-acilis.mjs).
// G13_GORUNTU=<klasör>: 1366 genişlikte her adımın görüntüsü (tema adıyla) gözle bakış için kaydedilir.
const fs = require("fs"), path = require("path");
const { uyu } = require("./pencere-ortak.cjs");
async function goruntu(k, ad) {
  const kl = process.env.G13_GORUNTU; if (!kl || (await k.js(`innerWidth`)) < 1300) return;
  const tema = await k.js(`localStorage.getItem("yongastream_tema") || "koyu"`);
  const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 });
  fs.mkdirSync(kl, { recursive: true }); fs.writeFileSync(path.join(kl, `g13-${ad}-${tema}.jpg`), Buffer.from(g.data, "base64"));
}

const GOR = `function (e) { return !!e && e.getClientRects().length > 0 && !e.closest(".gizli"); }`;
const DURUM = `(function () { var g = ${GOR}; var s = [].filter.call(document.querySelectorAll("#karsilama .krs-sayfa"), g)[0];
  return { acik: g(document.getElementById("karsilama")), adim: s ? s.dataset.adim : "", sayi: document.getElementById("krsAdimlar").children.length,
    ileri: document.getElementById("krsIleri").textContent.trim(), gonderilen: (window.__g13 || []).slice() }; })()`;
const CASUS = `(function () { window.__g13 = []; if (!baglanti.__g13) { var o = baglanti.gonder; baglanti.__g13 = o;
  baglanti.gonder = function (m) { if (window.__g13 && m && m.tip) window.__g13.push(m.tip); return o.apply(this, arguments); }; } return true; })()`;
const CASUS_KALDIR = `(function () { if (baglanti.__g13) { baglanti.gonder = baglanti.__g13; delete baglanti.__g13; } delete window.__g13; return true; })()`;

async function ileri(k) { await k.tikla(`$document.getElementById("krsIleri")`); await uyu(250); return k.js(DURUM); }

async function g13Pc(k) {
  const neden = [];
  try {
    await k.olcu(1366, 800); await uyu(200);
    if (await k.js(`!document.getElementById("karsilama").classList.contains("gizli")`)) neden.push("ayar.json varken (eski kurulum) karşılama kendiliğinden açık");
    if (await k.js(`baglanti.karsilamaIste === true`)) neden.push("sunucu eski kurulumda karşılama istedi");
    await k.js(CASUS);
    await k.js(`karsilamaGoster(), true`); await uyu(300);
    let d = await k.js(DURUM);
    if (!d.acik || d.adim !== "tanitim") neden.push("karşılama tanıtımla açılmadı: " + JSON.stringify(d));
    if (d.sayi !== 4) neden.push("bilgisayarda adım sayısı 4 değil: " + d.sayi);
    await goruntu(k, "1-tanitim");
    const tus = await k.js(`document.querySelectorAll("#krsOrnek .tus").length`);
    if (tus < 6) neden.push("tanıtımdaki örnek telefon dolu değil (" + tus + " düğme)");
    d = await ileri(k);
    if (d.adim !== "telefon") neden.push("2. adım telefon değil: " + d.adim);
    for (let t = 0; t < 3000 && !(await k.js(`!!document.querySelector("#krsQr img")`)); t += 250) await uyu(250);
    if (!(await k.js(`!!document.querySelector("#krsQr img")`))) neden.push("telefon adımında QR yok");
    if (d.ileri !== (await k.js(`T("h.karsilama.atla")`))) neden.push("telefon adımı Atla ile geçilmiyor: " + d.ileri);
    await uyu(300); await goruntu(k, "2-telefon");
    // Telefon okutunca gelen eşleşme onayı (Parca.pencere) karşılamanın üstünde görünmeli
    const ustte = await k.js(`(function () { var p = Parca.onay({ baslik: "G13", mesaj: "G13" }); var b = p.querySelector(".dugme").getBoundingClientRect();
      var e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); var r = !!e && p.contains(e); p.kapat(); return r; })()`);
    if (!ustte) neden.push("karşılama açıkken açılan pencere (eşleşme onayı) karşılamanın altında kalıyor");
    await uyu(300);
    d = await ileri(k);
    if (d.adim !== "obs") neden.push("3. adım OBS değil: " + d.adim);
    if (!(await k.js(`!!document.querySelector('#karsilama [data-adim="obs"] .rozet')`))) neden.push("OBS adımında \"isteğe bağlı\" işareti yok");
    // Kopya sahte OBS'e bağlı: adım "İleri" der (OBS zaten bağlı); düğme yine de bir kez basılır: kuru çalışmada OBS ayarına yazılmaz
    if (d.ileri !== (await k.js(`T("h.karsilama.ileri")`)) && d.ileri !== (await k.js(`T("h.karsilama.atla")`))) neden.push("OBS adımı geçilemiyor: " + d.ileri);
    const dugme = `[].filter.call(document.querySelectorAll("#krsObs .obs-bagla .dugme"), ${GOR})[0]`;
    if (!(await k.js(`!!(${dugme})`))) neden.push("OBS adımında \"OBS'i bağla\" düğmesi yok");
    else {
      await k.tikla("$" + dugme);
      let y = "";
      for (let t = 0; t < 4000 && !y; t += 250) { await uyu(250); y = await k.js(`(function () { var p = document.querySelector("#krsObs .obs-bagla .bilgi"); return p && p.textContent !== T("a.ayarlar.okunuyor") ? p.textContent : ""; })()`); }
      await goruntu(k, "3-obs");
      if (y !== (await k.js(`T("a.ayarlar.obsBaglaKuru")`))) neden.push("\"OBS'i bağla\" sonucu beklenen deneme ortamı yazısı değil: " + y);
    }
    d = await ileri(k);
    if (d.adim !== "hazir" || d.ileri !== (await k.js(`T("a.pencereler.basla")`))) neden.push("son adım Hazır/Başla değil: " + JSON.stringify(d));
    await k.tikla(`$document.getElementById("krsGeri")`); await uyu(250);
    if ((await k.js(DURUM)).adim !== "obs") neden.push("Geri bir önceki adıma dönmedi");
    await ileri(k);
    d = await ileri(k);
    if (d.acik) neden.push("Başla karşılamayı kapatmadı");
    if (!d.gonderilen.includes("karsilamaBitti")) neden.push("bitince sunucuya karsilamaBitti gitmedi: " + JSON.stringify(d.gonderilen));
  } finally {
    await k.js(CASUS_KALDIR).catch(() => {});
    await k.js(`document.getElementById("karsilama").classList.add("gizli"), true`).catch(() => {});
  }
  return neden.length ? neden.join(" | ") : true;
}

// Casus "verileriSifirla"yı sunucuya göndermez (kaydeder, gönderilmiş sayar)
const CASUS_SIFIR = `(function () { window.__g13 = []; if (!baglanti.__g13) { var o = baglanti.gonder; baglanti.__g13 = o;
  baglanti.gonder = function (m) { if (m && m.tip) window.__g13.push(m.tip); if (m && m.tip === "verileriSifirla") return true; return o.apply(this, arguments); }; } return true; })()`;
async function g13Sifir(k) {
  const neden = [];
  try {
    await k.olcu(1366, 800);
    await k.js(`ayarGrup = "genel", bolumAc("ayar"), true`); await uyu(500);
    const dugme = `document.getElementById("sifirla")`;
    await k.js(`${dugme}.scrollIntoView({ block: "center" }), true`); await uyu(200);
    const yazi = await k.js(`${dugme}.textContent.trim()`);
    if (yazi !== (await k.js(`T("h.genel.verileriSifirla")`))) neden.push("düğme yazısı \"Verileri sıfırla\" değil: " + yazi);
    await k.js(CASUS_SIFIR);
    await k.tikla("$" + dugme); await uyu(400);
    const p = await k.js(`(function () { var p = document.querySelector(".onay-perde"); if (!p) return null; return { metin: p.textContent, kirmizi: !!p.querySelector(".kirmizi-ana") }; })()`);
    if (!p) neden.push("onay penceresi açılmadı");
    else {
      if (!p.kirmizi) neden.push("onay düğmesi kırmızı (tehlikeli) değil");
      if (!p.metin.includes(await k.js(`T("a.ayarlar.verileriSifirlaMetin")`))) neden.push("onay penceresinde yedek/sonuç yazısı yok");
      await k.tikla(`$[].filter.call(document.querySelectorAll(".onay-perde .dugme"), function (b) { return !b.classList.contains("kirmizi-ana"); })[0]`); await uyu(400);
      if (await k.js(`!!document.querySelector(".onay-perde")`)) neden.push("Vazgeç pencereyi kapatmadı");
      if ((await k.js(`window.__g13.slice()`)).includes("verileriSifirla")) neden.push("Vazgeç'te sıfırlama isteği gitti");
      await k.tikla("$" + dugme); await uyu(400);
      await k.tikla(`$document.querySelector(".onay-perde .kirmizi-ana")`); await uyu(400);
      if (await k.js(`!!document.querySelector(".onay-perde")`)) neden.push("onaydan sonra pencere kapanmadı");
      if (!(await k.js(`window.__g13.slice()`)).includes("verileriSifirla")) neden.push("onayda sıfırlama isteği gitmedi");
    }
  } finally {
    await k.js(CASUS_KALDIR).catch(() => {});
    await k.js(`ayarGrup = "genel", bolumAc("obs"), true`).catch(() => {});
  }
  return neden.length ? neden.join(" | ") : true;
}

async function g13Tel(k) {
  const neden = [];
  try {
    await k.js(CASUS);
    await k.js(`karsilamaGoster(), true`); await uyu(300);
    let d = await k.js(DURUM);
    if (!d.acik || d.adim !== "tanitim" || d.sayi !== 2) neden.push("telefonda tanıtım + hazır (2 adım) bekleniyordu: " + JSON.stringify(d));
    if ((await k.js(`document.querySelectorAll("#krsOrnek .tus").length`)) < 6) neden.push("telefonda örnek panel dolu değil");
    d = await ileri(k);
    if (d.adim !== "hazir") neden.push("telefonda 2. adım hazır değil: " + d.adim);
    d = await ileri(k);
    if (d.acik) neden.push("telefonda Başla kapatmadı");
    if (d.gonderilen.includes("karsilamaBitti")) neden.push("telefon sunucuya karsilamaBitti gönderdi");
  } finally {
    await k.js(CASUS_KALDIR).catch(() => {});
    await k.js(`document.getElementById("karsilama").classList.add("gizli"), true`).catch(() => {});
  }
  return neden.length ? neden.join(" | ") : true;
}

const senaryolar = [
  { ad: "G13-1 İlk açılış karşılaması: dört adım, örnek panel, QR, OBS isteğe bağlı, Atla/Geri/Başla", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: g13Pc },
  { ad: "G13-2 Verileri sıfırla: kırmızı onay, Vazgeç'te istek yok, onayda istek gider", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: g13Sifir },
  { ad: "G13-1t Telefonda tanıtım: sadece tanıtım + hazır, sunucuya bir şey gitmez", cihaz: "telefon", birKez: true, calis: g13Tel },
];
module.exports = { senaryolar };
