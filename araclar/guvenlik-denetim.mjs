// yongastream · güvenlik denetimi (npm run guvenlik-denetim)
// Programın güvenlik kurallarını gerçek bir sunucuyla dener: HTTP, WebSocket, kimlik (eşleştirme, onay, "şifresiz" işareti),
// yetki matrisi (her mesaj tipi üç kimlikten), veri doğrulama, statik tarama ve paket açıkları (npm audit, ağ varsa).
//
// Güvenli çalışır:
//   - Ayrı, geçici veri klasörü (kullanıcının ayarlarına dokunmaz); portlar 18787/18788 (program açıkken de çalışır).
//   - OBS adresi ulaşılamaz bir yer (ws://127.0.0.1:1); OBS'e hiçbir şey gitmez.
//   - Makro, program bağlama, otomasyon tanımı yok: hiçbir tuş/fare gönderilmez, program açılmaz. Mesajlar zararsız yükle
//     (olmayan kimlikler) gönderilir.
//   - Yeni npm paketi yok (mevcut "ws" kullanılır). Ağ yoksa npm audit atlanır.
// "Uzak telefon" taklidi için bilgisayarın kendi ev ağı adresine bağlanılır (o bağlantı "bilgisayarın kendisi" sayılmaz).
// Sonunda geçti/kaldı özeti; kalan varsa çıkış kodu 1.
//
// Yetki matrisi: mesaj tipleri sunucu/*.js'teki TIPLER listelerinden ve komutlar.js'teki m.tip karşılaştırmalarından otomatik
// toplanır. YETKI tablosunda olmayan yeni bir tip denetimi düşürür: yeni mesaj tipi eklerken kimin gönderebileceğini buraya yaz.
//
// Dosyalar: bu dosya yalnız yürütücü; ortak parça guvenlik-ortak.mjs; bölümler guvenlik-{baglanti,yetki,veri,kayit,statik,davranis}.mjs.
import { electronDenemeleri } from "./guvenlik-electron.mjs";
import { gunlukSunucuDenemeleri, gunlukPencereDenemeleri, kullanilamazDenemeleri } from "./hata-gunlugu-denetim.mjs";
import { performansDenemeleri } from "./performans-denetim.mjs";
import { KOK, PORT, HPORT, sonuclar, sonuc, baslik, AG, sunucuAc, sunucuKapat, acikIstemciler } from "./guvenlik-ortak.mjs";
import { httpDenemeleri, wsDenemeleri, onSaniyeSonucu, kimlikDenemeleri, kimlikSonDenemeleri } from "./guvenlik-baglanti.mjs";
import { yetkiDenemeleri, kuruDenemeleri, denemeDenemeleri } from "./guvenlik-yetki.mjs";
import { veriDenemeleri, obsDenemeleri } from "./guvenlik-veri.mjs";
import { gunlukDenemeleri, gorunumDenemeleri } from "./guvenlik-kayit.mjs";
import { agDenemeleri } from "./guvenlik-ag.mjs";
import { yayinDenemeleri } from "./guvenlik-yayin.mjs";
import { sifirlamaDenemeleri } from "./guvenlik-sifirlama.mjs";
import { sonDuzeltmeDenemeleri } from "./guvenlik-son-duzeltmeler.mjs";
import { surumDenemeleri } from "./guvenlik-surum.mjs";
import { yakindaDenemeleri } from "./guvenlik-yakinda.mjs";
import { statikTarama } from "./guvenlik-statik.mjs";
import { paketDenemeleri, klavyeDavranisDenemeleri, klasorDugmeDenemeleri } from "./guvenlik-davranis.mjs";

// ---------------------------------------------------------------- çalıştır
async function ana() {
  console.log("yongastream güvenlik denetimi · geçici veri klasörü, portlar " + PORT + "/" + HPORT + (AG ? ", uzak adres " + AG : ", ev ağı adresi yok (uzak denemeler atlanır)"));
  await sunucuAc();
  try {
    await httpDenemeleri();
    await wsDenemeleri();
    await kimlikDenemeleri();
    await yetkiDenemeleri();
    await kuruDenemeleri();
    await denemeDenemeleri();
    await veriDenemeleri();
    await obsDenemeleri();
    await gunlukDenemeleri();
    await gorunumDenemeleri();
    await kimlikSonDenemeleri();
    await onSaniyeSonucu();
  } catch (h) {
    sonuc("Denetim yarıda kaldı", false, h && h.stack || String(h));
  } finally {
    for (const c of acikIstemciler) c.kapat();
    sunucuKapat();
  }
  await electronDenemeleri({ KOK, sonuc, baslik });
  await gunlukSunucuDenemeleri({ sonuc, baslik, PORT, HPORT });
  await performansDenemeleri({ sonuc, baslik, kisim: "guvenlik", PORT }); // HG 4. parça: özette yasaklı bilgi yok, ağ yok, OBS'e yazılmaz
  await gunlukPencereDenemeleri({ sonuc, baslik });
  await kullanilamazDenemeleri({ sonuc, baslik });
  await klavyeDavranisDenemeleri();
  await klasorDugmeDenemeleri();
  await agDenemeleri({ sonuc, baslik });
  await yayinDenemeleri({ sonuc, baslik });
  await sifirlamaDenemeleri({ sonuc, baslik });
  await sonDuzeltmeDenemeleri({ sonuc, baslik });
  await surumDenemeleri({ sonuc, baslik });
  await yakindaDenemeleri({ sonuc, baslik });
  statikTarama();
  paketDenemeleri();
  const g = sonuclar.filter((s) => s.durum === "gecti").length, k = sonuclar.filter((s) => s.durum === "kaldi"), a = sonuclar.filter((s) => s.durum === "atlandi").length;
  console.log(`\nÖzet: ${g} geçti, ${k.length} kaldı, ${a} atlandı.`);
  if (k.length) { console.log("Kalanlar:"); for (const s of k) console.log(`  ✗ [${s.grup}] ${s.ad}${s.ayrinti ? " — " + s.ayrinti : ""}`); }
  process.exitCode = k.length ? 1 : 0;
}
ana();
