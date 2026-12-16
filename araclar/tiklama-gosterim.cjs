// Tıklama bekçisinin M3 senaryoları (isler/M3-gosterim-gorunus-hatasi.md; tiklama-senaryolar.cjs bunları listesine ekler).
// Bulgu (10.12, gerçek telefonda): "Adım adım gösterimlerde düzen kayıyor, telefon yüzü yuvarlak, her şey iç içe geçmiş gibi."
//   M3-1t  telefon: dik (360×800, 412×915) ve yan (800×360, 915×412), koyu ve açık tema; Ayarlar → Rehber → "Adım adım gösterimler"in
//          her konusunun her adımında sahnedeki parçalar (bilgisayar penceresi, telefon çizimi ve içleri) sahne kutusunun içinde,
//          birbirinin üstüne binmiyor, içerikleri kutularından taşmıyor; telefon çiziminin ekranı gerçek telefon oranında (boy/en 1.9–2.5)
//          ve köşesi ekran eninin en çok %15'i; el hedefinin üstünde.
//   M3-1   bilgisayar (1366 ve 1024): aynı ölçüm (bilgisayar görünümü bozulmasın).
// TIKLAMA_RESIM verilirse her adımın gösterim görüntüsü o klasöre yazılır (gosterim-<cihaz>-<en>x<boy>-<tema>-<konu>-<adım>.png).
// Kopya ortamdadır; gerçek tuş/fare yok. Tema sonunda koyuya döner.
const fs = require("node:fs");
const path = require("node:path");
const { uyu } = require("./pencere-ortak.cjs");

// Sayfada çalışır: o an sahnede görünenin ölçümü; kötü bulguların listesi
const OLC = `(function () {
  var kotu = [], g = document.querySelector("#rehberGosterim .p-gos-yer > .p-gos");
  if (!g) return ["oynatıcı yok"];
  var sahne = g.querySelector(".p-gos-sahne"), S = sahne.getBoundingClientRect(), T = 1.5;
  var gor = function (e) { var r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5 && getComputedStyle(e).visibility !== "hidden"; };
  var ad = function (e) { var c = (typeof e.className === "string" ? e.className : "").trim().split(/\\s+/).filter(function (x) { return x && x.indexOf("p-gos-vurgu") < 0; }).slice(0, 2).join("."); return e.tagName.toLowerCase() + (c ? "." + c : ""); };
  var icinde = function (r, k) { return r.left >= k.left - T && r.right <= k.right + T && r.top >= k.top - T && r.bottom <= k.bottom + T; };
  var biner = function (a, b) { return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2; };
  var parcalar = [].filter.call(sahne.children, function (e) { return !e.classList.contains("p-gos-imlec") && gor(e); });
  parcalar.forEach(function (p) { if (!icinde(p.getBoundingClientRect(), S)) kotu.push(ad(p) + " sahne kutusunun dışına çıkıyor"); });
  for (var i = 0; i < parcalar.length; i++) for (var j = i + 1; j < parcalar.length; j++)
    if (biner(parcalar[i].getBoundingClientRect(), parcalar[j].getBoundingClientRect())) kotu.push(ad(parcalar[i]) + " ile " + ad(parcalar[j]) + " üst üste biniyor");
  // Kutuların içi: pencere içi ve telefon ekranının içi; görünen çocuklar kutunun içinde ve birbirinin üstünde değil
  [].forEach.call(sahne.querySelectorAll(".p-gos-masa-ic, .p-gos-tel, .cihaz-ekran"), function (k) {
    var K = k.getBoundingClientRect(), c = [].filter.call(k.children, function (e) { return gor(e) && getComputedStyle(e).position !== "absolute"; });
    c.forEach(function (e) { if (!icinde(e.getBoundingClientRect(), K)) kotu.push(ad(e) + " " + ad(k) + " kutusundan taşıyor"); });
    for (var i = 0; i < c.length; i++) for (var j = i + 1; j < c.length; j++)
      if (biner(c[i].getBoundingClientRect(), c[j].getBoundingClientRect())) kotu.push(ad(k) + " içinde " + ad(c[i]) + " ile " + ad(c[j]) + " üst üste biniyor");
  });
  // Sahnedeki her görünen öğe sahnenin içinde (kesilmiyor)
  [].forEach.call(sahne.querySelectorAll("*"), function (e) {
    if (e.closest(".p-gos-imlec") || e.ownerSVGElement || !gor(e)) return;
    if (!icinde(e.getBoundingClientRect(), S)) kotu.push(ad(e) + " sahnenin dışında kalıyor (kesiliyor)");
  });
  // Telefon çizimi: ekranı gerçek telefon oranında, köşesi ekranına göre ölçülü
  [].forEach.call(sahne.querySelectorAll(".cihaz-kasa"), function (k) {
    // Kendi CSS px'inde (sahne küçültülmüşse köşe de en de aynı oranda küçülür; getComputedStyle küçültülmemiş değeri verir)
    var e = k.querySelector(".cihaz-ekran"), r = { width: e.offsetWidth, height: e.offsetHeight }, yatay = k.classList.contains("yatay");
    var oran = yatay ? r.width / r.height : r.height / r.width, kose = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0;
    if (!(oran >= 1.9 && oran <= 2.5)) kotu.push("telefon çiziminin oranı " + oran.toFixed(2) + " (beklenen 1.9–2.5)");
    if (kose > Math.min(r.width, r.height) * .15) kotu.push("telefon çiziminin köşesi " + Math.round(kose) + " px, ekran eni " + Math.round(Math.min(r.width, r.height)) + " px (en çok %15)");
  });
  // El: sahnenin içinde ve hedefin üstünde
  var el = sahne.querySelector(":scope > .p-gos-imlec"), h = sahne.querySelector(".p-gos-vurgu");
  if (el && h && !el.classList.contains("gizli")) {
    var m = new DOMMatrix(getComputedStyle(el).transform), x = S.left + m.e, y = S.top + m.f, hr = h.getBoundingClientRect();
    if (x < hr.left - T || x > hr.right + T || y < hr.top - T || y > hr.bottom + T) kotu.push("el hedefin üstünde değil");
  }
  // Dik telefonda oynatıcının tamamı (sahne + söz + adım düğmeleri) görünür alana sığar: üstte ve altta sabit duran çubukların arası
  if (matchMedia("(pointer: coarse)").matches && innerHeight > innerWidth) {
    var alt = innerHeight, ust = 0;
    [].forEach.call(document.querySelectorAll("body *"), function (e) {
      if (g.contains(e)) return; var p = getComputedStyle(e).position; if (p !== "fixed" && p !== "sticky") return;
      var r = e.getBoundingClientRect(); if (r.width < innerWidth * .5 || r.height < 1 || r.height > innerHeight * .5) return;
      if (r.top <= 1) ust = Math.max(ust, r.bottom); else if (r.bottom >= innerHeight - 1) alt = Math.min(alt, r.top);
    });
    for (var x = g.parentElement; x && x !== document.documentElement; x = x.parentElement) {
      var o = getComputedStyle(x).overflowY; if (o !== "auto" && o !== "scroll") continue;
      var kr = x.getBoundingClientRect(); ust = Math.max(ust, kr.top + x.clientTop); alt = Math.min(alt, kr.top + x.clientTop + x.clientHeight);
    }
    var gy = g.getBoundingClientRect().height;
    if (gy > alt - ust + T) kotu.push("oynatıcı görünür alana sığmıyor (" + Math.round(gy) + " px, görünür " + Math.round(alt - ust) + " px): adım düğmeleri alt çubuğun altında kalır");
  }
  // Yerleşim izi (adımlar arasında karşılaştırılır): sahne boyu, parçaların sahnedeki yeri ve boyu, sözün ve düğmelerin yeri
  var gr = g.getBoundingClientRect(), iz = { sahne: Math.round(S.height), denetim: Math.round((g.querySelector(".p-gos-denetim") || g).getBoundingClientRect().top - gr.top),
    parcalar: parcalar.map(function (p) { var r = p.getBoundingClientRect(); return [ad(p), Math.round(r.left - S.left), Math.round(r.top - S.top), Math.round(r.width), Math.round(r.height)]; }) };
  return { kotu: kotu.filter(function (x, i, l) { return l.indexOf(x) === i; }), iz: iz };
})()`;
// Adımlar arasında düzen kaymasın ("şeyler kayıyor, düzen kayıyor"): ilk adımın izine göre 2 px'ten fazla oynayan
function kaymaBul(once, simdi) {
  const l = [];
  if (Math.abs(once.sahne - simdi.sahne) > 2) l.push(`sahnenin boyu değişti (${once.sahne} → ${simdi.sahne} px)`);
  if (Math.abs(once.denetim - simdi.denetim) > 2) l.push(`söz ve düğmeler kaydı (${simdi.denetim - once.denetim} px)`);
  once.parcalar.forEach((p, i) => {
    const q = simdi.parcalar[i]; if (!q) return;
    const d = [1, 2, 3, 4].map((j) => Math.abs(p[j] - q[j]));
    if (Math.max(...d) > 2) l.push(`${p[0]} kaydı/boyu değişti (${p.slice(1).join(",")} → ${q.slice(1).join(",")})`);
  });
  return l;
}

async function m3(k, yer, olcuDizisi) {
  const p = k.durum().p, cihaz = k.durum().cihaz, RESIM = process.env.TIKLAMA_RESIM || "";
  if (RESIM) fs.mkdirSync(RESIM, { recursive: true });
  const kotu = [];
  try {
    for (const [w, h] of olcuDizisi) for (const tema of ["koyu", "acik"]) {
      await k.olcu(w, h);
      await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); window.dispatchEvent(new Event("resize")); return true; })()`);
      const ac = await k.js(`(async function () {
        var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
        ayarGrup = "rehber"; bolumAc("ayar", true); await u(300);
        var d = document.getElementById("r-gosterim"), yer = document.getElementById("rehberGosterim");
        if (!d || !yer) return null;
        d.open = true; await u(300);
        var s = yer.querySelector(".segment"); if (!s) return null;
        return [].map.call(s.querySelectorAll("[data-deger]"), function (b) { return b.dataset.deger; });
      })()`);
      if (!ac || !ac.length) return "Rehber'de gösterim konuları açılamadı";
      for (const id of ac) {
        const top = await k.js(`(async function () {
          var yer = document.getElementById("rehberGosterim"), g = gosterimKur(${JSON.stringify(id)}, { kendiliginden: false });
          yer.querySelector(".p-gos-yer").replaceChildren(g); return g.durum().toplam; })()`);
        let ilkIz = null;
        // 0..top-1: adıma atlanmış hâl; top: sonuna kadar oynatılmış hâl (son adımın değişikliği de sahnede)
        for (let i = 0; i <= top; i++) {
          const r0 = await k.js(`(async function () {
            var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
            var g = document.querySelector("#rehberGosterim .p-gos-yer > .p-gos");
            if (${i} < ${top}) g.atla(${i});
            else { g.atla(${top} - 1); g.oynat(); var t0 = Date.now(); while (!g.durum().bitti && Date.now() - t0 < 20000) await u(100); }
            await new Promise(function (c) { requestAnimationFrame(function () { requestAnimationFrame(c); }); });
            await u(60);
            return ${OLC}; })()`, 30000);
          const l = r0.kotu ? r0.kotu.slice() : [String(r0)];
          if (r0.iz) { if (!ilkIz) ilkIz = r0.iz; else l.push(...kaymaBul(ilkIz, r0.iz)); }
          const adimAd = i < top ? `adım ${i + 1}` : "sonunda";
          for (const x of l) kotu.push(`${w}×${h} ${tema} ${id} ${adimAd}: ${x}`);
          if (i === top) continue;
          if (RESIM) {
            // Bütün ekran (çubuklarla birlikte), oynatıcının başı görünür alanın tepesinde: her konunun ilk adımında
            if (i === 0) try {
              await k.js(`(function () { var g = document.querySelector("#rehberGosterim .p-gos-yer > .p-gos"); g.scrollIntoView({ block: "start" }); return true; })()`);
              await uyu(60);
              const c = await p.cdp("Page.captureScreenshot", { format: "png" }, 8000);
              fs.writeFileSync(path.join(RESIM, `ekran-${cihaz}-${w}x${h}-${tema}-${id}.png`), Buffer.from(c.data, "base64"));
            } catch (x) { k.ilerleme("görüntü alınamadı: " + x.message); }
            // Ekranda görüneni çeker (iç kaydırmalı bölümde ekran dışı çizilmez): gösterim ekrana sığmıyorsa üst ve alt iki görüntü
            for (const [blok, ek] of [["start", ""], ["end", "-alt"]]) {
              try {
                const r = await k.js(`(function () { var g = document.querySelector("#rehberGosterim .p-gos-yer > .p-gos"); g.scrollIntoView({ block: "${blok}" });
                  var r = g.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, vh: innerHeight }; })()`);
                if (ek && r.h + 16 <= r.vh) break;
                await uyu(60);
                const y0 = Math.max(0, r.y - 8), y1 = Math.min(r.vh, r.y + r.h + 8);
                const c = await p.cdp("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, r.x - 8), y: y0, width: r.w + 16, height: y1 - y0, scale: 1 } }, 8000);
                fs.writeFileSync(path.join(RESIM, `gosterim-${cihaz}-${w}x${h}-${tema}-${id}-${i + 1}${ek}.png`), Buffer.from(c.data, "base64"));
              } catch (x) { k.ilerleme("görüntü alınamadı: " + x.message); }
            }
          }
        }
      }
    }
  } finally {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "koyu"); } catch (e) {} zeminUygula(); bolumAc("deck", true); return true; })()`).catch(() => {});
  }
  k.adim(`M3 ${cihaz} gösterim adımları ölçüldü`, true, `${kotu.length} bulgu`);
  return kotu.length ? kotu.slice(0, 12).join(" | ") + (kotu.length > 12 ? ` | … toplam ${kotu.length}` : "") : true;
}

// El işareti görüntüleri (karar 10.12 "El işareti çok kötü"): sadece TIKLAMA_EL=<klasör> verilince; elin göründüğü birkaç adımın
// büyütülmüş (3×) görüntüsü: duruş, basılı an, sürükleme, çevirme. Ölçüm yapmaz (M3-1 ölçer).
async function elGoruntu(k, olcuDizisi) {
  const KLASOR = process.env.TIKLAMA_EL; if (!KLASOR) return undefined;
  fs.mkdirSync(KLASOR, { recursive: true });
  const p = k.durum().p, cihaz = k.durum().cihaz;
  const ANLAR = [["eslestirme", 0, ""], ["dugmeEkle", 0, "basili"], ["dugmeEkle", 1, "surukle"], ["topuz", 1, ""], ["kaydet", 1, "basili"]];
  try {
    for (const [w, h] of olcuDizisi) for (const tema of ["koyu", "acik"]) {
      await k.olcu(w, h);
      await k.js(`(async function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula();
        ayarGrup = "rehber"; bolumAc("ayar", true); await new Promise(function (c) { setTimeout(c, 300); }); document.getElementById("r-gosterim").open = true; return true; })()`);
      await uyu(300);
      for (const [id, i, an] of ANLAR) {
        const r = await k.js(`(async function () {
          var u = function (ms) { return new Promise(function (c) { setTimeout(c, ms); }); };
          var yer = document.getElementById("rehberGosterim"), g = gosterimKur(${JSON.stringify(id)}, { kendiliginden: false });
          yer.querySelector(".p-gos-yer").replaceChildren(g); await u(100); g.atla(${i}); await u(150);
          var im = g.querySelector(".p-gos-sahne > .p-gos-imlec"), s = g.querySelector(".p-gos-sahne");
          if ("${an}" === "basili") im.classList.add("basili");
          // Sürükleme: oynatıcının kendisi oynatılır, el kopyayı taşırken (bırakmadan önce) durdurulmadan çekilir
          var sure = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sure-4")) || 340;
          if ("${an}" === "surukle") { g.oynat(); await u(sure * 4.2); } else await u(400);
          g.scrollIntoView({ block: "center" }); await u(80);
          var m = new DOMMatrix(getComputedStyle(im).transform), sr = s.getBoundingClientRect();
          return { x: sr.left + m.e, y: sr.top + m.f, vw: innerWidth, vh: innerHeight };
        })()`);
        const R = 70, x0 = Math.max(0, r.x - R), y0 = Math.max(0, r.y - R);
        const c = await p.cdp("Page.captureScreenshot", { format: "png", clip: { x: x0, y: y0, width: Math.min(2 * R, r.vw - x0), height: Math.min(2 * R, r.vh - y0), scale: 3 } }, 8000);
        fs.writeFileSync(path.join(KLASOR, `el-${cihaz}-${w}x${h}-${tema}-${id}-${i + 1}${an ? "-" + an : ""}.png`), Buffer.from(c.data, "base64"));
      }
    }
  } finally {
    await k.js(`(function () { try { localStorage.setItem("yongastream_tema", "koyu"); } catch (e) {} zeminUygula(); bolumAc("deck", true); return true; })()`).catch(() => {});
  }
  return true;
}

const senaryolar = [
  { ad: "M3-2t El işareti görüntüleri (TIKLAMA_EL)", cihaz: "telefon", birKez: true, calis: (k) => elGoruntu(k, [[360, 800]]) },
  { ad: "M3-2 El işareti görüntüleri (TIKLAMA_EL)", cihaz: "bilgisayar", birKez: true, calis: (k) => elGoruntu(k, [[1366, 900]]) },
  { ad: "M3-1t Rehber gösterimleri telefonda: parçalar sahnede, üst üste binmiyor, telefon çizimi doğru oranda", cihaz: "telefon", birKez: true,
    calis: (k, yer) => m3(k, yer, [[360, 800], [412, 915], [800, 360], [915, 412]]) },
  { ad: "M3-1 Rehber gösterimleri bilgisayarda: parçalar sahnede, üst üste binmiyor", cihaz: "bilgisayar", birKez: true,
    calis: (k, yer) => m3(k, yer, [[1366, 900], [1024, 768]]) }
];
module.exports = { senaryolar };
