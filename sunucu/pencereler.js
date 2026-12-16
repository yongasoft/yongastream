// Pencereler paneli (iş kartı L; telefonda sayfa türü "pencereler", arayüz arayuz/js/pencereler-paneli.js).
//
// Ne yapar:
//   - Üstte monitörler (soldan sağa), her birinin altında o ekrandaki açık programlar (ad + simge), altta Başlat listesi.
//   - Liste bir widget kaynağıdır ("pencereler"; sunucu/widgetlar.js): sadece bir cihaz panele bakarken ("widgetIste") okunur, sadece
//     değişince ve bütün cihazlara AYNI mesajla gider (eşzamanlılık; sel yok). Simgeler her cihaza bir kez ayrı mesajla gider.
//   - "pencereIslem" { islem: "one" | "tasi" | "ac", id, ekran, yerlesim }: öne getir (programlar.js geçişiyle aynı Windows çağrısı),
//     başka ekrana taşı + yerleşim (Başlat listesinin "şu ekranda, şu yerleşimde" çağrısı), Başlat öğesini aç (geçişteki aynı yol).
//
// Güvenlik:
//   - Pencere başlığı hiç okunmaz (programlar.js gecisListesiYap, baslikYok); telefona program adı + simge + kısa kimlik gider; exe adı,
//     yol, pencere tanıtıcısı, monitörün aygıt yolu/kimliği gitmez. Liste ve işlemler kayda yazılmaz (sadece red olayları, içeriksiz).
//   - Kimlik sunucunun verdiği rastgele addır; telefondan gelen kimlik SADECE sunucunun en son okuduğu listede (LISTE_OMRU içinde)
//     aranır, yoksa reddedilir. Telefondan pencere tanıtıcısı, exe, yol, koordinat kabul edilmez. Ekran: o anki monitör listesindeki sıra
//     numarası; yerleşim: sistem-windows.js'teki SABİT adlardan, o ekranın duruşuna uyan biri.
//   - İşlem sadece bilgisayardan ya da şifreli bağlantıdan; Kilitli cihaz (rol ya da kilit) ne listeyi alır ne işlem yapar
//     (yonetici.js kilitDenetle + kilitliMi). İşlemler arası en az ISLEM_ARALIK ms.
//   - Kuru çalışma kipinde (YONGA_KURU=1) Windows'a hiçbir şey gitmez (sistem.js kuru-cagrilar.jsonl); sahte liste sahte-pencereler.json'dan.
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { gonder } from "./yayin.js";
import { T, hataYazisi } from "./dil.js";
import { widgetKaynagiEkle, widgetKaynaginiTazele, simgeAnahtari } from "./widgetlar.js";
import { programiOneAlOku, baslatPenceresiniKoyOku, monitorOzetiOku, pencereMonitorleriOku, yerlesimGecerli, KURU } from "./sistem.js";
import { kilitliRolMu, tanimYazabilir } from "./roller.js";

const TIPLER = ["pencereIslem"];
const KAYNAK = "pencereler", OKUMA_MS = 1500, LISTE_OMRU = 30000, ISLEM_ARALIK = 300, EN_COK_PROGRAM = 60, EN_COK_EKRAN = 16;
const ISLEMLER = new Set(["one", "tasi", "ac"]);
const HATA = { yok: "sunucu.pencereler.c.yok", yonetici: "sunucu.pencereler.c.yonetici", ekranYok: "sunucu.programlar.c.ekranTakiliDegil",
  uymaz: "sunucu.programlar.c.yerlesimYok", engel: "sunucu.pencereler.c.engel" };

export function pencerelerKur({ P }) {
  // Kimlikler: aynı program (exe) ve aynı Başlat öğesi listede kaldıkça aynı rastgele kimliği taşır (cihazlardaki liste titremesin)
  const progKimlik = new Map(), baslatKimlik = new Map();
  const yeniKimlik = () => crypto.randomBytes(6).toString("base64url");
  function kimlik(harita, anahtar, kullanilan) {
    let id = harita.get(anahtar);
    if (!id) { id = yeniKimlik(); harita.set(anahtar, id); }
    kullanilan.add(anahtar);
    return id;
  }
  const temizle = (harita, kullanilan) => { for (const a of [...harita.keys()]) if (!kullanilan.has(a)) harita.delete(a); };
  let son = null; // sunucunun son okuduğu liste: { z, program: Map id → exe, baslat: Map id → öğe, ekran: Map no → yerleşimler }

  // Hangi paneli kullanabilir (Z7 B güvenlik): bilgisayar ve Sahip hepsini; Normal cihaz sadece panelinde (gizli olmayan sayfalar)
  // olan paneli: Pencereler paneli → açık programlar + Başlat; sadece Başlat paneli → sadece Başlat listesi ve "aç". Paneli olmayan
  // Normal cihaz elle widgetIste / pencereIslem gönderse de hiçbir şey alamaz, açamaz. Programlar düğmesinin geçiş penceresi ayrı
  // yoldur (programlar.js gecisListesi / gecisSec) ve bu kuraldan etkilenmez.
  function panelIzni(ws) {
    if (ws.yerel || tanimYazabilir(ws)) return { pencereler: true, baslat: true };
    const t = P.yonetici && typeof P.yonetici.panelSayfaTurleri === "function" ? P.yonetici.panelSayfaTurleri(ws) : new Set();
    if (t === null) return { pencereler: true, baslat: true };
    const pn = t.has("pencereler");
    return { pencereler: pn, baslat: pn || t.has("baslat") };
  }
  function alabilir(ws) {
    if (!ws || !ws.yetkili || ws.rol === "ekran" || !(ws.yerel || ws.sifreli)) return false;
    if (ws.yerel) return true;
    if (kilitliRolMu(ws)) return false;
    if (P.yonetici && typeof P.yonetici.kilitliMi === "function" && P.yonetici.kilitliMi(ws)) return false;
    const iz = panelIzni(ws);
    return iz.pencereler || iz.baslat;
  }
  // Sadece Başlat paneli olan cihaz: ekranlar ve açık programlar gitmez
  function suz(ws, v) {
    if (!v || panelIzni(ws).pencereler) return v;
    return { monitorler: [], yatay: [], dikey: [], programlar: [], baslat: v.baslat };
  }

  function oku() {
    const k = P.programlar && P.programlar.pencereKaynagi;
    if (!k) return null;
    const oz = monitorOzetiOku();
    const ekranNo = pencereMonitorleriOku();
    const pk = new Set(), bk = new Set(), program = new Map(), baslat = new Map(), ekran = new Map();
    const monitorler = oz.monitorler.slice(0, EN_COK_EKRAN).map((m) => {
      ekran.set(m.no, m.dikey ? oz.dikey : oz.yatay);
      return { no: m.no, ad: String(m.ad || "").slice(0, 80), dikey: !!m.dikey, ana: !!m.ana };
    });
    const programlar = k.acikListe().slice(0, EN_COK_PROGRAM).map((o) => {
      const id = kimlik(progKimlik, o.exe, pk);
      program.set(id, o.exe);
      const no = ekranNo[o.exe];
      return { id, ad: String(o.ad || "").slice(0, 60), simge: simgeAnahtari(o.simgeYol), ekran: ekran.has(no) ? no : 0 };
    });
    const bl = k.baslat().map((b) => {
      const id = kimlik(baslatKimlik, b.id, bk);
      baslat.set(id, b);
      return { id, ad: b.ad, tur: b.tur, simge: b.tur === "program" ? simgeAnahtari(k.baslatSimgeYolu(b.yol)) : "" };
    });
    temizle(progKimlik, pk); temizle(baslatKimlik, bk);
    son = { z: Date.now(), program, baslat, ekran };
    return { monitorler, yatay: oz.yatay, dikey: oz.dikey, programlar, baslat: bl };
  }
  widgetKaynagiEkle({ id: KAYNAK, aralikMs: OKUMA_MS, oku: async () => oku(), alabilir, suz,
    simgeler: (v) => (v ? v.programlar.concat(v.baslat) : []) });

  function mesaj(ws, m) {
    if (m.tip !== "pencereIslem") return;
    const cevap = (ok, hata) => gonder(ws, { tip: "pencereSonuc", ok, hata: hata || "" });
    if (!(ws.yerel || ws.sifreli)) {
      if (!ws.pencereRedYazildi) { ws.pencereRedYazildi = true; kayit.uyari("Şifresiz bağlantıdan gelen pencere isteği reddedildi", `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres})`); }
      return cevap(false, T(ws, "sunucu.programlar.c.sifreli"));
    }
    if (!alabilir(ws)) return cevap(false, T(ws, "sunucu.pencereler.c.kilitli"));
    const s = Date.now();
    if (ws.pencereIslemZaman && s - ws.pencereIslemZaman < ISLEM_ARALIK) return; // çok sık basış: atılır
    ws.pencereIslemZaman = s;
    const islem = typeof m.islem === "string" ? m.islem : "";
    if (!ISLEMLER.has(islem)) return cevap(false, T(ws, "sunucu.programlar.c.bilinmeyenIslem"));
    const iz = panelIzni(ws);
    if (!(islem === "ac" ? iz.baslat : iz.pencereler)) return cevap(false, T(ws, "sunucu.pencereler.c.kilitli"));
    const id = typeof m.id === "string" && m.id.length <= 16 ? m.id : "";
    if (!son || s - son.z > LISTE_OMRU || !id) return cevap(false, T(ws, "sunucu.programlar.c.listeEski"));
    if (islem === "ac") {
      const b = son.baslat.get(id);
      if (!b) return cevap(false, T(ws, "sunucu.programlar.c.listeEski"));
      widgetKaynaginiTazele(KAYNAK);
      return P.programlar.pencereKaynagi.baslatAc(ws, b, "pencereSonuc");
    }
    const exe = son.program.get(id);
    if (!exe) return cevap(false, T(ws, "sunucu.programlar.c.listeEski"));
    let d;
    if (islem === "one") {
      try { d = programiOneAlOku(exe); } catch (h) { return cevap(false, hataYazisi(ws, h)); }
    } else {
      const no = m.ekran, yerler = Number.isInteger(no) ? son.ekran.get(no) : null;
      if (!yerler) return cevap(false, T(ws, "sunucu.programlar.c.ekranTakiliDegil"));
      const yer = m.yerlesim == null || m.yerlesim === "" ? "" : String(m.yerlesim);
      if (yer && !(yerlesimGecerli(yer) && yerler.includes(yer))) return cevap(false, T(ws, "sunucu.programlar.c.yerlesimYok"));
      try { d = baslatPenceresiniKoyOku(exe, "", no, yer); } catch (h) { return cevap(false, hataYazisi(ws, h)); }
    }
    if (d === undefined && KURU) d = "tamam"; // kuru çalışma: Windows'a gitmedi, kuru-cagrilar.jsonl'a yazıldı
    widgetKaynaginiTazele(KAYNAK); // pencere yer değiştirdiyse bütün cihazlarda hemen
    if (d === "tamam") return cevap(true);
    return cevap(false, T(ws, islem === "one" && d === "engel" ? "sunucu.programlar.c.oneAlinamadi" : HATA[d] || HATA.engel));
  }

  return { TIPLER, mesaj };
}
