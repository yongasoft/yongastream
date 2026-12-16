// YouTube parçası (iş kartı PB, 6. parça): Google hesabıyla resmî giriş (kısa kodla, "OAuth 2.0 for TV and Limited-Input Device
// Applications"; istemci türü "TVs and Limited Input devices") ve canlı yayının sohbetini, Süper Sohbet / Süper Çıkartma, yeni üyelik,
// üyelik dönümü ve üyelik hediyesini YouTube Data API'nin sohbet listesinden (liveChatMessages.list) okur; izleyici sayısı videos.list
// (liveStreamingDetails.concurrentViewers). Program YouTube'a YAZMAZ: tek izin "youtube.readonly".
// Çekirdek (sunucu/baglantilar.js) YouTube'u adıyla bilmez; kodla giriş akışı, jetonun şifreli saklanması ve yenilenmesi orada.
// Bu dosya sadece YouTube'a özgü istekleri yapar ve gelen olayı ortak biçime çevirir. Bir hata sadece bu parçayı "hata"ya düşürür.
// Kaynak (okundu 13.12.2026): developers.google.com/identity/protocols/oauth2/limited-input-device (uç noktalar, izinli kapsamlar:
// youtube.readonly listede; yoklama hataları authorization_pending 428, slow_down 403, access_denied 403), youtube/v3/determine_quota_cost
// (liveChatMessages.list 5 birim, liveBroadcasts.list / videos.list / channels.list 1 birim; günde 10.000; Pasifik gece yarısı sıfırlanır),
// youtube/v3/live/docs/liveChatMessages (+ /list), liveBroadcasts/list, docs/videos, docs/errors (quotaExceeded 403, liveChatEnded 403,
// liveChatNotFound 404, liveChatDisabled 403, rateLimitExceeded 403).
// Hesap resmi (PB S5): channels.list'in zaten alınan snippet.thumbnails.default.url'i (88 px; ek istek ve ek izin yok; docs/channels,
// okundu 14.12.2026). Sohbet rozeti: YouTube API rozet resmi vermez (liveChatMessages authorDetails'ta sadece isChatOwner/Moderator/
// Sponsor/Verified): rozet yerine bugünkü rol yazısı kalır. Resim sunucusu belgede yazmıyor; bilinen YouTube resim sunucuları
// (yt3.ggpht.com, yt3.googleusercontent.com) gerçek hesapla denenmedi: başka yerden gelirse resim görünmez, giriş etkilenmez.
//
// KOTA (günde 10.000 birim; istemci kimliğinin Google projesine yazılır: aynı kimliği kullanan bütün kopyalar ORTAK kullanır;
// karar 13.12): boşta hiç istek atılmaz (kart YD E4): yayın araması (2 dakikada
// bir, 1 birim; saatte 30) sadece OBS yayındayken ya da bir cihazda Sohbet açıkken yapılır (yayin-durumu.js). Yayın varken sohbet,
// YouTube'un cevaptaki bekleme süresine (pollingIntervalMillis) uyarak, ama en az ALT_HIZLI (mesaj geliyorken) / ALT_SESSIZ (sessizken)
// aralıkla (5 birim): saatte 360–180 istek = 1800–900 birim; izleyici sayısı dakikada bir (1 birim; saatte 60). Bir yayıncıya günde
// yaklaşık 5,4 (hep hareketli sohbet) – 10,4 (sessiz sohbet) saat. Kota bitince parça "bugünlük kota doldu"ya düşer ve sıfırlanana kadar
// hiç istek atmaz; Twitch ve program etkilenmez. İtme usulü streamList kullanılmadı: gRPC sunucu akışı (yeni npm paketi ister) ve
// belgeye göre her akış ~10 sn'de kapanır, her açılış yine 5 birim (yoklamadan ucuz değil).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DENEME } from "../ortam.js";
import { yayindaMi, sohbetAcikMi } from "../yayin-durumu.js";

// Google Cloud'daki istemcinin kimliği ve sırrı KODDA DEĞİL (karar 13.12): Google Cloud → Clients → istemci → "Download JSON" ile inen
// dosya olduğu gibi bu klasörde KIMLIK_DOSYASI adıyla durur ({"installed"|"web": {client_id, client_secret, …}}). Depoya ve yayın
// kopyasına girmez (.gitignore, izlenmeyen dosya), yedeğe girmez (veri klasöründe değil). Pakete de girmez (karar 16.12:
// Google uygulaması yayına açılana kadar "Yakında"); açmak için dosya package.json build.files'a, araclar/yayin-kopyasi.json'da
// "paketeGirmez"den "yerelPaketDosyalari"na taşınır.
// Açılışta bir kez okunur; yoksa ya da bozuksa bağlantı ekranda "Yakında" görünür ve giriş açılmaz. Sır kayda yazılmaz,
// telefona gitmez; sadece Google'ın kimlik ucuna (jeton isteği) gider.
export const KIMLIK_DOSYASI = path.join(path.dirname(fileURLToPath(import.meta.url)), "youtube-kimlik.json");
export function istemciOku(dosya = KIMLIK_DOSYASI) {
  try {
    const st = fs.statSync(dosya);
    if (!st.isFile() || st.size > 16384) return null;
    const j = JSON.parse(fs.readFileSync(dosya, "utf8"));
    const k = j && typeof j === "object" && (j.installed || j.web);
    if (!k || typeof k !== "object" || typeof k.client_id !== "string" || typeof k.client_secret !== "string") return null;
    if (!/^[A-Za-z0-9._-]{1,200}\.apps\.googleusercontent\.com$/.test(k.client_id) || !/^[\x21-\x7e]{8,200}$/.test(k.client_secret)) return null;
    return { kimlik: k.client_id, sir: k.client_secret };
  } catch { return null; } // yok ya da bozuk: "Yakında"
}

const IZINLER = ["https://www.googleapis.com/auth/youtube.readonly"];
// Kopya ortam: YONGA_KURU=1 ve YONGA_SAHTE_YOUTUBE=http://127.0.0.1:<port> ise bütün istekler sahte YouTube'a gider
// (araclar/sahte-youtube.mjs). Paketli programda bu değişken okunmaz (ortam.js).
const SAHTE = (() => {
  if (!DENEME) return "";
  const a = String(process.env.YONGA_SAHTE_YOUTUBE || "");
  return /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(a) ? a : "";
})();
const RESIM_KOKENLERI = SAHTE ? [SAHTE] : ["https://yt3.ggpht.com", "https://yt3.googleusercontent.com"];
const ADRES = SAHTE ? { kimlik: SAHTE + "/oauth", api: SAHTE + "/youtube/v3" }
  : { kimlik: "https://oauth2.googleapis.com", api: "https://www.googleapis.com/youtube/v3" };
const ISTEMCI = SAHTE ? { kimlik: "sahte-istemci", sir: "sahte-sir" } : istemciOku();
const KIMLIK = ISTEMCI ? ISTEMCI.kimlik : "";
const SIR = ISTEMCI ? ISTEMCI.sir : "";
const SURE = 10000; // her istek için en çok bekleme
const ONAY_ADRESI = SAHTE ? new RegExp("^" + SAHTE.replace(/\./g, "\\.") + "/") : /^https:\/\/www\.google\.com\//;
// Aralıklar (ms). bosta: iki yayın araması arası; bak: "arama gerekli mi" diye bilgisayarın içinde bakma (istek değil). Kopya ortamda deneme kısa sürsün diye kısa.
const ARALIK = SAHTE ? { bosta: 1500, bak: 200, hizli: 300, sessiz: 600, izleyici: 1500, bekle: 1000 }
  : { bosta: 120000, bak: 5000, hizli: 10000, sessiz: 20000, izleyici: 60000, bekle: 60000 };
const EN_COK_BEKLEME = 120000; // YouTube'un istediği bekleme süresi bundan uzunsa bu kadar beklenir
const GECMIS = 150000; // ilk sayfada sadece bu kadar yeni mesajlar (yeniden başlamada eski sohbet yağmuru olmasın; tekrarı islendi süzer)

// İşlenen mesajlar (KU 2; sadece bellek): yeniden bağlanınca ya da aynı yayın yeniden bulununca YouTube geçmişi baştan verir; eski "!komut"
// ve Süper Sohbet bir daha işlenmesin. Parça başlatmalarında ortak: sohbet kimliği → { son: en yeni mesajın zamanı, gorulen: kimlik → zaman }.
// Kimlikler son mesajdan GECMIS öncesine kadar tutulur; ilk sayfada bundan eskisi zaten alınmaz, aradaki yeni mesaj kaybolmaz.
const ISLENEN = new Map(), EN_COK_SOHBET = 4;
function islenenAl(sohbet) {
  const k = ISLENEN.get(sohbet) || { son: 0, gorulen: new Map() };
  ISLENEN.delete(sohbet); ISLENEN.set(sohbet, k); // en yeni sona
  while (ISLENEN.size > EN_COK_SOHBET) ISLENEN.delete(ISLENEN.keys().next().value);
  return k;
}

// Kota bitince sıfırlanana kadar (Pasifik saatiyle gece yarısı) hiç istek atılmaz. Bütün parça başlatmalarında ortak.
let kotaBitis = 0;
function pasifikGeceYarisi(simdi = Date.now()) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hourCycle: "h23",
      hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(simdi).map((x) => [x.type, x.value]));
    const gecen = ((Number(p.hour) * 60 + Number(p.minute)) * 60 + Number(p.second)) * 1000;
    return simdi - gecen + 86400000 + 60000; // yaz saati geçiş gününde bir saat sapabilir; bir dakika pay
  } catch { return simdi + 3600000; }
}
const kotaDoldu = () => { kotaBitis = SAHTE ? Date.now() + 3000 : pasifikGeceYarisi(); };

// ---------------------------------------------------------------- istekler
async function cevapOku(c) {
  let j = null;
  try { j = await c.json(); } catch { j = null; }
  return { durum: c.status, j: j && typeof j === "object" && !Array.isArray(j) ? j : {} };
}
async function form(yol, govde) {
  const c = await fetch(ADRES.kimlik + yol, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(govde), redirect: "error", signal: AbortSignal.timeout(SURE) });
  return cevapOku(c);
}
// Google hata nedeni: { error: { errors: [{ reason }] } } (API) ya da { error: "authorization_pending" } (giriş)
function neden(j) {
  const e = j && j.error;
  if (typeof e === "string") return e;
  const r = e && Array.isArray(e.errors) && e.errors[0] && e.errors[0].reason;
  return typeof r === "string" ? r : "";
}
async function kanal(erisim) {
  const c = await fetch(ADRES.api + "/channels?part=snippet&mine=true", { headers: { Authorization: "Bearer " + erisim }, redirect: "error", signal: AbortSignal.timeout(SURE) });
  return cevapOku(c);
}
const jetonCevabi = (j) => ({ erisim: j.access_token, yenileme: j.refresh_token, sure: j.expires_in });

const giris = {
  // YouTube Developer Policies III.A.1 ve III.A.2: bağlamadan önce kullanıcıya gösterilir
  sartlar: { hizmet: "https://www.youtube.com/t/terms", gizlilik: { ad: "Google", adres: "https://policies.google.com/privacy" } },
  async kodIste() {
    const { durum, j } = await form("/device/code", { client_id: KIMLIK, scope: IZINLER.join(" ") });
    if (durum !== 200) throw new Error("device " + durum);
    if (typeof j.verification_url !== "string" || !ONAY_ADRESI.test(j.verification_url)) throw new Error("verification_url");
    return { kod: j.user_code, adres: j.verification_url, cihazKodu: j.device_code, sure: j.expires_in, aralik: j.interval };
  },
  async kodDene(cihazKodu) {
    const { durum, j } = await form("/token", { client_id: KIMLIK, client_secret: SIR, device_code: cihazKodu,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code" });
    if (durum === 200) return { jeton: jetonCevabi(j) };
    const m = neden(j);
    if (m === "authorization_pending") return { bekle: true };
    if (m === "slow_down") return { yavasla: true };
    if (durum === 429 || durum >= 500) return { bekle: true };
    if (m === "expired_token") return { hata: "suresiDoldu" }; // belgede tabloda yok; OAuth standardındaki karşılığı
    return { hata: "reddedildi" }; // access_denied dahil
  },
  async yenile(yenileme) {
    const { durum, j } = await form("/token", { client_id: KIMLIK, client_secret: SIR, grant_type: "refresh_token", refresh_token: yenileme });
    if (durum === 200) return jetonCevabi(j); // Google yenilemede yeni yenileme jetonu vermeyebilir: çekirdek eskisini korur
    if (durum === 400 || durum === 401) return { gecersiz: true };
    throw new Error("refresh " + durum);
  },
  // Hesap = jetonun YouTube kanalı (channels.list mine=true; 1 birim). Kanalı olmayan hesap bağlanamaz.
  async hesap(erisim) {
    const { durum, j } = await kanal(erisim);
    if (durum === 401) return { gecersiz: true };
    if (durum !== 200) throw new Error("channels " + durum);
    const k = Array.isArray(j.items) && j.items[0];
    if (!k || typeof k.id !== "string" || !k.snippet) return { gecersiz: true };
    const t = k.snippet.thumbnails && k.snippet.thumbnails.default;
    return { ad: k.snippet.title, kimlik: k.id, resim: t && typeof t.url === "string" ? t.url : "" };
  },
  // Çıkış (limited-input-device "Revoking a token", okundu 15.12.2026): iptal ucu iki jetonu da alır; erişim jetonu iptal edilince karşılığı
  // olan yenileme jetonu da iptal olur; iptal, projeye verilen bütün izinleri kaldırır. Önce yenileme jetonu: süresi dolmuş erişim jetonuna
  // güvenilmez. 400 sadece "invalid_token" ise (jeton zaten ölü) kabul edilir; öbür 400'ler doğrulanmamış sayılır. Jeton adreste değil
  // gövdede gider: belgenin curl örneği adreste, web-server sayfasındaki Ruby örneği gövdede gönderir.
  async birak({ erisim, yenileme }) {
    const iptal = async (jeton) => {
      const { durum, j } = await form("/revoke", { token: jeton });
      return durum === 200 ? "kesildi" : durum === 400 && neden(j) === "invalid_token" ? "gecersiz" : "";
    };
    const y = await iptal(yenileme).catch(() => "");
    const e = await iptal(erisim).catch(() => "");
    return !!y || e === "kesildi";
  },
};

// ---------------------------------------------------------------- olaylar
const yazi = (...l) => l.find((x) => typeof x === "string" && x) || "";
// YouTube mesaj kimliği uzun olabilir: çekirdeğin tekrar süzgecine kısa ve sabit biçimli özeti gider
const olayKimligi = (x) => (typeof x === "string" && x && x.length <= 300 ? "yt-" + crypto.createHash("sha256").update(x).digest("hex").slice(0, 32) : undefined);
// amountMicros: milyonda bir birim (sayı ya da yazı olabilir)
function tutar(x) {
  const n = typeof x === "number" ? x : (typeof x === "string" && /^\d{1,16}$/.test(x) ? Number(x) : NaN);
  return Number.isFinite(n) && n >= 0 ? n / 1e6 : undefined;
}
const tamSayi = (x) => { const n = typeof x === "string" && /^\d{1,9}$/.test(x) ? Number(x) : x; return Number.isInteger(n) ? n : undefined; };
function olayaCevir(m) {
  const s = (m && m.snippet) || {}, a = (m && m.authorDetails) || {};
  const roller = [];
  if (a.isChatOwner === true) roller.push("yayinci");
  if (a.isChatModerator === true) roller.push("moderator");
  if (a.isChatSponsor === true) roller.push("abone");
  if (a.isVerified === true) roller.push("dogrulanmis");
  const o = { platform: "youtube", kullanici: yazi(a.displayName), roller, kimlik: olayKimligi(m && m.id) };
  const yorum = (d) => { if (d && typeof d.userComment === "string" && d.userComment) o.metin = d.userComment; };
  switch (s.type) {
    case "textMessageEvent":
      return { tur: "sohbet", ...o, metin: yazi(s.textMessageDetails && s.textMessageDetails.messageText, s.displayMessage) };
    case "superChatEvent": case "superStickerEvent": {
      const d = (s.type === "superChatEvent" ? s.superChatDetails : s.superStickerDetails) || {};
      Object.assign(o, { tur: "bagis", tutar: tutar(d.amountMicros), birim: d.currency });
      if (s.type === "superChatEvent") yorum(d);
      else if (d.superStickerMetadata && typeof d.superStickerMetadata.altText === "string" && d.superStickerMetadata.altText) o.metin = d.superStickerMetadata.altText;
      return o;
    }
    case "newSponsorEvent": return { tur: "abone", ...o };
    case "memberMilestoneChatEvent": { // üyelik dönümü (aboneliğini sohbette duyuran); adet = ay
      const d = s.memberMilestoneChatDetails || {}, ay = tamSayi(d.memberMonth);
      o.tur = "abone"; if (ay > 1) o.adet = ay; yorum(d);
      return o;
    }
    case "membershipGiftingEvent": { // hediye edilenlerin her biri ayrıca giftMembershipReceivedEvent olarak gelir: onlar atlanır (yağmur olmasın)
      const d = s.membershipGiftingDetails || {}, n = tamSayi(d.giftMembershipsCount);
      o.tur = "hediyeAbone"; if (n > 0) o.adet = n;
      return o;
    }
    default: return null;
  }
}

// ---------------------------------------------------------------- parça
export const parca = {
  id: "youtube",
  ad: "YouTube",
  simge: "canli",
  etiket: { yazi: "YouTube", renk: "kokboya" }, // Sohbet satırında platformu ayıran etiket (PB E)
  platformlar: ["youtube"],
  olaylar: ["sohbet", "komut", "abone", "hediyeAbone", "bagis"],
  izleyici: true,
  resimKaynaklari: RESIM_KOKENLERI,
  // Yayın önizlemesi (PB 7; developers.google.com/youtube/player_parameters: youtube.com/embed/VIDEO_ID, autoplay, playsinline). Canlı
  // yayının kimliği video kimliğidir (liveBroadcasts). Kanal kimliğiyle gömme (embed/live_stream?channel=) belgede yok ve denemede
  // açılmadı; video kimliğiyle ev ağı adresinden açıldı (14.12). "mute=1" tabloda yok, denemede sessiz başladı. Oynatıcı Referer ister
  // (Hata 153): önizleme sayfasının Referrer-Policy'si istekler.js'te.
  onizleme: {
    koken: "https://www.youtube.com",
    oynatici: (id) => `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&playsinline=1`,
    izle: (id) => "https://www.youtube.com/watch?v=" + id,
  },
  dis: !SAHTE,
  hazir: !!(KIMLIK && SIR),
  yakinda: true,
  denenmedi: !SAHTE, // gerçek hesapla henüz denenmedi
  giris,
  baslat(ctx) {
    let bitti = false, ara = null, sohbetZ = null, izleyiciZ = null, yayin = null, sonArama = 0; // yayin: { id, sohbet, sayfa, ilk, kapali }
    const baslangic = Date.now();
    const gecerli = () => !bitti && !ctx.durduruldu();
    const temizle = () => { clearTimeout(ara); clearTimeout(sohbetZ); clearTimeout(izleyiciZ); ara = sohbetZ = izleyiciZ = null; };
    function hata(anahtar) {
      if (bitti) return;
      bitti = true; temizle();
      if (!ctx.durduruldu()) ctx.durum("hata", anahtar, { tekrar: true });
    }
    // Döner: { durum, j } | null (yenileme reddedildi: çekirdek "yeniden bağlan"a aldı, parça susar)
    async function api(yol, sorgu, yenilendi = false) {
      const jeton = await ctx.jeton({ yenile: yenilendi });
      if (!jeton) return null;
      const c = await fetch(ADRES.api + yol + "?" + new URLSearchParams(sorgu), { headers: { Authorization: "Bearer " + jeton },
        redirect: "error", signal: AbortSignal.timeout(SURE) });
      const r = await cevapOku(c);
      if (r.durum === 401 && !yenilendi) return api(yol, sorgu, true); // jetonun süresi dolmuş: bir kez yenileyip dene
      return r;
    }
    // Ortak hata yolu: kota → "bugünlük kota doldu"; hız sınırı / geçici → "bekle"; başkası → parça hatası. Döner: true ise iş bitti.
    function sorunVar(r) {
      if (!r) { bitti = true; temizle(); return true; }
      if (r.durum === 200) return false;
      const n = neden(r.j);
      if (r.durum === 403 && n === "quotaExceeded") { kotaDoldu(); hata("sunucu.baglantilar.kotaDoldu"); return true; }
      if (r.durum === 429 || r.durum >= 500 || n === "rateLimitExceeded") return "bekle";
      hata("sunucu.baglantilar.baglanamadi");
      return true;
    }
    function yayinYok() {
      yayin = null; clearTimeout(sohbetZ); clearTimeout(izleyiciZ); sohbetZ = izleyiciZ = null;
      ctx.izleyici(null); ctx.onizleme(null);
      araPlanla();
    }
    // Yayın yokken: arayacak neden yoksa (OBS yayında değil, Sohbet'e bakan yok) istek atılmaz; neden doğunca, son aramadan bosta kadar
    // geçtiyse hemen aranır
    const aransin = () => yayindaMi() || sohbetAcikMi();
    function araPlanla() {
      const kalan = sonArama + ARALIK.bosta - Date.now();
      ara = setTimeout(() => (Date.now() >= sonArama + ARALIK.bosta && aransin() ? yayinAra() : gecerli() && araPlanla()), kalan > 0 ? kalan : ARALIK.bak);
    }
    // Açılışta arama gerekmiyorsa sadece girişin geçerli olduğuna bakılır (jeton; günlük haktan düşmez)
    async function basla() {
      if (aransin()) return yayinAra();
      if (!ctx.hesap()) return hata("sunucu.baglantilar.girisGerekli");
      let j; try { j = await ctx.jeton(); } catch { return hata("sunucu.baglantilar.koptu"); }
      if (!gecerli()) return;
      if (!j) { bitti = true; return temizle(); } // yenileme reddedildi: çekirdek "yeniden bağlan"a aldı
      ctx.durum("bagli"); ctx.izleyici(null); ctx.onizleme(null);
      araPlanla();
    }
    // Seyrek arama: sahibin şu an açık yayını (sadece kendi kanalının yayını alınır)
    async function yayinAra() {
      ara = null;
      if (!gecerli()) return;
      sonArama = Date.now();
      const h = ctx.hesap();
      if (!h) return hata("sunucu.baglantilar.girisGerekli");
      let r;
      try { r = await api("/liveBroadcasts", { part: "snippet", broadcastStatus: "active", broadcastType: "all", maxResults: "5" }); }
      catch { return hata("sunucu.baglantilar.koptu"); }
      if (!gecerli()) return;
      const s = sorunVar(r);
      if (s === true) return;
      if (s === "bekle") return araPlanla();
      if (!Array.isArray(r.j.items)) return hata("sunucu.baglantilar.beklenmedikCevap");
      ctx.durum("bagli");
      const y = r.j.items.find((x) => x && x.snippet && x.snippet.channelId === h.kimlik && typeof x.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(x.id));
      if (!y) return yayinYok();
      const sohbet = y.snippet.liveChatId;
      yayin = { id: y.id, sohbet: typeof sohbet === "string" && /^[A-Za-z0-9_.-]{1,200}$/.test(sohbet) ? sohbet : "", sayfa: "", ilk: true };
      ctx.onizleme(yayin.id);
      if (yayin.sohbet) sohbetOku(); // sohbeti kapalı yayında sadece izleyici sayısı
      izleyiciOku();
    }
    async function sohbetOku() {
      sohbetZ = null;
      const y = yayin;
      if (!gecerli() || !y || !y.sohbet) return;
      const sorgu = { liveChatId: y.sohbet, part: "snippet,authorDetails" };
      if (y.sayfa) sorgu.pageToken = y.sayfa;
      let r;
      try { r = await api("/liveChat/messages", sorgu); } catch { return hata("sunucu.baglantilar.koptu"); }
      if (!gecerli() || yayin !== y) return;
      if (r && (r.durum === 404 || (r.durum === 403 && ["liveChatEnded", "liveChatNotFound"].includes(neden(r.j))))) return yayinYok();
      if (r && r.durum === 403 && neden(r.j) === "liveChatDisabled") { y.sohbet = ""; return; } // yayın sürer, sohbet yok
      const s = sorunVar(r);
      if (s === true) return;
      if (s === "bekle") { sohbetZ = setTimeout(sohbetOku, ARALIK.bekle); return; }
      const j = r.j;
      if (!Array.isArray(j.items)) return hata("sunucu.baglantilar.beklenmedikCevap");
      const k = islenenAl(y.sohbet), sinir = y.ilk ? Math.max(baslangic, k.son) - GECMIS : 0;
      for (const m of j.items.slice(0, 2000)) {
        const z = Date.parse(m && m.snippet && m.snippet.publishedAt);
        if (sinir && !(z >= sinir)) continue;
        const o = olayaCevir(m);
        if (!o) continue;
        if (o.kimlik) {
          if (k.gorulen.has(o.kimlik)) continue;
          k.gorulen.set(o.kimlik, z || Date.now());
        }
        if (z > k.son) k.son = z;
        ctx.olay(o);
      }
      for (const [a, z] of k.gorulen) if (z < k.son - GECMIS) k.gorulen.delete(a);
      y.ilk = false;
      if (typeof j.nextPageToken === "string" && j.nextPageToken.length <= 500) y.sayfa = j.nextPageToken;
      if (j.offlineAt) return yayinYok(); // yayın bitti (alan sadece bitmişse gelir)
      const istenen = Number(j.pollingIntervalMillis);
      const alt = j.items.length ? ARALIK.hizli : ARALIK.sessiz;
      sohbetZ = setTimeout(sohbetOku, Math.min(Math.max(Number.isFinite(istenen) ? istenen : 0, alt), EN_COK_BEKLEME));
    }
    // İzleyici sayısı: yayın varken dakikada bir. Sayı gizliyse ya da alınamazsa "bilinmiyor"; yayın bitmişse arama kipine döner.
    async function izleyiciOku() {
      izleyiciZ = null;
      const y = yayin;
      if (!gecerli() || !y) return;
      let r;
      try { r = await api("/videos", { part: "liveStreamingDetails", id: y.id }); } catch { r = { durum: 0, j: {} }; }
      if (!gecerli() || yayin !== y) return;
      if (r && r.durum === 403 && neden(r.j) === "quotaExceeded") return sorunVar(r);
      if (!r) return sorunVar(r);
      const v = r.durum === 200 && Array.isArray(r.j.items) ? r.j.items.find((x) => x && x.id === y.id) : undefined;
      const d = v && v.liveStreamingDetails;
      if (r.durum === 200 && (!v || (d && d.actualEndTime))) return yayinYok();
      const n = d ? tamSayi(d.concurrentViewers) : undefined;
      ctx.izleyici(n !== undefined && n >= 0 ? n : "bilinmiyor");
      izleyiciZ = setTimeout(izleyiciOku, ARALIK.izleyici);
    }
    if (Date.now() < kotaBitis) { // bugünlük kota bitti: hiç istek atılmaz; çekirdek seyrek yeniden dener, o da istek atmaz
      Promise.resolve().then(() => hata("sunucu.baglantilar.kotaDoldu"));
    } else basla();
    return { durdur() { bitti = true; temizle(); yayin = null; } };
  },
};
