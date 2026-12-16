// Tıklama bekçisinin elle yazılmış çekirdek senaryoları (tiklama-pencere.cjs çağırır). Her senaryo: { ad, cihaz?, birKez?, calis(k, yer, g) }.
// calis true döndürürse adım GEÇTİ, metin döndürürse KALDI (neden). k: tiklama-pencere.cjs'in dışa verdikleri (tikla, surukle, katmanKapat…).
// Bulunan ve düzeltilen her hata burada bir adımla korunur (Z kartı madde numarası yanında).
// Senaryolar işine göre tiklama-<alan>.cjs dosyalarında; burası yalnız sırayla toplar. Yeni senaryo ilgili alan dosyasına eklenir.
const { panellerAc } = require("./tiklama-yardimci.cjs");

const senaryolar = [
  ...require("./tiklama-duzenleyici.cjs").senaryolar,
  ...require("./tiklama-z3.cjs").senaryolar,
  ...require("./tiklama-ekranlar.cjs").senaryolar,
  ...require("./tiklama-kopma.cjs").senaryolar,
  ...require("./tiklama-panel.cjs").senaryolar,
];
// CC, M-1, PD-1: tiklama-cihaz.cjs
senaryolar.push(...require("./tiklama-cihaz.cjs").senaryolar);
// B (gezinme çubuğu, kontrol üstünden başlayan hareket): tiklama-gezinme.cjs
senaryolar.push(...require("./tiklama-gezinme.cjs").senaryolar);
// K (kendi sahne şablonu: tuval düzenleyici, kaydet, OBS'e gönder, sil; Sahip telefondan gönder): tiklama-sahne-sablonu.cjs
senaryolar.push(...require("./tiklama-sahne-sablonu.cjs").senaryolar);
// DK (düğme listesi: program etiketi, bağlı değilken sönük, yerleşim araçları): tiklama-dugme-listesi.cjs
senaryolar.push(...require("./tiklama-dugme-listesi.cjs").senaryolar);
// Z6 Not 18 (makro ve yayın düğmeleri ayrı: sayfa türüne göre liste, Makrolar alt öbekli, makro köşe işareti): tiklama-z6-18.cjs
senaryolar.push(...require("./tiklama-z6-18.cjs").senaryolar);

// HG 4. parça (yayın performans özeti: Hata Ayıklama satırı, liste, dosya, uyarı sözü, kaydet): tiklama-performans.cjs
senaryolar.push(...require("./tiklama-performans.cjs").senaryolar);
// Topuz 2 (profili sabitle; Sahip telefonda kendi kısayolu tuş listesinden): tiklama-topuz.cjs
senaryolar.push(...require("./tiklama-topuz.cjs").senaryolar);
// Topuz 2 ikinci parça (grup çerçevesi: Düzenleyici'de ekle, büyüt, içine koy, taşı, başlık, Kaydet; telefonda çerçeve + başlık): tiklama-grup.cjs
senaryolar.push(...require("./tiklama-grup.cjs").senaryolar);
// M3 (Rehber gösterimleri telefonda: parçalar sahnede, üst üste binmiyor, telefon çizimi oranı): tiklama-gosterim.cjs
senaryolar.push(...require("./tiklama-gosterim.cjs").senaryolar);
// E3 (tam ekran dokunmatik yüzey: klavye her yoldan kapanır; ekranda yüzey + tek klavye düğmesi): tiklama-dokunmatik-panel.cjs
senaryolar.push(...require("./tiklama-dokunmatik-panel.cjs").senaryolar);
// DK Ek 3 (Yonga Kütüphanesi: Kütüphaneden seç, önizleme, başlık, Klasörü aç, telefona yol gitmez): tiklama-kutuphane.cjs
senaryolar.push(...require("./tiklama-kutuphane.cjs").senaryolar);
// FK (sahne şablonunda sayaç / yayın ekranı kutusu; hepsini gönder listesinde sayaç): tiklama-fk.cjs
senaryolar.push(...require("./tiklama-fk.cjs").senaryolar);
// MZ (Makrolar listesi: öbekler, silme, Geri al, pencere çarpısı; Z6 Not 2, 3, 10, 12): tiklama-makro-liste.cjs
senaryolar.push(...require("./tiklama-makro-liste.cjs").senaryolar);
// Z8S (Z8 sadeleştirmeleri: Mikser sekmeleri, büyük önizleme, dokunmatik yüzey düğmesi, Akıllı tekerlek, tekerlek ortası): tiklama-z8-sadelestirme.cjs
senaryolar.push(...require("./tiklama-z8-sadelestirme.cjs").senaryolar);
// Z8M (Z8 sadeleştirmeleri: Programa göre sayfa, Otomasyon tek liste, eski veriyle açılış): tiklama-z8-modlar-otomasyon.cjs
senaryolar.push(...require("./tiklama-z8-modlar-otomasyon.cjs").senaryolar);
// GR (görünüş: Beyaz tema, ayırıcı, ikincil düğme kenarı, etiket, desen karosu; Z7 C + B4): tiklama-gorunus.cjs
senaryolar.push(...require("./tiklama-gorunus.cjs").senaryolar);
// Z7 E (Ayarlar → Hata Ayıklama: Ekran görüntüsü al + Klasörü aç sadece bilgisayarda, telefonda yok): tiklama-ekran-goruntusu.cjs
senaryolar.push(...require("./tiklama-ekran-goruntusu.cjs").senaryolar);
// Z7 D (Ayarlar başlıkları: Bilgisayar · Telefon ve tablet · Hepsinde ortak; "bu cihaz" yok): tiklama-ayar.cjs
senaryolar.push(...require("./tiklama-ayar.cjs").senaryolar);
// Z7 F (telefonda durum şeridinin arkasından taşan kutu): tiklama-durum-serit.cjs
senaryolar.push(...require("./tiklama-durum-serit.cjs").senaryolar);
senaryolar.push(...require("./tiklama-butunluk.cjs").senaryolar);
// Z7 J, N, M (Rehber satır hizası, sol menüde OBS durumu, açılan pencere şeridi ve arka planı): tiklama-z7-gorunus.cjs
senaryolar.push(...require("./tiklama-z7-gorunus.cjs").senaryolar);
// Z7 not 29 + 30 (ızgara taşması, parçaların en küçük boyu, seçili düğmeden çıkış): tiklama-izgara.cjs
senaryolar.push(...require("./tiklama-izgara.cjs").senaryolar);
// P4 (Paneller ekranı sadeleşir: Düzenle penceresi, tür simgesi ve adı, Panel ekle): tiklama-paneller.cjs
senaryolar.push(...require("./tiklama-paneller.cjs").senaryolar);
// Z7 not 32 (OBS göstergesi: şerit yok, simge rengi; iki küçük görünüş): tiklama-obs-gosterge.cjs
senaryolar.push(...require("./tiklama-obs-gosterge.cjs").senaryolar);
// İş kartı PB (Platformlar sekmesi: bağla, kod, vazgeç, bağlantıyı kes; telefon sadece durum): tiklama-platform.cjs
senaryolar.push(...require("./tiklama-platform.cjs").senaryolar);
// İş kartı PB 5. parça (platform olayıyla otomasyon, sohbet komutuyla makro): tiklama-platform-makro.cjs
senaryolar.push(...require("./tiklama-platform-makro.cjs").senaryolar);
// İş kartı PB 4b (yayına giden uyarı ekranı: Dene, OBS sayfasında sıra, düzenle, varsayılana dön; telefonda durum): tiklama-uyarilar.cjs
senaryolar.push(...require("./tiklama-uyarilar.cjs").senaryolar);
// Karar 13.12 gece (telefonda Sahneler kartı uzun ve taşkın; kısa bildirim sekme çubuğuna biniyor): tiklama-kucukler-1312.cjs
senaryolar.push(...require("./tiklama-kucukler-1312.cjs").senaryolar);
// KR 6 (karar 15.12: Normal telefonda değiştirilemeyen OBS alanları görünmez): tiklama-kr.cjs
senaryolar.push(...require("./tiklama-kr.cjs").senaryolar);
// Z8 madde 5 (Sahneler'den sahne ve kaynak ekleme; SE-1 bilgisayar, SE-1t telefon): tiklama-sahne-ekle.cjs
senaryolar.push(...require("./tiklama-sahne-ekle.cjs").senaryolar);
// Z6 Not 14 ve Not 29 (OBS'e gönderilen bantlar; BO-1 …): tiklama-bant-obs.cjs
senaryolar.push(...require("./tiklama-bant-obs.cjs").senaryolar);
// Z9 B (programa bağlı akıllı tekerlek; silme her yerden): tiklama-z9-tekerlek.cjs
senaryolar.push(...require("./tiklama-z9-tekerlek.cjs").senaryolar);
// Z9 A (Kısayolları çek / Yeni profil penceresi: arama satırı, Vazgeç, Ekle nedeni, Hepsi seçili, tek ok): tiklama-kisayol-penceresi.cjs
senaryolar.push(...require("./tiklama-kisayol-penceresi.cjs").senaryolar);
// KD S1 (sol menü: beş başlık, yanında açılan liste, sayfa başlığı, eski kayıt): tiklama-menu.cjs
senaryolar.push(...require("./tiklama-menu.cjs").senaryolar);
// KD AS-1 (Paneller ve İşlevler: ekleme düğmeleri yazılı): tiklama-as.cjs
senaryolar.push(...require("./tiklama-as.cjs").senaryolar);
// KD S3 (Göstergeler: bant ve çubuklar, sayaçlar, yayın listeleri tek sayfada üç açılır öbek): tiklama-gostergeler.cjs
senaryolar.push(...require("./tiklama-gostergeler.cjs").senaryolar);
// KD S4 (Platformlar ve Sohbet komutları Yayın'ın altında; telefonda Ayarlar sekmeleri aynı): tiklama-platformlar-yayin.cjs
senaryolar.push(...require("./tiklama-platformlar-yayin.cjs").senaryolar);
// PB S3 (Sohbet yazı boyu, cihaz başına): tiklama-pb-sohbet-boy.cjs
senaryolar.push(...require("./tiklama-pb-sohbet-boy.cjs").senaryolar);
// PB E + A (Sohbet platform etiketi, akış hızı): tiklama-pb-e.cjs
senaryolar.push(...require("./tiklama-pb-e.cjs").senaryolar);
// PB 7 (Sohbet'te yayın önizlemesi): tiklama-pb-onizleme.cjs
senaryolar.push(...require("./tiklama-pb-onizleme.cjs").senaryolar);
// KD S9 (Rehber yol tarifleri bugünkü menüyle): tiklama-rehber-yol.cjs
senaryolar.push(...require("./tiklama-rehber-yol.cjs").senaryolar);
// gold 13 (ilk açılış karşılaması, OBS'i bağla, Verileri sıfırla): tiklama-g13.cjs
senaryolar.push(...require("./tiklama-g13.cjs").senaryolar);
// kart YD Parça A (Ortak ağ uyarısı, telefonda ana ekrana ekleme): tiklama-ag.cjs
senaryolar.push(...require("./tiklama-ag.cjs").senaryolar);
// kart YD Parça E (kısa kopma, kopan platformun bildirimi): tiklama-yayin-surerken.cjs
senaryolar.push(...require("./tiklama-yayin-surerken.cjs").senaryolar);
// kart YD Parça C (yeni sürüm haberi): tiklama-surum.cjs
senaryolar.push(...require("./tiklama-surum.cjs").senaryolar);
// kart YD B3 (eşleşmesi düşen telefon): tiklama-eslesme.cjs
senaryolar.push(...require("./tiklama-eslesme.cjs").senaryolar);
// DL A (dil seçiminde bayraklar, Türkçe dışında çeviri uyarısı): tiklama-dil.cjs
senaryolar.push(...require("./tiklama-dil.cjs").senaryolar);
// YZ Parça 1 (Verilerin ve izinler; hesap bağlama ve yayın anahtarı altındaki neden satırı): tiklama-yz.cjs
senaryolar.push(...require("./tiklama-yz.cjs").senaryolar);
// KT Parça 1–2 (Test botu: Kontrol et yoklaması, onay kutulu OBS denemesi penceresi): tiklama-test-botu.cjs
senaryolar.push(...require("./tiklama-test-botu.cjs").senaryolar);
// TB Parça 2 (Ayarlar → Genel → Hakkında): tiklama-hakkinda.cjs
senaryolar.push(...require("./tiklama-hakkinda.cjs").senaryolar);
module.exports = { senaryolar, panellerAc };
