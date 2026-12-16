// OBS parçası: sahne şablonundan yeni sahne kurma (Kolay seviye) ve kamera sahne öğesini hazır yere taşıma.
// Bu yöntemler obs.js'teki ObsBaglanti sınıfına eklenir (this = ObsBaglanti).
// Kurallar: kullanıcının var olan sahnelerine dokunulmaz (sadece yeni sahne açılır); kameralar yeni giriş olarak değil,
// var olan girişin sahne öğesi olarak eklenir. Yerler tuvalin oranı (0–1) olarak gelir, piksel OBS'in tuval çözünürlüğünden hesaplanır.
// Geçerlilik denetimi (ad, düzen, kaynak türü) sunucu/sahneler.js'te yapılır; burası sadece OBS isteklerini sırayla yollar.
import { kayit } from "./kayit.js";

import { T, dilHatasi } from "./dil.js";
import { programDili } from "./program-dili.js";
// OBS hizalama bitleri: sol 1, sağ 2, üst 4, alt 8 (0 = orta). 5 = sol üst.
const SOL_UST = 5;
const ADIM_SAYISI = 10, ADIM_MS = 30; // kamera taşıma: ~300 ms'de 10 adım
const SAHNE_AC_MS = 3000; // telefondan sahne açma: en sık 3 sn'de bir

function yumusat(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function bekle(ms) { return new Promise((c) => setTimeout(c, ms)); }

// OBS'teki dönüşümden ekrandaki dikdörtgen (piksel, sol üst köşe + genişlik/yükseklik)
export function donusumDikdortgen(t) {
  const sinirli = t.boundsType && t.boundsType !== "OBS_BOUNDS_NONE";
  const w = sinirli ? t.boundsWidth : Math.abs(t.scaleX || 0) * Math.max(0, (t.sourceWidth || 0) - (t.cropLeft || 0) - (t.cropRight || 0));
  const h = sinirli ? t.boundsHeight : Math.abs(t.scaleY || 0) * Math.max(0, (t.sourceHeight || 0) - (t.cropTop || 0) - (t.cropBottom || 0));
  const a = Number.isInteger(t.alignment) ? t.alignment : SOL_UST;
  return { x: t.positionX - (a & 1 ? 0 : a & 2 ? w : w / 2), y: t.positionY - (a & 4 ? 0 : a & 8 ? h : h / 2), w, h };
}
// Kutunun içine oranı bozmadan sığdıran dönüşüm (dikdörtgen piksel)
function kutuDonusumu(r, hiza = 0) {
  return { positionX: r.x, positionY: r.y, rotation: 0, alignment: SOL_UST, boundsType: "OBS_BOUNDS_SCALE_INNER", boundsAlignment: hiza,
    boundsWidth: Math.max(1, r.w), boundsHeight: Math.max(1, r.h) };
}

// OBS'e yazılacak sahne/kaynak adı: kırpılmış hali; boşsa, 80 harften uzunsa ya da denetim karakteri varsa dil anahtarlı hata (tek kural)
export function obsAdi(gelen, bosHata, gecersizHata) {
  const ad = typeof gelen === "string" ? gelen.trim() : "";
  if (!ad) throw dilHatasi(bosHata);
  if (ad.length > 80 || /[\u0000-\u001f\u007f]/.test(ad)) throw dilHatasi(gecersizHata);
  return ad;
}
export class SahneYontemleri {
  // plan: { ad, W, H (tuval), kutular: [{ r: {x,y,w,h} piksel, kaynakUuid | yeniEkran: true | tarayici: { ad, url, en, boy, ekAyar }, doldur }],
  //   cerceveler: [{ ad, url, r }], logo: { kaynakUuid, r } | null, ustler: [{ ad, url, ekAyar }] (tam tuval, en üstte) }
  // Sıra (alttan üste): kutular → çerçeveler → logo → üst katmanlar (sosyal bant, kayan bant). OBS her yeni öğeyi en üste koyar.
  // Bir adım hata verirse yarım sahne bırakılmaz: sahne silinir (sadece bu sahneye eklenen yeni girişler de onunla gider).
  async sahneKur(plan) {
    if (!this.bagli) throw dilHatasi("sunucu.obsSahne.obsEBagliDegil");
    const o = this.obs;
    const { scenes } = await o.call("GetSceneList");
    if (scenes.some((s) => s.sceneName === plan.ad)) throw dilHatasi("sunucu.obsSahne.buAdlaBirSahne");
    const { sceneUuid } = await o.call("CreateScene", { sceneName: plan.ad });
    try {
      const { inputs } = await o.call("GetInputList");
      const adlar = new Set(inputs.map((g) => g.inputName));
      const yeniAd = (ad) => { let a = ad, i = 2; while (adlar.has(a)) a = ad + " " + i++; adlar.add(a); return a; };
      for (const k of plan.kutular) {
        let sceneItemId;
        if (k.yeniEkran) {
          ({ sceneItemId } = await o.call("CreateInput", { sceneUuid, inputName: yeniAd(T(programDili(), "sunucu.obsSahne.ekranYakalama")), inputKind: k.yeniEkran, inputSettings: {}, sceneItemEnabled: true }));
        } else if (k.tarayici) { // kendi şablonundaki programın ekranı (kayan/sosyal bant): bu sahneye yeni tarayıcı kaynağı, kutuya sığar
          const t = k.tarayici;
          ({ sceneItemId } = await o.call("CreateInput", { sceneUuid, inputName: yeniAd(t.ad), inputKind: "browser_source", sceneItemEnabled: true,
            inputSettings: { url: t.url, width: t.en, height: t.boy, reroute_audio: false, restart_when_active: false, shutdown: false, ...(t.ekAyar || {}) } }));
        } else {
          ({ sceneItemId } = await o.call("CreateSceneItem", { sceneUuid, sourceUuid: k.kaynakUuid, sceneItemEnabled: true }));
        }
        const donusum = kutuDonusumu(k.r);
        // Podcast gibi dolu kutular: görüntü kutunun oranına göre ortadan kırpılır (kenarlarda boşluk kalmaz).
        // Kaynağın boyu okunamazsa (kamera kapalı) kırpılmaz, kutuya sığdırılır.
        if (k.doldur) {
          const { sceneItemTransform: t } = await o.call("GetSceneItemTransform", { sceneUuid, sceneItemId });
          const sw = t.sourceWidth || 0, sh = t.sourceHeight || 0, oran = k.r.w / k.r.h;
          if (sw > 0 && sh > 0) {
            if (sw / sh > oran) { const kes = Math.floor((sw - sh * oran) / 2); donusum.cropLeft = kes; donusum.cropRight = kes; }
            else { const kes = Math.floor((sh - sw / oran) / 2); donusum.cropTop = kes; donusum.cropBottom = kes; }
          }
        }
        await o.call("SetSceneItemTransform", { sceneUuid, sceneItemId, sceneItemTransform: donusum });
      }
      // Kamera çerçeveleri: programın kendi ekranı (mevcut/cerceve.html), kutu boyunda saydam tarayıcı kaynağı, kutunun tam üstünde
      for (const c of plan.cerceveler) {
        const w = Math.max(2, Math.round(c.r.w)), h = Math.max(2, Math.round(c.r.h));
        const { sceneItemId } = await o.call("CreateInput", { sceneUuid, inputName: yeniAd(c.ad), inputKind: "browser_source", sceneItemEnabled: true,
          inputSettings: { url: c.url, width: w, height: h, reroute_audio: false, restart_when_active: false, shutdown: false } });
        await o.call("SetSceneItemTransform", { sceneUuid, sceneItemId, sceneItemTransform: { positionX: Math.round(c.r.x), positionY: Math.round(c.r.y), rotation: 0,
          alignment: SOL_UST, boundsType: "OBS_BOUNDS_NONE", scaleX: 1, scaleY: 1 } });
      }
      if (plan.logo) {
        const { sceneItemId } = await o.call("CreateSceneItem", { sceneUuid, sourceUuid: plan.logo.kaynakUuid, sceneItemEnabled: true });
        await o.call("SetSceneItemTransform", { sceneUuid, sceneItemId, sceneItemTransform: kutuDonusumu(plan.logo.r, 6) }); // 6 = sağ üst
      }
      // Sosyal bant / kayan bant: aynı adlı yongastream ekranı varsa o kullanılır (ayarları ortak kalır), yoksa kurulur
      for (const u of plan.ustler) {
        const var_ = inputs.find((g) => g.inputName === u.ad);
        if (var_) await o.call("CreateSceneItem", { sceneUuid, sourceUuid: var_.inputUuid, sceneItemEnabled: true });
        else {
          await o.call("CreateInput", { sceneUuid, inputName: u.ad, inputKind: "browser_source", sceneItemEnabled: true,
            inputSettings: { url: u.url, width: plan.W, height: plan.H, reroute_audio: false, restart_when_active: false, shutdown: false, ...(u.ekAyar || {}) } });
          adlar.add(u.ad);
        }
      }
    } catch (h) {
      try { await o.call("RemoveScene", { sceneUuid }); } catch { /* zaten yok */ }
      throw h;
    }
    kayit.bilgi("Şablondan yeni sahne kuruldu", plan.ad);
    return { sahneUuid: sceneUuid, sahneAdi: plan.ad };
  }

  // Sahneler bölümünden boş sahne açma (Z8 madde 5). OBS'te sahne ve kaynak adları ortaktır: ad ikisinde de olmamalı.
  // Telefondan (Sahip) art arda açma sınırlı: OBS'i sahneyle dolduramaz. Liste OBS'ten okunup bütün cihazlara gider.
  async sahneAc(adGelen, uzak) {
    if (!this.bagli) throw dilHatasi("sunucu.obsSahne.obsEBagliDegil");
    const ad = obsAdi(adGelen, "sunucu.obsKomut.sahneAdiBosOlamaz", "sunucu.obsSahne.sahneAdiGecersiz");
    if (uzak) {
      if (Date.now() - (this.sahneAcSon || 0) < SAHNE_AC_MS) throw dilHatasi("sunucu.sahneler.cokHizliBasildiBir");
      this.sahneAcSon = Date.now();
    }
    const o = this.obs;
    const { scenes } = await o.call("GetSceneList");
    if (scenes.some((s) => s.sceneName === ad)) throw dilHatasi("sunucu.obsSahne.buAdlaBirSahne");
    const { inputs } = await o.call("GetInputList");
    if (inputs.some((g) => g.inputName === ad)) throw dilHatasi("sunucu.obsKomut.buAdlaBirKaynak");
    const { sceneUuid } = await o.call("CreateScene", { sceneName: ad });
    try { await this.sahneleriOku(); this.degisti(); } catch { /* OBS'in kendi olayı da listeyi yeniler */ }
    kayit.bilgi("Sahne eklendi", ad);
    return { sahneAdi: ad, sahneUuid: sceneUuid };
  }

  // Yeni ekran yakalama için OBS'te bulunan giriş türü (Windows: monitor_capture). Yoksa "".
  async ekranYakalamaTuru() {
    const { inputKinds } = await this.obs.call("GetInputKindList", { unversioned: false });
    return ["monitor_capture", "screen_capture", "xshm_input", "pipewire-desktop-capture-source"].find((t) => inputKinds.includes(t)) || "";
  }

  // Kamerayı yayındaki sahnede hazır yerlerden birine taşır. hedefler: [{ id, ad, x, y, w, h } oran]; siradaki: true ise kameranın
  // şu anki yerine en yakın hedefin bir sonrakine (yoksa ilkine) gider. Taşıma ~300 ms'de küçük adımlarla (OBS'te hareket geçişi yok).
  // Aynı anda tek taşıma; durum OBS'ten okunur (bizde kopya tutulmaz), böylece bütün cihazlar aynı sırayı görür.
  async kameraTasi(kaynakUuid, hedefler, siradaki) {
    if (!this.bagli) throw dilHatasi("sunucu.obsSahne.obsEBagliDegil");
    if (this.tasimaMesgul) throw dilHatasi("sunucu.obsSahne.oncekiTasimaSuruyorBir");
    this.tasimaMesgul = true;
    try {
      const o = this.obs, sahne = this.durum.program, sceneUuid = this.sahneKimlik.get(sahne);
      if (!sceneUuid) throw dilHatasi("sunucu.obsSahne.yayindakiSahneBulunamadi");
      const { sceneItems } = await o.call("GetSceneItemList", { sceneUuid });
      const oge = sceneItems.filter((i) => i.sourceUuid === kaynakUuid).sort((a, b) => b.sceneItemIndex - a.sceneItemIndex)[0];
      if (!oge) throw dilHatasi("sunucu.obsSahne.buKameraYayindakiSahnede", { sahne: sahne });
      const { baseWidth: W, baseHeight: H } = await o.call("GetVideoSettings");
      const { sceneItemTransform: t } = await o.call("GetSceneItemTransform", { sceneUuid, sceneItemId: oge.sceneItemId });
      const once = donusumDikdortgen(t);
      let hedef = hedefler[0];
      if (siradaki && hedefler.length > 1) {
        const yakin = (k) => Math.abs(once.x - k.x * W) < W * 0.02 && Math.abs(once.y - k.y * H) < H * 0.02 && Math.abs(once.w - k.w * W) < W * 0.02;
        const i = hedefler.findIndex(yakin);
        hedef = hedefler[(i + 1) % hedefler.length];
      }
      const son = { x: hedef.x * W, y: hedef.y * H, w: hedef.w * W, h: hedef.h * H };
      const adimlar = once.w > 0 && once.h > 0 ? ADIM_SAYISI : 1; // boyu okunamayan (kapalı) kamera doğrudan yerine konur
      for (let i = 1; i <= adimlar; i++) {
        const bas = Date.now(), e = yumusat(i / adimlar);
        const r = i === adimlar ? son : { x: once.x + (son.x - once.x) * e, y: once.y + (son.y - once.y) * e, w: once.w + (son.w - once.w) * e, h: once.h + (son.h - once.h) * e };
        await o.call("SetSceneItemTransform", { sceneUuid, sceneItemId: oge.sceneItemId, sceneItemTransform: kutuDonusumu(r) });
        if (i < adimlar) await bekle(Math.max(0, ADIM_MS - (Date.now() - bas)));
      }
      return { id: hedef.id, ad: hedef.ad, sahne };
    } finally { this.tasimaMesgul = false; }
  }
}
