// Sahte OBS (denetim araçları için): obs-websocket 5 dilini konuşan küçük bir sunucu. Gerçek OBS'e hiç dokunmadan kopya sunucunun
// "OBS bağlı" yolunu (Mikser, OBS bölümü, durum mesajları) denemeye yarar. Sadece okuma isteklerine örnek cevap verir; değiştirme
// istekleri (Set*/Create*/Remove*/Toggle*/Trigger*) "tamam" der ama hiçbir şey yapmaz; bilinmeyen istek "desteklenmiyor" döner.
// Kullanım: const obs = await sahteObsAc(18789); ... obs.kapat();   (kopya sunucunun ayar.json'unda obsAdres ws://127.0.0.1:18789, obsOtomatik false)
// Foto/klip denemesi (iş kartı T): sahteObsAc(port, { replayKlasor }) verilirse anlık tekrar "açık" görünür, GetSourceScreenshot küçük
// bir JPEG döner, SaveReplayBuffer o klasöre küçük sahte bir klip dosyası yazıp "ReplayBufferSaved" olayını gönderir.
// Kurgu işaretleri denemesi (iş kartı J): sahteObsAc(port, { kayitKlasor }) verilirse kayıt klasörü orası olur; obs.kayitBaslat() /
// obs.kayitDurdur() OBS'te kayıt düğmesine basılmış gibi "RecordStateChanged" olaylarını gönderir (durdurunca klasöre küçük sahte
// bir video dosyası yazılır). Kayıt sürerken GetRecordStatus süreyi verir; görüntü ayarı 30000/1001 kare.
// "OBS'e hepsini gönder" denemesi (iş kartı F): sahteObsAc(port, { yazilir: true }) verilirse sahne/kaynak listesi bu sunucuya özel
// bir kopyada durur: CreateScene, CreateInput, CreateSceneItem, SetInputSettings gerçekten yazar; GetInputSettings yazılanı, GetInputDefaultSettings
// tarayıcı kaynağının varsayılanlarını verir. obs.elleDegistir(ad, ayar) OBS'te elle yapılan değişikliği, obs.kaynakKur(ad, tur, ayar)
// kullanıcının kendi kurduğu bir kaynağı, obs.sahneKur(ad) kullanıcının kendi sahnesini, obs.izlemeDegistir(ad, tür) ses izleme
// türünün OBS'te elle değişmesini benzetir. obs.yavasla(ms): cevaplar o kadar
// gecikir (istek sürerken OBS'in kopması denenir). obs.ayrinti: her isteğin { tur, veri } kaydı (giden isteklerin listesi).
// Yayın performans özeti (HG 4. parça): obs.yayinBaslat() / obs.yayinDurdur() OBS'te yayın düğmesine basılmış gibi "StreamStateChanged"
// gönderir; yayın sürerken GetStreamStatus süre, gönderilen bayt, atlanan kare ve tıkanma verir. { canli: true } verilirse GetStats'ta kare
// sayaçları zamanla artar (her 1000 karede 3 çizim, 1 kodlama atlaması). GetVersion OBS 30.2.3 / obs-websocket 5.5.4 der. sahteObsAc(port, { sizinti: ["yazı", …] })
// verilirse bu yazılar OBS'in serbest metinlerine (sürüm sonu, platform açıklaması) konur: özete sızmadığı denetlenir.
// Bantlar (Z6 Not 29): yazılır kipte SetSceneItemEnabled ve SetSceneItemIndex de yazar (kimlik GetSceneItemList'teki gibi sıra + 1);
// obs.ogeDegistir(sahneAd, kaynakAd, { acik, enAlta }) kullanıcının OBS'te elle gizlemesini / alta almasını benzetir.
// Test botu (KT Parça 2): { yazilir: true, sahneTakip: true } program/önizleme sahnesini tutar, SetCurrentProgramScene/PreviewScene ve
// RemoveScene gerçekten yazar; obs.studyoAc() stüdyo kipini açar (OBS gibi: önizleme = program sahnesi).
// Filtre (AG5): yazılır kipte obs.filtreKur(kaynakAd, ad, tur, ayar) kullanıcının OBS'te eklediği filtreyi, obs.filtreDegistir(kaynakAd, ad, ayar)
// filtre ayarını OBS'te elle değiştirmesini benzetir; GetSourceFilterList bunları verir, SetSourceFilterSettings/Enabled gerçekten yazar.
// { olaylar: true } verilirse yazılır kipteki değişikliklerden sonra OBS'in "SceneItemListReindexed" olayı gider (program listeyi yeniden okur).
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const gerek = createRequire(path.join(KOK, "package.json"));
const { WebSocketServer } = gerek("ws");
// Program obs-websocket-js'in Node sürümünü kullanır: o da msgpack konuşur (tarayıcı sürümü JSON)
const { encode, decode } = gerek("@msgpack/msgpack");

// Tanıtım ekran görüntüleri adları seçilen dilde verir (SAHTE_OBS_ADLAR, JSON; yoksa Türkçe: denetimler değişmez)
const AD = process.env.SAHTE_OBS_ADLAR ? JSON.parse(process.env.SAHTE_OBS_ADLAR)
  : { oyun: "Oyun", mola: "Mola", mikrofon: "Mikrofon", masaustu: "Masaüstü ses", oyunSesi: "Oyun sesi", kamera: "Kamera" };
// Örnek OBS: iki sahne, üç ses kaynağı (biri sadece bir sahnede), bir görüntü kaynağı
const SAHNELER = [{ sceneName: AD.oyun, sceneUuid: "5c000001-0000-4000-8000-000000000001", sceneIndex: 1 }, { sceneName: AD.mola, sceneUuid: "5c000002-0000-4000-8000-000000000002", sceneIndex: 0 }];
const GIRISLER = [
  { inputName: AD.mikrofon, inputUuid: "a1000001-0000-4000-8000-000000000001", inputKind: "wasapi_input_capture", ses: true },
  { inputName: AD.masaustu, inputUuid: "a1000002-0000-4000-8000-000000000002", inputKind: "wasapi_output_capture", ses: true },
  { inputName: AD.oyunSesi, inputUuid: "a1000003-0000-4000-8000-000000000003", inputKind: "wasapi_process_output_capture", ses: true },
  { inputName: AD.kamera, inputUuid: "a1000004-0000-4000-8000-000000000004", inputKind: "dshow_input", ses: false },
];
const ICERIK = {
  [SAHNELER[0].sceneUuid]: [AD.kamera, AD.oyunSesi, AD.mikrofon],
  [SAHNELER[1].sceneUuid]: [AD.mikrofon],
};
const tc = (ms) => new Date(ms).toISOString().slice(11, 23);
const VARSAYILAN = { sahneler: SAHNELER, girisler: GIRISLER, icerik: ICERIK, ayar: {} };
// Yazılır kipte durum sunucuya özel kopyadadır (o.d); değilse sabit örnek
const durumu = (o) => o.d || VARSAYILAN;
const girisBul = (d, o = {}) => durumu(o).girisler.find((g) => g.inputUuid === d.inputUuid || g.inputName === d.inputName);
// Tarayıcı kaynağının OBS'teki varsayılan ayarları (OBS 30; GetInputSettings sadece varsayılandan farklı yazılmış alanları verir)
const TARAYICI_VARSAYILAN = { url: "https://obsproject.com/browser-source", width: 800, height: 600, fps: 30, fps_custom: false, reroute_audio: false,
  restart_when_active: false, shutdown: false, webpage_control_level: 1, css: "body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }" };
let uuidNo = 0;
const yeniUuid = (on) => `${on}${String(++uuidNo).padStart(6, "0")}-0000-4000-8000-${String(Date.now()).slice(-12).padStart(12, "0")}`;
// Yazılır kipin istekleri; cevap verilmeyen tür için undefined (sabit örnek cevaba düşer). { hata: kod } OBS'in hata cevabı.
function yazilirCevap(tur, d, o) {
  const s = o.d;
  const sahneBul = () => s.sahneler.find((x) => x.sceneUuid === d.sceneUuid || x.sceneName === d.sceneName);
  // Test botu (iş kartı KT Parça 2): { sahneTakip: true } verilirse program/önizleme sahnesi tutulur, sahne silinir (RemoveScene)
  if (o.sahneTakip) {
    const ad = (u) => (s.sahneler.find((x) => x.sceneUuid === u) || {}).sceneName || null;
    if (s.program === undefined) { s.program = SAHNELER[0].sceneUuid; s.onizleme = null; }
    switch (tur) {
      case "GetSceneList": return { scenes: s.sahneler, currentProgramSceneName: ad(s.program), currentProgramSceneUuid: s.program, currentPreviewSceneName: ad(s.onizleme), currentPreviewSceneUuid: s.onizleme };
      case "SetCurrentProgramScene": case "SetCurrentPreviewScene": {
        const sh = sahneBul(); if (!sh) return { hata: 600 };
        if (tur === "SetCurrentProgramScene") s.program = sh.sceneUuid; else s.onizleme = sh.sceneUuid;
        return {};
      }
      case "RemoveScene": {
        const sh = sahneBul(); if (!sh) return { hata: 600 };
        s.sahneler.splice(s.sahneler.indexOf(sh), 1); delete s.icerik[sh.sceneUuid];
        if (s.program === sh.sceneUuid) s.program = s.sahneler[0] ? s.sahneler[0].sceneUuid : null;
        return {};
      }
      default: break;
    }
  }
  switch (tur) {
    case "GetSceneList": return { scenes: s.sahneler, currentProgramSceneName: AD.oyun, currentPreviewSceneName: null };
    case "GetInputSettings": { const g = girisBul(d, o); if (!g) return { hata: 600 }; return { inputSettings: JSON.parse(JSON.stringify(s.ayar[g.inputUuid] || {})), inputKind: g.inputKind }; }
    case "GetInputDefaultSettings": return d.inputKind === "browser_source" ? { defaultInputSettings: { ...TARAYICI_VARSAYILAN } } : { defaultInputSettings: {} };
    case "CreateScene": {
      if (s.sahneler.some((x) => x.sceneName === d.sceneName) || s.girisler.some((g) => g.inputName === d.sceneName)) return { hata: 601 };
      const sceneUuid = yeniUuid("5c");
      s.sahneler.push({ sceneName: String(d.sceneName), sceneUuid, sceneIndex: s.sahneler.length }); s.icerik[sceneUuid] = [];
      return { sceneUuid };
    }
    case "CreateInput": {
      const sh = sahneBul(); if (!sh) return { hata: 600 };
      if (s.girisler.some((g) => g.inputName === d.inputName) || s.sahneler.some((x) => x.sceneName === d.inputName)) return { hata: 601 };
      const inputUuid = yeniUuid("a1");
      s.girisler.push({ inputName: String(d.inputName), inputUuid, inputKind: String(d.inputKind), ses: false });
      s.ayar[inputUuid] = JSON.parse(JSON.stringify(d.inputSettings || {}));
      s.icerik[sh.sceneUuid].push(String(d.inputName));
      return { inputUuid, sceneItemId: s.icerik[sh.sceneUuid].length };
    }
    // Var olan girişi sahneye koyma (Sahneler'den kaynak ekleme, Z8 madde 5)
    case "CreateSceneItem": {
      const sh = sahneBul(), g = s.girisler.find((x) => x.inputUuid === d.sourceUuid); if (!sh || !g) return { hata: 600 };
      s.icerik[sh.sceneUuid].push(g.inputName);
      return { sceneItemId: s.icerik[sh.sceneUuid].length };
    }
    case "RemoveInput": {
      const g = girisBul(d, o); if (!g) return { hata: 600 };
      s.girisler.splice(s.girisler.indexOf(g), 1); delete s.ayar[g.inputUuid];
      for (const l of Object.values(s.icerik)) for (let i = l.length - 1; i >= 0; i--) if (l[i] === g.inputName) l.splice(i, 1);
      return {};
    }
    case "GetInputAudioMonitorType": { const g = girisBul(d, o); if (!g) return { hata: 600 }; return { monitorType: (s.izleme || {})[g.inputUuid] || "OBS_MONITORING_TYPE_NONE" }; }
    case "SetInputAudioMonitorType": { const g = girisBul(d, o); if (!g) return { hata: 600 }; (s.izleme = s.izleme || {})[g.inputUuid] = String(d.monitorType); return {}; }
    case "SetSceneItemEnabled": case "SetSceneItemIndex": {
      const sh = sahneBul(), l = sh && s.icerik[sh.sceneUuid], i = Number(d.sceneItemId) - 1;
      if (!l || !(i >= 0 && i < l.length)) return { hata: 600 };
      const anahtar = sh.sceneUuid + "|" + l[i];
      if (tur === "SetSceneItemEnabled") { s.kapali = s.kapali || {}; if (d.sceneItemEnabled === false) s.kapali[anahtar] = true; else delete s.kapali[anahtar]; }
      else { const ad = l.splice(i, 1)[0]; l.splice(Math.max(0, Math.min(l.length, Number(d.sceneItemIndex) || 0)), 0, ad); }
      return {};
    }
    case "SetInputSettings": {
      const g = girisBul(d, o); if (!g) return { hata: 600 };
      s.ayar[g.inputUuid] = d.overlay === false ? { ...(d.inputSettings || {}) } : { ...(s.ayar[g.inputUuid] || {}), ...(d.inputSettings || {}) };
      return {};
    }
    case "GetSourceFilterList": return { filters: JSON.parse(JSON.stringify((s.filtre || {})[d.sourceName] || [])) };
    case "SetSourceFilterSettings": case "SetSourceFilterEnabled": {
      const f = ((s.filtre || {})[d.sourceName] || []).find((x) => x.filterName === d.filterName); if (!f) return { hata: 600 };
      if (tur === "SetSourceFilterEnabled") f.filterEnabled = d.filterEnabled !== false;
      else f.filterSettings = d.overlay === false ? { ...(d.filterSettings || {}) } : { ...f.filterSettings, ...(d.filterSettings || {}) };
      return {};
    }
    default: return undefined;
  }
}

// Kaynak ekle penceresi (Z8, asıl seçim): OBS'in tür başına liste ayarları ve örnek seçenekleri. Olmayan ayar adı OBS'teki gibi
// hata (600) verir; liste var ama boşsa boş dizi. Değerler OBS'in Windows'taki biçimine benzer.
const PENCERELER = [{ itemName: "[oyun.exe]: Deneme Oyunu", itemValue: "Deneme Oyunu:UnityWndClass:oyun.exe", itemEnabled: true }];
const LISTE_AYAR = {
  monitor_capture: { monitor_id: [{ itemName: "Ekran 1: 1920x1080 @ 0,0 (Birincil)", itemValue: "\\\\?\\DISPLAY#AAA0001", itemEnabled: true },
    { itemName: "Ekran 2: 1280x1024 @ 1920,0", itemValue: "\\\\?\\DISPLAY#BBB0002", itemEnabled: true }], method: [{ itemName: "Otomatik", itemValue: 0, itemEnabled: true }] },
  window_capture: { window: PENCERELER, method: [{ itemName: "Otomatik", itemValue: 0, itemEnabled: true }] },
  game_capture: { capture_mode: [{ itemName: "Tam ekran uygulama", itemValue: "any_fullscreen", itemEnabled: true }, { itemName: "Belirli pencere", itemValue: "window", itemEnabled: true }], window: PENCERELER },
  wasapi_process_output_capture: { window: PENCERELER, priority: [{ itemName: "Başlık", itemValue: 0, itemEnabled: true }] },
  dshow_input: { video_device_id: [{ itemName: "USB Kamera", itemValue: "USB Kamera:\\\\?\\usb#vid_0001", itemEnabled: true }, { itemName: "Kapalı kamera", itemValue: "Kapali:x", itemEnabled: false }] },
  wasapi_input_capture: { device_id: [{ itemName: "Default", itemValue: "default", itemEnabled: true }, { itemName: AD.mikrofon + " (USB)", itemValue: "{0.0.1.00000000}.{aaaa}", itemEnabled: true }] },
  wasapi_output_capture: { device_id: [{ itemName: "Default", itemValue: "default", itemEnabled: true }, { itemName: "Hoparlör", itemValue: "{0.0.0.00000000}.{bbbb}", itemEnabled: true }] },
};
// 1×1 piksel gerçek JPEG (FF D8 FF ile başlar)
const JPEG = "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
function cevap(tur, d = {}, o = {}) {
  switch (tur) {
    case "GetSourceScreenshot": return o.replayKlasor ? { imageData: "data:image/jpg;base64," + JPEG } : null;
    case "GetSceneList": return { scenes: SAHNELER, currentProgramSceneName: AD.oyun, currentPreviewSceneName: null };
    case "GetInputList": return { inputs: durumu(o).girisler.filter((g) => !d.inputKind || g.inputKind === d.inputKind).map(({ ses, ...g }) => ({ ...g, unversionedInputKind: g.inputKind })) };
    // Liste ayarı: girişin türüne göre (salt okunur kipte açılan girişin türü o.olusan'da)
    case "GetInputPropertiesListPropertyItems": {
      const tur = (girisBul(d, o) || {}).inputKind || (o.olusan || {})[d.inputUuid];
      if (!tur) return { hata: 600 };
      const l = (LISTE_AYAR[tur] || {})[d.propertyName];
      return l ? { propertyItems: JSON.parse(JSON.stringify(l)) } : { hata: 600 };
    }
    // Salt okunur kip: yeni giriş hiçbir yere yazılmaz ama kimliği ve türü hatırlanır (liste sorulabilsin, RemoveInput silsin)
    case "CreateInput": { const u = yeniUuid("a1"); o.olusan = o.olusan || {}; o.olusan[u] = String(d.inputKind); return { inputUuid: u, sceneItemId: 90 + Object.keys(o.olusan).length }; }
    case "RemoveInput": { if (o.olusan && o.olusan[d.inputUuid]) { delete o.olusan[d.inputUuid]; return {}; } return girisBul(d, o) ? {} : { hata: 600 }; }
    case "GetInputMute": { const g = girisBul(d, o); if (!g || !g.ses) return null; return { inputMuted: false }; }
    case "GetInputVolume": { const g = girisBul(d, o); if (!g || !g.ses) return null; return { inputVolumeDb: -6, inputVolumeMul: 0.5 }; }
    case "GetInputAudioMonitorType": return { monitorType: "OBS_MONITORING_TYPE_NONE" };
    // Tanıtım görüntüsünde mikrofonun örnek bir aygıtı seçilidir
    case "GetInputSettings": if (process.env.SAHTE_OBS_ADLAR && (girisBul(d, o) || {}).inputName === AD.mikrofon) return { inputSettings: { device_id: "{0.0.1.00000000}.{aaaa}" }, inputKind: "wasapi_input_capture" };
      return { inputSettings: {}, inputKind: (girisBul(d, o) || {}).inputKind || "" };
    case "GetSceneItemList": {
      const l = durumu(o).icerik[d.sceneUuid]; if (!l) return null;
      return { sceneItems: l.map((ad, i) => { const g = durumu(o).girisler.find((x) => x.inputName === ad);
        return { sceneItemId: i + 1, sceneItemIndex: i, sourceName: ad, sourceUuid: g.inputUuid, inputKind: g.inputKind, isGroup: false, sourceType: "OBS_SOURCE_TYPE_INPUT",
          sceneItemEnabled: !(durumu(o).kapali || {})[d.sceneUuid + "|" + ad], sceneItemLocked: false }; }) };
    }
    // Sahnedeki kaynağın sırası (OBS bölümündeki Yukarı/Aşağı düğmeleri önce bunu sorar); kimlik GetSceneItemList'teki gibi sıra + 1
    case "GetSceneItemIndex": { const l = durumu(o).icerik[d.sceneUuid]; const i = Number(d.sceneItemId) - 1; if (!l || !(i >= 0 && i < l.length)) return null; return { sceneItemIndex: i }; }
    case "GetGroupSceneItemList": return null;
    case "GetSourceFilterList": return { filters: [] };
    case "GetSourceFilterKindList": return { sourceFilterKinds: ["noise_suppress_filter_v2", "gain_filter"] };
    case "GetSourceFilterDefaultSettings": return { defaultFilterSettings: {} };
    case "GetSceneTransitionList": return { transitions: [{ transitionName: "Kesme" }, { transitionName: "Solma" }], currentSceneTransitionName: "Solma" };
    case "GetCurrentSceneTransition": return { transitionName: "Solma", transitionFixed: false, transitionDuration: 300 };
    case "GetSceneCollectionList": return { currentSceneCollectionName: "Deneme", sceneCollections: ["Deneme"] };
    case "GetRecordStatus": if (o.kayit && o.kayit.bas) { const ms = Date.now() - o.kayit.bas; return { outputActive: true, outputPaused: false, outputDuration: ms, outputTimecode: tc(ms), outputBytes: 0 }; }
      return { outputActive: false, outputDuration: 0 };
    case "GetStreamStatus": if (o.yayin && o.yayin.bas) { const ms = Date.now() - (o.yayin.sureBas || o.yayin.bas), kare = Math.floor(ms * 0.06);
      return { outputActive: true, outputReconnecting: !!o.yayin.yeniden, outputTimecode: tc(ms), outputDuration: ms, outputCongestion: 0.05, outputBytes: Math.floor(ms * 750), outputSkippedFrames: Math.floor(kare / 500), outputTotalFrames: kare }; }
      return { outputActive: false, outputDuration: 0 };
    case "GetVersion": return { obsVersion: "30.2.3" + (o.sizinti ? " " + o.sizinti[0] : ""), obsWebSocketVersion: "5.5.4", rpcVersion: 1, availableRequests: [], supportedImageFormats: ["png", "jpg"],
      platform: "windows", platformDescription: "Windows 11 Version 24H2" + (o.sizinti ? " " + o.sizinti.join(" ") : "") };
    case "GetReplayBufferStatus": return { outputActive: !!o.replayKlasor };
    case "GetVirtualCamStatus": return { outputActive: !!o.sanalKamera }; // ayarla({ sanalKamera: true })
    case "GetStudioModeEnabled": return { studioModeEnabled: !!o.studyo };
    case "GetCurrentPreviewScene": return null;
    case "GetVideoSettings": return { baseWidth: 1920, baseHeight: 1080, outputWidth: 1920, outputHeight: 1080, fpsNumerator: 30000, fpsDenominator: 1001 };
    case "GetStats": if (o.canli) { const kare = 1000 + Math.floor((Date.now() - o.acilis) * 0.06);
      return { cpuUsage: 3, memoryUsage: 200, activeFps: 60, renderSkippedFrames: Math.floor(kare * 3 / 1000), renderTotalFrames: kare, outputSkippedFrames: Math.floor(kare / 1000), outputTotalFrames: kare, averageFrameRenderTime: 1 }; }
      return { cpuUsage: 3, memoryUsage: 200, activeFps: 60, renderSkippedFrames: 0, renderTotalFrames: 1000, outputSkippedFrames: 0, outputTotalFrames: 1000, averageFrameRenderTime: 1 };
    // OBS'in bildirdiği kısayol adları (kisayol komutu sadece bunları kabul eder; Z8 Ek 2). o.kisayolYok: liste alınamıyor
    case "GetHotkeyList": return o.kisayolYok ? null : { hotkeys: ["OBSBasic.StartStreaming", "OBSBasic.StopStreaming", "OBSBasic.StartRecording", "OBSBasic.StopRecording", "OBSBasic.Screenshot", "OBSBasic.ResetStats"] };
    case "GetInputKindList": return { inputKinds: [...new Set(durumu(o).girisler.map((g) => g.inputKind)), "browser_source", "image_source", "monitor_capture", "window_capture", "game_capture", "ffmpeg_source"] };
    case "GetRecordDirectory": return { recordDirectory: o.kayitKlasor || o.replayKlasor || "C:\\Deneme" }; // klip kayıt klasörü altında olmalı (Z4 T-2)
    default:
      // Değiştirme istekleri: kabul edilir, hiçbir şey yapılmaz (sahte)
      if (/^(Set|Create|Remove|Toggle|Trigger|Save|Duplicate)/.test(tur)) return {};
      return null;
  }
}

export function sahteObsAc(port, o = {}) {
  return new Promise((coz, red) => {
    const istekler = [], ayrinti = [];
    if (o.yazilir) o.d = { sahneler: SAHNELER.map((x) => ({ ...x })), girisler: GIRISLER.map((x) => ({ ...x })), icerik: JSON.parse(JSON.stringify(ICERIK)), ayar: {} };
    // OBS'te elle değişiklik (yazılır kip): kaynağın ayarına alan yazar ya da (değer undefined) siler
    const elleDegistir = (ad, ayar) => {
      const g = o.d && o.d.girisler.find((x) => x.inputName === ad); if (!g) return false;
      const s = o.d.ayar[g.inputUuid] = o.d.ayar[g.inputUuid] || {};
      for (const [k, v] of Object.entries(ayar)) { if (v === undefined) delete s[k]; else s[k] = v; }
      return true;
    };
    // Kullanıcının OBS'te kendi kurduğu kaynak (yazılır kip): yayındaki sahneye
    const kaynakKur = (ad, tur, ayar = {}) => yazilirCevap("CreateInput", { sceneName: AD.oyun, inputName: ad, inputKind: tur, inputSettings: ayar }, o);
    const sahneKur = (ad) => yazilirCevap("CreateScene", { sceneName: ad }, o);
    const izlemeDegistir = (ad, tur) => yazilirCevap("SetInputAudioMonitorType", { inputName: ad, monitorType: tur }, o);
    const yavasla = (ms) => { o.gecikme = ms; };
    // Bantlar (Z6 Not 29): kullanıcı OBS'te bir öğeyi elle gizler (acik: false) ya da en alta alır (enAlta: true)
    const ogeDegistir = (sahneAd, ad, { acik, enAlta } = {}) => {
      const sh = o.d && o.d.sahneler.find((x) => x.sceneName === sahneAd), l = sh && o.d.icerik[sh.sceneUuid], i = l ? l.indexOf(ad) : -1;
      if (i < 0) return false;
      if (acik === false) yazilirCevap("SetSceneItemEnabled", { sceneUuid: sh.sceneUuid, sceneItemId: i + 1, sceneItemEnabled: false }, o);
      if (enAlta) yazilirCevap("SetSceneItemIndex", { sceneUuid: sh.sceneUuid, sceneItemId: i + 1, sceneItemIndex: 0 }, o);
      olay("SceneItemListReindexed", { sceneUuid: sh.sceneUuid });
      return true;
    };
    // İş kartı FK: kullanıcı OBS'te bir sahneyi elle siler; bir girişin kimliği (yeni OBS'te kimlik değişir) ya da adı değişir
    const elleSahneSil = (ad) => { const i = o.d ? o.d.sahneler.findIndex((x) => x.sceneName === ad) : -1; if (i < 0) return false; delete o.d.icerik[o.d.sahneler[i].sceneUuid]; o.d.sahneler.splice(i, 1); return true; };
    const elleGiris = (ad, { yeniAd, yeniKimlik } = {}) => {
      const g = o.d && o.d.girisler.find((x) => x.inputName === ad); if (!g) return null;
      if (yeniKimlik) { const u = yeniUuid("a1"); o.d.ayar[u] = o.d.ayar[g.inputUuid]; delete o.d.ayar[g.inputUuid]; g.inputUuid = u; }
      if (yeniAd) { for (const l of Object.values(o.d.icerik)) l.forEach((x, i) => { if (x === ad) l[i] = yeniAd; }); g.inputName = yeniAd; }
      return g.inputUuid;
    };
    const wss = new WebSocketServer({ host: "127.0.0.1", port, handleProtocols: (p) => (p.has("obswebsocket.msgpack") ? "obswebsocket.msgpack" : p.has("obswebsocket.json") ? "obswebsocket.json" : false) });
    wss.on("error", red);
    const olay = (eventType, eventData) => { for (const w of wss.clients) w.yolla && w.yolla(5, { eventType, eventIntent: 64, eventData }); };
    const filtreKur = (kaynakAd, ad, tur, ayar = {}) => {
      const l = ((o.d.filtre = o.d.filtre || {})[kaynakAd] = o.d.filtre[kaynakAd] || []);
      l.push({ filterName: ad, filterKind: tur, filterIndex: l.length, filterEnabled: true, filterSettings: { ...ayar } });
      olay("SourceFilterCreated", { sourceName: kaynakAd, filterName: ad, filterKind: tur, filterIndex: l.length - 1, filterSettings: { ...ayar }, defaultFilterSettings: {} });
    };
    const filtreAyarOlayi = (kaynakAd, ad) => {
      const f = ((o.d.filtre || {})[kaynakAd] || []).find((x) => x.filterName === ad);
      if (f) olay("SourceFilterSettingsChanged", { sourceName: kaynakAd, filterName: ad, filterSettings: { ...f.filterSettings } });
    };
    const filtreDegistir = (kaynakAd, ad, ayar) => { yazilirCevap("SetSourceFilterSettings", { sourceName: kaynakAd, filterName: ad, filterSettings: ayar }, o); filtreAyarOlayi(kaynakAd, ad); };
    o.kayit = { bas: 0, yol: "", no: 0 };
    o.yayin = { bas: 0 }; o.acilis = Date.now();
    const yayinBaslat = () => { o.yayin = { bas: Date.now() }; olay("StreamStateChanged", { outputActive: true, outputState: "OBS_WEBSOCKET_OUTPUT_STARTED" }); };
    // Platform bağı koptu / geri geldi (obs-websocket GetOutputStateActive: RECONNECTING false, RECONNECTED true). Süre sayacı OBS'te
    // yeniden bağlanınca baştan sayılabilir: en kötü hâl denensin. obsKopar: program ile OBS arasındaki bağ kopar (yayın sürer).
    const yayinKopar = () => { o.yayin.yeniden = true; o.yayin.sureBas = Date.now(); olay("StreamStateChanged", { outputActive: false, outputState: "OBS_WEBSOCKET_OUTPUT_RECONNECTING" }); };
    const yayinGeriGel = () => { o.yayin.yeniden = false; olay("StreamStateChanged", { outputActive: true, outputState: "OBS_WEBSOCKET_OUTPUT_RECONNECTED" }); };
    const obsKopar = () => { for (const w of wss.clients) w.terminate(); };
    const yayinDurdur = () => { o.yayin = { bas: 0 }; olay("StreamStateChanged", { outputActive: false, outputState: "OBS_WEBSOCKET_OUTPUT_STOPPED" }); };
    const kayitBaslat = () => {
      o.kayit.no++; o.kayit.bas = Date.now(); o.kayit.yol = path.join(o.kayitKlasor || "C:\\Deneme", `Kayit ${o.kayit.no}.mp4`);
      olay("RecordStateChanged", { outputActive: true, outputState: "OBS_WEBSOCKET_OUTPUT_STARTED", outputPath: o.kayit.yol });
    };
    const kayitDurdur = () => {
      olay("RecordStateChanged", { outputActive: true, outputState: "OBS_WEBSOCKET_OUTPUT_STOPPING", outputPath: null });
      const yol = o.kayit.yol; o.kayit.bas = 0;
      if (o.kayitKlasor) { fs.mkdirSync(o.kayitKlasor, { recursive: true }); fs.writeFileSync(yol, Buffer.alloc(2048, 1)); }
      setTimeout(() => olay("RecordStateChanged", { outputActive: false, outputState: "OBS_WEBSOCKET_OUTPUT_STOPPED", outputPath: yol }), 100);
      return yol;
    };
    wss.on("listening", () => coz({ istekler, ayrinti, ayarla: (ek) => Object.assign(o, ek), filtreKur, filtreDegistir, elleDegistir, kaynakKur, sahneKur, izlemeDegistir, yavasla, ogeDegistir, durum: () => o.d, elleSahneSil, elleGiris, studyoAc: (a = true) => { o.studyo = a; if (o.d) o.d.onizleme = a ? o.d.program : null; }, kayitBaslat, kayitDurdur, yayinBaslat, yayinDurdur, yayinKopar, yayinGeriGel, obsKopar, kapat: () => new Promise((c) => { for (const w of wss.clients) w.terminate(); wss.close(() => c()); }) }));
    wss.on("connection", (ws) => {
      const mp = ws.protocol === "obswebsocket.msgpack";
      const yolla = (op, d) => ws.send(mp ? encode({ op, d }, { ignoreUndefined: true }) : JSON.stringify({ op, d }));
      ws.yolla = yolla;
      yolla(0, { obsWebSocketVersion: "5.5.0", rpcVersion: 1 });
      ws.on("message", (ham) => {
        let m; try { m = mp ? decode(ham) : JSON.parse(String(ham)); } catch { return; }
        if (m.op === 1 || m.op === 3) return yolla(2, { negotiatedRpcVersion: 1 });
        if (m.op !== 6 || !m.d) return;
        const { requestType: tur, requestId, requestData } = m.d;
        istekler.push(tur);
        ayrinti.push({ tur, veri: requestData || {} });
        if (o.istekte) o.istekte(tur); // ayarla({ istekte: f }): istek gelince, cevaptan önce (TB: deneme sürerken yayın başlar)
        const y = o.yazilir ? yazilirCevap(tur, requestData || {}, o) : undefined;
        const r = y !== undefined ? y : cevap(tur, requestData || {}, o);
        if (o.gecikme) { const g = o.gecikme; setTimeout(() => yolla(7, { requestType: tur, requestId, requestStatus: { result: true, code: 100 }, responseData: r || undefined }), g); return; }
        if (o.olaylar && y !== undefined && !(y && y.hata) && /^(Create|Remove|SetSceneItem)/.test(tur)) setTimeout(() => olay("SceneItemListReindexed", {}), 20);
        if (r && r.hata) yolla(7, { requestType: tur, requestId, requestStatus: { result: false, code: r.hata, comment: "sahte OBS: " + (r.hata === 601 ? "bu adda bir şey zaten var" : "bulunamadı") } });
        else yolla(7, { requestType: tur, requestId, requestStatus: r ? { result: true, code: 100 } : { result: false, code: 204, comment: "sahte OBS: yok" }, responseData: r || undefined });
        if (tur === "SetSourceFilterSettings" && y && !y.hata) filtreAyarOlayi(requestData.sourceName, requestData.filterName);
        if (tur === "SaveReplayBuffer" && o.replayKlasor) {
          const yol = path.join(o.replayKlasor, `Replay ${istekler.length}.mp4`);
          fs.mkdirSync(o.replayKlasor, { recursive: true });
          fs.writeFileSync(yol, Buffer.alloc(2048, 1));
          setTimeout(() => yolla(5, { eventType: "ReplayBufferSaved", eventIntent: 64, eventData: { savedReplayPath: yol } }), 50);
        }
      });
    });
  });
}

// Ayrı süreç olarak: node araclar/sahte-obs.mjs <port>  (Electron penceresini spawnSync ile bekleyen araçlar için: aynı süreçte
// olsaydı bekleme sırasında cevap veremezdi). Ana süreç kapanınca kapanır.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await sahteObsAc(Number(process.argv[2]) || 18789);
  process.stdout.write("hazir\n");
  process.on("disconnect", () => process.exit(0));
  process.stdin.on("end", () => process.exit(0)); process.stdin.resume();
}
