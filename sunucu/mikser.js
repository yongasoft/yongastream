// Ses mikseri parçası (MAKRO-PLAN.md 3.2g): OBS'teki ses kaynaklarını kendisi bulur, sınıflandırır, yayındaki sahneye göre işaretler.
//
// Kullanıcı hiçbir şey tanımlamaz. Kaynak listesi, ses seviyesi (dB) ve sessiz durumu zaten obs.js'in durumunda (durum.sesler,
// durum.sesAyar, durum.sesKimlik) ve "durum" mesajıyla bütün cihazlara gidiyor; bu parça sadece şunları ekler:
//   - Sınıf: kaynağın OBS türünden (Mikrofon, Bilgisayar sesi, Uygulama sesi, Medya, Kamera sesi, Tarayıcı kaynağı, Diğer).
//     Uygulama sesinde hedef programın dosya adından grup (Oyun / Tarayıcı / Müzik / Sesli sohbet / Uygulama). OBS bu ayarda pencere
//     başlığını da tutar ("Başlık:Sınıf:program.exe"): başlık okunur okunmaz atılır; cihazlara sadece grup gider, program adı bile gitmez.
//   - Sahne: yayındaki sahnede (iç içe sahneler ve gruplar dahil, sadece görünür öğeler) mi; hiçbir sahnede olmayan ses kaynağı "genel"dir
//     (Masaüstü sesi, Mikrofon/Yardımcı gibi OBS'in kendi genel sesleri). Stüdyo modunda durum.program zaten yayındaki sahnedir.
//   - İşaret: "her" (her sahnede göster) / "hic" (hiç gösterme). Kaynağın OBS kimliğiyle (ad değişse de kalır) veri/mikser.json'da.
//     Sadece bilgisayarın kendisi (ws.yerel) yazar.
//   - Canlı seviye: OBS'in kendi seviye olayı (InputVolumeMeters). Abonelik sadece mikser en az bir cihazda açıkken (ya da konuşma uyarısı
//     çalışırken) açılır, kimse bakmıyorsa kapanır. Saniyede en çok SEVIYE_HZ kez, sadece mikseri açık cihazlara gider.
//   - Ses değiştirme / sessize alma tetiklemedir: sadece ws.yerel ya da ws.sifreli; kaynak sunucunun bildiği listede olmalı, değer sınırlı.
//   - Mikrofon kapalıyken konuşma uyarısı (varsayılan kapalı, sadece bilgisayardan açılır): sadece yayın ya da kayıt açıkken, sadece OBS'in
//     zaten ölçtüğü seviyeye bakar. Ses kaydedilmez, saklanmaz, hiçbir yere gitmez; cihazlara sadece "uyarı" mesajı gider.
import fs from "node:fs";
import path from "node:path";
import { tanimYazabilir } from "./roller.js";
import { kayit } from "./kayit.js";
import { VERI } from "./ayarlar.js";
import { gonder, yayinla } from "./yayin.js";
import { korumali } from "./parca.js";
import { oyunMu } from "./oyunlar.js";
import { veriDosyasi } from "./veri-dosyasi.js";

import { dilHatasi } from "./dil.js";
const DOSYA = path.join(VERI, "mikser.json");
const TIPLER = ["mikserIste", "mikserAc", "mikserKapat", "mikserSes", "mikserSessiz", "mikserIsaret", "mikserUyariAyar"];
const SEVIYE_HZ = 12;            // cihazlara saniyede en çok kaç seviye mesajı
const EN_COK_SANIYE_KOMUT = 40;  // bağlantı başına saniyede en çok ses/sessiz komutu (kaydırıcı sürüklenirken sık gelir)
const EN_COK_ISARET = 500;
// Konuşma uyarısı: kapalı mikrofonda seviye şu eşiği SURE_MS içinde en az ORAN kadar aşarsa; aynı uyarı BEKLE_MS'de bir
const KONUSMA_DB = -40, KONUSMA_SURE_MS = 1500, KONUSMA_ORAN = 0.5, KONUSMA_BEKLE_MS = 30000;

// OBS kaynak türü → sınıf
const SINIF = [
  [/^(wasapi|pulse|coreaudio|alsa|jack|sndio)_input_capture$/, "mikrofon"],
  [/^(wasapi|pulse|coreaudio)_output_capture$/, "bilgisayar"],
  [/^(wasapi_process_output_capture|sck_audio_capture|pipewire.*application.*)$/, "uygulama"],
  [/^game_capture$/, "uygulama"],
  [/^(ffmpeg_source|vlc_source)$/, "medya"],
  [/^(dshow_input|av_capture_input|av_capture_input_v2|v4l2_input|macos_avcapture.*)$/, "kamera"],
  [/^browser_source$/, "tarayici"],
];
// Uygulama sesi → grup (program dosya adından; liste örnektir, bilinmeyen program "uygulama" grubuna düşer)
const GRUP = [
  [/^(chrome|msedge|firefox|opera|opera_gx|brave|vivaldi|browser|yandex|arc|waterfox|librewolf|chromium|iexplore)\.exe$/i, "tarayici"],
  [/^(spotify|itunes|applemusic|music\.ui|foobar2000|winamp|aimp|deezer|tidal|musicbee|vlc|wmplayer|youtube music.*|amazon music)\.exe$/i, "muzik"],
  [/^(discord|discordptb|discordcanary|teamspeak|ts3client_win(32|64)|ts5client|mumble|skype|zoom|ms-teams|teams|slack|whatsapp|telegram|guilded)\.exe$/i, "sohbet"],
];

function sinifBul(tur) {
  for (const [d, s] of SINIF) if (d.test(String(tur || ""))) return s;
  return "diger";
}
// "Başlık:Sınıf:program.exe" → sadece "program.exe" (başlık hiçbir yere yazılmaz)
function programAdi(pencere) {
  const p = String(pencere || "").split(":");
  return p.length >= 3 ? p[p.length - 1].trim().toLowerCase() : "";
}
function grupBul(exe, tur) {
  if (tur === "game_capture") return "oyun";
  if (!exe) return "uygulama";
  if (oyunMu(exe)) return "oyun";
  for (const [d, g] of GRUP) if (d.test(exe)) return g;
  return "uygulama";
}
// OBS seviye çarpanı (0..1) → dB, -60'ın altı "sessiz"
function dbYap(x) { return x > 0 ? Math.max(-60, Math.min(0, Math.round(20 * Math.log10(x)))) : -60; }

export function mikserKur({ obs }) {
  // ---- Kalıcı ayar: işaretler ve konuşma uyarısı ----
  let ayar = { isaretler: {}, konusmaUyari: false };
  // Okuma/yazma veri-dosyasi.js'te (bozuksa mikser.bozuk.json kopyası + mikser.eski.json yedeğinden okuma)
  const dosya = veriDosyasi({ dosya: DOSYA, eski: DOSYA.replace(/\.json$/, ".eski.json"), etiket: "mikser",
    geriYazi: "Mikser ayarı yedekten geri yüklendi", bosYazi: "mikser varsayılanla başlıyor", girinti: 2,
    oku: (f) => { const d = JSON.parse(fs.readFileSync(f, "utf8")); if (!d || typeof d !== "object" || Array.isArray(d)) throw dilHatasi("sunucu.mikser.dosyaninIciBeklenenBicimde"); return d; } });
  if (dosya.veri) {
    for (const [k, v] of Object.entries(dosya.veri.isaretler || {})) if (/^[0-9a-f-]{8,64}$/i.test(k) && (v === "her" || v === "hic")) ayar.isaretler[k] = v;
    ayar.konusmaUyari = dosya.veri.konusmaUyari === true;
  }
  function ayarYaz() { dosya.yaz({ bicim: 1, ...ayar }); }

  // ---- Sınıflandırma (uygulama sesinin programı OBS ayarından bir kez okunur, kimliğe göre saklanır) ----
  const programlar = new Map(); // inputUuid -> "program.exe" (sadece sunucuda, sadece grup bulmak için)
  async function programOku(uuid) {
    try {
      const { inputSettings } = await obs.obs.call("GetInputSettings", { inputUuid: uuid });
      programlar.set(uuid, programAdi(inputSettings && inputSettings.window));
    } catch { programlar.set(uuid, ""); }
  }
  obs.obs.on("InputSettingsChanged", korumali("mikser", (e) => {
    if (e && e.inputUuid && programlar.has(e.inputUuid)) { programlar.delete(e.inputUuid); hesaplaBirlestir(); }
  }));

  // ---- Sahne üyeliği ----
  const grupIcerik = new Map(); // grup kaynak uuid -> [{ kaynakUuid, tur, acik }]
  let grupAnahtar = "";
  async function gruplariOku(d) {
    const gruplar = new Set();
    for (const l of Object.values(d.sahneIcerik || {})) for (const i of l) if (i.tur === "grup" && i.kaynakUuid) gruplar.add(i.kaynakUuid);
    const anahtar = [...gruplar].sort().join(",") + "|" + JSON.stringify(d.sahneIcerik || {});
    if (anahtar === grupAnahtar) return;
    grupAnahtar = anahtar;
    grupIcerik.clear();
    await Promise.all([...gruplar].map(async (u) => {
      try {
        const { sceneItems } = await obs.obs.call("GetGroupSceneItemList", { sceneUuid: u });
        grupIcerik.set(u, sceneItems.map((i) => ({ kaynakUuid: i.sourceUuid, tur: i.inputKind || (i.isGroup ? "grup" : i.sourceType), acik: i.sceneItemEnabled })));
      } catch { /* grup o arada silinmiş */ }
    }));
  }
  // Bir sahnenin (iç içe sahneler ve gruplar dahil) görünür öğelerindeki kaynak kimlikleri
  function sahneKaynaklari(d, sahneUuid, sadeceAcik, sonuc = new Set(), gezilen = new Set()) {
    if (!sahneUuid || gezilen.has(sahneUuid)) return sonuc;
    gezilen.add(sahneUuid);
    const ogeler = d.sahneIcerik[sahneUuid] || grupIcerik.get(sahneUuid) || [];
    for (const i of ogeler) {
      if (sadeceAcik && !i.acik) continue;
      if (!i.kaynakUuid) continue;
      sonuc.add(i.kaynakUuid);
      if (i.tur === "grup" || i.tur === "OBS_SOURCE_TYPE_SCENE") sahneKaynaklari(d, i.kaynakUuid, sadeceAcik, sonuc, gezilen);
    }
    return sonuc;
  }

  // ---- Kanal listesi (cihazlara giden) ----
  let kanallar = [], sonGonderilen = "";
  async function hesapla() {
    if (!obs.bagli) { kanallar = []; return yayinlaDegistiyse(); }
    const d = obs.durum;
    await gruplariOku(d);
    const kimlik = d.sesKimlik || {};
    const yeniUuidler = Object.entries(kimlik).filter(([ad, u]) => sinifBul((d.sesAyar[ad] || {}).tur) === "uygulama" && (d.sesAyar[ad] || {}).tur !== "game_capture" && !programlar.has(u));
    await Promise.all(yeniUuidler.map(([, u]) => programOku(u)));
    const herhangi = new Set();
    for (const u of Object.values(d.sahneKimlik || {})) sahneKaynaklari(d, u, false, herhangi);
    const yayinda = sahneKaynaklari(d, (d.sahneKimlik || {})[d.program], true);
    const liste = Object.entries(kimlik).map(([ad, uuid]) => {
      const tur = (d.sesAyar[ad] || {}).tur || "";
      const sinif = sinifBul(tur);
      return { ad, uuid, sinif, grup: sinif === "uygulama" ? grupBul(programlar.get(uuid), tur) : null,
        genel: !herhangi.has(uuid), sahnede: yayinda.has(uuid), isaret: ayar.isaretler[uuid] || null };
    });
    // Sıra: sınıfa göre (mikrofon önce), sonra ada göre
    const SIRA = ["mikrofon", "bilgisayar", "uygulama", "medya", "kamera", "tarayici", "diger"];
    liste.sort((a, b) => SIRA.indexOf(a.sinif) - SIRA.indexOf(b.sinif) || a.ad.localeCompare(b.ad, "tr"));
    kanallar = liste;
    // Silinmiş kaynakların işaretleri temizlenir (dosya büyümesin)
    const var_ = new Set(Object.values(kimlik));
    const eski = Object.keys(ayar.isaretler).filter((u) => !var_.has(u));
    if (eski.length && Object.keys(kimlik).length) { for (const u of eski) delete ayar.isaretler[u]; try { ayarYaz(); } catch { /* sonra yeniden denenir */ } }
    for (const u of [...programlar.keys()]) if (!var_.has(u)) programlar.delete(u);
    yayinlaDegistiyse();
  }
  function mesaj() { return { tip: "mikser", kanallar, bagli: obs.bagli, konusmaUyari: ayar.konusmaUyari }; }
  function yayinlaDegistiyse() {
    const m = mesaj(), s = JSON.stringify(m);
    if (s === sonGonderilen) return;
    sonGonderilen = s;
    yayinla(m);
  }
  let hesapZ = null;
  function hesaplaBirlestir() {
    clearTimeout(hesapZ);
    hesapZ = setTimeout(korumali("mikser", () => hesapla()), 150);
  }
  obs.on("durum", korumali("mikser", () => { hesaplaBirlestir(); abonelikGuncelle(); }));
  obs.on("baglanti", korumali("mikser", (b) => {
    if (b !== "bagli") { grupAnahtar = ""; programlar.clear(); }
    hesaplaBirlestir(); abonelikGuncelle();
  }));

  // ---- Mikseri açık cihazlar ve seviye aboneliği ----
  const izleyenler = new Set();
  function izleyenSil(ws) { if (izleyenler.delete(ws)) abonelikGuncelle(); }
  function uyariCalisir() { const d = obs.durum; return ayar.konusmaUyari && obs.bagli && (d.yayin || d.kayit); }
  function abonelikGuncelle() {
    for (const ws of [...izleyenler]) if (ws.readyState !== ws.OPEN) izleyenler.delete(ws);
    obs.seviyeAboneligi(obs.bagli && (izleyenler.size > 0 || uyariCalisir()));
  }

  // Seviye: OBS'ten saniyede ~20 kez gelir; son hali tutulur, cihazlara SEVIYE_HZ ile gider
  let sonSeviye = null, seviyeZ = null, sonGonderim = 0;
  obs.on("seviye", korumali("mikser", (girisler) => {
    const s = {};
    for (const g of girisler) {
      if (!g || !g.inputUuid || !Array.isArray(g.inputLevelsMul)) continue;
      let tepe = 0, ort = 0;
      for (const k of g.inputLevelsMul) { if (Array.isArray(k)) { ort = Math.max(ort, +k[0] || 0); tepe = Math.max(tepe, +k[1] || 0); } }
      s[g.inputUuid] = [dbYap(tepe), dbYap(ort)];
    }
    konusmaKontrol(s);
    if (!izleyenler.size) return;
    sonSeviye = s;
    if (seviyeZ) return;
    const bekle = Math.max(0, 1000 / SEVIYE_HZ - (Date.now() - sonGonderim));
    seviyeZ = setTimeout(korumali("mikser", () => {
      seviyeZ = null; sonGonderim = Date.now();
      const m = { tip: "mikserSeviye", s: sonSeviye };
      for (const ws of izleyenler) gonder(ws, m);
    }), bekle);
  }));

  // ---- Mikrofon kapalıyken konuşma uyarısı ----
  const konusma = new Map(); // uuid -> [{ t, ustu }]
  let sonUyari = 0;
  function konusmaKontrol(s) {
    if (!uyariCalisir()) { konusma.clear(); return; }
    const d = obs.durum, simdi = Date.now();
    for (const k of kanallar) {
      if (k.sinif !== "mikrofon" || d.sesler[k.ad] !== true || !s[k.uuid]) { konusma.delete(k.uuid); continue; }
      const l = (konusma.get(k.uuid) || []).filter((x) => simdi - x.t <= KONUSMA_SURE_MS);
      l.push({ t: simdi, ustu: s[k.uuid][0] > KONUSMA_DB });
      konusma.set(k.uuid, l);
      const kapsam = simdi - l[0].t;
      if (kapsam >= KONUSMA_SURE_MS * 0.8 && l.filter((x) => x.ustu).length / l.length >= KONUSMA_ORAN && simdi - sonUyari > KONUSMA_BEKLE_MS) {
        sonUyari = simdi; konusma.clear();
        yayinla({ tip: "mikserUyari", ad: k.ad });
        return;
      }
    }
  }

  // ---- Telefondan / bilgisayardan gelen mesajlar ----
  const sinir = new WeakMap(); // ws -> { t, n }
  function cokSik(ws) {
    const simdi = Date.now(), x = sinir.get(ws) || { t: simdi, n: 0 };
    if (simdi - x.t >= 1000) { x.t = simdi; x.n = 0; }
    x.n++; sinir.set(ws, x);
    return x.n > EN_COK_SANIYE_KOMUT;
  }
  function reddet(ws, neden, sebep) {
    kayit.uyari("[mikser] İstek reddedildi: " + neden, ws.cihaz && ws.cihaz.ad);
    gonder(ws, { tip: "mikserRed", sebep });
  }
  function adBul(uuid) {
    for (const [ad, u] of Object.entries(obs.durum.sesKimlik || {})) if (u === uuid) return ad;
    return null;
  }

  async function mesajIsle(ws, m) {
    switch (m.tip) {
      case "mikserIste": return gonder(ws, mesaj());
      case "mikserAc":
        if (!izleyenler.has(ws)) { izleyenler.add(ws); ws.once("close", () => izleyenSil(ws)); }
        abonelikGuncelle();
        return gonder(ws, mesaj());
      case "mikserKapat": return izleyenSil(ws);
      case "mikserSes": case "mikserSessiz": {
        // Tetikleme: sadece bilgisayarın kendisi ya da şifreli bağlantı
        if (!(ws.yerel || ws.sifreli)) return reddet(ws, "şifresiz bağlantı", "Sesi değiştirmek için uygulamayı güvenli bağlantıyla aç (Rehber → Mikser).");
        if (cokSik(ws)) return;
        const uuid = String(m.uuid || "");
        if (!obs.bagli || !adBul(uuid)) return gonder(ws, { tip: "mikserRed", sebep: "Bu ses kaynağı OBS'te bulunamadı." });
        if (m.tip === "mikserSes") {
          const db = Number(m.db);
          if (!Number.isFinite(db)) return;
          await obs.obs.call("SetInputVolume", { inputUuid: uuid, inputVolumeDb: Math.max(-100, Math.min(0, Math.round(db * 10) / 10)) });
        } else {
          if (typeof m.sessiz !== "boolean") return;
          await obs.obs.call("SetInputMute", { inputUuid: uuid, inputMuted: m.sessiz });
        }
        return;
      }
      case "mikserIsaret": {
        // Tanım: sadece bilgisayarın kendisi
        if (!tanimYazabilir(ws)) return reddet(ws, "işaret yetkisiz cihazdan", "Bu ayarı bilgisayar ya da Sahip cihaz değiştirir.");
        const uuid = String(m.uuid || "");
        if (!adBul(uuid)) return;
        if (m.isaret === "her" || m.isaret === "hic") {
          if (!(uuid in ayar.isaretler) && Object.keys(ayar.isaretler).length >= EN_COK_ISARET) return;
          ayar.isaretler[uuid] = m.isaret;
        } else delete ayar.isaretler[uuid];
        try { ayarYaz(); } catch (h) { kayit.hata("[mikser] mikser.json yazılamadı", h.message); return gonder(ws, { tip: "mikserRed", sebep: "Kaydedilemedi: " + h.message }); }
        return hesapla();
      }
      case "mikserUyariAyar": {
        if (!tanimYazabilir(ws)) return reddet(ws, "uyarı ayarı yetkisiz cihazdan", "Bu ayarı bilgisayar ya da Sahip cihaz değiştirir.");
        ayar.konusmaUyari = m.acik === true;
        try { ayarYaz(); } catch (h) { kayit.hata("[mikser] mikser.json yazılamadı", h.message); }
        kayit.bilgi("Mikrofon kapalıyken konuşma uyarısı " + (ayar.konusmaUyari ? "açıldı" : "kapatıldı"));
        abonelikGuncelle();
        return yayinlaDegistiyse();
      }
    }
  }
  function mesajAl(ws, m) {
    return mesajIsle(ws, m).catch((h) => {
      kayit.hata("[mikser] İstek yapılamadı: " + m.tip, h && h.message);
      gonder(ws, { tip: "mikserRed", sebep: "OBS bu işlemi yapamadı: " + ((h && h.message) || "bilinmeyen hata") });
    });
  }

  // Bağlantıyı kapanmadan bırakan ama artık açık olmayan izleyiciler (telefon uykuya geçti) arada temizlenir
  setInterval(korumali("mikser", abonelikGuncelle), 10000);
  hesaplaBirlestir();

  return { TIPLER, mesaj: mesajAl };
}
