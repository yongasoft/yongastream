// Türkmorfizm · parcalar-pencere.js · Pencereler ve katmanlar: pencere, onay, bilgi, yazı sorma, resim düzenleme, bildirim, açılır menü, bildirim zili, yan panel.
// Yükleme sırası: parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js → parcalar-panel.js → parcalar-duzen.js →
// parcalar-bilgisayar.js (BENIOKU.md "Başka programa takmak"). Ortak yardımcılar çekirdeğin iç kapısından (Parca._ic).
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var ic = Parca._ic, T = ic.T, alan = ic.alan, bos = ic.bos, cocuklar = ic.cocuklar, disaridan = ic.disaridan, dugme = ic.dugme, ekle = ic.ekle, katmanKaydet = ic.katmanKaydet, kaydirici = ic.kaydirici, lale = ic.lale, mesgul = ic.mesgul, rozet = ic.rozet, secilenDosyaDugmesi = ic.secilenDosyaDugmesi, secim = ic.secim, simgeYap = ic.simgeYap;

  // ---- Pencere (ortada açılan kutu) ----
  // Parca.pencere({ baslik, icerik: [öğe|yazı], dugmeler: [{ yazi, tur, tikla(kapat), kapatma: true } | hazır düğme öğesi], dikey, genis, sinif,
  //   carpi (başlığın sağında çarpı; Esc ile aynı yoldan kapatır), rol: "dialog"|"alertdialog", disariKapat (varsayılan true), escKapat (varsayılan true; false olan perdede data-disari / data-esc="hayir"), kapaninca(), odak: öğe | false (hiçbir
  //   şeye odaklanma; telefonda klavye açılmasın), perdeSinif, yerinde })
  // Döner: perde öğesi; perde.kapat() ile kapanır, perde.kutu içteki kutu. Düğmeye basınca önce pencere kapanır, sonra tikla
  // çalışır (kapatma: false ise kapanmaz; tikla(kapat) kapatmayı kendisi yapar). Esc ve dışarı tıklama "Vazgeç" sayılır (kapaninca).
  // yerinde: true → perdesiz, sayfaya eklenmeden sadece kutu döner (vitrin için).
  //   kirliSor: true → düzenleme penceresi: içinde bir şey değiştiyse (yazı, seçim, p-degisti) Esc ve dışarı tıklama önce sorar
  //   (yanPanel'deki gibi: Kaydet ve çık = ana düğme, Kaydetmeden çık, Vazgeç). Vazgeç düğmesi bilerek vazgeçmektir, sormaz.
  function pencere(o) {
    var kutu = el("div", { sinif: "onay-kutu p-pencere" + (o.genis ? " prog-kutu" : "") + (o.sinif ? " " + o.sinif : "") });
    var perde = o.yerinde ? null : el("div", { sinif: "onay-perde" + (o.perdeSinif ? " " + o.perdeSinif : ""), role: o.rol || "dialog", "aria-modal": "true", "aria-label": o.baslik });
    var acik = true, cikar = null, kirli = false;
    if (o.kirliSor) {
      var kirlet = function () { kirli = true; };
      kutu.addEventListener("input", kirlet, true); kutu.addEventListener("change", kirlet, true); kutu.addEventListener("p-degisti", kirlet);
    }
    function kullaniciKapat() {
      var ana = kirli && kutu.querySelector(".satir > .dugme.ana:not([disabled]), .uc-secenek > .dugme.ana:not([disabled])");
      if (!ana) return kapat();
      onay({ baslik: T("a.parcalar.kaydedilmemisDegisiklik"), mesaj: T("a.parcalar.kaydedilmemisMesaj"), tehlikeli: false,
        evet: T("a.parcalar.kaydetVeCik"), evetIslev: function () { ana.click(); }, ucuncu: { yazi: T("a.parcalar.kaydetmedenCik"), islev: function () { kapat(); } } });
    }
    function kapat(sessiz) {
      if (!acik) return; acik = false;
      if (perde) perde.remove();
      if (cikar) cikar();
      if (!sessiz && o.kapaninca) o.kapaninca();
    }
    // carpi: true → başlığın sağında çarpı (Vazgeç gibi kapatır; kirliSor'da önce sorar). Başlıksız pencerede çarpı yok.
    if (o.baslik && o.carpi) kutu.appendChild(el("div", { sinif: "p-pencere-bas" }, [el("h4", { metin: o.baslik }),
      el("button", { type: "button", sinif: "dugme duz p-kapat", "aria-label": T("a.ayarMenusu.kapat"), title: T("a.ayarMenusu.kapat"), onclick: function () { kullaniciKapat(); } }, [simge("kapat")])]));
    else if (o.baslik) kutu.appendChild(el("h4", { metin: o.baslik }));
    cocuklar(o.icerik).forEach(function (c) { if (c == null || c === false) return; kutu.appendChild(typeof c === "string" ? el("p", { metin: c }) : c); });
    var dl = (o.dugmeler || []).filter(Boolean);
    if (dl.length) {
      var sira = el("div", { sinif: o.dikey ? "uc-secenek" : "satir" });
      dl.forEach(function (d) {
        if (d.nodeType) { sira.appendChild(d); return; } // hazır düğme öğesi (durumu dışarıdan değişen, ör. devre dışı "Tamam")
        sira.appendChild(dugme({ yazi: d.yazi, tur: d.tur, simge: d.simge, sadeceSimge: d.sadeceSimge, devreDisi: d.devreDisi, sinif: d.sinif, tikla: function () {
          if (d.kapatma === false) return d.tikla && d.tikla(function () { kapat(true); });
          kapat(true); if (d.tikla) d.tikla();
        } }));
      });
      kutu.appendChild(sira);
    }
    if (o.yerinde) { kutu.kapat = function () {}; return kutu; }
    perde.appendChild(kutu);
    // Bilerek kapalı kapatma yolları işaretli (tıklama bekçisi o yolu beklemez; görünüşe etkisi yok)
    if (o.disariKapat === false) perde.setAttribute("data-disari", "hayir");
    if (o.escKapat === false) perde.setAttribute("data-esc", "hayir");
    perde.addEventListener("click", function (e) { if (o.disariKapat !== false && disaridan(e, perde)) kullaniciKapat(); });
    document.body.appendChild(perde);
    cikar = katmanKaydet(kutu, o.escKapat === false ? null : kullaniciKapat);
    var odak = o.odak === false ? null : o.odak || kutu.querySelector(".dugme, input, select, textarea, button");
    if (odak) odak.focus();
    perde.kapat = function () { kapat(true); }; perde.kutu = kutu;
    return perde;
  }

  // ---- Onay penceresi ----
  // Parca.onay({ baslik, mesaj, evet: "Sil", evetIslev, tehlikeli (varsayılan true: kırmızı dolu düğme), hayirIslev,
  //   ucuncu: { yazi, islev } })  → perde
  // İki seçenekte: [Vazgeç] [Evet]. Üçüncü seçenek varsa alt alta: [Evet] [üçüncü] [Vazgeç] (Vazgeç/Esc hiçbir şey yapmaz).
  // İki seçenekte Vazgeç, Esc ve dışarı tıklama hayirIslev'i çağırır.
  function onay(o) {
    var evet = { yazi: o.evet || T("a.baslat.tamam"), tur: o.tehlikeli === false ? "ana" : "kirmizi", tikla: o.evetIslev };
    var uc = o.ucuncu && o.ucuncu.yazi;
    return pencere({ baslik: o.baslik, rol: "alertdialog", icerik: o.mesaj != null ? [el("p", { metin: o.mesaj })] : [], dikey: !!uc,
      kapaninca: uc ? null : o.hayirIslev,
      dugmeler: uc ? [evet, { yazi: o.ucuncu.yazi, tikla: o.ucuncu.islev }, { yazi: T("a.ayarMenusu.vazgec"), tur: "duz" }]
        : [{ yazi: T("a.ayarMenusu.vazgec"), tikla: o.hayirIslev }, evet] });
  }

  // ---- Bilgi penceresi (tek "Tamam") ----
  // Parca.bilgi(baslik, mesaj)
  function bilgi(baslik, mesaj) {
    return pencere({ baslik: baslik, icerik: [el("p", { metin: mesaj })], dugmeler: [{ yazi: T("a.baslat.tamam"), tur: "ana" }] });
  }

  // ---- Yazı sorma penceresi (tarayıcının prompt'u yerine) ----
  // Parca.sor({ baslik, etiket ("Ad"), ipucu, deger, enFazla (30), yerTutucu, bosHata ("Bir ad yaz."), bosOlabilir, tamam(yazi) })
  // tamam yalnız boş olmayan (kırpılmış) yazıyla çağrılır; bosOlabilir: true ise boş yazıyla da.
  function sor(o) {
    var enFazla = o.enFazla || 30;
    // Etiket başlığı tekrar etmez: varsayılan "Ad" (soru ad değilse o.etiket)
    var a = alan({ deger: o.deger || "", enFazla: enFazla, yerTutucu: o.yerTutucu, etiket: o.etiket || T("a.parcalar.ad") });
    var perde;
    var onayla = function () {
      var v = a.girdi.value.trim();
      if (!v && !o.bosOlabilir) { a.hataGoster(o.bosHata || T("a.parcalar.birAdYaz")); a.girdi.focus(); return; }
      perde.kapat(); o.tamam(v.slice(0, enFazla));
    };
    // Enter'ın varsayılan işi engellenir: pencere kapanınca odak açan düğmeye döner ve aynı Enter onu yeniden basardı (Z3-30)
    a.girdi.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); onayla(); } });
    perde = pencere({ baslik: o.baslik, sinif: "ad-kutu", icerik: [o.ipucu ? el("p", { metin: o.ipucu }) : null, a],
      dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }, { yazi: T("a.baslat.tamam"), tur: "ana", kapatma: false, tikla: onayla }], odak: a.girdi });
    a.girdi.select();
    return perde;
  }

  // ---- Resim düzenleme penceresi (kırp, yakınlaştır, sürükleyip konumla; O12) ----
  // Parca.resimDuzenle({ dosya: File | kaynak: adres, baslik ("Resmi ayarla"), oran: en/boy sayısı | null (resmin kendi oranı),
  //   oranlar: [[oran|null, "Kare"], …] (verilirse 2–4 seçenek, oran seçilebilir), enFazla: çıktının uzun kenarı px (256),
  //   tur: "image/png" (saydamlık kalır) | "image/jpeg", kalite (jpeg, .85), enBuyukMB (20), tamam(veriAdresi, { en, boy, oran }),
  //   hareketliSinir (bayt; verilirse bu boydan küçük GIF/WebP/APNG için "Hareketli kalsın": kırpmadan olduğu gibi), vazgec(), acilinca(perde) })
  // Çerçeve = çıktı. Fare: sürükle, tekerlek imlecin olduğu yere yakınlaştırır. Dokunma: tek parmak sürükler, iki parmak yakınlaştırır.
  // Klavye (çerçeve odaktayken): oklar kaydırır (Shift ile çok), + / − yakınlaştırır, 0 doldurur. Resim çerçeveden küçülebilir ("Sığdır";
  // boş kalan yer saydam). Çıktı büyütülmez: küçük resim küçük kalır. Hareketli GIF'in tek karesi alınır.
  function resimDuzenle(o) {
    var enFazla = o.enFazla || 256, tur = o.tur || "image/png", mb = o.enBuyukMB || 20;
    if (o.dosya) {
      if (!/^image\//.test(o.dosya.type || "")) { bildirim(T("a.parcalar.sadeceResimDosyasiSecilebilir")); return; }
      if (o.dosya.size > mb * 1048576) { bildirim(T("a.parcalar.resimEnFazla", { mb: mb })); return; }
    }
    var adres = o.dosya ? URL.createObjectURL(o.dosya) : o.kaynak;
    if (!adres) return;
    function birak() { if (o.dosya) URL.revokeObjectURL(adres); }
    // Büyük fotoğrafın açılması sürebilir: seçildiği dosya düğmesinde, pencere açılana kadar dönen işaret (Parca.mesgul)
    var bekleyen = secilenDosyaDugmesi(); // KB bölünmesinden beri yüklemedeki değeri (hep boş) okunuyordu: işaret hiç çıkmıyordu
    if (bekleyen) mesgul(bekleyen, true);
    function bekleBitti() { if (bekleyen) { mesgul(bekleyen, false); bekleyen = null; } }
    var im = new Image();
    im.onerror = function () { bekleBitti(); birak(); bildirim(T("a.panel.resimOkunamadi")); };
    im.onload = function () {
      bekleBitti();
      var gw = im.naturalWidth, gh = im.naturalHeight;
      if (!gw || !gh) { birak(); bildirim(T("a.panel.resimOkunamadi")); return; }
      var oran = o.oran || gw / gh;
      // Küçük hareketli resim (GIF/WebP/APNG) kırpılmadan olduğu gibi de alınabilir: tuvale çizilince hareket kaybolur
      var hareketli = !!(o.dosya && o.hareketliSinir && /^image\/(gif|webp|apng)$/.test(o.dosya.type) && o.dosya.size <= o.hareketliSinir);
      function hareketliBitir() {
        var r = new FileReader();
        r.onload = function () { perde.kapat(); birak(); window.removeEventListener("resize", olc); o.tamam(String(r.result), { en: gw, boy: gh, oran: gw / gh, hareketli: true }); };
        r.onerror = function () { bildirim(T("a.panel.resimOkunamadi")); };
        r.readAsDataURL(o.dosya);
      }
      var W = 1, H = 1, s = 1, x = 0, y = 0, sMin = 1, sMax = 1, kapla = 1;
      var resim = el("img", { alt: "", draggable: "false", src: adres }); resim.style.width = gw + "px"; resim.style.height = gh + "px";
      var sahne = el("div", { sinif: "p-resim-sahne", tabindex: "0", role: "group", "aria-label": T("a.parcalar.resminYeri") }, [resim]);
      var kap = el("div", { sinif: "p-resim-kap" }, [sahne]);
      var dilim = 100;
      var oranV = function (d) { return Math.log(d / sMin) / Math.log(sMax / sMin) * dilim; };
      var vOran = function (v) { return sMin * Math.pow(sMax / sMin, v / dilim); };
      var kay = kaydirici({ etiket: T("a.parcalar.yakinlastir"), min: 0, max: dilim, adim: 0.5, deger: 0,
        yazi: function (v) { return Math.round(vOran(v) / kapla * 100) + " %"; }, degisince: function (v) { yakinlas(vOran(v)); } });
      var cikti = kay.querySelector("output");
      var yakinSira = el("div", { sinif: "satir p-resim-yakin" }, [
        dugme({ yazi: T("a.parcalar.uzaklastir"), simge: "uzaklastir", sadeceSimge: true, tur: "kucuk", tikla: function () { yakinlas(s / 1.25); } }), kay,
        dugme({ yazi: T("a.parcalar.yakinlastir"), simge: "yakinlastir", sadeceSimge: true, tur: "kucuk", tikla: function () { yakinlas(s * 1.25); } })]);
      var hizli = el("div", { sinif: "satir p-resim-hizli" }, [
        dugme({ yazi: T("a.parcalar.sigdir"), tur: "kucuk", tikla: function () { s = sMin; x = (W - gw * s) / 2; y = (H - gh * s) / 2; ciz(); } }),
        dugme({ yazi: T("a.parcalar.doldur"), tur: "kucuk", tikla: doldur }),
        hareketli ? dugme({ yazi: T("a.parcalar.hareketliKalsin"), simge: "oynat", tur: "kucuk", tikla: hareketliBitir }) : null]);
      var oranSecim = o.oranlar && o.oranlar.length > 1 ? secim({ etiket: T("a.ayarMenusu.oran"), deger: String(o.oran || ""),
        secenekler: o.oranlar.map(function (r) { return [String(r[0] || ""), r[1]]; }),
        degisince: function (v) { oran = +v || gw / gh; olc(); doldur(); } }) : null;

      function sinirla() {
        s = Math.max(sMin, Math.min(sMax, s));
        var rw = gw * s, rh = gh * s;
        x = rw >= W ? Math.min(0, Math.max(W - rw, x)) : Math.max(0, Math.min(W - rw, x));
        y = rh >= H ? Math.min(0, Math.max(H - rh, y)) : Math.max(0, Math.min(H - rh, y));
      }
      function ciz() {
        sinirla();
        resim.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
        kay.girdi.value = String(oranV(s)); cikti.textContent = Math.round(s / kapla * 100) + " %";
      }
      function yakinlas(yeni, px, py) {
        if (px == null) { px = W / 2; py = H / 2; }
        var ix = (px - x) / s, iy = (py - y) / s;
        s = Math.max(sMin, Math.min(sMax, yeni)); x = px - ix * s; y = py - iy * s; ciz();
      }
      function doldur() { s = kapla; x = (W - gw * s) / 2; y = (H - gh * s) / 2; ciz(); }
      // Çerçeve ölçüsü: pencerenin genişliği ve ekran yüksekliğine sığan en büyük kutu (oran korunur)
      function olc() {
        var eskiW = W, merkezX = (W / 2 - x) / s, merkezY = (H / 2 - y) / s;
        var enGenis = Math.max(120, kap.clientWidth), enYuksek = Math.max(120, Math.min(window.innerHeight * 0.5, 460));
        W = Math.min(enGenis, enYuksek * oran); H = W / oran;
        if (H > enYuksek) { H = enYuksek; W = H * oran; }
        sahne.style.width = W + "px"; sahne.style.height = H + "px";
        var once = s / kapla;
        kapla = Math.max(W / gw, H / gh); sMin = Math.min(W / gw, H / gh); sMax = Math.max(kapla * 8, sMin * 2);
        if (eskiW > 1) { s = kapla * once; x = W / 2 - merkezX * s; y = H / 2 - merkezY * s; ciz(); }
      }

      // Fare ve dokunma: parmak sayısı değişince başlangıç yeniden alınır (atlama olmasın)
      var parmak = new Map(), onceki = null;
      function durum() {
        var l = Array.from(parmak.values());
        if (l.length >= 2) return { mx: (l[0].x + l[1].x) / 2, my: (l[0].y + l[1].y) / 2, d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) };
        return l.length ? { mx: l[0].x, my: l[0].y, d: 0 } : null;
      }
      sahne.addEventListener("pointerdown", function (e) {
        if (e.button > 0) return;
        try { sahne.setPointerCapture(e.pointerId); } catch (x2) {}
        parmak.set(e.pointerId, { x: e.clientX, y: e.clientY }); onceki = durum(); sahne.classList.add("tutuluyor"); e.preventDefault();
      });
      sahne.addEventListener("pointermove", function (e) {
        if (!parmak.has(e.pointerId)) return;
        parmak.set(e.pointerId, { x: e.clientX, y: e.clientY });
        var d = durum(); if (!d || !onceki) return;
        if (d.d && onceki.d) {
          var r = sahne.getBoundingClientRect(), ix = (onceki.mx - r.left - x) / s, iy = (onceki.my - r.top - y) / s;
          s = Math.max(sMin, Math.min(sMax, s * d.d / onceki.d)); x = d.mx - r.left - ix * s; y = d.my - r.top - iy * s;
        } else { x += d.mx - onceki.mx; y += d.my - onceki.my; }
        onceki = d; ciz();
      });
      function parmakKalkti(e) { parmak.delete(e.pointerId); onceki = durum(); if (!parmak.size) sahne.classList.remove("tutuluyor"); }
      sahne.addEventListener("pointerup", parmakKalkti);
      sahne.addEventListener("pointercancel", parmakKalkti);
      sahne.addEventListener("wheel", function (e) {
        e.preventDefault();
        var r = sahne.getBoundingClientRect(), dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
        yakinlas(s * Math.exp(-dy * 0.0015), e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });
      sahne.addEventListener("keydown", function (e) {
        var a = e.shiftKey ? 40 : 8, k = e.key;
        if (k === "ArrowLeft") x += a; else if (k === "ArrowRight") x -= a; else if (k === "ArrowUp") y += a; else if (k === "ArrowDown") y -= a;
        else if (k === "+" || k === "=") return e.preventDefault(), yakinlas(s * 1.15);
        else if (k === "-" || k === "_") return e.preventDefault(), yakinlas(s / 1.15);
        else if (k === "0") return e.preventDefault(), doldur();
        else return;
        e.preventDefault(); ciz();
      });

      function bitir() {
        var cw = W / s, ch = H / s, k = Math.min(1, enFazla / Math.max(cw, ch));
        var ow = Math.max(1, Math.round(cw * k)), oh = Math.max(1, Math.round(ch * k)), c = document.createElement("canvas");
        c.width = ow; c.height = oh;
        var g = c.getContext("2d"), o2 = ow / W; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
        g.drawImage(im, x * o2, y * o2, gw * s * o2, gh * s * o2);
        var veri; try { veri = c.toDataURL(tur, o.kalite || 0.85); } catch (x3) { veri = null; }
        perde.kapat(); birak(); window.removeEventListener("resize", olc);
        if (!veri) return bildirim(T("a.panel.buResimKullanilamadi"));
        o.tamam(veri, { en: ow, boy: oh, oran: oran });
      }
      var perde = pencere({ baslik: o.baslik || T("a.dugmePaneli.resmiAyarla"), sinif: "p-resim-kutu", disariKapat: false, odak: sahne,
        icerik: [oranSecim, kap, yakinSira, hizli],
        kapaninca: function () { birak(); window.removeEventListener("resize", olc); if (o.vazgec) o.vazgec(); },
        dugmeler: [{ yazi: T("a.ayarMenusu.vazgec"), tikla: function () { birak(); window.removeEventListener("resize", olc); if (o.vazgec) o.vazgec(); } },
          { yazi: T("a.baslat.tamam"), tur: "ana", kapatma: false, tikla: bitir }] });
      window.addEventListener("resize", olc);
      olc(); doldur();
      if (o.acilinca) o.acilinca(perde);
    };
    im.src = adres;
  }

  // ---- Bildirim (toast) ----
  // Parca.bildirim(mesaj, { geriAl: işlev, dugmeYazi ("Geri al"), sure (ms; geri alsız 1800, geri allı 4000), yerinde })
  // Ekranda tek bildirim olur (#toast); yenisi eskisinin yerine geçer. Telefonda üstteki sekme şeridinin ([role=tablist] ya da data-bildirim-alti) altında durur. yerinde: true → yeni, sabit bir örnek öğe döner (vitrin).
  var bildirimZ = null;
  function bildirimKutusu() {
    var t = document.getElementById("toast");
    if (!t) { t = el("div", { sinif: "toast", id: "toast" }); document.body.appendChild(t); }
    if (!t.getAttribute("role")) { t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); }
    return t;
  }
  function bildirimDoldur(t, mesaj, o) {
    t.textContent = "";
    if (o.lale) t.appendChild(lale());
    if (o.geriAl) {
      t.appendChild(document.createTextNode(mesaj + " "));
      t.appendChild(el("button", { type: "button", sinif: "toast-dugme", metin: o.dugmeYazi || T("h.ekran.geriAl"), onclick: function () { t.classList.remove("acik", "etkin"); clearTimeout(bildirimZ); o.geriAl(); } }));
    } else t.appendChild(document.createTextNode(mesaj));
  }
  // Parca.bildirimDinle(fn): her bildirimde fn(mesaj, o) (bildirim merkezi listeye yazar; HG 2. parça). o.lale: olağan "kaydedildi".
  var bildirimDinleyiciler = [];
  function bildirimDinle(fn) { bildirimDinleyiciler.push(fn); }
  function bildirim(mesaj, o) {
    o = o || {};
    if (!o.yerinde) bildirimDinleyiciler.forEach(function (fn) { try { fn(mesaj, o); } catch (x) { /* dinleyici bildirimi bozmasın */ } });
    if (o.yerinde) { var y = el("div", { sinif: "toast acik p-yerinde" + (o.geriAl ? " etkin" : "") }); bildirimDoldur(y, mesaj, o); return y; }
    var t = bildirimKutusu();
    t.classList.remove("etkin"); bildirimDoldur(t, mesaj, o);
    // Telefonda üstten iner: ekranın üst üçte birindeki sekme şeritlerinin (role=tablist, data-bildirim-alti) altına (13.12 gece: Ayarlar şeridine biniyordu)
    var ust = 0;
    if (matchMedia("(max-width: 760px)").matches) [].forEach.call(document.querySelectorAll("[role=tablist], [data-bildirim-alti]"), function (e) {
      var r = e.getBoundingClientRect(); if (r.height && r.top < innerHeight / 3 && r.bottom > ust) ust = r.bottom;
    });
    t.style.setProperty("--bildirim-ust", ust ? ust + "px" : "");
    t.classList.add("acik"); if (o.geriAl) t.classList.add("etkin");
    clearTimeout(bildirimZ);
    bildirimZ = setTimeout(function () { t.classList.remove("acik", "etkin"); }, o.sure || (o.geriAl ? 4000 : 1800));
    return t;
  }
  // ---- Açılır menü (sağ tık / "…" menüsü) ----
  // Parca.menu({ ogeler: [{ yazi, simge, tehlike, secili (açık olan sayfanın satırı), tikla } | null], yer: öğe | { left, right, top }
  //   (menü sağına, sığmazsa soluna açılır), cubuk: yerin durduğu çubuk (varsa menü çubuğun dışında açılır), baslik (en üstte ad),
  //   etiket, kapaninca })  → div.dz-menu (m.kapat()).
  // Aynı anda tek menü açık kalır (yenisi eskisini kapatır). Seçince, dışarı basınca (yere basış hariç: onu yeri bağlayan yönetir),
  // Esc'te ya da pencere boyu değişince kapanır; dinleyiciler her kapanışta kalkar. Oklar/Home/End ile gezilir.
  var acikMenu = null;
  // Yüzeyin bağlandığı öğeye uzaklığı: motorun aralık jetonu (--a2; açılan her yüzeyde aynı: menü, isim etiketi, bildirim penceresi).
  function yuzeyAraligi() { return Parca.jetonPx("--a2"); }
  // Menüyü öğenin yanına koyar: sağına, sığmazsa soluna, ikisine de sığmazsa altına (sığmazsa üstüne); öğenin üstüne binmez
  function menuYerlestir(m, r, c) {
    var a = yuzeyAraligi(), mw = m.offsetWidth, mh = m.offsetHeight, sag = Math.max(r.right, c.right), x, y;
    if (sag + a + mw <= innerWidth - a) { x = sag + a; y = r.top; }
    else if (r.left - a - mw >= a) { x = r.left - a - mw; y = r.top; }
    else {
      x = Math.max(a, Math.min(r.left, innerWidth - mw - a));
      y = r.bottom + a + mh <= innerHeight - a ? r.bottom + a : Math.max(a, r.top - a - mh);
      m.style.left = x + "px"; m.style.top = y + "px"; return;
    }
    if (y + mh > innerHeight - a) y = Math.max(a, innerHeight - mh - a);
    m.style.left = x + "px"; m.style.top = y + "px";
  }
  function menu(o) {
    if (acikMenu) acikMenu.kapat();
    var m = el("div", { sinif: "dz-menu", role: "menu", "aria-label": o.etiket || o.baslik || null }), acik = true, cikar = null;
    var dugmeler = [];
    if (o.baslik) m.appendChild(el("b", { sinif: "p-menu-baslik", "aria-hidden": "true", metin: o.baslik }));
    function kapat() {
      if (!acik) return; acik = false; acikMenu = null;
      m.remove(); document.removeEventListener("pointerdown", disari, true); window.removeEventListener("resize", kapat);
      if (cikar) cikar();
      if (o.kapaninca) o.kapaninca();
    }
    function disari(e) { if (!m.contains(e.target) && !(o.yer && o.yer.contains && o.yer.contains(e.target))) kapat(); }
    (o.ogeler || []).forEach(function (x) {
      if (!x) return;
      var b = el("button", { type: "button", role: "menuitem", sinif: (x.tehlike ? "tehlike" : "") + (x.secili ? " secili" : ""), tabindex: "-1", "aria-current": x.secili ? "page" : null,
        onclick: function () { kapat(); if (x.tikla) x.tikla(); } }, // parca-istisna: menü satırı
        [x.simge ? simgeYap(x.simge) : null, x.yazi]);
      dugmeler.push(b); m.appendChild(b);
    });
    m.addEventListener("keydown", function (e) {
      var i = dugmeler.indexOf(document.activeElement);
      var j = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? dugmeler.length - 1 : null;
      if (j == null) { if (e.key === "Tab") { e.preventDefault(); kapat(); } return; }
      e.preventDefault(); dugmeler[(j + dugmeler.length) % dugmeler.length].focus();
    });
    document.body.appendChild(m);
    var r = o.yer && o.yer.getBoundingClientRect ? o.yer.getBoundingClientRect() : (o.yer || { left: 0, right: 0, top: 0 });
    r = { left: r.left || 0, right: r.right != null ? r.right : r.left || 0, top: r.top || 0, bottom: r.bottom != null ? r.bottom : r.top || 0 };
    menuYerlestir(m, r, o.cubuk && o.cubuk.getBoundingClientRect ? o.cubuk.getBoundingClientRect() : r);
    // Menüyü açan basış kapatmasın: dinleyici bir sonraki turda eklenir
    setTimeout(function () { if (acik) document.addEventListener("pointerdown", disari, true); }, 0);
    window.addEventListener("resize", kapat);
    cikar = katmanKaydet(m, kapat);
    m.kapat = kapat; m.yer = o.yer; acikMenu = m;
    var ilk = dugmeler.filter(function (b) { return b.classList.contains("secili"); })[0] || dugmeler[0];
    if (ilk) { ilk.tabIndex = 0; ilk.focus(); }
    return m;
  }
  // ---- Yan menünün başlıkları ve altlarında açılan maddeleri (karar 15.12; 1.37.0) ----
  // Parca.menuGruplari({ gruplar: [{ id, ad, kisa, simge, ver: function () → [{ kimlik, ad, kisa, simge, tikla }] }] })  → div.p-menu-gruplar
  //   Başlığa basınca maddelerinin simgeleri hemen altında, bandın içinde açılır; aynı başlığa basınca kapanır, başkası açılınca önceki
  //   kapanır (sayfa değişmez). Ad sadece açık sayfanın simgesinin altında yazar; grubu kapalıysa seçili görünüş ve ad başlıktadır.
  //   Açık grup başlığıyla birlikte tek kutudur (.acik); açık sayfa içindeyse başlığın simgesi tema renginde, solunda kısa çizgi (.burada).
  //   Öbürlerinin adı isim etiketinde (aria-label). Ok tuşları, Home ve End görünen simgeler arasında gezer.
  //   kap.guncelle({ grup, alt } | null): açık sayfanın yeri; yer değiştiyse o grup açılır, maddeler değiştiyse (ver) yeniden dizilir.
  //   kap.ac(id | null): grubu açar, öbürünü kapatır. Kap sığmazsa kendi içinde kayar (bandın başı ve sonu yerinde kalır).
  function menuGruplari(o) {
    var kap = el("div", { sinif: "p-menu-gruplar" }), acikId = null, yer = null, yerYazi = "";
    function dugmeYap(x, ek) {
      return el("button", Object.assign({ type: "button", "aria-label": x.ad }, ek), [simge(x.simge), el("span", { sinif: "p-menu-ad", metin: x.kisa || x.ad })]); // parca-istisna: yan bant düğmesi
    }
    var gruplar = (o.gruplar || []).map(function (g) {
      var alt = el("div", { sinif: "p-menu-alt", id: "p-menu-alt-" + g.id, role: "group", "aria-label": g.ad, hidden: true });
      var b = dugmeYap(g, { sinif: "menu-baslik", "data-baslik": g.id, "aria-expanded": "false", "aria-controls": alt.id, onclick: function () { ac(acikId === g.id ? null : g.id); } });
      var kok = el("div", { sinif: "p-menu-grup", "data-id": g.id }, [b, alt]);
      kap.appendChild(kok);
      return { id: g.id, kok: kok, ver: g.ver, b: b, alt: alt, dizili: "" };
    });
    function isaretle(b, secili) { b.classList.toggle("secili", secili); b.setAttribute("aria-current", secili ? "page" : "false"); if (secili) sigdir(b.querySelector(".p-menu-ad")); }
    // Ad banda sözcük sözcük iner; tek sözcüğü bile sığmıyorsa bir boy küçük yazılır (.dar), o da sığmazsa sözcük bölünür (CSS): taşmaz
    function sigdir(y) {
      y.classList.remove("dar"); y.classList.add("olc");
      var tasti = y.scrollWidth > y.clientWidth;
      y.classList.remove("olc"); y.classList.toggle("dar", tasti);
    }
    function diz(g) {
      var l = g.ver(), yazi = l.map(function (x) { return x.kimlik; }).join("|");
      if (yazi === g.dizili) return;
      g.dizili = yazi; g.alt.textContent = "";
      l.forEach(function (x) { g.alt.appendChild(dugmeYap(x, { "data-alt": x.kimlik, onclick: function () { x.tikla(); } })); });
    }
    function ciz() {
      gruplar.forEach(function (g) {
        var acik = g.id === acikId, burada = !!yer && yer.grup === g.id, altta = false;
        g.alt.hidden = !acik; g.kok.classList.toggle("acik", acik); g.b.setAttribute("aria-expanded", String(acik));
        Array.prototype.forEach.call(g.alt.children, function (b) { var s = burada && b.dataset.alt === yer.alt; if (s) altta = true; isaretle(b, s); });
        isaretle(g.b, burada && !(acik && altta)); g.b.classList.toggle("burada", acik && altta);
      });
    }
    function ac(id) {
      acikId = id; ciz();
      var g = gruplar.filter(function (x) { return x.id === id; })[0]; if (!g) return;
      g.alt.scrollIntoView({ block: "nearest" }); g.b.scrollIntoView({ block: "nearest" });
      var s = g.alt.querySelector(".secili"); if (s) s.scrollIntoView({ block: "nearest" });
    }
    kap.ac = ac;
    kap.guncelle = function (y) {
      gruplar.forEach(diz);
      var yazi = y ? y.grup + "/" + y.alt : "", yeni = yazi !== yerYazi;
      yer = y; yerYazi = yazi;
      if (y && yeni) ac(y.grup); else ciz();
    };
    kap.addEventListener("keydown", function (e) {
      var l = Array.prototype.filter.call(kap.querySelectorAll("button"), function (b) { return b.getClientRects().length; }), i = l.indexOf(document.activeElement);
      var j = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? l.length - 1 : null;
      if (i < 0 || j == null) return;
      e.preventDefault(); l[(j + l.length) % l.length].focus();
    });
    return kap;
  }

  // ---- Bildirim zili ve listesi (HG 2. parça; TASARIM.md 7d; js/bildirimler.js) ----
  // Parca.zil({ etiket, tikla })  → button.p-zil (zil simgesi + sayı rozeti). z.sayi(n, hata): n > 0 iken rozet; hata varsa rozet tehlike renginde.
  function zil(o) {
    var rozet = el("span", { sinif: "p-zil-rozet", hidden: true, "aria-hidden": "true" });
    var b = el("button", { type: "button", sinif: "p-zil", "aria-label": o.etiket, title: o.etiket }, [simge("zil"), rozet]); // parca-istisna: zil menü öğesi gibi durur
    b.addEventListener("click", function () { if (o.tikla) o.tikla(b); });
    b.sayi = function (n, hata) {
      rozet.hidden = !n; rozet.textContent = n > 99 ? "99+" : String(n || "");
      rozet.classList.toggle("hata", !!hata);
      b.setAttribute("aria-label", n ? o.etiket + " · " + n : o.etiket);
    };
    return b;
  }
  // Parca.bildirimListesi({ baslik, ogeler: [{ tur: "hata"|"uyari"|"bilgi", metin, zaman: Date, yeni, sayi (tekrar; 1'den büyükse "n kez") }], bos, dugmeler: [{ yazi, simge, tikla }],
  //   Aynı yer (zil) için açıkken yeniden çağrılırsa kapatır ve null döner (zil aç/kapa düğmesi; 13.12 gece). Açılınca arkada hiçbir şey kaymaz: odak preventScroll.
  //   yer: öğe (zil; liste onun yanında, alta hizalı), cubuk: zilin durduğu çubuk (varsa liste çubuğun dışında --a2 aralıkla, altı çubuğun altıyla hizalı; 13.12 gece), kapaninca })  → div.p-bildirim-liste (l.kapat()). Dışarı basınca ve Esc'te kapanır.
  var acikBildirimListesi = null;
  function bildirimListesi(o) {
    if (acikBildirimListesi) { var ayniYer = o.yer && acikBildirimListesi.yer === o.yer; acikBildirimListesi.kapat(); if (ayniYer) return null; }
    var SIMGE = { hata: "uyari", uyari: "uyari", bilgi: "tamam" };
    var ul = el("ul", { sinif: "p-bildirim-ogeler" });
    (o.ogeler || []).forEach(function (x) {
      ul.appendChild(el("li", { sinif: "p-bildirim-oge " + (x.tur || "bilgi") + (x.yeni ? " yeni" : "") }, [simge(SIMGE[x.tur] || "tamam"),
        el("span", { sinif: "p-bildirim-metin" }, [x.metin, x.sayi > 1 ? el("small", { sinif: "p-bildirim-sayi", metin: T("a.bildirim.tekrar", { sayi: x.sayi }) }) : null]),
        el("time", { metin: x.zaman ? x.zaman.toTimeString().slice(0, 5) : "" })]));
    });
    if (!(o.ogeler || []).length) ul.appendChild(el("li", { sinif: "p-bildirim-bos" }, [bos({ simge: "zil", baslik: o.bos || "" })]));
    var alt = el("div", { sinif: "p-bildirim-alt" }, (o.dugmeler || []).map(function (d) {
      return dugme({ yazi: d.yazi, simge: d.simge, tur: "kucuk", tikla: function () { kapat(); if (d.tikla) d.tikla(); } });
    }));
    var l = el("div", { sinif: "p-bildirim-liste", role: "dialog", "aria-label": o.baslik }, [el("b", { sinif: "p-bildirim-baslik", metin: o.baslik }), ul, alt]);
    var acik = true, cikar = null;
    function kapat() {
      if (!acik) return; acik = false; acikBildirimListesi = null;
      l.remove(); document.removeEventListener("pointerdown", disari, true); window.removeEventListener("resize", kapat);
      if (cikar) cikar();
      if (o.kapaninca) o.kapaninca();
    }
    function disari(e) { if (!l.contains(e.target) && !(o.yer && o.yer.contains && o.yer.contains(e.target))) kapat(); }
    document.body.appendChild(l);
    var r = o.yer && o.yer.getBoundingClientRect ? o.yer.getBoundingClientRect() : { left: 0, right: 0, bottom: innerHeight };
    var c = o.cubuk && o.cubuk.getBoundingClientRect ? o.cubuk.getBoundingClientRect() : r;
    var aralik = Parca.jetonPx("--a2"), lw = l.offsetWidth, lh = l.offsetHeight;
    var yanda = c.right + aralik + lw + aralik <= innerWidth; // dar pencerede yana sığmaz: zilin üstünde açılır (zil örtülmez, ikinci basış kapatır)
    yerlestir(l, { sol: Math.min(c.right + aralik, innerWidth - lw - aralik), ust: Math.max(aralik, (yanda ? Math.min(c.bottom, innerHeight) : r.top - aralik) - lh) });
    setTimeout(function () { if (acik) document.addEventListener("pointerdown", disari, true); }, 0);
    window.addEventListener("resize", kapat);
    cikar = katmanKaydet(l, kapat);
    l.kapat = kapat; l.yer = o.yer || null; acikBildirimListesi = l;
    var ilk = l.querySelector("button"); if (ilk) ilk.focus({ preventScroll: true });
    return l;
  }

  // ---- Yan panel (bilgisayarda sağdan, telefonda alttan; düzenleme pencereleri) ----
  // Parca.yanPanel({ baslik, icerik: [öğe], kapat: işlev (Kapat düğmesi ve dışarı tıklama), kap: öğe (varsayılan body), escKapat })
  // pencereler.js panelAc bunu kullanır. Döner: panel öğesi (perde ile birlikte kap'a eklenir).
  // Kaydetmeden kapanma sorusu (Z3-27): Kaydet düğmesi altta duran (değişikliği Kaydet'le yazan) panelde kullanıcı bir alana yazdıysa
  // ya da bir seçimi değiştirdiyse X, Esc ve dışarı tıklama önce sorar: [Kaydet ve çık] [Kaydetmeden çık] [Vazgeç]. Kaydet'in kendisi
  // paneli kapatır (soru çıkmaz). Anında kaydeden paneller (Kaydet düğmesi yok) sormaz. o.kirliSor: false → hiç sorma.
  function yanPanel(o) {
    var kap = o.kap || document.body, cikar = null, p, kirli = false;
    var kapat = function () { if (cikar) { cikar(); cikar = null; } if (o.kapat) o.kapat(); };
    var kaydetD = function () { var a = p.querySelector(".panel-alt .dugme.ana"); return a && !a.disabled ? a : null; };
    var kullaniciKapat = function () {
      var kd = (kirli || bekleyenVar()) && o.kirliSor !== false && kaydetD();
      if (!kd) return kapat();
      // Soru penceresi perdesiyle paneli örter: açıkken ikinci kez sorulamaz; Esc önce soruyu kapatır (Vazgeç)
      onay({ baslik: T("a.parcalar.kaydedilmemisDegisiklik"), mesaj: T("a.parcalar.kaydedilmemisMesaj"), tehlikeli: false,
        evet: T("a.parcalar.kaydetVeCik"), evetIslev: function () { kd.click(); },
        ucuncu: { yazi: T("a.parcalar.kaydetmedenCik"), islev: kapat } });
    };
    var perde = el("div", { sinif: "perde" });
    perde.addEventListener("click", function (e) { if (disaridan(e, perde)) kullaniciKapat(); });
    p = el("div", { sinif: "panel", role: "dialog", "aria-modal": "true", "aria-label": o.baslik }, [
      el("h3", {}, [o.baslik, dugme({ yazi: T("a.ayarMenusu.kapat"), simge: "kapat", sadeceSimge: true, tur: "duz", tikla: kullaniciKapat })])]);
    // Ekleme kutusuna yazmak tek başına değişiklik değil (eklenince sayılır); kutuda bekleyen yazı kapatırken ayrıca sorulur
    var kirlet = function (e) { if (e.target && e.target.type !== "search" && !(e.target.closest && e.target.closest(".ekle-sira"))) kirli = true; };
    var bekleyenVar = function () { return [].some.call(p.querySelectorAll(".ekle-sira input"), function (g) { return !!g.value.trim(); }); };
    p.addEventListener("input", kirlet, true); p.addEventListener("change", kirlet, true);
    p.addEventListener("p-degisti", function () { kirli = true; });
    // Kaydet'e basılınca ekleme kutularında bekleyen yazı önce eklenir; eklenemezse (sınır dolu…) kayıt durur, hata kutunun altında
    p.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".panel-alt .dugme.ana")) return;
      var l = p.querySelectorAll(".ekle-sira");
      for (var i = 0; i < l.length; i++) if (l[i].bekleyeniEkle && !l[i].bekleyeniEkle()) { e.stopPropagation(); e.preventDefault(); l[i].alan.girdi.focus(); return; }
    }, true);
    ekle(p, o.icerik);
    // Panelin son öğesi ana düğme (ya da ana düğmeli düğme sırası) ise panelin altına yapışır: uzun formda kaydetmek için en alta inilmez
    var son = p.lastElementChild;
    var anaMi = function (x) { return x && x.classList.contains("dugme") && x.classList.contains("ana"); };
    if (son && son.tagName !== "H3" && (anaMi(son) || (son.classList.contains("satir") && [].every.call(son.children, function (c) { return c.classList.contains("dugme"); }) && [].some.call(son.children, anaMi)))) {
      p.appendChild(el("div", { sinif: "panel-alt" }, [son]));
    }
    kap.appendChild(perde); kap.appendChild(p);
    // Odak panelin içine (Kapat düğmesine) girer: klavyeyle gezen arkadaki sayfada kalmasın. Giriş alanına değil: telefonda klavye açılmasın
    var kapatD = p.querySelector("h3 > .dugme"); if (kapatD) { try { kapatD.focus({ preventScroll: true }); } catch (x) {} }
    // Panel dışarıdan (ör. #katman temizlenerek) kaldırılırsa yığından da çıksın: Esc açıkken kayıt tutulur
    cikar = katmanKaydet(p, o.escKapat ? kullaniciKapat : null, true);
    var gozcu = new MutationObserver(function () { if (!document.contains(p)) { gozcu.disconnect(); if (cikar) { cikar(); cikar = null; } } });
    gozcu.observe(kap, { childList: true });
    return p;
  }

  Object.assign(Parca, { pencere: pencere, onay: onay, bilgi: bilgi, sor: sor, resimDuzenle: resimDuzenle, bildirim: bildirim, yanPanel: yanPanel, menu: menu, menuGruplari: menuGruplari, zil: zil, bildirimListesi: bildirimListesi, bildirimDinle: bildirimDinle });
  Object.assign(ic, { bildirim: bildirim, bilgi: bilgi, pencere: pencere });
})();
