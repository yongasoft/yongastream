// Yayın listeleri parçası (O10a): OBS'te "Yayın listesi" ekranı (mevcut/liste.html) + telefonda Görevler + "Görev tamamlandı" düğmesi.
// Birden çok liste olabilir; her listenin kendi yayın ekranı ve görünüşü vardır (ortak görünüş yapısı: ekran-gorunus.js).
//
// Güvenlik ve yapı:
//   - Tanımlar (ad, görünüş, tamamlananın biçimi, telefondan eklenebilir mi) ve maddeler veri/listeler.json'da durur,
//     herkesin yazabildiği ortak ayarda (ayarlar.json) değil.
//   - Tanım yazma ("listeKaydet") ve madde düzenleme ("listeMadde": ekle, sil, yazıyı düzelt, sırala, temizle) sadece bilgisayarın
//     kendisinden (ws.yerel).
//   - Madde tamamlama / geri alma ve (listede izin varsa) madde ekleme: komut "liste", bilgisayar ya da şifreli bağlantı. Telefon sadece
//     listenin ve maddenin kimliğini, sabit listeden işlem adını (islemler.js LISTE_ISLEMLERI) ve eklenecek düz yazıyı gönderir.
//     Bağlantı başına saniyede en çok EN_COK_SANIYE işlem; telefondan eklenen madde dakikada en çok EKLEME_DAKIKA.
//   - Her değişiklik bütün cihazlara ve OBS'teki liste ekranlarına aynı anda gider. Görünüş (resimler) sadece tanım değişince ekranlara
//     gider; madde değişince sadece maddeler. Telefonlara görünüş/resim gitmez (gerekmiyor).
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { VERI } from "./ayarlar.js";
import { wss, gonder, yayinla, ekranlaraGonder } from "./yayin.js";
import { korumali } from "./parca.js";
import { ekranOkuyucuKaydet } from "./ekran-tanimlari.js";
import { gorunusDogrula, temizYazi } from "./ekran-gorunus.js";
import { listeIslemDogrula } from "./islemler.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
const DOSYA = path.join(VERI, "listeler.json");
const ESKI = path.join(VERI, "listeler.eski.json");
const EN_COK_LISTE = 20, EN_COK_MADDE = 100, MADDE_YAZI = 120, EN_COK_SANIYE = 10, EKLEME_DAKIKA = 20, YAZMA_GECIKME = 800;
// Tamamlanan madde yayında nasıl görünür: üstü çizili (+ işaret), sadece işaret, soluk, hiç görünmez
const TAMAM_BICIM = ["ciz", "isaret", "soluk", "gizle"];
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;

function tanimDogrula(t, i) {
  if (!t || typeof t !== "object") throw new Error((i + 1) + ". liste bozuk");
  const id = String(t.id || "");
  if (!KIMLIK.test(id)) throw new Error((i + 1) + ". listenin kimliği geçersiz");
  const ad = temizYazi(t.ad, 40);
  if (!ad) throw new Error((i + 1) + ". listenin adı yok");
  return {
    id, ad,
    telefonEkler: t.telefonEkler !== false,
    tamamBicim: TAMAM_BICIM.includes(t.tamamBicim) ? t.tamamBicim : "ciz",
    numara: t.numara === true,
    gorunus: gorunusDogrula(t.gorunus, { baslik: ad }),
  };
}
function maddeDogrula(m) {
  if (!m || typeof m !== "object") return null;
  const id = String(m.id || ""), yazi = temizYazi(m.yazi, MADDE_YAZI);
  if (!KIMLIK.test(id) || !yazi) return null;
  return { id, yazi, tamam: m.tamam === true };
}
function yeniKimlik(var_) {
  for (;;) { const id = Math.random().toString(36).slice(2, 10); if (!var_.some((x) => x.id === id)) return id; }
}

function listeyeEkle(l, yazi) {
  const y = temizYazi(yazi, MADDE_YAZI);
  if (!y) throw dilHatasi("sunucu.listeler.maddeYazisiBos");
  if (l.length >= EN_COK_MADDE) throw dilHatasi("sunucu.listeler.birListedeEnFazla", { n: EN_COK_MADDE });
  const m = { id: yeniKimlik(l), yazi: y, tamam: false };
  l.push(m);
  return m;
}
// Düğme: sıradaki (ilk tamamlanmamış) maddeyi tamamlar; "son geri al" en son tamamlananı (listede en alttaki tamamlanmış) geri alır
function siradakiIsle(l, ad) {
  const x = ad === "sonrakiTamamla" ? l.find((y) => !y.tamam) : [...l].reverse().find((y) => y.tamam);
  if (x) x.tamam = ad === "sonrakiTamamla";
  return x;
}
// Test botu (test-botu-bilgisayar.js): bellekte geçici bir liste; kullanıcının listelerine, dosyaya ve yayına dokunmaz
export function listeDene() {
  const l = [];
  listeyeEkle(l, "1"); listeyeEkle(l, "2");
  const hal = () => l.map((x) => (x.tamam ? 1 : 0)).join("");
  siradakiIsle(l, "sonrakiTamamla"); const a = hal();
  siradakiIsle(l, "sonrakiTamamla"); const b = hal();
  siradakiIsle(l, "sonGeriAl");
  return a === "10" && b === "11" && hal() === "10";
}

function oku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !Array.isArray(o.liste)) throw dilHatasi("sunucu.listeler.dosyaninIciBeklenenBicimde");
  const liste = [];
  o.liste.slice(0, EN_COK_LISTE).forEach((t, i) => {
    try { const x = tanimDogrula(t, i); if (!liste.some((y) => y.id === x.id)) liste.push(x); }
    catch (h) { kayit.uyari("[listeler] Bozuk liste yok sayıldı", h.message); }
  });
  const maddeler = {};
  const m = o.maddeler && typeof o.maddeler === "object" ? o.maddeler : {};
  for (const t of liste) {
    const l = [];
    for (const x of (Array.isArray(m[t.id]) ? m[t.id] : []).slice(0, EN_COK_MADDE)) { const y = maddeDogrula(x); if (y && !l.some((z) => z.id === y.id)) l.push(y); }
    maddeler[t.id] = l;
  }
  return { surum: Number(o.surum) || 0, liste, maddeler };
}

export function listelerKur() {
  let veri = { surum: 0, liste: [], maddeler: {} };
  const dosya = veriDosyasi({ dosya: DOSYA, eski: ESKI, etiket: "listeler", oku,
    geriYazi: "Listeler yedekten geri yüklendi", bosYazi: "listeler boş başlıyor" });
  if (dosya.veri) veri = dosya.veri;
  ekranOkuyucuKaydet("liste", () => veri.liste); // OBS'e hepsini gönder okur (ekran-tanimlari.js)

  // Tanım değişince yedek alınır; madde değişince kısa gecikmeyle yazılır (art arda dokunuşta disk yorulmasın)
  let yazZaman = null;
  function yaz(yedekle) {
    clearTimeout(yazZaman); yazZaman = null;
    dosya.yaz(veri, yedekle);
  }
  function sonraYaz() {
    if (yazZaman) return;
    yazZaman = setTimeout(korumali("listeler", () => {
      try { yaz(false); } catch (h) { kayit.hata("[listeler] Liste maddeleri kaydedilemedi", h.message); }
    }), YAZMA_GECIKME);
  }
  process.on("exit", () => { if (yazZaman) try { yaz(false); } catch { /* kapanıyor */ } });

  // ---------- Mesajlar ----------
  // Bütün cihazlara: listelerin adı, izinleri ve maddeleri (Görevler sayfası ve düğmeler)
  function ozetMesaji() {
    return { tip: "listeOzet", liste: veri.liste.map((t) => ({ id: t.id, ad: t.ad, telefonEkler: t.telefonEkler, maddeler: veri.maddeler[t.id] || [] })) };
  }
  // Sadece bilgisayardaki sayfaya: tanımların tamamı (Düzenleyici → Yayın listeleri)
  function tanimMesaji() { return { tip: "listeTanim", liste: veri.liste, surum: veri.surum }; }
  // OBS'teki liste ekranlarına: görünüş (tanım değişince) ve maddeler (her değişiklikte)
  function ekranGorunusMesaji() {
    return { tip: "ekranKomut", tur: "listeGorunus", veri: { liste: veri.liste.map((t) => ({ id: t.id, ad: t.ad, tamamBicim: t.tamamBicim, numara: t.numara, gorunus: t.gorunus })) } };
  }
  function ekranMaddeMesaji() {
    return { tip: "ekranKomut", tur: "listeMaddeler", veri: { liste: veri.liste.map((t) => ({ id: t.id, maddeler: veri.maddeler[t.id] || [] })) } };
  }
  function herkeseBildir(tanimDa) {
    yayinla(ozetMesaji());
    if (tanimDa) ekranlaraGonder(ekranGorunusMesaji());
    ekranlaraGonder(ekranMaddeMesaji());
    if (tanimDa) for (const w of wss.clients) if (w.yetkili && w.yerel && w.rol !== "ekran") gonder(w, tanimMesaji());
  }

  function cihazGirdi(ws) {
    gonder(ws, ozetMesaji());
    if (tanimYazabilir(ws)) gonder(ws, tanimMesaji());
  }
  function ekranGirdi(ws) { gonder(ws, ekranGorunusMesaji()); gonder(ws, ekranMaddeMesaji()); }

  function listeBul(id) {
    const t = veri.liste.find((x) => x.id === String(id || ""));
    if (!t) throw dilHatasi("sunucu.listeler.buListeBilgisayardaYok");
    return t;
  }
  function maddeEkle(t, yazi) {
    return listeyeEkle(veri.maddeler[t.id] || (veri.maddeler[t.id] = []), yazi);
  }

  // ---------- Bilgisayar: tanım kaydetme ve madde düzenleme ----------
  const TIPLER = ["listeKaydet", "listeMadde"];
  function mesaj(ws, m) {
    m = { ...m, istek: Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined };
    const cevapTip = m.tip === "listeKaydet" ? "listeKayitSonuc" : "listeMaddeSonuc";
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen yayın listesi düzenleme isteği reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      return gonder(ws, { tip: cevapTip, istek: m.istek, ok: false, hata: T(ws, "sunucu.listeler.c.yetki") });
    }
    if (m.tip === "listeKaydet") return tanimKaydet(ws, m);
    if (m.tip === "listeMadde") {
      try {
        const islem = listeIslemDogrula(m.islem, true);
        const t = listeBul(m.liste), l = veri.maddeler[t.id] || (veri.maddeler[t.id] = []);
        const ek = {};
        if (islem === "ekle") ek.madde = maddeEkle(t, m.yazi).id;
        else if (islem === "sil") { const i = l.findIndex((x) => x.id === String(m.madde || "")); if (i < 0) throw dilHatasi("sunucu.listeler.maddeBulunamadi"); l.splice(i, 1); }
        else if (islem === "yazi") {
          const x = l.find((y) => y.id === String(m.madde || "")); if (!x) throw dilHatasi("sunucu.listeler.maddeBulunamadi");
          const y = temizYazi(m.yazi, MADDE_YAZI); if (!y) throw dilHatasi("sunucu.listeler.maddeYazisiBos");
          x.yazi = y;
        } else if (islem === "sira") {
          const sira = Array.isArray(m.sira) ? m.sira.map(String) : [];
          if (sira.length !== l.length || !l.every((x) => sira.includes(x.id))) throw dilHatasi("sunucu.listeler.siraListesiGuncelDegil");
          veri.maddeler[t.id] = sira.map((id) => l.find((x) => x.id === id));
        } else if (islem === "hepsiniGeriAl") l.forEach((x) => { x.tamam = false; });
        else if (islem === "tamamlananlariSil") veri.maddeler[t.id] = l.filter((x) => !x.tamam);
        sonraYaz();
        herkeseBildir(false);
        return gonder(ws, { tip: "listeMaddeSonuc", istek: m.istek, ok: true, ...ek });
      } catch (h) {
        gonder(ws, ozetMesaji());
        return gonder(ws, { tip: "listeMaddeSonuc", istek: m.istek, ok: false, hata: hataYazisi(ws, h) });
      }
    }
  }
  function tanimKaydet(ws, m) {
    if (typeof m.temel === "number" && m.temel !== veri.surum) {
      gonder(ws, tanimMesaji());
      return gonder(ws, { tip: "listeKayitSonuc", istek: m.istek, ok: false, hata: T(ws, "sunucu.listeler.c.cakisma") });
    }
    let liste;
    try {
      const ham = Array.isArray(m.liste) ? m.liste : [];
      if (ham.length > EN_COK_LISTE) throw dilHatasi("sunucu.listeler.enFazlaListe", { n: EN_COK_LISTE });
      liste = ham.map(tanimDogrula);
      if (new Set(liste.map((x) => x.id)).size !== liste.length) throw dilHatasi("sunucu.listeler.ayniKimlikliIkiListe");
    } catch (h) { return gonder(ws, { tip: "listeKayitSonuc", istek: m.istek, ok: false, hata: hataYazisi(ws, h) }); }
    // Var olan listenin maddeleri korunur; silinen listenin maddeleri de silinir; yeni listeye ilk maddeler (ilkMaddeler) eklenebilir
    const maddeler = {};
    for (const t of liste) maddeler[t.id] = veri.maddeler[t.id] || [];
    const onceki = veri;
    veri = { surum: veri.surum + 1, liste, maddeler };
    const ilk = m.ilkMaddeler && typeof m.ilkMaddeler === "object" ? m.ilkMaddeler : {};
    for (const t of liste) {
      if (onceki.liste.some((x) => x.id === t.id) || !Array.isArray(ilk[t.id])) continue;
      for (const y of ilk[t.id].slice(0, EN_COK_MADDE)) { try { maddeEkle(t, y); } catch { /* boş yazı atlanır */ } }
    }
    try { yaz(true); } catch (h) {
      veri = onceki;
      kayit.hata("[listeler] Listeler kaydedilemedi", h.message);
      return gonder(ws, { tip: "listeKayitSonuc", istek: m.istek, ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
    }
    kayit.bilgi("Yayın listeleri kaydedildi", liste.length + " liste");
    gonder(ws, { tip: "listeKayitSonuc", istek: m.istek, ok: true, surum: veri.surum });
    herkeseBildir(true);
  }

  // ---------- Düğme ve Görevler sayfası: { id, islem, madde?, yazi? } (komutlar.js → komut "liste") ----------
  function islem(ws, v) {
    if (!(ws.yerel || ws.sifreli)) {
      kayit.uyari("Şifresiz bağlantıdan gelen liste komutu reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      throw dilHatasi("sunucu.listeler.gorevlerSadeceSifreliBaglantidan");
    }
    const simdi = Date.now(), s = ws.listeSiklik || (ws.listeSiklik = { bas: simdi, n: 0, ekBas: simdi, ek: 0 });
    if (simdi - s.bas >= 1000) { s.bas = simdi; s.n = 0; }
    if (++s.n > EN_COK_SANIYE) throw dilHatasi("sunucu.listeler.cokHizliBasildiBiraz");
    const ad = listeIslemDogrula(v.islem, false);
    const t = listeBul(v.id), l = veri.maddeler[t.id] || (veri.maddeler[t.id] = []);
    const ek = {};
    if (ad === "ekle") {
      if (!ws.yerel && !t.telefonEkler) throw dilHatasi("sunucu.listeler.buListeyeTelefondanMadde");
      if (simdi - s.ekBas >= 60000) { s.ekBas = simdi; s.ek = 0; }
      if (!ws.yerel && ++s.ek > EKLEME_DAKIKA) throw dilHatasi("sunucu.listeler.birDakikadaCokFazla");
      const m = maddeEkle(t, v.yazi);
      ek.madde = m.id;
      kayit.bilgi("Yayın listesine madde eklendi", `${t.ad} (${ws.cihaz.ad})`);
    } else if (ad === "sonrakiTamamla" || ad === "sonGeriAl") {
      const x = siradakiIsle(l, ad);
      if (!x) return { bos: true, kalan: l.filter((y) => !y.tamam).length };
      ek.madde = x.id; ek.yazi = x.yazi;
    } else {
      const x = l.find((y) => y.id === String(v.madde || ""));
      if (!x) throw dilHatasi("sunucu.listeler.maddeBulunamadiListeDegismis");
      x.tamam = ad === "tamamla";
      ek.madde = x.id;
    }
    sonraYaz();
    herkeseBildir(false);
    return { ...ek, kalan: l.filter((y) => !y.tamam).length };
  }

  kayit.bilgi("Yayın listeleri yüklendi", veri.liste.length + " liste");
  return { TIPLER, mesaj, islem, cihazGirdi, ekranGirdi };
}
