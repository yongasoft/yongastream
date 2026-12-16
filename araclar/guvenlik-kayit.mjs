// Güvenlik denetimi, bölüm 10: hata günlüğü ve "Bu cihaz ne göstersin".
// Yürütücü: guvenlik-denetim.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { pathToFileURL } from "node:url";
import { SUNUCU, bekle, sonuc, baslik, AG, VERI, YEREL, kayitOku, girisYap, yerelAc, sunucuSurum, sunucuV, K } from "./guvenlik-ortak.mjs";
import { pathUrl } from "./guvenlik-veri.mjs";

// ---------------------------------------------------------------- 10. Hata günlüğü (HG): telefondan gelen kayıt, sınırlar, okuma yetkisi, sır
// Telefondan gelen hata kaydı güvenilmeyen girdidir: şifresiz bağlantıdan yazılmaz, büyüğü ve sık geleni yazılmaz, satır uydurulamaz,
// sır ve kullanıcı adı günlüğe girmez. Günlüğü Normal ve Kilitli cihaz okuyamaz (Sahip ve bilgisayar okur); süreyi sadece bilgisayar ayarlar.
// Günlük yedeğe girmez. (Kalıcılık, boyut sınırı, sunucunun yakalanmamış hatası ve arayüz yakalayıcısı: hata-gunlugu-denetim.mjs)
async function gunlukDenemeleri() {
  baslik("10. Hata günlüğü (HG)");
  if (!AG || !K.anahtarSifreli || !K.anahtarSifresiz) return sonuc("Hata günlüğü denemeleri", null, "uzak kimlik yok");
  const r = crypto.randomBytes(4).toString("hex");
  const satirBul = (parca) => kayitOku().split("\n").filter((l) => l.includes(parca));
  const y = await yerelAc();
  let tel = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  const sifresiz = await girisYap({ guvenli: false, adres: AG, anahtar: K.anahtarSifresiz });
  const id = tel.hosgeldin && tel.hosgeldin.cihaz && tel.hosgeldin.cihaz.id;

  // Telefondan gelen hata: tarafı sunucu belirler (cihazın beyanı değil), zaman, olay, iz ve ortam satırda
  tel.gonder({ tip: "hataKaydi", tur: "hata", olay: "sayfaHatasi", taraf: "sunucu", mesaj: "HG-tel-" + r, yer: "panel.js:1:2", ek: "Error at x",
    iz: ["bolum:panel", "dugme:HG-dugme"], ortam: { bolum: "panel", pencere: "390x844", cihaz: "telefon", tema: "koyu" } });
  y.gonder({ tip: "hataKaydi", tur: "uyari", olay: "zamanAsimi", mesaj: "HG-pc-" + r, iz: ["komut:sahneSec"] });
  await bekle(400);
  const tl = satirBul("HG-tel-" + r)[0] || "", pl = satirBul("HG-pc-" + r)[0] || "";
  sonuc("Telefondan gelen hata günlüğe düşer: taraf, zaman, olay, iz, ortam", /^\d{4}-\d\d-\d\dT[\d:.]+Z \[hata\] \[arayuz-cihaz\] Sayfa hatası – /.test(tl) &&
    tl.includes("¦ iz: bolum:panel › dugme:HG-dugme") && tl.includes("cihaz=telefon"), tl.slice(0, 200));
  sonuc("Bilgisayardaki arayüzün kaydı kendi tarafıyla (zaman aşımı)", /\[uyari\] \[arayuz-bilgisayar\] Komut zaman aşımı – /.test(pl), pl.slice(0, 200));

  // Şifresiz bağlantıdan gelen kayıt yazılmaz
  sifresiz.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: "HG-sifresiz-" + r });
  await bekle(300);
  sonuc("Şifresiz bağlantıdan gelen hata kaydı yazılmaz", !satirBul("HG-sifresiz-" + r).length && /Şifresiz bağlantıdan gelen hata kaydı yazılmadı/.test(kayitOku()));

  // Çok büyük kayıt yazılmaz
  tel.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: "HG-buyuk-" + r, ek: "x".repeat(9000) });
  await bekle(300);
  sonuc("Çok büyük hata kaydı (9 KB) yazılmaz", !satirBul("HG-buyuk-" + r).length && /Çok büyük hata kaydı yazılmadı/.test(kayitOku()));

  // Çok hızlı kayıt: yeni bağlantıdan 40 kayıt art arda → kova (10) kadarı yazılır
  const hizli = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  for (let i = 0; i < 40; i++) hizli.gonder({ tip: "hataKaydi", tur: "uyari", olay: "diger", mesaj: `HG-hiz-${r}-${i}` });
  await bekle(800);
  const yazilan = satirBul("HG-hiz-" + r).length;
  sonuc("Çok hızlı hata kaydı kısılır (40 kayıttan en fazla 11'i yazılır), bağlantı açık kalır", yazilan >= 1 && yazilan <= 11 && /Çok sık hata kaydı geldi/.test(kayitOku()) && !hizli.kapandi, yazilan + " yazıldı");
  hizli.kapat();

  // Satır uydurma: satır sonu ve kontrol karakterleri tek satıra iner
  tel.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: `HG-enj-${r}\n2026-01-01T00:00:00.000Z [hata] [sunucu] HG-SAHTE-${r}\u0007`, ek: "a\r\nb" });
  await bekle(300);
  sonuc("Hata kaydı günlükte yeni satır uyduramaz", !kayitOku().split("\n").some((l) => l.startsWith("2026-01-01T00:00:00.000Z")) && satirBul("HG-SAHTE-" + r).length === 1);

  // Sır ve kişisel bilgi günlüğe girmez
  const SIR = "Hg" + crypto.randomBytes(24).toString("hex"), KUL = "HgKullanici" + r;
  tel.gonder({ tip: "hataKaydi", tur: "hata", olay: "diger", mesaj: `HG-sir-${r} password=Gizli${r}Parola`,
    ek: `token: ${SIR} C:\\Users\\${KUL}\\Desktop\\a.js e-posta deneme${r}@ornek.com "Merhaba sohbet ${r}"`, iz: ["dugme:" + SIR] });
  await bekle(300);
  const sl = satirBul("HG-sir-" + r)[0] || "";
  sonuc("Günlükte şifre, anahtar, kullanıcı adı, e-posta ve tırnaklı yazı yok", !!sl && !sl.includes("Gizli" + r) && !sl.includes(SIR) && !sl.includes(KUL) &&
    !sl.includes("@ornek.com") && !sl.includes("Merhaba sohbet"), sl.slice(0, 240));

  // Reddedilen komut günlükte (hangi komut, neden, hangi taraf)
  sifresiz.gonder({ tip: "komut", id: 77001, tur: "sahneSec", veri: { sahne: "olmayan" } });
  await sifresiz.bekle((m) => m.tip === "sonuc" && m.id === 77001, 1500, false);
  await bekle(200);
  sonuc("Reddedilen komut günlükte: hangi komut, neden", satirBul("[komut] Yapılamadı: sahneSec").some((l) => /şifreli/i.test(l) && l.includes("cihaz")));

  // Okuma yetkisi: Normal ve Kilitli okuyamaz, Sahip ve bilgisayar okur
  const oku = async (c) => { c.gelen.length = 0; c.gonder({ tip: "gunlukOku", n: 50, istek: 5 }); return c.bekle((m) => m.tip === "gunluk", 1500, false); };
  const roller = {};
  for (const rol of ["normal", "kilitli", "sahip"]) {
    y.gonder({ tip: "cihazRol", id, rol }); await y.bekle((m) => m.tip === "cihazRolSonuc", 1500, false);
    tel.kapat(); tel = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
    roller[rol] = await oku(tel);
  }
  y.gonder({ tip: "cihazRol", id, rol: "normal" }); await y.bekle((m) => m.tip === "cihazRolSonuc", 1500, false);
  const pc = await oku(y);
  sonuc("Günlüğü Normal ve Kilitli cihaz okuyamaz", !!roller.normal && roller.normal.ok === false && !roller.normal.satirlar && !!roller.kilitli && roller.kilitli.ok === false && !roller.kilitli.satirlar);
  sonuc("Günlüğü Sahip cihaz ve bilgisayar okur", !!roller.sahip && roller.sahip.ok === true && Array.isArray(roller.sahip.satirlar) && !!pc && pc.ok === true && pc.satirlar.length > 0);

  // Süre ayarı: sadece bilgisayar; 1–30 gün dışı reddedilir
  const ayar = async (c, gun) => { c.gelen.length = 0; c.gonder({ tip: "gunlukAyar", gun, istek: 6 }); return c.bekle((m) => m.tip === "gunlukAyar", 1500, false); };
  const a1 = await ayar(tel, 3), a2 = await ayar(y, 0), a3 = await ayar(y, 31), a4 = await ayar(y, "3"), a5 = await ayar(y, 3);
  const dosya = (() => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "gunluk", "ayar.json"), "utf8")); } catch { return null; } })();
  sonuc("Günlük süresi sadece bilgisayardan, 1–30 gün", !!a1 && a1.ok === false && a2 && a2.ok === false && a3 && a3.ok === false && a4 && a4.ok === false && a5 && a5.ok === true && a5.gun === 3 && dosya && dosya.gun === 3);
  await ayar(y, 7);

  // Yedek: günlük (kayit.log, gunluk/ ve içindekiler) yedeğe girmez
  const { yedeklenirMi } = await import(pathToFileURL(path.join(SUNUCU, "yedek-ortak.js")).href);
  // Kök klasördeki adlar yedek kuralından geçmez; gunluk/ alt klasörü hiç okunmaz (yedekteki dosya listesine bakılır)
  const gunlukAdlari = ["kayit.log", "gunluk", ...fs.readdirSync(VERI).filter((a) => /^kayit/.test(a))];
  y.gelen.length = 0; y.gonder({ tip: "yedekIndir", istek: 7 });
  const yd = await y.bekle((m) => m.tip === "yedekDosya" || m.tip === "yedekSonuc", 4000, false);
  let ham = ""; try { ham = yd && yd.veri ? zlib.gunzipSync(Buffer.from(yd.veri, "base64")).toString("utf8") : ""; } catch { /* açılamadı */ }
  const yedekDosyalari = (() => { try { return Object.keys(JSON.parse(ham).dosyalar || {}); } catch { return null; } })();
  sonuc("Günlük yedeğe girmez", gunlukAdlari.every((a) => !yedeklenirMi(a)) && !!yedekDosyalari && yedekDosyalari.every((a) => !/kayit|gunluk|acik/.test(a)) &&
    !ham.includes("HG-tel-" + r), yedekDosyalari ? yedekDosyalari.join(",") : "yedek alınamadı");
  for (const c of [y, tel, sifresiz]) c.kapat();
}

// ---------------------------------------------------------------- 10g. "Bu cihaz ne göstersin" (iş kartı CC; roller.js, yonetici.js)
// Ayarı bilgisayar ve Sahip cihaz yazar; cihaz kendi görünümünü değiştiremez (Sahip olsa da), ortak ayar kaydıyla da kaldıramaz.
// Kapalı bölümün işi o cihazdan kabul edilmez; panel çalışmaya devam eder; rol değişmez. Bozuk değer kabul edilmez. Değişiklik bütün
// cihazlara aynı anda gider. Deneme bağlantısı yazamaz.
async function gorunumDenemeleri() {
  baslik("10g. Bu cihaz ne göstersin (CC)");
  if (!AG || !K.anahtarSifreli) return sonuc("Cihaz görünümü", null, "uzak kimlik yok");
  const y = await yerelAc();
  let tel = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  const id = tel.hosgeldin && tel.hosgeldin.cihaz && tel.hosgeldin.cihaz.id;
  if (!id) { for (const c of [y, tel]) c.kapat(); return sonuc("Cihaz görünümü", false, "telefon giriş yapamadı"); }
  const rolYap = async (rol) => { y.gelen.length = 0; y.gonder({ tip: "cihazRol", id, rol }); await y.bekle((m) => m.tip === "cihazRolSonuc", 1500, false); };
  const yaz = async (c, yuk) => { c.gelen.length = 0; c.gonder({ tip: "cihazGoster", ...yuk }); return c.bekle((m) => m.tip === "cihazRolSonuc", 1500, false); };
  const sunucuKaydi = async () => { const k = await yerelAc(); const a = await k.bekle((m) => m.tip === "ayarlar", 1500); k.kapat(); return ((a && a.V && a.V.cihazlar) || []).find((c) => c && c.id === id) || null; };
  // Telefon kendini tanıtır (Normal cihazın kendi kaydı kabul edilir): ortak ayarda kaydı olsun
  const ay = await tel.bekle((m) => m.tip === "ayarlar", 2000);
  const V0 = JSON.parse(JSON.stringify((ay && ay.V) || { sayfalar: [] }));
  if (!Array.isArray(V0.cihazlar)) V0.cihazlar = [];
  if (!V0.cihazlar.some((c) => c && c.id === id)) V0.cihazlar.push({ id, ad: "Denetim telefonu", tur: "telefon", olcu: { g: 400, y: 800 } });
  await bekle(600); tel.gelen.length = 0; tel.gonder({ tip: "ayarlarKaydet", temel: ay ? ay.surum : 0, V: V0 });
  await tel.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 1500, false);
  sonuc("Telefonun kaydı ortak ayarda (kendini tanıttı)", !!(await sunucuKaydi()));

  // Normal cihaz yazamaz; Sahip cihaz kendi görünümünü değiştiremez
  const n1 = await yaz(tel, { id, goster: "panel" });
  await rolYap("sahip"); tel.kapat(); tel = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  const s1 = await yaz(tel, { id, goster: "panel" });
  sonuc("Normal cihaz görünüm yazamaz, Sahip cihaz kendi görünümünü değiştiremez", !!n1 && n1.ok === false && !!s1 && s1.ok === false && !((await sunucuKaydi()) || {}).goster);

  // Bilgisayar yazar; telefona aynı anda gider; rol değişmez
  tel.gelen.length = 0;
  const p1 = await yaz(y, { id, goster: "secili", bolumler: ["mikser"] });
  const yayildi = await tel.bekle((m) => m.tip === "ayarlar" && (m.V.cihazlar || []).some((c) => c.id === id && c.goster === "secili"), 2000);
  const k1 = await sunucuKaydi();
  sonuc("Bilgisayar görünümü yazar, telefona aynı anda gider", !!p1 && p1.ok === true && !!yayildi && !!k1 && k1.goster === "secili" && JSON.stringify(k1.bolumler) === '["mikser"]');
  tel.kapat(); tel = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  sonuc("Görünüm rolü değiştirmez (Sahip tanım yazmaya devam eder)", !!tel.hosgeldin && tel.hosgeldin.rol === "sahip" && tel.hosgeldin.tanim === true);

  // Kapalı bölümün işi reddedilir (Ayarlar ve OBS kapalı), açık bölüm ve panel çalışır
  const s2 = await yaz(tel, { id: "olmayan", goster: "hepsi" });
  tel.gelen.length = 0; tel.gonder({ tip: "cihazRol", id: "olmayan", rol: "normal" });
  const r2 = await tel.bekle((m) => m.tip === "cihazRolSonuc", 1500, false);
  tel.gelen.length = 0; tel.gonder({ tip: "komut", id: 88001, tur: "ogeSil", veri: { sahneUuid: "olmayan", ogeId: 1 } });
  const o2 = await tel.bekle((m) => m.tip === "sonuc" && m.id === 88001, 1500, false);
  tel.gelen.length = 0; tel.gonder({ tip: "komut", id: 88002, tur: "makroHepsiniDurdur", veri: {} });
  const p2 = await tel.bekle((m) => m.tip === "sonuc" && m.id === 88002, 1500, false);
  const kapali = /kapalı/i;
  sonuc("Kapalı bölümün işi reddedilir (Ayarlar: cihaz ayarı, OBS: öğe silme)", !!s2 && s2.ok === false && kapali.test(s2.hata) && !!r2 && r2.ok === false && kapali.test(r2.hata) && !!o2 && o2.ok === false && kapali.test(o2.hata),
    JSON.stringify([s2 && s2.hata, r2 && r2.hata, o2 && o2.hata]));
  sonuc("Panelin düğmesi kapalı bölümden etkilenmez", !!p2 && p2.ok === true, p2 && p2.hata);
  const onceKayit = kayitOku().length;
  tel.gonder({ tip: "vmIslem", islem: { islem: "sessiz", kanal: "giris", no: 0 } }); // Mikser açık: bölüm reddi yok
  await bekle(300);
  sonuc("Açık bölümün işi bölüm denetimine takılmaz", !/kapalı bölümden/.test(kayitOku().slice(onceKayit)));
  // Mikser ve Voicemeeter'in bütün yazma mesajları bölüm listesinde (CC inceleme 1): parçaya yeni mesaj eklenince burada görünür.
  // Bilerek serbest: okuma (mikserIste, vmIste), canlı seviyeyi bırakma (mikserKapat), sadece bilgisayar (vmAyarEkle)
  {
    const { mesajBolumu } = await import(pathUrl(path.join(SUNUCU, "roller.js")));
    const SERBEST = ["mikserIste", "mikserKapat", "vmIste", "vmAyarEkle"];
    const tipler = ["mikser.js", "voicemeeter.js"].flatMap((f) => {
      const t = /const TIPLER = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(SUNUCU, f), "utf8"));
      return t ? [...t[1].matchAll(/"(\w+)"/g)].map((x) => x[1]) : [];
    });
    const eksik = tipler.filter((t) => !SERBEST.includes(t) && mesajBolumu({ tip: t }) !== "mikser");
    sonuc("Mikser'in bütün yazma mesajları (uyarı ayarı, Voicemeeter ayar dosyası çıkarma dahil) bölüm denetiminde", tipler.length >= 10 && !eksik.length, eksik.join(", ") || tipler.length + " mesaj");
  }

  // Sahip cihaz ortak ayar kaydıyla kendi kısıtını kaldıramaz; Normal cihaz da
  const V2 = await sunucuV(); for (const c of V2.cihazlar) if (c.id === id) { delete c.goster; delete c.bolumler; }
  await bekle(600); tel.gelen.length = 0; tel.gonder({ tip: "ayarlarKaydet", temel: (await sunucuSurum()), V: V2 });
  await tel.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 1500, false);
  const k3 = await sunucuKaydi();
  await rolYap("normal"); tel.kapat(); tel = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  const ay3 = await tel.bekle((m) => m.tip === "ayarlar", 1500);
  const V3 = JSON.parse(JSON.stringify(ay3.V)); for (const c of V3.cihazlar) if (c.id === id) { delete c.goster; delete c.bolumler; }
  await bekle(600); tel.gelen.length = 0; tel.gonder({ tip: "ayarlarKaydet", temel: ay3.surum, V: V3 });
  await tel.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 1500, false);
  const k4 = await sunucuKaydi();
  sonuc("Cihaz ortak ayar kaydıyla kendi görünümünü değiştiremez (Sahip ve Normal)", !!k3 && k3.goster === "secili" && !!k4 && k4.goster === "secili");

  // Bozuk değerler: sabit liste dışı, tekrar, fazla, tür yanlış; ortak ayar kaydında da
  const bozuklar = [{ goster: "xyz" }, { goster: "secili", bolumler: ["obs", "obs"] }, { goster: "secili", bolumler: ["../ayar"] }, { goster: "secili", bolumler: "obs" },
    { goster: "secili", bolumler: Array(1000).fill("obs") }, { goster: "__proto__" }, { goster: ["panel"] }];
  const bk = [];
  for (const b of bozuklar) { await bekle(60); const c = await yaz(y, { id, ...b }); if (!c || c.ok !== false) bk.push(JSON.stringify(b).slice(0, 40)); }
  const k5 = await sunucuKaydi();
  const V5 = await sunucuV(); for (const c of V5.cihazlar) if (c.id === id) c.goster = "her-sey";
  await bekle(600); y.gelen.length = 0; y.gonder({ tip: "ayarlarKaydet", temel: await sunucuSurum(), V: V5 });
  const vr = await y.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 1500, false);
  sonuc("Bozuk görünüm değeri reddedilir (istekte ve ortak ayar kaydında)", !bk.length && !!k5 && k5.goster === "secili" && !!vr && vr.tip === "ayarlar" && !!vr.cakisma, bk.join(" | "));

  // Deneme bağlantısı yazamaz
  const d = await girisYap({}, { tip: "merhaba", yerel: YEREL, deneme: { cihaz: id, rol: "sahip" } });
  d.gonder({ tip: "cihazGoster", id, goster: "hepsi" }); await bekle(300); d.kapat();
  sonuc("Deneme bağlantısı görünüm yazamaz", ((await sunucuKaydi()) || {}).goster === "secili");

  // Geri: Hepsi (alan kalkar; eski kurulumla aynı)
  const g = await yaz(y, { id, goster: "hepsi" });
  const k6 = await sunucuKaydi();
  sonuc("Hepsi'ne dönünce alan kalkar (eski kurulumla aynı kayıt)", !!g && g.ok === true && !!k6 && !("goster" in k6) && !("bolumler" in k6));
  for (const c of [y, tel]) c.kapat();
}

export { gunlukDenemeleri, gorunumDenemeleri };
