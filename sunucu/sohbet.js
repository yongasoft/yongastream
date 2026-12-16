// Sohbet akışı (iş kartı PB, 2. parça): platformlardan gelen sohbet mesajlarını, baskını, kanal puanı ödülünü ve (4a) takip, abone,
// hediye abone, bağış/bit olaylarını tek akışta
// bilgisayara ve telefonlara gönderir (ekran: arayuz/js/sohbet.js). Platformu adıyla bilmez: olaylar bağlantı çekirdeğinin olay
// katmanından (sunucu/baglantilar.js olayDinle) gelir; orada biçim, boy ve görünmez karakter zaten süzülmüştür. Yeni platform
// (YouTube…) eklenince bu dosya değişmez.
// Program sohbete YAZMAZ: buraya sadece okuma isteği (sohbetIste) gelir, yazma isteği yoktur.
// GÜVENLİK: mesaj metni ve kullanıcı adı güvenilmeyen girdidir. Diske, kayda, yedeğe yazılmaz; sadece bellekte son SON_N satır
// durur (yeni bağlanan cihaz bunları alır). Arayüz metin olarak basar (HTML olarak asla). Alan alan kopyalanır: çekirdeğin olayında
// olmayan bir şey telefona gitmez.
// KİM ALIR: bilgisayar ve şifreli bağlantılı eşleşmiş cihaz (ws.yerel / ws.sifreli); OBS ekran sayfaları, Kilitli rol, bilgisayarın
// kilitlediği cihaz ve "Bu cihaz ne göstersin"de Sohbet'i kapalı cihaz almaz (yonetici.js kilitliMi, bolumAcik); bilgisayarın Sohbet'e
// kilitlediği cihaz (Paneller → cihaz → açılınca Sohbet + sadece bunu; S2) alır. Yönetici parçası
// açılamadıysa sadece bilgisayar alır (varsayılan kapalı).
// YOĞUN SOHBET: gelenler ARALIK ms toplanıp tek mesajla gider; bir gönderimde en çok SON_N satır (fazlası en eskiden atılır).
// Kaynakta da sınır var: çekirdek parça başına saniyede 20 olay geçirir.
// ROZETLER (PB S4): platformun rozet resmi telefona adresiyle gitmez; resim yolunun (resim-yolu.js) "/resim/<anahtar>" adresi gider
// (anahtar sadece bu dosyanın alıcılarına, yani yerel/şifreli cihaza). Parçanın tanıtmadığı kökenden gelen rozet atılır.
// BİLDİRİM (4a): türü olay-bildirim.js'te açık olan satıra "bildir" işareti konur; ekran bunu kısa bildirim olarak da gösterir
// (Sohbet bölümü açık olmasa da). Karar sunucuda verildiği için bütün cihazlar aynı olayı bildirir.
// YAYIN ÖNİZLEMESİ (PB 7): yayını açık platformların gömülü oynatıcı listesi (baglanti-onizleme.js) aynı alıcılara gider ("onizleme"
// mesajı; oynatıcı adresi cihazın bağlandığı sayfa adına göre kurulur). Alamayan cihaza boş liste.
import { wss, gonder } from "./yayin.js";
import { kaynakKoy } from "./yayin-durumu.js";
import { korumali } from "./parca.js";
import { resimAdresi } from "./resim-yolu.js";
import { onizlemeDinle, onizlemeListesi } from "./baglanti-onizleme.js";

export const SOHBET_TURLERI = Object.freeze(["sohbet", "baskin", "odul", "takip", "abone", "hediyeAbone", "bagis"]);
export const SON_N = 100;
export const ARALIK = 250;
const TIPLER = ["sohbetIste", "onizlemeIste"];
const ALANLAR = ["tur", "kaynak", "platform", "kullanici", "anonim", "metin", "baslik", "adet", "tutar", "birim", "zaman"];

// Çekirdeğin (donmuş) olayından ekrana gidecek satır: sadece bilinen alanlar, sırayla numara (arayüz tekrarı ayıklar)
export function sohbetSatiri(o, no) {
  const s = { no };
  for (const a of ALANLAR) if (o[a] !== undefined) s[a] = o[a];
  s.roller = Array.isArray(o.roller) ? o.roller.slice() : [];
  const rozetler = Array.isArray(o.rozetler) ? o.rozetler.map((r) => ({ ad: r.ad, resim: resimAdresi(o.kaynak, r.resim) })).filter((r) => r.resim) : [];
  if (rozetler.length) s.rozetler = rozetler;
  return s;
}

export function sohbetKur({ P }) {
  const son = []; // son SON_N satır (sadece bellek)
  let no = 0, bekleyen = [], zamanlayici = null;

  function alabilir(ws) {
    if (!ws.yetkili || ws.rol === "ekran") return false;
    if (ws.yerel === true) return true;
    if (ws.sifreli !== true || !P.yonetici) return false;
    if (!P.yonetici.bolumAcik(ws, "sohbet")) return false;
    if (!P.yonetici.kilitliMi(ws)) return true;
    const k = ws.cihaz && P.yonetici.kilitBilgisi(ws.cihaz.id);
    return !!(k && k.bolum === "sohbet" && !k.sayfalar.length);
  }
  function gonderBekleyen() {
    zamanlayici = null;
    const yeni = bekleyen; bekleyen = [];
    if (!yeni.length) return;
    const m = { tip: "sohbet", yeni };
    for (const w of wss.clients) if (alabilir(w)) gonder(w, m);
  }
  function olayAl(o) {
    if (!o || !SOHBET_TURLERI.includes(o.tur)) return;
    const s = sohbetSatiri(o, ++no);
    if (P.olayBildirim && P.olayBildirim.acik(o.tur)) s.bildir = true;
    son.push(s); if (son.length > SON_N) son.shift();
    bekleyen.push(s); if (bekleyen.length > SON_N) bekleyen.shift();
    if (!zamanlayici) zamanlayici = setTimeout(korumali("sohbet", gonderBekleyen), ARALIK);
  }
  if (P.baglantilar && typeof P.baglantilar.olayDinle === "function") P.baglantilar.olayDinle(olayAl);

  // Bütün liste (girişte ve bölüm açılınca). Alamayan cihaza boş liste gider: ekranında eski satır kalmaz.
  function hepsiGonder(ws) { gonder(ws, { tip: "sohbet", hepsi: alabilir(ws) ? son : [] }); }
  function onizlemeGonder(ws) { gonder(ws, { tip: "onizleme", liste: alabilir(ws) ? onizlemeListesi(ws.sayfaAdi) : [] }); }
  onizlemeDinle(korumali("sohbet", () => { for (const w of wss.clients) if (alabilir(w)) onizlemeGonder(w); }));
  function mesaj(ws, m) {
    if (!ws.yetkili || ws.rol === "ekran") return;
    if (m.tip === "sohbetIste") {
      // acik: bu cihaz şu an Sohbet'e bakıyor mu (yayın yokken YouTube araması buna bağlı; kart YD E4). "false" sadece bildirir.
      if (typeof m.acik === "boolean") ws.sohbetAcik = m.acik && !ws.deneme && alabilir(ws);
      if (m.acik !== false) hepsiGonder(ws);
    }
    if (m.tip === "onizlemeIste") onizlemeGonder(ws);
  }
  kaynakKoy("sohbet", () => [...wss.clients].some((w) => w.sohbetAcik === true && w.readyState === w.OPEN && alabilir(w)));
  function cihazGirdi(ws) { if (alabilir(ws)) { hepsiGonder(ws); onizlemeGonder(ws); } }
  return { TIPLER, mesaj, cihazGirdi, alabilir };
}
