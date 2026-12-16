// Tanıma parçası: Adobe Photoshop (Windows). Altyapı: sunucu/kisayollar.js.
//
// KAYNAK ve SÜRÜM:
//   - İş listesi (hangi işler, İngilizce adları) ve "standart" tuşlar: Adobe'nin kurulumla gelen varsayılan kısayol dosyası
//     "Default Keyboard Shortcuts.kys" (Photoshop 2026, 27.11, Locales\tr_TR; 17.11.2026'da geliştirme bilgisayarında okundu) ve
//     Adobe'nin "Default keyboard shortcuts" yardım sayfasının ABD klavyesi tablosu. Not: Adobe'nin güncel yardım sayfası
//     (helpx …/view-keyboard-shortcuts.html, son güncelleme 8 Eylül 2026) artık tablo vermiyor, programdaki Düzen → Klavye
//     Kısayolları penceresine yönlendiriyor; bu yüzden asıl doğru kaynak kurulumdaki dosyadır ve çalışırken o okunur.
//   - Aşağıdaki "tus" alanı ABD klavyesindeki yerdir (kurulum dosyası bulunamazsa kullanılır).
//   - Kullanıcının değiştirdikleri: Adobe'nin "Photoshop preference file locations" sayfası (son güncelleme 28 Eylül 2026):
//     "Keyboard Shortcuts.psp" ve "Keyboard Shortcuts Primary.psp", %APPDATA%\Adobe\Adobe Photoshop <yıl>\Adobe Photoshop <yıl> Settings.
//     DOĞRULANMADI: bu iki dosya geliştirme bilgisayarında yok (kısayol hiç değiştirilmemiş); içlerinin .kys ile aynı XML biçiminde
//     olduğu varsayılıyor. XML değilse okunmaz ("okunamadı" denir), standart liste yine gelir.
//
// .kys biçimi (kurulumdaki dosyadan doğrulandı): XML, <photoshop-keyboard-shortcuts version="4">; menü işleri
//   <command kind="static" id="101" name="Undo"><shortcut>Ctrl+Z</shortcut></command>, araçlar <tool name="Brush Tool" …>B</tool>.
//   Adlar dil ne olursa olsun İngilizce; tuşlar YAZI olarak ve programın diline göre ("Ctrl+ı", "Ü"): altyapı bu bilgisayarın
//   klavye düzeninde fiziksel tuşa çevirir. Boş <shortcut></shortcut> = kısayol yok.
import fs from "node:fs";
import path from "node:path";

const EN_COK_DOSYA = 2 * 1024 * 1024;

// [kimlik, kategori, İngilizce ad (.kys'teki ad), Türkçe ad, simge, ABD tuşu, tür ("arac" | "komut"), artır/azalt çifti]
const L = [
  ["tasima", "Araçlar", "Move Tool", "Taşıma aracı", "tasima", "V", "arac"],
  ["dikdortgenSecim", "Araçlar", "Rectangular Marquee Tool", "Dikdörtgen seçim", "secim", "M", "arac"],
  ["kement", "Araçlar", "Lasso Tool", "Kement", "kement", "L", "arac"],
  ["hizliSecim", "Araçlar", "Quick Selection Tool", "Hızlı seçim", "degnek", "W", "arac"],
  ["sihirliDegnek", "Araçlar", "Magic Wand Tool", "Sihirli değnek", "degnek", "W", "arac"],
  ["kirp", "Araçlar", "Crop Tool", "Kırp", "kirp", "C", "arac"],
  ["damlalik", "Araçlar", "Eyedropper Tool", "Damlalık", "damlalik", "I", "arac"],
  ["noktaDuzelt", "Araçlar", "Spot Healing Brush Tool", "Nokta düzeltme fırçası", "yara", "J", "arac"],
  ["firca", "Araçlar", "Brush Tool", "Fırça", "firca", "B", "arac"],
  ["kalem", "Araçlar", "Pencil Tool", "Kurşun kalem", "kalem", "B", "arac"],
  ["damga", "Araçlar", "Clone Stamp Tool", "Klonlama damgası", "damga", "S", "arac"],
  ["silgi", "Araçlar", "Eraser Tool", "Silgi", "silgi", "E", "arac"],
  ["degrade", "Araçlar", "Gradient Tool", "Degrade", "egim", "G", "arac"],
  ["kova", "Araçlar", "Paint Bucket Tool", "Boya kovası", "kova", "G", "arac"],
  ["yolKalemi", "Araçlar", "Pen Tool", "Kalem (yol)", "yolKalemi", "P", "arac"],
  ["yazi", "Araçlar", "Horizontal Type Tool", "Yatay yazı", "yazi", "T", "arac"],
  ["dikdortgen", "Araçlar", "Rectangle Tool", "Dikdörtgen (şekil)", "sekil", "U", "arac"],
  ["el", "Araçlar", "Hand Tool", "El (kaydır)", "el", "H", "arac"],
  ["gorunumDondur", "Araçlar", "Rotate View Tool", "Görünümü döndür", "dondur", "R", "arac"],
  ["yakinlastirmaAraci", "Araçlar", "Zoom Tool", "Yakınlaştırma aracı", "yakinlastir", "Z", "arac"],

  ["fircaKucult", "Fırça ve renk", "Decrease Brush Size", "Fırçayı küçült", "fircaEksi", "[", "arac", ["fircaBoyu", "eksi"]],
  ["fircaBuyut", "Fırça ve renk", "Increase Brush Size", "Fırçayı büyüt", "fircaArti", "]", "arac", ["fircaBoyu", "arti"]],
  ["sertlikAzalt", "Fırça ve renk", "Decrease Brush Hardness", "Sertliği azalt", "sertlik", "{", "arac", ["sertlik", "eksi"]],
  ["sertlikArtir", "Fırça ve renk", "Increase Brush Hardness", "Sertliği artır", "sertlik", "}", "arac", ["sertlik", "arti"]],
  ["oncekiFirca", "Fırça ve renk", "Previous Brush", "Önceki fırça", "firca", ",", "arac", ["fircaSec", "eksi"]],
  ["sonrakiFirca", "Fırça ve renk", "Next Brush", "Sonraki fırça", "firca", ".", "arac", ["fircaSec", "arti"]],
  ["varsayilanRenk", "Fırça ve renk", "Default Foreground/Background Colors", "Varsayılan renkler", "varsayilanRenk", "D", "arac"],
  ["renkDegis", "Fırça ve renk", "Switch Foreground/Background Colors", "Ön/arka rengi değiştir", "renkDegis", "X", "arac"],
  ["hizliMaske", "Fırça ve renk", "Toggle Standard/Quick Mask Modes", "Hızlı maske", "maske", "Q", "arac"],

  ["yakinlastir", "Görünüm", "Zoom In", "Yakınlaştır", "yakinlastir", "Ctrl+=", "komut", ["yakinlastirma", "arti"]],
  ["uzaklastir", "Görünüm", "Zoom Out", "Uzaklaştır", "uzaklastir", "Ctrl+-", "komut", ["yakinlastirma", "eksi"]],
  ["ekranaSigdir", "Görünüm", "Fit on Screen", "Ekrana sığdır", "tamekran", "Ctrl+0", "komut"],
  ["yuzde100", "Görünüm", "100%", "Gerçek boyut (%100)", "ekran", "Ctrl+1", "komut"],
  ["ekranModu", "Görünüm", "Toggle Screen Modes", "Ekran modu", "tamekran", "F", "arac"],
  ["cetveller", "Görünüm", "Rulers", "Cetveller", "cetvel", "Ctrl+R", "komut"],
  ["kilavuzlar", "Görünüm", "Guides", "Kılavuzlar", "kilavuz", "Ctrl+;", "komut"],
  ["izgara", "Görünüm", "Grid", "Izgara", "izgara", "Ctrl+'", "komut"],

  ["geriAl", "Düzen", "Undo", "Geri al", "geriAl", "Ctrl+Z", "komut", ["gecmis", "eksi"]],
  ["yinele", "Düzen", "Redo", "Yinele", "ileriAl", "Shift+Ctrl+Z", "komut", ["gecmis", "arti"]],
  ["sonDurum", "Düzen", "Toggle Last State", "Son durumu aç/kapat", "geriAl", "Alt+Ctrl+Z", "komut"],
  ["kes", "Düzen", "Cut", "Kes", "makas", "Ctrl+X", "komut"],
  ["kopyala", "Düzen", "Copy", "Kopyala", "kopyala", "Ctrl+C", "komut"],
  ["yapistir", "Düzen", "Paste", "Yapıştır", "yapistir", "Ctrl+V", "komut"],
  ["yerineYapistir", "Düzen", "Paste in Place", "Yerine yapıştır", "yapistir", "Shift+Ctrl+V", "komut"],
  ["serbestDonustur", "Düzen", "Free Transform", "Serbest dönüştür", "donustur", "Ctrl+T", "komut"],
  ["doldur", "Düzen", "Fill...", "Doldur", "kova", "Shift+F5", "komut"],

  ["tumunuSec", "Seçim", "All", "Tümünü seç", "secim", "Ctrl+A", "komut"],
  ["secimiKaldir", "Seçim", "Deselect", "Seçimi kaldır", "kapat", "Ctrl+D", "komut"],
  ["yenidenSec", "Seçim", "Reselect", "Yeniden seç", "secim", "Shift+Ctrl+D", "komut"],
  ["secimiTersCevir", "Seçim", "Inverse", "Seçimi ters çevir", "ters", "Shift+Ctrl+I", "komut"],
  ["yumusat", "Seçim", "Feather...", "Kenarı yumuşat", "secim", "Shift+F6", "komut"],

  ["yeniKatman", "Katmanlar", "Layer...", "Yeni katman", "katman", "Shift+Ctrl+N", "komut"],
  ["kopyalaKatman", "Katmanlar", "Layer Via Copy", "Kopyalayarak katman", "kopyala", "Ctrl+J", "komut"],
  ["keserekKatman", "Katmanlar", "Layer Via Cut", "Keserek katman", "makas", "Shift+Ctrl+J", "komut"],
  ["birlestir", "Katmanlar", "Merge Layers", "Katmanları birleştir", "birlestir", "Ctrl+E", "komut"],
  ["gorunenleriBirlestir", "Katmanlar", "Merge Visible", "Görünenleri birleştir", "birlestir", "Shift+Ctrl+E", "komut"],
  ["grupla", "Katmanlar", "Group Layers", "Grupla", "klasor", "Ctrl+G", "komut"],
  ["grubuCoz", "Katmanlar", "Ungroup Layers", "Grubu çöz", "klasor", "Shift+Ctrl+G", "komut"],
  ["kirpmaMaskesi", "Katmanlar", "Create Clipping Mask", "Kırpma maskesi", "maske", "Alt+Ctrl+G", "komut"],
  ["oneGetir", "Katmanlar", "Bring Forward", "Bir öne getir", "yukari", "Ctrl+]", "komut", ["katmanSira", "arti"]],
  ["geriGonder", "Katmanlar", "Send Backward", "Bir geri gönder", "asagi", "Ctrl+[", "komut", ["katmanSira", "eksi"]],
  ["enOne", "Katmanlar", "Bring to Front", "En öne getir", "yukari", "Shift+Ctrl+]", "komut"],
  ["enArkaya", "Katmanlar", "Send to Back", "En arkaya gönder", "asagi", "Shift+Ctrl+[", "komut"],
  ["katmanlariGizle", "Katmanlar", "Hide Layers", "Katmanları gizle", "gozKapali", "Ctrl+,", "komut"],

  ["duzeyler", "Renk ayarı", "Levels...", "Düzeyler", "seviye", "Ctrl+L", "komut"],
  ["egriler", "Renk ayarı", "Curves...", "Eğriler", "egri", "Ctrl+M", "komut"],
  ["tonDoygunluk", "Renk ayarı", "Hue/Saturation...", "Ton/Doygunluk", "filtre", "Ctrl+U", "komut"],
  ["siyahBeyaz", "Renk ayarı", "Black & White...", "Siyah beyaz", "ters", "Alt+Shift+Ctrl+B", "komut"],
  ["renksizlestir", "Renk ayarı", "Desaturate", "Rengini al", "filtre", "Shift+Ctrl+U", "komut"],
  ["tersCevir", "Renk ayarı", "Invert", "Renkleri ters çevir", "ters", "Ctrl+I", "komut"],
  ["resimBoyutu", "Renk ayarı", "Image Size...", "Resim boyutu", "donustur", "Alt+Ctrl+I", "komut"],

  ["yeni", "Dosya", "New...", "Yeni belge", "arti", "Ctrl+N", "komut"],
  ["ac", "Dosya", "Open...", "Aç", "klasor", "Ctrl+O", "komut"],
  ["kaydet", "Dosya", "Save", "Kaydet", "kaydet", "Ctrl+S", "komut"],
  ["farkliKaydet", "Dosya", "Save As...", "Farklı kaydet", "kaydet", "Shift+Ctrl+S", "komut"],
  ["kapat", "Dosya", "Close", "Kapat", "kapat", "Ctrl+W", "komut"],
  ["disaAktar", "Dosya", "Export As...", "Dışa aktar", "kur", "Alt+Shift+Ctrl+W", "komut"],
  ["hizliPng", "Dosya", "Quick Export PNG", "Hızlı PNG dışa aktar", "kur", "Shift+Ctrl+'", "komut"],
];

const isler = L.map(([id, kat, adEn, ad, simge, tus, tur, cift]) => ({ id, kat, adEn, ad, simge, tus, tur, cift: cift ? cift[0] : "", yon: cift ? cift[1] : "" }));

// ---- Kurulumlar: sabit klasör kalıbı ----
// %ProgramFiles%\Adobe\Adobe Photoshop <yıl>[ (Beta)]\Photoshop.exe; ayarlar %APPDATA%\Adobe\<aynı ad>\<aynı ad> Settings
const KLASOR = /^Adobe Photoshop(?: (\d{4}))?(?: \(Beta\))?$/;
function kurulumlar(kuruluEslesen) {
  const kokler = [process.env.ProgramFiles, process.env.ProgramW6432].filter(Boolean).map((k) => path.join(k, "Adobe"));
  // Kurulu programlar listesinde başka bir yere kurulmuş Photoshop da olabilir: onun da bir üst klasörü taranır
  kuruluEslesen.forEach((k) => { if (k.yol && /\\photoshop\.exe$/i.test(k.yol)) kokler.push(path.dirname(path.dirname(k.yol))); });
  const goruldu = new Set(), l = [];
  for (const kok of [...new Set(kokler.map((k) => k.toLowerCase()))]) {
    let ogeler = [];
    try { ogeler = fs.readdirSync(kok, { withFileTypes: true }); } catch { continue; }
    for (const o of ogeler) {
      if (!o.isDirectory() || !KLASOR.test(o.name)) continue;
      const klasor = path.join(kok, o.name), exeYol = path.join(klasor, "Photoshop.exe");
      if (goruldu.has(klasor.toLowerCase()) || !fs.existsSync(exeYol)) continue;
      goruldu.add(klasor.toLowerCase());
      l.push({ anahtar: o.name.replace(/^Adobe Photoshop ?/, "").replace(/[^\w()]+/g, "") || "ps", ad: o.name, exe: "photoshop.exe", exeYol, klasor, klasorAdi: o.name });
    }
  }
  return l.sort((a, b) => b.ad.localeCompare(a.ad)); // yenisi önce
}

// ---- .kys okuyucu ----
function cozVarlik(s) {
  return s.replace(/&(quot|amp|lt|gt|apos|#x[0-9a-f]+|#\d+);/gi, (_, v) => v === "quot" ? "\"" : v === "amp" ? "&" : v === "lt" ? "<" : v === "gt" ? ">" :
    v === "apos" ? "'" : String.fromCodePoint(v[1] === "x" || v[1] === "X" ? parseInt(v.slice(2), 16) : parseInt(v.slice(1), 10)));
}
// Map("komut:Undo" | "arac:Brush Tool" → ["Ctrl+Z", …]); boş dizi = kısayol yok
function kysOku(yazi) {
  if (!/<photoshop-keyboard-shortcuts\b/.test(yazi)) return null;
  const m = new Map();
  for (const c of yazi.matchAll(/<command\b[^>]*\bname="([^"]*)"[^>]*>([\s\S]*?)<\/command>/g)) {
    const l = [...c[2].matchAll(/<shortcut>([^<]*)<\/shortcut>/g)].map((x) => cozVarlik(x[1]).trim()).filter(Boolean);
    m.set("komut:" + cozVarlik(c[1]), l);
  }
  for (const t of yazi.matchAll(/<tool\b[^>]*\bname="([^"]*)"[^>]*>([^<]*)<\/tool>/g)) {
    const k = cozVarlik(t[2]).trim();
    m.set("arac:" + cozVarlik(t[1]), k ? [k] : []);
  }
  return m;
}
function dosyaOku(yol) {
  try {
    const st = fs.statSync(yol);
    if (!st.isFile() || st.size > EN_COK_DOSYA) return null;
    return fs.readFileSync(yol, "utf8");
  } catch { return null; }
}

// Kurulumla gelen varsayılan (dil klasörü; birden çok dil kuruluysa Türkçe, sonra İngilizce, sonra ilk bulunan)
function varsayilanDosya(k) {
  const kok = path.join(k.klasor, "Locales");
  let diller = [];
  try { diller = fs.readdirSync(kok).filter((d) => /^[a-z]{2}_[A-Z]{2}$/.test(d)); } catch { return null; }
  diller.sort((a, b) => (a === "tr_TR" ? -2 : a === "en_US" ? -1 : 0) - (b === "tr_TR" ? -2 : b === "en_US" ? -1 : 0));
  for (const d of diller) {
    const y = dosyaOku(path.join(kok, d, "Support Files", "Shortcuts", "Win", "Default Keyboard Shortcuts.kys"));
    if (y) return y;
  }
  return null;
}

function oku(k) {
  const v = varsayilanDosya(k);
  const sonuc = { varsayilan: v ? kysOku(v) : null, kullanici: null, kullaniciDurum: "yok" };
  if (!process.env.APPDATA) return sonuc;
  const ayar = path.join(process.env.APPDATA, "Adobe", k.klasorAdi, k.klasorAdi + " Settings");
  for (const ad of ["Keyboard Shortcuts Primary.psp", "Keyboard Shortcuts.psp"]) {
    const y = dosyaOku(path.join(ayar, ad));
    if (y == null) continue;
    const m = kysOku(y);
    if (m) { sonuc.kullanici = m; sonuc.kullaniciDurum = "okundu"; return sonuc; }
    sonuc.kullaniciDurum = "okunamadi";
  }
  return sonuc;
}

export default {
  id: "photoshop",
  ad: "Adobe Photoshop",
  kisaAd: "Photoshop", // kütüphane kategorisi ve yeni sayfanın adı
  exe: ["photoshop.exe"],
  hazirlanan: "Photoshop 2026 (27.11)",
  kaynak: "Photoshop'un kurulumla gelen “Default Keyboard Shortcuts.kys” dosyası ve Adobe yardım sayfası (ABD klavyesi)", // dil-tr
  kategoriler: ["Araçlar", "Fırça ve renk", "Görünüm", "Düzen", "Seçim", "Katmanlar", "Renk ayarı", "Dosya"],
  isler,
  // Artır/azalt çiftleri (tekerlek/kaydırıcıda birlikte önerilir): çift adı → Türkçe ad
  ciftler: { fircaBoyu: "Fırça boyu", sertlik: "Fırça sertliği", fircaSec: "Fırça seçimi", yakinlastirma: "Yakınlaştırma", gecmis: "Geri al / yinele", katmanSira: "Katman sırası" },
  eslesme: (is) => (is.tur === "arac" ? "arac:" : "komut:") + is.adEn,
  kurulumlar,
  oku,
};
