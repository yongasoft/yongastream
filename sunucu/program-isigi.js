// Program ışığı (iş kartı DK, Ek 1; karar 9.12).
// Program açan düğme (ilk "Aç" adımı bir program olan makro; klasörden düğme, klasor-dugmeleri.js) o program açıkken çerçevesinde
// tema renginde ışık + nokta gösterir, program öndeyse daha belirgin (arayüz: Parca.panelDugmesi durum.program, panel-dugmesi.css).
//
// Veri bir widget kaynağıdır ("programIsigi"; widgetlar.js yolu): sadece bir cihaz program düğmeli sayfaya bakarken ("widgetIste")
// okunur, sadece değişince ve bütün cihazlara AYNI ANDA gider (eşzamanlılık; sel yok; Normal telefon kendi kısmını alır). Biçim: { "m:<makro>" | "k:<klasör öğesi>": 1 (açık) | 2 (önde) }.
// Kapalı programın düğmesi listede yoktur.
//
// Güvenlik / gizlilik:
//   - Pencere başlığı hiç okunmaz (acikProgramlariOku baslikYok, ondekiExeOku). Telefona program adı, exe, yol da gitmez: sadece
//     cihazın zaten bildiği düğme kimliği ve açık/önde.
//   - Kilitli cihaz (rol ya da kilit) almaz; şifresiz bağlantı ve OBS ekran sayfası almaz (widgetlar.js alicilar + alabilir).
//   - Normal telefon sadece kendi panel sayfalarındaki düğmelerin durumunu alır (suz; DK3 karar 7); bilgisayar ve Sahip hepsini.
//   - Kuru çalışmada (YONGA_KURU=1) açık programlar ve öndeki program sahte-pencereler.json'dan gelir (sistem.js).
import path from "node:path";
import { widgetKaynagiEkle } from "./widgetlar.js";
import { acikProgramlariOku, ondekiExeOku, programCozOku } from "./sistem.js";
import { kilitliRolMu, tanimYazabilir } from "./roller.js";

const KAYNAK = "programIsigi", OKUMA_MS = 1500, COZUM_SAKLA = 300;

export function programIsigiKur({ P }) {
  // Makro yolu → programın dosya adı (kısayol bir kez çözülür; çözülemeyen ya da başlatıcıya giden kısayolda ışık yok)
  const cozulen = new Map();
  function exeBul(yol) {
    const y = String(yol || "").trim();
    if (!y) return "";
    if (/\.exe$/i.test(y)) return path.win32.basename(y).toLowerCase();
    if (!/\.lnk$/i.test(y)) return "";
    const a = y.toLowerCase();
    if (cozulen.has(a)) return cozulen.get(a);
    let e = "";
    try { const c = programCozOku(y); e = c && !c.baslatici && c.exe ? String(c.exe).toLowerCase() : ""; } catch { e = ""; }
    if (cozulen.size >= COZUM_SAKLA) cozulen.clear();
    cozulen.set(a, e);
    return e;
  }
  // [düğme anahtarı, exe]
  function hedefler() {
    const l = [];
    try { if (P.makro && P.makro.programYollari) for (const [id, yol] of P.makro.programYollari()) { const e = exeBul(yol); if (e) l.push(["m:" + id, e]); } } catch { /* makrolar okunamadı */ }
    try { if (P.klasorDugmeleri && P.klasorDugmeleri.programlar) for (const [id, exe] of P.klasorDugmeleri.programlar()) if (exe) l.push(["k:" + id, String(exe).toLowerCase()]); } catch { /* klasör okunamadı */ }
    return l;
  }
  function alabilir(ws) {
    if (!ws || !ws.yetkili || ws.rol === "ekran" || !(ws.yerel || ws.sifreli)) return false;
    if (ws.yerel) return true;
    if (kilitliRolMu(ws)) return false;
    return !(P.yonetici && typeof P.yonetici.kilitliMi === "function" && P.yonetici.kilitliMi(ws));
  }
  function oku() {
    const h = hedefler(), d = {};
    if (!h.length) return d;
    const acik = new Set(acikProgramlariOku({ baslikYok: true }).map((p) => String(p.exe || "").toLowerCase()).filter(Boolean));
    const onde = ondekiExeOku().toLowerCase();
    for (const [a, e] of h) if (acik.has(e)) d[a] = e === onde ? 2 : 1;
    return d;
  }
  // Normal telefon sadece KENDİ panel sayfalarındaki (kilitli sayfaları ya da gizli olmayanlar) program düğmelerinin durumunu alır
  // (DK3 karar 7): sayfasında olmayan makronun durumu öndeki programı dolaylı sızdırırdı. Bilgisayar ve Sahip (tanım yazabilen) hepsini.
  function suz(ws, veri) {
    if (ws.yerel || tanimYazabilir(ws)) return veri;
    const gorevler = P.yonetici && typeof P.yonetici.panelGorevleri === "function" ? P.yonetici.panelGorevleri(ws) : [];
    if (gorevler === null) return veri;
    const izinli = new Set();
    for (const g of gorevler || []) {
      if (!g || typeof g.hedef !== "string") continue;
      if (g.tur === "makro") izinli.add("m:" + g.hedef);
      else if (g.tur === "klasorOgesi") izinli.add("k:" + g.hedef);
    }
    const d = {};
    for (const [a, x] of Object.entries(veri || {})) if (izinli.has(a)) d[a] = x;
    return d;
  }
  widgetKaynagiEkle({ id: KAYNAK, aralikMs: OKUMA_MS, oku: async () => oku(), alabilir, suz });
  return {};
}
