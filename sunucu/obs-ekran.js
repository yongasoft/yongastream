// OBS parçası: yongastream ekranlarını (mola, sosyal bant, kayan bant, kesme işareti) OBS'e kaynak olarak ekleme
// ve tam ekran kamera. Bu yöntemler obs.js'teki ObsBaglanti sınıfına eklenir (this = ObsBaglanti).
import { kayit } from "./kayit.js";
import { bosDurum, IZLEME, FILTRE_TURLERI, SES_TURLERI, IZINLI_METIN, serbestMetinGecerli, ayarSuz, dbYuvarla, komutHatasi, turkceHata, KARARMA_MS, SES_EFEKTI_AYAR } from "./obs-ortak.js";

import { dilHatasi } from "./dil.js";
import { obsAd, obsAdTuru, tamEkranMi } from "./obs-adlari.js";
import { ayrilmisAdMi, izHesapla, IZ_ALANI } from "./obs-esitle.js";
export class EkranYontemleri {
  // yongastream ekranını (mola, başlıyor, sosyal bant…) OBS'te seçilen sahneye tarayıcı kaynağı olarak ekler.
  // Aynı adlı kaynak zaten varsa yenisi açılmaz: adresi güncellenir ve o sahnede yoksa sahneye eklenir.
  async ekranKaynagiEkle({ ad, url, sahneUuid }) {
    if (!this.bagli) throw dilHatasi("sunucu.obsEkran.obsEBagliDegil");
    const sahneAdi = [...this.sahneKimlik].find(([, u]) => u === sahneUuid)?.[0];
    if (!sahneAdi) throw dilHatasi("sunucu.obsEkran.sahneBulunamadiObsTe");
    const kaynakAdi = "yongastream · " + ad;
    // Programın sabit ekranlarının (sosyal bant, kayan bant, kesme işareti) ve sahnelerinin adı başka ekrana verilemez: kaynakları ezilmez
    // (toplu gönderme ile aynı koruma, obs-esitle.js ayrilmisAdMi)
    if (ayrilmisAdMi(kaynakAdi, url)) throw dilHatasi("sunucu.obsEkran.adProgramaAyrilmis");
    // reroute_audio kapalı: ekran sayfası OBS'in ses mikserinde ayrı kanal olarak görünmez (karışıklık yapıyordu);
    // zil sesi bilgisayarın hoparlöründen çalar ve "Masaüstü Ses" ile yayına gider.
    const ayarlar = { url, width: 1920, height: 1080, reroute_audio: false, restart_when_active: false, shutdown: false };
    // "OBS'e hepsini gönder"in parmak izi de yazılır: toplu yol bu kaynağı "Aynı" görür, "Değişmiş" sanmaz (iş kartı FK)
    ayarlar[IZ_ALANI] = izHesapla({ ...ayarlar });
    const { inputs } = await this.obs.call("GetInputList");
    const var_ = inputs.find((g) => g.inputName === kaynakAdi);
    if (var_) {
      await this.obs.call("SetInputSettings", { inputUuid: var_.inputUuid, inputSettings: ayarlar });
      const { sceneItems } = await this.obs.call("GetSceneItemList", { sceneUuid: sahneUuid });
      if (!sceneItems.some((i) => i.sourceUuid === var_.inputUuid)) {
        await this.obs.call("CreateSceneItem", { sceneUuid: sahneUuid, sourceUuid: var_.inputUuid, sceneItemEnabled: true });
      }
      return { kaynakAdi, sahneAdi, yeni: false };
    }
    await this.obs.call("CreateInput", { sceneUuid: sahneUuid, inputName: kaynakAdi, inputKind: "browser_source", inputSettings: ayarlar, sceneItemEnabled: true });
    return { kaynakAdi, sahneAdi, yeni: true };
  }

  // Bir yongastream bandını (sosyal bant, kayan bant, bilgi bandı) yayındaki sahnede görünür ve en üstte yapar (Z6 Not 29):
  // sahnede yoksa eklenir (ekle verilmişse onunla, yoksa katmanEkle), gizliyse açılır, başka kaynağın altındaysa en üste alınır.
  // Uyarı vermez, işi kendisi yapar. Sahnenin güncel listesi OBS'ten okunur (az önceki değişiklik henüz gelmemiş olabilir).
  // Döner: { eklendi, acildi, tasindi, sahne }
  async katmanOneAl(ad, url, ekAyar, ekle) {
    const d = this.durum, sonuc = { eklendi: false, acildi: false, tasindi: false, sahne: d.program };
    const sahneUuid = this.bagli && this.sahneKimlik.get(d.program);
    if (!sahneUuid) return sonuc;
    const { sceneItems } = await this.obs.call("GetSceneItemList", { sceneUuid: sahneUuid });
    const oge = sceneItems.filter((i) => i.sourceName === ad).sort((a, b) => b.sceneItemIndex - a.sceneItemIndex)[0];
    if (!oge) { sonuc.eklendi = !!(ekle ? await ekle(sahneUuid) : await this.katmanEkle(ad, url, ekAyar)); return sonuc; }
    if (!oge.sceneItemEnabled) {
      await this.obs.call("SetSceneItemEnabled", { sceneUuid: sahneUuid, sceneItemId: oge.sceneItemId, sceneItemEnabled: true });
      sonuc.acildi = true;
    }
    // OBS'te sıra 0 = en alttaki katman
    const ust = Math.max(...sceneItems.map((i) => i.sceneItemIndex));
    if (oge.sceneItemIndex < ust) {
      await this.obs.call("SetSceneItemIndex", { sceneUuid: sahneUuid, sceneItemId: oge.sceneItemId, sceneItemIndex: ust });
      sonuc.tasindi = true;
    }
    return sonuc;
  }

  // Saydam bir yongastream katmanını (kesme işareti, kayan bant) yayındaki sahnede yoksa en üste ekler.
  // Eklediyse true döner. Art arda basışta iki kez eklenmesin diye sahne+ad başına 3 sn beklenir.
  async katmanEkle(ad, url, ekAyar) {
    if (!this.bagli) return false;
    const o = this.obs, d = this.durum, sahneUuid = this.sahneKimlik.get(d.program);
    if (!sahneUuid || (d.sahneIcerik[sahneUuid] || []).some((i) => i.ad === ad)) return false;
    this.katmanEklenen = this.katmanEklenen || new Map();
    const anahtar = sahneUuid + "|" + ad;
    if (Date.now() - (this.katmanEklenen.get(anahtar) || 0) < 3000) return false;
    this.katmanEklenen.set(anahtar, Date.now());
    const { inputs } = await o.call("GetInputList");
    const var_ = inputs.find((g) => g.inputName === ad);
    if (var_) await o.call("CreateSceneItem", { sceneUuid: sahneUuid, sourceUuid: var_.inputUuid, sceneItemEnabled: true });
    else {
      const { baseWidth, baseHeight } = await o.call("GetVideoSettings");
      await o.call("CreateInput", { sceneUuid: sahneUuid, inputName: ad, inputKind: "browser_source", sceneItemEnabled: true,
        inputSettings: { url, width: baseWidth || 1920, height: baseHeight || 1080, reroute_audio: false, restart_when_active: false, shutdown: false, ...(ekAyar || {}) } });
    }
    return true;
  }

  // Var olan bir katman kaynağının ayarını (ör. kare hızı) gerekiyorsa düzeltir; zaten öyleyse dokunmaz (kaynak boşuna yenilenmesin)
  async katmanAyarla(ad, ayar) {
    if (!this.bagli) return;
    const { inputs } = await this.obs.call("GetInputList");
    const g = inputs.find((x) => x.inputName === ad);
    if (!g) return;
    const { inputSettings } = await this.obs.call("GetInputSettings", { inputUuid: g.inputUuid });
    if (Object.keys(ayar).some((a) => inputSettings[a] !== ayar[a])) await this.obs.call("SetInputSettings", { inputUuid: g.inputUuid, inputSettings: ayar, overlay: true });
  }

  // Kesme işareti katmanı ("Burayı kes" düğmesi): yayındaki/kayıttaki sahnede yoksa en üste kendiliğinden eklenir.
  // Kayıt sürüyorsa o anki kayıt süresini de döndürür (montajda kesme yerini bulmak için).
  async kesKaynagiHazirla(url) {
    if (!this.bagli) return { eklendi: false, kayitSuresi: null };
    const o = this.obs, d = this.durum;
    const eklendi = await this.katmanEkle(obsAd("kes"), url);
    const kayitSuresi = d.kayit ? await o.call("GetRecordStatus").then((r) => String(r.outputTimecode || "").split(".")[0] || null, () => null) : null;
    return { eklendi, kayitSuresi };
  }

  // ---- SES EFEKTİ ----
  // Tek medya kaynağı (obsAd "ses"): yoksa yayındaki sahneye eklenerek kurulur; varsa dosyası değiştirilip baştan çalınır.
  // En az müdahale: kaynak önceden bütün sahnelere dağıtılmaz; çalındığı anda yayındaki sahnede yoksa sadece o sahneye eklenir
  // (kesme işareti gibi). Kullanıcı bir sahnede gizlemişse açılmaz, hata verilir. Seviye her çalışta düğmedeki değere ayarlanır
  // (OBS sürgüsü gibi küpsel: %50 ≈ -18 dB). Kaynak "izle ve çıkış" ile kurulur: yayıncı da duyar.
  async sesEfektiCal(yol, ses) {
    if (!this.bagli) throw dilHatasi("sunucu.obsEkran.obsBagliDegilSes");
    const o = this.obs, sahneUuid = this.sahneKimlik.get(this.durum.program);
    const ayarlar = { ...SES_EFEKTI_AYAR, local_file: yol };
    const { inputs } = await o.call("GetInputList");
    const var_ = inputs.find((g) => g.inputName === obsAd("ses"));
    let uuid;
    if (!var_) {
      if (!sahneUuid) throw dilHatasi("sunucu.obsEkran.yayindakiSahneBulunamadi");
      uuid = (await o.call("CreateInput", { sceneUuid: sahneUuid, inputName: obsAd("ses"), inputKind: "ffmpeg_source", inputSettings: ayarlar, sceneItemEnabled: true })).inputUuid;
      await o.call("SetInputAudioMonitorType", { inputUuid: uuid, monitorType: "OBS_MONITORING_TYPE_MONITOR_AND_OUTPUT" }).catch(() => {});
      kayit.bilgi("OBS'e ses efekti kaynağı eklendi", this.durum.program);
    } else {
      uuid = var_.inputUuid;
      if (sahneUuid) {
        const { sceneItems } = await o.call("GetSceneItemList", { sceneUuid: sahneUuid });
        const oge = sceneItems.find((i) => i.sourceUuid === uuid);
        if (!oge) await o.call("CreateSceneItem", { sceneUuid: sahneUuid, sourceUuid: uuid, sceneItemEnabled: true });
        else if (!oge.sceneItemEnabled) throw dilHatasi("sunucu.obsEkran.sesEfektiKaynagiBu");
      }
      await o.call("SetInputSettings", { inputUuid: uuid, inputSettings: ayarlar });
    }
    const v = Math.max(0, Math.min(100, Number(ses) || 0)) / 100;
    await o.call("SetInputVolume", { inputUuid: uuid, inputVolumeMul: v * v * v });
    await o.call("TriggerMediaInputAction", { inputUuid: uuid, mediaAction: "OBS_WEBSOCKET_MEDIA_INPUT_ACTION_RESTART" });
  }

  async sesEfektiDurdur() {
    if (!this.bagli) return false;
    const { inputs } = await this.obs.call("GetInputList");
    const g = inputs.find((x) => x.inputName === obsAd("ses"));
    if (!g) return false;
    await this.obs.call("TriggerMediaInputAction", { inputUuid: g.inputUuid, mediaAction: "OBS_WEBSOCKET_MEDIA_INPUT_ACTION_STOP" });
    return true;
  }

  // ---- TAM EKRAN KAMERA ----
  // Yayındaki sahneye dokunulmaz. Yardımcı sahne kurulur: en altta yayındaki sahnenin kendisi (iç içe sahne),
  // üstünde kamera tuval boyutunda, en üstte yayındaki sahnede kameranın üstünde duran öğelerin kopyası
  // (yazı, bant, logo görünmeye devam etsin). Sonra yumuşak kararmayla o sahneye geçilir.
  // İki yardımcı sahne sırayla kullanılır: tam ekrandayken başka kameraya geçiş de kararmayla olur.
  // Aynı kameraya tekrar basınca kararmayla asıl sahneye dönülür. Durum OBS'ten okunur (bizde kopya tutulmaz).
  async tamEkran(kaynakUuid) {
    if (this.tamEkranMesgul) throw dilHatasi("sunucu.obsEkran.oncekiKameraGecisiSuruyor");
    this.tamEkranMesgul = true;
    try { await this.tamEkranCalistir(kaynakUuid); }
    finally { setTimeout(() => { this.tamEkranMesgul = false; }, KARARMA_MS); }
  }

  async tamEkranCalistir(kaynakUuid) {
    const o = this.obs, d = this.durum;
    const { inputs } = await o.call("GetInputList");
    const kaynak = inputs.find((g) => g.inputUuid === kaynakUuid);
    if (!kaynak) throw dilHatasi("sunucu.obsEkran.buKameraObsTe");
    if (/wasapi|coreaudio|pulse|alsa|jack/.test(kaynak.inputKind || "")) throw dilHatasi("sunucu.obsEkran.birSesKaynagiKamera", { inputName: kaynak.inputName });
    let tabanUuid = this.sahneKimlik.get(d.program);
    if (tamEkranMi(d.program)) {
      const simdi = await this.tamEkranOku(d.program);
      if (!simdi) throw dilHatasi("sunucu.obsEkran.tamEkranSahnesiObs");
      if (simdi.kameraUuid === kaynakUuid) return await this.kararmaylaGec(simdi.tabanUuid); // normale dön
      tabanUuid = simdi.tabanUuid;
    }
    if (!tabanUuid) throw dilHatasi("sunucu.obsEkran.yayindakiSahneBulunamadi");
    const hedefAd = obsAd(obsAdTuru(d.program) === "tamA" ? "tamB" : "tamA");
    const hedefUuid = await this.tamEkranKur(hedefAd, tabanUuid, kaynakUuid);
    await this.kararmaylaGec(hedefUuid);
  }

  // Yardımcı sahnede en alttaki öğe asıl sahne, onun üstündeki kamera
  async tamEkranOku(ad) {
    const { sceneItems } = await this.obs.call("GetSceneItemList", { sceneName: ad });
    const l = sceneItems.slice().sort((a, b) => a.sceneItemIndex - b.sceneItemIndex);
    if (l.length < 2 || l[0].sourceType !== "OBS_SOURCE_TYPE_SCENE") return null;
    return { tabanUuid: l[0].sourceUuid, kameraUuid: l[1].sourceUuid };
  }

  async tamEkranKur(ad, tabanUuid, kameraUuid) {
    const o = this.obs;
    const { scenes } = await o.call("GetSceneList");
    let uuid = (scenes.find((s) => s.sceneName === ad) || {}).sceneUuid;
    if (!uuid) uuid = (await o.call("CreateScene", { sceneName: ad })).sceneUuid;
    const { sceneItems: eski } = await o.call("GetSceneItemList", { sceneUuid: uuid });
    for (const i of eski) await o.call("RemoveSceneItem", { sceneUuid: uuid, sceneItemId: i.sceneItemId });
    await o.call("CreateSceneItem", { sceneUuid: uuid, sourceUuid: tabanUuid, sceneItemEnabled: true });
    const { baseWidth, baseHeight } = await o.call("GetVideoSettings");
    const { sceneItemId } = await o.call("CreateSceneItem", { sceneUuid: uuid, sourceUuid: kameraUuid, sceneItemEnabled: true });
    // Tuvali doldurur, oranı bozmaz (alignment 5 = sol üst, boundsAlignment 0 = ortala)
    await o.call("SetSceneItemTransform", { sceneUuid: uuid, sceneItemId, sceneItemTransform: {
      positionX: 0, positionY: 0, rotation: 0, alignment: 5, boundsType: "OBS_BOUNDS_SCALE_INNER", boundsAlignment: 0, boundsWidth: baseWidth, boundsHeight: baseHeight } });
    // Üstte kalacaklar: asıl sahnede kameranın üstündeki görünür öğeler. Kamera o sahnede yoksa sadece yazılar.
    const { sceneItems } = await o.call("GetSceneItemList", { sceneUuid: tabanUuid });
    const l = sceneItems.slice().sort((a, b) => a.sceneItemIndex - b.sceneItemIndex);
    const k = l.findIndex((i) => i.sourceUuid === kameraUuid);
    const ustler = k >= 0 ? l.slice(k + 1) : l.filter((i) => /^text_/.test(i.inputKind || ""));
    for (const i of ustler) {
      if (!i.sceneItemEnabled || i.sourceUuid === kameraUuid) continue;
      try { await o.call("DuplicateSceneItem", { sceneUuid: tabanUuid, sceneItemId: i.sceneItemId, destinationSceneUuid: uuid }); }
      catch { /* kopyalanamayan öğe atlanır */ }
    }
    return uuid;
  }

  // OBS'teki kararma (fade) geçişiyle sahneye geçer; kullanıcının seçili geçişi hemen sonra geri konur.
  // Kararma geçişi yoksa seçili geçiş kullanılır.
  async kararmaylaGec(sahneUuid) {
    const o = this.obs;
    const { transitions } = await o.call("GetSceneTransitionList");
    const kararma = transitions.find((t) => t.transitionKind === "fade_transition");
    if (!kararma) return await o.call("SetCurrentProgramScene", { sceneUuid: sahneUuid });
    const once = await o.call("GetCurrentSceneTransition");
    await o.call("SetCurrentSceneTransition", { transitionName: kararma.transitionName });
    await o.call("SetCurrentSceneTransitionDuration", { transitionDuration: KARARMA_MS });
    await o.call("SetCurrentProgramScene", { sceneUuid: sahneUuid });
    setTimeout(async () => {
      try {
        await o.call("SetCurrentSceneTransition", { transitionName: once.transitionName });
        if (!once.transitionFixed && once.transitionDuration != null) await o.call("SetCurrentSceneTransitionDuration", { transitionDuration: once.transitionDuration });
      } catch { /* OBS kapanmış olabilir */ }
    }, KARARMA_MS + 300);
  }
}
