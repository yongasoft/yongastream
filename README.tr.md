<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="32"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr-secili.svg" alt="Türkçe" height="32"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Telefonunu ya da tabletini bilgisayarın için bir kumandaya çevirir.** Telefonda bir düğmeye basarsın; bilgisayarında bir makro çalışır, bir program açılır, ses değişir. Yayın yapıyorsan OBS'i de bağlarsın: sahne değişir, mikrofon kapanır, mola ekranı açılır, kamera tam ekran olur. Tek monitörle yayın yapan biri oyundan çıkmadan her şeyi telefondan yönetebilir.

**OBS şart değil.** OBS olmadan da düğmeler, makrolar, ses ve pencereler çalışır; OBS'i bağlayınca yayın özellikleri de açılır.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/dugme-indir.svg" alt="Windows için indir" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/tr-phone.png" alt="Telefonda düğme paneli" width="190">
  <img src="logo/ekran/tr-pc.png" alt="Bilgisayarda Paneller" width="640">
</p>

- **yongastream üyeliği yok, bulut yok.** Verin kendi bilgisayarında kalır, telefon ev Wi-Fi'si üzerinden bağlanır. İnternet, senin açtığın özellikler içindir: Twitch hesabı, Çoklu yayın, bağlantılar; program günde bir kez de yeni sürüm var mı diye bakar, bunu kapatabilirsin ([bütün bağlantılar](PRIVACY.tr.md)).
- **Telefona uygulama kurmak gerekmez.** Telefonun tarayıcısında açılır, istersen ana ekrana eklenir.
- **Tuş taklidi yok:** OBS komutları OBS'in kendi WebSocket özelliğiyle gider; oyun ön plandayken de çalışır.
- **Kodu herkes okuyabilir.** Ne yaptığını kendin ya da güvendiğin biri kontrol edebilir (lisans: aşağıda).

> **Durum: ilk açık beta.** Gerçek OBS kurulumlarında, telefonlarda ve hesaplarda az denendi. Önemli bir yayından önce bir kez dene. **Geri bildirimini bekliyoruz:** [Issues](../../issues) ya da contact@yongasoft.com. Şimdilik **sadece Windows**.
>
> **Dokuz dil:** Türkçe, İngilizce, Almanca, İspanyolca, Fransızca, Brezilya Portekizcesi, Rusça, Endonezce ve Japonca.
>
> **Çeviri hakkında:** program ve bu sayfa önce Türkçe yazılır. Öbür bütün diller yapay zekâ desteğiyle çevrilir. Yanlış ya da tuhaf bir cümle görürsen haber ver: contact@yongasoft.com ya da [Issues](../../issues).

---

## Neler yapabilir

- **Düğme paneli:** sahneye geç, sesi aç/kapat, kaynağı göster/gizle, filtre aç/kapat, geçiş efekti, yayın/kayıt/replay, sanal kamera, stüdyo modu, ekran görüntüsü. Önemli düğmeler "basılı tut" ya da geri sayımlı olabilir.
- **Mola modu ve tam ekran kamera:** tek düğmeyle mola sahnesi + mikrofon kapalı; kamera yumuşak geçişle tam ekran.
- **Yayın ekranları:** başlıyor, mola ve kısa ara ekranları (geri sayım, zil sesi), sosyal medya bandı. OBS'e tek tıkla eklenir, değişince OBS'te canlı güncellenir. Hazır tasarımla gelir; istersen kendi görselini koyarsın.
- **Twitch hesabı (isteğe bağlı; YouTube hesabı yakında):** sohbet telefonunda ve bilgisayarında; takip, abonelik, bit ve baskınlar; izleyici sayısı; kendi yayınının önizlemesi. Program sadece okur, sohbetine hiçbir şey yazmaz. Gerçek hesapla denendi (13.12.2026), ama henüz az.
- **Yayında uyarılar:** biri takip edince, abone olunca, bit gönderince ya da baskın yapınca görsel, ad ve sesle kısa bir ekran. İzleyicinin mesajındaki internet adresleri süzülür; gizlenecek kelimeleri sen eklersin.
- **Sohbet komutları:** izleyici `!ad` yazar, senin seçtiğin makro çalışır; kimin ne sıklıkta kullanacağına sen karar verirsin.
- **Çoklu yayın (deneysel):** OBS'teki tek yayını yeniden sıkıştırmadan birden çok platforma gönderir. Her platformun aynı anda başka yerde yayın yapmakla ilgili kendi kuralları vardır; açmadan önce onlara bak.
- Yayında **bilgi bantları, ilerleme çubukları, sayaçlar ve listeler**; telefondan yönetilir.
- **Foto ve klip:** yayın anının fotoğrafını ve klibini tek düğmeyle alır.
- **Makrolar (Windows):** klavye kısayolu, çok adımlı makro, medya tuşları, program/dosya/klasör/site açma, hazır metin; bilgisayar sesi ve mikrofon, ses çıkışı değiştirme, program sesi; tekerlek ve kaydırıcılar; öne gelen programa göre kendiliğinden değişen düğmeler.
- **Dokunmatik yüzey, klavye ve pencereler:** telefonu dokunmatik yüzey ya da klavye gibi kullan, açık programları gör ve öne getir.
- **Otomasyonlar:** düğmeyle ya da bir olay olunca kendiliğinden, sırayla çalışan adım listesi.
- **Telefondan OBS:** sahnenin içindekiler, kaynak ekleme ve ayarı, ses seviyesi, ses aygıtı, filtreler (düğmeye 1 saniye basılı tut).
- **Göstergeler:** yayın sağlığı (bit hızı, düşen kare), bilgisayar (CPU, FPS, disk), saat, mola sayacı.
- **Birden çok cihaz:** telefon, tablet ve bilgisayar aynı anda bağlanır, hepsi her an aynı şeyi görür. Her cihaza ayrı düzen ve ayrı sayfa verilebilir; cihaza rol verilir (yalnız tetikleyen, kilitli sayfa vb.).
- **Paneller (bilgisayarda):** düğmeleri cihazın birebir ölçüsündeki çerçevede sürükle, büyüt, renk/simge/resim ver.

## Gerekenler

- Windows 10 ya da 11
- Bilgisayar ve telefon **aynı ev Wi-Fi'sinde**; Windows'ta bu ağın profili "Özel" olmalı.
- İsteğe bağlı, yayın özellikleri için: OBS Studio 30 veya üstü (WebSocket özelliği içinde gelir)
- İnternet sadece Twitch, Çoklu yayın ve bağlantılar için

Panel, aynı ağdaki başka cihazların tarayıcısında açılır. Tam ekran ve şifreli bağlantı için:

| Cihaz | Sertifika | Ana ekrana ekleme | Denendi mi |
|---|---|---|---|
| Android telefon / tablet | Bir kez yüklenir | Evet | Evet |
| iPhone / iPad | Bir kez yüklenir | Evet | Henüz hayır; denersen bize yaz |
| Mac ya da başka bilgisayar | Bir kez yüklenir | Gerekmez | Henüz hayır; denersen bize yaz |

## Kurulum

1. **Sadece buradan indir.** [En son sürüm sayfasından](https://github.com/yongasoft/yongastream/releases/latest) en yeni `yongastream-kurulum-x.y.z.exe` dosyasını indir ve çalıştır.
2. **"Windows bilgisayarınızı korudu / Bilinmeyen yayıncı" uyarısı gelebilir.** Program henüz imzalı değil (imza ayrı ve ücretli bir süreç). **Daha fazla bilgi → Yine de çalıştır** de.
   - Güvenmiyorsan kodu kendin okuyup kendin de derleyebilirsin (aşağıda "Geliştirme"). Sürüm sayfasında dosyanın özeti (SHA-256) ve derlendiği kayıt (commit) yazar.
3. Kurulumun ilk sayfasında programın ne yapıp ne yapmadığı yazıyor. Oku.

## İlk kullanım

1. **Telefonu bağla:** Paneller → Cihazlar'daki QR kodu telefonun kamerasıyla okut. Tam ekran ve şifreli bağlantı için telefon bir kez sertifika yüklemeyi önerir (isteğe bağlı, adımlar ekranda).
2. **OBS kullanıyorsan bağla (isteğe bağlı):** OBS'i kapat, ilk açılışta ya da Ayarlar → Genel'de *OBS'i bağla* düğmesine bas. Program OBS'in WebSocket ayar dosyasına yazar: WebSocket'i açar, şifre yoksa rastgele bir şifre koyar (var olan şifrene dokunmaz); sonra OBS'i açar ve bağlanır. Kendin yapmak istersen: OBS → Araçlar → WebSocket Sunucu Ayarları → *WebSocket sunucusunu etkinleştir*. Şifreyi kopyalamana gerek yok: yongastream onu OBS'in kendi ayarından okur.
3. **OBS düğmelerini oluştur:** Kütüphane bölümünde *OBS'ten çek*: OBS'teki her şey hazır düğmelere çevrilir.

4. **Sohbet ve uyarı istiyorsan hesabını bağla (isteğe bağlı):** Yayın → Platformlar → *Hesabı bağla*. Girişi platformun kendi sayfasında yaparsın; şifren programa gelmez. **YouTube hesabı bu sürümde bağlanamaz, yakında gelecek** (satırında *Yakında* yazar); yayınını Çoklu yayın ile YouTube'a gönderebilirsin.

Ayrıntı programın içinde: **Ayarlar → Rehber**.

<p align="center">
  <img src="logo/ekran/tr-guide.png" alt="Rehber" width="640">
</p>

## Güvenlik ve dürüstlük

Bu program telefonunla bilgisayarın arasında bir köprü kurar. Böyle bir programa güvenmeden önce ne yaptığını bilmek hakkın. Aşağıda ne yaptığımızı, neyi yapmadığımızı ve neyi bilmediğimizi olduğu gibi yazdık.

### Bu program nasıl yazıldı

Ben yazılımcı değilim. Programın fikri, tasarımı ve nasıl çalışacağı bana ait; kodun tamamını ise bir yapay zekâ aracı olan Claude Code yazdı. Benim işim neyin yapılacağına karar vermek, güvenlik standartlarını araştırıp uygulanmasını istemek ve sonucu denemekti.

Güvenlik için yapılanlar: uygulamayı ana ekrandaki kısayoldan açınca telefonla bilgisayar arasındaki bağlantı şifrelidir, şifresiz bağlanan cihaz sadece bakabilir, yalnızca senin onayladığın cihazlar bağlanır, düğme ve makrolarda serbest komut satırı yoktur ve program otomatik güvenlik denetiminden geçer.

Yine de hiçbir program %100 güvenli değildir; ben de garanti edemem. Kodu bu yüzden herkes okuyabiliyor: isteyen okusun, denetlesin. Bir sorun görürsen contact@yongasoft.com adresine yaz; elimden geldiğince hızlı düzeltir, yeni sürümde yayınlarım.

Dışarıdan kod değişikliği kabul etmiyorum. Nedeni güvenlik: koda kimin ne eklediğinden emin olamayacağım bir düzen istemiyorum.

### Verin nerede

- **Ayarların ve girişlerin kendi bilgisayarında kalır.** yongastream üyeliği yoktur. Bize hiçbir veri gelmez; takip, istatistik, reklam yok.
- **Hiçbir hesap bağlı değilken program, ölçümümüzde internete bağlanmadı** (10.12.2026): deneme ortamında 6 dakika açık kaldı, bütün süreçlerinin bağlantıları kaydedildi; hepsi bu bilgisayara ve ev ağına gitti. Günlük yeni sürüm bakışı bundan sonra eklendi. Hesap, Çoklu yayın ya da telefon bağlıyken giden bağlantılar henüz ölçülmedi. Aynı ölçümü kendin de yapabilirsin: `npm run ag-olcumu`.
- **İnterneti kullanan, senin açtıklarındır:** bağlı bir **Twitch hesabı** (bağlı olduğu sürece program Twitch'le konuşur), **yayın önizlemesi**, **Çoklu yayın** (yayının senin yazdığın adreslere gider) ve kendi tarayıcında açılan bağlantılar. Programın altyapısının (Electron) kendiliğinden yaptığı birkaç şey de var.
- **Tam liste, her birinin nasıl kapatılacağıyla:** [PRIVACY.tr.md](PRIVACY.tr.md). Yeni sürüm haberi: program günde en çok bir kez GitHub'a yeni sürüm var mı diye bakar. Seninle ilgili hiçbir şey gitmez (GitHub IP adresini görür), bir şey indirilmez ve kurulmaz; Ayarlar → Genel → Hakkında'dan kapatabilirsin.
- Telefonun programa internet üzerinden değil, ev ağın (Wi-Fi) üzerinden bağlanır.

### Seni ne koruyor

- **Yalnızca onayladığın cihaz bağlanır.** Telefonu bir kez, bilgisayarın başındayken eşleştirirsin; eşleştirme kodu tek kullanımlıktır.
- **Uygulamayı ana ekrandaki kısayoldan açınca bağlantı şifrelidir.** Şifresiz bağlanan cihaz sadece bakar, bir şey yaptıramaz. Şifreli bağlantıda en yeni şifreleme sürümü (TLS 1.3) kullanılır; eskisi kabul edilmez. Anahtar alışverişi, geleceğin kuantum bilgisayarlarına karşı da dayanıklı bir yöntemle yapılır.
- **Düğmeler ve makrolar yalnızca tanımlanmış işleri yapar.** Makrolarda serbest komut satırı yoktur; program ve dosya yolları yalnızca bilgisayarın başında tanımlanır. **Dikkat:** telefonu klavye ya da dokunmatik yüzey olarak kullanmak, bilgisayarın başına oturmak gibidir; klavyesi açık telefon program ve komut da çalıştırabilir. Klavye Sahip cihazda hep açıktır, Normal cihazda sen bilgisayardan açarsan çalışır, Kilitli cihazda hiç çalışmaz. Dokunmatik yüzey (fare) Normal cihazda da açıktır; güvenmediğin cihazı Kilitli yap: orada dokunmatik yüzey ancak kilitli sayfasına sen koyduysan çalışır. Sahip rolünü ve klavye iznini yalnızca kendi cihazına ver.
- **Her cihazın bir yetkisi vardır.** Bir cihaza sadece düğmelere basma izni verebilir ya da onu tek bir sayfaya kilitleyebilirsin.
- **Şifrelerin şifreli saklanır.** Yayın anahtarların, platform girişlerin ve kendin yazdığın OBS şifresi bilgisayarında AES-256 ile, Windows'un kendi korumasının arkasında durur; dosyalar başka bir bilgisayara kopyalansa açılmaz. Program OBS şifresini OBS'ten okuyorsa kopyasını saklamaz; şifre OBS'in kendi ayar dosyasında kalır. Bunların hiçbiri telefona gönderilmez.

### Nasıl denetledik

- **Güvenlik denetimi:** programın bir kopyasına uygulanan otomatik kontroller (zayıf şifreleme reddediliyor mu, eşleşmemiş cihaz girebiliyor mu, yetkisiz cihaz ayar değiştirebiliyor mu, şifreler diskte okunur hâlde mi). Son ölçüm (16.12.2026): 489 geçti, 0 kaldı, 2 atlandı. Güvenlikle ilgili olmayan bir madde ("program açılamadı" uyarı penceresinin her zaman üstte durması) denemede ara sıra kalıyor; bir önceki ölçümde kalmıştı, nedeni henüz bulunamadı.
- **Saldırı denemesi:** kötü niyetli biri gibi davranan senaryolar (kod tahmini, başka cihazın kimliğine bürünme, yetki yükseltme). Son ölçüm (16.12.2026): 58 senaryo, 901 denemenin hepsi geçti, 0 kaldı.
- **Ayrı inceleme:** güvenliğe dokunan değişiklikler, onları yazmayan ayrı bir yapay zekâ oturumunda yeniden okunup açık aranır.
- Bu araçlar kodla birlikte yayınlanır; kendi bilgisayarında çalıştırıp aynı sonucu görebilirsin (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### Yapmadıklarımız ve bilinen eksikler

- **Bağımsız bir güvenlik firması bu programı denetlemedi.** Yukarıdaki denetimleri biz yazdık ve biz çalıştırdık.
- Twitch gerçek hesapla denendi (13.12.2026), ama az; en yeni özellikler de gerçek OBS ve telefonda az denendi.
- Program gerçek bir saldırganla sınanmadı; denemeler bizim aklımıza gelen senaryolardır.
- Bazı telefon tarayıcıları 256 yerine 128 bitlik şifrelemeyi seçer; program bunu şu an engelleyemiyor. 128 bit bugün yaygın ve kırılmış değil, ama hedefimiz 256'ydı.
- iPhone'da bağlantı ölçülmedi.
- Program geliştirme aşamasındadır (beta). Önemli bir yayından önce bir kez dene.

### Senin yapabileceklerin

- Programı kendi ev ağında kullan; halka açık ya da başkalarıyla paylaşılan Wi-Fi'de (kafe, yurt, otel) kullanma.
- Tam yetkiyi sadece kendi cihazına ver.
- Programda Paneller → Cihazlar → Eşleşmiş cihazlar, bağlantının şifreli olup olmadığını gösterir; oradaki *Güvenlik raporu* düğmesi korumaları ve o an yapılan denetimleri bir dosyaya yazar.
- Makroları, hesabının yasaklanmasına yol açabilecek oyunlarda ve programlarda kullanma. Programla yaptıkların senin sorumluluğundadır.

### Teknik ayrıntılar

- Bilgisayarında iki kapı (port) açar: **8787** ve **8788**. Kurulumun eklediği Windows güvenlik duvarı kuralı bunlara sadece özel (ev) ağdan izin verir. **Modemde port açma.**
- Ev ağı için bilgisayara özel bir sertifika üretilir; sadece ev ağı adreslerinde geçerlidir.
- Ayarlar `%APPDATA%\yongastream` klasöründe durur.
- Teknik ayrıntının tamamı (kullanılan yöntemler, neyin nerede saklandığı, tehdit modeli): [GUVENLIK.md](GUVENLIK.md).

### Bir sorun bulursan

- **Güvenlik açığı bulduysan lütfen herkese açık yazma.** Önce özelden bildir: contact@yongasoft.com (ayrıntı: [SECURITY.tr.md](SECURITY.tr.md)). Düzeltme yayınlanınca duyurulur.
- Düzeltmeler en son sürüme gelir; her zaman son sürümü kullan.
- Cevap süresi sözü veremem, tek kişiyim; elimden geldiğince hızlı dönerim.

## Hata bildirimi

- **Hata bildirimi açık:** [Issues](../../issues) sayfasından yazabilirsin. *Ne yaptım, ne oldu* ve programın **Kaydı kopyala** çıktısı yeter. Lütfen yayın anahtarı, şifre ya da kişisel bilgi yapıştırma.
- **Kod katkısı kabul edilmiyor** (nedeni yukarıda). "Pull request" kapatılır; fikirlerini hata bildirimi (Issues) olarak yazabilirsin.

## Bilinen sınırlar

- Sadece Windows.
- Bilgisayarın ev ağındaki adresi (IP) değişirse telefonda QR'ı yeniden okutman gerekebilir. Modemde bilgisayara sabit IP vermek bunu önler.
- Program güncellendikten sonra OBS'teki yongastream ekranları ilk kayıtta kendini yeniler (bir an boş görünür). Güncellemeyi yayın sırasında yapma.
- Bilgisayar uykuya geçerse program da durur.

## Geliştirme (kodu okumak / kendin derlemek)

Kod Türkçe adlandırılmış (dosya ve değişken adları). Klasörler:

- `sunucu/`: bilgisayarda çalışan sunucu (OBS bağlantısı, telefonla bağlantı, eşleştirme, sertifika, roller)
- `arayuz/`: panel, düzenleyici ve ayarlar; `arayuz/turkmorfizm/` görsel motor, `arayuz/dil/` dil dosyaları
- `mevcut/`: OBS'e tarayıcı kaynağı olarak eklenen yayın ekranları
- `masaustu/`: Windows programı (Electron)
- `araclar/`: denetim ve deneme araçları (güvenlik denetimi, saldırı denemesi, ağ ölçümü vb.)

[Node.js](https://nodejs.org) 22.12 veya üstü gerekir: `npm install`, sonra `npm run program`.

Kendi derlediğin kopyada Twitch "henüz hazır değil", YouTube "Yakında" görünür: bizim uygulama kayıtlarımız depoda yoktur. Kullanmak için kendi uygulamanı kaydet, dosyasını `sunucu/baglantilar/` klasörüne koy ve programı yeniden başlat:

- **Twitch:** [Twitch geliştirici konsolunda](https://dev.twitch.tv/console/apps) bir uygulama kaydet, istemci türünü (Client Type) **Public** seç. `twitch-kimlik.json` dosyasına `{"client_id": "…"}` yaz. Gizli anahtar (client secret) gerekmez.
- **YouTube:** [Google Cloud](https://console.cloud.google.com)'da bir proje aç, **YouTube Data API v3**'ü etkinleştir, izin ekranını (OAuth consent screen) doldur ve hesabını deneme kullanıcısı olarak ekle. Sonra **TVs and Limited Input devices** türünde bir OAuth istemcisi oluştur, JSON dosyasını indir ve `youtube-kimlik.json` adıyla koy.

Bu iki dosyayı kimseyle paylaşma ve depoya ekleme. `npm run paketle` YouTube dosyasını pakete koymaz.

## Lisans

**Kodu herkes okuyabilir; ticari kullanım ve satış yasak.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) + YongaSoft ek maddeleri. Tam metin: [LICENSE](LICENSE). Alışılmış anlamda bir "açık kaynak" lisansı değildir: haklar aşağıdaki gibi sınırlıdır.

- Kodu okuyabilir, indirebilir, kendin için çalıştırabilir ve değiştirebilirsin.
- Kendi yayınlarında kullanabilirsin, kanalın para kazansa da.
- Satamaz, kiralayamaz, ücretli bir ürüne ya da hizmete koyamazsın. 
- Ücretsiz paylaşabilirsin; LICENSE dosyasının tamamı yanında gider. Değiştirip paylaşırsan: kaynak kodunu da ücretsiz ver, başka bir ad kullan, yongastream logosunu ve uygulama simgesini kullanma, resmî sürüm olmadığını açıkça yaz.
- "yongastream", "Yonga" ve "YongaSoft" adları ile logo izinsiz kullanılamaz; "yongastream'den yapılmıştır" gibi doğru bir kaynak sözü yazabilirsin.
- Başka bir kullanım için: contact@yongasoft.com

Üçüncü taraf bileşenlerin lisansları: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Bu program Kick, Twitch, YouTube, OBS Project veya başka bir şirketle bağlantılı değildir ve onlar tarafından onaylanmamıştır; adları yalnızca uyumluluğu anlatmak için geçer.

## Sorumluluk

Program olduğu gibi sunulur. Düğmeler gerçek yayınını yönetir; kullanım sorumluluğu kullanıcıdadır.

---

İletişim: contact@yongasoft.com · Sahibi: YongaSoft
