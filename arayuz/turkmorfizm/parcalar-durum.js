// Türkmorfizm · parcalar-durum.js · Durum ve motif parçaları: boş ekran (Parca.bos), yükleniyor, Türkmorfizm motifleri, bekleme işareti (Parca.bekleIsareti, Parca.yildiz), sorun durumu (Parca.durum), desen üstündeki yazı, lale, sesler.
// Yükleme sırası: parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js → parcalar-panel.js → parcalar-duzen.js →
// parcalar-bilgisayar.js (BENIOKU.md "Başka programa takmak"). Ortak yardımcılar çekirdeğin iç kapısından (Parca._ic).
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var ic = Parca._ic, T = ic.T, dugme = ic.dugme, simgeYap = ic.simgeYap;

  // ---- Boş ekran ----
  // Parca.bos({ simge, baslik, dugme: { yazi, tikla, ekleme (yeni bir şey ekliyorsa: artı + yazı) }, ikinci: { yazi, tikla } (asıl yolun yanında daha az önemli yol, düz düğme),
  //   kaya ("keci"…; yoksa simgeden seçilir), alt: başlığın altında soluk tek satır (sadece sorun durumunun ipucu; Parca.durum) })
  //   → div.bos-durum (açıklama yazısı yok: Rehber'de)
  // Bütün "bağlı değil / kapalı / boş" durumları bu tek kalıptan (Z-12). Çizim her zaman kaya resmi, hepsinde aynı boyda; simge sadece
  // hangi hayvanın geleceğini seçer (13.12 not 37: kutulu simge düğme sanılıyordu). Motif takımı yoksa simge düz çizilir.
  function bos(o) {
    var kaya = typeof kayaResmi === "function" ? kayaResmi(o.kaya, o.simge) : null;
    return el("div", { sinif: "bos-durum" }, [kaya, !kaya && o.simge ? simgeYap(o.simge) : null, el("b", { metin: o.baslik }),
      o.alt ? el("span", { metin: o.alt }) : null,
      o.dugme ? dugme({ yazi: o.dugme.yazi, tur: "ana", simge: o.dugme.ekleme ? "arti" : null, tikla: o.dugme.tikla }) : null,
      o.ikinci ? dugme({ yazi: o.ikinci.yazi, tur: "duz", tikla: o.ikinci.tikla }) : null]);
  }

  // ---- Yükleniyor ----
  // Parca.yukleniyor(sayi (3), etiket ("Yükleniyor…"))  → div.p-yukleniyor: Türkmorfizm'de dönen Selçuklu yıldızı + etiket,
  // Sade'de iskelet satırları (görünüme göre biri gizli; ekran okuyucuya etiket söylenir)
  function yukleniyor(sayi, etiket) {
    return el("div", { sinif: "p-yukleniyor" }, [yildiz({ etiket: etiket || T("a.parcalar.yukleniyor") }), iskelet(sayi, etiket)]);
  }
  // ---- Türkmorfizm motifleri (TASARIM.md → "Türkmorfizm"): çizimler currentColor/değişkenle, renk kodu yok ----
  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgYap(kutu, sinif, parcalar) {
    var s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", kutu); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    if (sinif) s.setAttribute("class", sinif);
    parcalar.forEach(function (x) {
      var e = document.createElementNS(SVG_NS, x[0]);
      Object.keys(x[1]).forEach(function (a) { e.setAttribute(a, x[1][a]); });
      s.appendChild(e);
    });
    return s;
  }
  // Boş ekranın kaya resmi: motifler.js kayaResmi(ad, simge) (her bölüme ayrı hayvan). Sadece Türkmorfizm'de görünür (bilesenler.css)

  // ---- Bekleme işareti (1.23.0, 13.12 not 11b): bütün programda TEK çizim ----
  // Yükleniyor / taranıyor / bağlanıyor / süren iş: hepsi motif takımının sekiz köşeli Selçuklu yıldızı (motif("yildiz"), motifler.js) ve
  // aynı dönüş (.p-bekle-don). Parca.yildiz, Parca.yukleniyor, Parca.mesgul (düğmede) ve Parca.durum (deniyorken) bunu çağırır; ekran
  // kendi bekleme işaretini çizmez. Parca.bekleIsareti(donmesin) → svg.p-motif (motifler.js yoksa null)
  function bekleIsareti(donmesin) {
    var s = typeof motif === "function" ? motif("yildiz") : null;
    if (s && !donmesin) s.classList.add("p-bekle-don");
    return s;
  }
  // Parca.yildiz({ etiket ("Bağlanıyor…"), buyuk }) → span.p-yildiz (role=status): bekleme işareti + etiket
  function yildiz(o) {
    o = o || {};
    var k = el("span", { sinif: "p-yildiz" + (o.buyuk ? " buyuk" : ""), role: "status" }, [bekleIsareti()]);
    if (o.etiket) k.appendChild(el("span", { metin: o.etiket })); else k.setAttribute("aria-label", T("a.parcalar.yukleniyor"));
    return k;
  }

  // ---- Sorun durumu (Z5, karar 9.12: "buranın bir sıkıntı olduğunu gösteren ekranlar da ortak olsun") ----
  // Parca.durum({ konu: "obs" | "voicemeeter" | "sunucu" …, tur: "kopuk" | "kapali" | "yok" | "hata", baslik: "OBS bağlı değil", deniyor,
  //               dugme: { yazi, tikla } | null, bicim: "kart" | "serit" | "satir", simge, sinif,
  //               alt: false (deniyorken soluk "bağlanmayı deniyor" eki yok; söz zaten "Bağlanıyor…" gibi süren bir iş ise),
  //                    kartta yazı: başlığın altında soluk tek satır ipucu (ör. çevrimdışı sayfası: "aynı Wi-Fi'de mi?"),
  //               ikinci: { yazi, tikla } (sadece kart: ana düğmenin altında sessiz ikinci yol) })  → div.p-durum.p-durum-<bicim> (role=status, data-konu, data-tur)
  // Örnek görünüş OBS bölümündeki "OBS bağlı değil" ekranıdır ("sayfanın bir önceki hali zaten iyiydi"); diğerleri ona benzer:
  //   kart  : bölüm şu an çalışamıyor. O ekranın kendisi: Parca.bos (kaya resmi + söz + ana düğme). Aynı bölümde başka boş durum olsa da
  //           kaya resmini bırakmaz (Mikser'de OBS ve Voicemeeter, OBS bölümündeki gibi görünür). Figür konudan: aynı konu her yerde aynı resim.
  //   serit : program geneli bağlantı durumu (içerik alanının üstünde), satir: bir alanın/kutunun içinde kısa durum. İkisinde de işaret motif
  //           takımının sekiz köşeli yıldızı (motif("yildiz"); deniyorsa döner) + "<ad> bağlı değil · bağlanmayı deniyor" + sağda küçük düğme.
  // Boş liste (henüz bir şey yok) bu parça değil: Parca.bos.
  var DURUM_SIMGE = { obs: "katman", voicemeeter: "ses", sunucu: "uyari" };
  function durum(o) {
    var bicim = o.bicim === "serit" || o.bicim === "satir" ? o.bicim : "kart", k;
    if (bicim === "kart") k = bos({ simge: o.simge || DURUM_SIMGE[o.konu] || "uyari", baslik: o.baslik, alt: typeof o.alt === "string" ? o.alt : null, dugme: o.dugme, ikinci: o.ikinci });
    else {
      var isaret = bekleIsareti(!o.deniyor); // deniyorsa döner (bekleme işaretiyle aynı), değilse duran yıldız
      var soz = el("span", { sinif: "p-durum-soz" }, [el("b", { metin: o.baslik })]);
      if (o.deniyor && o.alt !== false) soz.appendChild(el("span", { sinif: "p-durum-alt", metin: T("a.parcalar.baglanmayiDeniyor") }));
      k = el("div", {}, [el("span", { sinif: "p-durum-isaret" + (o.deniyor ? " doner" : ""), "aria-hidden": "true" }, [isaret]), soz,
        o.dugme ? dugme({ yazi: o.dugme.yazi, tur: "kucuk", tikla: o.dugme.tikla }) : null]);
    }
    k.classList.add("p-durum", "p-durum-" + bicim);
    if (o.tur === "hata") k.classList.add("p-durum-hata");
    if (o.sinif) o.sinif.split(/\s+/).forEach(function (c) { if (c) k.classList.add(c); });
    k.setAttribute("role", "status"); if (o.konu) k.dataset.konu = o.konu; k.dataset.tur = o.tur || "kopuk";
    return k;
  }

  // ---- Desen üstündeki yazı (Z5-5, karar 9.12: "açık temadaki başlıklar arka plana karışıyor") ----
  // Parca.desenUstu(kok): kok içinde, hiçbir yüzeyin (zemin rengi/resmi olan kart, düğme, giriş, kutu…) içinde olmayan, doğrudan sayfa
  // deseninin üstünde duran yazıları [data-desen-ustu] ile işaretler; bilesenler.css bunlarda deseni yazının altında geri çeker (--desen-hale).
  // Yüzeyin içindeki yazıya dokunulmaz (yüzey deseni zaten örter). Bir kez başta bütün kok taranır; sonra sadece eklenen öğeler (yazı
  // değişse de öğe aynı kalır). Programda bir kez çağrılır (yongastream: ortak.js, main). Bekçi: tiklama-denetim "Z5-5".
  function desenUstu(kok) {
    if (!kok || kok.dataset.desenIzli) return; kok.dataset.desenIzli = "1";
    var zeminli = new WeakMap();
    function yuzeyMi(e) {
      if (zeminli.has(e)) return zeminli.get(e);
      var cs = getComputedStyle(e), r = cs.backgroundImage !== "none" || !/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(cs.backgroundColor);
      zeminli.set(e, r); return r;
    }
    function isaretle(e) {
      for (var a = e; a && a !== document.body; a = a.parentElement) if (yuzeyMi(a)) { e.removeAttribute("data-desen-ustu"); return; } // desen body'nin katmanında
      e.setAttribute("data-desen-ustu", "");
    }
    function tara(kap) {
      if (kap.nodeType === 3) { if (/\S/.test(kap.nodeValue) && kap.parentElement) isaretle(kap.parentElement); return; }
      if (kap.nodeType !== 1 || kap.closest("svg, script, style, template")) return;
      var w = document.createTreeWalker(kap, NodeFilter.SHOW_TEXT), gor = new Set();
      for (var n; (n = w.nextNode());) { var e = n.parentElement; if (e && !gor.has(e) && /\S/.test(n.nodeValue)) { gor.add(e); isaretle(e); } }
    }
    var kuyruk = [], bekliyor = false;
    function bosalt() { bekliyor = false; var l = kuyruk; kuyruk = []; l.forEach(function (x) { if (x.isConnected) tara(x); }); }
    new MutationObserver(function (l) {
      l.forEach(function (m) { m.addedNodes.forEach(function (x) { kuyruk.push(x); }); });
      if (kuyruk.length && !bekliyor) { bekliyor = true; requestAnimationFrame(bosalt); }
    }).observe(kok, { childList: true, subtree: true });
    // Görünüm değişince (Yonga / Sade) yüzeyler değişebilir: bir kez baştan
    var gorunum = function () { return (document.documentElement.className.match(/gorunum-\S+/g) || []).join(" "); }, son = gorunum();
    new MutationObserver(function () { var g = gorunum(); if (g === son) return; son = g; zeminli = new WeakMap(); tara(kok); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    tara(kok);
  }

  // ---- Lale (kaydedildi) ----
  // Parca.lale() → svg.p-lale: sap çizilir, üç yaprak açılır (bir kez). Parca.bildirim("Kaydedildi", { lale: true }) bunu başa koyar.
  function lale() {
    return svgYap("0 0 24 24", "p-lale", [
      ["path", { "class": "lale-sap", d: "M12 22V12", fill: "none", "stroke-width": "1.8", "stroke-linecap": "round" }],
      ["path", { "class": "lale-yaprak sol", d: "M12 13C8 13 6 10 6.5 5.5 9 7 11 9 12 13z" }],
      ["path", { "class": "lale-yaprak sag", d: "M12 13C16 13 18 10 17.5 5.5 15 7 13 9 12 13z" }],
      ["path", { "class": "lale-yaprak orta", d: "M12 13C10 11 9.6 7.5 12 3.5 14.4 7.5 14 11 12 13z" }]
    ]);
  }

  // ---- Sesler (Türkmorfizm; Ayarlar'dan açılır, varsayılan kapalı; kayıt dosyası yok, kodla üretilir) ----
  // Parca.ses("tik" | "baglandi" | "acilis"): tik = iki telli komuz tıngırtısı, baglandi = homus (ağız kopuzu), acilis = ney.
  // Cihaz başına açık/kapalı: localStorage yongastream_ses ("1" açık). Ses çalınamazsa sessizce geçer.
  var SES_ANAHTAR = "yongastream_ses", sesBaglam = null;
  function sesAcik() { try { return localStorage.getItem(SES_ANAHTAR) === "1"; } catch (x) { return false; } }
  function sesAyarla(acik) { try { localStorage.setItem(SES_ANAHTAR, acik ? "1" : "0"); } catch (x) {} }
  function sesCal(ad, zorla) { // golge-istisna: Parca.sesCal; ekranlar.js sesCal'dan ayrı
    if (!zorla && !sesAcik()) return;
    try {
      var B = window.AudioContext || window.webkitAudioContext; if (!B) return;
      if (!sesBaglam) sesBaglam = new B();
      var a = sesBaglam, t = a.currentTime + .01, cikis = a.createGain();
      if (a.state === "suspended") a.resume();
      cikis.gain.value = .18; cikis.connect(a.destination);
      var zarf = function (g, bas, tepe, sure) { g.gain.setValueAtTime(0, bas); g.gain.linearRampToValueAtTime(tepe, bas + .006); g.gain.exponentialRampToValueAtTime(.0005, bas + sure); };
      if (ad === "tik") {
        // iki tel, ikincisi biraz sonra; tellerin parlaklığı alçak geçirenle sönümlenir
        [[196, 0], [293.7, .028]].forEach(function (x) {
          var o1 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
          o1.type = "sawtooth"; o1.frequency.value = x[0]; f.type = "lowpass"; f.frequency.setValueAtTime(3200, t + x[1]); f.frequency.exponentialRampToValueAtTime(500, t + x[1] + .25);
          zarf(g, t + x[1], .5, .32); o1.connect(f); f.connect(g); g.connect(cikis); o1.start(t + x[1]); o1.stop(t + x[1] + .35);
        });
      } else if (ad === "baglandi") {
        // homus: alçak sabit ses, ağız boşluğu (bant geçiren) açılıp kapanır
        var o2 = a.createOscillator(), bf = a.createBiquadFilter(), g2 = a.createGain();
        o2.type = "sawtooth"; o2.frequency.value = 98; bf.type = "bandpass"; bf.Q.value = 9;
        bf.frequency.setValueAtTime(500, t); bf.frequency.linearRampToValueAtTime(1500, t + .18); bf.frequency.linearRampToValueAtTime(700, t + .38); bf.frequency.linearRampToValueAtTime(1300, t + .55);
        g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(.9, t + .02); g2.gain.exponentialRampToValueAtTime(.0005, t + .75);
        o2.connect(bf); bf.connect(g2); g2.connect(cikis); o2.start(t); o2.stop(t + .8);
      } else if (ad === "acilis") {
        // ney: nefesli (gürültü) + titreşimli (vibrato) yumuşak ton, yavaş giriş
        var o3 = a.createOscillator(), g3 = a.createGain(), v = a.createOscillator(), vg = a.createGain();
        o3.type = "sine"; o3.frequency.setValueAtTime(440, t); o3.frequency.linearRampToValueAtTime(466, t + .9);
        v.frequency.value = 5.2; vg.gain.value = 4; v.connect(vg); vg.connect(o3.frequency);
        g3.gain.setValueAtTime(0, t); g3.gain.linearRampToValueAtTime(.55, t + .35); g3.gain.linearRampToValueAtTime(.4, t + .9); g3.gain.exponentialRampToValueAtTime(.0005, t + 1.5);
        var n = a.createBuffer(1, Math.floor(a.sampleRate * 1.5), a.sampleRate), d = n.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        var ns = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
        ns.buffer = n; nf.type = "bandpass"; nf.frequency.value = 900; nf.Q.value = 1.2;
        ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(.12, t + .2); ng.gain.exponentialRampToValueAtTime(.0005, t + 1.4);
        ns.connect(nf); nf.connect(ng); ng.connect(cikis); o3.connect(g3); g3.connect(cikis);
        o3.start(t); v.start(t); ns.start(t); o3.stop(t + 1.55); v.stop(t + 1.55); ns.stop(t + 1.5);
      }
    } catch (x) {}
  }
  var ses = { cal: sesCal, acik: sesAcik, ayarla: sesAyarla };

  // ---- Akış (canlı sohbet gibi sürekli gelen satırlar; yongastream PB 2. parça) ----
  // Parca.akis({ etiket (ekran okuyucu adı), yeniYazi (aşağıdaki düğmenin yazısı), enCok (tutulan satır; varsayılan 100) })
  //   → div.p-akis (Ş2 Liste'nin akış hâli; başlık ve ana eylem yok). Öğenin işlevleri: ekle(satirlar), hepsi(satirlar) (baştan kurar),
  //   sayi() (ekrandaki satır). Satır: { simge, kaynak (simgenin adı: ipucu ve ekran okuyucu), ad, roller: [yazı…], metin,
  //   olay (varsa: ayrı görünüşlü satırın başlığı, ör. "Baskın · 25 izleyici"), rozetler: [{ ad, resim }] (1.32.0: platform rozet resimleri;
  //   adın önünde, simge boyunda; varsa rol yazıları yerine durur, hiçbiri yüklenemezse rol yazıları çıkar),
  //   etiket: { yazi, renk } (1.33.0: varsa satırın başında simge yerine Parca.platformEtiketi; hangi platformdan geldiği bir bakışta) }.
  // Yeni satır gelince en alttaysa kendiliğinden aşağı kayar; kullanıcı yukarı kaydırınca durur ve altta "yeni" düğmesi çıkar (sayılı),
  // basınca en alta iner. Rol işareti rozet yazısıdır (renk tek başına anlam taşımaz). Bütün yazılar textContent: HTML basılmaz.
  // Satır sınırı aşılınca en eskiler silinir; yukarıdaysa görünen yer kaymaz.
  function akis(o) {
    o = o || {};
    var enCok = o.enCok > 0 ? o.enCok : 100, takip = true, bekleyen = 0;
    var liste = el("div", { sinif: "p-akis-liste", role: "log", "aria-live": "polite", "aria-label": o.etiket || "", tabindex: "0" });
    var yeni = dugme({ yazi: o.yeniYazi || "", simge: "asagi", tur: "ana", sayi: 0, sinif: "p-akis-yeni gizli", tikla: function () { enAlta(); } });
    var kok = el("div", { sinif: "p-akis" }, [liste, yeni]);
    function altta() { var s = liste.lastElementChild; return liste.scrollHeight - liste.scrollTop - liste.clientHeight <= (s ? s.offsetHeight : 1); }
    function yeniGoster() {
      yeni.classList.toggle("gizli", takip || !bekleyen);
      yeni.sayi(takip ? 0 : bekleyen); // düğmenin sayı rozeti (Parca.dugme sayi)
    }
    function enAlta() { liste.scrollTop = liste.scrollHeight; takip = true; bekleyen = 0; yeniGoster(); }
    liste.addEventListener("scroll", function () { var a = altta(); if (a !== takip) { takip = a; if (a) bekleyen = 0; yeniGoster(); } }, { passive: true });
    function satirYap(s) {
      var r = el("div", { sinif: "p-akis-satir" + (s.olay ? " olay" : "") });
      var on = el("i", { sinif: "p-akis-on", title: s.kaynak || "", "aria-label": s.kaynak || "", role: "img" });
      on.appendChild(s.etiket && s.etiket.yazi ? Parca.platformEtiketi({ yazi: s.etiket.yazi, renk: s.etiket.renk }) : simgeYap(s.simge || "site")); r.appendChild(on);
      var ic2 = el("div", { sinif: "p-akis-ic" });
      if (s.olay) ic2.appendChild(el("b", { sinif: "p-akis-olay", metin: s.olay }));
      var ust = el("span", { sinif: "p-akis-ust" });
      var rolleriYaz = function () { (s.roller || []).forEach(function (y) { ust.appendChild(Parca.rozet(y, "etiket")); }); };
      var resimler = (s.rozetler || []).filter(function (x) { return x && x.resim; }).map(function (x) {
        var i = el("img", { sinif: "p-akis-rozet", src: x.resim, alt: x.ad || "", title: x.ad || "", draggable: "false" });
        i.addEventListener("error", function () { i.remove(); if (!ust.querySelector(".p-akis-rozet")) rolleriYaz(); }, { once: true });
        return i;
      });
      resimler.forEach(function (i) { ust.appendChild(i); });
      ust.appendChild(el("b", { sinif: "p-akis-ad", metin: s.ad || "" }));
      if (!resimler.length) rolleriYaz();
      ic2.appendChild(ust);
      if (s.metin) ic2.appendChild(el("span", { sinif: "p-akis-metin", metin: s.metin }));
      r.appendChild(ic2);
      return r;
    }
    function sinirla() {
      var fazla = liste.children.length - enCok; if (fazla <= 0) return;
      var once = liste.scrollHeight;
      while (fazla-- > 0) liste.removeChild(liste.firstElementChild);
      if (!takip) liste.scrollTop -= once - liste.scrollHeight; // yukarıda okurken yer kaymasın
    }
    kok.ekle = function (satirlar) {
      if (!satirlar || !satirlar.length) return;
      var f = document.createDocumentFragment();
      satirlar.slice(-enCok).forEach(function (s) { f.appendChild(satirYap(s)); });
      liste.appendChild(f); sinirla();
      if (takip) liste.scrollTop = liste.scrollHeight; else { bekleyen += Math.min(satirlar.length, enCok); yeniGoster(); }
    };
    kok.hepsi = function (satirlar) { liste.textContent = ""; takip = true; bekleyen = 0; yeniGoster(); kok.ekle(satirlar); };
    kok.sayi = function () { return liste.children.length; };
    kok.enAlta = enAlta;
    return kok;
  }

  // ---- Sayı şeridi (PB 3. parça: yayındaki izleyici sayısı, platform platform + toplam) ----
  // Parca.sayiSeridi({ etiket (ekran okuyucu adı), simge (başta; ör. "goz"), ogeler: [{ simge, ad (ipucu), sayi }], toplam: { yazi, sayi } | null })
  //   → div.p-sayi-seridi (role=status). Kaynak kaynak sayılar yan yana (simge + sayı; nötr rozet, Parca.programEtiketi), varsa sonda
  //   canlı noktalı toplam (Parca.rozet "canli"). guncelle(o) aynı biçimle yeniden çizer. ogeler boşsa gizlenir: sayı yokken şerit yok
  //   (sıfır yazılmaz). Sayılar sayfanın dilinde basamak ayraçlı. Yazılar textContent.
  function sayiBicim(n) { try { return Number(n).toLocaleString(document.documentElement.lang || undefined); } catch (e) { return String(n); } }
  function sayiSeridi(o) {
    var k = el("div", { sinif: "p-sayi-seridi", role: "status" });
    k.guncelle = function (y) {
      y = y || {};
      var l = Array.isArray(y.ogeler) ? y.ogeler : [], s = y.simge || o.simge;
      k.textContent = "";
      k.setAttribute("aria-label", y.etiket || o.etiket || "");
      k.classList.toggle("gizli", !l.length);
      if (s) { var on = el("span", { sinif: "p-sayi-seridi-on", "aria-hidden": "true" }); on.appendChild(simgeYap(s)); k.appendChild(on); }
      l.forEach(function (x) { k.appendChild(Parca.programEtiketi({ simge: x.simge, ad: sayiBicim(x.sayi), ipucu: x.ad || "" })); });
      if (y.toplam) k.appendChild(Parca.rozet(y.toplam.yazi + " " + sayiBicim(y.toplam.sayi), "canli", true));
    };
    k.guncelle(o);
    return k;
  }

  Object.assign(Parca, { sayiSeridi: sayiSeridi, sayiBicim: sayiBicim, bekleIsareti: bekleIsareti, yildiz: yildiz, durum: durum, desenUstu: desenUstu, lale: lale, ses: ses, bos: bos, yukleniyor: yukleniyor, akis: akis });
  Object.assign(ic, { bos: bos, lale: lale, bekleIsareti: bekleIsareti });
})();
