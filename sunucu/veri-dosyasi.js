// yongastream · sunucu/veri-dosyasi.js · Ortak veri dosyası (TEMIZLIK-RAPORU B1)
// veri/<ad>.json dosyasını açılışta okur ve güvenli yazar; makro, liste, otomasyon, program, sayaç, topuz, yayın ekranı tanımları,
// ortak ayarlar (ayarlar.json), mikser ve Voicemeeter seçimleri bunu kullanır. ayar.json ve cihazlar.json kullanmaz (TEMIZLIK-RAPORU B1).
//   Okuma: dosya yoksa boş başlanır (veri: null). Bozuksa kopyası <ad>.bozuk.json olarak saklanır ve <ad>.eski.json yedeğinden okunur;
//          yedek de okunamazsa veri: null (modül kendi boş hâliyle başlar). Biçim denetimi modülün kendi oku() fonksiyonunda.
//   Yazma: önce eski dosya <ad>.eski.json'a kopyalanır (açılışta bozuk çıkan dosya yedeğin üstüne KOPYALANMAZ; yoksa tek sağlam kopya
//          da giderdi), sonra <ad>.json.tmp'ye yazılıp yerine taşınır (yazarken kapanırsa yarım dosya kalmaz).
// Dosya veri/ altında kaldığı için yedeğe kendiliğinden girer (yedek-ortak.js); .eski/.bozuk kopyalar yedeğe girmez.
import fs from "node:fs";
import path from "node:path";
import { kayit } from "./kayit.js";

// o: { dosya (tam yol, .json), eski (yedek kopyanın tam yolu), etiket (kayıttaki [ön ek]), oku(dosya) (doğrulayıp döndürür, bozuksa hata),
//      geriYazi ("Makrolar yedekten geri yüklendi"), bosYazi ("makrolar boş başlıyor"), girinti (JSON girintisi, varsayılan 1; 0 = tek satır) }
// Döner: { veri: okunan | null, yaz(icerik, yedekle = true), kopyalariSil() (.bozuk/.eski/.tmp kopyalar; içindeki sır silinince) }
export function veriDosyasi(o) {
  const ad = path.basename(o.dosya), bozuk = o.dosya.replace(/\.json$/, ".bozuk.json");
  let anaSaglam = true, veri = null;
  try { veri = o.oku(o.dosya); }
  catch (h) {
    if (h.code !== "ENOENT") {
      anaSaglam = false;
      kayit.hata(`[${o.etiket}] veri/${ad} okunamadı (bozuk); kopyası veri/${path.basename(bozuk)} olarak saklandı`, h.message);
      try { fs.copyFileSync(o.dosya, bozuk); } catch { /* önemsiz */ }
      try { veri = o.oku(o.eski); kayit.uyari(`[${o.etiket}] ${o.geriYazi}`, "veri/" + path.basename(o.eski)); }
      catch (h2) { veri = null; kayit.hata(`[${o.etiket}] Yedek de okunamadı; ${o.bosYazi}`, h2.message); }
    }
  }
  function yaz(icerik, yedekle = true) {
    if (yedekle && anaSaglam && fs.existsSync(o.dosya)) fs.copyFileSync(o.dosya, o.eski);
    fs.writeFileSync(o.dosya + ".tmp", JSON.stringify(icerik, null, o.girinti ?? 1));
    fs.renameSync(o.dosya + ".tmp", o.dosya);
    anaSaglam = true;
  }
  function kopyalariSil() {
    for (const d of [bozuk, o.eski, o.dosya + ".tmp"]) {
      try { fs.rmSync(d, { force: true }); } catch (h) { kayit.hata(`[${o.etiket}] veri/${path.basename(d)} silinemedi`, h.code); }
    }
  }
  return { veri, yaz, kopyalariSil };
}
