// OBS parçası: "OBS'e hepsini gönder" (iş kartı F). yongastream'in OBS'e kurduğu ekran kaynaklarının (Ekranlar'daki ekranlar,
// sosyal bant, kayan bant, kesme işareti; iş kartı FK: sayaç, yayın listesi, bilgi bandı, ilerleme çubuğu) ve ses efekti kaynağının olması gereken hali OBS'teki gerçek haliyle karşılaştırılır:
// Yeni / Değişmiş / Aynı. Onaylanınca sadece Yeni ve Değişmiş gider. Bu yöntemler obs.js'teki ObsBaglanti sınıfına eklenir (this = ObsBaglanti).
//
// Parmak izi: gönderilen ayarların kısa özeti kaynağın kendi ayarına (IZ_ALANI) yazılır. Karşılaştırmada hem izin kendisi hem
// OBS'teki o anki ayarların özeti bakılır: programda değişen de, OBS'te elle değiştirilen de "Değişmiş" çıkar.
// Ses efekti kaynağının dosyası her çalışta değişir: onda iz yok, sadece "var mı, izleme türü doğru mu" (yayıncı da duysun) bakılır.
// Sahneler (iş kartı FK, karar 10.12): Sahneler bölümünden kurulan sahnelerin tarifi saklanır (sahneler.js). OBS'te o adla sahne
// yoksa "Yeni" ve onaylanınca aynı kurma yoluyla (planKur → obs.sahneKur) kurulur; varsa "OBS'te var": içine yazılmaz, silinmez,
// yeniden adlandırılmaz. Tarifteki kaynak bu OBS'te bulunamazsa "Kaynağı yok" (gönderilmez). Tarifi olmayan sahne listede yok.
// Güvenlik (CLAUDE.md "Güvenlik"; guvenlik-denetim statik tarar, saldiri-denemesi ve duman-testi davranışı dener):
//   - sadece bilgisayardan: obs-komut.js komut() "uzak" isteği OBS'e hiç sormadan reddeder
//   - sadece bizim kaynaklarımıza yazar: adı aynı olsa da izi (ya da eski kurulumdan kalan, bizim sayfamızı gösteren adresi) olmayan
//     kaynak "senin kaynağın" sayılır, dokunulmaz. Yeni kaynaklar ayrı bir yongastream sahnesine kurulur (kullanıcının sahnelerine dokunulmaz).
//   - ad çakışması: programın sabit öğelerinin adı (sosyal bant, kayan bant, kesme işareti, yardımcı sahneler) ayrılmıştır; aynı adı
//     alan ekran ve OBS'te aynı adlı sahnesi olan öğe gönderilmez, listede "ad çakışıyor" diye görünür.
//   - sadece onaylanan gider: arayüz gönderme kutusundaki (OG) adları yollar; gönderme anındaki listeyle kesiştirilir. Kutuda
//     olmayan hiçbir şey gitmez; sunucunun bilmediği ad yok sayılır; kutudaki ama artık gerekmeyen (Aynı) öğe de gitmez.
//   - hiçbir şey silmez; yayın anahtarı, yayın/kayıt/kodlayıcı ve profil ayarı okumaz, yazmaz: OBS'e giden istekler ISTEKLER listesindedir.
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { ayar, ortakAl } from "./ayarlar.js";
import { dilHatasi, dilGecerli } from "./dil.js";
import { EKRAN_TURLERI, tanimlar, ekranAdresi, ekranKaynakAdi, sahneTarifKaynagi } from "./ekran-tanimlari.js";
import { KES_KAYNAK, TAM_EKRAN, SES_EFEKTI, SES_EFEKTI_AYAR, komutHatasi } from "./obs-ortak.js";

export const ESITLE_KOMUTLARI = ["obsHepsiBak", "obsHepsiGonder"];
export const IZ_ALANI = "yongastream_iz";
export const DEPO_SAHNE = "yongastream · Ekranlar";
const ON_EK = "yongastream · ";
const SABIT = { bant: ON_EK + "Sosyal bant", kayan: ON_EK + "Kayan bant", kes: KES_KAYNAK };
const SABIT_SAYFA = { bant: "sosyal_bant.html?ekran=bant", kayan: "kayan_bant.html?ekran=kayan", kes: "kes_isareti.html?ekran=kes" };
// Ekranlara verilemeyecek adlar: sabit öğeler (bant kapalı olsa da) ve programın kendi sahneleri
const AYRILMIS = new Set([...Object.values(SABIT), DEPO_SAHNE, ...TAM_EKRAN]);
// Ad çakışması koruması (toplu gönderme: istenenler; tek tek gönderme: obs-ekran.js ekranKaynagiEkle). Döner: true = bu ad
// programın sabit öğesine ya da kendi sahnesine ayrılmış ve bu adres o öğenin kendi sayfası değil (gönderilirse onu ezerdi).
export function ayrilmisAdMi(kaynakAdi, url) {
  if (!AYRILMIS.has(kaynakAdi)) return false;
  const tur = Object.keys(SABIT).find((t) => SABIT[t] === kaynakAdi);
  return !tur || url !== `http://localhost:${ayar.port}/mevcut/` + SABIT_SAYFA[tur];
}
const IZLE_VE_CIKIS = "OBS_MONITORING_TYPE_MONITOR_AND_OUTPUT"; // ses efekti: yayına gider, yayıncı da duyar (obs-ekran.js sesEfektiCal)
const ISTEK_MS = 15000; // OBS cevap vermezse iş takılı kalmasın
// Bu dosyadan OBS'e gidebilecek isteklerin tamamı (guvenlik-denetim: dosyada başka istek adı geçmez)
// GetSceneItemList + CreateSceneItem: Sahneler bölümünden tek ekranı seçilen sahneye koyma (ekranSahneyeKoy; Z8 madde 5)
const ISTEKLER = ["GetVideoSettings", "GetInputList", "GetInputSettings", "GetInputDefaultSettings", "GetInputAudioMonitorType", "GetSceneList", "GetSceneItemList", "CreateScene", "CreateInput", "CreateSceneItem", "SetInputSettings", "SetInputAudioMonitorType"];

// Anahtarları sıralı JSON'un SHA-256'sının ilk 16 hanesi (gizlilik için değil, sadece "aynı mı" için)
export function izHesapla(a) {
  const sirali = Object.fromEntries(Object.keys(a).sort().map((k) => [k, a[k]]));
  return crypto.createHash("sha256").update(JSON.stringify(sirali)).digest("hex").slice(0, 16);
}

// OBS'te olması gerekenler. Ayarlar, tek tek ekleyen yollarla birebir aynı (obs-ekran.js ekranKaynagiEkle, katmanEkle, sesEfektiCal;
// ekranlar.js): iki yol birbirinin gönderdiğini "Değişmiş" sanmasın. İçerik (yazı, renk, logo) ekran sayfasına canlı gider; burada sadece kaynak.
// Sabit öğeler önce gelir: ekran adı onlarla (ya da önceki bir ekranla) çakışırsa ekran "cakisma" olur, sabit öğe ezilmez.
// dil: bilgisayar arayüzünün dili; sayaç/liste/bant/çubuk kaynak adı tek tek "OBS'e ekle"de o dilde kurulur (ekran-tanimlari.js)
function istenenler(en, boy, dil) {
  const kok = `http://localhost:${ayar.port}/mevcut/`;
  const E = (ortakAl().V || {}).ekranlar || {};
  const sabit = { reroute_audio: false, restart_when_active: false, shutdown: false };
  const l = [];
  if (!E.bant || E.bant.acik !== false) l.push({ tur: "bant", kimlik: "bant", ad: SABIT.bant, ayar: { url: kok + SABIT_SAYFA.bant, width: 1920, height: 1080, ...sabit } });
  l.push({ tur: "kayan", kimlik: "kayan", ad: SABIT.kayan, ayar: { url: kok + SABIT_SAYFA.kayan, width: en, height: boy, ...sabit, fps_custom: true, fps: 60 } });
  l.push({ tur: "kes", kimlik: "kes", ad: SABIT.kes, ayar: { url: kok + SABIT_SAYFA.kes, width: en, height: boy, ...sabit } });
  l.push({ tur: "ses", kimlik: "ses", ad: SES_EFEKTI, ayar: { ...SES_EFEKTI_AYAR } });
  const alinan = new Set();
  for (const e of Array.isArray(E.liste) ? E.liste : []) {
    if (!e || typeof e.id !== "string" || !e.id) continue;
    const ad = ON_EK + String(e.ad || "ekran").slice(0, 40), url = kok + "mola_ekrani.html?ekran=" + encodeURIComponent(e.id);
    if (ayrilmisAdMi(ad, url) || alinan.has(ad)) { l.push({ tur: "ekran", kimlik: e.id, ad, durum: "cakisma" }); continue; }
    alinan.add(ad);
    l.push({ tur: "ekran", kimlik: e.id, ad, ayar: { url, width: 1920, height: 1080, ...sabit } });
  }
  // Sayaç, yayın listesi, bilgi bandı, ilerleme çubuğu (kendi bölümlerindeki "OBS'e ekle" ile aynı kaynak)
  for (const tur of EKRAN_TURLERI) {
    for (const t of tanimlar(tur)) {
      const ad = ekranKaynakAdi(tur, t.ad, dil), url = ekranAdresi(tur, t.id);
      if (ayrilmisAdMi(ad, url) || alinan.has(ad)) { l.push({ tur, kimlik: t.id, ad, durum: "cakisma" }); continue; }
      alinan.add(ad);
      l.push({ tur, kimlik: t.id, ad, ayar: { url, width: 1920, height: 1080, ...sabit } });
    }
  }
  return l;
}

// Test botu (sunucu/test-botu.js, iş kartı KT Parça 2): programın OBS'e gönderebildiği kaynaklar (ekranlar, bantlar, sayaç, liste,
// ses efekti) burada kurulduğu haliyle; deneme kendi adlarıyla geçici sahneye kurar. Ad çakışan öğe yok (gönderilemez).
export function gonderilecekler(en, boy, dil) { return istenenler(en, boy, dil).filter((x) => x.ayar); }

export class EsitleYontemleri {
  // Telefondan (Sahip dahil) gelen istek OBS'e hiç sorulmadan reddedilir. Döner: arayüzün göstereceği liste.
  async esitleKomut(tur, uzak, veri) {
    if (uzak) {
      kayit.uyari("Telefondan gelen \"OBS'e hepsini gönder\" isteği reddedildi (sadece bilgisayardan)", tur);
      throw dilHatasi("sunucu.obsEsitle.sadeceBilgisayar");
    }
    if (!this.bagli) throw dilHatasi("sunucu.obsKomut.obsEBagliDegil");
    if (this.esitleMesgul) throw dilHatasi("sunucu.obsEsitle.suruyor");
    this.esitleMesgul = true;
    const dil = veri && dilGecerli(veri.dil) ? veri.dil : undefined; // geçersizse Türkçe
    try {
      if (tur === "obsHepsiBak") return { liste: this.esitleOzet(await this.esitleKarsilastir(dil)) };
      return await this.esitleGonder(veri && veri.adlar, dil);
    } catch (h) {
      throw komutHatasi(h);
    } finally { this.esitleMesgul = false; }
  }

  // OBS'e giden her istek buradan: listede olmayan istek hiç gönderilmez. OBS cevap vermez ya da bağlantı koparsa istek
  // hata ile biter (iş "sürüyor" diye takılı kalmaz).
  esitleIstek(ad, d) {
    if (!ISTEKLER.includes(ad)) throw new Error("izinsiz OBS isteği: " + ad); // dil-tr: iç bekçi, sadece programlama hatasında
    return this.sureliIstek(ad, d);
  }
  // Süre ve kopma bekçili tek istek (izin listesini çağıran denetler: esitleIstek, test-botu.js)
  sureliIstek(ad, d) {
    if (!this.bagli) return Promise.reject(dilHatasi("sunucu.obsKomut.obsEBagliDegil"));
    let zaman, kopma;
    const bekci = new Promise((_, red) => {
      zaman = setTimeout(() => red(dilHatasi("sunucu.obs.obs15SnIcinde")), ISTEK_MS);
      kopma = () => red(dilHatasi("sunucu.obsKomut.obsEBagliDegil"));
      this.obs.once("ConnectionClosed", kopma);
    });
    return Promise.race([this.obs.call(ad, d), bekci]).finally(() => { clearTimeout(zaman); this.obs.off("ConnectionClosed", kopma); });
  }

  // Sahneler bölümü → "Kaynak ekle" → programın ekranları (Z8 madde 5): toplu göndermenin listesiyle aynı (ad, adres, ayar birebir;
  // iki yol birbirinin kurduğunu "Değişmiş" sanmaz). Ses efekti ekran değildir, listede yok. Ad çakışan ekran seçilemez.
  async ekranSecenekleri(dil) {
    const { baseWidth, baseHeight } = await this.esitleIstek("GetVideoSettings");
    return istenenler(baseWidth || 1920, baseHeight || 1080, dil).filter((x) => x.tur !== "ses").map((x) => ({ tur: x.tur, kimlik: x.kimlik,
      ad: x.ad.startsWith(ON_EK) ? x.ad.slice(ON_EK.length) : x.ad, kaynakAdi: x.ad, kullanilamaz: x.durum === "cakisma" }));
  }

  // Seçilen ekranı seçilen sahneye koyar. Ekran sadece listeden (tür + kimlik; ad ve adres sunucuda kurulur, istemciden alınmaz).
  // OBS'te yoksa bu sahneye tarayıcı kaynağı olarak kurulur; varsa ve bizimse (izi ya da adresimiz) bu sahneye de konur, aynı sahnede
  // ikinci kez konmaz. Aynı adlı başka (kullanıcının) kaynağa ya da sahneye dokunulmaz. Hiçbir şey silinmez.
  async ekranSahneyeKoy(sahneUuid, tur, kimlik, dil) {
    const ist = (ad, d) => this.esitleIstek(ad, d);
    const sahneAdi = [...this.sahneKimlik].find(([, u]) => u === sahneUuid)?.[0];
    if (!sahneAdi) throw dilHatasi("sunucu.obsEkran.sahneBulunamadiObsTe");
    const { baseWidth, baseHeight } = await ist("GetVideoSettings");
    const x = istenenler(baseWidth || 1920, baseHeight || 1080, dil).find((y) => y.tur !== "ses" && y.tur === tur && y.kimlik === kimlik);
    if (!x) throw dilHatasi("sunucu.obsEsitle.ekranBulunamadi");
    if (x.durum === "cakisma") throw dilHatasi("sunucu.obsEkran.adProgramaAyrilmis");
    const iz = izHesapla(x.ayar), ayarlar = { ...x.ayar, [IZ_ALANI]: iz };
    const { inputs } = await ist("GetInputList");
    const g = inputs.find((i) => i.inputName === x.ad);
    if (!g) {
      const { scenes } = await ist("GetSceneList");
      if (scenes.some((s) => s.sceneName === x.ad)) throw dilHatasi("sunucu.obsEsitle.adBaskaKaynakta");
      await ist("CreateInput", { sceneUuid: sahneUuid, inputName: x.ad, inputKind: "browser_source", inputSettings: ayarlar, sceneItemEnabled: true });
      this.icerikYenile();
      return { kaynakAdi: x.ad, sahneAdi, yeni: true };
    }
    if (g.inputKind !== "browser_source") throw dilHatasi("sunucu.obsEsitle.adBaskaKaynakta");
    const { inputSettings: s = {} } = await ist("GetInputSettings", { inputUuid: g.inputUuid });
    const izli = typeof s[IZ_ALANI] === "string" && /^[0-9a-f]{16}$/.test(s[IZ_ALANI]);
    if (!izli && !(typeof s.url === "string" && s.url.startsWith(`http://localhost:${ayar.port}/mevcut/`))) throw dilHatasi("sunucu.obsEsitle.adBaskaKaynakta");
    if (s[IZ_ALANI] !== iz) await ist("SetInputSettings", { inputUuid: g.inputUuid, inputSettings: ayarlar, overlay: true }); // tek tek "OBS'e ekle" gibi güncel
    const { sceneItems } = await ist("GetSceneItemList", { sceneUuid: sahneUuid });
    if (sceneItems.some((i) => i.sourceUuid === g.inputUuid)) return { kaynakAdi: x.ad, sahneAdi, yeni: false, zatenVar: true };
    await ist("CreateSceneItem", { sceneUuid: sahneUuid, sourceUuid: g.inputUuid, sceneItemEnabled: true });
    this.icerikYenile();
    return { kaynakAdi: x.ad, sahneAdi, yeni: false };
  }

  // Her öğe: { tur, ad, ayar, iz, durum: "yeni" | "degismis" | "ayni" | "baska" | "cakisma" | "obsteVar" | "kaynakYok", uuid }
  async esitleKarsilastir(dil) {
    const ist = (ad, d) => this.esitleIstek(ad, d);
    const { baseWidth, baseHeight } = await ist("GetVideoSettings");
    const liste = istenenler(baseWidth || 1920, baseHeight || 1080, dil);
    const { inputs } = await ist("GetInputList");
    const { scenes } = await ist("GetSceneList");
    const sahneAdlari = new Set((scenes || []).map((s) => s.sceneName));
    const varsayilan = new Map(); // kaynak türü -> OBS'in varsayılan ayarları (GetInputSettings sadece yazılmış alanları verir)
    const bizimAdres = `http://localhost:${ayar.port}/mevcut/`;
    // Tarifli sahneler (sadece okunur; OBS'te o adla sahne varsa ona hiçbir istek gitmez)
    const sk = sahneTarifKaynagi();
    for (const t of sk ? sk.liste() : []) {
      const x = { tur: "sahne", kimlik: t.ad, ad: t.ad, tarif: t };
      if (sahneAdlari.has(t.ad)) x.durum = "obsteVar";
      else if (liste.some((y) => y.ad === t.ad) || inputs.some((g) => g.inputName === t.ad)) x.durum = "cakisma";
      else x.durum = sk.coz(t, inputs) ? "yeni" : "kaynakYok";
      liste.push(x);
    }
    for (const x of liste) {
      if (x.durum) continue; // ad çakışması (istenenler), sahne
      // OBS'te aynı adlı sahne varsa kaynak kurulamaz (OBS'te ad tektir): sahneye dokunulmaz, öğe gönderilmez
      if (sahneAdlari.has(x.ad)) { x.durum = "cakisma"; continue; }
      const g = inputs.find((i) => i.inputName === x.ad);
      if (x.tur === "ses") {
        if (!g) { x.durum = "yeni"; continue; }
        x.uuid = g.inputUuid;
        if (g.inputKind !== "ffmpeg_source") { x.durum = "baska"; continue; }
        const { monitorType } = await ist("GetInputAudioMonitorType", { inputUuid: g.inputUuid });
        x.durum = monitorType === IZLE_VE_CIKIS ? "ayni" : "degismis";
        continue;
      }
      x.iz = izHesapla(x.ayar);
      if (!g) { x.durum = "yeni"; continue; }
      x.uuid = g.inputUuid;
      if (g.inputKind !== "browser_source") { x.durum = "baska"; continue; }
      const { inputSettings: s = {} } = await ist("GetInputSettings", { inputUuid: g.inputUuid });
      // Bizim mi: izi var ya da (izden önceki kurulum) bizim ekran sayfamızı gösteriyor. Değilse adı aynı olsa da dokunulmaz.
      const izli = typeof s[IZ_ALANI] === "string" && /^[0-9a-f]{16}$/.test(s[IZ_ALANI]);
      if (!izli && !(typeof s.url === "string" && s.url.startsWith(bizimAdres))) { x.durum = "baska"; continue; }
      if (!varsayilan.has(g.inputKind)) varsayilan.set(g.inputKind, (await ist("GetInputDefaultSettings", { inputKind: g.inputKind })).defaultInputSettings || {});
      const v = varsayilan.get(g.inputKind), simdi = {};
      for (const k of Object.keys(x.ayar)) simdi[k] = Object.hasOwn(s, k) ? s[k] : v[k];
      x.durum = s[IZ_ALANI] === x.iz && izHesapla(simdi) === x.iz ? "ayni" : "degismis";
    }
    return liste;
  }

  // Arayüze giden hali (sadece bilgisayara): ne olduğu (tür + programdaki kimliği; gönderme kutusu bununla eşler), durumu ve
  // önizlemesi (OG): tarayıcı kaynağında kendi ekran sayfamızın yolu (mevcut/ altı, sesi kapalı), sahnede kutuların yeri ve türü
  esitleOzet(liste) {
    const kok = `http://localhost:${ayar.port}/mevcut/`;
    const onizleme = (x) => {
      if (x.tur === "sahne") return x.tarif ? { kutular: x.tarif.kutular.map((k) => ({ x: k.x, y: k.y, w: k.w, h: k.h, tur: k.tur })) } : null;
      const url = x.ayar && typeof x.ayar.url === "string" && x.ayar.url.startsWith(kok) ? x.ayar.url.slice(kok.length) : "";
      return url ? { sayfa: url + "&ses=0", en: x.ayar.width, boy: x.ayar.height } : null;
    };
    return liste.map((x) => ({ tur: x.tur, kimlik: x.kimlik, ad: x.ad, durum: x.durum, onizleme: onizleme(x) }));
  }

  // onaylanan: gönderme kutusundaki adlar (OG). Karşılaştırma gönderme anında yeniden yapılır; sadece kutudaki ve şimdi gerçekten
  // gitmesi gereken (Yeni / Değişmiş) öğeler gider. Kutuda olmayan (arada eklenen ekran, OBS'te değişen başka kaynak) hiç gitmez.
  async esitleGonder(onaylanan, dil) {
    const ist = (ad, d) => this.esitleIstek(ad, d);
    const onay = new Set(Array.isArray(onaylanan) ? onaylanan.slice(0, 500).filter((a) => typeof a === "string" && a.length <= 200) : []);
    const liste = await this.esitleKarsilastir(dil);
    const gidecek = liste.filter((x) => (x.durum === "yeni" || x.durum === "degismis") && onay.has(x.ad));
    let depo = null;
    if (gidecek.some((x) => x.durum === "yeni" && x.tur !== "sahne")) {
      const { scenes } = await ist("GetSceneList");
      depo = (scenes.find((s) => s.sceneName === DEPO_SAHNE) || {}).sceneUuid || (await ist("CreateScene", { sceneName: DEPO_SAHNE })).sceneUuid;
    }
    const gonderilen = [];
    // Önce ekran kaynakları, sonra sahneler (sahnenin üstündeki bant gibi ekranlar o zaman OBS'te vardır ve paylaşılır)
    for (const x of gidecek.filter((y) => y.tur !== "sahne").concat(gidecek.filter((y) => y.tur === "sahne"))) {
      if (x.tur === "sahne") {
        await sahneTarifKaynagi().kur(x.tarif);
      } else if (x.tur === "ses") {
        if (x.durum === "yeni") x.uuid = (await ist("CreateInput", { sceneUuid: depo, inputName: x.ad, inputKind: "ffmpeg_source", inputSettings: x.ayar, sceneItemEnabled: true })).inputUuid;
        await ist("SetInputAudioMonitorType", { inputUuid: x.uuid, monitorType: IZLE_VE_CIKIS });
      } else {
        const ayarlar = { ...x.ayar, [IZ_ALANI]: x.iz };
        if (x.durum === "yeni") await ist("CreateInput", { sceneUuid: depo, inputName: x.ad, inputKind: "browser_source", inputSettings: ayarlar, sceneItemEnabled: true });
        else await ist("SetInputSettings", { inputUuid: x.uuid, inputSettings: ayarlar, overlay: true });
      }
      gonderilen.push(x);
    }
    const yeni = gonderilen.filter((x) => x.durum === "yeni").length, sahneSayisi = gonderilen.filter((x) => x.tur === "sahne").length;
    kayit.bilgi("OBS'e hepsi gönderildi", `${yeni} yeni, ${gonderilen.length - yeni} değişmiş, ${liste.length - gonderilen.length} dokunulmadı`);
    return { liste: this.esitleOzet(liste), gonderilen: gonderilen.length, gidenler: gonderilen.map((x) => x.ad), sahne: depo ? DEPO_SAHNE : "", sahneSayisi };
  }
}
