// Türkmorfizm · parcalar-duzen.js · Düzenleme parçaları: adım dizici, üstüne gelince önizleme, düzen önizlemesi, sayfa geçidi, sanal cihaz ve yerleşimi.
// Yükleme sırası: parcalar.js → parcalar-durum.js → parcalar-girdi.js → parcalar-pencere.js → parcalar-panel.js → parcalar-duzen.js →
// parcalar-bilgisayar.js (BENIOKU.md "Başka programa takmak"). Ortak yardımcılar çekirdeğin iç kapısından (Parca._ic).
"use strict";
(function () {
  if (typeof Parca === "undefined") return;
  var ic = Parca._ic, T = ic.T, alan = ic.alan, bildirim = ic.bildirim, bilgi = ic.bilgi, bos = ic.bos, ekle = ic.ekle, satir = ic.satir;

  // ---- Sürükle-bırak adım dizici (makro düzenleyici; TASARIM.md 7d) ----
  // Parca.adimDizici({ gruplar: [{ ad, ogeler: [{ id, ad, simge }] }], ogeler: [öğe], yeni(id) → öğe, kopya(öğe) → öğe,
  //   yaz(öğe) → { yazi, simge, eksik }, ayar(öğe, yenile) → öğe | null, degisince([öğe]), enFazla, doluYazi, bosYazi, etiket })
  //   → div.p-dizici · .ogeler() şu anki sıra · .sec(i)
  // Solda kaynak kutular (gruplu), sağda sıra. Fareyle: soldan sağa sürükle = ekle, sağda sürükle = sıra; kaynağa tıklama seçilinin
  // arkasına (yoksa sona) ekler. Kutuya tıklama ayarını kutunun içinde açar. Klavye: kutuda ↑/↓ taşır, Enter/Boşluk açar, Delete siler.
  // Öğeler çağıranın nesneleridir (ayar onları yerinde değiştirir); parça sadece sırayı tutar.
  function adimDizici(o) {
    var ogeler = (o.ogeler || []).slice(), secili = -1, enFazla = o.enFazla || 0;
    var kok = el("div", { sinif: "p-dizici" });
    var palet = el("div", { sinif: "p-dizici-palet", role: "group", "aria-label": T("a.parcalar.eklenecekler") });
    var sira = el("ol", { sinif: "p-dizici-sira", "aria-label": o.etiket || T("a.parcalar.sira") });
    var isaret = el("li", { sinif: "p-dizici-isaret", "aria-hidden": "true" });
    var tikYut = false; // sürükleme bitince arkasından gelen tıklama ekleme/seçme sayılmasın (sonraki basışta sıfırlanır)
    function bildir() { if (o.degisince) o.degisince(ogeler.slice()); kok.dispatchEvent(new CustomEvent("p-degisti", { bubbles: true })); } // p-degisti: pencere/panel "kaydedilmemiş" sayar
    function dolu() { return enFazla && ogeler.length >= enFazla; }
    function ekle(id, yer) {
      if (dolu()) { bildirim(o.doluYazi || T("a.parcalar.siraDolu")); return; }
      var x = o.yeni(id); if (!x) return;
      if (yer == null || yer < 0 || yer > ogeler.length) yer = ogeler.length;
      ogeler.splice(yer, 0, x); secili = o.ayar ? yer : -1; // yeni kutunun ayarı hemen açılır (ayarı yoksa ciz kapatır)
      ciz(yer); bildir();
    }
    function tasi(i, yer) { // yer: 0..n arası araya girme yeri
      var hedef = yer > i ? yer - 1 : yer;
      if (hedef === i || hedef < 0 || hedef >= ogeler.length) return;
      var x = ogeler.splice(i, 1)[0]; ogeler.splice(hedef, 0, x);
      if (secili === i) secili = hedef;
      else if (secili >= 0) { if (i < secili && hedef >= secili) secili--; else if (i > secili && hedef <= secili) secili++; }
      ciz(hedef); bildir();
    }
    function sil(i) {
      var x = ogeler.splice(i, 1)[0];
      if (secili === i) secili = -1; else if (secili > i) secili--;
      ciz(Math.min(i, ogeler.length - 1)); bildir();
      bildirim(T("a.parcalar.silindi"), { geriAl: function () { if (dolu()) return; ogeler.splice(Math.min(i, ogeler.length), 0, x); ciz(i); bildir(); } });
    }
    function kopyala(i) {
      if (dolu()) { bildirim(o.doluYazi || T("a.parcalar.siraDolu")); return; }
      ogeler.splice(i + 1, 0, o.kopya(ogeler[i]));
      if (secili > i) secili++;
      ciz(i + 1); bildir();
    }
    function sec(i) { secili = secili === i ? -1 : i; ciz(i); }
    function basYaz(bas, x) {
      var y = o.yaz(x) || {};
      bas.querySelector(".p-dizici-on").textContent = ""; bas.querySelector(".p-dizici-on").appendChild(simge(y.simge || "izgara"));
      bas.querySelector(".p-dizici-yazi").textContent = y.yazi || "";
      var li = bas.parentNode; li.classList.toggle("eksik", !!y.eksik);
      if (y.eksik) li.title = y.eksik; else li.removeAttribute("title");
    }
    function ciz(odak) {
      sira.textContent = "";
      kok.classList.toggle("dolu", !!dolu());
      if (!ogeler.length) sira.appendChild(el("li", { sinif: "p-dizici-bos" }, [bos({ simge: "arti", baslik: o.bosYazi || T("a.kutuphane.bos") })]));
      ogeler.forEach(function (x, i) {
        var bas = el("div", { sinif: "p-dizici-bas" }, [
          el("span", { sinif: "p-dizici-no", metin: String(i + 1) }), el("span", { sinif: "p-dizici-on" }), el("span", { sinif: "p-dizici-yazi" }),
          el("span", { sinif: "p-dizici-islem" }, [
            // Yukarı/aşağı: dokunmatik ekranda (sürüklemek yerine sayfa kayar); bilgisayarda CSS gizler
            el("button", { type: "button", sinif: "dugme duz p-dizici-tasi", "aria-label": T("a.parcalar.yukariTasi"), disabled: i === 0, onclick: function (e) { e.stopPropagation(); tasi(i, i - 1); } }, [simge("yukari")]),
            el("button", { type: "button", sinif: "dugme duz p-dizici-tasi", "aria-label": T("a.parcalar.asagiTasi"), disabled: i === ogeler.length - 1, onclick: function (e) { e.stopPropagation(); tasi(i, i + 2); } }, [simge("asagi")]),
            el("button", { type: "button", sinif: "dugme duz", "aria-label": T("a.dugmePaneli.kopyala"), title: T("a.dugmePaneli.kopyala"), onclick: function (e) { e.stopPropagation(); kopyala(i); } }, [simge("kopyala")]),
            el("button", { type: "button", sinif: "dugme duz", "aria-label": T("a.ayarPanelleri.sil"), title: T("a.ayarPanelleri.sil"), onclick: function (e) { e.stopPropagation(); sil(i); } }, [simge("cop")])])]);
        var li = el("li", { sinif: "p-dizici-kutu" + (i === secili ? " secili" : ""), tabindex: "0", "data-i": String(i), "aria-expanded": i === secili ? "true" : "false" }, [bas]);
        sira.appendChild(li); basYaz(bas, x);
        bas.addEventListener("click", function () { if (tikYut) { tikYut = false; return; } sec(i); });
        li.addEventListener("keydown", function (e) {
          if (e.target !== li) return;
          if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); tasi(i, i - 1); }
          else if (e.key === "ArrowDown" && i < ogeler.length - 1) { e.preventDefault(); tasi(i, i + 2); }
          else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sec(i); }
          else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); sil(i); }
        });
        suruklenir(bas, { i: i, yazi: function () { return bas.querySelector(".p-dizici-yazi").textContent; }, simgeAd: (o.yaz(x) || {}).simge });
        if (i === secili && o.ayar) {
          var a = o.ayar(x, function () { basYaz(bas, x); bildir(); });
          if (a) li.appendChild(el("div", { sinif: "p-dizici-ayar" }, [a])); else { li.classList.remove("secili"); secili = -1; }
        }
      });
      if (odak != null && sira.children[odak] && sira.children[odak].classList.contains("p-dizici-kutu")) sira.children[odak].focus({ preventScroll: false });
    }
    // ---- Fareyle sürükleme (pointer olayları; 5 px'ten az kayma tıklamadır) ----
    var s = null;
    function yerBul(y) {
      var kutular = sira.querySelectorAll(".p-dizici-kutu"), yer = 0;
      for (var k = 0; k < kutular.length; k++) {
        var r = kutular[k].querySelector(".p-dizici-bas").getBoundingClientRect();
        if (y > r.top + r.height / 2) yer = k + 1;
      }
      return yer;
    }
    function isaretKoy(yer) {
      var kutular = sira.querySelectorAll(".p-dizici-kutu");
      if (yer == null) { if (isaret.parentNode) isaret.remove(); return; }
      sira.insertBefore(isaret, kutular[yer] || null);
    }
    function suruklenir(tut, bilgi) {
      tut.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || e.target.closest(".p-dizici-islem")) return;
        tikYut = false;
        s = { bilgi: bilgi, x0: e.clientX, y0: e.clientY, tut: tut, basladi: false, id: e.pointerId };
        try { tut.setPointerCapture(e.pointerId); } catch (z) {}
      });
      tut.addEventListener("pointermove", function (e) {
        if (!s || s.tut !== tut) return;
        if (!s.basladi) {
          if (Math.abs(e.clientX - s.x0) + Math.abs(e.clientY - s.y0) < 5) return;
          if (bilgi.kaynak && dolu()) { s = null; bildirim(o.doluYazi || T("a.parcalar.siraDolu")); return; }
          s.basladi = true;
          s.hayalet = el("div", { sinif: "p-dizici-hayalet", "aria-hidden": "true" }, [simge(bilgi.simgeAd || "izgara"), el("span", { metin: bilgi.yazi() })]);
          document.body.appendChild(s.hayalet);
          document.body.classList.add("p-dizici-suruklemede");
          (tut.closest(".p-dizici-kutu") || tut).classList.add("suruklenen");
        }
        s.hayalet.style.transform = "translate(" + (e.clientX + 12) + "px," + (e.clientY + 8) + "px)";
        var r = sira.getBoundingClientRect();
        s.icinde = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20;
        if (s.icinde) {
          if (e.clientY < r.top + 32) sira.scrollTop -= 12; else if (e.clientY > r.bottom - 32) sira.scrollTop += 12;
          s.yer = yerBul(e.clientY); isaretKoy(s.yer);
        } else isaretKoy(null);
      });
      var bitir = function (iptal) {
        if (!s || s.tut !== tut) return;
        var b = s; s = null;
        if (!b.basladi) return;
        tikYut = true;
        b.hayalet.remove(); isaretKoy(null);
        document.body.classList.remove("p-dizici-suruklemede");
        var k = tut.closest(".p-dizici-kutu") || tut; k.classList.remove("suruklenen");
        if (iptal || !b.icinde) return;
        if (bilgi.kaynak) ekle(bilgi.kaynak, b.yer); else tasi(bilgi.i, b.yer);
      };
      tut.addEventListener("pointerup", function () { bitir(false); });
      tut.addEventListener("pointercancel", function () { bitir(true); });
      tut.addEventListener("lostpointercapture", function () { bitir(true); });
      tut.addEventListener("keydown", function (e) { if (e.key === "Escape" && s && s.basladi) { e.stopPropagation(); bitir(true); } });
    }
    (o.gruplar || []).forEach(function (g) {
      palet.appendChild(el("div", { sinif: "p-dizici-grup", metin: g.ad }));
      g.ogeler.forEach(function (x) {
        var b = el("button", { type: "button", sinif: "p-dizici-kaynak" }, [simge(x.simge || "izgara"), el("span", { metin: x.ad })]);
        b.addEventListener("click", function () {
          if (tikYut) { tikYut = false; return; }
          ekle(x.id, secili >= 0 ? secili + 1 : ogeler.length);
        });
        suruklenir(b, { kaynak: x.id, yazi: function () { return x.ad; }, simgeAd: x.simge });
        palet.appendChild(b);
      });
    });
    kok.appendChild(palet); kok.appendChild(sira);
    ciz();
    kok.ogeler = function () { return ogeler.slice(); };
    kok.sec = function (i) { secili = i; ciz(i); };
    return kok;
  }

  // ---- Üstüne gelince önizleme (OG; karar 10.12: "arkadan ayrılsın, önden bakarken") ----
  // Parca.uzerindeOnizleme(satir, uret)  uret(): { adres, en, boy } (bir sayfanın küçük canlı görüntüsü; en × boy sayfanın kendi ölçüsü)
  //   | { oge } (hazır öğe, ör. Parca.duzenOnizleme) | null (görüntüsü olmayan öğe: önizleme çıkmaz).
  // Fare satırın üstüne gelince ya da klavyeyle satıra odaklanınca kısa bir beklemeden (--sure-3) sonra önizleme en önde, satırın
  // yanında belirir; arkasındaki bütün ekran (pencere dahil) hafifçe bulanıklaşır (--derinlik-bulanik); satır net ve seçili kalır.
  // Bulanıklık ve önizleme katmanları fare olayı almaz (satır fareyi kaybetmez, titreme olmaz). Satırdan çıkınca hepsi kalkar.
  // Aynı anda tek önizleme; sayfa sadece gösterilirken yüklenir. Hareketi azalt: bulanıklık ve geçiş yok (parcalar.css).
  var acikOnizleme = null;
  function uzerindeOnizleme(satir, uret) {
    var zaman = null;
    function bekleme() { var v = getComputedStyle(document.documentElement).getPropertyValue("--sure-3").trim(); return /ms$/.test(v) ? parseFloat(v) : (parseFloat(v) || 0) * 1000; }
    function ac() { clearTimeout(zaman); zaman = setTimeout(goster, bekleme()); }
    function kapat() { clearTimeout(zaman); if (acikOnizleme && acikOnizleme.satir === satir) acikOnizleme.kapat(); }
    satir.addEventListener("mouseenter", ac); satir.addEventListener("mouseleave", kapat);
    satir.addEventListener("focusin", ac); satir.addEventListener("focusout", function (e) { if (!satir.contains(e.relatedTarget)) kapat(); });
    function goster() {
      if (!satir.isConnected) return;
      if (acikOnizleme) acikOnizleme.kapat();
      var o = uret && uret(); if (!o || (!o.adres && !o.oge)) return;
      var kutu = el("div", { sinif: "p-onizle-kutu", "aria-hidden": "true" });
      // Arka: satır bir penceredeyse pencerenin perdesi arkadaki sayfayı bulanıklaştırır, pencerenin içindeki katman da pencereyi
      // (satır o katmanın üstünde net kalır); pencere dışındaysa tek katman bütün ekranı
      var kap = satir.closest(".p-pencere"), dis = satir.closest(".onay-perde");
      var perde = dis ? null : el("div", { sinif: "p-onizle-perde", "aria-hidden": "true" });
      if (perde) document.body.appendChild(perde);
      var ic = kap ? el("div", { sinif: "p-onizle-perde ic", "aria-hidden": "true" }) : null;
      if (ic) kap.appendChild(ic);
      satir.classList.add("p-onizle-satir");
      if (o.adres) {
        var cer = el("iframe", { src: o.adres, width: o.en || 1920, height: o.boy || 1080, tabindex: "-1", title: "" });
        kutu.appendChild(cer);
      } else kutu.appendChild(o.oge);
      document.body.appendChild(kutu);
      // Yer: pencerenin sağında yer varsa sağında, yoksa solunda (satırın hizasında); yan tarafta yer yoksa (dar ekran) satırın altında,
      // o da sığmazsa üstünde; satır hiç örtülmez, ekrandan taşmaz
      var r = satir.getBoundingClientRect(), p = (kap || satir).getBoundingClientRect(), k = kutu.getBoundingClientRect();
      var bos = parseFloat(getComputedStyle(kutu).marginLeft) || 0, x, y;
      var kenar = function (v, en, sinir) { return Math.min(Math.max(0, v), Math.max(0, sinir - en)); };
      if (p.right + bos + k.width <= innerWidth || p.left - bos - k.width >= 0) {
        x = p.right + bos + k.width <= innerWidth ? p.right + bos : p.left - bos - k.width;
        y = kenar(r.top + r.height / 2 - k.height / 2, k.height, innerHeight);
      } else {
        x = kenar(r.left + r.width / 2 - k.width / 2, k.width, innerWidth);
        y = r.bottom + bos + k.height <= innerHeight ? r.bottom + bos : kenar(r.top - bos - k.height, k.height, innerHeight);
      }
      yerlestir(kutu, { sol: x, ust: y });
      if (cer) yerlestir(cer, { kaydir: "scale(" + (kutu.clientWidth / (o.en || 1920)) + ")" });
      requestAnimationFrame(function () { kutu.classList.add("acik"); if (perde) perde.classList.add("acik"); if (ic) ic.classList.add("acik"); if (dis) dis.classList.add("p-onizle-arka"); });
      acikOnizleme = { satir: satir, kapat: function () {
        kutu.remove(); if (perde) perde.remove(); if (ic) ic.remove(); if (dis) dis.classList.remove("p-onizle-arka"); satir.classList.remove("p-onizle-satir");
        if (acikOnizleme && acikOnizleme.satir === satir) acikOnizleme = null;
      } };
    }
    return satir;
  }

  // ---- Düzen önizlemesi (sahne şablonu, kamera konumu): tuvalin küçük şeması ----
  // Parca.duzenOnizleme({ kutular: [{ x, y, w, h (tuvalin oranı 0–1), ad, tur: "kamera" | "ekran" | "ust" | "bant", vurgu }], oran: 16 / 9,
  //   ad, secili, tikla, etiket })  → tikla varsa button.p-duzen (aria-pressed), yoksa div.p-duzen
  // Kutuların rengi tasarım dilinden (kullanıcı içeriği değil); "ust" çerçeve/logo, "bant" alttaki şerit. Ad varsa altta yazar.
  function duzenOnizleme(o) {
    var tuval = el("span", { sinif: "p-duzen-tuval" });
    tuval.style.aspectRatio = String(o.oran || 16 / 9);
    (o.kutular || []).forEach(function (k, i) {
      var b = el("i", { sinif: (k.tur || "kamera") + (k.vurgu ? " vurgu" : "") }, k.ad ? [el("span", { metin: k.ad })] : []);
      b.style.left = (k.x * 100) + "%"; b.style.top = (k.y * 100) + "%"; b.style.width = (k.w * 100) + "%"; b.style.height = (k.h * 100) + "%";
      b.style.zIndex = String(i + 1);
      tuval.appendChild(b);
    });
    var cocuk = [tuval]; if (o.ad) cocuk.push(el("span", { sinif: "p-duzen-ad", metin: o.ad }));
    if (!o.tikla) return el("div", { sinif: "p-duzen" + (o.secili ? " secili" : "") }, cocuk);
    return el("button", { type: "button", sinif: "p-duzen" + (o.secili ? " secili" : ""), "aria-pressed": o.secili ? "true" : "false",
      "aria-label": o.etiket || o.ad || null, onclick: o.tikla }, cocuk);
  }

  // ---- Sayfa geçidi: içerik (telefon çizimi gibi) + altında sayfa noktaları ----
  // Parca.sayfaGecidi({ icerik: öğe, sayfalar: [{ id, ad, renk }], secili: id, sec(id), etiket })  → div.p-gecit
  // Sağa/sola sürükleyince (fare ya da dokunma), ←/→ tuşlarıyla ve noktalara tıklayınca sayfa değişir; sınırda dönmez.
  // Nokta rengi sayfanın rengi (kullanıcı verisi); seçili nokta halkalı. `sec` içeriği yeniden çizebilir; kap yeniden kurulacaksa
  // odağı çağıran taşır. Tek sayfa varsa nokta ve geçiş yoktur (sadece içerik).
  function sayfaGecidi(o) {
    var s = o.sayfalar || [], ad = o.etiket || T("a.parcalar.sayfalar");
    var alan = el("div", { sinif: "p-gecit-alan" }, [o.icerik]);
    if (s.length < 2) return el("div", { sinif: "p-gecit" }, [alan]);
    var i = Math.max(0, s.map(function (x) { return x.id; }).indexOf(o.secili));
    var git = function (j) { if (j >= 0 && j < s.length && j !== i) o.sec(s[j].id); };
    alan.tabIndex = 0; alan.setAttribute("role", "group"); alan.setAttribute("aria-label", ad + ": " + s[i].ad + " (" + (i + 1) + "/" + s.length + ")");
    alan.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); git(i + (e.key === "ArrowRight" ? 1 : -1));
    });
    var x0 = null, y0 = 0;
    alan.addEventListener("pointerdown", function (e) { if (e.button) return; x0 = e.clientX; y0 = e.clientY; });
    alan.addEventListener("pointerup", function (e) {
      if (x0 == null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) git(i + (dx < 0 ? 1 : -1));
    });
    alan.addEventListener("pointercancel", function () { x0 = null; });
    alan.addEventListener("dragstart", function (e) { e.preventDefault(); });
    var noktalar = el("div", { sinif: "p-gecit-noktalar", role: "group", "aria-label": ad }, s.map(function (x, j) {
      var b = el("button", { type: "button", sinif: "p-gecit-nokta" + (j === i ? " secili" : ""), "aria-label": x.ad, title: x.ad, "aria-current": j === i ? "true" : "false", onclick: function () { git(j); } }, [el("i")]);
      if (x.renk) b.style.setProperty("--renk", x.renk);
      return b;
    }));
    return el("div", { sinif: "p-gecit" }, [alan, noktalar]);
  }

  // ---- Sanal cihaz: gerçek cihaz gibi kasa (TASARIM.md 7c; kuralları sanal-cihaz.css) ----
  // Parca.sanalCihaz({ icerik: öğe, s: ölçek, tur: "telefon"|"tablet"|"fold", yatay, kose: px (gerçek cihazda), kamera: "orta"|"sol"|
  //   "centik"|"yok", gezinme: "uc"|"cizgi"|"yok", ust: durum çubuğu yüksekliği px (yoksa 26) })  → div.cihaz-kasa (kose yoksa --kose-cihaz)
  // İnce kasa, ekran köşesi, durum çubuğu (saat + simgeler), kamera, gezinme alanı. İçerik (Düzenleyici'nin düğme alanı ya da
  // "Cihazı dene"deki canlı telefon arayüzü) aynen kalır; durum çubuğu ve gezinme alanı HER ZAMAN onun dışında durur.
  function sanalCihaz(o) {
    var s = o.s || 1, yatay = !!o.yatay, kam = o.kamera || "yok", gez = o.gezinme || "yok";
    var kasa = el("div", { sinif: "cihaz-kasa" + (o.tur === "tablet" ? " tablet" : "") + (yatay ? " yatay" : ""), yer: { "--s": s.toFixed(3), "--k": o.kose != null ? Math.round(o.kose * s) + "px" : null } });
    var ekran = el("div", { sinif: "cihaz-ekran" }), px = function (v) { return Math.max(1, Math.round(v * s)) + "px"; };
    var ustH = o.ust > 0 ? o.ust : 26, gezH = gez === "uc" ? 44 : 16, kamera = null;
    var gezinme = gez === "yok" ? null : el("div", { sinif: "cihaz-gezinme " + gez, yer: yatay ? { en: px(gezH) } : { boy: px(gezH) } },
      gez === "uc" ? [el("i"), el("i"), el("i")] : []);
    if (kam !== "yok") kamera = el("span", { sinif: "cihaz-kamera kamera-" + kam });
    if (yatay) {
      ekran.appendChild(el("div", { sinif: "cihaz-serit yan", yer: { en: px(26) } }));
      ekran.appendChild(o.icerik);
      if (gezinme) ekran.appendChild(gezinme);
      if (kamera) yerlestir(kamera, { sol: px(13), ust: "50%", en: kam === "centik" ? px(26) : null });
    } else {
      ekran.appendChild(el("div", { sinif: "cihaz-serit" + (kam === "sol" ? " kamera-solda" : ""), yer: { boy: px(ustH) } },
        [el("span", { metin: "12:30" }), el("span", { sinif: "cihaz-simgeler" }, [el("i"), el("i"), el("i")])]));
      ekran.appendChild(o.icerik);
      if (gezinme) ekran.appendChild(gezinme);
      if (kamera) yerlestir(kamera, { ust: px(ustH / 2), boy: kam === "centik" ? px(ustH) : null });
    }
    if (kamera) ekran.appendChild(kamera);
    kasa.appendChild(ekran);
    return kasa;
  }

  // ---- Sanal cihaz yerleşimi (TASARIM.md 7c "Yerleşim kuralı"; Z-17, Z-6, Z-2) ----
  // Parca.sanalCihazYerlesim({ en, boy, cihazlar: [{ g, y, tur, yatay, ust, gezinme }] })  → { s, yanYana, enDar }
  // Bir alana konacak sanal cihazların (sanalCihaz seçenekleriyle aynı; g × y gerçek ekran px) ortak çizim ölçeği. Tek kural:
  // (a) yan yana sığdıkları sürece alan daraldıkça sürekli küçülürler (basamak yok); (b) ekranın kısa kenarı --sanal-cihaz-en-dar'a
  // inince artık küçülmezler, alt alta geçerler; (c) alt altayken de sığmıyorsa en-dar'da kalırlar (alan kayar); (d) en çok
  // --sanal-cihaz-tavan (gerçek boy). Ölçüler boyut motorundan (jetonlar okunur); aynı en/boy hep aynı sonucu verir (gidip gelmez).
  // Parca.jetonPx("--ad" | "calc(…)") → px: boyut motorundaki bir jetonun (ya da jetonlu ifadenin) bu ekrandaki değeri
  function jetonPx(ad) {
    var o = document.body.appendChild(el("div", { sinif: "p-olcu-sondasi", yer: { en: /^--/.test(ad) ? "var(" + ad + ")" : ad } }));
    var w = o.getBoundingClientRect().width; o.remove(); return w;
  }
  function sanalCihazYerlesim(o) {
    var kok = getComputedStyle(document.documentElement), tavan = parseFloat(kok.getPropertyValue("--sanal-cihaz-tavan")) || 1;
    var enDar = jetonPx("--sanal-cihaz-en-dar"), ara = jetonPx("--sanal-cihaz-ara"), l = o.cihazlar || [];
    // Kasa: ekran (ölçekli) + durum çubuğu / gezinme (ölçekli) + kasa kenarı (ölçeksiz, sanal-cihaz.css padding)
    var olc = l.map(function (c) {
      var pay = 2 * jetonPx(c.tur === "tablet" ? "--a3" : "--a15"), ust = c.ust > 0 ? c.ust : 26, gez = c.gezinme === "uc" ? 44 : c.gezinme === "yok" ? 0 : 16;
      return { g: c.g + (c.yatay ? 26 + gez : 0), y: c.y + (c.yatay ? 0 : ust + gez), pay: pay, kisa: Math.min(c.g, c.y) };
    });
    if (!olc.length) return { s: tavan, yanYana: true, enDar: enDar };
    var enKisa = Math.min.apply(null, olc.map(function (c) { return c.kisa; })), taban = Math.min(tavan, enDar / enKisa);
    var boyS = Math.min.apply(null, olc.map(function (c) { return (o.boy - c.pay) / c.y; }));
    var topG = olc.reduce(function (t, c) { return t + c.g; }, 0), topPay = olc.reduce(function (t, c) { return t + c.pay; }, 0) + ara * (olc.length - 1);
    // Düzen kararı sadece genişlikten: yan yana genişliğe göre sığılan ölçek, cihazın zaten çizileceği boydan (yükseklik sınırı ya da
    // en-dar) küçük değilse yan yana. Yükseklik sadece boyu sınırlar: alçak pencerede alt alta geçmek yer açmaz (Z-17 2. tur:
    // eskiden yükseklik en-dar'ın altına indirince alt alta geçiyordu, geniş ama alçak pencerede telefonlar alt alta kalıyordu).
    // Ölçek yükseklik yüzünden en-dar'ın altına inmez (alçak pencerede alan kayar); genişliğe sığmıyorsa genişlik kazanır: kasa
    // yandaki sütunun altına girmez (Z3-41, yatay telefon dar orta sütunda).
    var yanG = (o.en - topPay) / topG;
    if (olc.length < 2 || yanG >= taban) return { s: Math.min(yanG, Math.max(taban, Math.min(tavan, yanG, boyS))), yanYana: true, enDar: enDar };
    var altG = Math.min.apply(null, olc.map(function (c) { return (o.en - c.pay) / c.g; }));
    return { s: Math.min(altG, Math.max(taban, Math.min(tavan, altG, boyS))), yanYana: false, enDar: enDar };
  }
  // Parca.yerDegisimiYumusat(eski: [DOMRect], yeni: [öğe])  → yeniden çizilen öğeler eski yer ve boyundan yenisine kısa bir geçişle
  // gelir (FLIP; --sure-3, --egri-cik). "Hareketi azalt"ta geçiş yok.
  function yerDegisimiYumusat(eski, yeni) {
    if (!eski || !eski.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var kok = getComputedStyle(document.documentElement), sure = kok.getPropertyValue("--sure-3").trim(), egri = kok.getPropertyValue("--egri-cik").trim();
    yeni.forEach(function (e, i) {
      var a = eski[i], b = e && e.getBoundingClientRect();
      if (!a || !b || !b.width || !b.height) return;
      var dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
      e.animate([{ transformOrigin: "0 0", transform: "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")" }, { transformOrigin: "0 0", transform: "none" }],
        { duration: parseFloat(sure) * (/ms$/.test(sure) ? 1 : 1000) || 220, easing: egri || "ease-out" });
    });
  }

  // ---- Sütunlar (1.20.0, 13.12): çekmeceler sütun sütun ----
  // Parca.sutunlar(kap) → kap (.p-sutunlar). Kap bir ızgaradır; sütun sayısını kendi grid-template-columns'u verir (ör. repeat(auto-fill,
  // minmax(…))). Her görünen öğe sırayla bir sütuna bağlanır (i % sütun) ve kendi boyu kadar yer kaplar: bir çekmece açılıp kapanınca
  // sadece kendi sütunundakiler kayar, öbür sütunla arada boşluk kalmaz. Öğe sütun değiştirmez (sütun sayısı sadece genişlikle değişir; sayılan sadece ızgaranın kendi sütunları).
  // Sayfa yapısı değişmez (öğeler yerinde kalır; sadece ızgara yerleri). Ölçüm bir sonraki kareye ertelenir (ResizeObserver döngüsü olmasın).
  var sutunBekleyen = [], sutunKare = 0;
  function sutunDuzenle(kap) {
    if (!kap.clientWidth) return; // gizli: görününce gözcü yeniden çağırır
    // Önceki bağlar önce kalkar: ızgara daralınca eski "sütun 2" örtük, dar bir sütun açar ve sütun sayısına o da sayılırdı (kart dar
    // sütunda kalır, başlığı taşar)
    [].forEach.call(kap.children, function (c) { c.style.gridColumn = ""; });
    var cs = getComputedStyle(kap), n = cs.gridTemplateColumns === "none" ? 1 : cs.gridTemplateColumns.trim().split(/\s+/).length;
    var bosluk = parseFloat(cs.columnGap) || 0, birim = parseFloat(cs.gridAutoRows) || 1, i = 0;
    [].forEach.call(kap.children, function (c) {
      if (getComputedStyle(c).display === "none") return;
      c.style.gridColumn = String(i % n + 1);
      c.style.gridRowEnd = "span " + Math.max(1, Math.ceil((c.getBoundingClientRect().height + bosluk) / birim));
      i++;
    });
  }
  var sutunGozcu = window.ResizeObserver ? new ResizeObserver(function (l) {
    l.forEach(function (g) { var k = g.target.classList.contains("p-sutunlar") ? g.target : g.target.parentNode; if (k && sutunBekleyen.indexOf(k) < 0) sutunBekleyen.push(k); });
    if (!sutunKare) sutunKare = requestAnimationFrame(function () { sutunKare = 0; var b = sutunBekleyen; sutunBekleyen = []; b.forEach(sutunDuzenle); });
  }) : null;
  var sutunAgac = window.MutationObserver ? new MutationObserver(function (l) {
    l.forEach(function (m) { [].forEach.call(m.addedNodes, function (c) { if (c.nodeType === 1 && sutunGozcu) sutunGozcu.observe(c); }); sutunDuzenle(m.target); });
  }) : null;
  function sutunlar(kap) {
    if (!kap || kap.classList.contains("p-sutunlar")) return kap;
    kap.classList.add("p-sutunlar");
    if (sutunGozcu) { sutunGozcu.observe(kap); [].forEach.call(kap.children, function (c) { sutunGozcu.observe(c); }); }
    if (sutunAgac) sutunAgac.observe(kap, { childList: true });
    sutunDuzenle(kap);
    return kap;
  }

  Object.assign(Parca, { jetonPx: jetonPx, sutunlar: sutunlar, sanalCihazYerlesim: sanalCihazYerlesim, yerDegisimiYumusat: yerDegisimiYumusat, uzerindeOnizleme: uzerindeOnizleme, adimDizici: adimDizici, duzenOnizleme: duzenOnizleme, sayfaGecidi: sayfaGecidi, sanalCihaz: sanalCihaz });
})();
