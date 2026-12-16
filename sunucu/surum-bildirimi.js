// yongastream · surum-bildirimi.js · "Yeni sürüm var" (kart YD C; karar 10.12 ve 16.12): program sadece haber verir. İndirmez, kurmaz.
//   İstek:   GitHub'ın herkese açık sürüm listesine günde en çok bir kez, kimliksiz. Program sürümü, dil, bilgisayar bilgisi gitmez;
//            GitHub'ın zorunlu tuttuğu User-Agent sadece programın adıdır. Anahtar kapalıysa istek yok. Yönlendirme izlenmez.
//   Cevap:   güvenilmeyen metindir. Sadece etiketlerdeki sürüm kalıbı okunur; açıklama, ad ve adres alınmaz. Boy ve süre sınırlı.
//            Herhangi bir aksilikte (internet yok, 404, bozuk cevap) ekrana da kayda da bir şey yazılmaz, ertesi gün yeniden bakılır.
//   Haber:   bilgisayarın zilinde aynı sürüm için bir kez; yayındayken bekler. İndirme sayfasını arayüz açar (hakkinda.js, sabit adres).
// Saklanan (veri/surum-bildirimi.json): anahtar, son bakılan an, görülen en yeni sürüm, haberi verilen sürüm.
import fs from "node:fs";
import path from "node:path";
import { VERI, PROGRAM_SURUM } from "./ayarlar.js";
import { DENEME } from "./ortam.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { wss, gonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { yayindaMi } from "./yayin-durumu.js";

// Kuru çalışmada gerçek adrese istek atılmaz; kopya ortam sadece bu bilgisayardaki sahte sunucuya bakabilir. Paketli programda değişken
// okunmaz (ortam.js).
const ADRES = (() => {
  if (process.env.YONGA_KURU !== "1") return "https://api.github.com/repos/yongasoft/yongastream/releases?per_page=10";
  const a = DENEME ? String(process.env.YONGA_SAHTE_SURUM || "") : "";
  return /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(a) ? a + "/releases?per_page=10" : "";
})();
const TIPLER = ["surumIste", "surumAyar"];
const GUN = 24 * 3600e3, ILK_MS = 60e3, TIK_MS = 30e3, SURE_MS = 10e3, EN_COK_BAYT = 2 * 1024 * 1024;

// "v0.10.2" → "0.10.2"; kalıba uymayan her şey "" (eksik sayı, ek, boşluk, baştaki sıfır)
export function surumOku(etiket) {
  const m = typeof etiket === "string" && etiket.length <= 20 ? /^v?((?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2})$/.exec(etiket) : null;
  return m ? m[1] : "";
}
// a, b'den yeni mi (sayı sayı: 0.10.0 > 0.9.0)
export function dahaYeni(a, b) {
  const x = a.split(".").map(Number), y = b.split(".").map(Number), i = x.findIndex((n, j) => n !== y[j]);
  return i >= 0 && x[i] > y[i];
}
// Listedeki en büyük geçerli sürüm ya da "". Taslak sayılmaz; ön sürüm (beta) sayılır.
export function enYeniSurum(liste) {
  let en = "";
  if (Array.isArray(liste)) for (const s of liste) {
    const v = s && typeof s === "object" && s.draft !== true ? surumOku(s.tag_name) : "";
    if (v && (!en || dahaYeni(v, en))) en = v;
  }
  return en;
}

async function listeyiAl() {
  const c = await fetch(ADRES, { headers: { "User-Agent": "yongastream", Accept: "application/vnd.github+json" }, redirect: "error", credentials: "omit", signal: AbortSignal.timeout(SURE_MS) });
  if (c.status !== 200 || !c.body) { if (c.body) await c.body.cancel(); return null; }
  const parcalar = []; let boy = 0;
  for await (const p of c.body) { // sınır aşılınca döngüden çıkmak bağlantıyı da keser
    boy += p.length; if (boy > EN_COK_BAYT) return null;
    parcalar.push(p);
  }
  return JSON.parse(Buffer.concat(parcalar).toString("utf8"));
}

function dosyaOku(o) {
  const zaman = Number.isFinite(o.sonBakma) && o.sonBakma > 0 ? o.sonBakma : 0;
  return { acik: o.acik !== false, sonBakma: zaman, yeni: surumOku(o.yeni), bildirilen: surumOku(o.bildirilen) };
}

// ilkMs, tikMs, saat: sadece denetim için (araclar/guvenlik-surum.mjs)
export function surumBildirimiKur({ ilkMs = ILK_MS, tikMs = TIK_MS, saat = Date.now } = {}) {
  const dosya = veriDosyasi({ dosya: path.join(VERI, "surum-bildirimi.json"), eski: path.join(VERI, "surum-bildirimi.eski.json"), etiket: "sürüm bildirimi", // dil-tr
    oku: (d) => dosyaOku(JSON.parse(fs.readFileSync(d, "utf8"))), geriYazi: "Sürüm bildirimi ayarı yedekten geri yüklendi", bosYazi: "varsayılan (açık) ile başlıyor" });
  const D = dosya.veri || dosyaOku({});
  const kaydet = () => dosya.yaz(D);

  const yeniVar = () => (D.acik && D.yeni && PROGRAM_SURUM && dahaYeni(D.yeni, PROGRAM_SURUM) ? D.yeni : "");
  const durum = () => ({ tip: "surumDurumu", acik: D.acik, yeni: yeniVar() });
  // surumZil: sayfa kendini sorarak tanıtır (zili olan bilgisayar penceresi); sormayan yerel sayfaya haber gitmez
  const pencereler = () => [...wss.clients].filter((w) => w.yetkili && w.yerel && !w.deneme && w.surumZil && w.readyState === w.OPEN);
  const herkese = () => { for (const w of pencereler()) gonder(w, durum()); };

  function haberVer() {
    const v = yeniVar();
    if (!v || v === D.bildirilen || yayindaMi()) return;
    const l = pencereler();
    if (!l.length) return; // pencere açılınca
    D.bildirilen = v; kaydet();
    for (const w of l) gonder(w, { ...durum(), bildir: true });
  }
  let bakiyor = false;
  async function bak() {
    const simdi = saat();
    // Saat geri alınmışsa (kayıt gelecekte) bir gün beklenmez
    if (!D.acik || !ADRES || bakiyor || (D.sonBakma <= simdi && simdi - D.sonBakma < GUN)) return;
    bakiyor = true;
    try {
      D.sonBakma = simdi; kaydet(); // istekten önce: program sık açılıp kapansa da, istek başarısız olsa da günde bir
      let v = "";
      try { v = enYeniSurum(await listeyiAl()); } catch { /* internet yok, süre doldu, yönlendirme, bozuk cevap: sessiz */ }
      if (v && v !== D.yeni) { D.yeni = v; kaydet(); herkese(); }
    } finally { bakiyor = false; }
  }
  const tik = korumali("surumBildirimi", async () => { await bak(); haberVer(); });
  setTimeout(() => { tik(); setInterval(tik, tikMs); }, ilkMs);

  return {
    TIPLER,
    mesaj(ws, m) {
      if (!ws.yerel || ws.deneme) return; // sadece bilgisayarın kendisi
      if (m.tip === "surumIste") { ws.surumZil = true; return gonder(ws, durum()); }
      if (typeof m.acik !== "boolean") return gonder(ws, durum());
      D.acik = m.acik; kaydet();
      ws.surumZil = true; herkese();
    },
  };
}
