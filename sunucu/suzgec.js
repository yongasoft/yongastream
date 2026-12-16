// yongastream · sunucu/suzgec.js · Ortak süzgeç: bilgisayar dışına çıkabilecek her yazı (sorun raporu, ileride başka raporlar) buradan geçer.
// Gizlenenler: şifre/anahtar/belirteç/sertifika (anahtar=değer, PEM, adresteki kullanıcı:şifre ve sorgu değerleri, uzun anahtar
// dizileri, gömülü resim/ses), e-posta, Windows kullanıcı klasöründeki ad (C:\Users\<ad> → C:\Users\…), ağ paylaşımı yolları,
// IP adresleri (IPv4 ve IPv6), bilgisayarın adı ve Windows kullanıcı adı. Çağıran ayrıca kendi bildiği adları verebilir
// (ör. eşleşmiş cihaz adları → "Cihaz 1"). Pencere başlıkları ve kişisel içerik (liste maddeleri, bant yazıları, makro adımları)
// zaten hiçbir kayda yazılmaz; çağıran onları rapora hiç koymaz, `tirnakGizle` tırnak içindeki kullanıcı yazısını da kapatır.
import os from "node:os";

const KULLANICI = (() => { try { return os.userInfo().username || ""; } catch { return ""; } })();
const BILGISAYAR = (() => { try { return os.hostname() || ""; } catch { return ""; } })();
const kacis = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const KURALLAR = [
  [/-----BEGIN [A-Z ]+-----[\s\S]*?(?:-----END [A-Z ]+-----|$)/g, "[sertifika gizlendi]"],
  [/data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]*/gi, "[gömülü dosya]"], // dil-tr
  [/(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/@:]+:[^\s/@]+@/gi, "$1***@"],
  [/([?#&][\w-]{1,40}=)[^\s&#"']+/g, "$1***"],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/g, "$1 ***"],
  [/\b(şifre|sifre|parola|password|passwd|pwd|anahtar|apikey|api_key|key|token|belirte[çc]|secret|gizli|auth\w*|cookie|imza|signature|ozet|hash)(["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;&}\]]+)/giu, "$1$2***"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[e-posta]"],
  [/([A-Za-z]:(?:\\\\|\\|\/)(?:Users|Kullanıcılar|Documents and Settings)(?:\\\\|\\|\/))[^\\/\s"'<>|:*?]+/giu, "$1…"],
  [/(\/(?:home|Users)\/)[^/\s"']+/g, "$1…"],
  [/(^|[\s"'(=])\\\\[^\\\s"']+\\[^\s"']*/g, "$1\\\\…"],
  [/\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g, "x.x.x.x"],
  [/(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,7}:(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,6})?|::(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,6})?)(?![\w:])(?:%\w+)?/gi, "x:x"],
  [/(?<![A-Za-z0-9+/_-])(?=[A-Za-z0-9+/_=-]{32,})(?=[^\s]*\d)(?=[^\s]*[A-Za-z])[A-Za-z0-9+/_=-]{32,}/g, "[gizlendi]"],
];

// metin: herhangi bir yazı. o.adlar: [[ad, yerine]] (ör. [["Ahmet'in telefonu", "Cihaz 1"]]); 3 harften kısa adlar atlanır.
export function suz(metin, o = {}) {
  let s = String(metin ?? "");
  for (const [d, y] of KURALLAR) s = s.replace(d, y);
  const adlar = [...(o.adlar || []), [BILGISAYAR, "[bilgisayar]"], [KULLANICI, "…"]]
    .filter((a) => a && typeof a[0] === "string" && a[0].trim().length >= 3)
    .sort((a, b) => b[0].length - a[0].length); // uzun ad önce: "Emre telefon" "Emre"den önce
  for (const [ad, yerine] of adlar) s = s.replace(new RegExp(kacis(ad.trim()), "giu"), yerine);
  return s;
}

// Tırnak içindeki yazı (kullanıcının verdiği ad/yazı olabilir) "…" olur: "Merhaba" → "…", “Bant” → “…”
export function tirnakGizle(metin) {
  return String(metin ?? "").replace(/"[^"\n]{1,200}"/g, "\"…\"").replace(/“[^”\n]{1,200}”/g, "“…”").replace(/«[^»\n]{1,200}»/g, "«…»");
}
