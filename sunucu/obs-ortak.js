// OBS parçasının ortak yardımcıları: boş durum, filtre/ses türleri, ayar süzme, hata çevirileri, sabitler.
// obs.js, obs-ekran.js ve obs-komut.js kullanır.
import { dilHatasi } from "./dil.js";

// Arayüz, prototipteki bütün alanların var olmasını bekliyor. Henüz OBS'ten okunmayanlar boş gelir.
export function bosDurum() {
  return {
    sahneler: [], sahneKimlik: {}, program: null, onizleme: null,
    sesler: {}, sesKimlik: {}, kaynaklar: {},
    sahneIcerik: {}, kisayollar: [], filtreler: [], filtreAcik: {}, gecisler: [], gecisSecili: null, gecisSure: 300, koleksiyon: "",
    sesCihazlari: [], sesAyar: {}, filtreAyar: {},
    sanalKamera: false, studyo: false,
    yayin: false, yayinBaslangic: 0, yayinYenidenBaglaniyor: false, kayit: false, kayitBaslangic: 0, replay: false,
    molaBitis: 0, mola: null,
  };
}

// OBS'in ses izleme türleri ↔ arayüzdeki adlar
export const IZLEME = {
  OBS_MONITORING_TYPE_NONE: "kapali",
  OBS_MONITORING_TYPE_MONITOR_ONLY: "izle",
  OBS_MONITORING_TYPE_MONITOR_AND_OUTPUT: "izleCikis",
};
// Menüden eklenebilen filtreler (OBS türü → eklenince verilen ad). OBS'te kurulu olmayanlar listede görünmez.
export const FILTRE_TURLERI = {
  noise_suppress_filter_v2: "Gürültü engelleme",
  noise_gate_filter: "Gürültü kapısı",
  compressor_filter: "Kompresör",
  gain_filter: "Kazanç",
  limiter_filter: "Sınırlayıcı",
  expander_filter: "Genişletici",
  color_filter_v2: "Renk düzeltme",
  sharpness_filter_v2: "Keskinleştir",
  chroma_key_filter_v2: "Yeşil perde (chroma key)",
  color_key_filter_v2: "Renk anahtarı",
  luma_key_filter_v2: "Parlaklık anahtarı",
  crop_filter: "Kırp",
  scroll_filter: "Kaydırma",
  gpu_delay: "Görüntü gecikmesi",
};
export const SES_TURLERI = ["noise_suppress_filter_v2", "noise_gate_filter", "compressor_filter", "gain_filter", "limiter_filter", "expander_filter"];
// Metin olarak değiştirilebilen ayarlar ve izin verilen değerleri (başka metin ayarı değiştirilemez: dosya yolu vb.)
export const IZINLI_METIN = { method: ["rnnoise", "speex", "nvafx_denoiser"], key_color_type: ["green", "blue", "magenta"] };
// Listesi olmayan metin ayarlarından telefondan yazılabilenler. Dosya yolları (resim, video) bilerek yok:
// dosya seçimi bilgisayarda OBS'ten yapılır.
export function serbestMetinGecerli(ad, v) {
  if (v.length > 5000) return false;
  if (ad === "url") return /^https?:\/\//i.test(v) && v.length <= 2000;
  if (ad === "input") return /^(https?|rtmps?|rtsp|srt|udp):\/\//i.test(v) && v.length <= 2000;
  return ad === "text";
}
// Bilgisayar dışından (telefon) gelen kaynak ekleme / ayar isteğinde tür başına izinli alanlar (bölüm 9, O13 O1).
// Listede olmayan tür telefondan eklenemez; listede olmayan alan telefondan değiştirilemez (bilgisayardan her şey serbest).
// Bilerek yok: tarayıcı kaynağının adresi, yerel dosyası, CSS'i ve "sayfa denetimi" (webpage_control_level: sayfaya OBS'i
// yönetme yetkisi verir), medya kaynağının ağ adresi, dosya yolları, pencere seçimi (pencere başlıkları telefona gitmez).
// Anahtar türün sürümsüz adıdır (text_gdiplus_v3 → text_gdiplus).
export const UZAK_ALANLAR = {
  color_source: ["color", "width", "height"],
  text_gdiplus: ["text", "color", "opacity", "bk_color", "bk_opacity", "outline", "outline_size", "outline_color", "outline_opacity", "align",
    "valign", "vertical", "extents", "extents_cx", "extents_cy", "extents_wrap", "gradient", "gradient_color", "gradient_dir", "gradient_opacity", "antialiasing"],
  image_source: ["unload", "linear_alpha"],
  ffmpeg_source: ["looping", "restart_on_activate", "clear_on_media_end", "close_when_inactive", "speed_percent", "hw_decode"],
  browser_source: ["width", "height", "fps", "fps_custom", "shutdown", "restart_when_active", "reroute_audio"],
  wasapi_input_capture: ["device_id", "use_device_timing"],
  wasapi_output_capture: ["device_id", "use_device_timing"],
  wasapi_process_output_capture: ["priority"],
  dshow_input: ["video_device_id", "res_type", "resolution", "fps_type", "frame_interval", "video_format", "color_space", "color_range", "buffering",
    "flip_vertically", "deactivate_when_not_showing", "audio_output_mode", "active"],
  monitor_capture: ["monitor", "monitor_id", "method", "capture_cursor", "force_sdr"],
  window_capture: ["method", "priority", "cursor", "client_area", "compatibility", "force_sdr", "capture_audio"],
  game_capture: ["capture_mode", "priority", "sli_compatibility", "capture_cursor", "allow_transparency", "premultiplied_alpha", "limit_framerate",
    "capture_overlays", "anti_cheat_hook", "hook_rate", "auto_fit_to_output", "capture_audio"],
};
// Bilgisayar dışına giden OBS durumunda filtre türü başına izinli ayarlar: sadece filtre menüsünün gösterdikleri (ayar-menusu.js
// FILTRE_ALANLARI ile aynı; menüye alan eklenirse buraya da). Maske/LUT dosya yolu ve eklenti filtresinin ayarı (anahtar olabilir) gitmez.
export const FILTRE_UZAK_ALANLAR = {
  noise_suppress_filter_v2: ["method", "suppress_level"], noise_suppress_filter: ["suppress_level"],
  noise_gate_filter: ["close_threshold", "open_threshold"],
  compressor_filter: ["ratio", "threshold", "output_gain"], expander_filter: ["ratio", "threshold"],
  limiter_filter: ["threshold"], gain_filter: ["db"],
  color_filter_v2: ["brightness", "contrast", "saturation", "gamma", "opacity"], color_filter: ["brightness", "contrast", "saturation", "gamma"],
  sharpness_filter_v2: ["sharpness"], sharpness_filter: ["sharpness"],
  chroma_key_filter_v2: ["key_color_type", "similarity", "smoothness", "spill", "opacity"],
  color_key_filter_v2: ["key_color_type", "similarity", "smoothness"], luma_key_filter_v2: ["luma_max", "luma_min"],
  crop_filter: ["left", "right", "top", "bottom"], scroll_filter: ["speed_x", "speed_y"], gpu_delay: ["delay_ms"],
};
// OBS durumunun telefona giden hali: filtre ayarları süzülür, bilinmeyen türde boş kalır. Verilen durum değişmez (sunucu ham haliyle karşılaştırır).
export function uzakDurum(durum) {
  const filtreAyar = Object.fromEntries(Object.entries(durum.filtreAyar || {}).map(([k, f]) => {
    const izinli = Object.hasOwn(FILTRE_UZAK_ALANLAR, f.tur) ? FILTRE_UZAK_ALANLAR[f.tur] : [], ayar = f.ayar || {};
    return [k, { ...f, ayar: Object.fromEntries(izinli.filter((a) => Object.hasOwn(ayar, a)).map((a) => [a, ayar[a]])) }];
  }));
  return { ...durum, filtreAyar };
}
// Kaynak ekle penceresinin "asıl seçimi" (hangi ekran, pencere, kamera, ses aygıtı, uygulama; oyun yakalamada mod): OBS'in liste
// ayarlarının adları (Windows, macOS, Linux). Türe göre sabit liste yok: yeni kaynakta bu adlardan OBS'in listesini verdiği ilk ayar sorulur.
export const ASIL_SECIM = ["monitor_id", "monitor", "display_uuid", "display", "capture_mode", "window", "video_device_id", "device_id", "device"];
// Dosya isteyen yerleşik türlerin dosya ayarı (anahtar sürümsüz tür adı). Dosya yolu sadece bilgisayardan (elle dosya yolu ws.yerel).
export const DOSYA_ALANI = { image_source: "file", ffmpeg_source: "local_file" };
// Bilgisayarın kendi dosya seçme penceresinden gelen yol: tam yol (sürücü harfi ya da /), ağ yolu ve denetim karakteri yok
export function dosyaYoluGecerli(v) {
  return typeof v === "string" && v.length > 3 && v.length <= 1000 && !/[\u0000-\u001f\u007f]/.test(v) && (/^[a-zA-Z]:[\\/]/.test(v) || /^\/[^/]/.test(v));
}
// Seçenek listesi okumak için açılan geçici kaynağın ad öneki (liste okununca silinir; yarıda kalanı sonraki okumada silinir)
export const GECICI_KAYNAK = "yongastream · geçici ";
// Döner: null (izinli) ya da ret sebebi (dil anahtarlı hata: cihaz kendi dilinde görür). ayar: değiştirilmek istenen alanlar
export function uzakAlanDenetle(tur, ayar) {
  const taban = String(tur).replace(/_v\d+$/, "");
  const izinli = Object.hasOwn(UZAK_ALANLAR, taban) ? UZAK_ALANLAR[taban] : null;
  if (!izinli) return dilHatasi("sunucu.obsOrtak.kaynakTuruSadeceBilgisayar");
  const yasak = Object.keys(ayar || {}).filter((a) => !izinli.includes(a));
  return yasak.length ? dilHatasi("sunucu.obsOrtak.ayarSadeceBilgisayar", { alanlar: yasak.slice(0, 3).join(", ") }) : null;
}
// Telefondan gelen filtre ayarlarını süzer: sadece referansta zaten olan ve aynı türdeki ayarlar, değişmişse
export function ayarSuz(yeni, ref) {
  const sonuc = {};
  for (const [a, v] of Object.entries(yeni && typeof yeni === "object" ? yeni : {})) {
    const e = ref[a];
    // OBS bazı sayı ayarlarını (ör. kırpma 0) varsayılanda hiç yazmaz; eksik sayı ayarı da kabul edilir (sadece sayı)
    if (typeof v === "number" && Number.isFinite(v) && (e === undefined ? /^[a-z_]{1,40}$/.test(a) : typeof e === "number" && Math.abs(v - e) > 1e-6)) sonuc[a] = v;
    else if (typeof v === "boolean" && typeof e === "boolean" && v !== e) sonuc[a] = v;
    else if (IZINLI_METIN[a] && IZINLI_METIN[a].includes(v) && v !== e) sonuc[a] = v;
  }
  return sonuc;
}
// OBS tamamen kısıkken -100 dB ya da -Infinity verebilir (JSON'da null olur); arayüz -100'ü "kısık" sayar
export function dbYuvarla(db) { return Number.isFinite(db) ? Math.max(-100, Math.round(db * 10) / 10) : -100; }

// OBS'in İngilizce komut hatalarını kullanıcının anlayacağı hataya çevirir (kodlar: obs-websocket RequestStatus).
// Döner: Error. Dil anahtarı olan hata olduğu gibi kalır; çevrilen hatalar da anahtarıyla gider (cihaz kendi dilinde gösterir).
export function komutHatasi(h) {
  if (h && h.dilAnahtar) return h;
  const m = (h && h.message) || String(h || "");
  switch (h && h.code) {
    case 600: case 601: return dilHatasi("sunucu.obsOrtak.artikYok");
    case 207: return dilHatasi("sunucu.obsOrtak.henuzHazirDegil");
    case 500: return dilHatasi("sunucu.obsOrtak.zatenCalisiyor");
    case 501: return dilHatasi("sunucu.obsOrtak.suAnCalismiyor");
    case 604: case 605: case 606: return dilHatasi("sunucu.obsOrtak.suAnYapamiyor", { hata: m });
    default: return m ? new Error(m) : dilHatasi("sunucu.obs.bilinmeyenHata");
  }
}

export function turkceHata(h) {
  const m = (h && (h.message || h.reason)) || String(h || "");
  const kod = h && h.code;
  if (kod === 207 || /not ready/i.test(m)) return "OBS henüz hazır değil (açılıyor)";
  if (kod === 4009 || /auth/i.test(m)) return "OBS şifresi yanlış (Ayarlar → Genel → OBS bağlantısı)";
  if (/ECONNREFUSED|connect|socket hang up|closed/i.test(m) || kod === 1006) return "OBS kapalı ya da WebSocket sunucusu açık değil";
  return m || "bilinmeyen hata";
}
// turkceHata'nın sabit cevapları (kayıtta Türkçe kalır); cihaza giderken anahtarıyla gider, cihaz kendi dilinde gösterir
const HATA_ANAHTAR = {
  "OBS henüz hazır değil (açılıyor)": "sunucu.obs.henuzHazirDegil",
  "OBS şifresi yanlış (Ayarlar → Genel → OBS bağlantısı)": "sunucu.obs.sifreYanlis",
  "OBS kapalı ya da WebSocket sunucusu açık değil": "sunucu.obs.kapaliYaDaWebsocketYok",
  "bilinmeyen hata": "sunucu.obs.bilinmeyenHata"
};
export function obsHataAnahtari(mesaj) { return HATA_ANAHTAR[mesaj] || ""; }
// Tam ekran kamera: yardımcı sahneler (sırayla kullanılır) ve kararma süresi
export const TAM_EKRAN = ["yongastream · Tam ekran A", "yongastream · Tam ekran B"];
export const KARARMA_MS = 500;
export const KES_KAYNAK = "yongastream · Kesme işareti";
// Ses efekti: programın yönettiği tek medya kaynağı (adı sabit; "yongastream · " ile başlamaz ki OBS mikserinde ve Mikser'de görünsün)
export const SES_EFEKTI = "yongastream ses efekti";
// Ses efekti kaynağının sabit ayarları (dosya her çalışta ayrıca yazılır): obs-ekran.js sesEfektiCal ve obs-esitle.js aynısını kullanır
export const SES_EFEKTI_AYAR = { is_local_file: true, looping: false, restart_on_activate: false, close_when_inactive: false, clear_on_media_end: true };
