# Güvenlik bildirimi

[English](SECURITY.md) · **Türkçe**

yongastream telefonunu bilgisayarına bağlar; bu yüzden güvenlik bildirimleri ciddiye alınır. Programı tek kişi (YongaSoft) yapıyor ve program **beta** aşamasında.

## Güvenlik sorunu nasıl bildirilir

Düzeltme yayınlanana kadar **lütfen herkese açık yazma** (Issues'a, bir videoya ya da gönderiye).

**contact@yongasoft.com** adresine, konu satırına "güvenlik" yazarak gönder. Türkçe ya da İngilizce olabilir. İşe yarayan bilgiler:

- saldırgan ne yapabilir ve bunun için neye ihtiyacı var (aynı Wi-Fi, eşleşmiş bir telefon, bilgisayara erişim…)
- sorunu görmek için adımlar ve programın sürümü (Ayarlar → Genel → Hakkında)
- Windows sürümün; işin içinde telefon varsa telefon ve tarayıcı

Gerçek yayın anahtarı, şifre ve başkalarının bilgisini yazma.

## Sonra ne olur

- Her bildirimi okurum ve elimden geldiğince hızlı cevap veririm. Tek kişiyim, cevap süresi sözü veremem.
- Sorun doğrulanırsa düzeltme yeni bir sürümle gelir ve o sürümün sayfasında yazar.
- Ödül programı yok (bildirim için ödeme yapılmaz).
- Dışarıdan kod değişikliği kabul edilmiyor; anlatman yeter, düzeltme burada yazılır.

## Desteklenen sürümler

| Sürüm | Güvenlik düzeltmesi |
|---|---|
| [Sürüm sayfasındaki](https://github.com/yongasoft/yongastream/releases/latest) en yeni sürüm | Var |
| Daha eski bütün sürümler | Yok, lütfen güncelle |

Program günde bir kez GitHub'a yeni sürüm var mı diye sorar ve sana söyler. Kendiliğinden hiçbir şey indirmez, kurmaz; yeni sürümü sen kurarsın. Bu haberi kapattıysan (Ayarlar → Genel → Hakkında) arada bir sürüm sayfasına bak.

## Kendin denemek istersen

Kodu okuyabilir, programı **kendi** bilgisayarında, telefonunda ve ağında deneyebilirsin. Başkalarının cihazında, yayınında ya da hesabında, Twitch, YouTube ya da başka bir hizmete karşı deneme yapma.

Otomatik denetimler bu depoda: `npm run guvenlik-denetim` (güvenlik denetimi) ve `npm run saldiri-denemesi` (saldırı denemesi). Programı bağımsız bir güvenlik firması denetlemedi.

## Daha fazlası

- Nasıl korunduğu, sade bir dille: [README.tr.md, "Güvenlik ve dürüstlük"](README.tr.md#güvenlik-ve-dürüstlük)
- Teknik ayrıntı (yöntemler, ne nerede saklanır, tehdit modeli): [GUVENLIK.md](GUVENLIK.md)
- Hangi veri nerede, dışarı giden bütün bağlantılar: [PRIVACY.tr.md](PRIVACY.tr.md)
