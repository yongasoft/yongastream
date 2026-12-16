// Güvenlik denetimi, bölüm 7: statik tarama (kod üzerinde kural denetimi).
// Yürütücü: guvenlik-denetim.mjs.
import { cerceveIzinli } from "../masaustu/gezinme.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { KOK, SUNUCU, sonuc, baslik, VERI, istek } from "./guvenlik-ortak.mjs";

// ---------------------------------------------------------------- 7. Statik tarama
function dosyalar(klasor, uzanti, haric = []) {
  const l = [];
  for (const d of fs.readdirSync(klasor, { withFileTypes: true })) {
    const p = path.join(klasor, d.name);
    if (haric.some((h) => p.includes(h))) continue;
    if (d.isDirectory()) l.push(...dosyalar(p, uzanti, haric)); else if (uzanti.some((u) => d.name.endsWith(u))) l.push(p);
  }
  return l;
}
function statikTarama() {
  baslik("7. Statik tarama");
  // Sayfa deseni (P3): sunucunun kabul ettiği adlar = arayüzün motif listesi ("tema", "yok" + MOTIF_SIRA); veriden çizim gelmez
  try {
    const mot = fs.readFileSync(path.join(KOK, "arayuz", "turkmorfizm", "motifler.js"), "utf8");
    const kom = fs.readFileSync(path.join(KOK, "sunucu", "komutlar.js"), "utf8");
    const ist = JSON.parse(mot.match(/var MOTIF_SIRA = (\[[^\]]*\])/)[1]);
    const sun = JSON.parse(kom.match(/SAYFA_DESENLERI = (\[[^\]]*\])/)[1].replace(/\s+/g, " "));
    sonuc("Sayfa deseni: sunucu listesi arayüzdeki motif listesiyle aynı", JSON.stringify(["tema", "yok", ...ist]) === JSON.stringify(sun), JSON.stringify(sun));
  } catch (h) { sonuc("Sayfa deseni: listeler okunamadı", false, String(h)); }
  const goreli = (p) => path.relative(KOK, p).replace(/\\/g, "/");
  const arayuzJs = [...dosyalar(path.join(KOK, "arayuz"), [".js", ".html"], ["vitrin"]), ...dosyalar(path.join(KOK, "mevcut"), [".js", ".html"])];
  // simgeler.js ve motifler.js: sadece kendi yazdığımız sabit SVG çizimleri (kullanıcı verisi girmez)
  const INNER_IZIN = ["arayuz/turkmorfizm/simgeler.js", "arayuz/turkmorfizm/motifler.js", "mevcut/sosyal_bant.html"];
  const inner = [], evalBul = [];
  for (const d of arayuzJs) {
    const s = fs.readFileSync(d, "utf8"), g = goreli(d);
    for (const [i, satir] of s.split("\n").entries()) {
      if (/\.(innerHTML|outerHTML)\s*=(?!=)\s*(?!\s*["']{2})/.test(satir) || /insertAdjacentHTML|document\.write\(/.test(satir)) {
        if (!INNER_IZIN.includes(g)) inner.push(`${g}:${i + 1}`);
      }
      if (/\beval\(|new Function\(|setTimeout\(\s*["'`]/.test(satir)) evalBul.push(`${g}:${i + 1}`);
    }
  }
  sonuc("innerHTML'e değer yazan yer sadece izinli dosyalarda (boşaltma serbest)", !inner.length, inner.slice(0, 8).join(", "));
  sonuc("eval / new Function / yazıyla setTimeout yok", !evalBul.length, evalBul.join(", "));
  // Cihaz rolleri (MAKRO-PLAN §17): tanım yazan her yol rol denetiminden geçer; işlemler çalıştırma anında da doğrulanır (S1)
  const oku_ = (a) => { try { return fs.readFileSync(path.join(SUNUCU, a), "utf8"); } catch { return ""; } };
  // Windows işleri kapı (sistem-windows.js) + işine göre bölünmüş sistem-windows-*.js (KB, 13.12): hepsi birlikte okunur
  const swOku = () => fs.readdirSync(SUNUCU).filter((a) => /^sistem-windows(-[a-z]+)?\.js$/.test(a)).sort().map(oku_).join("\n");
  const rolsuz = ["makro.js", "otomasyon.js", "sayaclar.js", "listeler.js", "yayin-ekranlari.js", "mikser.js", "komutlar.js"].filter((a) => !/tanimYazabilir\(ws\)/.test(oku_(a)));
  sonuc("Tanım yazan parçalar rolü soruyor (tanimYazabilir)", !rolsuz.length, rolsuz.join(", "));
  const komR = oku_("komutlar.js");
  sonuc("Ortak ayar kaydında Normal/Kilitli cihaz sadece kendi ölçüsünü yazar (kendiKaydi)", /if \(!tanimYazabilir\(ws\)\) \{\s*const r = kendiKaydi/.test(komR));
  sonuc("Sahip rolünü sadece bilgisayar verir (cihazRol)", /!ws\.yerel && rol === "sahip"/.test(komR));
  { // "Bu cihaz ne göstersin" (CC): tek yazma yolu, kendi kısıtı, telefondan gelen kayıtta korunan alanlar, her mesajda bölüm denetimi
    const yon = fs.readFileSync(path.join(SUNUCU, "yonetici.js"), "utf8");
    sonuc("Cihaz görünümü: bilgisayar ya da Sahip yazar, cihaz kendi görünümünü değiştiremez (gorunumYaz)",
      /if \(!tanimYazabilir\(ws\) \|\| \(!ws\.yerel && ws\.cihaz && id === ws\.cihaz\.id\)\)/.test(yon) && /P\.yonetici\.gorunumYaz\(ws, m\)/.test(komR));
    sonuc("Cihaz görünümü alanları telefondan gelen ayar kaydında korunur", /KORUNAN_CIHAZ_ALANLARI = \[[^\]]*"goster", "bolumler"\]/.test(yon));
    sonuc("Kapalı bölümün işi isle'nin başında reddedilir (bolumDenetle)", /const kapali = P\.yonetici\.bolumDenetle\(ws, m\);/.test(komR) && /gorunumAlanlariGecerli/.test(komR));
  }
  // "Cihazı dene" (iş kartı R): deneme bağlantısı her mesajda önce ayrılır; deneme cevabı hiçbir parçayı çağırmaz; kurulum sadece yerel belirteçle
  const dm = /function denemeMesaji\(ws, m\) \{([\s\S]*?)\n  \}/.exec(komR);
  sonuc("Deneme bağlantısı isle()'nin ilk satırında ayrılır", /async function isle\(ws, m, boyut = 0\) \{\s*(\/\/[^\n]*\n\s*)*if \(ws\.deneme\) return denemeMesaji\(ws, m\);/.test(komR));
  sonuc("Deneme cevabı hiçbir parçaya ulaşmaz (P., obs., kaydet yok)", !!dm && !/\bP\.|obs\.|Kaydet|ortakKoy|ayarYaz/.test(dm[1]));
  const bgR = oku_("baglanti.js");
  sonuc("Deneme bağlantısı sadece localhost + yerel belirteçle kurulur, yerel/şifreli değildir",
    /if \(ws\.loopback && yerelBelirtecDogru\(m\.yerel\)\) return denemeGiris\(m\.deneme\);/.test(bgR) && /ws\.deneme = true; ws\.yerel = false; ws\.sifreli = false;/.test(bgR));
  const yeR = oku_("yayin-ekranlari.js");
  sonuc("Bilgi bandı: işlem adı sabit listeden, şifreli bağlantı ve sıklık sınırı (O10b)", /bantIslemDogrula\(v\.islem\)/.test(yeR) && /if \(!\(ws\.yerel \|\| ws\.sifreli\)\)/.test(yeR) && /EN_COK_SANIYE/.test(yeR));
  sonuc("Kilitli cihaz sadece kendi sayfasındaki bant düğmesini kullanır", /tur === "bilgiBandi"\) return var_/.test(oku_("yonetici.js")));
  sonuc("İşlem çalıştırma anında doğrulanır (adimCalistir → dogrula)", /t\.calistir\(t\.dogrula\(a\)/.test(oku_("islemler.js")));
  sonuc("Ortak ayardaki otomasyonda sadece OBS adımı çalışır (S1)", /hasOwnProperty\.call\(OBS_ADIM, a\.tur\)/.test(oku_("otomasyon.js")));
  sonuc("Sahip yeni dosya/program yolu ekleyemez (yeniYol)", /yeniYol\(ws/.test(oku_("makro.js")) && /yeniYol\(ws/.test(oku_("otomasyon.js")));
  { // Telefonun klavyesi (iş kartı E, E2): davranış denetimleri klavyeDavranisDenemeleri'nde (aşağıda); burada sadece davranışla
    // ölçülemeyen bağlantılar: Kilitli kesimi (kopya sunucuda saldırı denemesi 20/22 ölçer), Windows'ta yarıda kalan birleşimin bırakılması,
    // makro.js bağlantıları ve kayıt satırlarının bütün kod yollarında içerik taşımadığı
    const kl = oku_("klavye.js"), klKod = kl.replace(/^\s*\/\/.*$/gm, ""), yo = oku_("yonetici.js"), sw = swOku();
    sonuc("Klavye: Kilitli cihaz (rol ya da kilitli sayfa/bölüm) hiç yazamaz; kilit denetimine giren tiplerde klavye var",
      /m\.tip === "klavye"\) return k \|\| kilitliRolMu\(ws\) \? red\("klavye"\) : null;/.test(yo) && /KILIT_MESAJLARI = new Set\(\[[^\]]*"klavye"/.test(yo) && /if \(!KILIT_MESAJLARI\.has\(m\.tip\)\) return null;/.test(yo));
    sonuc("Klavye: izin tek yerde (roller.js klavyeKullanabilir) ve sadece bilgisayardan yazılır (cihazKlavye → ws.yerel)",
      /import \{ klavyeKullanabilir \} from "\.\/roller\.js";/.test(kl) && /if \(!izinli\(ws\)\) \{/.test(kl) && /if \(m\.tip === "cihazKlavye"\) \{[\s\S]{0,200}if \(!ws\.yerel\) \{/.test(komR));
    sonuc("Klavye: Windows girdinin bir kısmını reddederse birleşimin bütün tuşları (asıl tuş, eklenen Shift/AltGr) hemen bırakılır",
      /export function kisayolGonder\(kodlar\) \{[\s\S]*?catch \(h\) \{ try \{ gonder\(l\.slice\(\)\.reverse\(\)\.map\(\(k\) => tusGirdisi\(k, true\)\)\); \}/.test(sw) &&
      /catch \(h\) \{ \/\/ yarıda kaldı[^\n]*\n\s*try \{ gonder\(\[tus\(true\), \.\.\.deg\.slice\(\)\.reverse\(\)/.test(sw) && /export function klavyeYazisi\(metin\)/.test(sw));
    // Yazılan yazı: kayda, telefona giden hataya, konsola gitmez; Windows'un hata yazısı da kullanılmaz (harfi içerebilir)
    // Kayıt satırı: "kayit." sonrası, yazılar atılınca (şablonun ${…} kısmı kalır) cihaz adı ve adresten başka bir şey yok;
    // telefona giden hata: "hata(ws," sonrası mesajın hiçbir alanını (m.) ve Windows'un yazısını (.message) içermez
    const sade = (x) => x.replace(/`[^`]*`/g, (t) => (t.match(/\$\{[^}]*\}/g) || []).join(" ")).replace(/"[^"]*"/g, "").replace(/cihazAdi\(ws\)|ws\.adres/g, "");
    const klKayit = klKod.split("\n").filter((x) => (x.includes("kayit.") && /\bm\.|metin|message|deg\b|\bp\b/.test(sade(x.slice(x.indexOf("kayit.") + 6).replace(/^\w+\(/, "")))) ||
      (x.includes("hata(ws,") && /\bm\.|message/.test(x.slice(x.indexOf("hata(ws,")))) || /console\./.test(x));
    const dpK = fs.readFileSync(path.join(KOK, "arayuz", "js", "dokunmatik-panel.js"), "utf8").replace(/^\s*\/\/.*$/gm, "");
    sonuc("Klavye: yazılan yazı kayda, hata yazısına, konsola düşmez (sunucu ve telefon; bütün kod yolları)", !klKayit.length && !/\.message/.test(klKod) && !/kayitEkle\(|console\.|\bnot\(/.test(dpK) &&
      /kayit\.adim\(`\$\{ws\.yerel \? "bilgisayar" : "cihaz"\} \$\{m\.tip === "komut" \? "komut:" \+ String\(m\.tur \|\| ""\)\.slice\(0, 32\) : String\(m\.tip\)\.slice\(0, 32\)\}`\)/.test(komR), klKayit.join(" | ").slice(0, 200));
    sonuc("Klavye: bağlantı kopunca ve Hepsini durdur'da klavye temizliği çağrılır (makro.js)",
      /klavye\.baglantiKapandi\(ws\)/.test(oku_("makro.js")) && /klavye\.durdur\(\)/.test(oku_("makro.js")));
  }
  { // Pencereler paneli (iş kartı L): başlık okunmaz, telefondan sadece sunucunun kimlikleri, sabit yerleşim, Kilitli hiç, kayda içerik yok
    const pn = oku_("pencereler.js"), pnKod = pn.replace(/^\s*\/\/.*$/gm, ""), pr = oku_("programlar.js"), yo = oku_("yonetici.js"), si = oku_("sistem.js");
    sonuc("Pencereler: liste pencere başlığını hiç okumaz (gecisListesiYap → baslikYok), telefona exe/yol/tanıtıcı gitmez",
      /acikListe: \(\) => gecisListesiYap\(true\)/.test(pr) && /acikProgramlariOku\(\{ baslikYok: true \}\)\) \{\s*const k = sahibi\(p\)/.test(pr) &&
      /return \{ id, ad: String\(o\.ad \|\| ""\)\.slice\(0, 60\), simge: simgeAnahtari\(o\.simgeYol\), ekran: /.test(pn) && !/baslik/.test(pnKod));
    sonuc("Pencereler: telefondan gelen kimlik sadece sunucunun son listesinde aranır (ömürlü); exe, yol, tanıtıcı kabul edilmez",
      /const exe = son\.program\.get\(id\);/.test(pn) && /const b = son\.baslat\.get\(id\);/.test(pn) && /s - son\.z > LISTE_OMRU/.test(pn) && !/m\.(exe|yol|pencere|adres)\b/.test(pnKod));
    sonuc("Pencereler: ekran o anki monitör listesinden, yerleşim sabit adlardan ve o ekranın duruşuna uyan",
      /son\.ekran\.get\(no\)/.test(pn) && /Number\.isInteger\(no\)/.test(pn) && /yerlesimGecerli\(yer\) && yerler\.includes\(yer\)/.test(pn));
    sonuc("Pencereler: işlem sadece bilgisayar ya da şifreli; Kilitli cihaz ne listeyi alır ne işlem yapar",
      /if \(!\(ws\.yerel \|\| ws\.sifreli\)\) \{/.test(pn) && /KILIT_MESAJLARI = new Set\(\[[^\]]*"pencereIslem"/.test(yo) && /m\.tip === "pencereIslem"\) return k \|\| kilitliRolMu\(ws\) \? red\("pencereler"\) : null;/.test(yo) &&
      /widgetKaynagiEkle\(\{ id: KAYNAK, [^}]*alabilir/.test(pn) && /if \(!k\.son \|\| \(k\.alabilir && !k\.alabilir\(ws\)\)\) return;/.test(oku_("widgetlar.js")));
    const pnKayit = pnKod.split("\n").filter((x) => x.includes("kayit.") && /\bexe\b|\bad\b|m\.|\bo\./.test(x.slice(x.indexOf("kayit.")).replace(/ws\.cihaz \? ws\.cihaz\.ad : "\?"/g, "").replace(/"[^"]*"/g, "")));
    sonuc("Pencereler: kayda program adı/exe yazan satır yok", !pnKayit.length, pnKayit.join(" | ").slice(0, 200));
    sonuc("Pencereler: sahte pencere listesi sadece kuru çalışmada", /if \(process\.env\.YONGA_KURU === "1"\) \{[\s\S]*const sahteDosya = path\.join\(VERI, "sahte-pencereler\.json"\);[\s\S]*console\.log\("\[kuru\]/.test(si));
  }
  { // Program ışığı (DK Ek 1) ve klasörden düğme (DK Ek 2). Davranış: saldiri-denemesi 26 ve 27; tür/argüman kuralları: klasorDugmeDenemeleri
    const pi = oku_("program-isigi.js").replace(/^\s*\/\/.*$/gm, ""), kd = oku_("klasor-dugmeleri.js"), kdKod = kd.replace(/^\s*\/\/.*$/gm, ""), yo = oku_("yonetici.js"), km = oku_("komutlar.js");
    sonuc("Program ışığı: pencere başlığı okunmaz (baslikYok + ondekiExeOku), telefona sadece düğme kimliği → 1/2; Kilitli cihaz almaz",
      /acikProgramlariOku\(\{ baslikYok: true \}\)/.test(pi) && /ondekiExeOku\(\)/.test(pi) && !/ondekiOku\(|\.baslik\b/.test(pi) && /d\[a\] = e === onde \? 2 : 1/.test(pi) &&
      /kilitliRolMu\(ws\)/.test(pi) && /widgetKaynagiEkle\(\{ id: KAYNAK, [^}]*alabilir/.test(pi));
    sonuc("Klasörden düğme: klasör gösterme / liste / onay sadece bilgisayardan (her mesajda önce ws.yerel)",
      /const TIPLER = \["klasorDurum", "klasorSec", "klasorOnayla"\]/.test(kd) && /function mesaj\(ws, m\) \{\s*if \(!TIPLER\.includes\(m\.tip\)\) return;\s*if \(!ws\.yerel\) return reddet\(ws, \{\}\);/.test(kdKod));
    // DK3 karar 3: çalıştırılan şey denetlenen şeydir. Basınca öğe yeniden incelenir (içerik özeti dahil); .lnk kabuğa verilmez (yolAc/Aç
    // işlemi yok), denetlenen exe + denetlenen argüman dizisi kabuksuz başlatılır, .url için denetlenen adres açılır.
    const sw = swOku().replace(/^\s*\/\/.*$/gm, "");
    sonuc("Klasörden düğme: denetlenen exe denetlenen argüman dizisiyle kabuksuz başlar, .url için denetlenen adres; kısayol kabuğa verilmez; basınca özet yeniden denetlenir",
      /const i = await oge\(veri\.klasor, o\.dosya\);\s*if \(!i\.ok \|\| i\.ozet !== o\.ozet\)/.test(kdKod) && /await programBaslatOku\(i\.hedef, i\.argler\);/.test(kdKod) &&
      /oyunAdresiAcOku\(i\.adres\)/.test(kdKod) && !/yolAc|ShellExecute|\bspawn\w*\(|child_process|(^|[^.\w])exec(File)?(Sync)?\(|adimDogrula|ISLEMLER|i\.tam\)/m.test(kdKod) &&
      /export function programBaslat\(exe, argler\) \{[\s\S]*?GUVENLI_ARGUMAN\.test\(a\)[\s\S]*?spawn\(exe, l, \{[^}]*shell: false[^}]*\}\)/.test(sw) &&
      /const GUVENLI_ARGUMAN = \/\^--\?\[A-Za-z0-9\]\[A-Za-z0-9_\.-\]\{0,47\}\(=\[A-Za-z0-9_\.-\]\{1,64\}\)\?\$\/;/.test(sw));
    sonuc("Klasörden düğme: argüman izin listesiyle, yorumlayıcı sürüm bilgisinden de, Windows klasörü ve yönetici isteyen hedef reddedilir (DK3 karar 1–2)",
      /export function argumanlarGecerli\(arg\)/.test(kdKod) && /surumBilgisiOku\(gercek\)/.test(kdKod) && /yorumlayiciMi\(s\.asil, s\.ic\)/.test(kdKod) &&
      /fs\.realpathSync\.native\(yol\)/.test(kdKod) && /windowsAraciOku\(gercek\)/.test(kdKod) && /yoneticiIsterOku\(gercek\)/.test(kdKod) && /baslik\.yonetici\) return red\("yonetici"\)/.test(kdKod));
    sonuc("Klasörden düğme: Kilitli cihaz sadece kilitli sayfasındaki düğmeye basar; komut şifresiz bağlantıdan gelmez",
      /if \(tur === "klasorOgesi"\) return var_\(\(g\) => g\.tur === "klasorOgesi" && g\.hedef === vid\)/.test(yo) &&
      // komutlar.js: klasör öğesi parçaya giden komut tablosunda; tabloya geçiş şifresiz komut reddinden SONRA (13.12-c tablo)
      /klasorOgesi: \["klasorDugmeleri", \(ws, veri\) => P\.klasorDugmeleri\.calistir\(ws, veri\)\]/.test(km) &&
      km.indexOf("if (!ws.yerel && !ws.sifreli && !OBS_OKUMA.includes(tur))") > 0 &&
      km.indexOf("if (!ws.yerel && !ws.sifreli && !OBS_OKUMA.includes(tur))") < km.indexOf("const pk = Object.hasOwn(PARCA_KOMUTLARI, tur)"));
    sonuc("Klasörden düğme: telefona giden listede sadece kimlik, ad, tür, simge; klasör yolu kayda süzgeçten, öğe adı kayda yazılmaz",
      /liste: veri\.ogeler\.map\(\(x\) => \(\{ id: x\.id, ad: x\.ad, tur: x\.tur, simge: /.test(kdKod) && /suz\(yol\)/.test(kdKod) &&
      !kdKod.split("\n").some((x) => /kayit\.\w+\(/.test(x) && /\b(i|o|x)\.(ad|dosya|tam)\b/.test(x)));
  }
  const sunucuJs = dosyalar(SUNUCU, [".js"], ["node_modules", "veri"]);
  const cp = [], kabuk = [];
  for (const d of sunucuJs) {
    const s = fs.readFileSync(d, "latin1"), g = goreli(d);
    if (/child_process/.test(s) && g !== "sunucu/sistem-windows-surecler.js") cp.push(g);
    if (/shell\s*:\s*true|\{[^}]*\bexec(Sync)?\b[^}]*\}\s*from\s*["'](node:)?child_process|(spawn|execFile)\w*\(\s*["'](cmd|powershell)/i.test(s)) kabuk.push(g);
  }
  sonuc("child_process sadece sistem-windows-surecler.js'te", !cp.length, cp.join(", "));
  sonuc("Kabuk (shell:true, exec, cmd/powershell) çağrısı yok", !kabuk.length, kabuk.join(", "));
  // Electron sağlamlaştırma
  const ana = fs.readFileSync(path.join(KOK, "masaustu", "ana.mjs"), "utf8");
  sonuc("Electron: contextIsolation, sandbox açık; nodeIntegration kapalı", /contextIsolation:\s*true/.test(ana) && /sandbox:\s*true/.test(ana) && /nodeIntegration:\s*false/.test(ana) && !/webSecurity:\s*false/.test(ana));
  // Gezinme kuralı iki pencerede ortak (masaustu/gezinme.mjs, KU 3); davranışı araclar/sohbet-pencere-dene.cjs Electron'da sınar
  const gez = fs.readFileSync(path.join(KOK, "masaustu", "gezinme.mjs"), "utf8"), soh = fs.readFileSync(path.join(KOK, "masaustu", "sohbet-pencere.mjs"), "utf8");
  sonuc("Electron: yeni pencere ve dışarı gezinme engelli; gömülü çerçeve ve yönlendirme de denetlenir, iki pencerede", /gezinmeKur\(pencere\.webContents,/.test(ana) && /gezinmeKur\(bu\.webContents,/.test(soh) &&
    /setWindowOpenHandler/.test(gez) && /return \{ action: "deny" \}/.test(gez) && !/action: "allow"/.test(gez + ana + soh) && ["will-navigate", "will-frame-navigate", "will-redirect"].every((o) => gez.includes(`wc.on("${o}"`)));
  const ANA_ = "http://localhost:8787/", OYN_ = ["https://player.ornek.tv"], iz = (u, ust) => cerceveIzinli(u, ust, ANA_, OYN_);
  sonuc("Electron: çerçeve kuralı (kendi sayfası + resmî oynatıcı; oynatıcının içinde sadece dış https)",
    iz(ANA_ + "onizleme.html", [ANA_]) && iz("https://player.ornek.tv/?k=1", [ANA_ + "onizleme.html", ANA_]) && iz("https://reklam.ornek/", ["https://player.ornek.tv/", ANA_ + "onizleme.html", ANA_]) &&
    !iz("https://kotu.ornek/", [ANA_]) && !iz("https://player.ornek.tv.kotu.ornek/", [ANA_]) && !iz("http://localhost:87870/", [ANA_]) && !iz("file:///C:/x", [ANA_]) && !iz("data:text/html,x", [ANA_]) && !iz("https://kotu.ornek/", null) &&
    ![ANA_, "http://reklam.ornek/", "https://127.0.0.1:8788/", "https://localhost/", "https://[::1]/", "file:///C:/x", "ms-settings:"].some((u) => iz(u, ["https://player.ornek.tv/", ANA_])));
  sonuc("Electron: izin isteği işleyicisi var (D2)", /setPermissionRequestHandler/.test(ana) && /setPermissionCheckHandler/.test(ana));
  sonuc("Electron: ipc isteklerinde gönderen pencere denetlenir (D2)", (ana.match(/gonderenBizMi\(/g) || []).length >= 4);
  // HG 3. parça: "program kullanılamaz" penceresi aynı ayarlarla; istekler sadece kendi sayfasından, sabit işler
  const kul = fs.readFileSync(path.join(KOK, "masaustu", "kullanilamaz.mjs"), "utf8");
  sonuc("Kullanılamaz penceresi: contextIsolation, sandbox açık; nodeIntegration kapalı; gezinme ve yeni pencere engelli",
    /contextIsolation:\s*true/.test(kul) && /sandbox:\s*true/.test(kul) && /nodeIntegration:\s*false/.test(kul) && !/webSecurity/.test(kul) &&
    kul.includes('setWindowOpenHandler(() => ({ action: "deny" }))') && kul.includes('on("will-navigate", (ev) => ev.preventDefault())'));
  sonuc("Kullanılamaz penceresi: ipc istekleri sadece kendi sayfasından", (kul.match(/if \(!bizden\(e\)/g) || []).length === 2 && (kul.match(/ipcMain\.handle\(/g) || []).length === 2);
  const pk = JSON.parse(fs.readFileSync(path.join(KOK, "package.json"), "utf8"));
  const fuses = pk.build && pk.build.electronFuses;
  sonuc("Electron fuses: RunAsNode, NODE_OPTIONS, --inspect kapalı (D2)", !!fuses && fuses.runAsNode === false && fuses.enableNodeOptionsEnvironmentVariable === false && fuses.enableNodeCliInspectArguments === false);
  // Kod kuralları
  const yeniKod = fs.readFileSync(path.join(SUNUCU, "cihazlar.js"), "utf8");
  sonuc("Eşleştirme: 20 yanlış denemede kod yenilenir", /yanlisDeneme >= 20/.test(yeniKod));
  const bag = fs.readFileSync(path.join(SUNUCU, "baglanti.js"), "utf8");
  sonuc("Yanlış kod sayacı toptan silinmez, en eski silinir (D1)", !/yanlisKod\.clear\(\)/.test(bag));
  const obsKod = fs.readFileSync(path.join(SUNUCU, "obs.js"), "utf8");
  const adaGore = ["kaynaklar = ", "kimlik = ", "acik = ", "ayar = ", "sesler = ", "sesAyar = "].filter((a) => obsKod.includes(a + "{}"));
  sonuc("OBS kaynak adlarıyla tutulan nesneler prototipsiz (D4)", !adaGore.length && /this\.kaynakKimlik = Object\.create\(null\)/.test(obsKod), adaGore.join(", "));
  const panel = fs.readFileSync(path.join(KOK, "arayuz", "js", "panel.js"), "utf8");
  sonuc("Panel arka plan resmi CSS'e kaçırılarak yazılır (D3)", panel.includes('url(" + JSON.stringify(p.arka) + ")'));
  const kom = fs.readFileSync(path.join(SUNUCU, "komutlar.js"), "utf8"), ayarJs = fs.readFileSync(path.join(KOK, "arayuz", "js", "ayarlar.js"), "utf8");
  sonuc("Uzaktaki şifresiz (ws://) OBS adresine uyarı (D5)", kom.includes("uzakSifresiz: obsUzakSifresiz()") && ayarJs.includes("m.uzakSifresiz"));
  // V kartı: eşleştirme QR'ında kalıcı sır yok; kod kısa ömürlü, tek kullanımlık; QR diske/kayda yazılmaz, base64 resim olarak üretilmez
  const omur = /KOD_OMRU = (\d+) \* 60 \* 1000/.exec(yeniKod);
  sonuc("Eşleştirme kodu en fazla 30 dakika geçerli", !!omur && +omur[1] <= 30, omur ? omur[1] + " dk" : "KOD_OMRU bulunamadı");
  sonuc("Eşleştirme kodu doğru kullanılınca yenilenir (tek kullanımlık)", /this\.yeniKod\(\);\s*return true;/.test(yeniKod));
  const ist = fs.readFileSync(path.join(SUNUCU, "istekler.js"), "utf8");
  const qrBlok = (ist.match(/yol === "\/eslestirme-qr\.svg"[\s\S]*?return yanit\.end\(svg\);/) || [""])[0];
  sonuc("QR sadece bellekte üretilir, önbelleğe alınmaz, diske ve kayda yazılmaz", !!qrBlok && /no-store/.test(qrBlok) && !/fs\.|kayit\./.test(qrBlok));
  const qrDosya = sunucuJs.concat(arayuzJs).filter((d) => /\b(QRCode|qrcode)\.(toDataURL|toFile|toFileStream|toBuffer)\b/.test(fs.readFileSync(d, "utf8")));
  sonuc("QR base64 resim (data:) ya da dosya olarak üretilmez", !qrDosya.length, qrDosya.map(goreli).join(", "));
  const kodKayit = [...bag.matchAll(/kayit\.\w+\(([^;]*)\)/g)].map((m) => m[1]).filter((a) => /m\.kod|this\.kod|gecerliKod|eslestirmeAdresi\(|belirtec|\.anahtar\b/.test(a));
  sonuc("Kayda eşleştirme kodu, belirteç ya da anahtar yazan satır yok", !kodKayit.length, kodKayit.join(" | ").slice(0, 200));
  // (TLS ayarı burada yazıyla değil, 9. bölümde davranışla sınanır: TLS 1.2 reddi, X25519MLKEM768, klasik istemci, ad kısıtı)
  // V bulgu 1: sertifika yenileme düğmesi kurulum sayfasını şifreli adresten açar (yeni CA şifresiz yoldan inmez)
  const baslatJs = fs.readFileSync(path.join(KOK, "arayuz", "js", "baslat.js"), "utf8");
  const yenileBlok = (baslatJs.match(/baglanti\.on\("sertifikaYenile"[\s\S]*?\}\);/) || [""])[0];
  sonuc("Sertifika yenileme sayfası şifreli adresten açılır (şifresiz http:// yok)", !!yenileBlok && !/http:\/\//.test(yenileBlok) && /location\.origin/.test(yenileBlok));
  // V bulgu 3: yedekten geri yüklenen bölümler açılışta, cihazdan gelen tanımla aynı doğrulayıcıdan geçer
  const dogrulayicilar = [["makro.js", "makroDogrula"], ["listeler.js", "tanimDogrula"], ["sayaclar.js", "tanimDogrula"], ["programlar.js", "tanimDogrula"],
    ["topuz.js", "profilDogrula"], ["otomasyon.js", "tanimTemizle"], ["yayin-ekranlari.js", "bantDogrula"]];
  const tekKullanim = dogrulayicilar.filter(([d, f]) => {
    const k = fs.readFileSync(path.join(SUNUCU, d), "utf8");
    return (k.match(new RegExp("\\b" + f + "\\b", "g")) || []).length - 1 < 2; // tanım dışında en az 2 kullanım: diskten okuma + cihazdan gelen
  }).map(([d, f]) => d + " " + f);
  sonuc("Yedekten gelen tanımlar diskten okunurken de cihazdan gelenle aynı doğrulayıcıdan geçer", !tekKullanim.length, tekKullanim.join(", "));
  // V §8: güvenlik raporu pencere başlığı, program listesi, kayıt içeriği kaynaklarına dokunmaz
  const rapor = fs.readFileSync(path.join(SUNUCU, "guvenlik-raporu.js"), "utf8");
  sonuc("Güvenlik raporu pencere başlığı/program kaynaklarını okumaz, kayda sadece olay yazar",
    !/from "\.\/(programlar|sistem|pencere|kisayollar|widgetlar|sorun-bildir)\.js"/.test(rapor) && !/\.baslik\b|title/i.test(rapor) && !/kayit\.\w+\([^)]*(metin|kod|log)\b/.test(rapor));
  // V bulgu 2: şifreleme anahtarı sadece dosya gerçekten yoksa üretilir
  const sirJs = fs.readFileSync(path.join(SUNUCU, "sirlar.js"), "utf8");
  sonuc("Şifreleme anahtarı sadece dosya yoksa (ENOENT) üretilir; başka okuma hatasında üstüne yazılmaz", /code === "ENOENT"/.test(sirJs) && /kalici: true/.test(sirJs));
  sonuc("Cihaz anahtarı özeti SHA-512", /createHash\("sha512"\)/.test(yeniKod));
  // Bağlantı merkezi (X): değiştiren her istek sadece bilgisayardan; sır şifreli, yedeğe girmez; kayda içerik/sır yazılmaz
  const bgK = oku_("baglantilar.js");
  sonuc("Bağlantılar: aç/kapa ve bilgi girme sadece bilgisayardan, deneme bağlantısı da reddedilir", /if \(!ws\.yerel \|\| ws\.deneme\) \{/.test(bgK));
  sonuc("Bağlantı bilgisi şifreli yazılır; şifreleme yoksa hiç kaydedilmez", /if \(!sifrelemeVar\(\)\) return sonuc/.test(bgK) && /\] = sirYaz\(deger\)/.test(bgK));
  sonuc("Bağlantı bilgisi dosyası yedeğe girmez (HARIC)", /"baglanti-sirlari\.json"/.test(oku_("yedek-ortak.js")));
  const bgKayit = [...bgK.matchAll(/kayit\.\w+\(([^;]*)\);/g)].map((m) => m[1])
    .filter((a) => /deger|metin|kullanici|sir\(|ham\b|olay\b/.test(a.replace(/`[^`]*`/g, (t) => (t.match(/\$\{[^}]*\}/g) || []).join(" ")).replace(/"[^"]*"/g, "")));
  sonuc("Bağlantılar: kayda bilgi (jeton) ya da olay içeriği yazan satır yok", !bgKayit.length, bgKayit.join(" | ").slice(0, 200));
  // Kodla giriş (PB): jeton sadece şifreli (ya da sadece bellekte) saklanır; telefona/ekrana giden mesajda jeton alanı yok; kısa kod sadece
  // bilgisayara; kayda jeton yazılmaz; parça gizli anahtar göndermez ve sadece okuma izni ister
  const girisYazKod = (/function girisYaz\(b, j\) \{([\s\S]*?)\n  \}/.exec(bgK) || ["", ""])[1];
  const girisMesajKod = (/function girisMesaji\(ws, b\) \{([\s\S]*?)\n  \}/.exec(bgK) || ["", ""])[1];
  sonuc("Kodla giriş: jeton şifreli yazılır, şifreleme yoksa diske hiç yazılmaz (sadece bellekte)",
    /if \(!sifrelemeVar\(\)\) \{ girisBellek\.set\(b\.p\.id, j\); return; \}/.test(girisYazKod) && /\.giris = sirYaz\(JSON\.stringify\(j\)\)/.test(girisYazKod) && !/writeFile/.test(girisYazKod));
  sonuc("Kodla giriş: telefona giden durumda jeton yok; kısa kod ve adres sadece bilgisayara",
    !!girisMesajKod && !/erisim|yenileme|girisOku/.test(girisMesajKod) && /if \(b\.girisKod && ws\.yerel && !ws\.deneme\)/.test(girisMesajKod) && /\.\.\.\(b\.p\.giris \? \{ giris: girisMesaji\(ws, b\) \} : \{\}\)/.test(bgK));
  const girisKayit = [...bgK.matchAll(/kayit\.\w+\(([^;]*)\);/g)].map((m) => m[1]).filter((a) => /erisim|yenileme|jeton|cihazKodu|\bj\b|\br\b|\bk\b/.test(a.replace(/`[^`]*`/g, (t) => (t.match(/\$\{[^}]*\}/g) || []).join(" ")).replace(/"[^"]*"/g, "")));
  sonuc("Kodla giriş: kayda jeton, cihaz kodu ya da platform cevabı yazılmaz", !girisKayit.length, girisKayit.join(" | ").slice(0, 200));
  const twK = fs.readFileSync(path.join(SUNUCU, "baglantilar", "twitch.js"), "utf8");
  const twIzin = (/const IZINLER = \[([^\]]*)\]/.exec(twK) || ["", ""])[1];
  const gitDisi = fs.readFileSync(path.join(SUNUCU, "..", ".gitignore"), "utf8").split(/\r?\n/);
  sonuc("Twitch parçası: istemci numarası kodda yok (izlenmeyen dosyadan), gizli anahtar yok, sadece okuma izinleri, kayda bir şey yazmaz, sahte adres sadece kopya ortamda",
    !/client_secret/.test(twK) && !/["'`][a-z0-9]{30}["'`]/.test(twK) && gitDisi.includes("sunucu/baglantilar/twitch-kimlik.json") && !!twIzin && [...twIzin.matchAll(/"([^"]+)"/g)].every((x) => /(^|:)read(:|$)/.test(x[1]) && !/write|manage|edit/.test(x[1])) && !/kayit/.test(twK) &&
    /if \(!DENEME\) return "";/.test(twK), twIzin);
  // YouTube parçası (PB 6): tek izin youtube.readonly (yazma yok); istemci kimliği ve sırrı kodda değil, izlenmeyen istemci dosyasından
  // (karar 13.12; .gitignore'da); sır sadece Google'ın kimlik ucuna gider; kayda bir şey yazmaz; sahte adres sadece kopya ortamda
  const ytK = fs.readFileSync(path.join(SUNUCU, "baglantilar", "youtube.js"), "utf8");
  const ytIzin = (/const IZINLER = \[([^\]]*)\]/.exec(ytK) || ["", ""])[1];
  const gitYok = fs.readFileSync(path.join(SUNUCU, "..", ".gitignore"), "utf8").split(/\r?\n/).includes("sunucu/baglantilar/youtube-kimlik.json");
  sonuc("YouTube parçası: sadece youtube.readonly izni, istemci değerleri kodda yok (izlenmeyen dosyadan), sır sadece kimlik ucuna, kayda bir şey yazmaz, sahte adres sadece kopya ortamda",
    ytIzin.trim() === '"https://www.googleapis.com/auth/youtube.readonly"' && gitYok && /\(j\.installed \|\| j\.web\)/.test(ytK) &&
    !/apps\.googleusercontent\.com"|GOCSPX/.test(ytK) && (ytK.match(/client_secret: SIR/g) || []).length === 2 &&
    (ytK.match(/\bSIR\b/g) || []).length === 4 &&!/kayit/.test(ytK) && /if \(!DENEME\) return "";/.test(ytK), ytIzin);
  const parcaDosyalari = fs.readdirSync(path.join(SUNUCU, "baglantilar")).filter((d) => d.endsWith(".js"));
  const parcaKotu = parcaDosyalari.filter((d) => /child_process|from "\.\.\/(sistem|islemler|makro|komutlar)\.js"|\beval\(|new Function\(/.test(fs.readFileSync(path.join(SUNUCU, "baglantilar", d), "utf8")));
  sonuc("Bağlantı parçaları program/işlem/tuş çalıştıramaz (sistem, işlem, makro yok)", parcaDosyalari.length > 0 && !parcaKotu.length, parcaKotu.join(", "));
  // Sohbet akışı (PB 2. parça): diske ve kayda yazmaz, sadece bellekte sınırlı; alıcı bilgisayar ya da şifreli + kilitsiz + bölümü açık
  // cihaz; telefondan yazma yolu yok. Ekran metni sadece textContent ile basar (innerHTML yok).
  const shK = oku_("sohbet.js");
  sonuc("Sohbet: dosyaya ve kayda yazmaz, bellekte en çok SON_N satır, alan alan kopyalanır",
    !/from "node:fs"|writeFile|appendFile|veriDosyasi|kayit\./.test(shK) && /export const SON_N = \d{2,3};/.test(shK) && /if \(son\.length > SON_N\) son\.shift\(\)/.test(shK) && /for \(const a of ALANLAR\)/.test(shK));
  // S2 (14.12): bilgisayarın Sohbet'e kilitlediği cihaz da alır (kilit bölümü "sohbet", sayfası yok); öbür kilitli cihazlar almaz.
  // Yazılış ve davranış birlikte ölçülür: alıcı kuralı sahte yönetici parçasıyla ayrı süreçte çağrılır (veri klasörü okunmaz).
  const shDavranis = (() => { try {
    return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", `const { sohbetKur } = await import(${JSON.stringify(pathToFileURL(path.join(SUNUCU, "sohbet.js")).href)});
      const kilit = { s: { bolum: "sohbet", sayfalar: [] }, o: { bolum: "obs", sayfalar: [] }, p: { bolum: "deck", sayfalar: ["x"] }, ss: { bolum: "sohbet", sayfalar: ["x"] } };
      const P = { yonetici: { kilitliMi: (ws) => !ws.yerel && (!ws.cihaz || ws.cihaz.rol === "kilitli" || !!kilit[ws.cihaz.id]), bolumAcik: (ws) => ws.yerel || ws.cihaz.hak !== false, kilitBilgisi: (id) => kilit[id] || null } };
      const s = sohbetKur({ P }), w = (id, ek, c) => Object.assign({ yetkili: true, sifreli: true, cihaz: Object.assign({ id }, c) }, ek);
      console.log(JSON.stringify({ bilgisayar: s.alabilir({ yetkili: true, yerel: true }), serbest: s.alabilir(w("d")), sohbeteKilitli: s.alabilir(w("s")),
        sifresiz: s.alabilir(w("d", { sifreli: false })), sifresizKilitli: s.alabilir(w("s", { sifreli: false })), yetkisiz: s.alabilir(w("s", { yetkili: false })),
        ekran: s.alabilir(w("s", { rol: "ekran" })), kilitliRol: s.alabilir(w("d", {}, { rol: "kilitli" })), hakKapali: s.alabilir(w("d", {}, { hak: false })),
        hakKapaliKilitli: s.alabilir(w("s", {}, { hak: false })), obsKilitli: s.alabilir(w("o")), sayfaKilitli: s.alabilir(w("p")), sohbetSayfali: s.alabilir(w("ss")),
        yoneticisiz: sohbetKur({ P: {} }).alabilir(w("d")) }));`],
      { env: { ...process.env, YONGA_KURU: "1" }, encoding: "utf8", timeout: 20000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim().split(/\r?\n/).pop());
  } catch { return null; } })();
  const shBek = { bilgisayar: true, serbest: true, sohbeteKilitli: true, sifresiz: false, sifresizKilitli: false, yetkisiz: false, ekran: false, kilitliRol: false,
    hakKapali: false, hakKapaliKilitli: false, obsKilitli: false, sayfaKilitli: false, sohbetSayfali: false, yoneticisiz: false };
  const shFark = shDavranis ? Object.keys(shBek).filter((a) => shDavranis[a] !== shBek[a]) : ["çalıştırılamadı"];
  sonuc("Sohbet: sadece bilgisayar ya da şifreli, kilitsiz (ya da Sohbet'e kilitli), Sohbet bölümü açık cihaz alır (yayın önizlemesi de); OBS ekran sayfası almaz; yazma isteği yok",
    /if \(ws\.sifreli !== true \|\| !P\.yonetici\) return false;/.test(shK) && /if \(!P\.yonetici\.bolumAcik\(ws, "sohbet"\)\) return false;\s*if \(!P\.yonetici\.kilitliMi\(ws\)\) return true;/.test(shK) &&
    /return !!\(k && k\.bolum === "sohbet" && !k\.sayfalar\.length\);/.test(shK) &&
    /ws\.rol === "ekran"\) return false/.test(shK) && /const TIPLER = \["sohbetIste", "onizlemeIste"\];/.test(shK) && /liste: alabilir\(ws\) \? onizlemeListesi\(ws\.sayfaAdi\) : \[\]/.test(shK) && !shFark.length, shFark.length ? "davranış farkı: " + shFark.join(", ") : "");
  const shA = fs.readFileSync(path.join(KOK, "arayuz", "js", "sohbet.js"), "utf8"), akisA = fs.readFileSync(path.join(KOK, "arayuz", "turkmorfizm", "parcalar-durum.js"), "utf8");
  const akisKod = (/function akis\(o\) \{([\s\S]*?)\n  \}\n/.exec(akisA) || ["", ""])[1];
  sonuc("Sohbet ekranı: mesaj ve ad HTML olarak basılmaz (innerHTML/insertAdjacentHTML yok, dış resim yok)",
    !!akisKod && !/innerHTML|insertAdjacentHTML|outerHTML|<img|\.src\b/.test(akisKod + shA) && /metin: s\.metin/.test(akisKod) && /metin: s\.ad/.test(akisKod));
  // Uyarılar (PB 4b): yayına giden sayfa ad/mesajı yazı olarak basar, dışarıdan resim/ses yüklemez; sunucu görsel ve sesi sadece gömülü
  // (data:) ve boy sınırlı kabul eder, sıra sınırlı, yazma tanimYazabilir, Dene ayrıca şifreli/yerel ve sıklık sınırlı
  const uyK = oku_("uyarilar.js"), uyS = fs.readFileSync(path.join(KOK, "mevcut", "uyari.html"), "utf8");
  const uyBetik = (/<script>([\s\S]*?)<\/script>/.exec(uyS) || ["", ""])[1];
  sonuc("Uyarılar: ekran sayfası ad ve mesajı HTML olarak basmaz, sadece gömülü resim gösterir",
    !!uyBetik && !/innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(uyBetik) && /e\.textContent = /.test(uyBetik) && /mesajEl\.textContent = /.test(uyBetik) &&
    /if \(d\.gorsel && RESIM\.test\(d\.gorsel\)\)/.test(uyBetik) && /var RESIM = \/\^data:image\\\/\(png\|jpeg\|webp\|gif\);base64,\/;/.test(uyBetik));
  sonuc("Uyarılar: görsel/ses sadece gömülü ve sınırlı, sıra sınırlı, yazma tanimYazabilir, Dene şifreli/yerel + sıklık sınırı",
    /const RESIM = \/\^data:image\\\/\(png\|jpeg\|webp\|gif\);base64,/.test(uyK) && /const SES = \/\^data:audio\\\//.test(uyK) &&
    /x\.gorsel\.length <= GORSEL_EN_COK && RESIM\.test\(x\.gorsel\)/.test(uyK) && /s\.veri\.length <= SES_EN_COK && SES\.test\(s\.veri\)/.test(uyK) &&
    /if \(sira\.filter\(\(x\) => x\.ornek === ornek && \(ornek \|\| x\.o\.tur === o\.tur\)\)\.length >= SIRA_EN_COK\) return atla\(\);/.test(uyK) && /if \(d\.n >= TUR_DAKIKA\) return atla\(\);/.test(uyK) && /const yazabilir = \(ws\) => !ws\.deneme && tanimYazabilir\(ws\);/.test(uyK) &&
    /if \(!yazabilir\(ws\) \|\| !\(ws\.yerel \|\| ws\.sifreli\)\)/.test(uyK) && /if \(\+\+d\.n > DENE_SANIYE\)/.test(uyK) && !/kayit\.[a-z]+\([^)]*(kullanici|metin)/.test(uyK));
  // Foto ve klip (T): sohbet olayı sadece sabit iki işlemi tetikler; sohbet içeriği yol, dosya adı, kayıt ya da OBS isteğine girmez
  const fkK = oku_("foto-klip.js");
  sonuc("Foto/klip: ayar sadece tanım yazabilen cihazdan, deneme bağlantısı reddedilir", /if \(ws\.deneme \|\| !tanimYazabilir\(ws\)\) return sonuc/.test(fkK) && /if \(!ws \|\| ws\.deneme\) throw/.test(fkK));
  const fkKotu = fkK.split("\n").filter((l) => /path\.join|writeFileSync|renameSync|copyFile|unlinkSync|mkdirSync|kayit\.\w+\(|obs\.obs\.call/.test(l) && /\bo\.(kullanici|metin|komut|platform|kaynak)|\banahtar\b/.test(l));
  sonuc("Foto/klip: sohbet içeriği dosya yoluna, dosya adına, kayda ya da OBS isteğine girmez", !fkKotu.length, fkKotu.join(" | ").slice(0, 200));
  // Çoklu yayın (U): değiştiren her istek sadece bilgisayardan; anahtar şifreli; alıcı sadece 127.0.0.1; sertifika denetimi kapatılmaz
  const cyK = oku_("coklu-yayin.js"), rtK = oku_("rtmp.js");
  sonuc("Çoklu yayın: değiştirme sadece bilgisayardan, deneme bağlantısı reddedilir ve gizli bilgi görmez",
    /const bilgisayar = \(w\) => !!w\.yerel && !w\.deneme;/.test(cyK) && /if \(!bilgisayar\(ws\)\) \{/.test(cyK) && /const pc = bilgisayar\(ws\);/.test(cyK) && /if \(pc\) Object\.assign\(x, \{ adres: h\.adres, anahtarVar/.test(cyK) && /if \(pc\) Object\.assign\(m, \{ obsSunucu/.test(cyK));
  sonuc("Çoklu yayın: yayın anahtarı şifreli yazılır, şifreleme yoksa hiç kaydedilmez; anahtar dosyası HARIC",
    /if \(yeniAnahtar && !sifrelemeVar\(\)\) return sonuc/.test(cyK) && /sir\.hedef\[hedef\.id\] = sirYaz\(yeniAnahtar\)/.test(cyK)
    && /const ayri = temiz2 \? anahtarAyir\(temiz2\) : null;/.test(cyK) /* Z4 U-1: adresteki anahtar ayrılır, adres düz kalmaz */ && /"coklu-yayin-sirlari\.json"/.test(oku_("yedek-ortak.js")));
  sonuc("Çoklu yayın (çok hedef): her hedef aynı adres doğrulamasından geçer, hedef sayısı sunucuda sınırlı (ekleme ve dosyadan okuma), anahtarlar hedef başına ayrı",
    /const inc = adresIncele\(temiz\);/.test(cyK) && /if \(yeni && ayar\.hedefler\.length >= EN_COK_HEDEF\)/.test(cyK) && /if \(ayar\.hedefler\.length >= EN_COK_HEDEF\) break;/.test(cyK)
    && /anahtar = coz\(sir\.hedef\[h\.id\]\)/.test(cyK) && !/sir\.anahtar/.test(cyK));
  sonuc("Çoklu yayın (O1/K2): adresteki anahtar kutudaki ya da kayıtlı anahtarla karşılaştırılıp çıkarılır (eklemede ve açılışta); şifreleme varken anahtarsız platform kaydedilmez; şifreli adresten şifresize inince kayıtlı anahtar kullanılmaz",
    /adrestenAnahtarCikar\(temiz, /.test(cyK) && /adrestenAnahtarCikar\(h\.adres, /.test(cyK) && /"sunucu\.cokluYayin\.anahtarGerekli"/.test(cyK) && /eski\.guvenli && !yeniA\.guvenli/.test(cyK));
  sonuc("Çoklu yayın: yerel alıcı sadece 127.0.0.1'i dinler, karşı adres de denetlenir", /yerelAlici\(\{ host: "127\.0\.0\.1"/.test(cyK) && /remoteAddress/.test(rtK) && !/host: "0\.0\.0\.0"|host: "::"/.test(cyK + rtK));
  sonuc("Çoklu yayın: platform sertifikası her zaman denetlenir; ek sertifika sadece kopya ortamda", /rejectUnauthorized: true/.test(rtK) && !/rejectUnauthorized: false/.test(rtK + cyK) && /if \(DENEME && process\.env\.YONGA_DENEME_CA\)/.test(cyK));
  const cyKayit = [...cyK.matchAll(/kayit\.\w+\(([^;]*)\);/g)].map((m) => m[1]).filter((a) => /anahtar|yerel|adres|sir\.|deger|obsAnahtar/.test(a.replace(/ws\.adres/g, "").replace(/`[^`]*`/g, (t) => (t.match(/\$\{[^}]*\}/g) || []).join(" ")).replace(/"[^"]*"/g, "")));
  sonuc("Çoklu yayın: kayda anahtar ya da adres yazan satır yok", !cyKayit.length, cyKayit.join(" | ").slice(0, 200));
  sonuc("Çoklu yayın: program/işlem çalıştırmaz (yeniden kodlama, ek program yok)", !/child_process|from "\.\/(sistem|islemler|makro)\.js"|eval\(|new Function\(/.test(cyK + rtK));
  // OBS'e hepsini gönder (F): sadece bilgisayardan; OBS'e giden istekler sabit listeden; silme, yayın/kodlayıcı/profil isteği yok
  const esK = oku_("obs-esitle.js"), okK = oku_("obs-komut.js");
  const esIstek = (/const ISTEKLER = (\[[^\]]*\])/.exec(esK) || [])[1];
  const esListe = esIstek ? JSON.parse(esIstek) : [];
  sonuc("OBS'e hepsini gönder: telefon isteği OBS'e sorulmadan reddedilir (uzak → ret, bağlantı denetiminden önce)",
    /if \(ESITLE_KOMUTLARI\.includes\(tur\)\) return this\.esitleKomut\(tur, uzak, veri\);/.test(okK) && /async esitleKomut\(tur, uzak, veri\) \{\s*if \(uzak\) \{/.test(esK));
  sonuc("OBS'e hepsini gönder: sadece onaylanan (gönderme kutusundaki, OG) gider; liste sunucuda kesiştirilir, sadece daralır",
    /const gidecek = liste\.filter\(\(x\) => \(x\.durum === "yeni" \|\| x\.durum === "degismis"\) && onay\.has\(x\.ad\)\);/.test(esK) && (esK.match(/for \(const x of gidecek/g) || []).length === 1);
  sonuc("Gönderme kutusu (OG): sahneyi kutuya ekleme (kurmadan tarif saklama) sadece bilgisayardan; telefon yolu bu alanı geçirmez",
    /if \(m\.kutuya === true && ws\.yerel\) \{/.test(oku_("sahneler.js")) && /return olustur\(ws, \{ sablon: String\(m\.sablon\), ad: m\.ad \}, true\);/.test(oku_("sahneler.js")));
  sonuc("OBS'e hepsini gönder: istekler sabit listeden; silme, yayın anahtarı, yayın/kayıt/kodlayıcı/profil isteği yok",
    esListe.length > 0 && esListe.every((x) => /^(Get(VideoSettings|InputList|InputSettings|InputDefaultSettings|InputAudioMonitorType|SceneList|SceneItemList)|CreateScene|CreateInput|CreateSceneItem|SetInputSettings|SetInputAudioMonitorType)$/.test(x)) &&
    !/\.call\(\s*["'`]/.test(esK) && (esK.match(/this\.obs\.call\(/g) || []).length === 1 && /if \(!ISTEKLER\.includes\(ad\)\) throw/.test(esK) &&
    !/Remove|Stream|Record|Profile|Encoder|Output/.test(esK.replace(/^\s*\/\/.*$/gm, "")), esIstek || "liste bulunamadı");
  // Sahneler'den sahne ve kaynak ekleme (Z8 madde 5): bilgisayar ya da Sahip; ekran sadece listeden; silme yok
  const kmK = oku_("komutlar.js"), osK = oku_("obs-sahne.js");
  const rlK = oku_("roller.js"), ynK = oku_("yonetici.js");
  const tanimListe = (/export const OBS_TANIM_KOMUTLARI = (\[[^\]]*\])/.exec(rlK) || [])[1];
  const tanimL = tanimListe ? JSON.parse(tanimListe) : [];
  sonuc("OBS'e tanım işi (ekleme, silme, kalıcı ayar): tek liste roller.js'te, komutlar.js tanım yetkisi kapısına ekranlar.js ve OBS'ten önce sorar (Normal, Kilitli, şifresiz ret)",
    ["sahneEkle", "sahneyeEkranEkle", "ekranSecenekleri", "kaynakEkle", "ekranKaynakEkle", "ekranKaynagiSil", "ogeSil", "ogeKilit", "ogeSira", "sahneAdi", "kaynakAyarKaydet", "kaynakSecenekleri"].every((x) => tanimL.includes(x)) && !/const OBS_TANIM_KOMUTLARI/.test(kmK) &&
    /if \(OBS_TANIM_KOMUTLARI\.includes\(tur\) && !tanimYazabilir\(ws\)\) \{/.test(kmK) &&
    kmK.indexOf("OBS_TANIM_KOMUTLARI.includes(tur)") < kmK.indexOf("if (EKRAN_KOMUTLARI.includes(tur))") && kmK.indexOf("OBS_TANIM_KOMUTLARI.includes(tur)") < kmK.indexOf("await obs.komut(tur, veri, !ws.yerel"), tanimListe || "liste bulunamadı");
  const obK = oku_("obs-komut.js"), siaK = obK.slice(obK.indexOf('case "sahneIcerikAyar"'), obK.indexOf('case "kaynakTurleri"'));
  sonuc("Sahne menüsü (sahneIcerikAyar): tanım yetkisi olmayan cihaz sadece göster/gizle yapar; kaldırma, kilit, sıra isteği OBS'e bir şey yazılmadan reddedilir",
    /await obs\.komut\(tur, veri, !ws\.yerel, \{ sadeceGoster: !tanimYazabilir\(ws\) \}\)/.test(kmK) && /this\.komutCalistir\(tur, veri, uzak, secenek\)/.test(obK) &&
    /if \(sadeceGoster && \(siraDegisir \|\| istek\.some\(/.test(siaK) && siaK.indexOf("if (sadeceGoster") > 0 && siaK.indexOf("if (sadeceGoster") < siaK.indexOf("o.call("));
  const kaK = obK.slice(obK.indexOf('case "kaynakAyar": {'), obK.indexOf('case "sahneIcerikAyar"')), kkK = obK.slice(obK.indexOf("kaynakAyarKalici(kaynak, veri) {"), obK.indexOf("async komutCalistir("));
  sonuc("Kaynak ayarı (kaynakAyar, DT E2): tanım yetkisi olmayan cihaz izleme, aygıt, filtre ekle/sil/ayar ve geçiş süresini değiştiremez (OBS'ten önce ret); aygıt sadece OBS'in listesinden",
    /if \(sadeceGoster && this\.kaynakAyarKalici\(kaynak, veri\)\) throw /.test(kaK) && kaK.indexOf("this.kaynakAyarKalici") < kaK.indexOf("o.call(") &&
    /s\.izleme !== simdi\.izleme\) return true/.test(kkK) && /s\.cihaz !== simdi\.cihaz\) return true/.test(kkK) && /if \(f\.sil\) return !!mevcut;/.test(kkK) && /if \(f\.yeni\) return true;/.test(kkK) &&
    /ms !== d\.gecisSure\) return true/.test(kkK) && /if \(sadeceGoster && Number\.isFinite\(ms\) && ms !== d\.gecisSure\) throw /.test(kaK) &&
    /propertyName: "device_id" \}\);\s*\n\s*if \(!\(propertyItems \|\| \[\]\)\.some\(/.test(kaK));
  sonuc("Kaynak ayarı okuma (kaynakOzellik, DT E3): okuma listesinde değil, tanım yetkisi ister; bilgisayar dışına sadece UZAK_ALANLAR alanları gider",
    tanimL.includes("kaynakOzellik") && !/const OBS_OKUMA = \[[^\]]*"kaynakOzellik"/.test(kmK) &&
    /if \(!ws\.yerel && tur === "kaynakOzellik" && cevap && typeof cevap === "object"\) uzakAyarSuz\(cevap\);/.test(kmK) &&
    /if \(!izinli\.includes\(k\)\) delete cevap\[alan\]\[k\]/.test(kmK));
  const kyK = obK.slice(obK.indexOf('case "kisayol": {'), obK.indexOf('case "kisayol": {') + 1400);
  sonuc("OBS kısayolu (kisayol): ad serbest değil; sadece OBS'in bildirdiği adlar (GetHotkeyList), uzunluk sınırıyla; liste alınamazsa ret",
    obK.includes('case "kisayol": {') && /KISAYOL_AD_EN_FAZLA = 200\b/.test(obK) && /ad\.length > KISAYOL_AD_EN_FAZLA/.test(kyK) && /o\.call\("GetHotkeyList"\)/.test(kyK) &&
    /if \(!r \|\| !Array\.isArray\(r\.hotkeys\)\) throw /.test(kyK) && /if \(!this\.kisayolOnbellek\.adlar\.has\(ad\)\) throw /.test(kyK) &&
    kyK.indexOf("adlar.has(ad)) throw") < kyK.indexOf('"TriggerHotkeyByName"') && !/TriggerHotkeyByName", \{ hotkeyName: String\(veri/.test(obK));
  const kdK = ynK.slice(ynK.indexOf("function kilitDenetle("), ynK.indexOf("function kilitliMi("));
  sonuc("Kilitli cihaz (karar 14.12): tanım işi hiç; sayfaya kilitli cihaz sayfasında olmayan komutu, bölüme kilitli cihaz bölümünde olmayan komutu gönderemez (sonda serbest yol yok)",
    /if \(OBS_TANIM_KOMUTLARI\.includes\(tur\)\) return red\(/.test(kdK) && /if \(!k\.sayfalar\.length\) return \(BOLUM_KOMUTLARI_KILITLI\[k\.bolum\] \|\| \[\]\)\.includes\(tur\) \? null : red\(/.test(kdK) &&
    /return red\("panelde olmayan iş \(" \+ tur \+ "\)"\);\s*\n\s*\}/.test(kdK));
  sonuc("Kilitli cihaz (DT E1): hedefli düğmede ad VE (gönderilmişse) kimlik düğmeninkiyle aynı; mola sahnesi/sesleri ve tam ekran kaynağı düğmenin kaydından",
    /g\.hedef === veri\.hedef && \(!veri\.hedefUuid \|\| g\.hedefUuid === veri\.hedefUuid\)/.test(kdK) && !/\|\| \(!!veri\.hedefUuid && g\.hedefUuid === veri\.hedefUuid\)/.test(kdK) &&
    /if \(tur === "molaModu"\) \{/.test(kdK) && /t\.sahne === su && sesler\.every\(/.test(kdK) && /if \(tur === "tamEkran"\) \{/.test(kdK) && /x\.id === g\.hedef && x\.kaynakUuid === ku/.test(kdK) &&
    !/(tamEkran|molaModu): \{ gorev:/.test(ynK));
  sonuc("Sahneler'den ekleme: ekran sadece programın listesinden (tür + kimlik), aynı adlı kullanıcı kaynağına dokunulmaz; sahne adı sınırlı, telefondan sıklık sınırı",
    /const x = istenenler\([^)]*\)\.find\(\(y\) => y\.tur !== "ses" && y\.tur === tur && y\.kimlik === kimlik\);/.test(esK) &&
    /if \(!izli && !\(typeof s\.url === "string" && s\.url\.startsWith\(`http:\/\/localhost:\$\{ayar\.port\}\/mevcut\/`\)\)\) throw/.test(esK) &&
    /if \(ad\.length > 80 \|\| /.test(osK) && /if \(uzak\) \{\s*if \(Date\.now\(\) - \(this\.sahneAcSon \|\| 0\) < SAHNE_AC_MS\)/.test(osK) && !/Remove/.test(osK.slice(osK.indexOf("async sahneAc("), osK.indexOf("async ekranYakalamaTuru("))));
  sonuc("OBS'e hepsini gönder: adı aynı olsa da izi (ya da bizim adresimiz) olmayan kaynağa dokunulmaz",
    /if \(!izli && !\(typeof s\.url === "string" && s\.url\.startsWith\(bizimAdres\)\)\) \{ x\.durum = "baska"; continue; \}/.test(esK) && /if \(g\.inputKind !== "browser_source"\) \{ x\.durum = "baska"; continue; \}/.test(esK));
  sonuc("Foto/klip: sohbetten sadece sabit işlem listesi (komut adı ayardaki adlarla birebir)", /export const ISLEMLER = \["fotoAl", "klipAl"\]/.test(fkK) && /ayar\.komutlar\.foto\.includes\(ad\)/.test(fkK) && !/child_process|from "\.\/(sistem|islemler|makro)\.js"|\beval\(|new Function\(/.test(fkK));
}

export { statikTarama };
