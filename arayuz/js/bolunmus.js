// =====================================================================
// Bölünmüş düğme (5b): bir düğme karesi 2 / 4 / 6 ayrı küçük düğmeye bölünür. Her parça kendi yazısı, simgesi/resmi,
// rengi ve görevi olan küçük bir düğmedir (d.parcalar = [{ id, yazi, simge, resim, renk, yaziGizli, gorev }]).
// Parça sıradan düğme gibi calistir() ile çalışır; iş yine sunucudaki sabit listeden ve aynı denetimden geçer.
// Tanım ortak ayarda (V) durur: bilgisayar ve Sahip cihaz yazar, sunucu biçimi denetler (komutlar.js parcalarGecerli),
// kilitli cihazda parçalar ayrı düğme sayılır (yonetici.js izinliDugmeler). Görünüş: Parca.bolunmusDugme (TASARIM.md 7d).
// =====================================================================
var BOLUNMUS_SAYILAR = [2, 4, 6];
// Parça olamayan görevler (sunucuda da aynı liste: komutlar.js PARCA_YASAK_GOREV): içi dolu düğmeler, göstergeler,
// basılı tutmayı isteyen yayın ve kesme işareti
var PARCA_YASAK = ["yayin", "kesIsareti", "sayac", "tekerlek", "kaydirici", "dokunmatik", "topuz", "yayinDurumu", "bilgisayarDurumu",
  "saat", "sayacGosterge", "medya", "gorevCubugu", "gorevListesi"];
var PARCA_ARA = 4; // parçalar arası + kenar boşluğu (px; parcalar.css .p-bolunmus --a1)

function bolunmusMu(d) { return !!(d && Array.isArray(d.parcalar) && d.parcalar.length); }
function parcaGorevUygun(tur) { return !!GOREVLER[tur] && PARCA_YASAK.indexOf(tur) < 0; }

// Düğmenin px boyutunda n parça için en iyi yerleşim (en küçük kenarı en büyük olan); { sutun, satir, kenar }
function bolunmusDuzen(n, bw, bh) {
  var aday = { 2: [[2, 1], [1, 2]], 4: [[2, 2], [4, 1], [1, 4]], 6: [[3, 2], [2, 3], [6, 1], [1, 6]] }[n] || [[2, 1]], en = null;
  aday.forEach(function (a) {
    var cw = (bw - PARCA_ARA * (a[0] + 1)) / a[0], ch = (bh - PARCA_ARA * (a[1] + 1)) / a[1], k = Math.min(cw, ch);
    if (!en || k > en.kenar) en = { sutun: a[0], satir: a[1], kenar: k };
  });
  return en;
}
// Bu boyuttaki düğme kaç parçaya bölünebilir: her parça en az 44 px (dokunma hedefi, Yonga Grid §5).
// Kare boyutu bu cihazın karesi; bilgisayarda büyük ekrana göre bölünüp telefonda sığmasın diye en fazla 110 px sayılır.
function bolunmusIzinli(w, h) {
  var kare = Math.min(typeof sonKare === "number" && sonKare > 0 ? sonKare : 88, 110);
  var bw = kare * w + 10 * (w - 1), bh = kare * h + 10 * (h - 1);
  return BOLUNMUS_SAYILAR.filter(function (n) { return bolunmusDuzen(n, bw, bh).kenar >= 44; });
}

function yeniParca(kaynak, i) {
  var k = kaynak || {}, tur = (k.gorev || {}).tur;
  return { id: yeniId(), yazi: k.yazi || T("a.bolunmus.dugmeNo", { no: i + 1 }), simge: k.simge || "yildiz", resim: "", renk: k.renk || RENKLER[i % RENKLER.length],
    gorev: parcaGorevUygun(tur) ? JSON.parse(JSON.stringify(k.gorev)) : { tur: "makro", hedef: "" } };
}
// Kopyalanan düğmenin parçalarına yeni kimlik (iki düğme aynı parça kimliğini taşımasın)
function parcaKimlikleriYenile(d) { if (bolunmusMu(d)) d.parcalar.forEach(function (p) { p.id = yeniId(); }); return d; }

// Paneldeki görünüş: bw/bh düğmenin px boyutu; islevsiz: sırala modu ya da Düzenleyici önizlemesi
function bolunmusParcasi(d, bw, bh, islevsiz) {
  var dz = bolunmusDuzen(d.parcalar.length, bw, bh);
  return Parca.bolunmusDugme({
    sutun: dz.sutun, satir: dz.satir, islevsiz: islevsiz,
    parcalar: d.parcalar.map(function (p) { return { id: p.id, yazi: p.yazi, simge: p.simge, resim: p.resim, renk: p.renk, koyu: !p.resim && parlakMi(p.renk), yaziGizli: p.yaziGizli }; }),
    dokun: function (x, b) {
      if (typeof sonKaydirma === "number" && Date.now() - sonKaydirma < 400) return;
      var p = d.parcalar.filter(function (y) { return y.id === x.id; })[0]; if (!p) return;
      titret(); b.classList.remove("basildi"); void b.offsetWidth; b.classList.add("basildi");
      calistir(p);
    }
  });
}

// Düğme düzenleme penceresindeki "Böl" kartı (dugme-paneli.js): kaç parça + parçaların listesi (dokununca parçanın kendi penceresi)
function bolunmusKarti(d, guncelle) {
  var izin = bolunmusIzinli(d.w || 1, d.h || 1), simdiki = bolunmusMu(d) ? d.parcalar.length : 0;
  if (simdiki && izin.indexOf(simdiki) < 0) izin = izin.concat([simdiki]).sort();
  var sec = [[0, T("a.bolunmus.yok")]].concat(izin.map(function (n) { return [n, String(n)]; }));
  var liste = el("div", { sinif: "bolunmus-liste" });
  function listeCiz() {
    liste.textContent = "";
    if (!bolunmusMu(d)) return;
    d.parcalar.forEach(function (p, i) {
      liste.appendChild(Parca.dugme({ yazi: (i + 1) + ". " + (p.yazi || ""), simge: p.simge || "yildiz", tikla: function () { dugmePaneli(p, false, d); } }));
    });
  }
  function uygula(n) {
    var eski = bolunmusMu(d) ? d.parcalar : [];
    if (!n) {
      if (!eski.length) return;
      return onayIste(T("a.bolunmus.bolmeyiKaldir"), T("a.bolunmus.parcaSilinsin", { sayi: eski.length }), T("a.ayarMenusu.kaldir"), function () {
        // Düğme ilk parçanın görevini alır (bölünmüşken kendi görevi "bolunmus": hiçbir iş yapmaz)
        var ilk = eski[0];
        d.gorev = ilk && ilk.gorev ? JSON.parse(JSON.stringify(ilk.gorev)) : { tur: "makro", hedef: "" };
        delete d.parcalar; guncelle(); dugmePaneli(d);
      }, false, function () { dugmePaneli(d); });
    }
    var yeni = eski.slice(0, n);
    while (yeni.length < n) yeni.push(yeniParca(yeni.length ? null : d, yeni.length));
    var giden = eski.slice(n);
    d.parcalar = yeni; d.gorev = { tur: "bolunmus" }; d.basiliTut = false; d.gecikme = 0;
    guncelle(); if (!eski.length) return dugmePaneli(d);
    listeCiz();
    if (giden.length) toast(T("a.bolunmus.parcaKaldirildi", { sayi: giden.length }));
  }
  if (!izin.length && !simdiki) return el("div", { sinif: "kart" }, [el("h2", { metin: T("a.bolunmus.bol") }), el("p", { sinif: "bilgi", metin: T("a.bolunmus.bolmekIcinDugmeyiBuyut") })]);
  var s = Parca.secim({ secenekler: sec, deger: simdiki, etiket: T("a.bolunmus.kacParca"), degisince: uygula });
  listeCiz();
  return el("div", { sinif: "kart" }, [el("h2", { metin: T("a.bolunmus.bol") }), s, liste]);
}
