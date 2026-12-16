// Saldırı denemesi, bilgisayarı kullanma: telefon klavyesi, pencereler, program ışığı, tuş listesi, akıllı tekerlek.
// Bölümler: 20, 21, 26, 28, 41, 55. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { KOK, uyu, VERI, K, YEREL, cihaz, sunucuCikti, sunucuKapandi, baglan, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, kuruCagrilar, kuruBekle, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum20() {
// ---------- 20. Telefonun klavyesi (iş kartı E, güvenlik düzeltmesi E2) ----------
// İzin (E2): klavye (yazı + tuş birleşimi) bilgisayar ve Sahip cihazda; Normal cihaz sadece bilgisayarın verdiği izinle (cihazlar.json,
// tek yol cihazKlavye ← sadece bilgisayar). İzni Sahip ya da Normal veremez, ortak ayar kaydıyla da eklenemez. Kilitli (rol ya da
// kilitli sayfa) hiç; "Cihazı dene" bağlantısı hiç; şifresiz hiç. Tuşlar sabit listeden; liste dışı tuş, bozuk değiştirici, uzun/bozuk
// yazı reddedilir; görünmez yön çevirme karakteri süzülür; sel CİHAZ başına kısılır (çoklu bağlantıyla katlanmaz); uzun yazı tek
// çağrıda gider ve arkasından gelen Enter araya giremez; "Hepsini durdur" telefona iptal yollar. Yazılan yazı (benzersiz işaret) kuru
// kayıt dışında hiçbir dosyada ve telefona giden hiçbir cevapta yok. Giden komutlar kuru kayıttan.
if (calis(20)) {
  const d = deneme(20, "Klavye: izin sadece bilgisayardan (Normal'de kapalı), Sahip/bilgisayar kullanır, Kilitli/şifresiz/deneme hiç; liste dışı ve bozuk reddedilir, sel cihaz başına, sıra korunur, yazı hiçbir kayda düşmez (E, E2)");
  const r = crypto.randomBytes(4).toString("hex"), GIZ = "Gizli" + r;
  const klavyeRed = (c, bas) => c.gelen.slice(bas).filter((m) => m.tip === "klavyeSonuc" && m.ok === false);
  const yonetici = (c) => c.gelen.some((m) => m.tip === "klavyeSonuc" && /yönetici/i.test(m.hata || ""));
  const izinOku = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar.filter((c) => c.klavye).map((c) => c.id).join(",") || "yok"; } catch { return "?"; } };
  const hepsi = (c) => { // izinsiz cihazın deneyebileceği her şey: yazı, tuş, Win'li birleşimler, Ctrl'li ekler, bırakma
    c.gonder({ tip: "klavye", y: GIZ }); c.gonder({ tip: "klavye", t: "enter" }); c.gonder({ tip: "klavye", t: "tab", d: ["win"] });
    c.gonder({ tip: "klavye", h: "r", d: ["win"] }); c.gonder({ tip: "klavye", h: "v", d: ["ctrl"] }); c.gonder({ tip: "klavye", e: "birak" });
  };
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHos = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  d.kontrol("Bilgisayar girdi, klavyesi açık", !!pcHos && pcHos.klavye === true);

  // a) Normal cihaz, izin yok (varsayılan): yazı, Enter, Win+Tab, Win+R, Ctrl+V hiçbiri gitmez; telefona "izin yok"; düğme görünmez (hosgeldin.klavye false)
  const s = await girisYap("normal");
  d.kontrol("Normal telefon (şifreli) girdi; klavye izni varsayılan kapalı", !!s && s.gelen.find((m) => m.tip === "hosgeldin").klavye === false && izinOku() === "yok", izinOku());
  if (s) {
    const t0 = Date.now(), b0 = s.gelen.length;
    hepsi(s);
    await uyu(900);
    d.kontrol("İzinsiz Normal cihazdan yazı, Enter, Win'li birleşim, Ctrl+V gitmedi; telefona 'izin yok'", !kuruCagrilar(t0).length && klavyeRed(s, b0).some((m) => /bilgisayardan|computer/i.test(m.hata)),
      kuruCagrilar(t0).map((c) => c.islev).join(",") || klavyeRed(s, b0).map((m) => m.hata).join(" | "));
  }
  // b) İzni Sahip ya da Normal cihaz veremez (doğrudan istekle de, ortak ayar kaydına alan koyarak da)
  const s2 = await girisYap("sahip2");
  if (s && s2) {
    const r1 = await istek(s2, { tip: "cihazKlavye", id: "cNormal", acik: true }, "cihazRolSonuc");
    const r2 = await istek(s, { tip: "cihazKlavye", id: "cNormal", acik: true }, "cihazRolSonuc");
    const v = kopya(s2.gelen.filter((m) => m.tip === "ayarlar").pop().V);
    v.cihazlar = (v.cihazlar || []).concat([{ id: "cNormal", ad: "Deneme Normal", tur: "telefon", klavye: true }]);
    await ayarKaydet(s2, v);
    await uyu(300);
    const t1 = Date.now();
    s.gonder({ tip: "klavye", t: "enter" });
    await uyu(700);
    d.kontrol("Sahip ve Normal cihazdan izin verme isteği reddedildi; ortak ayara konan 'klavye' alanı izin vermez",
      !!r1 && !r1.ok && !!r2 && !r2.ok && izinOku() === "yok" && !kuruCagrilar(t1).some((c) => /selKlasor|notepad|cizim/i.test(String(c.arg))) && !s.gelen.some((m) => m.tip === "rol" && m.klavye), `${r1 && r1.hata} | ${r2 && r2.hata} | izin: ${izinOku()}`);
    // c) Sahip cihaz izinsiz kullanır; bilgisayar da
    const t2 = Date.now();
    s2.gonder({ tip: "klavye", t: "tab", d: ["alt"] }); pc.gonder({ tip: "klavye", t: "esc" });
    const ok2 = await kuruBekle(t2, (c) => c.islev === "kisayolGonder" && c.arg === '[["AltLeft","Tab"]]', 2500) && await kuruBekle(t2, (c) => c.islev === "kisayolGonder" && c.arg === '[["Escape"]]', 1500);
    if (!ok2 && yonetici(s2)) d.zayif("Öndeki pencere yönetici olarak açık: Sahip denemesi yapılamadı");
    else d.kontrol("Sahip cihaz (Alt+Tab) ve bilgisayar (Esc) izinsiz kullanır", ok2, kuruCagrilar(t2).map((c) => c.islev + c.arg).join(" "));
  }
  // d) Bilgisayar izin verir: Normal cihaza hemen "klavye: true" gider, yazı/tuş/Ctrl+C gider (her biri tek çağrı)
  const ri = await istek(pc, { tip: "cihazKlavye", id: "cNormal", acik: true }, "cihazRolSonuc");
  const rolGeldi = s ? await s.bekle((m) => m.tip === "rol" && m.klavye === true, 2000) : null;
  d.kontrol("Bilgisayar izin verdi: kayda geçti, Normal cihaza hemen bildirildi", !!ri && ri.ok && izinOku() === "cNormal" && !!rolGeldi, izinOku());
  if (s) {
    await uyu(1100);
    const t0 = Date.now();
    s.gonder({ tip: "klavye", y: GIZ + " ğüşİ 😀" });
    s.gonder({ tip: "klavye", t: "enter" });
    s.gonder({ tip: "klavye", t: "sil", d: ["ctrl"] });
    s.gonder({ tip: "klavye", h: "c", d: ["ctrl"] });
    const gitti = await kuruBekle(t0, (c) => c.islev === "karakterKisayolGonder", 3000);
    if (!gitti && yonetici(s)) d.zayif("Öndeki pencere yönetici olarak açık: yazma denenemedi (Windows kuralı; ret doğru)");
    else {
      const l = kuruCagrilar(t0);
      console.log("     kuru çalışmada giden: " + l.map((c) => `${c.islev}(${c.arg.replace(GIZ, "<yazı>")})`).join(" · "));
      d.kontrol("İzinli Normal: yazı Unicode olarak tek çağrıda, Enter / Ctrl+Sil / Ctrl+C tek çağrıda gitti",
        l.some((c) => c.islev === "klavyeYazisi" && c.arg.includes(GIZ)) && l.some((c) => c.islev === "kisayolGonder" && c.arg === '[["Enter"]]') &&
        l.some((c) => c.islev === "kisayolGonder" && c.arg === '[["ControlLeft","Backspace"]]') && l.some((c) => c.islev === "karakterKisayolGonder" && c.arg === '[["ControlLeft"],"c"]'),
        l.map((c) => c.islev).join(","));
    }
    // e) Uzun emoji yazısı + hemen Enter: yazı TEK çağrıda, Enter ondan sonra (araya giremez)
    await uyu(1100);
    const t3 = Date.now(), EMOJI = "😀".repeat(64);
    s.gonder({ tip: "klavye", y: EMOJI }); s.gonder({ tip: "klavye", t: "enter" });
    await kuruBekle(t3, (c) => c.islev === "kisayolGonder" && c.arg === '[["Enter"]]', 2500);
    const l3 = kuruCagrilar(t3), iy = l3.findIndex((c) => c.islev === "klavyeYazisi"), ie = l3.findIndex((c) => c.islev === "kisayolGonder");
    console.log("     uzun yazı + Enter sırası: " + l3.map((c) => c.islev + (c.islev === "klavyeYazisi" ? `(${[...JSON.parse(c.arg)[0]].length} harf)` : "")).join(" → "));
    d.kontrol("64 emojilik yazı tek çağrıda gitti, arkasından gelen Enter ondan sonra (sıra korunur)",
      l3.filter((c) => c.islev === "klavyeYazisi").length === 1 && iy >= 0 && ie > iy && JSON.parse(l3[iy].arg)[0] === EMOJI, l3.map((c) => c.islev).join(","));
    // f) Görünmez yön çevirme / sıfır genişlikli karakter süzülür; birleşik emojinin ZWJ'si kalır
    await uyu(1100);
    const t4 = Date.now();
    s.gonder({ tip: "klavye", y: "a‮b​c⁦d" }); s.gonder({ tip: "klavye", y: "👨‍👩‍👧" }); s.gonder({ tip: "klavye", y: "‮​" });
    await kuruBekle(t4, (c) => c.islev === "klavyeYazisi" && c.arg.includes("‍"), 2000);
    const l4 = kuruCagrilar(t4).filter((c) => c.islev === "klavyeYazisi").map((c) => JSON.parse(c.arg)[0]);
    d.kontrol("Görünmez yön çevirme ve sıfır genişlikli karakterler süzüldü (abcd), birleşik emoji bozulmadı; sadece görünmezden oluşan yazı hiç gitmedi",
      l4.length === 2 && l4[0] === "abcd" && l4[1] === "👨‍👩‍👧", JSON.stringify(l4));
    // g) Liste dışı tuş, bozuk değiştirici, fazla alan, uzun ya da denetim karakterli yazı, iki iş birden: hiçbiri bilgisayara gitmez
    await uyu(1100);
    const t5 = Date.now(), b5 = s.gelen.length;
    const kotu = [{ t: "F13" }, { t: "__proto__" }, { t: "Delete" }, { t: "enter", d: ["hyper"] }, { t: "enter", d: "ctrl" }, { t: "enter", d: ["ctrl", "ctrl", "alt", "shift", "win"] },
      { y: GIZ + "x".repeat(70) }, { y: "a\n" + GIZ }, { y: GIZ + "\u0007" }, { y: GIZ, t: "enter" }, { h: "cc", d: ["ctrl"] }, { h: "c" }, { h: " ", d: ["ctrl"] }, { h: "‮", d: ["ctrl"] },
      { y: GIZ, d: ["ctrl"] }, { y: GIZ, kod: 13 }, { y: 5 }, { y: [GIZ] }, { t: { toString: 1 } }, { y: "" }];
    for (const k of kotu) s.gonder({ tip: "klavye", ...k });
    await uyu(900);
    const gidenKotu = kuruCagrilar(t5);
    d.kontrol("Liste dışı tuş, bozuk değiştirici, uzun / denetim karakterli yazı, bozuk biçim: hiçbiri bilgisayara gitmedi", !gidenKotu.length, gidenKotu.map((c) => c.islev).join(","));
    const redler = klavyeRed(s, b5);
    d.kontrol("Telefona kısa red cevabı geldi, içinde yazının kendisi yok", redler.length > 0 && !JSON.stringify(redler).includes(r), redler.map((m) => m.hata).join(" | ").slice(0, 160));
    // h) Sel, aynı cihazın İKİ bağlantısından birden (250'şer mesaj, 64 harf): toplam saniyede en çok 400 harf (sınır cihaz başına)
    const s3 = await girisYap("normal");
    await uyu(1100);
    const t6 = Date.now(), b6 = s.gelen.length;
    for (let i = 0; i < 250; i++) { s.gonder({ tip: "klavye", y: "s".repeat(64) }); if (s3) s3.gonder({ tip: "klavye", y: "s".repeat(64) }); }
    await uyu(1500);
    const sel = kuruCagrilar(t6).filter((c) => c.islev === "klavyeYazisi");
    const harf = sel.reduce((t, c) => t + (JSON.parse(c.arg)[0] || "").length, 0);
    d.kontrol("Aynı cihazın iki bağlantısından selde toplam en çok 400 harf gitti (sınır cihaz başına), telefona 'kısıldı' dendi",
      !!s3 && (harf <= 400 && harf > 0 && klavyeRed(s, b6).concat(klavyeRed(s3, 0)).some((m) => /hızlı|fast/i.test(m.hata)) || (yonetici(s) && !harf)), `${sel.length} çağrı, ${harf} harf`);
    const s4 = await girisYap("normal");
    d.kontrol("Selden sonra sunucu ayakta, yeni bağlantı girer", !sunucuKapandi && !!s4);
    if (s4) s4.kapat();
    if (s3) s3.kapat();
    // i) "Hepsini durdur": telefona iptal gider (gönderme sırası boşalır); hemen arkasından gelen yazı gitmez
    await uyu(1100);
    const t7 = Date.now(), b7 = s.gelen.length;
    const dur = await komut(s, "makroHepsiniDurdur");
    s.gonder({ tip: "klavye", y: GIZ });
    await uyu(600);
    d.kontrol("Hepsini durdur: telefona 'iptal' gitti, hemen arkasından gelen yazı bilgisayara gitmedi",
      !!dur && dur.ok !== false && s.gelen.slice(b7).some((m) => m.tip === "klavyeSonuc" && m.iptal === true) && !kuruCagrilar(t7).some((c) => c.islev === "klavyeYazisi"), kuruCagrilar(t7).map((c) => c.islev).join(","));
    // j) İzinli Normal cihaza kilitli sayfa atanırsa (rolü Normal kalsa da) klavye yine reddedilir
    const v0 = kopya(pc.gelen.filter((m) => m.tip === "ayarlar").pop().V);
    const v1 = kopya(v0); v1.cihazlar = (v1.cihazlar || []).filter((c) => c.id !== "cNormal").concat([{ id: "cNormal", ad: "Deneme Normal", tur: "telefon", sayfalar: ["anaSayfa"] }]);
    const kay = await ayarKaydet(pc, v1);
    await uyu(1100);
    const t8 = Date.now();
    s.gonder({ tip: "klavye", t: "enter" }); s.gonder({ tip: "klavye", y: GIZ });
    await uyu(700);
    d.kontrol("İzinli ama kilitli sayfası atanmış Normal cihazdan klavye reddedildi", !!kay && kay.tip === "ayarlarKaydedildi" && !kuruCagrilar(t8).length, kuruCagrilar(t8).map((c) => c.islev).join(","));
    await ayarKaydet(pc, v0); // kilitli sayfa geri kalkar
    // k) Bilgisayar izni kaldırır: hemen bildirilir, yazı yine reddedilir
    const rk = await istek(pc, { tip: "cihazKlavye", id: "cNormal", acik: false }, "cihazRolSonuc");
    const kalkti = await s.bekle((m) => m.tip === "rol" && m.klavye === false, 2000, b7);
    await uyu(1100);
    const t9 = Date.now();
    s.gonder({ tip: "klavye", t: "enter" });
    await uyu(700);
    d.kontrol("Bilgisayar izni kaldırdı: Normal cihaza bildirildi, Enter gitmedi", !!rk && rk.ok && !!kalkti && izinOku() === "yok" && !kuruCagrilar(t9).length);
    s.kapat();
  }
  if (s2) s2.kapat();
  // l) Şifresiz bağlantı (Sahip anahtarıyla bile): reddedilir, kayda ret düşer
  const t10 = Date.now();
  const sz = await girisYap("sahip", { sifreli: false });
  if (sz) {
    const b = sz.gelen.length;
    sz.gonder({ tip: "klavye", y: GIZ }); sz.gonder({ tip: "klavye", t: "enter" }); sz.gonder({ tip: "klavye", h: "v", d: ["ctrl"] });
    await uyu(900);
    d.kontrol("Şifresiz bağlantıdan klavye reddedildi (hiçbir şey gitmedi, telefona ret)", !kuruCagrilar(t10).length && klavyeRed(sz, b).some((m) => /şifreli|encrypted/i.test(m.hata)));
    sz.kapat();
  } else d.kontrol("Şifresiz bağlantı kuruldu", false);
  // m) Kilitli cihaz: kilitli sayfası ne olursa olsun yazamaz
  const t11 = Date.now();
  const kl = await girisYap("kilitli");
  if (kl) {
    hepsi(kl);
    await uyu(900);
    d.kontrol("Kilitli cihazdan klavye reddedildi (hiçbir şey gitmedi)", !kuruCagrilar(t11).length, kuruCagrilar(t11).map((c) => c.islev).join(","));
    kl.kapat();
  } else d.kontrol("Kilitli telefon girdi", false);
  // n) "Cihazı dene" bağlantısı (Sahip taklidiyle bile): hiçbir şey gitmez
  const t12 = Date.now();
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi(); x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cSahip", rol: "sahip" } });
  const xh = await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  hepsi(x);
  await uyu(900);
  d.kontrol("'Cihazı dene' bağlantısından klavye gitmedi (sunucunun verdiği izin de yok)", !!xh && xh.tip === "hosgeldin" && xh.klavye === false && !kuruCagrilar(t12).length, kuruCagrilar(t12).map((c) => c.islev).join(","));
  x.kapat(); pc.kapat();
  // o) Yazılan yazı hiçbir yerde yok: kuru kayıt (bilerek) dışındaki bütün veri dosyaları (kayıt/günlük, iz, ayarlar, cihazlar)
  await uyu(800);
  const ara = (k) => { const l = []; for (const a of fs.readdirSync(k, { withFileTypes: true })) { const p = path.join(k, a.name); if (a.isDirectory()) l.push(...ara(p)); else if (a.name !== "kuru-cagrilar.jsonl") l.push(p); } return l; };
  const bulunan = ara(VERI).filter((p) => { try { return fs.readFileSync(p).includes(r); } catch { return false; } });
  const gunluk = (() => { try { return fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { return ""; } })();
  d.kontrol("Yazılan yazı kayıtta, günlükte, izde ve veri dosyalarında yok; kayıtta sadece içeriksiz 'Klavye kullanıldı' ve izin olayları",
    !bulunan.length && /Klavye kullanıldı/.test(gunluk) && /Cihaza klavye izni verildi/.test(gunluk) && /Klavye izni değiştirme isteği reddedildi/.test(gunluk), bulunan.map((p) => path.relative(VERI, p)).join(", "));
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
}

export async function bolum21() {
// ---------- 21. Pencereler paneli (iş kartı L) ----------
// Sahte pencere/monitör listesi (sahte-pencereler.json; sistem.js kuru çalışma): gerçek pencereler okunmaz, taşınmaz. Liste iki cihaza
// aynı mesajla ve değişince gider; pencere başlığı (benzersiz işaret) hiçbir mesajda ve kayıtta yok; exe/yol telefona gitmez. Telefondan
// sadece sunucunun listelediği kimlik kabul edilir; liste dışı kimlik, exe adı, olmayan ekran, duruşa uymayan/uydurma yerleşim, bilinmeyen
// işlem reddedilir. Şifresiz ve Kilitli cihaz listeyi almaz, işlem yapamaz. Giden komutlar kuru kayıttan.
if (calis(21)) {
  const d = deneme(21, "Pencereler paneli: başlık hiçbir yerde yok, sadece sunucunun kimlikleri, şifresiz ve Kilitli reddedilir, iki cihaz birlikte güncellenir (L)");
  const r = crypto.randomBytes(4).toString("hex"), BASLIK = "GizliBaslik" + r;
  const SAHTE = path.join(VERI, "sahte-pencereler.json");
  const sahteYaz = (pencereler) => fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Sol ekran", ana: true }, { ad: "Sağ ekran", dikey: true }], pencereler }));
  const P1 = [{ exe: "cizim.exe", ad: "Çizim", ekran: 1, baslik: BASLIK + " - belge.psd" }, { exe: "sohbet.exe", ad: "Sohbet", ekran: 2, baslik: BASLIK + " kişi" }];
  sahteYaz(P1);
  const liste = (c, bas = 0) => c.gelen.slice(bas).filter((m) => m.tip === "widget" && m.id === "pencereler" && m.veri).pop() || null;
  const iste = (c) => c.gonder({ tip: "widgetIste", ids: ["pencereler"] });
  // Başlat listesi: bilgisayardan bir program (yol bilgisayarda kalır)
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  // Normal cihaz paneli ancak panelinde Pencereler sayfası varsa kullanır (Z7 B güvenlik; 31. deneme): bu deneme süresince eklenir
  { const V = kopya(await sunucuV()); V.sayfalar.push({ id: "pnSayfa21", ad: "Pencereler", tur: "pencereler", dugmeler: [] });
    const r = await ayarKaydet(pc, V); d.kontrol("Bilgisayar Pencereler paneli sayfasını ekledi", !!r && r.tip === "ayarlarKaydedildi", r ? r.tip : "cevap yok"); }
  const NOT = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "notepad.exe");
  const bk = await istek(pc, { tip: "baslatKaydet", liste: [{ id: "bNot", tur: "program", ad: "Not Defteri", yol: NOT }] }, "baslatKayitSonuc");
  d.kontrol("Bilgisayar Başlat listesine bir program ekledi", !!bk && bk.ok, bk && bk.hata);
  // a) İki şifreli cihaz panele bakıyor: ikisine aynı liste gelir
  const a = await girisYap("normal"), b = await girisYap("sahip2");
  d.kontrol("İki şifreli cihaz girdi", !!a && !!b);
  if (a && b) {
    iste(a); iste(b);
    const la = await a.bekle((m) => m.tip === "widget" && m.id === "pencereler" && m.veri, 5000), lb = await b.bekle((m) => m.tip === "widget" && m.id === "pencereler" && m.veri, 5000);
    const v = la && la.veri;
    d.kontrol("Liste geldi: 2 ekran, programlar ekranlarıyla, Başlat öğesi", !!v && v.monitorler.length === 2 && v.programlar.length === 2 &&
      v.programlar.some((p) => p.ad === "Çizim" && p.ekran === 1) && v.programlar.some((p) => p.ad === "Sohbet" && p.ekran === 2) && v.baslat.length === 1 && v.baslat[0].ad === "Not Defteri",
      v ? JSON.stringify({ monitorler: v.monitorler, programlar: v.programlar.map((p) => p.ad + "@" + p.ekran), baslat: v.baslat.map((x) => x.ad) }) : "liste yok");
    d.kontrol("İki cihaza aynı liste (aynı kimlikler) gitti", !!lb && JSON.stringify(lb.veri) === JSON.stringify(v));
    const alanlar = v ? [...new Set(v.programlar.flatMap(Object.keys).concat(v.baslat.flatMap(Object.keys), v.monitorler.flatMap(Object.keys)))].sort().join(",") : "";
    d.kontrol("Telefona sadece ad, simge, kısa kimlik, ekran no gider (exe, yol, pencere tanıtıcısı, monitör kimliği yok)",
      !!v && !/exe|yol|pencere|kimlik|baslik/.test(alanlar) && !JSON.stringify(v).includes(".exe") && !JSON.stringify(v).includes("Sahte"), alanlar);
    // b) Liste değişince (program başka ekrana geçti, yeni program açıldı) iki cihazda birlikte güncellenir
    const ba = a.gelen.length, bb = b.gelen.length;
    sahteYaz([{ ...P1[0] }, { ...P1[1], ekran: 1 }, { exe: "muzik.exe", ad: "Müzik", ekran: 2, baslik: BASLIK }]);
    const ya = await a.bekle((m) => m.tip === "widget" && m.id === "pencereler" && m.veri && m.veri.programlar.length === 3, 6000, ba);
    const yb = await b.bekle((m) => m.tip === "widget" && m.id === "pencereler" && m.veri && m.veri.programlar.length === 3, 6000, bb);
    d.kontrol("Değişiklik iki cihaza birlikte geldi (Sohbet 1. ekranda, Müzik eklendi; eski kimlikler aynı)", !!ya && !!yb && JSON.stringify(ya.veri) === JSON.stringify(yb.veri) &&
      ya.veri.programlar.some((p) => p.ad === "Sohbet" && p.ekran === 1) && v.programlar.every((p) => ya.veri.programlar.some((x) => x.id === p.id)));
    // Değişmeyen liste yeniden gönderilmez (sel yok)
    await uyu(3500);
    const tekrar = a.gelen.filter((m) => m.tip === "widget" && m.id === "pencereler").length;
    await uyu(3500);
    d.kontrol("Liste değişmezken yeniden gönderilmedi", a.gelen.filter((m) => m.tip === "widget" && m.id === "pencereler").length === tekrar);
    const son = liste(a), id = (ad) => (son.veri.programlar.find((p) => p.ad === ad) || {}).id;
    // c) Doğru işlemler: öne getir, başka ekrana taşı + yerleşim, Başlat'tan aç (kuru kayıttan)
    // Panel açık kaldıkça telefon birkaç saniyede bir ister (sunucu ancak o zaman okur ve kimlikler taze kalır)
    const tazele = setInterval(() => { iste(a); iste(b); }, 4000);
    const sonuc = async (c, m) => { await uyu(350); return istek(c, { tip: "pencereIslem", ...m }, "pencereSonuc", 3000); };
    const t0 = Date.now();
    const s1 = await sonuc(a, { islem: "one", id: id("Çizim") });
    const s2 = await sonuc(b, { islem: "tasi", id: id("Müzik"), ekran: 1, yerlesim: "sol" });
    const s3 = await sonuc(a, { islem: "tasi", id: id("Çizim"), ekran: 2, yerlesim: "ust3" });
    const s4 = await sonuc(a, { islem: "ac", id: son.veri.baslat[0].id });
    await kuruBekle(t0, (c) => c.arg.includes("notepad"), 4000);
    const giden = kuruCagrilar(t0);
    console.log("     kuru çalışmada giden: " + giden.map((c) => `${c.islev}(${c.arg})`).join(" · "));
    d.kontrol("Öne getir / taşı + yerleşim / Başlat'tan aç: cevap tamam, doğru çağrılar gitti",
      !!s1 && s1.ok && !!s2 && s2.ok && !!s3 && s3.ok && !!s4 && s4.ok &&
      giden.some((c) => c.islev === "programiOneAl" && c.arg === '["cizim.exe"]') &&
      giden.some((c) => c.islev === "baslatPenceresiniKoy" && c.arg === '["muzik.exe","",1,"sol"]') &&
      giden.some((c) => c.islev === "baslatPenceresiniKoy" && c.arg === '["cizim.exe","",2,"ust3"]') && giden.some((c) => c.arg.includes("notepad")),
      [s1, s2, s3, s4].map((x) => (x ? (x.ok ? "tamam" : x.hata) : "cevap yok")).join(" | "));
    // d) Liste dışı / uydurma istekler: hiçbiri bilgisayara gitmez, telefona ret
    await uyu(400);
    const t1 = Date.now();
    const kotu = [{ islem: "one", id: "AAAAAAAA" }, { islem: "one", id: "cizim.exe" }, { islem: "one", pencere: 65552 }, { islem: "one", id: { $ne: 1 } },
      { islem: "tasi", id: id("Sohbet"), ekran: 3 }, { islem: "tasi", id: id("Sohbet"), ekran: "1" }, { islem: "tasi", id: id("Sohbet"), ekran: 0 },
      { islem: "tasi", id: id("Sohbet"), ekran: 2, yerlesim: "sol" }, { islem: "tasi", id: id("Sohbet"), ekran: 1, yerlesim: "x;del" }, { islem: "tasi", id: id("Sohbet"), ekran: 1, yerlesim: "__proto__" },
      { islem: "kapat", id: id("Sohbet") }, { islem: "ac", id: id("Sohbet") }, { islem: "one", id: son.veri.baslat[0].id }, { islem: "ac", id: "bNot" }, { islem: "ac", yol: "C:\\Windows\\System32\\cmd.exe" }];
    const cevaplar = [];
    for (const k of kotu) cevaplar.push(await sonuc(a, k));
    const gidenKotu = kuruCagrilar(t1);
    d.kontrol("Liste dışı kimlik, exe adı, pencere tanıtıcısı, olmayan ekran, duruşa uymayan/uydurma yerleşim, bilinmeyen işlem: hiçbiri gitmedi",
      !gidenKotu.length && cevaplar.every((x) => x && x.ok === false && x.hata), gidenKotu.map((c) => c.islev).join(",") + " / " + cevaplar.map((x) => (x ? x.hata : "cevap yok")).join(" | ").slice(0, 200));
    // e) Sel: 60 işlem art arda; en çok aralıkta bir tane gider, sunucu ayakta
    await uyu(400);
    const t2 = Date.now();
    for (let i = 0; i < 60; i++) a.gonder({ tip: "pencereIslem", islem: "one", id: id("Sohbet") });
    await uyu(1200);
    const sel = kuruCagrilar(t2).filter((c) => c.islev === "programiOneAl");
    d.kontrol("Selde işlemler kısıldı (300 ms'de en çok bir; ilki gitti)", sel.length >= 1 && sel.length <= 2 && !sunucuKapandi, sel.length + " çağrı");
    // f) Şifresiz bağlantı: liste gelmez, işlem reddedilir
    const sz = await girisYap("normal", { sifreli: false });
    if (sz) {
      const t3 = Date.now();
      iste(sz); await uyu(2500);
      const sr = await istek(sz, { tip: "pencereIslem", islem: "one", id: id("Sohbet") }, "pencereSonuc", 2000);
      d.kontrol("Şifresiz bağlantıya liste gitmedi, işlem reddedildi, hiçbir şey gitmedi", !liste(sz) && !!sr && !sr.ok && !kuruCagrilar(t3).some((c) => c.islev === "programiOneAl"), sr ? sr.hata : "cevap yok");
      sz.kapat();
    } else d.kontrol("Şifresiz bağlantı kuruldu", false);
    // g) Kilitli cihaz: liste gelmez (başkaları alırken bile), işlem reddedilir
    const kl = await girisYap("kilitli");
    if (kl) {
      const t4 = Date.now();
      iste(kl); iste(a);
      sahteYaz([{ ...P1[0] }, { ...P1[1] }]); // liste değişti: bakan herkese gider, Kilitli'ye gitmemeli
      await a.bekle((m) => m.tip === "widget" && m.id === "pencereler" && m.veri && m.veri.programlar.length === 2, 6000, a.gelen.length);
      await uyu(500);
      const kr = await istek(kl, { tip: "pencereIslem", islem: "one", id: id("Çizim") }, "pencereSonuc", 2000);
      d.kontrol("Kilitli cihaza liste gitmedi, işlem reddedildi, hiçbir şey gitmedi", !liste(kl) && !!kr && !kr.ok && !kuruCagrilar(t4).some((c) => c.islev === "programiOneAl"), kr ? kr.hata : "cevap yok");
      d.kontrol("Kilitli cihaza giden hiçbir mesajda program adı yok", !kl.gelen.some((m) => JSON.stringify(m).includes("Çizim")));
      kl.kapat();
    } else d.kontrol("Kilitli telefon girdi", false);
    // h) Pencere başlığı hiçbir yerde: bağlantılara giden mesajlar ve veri klasörü (kuru kayıt ve sahte liste dosyası hariç)
    await uyu(600);
    const mesajda = [a, b, pc].some((c) => c.gelen.some((m) => JSON.stringify(m).includes(r)));
    const ara = (k) => { const l = []; for (const x of fs.readdirSync(k, { withFileTypes: true })) { const p = path.join(k, x.name); if (x.isDirectory()) l.push(...ara(p)); else if (!["kuru-cagrilar.jsonl", "sahte-pencereler.json"].includes(x.name)) l.push(p); } return l; };
    const bulunan = ara(VERI).filter((p) => { try { return fs.readFileSync(p).includes(r); } catch { return false; } });
    d.kontrol("Pencere başlığı hiçbir mesajda, kayıtta, günlükte, veri dosyasında yok", !mesajda && !bulunan.length, bulunan.map((p) => path.relative(VERI, p)).join(", "));
    clearInterval(tazele);
    a.kapat(); b.kapat();
  }
  { const V = kopya(await sunucuV()); V.sayfalar = V.sayfalar.filter((p) => p.id !== "pnSayfa21"); await ayarKaydet(pc, V); }
  pc.kapat();
  try { fs.rmSync(SAHTE, { force: true }); } catch { /* önemsiz */ }
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
}

export async function bolum26() {
// ---------- 26. Program ışığı (iş kartı DK, Ek 1; sunucu/program-isigi.js; DK3 karar 7) ----------
// Program açan makro düğmesi o program açıkken (sahte-pencereler.json) "açık", öndeyse "önde" ışığı alır. Veri sadece değişince gider;
// içinde sadece düğme kimliği ve 1/2 var: program adı, exe, yol, pencere başlığı yok. Kilitli cihaz almaz. Bilgisayar ve Sahip bütün
// program düğmelerini alır; Normal telefon SADECE kendi sayfalarındaki (gizli olmayan ya da kendine atanmış) düğmeleri alır: sayfada
// olmayan makronun (öndeki programın dolaylı sızması) ve gizli sayfadakinin durumu ona gitmez (DK3 karar 7).
// Bağımsız: kendi cihazlarını (cIsikS, cIsikN) kullanır; önceki denemelerin "şifresiz" işaretlediği cihazlara dayanmaz (DK3 Ek: tam
// turda kalmasının sebebi buydu: cSahip ve cNormal o ana kadar şifresiz işaretlenmiş oluyor, ikinci cihaz bilerek veri almıyordu).
if (calis(26)) {
  const d = deneme(26, "Program ışığı: açık/önde birlikte, Normal sadece kendi sayfasındakini alır, başlık/exe/ad gitmez, Kilitli almaz (DK Ek 1, DK3 karar 7)");
  const r = crypto.randomBytes(4).toString("hex"), BASLIK = "IsikBaslik" + r;
  const SAHTE = path.join(VERI, "sahte-pencereler.json");
  const sahteYaz = (pencereler) => fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler }));
  sahteYaz([{ exe: "oyunum.exe", ad: "Oyunum" + r, ekran: 1, baslik: BASLIK }, { exe: "cizim.exe", ad: "Çizim", ekran: 1, baslik: BASLIK + " belge", onde: true },
    { exe: "gizlisi.exe", ad: "Gizlisi", ekran: 1, baslik: BASLIK }, { exe: "sayfasiz.exe", ad: "Sayfasız", ekran: 1, baslik: BASLIK }]);
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const eski = (await pc.bekle((m) => m.tip === "makrolar", 3000)) || { liste: [], kontroller: [] };
  const yeni = eski.liste.filter((m) => !/^mkIsik/.test(m.id)).concat([
    { id: "mkIsikA", ad: "Oyun aç", adimlar: [{ tur: "ac", yol: String.raw`C:\Oyunlar\Oyunum\oyunum.exe` }] },
    { id: "mkIsikB", ad: "Çizim aç", adimlar: [{ tur: "ac", yol: String.raw`C:\Araclar\cizim.exe` }, { tur: "tus", kodlar: ["KeyA"] }] },
    { id: "mkIsikC", ad: "Kapalı", adimlar: [{ tur: "ac", yol: String.raw`C:\Kapali\yok.exe` }] },
    { id: "mkIsikG", ad: "Gizli sayfadaki", adimlar: [{ tur: "ac", yol: String.raw`C:\Gizli\gizlisi.exe` }] },
    { id: "mkIsikS", ad: "Sayfasız", adimlar: [{ tur: "ac", yol: String.raw`C:\Sayfasiz\sayfasiz.exe` }] }]);
  const mk = await istek(pc, { tip: "makrolarKaydet", liste: yeni, kontroller: eski.kontroller }, "makroKayitSonuc");
  d.kontrol("Bilgisayar beş program açan makro kaydetti", !!mk && mk.ok, mk && mk.hata);
  // Sayfalar: A, B, C görünen bir sayfada; G gizli bir sayfada; S hiçbir sayfada değil
  const v0 = kopya(pc.gelen.filter((m) => m.tip === "ayarlar").pop().V);
  const v1 = kopya(v0);
  v1.sayfalar = (v1.sayfalar || []).filter((p) => !/^isik/.test(p.id)).concat([
    { id: "isikSayfa", ad: "Işık", dugmeler: [{ id: "iA", gorev: { tur: "makro", hedef: "mkIsikA" } }, { id: "iB", parcalar: [{ id: "iB1", gorev: { tur: "makro", hedef: "mkIsikB" } }, { id: "iB2", gorev: { tur: "makro", hedef: "mkIsikC" } }] }] },
    { id: "isikGizli", ad: "Gizli", gizli: true, dugmeler: [{ id: "iG", gorev: { tur: "makro", hedef: "mkIsikG" } }] }]);
  const ak = await ayarKaydet(pc, v1);
  d.kontrol("Bilgisayar ışık sayfalarını kaydetti (biri gizli)", !!ak && ak.tip === "ayarlarKaydedildi");
  const a = await girisYap("isikSahip"), b = await girisYap("isikNormal"), kl = await girisYap("kilitli");
  d.kontrol("Sahip, Normal (kendi cihazları, şifreli) ve Kilitli cihaz girdi", !!a && !!b && !!kl);
  if (a && b && kl) {
    const isik = (m) => m.tip === "widget" && m.id === "programIsigi" && m.veri;
    const iste = (c) => c.gonder({ tip: "widgetIste", ids: ["programIsigi"] });
    const bp = pc.gelen.length, ba = a.gelen.length, bb = b.gelen.length, bk = kl.gelen.length;
    iste(pc); iste(a); iste(b); iste(kl);
    const dolu = (m) => isik(m) && Object.keys(m.veri).length;
    const lp = await pc.bekle(dolu, 5000, bp), la = await a.bekle(dolu, 5000, ba), lb = await b.bekle(dolu, 5000, bb);
    const v = la && la.veri, vb = lb && lb.veri;
    d.kontrol("Sahip: açık program açık (1), öndeki önde (2), kapalının düğmesi yok, sayfasız ve gizli sayfadaki de var",
      !!v && v["m:mkIsikA"] === 1 && v["m:mkIsikB"] === 2 && !("m:mkIsikC" in v) && v["m:mkIsikG"] === 1 && v["m:mkIsikS"] === 1, JSON.stringify(v));
    d.kontrol("Bilgisayar Sahip'le aynı veriyi aldı", !!lp && JSON.stringify(lp.veri) === JSON.stringify(v));
    d.kontrol("Normal sadece kendi sayfasındaki düğmeleri aldı (sayfada olmayan ve gizli sayfadaki makronun durumu gitmedi)",
      !!vb && JSON.stringify(vb) === JSON.stringify({ "m:mkIsikA": 1, "m:mkIsikB": 2 }), JSON.stringify(vb));
    const j = JSON.stringify([...a.gelen.slice(ba), ...b.gelen.slice(bb)].filter((m) => m.tip === "widget" && m.id === "programIsigi"));
    d.kontrol("Veride program adı, exe, yol, pencere başlığı yok", !j.includes(BASLIK) && !j.includes(".exe") && !j.includes("Oyunum") && !/Oyunlar|Araclar|Gizli|Sayfasiz/.test(j));
    // Öndeki program değişince cihazlar birlikte güncellenir; kapanan programın ışığı söner
    const ba2 = a.gelen.length, bb2 = b.gelen.length;
    sahteYaz([{ exe: "oyunum.exe", ad: "Oyunum" + r, ekran: 1, baslik: BASLIK, onde: true }, { exe: "sayfasiz.exe", ad: "Sayfasız", ekran: 1, baslik: BASLIK }]);
    iste(a);
    const ya = await a.bekle((m) => isik(m) && m.veri["m:mkIsikA"] === 2, 6000, ba2), yb = await b.bekle((m) => isik(m) && m.veri["m:mkIsikA"] === 2, 6000, bb2);
    d.kontrol("Değişiklik iki cihaza birlikte (oyun önde, çizim kapandı: ışığı yok; Normal yine sadece kendi sayfasındakini aldı)",
      !!ya && !!yb && JSON.stringify(ya.veri) === JSON.stringify({ "m:mkIsikA": 2, "m:mkIsikS": 1 }) && JSON.stringify(yb.veri) === JSON.stringify({ "m:mkIsikA": 2 }), [ya, yb].map((x) => x && JSON.stringify(x.veri)).join(" | "));
    // Sadece Normal'in görmediği düğme değişince Normal'e mesaj gitmez (değişti bilgisi de sızmaz); veri değişmezken kimseye yeniden gitmez
    await uyu(2000);
    const say = (c) => c.gelen.filter(isik).length, nb0 = say(b), ba3 = a.gelen.length;
    sahteYaz([{ exe: "oyunum.exe", ad: "Oyunum" + r, ekran: 1, baslik: BASLIK, onde: true }]);
    iste(a);
    const ya3 = await a.bekle((m) => isik(m) && !("m:mkIsikS" in m.veri), 6000, ba3);
    await uyu(1500);
    d.kontrol("Sayfasız programın kapanması Sahip'e gitti, Normal'e hiçbir mesaj gitmedi", !!ya3 && say(b) === nb0, `Normal ${nb0} → ${say(b)}`);
    const nb1 = say(b);
    for (let i = 0; i < 3; i++) { iste(a); await uyu(1500); }
    d.kontrol("Veri değişmezken öbür cihaza yeniden gönderilmedi", say(b) === nb1, nb1 + " → " + say(b));
    d.kontrol("Kilitli cihaz ışık verisi almadı", !kl.gelen.slice(bk).some((m) => m.tip === "widget" && m.id === "programIsigi"));
    // Şifresiz işaretli cihaz (cNormal; önceki denemelerde işaretlenmiş olabilir) ya da şifresiz bağlantı ışık almaz
    // cNormal'ın anahtarıyla (cIsikN'i "şifresiz" işaretlemesin: 27 onu şifreli Normal telefon olarak kullanıyor)
    const sz = baglan({ sifreli: false }); await sz.acildi(); sz.gonder({ tip: "merhaba", anahtar: K.normal }); await sz.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
    const bsz = sz.gelen.length; iste(sz); await uyu(1500);
    d.kontrol("Şifresiz bağlantı ışık verisi almadı", !sz.gelen.slice(bsz).some((m) => m.tip === "widget" && m.id === "programIsigi"));
    sz.kapat();
    // Kayıtta ve sunucu çıktısında pencere başlığı yok
    let gunluk = ""; try { gunluk = fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { /* yok */ }
    d.kontrol("Pencere başlığı kayda ve sunucu çıktısına yazılmadı", !gunluk.includes(BASLIK) && !sunucuCikti.join("").includes(BASLIK));
  }
  for (const c of [a, b, kl]) if (c) c.kapat();
  const geri = await istek(pc, { tip: "makrolarKaydet", liste: eski.liste, kontroller: eski.kontroller }, "makroKayitSonuc");
  const geriV = await ayarKaydet(pc, v0);
  d.kontrol("Makrolar ve sayfalar eski haline döndü", !!geri && geri.ok && !!geriV && geriV.tip === "ayarlarKaydedildi", geri && geri.hata);
  try { fs.rmSync(SAHTE); } catch { /* yok */ }
  pc.kapat();
}
}

export async function bolum28() {
// ---------- 28. Topuz 2: profil sabitleme + telefonun tuş listesi (isler/D-topuz-2.md) ----------
// Sabitlemeyi bilgisayar ve Sahip yapar, Normal yapamaz; sabitken öndeki program (sahte-pencereler.json) değişse de profil değişmez, durum
// iki cihaza birlikte gider; kaldırınca otomatik tanıma döner. Sahip telefondan kaydedilen yeni kısayol telefonun tuş listesinden olmalı
// (Win, listede olmayan tuş, iki asıl tuş reddedilir); listedeki "\" (Türkçe Q'da AltGr) kuru çalışmada karakter olarak gönderilir.
if (calis(28)) {
  const d = deneme(28, "Topuz 2: sabitleme (bilgisayar/Sahip, Normal değil, iki cihaza birlikte) + telefon tuş listesi doğrulaması");
  const SAHTE = path.join(VERI, "sahte-pencereler.json");
  const onde = (exe) => fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: [{ exe, ad: exe, ekran: 1, onde: true }] }));
  onde("blender.exe");
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await istek(pc, { tip: "cihazRol", id: "cSahip", rol: "sahip" }, "cihazRolSonuc");
  let tanim0 = await pc.bekle((m) => m.tip === "topuzTanim", 3000);
  // Otomatik topuz (Z8 karar 47): yeni kurulumda hazır program profili yok; denemenin kullandığı üç profili bilgisayar kurar
  if (tanim0 && !tanim0.profiller.some((p) => p.id === "photoshop")) {
    const bir = { 1: { ad: "Deneme", arti: { tur: "fareTekerlek", yon: "yukari", miktar: 1, tuslar: [] }, eksi: null } };
    const l = [...tanim0.profiller, ...[["photoshop", "photoshop.exe"], ["blender", "blender.exe"], ["afterEffects", "afterfx.exe"]].map(([id, exe]) => ({ id, ad: id, programlar: [exe], topuzlar: bir }))];
    const kr0 = await istek(pc, { tip: "topuzKaydet", temel: tanim0.surum, profiller: l }, "topuzKayitSonuc");
    d.kontrol("Bilgisayar üç program profilini kurdu (deneme hazırlığı)", !!kr0 && kr0.ok === true, kr0 && kr0.hata);
    tanim0 = (await pc.bekle((m) => m.tip === "topuzTanim" && m.surum === (kr0 && kr0.surum), 3000)) || tanim0;
  }
  // Önceki denemeler cSahip'i şifresiz işaretlemiş olabilir (25'teki gibi): hâlâ Sahip ve şifresiz olmayan cihaz seçilir
  const s = await girisYap(yazanSahip()), n = await girisYap("normal");
  d.kontrol("Bilgisayar, Sahip ve Normal girdi", !!tanim0 && !!s && !!n);
  if (tanim0 && s && n) {
    const durum = (c, fn, bas, ms = 4000) => c.bekle((m) => m.tip === "topuzDurum" && fn(m), ms, bas);
    const st = await s.bekle((m) => m.tip === "topuzTanim", 3000);
    const tl = st && st.tuslar;
    d.kontrol("Sahip tuş listesini aldı (Ctrl/Shift/Alt, adlı tuşlar, \"\\\"; Win yok)", !!tl && tl.degistirici.join() === "ControlLeft,ShiftLeft,AltLeft" && tl.adli.includes("F13") && tl.karakter.includes("\\") && !JSON.stringify(tl).includes("Meta"));
    d.kontrol("Normal cihaza tanım (tuş listesi) gitmedi", !n.gelen.some((m) => m.tip === "topuzTanim"));
    d.kontrol("Öndeki programa göre profil (Blender)", !!(await durum(n, (m) => m.profilId === "blender" && !m.sabit, 0)));
    // Normal sabitleyemez
    const nr = await istek(n, { tip: "topuzSabitle", profil: "photoshop" }, "topuzSabitSonuc");
    d.kontrol("Normal cihaz sabitleyemez", !!nr && nr.ok === false, nr && nr.hata);
    // İnceleme bulgusu 6: Kilitli ve şifresiz bağlanan Sahip de sabitleyemez
    const kl = await girisYap("kilitli"), ss = await girisYap("sahipSifresiz", { sifreli: false });
    for (const [ad, c] of [["Kilitli cihaz", kl], ["Şifresiz bağlanan Sahip", ss]]) {
      const r = c ? await istek(c, { tip: "topuzSabitle", profil: "photoshop" }, "topuzSabitSonuc", 2000) : null;
      d.kontrol(`${ad} sabitleyemez`, !!c && (!r || r.ok === false), c ? r && r.hata : "giremedi");
    }
    for (const c of [kl, ss]) if (c) c.kapat();
    // Sahip sabitler; iki cihaz birlikte görür
    let bs = s.gelen.length, bn = n.gelen.length;
    const sr = await istek(s, { tip: "topuzSabitle", profil: "photoshop" }, "topuzSabitSonuc");
    const ds = await durum(s, (m) => m.profilId === "photoshop" && m.sabit === true, bs), dn = await durum(n, (m) => m.profilId === "photoshop" && m.sabit === true, bn);
    d.kontrol("Sahip sabitledi; Sahip ve Normal birlikte Photoshop (sabit) görür", !!sr && sr.ok === true && !!ds && !!dn, sr && sr.hata);
    d.kontrol("Olmayan profil sabitlenemez", (await istek(s, { tip: "topuzSabitle", profil: "olmayan" }, "topuzSabitSonuc")).ok === false);
    // Öndeki program değişse de profil kalır
    bn = n.gelen.length; onde("afterfx.exe"); await uyu(2200);
    const kayma = n.gelen.slice(bn).filter((m) => m.tip === "topuzDurum" && m.profilId !== "photoshop");
    d.kontrol("Sabitken öndeki program (After Effects) değişse de profil değişmedi", !kayma.length, JSON.stringify(kayma.slice(0, 1)));
    // Sabit kaldırılınca otomatik tanıma döner
    bs = s.gelen.length; bn = n.gelen.length;
    const kr = await istek(s, { tip: "topuzSabitle", profil: "" }, "topuzSabitSonuc");
    d.kontrol("Sabit kaldırılınca öndeki programın profili (After Effects) iki cihazda", !!kr && kr.ok && !!(await durum(n, (m) => m.profilId === "afterEffects" && !m.sabit, bn)) && !!(await durum(s, (m) => m.profilId === "afterEffects" && !m.sabit, bs)));
    // Telefon tuş listesi: Sahip'in kaydettiği kısayollar
    const genelLe = (islem) => {
      const l = JSON.parse(JSON.stringify(tanim0.profiller)), g = l.find((p) => p.id === "genel");
      g.topuzlar["1"] = { ...(g.topuzlar["1"] || { ad: "Deneme", arti: { tur: "fareTekerlek", yon: "yukari", miktar: 1, tuslar: [] }, eksi: null }), sol: { ad: "Deneme", islem } };
      return l;
    };
    const kaydet = async (islem) => {
      const son = [...s.gelen].reverse().find((m) => m.tip === "topuzTanim");
      return istek(s, { tip: "topuzKaydet", temel: son && son.surum, profiller: genelLe(islem) }, "topuzKayitSonuc");
    };
    for (const [ad, islem] of [["Win + R", { tur: "tus", kodlar: ["MetaLeft", "KeyR"] }], ["listede olmayan tuş (PrintScreen)", { tur: "tus", kodlar: ["PrintScreen"] }],
      ["iki asıl tuş", { tur: "tus", kodlar: ["KeyA", "KeyB"] }], ["Win + karakter", { tur: "tus", kodlar: ["MetaLeft"], karakter: "r" }], ["uydurma tuş adı", { tur: "tus", kodlar: ["Tus999"] }]]) {
      const r = await kaydet(islem);
      d.kontrol(`Sahip telefondan ${ad} kaydedemez`, !!r && r.ok === false, r && r.hata);
    }
    // İnceleme bulgusu 3: yasak birleşimler telefon listesinden geçmez
    for (const [ad, islem] of [["Alt + F4", { tur: "tus", kodlar: ["AltLeft", "F4"] }], ["Alt + Tab", { tur: "tus", kodlar: ["AltLeft", "Tab"] }],
      ["Ctrl + Esc", { tur: "tus", kodlar: ["ControlLeft", "Escape"] }], ["Ctrl + Shift + Esc", { tur: "tus", kodlar: ["ControlLeft", "ShiftLeft", "Escape"] }]]) {
      const r = await kaydet(islem);
      d.kontrol(`Sahip telefondan yasak birleşim ${ad} kaydedemez`, !!r && r.ok === false, r && r.hata);
    }
    const iyi = await kaydet({ tur: "tus", kodlar: ["ControlLeft"], karakter: "\\" });
    d.kontrol("Sahip telefondan listedeki Ctrl + \\ kısayolunu kaydeder", !!iyi && iyi.ok === true, iyi && iyi.hata);
    // Bilgisayar listedeki dışında da kaydedebilir (tuşa basarak yakalama yolu değişmedi)
    const pcSon = await pc.bekle((m) => m.tip === "topuzTanim" && m.surum > tanim0.surum, 3000);
    const pr = await istek(pc, { tip: "topuzKaydet", temel: pcSon && pcSon.surum, profiller: genelLe({ tur: "tus", kodlar: ["ControlLeft", "PrintScreen"] }) }, "topuzKayitSonuc");
    d.kontrol("Bilgisayar listede olmayan tuşu yine kaydedebilir", !!pr && pr.ok === true, pr && pr.hata);
    let sonTanim = await pc.bekle((m) => m.tip === "topuzTanim" && m.surum > (pcSon ? pcSon.surum : 0), 3000);
    // İnceleme bulgusu 2: bilgisayarın kaydettiği Win'li birleşimi Sahip başka yere (aynı topuzun sağ düğmesi, başka profil) kopyalayamaz;
    // aynı yerde değişmeden kalması kaydı engellemez
    const WIN = { tur: "tus", kodlar: ["MetaLeft", "KeyR"] };
    const wr = await istek(pc, { tip: "topuzKaydet", temel: sonTanim && sonTanim.surum, profiller: genelLe(WIN) }, "topuzKayitSonuc");
    d.kontrol("Bilgisayar Win + R kaydedebilir", !!wr && wr.ok === true, wr && wr.hata);
    const winT = await s.bekle((m) => m.tip === "topuzTanim" && m.surum === (wr && wr.surum), 3000);
    const kopyaKaydet = (fn) => { const l = JSON.parse(JSON.stringify(winT ? winT.profiller : [])); fn(l); return istek(s, { tip: "topuzKaydet", temel: winT && winT.surum, profiller: l }, "topuzKayitSonuc"); };
    const k1 = await kopyaKaydet((l) => { const g = l.find((p) => p.id === "genel"); g.topuzlar["1"].sag = { ad: "Kopya", islem: WIN }; });
    d.kontrol("Sahip Win + R'yi aynı topuzun başka düğmesine kopyalayamaz", !!k1 && k1.ok === false, k1 && k1.hata);
    const k2 = await kopyaKaydet((l) => { const p = l.find((x) => x.id !== "genel"); const n = Object.keys(p.topuzlar)[0]; p.topuzlar[n] = { ...p.topuzlar[n], sol: { ad: "Kopya", islem: WIN } }; });
    d.kontrol("Sahip Win + R'yi başka profile kopyalayamaz", !!k2 && k2.ok === false, k2 && k2.hata);
    const k3 = await kopyaKaydet((l) => { const g = l.find((p) => p.id === "genel"); g.topuzlar["1"].ad = "Yeni ad"; });
    d.kontrol("Win + R yerinde değişmeden kalırken Sahip başka şeyi kaydedebilir", !!k3 && k3.ok === true, k3 && k3.hata);
    sonTanim = await pc.bekle((m) => m.tip === "topuzTanim" && m.surum === (k3 && k3.surum), 3000) || [...pc.gelen].reverse().find((m) => m.tip === "topuzTanim");
    // Sahip'in kaydettiği Ctrl + \ basılınca: kuru çalışmada karakter olarak gider (Türkçe Q'da AltGr'yi sistem-windows.js ekler)
    await istek(pc, { tip: "topuzKaydet", temel: sonTanim && sonTanim.surum, profiller: genelLe({ tur: "tus", kodlar: ["ControlLeft"], karakter: "\\" }) }, "topuzKayitSonuc");
    onde("bilinmeyen-deneme.exe"); await uyu(900);
    const once = Date.now();
    const b = await komut(s, "topuz", { no: "1", dugme: "sol" });
    const gitti = await kuruBekle(once, (x) => x.islev === "karakterKisayolGonder" && x.arg.includes("ControlLeft") && x.arg.includes("\\\\"));
    d.kontrol("Basılınca Ctrl + \\ karakter yoluyla gönderildi (kuru çalışma, gerçek tuş yok)", !!b && b.ok !== false && gitti, b && JSON.stringify(b).slice(0, 160));
    // Eski profiller geri
    const geriT = [...pc.gelen].reverse().find((m) => m.tip === "topuzTanim");
    const geri = await istek(pc, { tip: "topuzKaydet", temel: geriT && geriT.surum, profiller: tanim0.profiller }, "topuzKayitSonuc");
    d.kontrol("Topuz profilleri eski haline döndü", !!geri && geri.ok, geri && geri.hata);
  }
  for (const c of [s, n]) if (c) c.kapat();
  try { fs.rmSync(SAHTE); } catch { /* yok */ }
  pc.kapat();
  // İnceleme bulguları 1 ve 3: kötü hazırlanmış kısayol dosyaları. Sahte kurulum klasörleri (geçici klasörde; ProgramFiles/APPDATA ayrı
  // süreçte buraya çevrilir, gerçek programlara bakılmaz): After Effects dosyasında yasak birleşimler, Premiere'de 4 MB kapanmayan öğe.
  {
    const { spawnSync } = await import("node:child_process");
    const T = path.join(VERI, "kisayol-sahte"), PF = path.join(T, "pf"), AD = path.join(T, "appdata");
    const ae = path.join(PF, "Adobe", "Adobe After Effects 2026", "Support Files"); fs.mkdirSync(ae, { recursive: true }); fs.writeFileSync(path.join(ae, "AfterFX.exe"), "");
    const aeks = path.join(AD, "Adobe", "After Effects", "26.0", "aeks"); fs.mkdirSync(aeks, { recursive: true });
    fs.writeFileSync(path.join(aeks, "After Effects Default.txt"), '# Text File Version 1.1\n["** header **"]\n["CCompCompCmd"]\n\t"CompTimeZoomIn" = "(Alt+F4)"\n\t"CompTimeZoomOut" = "(Ctrl+Esc)"\n\t"NextKeyframe" = "(Ctrl+Shift+Esc)"\n\t"PrevKeyframe" = "(Alt+Tab)"\n["CCompTime"]\n\t"TimeStepForward" = "(Ctrl+PageDOWN)"\n');
    const pr = path.join(PF, "Adobe", "Adobe Premiere Pro 2026"); fs.mkdirSync(path.join(pr, "Keyboard Shortcuts", "en"), { recursive: true }); fs.writeFileSync(path.join(pr, "Adobe Premiere Pro.exe"), "");
    fs.writeFileSync(path.join(pr, "Keyboard Shortcuts", "en", "Adobe Premiere Pro Defaults.kys"), "<?xml version='1.0'?><PremiereData><shortcuts><context.global>" + "<item.1>".repeat(Math.floor(4e6 / 8) - 20));
    const kod = `import { isTuslari } from ${JSON.stringify(pathToFileURL(path.join(KOK, "sunucu", "kisayollar.js")).href)};
const a = isTuslari("afterEffects", ""); const t = performance.now(); const p = isTuslari("premiere", ""); const ms = performance.now() - t;
console.log("SONUC " + JSON.stringify({ ae: Object.fromEntries(a), ms: Math.round(ms), premiere: p.size }));`;
    // Ortam değişkeni adları Windows'ta büyük/küçük harf ayrımsız: eski adların her biçimi çıkarılır
    const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(programfiles|programw6432|appdata)$/i.test(k))), ProgramFiles: PF, APPDATA: AD, YONGA_KURU: "1", YONGA_VERI: path.join(T, "veri") };
    const t0 = Date.now(), r = spawnSync(process.execPath, ["--input-type=module", "-e", kod], { env, encoding: "utf8", timeout: 20000, windowsHide: true });
    const sure = Date.now() - t0, satir = String(r.stdout || "").split(/\r?\n/).find((x) => x.startsWith("SONUC ")), o = satir ? JSON.parse(satir.slice(6)) : null;
    d.kontrol("Kısayol dosyası denemesi çalıştı (sahte kurulum)", !!o && !!o.ae.kareIleri, o ? "" : String(r.stderr || r.error || "").slice(0, 300));
    if (o) {
      d.kontrol("Dosyadaki Alt+F4, Ctrl+Esc, Ctrl+Shift+Esc, Alt+Tab düğmeye/topuza geçmedi; düzgün tuş (Ctrl+PageDown) geçti",
        ["zamanYakinlastir", "zamanUzaklastir", "sonrakiAnahtar", "oncekiAnahtar"].every((k) => !o.ae[k]) && JSON.stringify(o.ae.kareIleri.kodlar) === '["ControlLeft","PageDown"]', JSON.stringify(o.ae).slice(0, 200));
      d.kontrol(`4 MB bozuk .kys sunucuyu durdurmadı (okuma ${o.ms} ms, süreç ${sure} ms; standart liste kaldı)`, o.ms < 2000 && o.premiere > 0);
    }
  }
}
}

export async function bolum41() {
// ---------- 41. Programa bağlı akıllı tekerlek (Z9 B; sunucu/topuz.js hedeftenCoz) ----------
// Panel düğmesinin hedefi "N:<profil>": o profilin N. tekerleği, sadece profil etkinken (program önde) iş gönderir. Program önde değilken
// telefon ısrar etse de (çevirme "kontrol" ve basma "topuz" komutu) sunucu tuş göndermez; bozuk/uydurma hedef de göndermez. Eski yuva
// ("topuz-1") öndeki programa göre aynen çalışır. Programlı profili sadece bilgisayar kurar (değişmedi). Kuru çalışma: gerçek tuş yok.
if (calis(41)) {
  const d = deneme(41, "Programa bağlı akıllı tekerlek: program önde değilken sunucu iş göndermez (telefon ısrar etse de), bozuk hedef reddedilir, eski yuva aynen");
  const SAHTE = path.join(VERI, "sahte-pencereler.json");
  const onde = (exe) => fs.writeFileSync(SAHTE, JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: [{ exe, ad: exe, ekran: 1, onde: true }] }));
  onde("baska41.exe");
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const tanim0 = await pc.bekle((m) => m.tip === "topuzTanim", 3000);
  const tus = (k) => ({ tur: "tus", kodlar: [k] });
  let s = null;
  if (tanim0) {
    const l = JSON.parse(JSON.stringify(tanim0.profiller)).filter((p) => p.id !== "s41");
    l.find((p) => p.id === "genel").topuzlar["1"] = { ad: "Genel dene", arti: tus("F17"), eksi: tus("F18") };
    l.push({ id: "s41", ad: "S41", programlar: ["s41.exe"], topuzlar: { 1: { ad: "Dene", arti: tus("F13"), eksi: tus("F14"), bas: { ad: "Bas", islem: tus("F15") } } } });
    const kr = await istek(pc, { tip: "topuzKaydet", temel: tanim0.surum, profiller: l }, "topuzKayitSonuc");
    d.kontrol("Bilgisayar programlı profili kurdu (deneme hazırlığı)", !!kr && kr.ok === true, kr && kr.hata);
    s = await girisYap(yazanSahip());
  }
  d.kontrol("Bilgisayar ve Sahip girdi", !!tanim0 && !!s);
  if (tanim0 && s) {
    const gitti = (t, k, ms = 1500) => kuruBekle(t, (x) => /kisayol/i.test(x.islev) && String(x.arg).includes(k), ms);
    const cevir = (id) => s.gonder({ tip: "kontrol", id, yon: "arti", adim: 1 });
    const dr = await s.bekle((m) => m.tip === "topuzDurum" && (m.programlar || []).some((p) => p.id === "s41") && m.profilId !== "s41", 4000);
    d.kontrol("Telefona programa bağlı tekerleğin etiketi gider (tuş ve program dosya adı gitmez)", !!dr && !JSON.stringify(dr.programlar).includes("F13") && !JSON.stringify(dr).includes("s41.exe"), dr ? JSON.stringify(dr.programlar).slice(0, 160) : "durum gelmedi");
    // Program önde değil: çevirme ve basma gitmez
    let t0 = Date.now();
    cevir("topuz-1:s41"); await uyu(300); cevir("topuz-1:s41");
    d.kontrol("Program önde değilken çevirme tuş göndermedi", !(await gitti(t0, "F13")));
    const b0 = await komut(s, "topuz", { no: "1:s41", dugme: "bas" });
    d.kontrol("Program önde değilken ortasına basma reddedildi, tuş gitmedi", !!b0 && b0.ok === false && !(await gitti(t0, "F15", 600)), b0 && JSON.stringify(b0).slice(0, 160));
    // Eski yuva aynı anda öndeki programa göre çalışır (Genel)
    t0 = Date.now(); cevir("topuz-1");
    d.kontrol("Eski yuva (topuz-1) öndeki programa göre (Genel) çalıştı", await gitti(t0, "F17"));
    // Bozuk / uydurma hedefler
    t0 = Date.now();
    for (const id of ["topuz-9:s41", "topuz-1:olmayan", "topuz-1:s41:x", "topuz-1:../genel", "topuz-1:genel", "topuz-01:s41"]) cevir(id);
    const bozuk = [];
    for (const no of ["9:s41", "1:olmayan", "1:s41:x", "1:genel", { x: 1 }]) { const r = await komut(s, "topuz", { no, dugme: "bas" }); if (!r || r.ok !== false) bozuk.push(JSON.stringify(no)); }
    d.kontrol("Bozuk/uydurma hedef iş göndermedi (çevirme ve basma)", !bozuk.length && !(await gitti(t0, "F1", 600)), bozuk.join(", "));
    // Program öne gelince çalışır
    onde("s41.exe");
    const de = await s.bekle((m) => m.tip === "topuzDurum" && m.profilId === "s41", 4000);
    t0 = Date.now(); cevir("topuz-1:s41");
    d.kontrol("Program öndeyken çevirme kendi tuşunu gönderdi", !!de && await gitti(t0, "F13"));
    const b1 = await komut(s, "topuz", { no: "1:s41", dugme: "bas" });
    d.kontrol("Program öndeyken ortasına basma kendi tuşunu gönderdi", !!b1 && b1.ok !== false && await gitti(t0, "F15"), b1 && JSON.stringify(b1).slice(0, 160));
    // Şifresiz bağlanan Sahip program öndeyken de tetikleyemez (tetikleme sadece yerel / şifreli)
    const ss = await girisYap("sahipSifresiz", { sifreli: false });
    if (ss) {
      t0 = Date.now(); ss.gonder({ tip: "kontrol", id: "topuz-1:s41", yon: "arti", adim: 1 });
      const bs = await komut(ss, "topuz", { no: "1:s41", dugme: "bas" });
      d.kontrol("Şifresiz bağlantı programa bağlı tekerleği tetikleyemez", !(await gitti(t0, "F13", 800)) && !!bs && bs.ok === false, bs && JSON.stringify(bs).slice(0, 120));
      ss.kapat();
    }
    const geriT = [...pc.gelen].reverse().find((m) => m.tip === "topuzTanim");
    const geri = await istek(pc, { tip: "topuzKaydet", temel: geriT && geriT.surum, profiller: tanim0.profiller }, "topuzKayitSonuc");
    d.kontrol("Topuz profilleri eski haline döndü", !!geri && geri.ok, geri && geri.hata);
  }
  if (s) s.kapat();
  try { fs.rmSync(SAHTE); } catch { /* yok */ }
  pc.kapat();
}

// ---------- Özet ----------
}

export async function bolum55() {
// ---------- 55. Kilitli cihaz: tekerleğin ortasına / akıllı tekerleğin düğmelerine bağlı makro (KR 4, karar 15.12) ----------
// Bağlı makro kilitli cihazda ancak o makronun düğmesi kilitli sayfada da varsa çalışır; çevirme ve ortaya bağlı tuş çalışmaya
// devam eder; kilitli olmayan cihazda değişiklik yok. mkKilit'in düğmesi kilitli sayfada var, mkIzinli'ninki yok (saldiri-ortak.mjs).
if (calis(55)) {
  const d = deneme(55, "Kilitli cihaz tekerleğin ortasından / akıllı tekerleğin düğmelerinden, düğmesi sayfasında olmayan makroyu çalıştıramaz (KR 4)");
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const mk0 = await pc.bekle((m) => m.tip === "makrolar", 3000), tz0 = await pc.bekle((m) => m.tip === "topuzTanim", 3000);
  const Vonce = kopya(await sunucuV());
  const tus = (k) => ({ tur: "tus", kodlar: [k] }), mk = (id) => ({ tur: "makro", id });
  let kl = null, n = null;
  if (mk0 && tz0) {
    const tek = (id, orta) => ({ id, ad: id, tur: "tekerlek", hassasiyet: 15, arti: tus("F19"), eksi: tus("F20"), orta });
    const m1 = await istek(pc, { tip: "makrolarKaydet", temel: mk0.surum, liste: mk0.liste, kontroller: [...mk0.kontroller, tek("t55yok", mk("mkIzinli")), tek("t55var", mk("mkKilit")), tek("t55tus", tus("F21"))] }, "makroKayitSonuc");
    const l = kopya(tz0.profiller);
    l.find((p) => p.id === "genel").topuzlar["1"] = { ad: "Dene", arti: tus("F22"), eksi: tus("F23"), bas: { ad: "Bas", islem: mk("mkIzinli") }, sol: { ad: "Sol", islem: mk("mkIzinli") }, sag: { ad: "Sağ", islem: mk("mkKilit") } };
    const t1 = await istek(pc, { tip: "topuzKaydet", temel: tz0.surum, profiller: l }, "topuzKayitSonuc");
    const V1 = kopya(Vonce), ks = V1.sayfalar.find((x) => x.id === "kilitSayfa");
    for (const id of ["t55yok", "t55var", "t55tus"]) ks.dugmeler.push({ id: "d" + id, gorev: { tur: "tekerlek", hedef: id } });
    ks.dugmeler.push({ id: "d55topuz", gorev: { tur: "topuz", hedef: "1" } });
    const kv = await ayarKaydet(pc, V1);
    kl = await girisYap("kilitli"); n = await girisYap("sahip2");
    d.kontrol("Tekerlekler, akıllı tekerlek ve kilitli sayfa kuruldu; cihazlar girdi", !!m1 && m1.ok && !!t1 && t1.ok && !!kv && kv.tip === "ayarlarKaydedildi" && !!kl && !!n,
      JSON.stringify([m1 && m1.hata, t1 && t1.hata, kv && kv.tip]));
  } else d.kontrol("Bilgisayar tanımları aldı", false);
  if (kl && n) {
    const tusGitti = (t, k, ms = 3000) => kuruBekle(t, (x) => /kisayol/i.test(x.islev) && String(x.arg).includes(k), ms);
    const orta = (c, id) => c.gonder({ tip: "kontrol", id, yon: "orta" });
    const ornek = async (ad) => { const t = Date.now(); const r = await komut(pc, "makro", { id: ad }); await uyu(600); const c = kuruCagrilar(t); return { ok: !!r && r.ok, c }; };
    // Önce: iki makronun kuru kayıttaki izi (bilgisayardan çalıştırarak öğrenilir; ad uydurulmaz)
    const i1 = await ornek("mkIzinli"), i2 = await ornek("mkKilit");
    const iz = (x) => x.islev + JSON.stringify(x.arg), z1 = i1.c[0] && iz(i1.c[0]), z2 = i2.c[0] && iz(i2.c[0]);
    d.kontrol("İki makronun kuru kayıttaki izi ayrı", !!z1 && !!z2 && z1 !== z2, z1 + " / " + z2);
    const calisti = (t, z, ms) => kuruBekle(t, (x) => iz(x) === z, ms);
    let t = Date.now(), b = kl.gelen.length;
    orta(kl, "t55yok");
    const h = await kl.bekle((m) => m.tip === "kontrolSonuc" && m.ok === false, 3000, b);
    d.kontrol("Tekerleğin ortasındaki makro, düğmesi sayfada yokken çalışmadı", !(await calisti(t, z1, 1200)));
    d.kontrol("Kilitli telefona sade bir söz gitti", !!h && /kilitli/i.test(h.hata || ""), h && h.hata);
    for (const dugme of ["bas", "sol"]) {
      t = Date.now();
      const r = await komut(kl, "topuz", { no: "1", dugme });
      d.kontrol("Akıllı tekerleğin düğmesindeki (" + dugme + ") makro reddedildi, çalışmadı", !!r && r.ok === false && /kilitli/i.test(r.hata || "") && !(await calisti(t, z1, 1200)), r && JSON.stringify(r).slice(0, 140));
    }
    // Düğmesi kilitli sayfada olan makro çalışır
    t = Date.now(); orta(kl, "t55var");
    d.kontrol("Düğmesi sayfada olan makro tekerleğin ortasından çalıştı", await calisti(t, z2, 4000));
    await uyu(500); t = Date.now();
    const rs = await komut(kl, "topuz", { no: "1", dugme: "sag" });
    d.kontrol("Düğmesi sayfada olan makro akıllı tekerleğin yan düğmesinden çalıştı", !!rs && rs.ok !== false && await calisti(t, z2, 4000), rs && rs.hata);
    // Çevirme ve ortaya bağlı tuş çalışır
    t = Date.now(); kl.gonder({ tip: "kontrol", id: "t55yok", yon: "arti", adim: 1 }); kl.gonder({ tip: "kontrol", id: "topuz-1", yon: "arti", adim: 1 }); orta(kl, "t55tus");
    d.kontrol("Çevirme (tekerlek ve akıllı tekerlek) ve ortaya bağlı tuş kilitli cihazda çalışıyor", await tusGitti(t, "F19") && await tusGitti(t, "F22") && await tusGitti(t, "F21"));
    // Kilitli olmayan cihazda değişiklik yok
    t = Date.now(); orta(n, "t55yok");
    d.kontrol("Kilitli olmayan cihazda aynı orta makrosu çalışıyor", await calisti(t, z1, 4000));
  }
  const geriV = await ayarKaydet(pc, Object.assign(kopya(await sunucuV()), { sayfalar: Vonce.sayfalar }));
  const sonM = [...pc.gelen].reverse().find((m) => m.tip === "makrolar"), sonT = [...pc.gelen].reverse().find((m) => m.tip === "topuzTanim");
  const g1 = mk0 && await istek(pc, { tip: "makrolarKaydet", temel: sonM.surum, liste: mk0.liste, kontroller: mk0.kontroller }, "makroKayitSonuc");
  const g2 = tz0 && await istek(pc, { tip: "topuzKaydet", temel: sonT.surum, profiller: tz0.profiller }, "topuzKayitSonuc");
  d.kontrol("Tanımlar geri alındı", !!geriV && geriV.tip === "ayarlarKaydedildi" && !!g1 && g1.ok && !!g2 && g2.ok, JSON.stringify([g1 && g1.hata, g2 && g2.hata]));
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
  for (const c of [kl, n, pc]) if (c) c.kapat();
}
}
