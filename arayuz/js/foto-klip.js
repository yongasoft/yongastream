// yongastream · foto-klip.js · Sohbet komutları (iç adı foto-klip; eski görünen adı "Foto ve klip"): bilgisayarda Yayın → Sohbet komutları, telefonda Ayarlar → Bağlantılar (iş kartı T; sunucu/foto-klip.js)
"use strict";
// Durum sunucudan "fotoKlip" mesajıyla gelir; bütün cihazlarda aynı anda değişir: bu yayında alınan foto/klip sayısı, kaplanan yer,
// OBS'te anlık tekrarın açık olup olmadığı. Sohbet komutlarının aç/kapa anahtarı ve komut adları tanım yazabilen cihazda (bilgisayar
// ya da Sahip) görünür; öbür telefonlar sadece durumu görür. Dosya yolları hiçbir zaman gelmez. Anlatım Ayarlar → Rehber → Foto ve klip.
var FK = null;

baglanti.on("kimlik", function () { if (baglanti.gonder) baglanti.gonder({ tip: "fotoKlipIste" }); });
baglanti.on("fotoKlip", function (m) {
  FK = m;
  if (ayarKartGorunur("fotoKlipIcerik")) bolumKoru("ayar", fotoKlipCiz);
});
baglanti.on("fotoKlipSonuc", function (m) { if (!m.ok && m.hata) toast(m.hata); });

function fkYazabilir() {
  return !document.body.classList.contains("uzak") || !!(baglanti.kimlik && baglanti.kimlik.tanim);
}
function fkGonder(ayar) { return !!(baglanti.gonder && baglanti.gonder({ tip: "fotoKlipAyar", ayar: ayar })); }

// Komut adları alanı: "foto, photo" → ["foto", "photo"] (baştaki ! atılır; denetim sunucuda)
function fkAdlar(yazi) { return String(yazi || "").split(/[,\s]+/).map(function (x) { return x.replace(/^!+/, ""); }).filter(Boolean).slice(0, 3); }

function fotoKlipCiz() {
  var kap = $("fotoKlipIcerik"); if (!kap) return;
  kap.innerHTML = "";
  // "Cihazı dene" bağlantısına durum gelmez (sunucu deneme mesajlarını düşürür): hep "Yükleniyor" kalmasın (Z3-37)
  if (!FK) { kap.appendChild(baglanti.kimlik && baglanti.kimlik.deneme ? el("p", { sinif: "bilgi", metin: T("sunucu.denemeCalismaz") }) : Parca.yukleniyor(2)); return; }
  var l = [];
  l.push(Parca.satir({ simge: "fotograf", ad: T("a.fotoKlip.buYayinFoto"), sag: Parca.rozet(String(FK.oturum.foto)) }));
  l.push(Parca.satir({ simge: "kamera", ad: T("a.fotoKlip.buYayinKlip"), sag: FK.klipBekliyor ? Parca.rozet(T("a.fotoKlip.kaydediliyor"), "canli", true) : Parca.rozet(String(FK.oturum.klip)) }));
  l.push(Parca.satir({ simge: "klasor", ad: T("a.fotoKlip.kaplananYer"), sag: Parca.rozet(T("a.fotoKlip.mb", { sayi: FK.toplamMb })) }));
  if (FK.obs && !FK.replay) l.push(Parca.satir({ simge: "uyari", ad: T("a.fotoKlip.replayKapali") }));
  var sohbetRozet = Parca.rozet(FK.ayar.sohbet ? T("a.fotoKlip.acik") : T("a.fotoKlip.kapali"), FK.ayar.sohbet ? "iyi" : "", true);
  var red = FK.red || {}, redToplam = (red.kapali || 0) + (red.bekleme || 0) + (red.sinir || 0) + (red.hata || 0);
  if (!fkYazabilir()) {
    l.push(Parca.satir({ simge: "liste", ad: T("a.fotoKlip.sohbetKomutlari"), sag: sohbetRozet }));
  } else {
    var anahtar = Parca.anahtar({ acik: FK.ayar.sohbet, etiket: T("a.fotoKlip.sohbetKomutlari"), degisince: function (v) { fkGonder({ sohbet: v }); } });
    l.push(Parca.acilir({ simge: "liste", ad: T("a.fotoKlip.sohbetKomutlari"),
      sag: [sohbetRozet, anahtar], acik: !!fotoKlipCiz.acik, degisince: function (a) { fotoKlipCiz.acik = a; }, icerik: function () {
        var foto = Parca.alan({ etiket: T("a.fotoKlip.fotoKomutu"), deger: FK.ayar.komutlar.foto.join(", "), enFazla: 80 });
        var klip = Parca.alan({ etiket: T("a.fotoKlip.klipKomutu"), deger: FK.ayar.komutlar.klip.join(", "), enFazla: 80 });
        [foto, klip].forEach(function (a) { a.girdi.autocomplete = "off"; a.girdi.spellcheck = false; });
        return [foto, klip, el("div", { sinif: "satir" }, [Parca.dugme({ yazi: T("a.fotoKlip.kaydet"), tur: "ana", tikla: function () {
          var f = fkAdlar(foto.girdi.value), k = fkAdlar(klip.girdi.value);
          foto.hataGoster(f.length ? "" : T("a.fotoKlip.bosOlamaz")); klip.hataGoster(k.length ? "" : T("a.fotoKlip.bosOlamaz"));
          if (f.length && k.length) fkGonder({ komutlar: { foto: f, klip: k } });
        } })]),
        Parca.satir({ ad: T("a.fotoKlip.reddedilen"), sag: Parca.rozet(String(redToplam)) })];
      } }));
  }
  l.forEach(function (x) { kap.appendChild(x); });
  if (typeof sohbetKomutCiz === "function") bolumKoru("ayar", sohbetKomutCiz); // kendi komutların (PB 5b) aynı kartta, altta
}
