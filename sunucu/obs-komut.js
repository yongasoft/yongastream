// OBS parçası: telefondan gelen komutları OBS isteklerine çevirir.
// Bu yöntemler obs.js'teki ObsBaglanti sınıfına eklenir (this = ObsBaglanti).
import { kayit } from "./kayit.js";
import { bosDurum, IZLEME, FILTRE_TURLERI, SES_TURLERI, IZINLI_METIN, serbestMetinGecerli, ayarSuz, dbYuvarla, komutHatasi, turkceHata, TAM_EKRAN, KARARMA_MS, KES_KAYNAK, uzakAlanDenetle,
  ASIL_SECIM, DOSYA_ALANI, dosyaYoluGecerli, GECICI_KAYNAK } from "./obs-ortak.js";
import crypto from "node:crypto";
import { ESITLE_KOMUTLARI } from "./obs-esitle.js";
import { obsAdi } from "./obs-sahne.js";

import { dilHatasi, dilGecerli } from "./dil.js";
// OBS kısayol adı sınırı ve listenin en sık yeniden sorulma aralığı (case "kisayol")
const KISAYOL_AD_EN_FAZLA = 200, KISAYOL_TAZELE_MS = 5000;
export class KomutYontemleri {
  // Telefondan gelen komut. Biçim arayüzdeki SimuleSunucu ile aynı: komut(tur, veri)
  // uzak: istek bilgisayarın kendisinden gelmiyor (kaynak ekleme / ayarda izinli alan listesi, obs-ortak.js UZAK_ALANLAR)
  // secenek.sadeceGoster: istek tanım yetkisi olmayan cihazdan (komutlar.js; sahneIcerikAyar ve kaynakAyar'ın kalıcı kısmı reddedilir);
  // sunucunun kendi çağrıları (otomasyon, kontrol-ses vb.) vermez
  async komut(tur, veri = {}, uzak = false, secenek = {}) {
    // "OBS'e hepsini gönder" (obs-esitle.js): sadece bilgisayardan; telefon isteği OBS'e sorulmadan reddedilir
    if (ESITLE_KOMUTLARI.includes(tur)) return this.esitleKomut(tur, uzak, veri);
    try { return await this.komutCalistir(tur, veri, uzak, secenek); }
    catch (h) { throw komutHatasi(h); }
  }

  // kaynakAyar isteği OBS'te kalıcı bir şeyi DEĞİŞTİRİYOR mu (DT E2). Aynı değerin geri gönderilmesi değişiklik değildir (ayar
  // menüsü her "Onayla"da bütün alanları yollar). Koşullar aşağıdaki uygulama yoluyla aynıdır; geçiş değişirse süre orada ayrıca sorulur.
  kaynakAyarKalici(kaynak, veri) {
    const d = this.durum, s = veri.sesAyar, simdi = d.sesAyar[kaynak];
    if (s && typeof s === "object" && simdi) {
      if (Object.values(IZLEME).includes(s.izleme) && s.izleme !== simdi.izleme) return true;
      if (simdi.cihaz != null && typeof s.cihaz === "string" && s.cihaz && s.cihaz !== simdi.cihaz) return true;
    }
    if (kaynak && Array.isArray(veri.filtreler) && veri.filtreler.some((f) => {
      if (!f || typeof f.ad !== "string") return false;
      const mevcut = d.filtreAyar[kaynak + " › " + f.ad];
      if (f.sil) return !!mevcut;
      if (f.yeni) return true;
      return !!mevcut && Object.keys(ayarSuz(f.ayar, mevcut.ayar)).length > 0;
    })) return true;
    if (veri.gecisSure != null && (!veri.gecis || veri.gecis === d.gecisSecili)) {
      const ms = Math.round(+veri.gecisSure);
      if (d.gecisSure != null && Number.isFinite(ms) && ms !== d.gecisSure) return true;
    }
    return false;
  }

  async komutCalistir(tur, veri = {}, uzak = false, { sadeceGoster = false } = {}) {
    if (!this.bagli) throw dilHatasi("sunucu.obsKomut.obsEBagliDegil");
    const d = this.durum;
    const o = this.obs;
    switch (tur) {
      case "sahne": {
        const uuid = veri.hedefUuid || this.sahneKimlik.get(veri.hedef);
        if (!uuid) throw dilHatasi("sunucu.obsKomut.sahneBulunamadi", { hedef: veri.hedef });
        // Stüdyo modunda varsayılan olarak yayına (program) gönderilir. "onizleme" istenirse önizlemeye;
        // sahne zaten önizlemedeyse ikinci dokunuş geçiş efektiyle yayına alır (OBS'teki "Geçiş" düğmesi gibi).
        if (d.studyo && veri.yer === "onizleme") {
          if (veri.gecis || d.onizleme === veri.hedef) {
            // Çift dokunuşta önizleme henüz değişmemiş olabilir: önce bu sahneyi önizlemeye koy, sonra geçir
            if (d.onizleme !== veri.hedef) await o.call("SetCurrentPreviewScene", { sceneUuid: uuid });
            await o.call("TriggerStudioModeTransition");
          } else await o.call("SetCurrentPreviewScene", { sceneUuid: uuid });
        } else await o.call("SetCurrentProgramScene", { sceneUuid: uuid });
        return;
      }
      case "ses": {
        const uuid = veri.hedefUuid || this.sesKimlik.get(veri.hedef);
        if (!uuid) throw dilHatasi("sunucu.obsKomut.sesKaynagiBulunamadi", { hedef: veri.hedef });
        if (veri.islem === "kapat" || veri.islem === "ac") {
          await o.call("SetInputMute", { inputUuid: uuid, inputMuted: veri.islem === "kapat" });
        } else {
          await o.call("ToggleInputMute", { inputUuid: uuid });
        }
        return;
      }
      // Yayındaki sahnede bu ses kaynağını gizle/göster: gizliyken o sahnede sesi yayına gitmez, diğer sahnelerde çalışır
      case "sahneSes": {
        const sahneUuid = this.sahneKimlik.get(d.program);
        const oge = (d.sahneIcerik[sahneUuid] || []).find((i) => i.ad === String(veri.hedef));
        if (!oge) throw dilHatasi("sunucu.obsKomut.yayindakiSahnedeYokOnce", { hedef: veri.hedef, program: d.program });
        await o.call("SetSceneItemEnabled", { sceneUuid: sahneUuid, sceneItemId: oge.id, sceneItemEnabled: !oge.acik });
        return;
      }
      case "yayin": await o.call(d.yayin ? "StopStream" : "StartStream"); return;
      case "kayit": await o.call(d.kayit ? "StopRecord" : "StartRecord"); return;
      case "replay":
        if (!d.replay) throw dilHatasi("sunucu.obsKomut.replayArabellegiObsTe");
        await o.call("SaveReplayBuffer"); return;
      case "kaynak": {
        const k = this.kaynakKimlik[veri.hedef];
        if (!k) throw dilHatasi("sunucu.obsKomut.kaynakObsTeBulunamadi", { hedef: veri.hedef });
        await o.call("SetSceneItemEnabled", { sceneUuid: k.sahneUuid, sceneItemId: k.itemId, sceneItemEnabled: !d.kaynaklar[veri.hedef] });
        return;
      }
      case "filtre": {
        if (!(veri.hedef in d.filtreAcik)) throw dilHatasi("sunucu.obsKomut.filtreObsTeBulunamadi", { hedef: veri.hedef });
        const [kaynak, ...f] = veri.hedef.split(" › ");
        await o.call("SetSourceFilterEnabled", { sourceName: kaynak, filterName: f.join(" › "), filterEnabled: !d.filtreAcik[veri.hedef] });
        return;
      }
      case "gecis":
        if (!d.gecisler.includes(veri.hedef)) throw dilHatasi("sunucu.obsKomut.gecisObsTeBulunamadi", { hedef: veri.hedef });
        await o.call("SetCurrentSceneTransition", { transitionName: veri.hedef });
        return;
      // ---- OBS bölümü: sahne düzenleme. Sonuç OBS'ten gelen olayla bütün cihazlara yayılır. ----
      case "sahneAdi": {
        const ad = obsAdi(veri.yeniAd, "sunucu.obsKomut.sahneAdiBosOlamaz", "sunucu.obsSahne.sahneAdiGecersiz");
        if (this.sahneKimlik.has(ad)) throw dilHatasi("sunucu.obsKomut.buAdlaBirSahne");
        await o.call("SetSceneName", { sceneUuid: String(veri.sahneUuid), newSceneName: ad });
        return;
      }
      case "ogeGoster":
        await o.call("SetSceneItemEnabled", { sceneUuid: String(veri.sahneUuid), sceneItemId: +veri.itemId, sceneItemEnabled: !!veri.acik });
        return;
      case "ogeKilit":
        await o.call("SetSceneItemLocked", { sceneUuid: String(veri.sahneUuid), sceneItemId: +veri.itemId, sceneItemLocked: !!veri.kilitli });
        return;
      case "ogeSira": {
        // OBS'te sıra 0 = en alttaki katman; listede üstteki = en büyük sıra
        const { sceneItemIndex } = await o.call("GetSceneItemIndex", { sceneUuid: String(veri.sahneUuid), sceneItemId: +veri.itemId });
        const toplam = (d.sahneIcerik[veri.sahneUuid] || []).length;
        const yeni = Math.max(0, Math.min(toplam - 1, sceneItemIndex + (veri.yon > 0 ? 1 : -1)));
        if (yeni !== sceneItemIndex) await o.call("SetSceneItemIndex", { sceneUuid: String(veri.sahneUuid), sceneItemId: +veri.itemId, sceneItemIndex: yeni });
        return;
      }
      case "ogeSil":
        await o.call("RemoveSceneItem", { sceneUuid: String(veri.sahneUuid), sceneItemId: +veri.itemId });
        return;
      case "sahneGoruntu": {
        // Küçük, tek seferlik anlık görüntü: hiçbir yere kaydedilmez, sadece isteyen cihaza gider
        // Sadece sahnelerin görüntüsü alınır (tek tek kaynakların, ör. ekran yakalamanın değil)
        if (![...this.sahneKimlik.values()].includes(String(veri.sahneUuid))) throw dilHatasi("sunucu.obsKomut.sahneObsTeBulunamadi");
        const r = await o.call("GetSourceScreenshot", { sourceUuid: String(veri.sahneUuid), imageFormat: "jpg", imageWidth: 640, imageCompressionQuality: 60 });
        return { resim: r.imageData };
      }
      // ---- Düğmeye uzun basınca açılan ayar menüsü. Sadece değişen şeyler OBS'e gider; sonuç OBS olayıyla yayılır. ----
      case "sesCihazlari": {
        const uuid = this.sesKimlik.get(String(veri.hedef));
        if (!uuid) throw dilHatasi("sunucu.obsKomut.sesKaynagiBulunamadi", { hedef: veri.hedef });
        const { propertyItems } = await o.call("GetInputPropertiesListPropertyItems", { inputUuid: uuid, propertyName: "device_id" });
        return { liste: propertyItems.filter((i) => i.itemEnabled !== false).map((i) => ({
          deger: String(i.itemValue), ad: i.itemValue === "default" ? "Varsayılan (Windows'ta seçili olan)" : i.itemName })) };
      }
      case "filtreTurleri": return { liste: await this.filtreTurleriOku() };
      case "filtreVarsayilan": {
        if (!FILTRE_TURLERI[veri.tur]) throw dilHatasi("sunucu.obsKomut.buFiltreTuruEklenemez");
        return { ayar: await this.filtreVarsayilaniOku(String(veri.tur)) };
      }
      // Ayar menüsünün "Onayla"sı: kaynağın sesi, görünürlüğü ve filtreleri tek seferde. Sadece değişen şeyler OBS'e gider.
      // DT E2 (karar 14.12): OBS'te kalıcı iz bırakan kısım (izleme türü, ses aygıtı, filtre ekle/sil/ayar, geçiş süresi) tanım işidir;
      // tanım yetkisi olmayan cihaz (sadeceGoster) bunlardan birini DEĞİŞTİRMEK isterse istek bütünüyle ret, OBS'e hiçbir şey gitmez.
      // Ses seviyesi, sessiz, göster/gizle, filtre aç/kapat ve geçiş seçimi tetiklemedir (düğmelerle zaten yapılabiliyor).
      case "kaynakAyar": {
        const kaynak = String(veri.kaynak || veri.ses || "");
        const s = veri.sesAyar;
        if (sadeceGoster && this.kaynakAyarKalici(kaynak, veri)) throw dilHatasi("sunucu.sahneler.c.yetki");
        if (s && typeof s === "object") {
          const uuid = this.sesKimlik.get(kaynak), simdi = d.sesAyar[kaynak];
          if (!uuid || !simdi) throw dilHatasi("sunucu.obsKomut.sesKaynagiBulunamadi2", { kaynak: kaynak });
          if (typeof s.seviye === "number" && Number.isFinite(s.seviye) && Math.abs(s.seviye - simdi.seviye) > 0.05) {
            await o.call("SetInputVolume", { inputUuid: uuid, inputVolumeDb: Math.max(-100, Math.min(26, s.seviye)) });
          }
          const izleme = Object.keys(IZLEME).find((t) => IZLEME[t] === s.izleme);
          if (izleme && s.izleme !== simdi.izleme) await o.call("SetInputAudioMonitorType", { inputUuid: uuid, monitorType: izleme });
          if (simdi.cihaz != null && typeof s.cihaz === "string" && s.cihaz && s.cihaz !== simdi.cihaz) {
            // Aygıt sadece OBS'in o kaynak için verdiği listeden (açık olanlar); bilgisayardan da serbest yazı yok
            const { propertyItems } = await o.call("GetInputPropertiesListPropertyItems", { inputUuid: uuid, propertyName: "device_id" });
            if (!(propertyItems || []).some((i) => i.itemEnabled !== false && String(i.itemValue) === s.cihaz)) throw dilHatasi("sunucu.obsKomut.secimListedeYok");
            await o.call("SetInputSettings", { inputUuid: uuid, inputSettings: { device_id: s.cihaz }, overlay: true });
          }
          if (typeof s.sessiz === "boolean" && s.sessiz !== d.sesler[kaynak]) await o.call("SetInputMute", { inputUuid: uuid, inputMuted: s.sessiz });
        }
        if (veri.oge != null && typeof veri.gorunur === "boolean") {
          const k = this.kaynakKimlik[String(veri.oge)];
          if (!k) throw dilHatasi("sunucu.obsKomut.kaynakObsTeBulunamadi2", { oge: veri.oge });
          if (veri.gorunur !== d.kaynaklar[veri.oge]) await o.call("SetSceneItemEnabled", { sceneUuid: k.sahneUuid, sceneItemId: k.itemId, sceneItemEnabled: veri.gorunur });
        }
        if (kaynak && Array.isArray(veri.filtreler)) await this.filtreleriUygula(kaynak, veri.filtreler);
        if (veri.gecisSure != null) {
          // Süre seçili geçişe uygulanır; düğmenin geçişi seçili değilse önce o seçilir (dokununca da seçiliyordu)
          if (veri.gecis && veri.gecis !== d.gecisSecili) {
            if (!d.gecisler.includes(veri.gecis)) throw dilHatasi("sunucu.obsKomut.gecisObsTeBulunamadi2", { gecis: veri.gecis });
            await o.call("SetCurrentSceneTransition", { transitionName: String(veri.gecis) });
            await this.gecisSuresiOku();
          }
          const ms = Math.round(+veri.gecisSure);
          if (d.gecisSure == null) throw dilHatasi("sunucu.obsKomut.buGecisinSuresiYok");
          // Geçiş değiştiyse süresi şimdi okundu: tanım yetkisi olmayan cihaz süreyi değiştiremez (geçiş seçimi tetiklemedir, kalır)
          if (sadeceGoster && Number.isFinite(ms) && ms !== d.gecisSure) throw dilHatasi("sunucu.sahneler.c.yetki");
          if (Number.isFinite(ms) && ms !== d.gecisSure) await o.call("SetCurrentSceneTransitionDuration", { transitionDuration: Math.max(50, Math.min(20000, ms)) });
        }
        return;
      }
      // Sahne düğmesine uzun basınca açılan menünün "Onayla"sı: içindekilerin görünürlüğü, kilidi, sırası ve kaldırılması tek seferde.
      // ogeler: üstten alta istenen sıra [{id, acik, kilitli, sil}]. Sadece değişenler OBS'e gider.
      case "sahneIcerikAyar": {
        const sahneUuid = String(veri.sahneUuid || "");
        const simdi = d.sahneIcerik[sahneUuid];
        if (!simdi) throw dilHatasi("sunucu.obsKomut.sahneObsTeBulunamadi");
        const istek = Array.isArray(veri.ogeler) ? veri.ogeler : [];
        const bul = (id) => simdi.find((i) => i.id === +id);
        const kalan = istek.filter((x) => x && !x.sil && bul(x.id));
        // Sıra: listede en alttaki = OBS'te 0. Sırası değişmediyse hiç dokunulmaz.
        const eskiSira = simdi.filter((i) => kalan.some((x) => +x.id === i.id)).map((i) => i.id).join(",");
        const siraDegisir = kalan.length === simdi.filter((i) => !istek.some((x) => x && x.sil && +x.id === i.id)).length && kalan.map((x) => +x.id).join(",") !== eskiSira;
        // Tanım yetkisi olmayan cihaz (Normal, şifresiz): sadece göster/gizle. Kaldırma, kilit, sıra istenmişse hiçbir şey yapılmadan ret.
        if (sadeceGoster && (siraDegisir || istek.some((x) => x && bul(x.id) && (x.sil || (typeof x.kilitli === "boolean" && x.kilitli !== bul(x.id).kilitli)))))
          throw dilHatasi("sunucu.sahneler.c.yetki");
        for (const x of istek) if (x && x.sil && bul(x.id)) await o.call("RemoveSceneItem", { sceneUuid: sahneUuid, sceneItemId: +x.id });
        for (const x of kalan) {
          const e = bul(x.id);
          if (typeof x.acik === "boolean" && x.acik !== e.acik) await o.call("SetSceneItemEnabled", { sceneUuid: sahneUuid, sceneItemId: e.id, sceneItemEnabled: x.acik });
          if (typeof x.kilitli === "boolean" && x.kilitli !== e.kilitli) await o.call("SetSceneItemLocked", { sceneUuid: sahneUuid, sceneItemId: e.id, sceneItemLocked: x.kilitli });
        }
        if (siraDegisir) {
          const alttan = kalan.slice().reverse();
          for (let i = 0; i < alttan.length; i++) await o.call("SetSceneItemIndex", { sceneUuid: sahneUuid, sceneItemId: +alttan[i].id, sceneItemIndex: i });
        }
        return;
      }
      // ---- Telefondan kaynak ekleme ve kaynak ayarları (OBS'teki "Özellikler" penceresi gibi) ----
      case "kaynakTurleri": return { liste: await this.kaynakTurleriOku() };
      // Kaynak ekle penceresi: seçilen türün asıl seçimi (hangi ekran, pencere, kamera, ses aygıtı, uygulama) OBS'in listesinden.
      // Döner: { alan, liste } | { alan: null } (seçim gerektirmeyen tür) | { dosya } (dosya isteyen tür; telefona null) |
      // { alan, liste: null, uzak: true } (liste bilgisayara özel: pencere başlıkları telefona gitmez)
      case "kaynakSecenekleri": {
        const sahneUuid = String(veri.sahneUuid || ""), tur = String(veri.tur || "");
        if (![...this.sahneKimlik.values()].includes(sahneUuid)) throw dilHatasi("sunucu.obsKomut.sahneObsTeBulunamadi");
        if (!(await this.kaynakTurleriOku()).includes(tur)) throw dilHatasi("sunucu.obsKomut.buKaynakTuruObs", { tur: tur });
        const taban = tur.replace(/_v\d+$/, "");
        if (Object.hasOwn(DOSYA_ALANI, taban)) return { alan: null, dosya: uzak ? null : DOSYA_ALANI[taban] };
        const secim = await this.asilSecimOku(sahneUuid, tur);
        if (!secim) return { alan: null };
        if (uzak && uzakAlanDenetle(tur, { [secim.alan]: "" })) return { alan: secim.alan, liste: null, uzak: true };
        return secim;
      }
      case "kaynakListesi": {
        // Sadece gerçekten kaynak olanlar: sahne geçişi (adı OBS'in geçiş listesinde ya da türü geçiş) ve programın geçici kaynağı yok.
        // Sahneler ayrı türle gelir (arayüz en altta "Başka bir sahne" başlığıyla gösterir).
        const { inputs } = await o.call("GetInputList");
        const gecis = (g) => d.gecisler.includes(g.inputName) || /transition/i.test(String(g.inputKind || ""));
        return { liste: [...inputs.filter((g) => !gecis(g) && !String(g.inputName).startsWith(GECICI_KAYNAK)).map((g) => ({ uuid: g.inputUuid, ad: g.inputName, tur: g.inputKind })),
          ...[...this.sahneKimlik].map(([ad, uuid]) => ({ uuid, ad, tur: "OBS_SOURCE_TYPE_SCENE" }))] };
      }
      case "kaynakOzellik": return await this.kaynakOzellikOku(String(veri.kaynakUuid || ""));
      case "kaynakEkle": {
        // Yeni kaynak OBS'teki gibi önce varsayılan ayarlarla açılır, sonra ayarları (pencere, aygıt…) değiştirilir
        const sahneUuid = String(veri.sahneUuid || "");
        if (![...this.sahneKimlik.values()].includes(sahneUuid)) throw dilHatasi("sunucu.obsKomut.sahneObsTeBulunamadi");
        if (veri.kaynakUuid) {
          if (String(veri.kaynakUuid) === sahneUuid) throw dilHatasi("sunucu.obsKomut.birSahneKendiIcine");
          // Aynı kaynak aynı sahneye ikinci kez konmaz (arayüz de süzer; elle yazılmış istek için sunucuda da)
          const { sceneItems } = await o.call("GetSceneItemList", { sceneUuid: sahneUuid });
          if (sceneItems.some((i) => i.sourceUuid === String(veri.kaynakUuid))) throw dilHatasi("sunucu.obsKomut.kaynakZatenSahnede");
          const r = await o.call("CreateSceneItem", { sceneUuid: sahneUuid, sourceUuid: String(veri.kaynakUuid), sceneItemEnabled: true });
          return { itemId: r.sceneItemId };
        }
        const tur = String(veri.tur || "");
        if (!(await this.kaynakTurleriOku()).includes(tur)) throw dilHatasi("sunucu.obsKomut.buKaynakTuruObs", { tur: tur });
        // Asıl seçim (alan + değer): alan sadece ASIL_SECIM'den, değer aşağıda OBS'in o kaynak için verdiği listeden
        const secim = veri.secim && typeof veri.secim === "object" ? veri.secim : null;
        if (secim && (!ASIL_SECIM.includes(secim.alan) || !(typeof secim.deger === "string" ? secim.deger.length <= 2000 : Number.isFinite(secim.deger))))
          throw dilHatasi("sunucu.obsKomut.secimListedeYok");
        // Dosya (resim, medya): sadece bilgisayardan, sadece dosya isteyen türde, tam yol
        const dosyaAlani = DOSYA_ALANI[tur.replace(/_v\d+$/, "")] || null;
        if (veri.dosya != null && veri.dosya !== "") {
          if (uzak) throw dilHatasi("sunucu.obsKomut.dosyaSadeceBilgisayar");
          if (!dosyaAlani || !dosyaYoluGecerli(veri.dosya)) throw dilHatasi("sunucu.obsKomut.dosyaGecersiz");
        }
        const uzakRed = uzak && uzakAlanDenetle(tur, secim ? { [secim.alan]: secim.deger } : {});
        if (uzakRed) throw uzakRed;
        const ad = obsAdi(veri.ad, "sunucu.obsKomut.kaynagaBirAdVer", "sunucu.obsSahne.kaynakAdiGecersiz");
        const { inputs } = await o.call("GetInputList");
        if (inputs.some((g) => g.inputName === ad) || this.sahneKimlik.has(ad)) throw dilHatasi("sunucu.obsKomut.buAdlaBirKaynak");
        const ilkAyar = dosyaAlani && veri.dosya ? { [dosyaAlani]: String(veri.dosya) } : undefined;
        // Seçimli kaynak önce gizli açılır (varsayılan ekran/aygıt bir an yayına çıkmasın), seçim listede doğrulanınca görünür olur
        const r = await o.call("CreateInput", { sceneUuid: sahneUuid, inputName: ad, inputKind: tur, inputSettings: ilkAyar, sceneItemEnabled: !secim });
        if (secim) {
          try {
            const { propertyItems } = await o.call("GetInputPropertiesListPropertyItems", { inputUuid: r.inputUuid, propertyName: secim.alan });
            const oge = (propertyItems || []).find((i) => i.itemEnabled !== false && typeof i.itemValue === typeof secim.deger && i.itemValue === secim.deger);
            if (!oge) throw dilHatasi("sunucu.obsKomut.secimListedeYok");
            await o.call("SetInputSettings", { inputUuid: r.inputUuid, inputSettings: { [secim.alan]: oge.itemValue }, overlay: true });
            await o.call("SetSceneItemEnabled", { sceneUuid: sahneUuid, sceneItemId: r.sceneItemId, sceneItemEnabled: true });
          } catch (h) {
            await o.call("RemoveInput", { inputUuid: r.inputUuid }).catch(() => {}); // yarım kaynak OBS'te kalmaz
            throw h;
          }
        }
        return { kaynakUuid: r.inputUuid };
      }
      // ---- Sahneler bölümünden ekleme (Z8 madde 5). Yetki: bilgisayar ya da Sahip (komutlar.js OBS_TANIM_KOMUTLARI); silme yok. ----
      case "sahneEkle": return await this.sahneAc(veri.ad, uzak);
      case "ekranSecenekleri": return { liste: await this.ekranSecenekleri(dilGecerli(veri.dil) ? veri.dil : undefined) };
      case "sahneyeEkranEkle":
        return await this.ekranSahneyeKoy(String(veri.sahneUuid || ""), String(veri.tur || ""), String(veri.kimlik || ""), dilGecerli(veri.dil) ? veri.dil : undefined);
      case "kaynakAyarKaydet": {
        const uuid = String(veri.kaynakUuid || "");
        const simdi = await this.kaynakOzellikOku(uuid);
        // Ad değişmiyorsa (boş ya da aynı) denetlenmez: OBS'te önceden verilmiş uzun ad ayar kaydını durdurmaz. Denetim yazmadan önce
        const ayniAd = !veri.ad || String(veri.ad).trim() === String(simdi.ad).trim();
        const ad = ayniAd ? "" : obsAdi(veri.ad, "sunucu.obsKomut.kaynagaBirAdVer", "sunucu.obsSahne.kaynakAdiGecersiz");
        const degisen = {};
        for (const [a, v] of Object.entries(veri.ayar && typeof veri.ayar === "object" ? veri.ayar : {})) {
          const e = simdi.ayar[a];
          if (v === e) continue;
          if (typeof v === "boolean" && typeof e === "boolean") degisen[a] = v;
          else if (typeof v === "number" && typeof e === "number" && Number.isFinite(v)) degisen[a] = v;
          else if (typeof v === "string" && typeof e === "string") {
            const liste = simdi.listeler[a];
            if (liste) { if (liste.some((i) => String(i.deger) === v)) degisen[a] = v; }
            else if (serbestMetinGecerli(a, v)) degisen[a] = v;
          }
        }
        const uzakRed = uzak && uzakAlanDenetle(simdi.tur, degisen);
        if (uzakRed) throw uzakRed;
        if (Object.keys(degisen).length) await o.call("SetInputSettings", { inputUuid: uuid, inputSettings: degisen, overlay: true });
        if (ad) {
          const { inputs } = await o.call("GetInputList");
          if (inputs.some((g) => g.inputName === ad) || this.sahneKimlik.has(ad)) throw dilHatasi("sunucu.obsKomut.buAdlaBirKaynak2");
          await o.call("SetInputName", { inputUuid: uuid, newInputName: ad });
        }
        return;
      }
      case "ekranKaynagiSil": {
        const ad = "yongastream · " + String(veri.ad || "").slice(0, 40);
        const { inputs } = await o.call("GetInputList");
        const g = inputs.find((x) => x.inputName === ad);
        if (g) await o.call("RemoveInput", { inputUuid: g.inputUuid });
        return { silindi: !!g };
      }
      // Mola modu: mola sahnesine geç + seçili mikrofonları kapat; tekrar basınca önceki sahne ve mikrofonlar geri.
      // Durum sunucuda (durum.mola): bütün cihazlar aynı şeyi görür, sayfa yenilense de kaybolmaz.
      case "molaModu": {
        if (d.mola) {
          const m = d.mola;
          this.molaGeciyor = true;
          try {
            if (m.oncekiUuid && [...this.sahneKimlik.values()].includes(m.oncekiUuid)) await o.call("SetCurrentProgramScene", { sceneUuid: m.oncekiUuid });
            for (const u of m.acikSesler) { try { await o.call("SetInputMute", { inputUuid: u, inputMuted: false }); } catch { /* kaynak silinmiş */ } }
          } finally { this.molaGeciyor = false; }
          d.mola = null; this.degisti();
          return { cikti: true };
        }
        const sahneUuid = String(veri.sahneUuid || "");
        if (![...this.sahneKimlik.values()].includes(sahneUuid)) throw dilHatasi("sunucu.obsKomut.molaSahnesiObsTe");
        const sesler = (Array.isArray(veri.sesler) ? veri.sesler : []).map(String).filter((u) => [...this.sesKimlik.values()].includes(u));
        const acikSesler = [];
        for (const u of sesler) {
          const { inputMuted } = await o.call("GetInputMute", { inputUuid: u });
          if (!inputMuted) acikSesler.push(u);
        }
        const oncekiUuid = this.sahneKimlik.get(d.program) || "";
        d.mola = { sahneUuid, oncekiUuid, onceki: d.program, acikSesler };
        this.molaGeciyor = true;
        try {
          if (oncekiUuid !== sahneUuid) await o.call("SetCurrentProgramScene", { sceneUuid: sahneUuid });
          for (const u of acikSesler) await o.call("SetInputMute", { inputUuid: u, inputMuted: true });
        } catch (h) { d.mola = null; throw h; }
        finally { this.molaGeciyor = false; }
        this.degisti();
        return { girdi: true };
      }
      case "tamEkran": return await this.tamEkran(String(veri.kaynakUuid || ""));
      case "ekranGoruntusu": await o.call("TriggerHotkeyByName", { hotkeyName: "OBSBasic.Screenshot" }); return;
      // OBS kısayolu (Ek 2, karar 14.12): ad serbest değil, sadece OBS'in bildirdiği kısayol adları (GetHotkeyList). Liste önbellekte;
      // ad listede yoksa liste en çok KISAYOL_TAZELE_MS'de bir yeniden sorulur (yeni kaynak/filtre kısayolları). Liste alınamazsa ret.
      case "kisayol": {
        const ad = typeof veri.hedef === "string" ? veri.hedef : "";
        if (!ad || ad.length > KISAYOL_AD_EN_FAZLA || /[\u0000-\u001f\u007f]/.test(ad)) throw dilHatasi("sunucu.obsKomut.kisayolBilinmiyor");
        const k = this.kisayolOnbellek;
        if (!k || (!k.adlar.has(ad) && Date.now() - k.zaman > KISAYOL_TAZELE_MS)) {
          let r = null;
          try { r = await o.call("GetHotkeyList"); } catch { r = null; }
          if (!r || !Array.isArray(r.hotkeys)) throw dilHatasi("sunucu.obsKomut.kisayolBilinmiyor");
          this.kisayolOnbellek = { adlar: new Set(r.hotkeys.filter((x) => typeof x === "string")), zaman: Date.now() };
        }
        if (!this.kisayolOnbellek.adlar.has(ad)) throw dilHatasi("sunucu.obsKomut.kisayolBilinmiyor");
        await o.call("TriggerHotkeyByName", { hotkeyName: ad }); return;
      }
      case "sanalKamera": await o.call("ToggleVirtualCam"); return;
      case "studyo": await o.call("SetStudioModeEnabled", { studioModeEnabled: !d.studyo }); return;
      default:
        throw dilHatasi("sunucu.obsKomut.buDugmeHenuzGercek", { tur: tur });
    }
  }

  // OBS'te bulunan kaynak türleri (sürümlü adlar; önbellekte)
  async kaynakTurleriOku() {
    if (!this.kaynakTurOnbellek) this.kaynakTurOnbellek = (await this.obs.call("GetInputKindList", { unversioned: false })).inputKinds;
    return this.kaynakTurOnbellek;
  }

  // Türün asıl seçimi ve OBS'in listesi. OBS listeyi sadece var olan bir kaynaktan verir (GetInputPropertiesListPropertyItems):
  // o türden kaynak varsa ondan okunur; yoksa seçili sahnede gizli, geçici bir kaynak açılır ve liste okununca silinir.
  // Döner: { alan, liste: [{ ad, deger, acik }] } (liste boş olabilir: OBS seçecek bir şey bulamadı) | null (seçim gerektirmeyen tür)
  async asilSecimOku(sahneUuid, tur) {
    const o = this.obs;
    const { inputs } = await o.call("GetInputList");
    for (const g of inputs) if (String(g.inputName).startsWith(GECICI_KAYNAK)) await o.call("RemoveInput", { inputUuid: g.inputUuid }).catch(() => {});
    const varOlan = inputs.find((g) => g.inputKind === tur && !String(g.inputName).startsWith(GECICI_KAYNAK));
    let uuid = varOlan ? varOlan.inputUuid : "", gecici = "";
    if (!uuid) {
      const r = await o.call("CreateInput", { sceneUuid: sahneUuid, inputName: GECICI_KAYNAK + crypto.randomBytes(4).toString("hex"), inputKind: tur, sceneItemEnabled: false });
      uuid = gecici = r.inputUuid;
    }
    try {
      for (const alan of ASIL_SECIM) {
        let r;
        try { r = await o.call("GetInputPropertiesListPropertyItems", { inputUuid: uuid, propertyName: alan }); } catch { continue; } // bu türde böyle ayar yok
        if (!r || !Array.isArray(r.propertyItems)) continue;
        return { alan, liste: r.propertyItems.filter((i) => typeof i.itemValue === "string" || Number.isFinite(i.itemValue))
          .map((i) => ({ ad: String(i.itemName == null ? i.itemValue : i.itemName).slice(0, 200), deger: i.itemValue, acik: i.itemEnabled !== false })) };
      }
      return null;
    } finally {
      if (gecici) await o.call("RemoveInput", { inputUuid: gecici }).catch(() => {});
    }
  }
}
