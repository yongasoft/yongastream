// Tıklama senaryoları: Düzenleyici → Paneller ve pencereler (Z-, Ç-). Biçim ve sıra: tiklama-senaryolar.cjs.
const { uyu } = require("./pencere-ortak.cjs");
const { panellerAc, dugmeSayisi, hedefler, koy, perdeSayisi, taslakGeriAl, kolonYeri } = require("./tiklama-yardimci.cjs");

const senaryolar = [
  // Z-1: "Bu düğme zaten var" penceresi Vazgeç / Yine de ekle / Esc ile kapanmalı, tek pencere açılmalı, arayüz kilitlenmemeli
  { ad: "Z-1 Düzenleyici → Paneller: sayfada olan düğmeyi ekle", cihaz: "bilgisayar", async calis(k, yer) {
    { const a = await panellerAc(k); if (a !== true) return a; }
    if (await taslakGeriAl(k, yer) !== true) return "başlangıçta taslak geri alınamadı";
    // 0) Sayfada olan bir düğme yoksa önce paletteki ilk düğme eklenir (kullanıcının akışı: aynı düğmeyi ikinci kez eklemek)
    if (!(await hedefler(k, true))) {
      const h0 = await hedefler(k, false);
      if (!h0 || h0.dolu) return "paletde düğme ya da çerçevede boş yer yok";
      const o0 = await dugmeSayisi(k);
      await koy(k, h0);
      await uyu(300);
      const n0 = await perdeSayisi(k), s0 = await dugmeSayisi(k);
      if (n0 || s0 !== o0 + 1) return `ilk ekleme: ${s0 - o0} düğme eklendi, ${n0} pencere açıldı (1 düğme, 0 pencere beklenirdi)`;
    }
    const once = await dugmeSayisi(k);
    // 1) Sürükle → tek onay penceresi → Vazgeç → kapanır, düğme eklenmez
    let h = await hedefler(k, true);
    if (!h || h.dolu) return "sayfada olan bir düğme ya da boş yer bulunamadı: " + JSON.stringify(h) + " " + JSON.stringify(await k.js(`({ yer: Object.keys(dz.yerler).length, sayfa: dzSayfa().dugmeler.map(function (d) { return d.yazi; }), palet: [].slice.call(document.querySelectorAll(".palet-oge")).slice(0, 30).map(function (e) { return (e.querySelector(".palet-nokta.iyi") ? "*" : "") + e.getAttribute("aria-label").slice(0, 25); }) })`));
    await koy(k, h);
    await uyu(300);
    let n = await perdeSayisi(k);
    if (n !== 1) return `sürükleyip bırakınca ${n} onay penceresi açıldı (1 beklenirdi)`;
    sayacPencere(k);
    if (!(await k.katmanKapat(yer + " · Vazgeç", "vazgec"))) return "Vazgeç pencereyi kapatmadı";
    if ((await dugmeSayisi(k)) !== once) return "Vazgeç'e rağmen düğme eklendi";
    // 2) Sürükle → Yine de ekle → kapanır, tam bir düğme eklenir
    h = await hedefler(k, true);
    await koy(k, h);
    await uyu(300);
    n = await perdeSayisi(k);
    if (n !== 1) return `ikinci sürüklemede ${n} onay penceresi açıldı`;
    sayacPencere(k);
    const s = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`);
    if (s !== "tamam") return "Yine de ekle düğmesine basılamadı: " + s;
    await uyu(300);
    n = await perdeSayisi(k);
    if (n !== 0) return `Yine de ekle'den sonra ${n} pencere açık kaldı`;
    const sonra = await dugmeSayisi(k);
    if (sonra !== once + 1) return `Yine de ekle ${sonra - once} düğme ekledi (1 beklenirdi)`;
    // 3) Klavye: Enter → pencere → Esc → kapanır
    await k.js(`(function () { var o = [].slice.call(document.querySelectorAll(".palet-oge")).filter(function (e) { return __tk.gor(e) && !!e.querySelector(".palet-nokta.iyi"); })[0]; o.focus(); return true; })()`);
    await k.tus("Enter", "Enter", 13);
    await uyu(300);
    n = await perdeSayisi(k);
    if (n !== 1) return `Enter ile ${n} onay penceresi açıldı`;
    sayacPencere(k);
    if (!(await k.katmanKapat(yer + " · Esc", "esc"))) return "Esc pencereyi kapatmadı";
    // 4) Sayfada olmayan bir düğme: pencere açılmaz, tam bir düğme eklenir, sürükleme hayaleti kalmaz
    h = await hedefler(k, false);
    if (h && !h.dolu) {
      const o2 = await dugmeSayisi(k);
      await koy(k, h);
      await uyu(300);
      if ((await perdeSayisi(k)) !== 0) return "sayfada olmayan düğme eklenirken pencere açıldı";
      const s2 = await dugmeSayisi(k);
      if (s2 !== o2 + 1) return `sayfada olmayan düğme sürüklenince ${s2 - o2} düğme eklendi (1 beklenirdi)`;
      if (await k.js(`!!document.querySelector(".hayalet")`)) return "sürükleme hayaleti ekranda kaldı";
    }
    // 5) Arayüz kullanılabilir: Kaydet düğmesine ulaşılıyor (üstünü örten yok)
    const ul = await k.js(`__tk.nokta(document.getElementById("dzGonder"))`);
    if (!ul || !ul.ok) return "işlemden sonra Kaydet düğmesine ulaşılamıyor: " + (ul ? ul.ust : "görünmüyor");
    const g = await taslakGeriAl(k, yer);
    return g;
  } },

  // Z-2: düğme eklemek düzeni (Taslak ve "Cihazda şu an" çerçevelerinin yerini) değiştirmemeli
  // Pencere genişliği orta boylarda taranır (kullanıcının penceresi tam ekran değildi); sonunda senaryonun genişliğine dönülür
  { ad: "Z-2 Düzenleyici → Paneller: ekleyince çerçeveler yerinde", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    const hatalar = [];
    // Bölüm bir genişlikte açılır, sonra pencere başka genişliğe getirilir (kullanıcı tam ekrandan orta boya geçti): yerleşim yeni genişliğe
    // göre kendiliğinden yenilenmeli; düğme eklemek yerleşimi değiştirmemeli
    for (const [bas, basH] of [[1600, 1000], [800, 700]]) for (const w of [961, 1024, 1100, 1180, 1280, 1366]) {
      const h = 700;
      await k.js(`bolumAc("deck", true); true`); await k.olcu(bas, basH); await uyu(150);
      { const a = await panellerAc(k); if (a !== true) return a; }
      await k.olcu(w, h); await uyu(500);
      const r = await z2Tek(k);
      if (r !== true) hatalar.push(`${bas}→${w}px: ${r}`);
    }
    await k.olcu(g[0], g[1]);
    return hatalar.length ? hatalar.join(" | ") : true;
  } },

  // Ç-1: "Bu düğme zaten var" açıkken başka cihazdan (telefon, Sahip) ayar değişikliği gelir; pencere tek kalmalı, "Yine de ekle"
  // yeni gelen ayarlara eklemeli (eski, ekrandan kalkmış veriye değil), iki cihaz aynı veriyi göstermeli
  { ad: "Ç-1 Pencere açıkken başka cihazdan ayar gelir", cihaz: "bilgisayar", birKez: true, async calis(k) {
    const t = await ikinciCihaz(); if (!t) return "ikinci cihaz (telefon) açılamadı";
    { const a = await panellerAc(k); if (a !== true) return a; }
    if (await taslakGeriAl(k) !== true) return "başlangıçta taslak geri alınamadı";
    { const a = await ayniVarYap(k); if (a !== true) return a; }
    const once = await dugmeSayisi(k);
    await koy(k, await hedefler(k, true)); await uyu(300);
    if ((await perdeSayisi(k)) !== 1) return "onay penceresi açılmadı";
    const yeniAd = await t.js(`(function () { V.sayfalar[0].ad = V.sayfalar[0].ad + " ç"; kaydet(); return V.sayfalar[0].ad; })()`);
    let ulasti = false;
    for (let i = 0; i < 30 && !ulasti; i++) { await uyu(200); ulasti = await k.js(`V.sayfalar[0].ad === ${JSON.stringify(yeniAd)}`); }
    if (!ulasti) return "telefondaki değişiklik bilgisayara 6 sn içinde ulaşmadı";
    const n = await perdeSayisi(k);
    if (n !== 1) return `ayar gelince ${n} onay penceresi var (1 beklenirdi: kullanıcının sorusu kaybolmamalı)`;
    const s2 = await k.tikla(`$[].slice.call(document.querySelectorAll(".onay-perde .dugme.kirmizi-ana")).filter(__tk.gor).pop()`);
    if (s2 !== "tamam") return "Yine de ekle'ye basılamadı: " + s2;
    await uyu(400);
    if ((await perdeSayisi(k)) !== 0) return "Yine de ekle'den sonra pencere kaldı";
    const sonra = await dugmeSayisi(k);
    const sonuc = sonra === once + 1 ? true : `ayar geldikten sonra "Yine de ekle" ${sonra - once} düğme ekledi (1 beklenirdi; eski veriye eklemiş olabilir)`;
    await t.js(`(function () { V.sayfalar[0].ad = V.sayfalar[0].ad.replace(/ ç$/, ""); kaydet(); return true; })()`); await uyu(800);
    const g = await taslakGeriAl(k);
    return sonuc !== true ? sonuc : g;
  } },

  // Ç-2: "Cihazı dene" açıkken düzenleme ve Kaydet; sonra deneme kapatılır
  { ad: "Ç-2 Cihazı dene açıkken düzenle ve Kaydet", cihaz: "bilgisayar", birKez: true, async calis(k) {
    { const a = await panellerAc(k); if (a !== true) return a; }
    if (await taslakGeriAl(k) !== true) return "başlangıçta taslak geri alınamadı";
    let s = await k.tikla(`$[].slice.call(document.querySelectorAll("#dzSahne .dz-dene")).filter(__tk.gor)[0]`);
    if (s !== "tamam") return "Cihazı dene düğmesine basılamadı: " + s;
    if (!(await k.durum().p.bekle(`!!document.querySelector("#dzSahne iframe.cihaz-canli")`, 5000))) return "deneme ekranı açılmadı";
    await uyu(1500);
    const h = await hedefler(k, false); if (!h || h.dolu) return "eklenecek düğme yok";
    const once = await dugmeSayisi(k);
    await koy(k, h); await uyu(300);
    if ((await dugmeSayisi(k)) !== once + 1) return "deneme açıkken düğme eklenemedi";
    s = await k.tikla(`$document.getElementById("dzGonder")`);
    if (s !== "tamam") return "Kaydet ve cihaza gönder'e basılamadı: " + s;
    await uyu(800);
    if ((await perdeSayisi(k)) !== 0) await k.katmanKapat("Ç-2 Kaydet", "evet");
    if (!(await k.js(`document.getElementById("dzGeriAl").disabled`))) return "Kaydet'ten sonra hâlâ kaydedilmemiş değişiklik var";
    if (!(await k.durum().p.bekle(`!!document.querySelector("#dzSahne iframe.cihaz-canli")`, 3000))) return "Kaydet'ten sonra deneme ekranı kayboldu";
    s = await k.tikla(`$[].slice.call(document.querySelectorAll("#dzSahne .dz-dene")).filter(__tk.gor)[0]`);
    if (s !== "tamam") return "Denemeyi kapat'a basılamadı: " + s;
    await uyu(400);
    if (await k.js(`!!document.querySelector("#dzSahne iframe.cihaz-canli")`)) return "Denemeyi kapat deneme ekranını kapatmadı";
    return true;
  } },

  // Z-6: Düzenleyici → Paneller'de iki çerçeve (Taslak, Cihazda şu an) yan yanaysa aynı hizadan başlar (başlık boyu farklı olsa da)
  { ad: "Z-6 Düzenleyici → Paneller: iki çerçeve aynı hizada", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    const hatalar = [];
    for (const [w, h] of [[1100, 760], [1280, 800], [1460, 850]]) {
      await k.olcu(w, h); await uyu(300);
      { const a = await panellerAc(k); if (a !== true) return a; }
      await uyu(300);
      const d = await k.js(`(function () { var l = document.querySelectorAll("#dzSahne .dz-ikili > .dz-kolon"); if (l.length < 2) return null;
        var a = l[0].getBoundingClientRect(), b = l[1].getBoundingClientRect(), ca = l[0].children[1], cb = l[1].children[1];
        if (!ca || !cb) return { eksik: true };
        return { yan: Math.abs(a.top - b.top) < 4 && b.left > a.left, fark: Math.round(cb.getBoundingClientRect().top - ca.getBoundingClientRect().top) }; })()`);
      if (!d) continue; // cihazda şu an çerçevesi yok (tek cihaz durumu): ölçülecek bir şey yok
      if (d.eksik) hatalar.push(`${w}px: çerçeve bulunamadı`);
      else if (d.yan && Math.abs(d.fark) > 2) hatalar.push(`${w}px: çerçeveler ${d.fark}px kayık`);
    }
    await k.olcu(g[0], g[1]);
    return hatalar.length ? hatalar.join(" | ") : true;
  } },

  // Z-13: açılır kart sadece okla açılıp kapanır; başlık yazısına ve başlıktaki boşluğa tıklamak bir şey değiştirmez; ok klavyeyle de çalışır
  { ad: "Z-13 Ayarlar: açılır kart sadece okla", cihaz: "bilgisayar", birKez: true, async calis(k) {
    await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(400);
    const nokta = (ne) => k.js(`(function () { var h = [].slice.call(document.querySelectorAll("#bolum-ayar .kart > h2.p-katla-bas")).filter(function (e) { return __tk.gor(e); })[0];
      if (!h) return null; h.scrollIntoView({ block: "center" }); var r = h.getBoundingClientRect(), d = h.querySelector(".p-katla"), dr = d.getBoundingClientRect(), y = r.top + r.height / 2;
      return { yazi: { x: r.left + 4, y: y }, bosluk: { x: dr.left - 8, y: y }, ok: { x: dr.left + dr.width / 2, y: dr.top + dr.height / 2 } }[${JSON.stringify(ne)}] || null; })()`);
    const durum = () => k.js(`(function () { var h = [].slice.call(document.querySelectorAll("#bolum-ayar .kart > h2.p-katla-bas")).filter(function (e) { return __tk.gor(e); })[0];
      var d = h && h.querySelector(".p-katla"); return d ? { katli: h.parentNode.classList.contains("katli"), aria: d.getAttribute("aria-expanded") } : null; })()`);
    const ilk = await durum();
    if (!ilk) return "Ayarlar'da açılır kart bulunamadı";
    for (const ne of ["yazi", "bosluk"]) {
      const n = await nokta(ne); if (!n) return "başlık bulunamadı";
      await k.fareBas(n.x, n.y); await uyu(250);
      const s = await durum();
      if (s.katli !== ilk.katli) return (ne === "yazi" ? "başlık yazısına" : "başlıktaki boşluğa") + " tıklayınca kart " + (s.katli ? "kapandı" : "açıldı");
    }
    { const n = await nokta("ok"); await k.fareBas(n.x, n.y); await uyu(250); }
    const iki = await durum();
    if (iki.katli === ilk.katli) return "oka tıklayınca kart açılıp kapanmadı";
    if (iki.aria !== String(!iki.katli)) return "okun aria-expanded değeri kartla uyuşmuyor: " + JSON.stringify(iki);
    // Klavye: ok odakta, Enter eski haline döndürür
    await k.js(`(function () { var h = [].slice.call(document.querySelectorAll("#bolum-ayar .kart > h2.p-katla-bas")).filter(function (e) { return __tk.gor(e); })[0]; h.querySelector(".p-katla").focus(); return true; })()`);
    const p = k.durum().p;
    await p.cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: String.fromCharCode(13) });
    await p.cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await uyu(250);
    const uc = await durum();
    if (uc.katli !== ilk.katli) return "okta Enter kartı eski haline döndürmedi";
    return true;
  } },

  // Z-16: Düzenleyici → Paneller sol sütunda gruplar açılıp kaydırma çubuğu belirince kartların genişliği ve sol kenarı değişmez;
  // grup adları harf ortasından bölünmez (kelime tek satırda kalır)
  { ad: "Z-16 Düzenleyici → Paneller: çubuk belirince sütun kıpırdamaz", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    await k.olcu(1460, 850); await uyu(300);
    { const a = await panellerAc(k); if (a !== true) return a; }
    const olc = () => k.js(`(function () { var s = document.querySelector("#bolum-duzen .dz-sol"), c = s && s.querySelector(".kart"); if (!c) return null;
      var r = c.getBoundingClientRect(); return { en: Math.round(r.width), sol: Math.round(r.left), cubuk: s.scrollHeight > s.clientHeight }; })()`);
    // Başlangıç çubuksuz: gruplar kapalı, ilk kart dışındakiler bir anlığına gizli (sütun ne kadar dolu olursa olsun)
    await k.js(`(function () { document.querySelectorAll("#bolum-duzen .dz-sol details").forEach(function (d) { d.open = false; });
      [].slice.call(document.querySelector("#bolum-duzen .dz-sol").children, 1).forEach(function (e) { e.classList.add("gizli"); e.setAttribute("data-tk-gizli", ""); }); return true; })()`); await uyu(300);
    const a = await olc(); if (!a) return "sol sütunda kart yok";
    if (a.cubuk) return "başlangıçta da çubuk var (ölçüm kurulamadı)";
    await k.js(`(function () { document.querySelectorAll("[data-tk-gizli]").forEach(function (e) { e.classList.remove("gizli"); e.removeAttribute("data-tk-gizli"); });
      document.querySelectorAll("#bolum-duzen .dz-sol details").forEach(function (d) { d.open = true; }); return true; })()`); await uyu(300);
    let b = await olc(), dolgu = false;
    if (!b.cubuk) { // içerik çubuk çıkaracak kadar uzun değilse sütun uzatılır (ölçülen şey çubuğun kendisi)
      await k.js(`(function () { var d = document.createElement("div"); d.className = "tk-dolgu"; d.style.height = "3000px"; document.querySelector("#bolum-duzen .dz-sol").appendChild(d); return true; })()`);
      await uyu(200); b = await olc(); dolgu = true;
    }
    const kirik = await k.js(`(function () { var l = [];
      document.querySelectorAll("#bolum-duzen .dz-sol .grup-ad, #bolum-duzen .dz-sol .p-katla-bas").forEach(function (e) {
        var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) { var re = /\S+/g, m; while ((m = re.exec(n.nodeValue))) { var r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
          var sat = {}; [].forEach.call(r.getClientRects(), function (q) { if (q.width > 0) sat[Math.round(q.top)] = 1; }); if (Object.keys(sat).length > 1) l.push(m[0]); } } });
      return l; })()`);
    if (dolgu) await k.js(`(function () { var d = document.querySelector(".tk-dolgu"); if (d) d.remove(); return true; })()`);
    await k.olcu(g[0], g[1]);
    if (!b.cubuk) return "kaydırma çubuğu çıkmadı";
    if (a.en !== b.en || a.sol !== b.sol) return `çubuk belirince kart değişti: genişlik ${a.en}→${b.en}, sol ${a.sol}→${b.sol}`;
    if (kirik.length) return "harf ortasından bölünen başlık: " + kirik.join(", ");
    return true;
  } },

  // Z-17: Düzenleyici → Paneller'de iki telefon. Düzen ve boy sadece o anki pencere ölçüsünün sonucu: aynı ölçüye daraltarak da
  // genişleterek de (küçük adımla da, sürükler gibi büyük sıçramayla da) gelinse aynı düzen ve aynı boy (Z-17 2. tur, karar 9.12).
  // Birkaç yükseklikte (alçak pencere dahil: eskiden yükseklik alt alta geçiriyordu). Ayrıca: alt alta sadece yan yana en küçük boyda
  // bile sığmıyorsa; telefon ekranı en küçük boydan (--sanal-cihaz-en-dar) küçük değil; aynı düzende boy sıçramıyor; boy değişince geçiş var.
  // Çizim uygulamanın kendi pencere boyu dinleyicisine bırakılır (senaryo dzCiz çağırmaz: kullanıcının yaptığı gibi).
  { ad: "Z-17 Düzenleyici → Paneller: telefon düzeni sadece pencere ölçüsüne bağlı", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    const hatalar = [];
    await k.olcu(1600, 850); await uyu(300);
    { const a = await panellerAc(k); if (a !== true) return a; }
    const olc = () => k.js(`(function () { var l = document.querySelectorAll("#dzSahne .dz-kolon > .cihaz-kasa"), ik = document.querySelector("#dzSahne .dz-ikili");
      var c = document.querySelector("#dzSahne .dz-kolon .cerceve"), s = document.getElementById("dzSahne"); if (!c || !ik || !l.length) return null;
      var p = document.createElement("div"); p.className = "p-olcu-sondasi"; p.style.width = "var(--sanal-cihaz-en-dar)"; document.body.appendChild(p); var enDar = p.getBoundingClientRect().width;
      p.style.width = "var(--sanal-cihaz-ara)"; var ara = p.getBoundingClientRect().width; p.remove();
      var r = c.getBoundingClientRect(), kasa = l[0].offsetWidth, an = [].reduce.call(l, function (t, e) { return t + e.getAnimations().length; }, 0);
      return { en: Math.round(c.offsetWidth), kisa: Math.min(c.offsetWidth, c.offsetHeight), enDar: enDar, alt: ik.classList.contains("alt-alta"), an: an,
        sahne: s.clientWidth, enKucukKasa: kasa - c.offsetWidth + enDar, ara: ara }; })()`);
    let animasyon = 0;
    for (const h of [700, 850, 1050]) {
      const kayit = {}; // genişlik → ilk ölçüm (hangi yönden gelinirse gelinsin aynı olmalı)
      const ince = []; for (let w = 1600; w >= 980; w -= 40) ince.push(w);
      const yollar = [["daralt", ince], ["genişlet", ince.slice().reverse()], ["sıçra", [1600, 1000, 1560, 1040, 1480, 1120, 1600, 980, 1400, 1200, 1300]], ["daralt", ince]];
      for (const [yon, ws] of yollar) for (const w of ws) {
        await k.olcu(w, h); await uyu(170); // uygulamanın kendi yeniden çizimi (80 ms bekleyip çizer); geçiş sürerken
        animasyon += await k.js(`[].reduce.call(document.querySelectorAll("#dzSahne .dz-kolon > .cihaz-kasa"), function (t, e) { return t + e.getAnimations().length; }, 0)`);
        await uyu(480); // geçiş biter; ölçüm geçişten etkilenmemeli
        const d = await olc();
        if (!d) { hatalar.push(`${w}×${h}: çerçeve bulunamadı`); continue; }
        const once = kayit[w];
        if (!once) kayit[w] = { ...d, yon };
        else if (once.alt !== d.alt || Math.abs(once.en - d.en) > 1)
          hatalar.push(`${w}×${h}: ${once.yon} gelince ${once.alt ? "alt alta" : "yan yana"} ${once.en}px, ${yon} gelince ${d.alt ? "alt alta" : "yan yana"} ${d.en}px`);
        // En küçük boyda kasa orta sütuna sığmıyorsa sütun kazanır (Z3-41: kasa yandaki sütunun altına girmez); yoksa en-dar korunur
        if (d.kisa < d.enDar - 1 && d.enKucukKasa <= d.sahne + 1) hatalar.push(`${w}×${h}: telefon ekranı en küçük boydan küçük (${d.kisa} < ${Math.round(d.enDar)})`);
        if (d.alt && 2 * d.enKucukKasa + d.ara <= d.sahne - 1) hatalar.push(`${w}×${h}: yer varken alt alta (alan ${d.sahne}px, en küçük boyda iki cihaz ${Math.round(2 * d.enKucukKasa + d.ara)}px)`);
      }
      // Aynı yükseklikte daraltırken boy sıçramıyor ve düzen tek genişlikte değişiyor
      const sira = ince.map((w) => kayit[w]);
      for (let i = 1; i < sira.length; i++) if (sira[i].alt === sira[i - 1].alt && Math.abs(sira[i].en - sira[i - 1].en) > 40)
        hatalar.push(`${ince[i - 1]}→${ince[i]}×${h}: boy ${sira[i - 1].en}→${sira[i].en} sıçradı`);
      const gecis = sira.filter((x, i) => i && x.alt !== sira[i - 1].alt).length;
      if (gecis > 1) hatalar.push(`${h} yükseklikte düzen birden çok kez değişti`);
    }
    await k.olcu(g[0], g[1]);
    if (!animasyon) hatalar.push("boy değişince yumuşak geçiş yok");
    return hatalar.length ? hatalar.slice(0, 6).join(" | ") + (hatalar.length > 6 ? ` (+${hatalar.length - 6})` : "") : true;
  } },

  // Z-18: geniş ama kısa pencerede (kullanıcının ekranı: içerik ~1360×540, Windows ölçeği %130) telefonlar yükseklikle küçülür; en küçük
  // boyda da sığmıyorsa küçülmez, alan kayar ve aşağıda devamı olduğu kaydırma ipucuyla (Parca.kaydirSolma) belli olur. Üç yükseklik,
  // iki genişlik (yan yana ve alt alta). Ölçülen: her telefon çerçevesi görünür alana sığıyor YA DA (telefon en küçük boyda VE ipucu görünüyor).
  // İpucu: Parca.kaydirSolma'nın "Aşağıda devamı var" oku telefonların üstünde, pencerenin içinde görünür (solma tek başına fark edilmiyordu).
  { ad: "Z-18 Düzenleyici → Paneller: kısa pencerede telefon sığar ya da ipucu", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    const hatalar = [];
    for (const w of [1360, 1060]) for (const h of [540, 760, 1000]) {
      await k.olcu(w, h, 1.3); await uyu(200);
      { const a = await panellerAc(k); if (a !== true) { await k.olcu(g[0], g[1]); return a; } }
      await uyu(500);
      const d = await k.js(`(function () { var s = document.getElementById("dzSahne"), b = s.closest(".bolum"); b.scrollTop = 0;
        var l = [].slice.call(s.querySelectorAll(".dz-kolon > .cihaz-kasa")); if (!l.length) return null;
        var p = document.createElement("div"); p.className = "p-olcu-sondasi"; p.style.width = "var(--sanal-cihaz-en-dar)"; document.body.appendChild(p);
        var enDar = p.getBoundingClientRect().width; p.remove();
        var br = b.getBoundingClientRect(), alt = Math.min(br.bottom, innerHeight);
        var c = s.querySelector(".dz-kolon .cerceve"), kisa = c ? Math.min(c.offsetWidth, c.offsetHeight) : 0;
        return { tasan: l.filter(function (e) { return e.getBoundingClientRect().bottom > alt + 1; }).length, kasaAlt: l.map(function (e) { return Math.round(e.getBoundingClientRect().bottom); }),
          gorunurAlt: Math.round(alt), kisa: Math.round(kisa), enDar: Math.round(enDar), ipucu: b.classList.contains("kaydir-alt") && [].some.call(document.querySelectorAll(".p-kaydir-ok"), function (o) { if (!__tk.gor(o)) return false;
            var q = o.getBoundingClientRect(), x = q.left + q.width / 2, sr = s.getBoundingClientRect(); return x > sr.left && x < sr.right && q.bottom <= innerHeight && q.top >= 0; }), alta: s.querySelector(".dz-ikili").classList.contains("alt-alta") }; })()`);
      if (!d) { hatalar.push(`${w}×${h}: çerçeve yok`); continue; }
      if (process.env.TIKLAMA_INCELE) { hatalar.push(`[${w}×${h} ${JSON.stringify(d)}]`);
        if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/z18-${w}x${h}.png`, (await k.durum().p.webContents.capturePage()).toPNG()); }
      // Alt alta düzende ikinci telefon zaten aşağıda (Z-17): ilki sığmalı, ikincisi için ipucu yeter
      const ilkTasar = d.kasaAlt[0] > d.gorunurAlt + 1;
      if (ilkTasar && d.kisa > d.enDar + 1) hatalar.push(`${w}×${h}: telefon pencereden uzun (alt ${d.kasaAlt[0]} > ${d.gorunurAlt}) ama en küçük boyda değil (${d.kisa} > ${d.enDar})`);
      if (d.tasan && !d.ipucu) hatalar.push(`${w}×${h}: ${d.tasan} telefonun altı görünmüyor, aşağıda devamı olduğu belli değil ("Aşağıda devamı var" oku görünmüyor)`);
    }
    await k.olcu(g[0], g[1]);
    return hatalar.length ? hatalar.join(" | ") : true;
  } },

  // Z-19: arayüz yazıları (başlık, etiket, telefon çerçevesi, bilgi satırı) fareyle sürükleyince seçilmez; kopyalanacak değerler (adres
  // kutusu, hata kayıtları) seçilir. Kullanıcının yaptığı gibi boş bir yerden başlayıp yazının üstünden sürüklenir.
  { ad: "Z-19 Yazı seçimi: başlık seçilmez, adres ve kayıt seçilir", cihaz: "bilgisayar", birKez: true, async calis(k, yer, g) {
    const hatalar = [];
    const temizle = () => k.js(`(function () { getSelection().removeAllRanges(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return true; })()`);
    const secili = () => k.js(`getSelection().toString().replace(/\\s+/g, " ").trim()`);
    await k.olcu(1360, 800); await uyu(200);
    { const a = await panellerAc(k); if (a !== true) { await k.olcu(g[0], g[1]); return a; } }
    await uyu(300);
    // 1) "Taslak · burada düzenle" başlığı, sonra başlıktan telefonun içinden (saat) bilgi satırına kadar çapraz
    const n = await k.js(`(function () { var e = document.querySelector("#dzSahne .dz-etiket"), b = document.getElementById("dzBilgi"); if (!e || !b) return null;
      document.getElementById("bolum-duzen").scrollTop = 0; var r = e.getBoundingClientRect(), s = document.getElementById("dzSahne").getBoundingClientRect(), q = b.getBoundingClientRect();
      return { x1: Math.max(s.left + 2, r.left - 40), y1: r.top + r.height / 2, x2: r.right + 4, x3: Math.min(innerWidth - 4, q.right), y3: Math.min(innerHeight - 4, q.top + q.height / 2) }; })()`);
    if (!n) hatalar.push("Paneller'de başlık bulunamadı");
    else {
      await temizle(); await k.surukle(n.x1, n.y1, n.x2, n.y1, 10); await uyu(150);
      let s = await secili(); if (s) hatalar.push(`başlık üzerinde sürükleyince seçildi: "${s.slice(0, 60)}"`);
      await temizle(); await k.surukle(n.x1, n.y1, n.x3, n.y3, 14); await uyu(150);
      s = await secili(); if (s) hatalar.push(`başlıktan bilgi satırına sürükleyince seçildi: "${s.slice(0, 60)}"`);
    }
    // 2) Adres kutusu (Ayarlar → Genel → OBS bağlantısı adresi): içinde sürükleyince yazı seçilir
    await k.js(`(function () { ayarGrup = "genel"; bolumAc("ayar", true); return true; })()`); await uyu(500);
    const a = await k.js(`(function () { var i = [].slice.call(document.querySelectorAll("#bolum-ayar input")).filter(function (x) { return __tk.gor(x) && /^wss?:\\/\\//.test(x.value); })[0];
      if (!i) return null; i.scrollIntoView({ block: "center" }); var r = i.getBoundingClientRect(); return { x1: r.left + 6, x2: r.right - 6, y: r.top + r.height / 2 }; })()`);
    if (!a) hatalar.push("Ayarlar → Genel'de OBS adres kutusu bulunamadı");
    else {
      await temizle(); await k.surukle(a.x1, a.y, a.x2, a.y, 10); await uyu(150);
      const sec = await k.js(`(function () { var i = document.activeElement; return i && i.tagName === "INPUT" ? i.selectionEnd - i.selectionStart : -1; })()`);
      if (!(sec > 0)) hatalar.push(`adres kutusunda sürükleyince yazı seçilmedi (${sec})`);
    }
    // 3) Hata kayıtları (Ayarlar → Hata ayıklama): kayıt satırı seçilir (kopyalanabilir)
    await k.js(`(function () { kayitEkle("bilgi", "Z-19 seçim denemesi", "ayrıntı"); ayarGrup = "hata"; bolumAc("hata", true); return true; })()`); await uyu(500);
    const h = await k.js(`(function () { var d = document.querySelector("#kayitlar > div"); if (!d || !__tk.gor(d)) return null; d.scrollIntoView({ block: "center" });
      var r = d.getBoundingClientRect(); return { x1: r.left + 4, x2: r.right - 4, y: r.top + r.height / 2 }; })()`);
    if (!h) hatalar.push("hata kayıtları görünmedi");
    else {
      await temizle(); await k.surukle(h.x1, h.y, h.x2, h.y, 10); await uyu(150);
      if (!(await secili())) hatalar.push("hata kaydı satırı sürükleyince seçilmedi (kopyalanamıyor)");
    }
    await temizle();
    await k.olcu(g[0], g[1]);
    return hatalar.length ? hatalar.join(" | ") : true;
  } },

  // Ç-3: pencere açıkken tema değişir (Ayarlar'daki seçimle aynı yol); pencere Esc ile kapanır, karartma kalmaz
  { ad: "Ç-3 Pencere açıkken tema değişir", cihaz: "bilgisayar", birKez: true, async calis(k) {
    { const a = await panellerAc(k); if (a !== true) return a; }
    { const a = await ayniVarYap(k); if (a !== true) return a; }
    await koy(k, await hedefler(k, true)); await uyu(300);
    if ((await perdeSayisi(k)) !== 1) return "onay penceresi açılmadı";
    await k.js(`(function () { localStorage.setItem("yongastream_tema", "acik"); zeminUygula(); temaUygula(); localStorage.setItem("yongastream_tema", "koyu"); zeminUygula(); temaUygula(); return true; })()`);
    await uyu(200);
    if (!(await k.katmanKapat("Ç-3", "esc"))) return "tema değişiminden sonra pencere Esc ile kapanmadı";
    return taslakGeriAl(k);
  } },
];
// Sayfada (taslakta) olan bir düğme yoksa paletteki ilkini ekler (kullanıcının akışı: aynı düğmeyi ikinci kez eklemek)
async function ayniVarYap(k) {
  if (await hedefler(k, true)) return true;
  const h0 = await hedefler(k, false);
  if (!h0 || h0.dolu) return "palette düğme ya da çerçevede boş yer yok";
  const o0 = await dugmeSayisi(k);
  await koy(k, h0);
  await uyu(300);
  const n0 = await perdeSayisi(k), s0 = await dugmeSayisi(k);
  if (n0 || s0 !== o0 + 1) return `ilk ekleme: ${s0 - o0} düğme eklendi, ${n0} pencere açıldı (1 düğme, 0 pencere beklenirdi)`;
  return true;
}
// İkinci cihaz: telefon olarak ayrı gizli pencere (çakışma senaryolarında bilgisayarla aynı anda açık)
let ikinci = null;
async function ikinciCihaz() {
  if (ikinci && !ikinci.isDestroyed()) return ikinci;
  if (!process.env.KOPYA_TEL) return null;
  const { pencereAc, cihazAc } = require("./pencere-ortak.cjs");
  ikinci = pencereAc();
  if (!(await cihazAc(ikinci, "telefon", 360, 780))) { ikinci.destroy(); ikinci = null; }
  return ikinci;
}
async function z2Tek(k) {
  {
    { const a = await panellerAc(k); if (a !== true) return a; }
    if (await taslakGeriAl(k) !== true) return "başlangıçta taslak geri alınamadı";
    // Bölüme yeniden girilmiş gibi (ilk çizim) ve bir kez daha çizilmiş hali aynı mı
    const a = await kolonYeri(k);
    await k.js(`dzCiz(); true`); await uyu(200);
    const a2 = await kolonYeri(k);
    const h = await hedefler(k, false);
    if (!h || h.dolu) return "eklenecek düğme ya da boş yer yok";
    await koy(k, h);
    await uyu(400);
    const b = await kolonYeri(k);
    const g = await taslakGeriAl(k);
    if (g !== true) return g;
    await uyu(200);
    const c = await kolonYeri(k);
    const yaz = (x) => x ? (x.yan ? `yan yana (+${x.dx}px)` : `alt alta (+${x.dy}px)`) + (process.env.TIKLAMA_INCELE ? " [" + x.ic + "]" : "") : "çerçeve yok";
    if (!a || !b) return "çerçeveler bulunamadı";
    const ayni = (x, y) => !!x && !!y && x.yan === y.yan && Math.abs(x.dx - y.dx) <= 4 && Math.abs(x.dy - y.dy) <= 4;
    if (!ayni(a, a2) || !ayni(a, b) || !ayni(a, c)) return `çerçevelerin yeri değişti: ilk ${yaz(a)}, yeniden çizim ${yaz(a2)}, ekledikten sonra ${yaz(b)}, geri alınca ${yaz(c)}`;
    return true;
  }
}
function sayacPencere(k) { k.sonuc.sayac.pencere++; }

module.exports = { senaryolar };
