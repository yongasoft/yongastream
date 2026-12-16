; yongastream kurulum ekleri (electron-builder NSIS)
; Kurulum açılırken dil sorulur (package.json nsis.installerLanguages + displayLanguageSelector; programın dokuz dili). Windows dili
; seçili gelir, listede yoksa ilk dil (en_US). "Kurmadan önce oku" metni masaustu/kurulum/license_<dil>.txt. Seçim program diline taşınmaz.
; Yeni dil: installerLanguages + license_<dil>.txt + aşağıdaki iki LangString.

; Dil sorusu her Windows'ta bütün dilleri göstersin. Bu pencere dil seçilmeden açılır: yazısı dillerin kendi sözüyle "dil"
!define MUI_LANGDLL_ALLLANGUAGES
!define LANGFILE_LANGDLL_FMT "%NATIVENAME%" ; her dil kendi adıyla (日本語, Русский)
!define MUI_LANGDLL_WINDOWTITLE "yongastream"
!define MUI_LANGDLL_INFO "Language · Dil · Sprache · Idioma · Langue · Bahasa · 言語 · Язык"

; Okuma sayfasının üstündeki "page down tuşuna bas" satırının yerine sade söz (NSIS'in kendi ayarı; sayfadan önce tanımlanmalı)
!define MUI_LICENSEPAGE_TEXT_TOP "$(yongaOkuUst)"

; Pencerenin altındaki sürüm yazısı: "yongastream <sürüm> beta". "beta" ibaresi tek kaynaktan, package.json "yongaAsama"
; alanından okunur (alan yoksa ya da boşsa sadece sürüm yazar). Kullanıcıya görünen yazılar dokuz dilde (LangString).
!macro customHeader
  !searchparse /noerrors /file "${PROJECT_DIR}\package.json" `"yongaAsama": "` YONGA_ASAMA `"`
  !ifdef YONGA_ASAMA
    BrandingText "${PRODUCT_NAME} ${VERSION} ${YONGA_ASAMA}"
  !endif
  LangString yongaOkuUst ${LANG_TURKISH} "Program ne yapar, nereye bağlanır: aşağı kaydırarak oku."
  LangString yongaOkuUst ${LANG_ENGLISH} "What the program does and what it connects to: scroll down to read."
  LangString yongaOkuUst ${LANG_GERMAN} "Was das Programm macht und womit es sich verbindet: zum Lesen nach unten scrollen."
  LangString yongaOkuUst ${LANG_SPANISHINTERNATIONAL} "Qué hace el programa y a qué se conecta: desplázate hacia abajo para leerlo."
  LangString yongaOkuUst ${LANG_FRENCH} "Ce que fait le programme et à quoi il se connecte : faites défiler pour lire."
  LangString yongaOkuUst ${LANG_INDONESIAN} "Apa yang dilakukan program dan ke mana terhubung: gulir ke bawah untuk membaca."
  LangString yongaOkuUst ${LANG_JAPANESE} "プログラムの動作と接続先です。下にスクロールしてお読みください。"
  LangString yongaOkuUst ${LANG_PORTUGUESEBR} "O que o programa faz e a que se conecta: role para baixo para ler."
  LangString yongaOkuUst ${LANG_RUSSIAN} "Что делает программа и к чему подключается: прокрутите вниз, чтобы прочитать."
  LangString yongaAyarSoru ${LANG_TURKISH} "Ayarların ve dosyaların da silinsin mi?$\r$\n$\r$\n- Düğmeler, ekranlar, eşleşmiş telefonlar, OBS şifresi, sertifika$\r$\n- Klipler ve fotoğraflar, ekran görüntüleri$\r$\n- Yonga Kütüphanesi klasöründeki kendi dosyaların$\r$\n- Yedekler$\r$\n$\r$\nSilinenler geri gelmez; istediğin dosyayı önce başka yere kopyala.$\r$\n$\r$\nHayır dersen yeniden kurduğunda kaldığın yerden devam edersin.$\r$\n$\r$\nNot: Telefona yüklediğin sertifikayı telefonun ayarlarından (Güvenilen kimlik bilgileri / Profiller) ayrıca silebilirsin."
  LangString yongaAyarSoru ${LANG_ENGLISH} "Also delete your settings and files?$\r$\n$\r$\n- Buttons, screens, paired phones, OBS password, certificate$\r$\n- Clips and photos, screenshots$\r$\n- Your own files in the Yonga Library folder$\r$\n- Backups$\r$\n$\r$\nDeleted items can't be recovered; copy anything you want to keep somewhere else first.$\r$\n$\r$\nIf you say No, you can pick up where you left off when you reinstall.$\r$\n$\r$\nNote: You can remove the certificate you installed on your phone separately in the phone's settings (Trusted credentials / Profiles)."
  LangString yongaAyarSoru ${LANG_GERMAN} "Auch deine Einstellungen und Dateien löschen?$\r$\n$\r$\n- Tasten, Bildschirme, gekoppelte Handys, OBS-Passwort, Zertifikat$\r$\n- Clips und Fotos, Screenshots$\r$\n- Deine eigenen Dateien im Ordner Yonga-Bibliothek$\r$\n- Sicherungen$\r$\n$\r$\nGelöschtes lässt sich nicht wiederherstellen; kopiere vorher, was du behalten willst.$\r$\n$\r$\nBei Nein machst du nach einer Neuinstallation dort weiter, wo du aufgehört hast.$\r$\n$\r$\nHinweis: Das auf dem Handy installierte Zertifikat kannst du separat in den Handy-Einstellungen entfernen (Vertrauenswürdige Anmeldedaten / Profile)."
  LangString yongaAyarSoru ${LANG_SPANISHINTERNATIONAL} "¿Borrar también tus ajustes y archivos?$\r$\n$\r$\n- Botones, pantallas, teléfonos emparejados, contraseña de OBS, certificado$\r$\n- Clips y fotos, capturas de pantalla$\r$\n- Tus propios archivos de la carpeta Biblioteca Yonga$\r$\n- Copias de seguridad$\r$\n$\r$\nLo borrado no se recupera; copia antes en otro sitio lo que quieras conservar.$\r$\n$\r$\nSi respondes No, al volver a instalar sigues donde lo dejaste.$\r$\n$\r$\nNota: el certificado que instalaste en el teléfono se quita aparte, en los ajustes del teléfono (Credenciales de confianza / Perfiles)."
  LangString yongaAyarSoru ${LANG_FRENCH} "Supprimer aussi vos réglages et vos fichiers ?$\r$\n$\r$\n- Boutons, écrans, téléphones associés, mot de passe OBS, certificat$\r$\n- Clips et photos, captures d’écran$\r$\n- Vos propres fichiers du dossier Bibliothèque Yonga$\r$\n- Sauvegardes$\r$\n$\r$\nLa suppression est définitive ; copiez d’abord ailleurs ce que vous voulez garder.$\r$\n$\r$\nSi vous répondez Non, vous reprendrez là où vous en étiez après une réinstallation.$\r$\n$\r$\nRemarque : le certificat installé sur le téléphone se supprime à part, dans les réglages du téléphone (Certificats de confiance / Profils)."
  LangString yongaAyarSoru ${LANG_INDONESIAN} "Hapus juga pengaturan dan berkas Anda?$\r$\n$\r$\n- Tombol, layar, ponsel yang dipasangkan, kata sandi OBS, sertifikat$\r$\n- Klip dan foto, tangkapan layar$\r$\n- Berkas Anda sendiri di folder Pustaka Yonga$\r$\n- Cadangan$\r$\n$\r$\nYang dihapus tidak bisa dikembalikan; salin dulu ke tempat lain apa yang ingin disimpan.$\r$\n$\r$\nJika memilih Tidak, Anda bisa melanjutkan dari tempat terakhir saat memasangnya lagi.$\r$\n$\r$\nCatatan: sertifikat yang dipasang di ponsel dapat dihapus terpisah di pengaturan ponsel (Kredensial tepercaya / Profil)."
  LangString yongaAyarSoru ${LANG_JAPANESE} "設定とファイルも削除しますか？$\r$\n$\r$\n- ボタン、画面、ペアリングしたスマホ、OBSのパスワード、証明書$\r$\n- クリップと写真、スクリーンショット$\r$\n- Yongaライブラリフォルダー内の自分のファイル$\r$\n- バックアップ$\r$\n$\r$\n削除したものは元に戻せません。残したいものは先に別の場所へコピーしてください。$\r$\n$\r$\n「いいえ」を選ぶと、再インストールしたときに続きから使えます。$\r$\n$\r$\n注意：スマホに入れた証明書は、スマホの設定（信頼できる認証情報／プロファイル）から別に削除できます。"
  LangString yongaAyarSoru ${LANG_PORTUGUESEBR} "Apagar também as suas configurações e os seus arquivos?$\r$\n$\r$\n- Botões, telas, celulares pareados, senha do OBS, certificado$\r$\n- Clipes e fotos, capturas de tela$\r$\n- Os seus próprios arquivos na pasta Biblioteca Yonga$\r$\n- Backups$\r$\n$\r$\nO que for apagado não volta; antes, copie para outro lugar o que quiser guardar.$\r$\n$\r$\nSe responder Não, ao reinstalar você continua de onde parou.$\r$\n$\r$\nObservação: o certificado instalado no celular pode ser removido à parte, nas configurações do celular (Credenciais confiáveis / Perfis)."
  LangString yongaAyarSoru ${LANG_RUSSIAN} "Удалить также ваши настройки и файлы?$\r$\n$\r$\n- Кнопки, экраны, сопряжённые телефоны, пароль OBS, сертификат$\r$\n- Клипы и фото, снимки экрана$\r$\n- Ваши собственные файлы в папке «Библиотека Yonga»$\r$\n- Резервные копии$\r$\n$\r$\nУдалённое не восстановить; сначала скопируйте в другое место то, что хотите сохранить.$\r$\n$\r$\nЕсли ответить «Нет», после новой установки вы продолжите с того же места.$\r$\n$\r$\nПримечание: сертификат, установленный на телефон, удаляется отдельно в настройках телефона (Надёжные сертификаты / Профили)."
!macroend

; Kurulunca: güvenlik duvarına izin. Sadece gelen bağlantı, sadece özel ağ (ev ağı),
; sadece programın kendi exe'si ve kendi iki TCP portu (8787 kurulum sayfası, 8788 şifreli telefon bağlantısı).
; Ortak ağda (kafe, otel) izin yok. Port ayar.json'da elle değiştirilirse bu kural yeni portu kapsamaz.
!macro customInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="yongastream"'
  nsExec::Exec 'netsh advfirewall firewall add rule name="yongastream" dir=in action=allow program="$INSTDIR\yongastream.exe" protocol=TCP localport=8787,8788 enable=yes profile=private'
  ; Simge değişince Windows eski simgeyi önbellekte tutabiliyor (görev çubuğu, sabitlenmiş kısayol): Gezgin'e simgeleri yenilemesini söyle
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

; Kaldırılınca: güvenlik duvarı izni silinir. Ayarlar varsayılan olarak KALIR (güncellemede hiç sorulmaz,
; sessiz kaldırmada silinmez); sadece kullanıcı "Evet" derse silinir.
!macro customUnInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="yongastream"'
  ${ifNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "$(yongaAyarSoru)" /SD IDNO IDNO yongaAyarKalsin
      SetShellVarContext current
      RMDir /r "$APPDATA\yongastream"
      SetShellVarContext all
    yongaAyarKalsin:
  ${endIf}
!macroend
