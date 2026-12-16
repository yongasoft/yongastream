// Saldırı denemesi 51: "Bağlantıyı kes" platformdaki izni gerçekten bitirir (DT F1; sunucu/baglanti-giris.js, parçaların giris.birak'ı).
// Senaryo: kayıtlı yenileme jetonu başkasının eline geçmiş olabilir; kullanıcı bağlantıyı keser. Denenen (sahte Twitch ve sahte YouTube):
// erişim jetonu eskimişken de kayıtlı yenileme jetonu platformda ölür; çıkış anında süren yenilemeden dönen yeni jetonlar da ölür;
// platform doğrulamazsa (hata, yenileme reddi, ağ yok) yerelde yine silinir ve bilgisayarla telefonda uyarı görünür; hemen ardından yapılan
// yeni giriş eski çıkışın isteğiyle düşmez; bozuk dosya kopyası silinir; jeton adreste, kayıtta, ekranda ve veri klasöründe görünmez.
import fs from "node:fs";
import path from "node:path";
import { TWITCH_PORT, YOUTUBE_PORT, VERI, YEREL, uyu, sunucuCikti, sunucuKapandi, baglan, girisYap, istek, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum51() {
if (!calis(51)) return;
const d = deneme(51, "Bağlantıyı kes: yenileme jetonu platformda da ölür, doğrulanamazsa uyarı, dosya kopyasında ve adreste jeton kalmaz");
const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
const { sahteYoutubeAc } = await import("./sahte-youtube.mjs");
const pc = baglan({ sifreli: false, host: "localhost" });
await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
const hazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000), s = await girisYap("sahip");
d.kontrol("Bilgisayar ve telefon girdi", !!hazir && !!s);
const bekle = async (c, id, fn, ms, bas) => {
  const bul = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === id)) || null;
  return bul(await c.bekle((m) => { const b = bul(m); return !!b && fn(b); }, ms, bas));
};
const sagla = async (fn, ms) => { for (const son = Date.now() + ms; Date.now() < son; await uyu(50)) if (fn()) return true; return fn(); };
const kes = (id) => istek(pc, { tip: "baglantiCikis", id }, "baglantiSonuc");

for (const p of hazir && s ? [{ id: "twitch", ad: "Twitch", ac: () => sahteTwitchAc(TWITCH_PORT), iptalYolu: "/oauth2/revoke" },
  { id: "youtube", ad: "YouTube", ac: () => sahteYoutubeAc(YOUTUBE_PORT), iptalYolu: "/oauth/revoke" }] : []) {
  let t = await p.ac();
  const verilen = [], istekler = [];
  const bagla = async () => {
    const bas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: p.id }, "baglantiSonuc");
    if (!(await bekle(pc, p.id, (b) => !!b.giris.kod, 8000, bas))) return false;
    t.onayla();
    return !!(await bekle(pc, p.id, (b) => b.giris.durum === "bagli" && b.durum === "bagli", 10000, bas));
  };
  // Çıkıştan sonra iki cihazda da: yerelde silindi; uyarı bekleniyorsa göründü, beklenmiyorsa görünmedi
  const uyarili = async (bas, sBas, ms = 5000) => {
    const f = (b) => b.giris.durum === "yok" && !b.giris.hesap && !!b.giris.hata;
    return { pc: await bekle(pc, p.id, f, ms, bas), s: await bekle(s, p.id, f, 1000, sBas) };
  };

  // 1) Erişim jetonu eskimiş: kayıtlı yenileme jetonu yine de ölür, uyarı yok, dosya kopyaları silinir
  d.kontrol(`${p.ad}: bağlandı`, await bagla());
  const kopyalar = ["baglanti-sirlari.bozuk.json", "baglanti-sirlari.eski.json"].map((x) => path.join(VERI, x));
  for (const k of kopyalar) fs.writeFileSync(k, JSON.stringify({ [p.id]: { giris: "yonga-sir:2:deneme-kopyasi" } }));
  t.jetonlariBitir();
  let kayitli = [t.sonYenileme], bas = pc.gelen.length, sBas = s.gelen.length;
  const c1 = await kes(p.id);
  const oldu = await sagla(() => !t.erisimler.size && !kayitli.some((j) => t.yenilemeler.has(j)), 4000);
  await uyu(700);
  d.kontrol(`${p.ad}: erişim jetonu eskimişken çıkışta kayıtlı yenileme jetonu platformda öldü`, !!c1 && c1.ok && !!kayitli[0] && oldu && !t.erisimler.size,
    `yaşayan: ${kayitli.filter((j) => t.yenilemeler.has(j)).length} yenileme, ${t.erisimler.size} erişim`);
  d.kontrol(`${p.ad}: doğrulanan çıkışta uyarı yok`, !(await uyarili(bas, sBas, 300)).pc);
  d.kontrol(`${p.ad}: çıkıştan sonra bozuk ve eski dosya kopyası kalmadı`, !kopyalar.some((k) => fs.existsSync(k)));

  // 2) Çıkış, süren yenilemeyle aynı ana denk gelir: yolda olan yeni jetonlar da ölür
  if (p.id === "twitch") {
    await bagla();
    const say = () => t.istekler.filter((x) => x.govde.grant_type === "refresh_token").length, once = say();
    t.yenilemeBekle = 1500; t.jetonlariBitir(); t.kopar();
    const yolda = await sagla(() => say() > once, 15000);
    kayitli = [t.sonYenileme]; t.yenilemeBekle = 0;
    await kes(p.id);
    const bitti = await sagla(() => !t.erisimler.size && !kayitli.some((j) => t.yenilemeler.has(j)), 5000);
    d.kontrol(`${p.ad}: çıkış anında süren yenilemeden dönen yeni jetonlar da öldü`, yolda && bitti, `yolda ${yolda}, yaşayan ${t.erisimler.size}`);
  }

  // 3) Çıkışın hemen ardından yeni giriş: gecikmiş çıkış isteği yeni girişi düşürmez
  await bagla();
  t.iptalBekle = 2500; await kes(p.id);
  const yeniden = await bagla(); t.iptalBekle = 0;
  await uyu(3000);
  d.kontrol(`${p.ad}: hemen yeniden bağlanınca yeni giriş eski çıkışın isteğiyle düşmedi`, yeniden && t.erisimler.size > 0 && t.yenilemeler.has(t.sonYenileme), `${yeniden}, erişim ${t.erisimler.size}`);

  // 4) Platform doğrulamadı: yerelde silinir, iki cihazda da uyarı
  t.iptalHatasi = 500; bas = pc.gelen.length; sBas = s.gelen.length;
  await kes(p.id);
  let u = await uyarili(bas, sBas);
  d.kontrol(`${p.ad}: platform hata verince yerelde silindi, bilgisayarda ve telefonda uyarı göründü`, !!u.pc && !!u.s, JSON.stringify([u.pc && u.pc.giris, u.s && u.s.giris]));
  t.iptalHatasi = 0; t.jetonlariBitir(); // iptal edilemeyen jeton sonraki denemeye karışmasın
  if (p.id === "twitch") { // yenileme jetonunu başkası kullanmış: reddedilir, "kesildi" denmez
    d.kontrol(`${p.ad}: yeniden bağlanınca uyarı kalktı`, await bagla() && !(await bekle(pc, p.id, () => true, 1000, pc.gelen.length - 1))?.giris.hata);
    t.yenilemeReddet = true; bas = pc.gelen.length; sBas = s.gelen.length;
    await kes(p.id); u = await uyarili(bas, sBas);
    d.kontrol(`${p.ad}: yenileme jetonu reddedilirse (başkası kullanmış olabilir) uyarı göründü, erişim jetonu yine de öldü`, !!u.pc && !!u.s && !t.erisimler.size);
    t.yenilemeReddet = false;
  }

  // 5) Platforma ulaşılamıyor
  await bagla();
  verilen.push(...t.verilen); istekler.push(...t.istekler);
  await t.kapat();
  bas = pc.gelen.length; sBas = s.gelen.length;
  await kes(p.id); u = await uyarili(bas, sBas, 8000);
  d.kontrol(`${p.ad}: ağ yokken yerelde silindi, uyarı göründü`, !!u.pc && !!u.s);
  await istek(pc, { tip: "baglantiGirisVazgec", id: p.id }, "baglantiSonuc"); // uyarı sonraki bölüme kalmasın

  // 6) Jeton izi
  const iptaller = istekler.filter((x) => x.yol === p.iptalYolu);
  d.kontrol(`${p.ad}: jeton adres satırında gitmedi`, iptaller.length > 0 && iptaller.every((x) => !!x.govde.token) && !istekler.some((x) => verilen.some((j) => decodeURIComponent(x.adres || "").includes(j))), iptaller.length + " istek");
  let veriYazi = "";
  for (const f of fs.readdirSync(VERI, { recursive: true })) { try { veriYazi += fs.readFileSync(path.join(VERI, String(f)), "latin1"); } catch { /* klasör ya da kilitli */ } }
  const yerler = [JSON.stringify(pc.gelen), JSON.stringify(s.gelen), sunucuCikti.join(""), veriYazi];
  d.kontrol(`${p.ad}: jeton ekranda, kayıtta ve veri klasöründe yok`, verilen.length >= 6 && !verilen.some((j) => yerler.some((y) => y.includes(j))));
}
d.kontrol("Sunucu ayakta", !sunucuKapandi);
for (const c of [pc, s]) if (c) c.kapat();
}
