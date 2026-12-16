// Küçük saldırı düzeneği (Kod toparlama Aşama 3; MAKRO-PLAN §17).
// Çalıştırma: npm run saldiri-denemesi   (güvenliğe dokunan her işten sonra; iş sırasında tek deneme: -- --sadece 20,22)
//
// Ne yapar: programın sunucusunu Electron olmadan, AYRI bir kopya olarak başlatır ve ona 5 saldırı dener:
//   1 eşleşmemiş cihaz · 2 Normal cihaz tanım/ayar yazamaz · 3 Kilitli cihaz kilidi aşamaz (S2)
//   4 yan kapı kapalı mı (S1; Sahip/Normal, elle yol, sahip rolü verme) · 5 çökertme (S7 boyut sınırı, S8 yuva doldurma)
//   sonradan eklenenler (ayrıntı her bölümün başlığında):
//   6 toplu silme geri alınır · 7 bilgisayar taklidi · 8 eşleştirme · 9 yarım HTTP istekleri · 10 OBS ekran sayfalarının içerik kuralı
//   11 sertifika geçişi · 12 "Cihazı dene" · 13 bağlantı merkezi · 14 foto ve klip · 15 çoklu yayın
//   16 Normal/Kilitli tanım-ayar yazma yolları · 17 hata günlüğü · 18 "Bu cihaz ne göstersin" · 19 "OBS'e hepsini gönder"
//   20 telefonun klavyesi · 21 Pencereler paneli · 22 Kilitli cihaz, bütün mesaj tipleri · 23 kendi sahne şablonu
//   24 düğme listesi düzeni · 25 yayın performans özeti · 26 program ışığı · 27 klasörden düğme · 28 profil sabitleme + tuş listesi
//   29 Yonga Kütüphanesi · 30 grup çerçevesi · 31 Başlat paneli ve sayfa türü · 32 Twitch hesabı · 33 sohbet akışı
//   34 izleyici sayısı · 35 platform olayları · 36 YouTube hesabı · 37 yayına giden uyarı ekranı
//   38 Sahneler'den sahne/kaynak ekleme · 39 Kilitli cihaz ve OBS komutları · 42 platform olayı → otomasyon (PB 5a) · 43 sohbet komutu → makro (PB 5b)
//   44 platform resim yolu (PB S4/S5: rozet, hesap resmi) · 45 yayın önizlemesi (PB 7) · 46 ilk açılış (gold 13: karşılama, OBS'i bağla, Verileri sıfırla)
//   47 Kilitli cihaz düğmenin tam tanımı (DT E1) · 48 Normal OBS'e kalıcı ayar yazamaz (DT E2) · 49 kaynak ayarı okuma (DT E3)
//   50 Test botu (KT: sadece bilgisayar, yayın/kayıt açıkken OBS'e yazmaz, sadece kendi öğeleri, kalan temizliği)
//   51 "Bağlantıyı kes" (DT F1: yenileme jetonu platformda da ölür, doğrulanamazsa uyarı) · saldiri-cikis.mjs
//   52 sohbet komutunda kişi başı bekleme · 53 uyarı seli ve mesaj süzgeci · 54 Twitch ortak sohbet (KR 1–3; saldiri-platform-makro.mjs)
//   55 Kilitli cihaz: tekerlek ortası / akıllı tekerlek düğmesindeki makro (KR 4)
//   56 sıfırlamanın kenarları (platform izni biter, eksik yedekte ve yeniden başlatılamayınca durur), şifresiz OBS kapısı uyarısı (KU 1; saldiri-ilk-acilis.mjs)
//   57 sohbet ve platform küçük bulguları (KU 2: eski olay yeniden işlenmez, sel, alıcılar, IPv6, deneme yönlendirmesi; saldiri-sohbet.mjs)
//   58 yetki ve yol küçük bulguları (KU 3: kilitli cihazda şablon, uyarının dili, yol ve kısayol hedefi, OBS adları; saldiri-yetki-yol.mjs)
// Dosyalar: bu dosya yalnız yürütücü (bölümler aşağıdaki sırayla koşar); ortak parça saldiri-ortak.mjs; bölümler işine göre
//   saldiri-{yetki,baglanti,tanim,klavye,sahne,yayin,dugmeler,platform,platform-makro,resim,onizleme,ilk-acilis,obs-kapisi}.mjs. Yeni bölüm: ilgili dosyaya bolumN, buraya bir satır.
// Kullanıcının programına ve verisine dokunmaz:
//   - geçici veri klasörü (YONGA_VERI; işletim sisteminin geçici klasöründe, sonunda silinir), portlar 18787/18788
//   - OBS'e bağlanmaz (obsOtomatik kapalı, adres ws://127.0.0.1:1)
//   - kuru çalışma kipi (YONGA_KURU=1, sunucu/sistem.js): gerçek tuş/fare/program açma/ses yok; yapılacak olan
//     veri klasöründeki kuru-cagrilar.jsonl'a yazılır, betik oradan okur
//   - eşleşmiş cihazlar QR/onay akışı yerine doğrudan geçici klasörün cihazlar.json'una yazılır (anahtarın SHA-256 özeti)
// Telefon gibi görünmek için bağlantılar bilgisayarın ev ağı adresinden açılır (localhost "bilgisayarın kendisi" sayılır).
// Sonuç: her deneme GEÇTİ / KALDI / ZAYIF (bilinen); KALDI varsa çıkış kodu 1.
import { PORT, HTTPS_PORT, uyu, IP, VERI, sunucuCikti, sunucuKapandi, temizle, sunucuHazir, kopya, sonuclar, deneme, baslangicAl } from "./saldiri-ortak.mjs";
import { bolum1, bolum2, bolum3, bolum4, bolum16, bolum19, bolum22 } from "./saldiri-yetki.mjs";
import { bolum5, bolum7, bolum8, bolum9, bolum10, bolum11, bolum12, bolum13 } from "./saldiri-baglanti.mjs";
import { bolum6, bolum14, bolum17, bolum18, bolum24 } from "./saldiri-tanim.mjs";
import { bolum20, bolum21, bolum26, bolum28, bolum41, bolum55 } from "./saldiri-klavye.mjs";
import { bolum23, bolum30, bolum38, bolum39, bolum40 } from "./saldiri-sahne.mjs";
import { bolum47, bolum48, bolum49 } from "./saldiri-obs-kapisi.mjs";
import { bolum15, bolum25, bolum37 } from "./saldiri-yayin.mjs";
import { bolum27, bolum29, bolum31 } from "./saldiri-dugmeler.mjs";
import { bolum32, bolum33, bolum34, bolum35, bolum36 } from "./saldiri-platform.mjs";
import { bolum42, bolum43 } from "./saldiri-platform-makro.mjs";
import { bolum52, bolum53, bolum54 } from "./saldiri-platform-makro.mjs"; // KR Parça 1
import { bolum44 } from "./saldiri-resim.mjs";
import { bolum45 } from "./saldiri-onizleme.mjs";
import { bolum46, bolum56 } from "./saldiri-ilk-acilis.mjs";
import { bolum50 } from "./saldiri-test-botu.mjs";
import { bolum51 } from "./saldiri-cikis.mjs";
import { bolum57 } from "./saldiri-sohbet.mjs";
import { bolum58 } from "./saldiri-yetki-yol.mjs";

// =====================================================================
console.log(`Kopya sunucu başlatılıyor (veri: ${VERI}, portlar ${PORT}/${HTTPS_PORT}, adres ${IP}, kuru çalışma)…`);
if (!(await sunucuHazir())) {
  console.error("Kopya sunucu açılamadı. Son çıktı:\n" + sunucuCikti.join("").slice(-3000));
  process.exit(2);
}
await uyu(500);
if (!sunucuCikti.join("").includes("[kuru]")) { console.error("Kuru çalışma kipi açılmadı; deneme güvenli değil, durduruldu."); process.exit(2); }

await bolum1();
await baslangicAl();
await bolum2();
await bolum3();
await bolum4();
await bolum5();
await bolum6();
await bolum7();
await bolum8();
await bolum9();
await bolum10();
await bolum11();
await bolum12();
await bolum13();
await bolum14();
await bolum15();
await bolum16();
await bolum17();
await bolum18();
await bolum19();
await bolum20();
await bolum21();
await bolum24();
await bolum22();
await bolum23();
await bolum25();
await bolum26();
await bolum28();
await bolum27();
await bolum29();
await bolum30();
await bolum31();
await bolum32();
await bolum33();
await bolum34();
await bolum35();
await bolum36();
await bolum37();
await bolum38();
await bolum39();
await bolum40();
await bolum41();
await bolum42();
await bolum43();
await bolum44();
await bolum45();
await bolum46();
await bolum47();
await bolum48();
await bolum49();
await bolum50();
await bolum51();
await bolum52();
await bolum53();
await bolum54();
await bolum55();
await bolum56();
await bolum57();
await bolum58();

console.log("\n================ SONUÇ ================");
let kaldi = 0;
for (const d of sonuclar) {
  const bozuk = d.kontroller.filter((k) => !k.gecti);
  const durum = bozuk.length ? "KALDI" : d.zayif.length ? "ZAYIF" : "GEÇTİ";
  if (bozuk.length) kaldi++;
  console.log(`${d.no}. ${d.ad}: ${durum}`);
  for (const k of bozuk) console.log(`     ✗ ${k.aciklama}`);
  for (const z of d.zayif) console.log(`     ~ ${z}`);
}
if (sunucuKapandi) console.log("\nUYARI: kopya sunucu deneme sırasında kapandı. Son çıktı:\n" + sunucuCikti.join("").slice(-2000));
temizle();
console.log(kaldi ? `\n${kaldi} deneme KALDI.` : "\nKALDI yok.");
process.exit(kaldi ? 1 : 0);
