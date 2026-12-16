// Güvenlik denetimi, bölüm 1-3b: HTTP, WebSocket bağlantısı, kimlik ve eşleştirme.
// Yürütücü: guvenlik-denetim.mjs.
import fs from "node:fs";
import path from "node:path";
import { KOK, PORT, bekle, grupAyarla, sonuc, baslik, AG, istek, hamIstek, wsAc, girisYap, yerelAc, eslestir, K } from "./guvenlik-ortak.mjs";

// ---------------------------------------------------------------- 1. HTTP
async function httpDenemeleri() {
  baslik("1. HTTP");
  const yabanci = await istek({ yol: "/", host: "kotu.ornek.com" });
  sonuc("Yabancı adla (Host) gelen istek 403", yabanci.durum === 403, String(yabanci.durum));
  const post = await istek({ yol: "/", yontem: "POST" });
  sonuc("POST 405", post.durum === 405, String(post.durum));
  const put = await istek({ yol: "/", yontem: "PUT" });
  sonuc("PUT 405", put.durum === 405, String(put.durum));
  for (const y of ["/%2e%2e/package.json", "/..%5cpackage.json", "/..%2f..%2fpackage.json", "/index.html%00.js", "/index.html::$DATA", "/mevcut/..%5c..%5cpackage.json"]) {
    const d = await hamIstek(`GET ${y} HTTP/1.1`);
    sonuc(`Yol kaçırma reddedildi: ${y}`, d === 400 || d === 403 || d === 404, String(d));
  }
  const ana = await istek({ yol: "/index.html" });
  const b = ana.basliklar;
  sonuc("Arayüzde CSP var", /script-src 'self'/.test(b["content-security-policy"] || ""), b["content-security-policy"] ? "" : "yok");
  sonuc("CSP object-src 'none' ve frame-ancestors 'self'", /object-src 'none'/.test(b["content-security-policy"] || "") && /frame-ancestors 'self'/.test(b["content-security-policy"] || ""));
  sonuc("X-Frame-Options SAMEORIGIN", b["x-frame-options"] === "SAMEORIGIN");
  sonuc("X-Content-Type-Options nosniff", b["x-content-type-options"] === "nosniff");
  sonuc("Referrer-Policy no-referrer", b["referrer-policy"] === "no-referrer");
  // mevcut/ (OBS ekran sayfaları): CSP (O2)
  const ekranlar = fs.readdirSync(path.join(KOK, "mevcut")).filter((d) => d.endsWith(".html"));
  let eksik = [];
  for (const d of ekranlar) {
    const e = await istek({ yol: "/mevcut/" + d });
    const csp = e.basliklar["content-security-policy"] || "";
    if (e.durum !== 200 || !/script-src 'self'/.test(csp) || /unsafe-eval/.test(csp) || !/object-src 'none'/.test(csp)) eksik.push(d);
  }
  sonuc(`OBS ekran sayfalarında CSP (${ekranlar.length} sayfa)`, ekranlar.length > 0 && !eksik.length, eksik.join(", "));
  if (AG) {
    const v = await istek({ yol: "/vitrin.html", adres: AG });
    sonuc("Vitrin uzaktan 403", v.durum === 403, String(v.durum));
    const q = await istek({ yol: "/eslestirme-qr.svg", adres: AG });
    sonuc("Eşleştirme QR'ı uzaktan 403", q.durum === 403, String(q.durum));
    const k = await istek({ yol: "/", adres: AG });
    sonuc("Şifresiz adresten uygulama kurulum sayfasına yönlenir", k.durum === 302 && /kurulum\.html/.test(k.basliklar.location || ""), String(k.durum));
  } else for (const a of ["Vitrin uzaktan 403", "Eşleştirme QR'ı uzaktan 403", "Şifresiz adresten kurulum sayfasına yönlenir"]) sonuc(a, null, "ev ağı adresi yok");
}

// ---------------------------------------------------------------- 2. WebSocket bağlantısı
async function wsDenemeleri() {
  baslik("2. WebSocket bağlantısı");
  let c = wsAc({ origin: "http://kotu.ornek.com" });
  sonuc("Yabancı Origin reddedilir", !(await c.ac()));
  c = wsAc({ host: "kotu.ornek.com:" + PORT, origin: "http://kotu.ornek.com:" + PORT });
  sonuc("Yabancı Host reddedilir", !(await c.ac()));
  c = wsAc({ yol: "/baska" });
  sonuc("/ws dışındaki yol reddedilir", !(await c.ac()));
  // O2: Origin göndermeyen yerel bağlantı (tarayıcı olmayan bir program) reddedilir
  c = wsAc({ origin: false });
  sonuc("Origin'siz yerel bağlantı reddedilir", !(await c.ac()));
  c = await yerelAc();
  sonuc("Yerel belirteçli yerel bağlantı (Electron penceresi) bilgisayar sayılır", !!(c.hosgeldin && c.hosgeldin.yerel));
  c.kapat();
  // S4: Origin taklidi yapan yerel program belirteç bilmeden bilgisayar sayılmaz
  c = await girisYap({});
  sonuc("Belirteçsiz yerel bağlantı (Origin taklidi) bilgisayar sayılmaz", !c.hosgeldin);
  c.kapat();
  // OBS ekran sayfası rolü
  c = await girisYap({}, { tip: "merhaba", rol: "ekran" });
  const ekranAyar = await c.bekle((m) => m.tip === "ayarlar", 1500);
  c.gonder({ tip: "ayarlarKaydet", V: { sayfalar: [] } });
  c.gonder({ tip: "komut", id: 1, tur: "makro", veri: { id: "yok" } });
  const ekranCevap = await c.bekle((m) => m.tip === "ayarlarKaydedildi" || m.tip === "sonuc", 600);
  sonuc("Ekran rolü ayar alır, komut/ayar gönderemez", !!ekranAyar && !ekranCevap);
  c.kapat();

  if (!AG) { sonuc("Uzak bağlantı denemeleri", null, "ev ağı adresi yok"); return; }
  // Giriş yapmamış bağlantı: küçük mesaj sınırı (kimlik doğrulanana kadar)
  c = wsAc({ adres: AG }); await c.ac();
  c.gonder(JSON.stringify({ tip: "merhaba", x: "a".repeat(3000) }));
  sonuc("Girişsiz 3 KB mesaj bağlantıyı koparır", await c.kapanis(1500));
  c = wsAc({ adres: AG }); await c.ac();
  c.gonder("a".repeat(64 * 1024));
  sonuc("Girişsiz 64 KB mesaj bağlantıyı koparır (sınır alınmadan önce)", await c.kapanis(1500));
  c = wsAc({ adres: AG }); await c.ac();
  for (let i = 0; i < 12; i++) c.gonder(JSON.stringify({ tip: "bilinmeyen", x: "a".repeat(1900) }));
  sonuc("Girişsiz bağlantı küçük mesajlarla da toplam 16 KB'ı geçemez", await c.kapanis(1500));
  // Aynı adresten en fazla 3 girişsiz bağlantı; fazlasında en eskisi kesilir (S8)
  const yigin = [];
  for (let i = 0; i < 7; i++) { const x = wsAc({ adres: AG }); yigin.push(x); await x.ac(); }
  await bekle(300);
  sonuc("Aynı adresten 7 girişsiz bağlantıdan en eski 4'ü kapatılır, en yenisi açık", yigin.filter((x) => x.kapandi).length >= 4 && !yigin[6].kapandi, yigin.filter((x) => x.kapandi).length + " kapandı");
  for (const x of yigin) x.kapat();
  await bekle(200);
  // Kimlik göstermeyen bağlantı 3 sn'de kapanır (paralel bekler)
  c = wsAc({ adres: AG }); await c.ac();
  wsDenemeleri.onSn = c;
}
async function onSaniyeSonucu() {
  const c = wsDenemeleri.onSn;
  if (!c) return;
  grupAyarla("2. WebSocket bağlantısı");
  sonuc("Kimlik göstermeyen bağlantı 3 sn'de kapanır", await c.kapanis(5000));
}

// ---------------------------------------------------------------- 3. Kimlik ve eşleştirme (Y1)
async function kimlikDenemeleri() {
  baslik("3. Kimlik ve eşleştirme");
  K.yerel = await yerelAc();
  sonuc("Bilgisayar (yerel belirteçle) anahtarsız girer", !!(K.yerel.hosgeldin && K.yerel.hosgeldin.yerel));
  if (!AG) { sonuc("Eşleştirme denemeleri", null, "ev ağı adresi yok"); return; }

  // QR adresi: kod sunucuya giden kısımda değil (# sonrası)
  K.yerel.gonder({ tip: "eslestirmeAdresi" });
  const a = await K.yerel.bekle((m) => m.tip === "eslestirmeAdresi");
  sonuc("QR adresinde kod '#' sonrasında (ağda görünmez)", !!a && /#eslestir=/.test(a.adres) && !/\?eslestir=/.test(a.adres), a && a.adres);

  // Şifreli eşleşme + bilgisayar onayı
  const s1 = await eslestir(K.yerel, { guvenli: true });
  sonuc("Doğru kod anahtarı hemen vermez, onay bekler", !!s1.ilk && s1.ilk.tip === "eslesmeBekliyor", s1.ilk && s1.ilk.tip);
  sonuc("Bilgisayara onay isteği gelir", !!s1.onay && typeof s1.onay.no === "string" && s1.onay.sifresiz === false);
  sonuc("'İzin ver' sonrası anahtar ve giriş", !!s1.anahtar && !!s1.hosgeldin && s1.hosgeldin.sifresiz === false);
  K.anahtarSifreli = s1.anahtar;
  if (s1.istemci) s1.istemci.kapat();

  // Kod tek kullanımlık: aynı kod ikinci kez işe yaramaz
  const tekrar = wsAc({ guvenli: true, adres: AG }); await tekrar.ac();
  const eskiKod = /#eslestir=([A-Z0-9]+)/.exec(a.adres)[1];
  tekrar.gonder({ tip: "eslestir", kod: eskiKod, ad: "x" });
  const t = await tekrar.bekle((m) => m.tip === "red" || m.tip === "eslesmeBekliyor", 1500);
  sonuc("Kullanılmış kod reddedilir", !!t && t.tip === "red");
  tekrar.kapat();

  // Reddet: anahtar yok
  const s2 = await eslestir(K.yerel, { guvenli: true, karar: false });
  sonuc("'Reddet' sonrası anahtar verilmez", !!s2.onay && !s2.anahtar);
  const bitti = await K.yerel.bekle((m) => m.tip === "eslesmeOnayBitti" && s2.onay && m.no === s2.onay.no, 1000);
  sonuc("Karar verilince onay kutusu bütün bilgisayar pencerelerinde kapanır", !!bitti);

  // Uzaktaki (eşleşmiş, şifreli) cihaz onay veremez
  const s3 = await eslestir(K.yerel, { guvenli: true, kapatmadanOnce: true });
  const uzak = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  if (s3.onay) uzak.gonder({ tip: "eslesmeKarar", no: s3.onay.no, izin: true });
  const izinsiz = s3.istemci ? await s3.istemci.bekle((m) => m.tip === "anahtar", 800) : null;
  sonuc("Telefondan eşleşme onayı verilemez", !!s3.onay && !izinsiz);
  // Beklerken bağlantısı kopan cihaz: onay düşer
  if (s3.istemci) s3.istemci.kapat();
  const dustu = s3.onay ? await K.yerel.bekle((m) => m.tip === "eslesmeOnayBitti" && m.no === s3.onay.no, 1500) : null;
  sonuc("Beklerken kopan cihazın onay isteği düşer", !!dustu);
  uzak.kapat();

  // Şifresiz eşleşme: cihaz "şifresiz" işaretli
  const s4 = await eslestir(K.yerel, { guvenli: false });
  sonuc("Şifresiz eşleşmede onay isteği 'şifresiz' der", !!s4.onay && s4.onay.sifresiz === true);
  sonuc("Şifresiz eşleşen cihaz işaretli girer", !!s4.hosgeldin && s4.hosgeldin.sifresiz === true);
  K.anahtarSifresiz = s4.anahtar;
  if (s4.istemci) s4.istemci.kapat();
  K.yerel.gonder({ tip: "cihazListesi" });
  const liste = await K.yerel.bekle((m) => m.tip === "cihazListesi" && m.liste.some((x) => x.sifresiz), 1500, false);
  sonuc("Cihazlar listesinde 'şifresiz' görünür", !!liste);
  K.yerel.gonder({ tip: "kendiniDene", istek: 77 });
  const rapor = await K.yerel.bekle((m) => m.tip === "deneSonuc" && m.istek === 77, 15000, false);
  const satir = rapor && JSON.stringify(rapor).includes("Şifresiz işaretli cihaz") && JSON.stringify(rapor).includes("OBS bağlantısı");
  sonuc("Kendini dene raporunda güvenlik özeti var", !!satir);
  // Z4 R-1: Cihazlar bölümü hata vermemeli; bağlı telefon satırı (şifresiz sayısıyla) gelmeli
  const cih = rapor && Array.isArray(rapor.liste) ? rapor.liste.filter((x) => x.grup === "Cihazlar") : [];
  sonuc("Kendi denetim Cihazlar bölümü hata vermiyor", cih.length >= 3 && cih.every((x) => x.durum !== "hata")
    && cih.some((x) => x.ad === "Şu an bağlı telefon/tablet"), JSON.stringify(cih));

  // Uzak kimlikler (yetki matrisi için)
  K.sifreli = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  K.sifresiz = await girisYap({ guvenli: false, adres: AG, anahtar: K.anahtarSifresiz });
  K.sifresizWss = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifresiz });
  sonuc("Şifreli cihaz anahtarla girer", !!K.sifreli.hosgeldin && !K.sifreli.hosgeldin.yerel && K.sifreli.hosgeldin.sifresiz === false);
  sonuc("Şifresiz işaretli cihaz şifreli bağlantıda da işaretli kalır", !!K.sifresizWss.hosgeldin && K.sifresizWss.hosgeldin.sifresiz === true);
  K.sifresizWss.gonder({ tip: "komut", id: 7, tur: "makro", veri: { id: "yok" } });
  const mk = await K.sifresizWss.bekle((m) => m.tip === "sonuc" && m.id === 7);
  sonuc("Şifresiz işaretli cihaz şifreli bağlantıdan tetikleyemez", !!mk && mk.ok === false && /şifreli/i.test(mk.hata || ""), mk && mk.hata);
  K.sifresizWss.kapat();
}

// Sona bırakılanlar: yanlış kod sınırı (adresi 10 dk bekletir) ve cihaz iptali
async function kimlikSonDenemeleri() {
  baslik("3b. Kimlik: yanlış kod ve iptal");
  if (!AG) return sonuc("Yanlış kod ve iptal", null, "ev ağı adresi yok");
  let son = null;
  for (let i = 0; i < 6; i++) {
    const c = wsAc({ adres: AG }); await c.ac();
    c.gonder({ tip: "eslestir", kod: "YANLIS22", ad: "x" });
    son = await c.bekle((m) => m.tip === "red", 1500);
    c.kapat();
  }
  sonuc("5 yanlış koddan sonra adres bekletilir", !!son && /çok fazla/i.test(son.sebep || ""), son && son.sebep);
  // İptal: açık bağlantı kapanır, anahtar artık geçmez
  K.yerel.gonder({ tip: "cihazListesi" });
  const l = await K.yerel.bekle((m) => m.tip === "cihazListesi", 1500, false);
  const sifreliId = K.sifreli && K.sifreli.hosgeldin && K.sifreli.hosgeldin.cihaz.id;
  if (!l || !sifreliId) return sonuc("İptal edilen cihaz", false, "liste alınamadı");
  K.yerel.gonder({ tip: "cihazIptal", id: sifreliId });
  sonuc("İptal edilen cihazın bağlantısı kapanır", await K.sifreli.kapanis(2000));
  const tekrar = await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli });
  sonuc("İptal edilen anahtar reddedilir", !tekrar.hosgeldin);
  tekrar.kapat();
}

export { httpDenemeleri, wsDenemeleri, onSaniyeSonucu, kimlikDenemeleri, kimlikSonDenemeleri };
