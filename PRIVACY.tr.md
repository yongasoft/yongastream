# Gizlilik

[English](PRIVACY.md)

Son güncelleme: 16 Aralık 2026. O günkü program koduna (sürüm 0.7.0) bakılarak yazıldı. Bu sayfa YongaSoft'un Windows için resmî yongastream programını anlatır.

## Kısaca

- **YongaSoft'a hiçbir veri gelmez.** yongastream üyeliği, YongaSoft sunucusu, takip, kullanım sayımı, reklam ve kendiliğinden giden hata raporu yoktur.
- Ayarların, düğmelerin, makroların ve girişlerin **kendi bilgisayarında** kalır.
- Telefonun bilgisayarınla ev ağın üzerinden doğrudan konuşur.
- İnternet kullanan özellikler **senin açtıklarındır**: Twitch hesabı bağlamak, Çoklu yayın ve açtığın bağlantılar. Tek istisna: program günde en çok bir kez GitHub'a yeni sürüm var mı diye bakar; bunu kapatabilirsin. Her bağlantı aşağıda tek tek yazar.

## Ne, nerede saklanır

| Ne | Nerede | Bilmen iyi olur |
|---|---|---|
| Düğmeler, sayfalar, makrolar, ekranlar, sayaçlar, listeler, ayarlar | Windows kullanıcı klasörün: `%APPDATA%\yongastream` | Aynı klasördeki günlük yedeğe girer |
| Twitch girişi (erişim bilgisi, hesap adı ve numarası) | Aynı klasör, **şifreli** | Telefona gitmez (hesap adı görünür), yedeğe girmez. Şifren programa hiç gelmez: girişi platformun kendi sayfasında yaparsın |
| Çoklu yayın anahtarları | Aynı klasör, **şifreli** | Telefona gitmez, yedeğe girmez |
| OBS şifresi | Program onu OBS'ten okuyorsa (hazır ayar): **sadece OBS'in kendi ayar dosyasında**; kendi klasörümüze kopyalanmaz. Kendin yazarsan: aynı klasör, **şifreli** | Telefona gitmez, yedeğe girmez; sadece OBS'e bağlanmak için kullanılır. **OBS'i bağla** düğmesine basarsan program OBS'in WebSocket ayar dosyasına yazar: WebSocket'i açar, şifre yoksa rastgele bir şifre koyar. Var olan şifreye dokunmaz |
| Eşleşmiş telefon ve tabletler | Aynı klasör | Adı, yetkisi ve cihaz anahtarının özeti (parmak izi); yedeğe girmez |
| Aldığın foto ve klipler | Aynı klasör | Varsayılan olarak 7 günden eskiler ve toplam 2 GB'ı aşan en eskiler kendiliğinden silinir |
| Kurgu işaretlerin ve kurgu notların | **OBS'in kayıt klasörü**, videonun yanında | Düz yazı dosyası (ve kurgu programın için bir işaret dosyası). Sadece sen işaret koyunca yazılır; sıfırlayınca ya da kaldırınca silinmez |
| Hata günlüğü | Aynı klasör | Varsayılan 7 gün (1–30 arası seçilir), en çok 20 MB. Şifreler, anahtarlar, IP adresleri, bilgisayar adı ve Windows kullanıcı adı süzülür; pencere başlığı, sohbet ve makro metni yazılmaz |
| Son 20 yayınının performans özeti | Aynı klasör | Süre, yük, atlanan kareler, donanım ve sürüm adları. Kanal adı, yayın başlığı ve sohbet yoktur |
| Sohbet mesajları ve izleyici adları | **Sadece bellekte** | Son 100 satır; program kapanınca gider |
| Telefonda | Telefonun tarayıcısı | Cihaz anahtarı, görünüm ayarları ve çabuk açılsın diye uygulama sayfalarının kopyası |

**Telefonuna ne gider:** panelde görünenler; örneğin düğmelerin, OBS'in durumu ve önizlemesi, sohbet, çalan şarkı. Sadece onayladığın cihazlara, ev ağın üzerinden gider. Uygulamayı ana ekrandaki kısayoldan açarsan bu bağlantı şifrelidir.

## İnternete giden her bağlantı

Her internet bağlantısında olduğu gibi karşı taraf internet adresini (IP) görür.

### 1. Twitch hesabı (sadece bağlarsan)

- **Nereye:** `id.twitch.tv` (giriş), `api.twitch.tv` (hesap, rozetler, izleyici sayısı), `eventsub.wss.twitch.tv` (sohbet ve olaylar).
- **Ne zaman:** giriş yaparken; sonra program açık ve hesap bağlı olduğu sürece: sohbet ve olaylar için açık bir hat, dakikada bir izleyici sayısı, saatte bir giriş denetimi.
- **Ne gider:** giriş kodu ve erişim bilgisi, hesap numaran, hangi olayları almak istediğin. **Sohbetine ya da kanalına hiçbir şey yazılmaz.** İzinler sadece okumadır: sohbet, kanal puanı ödülleri, takipçiler, abonelikler, bitler.
- **Ne gelir:** sohbet mesajları, takipler, abonelikler, bitler, baskınlar, kanal puanı ödülleri, izleyici sayısı, hesap adın ve resmin.
- **Kapatmak için:** Yayın → Platformlar → **Bağlantıyı kes**.

### 2. YouTube hesabı (yakında; bu sürümde kapalı)

Yayınlanan sürümde YouTube hesabı bağlanamaz ve bunun için Google'a hiçbir istek gitmez. Açıldığında, ya da programı kendi Google kaydınla derlersen, şöyle çalışır:

- **Nereye:** `oauth2.googleapis.com` (giriş) ve `www.googleapis.com` (YouTube Data API).
- **Ne zaman:** giriş yaparken; sonra program açık ve hesap bağlı olduğu sürece saatte bir girişi denetler. Yayında olup olmadığını sadece OBS yayındayken ya da bir cihazında Sohbet açıkken sorar, yaklaşık 2 dakikada bir. Yayındayken yaklaşık 10–20 saniyede bir sohbeti, dakikada bir izleyici sayısını okur.
- **Ne gider:** giriş kodu ve erişim bilgisi, yayınının ve sohbetinin numarası. **YouTube'a hiçbir şey yazılmaz.** Tek izin vardır, o da sadece okumadır (`youtube.readonly`).
- **Ne gelir:** sohbet mesajları, Süper Sohbet, Süper Çıkartma, üyelikler, izleyici sayısı, kanal adın ve resmin.
- **Ne için kullanılır:** bunları kendi cihazlarında sana göstermek, kendi yayınında uyarı göstermek ve senin kurduğun komut ve otomasyonları çalıştırmak için. YongaSoft'a gönderilmez. Yayınında göstermeyi seçtiklerini izleyicilerin görür.
- **Kapatmak için:** Yayın → Platformlar → **Bağlantıyı kes**.
- Bu özellik YouTube API Hizmetleri'ni kullanır: [YouTube Hizmet Şartları](https://www.youtube.com/t/terms), [Google Gizlilik Politikası](https://policies.google.com/privacy).

### 3. Sohbet rozetleri ve hesap resimleri (sadece bağlı hesapla)

- **Nereye:** `static-cdn.jtvnw.net` (Twitch); YouTube hesabı açılınca `yt3.ggpht.com` ve `yt3.googleusercontent.com` (YouTube).
- **Ne zaman:** bir rozet ya da hesap resmin gösterilirken.
- **Ne gider:** sadece resmin isteği, giriş bilgin olmadan. Resmi bilgisayarın indirir; telefonun bilgisayarından alır. Bilgisayarda resimler diske yazılmaz, bellekte durur.
- **Kapatmak için:** hesabın bağlantısını kes.

### 4. "Yayını izle" önizlemesi (sadece açınca)

- **Nereye:** `player.twitch.tv` (YouTube hesabı açılınca `www.youtube.com` da), platformun kendi oynatıcısı.
- **Ne zaman:** sadece yayındayken Sohbet'te **Yayını izle**'ye basınca; kapatana ya da Sohbet'ten çıkana kadar.
- **Ne olur:** elindeki cihaz oynatıcıyı doğrudan platformdan yükler; bir internet sayfasında açmışsın gibi. Oynatıcı reklam yükleyebilir, çerez kullanabilir, platformun başka sunucularına bağlanabilir; orada platformun kendi gizlilik politikası geçerlidir. Twitch oynatıcısı sadece bilgisayarda açılır.
- **Kapatmak için:** önizlemeyi kapat ya da hiç açma.

### 5. Çoklu yayın (varsayılan kapalı)

- **Nereye:** senin yazdığın yayın sunucusu adreslerine.
- **Ne zaman:** Çoklu yayın açıkken ve OBS yayındayken.
- **Ne gider:** yayının (görüntü ve ses) ve o platformun yayın anahtarı. `rtmps://` ile başlayan adreste bunlar şifreli gider, `rtmp://` ile başlayanda şifresiz; platform veriyorsa `rtmps://` olanı seç.
- **Kapatmak için:** Yayın → Platformlar → Çoklu yayın; hepsini ya da platform platform. Platformu listeden silince anahtarı da silinir.

### 6. Senin açtığın sayfalar

- Onay sayfaları, programdaki bağlantılar ve site açan düğmeler **kendi internet tarayıcında** açılır. Ondan sonrası tarayıcının ve o sitenin işidir.
- Düğmeyle başlattığın bir program (OBS, bir oyun…) kendi bağlantılarını kurar; yongastream'in bunda payı yoktur.

### 7. Yeni sürüm haberi (baştan açık)

- **Ne zaman:** program açıldıktan yaklaşık bir dakika sonra, **günde en çok bir kez**.
- **Nereye:** GitHub'ın herkese açık sürüm listesi (`api.github.com/repos/yongasoft/yongastream/releases`).
- **Ne gider:** seninle ilgili hiçbir şey. Hesap, sürüm numarası, dil ya da bilgisayar bilgisi gitmez; GitHub her istekte bir program adı ister, orada sadece `yongastream` yazar. GitHub internet adresini (IP) görür.
- **Ne olur:** daha yeni bir sürüm varsa programda haber verilir. Program onu **indirmez, kurmaz**. İstersen indirme sayfasını kendin, kendi tarayıcında açarsın.
- **Kapatmak için:** Ayarlar → Genel → Hakkında → **Yeni sürümü haber ver**. Kapalıyken istek de yapılmaz.

### 8. İki seyrek ayar

- **Başka bilgisayardaki OBS:** program bu bilgisayardaki OBS'e bağlanır. OBS ayarlarına başka bir adres yazarsan oraya bağlanır.
- **İnternetten resim alan eski mola ekranı:** OBS'teki mola ekranının adresinde internetten bir logo ya da arka plan adresi yazıyorsa (eski kurulumlardan kalma) OBS o resmi indirir. Yayın ekranları bunun dışında dışarı bağlanmaz.

### 9. Programın altyapısı (Electron)

yongastream, içinde Chromium tarayıcı motoru olan Electron üzerinde çalışır. Bu motorun kendiliğinden yaptığı birkaç şey var:

- **Vekil sunucu araması:** Windows'ta "Ayarları otomatik olarak algıla" açıksa ev ağına `wpad` adında bir ad sorar. Bunu genelde modemin yanıtlar.
- **IPv6 yoklaması:** bilgisayarın IPv6 yolu var mı diye Google'a ait bir adresle bakar. Ölçümümüzde veri gönderilmedi.
- **Yazım denetimi:** Electron'un belgesine göre içindeki yazım denetimi, Chromium'un sunucularından bir sözlük dosyası indirebilir. Türkçe bir Windows bilgisayardaki kısa denememizde indirme olmadı; başka dilleri denemedik. Bu sürümde bunu kapatan bir ayar yok.

## Ne ölçtük

10 Aralık 2026'da program, deneme ortamında ve hiçbir hesap bağlı değilken 6 dakika çalıştı; bütün süreçlerinin bağlantıları kaydedildi: hiçbiri internete gitmedi. Twitch hesabı ile günlük yeni sürüm bakışı bu ölçümden sonra eklendi; hesap, Çoklu yayın ya da telefon bağlıyken giden bağlantılar **henüz ölçülmedi**. Yukarıda onlar için yazılanlar koddan okundu. Ölçümü kendin de yapabilirsin: `npm run ag-olcumu`.

## Bize bir şey gönderirsen

- **Sorun bildir** ve yayın performansı özeti sadece bilgisayarına bir dosya kaydeder. Sen göndermedikçe hiçbir yere gitmez. Göndermeden önce dosyaya bir bak.
- contact@yongasoft.com adresine yazarsan ya da GitHub'da hata bildirimi açarsan yazdığını görürüz. GitHub'daki bildirimler herkese açıktır ve orada GitHub'ın kendi gizlilik politikası geçerlidir. Programı GitHub'dan indirirken de öyledir.

## İzleyicilerinin verisi

İzleyicinin adı ve mesajı, çektiğin foto ve klip başka insanların kişisel verisini içerebilir. Neyi yayında göstereceğine, neyi saklayıp paylaşacağına sen karar verirsin; bunun için kendi ülkenin kuralları geçerlidir.

## Verini silmek

- **Bağlı hesap:** **Bağlantıyı kes** girişi bu bilgisayardan siler ve izni bitirmesini platformdan ister. Platform onaylayamazsa program sana söyler. Kendin de bakabilirsin: Twitch → Ayarlar → Bağlantılar ya da [Google hesabının bağlantıları](https://myaccount.google.com/connections) ve [Google güvenlik ayarları](https://security.google.com/settings/security/permissions).
- **Düğmelerin, ayarların, eşleşmelerin ve hesapların:** Ayarlar → Genel → **Verileri sıfırla**. Önce bir yedek alınır. Yedekler (`%APPDATA%\yongastream` altındaki `yedekler` klasörü), foto ve kliplerin, ekran görüntülerin, Yonga Kütüphanesi'ndeki dosyaların, hata günlüğü, OBS bağlantı ayarı, sertifika, pencere ayarları, programın şifreleme anahtarı ve yayın önizlemesinin çerezleri kalır; hiçbir şey kalmasın istiyorsan programı kapatıp `%APPDATA%\yongastream` klasörünü, kurulum dosyasının kopyasının durduğu `%LOCALAPPDATA%\yongastream-updater` klasörünü ve OBS'in kayıt klasöründeki kurgu işareti dosyalarını sil.
- **Kaldırınca:** ayarların da silinsin mi diye sorulur. **Evet** dersen `%APPDATA%\yongastream` klasörünün tamamı, yedeklerle birlikte silinir. OBS'in kayıt klasöründeki kurgu işaretleri kalır; `%LOCALAPPDATA%\yongastream-updater` klasöründe kurulum dosyasının bir kopyası kalabilir. Bu, platformdaki izni bitirmez; önce **Bağlantıyı kes**'e bas.
- **Telefonda:** tarayıcıdan uygulamanın site verisini, yüklediysen telefonun ayarlarından yongastream sertifikasını sil.

## Değişiklikler ve iletişim

Program yeni bir bağlantı kurmaya başlarsa bu sayfa o sürümle birlikte güncellenir ve üstteki tarih değişir.

Sorular: contact@yongasoft.com (YongaSoft)
