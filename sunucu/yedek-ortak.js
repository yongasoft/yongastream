// Yedeğin temel parçası (6b): hangi veri dosyası yedeğe girer, bekleyen geri yüklemenin açılışta uygulanması ve
// programın kendini yeniden başlatması. Ayrıntılı iş (yedek alma, otomatik yedek, geri yükleme isteği) yedek.js'te.
//
// Geri yükleme neden yeniden başlatmayla: her parça kendi verisini açılışta bir kez okur ve kendi doğrulamasından geçirir
// (makro.js, sayaclar.js… oku()). Yedekteki dosyalar önce veri/geri-yukle/ klasörüne yazılır, en son "tamam.json" işareti konur;
// program kapanırken parçaların bekleyen son yazmaları eski dosyalara gider, açılışta (ayarlarKur, hiçbir parça okumadan önce)
// bu klasör veri klasörüne taşınır. İşaret yoksa (yazma yarıda kaldıysa) klasör silinir, hiçbir şey değişmez. Taşıma yarıda
// kalırsa işaret durduğu için bir sonraki açılışta yeniden yapılır.
//
// YEDEĞE GİREN: veri klasöründeki her *.json (yeni bir bölüm veri/<ad>.json'a yazıyorsa kendiliğinden girer).
// GİRMEYEN (HARIC): makineye ve güvenliğe ait dosyalar. Yeni bir dosya şifre/anahtar/bu bilgisayara özel bilgi tutuyorsa buraya eklenir.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { kayit } from "./kayit.js";

// ayar.json: port, OBS adresi ve şifresi (bu bilgisayara özel); cihazlar.json: eşleşmiş cihaz anahtarlarının özetleri.
// .json olmayanlar (sertifikalar *.crt/*.key, şifreleme anahtarı sir-anahtari.bin, kayıt) zaten girmez (DOSYA_ADI).
// Sürekli hata günlüğü (kayit.log + gunluk/ klasörü, süre ayarı gunluk/ayar.json dahil) kullanıcı verisi değildir, girmez:
// sadece kökteki *.json alınır (guvenlik-denetim bunu denetler).
// ekran-goruntuleri/ klasörü (Z7 E; Hata Ayıklama → Ekran görüntüsü al, masaustu/ekran-goruntusu.mjs) da aynı nedenle girmez.
// baglanti-sirlari.json: platform/hizmet bağlantı bilgileri (jetonlar; şifreli, bu bilgisayara bağlı) — bağlantı merkezi (X)
// coklu-yayin-sirlari.json: platform yayın anahtarı ve OBS'in kullandığı yerel anahtar (şifreli, bu bilgisayara bağlı) — çoklu yayın (U)
// performans.json: yayın performans özeti (HG 4. parça; donanım özeti, bu bilgisayara özel; kullanıcı verisi değil)
// sifirlama-izi.json: son sıfırlamanın numarası (aşağıda): eski yedek geri yüklenince pencereler yeniden temizlenmesin
// karsilama.json: ilk açılış karşılaması görüldü mü (gold 13; ilk-acilis.js): eski yedek geri yüklenince karşılama yeniden açılmasın
export const HARIC = new Set(["ayar.json", "cihazlar.json", "baglanti-sirlari.json", "coklu-yayin-sirlari.json", "deneme-sonuclari.json", "performans.json", "karsilama.json", "sifirla-bekliyor.json", "sifirlama-izi.json"]);
export const DOSYA_ADI = /^[a-z0-9][a-z0-9-]{0,39}\.json$/;
export function yedeklenirMi(ad) {
  return DOSYA_ADI.test(ad) && !HARIC.has(ad);
}
export const GERI_YUKLE = "geri-yukle";
export const ISARET = "tamam.json";

export function bekleyenGeriYuklemeyiUygula(veri) {
  const k = path.join(veri, GERI_YUKLE);
  if (!fs.existsSync(k)) return;
  const isaret = path.join(k, ISARET);
  if (!fs.existsSync(isaret)) {
    kayit.uyari("[yedek] Yarım kalmış geri yükleme bulundu; uygulanmadı, veriler değişmedi");
    try { fs.rmSync(k, { recursive: true, force: true }); } catch { /* önemsiz */ }
    return;
  }
  try {
    const plan = JSON.parse(fs.readFileSync(isaret, "utf8"));
    const yaz = (Array.isArray(plan.yaz) ? plan.yaz : []).filter((a) => typeof a === "string" && yedeklenirMi(a));
    const sil = (Array.isArray(plan.sil) ? plan.sil : []).filter((a) => typeof a === "string" && yedeklenirMi(a) && !yaz.includes(a));
    for (const ad of sil) {
      try { fs.unlinkSync(path.join(veri, ad)); } catch (h) { if (h.code !== "ENOENT") throw h; }
    }
    for (const ad of yaz) {
      const hedef = path.join(veri, ad);
      fs.copyFileSync(path.join(k, ad), hedef + ".tmp");
      fs.renameSync(hedef + ".tmp", hedef);
    }
    fs.rmSync(k, { recursive: true, force: true });
    kayit.bilgi("[yedek] Yedek geri yüklendi", `${yaz.length} bölüm yazıldı, ${sil.length} bölüm boşaltıldı`);
  } catch (h) {
    // İşaret duruyor: bir sonraki açılışta yeniden denenir. Bu açılış o an diskte olanla devam eder.
    kayit.hata("[yedek] Geri yükleme uygulanamadı; bir sonraki açılışta yeniden denenecek", h.message);
  }
}

// ---------- Verileri sıfırla (gold 13; istek yedek.js, sadece bilgisayar) ----------
// Geri yükleme gibi yeniden başlatmayla: istek gelince (önce otomatik yedek alınır, yedek.js) sadece işaret konur ve bağlı platform
// hesapları "Bağlantıyı kes" yoluyla kesilir; program kendini yeniden başlatamıyorsa hiç hazırlanmaz (KU); açılışta, hiçbir parça
// verisini okumadan önce (ayarlarKur) veri klasörü ilk kurulum hâline döner. Silinen: veri klasörünün kökündeki bütün *.json (paneller,
// makrolar, eşleşmiş cihazlar, platform bağlantıları, .eski/.bozuk kopyalar…), ayar geçmişi ve yarım geri yükleme. Kalan: ayar.json (port,
// OBS bağlantısı; bu bilgisayara özel), sertifikalar (kart YD B2: telefon her sıfırlamada yeniden sertifika yüklemesin. Sertifika telefona
// sadece "konuştuğun bilgisayar bu" der, giriş hakkı vermez; hakkı cihaz anahtarı verir, o silinir: eski telefon giremez, yeni kod ve
// bilgisayarda "İzin ver" gerekir. Sertifikanın anahtarı bu bilgisayardan çıkmaz; yenilemek isteyen programı verileriyle kaldırır),
// şifreleme anahtarı (sir-anahtari.bin; ayar.json'daki şifreyi çözer), hata günlüğü, kullanıcının kendi dosyaları (foto/klip, ekran
// görüntüleri, Yonga Kütüphanesi) ve yedekler (veri klasörünün dışında: sıfırlamadan geri dönülebilsin). Karşılama yeniden açılır.
// Yarıda kalırsa işaret durur, bir sonraki açılışta yeniden yapılır (işaret en son silinir).
// Tarayıcı tarafı (kart YD B1): pencerenin kendi kaydı (localStorage) sunucudan silinemez. Her sıfırlama rastgele bir numara yazar
// (sifirlama-izi.json, "hosgeldin"le gider); açılan her sayfa bildiği numara farklıysa önce kendi kaydını temizler (arayuz/js/baglanti.js).
// Numara dosyada kaldığı için pencere günler sonra açılsa da temizlik yapılır. Hiç sıfırlanmamış programda dosya da temizlik de yok.
export const SIFIRLA = "sifirla-bekliyor.json";
const SIFIRLAMADA_KALAN = new Set(["ayar.json", "ayar.bozuk.json"]);
const SIFIRLAMA_IZI = "sifirlama-izi.json";
let buAcilistaSifirlandi = false;
// Son sıfırlamanın numarası; hiç sıfırlanmadıysa ya da dosya bozuksa ""
export function sifirlamaIzi(veri) {
  try { const iz = JSON.parse(fs.readFileSync(path.join(veri, SIFIRLAMA_IZI), "utf8")).iz; return typeof iz === "string" && /^[0-9a-f-]{36}$/.test(iz) ? iz : ""; } catch { return ""; }
}
// Bu açılışta sıfırlama uygulandı mı (masaustu/ana.mjs: Sohbet penceresinin yeri ve "açık" bilgisi de ilk hâline döner)
export function sifirlandiMi() { return buAcilistaSifirlandi; }
export function sifirlamaHazirla(veri) {
  const d = path.join(veri, SIFIRLA);
  fs.writeFileSync(d + ".tmp", JSON.stringify({ tarih: new Date().toISOString() }));
  fs.renameSync(d + ".tmp", d);
}
export function sifirlamaVazgec(veri) { fs.rmSync(path.join(veri, SIFIRLA), { force: true }); }
export function bekleyenSifirlamayiUygula(veri) {
  const isaret = path.join(veri, SIFIRLA);
  if (!fs.existsSync(isaret)) return false;
  try {
    for (const k of [GERI_YUKLE, "ayar-gecmisi"]) fs.rmSync(path.join(veri, k), { recursive: true, force: true });
    let n = 0;
    for (const ad of fs.readdirSync(veri)) {
      if (ad === SIFIRLA || SIFIRLAMADA_KALAN.has(ad) || !ad.endsWith(".json")) continue;
      const p = path.join(veri, ad);
      if (fs.statSync(p).isFile()) { fs.unlinkSync(p); n++; }
    }
    // İlk açılış karşılaması yeniden (ilk-acilis.js; ad orada da aynı: döngüsel içe aktarma olmasın diye burada yazılı)
    fs.writeFileSync(path.join(veri, "karsilama.json"), JSON.stringify({ bitti: false }));
    fs.writeFileSync(path.join(veri, SIFIRLAMA_IZI), JSON.stringify({ iz: crypto.randomUUID() }));
    fs.unlinkSync(isaret);
    buAcilistaSifirlandi = true;
    kayit.uyari("[yedek] Veriler sıfırlandı (program ilk kurulum hâlinde açılıyor; sertifika aynı kaldı)", `${n} dosya silindi`);
    return true;
  } catch (h) {
    kayit.hata("[yedek] Veriler sıfırlanamadı; bir sonraki açılışta yeniden denenecek", h.message);
    return false;
  }
}

// Masaüstü programı (masaustu/ana.mjs) kendini yeniden başlatma işlevini buraya verir. Siyah pencereden (BASLAT.bat) çalışırken
// verilmez: o zaman kullanıcıya "programı kapatıp aç" denir, geri yükleme bir sonraki açılışta uygulanır.
let yenidenBaslatici = null;
export function yenidenBaslatmaKur(f) { yenidenBaslatici = typeof f === "function" ? f : null; }
export function yenidenBaslatabilir() { return !!yenidenBaslatici; }
// olmazsa: yeniden başlatma hata verirse çağrılır (sıfırlama işaretini geri alır)
export function yenidenBaslat(gecikme = 1200, olmazsa = null) {
  if (!yenidenBaslatici) return false;
  setTimeout(() => { try { yenidenBaslatici(); } catch (h) { kayit.hata("[yedek] Program yeniden başlatılamadı", h.message); if (olmazsa) olmazsa(); } }, gecikme);
  return true;
}
