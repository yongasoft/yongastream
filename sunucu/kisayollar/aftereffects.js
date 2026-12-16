// Tanıma parçası: Adobe After Effects (Windows). Altyapı: sunucu/kisayollar.js. Topuz 2 (10.12.2026).
//
// KAYNAK ve SÜRÜM (geliştirme bilgisayarında SADECE OKUNARAK doğrulandı; program çalıştırılmadı):
//   - Kısayol dosyası: %APPDATA%\Adobe\After Effects\<sürüm>\aeks\<ad>.txt. Hangisinin etkin olduğu aynı klasördeki
//     "Adobe After Effects <sürüm> Prefs.txt" içinde: "Shortcut File Location" = "<ad>.txt" (bu bilgisayarda 25.4, "After Effects
//     Default.txt"). Program ilk açılışta varsayılanı bu klasöre yazar; kullanıcı değiştirince aynı biçimde kaydedilir. Bu yüzden
//     okunan dosya hem varsayılan hem kullanıcının hali olabilir: tek katman (varsayılan) olarak okunur, "kendi ayarın okundu" denir.
//   - Sürüm klasörü: kurulumun yılı (2026 → 26.x) önce, yoksa aeks klasörü olan en yeni sürüm.
//   - Aşağıdaki "tus" alanı aynı dosyanın varsayılanındaki ilk tuştur (dosya okunamazsa kullanılır).
//
// Dosya biçimi (dosyanın kendi başlığında yazıyor, "Text File Version 1.1"): ["Bölüm"] satırları, altında "İş" = "(Ctrl+Shift+D)(PageUP)"
//   (her parantez bir kısayol). Tuş adları başlıkta listeli: harf/rakam/işaret kendisi, Comma, Plus, Backslash, SingleQuote, DoubleQuote,
//   LParen/RParen, UxFFFF (Unicode yazı), LeftArrow…, PageUP/PageDOWN, HOME/END, FwdDel, Esc, Tab, Return, Space, F1…F24, Pad0…Pad9.
//   Yazılar klavye düzenine göredir (başlıkta Umlaut_A, Cedilla_C gibi düzene özel tuşlar var): altyapı bu bilgisayarın düzeninde çevirir.
//   Çevrilmeyenler (uydurma yapılmaz): "Delete" (Mac'teki anlamı Geri sil; Windows karşılığı doğrulanamadı), "Enter" (sayı takımı mı
//   ana Enter mı belirsiz), Pad işaretleri, "macControl" (Mac).
import path from "node:path";
import fs from "node:fs";
import { dosyaCoz, altKlasorler, surumSirala } from "./dosya.js";

// [kimlik, kategori, bölüm, iş adı (dosyadaki), Türkçe ad, simge, ABD tuşu, artır/azalt çifti]
const L = [
  ["oynat", "Zaman", "", "", "Oynat / durdur", "oynat", "Space"],
  ["kareIleri", "Zaman", "CCompTime", "TimeStepForward", "Bir kare ileri", "sonraki", "Ctrl+Right", ["kare", "arti"]],
  ["kareGeri", "Zaman", "CCompTime", "TimeStepBack", "Bir kare geri", "onceki", "Ctrl+Left", ["kare", "eksi"]],
  ["onKareIleri", "Zaman", "CCompTime", "TimeStepForwardMore", "On kare ileri", "ileri10", "Shift+PageDown", ["onKare", "arti"]],
  ["onKareGeri", "Zaman", "CCompTime", "TimeStepBackMore", "On kare geri", "geri10", "Shift+PageUp", ["onKare", "eksi"]],
  ["sonrakiAnahtar", "Zaman", "CCompCompCmd", "NextKeyframe", "Sonraki anahtar kare", "yukari", "K", ["anahtar", "arti"]],
  ["oncekiAnahtar", "Zaman", "CCompCompCmd", "PrevKeyframe", "Önceki anahtar kare", "asagi", "J", ["anahtar", "eksi"]],
  ["zamanYakinlastir", "Zaman", "CCompCompCmd", "CompTimeZoomIn", "Zaman çizelgesini yakınlaştır", "yakinlastir", "=", ["zamanYakin", "arti"]],
  ["zamanUzaklastir", "Zaman", "CCompCompCmd", "CompTimeZoomOut", "Zaman çizelgesini uzaklaştır", "uzaklastir", "-", ["zamanYakin", "eksi"]],
  ["calismaBasi", "Zaman", "CCompCmd", "SetWorkAreaStart", "Çalışma alanı başı", "cerceve", "B"],
  ["calismaSonu", "Zaman", "CCompCmd", "SetWorkAreaEnd", "Çalışma alanı sonu", "cerceve", "N"],
  ["basiKirp", "Zaman", "CCompTime", "TimeTrimIn", "Katmanın başını kırp", "kirp", "Alt+["],
  ["sonuKirp", "Zaman", "CCompTime", "TimeTrimOut", "Katmanın sonunu kırp", "kirp", "Alt+]"],

  ["bol", "Katman", "CSwitchboard", "SplitLayer", "Katmanı böl", "makas", "Ctrl+Shift+D"],
  ["cogalt", "Katman", "CSwitchboard", "Duplicate", "Çoğalt", "kopyala", "Ctrl+D"],
  ["yeniKatiRenk", "Katman", "CSwitchboard", "NewSolidInComp", "Yeni düz renk katmanı", "katman", "Ctrl+Y"],
  ["yeniBos", "Katman", "CSwitchboard", "NewNullObject", "Yeni boş nesne", "katman", "Ctrl+Alt+Shift+Y"],
  ["sonrakiKatman", "Katman", "CCompCmd", "SelectNext", "Sonraki katmanı seç", "asagi", "Ctrl+Down", ["katmanSec", "arti"]],
  ["oncekiKatman", "Katman", "CCompCmd", "SelectPrevious", "Önceki katmanı seç", "yukari", "Ctrl+Up", ["katmanSec", "eksi"]],

  ["sec", "Araçlar", "CEggAppTool", "ToolArrow", "Seçim aracı", "secim", "V"],
  ["el", "Araçlar", "CEggAppTool", "ToolHand", "El", "el", "H"],
  ["buyutec", "Araçlar", "CEggAppTool", "ToolMagnify", "Büyüteç", "yakinlastir", "Z"],
  ["dondur", "Araçlar", "CEggAppTool", "ToolRotate", "Döndürme", "dondur", "W"],
  ["kalem", "Araçlar", "CEggAppTool", "ToolPen", "Kalem", "yolKalemi", "G"],
  ["sekil", "Araçlar", "CEggAppTool", "ToolMask", "Şekil / maske", "sekil", "Q"],
  ["yazi", "Araçlar", "CEggAppTool", "ToolText", "Yazı", "yazi", "Ctrl+T"],

  ["yakinlastir", "Görünüm", "FloPano", "ZoomIn", "Yakınlaştır", "yakinlastir", ".", ["yakinlastirma", "arti"]],
  ["uzaklastir", "Görünüm", "FloPano", "ZoomOut", "Uzaklaştır", "uzaklastir", ",", ["yakinlastirma", "eksi"]],
  ["paneliBuyut", "Görünüm", "AE_TopLevelWindow", "ToggleTabPanelMaximize", "Paneli büyüt", "tamekran", "`"],

  ["geriAl", "Düzen ve dosya", "CSwitchboard", "Undo", "Geri al", "geriAl", "Ctrl+Z", ["gecmis", "eksi"]],
  ["yinele", "Düzen ve dosya", "CSwitchboard", "Redo", "Yinele", "ileriAl", "Ctrl+Shift+Z", ["gecmis", "arti"]],
  ["kopyala", "Düzen ve dosya", "CSwitchboard", "Copy", "Kopyala", "kopyala", "Ctrl+C"],
  ["yapistir", "Düzen ve dosya", "CSwitchboard", "Paste", "Yapıştır", "yapistir", "Ctrl+V"],
  ["kaydet", "Düzen ve dosya", "CSwitchboard", "Save", "Kaydet", "kaydet", "Ctrl+S"],
  ["iceAktar", "Düzen ve dosya", "CSwitchboard", "ImportFootage", "İçe aktar", "klasor", "Ctrl+I"],
  ["yeniKompozisyon", "Düzen ve dosya", "CSwitchboard", "NewComp", "Yeni kompozisyon", "arti", "Ctrl+N"],
  ["isleme", "Düzen ve dosya", "CSwitchboard", "AddCompToRenderQueue", "İşleme sırasına ekle", "kur", "Ctrl+M"],
];
const isler = L.map(([id, kat, bolum, adEn, ad, simge, tus, cift]) => ({ id, kat, bolum, adEn, ad, simge, tus, tur: "komut", cift: cift ? cift[0] : "", yon: cift ? cift[1] : "" }));

// ---- Kurulumlar: %ProgramFiles%\Adobe\Adobe After Effects <yıl>[ (Beta)]\Support Files\AfterFX.exe ----
const KLASOR = /^Adobe After Effects(?: (\d{4}))?( \(Beta\))?$/;
function kurulumlar(kuruluEslesen) {
  const kokler = [process.env.ProgramFiles, process.env.ProgramW6432].filter(Boolean).map((k) => path.join(k, "Adobe"));
  kuruluEslesen.forEach((k) => { if (k.yol && /\\afterfx\.exe$/i.test(k.yol)) kokler.push(path.dirname(path.dirname(path.dirname(k.yol)))); });
  const goruldu = new Set(), l = [];
  for (const kok of [...new Set(kokler.map((k) => k.toLowerCase()))]) {
    for (const ad of altKlasorler(kok)) {
      const m = KLASOR.exec(ad);
      if (!m) continue;
      const klasor = path.join(kok, ad), exeYol = path.join(klasor, "Support Files", "AfterFX.exe");
      if (goruldu.has(klasor.toLowerCase()) || !fs.existsSync(exeYol)) continue;
      goruldu.add(klasor.toLowerCase());
      l.push({ anahtar: ad.replace(/^Adobe After Effects ?/, "").replace(/[^\w()]+/g, "") || "ae", ad, exe: "afterfx.exe", exeYol, klasor, yil: m[1] || "", beta: !!m[2] });
    }
  }
  return l.sort((a, b) => b.ad.localeCompare(a.ad));
}

// ---- Dosya okuyucu ----
const ADLI = { Comma: ",", Plus: "+", Backslash: "\\", SingleQuote: "'", DoubleQuote: "\"", LParen: "(", RParen: ")",
  LeftArrow: "Left", RightArrow: "Right", UpArrow: "Up", DownArrow: "Down", PageUP: "PageUp", PageDOWN: "PageDown", HOME: "Home", END: "End",
  FwdDel: "Delete", Esc: "Esc", Tab: "Tab", Return: "Enter", Space: "Space", Backspace: "Backspace", Insert: "Insert",
  Umlaut_O: "Ö", Umlaut_o: "ö", Umlaut_U: "Ü", Umlaut_u: "ü", Cedilla_C: "Ç", Cedilla_c: "ç" }; // dil-tr
function tusYazisi(parca) {
  const p = parca.split("+");
  let ad = p.pop();
  if (ad === "" && p.length && p[p.length - 1] === "") { p.pop(); ad = "+"; } // "Ctrl++"
  const deg = [];
  for (const d of p) { if (!["Ctrl", "Shift", "Alt"].includes(d)) return ""; if (!deg.includes(d)) deg.push(d); }
  let t = "";
  if (ADLI[ad]) t = ADLI[ad];
  else if (/^F([1-9]|1\d|2[0-4])$/.test(ad)) t = ad;
  else if (/^Pad\d$/.test(ad)) t = "Numpad " + ad.slice(3);
  else if (/^Ux[0-9A-Fa-f]{4}$/.test(ad)) t = String.fromCharCode(parseInt(ad.slice(2), 16));
  else if (/^[!-~]$/.test(ad) && ad !== "+") t = ad;
  if (!t || (t.length === 1 && !/^[!-~¡-ɏ]$/.test(t))) return "";
  return deg.concat(t).join("+");
}
// Map("Bölüm|İş" → ["Ctrl+Shift+D", "PageUp"]); boş dizi = kısayolu yok. Biçim tutmazsa null.
export function aeksOku(yazi) {
  if (typeof yazi !== "string" || !/^﻿?# Text File Version/.test(yazi) || !/\["\*\* header \*\*"\]/.test(yazi)) return null;
  const m = new Map();
  let bolum = "";
  for (const s of yazi.split(/\r?\n/).slice(0, 20000)) {
    const b = /^\["([^"\]]{1,80})"\]\s*$/.exec(s);
    if (b) { bolum = b[1]; continue; }
    const x = /^\s+"([^"]{1,120})"\s*=\s*"([^"]{0,400})"\s*$/.exec(s);
    if (!x || !bolum) continue;
    const l = [...x[2].matchAll(/\(([^()]*)\)/g)].map((p) => tusYazisi(p[1])).filter(Boolean);
    m.set(bolum + "|" + x[1], l);
  }
  return m.size ? m : null;
}

function prefsAdi(y) {
  const a = /"Shortcut File Location"\s*=\s*"([^"\\/:*?<>|]{1,120}\.txt)"/.exec(y);
  return a ? a[1] : "";
}
// Etkin kısayol dosyası: sürüm klasörü + Prefs.txt'teki ad (yoksa "After Effects Default.txt")
function etkinDosya(k) {
  if (!process.env.APPDATA) return "";
  const kok = path.join(process.env.APPDATA, "Adobe", "After Effects");
  const surumler = surumSirala(altKlasorler(kok));
  const yil = k.yil ? String(Number(k.yil) - 2000) : "";
  const sira = yil ? surumler.filter((s) => s.split(".")[0] === yil).concat(surumler.filter((s) => s.split(".")[0] !== yil)) : surumler;
  for (const s of sira) {
    const klasor = path.join(kok, s), aeks = path.join(klasor, "aeks");
    if (!altKlasorler(klasor).includes("aeks")) continue;
    const a = dosyaCoz(path.join(klasor, "Adobe After Effects " + s + " Prefs.txt"), prefsAdi, 8 * 1024 * 1024);
    const ad = a && !a.includes("..") ? a : "After Effects Default.txt";
    const yol = path.join(aeks, ad);
    if (fs.existsSync(yol)) return yol;
  }
  return "";
}

function oku(k) {
  const sonuc = { varsayilan: null, kullanici: null, kullaniciDurum: "yok" };
  const yol = etkinDosya(k);
  if (!yol) return sonuc;
  const m = dosyaCoz(yol, aeksOku);
  // Dosya hem varsayılan hem kullanıcının hali: varsayılan katmanı olarak konur (ABD listesine göre "değişti" sayılmasın)
  if (m) { sonuc.varsayilan = m; sonuc.kullaniciDurum = "okundu"; } else sonuc.kullaniciDurum = "okunamadi";
  return sonuc;
}

export default {
  id: "afterEffects",
  ad: "Adobe After Effects",
  kisaAd: "After Effects",
  exe: ["afterfx.exe"],
  hazirlanan: "After Effects 2025 (25.4)",
  kaynak: "After Effects'in kullanıcı klasöründeki kendi kısayol dosyası (aeks; Prefs.txt'teki etkin dosya)", // dil-tr
  kategoriler: ["Zaman", "Katman", "Araçlar", "Görünüm", "Düzen ve dosya"],
  isler,
  ciftler: { kare: "Kare ileri / geri", onKare: "On kare ileri / geri", anahtar: "Anahtar kareler", zamanYakin: "Zaman çizelgesi yakınlaştırma",
    katmanSec: "Katman seçimi", yakinlastirma: "Yakınlaştırma", gecmis: "Geri al / yinele" },
  // Oynat (Boşluk) dosyada ayrı bir iş olarak yok: standart tuş kalır
  eslesme: (is) => (is.bolum ? is.bolum + "|" + is.adEn : "-"),
  kurulumlar,
  oku,
};
