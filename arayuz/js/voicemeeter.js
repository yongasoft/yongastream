// yongastream · voicemeeter.js · Mikser bölümündeki Voicemeeter kartları (4b; sunucu/voicemeeter.js)
"use strict";
// Voicemeeter kurulu değilse sunucu { kurulu: false } yollar: bu kartlar hiç görünmez. Kanal listesi, adları, ses düzeyi, sessiz ve
// A/B yönlendirme sunucudan "vm" mesajıyla gelir (Voicemeeter'daki değişiklik de); bütün cihazlarda aynı. Kaydırıcı, sessiz ve
// yönlendirme "vmIslem" yollar; sunucu doğrular ve sonucu herkese yayar. Ayar dosyası: listeden seçilip yüklenir; bilgisayarda
// "Dosya ekle" (seçme penceresi) ve eklenen dosyayı listeden çıkarma. Anlatım Ayarlar → Rehber → Voicemeeter.
var VM = { kurulu: false, calisiyor: false, tur: "", yollar: [], giris: [], cikis: [], ayarlar: [] };
var VM_ARALIK = [-60, 12];
var vmSatirlar = {}, vmAnahtar = "", vmSeciliAyar = "";

function vmGonder(islem) { return !!(baglanti.gonder && baglanti.gonder({ tip: "vmIslem", islem: islem })); }
baglanti.on("kimlik", function () { if (baglanti.gonder) baglanti.gonder({ tip: "vmIste" }); });
baglanti.on("vm", function (m) {
  VM = { kurulu: !!m.kurulu, calisiyor: !!m.calisiyor, tur: m.tur || "", yollar: m.yollar || [], giris: m.giris || [], cikis: m.cikis || [], ayarlar: m.ayarlar || [] };
  if (aktifBolum === "mikser") vmCiz();
});
var vmRedZaman = 0;
baglanti.on("vmRed", function (m) {
  if (Date.now() - vmRedZaman < 3000) return;
  vmRedZaman = Date.now(); toast(m.sebep || T("a.mikser.yapilamadi"));
});

function vmKanalDurum(kanal, k) {
  var yollar = kanal === "giris" ? VM.yollar.map(function (y) { return [y, !!(k.yon && k.yon[y])]; }) : [];
  return { ad: k.ad, alt: kanal === "cikis" ? k.yol : (k.sanal ? T("a.voicemeeter.sanal") : ""), db: k.ses, sessiz: !!k.sessiz, kilitli: mikserKilitli(), yollar: yollar };
}
function vmKanalSatiri(kanal, k) {
  var d = vmKanalDurum(kanal, k);
  return Parca.sesKanali({ simge: kanal === "giris" ? (k.sanal ? "ses" : "mikrofon") : "ses", ad: d.ad, alt: d.alt, db: d.db, sessiz: d.sessiz, kilitli: d.kilitli,
    aralik: VM_ARALIK, yollar: d.yollar,
    degisince: function (db) { vmGonder({ islem: "ses", kanal: kanal, no: k.no, deger: db }); },
    sessizDegis: function (s) { titret(10); vmGonder({ islem: "sessiz", kanal: kanal, no: k.no, mod: s ? "kapat" : "ac" }); },
    yolDegis: function (yol, acik) { titret(10); vmGonder({ islem: "yon", kanal: kanal, no: k.no, yol: yol, mod: acik ? "ac" : "kapat" }); } });
}

// Voicemeeter'ın kendi kaydettiği dosyalar (…LastDoneSettings, …TodaySettings, …YesterdaySettings) anlaşılır adla görünür;
// kullanıcının kendi dosyaları adıyla kalır. Aynı ada düşen iki dosya olursa (ör. iki Voicemeeter türü) dosyanın baş kısmı eklenir.
var VM_BILINEN_AYAR = [[/^(.*?)[\s._-]*LastDoneSettings$/i, "a.voicemeeter.ayarSon"], [/^(.*?)[\s._-]*TodaySettings$/i, "a.voicemeeter.ayarBugun"], [/^(.*?)[\s._-]*YesterdaySettings$/i, "a.voicemeeter.ayarDun"]];
function vmAyarAdlari(l) {
  var adlar = l.map(function (x) {
    for (var i = 0; i < VM_BILINEN_AYAR.length; i++) {
      var e = VM_BILINEN_AYAR[i][0].exec(x.ad || "");
      if (e) return { ad: T(VM_BILINEN_AYAR[i][1]), on: e[1] };
    }
    return { ad: x.ad, on: "" };
  });
  return l.map(function (x, i) {
    var a = adlar[i];
    var ikiz = adlar.some(function (b, j) { return j !== i && b.ad === a.ad; });
    return { id: x.id, ad: ikiz && a.on ? a.ad + " (" + a.on + ")" : a.ad, secilen: x.secilen, asil: x.ad };
  });
}
// Ayar dosyaları: seçip yükle; bilgisayarda dosya ekle / eklenen dosyayı çıkar
function vmAyarKarti() {
  var icerik = [];
  var l = vmAyarAdlari(VM.ayarlar);
  if (!l.some(function (x) { return x.id === vmSeciliAyar; })) vmSeciliAyar = l.length ? l[0].id : "";
  if (l.length) {
    icerik.push(Parca.alan({ etiket: T("a.makro.ayarDosyasi"), secenekler: l.map(function (x) { return [x.id, x.ad]; }), deger: vmSeciliAyar,
      degisince: function (v) { vmSeciliAyar = v; vmCiz(true); } }));
  }
  var dugmeler = [];
  if (l.length) dugmeler.push(Parca.dugme({ yazi: T("a.ayarlar.yukle"), tur: "ana", devreDisi: mikserKilitli(), tikla: function () {
    var x = l.filter(function (y) { return y.id === vmSeciliAyar; })[0]; if (!x) return;
    Parca.onay({ baslik: T("a.voicemeeter.yuklensinMi", { ad: x.ad }), evet: T("a.ayarlar.yukle"), tehlikeli: false, evetIslev: function () {
      if (vmGonder({ islem: "ayarYukle", ayar: x.id, ayarAd: x.asil })) toast(T("a.voicemeeter.yukleniyor", { ad: x.ad }));
    } });
  } }));
  var masa = window.yongaMasaustu;
  if (mikserYerel() && masa && typeof masa.dosyaSec === "function") dugmeler.push(Parca.dugme({ yazi: T("a.voicemeeter.dosyaEkle"), simge: "dosya", ekleme: true, tikla: function () {
    masa.dosyaSec(false).then(function (y) { if (y) baglanti.gonder({ tip: "vmAyarEkle", yol: y }); }, function () { toast(T("a.makro.secmePenceresiAcilamadi")); });
  } }));
  var secili = l.filter(function (y) { return y.id === vmSeciliAyar; })[0];
  var tanim = !!(baglanti.kimlik && (baglanti.kimlik.yerel || baglanti.kimlik.tanim));
  if (secili && secili.secilen && tanim)
    dugmeler.push(Parca.dugme({ yazi: T("a.voicemeeter.listedenCikar"), simge: "cop", sadeceSimge: true, tur: "duz", tikla: function () { baglanti.gonder({ tip: "vmAyarSil", id: secili.id }); } }));
  if (!l.length && !dugmeler.length) return null;
  if (!l.length) icerik.push(Parca.bos({ simge: "klasor", baslik: T("a.voicemeeter.ayarDosyasiYok") }));
  icerik.push(el("div", { sinif: "satir" }, dugmeler));
  return Parca.kart({ baslik: T("a.voicemeeter.ayarlarBaslik", { tur: VM.tur }), sinif: "mikser-kart", icerik: icerik });
}

function vmCiz(zorla) {
  var kap = $("vmIcerik"); if (!kap) return;
  // Sunucuya bağlı olmak yeter: OBS'in bağlı olup olmaması Voicemeeter'ı etkilemez (baglantiDurum OBS'in durumudur)
  var gorunur = VM.kurulu && !!baglanti.kimlik;
  kap.hidden = !gorunur;
  if (!gorunur) { kap.textContent = ""; vmSatirlar = {}; vmAnahtar = ""; return; }
  // Kanal listesi, tür ve ayar listesi değişmediyse satırlar yeniden kurulmaz (kaydırıcı sürüklenirken bozulmasın)
  var anahtar = JSON.stringify([VM.calisiyor, VM.tur, VM.yollar, VM.giris.map(function (k) { return [k.no, k.sanal]; }), VM.cikis.length,
    VM.ayarlar, vmSeciliAyar, mikserKilitli(), mikserYerel()]);
  if (!zorla && anahtar === vmAnahtar) {
    ["giris", "cikis"].forEach(function (kanal) { VM[kanal].forEach(function (k) { var s = vmSatirlar[kanal + k.no]; if (s) s.guncelle(vmKanalDurum(kanal, k)); }); });
    return;
  }
  vmAnahtar = anahtar;
  kap.textContent = ""; vmSatirlar = {};
  if (!VM.calisiyor) { kap.appendChild(Parca.kart({ baslik: T("h.rehber.voicemeeter"), sinif: "mikser-kart", icerik: [Parca.durum({ konu: "voicemeeter", tur: "kapali", baslik: T("a.voicemeeter.voicemeeterKapali") })] })); return; }
  [["giris", T("a.voicemeeter.girisler")], ["cikis", T("a.voicemeeter.cikislar")]].forEach(function (x) {
    var satirlar = VM[x[0]].map(function (k) { var s = vmKanalSatiri(x[0], k); vmSatirlar[x[0] + k.no] = s; return s; });
    if (satirlar.length) kap.appendChild(Parca.kart({ baslik: VM.tur + " · " + x[1], sinif: "mikser-kart", icerik: satirlar }));
  });
  var ayar = vmAyarKarti(); if (ayar) kap.appendChild(ayar);
}
baglanti.on("sunucu", function (b) {
  if (!b) VM = { kurulu: false, calisiyor: false, tur: "", yollar: [], giris: [], cikis: [], ayarlar: [] };
  if (aktifBolum === "mikser") vmCiz();
});
