// Tanıma parçası: Blender (Windows). Altyapı: sunucu/kisayollar.js.
//
// KAYNAK ve SÜRÜM:
//   - Tuşlar: Blender'ın kurulumla gelen varsayılan tuş dosyası
//     <kurulum>\<sürüm>\scripts\presets\keyconfig\keymap_data\blender_default.py (Blender 4.5'te geliştirme bilgisayarında okundu).
//     Dosya Python veri dosyasıdır; Python çalıştırılmaz, sadece yazı olarak okunur: "(“işlem”, {"type": 'G', "value": 'PRESS'}, …)"
//     satırları taranır. Varsayılan ayarlara göre geçerli olan bloklar alınır ("legacy/eski tuşlar" ve bilinmeyen koşullu bloklar atlanır).
//     Dosyada bulunamayan iş için aşağıdaki "tus" alanı (Blender 4.5 kılavuzundaki standart tuş, ABD klavyesi) kullanılır.
//   - Blender tuş adları fiziksel yerdir (ABD düzeni); bu yüzden tuşlar "abd" düzeniyle çevrilir (kisayollar.js `duzen`).
//   - Fare/tekerlek/sürükleme tuşları ve çevrilemeyen tuşlar (ör. Numpad +) "kısayolu yok" olur; uydurma yapılmaz.
//   - Kullanıcının değiştirdikleri: Blender bunları %APPDATA%\Blender Foundation\Blender\<sürüm>\config\userpref.blend içinde
//     ikili (binary) olarak saklar; bu dosya okunmaz. Dosya varsa "okunamadı: standart kısayollar" denir. DOĞRULANMADI: Blender'ın
//     dışa aktarılmış tuş ayarı (.py) için sabit bir klasör yok, o yüzden aranmaz.
import fs from "node:fs";
import path from "node:path";

const EN_COK_DOSYA = 2 * 1024 * 1024;
const HARITA_YOLU = ["scripts", "presets", "keyconfig", "keymap_data", "blender_default.py"];

// [kimlik, kategori, İngilizce ad, Türkçe ad, simge, standart tuş (ABD), dosyadaki bölüm (def), işlem, ayırt edici (isteğe bağlı), artır/azalt çifti]
const L = [
  ["tasi", "Dönüştürme", "Move", "Taşı", "tasima", "G", "_template_items_transform_actions", "transform.translate"],
  ["dondur", "Dönüştürme", "Rotate", "Döndür", "dondur", "R", "_template_items_transform_actions", "transform.rotate"],
  ["olcekle", "Dönüştürme", "Scale", "Ölçekle", "donustur", "S", "_template_items_transform_actions", "transform.resize"],

  ["nesneSil", "Nesne", "Delete", "Sil", "cop", "X", "km_object_mode", "object.delete"],
  ["nesneCogalt", "Nesne", "Duplicate Objects", "Çoğalt", "kopyala", "Shift+D", "km_object_mode", "object.duplicate_move"],
  ["nesneBirlestir", "Nesne", "Join", "Nesneleri birleştir", "birlestir", "Ctrl+J", "km_object_mode", "object.join"],
  ["ebeveyn", "Nesne", "Parent", "Ebeveyn ata", "klasor", "Ctrl+P", "km_object_mode", "object.parent_set"],
  ["modDegis", "Nesne", "Toggle Edit Mode", "Düzenleme moduna geç / çık", "kalem", "Tab", "km_object_non_modal", "object.mode_set"],
  ["anahtarKareEkle", "Nesne", "Insert Keyframe", "Anahtar kare ekle", "yildiz", "I", "km_object_mode", "anim.keyframe_insert"],

  ["kareGeri", "Animasyon", "Previous Frame", "Bir kare geri", "geri", "Left", "km_frames", "screen.frame_offset", "delta\",\\s*-1", ["kare", "eksi"]],
  ["kareIleri", "Animasyon", "Next Frame", "Bir kare ileri", "oynat", "Right", "km_frames", "screen.frame_offset", "delta\",\\s*1\\b", ["kare", "arti"]],
  ["anahtarOnceki", "Animasyon", "Jump to Previous Keyframe", "Önceki anahtar kareye atla", "asagi", "Down", "km_frames", "screen.keyframe_jump", "next\",\\s*False", ["anahtarKare", "eksi"]],
  ["anahtarSonraki", "Animasyon", "Jump to Next Keyframe", "Sonraki anahtar kareye atla", "yukari", "Up", "km_frames", "screen.keyframe_jump", "next\",\\s*True|\"type\": 'UP_ARROW'", ["anahtarKare", "arti"]],
  ["basaAtla", "Animasyon", "Jump to Endpoint (Start)", "Başlangıca atla", "geri", "Shift+Left", "km_frames", "screen.frame_jump", "end\",\\s*False"],
  ["sonaAtla", "Animasyon", "Jump to Endpoint (End)", "Sona atla", "oynat", "Shift+Right", "km_frames", "screen.frame_jump", "end\",\\s*True"],
  ["oynat", "Animasyon", "Play Animation", "Oynat / durdur", "oynat", "Space", "km_frames", "screen.animation_play", "^(?![\s\S]*reverse)"],
  ["tersOynat", "Animasyon", "Play Animation (Reverse)", "Geriye oynat", "geri", "Shift+Ctrl+Space", "km_frames", "screen.animation_play", "reverse"],

  ["kamera", "Görünüm", "Camera View", "Kamera görünümü", "kamera", "Numpad 0", "km_view3d", "view3d.view_camera"],
  ["onGorunum", "Görünüm", "Front View", "Ön görünüm", "ekran", "Numpad 1", "km_view3d", "view3d.view_axis", "FRONT"],
  ["sagGorunum", "Görünüm", "Right View", "Sağ görünüm", "ekran", "Numpad 3", "km_view3d", "view3d.view_axis", "RIGHT"],
  ["ustGorunum", "Görünüm", "Top View", "Üst görünüm", "ekran", "Numpad 7", "km_view3d", "view3d.view_axis", "TOP"],
  ["perspektif", "Görünüm", "Perspective/Orthographic", "Perspektif / ortografik", "cerceve", "Numpad 5", "km_view3d", "view3d.view_persportho"],
  ["tumunuGoster", "Görünüm", "Frame All", "Hepsini ekrana sığdır", "tamekran", "Home", "km_view3d", "view3d.view_all", "^(?![\s\S]*center)"],
  ["secileniGoster", "Görünüm", "Frame Selected", "Seçileni ekrana sığdır", "secim", "Numpad .", "km_view3d", "view3d.view_selected", "^(?![\s\S]*ctrl)"],
  ["yerelGorunum", "Görünüm", "Local View", "Yerel görünüm (sadece seçili)", "goz", "/", "km_view3d", "view3d.localview", "\"SLASH\"|'SLASH'"],
  ["yakinlastir", "Görünüm", "Zoom In", "Yakınlaştır", "yakinlastir", "Ctrl+=", "km_view3d", "view3d.zoom", "'EQUAL'", ["yakinlastirma", "arti"]],
  ["uzaklastir", "Görünüm", "Zoom Out", "Uzaklaştır", "uzaklastir", "Ctrl+-", "km_view3d", "view3d.zoom", "'MINUS'", ["yakinlastirma", "eksi"]],
  ["telKafes", "Görünüm", "Toggle Wireframe", "Tel kafes görünüm", "izgara", "Shift+Z", "km_view3d", "view3d.toggle_shading", "shift"],
  ["xRay", "Görünüm", "Toggle X-Ray", "X-ışını (içini göster)", "goz", "Alt+Z", "km_view3d", "view3d.toggle_xray"],
  ["tamEkran", "Görünüm", "Toggle Maximize Area", "Bölgeyi ekranı kaplat", "tamekran", "Ctrl+Space", "km_screen", "screen.screen_full_area", "ctrl\": True}"],

  ["fircaKucult", "Boyama ve heykel", "Decrease Brush Size", "Fırçayı küçült", "fircaEksi", "[", "km_sculpt", "brush.scale_size", "LEFT_BRACKET", ["fircaBoyu", "eksi"]],
  ["fircaBuyut", "Boyama ve heykel", "Increase Brush Size", "Fırçayı büyüt", "fircaArti", "]", "km_sculpt", "brush.scale_size", "RIGHT_BRACKET", ["fircaBoyu", "arti"]],

  ["donguKes", "Düzenleme modu", "Loop Cut", "Döngü kes", "makas", "Ctrl+R", "km_edit_mesh", "mesh.loopcut_slide"],
  ["inset", "Düzenleme modu", "Inset Faces", "İçeri it (inset)", "kirp", "I", "km_edit_mesh", "mesh.inset"],
  ["pah", "Düzenleme modu", "Bevel", "Pah kır (bevel)", "kalem", "Ctrl+B", "km_edit_mesh", "mesh.bevel", "ctrl\": True}"],
  ["bicak", "Düzenleme modu", "Knife", "Bıçak", "makas", "K", "km_edit_mesh", "mesh.knife_tool", "^(?![\s\S]*shift)"],
  ["ayir", "Düzenleme modu", "Separate", "Ayır", "kirp", "P", "km_edit_mesh", "mesh.separate"],

  ["geriAl", "Dosya ve genel", "Undo", "Geri al", "geriAl", "Ctrl+Z", "km_screen", "ed.undo", "", ["gecmis", "eksi"]],
  ["yinele", "Dosya ve genel", "Redo", "Yinele", "ileriAl", "Shift+Ctrl+Z", "km_screen", "ed.redo", "", ["gecmis", "arti"]],
  ["sonIslemiTekrarla", "Dosya ve genel", "Repeat Last", "Son işlemi tekrarla", "tekrar", "Shift+R", "km_screen", "screen.repeat_last"],
  ["render", "Dosya ve genel", "Render Image", "Görüntü render al", "fotograf", "F12", "km_screen", "render.render", "^(?![\s\S]*animation)"],
  ["renderAnim", "Dosya ve genel", "Render Animation", "Animasyon render al", "kayit", "Ctrl+F12", "km_screen", "render.render", "animation"],
  ["ac", "Dosya ve genel", "Open", "Aç", "klasor", "Ctrl+O", "km_window", "wm.open_mainfile"],
  ["kaydet", "Dosya ve genel", "Save", "Kaydet", "kaydet", "Ctrl+S", "km_window", "wm.save_mainfile", "^(?![\s\S]*incremental)"],
  ["farkliKaydet", "Dosya ve genel", "Save As", "Farklı kaydet", "kaydet", "Shift+Ctrl+S", "km_window", "wm.save_as_mainfile", "^(?![\s\S]*copy)"],
];

const isler = L.map(([id, kat, adEn, ad, simge, tus, bolum, islem, ayirt, cift]) => ({
  id, kat, adEn, ad, simge, tus, tur: "komut", bolum, islem, ayirt: ayirt || "", cift: cift ? cift[0] : "", yon: cift ? cift[1] : "",
}));

// ---- Kurulumlar ----
// %ProgramFiles%\Blender Foundation\Blender <sürüm>\blender.exe; Steam: <kütüphane>\steamapps\common\Blender\blender.exe;
// kurulu programlar listesinde başka yere kurulmuş olan da eklenir. Her kurulumda "<sürüm>" (ör. 4.5) alt klasörü aranır.
function steamKutuphaneleri() {
  const kokler = [process.env["ProgramFiles(x86)"], process.env.ProgramFiles].filter(Boolean).map((k) => path.join(k, "Steam"));
  const l = new Set(kokler);
  for (const k of kokler) {
    let y = "";
    try { y = fs.readFileSync(path.join(k, "steamapps", "libraryfolders.vdf"), "utf8").slice(0, EN_COK_DOSYA); } catch { continue; }
    for (const m of y.matchAll(/"path"\s+"([^"]+)"/g)) l.add(m[1].replace(/\\\\/g, "\\"));
  }
  return [...l];
}

function kurulumlar(kuruluEslesen) {
  const aday = []; // { klasor, kaynak }
  for (const pf of [process.env.ProgramFiles, process.env.ProgramW6432].filter(Boolean)) {
    const kok = path.join(pf, "Blender Foundation");
    let ogeler = [];
    try { ogeler = fs.readdirSync(kok, { withFileTypes: true }); } catch { continue; }
    ogeler.filter((o) => o.isDirectory() && /^Blender\b/i.test(o.name)).forEach((o) => aday.push({ klasor: path.join(kok, o.name), kaynak: "" }));
  }
  steamKutuphaneleri().forEach((k) => aday.push({ klasor: path.join(k, "steamapps", "common", "Blender"), kaynak: " (Steam)" }));
  kuruluEslesen.forEach((k) => { if (k.yol && /\\blender\.exe$/i.test(k.yol)) aday.push({ klasor: path.dirname(k.yol), kaynak: "" }); });
  const goruldu = new Set(), l = [];
  for (const a of aday) {
    const anahtarYol = a.klasor.toLowerCase();
    const exeYol = path.join(a.klasor, "blender.exe");
    if (goruldu.has(anahtarYol) || !fs.existsSync(exeYol)) continue;
    goruldu.add(anahtarYol);
    let surumler = [];
    try { surumler = fs.readdirSync(a.klasor, { withFileTypes: true }).filter((o) => o.isDirectory() && /^\d+\.\d+$/.test(o.name)).map((o) => o.name); } catch { continue; }
    const surum = surumler.find((s) => fs.existsSync(path.join(a.klasor, s, ...HARITA_YOLU))) || surumler[0];
    if (!surum) continue;
    l.push({ anahtar: surum + (a.kaynak ? "steam" : ""), ad: "Blender " + surum + a.kaynak, exe: "blender.exe", exeYol, klasor: a.klasor, surumKlasoru: surum, surum });
  }
  // Aynı sürüm iki yerde kuruluysa kimlikler çakışmasın
  const sayac = new Map();
  l.forEach((k) => { const n = (sayac.get(k.anahtar) || 0) + 1; sayac.set(k.anahtar, n); if (n > 1) k.anahtar += "-" + n; });
  return l.sort((a, b) => b.surum.localeCompare(a.surum, "en", { numeric: true })); // yenisi önce
}

// ---- blender_default.py okuyucu ----
// Python koşullarından sadece varsayılan ayarlarda değeri bilinenler değerlendirilir; bilinmeyen koşullu blok (ve onun elif/else'i) atlanır.
function kosulDegeri(c) {
  c = c.trim().replace(/^\((.*)\)$/, "$1");
  if (c === "params.legacy") return false;
  if (c === "not params.legacy") return true;
  let m = /^params\.spacebar_action\s*==\s*'(\w+)'$/.exec(c);
  if (m) return m[1] === "PLAY";
  if (/^params\.spacebar_action\s+in\s+\{/.test(c)) return /'PLAY'/.test(c);
  if (/^not\s+params\.use_\w+$/.test(c)) return true;
  if (/^params\.use_\w+$/.test(c)) return false;
  return null;
}

// Her "def" için, geçerli sayılan satırların metni
function bolumleriAyir(yazi) {
  const bolumler = new Map();
  let ad = "", satirlar = [], pila = [];
  const zincir = new Map(); // girinti → { alindi, bilinmiyor }
  const bitir = () => { if (ad) bolumler.set(ad, satirlar.join("\n")); };
  for (const s of yazi.split(/\r?\n/)) {
    const d = /^def\s+(\w+)\(/.exec(s);
    if (d) { bitir(); ad = d[1]; satirlar = []; pila = []; zincir.clear(); continue; }
    if (!ad || !s.trim() || /^\s*#/.test(s)) continue;
    const n = /^\s*/.exec(s)[0].length;
    while (pila.length && pila[pila.length - 1].girinti >= n) pila.pop();
    const ust = pila.length ? pila[pila.length - 1].aktif : true;
    const b = /^\s*(if|elif|else)\b(.*):\s*$/.exec(s);
    if (b) {
      let z = zincir.get(n);
      if (b[1] === "if" || !z) { z = { alindi: false, bilinmiyor: false }; zincir.set(n, z); }
      let aktif = false;
      if (b[1] === "else") aktif = ust && !z.alindi && !z.bilinmiyor;
      else {
        const v = kosulDegeri(b[2]);
        if (v === null) z.bilinmiyor = true;
        else { aktif = ust && v && !z.alindi && !z.bilinmiyor; if (v) z.alindi = true; }
      }
      pila.push({ girinti: n, aktif });
      continue;
    }
    if (ust) satirlar.push(s);
  }
  bitir();
  return bolumler;
}

const OLAY = /\(\s*"([\w.]+)"\s*,\s*\{([^{}]*)\}|op_menu\(\s*"(\w+)"\s*,\s*\{([^{}]*)\}/g;
function ogeleriOku(govde) {
  const ogeler = [], eslesmeler = [...govde.matchAll(OLAY)];
  eslesmeler.forEach((m, i) => {
    const olay = m[2] != null ? m[2] : m[4];
    const al = (ad) => { const x = new RegExp("\"" + ad + "\"\\s*:\\s*('[^']*'|True|False)").exec(olay); return x ? x[1].replace(/'/g, "") : ""; };
    const son = i + 1 < eslesmeler.length ? eslesmeler[i + 1].index : govde.length;
    ogeler.push({ islem: m[1] || "menu:" + m[3], tip: al("type"), deger: al("value"), ctrl: al("ctrl") === "True", shift: al("shift") === "True",
      alt: al("alt") === "True", diger: /"(oskey|any|key_modifier)"\s*:\s*(?!False)/.test(olay),
      metin: olay + " " + govde.slice(m.index + m[0].length, Math.min(son, m.index + m[0].length + 300)) });
  });
  return ogeler;
}

// Blender tuş adı → tuş yazısı (ABD düzeni); çevrilemezse "" (fare, tekerlek, Numpad işaretleri, …)
const OZEL = { ACCENT_GRAVE: "`", MINUS: "-", EQUAL: "=", LEFT_BRACKET: "[", RIGHT_BRACKET: "]", SEMI_COLON: ";", QUOTE: "'", COMMA: ",", PERIOD: ".",
  SLASH: "/", BACK_SLASH: "\\", SPACE: "Space", TAB: "Tab", RET: "Enter", ESC: "Esc", BACK_SPACE: "Backspace", DEL: "Delete", INSERT: "Insert",
  HOME: "Home", END: "End", PAGE_UP: "PageUp", PAGE_DOWN: "PageDown", LEFT_ARROW: "Left", RIGHT_ARROW: "Right", UP_ARROW: "Up", DOWN_ARROW: "Down" };
const RAKAM = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];
function tusYazisi(o) {
  if (o.deger !== "PRESS" || o.diger) return "";
  let t = "";
  if (/^[A-Z]$/.test(o.tip)) t = o.tip;
  else if (RAKAM.includes(o.tip)) t = String(RAKAM.indexOf(o.tip));
  else if (/^NUMPAD_\d$/.test(o.tip)) t = "Numpad " + o.tip.slice(-1);
  else if (/^F([1-9]|1[0-2])$/.test(o.tip)) t = o.tip;
  else t = OZEL[o.tip] || "";
  if (!t) return "";
  return [o.shift && "Shift", o.ctrl && "Ctrl", o.alt && "Alt"].filter(Boolean).concat(t).join("+");
}

function dosyaOku(yol) {
  try {
    const st = fs.statSync(yol);
    if (!st.isFile() || st.size > 4 * EN_COK_DOSYA) return null;
    return fs.readFileSync(yol, "utf8");
  } catch { return null; }
}

// Map(iş kimliği → ["Ctrl+Z"]); boş dizi = dosyada var ama klavye tuşu yok; haritada olmayan iş = dosyada bulunamadı (standart tuş kalır)
function varsayilanOku(k) {
  const yazi = dosyaOku(path.join(k.klasor, k.surumKlasoru, ...HARITA_YOLU));
  if (!yazi || !/def km_window\(/.test(yazi)) return null;
  const bolumler = bolumleriAyir(yazi), ogeler = new Map(), m = new Map();
  for (const is of isler) {
    if (!bolumler.has(is.bolum)) continue;
    if (!ogeler.has(is.bolum)) ogeler.set(is.bolum, ogeleriOku(bolumler.get(is.bolum)));
    let ayirt = null;
    try { ayirt = is.ayirt ? new RegExp(is.ayirt) : null; } catch { ayirt = null; }
    const adaylar = ogeler.get(is.bolum).filter((o) => o.islem === is.islem && (!ayirt || ayirt.test(o.metin)));
    if (!adaylar.length) continue;
    const t = adaylar.map(tusYazisi).find(Boolean);
    m.set(is.id, t ? [t] : []);
  }
  return m.size ? m : null;
}

function oku(k) {
  const sonuc = { varsayilan: varsayilanOku(k), kullanici: null, kullaniciDurum: "yok" };
  // Kullanıcının tuş değişiklikleri userpref.blend içinde ikili olarak durur; okunmaz
  for (const klasor of [path.join(k.klasor, k.surumKlasoru, "config"), process.env.APPDATA && path.join(process.env.APPDATA, "Blender Foundation", "Blender", k.surumKlasoru, "config")]) {
    try { if (klasor && fs.statSync(path.join(klasor, "userpref.blend")).isFile()) { sonuc.kullaniciDurum = "okunamadi"; break; } } catch { /* dosya yok */ }
  }
  return sonuc;
}

export default {
  id: "blender",
  ad: "Blender",
  kisaAd: "Blender",
  exe: ["blender.exe"],
  duzen: "abd", // dosyadaki tuşlar fiziksel (ABD) yerdir
  hazirlanan: "Blender 4.5",
  kaynak: "Blender'ın kurulumla gelen varsayılan tuş dosyası (blender_default.py); okunamazsa Blender 4.5 kılavuzundaki standart tuşlar (ABD klavyesi)", // dil-tr
  kategoriler: ["Dönüştürme", "Nesne", "Düzenleme modu", "Görünüm", "Animasyon", "Boyama ve heykel", "Dosya ve genel"],
  isler,
  ciftler: { fircaBoyu: "Fırça boyu", kare: "Kare ileri / geri", anahtarKare: "Anahtar kare ileri / geri", yakinlastirma: "Yakınlaştırma", gecmis: "Geri al / yinele" },
  eslesme: (is) => is.id,
  kurulumlar,
  oku,
};
