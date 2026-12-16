// OBS ekranları parçası: OBS'teki ekran sayfalarının sayaçları (mola, başlıyor), kesme işareti, kayan bant
// (süre sayımı dahil), sosyal bant ve ekran kaynağı ekleme komutları.
import { kayit } from "./kayit.js";
import { ayar, ortakAl } from "./ayarlar.js";
import { wss, gonder, yayinla, ekranlaraGonder, ortakYayinla } from "./yayin.js";
import { korumali } from "./parca.js";
import { kurguKur } from "./kurgu.js";
import { ekranYayindaKur } from "./ekran-yayinda.js";

import { dilHatasi, hataYazisi } from "./dil.js";
import { obsAd, ON_EK } from "./obs-adlari.js";
export function ekranlarKur({ obs, P }) {
  // OBS'teki sayaçlı ekranların (mola, başlıyor) kalan süreleri: ekran sayfası bildirir, telefonlardaki düğmeler gösterir.
  // Kalan süre (ms) gönderilir, saat değil: telefonun saati bilgisayarınkinden farklı olabilir.
  const sayaclar = new Map(); // ekran bağlantısı -> { id, kalan, zaman, yayinda }
  function sayacListesi() {
    const simdi = Date.now();
    return [...sayaclar.values()].map((s) => ({ id: s.id, yayinda: s.yayinda, kalan: Math.max(0, s.kalan - (simdi - s.zaman)) }));
  }

  // Kesme işareti durumu sunucuda durur: katman sayfası sonradan bağlansa da (sahneye yeni eklendi) işareti gösterir.
  // Bırakma bilgisi gelmezse (telefonun Wi-Fi'si koptu) 15 sn sonra kendiliğinden kapanır.
  // yazi: katmanda geçici olarak başka yazı (kurgu işareti türü); boşsa Ekranlar → Kesme işaretindeki yazı.
  // sure: kendiliğinden kapanma (ms).
  let kesAcik = false, kesZaman = null, kesYazi = "";
  function kesAyarla(acik, yazi, sure) {
    clearTimeout(kesZaman);
    kesAcik = acik; kesYazi = acik && yazi ? String(yazi).slice(0, 40) : "";
    if (acik) kesZaman = setTimeout(korumali("ekranlar", () => kesAyarla(false)), sure || 15000);
    ekranlaraGonder({ tip: "ekranKomut", tur: "kesGoster", veri: kesYazi ? { acik, yazi: kesYazi } : { acik } });
  }

  // Kurgu işaretleri (O9, kurgu.js): kayıt/yayın süresiyle kaydın yanındaki düz yazı dosyasına. Durum bütün cihazlara.
  const kurgu = kurguKur({ obs, bildir: (m) => yayinla(m) });
  const kesBasis = new Map(); // cihaz bağlantısı -> "Burayı kes"e basıldığı an (bırakınca "KES SONU" için)

  // Kayan bant "şu kadar süre sonra kendiliğinden kapansın": süre sunucuda sayılır (açan telefon o arada kapansa da çalışır).
  // Süre dolunca ortak ayarlardaki "açık" işareti kaldırılır ve bütün cihazlara, OBS'teki banda yeni ayar gider.
  let kayanZaman = null, kayanBitis = 0; // kayanBitis: bandın kapanacağı an (bu bilgisayarın saatiyle), süresizse 0
  // Kalan süre (ms) gönderilir, saat değil: telefonun saati bilgisayarınkinden farklı olabilir. Düğmelerdeki geri sayım bundan çıkar.
  function kayanSureBildir(ws) {
    const m = { tip: "kayanSure", kalan: kayanBitis ? Math.max(0, kayanBitis - Date.now()) : null };
    if (ws) gonder(ws, m); else yayinla(m);
  }
  function kayanSureSifirla() { clearTimeout(kayanZaman); if (kayanBitis) { kayanBitis = 0; kayanSureBildir(); } }
  function kayanKapat(sebep) {
    kayanSureSifirla();
    const o = ortakAl();
    const k = o.V && o.V.ekranlar && o.V.ekranlar.kayan;
    if (!k || !k.acik) return;
    k.acik = false;
    ortakYayinla("zamanlayıcı");
    kayit.bilgi("Kayan bant kendiliğinden kapandı", sebep);
  }
  function kayanZamanKur(sure) {
    kayanZaman = setTimeout(korumali("ekranlar", () => kayanKapat(sure + " sn doldu")), sure * 1000); // dil-tr
  }
  // Program kapanıp açıldıysa sayaç kaybolmuştur: süreli açılmış bant açık kalmasın
  {
    const o = ortakAl();
    if (o.V && o.V.ekranlar && o.V.ekranlar.kayan && o.V.ekranlar.kayan.acik && o.V.ekranlar.kayan.kapanSure > 0) {
      setTimeout(korumali("ekranlar", () => kayanKapat("program yeniden başladı")), 3000); // dil-tr
    }
  }

  // Kayan bandı sunucudan açar/kapatır (otomasyon adımı): düğmeye basılmış gibi, süre ayarı da uygulanır
  async function kayanAyarla(acik, kim) {
    const o = ortakAl();
    const k = o.V && o.V.ekranlar && o.V.ekranlar.kayan;
    if (!k) throw dilHatasi("sunucu.ekranlar.kayanBantHenuzAyarlanmamis");
    if (acik && !String(k.yazi || "").trim()) throw dilHatasi("sunucu.ekranlar.kayanBandinYazisiBos");
    if (acik && obs.bagli) {
      try { await obs.katmanEkle(obsAd("kayan"), `http://localhost:${ayar.port}/mevcut/kayan_bant.html?ekran=kayan`, { fps_custom: true, fps: 60 }); } // dil-tr
      catch (h) { kayit.uyari("Kayan bant sahneye eklenemedi", h.message); }
    }
    clearTimeout(kayanZaman);
    const sure = acik ? Math.min(86400, Number(k.kapanSure) || 0) : 0;
    kayanBitis = sure >= 5 ? Date.now() + sure * 1000 : 0;
    if (kayanBitis) kayanZamanKur(sure);
    if (!!k.acik !== acik) { k.acik = acik; ortakYayinla(kim); }
    kayanSureBildir();
  }

  // Bir cihaz ortak ayarları kaydetti: bant o kayıtta kapatıldıysa süre sayımı durur
  function ayarlarKaydedildi(V) {
    if (kayanBitis && !(V.ekranlar && V.ekranlar.kayan && V.ekranlar.kayan.acik)) kayanSureSifirla();
  }

  // OBS'teki ekran sayfasından gelen mesaj (sadece sayaç bildirimi kabul edilir)
  const yayindaSor = ekranYayindaKur({ obs });
  function ekranMesaji(ws, m) {
    if (m.tip === "yayindaMi") { // ses çalmadan önce (ekran-yayinda.js)
      yayindaSor(ws, m.yol).then((aktif) => { if (aktif !== undefined) gonder(ws, { tip: "ekranKomut", tur: "yayinda", veri: { aktif } }); });
      return;
    }
    if (m.tip === "sayac") {
      const kalan = Number(m.kalan);
      if (m.sayacli === false || !Number.isFinite(kalan)) sayaclar.delete(ws);
      else sayaclar.set(ws, { id: String(m.ekran || "").slice(0, 40), kalan: Math.max(0, Math.min(kalan, 864e5)), zaman: Date.now(), yayinda: m.yayinda === true });
      yayinla({ tip: "sayaclar", liste: sayacListesi() });
    }
  }
  // OBS'teki ekran sayfası bağlandı: kesme işareti açıksa hemen gösterilir
  function ekranGirdi(ws) {
    if (kesAcik) gonder(ws, { tip: "ekranKomut", tur: "kesGoster", veri: kesYazi ? { acik: true, yazi: kesYazi } : { acik: true } });
  }
  // Telefon/tablet/bilgisayar giriş yaptı: sayaçlar ve kayan bandın kalan süresi
  function cihazGirdi(ws) {
    gonder(ws, { tip: "sayaclar", liste: sayacListesi() });
    kayanSureBildir(ws);
    gonder(ws, kurgu.durum());
  }
  function baglantiKapandi(ws) {
    kesBasis.delete(ws);
    if (sayaclar.delete(ws)) yayinla({ tip: "sayaclar", liste: sayacListesi() });
  }

  // Telefon komutu (tur, komutlar.js'teki EKRAN_KOMUTLARI listesinde). Cihaza gidecek "sonuc" mesajını döndürür.
  async function komut(ws, m, tur, veri, bas) {
    // Ekran komutları OBS'e değil, OBS'teki ekran sayfalarına gider (OBS bağlı olmasa da çalışır)
    if (["ekranAyar", "molaUzat", "molaKisalt", "bantGoster"].includes(tur)) {
      const ekranSayisi = [...wss.clients].filter((w) => w.rol === "ekran").length;
      if (tur !== "ekranAyar") ekranlaraGonder({ tip: "ekranKomut", tur, veri });
      // Düğme "oldu" demesin diye: bant bu sahnede eklendi mi, yayında sayaçlı bir ekran var mı?
      const ek = {};
      // Sosyal bant (Z6 Not 29): yayındaki sahnede görünür ve en üstte yapılır; yoksa eklenir. "tamam" | "eklendi" | "yok" (eklenemedi)
      if (tur === "bantGoster" && obs.bagli) {
        ek.sahne = obs.durum.program;
        try {
          const s = await obs.katmanOneAl(obsAd("bant"), null, null, (sahneUuid) => // dil-tr
            obs.ekranKaynagiEkle({ ad: obsAd("bant").slice(ON_EK.length), url: `http://localhost:${ayar.port}/mevcut/sosyal_bant.html?ekran=bant`, sahneUuid }).then(() => true)); // dil-tr
          ek.bantDurum = s.eklendi ? "eklendi" : "tamam";
          if (s.eklendi) kayit.bilgi("Sosyal bant sahneye eklendi", ek.sahne);
        } catch (h) { ek.bantDurum = "yok"; kayit.uyari("Sosyal bant sahneye eklenemedi", h.message); }
      }
      if (tur === "molaUzat" || tur === "molaKisalt") ek.sayacYok = ![...sayaclar.values()].some((s) => s.yayinda);
      return { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ekranSayisi, ...ek };
    }
    // Kesme işareti: düğme basılıyken OBS'teki katmanda "BURAYI KES" görünür, bırakınca kapanır (düğmede katman
    // kapatıldıysa (katman: false) görünmez). Kayıt/yayın sürüyorsa basınca "KES", 2 sn'den uzun tutulup bırakınca
    // "KES SONU" kurgu işaretleri dosyasına yazılır. OBS bağlıysa katman o anki sahnede yoksa kendiliğinden eklenir.
    if (tur === "kesIsareti") {
      const acik = veri.acik === true, katman = veri.katman !== false;
      if (katman) kesAyarla(acik);
      let ek = { eklendi: false, isaret: null };
      if (acik) {
        kesBasis.set(ws, Date.now());
        if (katman) {
          try { ek.eklendi = (await obs.kesKaynagiHazirla(`http://localhost:${ayar.port}/mevcut/kes_isareti.html?ekran=kes`)).eklendi; }
          catch (h) { kayit.uyari("Kesme işareti katmanı sahneye eklenemedi", h.message); }
        }
        // Kayıt/yayın yoksa sadece katman görünür (eskisi gibi); işaret yazılamadıysa düğme sessiz kalır
        ek.isaret = await kurgu.yaz("kes", "", ws.cihaz.ad).catch(() => null);
      } else {
        const t = kesBasis.get(ws); kesBasis.delete(ws);
        if (t && Date.now() - t >= 2000) ek.isaret = await kurgu.yaz("kesSonu", "", ws.cihaz.ad).catch(() => null);
      }
      return { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ...ek };
    }
    // Kurgu işareti düğmesi (sesi düzelt, görüntü ekle, geçiş ekle, not): tür ve not islemler.js'te doğrulanır.
    // OBS'te yazı gösterme seçeneği kalktı (I8, karar 7.12): eski kayıtlı "katman: true" sessizce yok sayılır.
    // gecikme: not kutusunda geçen süre (ms); süre basış anına göre yazılır (kurgu.js sınırlar).
    if (tur === "kurguIsareti") {
      try {
        const isaret = await kurgu.yaz(String(veri.isaret || ""), veri.not, ws.cihaz.ad, veri.gecikme);
        return { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, isaret };
      } catch (h) { return { tip: "sonuc", id: m.id, ok: false, hata: hataYazisi(ws, h), ms: Date.now() - bas }; }
    }
    // Kayan bant: açık/kapalı bilgisi ortak ayarlarda durur (V.ekranlar.kayan.acik) ve ekran sayfasına oradan gider.
    // Bu komut sadece, açılırken bandı o anki sahnede görünür ve en üstte yapmak (yoksa eklemek) içindir (Z6 Not 29).
    if (tur === "kayanBant") {
      const ek = { eklendi: false };
      clearTimeout(kayanZaman);
      const sure = Math.min(86400, Number(veri.sure) || 0);
      kayanBitis = veri.acik === true && sure >= 5 ? Date.now() + sure * 1000 : 0;
      if (kayanBitis) kayanZamanKur(sure);
      kayanSureBildir();
      // Akan yazı takılmasın diye bant kaynağı OBS'te saniyede 60 kare çizilir (varsayılan 30)
      if (veri.acik === true && obs.bagli) obs.katmanAyarla(obsAd("kayan"), { fps_custom: true, fps: 60 }).catch(() => {}); // dil-tr
      if (veri.acik === true && obs.bagli) {
        const AD = obsAd("kayan");
        try { ek.eklendi = (await obs.katmanOneAl(AD, `http://localhost:${ayar.port}/mevcut/kayan_bant.html?ekran=kayan`, { fps_custom: true, fps: 60 })).eklendi; }
        catch (h) { kayit.uyari("Kayan bant sahneye eklenemedi", h.message); }
        ek.sahne = obs.durum.program;
      }
      return { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ...ek };
    }
    if (tur === "ekranKaynakEkle") {
      try {
        const id = String(veri.ekranId || "");
        // Sayaç ekranı (sayaclar.js): kimlik sadece harf/rakam; sayfa sabit
        const sayacId = typeof veri.sayacId === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(veri.sayacId) ? veri.sayacId : "";
        // Yayın listesi ekranı (listeler.js): kimlik sadece harf/rakam; sayfa sabit
        const listeId = typeof veri.listeId === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(veri.listeId) ? veri.listeId : "";
        // Bilgi bandı ve ilerleme çubuğu ekranları (yayin-ekranlari.js): kimlik sadece harf/rakam; sayfa sabit
        const bantId = typeof veri.bantId === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(veri.bantId) ? veri.bantId : "";
        const cubukId = typeof veri.cubukId === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(veri.cubukId) ? veri.cubukId : "";
        // Uyarı ekranı (uyarilar.js): tek ekran, kimlik sabit
        const uyari = veri.uyariId === "uyarilar";
        const sayfa = id === "bant" ? "sosyal_bant.html" : "mola_ekrani.html";
        const sonuc = await obs.ekranKaynagiEkle({
          ad: String(veri.ad || "ekran").slice(0, 40),
          url: uyari ? `http://localhost:${ayar.port}/mevcut/uyari.html?ekran=uyari&uyari=uyarilar`
            : listeId ? `http://localhost:${ayar.port}/mevcut/liste.html?ekran=liste&liste=${listeId}`
            : bantId ? `http://localhost:${ayar.port}/mevcut/bant.html?ekran=bilgiBandi&bant=${bantId}`
            : cubukId ? `http://localhost:${ayar.port}/mevcut/ilerleme.html?ekran=ilerleme&cubuk=${cubukId}`
            : sayacId ? `http://localhost:${ayar.port}/mevcut/sayac.html?ekran=sayac&sayac=${sayacId}`
            : `http://localhost:${ayar.port}/mevcut/${sayfa}?ekran=${encodeURIComponent(id)}`,
          sahneUuid: String(veri.sahneUuid || ""),
        });
        kayit.bilgi("OBS'e ekran kaynağı eklendi", `${sonuc.kaynakAdi} → ${sonuc.sahneAdi}`);
        // Bilgi bandı kapalı başlar (program açılınca hepsi kapalı) ve kapalıyken sayfası boş: OBS'e eklenince görünmüyordu (Z6 Not 14).
        // Eklenen bant hemen açılır (görünme süresi varsa o kadar); kaynak seçilen sahneye eklendiği için OBS'e ayrıca dokunulmaz.
        if (bantId && P && P.yayinEkranlari) {
          try { sonuc.bantAcildi = P.yayinEkranlari.islem(ws, { id: bantId, islem: "goster" }, { obsaDokunma: true }).acik; }
          catch (h) { kayit.uyari("Bilgi bandı açılamadı", h.message); }
        }
        return { tip: "sonuc", id: m.id, ok: true, ms: Date.now() - bas, ...sonuc };
      } catch (h) {
        kayit.hata("Ekran kaynağı eklenemedi", h.message);
        return { tip: "sonuc", id: m.id, ok: false, hata: hataYazisi(ws, h), ms: Date.now() - bas };
      }
    }
    throw dilHatasi("sunucu.ekranlar.ekranlarBolumundeBilinmeyenKomut", { tur: tur });
  }

  // Otomasyon adımı "Sosyal bandı göster"
  function bantGoster() { ekranlaraGonder({ tip: "ekranKomut", tur: "bantGoster", veri: {} }); }

  return { ekranMesaji, ekranGirdi, cihazGirdi, baglantiKapandi, ayarlarKaydedildi, kayanAyarla, bantGoster, komut };
}
