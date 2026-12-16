// Saldırı denemesi, platform hesapları: Twitch, sohbet, izleyici, olaylar, YouTube.
// Bölümler: 32, 33, 34, 35, 36. Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TWITCH_PORT, YOUTUBE_PORT, KOK, uyu, VERI, anahtar, ozet, K, YEREL, cihaz, sunucuCikti, sunucuKapandi, baglan, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, ayni, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum32() {
// ---------- 32. Platform hesabı: Twitch (iş kartı PB, 1. parça; sahte Twitch) ----------
// Kodla giriş, vazgeç ve çıkış sadece bilgisayardan (Sahip telefon da yapamaz); kısa kod ve onay adresi telefona gitmez; jeton telefona,
// bilgisayar ekranına, kayda ve veri klasörüne (yedek dahil) hiç düşmez. Sohbet resmî olay yolundan olay katmanına "sohbet" olarak çıkar,
// bozuk mesaj süzülür. Twitch parçası bilerek bozulunca deneme parçası olay vermeye devam eder. Jetonun süresi dolunca kendiliğinden
// yenilenir; yenileme reddedilirse durum "yeniden bağlan" olur ve program çalışır. Çıkış jetonu siler ve Twitch'te geçersiz kılar.
if (calis(32)) {
  const d = deneme(32, "Twitch: kodla giriş sadece bilgisayardan, jeton sızmaz, sohbet olay katmanına, yenileme ve yalıtım");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const s = await girisYap("sahip");
  const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;
  const bekleTw = async (c, fn, ms, bas) => twOf(await c.bekle((m) => { const b = twOf(m); return !!b && fn(b); }, ms, bas));
  const durumAl = async () => twOf(await istek(pc, { tip: "baglantiIste" }, "baglantilar"));
  // İstemci dosyası (karar 16.12: numara kodda değil, yerel dosyada): okunur; yok / bozuk / yanlış → hazır değil
  {
    const { istemciOku } = await import(pathToFileURL(path.join(KOK, "sunucu", "baglantilar", "twitch.js")).href);
    const kl = fs.mkdtempSync(path.join(os.tmpdir(), "tw-kimlik-"));
    const dene = (ad, icerik) => { const p = path.join(kl, ad); if (icerik !== undefined) fs.writeFileSync(p, icerik); return istemciOku(p); };
    const ornek = "ornek0".repeat(5), iyi = dene("a.json", JSON.stringify({ client_id: ornek }));
    const kotu = [dene("yok.json"), dene("b.json", "{bozuk"), dene("c.json", "null"), dene("d.json", JSON.stringify({ client_id: 5 })), dene("e.json", JSON.stringify({ client_id: "kotu&x=1" })), dene("f.json", "x".repeat(20000))];
    fs.rmSync(kl, { recursive: true, force: true });
    d.kontrol("İstemci dosyası: numara okunur; yok / bozuk / yanlış tür / yanlış biçim / çok büyük → hazır değil", iyi === ornek && kotu.every((x) => x === ""));
  }
  d.kontrol("Bilgisayar ve Sahip telefon girdi", !!pcHazir && !!s);
  if (tw && pcHazir && s) {
    const ilk = await durumAl();
    d.kontrol("Twitch parçası listede: hazır, giriş yok, kapalı", !!ilk && ilk.hazir === true && ilk.giris && ilk.giris.durum === "yok" && ilk.acik === false, JSON.stringify(ilk && ilk.giris));
    // Telefon (Sahip) giriş başlatamaz, vazgeçemez, çıkış yapamaz
    const tr = [];
    for (const tip of ["baglantiGiris", "baglantiGirisVazgec", "baglantiCikis"]) tr.push(await istek(s, { tip, id: "twitch" }, "baglantiSonuc"));
    await uyu(500);
    d.kontrol("Sahip telefondan giriş / vazgeç / çıkış reddedildi, Twitch'e istek gitmedi", tr.every((x) => x && x.ok === false) && !tw.istekler.length, tr.map((x) => x ? x.ok : "yok").join(","));
    // Bilgisayardan giriş: kod bilgisayarda, telefonda değil
    let pBas = pc.gelen.length, sBas = s.gelen.length;
    const g = await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    const kodlu = await bekleTw(pc, (b) => b.giris.kod === "SAHTE123" && /\/activate\?/.test(b.giris.adres || ""), 5000, pBas);
    d.kontrol("Bilgisayardan giriş başladı, kısa kod ve onay adresi bilgisayarda göründü", !!g && g.ok === true && !!kodlu);
    const sBekliyor = await bekleTw(s, (b) => b.giris.durum === "bekliyor", 3000, sBas);
    d.kontrol("Telefon sadece 'bekliyor' durumunu gördü; kod ve adres telefona gitmedi", !!sBekliyor && !/SAHTE123|activate/.test(JSON.stringify(s.gelen.slice(sBas))));
    tw.onayla();
    const bagliPc = await bekleTw(pc, (b) => b.giris.durum === "bagli" && b.durum === "bagli", 10000, pBas);
    const bagliS = await bekleTw(s, (b) => b.giris.durum === "bagli" && b.durum === "bagli", 10000, sBas);
    d.kontrol("Sahte onaydan sonra 'Bağlı: sahtekanal' bilgisayarda ve telefonda", !!bagliPc && !!bagliS && bagliPc.giris.hesap === "sahtekanal" && bagliS.giris.hesap === "sahtekanal" && !bagliPc.giris.kod);
    const turler = tw.abonelikler.map((a) => a.type).sort().join(",");
    d.kontrol("Sohbet, baskın, kanal puanı ödülü ve (4a) takip/abone/hediye/bit resmî olay yoluyla abone olundu", turler === "channel.channel_points_custom_reward_redemption.add,channel.chat.message,channel.cheer,channel.follow,channel.raid,channel.subscribe,channel.subscription.gift,channel.subscription.message", turler);
    const sirsiz = tw.istekler.filter((x) => x.yol === "/oauth2/token").every((x) => !x.govde.client_secret);
    const izin = (tw.istekler.find((x) => x.yol === "/oauth2/device") || { govde: {} }).govde.scopes || "";
    d.kontrol("Gizli anahtar gönderilmedi; istenen izinler sadece okuma", sirsiz && izin === "user:read:chat channel:read:redemptions moderator:read:followers channel:read:subscriptions bits:read", izin);
    // Olaylar: geçerli olanlar olay katmanına, bozuklar süzülür
    const once = await durumAl();
    tw.sohbet("merhaba twitch", { ad: "Izleyici1", roller: ["moderator"] });
    tw.sohbet("!foto", { ad: "Izleyici2" });
    tw.sohbet("x".repeat(600), { ad: "Uzun" });
    tw.sohbet(String.fromCharCode(0x202e, 0x200b), { ad: "Gorunmez" });
    tw.sohbet("selam", { ad: String.fromCharCode(0x200b, 7) });
    tw.baskin("Baskinci", 42);
    tw.odul("Odulcu", "Su iç", "");
    await uyu(2500);
    const sonra = await durumAl();
    const fark = (k, t) => (sonra.sayac[k][t] || 0) - (once.sayac[k][t] || 0);
    d.kontrol("Sohbet olay katmanından 'sohbet' olarak çıktı; '!foto' komut türedi; baskın ve ödül geldi",
      fark("alinan", "sohbet") === 2 && fark("alinan", "komut") === 1 && fark("alinan", "baskin") === 1 && fark("alinan", "odul") === 1, JSON.stringify(sonra.sayac.alinan));
    d.kontrol("Aşırı uzun, sadece görünmez karakterli ve görünmez adlı mesaj atıldı", fark("reddedilen", "uzun") === 1 && fark("reddedilen", "bozuk") === 2, JSON.stringify(sonra.sayac.reddedilen));
    // Yalıtım: Twitch parçası bozuk cevapla düşer; deneme parçası olay vermeye ve program çalışmaya devam eder
    pBas = pc.gelen.length;
    tw.ham("{bozuk json");
    const dustu = await bekleTw(pc, (b) => b.durum === "hata", 5000, pBas);
    const dn0 = (await istek(pc, { tip: "baglantiIste" }, "baglantilar")).liste.find((b) => b.id === "deneme");
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    await uyu(2000);
    const dn1 = (await istek(pc, { tip: "baglantiIste" }, "baglantilar")).liste.find((b) => b.id === "deneme");
    d.kontrol("Twitch bilerek bozuldu ('hata'); deneme parçası bağlandı ve olay vermeye devam etti", !!dustu && dn1.durum === "bagli" && dn1.sayac.alinan.sohbet > dn0.sayac.alinan.sohbet && !sunucuKapandi);
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
    const geri = await bekleTw(pc, (b) => b.durum === "bagli", 15000, pBas);
    d.kontrol("Twitch parçası kendiliğinden yeniden bağlandı", !!geri);
    // Jetonun süresi dolunca: abonelikte 401 → yenileme → yeniden bağlı
    pBas = pc.gelen.length;
    const yenilemeOnce = tw.istekler.filter((x) => x.govde.grant_type === "refresh_token").length;
    tw.jetonlariBitir(); tw.kopar();
    const koptu = await bekleTw(pc, (b) => b.durum === "hata", 5000, pBas);
    const yenilendi = koptu ? await bekleTw(pc, (b) => b.durum === "bagli", 15000, pc.gelen.length) : null;
    d.kontrol("Jetonun süresi dolunca kendiliğinden yenilendi ve yeniden bağlandı", !!yenilendi && tw.istekler.filter((x) => x.govde.grant_type === "refresh_token").length >= yenilemeOnce + 1);
    // Jeton hiçbir yere sızmadı: telefon, bilgisayar ekranı, sunucu çıktısı (kayıt), veri klasörü (yedek dahil)
    const veriYazi = (() => { let t = ""; try { for (const f of fs.readdirSync(VERI, { recursive: true })) { try { const p = path.join(VERI, String(f)); if (fs.statSync(p).isFile()) t += fs.readFileSync(p, "latin1"); } catch { /* kilitli */ } } } catch { /* yok */ } return t; })();
    const sizan = tw.verilen.filter((j) => JSON.stringify(s.gelen).includes(j) || JSON.stringify(pc.gelen).includes(j) || sunucuCikti.join("").includes(j) || veriYazi.includes(j));
    d.kontrol("Jeton telefona, bilgisayar ekranına, kayda ve veri klasörüne (yedek dahil) gitmedi", tw.verilen.length >= 4 && !sizan.length, sizan.length + " sızıntı");
    // Çıkış: telefondan olmaz; bilgisayardan jetonu siler, Twitch'te geçersiz kılar
    pBas = pc.gelen.length; sBas = s.gelen.length;
    const cikis = await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
    const ciktiS = await bekleTw(s, (b) => b.giris.durum === "yok" && b.durum === "kapali" && !b.giris.hesap, 3000, sBas);
    await uyu(800);
    const yenidenAc = await istek(pc, { tip: "baglantiAc", id: "twitch", acik: true }, "baglantiSonuc");
    const acSonra = await bekleTw(pc, (b) => b.acik && b.durum === "hata", 3000, pBas);
    d.kontrol("Bağlantıyı kes: telefonda da 'bağlı değil'; jeton silindi (açınca 'hesaba bağlanılmadı'); Twitch'te geçersiz kılındı",
      !!cikis && cikis.ok && !!ciktiS && !!yenidenAc && !!acSonra && (tw.geriAlinan || 0) >= 1 && tw.acikBaglanti() === 0, `geri alınan ${tw.geriAlinan || 0}, açık ${tw.acikBaglanti()}`);
    await istek(pc, { tip: "baglantiAc", id: "twitch", acik: false }, "baglantiSonuc");
    // Yenileme reddedilirse: "yeniden bağlan", program çalışır
    pBas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    await bekleTw(pc, (b) => b.giris.kod === "SAHTE123", 5000, pBas);
    tw.onayla();
    const bagli2 = await bekleTw(pc, (b) => b.durum === "bagli", 10000, pBas);
    tw.yenilemeReddet = true; tw.jetonlariBitir(); tw.kopar();
    const yb = bagli2 ? await bekleTw(pc, (b) => b.giris.durum === "yenidenBaglan" && b.durum === "hata", 20000, pc.gelen.length) : null;
    const ayakta = await istek(pc, { tip: "baglantiIste" }, "baglantilar");
    d.kontrol("Yenileme reddedilince durum 'yeniden bağlan' (hesap adı kalır); program çalışıyor", !!yb && yb.giris.hesap === "sahtekanal" && !!ayakta && !sunucuKapandi);
    tw.yenilemeReddet = false;
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
  }
  for (const c of [pc, s]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}

export async function bolum33() {
// ---------- 33. Sohbet akışı (iş kartı PB, 2. parça; sahte Twitch) ----------
// Sahte Twitch'in sohbeti, baskını ve ödülü bilgisayara ve şifreli Normal telefona aynı anda gider; Kilitli cihaza, şifresiz bağlantıya
// ve "Bu cihaz ne göstersin"de Sohbet'i kapalı cihaza gitmez. Metin olduğu gibi yazı (HTML etiketi dokunulmadan, yön çeviren karakter
// süzülmüş) ve sadece bilinen alanlarla gider. Bellekte en çok 100 satır; yeni bağlanan cihaz onları alır. Yoğun sohbette gönderim
// toplanır (az sayıda mesaj, her birinde en çok 100 satır). Mesajlar kayda ve veri klasörüne (yedek dahil) yazılmaz. Sohbete yazma yolu yok.
if (calis(33)) {
  const d = deneme(33, "Sohbet akışı: kim alır, metin olduğu gibi yazı, sınır, toplama, diske yazılmaz");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const n = await girisYap("sohbetNormal"), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
  d.kontrol("Bilgisayar, Normal (şifreli), Kilitli ve şifresiz Sahip girdi", !!pcHazir && !!n && !!kl && !!sz);
  const sohbetler = (c, bas) => c.gelen.slice(bas).filter((m) => m.tip === "sohbet");
  const satirlar = (c, bas) => sohbetler(c, bas).flatMap((m) => m.yeni || []);
  const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;
  if (tw && pcHazir && n && kl && sz) {
    let pBas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
    tw.onayla();
    const bagli = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli"; }, 10000, pBas);
    const nOlay = (n.gelen.filter((m) => m.tip === "baglantilar").pop() || { liste: [] }).liste.find((b) => b.id === "twitch");
    d.kontrol("Twitch bağlandı; parça 'sohbet' verdiğini bildiriyor (ekran buna bakar)", !!bagli && !!nOlay && (nOlay.olaylar || []).includes("sohbet"), JSON.stringify(nOlay && nOlay.olaylar));
    // 1) Kimler alır; metin olduğu gibi yazı
    const IZ = "IZ" + crypto.randomBytes(5).toString("hex");
    const HTML = `<img src=x onerror=alert(1)><b>${IZ}</b>`, YON = String.fromCharCode(0x202e);
    let b = [pc, n, kl, sz].map((c) => c.gelen.length);
    tw.sohbet(HTML, { ad: "<script>x</script>", roller: ["moderator", "subscriber"] });
    tw.sohbet("ters" + YON + "yazi " + IZ, { ad: "Izleyici" + YON + "2" });
    tw.baskin("Baskinci", 42);
    tw.odul("Odulcu", "Su iç", "bir türkü " + IZ);
    await uyu(1500);
    const [pS, nS, klS, szS] = [pc, n, kl, sz].map((c, i) => satirlar(c, b[i]));
    const ayni = JSON.stringify(pS) === JSON.stringify(nS);
    d.kontrol("Bilgisayar ve şifreli Normal telefon aynı 4 satırı aldı (sohbet, sohbet, baskın, ödül)", pS.length === 4 && ayni && pS.map((x) => x.tur).join(",") === "sohbet,sohbet,baskin,odul", pS.map((x) => x.tur).join(","));
    d.kontrol("Kilitli cihaza ve şifresiz bağlantıya hiçbir sohbet satırı gitmedi", !klS.length && !szS.length && !sohbetler(kl, b[2]).length && !sohbetler(sz, b[3]).length, `${klS.length}/${szS.length}`);
    const [s1, s2, s3, s4] = pS;
    d.kontrol("HTML'li mesaj ve ad değiştirilmeden yazı olarak gitti (ekran textContent ile basar); roller ortak adla",
      !!s1 && s1.metin === HTML && s1.kullanici === "<script>x</script>" && JSON.stringify(s1.roller) === '["moderator","abone"]' && s1.kaynak === "twitch" && s1.platform === "twitch");
    d.kontrol("Yön çeviren karakter hem metinden hem addan süzüldü", !!s2 && !s2.metin.includes(YON) && !s2.kullanici.includes(YON) && s2.metin.startsWith("ters"));
    d.kontrol("Baskın (izleyici sayısı) ve ödül (adı, yazılan) satırı", !!s3 && s3.adet === 42 && s3.kullanici === "Baskinci" && !!s4 && s4.baslik === "Su iç" && s4.metin === "bir türkü " + IZ);
    // rozetler (PB S4, cdc5871): öğe sadece { ad: yazı, resim: "/resim/<22 harflik anahtar>" }; platformun adresi, kimlik, jeton yok
    const IZINLI = new Set(["no", "tur", "kaynak", "platform", "kullanici", "metin", "baslik", "adet", "zaman", "roller", "bildir", "rozetler"]);
    const rozetTemiz = (x) => x.rozetler === undefined || (Array.isArray(x.rozetler) && x.rozetler.length > 0 && x.rozetler.every((r) => !!r && typeof r === "object" &&
      Object.keys(r).every((k) => k === "ad" || k === "resim") && typeof r.ad === "string" && /^\/resim\/[A-Za-z0-9_-]{22}$/.test(r.resim)));
    d.kontrol("Satırda sadece bilinen alanlar var (kimlik, jeton yok); rozet öğesinde sadece ad ve /resim/<anahtar>",
      pS.every((x) => Object.keys(x).every((k) => IZINLI.has(k)) && rozetTemiz(x)), pS.map((x) => Object.keys(x).join("+")).join(" | ") + " · " + JSON.stringify(pS.map((x) => x.rozetler).filter(Boolean)).slice(0, 200));
    const klH = await istek(kl, { tip: "sohbetIste" }, "sohbet"), szH = await istek(sz, { tip: "sohbetIste" }, "sohbet");
    d.kontrol("Kilitli ve şifresiz bağlantı geçmişi isteyince boş liste aldı", !!klH && Array.isArray(klH.hepsi) && !klH.hepsi.length && !!szH && !szH.hepsi.length);
    // 2) "Bu cihaz ne göstersin": Sohbet kapalıysa gitmez; açılınca geçmiş gelir
    const V1 = kopya(await sunucuV());
    if (!V1.cihazlar.some((c) => c.id === "cSohbetN")) { V1.cihazlar.push({ id: "cSohbetN", ad: "Deneme Sohbet Normal", tur: "telefon" }); await ayarKaydet(pc, V1); }
    const g1 = await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "secili", bolumler: ["mikser", "sohbet"] }, "cihazRolSonuc", 2000);
    const g2 = await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "secili", bolumler: ["mikser"] }, "cihazRolSonuc", 2000);
    b = [pc.gelen.length, n.gelen.length];
    tw.sohbet("kapali bolum " + IZ, { ad: "Izleyici3" });
    await uyu(1200);
    const nKapali = await istek(n, { tip: "sohbetIste" }, "sohbet");
    d.kontrol("Sohbet seçilebilir bölüm; kapalı cihaza yeni satır gitmedi, geçmiş isteyince boş liste", !!g1 && g1.ok && !!g2 && g2.ok && satirlar(pc, b[0]).length === 1 && !satirlar(n, b[1]).length && !!nKapali && !nKapali.hepsi.length,
      `${g1 && g1.ok}/${g2 && g2.ok}, pc ${satirlar(pc, b[0]).length}, tel ${satirlar(n, b[1]).length}`);
    await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "hepsi" }, "cihazRolSonuc", 2000);
    const nAcik = await istek(n, { tip: "sohbetIste" }, "sohbet");
    d.kontrol("Bölüm yeniden açılınca geçmiş geldi (kapalıykenki satır dahil)", !!nAcik && nAcik.hepsi.length >= 5 && nAcik.hepsi[nAcik.hepsi.length - 1].metin === "kapali bolum " + IZ && nAcik.hepsi.filter((x) => String(x.metin || "").includes(IZ)).length >= 3, nAcik ? String(nAcik.hepsi.length) : "yok");
    // 3) Yoğun sohbet: toplanarak gider; bellekte ve her gönderimde en çok 100 satır; yeni bağlanan cihaz son 100'ü alır
    b = [pc.gelen.length];
    const t0 = Date.now();
    for (let i = 0; i < 400; i++) { tw.sohbet("sel " + i, { ad: "Sel" }); if (i % 10 === 9) await uyu(100); } // ~4 sn'de 400 (saniyede 100)
    await uyu(1000);
    const selMesaj = sohbetler(pc, b[0]), selSatir = satirlar(pc, b[0]);
    const sure = (Date.now() - t0) / 1000;
    d.kontrol("400 mesajlık selde gönderim toplandı (az sayıda mesaj, her biri en çok 100 satır); fazlası kaynakta hız sınırıyla atıldı",
      selMesaj.length >= 1 && selMesaj.length <= Math.ceil(sure * 4) + 1 && selMesaj.every((m) => m.yeni.length <= 100) && selSatir.length > 100 && selSatir.length < 400,
      `${selMesaj.length} mesaj, ${selSatir.length} satır, ${sure.toFixed(1)} sn`);
    const n2 = await girisYap("sohbetNormal");
    const ilk = n2 ? await n2.bekle((m) => m.tip === "sohbet" && Array.isArray(m.hepsi), 3000) : null;
    d.kontrol("Yeni bağlanan cihaz girişte son satırları aldı, en çok 100", !!ilk && ilk.hepsi.length === 100 && ilk.hepsi[99].no === selSatir[selSatir.length - 1].no, ilk ? String(ilk.hepsi.length) : "yok");
    if (n2) n2.kapat();
    // 4) Diske ve kayda yazılmaz
    const veriYazi = (() => { let t = ""; try { for (const f of fs.readdirSync(VERI, { recursive: true })) { try { const p = path.join(VERI, String(f)); if (fs.statSync(p).isFile()) t += fs.readFileSync(p, "utf8"); } catch { /* kilitli */ } } } catch { /* yok */ } return t; })();
    d.kontrol("Sohbet metni kayda (sunucu çıktısı) ve veri klasörüne (yedek dahil) yazılmadı", !veriYazi.includes(IZ) && !sunucuCikti.join("").includes(IZ));
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
  }
  for (const c of [pc, n, kl, sz]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}

export async function bolum34() {
// ---------- 34. İzleyici sayısı (iş kartı PB, 3. parça; sahte Twitch) ----------
// Yayın açıkken sayı bilgisayara ve şifreli Normal telefona aynı anda gider, değişince bir yoklama aralığında güncellenir; yayın
// kapanınca sayı kalkar (sıfır yazılmaz). Kilitli cihaz ve şifresiz bağlantı almaz. İkinci parça (deneme kaynağı) açılınca toplam
// ortak kısımda hesaplanır. Platformun yayın bilgisi isteği bozulunca sadece sayı "bilinmiyor"a düşer; sohbet ve bağlantı sürer.
// Yoklama cihaz sayısından bağımsız ve sabit aralıklı (kopya ortamda 2 sn; gerçekte 60 sn).
if (calis(34)) {
  const d = deneme(34, "İzleyici sayısı: iki cihaza aynı anda, güncellenir, kapanınca kalkar, Kilitli almaz, toplam, yalıtım, seyrek yoklama");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const n = await girisYap("sohbetNormal"), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
  d.kontrol("Bilgisayar, Normal (şifreli), Kilitli ve şifresiz Sahip girdi", !!pcHazir && !!n && !!kl && !!sz);
  const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;
  const izm = (c, bas = 0) => c.gelen.slice(bas).filter((m) => m.tip === "widget" && m.id === "izleyici");
  const son = (c) => { const l = izm(c); return l.length ? l[l.length - 1].veri : undefined; };
  const ozet = (v) => (v === undefined ? "yok" : JSON.stringify(v));
  // Ekran gibi: bakılırken birkaç saniyede bir ister (widgetlar.js / sohbet.js)
  const iste = setInterval(() => { for (const c of [pc, n, kl, sz]) if (c) c.gonder({ tip: "widgetIste", ids: ["izleyici"] }); }, 1500);
  async function bekleVeri(c, kosul, ms) { const s0 = Date.now(); while (Date.now() - s0 < ms) { if (kosul(son(c))) return Date.now(); await uyu(100); } return 0; }
  const twDurum = (v) => (v && v.liste || []).find((x) => x.kaynak === "twitch");
  if (tw && pcHazir && n && kl && sz) {
    const pBas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
    tw.onayla();
    const bagli = await pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli"; }, 10000, pBas);
    d.kontrol("Twitch bağlandı; parça izleyici sayısı verdiğini bildiriyor", !!bagli && twOf(bagli).izleyici === true);
    // 1) Yayın kapalı: sayı yok, sıfır yok
    const kapali = (v) => !!twDurum(v) && twDurum(v).durum === "kapali";
    const k1 = await bekleVeri(pc, kapali, 6000), k2 = await bekleVeri(n, kapali, 3000);
    d.kontrol("Yayın kapalıyken: 'kapali', sayı ve toplam yok (iki cihazda)", !!k1 && !!k2 && son(pc).toplam === undefined && twDurum(son(pc)).sayi === undefined, ozet(son(pc)));
    // 2) Yayın açık, N = 123: iki cihazda aynı anda
    tw.yayin = { izleyici: 123 };
    const t0 = Date.now(), canli = (x) => (v) => !!v && v.toplam === x && !!twDurum(v) && twDurum(v).sayi === x;
    const a1 = await bekleVeri(pc, canli(123), 6000), a2 = await bekleVeri(n, canli(123), 6000);
    d.kontrol("Yayın açılınca 123 bilgisayarda ve telefonda, aynı anda (≤1 sn fark), en geç bir yoklama aralığında (2 sn + tık)", !!a1 && !!a2 && Math.abs(a1 - a2) <= 1000 && a1 - t0 <= 4000,
      `pc ${a1 ? a1 - t0 : "-"} ms, tel ${a2 ? a2 - t0 : "-"} ms`);
    tw.yayin = { izleyici: 150 };
    const t1 = Date.now(), b1 = await bekleVeri(pc, canli(150), 6000), b2 = await bekleVeri(n, canli(150), 6000);
    d.kontrol("Sayı değişince (150) iki cihazda güncellendi", !!b1 && !!b2 && b1 - t1 <= 4000, `pc ${b1 ? b1 - t1 : "-"} ms, tel ${b2 ? b2 - t1 : "-"} ms`);
    d.kontrol("Kilitli cihaza ve şifresiz bağlantıya izleyici verisi hiç gitmedi", !izm(kl).length && !izm(sz).length, `${izm(kl).length}/${izm(sz).length}`);
    // "Bu cihaz ne göstersin"de Sohbet kapalı cihaz almaz (Sohbet'in alıcı kuralı)
    const V1 = kopya(await sunucuV());
    if (!V1.cihazlar.some((c) => c.id === "cSohbetN")) { V1.cihazlar.push({ id: "cSohbetN", ad: "Deneme Sohbet Normal", tur: "telefon" }); await ayarKaydet(pc, V1); }
    const g1 = await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "secili", bolumler: ["mikser"] }, "cihazRolSonuc", 2000);
    const nb = n.gelen.length;
    tw.yayin = { izleyici: 151 };
    const pk = await bekleVeri(pc, canli(151), 6000);
    await uyu(800);
    d.kontrol("Sohbet bölümü kapalı telefona yeni sayı gitmedi (bilgisayara gitti)", !!g1 && g1.ok && !!pk && !izm(n, nb).length, `${izm(n, nb).length}`);
    await istek(pc, { tip: "cihazGoster", id: "cSohbetN", goster: "hepsi" }, "cihazRolSonuc", 2000);
    tw.yayin = { izleyici: 150 };
    await bekleVeri(n, canli(150), 6000);
    const IZINLI = new Set(["liste", "toplam"]), IZINLI2 = new Set(["kaynak", "durum", "sayi"]);
    d.kontrol("Veride sadece bilinen alanlar (jeton, kimlik, kanal bilgisi yok)", Object.keys(son(n)).every((k) => IZINLI.has(k)) && son(n).liste.every((x) => Object.keys(x).every((k) => IZINLI2.has(k))), ozet(son(n)));
    // 3) Seyrek ve sabit yoklama: iki cihaz sık istese de yayın bilgisi isteği aralıkta bir
    const sb = tw.istekler.filter((x) => x.yol === "/helix/streams").length;
    await uyu(6000);
    const sayi6 = tw.istekler.filter((x) => x.yol === "/helix/streams").length - sb;
    d.kontrol("6 sn'de yayın bilgisi isteği en çok 4 (cihazlar 1,5 sn'de bir istese de; aralık sabit)", sayi6 >= 2 && sayi6 <= 4, String(sayi6));
    // 4) Toplam: ikinci parça (deneme kaynağı, sabit 7)
    const dAc = await istek(pc, { tip: "baglantiAc", id: "deneme", acik: true }, "baglantiSonuc");
    const top = (v) => !!v && v.toplam === 157 && v.liste.some((x) => x.kaynak === "deneme" && x.sayi === 7);
    const c1 = await bekleVeri(pc, top, 4000), c2 = await bekleVeri(n, top, 4000);
    d.kontrol("İkinci parça açılınca toplam 150 + 7 = 157, platform platform liste (iki cihazda)", !!dAc && dAc.ok && !!c1 && !!c2, ozet(son(n)));
    await istek(pc, { tip: "baglantiAc", id: "deneme", acik: false }, "baglantiSonuc");
    const c3 = await bekleVeri(n, (v) => !!v && v.toplam === 150 && v.liste.length === 1, 4000);
    d.kontrol("Parça kapanınca listeden kalktı, toplam yeniden 150", !!c3, ozet(son(n)));
    // 5) Yalıtım: yayın bilgisi isteği bozulunca sadece sayı "bilinmiyor"; sohbet ve bağlantı sürer
    tw.yayinHatasi = 500;
    const h1 = await bekleVeri(n, (v) => !!twDurum(v) && twDurum(v).durum === "bilinmiyor" && v.toplam === undefined, 6000);
    const sBas = n.gelen.length;
    tw.sohbet("izleyici yalitim");
    const sh = await n.bekle((m) => m.tip === "sohbet" && (m.yeni || []).some((x) => x.metin === "izleyici yalitim"), 3000, sBas);
    const durumSon = twOf([...pc.gelen].reverse().find((m) => twOf(m)));
    d.kontrol("İstek bozulunca sayı 'bilinmiyor' (sıfır değil); sohbet geldi, Twitch hâlâ bağlı", !!h1 && !!sh && !!durumSon && durumSon.durum === "bagli", ozet(son(n)));
    tw.yayinHatasi = 0;
    tw.ham("{bozuk json"); // parça hataya düşer → sayı hemen kalkar (eski sayı ekranda kalmaz)
    const h2 = await bekleVeri(n, (v) => v === null || !twDurum(v), 4000);
    d.kontrol("Parça hataya düşünce sayısı kalktı", !!h2, ozet(son(n)));
    const h3 = await bekleVeri(n, canli(150), 15000);
    d.kontrol("Parça kendiliğinden yeniden bağlanınca sayı geri geldi", !!h3, ozet(son(n)));
    // 6) Yayın kapanınca sayı kalkar
    tw.yayin = null;
    const kp = await bekleVeri(pc, kapali, 6000), kn = await bekleVeri(n, kapali, 6000);
    d.kontrol("Yayın kapanınca iki cihazda sayı ve toplam kalktı ('kapali')", !!kp && !!kn && son(n).toplam === undefined, ozet(son(n)));
    // 7) Çıkış: izleyici veren parça kalmadı
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
    const ck = await bekleVeri(n, (v) => v === null, 4000);
    d.kontrol("Bağlantı kesilince veri boş (widget ve satır gizlenir)", !!ck, ozet(son(n)));
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  clearInterval(iste);
  for (const c of [pc, n, kl, sz]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}

export async function bolum35() {
// ---------- 35. Platform olayları: takip, abone, hediye abone, bit (iş kartı PB, 4a; sahte Twitch) ----------
// Eski girişte (yeni izinler yok) parça bağlı kalır, sohbet gelir, iki cihazda "izin eksik"; izni olmayan olaya abone olunmaz.
// Yeniden bağlanınca bütün olaylar gelir: bilgisayara ve şifreli Normal telefona aynı satırlar, "bildir" işaretiyle; Kilitli ve
// şifresiz almaz. Alanlar sınırdan geçer (uzun/ters/eksi reddedilir, görünmez karakter süzülür), aynı kimlikli olay bir kez sayılır.
// Bildirim anahtarı: Normal telefon değiştiremez, Sahip değiştirir, herkese aynı anda gider, dosyaya yazılır, kapalı tür "bildir"siz.
// Olay yağmuru: 50 hediye abone tek satır (Twitch'in tek tek gönderdiği hediye aboneleri ayrıca satır olmaz); 50 takip az mesajla gider.
if (calis(35)) {
  const d = deneme(35, "Platform olayları (4a): eski girişte izin eksik, türler iki cihaza, sınırlar, tekrar, bildirim anahtarı ve yetkisi, yağmur");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let tw = null;
  try { tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte Twitch açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
  d.kontrol("Bilgisayar, Normal, Sahip (şifreli), Kilitli ve şifresiz Sahip girdi", !!pcHazir && !!n && !!sh && !!kl && !!sz);
  const twOf = (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === "twitch")) || null;
  const satirlar = (c, bas) => c.gelen.slice(bas).filter((m) => m.tip === "sohbet").flatMap((m) => m.yeni || []);
  const OLAYLAR = ["takip", "abone", "hediyeAbone", "bagis"];
  const olaySatir = (c, bas) => satirlar(c, bas).filter((x) => OLAYLAR.includes(x.tur));
  async function bekleSatir(c, bas, kosul, ms) { const s0 = Date.now(); while (Date.now() - s0 < ms) { if (kosul(olaySatir(c, bas))) return Date.now(); await uyu(50); } return 0; }
  async function girisYapTw() {
    const pBas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.kod === "SAHTE123"; }, 5000, pBas);
    tw.onayla();
    return pc.bekle((m) => { const b = twOf(m); return !!b && b.durum === "bagli" && b.giris.durum === "bagli" && !b.giris.kod; }, 10000, pBas);
  }
  if (tw && pcHazir && n && sh && kl && sz) {
    // 0) Eski giriş: sadece 1. parçanın izinleri
    tw.izinleriKisitla(["user:read:chat", "channel:read:redemptions"]);
    const nb0 = n.gelen.length;
    const eski = await girisYapTw();
    const nEksik = await n.bekle((m) => { const b = twOf(m); return !!b && b.giris.izinEksik === true; }, 5000, nb0);
    const pEksik = await pc.bekle((m) => { const b = twOf(m); return !!b && b.giris.izinEksik === true && b.durum === "bagli"; }, 5000);
    const turler0 = tw.abonelikler.map((a) => a.type).sort().join(",");
    const ret403 = tw.istekler.filter((x) => x.yol === "/helix/eventsub/subscriptions").length;
    let b0 = n.gelen.length;
    tw.sohbet("eski giris sohbet");
    const sh0 = await n.bekle((m) => m.tip === "sohbet" && (m.yeni || []).some((x) => x.metin === "eski giris sohbet"), 3000, b0);
    d.kontrol("Eski girişte: bağlı, sohbet geliyor, iki cihazda 'izin eksik'; izni olmayan olaya abone olunmadı (403 yok)",
      !!eski && !!nEksik && !!pEksik && !!sh0 && turler0 === "channel.channel_points_custom_reward_redemption.add,channel.chat.message,channel.raid" && ret403 === 3, turler0 + " / " + ret403);
    // 1) Yeniden bağlan: bütün izinler, "izin eksik" kalkar
    tw.izinleriKisitla(null);
    const nb1 = n.gelen.length;
    const yeni = await girisYapTw();
    const nTamam = await n.bekle((m) => { const b = twOf(m); return !!b && b.giris.izinEksik === false && b.giris.durum === "bagli"; }, 5000, nb1);
    await uyu(1500); // abonelikler
    const fol = tw.abonelikler.find((a) => a.type === "channel.follow");
    d.kontrol("Yeniden bağlanınca 'izin eksik' kalktı; takip v2 (yayıncı kendi moderatörü), abone, hediye, yeniden abone, bit abone olundu",
      !!yeni && !!nTamam && !!fol && fol.version === "2" && fol.condition.moderator_user_id === "1001" && ["channel.subscribe", "channel.subscription.gift", "channel.subscription.message", "channel.cheer"].every((t) => tw.abonelikler.some((a) => a.type === t)),
      tw.abonelikler.map((a) => a.type + "@" + a.version).join(","));
    // 2) Her tür: iki cihaza aynı satırlar, bildir işaretli; Kilitli ve şifresiz almaz
    const YON = String.fromCharCode(0x202e);
    const bas = [pc, n, kl, sz].map((c) => c.gelen.length);
    const t0 = Date.now();
    tw.takip("Takipci"); tw.abone("YeniAbone"); tw.abone("EskiAbone", { ay: 7, mesaj: "yedi" + YON + " ay <b>x</b>" }); tw.abone("HediyeAlan", { hediye: true });
    tw.hediyeAbone("Comert", 5); tw.hediyeAbone(null, 3); tw.bit("Bitci", 100, "Cheer100 selam"); tw.bit(null, 50);
    const tp = await bekleSatir(pc, bas[0], (l) => l.length >= 7, 4000), tn = await bekleSatir(n, bas[1], (l) => l.length >= 7, 4000);
    await uyu(600);
    const [pS, nS, klS, szS] = [pc, n, kl, sz].map((c, i) => olaySatir(c, bas[i]));
    const ozetle = (l) => l.map((x) => [x.tur, x.kullanici || (x.anonim ? "anonim" : "?"), x.adet || "", x.tutar || "", x.birim || "", x.metin || ""].join("|")).join(" ; ");
    const BEKLENEN = "takip|Takipci|||| ; abone|YeniAbone|||| ; abone|EskiAbone|7|||yedi ay <b>x</b> ; hediyeAbone|Comert|5||| ; hediyeAbone|anonim|3||| ; bagis|Bitci||100|bits|Cheer100 selam ; bagis|anonim||50|bits|";
    d.kontrol("7 olay satırı (hediye edilen tek tek abonelik satır olmadı), alanlar doğru, ters yön karakteri süzüldü, HTML yazı olarak",
      ozetle(pS) === BEKLENEN, ozetle(pS));
    d.kontrol("Bilgisayar ve şifreli Normal telefon aynı satırları aynı anda aldı (≤1 sn), hepsi 'bildir' işaretli",
      JSON.stringify(pS) === JSON.stringify(nS) && !!tp && !!tn && Math.abs(tp - tn) <= 1000 && pS.every((x) => x.bildir === true), `pc ${tp - t0} ms, tel ${tn - t0} ms`);
    d.kontrol("Kilitli cihaza ve şifresiz bağlantıya olay satırı gitmedi", !klS.length && !szS.length, `${klS.length}/${szS.length}`);
    const IZINLI = new Set(["no", "tur", "kaynak", "platform", "kullanici", "anonim", "metin", "baslik", "adet", "tutar", "birim", "zaman", "roller", "bildir"]);
    d.kontrol("Satırda sadece bilinen alanlar (kimlik, kullanıcı numarası, kanal bilgisi yok)", pS.every((x) => Object.keys(x).every((k) => IZINLI.has(k))), JSON.stringify(pS[0]));
    // 3) Tekrar ve sınırlar
    let b1 = pc.gelen.length;
    tw.takip("Tekrar", { kimlik: "ayni-olay-1" }); tw.takip("Tekrar", { kimlik: "ayni-olay-1" });
    tw.abone("Uzun", { ay: 2, mesaj: "x".repeat(600) }); tw.takip("a".repeat(80)); tw.bit("Eksi", -5); tw.hediyeAbone("Sifir", 0);
    await uyu(1200);
    const l1 = olaySatir(pc, b1);
    d.kontrol("Aynı kimlikli olay bir kez; 600 harflik abone mesajı, 80 harflik ad ve eksi bit reddedildi; adetsiz hediye 1 sayıldı",
      ozetle(l1) === "takip|Tekrar|||| ; hediyeAbone|Sifir|1|||", ozetle(l1));
    // 4) Bildirim anahtarı: yetki, herkese aynı anda, dosya, kapalı tür bildir'siz
    const rN = await istek(n, { tip: "olayBildirimAyar", ayar: { takip: false } }, "olayBildirimSonuc");
    const rB1 = await istek(sh, { tip: "olayBildirimAyar", ayar: { takip: "hayir" } }, "olayBildirimSonuc");
    const rB2 = await istek(sh, { tip: "olayBildirimAyar", ayar: { bilinmeyen: true } }, "olayBildirimSonuc");
    d.kontrol("Normal telefon anahtarı değiştiremedi; bozuk değer ve bilinmeyen tür reddedildi", !!rN && !rN.ok && !!rB1 && !rB1.ok && !!rB2 && !rB2.ok);
    const pb = pc.gelen.length, nb = n.gelen.length;
    const rS = await istek(sh, { tip: "olayBildirimAyar", ayar: { takip: false } }, "olayBildirimSonuc");
    const kapaliMi = (m) => m.tip === "olayBildirim" && m.ayar && m.ayar.takip === false && m.ayar.abone === true;
    const gP = await pc.bekle(kapaliMi, 2000, pb), gN = await n.bekle(kapaliMi, 2000, nb);
    let dosya = null; try { dosya = JSON.parse(fs.readFileSync(path.join(VERI, "olay-bildirim.json"), "utf8")); } catch { dosya = null; }
    d.kontrol("Sahip telefon 'Takip' bildirimini kapattı: bilgisayar ve telefon aynı ayarı aldı, veri/olay-bildirim.json'a yazıldı (Normal yazamaz bilgisi gitti)",
      !!rS && rS.ok && !!gP && !!gN && gP.yazabilir === true && gN.yazabilir === false && !!dosya && dosya.takip === false, (rS && !rS.ok ? "red: " + rS.hata + " · " : "") + JSON.stringify(dosya));
    b1 = n.gelen.length;
    tw.takip("KapaliTur"); tw.abone("AcikTur");
    await bekleSatir(n, b1, (l) => l.length >= 2, 3000);
    const l2 = olaySatir(n, b1);
    d.kontrol("Kapalı tür akışa yine düştü ama 'bildir'siz; açık tür 'bildir'li", l2.length === 2 && !l2[0].bildir && l2[1].bildir === true, JSON.stringify(l2.map((x) => [x.tur, !!x.bildir])));
    await istek(sh, { tip: "olayBildirimAyar", ayar: { takip: true } }, "olayBildirimSonuc");
    // 5) Yağmur: Twitch 50 hediyeyi bir toplu olay + 50 tekil abonelik olarak yollar; 50 ayrı takip art arda
    b1 = n.gelen.length;
    tw.hediyeAbone("Yagmur", 50); for (let i = 0; i < 50; i++) tw.abone("Hediye" + i, { hediye: true });
    await uyu(1200);
    const l3 = olaySatir(n, b1);
    d.kontrol("50 hediye abone tek satır (adet 50)", l3.length === 1 && l3[0].tur === "hediyeAbone" && l3[0].adet === 50, ozetle(l3));
    b1 = n.gelen.length;
    const ty = Date.now();
    for (let i = 0; i < 50; i++) tw.takip("Takip" + i);
    const ty2 = await bekleSatir(n, b1, (l) => l.length >= 50, 6000);
    const mesajSayisi = n.gelen.slice(b1).filter((m) => m.tip === "sohbet").length;
    d.kontrol("50 takip art arda: hepsi geldi, toplanarak en çok 6 mesajla, 3 sn içinde", !!ty2 && mesajSayisi <= 6 && ty2 - ty <= 3000, `${olaySatir(n, b1).length} satır, ${mesajSayisi} mesaj, ${ty2 ? ty2 - ty : "-"} ms`);
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, n, sh, kl, sz]) if (c) c.kapat();
  if (tw) await tw.kapat();
}
}

export async function bolum36() {
// ---------- 36. Platform hesabı: YouTube (iş kartı PB, 6. parça; sahte YouTube + sahte Twitch) ----------
// Google'a kodla giriş sadece bilgisayardan; kod telefona, jeton hiçbir yere gitmez; istenen izin sadece youtube.readonly. Yayın yokken
// parça boşta bekler (sohbet isteği yok, seyrek yayın araması; sayılır). Yayın açılınca sohbet Twitch'inkiyle aynı akışta "youtube"
// platformuyla, Süper Sohbet / Süper Çıkartma bağış, üyelik ve üyelik dönümü abone, üyelik hediyesi tek hediyeAbone satırı (tek tek
// alınanlar satır olmaz); izleyici sayısı Twitch'le yan yana + toplam; başka kanalın yayını alınmaz. Yalıtım iki yönde: YouTube bozulunca
// Twitch, Twitch bozulunca YouTube olay vermeye devam eder. Kota bitince "bugünlük kota doldu", sıfırlanana kadar istek yok, Twitch
// etkilenmez. Jeton süresi dolunca yenilenir; yenileme reddedilince "yeniden bağlan". Çıkış jetonu siler ve Google'da geri alır.
if (calis(36)) {
  const d = deneme(36, "YouTube: kodla giriş sadece bilgisayardan, jeton sızmaz, boşta kota harcamaz, sohbet ve olaylar, izleyici, yalıtım, kota");
  const { sahteYoutubeAc, SAHTE_KANAL } = await import("./sahte-youtube.mjs");
  const { sahteTwitchAc } = await import("./sahte-twitch.mjs");
  let yt = null, tw = null;
  try { yt = await sahteYoutubeAc(YOUTUBE_PORT); tw = await sahteTwitchAc(TWITCH_PORT); } catch (h) { d.kontrol("Sahte YouTube ve Twitch açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const s = await girisYap("sahip"), n = await girisYap("sohbetNormal");
  d.kontrol("Bilgisayar, Sahip ve Normal telefon girdi", !!pcHazir && !!s && !!n);
  const of = (id) => (m) => (m && m.tip === "baglantilar" && m.liste.find((b) => b.id === id)) || null;
  const ytOf = of("youtube"), twOf = of("twitch");
  const bekleB = async (f, c, kosul, ms, bas) => f(await c.bekle((m) => { const b = f(m); return !!b && kosul(b); }, ms, bas));
  const durumAl = async () => ytOf(await istek(pc, { tip: "baglantiIste" }, "baglantilar"));
  const satirlar = (c, bas) => c.gelen.slice(bas).filter((m) => m.tip === "sohbet").flatMap((m) => m.yeni || []);
  async function bekleSatir(c, bas, kosul, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (kosul(satirlar(c, bas))) return true; await uyu(100); } return false; }
  const izm = (c) => { const l = c.gelen.filter((m) => m.tip === "widget" && m.id === "izleyici"); return l.length ? l[l.length - 1].veri : undefined; };
  const iste = setInterval(() => { for (const c of [pc, n]) if (c) c.gonder({ tip: "widgetIste", ids: ["izleyici"] }); }, 1000);
  async function bekleIzleyici(c, kosul, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (kosul(izm(c))) return izm(c); await uyu(100); } return null; }
  const platformSayi = (v, k) => ((v && v.liste) || []).find((x) => x.kaynak === k);
  // İstemci dosyası (karar 13.12: kimlik ve sır kodda değil, Google'ın "Download JSON" dosyasından): biçimler ve bozuklar
  {
    const { istemciOku } = await import(pathToFileURL(path.join(KOK, "sunucu", "baglantilar", "youtube.js")).href);
    const kl = fs.mkdtempSync(path.join(os.tmpdir(), "yt-kimlik-"));
    const dene = (ad, icerik) => { const p = path.join(kl, ad); if (icerik !== undefined) fs.writeFileSync(p, icerik); return istemciOku(p); };
    const ornek = (k) => JSON.stringify({ [k]: { client_id: "123-abc.apps.googleusercontent.com", project_id: "p", client_secret: "ornek-sir-1234", auth_uri: "x" } });
    const r1 = dene("a.json", ornek("installed")), r2 = dene("b.json", ornek("web"));
    const kotu = [dene("yok.json"), dene("c.json", "{bozuk"), dene("d.json", JSON.stringify({ installed: { client_id: "123-abc.apps.googleusercontent.com" } })),
      dene("e.json", JSON.stringify({ installed: { client_id: "kotu", client_secret: "ornek-sir-1234" } })), dene("f.json", JSON.stringify({ baska: {} })), dene("g.json", "x".repeat(20000))];
    fs.rmSync(kl, { recursive: true, force: true });
    d.kontrol("İstemci dosyası: 'installed' ve 'web' biçimi okunur; yok / bozuk / sırsız / yanlış kimlik / başka anahtar / çok büyük → hazır değil",
      r1 && r1.kimlik === "123-abc.apps.googleusercontent.com" && r1.sir === "ornek-sir-1234" && r2 && r2.sir === "ornek-sir-1234" && kotu.every((x) => x === null));
  }
  if (yt && tw && pcHazir && s && n) {
    const ilk = await durumAl();
    d.kontrol("YouTube parçası listede: hazır, giriş yok, sohbet + olaylar + izleyici veriyor", !!ilk && ilk.hazir === true && ilk.giris && ilk.giris.durum === "yok" &&
      ilk.izleyici === true && ["sohbet", "abone", "hediyeAbone", "bagis"].every((x) => ilk.olaylar.includes(x)), JSON.stringify(ilk && ilk.olaylar));
    const tr = [];
    for (const tip of ["baglantiGiris", "baglantiGirisVazgec", "baglantiCikis"]) tr.push(await istek(s, { tip, id: "youtube" }, "baglantiSonuc"));
    await uyu(400);
    d.kontrol("Sahip telefondan giriş / vazgeç / çıkış reddedildi, Google'a istek gitmedi", tr.every((x) => x && x.ok === false) && !yt.istekler.length);
    let pBas = pc.gelen.length, sBas = s.gelen.length;
    const g = await istek(pc, { tip: "baglantiGiris", id: "youtube" }, "baglantiSonuc");
    const kodlu = await bekleB(ytOf, pc, (b) => b.giris.kod === "SAHT-EKOD" && /\/device$/.test(b.giris.adres || ""), 5000, pBas);
    const sBek = await bekleB(ytOf, s, (b) => b.giris.durum === "bekliyor", 3000, sBas);
    d.kontrol("Kısa kod ve onay adresi sadece bilgisayarda; telefon 'bekliyor' gördü", !!g && g.ok && !!kodlu && !!sBek && !/SAHT-EKOD|\/device/.test(JSON.stringify(s.gelen.slice(sBas))));
    yt.onayla();
    const bPc = await bekleB(ytOf, pc, (b) => b.giris.durum === "bagli" && b.durum === "bagli", 10000, pBas);
    const bS = await bekleB(ytOf, s, (b) => b.giris.durum === "bagli" && b.durum === "bagli", 10000, sBas);
    d.kontrol("Onaydan sonra 'Bağlı: SahteYayin' bilgisayarda ve telefonda", !!bPc && !!bS && bPc.giris.hesap === SAHTE_KANAL.title && bS.giris.hesap === SAHTE_KANAL.title);
    const izin = (yt.istekler.find((x) => x.yol === "/oauth/device/code") || { govde: {} }).govde.scope;
    d.kontrol("İstenen izin sadece youtube.readonly", izin === "https://www.googleapis.com/auth/youtube.readonly", izin);
    // Boşta: yayın yok, Sohbet'e bakan yok → hiç istek yok
    const a0 = yt.apiIstekleri(), s0 = yt.sohbetIstekleri();
    await uyu(4000);
    const bostaApi = yt.apiIstekleri() - a0;
    d.kontrol("Yayın yokken ve Sohbet kapalıyken boşta: 4 sn'de YouTube isteği 0 (kart YD E4)", yt.sohbetIstekleri() === s0 && bostaApi === 0, `4 sn'de ${bostaApi} API isteği`);
    pc.gonder({ tip: "sohbetIste", acik: true }); // Sohbet'e bakılıyor: yayın araması başlar (yayın yok, OBS kapalı)
    const a1 = yt.apiIstekleri(); await uyu(4000);
    const bakinca = yt.apiIstekleri() - a1;
    d.kontrol("Sohbet açıkken yayın araması seyrek (kopya ortamda 1,5 sn'de bir; gerçekte 2 dk), sohbet isteği 0", bakinca >= 1 && bakinca <= 4 && yt.sohbetIstekleri() === s0, `4 sn'de ${bakinca} API isteği`);
    // Twitch de bağlanır (aynı akış ve yalıtım için)
    pBas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: "twitch" }, "baglantiSonuc");
    await bekleB(twOf, pc, (b) => b.giris.kod === "SAHTE123", 5000, pBas);
    tw.onayla();
    const twBagli = await bekleB(twOf, pc, (b) => b.durum === "bagli", 10000, pBas);
    d.kontrol("Twitch de bağlandı", !!twBagli);
    // Yayın açılır: izleyici yan yana + toplam
    yt.yayinAc({ izleyici: 77 }); tw.yayin = { izleyici: 23 };
    const iv = await bekleIzleyici(n, (v) => platformSayi(v, "youtube")?.sayi === 77 && platformSayi(v, "twitch")?.sayi === 23 && v.toplam === 100, 8000);
    d.kontrol("İzleyici: YouTube 77 ve Twitch 23 yan yana, toplam 100 (telefonda)", !!iv, JSON.stringify(izm(n)));
    yt.yayin.izleyici = null;
    const gizli = await bekleIzleyici(pc, (v) => platformSayi(v, "youtube")?.durum === "bilinmiyor", 5000);
    d.kontrol("Sayısı gizli yayında 'bilinmiyor' (sıfır değil)", !!gizli);
    yt.yayin.izleyici = 80;
    // Sohbet ve olaylar
    let b1 = n.gelen.length, p1 = pc.gelen.length;
    const once = await durumAl();
    yt.sohbet("merhaba youtube", { ad: "YtIzleyici", moderator: true });
    tw.sohbet("merhaba twitch", { ad: "TwIzleyici" });
    yt.sohbet("<img src=x onerror=alert(1)>", { ad: "<b>Kotu</b>" });
    yt.sohbet("x".repeat(600), { ad: "Uzun" });
    yt.sohbet("!foto", { ad: "Komutcu" });
    yt.superSohbet("Bagisci", 5000000, "USD", "harika yayın");
    yt.superCikartma("Cikartmaci", 2000000, "TRY", "kalp");
    yt.uyelik("YeniUye");
    yt.uyelikDonumu("EskiUye", 6, "6 ay oldu");
    yt.uyelikHediye("Comert", 3);
    await bekleSatir(n, b1, (l) => l.filter((x) => x.platform === "youtube").length >= 8, 6000);
    const ln = satirlar(n, b1), lp = satirlar(pc, p1);
    const ytl = ln.filter((x) => x.platform === "youtube");
    const bul = (tur, f = () => true) => ytl.find((x) => x.tur === tur && f(x));
    d.kontrol("YouTube ve Twitch sohbeti aynı akışta, kendi platformuyla", !!bul("sohbet", (x) => x.metin === "merhaba youtube" && x.kullanici === "YtIzleyici") &&
      ln.some((x) => x.platform === "twitch" && x.metin === "merhaba twitch"), JSON.stringify(ln.map((x) => x.platform + ":" + x.tur)));
    d.kontrol("HTML'li mesaj ve ad değişmeden yazı olarak; 600 karakterlik mesaj atıldı", !!bul("sohbet", (x) => x.metin === "<img src=x onerror=alert(1)>" && x.kullanici === "<b>Kotu</b>") &&
      !ytl.some((x) => (x.metin || "").length > 500));
    d.kontrol("Süper Sohbet: bağış 5 USD + yorum; Süper Çıkartma: bağış 2 TRY", !!bul("bagis", (x) => x.tutar === 5 && x.birim === "USD" && x.metin === "harika yayın") &&
      !!bul("bagis", (x) => x.tutar === 2 && x.birim === "TRY"));
    d.kontrol("Yeni üyelik ve 6. ay dönümü abone; 3 üyelik hediyesi tek satır (alınanlar ayrıca satır olmadı)", !!bul("abone", (x) => x.kullanici === "YeniUye" && !x.adet) &&
      !!bul("abone", (x) => x.kullanici === "EskiUye" && x.adet === 6 && x.metin === "6 ay oldu") && ytl.filter((x) => x.tur === "hediyeAbone").length === 1 &&
      bul("hediyeAbone").adet === 3 && !ytl.some((x) => /^Alan\d/.test(x.kullanici || "")));
    d.kontrol("Olay satırları 'bildir'li; bilgisayar ve telefon aynı YouTube satırlarını aldı", ["bagis", "abone", "hediyeAbone"].every((t) => ytl.filter((x) => x.tur === t).every((x) => x.bildir === true)) &&
      JSON.stringify(lp.filter((x) => x.platform === "youtube").map((x) => x.metin + x.tur)) === JSON.stringify(ytl.map((x) => x.metin + x.tur)));
    await uyu(500);
    const sonra = await durumAl();
    const fark = (k, t) => (sonra.sayac[k][t] || 0) - (once.sayac[k][t] || 0);
    d.kontrol("Çekirdek sayaçları: uzun 1 reddedildi, '!foto' komut türedi", fark("reddedilen", "uzun") === 1 && fark("alinan", "komut") === 1, JSON.stringify(sonra.sayac));
    // Aynı mesaj ikinci kez gelirse (yeniden başlamada) tekrar satır olmaz
    b1 = n.gelen.length;
    const tekrar = yt.sohbet("tekrar deneme", { ad: "Tekrarci" }); yt.ham(JSON.parse(JSON.stringify(tekrar)));
    await bekleSatir(n, b1, (l) => l.some((x) => x.metin === "tekrar deneme"), 3000); await uyu(800);
    d.kontrol("Aynı kimlikli mesaj tek satır", satirlar(n, b1).filter((x) => x.metin === "tekrar deneme").length === 1);
    // Yalıtım 1: YouTube bozulur, Twitch çalışır; YouTube kendiliğinden döner
    pBas = pc.gelen.length; b1 = n.gelen.length;
    yt.bozuk = true;
    const ytDustu = await bekleB(ytOf, pc, (b) => b.durum === "hata", 5000, pBas);
    tw.sohbet("youtube bozukken twitch", { ad: "TwIzleyici" });
    const twGeldi = await bekleSatir(n, b1, (l) => l.some((x) => x.metin === "youtube bozukken twitch"), 4000);
    d.kontrol("YouTube bilerek bozuldu ('hata'); Twitch sohbeti gelmeye devam etti", !!ytDustu && twGeldi && !sunucuKapandi);
    yt.bozuk = false;
    const ytDondu = await bekleB(ytOf, pc, (b) => b.durum === "bagli", 20000, pc.gelen.length);
    b1 = n.gelen.length; yt.sohbet("geri döndü", { ad: "YtIzleyici" });
    d.kontrol("YouTube kendiliğinden yeniden bağlandı ve sohbet geldi", !!ytDondu && await bekleSatir(n, b1, (l) => l.some((x) => x.metin === "geri döndü"), 5000));
    // Yalıtım 2: Twitch bozulur, YouTube çalışır
    pBas = pc.gelen.length; b1 = n.gelen.length;
    tw.ham("{bozuk json");
    const twDustu = await bekleB(twOf, pc, (b) => b.durum === "hata", 5000, pBas);
    yt.sohbet("twitch bozukken youtube", { ad: "YtIzleyici" });
    const ytGeldi = await bekleSatir(n, b1, (l) => l.some((x) => x.metin === "twitch bozukken youtube"), 4000);
    d.kontrol("Twitch bilerek bozuldu ('hata'); YouTube sohbeti gelmeye devam etti", !!twDustu && ytGeldi);
    await bekleB(twOf, pc, (b) => b.durum === "bagli", 15000, pc.gelen.length);
    // Kota: "bugünlük kota doldu", bitene kadar istek yok, Twitch etkilenmez
    pBas = pc.gelen.length; b1 = n.gelen.length;
    yt.kota = true;
    const kotaD = await bekleB(ytOf, pc, (b) => b.durum === "hata" && /kota/i.test(b.hata), 5000, pBas);
    const k0 = yt.istekler.length; await uyu(2000); const kotaIstek = yt.istekler.length - k0;
    const izKota = izm(pc);
    tw.sohbet("kota dolunca twitch", { ad: "TwIzleyici" });
    const twKota = await bekleSatir(n, b1, (l) => l.some((x) => x.metin === "kota dolunca twitch"), 4000);
    d.kontrol("Kota dolunca 'Bugünlük kota doldu'; 2 sn'de YouTube'a 0 istek; YouTube sayısı kalktı; Twitch sohbeti geldi", !!kotaD && kotaIstek === 0 && !platformSayi(izKota, "youtube") && twKota,
      `${kotaD && kotaD.hata}; ${kotaIstek} istek`);
    yt.kota = false;
    const kotaSonra = await bekleB(ytOf, pc, (b) => b.durum === "bagli", 25000, pc.gelen.length);
    d.kontrol("Kota sıfırlanınca (kopya ortamda 3 sn) kendiliğinden yeniden bağlandı", !!kotaSonra);
    // Jetonun süresi dolar: yenilenir, sohbet sürer
    const yen0 = yt.istekler.filter((x) => x.govde.grant_type === "refresh_token").length;
    b1 = n.gelen.length;
    yt.jetonlariBitir();
    await uyu(1500);
    yt.sohbet("yenilemeden sonra", { ad: "YtIzleyici" });
    const yenGeldi = await bekleSatir(n, b1, (l) => l.some((x) => x.metin === "yenilemeden sonra"), 6000);
    const yenSir = yt.istekler.filter((x) => x.govde.grant_type === "refresh_token");
    d.kontrol("Jetonun süresi dolunca yenilendi, sohbet sürdü", yenSir.length >= yen0 + 1 && yenGeldi);
    // Yayın kapanır: YouTube sayısı "kapalı", sohbet isteği durur
    yt.yayinKapat();
    const kapali = await bekleIzleyici(pc, (v) => platformSayi(v, "youtube")?.durum === "kapali", 6000);
    await uyu(800); const sk0 = yt.sohbetIstekleri(); await uyu(2500);
    d.kontrol("Yayın kapanınca YouTube 'kapalı' (Twitch sayısı sürer), sohbet isteği durdu", !!kapali && platformSayi(kapali, "twitch")?.durum === "canli" && yt.sohbetIstekleri() === sk0);
    // Jeton sızmadı
    const veriYazi = (() => { let t = ""; try { for (const f of fs.readdirSync(VERI, { recursive: true })) { try { const p = path.join(VERI, String(f)); if (fs.statSync(p).isFile()) t += fs.readFileSync(p, "latin1"); } catch { /* geç */ } } } catch { /* yok */ } return t; })();
    const sizan = yt.verilen.filter((j) => JSON.stringify(s.gelen).includes(j) || JSON.stringify(n.gelen).includes(j) || JSON.stringify(pc.gelen).includes(j) || sunucuCikti.join("").includes(j) || veriYazi.includes(j));
    d.kontrol("Jeton telefona, bilgisayar ekranına, kayda ve veri klasörüne (yedek dahil) gitmedi", yt.verilen.length >= 3 && !sizan.length, sizan.length + " sızıntı");
    // Çıkış: jeton silinir, Google'da geri alınır, telefonda "bağlı değil"
    sBas = s.gelen.length;
    const cikis = await istek(pc, { tip: "baglantiCikis", id: "youtube" }, "baglantiSonuc");
    const ciktiS = await bekleB(ytOf, s, (b) => b.giris.durum === "yok" && b.durum === "kapali" && !b.giris.hesap, 3000, sBas);
    await uyu(800);
    d.kontrol("Bağlantıyı kes: telefonda 'bağlı değil', Google'da jeton geri alındı", !!cikis && cikis.ok && !!ciktiS && yt.geriAlinan >= 1, `geri alınan ${yt.geriAlinan}`);
    // Yenileme reddedilirse "yeniden bağlan", program çalışır
    pBas = pc.gelen.length;
    await istek(pc, { tip: "baglantiGiris", id: "youtube" }, "baglantiSonuc");
    await bekleB(ytOf, pc, (b) => b.giris.kod === "SAHT-EKOD", 5000, pBas);
    yt.onayla();
    const bagli2 = await bekleB(ytOf, pc, (b) => b.durum === "bagli", 10000, pBas);
    yt.yenilemeReddet = true; yt.jetonlariBitir();
    const yb = bagli2 ? await bekleB(ytOf, pc, (b) => b.giris.durum === "yenidenBaglan", 15000, pc.gelen.length) : null;
    d.kontrol("Yenileme reddedilince 'yeniden bağlan' (kanal adı kalır); program çalışıyor", !!yb && yb.giris.hesap === SAHTE_KANAL.title && !sunucuKapandi);
    await istek(pc, { tip: "baglantiCikis", id: "youtube" }, "baglantiSonuc");
    await istek(pc, { tip: "baglantiCikis", id: "twitch" }, "baglantiSonuc");
  }
  clearInterval(iste);
  for (const c of [pc, s, n]) if (c) c.kapat();
  if (yt) await yt.kapat();
  if (tw) await tw.kapat();
}
}
