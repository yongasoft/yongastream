// Tıklama bekçisinin "Kısayolları çek" / program seçme penceresi senaryosu (kart Z9 A; karar 14.12 gece).
//   KS-1  bilgisayar, 1366 ve dar pencere: İşlevler → Programlar → "Program ekle" ve programın başlığında Akıllı tekerlek → Kur
//         (aynı pencere; KD S6a, eskiden Makrolar'daki "Kısayolları çek" ve "Yeni profil"): arama kutusu satırı doldurur, "Yeniden tara" simge boyunda yanında, liste altında; tarama sırasında Vazgeç
//         pencereyi kapatır. Program seçilince: hiç seçim yokken Ekle'nin neden kapalı olduğu ekranda yazar, Ekle kaydırmadan görünür
//         (pencerenin içinde, üstünde başka şey yok); kategori satırındaki "Hepsi" seçiliyken motorun seçili hâlinde (.hap-secili),
//         bırakınca değil; açılır oklar motorun tek okuyla (katlama okuyla aynı çizim), düz ok (asagi) kalmadı; bütün details/summary
//         özetleri (Rehber, kütüphane grupları, ayar menüsü…) de aynı okla, tarayıcı üçgeni ya da yazı oku yok (karar 14.12).
//         Ek: tarama sürerken bağlantı kopup arayüz dosyaları değişmiş olarak geri gelse de pencere açık kalır, liste gelir (yavasDene).
//   KD-S6a bilgisayar: İşlevler → Programlar sayfası (aşağıda, kds6a). Deneme verisi kurar ve sonunda geri alır.
// KS senaryoları kopya ortamdadır; hiçbir şey eklenmez (Ekle'ye sadece seçim yokken basılır).
const fs = require("fs"), path = require("path");
const { uyu } = require("./pencere-ortak.cjs");
// TIKLAMA_RESIM=<klasör> verilirse ölçülen pencerelerin görüntüsü oraya yazılır (göze bakmak için; bekçi resme bakmaz)
async function resim(k, ad) {
  if (!process.env.TIKLAMA_RESIM) return;
  const tema = await k.js(`document.documentElement.dataset.tema || document.documentElement.className`);
  fs.writeFileSync(process.env.TIKLAMA_RESIM + "/ks1-" + (tema + "-" + ad).replace(/[^a-z0-9]+/gi, "_").slice(-60) + ".png", (await k.durum().p.webContents.capturePage()).toPNG());
}

async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}
const PERDE = `[].slice.call(document.querySelectorAll(".onay-perde")).filter(function (p) { return p.querySelector(".ks-pencere"); }).pop()`;
const KAPAT = `(function () { [].slice.call(document.querySelectorAll(".onay-perde")).forEach(function (x) { if (x.kapat) x.kapat(); }); return true; })()`;
// Arama satırının ölçüsü: kutu, düğme, satır ve listenin yeri
const UST_OLC = `(function () { var p = ${PERDE}; if (!p) return null; var u = p.querySelector(".ks-ust"), a = u && u.querySelector(".alan"), d = u && u.querySelector(".dugme"),
  g = a && a.querySelector("input"), l = p.querySelector(".ks-liste"); if (!u || u.hidden || !d) return null;
  var r = function (e) { var x = e.getBoundingClientRect(); return { x: Math.round(x.left), y: Math.round(x.top), w: Math.round(x.width), h: Math.round(x.height), alt: Math.round(x.bottom) }; };
  return { ust: r(u), alan: r(a), girdi: r(g), dugme: r(d), liste: r(l) }; })()`;
function ustIyi(o) {
  if (!o) return "arama satırı yok";
  const n = [];
  if (o.dugme.w > o.dugme.h * 1.3 || o.dugme.h > o.girdi.h * 1.5) n.push(`düğme simge boyunda değil (${o.dugme.w}×${o.dugme.h}, kutu ${o.girdi.h})`);
  if (o.alan.w + o.dugme.w < o.ust.w * 0.9 || o.dugme.w > o.ust.w * 0.25) n.push(`arama kutusu satırı doldurmuyor (kutu ${o.alan.w}, düğme ${o.dugme.w}, satır ${o.ust.w})`);
  if (Math.abs((o.dugme.y + o.dugme.h / 2) - (o.girdi.y + o.girdi.h / 2)) > 3) n.push("düğme kutuyla aynı çizgide değil");
  if (o.liste.y < o.ust.alt - 1) n.push("liste arama satırının altında değil");
  return n.length ? n.join("; ") : true;
}

async function pencereDene(k, ad, ac) {
  await k.js(KAPAT);
  if ((await ac()) !== true) return ad + ": pencere açılamadı";
  if (!(await bekle(k, `${PERDE} && ${PERDE}.querySelector(".ks-liste .p-satir")`, 16000))) return ad + ": program listesi gelmedi (" + (await k.js(`(${PERDE} || {}).textContent || ("pencere yok; perdeler: " + [].map.call(document.querySelectorAll(".onay-perde"), function (p) { return p.textContent.slice(0, 40); }).join(" / ") + "; yazılar: " + [].map.call(document.querySelectorAll("[class*=bildirim]"), function (p) { return p.textContent.slice(0, 60); }).join(" / "))`)).slice(0, 300) + ")";
  const o = await k.js(UST_OLC), iyi = ustIyi(o);
  k.adim(`KS-1 ${ad}: arama tam satır, Yeniden tara simge boyunda`, iyi === true, JSON.stringify(o));
  await resim(k, ad);
  if (iyi !== true) return ad + ": " + iyi;
  // Yeniden tara → hemen Vazgeç: pencere kapanır
  if ((await k.tikla(`$${PERDE}.querySelector(".ks-ust .dugme")`)) !== "tamam") return ad + ": Yeniden tara'ya basılamadı";
  const vaz = `[].slice.call(${PERDE}.querySelectorAll(".dugme")).filter(function (b) { return b.textContent.trim() === T("a.ayarMenusu.vazgec"); })[0]`;
  if ((await k.tikla(`$${vaz}`)) !== "tamam") return ad + ": tarama sırasında Vazgeç'e basılamadı";
  const kapandi = await bekle(k, `!${PERDE}`, 1000);
  k.adim(`KS-1 ${ad}: tarama sırasında Vazgeç pencereyi kapatır`, kapandi);
  return kapandi ? true : ad + ": Vazgeç pencereyi kapatmadı";
}

// Uzun tarama sırasında kopan bağlantı (Z9 A Ek, karar 14.12 gece: "tamamlandı demek yerine pencereyi kapatıyor; tekrar açınca liste
// gelmiş"): istek 7 sn geç gönderilir (soğuk diskteki tarama gibi); bu sırada bağlantı kopar ve program açıldıktan sonra arayüz dosyaları
// değişmiş olarak yeniden bağlanır (gerçekte: ana iş meşgulken canlılık yoklaması programın penceresini kesiyordu, sayfa yenileniyordu).
// Pencere açık kalmalı, liste gelmeli. Sonunda bağlantının arayüz kodu ve bekleyen yenileme eski hâline döner.
async function yavasDene(k, ad, ac) {
  await k.js(KAPAT);
  await k.js(`(function () { if (!window.__ksGonder) { window.__ksGonder = baglanti.gonder; window.__ksKod = baglanti.arayuzKod; baglanti.gonder = function (m) {
    if (m && m.tip === "kisayolProgramlari") { setTimeout(function () { window.__ksGonder.call(baglanti, m); }, 7000); return true; }
    return window.__ksGonder.apply(baglanti, arguments); }; } return true; })()`);
  try {
    if ((await ac()) !== true) return ad + ": pencere açılamadı";
    const iz = [];
    await uyu(1500);
    await k.js(`(function () { baglanti.arayuzKod = 1; baglanti.kodlaEslestir(""); return true; })()`);
    for (let i = 0; i < 26; i++) { iz.push(await k.js(`${PERDE} ? (${PERDE}.querySelector(".ks-liste .p-satir") ? "L" : "+") : "-"`)); if (iz[iz.length - 1] === "L") break; await uyu(500); }
    if (iz[iz.length - 1] !== "L") { const l = await bekle(k, `${PERDE} && ${PERDE}.querySelector(".ks-liste .p-satir")`, 6000); iz.push(l ? "L" : (await k.js(`${PERDE} ? "+" : "-"`))); }
    const iyi = iz[iz.length - 1] === "L" && !iz.includes("-");
    k.adim(`KS-1 ${ad}: tarama sırasında bağlantı kopsa da pencere açık, tarama bitince liste dolu`, iyi, iz.join(""));
    return iyi ? true : ad + ": uzun taramada pencere " + (iz.includes("-") ? "kapandı" : "dolmadı") + " (" + iz.join("") + ")";
  } finally {
    await k.js(`(function () { if (window.__ksGonder) { baglanti.gonder = window.__ksGonder; delete window.__ksGonder; }
      if (baglanti.yenileZ) { clearInterval(baglanti.yenileZ); baglanti.yenileZ = null; } if (window.__ksKod) baglanti.arayuzKod = window.__ksKod; return true; })()`);
    await bekle(k, `baglanti.kimlik && baglanti.kimlik.yerel`, 8000);
  }
}

// Program seçilince açılan iş seçme penceresi
const SEC = `[].slice.call(document.querySelectorAll(".onay-perde .ks-pencere")).filter(function (k) { return k.querySelector(".ks-sebep"); }).pop()`;
const EKLE = `[].slice.call(${SEC}.querySelectorAll(":scope > .satir > .dugme.ana")).pop()`;
const KATLA_OK = "M9 6l6 6-6 6";
async function secimDene(k) {
  await k.js(KAPAT);
  await k.js(`(function () { kisayolProgramSec(T("a.kisayollar.kisayollariCek"), kisayolSecimPenceresi); return true; })()`);
  if (!(await bekle(k, `${PERDE} && ${PERDE}.querySelector(".ks-liste .p-satir")`, 16000))) return "program listesi gelmedi";
  // Kısayol dosyası okunabilen (özel) program varsa o, yoksa ilk program
  const satir = `(function () { var l = [].slice.call(${PERDE}.querySelectorAll(".ks-liste > .p-satir")); return l[0]; })()`;
  if ((await k.tikla(`$${satir}`)) !== "tamam") return "programa basılamadı";
  if (!(await bekle(k, SEC, 16000))) return "iş seçme penceresi açılmadı";
  const n = [];
  const ilk = await k.js(`(function () { var s = ${SEC}, e = ${EKLE}, y = s.querySelector(".ks-sebep"), r = e.getBoundingClientRect(), kr = s.getBoundingClientRect();
    var ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { sebep: y && !y.hidden && y.getClientRects().length ? y.textContent.trim() : "", kapali: e.getAttribute("aria-disabled") === "true" || e.disabled,
      gorunur: r.bottom <= Math.min(innerHeight, kr.bottom) + 1 && r.top >= kr.top && !!ust && (ust === e || e.contains(ust)), alt: Math.round(r.bottom), pencere: innerHeight }; })()`);
  k.adim("KS-1 seçim yokken Ekle kapalı ve nedeni ekranda yazıyor", ilk.kapali && !!ilk.sebep, JSON.stringify(ilk));
  if (!ilk.kapali || !ilk.sebep) n.push("Ekle'nin kapalı nedeni yazmıyor: " + JSON.stringify(ilk));
  k.adim("KS-1 Ekle kaydırmadan görünür", ilk.gorunur, JSON.stringify(ilk));
  if (!ilk.gorunur) n.push("Ekle kaydırmadan görünmüyor: " + JSON.stringify(ilk));
  // "Hepsi": seçince seçili hâl, bırakınca değil; seçim olunca neden yazısı gider
  const HEPSI = `${SEC}.querySelector(".p-acilir-bas .dugme")`;
  if ((await k.tikla(`$${HEPSI}`)) !== "tamam") return "Hepsi'ye basılamadı";
  await uyu(150);
  const h1 = await k.js(`({ secili: ${HEPSI}.classList.contains("hap-secili") && ${HEPSI}.getAttribute("aria-pressed") === "true", zemin: getComputedStyle(${HEPSI}).backgroundColor,
    sebep: (function () { var y = ${SEC}.querySelector(".ks-sebep"); return !!(y && !y.hidden && y.getClientRects().length); })(), kapali: ${EKLE}.getAttribute("aria-disabled") === "true" })`);
  await resim(k, "secim " + (await k.js("innerWidth")));
  if ((await k.tikla(`$${HEPSI}`)) !== "tamam") return "Hepsi'ye ikinci kez basılamadı";
  await uyu(150);
  const h2 = await k.js(`({ secili: ${HEPSI}.classList.contains("hap-secili") || ${HEPSI}.getAttribute("aria-pressed") === "true", zemin: getComputedStyle(${HEPSI}).backgroundColor })`);
  const hIyi = h1.secili && !h1.sebep && !h1.kapali && !h2.secili && h1.zemin !== h2.zemin;
  k.adim("KS-1 Hepsi seçiliyken seçili hâlde, bırakınca değil; seçim olunca Ekle açık", hIyi, JSON.stringify({ h1, h2 }));
  if (!hIyi) n.push("Hepsi seçili hâli: " + JSON.stringify({ h1, h2 }));
  // Oklar: açılır satırların oku katlama okuyla aynı çizim; düz ok yok
  const ok = await k.js(`(function () { var d = [].slice.call(document.querySelectorAll(".p-acilir-ok svg path, .p-katla svg path")).map(function (p) { return p.getAttribute("d"); });
    // Açılır özetler (details/summary; Makrolar program öbekleri, kütüphane grupları, Rehber, ayar menüsü…): hepsinde motorun oku,
    // tarayıcı üçgeni ya da yazı oku (::before/::after "›") yok (karar 14.12 "oklar global")
    var oz = [].slice.call(document.querySelectorAll("details > summary")), ozYanlis = oz.filter(function (s) {
      var dis = function (p) { var c = getComputedStyle(s, p).content; return c && c !== "none" && c !== "normal"; };
      return !s.querySelector(":scope > .p-acilir-ok") || getComputedStyle(s).display === "list-item" || dis("::before") || dis("::after");
    }).map(function (s) { return (s.textContent || "").trim().slice(0, 30) || s.className; });
    return { sayi: d.length, ozet: oz.length, ozYanlis: ozYanlis.slice(0, 8), farkli: d.filter(function (x) { return x !== ${JSON.stringify(KATLA_OK)}; }) }; })()`);
  const okIyi = ok.sayi > 0 && ok.ozet > 0 && !ok.ozYanlis.length && !ok.farkli.length;
  k.adim("KS-1 açılır oklar motorun tek okuyla (" + ok.sayi + " ok)", okIyi, JSON.stringify(ok));
  if (!okIyi) n.push("başka ok çizimi var: " + JSON.stringify(ok));
  return n.length ? n.join(" | ") : true;
}

// KD S6a: pencereler İşlevler → Programlar'dan açılır. Kur için kurulu olmayan bir deneme programının başlığı (bu oturumda, veriye
// yazılmaz) açılır: program listede olmadığından bütün liste gelir (aynı pencere).
const KS1_HAZIRLA = `(function () { bolumAc("duzen", true); dzBolumAc("programlar"); PB_EKLENEN["ks1-yok.exe"] = "Ks1 deneme"; PB_ACIK["ks1-yok.exe"] = true; programlarBolumuCiz(); return true; })()`;
const KS1_TEMIZLE = `(function () { PB_EKLENEN = {}; PB_ACIK = {}; programlarBolumuCiz(); return true; })()`;
const KS1_DUGME = {
  "Program ekle": `document.querySelector("#dzProgramlar .pb-ekle")`,
  "Kur": `[].slice.call(document.querySelectorAll('#dzProgramlar [data-program="ks1-yok.exe"] .dugme')).filter(function (b) { return b.textContent.trim() === T("h.genel.kur"); })[0]` };
async function ks1(k) {
  const neden = [];
  // Pencere sadece bilgisayardaki sayfada açılır: ilk turda kimlik gelmeden basılırsa açılmaz (bekçinin zamanlaması)
  if (!(await bekle(k, `baglanti.kimlik && baglanti.kimlik.yerel`, 8000))) return "bilgisayar kimliği gelmedi";
  try {
    for (const [w, h] of [[1366, 768], [820, 640]]) {
      await k.olcu(w, h); await uyu(300);
      await k.js(KS1_HAZIRLA);
      await uyu(700); // boyut yeni değişti: yerleşim oturmadan basılırsa başka düğmeye denk gelir (ilk turda "Yeni makro" açılıyordu)
      await k.yardimci();
      if (!(await bekle(k, KS1_DUGME["Program ekle"], 4000))) { neden.push(w + ": Program ekle düğmesi yok"); continue; }
      const a = await pencereDene(k, w + " Program ekle", async () => (await k.tikla(`$${KS1_DUGME["Program ekle"]}`)) === "tamam");
      if (a !== true) neden.push(a);
      const b = await pencereDene(k, w + " Kur", async () => {
        await k.js(KS1_HAZIRLA);
        if (!(await bekle(k, KS1_DUGME.Kur, 4000))) return false;
        await uyu(300); // satırın düğmesi (dar pencerede alta geçer) yerine otursun
        return (await k.tikla(`$${KS1_DUGME.Kur}`)) === "tamam";
      });
      if (b !== true) neden.push(b);
      const c = await secimDene(k);
      if (c !== true) neden.push(w + ": " + c);
      if (w === 1366) {
        for (const ad of ["Program ekle", "Kur"]) {
          const y = await yavasDene(k, w + " " + ad, async () => { await k.js(KS1_HAZIRLA); return (await k.tikla(`$${KS1_DUGME[ad]}`)) === "tamam"; });
          if (y !== true) neden.push(y);
        }
      }
    }
  } finally {
    await k.js(KAPAT);
    await k.js(KS1_TEMIZLE);
    await k.olcu(1366, 900); await uyu(200);
  }
  return neden.length ? neden.join(" | ") : true;
}

// KS-2 (Z9 A Ek, karar 14.12 gece: "Başlat menüsündeki programların simgeleri gelmiyor"): İşlevler → Programlar → Başlat listesi
// öbeğinde (KD S6a) program satırı programın kendi simgesiyle (resim) çizilir; programın başlığı da aynı simgeyle. Sonunda liste ve kopya ortamın sahte pencere dosyası eski hâline döner.
async function ks2(k) {
  if (!(await bekle(k, `baglanti.kimlik && baglanti.kimlik.yerel`, 8000))) return "bilgisayar kimliği gelmedi";
  await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("programlar"); PB_ACIK.$baslat = true; programlarBolumuCiz(); return true; })()`);
  if (!(await bekle(k, `document.getElementById("dzBaslat")`, 4000))) return "Başlat listesi öbeği yok";
  // Kopya ortamın sahte pencere listesi açıkken simgeler boş döner (sistem.js SAHTE): bu adımda kenara alınır, gerçek simge okunur
  const sahte = process.env.TIKLAMA_CIKTI ? path.join(path.dirname(process.env.TIKLAMA_CIKTI), "veri", "sahte-pencereler.json") : "";
  const kenar = sahte + ".ks2";
  if (sahte && fs.existsSync(sahte)) fs.renameSync(sahte, kenar);
  const once = await k.js(`JSON.stringify(BASLAT_TANIM)`);
  try {
    // Kopya ortamın Başlat listesindeki program öğesi (yol: çalışan Node'un exe'si); yoksa her Windows'ta bulunan Gezgin eklenir
    let ad = await k.js(`(BASLAT_TANIM.filter(function (b) { return b.tur === "program" && /\\.exe$/i.test(b.yol || ""); })[0] || {}).ad || ""`);
    if (!ad) { ad = "Gezgin"; await k.js(`(function () { baslatKaydet(BASLAT_TANIM.concat([{ id: "ks2Deneme", tur: "program", ad: "Gezgin", yol: "C:\\\\Windows\\\\explorer.exe" }])); return true; })()`); }
    else await k.js(`(function () { baslatKaydet(JSON.parse(JSON.stringify(BASLAT_TANIM))); return true; })()`); // sunucu listeyi simgeleriyle yeniden gönderir
    const SATIR = `[].slice.call(document.querySelectorAll("#dzBaslat .p-satir")).filter(function (s) { return s.textContent.indexOf(${JSON.stringify(ad)}) >= 0; })[0]`;
    const IMG = `(function () { var s = ${SATIR}, i = s && s.querySelector(".p-satir-on img"); return !!(i && /^data:image\\//.test(i.getAttribute("src") || "") && i.complete && i.naturalWidth > 0); })()`;
    await bekle(k, IMG, 5000);
    // Programın başlığı (İşlevler → Programlar) de aynı simgeyle
    const BAS = `[].slice.call(document.querySelectorAll("#dzProgramlar > .p-acilir > .p-acilir-bas")).filter(function (s) { return s.querySelector(".p-satir-ad b").textContent === ${JSON.stringify(ad)}; })[0]`;
    const r = await k.js(`(function () { var s = ${SATIR}, b = ${BAS}, bi = b && b.querySelector(".p-satir-on img"); return s ? { resim: ${IMG}, genel: !!s.querySelector(".p-satir-on svg"),
      baslik: !!b, baslikResim: !!(bi && /^data:image\\//.test(bi.getAttribute("src") || "")) } : null; })()`);
    if (!r) return "program Başlat listesinde yok (" + ad + ")";
    const iyi = r.resim && !r.genel && r.baslik && r.baslikResim;
    k.adim("KS-2 Başlat listesinde program satırı ve programın başlığı programın simgesiyle (" + ad + ")", iyi, JSON.stringify(r));
    return iyi ? true : "Başlat listesinde programın simgesi yok: " + JSON.stringify(r);
  } finally {
    await k.js(`(function () { baslatKaydet(JSON.parse(${JSON.stringify(once)})); return true; })()`);
    await uyu(400);
    if (sahte && fs.existsSync(kenar)) fs.renameSync(kenar, sahte);
  }
}

// KD-S6a (İşlevler → Programlar; isler/KD-kategori-duzeni.md S6a): menüde İşlevler'in ikinci satırı Programlar, sayfa açılır; Makrolar
// sayfasında üç eski kart (Program kısayolları, Akıllı tekerlek profilleri, Başlat listesi) yok. Kopya ortamda bir program üç kaynaktan
// kurulur: Başlat listesinde "Gezgin" (explorer.exe), aynı exe'ye akıllı tekerlek profili, iki kısayol makrosu (sadece bu program
// öndeyken) ve exe'siz, "Gezgin" adlı kategoride bir makro (adla eşleşir). Tek başlık çıkar: 3 kısayol, akıllı tekerlek var; içinde aynı
// kalıpta üç satır (Kısayolları çek, Düzenle + Sil, Başlat anahtarı açık). Genel tekerlek ve Başlat listesi kendi öbeğinde; Başlat'ın
// ekleme düğmeleri yazılı. Düzenle atama panelini açar; anahtarı kapatınca program listeden çıkar, başlık kalır; Sil (onaylı) → Kur.
// Sonunda makrolar, profiller, Başlat listesi ve kütüphane (kaydedilmeden) eski hâline döner.
async function kds6a(k) {
  if (!(await bekle(k, `baglanti.kimlik && baglanti.kimlik.yerel && TOPUZ_TANIM`, 8000))) return "bilgisayar kimliği ya da topuz tanımı gelmedi";
  const n = [];
  const once = await k.js(`JSON.stringify({ m: MAKROLAR, t: TOPUZ_TANIM.profiller, b: BASLAT_TANIM, kat: V.kategoriler, kut: V.kutuphane })`);
  const BAS = `document.querySelector('#dzProgramlar [data-program="explorer.exe"]')`;
  try {
    // 1) Menü ve sayfa
    const m = await k.js(`(function () { var l = MENU_BASLIKLARI.filter(function (x) { return x.id === "islevler"; })[0].alt(); menuAltAc(l[1]);
      var mk = document.querySelector('[data-dz-bolum="makrolar"]');
      return { sira: l.map(function (x) { return x.dz; }).join(), acik: aktifBolum === "duzen" && dzBolum === "programlar" && !!$("dzProgramlar").getClientRects().length,
        eski: ["dzKisayollar", "dzTopuzlar"].filter(function (i) { return $(i); }).length + (mk && mk.querySelector("#dzBaslat") ? 1 : 0),
        ekle: (document.querySelector("#dzProgramlar .pb-ekle") || {}).textContent || "" }; })()`);
    const m1 = m.sira === "makrolar,programlar,sesler,otomasyonlar" && m.acik && !m.eski && m.ekle.trim() === await k.js(`T("a.programlarBolumu.programEkle")`);
    k.adim("KD-S6a İşlevler → Programlar açılır, yazılı Program ekle; Makrolar'da eski üç kart yok", m1, JSON.stringify(m));
    if (!m1) n.push("menü/sayfa: " + JSON.stringify(m));
    // 2) Üç kaynaktan tek program
    await k.js(`(function () { window.__s6 = {};
      var ml = MAKROLAR.concat([1, 2, 3].map(function (i) { return { id: "s6aM" + i, ad: "S6a " + i, adimlar: [{ tur: "tus", kodlar: ["F13"], etiket: "F13" }], sadeceProgram: i < 3 ? "explorer.exe" : "" }; }));
      makrolariGonder(ml, function (h) { if (!h) { MAKROLAR = ml; window.__s6.m = true; } });
      topuzKaydet(TOPUZ_TANIM.profiller.concat([{ id: "s6aP", ad: "Gezgin", programlar: ["explorer.exe"], topuzlar: {} }]), function () { window.__s6.t = true; });
      baslatKaydet(BASLAT_TANIM.concat([{ id: "s6aB", tur: "program", ad: "Gezgin", yol: "C:\\\\Windows\\\\explorer.exe" }]));
      V.kategoriler = (V.kategoriler || []).concat([{ id: "s6aK", ad: "Gezgin" }]);
      V.kutuphane = (V.kutuphane || []).concat([{ id: "s6aD", yazi: "S6a 3", kategori: "s6aK", gorev: { tur: "makro", hedef: "s6aM3" } }]);
      return true; })()`);
    if (!(await bekle(k, `window.__s6.m && window.__s6.t && BASLAT_TANIM.some(function (b) { return b.id === "s6aB" && b.exe; })`, 6000))) return "deneme verisi kurulamadı: " + await k.js(`JSON.stringify([window.__s6, BASLAT_TANIM.map(function (b) { return b.exe; })])`);
    await k.js(`(function () { PB_ACIK["explorer.exe"] = true; programlarBolumuCiz(); return true; })()`);
    await uyu(300); // dar satır (sağdaki düğmeler alta) motorun boyut gözcüsüyle bir kare sonra oturur
    const b = await k.js(`(function () { var a = ${BAS}; if (!a) return null; var s = [].slice.call(a.querySelectorAll(".p-acilir-ic > .p-satir")), r = function (e) { return e.getBoundingClientRect(); };
      var g = document.querySelectorAll('#dzProgramlar [data-program="explorer.exe"]').length, an = s[2] && s[2].querySelector("input.anahtar");
      return { tek: g, ad: a.querySelector(".p-acilir-bas .p-satir-ad b").textContent, alt: a.querySelector(".p-acilir-bas .p-satir-ad .bilgi").textContent,
        satir: s.length, onlu: s.filter(function (x) { return x.querySelector(".p-satir-on"); }).length,
        boy: s.map(function (x) { return Math.round(r(x).height); }), sol: s.map(function (x) { return Math.round(r(x.querySelector(".p-satir-ad")).left); }),
        alt1: (s[0] && s[0].querySelector(".bilgi") || {}).textContent, d1: s[0] ? s[0].querySelector(".dugme").textContent.trim() : "",
        d2: s[1] ? [].map.call(s[1].querySelectorAll(".dugme"), function (d) { return d.textContent.trim() || d.getAttribute("aria-label"); }) : [],
        dar: innerWidth < 800, // dar pencerede düğmeler adın altına geçer: satır boyları düğmeye göre (hiza yine aynı)
        anahtar: !!(an && an.checked), genel: !!document.querySelector('#dzProgramlar [data-program="$tekerlek"]'), baslat: !!document.querySelector('#dzProgramlar [data-program="$baslat"]') }; })()`);
    const beklenen = await k.js(`({ alt: T("a.programlarBolumu.kisayolSayisi", { sayi: 3 }) + " · " + T("a.programlarBolumu.tekerlekVar"), alt1: T("a.programlarBolumu.kisayolSayisi", { sayi: 3 }),
      d1: T("a.kisayollar.kisayollariCek2"), duz: T("a.ayarPanelleri.duzenle") })`);
    const b1 = !!b && b.tek === 1 && b.ad === "Gezgin" && b.alt === beklenen.alt && b.satir === 3 && b.onlu === 3 && (b.dar || Math.max(...b.boy) - Math.min(...b.boy) <= 1)
      && Math.max(...b.sol) - Math.min(...b.sol) <= 1 && b.alt1 === beklenen.alt1 && b.d1 === beklenen.d1 && b.d2[0] === beklenen.duz && b.d2.length === 2 && b.anahtar && b.genel && b.baslat;
    k.adim("KD-S6a üç kaynaktan tek başlık (exe + adla); aynı kalıpta üç satır; Genel ve Başlat öbekleri", b1, JSON.stringify(b));
    if (!b1) n.push("başlık: " + JSON.stringify(b));
    await resim(k, "s6a-programlar");
    // 3) Başlat öbeği: liste ve yazılı ekleme düğmeleri
    await k.js(`(function () { PB_ACIK.$baslat = true; programlarBolumuCiz(); return true; })()`);
    await uyu(300); // yeniden çizim: dar satırlar bir kare sonra oturur (aşağıda düğmelere basılacak)
    const bl = await k.js(`(function () { var k = $("dzBaslat"); if (!k) return null; return { satir: [].filter.call(k.querySelectorAll(".p-satir"), function (s) { return s.textContent.indexOf("Gezgin") >= 0; }).length,
      dugme: [].map.call(k.querySelectorAll(".kt-islemler > .dugme"), function (d) { return d.textContent.trim(); }) }; })()`);
    const bl1 = !!bl && bl.satir >= 1 && bl.dugme.length >= 1 && bl.dugme.every(function (x) { return x.length > 1; });
    k.adim("KD-S6a Başlat listesi öbeği: program satırı, ekleme düğmeleri yazılı", bl1, JSON.stringify(bl));
    if (!bl1) n.push("Başlat öbeği: " + JSON.stringify(bl));
    // 4) Düzenle → atama paneli
    const DUZ = `[].slice.call(${BAS}.querySelectorAll(".dugme")).filter(function (d) { return d.textContent.trim() === T("a.ayarPanelleri.duzenle"); })[0]`;
    const td = await k.tikla(`$${DUZ}`);
    if (td !== "tamam") n.push("Düzenle'ye basılamadı: " + td);
    else {
      const p = await bekle(k, `[].some.call(document.querySelectorAll("#katman .panel label.onay"), function (l) { return l.textContent.indexOf(T("a.topuz.buProfildeKal")) >= 0; })`, 3000);
      k.adim("KD-S6a Düzenle akıllı tekerlek atama panelini açar", p);
      if (!p) n.push("Düzenle atama panelini açmadı");
      await k.js(`(function () { panelKapat(); return true; })()`); await uyu(300);
    }
    // 5) Başlat anahtarı kapat → listeden çıkar, başlık kalır (öbür kaynaklar)
    const ta = await k.tikla(`$${BAS}.querySelector(".p-acilir-ic label.onay")`);
    if (ta !== "tamam") n.push("Başlat anahtarına basılamadı: " + ta);
    const an = await bekle(k, `!BASLAT_TANIM.some(function (b) { return b.id === "s6aB"; }) && ${BAS} && !${BAS}.querySelector("input.anahtar").checked`, 4000);
    k.adim("KD-S6a Başlat anahtarı kapatınca program listeden çıkar, başlık kalır", an);
    if (!an) n.push("anahtar kapatınca Başlat listesinden çıkmadı");
    // 6) Sil (onaylı) → profil gider, Kur gelir
    const SIL = `[].slice.call(${BAS}.querySelectorAll(".dugme")).filter(function (d) { return d.getAttribute("aria-label") === T("a.ayarPanelleri.sil") || d.title === T("a.ayarPanelleri.sil"); })[0]`;
    const ONAY = `[].slice.call((function () { var l = document.querySelectorAll(".onay-perde"); return l[l.length - 1]; })().querySelectorAll(".dugme")).filter(function (d) { return d.textContent.trim() === T("a.ayarPanelleri.sil"); })[0]`;
    let sil = false;
    if ((await k.tikla(`$${SIL}`)) === "tamam" && (await bekle(k, ONAY, 2000)) && (await k.tikla(`$${ONAY}`)) === "tamam")
      sil = await bekle(k, `!TOPUZ_TANIM.profiller.some(function (p) { return p.id === "s6aP"; }) && [].some.call(${BAS}.querySelectorAll(".dugme"), function (d) { return d.textContent.trim() === T("h.genel.kur"); })`, 4000);
    k.adim("KD-S6a profili Sil (onaylı) → Kur görünür", sil);
    if (!sil) n.push("Sil → Kur olmadı");
  } finally {
    await k.js(`(function () { [].slice.call(document.querySelectorAll(".onay-perde")).forEach(function (x) { if (x.kapat) x.kapat(); }); if (typeof panelKapat === "function") panelKapat();
      var o = JSON.parse(${JSON.stringify(once)}); V.kategoriler = o.kat; V.kutuphane = o.kut; PB_ACIK = {}; PB_EKLENEN = {};
      makrolariGonder(o.m, function (h) { if (!h) { MAKROLAR = o.m; makroYenidenCiz(); } }); baslatKaydet(o.b);
      if (JSON.stringify(o.t) !== JSON.stringify(TOPUZ_TANIM.profiller)) topuzKaydet(o.t); return true; })()`);
    await uyu(800);
  }
  return n.length ? n.join(" | ") : true;
}

const senaryolar = [
  { ad: "KD-S6a İşlevler → Programlar: program tek başlıkta (kısayol, akıllı tekerlek, Başlat), Makrolar’da eski kartlar yok", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kds6a },
  { ad: "KS-2 Başlat listesi: program satırında programın simgesi", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: ks2 },
  { ad: "KS-1 Program ekle / Kur penceresi (İşlevler → Programlar): arama satırı, Vazgeç, Ekle nedeni, Hepsi seçili, tek ok", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: ks1 },
];
module.exports = { senaryolar };
