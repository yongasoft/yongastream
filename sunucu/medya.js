// Medya kontrolü parçası (O7): Windows'ta şu an çalan şarkı/video (ad, sanatçı, kapak), hangi uygulamada çaldığı, süre,
// oynat/duraklat, önceki/sonraki ve sarma. Bilgi Windows'un ortak medya oturumlarından gelir (sistem-windows.js); uygulama
// listesi yok, ne çalıyorsa o. Panelde tek bir "Medya" düğmesi (gorev { tur: "medya" }) bu durumu gösterir.
//
// Eşzamanlılık: durum (seçili oturum dahil) bütün cihazlara aynı mesajla gider ("medya"); seçim bilgisayarda tutulur.
// Yoklama sadece gerekince: panelde medya düğmesi varsa ya da bir cihaz son 30 sn'de istediyse ("medyaIste"), saniyede bir.
// Konum her saniye gönderilmez: cihaz çalıyorsa kendisi ileri sayar; gerçek konum tahminden 2 sn'den fazla kayarsa yeniden gider.
// Kayıt: medya adı/sanatçı/albüm program kaydına YAZILMAZ (pencere başlığı kuralının aynısı); sadece genel hatalar yazılır.
// Yetki: komutlar sadece bilgisayardan ya da şifreli bağlantıdan (ws.yerel / ws.sifreli); işlemler islemler.js'teki sabit listeden.
import crypto from "node:crypto";
import { kayit } from "./kayit.js";
import { ortakAl } from "./ayarlar.js";
import { wss, gonder, yayinla, bagliVar } from "./yayin.js";
import { korumali } from "./parca.js";
import { medyaDestekli, medyaOturumlariOku, medyaKapakOku, medyaUygulamaAdiOku, medyaKomutuGonder } from "./sistem.js";
import { medyaIslemDogrula } from "./islemler.js";

import { dilHatasi } from "./dil.js";
const TIPLER = ["medyaIste"];
const YOKLAMA_MS = 1000, ISTEK_SURESI_MS = 30000, KAYMA_SN = 2, EN_COK_SANIYE = 8, KAPAK_SAKLA = 8;

export function medyaKur() {
  let oturumlar = [];   // telefona giden biçim (aşağıda oturumYap)
  let secili = "";      // kullanıcının seçtiği oturum kimliği ("": Windows'un şu anki oturumu)
  let sonGiden = null;  // { imza, konumlar: { id: konum }, zaman }
  let sonIstek = 0, yoklaniyor = false, hataYazildi = false;
  const kapaklar = new Map(), kapakIstenen = new Set();

  function panelleMedyaVar() {
    const v = (ortakAl() || {}).V || {};
    return (Array.isArray(v.sayfalar) ? v.sayfalar : []).some((p) => p && Array.isArray(p.dugmeler) && p.dugmeler.some((d) => d && d.gorev && d.gorev.tur === "medya"));
  }
  function gerekli() { return medyaDestekli() && bagliVar() && (Date.now() - sonIstek < ISTEK_SURESI_MS || panelleMedyaVar()); }

  const kapakAnahtari = (s) => crypto.createHash("sha1").update([s.kimlik, s.baslik, s.sanatci, s.album].join("\u0001")).digest("hex").slice(0, 16);
  // Telefona giden oturum: kimlik, uygulama adı, ad/sanatçı/albüm, durum, konum (bu an, saniye), toplam, yetenekler, kapak anahtarı
  function oturumYap(s) {
    const simdi = Date.now(), calar = s.durum === "caliyor";
    let konum = s.konum + (calar ? Math.max(0, simdi - s.olcum) / 1000 : 0);
    if (s.toplam > 0) konum = Math.min(konum, s.toplam);
    return { id: s.kimlik, uygulama: medyaUygulamaAdiOku(s.kimlik), simdiki: !!s.simdiki, baslik: String(s.baslik || "").slice(0, 200),
      sanatci: String(s.sanatci || "").slice(0, 200), album: String(s.album || "").slice(0, 200), durum: s.durum,
      konum: Math.round(konum * 10) / 10, toplam: Math.round(s.toplam * 10) / 10, yetenek: s.yetenek, kapak: s.kapakVar ? kapakAnahtari(s) : "" };
  }
  function mesaj() {
    return { tip: "medya", destek: medyaDestekli(), secili: oturumlar.some((o) => o.id === secili) ? secili : "", oturumlar };
  }
  function imzaAl() { return JSON.stringify([secili, oturumlar.map((o) => ({ ...o, konum: 0 }))]); }
  function kaydiMi() {
    if (!sonGiden) return true;
    const gecen = (Date.now() - sonGiden.zaman) / 1000;
    return oturumlar.some((o) => {
      const once = sonGiden.konumlar[o.id];
      if (once === undefined) return true;
      const tahmin = once + (o.durum === "caliyor" ? gecen : 0);
      return Math.abs(tahmin - o.konum) > KAYMA_SN && !(o.toplam > 0 && o.konum >= o.toplam && tahmin >= o.toplam);
    });
  }
  function yayinlaGerekirse(zorla) {
    const imza = imzaAl();
    if (!zorla && sonGiden && sonGiden.imza === imza && !kaydiMi()) return;
    sonGiden = { imza, zaman: Date.now(), konumlar: Object.fromEntries(oturumlar.map((o) => [o.id, o.konum])) };
    yayinla(mesaj());
  }
  // Kapak resimleri ayrı mesajla ve sadece değişince gider (aynı şarkıda tekrar gönderilmez)
  async function kapaklariAl(ham) {
    for (const s of ham) {
      if (!s.kapakVar) continue;
      const a = kapakAnahtari(s);
      if (kapaklar.has(a) || kapakIstenen.has(a)) continue;
      kapakIstenen.add(a);
      try {
        const resim = await medyaKapakOku(s.kimlik);
        if (kapaklar.size >= KAPAK_SAKLA) kapaklar.delete(kapaklar.keys().next().value);
        kapaklar.set(a, resim);
        if (resim) yayinla({ tip: "medyaKapak", anahtar: a, resim });
      } finally { kapakIstenen.delete(a); }
    }
  }

  async function yokla(zorla) {
    if (yoklaniyor) return;
    if (!zorla && !gerekli()) return;
    yoklaniyor = true;
    try {
      let ham = [];
      try { ham = await medyaOturumlariOku(); hataYazildi = false; }
      catch (h) { if (!hataYazildi) { hataYazildi = true; kayit.uyari("[medya] Windows medya bilgisi okunamadı", h.message); } }
      oturumlar = ham.map(oturumYap);
      if (secili && !oturumlar.some((o) => o.id === secili)) secili = "";
      yayinlaGerekirse(false);
      kapaklariAl(ham).catch(() => { /* kapak isteğe bağlı */ });
    } finally { yoklaniyor = false; }
  }

  // Panel düğmesi: komut "medya", veri { islem, id?, saniye? }. islem "sec": oturum seçimi (bütün cihazlarda aynı).
  const siklik = new WeakMap();
  async function komut(ws, v) {
    if (!(ws.yerel || ws.sifreli)) {
      kayit.uyari("Şifresiz bağlantıdan gelen medya komutu reddedildi", `${ws.cihaz.ad} (${ws.adres})`);
      throw dilHatasi("sunucu.medya.medyaSadeceSifreliBaglantidan");
    }
    const simdi = Date.now(), s = siklik.get(ws) || { bas: simdi, n: 0 };
    if (simdi - s.bas >= 1000) { s.bas = simdi; s.n = 0; }
    siklik.set(ws, s);
    if (++s.n > EN_COK_SANIYE) throw dilHatasi("sunucu.medya.cokHizliBasildiBiraz");
    if (!medyaDestekli()) throw dilHatasi("sunucu.medya.medyaKontroluBuBilgisayarda");
    sonIstek = simdi;
    const id = typeof v.id === "string" ? v.id : "";
    if (v.islem === "sec") {
      if (id && !oturumlar.some((o) => o.id === id)) throw dilHatasi("sunucu.medya.buMedyaArtikCalmiyor");
      secili = id;
      yayinlaGerekirse(true);
      return { secili };
    }
    const o = oturumlar.find((x) => x.id === (id || secili)) || oturumlar.find((x) => x.simdiki) || oturumlar[0];
    if (!o) throw dilHatasi("sunucu.medya.suAnCalanBir");
    let { islem, saniye } = medyaIslemDogrula(v.islem, v.saniye, o.toplam);
    // Oynat/duraklat tek düğme: uygulama ikisini birden desteklemiyorsa duruma göre oynat ya da duraklat
    if (islem === "oynatDuraklat" && !o.yetenek.oynatDuraklat) islem = o.durum === "caliyor" ? "duraklat" : "oynat";
    const yetenek = islem === "konum" ? "sarma" : islem;
    if (!o.yetenek[yetenek]) throw new Error(o.uygulama + " bu işi desteklemiyor");
    const kabul = await medyaKomutuGonder(o.id, islem, saniye);
    if (!kabul) throw new Error(o.uygulama + " bu işi kabul etmedi");
    setTimeout(korumali("medya", () => yokla(true)), 250);
    return { kabul: true };
  }

  function mesajIsle(ws, m) {
    if (m.tip === "medyaIste") {
      const ilk = Date.now() - sonIstek >= ISTEK_SURESI_MS;
      sonIstek = Date.now();
      if (ilk) yokla(true).catch(() => {});
      else gonder(ws, mesaj());
    }
  }
  // Yeni bağlanan cihaz: son durum ve şu anki oturumların kapakları
  function cihazGirdi(ws) {
    gonder(ws, mesaj());
    for (const o of oturumlar) if (o.kapak && kapaklar.get(o.kapak)) gonder(ws, { tip: "medyaKapak", anahtar: o.kapak, resim: kapaklar.get(o.kapak) });
  }

  setInterval(korumali("medya", () => yokla(false)), YOKLAMA_MS);
  return { TIPLER, mesaj: mesajIsle, komut, cihazGirdi };
}
