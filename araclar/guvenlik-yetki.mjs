// Güvenlik denetimi, bölüm 4-4c: yetki matrisi (yeni mesaj tipinin YETKI satırı burada), kuru kip, "Cihazı dene".
// Yürütücü: guvenlik-denetim.mjs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { SUNUCU, bekle, sonuc, baslik, AG, VERI, sunucuCikti, YEREL, kayitOku, girisYap, yerelAc, K } from "./guvenlik-ortak.mjs";

// ---------------------------------------------------------------- 4. Yetki matrisi
// kim: "yerel" (sadece bilgisayar) · "tanim" (bilgisayar ya da Sahip cihaz, tanimYazabilir; buradaki deneme telefonları Normal olduğu
// için matriste "yerel" gibi denenir, Sahip saldiri-denemesi'nde) · "sifreli" (bilgisayar ya da şifreli, "şifresiz" işaretsiz cihaz) · "herkes" (giriş yapmış herkes)
// yuk: zararsız yük (olmayan kimlikler; tuş gitmez). cevap: kabulde beklenen cevap tipi (yoksa sessiz kabul; red kayıttan/cevaptan anlaşılır)
const YETKI = {
  // --- komutlar.js (ve baglanti.js) ---
  ayarlarKaydet: { kim: "sifreli", ozel: true },
  cihazModel: { kim: "herkes", yuk: { model: "Deneme" }, sessiz: true },
  durus: { kim: "herkes", yuk: { durum: "dikey" }, sessiz: true },
  cihazListesi: { kim: "yerel", cevap: "cihazListesi" },
  cihazIptal: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "cihazListesi" },
  sertifikaGecisBitir: { kim: "yerel", cevap: "cihazListesi" }, // V: sertifika geçişini bitirmek sadece bilgisayardan
  ayarGecmisi: { kim: "yerel", cevap: "ayarGecmisi" }, // "yerel": deneme telefonları Normal; Sahip de kullanır
  ayarGeriAl: { kim: "yerel", yuk: { no: "olmayan" }, cevap: "ayarGecmisiSonuc" },
  cihazRol: { kim: "yerel", yuk: { id: "olmayan", rol: "normal" }, cevap: "cihazRolSonuc" }, // "yerel": deneme telefonları Normal; Sahip de düşürebilir
  cihazGoster: { kim: "yerel", yuk: { id: "olmayan", goster: "hepsi" }, cevap: "cihazRolSonuc" }, // "Bu cihaz ne göstersin" (CC): "yerel": deneme telefonları Normal; Sahip başka cihaza yazar (10g)
  eslesmeKarar: { kim: "yerel", ozel: true }, // 3. bölümde: telefondan onay verilemez
  obsAyar: { kim: "yerel", cevap: "obsAyar" },
  obsAyarKaydet: { kim: "yerel", yuk: { otomatik: false, adres: "ws://127.0.0.1:1" }, cevap: "obsAyar" },
  obsBirlikteAc: { kim: "yerel", yuk: { acik: false }, cevap: "obsAyar" },
  eslestirmeAdresi: { kim: "yerel", cevap: "eslestirmeAdresi" },
  makrolarKaydet: { kim: "yerel", yuk: { liste: [], kontroller: [] }, cevap: "makroKayitSonuc", ozel: true },
  makroSesListesi: { kim: "yerel", cevap: "makroSesListesi" },
  makroProgramListesi: { kim: "yerel", cevap: "makroProgramListesi" }, // "yerel": deneme telefonları Normal; Sahip de ister
  otomasyonTanimKaydet: { kim: "yerel", ozel: true },
  kisayolProgramlari: { kim: "yerel", cevap: "kisayolProgramlari" },
  kisayolListesi: { kim: "yerel", yuk: { id: "olmayan" }, cevap: ["kisayolListesi", "kisayolHata"] },
  sahneBilgi: { kim: "yerel", cevap: "sahneBilgi" },
  // K (kendi sahne şablonu): yazma/silme ve şablondan sahne kurma bilgisayar ya da Sahip ("tanim"; Sahip, kapalı OBS bölümü,
  // sıklık ve kilit saldiri-denemesi 23'te)
  sahneOlustur: { kim: "tanim", yuk: { sablon: "olmayan", ad: "x" }, cevap: "sahneOlusturSonuc" },
  sahneSablonKaydet: { kim: "tanim", yuk: { sablon: { ad: "Yetki matrisi", kutular: [{ x: 0, y: 0, w: 0.5, h: 0.5, tur: "kamera" }] } }, cevap: "sahneSablonSonuc" },
  sahneSablonSil: { kim: "tanim", yuk: { id: "olmayan" }, cevap: "sahneSablonSonuc" },
  kendiniDene: { kim: "yerel", cevap: "deneSonuc" },
  testBotu: { kim: "yerel", yuk: { islem: "temizle" }, cevap: "testBotuSonuc" }, // KT Parça 2: OBS'e yazan deneme sadece bilgisayardan (Sahip saldiri-denemesi 50'de)
  sayacKaydet: { kim: "yerel", ozel: true },
  // --- yedek.js (6b) ---
  yedekDurum: { kim: "yerel", cevap: ["yedekDurum", "yedekSonuc"] },
  yedekIndir: { kim: "yerel", cevap: ["yedekDosya", "yedekSonuc"] },
  yedekYukle: { kim: "yerel", yuk: { parca: 0, toplam: 1, veri: "" }, cevap: "yedekSonuc" },
  yedekGeriDon: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "yedekSonuc" },
  // --- ilk açılış (gold 13; komutlar.js + ilk-acilis.js, yedek.js): üçü de sadece bilgisayarın kendisi (ws.yerel; deneme bağlantısı da
  // değil). "ozel": yerelden kabul bilgisayarın verisine/OBS'e dokunur; ret Normal, Sahip, Kilitli ve şifresizden yetkiDenemeleri'nde
  // davranışla (cevap + dosya) ayrıca sınanır. Bilgisayardan "Verileri sıfırla" ve "OBS'i bağla" saldiri-denemesi 46'da.
  verileriSifirla: { kim: "yerel", ozel: true },
  karsilamaBitti: { kim: "yerel", ozel: true },
  obsBagla: { kim: "yerel", ozel: true },
  agAyariAc: { kim: "yerel", cevap: "agDurumu" }, // YD A2: Windows ağ ayarını açar (sabit adres; kuru çalışmada açılmaz)
  surumIste: { kim: "yerel", cevap: "surumDurumu" }, // YD C: "yeni sürüm var" durumu ve anahtarı (surum-bildirimi.js)
  surumAyar: { kim: "yerel", yuk: { acik: true }, cevap: "surumDurumu" },
  // --- sorun-bildir.js (8b): rapor sadece bilgisayara gider; dosyayı programın penceresi kaydeder ---
  sorunRapor: { kim: "yerel", cevap: "sorunRapor" },
  guvenlikRaporu: { kim: "yerel", cevap: "guvenlikRaporu" }, // V §8: güvenlik raporu sadece bilgisayardan
  // --- listeler.js (yayın listeleri / Görevler) ---
  listeKaydet: { kim: "yerel", ozel: true },
  listeMadde: { kim: "yerel", yuk: { liste: "olmayan", islem: "ekle", yazi: "x" }, cevap: "listeMaddeSonuc" },
  // --- yayin-ekranlari.js (bilgi bantları + ilerleme çubukları, O10b) ---
  yayinEkranKaydet: { kim: "yerel", ozel: true },
  // --- topuz.js (sanal topuz profilleri, O6) ---
  topuzKaydet: { kim: "yerel", ozel: true },
  // Topuz 2: profili sabitleme bilgisayar ya da Sahip ("tanim"; Sahip kabulü ve Normal reddi saldiri-denemesi 28'de)
  topuzSabitle: { kim: "tanim", yuk: { profil: "olmayan" }, cevap: "topuzSabitSonuc" },
  kontrol: { kim: "sifreli", yuk: { id: "olmayan", yon: 1, adim: 1 }, sessiz: true },
  dokunmatik: { kim: "sifreli", yuk: { id: "olmayan", dx: 0, dy: 0 }, sessiz: true },
  // E/E2: boş yazı (kabul edilse de tuş gitmez: "bu yazı gönderilemez" cevabı izin kapısının geçildiğini gösterir). "sifreli": matristen
  // önce bilgisayar bu Normal cihaza klavye izni verir (izinsiz hali yetkiDenemeleri'nde ayrıca reddedilir); şifresizden ret
  klavye: { kim: "sifreli", yuk: { y: "" }, cevap: "klavyeSonuc" },
  cihazKlavye: { kim: "yerel", yuk: { id: "olmayan", acik: true }, cevap: "cihazRolSonuc" }, // E2: klavye izni sadece bilgisayardan (Sahip de veremez)
  komut: { kim: "sifreli", ozel: true },
  // --- programlar.js ---
  programTanimKaydet: { kim: "yerel", ozel: true },
  modSec: { kim: "sifreli", yuk: { id: "olmayan" }, cevap: "modSecSonuc" },
  ondekiSor: { kim: "yerel", cevap: "ondekiCevap" },
  programListesi: { kim: "yerel", cevap: "programListesi" },
  programCoz: { kim: "yerel", yuk: { yol: "C:\\yok\\yok.exe" }, cevap: "programCozSonuc" },
  programKontrol: { kim: "yerel", yuk: { yol: "C:\\yok\\yok.exe" }, cevap: "programKontrol" },
  programSimgesi: { kim: "yerel", yuk: { yol: "C:\\yok\\yok.exe" }, cevap: "programSimgesi" },
  oyunSor: { kim: "sifreli", cevap: "makroOyun" },
  gecisListesi: { kim: "sifreli", cevap: "gecisListesi" },
  gecisSec: { kim: "sifreli", yuk: { id: -1 }, cevap: "gecisSonuc" },
  gecisPencere: { kim: "sifreli", yuk: { id: -1 }, cevap: "gecisPencereSonuc" },
  baslatKaydet: { kim: "yerel", ozel: true },
  monitorOzeti: { kim: "yerel", cevap: "monitorOzeti" },
  tarayiciListesi: { kim: "yerel", cevap: "tarayiciListesi" },
  // --- yonetici.js ---
  yoneticiIslem: { kim: "sifreli", yuk: { islem: "yok", hedef: "olmayan" }, cevap: "yoneticiSonuc" },
  yoneticiListe: { kim: "sifreli", sessiz: true },
  panelDurum: { kim: "herkes", yuk: { sayfa: "olmayan" }, sessiz: true },
  // --- mikser.js ---
  mikserIste: { kim: "herkes", sessiz: true },
  mikserAc: { kim: "herkes", sessiz: true },
  mikserKapat: { kim: "herkes", sessiz: true },
  mikserSes: { kim: "sifreli", yuk: { ad: "olmayan", deger: 0.5 }, sessiz: true },
  mikserSessiz: { kim: "sifreli", yuk: { ad: "olmayan", sessiz: false }, sessiz: true },
  mikserIsaret: { kim: "yerel", yuk: { ad: "olmayan", grup: "oyun" }, sessiz: true },
  mikserUyariAyar: { kim: "yerel", yuk: { acik: false }, sessiz: true },
  // --- medya.js ---
  medyaIste: { kim: "herkes", sessiz: true },
  // --- voicemeeter.js (4b) ---
  vmIste: { kim: "herkes", cevap: "vm" },
  vmIslem: { kim: "sifreli", yuk: { islem: { islem: "sessiz", kanal: "giris", no: 0 } }, sessiz: true },
  vmAyarEkle: { kim: "yerel", yuk: { yol: "C:\\yok\\yok.xml" }, cevap: "vmRed" },
  vmAyarSil: { kim: "yerel", yuk: { id: "olmayan" }, sessiz: true },
  // --- widgetlar.js (5. görev çubuğu): sadece okuma; veri bilgisayara ve şifreli bağlantıya ---
  widgetIste: { kim: "sifreli", yuk: { ids: ["cpu"] }, sessiz: true },
  // --- pencereler.js (Pencereler paneli, L): öne getir / taşı / Başlat'tan aç; olmayan kimlik ("liste eskidi" cevabı = kabul, iş yok) ---
  pencereIslem: { kim: "sifreli", yuk: { islem: "one", id: "olmayan" }, cevap: "pencereSonuc" },
  // --- klasor-dugmeleri.js (klasörden düğme, DK Ek 2): klasör gösterme, liste, onay SADECE bilgisayardan (olmayan klasör: kabul, iş yok) ---
  klasorDurum: { kim: "yerel", cevap: "klasorListe" },
  klasorSec: { kim: "yerel", yuk: { yol: "C:\\yongastream-olmayan-klasor" }, cevap: "klasorListe" },
  klasorOnayla: { kim: "yerel", yuk: { ekle: [], cikar: [] }, cevap: "klasorListe" },
  // --- yonga-kutuphanesi.js (Yonga Kütüphanesi, DK Ek 3): liste ve dosya bilgisayar + Sahip ("yerel": deneme telefonları Normal; Sahip saldiri-denemesi 29),
  //     "Klasörü aç" sadece bilgisayar (olmayan kimlik: kabul, dosya yok) ---
  kutuphaneListe: { kim: "yerel", yuk: { tur: "gorsel" }, cevap: "kutuphaneListe" },
  kutuphaneDosya: { kim: "yerel", yuk: { id: "olmayanKimlik0000" }, cevap: "kutuphaneDosya" },
  kutuphaneAc: { kim: "yerel", cevap: "kutuphaneAc" },
  // --- baglantilar.js (bağlantı merkezi, X): durum herkese; aç/kapa ve bağlantı bilgisi sadece bilgisayardan ---
  baglantiIste: { kim: "herkes", cevap: "baglantilar" },
  baglantiAc: { kim: "yerel", yuk: { id: "olmayan", acik: false }, cevap: "baglantiSonuc" },
  baglantiSir: { kim: "yerel", yuk: { id: "olmayan", alan: "jeton", deger: "x" }, cevap: "baglantiSonuc" },
  baglantiSirSil: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "baglantiSonuc" },
  // kodla giriş (PB): başlatma, vazgeçme ve çıkış sadece bilgisayardan (kısa kod da sadece bilgisayara gider)
  baglantiGiris: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "baglantiSonuc" },
  baglantiGirisVazgec: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "baglantiSonuc" },
  baglantiCikis: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "baglantiSonuc" },
  // --- sohbet.js (Sohbet akışı, PB 2. parça): sadece okuma; herkes cevap alır ama satırlar sadece bilgisayara ve şifreli, kilitsiz,
  //     Sohbet bölümü açık cihaza (öbürlerine boş liste; davranışı saldiri-denemesi 33 ölçer). Yazma isteği yoktur. ---
  sohbetIste: { kim: "herkes", cevap: "sohbet" },
  // yayın önizlemesi (PB 7): oynatıcı listesi aynı alıcılara (öbürlerine boş liste; davranışı saldiri-denemesi 45 ölçer)
  onizlemeIste: { kim: "herkes", cevap: "onizleme" },
  // --- olay-bildirim.js (olay bildirimleri, PB 4a): ayar bilgisayara ve şifreli, kilitsiz cihaza (KU 2; Kilitli saldiri-denemesi 57); değiştirmek tanım yazabilen cihaz ("yerel": deneme telefonları Normal; Sahip saldiri-denemesi 35) ---
  olayBildirimIste: { kim: "sifreli", cevap: "olayBildirim" },
  olayBildirimAyar: { kim: "yerel", yuk: { ayar: { takip: true } }, cevap: "olayBildirimSonuc" },
  // --- sohbet-komutlari.js (sohbet komutları, PB 5b): liste bilgisayara ve şifreli, kilitsiz cihaza (KU 2; Kilitli saldiri-denemesi 57); yazmak tanım yazabilen cihaz ("yerel": deneme telefonları Normal; Sahip saldiri-denemesi 43) ---
  sohbetKomutIste: { kim: "sifreli", cevap: "sohbetKomutlari" },
  sohbetKomutKaydet: { kim: "yerel", yuk: { liste: [] }, cevap: "sohbetKomutSonuc" },
  // --- uyarilar.js (yayına giden uyarı ekranı, PB 4b): durum herkese (yayındaki uyarı sadece Sohbet'i alabilene); tanım ve Dene bilgisayar/Sahip ---
  uyariIste: { kim: "herkes", cevap: "uyariDurum" },
  uyariKaydet: { kim: "yerel", yuk: { tanim: {} }, cevap: "uyariSonuc" },
  uyariDene: { kim: "yerel", yuk: { tur: "takip" }, cevap: "uyariSonuc" },
  // --- foto-klip.js (foto ve klip, T): durum herkese; ayar tanım yazabilen cihazdan ("yerel": deneme telefonları Normal; Sahip de yazar) ---
  fotoKlipIste: { kim: "herkes", cevap: "fotoKlip" },
  fotoKlipAyar: { kim: "yerel", yuk: { ayar: { sohbet: false } }, cevap: "fotoKlipSonuc" },
  // --- coklu-yayin.js (çoklu yayın, U): durum herkese; aç/kapa, adres ve yayın anahtarı sadece bilgisayardan ---
  cokluYayinIste: { kim: "herkes", cevap: "cokluYayin" },
  cokluYayinAc: { kim: "yerel", yuk: { acik: false }, cevap: "cokluYayinSonuc" },
  cokluYayinHedef: { kim: "yerel", yuk: { adres: "rtmp://127.0.0.1:1/app" }, cevap: "cokluYayinSonuc" },
  cokluYayinHedefAc: { kim: "yerel", yuk: { id: "000000000000", acik: false }, cevap: "cokluYayinSonuc" },
  cokluYayinHedefSil: { kim: "yerel", yuk: { id: "000000000000" }, cevap: "cokluYayinSonuc" },
  // --- hata-gunlugu.js (HG): hata kaydı bilgisayardan ya da şifreli bağlantıdan (sınırlı); okuma bilgisayar ve Sahip; süre sadece bilgisayar ---
  hataKaydi: { kim: "sifreli", yuk: { tur: "uyari", olay: "diger", mesaj: "yetki matrisi denemesi" }, sessiz: true },
  gunlukOku: { kim: "yerel", cevap: "gunluk" }, // "yerel": deneme telefonları Normal; Sahip de okur (10. bölümde)
  gunlukAyar: { kim: "yerel", yuk: { gun: 7 }, cevap: "gunlukAyar" },
  // --- performans.js (HG 4. parça): yayın performans özeti; okuma bilgisayar ve Sahip ("yerel": deneme telefonları Normal; Sahip saldiri-denemesi 25) ---
  performansIste: { kim: "yerel", cevap: "performans" },
  performansDosya: { kim: "yerel", yuk: { id: "olmayan" }, cevap: "performansDosya" },
  // --- dil (MAKRO-PLAN.md §18): cihaz kendi dilini bildirir; sadece ona giden yazıları etkiler, hiçbir şey yazmaz ---
  dil: { kim: "herkes", yuk: { kod: "en" }, sessiz: true },
};
// komut içindeki türler: sadece okuma olanlar herkese açık; geri kalanı bilgisayar ya da şifreli
// kaynakOzellik okuma değil (DT E3): kaynak ayarı sır taşır, tanım yetkisi ister; şifresizden ret (aşağıdaki "değiştirenler" listesinde)
const KOMUT_OKUMA = ["sahneGoruntu", "sesCihazlari", "filtreTurleri", "filtreVarsayilan", "kaynakTurleri", "kaynakListesi"];

function tipleriTopla() {
  const tipler = new Set();
  for (const d of fs.readdirSync(SUNUCU).filter((x) => x.endsWith(".js"))) {
    const s = fs.readFileSync(path.join(SUNUCU, d), "utf8");
    for (const m of s.matchAll(/const TIPLER = \[([^\]]*)\]/g)) for (const t of m[1].matchAll(/"([A-Za-z]+)"/g)) tipler.add(t[1]);
  }
  const k = fs.readFileSync(path.join(SUNUCU, "komutlar.js"), "utf8");
  for (const m of k.matchAll(/m\.tip === "([A-Za-z]+)"/g)) tipler.add(m[1]);
  return tipler;
}

// Bir mesajın kabul edilip edilmediğine bakar. Kabul: beklenen cevap tipi geldi (red/hata değil). Red: ret cevabı ya da sessizlik.
const RED_YAZI = /sadece bilgisayar|bilgisayar ya da Sahip|Tanım yetkisi olmayan|bilgisayardan|şifreli bağlantı|şifresiz bağlantı|güvenli bağlantı|Telefondan gelen .* isteği reddedildi|\[(mikser|voicemeeter)\] İstek reddedildi/i;
async function dene(c, tip, t) {
  const once = kayitOku().length;
  const m = { tip, ...(t.yuk || {}), istek: 9000 + Math.floor(Math.random() * 1000) };
  c.gelen.length = 0;
  c.gonder(m);
  const tipler = [].concat(t.cevap || []);
  const cevap = t.cevap ? await c.bekle((x) => tipler.includes(x.tip) || (x.tip === "sonuc" && x.ok === false), 1200, false) : (await bekle(250), null);
  // Satırın sonundaki "az önce ne oldu" izi (HG; önceki olayların sözleri) red sayılmaz: sadece satırın kendisine bakılır
  const yeniKayit = kayitOku().slice(once).split(/\r?\n/).map((l) => l.split(" ¦ iz: ")[0]).join("\n");
  const kayitRed = RED_YAZI.test(yeniKayit);
  const cevapRed = cevap && (cevap.ok === false || cevap.hata) && RED_YAZI.test(String(cevap.hata || cevap.sebep || ""));
  if (kayitRed || cevapRed) return "red";
  if (t.cevap) return cevap ? "kabul" : "red";
  return "kabul?"; // sessiz: sadece reddin olmadığı bilinir
}

async function yetkiDenemeleri() {
  baslik("4. Yetki matrisi");
  const tipler = tipleriTopla();
  const tablodaYok = [...tipler].filter((t) => !YETKI[t]);
  sonuc(`Bütün mesaj tipleri yetki tablosunda (${tipler.size} tip)`, !tablodaYok.length, tablodaYok.length ? "tabloda yok: " + tablodaYok.join(", ") : "");
  const fazla = Object.keys(YETKI).filter((t) => !tipler.has(t));
  if (fazla.length) sonuc("Tablodaki tipler kodda var", false, "kodda yok: " + fazla.join(", "));
  if (!AG || !K.sifreli || !K.sifresiz) return sonuc("Uzak kimliklerle matris", null, "uzak kimlik yok");

  // Matris için yeniden bağlan (önceki denemeler bağlantıları kapatmış olabilir)
  const kimlikler = { yerel: await yerelAc(), sifreli: await girisYap({ guvenli: true, adres: AG, anahtar: K.anahtarSifreli }),
    sifresiz: await girisYap({ guvenli: false, adres: AG, anahtar: K.anahtarSifresiz }) };
  // Klavye (E2): izinsiz Normal cihaz reddedilir; bilgisayar izin verince hemen kabul edilir (aşağıdaki matris izinli hali dener)
  const sid = kimlikler.sifreli && kimlikler.sifreli.hosgeldin && kimlikler.sifreli.hosgeldin.cihaz.id;
  const izinsiz = kimlikler.sifreli ? await dene(kimlikler.sifreli, "klavye", YETKI.klavye) : "?";
  kimlikler.yerel.gonder({ tip: "cihazKlavye", id: sid, acik: true });
  const izinGeldi = kimlikler.sifreli ? await kimlikler.sifreli.bekle((m) => m.tip === "rol" && m.klavye === true, 1500, false) : null;
  sonuc("Klavye: izinsiz Normal cihaz reddedilir; bilgisayar izin verince hemen bildirilir", izinsiz === "red" && !!izinGeldi && kimlikler.sifreli.hosgeldin.klavye === false, izinsiz);
  const bozuk = [];
  for (const [tip, t] of Object.entries(YETKI)) {
    if (t.ozel || !tipler.has(tip)) continue;
    for (const [kim, c] of Object.entries(kimlikler)) {
      const izinli = t.kim === "herkes" || kim === "yerel" || (t.kim === "sifreli" && kim === "sifreli");
      if (t.sessiz && izinli) continue; // sessiz kabul: cevap beklenmez, sadece ret denetlenir
      const s = await dene(c, tip, t);
      const dogru = izinli ? s !== "red" : s === "red";
      if (!dogru) bozuk.push(`${tip}/${kim}: ${s}`);
    }
  }
  sonuc("Her tip sadece izinli kimlikten kabul edilir", !bozuk.length, bozuk.slice(0, 12).join("; "));

  // Özel olanlar: tanım yazan tipler sadece bilgisayardan
  const tanimRed = [];
  for (const [tip, cevapTip] of [["makrolarKaydet", "makroKayitSonuc"], ["otomasyonTanimKaydet", "otomasyonTanimSonuc"], ["programTanimKaydet", "programKayitSonuc"],
    ["baslatKaydet", "baslatKayitSonuc"], ["sayacKaydet", "sayacKayitSonuc"], ["listeKaydet", "listeKayitSonuc"], ["yayinEkranKaydet", "yayinEkranKayitSonuc"], ["uyariKaydet", "uyariSonuc"], ["topuzKaydet", "topuzKayitSonuc"], ["sahneSablonKaydet", "sahneSablonSonuc"]]) {
    for (const kim of ["sifreli", "sifresiz"]) {
      const c = kimlikler[kim]; c.gelen.length = 0;
      c.gonder({ tip, liste: [], kontroller: [], tanim: {}, bantlar: [], cubuklar: [], istek: 1 });
      const ce = await c.bekle((x) => x.tip === cevapTip, 1200, false);
      if (ce && ce.ok !== false) tanimRed.push(`${tip}/${kim}`);
    }
  }
  sonuc("Tanım yazma (makro, otomasyon, program, başlat, sayaç, yayın listesi, bant/çubuk, topuz, sahne şablonu) telefondan reddedilir", !tanimRed.length, tanimRed.join(", "));

  // İlk açılış tipleri (verileriSifirla, karsilamaBitti, obsBagla): sadece bilgisayar. Şifreli cihaz sırayla Normal, Sahip, Kilitli
  // rolüne alınır (rolü bilgisayar verir), şifresiz cihaz da denenir. Ret davranışla ölçülür: "Verileri sıfırla" ok:false ve sıfırlama
  // işareti konmaz; "OBS'i bağla" durum "yetki"; "karsilamaBitti" karşılama dosyasını değiştirmez. Bilgisayardan karşılama yazılır,
  // "OBS'i bağla" yetki engeline takılmaz (kopya ortamda yönlendirme yok: "kuru"). Sonunda cihaz Normal'e, karşılama dosyası eski hâline.
  {
    const KF = path.join(VERI, "karsilama.json"), ISARET = path.join(VERI, "sifirla-bekliyor.json");
    const kfOnce = fs.existsSync(KF) ? fs.readFileSync(KF, "utf8") : null;
    const bitti = () => { try { return JSON.parse(fs.readFileSync(KF, "utf8")).bitti; } catch { return null; } };
    const iste = async (c, tip, cevapTip) => { c.gelen.length = 0; c.gonder({ tip }); return c.bekle((x) => x.tip === cevapTip, 2000, false); };
    const yokla = async (c) => {
      const s = [];
      fs.writeFileSync(KF, JSON.stringify({ bitti: false }));
      c.gonder({ tip: "karsilamaBitti" }); await bekle(400);
      if (bitti() !== false) s.push("karsilamaBitti");
      const o = await iste(c, "obsBagla", "obsBaglaSonuc");
      if (!o || o.durum !== "yetki") s.push("obsBagla: " + JSON.stringify(o && o.durum));
      const v = await iste(c, "verileriSifirla", "yedekSonuc");
      if (!v || v.ok !== false || fs.existsSync(ISARET)) s.push("verileriSifirla: " + JSON.stringify(v && v.ok));
      return s;
    };
    const rolYap = async (rol) => {
      kimlikler.yerel.gonder({ tip: "cihazRol", id: sid, rol });
      const r = await kimlikler.sifreli.bekle((m) => m.tip === "rol" && m.rol === rol, 1500, false);
      return !!r || (rol === "normal" && kimlikler.sifreli.hosgeldin.rol === "normal");
    };
    const ilkBozuk = [], roller = [];
    for (const rol of ["normal", "sahip", "kilitli"]) {
      if (!sid || !(await rolYap(rol))) { ilkBozuk.push(rol + ": rol verilemedi"); continue; }
      roller.push(rol);
      for (const x of await yokla(kimlikler.sifreli)) ilkBozuk.push(rol + "/" + x);
    }
    if (sid) await rolYap("normal");
    for (const x of kimlikler.sifresiz ? await yokla(kimlikler.sifresiz) : ["bağlantı yok"]) ilkBozuk.push("sifresiz/" + x);
    sonuc("İlk açılış (verileri sıfırla, karşılama bitti, OBS'i bağla): Normal, Sahip, Kilitli ve şifresiz cihazdan reddedilir",
      !ilkBozuk.length && roller.length === 3, ilkBozuk.join("; "));
    fs.writeFileSync(KF, JSON.stringify({ bitti: false }));
    kimlikler.yerel.gonder({ tip: "karsilamaBitti" }); await bekle(400);
    const ob = await iste(kimlikler.yerel, "obsBagla", "obsBaglaSonuc");
    sonuc("İlk açılış: bilgisayardan karşılama 'bitti' yazılır, 'OBS'i bağla' yetkiye takılmaz", bitti() === true && !!ob && ob.durum !== "yetki", JSON.stringify(ob && ob.durum));
    if (kfOnce === null) fs.rmSync(KF, { force: true }); else fs.writeFileSync(KF, kfOnce);
  }

  // komut: okuma türleri herkese, geri kalanı şifreli; şifresiz bağlantıdan ret yazısıyla
  const kBozuk = [];
  let id = 100;
  for (const tur of ["makro", "makroHepsiniDurdur", "otomasyon", "sayac", "liste", "bilgiBandi", "medya", "kameraKonum", "sesDurdur", "klasorOgesi", "ekranAyar", "sahneSec", "kaynakEkle", "kaynakAyarKaydet", "yayinBaslat", "kaynakOzellik"]) {
    const c = kimlikler.sifresiz; c.gonder({ tip: "komut", id: ++id, tur, veri: { id: "olmayan" } });
    const s = await c.bekle((x) => x.tip === "sonuc" && x.id === id, 1500, false);
    if (!s || s.ok !== false || !/şifreli/i.test(s.hata || "")) kBozuk.push(tur);
  }
  for (const tur of KOMUT_OKUMA) {
    const c = kimlikler.sifresiz; c.gonder({ tip: "komut", id: ++id, tur, veri: {} });
    const s = await c.bekle((x) => x.tip === "sonuc" && x.id === id, 1500, false);
    if (s && /şifreli bağlantı/i.test(s.hata || "")) kBozuk.push(tur + " (okuma reddedildi)");
  }
  sonuc("Komutlar: değiştirenler şifresizden reddedilir, okumalar serbest", !kBozuk.length, kBozuk.join(", "));
  // Komut listesi güncel mi: komutlar.js'teki OBS_OKUMA ile buradaki liste aynı olmalı
  const ok = /const OBS_OKUMA = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(SUNUCU, "komutlar.js"), "utf8"));
  const kodListe = ok ? [...ok[1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]).sort().join(",") : "";
  sonuc("Okuma komutları listesi tabloyla aynı", kodListe === [...KOMUT_OKUMA].sort().join(","), kodListe);
  for (const c of Object.values(kimlikler)) c.kapat();
}

// ---------------------------------------------------------------- 4b. "Cihazı dene" bağlantısı (iş kartı R)
// Deneme bağlantısı sadece bilgisayarın kendisinden (localhost + yerel belirteç) kurulur; işaret yetki kazandırmaz, sadece kısar:
// tanım/ayar yazmaz, hiçbir mesaj tipi parçalara ulaşmaz, cihaz listesine girmez, sonradan "merhaba" ile yetki yükseltemez.
// Kopya ortamda bilgisayara gerçek iş yok (Z7 L, 12.12: bu denetimin kopya sunucusu kuru kipsiz açılıyordu ve "Klasörü aç" denemesi
// kullanıcının masaüstünde gerçek "Yonga Kütüphanesi" penceresi açıyordu). Davranışla ölçülür: sunucu kuru kipte, "Klasörü aç"
// kuru-cagrilar.jsonl'a yazılır ve geçici klasörün Gezgin penceresi açılmaz (açık Gezgin pencerelerinin adresleri sadece okunur).
function gezginAdresleri() {
  if (process.platform !== "win32") return null;
  try {
    const komut = "(New-Object -ComObject Shell.Application).Windows() | ForEach-Object { try { $_.LocationURL } catch {} }";
    return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(komut, "utf16le").toString("base64")],
      { encoding: "utf8", timeout: 15000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  } catch { return null; }
}
async function kuruDenemeleri() {
  baslik("4c. Kopya ortamda bilgisayara iş yok (Z7 L)");
  sonuc("Kopya sunucu kuru kipte açıldı (YONGA_KURU=1)", sunucuCikti.includes("[kuru]"));
  const kuruDosya = path.join(VERI, "kuru-cagrilar.jsonl");
  const yolAcSayisi = () => { try { return fs.readFileSync(kuruDosya, "utf8").split("\n").filter((l) => l.includes('"islev":"yolAc"')).length; } catch { return 0; } };
  const once = yolAcSayisi();
  const k = await yerelAc();
  k.gonder({ tip: "kutuphaneAc", tur: "gorsel", istek: 7001 });
  const c = await k.bekle((m) => m.tip === "kutuphaneAc", 2000, false);
  k.kapat();
  sonuc("'Klasörü aç' kabul edilir ama Windows'a gitmez, kuru-cagrilar.jsonl'a yazılır", !!c && c.ok === true && yolAcSayisi() > once);
  // Gezgin penceresi açılsaydı bir saniye içinde listede görünürdü; geçici klasörün adı adreste aranır
  const ad = encodeURI(path.basename(VERI)).toLowerCase();
  let acik = [], liste = null;
  for (let i = 0; i < 4; i++) { await bekle(500); liste = gezginAdresleri(); if (!liste) break; acik = liste.filter((u) => u.toLowerCase().includes(ad)); if (acik.length) break; }
  if (!liste) sonuc("Kopya ortamın klasörü için gerçek Gezgin penceresi açılmaz", null, "Gezgin pencereleri okunamadı");
  else sonuc("Kopya ortamın klasörü için gerçek Gezgin penceresi açılmaz", !acik.length, acik.join(" | "));
  // Eski veri klasöründen taşıma (sunucu/ayarlar.js ESKI_TASIMA): kopya ortamda kapalı, gerçek kurulumda açık. Sadece modül yüklenir
  // (ayarlarKur çağrılmaz): hiçbir veri klasörü okunmaz; APPDATA da geçici klasöre çevrilir.
  const GA = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-tasima-"));
  const temiz = Object.fromEntries(Object.entries(process.env).filter(([a]) => !/^(yonga_veri|yonga_kuru|appdata)$/i.test(a)));
  const tasima = (ek) => { try {
    return execFileSync(process.execPath, ["--input-type=module", "-e", `const a = await import(${JSON.stringify(pathToFileURL(path.join(SUNUCU, "ayarlar.js")).href)}); console.log(String(a.ESKI_TASIMA));`],
      { env: { ...temiz, APPDATA: GA, ...ek }, encoding: "utf8", timeout: 20000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim().split(/\r?\n/).pop();
  } catch { return "hata"; } };
  const t = { baska: tasima({ YONGA_VERI: path.join(GA, "deneme", "veri") }), kuru: tasima({ YONGA_KURU: "1" }), kuruVeri: tasima({ YONGA_KURU: "1", YONGA_VERI: path.join(GA, "yongastream", "veri") }),
    gercek: tasima({}), program: tasima({ YONGA_VERI: path.join(GA, "yongastream", "veri") }) };
  try { fs.rmSync(GA, { recursive: true, force: true }); } catch { /* önemsiz */ }
  sonuc("Kopya ortamda eski veri klasöründen taşıma yok (başka veri klasörü ya da kuru kip)", t.baska === "false" && t.kuru === "false" && t.kuruVeri === "false", JSON.stringify(t));
  sonuc("Gerçek kurulumda eski klasörden taşıma yerinde (%APPDATA%\\yongastream\\veri, Electron'un verdiği yol dahil)", t.gercek === "true" && t.program === "true", JSON.stringify(t));
  const ay = fs.readFileSync(path.join(SUNUCU, "ayarlar.js"), "utf8");
  sonuc("Taşıma ESKI_TASIMA'ya bağlı (ayarlarKur)", /if \(ESKI_TASIMA && !fs\.existsSync\(path\.join\(VERI, "ayar\.json"\)\)/.test(ay));
}

async function denemeDenemeleri() {
  baslik("4b. Cihazı dene (deneme bağlantısı)");
  const denemeMerhaba = (ek = {}) => ({ tip: "merhaba", yerel: YEREL, deneme: { cihaz: "olmayanCihaz", rol: "normal" }, ...ek });
  // a) Kim kurabilir
  const yb = await girisYap({}, { tip: "merhaba", deneme: { rol: "normal" } });
  sonuc("Belirteçsiz localhost deneme istemi reddedilir", !yb.hosgeldin);
  const yy = await girisYap({}, { tip: "merhaba", yerel: "0".repeat(64), deneme: { rol: "normal" } });
  sonuc("Yanlış belirteçle deneme istemi reddedilir", !yy.hosgeldin);
  if (AG && K.anahtarSifreli) {
    const uz = await girisYap({ guvenli: true, adres: AG }, { tip: "merhaba", anahtar: K.anahtarSifreli, deneme: { rol: "normal" } });
    sonuc("Eşleşmiş telefon deneme işaretiyle giremez (işaret yetki kazandırmaz)", !uz.hosgeldin);
    const uy = await girisYap({ guvenli: true, adres: AG }, { tip: "merhaba", yerel: YEREL, deneme: { rol: "normal" } });
    sonuc("Belirteç ev ağı adresinden deneme bağlantısı da kurmaz", !uy.hosgeldin);
  } else sonuc("Uzak deneme istemi", null, "uzak kimlik yok");
  // b) Doğru kurulum: yetkisi kısılmış
  const d = await girisYap({}, denemeMerhaba({ deneme: { cihaz: "olmayanCihaz", rol: "sahip" } }));
  const h = d.hosgeldin || {};
  sonuc("Bilgisayardan deneme bağlantısı kurulur", !!d.hosgeldin);
  sonuc("Deneme: yerel değil, tanım yazamaz, Sahip taklidi Normal'e iner", h.deneme === true && h.yerel === false && h.tanim === false && h.rol === "normal", JSON.stringify({ yerel: h.yerel, tanim: h.tanim, rol: h.rol }));
  const dk = await girisYap({}, denemeMerhaba({ deneme: { cihaz: "x", rol: "kilitli" } }));
  sonuc("Kilitli rol taklidi sadece Kilitli olarak bildirilir", !!dk.hosgeldin && dk.hosgeldin.rol === "kilitli" && dk.hosgeldin.tanim === false);
  dk.kapat();
  // c) Hiçbir mesaj tipi kabul edilmez (komut çalıştırmadan "deneme" cevabı alır; mod seçme reddedilir)
  const ayarOku = () => { try { return fs.readFileSync(path.join(VERI, "ayarlar.json"), "utf8"); } catch { return ""; } }; // dosya hiç yazılmamış olabilir
  const ayarOnce = ayarOku();
  const kabul = [];
  for (const [tip, t] of Object.entries(YETKI)) {
    d.gelen.length = 0;
    d.gonder({ tip, ...(t.yuk || {}), liste: [], V: { sayfalar: [] }, istek: 1 });
    const cevaplar = [].concat(t.cevap || []);
    const c = cevaplar.length ? await d.bekle((x) => cevaplar.includes(x.tip) && x.ok !== false, 400, false) : (await bekle(60), null);
    if (c) kabul.push(tip);
  }
  sonuc("Deneme bağlantısından hiçbir mesaj tipi kabul edilmez", !kabul.length, kabul.join(", "));
  d.gelen.length = 0;
  d.gonder({ tip: "komut", id: 77, tur: "makro", veri: { id: "olmayan" } });
  const kc = await d.bekle((x) => x.tip === "sonuc" && x.id === 77, 1500, false);
  sonuc("Komut çalıştırılmadan 'deneme' cevabı alır", !!kc && kc.ok === true && kc.deneme === true);
  d.gonder({ tip: "modSec", id: "x" });
  const ms = await d.bekle((x) => x.tip === "modSecSonuc", 1500, false);
  sonuc("Mod seçme reddedilir", !!ms && ms.ok === false);
  await bekle(700);
  sonuc("Deneme bağlantısı ortak ayarı değiştirmedi", ayarOku() === ayarOnce);
  // d) Sonradan yükseltme yok, cihaz listesinde görünmez
  d.gelen.length = 0;
  d.gonder({ tip: "merhaba", yerel: YEREL });
  const yuk = await d.bekle((x) => x.tip === "hosgeldin", 800, false);
  sonuc("Deneme bağlantısı sonradan 'merhaba' ile bilgisayar olamaz", !yuk);
  const pc = await yerelAc();
  pc.gonder({ tip: "cihazListesi" });
  const cl = await pc.bekle((x) => x.tip === "cihazListesi", 1500, false);
  sonuc("Deneme bağlantısı eşleşmiş cihaz listesinde görünmez", !!cl && !cl.liste.some((c) => c.id === "deneme" || c.ad === "Deneme"));
  pc.kapat(); d.kapat();
}

export { yetkiDenemeleri, kuruDenemeleri, denemeDenemeleri };
