// Genel kısayol tarama (O14): HERHANGİ bir kurulu program ya da oyun için kısayolları kendiliğinden arar. Marka/sürüm listesi yok.
// Altyapı: sunucu/kisayollar.js (tuş yazısı → fiziksel tuş, liste, telefona gitmeme kuralı).
//
//   1. Klasörler: programın kurulu olduğu klasör (bin/x64 gibi alt klasördeyse bir-iki üstü) + kullanıcının ayar klasörleri
//      (AppData Roaming/Local/LocalLow, Belgeler, Belgeler\My Games, Saved Games) içinde ADI programa benzeyen klasörler.
//      Ad benzerliği exe adından ve program adından çıkarılır ("Adobe Photoshop 2027" → Adobe\Adobe Photoshop 2027 de bulunur).
//   2. Dosyalar: adı kısayol/tuş/giriş dosyasına benzeyen (shortcut, hotkey, keybind, keymap, keyboard, input, bindings…) ve okunur
//      yazı biçiminde olanlar (json, xml, ini, cfg, txt, kys, yaml, vdf, lua…). Salt okuma; bağlantı (symlink) ve ağ yolu izlenmez;
//      gezme, dosya sayısı ve boyutu sınırlı.
//   3. Okuyucu genel kurallarla "iş adı + tuş" çiftlerini bulur: JSON'da {command/action/name + key/shortcut/accelerator},
//      XML'de aynı adlı öznitelikler, ayar dosyalarında "Kaydet=Ctrl+S", oyunlarda 'bind "w" "+forward"', Unreal motorlu oyunlarda
//      ActionMappings. Tuş gibi görünmeyen değer alınmaz (sayı, yol, adres). Bulunamazsa liste boş döner; o zaman sadece ortak kısayollar.
// Kullanıcı ya da telefon yol veremez: klasörler sadece sunucunun kurulu programlar listesindeki yoldan çıkarılır.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const UZANTI = /\.(xml|json|jsonc|ini|cfg|conf|config|txt|kys|yaml|yml|vdf|lua|keymap|kbd|keys|toml|bindings|settings)$/i;
const DOSYA_ADI = /short ?cuts?|hot ?keys?|key ?binds?|key ?bindings?|key ?maps?|keyboard|bindings?|accel|input|controls?|\.kys$|kbsc|kisayol/i;
const ATLA_KLASOR = /^(node_modules|cache|caches|code cache|gpucache|dawncache|grshadercache|shadercache|logs?|temp|tmp|crash ?reports?|crashpad|crashdumps|dumps?|webcache|blob_storage|indexeddb|local storage|session storage|service worker|backups?|\.git|__pycache__|locales?|fonts?|textures?|movies|videos|audio|sounds?|paks?|content)$/i;
const GENEL_KELIME = new Set(["microsoft", "adobe", "corporation", "windows", "program", "programs", "files", "application", "software",
  "studio", "games", "game", "launcher", "client", "edition", "version", "beta", "preview", "insider", "setup", "tools", "desktop", "online"]);
const EN_COK_GEZ = 8000, EN_COK_ADAY = 24, EN_COK_BOYUT = 2 * 1024 * 1024, EN_COK_TOPLAM = 16 * 1024 * 1024, EN_COK_IS = 400;

// ---- Ad benzerliği ----
const norm = (s) => String(s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
function kelimeler(p) {
  const l = new Set();
  const e = norm(String(p.exe || "").replace(/\.exe$/i, "").replace(/[-_ ]?(x64|x86|win64|win32|64|32|dx11|dx12|vulkan|shipping)$/i, ""));
  if (e.length >= 3 && !GENEL_KELIME.has(e) && !/^(app|main|run|start|play|bin)$/.test(e)) l.add(e);
  const ad = norm(p.ad);
  if (ad.length >= 3 && ad.length <= 40) l.add(ad);
  for (const w of String(p.ad || "").split(/[^\p{L}\p{N}]+/u)) { const n = norm(w); if (n.length >= 4 && !GENEL_KELIME.has(n) && !/^\d+$/.test(n)) l.add(n); }
  return [...l];
}
// "guclu": klasör bu programın (adı kelimeyi içeriyor); "zayif": üst şirket klasörü olabilir (Adobe → Adobe Photoshop 2027)
function benzerlik(klasorAdi, kl) {
  const n = norm(klasorAdi);
  if (n.length < 3) return "";
  if (kl.some((k) => n === k || (k.length >= 4 && n.includes(k)) || (k.length === 3 && n.startsWith(k)))) return "guclu"; // obs → obs-studio
  if (n.length >= 4 && kl.some((k) => k.startsWith(n))) return "zayif";
  return "";
}

// ---- Aranacak klasörler ----
const KORUNAN = /^[a-z]:\\(program files( \(x86\))?|windows|users|programdata)?\\?$|^[a-z]:\\windows\\|\\steamapps\\common\\?$|\\windowsapps\\/i;
const GENEL_ALT = /^(bin|bin\d+|x64.*|x86.*|win_?(32|64|x64|x86).*|binaries|program|app|application|release|game)$/i;
function kurulumKlasoru(yol) {
  if (!/^[A-Za-z]:\\/.test(yol)) return "";
  let k = path.dirname(yol);
  for (let i = 0; i < 3 && GENEL_ALT.test(path.basename(k)); i++) k = path.dirname(k);
  // Unreal motorlu oyunlar: <Oyun>\<Oyun>\Binaries\Win64\x.exe → en üstteki oyun klasörü
  if (/\\binaries\\win(64|32)\\[^\\]+$/i.test(yol)) k = path.dirname(path.dirname(path.dirname(path.dirname(yol))));
  return KORUNAN.test(k + "\\") || k.split("\\").length < 3 ? "" : k;
}
function kullaniciKokleri() {
  const ev = os.homedir(), l = [];
  if (process.env.APPDATA) l.push(process.env.APPDATA);
  if (process.env.LOCALAPPDATA) { l.push(process.env.LOCALAPPDATA); l.push(path.join(path.dirname(process.env.LOCALAPPDATA), "LocalLow")); }
  l.push(path.join(ev, "Documents"), path.join(ev, "Documents", "My Games"), path.join(ev, "Saved Games"));
  return l;
}
function aramaKlasorleri(p) {
  const kl = kelimeler(p), sonuc = [];
  const kur = kurulumKlasoru(String(p.exeYol || p.yol || ""));
  for (const kok of kullaniciKokleri()) {
    let ogeler = [];
    try { ogeler = fs.readdirSync(kok, { withFileTypes: true }); } catch { continue; }
    for (const o of ogeler) {
      if (!o.isDirectory() || o.isSymbolicLink()) continue;
      const b = benzerlik(o.name, kl), y = path.join(kok, o.name);
      if (b === "guclu") sonuc.push(y);
      else if (b === "zayif") {
        let alt = [];
        try { alt = fs.readdirSync(y, { withFileTypes: true }); } catch { continue; }
        for (const a of alt) if (a.isDirectory() && !a.isSymbolicLink() && benzerlik(a.name, kl) === "guclu") sonuc.push(path.join(y, a.name));
      }
      if (sonuc.length >= 12) break;
    }
  }
  if (kur) sonuc.push(kur); // kullanıcının ayarı (değiştirdikleri) önce, kurulumla gelen sonra
  return [...new Set(sonuc)].filter((k) => !k.startsWith("\\\\"));
}
function adaylar(klasorler) {
  const l = [];
  let gezilen = 0;
  const gez = (k, derin) => {
    let ogeler = [];
    try { ogeler = fs.readdirSync(k, { withFileTypes: true }); } catch { return; }
    for (const o of ogeler) {
      if (++gezilen > EN_COK_GEZ || l.length >= 80) return;
      if (o.isSymbolicLink()) continue;
      const y = path.join(k, o.name);
      if (o.isDirectory()) { if (derin < 5 && !ATLA_KLASOR.test(o.name)) gez(y, derin + 1); continue; }
      if (o.isFile() && UZANTI.test(o.name) && DOSYA_ADI.test(o.name)) l.push(y);
    }
  };
  klasorler.forEach((k) => gez(k, 0));
  return l;
}

// ---- Tuş yazısı: farklı yazılışları "Ctrl+Shift+S" biçimine getirir. sade: değiştiricisiz harf/rakam da kabul (oyun bind'leri) ----
const DEG = { ctrl: "Ctrl", control: "Ctrl", ctl: "Ctrl", strg: "Ctrl", lctrl: "Ctrl", rctrl: "Ctrl", leftcontrol: "Ctrl", rightcontrol: "Ctrl",
  leftctrl: "Ctrl", rightctrl: "Ctrl", shift: "Shift", shft: "Shift", lshift: "Shift", rshift: "Shift", leftshift: "Shift", rightshift: "Shift",
  alt: "Alt", lalt: "Alt", ralt: "Alt", leftalt: "Alt", rightalt: "Alt", option: "Alt", opt: "Alt", menu: "Alt" };
const RED = /^(cmd|command|meta|win|windows|super|lwin|rwin|os|mouse.*|lmb|rmb|mmb|wheel.*|mwheel.*|scroll.*|button\d*|joy.*|pad.*|gamepad.*|xbox.*|ps[0-9a-z]*button|trigger.*|thumb.*|none|null|unbound|undefined|disabled)$/;
const TUS = { space: "Space", spacebar: "Space", enter: "Enter", return: "Enter", esc: "Esc", escape: "Esc", tab: "Tab", backspace: "Backspace",
  back: "Backspace", del: "Delete", delete: "Delete", ins: "Insert", insert: "Insert", home: "Home", end: "End", pageup: "PgUp", pgup: "PgUp",
  prior: "PgUp", pagedown: "PgDn", pgdn: "PgDn", next: "PgDn", up: "Up", uparrow: "Up", arrowup: "Up", down: "Down", downarrow: "Down",
  arrowdown: "Down", left: "Left", leftarrow: "Left", arrowleft: "Left", right: "Right", rightarrow: "Right", arrowright: "Right",
  plus: "+", add: "+", equal: "=", equals: "=", minus: "-", subtract: "-", dash: "-", hyphen: "-", comma: ",", period: ".", dot: ".",
  slash: "/", divide: "/", backslash: "\\", bracketleft: "[", lbracket: "[", leftbracket: "[", openbracket: "[", bracketright: "]",
  rbracket: "]", rightbracket: "]", closebracket: "]", semicolon: ";", quote: "'", apostrophe: "'", grave: "`", backquote: "`", tilde: "`",
  backtick: "`" };
function tusAdi(t) {
  t = t.replace(/^(vk|dik|sdlk|kc|ik|key|keycode)_?(?=.)/, "") || t;
  if (/^f([1-9]|1\d|2[0-4])$/.test(t)) return t.toUpperCase();
  if (TUS[t]) return TUS[t];
  let m = /^(?:num(?:pad)?|kp)_?(\d)$/.exec(t); if (m) return "Num" + m[1];
  m = /^(?:digit|d|n)(\d)$/.exec(t); if (m) return m[1];
  if (t.length === 1 && /[\p{L}\p{N}\[\]\\;',./`=\-+*]/u.test(t)) return t;
  return "";
}
export function komboCoz(yazi, sade) {
  let s = String(yazi == null ? "" : yazi).trim().replace(/^["']|["']$/g, "");
  if (!s || s.length > 40 || /[\\/:]{2}|^[a-z]:\\/i.test(s)) return "";
  s = s.replace(/<(\w+)>/g, "$1+").toLocaleLowerCase("en");
  let son = "";
  const sonIsaret = /[+\- ]([+\-])$/.exec(s); // "Ctrl++", "Ctrl+-"
  if (sonIsaret && s.length > 2) { son = sonIsaret[1]; s = s.slice(0, -2); }
  const parcalar = s.split(/\s*\+\s*|\s*-\s*|\s+/).filter(Boolean);
  if (son) parcalar.push(son);
  if (!parcalar.length || parcalar.length > 5) return "";
  const degler = new Set();
  for (let i = 0; i < parcalar.length - 1; i++) {
    const d = DEG[parcalar[i]];
    if (!d) return "";
    degler.add(d);
  }
  const ham = parcalar[parcalar.length - 1];
  if (RED.test(ham) || DEG[ham]) return "";
  const tus = tusAdi(ham);
  if (!tus) return "";
  // Değiştiricisiz tek tuş ("a", "1", "left", "end") sıradan ayar değeri de olabilir: sadece tuş olduğu belli yerlerde (sade) alınır;
  // başka yerde yalnız F1–F24 ve sayı tuş takımı
  if (!degler.size && !sade && !/^(F\d|Num\d)/.test(tus)) return "";
  return ["Ctrl", "Shift", "Alt"].filter((d) => degler.has(d)).concat([tus]).join("+");
}

// ---- İş adı: "workbench.action.files.save" → "Save", "wm_save_mainfile" → "Save mainfile", "+forward" → "Forward" ----
export function adGuzellestir(s) {
  s = String(s == null ? "" : s).trim();
  if (!s || s.length > 120 || /^[a-z]:\\|^\/|https?:|\\\\|\.(exe|dll|png|jpg|wav|ogg)$/i.test(s)) return "";
  const parca = s.split(/[.:/|>]+/).filter(Boolean);
  if (parca.length > 1) s = parca[parca.length - 1].length >= 3 ? parca[parca.length - 1] : parca.slice(-2).join(" ");
  s = s.replace(/[\[\](){}<>"]+/g, " ").replace(/^[\s+\-!@#]+/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!/\p{L}{2}/u.test(s)) return "";
  s = s.slice(0, 40);
  // Türkçe harf varsa Türkçe kuralıyla büyüt ("ileri" → "İleri"), yoksa İngilizce ("input" → "Input")
  return s.charAt(0).toLocaleUpperCase(/[çğışöüÇĞİŞÖÜ]/.test(s) ? "tr" : "en") + s.slice(1);
}

// ---- Okuyucular: her biri ekle(ad, tusYazisi, kat, sade) çağırır ----
const TUS_ALAN = /^(key|keys|shortcut|shortcuts|accelerator|accel|hotkey|hotkeys|binding|keybinding|keystroke|combo|keycombo|sequence|shortcutkey|keyboardshortcut)$/i;
const AD_ALAN = /^(command|action|actionname|name|id|label|title|description|cmd|function|commandname|displayname)$/i;
function jsonOku(metin, kat, ekle) {
  let j;
  try { j = JSON.parse(metin.replace(/^﻿/, "").replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1")); } catch { return false; }
  let sayi = 0;
  const gez = (d, ust, derin) => {
    if (d == null || typeof d !== "object" || derin > 12 || ++sayi > 20000) return;
    if (Array.isArray(d)) { d.forEach((x) => gez(x, ust, derin + 1)); return; }
    const anahtarlar = Object.keys(d);
    const ta = anahtarlar.find((a) => TUS_ALAN.test(a)), aa = anahtarlar.find((a) => AD_ALAN.test(a) && typeof d[a] === "string");
    if (ta && aa) {
      const v = d[ta];
      (Array.isArray(v) ? v : [v]).filter((x) => typeof x === "string").slice(0, 3).forEach((x) => ekle(d[aa], x, ust || kat, true));
    }
    for (const a of anahtarlar) {
      const v = d[a];
      if (a === ta) continue;
      if (typeof v === "string") {
        if (komboCoz(v, false)) ekle(a, v, ust || kat, false);
        else if (komboCoz(a, false) && /\p{L}{2}/u.test(v)) ekle(v, a, ust || kat, false);
      } else if (v && typeof v === "object") gez(v, Array.isArray(d) ? ust : a, derin + 1);
    }
  };
  gez(j, "", 0);
  return true;
}
// Windows sanal tuş kodu (Notepad++ gibi klasik programlar: Key="83" Ctrl="yes") → tuş adı
function vkAdi(n) {
  n = Number(n);
  if (n >= 65 && n <= 90) return String.fromCharCode(n);
  if (n >= 48 && n <= 57) return String(n - 48);
  if (n >= 112 && n <= 135) return "F" + (n - 111);
  if (n >= 96 && n <= 105) return "Num" + (n - 96);
  return { 8: "Backspace", 9: "Tab", 13: "Enter", 27: "Esc", 32: "Space", 33: "PgUp", 34: "PgDn", 35: "End", 36: "Home", 37: "Left", 38: "Up",
    39: "Right", 40: "Down", 45: "Insert", 46: "Delete", 107: "Num+", 109: "Num-", 186: ";", 187: "=", 188: ",", 189: "-", 190: ".", 191: "/",
    192: "`", 219: "[", 220: "\\", 221: "]", 222: "'" }[n] || "";
}
const evet = (v) => /^(yes|true|1|on)$/i.test(String(v || ""));
const XML_VARLIK = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
const xmlCoz = (s) => s.replace(/&(amp|lt|gt|quot|apos);/g, (_, a) => XML_VARLIK[a]);
function xmlOku(metin, kat, ekle) {
  const re = /<([A-Za-z_][\w:.-]*)\b([^<>]*?)(\/?)>([^<]{0,60})/g;
  let m, n = 0;
  while ((m = re.exec(metin)) && ++n < 40000) {
    const oz = {};
    for (const a of m[2].matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)) oz[a[1]] = xmlCoz(a[2]);
    const anahtarlar = Object.keys(oz);
    const ta = anahtarlar.find((a) => TUS_ALAN.test(a)), aa = anahtarlar.find((a) => AD_ALAN.test(a));
    const ic = xmlCoz(m[4]).trim();
    const vk = ta && /^\d{1,3}$/.test(oz[ta]) ? vkAdi(oz[ta]) : null;
    if (vk !== null) {
      if (!vk || !aa) continue;
      const d = ["Ctrl", "Shift", "Alt"].filter((x) => evet(oz[x] || oz[x.toLowerCase()]));
      ekle(oz[aa], d.concat([vk]).join("+"), kat, true);
    } else if (ta && aa) ekle(oz[aa], oz[ta], kat, true);
    else if (aa && ic && TUS_ALAN.test(m[1])) ekle(oz[aa], ic, kat, true);
    else if (ta && TUS_ALAN.test(ta)) ekle(m[1], oz[ta], kat, true);
    else if (ic && !m[3] && komboCoz(ic, false)) ekle(aa ? oz[aa] : m[1], ic, kat, false);
  }
}
function satirOku(metin, kat, ekle, tusDosyasi) {
  let bolum = "";
  const satirlar = metin.split(/\r?\n/, 40000);
  for (let s of satirlar) {
    s = s.trim();
    if (!s || /^(#|;|\/\/|--)/.test(s)) continue;
    let m = /^\[(.{1,60})\]$/.exec(s);
    if (m) { bolum = adGuzellestir(m[1]) || ""; continue; }
    // Oyun yapılandırması: bind "w" "+forward" / bind w +forward
    m = /^bind\s+"?([^"\s]+)"?\s+"?([^"]+?)"?\s*$/i.exec(s);
    if (m) { ekle(m[2], m[1], bolum || kat, true); continue; }
    // Unreal motoru: ActionMappings=(ActionName="Jump",bShift=False,bCtrl=True,bAlt=False,bCmd=False,Key=SpaceBar)
    m = /ActionName="([^"]+)".*?\bKey=(\w+)/i.exec(s);
    if (m) {
      const d = ["Ctrl", "Shift", "Alt"].filter((x) => new RegExp("\\bb" + x + "=True", "i").test(s));
      if (!/\bbCmd=True/i.test(s)) ekle(m[1], d.concat([m[2]]).join("+"), bolum || kat, true);
      continue;
    }
    // IK_W=(Action=MoveForward,State=…) biçimi (bazı oyun motorları)
    m = /^(IK_\w+)=\(Action=([\w ]+)/i.exec(s);
    if (m) { ekle(m[2], m[1], bolum || kat, true); continue; }
    // ad = tuş, ad: tuş, "ad" "tuş" (ya da tersi: tuş = ad)
    m = /^"?([^"=:]{1,80}?)"?\s*(?:[=:]|\s(?="))\s*"?([^"]{1,60}?)"?\s*[,;]?$/.exec(s);
    if (m) {
      const [, a, v] = m;
      if (komboCoz(v, false)) ekle(a, v, bolum || kat, false);
      else if (tusDosyasi && /key|bind|shortcut|hotkey/i.test(a) && komboCoz(v, true)) ekle(a.replace(/key|bind(ing)?|shortcut|hotkey/ig, " "), v, bolum || kat, true);
      else if (komboCoz(a, false) && /\p{L}{2}/u.test(v) && !komboCoz(v, true)) ekle(v, a, bolum || kat, false);
    }
  }
}

// Programın kendi dosyalarından bulunanlar: [{ ad, tus, kat }] (tus: "Ctrl+Shift+S" biçiminde; bu bilgisayarın klavye düzenine göre)
// p: { ad, exe, exeYol }
export function kisayolAra(p) {
  const sonuc = [], goruldu = new Set();
  let toplam = 0;
  const dosyalar = adaylar(aramaKlasorleri(p));
  for (const d of dosyalar.slice(0, EN_COK_ADAY)) {
    if (sonuc.length >= EN_COK_IS || toplam > EN_COK_TOPLAM) break;
    let metin = "";
    try {
      const b = fs.statSync(d).size;
      if (!b || b > EN_COK_BOYUT) continue;
      toplam += b;
      const ham = fs.readFileSync(d);
      metin = ham[0] === 0xFF && ham[1] === 0xFE ? ham.toString("utf16le") : ham.toString("utf8");
    } catch { continue; }
    if (/\u0000/.test(metin.slice(0, 2000))) continue; // yazı değil
    const kat = adGuzellestir(path.basename(d).replace(UZANTI, "")) || "Programdan";
    const ekle = (ad, tus, k, sade) => {
      if (sonuc.length >= EN_COK_IS) return;
      const t = komboCoz(tus, sade), a = adGuzellestir(ad);
      if (!t || !a) return;
      const anahtar = a.toLowerCase() + "|" + t;
      if (goruldu.has(anahtar)) return;
      goruldu.add(anahtar);
      sonuc.push({ ad: a, tus: t, kat: String(k || kat).slice(0, 40) });
    };
    const tusDosyasi = /bind|key|input|control|shortcut|hotkey/i.test(path.basename(d));
    if (/\.jsonc?$/i.test(d) || /^\s*[{[]/.test(metin)) { if (jsonOku(metin, kat, ekle)) continue; }
    if (/\.xml$/i.test(d) || /^\s*<[?!A-Za-z]/.test(metin)) { xmlOku(metin, kat, ekle); continue; }
    satirOku(metin, kat, ekle, tusDosyasi);
  }
  return sonuc;
}

// ---- Ortak kısayollar: programın kendi kaydı yoksa ya da eksikse. duzen: "abd" (harf tuşları) / "yerel" (işaretler: + -) ----
export const ORTAK = [
  ["Düzen", "Kopyala", "Ctrl+C", "kopyala"], ["Düzen", "Yapıştır", "Ctrl+V", "yapistir"], ["Düzen", "Kes", "Ctrl+X", "makas"],
  ["Düzen", "Geri al", "Ctrl+Z", "geri"], ["Düzen", "Yinele", "Ctrl+Y", "tekrar"], ["Düzen", "Tümünü seç", "Ctrl+A", "secim"],
  ["Düzen", "Bul", "Ctrl+F", "filtre"], ["Düzen", "Sil", "Delete", "cop"], ["Düzen", "Yeniden adlandır", "F2", "yazi"],
  ["Dosya", "Yeni", "Ctrl+N", "arti"], ["Dosya", "Aç", "Ctrl+O", "klasor"], ["Dosya", "Kaydet", "Ctrl+S", "kaydet"],
  ["Dosya", "Farklı kaydet", "Ctrl+Shift+S", "kaydet"], ["Dosya", "Yazdır", "Ctrl+P", "sayfa"],
  ["Görünüm", "Yakınlaştır", "Ctrl++", "yakinlastir", "yerel"], ["Görünüm", "Uzaklaştır", "Ctrl+-", "uzaklastir", "yerel"],
  ["Görünüm", "Gerçek boyut", "Ctrl+0", "cerceve"], ["Görünüm", "Tam ekran", "F11", "tamekran"], ["Görünüm", "Yenile", "F5", "tekrar"],
  ["Görünüm", "Yardım", "F1", "rehber"],
  ["Pencere ve sekme", "Yeni sekme", "Ctrl+T", "arti"], ["Pencere ve sekme", "Sekmeyi kapat", "Ctrl+W", "kapat"],
  ["Pencere ve sekme", "Sonraki sekme", "Ctrl+Tab", "gecis"], ["Pencere ve sekme", "Önceki sekme", "Ctrl+Shift+Tab", "gecis"],
  ["Pencere ve sekme", "Pencereyi kapat", "Alt+F4", "kapat"], ["Pencere ve sekme", "Vazgeç", "Esc", "kapat"],
].map(([kat, ad, tus, simge, duzen]) => ({ kat, ad, tus, simge, duzen: duzen || "abd" }));

// İşin adından bizim simge setimizden uygun simge (Türkçe ya da İngilizce ad); bulunamazsa "" (düğmede program ikonu kullanılır)
const SIMGE_TAHMIN = [
  [/copy|kopyala/i, "kopyala"], [/paste|yap[ıi]şt[ıi]r/i, "yapistir"], [/\bcut\b|\bkes\b/i, "makas"], [/undo|geri al/i, "geri"],
  [/redo|yinele|repeat|tekrarla/i, "tekrar"], [/save|kaydet/i, "kaydet"], [/\bopen\b|\baç\b/i, "klasor"], [/\bnew\b|\byeni\b/i, "arti"],
  [/zoom ?in|yak[ıi]nla[şs]t[ıi]r/i, "yakinlastir"], [/zoom ?out|uzakla[şs]t[ıi]r/i, "uzaklastir"], [/full ?screen|tam ekran/i, "tamekran"],
  [/close|kapat|quit|exit|[çc][ıi]k[ıi][şs]/i, "kapat"], [/delete|remove|\bsil\b/i, "cop"], [/select all|t[üu]m[üu]n[üu] se[çc]/i, "secim"],
  [/crop|k[ıi]rp/i, "kirp"], [/brush|f[ıi]r[çc]a/i, "firca"], [/eraser|silgi/i, "silgi"], [/\btext\b|yaz[ıi]/i, "yazi"],
  [/play|oynat|pause|duraklat/i, "oynat"], [/record|kay[ıi]t/i, "kayit"], [/mute|sessiz/i, "sessiz"], [/screenshot|capture|ekran g[öo]r[üu]nt[üu]s[üu]/i, "fotograf"],
  [/camera|kamera/i, "kamera"], [/\bmove\b|ta[şs][ıi]/i, "tasi"], [/rotate|d[öo]nd[üu]r/i, "dondur"], [/find|search|\bbul\b|\bara\b/i, "filtre"],
  [/settings|preferences|options|ayarlar?/i, "ayar"], [/help|yard[ıi]m/i, "rehber"], [/lock|kilit/i, "kilit"], [/hide|show|visib|g[öo]ster|gizle/i, "goz"],
  [/layer|katman/i, "katman"], [/mask|maske/i, "maske"], [/fill|bucket|kova|doldur/i, "kova"], [/gradient|e[ğg]im/i, "egim"],
  [/ruler|cetvel/i, "cetvel"], [/guide|k[ıi]lavuz/i, "kilavuz"], [/clone|stamp|damga/i, "damga"], [/eyedropper|damlal[ıi]k/i, "damlalik"],
  [/lasso|kement/i, "kement"], [/magic wand|de[ğg]nek/i, "degnek"], [/shape|[şs]ekil/i, "sekil"], [/flip|ters [çc]evir/i, "ters"],
  [/merge|birle[şs]tir/i, "birlestir"], [/levels|seviye/i, "seviye"], [/curves|e[ğg]ri/i, "egri"], [/transform|d[öo]n[üu][şs]t[üu]r/i, "donustur"],
  [/forward|ileri|jump|z[ıi]pla|\bup\b|yukar[ıi]/i, "yukari"], [/back(ward)?\b|geri git|\bdown\b|a[şs]a[ğg][ıi]/i, "asagi"],
  [/volume up|ses a[çc]/i, "ses"], [/microphone|mikrofon/i, "mikrofon"], [/\bmap\b|harita/i, "sayfa"], [/inventory|envanter/i, "kartlar"],
];
export function simgeTahmin(ad) {
  const s = String(ad || "");
  for (const [re, simge] of SIMGE_TAHMIN) if (re.test(s)) return simge;
  return "";
}
