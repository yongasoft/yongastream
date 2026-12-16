// Tıklama bekçisinin Paneller ekranı senaryoları (P4: isler/KD-kategori-duzeni.md "Paneller ekranı sadeleşir"; tiklama-senaryolar.cjs listesine ekler).
//   P4-1   bilgisayar (1366, 760, 360 px): "Seçili düğme" kartı yok; sağ tık → Düzenle penceresi düğmenin ayarlarını ve bu cihazdaki yerini
//          (boyut, Bu cihazdan kaldır) açar; liste adı "Paneller", her satırda tür simgesi + tür adı; tek yazılı "Panel ekle" → beş tür adıyla
//          ve açıklamasıyla, her biri bugünkü türle eklenir; kartın açık/kapalı kaydı eski anahtarla.
//   P4-1t  telefon (Sahip): panelden açılan düğme penceresi eskisi gibi (bu cihazdaki yer bölümü yok, boyut seçicileri var).
// Kopya ortamdadır; gerçek tuş gönderilmez. Deneme sayfaları sonunda silinir.
const { uyu } = require("./pencere-ortak.cjs");
const { aralikOlc } = require("./tiklama-yardimci.cjs");

const SAYFA = "p4Deneme";
async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}
// Sağ tık → Düzenle; pencere açıldıysa true
const DUZENLE_AC = `function (id) { var t = dz.yerlesimEl.querySelector('[data-id="' + id + '"]'); if (!t) return "taslakta düğme yok";
  t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  var b = [].find.call(document.querySelectorAll(".dz-menu button"), function (x) { return x.textContent.trim() === T("a.ayarPanelleri.duzenle"); });
  if (!b) return "sağ tık menüsünde Düzenle yok"; b.click();
  return document.querySelector("#katman .dz-yer-bolum") ? true : "Düzenle penceresinde bu cihazdaki yer bölümü yok"; }`;
// Göze bakmak için (yazan oturumun bakışı): P4_GORUNTU=<klasör> verilirse 1366 px'te pencereler koyu ve açık temada kaydedilir
async function goruntu(k, ad) {
  const KLASOR = process.env.P4_GORUNTU; if (!KLASOR) return;
  for (const tema of ["koyu", "acik"]) {
    const r = await k.js(`(function () { var h = document.documentElement; h.dataset.eskiTema = h.getAttribute("data-tema"); h.setAttribute("data-tema", "${tema}"); return { x: 0, y: 0, width: innerWidth, height: innerHeight, scale: 1 }; })()`);
    await uyu(250);
    const g = await k.durum().p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 70, clip: r });
    require("fs").writeFileSync(require("path").join(KLASOR, ad + "-" + tema + ".jpg"), Buffer.from(g.data, "base64"));
    await k.js(`(function () { var h = document.documentElement; h.setAttribute("data-tema", h.dataset.eskiTema); return true; })()`);
  }
}

async function p41(k) {
  const neden = [];
  try {
    for (const [g, y] of [[1366, 900], [760, 900], [360, 780]]) {
      const ad = g + " px";
      await k.olcu(g, y); await uyu(300);
      await k.js(`(function () { V.sayfalar = V.sayfalar.filter(function (p) { return p.id !== "${SAYFA}"; });
        V.sayfalar.push({ id: "${SAYFA}", ad: "P4", dugmeler: [{ id: "p4A", yazi: "P4A", simge: "nota", w: 1, h: 1, gorev: { tur: "yayin" } }] });
        bolumAc("duzen", true); dzBolumAc("paneller"); dz.sayfaId = "${SAYFA}"; dz.secili = null; dzCiz();
        dz.duzen.sayfalar["${SAYFA}"] = { p4A: { x: 0, y: 0, w: 1, h: 1 } }; kaydet(); dzCiz(); return true; })()`);
      await uyu(400); await k.yardimci();
      if (!(await bekle(k, `dz.yerlesimEl && dz.yerlesimEl.isConnected && dz.yerler.p4A`))) { neden.push(ad + ": deneme sayfası açılmadı"); continue; }
      // Ortak aralık ölçümü (KD S1 ek 2): sağ tık menüsü düğmeye motorun aralığı (--a2) kadar uzakta
      await k.js(`(function () { var t = dz.yerlesimEl.querySelector('[data-id="p4A"]'); t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); return true; })()`);
      await uyu(250);
      const ar = await aralikOlc(k, ad + ": sağ tık menüsü", `document.querySelector(".dz-menu")`, `dz.yerlesimEl.querySelector('[data-id="p4A"]')`);
      if (ar !== true) neden.push(ar);
      await k.esc(); await uyu(150);
      // 1) "Seçili düğme" kartı yok
      if (await k.js(`!!document.getElementById("dzSecimKart") || [].some.call(document.querySelectorAll("#bolum-duzen .kart > h2"), function (h) { return h.textContent.trim().indexOf(T("h.dzPaneller.seciliDugme")) === 0; })`))
        neden.push(ad + ": Seçili düğme kartı hâlâ var");
      // 2) Sağ tık → Düzenle: ayarlar + bu cihazdaki yer
      const ac = await k.js(`(${DUZENLE_AC})("p4A")`); await uyu(300);
      if (ac !== true) { neden.push(ad + ": " + ac); continue; }
      if (g === 1366) await goruntu(k, "p4-duzenle");
      const pen = await k.js(`(function () { var p = document.querySelector("#katman"), yb = p.querySelector(".dz-yer-bolum");
        var basliklar = [].map.call(p.querySelectorAll(".kart > h2"), function (h) { return h.textContent.trim(); });
        var yazilar = [].map.call(p.querySelectorAll(".dugme"), function (b) { return b.textContent.trim(); });
        return { sayi: yb.querySelectorAll(".p-sayi").length, kaldir: !!yb.querySelector(".dz-yer-kaldir"), yazi: !!p.querySelector("input"),
          gorunus: basliklar.indexOf(T("a.dugmePaneli.gorunus")) >= 0, calisma: basliklar.indexOf(T("a.dugmePaneli.calismaSekli")) >= 0,
          sil: yazilar.indexOf(T("a.dugmePaneli.buDugmeyiSil")) >= 0, yer: yb.querySelector("h2").textContent.indexOf(dzCihaz().ad) >= 0,
          ikiBoyut: p.querySelectorAll(".boyut-sira").length }; })()`);
      if (pen.sayi !== 2 || !pen.kaldir || !pen.yazi || !pen.gorunus || !pen.calisma || !pen.sil || !pen.yer || pen.ikiBoyut)
        neden.push(ad + ": Düzenle penceresinde eksik ya da fazla: " + JSON.stringify(pen));
      // Genişlik + → bu cihazın taslağında 2×1
      const art = await k.tikla(`$document.querySelector("#katman .dz-yer-bolum").querySelectorAll(".p-sayi")[0].querySelectorAll("button")[1]`); await uyu(400);
      const w = await k.js(`dz.yerler.p4A && dz.yerler.p4A.w`);
      if (art !== "tamam" || w !== 2) neden.push(ad + ": pencereden genişlik büyümedi (" + art + ", w=" + w + ")");
      // Bu cihazdan kaldır: pencere kapanır, düğme bu cihazdan çıkar
      const kd = await k.tikla(`$document.querySelector("#katman .dz-yer-kaldir")`); await uyu(400);
      if (kd !== "tamam" || (await k.js(`!!dz.yerler.p4A || !!document.querySelector("#katman .dz-yer-bolum")`))) neden.push(ad + ": Bu cihazdan kaldır çalışmadı (" + kd + ")");
      // 3) Liste: ad "Paneller", her satırda simge, kendi sayfasında tür adı
      const ls = await k.js(`(function () { var kart = document.getElementById("dzSayfalar").closest(".kart"), n = [];
        if (kart.querySelector("h2").textContent.trim() !== T("h.dzPaneller.dugmeSayfalari") || T("h.dzPaneller.dugmeSayfalari") === "Düğme sayfaları") n.push("başlık: " + kart.querySelector("h2").textContent);
        if (kart.dataset.anahtar !== "dz:Düğme sayfaları") n.push("açık/kapalı anahtarı değişti: " + kart.dataset.anahtar);
        [].forEach.call(document.querySelectorAll("#dzSayfalar .sayfa-satir"), function (s) { if (!s.querySelector(":scope > svg")) n.push("simgesiz satır: " + s.textContent); });
        var p4 = document.querySelector('#dzSayfalar [data-birak="sayfa:${SAYFA}"] .sayfa-tur');
        if (!p4 || p4.textContent !== T("a.duzenleyici.turYayin")) n.push("P4 satırında tür adı yok");
        var tumu = [].map.call(document.querySelectorAll("#dzSayfalar .dugme"), function (b) { return b.textContent.trim(); });
        if (tumu.length !== 1 || tumu[0] !== T("a.duzenleyici.panelEkle")) n.push("ekleme düğmeleri: " + JSON.stringify(tumu));
        return n; })()`);
      if (ls.length) neden.push(ad + ": liste: " + ls.join(", "));
      // 4) Panel ekle: beş tür, adı + açıklaması; her biri kendi türüyle sayfaEkle'yi çağırır (ekleme yapılmadan sayılır)
      const pe = await k.tikla(`$document.querySelector("#dzSayfalar .dz-panel-ekle")`); await uyu(300);
      if (g === 1366) await goruntu(k, "p4-panel-ekle");
      // P4 ek (karar 14.12: "sağdan çıkıyor, en azından ortaya gelsin"): Panel ekle penceresi ekranın ortasında (yatay ve dikey merkez, küçük pay)
      const orta = await k.js(`(function () { var s = document.querySelector(".panel-tur"), p = s && s.closest(".p-pencere, [role=dialog]"); if (!p) return "pencere yok";
        var r = p.getBoundingClientRect(), dx = Math.abs((r.left + r.right) / 2 - innerWidth / 2), dy = Math.abs((r.top + r.bottom) / 2 - innerHeight / 2);
        var pay = Math.max(16, innerWidth * 0.03); return dx <= pay && dy <= Math.max(16, innerHeight * 0.03) ? true : "Panel ekle penceresi ortada değil (yatay " + Math.round(dx) + " px, dikey " + Math.round(dy) + " px kayık)"; })()`);
      if (orta !== true) neden.push(ad + ": " + orta);
      const turler = await k.js(`[].map.call(document.querySelectorAll(".panel-tur"), function (s) { return [(s.querySelector(".p-satir-ad") || s).textContent.trim(), !!s.querySelector("svg")]; })`);
      if (pe !== "tamam" || turler.length !== 5 || turler.some(function (t) { return !t[1] || !t[0]; })) neden.push(ad + ": Panel ekle penceresi: " + pe + " " + JSON.stringify(turler));
      const cagri = await k.js(`(function () { var asil = sayfaEkle, l = []; sayfaEkle = function (t) { l.push(t); };
        try { for (var i = 0; i < 5; i++) { if (!document.querySelector(".panel-tur")) panelEklePenceresi(); var s = document.querySelectorAll(".panel-tur")[i]; if (s) s.click(); } }
        finally { sayfaEkle = asil; var pp = document.querySelector(".panel-ekle-pencere"); if (pp) pp.closest(".onay-perde").kapat(); } return l; })()`);
      if (JSON.stringify(cagri) !== JSON.stringify(["", "makro", "dokunmatik", "pencereler", "baslat"])) neden.push(ad + ": türler yanlış eklenir: " + JSON.stringify(cagri));
    }
    // 5) Gerçek ekleme: Yayın paneli → ad sorulur → yeni sayfa, türü düz
    await k.olcu(1366, 900); await uyu(300);
    const n0 = await k.js(`V.sayfalar.length`);
    await k.tikla(`$document.querySelector("#dzSayfalar .dz-panel-ekle")`); await uyu(300);
    await k.tikla(`$document.querySelectorAll(".panel-tur")[0]`); await uyu(300);
    if (!(await bekle(k, `[].slice.call(document.querySelectorAll(".ad-kutu input")).filter(__tk.gor).length`, 3000))) neden.push("Yayın paneli: ad sorulmadı");
    else {
      await k.js(`(function () { var i = [].slice.call(document.querySelectorAll(".ad-kutu input")).filter(__tk.gor)[0]; i.focus(); i.value = "P4 yeni"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
      await k.tus("Enter", "Enter", 13); await uyu(400);
      const yeni = await k.js(`(function () { var p = V.sayfalar.filter(function (x) { return x.ad === "P4 yeni"; })[0]; return p ? { tur: p.tur || "", n: V.sayfalar.length } : null; })()`);
      if (!yeni || yeni.tur !== "" || yeni.n !== n0 + 1) neden.push("Yayın paneli eklenmedi: " + JSON.stringify(yeni));
    }
  } finally {
    await k.js(`(function () { panelKapat(); var o = document.querySelector(".onay-perde"); if (o) o.remove();
      V.sayfalar = V.sayfalar.filter(function (p) { return p.id !== "${SAYFA}" && p.ad !== "P4 yeni"; });
      Object.keys(V.taslaklar).forEach(function (kk) { if (V.taslaklar[kk].sayfalar) delete V.taslaklar[kk].sayfalar["${SAYFA}"]; });
      dz.sayfaId = V.sayfalar[0].id; dz.secili = null; kaydet(); dzCiz(); return true; })()`);
    await uyu(300);
  }
  return neden.length ? neden.join(" | ") : true;
}

// Telefon (Sahip): panelde düğmenin penceresi eskisi gibi; Paneller'e özgü bölüm yok
async function p41t(k) {
  const r = await k.js(`(function () { // Kaydedilmeyen geçici düğme (pencere kendiliğinden kayıt yapmaz; sonunda çıkarılır)
    var d = { id: "p4t", yazi: "P4T", simge: "nota", w: 1, h: 1, gorev: { tur: "yayin" } }; sayfa().dugmeler.push(d);
    if (!(baglanti.kimlik && baglanti.kimlik.tanim)) return "telefon Sahip değil (tanım yazamaz)";
    dugmePaneli(d); var p = document.querySelector("#katman"), v = { yer: !!p.querySelector(".dz-yer-bolum"), boyut: p.querySelectorAll(".boyut-sira").length, yazi: !!p.querySelector("input") };
    panelKapat(); seciliTus = null; sayfa().dugmeler.splice(sayfa().dugmeler.indexOf(d), 1); deckCiz(); return v; })()`);
  if (typeof r === "string") return r;
  return !r.yer && r.boyut === 1 && r.yazi ? true : "telefonda düğme penceresi değişti: " + JSON.stringify(r);
}

const senaryolar = [
  { ad: "P4-1 Paneller: Düzenle penceresi, tür simgesi ve adı, Panel ekle (1366/760/360)", cihaz: "bilgisayar", birKez: true, calis: p41 },
  { ad: "P4-1t Paneller: telefonda (Sahip) düğme penceresi eskisi gibi", cihaz: "telefon", birKez: true, calis: p41t },
];
module.exports = { senaryolar };
