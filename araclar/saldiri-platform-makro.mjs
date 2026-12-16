// Saldırı denemesi: platform olayıyla makro (iş kartı PB, 5. parça). Yürütücü saldiri-denemesi.mjs; ortak parça saldiri-ortak.mjs.
// 42 (5a): platform olayı otomasyon tetikleyicisi olur. Tanımı sadece bilgisayar/Sahip yazar, tür sabit listeden (sohbet ve komut olamaz),
//   olay seçili makroyu çalıştırır (kuru çalışma), ödül adı eşleşmesi, bekleme süresi, kullanıcı adı kayda/diske düşmez, var olan
//   tanımlar kopmaz; Twitch bilerek bozulunca öbür parçanın olayı makroyu yine çalıştırır.
// 43 (5b): sohbet komutu → makro. Tanımı sadece bilgisayar/Sahip yazar (Normal ve Kilitli reddedilir), ad/makro/kim/sayı sınırları, foto-klip
//   adıyla çakışma reddi, bilinmeyen alan atılır; liste iki cihaza aynı anda; "!ad" makroyu çalıştırır, argümanlı mesaj ve benzer ad
//   çalıştırmaz, büyük harf aynı ad sayılır, rol sınırı, bekleme; kullanıcı adı ve mesaj kayda/diske düşmez; program sohbete yazmaz.
import fs from "node:fs";
import path from "node:path";
import { TWITCH_PORT, uyu, VERI, YEREL, ayni, sunucuCikti, sunucuKapandi, baglan, girisYap, yazanSahip, istek, ayarKaydet, kopya, kuruCagrilar, kuruBekle, calis, deneme } from "./saldiri-ortak.mjs";

// Bilgisayar bağlantısı + sahte Twitch girişi (35'teki yol)
async function pcAc() {
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const h = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  return h ? pc : null;
}
const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;
async function twGiris(pc, tw) {
  const pBas = pc.gelen.length;
  await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
  await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
  tw.onayla();
  const ok = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli" && b.giris.durum === "bagli" && !b.giris.kod; }, 10000, pBas);
  await uyu(1500); // olay abonelikleri
  return ok;
}
const tusCalisti = (tus) => (c) => c.islev === "kisayolGonder" && String(c.arg).includes(tus);
const tusSayisi = (t0, tus) => kuruCagrilar(t0).filter(tusCalisti(tus)).length;
// Veri klasöründe (kayıt, tanımlar, yedek) bir yazı geçiyor mu
function diskteVar(yazi) {
  const bak = (k) => {
    let l = []; try { l = fs.readdirSync(k, { withFileTypes: true }); } catch { return false; }
    return l.some((d) => {
      const p = path.join(k, d.name);
      if (d.isDirectory()) return bak(p);
      try { return fs.statSync(p).size < 20 * 1024 * 1024 && fs.readFileSync(p, "utf8").includes(yazi); } catch { return false; }
    });
  };
  return bak(VERI);
}

export async function bolum42() {
// ---------- 42. Platform olayı → otomasyon (iş kartı PB, 5a; sahte Twitch + deneme parçası) ----------
if (calis(42)) {
  const d = deneme(42, "Platform olayı → otomasyon (5a): yetki, tür listesi, makro çalışır, ödül adı, bekleme, ad kayda düşmez, yalıtım");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = await pcAc();
  const n = await girisYap("normal"), sh = await girisYap(yazanSahip());
  d.kontrol("Bilgisayar, Normal ve Sahip girdi", !!pc && !!n && !!sh);
  if (tw && pc && n && sh) {
    const eskiMakro = (await pc.bekle((m) => m.tip === "makrolar", 3000)) || { liste: [], kontroller: [] };
    const eskiTanim = (await pc.bekle((m) => m.tip === "otomasyonTanim", 3000)) || { surum: 0, liste: [] };
    const eskiV = kopya(pc.gelen.filter((m) => m.tip === "ayarlar").pop().V);
    // Hazırlık: iki makro (kuru kayıtta ayrı tuşlar), ortak ayarda iki otomasyon
    const mk = await istek(pc, { tip: "makrolarKaydet", liste: eskiMakro.liste.filter((m) => !/^mkPB5/.test(m.id)).concat([
      { id: "mkPB5a", ad: "PB5 takip", adimlar: [{ tur: "tus", kodlar: ["KeyQ"] }] },
      { id: "mkPB5b", ad: "PB5 ödül", adimlar: [{ tur: "tus", kodlar: ["KeyW"] }] }]), kontroller: eskiMakro.kontroller }, "makroKayitSonuc");
    const v = kopya(eskiV);
    v.otomasyonlar = (v.otomasyonlar || []).filter((o) => !/^otPB5/.test(o.id)).concat([
      { id: "otPB5a", ad: "PB5 takip", tur: "program", adimlar: [{ tur: "makro" }] }, { id: "otPB5b", ad: "PB5 ödül", tur: "program", adimlar: [{ tur: "makro" }] }]);
    const vk = await ayarKaydet(pc, v);
    d.kontrol("Hazırlık: iki makro ve iki otomasyon kaydedildi", !!mk && mk.ok && !!vk && vk.tip === "ayarlarKaydedildi", mk && mk.hata);
    const tanim = (id, mid, tetik) => ({ id, adimlar: [{ tur: "makro", id: mid, ad: "PB5" }], tetik });
    const A = tanim("otPB5a", "mkPB5a", { tur: "platform", olay: "takip", acik: true, bekleme: 10 });
    const B = tanim("otPB5b", "mkPB5b", { tur: "platform", olay: "odul", odul: "Su İç", acik: true, bekleme: 10 });
    const kaydet = (c, liste, temel) => istek(c, { tip: "otomasyonTanimKaydet", liste, temel }, "otomasyonTanimSonuc");
    // 1) Yetki ve doğrulama
    const rN = await kaydet(n, eskiTanim.liste.concat([A]));
    const kotu = await Promise.all([{ olay: "sohbet" }, { olay: "komut" }, { olay: "calistir" }, { olay: "" }].map(async (x) =>
      kaydet(sh, eskiTanim.liste.concat([tanim("otPB5x", "mkPB5a", { tur: "platform", acik: true, bekleme: 10, ...x })]))));
    d.kontrol("Normal telefon platform tetikleyicisi yazamadı; sohbet, komut, bilinmeyen ve boş olay türü reddedildi",
      !!rN && !rN.ok && kotu.every((r) => !!r && !r.ok), [rN && rN.hata, ...kotu.map((r) => r && r.hata)].join(" | "));
    const tb = pc.gelen.length;
    const rP = await kaydet(pc, eskiTanim.liste.filter((x) => !/^otPB5/.test(x.id)).concat([A, B]));
    const yeniT = await pc.bekle((m) => m.tip === "otomasyonTanim" && m.liste.some((x) => x.id === "otPB5b"), 3000, tb);
    const bT = yeniT && yeniT.liste.find((x) => x.id === "otPB5b");
    d.kontrol("Bilgisayar kaydetti; ödül adı saklandı, önceki tanımlar kopmadı",
      !!rP && rP.ok && !!bT && bT.tetik.tur === "platform" && bT.tetik.odul === "Su İç" && eskiTanim.liste.every((e) => yeniT.liste.some((x) => x.id === e.id)), rP && rP.hata);
    // 2) Olay makroyu çalıştırır; ödül adı eşleşmesi; bekleme
    const giris = await twGiris(pc, tw);
    d.kontrol("Sahte Twitch bağlandı", !!giris);
    const t0 = Date.now();
    tw.takip("PB5Takipci");
    const okA = await kuruBekle(t0, tusCalisti("KeyQ"), 4000);
    tw.takip("PB5Takipci2");
    tw.odul("PB5Odulcu", "Başka ödül", "PB5gizli");
    await uyu(1500);
    const yanlisOdul = tusSayisi(t0, "KeyW");
    tw.odul("PB5Odulcu", "su iç", "PB5gizli");
    const okB = await kuruBekle(t0, tusCalisti("KeyW"), 4000);
    await uyu(800);
    d.kontrol("Takip olayı seçili makroyu çalıştırdı (kuru kayıtta tuş)", okA);
    d.kontrol("Başka ad taşıyan ödül çalıştırmadı; aynı ad (büyük/küçük harf farkıyla) çalıştırdı", yanlisOdul === 0 && okB, `yanlış ödülde ${yanlisOdul}`);
    d.kontrol("Bekleme süresi dolmadan ikinci takip makroyu yeniden çalıştırmadı", tusSayisi(t0, "KeyQ") === 1, String(tusSayisi(t0, "KeyQ")));
    const cikti = sunucuCikti.join("");
    d.kontrol("Kullanıcı adı ve ödül mesajı kayda ve diske yazılmadı; kayıtta neden olarak sadece tür var",
      !/PB5Takipci|PB5Odulcu|PB5gizli/.test(cikti) && !diskteVar("PB5Takipci") && !diskteVar("PB5gizli") && cikti.includes("platform olayı, takip"));
    // 3) Yalıtım: Twitch bozulur, deneme parçasının takip olayı makroyu yine çalıştırır (bekleme dolsun)
    await uyu(Math.max(0, 10500 - (Date.now() - t0)));
    const pBas = pc.gelen.length;
    tw.ham("{bozuk json");
    const dustu = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "hata"; }, 5000, pBas);
    const t1 = Date.now();
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    const okD = await kuruBekle(t1, tusCalisti("KeyQ"), 4000);
    d.kontrol("Twitch bilerek bozuldu; deneme parçasının takip olayı makroyu yine çalıştırdı", !!dustu && okD && !sunucuKapandi);
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
    // Geri al
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
    await kaydet(pc, eskiTanim.liste);
    await ayarKaydet(pc, eskiV);
    await istek(pc, { tip: "makrolarKaydet", liste: eskiMakro.liste, kontroller: eskiMakro.kontroller }, "makroKayitSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, n, sh]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}

export async function bolum43() {
// ---------- 43. Sohbet komutu → makro (iş kartı PB, 5b; sahte Twitch) ----------
if (calis(43)) {
  const d = deneme(43, "Sohbet komutu → makro (5b): yetki, sınırlar, eşzamanlılık, tam ad, argüman yok, rol, bekleme, ad kayda düşmez, cevap yazılmaz");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = await pcAc();
  // Normal: anahtarı hiç şifresiz gitmemiş cihaz (21 cNormal'ı bilerek şifresiz işaretler; işaretli cihaz komut listesini almaz, KU 2)
  const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), kl = await girisYap("kilitli");
  d.kontrol("Bilgisayar, Normal, Sahip ve Kilitli girdi", !!pc && !!n && !!sh && !!kl);
  if (tw && pc && n && sh && kl) {
    const eskiMakro = (await pc.bekle((m) => m.tip === "makrolar", 3000)) || { liste: [], kontroller: [] };
    const mk = await istek(pc, { tip: "makrolarKaydet", liste: eskiMakro.liste.filter((m) => !/^mkPB5/.test(m.id)).concat([
      { id: "mkPB5c", ad: "PB5 selam", adimlar: [{ tur: "tus", kodlar: ["KeyE"] }] },
      { id: "mkPB5d", ad: "PB5 moderatör", adimlar: [{ tur: "tus", kodlar: ["KeyR"] }] }]), kontroller: eskiMakro.kontroller }, "makroKayitSonuc");
    d.kontrol("Hazırlık: iki makro kaydedildi", !!mk && mk.ok, mk && mk.hata);
    const kaydet = (c, liste) => istek(c, { tip: "sohbetKomutKaydet", liste }, "sohbetKomutSonuc");
    const k = (ad, ek = {}) => ({ id: "k" + ad.replace(/[^A-Za-z0-9]/g, "").slice(0, 10), ad, makro: "mkPB5c", kim: "herkes", bekleme: 5, ...ek });
    // 1) Yetki ve sınırlar
    const rN = await kaydet(n, [k("selam")]), rK = await kaydet(kl, [k("selam")]);
    d.kontrol("Normal ve Kilitli telefon sohbet komutu yazamadı", !!rN && !rN.ok && !!rK && !rK.ok, `${rN && rN.hata} | ${rK && rK.hata}`);
    const kotu = [
      ["boşluklu ad", [k("iki kelime")]], ["25 harflik ad", [k("a".repeat(25))]], ["olmayan makro", [k("selam", { makro: "olmayanMakro" })]],
      ["bilinmeyen kim", [k("selam", { kim: "admin" })]], ["foto-klip adı", [k("foto")]], ["aynı ad iki kez", [k("selam"), k("SELAM", { id: "kikinci" })]],
      ["51 komut", Array.from({ length: 51 }, (_, i) => k("c" + i))], ["bozuk kimlik", [k("selam", { id: "../x" })]], ["dizi değil", { 0: k("selam") }]];
    const kotuSonuc = [];
    for (const [ad, l] of kotu) { const r = await kaydet(sh, l); kotuSonuc.push(ad + ": " + (r ? (r.ok ? "KABUL" : "red") : "cevap yok")); }
    d.kontrol("Boşluklu, uzun, olmayan makrolu, bilinmeyen rollü, foto/klip adlı, tekrarlı, fazla, bozuk kimlikli tanım reddedildi",
      kotuSonuc.every((x) => x.endsWith("red")), kotuSonuc.filter((x) => !x.endsWith("red")).join(", "));
    // 2) Sahip yazar; iki cihaza aynı anda; dosyada süzülmüş hali
    const pb = pc.gelen.length, nb = n.gelen.length;
    const rS = await kaydet(sh, [k("!Selam", { calistir: "rm -rf", bekleme: 1 }), k("modcmd", { makro: "mkPB5d", kim: "moderator", bekleme: 5 })]);
    const var2 = (m) => m.tip === "sohbetKomutlari" && m.liste.length === 2;
    const gP = await pc.bekle(var2, 2000, pb), gN = await n.bekle(var2, 2000, nb);
    let dosya = null; try { dosya = JSON.parse(fs.readFileSync(path.join(VERI, "sohbet-komutlari.json"), "utf8")); } catch { dosya = null; }
    const ilk = dosya && dosya.liste[0];
    d.kontrol("Sahip kaydetti: bilgisayar ve Normal telefon aynı listeyi aldı (Normal yazamaz bilgisiyle); dosyada ad küçük harf, '!' yok, bilinmeyen alan yok, bekleme en az 5 sn",
      !!rS && rS.ok && !!gP && !!gN && ayni(gP.liste, gN.liste) && gP.yazabilir === true && gN.yazabilir === false && !!ilk && ilk.ad === "selam" && !("calistir" in ilk) && ilk.bekleme === 5,
      (rS && !rS.ok ? rS.hata + " · " : "") + JSON.stringify(ilk));
    // 3) Sohbette komut
    const giris = await twGiris(pc, tw);
    d.kontrol("Sahte Twitch bağlandı", !!giris);
    const istek0 = tw.istekler.length, t0 = Date.now();
    tw.sohbet("!selam", { ad: "PB5Izleyici" });
    const ok1 = await kuruBekle(t0, tusCalisti("KeyE"), 4000);
    tw.sohbet("!selam", { ad: "PB5Izleyici2" });
    tw.sohbet("!selam PB5argüman rm -rf", { ad: "PB5Izleyici3" });
    tw.sohbet("!selamlar", { ad: "PB5Izleyici4" });
    tw.sohbet("!modcmd", { ad: "PB5Rolsuz" });
    await uyu(1500);
    const e1 = tusSayisi(t0, "KeyE"), r1 = tusSayisi(t0, "KeyR");
    tw.sohbet("!modcmd", { ad: "PB5Mod", roller: ["moderator"] });
    const okMod = await kuruBekle(t0, tusCalisti("KeyR"), 4000);
    await uyu(Math.max(0, 5300 - (Date.now() - t0)));
    tw.sohbet("!SELAM", { ad: "PB5Izleyici5" });
    const ok2 = await kuruBekle(Date.now() - 50, tusCalisti("KeyE"), 4000);
    await uyu(500);
    d.kontrol("'!selam' makroyu çalıştırdı (kuru kayıtta tuş)", ok1);
    d.kontrol("Bekleme dolmadan ikinci '!selam', argümanlı mesaj ve '!selamlar' çalıştırmadı", e1 === 1, `KeyE ${e1}`);
    d.kontrol("Moderatör komutu rolsüz izleyicide çalışmadı, moderatörde çalıştı", r1 === 0 && okMod, `rolsüz sonrası KeyR ${r1}`);
    d.kontrol("Bekleme dolunca '!SELAM' (büyük harf) aynı komut sayıldı", ok2 && tusSayisi(t0, "KeyE") === 2, `KeyE ${tusSayisi(t0, "KeyE")}`);
    const argumanGitti = kuruCagrilar(t0).some((c) => /argüman|rm -rf/.test(JSON.stringify(c)));
    d.kontrol("Mesajın geri kalanı makroya gitmedi (kuru kayıtta yok)", !argumanGitti);
    const cikti = sunucuCikti.join("");
    d.kontrol("Kullanıcı adı ve mesaj kayda ve diske yazılmadı",
      !/PB5Izleyici|PB5Mod|PB5Rolsuz|PB5argüman/.test(cikti) && !diskteVar("PB5Izleyici") && !diskteVar("PB5argüman"));
    const yazma = tw.istekler.slice(istek0).filter((x) => /chat\/messages|announcements|whispers/.test(String(x.yol)));
    d.kontrol("Program sohbete yazmadı (Twitch'e sohbet yazma isteği yok)", !yazma.length, yazma.map((x) => x.yol).join(","));
    // 4) Silme ve geri al
    const rSil = await kaydet(pc, []);
    let dosya2 = null; try { dosya2 = JSON.parse(fs.readFileSync(path.join(VERI, "sohbet-komutlari.json"), "utf8")); } catch { dosya2 = null; }
    d.kontrol("Bilgisayar bütün komutları sildi (dosyada boş liste)", !!rSil && rSil.ok && !!dosya2 && dosya2.liste.length === 0);
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
    await istek(pc, { tip: "makrolarKaydet", liste: eskiMakro.liste, kontroller: eskiMakro.kontroller }, "makroKayitSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, n, sh, kl]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}

// KR Parça 1 (15.12), sahte Twitch:
// 52: sohbet komutunda kişi başı bekleme: tek izleyici dakikalık ortak hakkı bitiremez, moderatör ve yayıncı beklemez, çalışamayan makro
//   kimsenin hakkını harcamaz.
// 53: uyarı seli ve mesaj süzgeci: aynı kişinin tekrarı birleşir (bağış toplanır), takip seli bağışı attıramaz, adres ve yasaklı kelime
//   yayına çıkmaz, normal mesaj aynen çıkar; kelimeleri sadece bilgisayar/Sahip yazar, OBS ekranına liste gitmez.
// 54: Twitch ortak sohbet: başka kanalın mesajı sohbette görünür, rol kazandırmaz, komut (makro, foto/klip) çalıştırmaz.
async function krHazirla(no, ad) {
  const d = deneme(no, ad);
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = await pcAc();
  const giris = !!tw && !!pc && !!(await twGiris(pc, tw));
  d.kontrol("Bilgisayar girdi, sahte Twitch bağlandı", giris);
  return { d, tw, pc, giris };
}
async function krKapat(pc, tw, ...obur) {
  if (pc) await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
  for (const c of [pc, ...obur]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
// Makrolar: [{ id, ad, tus }]; döner: eski liste (geri koymak için)
async function krMakrolar(pc, yeni) {
  const eski = (await pc.bekle((m) => m.tip === "makrolar", 3000)) || { liste: [], kontroller: [] };
  await istek(pc, { tip: "makrolarKaydet", liste: eski.liste.filter((m) => !/^mkKR/.test(m.id)).concat(yeni.map((m) => ({ id: m.id, ad: m.ad, adimlar: [{ tur: "tus", kodlar: [m.tus] }] }))),
    kontroller: eski.kontroller }, "makroKayitSonuc");
  return eski;
}
const krKomut = (ad, makro, ek = {}) => ({ id: "kr" + ad, ad, makro, kim: "herkes", bekleme: 5, ...ek });

export async function bolum52() {
if (calis(52)) {
  const { d, tw, pc, giris } = await krHazirla(52, "Sohbet komutunda kişi başı bekleme (KR 1): tek izleyici hakkı bitiremez, moderatör/yayıncı beklemez, çalışmayan makro hak harcamaz");
  if (giris) {
    const M = [{ id: "mkKRa", ad: "KR a", tus: "KeyE" }, { id: "mkKRb", ad: "KR b", tus: "KeyR" }, { id: "mkKRc", ad: "KR c", tus: "KeyT" }];
    const eski = await krMakrolar(pc, M);
    const liste = Array.from({ length: 24 }, (_, i) => krKomut("sel" + i, "mkKRa")).concat([krKomut("obur", "mkKRb"), krKomut("bozuk", "mkKRc")]);
    const r = await istek(pc, { tip: "sohbetKomutKaydet", liste }, "sohbetKomutSonuc");
    d.kontrol("Hazırlık: 26 komut kaydedildi", !!r && r.ok, r && r.hata);
    await istek(pc, { tip: "makrolarKaydet", liste: eski.liste.filter((m) => !/^mkKR/.test(m.id)).concat(M.slice(0, 2).map((m) => ({ id: m.id, ad: m.ad, adimlar: [{ tur: "tus", kodlar: [m.tus] }] }))), kontroller: eski.kontroller }, "makroKayitSonuc");
    // Makrosu silinmiş komut: kişinin hakkı da ortak hak da gitmez
    const t0 = Date.now();
    tw.sohbet("!bozuk", { ad: "KRsansiz" }); await uyu(400);
    tw.sohbet("!obur", { ad: "KRsansiz" });
    d.kontrol("Makrosu çalışamayan komuttan sonra aynı izleyicinin öbür komutu çalıştı", await kuruBekle(t0, tusCalisti("KeyR"), 3000));
    // Tek izleyici 24 komutu sırayla yazar
    const t1 = Date.now();
    for (let i = 0; i < 24; i++) { tw.sohbet("!sel" + i, { ad: i % 2 ? "KRsel" : "krSEL" }); await uyu(150); }
    await uyu(800);
    const e1 = tusSayisi(t1, "KeyE");
    d.kontrol("Tek izleyicinin art arda 24 komutundan sadece ilki çalıştı (ad büyük/küçük harfle değişse de)", e1 === 1, `KeyE ${e1}`);
    await uyu(Math.max(0, 6000 - (Date.now() - t0)));
    const t2 = Date.now();
    tw.sohbet("!obur", { ad: "KRbaska" });
    d.kontrol("Selden hemen sonra başka izleyicinin komutu çalıştı", await kuruBekle(t2, tusCalisti("KeyR"), 3000));
    const t3 = Date.now();
    for (const [i, o] of [[1, { ad: "KRmod", roller: ["moderator"] }], [2, { ad: "KRmod", roller: ["moderator"] }], [3, { ad: "KRsahip", yayinci: true }], [4, { ad: "KRsahip", yayinci: true }]]) { tw.sohbet("!sel" + i, o); await uyu(500); }
    await uyu(500);
    const e3 = tusSayisi(t3, "KeyE");
    d.kontrol("Moderatör ve yayıncı beklemedi: ikişer komutun dördü de çalıştı", e3 === 4, `KeyE ${e3}`);
    d.kontrol("İzleyici adı kayda ve diske yazılmadı", !/KRsel|krSEL|KRbaska|KRsansiz/.test(sunucuCikti.join("")) && !diskteVar("KRsansiz"));
    await istek(pc, { tip: "sohbetKomutKaydet", liste: [] }, "sohbetKomutSonuc");
    await istek(pc, { tip: "makrolarKaydet", liste: eski.liste, kontroller: eski.kontroller }, "makroKayitSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  await krKapat(pc, tw);
}
}

export async function bolum53() {
if (calis(53)) {
  const { d, tw, pc, giris } = await krHazirla(53, "Uyarı seli ve mesaj süzgeci (KR 2): tekrar birleşir, sel bağışı attıramaz, adres ve yasaklı kelime yayına çıkmaz");
  const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip());
  const e = baglan({ sifreli: false, host: "localhost" }); await e.acildi(); e.gonder({ tip: "merhaba", rol: "ekran" });
  const eTanim = await e.bekle((m) => m.tip === "ekranKomut" && m.tur === "uyariTanim", 3000);
  d.kontrol("Normal, Sahip ve OBS ekranı girdi", !!n && !!sh && !!eTanim);
  if (giris && n && sh && eTanim) {
    const goster = (bas) => e.gelen.slice(bas).filter((m) => m.tip === "ekranKomut" && m.tur === "uyariGoster").map((m) => m.veri);
    const soz = (u) => u.soz.map((p) => p.y).join("");
    const bosalsin = async (ms) => { for (const s = Date.now(); Date.now() - s < ms; await uyu(500)) { const r = await istek(pc, { tip: "uyariIste" }, "uyariDurum"); if (r && !r.simdi && !r.sira) return true; } return false; };
    await bosalsin(90000);
    const turler = {}; for (const t of ["takip", "abone", "hediyeAbone", "bagis", "baskin"]) turler[t] = { sure: 3 };
    // 1) Yasaklı kelimeler: kim yazar, kime gider
    const rN = await istek(n, { tip: "uyariKaydet", tanim: { turler, yasakli: ["sızdı"] } }, "uyariSonuc");
    const pb = pc.gelen.length, eb0 = e.gelen.length;
    const rS = await istek(sh, { tip: "uyariKaydet", tanim: { turler, yasakli: "Çirkinsöz,  kötü laf\nMAL, , ÇİRKİNSÖZ, " + "u".repeat(60) } }, "uyariSonuc");
    const gP = await pc.bekle((m) => m.tip === "uyariTanim", 2000, pb), gE = await e.bekle((m) => m.tip === "ekranKomut" && m.tur === "uyariTanim", 2000, eb0);
    let dosya = null; try { dosya = JSON.parse(fs.readFileSync(path.join(VERI, "uyarilar.json"), "utf8")); } catch { dosya = null; }
    d.kontrol("Kelimeleri Normal telefon yazamadı, Sahip yazdı; bilgisayar aynı anda gördü; dosyada temiz ve tekrarsız liste",
      !!rN && !rN.ok && !!rS && rS.ok && !!gP && Array.isArray(gP.tanim.yasakli) && gP.tanim.yasakli.slice(0, 3).join("|") === "Çirkinsöz|kötü laf|MAL" && gP.tanim.yasakli.length === 4 &&
      gP.tanim.yasakli[3].length === 40 && !!dosya && ayni(dosya.yasakli, gP.tanim.yasakli), JSON.stringify(gP && gP.tanim.yasakli));
    d.kontrol("OBS ekran sayfasına kelime listesi gitmedi", !!gE && !JSON.stringify(gE.veri).includes("kinsöz"));
    // 2) Birleşme ve süzgeç
    const b1 = e.gelen.length;
    for (let i = 0; i < 5; i++) tw.takip("KRTekrar");
    tw.bit("KRComert", 100, "bir"); tw.bit("krcomert", 50, "iki"); tw.bit(null, 7, "gizli");
    tw.bit("KRReklam", 5, "gelin https://kotu.example/a?b=1 ve www.kotu.example hem de kanal-x.TV/abc ile ornek。com adresine, ÇIRKINSÖZLER! Kötü   laf ve mal; tamam maliyet");
    tw.abone("KRNormal", { ay: 2, mesaj: "Bugün yayın çok güzeldi.Ne diyeyim, 3.5 saat izledim... 10/10 :)" });
    tw.abone("kotu.example.com", { ay: 3 });
    for (const s = Date.now(); Date.now() - s < 30000 && goster(b1).length < 6; await uyu(200));
    await uyu(4500);
    const g = goster(b1), metin = (ad) => (g.find((u) => soz(u).includes(ad)) || {}).metin;
    d.kontrol("Aynı kişinin beş takibi tek uyarı oldu", g.filter((u) => u.tur === "takip").length === 1, g.map(soz).join(" | "));
    d.kontrol("Aynı kişinin iki bağışı toplandı (150), iki mesaj da duruyor; gizli destekçininki ayrı",
      g.filter((u) => u.tur === "bagis" && /comert/i.test(soz(u))).length === 1 && g.some((u) => /comert 150 bit/i.test(soz(u)) && u.metin.includes("bir") && u.metin.includes("iki")) && g.some((u) => soz(u).includes("7 bit")), g.map(soz).join(" | "));
    const rk = metin("KRReklam");
    d.kontrol("Mesajdaki adresler yayına çıkmadı, yasaklı kelimeler yıldızlandı, öbür sözler kaldı",
      typeof rk === "string" && !/kotu|https|www|kanal-x|com|rkins|laf|\bmal\b/i.test(rk) && rk.startsWith("gelin ve hem de ile adresine, ***") && rk.endsWith("ve ***; tamam maliyet"), rk);
    d.kontrol("Normal mesaj aynen çıktı", metin("KRNormal") === "Bugün yayın çok güzeldi.Ne diyeyim, 3.5 saat izledim... 10/10 :)", metin("KRNormal"));
    d.kontrol("Adında adres olanın adresi yayına çıkmadı", !g.some((u) => soz(u).includes("kotu.example")), g.map(soz).join(" | "));
    // 3) Sel: 50 ayrı takip, ardından gerçek bağış ve abonelik
    await bosalsin(60000);
    const b2 = e.gelen.length;
    for (let i = 0; i < 45; i++) tw.takip("KRBot" + i);
    await uyu(1500);
    tw.bit("KRGercek", 500, "selam"); await uyu(200); tw.abone("KRYeniAbone");
    for (const s = Date.now(); Date.now() - s < 14000 && goster(b2).length < 3; await uyu(200));
    const g2 = goster(b2).map(soz);
    d.kontrol("Takip seli sürerken gelen bağış ve abonelik sıradaki ilk uyarılar oldu", /KRGercek 500 bit/.test(g2[1] || "") && /KRYeniAbone/.test(g2[2] || ""), g2.join(" | "));
    await bosalsin(90000);
    const sel = goster(b2).filter((u) => u.tur === "takip").length;
    d.kontrol("Selin kendisi sınırlı kaldı (dakikada en çok 15 takip uyarısı)", sel > 0 && sel <= 15, `${sel} takip`);
    await istek(pc, { tip: "uyariKaydet", tanim: {} }, "uyariSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  await krKapat(pc, tw, n, sh, e);
}
}

export async function bolum54() {
if (calis(54)) {
  const { d, tw, pc, giris } = await krHazirla(54, "Twitch ortak sohbet (KR 3): başka kanalın mesajı görünür, rol kazandırmaz, komut çalıştırmaz");
  if (giris) {
    const eski = await krMakrolar(pc, [{ id: "mkKRa", ad: "KR a", tus: "KeyE" }, { id: "mkKRb", ad: "KR b", tus: "KeyR" }]);
    const r = await istek(pc, { tip: "sohbetKomutKaydet", liste: [krKomut("ortak", "mkKRa"), krKomut("ortakmod", "mkKRb", { kim: "moderator" })] }, "sohbetKomutSonuc");
    d.kontrol("Hazırlık: iki komut kaydedildi", !!r && r.ok, r && r.hata);
    const t0 = Date.now(), pb = pc.gelen.length;
    tw.sohbetOrtak("!ortak", { ad: "KRkomsu" });
    tw.sohbetOrtak("!ortakmod", { ad: "KRkomsuMod", roller: ["moderator", "broadcaster", "subscriber"] });
    tw.sohbetOrtak("merhaba", { ad: "KRkomsuMod", roller: ["moderator"], yayinci: true });
    await uyu(1800);
    d.kontrol("Ortak kanalın izleyicisi ve moderatörü komut çalıştıramadı", tusSayisi(t0, "KeyE") === 0 && tusSayisi(t0, "KeyR") === 0, `KeyE ${tusSayisi(t0, "KeyE")}, KeyR ${tusSayisi(t0, "KeyR")}`);
    const satir = pc.gelen.slice(pb).filter((m) => m.tip === "sohbet" && m.yeni).flatMap((m) => m.yeni).filter((s) => /^KRkomsu/.test(s.kullanici || ""));
    d.kontrol("Üç mesaj da sohbette göründü, hiçbiri rol ve rozet taşımıyor", satir.length === 3 && satir.every((s) => !s.roller.length && !s.rozetler), JSON.stringify(satir.map((s) => [s.metin, s.roller])));
    const t1 = Date.now();
    tw.sohbet("!ortak", { ad: "KRbizim" }); tw.sohbet("!ortakmod", { ad: "KRbizimMod", roller: ["moderator"] });
    const a = await kuruBekle(t1, tusCalisti("KeyE"), 3000), b = await kuruBekle(t1, tusCalisti("KeyR"), 3000);
    d.kontrol("Kendi kanalının izleyicisi ve moderatörü komutu çalıştırdı", a && b);
    await istek(pc, { tip: "sohbetKomutKaydet", liste: [] }, "sohbetKomutSonuc");
    await istek(pc, { tip: "makrolarKaydet", liste: eski.liste, kontroller: eski.kontroller }, "makroKayitSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  await krKapat(pc, tw);
}
}
