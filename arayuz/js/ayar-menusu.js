// yongastream · ayar-menusu.js · Düğmeye uzun basınca açılan ayar menüsü
"use strict";
// =====================================================================
// AYAR MENÜSÜ: ayarı olan düğmeye 1 sn basılı tutunca açılır. Değerler OBS'ten okunur.
// =====================================================================
// Açık ayar pencereleri hatırlanır: sayfa yenilenince (ya da uygulama kapatılıp açılınca) aynı pencereler aynı sırayla yeniden açılır
var ACIK_PENCERELER = "yongastream_pencereler";
function acikPencereler() { try { return JSON.parse(localStorage.getItem(ACIK_PENCERELER) || "[]"); } catch (e) { return []; } }
function pencereYaz(l) { try { localStorage.setItem(ACIK_PENCERELER, JSON.stringify(l)); } catch (e) {} }
function pencereHatirla(k) { var s = JSON.stringify(k), l = acikPencereler(); if (!l.some(function (x) { return JSON.stringify(x) === s; })) { l.push(k); pencereYaz(l); } }
function pencereUnut(k) { var s = JSON.stringify(k); pencereYaz(acikPencereler().filter(function (x) { return JSON.stringify(x) !== s; })); }
var pencerelerGeriAcildi = false;
// Hatırlanan pencere varsa panel bir an görünüp kaybolmasın: ekran, pencereler açılınca gösterilir (en geç 3 sn, index.html)
var pencereBekleniyor = acikPencereler().length > 0;
baglanti.on("durum", function () {
  if (pencerelerGeriAcildi) return;
  pencerelerGeriAcildi = true;
  var l = acikPencereler(); pencereYaz([]);
  (function () {
    l.forEach(function (k) {
      if (k.m === "ayar") {
        var d = null; V.sayfalar.forEach(function (p) { p.dugmeler.forEach(function (x) { if (x.id === k.id) d = x; }); });
        if (d && ayarVarMi(d)) ayarMenusu(d, true);
      } else if (k.m === "kaynakAyar") kaynakAyarPenceresi(k.uuid);
      else if (k.m === "kaynakEkle") kaynakEklePenceresi(k.sahneUuid, k.sahneAdi);
    });
    if (pencereBekleniyor) { pencereBekleniyor = false; document.documentElement.classList.add("hazir"); }
  })();
});
// İçindeki her ayar tanım yazma olan menüler (geçiş süresi, kamera seçme, kamera konumu, mola, kayan bant): Normal cihazda yok, sunucu
// zaten reddeder. Dokunmak düğmenin işini yine yapar. Karar 15.12
var TANIM_MENULERI = ["gecis", "tamEkran", "kameraKonum", "coklu", "kayanBant"];
function ayarVarMi(d) { var t = (d.gorev || {}).tur; return ["ses", "filtre", "kaynak", "sahne"].indexOf(t) >= 0 || (TANIM_MENULERI.indexOf(t) >= 0 && tanimYazar()); }
// OBS'in filtre türleri ve menüde gösterilen ayarları.
// Kaydırıcı: [ad, etiket, "kaydir", en az, en çok, adım, birim, varsayılan] · Seçim: [ad, etiket, "secim", [[değer, yazı]…], varsayılan]
// Listede olmayan türler (eklenti filtreleri) sadece açılıp kapatılabilir ve silinebilir; ayarları OBS'te değiştirilir.
var GURULTU_YONTEM = [["rnnoise", T("a.ayarMenusu.rnnoiseOnerilen")], ["speex", T("a.ayarMenusu.speex")], ["nvafx_denoiser", T("a.ayarMenusu.nvidia")]];
var ANAHTAR_RENK = [["green", T("a.ayarMenusu.yesil")], ["blue", T("a.ayarMenusu.mavi")], ["magenta", T("a.ayarMenusu.mor")]];
var KESKIN = [["sharpness", T("a.ayarMenusu.keskinlik"), "kaydir", 0, 1, 0.01, "", 0.08]];
var FILTRE_ALANLARI = {
  noise_suppress_filter_v2: [["method", T("a.ayarMenusu.yontem"), "secim", GURULTU_YONTEM, "rnnoise"], ["suppress_level", T("a.ayarMenusu.bastirmaSeviyesiSpeex"), "kaydir", -60, 0, 1, "dB", -30]],
  noise_suppress_filter: [["suppress_level", T("a.ayarMenusu.bastirmaSeviyesi"), "kaydir", -60, 0, 1, "dB", -30]],
  noise_gate_filter: [["close_threshold", T("a.ayarMenusu.kapanmaEsigi"), "kaydir", -96, 0, 1, "dB", -32], ["open_threshold", T("a.ayarMenusu.acilmaEsigi"), "kaydir", -96, 0, 1, "dB", -26]],
  compressor_filter: [["ratio", T("a.ayarMenusu.oran"), "kaydir", 1, 32, 0.5, ":1", 10], ["threshold", T("a.ayarMenusu.esik"), "kaydir", -60, 0, 1, "dB", -18], ["output_gain", T("a.ayarMenusu.cikisKazanci"), "kaydir", -32, 32, 0.5, "dB", 0]],
  expander_filter: [["ratio", T("a.ayarMenusu.oran"), "kaydir", 1, 20, 0.5, ":1", 2], ["threshold", T("a.ayarMenusu.esik"), "kaydir", -60, 0, 1, "dB", -40]],
  limiter_filter: [["threshold", T("a.ayarMenusu.esik"), "kaydir", -60, 0, 1, "dB", -6]],
  gain_filter: [["db", T("a.ayarMenusu.kazanc"), "kaydir", -30, 30, 0.5, "dB", 0]],
  color_filter_v2: [["brightness", T("a.ayarMenusu.parlaklik"), "kaydir", -1, 1, 0.01, "", 0], ["contrast", T("a.ayarMenusu.kontrast"), "kaydir", -4, 4, 0.01, "", 0], ["saturation", T("a.ayarMenusu.doygunluk"), "kaydir", -1, 5, 0.01, "", 0], ["gamma", T("a.ayarMenusu.gama"), "kaydir", -3, 3, 0.01, "", 0], ["opacity", T("a.ayarMenusu.opaklik"), "kaydir", 0, 1, 0.01, "", 1]],
  color_filter: [["brightness", T("a.ayarMenusu.parlaklik"), "kaydir", -1, 1, 0.01, "", 0], ["contrast", T("a.ayarMenusu.kontrast"), "kaydir", -2, 2, 0.01, "", 0], ["saturation", T("a.ayarMenusu.doygunluk"), "kaydir", -1, 5, 0.01, "", 0], ["gamma", T("a.ayarMenusu.gama"), "kaydir", -1, 1, 0.01, "", 0]],
  sharpness_filter_v2: KESKIN, sharpness_filter: KESKIN,
  chroma_key_filter_v2: [["key_color_type", T("a.ayarMenusu.anahtarRengi"), "secim", ANAHTAR_RENK, "green"], ["similarity", T("a.ayarMenusu.benzerlik"), "kaydir", 1, 1000, 1, "", 400], ["smoothness", T("a.ayarMenusu.yumusaklik"), "kaydir", 1, 1000, 1, "", 80], ["spill", T("a.ayarMenusu.renkTasmasiAzaltma"), "kaydir", 1, 1000, 1, "", 100], ["opacity", T("a.ayarMenusu.opaklik"), "kaydir", 0, 1, 0.01, "", 1]],
  color_key_filter_v2: [["key_color_type", T("a.ayarMenusu.anahtarRengi"), "secim", ANAHTAR_RENK, "green"], ["similarity", T("a.ayarMenusu.benzerlik"), "kaydir", 1, 1000, 1, "", 80], ["smoothness", T("a.ayarMenusu.yumusaklik"), "kaydir", 1, 1000, 1, "", 50]],
  luma_key_filter_v2: [["luma_max", T("a.ayarMenusu.enParlak"), "kaydir", 0, 1, 0.01, "", 1], ["luma_min", T("a.ayarMenusu.enKaranlik"), "kaydir", 0, 1, 0.01, "", 0]],
  crop_filter: [["left", T("a.ayarMenusu.soldanKirp"), "kaydir", 0, 2000, 1, "px", 0], ["right", T("a.ayarMenusu.sagdanKirp"), "kaydir", 0, 2000, 1, "px", 0], ["top", T("a.ayarMenusu.usttenKirp"), "kaydir", 0, 2000, 1, "px", 0], ["bottom", T("a.ayarMenusu.alttanKirp"), "kaydir", 0, 2000, 1, "px", 0]],
  scroll_filter: [["speed_x", T("a.ayarMenusu.yatayHiz"), "kaydir", -500, 500, 1, "", 0], ["speed_y", T("a.ayarMenusu.dikeyHiz"), "kaydir", -500, 500, 1, "", 0]],
  gpu_delay: [["delay_ms", T("a.ayarMenusu.gecikme"), "kaydir", 0, 500, 10, "ms", 0]]
};
// OBS bazı ayarları varsayılanda hiç yazmaz; menüde gösterebilmek için bilinen varsayılanla doldurulur
function eksikleriDoldur(tur, ayar) {
  (FILTRE_ALANLARI[tur] || []).forEach(function (t) {
    var v = t[2] === "secim" ? t[4] : t[7];
    if (!(t[0] in ayar) && v != null) ayar[t[0]] = v;
  });
  return ayar;
}
function alanCiz(tanim, nesne, degisti) {
  var a = tanim[0], ad = tanim[1], tur = tanim[2];
  if (tur === "secim") {
    return Parca.alan({ etiket: ad, secenekler: tanim[3].map(function (v) { return Array.isArray(v) ? v : [v, v]; }), deger: nesne[a],
      degisince: function (v) { nesne[a] = v; degisti(); } });
  }
  // OBS'teki değer kaydırıcının sınırı dışındaysa (ör. -∞ dB) dokunulmadıkça olduğu gibi kalır
  function yaz(v) { return (v <= -100 && tanim[6] === "dB" ? "−∞" : (Math.round(v * 100) / 100)) + (tanim[6] ? " " + tanim[6] : ""); }
  return Parca.kaydirici({ etiket: ad, min: tanim[3], max: tanim[4], adim: tanim[5], deger: nesne[a], yazi: yaz,
    degisince: function (v) { nesne[a] = v; degisti(); } });
}
function kopya(x) { return JSON.parse(JSON.stringify(x)); }
// Silinmek üzere işaretlenmiş satır (sahne öğesi / filtre): üstü çizili ad + "Geri al"
function silinecekSatir(ad, not, geriAl) {
  return el("div", { sinif: "filtre-blok silinecek" }, [el("s", { metin: ad }), el("span", { sinif: "bilgi", metin: not }),
    Parca.dugme({ yazi: T("h.ekran.geriAl"), simge: "geriAl", sadeceSimge: true, tur: "kucuk", sinif: "sag-it", tikla: geriAl })]);
}
// Bir kaynağın filtreleri OBS'teki sırasıyla: [{ad, tur, acik, ayar}]
function kaynakFiltreleri(kaynak) {
  var fa = OBS.filtreAyar || {};
  return Object.keys(fa).filter(function (k) { return fa[k].kaynak === kaynak; })
    .sort(function (x, y) { return (fa[x].sira || 0) - (fa[y].sira || 0); })
    .map(function (k) { return { ad: fa[k].filtre, tur: fa[k].tur, acik: !!(OBS.filtreAcik || {})[k], ayar: eksikleriDoldur(fa[k].tur, kopya(fa[k].ayar || {})) }; });
}
var filtreTurOnbellek = null; // OBS'te kurulu, menüden eklenebilen filtre türleri (sunucudan bir kez istenir)

// Düğmeye uzun basınca açılan ayar menüsü. Ses, kamera/kaynak ve filtre düğmelerinde aynı menü: kaynağın kendi ayarları +
// filtreleri (ekle, sil, aç/kapat, ayarla). Hiçbir şey "Onayla ve gönder"e basılmadan OBS'e gitmez
// (tek istisna: kullanıcının kendisinin açtığı "Canlı önizleme"; o da filtre ekleyip silmez).
// yeniden: hatırlanan/yenilenen pencere (kullanıcı basmadı) → OBS kapalı uyarısı gösterilmez, eski davranış sürer
function ayarMenusu(d, yeniden) {
  if (d.gorev.tur === "kayanBant") return kayanAyarPenceresi(); // OBS bağlı olmasa da düzenlenir
  // Buradan sonrası OBS'ten okunan menüler (ses, kaynak, filtre, geçiş, sahne, kamera, mola): OBS kapalıyken sessiz kalmasın
  if (!yeniden && (!OBS || (GERCEK_MOD && baglantiDurum !== "bagli"))) { toast(T("a.ayarMenusu.obsKapaliAcincaBu")); return; }
  if (!OBS) return;
  if (d.gorev.tur === "tamEkran") return kameraSecPenceresi(d);
  if (d.gorev.tur === "kameraKonum") return kameraKonumPenceresi(d); // sahneler.js
  if (d.gorev.tur === "coklu") return molaAyarPenceresi(d);
  var g = d.gorev, baslik, govde = el("div"), canli = false, canliZ = null, onayVar = true;
  var kaynak = null, oge = null, sesMod = false, acikFiltre = null, taslakA = null, ilk = null, gecisVeri = null, sahneVeri = null, komutTuru = "kaynakAyar";
  if (g.tur === "ses") { kaynak = g.hedef; sesMod = true; }
  else if (g.tur === "kaynak") { oge = g.hedef; kaynak = String(g.hedef).split(" › ").slice(1).join(" › ") || g.hedef; }
  else if (g.tur === "filtre") {
    var fa0 = (OBS.filtreAyar || {})[g.hedef];
    if (!fa0) { toast(T("a.ayarMenusu.buFiltreObsTe")); return; }
    kaynak = fa0.kaynak; acikFiltre = fa0.filtre; sesMod = !!(OBS.sesAyar || {})[kaynak];
  }
  function gonderVeri(tamami) {
    if (gecisVeri) return gecisVeri();
    if (sahneVeri) return sahneVeri(tamami);
    return { kaynak: kaynak, sesAyar: sesMod ? taslakA.ses : undefined, oge: oge || undefined, gorunur: oge ? taslakA.gorunur : undefined,
      filtreler: taslakA.filtreler.filter(function (f) { return tamami || (!f.yeni && !f.sil); }) };
  }
  // Canlı önizlemede kaydırırken her harekette değil, en fazla 150 ms'de bir gönderilir
  function canliGonder() {
    if (!canli || canliZ) return;
    canliZ = setTimeout(function () { canliZ = null; if (canli) komutGonder(komutTuru, gonderVeri(false), "Canlı önizleme: " + baslik).catch(function () {}); }, 150);
  }
  var degisti = function () { canliGonder(); };

  if (kaynak) {
    baslik = kaynak;
    var sa = (OBS.sesAyar || {})[kaynak];
    if (sesMod && !sa) { toast(T("a.ayarMenusu.sesKaynagiBulunamadi", { ad: kaynak })); return; }
    ilk = { filtreler: kaynakFiltreleri(kaynak) };
    if (sesMod) ilk.ses = { seviye: sa.seviye, izleme: sa.izleme, cihaz: sa.cihaz, sessiz: !!OBS.sesler[kaynak] };
    if (oge) ilk.gorunur = !!(OBS.kaynaklar || {})[oge];
    taslakA = kopya(ilk);
    if (sesMod) govde.appendChild(sesKarti());
    if (oge) {
      govde.appendChild(el("div", { sinif: "kart" }, [el("h2", { metin: T("a.ayarMenusu.kaynak") }),
        Parca.anahtar({ yazi: T("a.ayarMenusu.gorunurSahnede", { sahne: String(oge).split(" › ")[0] }), acik: taslakA.gorunur, degisince: function (a) { taslakA.gorunur = a; degisti(); } }),
        (function () {
          var su = (OBS.sahneKimlik || {})[String(oge).split(" › ")[0]], o2 = ((OBS.sahneIcerik || {})[su] || []).filter(function (i) { return i.ad === kaynak; })[0];
          return o2 && o2.kaynakUuid && tanimYazar() ? Parca.dugme({ yazi: T("a.ayarMenusu.kaynakAyarlariPencereAygit"), simge: "ayar", sadeceSimge: true, sinif: "ust-bosluk", tikla: function () { kaynakAyarPenceresi(o2.kaynakUuid); } }) : null;
        })()]));
    }
    var fk = el("div", { sinif: "kart" });
    govde.appendChild(fk);
    filtreKartiCiz();
  } else if (g.tur === "sahne") {
    // Sahnenin içindekiler (OBS'teki gibi üstten alta): görünür, kilit, sıra, sahneden kaldır. Hepsi "Onayla"da gider.
    baslik = g.hedef;
    var sUuid = g.hedefUuid || (OBS.sahneKimlik || {})[g.hedef];
    if (!sUuid || !(OBS.sahneIcerik || {})[sUuid]) { toast(T("a.ayarMenusu.sahneBulunamadi", { ad: g.hedef })); return; }
    komutTuru = "sahneIcerikAyar";
    ilk = { sahneUuid: sUuid, ogeler: OBS.sahneIcerik[sUuid].map(function (i) { return { id: i.id, ad: i.ad, tur: i.tur, kaynakUuid: i.kaynakUuid, acik: !!i.acik, kilitli: !!i.kilitli }; }) };
    taslakA = kopya(ilk);
    sahneVeri = function (tamami) {
      var l = taslakA.ogeler.filter(function (x) { return tamami || !x.sil; });
      // Canlı önizlemede sıra ve kaldırma gönderilmez, sadece görünür/kilit
      if (!tamami) l = ilk.ogeler.map(function (e) { return taslakA.ogeler.filter(function (x) { return x.id === e.id; })[0]; });
      return { sahneUuid: sUuid, ogeler: l.map(function (x) { return { id: x.id, acik: x.acik, kilitli: x.kilitli, sil: tamami ? !!x.sil : false }; }) };
    };
    var sk = el("div", { sinif: "kart" });
    govde.appendChild(sk);
    sahneKartiCiz();
  } else {
    baslik = T("a.ayarMenusu.gecisBaslik", { ad: g.hedef });
    var secili = OBS.gecisSecili === g.hedef;
    if (secili && OBS.gecisSure == null) {
      onayVar = false;
      govde.appendChild(el("div", { sinif: "kart" }, [el("h2", { metin: T("a.ayarMenusu.gecisEfekti") }), el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.suresiYokHemenGecer") })]));
    } else {
      var gs = { sure: OBS.gecisSure || 300 }, gsIlk = gs.sure;
      gecisVeri = function () { return { gecis: g.hedef, gecisSure: gs.sure }; };
      ilk = { geri: function () { return secili ? { gecis: g.hedef, gecisSure: gsIlk } : null; } };
      govde.appendChild(el("div", { sinif: "kart" }, [el("h2", { metin: T("a.ayarMenusu.gecisEfekti") }),
        el("p", { sinif: "bilgi", metin: secili ? T("a.ayarMenusu.dokununcaBuGecisSecilir") : T("a.ayarMenusu.buGecisSuAn") }),
        alanCiz(["sure", T("a.ayarMenusu.sure"), "kaydir", 50, 3000, 50, "ms"], gs, degisti)]));
    }
  }

  // Aygıt ve izleme türü tanım yazmadır (sunucu obs-komut.js kaynakAyarKalici): Normal cihaz sadece seviyeyi ve sessizi görür
  function sesKarti() {
    var s = taslakA.ses, kart = el("div", { sinif: "kart" }, [el("h2", { metin: T("a.ayarMenusu.ses") })]);
    if (s.cihaz != null && tanimYazar()) {
      // Aygıt listesi menü açılınca OBS'ten istenir (sadece okur, hiçbir şey değiştirmez)
      var cihazAlan = Parca.alan({ etiket: /output/.test(sa.tur || "") ? T("a.ayarMenusu.cikisAygiti") : T("a.ayarMenusu.girisAygiti"), secenekler: [] }), cihaz = cihazAlan.girdi; cihaz.disabled = true;
      cihaz.appendChild(el("option", { value: s.cihaz, metin: T("a.ayarMenusu.aygitlarObsTenOkunuyor") }));
      cihaz.onchange = function () { s.cihaz = cihaz.value; degisti(); };
      komutGonder("sesCihazlari", { hedef: kaynak }, "Ses aygıtları okundu: " + kaynak).then(function (r) {
        cihaz.textContent = "";
        var liste = r.liste || [];
        if (!liste.some(function (c) { return c.deger === ilk.ses.cihaz; })) liste.unshift({ deger: ilk.ses.cihaz, ad: T("a.ayarMenusu.suAnkiAygitTakili") });
        liste.forEach(function (c) { cihaz.appendChild(el("option", { value: c.deger, metin: c.ad })); });
        cihaz.value = s.cihaz; cihaz.disabled = false;
      }, function () { cihaz.firstChild.textContent = T("a.ayarMenusu.aygitListesiOkunamadi"); });
      kart.appendChild(cihazAlan);
    }
    kart.appendChild(alanCiz(["seviye", T("a.ayarMenusu.sesSeviyesiObsMikserindeki"), "kaydir", -60, 0, 0.5, "dB"], s, degisti));
    kart.appendChild(Parca.anahtar({ yazi: T("a.ayarMenusu.sessiz"), acik: s.sessiz, degisince: function (a) { s.sessiz = a; degisti(); } }));
    if (tanimYazar()) kart.appendChild(Parca.alan({ etiket: T("a.ayarMenusu.sesIzleme"), secenekler: [["kapali", T("h.genel.kapali")], ["izle", T("a.ayarMenusu.sadeceIzleSadeceSen")], ["izleCikis", T("a.ayarMenusu.izleVeCikisVer")]],
      deger: s.izleme, degisince: function (v) { s.izleme = v; degisti(); } }));
    return kart;
  }

  function sahneKartiCiz() {
    var l = taslakA.ogeler;
    sk.textContent = "";
    sk.appendChild(el("h2", { metin: T("a.ayarMenusu.sahneninIcindekiler", { sayi: l.filter(function (x) { return !x.sil; }).length }) }));
    if (!l.length) sk.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.buSahneBos") }));
    l.forEach(function (x, i) {
      var tur = typeof obsTur === "function" ? obsTur(x.tur) : ["goz", x.tur];
      if (x.sil) {
        sk.appendChild(silinecekSatir(x.ad, T("a.ayarMenusu.onaylayincaKaldirilacak"), function () { delete x.sil; sahneKartiCiz(); }));
        return;
      }
      var tanim = tanimYazar(); // kilit, sıra, kaynak ayarı, kaldırma tanım yazmadır (Ek 2); Normal sadece göster/gizle
      function tasi(yon) { var j = i + yon; if (j < 0 || j >= l.length) return; l.splice(i, 1); l.splice(j, 0, x); sahneKartiCiz(); }
      var blok = el("div", { sinif: "filtre-blok oge-blok" }, [
        el("div", { sinif: "oge-bas" }, [simge(tur[0]), el("b", { metin: x.ad }), el("span", { sinif: "bilgi", metin: tur[1] })]),
        el("div", { sinif: "satir oge-ayar" }, [
          Parca.anahtar({ yazi: T("a.ayarMenusu.gorunur"), acik: x.acik, sinif: "sik", degisince: function (a) { x.acik = a; blok.classList.toggle("soluk", !a); degisti(); } }),
          tanim ? Parca.onayKutusu({ yazi: T("a.ayarMenusu.kilitli"), isaretli: x.kilitli, sinif: "sik", degisince: function (a) { x.kilitli = a; degisti(); } }) : null,
          tanim ? Parca.dugme({ yazi: T("a.ayarMenusu.oneAl"), simge: "yukari", sadeceSimge: true, tur: "kucuk", sinif: "sag-it", devreDisi: i === 0, tikla: function () { tasi(-1); } }) : null,
          tanim ? Parca.dugme({ yazi: T("a.ayarMenusu.arkayaAl"), simge: "asagi", sadeceSimge: true, tur: "kucuk", devreDisi: i === l.length - 1, tikla: function () { tasi(1); } }) : null,
          tanim && x.kaynakUuid && x.tur !== "grup" && x.tur !== "OBS_SOURCE_TYPE_SCENE" ? Parca.dugme({ yazi: T("h.genel.ayarlar"), simge: "ayar", sadeceSimge: true, tur: "kucuk", tikla: function () { kaynakAyarPenceresi(x.kaynakUuid, menuYenile); } }) : null,
          tanim ? Parca.dugme({ yazi: T("a.ayarMenusu.kaldir"), simge: "cop", sadeceSimge: true, tur: "kucuk", sinif: "tehlike", tikla: function () { x.sil = true; sahneKartiCiz(); } }) : null])]);
      blok.classList.toggle("soluk", !x.acik);
      sk.appendChild(blok);
    });
    if (tanimYazar()) sk.appendChild(Parca.dugme({ yazi: T("a.ayarMenusu.kaynakEkle"), simge: "arti", sinif: "ust-bosluk", tikla: function () { kaynakEklePenceresi(taslakA.sahneUuid, g.hedef, menuYenile); } })); // kaynak eklemek tanım yazmadır (bilgisayar ya da Sahip)
  }
  // OBS'te kaynak eklenince/ayarı değişince menü yeni durumla yeniden açılır; üstte açık pencereler üstte kalır
  function menuYenile() {
    setTimeout(function () {
      if (!perde.isConnected) return;
      var ustler = [].filter.call(document.querySelectorAll(".ayar-menu"), function (x) { return x !== perde; });
      perde.remove(); ayarMenusu(d, true); // hatırlanan yeri değişmesin diye kapat() değil
      ustler.forEach(function (x) { document.body.appendChild(x); });
    }, 700);
  }
  // Filtre kartı: ekleme ve silme sadece taslakta işaretlenir, "Onayla" ile OBS'e gider.
  // Ekleme, silme ve filtrenin ayarı tanım yazmadır: Normal cihazda her filtre tek satır, sadece aç/kapat
  function filtreKartiCiz() {
    var tanim = tanimYazar(), liste = taslakA.filtreler, kalan = liste.filter(function (f) { return !f.sil; }).length;
    fk.textContent = "";
    fk.appendChild(el("h2", { metin: T("a.ayarMenusu.filtrelerSayi", { n: kalan }) }));
    if (!liste.length) fk.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.buKaynaktaFiltreYok") }));
    liste.forEach(function (f, i) {
      if (f.sil) {
        fk.appendChild(silinecekSatir(f.ad, T("a.ayarMenusu.onaylayincaSilinecek"), function () { delete f.sil; filtreKartiCiz(); }));
        return;
      }
      var ic = el("div", { sinif: "filtre-ic" + (f.acik ? "" : " kapali-f") });
      var ac = Parca.anahtar({ yazi: el("span", { metin: f.acik ? T("h.genel.acik") : T("h.genel.kapali") }), acik: f.acik, sinif: "sik sag-it", degisince: function (a) {
        f.acik = a; ac.lastChild.textContent = a ? T("h.genel.acik") : T("h.genel.kapali"); ic.classList.toggle("kapali-f", !a); degisti();
      } });
      if (!tanim) { fk.appendChild(el("div", { sinif: "filtre-blok oge-blok" }, [el("div", { sinif: "oge-bas" }, [el("b", { metin: f.ad }), ac])])); return; }
      var alanlar = FILTRE_ALANLARI[f.tur];
      if (alanlar) alanlar.forEach(function (t) { if (t[0] in f.ayar) ic.appendChild(alanCiz(t, f.ayar, degisti)); });
      else ic.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.buFiltreninAyarlariObs") }));
      ic.appendChild(Parca.dugme({ yazi: f.yeni ? T("a.ayarMenusu.eklemektenVazgec") : T("a.ayarMenusu.filtreyiSil"), simge: f.yeni ? "kapat" : "cop", tur: "kucuk", sinif: "ust-bosluk" + (f.yeni ? "" : " tehlike"), tikla: function () {
        if (f.yeni) liste.splice(i, 1); else f.sil = true;
        filtreKartiCiz();
      } }));
      ac.addEventListener("click", function (e) { e.stopPropagation(); });
      fk.appendChild(el("details", { sinif: "filtre-blok", open: f.yeni || f.ad === acikFiltre || (!acikFiltre && f.acik) }, [
        el("summary", {}, [el("b", { metin: f.yeni ? T("a.ayarMenusu.eklenecekAd", { ad: f.ad }) : f.ad }), ac]), ic]));
    });
    if (!tanim) return;
    // Filtre ekleme: tür listesi OBS'ten (kurulu olanlar); seçilen filtre OBS varsayılanlarıyla taslağa eklenir
    var turAlan = Parca.alan({ etiket: T("a.ayarMenusu.filtreTuru"), etiketGizli: true, secenekler: [] }), yeniTur = turAlan.girdi; yeniTur.disabled = true;
    var ekle = Parca.dugme({ yazi: T("a.ayarMenusu.filtreEkle"), simge: "arti", devreDisi: true });
    function turleriDoldur(turler) {
      yeniTur.textContent = "";
      var gruplar = [[T("a.ayarMenusu.sesFiltreleri"), turler.filter(function (t) { return t.ses; })], [T("a.ayarMenusu.goruntuFiltreleri"), turler.filter(function (t) { return !t.ses; })]];
      if (!sesMod) gruplar.reverse();
      gruplar.forEach(function (gr) {
        if (!gr[1].length) return;
        var og = el("optgroup", { label: gr[0] });
        gr[1].forEach(function (t) { og.appendChild(el("option", { value: t.tur, metin: t.ad })); });
        yeniTur.appendChild(og);
      });
      yeniTur.disabled = false; ekle.disabled = false;
    }
    if (filtreTurOnbellek) turleriDoldur(filtreTurOnbellek);
    else {
      yeniTur.appendChild(el("option", { metin: T("a.ayarMenusu.filtreTurleriObsTen") }));
      komutGonder("filtreTurleri", {}, T("a.ayarMenusu.filtreTurleriOkundu")).then(function (r) { filtreTurOnbellek = r.liste || []; turleriDoldur(filtreTurOnbellek); }, function () {});
    }
    ekle.onclick = function () {
      var tur = yeniTur.value, secenek = yeniTur.options[yeniTur.selectedIndex];
      ekle.disabled = true;
      komutGonder("filtreVarsayilan", { tur: tur }, T("a.ayarMenusu.filtreVarsayilanlariOkundu")).then(function (r) {
        var temel = secenek ? secenek.textContent : tur, ad = temel, n = 2;
        while (liste.some(function (f) { return f.ad === ad; })) ad = temel + " " + n++;
        liste.push({ ad: ad, tur: tur, acik: true, yeni: true, ayar: eksikleriDoldur(tur, r.ayar || {}) });
        filtreKartiCiz();
      }, function () { ekle.disabled = false; });
    };
    fk.appendChild(el("div", { sinif: "satir filtre-ekle" }, [turAlan, ekle]));
  }

  function geriAl() {
    clearTimeout(canliZ); canliZ = null;
    if (!canli) return;
    var v = gecisVeri ? ilk.geri() : sahneVeri ? { sahneUuid: ilk.sahneUuid, ogeler: ilk.ogeler } : { kaynak: kaynak, sesAyar: sesMod ? ilk.ses : undefined, oge: oge || undefined, gorunur: oge ? ilk.gorunur : undefined, filtreler: ilk.filtreler };
    if (v) komutGonder(komutTuru, v, T("a.ayarMenusu.onizlemeGeriAlindi")).catch(function () {});
  }
  function onayla() {
    clearTimeout(canliZ); canliZ = null; canli = false;
    komutGonder(komutTuru, gonderVeri(true), "Ayar gönderildi: " + baslik).then(function () { geriBildirim(d, T("a.ayarMenusu.ayarlandi")); toast(T("a.ayarMenusu.ayarlarObsEGonderildi")); }, function () {});
    kapat();
  }
  var canliKutu = Parca.anahtar({ yazi: T("a.ayarMenusu.canliOnizleme"), acik: false, degisince: function (a) { canli = a; if (canli) canliGonder(); } });
  var perde = el("div", { sinif: "ayar-menu", role: "dialog", "aria-modal": "true", "aria-label": T("a.ayarMenusu.ayarlariEtiket", { ad: baslik }) });
  var hatira = { m: "ayar", id: d.id };
  function kapat() { perde.remove(); pencereUnut(hatira); }
  pencereHatirla(hatira);
  perde.appendChild(el("div", { sinif: "ayar-ic" }, [
    el("div", { sinif: "ayar-bas" }, [
      dugmeRengi(el("div", { sinif: "ayar-ikon" }), d.renk, [simge(d.simge)]),
      el("div", { sinif: "ayar-bas-ad" }, [el("b", { metin: d.yazi }), el("div", { sinif: "bilgi", metin: T("a.ayarMenusu.obsTenOkundu", { baslik: baslik }) })])]),
    el("div", { sinif: "ayar-govde" }, [govde]),
    onayVar ? el("div", { sinif: "ayar-alt" }, [
      canliKutu,
      el("div", { sinif: "satir" }, [
        Parca.dugme({ yazi: T("a.ayarMenusu.vazgec"), tikla: function () { geriAl(); kapat(); } }),
        Parca.dugme({ yazi: T("a.ayarMenusu.onaylaVeGonder"), tur: "ana", tikla: function () {
          var silinecek = taslakA ? (taslakA.filtreler || taslakA.ogeler).filter(function (f) { return f.sil; }) : [];
          if (sahneVeri && silinecek.length) return onayIste(T("a.ayarMenusu.sahnedenKaldirilsinMi"), T("a.ayarMenusu.sahnedenKaldirilacak", { adlar: silinecek.map(function (f) { return "“" + f.ad + "”"; }).join(", ") }) +
            (OBS.program === g.hedef ? " " + T("a.ayarMenusu.buSahneYayinda") : ""), T("a.ayarMenusu.onaylaVeKaldir"), onayla);
          if (!silinecek.length) return onayla();
          onayIste(T("a.ayarMenusu.filtrelerSilinsinMi"), T("a.ayarMenusu.obsTenTamamenSilinecek", { adlar: silinecek.map(function (f) { return "“" + f.ad + "”"; }).join(", ") }), T("a.ayarMenusu.onaylaVeSil"), onayla);
        } })])])
    : el("div", { sinif: "ayar-alt" }, [Parca.dugme({ yazi: T("a.ayarMenusu.kapat"), tur: "ana", sinif: "tam-genis", tikla: kapat })])
  ]));
  document.body.appendChild(perde);
  kayitEkle("bilgi", "Ayar menüsü açıldı: " + baslik);
}
// =====================================================================
// KAYNAK AYARLARI ve KAYNAK EKLEME (telefondan, OBS'teki "Özellikler" ve "+" gibi). Hepsi "Onayla"da gider.
// =====================================================================
// OBS ayar adlarının Türkçesi; listede olanlar bu sırayla üstte, diğerleri "Diğer ayarlar"da
var KAYNAK_ALAN_AD = {
  capture_mode: T("a.ayarMenusu.yakalamaModu"), window: T("a.ayarMenusu.pencereOyun"), priority: T("a.ayarMenusu.pencereyiNeyeGoreBulsun"), monitor_id: T("a.ayarMenusu.ekran"), monitor: T("a.ayarMenusu.ekran"),
  method: T("a.ayarMenusu.yakalamaYontemi"), video_device_id: T("a.ayarMenusu.kamera"), device_id: T("a.ayarMenusu.aygit"), resolution: T("a.ayarMenusu.cozunurluk"), res_type: T("a.ayarMenusu.cozunurlukTuru"),
  fps: T("a.ayarMenusu.kareHizi"), url: T("a.ayarMenusu.adres"), text: T("a.ayarMenusu.yazi"), input: T("a.ayarMenusu.akisAdresi"), width: T("a.ayarMenusu.genislik"), height: T("a.ayarMenusu.yukseklik"), color: T("a.ayarMenusu.renk"), color1: T("a.ayarMenusu.renk1"), color2: T("a.ayarMenusu.renk2"),
  bk_color: T("a.ayarMenusu.arkaPlanRengi"), capture_cursor: T("a.ayarMenusu.imleciGoster"), cursor: T("a.ayarMenusu.imleciGoster"), allow_transparency: T("a.ayarMenusu.saydamligaIzinVer"), client_area: T("a.ayarMenusu.sadecePencereninIci"),
  compatibility: T("a.ayarMenusu.cokBagdastiriciliUyumluluk"), reroute_audio: T("a.ayarMenusu.sesiObsUzerindenVer"), shutdown: T("a.ayarMenusu.gorunmezkenKapat"), restart_when_active: T("a.ayarMenusu.gorununceYenile"),
  looping: T("a.ayarMenusu.dongu"), restart_on_activate: T("a.ayarMenusu.gorununceBastanBaslat"), close_when_inactive: T("a.ayarMenusu.gorunmezkenKapat"), unload: T("a.ayarMenusu.gorunmezkenBellektenAt"),
  hw_decode: T("a.ayarMenusu.donanimlaCoz"), active: T("a.ayarMenusu.etkin"), deactivate_when_not_showing: T("a.ayarMenusu.gorunmezkenKapat"), vertical: T("a.ayarMenusu.dikeyYaz"), outline: T("a.ayarMenusu.disCizgi"), align: T("a.ayarMenusu.hizalama"), valign: T("a.ayarMenusu.dikeyHizalama")
};
var DOSYA_ALANLARI = ["file", "local_file", "files", "playlist"];
// OBS rengi 0xAABBGGRR sayısıdır; renk seçici #RRGGBB ister
function obsRenkHex(v) { var r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; return "#" + [r, g, b].map(function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
function hexObsRenk(h, eski) { var n = parseInt(h.slice(1), 16), a = (eski >>> 24) || 255; return (((a << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0); }
// Bir kaynağın ayarları: OBS'ten okunur, değişenler "Onayla"da gider. sonra(): kaydedilince çağrılır.
// Motorun penceresiyle açılır (Parca.pencere; 14.12, "Kaynak ekle" ile aynı): arkada program görünür; değişiklik varken Esc / dışarı
// tıklama önce sorar (kirliSor). Açık pencere hatırlanır (pencereHatirla; sayfa yenilenince yeniden açılır).
function kaynakAyarPenceresi(uuid, sonra) {
  if (!tanimYazar()) return toast(T("sunucu.sahneler.c.yetki")); // kaynak ayarını kaydetmek tanım yazmadır (Ek 2; sunucu da reddeder)
  var govde = el("div", {}, [Parca.yukleniyor(3, T("a.ayarMenusu.ayarlarObsTenOkunuyor"))]);
  var veri = null, taslak = null, adGir = null, hatira = { m: "kaynakAyar", uuid: uuid };
  pencereHatirla(hatira);
  Parca.pencere({ baslik: T("a.ayarMenusu.kaynakAyarlari"), genis: true, carpi: true, kirliSor: true, sinif: "kaynak-ayar-pencere",
    icerik: [el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.obsTekiOzelliklerPenceresi") }), govde],
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec"), tikla: function () { pencereUnut(hatira); } },
      { yazi: T("a.ayarMenusu.onaylaVeGonder"), tur: "ana", tikla: onayla }],
    kapaninca: function () { pencereUnut(hatira); } });
  function onayla() {
    pencereUnut(hatira);
    if (!veri) return;
    var degisen = {};
    Object.keys(taslak).forEach(function (k) { if (taslak[k] !== veri.ayar[k]) degisen[k] = taslak[k]; });
    komutGonder("kaynakAyarKaydet", { kaynakUuid: uuid, ad: adGir.value.trim(), ayar: degisen }, "Kaynak ayarları gönderildi: " + veri.ad)
      .then(function () { toast(T("a.ayarMenusu.kaynakAyarlariObsE")); if (sonra) sonra(); }, function () {});
  }
  komutGonder("kaynakOzellik", { kaynakUuid: uuid }, T("a.ayarMenusu.kaynakAyarlariOkundu")).then(function (r) {
    veri = r; taslak = kopya(r.ayar); govde.textContent = "";
    var adAlan = Parca.alan({ etiket: T("a.ayarMenusu.kaynaginAdi"), deger: r.ad, enFazla: 80 }); adGir = adAlan.girdi;
    var tur = typeof obsTur === "function" ? obsTur(r.tur)[1] : r.tur;
    var ana = el("div", { sinif: "kart" }, [el("h2", { metin: tur }), adAlan]);
    var diger = el("div");
    var anahtarlar = Object.keys(taslak).sort(function (a, b) {
      var ka = Object.keys(KAYNAK_ALAN_AD), ia = ka.indexOf(a), ib = ka.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
    });
    var dosyalar = [];
    anahtarlar.forEach(function (k) {
      var v = taslak[k], liste = r.listeler[k], etiket = KAYNAK_ALAN_AD[k] || k, hedef = KAYNAK_ALAN_AD[k] ? ana : diger, a = null, girdi = null;
      if (DOSYA_ALANLARI.indexOf(k) >= 0) { if (v) dosyalar.push(String(v).split(/[\\/]/).pop()); return; }
      if (liste) {
        a = Parca.alan({ etiket: etiket, secenekler: [] }); girdi = a.girdi;
        if (!liste.some(function (i) { return i.deger === v; })) girdi.appendChild(el("option", { value: String(v), metin: T("a.ayarMenusu.suAnkiSecimListede") }));
        liste.forEach(function (i) { girdi.appendChild(el("option", { value: String(i.deger), metin: i.ad || String(i.deger), disabled: !i.acik })); });
        girdi.value = String(v);
        girdi.onchange = function () { taslak[k] = typeof v === "number" ? +girdi.value : girdi.value; };
      } else if (typeof v === "boolean") {
        a = Parca.anahtar({ yazi: etiket, acik: v, degisince: function (x) { taslak[k] = x; } });
      } else if (typeof v === "number" && /color/i.test(k)) {
        a = Parca.alan({ etiket: etiket, tur: "color", deger: obsRenkHex(v) }); girdi = a.girdi;
        girdi.onchange = function () { taslak[k] = hexObsRenk(girdi.value, v); };
      } else if (typeof v === "number") {
        a = Parca.alan({ etiket: etiket, tur: "number", deger: v }); girdi = a.girdi;
        girdi.step = "any"; girdi.inputMode = "decimal";
        girdi.onchange = function () { var n = parseFloat(girdi.value); if (isFinite(n)) taslak[k] = n; else girdi.value = String(taslak[k]); };
      } else if (k === "text") {
        a = Parca.alan({ etiket: etiket, tur: "cokSatir", deger: v, enFazla: 5000, degisince: function (x) { taslak[k] = x; } });
      } else if (k === "url" || k === "input") {
        a = Parca.alan({ etiket: etiket, tur: "url", deger: v, enFazla: 2000, degisince: function (x) { taslak[k] = x.trim(); } });
      }
      if (a) hedef.appendChild(a);
      // Diğer metin ayarları (yazı tipi, CSS, yol…) telefondan değiştirilmez
    });
    govde.appendChild(ana);
    if (dosyalar.length) govde.appendChild(el("p", { sinif: "bilgi", metin: T("a.ayarMenusu.dosyaObsten", { dosyalar: dosyalar.join(", ") }) }));
    if (diger.childNodes.length) govde.appendChild(el("details", { sinif: "kart" }, [el("summary", { metin: T("a.ayarMenusu.digerAyarlarGelismis") }), diger]));
  }, function () { govde.textContent = ""; govde.appendChild(el("p", { sinif: "bilgi uyari", metin: T("a.ayarMenusu.kaynakAyarlariOkunamadi") })); });
}
// Sahneye kaynak ekleme penceresi: kaynak-ekle.js
var sonBasilan = null;
// ---- MOLA MODU: hangi sahne, hangi mikrofonlar. Seçilmemişse: adında "mola" geçen sahne ve bütün mikrofonlar. ----
function molaMi() { return !!(OBS && OBS.mola); }
function mikrofonUuidleri() {
  var sa = (OBS && OBS.sesAyar) || {}, sk = (OBS && OBS.sesKimlik) || {};
  return Object.keys(sa).filter(function (k) { return /input_capture|coreaudio_input|pulse_input|alsa_input/.test(sa[k].tur || ""); }).map(function (k) { return sk[k]; }).filter(Boolean);
}
function molaHedefi(g) {
  var sk = (OBS && OBS.sahneKimlik) || {}, uuidler = Object.keys(sk).map(function (k) { return sk[k]; });
  var sahneUuid = g.sahneUuid && uuidler.indexOf(g.sahneUuid) >= 0 ? g.sahneUuid : "";
  if (!sahneUuid) { var ad = ((OBS && OBS.sahneler) || []).filter(function (s) { return /mola|break/i.test(s); })[0]; sahneUuid = ad ? sk[ad] : ""; }
  var sesler = Array.isArray(g.sesler) ? g.sesler : mikrofonUuidleri();
  return { sahneUuid: sahneUuid, sesler: sesler };
}
// Düğme düzenleme ve uzun basma menüsünde aynı alanlar (g doğrudan değişir)
function molaAlanlari(g) {
  var h = molaHedefi(g), sk = (OBS && OBS.sahneKimlik) || {}, sesK = (OBS && OBS.sesKimlik) || {};
  var secenekler = ((OBS && OBS.sahneler) || []).filter(function (x) { return !/^yongastream · Tam ekran /.test(x); }).map(function (x) { return [sk[x], x]; });
  if (!h.sahneUuid) secenekler.unshift(["", T("a.ayarMenusu.sec")]);
  var sahne = Parca.alan({ etiket: T("a.ayarMenusu.molaSahnesi"), secenekler: secenekler, deger: h.sahneUuid, degisince: function (v) { g.sahneUuid = v; } });
  var kutular = el("div");
  Object.keys(sesK).forEach(function (ad) {
    kutular.appendChild(Parca.onayKutusu({ yazi: ad, isaretli: h.sesler.indexOf(sesK[ad]) >= 0, degisince: function (acik) {
      var l = molaHedefi(g).sesler.filter(function (u) { return u !== sesK[ad]; });
      if (acik) l.push(sesK[ad]);
      g.sesler = l;
    } }));
  });
  return el("div", {}, [sahne, el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.moladaKapanacakSesler") }), kutular])]);
}
function molaAyarPenceresi(d) {
  var g = JSON.parse(JSON.stringify(d.gorev));
  panelAc(T("h.rehber.molaModu"), [molaAlanlari(g), el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", sinif: "tam-genis", tikla: function () {
    d.gorev = g; kaydet(); panelKapat(); deckCiz(); toast(T("a.ayarMenusu.molaModuAyarlandi"));
  } })])]);
}
// Kayan bant düğmesine 1 sn basınca: yazıyı, hızı, boyutu, yeri ve rengi telefondan hızlıca değiştirme.
// Kaydedince ortak ayarlara yazılır; OBS'teki bant ve diğer cihazlar hemen güncellenir (Ekranlar → Kayan bant ile aynı ayar).
function kayanAyarPenceresi() {
  var k = JSON.parse(JSON.stringify(V.ekranlar.kayan || {}));
  if (k.kapanSure == null) k.kapanSure = 0;
  var yaziAlan = Parca.alan({ etiket: T("a.ayarMenusu.akanYazi"), tur: "cokSatir", satir: 4, enFazla: 500, yerTutucu: T("a.ayarMenusu.bandinUstundenAkacakYazi"), deger: k.yazi || "" }), yazi = yaziAlan.girdi;
  var secim = function (etiket, anahtar, liste) {
    return Parca.alan({ etiket: etiket, secenekler: liste, deger: k[anahtar], degisince: function (v) { k[anahtar] = isNaN(+v) ? v : +v; } });
  };
  var renkler = Parca.renkSecici({ deger: k.renk, degisince: function (c) { k.renk = c; } });
  panelAc(T("a.ayarMenusu.kayanBant"), [
    yaziAlan,
    el("div", { sinif: "ikili" }, [
      secim(T("a.ayarMenusu.hiz"), "hiz", [[1, T("a.ayarMenusu.yavas")], [2, T("h.genel.orta")], [3, T("a.ayarMenusu.hizli")]]),
      secim(T("h.genel.yaziBoyutu"), "boyut", [["kucuk", T("a.ayarMenusu.kucuk")], ["orta", T("h.genel.orta")], ["buyuk", T("h.genel.buyuk")]])]),
    el("div", { sinif: "ikili" }, [
      secim(T("a.ayarMenusu.yeri"), "yer", [["alt", T("a.ayarMenusu.altta")], ["ust", T("a.ayarMenusu.ustte")]]),
      secim(T("a.ayarMenusu.acildiktanSonra"), "kapanSure", [[0, T("a.ayarMenusu.kapanmasinBenKapatirim")], [30, T("a.ortak.snSonra", { sayi: 30 })], [60, T("a.ortak.dkSonra", { sayi: 1 })], [120, T("a.ortak.dkSonra", { sayi: 2 })], [300, T("a.ortak.dkSonra", { sayi: 5 })], [600, T("a.ortak.dkSonra", { sayi: 10 })]])]),
    el("div", { sinif: "alan" }, [el("span", { metin: T("a.ayarMenusu.bantRengi") }), renkler]),
    el("div", { sinif: "satir ust-bosluk" }, [Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", sinif: "tam-genis", tikla: function () {
      var hedef = V.ekranlar.kayan;
      k.yazi = yazi.value.slice(0, 500);
      ["yazi", "hiz", "boyut", "yer", "renk", "kapanSure"].forEach(function (a) { hedef[a] = k[a]; });
      // Yazı silindiyse açık bant da kapanır (boş bant gösterilmez)
      if (!String(hedef.yazi || "").trim()) hedef.acik = false;
      // Ekranlar bölümündeki taslak da aynı değerleri görsün (orada kaydedilmemiş başka değişiklik varsa ona dokunulmaz)
      if (typeof taslak !== "undefined" && taslak && taslak.kayan) ["yazi", "hiz", "boyut", "yer", "renk", "kapanSure", "acik"].forEach(function (a) { taslak.kayan[a] = hedef[a]; });
      kaydet(); panelKapat(); deckCiz();
      if (aktifBolum === "ekran" && typeof ekranAc === "function" && !ekranDegisti) ekranAc(aktifEkran);
      // Bant açıkken kaydedildiyse süre şimdi baştan başlar ("Kapanmasın" seçildiyse sayaç durur)
      var sn = +hedef.kapanSure || 0;
      if (hedef.acik) baglanti.komut("kayanBant", { acik: true, sure: sn }).catch(function () {});
      toast(!hedef.acik ? T("a.ayarMenusu.kaydedildiDugmeyeBasincaBant") : sn ? T("a.ayarMenusu.kayanBantSonraKapanir", { sure: sn < 60 ? T("a.ortak.sn", { sayi: sn }) : T("a.ortak.dk", { sayi: sn / 60 }) }) : T("a.ayarMenusu.kayanBantGuncellendi"));
    } })])
  ]);
}
// Basıldıktan sonra düğmede kısa bir onay işareti
function geriBildirim(d, metin) {
  sonBasilan = { id: d.id, metin: metin || "✓", zaman: Date.now() };
  deckCiz(); setTimeout(function () { if (sonBasilan && Date.now() - sonBasilan.zaman >= 1200) { sonBasilan = null; deckCiz(); } }, 1300);
}
function calistir(d) {
  var g = d.gorev || {}, ad = d.yazi;
  switch (g.tur) {
    case "sahne":
      // Stüdyo modu (varsayılan "önce önizlemeye"): tek dokunuş önizleme; çift dokunuş ya da önizlemedeki
      // sahneye tekrar dokunuş yayına. Çift dokunuşta OBS'ten durum henüz gelmemiş olabilir, o yüzden zaman da sayılır.
      var onizlemeye = OBS && OBS.studyo && studyoDavranis() === "onizleme";
      var simdi = Date.now(), cabuk = sonSahneTik.hedef === g.hedef && simdi - sonSahneTik.t < 700;
      var ikinci = onizlemeye && (OBS.onizleme === g.hedef || cabuk);
      sonSahneTik = ikinci ? { hedef: null, t: 0 } : { hedef: g.hedef, t: simdi };
      return komutGonder("sahne", { hedef: g.hedef, hedefUuid: g.hedefUuid || "", yer: onizlemeye ? "onizleme" : "yayin", gecis: !!ikinci },
        (onizlemeye ? (ikinci ? T("a.ayarMenusu.onizlemeYayinaAlindi") : T("a.ayarMenusu.onizlemeye")) : T("a.ayarMenusu.sahne")) + g.hedef).then(function () { geriBildirim(d); }, function () {});
    case "ses": return komutGonder("ses", { hedef: g.hedef, hedefUuid: g.hedefUuid || "" }, "Ses aç/kapat → " + g.hedef).catch(function () {});
    case "yayinDurumu": case "bilgisayarDurumu": case "saat": case "sayacGosterge": return; // göstergeler basınca bir şey yapmaz
    case "medya": return; // medya düğmesinin kendi düğmeleri ve çubuğu var (medya.js)
    case "gorevCubugu": return widgetSayfasiAc(); // görev çubuğunun kendi düğmesi var (widgetlar.js); buraya gelirse sayfayı açar
    case "gorevListesi": return; // Görevler düğmesinin maddeleri kendi düğmeleri (listeler.js); buraya sadece listesi silinmişse gelir
    case "gorevTamam": return gorevTamamla(g.hedef); // listeler.js: sıradaki maddeyi tamamlar
    case "bilgiBandi": return bantIslem(g.hedef, "degistir"); // yayin-ekranlari.js: göster / gizle
    case "sahneSes": return komutGonder("sahneSes", { hedef: g.hedef }, "Yayındaki sahnede ses aç/kapat → " + g.hedef).catch(function () {});
    case "kaynak": return komutGonder("kaynak", { hedef: g.hedef }, "Kaynak göster/gizle → " + g.hedef).catch(function () {});
    case "yayin": return komutGonder("yayin", {}, OBS && OBS.yayin ? T("a.ayarMenusu.yayinDurduruldu") : T("a.ayarMenusu.yayinBaslatildi")).catch(function () {});
    case "kayit": return komutGonder("kayit", {}, OBS && OBS.kayit ? T("a.ayarMenusu.kayitDurduruldu") : T("a.ayarMenusu.kayitBaslatildi")).catch(function () {});
    case "replay": return komutGonder("replay", {}, T("a.ayarMenusu.replayKaydedildi")).then(function () { geriBildirim(d, T("a.ayarMenusu.kaydedildi")); toast(T("a.ayarMenusu.sonAnlarKaydedildiReplay")); }, function () {});
    case "molaUzat": return komutGonder("molaUzat", {}, T("a.ayarMenusu.mola1Dk")).then(function (s) { toast(s.sayacYok ? T("a.ayarMenusu.suAnYayindaSayacli") : T("a.ayarMenusu.sayac1DakikaUzatildi")); }, function () {});
    case "molaKisalt": return komutGonder("molaKisalt", {}, T("a.ayarMenusu.mola1Dk2")).then(function (s) { toast(s.sayacYok ? T("a.ayarMenusu.suAnYayindaSayacli") : T("a.ayarMenusu.sayac1DakikaKisaltildi")); }, function () {});
    case "bantGoster": return sosyalBantGoster(); // ekranlar.js
    case "otomasyon": return otomasyonCalistir(g.hedef);
    case "makro": return makroCalistir(g.hedef, d);
    case "makroDurdur": return makroHepsiniDurdur();
    case "sesDurdur": return sesEfektiDurdur(); // makro.js
    case "sayacArti": case "sayacEksi": case "sayacSifirla": return sayimIslem(g.hedef, SAYIM_GOREV[g.tur]); // sayaclar.js
    case "sayac": return sayimIslem(g.hedef, "arti"); // tek düğmenin bölmeleri sayaclar.js sayimOlaylari'nda; buraya sadece sayacı silinmişse gelir (uyarı verir)
    case "programGecis": return programGecisAc(); // programlar.js
    case "klasorOgesi": return klasorOgesiCalistir(d); // klasor-dugmeleri.js: onaylı kısayol açılır (açıksa öne gelir)
    case "topuz": return; // sanal topuz: kendi düğmeleri var (topuz.js)
    case "tekerlek": case "kaydirici": case "dokunmatik": return; // basılmaz, çevrilir / dokunulur (makro.js → kontrolOlaylari)
    case "kayanBant": return kayanAcKapat(!(V.ekranlar.kayan || {}).acik);
    case "kesIsareti": return toast(T("a.ayarMenusu.buDugmeBasiliTutulunca")); // asıl iş panel.js'te: bas göster, bırak kapat
    case "kurguIsareti": return kurguIsaretKoy(d); // kurgu.js
    case "sayfa": return sayfayaGit(g.hedef || V.sayfalar[0].id);
    case "kisayol": return komutGonder("kisayol", { hedef: g.hedef }, "OBS kısayolu → " + g.hedef).then(function () { geriBildirim(d); }, function () {});
    case "filtre": return komutGonder("filtre", { hedef: g.hedef }, "Filtre aç/kapat → " + g.hedef).catch(function () {});
    case "gecis": return komutGonder("gecis", { hedef: g.hedef }, "Geçiş efekti → " + g.hedef).catch(function () {});
    case "sanalKamera": return komutGonder("sanalKamera", {}, T("a.ayarMenusu.sanalKameraAcKapat")).catch(function () {});
    case "studyo": return komutGonder("studyo", {}, T("a.ayarMenusu.studyoModuAcKapat")).catch(function () {});
    case "tamEkran":
      var kam = kameraBul(g.hedef);
      if (!kam) { toast(T("a.ayarMenusu.buDugmeyeKameraSecilmemis")); return; }
      return komutGonder("tamEkran", { kaynakUuid: kam.kaynakUuid }, "Tam ekran kamera → " + kam.ad).then(function () { geriBildirim(d); }, function () {});
    case "kameraKonum": return kameraKonumCalistir(d); // sahneler.js
    case "fotoAl": return komutGonder("fotoAl", {}, T("a.fotoKlip.fotoAlindi")).then(function () { geriBildirim(d, T("a.ayarMenusu.alindi")); }, function () {});
    case "klipAl": return komutGonder("klipAl", {}, T("a.fotoKlip.klipKaydediliyor")).then(function () { geriBildirim(d, T("a.ayarMenusu.kaydedildi")); }, function () {});
    case "ekranGoruntusu": return komutGonder("ekranGoruntusu", {}, T("a.ayarMenusu.ekranGoruntusuAlindi")).then(function () { geriBildirim(d, T("a.ayarMenusu.alindi")); }, function () {});
    case "coklu":
      // Mola modu sunucuda: girerken mola sahnesi + seçili mikrofonlar kapalı, tekrar basınca önceki sahne ve mikrofonlar
      if (molaMi()) return komutGonder("molaModu", {}, T("a.ayarMenusu.molaModuBitti")).then(function () { geriBildirim(d, T("a.ayarMenusu.moladanCikildi")); }, function () {});
      var mh = molaHedefi(g);
      if (!mh.sahneUuid) { toast(T("a.ayarMenusu.molaSahnesiSecilmemisDugmeye")); return; }
      return komutGonder("molaModu", mh, T("a.ayarMenusu.molaModuAcildi")).then(function () { geriBildirim(d, T("a.ayarMenusu.molaModuAcik")); }, function () {});
    default: toast(T("a.ayarMenusu.buDugmeyeGorevAtanmamis"));
  }
}
