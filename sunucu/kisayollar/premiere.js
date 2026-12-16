// Tanıma parçası: Adobe Premiere Pro (Windows). Altyapı: sunucu/kisayollar.js. Topuz 2 (10.12.2026).
//
// KAYNAK ve SÜRÜM (hepsi geliştirme bilgisayarında, Premiere Pro 2026 kurulumunda SADECE OKUNARAK doğrulandı; program çalıştırılmadı):
//   - Kurulumla gelen varsayılan: %ProgramFiles%\Adobe\Adobe Premiere Pro <yıl>\Keyboard Shortcuts\<dil>\<ad>.kys
//     (dil klasörleri: de, en, es, fr, it, ja, ko, nb, pt, ru, zh; Türkçe yok → önce en).
//   - Hangi kısayol dosyasının etkin olduğu: Belgeler\Adobe\Premiere Pro\<sürüm>\Profile-<kullanıcı>\Adobe Premiere Pro Prefs
//     (XML) içindeki <FE.Prefs.Shortcuts.Filename>…</…> (bu bilgisayarda "Adobe Premiere Pro Defaults.kys"). Sürüm klasörü yılın son
//     iki hanesidir (2026 → 26.0; 24.0, 25.0, 26.0 klasörleri görüldü).
//   - Kullanıcının kendi kısayol takımı: aynı profilin Win\ klasörü (Adobe'nin "özel kısayollar" yeri). DOĞRULANMADI: bu bilgisayarda
//     Win\ klasörü boş (kısayol hiç değiştirilmemiş); içinin kurulumdaki .kys ile aynı biçimde olduğu varsayılır. Biçim tutmazsa
//     "okunamadı" denir, varsayılan yine gelir.
//   - Aşağıdaki "tus" alanı en\Adobe Premiere Pro Defaults.kys'teki tuştur (ABD klavyesi; dosya okunamazsa kullanılır).
//
// .kys biçimi (kurulumdaki dosyadan doğrulandı): XML <PremiereData><shortcuts><context.global>…<item.N> içinde commandname,
//   modifier.ctrl/shift/alt (true/false) ve virtualkey; alanların sırası dosyadan dosyaya değişir (de dosyasında başka sıra).
//   virtualkey: en üst bit (0x80000000) açıksa alt 16 bit tuşun YAZISIDIR (en: "=", "\"; de: "+", "#": klavye düzenine göre yazı) →
//   altyapı bu bilgisayarın düzeninde tuşa çevirir. Üst bit kapalıysa Premiere'in kendi özel tuş numarasıdır; sadece varsayılan
//   dosyadaki işlerden kesin çıkarılabilenler çevrilir (1 Boşluk, 2 Geri sil, 3 Tab, 4 Enter, 35 Delete, 36 Home, 37 End,
//   38 Page Up, 39 Page Down, 42 Sol, 43 Sağ, 44 Yukarı, 45 Aşağı). Bilinmeyen numara "kısayolu yok" sayılır; uydurma yapılmaz.
//   Aynı iş birden çok bölümde (context) olabilir: önce context.global, yoksa ilk bulunan.
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { dosyaCoz, altKlasorler, surumSirala } from "./dosya.js";

// [kimlik, kategori, Premiere iş adı (commandname), Türkçe ad, simge, ABD tuşu, artır/azalt çifti]
const L = [
  ["oynat", "Oynatma", "cmd.transport.toggleplay", "Oynat / durdur", "oynat", "Space"],
  ["adimIleri", "Oynatma", "cmd.transport.step.forward", "Bir kare ileri", "sonraki", "Right", ["kare", "arti"]],
  ["adimGeri", "Oynatma", "cmd.transport.step.back", "Bir kare geri", "onceki", "Left", ["kare", "eksi"]],
  ["besIleri", "Oynatma", "cmd.transport.step.forward.five", "Beş kare ileri", "ileri10", "Shift+Right", ["besKare", "arti"]],
  ["besGeri", "Oynatma", "cmd.transport.step.back.five", "Beş kare geri", "geri10", "Shift+Left", ["besKare", "eksi"]],
  ["sonrakiKesim", "Oynatma", "cmd.tlnav.next.edit", "Sonraki kesme noktası", "asagi", "Down", ["kesim", "arti"]],
  ["oncekiKesim", "Oynatma", "cmd.tlnav.prev.edit", "Önceki kesme noktası", "yukari", "Up", ["kesim", "eksi"]],
  ["basa", "Oynatma", "cmd.transport.sequence.start", "Başa git", "geri", "Home"],
  ["sona", "Oynatma", "cmd.transport.sequence.end", "Sona git", "sonraki", "End"],
  ["sagaOynat", "Oynatma", "cmd.transport.shuttle.right", "İleri oynat (L)", "oynat", "L"],
  ["solaOynat", "Oynatma", "cmd.transport.shuttle.left", "Geri oynat (J)", "geri", "J"],
  ["dur", "Oynatma", "cmd.transport.shuttle.stop", "Durdur (K)", "durdur", "K"],

  ["kes", "Kurgu", "cmd.sequence.razorateditline", "Kes (oynatma çizgisinde)", "makas", "Ctrl+K"],
  ["hepsiniKes", "Kurgu", "cmd.sequence.razorateditline.all", "Bütün izlerde kes", "makas", "Shift+Ctrl+K"],
  ["girisNoktasi", "Kurgu", "cmd.common.setin", "Giriş noktası", "cerceve", "I"],
  ["cikisNoktasi", "Kurgu", "cmd.common.setout", "Çıkış noktası", "cerceve", "O"],
  ["oncekiniKirp", "Kurgu", "cmd.sequence.rippletrimpreviousedittoplayhead", "Öncesini kırp (Q)", "kirp", "Q"],
  ["sonrakiniKirp", "Kurgu", "cmd.sequence.rippletrimnextedittoplayhead", "Sonrasını kırp (W)", "kirp", "W"],
  ["isaretKoy", "Kurgu", "cmd.set.marker", "İşaret koy", "yildiz", "M"],
  ["sonrakiIsaret", "Kurgu", "cmd.marker.gotomarker.next", "Sonraki işaret", "sonraki", "Shift+M", ["isaret", "arti"]],
  ["oncekiIsaret", "Kurgu", "cmd.marker.gotomarker.previous", "Önceki işaret", "onceki", "Ctrl+Shift+M", ["isaret", "eksi"]],
  ["kaldir", "Kurgu", "cmd.sequence.lift", "Kaldır (boşluk bırak)", "cop", ";"],
  ["cikar", "Kurgu", "cmd.sequence.extract", "Çıkar (boşluğu kapat)", "cop", "'"],
  ["gecis", "Kurgu", "cmd.sequence.applydefaulttransitions", "Varsayılan geçiş", "gecis", "Shift+D"],

  ["yakinlastir", "Görünüm", "cmd.zoom.in", "Zaman çizelgesini yakınlaştır", "yakinlastir", "=", ["yakinlastirma", "arti"]],
  ["uzaklastir", "Görünüm", "cmd.zoom.out", "Zaman çizelgesini uzaklaştır", "uzaklastir", "-", ["yakinlastirma", "eksi"]],
  ["sigdir", "Görünüm", "cmd.tlnav.zoomto.sequence", "Hepsini sığdır", "tamekran", "\\"],
  ["tamEkran", "Görünüm", "cmd.toggle.maximize.frame", "Paneli büyüt", "tamekran", "`"],
  ["sesArtir", "Ses", "cmd.sequence.increaseclipvolume", "Klip sesini artır", "ses", "]", ["klipSes", "arti"]],
  ["sesAzalt", "Ses", "cmd.sequence.decreaseclipvolume", "Klip sesini azalt", "sesKapali", "[", ["klipSes", "eksi"]],

  ["secim", "Araçlar", "cmd.tools.01pointer", "Seçim aracı", "secim", "V"],
  ["jilet", "Araçlar", "cmd.tools.06razor", "Jilet aracı", "makas", "C"],
  ["dalgali", "Araçlar", "cmd.tools.03ripple", "Dalgalı düzenleme", "kirp", "B"],
  ["izSec", "Araçlar", "cmd.tools.02trackselectforward", "İz seçimi", "secim", "A"],
  ["elAraci", "Araçlar", "cmd.tools.10hand", "El", "el", "H"],
  ["yaziAraci", "Araçlar", "cmd.tools.12text", "Yazı", "yazi", "T"],

  ["geriAl", "Düzen ve dosya", "cmd.edit.undo", "Geri al", "geriAl", "Ctrl+Z", ["gecmis", "eksi"]],
  ["yinele", "Düzen ve dosya", "cmd.edit.redo", "Yinele", "ileriAl", "Shift+Ctrl+Z", ["gecmis", "arti"]],
  ["kopyala", "Düzen ve dosya", "cmd.edit.copy", "Kopyala", "kopyala", "Ctrl+C"],
  ["yapistir", "Düzen ve dosya", "cmd.edit.paste", "Yapıştır", "yapistir", "Ctrl+V"],
  ["kaydet", "Düzen ve dosya", "cmd.file.save", "Kaydet", "kaydet", "Ctrl+S"],
  ["iceAktar", "Düzen ve dosya", "cmd.file.import", "İçe aktar", "klasor", "Ctrl+I"],
  ["disaAktar", "Düzen ve dosya", "cmd.file.export.movie", "Dışa aktar (video)", "kur", "Ctrl+M"],
  ["kareKaydet", "Düzen ve dosya", "cmd.export.frame", "Kareyi resim olarak kaydet", "fotograf", "Shift+Ctrl+E"],
];
const isler = L.map(([id, kat, adEn, ad, simge, tus, cift]) => ({ id, kat, adEn, ad, simge, tus, tur: "komut", cift: cift ? cift[0] : "", yon: cift ? cift[1] : "" }));

// ---- Kurulumlar: %ProgramFiles%\Adobe\Adobe Premiere Pro <yıl>[ (Beta)]\Adobe Premiere Pro.exe ----
const KLASOR = /^Adobe Premiere Pro(?: (\d{4}))?( \(Beta\))?$/, EXE = "Adobe Premiere Pro.exe";
function kurulumlar(kuruluEslesen) {
  const kokler = [process.env.ProgramFiles, process.env.ProgramW6432].filter(Boolean).map((k) => path.join(k, "Adobe"));
  kuruluEslesen.forEach((k) => { if (k.yol && /\\adobe premiere pro\.exe$/i.test(k.yol)) kokler.push(path.dirname(path.dirname(k.yol))); });
  const goruldu = new Set(), l = [];
  for (const kok of [...new Set(kokler.map((k) => k.toLowerCase()))]) {
    for (const ad of altKlasorler(kok)) {
      const m = KLASOR.exec(ad);
      if (!m) continue;
      const klasor = path.join(kok, ad), exeYol = path.join(klasor, EXE);
      if (goruldu.has(klasor.toLowerCase()) || !fs.existsSync(exeYol)) continue;
      goruldu.add(klasor.toLowerCase());
      l.push({ anahtar: ad.replace(/^Adobe Premiere Pro ?/, "").replace(/[^\w()]+/g, "") || "pr", ad, exe: EXE.toLowerCase(), exeYol, klasor,
        yil: m[1] || "", beta: !!m[2] });
    }
  }
  return l.sort((a, b) => b.ad.localeCompare(a.ad));
}

// ---- Belgeler klasörü (OneDrive'a taşınmış olabilir) ----
function belgeler() {
  const l = [path.join(os.homedir(), "Documents")];
  if (process.env.OneDrive) l.push(path.join(process.env.OneDrive, "Documents"), path.join(process.env.OneDrive, "Belgeler"));
  return l;
}
// Kurulumun profil klasörü: Belgeler\Adobe\Premiere Pro[ (Beta)]\<sürüm>\Profile-<kullanıcı>. Yılın sürümü (2026 → 26.x) önce, yoksa en yenisi.
function profilKlasoru(k) {
  for (const b of belgeler()) {
    const kok = path.join(b, "Adobe", k.beta ? "Premiere Pro (Beta)" : "Premiere Pro");
    const surumler = surumSirala(altKlasorler(kok));
    const yil = k.yil ? String(Number(k.yil) - 2000) : "";
    const sira = yil ? surumler.filter((s) => s.split(".")[0] === yil).concat(surumler.filter((s) => s.split(".")[0] !== yil)) : surumler;
    for (const s of sira) {
      const profiller = altKlasorler(path.join(kok, s)).filter((a) => /^Profile-/.test(a));
      let kullanici = ""; try { kullanici = os.userInfo().username.toLowerCase(); } catch { /* yok */ }
      const p = profiller.find((a) => a.slice(8).toLowerCase() === kullanici) || profiller[0];
      if (p) return path.join(kok, s, p);
    }
  }
  return "";
}

// ---- .kys okuyucu ----
const OZEL = { 1: "Space", 2: "Backspace", 3: "Tab", 4: "Enter", 35: "Delete", 36: "Home", 37: "End", 38: "PageUp", 39: "PageDown", 42: "Left", 43: "Right", 44: "Up", 45: "Down" };
function tusYazisi(vk, ctrl, shift, alt) {
  const v = Number(vk);
  if (!Number.isSafeInteger(v) || v < 0) return "";
  let t = "";
  if (v >= 0x80000000) {
    const c = String.fromCharCode(v & 0xffff);
    if (!/^[!-~¡-ɏ]$/.test(c)) return "";
    t = c.toUpperCase();
  } else t = OZEL[v] || "";
  if (!t) return "";
  return [ctrl && "Ctrl", shift && "Shift", alt && "Alt"].filter(Boolean).concat(t).join("+");
}
// Map(commandname → ["Ctrl+K"]); boş dizi = dosyada var ama çevrilebilen tuşu yok. Biçim tutmazsa null.
// Tek geçişli tarama (inceleme bulgusu 1): düzenli ifadeyle "kapanışı ara" kapanmayan her öğede dosyanın sonuna kadar gidiyordu (dev
// bozuk dosyada süre karesiyle uzuyordu). Burada imleç hep ileri gider; kapanmayan ilk bölüm/öğede okuma orada biter (o ana kadar
// okunanlar kalır). Üst sınırlar: EN_COK_BOLUM bölüm, EN_COK_OGE öğe.
const EN_COK_BOLUM = 400, EN_COK_OGE = 20000;
function alan(oge, ad) {
  const a = "<" + ad + ">", i = oge.indexOf(a);
  if (i < 0) return "";
  const j = oge.indexOf("<", i + a.length);
  return j < 0 || j - i - a.length > 200 ? "" : oge.slice(i + a.length, j).trim();
}
export function kysOku(yazi) {
  if (typeof yazi !== "string" || !/<PremiereData\b/.test(yazi) || !/<shortcuts\b/.test(yazi)) return null;
  const m = new Map(), oncelik = new Map();
  let i = 0, bolum = 0, oge = 0;
  while (bolum < EN_COK_BOLUM) {
    const b = yazi.indexOf("<context.", i);
    if (b < 0) break;
    const adSon = yazi.indexOf(">", b);
    if (adSon < 0) break;
    const ad = /^<(context\.[\w.]{1,80})/.exec(yazi.slice(b, Math.min(adSon, b + 90)));
    if (!ad) { i = b + 9; continue; }
    const kapanis = "</" + ad[1] + ">", son = yazi.indexOf(kapanis, adSon);
    if (son < 0) break; // kapanmayan bölüm: dosyanın kalanı okunmaz
    bolum++;
    const genel = ad[1] === "context.global";
    let k = adSon + 1;
    while (k < son && oge < EN_COK_OGE) {
      const o = yazi.indexOf("<item.", k);
      if (o < 0 || o >= son) break;
      const oAd = /^<(item\.\d{1,9})\b[^>]{0,200}>/.exec(yazi.slice(o, Math.min(son, o + 220)));
      if (!oAd) { k = o + 6; continue; }
      const oKap = "</" + oAd[1] + ">", oSon = yazi.indexOf(oKap, o + oAd[0].length);
      if (oSon < 0 || oSon > son) break; // kapanmayan öğe: bölümün kalanı okunmaz
      oge++;
      const ic = yazi.slice(o + oAd[0].length, oSon);
      k = oSon + oKap.length;
      const komut = alan(ic, "commandname");
      if (!komut || komut.length > 120) continue;
      const t = tusYazisi(alan(ic, "virtualkey"), alan(ic, "modifier.ctrl") === "true", alan(ic, "modifier.shift") === "true", alan(ic, "modifier.alt") === "true");
      const once = oncelik.get(komut);
      if (once === undefined || (genel && !once)) { m.set(komut, []); oncelik.set(komut, genel); }
      if (t && oncelik.get(komut) === genel && !m.get(komut).includes(t)) m.get(komut).push(t);
    }
    i = son + kapanis.length;
  }
  return m.size ? m : null;
}

function prefsAdi(y) {
  const m = /<FE\.Prefs\.Shortcuts\.Filename>([^<]{1,120})<\/FE\.Prefs\.Shortcuts\.Filename>/.exec(y);
  return m ? m[1].trim() : "";
}
function etkinDosyaAdi(profil) {
  if (!profil) return "";
  const ad = dosyaCoz(path.join(profil, "Adobe Premiere Pro Prefs"), prefsAdi, 8 * 1024 * 1024) || "";
  // Sadece dosya adı (klasör ayıracı, "..", sürücü yok) ve .kys
  return /^[^\\/:*?"<>|]+\.kys$/i.test(ad) && !ad.includes("..") ? ad : "";
}
function varsayilanDosya(k, ad) {
  const kok = path.join(k.klasor, "Keyboard Shortcuts");
  const diller = altKlasorler(kok).sort((a, b) => (a === "en" ? -1 : 0) - (b === "en" ? -1 : 0));
  for (const d of diller) for (const a of [ad, "Adobe Premiere Pro Defaults.kys"]) {
    if (!a) continue;
    const m = dosyaCoz(path.join(kok, d, a), kysOku);
    if (m) return m;
  }
  return null;
}

function oku(k) {
  const profil = profilKlasoru(k), ad = etkinDosyaAdi(profil);
  const sonuc = { varsayilan: varsayilanDosya(k, ad), kullanici: null, kullaniciDurum: "yok" };
  if (!profil || !ad) return sonuc;
  const yol = path.join(profil, "Win", ad);
  if (!fs.existsSync(yol)) return sonuc; // etkin takım kurulumdaki varsayılan
  const m = dosyaCoz(yol, kysOku);
  if (m) { sonuc.kullanici = m; sonuc.kullaniciDurum = "okundu"; } else sonuc.kullaniciDurum = "okunamadi";
  return sonuc;
}

export default {
  id: "premiere",
  ad: "Adobe Premiere Pro",
  kisaAd: "Premiere Pro",
  exe: [EXE.toLowerCase()],
  hazirlanan: "Premiere Pro 2026",
  kaynak: "Premiere Pro'nun kurulumla gelen kısayol dosyası (.kys) ve kullanıcının Belgeler\\Adobe\\Premiere Pro klasöründeki kendi takımı", // dil-tr
  kategoriler: ["Oynatma", "Kurgu", "Görünüm", "Ses", "Araçlar", "Düzen ve dosya"],
  isler,
  ciftler: { kare: "Kare ileri / geri", besKare: "Beş kare ileri / geri", kesim: "Kesme noktaları", isaret: "İşaretler", yakinlastirma: "Yakınlaştırma", klipSes: "Klip sesi", gecmis: "Geri al / yinele" },
  eslesme: (is) => is.adEn,
  kurulumlar,
  oku,
};
