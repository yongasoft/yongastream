// yongastream · sunucu/program-yolu.js · Program adı ve yolu biçim denetimi tek yerde (karar 13.12-c; TK K-A1, K-A2, K-A3, K-A9)
// Bu dosya sadece BİÇİME bakar. Kimin yazabileceği her bölümün kendi kapısında kalır, burası onu değiştirmez: elle dosya/program
// yolu, program bağlama ve klasörden düğme sadece bilgisayardan (ws.yerel); makro, topuz, otomasyon tanımı bilgisayar ya da Sahip.
// Kullananlar: programlar.js (bağlama, Başlat), islemler.js (makrodaki "Aç", program sesi), makro.js ("sadece şu program öndeyken"),
// topuz.js (profil programları), otomasyon.js ve otomasyon-tetik.js (program adımı ve tetikleyici), klasor-dugmeleri.js (yollar).
import path from "node:path";

// Program dosya adı (photoshop.exe): Windows'un dosya adında izin vermediği işaretler ve denetim karakterleri yok, en çok 100 harf + ".exe"
const EXE_ADI = /^[^\\/:*?"<>|\u0000-\u001f]{1,100}\.exe$/i;
export function exeAdiGecerli(ad) { return typeof ad === "string" && EXE_ADI.test(ad); }

// Yol ya da ad verilse de sadece dosya adı, küçük harf. Windows'un "Yol olarak kopyala"sı tırnaklı verir: tırnaklar atılır.
// Geçersizse "" (hata sözü kullanan bölümün kendisinde).
export function exeAdiAl(x) {
  const s = typeof x === "string" ? x.trim().replace(/^"(.*)"$/, "$1").trim() : "";
  const ad = s.slice(Math.max(s.lastIndexOf("\\"), s.lastIndexOf("/")) + 1).toLowerCase();
  return exeAdiGecerli(ad) ? ad : "";
}

// Bu programın kendi dosya adı (Electron'da yongastream.exe ya da electron.exe; denemede node.exe): kendi penceresi öndeyken
// otomatik geçiş yapılmaz, otomasyon kendisini açıp kapatamaz, geçiş/kapatma listelerinde görünmez.
export const KENDI_EXE = path.basename(process.execPath).toLowerCase();

const EN_COK_YOL = 400;
// Bu bilgisayardaki tam yol: sürücü harfiyle başlar (ağ paylaşımı \\bilgisayar\…, aygıt yolu \\?\…, "adres:" olamaz); Windows'un yolda
// izin vermediği işaretler, denetim karakterleri ve % (ortam değişkeni açılımı) yok; sürücüden sonra ":" yok (NTFS akışı).
export function yerelYolMu(y, en = EN_COK_YOL) {
  return typeof y === "string" && y.length <= en && /^[A-Za-z]:\\/.test(y) && !/[\u0000-\u001f<>|"*?%]/.test(y.slice(2)) && !y.includes(":", 2);
}
// Bu bilgisayardaki programın tam yolu (.exe); geçersizse ""
export function exeYoluAl(x) {
  const s = typeof x === "string" ? x.trim() : "";
  return yerelYolMu(s) && /\.exe$/i.test(s) ? s : "";
}
// Eski kayıttaki program yolu (13.12-c'den önce % serbestti): yerelYolMu'nun % dışındaki bütün kuralları. Ortam değişkeni AÇILMAZ;
// yol yazıldığı gibi kullanılır. Bunu sadece programlar.js çağırır ve yalnız zaten kayıtlı olan yolu geri almak için (yazıldığı gibi
// diskte varsa: klasör adında gerçekten % olan program). Yeni yazılan yol yine exeYoluAl'dan geçer.
export function eskiExeYoluAl(x) {
  const s = typeof x === "string" ? x.trim() : "";
  return exeYoluAl(s) || (yerelYolMu(s.replace(/%/g, "_")) && /\.exe$/i.test(s) ? s : "");
}

// Makrodaki "Aç": program/dosya/klasör yolu ya da program adı (Windows bulur). "ms-settings:", "shell:", "http://" gibi adresler
// kabul edilmez (bunlar dosya değil, başka bir şey çalıştırır); ağ paylaşımı ve aygıt yolu da (sadece bu bilgisayardaki dosyalar).
// Windows'un yolda izin vermediği işaretler reddedilir.
export function acilacakYolGecerli(y, en = EN_COK_YOL) {
  if (!y || typeof y !== "string" || y.length > en) return false;
  if (/[\u0000-\u001f<>|"*?]/.test(y)) return false;
  if (y.replace(/^[A-Za-z]:/, "").includes(":")) return false; // ":" sadece baştaki sürücü harfinde: adres (ms-settings:), kabuk nesnesi (::{…}), gizli akış (NTFS) yok
  if (/^[\\/]{2}/.test(y)) return false; // ağ paylaşımı (UNC, \\bilgisayar\x.exe) ve aygıt yolları (\\?\…)
  return true;
}

// Komut dosyaları ve kendiliğinden kod çalıştıran türler. Liste tek yerde: klasörden düğme (klasor-dugmeleri.js) ve "Aç" işlemi
// (islemler.js komutDosyasi) aynısını kullanır.
export const KOMUT_UZANTILARI = new Set([".bat", ".cmd", ".ps1", ".psm1", ".psd1", ".vbs", ".vbe", ".js", ".jse", ".wsf", ".wsh", ".hta", ".scr",
  ".msi", ".msp", ".mst", ".com", ".pif", ".cpl", ".reg", ".jar", ".py", ".pyw", ".sh", ".inf", ".application", ".appref-ms", ".settingcontent-ms",
  ".scf", ".library-ms", ".search-ms", ".diagcab", ".msc", ".gadget", ".xbap", ".chm", ".ws", ".psc1", ".appx", ".msix", ".appinstaller"]);
