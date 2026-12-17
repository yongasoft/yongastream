<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr-secili.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de.svg" alt="Deutsch" height="28"></a>
  <a href="README.es.md"><img src="logo/dugme-es.svg" alt="Español" height="28"></a>
  <a href="README.fr.md"><img src="logo/dugme-fr.svg" alt="Français" height="28"></a>
  <a href="README.pt-br.md"><img src="logo/dugme-pt-br.svg" alt="Português" height="28"></a>
  <a href="README.ru.md"><img src="logo/dugme-ru.svg" alt="Русский" height="28"></a>
  <a href="README.id.md"><img src="logo/dugme-id.svg" alt="Indonesia" height="28"></a>
  <a href="README.ja.md"><img src="logo/dugme-ja.svg" alt="日本語" height="28"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Telefonunu ya da tabletini bilgisayarın için bir kumandaya çevirir.** Telefonda bir düğmeye basarsın; bilgisayarında bir makro çalışır, bir program açılır, ses değişir. Yayın yapıyorsan OBS'i de bağlarsın: sahne değişir, mikrofon kapanır, mola ekranı açılır, kamera tam ekran olur. Tek monitörle yayın yapan biri oyundan çıkmadan her şeyi telefondan yönetebilir.

**OBS şart değil.** OBS olmadan da düğmeler, makrolar, ses ve pencereler çalışır; OBS'i bağlayınca yayın özellikleri de açılır.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-tr.svg" alt="Windows için indir" height="64"></a>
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

| Dil | Çeviri |
|---|---|
| **Türkçe** | Asıl dil |
| Diğerleri | Yapay zekâ çevirisi |

---

## Neler yapabilir

- **Düğme paneli:** sahneye geç, sesi aç/kapat, kaynağı göster/gizle, filtre aç/kapat, geçiş efekti, yayın/kayıt/replay, sanal kamera, stüdyo modu, ekran görüntüsü. Önemli düğmeler "basılı tut" ya da geri sayımlı olabilir.
- **Mola modu ve tam ekran kamera:** tek düğmeyle mola sahnesi + mikrofon kapalı; kamera yumuşak geçişle tam ekran.
- **Yayın ekranları:** başlıyor, mola ve kısa ara ekranları (geri sayım, zil sesi), sosyal medya bandı. OBS'e tek tıkla eklenir, değişince OBS'te canlı güncellenir. Hazır tasarımla gelir; istersen kendi görselini koyarsın.
- **Twitch hesabı (isteğe bağlı; YouTube hesabı yakında):** sohbet telefonunda ve bilgisayarında; takip, abonelik, bit ve baskınlar; izleyici sayısı; kendi yayınının önizlemesi. Program sadece okur, sohbetine hiçbir şey yazmaz. Gerçek hesapla denendi (13.12.2026), ama henüz az.
- **Yayında uyarılar:** biri takip edince, abone olunca, abonelik hediye edince, bit gönderince ya da baskın yapınca görsel, ad ve sesle kısa bir ekran. İzleyicinin mesajındaki internet adresleri süzülür; gizlenecek kelimeleri sen eklersin.
- **Sohbet komutları (deneysel):** izleyici `!ad` yazar, senin seçtiğin makro çalışır; kimin ne sıklıkta kullanacağına sen karar verirsin. Gerçek yayında henüz az denendi; denersen bize yaz.
- **Çoklu yayın (deneysel):** OBS'teki tek yayını yeniden sıkıştırmadan birden çok platforma gönderir. Her platformun aynı anda başka yerde yayın yapmakla ilgili kendi kuralları vardır; açmadan önce onlara bak.
- Yayında **bilgi bantları, ilerleme çubukları, sayaçlar ve listeler**; telefondan yönetilir.
- **Foto ve klip:** yayın anının fotoğrafını ve klibini tek düğmeyle alır.
- **Kurgu işaretleri:** kayıt sürerken "burayı kes", "sesi düzelt" gibi işaretler koyarsın; kaydın yanına, kurgu programının da açabileceği bir dosya olarak yazılır (Premiere ve Final Cut).
- **Ses efektleri:** alkış, zil, korna gibi sesleri düğmeyle çalar.
- **Makrolar (Windows):** klavye kısayolu, çok adımlı makro, medya tuşları, program/dosya/klasör/site açma, hazır metin; bilgisayar sesi ve mikrofon, ses çıkışı değiştirme, program sesi; tekerlek ve kaydırıcılar; öne gelen programa göre kendiliğinden değişen düğmeler.
- **Dokunmatik yüzey, klavye ve pencereler:** telefonu dokunmatik yüzey ya da klavye gibi kullan, açık programları gör ve öne getir.
- **Otomasyonlar:** düğmeyle ya da bir olay olunca kendiliğinden, sırayla çalışan adım listesi.
- **Telefondan OBS:** sahnenin içindekiler, kaynak ekleme ve ayarı, ses seviyesi, ses aygıtı, filtreler (düğmeye 1 saniye basılı tut). Hazır düzenle yeni sahne, OBS ve Voicemeeter ses mikseri.
- **Göstergeler:** yayın sağlığı (bit hızı, düşen kare), bilgisayar (CPU, FPS, disk), saat, mola sayacı.
- **Birden çok cihaz:** telefon, tablet ve bilgisayar aynı anda bağlanır, hepsi her an aynı şeyi görür. Her cihaza ayrı düzen ve ayrı sayfa verilebilir; cihaza rol verilir (yalnız tetikleyen, kilitli sayfa vb.).
- **Paneller (bilgisayarda):** düğmeleri cihazın birebir ölçüsündeki çerçevede sürükle, büyüt, renk/simge/resim ver.

## Hangi sayfa ne yapar

Programın sol menüsünde **5 başlık ve 22 sayfa** vardır. Simgeler programdakilerle aynıdır.

| Başlık | Altındaki sayfalar |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Yayın** | 1. OBS · 2. Mikser · 3. Sohbet · 4. Ekranlar · 5. Göstergeler · 6. Platformlar · 7. Sohbet komutları |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **İşlevler** | 1. Makrolar · 2. Programlar · 3. Ses efektleri · 4. Otomasyonlar |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Kütüphane** | 1. Kendi düğmelerim · 2. Kategoriler · 3. Düğme şablonları · 4. Hazır düğmeler |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Paneller** | 1. Paneller · 2. Programa göre sayfa · 3. Cihazlar |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Ayarlar** | 1. Genel · 2. Bağlantılar · 3. Rehber · 4. Hata ayıklama |

### <img src="logo/menu/canli.svg" alt="" width="24"> Yayın

Canlı yayınını burada yönetirsin.

| | Sayfa | Burada ne yaparsın |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Sahne değiştirir; kaynak ekler, gizler, sıralarsın. Hazır düzenle yeni sahne kurarsın. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mikser** | OBS'teki sesleri canlı görür, kısar, kapatırsın. Voicemeeter kuruluysa onu da yönetirsin. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Sohbet** | Yayınının sohbetini okursun. Twitch hesabın bağlıyken görünür. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Ekranlar** | Başlıyor, mola ve kısa ara ekranlarını, sosyal bandı ve kayan yazıyı hazırlar, OBS'e gönderirsin. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Göstergeler** | Yayında görünen sayaç, liste, bilgi bandı ve ilerleme çubuklarını kurarsın. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Platformlar** | Twitch hesabını bağlar, takip ve abonelik uyarılarını ayarlar, Çoklu yayını açarsın. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Sohbet komutları** (deneysel) | İzleyici `!foto` gibi bir komut yazınca ne olacağını seçersin. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> İşlevler

Düğmelerine yaptıracağın işleri burada hazırlarsın.

| | Sayfa | Burada ne yaparsın |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Makrolar** | Tuş, program açma, ses, metin gibi adımlardan bir iş kurarsın. Tekerlek ve kaydırıcılar da burada. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Programlar** | Bir programı ekler, kısayollarını düğmeye çevirir, ona özel tekerlek kurarsın. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Ses efektleri** | Alkış, zil, korna gibi sesleri düğmeyle çalarsın. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Otomasyonlar** | Birkaç işi sıraya dizersin; düğmeyle ya da bir olay olunca kendiliğinden çalışır. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Kütüphane

Düğmelerini burada saklarsın.

| | Sayfa | Burada ne yaparsın |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. Kendi düğmelerim** | Hazırladığın düğmeyi saklar, başka panelde yeniden kullanırsın. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Kategoriler** | Düğmelerini gruplara ayırırsın. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Düğme şablonları** | Beğendiğin düğme görünüşünü saklarsın. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Hazır düğmeler** | OBS'teki her şeyi tek basışla düğmeye çevirirsin. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Paneller

Telefonunda ne görüneceğine burada karar verirsin.

| | Sayfa | Burada ne yaparsın |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Paneller** | Düğmeleri telefonunun ölçüsündeki çerçeveye sürükleyip dizer, telefona gönderirsin. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Programa göre sayfa** | Bilgisayarda öne gelen programa göre telefondaki sayfayı değiştirirsin. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Cihazlar** | QR kodla telefon bağlar, yetkisini ve ne göreceğini seçersin. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Ayarlar

Programın kendi ayarları.

| | Sayfa | Burada ne yaparsın |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. Genel** | OBS bağlantısı, görünüm, dil, yedek, sıfırlama, Test botu ve Sorun bildir. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Bağlantılar** | Platform hesapları dışındaki hizmetlerin yeri; bu sürümde boş. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Rehber** | Her özelliğin anlatımını ve adım adım gösterimini bulursun. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Hata ayıklama** | Son komutları, hataları ve yayın performansını görürsün. |

<img src="logo/menu/zil.svg" alt="" width="24"> Menünün en altındaki **zil**, bildirimleri ve yeni sürüm haberini gösterir.

### Ne yapmaz

- Sohbetine yazmaz, hesabından bir şey paylaşmaz; sadece okur.
- Telefona uygulama kurdurmaz, üyelik istemez.
- Verini bize göndermez.
- Kendini güncellemez; yeni sürümü haber verir, sen kurarsın.
- Sohbet ve uyarılar şimdilik **sadece Twitch** ile çalışır. YouTube hesabı yakında; Kick planlanıyor, henüz yok.
- Ev ağının dışından, internet üzerinden kullanılmaz.

## Telefonda nasıl kullanılır

Telefonda ekranın hepsi düğmelerine kalır, menü yer kaplamaz. Her yere **en alttaki ince çubuktan** gidersin.

### 1. Alttaki ince çubuk

<table><tr><td width="400"><img src="logo/ekran/tr-tel-cubuk.png" alt="Ekranın en altındaki çubuk, büyütülmüş" width="380"></td><td>

Üç parçadır:

- **(1) Sol:** dokun, **önceki panele** geçersin.
- **(2) Orta:** dokun, **Panel merkezi** açılır.
- **(3) Sağ:** dokun, **sonraki panele** geçersin.

Sol ve sağ parçanın rengi, gideceğin panelin rengidir. Ortadaki küçük çizgi OBS'i gösterir: yeşilse bağlı, kırmızıysa bağlı değil.

Çubuğa dokunmadan, ekranı parmağınla sağa sola kaydırarak da panel değiştirebilirsin.

</td></tr></table>

### 2. Panel merkezi

Programın telefondaki ana menüsüdür. **Açmak için çubuğun ortasına bir kez dokun.**

<table><tr><td width="290"><img src="logo/ekran/tr-tel-merkez.png" alt="Panel merkezi" width="270"></td><td>

- **(1) Paneller:** bütün düğme sayfaların burada. Birine dokun, o açılır. Basılı tutup sürüklersen sıralarını değiştirirsin.
- **(2) Son paneller:** panellerini küçük resimleriyle gösterir (4. madde).
- **(3) Bölümler:**
  - **Makro:** makro düğmelerin
  - **Ekranlar:** yayında gösterdiğin başlıyor, mola ve ara ekranları
  - **OBS:** sahnelerin ve içindekiler
  - **Mikser:** ses seviyeleri
  - **Ayarlar:** programın ve bu telefonun ayarları
  - **Sohbet:** yayın hesabın bağlıysa burada görünür
- **(4) Yenile:** ekranda bir şey takılırsa sayfayı yeniden yükler.

**Kapatmak için** aşağı çek, boş yere dokun ya da telefonun geri tuşuna bas. Bir bölümden düğmelerine dönmek için de geri tuşu yeter.

</td></tr></table>

### 3. Çok panelin varsa: basılı tut, kaydır

<table><tr><td width="290"><img src="logo/ekran/tr-tel-cubuk-tut.png" alt="Çubuğun ortasına basılı tutup kaydırma" width="270"></td><td>

1. Çubuğun **ortasına basılı tut**. Panellerinin renkleri çubukta yan yana dizilir **(2)**.
2. Parmağını kaldırmadan **sağa ya da sola kaydır**. Parmağının üstünde, seçtiğin panelin küçük resmi ve adı çıkar **(1)**.
3. İstediğine gelince **bırak**; o panel açılır.

</td></tr></table>

### 4. Son paneller

<table><tr><td width="290"><img src="logo/ekran/tr-tel-son-paneller.png" alt="Son paneller" width="270"></td><td>

Telefonunun "son uygulamalar" ekranı gibidir. Panel merkezi → **Son paneller**.

- Karta **dokun (1):** o panele geçersin.
- Kartı **yukarı at:** panel bu telefonda gizlenir. Silinmez; altta çıkan **Geri al** ile ya da Panel merkezi'nden geri gelir.

</td></tr></table>

### 5. Düğmeler: dokun ya da basılı tut

<table><tr><td width="290"><img src="logo/ekran/tr-tel-dugme.png" alt="Köşesinde çark olan düğmeler" width="270"></td><td width="290"><img src="logo/ekran/tr-tel-dugme-ayar.png" alt="Mikrofona basılı tutunca açılan ayar" width="270"></td></tr></table>

- **Dokun:** düğme işini yapar. Mikrofona dokununca mikrofon kapanır, tekrar dokununca açılır.
- **Köşesinde küçük çark olan düğmeye (1) 1 saniye basılı tut:** ayarı açılır (sağdaki resim). Ses seviyesini değiştirip **Onayla ve gönder** dersin.
- **Üstünde "TUT" yazan düğme** yanlışlıkla basılmasın diye korumalıdır; çalışması için basılı tutman gerekir.

Telefonda neyin görüneceği, o cihaza bilgisayardan verdiğin yetkiye göre değişir. Tablette de her şey aynıdır, sadece ekran daha geniştir.

## Gerekenler

- Windows 10 ya da 11
- Bilgisayar ve telefon **aynı ev Wi-Fi'sinde**; Windows'ta bu ağın profili "Özel" olmalı.
- İsteğe bağlı, yayın özellikleri için: OBS Studio 30 veya üstü (WebSocket özelliği içinde gelir)
- **Program internetsiz de çalışır.** Düğmeler, makrolar, ses ve OBS kontrolü ev Wi-Fi'n üzerinden yürür. **İnternet neden gerekli?** Yayın platformlarına bağlanmak (yayın, sohbet, uyarılar), site açan düğmeler ve yeni sürüm haberi için. Sohbet ve uyarılar şimdilik sadece Twitch'te var; YouTube yakında, Kick planlanıyor.

Panel, aynı ağdaki başka cihazların tarayıcısında açılır. Düğmelerin çalışması için cihaza bir kez sertifika yüklenir:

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

1. **Telefonu bağla:** Paneller → Cihazlar'daki QR kodu telefonun kamerasıyla okut. Sonra telefona **bir kez güvenlik sertifikası yükle** (adımlar ekranda). Yükledikten sonra paneli ister tarayıcıdan ister ana ekrandan kullanırsın. **Yüklemezsen panel sadece durumu gösterir, düğmeler çalışmaz;** nedeni aşağıda, *Seni ne koruyor* bölümünde. Önce "şifresiz devam et" dediysen: sertifikayı yükle, Paneller → Cihazlar'dan telefonun yetkisini kaldır ve yeniden eşleştir.
2. **OBS kullanıyorsan bağla (isteğe bağlı):** OBS'i kapat, ilk açılışta ya da Ayarlar → Genel'de *OBS'i bağla* düğmesine bas. Program OBS'in WebSocket ayar dosyasına yazar: WebSocket'i açar, şifre yoksa rastgele bir şifre koyar (var olan şifrene dokunmaz); sonra OBS'i açar ve bağlanır. Kendin yapmak istersen: OBS → Araçlar → WebSocket Sunucu Ayarları → *WebSocket sunucusunu etkinleştir*. Şifreyi kopyalamana gerek yok: yongastream onu OBS'in kendi ayarından okur.
3. **OBS düğmelerini oluştur:** Kütüphane → Hazır düğmeler'de *OBS'ten çek*: OBS'teki her şey hazır düğmelere çevrilir.

4. **Sohbet ve uyarı istiyorsan hesabını bağla (isteğe bağlı):** Yayın → Platformlar → *Hesabı bağla*. Girişi platformun kendi sayfasında yaparsın; şifren programa gelmez. **YouTube hesabı bu sürümde bağlanamaz, yakında gelecek** (satırında *Yakında* yazar); yayınını Çoklu yayın ile YouTube'a gönderebilirsin.

### Başka bir bilgisayarı panel yapmak

Boştaki bir dizüstü bilgisayarı da panele çevirebilirsin; oraya program kurulmaz, tarayıcı yeter. Yol şimdilik telefondan biraz daha uzun; ileride kolaylaştırmayı planlıyoruz. Gerçek ikinci bilgisayarda henüz denenmedi; denersen bize yaz.

1. İki bilgisayar aynı ev ağında olsun. **yongastream'in kurulu olduğu bilgisayarın** IP adresini bul. Şu yollardan biri yeter:
   - **Telefonla (en kolayı):** Paneller → Cihazlar'daki QR kodu telefonla okut. Açılan sayfanın en üstündeki adrese bak: iki noktadan (`:`) önceki noktalı sayılar IP adresidir. Telefonda başka bir şey yapmana gerek yok.
   - **Windows ayarlarından:** Ayarlar → Ağ ve internet → Wi-Fi (kabloluysa Ethernet) → bağlantının özellikleri → *IPv4 adresi*.
   - **Komutla:** Başlat'a `cmd` yaz, Enter'a bas, açılan pencereye `ipconfig` yaz. *IPv4 Adresi* satırına bak.

   Ev ağında adres çoğunlukla `192.168.` ile başlar. Birden fazla adres çıkarsa Wi-Fi ya da Ethernet başlığının altındakini al, VPN'inkini değil. Adres zamanla değişebilir; bağlanmazsa yeniden bak.

2. Öbür bilgisayarın tarayıcısına bu adresi yaz; IP-ADRESİ yerine bulduğun sayıları koy: `http://IP-ADRESİ:8787/kurulum.html`
3. Açılan sayfadaki adımlarla sertifikayı bir kez yükle (Windows ve Mac için ayrı ayrı yazar). Yüklemezsen düğmeler çalışmaz.
4. Panel açılınca yongastream'in kurulu olduğu bilgisayarda Paneller → Cihazlar'da yazan 8 harfli kodu yaz ve o bilgisayarda izin ver.
5. **Bağlandın.** Panel telefondaki gibi çalışır: düğmeye tıklarsın, iş yongastream'in kurulu olduğu bilgisayarda yapılır. Hangi düğmelerin görüneceğini o bilgisayarda Paneller → Paneller'den seçersin. Sayfayı tarayıcıda yer imlerine ekle; sonraki sefer sadece onu aç, bu adımları tekrarlamazsın.

Ayrıntı programın içinde: **Ayarlar → Rehber**.

<p align="center">
  <img src="logo/ekran/tr-guide.png" alt="Rehber" width="640">
</p>

## Güvenlik ve dürüstlük

Bu program telefonunla bilgisayarın arasında bir köprü kurar. Böyle bir programa güvenmeden önce ne yaptığını bilmek hakkın. Aşağıda ne yaptığımızı, neyi yapmadığımızı ve neyi bilmediğimizi olduğu gibi yazdık.

### Bu program nasıl yazıldı

Ben yazılımcı değilim. Programın fikri, tasarımı ve nasıl çalışacağı bana ait; kodun tamamını ise bir yapay zekâ aracı olan Claude Code yazdı. Benim işim neyin yapılacağına karar vermek, güvenlik standartlarını araştırıp uygulanmasını istemek ve sonucu denemekti.

Hikâyenin tamamı, biraz daha az ciddi hâliyle: [Bu program nasıl ortaya çıktı](WHY.tr.md).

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
- **Uygulamayı ana ekrandaki kısayoldan açınca bağlantı şifrelidir.** Sertifika yüklü telefonda tarayıcıdan açınca da öyledir. Şifresiz bağlanan cihaz sadece bakar, bir şey yaptıramaz. Şifreli bağlantıda en yeni şifreleme sürümü (TLS 1.3) kullanılır; eskisi kabul edilmez. Anahtar alışverişi, geleceğin kuantum bilgisayarlarına karşı da dayanıklı bir yöntemle yapılır.
- **Neden sertifika istiyoruz?** Sertifika olmadan telefonla bilgisayar ev ağında şifresiz konuşur. Aynı Wi-Fi'deki biri bu konuşmayı okuyup telefonunun kimliğini kopyalayabilir, sonra senin yerine düğmelere basabilirdi: yayınını kapatabilir, bilgisayarında makro çalıştırabilirdi. Bu yüzden sertifikasız telefona sadece bakma izni veriyoruz. O hâlde bile aynı ağdaki biri panelde görünenleri okuyabilir. Sertifika sadece telefonunla bu bilgisayar arasında, ev ağı adreslerinde geçerlidir; telefonundaki başka hiçbir bağlantıyı etkilemez ve istediğin zaman silebilirsin.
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
