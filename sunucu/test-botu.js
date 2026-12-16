// Test botu (iş kartı KT): programın gerçek bilgisayarda kendi kendini denemesi. Ayarlar → Genel → Test botu (sadece bilgisayar).
// Parça 1 (zararsız yoklama) dene.js'tedir ("kendiniDene"). Bu dosya onay kutusuyla başlayan GERÇEK denemeleri yürütür:
//   tip "testBotu", islem: "obs" (Parça 2: OBS'te tek geçici deneme sahnesi) | "temizle" (yarıda kalmış denemenin kalanları).
//   "bilgisayar" (Parça 3: deneme penceresine tuş, makro, otomasyon, ses, program açma; işi test-botu-bilgisayar.js yapar). Cevap biçimi:
//   { tip: "testBotuSonuc", istek, islem, liste: [{ grup, ad, durum: "iyi"|"uyari"|"hata"|"atlandi", deger }], kalan, ms } ya da { hata }.
// OBS denemesi (karar 15.12: koleksiyon yok, kullanıcının açık koleksiyonunda TEK geçici sahne):
//   - yayın, kayıt ya da sanal kamera açıksa OBS'e hiçbir yazma isteği gitmez (önce durum okunur; okunamazsa açık sayılır). Sahne
//     geçişinden hemen önce yeniden sorulur: bu arada açıldıysa sahneye geçilmez
//   - önceki denemeden kalan varsa deneme başlamaz, "temizle" istenir
//   - geçici sahne kurulur; programın gönderebildiği kaynaklar (obs-esitle.js gonderilecekler: ekranlar, bantlar, sayaç, liste, ses efekti)
//     kendi deneme adlarıyla ve işaretle oraya kurulur, OBS'ten geri okunup doğrulanır; göster/gizle ve sahne geçişi denenir
//   - sonunda (hata olsa da) önceki sahneye dönülür, SADECE bu denemenin oluşturdukları (kimlik listesi) silinir; önce/sonra karşılaştırılır
//   - kalan tanıma: adı TEST_SAHNE olan sahne + adı TEST_ON ile başlayan VE ayarında TEST_IZ işareti olan kaynak. İşaretsiz, adı
//     benzeyen kaynağa dokunulmaz; içinde işaretsiz öğe olan sahne silinmez.
// Güvenlik: sadece bilgisayarın kendisi (ws.yerel; "Cihazı dene" penceresi de değil). OBS'e giden istekler ISTEKLER listesinde.
// Rapor: sadece sabit yazılar, sayılar ve OBS'in hata kodu; kullanıcının sahne/kaynak adları, adresler, yollar yazılmaz.
// Sonuç diske, kayda, ayar geçmişine yazılmaz; sadece cevapla gider.
import { gonder } from "./yayin.js";
import { kayit } from "./kayit.js";
import { T, dilGecerli } from "./dil.js";
import { gonderilecekler } from "./obs-esitle.js";
import { obsCalisiyorOku } from "./sistem.js";
import { bilgisayarDeneKur } from "./test-botu-bilgisayar.js";

export const TEST_SAHNE = "yongastream · Test botu (silinecek)"; // dil-tr: OBS'teki ad sabittir (kalan tanıma dile bağlı olmasın)
export const TEST_ON = "yongastream · Test botu ";               // dil-tr
export const TEST_IZ = "yongastream_test_botu";
const TEST_DEGER = "gecici";
// Bu dosyadan OBS'e gidebilecek isteklerin tamamı (obs-websocket-js tür tanımlarından doğrulandı)
export const ISTEKLER = ["GetStreamStatus", "GetRecordStatus", "GetVirtualCamStatus", "GetStudioModeEnabled", "GetSceneList", "GetInputList", "GetInputSettings",
  "GetVideoSettings", "GetSceneItemList", "CreateScene", "CreateInput", "SetSceneItemEnabled", "SetCurrentProgramScene", "SetCurrentPreviewScene",
  "RemoveInput", "RemoveScene"];
const ISLEMLER = ["obs", "bilgisayar", "temizle"];

export function testBotuKur({ obs, P = {} }) {
  const TIPLER = ["testBotu"];
  let mesgul = false;

  function ist(ad, d) {
    if (!ISTEKLER.includes(ad)) throw new Error("izinsiz OBS isteği: " + ad); // dil-tr: iç bekçi, sadece programlama hatasında
    return obs.sureliIstek(ad, d);
  }
  // OBS'in hata kodu (sayı) ya da "cevap yok"; hata yazısı (içinde ad olabilir) rapora girmez
  const hataTuru = (ws, h) => (h && Number.isInteger(h.code) ? T(ws, "sunucu.testBotu.kod", { kod: h.code }) : T(ws, "sunucu.testBotu.cevapYok"));

  // Yayın, kayıt ya da sanal kamera açık mı: üçü de açıkça "kapalı" demedikçe açık sayılır
  async function acikMi() {
    const l = await Promise.all(["GetStreamStatus", "GetRecordStatus", "GetVirtualCamStatus"].map((x) => ist(x)));
    return !l.every((x) => x && x.outputActive === false);
  }
  const acikSayilir = () => acikMi().catch(() => true);
  // Önceki denemelerden kalanlar: { sahneler: [uuid], girisler: [uuid] }
  async function kalanlar() {
    const [{ scenes }, { inputs }] = await Promise.all([ist("GetSceneList"), ist("GetInputList")]);
    const sahneler = scenes.filter((s) => s.sceneName === TEST_SAHNE).map((s) => s.sceneUuid), girisler = [];
    for (const g of inputs.filter((i) => typeof i.inputName === "string" && i.inputName.startsWith(TEST_ON))) {
      try {
        const { inputSettings: a = {} } = await ist("GetInputSettings", { inputUuid: g.inputUuid });
        if (a[TEST_IZ] === TEST_DEGER) girisler.push(g.inputUuid);
      } catch { /* okunamayana dokunulmaz */ }
    }
    return { sahneler, girisler };
  }
  async function kalanSay() {
    if (!obs.bagli) return 0;
    const k = await kalanlar();
    return k.sahneler.length + k.girisler.length;
  }
  // Kalanları siler: işaretli girişler, sonra içinde başka öğe kalmamış deneme sahneleri. Döner: { silinen, dokunulmayan }
  async function kalanSil(k) {
    let silinen = 0, dokunulmayan = 0;
    for (const u of k.girisler) { try { await ist("RemoveInput", { inputUuid: u }); silinen++; } catch { dokunulmayan++; } }
    for (const u of k.sahneler) {
      const { sceneItems } = await ist("GetSceneItemList", { sceneUuid: u });
      if (sceneItems.length) { dokunulmayan++; continue; }
      const sl = await ist("GetSceneList");
      if (sl.currentProgramSceneUuid === u) {
        const baska = sl.scenes.find((s) => s.sceneUuid !== u && s.sceneName !== TEST_SAHNE);
        if (!baska || await acikSayilir()) { dokunulmayan++; continue; } // yayındaki sahne değiştirilmez
        await ist("SetCurrentProgramScene", { sceneUuid: baska.sceneUuid });
      }
      try { await ist("RemoveScene", { sceneUuid: u }); silinen++; } catch { dokunulmayan++; }
    }
    return { silinen, dokunulmayan };
  }

  // Ön koşullar (her gerçek denemede aynı): OBS bağlı, yayın/kayıt kapalı. Döner: satır listesi ve devam edilip edilmeyeceği
  async function onKosul(ws, g) {
    const S = (a, d) => T(ws, "sunucu.testBotu." + a, d);
    if (!obs.bagli) return { devam: false, liste: [{ grup: g, ad: S("obsBaglantisi"), durum: "atlandi", deger: S("obsBagliDegil") }] };
    let acik;
    try { acik = await acikMi(); } catch (h) { return { devam: false, liste: [{ grup: g, ad: S("yayinKayit"), durum: "hata", deger: hataTuru(ws, h) }] }; }
    if (acik) return { devam: false, liste: [{ grup: g, ad: S("yayinKayit"), durum: "uyari", deger: S("yayinAcik") }] };
    return { devam: true, liste: [{ grup: g, ad: S("yayinKayit"), durum: "iyi", deger: S("kapali") }] };
  }

  // Bilgisayar denemesi (Parça 3): yayın/kayıt/sanal kamera açıkken çalışmaz. OBS açık ama programa bağlı değilse yayın olup olmadığı bilinemez:
  // o durumda da çalışmaz. OBS hiç açık değilse yayın yoktur.
  const bilgisayar = bilgisayarDeneKur({ P });
  const pcDurum = {
    engel: async () => (obs.bagli ? ((await acikMi()) ? "yayinAcildi" : "") : obsCalisiyorOku() ? "obsBilinmiyor" : ""),
    obsAcikMi: () => obs.bagli || obsCalisiyorOku(),
  };
  async function bilgisayarDene(ws) {
    const S = (a, d) => T(ws, "sunucu.testBotu." + a, d), g = S("grupBilgisayar");
    if (!obs.bagli) {
      if (obsCalisiyorOku()) return { liste: [{ grup: g, ad: S("yayinKayit"), durum: "uyari", deger: S("obsBilinmiyor") }] };
      return { liste: await bilgisayar.dene(ws, pcDurum) };
    }
    const on = await onKosul(ws, g);
    if (!on.devam) return { liste: on.liste };
    return { liste: on.liste.concat(await bilgisayar.dene(ws, pcDurum)) };
  }

  async function obsDene(ws, dil) {
    const S = (a, d) => T(ws, "sunucu.testBotu." + a, d), g = S("grupObs");
    const on = await onKosul(ws, g), l = on.liste;
    if (!on.devam) return { liste: l, kalan: 0 };
    const kalan = await kalanlar(), kalanSayi = kalan.sahneler.length + kalan.girisler.length;
    if (kalanSayi) { l.push({ grup: g, ad: S("oncekiKalan"), durum: "uyari", deger: S("kalanVar", { sayi: kalanSayi }) }); return { liste: l, kalan: kalanSayi }; }

    // Önceki hal: sahne ve kaynak kimlikleri, program/önizleme sahnesi, stüdyo kipi
    const once = await Promise.all([ist("GetSceneList"), ist("GetInputList"), ist("GetStudioModeEnabled")]);
    const [{ scenes: s0, currentProgramSceneUuid: prog0, currentPreviewSceneUuid: onz0 }, { inputs: g0 }, { studioModeEnabled: studyo }] = once;
    const olusan = { sahne: null, girisler: [] };
    let gecildi = false;
    try {
      // 1. Deneme sahnesi
      try { olusan.sahne = (await ist("CreateScene", { sceneName: TEST_SAHNE })).sceneUuid || null; }
      catch (h) { l.push({ grup: g, ad: S("sahneKur"), durum: "hata", deger: hataTuru(ws, h) }); return { liste: l, kalan: 0 }; }
      // Kimlik dönmediyse (eski/bozuk cevap) devam edilmez: kurulanı tanıyamayan deneme silemez de
      if (typeof olusan.sahne !== "string" || !olusan.sahne) { olusan.sahne = null; l.push({ grup: g, ad: S("sahneKur"), durum: "hata", deger: S("geriOkunanFarkli") }); return { liste: l, kalan: 0 }; }
      l.push({ grup: g, ad: S("sahneKur"), durum: "iyi", deger: S("kuruldu") });
      // 2. Programın gönderebildiği kaynaklar, deneme adlarıyla ve işaretle; geri okunup doğrulanır
      const { baseWidth, baseHeight } = await ist("GetVideoSettings");
      const istenen = gonderilecekler(baseWidth || 1920, baseHeight || 1080, dil);
      for (const [satir, secim, tur] of [["ekranlar", (x) => x.tur !== "ses", "browser_source"], ["sesEfekti", (x) => x.tur === "ses", "ffmpeg_source"]]) {
        const parca = istenen.filter(secim);
        let tamam = 0, ilkHata = null;
        for (const x of parca) {
          try {
            const ayar = { ...x.ayar, [TEST_IZ]: TEST_DEGER };
            const { inputUuid } = await ist("CreateInput", { sceneUuid: olusan.sahne, inputName: TEST_ON + (olusan.girisler.length + 1), inputKind: tur, inputSettings: ayar, sceneItemEnabled: true });
            if (typeof inputUuid !== "string" || !inputUuid) throw new Error("kimlik yok"); // dil-tr: rapora girmez (hataTuru)
            olusan.girisler.push(inputUuid);
            const { inputSettings: geri = {} } = await ist("GetInputSettings", { inputUuid });
            if (geri[TEST_IZ] === TEST_DEGER && (tur !== "browser_source" || geri.url === x.ayar.url)) tamam++;
            else if (!ilkHata) ilkHata = S("geriOkunanFarkli");
          } catch (h) { if (!ilkHata) ilkHata = hataTuru(ws, h); }
        }
        l.push({ grup: g, ad: S(satir), durum: !parca.length ? "atlandi" : tamam === parca.length ? "iyi" : "hata",
          deger: !parca.length ? S("gonderilecekYok") : S("kurulduOkundu", { tamam, toplam: parca.length }) + (ilkHata ? " · " + ilkHata : "") });
      }
      // 3. Göster/gizle: deneme sahnesindeki ilk öğe gizlenir, geri açılır, OBS'ten okunur
      try {
        const { sceneItems } = await ist("GetSceneItemList", { sceneUuid: olusan.sahne });
        const oge = sceneItems.find((i) => olusan.girisler.includes(i.sourceUuid));
        if (!oge) l.push({ grup: g, ad: S("gosterGizle"), durum: "atlandi", deger: S("gonderilecekYok") });
        else {
          await ist("SetSceneItemEnabled", { sceneUuid: olusan.sahne, sceneItemId: oge.sceneItemId, sceneItemEnabled: false });
          const gizli = (await ist("GetSceneItemList", { sceneUuid: olusan.sahne })).sceneItems.find((i) => i.sceneItemId === oge.sceneItemId);
          await ist("SetSceneItemEnabled", { sceneUuid: olusan.sahne, sceneItemId: oge.sceneItemId, sceneItemEnabled: true });
          const acik = (await ist("GetSceneItemList", { sceneUuid: olusan.sahne })).sceneItems.find((i) => i.sceneItemId === oge.sceneItemId);
          const ok = !!gizli && gizli.sceneItemEnabled === false && !!acik && acik.sceneItemEnabled === true;
          l.push({ grup: g, ad: S("gosterGizle"), durum: ok ? "iyi" : "hata", deger: S(ok ? "oldu" : "geriOkunanFarkli") });
        }
      } catch (h) { l.push({ grup: g, ad: S("gosterGizle"), durum: "hata", deger: hataTuru(ws, h) }); }
      // 4. Sahne geçişi: deneme sahnesine (stüdyo kipinde önizlemede; program çıkışına dokunulmaz)
      if (await acikSayilir()) l.push({ grup: g, ad: S(studyo ? "gecisOnizleme" : "gecis"), durum: "uyari", deger: S("yayinAcildi") });
      else try {
        await ist(studyo ? "SetCurrentPreviewScene" : "SetCurrentProgramScene", { sceneUuid: olusan.sahne });
        gecildi = true;
        const sl = await ist("GetSceneList");
        const ok = (studyo ? sl.currentPreviewSceneUuid : sl.currentProgramSceneUuid) === olusan.sahne;
        l.push({ grup: g, ad: S(studyo ? "gecisOnizleme" : "gecis"), durum: ok ? "iyi" : "hata", deger: S(ok ? "oldu" : "geriOkunanFarkli") });
      } catch (h) { l.push({ grup: g, ad: S(studyo ? "gecisOnizleme" : "gecis"), durum: "hata", deger: hataTuru(ws, h) }); }
    } finally {
      // 5. Geri dönüş ve temizlik (hata olsa da): önceki sahne, sonra sadece bu denemenin oluşturdukları
      let geriHata = null;
      if (gecildi) {
        const hedef = studyo ? onz0 || prog0 : prog0; // stüdyo kipinde önizleme okunamadıysa program sahnesi önizlemeye
        try { if (hedef) await ist(studyo ? "SetCurrentPreviewScene" : "SetCurrentProgramScene", { sceneUuid: hedef }); } catch (h) { geriHata = h; }
      }
      const silinemeyen = [];
      for (const u of olusan.girisler) { try { await ist("RemoveInput", { inputUuid: u }); } catch (h) { silinemeyen.push(h); } }
      if (olusan.sahne) { try { await ist("RemoveScene", { sceneUuid: olusan.sahne }); } catch (h) { silinemeyen.push(h); } }
      if (olusan.sahne) l.push({ grup: g, ad: S("temizlik"), durum: silinemeyen.length || geriHata ? "hata" : "iyi",
        deger: silinemeyen.length ? S("silinemedi", { sayi: silinemeyen.length }) + " · " + hataTuru(ws, silinemeyen[0]) : geriHata ? S("geriDonulemedi") + " · " + hataTuru(ws, geriHata)
          : S("silindi", { sayi: olusan.girisler.length + 1 }) });
    }
    // 6. Önce/sonra: sahne ve kaynak kimlikleri, program (ya da önizleme) sahnesi aynı mı
    try {
      const [{ scenes: s1, currentProgramSceneUuid: prog1, currentPreviewSceneUuid: onz1 }, { inputs: g1 }] = await Promise.all([ist("GetSceneList"), ist("GetInputList")]);
      const ayni = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
      const ok = ayni(s0.map((x) => x.sceneUuid), s1.map((x) => x.sceneUuid)) && ayni(g0.map((x) => x.inputUuid), g1.map((x) => x.inputUuid))
        && prog1 === prog0 && (!studyo || onz1 === (onz0 || prog0));
      l.push({ grup: g, ad: S("onceSonra"), durum: ok ? "iyi" : "hata", deger: S(ok ? "ayni" : "farkli") });
    } catch (h) { l.push({ grup: g, ad: S("onceSonra"), durum: "hata", deger: hataTuru(ws, h) }); }
    let kalanSon = 0;
    try { kalanSon = await kalanSay(); } catch { /* sayılamadı */ }
    return { liste: l, kalan: kalanSon };
  }

  async function temizle(ws) {
    const S = (a, d) => T(ws, "sunucu.testBotu." + a, d), g = S("grupObs");
    const on = await onKosul(ws, g), l = on.liste;
    if (!on.devam) return { liste: l, kalan: 0 };
    const { silinen, dokunulmayan } = await kalanSil(await kalanlar());
    l.push({ grup: g, ad: S("temizlik"), durum: dokunulmayan ? "uyari" : "iyi", deger: S("silindi", { sayi: silinen }) + (dokunulmayan ? " · " + S("dokunulmadi", { sayi: dokunulmayan }) : "") });
    let kalan = 0;
    try { kalan = await kalanSay(); } catch { /* sayılamadı */ }
    return { liste: l, kalan };
  }

  async function mesaj(ws, m) {
    const istek = Number.isSafeInteger(m.istek) && m.istek > 0 ? m.istek : undefined;
    const islem = ISLEMLER.includes(m.islem) ? m.islem : "";
    // Sadece bilgisayarın kendisi; telefon (Sahip dahil) ve "Cihazı dene" penceresi başlatamaz, sonucu almaz
    if (!ws.yerel || ws.deneme) {
      kayit.uyari("[testBotu] İstek reddedildi: sadece bilgisayardan", ws.cihaz && ws.cihaz.ad);
      return gonder(ws, { tip: "testBotuSonuc", istek, islem, hata: T(ws, "sunucu.testBotu.sadeceBilgisayar") });
    }
    if (!islem) return gonder(ws, { tip: "testBotuSonuc", istek, islem, hata: T(ws, "sunucu.testBotu.bilinmeyen") });
    if (mesgul) return gonder(ws, { tip: "testBotuSonuc", istek, islem, hata: T(ws, "sunucu.testBotu.suruyor") });
    mesgul = true;
    const bas = Date.now();
    try {
      const dil = dilGecerli(m.dil) ? m.dil : dilGecerli(ws.dil) ? ws.dil : undefined;
      const r = islem === "obs" ? await obsDene(ws, dil) : islem === "bilgisayar" ? await bilgisayarDene(ws) : await temizle(ws);
      gonder(ws, { tip: "testBotuSonuc", istek, islem, ...r, ms: Date.now() - bas });
    } catch (h) {
      gonder(ws, { tip: "testBotuSonuc", istek, islem, hata: T(ws, "sunucu.testBotu.yarida") + " · " + hataTuru(ws, h) });
    } finally { mesgul = false; }
  }

  return { TIPLER, mesaj, kalanSay };
}
