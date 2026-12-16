// =====================================================================
// SANAL TOPUZ (O6) — profesyonel kontrol tekerlekleri gibi: çevir = ayar, ortasına bas = işlem, iki yan düğme.
//   Panel düğmesi: gorev { tur: "topuz", hedef: "1"…"8" } (topuz numarası). Ne yapacağı bilgisayardaki profilde (sunucu/topuz.js):
//   öndeki programın profili kendiliğinden geçer, tanınmayan programda "Genel". Profilde boş topuz Genel'dekini kullanır.
//   Bütün cihazlara sadece etiketler gelir (topuzDurum: profil adı, topuzun adı, yan düğme adları); çevirme makro.js
//   kontrolOlaylari ile "topuz-N" kimliğiyle gider (tekerlekle aynı yol, aynı sınırlar). Tanımı bilgisayar ya da Sahip cihaz
//   değiştirir: topuzun adına basılı tut → listeden seç (birkaç dokunuş). Profillerin programı sadece bilgisayardan seçilir.
//   Topuz 2: atama penceresinde "Bu profilde kal" profili sabitler (öndeki program değişse de geçmez; kapatınca otomatik tanıma döner;
//   sunucu "topuzSabitle", durum bütün cihazlarda). Sahip telefonda "Kendi kısayolum" tuş listesinden seçilir (liste sunucudan:
//   topuzTanim.tuslar; sunucu ayrıca doğrular).
//   Otomatik topuz (Z8 karar 47): hazır profil gelmez. İşlevler → Programlar → programın başlığı → Akıllı tekerlek → Kur: programın kısayolları
//   "Kısayolları çek" ile aynı yoldan okunur (kisayollar.js kisayolProgramSec), artır/azalt çiftleri sırayla akıllı tekerleklere konur,
//   önizlemede "Ekle" deyince kaydedilir (sunucu doğrular). Çift bulunamayan programda boş profil eklenir.
//   Programa bağlı tekerlek (Z9 B, karar 14.12): programın profilindeki her tekerlek düğme listesinde o programın başlığı altında adıyla
//   durur (topuzKutuphaneOgeleri; kutuphane.js). Panel düğmesinin hedefi "N:<profil>"; sadece o profil etkinken (TOPUZ.profilId) çalışır,
//   değilken soluk (motorun "sönük" hâli) ve iş göndermez; sunucu da reddeder. Eski yuva düğmeleri (hedef "1"…"8") aynen.
// =====================================================================
var TOPUZ_SAYISI = 8;
var TOPUZ = { profil: "", profilId: "", sabit: false, topuzlar: {}, programlar: [] };
var TOPUZ_TANIM = null; // { surum, profiller, katalog, yerel } — sadece tanım yazabilen cihaza gelir

function topuzTanimYazar() { return !!(baglanti.kimlik && (baglanti.kimlik.yerel || baglanti.kimlik.tanim)); }
// Düzenleyici'deki "Hangi topuz" seçimi: 1…8
// Programa bağlı tekerlekler de seçilir (programın adı · tekerleğin adı)
function topuzNumaralari() {
  var l = []; for (var n = 1; n <= TOPUZ_SAYISI; n++) l.push([String(n), T("a.topuz.topuzNo", { no: n })]);
  (TOPUZ.programlar || []).forEach(function (p) { Object.keys(p.topuzlar).sort().forEach(function (k) { l.push([k + ":" + p.id, Dil.hazir(p.ad) + " · " + Dil.hazir(p.topuzlar[k].ad)]); }); });
  return l;
}
function topuzMu(d) { return (d && d.gorev || {}).tur === "topuz"; }
// Hedef: "N" (yuva) ya da "N:<profil>" (programa bağlı)
function topuzHedef(h) { var x = /^([1-8])(?::([A-Za-z0-9_-]{1,24}))?$/.exec(String(h == null ? "" : h)); return x ? { n: x[1], profil: x[2] || "" } : { n: "1", profil: "" }; }
function topuzProgrami(id) { return (TOPUZ.programlar || []).filter(function (p) { return p.id === id; })[0] || null; }
// Hedefin şu anki etiketi (t; yoksa null) ve programa bağlıysa etkin olup olmadığı (pasif: soluk, iş gitmez)
function topuzBilgi(hedef) {
  var h = topuzHedef(hedef);
  if (!h.profil) return { n: h.n, t: TOPUZ.topuzlar[h.n] || null, pasif: false, bagli: false };
  var p = topuzProgrami(h.profil);
  return { n: h.n, t: (p && p.topuzlar[h.n]) || null, pasif: !p || TOPUZ.profilId !== p.id, bagli: true, program: p };
}
// makro.js "kontrolOzet" gelince KONTROL_OZET baştan kurulur: topuzların hassasiyeti yeniden eklenir (yuvalar + programa bağlılar)
function topuzOzetEkle() {
  if (typeof KONTROL_OZET === "undefined") return;
  Object.keys(KONTROL_OZET).forEach(function (k) { if (k.indexOf("topuz-") === 0) delete KONTROL_OZET[k]; });
  var ekle = function (id, t) { KONTROL_OZET["topuz-" + id] = { tur: "tekerlek", hassasiyet: t.hassasiyet, akici: t.akici }; };
  for (var n = 1; n <= TOPUZ_SAYISI; n++) if (TOPUZ.topuzlar[n]) ekle(n, TOPUZ.topuzlar[n]);
  (TOPUZ.programlar || []).forEach(function (p) { Object.keys(p.topuzlar).forEach(function (n) { ekle(n + ":" + p.id, p.topuzlar[n]); }); });
}
var topuzProgramIz = "";
baglanti.on("topuzDurum", function (m) {
  TOPUZ = { profil: m.profil || "", profilId: m.profilId || "", sabit: !!m.sabit, topuzlar: m.topuzlar || {}, programlar: Array.isArray(m.programlar) ? m.programlar : [] };
  topuzOzetEkle(); topuzEtiketleriYaz();
  // Programların tekerlekleri değişince açık düğme listeleri yerinde güncellenir (bütün cihazlarda)
  var iz = JSON.stringify(TOPUZ.programlar.map(function (p) { return [p.id, p.ad, Object.keys(p.topuzlar).map(function (n) { return n + p.topuzlar[n].ad; })]; }));
  if (iz !== topuzProgramIz) { var ilk = !topuzProgramIz; topuzProgramIz = iz; if (!ilk && typeof kutListeleriYenile === "function") kutListeleriYenile(); }
});
// Düğme listesi (kutuphane.js): programa bağlı tekerlekler, programın adı ve (bilgisayarda) exe'siyle; Genel'inkiler yuva düğmeleriyle kalır
function topuzKutuphaneOgeleri() {
  var exe = {};
  ((TOPUZ_TANIM && TOPUZ_TANIM.profiller) || []).forEach(function (p) { exe[p.id] = (p.programlar || [])[0] || ""; });
  var l = [];
  (TOPUZ.programlar || []).forEach(function (p) {
    Object.keys(p.topuzlar).sort().forEach(function (n) {
      l.push({ yazi: Dil.hazir(p.topuzlar[n].ad), simge: "topuz", renk: Parca.palet.renk("lacivert"), w: 2, h: 3, koken: "hazir", gorev: { tur: "topuz", hedef: n + ":" + p.id },
        alt: T("a.kutuphane.programOndeyken", { ad: Dil.hazir(p.ad) }), topuzProgram: { id: p.id, ad: Dil.hazir(p.ad), exe: exe[p.id] || "" } });
    });
  });
  return l;
}
// Görevin adı (Düzenleyici, düğme penceresi): "Akıllı tekerlek 2" ya da "Photoshop · Fırça boyu"
function topuzGorevAdi(g) {
  var b = topuzBilgi(g && g.hedef);
  if (!b.bagli || !b.program) return T("a.topuz.topuzNo", { no: b.n });
  return Dil.hazir(b.program.ad) + " · " + (b.t ? Dil.hazir(b.t.ad) : T("a.topuz.topuzNo", { no: b.n }));
}
// Kaydedince önce sonuç, hemen ardından yeni tanım gelir: "sonra" yeni tanım gelince çalışır
var topuzKayitSonra = null, topuzTanimSonra = null;
baglanti.on("topuzTanim", function (m) {
  TOPUZ_TANIM = m; if (m.yerel && typeof programlarBolumuCiz === "function") programlarBolumuCiz();
  var f = topuzTanimSonra; topuzTanimSonra = null; if (f) f();
});
baglanti.on("topuzKayitSonuc", function (m) {
  var f = topuzKayitSonra; topuzKayitSonra = null;
  if (!m.ok) { toast(m.hata || T("a.topuz.kaydedilemedi")); return; }
  topuzTanimSonra = f;
});
// Profili sabitle / sabiti kaldır (id "" = otomatik tanıma)
var topuzSabitSonra = null;
baglanti.on("topuzSabitSonuc", function (m) {
  var f = topuzSabitSonra; topuzSabitSonra = null;
  if (!m.ok) { toast(m.hata || T("a.topuz.kaydedilemedi")); return; }
  if (f) f();
});
function topuzSabitle(id, sonra) {
  topuzSabitSonra = sonra || null;
  if (!baglanti.gonder({ tip: "topuzSabitle", profil: id || "" })) { topuzSabitSonra = null; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}
function topuzKaydet(profiller, sonra) {
  if (!TOPUZ_TANIM) return;
  topuzKayitSonra = sonra || null;
  if (!baglanti.gonder({ tip: "topuzKaydet", temel: TOPUZ_TANIM.surum, profiller: profiller })) { topuzKayitSonra = null; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}

// ---- Panelde görünüş: üstte "Program · ne kontrol ediyor", ortada topuz (ortası düğme), altta iki yan düğme ----
function topuzParcasi(d, genislik, yukseklik, etkin) {
  var n = String(d.gorev.hedef || "1"); // hedef: N ya da N:profil (programa bağlı)
  var etiket = el("span", { sinif: "topuz-etiket" });
  var cap = Math.max(48, Math.floor(Math.min(genislik - 16, yukseklik - 84)));
  var teker = el("span", { sinif: "teker", "aria-hidden": "true" });
  var orta = el("button", { type: "button", sinif: "topuz-orta" }); // parca-istisna: topuz kendi çizimi
  var cark = el("span", { sinif: "topuz-cark", yer: { en: cap, boy: cap } }, [teker, orta]);
  var sol = el("button", { type: "button", sinif: "topuz-yan" }), sag = el("button", { type: "button", sinif: "topuz-yan" }); // parca-istisna: topuz kendi çizimi
  var kok = el("div", { sinif: "topuz", "data-topuz": n }, [etiket, cark, el("span", { sinif: "topuz-yanlar" }, [sol, sag])]);
  topuzEtiketYaz(kok);
  if (!etkin) return kok;
  // Çevirme: tekerlekle aynı (makro.js kontrolOlaylari; kimlik "topuz-N", adım başına tık)
  // Programa bağlı tekerlek, programı önde değilken iş göndermez (pasif; sunucu da reddeder)
  kontrolOlaylari(cark, { gorev: { tur: "tekerlek", hedef: "topuz-" + n } }, teker, { ince: true, ivme: true, pasif: function () { return topuzBilgi(n).pasif; },
    yon: function (i) { topuzGeriBildirim(kok, i, null); } });
  [["bas", orta], ["sol", sol], ["sag", sag]].forEach(function (x) {
    x[1].addEventListener("pointerdown", function (e) { e.stopPropagation(); x[1].classList.add("basili"); });
    x[1].addEventListener("pointerup", function () { x[1].classList.remove("basili"); });
    x[1].addEventListener("pointercancel", function () { x[1].classList.remove("basili"); });
    x[1].onclick = function (e) { e.stopPropagation(); topuzBas(n, x[0]); };
  });
  // Atama: adına basılı tut (bilgisayar ya da Sahip cihaz)
  var tutZ = null;
  etiket.addEventListener("pointerdown", function (e) {
    e.stopPropagation();
    if (!topuzTanimYazar()) return;
    tutZ = setTimeout(function () { tutZ = null; titret(30); topuzAtamaAc(n); }, 600);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (o) { etiket.addEventListener(o, function () { clearTimeout(tutZ); tutZ = null; }); });
  etiket.addEventListener("contextmenu", function (e) { e.preventDefault(); if (topuzTanimYazar()) topuzAtamaAc(n); });
  return kok;
}
function topuzEtiketYaz(kok) {
  var b = topuzBilgi(kok.getAttribute("data-topuz")), n = b.n, t = b.t;
  var etiket = kok.querySelector(".topuz-etiket"), orta = kok.querySelector(".topuz-orta"), yan = kok.querySelectorAll(".topuz-yan");
  etiket.textContent = !t ? T("a.topuz.topuzNo", { no: n }) : TOPUZ.sabit && !b.bagli ? T("a.topuz.etiketSabit", { profil: Dil.hazir(t.kaynak), ad: Dil.hazir(t.ad) })
    : Dil.hazir(t.kaynak) + " · " + Dil.hazir(t.ad);
  kok.classList.toggle("sabit", !!(t && TOPUZ.sabit && !b.bagli));
  kok.classList.toggle("bos", !t);
  // Programa bağlı tekerlek program önde değilken: panel düğmesinin hazır "sönük" hâli (motor: .tus.sonuk), düğmeler basılmaz
  var tus = kok.closest(".tus"); if (tus && b.bagli) tus.classList.toggle("sonuk", b.pasif);
  kok.setAttribute("aria-disabled", String(b.pasif));
  orta.disabled = b.pasif;
  orta.textContent = t && t.bas ? Dil.hazir(t.bas) : "";
  orta.setAttribute("aria-label", t && t.bas ? Dil.hazir(t.bas) : T("a.topuz.ortasiEtiket", { no: n }));
  [["sol", yan[0]], ["sag", yan[1]]].forEach(function (x) {
    var a = t && t[x[0]];
    x[1].textContent = a || ""; x[1].classList.toggle("bos-yan", !a); x[1].disabled = !a || b.pasif;
    x[1].setAttribute("aria-label", a || "");
  });
}
function topuzEtiketleriYaz() { Array.prototype.forEach.call(document.querySelectorAll("[data-topuz]"), topuzEtiketYaz); }
// Çevirirken: etikette yön (+ / −) ve imlecin altındaki değer (bilgisayardan sadece sayı gelir); kısa süre sonra eski etiket döner
function topuzGeriBildirim(kok, isaret, deger) {
  var t = topuzBilgi(kok.getAttribute("data-topuz")).t, etiket = kok.querySelector(".topuz-etiket");
  if (!t || !etiket) return;
  if (isaret) kok.setAttribute("data-yon", isaret > 0 ? "arti" : "eksi");
  if (deger != null) kok.setAttribute("data-deger", String(deger));
  var yon = kok.getAttribute("data-yon"), d = kok.getAttribute("data-deger");
  etiket.textContent = (yon === "eksi" ? "− " : "+ ") + Dil.hazir(t.ad) + (d != null ? " · " + Number(d).toLocaleString(Dil.aktif()) : "");
  clearTimeout(kok._geriZ);
  kok._geriZ = setTimeout(function () { kok.removeAttribute("data-yon"); kok.removeAttribute("data-deger"); topuzEtiketYaz(kok); }, 1500);
}
baglanti.on("kontrolDeger", function (m) {
  var x = /^topuz-([1-8](?::[A-Za-z0-9_-]{1,24})?)$/.exec(String(m.id || ""));
  if (!x || typeof m.deger !== "number" || !isFinite(m.deger)) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-topuz="' + x[1] + '"]'), function (kok) { topuzGeriBildirim(kok, 0, m.deger); });
});
function topuzBas(n, dugme) {
  var b = topuzBilgi(n), t = b.t;
  if (!t || !t[dugme] || b.pasif) return;
  tik();
  komutGonder("topuz", { no: n, dugme: dugme }, T("a.topuz.topuzNo", { no: b.n })).then(function () {}, function () {});
}
// Panel düğmesinin durumu: tanım gelmiş ve bu numaraya hiçbir profilde iş yoksa sönük; programa bağlıysa programı önde değilken sönük
function topuzDurumu(g, s) { var b = topuzBilgi(g.hedef); if (b.bagli ? b.pasif : (!b.t && TOPUZ.profil)) s.sonuk = true; return s; }

// ---- Atama penceresi: bu topuz, şu an öndeki programın profilinde (profil değiştirilebilir) ----
function topuzProfilBul(liste, id) { return liste.filter(function (p) { return p.id === id; })[0] || null; }
function topuzAtamaAc(n, profilId) {
  if (!TOPUZ_TANIM) { toast(T("a.topuz.topuzTanimlariHenuzGelmedi")); return; }
  var hd = topuzHedef(n); n = hd.n; profilId = profilId || hd.profil; // programa bağlı tekerlek: kendi profilinde açılır
  var taslak = JSON.parse(JSON.stringify(TOPUZ_TANIM.profiller));
  var p = topuzProfilBul(taslak, profilId || TOPUZ.profilId) || topuzProfilBul(taslak, "genel");
  var kat = TOPUZ_TANIM.katalog || {};
  var govde = el("div");
  function kaydetKapat() { topuzKaydet(taslak, function () { kaydedildi(T("a.topuz.kaydedildi")); panelKapat(); }); }
  function ciz() {
    govde.textContent = "";
    var x = p.topuzlar[n] || null;
    govde.appendChild(Parca.alan({ etiket: T("a.topuz.profil"), secenekler: taslak.map(function (q) { return [q.id, Dil.hazir(q.ad)]; }), deger: p.id,
      degisince: function (v) { p = topuzProfilBul(taslak, v) || p; ciz(); } }));
    // Sabitle: bu profil öndeki programa bakılmadan çalışsın (hemen kaydedilir)
    var sabitId = p.id;
    govde.appendChild(Parca.anahtar({ yazi: T("a.topuz.buProfildeKal"), acik: TOPUZ_TANIM.sabit === p.id, degisince: function (acik) {
      topuzSabitle(acik ? sabitId : "", function () { toast(acik ? T("a.topuz.profilSabitlendi") : T("a.topuz.otomatikProfil")); });
    } }));
    // Çevirince: hazır ayarlar (bu programınkiler + Genel), bir dokunuşla
    var secenek = [];
    var ekle = function (a) { if (!secenek.some(function (s) { return s.ad === a.ad; })) secenek.push(a); };
    if (p.hazir && kat[p.hazir]) kat[p.hazir].ayarlar.forEach(ekle);
    Object.keys(p.topuzlar).forEach(function (k) { ekle(p.topuzlar[k]); }); // programdan kurulan profilin kendi ayarları (yer değiştirmek için)
    if (kat.genel) kat.genel.ayarlar.forEach(ekle);
    var secenekler = (p.id !== "genel" ? [["", T("a.topuz.genelDekiGibi")]] : []).concat(secenek.map(function (a) { return [a.ad, Dil.hazir(a.ad)]; }));
    if (x && !secenek.some(function (a) { return a.ad === x.ad; })) secenekler.push([x.ad, Dil.hazir(x.ad)]); // elle kurulmuş (eski) atama
    var liste = Parca.secim({ etiket: T("a.topuz.cevirince"), sinif: "topuz-secenekler", secenekler: secenekler, deger: x ? x.ad : "", degisince: function (v) {
      if (!v) { delete p.topuzlar[n]; ciz(); return; }
      var a = secenek.filter(function (q) { return q.ad === v; })[0]; if (!a) return;
      var eski = p.topuzlar[n] || {};
      p.topuzlar[n] = { ad: a.ad, arti: a.arti, eksi: a.eksi, is: a.is || null, hassasiyet: a.hassasiyet || 30,
        bas: eski.bas !== undefined ? eski.bas : { ad: T("a.topuz.onayla"), islem: { tur: "tus", kodlar: ["Enter"], etiket: "Enter" } },
        sol: eski.sol || null, sag: eski.sag || null };
      ciz();
    } });
    govde.appendChild(el("div", { sinif: "alan" }, [el("span", { metin: T("a.topuz.cevirince") }), liste]));
    if (x) {
      govde.appendChild(Parca.kaydirici({ etiket: T("a.topuz.hassasiyet"), min: 10, max: 180, adim: 5, deger: x.hassasiyet || 30,
        yazi: function (v) { return v + "°"; }, degisince: function (v) { x.hassasiyet = v; } }));
      [["bas", T("a.topuz.ortasi")], ["sol", T("a.topuz.solDugme")], ["sag", T("a.topuz.sagDugme")]].forEach(function (y) { govde.appendChild(topuzDugmeAlani(x, y[0], y[1], p, kat)); });
    }
    govde.appendChild(el("div", { sinif: "satir topuz-alt" }, [Parca.dugme({ yazi: T("a.ayarMenusu.kaydet"), tur: "ana", tikla: kaydetKapat })]));
  }
  ciz();
  panelAc(T("a.topuz.topuzNo", { no: n }), govde);
}
// Düğme işlemi: Yok · Onayla (Enter) · programın hazır düğmeleri · makrolar · (bilgisayarda) kendi kısayolu
function topuzDugmeAlani(x, yer, etiket, p, kat) {
  var hazir = [["", T("a.bolunmus.yok")], ["h:onayla", T("a.topuz.onayla")]];
  var dugmeler = {};
  [p.hazir && kat[p.hazir], kat.genel].forEach(function (k) { if (k && k.dugmeler) Object.keys(k.dugmeler).forEach(function (a) { dugmeler["h:" + a + ":" + k.ad] = k.dugmeler[a]; }); });
  Object.keys(dugmeler).forEach(function (a) { hazir.push([a, Dil.hazir(dugmeler[a].ad)]); });
  (typeof MAKROLAR !== "undefined" ? MAKROLAR : []).forEach(function (m) { hazir.push(["m:" + m.id, T("a.topuz.makroAd", { ad: m.ad })]); });
  hazir.push(["k", T("a.topuz.kendiKisayolum")]);
  var simdi = x[yer];
  var deger = !simdi ? "" : simdi.islem.tur === "makro" ? "m:" + simdi.islem.id
    : simdi.ad === "Onayla" && (simdi.islem.kodlar || []).join() === "Enter" ? "h:onayla" // dil-tr (kayıttaki hazır ad; gösterilirken Dil.hazir)
    : (Object.keys(dugmeler).filter(function (a) { return dugmeler[a].ad === simdi.ad; })[0] || "k");
  if (!hazir.some(function (h) { return h[0] === deger; })) hazir.push([deger, Dil.hazir(simdi.ad)]);
  var kutu = el("div", { sinif: "topuz-dugme-alan" });
  function ciz() {
    kutu.textContent = "";
    kutu.appendChild(Parca.alan({ etiket: etiket, secenekler: hazir, deger: deger, degisince: function (v) {
      deger = v;
      if (!v) x[yer] = null;
      else if (v === "h:onayla") x[yer] = { ad: T("a.topuz.onayla"), islem: { tur: "tus", kodlar: ["Enter"], etiket: "Enter" } };
      else if (v.indexOf("m:") === 0) { var m = makroBul(v.slice(2)); x[yer] = { ad: (m ? m.ad : T("sunucu.bolum.makro")).slice(0, 16), islem: { tur: "makro", id: v.slice(2) } }; }
      else if (v === "k") x[yer] = { ad: T("sunucu.bolum.kisayollar"), islem: { tur: "tus", kodlar: [] } };
      else x[yer] = JSON.parse(JSON.stringify(dugmeler[v]));
      ciz();
    } }));
    if (deger === "k" && x[yer] && x[yer].islem.tur === "tus") {
      var a = x[yer];
      kutu.appendChild(Parca.alan({ etiket: T("a.topuz.dugmeninAdi"), deger: a.ad, enFazla: 16, degisince: function (v) { a.ad = v.trim().slice(0, 16) || T("sunucu.bolum.kisayollar"); } }));
      // Tuşa basarak kaydetme klavyesi olan cihazda (bilgisayar); telefonda tuş listesi (Topuz 2)
      if (baglanti.kimlik && baglanti.kimlik.yerel) kutu.appendChild(tusYakalayici(a.islem, function () {}));
      else if (TOPUZ_TANIM && TOPUZ_TANIM.tuslar) kutu.appendChild(topuzTusSecici(a.islem, TOPUZ_TANIM.tuslar));
    }
  }
  ciz();
  return kutu;
}

// ---- Telefonun tuş listesi: Ctrl / Shift / Alt + tek tuş (liste sunucudan; sunucu kaydederken yine doğrular) ----
function topuzTusAdi(kod) { return (typeof TUS_ADLARI !== "undefined" && TUS_ADLARI[kod]) || kod; }
function topuzTusSecici(a, liste) {
  var kodlar = (a.kodlar || []).slice(), karakter = a.karakter || "";
  var secili = function (d) { return kodlar.indexOf(d) >= 0; };
  var asil = karakter ? "k:" + karakter : (kodlar.filter(function (k) { return liste.degistirici.indexOf(k) < 0; }).map(function (k) { return "t:" + k; })[0] || "");
  function yaz() {
    var d = liste.degistirici.filter(secili);
    if (!asil) return;
    var tus = asil.slice(2);
    a.kodlar = asil[0] === "t" ? d.concat([tus]) : d;
    if (asil[0] === "k") a.karakter = tus; else delete a.karakter;
    a.etiket = d.map(function (x) { return (typeof DEGISTIRICI !== "undefined" && DEGISTIRICI[x]) || x; })
      .concat([asil[0] === "k" ? tus.toLocaleUpperCase(Dil.aktif()) : topuzTusAdi(tus)]).join(" + ");
  }
  var degler = liste.degistirici.map(function (d) {
    return Parca.onayKutusu({ yazi: (typeof DEGISTIRICI !== "undefined" && DEGISTIRICI[d]) || d, isaretli: secili(d), degisince: function (v) {
      kodlar = kodlar.filter(function (k) { return k !== d; }); if (v) kodlar.push(d); yaz();
    } });
  });
  var secenekler = [
    { grup: T("a.topuz.tusGrubuAdli"), secenekler: liste.adli.map(function (k) { return ["t:" + k, topuzTusAdi(k)]; }) },
    { grup: T("a.topuz.tusGrubuHarf"), secenekler: liste.karakter.map(function (c) { return ["k:" + c, c.toLocaleUpperCase(Dil.aktif())]; }) }];
  var tusAlan = Parca.alan({ etiket: T("a.topuz.tus"), secenekler: [["", T("a.topuz.tusSec")]].concat(secenekler), deger: asil, degisince: function (v) { asil = v; yaz(); } });
  return el("div", { sinif: "topuz-tus-secici" }, [el("div", { sinif: "satir" }, degler), tusAlan]);
}

// ---- Profiller İşlevler → Programlar'da (KD S6a; programlar-bolumu.js): programın başlığında Düzenle / Sil / Kur, Genel kendi öbeğinde ----
function topuzProfilSil(p) {
  onayIste(T("a.topuz.profiliSil"), T("a.topuz.profiliSilMetin", { ad: Dil.hazir(p.ad) }), T("a.ayarPanelleri.sil"), function () {
    topuzKaydet(TOPUZ_TANIM.profiller.filter(function (q) { return q.id !== p.id; }), function () { toast(T("a.parcalar.silindi")); });
  });
}

// ---- Otomatik topuz: programın kısayol listesinden (kisayolListesi) profil ----
// Artır/azalt çifti olan işler (is.cift + is.yon) liste sırasıyla akıllı tekerlek 1, 2, 3…; önce programın kendi işleri, sonra ortak
// kısayollar. Özel okuyuculu programda iş kimliği de yazılır: tuş basılırken programın kısayol dosyasından yeniden okunur.
function topuzKisayoldanKur(l) {
  var ciftler = {}, sira = [], parca = l.ozel ? String(l.id || "").split(":")[0] : "";
  (l.kategoriler || []).forEach(function (k) { k.isler.forEach(function (is) {
    if (!is.cift || (is.yon !== "arti" && is.yon !== "eksi") || !(is.kodlar.length || is.karakter)) return;
    var c = ciftler[is.cift];
    if (!c) { c = ciftler[is.cift] = { ad: (l.ciftler && l.ciftler[is.cift]) || is.ad }; sira.push(is.cift); }
    if (!c[is.yon]) c[is.yon] = is;
  }); });
  var islem = function (is) { if (!is) return null; var i = { tur: "tus", kodlar: is.kodlar.slice(), etiket: is.etiket }; if (is.karakter) i.karakter = is.karakter; return i; };
  var topuzlar = {}, adlar = {};
  // Aynı adlı ikinci çift atlanır (programın kendi "Geri al / yinele"si varken ortak kısayoldaki)
  sira = sira.filter(function (a) { var ad = String(ciftler[a].ad).toLocaleLowerCase(Dil.aktif()); if (adlar[ad]) return false; adlar[ad] = 1; return true; });
  sira.slice(0, TOPUZ_SAYISI).forEach(function (a, i) {
    var c = ciftler[a], x = { ad: String(c.ad).slice(0, 30), arti: islem(c.arti), eksi: islem(c.eksi), hassasiyet: 30,
      bas: { ad: T("a.topuz.onayla"), islem: { tur: "tus", kodlar: ["Enter"], etiket: "Enter" } }, sol: null, sag: null };
    var ozelMi = function (is) { return is && is.kaynak === "ozel"; };
    if (parca && (ozelMi(c.arti) || ozelMi(c.eksi))) x.is = { parca: parca, arti: ozelMi(c.arti) ? c.arti.id : "", eksi: ozelMi(c.eksi) ? c.eksi.id : "" };
    topuzlar[String(i + 1)] = x;
  });
  return topuzlar;
}
function topuzProgramdanOnizle(p, l) {
  if (!TOPUZ_TANIM) { toast(T("a.topuz.topuzTanimlariHenuzGelmedi")); return; }
  if (TOPUZ_TANIM.profiller.some(function (q) { return q.programlar.indexOf(String(l.exe || "").toLowerCase()) >= 0; })) { toast(T("a.topuz.buPrograminProfiliZaten")); return; }
  var topuzlar = topuzKisayoldanKur(l), no = Object.keys(topuzlar);
  var icerik = no.length ? no.map(function (n) {
    var x = topuzlar[n];
    return Parca.satir({ simge: "topuz", ad: T("a.topuz.topuzNo", { no: n }) + " · " + Dil.hazir(x.ad),
      alt: [x.arti && x.arti.etiket, x.eksi && x.eksi.etiket].filter(Boolean).join(" · ") });
  }) : [Parca.bos({ simge: "topuz", baslik: T("a.topuz.kisayolBulunamadi") })];
  Parca.pencere({ baslik: l.ad || p.ad, genis: true, sinif: "ks-pencere topuz-otomatik", icerik: [el("div", { sinif: "ks-liste" }, icerik)],
    dugmeler: [{ yazi: T("a.ayarMenusu.vazgec") }, { yazi: T("a.ekranlar.ekle"), tur: "ana", kapatma: false, tikla: function (kapat) {
      var liste = JSON.parse(JSON.stringify(TOPUZ_TANIM.profiller));
      liste.push({ id: yeniId(), ad: String(l.kisaAd || l.ad || p.ad).slice(0, 30), programlar: [l.exe], topuzlar: topuzlar });
      topuzKaydet(liste, function () { kaydedildi(T("a.topuz.kaydedildi")); kapat(); });
    } }] });
}
