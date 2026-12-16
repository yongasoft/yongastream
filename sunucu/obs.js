// OBS bağlantısı: OBS WebSocket (v5) ile konuşur, anlık durumu tutar,
// telefondan gelen komutları OBS isteklerine çevirir.
// OBS kapanırsa ya da bağlantı koparsa birkaç saniyede bir kendiliğinden yeniden dener.
import { EventEmitter } from "node:events";
import { OBSWebSocket, EventSubscription } from "obs-websocket-js";
import { kayit } from "./kayit.js";
import { kaynakKoy } from "./yayin-durumu.js";

import { bosDurum, IZLEME, FILTRE_TURLERI, SES_TURLERI, IZINLI_METIN, serbestMetinGecerli, ayarSuz, dbYuvarla, komutHatasi, turkceHata, KARARMA_MS } from "./obs-ortak.js";
import { obsAdlariGor } from "./obs-adlari.js";
import { EkranYontemleri } from "./obs-ekran.js";
import { KomutYontemleri } from "./obs-komut.js";
import { SahneYontemleri } from "./obs-sahne.js";
import { EsitleYontemleri } from "./obs-esitle.js";
import { dilHatasi } from "./dil.js";
// Dosyalar: obs.js (bağlantı, olaylar, durum okuma), obs-ekran.js (ekran kaynakları, tam ekran kamera),
// obs-komut.js (telefon komutları), obs-sahne.js (şablondan sahne kurma, kamera taşıma), obs-esitle.js ("OBS'e hepsini gönder"),
// obs-ortak.js (yardımcılar ve sabitler)

export class ObsBaglanti extends EventEmitter {
  constructor({ adres, sifre, bilgiAl }) {
    super();
    this.adres = adres;
    this.sifre = sifre;
    this.bilgiAl = bilgiAl; // her denemeden önce güncel adres/şifre (OBS'in kendi ayar dosyasından)
    this.obs = new OBSWebSocket();
    this.bagli = false;
    this.denemeZamanlayici = null;
    this.bekleme = 2000; // yeniden deneme aralığı, en fazla 15 sn'ye kadar büyür
    this.sonHata = "";
    this.durum = bosDurum();
    // Sahneler ve sesler arayüze adıyla gider, ama OBS'e kalıcı kimlikle (UUID) komut verilir.
    this.sahneKimlik = new Map(); // ad -> uuid
    this.sesKimlik = new Map();   // ad -> uuid
    this.kaynakKimlik = Object.create(null); // "Sahne › Kaynak" -> { sahneUuid, itemId }
    this.filtreVarsayilan = {};   // filtre türü -> OBS'in varsayılan ayarları
    this.olaylariBagla();
    kaynakKoy("obs", () => this.bagli && this.durum.yayin);
  }

  baslat() { this.dene(); }

  // Tek seferde tek deneme çalışır. "Bağlı" sayılmak için hem bağlantı kurulmalı hem OBS'in bütün listeleri
  // okunabilmeli (OBS açılırken bağlantıyı kabul edip "henüz hazır değilim" diyebiliyor).
  // Eskiden yarım kalan denemenin zamanlayıcısı sağlam bağlantıyı 2 sn'de bir koparıp yeniden kuruyordu
  // (ekranda sürekli "bağlantı koptu" yanıp sönmesi); bu yüzden bağlıyken ya da deneme sürerken yeni deneme başlamaz.
  async dene() {
    clearTimeout(this.denemeZamanlayici);
    if (this.deneniyor || this.bagli) return;
    this.deneniyor = true;
    if (this.bilgiAl) { try { const b = this.bilgiAl(); this.adres = b.adres; this.sifre = b.sifre; } catch { /* eskisiyle dene */ } }
    try {
      await this.obs.connect(this.adres, this.sifre || undefined, { eventSubscriptions: this.abonelik() });
      await Promise.race([
        this.hepsiniOku(),
        new Promise((_, red) => setTimeout(() => red(dilHatasi("sunucu.obs.obs15SnIcinde")), 15000)),
      ]);
      this.bagli = true;
      this.bekleme = 2000;
      this.sonHata = "";
      kayit.bilgi("OBS'e bağlanıldı", this.adres);
      this.emit("baglanti", "bagli");
      this.istatistikBaslat();
    } catch (h) {
      const mesaj = turkceHata(h);
      if (mesaj !== this.sonHata) kayit.uyari("OBS'e bağlanılamadı", mesaj);
      this.sonHata = mesaj;
      try { await this.obs.disconnect(); } catch { /* zaten kapalı */ }
    } finally {
      this.deneniyor = false;
    }
    clearTimeout(this.denemeZamanlayici);
    if (!this.bagli) this.yenidenDene();
  }

  // Abone olunan OBS olayları. Ses seviyesi (InputVolumeMeters, saniyede ~20 kez) sadece mikser.js isteyince eklenir:
  // mikser en az bir cihazda açıkken ya da konuşma uyarısı çalışırken. İstek bağlantı koparken de hatırlanır.
  abonelik() {
    return EventSubscription.General | EventSubscription.Config | EventSubscription.Scenes | EventSubscription.Inputs | EventSubscription.Outputs
      | EventSubscription.Ui | EventSubscription.SceneItems | EventSubscription.Filters | EventSubscription.Transitions
      | (this.seviyeIstek ? EventSubscription.InputVolumeMeters : 0);
  }
  seviyeAboneligi(acik) {
    acik = !!acik;
    if (acik === !!this.seviyeIstek) return;
    this.seviyeIstek = acik;
    if (this.bagli) this.obs.reidentify({ eventSubscriptions: this.abonelik() }).catch((h) => kayit.uyari("OBS ses seviyesi aboneliği değiştirilemedi", h && h.message));
  }

  // Yayın durumu göstergeleri: OBS olay göndermez, sorulur. Bağlıyken 2 sn'de bir, tek sorgu bütün cihazlara yayılır.
  // Bit hızı iki ölçüm arasındaki gönderilen bayt farkından hesaplanır.
  istatistikBaslat() {
    clearInterval(this.istatZ);
    this.oncekiBayt = null;
    this.istatZ = setInterval(() => this.istatistikOku().then(() => { this.istatHata = ""; }, (h) => {
      const m = (h && h.message) || String(h);
      if (m !== this.istatHata) kayit.uyari("OBS istatistikleri okunamadı", m);
      this.istatHata = m;
    }), 2000);
  }
  async istatistikOku() {
    if (!this.bagli) { clearInterval(this.istatZ); return; }
    const o = this.obs, d = this.durum;
    const s = await o.call("GetStats");
    const y = d.yayin ? await o.call("GetStreamStatus").catch(() => null) : null;
    let kbps = null;
    if (y) {
      const simdi = Date.now();
      if (this.oncekiBayt && y.outputBytes >= this.oncekiBayt.b) kbps = Math.round(((y.outputBytes - this.oncekiBayt.b) * 8) / (simdi - this.oncekiBayt.t));
      this.oncekiBayt = { b: y.outputBytes, t: simdi };
    } else this.oncekiBayt = null;
    const yuzde = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
    this.emit("istatistik", {
      cpu: Math.round(s.cpuUsage * 10) / 10, ramMb: Math.round(s.memoryUsage), diskGb: Math.round(s.availableDiskSpace / 1024),
      fps: Math.round(s.activeFps * 10) / 10, cizimMs: Math.round(s.averageFrameRenderTime * 10) / 10,
      cizimDusen: yuzde(s.renderSkippedFrames, s.renderTotalFrames), kodlamaDusen: yuzde(s.outputSkippedFrames, s.outputTotalFrames),
      yayin: !!y, kbps, agDusen: y ? yuzde(y.outputSkippedFrames, y.outputTotalFrames) : null,
      tikanma: y ? Math.round((y.outputCongestion || 0) * 100) : null, yenidenBaglaniyor: y ? !!y.outputReconnecting : false,
    });
  }

  // Bağlantı ayarı değişince: bağlıysa kopar (kopunca kendiliğinden yeniden dener), değilse hemen dene
  yeniden() {
    this.bekleme = 2000;
    if (this.bagli) { this.obs.disconnect().catch(() => {}); return; }
    clearTimeout(this.denemeZamanlayici);
    this.denemeZamanlayici = setTimeout(() => this.dene(), 300);
  }

  yenidenDene() {
    clearTimeout(this.denemeZamanlayici);
    this.denemeZamanlayici = setTimeout(() => this.dene(), this.bekleme);
    this.bekleme = Math.min(this.bekleme * 1.5, 15000);
  }

  olaylariBagla() {
    const o = this.obs;
    o.on("ConnectionClosed", (h) => {
      const oncedenBagli = this.bagli;
      this.bagli = false;
      if (oncedenBagli) {
        kayit.uyari("OBS bağlantısı koptu", turkceHata(h));
        this.emit("baglanti", "kopuk");
      }
      // Deneme sürerken kapanırsa yeniden denemeyi dene() kendisi planlar
      if (!this.deneniyor) this.yenidenDene();
    });

    // Sahneler
    o.on("CurrentProgramSceneChanged", (e) => {
      this.durum.program = e.sceneName;
      // Mola sahnesinden elle (OBS'ten ya da başka düğmeyle) çıkılırsa mola modu biter
      const m = this.durum.mola;
      if (m && this.sahneKimlik.get(e.sceneName) !== m.sahneUuid && !this.molaGeciyor) this.durum.mola = null;
      this.degisti();
    });
    o.on("CurrentPreviewSceneChanged", (e) => { this.durum.onizleme = e.sceneName; this.degisti(); });
    o.on("SceneListChanged", () => this.sahneleriOku().then(() => this.degisti()));
    o.on("SceneNameChanged", () => this.sahneleriOku().then(() => this.degisti()));
    o.on("StudioModeStateChanged", async (e) => {
      this.durum.studyo = e.studioModeEnabled;
      // Stüdyo modu açılınca önizlemedeki sahneyi öğren (olay gelmeyebiliyor)
      if (e.studioModeEnabled) {
        try { this.durum.onizleme = (await o.call("GetCurrentPreviewScene")).currentPreviewSceneName; } catch { /* önemsiz */ }
      } else this.durum.onizleme = null;
      this.degisti();
    });

    // Sesler
    o.on("InputMuteStateChanged", (e) => {
      if (e.inputName in this.durum.sesler) { this.durum.sesler[e.inputName] = e.inputMuted; this.degisti(); }
    });
    for (const olay of ["InputCreated", "InputRemoved", "InputNameChanged"]) {
      o.on(olay, () => this.sesleriOku().then(() => this.degisti()));
    }

    // Yayın / kayıt / replay / sanal kamera
    o.on("StreamStateChanged", (e) => {
      // İnternet kısa kesilince OBS yayını bitirmez, yeniden bağlanır; obs-websocket o sırada outputActive: false gönderir
      // (EventHandler_Outputs.cpp GetOutputStateActive). Yayın sürer, süre aynı kalır; sadece "yeniden bağlanıyor" görünür.
      const yeniden = e.outputState === "OBS_WEBSOCKET_OUTPUT_RECONNECTING", acik = e.outputActive || yeniden;
      if (acik !== this.durum.yayin) this.durum.yayinBaslangic = acik ? Date.now() : 0;
      this.durum.yayin = acik; this.durum.yayinYenidenBaglaniyor = yeniden; this.degisti();
    });
    o.on("RecordStateChanged", (e) => {
      if (e.outputActive !== this.durum.kayit) this.durum.kayitBaslangic = e.outputActive ? Date.now() : 0;
      this.durum.kayit = e.outputActive; this.degisti();
    });
    o.on("ReplayBufferStateChanged", (e) => { this.durum.replay = e.outputActive; this.degisti(); });
    o.on("VirtualcamStateChanged", (e) => { this.durum.sanalKamera = e.outputActive; this.degisti(); });
    o.on("CurrentSceneCollectionChanged", () => this.hepsiniOku().then(() => this.degisti()));

    // Sahnelerin içindeki kaynaklar ve filtreler: OBS'te (ya da bizden) bir şey eklenince/silinince/adı değişince
    // listeler kendiliğinden yenilenir; böylece kütüphanedeki "Senin OBS'in" bölümü hep güncel kalır.
    o.on("SceneItemEnableStateChanged", (e) => {
      const k = Object.entries(this.kaynakKimlik).find(([, v]) => v.sahneUuid === e.sceneUuid && v.itemId === e.sceneItemId);
      if (k) this.durum.kaynaklar[k[0]] = e.sceneItemEnabled;
      const oge = (this.durum.sahneIcerik[e.sceneUuid] || []).find((i) => i.id === e.sceneItemId);
      if (oge) oge.acik = e.sceneItemEnabled;
      if (k || oge) this.degisti();
    });
    o.on("SceneItemLockStateChanged", (e) => {
      const oge = (this.durum.sahneIcerik[e.sceneUuid] || []).find((i) => i.id === e.sceneItemId);
      if (oge) { oge.kilitli = e.sceneItemLocked; this.degisti(); }
    });
    o.on("SourceFilterEnableStateChanged", (e) => {
      const k = e.sourceName + " › " + e.filterName;
      if (k in this.durum.filtreAcik) { this.durum.filtreAcik[k] = e.filterEnabled; this.degisti(); }
    });
    for (const olay of ["SceneItemCreated", "SceneItemRemoved", "SceneItemListReindexed", "SourceFilterCreated", "SourceFilterRemoved",
      "SourceFilterNameChanged", "InputCreated", "InputRemoved", "InputNameChanged", "SceneListChanged", "SceneNameChanged"]) {
      o.on(olay, () => this.icerikYenile());
    }
    o.on("SourceFilterListReindexed", () => this.icerikYenile());
    o.on("CurrentSceneTransitionChanged", (e) => { this.durum.gecisSecili = e.transitionName; this.gecisSuresiOku().then(() => this.degisti()); });
    o.on("CurrentSceneTransitionDurationChanged", (e) => { this.durum.gecisSure = e.transitionDuration; this.degisti(); });

    // Ses ayar menüsü (düğmeye uzun basınca): seviye, izleme, aygıt ve filtre ayarları OBS'ten gelen olaylarla güncel tutulur.
    // Kaydırırken çok olay gelir; birleştirilip seyrek gönderilir.
    o.on("InputVolumeChanged", (e) => {
      const a = this.durum.sesAyar[e.inputName];
      if (a) { a.seviye = dbYuvarla(e.inputVolumeDb); this.degistiBirlestir(); }
    });
    // Canlı ses seviyesi (sadece abone olunduysa gelir): ham hali mikser.js'e; seyreltme ve cihazlara gönderme orada
    o.on("InputVolumeMeters", (e) => this.emit("seviye", (e && e.inputs) || []));
    o.on("InputAudioMonitorTypeChanged", (e) => {
      const a = this.durum.sesAyar[e.inputName];
      if (a) { a.izleme = IZLEME[e.monitorType] || "kapali"; this.degisti(); }
    });
    o.on("InputSettingsChanged", (e) => {
      const a = this.durum.sesAyar[e.inputName];
      if (a && a.cihaz != null) { a.cihaz = (e.inputSettings && e.inputSettings.device_id) || "default"; this.degisti(); }
    });
    o.on("SourceFilterSettingsChanged", (e) => {
      const f = this.durum.filtreAyar[e.sourceName + " › " + e.filterName];
      if (f) { f.ayar = { ...(this.filtreVarsayilan[f.tur] || {}), ...e.filterSettings }; this.degistiBirlestir(); }
    });
  }

  degistiBirlestir() {
    if (this.birlestirZ) return;
    this.birlestirZ = setTimeout(() => { this.birlestirZ = null; this.degisti(); }, 100);
  }

  // Art arda gelen olayları birleştirip içerik listelerini bir kez okur
  icerikYenile() {
    clearTimeout(this.icerikZ);
    this.icerikZ = setTimeout(() => {
      this.icerikOku().then(() => this.degisti(), (h) => kayit.uyari("OBS listeleri okunamadı", h.message));
    }, 150);
  }

  async icerikOku() {
    await this.kaynaklariOku();
    await this.filtreleriOku();
  }

  // Sahnelerin içeriği:
  //  - durum.sahneIcerik[sahneUuid] = OBS'teki sıra (üstten alta) ile bütün öğeler (OBS bölümünde listelenir)
  //  - durum.kaynaklar["Sahne › Kaynak"] = görünür mü (göster/gizle düğmeleri için; ses kaynakları hariç)
  async kaynaklariOku() {
    // Ada göre tutulan nesneler prototipsiz: OBS'teki bir kaynağın adı "__proto__" olsa da nesne bozulmaz
    const kaynaklar = Object.create(null), kimlik = Object.create(null), icerik = {};
    for (const [sahne, sahneUuid] of this.sahneKimlik) {
      try {
        const { sceneItems } = await this.obs.call("GetSceneItemList", { sceneUuid: sahneUuid });
        icerik[sahneUuid] = sceneItems.slice().sort((a, b) => b.sceneItemIndex - a.sceneItemIndex).map((i) => ({
          id: i.sceneItemId, ad: i.sourceName, kaynakUuid: i.sourceUuid, tur: i.inputKind || (i.isGroup ? "grup" : i.sourceType),
          acik: i.sceneItemEnabled, kilitli: i.sceneItemLocked, ses: this.sesKimlik.has(i.sourceName),
        }));
        for (const i of sceneItems) {
          if (this.sesKimlik.has(i.sourceName)) continue;
          const ad = sahne + " › " + i.sourceName;
          kaynaklar[ad] = i.sceneItemEnabled;
          kimlik[ad] = { sahneUuid, itemId: i.sceneItemId, kaynakUuid: i.sourceUuid };
        }
      } catch { /* sahne o arada silinmiş olabilir */ }
    }
    this.durum.kaynaklar = kaynaklar;
    this.durum.sahneIcerik = icerik;
    this.kaynakKimlik = kimlik;
  }

  // Filtreler: bütün kaynak ve sahnelerde, "Kaynak › Filtre" adıyla
  async filtreleriOku() {
    const { inputs } = await this.obs.call("GetInputList");
    const kaynakAdlari = [...inputs.map((g) => g.inputName), ...this.sahneKimlik.keys()];
    const liste = [], acik = Object.create(null), ayar = Object.create(null);
    await Promise.all(kaynakAdlari.map(async (ad) => {
      try {
        const { filters } = await this.obs.call("GetSourceFilterList", { sourceName: ad });
        for (const f of filters) {
          const k = ad + " › " + f.filterName; liste.push(k); acik[k] = f.filterEnabled;
          // OBS sadece değiştirilmiş ayarları verir; eksikler filtre türünün varsayılanlarından tamamlanır
          ayar[k] = { kaynak: ad, filtre: f.filterName, tur: f.filterKind, sira: f.filterIndex,
            ayar: { ...(await this.filtreVarsayilaniOku(f.filterKind)), ...f.filterSettings } };
        }
      } catch { /* filtre desteklemeyen kaynak */ }
    }));
    this.durum.filtreler = liste.sort((a, b) => a.localeCompare(b, "tr"));
    this.durum.filtreAcik = acik;
    this.durum.filtreAyar = ayar;
  }

  async filtreVarsayilaniOku(tur) {
    if (!(tur in this.filtreVarsayilan)) {
      this.filtreVarsayilan[tur] = await this.obs.call("GetSourceFilterDefaultSettings", { filterKind: tur })
        .then((r) => r.defaultFilterSettings || {}, () => ({}));
    }
    return this.filtreVarsayilan[tur];
  }

  async gecisleriOku() {
    try {
      const r = await this.obs.call("GetSceneTransitionList");
      this.durum.gecisler = r.transitions.map((t) => t.transitionName);
      this.durum.gecisSecili = r.currentSceneTransitionName;
    } catch { this.durum.gecisler = []; }
    await this.gecisSuresiOku();
  }

  // Sabit süreli geçişlerde (Kesme) süre yoktur: null
  async gecisSuresiOku() {
    this.durum.gecisSure = await this.obs.call("GetCurrentSceneTransition")
      .then((r) => (r.transitionFixed ? null : r.transitionDuration), () => null);
  }

  // Ses kaynağının ayar menüsündeki değerleri: seviye (dB), izleme, giriş/çıkış aygıtı (aygıtı olmayan türde null)
  async sesAyarOku(g) {
    const o = this.obs;
    const [v, m, s] = await Promise.all([
      o.call("GetInputVolume", { inputUuid: g.inputUuid }),
      o.call("GetInputAudioMonitorType", { inputUuid: g.inputUuid }).catch(() => ({})),
      o.call("GetInputSettings", { inputUuid: g.inputUuid }).catch(() => ({ inputSettings: {} })),
    ]);
    const aygitli = /^(wasapi_(input|output)_capture|pulse_(input|output)_capture|coreaudio_(input|output)_capture)$/.test(g.inputKind);
    return {
      seviye: dbYuvarla(v.inputVolumeDb), izleme: IZLEME[m.monitorType] || "kapali", tur: g.inputKind,
      cihaz: aygitli ? (s.inputSettings.device_id || "default") : null,
    };
  }

  // Filtrenin açık/kapalı durumunu ve ayarlarını OBS'e gönderir; sadece değişen alanlar gider.
  async filtreUygula(k, yeni) {
    const d = this.durum, simdi = d.filtreAyar[k];
    if (!simdi) throw dilHatasi("sunucu.obs.filtreObsTeBulunamadi", { k: k });
    const kimlik = { sourceName: simdi.kaynak, filterName: simdi.filtre };
    if (typeof yeni.acik === "boolean" && yeni.acik !== d.filtreAcik[k]) {
      await this.obs.call("SetSourceFilterEnabled", { ...kimlik, filterEnabled: yeni.acik });
    }
    const degisen = ayarSuz(yeni.ayar, simdi.ayar);
    if (Object.keys(degisen).length) await this.obs.call("SetSourceFilterSettings", { ...kimlik, filterSettings: degisen, overlay: true });
  }

  // Bir kaynağın filtre listesini menüdeki taslağa göre uygular: önce silinenler, sonra yeni eklenenler, sonra ayar değişiklikleri.
  // Her şey "Onayla" ile tek seferde gelir; yeni filtre sadece izin verilen türlerden ve OBS varsayılanlarına göre ayarlarla açılır.
  async filtreleriUygula(kaynak, liste) {
    const o = this.obs, d = this.durum;
    if (!Array.isArray(liste)) return;
    for (const f of liste) {
      if (!f || typeof f.ad !== "string" || !f.sil) continue;
      const k = kaynak + " › " + f.ad;
      if (d.filtreAyar[k]) await o.call("RemoveSourceFilter", { sourceName: kaynak, filterName: f.ad });
    }
    for (const f of liste) {
      if (!f || typeof f.ad !== "string" || f.sil) continue;
      if (f.yeni) {
        if (!FILTRE_TURLERI[f.tur]) throw dilHatasi("sunucu.obs.buFiltreTuruEklenemez", { tur: f.tur });
        const { filters } = await o.call("GetSourceFilterList", { sourceName: kaynak });
        const temel = String(f.ad).trim().slice(0, 60) || FILTRE_TURLERI[f.tur];
        let ad = temel, n = 2;
        while (filters.some((x) => x.filterName === ad)) ad = temel + " " + n++;
        const varsayilan = await this.filtreVarsayilaniOku(f.tur);
        await o.call("CreateSourceFilter", { sourceName: kaynak, filterName: ad, filterKind: f.tur, filterSettings: ayarSuz(f.ayar, varsayilan) });
        if (f.acik === false) await o.call("SetSourceFilterEnabled", { sourceName: kaynak, filterName: ad, filterEnabled: false });
      } else await this.filtreUygula(kaynak + " › " + f.ad, f);
    }
  }

  // Kaynağın ayarları (OBS'in varsayılanlarıyla birleşik) ve seçenek listesi olan ayarları (pencere, aygıt, mod…).
  // OBS ayar türlerini bildirmez; listesi olan ayar, liste sorulunca cevap veren ayardır.
  async kaynakOzellikOku(uuid) {
    const o = this.obs;
    const r = await o.call("GetInputSettings", { inputUuid: uuid });
    const varsayilan = await o.call("GetInputDefaultSettings", { inputKind: r.inputKind }).then((x) => x.defaultInputSettings || {}, () => ({}));
    const ayar = { ...varsayilan, ...r.inputSettings };
    const listeler = {};
    await Promise.all(Object.keys(ayar).filter((k) => typeof ayar[k] === "string" || typeof ayar[k] === "number").map(async (k) => {
      try {
        const { propertyItems } = await o.call("GetInputPropertiesListPropertyItems", { inputUuid: uuid, propertyName: k });
        if (propertyItems.length) listeler[k] = propertyItems.map((i) => ({ ad: i.itemName, deger: i.itemValue, acik: i.itemEnabled !== false }));
      } catch { /* listesi olmayan ayar */ }
    }));
    const { inputs } = await o.call("GetInputList");
    const ad = (inputs.find((g) => g.inputUuid === uuid) || {}).inputName || "";
    // Sadece basit ayarlar gider (nesne/dizi olanlar, ör. yazı tipi, telefondan değiştirilmez)
    const basit = Object.fromEntries(Object.entries(ayar).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)));
    return { ad, tur: r.inputKind, ayar: basit, listeler };
  }

  // OBS'te bulunan (eklentisi kurulu) filtre türleri; eski OBS bu soruyu bilmiyorsa bütün liste sunulur
  async filtreTurleriOku() {
    if (!this.filtreTurleri) {
      this.filtreTurleri = await this.obs.call("GetSourceFilterKindList").then((r) => r.sourceFilterKinds, () => Object.keys(FILTRE_TURLERI));
    }
    return Object.keys(FILTRE_TURLERI).filter((t) => this.filtreTurleri.includes(t)).map((t) => ({ tur: t, ad: FILTRE_TURLERI[t], ses: SES_TURLERI.includes(t) }));
  }

  // Bağlantı tam kurulmadan (OBS açılırken) gelen olaylar cihazlara yarım durum göndermesin
  degisti() { if (this.bagli) this.emit("durum", this.durumKopya()); }
  durumKopya() { return JSON.parse(JSON.stringify(this.durum)); }

  async hepsiniOku() {
    await this.sahneleriOku();
    await this.sesleriOku();
    await this.icerikOku();
    await this.gecisleriOku();
    this.durum.koleksiyon = await this.obs.call("GetSceneCollectionList").then((r) => r.currentSceneCollectionName, () => "");
    const [yayin, kayitD, studyo] = await Promise.all([
      this.obs.call("GetStreamStatus"),
      this.obs.call("GetRecordStatus"),
      this.obs.call("GetStudioModeEnabled"),
    ]);
    const d = this.durum;
    // Platforma yeniden bağlanırken OBS'in süre sayacı baştan başlayabilir: aynı yayının bilinen başlangıcı korunur
    const yeniden = !!yayin.outputReconnecting, eskiBas = d.yayin && (yeniden || d.yayinYenidenBaglaniyor) ? d.yayinBaslangic : 0;
    d.yayin = !!yayin.outputActive || yeniden;
    d.yayinYenidenBaglaniyor = yeniden;
    d.yayinBaslangic = d.yayin ? eskiBas || Date.now() - (yayin.outputDuration || 0) : 0;
    d.kayit = kayitD.outputActive;
    d.kayitBaslangic = kayitD.outputActive ? Date.now() - (kayitD.outputDuration || 0) : 0;
    d.studyo = studyo.studioModeEnabled;
    // Replay ve sanal kamera OBS'te ayarlı değilse hata verir; o zaman kapalı say.
    d.replay = await this.obs.call("GetReplayBufferStatus").then((r) => r.outputActive, () => false);
    d.sanalKamera = await this.obs.call("GetVirtualCamStatus").then((r) => r.outputActive, () => false);
  }

  async sahneleriOku() {
    const r = await this.obs.call("GetSceneList");
    // OBS listeyi alttan üste verir; arayüzde OBS'teki gibi üstten alta görünsün
    const sahneler = r.scenes.slice().sort((a, b) => b.sceneIndex - a.sceneIndex);
    this.sahneKimlik = new Map(sahneler.map((s) => [s.sceneName, s.sceneUuid]));
    this.durum.sahneler = sahneler.map((s) => s.sceneName);
    obsAdlariGor(this.durum.sahneler, true);
    this.durum.sahneKimlik = Object.fromEntries(this.sahneKimlik);
    this.durum.program = r.currentProgramSceneName;
    this.durum.onizleme = r.currentPreviewSceneName || null;
  }

  async sesleriOku() {
    const { inputs } = await this.obs.call("GetInputList");
    obsAdlariGor(inputs.map((g) => g.inputName), false);
    const sesler = Object.create(null), sesAyar = Object.create(null);
    const kimlik = new Map();
    // Kendi ekran kaynaklarımız ("yongastream · …") ses listesine girmez. Daha önce ses yönlendirmesi açık
    // eklenmiş olanlar düzeltilir, böylece OBS mikserinden de kalkarlar.
    const bizim = inputs.filter((g) => g.inputName.startsWith("yongastream · "));
    for (const g of bizim) {
      try {
        const { inputSettings } = await this.obs.call("GetInputSettings", { inputUuid: g.inputUuid });
        if (inputSettings.reroute_audio) await this.obs.call("SetInputSettings", { inputUuid: g.inputUuid, inputSettings: { reroute_audio: false } });
      } catch { /* önemsiz */ }
    }
    // Ses kaynağı olup olmadığını anlamanın en sağlam yolu: sessiz durumu sorulabiliyor mu?
    await Promise.all(inputs.filter((g) => !bizim.includes(g)).map(async (g) => {
      try {
        const m = await this.obs.call("GetInputMute", { inputUuid: g.inputUuid });
        sesler[g.inputName] = m.inputMuted;
        kimlik.set(g.inputName, g.inputUuid);
        sesAyar[g.inputName] = await this.sesAyarOku(g).catch(() => ({ seviye: 0, izleme: "kapali", cihaz: null, tur: g.inputKind }));
      } catch { /* sesi olmayan kaynak */ }
    }));
    this.durum.sesler = sesler;
    this.durum.sesAyar = sesAyar;
    this.sesKimlik = kimlik;
    this.durum.sesKimlik = Object.fromEntries(kimlik);
  }
}

// obs-ekran.js, obs-komut.js ve obs-sahne.js'teki yöntemler aynı sınıfa eklenir: dışarıdan bakınca tek bir ObsBaglanti vardır
for (const kaynak of [EkranYontemleri, KomutYontemleri, SahneYontemleri, EsitleYontemleri]) {
  for (const ad of Object.getOwnPropertyNames(kaynak.prototype)) {
    if (ad === "constructor") continue;
    if (Object.prototype.hasOwnProperty.call(ObsBaglanti.prototype, ad)) throw dilHatasi("sunucu.obs.obsYontemiIkiKez", { ad: ad });
    Object.defineProperty(ObsBaglanti.prototype, ad, Object.getOwnPropertyDescriptor(kaynak.prototype, ad));
  }
}
