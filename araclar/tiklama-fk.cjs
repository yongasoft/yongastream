// Tıklama bekçisinin iş kartı FK senaryoları (tiklama-senaryolar.cjs bunları listesine ekler; tek başına: -- --senaryo FK).
//   FK-1  bilgisayar: OBS → Sahne ekle → Şablondan → "Kendi şablonunu yap": kutu ekle, türünü "Sayaç" yap → "Hangisi" seçimi sayaçlarla çıkar,
//         kutunun yazısında sayacın adı; "Yayın ekranı" → Ekranlar bölümündeki ekranlar; "Kamera" → seçim kaybolur, kimlik silinir;
//         sayaçla kaydet → şablonda kimlik; sonra şablon silinir
//   FK-2  bilgisayar (OG gönderme kutusu): ekranda "OBS için ekle" → rozet 1; kutu penceresi "OBS'e gönderilecekler"de o satır; çarpıyla
//         çıkar (boş, rozet gizli); "Eksik olanların hepsini ekle" doldurur; yayın ekranı satırının üstüne gelince önizleme önde, arka
//         hafif bulanık, satır net, katmanlar fareyi yutmaz, çıkınca kalkar (TIKLAMA_RESIM=<klasör> → og-onizleme-<tema>.png); Vazgeç.
//         OBS'e hiçbir şey gönderilmez
// Kopya ortamdadır (sahte OBS, ayrı veri). Sayaç yoksa deneme sayacı kurulur ve sonunda eski listeye dönülür.
const { uyu } = require("./pencere-ortak.cjs");

const AD = "FK tıklama şablonu";
const TUV = `document.querySelector(".sahne-tuval-pencere .p-tuv")`;
const kutular = (k) => k.js(`(function () { var t = ${TUV}; return t && t.kutular ? t.kutular() : null; })()`);
async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}
// Araç satırındaki seçimler: [0] tür, [1] "Hangisi"
const sec = (k, i, deger) => k.js(`(function () { var s = document.querySelectorAll(".sahne-tuval-pencere .p-tuv-arac select")[${i}]; s.value = ${JSON.stringify(deger)}; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
const hangisi = (k) => k.js(`(function () { var s = document.querySelectorAll(".sahne-tuval-pencere .p-tuv-arac select")[1]; var a = s && s.closest(".alan"); return { gorunur: !!(a && __tk.gor(a)), secenek: s ? [].map.call(s.options, function (o) { return o.value; }) : [] }; })()`);

// Sayaç yoksa deneme sayacı; döner: eski liste (sonunda geri yüklemek için) ya da null
async function sayacHazirla(k) {
  if (await k.js(`SAYIM_TANIM.length > 0`)) return null;
  await k.js(`(function () { baglanti.gonder({ tip: "sayacKaydet", liste: [{ id: "fkSayac", ad: "FK sayaç" }], temel: sayimSurum }); return true; })()`);
  await bekle(k, `SAYIM_TANIM.length > 0`, 4000);
  return [];
}

async function fk1(k) {
  const l = [];
  let eski = null;
  try {
    eski = await sayacHazirla(k);
    await k.js(`(function () { bolumAc("obs", true); sahneSablonPenceresi(); return true; })()`);
    if (!(await bekle(k, `SAHNE_BILGI && SAHNE_BILGI.duzenler`, 12000))) return "Sahne şablonları: OBS bilgisi gelmedi (sahte OBS)";
    const ac = await k.tikla(`$[].slice.call(document.querySelectorAll("#sahneSablonlarim .dugme")).filter(function (b) { return (b.getAttribute("data-ipucu") || b.textContent.trim()) === T("a.sahneler.kendiSablonunuYap"); })[0]`);
    if (ac !== "tamam") return "\"Kendi şablonunu yap\" düğmesine basılamadı: " + ac;
    if (!(await bekle(k, TUV))) return "Tuval düzenleyici açılmadı";
    const h0 = await hangisi(k);
    if (h0.gorunur) l.push("kamera kutusunda \"Hangisi\" görünüyor");
    await k.tikla(`$document.querySelector(".sahne-tuval-pencere .p-tuv-arac .dugme")`); // Kutu ekle (yeni kutu seçili)
    const kl0 = await kutular(k), i = kl0.length - 1;
    // Sayaç
    await sec(k, 0, "sayac");
    const sayaclar = await k.js(`SAYIM_TANIM.map(function (t) { return t.id; })`);
    const h1 = await hangisi(k), k1 = (await kutular(k))[i];
    const yazi = await k.js(`document.querySelectorAll(".sahne-tuval-pencere .p-tuv-kutu")[${i}].textContent`);
    const sayacAd = await k.js(`(SAYIM_TANIM.filter(function (t) { return t.id === ${JSON.stringify(k1 && k1.hedef)}; })[0] || {}).ad || ""`);
    if (!h1.gorunur || JSON.stringify(h1.secenek) !== JSON.stringify(sayaclar)) l.push("Sayaç seçilince \"Hangisi\" sayaçlarla çıkmadı: " + JSON.stringify([h1, sayaclar]));
    if (!k1 || k1.tur !== "sayac" || k1.hedef !== sayaclar[0]) l.push("sayaç kutusu ilk sayacın kimliğini almadı: " + JSON.stringify(k1));
    if (!sayacAd || yazi.indexOf(sayacAd) < 0) l.push("kutunun yazısında sayacın adı yok: " + yazi);
    // Yayın ekranı
    await sec(k, 0, "yayinEkrani");
    const ekranlar = await k.js(`((V.ekranlar || {}).liste || []).map(function (e) { return e.id; })`);
    const h2 = await hangisi(k);
    if (!h2.gorunur || JSON.stringify(h2.secenek) !== JSON.stringify(ekranlar)) l.push("Yayın ekranı seçilince \"Hangisi\" Ekranlar listesiyle çıkmadı: " + JSON.stringify([h2, ekranlar]));
    if (ekranlar.length > 1) {
      await sec(k, 1, ekranlar[1]);
      if ((await kutular(k))[i].hedef !== ekranlar[1]) l.push("\"Hangisi\" seçimi kutuya geçmedi");
    }
    // Kamera: seçim kaybolur, kimlik silinir
    await sec(k, 0, "kamera");
    const h3 = await hangisi(k), k3 = (await kutular(k))[i];
    if (h3.gorunur || (k3 && k3.hedef !== undefined)) l.push("kameraya dönünce \"Hangisi\" kalmadı/kimlik silinmedi: " + JSON.stringify([h3.gorunur, k3]));
    // Sayaçla kaydet
    await sec(k, 0, "sayac");
    await k.js(`(function () { var g = document.querySelector(".sahne-tuval-pencere input[type=text], .sahne-tuval-pencere input:not([type])"); g.value = ${JSON.stringify(AD)}; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    const kd = await k.tikla(`$[].slice.call(document.querySelectorAll(".sahne-tuval-pencere .dugme.ana")).filter(__tk.gor).pop()`);
    if (kd !== "tamam") l.push("Kaydet'e basılamadı: " + kd);
    const kayitli = await bekle(k, `SAHNE_SABLONLARI.some(function (s) { return s.ad === ${JSON.stringify(AD)} && s.kutular.some(function (b) { return b.tur === "sayac" && b.hedef === ${JSON.stringify(sayaclar[0])}; }); })`, 6000);
    if (!kayitli) l.push("sayaç kutulu şablon kimliğiyle kaydedilmedi");
    k.adim("FK-1 sayaç / yayın ekranı kutusu", true, JSON.stringify({ sayac: sayaclar.length, ekran: ekranlar.length }));
    return l.length ? l.join(" | ") : true;
  } finally {
    await k.js(`(function () { try { panelKapat(); sahnePencereKapat(); [].forEach.call(document.querySelectorAll(".sahne-tuval-pencere"), function (p) { var d = p.closest(".onay-perde"); if (d && d.kapat) d.kapat(); }); } catch (e) {} SAHNE_SABLONLARI.filter(function (s) { return s.ad === ${JSON.stringify(AD)}; }).forEach(function (s) { baglanti.gonder({ tip: "sahneSablonSil", id: s.id }); }); return true; })()`);
    if (eski) { await uyu(300); await k.js(`(function () { baglanti.gonder({ tip: "sayacKaydet", liste: ${JSON.stringify(eski)}, temel: sayimSurum }); return true; })()`); await bekle(k, `SAYIM_TANIM.length === ${eski.length}`, 4000); }
  }
}

// OG (gönderme kutusu): ekranın "OBS için ekle"si kutuya koyar (rozet 1), kutu penceresi "OBS'e gönderilecekler" o satırı gösterir,
// çarpıyla çıkar (boş durum, rozet gizli), "Eksik olanların hepsini ekle" doldurur (rozet = satır sayısı); Vazgeç. Gönder'e basılmaz
// (gönderme duman testinde, sahte OBS'in istek kaydıyla).
async function fk2(k) {
  const l = [];
  const PEN = `[].filter.call(document.querySelectorAll("[role=dialog]"), function (p) { return __tk.gor(p); }).pop()`;
  const pencere = () => k.js(`(function () { var p = ${PEN}; if (!p) return null; return { baslik: (p.querySelector("h4") || {}).textContent || "", satir: p.querySelectorAll(".obs-kutu-satir").length,
    bos: !!p.querySelector(".bos-durum"), rozet: (function (r) { return r && !r.hidden ? r.textContent : ""; })(document.querySelector("#ekranHepsiObs .p-dugme-sayi")) }; })()`);
  try {
    await k.js(`(function () { bolumAc("ekran", true); OBS_KUTUSU = []; obsKutuSayi(); return true; })()`);
    if (!(await bekle(k, `OBS && OBS.sahneler && OBS.sahneler.length && document.getElementById("ekranHepsiObs")`, 12000))) return "Ekranlar: OBS bağlı değil ya da düğme yok (sahte OBS)";
    const ekranId = await k.js(`((V.ekranlar || {}).liste || [])[0] ? V.ekranlar.liste[0].id : ""`);
    if (!ekranId) return "Ekranlar'da ekran yok";
    await k.js(`(function () { ekranAc(${JSON.stringify(ekranId)}); return true; })()`);
    if (!(await bekle(k, `[].some.call(document.querySelectorAll(".obs-kutu-ekle"), __tk.gor)`, 4000))) return "ekranın \"OBS için ekle\" düğmesi görünmüyor";
    const e1 = await k.tikla(`$[].filter.call(document.querySelectorAll(".obs-kutu-ekle"), __tk.gor)[0]`);
    const r1 = await k.js(`(function (r) { return r && !r.hidden ? r.textContent : ""; })(document.querySelector("#ekranHepsiObs .p-dugme-sayi"))`);
    if (e1 !== "tamam" || r1 !== "1") l.push("\"OBS için ekle\" sonrası rozet 1 değil: " + e1 + " " + r1);
    const g = await k.tikla(`$document.getElementById("ekranHepsiObs")`);
    if (g !== "tamam") return l.concat("kutu düğmesine basılamadı: " + g).join(" | ");
    const beklenenBaslik = await k.js(`T("a.ekranlar.gonderilecekler")`);
    await bekle(k, `(${PEN}) && (${PEN}).querySelector("h4") && (${PEN}).querySelector("h4").textContent === ${JSON.stringify(beklenenBaslik)}`, 8000);
    const p1 = await pencere();
    if (!p1 || p1.baslik !== beklenenBaslik || p1.satir !== 1) l.push("pencerede eklenen tek satır yok: " + JSON.stringify(p1));
    const c1 = await k.tikla(`$(${PEN}).querySelector(".obs-kutu-satir .dugme")`);
    await uyu(300);
    const p2 = await pencere();
    if (c1 !== "tamam" || !p2 || p2.satir !== 0 || !p2.bos || p2.rozet !== "") l.push("çarpıyla çıkarınca kutu boşalmadı: " + c1 + " " + JSON.stringify(p2));
    const eksikYazi = await k.js(`T("a.ekranlar.eksikleriEkle", { sayi: 0 }).split("(")[0].trim()`);
    const h = await k.tikla(`$[].filter.call((${PEN}).querySelectorAll(".dugme"), function (b) { return b.textContent.indexOf(${JSON.stringify(eksikYazi)}) === 0; })[0]`);
    await uyu(300);
    const p3 = await pencere();
    if (h !== "tamam" || !p3 || !p3.satir || p3.rozet !== String(p3.satir)) l.push("\"Eksik olanların hepsini ekle\" kutuyu doldurmadı: " + h + " " + JSON.stringify(p3));
    // OG Ek: bir yayın ekranı satırının üstüne gelince önizleme en önde (canlı ekran sayfası), arkadaki bütün ekran hafif bulanık
    // (pencerenin perdesi + pencerenin içindeki katman), satır net (katmanın üstünde); katmanlar fareyi yutmaz; çıkınca hepsi kalkar
    const resim = !!process.env.TIKLAMA_RESIM && (await k.js(`innerWidth`)) >= 1000; // görüntü geniş pencerede (önizleme pencerenin yanında)
    const ekranAd = await k.js(`(V.ekranlar.liste[0] || {}).ad || ""`);
    const ust = await k.js(`(function () { var p = ${PEN}; var s = [].filter.call(p.querySelectorAll(".obs-kutu-satir"), function (r) { return r.textContent.indexOf(${JSON.stringify(ekranAd)}) >= 0; })[0];
      if (!s) return false; window.__ogSatir = s; s.dispatchEvent(new MouseEvent("mouseenter")); return true; })()`);
    const onz = ust && await bekle(k, `document.querySelector(".p-onizle-kutu.acik iframe")`, 3000);
    await uyu(400);
    const o1 = await k.js(`(function () { var k = document.querySelector(".p-onizle-kutu"), d = document.querySelector(".onay-perde.p-onizle-arka"), ic = document.querySelector(".p-onizle-perde.ic"), s = window.__ogSatir;
      var cs = function (e, a) { return e ? getComputedStyle(e)[a] : ""; };
      return { kutu: !!k, adres: k && k.querySelector("iframe") ? k.querySelector("iframe").getAttribute("src") : "", arka: /blur/.test(cs(d, "backdropFilter")), ic: !!ic && /blur/.test(cs(ic, "backdropFilter")),
        fare: cs(k, "pointerEvents") + "/" + cs(ic, "pointerEvents"), satirUstte: !!s && s.classList.contains("p-onizle-satir") && +cs(s, "zIndex") > +cs(ic, "zIndex"),
        onde: +cs(k, "zIndex") > +cs(d, "zIndex") }; })()`);
    if (!onz || !o1 || !o1.kutu || !/^\/mevcut\/mola_ekrani\.html\?ekran=/.test(o1.adres) || !o1.arka || !o1.ic || o1.fare !== "none/none" || !o1.satirUstte || !o1.onde)
      l.push("üstüne gelince önizleme/bulanıklık beklenen gibi değil: " + JSON.stringify(o1));
    if (resim) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/og-onizleme-${await k.js(`localStorage.getItem("yongastream_tema") || ""`)}.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    // Hareketi azalt: bulanıklık kuralı kapanıyor (stil dosyasında reduced-motion içinde backdrop-filter: none)
    const azalt = await k.js(`[].some.call(document.styleSheets, function (ss) { try { return [].some.call(ss.cssRules, function (r) { return r.media && /reduce/.test(r.media.mediaText) && /p-onizle-arka[^}]*backdrop-filter: none/.test(r.cssText); }); } catch (e) { return false; } })`);
    if (!azalt) l.push("hareketi azalt'ta bulanıklığı kapatan kural yok");
    await k.js(`(function () { window.__ogSatir.dispatchEvent(new MouseEvent("mouseleave")); return true; })()`);
    await uyu(200);
    const o2 = await k.js(`!document.querySelector(".p-onizle-kutu, .p-onizle-perde, .onay-perde.p-onizle-arka, .p-onizle-satir")`);
    if (!o2) l.push("fare çekilince önizleme/bulanıklık kalkmadı");
    const vz = await k.tikla(`$[].slice.call((${PEN}).querySelectorAll(".dugme")).filter(function (b) { return __tk.gor(b) && b.textContent.indexOf(T("a.ayarMenusu.vazgec")) >= 0; }).pop()`);
    if (vz !== "tamam") l.push("Vazgeç'e basılamadı: " + vz);
    k.adim("FK-2 / OG gönderme kutusu", true, JSON.stringify({ eksik: p3 && p3.satir }));
    return l.length ? l.join(" | ") : true;
  } finally {
    await k.js(`(function () { try { OBS_KUTUSU = []; obsKutuSayi(); } catch (e) {} return true; })()`);
  }
}

const senaryolar = [
  { ad: "FK-1 Sahne şablonu: sayaç ve yayın ekranı kutusu (Hangisi seçimi, kimlikle kaydet)", cihaz: "bilgisayar", birKez: true, calis: fk1 },
  { ad: "FK-2 OG gönderme kutusu: OBS için ekle, çıkar, eksiklerin hepsini ekle, üstüne gelince önizleme", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: fk2 },
];
module.exports = { senaryolar };
