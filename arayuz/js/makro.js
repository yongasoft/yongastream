// yongastream · makro.js · Makrolar: tanımlar ve durum (sunucudan gelir), panel düğmesinin durumu, çalıştırma, adım yazısı, kaydetme, kısayol yakalama. Öbür makro dosyaları (makro-penceresi, makro-listesi, tekerlek-kaydirici, dokunmatik-yuzey) bunları kullanır.
"use strict";
// =====================================================================
// MAKROLAR
//   Makro = adı olan bir işlem listesi (tek işlem de olabilir). Tanımlar sunucuda veri/makrolar.json'da durur, ortak ayarda değil.
//   Tanımları sadece bilgisayardaki sayfa görür ve değiştirir (sunucu telefondan gelen yazma isteğini reddeder).
//   Panelde makro düğmesi: gorev { tur: "makro", hedef: makroId }. Basınca telefon sadece makronun kimliğini gönderir;
//   ne yapılacağına sunucu, bilgisayardaki tanıma bakarak karar verir. Çalışırken tekrar basmak durdurur.
//   Durum (çalışıyor, durdu, hata) sunucudan bütün cihazlara aynı anda gelir.
//   Makro penceresi, liste, tekerlek/kaydırıcı ve dokunmatik yüzey ayrı dosyalarda (makro-penceresi, makro-listesi, tekerlek-kaydirici, dokunmatik-yuzey).
// =====================================================================
var MAKROLAR = [], makroSurum = null, makroYuklendi = false;
var makroCalisan = {}, makroSon = {}, makroSistem = { hazir: true, hata: "" };
// Makro işlemleri: sunucudaki sabit listenin (sunucu/islemler.js ISLEMLER) arayüzdeki tek karşılığı. Yeni işlem sunucuya eklenince
// buraya da bir satır: ad, düzenleyicideki grup (kat) ve simge. Sürükle-bırak düzenleyici solundaki kutuları bu listeden üretir.
var MAKRO_ISLEMLER = {
  tus: { ad: T("a.makro.klavyeKisayolu"), kat: T("a.makro.klavyeVeFare"), simge: "klavye" },
  metin: { ad: T("a.makro.hazirMetinYaz"), kat: T("a.makro.klavyeVeFare"), simge: "kalem" },
  fareTekerlek: { ad: T("a.makro.fareTekerlegi"), kat: T("a.makro.klavyeVeFare"), simge: "tekerlek" },
  ac: { ad: T("a.makro.programDosyaYaDa"), kat: T("a.makro.ac"), simge: "klasor" },
  site: { ad: T("a.makro.internetSitesiAc"), kat: T("a.makro.ac"), simge: "site" },
  anaSes: { ad: T("a.makro.bilgisayarSesi"), kat: T("a.ayarMenusu.ses"), simge: "ses" },
  mikrofon: { ad: T("a.baglanti.mikrofon"), kat: T("a.ayarMenusu.ses"), simge: "mikrofon" },
  cikis: { ad: T("a.makro.sesCikisiniDegistir"), kat: T("a.ayarMenusu.ses"), simge: "gecis" },
  programSes: { ad: T("a.makro.programSesi"), kat: T("a.ayarMenusu.ses"), simge: "mikser" },
  medya: { ad: T("a.makro.medyaTusu"), kat: T("a.ayarMenusu.ses"), simge: "oynat" },
  voicemeeter: { ad: T("h.rehber.voicemeeter"), kat: T("a.ayarMenusu.ses"), simge: "mikser" },
  sesCal: { ad: T("a.makro.sesEfektiCal"), kat: T("a.makro.sesEfekti"), simge: "nota" },
  sesDurdur: { ad: T("a.makro.sesEfektiniDurdur"), kat: T("a.makro.sesEfekti"), simge: "sesKapali" },
  bekle: { ad: T("a.makro.bekle"), kat: T("a.makro.zamanlama"), simge: "saat" }
};
// Ses efekti dosyası: uzantı listesi sunucudaki SES_UZANTILARI ile aynı (sunucu ayrıca denetler)
var SES_UZANTILARI = ["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus", "wma"];
function sesDosyasiMi(y) { var m = /\.([a-z0-9]{1,5})$/i.exec(y || ""); return !!m && SES_UZANTILARI.indexOf(m[1].toLowerCase()) >= 0; }
function dosyaAdi(y) { return String(y || "").split(/[\\/]/).pop(); }
function makroSesEfektiMi(m) { return (m.adimlar || []).some(function (a) { return a.tur === "sesCal"; }); }
var FARE_TUSLARI = { ctrl: "Ctrl", shift: "Shift", alt: "Alt" };
var MEDYA_TUSLARI = { oynat: T("a.makro.oynatDuraklat"), sonraki: T("a.makro.sonrakiParca"), onceki: T("a.makro.oncekiParca") };
var SES_ISLEMLERI = { sessiz: T("a.makro.sessizeAlAc"), ayarla: T("a.makro.seviyeVer"), artir: T("a.makro.artir"), azalt: T("a.makro.azalt") };
var SES_MODLARI = { degistir: T("a.makro.degistirAcKapat"), kapat: T("a.ayarMenusu.kapat"), ac: T("a.makro.ac") };
// Ses düğmelerinin gerçek durumu (sunucu saniyede bir okur; sadece düğmelere bağlı değerler gelir): makro kimliği → { tur, seviye, sessiz, ad }
var makroSesDurum = {};
// Ses seviyesi modundaki kaydırıcıların şu anki seviyesi (aynı yoklamadan): kontrol kimliği → konum 0…1000
var kontrolSeviye = {};
var MAKRO_EN_COK_ADIM = 30;
// Voicemeeter (4b): kurulu değilse işlem listelerinde görünmez (voicemeeter.js VM). Var olan adım yine açılır.
function vmKurulu() { return typeof VM !== "undefined" && !!VM.kurulu; }
// Bilgisayar (yerel) her şeyi yazar; Sahip telefon (tanim) makroyu düzenler ama elle dosya yolu ekleyemez (sunucu: roller.js yeniYol):
// yeni ses efekti dosyası seçilemez, "aç" adımında yol kayıtlı programlardan seçilir.
function makroYerel() { return !!(baglanti.kimlik && baglanti.kimlik.yerel); }
function makroYazar() { var k = baglanti.kimlik; return !!(k && (k.yerel || k.tanim)); }
function makroIslemGorunur(t) { return (t !== "voicemeeter" || vmKurulu()) && (t !== "sesCal" || makroYerel()); }
function kontrolSesGorunur(t) { return t !== "vmSes" || vmKurulu(); }
var VM_ISLEM_ADI = { sessiz: T("a.makro.sessizeAlAc"), ses: T("a.makro.sesDuzeyiVer"), artir: T("a.makro.artir"), azalt: T("a.makro.azalt"), yon: T("a.makro.cikisaGonderAB"), ayarYukle: T("a.makro.ayarDosyasiYukle") };
// Voicemeeter kanal seçimi: "giris:0" biçiminde (sunucu kanal numarasını Voicemeeter'ın türüne göre ayrıca denetler)
function vmKanalSecenekleri(a) {
  var l = [];
  if (typeof VM !== "undefined") {
    (VM.giris || []).forEach(function (k) { l.push(["giris:" + k.no, T("a.makro.girisAd", { ad: k.ad })]); });
    (VM.cikis || []).forEach(function (k) { l.push(["cikis:" + k.no, T("a.makro.cikisAd", { ad: k.ad + " (" + k.yol + ")" })]); });
  }
  var su = a.kanal ? a.kanal + ":" + a.no : "";
  if (su && !l.some(function (x) { return x[0] === su; })) l.unshift([su, T("a.makro.suAnYok", { ad: a.ad || T("a.makro.kanal") })]);
  return l;
}
function vmKanalAlani(a, kutu, sonra) {
  var l = vmKanalSecenekleri(a);
  if (!l.length) l = [["", T("a.makro.voicemeeterAcikDegil")]];
  var kanal = Parca.alan({ etiket: T("a.makro.kanal"), secenekler: l }), sec = kanal.girdi;
  var koy = function () {
    var p = sec.value.split(":"); if (p.length !== 2) { a.kanal = ""; return; }
    a.kanal = p[0]; a.no = +p[1];
    var k = typeof VM !== "undefined" && (VM[a.kanal] || []).filter(function (x) { return x.no === a.no; })[0];
    if (k) a.ad = k.ad;
    if (sonra) sonra();
  };
  sec.value = a.kanal ? a.kanal + ":" + a.no : l[0][0]; koy(); sec.onchange = koy;
  kutu.appendChild(kanal);
}

function makroBul(id) { return MAKROLAR.filter(function (m) { return m.id === id; })[0] || null; }
function makroYenidenCiz() {
  if (typeof deckCiz === "function") deckCiz();
  if (aktifBolum === "duzen") makroListesiCiz();
  // Kütüphane → Kendi düğmelerim: öbekler ve sahipsiz düğme sayısı makrolara bağlı
  if (aktifBolum === "duzen" && typeof dzBolum !== "undefined" && dzBolum === "kutuphane" && typeof kutuphaneAyarCiz === "function") kutuphaneAyarCiz();
  if (aktifBolum === "ayar" && ayarGrup === "tanim") makroListesiCiz();
}

baglanti.on("makrolar", function (m) {
  MAKROLAR = m.liste || []; KONTROLLER = m.kontroller || []; makroSurum = m.surum; makroYuklendi = true;
  makroYenidenCiz();
  if (aktifBolum === "duzen" && typeof dzCiz === "function") dzCiz(); // kütüphanedeki "Makrolar" grubu
});
var makroDurduZ = null;
baglanti.on("makroDurum", function (m) {
  makroCalisan = {}; (m.calisan || []).forEach(function (x) { makroCalisan[x.id] = x; });
  makroSon = m.son || {}; makroSistem = m.sistem || makroSistem;
  makroYenidenCiz();
  // "DURDU" etiketi birkaç saniye görünür, sonra kendiliğinden kalkar
  clearTimeout(makroDurduZ); makroDurduZ = setTimeout(makroYenidenCiz, 5200);
});
var makroKayitBekleyen = null;
baglanti.on("makroKayitSonuc", function (m) {
  var b = makroKayitBekleyen; makroKayitBekleyen = null;
  if (m.ok) { makroSurum = m.surum; if (b) b(null); }
  else { kayitEkle("hata", "Makro kaydedilemedi: " + m.hata); toast(m.hata); if (b) b(m.hata); }
});
baglanti.on("makroSes", function (m) { makroSesDurum = m.durum || {}; kontrolSeviye = m.kontrol || {}; makroYenidenCiz(); });
// Ses çıkış aygıtları ve ses çıkaran programlar (sadece bilgisayardaki sayfa ister; sunucu telefona vermez)
var makroSesListeBekleyen = [];
baglanti.on("makroSesListesi", function (m) {
  var l = makroSesListeBekleyen; makroSesListeBekleyen = [];
  if (m.hata) toast(m.hata);
  l.forEach(function (b) { b(m); });
});
function makroSesListesiIste(sonra) {
  if (!makroYerel()) return sonra({ aygitlar: [], programlar: [] }); // açık programlar ve aygıt listesi telefona gelmez
  makroSesListeBekleyen.push(sonra);
  if (makroSesListeBekleyen.length === 1 && !baglanti.gonder({ tip: "makroSesListesi" })) { makroSesListeBekleyen = []; toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
}

// ---- Panel düğmesinin durumu (panel.js → tusDurumu) ----
function makroDurumu(id, s) {
  var c = makroCalisan[id], son = makroSon[id];
  if (c) { s.aktif = true; s.etiket = T("a.panel.calisiyorAdim", { adim: c.adim, toplam: c.toplam }); s.gorevOzel = T("a.makro.durdurmakIcinBas"); return s; }
  if (son && son.durum === "hata") { s.etiket = T("a.makro.hata"); s.etiketTur = "kapali-e"; s.gorevOzel = son.hata; return s; }
  if (son && son.durum === "durdu" && Date.now() - son.zaman < 5000) { s.etiket = T("a.makro.durdu"); s.etiketTur = "kapali-e"; return s; }
  if (makroYuklendi && !makroBul(id)) { s.sonuk = true; s.etiket = T("a.makro.makroYok"); s.etiketTur = "kapali-e"; return s; }
  // Ses düğmesi: bilgisayardan okunan gerçek durum. Okunamadıysa hiçbir durum gösterilmez.
  var ses = makroSesDurum[id];
  if (ses) {
    if (ses.tur === "mikrofon") { s.kapali = !!ses.sessiz; s.etiket = ses.sessiz ? T("a.makro.susturuldu") : T("a.makro.acik"); s.etiketTur = ses.sessiz ? "kapali-e" : "acik-e"; }
    else if (ses.tur === "voicemeeter" && ses.yol) { s.kapali = !ses.acik; s.etiket = ses.yol + " " + (ses.acik ? T("a.makro.acikBuyuk") : T("a.makro.kapaliBuyuk")); s.etiketTur = ses.acik ? "acik-e" : "kapali-e"; }
    else if (ses.tur === "voicemeeter") { s.kapali = !!ses.sessiz; s.etiket = ses.sessiz ? T("a.makro.sessiz") : Dil.sayi(ses.db) + " dB"; s.etiketTur = ses.sessiz ? "kapali-e" : "acik-e"; }
    else if (ses.tur === "cikis") { s.etiket = ses.ad || T("a.makro.baskaCikis"); s.etiketTur = ses.ad ? "acik-e" : "kapali-e"; }
    // Windows / uygulama sesi: rozet ne olduğunu söyler (Z3-48: sadece "%100" anlaşılmıyordu)
    else { s.kapali = !!ses.sessiz; s.etiket = ses.sessiz ? T("a.makro.sessiz") : T("a.makro.sesYuzde", { yuzde: Dil.sayi(ses.seviye, 0) }); s.etiketTur = ses.sessiz ? "kapali-e" : "acik-e"; }
  }
  return s;
}

// ---- Çalıştırma (panel düğmesi) ----
function makroCalistir(id, d) {
  var ad = (makroBul(id) || {}).ad || (d && d.yazi) || T("sunucu.bolum.makro");
  return komutGonder("makro", { id: id }, "Makro: " + ad).then(function (s) {
    if (s.durdu) toast(T("a.makro.durduruluyor", { ad: ad }));
    else if (d) geriBildirim(d);
    if (s.oyun && typeof oyunUyar === "function") oyunUyar(); // öndeki program bilinen bir oyun (adı gelmez)
  }, function () {});
}
function makroHepsiniDurdur() {
  return komutGonder("makroHepsiniDurdur", {}, T("a.makro.butunMakrolarDurduruldu")).then(function (s) {
    toast(s.durdurulan ? T("a.makro.makroDurduruldu", { sayi: s.durdurulan }) : T("a.makro.calisanMakroYoktu"));
  }, function () {});
}

// ---- Ekranda adım yazısı ----
function makroBekleYazi(ms) { ms = +ms || 0; return ms < 1000 ? ms + " ms" : T("a.ortak.sn", { sayi: (ms / 1000).toLocaleString(Dil.aktif()) }); }
function makroAdimYazi(a) {
  var t = MAKRO_ISLEMLER[a.tur]; if (!t) return T("a.makro.bilinmeyenIslem");
  if (a.tur === "tus") return t.ad + ": " + (a.etiket || (a.kodlar || []).join(" + "));
  if (a.tur === "medya") return t.ad + ": " + (MEDYA_TUSLARI[a.tus] || a.tus);
  if (a.tur === "ac") return T("a.makro.acYol", { yol: a.yol });
  if (a.tur === "sesCal") return T("a.makro.sesOzet", { ad: dosyaAdi(a.yol), yuzde: a.ses != null ? a.ses : 100 });
  if (a.tur === "site") return T("a.makro.siteOzet", { adres: a.adres }) + (a.tarayici ? " (" + (typeof tarayiciAdi === "function" ? tarayiciAdi(a.tarayici) : a.tarayici) + ")" : "");
  if (a.tur === "metin") return T("a.makro.metinOzet", { metin: "" }) + (a.metin.length > 40 ? a.metin.slice(0, 40) + "…" : a.metin).replace(/\n/g, " ↵ ");
  if (a.tur === "bekle") return T("a.ortak.bekleOzet", { sure: makroBekleYazi(a.ms) });
  if (a.tur === "anaSes" || a.tur === "programSes") {
    var on = a.tur === "anaSes" ? T("a.ayarMenusu.ses") : a.program;
    if (a.islem === "sessiz") return on + ": " + SES_MODLARI[a.deger].replace(/ \(.*\)$/, "").toLocaleLowerCase(Dil.aktif());
    if (a.islem === "ayarla") return on + ": %" + a.deger;
    return on + ": " + (a.islem === "artir" ? "+" : "−") + a.deger;
  }
  if (a.tur === "voicemeeter") {
    if (a.islem === "ayarYukle") return T("a.makro.voicemeeterYukle", { ad: a.ayarAd || T("a.makro.ayar") });
    var vk = "VM " + (a.ad || T("a.makro.kanal"));
    if (a.islem === "ses") return vk + ": " + Dil.sayi(a.deger) + " dB";
    if (a.islem === "artir" || a.islem === "azalt") return vk + ": " + (a.islem === "artir" ? "+" : "−") + Dil.sayi(a.deger) + " dB";
    if (a.islem === "yon") return vk + " → " + a.yol + ": " + (SES_MODLARI[a.mod] || SES_MODLARI.degistir).replace(/ \(.*\)$/, "").toLocaleLowerCase(Dil.aktif());
    return vk + ": " + (SES_MODLARI[a.mod] || SES_MODLARI.degistir).replace(/ \(.*\)$/, "").toLocaleLowerCase(Dil.aktif());
  }
  if (a.tur === "mikrofon") return T("a.makro.mikrofonOzet", { islem: SES_MODLARI[a.mod].replace(/ \(.*\)$/, "").toLocaleLowerCase(Dil.aktif()) });
  if (a.tur === "cikis") return T("a.makro.cikisAd", { ad: (a.aygitlar || []).map(function (x) { return x.ad; }).join(" ↔ ") });
  if (a.tur === "fareTekerlek") return (a.tuslar || []).map(function (k) { return FARE_TUSLARI[k]; }).concat([T("a.makro.tekerlekOzet", { yon: (a.yon === "asagi" ? "↓" : "↑") + ((a.miktar || 1) > 1 ? " ×" + a.miktar : "") })]).join(" + ");
  return t.ad;
}
function makroOzet(m) { return m.adimlar.map(makroAdimYazi).join(" → "); }

// ---- Kaydetme (sadece bilgisayar; sunucu da ayrıca denetler) ----
// kontroller: tekerlek/kaydırıcı listesi (verilmezse şu anki liste aynen gider; sunucu ikisini birlikte kaydeder)
function makrolariGonder(liste, sonra, kontroller) {
  if (!makroYazar()) { toast(T("a.makro.makrolariBilgisayarYaDa")); return; }
  if (!makroYuklendi) { toast(T("a.makro.makrolarHenuzYuklenmediBirazdan")); return; } // boş liste kayıtlı olanın üstüne yazılmasın
  if (!baglanti.gonder({ tip: "makrolarKaydet", liste: liste, kontroller: kontroller || KONTROLLER, temel: makroSurum })) { toast(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); return; }
  makroKayitBekleyen = sonra || null;
}

// ---- Kısayol yakalama: kullanıcı tuşa basar, basılan FİZİKSEL tuşlar (KeyboardEvent.code) kaydedilir ----
var DEGISTIRICI = { ControlLeft: "Ctrl", ControlRight: T("a.makro.sagCtrl"), ShiftLeft: "Shift", ShiftRight: T("a.makro.sagShift"), AltLeft: "Alt", AltRight: "AltGr", MetaLeft: "Win", MetaRight: T("a.makro.sagWin") };
var TUS_ADLARI = { Space: T("a.makro.bosluk"), Enter: "Enter", NumpadEnter: T("a.makro.numEnter"), Escape: "Esc", Backspace: T("a.makro.geriSil"), Tab: "Tab", Delete: T("a.makro.delete"), Insert: T("a.makro.insert"),
  Home: T("a.makro.home"), End: T("a.makro.end"), PageUp: T("a.makro.pageUp"), PageDown: T("a.makro.pageDown"), ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
  CapsLock: T("a.makro.capsLock"), PrintScreen: T("a.makro.printScreen"), ScrollLock: T("a.makro.scrollLock"), NumLock: T("a.makro.numLock"), ContextMenu: T("a.makro.menu"),
  NumpadAdd: T("a.makro.num"), NumpadSubtract: T("a.makro.num2"), NumpadMultiply: T("a.makro.num3"), NumpadDivide: T("a.makro.num4"), NumpadDecimal: T("a.makro.num5") };
function tusEtiketi(e) {
  if (DEGISTIRICI[e.code]) return DEGISTIRICI[e.code];
  if (TUS_ADLARI[e.code]) return TUS_ADLARI[e.code];
  if (/^F\d+$/.test(e.code)) return e.code;
  if (/^Numpad\d$/.test(e.code)) return "Num " + e.code.slice(6);
  if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
  if (e.key && e.key.length === 1 && e.key !== " ") return e.key.toLocaleUpperCase(Dil.aktif());
  return e.code;
}
function tusYakalayici(a, degisti) {
  var dinliyor = false, basilan = [], etiketler = [];
  var kutu = Parca.dugme({ yazi: "", sinif: "tus-yakala" });
  function yaz() { kutu.textContent = dinliyor ? (etiketler.length ? etiketler.join(" + ") + " …" : T("a.makro.tusaBas")) : (a.etiket || T("a.makro.tusaBas2")); kutu.classList.toggle("ana", dinliyor); }
  function bitir() {
    dinliyor = false;
    if (basilan.length) { a.kodlar = basilan.slice(); a.etiket = etiketler.join(" + "); degisti(); }
    yaz();
  }
  kutu.onclick = function () { dinliyor = true; basilan = []; etiketler = []; yaz(); kutu.focus(); };
  kutu.addEventListener("keydown", function (e) {
    if (!dinliyor) return;
    e.preventDefault(); e.stopPropagation();
    if (e.repeat || !e.code) return;
    if (basilan.indexOf(e.code) < 0 && basilan.length < 5) { basilan.push(e.code); etiketler.push(tusEtiketi(e)); }
    if (!DEGISTIRICI[e.code]) bitir(); else yaz();
  });
  kutu.addEventListener("keyup", function (e) {
    if (!dinliyor) return;
    e.preventDefault(); e.stopPropagation();
    // Sadece Ctrl, Shift, Alt gibi tuşlara basılıp bırakıldıysa onlar kaydedilir
    if (DEGISTIRICI[e.code] && basilan.length) bitir();
  });
  kutu.addEventListener("blur", function () { if (dinliyor) { dinliyor = false; yaz(); } });
  yaz();
  // Klavyede olmayan F13–F24 (sunucu bu tuşları gönderebilir): programda kısayolu olmayan işe atanır. Basılı Ctrl/Shift/Alt yok.
  var fler = [["", T("a.makro.klavyedeOlmayanTus")]];
  for (var f = 13; f <= 24; f++) fler.push(["F" + f, "F" + f]);
  var ekAlan = Parca.alan({ etiket: T("a.makro.klavyedeOlmayanTus"), etiketGizli: true, secenekler: fler }), ek = ekAlan.girdi;
  ekAlan.classList.add("tus-ek");
  ek.value = (a.kodlar || []).length === 1 && /^F(1[3-9]|2[0-4])$/.test(a.kodlar[0]) ? a.kodlar[0] : "";
  ek.onchange = function () { if (!ek.value) return; a.kodlar = [ek.value]; a.etiket = ek.value; dinliyor = false; yaz(); degisti(); };
  kutu.addEventListener("click", function () { ek.value = ""; });
  return el("div", { sinif: "satir tus-yakala-sira" }, [kutu, ekAlan]);
}
