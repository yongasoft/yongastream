// Saldırı denemesi, tanımlar ve kayıtlar: geri alma, foto/klip, hata günlüğü, cihazın gösterdikleri, düğme düzeni.
// Bölümler: 6, 14, 17, 18, 24. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { uyu, VERI, anahtar, K, YEREL, cihaz, sunucuKapandi, baglan, girisYap, komut, istek, ayarKaydet, sunucuV, kopya, ayni, kuruBekle, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum6() {
// ---------- 6. Sahip'in toplu silmesi geri alınır (S3) ----------
if (calis(6)) {
  const d = deneme(6, "Sahip cihazın toplu silmesi ayar geçmişinden geri alınır (S3)");
  const once = await sunucuV();
  const s = await girisYap("sahip");
  d.kontrol("Sahip cihaz girdi", !!s);
  if (s && once) {
    const r = await ayarKaydet(s, { sayfalar: [{ id: "bos", ad: "Boş", dugmeler: [] }], cihazlar: [], otomasyonlar: [] });
    d.kontrol("Sahip: bütün sayfaları silen kayıt kabul edildi (tasarım gereği)", !!r && r.tip === "ayarlarKaydedildi");
    const sonra = await sunucuV();
    d.kontrol("Sunucudaki sayfalar silindi", !!sonra && sonra.sayfalar.length === 1 && sonra.sayfalar[0].id === "bos");
    const g = await istek(s, { tip: "ayarGecmisi" }, "ayarGecmisi");
    let geriAlindi = false;
    // En yeniden eskiye: silmeden önceki hali bulup geri al
    for (const x of (g && g.liste) || []) {
      const c = await istek(s, { tip: "ayarGeriAl", no: x.no }, "ayarGecmisiSonuc");
      if (!c || !c.ok) continue;
      const v = await sunucuV();
      if (v && v.sayfalar.length === once.sayfalar.length && ayni(v.sayfalar, once.sayfalar)) { geriAlindi = true; break; }
    }
    d.kontrol("Ayar geçmişinden geri alınınca sayfalar eski haline döndü", geriAlindi, g ? `${(g.liste || []).length} sürüm` : "liste yok");
    // Normal cihaz geçmişi okuyamaz / geri alamaz (rol)
    const n = await girisYap("normal");
    const gn = n ? await istek(n, { tip: "ayarGeriAl", no: g && g.liste && g.liste[0] ? g.liste[0].no : "x" }, "ayarGecmisiSonuc") : null;
    d.kontrol("Normal cihaz geri alma yapamadı", !!gn && gn.ok === false);
    if (n) n.kapat();
  }
  if (s) s.kapat();
}
}

export async function bolum14() {
// ---------- 14. Foto ve klip (iş kartı T) ----------
// Ayar (sohbet komutlarını açma, komut adları, sınırlar) sadece tanım yazabilen cihazdan: Normal ve Kilitli telefon, deneme bağlantısı
// yapamaz. Kilitli telefon kilitli sayfasında olmayan foto/klip görevini tetikleyemez. Sohbetten gelen "!foto" hiçbir dosya/klasör
// oluşturmaz (OBS yokken); bozuk ayar sunucuyu düşürmez, değerler sınırlara çekilir.
if (calis(14)) {
  const d = deneme(14, "Foto ve klip: ayar sadece bilgisayar/Sahip, kilitli ve deneme tetikleyemez, sohbet metni dosyaya girmez");
  const n = await girisYap("normal"), kl = await girisYap("kilitli");
  d.kontrol("Normal ve Kilitli telefon girdi", !!n && !!kl);
  if (n && kl) {
    const rn = await istek(n, { tip: "fotoKlipAyar", ayar: { sohbet: true } }, "fotoKlipSonuc");
    const rk = await istek(kl, { tip: "fotoKlipAyar", ayar: { sohbet: true } }, "fotoKlipSonuc");
    d.kontrol("Normal ve Kilitli telefondan ayar reddedildi", !!rn && rn.ok === false && !!rk && rk.ok === false);
    const kk = await komut(kl, "fotoAl");
    d.kontrol("Kilitli telefon kilitli sayfasında olmayan 'foto al'ı tetikleyemedi", !!kk && kk.ok === false);
    n.kapat(); kl.kapat();
  }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const bozukAyar = JSON.parse('{"sohbet":"evet","kisiFoto":-5,"ustFoto":1e12,"diskMb":"cok","komutlar":{"foto":["../x","rm -rf /","<b>"],"klip":"klip"},"__proto__":{"y":1},"fazla":1}');
  const bozuk = await istek(pc, { tip: "fotoKlipAyar", ayar: bozukAyar }, "fotoKlipSonuc");
  const dur = await istek(pc, { tip: "fotoKlipIste" }, "fotoKlip");
  const a = dur && dur.ayar;
  d.kontrol("Bozuk ayar sunucuyu düşürmedi; değerler sınırlara çekildi, bozuk komut adı varsayılana döndü",
    !!bozuk && !!a && a.sohbet === false && a.kisiFoto === 0 && a.ustFoto === 500 && a.diskMb === 2048 && a.komutlar.foto.join() === "foto,photo" && !("fazla" in a), JSON.stringify(a));
  const ac = await istek(pc, { tip: "fotoKlipAyar", ayar: { sohbet: true, kisiFoto: 0, genelFoto: 0 } }, "fotoKlipSonuc");
  d.kontrol("Bilgisayardan sohbet komutları açıldı", !!ac && ac.ok === true);
  // Deneme kaynağı (sadece kuru kipte) "!foto" verir; OBS yok: işlem hata sayılır, dosya oluşmaz
  const once = fs.readdirSync(VERI);
  await istek(pc, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
  await uyu(2500);
  const son = await istek(pc, { tip: "fotoKlipIste" }, "fotoKlip");
  d.kontrol("OBS yokken sohbetten gelen !foto bir şey kaydetmedi, sayıldı (hata)", !!son && son.oturum.foto === 0 && son.red.hata >= 1, son ? JSON.stringify(son.red) : "durum yok");
  const yeni = fs.readdirSync(VERI).filter((x) => !once.includes(x));
  const fk = path.join(VERI, "foto-klip");
  const fkIc = fs.existsSync(fk) ? fs.readdirSync(fk, { recursive: true }).map(String) : [];
  d.kontrol("Sohbet metninden dosya/klasör oluşmadı (yeni olarak sadece ayar dosyaları)",
    !fkIc.some((y) => !/^\d{4}-\d{2}-\d{2}(_\d{2}-\d{2}-\d{2})?$/.test(y)) && yeni.every((y) => /^(foto-klip|baglantilar)(\.eski)?\.json$|^foto-klip$/.test(y)), fkIc.join(",") + " / " + yeni.join(","));
  await istek(pc, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
  await istek(pc, { tip: "fotoKlipAyar", ayar: { sohbet: false } }, "fotoKlipSonuc");
  pc.kapat();
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi();
  x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cSahip", rol: "sahip" } });
  const h = await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  if (h && h.tip === "hosgeldin") {
    const ay = await istek(x, { tip: "fotoKlipAyar", ayar: { sohbet: true } }, "fotoKlipSonuc", 1000);
    const km = await komut(x, "fotoAl");
    d.kontrol("Deneme bağlantısı ayarı değiştiremedi, 'foto al' çalışmadan 'deneme' cevabı aldı", !ay && !!km && km.deneme === true);
  } else d.kontrol("Deneme bağlantısı kuruldu", false);
  x.kapat();
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
}

export async function bolum17() {
// ---------- 17. Hata günlüğü (HG): okuma yetkisi, sel, büyük kayıt, satır uydurma, sır ----------
// Günlüğü sadece bilgisayar ve Sahip okur; süreyi sadece bilgisayar ayarlar. Telefondan gelen hata kaydı boy ve hız sınırlı:
// selde sunucu ayakta kalır ve günlük şişmez; büyük kayıt yazılmaz; satır uydurulamaz; okunan günlükte anahtar yok.
if (calis(17)) {
  const d = deneme(17, "Hata günlüğü: Normal/Kilitli okuyamaz, süreyi sadece bilgisayar ayarlar; sel ve büyük kayıt günlüğü şişirmez (HG)");
  const GUNLUK = path.join(VERI, "kayit.log");
  const boy = () => { try { return fs.statSync(GUNLUK).size; } catch { return 0; } };
  const satirlar = (p) => { try { return fs.readFileSync(GUNLUK, "utf8").split(/\r?\n/).filter((l) => l.includes(p)); } catch { return []; } };
  const r = crypto.randomBytes(4).toString("hex");
  for (const rol of ["normal", "kilitli", "sahip"]) {
    const c = await girisYap(rol);
    d.kontrol(`${rol}: girdi`, !!c);
    if (!c) continue;
    const ok = await istek(c, { tip: "gunlukOku", n: 1000 }, "gunluk", 2000);
    if (rol === "sahip") d.kontrol("Sahip günlüğü okur, okunanda anahtar yok", !!ok && ok.ok === true && Array.isArray(ok.satirlar) && !Object.values(K).some((a) => a && JSON.stringify(ok).includes(a)));
    else d.kontrol(`${rol}: günlüğü okuyamaz`, !!ok && ok.ok === false && !ok.satirlar, ok ? JSON.stringify(ok).slice(0, 120) : "cevap yok");
    const ay = await istek(c, { tip: "gunlukAyar", gun: 30 }, "gunlukAyar", 2000);
    d.kontrol(`${rol}: günlük süresini değiştiremez`, !ay || ay.ok === false, ay ? JSON.stringify(ay).slice(0, 120) : "");
    c.kapat();
  }
  // Kilitli cihazdan sel: 200 kayıt art arda
  const k = await girisYap("kilitli");
  const once = boy();
  if (k) {
    for (let i = 0; i < 200; i++) k.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: `HG-sel-${r}-${i}`, ek: "y".repeat(1000) });
    // Büyük kayıt (1 MB) ve satır uydurma
    k.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: "HG-buyuk-" + r, ek: "z".repeat(1024 * 1024) });
    await uyu(1500);
  }
  const yazilan = satirlar("HG-sel-" + r).length;
  d.kontrol("Selde en fazla 11 kayıt yazılır, günlük 40 KB'tan fazla büyümez", !!k && yazilan <= 11 && boy() - once < 40 * 1024, `${yazilan} kayıt, +${Math.round((boy() - once) / 1024)} KB`);
  d.kontrol("1 MB'lık hata kaydı yazılmaz", !satirlar("HG-buyuk-" + r).length);
  const s2 = await girisYap("sahip");
  d.kontrol("Selden sonra sunucu ayakta, yeni bağlantı girer", !!s2);
  if (s2) {
    // Kısa bekleme (kova dolsun diye yeni bağlantı) sonra satır uydurma denemesi
    s2.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: `HG-enj-${r}\n2030-01-01T00:00:00.000Z [hata] [sunucu] SAHTE\r<script>alert(1)</script>` });
    await uyu(600);
    const g = fs.readFileSync(GUNLUK, "utf8");
    d.kontrol("Hata kaydı günlükte yeni satır uyduramaz (düz metin, tek satır)", satirlar("HG-enj-" + r).length === 1 && !g.split(/\r?\n/).some((l) => l.startsWith("2030-01-01")));
    s2.kapat();
  }
  if (k) k.kapat();
}
}

export async function bolum18() {
// ---------- 18. "Bu cihaz ne göstersin" (iş kartı CC) ----------
// Görünüm ayarını bilgisayar ve Sahip yazar; cihaz kendi kısıtını kaldıramaz (Sahip olsa da, ortak ayar kaydıyla da, geri almayla da).
// Kapalı bölümün işi o cihazdan kabul edilmez (OBS öğe silme, Ekranlar, Mikser uyarı ayarı, Voicemeeter ayar dosyası çıkarma, cihaz
// rolü/eşleşme kaldırma) ve arayüzün beklediği red cevabı döner; iki Sahip birbirini kısıtlayabilir; panelin düğmesi çalışır; rol davranışı
// değişmez. Bozuk değer ve deneme bağlantısı bir şey yazamaz; sunucu ayakta kalır.
if (calis(18)) {
  const d = deneme(18, "Bu cihaz ne göstersin: ayarı bilgisayar/Sahip yazar, cihaz kendi kısıtını kaldıramaz, kapalı bölümün işi reddedilir (CC)");
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000); await pc.bekle((m) => m.tip === "ayarlar", 3000);
  // cSahip ve cNormal'in ortak ayarda kaydı olsun (gerçekte telefon bir kez açılınca kendini tanıtır)
  const V1 = kopya(await sunucuV());
  for (const [id, ad] of [["cSahip", "Deneme Sahip"], ["cNormal", "Deneme Normal"], ["cSahip2", "Deneme Sahip 2"]]) if (!V1.cihazlar.some((c) => c.id === id)) V1.cihazlar.push({ id, ad, tur: "telefon" });
  const kr = await ayarKaydet(pc, V1);
  d.kontrol("Bilgisayar cihaz kayıtlarını ekledi", !!kr && kr.tip === "ayarlarKaydedildi");
  const kayit = async (id) => (((await sunucuV()) || {}).cihazlar || []).find((c) => c.id === id) || {};
  const yaz = (c, yuk) => istek(c, { tip: "cihazGoster", ...yuk }, "cihazRolSonuc", 2000);
  const rolleri = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "cihazlar.json"), "utf8")).cihazlar.map((c) => c.id + ":" + c.rol).sort().join(","); } catch { return "?"; } };
  const kapali = (r) => !!r && r.ok === false && /kapalı/i.test(r.hata || "");
  const kapaliS = (r) => !!r && /kapalı/i.test(r.sebep || r.hata || ""); // mikserRed / vmRed cevabı "sebep" taşır
  const mikserUyari = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "mikser.json"), "utf8")).konusmaUyari === true; } catch { return false; } };
  const s = await girisYap("sahip"), n = await girisYap("normal");
  d.kontrol("Sahip ve Normal telefon girdi", !!s && !!n);
  if (s && n) {
    // 1) Sahip başka cihazı kısıtlar; o cihaza aynı anda gider
    const nb = n.gelen.length;
    const r1 = await yaz(s, { id: "cNormal", goster: "secili", bolumler: ["mikser"] });
    const geldi = await n.bekle((m) => m.tip === "ayarlar" && (m.V.cihazlar || []).some((c) => c.id === "cNormal" && c.goster === "secili"), 3000, nb);
    const k1 = await kayit("cNormal");
    d.kontrol("Sahip başka cihazın görünümünü yazar, o cihaza aynı anda gider", !!r1 && r1.ok === true && !!geldi && k1.goster === "secili" && JSON.stringify(k1.bolumler) === '["mikser"]', JSON.stringify(k1));
    // 2) Kısıtlı Normal: kapalı bölümün işi reddedilir, panel çalışır
    const o = await komut(n, "ogeSil", { sahneUuid: "x", ogeId: 1 });
    const e = await komut(n, "ekranAyar", {});
    d.kontrol("Kapalı OBS ve Ekranlar işi reddedildi (bölüm kapalı)", kapali(o) && kapali(e), JSON.stringify([o && o.hata, e && e.hata]));
    const t1 = Date.now();
    const p = await komut(n, "makro", { id: "mkIzinli" });
    d.kontrol("Panelin düğmesi çalışır (makro)", !!p && p.ok === true && await kuruBekle(t1, (x) => x.islev === "medyaGonder"));
    // 3) Normal kendi kısıtını kaldıramaz: istekle de, ortak ayar kaydıyla da
    const r3 = await yaz(n, { id: "cNormal", goster: "hepsi" });
    const V3 = kopya(await sunucuV()); for (const c of V3.cihazlar) if (c.id === "cNormal") { delete c.goster; delete c.bolumler; }
    await ayarKaydet(n, V3);
    d.kontrol("Normal cihaz kendi kısıtını kaldıramaz (istek ve ayar kaydı)", !!r3 && r3.ok === false && (await kayit("cNormal")).goster === "secili");
    // 4) Bilgisayar Sahip'i "Sadece panel" yapar: Sahip kendi kısıtını kaldıramaz, Ayarlar'ın işlerini yapamaz, tanım yazmaya devam eder
    const r4 = await yaz(pc, { id: "cSahip", goster: "panel" });
    d.kontrol("Bilgisayar Sahip cihazı 'Sadece panel' yaptı", !!r4 && r4.ok === true && (await kayit("cSahip")).goster === "panel");
    const rolOnce = rolleri();
    const r5 = await yaz(s, { id: "cSahip", goster: "hepsi" });
    const r6 = await yaz(s, { id: "cNormal", goster: "hepsi" });
    const r7 = await istek(s, { tip: "cihazRol", id: "cNormal", rol: "kilitli" }, "cihazRolSonuc", 2000);
    const r8 = await istek(s, { tip: "cihazIptal", id: "cNormal" }, "cihazRolSonuc", 2000);
    d.kontrol("Sadece panel Sahip: kendi kısıtını, başka cihazın görünümünü, rolünü, eşleşmesini değiştiremez", kapali(r5) && kapali(r6) && kapali(r7) && kapali(r8) && rolleri() === rolOnce &&
      (await kayit("cNormal")).goster === "secili", JSON.stringify([r5 && r5.hata, r7 && r7.hata]));
    const V4 = kopya(await sunucuV()); for (const c of V4.cihazlar) if (c.id === "cSahip") delete c.goster;
    V4.sayfalar.push({ id: "ccSayfa", ad: "CC", dugmeler: [] });
    const r9 = await ayarKaydet(s, V4);
    const V5 = await sunucuV();
    d.kontrol("Sahip tanım yazmaya devam eder (rol değişmedi) ama ayar kaydıyla kendi kısıtını kaldıramaz", !!r9 && r9.tip === "ayarlarKaydedildi" &&
      V5.sayfalar.some((x) => x.id === "ccSayfa") && (V5.cihazlar.find((c) => c.id === "cSahip") || {}).goster === "panel");
    const ps = await komut(s, "makro", { id: "mkIzinli" });
    d.kontrol("Sadece panel Sahip'in panel düğmesi çalışır", !!ps && ps.ok === true);
    // 4b) Mikser'in yazma mesajları (CC inceleme 1): uyarı ayarı ve Voicemeeter ayar dosyası çıkarma da reddedilir
    const r10 = await istek(s, { tip: "mikserUyariAyar", acik: true }, "mikserRed", 2000);
    const r11 = await istek(s, { tip: "vmAyarSil", id: "x" }, "vmRed", 2000);
    d.kontrol("Sadece panel Sahip: Mikser'in uyarı ayarı ve Voicemeeter ayar dosyası çıkarma reddedildi (bölüm kapalı)", kapaliS(r10) && kapaliS(r11) && !mikserUyari(),
      JSON.stringify([r10, r11]).slice(0, 200));
    // 4c) Reddedilen istek cevapsız kalmaz (CC inceleme 4): arayüzün beklediği türde red, sadece "bölüm kapalı" sözü
    const r12 = await istek(s, { tip: "ayarGecmisi" }, "ayarGecmisiSonuc", 2000);
    const r13 = await istek(s, { tip: "cihazListesi" }, "cihazRolSonuc", 2000);
    const r14 = await istek(s, { tip: "fotoKlipAyar", istek: 7, ayar: {} }, "fotoKlipSonuc", 2000);
    d.kontrol("Kapalı bölümün isteğine red cevabı döner (ayar geçmişi, cihaz listesi, foto-klip ayarı)", kapali(r12) && kapali(r13) && kapali(r14) && r14.istek === 7 &&
      Object.keys(r13).sort().join() === "hata,ok,tip", JSON.stringify([r12, r13, r14]).slice(0, 200));
    // mikserKapat bilerek serbest: canlı seviyeyi bırakır (reddedilse kapatılan bölüme seviye akardı)
    const r15 = await istek(s, { tip: "mikserKapat" }, "mikserRed", 800);
    d.kontrol("Mikser'i bırakma (mikserKapat) reddedilmez", !r15);
    // 4d) Geri alma ile kısıtı kaldırma (CC inceleme 5): Ayarlar'ı açık Sahip, görünüm alanı olmayan en eski sürüme döner; kısıt kalır
    const r16 = await yaz(pc, { id: "cSahip", goster: "secili", bolumler: ["ayar"] });
    const gl = await istek(s, { tip: "ayarGecmisi" }, "ayarGecmisi", 2000);
    const en = gl && Array.isArray(gl.liste) && gl.liste.length ? gl.liste[gl.liste.length - 1].no : "";
    const r17 = en ? await istek(s, { tip: "ayarGeriAl", no: en }, "ayarGecmisiSonuc", 3000) : null;
    const ks1 = await kayit("cSahip"), kn1 = await kayit("cNormal");
    d.kontrol("Sahip eski sürüme geri alarak kendi ve başka cihazın kısıtını kaldıramaz", !!r16 && r16.ok === true && !!r17 && r17.ok === true &&
      ks1.goster === "secili" && JSON.stringify(ks1.bolumler) === '["ayar"]' && kn1.goster === "secili", JSON.stringify([en, r17, ks1.goster, kn1.goster]));
    // 4e) İki Sahip birbirini kısıtlayabilir (beklenen davranış; GUVENLIK.md, Rehber): kendi kısıtını kaldıramaz, Ayarlar'ı kapalıyken öbürüne dokunamaz
    const s2 = await girisYap("sahip2");
    if (s2) {
      const a1 = await yaz(s, { id: "cSahip2", goster: "panel" });
      const a2 = await yaz(s2, { id: "cSahip", goster: "panel" });
      const a3 = await yaz(s2, { id: "cSahip2", goster: "hepsi" });
      const a4 = await yaz(pc, { id: "cSahip2", goster: "secili", bolumler: ["ayar"] });
      const a5 = await yaz(s2, { id: "cSahip", goster: "panel" });
      const a6 = await yaz(s, { id: "cSahip", goster: "hepsi" });
      d.kontrol("İki Sahip birbirini kısıtlar; Ayarlar'ı kapalı Sahip öbürüne dokunamaz; kendi kısıtını kaldıramaz", !!a1 && a1.ok === true && kapali(a2) && kapali(a3) &&
        !!a4 && a4.ok === true && !!a5 && a5.ok === true && kapali(a6) && (await kayit("cSahip")).goster === "panel", JSON.stringify([a1, a2, a3, a5, a6].map((x) => x && (x.ok || x.hata))));
      s2.kapat();
    } else d.kontrol("İkinci Sahip telefon girdi", false);
  }
  // 4f) Kilitli rol + "Hepsi" (CC inceleme 5): görünüm ayarı yokken davranış rolden ve kilitten gelir, bölüm reddi araya girmez
  {
    const kl = await girisYap("kilitli");
    if (kl) {
      const kk = await kayit("cKilitli");
      const k1 = await komut(kl, "makro", { id: "mkKilit" });
      const k2 = await komut(kl, "makro", { id: "mkIzinli" });
      const k3 = await istek(kl, { tip: "vmAyarSil", id: "x" }, "vmRed", 2000);
      const k4 = await yaz(kl, { id: "cNormal", goster: "hepsi" });
      d.kontrol("Kilitli + Hepsi: kilitli sayfası çalışır, gerisi rol/kilitle reddedilir (bölüm kapalı sözü yok)", !("goster" in kk) && !!k1 && k1.ok === true && !!k2 && k2.ok === false &&
        !kapali(k2) && !kapaliS(k3) && !!k4 && k4.ok === false && !kapali(k4), JSON.stringify([k1 && k1.ok, k2 && k2.hata, k3, k4 && k4.hata]).slice(0, 240));
      kl.kapat();
    } else d.kontrol("Kilitli telefon girdi", false);
  }
  // 5) Bozuk istekler: değer, liste, tür, kimlik; sunucu ayakta, kayıt değişmez
  const bozuklar = [{ id: "cNormal", goster: "xyz" }, { id: "cNormal", goster: "secili", bolumler: ["obs", "obs"] }, { id: "cNormal", goster: "secili", bolumler: ["../ayar"] },
    { id: "cNormal", goster: "secili", bolumler: { 0: "obs" } }, { id: "cNormal", goster: "secili", bolumler: Array(5000).fill("obs") }, { id: "cNormal", goster: { tur: "panel" } },
    { id: "../../cihazlar", goster: "panel" }, { id: "x".repeat(5000), goster: "panel" }, { id: "olmayan", goster: "panel" }];
  const bk = [];
  for (const b of bozuklar) { const r = await yaz(pc, b); if (!r || r.ok !== false) bk.push(JSON.stringify(b).slice(0, 50)); }
  d.kontrol("Bozuk görünüm istekleri reddedildi, kayıt değişmedi", !bk.length && (await kayit("cNormal")).goster === "secili", bk.join(" | "));
  // 6) Deneme bağlantısı yazamaz
  const x = baglan({ sifreli: false, host: "localhost" });
  await x.acildi(); x.gonder({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "cNormal", rol: "sahip" } });
  await x.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
  const dx = await yaz(x, { id: "cNormal", goster: "hepsi" });
  x.kapat();
  d.kontrol("Deneme bağlantısı görünüm yazamaz", !dx && (await kayit("cNormal")).goster === "secili");
  // Geri: Hepsi (alan kalkar; eski kurulumla aynı)
  await uyu(200);
  const g1 = await yaz(pc, { id: "cNormal", goster: "hepsi" }), g2 = await yaz(pc, { id: "cSahip", goster: "hepsi" }), g3 = await yaz(pc, { id: "cSahip2", goster: "hepsi" });
  const kn = await kayit("cNormal"), ks = await kayit("cSahip");
  d.kontrol("Hepsi'ne dönüldü, alanlar kalktı", !!g1 && g1.ok && !!g2 && g2.ok && !!g3 && g3.ok && !("goster" in kn) && !("bolumler" in kn) && !("goster" in ks));
  for (const c of [pc, s, n]) if (c) c.kapat();
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
}
}

export async function bolum24() {
// ---------- 24. Düğme listesinin kişisel düzeni (iş kartı DK, karar 5) ----------
// Düzen bir tanımdır (ortak ayar V.dugmeDuzeni, veri/ayarlar.json; sunucu/dugme-duzeni.js): bilgisayar ve Sahip yazar, öbür cihazlara aynı
// anda gider; Normal ve Kilitli yazamaz, silemez. Bozuk, sınır dışı, bilinmeyen kimlikli, prototip kirleten düzen kimden gelirse gelsin
// reddedilir ve dosya değişmez. Kategori adı güvenilmeyen yazıdır: HTML'li ad olduğu gibi (yazı) saklanır, arayüz yazı olarak basar.
if (calis(24)) {
  const d = deneme(24, "Düğme listesi kişisel düzeni: bilgisayar ve Sahip yazar, herkese aynı anda gider; Normal/Kilitli yazamaz; bozuk düzen reddedilir (DK 5)");
  const dosyaV = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")).V || {}; } catch { return {}; } };
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHos = await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  const s = await girisYap("sahip2"), n = await girisYap("normal"), kl = await girisYap("kilitli");
  d.kontrol("Bilgisayar, Sahip, Normal ve Kilitli bağlandı", !!pcHos && pcHos.tip === "hosgeldin" && !!s && !!n && !!kl);
  if (pcHos && s && n && kl) {
    const V1 = await sunucuV();
    const DUZEN = { surum: 1, sira: ["y:dk5a", "sahneler"], gizli: ["kurgu"], ad: [["ses", "Seslerim"]], yeni: [{ id: "dk5a", ad: "<img src=x onerror=1>" }], tasi: [["yayin", "y:dk5a"]] };
    const ayniDuzen = (m) => m.tip === "ayarlar" && m.V && ayni(m.V.dugmeDuzeni, DUZEN);
    // a) Sahip yazar; bilgisayar ve Normal telefon aynı anda alır
    const pBas = pc.gelen.length, nBas = n.gelen.length;
    const r1 = await ayarKaydet(s, { ...kopya(V1), dugmeDuzeni: DUZEN });
    const pGordu = await pc.bekle(ayniDuzen, 2500, pBas), nGordu = await n.bekle(ayniDuzen, 2500, nBas);
    await uyu(1500); // diske yazım 1 sn sonra (ayarlar.js ayarlariYaz)
    d.kontrol("Sahip düzeni yazdı; dosyada aynen (HTML'li ad yazı olarak)", !!r1 && r1.tip === "ayarlarKaydedildi" && ayni(dosyaV().dugmeDuzeni, DUZEN), r1 ? r1.tip : "cevap yok");
    d.kontrol("Bilgisayar ve Normal telefon yeni düzeni aynı anda aldı", !!pGordu && !!nGordu);
    // b) Normal ve Kilitli: değiştiremez, silemez (güncel ayar geri gider)
    const kotu = [];
    for (const [ROL, c] of [["Normal", n], ["Kilitli", kl]]) {
      for (const [ad, degistir] of [["değiştirme", (V) => { V.dugmeDuzeni = { surum: 1, gizli: ["sahneler", "ses"] }; }], ["silme", (V) => { delete V.dugmeDuzeni; }],
        ["yeni kategori", (V) => { V.dugmeDuzeni = { ...V.dugmeDuzeni, yeni: [...V.dugmeDuzeni.yeni, { id: "sal", ad: "Saldırı" }] }; }]]) {
        const V = kopya(await sunucuV()); degistir(V);
        const r = await ayarKaydet(c, V);
        if (!r || r.tip !== "ayarlar" || !r.cakisma) kotu.push(`${ROL} ${ad}: ${r ? r.tip : "cevap yok"}`);
      }
    }
    d.kontrol("Normal ve Kilitli düzeni değiştiremedi, silemedi; dosya değişmedi", !kotu.length && ayni(dosyaV().dugmeDuzeni, DUZEN), kotu.join(", "));
    // c) Bozuk düzen: Sahip de bilgisayar da yazamaz
    const bozuklar = [["bilinmeyen grup", { sira: ["olmayan"] }], ["olmayan kategoriye taşıma", { tasi: [["kayit", "y:yok"]] }], ["bilinmeyen düğme türü", { tasi: [["komutCalistir:calc", "ses"]] }],
      ["olmayan kendi düğmesi", { tasi: [["b:yok", "ses"]] }], ["25 harflik ad", { yeni: [{ id: "a", ad: "x".repeat(25) }] }], ["yön çeviren karakter", { yeni: [{ id: "a", ad: "a" + String.fromCharCode(0x202e) + "b" }] }],
      ["denetim karakteri", { ad: [["ses", "a" + String.fromCharCode(0) + "b"]] }], ["41 kategori", { yeni: Array.from({ length: 41 }, (_, i) => ({ id: "k" + i, ad: "K" + i })) }],
      ["dizi yerine nesne", { tasi: { kayit: "ses" } }], ["tür karışıklığı", "x"], ["bilinmeyen alan", { surum: 1, calistir: "calc.exe" }], ["tekrarlanan kimlik", { yeni: [{ id: "a", ad: "A" }, { id: "a", ad: "B" }] }]];
    const gecen = [];
    for (const [ad, dz] of bozuklar) for (const [kim, c] of [["Sahip", s], ["bilgisayar", pc]]) {
      const r = await ayarKaydet(c, { ...kopya(await sunucuV()), dugmeDuzeni: dz });
      if (!r || r.tip !== "ayarlar" || !r.cakisma) gecen.push(`${kim}: ${ad}`);
    }
    // Prototip kirletme (ham JSON: nesne yazımı "__proto__"yu prototip sanar)
    for (const ham of ['{"__proto__":{"sira":["ses"]}}', '{"yeni":[{"id":"a","ad":"A","constructor":{"prototype":{"x":1}}}]}']) {
      await uyu(600);
      const bas = s.gelen.length, V = kopya(await sunucuV()); delete V.dugmeDuzeni;
      s.gonder(JSON.stringify({ tip: "ayarlarKaydet", V, temel: s.surum }).replace(/\}$/, "").replace(/"V":\{/, '"V":{"dugmeDuzeni":' + ham + ",") + "}");
      const r = await s.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 3000, bas);
      if (!r || r.tip !== "ayarlar") gecen.push("prototip: " + ham.slice(0, 20));
    }
    d.kontrol(`Bozuk düzen reddedildi (${bozuklar.length * 2 + 2} deneme); dosya değişmedi`, !gecen.length && ayni(dosyaV().dugmeDuzeni, DUZEN), gecen.join(", "));
    d.kontrol("__proto__ / constructor dosyaya yazılmadı, sunucu ayakta", !/__proto__|constructor/.test(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")) && !sunucuKapandi);
    // d) Varsayılana dönüş (alan kalkar): bilgisayar yapar, Sahip aynı anda görür
    const sBas = s.gelen.length, V2 = kopya(await sunucuV()); delete V2.dugmeDuzeni;
    const r4 = await ayarKaydet(pc, V2);
    const sGordu = await s.bekle((m) => m.tip === "ayarlar" && m.V && m.V.dugmeDuzeni === undefined, 2500, sBas);
    await uyu(1500);
    d.kontrol("Bilgisayar varsayılana döndü; Sahip aynı anda gördü", !!r4 && r4.tip === "ayarlarKaydedildi" && dosyaV().dugmeDuzeni === undefined && !!sGordu);
  }
  for (const c of [pc, s, n, kl]) if (c) c.kapat();
}
}
