// Türkmorfizm · dil.js · Parçaların kendi yazıları (Türkçe ana dil + İngilizce)
"use strict";
// Parçalar yazılarını T("a.parcalar.<ad>") ile ister. Program kendi dil dosyasında aynı anahtarı verirse onunki kullanılır
// (yongastream: dil/tr.json, dil/en.json); vermezse ya da global T yoksa buradan gelir (sayfa dili: <html lang>, yoksa tr).
// Yeni parça yazısı: önce buraya (tr + en), sonra programın dil dosyasına (isteğe bağlı).
var TURKMORFIZM_DIL = {
  tr: {
    "ad": "Ad", // dil-tr
    "birAdYaz": "Bir ad yaz.", // dil-tr
    "sadeceResimDosyasiSecilebilir": "Sadece resim dosyası seçilebilir", // dil-tr
    "resminYeri": "Resmin yeri", // dil-tr
    "yakinlastir": "Yakınlaştır", // dil-tr
    "uzaklastir": "Uzaklaştır", // dil-tr
    "sigdir": "Sığdır", // dil-tr
    "doldur": "Doldur", // dil-tr
    "hareketliKalsin": "Hareketli kalsın", // dil-tr
    "renk": "Renk ", // dil-tr
    "kendiRenginiSec": "Kendi rengini seç", // dil-tr
    "kendiRengin": "Kendi rengin", // dil-tr
    "deger": "Değer", // dil-tr
    "db": "-∞ dB", // dil-tr
    "sessizeAl": "Sessize al", // dil-tr
    "oncekiPanel": "Önceki panel", // dil-tr
    "sonrakiPanel": "Sonraki panel", // dil-tr
    "sira": "Sıra", // dil-tr
    "sirasiniDegistir": "Sırasını değiştir", // dil-tr
    "eklenecekler": "Eklenecekler", // dil-tr
    "siraDolu": "Sıra dolu", // dil-tr
    "silindi": "Silindi", // dil-tr
    "yukariTasi": "Yukarı taşı", // dil-tr
    "ayrintiyiGoster": "Ayrıntıyı göster", // dil-tr
    "asagidaDevamiVar": "Aşağıda devamı var", // dil-tr
    "ayrintiyiGizle": "Ayrıntıyı gizle", // dil-tr
    "asagiTasi": "Aşağı taşı", // dil-tr
    "sayfalar": "Sayfalar", // dil-tr
    "onceki": "Önceki", // dil-tr
    "oynat": "Oynat", // dil-tr
    "sonraki": "Sonraki", // dil-tr
    "buBilgisayardaYok": "Bu bilgisayarda yok", // dil-tr
    "calanYok": "Çalan yok", // dil-tr
    "duraklat": "Duraklat", // dil-tr
    "konum": "Konum", // dil-tr
    "medyaKaynagi": "Medya kaynağı", // dil-tr
    "henuzMaddeYok": "Henüz madde yok", // dil-tr
    "resimEnFazla": "Resim {mb} MB'tan büyük olamaz", // dil-tr
    "artirEtiket": "{ad} artır", // dil-tr
    "sesiAcKucuk": "sesi aç", // dil-tr
    "sessizeAlKucuk": "sessize al", // dil-tr
    "kaynaktanSec": "{sayi} kaynaktan seç", // dil-tr
    "gorevCubuguEtiket": "Görev çubuğu: {adlar}", // dil-tr
    "dpYuzey": "Dokunmatik yüzey", "dpKlavye": "Klavye", // dil-tr
    "geri10": "10 sn geri", // dil-tr
    "ileri10": "10 sn ileri", // dil-tr
    "azaltEtiket": "{ad} azalt", // dil-tr
    "yukleniyor": "Yükleniyor…", // dil-tr
    "kutuphanedenSec": "Kütüphaneden seç", // dil-tr
    "resimSec": "Resim seç", // dil-tr
    "resmiAyarla": "Resmi ayarla", // dil-tr
    "resmiKaldir": "Resmi kaldır", // dil-tr
    "kutuphaneBos": "Kütüphanede dosya yok", // dil-tr
    "klasoruAc": "Klasörü aç", // dil-tr
    "kutuphaneGenel": "Genel", // dil-tr
    "kutuphaneDolu": "Hepsi gösterilemedi; klasörde çok dosya var", // dil-tr
    "pencereKucult": "Küçült", // dil-tr
    "pencereBuyut": "Büyüt", // dil-tr
    "pencereGeri": "Önceki boyut", // dil-tr
    "pencereKapat": "Kapat", // dil-tr
    "adimSira": "Adım {n} / {toplam}", // dil-tr
    "desen": "Desen", // dil-tr
    "desenTema": "Temanın deseni", // dil-tr
    "programAcik": "Program açık", // dil-tr
    "programOnde": "Program önde", // dil-tr
    "makroDugmesi": "Makro düğmesi", // dil-tr
    "desenYok": "Desensiz", // dil-tr
    "pencereCubugu": "Pencere çubuğu", // dil-tr
    "renk.adacayi": "Adaçayı", // dil-tr
    "renk.turkuaz": "Turkuaz", // dil-tr
    "renk.cini": "Çini mavisi", // dil-tr
    "renk.mercan": "Mercan", // dil-tr
    "renk.gulkurusu": "Gülkurusu", // dil-tr
    "renk.lal": "Lâl", // dil-tr
    "renk.lavanta": "Lavanta", // dil-tr
    "renk.ihlamur": "Ihlamur", // dil-tr
    "renk.fistiki": "Fıstıki", // dil-tr
    "renk.ayva": "Ayva", // dil-tr
    "renk.civit": "Çivit", // dil-tr
    "renk.semerkant": "Semerkant", // dil-tr
    "renk.halic": "Haliç zümrüdü", // dil-tr
    "renk.kokboya": "Kökboya", // dil-tr
    "renk.bakir": "Bakır", // dil-tr
    "renk.ceviz": "Ceviz", // dil-tr
    "renk.kursun": "Kurşun", // dil-tr
    "renk.patlican": "Patlıcan", // dil-tr
    "renk.ak": "Ak", // dil-tr
    "renk.kara": "Kara", // dil-tr
    "kaydedilmemisDegisiklik": "Kaydedilmemiş değişiklik var", // dil-tr
    "kaydedilmemisMesaj": "Bu penceredeki değişiklikler henüz kaydedilmedi.", // dil-tr
    "kaydetVeCik": "Kaydet ve çık", // dil-tr
    "kaydetmedenCik": "Kaydetmeden çık", // dil-tr
    "birSeyYaz": "Bir şey yaz.", // dil-tr
    "baglanmayiDeniyor": "bağlanmayı deniyor", // dil-tr
    "gosterim": "Gösterim", // dil-tr
    "bastanOynat": "Baştan oynat", // dil-tr
    "adimaGit": "{n}. adıma git", // dil-tr
    "tuval": "Tuval", // dil-tr
    "kutu": "Kutu", // dil-tr
    "kutuEkle": "Kutu ekle", // dil-tr
    "kutununTuru": "Kutunun türü", // dil-tr
    "kutuyuSil": "Kutuyu sil", // dil-tr
    "onceBirKutuSec": "Önce bir kutu seç", // dil-tr
    "enFazlaKutu": "En fazla {n} kutu", // dil-tr
    "kutuIcerigi": "Hangisi" // dil-tr
  },
  en: {
    "ad": "Name",
    "birAdYaz": "Write a name.",
    "sadeceResimDosyasiSecilebilir": "Only image files can be chosen",
    "resminYeri": "Image position",
    "yakinlastir": "Zoom in",
    "uzaklastir": "Zoom out",
    "sigdir": "Fit",
    "doldur": "Fill",
    "hareketliKalsin": "Keep it animated",
    "renk": "Color ",
    "kendiRenginiSec": "Choose your own color",
    "kendiRengin": "Your color",
    "deger": "Value",
    "db": "-∞ dB",
    "sessizeAl": "Mute",
    "oncekiPanel": "Previous panel",
    "sonrakiPanel": "Next panel",
    "sira": "Order",
    "sirasiniDegistir": "Reorder",
    "eklenecekler": "To add",
    "siraDolu": "The queue is full",
    "silindi": "Deleted",
    "yukariTasi": "Move up",
    "ayrintiyiGoster": "Show details",
    "asagidaDevamiVar": "More below",
    "ayrintiyiGizle": "Hide details",
    "asagiTasi": "Move down",
    "sayfalar": "Pages",
    "onceki": "Previous",
    "oynat": "Play",
    "sonraki": "Next",
    "buBilgisayardaYok": "Not on this computer",
    "calanYok": "Nothing playing",
    "duraklat": "Pause",
    "konum": "Position",
    "medyaKaynagi": "Media source",
    "henuzMaddeYok": "No items yet",
    "resimEnFazla": "The image can't be larger than {mb} MB",
    "artirEtiket": "Increase {ad}",
    "sesiAcKucuk": "unmute",
    "sessizeAlKucuk": "mute",
    "kaynaktanSec": "choose from {sayi} sources",
    "gorevCubuguEtiket": "Taskbar: {adlar}",
    "dpYuzey": "Touchpad", "dpKlavye": "Keyboard",
    "geri10": "Back 10 s",
    "ileri10": "Forward 10 s",
    "azaltEtiket": "Decrease {ad}",
    "yukleniyor": "Loading…",
    "kutuphanedenSec": "Choose from library",
    "resimSec": "Choose image",
    "resmiAyarla": "Set image",
    "resmiKaldir": "Remove image",
    "kutuphaneBos": "No files in the library",
    "klasoruAc": "Open folder",
    "kutuphaneGenel": "General",
    "kutuphaneDolu": "Not everything could be shown; the folder has too many files",
    "pencereKucult": "Minimize",
    "pencereBuyut": "Maximize",
    "pencereGeri": "Restore",
    "pencereKapat": "Close",
    "adimSira": "Step {n} of {toplam}",
    "desen": "Pattern",
    "desenTema": "Theme pattern",
    "programAcik": "App is open",
    "programOnde": "App is in front",
    "makroDugmesi": "Macro button",
    "desenYok": "No pattern",
    "pencereCubugu": "Window bar",
    "renk.adacayi": "Sage",
    "renk.turkuaz": "Turquoise",
    "renk.cini": "Tile blue",
    "renk.mercan": "Coral",
    "renk.gulkurusu": "Dusty rose",
    "renk.lal": "Ruby",
    "renk.lavanta": "Lavender",
    "renk.ihlamur": "Linden",
    "renk.fistiki": "Pistachio",
    "renk.ayva": "Quince",
    "renk.civit": "Indigo",
    "renk.semerkant": "Samarkand blue",
    "renk.halic": "Golden Horn emerald",
    "renk.kokboya": "Madder red",
    "renk.bakir": "Copper",
    "renk.ceviz": "Walnut",
    "renk.kursun": "Lead grey",
    "renk.patlican": "Aubergine",
    "renk.ak": "White",
    "renk.kara": "Black",
    "kaydedilmemisDegisiklik": "Unsaved changes",
    "kaydedilmemisMesaj": "The changes in this window haven't been saved yet.",
    "kaydetVeCik": "Save and exit",
    "kaydetmedenCik": "Exit without saving",
    "birSeyYaz": "Write something.",
    "baglanmayiDeniyor": "trying to connect",
    "gosterim": "Walkthrough",
    "bastanOynat": "Play from the start",
    "adimaGit": "Go to step {n}",
    "tuval": "Canvas",
    "kutu": "Box",
    "kutuEkle": "Add box",
    "kutununTuru": "Box type",
    "kutuyuSil": "Delete box",
    "onceBirKutuSec": "Select a box first",
    "enFazlaKutu": "At most {n} boxes",
    "kutuIcerigi": "Which one"
  }
};
