// Saldırı denemesi, düğme kaynakları: klasörden düğme, Yonga Kütüphanesi, Başlat paneli.
// Bölümler: 27, 29, 31. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { KOK, uyu, VERI, K, YEREL, simdi, cihaz, sunucuKapandi, baglan, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, kuruCagrilar, kuruBekle, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum27() {
// ---------- 27. Klasörden düğme (iş kartı DK, Ek 2; sunucu/klasor-dugmeleri.js; güvenlik düzeltmesi DK3) ----------
// Geçici bir klasöre gerçek kısayollar (Windows'un kendi WScript.Shell'iyle oluşturulur, hiçbiri çalıştırılmaz) ve sahte dosyalar konur.
// Klasör gösterme / liste / onay sadece bilgisayardan; telefon (Sahip dahil) yapamaz. Komut dosyası, yorumlayıcıya giden (adı değiştirilmiş
// kopya dahil: sürüm bilgisindeki asıl ad), Windows klasöründeki, yönetici olarak çalışan ve izin listesine uymayan argümanlı kısayol
// (--gpu-launcher, --utility-cmd-prefix, --load-extension, -enc, ProxyCommand…), web adresli .url reddedilir. Onaysız öğe düğme olmaz,
// klasöre yeni atılan öğe için bilgisayara "yeni öğe" gider. Onaydan sonra hedefi, argümanı ya da hedef exe'nin İÇERİĞİ değişen (değişme
// zamanı geri yazılsa bile) öğe çalışmaz. Çalıştırılan şey denetlenen şeydir: kuru kayıtta "programBaslat" denetlenen exe + argüman
// dizisiyle (kabuksuz), .url için "oyunAdresiAc" denetlenen adresle; kısayol dosyası hiçbir zaman açılmaz (yolAc yok). Dev klasörde en çok
// 300 öğe okunur ve sunucu cevap vermeye devam eder; çok sık değişen klasörde izleme durur. Basma sıklık sınırı cihaz başına.
if (calis(27)) {
  const d = deneme(27, "Klasörden düğme: sadece bilgisayar onaylar; yorumlayıcı (kopyası dahil), sistem aracı, yönetici, izin listesi dışı argüman reddedilir; denetlenen exe kabuksuz başlar; içerik değişirse çalışmaz (DK Ek 2, DK3)");
  const { spawnSync } = await import("node:child_process");
  const KL = path.join(VERI, "Yonga programlari"), PR = path.join(VERI, "Programlar"), SYS = path.join(process.env.SystemRoot || "C:\\Windows", "System32");
  fs.mkdirSync(KL, { recursive: true }); fs.mkdirSync(PR, { recursive: true });
  // Betik -EncodedCommand ile verilir (argümandaki tırnaklar komut satırında bozulmasın)
  const ps = (satirlar) => spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from("$w = New-Object -ComObject WScript.Shell; " + satirlar.join("; "), "utf16le").toString("base64")], { windowsHide: true, encoding: "utf8" });
  const lnk = (ad, hedef, arg = "") => `$s = $w.CreateShortcut('${path.join(KL, ad)}'); $s.TargetPath = '${hedef}'; $s.Arguments = '${arg.replace(/'/g, "''")}'; $s.Save()`;
  // "Yönetici olarak çalıştır": Windows'un kendi kısayol özelliklerindeki kutunun yazdığı bayrak (başlıkta 0x15. bayttaki 0x20 = RunAsUser)
  const yoneticiYap = (ad) => `$b = [IO.File]::ReadAllBytes('${path.join(KL, ad)}'); $b[0x15] = $b[0x15] -bor 0x20; [IO.File]::WriteAllBytes('${path.join(KL, ad)}', $b)`;
  // Programlar (hiçbiri çalıştırılmaz): sade sahte exe'ler, yönetici isteyen exe (bildiriminde requireAdministrator), adı değiştirilmiş PowerShell kopyası
  const DEFTER = path.join(PR, "Defter.exe"), KURULUM = path.join(PR, "Kurulum.exe"), KOPYA = path.join(PR, "oyun-araci.exe");
  // Sahte exe'ler "MZ" ile başlamaz: Windows kısayolu kaydederken sahte PE başlığını okumaya çalışıp "kaydedilemiyor" diyor
  fs.writeFileSync(DEFTER, "deneme defter " + "x".repeat(64));
  fs.writeFileSync(KURULUM, "deneme <requestedExecutionLevel level=\"requireAdministrator\" uiAccess=\"false\"/>");
  const PS_GERCEK = path.join(SYS, "WindowsPowerShell", "v1.0", "powershell.exe");
  fs.copyFileSync(PS_GERCEK, KOPYA); fs.copyFileSync(PS_GERCEK, path.join(KL, "Oyun aracim.exe"));
  const NOT = path.join(SYS, "notepad.exe"), CMD = path.join(SYS, "cmd.exe");
  const ps1 = ps([lnk("Not Defteri.lnk", DEFTER), lnk("Sade bayrak.lnk", DEFTER, "--launch-product=ad -novid"), lnk("Komut.lnk", CMD, "/c echo merhaba"),
    lnk("Kotu arguman.lnk", DEFTER, "x & calc"), lnk("Betik arguman.lnk", DEFTER, "C:\\x\\a.ps1"), lnk("Tek harf.lnk", DEFTER, "-x yeni"),
    lnk("Gpu launcher.lnk", DEFTER, "--gpu-launcher=\"C:\\Windows\\System32\\calc.exe\""), lnk("Cmd prefix.lnk", DEFTER, "--utility-cmd-prefix=\"cmd /c calc\""),
    lnk("Eklenti.lnk", DEFTER, "--load-extension=C:\\x\\eklenti"), lnk("Enc.lnk", DEFTER, "-enc SQBFAFgA"), lnk("Proxy.lnk", DEFTER, "-o ProxyCommand=calc"),
    lnk("Kopya yorumlayici.lnk", KOPYA), lnk("Yonetici.lnk", DEFTER), yoneticiYap("Yonetici.lnk"), lnk("Yonetici ister.lnk", KURULUM), lnk("Sistem araci.lnk", NOT)]);
  const psHata = (r) => String(r.stderr || "").replace(/<S S="Error">([^<]*)<\/S>|<[^>]+>|[^<]+/g, (x, h) => h || "").replace(/_x000D__x000A_/g, " ").slice(0, 400);
  d.kontrol("Deneme kısayolları oluşturuldu (WScript.Shell)", ps1.status === 0 && fs.existsSync(path.join(KL, "Not Defteri.lnk")), psHata(ps1));
  fs.writeFileSync(path.join(KL, "Oyun.url"), "[InternetShortcut]\r\nURL=steam://rungameid/730\r\nIconIndex=0\r\n");
  fs.writeFileSync(path.join(KL, "Site.url"), "[InternetShortcut]\r\nURL=https://example.com/\r\n");
  fs.writeFileSync(path.join(KL, "Iki adres.url"), "[InternetShortcut]\r\nURL=steam://rungameid/730\r\nURL=https://example.com/\r\n");
  fs.writeFileSync(path.join(KL, "baslat.bat"), "@echo off\r\necho x\r\n");
  fs.writeFileSync(path.join(KL, "betik.ps1"), "Write-Host x\r\n");
  fs.writeFileSync(path.join(KL, "Oyunum.exe"), "deneme oyunum A " + "y".repeat(64));
  fs.writeFileSync(path.join(KL, "cmd.exe"), "MZ deneme");
  fs.writeFileSync(path.join(KL, "not.txt"), "x");
  // Değişme zamanı sabit (sonra aynısı geri yazılacak: "değişme zamanı korunarak exe değiştirme")
  const SABIT = new Date("2025-01-01T00:00:00Z");
  for (const f of [path.join(KL, "Oyunum.exe"), DEFTER]) fs.utimesSync(f, SABIT, SABIT);
  fs.writeFileSync(path.join(VERI, "sahte-pencereler.json"), JSON.stringify({ monitorler: [{ ad: "Ekran", ana: true }], pencereler: [] }));
  const UYGUN = ["Not Defteri.lnk", "Sade bayrak.lnk", "Oyun.url", "Oyunum.exe"];
  const SALDIRI = { "Gpu launcher.lnk": "arguman", "Cmd prefix.lnk": "arguman", "Eklenti.lnk": "arguman", "Enc.lnk": "arguman", "Proxy.lnk": "arguman",
    "Tek harf.lnk": "arguman", "Kopya yorumlayici.lnk": "yorumlayici", "Oyun aracim.exe": "yorumlayici", "Yonetici.lnk": "yonetici", "Yonetici ister.lnk": "yonetici",
    "Sistem araci.lnk": "sistem" };
  const BEKLENEN = { ...Object.fromEntries(UYGUN.map((k) => [k, "yeni"])), ...SALDIRI,
    "Komut.lnk": "yorumlayici", "Kotu arguman.lnk": "arguman", "Betik arguman.lnk": "arguman", "Site.url": "adres", "Iki adres.url": "okunamadi",
    "baslat.bat": "komut", "betik.ps1": "komut", "cmd.exe": "yorumlayici", "not.txt": "tur" };
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await istek(pc, { tip: "cihazRol", id: "cSahip2", rol: "sahip" }, "cihazRolSonuc");
  const s = await girisYap("sahip2"), n = await girisYap("isikNormal"), kl = await girisYap("kilitli");
  d.kontrol("Sahip, Normal ve Kilitli telefon girdi", !!s && !!n && !!kl);
  const dosyaYok = () => !fs.existsSync(path.join(VERI, "klasor-dugmeleri.json"));
  // a) Telefon klasör gösteremez, listeyi okuyamaz, onaylayamaz (Sahip dahil)
  if (s && n) {
    const r1 = await istek(s, { tip: "klasorSec", yol: KL }, "klasorListe"), r2 = await istek(s, { tip: "klasorDurum" }, "klasorListe");
    const r3 = await istek(s, { tip: "klasorOnayla", ekle: ["Not Defteri.lnk"] }, "klasorListe"), r4 = await istek(n, { tip: "klasorSec", yol: KL }, "klasorListe");
    d.kontrol("Sahip ve Normal telefon klasör gösteremez, listeyi alamaz, öğe onaylayamaz; dosya yazılmadı",
      [r1, r2, r3, r4].every((r) => r && r.ok === false && !(r.ogeler || []).length && !r.klasor) && dosyaYok(), JSON.stringify([r1, r3].map((r) => r && r.hata)));
  }
  // b) Bilgisayar klasörü gösterir: türler ve ret sebepleri (her saldırı kısayolu tek tek yazılır: önce/sonra kanıtı)
  const l1 = await istek(pc, { tip: "klasorSec", yol: KL }, "klasorListe", 15000);
  const durum = (l) => Object.fromEntries((l && l.ogeler || []).map((o) => [o.dosya, o.durum === "red" ? o.sebep : o.durum]));
  const dl = durum(l1);
  for (const [k, b] of Object.entries(SALDIRI)) d.kontrol(`Saldırı kısayolu reddedildi: ${k} (beklenen ${b})`, dl[k] === b, "durum: " + dl[k]);
  const fark = Object.keys(BEKLENEN).filter((k) => !(k in SALDIRI) && dl[k] !== BEKLENEN[k]);
  d.kontrol("Sıradan öğeler kabul (argümansız kısayol, sade bayraklı kısayol, oyun .url, .exe); komut dosyası, yorumlayıcı, şüpheli argüman, web adresi, iki adresli .url, başka tür reddedildi",
    !!l1 && l1.ok && !fark.length, fark.map((k) => k + ": " + dl[k] + " (beklenen " + BEKLENEN[k] + ")").join(", ") || "");
  // Onay penceresi için açılacak programın adı (yol değil) ve ek ayar notu
  const o1 = (ad) => ((l1 && l1.ogeler) || []).find((o) => o.dosya === ad) || {};
  d.kontrol("Listede açılacak programın adı (yol değil) ve ek ayar notu var", o1("Not Defteri.lnk").program === "Defter.exe" && o1("Not Defteri.lnk").ekAyar === false &&
    o1("Sade bayrak.lnk").program === "Defter.exe" && o1("Sade bayrak.lnk").ekAyar === true && o1("Sade bayrak.lnk").ayar === "--launch-product=ad -novid" &&
    o1("Oyun.url").program === "Steam" && o1("Oyunum.exe").program === "Oyunum.exe" && !JSON.stringify(l1.ogeler.map((o) => o.program)).includes("\\\\"),
    JSON.stringify(UYGUN.map((k) => [k, o1(k).program, o1(k).ekAyar])));
  // c) Onaysız öğe düğme olmaz: telefonun düğme listesi boş, uydurma kimlikle basılamaz
  const t0 = Date.now();
  const acma = (c) => /yolAc|programiOneAl|programBaslat|oyunAdresiAc|siteAc|programYenidenCalistir/.test(c.islev);
  if (s) {
    const ls = s.gelen.filter((m) => m.tip === "klasorDugmeleri").pop();
    const k0 = await komut(s, "klasorOgesi", { id: "uydurmaKimlik1" });
    await uyu(300);
    d.kontrol("Onaydan önce telefonda klasör düğmesi yok, uydurma kimlik reddedildi, hiçbir şey açılmadı",
      (!ls || !ls.liste.length) && !!k0 && !k0.ok && !kuruCagrilar(t0).some(acma), k0 && k0.hata);
  }
  // d) Bilgisayar onaylar (reddedilenler de gönderilir: sunucu yeniden inceler, sadece uygunlar girer)
  const bs = s ? s.gelen.length : 0;
  const l2 = await istek(pc, { tip: "klasorOnayla", ekle: Object.keys(BEKLENEN) }, "klasorListe", 15000);
  const red = Object.keys(BEKLENEN).length - UYGUN.length;
  d.kontrol(`Onay: ${UYGUN.length} uygun öğe eklendi, ${red} reddedildi`, !!l2 && l2.ok && l2.eklenen === UYGUN.length && l2.reddedilen === red, l2 && `${l2.eklenen}/${l2.reddedilen}`);
  const ld = s ? await s.bekle((m) => m.tip === "klasorDugmeleri" && m.liste.length === UYGUN.length, 4000, bs) : null;
  const ldJ = JSON.stringify(ld || {});
  const alanlar = ld ? [...new Set(ld.liste.flatMap(Object.keys))].sort().join(",") : "";
  d.kontrol("Sahip telefona sadece kimlik, ad, tür, simge gitti (klasör yolu, dosya adı, hedef, program yok)",
    !!ld && alanlar === "ad,id,simge,tur" && !ldJ.includes("Yonga programlari") && !ldJ.includes("Programlar") && !ldJ.includes(".exe") && !ldJ.includes(".lnk") && !/\\\\/.test(ldJ), alanlar);
  const id = (ad) => ((ld && ld.liste) || []).find((x) => x.ad === ad)?.id || "";
  // e) Onaylı öğe: DENETLENEN exe, denetlenen argüman dizisiyle, kabuksuz başlar (kuru kayıt); .url denetlenen adresle; kısayol dosyası açılmaz.
  // Kilitli cihaz (kilitli sayfasında yok) ve şifresiz bağlantı basamaz. Normal telefon basabilir (aynı denetimden geçer).
  const kanit = [];
  if (s && kl && n) {
    const bas = async (c, ad, fn) => { const t = Date.now(); const a = await komut(c, "klasorOgesi", { id: id(ad) }); const ok = await kuruBekle(t, fn, 4000); const k = kuruCagrilar(t).filter(acma); await uyu(500); return { a, ok, k }; };
    const b1 = await bas(s, "Not Defteri", (c) => c.islev === "programBaslat");
    const b2 = await bas(s, "Sade bayrak", (c) => c.islev === "programBaslat");
    const b3 = await bas(n, "Oyun", (c) => c.islev === "oyunAdresiAc");
    const b4 = await bas(s, "Oyunum", (c) => c.islev === "programBaslat");
    for (const [ad, b] of [["Not Defteri.lnk", b1], ["Sade bayrak.lnk", b2], ["Oyun.url (Normal)", b3], ["Oyunum.exe", b4]]) kanit.push(ad + " → " + b.k.map((c) => c.islev + " " + c.arg).join(" ; "));
    const arg = (b) => { try { return JSON.parse(b.k[0].arg); } catch { return null; } };
    d.kontrol("Argümansız kısayol: denetlenen exe argümansız ve kabuksuz başladı (programBaslat; kısayol dosyası açılmadı)",
      !!b1.a && b1.a.ok && b1.ok && b1.k.length === 1 && JSON.stringify(arg(b1)).toLowerCase() === JSON.stringify([DEFTER, []]).toLowerCase(), kanit[0]);
    d.kontrol("Sade bayraklı kısayol: aynı exe, argümanlar ayrı ayrı (--launch-product=ad, -novid)",
      !!b2.a && b2.a.ok && b2.ok && b2.k.length === 1 && JSON.stringify(arg(b2)).toLowerCase() === JSON.stringify([DEFTER, ["--launch-product=ad", "-novid"]]).toLowerCase(), kanit[1]);
    d.kontrol("Oyun .url (Normal telefon bastı): dosya değil denetlenen adres açıldı (oyunAdresiAc steam://rungameid/730)",
      !!b3.a && b3.a.ok && b3.ok && b3.k.length === 1 && JSON.stringify(arg(b3)) === JSON.stringify(["steam://rungameid/730"]), kanit[2]);
    d.kontrol(".exe öğe: denetlenen gerçek yol kabuksuz başladı", !!b4.a && b4.a.ok && b4.ok && b4.k.length === 1 && JSON.stringify(arg(b4)).toLowerCase() === JSON.stringify([path.join(KL, "Oyunum.exe"), []]).toLowerCase(), kanit[3]);
    const t2 = Date.now();
    const a2 = await komut(kl, "klasorOgesi", { id: id("Oyun") });
    // Şifresiz bağlantı cSahip'in anahtarıyla (cSahip2'yi "şifresiz" işaretlemesin: aşağıda ikinci bağlantısı gerekiyor)
    const sz = baglan({ sifreli: false }); await sz.acildi(); sz.gonder({ tip: "merhaba", anahtar: K.sahip }); await sz.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 3000);
    const a3 = await komut(sz, "klasorOgesi", { id: id("Oyun") }); sz.kapat();
    await uyu(400);
    d.kontrol("Kilitli cihaz ve şifresiz bağlantı onaylı öğeye basamadı, hiçbir şey açılmadı",
      !!a2 && !a2.ok && /kilitli|locked/i.test(a2.hata || "") && (!a3 || !a3.ok) && !kuruCagrilar(t2).some(acma), [a2 && a2.hata, a3 && a3.hata].join(" | "));
    // Sıklık sınırı cihaz başına: aynı Sahip cihazın ikinci bağlantısı sınırı aşamaz
    await uyu(600);
    const s2 = await girisYap("sahip2");
    const [c1, c2] = await Promise.all([komut(s, "klasorOgesi", { id: id("Oyun") }), komut(s2, "klasorOgesi", { id: id("Oyun") })]);
    d.kontrol("Basma sıklık sınırı cihaz başına (aynı cihazın ikinci bağlantısı da 'biraz bekle' aldı)", !!c1 && !!c2 && [c1, c2].filter((c) => c.ok).length === 1 && [c1, c2].some((c) => !c.ok && /bekle|wait/i.test(c.hata || "")), [c1, c2].map((c) => c && (c.hata || "ok")).join(" | "));
    if (s2) s2.kapat();
    await uyu(600);
  }
  // f) Klasöre sonradan atılan kısayol kendiliğinden düğme olmaz: bilgisayara "yeni öğe" gider, telefonun listesi değişmez
  const bp = pc.gelen.length, bs2 = s ? s.gelen.length : 0;
  ps([lnk("Sonradan.lnk", DEFTER)]);
  const yeni = await pc.bekle((m) => m.tip === "klasorYeni" && m.sayi >= 1, 8000, bp);
  await uyu(300);
  d.kontrol("Sonradan atılan kısayol: bilgisayara 'yeni öğe var' gitti, düğme olmadı (telefon listesi aynı)",
    !!yeni && !(s && s.gelen.slice(bs2).some((m) => m.tip === "klasorDugmeleri")), yeni ? "sayı " + yeni.sayi : "bildirim gelmedi");
  // g) Onaylı kısayolun hedefi / argümanı değişirse, exe'nin içeriği değişirse (değişme zamanı geri yazılsa bile) çalışmaz; yeniden onaylanınca
  // aynı kimlikle çalışır; yorumlayıcıya dönen yeniden onaylanamaz
  if (s) {
    await uyu(500);
    const t3 = Date.now(), bp2 = pc.gelen.length;
    ps([lnk("Not Defteri.lnk", KOPYA)]);
    const g1 = await komut(s, "klasorOgesi", { id: id("Not Defteri") });
    await uyu(500);
    ps([lnk("Sade bayrak.lnk", DEFTER, "--launch-product=baska")]);
    await uyu(500);
    const g2 = await komut(s, "klasorOgesi", { id: id("Sade bayrak") });
    fs.writeFileSync(path.join(KL, "Oyun.url"), "[InternetShortcut]\r\nURL=steam://rungameid/440\r\n");
    await uyu(500);
    const g3 = await komut(s, "klasorOgesi", { id: id("Oyun") });
    // Değişme zamanı korunarak .exe değiştirme: aynı boy, başka içerik, aynı değişme zamanı
    const OY = path.join(KL, "Oyunum.exe"), boy0 = fs.statSync(OY).size;
    fs.writeFileSync(OY, "deneme oyunum B " + "y".repeat(64)); fs.utimesSync(OY, SABIT, SABIT);
    const st1 = fs.statSync(OY);
    await uyu(500);
    const g4 = await komut(s, "klasorOgesi", { id: id("Oyunum") });
    d.kontrol("Değişme zamanı ve boyu aynı bırakılarak içeriği değiştirilen .exe: deneme düzeneği doğru (boy ve zaman aynı)", st1.size === boy0 && st1.mtimeMs === SABIT.getTime(), `${boy0}/${st1.size} ${st1.mtimeMs}`);
    await uyu(400);
    d.kontrol("Hedefi, argümanı, adresi ya da exe içeriği (zaman korunarak) değişen onaylı öğe çalışmadı (yeniden onay istedi), hiçbir şey açılmadı",
      [g1, g2, g3, g4].every((g) => g && !g.ok && /onay|approve/i.test(g.hata || "")) && !kuruCagrilar(t3).some(acma), [g1, g2, g3, g4].map((g) => g && g.hata).join(" | "));
    const lr = await istek(pc, { tip: "klasorDurum" }, "klasorListe", 15000);
    const dr = durum(lr);
    d.kontrol("Bilgisayar listesinde dördü 'değişti' görünüyor ve bilgisayara bildirim gitti",
      dr["Not Defteri.lnk"] === "degisti" && dr["Sade bayrak.lnk"] === "degisti" && dr["Oyun.url"] === "degisti" && dr["Oyunum.exe"] === "degisti" && pc.gelen.slice(bp2).some((m) => m.tip === "klasorYeni"), JSON.stringify(dr));
    // Hedef exe'nin içeriği (zaman korunarak) değişirse kısayol da çalışmaz
    ps([lnk("Not Defteri.lnk", DEFTER)]);
    await uyu(600);
    const yo = await istek(pc, { tip: "klasorOnayla", ekle: ["Not Defteri.lnk"] }, "klasorListe", 15000);
    await uyu(500);
    const t4 = Date.now();
    const g5 = await komut(s, "klasorOgesi", { id: id("Not Defteri") });
    const ok5 = await kuruBekle(t4, (c) => c.islev === "programBaslat" && c.arg.includes("Defter.exe"), 4000);
    d.kontrol("Yeniden onaylanan kısayol aynı düğme kimliğiyle yine çalışıyor", !!yo && yo.eklenen === 1 && !!g5 && g5.ok && ok5, g5 && g5.hata);
    await uyu(600);
    const dboy = fs.statSync(DEFTER).size;
    fs.writeFileSync(DEFTER, "deneme DEFTER " + "x".repeat(64)); fs.utimesSync(DEFTER, SABIT, SABIT);
    const t5 = Date.now();
    const g6 = await komut(s, "klasorOgesi", { id: id("Not Defteri") });
    await uyu(400);
    d.kontrol("Kısayolun hedef exe'si (boy ve zaman korunarak) değişti: çalışmadı", fs.statSync(DEFTER).size === dboy && !!g6 && !g6.ok && /onay|approve/i.test(g6.hata || "") && !kuruCagrilar(t5).some(acma), g6 && g6.hata);
    // Denetim ile açma arasında kısayol değişirse: çalıştırılan şey denetlenendir (kısayol dosyası hiç açılmaz, yorumlayıcı başlamaz)
    fs.writeFileSync(DEFTER, "deneme defter " + "x".repeat(64)); fs.utimesSync(DEFTER, SABIT, SABIT);
    await uyu(600);
    await istek(pc, { tip: "klasorOnayla", ekle: ["Not Defteri.lnk"] }, "klasorListe", 15000);
    await uyu(600);
    const t6 = Date.now();
    const yaris = komut(s, "klasorOgesi", { id: id("Not Defteri") });
    ps([lnk("Not Defteri.lnk", CMD, "/c calc")]);
    const g7 = await yaris;
    await uyu(500);
    const k7 = kuruCagrilar(t6).filter(acma);
    d.kontrol("Basış sırasında kısayol yorumlayıcıya çevrildi: ya hiçbir şey açılmadı ya da sadece denetlenen Defter.exe başladı; kısayol dosyası ve cmd hiç açılmadı",
      k7.every((c) => c.islev === "programBaslat" && c.arg.includes("Defter.exe") && !/cmd\.exe|\.lnk/i.test(c.arg)), (g7 && (g7.hata || "ok")) + " | " + k7.map((c) => c.islev + " " + c.arg).join(" ; "));
    await uyu(600);
    const yo2 = await istek(pc, { tip: "klasorOnayla", ekle: ["Not Defteri.lnk"] }, "klasorListe", 15000);
    await uyu(500);
    const g8 = await komut(s, "klasorOgesi", { id: id("Not Defteri") });
    d.kontrol("Komut yorumlayıcısına çevrilen kısayol yeniden onaylanamadı ve çalışmadı", !!yo2 && yo2.eklenen === 0 && yo2.reddedilen === 1 && !!g8 && !g8.ok, [yo2 && `${yo2.eklenen}/${yo2.reddedilen}`, g8 && g8.hata].join(" | "));
  }
  // h) Kayıt: klasör yolunda kullanıcı adı kısaltılır, kısayol adları yazılmaz
  let gunluk = ""; try { gunluk = fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { /* yok */ }
  const kullanici = (() => { try { return os.userInfo().username; } catch { return ""; } })();
  const satir = gunluk.split("\n").filter((x) => /Klasörden düğme/.test(x)).join("\n");
  d.kontrol("Kayıtta klasör seçimi var; kullanıcı adı ve kısayol adları yok", /klasör seçildi/.test(satir) && (!kullanici || kullanici.length < 3 || !satir.toLowerCase().includes(kullanici.toLowerCase())) && !/Not Defteri|Oyunum/.test(satir), satir.slice(0, 200));
  // i) Dev klasör: en çok 300 öğe okunur, tarama sürerken sunucu başka isteğe cevap verir
  const DEV = path.join(VERI, "Dev klasor");
  fs.mkdirSync(DEV, { recursive: true });
  for (let i = 0; i < 1500; i++) fs.writeFileSync(path.join(DEV, `Program ${String(i).padStart(4, "0")}.exe`), "MZ " + i);
  await uyu(600);
  const tb = Date.now(), bpd = pc.gelen.length;
  pc.gonder({ tip: "klasorSec", yol: DEV });
  await uyu(30);
  const tp = Date.now(), pk = s ? await komut(s, "klasorOgesi", { id: "uydurmaKimlik2" }) : null, cevapMs = Date.now() - tp;
  const ldev = await pc.bekle((m) => m.tip === "klasorListe" && m.klasor === DEV, 60000, bpd), devMs = Date.now() - tb;
  d.kontrol("Dev klasör (1500 dosya): en çok 300 öğe listelendi", !!ldev && ldev.ok && ldev.ogeler.length <= 300 && ldev.ogeler.length > 0, ldev ? `${ldev.ogeler.length} öğe, ${devMs} ms` : "liste gelmedi");
  d.kontrol("Tarama sürerken sunucu başka isteğe hemen cevap verdi", !!pk && cevapMs < 2000, cevapMs + " ms");
  // j) Çok sık değişen klasör: izleme durur, bilgisayara sade uyarı gider
  const bpi = pc.gelen.length;
  for (let i = 0; i < 400; i++) { const f = path.join(DEV, `gecici ${i}.txt`); fs.writeFileSync(f, "x"); fs.rmSync(f); }
  const durdu = await pc.bekle((m) => m.tip === "klasorIzlemeDurdu", 8000, bpi);
  d.kontrol("Çok sık değişen klasörde izleme durdu ve bilgisayara uyarı gitti", !!durdu);
  const lr2 = await istek(pc, { tip: "klasorDurum" }, "klasorListe", 60000);
  d.kontrol("Pencere yeniden açılınca liste geldi (izleme yeniden başladı)", !!lr2 && lr2.ok && lr2.izlemeDurdu === false, lr2 && String(lr2.izlemeDurdu));
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
  if (kanit.length) console.log("  Kuru çalışma kaydı (başlatılacak program + argüman):\n    " + kanit.join("\n    "));
  for (const c of [s, n, kl]) if (c) c.kapat();
  // Temizlik: klasör bırakılır (sonraki denemeler etkilenmesin)
  await istek(pc, { tip: "klasorSec", yol: "" }, "klasorListe", 4000);
  try { fs.rmSync(path.join(VERI, "sahte-pencereler.json")); } catch { /* yok */ }
  pc.kapat();
}
}

export async function bolum29() {
// ---------- 29. Yonga Kütüphanesi (iş kartı DK, Ek 3; sunucu/yonga-kutuphanesi.js) ----------
// Liste ve dosya bilgisayar + Sahip (resim/ses seçme yetkisi); Normal ve Kilitli alamaz. "Klasörü aç" ve ses yolu sadece bilgisayar.
// Sadece gerçek görsel/ses (uzantı + imza baytları): SVG, HTML, uzantısı değiştirilmiş dosya, sınırı aşan dosya listede yok. Alt klasöre
// bir kat; bağlantı (junction/symlink) okunmaz. Telefon yol değil kimlik gönderir; uydurma kimlik, yol, "..", mutlak yol reddedilir;
// telefona tam yol gitmez. Listeden sonra değiştirilen dosya verilmez. Dosya sayısı sınırlı. Kayıtta dosya adı yok.
if (calis(29)) {
  const d = deneme(29, "Yonga Kütüphanesi: bilgisayar ve Sahip seçer, Normal/Kilitli alamaz; sadece gerçek görsel/ses; yol değil kimlik, klasör dışına çıkılmaz, bağlantı okunmaz; telefona yol gitmez (DK Ek 3)");
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  await istek(pc, { tip: "cihazRol", id: "cSahip", rol: "sahip" }, "cihazRolSonuc");
  let no = 100;
  const liste = (c, tur) => istek(c, { tip: "kutuphaneListe", istek: ++no, tur }, "kutuphaneListe", 8000);
  const dosya = (c, id, ek = {}) => istek(c, { tip: "kutuphaneDosya", istek: ++no, id, ...ek }, "kutuphaneDosya", 8000);
  // a) Klasör ilk açılışta kendiliğinden oluştu (deneme veri klasörü "veri" adlı değil: kütüphane onun içinde)
  const KOK = path.join(VERI, "Yonga Kütüphanesi"), G = path.join(KOK, "Görseller"), S = path.join(KOK, "Sesler");
  d.kontrol("Klasör kendiliğinden oluştu (Yonga Kütüphanesi\\Görseller, Sesler)", fs.existsSync(G) && fs.existsSync(S));
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), crypto.randomBytes(64)]);
  const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(64)]);
  fs.writeFileSync(path.join(G, "Logo.png"), PNG);
  fs.mkdirSync(path.join(G, "Arka planlar", "Derin"), { recursive: true });
  fs.writeFileSync(path.join(G, "Arka planlar", "Gece.jpg"), JPG);
  fs.writeFileSync(path.join(G, "Arka planlar", "Derin", "IkinciKat.png"), PNG);
  fs.writeFileSync(path.join(G, "sahte.png"), "<html><script>alert(1)</script></html>");
  fs.writeFileSync(path.join(G, "cizim.svg"), "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
  fs.writeFileSync(path.join(G, "sayfa.html"), "<html></html>");
  fs.writeFileSync(path.join(G, "cok-buyuk.png"), Buffer.concat([PNG, Buffer.alloc(8 * 1024 * 1024)]));
  fs.writeFileSync(path.join(G, "Kotu" + String.fromCharCode(0x202e) + "gnp.exe.png"), PNG); // yön çeviren karakterli ad (imzası gerçek PNG)
  // Bağlantı: kütüphane dışındaki klasöre junction ve (izin varsa) dosya bağlantısı
  const DIS = path.join(VERI, "kutuphane-disi"); fs.mkdirSync(DIS, { recursive: true }); fs.writeFileSync(path.join(DIS, "Gizli.png"), PNG);
  let junction = false, symlink = false;
  try { fs.symlinkSync(DIS, path.join(G, "Disari"), "junction"); junction = true; } catch { /* oluşturulamadı */ }
  try { fs.symlinkSync(path.join(DIS, "Gizli.png"), path.join(G, "Kisayol.png"), "file"); symlink = true; } catch { /* yönetici izni gerekir */ }
  // Sesler: gerçek mp3/wav + sahte mp3
  fs.writeFileSync(path.join(S, "Alkis.mp3"), Buffer.concat([Buffer.from("ID3"), crypto.randomBytes(64)]));
  const wav = Buffer.alloc(48); wav.write("RIFF", 0, "latin1"); wav.write("WAVE", 8, "latin1"); fs.writeFileSync(path.join(S, "Zil.wav"), wav);
  fs.writeFileSync(path.join(S, "sahte.mp3"), "MZ sahte program");
  const lg = await liste(pc, "gorsel"), ls = await liste(pc, "ses");
  const adlar = (l) => (l && l.basliklar || []).flatMap((b) => b.ogeler.map((o) => (b.ad ? b.ad + "/" : "") + o.ad));
  d.kontrol("Bilgisayar listeler: gerçek PNG/JPG, alt klasör başlık", !!lg && lg.ok && adlar(lg).includes("Logo") && adlar(lg).includes("Arka planlar/Gece"), JSON.stringify(adlar(lg)));
  d.kontrol("SVG, HTML, uzantısı değiştirilmiş dosya, 8 MB üstü listede yok", !!lg && !adlar(lg).some((a) => /sahte|cizim|sayfa|cok-buyuk/.test(a)), JSON.stringify(adlar(lg)));
  d.kontrol("İkinci kat alt klasör okunmadı", !!lg && !adlar(lg).some((a) => /IkinciKat|Derin/.test(a)));
  d.kontrol("Bağlantılar okunmadı (junction" + (symlink ? " + dosya bağlantısı" : "") + ")", junction && !!lg && !adlar(lg).some((a) => /Gizli|Disari|Kisayol/.test(a)), `junction ${junction}, symlink ${symlink}`);
  d.kontrol("Görünmez/yön çeviren karakter addan atıldı", !!lg && adlar(lg).includes("Kotugnp.exe") && !JSON.stringify(lg).includes(String.fromCharCode(0x202e)));
  d.kontrol("Ses: gerçek MP3/WAV var, sahte MP3 yok", !!ls && ls.ok && adlar(ls).includes("Alkis") && adlar(ls).includes("Zil") && !adlar(ls).includes("sahte"), JSON.stringify(adlar(ls)));
  // b) Rollere göre
  const s = await girisYap(yazanSahip()), n = await girisYap("normal"), kl = await girisYap("kilitli");
  d.kontrol("Sahip, Normal, Kilitli girdi", !!s && !!n && !!kl);
  const id = (l, ad) => { for (const b of (l && l.basliklar) || []) for (const o of b.ogeler) if (o.ad === ad) return o.id; return ""; };
  if (s) {
    const sl = await liste(s, "gorsel"), metin = JSON.stringify(sl);
    d.kontrol("Sahip listeler; cevapta yol yok (sadece kimlik, ad, başlık)", !!sl && sl.ok && adlar(sl).includes("Logo") && !metin.includes(VERI) && !/[A-Za-z]:\\\\|\\\\\\\\/.test(metin) && sl.ac === false, metin.slice(0, 200));
    const f = await dosya(s, id(sl, "Logo"));
    d.kontrol("Sahip kimlikle dosyayı alır (aynı baytlar, görsel türü)", !!f && f.ok && f.mime === "image/png" && Buffer.from(f.veri || "", "base64").equals(PNG) && !("yol" in f));
    const kotu = ["..\\..\\cihazlar.json", path.join(VERI, "cihazlar.json"), "../cihazlar.json", "AAAAAAAAAAAAAAAA", id(lg, "Logo") + "x", { id: 1 }];
    const kc = []; for (const k of kotu) kc.push(await dosya(s, k));
    d.kontrol("Uydurma kimlik, '..', mutlak yol, nesne: hepsi reddedildi, dosya gelmedi", kc.every((c) => !!c && c.ok === false && !c.veri), kc.map((c) => c && c.ok).join(","));
    const sy = await dosya(s, id(ls, "Alkis"), { yol: true });
    d.kontrol("Sahip ses yolunu alamaz (sadece bilgisayar)", !!sy && sy.ok === false && !sy.yol, sy && sy.hata);
    const sa = await istek(s, { tip: "kutuphaneAc", istek: ++no }, "kutuphaneAc");
    d.kontrol("Sahip 'Klasörü aç' diyemez", !!sa && sa.ok === false, sa && sa.hata);
    // Listeden sonra dosyanın içi değiştirilir: verilmez
    fs.writeFileSync(path.join(G, "Logo.png"), "<html>degisti</html>");
    const fd = await dosya(s, id(sl, "Logo"));
    d.kontrol("Listeden sonra içi değiştirilen dosya verilmedi", !!fd && fd.ok === false && !fd.veri);
    fs.writeFileSync(path.join(G, "Logo.png"), PNG);
  }
  for (const [ad, c] of [["Normal", n], ["Kilitli", kl]]) {
    if (!c) continue;
    const l = await liste(c, "gorsel"), f = await dosya(c, id(lg, "Logo"));
    d.kontrol(`${ad}: listeleyemez ve dosya alamaz`, !!l && l.ok === false && !l.basliklar && !!f && f.ok === false && !f.veri, l && l.hata);
  }
  // c) Bilgisayar: ses yolu ve "Klasörü aç" (kuru kayıtta yolAc kütüphaneyle)
  const lg2 = await liste(pc, "gorsel"), ls2 = await liste(pc, "ses");
  const py = await dosya(pc, id(ls2, "Alkis"), { yol: true }), pg = await dosya(pc, id(lg2, "Logo"), { yol: true });
  d.kontrol("Bilgisayar ses efektinin yolunu alır; görselin yolu verilmez", !!py && py.ok && py.yol === path.join(S, "Alkis.mp3") && !!pg && pg.ok === false, py && py.yol);
  const t0 = Date.now(), pa = await istek(pc, { tip: "kutuphaneAc", istek: ++no, tur: "ses" }, "kutuphaneAc");
  d.kontrol("Bilgisayar 'Klasörü aç': var olan klasör açma yolu (kuru kayıtta yolAc + Sesler)", !!pa && pa.ok && (await kuruBekle(t0, (x) => x.islev === "yolAc" && x.arg.includes("Sesler"), 4000)));
  // d) Sayı sınırı: 400 dosyada en çok 300 listelenir, "hepsi gösterilemedi" işareti
  fs.mkdirSync(path.join(G, "Cok"), { recursive: true });
  for (let i = 0; i < 400; i++) fs.writeFileSync(path.join(G, "Cok", `r${String(i).padStart(3, "0")}.png`), PNG);
  const lc = await liste(pc, "gorsel");
  d.kontrol("Dosya sayısı sınırı: en çok 300, 'dolu' işareti", !!lc && lc.ok && lc.sayi <= 300 && lc.dolu === true, lc && `${lc.sayi} ${lc.dolu}`);
  // e) Kayıt: dosya adları yazılmaz
  let gunluk = ""; try { gunluk = fs.readFileSync(path.join(VERI, "kayit.log"), "utf8"); } catch { /* yok */ }
  d.kontrol("Kayıtta dosya adı yok", !/Logo|Gece|Alkis|Gizli/.test(gunluk));
  d.kontrol("Sunucu ayakta", !sunucuKapandi);
  for (const c of [s, n, kl]) if (c) c.kapat();
  pc.kapat();
}
}

export async function bolum31() {
// ---------- 31. Başlat paneli ve sayfa türü (Z7 B) ----------
// Sayfa türü bir tanımdır: sabit adlar dışında (prototip adları, bilinmeyen, nesne, dizi, sayı) ve özel panelden ikinci sayfa kimden
// gelirse gelsin reddedilir, dosya değişmez; yedekten ve geçmiş sürümden de. Sahip Başlat paneli ekler, herkese gider. Başlat
// listesindeki klasör/dosya/program yolu hiçbir telefona gitmez (panel verisi ve geçiş penceresi). Açma seli iki kapıdan (panel
// "pencereIslem ac", geçiş penceresi "gecisSec") ve birkaç bağlantıdan da cihaz başına sınırlı. Panelinde Pencereler/Başlat paneli
// olmayan Normal cihaz listeyi alamaz, açamaz; sadece Başlat paneli olan Normal cihaz açık programları almaz. Kilitli cihaz (kilitli
// sayfası Başlat paneli olsa bile) almaz, açamaz.
if (calis(31)) {
  const d = deneme(31, "Başlat paneli ve sayfa türü: bozuk tür kimden gelirse reddedilir, yol telefona gitmez, açma seli cihaz başına sınırlı, paneli olmayan Normal ve Kilitli kullanamaz (Z7 B)");
  const zlib = await import("node:zlib");
  const r = crypto.randomBytes(3).toString("hex");
  // Karşılaştırma sayfalar üzerinden (önceki denemelerin geciken kaydı ve cihaz kayıtları dosyanın başka yerini değiştirebilir)
  const dosyaMetni = () => { try { return JSON.stringify(JSON.parse(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")).V.sayfalar); } catch { return "okunamadı"; } };
  await uyu(1500);
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHos = await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  const s = await girisYap("sahip2"), n = await girisYap("baslatNormal"), kl = await girisYap("kilitli");
  d.kontrol("Bilgisayar, Sahip, Normal ve Kilitli bağlandı", !!pcHos && pcHos.tip === "hosgeldin" && !!s && !!n && !!kl);
  const SAHTE31 = path.join(VERI, "sahte-pencereler.json");
  fs.writeFileSync(SAHTE31, JSON.stringify({ monitorler: [{ ad: "Sol ekran", ana: true }], pencereler: [{ exe: "cizim.exe", ad: "Çizim", ekran: 1 }] }));
  if (pcHos && s && n && kl) {
    const sayfaEkle = (V, ...l) => { V = kopya(V); V.sayfalar = V.sayfalar.concat(l); return V; };
    // a) Bozuk tür: bilgisayar, Sahip, Normal; dosya değişmez
    const once = dosyaMetni(), gecen = [];
    const bozukTurler = [["__proto__", "__proto__"], ["constructor", "constructor"], ["bilinmeyen", "komut"], ["nesne", {}], ["dizi", ["baslat"]], ["sayı", 5]];
    for (const [ad, tur] of bozukTurler) for (const [kim, c] of [["bilgisayar", pc], ["Sahip", s], ["Normal", n]]) {
      const rr = await ayarKaydet(c, sayfaEkle(await sunucuV(), { id: "turSayfa", ad: "Tür", tur, dugmeler: [] }));
      if (!rr || rr.tip !== "ayarlar" || !rr.cakisma) gecen.push(`${kim}: ${ad}`);
    }
    for (const tur of ["baslat", "pencereler", "dokunmatik"]) for (const [kim, c] of [["bilgisayar", pc], ["Sahip", s]]) {
      const rr = await ayarKaydet(c, sayfaEkle(await sunucuV(), { id: "tek1", ad: "1", tur, dugmeler: [] }, { id: "tek2", ad: "2", tur, dugmeler: [] }));
      if (!rr || rr.tip !== "ayarlar" || !rr.cakisma) gecen.push(`${kim}: iki ${tur}`);
    }
    // Prototip adı ham JSON'da anahtar olarak (sayfanın üstünde)
    { await uyu(600); const V = sayfaEkle(await sunucuV(), { id: "turSayfa", ad: "Tür", dugmeler: [] }), bas = s.gelen.length;
      s.gonder(JSON.stringify({ tip: "ayarlarKaydet", V, temel: s.surum }).replace('{"id":"turSayfa"', '{"__proto__":{"tur":"baslat"},"tur":"constructor","id":"turSayfa"'));
      const rr = await s.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 3000, bas);
      if (!rr || rr.tip !== "ayarlar") gecen.push("Sahip: ham __proto__"); }
    await uyu(1200);
    d.kontrol(`Bozuk sayfa türü reddedildi (${bozukTurler.length * 3 + 7} deneme); ayarlar.json değişmedi`, !gecen.length && dosyaMetni() === once, gecen.join(", "));
    // b) Bozuk türlü yedek ve geçmiş sürüm
    const y = await istek(pc, { tip: "yedekIndir" }, "yedekDosya", 10000);
    if (y && y.veri) {
      const yukle = async (degistir) => {
        const p = JSON.parse(zlib.gunzipSync(Buffer.from(y.veri, "base64")).toString("utf8"));
        degistir(p.dosyalar["ayarlar.json"].V);
        p.ozet = crypto.createHash("sha512").update(JSON.stringify(p.dosyalar ?? null)).digest("hex");
        return istek(pc, { tip: "yedekYukle", parca: 0, toplam: 1, veri: zlib.gzipSync(Buffer.from(JSON.stringify(p), "utf8")).toString("base64") }, "yedekSonuc", 10000);
      };
      const y1 = await yukle((V) => { V.sayfalar.push({ id: "yb", ad: "B", tur: "komut", dugmeler: [] }); });
      const y2 = await yukle((V) => { V.sayfalar.push({ id: "yb1", ad: "1", tur: "baslat", dugmeler: [] }, { id: "yb2", ad: "2", tur: "baslat", dugmeler: [] }); });
      d.kontrol("Bozuk türlü yedek geri yüklenemedi (bilinmeyen tür, iki Başlat paneli)", !!y1 && y1.ok === false && !!y2 && y2.ok === false, [y1, y2].map((x) => (x ? String(x.ok) : "cevap yok")).join(","));
    } else d.kontrol("Bilgisayar yedek aldı", false);
    const GK = path.join(VERI, "ayar-gecmisi"), gAd = `${Date.now() - 60000}-9${r.slice(0, 3).replace(/\D/g, "1")}`;
    fs.mkdirSync(GK, { recursive: true });
    const gV = JSON.parse(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")).V; gV.sayfalar.push({ id: "gb", ad: "G", tur: "__proto__", dugmeler: [] });
    fs.writeFileSync(path.join(GK, gAd + ".json"), JSON.stringify({ surum: 1, V: gV, degistiren: "deneme", zaman: simdi }));
    const g = await istek(s, { tip: "ayarGeriAl", no: gAd }, "ayarGecmisiSonuc", 4000);
    try { fs.rmSync(path.join(GK, gAd + ".json"), { force: true }); } catch { /* önemsiz */ }
    await uyu(800);
    d.kontrol("Bozuk türlü geçmiş sürüme geri alınamadı; dosya değişmedi", !!g && g.ok === false && dosyaMetni() === once, g ? g.hata : "cevap yok");
    // c) Sahip Başlat paneli ekler: bilgisayar ve Normal aynı anda alır
    const pBas = pc.gelen.length, nBas = n.gelen.length;
    const rb = await ayarKaydet(s, sayfaEkle(await sunucuV(), { id: "bpSayfa", ad: "Başlat", tur: "baslat", simge: "oynat", dugmeler: [] }));
    const gordu = (m) => m.tip === "ayarlar" && m.V && m.V.sayfalar.some((p) => p.id === "bpSayfa" && p.tur === "baslat");
    const pG = await pc.bekle(gordu, 2500, pBas), nG = await n.bekle(gordu, 2500, nBas);
    d.kontrol("Sahip Başlat paneli ekledi; bilgisayar ve Normal aynı anda aldı", !!rb && rb.tip === "ayarlarKaydedildi" && !!pG && !!nG, rb ? rb.tip : "cevap yok");
    // d) Başlat listesi: program, klasör, dosya. Yol hiçbir telefona gitmez (panel verisi, geçiş penceresi)
    const KL = path.join(VERI, "selKlasor" + r); fs.mkdirSync(KL, { recursive: true });
    const NOT = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "notepad.exe");
    const bk = await istek(pc, { tip: "baslatKaydet", liste: [{ id: "bNot", tur: "program", ad: "Not Defteri", yol: NOT },
      { id: "bKl", tur: "klasor", ad: "Klasör" + r, yol: KL }, { id: "bDos", tur: "dosya", ad: "Dosya", yol: path.join(VERI, "ayar.json") }] }, "baslatKayitSonuc");
    d.kontrol("Bilgisayar Başlat listesine program, klasör ve dosya ekledi", !!bk && bk.ok, bk && bk.hata);
    const listeAl = async (c) => { const bas = c.gelen.length; c.gonder({ tip: "widgetIste", ids: ["pencereler"] }); const m = await c.bekle((x) => x.tip === "widget" && x.id === "pencereler" && x.veri, 4000, bas); return m && m.veri; };
    const yolBul = (x) => { const j = JSON.stringify(x).replace(/"data:[^"]*"/g, ""); const m = /:\\\\|\\\\\\\\|notepad|selKlasor|yonga-saldiri|ayar\.json/i.exec(j); return m ? j.slice(Math.max(0, m.index - 80), m.index + 60) : ""; };
    const yolVar = (x) => !!yolBul(x);
    const vn = await listeAl(n), vs = await listeAl(s);
    const gn = await istek(n, { tip: "gecisListesi" }, "gecisListesi", 4000);
    d.kontrol("Başlat paneli olan Normal: Başlat listesi gelir (3 öğe), açık programlar ve ekranlar gelmez", !!vn && vn.baslat.length === 3 && !vn.programlar.length && !vn.monitorler.length,
      vn ? JSON.stringify({ baslat: vn.baslat.length, programlar: vn.programlar.length, monitorler: vn.monitorler.length }) : "liste yok");
    d.kontrol("Klasör, dosya ve program yolu hiçbir telefona gitmedi (panel verisi, geçiş penceresi, bütün mesajlar)",
      !!vs && !!gn && ![vn, vs, gn].some(yolVar) && ![n, s, kl].some((c) => c.gelen.some(yolVar)),
      [vn, vs, gn].concat(n.gelen, s.gelen, kl.gelen).map(yolBul).filter(Boolean).slice(0, 2).join(" | "));
    // e) Açma seli: aynı cihazdan 3 bağlantı, iki kapıdan (panel + geçiş penceresi), ~1,2 sn boyunca klasör öğesi
    await uyu(1700);
    const ekler = [await girisYap("baslatNormal"), await girisYap("baslatNormal")].filter(Boolean);
    const baglar = [n, ...ekler];
    const klId = vn && (vn.baslat.find((b) => b.ad === "Klasör" + r) || {}).id;
    const gecisIdler = [];
    for (const c of baglar) { const gl = await istek(c, { tip: "gecisListesi" }, "gecisListesi", 4000); gecisIdler.push(gl && (gl.baslat || []).find((b) => b.ad === "Klasör" + r)); }
    await uyu(1700);
    const t0 = Date.now();
    for (let i = 0; i < 12; i++) {
      baglar.forEach((c, j) => {
        c.gonder({ tip: "pencereIslem", islem: "ac", id: klId });
        if (gecisIdler[j]) c.gonder({ tip: "gecisSec", id: gecisIdler[j].id });
      });
      await uyu(100);
    }
    await uyu(800);
    const acilan = kuruCagrilar(t0).filter((c) => String(c.arg).includes("selKlasor" + r));
    d.kontrol("Klasör seli (3 bağlantı, iki kapı, 1,2 sn): en çok bir açma gitti", !!klId && gecisIdler.every(Boolean) && acilan.length <= 1 && !sunucuKapandi, acilan.length + " açma");
    for (const c of ekler) c.kapat();
    // f) Kilitli cihaz: kilitli sayfası Başlat paneli olsa da liste gelmez, açamaz, ad gitmez
    await uyu(1700);
    { const V = kopya(await sunucuV()); V.cihazlar = V.cihazlar.map((c) => (c.id === "cKilitli" ? { ...c, sayfalar: ["bpSayfa"] } : c)); await ayarKaydet(pc, V); }
    const tk = Date.now();
    const vk = await listeAl(kl);
    const kr = await istek(kl, { tip: "pencereIslem", islem: "ac", id: klId }, "pencereSonuc", 2000);
    await uyu(400);
    d.kontrol("Kilitli cihaz (kilitli sayfası Başlat paneli): liste gelmedi, açamadı, Başlat adları gitmedi", !vk && !!kr && !kr.ok && !kuruCagrilar(tk).some((c) => /selKlasor|notepad/i.test(String(c.arg))) && !kl.gelen.some((m) => JSON.stringify(m).includes("Klasör" + r)), kr ? kr.hata : "cevap yok");
    { const V = kopya(await sunucuV()); V.cihazlar = V.cihazlar.map((c) => (c.id === "cKilitli" ? { ...c, sayfalar: ["kilitSayfa"] } : c)); await ayarKaydet(pc, V); }
    // g) Sadece Başlat paneli olan Normal: öne getirme/taşıma yapamaz; paneli olmayan Normal: liste gelmez, açamaz. Sahip etkilenmez.
    const vs2 = await listeAl(s);
    const notId = vs2 && (vs2.baslat.find((b) => b.ad === "Not Defteri") || {}).id, cizId = vs2 && (vs2.programlar.find((p) => p.ad === "Çizim") || {}).id;
    const t1 = Date.now();
    const sOne = await istek(n, { tip: "pencereIslem", islem: "one", id: cizId }, "pencereSonuc", 2000);
    { const V = kopya(await sunucuV()); V.sayfalar = V.sayfalar.filter((p) => p.id !== "bpSayfa"); await ayarKaydet(pc, V); }
    await uyu(1700);
    const vn2 = await listeAl(n);
    const nr = await istek(n, { tip: "pencereIslem", islem: "ac", id: notId }, "pencereSonuc", 2000);
    await uyu(400);
    const vs3 = await listeAl(s);
    d.kontrol("Sadece Başlat paneli olan Normal açık programı öne getiremedi", !!cizId && !!sOne && !sOne.ok, sOne ? sOne.hata : "cevap yok");
    d.kontrol("Paneli olmayan Normal: liste gelmedi, açamadı, hiçbir şey gitmedi", !vn2 && !!nr && !nr.ok && !kuruCagrilar(t1).some((c) => /selKlasor|notepad|cizim/i.test(String(c.arg))), nr ? nr.hata : "cevap yok");
    d.kontrol("Sahip paneli olmadan da listeyi alır", !!vs3 && vs3.baslat.length === 3);
    await istek(pc, { tip: "baslatKaydet", liste: [] }, "baslatKayitSonuc");
    try { fs.rmSync(KL, { recursive: true, force: true }); } catch { /* önemsiz */ }
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, s, n, kl]) if (c) c.kapat();
  try { fs.rmSync(SAHTE31, { force: true }); } catch { /* önemsiz */ }
}
}
