// Tıklama bekçisinin Topuz 2 senaryoları (isler/D-topuz-2.md; tiklama-senaryolar.cjs bunları listesine ekler).
//   T2-1   bilgisayar: topuz atama penceresinde "Bu profilde kal" anahtarı aç → profil sabit (durum gelir), kapat → otomatik;
//          "Kendi kısayolum" bilgisayarda tuşa basarak yakalama (tuş listesi yok)
//   T2-1t  Sahip telefon: aynı pencerede "Kendi kısayolum" → tuş listesi (Ctrl + "\") → Kaydet → sunucu kabul eder; tanım geri alınır.
//          Sahip değilse (tam turda rolü düşmüş olabilir) atama penceresi açılmaz.
//   OT-1   bilgisayar (otomatik topuz, Z8 karar 47): yeni kurulumda hazır program profili yok, Genel boş; İşlevler → Programlar'da
//          "Program ekle" görünür (KD S6a); programın başlığında Akıllı tekerlek → Kur (program: kısayol dosyası okunabilen varsa o; başlık
//          bu oturumda, veriye yazılmadan açılır) → programın kısayolları doğrudan okunur (birkaç kurulumu varsa listeden) → önizleme
//          → Ekle → sunucu kabul eder, profil o programla kurulur (okunabilen programda akıllı tekerlekler dolu ve iş kimliği yazılı);
//          aynı program ikinci kez eklenmez; kısayolu bulunamayan programda boş profil eklenir. Eklenenler sonunda geri alınır.
// Kopya ortamdadır; gerçek tuş gönderilmez. Topuz profilleri ve sabit sonunda eski haline döner.
// Yeni kurulumda Genel boştur (karar 47): T2 senaryoları 1. akıllı tekerleği Genel'in ilk hazır ayarıyla kurar, sonunda geri alır.
const { uyu } = require("./pencere-ortak.cjs");

async function bekle(k, ifade, ms = 4000) {
  for (let i = 0; i < ms / 100; i++) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); }
  return false;
}
const DINLE = `(function () { if (!window.__t2) { window.__t2 = { kayit: null, sabit: null };
  baglanti.on("topuzKayitSonuc", function (m) { window.__t2.kayit = m; }); baglanti.on("topuzSabitSonuc", function (m) { window.__t2.sabit = m; }); }
  window.__t2.kayit = null; window.__t2.sabit = null; return true; })()`;
const ANAHTAR = `[].slice.call(document.querySelectorAll("#katman .panel label.onay")).filter(function (l) { return l.textContent.indexOf(T("a.topuz.buProfildeKal")) >= 0; })[0]`;
// "Sol düğme" seçimi: kutudaki ilk seçim kutusu (Parca.alan)
const SOL = `[].slice.call(document.querySelectorAll("#katman .panel .topuz-dugme-alan"))[1]`;

async function sabitDene(k) {
  if (!(await bekle(k, ANAHTAR))) return "\"Bu profilde kal\" anahtarı yok";
  await k.js(DINLE);
  if ((await k.tikla(`$${ANAHTAR}`)) !== "tamam") return "anahtara basılamadı";
  if (!(await bekle(k, `window.__t2.sabit && window.__t2.sabit.ok && TOPUZ.sabit === true && TOPUZ.profilId === "genel"`, 5000))) return "sabitlenmedi: " + JSON.stringify(await k.js(`[window.__t2.sabit, TOPUZ.sabit, TOPUZ.profilId]`));
  await k.js(DINLE);
  if ((await k.tikla(`$${ANAHTAR}`)) !== "tamam") return "anahtara ikinci kez basılamadı";
  if (!(await bekle(k, `window.__t2.sabit && window.__t2.sabit.ok && TOPUZ.sabit === false`, 5000))) return "sabit kalkmadı";
  return true;
}
async function solKendiKisayol(k) {
  if (!(await bekle(k, SOL))) return "sol düğme alanı yok";
  await k.js(`(function () { var s = ${SOL}.querySelector("select"); s.value = "k"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await uyu(200);
  return true;
}

// Genel'in 1. akıllı tekerleği boşsa Genel seçme listesinin ilk ayarıyla kurar (kaydeder); sonunda çağıran eski listeyi geri yazar
async function genelBirHazirla(k) {
  if (await k.js(`!!TOPUZ_TANIM.profiller.filter(function (p) { return p.id === "genel"; })[0].topuzlar["1"]`)) return true;
  await k.js(DINLE);
  await k.js(`(function () { var l = JSON.parse(JSON.stringify(TOPUZ_TANIM.profiller)), a = TOPUZ_TANIM.katalog.genel.ayarlar[0];
    l.filter(function (p) { return p.id === "genel"; })[0].topuzlar["1"] = { ad: a.ad, arti: a.arti, eksi: a.eksi, hassasiyet: 30 };
    baglanti.gonder({ tip: "topuzKaydet", temel: TOPUZ_TANIM.surum, profiller: l }); return true; })()`);
  if (!(await bekle(k, `window.__t2.kayit && window.__t2.kayit.ok && TOPUZ_TANIM.profiller.filter(function (p) { return p.id === "genel"; })[0].topuzlar["1"]`, 5000))) return "Genel'in 1. akıllı tekerleği kurulamadı: " + JSON.stringify(await k.js(`window.__t2.kayit`));
  return true;
}
const GERI_YAZ = (once) => `(function () { var once = ${once ? JSON.stringify(once) : "null"}; if (once && TOPUZ_TANIM && once !== JSON.stringify(TOPUZ_TANIM.profiller)) baglanti.gonder({ tip: "topuzKaydet", temel: TOPUZ_TANIM.surum, profiller: JSON.parse(once) }); return true; })()`;

async function t21(k) {
  if (!(await bekle(k, `TOPUZ_TANIM`, 6000))) return "topuz tanımı gelmedi";
  const once = await k.js(`JSON.stringify(TOPUZ_TANIM.profiller)`);
  try {
    const h = await genelBirHazirla(k);
    if (h !== true) return h;
    await k.js(`(function () { try { panelKapat(); } catch (e) {} topuzAtamaAc("1", "genel"); return true; })()`);
    const s = await sabitDene(k);
    if (s !== true) return s;
    k.adim("T2-1 profili sabitle / kaldır", true);
    const y = await solKendiKisayol(k);
    if (y !== true) return y;
    const d = await k.js(`({ yakala: !!${SOL}.querySelector(".tus-yakala"), liste: !!${SOL}.querySelector(".topuz-tus-secici") })`);
    k.adim("T2-1 bilgisayarda tuşa basarak yakalama", d.yakala && !d.liste, JSON.stringify(d));
    return d.yakala && !d.liste ? true : "bilgisayarda yakalayıcı yerine liste: " + JSON.stringify(d);
  } finally {
    await k.js(`(function () { try { panelKapat(); } catch (e) {} if (TOPUZ_TANIM && TOPUZ_TANIM.sabit) baglanti.gonder({ tip: "topuzSabitle", profil: "" }); return true; })()`);
    await uyu(300);
    await k.js(GERI_YAZ(once));
    await uyu(300);
  }
}

async function t21t(k) {
  let once = "";
  try {
    const rol = await k.js(`({ tanim: topuzTanimYazar() })`);
    if (!rol.tanim) {
      k.adim("T2-1t telefon bu turda Sahip değil", true);
      return true;
    }
    if (!(await bekle(k, `TOPUZ_TANIM && TOPUZ_TANIM.tuslar`, 6000))) return "Sahip telefona topuz tanımı / tuş listesi gelmedi";
    once = await k.js(`JSON.stringify(TOPUZ_TANIM.profiller)`);
    const h = await genelBirHazirla(k);
    if (h !== true) return h;
    await k.js(`(function () { try { panelKapat(); } catch (e) {} topuzAtamaAc("1", "genel"); return true; })()`);
    const s = await sabitDene(k);
    if (s !== true) return "telefonda " + s;
    const y = await solKendiKisayol(k);
    if (y !== true) return y;
    const d = await k.js(`({ yakala: !!${SOL}.querySelector(".tus-yakala"), liste: !!${SOL}.querySelector(".topuz-tus-secici") })`);
    if (!d.liste || d.yakala) return "telefonda tuş listesi yok: " + JSON.stringify(d);
    // Ctrl + "\" (Türkçe Q'da AltGr ister; karakter olarak kaydedilir)
    const ctrl = await k.tikla(`$[].slice.call(${SOL}.querySelectorAll(".topuz-tus-secici label.onay")).filter(function (l) { return l.textContent.indexOf("Ctrl") >= 0; })[0]`);
    if (ctrl !== "tamam") return "Ctrl kutusuna basılamadı: " + ctrl;
    await k.js(`(function () { var s = ${SOL}.querySelector(".topuz-tus-secici select"); s.value = "k:\\\\"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    // İsteğe bağlı görüntü (göze bakmak için): TIKLAMA_RESIM=<klasör>
    if (process.env.TIKLAMA_RESIM) require("node:fs").writeFileSync(`${process.env.TIKLAMA_RESIM}/t2-tus-listesi.png`, (await k.durum().p.webContents.capturePage()).toPNG());
    await k.js(DINLE);
    const kd = await k.tikla(`$[].slice.call(document.querySelectorAll("#katman .panel .topuz-alt .dugme")).pop()`);
    if (kd !== "tamam") return "Kaydet'e basılamadı: " + kd;
    if (!(await bekle(k, `window.__t2.kayit`, 5000))) return "kayıt cevabı gelmedi";
    const r = await k.js(`window.__t2.kayit`);
    if (!r.ok) return "sunucu kabul etmedi: " + r.hata;
    const ok = await bekle(k, `(function () { var g = TOPUZ_TANIM.profiller.filter(function (p) { return p.id === "genel"; })[0]; var x = g.topuzlar["1"] && g.topuzlar["1"].sol;
      return x && x.islem.karakter === "\\\\" && x.islem.kodlar.join() === "ControlLeft"; })()`, 4000);
    k.adim("T2-1t telefondan tuş listesinden Ctrl + \\ kaydedildi", ok);
    return ok ? true : "kaydedilen kısayol beklenen gibi değil: " + (await k.js(`JSON.stringify(TOPUZ_TANIM.profiller.filter(function (p) { return p.id === "genel"; })[0].topuzlar["1"])`));
  } finally {
    await k.js(`(function () { try { panelKapat(); } catch (e) {} if (TOPUZ_TANIM && TOPUZ_TANIM.sabit) baglanti.gonder({ tip: "topuzSabitle", profil: "" });
      var once = ${once ? JSON.stringify(once) : "null"}; if (once && TOPUZ_TANIM) baglanti.gonder({ tip: "topuzKaydet", temel: TOPUZ_TANIM.surum, profiller: JSON.parse(once) }); return true; })()`);
    await uyu(400);
  }
}

// ---- OT-1 otomatik topuz ----
async function ot1(k) {
  if (!(await bekle(k, `TOPUZ_TANIM`, 6000))) return "topuz tanımı gelmedi";
  const once = await k.js(`JSON.stringify(TOPUZ_TANIM.profiller)`);
  const ONIZ = `document.querySelector(".topuz-otomatik")`;
  const EKLE_D = `[].slice.call(${ONIZ}.querySelectorAll("button")).filter(function (b) { return b.textContent.trim() === T("a.ekranlar.ekle"); })[0]`;
  try {
    const ilk = await k.js(`({ hazir: TOPUZ_TANIM.profiller.filter(function (p) { return p.hazir; }).length, n: TOPUZ_TANIM.profiller.length,
      genelBos: !Object.keys(TOPUZ_TANIM.profiller.filter(function (p) { return p.id === "genel"; })[0].topuzlar).length })`);
    const yeni = ilk.hazir === 0 && ilk.n === 1 && ilk.genelBos;
    k.adim("OT-1 yeni kurulumda hazır program profili yok, Genel boş", yeni, JSON.stringify(ilk));
    if (!yeni) return "yeni kurulumda hazır profil var: " + JSON.stringify(ilk);
    await k.js(`(function () { bolumAc("duzen", true); dzBolumAc("programlar"); return true; })()`);
    const PEKLE = `document.querySelector("#dzProgramlar .pb-ekle")`;
    if (!(await bekle(k, `${PEKLE} && ${PEKLE}.getClientRects().length`, 4000))) return "Programlar sayfasında Program ekle görünmüyor";
    k.adim("OT-1 Programlar sayfasında Program ekle görünür", true);
    // Hangi program: sunucunun gerçek listesinden kısayol dosyası okunabilen (özel) ilk program; yoksa ilk program
    await k.js(`(function () { window.__ot = null; kisayolIste({ tip: "kisayolProgramlari", simgesiz: true }, function (m, h) { window.__ot = m ? m.liste : { hata: h || "yok" }; }); return true; })()`);
    if (!(await bekle(k, `window.__ot`, 16000))) return "kurulu programlar gelmedi";
    const sec = await k.js(`(function () { var l = window.__ot; if (!l.length) return null; var p = l.filter(function (x) { return x.ozel; })[0] || l.filter(function (x) { return !x.yardimci; })[0]; return p ? { ad: p.ad, ozel: !!p.ozel, exe: String(p.exe || "").toLowerCase() } : null; })()`);
    if (!sec) return "kopya ortamda kurulu program listesi boş";
    // Başlığın kimliği exe; exe'si bilinmeyen programda (kopya ortamın sahte kurulumu) adı
    const bas = await k.js(`(function () { var e = ${JSON.stringify(sec.exe)}, ad = ${JSON.stringify(sec.ad)}; PB_EKLENEN[e] = ad;
      var a = e || "ad:" + ad.toLocaleLowerCase(Dil.aktif()); PB_ACIK[a] = true; programlarBolumuCiz(); return a; })()`);
    const KUR = `[].slice.call(document.querySelectorAll('#dzProgramlar [data-program=${JSON.stringify(bas)}] .dugme')).filter(function (b) { return b.textContent.trim() === T("h.genel.kur"); })[0]`;
    if (!(await bekle(k, KUR, 4000))) return "programın başlığında Kur yok (" + sec.ad + ")";
    await uyu(300); // dar pencerede satırın düğmesi motorun boyut gözcüsüyle bir kare sonra yerine oturur
    if ((await k.tikla(`$${KUR}`)) !== "tamam") return "Kur'a basılamadı";
    const SATIR = `[].slice.call(document.querySelectorAll(".ks-pencere .ks-liste .p-satir")).filter(function (s) { var b = s.querySelector(".p-satir-ad b"); return b && b.textContent === ${JSON.stringify(sec.ad)}; })[0]`;
    if (!(await bekle(k, `${ONIZ} || ${SATIR}`, 16000))) return "önizleme ya da program listesi gelmedi (" + sec.ad + "): " + await k.js(`[].map.call(document.querySelectorAll(".onay-perde"), function (p) { return p.textContent.slice(0, 200); }).join(" / ") || "pencere yok"`);
    if (!(await k.js(`!!${ONIZ}`)) && (await k.tikla(`$${SATIR}`)) !== "tamam") return "programa basılamadı";
    if (!(await bekle(k, ONIZ, 16000))) return "önizleme penceresi açılmadı (" + sec.ad + ")";
    k.adim("OT-1 programın başlığında Kur → önizleme (" + sec.ad + ")", true);
    const on = await k.js(`({ satir: ${ONIZ}.querySelectorAll(".ks-liste .p-satir").length, bos: !!${ONIZ}.querySelector(".bos-durum") })`);
    await k.js(DINLE);
    if ((await k.tikla(`$${EKLE_D}`)) !== "tamam") return "önizlemede Ekle'ye basılamadı";
    if (!(await bekle(k, `window.__t2.kayit`, 5000))) return "kayıt cevabı gelmedi";
    const r = await k.js(`window.__t2.kayit`);
    if (!r.ok) return "sunucu kabul etmedi (" + sec.ad + "): " + r.hata;
    if (!(await bekle(k, `TOPUZ_TANIM.profiller.length === 2 && !${ONIZ}`, 4000))) return "profil eklenmedi ya da önizleme kapanmadı";
    const p = await k.js(`(function () { var p = TOPUZ_TANIM.profiller[1], t = Object.keys(p.topuzlar); return { ad: p.ad, program: p.programlar.join(), topuz: t.length, is: t.filter(function (n) { return p.topuzlar[n].is; }).length, adlar: t.map(function (n) { return p.topuzlar[n].ad; }).join(" | ") }; })()`);
    const iyi = p.topuz === on.satir && (!sec.ozel || (p.topuz > 0 && p.is > 0)) && /\.exe$/.test(p.program);
    k.adim("OT-1 " + sec.ad + ": önizlemede " + on.satir + " akıllı tekerlek → Ekle → profil kuruldu", iyi, JSON.stringify(p));
    if (!iyi) return "kurulan profil beklenen gibi değil: " + JSON.stringify({ sec, on, p });
    // Aynı program ikinci kez: önizleme açılmaz
    await k.js(`(function () { var p = TOPUZ_TANIM.profiller[1]; topuzProgramdanOnizle({ ad: p.ad }, { ad: p.ad, exe: p.programlar[0], kategoriler: [] }); return true; })()`);
    await uyu(300);
    if (await k.js(`!!${ONIZ}`)) return "aynı program için ikinci profil önizlemesi açıldı";
    // Kısayolu bulunamayan program: boş profil
    await k.js(`(function () { topuzProgramdanOnizle({ ad: "Deneme" }, { ad: "Deneme", kisaAd: "Deneme", exe: "zzdeneme.exe", ozel: false, kategoriler: [], ciftler: {} }); return true; })()`);
    if (!(await bekle(k, `${ONIZ} && ${ONIZ}.querySelector(".bos-durum")`, 3000))) return "kısayolu olmayan programda boş durum yazısı yok";
    await k.js(DINLE);
    if ((await k.tikla(`$${EKLE_D}`)) !== "tamam") return "boş profilde Ekle'ye basılamadı";
    if (!(await bekle(k, `window.__t2.kayit && window.__t2.kayit.ok && TOPUZ_TANIM.profiller.some(function (p) { return p.programlar[0] === "zzdeneme.exe" && !Object.keys(p.topuzlar).length; })`, 5000))) return "boş profil eklenmedi: " + JSON.stringify(await k.js(`window.__t2.kayit`));
    k.adim("OT-1 kısayolu bulunamayan programda boş profil eklendi", true);
    return true;
  } finally {
    await k.js(`(function () { [].slice.call(document.querySelectorAll(".onay-perde")).forEach(function (x) { if (x.kapat) x.kapat(); }); return true; })()`);
    await k.js(`(function () { PB_EKLENEN = {}; PB_ACIK = {}; return true; })()`);
    await k.js(GERI_YAZ(once));
    await uyu(400);
  }
}

const senaryolar = [
  { ad: "OT-1 Otomatik topuz: hazır profil yok, program seç → kendisi kurar → Ekle; boş profil", cihaz: "bilgisayar", birKez: true, calis: ot1 },
  { ad: "T2-1 Topuz: profili sabitle / kaldır; bilgisayarda kendi kısayolu tuşa basarak", cihaz: "bilgisayar", birKez: true, calis: t21 },
  { ad: "T2-1t Topuz: Sahip telefonda kendi kısayolu tuş listesinden (Ctrl + \\)", cihaz: "telefon", birKez: true, calis: t21t },
];
module.exports = { senaryolar };
