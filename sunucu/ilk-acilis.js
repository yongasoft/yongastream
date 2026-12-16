// İlk açılış (gold 13): bilgisayardaki karşılamanın bir kez gösterilmesi.
// veri/karsilama.json = { bitti: true | false }. Dosya yoksa: bu açılışta ayar.json yeni oluştuysa (boş veri klasörü, ilk kurulum)
// karşılama gösterilir; ayar.json zaten varsa (eski kurulum güncellendi) görülmüş sayılır ve dosya { bitti: true } yazılır.
// "Verileri sıfırla" (yedek-ortak.js) dosyayı { bitti: false } yazar: sıfırlanan program karşılamayla açılır.
// Yedeğe girmez (yedek-ortak.js HARIC): eski bir yedeği geri yüklemek karşılamayı yeniden açmasın.
// Karşılama sadece bilgisayarın kendi penceresine (ws.yerel) gider; "bitti" de sadece oradan yazılır (komutlar.js).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { VERI, ilkAcilisMi, OBS_WS_DOSYA } from "./ayarlar.js";
import { kayit } from "./kayit.js";

export const KARSILAMA_DOSYA_ADI = "karsilama.json";
const dosya = () => path.join(VERI, KARSILAMA_DOSYA_ADI);
let gerekli = null;

function yaz(bitti) {
  try {
    fs.writeFileSync(dosya() + ".tmp", JSON.stringify({ bitti }));
    fs.renameSync(dosya() + ".tmp", dosya());
  } catch (h) { kayit.uyari("Karşılama bilgisi yazılamadı", h.message); }
}

export function karsilamaGerekli() {
  if (gerekli === null) {
    let o = null;
    try { o = JSON.parse(fs.readFileSync(dosya(), "utf8")); } catch { /* yok ya da bozuk */ }
    if (o && typeof o === "object" && typeof o.bitti === "boolean") gerekli = !o.bitti;
    else { gerekli = ilkAcilisMi(); yaz(!gerekli); }
  }
  return gerekli;
}

// Her çağrıda yazılır (küçük dosya): bellekteki bilgi ile dosya ayrışmışsa da (elle değiştirilmiş) dosya "bitti" olur
export function karsilamaBitir() {
  const once = karsilamaGerekli();
  gerekli = false;
  yaz(true);
  if (once) kayit.bilgi("İlk açılış karşılaması bitti");
}

// ---------- "OBS'i bağla" (karşılamanın OBS adımı ve Ayarlar → OBS bağlantısı; sadece bilgisayar, komutlar.js) ----------
// OBS'in WebSocket ayar dosyası (ayarlar.js OBS_WS_DOSYA). Biçim obs-websocket 5 kaynağından (src/Config.cpp, Config.h; 14.12'de okundu):
// alanlar first_load (bool), server_enabled (bool, varsayılan false), server_port (sayı, 4455), alerts_enabled (bool), auth_required
// (bool, varsayılan true), server_password (yazı). Eklenti dosyayı sadece yüklenirken okur; OBS'in ayar penceresinde Uygula'ya basılınca
// yazar (kapanırken yazmaz). İlk yüklemede (first_load) şifre boşsa kendi şifresini üretir. Klasör: libobs obs_module_config_path
// (<OBS ayar klasörü>/plugin_config/obs-websocket/); "plugin_config" kısmı bu programın okuma yoluyla aynı, libobs kaynağında ayrıca görülmedi.
// Kural: OBS açıkken yazılmaz (yeni ayarı ancak yeniden açılınca okur); dolu şifreye dokunulmaz; şifre boşsa güçlü şifre yazılır; WebSocket'i
// biz açıyorsak şifresiz açılmaz; bilinmeyen alanlar korunur; bozuk dosyanın üstüne yazılmaz. Şifre kayda, telefona, yedeğe gitmez:
// sadece OBS'in kendi dosyasında durur, program her bağlantıda oradan okur (ayarlar.js obsWsAyari).
// Kuru çalışmada (denemeler) dosya yönlendirilmemişse hiçbir şey yazılmaz: kullanıcının gerçek OBS ayarı denemeden korunur.
// sistem.js burada yüklenir (sunucu.js'teki gibi ayrı): yüklenemezse sadece bu düğme çalışmaz, karşılama ve bağlantı etkilenmez.

const HARFLER = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; // OBS'in kendi ürettiği şifreyle aynı küme
function sifreUret(uzunluk = 32) { let s = ""; for (let i = 0; i < uzunluk; i++) s += HARFLER[crypto.randomInt(HARFLER.length)]; return s; }

// Döner: { durum } — "baglandi" (yazıldı, OBS açılıyor) | "hazir" (zaten açık ve şifreli; dokunulmadı) | "sifresiz" (zaten açık
// ama şifre istemiyor: kullanıcının kendi seçimi, dokunulmaz, sadece uyarılır) | "acik" (OBS açık: kapatılsın)
// | "yok" (OBS kurulu değil) | "bozuk" (dosya okunamadı; yazılmadı) | "kuru" (deneme ortamı, yönlendirme yok) | "hata"
export async function obsBagla() {
  if (process.env.YONGA_KURU === "1" && !process.env.YONGA_OBS_AYAR) return { durum: "kuru" };
  const { obsCalisiyorOku, obsKuruluOku, obsBirlikteBaslat } = await import("./sistem.js");
  const klasor = path.resolve(path.dirname(OBS_WS_DOSYA), "..", "..");
  if (!fs.existsSync(klasor) && !obsKuruluOku()) return { durum: "yok" };
  if (obsCalisiyorOku()) return { durum: "acik" };
  let eski = {};
  if (fs.existsSync(OBS_WS_DOSYA)) {
    try { eski = JSON.parse(fs.readFileSync(OBS_WS_DOSYA, "utf8")); } catch { eski = null; }
    if (!eski || typeof eski !== "object" || Array.isArray(eski)) { kayit.uyari("OBS'in WebSocket ayar dosyası okunamadı; üstüne yazılmadı"); return { durum: "bozuk" }; }
  }
  if (eski.server_enabled === true && eski.auth_required === false) { kayit.uyari("OBS'in WebSocket'i şifresiz açık (OBS'i bağla uyardı, ayara dokunulmadı)"); return { durum: "sifresiz" }; }
  const c = { ...eski }, not = [];
  if (c.server_enabled !== true) { c.server_enabled = true; not.push("WebSocket açıldı"); if (c.auth_required === false) { c.auth_required = true; not.push("şifre istenir oldu"); } } // dil-tr
  if (typeof c.server_password !== "string" || !c.server_password) { c.server_password = sifreUret(); c.auth_required = true; not.push("şifre üretildi"); } // dil-tr
  if (!Number.isInteger(c.server_port) || c.server_port < 1 || c.server_port > 65535) { c.server_port = 4455; not.push("port 4455"); }
  if (!not.length) return { durum: "hazir" };
  c.first_load = false;
  if (typeof c.alerts_enabled !== "boolean") c.alerts_enabled = false;
  try {
    fs.mkdirSync(path.dirname(OBS_WS_DOSYA), { recursive: true });
    fs.writeFileSync(OBS_WS_DOSYA + ".tmp", JSON.stringify(c, null, 4));
    fs.renameSync(OBS_WS_DOSYA + ".tmp", OBS_WS_DOSYA);
  } catch (h) { kayit.hata("OBS'in WebSocket ayarı yazılamadı", h.message); return { durum: "hata" }; }
  kayit.bilgi("OBS'in WebSocket ayarı yazıldı (OBS'i bağla)", not.join(", ")); // şifre yazılmaz
  let acilis = "";
  try { acilis = obsBirlikteBaslat() || ""; } catch (h) { kayit.uyari("OBS açılamadı", h.message); }
  return { durum: "baglandi", obsAcildi: acilis === "baslatildi" };
}
