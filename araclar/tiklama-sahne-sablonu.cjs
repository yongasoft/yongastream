// Tıklama bekçisinin "Kendi sahne şablonu" senaryoları (iş kartı K; tiklama-senaryolar.cjs bunları listesine ekler).
//   K-1   bilgisayar: OBS → Sahne ekle → Şablondan → Şablonlarım → "Kendi şablonunu yap": hazırdan başla (kopyası gelir, hazır değişmez),
//         kutu ekle, gerçek fareyle sürükle ve sağ alt tutamaktan boyutlandır, türünü seç, klavyeyle taşı (ok) ve sil (Delete);
//         ad verip kaydet → listede hazırların yanında; şablona basınca OBS'e gönderme penceresi (kaynak seçimi programın bandında yok);
//         sil (tek düğme + onay) → listeden gider
//   K-1t  Sahip telefon: OBS bölümünde "Şablonlarım" → "OBS'e gönder" (sadece kimlik gider; sahte OBS'te sahne kurulur)
// Kopya ortamdadır (sahte OBS, ayrı veri); deneme şablonları sonunda silinir.
const { uyu } = require("./pencere-ortak.cjs");

const AD = "Tıklama şablonu";
// Bir öğenin ekrandaki ortası (görünür değilse null)
const orta = (k, ifade) => k.js(`(function () { var e = ${ifade}; if (!e || !__tk.gor(e)) return null; e.scrollIntoView({ block: "center" }); var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; })()`);
const TUV = `document.querySelector(".sahne-tuval-pencere .p-tuv")`;
const kutular = (k) => k.js(`(function () { var t = ${TUV}; return t && t.kutular ? t.kutular() : null; })()`);
async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}

async function k1(k) {
  const l = [];
  try {
    await k.js(`(function () { bolumAc("obs", true); sahneSablonPenceresi(); return true; })()`);
    if (!(await bekle(k, `SAHNE_BILGI && SAHNE_BILGI.duzenler`, 12000))) return "Sahne şablonları: OBS bilgisi gelmedi (sahte OBS)";
    const hazirOnce = await k.js(`JSON.stringify(SAHNE_BILGI.duzenler)`);
    // "Kendi şablonunu yap"
    const ac = await k.tikla(`$[].slice.call(document.querySelectorAll("#sahneSablonlarim .dugme")).filter(function (b) { return (b.getAttribute("data-ipucu") || b.textContent.trim()) === T("a.sahneler.kendiSablonunuYap"); })[0]`);
    if (ac !== "tamam") return "\"Kendi şablonunu yap\" düğmesine basılamadı: " + ac;
    if (!(await bekle(k, TUV))) return "Tuval düzenleyici açılmadı";
    // Hazırdan başla: son hazır şablon (ekran + köşede kamera)
    const hz = await k.tikla(`$[].slice.call(document.querySelectorAll(".sahne-tuval-pencere .p-duzenler .p-duzen")).pop()`);
    let kl = await kutular(k);
    const son = JSON.parse(hazirOnce).pop();
    if (hz !== "tamam" || !kl || kl.length !== son.kutular.length || kl[0].tur !== son.kutular[0].tur) l.push("hazırdan başla tuvale kopyayı getirmedi (" + hz + ", " + JSON.stringify(kl) + ")");
    // Kutu ekle
    await k.tikla(`$document.querySelector(".sahne-tuval-pencere .p-tuv-arac .dugme")`);
    kl = await kutular(k);
    if (!kl || kl.length !== son.kutular.length + 1) l.push("Kutu ekle çalışmadı: " + (kl && kl.length));
    const i = kl.length - 1, once = kl[i];
    // Gerçek fareyle sürükle (kutunun ortasından)
    const n = await orta(k, `document.querySelectorAll(".sahne-tuval-pencere .p-tuv-kutu")[${i}]`);
    if (!n) l.push("yeni kutu görünmüyor");
    else {
      await k.surukle(n.x - n.w / 4, n.y - n.h / 4, n.x - n.w / 4 + 60, n.y - n.h / 4 + 40);
      await uyu(150);
      const s1 = (await kutular(k))[i];
      if (!(s1.x > once.x && s1.y > once.y && s1.w === once.w && s1.h === once.h)) l.push("sürükleme kutuyu taşımadı: " + JSON.stringify([once, s1]));
      // Sağ alt tutamaktan boyutlandır
      const t = await orta(k, `document.querySelectorAll(".sahne-tuval-pencere .p-tuv-kutu")[${i}].querySelector(".p-tuv-tutamak")`);
      if (!t) l.push("boyutlandırma tutamağı görünmüyor");
      else {
        await k.surukle(t.x, t.y, t.x + 50, t.y + 30);
        await uyu(150);
        const s2 = (await kutular(k))[i];
        if (!(s2.w > s1.w && s2.h > s1.h && s2.x === s1.x && s2.y === s1.y)) l.push("tutamak boyutlandırmadı: " + JSON.stringify([s1, s2]));
      }
    }
    // Türünü seç (seçili kutu)
    await k.js(`(function () { var s = document.querySelector(".sahne-tuval-pencere .p-tuv-arac select"); s.value = "kayan"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    const tr = await k.js(`(function () { var b = document.querySelectorAll(".sahne-tuval-pencere .p-tuv-kutu")[${i}]; return { tur: ${TUV}.kutular()[${i}].tur, sinif: b ? b.className : "" }; })()`);
    if (tr.tur !== "kayan" || !/\bkayan\b/.test(tr.sinif)) l.push("tür seçimi kutuya geçmedi: " + JSON.stringify(tr));
    // Klavye: sağ ok %1 taşır, Delete siler
    const xOnce = (await kutular(k))[i].x;
    await k.js(`(function () { document.querySelectorAll(".sahne-tuval-pencere .p-tuv-kutu")[${i}].focus(); return true; })()`);
    await k.tus("ArrowRight", "ArrowRight", 39);
    const xSonra = (await kutular(k))[i].x;
    if (Math.abs(xSonra - xOnce - 0.01) > 0.0001 && xOnce < 0.7) l.push(`sağ ok taşımadı (${xOnce} → ${xSonra})`);
    await k.tus("Delete", "Delete", 46);
    kl = await kutular(k);
    if (kl.length !== son.kutular.length) l.push("Delete kutuyu silmedi");
    // Hazır şablonun kendisi değişmedi
    if ((await k.js(`JSON.stringify(SAHNE_BILGI.duzenler)`)) !== hazirOnce) l.push("hazır şablon değişti");
    // Ad ver, kaydet → listede
    await k.js(`(function () { var g = document.querySelector(".sahne-tuval-pencere input[type=text], .sahne-tuval-pencere input:not([type])"); g.value = ${JSON.stringify(AD)}; g.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    const kd = await k.tikla(`$[].slice.call(document.querySelectorAll(".sahne-tuval-pencere .dugme.ana")).filter(__tk.gor).pop()`);
    if (kd !== "tamam") l.push("Kaydet'e basılamadı: " + kd);
    const geldi = await bekle(k, `SAHNE_SABLONLARI.some(function (s) { return s.ad === ${JSON.stringify(AD)}; }) && [].some.call(document.querySelectorAll("#sahneSablonlarim .p-duzen-ad"), function (e) { return e.textContent === ${JSON.stringify(AD)}; })`, 6000);
    if (!geldi) return l.concat("kaydedilen şablon listede görünmedi").join(" | ");
    if (await k.js(`!!document.querySelector(".sahne-tuval-pencere .p-tuv")`)) l.push("kaydedince pencere kapanmadı");
    // Şablona bas → OBS'e gönderme penceresi; kaynak seçimi kamera/ekran kutularında var
    const g = await k.tikla(`$[].slice.call(document.querySelectorAll("#sahneSablonlarim .p-duzen")).filter(function (e) { return e.textContent.indexOf(${JSON.stringify(AD)}) >= 0; })[0]`);
    const pen = await bekle(k, `document.querySelector("#katman .panel") && document.querySelectorAll("#katman .panel select").length >= 2`);
    if (g !== "tamam" || !pen) l.push("şablona basınca OBS'e gönderme penceresi açılmadı (" + g + ")");
    await k.js(`panelKapat(); sahneSablonPenceresi(); true`); // liste penceresi şablona basınca kapanmıştı
    await uyu(300);
    // Sil: tek düğme + onay
    const sl = await k.tikla(`$document.querySelector("#sahneSablonlarim .dugme[aria-label=" + JSON.stringify(T("a.sahneler.sablonuSil", { ad: ${JSON.stringify(AD)} })) + "]")`);
    await uyu(300);
    const ev = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`);
    const gitti = await bekle(k, `!SAHNE_SABLONLARI.some(function (s) { return s.ad === ${JSON.stringify(AD)}; })`, 5000);
    if (sl !== "tamam" || ev !== "tamam" || !gitti) l.push(`silme çalışmadı (sil ${sl}, onay ${ev})`);
    k.adim("K-1 şablon düzenleyici", true, JSON.stringify({ kutu: kl.length }));
    return l.length ? l.join(" | ") : true;
  } finally {
    await k.js(`(function () { try { panelKapat(); sahnePencereKapat(); [].forEach.call(document.querySelectorAll(".sahne-tuval-pencere"), function (p) { var d = p.closest(".onay-perde"); if (d && d.kapat) d.kapat(); }); } catch (e) {} SAHNE_SABLONLARI.filter(function (s) { return s.ad === ${JSON.stringify(AD)}; }).forEach(function (s) { baglanti.gonder({ tip: "sahneSablonSil", id: s.id }); }); return true; })()`);
  }
}

async function k1t(k) {
  const l = [];
  let id = "";
  try {
    // Önceki senaryolar telefonun rolünü düşürmüş olabilir (tam turda): Sahip değilse düğme hiç görünmemeli, gönderme denenmez
    const rol = await k.js(`({ tanim: tanimYazar(), uzak: document.body.classList.contains("uzak") })`);
    if (!rol.tanim) {
      await k.js(`(function () { try { panelKapat(); sahnePencereKapat(); [].forEach.call(document.querySelectorAll(".sahne-tuval-pencere"), function (p) { var d = p.closest(".onay-perde"); if (d && d.kapat) d.kapat(); }); } catch (e) {} bolumAc("obs", true); if (typeof obsCiz === "function") obsCiz(); return true; })()`);
      await uyu(300);
      const yok = await k.js(`![].some.call(document.querySelectorAll("#obsSahneler .dugme"), function (b) { return b.textContent.indexOf(T("a.sahneler.sablonlarim")) >= 0; })`);
      k.adim("K-1t telefon bu turda Sahip değil: Şablonlarım düğmesi yok", yok);
      return yok ? true : "Sahip olmayan telefonda Şablonlarım düğmesi görünüyor";
    }
    // Sahip telefon şablonu kaydeder (tanım yazabilir), liste gelir
    await k.js(`(function () { window.__ksSonuc = null; if (!window.__ksDin) { window.__ksDin = true; baglanti.on("sahneOlusturSonuc", function (m) { window.__ksSonuc = m; }); }
      baglanti.gonder({ tip: "sahneSablonKaydet", istek: 77, sablon: { ad: ${JSON.stringify(AD)}, kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "kamera" }] } }); return true; })()`);
    if (!(await bekle(k, `SAHNE_SABLONLARI.some(function (s) { return s.ad === ${JSON.stringify(AD)}; })`, 5000))) return "Sahip telefona şablon listesi gelmedi";
    id = await k.js(`SAHNE_SABLONLARI.filter(function (s) { return s.ad === ${JSON.stringify(AD)}; })[0].id`);
    // Önceki senaryodan açık kalan pencere olmasın; OBS bölümü yeniden çizilir (şerit telefonda yatay kayar: düğme görünür yere getirilir)
    await k.js(`(function () { try { panelKapat(); sahnePencereKapat(); [].forEach.call(document.querySelectorAll(".sahne-tuval-pencere"), function (p) { var d = p.closest(".onay-perde"); if (d && d.kapat) d.kapat(); }); } catch (e) {} bolumAc("obs", true); if (typeof obsCiz === "function") obsCiz(); return true; })()`);
    const DUGME = `[].slice.call(document.querySelectorAll("#obsSahneler .dugme")).filter(function (b) { return b.textContent.indexOf(T("a.sahneler.sablonlarim")) >= 0; })[0]`;
    const var_ = await bekle(k, DUGME, 4000);
    const durum = await k.js(`(function () { var b = ${DUGME}; if (b) b.scrollIntoView({ block: "center", inline: "center" });
      return { var: !!b, gorunur: !!b && __tk.gor(b), bolum: aktifBolum, uzak: document.body.classList.contains("uzak"), tanim: tanimYazar(), sablon: SAHNE_SABLONLARI.length, obs: !!OBS && baglantiDurum }; })()`);
    await uyu(300);
    const d = var_ ? await k.tikla(`$${DUGME}`) : "yok";
    if (d !== "tamam") return "OBS bölümünde \"Şablonlarım\" düğmesi yok: " + d + " " + JSON.stringify(durum);
    if (!(await bekle(k, `document.querySelector("#katman .panel .p-satir")`))) return "Şablonlarım listesi açılmadı";
    const g = await k.tikla(`$[].slice.call(document.querySelectorAll("#katman .panel .p-satir")).filter(function (e) { return e.textContent.indexOf(${JSON.stringify(AD)}) >= 0; })[0].querySelector(".dugme")`);
    if (g !== "tamam") l.push("OBS'e gönder düğmesine basılamadı: " + g);
    const sonuc = await bekle(k, `window.__ksSonuc`, 8000) ? await k.js(`window.__ksSonuc`) : null;
    if (!sonuc || !sonuc.ok) l.push("sahne kurulmadı: " + JSON.stringify(sonuc));
    k.adim("K-1t telefondan OBS'e gönder", true, JSON.stringify(sonuc && { ok: sonuc.ok, ad: sonuc.sahneAdi, hata: sonuc.hata }));
    return l.length ? l.join(" | ") : true;
  } finally {
    await k.js(`(function () { try { panelKapat(); sahnePencereKapat(); [].forEach.call(document.querySelectorAll(".sahne-tuval-pencere"), function (p) { var d = p.closest(".onay-perde"); if (d && d.kapat) d.kapat(); }); } catch (e) {} SAHNE_SABLONLARI.filter(function (s) { return s.ad === ${JSON.stringify(AD)}; }).forEach(function (s) { baglanti.gonder({ tip: "sahneSablonSil", id: s.id }); }); return true; })()`);
  }
}

const senaryolar = [
  { ad: "K-1 Kendi sahne şablonu: hazırdan başla, ekle, sürükle, boyutlandır, tür, klavye, kaydet, OBS'e gönder penceresi, sil", cihaz: "bilgisayar", birKez: true, calis: k1 },
  { ad: "K-1t Kendi sahne şablonu: Sahip telefondan OBS'e gönder", cihaz: "telefon", birKez: true, calis: k1t },
];
module.exports = { senaryolar };
