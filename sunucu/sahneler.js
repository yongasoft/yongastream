// Sahneler parçası: sahne şablonları (Kolay seviye: hazır düzen + birkaç soru → OBS'te yeni sahne) ve kamera konumu düğmesi
// (kamerayı yayındaki sahnede hazır yerlere taşır; tetikleme sadece bilgisayar ya da şifreli bağlantı).
//
// Güvenlik ve yapı:
//   - Düzenler ve yerler burada SABİT liste (DUZENLER). Telefondan/arayüzden sadece düzenin kimliği, sahnenin adı ve her kutuya
//     seçilen OBS kaynağının kimliği gelir; konum/boyut sunucuda OBS'in tuval çözünürlüğünden hesaplanır.
//   - Şablon bilgisi okuma ve sahne oluşturma sadece bilgisayarın kendisinden (ws.yerel). Reddedilen istek kayda yazılır.
//   - Kullanıcının var olan sahneleri değişmez: sadece yeni sahne açılır; aynı adla sahne varsa yeni ad önerilir.
//   - Kameralar yeni giriş olarak açılmaz, var olan girişin sahne öğesi olarak eklenir. Yeni giriş sadece programın kendi ekranları
//     (kamera çerçevesi, kayan bant, sosyal bant; yoksa) ve istenirse yeni ekran yakalama için açılır.
//   - Kendi şablonu (Lego seviyesi, iş kartı K): kullanıcı tuvale kutu dizer, ad verip kaydeder. Aynı kutu biçimi ({ x, y, w, h }
//     tuvalin oranı, tur, doldur); kutular kullanıcıdan gelir ve kutuDogrula'dan geçer (tuval dışı, eksi/sıfır boyut, sayı olmayan
//     değer, bilinmeyen tür ya da alan, fazla kutu reddedilir). Şablonlar veri/sahne-sablonlari.json'da (yedeğe kendiliğinden girer).
//     Yazma ve silme sadece bilgisayar ya da Sahip (tanimYazabilir); liste bu cihazlara aynı anda gider.
//   - Kendi şablonundan sahne: bilgisayar hazır şablondaki gibi her kutuya kaynak seçer. Sahip telefon sadece şablonun kimliğini ve
//     sahnenin adını yollar; kaynaklar sunucuda seçilir (Kameralarım, sonra OBS'teki kameralar; ekran yakalama; resim), başka alan yok sayılır.
import fs from "node:fs";
import path from "node:path";
import { kayit } from "./kayit.js";
import { ayar, ortakAl, VERI } from "./ayarlar.js";
import { wss, gonder } from "./yayin.js";
import { tanimYazabilir } from "./roller.js";
import { veriDosyasi } from "./veri-dosyasi.js";
import { sahneTarifKaynagiKaydet, tanimlar, yayinEkranlari, ekranAdresi } from "./ekran-tanimlari.js";

import { dilHatasi, hataYazisi, T } from "./dil.js";
import { programDili } from "./program-dili.js";
import { obsAd, obsAdTuru } from "./obs-adlari.js";
// Kutular tuvalin oranı (0–1). tur: "kamera" | "ekran" (sadece önerilen kaynak; her kutuya her video kaynağı seçilebilir).
// doldur: görüntü kutunun oranına göre ortadan kırpılır (podcast). Kutular 16:9 tuvalde 16:9 olacak şekilde seçildi.
export const DUZENLER = [
  { id: "tek", ad: "Tek kamera", kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "kamera" }] }, // dil-tr
  { id: "yanyana", ad: "Yan yana 2", kutular: [{ x: 0.01, y: 0.2575, w: 0.485, h: 0.485, tur: "kamera" }, { x: 0.505, y: 0.2575, w: 0.485, h: 0.485, tur: "kamera" }] }, // dil-tr
  { id: "dort", ad: "4'e böl", kutular: [{ x: 0, y: 0, w: 0.5, h: 0.5, tur: "kamera" }, { x: 0.5, y: 0, w: 0.5, h: 0.5, tur: "kamera" }, // dil-tr
    { x: 0, y: 0.5, w: 0.5, h: 0.5, tur: "kamera" }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5, tur: "kamera" }] },
  { id: "kose", ad: "Köşede küçük kamera", kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "kamera" }, { x: 0.72, y: 0.7, w: 0.25, h: 0.25, tur: "kamera" }] }, // dil-tr
  { id: "podcast", ad: "Podcast 2 kişi", kutular: [{ x: 0, y: 0, w: 0.5, h: 1, tur: "kamera", doldur: true }, { x: 0.5, y: 0, w: 0.5, h: 1, tur: "kamera", doldur: true }] }, // dil-tr
  { id: "ekranKamera", ad: "Ekran + köşede kamera", kutular: [{ x: 0, y: 0, w: 1, h: 1, tur: "ekran" }, { x: 0.72, y: 0.7, w: 0.25, h: 0.25, tur: "kamera" }] }, // dil-tr
];
// Kamera konumu düğmesinin hazır yerleri (tuvalin oranı). Telefon sadece düğme kimliğini yollar; yer bu listeden seçilir.
// Arayüzdeki KAMERA_KONUMLARI sadece çizim içindir (adlar ve şema), asıl liste burası.
export const KONUMLAR = [
  { id: "solAlt", ad: "Sol alt", x: 0.03, y: 0.7, w: 0.25, h: 0.25 }, // dil-tr
  { id: "sagAlt", ad: "Sağ alt", x: 0.72, y: 0.7, w: 0.25, h: 0.25 }, // dil-tr
  { id: "solUst", ad: "Sol üst", x: 0.03, y: 0.05, w: 0.25, h: 0.25 }, // dil-tr
  { id: "sagUst", ad: "Sağ üst", x: 0.72, y: 0.05, w: 0.25, h: 0.25 }, // dil-tr
  { id: "orta", ad: "Ortada büyük", x: 0.15, y: 0.15, w: 0.7, h: 0.7 }, // dil-tr
  { id: "tam", ad: "Tam ekran", x: 0, y: 0, w: 1, h: 1 },
];
const EN_COK_SANIYE = 4; // bağlantı başına saniyede en çok taşıma isteği
const LOGO_YERI = { x: 0.86, y: 0.04, w: 0.11, h: 0.15 }; // sağ üst, kutunun sağ üstüne yaslanır
// Ses girişleri video kutusuna konmaz (türün sürümsüz adının başı)
const SES_GIRISI = /^(wasapi_|coreaudio|pulse_|alsa_|jack_|sndio|oss_|audio_)/;
const RENK = /^#[0-9a-f]{6}$/i;

// Kullanıcıdan gelen ad (sahne, şablon, etiket) güvenilmeyen yazı: denetim karakterleri ve yön çeviren görünmez karakterler süzülür,
// boşluk tekleşir; boy karakter sayılarak kesilir (kod birimiyle kesmek sınırdaki emojiyi ikiye bölerdi)
function temizAd(v, uzunluk) {
  const t = String(v || "").replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩﻿]/g, "").replace(/\s+/g, " ").trim();
  return [...t].slice(0, uzunluk).join("").trim();
}
function videoGirisi(g) {
  const tur = String(g.unversionedInputKind || g.inputKind || "");
  return !SES_GIRISI.test(tur) && !g.inputName.startsWith("yongastream · ") && obsAdTuru(g.inputName) !== "ses";
}
// Kutu türleri: kamera, ekran (yakalama), resim: OBS'teki bir görüntü kaynağı (tür sadece öneridir); kayan: programın kayan bandı
// (kutu boyunda tarayıcı kaynağı); sosyal: programın sosyal bandı (tuval boyunda sayfa kutuya sığdırılır);
// sayac / yayinEkrani (iş kartı FK): bir sayacın ya da Ekranlar bölümündeki bir yayın ekranının (Başlıyor, Mola, kullanıcının kendi
// ekranları) sayfası; kutu hangisi olduğunu kimlikle tutar (hedef). Kaydederken kimlik var olan sayaç/ekran olmalı; sonradan silinirse
// sahne kurulurken o kutu atlanır ve sayısı cevapta döner. Adres her zaman kendi yerel adresimiz (ekran-tanimlari.js).
export const KUTU_TURLERI = ["kamera", "ekran", "resim", "kayan", "sosyal", "sayac", "yayinEkrani"];
const PROGRAM_KUTUSU = new Set(["kayan", "sosyal", "sayac", "yayinEkrani"]);
const HEDEFLI = new Set(["sayac", "yayinEkrani"]);
const HEDEF = /^[A-Za-z0-9_-]{1,40}$/;
const KUTU_ALANLARI = new Set(["x", "y", "w", "h", "tur", "doldur", "hedef"]);
const EN_KUCUK = 0.02, EN_COK_KUTU = 12, EN_COK_SABLON = 30, SABLON_AD = 40, SABLON_SANIYE = 5;
const KURMA_MS = 15000; // sahne kurarken OBS cevap vermezse kilit bu süre sonra açılır
const TELEFON_SAHNE_MS = 3000; // telefon (Sahip) cihaz başına en çok bu aralıkla bir sahne kurdurabilir
const KIMLIK = /^[A-Za-z0-9_-]{1,24}$/;
// Telefondan kurulan sahnede kaynak önerisi (arayüzdeki KAMERA_TURLERI / EKRAN_TURLERI ile aynı)
const KAMERA_TURLERI = ["dshow_input", "av_capture_input", "macos-avcapture", "v4l2_input", "droidcam_obs", "ndi_source"];
const EKRAN_TURLERI = ["monitor_capture", "window_capture", "game_capture", "screen_capture", "xshm_input", "pipewire-desktop-capture-source"];

// Hazır düzenlerin ve kullanıcıdan gelen kutunun tek kapısı. Düzeltmez, reddeder: düz nesne değilse, bilinmeyen alan varsa (__proto__,
// constructor dahil), değer sonlu sayı değilse, tuvalin dışına taşıyorsa, eksi/çok küçükse, tür listede yoksa.
export function kutuDogrula(k) {
  if (!k || typeof k !== "object" || Array.isArray(k) || Object.getPrototypeOf(k) !== Object.prototype) throw dilHatasi("sunucu.sahneler.kutuBozuk");
  if (Object.keys(k).some((a) => !KUTU_ALANLARI.has(a))) throw dilHatasi("sunucu.sahneler.kutuBozuk");
  const sayi = (v) => { if (typeof v !== "number" || !Number.isFinite(v)) throw dilHatasi("sunucu.sahneler.kutuBozuk"); return Math.round(v * 10000) / 10000; };
  const x = sayi(k.x), y = sayi(k.y), w = sayi(k.w), h = sayi(k.h);
  if (x < 0 || y < 0 || w < 0 || h < 0 || x + w > 1.0001 || y + h > 1.0001) throw dilHatasi("sunucu.sahneler.kutuTuvalDisinda");
  if (w < EN_KUCUK || h < EN_KUCUK) throw dilHatasi("sunucu.sahneler.kutuCokKucuk");
  if (!KUTU_TURLERI.includes(k.tur)) throw dilHatasi("sunucu.sahneler.kutuTuruBilinmiyor");
  if (k.doldur !== undefined && typeof k.doldur !== "boolean") throw dilHatasi("sunucu.sahneler.kutuBozuk");
  // Sayaç / yayın ekranı kutusu kimlikle gelir; öbür türlerde kimlik alanı olmaz (eski şablonlar aynen geçer)
  if (HEDEFLI.has(k.tur) ? typeof k.hedef !== "string" || !HEDEF.test(k.hedef) : k.hedef !== undefined) throw dilHatasi("sunucu.sahneler.kutuBozuk");
  const temiz = { x, y, w: Math.min(w, 1 - x), h: Math.min(h, 1 - y), tur: k.tur, doldur: k.doldur === true };
  if (HEDEFLI.has(k.tur)) temiz.hedef = k.hedef;
  return temiz;
}
// Kutunun gösterdiği sayaç / yayın ekranı şu an var mı (ekran-tanimlari.js); varsa { ad, url }
function hedefBul(k) {
  if (k.tur === "sayac") { const t = tanimlar("sayac").find((x) => x.id === k.hedef); return t ? { ad: t.ad, url: ekranAdresi("sayac", t.id) } : null; }
  const e = yayinEkranlari().find((x) => x.id === k.hedef);
  return e ? { ad: e.ad, url: `http://localhost:${ayar.port}/mevcut/mola_ekrani.html?ekran=${encodeURIComponent(e.id)}` } : null;
}
// Şablon adı: temizAd'ın süzgeci, boy sınırlı. Arayüz adı her yerde textContent ile basar.
function sablonAdi(v) { return temizAd(v, SABLON_AD); }
// Kendi şablonu: { id, ad, kutular }. Döner: temiz kopya; bozuksa hata.
function sablonDogrula(s) {
  if (!s || typeof s !== "object" || Array.isArray(s) || Object.getPrototypeOf(s) !== Object.prototype) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  if (Object.keys(s).some((a) => !["id", "ad", "kutular"].includes(a))) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const ad = sablonAdi(s.ad);
  if (!ad) throw dilHatasi("sunucu.sahneler.sablonaBirAdVer");
  if (!Array.isArray(s.kutular) || !s.kutular.length) throw dilHatasi("sunucu.sahneler.enAzBirKutu");
  if (s.kutular.length > EN_COK_KUTU) throw dilHatasi("sunucu.sahneler.enFazlaKutu", { n: EN_COK_KUTU });
  const id = s.id === undefined ? "" : String(s.id);
  if (id && !KIMLIK.test(id)) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  return { id, ad, kutular: s.kutular.map(kutuDogrula) };
}
const SABLON_DOSYA = path.join(VERI, "sahne-sablonlari.json"), SABLON_ESKI = path.join(VERI, "sahne-sablonlari.eski.json");
function sablonOku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !Array.isArray(o.liste)) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const liste = [];
  for (const s of o.liste.slice(0, EN_COK_SABLON)) {
    try { const t = sablonDogrula(s); if (t.id && !liste.some((x) => x.id === t.id)) liste.push(t); }
    catch (h) { kayit.uyari("[sahneler] Bozuk sahne şablonu yok sayıldı", h.message); }
  }
  return { surum: Number(o.surum) || 0, liste };
}

// Sahne tarifleri (iş kartı FK): Sahneler bölümünden kurulan her sahnenin tarifi; "OBS'e hepsini gönder" OBS'te olmayan tarifli
// sahneyi aynı yoldan (planKur → obs.sahneKur) yeniden kurar, OBS'te aynı adla varsa dokunmaz. Tarif sahne kurulunca yazılır (kurma
// izni = yazma izni: bilgisayar ya da Sahip); okununca tarifDogrula'dan geçer. veri/sahne-tarifleri.json (yedeğe kendiliğinden girer).
// Kaynaklar kimlik + ad + tür olarak tutulur: yeni OBS'te kimlik değişir, aynı ad ve türdeki giriş kullanılır. Ad, OBS'teki giriş adıdır
// (pencere başlığı değil). Tarifi olmayan eski sahneler için tarif uydurulmaz.
const TARIF_DOSYA = path.join(VERI, "sahne-tarifleri.json"), TARIF_ESKI = path.join(VERI, "sahne-tarifleri.eski.json");
const EN_COK_TARIF = 100;
function tarifKaynagi(k) {
  if (k === "" || k === "yeniEkran") return k;
  if (!k || typeof k !== "object" || Array.isArray(k)) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const u = String(k.u || ""), ad = String(k.ad || "").slice(0, 256), tur = String(k.tur || "").slice(0, 64);
  if (!/^[A-Za-z0-9-]{1,64}$/.test(u) || !ad) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  return { u, ad, tur };
}
function tarifDogrula(t) {
  if (!t || typeof t !== "object" || Array.isArray(t)) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const ad = temizAd(t.ad, 60);
  if (!ad || ad.startsWith("yongastream · ")) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  if (!Array.isArray(t.kutular) || !t.kutular.length || t.kutular.length > EN_COK_KUTU) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const kutular = t.kutular.map(kutuDogrula);
  if (!Array.isArray(t.kaynaklar) || t.kaynaklar.length !== kutular.length) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const kaynaklar = t.kaynaklar.map(tarifKaynagi);
  const c = t.cerceve && typeof t.cerceve === "object" ? t.cerceve : {};
  return { ad, kaynak: temizAd(t.kaynak, SABLON_AD), kutular, kaynaklar,
    cerceve: { acik: c.acik === true, renk: RENK.test(c.renk) ? c.renk : "#53fc18", kalinlik: Math.max(1, Math.min(20, Math.round(Number(c.kalinlik)) || 6)),
      kose: Math.max(0, Math.min(60, Math.round(Number(c.kose)) || 0)), etiket: c.etiket === true },
    logo: t.logo ? tarifKaynagi(t.logo) : null, sosyalBant: t.sosyalBant === true, kayanBant: t.kayanBant === true };
}
function tarifOku(dosya) {
  const o = JSON.parse(fs.readFileSync(dosya, "utf8"));
  if (!o || typeof o !== "object" || !Array.isArray(o.liste)) throw dilHatasi("sunucu.sahneler.sablonBozuk");
  const liste = [];
  for (const t of o.liste.slice(0, EN_COK_TARIF)) {
    try { const x = tarifDogrula(t); if (!liste.some((y) => y.ad === x.ad)) liste.push(x); }
    catch (h) { kayit.uyari("[sahneler] Bozuk sahne tarifi yok sayıldı", h.message); }
  }
  return { surum: Number(o.surum) || 0, liste };
}

export function sahnelerKur({ obs }) {
  function reddet(ws, tip) {
    kayit.uyari("Bilgisayar dışından gelen sahne isteği reddedildi", `${tip}: ${ws.cihaz && ws.cihaz.ad} (${ws.adres})`);
  }

  // ---------- KENDİ ŞABLONLARI ----------
  let sablonlar = { surum: 0, liste: [] };
  const dosya = veriDosyasi({ dosya: SABLON_DOSYA, eski: SABLON_ESKI, etiket: "sahneler", oku: sablonOku,
    geriYazi: "Sahne şablonları yedekten geri yüklendi", bosYazi: "sahne şablonları boş başlıyor" });
  if (dosya.veri) sablonlar = dosya.veri;
  const sablonMesaji = () => ({ tip: "sahneSablonlari", liste: sablonlar.liste, surum: sablonlar.surum });
  // Liste şablonu kullanabilen cihazlara gider (bilgisayar ve Sahip); Normal ve Kilitli onunla bir şey yapamaz
  function sablonBildir() { for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran" && tanimYazabilir(w)) gonder(w, sablonMesaji()); }
  function cihazGirdi(ws) { if (tanimYazabilir(ws)) gonder(ws, sablonMesaji()); }
  // Rol değişince (baglanti.js rolDegistir): yetkisi kalkan cihazdaki liste geri çekilir (boş liste), yetki gelene liste gider
  function rolDegisti(ws) { gonder(ws, tanimYazabilir(ws) ? sablonMesaji() : { tip: "sahneSablonlari", liste: [], surum: sablonlar.surum }); }
  const sablonSiklik = new WeakMap();
  // m: { tip: "sahneSablonKaydet", sablon: { id?, ad, kutular } } | { tip: "sahneSablonSil", id }. Cevap: sahneSablonSonuc { istek, ok, id }
  function sablonMesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    const cevap = (x) => gonder(ws, { tip: "sahneSablonSonuc", istek, ...x });
    if (!tanimYazabilir(ws)) {
      kayit.uyari("Tanım yetkisi olmayan cihazdan gelen sahne şablonu isteği reddedildi", `${m.tip}: ${ws.cihaz && ws.cihaz.ad} (${ws.adres})`);
      return cevap({ ok: false, hata: T(ws, "sunucu.sahneler.c.yetki") });
    }
    const simdi = Date.now(), s = sablonSiklik.get(ws) || { t: simdi, n: 0 };
    if (simdi - s.t > 1000) { s.t = simdi; s.n = 0; }
    sablonSiklik.set(ws, s);
    if (++s.n > SABLON_SANIYE) return cevap({ ok: false, hata: T(ws, "sunucu.sahneler.cokHizliBasildiBir") });
    const onceki = sablonlar;
    let id;
    try {
      if (m.tip === "sahneSablonSil") {
        id = String(m.id || "");
        if (!sablonlar.liste.some((x) => x.id === id)) throw dilHatasi("sunucu.sahneler.sablonBulunamadi");
        sablonlar = { surum: sablonlar.surum + 1, liste: sablonlar.liste.filter((x) => x.id !== id) };
      } else {
        const t = sablonDogrula(m.sablon);
        if (t.kutular.some((k) => HEDEFLI.has(k.tur) && !hedefBul(k))) throw dilHatasi("sunucu.sahneler.kutununEkraniYok");
        const var_ = t.id && sablonlar.liste.some((x) => x.id === t.id);
        if (!var_) {
          if (sablonlar.liste.length >= EN_COK_SABLON) throw dilHatasi("sunucu.sahneler.enFazlaSablon", { n: EN_COK_SABLON });
          do t.id = "s" + Math.random().toString(36).slice(2, 10); while (sablonlar.liste.some((x) => x.id === t.id));
        }
        id = t.id;
        sablonlar = { surum: sablonlar.surum + 1, liste: var_ ? sablonlar.liste.map((x) => (x.id === t.id ? t : x)) : sablonlar.liste.concat([t]) };
      }
    } catch (h) { return cevap({ ok: false, hata: hataYazisi(ws, h) }); }
    try { dosya.yaz(sablonlar); } catch (h) {
      sablonlar = onceki;
      kayit.hata("[sahneler] Sahne şablonları kaydedilemedi", h.message);
      return cevap({ ok: false, hata: T(ws, "sunucu.kaydedilemedi", { hata: hataYazisi(ws, h) }) });
    }
    kayit.bilgi(m.tip === "sahneSablonSil" ? "Sahne şablonu silindi" : "Sahne şablonu kaydedildi", `${sablonlar.liste.length} şablon (${ws.yerel ? "bilgisayar" : ws.cihaz && ws.cihaz.ad})`);
    cevap({ ok: true, id });
    sablonBildir();
  }

  // ---------- SAHNE TARİFLERİ ("OBS'e hepsini gönder", iş kartı FK) ----------
  let tarifler = { surum: 0, liste: [] };
  const tarifDosyasi = veriDosyasi({ dosya: TARIF_DOSYA, eski: TARIF_ESKI, etiket: "sahne-tarifleri", oku: tarifOku,
    geriYazi: "Sahne tarifleri yedekten geri yüklendi", bosYazi: "sahne tarifleri boş başlıyor" });
  if (tarifDosyasi.veri) tarifler = tarifDosyasi.veri;
  // Sahne kurulunca: tarif aynı adla varsa yerine yazılır (o adla OBS'te sahne yoktu, yenisi kuruldu). Yazılamazsa sahne yine kurulmuştur.
  function tarifSakla({ ad, kaynak, kutular, secim, video, cerceve, logoUuid, sosyalBant, kayanBant }) {
    const kay = (u) => { if (!u || u === "yeniEkran") return u || ""; const g = video.find((x) => x.inputUuid === u); return g ? { u, ad: g.inputName, tur: String(g.inputKind || "") } : ""; };
    try {
      const t = tarifDogrula({ ad, kaynak, kutular, kaynaklar: secim.map(kay), cerceve, logo: logoUuid ? kay(logoUuid) || null : null, sosyalBant, kayanBant });
      const liste = tarifler.liste.filter((x) => x.ad !== t.ad).concat([t]).slice(-EN_COK_TARIF);
      const onceki = tarifler;
      tarifler = { surum: tarifler.surum + 1, liste };
      try { tarifDosyasi.yaz(tarifler); } catch (h) { tarifler = onceki; throw h; }
      return true;
    } catch (h) { kayit.uyari("[sahneler] Sahne tarifi saklanamadı", h.message); return false; }
  }
  // Tarifteki kaynakları bu OBS'te bulur: önce kimlik, yoksa aynı ad ve tür. Döner: { secim, logoUuid } ya da bulunamayan varsa null.
  function tarifCoz(t, inputs) {
    const video = inputs.filter(videoGirisi);
    const bul = (k) => {
      if (k === "" || k === "yeniEkran") return k;
      const g = video.find((x) => x.inputUuid === k.u) || video.find((x) => x.inputName === k.ad && String(x.inputKind || "") === k.tur);
      return g ? g.inputUuid : null;
    };
    const secim = t.kaynaklar.map(bul);
    if (secim.some((u) => u === null)) return null;
    const logoUuid = t.logo ? bul(t.logo) : "";
    if (logoUuid === null) return null;
    return { secim, logoUuid };
  }
  // "OBS'e hepsini gönder" onaylanınca: tarifli sahneyi kurar (kilit ve 15 sn sınırı olustur ile aynı). Var olan sahneye dokunmaz:
  // obs.sahneKur aynı adlı sahne varsa hiçbir şey yazmadan hata verir.
  async function tarifKur(t) {
    if (kilit) throw dilHatasi("sunucu.sahneler.c.suruyor");
    const benim = {};
    kilit = benim;
    let zaman;
    try {
      const is = (async () => {
        const { inputs } = await obs.obs.call("GetInputList");
        const { baseWidth: W, baseHeight: H } = await obs.obs.call("GetVideoSettings");
        const coz = tarifCoz(t, inputs);
        if (!coz) throw dilHatasi("sunucu.sahneler.tarifKaynagiYok", { ad: t.ad });
        const ekranTuru = coz.secim.includes("yeniEkran") ? await obs.ekranYakalamaTuru() : "";
        if (coz.secim.includes("yeniEkran") && !ekranTuru) throw dilHatasi("sunucu.sahneler.obsTeEkranYakalama");
        const plan = planKur({ ad: t.ad, kutular: t.kutular, secim: coz.secim, cerceve: t.cerceve, logoUuid: coz.logoUuid, sosyalBant: t.sosyalBant, kayanBant: t.kayanBant },
          inputs.filter(videoGirisi), W, H, ekranTuru);
        return await obs.sahneKur(plan);
      })();
      const s = await Promise.race([is, new Promise((_, red) => { zaman = setTimeout(() => red(dilHatasi("sunucu.obs.obs15SnIcinde")), KURMA_MS); })]);
      kayit.bilgi("OBS'e hepsini gönder: tarifli sahne kuruldu", s.sahneAdi);
      return s;
    } finally { clearTimeout(zaman); if (kilit === benim) kilit = null; }
  }
  sahneTarifKaynagiKaydet({ liste: () => tarifler.liste, coz: tarifCoz, kur: tarifKur });

  // Telefondan kurulan sahnede her kutunun kaynağı (bilgisayardaki arayüzün sahneVarsayilanlar'ı gibi): kamera kutularına sırayla
  // Kameralarım'daki, sonra OBS'teki kameralar; ekran kutusuna ekran yakalama (yoksa yeni); resim kutusuna OBS'teki ilk resim.
  // Bulunamayan kutu "" döner (olustur onu sunucu.sahneler.herKutuIcinBir hatasıyla reddeder).
  function kendiligindenSec(kutular, video, ekranVar) {
    const tur = (g) => String(g.unversionedInputKind || g.inputKind || "");
    const kam = [];
    for (const k of (ortakAl().V || {}).kameralar || []) if (video.some((g) => g.inputUuid === k.kaynakUuid) && !kam.includes(k.kaynakUuid)) kam.push(k.kaynakUuid);
    for (const g of video) if (KAMERA_TURLERI.includes(tur(g)) && !kam.includes(g.inputUuid)) kam.push(g.inputUuid);
    const ekran = video.find((g) => EKRAN_TURLERI.includes(tur(g))), resim = video.find((g) => /^image_source/.test(tur(g)));
    let ki = 0;
    return kutular.map((b) => {
      if (PROGRAM_KUTUSU.has(b.tur)) return "";
      if (b.tur === "ekran") return ekran ? ekran.inputUuid : ekranVar ? "yeniEkran" : "";
      if (b.tur === "resim") return resim ? resim.inputUuid : "";
      const u = kam.length ? kam[Math.min(ki, kam.length - 1)] : ""; ki++; return u;
    });
  }
  // Önerilen ad: "Sahne", "Sahne 2", "Sahne 3"…
  function adOner(ad) {
    const var_ = new Set(obs.durum.sahneler || []);
    let a = ad, i = 2;
    while (var_.has(a)) a = ad + " " + i++;
    return a;
  }

  // Bilgisayardaki "Yeni sahne" penceresi için: düzenler, tuval, OBS'teki video kaynakları ve resimler (logo).
  // istek: arayüzün istek numarası, cevapta aynen döner (geç gelen cevap yeni isteğin yerine geçmesin)
  async function bilgi(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    if (!obs.bagli) return gonder(ws, { tip: "sahneBilgi", istek, hata: T(ws, "sunucu.sahneler.c.obsYok") });
    try {
      const { inputs } = await obs.obs.call("GetInputList");
      const { baseWidth, baseHeight } = await obs.obs.call("GetVideoSettings");
      const video = inputs.filter(videoGirisi).map((g) => ({ uuid: g.inputUuid, ad: g.inputName, tur: g.inputKind }));
      gonder(ws, { tip: "sahneBilgi", istek, duzenler: DUZENLER, tuval: { g: baseWidth, y: baseHeight }, kaynaklar: video,
        logolar: video.filter((g) => /^image_source/.test(g.tur)), ekranYakalama: !!(await obs.ekranYakalamaTuru().catch(() => "")) });
    } catch (h) { gonder(ws, { tip: "sahneBilgi", istek, hata: hataYazisi(ws, h) }); }
  }

  // Sahnenin OBS'e gidecek planı: şablondan "Yeni sahne" (olustur) ve "OBS'e hepsini gönder" (tarifli sahne) aynı yoldan kurar.
  // t: { ad, kutular (kutuDogrula'dan geçmiş), secim: [uuid | "yeniEkran" | ""], cerceve, logoUuid, sosyalBant, kayanBant }
  // video: OBS'teki görüntü girişleri; W, H: tuval; ekranTuru: yeni ekran yakalamanın OBS türü. Döner: obs.sahneKur planı
  // (+ cerceveAyar: tarife yazılacak temiz çerçeve ayarı).
  function planKur(t, video, W, H, ekranTuru) {
    const { ad, kutular, secim } = t;
    const px = (r) => ({ x: r.x * W, y: r.y * H, w: r.w * W, h: r.h * H });
    const kameralar = (ortakAl().V || {}).kameralar || [];
    const kok = `http://localhost:${ayar.port}/mevcut/`;

    let atlanan = 0;
    const planKutular = kutular.map((k, i) => {
      const u = secim[i];
      // Sayaç / yayın ekranı: tuval boyunda sayfa kutuya sığar (sosyal bant gibi); ekran silinmişse kutu atlanır
      if (HEDEFLI.has(k.tur)) {
        const h = hedefBul(k);
        if (!h) { atlanan++; return null; }
        return { r: px(k), tarayici: { ad: "yongastream · " + temizAd(h.ad, 40) + " · " + ad, url: h.url, en: 1920, boy: 1080 } };
      }
      // Programın kendi ekranı: kayan bant kutu boyunda açılır (sayfa kendini boya göre çizer); sosyal bant tuval boyunda açılıp kutuya sığar
      if (k.tur === "kayan") return { r: px(k), tarayici: { ad: obsAd("kayan") + " · " + ad, url: kok + "kayan_bant.html?ekran=kayan", en: Math.max(2, Math.round(k.w * W)), boy: Math.max(2, Math.round(k.h * H)), ekAyar: { fps_custom: true, fps: 60 } } };
      if (k.tur === "sosyal") return { r: px(k), tarayici: { ad: obsAd("bant") + " · " + ad, url: kok + "sosyal_bant.html?ekran=bant", en: 1920, boy: 1080 } };
      if (u === "yeniEkran") return { r: px(k), yeniEkran: ekranTuru, doldur: k.doldur };
      if (!video.some((g) => g.inputUuid === u)) throw new Error((i + 1) + ". kutunun kaynağı OBS'te bulunamadı ya da görüntü kaynağı değil");
      return { r: px(k), kaynakUuid: u, doldur: k.doldur };
    }).filter(Boolean);

    // Kamera çerçevesi: tam tuvali kaplamayan kamera kutularına (tam ekrandaki kameranın kenarı tuvalin kenarıdır)
    const c = t.cerceve && typeof t.cerceve === "object" ? t.cerceve : {};
    const cerceveler = [];
    const renk = RENK.test(c.renk) ? c.renk.slice(1).toLowerCase() : "53fc18";
    const kalinlik = Math.max(1, Math.min(20, Math.round(Number(c.kalinlik)) || 6));
    const kose = Math.max(0, Math.min(60, Math.round(Number(c.kose)) || 0));
    const cerceveAyar = { acik: c.acik === true, renk: "#" + renk, kalinlik, kose, etiket: c.etiket === true };
    if (c.acik === true) {
      kutular.forEach((k, i) => {
        if (k.tur !== "kamera" || (k.w >= 1 && k.h >= 1)) return;
        let etiket = "";
        if (c.etiket === true) {
          const u = secim[i], kam = kameralar.find((x) => x.kaynakUuid === u), g = video.find((x) => x.inputUuid === u);
          etiket = temizAd(kam ? kam.ad : g ? g.inputName : "", 30);
        }
        const q = new URLSearchParams({ ekran: "cerceve", r: renk, k: String(kalinlik), c: String(kose) });
        if (etiket) q.set("e", etiket);
        cerceveler.push({ ad: "yongastream · " + T(programDili(), "sunucu.obsAd.cerceve") + " · " + ad + " · " + (i + 1), url: `http://localhost:${ayar.port}/mevcut/cerceve.html?${q}`, r: px(k) }); // dil-tr
      });
    }

    let logo = null;
    if (t.logoUuid) {
      const g = video.find((x) => x.inputUuid === String(t.logoUuid));
      if (!g) throw dilHatasi("sunucu.sahneler.logoObsTeBulunamadi");
      logo = { kaynakUuid: g.inputUuid, r: px(LOGO_YERI) };
    }
    const ustler = [];
    if (t.sosyalBant === true) ustler.push({ ad: obsAd("bant"), url: `http://localhost:${ayar.port}/mevcut/sosyal_bant.html?ekran=bant` });
    if (t.kayanBant === true) ustler.push({ ad: obsAd("kayan"), url: `http://localhost:${ayar.port}/mevcut/kayan_bant.html?ekran=kayan`, ekAyar: { fps_custom: true, fps: 60 } });

    return { ad, W, H, kutular: planKutular, cerceveler, logo, ustler, cerceveAyar, atlanan };
  }

  // m: { duzen | sablon (kendi şablonunun kimliği), ad, kaynaklar: [uuid | "yeniEkran" | "" (programın kendi ekranı)],
  //      cerceve: { acik, renk, kalinlik, kose, etiket }, kayanBant, sosyalBant, logoUuid }
  // kendiliginden: telefondan (Sahip) gelen istek: sadece { sablon, ad } okunur, kaynaklar sunucuda seçilir
  // Aynı anda tek sahne kurulur (kilit). OBS hiç cevap vermezse kilit KURMA_MS sonra açılır ve isteyen "OBS cevap vermedi" alır
  // (obs-esitle.js'teki 15 sn kalıbı); geç biten eski iş yeni kilide dokunmaz, cevabı bir kez gider.
  let kilit = null;
  async function olustur(ws, m, kendiliginden) {
    let cevaplandi = false;
    const cevap = (x) => { if (cevaplandi) return; cevaplandi = true; gonder(ws, { tip: "sahneOlusturSonuc", ...x }); };
    if (kilit) return cevap({ ok: false, hata: T(ws, "sunucu.sahneler.c.suruyor") });
    const benim = {};
    kilit = benim;
    const zaman = setTimeout(() => {
      if (kilit === benim) kilit = null;
      kayit.uyari("Şablondan sahne kurulurken OBS 15 sn içinde cevap vermedi", temizAd(m.ad, 60));
      cevap({ ok: false, hata: T(ws, "sunucu.obs.obs15SnIcinde") });
    }, KURMA_MS);
    try {
      if (!obs.bagli) throw dilHatasi("sunucu.sahneler.obsEBagliDegil");
      const kendi = m.sablon !== undefined;
      const duzen = kendi ? sablonlar.liste.find((d) => d.id === String(m.sablon)) : DUZENLER.find((d) => d.id === m.duzen);
      if (!duzen) throw dilHatasi(kendi ? "sunucu.sahneler.sablonBulunamadi" : "sunucu.sahneler.duzenBulunamadi");
      const ad = temizAd(m.ad, 60);
      if (!ad) throw dilHatasi("sunucu.sahneler.sahneyeBirAdVer");
      if (ad.startsWith("yongastream · ")) throw dilHatasi("sunucu.sahneler.buAdPrograminKendi");
      if ((obs.durum.sahneler || []).includes(ad)) return cevap({ ok: false, hata: T(ws, "sunucu.sahneler.c.zatenVar", { ad }), oneri: adOner(ad) });
      const kutular = duzen.kutular.map(kutuDogrula);

      const { inputs } = await obs.obs.call("GetInputList");
      const { baseWidth: W, baseHeight: H } = await obs.obs.call("GetVideoSettings");
      const video = inputs.filter(videoGirisi);
      let secim;
      if (kendiliginden) {
        const ekranGerek = kutular.some((k) => k.tur === "ekran") && !video.some((g) => EKRAN_TURLERI.includes(String(g.unversionedInputKind || g.inputKind || "")));
        secim = kendiligindenSec(kutular, video, ekranGerek && !!(await obs.ekranYakalamaTuru().catch(() => "")));
      } else secim = Array.isArray(m.kaynaklar) ? m.kaynaklar.map(String) : [];
      if (secim.length !== kutular.length || secim.some((u, i) => !u && !PROGRAM_KUTUSU.has(kutular[i].tur))) throw dilHatasi("sunucu.sahneler.herKutuIcinBir");
      const ekranTuru = secim.includes("yeniEkran") ? await obs.ekranYakalamaTuru() : "";
      if (secim.includes("yeniEkran") && !ekranTuru) throw dilHatasi("sunucu.sahneler.obsTeEkranYakalama");
      const plan = planKur({ ad, kutular, secim, cerceve: m.cerceve, logoUuid: m.logoUuid, sosyalBant: m.sosyalBant, kayanBant: m.kayanBant }, video, W, H, ekranTuru);
      const tarif = { ad, kaynak: duzen.ad, kutular, secim, video, cerceve: plan.cerceveAyar, logoUuid: plan.logo ? plan.logo.kaynakUuid : "", sosyalBant: m.sosyalBant === true, kayanBant: m.kayanBant === true };
      // "OBS için ekle" (OG; sadece bilgisayar, telefon yolu bu alanı hiç geçirmez): sahne kurulmaz, OBS'e hiçbir şey yazılmaz;
      // sadece tarifi saklanır, "OBS'e gönderilecekler" kutusundan gönderilince kurulur (obs-esitle.js)
      if (m.kutuya === true && ws.yerel) {
        if (!tarifSakla(tarif)) throw dilHatasi("sunucu.sahneler.tarifSaklanamadi");
        kayit.bilgi("Sahne gönderme kutusuna eklendi: " + duzen.ad, ad);
        return cevap({ ok: true, kutuya: true, sahneAdi: ad });
      }
      const s = await obs.sahneKur(plan);
      kayit.bilgi("Sahne şablonu: " + duzen.ad, s.sahneAdi);
      tarifSakla({ ...tarif, ad: s.sahneAdi || ad });
      if (plan.atlanan) kayit.uyari("Şablondan sahne: ekranı silinmiş kutu atlandı", `${plan.atlanan} kutu`);
      cevap({ ok: true, ...s, atlanan: plan.atlanan });
    } catch (h) {
      kayit.hata("Şablondan sahne kurulamadı", h.message || String(h));
      cevap({ ok: false, hata: hataYazisi(ws, h) });
    } finally { clearTimeout(zaman); if (kilit === benim) kilit = null; }
  }

  // ---------- KAMERA KONUMU DÜĞMESİ ----------
  // veri: { id } (düğmenin kimliği). Düğme ortak ayarlarda bulunur: gorev { tur: "kameraKonum", hedef: kamera kimliği (Kameralarım),
  // konum: KONUMLAR'dan biri | "sira", sira: [konum kimliği] }. Yer her zaman sunucudaki sabit listeden; bilinmeyen kimlik atlanır.
  // Sadece bilgisayar ya da şifreli bağlantı.
  const sayac = new WeakMap();
  function dugmeBul(V, id) {
    for (const p of V.sayfalar || []) for (const d of p.dugmeler || []) {
      if (d && d.id === id) return d;
      if (d && Array.isArray(d.parcalar)) for (const x of d.parcalar) if (x && x.id === id) return x; // bölünmüş düğmenin parçası (5b)
    }
    return null;
  }
  async function kameraKonum(ws, veri) {
    if (!(ws.yerel || ws.sifreli)) {
      kayit.uyari("Şifresiz bağlantıdan gelen kamera konumu isteği reddedildi", `${ws.cihaz && ws.cihaz.ad} (${ws.adres})`);
      throw dilHatasi("sunucu.sahneler.kameraKonumuSadeceSifreli");
    }
    const simdi = Date.now(), s = sayac.get(ws) || { t: simdi, n: 0 };
    if (simdi - s.t > 1000) { s.t = simdi; s.n = 0; }
    if (++s.n > EN_COK_SANIYE) throw dilHatasi("sunucu.sahneler.cokHizliBasildiBir");
    sayac.set(ws, s);
    const V = ortakAl().V || {};
    const d = dugmeBul(V, String(veri.id || ""));
    if (!d || !d.gorev || d.gorev.tur !== "kameraKonum") throw dilHatasi("sunucu.sahneler.dugmeBulunamadiPanelGuncellenmemis");
    const kam = (V.kameralar || []).find((k) => k.id === d.gorev.hedef);
    if (!kam || !kam.kaynakUuid) throw dilHatasi("sunucu.sahneler.buDugmeyeKameraSecilmemis");
    const siradaki = d.gorev.konum === "sira";
    let hedefler = siradaki ? (Array.isArray(d.gorev.sira) ? d.gorev.sira : []).map((i) => KONUMLAR.find((k) => k.id === i)).filter(Boolean)
      : [KONUMLAR.find((k) => k.id === d.gorev.konum) || KONUMLAR[1]];
    if (!hedefler.length) hedefler = KONUMLAR.slice();
    const r = await obs.kameraTasi(kam.kaynakUuid, hedefler, siradaki);
    return { konum: r.ad, sahne: r.sahne, kamera: kam.ad };
  }

  const TIPLER = ["sahneBilgi", "sahneOlustur", "sahneSablonKaydet", "sahneSablonSil"];
  const telefonSahne = new Map(); // cihaz kimliği -> son sahne kurma isteği (ms); eşleşmiş cihaz sayısı kadar
  async function mesaj(ws, m) {
    if (m.tip === "sahneSablonKaydet" || m.tip === "sahneSablonSil") return sablonMesaj(ws, m);
    if (!ws.yerel) {
      // Sahip telefon (şifreli) kendi şablonundan sahne kurabilir: sadece kimlik ve ad gider; hazır düzen ve şablon bilgisi bilgisayarda kalır
      if (m.tip === "sahneOlustur" && tanimYazabilir(ws) && m.sablon !== undefined) {
        // Cihaz başına sıklık sınırı (bağlantı yenilense de cihaz aynı): ad değiştirerek art arda sahne açtırıp OBS'i dolduramaz
        const anahtar = String(ws.cihaz && ws.cihaz.id), simdi = Date.now();
        if (simdi - (telefonSahne.get(anahtar) || 0) < TELEFON_SAHNE_MS) {
          return gonder(ws, { tip: "sahneOlusturSonuc", ok: false, hata: T(ws, "sunucu.sahneler.cokHizliBasildiBir") });
        }
        telefonSahne.set(anahtar, simdi);
        return olustur(ws, { sablon: String(m.sablon), ad: m.ad }, true);
      }
      reddet(ws, m.tip);
      if (m.tip === "sahneOlustur") gonder(ws, { tip: "sahneOlusturSonuc", ok: false, hata: T(ws, "sunucu.sahneler.c.yetki") });
      return;
    }
    if (m.tip === "sahneBilgi") return bilgi(ws, m);
    if (m.tip === "sahneOlustur") return olustur(ws, m);
  }

  kayit.bilgi("Sahne şablonları yüklendi", sablonlar.liste.length + " şablon");
  return { TIPLER, mesaj, kameraKonum, cihazGirdi, rolDegisti };
}
