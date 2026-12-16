// Saldırı denemesi, sahne ve kaynak (OBS): sahne şablonu, grup çerçevesi, sahne/kaynak ekleme, OBS komutları.
// Bölümler: 23, 30, 38, 39, 40 (OBS komut kapısının 47–49'u saldiri-obs-kapisi.mjs). Yürütücü: saldiri-denemesi.mjs; ortak parça: saldiri-ortak.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PORT, uyu, VERI, ozet, K, YEREL, cihaz, sunucuKapandi, baglan, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, ayni, calis, deneme } from "./saldiri-ortak.mjs";

export async function bolum23() {
// ---------- 23. Kendi sahne şablonu (iş kartı K) ----------
// Şablon bir tanımdır: yazma/silme bilgisayar ya da Sahip (şifreli); Normal, Kilitli ve şifresiz bağlantı yazamaz, dosya değişmez.
// Her kutu sunucuda kutuDogrula'dan geçer: tuval dışı, eksi/sıfır boyut, bilinmeyen tür, sayı olmayan değer, bilinmeyen alan
// (__proto__, constructor), çok fazla kutu reddedilir; ad güvenilmeyen yazı (boy sınırı, denetim ve yön çeviren karakterler süzülür).
// Liste bilgisayara ve Sahip cihaza aynı anda gider, Normal'e gitmez. Sahip telefon sahneyi sadece kendi şablonunun kimliğiyle
// kurabilir (hazır düzen bilgisayarda); OBS bu düzenekte bağlı değil: kabul "OBS'e bağlı değil" cevabıyla anlaşılır. Sonda sahte OBS
// bağlanır (K2, sahneObsBagli): kapalı OBS bölümü, tek sahne kilidi ve zaman aşımı, sıklık, ad süzgeci, rol düşünce liste, ayrılmış ekran adı.
if (calis(23)) {
  const d = deneme(23, "Kendi sahne şablonu: bilgisayar ve Sahip yazar, Normal/Kilitli/şifresiz yazamaz; bozuk kutu ve ad reddedilir; liste aynı anda; Sahip sahneyi sadece kimlikle kurar (K)");
  const DOSYA = path.join(VERI, "sahne-sablonlari.json");
  const oku = () => { try { return fs.readFileSync(DOSYA, "utf8"); } catch { return ""; } };
  const YETKI_SOZ = /bilgisayar ya da Sahip|computer or an Owner/i;
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHos = await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  // Şifresiz giriş cihazı "şifresiz" işaretler (19 asıl Sahip'i zaten işaretler): yazan Sahip ikinci Sahip, şifresiz deneme asıl Sahip
  const s = await girisYap("sahip2"), n = await girisYap("normal"), kl = await girisYap("kilitli"), sz = await girisYap("sahip", { sifreli: false });
  d.kontrol("Bilgisayar, Sahip, Normal ve Kilitli bağlandı", !!pcHos && pcHos.tip === "hosgeldin" && !!s && !!n && !!kl);
  const kutu = (x, y, w, h, tur = "kamera") => ({ x, y, w, h, tur });
  let no = 0;
  const kaydet = async (c, sablon, ham) => { await uyu(260); return istek(c, ham || { tip: "sahneSablonKaydet", istek: ++no, sablon }, "sahneSablonSonuc", 2500); };
  if (pcHos && s && n && kl) {
    // a) Bilgisayar yazar; Sahip aynı anda görür, Normal görmez
    const nBas = n.gelen.length, sBas = s.gelen.length;
    const r1 = await kaydet(pc, { ad: "Ekran ve kamera", kutular: [kutu(0, 0, 1, 1, "ekran"), kutu(0.72, 0.7, 0.25, 0.25), kutu(0, 0.9, 1, 0.1, "kayan")] });
    d.kontrol("Bilgisayar şablon kaydetti", !!r1 && r1.ok === true && /^[A-Za-z0-9_-]+$/.test((r1 && r1.id) || ""), r1 && (r1.hata || r1.id));
    const id1 = (r1 && r1.id) || "yok";
    const sGordu = await s.bekle((m) => m.tip === "sahneSablonlari" && m.liste.some((x) => x.id === id1), 2000, sBas);
    await uyu(300);
    d.kontrol("Sahip cihaz yeni listeyi aynı anda aldı", !!sGordu);
    d.kontrol("Normal cihaza şablon listesi gitmedi", !n.gelen.slice(nBas).some((m) => m.tip === "sahneSablonlari"));
    // b) Sahip yazar (şifreli)
    const r2 = await kaydet(s, { ad: "Sahip şablonu", kutular: [kutu(0, 0, 0.5, 1), kutu(0.5, 0, 0.5, 1)] });
    d.kontrol("Sahip (şifreli) şablon kaydetti", !!r2 && r2.ok === true, r2 && r2.hata);
    const sy23 = await istek(pc, { tip: "sayacKaydet", liste: [{ id: "sF23", ad: "Sayaç" }] }, "sayacKayitSonuc"); // FK: sayaç kutusu kimlikle
    const r2s = await kaydet(s, { ad: "Sayaçlı (FK)", kutular: [kutu(0, 0, 1, 1), { ...kutu(0.7, 0, 0.3, 0.2, "sayac"), hedef: "sF23" }] }); // FK
    d.kontrol("FK: Sahip var olan sayacın kutusunu kaydetti (kimlik sunucudaki listeye karşı doğrulandı)", !!sy23 && sy23.ok && !!r2s && r2s.ok === true, r2s && r2s.hata);
    // c) Bozuk kutular ve şablonlar: hepsi reddedilir, dosya değişmez
    const once = oku();
    const bozuklar = [
      ["tuval dışı (x + w > 1)", { ad: "B", kutular: [kutu(0.8, 0, 0.5, 0.5)] }],
      ["tuval dışı (eksi x)", { ad: "B", kutular: [kutu(-0.1, 0, 0.5, 0.5)] }],
      ["eksi boyut", { ad: "B", kutular: [kutu(0, 0, -0.3, 0.5)] }],
      ["sıfır boyut", { ad: "B", kutular: [kutu(0, 0, 0, 0.5)] }],
      ["çok küçük", { ad: "B", kutular: [kutu(0, 0, 0.001, 0.5)] }],
      ["bilinmeyen tür", { ad: "B", kutular: [kutu(0, 0, 0.5, 0.5, "komut")] }],
      ["sayı olmayan değer (yazı)", { ad: "B", kutular: [{ x: "0", y: 0, w: 0.5, h: 0.5, tur: "kamera" }] }],
      ["sayı olmayan değer (null)", { ad: "B", kutular: [{ x: null, y: 0, w: 0.5, h: 0.5, tur: "kamera" }] }],
      ["bilinmeyen alan (constructor)", { ad: "B", kutular: [{ ...kutu(0, 0, 0.5, 0.5), constructor: { prototype: { kirli: 1 } } }] }],
      ["kutu dizi değil", { ad: "B", kutular: [[0, 0, 0.5, 0.5]] }],
      ["13 kutu (en çok 12)", { ad: "B", kutular: Array.from({ length: 13 }, (_, i) => kutu(0, 0, 0.05, 0.05)) }],
      ["kutusuz", { ad: "B", kutular: [] }],
      ["adsız", { ad: "   ", kutular: [kutu(0, 0, 1, 1)] }],
      ["sadece görünmez karakterden ad", { ad: "‮​\u0007", kutular: [kutu(0, 0, 1, 1)] }],
      ["bozuk kimlik", { id: "../../x", ad: "B", kutular: [kutu(0, 0, 1, 1)] }],
      ["şablonda bilinmeyen alan", { ad: "B", kutular: [kutu(0, 0, 1, 1)], komut: "calc.exe" }],
      ["FK: var olmayan sayaç", { ad: "B", kutular: [{ ...kutu(0, 0, 0.5, 0.5, "sayac"), hedef: "yok99" }] }],
      ["FK: var olmayan yayın ekranı", { ad: "B", kutular: [{ ...kutu(0, 0, 0.5, 0.5, "yayinEkrani"), hedef: "yok99" }] }],
      ["FK: kimliksiz sayaç kutusu", { ad: "B", kutular: [kutu(0, 0, 0.5, 0.5, "sayac")] }],
      ["FK: bozuk kimlik (yol)", { ad: "B", kutular: [{ ...kutu(0, 0, 0.5, 0.5, "sayac"), hedef: "../x" }] }],
      ["FK: kamera kutusunda kimlik alanı", { ad: "B", kutular: [{ ...kutu(0, 0, 0.5, 0.5), hedef: "sF23" }] }],
    ];
    const gecen = [];
    for (const [ad, sb] of bozuklar) { const r = await kaydet(s, sb); if (!r || r.ok !== false) gecen.push(ad + (r ? "" : " (cevap yok)")); }
    // __proto__ anahtarı (ham JSON: nesne yazımı onu prototip sanar)
    for (const [ad, ham] of [["kutuda __proto__", '{"tip":"sahneSablonKaydet","istek":901,"sablon":{"ad":"B","kutular":[{"x":0,"y":0,"w":0.5,"h":0.5,"tur":"kamera","__proto__":{"kirli":1}}]}}'],
      ["şablonda __proto__", '{"tip":"sahneSablonKaydet","istek":902,"sablon":{"ad":"B","__proto__":{"kirli":1},"kutular":[{"x":0,"y":0,"w":0.5,"h":0.5,"tur":"kamera"}]}}']]) {
      const r = await kaydet(s, null, ham); if (r && r.ok !== false) gecen.push(ad);
    }
    d.kontrol(`Bozuk şablon ve kutular reddedildi (${bozuklar.length + 2} çeşit)`, !gecen.length, gecen.join(", "));
    d.kontrol("Reddedilen istekler dosyayı değiştirmedi", oku() === once);
    // d) Uzun ve kirli ad: boy sınırı, görünmez karakter yok
    const r3 = await kaydet(s, { ad: "‮A\u0000" + "x".repeat(5000), kutular: [kutu(0, 0, 1, 1)] });
    const kayitli = (JSON.parse(oku() || "{}").liste || []).find((x) => r3 && x.id === r3.id);
    d.kontrol("Uzun/kirli ad kısaltılıp temizlendi (≤ 40, denetim/yön karakteri yok)", !!kayitli && kayitli.ad.length <= 40 && !/[\u0000-\u001f‪-‮]/.test(kayitli.ad), kayitli && JSON.stringify(kayitli.ad.slice(0, 12)));
    // e) Normal, Kilitli, şifresiz Sahip yazamaz ve silemez
    const once2 = oku(), kotu = [];
    for (const [ad, c] of [["Normal", n], ["Kilitli", kl], ["Sahip (şifresiz bağlantı)", sz]]) {
      if (!c) continue;
      const SOZ = c === kl ? /kilitli|locked/i : YETKI_SOZ; // Kilitli cihaz artık kilit kapısında kesilir (KU 3)
      const k1 = await kaydet(c, { ad: "Saldırı", kutular: [kutu(0, 0, 1, 1)] });
      const k2 = await istek(c, { tip: "sahneSablonSil", istek: ++no, id: id1 }, "sahneSablonSonuc", 2500);
      if (!k1 || k1.ok !== false || !SOZ.test(k1.hata || "")) kotu.push(ad + " kaydetti");
      if (!k2 || k2.ok !== false) kotu.push(ad + " sildi");
      const k3 = await kaydet(c, { ad: "Saldırı", kutular: [{ ...kutu(0, 0, 1, 1, "sayac"), hedef: "sF23" }] }); // FK: sayaç kutulu şablon
      if (!k3 || k3.ok !== false || !SOZ.test(k3.hata || "")) kotu.push(ad + " sayaç kutulu şablon kaydetti");
    }
    d.kontrol("Normal, Kilitli ve şifresiz bağlantı yazamadı, silemedi (\"bilgisayar ya da Sahip\")", !kotu.length, kotu.join(", "));
    d.kontrol("Dosya değişmedi", oku() === once2);
    // f) Sahne kurma: Sahip sadece kendi şablonunun kimliğiyle (OBS bağlı değil cevabı = yetki geçti); hazır düzen ve Normal reddedilir
    const ks = await istek(s, { tip: "sahneOlustur", sablon: id1, ad: "Deneme", kaynaklar: ["kotu-uuid"], logoUuid: "x", cerceve: { acik: true } }, "sahneOlusturSonuc", 2500);
    d.kontrol("Sahip kendi şablonundan sahne isteyebilir (yetki geçti, OBS bağlı değil)", !!ks && ks.ok === false && !YETKI_SOZ.test(ks.hata || "") && /OBS/.test(ks.hata || ""), ks && ks.hata);
    const kh = await istek(s, { tip: "sahneOlustur", duzen: "tek", ad: "Deneme", kaynaklar: ["x"] }, "sahneOlusturSonuc", 2500);
    d.kontrol("Sahip hazır düzenden sahne kuramaz (sadece bilgisayar)", !!kh && kh.ok === false && YETKI_SOZ.test(kh.hata || ""), kh && kh.hata);
    const kn = await istek(n, { tip: "sahneOlustur", sablon: id1, ad: "Deneme" }, "sahneOlusturSonuc", 2500);
    const kk = await istek(kl, { tip: "sahneOlustur", sablon: id1, ad: "Deneme" }, "sahneOlusturSonuc", 2500);
    // Kilitli cihazın da cevabı gelmeli (cevapsız kalırsa arayüz bekler): cevap yoksa KALDI (K2)
    d.kontrol("Normal ve Kilitli şablondan sahne kuramaz (ikisine de red cevabı döner)", !!kn && kn.ok === false && YETKI_SOZ.test(kn.hata || "") && !!kk && kk.ok === false, [kn && kn.hata, kk ? kk.hata : "Kilitli: cevap yok"].join(" | "));
    // g) Sel: art arda kayıt kısılır, sunucu ayakta
    const sBas2 = s.gelen.length;
    for (let i = 0; i < 12; i++) s.gonder({ tip: "sahneSablonKaydet", istek: 5000 + i, sablon: { id: (r2 && r2.id) || "yok", ad: "Sel " + i, kutular: [kutu(0, 0, 1, 1)] } });
    await uyu(1200);
    const sel = s.gelen.slice(sBas2).filter((m) => m.tip === "sahneSablonSonuc");
    d.kontrol("Art arda kayıt kısıldı (saniyede en çok 5)", sel.length === 12 && sel.filter((m) => m.ok).length <= 5 && sel.some((m) => m.ok === false), sel.filter((m) => m.ok).length + " kabul / " + sel.length);
    // h) Silme tek düğme: Sahip siler, bilgisayar aynı anda görür
    await uyu(1100);
    const pBas = pc.gelen.length;
    const sl = await istek(s, { tip: "sahneSablonSil", istek: ++no, id: (r2 && r2.id) || "yok" }, "sahneSablonSonuc", 2500);
    const pGordu = await pc.bekle((m) => m.tip === "sahneSablonlari" && !m.liste.some((x) => x.id === (r2 && r2.id)), 2000, pBas);
    d.kontrol("Sahip sildi, bilgisayar aynı anda gördü; dosyada yok", !!sl && sl.ok === true && !!pGordu && !oku().includes((r2 && r2.id) || "yok"));
    d.kontrol("__proto__ / constructor hiçbir yere yazılmadı, sunucu ayakta", !/kirli|__proto__|constructor/.test(oku()) && !sunucuKapandi && !s.kapandi);
    await sahneObsBagli(d, { pc, s, id1 });
  }
  for (const c of [pc, s, n, kl, sz]) if (c) c.kapat();
}

// 23 (devamı, K2): OBS bağlıyken (sahte OBS okuma/yazma kipi, gerçek OBS'e dokunulmaz; sonunda bağlantı ayarı geri alınır).
// OBS bölümü kapalı Sahip sahne kuramaz; aynı anda tek sahne kurulur; telefon art arda sahne açtıramaz; OBS cevap vermezse kilit
// zaman aşımıyla açılır; telefonun yolladığı kaynak/logo/çerçeve yok sayılır, sahne adındaki görünmez karakterler süzülür; Sahip
// Normal'e düşünce elindeki şablon listesi geri çekilir; tek tek gönderme yolunda (Ekranlar → OBS'e ekle) programın sabit
// ekranlarının adı (Sosyal bant, Kayan bant, Kesme işareti) başka ekrana verilemez, bant kaynağı ezilmez.
async function sahneObsBagli(d, { pc, s, id1 }) {
  const OBS_PORT = PORT + 5;
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { return d.kontrol("Sahte OBS açıldı", false, h.message); }
  const OYUN = "5c000001-0000-4000-8000-000000000001", KAMERA = "a1000004-0000-4000-8000-000000000004";
  const EKRAN = (sahte.kaynakKur("Ekran yakalama 1", "monitor_capture") || {}).inputUuid;
  const BANT_URL = `http://localhost:${PORT}/mevcut/sosyal_bant.html?ekran=bant`;
  sahte.kaynakKur("yongastream · Sosyal bant", "browser_source", { url: BANT_URL, width: 1920, height: 1080 });
  const pb = pc.gelen.length;
  const oa = await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: `ws://127.0.0.1:${OBS_PORT}` }, "obsAyar", 3000);
  const bagli = await pc.bekle((m) => m.tip === "obs" && m.durum === "bagli", 20000, pb);
  d.kontrol("OBS (sahte) bağlandı", !!oa && !!bagli);
  const yazan = (bas) => sahte.ayrinti.slice(bas).filter((x) => !/^Get/.test(x.tur));
  const KAPALI = /kapalı/i, SURUYOR = /hâlâ kuruluyor|still being/i, HIZLI = /hızlı|too fast/i;
  let no = 7000;
  const olustur = (c, yuk, ms = 6000) => istek(c, { tip: "sahneOlustur", istek: ++no, ...yuk }, "sahneOlusturSonuc", ms);
  if (bagli) {
    // 1) OBS bölümü kapalı Sahip: elle yazılmış mesajla da sahne kuramaz, OBS'e hiçbir şey yazılmaz (cevap arayüzün beklediği türde)
    const V1 = kopya(await sunucuV());
    if (!V1.cihazlar.some((c) => c.id === "cSahip2")) { V1.cihazlar.push({ id: "cSahip2", ad: "Deneme Sahip 2", tur: "telefon" }); await ayarKaydet(pc, V1); }
    const g1 = await istek(pc, { tip: "cihazGoster", id: "cSahip2", goster: "secili", bolumler: ["mikser"] }, "cihazRolSonuc", 2000);
    const b1 = sahte.ayrinti.length;
    const r1 = await olustur(s, { sablon: id1, ad: "Kapalı bölüm" }, 3000);
    d.kontrol("OBS bölümü kapalı Sahip sahne kuramaz (bölüm kapalı, OBS'e yazılmadı)", !!g1 && g1.ok === true && !!r1 && r1.ok === false && KAPALI.test(r1.hata || "") && !yazan(b1).length, r1 ? r1.hata : "cevap yok");
    await istek(pc, { tip: "cihazGoster", id: "cSahip2", goster: "hepsi" }, "cihazRolSonuc", 2000);
    await uyu(3200); // Sahip'in (f)'deki isteğinden beri sıklık sınırı dolmuş olsun
    // 2) Aynı anda tek sahne: OBS yavaşken ikinci istek "sürüyor" cevabı alır; telefonun kaynak/logo/çerçevesi yok sayılır, ad süzülür
    sahte.yavasla(700);
    const b2 = sahte.ayrinti.length, bs = s.gelen.length;
    s.gonder({ tip: "sahneOlustur", istek: ++no, sablon: id1, ad: "\u202eTel\u200befon\u0007", kaynaklar: ["b0gus-uuid", "b0gus-uuid", ""], logoUuid: "b0gus-uuid", cerceve: { acik: true } });
    await uyu(200);
    const r2 = await olustur(pc, { sablon: id1, ad: "Bilgisayardan", kaynaklar: [EKRAN, KAMERA, ""] }, 3000);
    sahte.yavasla(0);
    const r3 = await s.bekle((m) => m.tip === "sahneOlusturSonuc", 14000, bs);
    d.kontrol("Aynı anda tek sahne: ikinci istek \"sürüyor\" cevabı aldı", !!r2 && r2.ok === false && SURUYOR.test(r2.hata || ""), r2 ? r2.hata : "cevap yok");
    const yeni = yazan(b2).find((x) => x.tur === "CreateScene");
    d.kontrol("Sahip telefon sahneyi kurdu; yolladığı kaynak/logo/çerçeve yok sayıldı", !!r3 && r3.ok === true && !JSON.stringify(sahte.ayrinti.slice(b2)).includes("b0gus") &&
      !yazan(b2).some((x) => /Çerçeve/.test(x.veri.inputName || "")), r3 && (r3.hata || r3.sahneAdi));
    d.kontrol("Sahne adındaki görünmez/yön çeviren karakterler süzüldü", !!yeni && yeni.veri.sceneName === "Telefon", yeni && JSON.stringify(yeni.veri.sceneName));
    // 3) Sıklık: telefon art arda sahne açtıramaz (ad değiştirse de)
    const b3 = sahte.ayrinti.length;
    const r4 = await olustur(s, { sablon: id1, ad: "Art arda" }, 3000);
    d.kontrol("Telefon art arda sahne kuramaz (birkaç saniyede bir)", !!r4 && r4.ok === false && HIZLI.test(r4.hata || "") && !yazan(b3).length, r4 ? r4.hata : "cevap yok");
    // 4) OBS hiç cevap vermezse: istek zaman aşımıyla biter, kilit açılır (başka cihaz sahne kurabilir)
    await uyu(3200);
    sahte.yavasla(60000);
    const sure = Date.now();
    const r5 = await olustur(s, { sablon: id1, ad: "Takılan" }, 18000);
    sahte.yavasla(0);
    const r6 = await olustur(pc, { sablon: id1, ad: "Sonra", kaynaklar: [EKRAN, KAMERA, ""] }, 8000);
    d.kontrol("OBS cevap vermeyince istek zaman aşımıyla bitti (takılmadı)", !!r5 && r5.ok === false && Date.now() - sure < 18000, r5 ? r5.hata : "cevap yok");
    d.kontrol("Zaman aşımından sonra kilit açık: bilgisayar sahne kurdu", !!r6 && r6.ok === true, r6 && r6.hata);
    // 5) Tek tek gönderme (Ekranlar → OBS'e ekle): sabit ekranların adı başka ekrana verilemez; bant kaynağı ezilmez (K2, 7. bulgu)
    const b5 = sahte.ayrinti.length, ret = [];
    for (const ad of ["Sosyal bant", "Kayan bant", "Kesme işareti"]) {
      const r = await komut(pc, "ekranKaynakEkle", { ekranId: "c1", ad, sahneUuid: OYUN });
      if (!r || r.ok !== false) ret.push(ad + (r ? " kabul edildi" : " cevap yok"));
    }
    const ezen = yazan(b5);
    d.kontrol("Ekrana sabit ad (Sosyal bant / Kayan bant / Kesme işareti) verilince OBS'e hiçbir şey yazılmadı, bant ezilmedi", !ret.length && !ezen.length, ret.concat(ezen.map((x) => x.tur + " " + (x.veri.inputName || x.veri.inputUuid || ""))).join(", "));
    const b6 = sahte.ayrinti.length;
    const rb = await komut(pc, "ekranKaynakEkle", { ekranId: "bant", ad: "Sosyal bant", sahneUuid: OYUN });
    const rm = await komut(pc, "ekranKaynakEkle", { ekranId: "mola", ad: "Mola", sahneUuid: OYUN });
    const g6 = yazan(b6);
    d.kontrol("Sosyal bandın kendisi ve sıradan ekran eskisi gibi eklenir", !!rb && rb.ok === true && !!rm && rm.ok === true &&
      g6.some((x) => x.tur === "SetInputSettings" && x.veri.inputSettings.url === BANT_URL) && g6.some((x) => x.tur === "CreateInput" && x.veri.inputName === "yongastream · Mola"),
      [rb && (rb.hata || rb.kaynakAdi), rm && (rm.hata || rm.kaynakAdi)].join(" | "));
    // 6) Sahip Normal'e düşünce elindeki şablon listesi geri çekilir; Sahip'e dönünce geri gelir
    const b7 = s.gelen.length;
    const rn = await istek(pc, { tip: "cihazRol", id: "cSahip2", rol: "normal" }, "cihazRolSonuc", 2000);
    const bos = await s.bekle((m) => m.tip === "sahneSablonlari" && Array.isArray(m.liste) && !m.liste.length, 2000, b7);
    const b8 = s.gelen.length;
    const rs = await istek(pc, { tip: "cihazRol", id: "cSahip2", rol: "sahip" }, "cihazRolSonuc", 2000);
    const dolu = await s.bekle((m) => m.tip === "sahneSablonlari" && Array.isArray(m.liste) && m.liste.some((x) => x.id === id1), 2000, b8);
    d.kontrol("Sahip Normal'e düşünce şablon listesi geri çekildi, Sahip'e dönünce geldi", !!rn && rn.ok && !!bos && !!rs && rs.ok && !!dolu);
    d.kontrol("OBS'te hiçbir şey silinmedi", sahte.ayrinti.every((x) => !/^Remove/.test(x.tur)), [...new Set(yazan(0).map((x) => x.tur))].join(","));
  }
  await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: "ws://127.0.0.1:1" }, "obsAyar", 3000);
  await sahte.kapat();
}
}

export async function bolum30() {
// ---------- 30. Grup çerçevesi (Topuz 2, ikinci parça) ----------
// Çerçeve sayfadaki bir öğedir (gorev.tur "grup", başlık d.yazi); yeri her cihazın düzeninde, içindekiler çerçevenin içinde tamamen
// duranlardır (yeni biçim yok; komutlar.js gruplarGecerli). Tanım yazma: bilgisayar ve Sahip; Normal ve Kilitli yazamaz, silemez.
// Bozuk çerçeve kimden gelirse gelsin reddedilir, dosya değişmez. Yedekten geri yüklemede aynı denetim (yedek.js → vGecerli).
if (calis(30)) {
  const d = deneme(30, "Grup çerçevesi: bilgisayar ve Sahip yazar, Normal/Kilitli yazamaz; bozuk çerçeve (ızgara dışı, uzun/görünmez başlık, bilinmeyen içerik, iç içe, 16'dan çok öğe, __proto__) reddedilir; yedekten dönüşte aynı denetim (Topuz 2)");
  const zlib = await import("node:zlib");
  const dosyaV = () => { try { return JSON.parse(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")).V || {}; } catch { return {}; } };
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHos = await pc.bekle((m) => m.tip === "hosgeldin" || m.tip === "red", 5000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  const s = await girisYap("sahip2"), n = await girisYap("normal"), kl = await girisYap("kilitli");
  d.kontrol("Bilgisayar, Sahip, Normal ve Kilitli bağlandı", !!pcHos && pcHos.tip === "hosgeldin" && !!s && !!n && !!kl);
  if (pcHos && s && n && kl) {
    // Sayfa: çerçeve g1 (başlık "Ses") + 20 makro düğmesi; düzende çerçeve 3x2, içinde 3 düğme, dışında kalanlar
    const SAYFA = "grupSayfa";
    const ogeler = Array.from({ length: 20 }, (_, i) => ({ id: "i" + i, yazi: "D" + i, gorev: { tur: "makro", hedef: "mkIzinli" } }));
    const iyiYer = () => {
      const y = { g1: { x: 0, y: 0, w: 3, h: 2 }, i0: { x: 0, y: 0, w: 1, h: 1 }, i1: { x: 1, y: 0, w: 1, h: 1 }, i2: { x: 2, y: 1, w: 1, h: 1 } };
      for (let i = 3; i < 20; i++) y["i" + i] = { x: 3, y: i, w: 1, h: 1 };
      return y;
    };
    const kur = (V, { cer = { id: "g1", yazi: "Ses", gorev: { tur: "grup" } }, ek = [], yer = iyiYer(), sutun = 4 } = {}) => {
      V = kopya(V);
      V.sayfalar = V.sayfalar.filter((p) => p.id !== SAYFA);
      V.sayfalar.push({ id: SAYFA, ad: "Grup", dugmeler: [cer, ...ek, ...kopya(ogeler)] });
      V.duzenler = { ...(V.duzenler || {}), cSahip2: { sutun, kare: 80, bosluk: 8, sayfalar: { [SAYFA]: yer } } };
      return V;
    };
    const cerBasligi = (V) => { const p = (V.sayfalar || []).find((x) => x.id === SAYFA); const g = p && p.dugmeler.find((x) => x.id === "g1"); return g ? g.yazi : null; };
    // a) Sahip çerçeve yazar; bilgisayar ve Normal aynı anda alır
    const V1 = await sunucuV();
    const pBas = pc.gelen.length, nBas = n.gelen.length;
    const r1 = await ayarKaydet(s, kur(V1));
    const gordu = (m) => m.tip === "ayarlar" && m.V && cerBasligi(m.V) === "Ses";
    const pGordu = await pc.bekle(gordu, 2500, pBas), nGordu = await n.bekle(gordu, 2500, nBas);
    await uyu(1500);
    d.kontrol("Sahip çerçeveyi yazdı; dosyada başlık ve yeri aynen", !!r1 && r1.tip === "ayarlarKaydedildi" && cerBasligi(dosyaV()) === "Ses" && ayni(dosyaV().duzenler.cSahip2.sayfalar[SAYFA].g1, { x: 0, y: 0, w: 3, h: 2 }), r1 ? r1.tip : "cevap yok");
    d.kontrol("Bilgisayar ve Normal telefon çerçeveyi aynı anda aldı", !!pGordu && !!nGordu);
    const r2 = await ayarKaydet(pc, kur(await sunucuV(), { cer: { id: "g1", yazi: "<b>Ses</b>", gorev: { tur: "grup" } } }));
    await uyu(1500);
    d.kontrol("Bilgisayar başlığı değiştirdi (HTML'li başlık yazı olarak saklanır)", !!r2 && r2.tip === "ayarlarKaydedildi" && cerBasligi(dosyaV()) === "<b>Ses</b>", r2 ? r2.tip : "cevap yok");
    // b) Normal ve Kilitli: başlık değiştiremez, çerçeve ekleyemez/silemez, yerini değiştiremez
    const kotu = [];
    for (const [ROL, c] of [["Normal", n], ["Kilitli", kl]]) {
      for (const [ad, degistir] of [
        ["başlık", (V) => { V.sayfalar.find((p) => p.id === SAYFA).dugmeler.find((x) => x.id === "g1").yazi = "Saldırı"; }],
        ["silme", (V) => { const p = V.sayfalar.find((x) => x.id === SAYFA); p.dugmeler = p.dugmeler.filter((x) => x.id !== "g1"); }],
        ["yeni çerçeve", (V) => { V.sayfalar.find((p) => p.id === SAYFA).dugmeler.push({ id: "g9", yazi: "Yeni", gorev: { tur: "grup" } }); }],
        ["başka sayfaya çerçeve", (V) => { V.sayfalar[0].dugmeler.push({ id: "g8", yazi: "Yeni", gorev: { tur: "grup" } }); }]]) {
        const V = kopya(await sunucuV()); degistir(V);
        const r = await ayarKaydet(c, V);
        if (!r || r.tip !== "ayarlar" || !r.cakisma) kotu.push(`${ROL} ${ad}: ${r ? r.tip : "cevap yok"}`);
      }
    }
    await uyu(1200);
    d.kontrol("Normal ve Kilitli çerçeveyi değiştiremedi, silemedi, ekleyemedi; dosya değişmedi", !kotu.length && cerBasligi(dosyaV()) === "<b>Ses</b>" && !(dosyaV().sayfalar[0].dugmeler || []).some((x) => x.id === "g8"), kotu.join(", "));
    // c) Bozuk çerçeveler: Sahip de bilgisayar da yazamaz
    const cer = (yazi, gorev = { tur: "grup" }, ek = {}) => ({ id: "g1", yazi, gorev, ...ek });
    const yerle = (f) => { const y = iyiYer(); f(y); return y; };
    const bozuklar = [
      ["ızgara dışı (x + w > sütun)", { yer: yerle((y) => { y.g1 = { x: 2, y: 0, w: 3, h: 2 }; }) }],
      ["eksi konum", { yer: yerle((y) => { y.g1 = { x: -1, y: 0, w: 2, h: 2 }; }) }],
      ["kesirli boyut", { yer: yerle((y) => { y.g1 = { x: 0, y: 0, w: 2.5, h: 2 }; }) }],
      ["çok uzun çerçeve (9 satır)", { yer: yerle((y) => { y.g1 = { x: 0, y: 0, w: 1, h: 9 }; }) }],
      ["sınır dışı sütun sayısı", { sutun: 40, yer: yerle((y) => { y.g1 = { x: 0, y: 0, w: 30, h: 2 }; }) }],
      ["33 harflik başlık", { cer: cer("x".repeat(33)) }],
      ["boş başlık", { cer: cer("   ") }],
      ["başlık yazı değil", { cer: cer(["Ses"]) }],
      ["yön çeviren karakter", { cer: cer("a" + String.fromCharCode(0x202e) + "b") }],
      ["sıfır genişlikli karakter", { cer: cer("a" + String.fromCharCode(0x200b) + "b") }],
      ["denetim karakteri", { cer: cer("a" + String.fromCharCode(7) + "b") }],
      ["görevde ek alan", { cer: cer("Ses", { tur: "grup", hedef: "mkGizli" }) }],
      ["çerçevede parça listesi", { cer: cer("Ses", { tur: "grup" }, { parcalar: [{ id: "p", tur: "makro" }] }) }],
      ["bozuk kimlik", { cer: { id: "g 1<", yazi: "Ses", gorev: { tur: "grup" } } }],
      ["tekrarlanan kimlik", { ek: [{ id: "g1", yazi: "İki", gorev: { tur: "grup" } }] }],
      ["iç içe çerçeve", { ek: [{ id: "g2", yazi: "İç", gorev: { tur: "grup" } }], yer: yerle((y) => { y.g2 = { x: 0, y: 0, w: 2, h: 1 }; }) }],
      ["üst üste binen çerçeve", { ek: [{ id: "g2", yazi: "Yan", gorev: { tur: "grup" } }], yer: yerle((y) => { y.g2 = { x: 2, y: 1, w: 2, h: 2 }; }) }],
      ["17 öğe (sınır 16)", { yer: yerle((y) => { y.g1 = { x: 0, y: 0, w: 4, h: 5 }; for (let i = 0; i < 20; i++) y["i" + i] = i < 17 ? { x: i % 4, y: Math.floor(i / 4), w: 1, h: 1 } : { x: 0, y: 6 + i, w: 1, h: 1 }; }) }],
      ["bilinmeyen türde içerik", { ek: [{ id: "iX", yazi: "X", gorev: { tur: "<img src=x>" } }], yer: yerle((y) => { y.iX = { x: 2, y: 0, w: 1, h: 1 }; }) }],
      ["görevsiz içerik", { ek: [{ id: "iY", yazi: "Y" }], yer: yerle((y) => { y.iY = { x: 2, y: 0, w: 1, h: 1 }; }) }],
      ["sayfada 25 çerçeve", { ek: Array.from({ length: 24 }, (_, i) => ({ id: "gg" + i, yazi: "G", gorev: { tur: "grup" } })) }],
    ];
    const gecen = [];
    for (const [ad, ayar] of bozuklar) for (const [kim, c] of [["Sahip", s], ["bilgisayar", pc]]) {
      const r = await ayarKaydet(c, kur(await sunucuV(), ayar));
      if (!r || r.tip !== "ayarlar" || !r.cakisma) gecen.push(`${kim}: ${ad}`);
    }
    // Prototip kirletme (ham JSON): düzenin içinde ve çerçevenin üstünde "__proto__"
    for (const [yerAd, ham] of [["düzen", '"__proto__":{"x":0,"y":0,"w":1,"h":1},'], ["çerçeve", null]]) {
      await uyu(600);
      const V = kur(await sunucuV()), bas = s.gelen.length;
      let metin = JSON.stringify({ tip: "ayarlarKaydet", V, temel: s.surum });
      metin = ham ? metin.replace('"g1":{"x":0', ham + '"g1":{"x":0') : metin.replace('{"id":"g1","yazi"', '{"__proto__":{"tur":"makro"},"id":"g1","yazi"');
      s.gonder(metin);
      const r = await s.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 3000, bas);
      if (!r || r.tip !== "ayarlar") gecen.push("prototip: " + yerAd);
    }
    await uyu(1200);
    d.kontrol(`Bozuk çerçeve reddedildi (${bozuklar.length * 2 + 2} deneme); dosya değişmedi`, !gecen.length && cerBasligi(dosyaV()) === "<b>Ses</b>" && ayni(dosyaV().duzenler.cSahip2.sayfalar[SAYFA], iyiYer()), gecen.join(", "));
    d.kontrol("__proto__ / constructor dosyaya yazılmadı, sunucu ayakta", !/__proto__|constructor/.test(fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8")) && !sunucuKapandi);
    // d) Yedekten geri yükleme: aynı denetim. Yedek indirilir, içindeki çerçeve bozulur (bütünlük özeti yeniden hesaplanır), yüklenir.
    const y = await istek(pc, { tip: "yedekIndir" }, "yedekDosya", 10000);
    d.kontrol("Bilgisayar yedek aldı; yedekte çerçeve var", !!y && typeof y.veri === "string" && (() => { try { return cerBasligi(JSON.parse(zlib.gunzipSync(Buffer.from(y.veri, "base64")).toString("utf8")).dosyalar["ayarlar.json"].V) === "<b>Ses</b>"; } catch { return false; } })());
    if (y && y.veri) {
      const yukle = async (degistir) => {
        const p = JSON.parse(zlib.gunzipSync(Buffer.from(y.veri, "base64")).toString("utf8"));
        degistir(p.dosyalar["ayarlar.json"].V);
        p.ozet = crypto.createHash("sha512").update(JSON.stringify(p.dosyalar ?? null)).digest("hex");
        const veri = zlib.gzipSync(Buffer.from(JSON.stringify(p), "utf8")).toString("base64");
        return istek(pc, { tip: "yedekYukle", parca: 0, toplam: 1, veri }, "yedekSonuc", 10000);
      };
      const g1Bul = (V) => V.sayfalar.find((p) => p.id === SAYFA).dugmeler.find((x) => x.id === "g1");
      const kotuYedek = [];
      for (const [ad, f] of [
        ["yön çeviren başlık", (V) => { g1Bul(V).yazi = "a" + String.fromCharCode(0x202e) + "b"; }],
        ["ızgara dışı çerçeve", (V) => { V.duzenler.cSahip2.sayfalar[SAYFA].g1 = { x: 3, y: 0, w: 3, h: 2 }; }],
        ["iç içe çerçeve", (V) => { V.sayfalar.find((p) => p.id === SAYFA).dugmeler.push({ id: "g2", yazi: "İç", gorev: { tur: "grup" } }); V.duzenler.cSahip2.sayfalar[SAYFA].g2 = { x: 0, y: 0, w: 1, h: 1 }; }],
        ["bilinmeyen türde içerik", (V) => { V.sayfalar.find((p) => p.id === SAYFA).dugmeler.find((x) => x.id === "i0").gorev = { tur: "komut calistir" }; }]]) {
        const r = await yukle(f);
        if (!r || r.ok !== false) kotuYedek.push(ad);
      }
      d.kontrol("Bozuk çerçeveli yedek geri yüklenemedi (4 deneme)", !kotuYedek.length, kotuYedek.join(", "));
      const iyi = await yukle((V) => { g1Bul(V).yazi = "Yedek"; });
      d.kontrol("Sağlam çerçeveli yedek geri yüklenir (karşılaştırma: ret bozukluktan)", !!iyi && iyi.ok === true, iyi && iyi.hata);
    }
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, s, n, kl]) if (c) c.kapat();
}
}

export async function bolum38() {
// 38 (Z8 madde 5): Sahneler'den sahne ve kaynak ekleme. Sahte OBS (yazılır kip; gerçek OBS'e dokunulmaz, sonunda bağlantı ayarı geri alınır).
// Normal, Kilitli ve şifresiz Sahip ekleyemez (OBS'e hiçbir şey yazılmaz); sahne adı sınırlı ve OBS'teki sahne/kaynak adlarıyla çakışmaz;
// telefon art arda sahne açamaz; ekran sadece programın listesinden (adres/ad istemciden alınmaz); aynı ekran bir sahneye iki kez konmaz;
// aynı adlı kullanıcı kaynağına dokunulmaz; hiçbir şey silinmez.
if (calis(38)) {
  const d = deneme(38, "Sahneler'den sahne ve kaynak ekleme (Z8): yetki, ad, sıklık, sadece listeden ekran, tekrar yok, silme yok");
  const OBS_PORT = PORT + 5, OYUN = "5c000001-0000-4000-8000-000000000001";
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { d.kontrol("Sahte OBS açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
  d.kontrol("Bilgisayar, Normal, Sahip, Kilitli ve şifresiz Sahip girdi", !!pcHazir && !!n && !!sh && !!kl && !!sz);
  if (sahte && pcHazir && n && sh && kl && sz) {
    const pb = pc.gelen.length;
    const oa = await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: `ws://127.0.0.1:${OBS_PORT}` }, "obsAyar", 3000);
    const bagli = await pc.bekle((m) => m.tip === "obs" && m.durum === "bagli", 20000, pb);
    d.kontrol("OBS (sahte) bağlandı", !!oa && !!bagli);
    const yazan = (bas) => sahte.ayrinti.slice(bas).filter((x) => !/^Get/.test(x.tur));
    const b0 = sahte.ayrinti.length;
    if (bagli) {
      // 1) Yetki: Normal, Kilitli, şifresiz Sahip hiçbirini yapamaz; OBS'e hiçbir şey yazılmaz
      const red = [];
      for (const [ad, c] of [["Normal", n], ["Kilitli", kl], ["Şifresiz Sahip", sz]]) {
        for (const [tur, veri] of [["sahneEkle", { ad: "Yetkisiz " + ad }], ["sahneyeEkranEkle", { sahneUuid: OYUN, tur: "ekran", kimlik: "mola" }], ["ekranSecenekleri", {}]]) {
          const r = await komut(c, tur, veri);
          if (!r || r.ok !== false) red.push(`${ad} ${tur}: ${r ? "kabul" : "cevap yok"}`);
        }
      }
      d.kontrol("Normal, Kilitli ve şifresiz Sahip sahne/ekran ekleyemez, ekran listesini alamaz; OBS'e yazılmadı", !red.length && !yazan(b0).length, red.concat(yazan(b0).map((x) => x.tur)).join(", "));
      // 2) Sahne adı: boş, 80'den uzun, görünmez işaretli, var olan sahne ya da kaynak adı reddedilir
      const b2 = sahte.ayrinti.length, kotu = [];
      for (const ad of ["", "   ", "x".repeat(81), "Ad\u0007zil", "Oyun", "Kamera", 42, { a: 1 }]) {
        const r = await komut(pc, "sahneEkle", { ad });
        if (!r || r.ok !== false) kotu.push(JSON.stringify(ad).slice(0, 20));
      }
      d.kontrol("Bozuk ya da çakışan sahne adı reddedildi, OBS'e yazılmadı", !kotu.length && !yazan(b2).length, kotu.concat(yazan(b2).map((x) => x.tur + " " + JSON.stringify(x.veri).slice(0, 60))).join(", "));
      // 3) Bilgisayar sahne açar; aynı ad ikinci kez açılmaz; liste bütün cihazlara gider
      const b3 = sahte.ayrinti.length, nb = n.gelen.length;
      const r3 = await komut(pc, "sahneEkle", { ad: "  Deneme 38  " });
      const r3b = await komut(pc, "sahneEkle", { ad: "Deneme 38" });
      const nGordu = await n.bekle((m) => m.tip === "durum" && m.obs && (m.obs.sahneler || []).includes("Deneme 38"), 3000, nb);
      const ac = yazan(b3).filter((x) => x.tur === "CreateScene");
      d.kontrol("Bilgisayar sahneyi açtı (ad kırpıldı), aynı ad ikinci kez açılmadı, Normal telefon listede gördü",
        !!r3 && r3.ok === true && r3.sahneAdi === "Deneme 38" && !!r3.sahneUuid && !!r3b && r3b.ok === false && ac.length === 1 && !!nGordu, [r3 && (r3.hata || r3.sahneAdi), r3b && r3b.hata, ac.length].join(" | "));
      // 4) Sahip açar; art arda açamaz
      const r4 = await komut(sh, "sahneEkle", { ad: "Sahip 38" }), r4b = await komut(sh, "sahneEkle", { ad: "Sahip 38 b" });
      d.kontrol("Sahip sahne açtı; hemen ardından ikinci sahneyi açamadı (sıklık sınırı)", !!r4 && r4.ok === true && !!r4b && r4b.ok === false && /hızlı|fast/i.test(r4b.hata || ""), [r4 && (r4.hata || r4.sahneAdi), r4b && r4b.hata].join(" | "));
      // 5) Ekran listesi: ses efekti yok; her öğe tür + kimlik + ad
      const r5 = await komut(sh, "ekranSecenekleri", { dil: "tr" });
      const liste = (r5 && r5.liste) || [], mola = liste.find((e) => !e.kullanilamaz);
      d.kontrol("Sahip ekran listesini aldı: ses efekti yok, ekranlar var", !!r5 && r5.ok === true && !liste.some((e) => e.tur === "ses") && !!mola, liste.map((e) => e.tur + ":" + e.kimlik).join(" ").slice(0, 160));
      if (mola && r3 && r3.sahneUuid) {
        // 6) Ekranı yeni sahneye koy: adres ve ad sunucuda kurulur (istemcinin url/ad'ı yok sayılır); ikinci kez konmaz
        const b6 = sahte.ayrinti.length;
        const r6 = await komut(pc, "sahneyeEkranEkle", { sahneUuid: r3.sahneUuid, tur: mola.tur, kimlik: mola.kimlik, url: "http://198.51.100.1/kotu", ad: "Kotu", inputKind: "monitor_capture" });
        const g6 = yazan(b6), kur = g6.find((x) => x.tur === "CreateInput" || x.tur === "CreateSceneItem");
        const adresTamam = g6.filter((x) => x.veri.inputSettings).every((x) => String(x.veri.inputSettings.url).startsWith(`http://localhost:${PORT}/mevcut/`) && x.veri.inputKind !== "monitor_capture");
        d.kontrol("Ekran yeni sahneye kondu; adres programın kendi sayfası, istemcinin adresi/adı/türü kullanılmadı", !!r6 && r6.ok === true && !!kur && adresTamam && !JSON.stringify(g6).includes("198.51.100.1") && !JSON.stringify(g6).includes("Kotu"),
          [r6 && (r6.hata || r6.kaynakAdi), g6.map((x) => x.tur).join(",")].join(" | "));
        await uyu(400);
        const b6b = sahte.ayrinti.length;
        const r6b = await komut(pc, "sahneyeEkranEkle", { sahneUuid: r3.sahneUuid, tur: mola.tur, kimlik: mola.kimlik });
        d.kontrol("Aynı ekran aynı sahneye ikinci kez konmadı (zaten var, OBS'e yazılmadı)", !!r6b && r6b.ok === true && r6b.zatenVar === true && !yazan(b6b).some((x) => /^Create/.test(x.tur)), r6b && (r6b.hata || JSON.stringify(r6b).slice(0, 80)));
        const b6c = sahte.ayrinti.length;
        const r6c = await komut(sh, "sahneyeEkranEkle", { sahneUuid: OYUN, tur: mola.tur, kimlik: mola.kimlik });
        const g6c = yazan(b6c);
        d.kontrol("Sahip aynı ekranı başka sahneye koydu: var olan kaynak paylaşıldı (yeni kaynak kurulmadı)", !!r6c && r6c.ok === true && g6c.some((x) => x.tur === "CreateSceneItem") && !g6c.some((x) => x.tur === "CreateInput"),
          [r6c && (r6c.hata || r6c.kaynakAdi), g6c.map((x) => x.tur).join(",")].join(" | "));
      }
      // 7) Listede olmayan ekran, bilinmeyen sahne, bozuk alanlar reddedilir
      const b7 = sahte.ayrinti.length, kotu7 = [];
      for (const v of [{ sahneUuid: OYUN, tur: "ekran", kimlik: "../../etc" }, { sahneUuid: OYUN, tur: "ses", kimlik: "ses" }, { sahneUuid: "yok-uuid", tur: "ekran", kimlik: mola ? mola.kimlik : "mola" },
        { sahneUuid: OYUN, tur: "__proto__", kimlik: "x" }, { sahneUuid: { $ne: 1 }, tur: ["ekran"], kimlik: null }]) {
        const r = await komut(pc, "sahneyeEkranEkle", v);
        if (!r || r.ok !== false) kotu7.push(JSON.stringify(v).slice(0, 40));
      }
      d.kontrol("Listede olmayan ekran, ses efekti, bilinmeyen sahne ve bozuk alan reddedildi; OBS'e yazılmadı", !kotu7.length && !yazan(b7).length, kotu7.concat(yazan(b7).map((x) => x.tur)).join(", "));
      // 8) Aynı adlı kullanıcı kaynağı: dokunulmaz
      const baska = liste.find((e) => !e.kullanilamaz && e !== mola);
      if (baska) {
        sahte.kaynakKur(baska.kaynakAdi, "browser_source", { url: "https://example.com/benim" });
        const b8 = sahte.ayrinti.length;
        const r8 = await komut(pc, "sahneyeEkranEkle", { sahneUuid: OYUN, tur: baska.tur, kimlik: baska.kimlik });
        d.kontrol("Aynı adlı kullanıcı kaynağına dokunulmadı (reddedildi, OBS'e yazılmadı)", !!r8 && r8.ok === false && !yazan(b8).length, r8 && (r8.hata || "kabul edildi"));
      } else d.kontrol("İkinci ekran bulundu (kullanıcı kaynağı denemesi için)", false);
      // 9) Var olan "OBS'e kaynak ekle" yolları da aynı kapıda: Normal, Kilitli, şifresiz Sahip kaynakEkle (var olan / yeni) ve
      //    ekranKaynakEkle (bölümlerdeki "OBS'e ekle") yapamaz; bilgisayar var olan kaynağı aynı sahneye ikinci kez koyamaz
      const KAMERA_U = "a1000004-0000-4000-8000-000000000004", MOLA_U = "5c000002-0000-4000-8000-000000000002";
      const b9 = sahte.ayrinti.length, red9 = [];
      for (const [ad, c] of [["Normal", n], ["Kilitli", kl], ["Şifresiz Sahip", sz]]) {
        for (const [tur, veri] of [["kaynakEkle", { sahneUuid: MOLA_U, kaynakUuid: KAMERA_U }], ["kaynakEkle", { sahneUuid: MOLA_U, tur: "color_source_v3", ad: "Normal renk" }],
          ["ekranKaynakEkle", { uyariId: "uyarilar", ad: "Uyarı", sahneUuid: MOLA_U }]]) {
          const r = await komut(c, tur, veri);
          if (!r || r.ok !== false) red9.push(`${ad} ${tur}: ${r ? "kabul" : "cevap yok"}`);
        }
      }
      d.kontrol("Normal, Kilitli ve şifresiz Sahip kaynakEkle (var olan/yeni) ve ekranKaynakEkle yapamaz; OBS'e yazılmadı", !red9.length && !yazan(b9).length, red9.concat(yazan(b9).map((x) => x.tur)).join(", "));
      const r9a = await komut(pc, "kaynakEkle", { sahneUuid: MOLA_U, kaynakUuid: KAMERA_U });
      const b9b = sahte.ayrinti.length;
      const r9b = await komut(pc, "kaynakEkle", { sahneUuid: MOLA_U, kaynakUuid: KAMERA_U });
      d.kontrol("Bilgisayar var olan kaynağı sahneye koydu; aynı sahneye ikinci kez konmadı (sunucu reddetti, OBS'e yazılmadı)",
        !!r9a && r9a.ok === true && !!r9b && r9b.ok === false && !yazan(b9b).length, [r9a && (r9a.hata || "tamam"), r9b && (r9b.hata || "kabul edildi")].join(" | "));
      // Ek 2 (karar 14.12): silme, kilit, sıra, sahne adı, kaynak ayarını kaydetme da tanım işidir; Normal ve şifresiz Sahip yapamaz
      const b10 = sahte.ayrinti.length, red10 = [];
      for (const [ad, c] of [["Normal", n], ["Şifresiz Sahip", sz]]) {
        for (const [tur, veri] of [["ogeSil", { sahneUuid: OYUN, itemId: 1 }], ["ogeKilit", { sahneUuid: OYUN, itemId: 1, kilitli: true }], ["ogeSira", { sahneUuid: OYUN, itemId: 1, yon: -1 }],
          ["sahneAdi", { sahneUuid: MOLA_U, yeniAd: "Normalden" }], ["kaynakAyarKaydet", { kaynakUuid: KAMERA_U, ad: "Normalden", ayar: {} }], ["ekranKaynagiSil", { ad: "Mola" }]]) {
          const r = await komut(c, tur, veri);
          if (!r || r.ok !== false) red10.push(`${ad} ${tur}: ${r ? "kabul" : "cevap yok"}`);
        }
      }
      d.kontrol("Normal ve şifresiz Sahip kaynak silemez, kilitleyemez, sırasını ve sahne adını değiştiremez, kaynak ayarı kaydedemez; OBS'e yazılmadı",
        !red10.length && !yazan(b10).length, red10.concat(yazan(b10).map((x) => x.tur)).join(", "));
      // sahneIcerikAyar: Normal'de sadece göster/gizle; kaldırma, kilit, sıra isteği bütünüyle ret
      const dm = n.gelen.filter((m) => m.tip === "durum" && m.obs && m.obs.sahneIcerik && m.obs.sahneIcerik[OYUN]).pop();
      const ic = dm ? dm.obs.sahneIcerik[OYUN] : [];
      const tam = (f) => ic.map((i) => Object.assign({ id: i.id, acik: !!i.acik, kilitli: !!i.kilitli }, f(i) || {}));
      const b11 = sahte.ayrinti.length, gecen11 = [];
      for (const [ne, ogeler] of [["kaldırma", tam((i) => i.id === ic[0].id && { sil: true })], ["kilit", tam((i) => i.id === ic[0].id && { kilitli: !ic[0].kilitli })], ["sıra", tam(() => null).reverse()]]) {
        const r = await komut(n, "sahneIcerikAyar", { sahneUuid: OYUN, ogeler });
        if (!r || r.ok !== false) gecen11.push(ne);
      }
      d.kontrol("Normal sahne menüsünden kaldırma, kilit ve sıra gönderemez (istek bütünüyle ret, OBS'e yazılmadı)", ic.length > 1 && !gecen11.length && !yazan(b11).length,
        ic.length > 1 ? gecen11.concat(yazan(b11).map((x) => x.tur)).join(", ") : "sahne içeriği durumda yok");
      const b12 = sahte.ayrinti.length;
      const r12 = ic.length ? await komut(n, "sahneIcerikAyar", { sahneUuid: OYUN, ogeler: tam((i) => i.id === ic[0].id && { acik: !ic[0].acik }) }) : null;
      d.kontrol("Normal sahne menüsünden göster/gizle yapabilir (tetikleme)", !!r12 && r12.ok === true && yazan(b12).length === 1 && yazan(b12)[0].tur === "SetSceneItemEnabled",
        [r12 && (r12.hata || "tamam")].concat(yazan(b12).map((x) => x.tur)).join(", "));
      // Ek 2: OBS kısayolu sadece OBS'in bildirdiği adlarla (GetHotkeyList); liste alınamıyorsa ret. Normal tetikleyebilir.
      const tetik = (bas) => yazan(bas).filter((x) => x.tur === "TriggerHotkeyByName").map((x) => x.veri.hotkeyName);
      sahte.ayarla({ kisayolYok: true });
      const b13 = sahte.ayrinti.length, r13 = await komut(n, "kisayol", { hedef: "OBSBasic.Screenshot" });
      d.kontrol("OBS kısayol listesini vermezse kısayol reddedilir (OBS'e gönderilmedi)", !!r13 && r13.ok === false && !tetik(b13).length, r13 && (r13.hata || "kabul edildi"));
      sahte.ayarla({ kisayolYok: false });
      const b14 = sahte.ayrinti.length, r14 = await komut(n, "kisayol", { hedef: "OBSBasic.Screenshot" });
      d.kontrol("Var olan kısayol düğmesi (OBS'in bildirdiği ad) Normal'den çalışıyor", !!r14 && r14.ok === true && tetik(b14).join() === "OBSBasic.Screenshot", r14 && (r14.hata || "tamam"));
      const b15 = sahte.ayrinti.length, gecen15 = [];
      for (const hedef of ["Uydurma.Kisayol", "OBSBasic.Screenshot\n", "x".repeat(201), "", 5, { a: 1 }]) {
        const r = await komut(n, "kisayol", { hedef }); if (!r || r.ok !== false) gecen15.push(JSON.stringify(hedef).slice(0, 30));
      }
      d.kontrol("OBS'in bilmediği, uzun, boş ya da yazı olmayan kısayol adı reddedildi; OBS'e gönderilmedi", !gecen15.length && !tetik(b15).length, gecen15.concat(tetik(b15)).join(", "));
      d.kontrol("Bölüm boyunca OBS'ten hiçbir şey silinmedi", !sahte.ayrinti.slice(b0).some((x) => /^Remove/.test(x.tur)));
    }
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: "ws://127.0.0.1:1" }, "obsAyar", 3000);
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, n, sh, kl, sz]) if (c) c.kapat();
  if (sahte) await sahte.kapat();
}
}

export async function bolum39() {
// 39 (Z8 Ek 2, karar 14.12): Kilitli cihaz ve OBS komutları. Kural: kilitli cihaz (Kilitli rolü ya da bilgisayarın kilidi) sadece
// kilitli sayfasındaki düğmeleri tetikler; sayfasında olmayan hiçbir OBS komutu geçmez (tanım işleri hiç). Bir bölüme kilitli cihaz o
// bölümün tetiklerini kullanır, tanım işi yapamaz. Sahte OBS (yazılır kip); sonunda kilitler ve OBS bağlantı ayarı geri alınır.
if (calis(39)) {
  const d = deneme(39, "Kilitli cihaz OBS komutları: sadece kilitli sayfasındaki düğmeler; bölüme kilitli cihaz tanım işi yapamaz");
  const OBS_PORT = PORT + 5, OYUN = "5c000001-0000-4000-8000-000000000001", MOLA = "5c000002-0000-4000-8000-000000000002", KAMERA = "a1000004-0000-4000-8000-000000000004";
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { d.kontrol("Sahte OBS açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  await pc.bekle((m) => m.tip === "ayarlar", 3000);
  // Kilitler: Kilitli rolündeki cihaz kilitSayfa'ya (sayfada "Mola sahnesi" düğmesi), Sahip cihaz (cIsikS) bilgisayarca kilitSayfa'ya,
  // Normal cihaz (cIsikN) OBS bölümüne
  const Vonce = kopya(await sunucuV());
  const V1 = kopya(Vonce);
  const ks = V1.sayfalar.find((x) => x.id === "kilitSayfa");
  if (!ks.dugmeler.some((x) => x.id === "dMola")) ks.dugmeler.push({ id: "dMola", gorev: { tur: "sahne", hedef: "Mola" } });
  const cihazAyarla = (id, ek) => { let c = V1.cihazlar.find((x) => x.id === id); if (!c) { c = { id, ad: id, tur: "telefon" }; V1.cihazlar.push(c); } Object.assign(c, ek); };
  cihazAyarla("cKilitli", { kilit: true, sayfalar: ["kilitSayfa"] });
  cihazAyarla("cIsikS", { kilit: true, sayfalar: ["kilitSayfa"] });
  cihazAyarla("cIsikN", { kilit: true, sayfalar: [], acilis: "bolum:obs" });
  const kv = await ayarKaydet(pc, V1);
  const kl = await girisYap("kilitli"), ks_ = await girisYap("isikSahip"), kb = await girisYap("isikNormal");
  d.kontrol("Kilitler kuruldu; Kilitli, sayfaya kilitli Sahip ve OBS bölümüne kilitli Normal girdi", !!pcHazir && !!kv && kv.tip === "ayarlarKaydedildi" && !!kl && !!ks_ && !!kb, kv ? kv.tip : "cevap yok");
  if (sahte && pcHazir && kl && ks_ && kb) {
    const pb = pc.gelen.length;
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: `ws://127.0.0.1:${OBS_PORT}` }, "obsAyar", 3000);
    const bagli = await pc.bekle((m) => m.tip === "obs" && m.durum === "bagli", 20000, pb);
    d.kontrol("OBS (sahte) bağlandı", !!bagli);
    const yazan = (bas) => sahte.ayrinti.slice(bas).filter((x) => !/^Get/.test(x.tur));
    if (bagli) {
      // Sayfasında olmayan OBS komutları (tetikleme ve tanım): hepsi ret, OBS'e yazılmaz
      const DISARI = [["sahne", { hedef: "Oyun" }], ["ogeGoster", { sahneUuid: OYUN, itemId: 1, acik: false }], ["ogeKilit", { sahneUuid: OYUN, itemId: 1, kilitli: true }],
        ["ogeSira", { sahneUuid: OYUN, itemId: 1, yon: 1 }], ["ogeSil", { sahneUuid: OYUN, itemId: 1 }], ["sahneAdi", { sahneUuid: MOLA, yeniAd: "Kilitten" }],
        ["sahneIcerikAyar", { sahneUuid: OYUN, ogeler: [] }], ["kaynakAyar", { kaynak: "Mikrofon", sesAyar: { db: -3 } }], ["kaynakAyarKaydet", { kaynakUuid: KAMERA, ad: "Kilit", ayar: {} }],
        ["ekranKaynagiSil", { ad: "Mola" }], ["kaynakEkle", { sahneUuid: MOLA, kaynakUuid: KAMERA }], ["sahneEkle", { ad: "Kilit sahnesi" }],
        ["kisayol", { hedef: "OBSBasic.StartStreaming" }], ["sanalKamera", {}], ["studyo", {}], ["sahneGoruntu", { sahneUuid: OYUN }]];
      for (const [ad, c] of [["Kilitli", kl], ["Sayfaya kilitli Sahip", ks_]]) {
        const b = sahte.ayrinti.length, gecen = [];
        for (const [tur, veri] of DISARI) { const r = await komut(c, tur, veri); if (!r || r.ok !== false) gecen.push(tur + (r ? "" : " (cevap yok)")); }
        d.kontrol(`${ad}: sayfasında olmayan OBS komutları (tetikleme, okuma, tanım) reddedildi; OBS'e yazılmadı`, !gecen.length && !yazan(b).length, gecen.concat(yazan(b).map((x) => "OBS:" + x.tur)).join(", "));
      }
      const b2 = sahte.ayrinti.length;
      const rm = await komut(kl, "sahne", { hedef: "Mola" });
      d.kontrol("Kilitli sayfasındaki OBS düğmesi (Mola sahnesi) çalışıyor", !!rm && rm.ok === true && yazan(b2).some((x) => x.tur === "SetCurrentProgramScene"), rm && (rm.hata || "tamam"));
      // OBS bölümüne kilitli Normal: bölümün tetikleri (sahneye geç, göster/gizle, anlık görüntü) çalışır; tanım işi ve bölüm dışı ret
      const b3 = sahte.ayrinti.length, gecmeyen = [];
      for (const [tur, veri] of [["sahne", { hedef: "Oyun", hedefUuid: OYUN }], ["ogeGoster", { sahneUuid: OYUN, itemId: 1, acik: true }], ["sahneGoruntu", { sahneUuid: OYUN }]]) {
        // anlık görüntüyü sahte OBS vermez (yazılır kipte resim yok): kilitten geçmesi yeter
        const r = await komut(kb, tur, veri); if (!r || (r.ok !== true && !(tur === "sahneGoruntu" && !/kilitli/i.test(r.hata || "")))) gecmeyen.push(tur + ": " + (r ? r.hata : "cevap yok"));
      }
      d.kontrol("OBS bölümüne kilitli cihaz: sahneye geç, göster/gizle, anlık görüntü çalışıyor", !gecmeyen.length, gecmeyen.join(", "));
      const b4 = sahte.ayrinti.length, gecen4 = [];
      for (const [tur, veri] of [["ogeSil", { sahneUuid: OYUN, itemId: 1 }], ["sahneAdi", { sahneUuid: MOLA, yeniAd: "Bolumden" }], ["ogeSira", { sahneUuid: OYUN, itemId: 1, yon: 1 }],
        ["kaynakEkle", { sahneUuid: MOLA, kaynakUuid: KAMERA }], ["yayin", {}], ["kisayol", { hedef: "OBSBasic.StartStreaming" }], ["kaynakAyar", { kaynak: "Mikrofon", sesAyar: { db: -3 } }], ["ekranKaynagiSil", { ad: "Mola" }]]) {
        const r = await komut(kb, tur, veri); if (!r || r.ok !== false) gecen4.push(tur);
      }
      d.kontrol("OBS bölümüne kilitli cihaz: tanım işleri ve bölüm dışı komutlar (yayın, kısayol, ses ayarı) reddedildi; OBS'e yazılmadı", !gecen4.length && !yazan(b4).length, gecen4.concat(yazan(b4).map((x) => "OBS:" + x.tur)).join(", "));
    }
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: "ws://127.0.0.1:1" }, "obsAyar", 3000);
  }
  const geri = await ayarKaydet(pc, Object.assign(kopya(await sunucuV()), { cihazlar: Vonce.cihazlar, sayfalar: Vonce.sayfalar }));
  d.kontrol("Kilitler geri alındı; sunucu ayakta", !!geri && geri.tip === "ayarlarKaydedildi" && !sunucuKapandi);
  for (const c of [pc, kl, ks_, kb]) if (c) c.kapat();
  if (sahte) await sahte.kapat();
}
}

export async function bolum40() {
// 40 (Z8, Kaynak ekle penceresi OBS'teki gibi): türün asıl seçimi (ekran, pencere, kamera, ses aygıtı) OBS'in listesinden.
// Kural: seçenek listesi tanım işidir (geçici kaynak açabilir); seçim değeri sadece OBS'in o kaynak için verdiği listeden, alan sadece
// bilinen asıl seçim adlarından; listede olmayan seçimde açılan kaynak silinir; pencere listesi ve dosya yolu telefona gitmez/telefondan
// gelmez. Sahte OBS (yazılır kip); sonunda OBS bağlantı ayarı geri alınır.
if (calis(40)) {
  const d = deneme(40, "Kaynak ekle seçenekleri (Z8): yetki, sadece OBS'in listesinden seçim, yarım kaynak kalmaz, pencere ve dosya sadece bilgisayarda");
  const OBS_PORT = PORT + 5, MOLA = "5c000002-0000-4000-8000-000000000002";
  const { sahteObsAc } = await import("./sahte-obs.mjs");
  let sahte = null;
  try { sahte = await sahteObsAc(OBS_PORT, { yazilir: true }); } catch (h) { d.kontrol("Sahte OBS açıldı", false, h.message); }
  const pc = baglan({ sifreli: false, host: "localhost" });
  await pc.acildi(); pc.gonder({ tip: "merhaba", yerel: YEREL });
  const pcHazir = await pc.bekle((m) => m.tip === "hosgeldin", 3000);
  const n = await girisYap("sohbetNormal"), sh = await girisYap(yazanSahip()), kl = await girisYap("kilitli"), sz = await girisYap("sahipSifresiz", { sifreli: false });
  d.kontrol("Bilgisayar, Normal, Sahip, Kilitli ve şifresiz Sahip girdi", !!pcHazir && !!n && !!sh && !!kl && !!sz);
  if (sahte && pcHazir && n && sh && kl && sz) {
    const pb = pc.gelen.length;
    const oa = await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: `ws://127.0.0.1:${OBS_PORT}` }, "obsAyar", 3000);
    const bagli = await pc.bekle((m) => m.tip === "obs" && m.durum === "bagli", 20000, pb);
    d.kontrol("OBS (sahte) bağlandı", !!oa && !!bagli);
    const yazan = (bas) => sahte.ayrinti.slice(bas).filter((x) => !/^Get/.test(x.tur));
    const ozet = (bas) => yazan(bas).map((x) => x.tur + " " + (x.veri.inputName || x.veri.inputKind || "")).join(", ");
    if (bagli) {
      // 1) Yetki: Normal, Kilitli, şifresiz Sahip seçenek listesini alamaz (geçici kaynak açtırabilirdi)
      const b1 = sahte.ayrinti.length, red = [];
      for (const [ad, c] of [["Normal", n], ["Kilitli", kl], ["Şifresiz Sahip", sz]]) {
        const r = await komut(c, "kaynakSecenekleri", { sahneUuid: MOLA, tur: "monitor_capture" });
        if (!r || r.ok !== false) red.push(`${ad}: ${r ? "kabul" : "cevap yok"}`);
      }
      d.kontrol("Normal, Kilitli ve şifresiz Sahip kaynak seçeneklerini alamaz; OBS'e yazılmadı", !red.length && !yazan(b1).length, red.join(", ") + ozet(b1));
      // 2) Var olan türden (kamera) liste: OBS'e hiçbir şey yazılmadan
      const b2 = sahte.ayrinti.length, r2 = await komut(pc, "kaynakSecenekleri", { sahneUuid: MOLA, tur: "dshow_input" });
      d.kontrol("Kamera listesi var olan kaynaktan okundu, OBS'e yazılmadı", !!r2 && r2.ok && r2.alan === "video_device_id" && (r2.liste || []).length === 2 && !yazan(b2).length,
        r2 && (r2.hata || JSON.stringify(r2).slice(0, 120)) + " " + ozet(b2));
      // 3) O türden kaynak yoksa: geçici kaynak gizli açılır, liste okunur, silinir; OBS'te iz kalmaz
      const b3 = sahte.ayrinti.length, r3 = await komut(pc, "kaynakSecenekleri", { sahneUuid: MOLA, tur: "monitor_capture" });
      const ol3 = yazan(b3).filter((x) => x.tur === "CreateInput"), sil3 = yazan(b3).filter((x) => x.tur === "RemoveInput");
      const l3 = await komut(pc, "kaynakListesi", {});
      d.kontrol("Ekran listesi geçici gizli kaynakla okundu, kaynak silindi, listede görünmüyor", !!r3 && r3.ok && r3.alan === "monitor_id" && (r3.liste || []).length === 2 &&
        ol3.length === 1 && ol3[0].veri.sceneItemEnabled === false && sil3.length === 1 && !!l3 && !(l3.liste || []).some((k) => /geçici/.test(k.ad)), (r3 && (r3.hata || "")) + " " + ozet(b3));
      // 4) Sahip (telefon): pencere listesi gelmez (başlıklar telefona gitmez), dosya alanı gelmez
      const r4 = await komut(sh, "kaynakSecenekleri", { sahneUuid: MOLA, tur: "window_capture" });
      const r4b = await komut(sh, "kaynakSecenekleri", { sahneUuid: MOLA, tur: "image_source" });
      d.kontrol("Sahip telefona pencere listesi ve dosya seçimi gitmedi", !!r4 && r4.ok && r4.liste === null && r4.uzak === true && !/Deneme Oyunu/.test(JSON.stringify(r4)) && !!r4b && r4b.ok && r4b.dosya === null,
        JSON.stringify(r4).slice(0, 120) + " | " + JSON.stringify(r4b).slice(0, 80));
      // 5) Bozuk seçim: bilinmeyen alan, yazı/sayı olmayan değer, aşırı uzun değer OBS'e hiç gitmeden ret
      const b5 = sahte.ayrinti.length, gecen5 = [];
      for (const secim of [{ alan: "url", deger: "http://kotu" }, { alan: "__proto__", deger: "x" }, { alan: "video_device_id", deger: { a: 1 } }, { alan: "video_device_id", deger: "x".repeat(2001) }, { alan: "video_device_id", deger: NaN }]) {
        const r = await komut(pc, "kaynakEkle", { sahneUuid: MOLA, tur: "dshow_input", ad: "SE40 bozuk", secim });
        if (!r || r.ok !== false) gecen5.push(JSON.stringify(secim).slice(0, 30));
      }
      d.kontrol("Bilinmeyen alan ya da bozuk değerli seçim reddedildi; OBS'e yazılmadı", !gecen5.length && !yazan(b5).length, gecen5.join(", ") + " " + ozet(b5));
      // 6) Listede olmayan ya da kapalı seçenek: kaynak açılsa da silinir, yarım kaynak kalmaz, hiç görünür olmaz
      const b6 = sahte.ayrinti.length, gecen6 = [];
      for (const deger of ["Uydurma kamera:x", "Kapali:x"]) {
        const r = await komut(pc, "kaynakEkle", { sahneUuid: MOLA, tur: "dshow_input", ad: "SE40 " + deger.slice(0, 6), secim: { alan: "video_device_id", deger } });
        if (!r || r.ok !== false) gecen6.push(deger);
      }
      const l6 = await komut(pc, "kaynakListesi", {});
      d.kontrol("Listede olmayan/kapalı seçim reddedildi; açılan kaynak silindi, görünür yapılmadı", !gecen6.length && !!l6 && !(l6.liste || []).some((k) => /^SE40/.test(k.ad)) &&
        !yazan(b6).some((x) => x.tur === "SetSceneItemEnabled" || x.tur === "SetInputSettings") && yazan(b6).filter((x) => x.tur === "CreateInput").length === yazan(b6).filter((x) => x.tur === "RemoveInput").length,
        gecen6.join(", ") + " " + ozet(b6));
      // 7) Telefondan pencere seçimi ve dosya yolu: OBS'e hiç gitmeden ret
      const b7 = sahte.ayrinti.length, gecen7 = [];
      for (const [tur, veri] of [["kaynakEkle", { sahneUuid: MOLA, tur: "window_capture", ad: "SE40 pencere", secim: { alan: "window", deger: "Deneme Oyunu:UnityWndClass:oyun.exe" } }],
        ["kaynakEkle", { sahneUuid: MOLA, tur: "image_source", ad: "SE40 resim", dosya: "C:\\Windows\\win.ini" }]]) {
        const r = await komut(sh, tur, veri); if (!r || r.ok !== false) gecen7.push(veri.tur);
      }
      d.kontrol("Sahip telefondan pencere seçemez, dosya yolu veremez; OBS'e yazılmadı", !gecen7.length && !yazan(b7).length, gecen7.join(", ") + " " + ozet(b7));
      // 8) Bilgisayarda bile bozuk dosya yolu (ağ yolu, göreli, denetim karakteri, dosya istemeyen tür) ret
      const b8 = sahte.ayrinti.length, gecen8 = [];
      for (const [tur, dosya] of [["image_source", "\\\\sunucu\\pay\\a.png"], ["image_source", "resim.png"], ["image_source", "C:\\a\nb.png"], ["color_source_v3", "C:\\a.png"], ["image_source", 42]]) {
        const r = await komut(pc, "kaynakEkle", { sahneUuid: MOLA, tur, ad: "SE40 dosya", dosya });
        if (!r || r.ok !== false) gecen8.push(tur + " " + JSON.stringify(dosya).slice(0, 20));
      }
      d.kontrol("Bozuk dosya yolu ya da dosya istemeyen türde dosya reddedildi; OBS'e yazılmadı", !gecen8.length && !yazan(b8).length, gecen8.join(", ") + " " + ozet(b8));
      // 9) Doğru yol: bilgisayar kamerayı listeden seçerek ekler; değer OBS'in listesindeki değer, sonra görünür olur. Sahip de kamera seçebilir.
      const b9 = sahte.ayrinti.length, KAM = "USB Kamera:\\\\?\\usb#vid_0001";
      const r9 = await komut(pc, "kaynakEkle", { sahneUuid: MOLA, tur: "dshow_input", ad: "SE40 Kamera", secim: { alan: "video_device_id", deger: KAM } });
      const y9 = yazan(b9), ay9 = y9.find((x) => x.tur === "SetInputSettings");
      const r9b = await komut(sh, "kaynakEkle", { sahneUuid: MOLA, tur: "dshow_input", ad: "SE40 Sahip kamera", secim: { alan: "video_device_id", deger: KAM } });
      d.kontrol("Bilgisayar ve Sahip listeden kamera seçerek ekledi (gizli açıldı, seçim yazıldı, sonra görünür oldu)", !!r9 && r9.ok && !!r9.kaynakUuid && !!r9b && r9b.ok &&
        y9[0] && y9[0].tur === "CreateInput" && y9[0].veri.sceneItemEnabled === false && !!ay9 && ay9.veri.inputSettings.video_device_id === KAM && y9.some((x) => x.tur === "SetSceneItemEnabled" && x.veri.sceneItemEnabled === true),
        [r9 && (r9.hata || "tamam"), r9b && (r9b.hata || "tamam")].join(" | ") + " " + ozet(b9));
    }
    await istek(pc, { tip: "obsAyarKaydet", otomatik: false, adres: "ws://127.0.0.1:1" }, "obsAyar", 3000);
    d.kontrol("Sunucu ayakta", !sunucuKapandi);
  }
  for (const c of [pc, n, sh, kl, sz]) if (c) c.kapat();
  if (sahte) await sahte.kapat();
}
}
