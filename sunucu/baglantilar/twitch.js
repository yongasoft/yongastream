// Twitch parçası (iş kartı PB, 1. parça): hesapla resmî giriş (kısa kodla, "Device Code Flow", herkese açık istemci: gizli anahtar
// yok) ve sohbeti, baskını, kanal puanı ödülünü Twitch'in resmî olay yolundan (EventSub WebSocket) okur. Program sohbete YAZMAZ:
// istenen izinler sadece okuma (IZINLER; baskın izin istemez).
// Çekirdek (sunucu/baglantilar.js) Twitch'i adıyla bilmez; kodla giriş akışı, jetonun şifreli saklanması ve yenilenmesi orada.
// Bu dosya sadece Twitch'e özgü istekleri yapar ve gelen olayı ortak biçime çevirir. Bir hata sadece bu parçayı "hata"ya düşürür.
// Kaynak: dev.twitch.tv/docs (authentication/getting-tokens-oauth, refresh-tokens, validate-tokens, revoke-tokens;
// eventsub/handling-websocket-events, eventsub/reference/chat|channel|channel-points; api/reference/eventsub). Okundu: 13.12.2026.
// İzleyici sayısı (PB 3. parça): "Get Streams" (GET /helix/streams?user_id=…; kullanıcı jetonu yeter, izin istemez; yayın kapalıysa
// listede yoktur). Hız sınırı istemci + kullanıcı başına dakikalık kova (api/guide "Twitch Rate Limits"); burada dakikada bir istek.
// Takip, abone, hediye abone, bit (PB 4a): channel.follow v2 (moderator:read:followers; yayıncı kendi kimliğini moderatör olarak verir),
// channel.subscribe / channel.subscription.gift / channel.subscription.message (channel:read:subscriptions), channel.cheer (bits:read).
// Hepsi okuma izni. Kaynak: eventsub/reference/channel, authentication/scopes, api/reference "Create EventSub Subscription" (eksik izin:
// 403), validate-tokens (cevapta "scopes"). Okundu: 13.12.2026. Eski girişte (bu izinler yokken) sohbet çalışır, ekranda "yeniden bağlan".
// Rozetler ve hesap resmi (PB S4/S5): "Get Global Chat Badges" (GET /helix/chat/badges/global) ve "Get Channel Chat Badges"
// (GET /helix/chat/badges?broadcaster_id=…): kullanıcı jetonu yeter, izin istemez; cevap set_id + versions[{ id, image_url_1x/2x/4x
// (18/36/72 px), title }]. Sohbet olayındaki badges[{ set_id, id, info }] bununla eşlenir. Hesap resmi "Get Users" (GET /helix/users?id=…)
// profile_image_url: izin istemez. Resimler static-cdn.jtvnw.net'ten (belgedeki örnekler); sunucu indirir (resim-yolu.js).
// Kaynak: dev.twitch.tv/docs/api/reference/chat, …/users, eventsub/reference/chat. Okundu: 14.12.2026. Yeni izin istenmez.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { DENEME } from "../ortam.js";

// Twitch uygulama kaydından gelen istemci kimliği (dev.twitch.tv/console → uygulama → "Client ID") KODDA DEĞİL (karar 16.12; düzen
// youtube.js ile aynı): bu klasörde KIMLIK_DOSYASI adıyla durur ({"client_id": "…"}). Depoya ve yayın kopyasına girmez, pakete girer.
// Açılışta bir kez okunur; yoksa ya da bozuksa bağlantı ekranda "henüz hazır değil" görünür ve giriş açılmaz.
export const KIMLIK_DOSYASI = path.join(path.dirname(fileURLToPath(import.meta.url)), "twitch-kimlik.json");
export function istemciOku(dosya = KIMLIK_DOSYASI) {
  try {
    const st = fs.statSync(dosya);
    if (!st.isFile() || st.size > 16384) return "";
    const j = JSON.parse(fs.readFileSync(dosya, "utf8"));
    return j && typeof j.client_id === "string" && /^[a-z0-9]{20,60}$/.test(j.client_id) ? j.client_id : "";
  } catch { return ""; } // yok ya da bozuk: "henüz hazır değil"
}

const IZINLER = ["user:read:chat", "channel:read:redemptions", "moderator:read:followers", "channel:read:subscriptions", "bits:read"];
// Kopya ortam: YONGA_KURU=1 ve YONGA_SAHTE_TWITCH=http://127.0.0.1:<port> ise bütün istekler sahte Twitch'e gider
// (araclar/sahte-twitch.mjs). Paketli programda bu değişken okunmaz (ortam.js).
const SAHTE = (() => {
  if (!DENEME) return "";
  const a = String(process.env.YONGA_SAHTE_TWITCH || "");
  return /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(a) ? a : "";
})();
const ADRES = SAHTE
  ? { kimlik: SAHTE + "/oauth2", api: SAHTE + "/helix", ws: SAHTE.replace(/^http/, "ws") + "/ws", wsKok: SAHTE.replace(/^http/, "ws") + "/" }
  : { kimlik: "https://id.twitch.tv/oauth2", api: "https://api.twitch.tv/helix", ws: "wss://eventsub.wss.twitch.tv/ws", wsKok: "wss://eventsub.wss.twitch.tv/" };
const KIMLIK = SAHTE ? "sahte-istemci" : istemciOku();
const SURE = 10000; // her istek için en çok bekleme
const YOKLAMA = SAHTE ? 2000 : 60000; // izleyici sayısı yoklaması (kopya ortamda deneme kısa sürsün)
const RESIM_KOKENI = SAHTE || "https://static-cdn.jtvnw.net";
const ONAY_ADRESI = SAHTE ? new RegExp("^" + SAHTE.replace(/\./g, "\\.") + "/") : /^https:\/\/www\.twitch\.tv\//;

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
const jetonCevabi = (j) => ({ erisim: j.access_token, yenileme: j.refresh_token, sure: j.expires_in });

const giris = {
  async kodIste() {
    const { durum, j } = await form("/device", { client_id: KIMLIK, scopes: IZINLER.join(" ") });
    if (durum !== 200) throw new Error("device " + durum);
    if (typeof j.verification_uri !== "string" || !ONAY_ADRESI.test(j.verification_uri)) throw new Error("verification_uri");
    return { kod: j.user_code, adres: j.verification_uri, cihazKodu: j.device_code, sure: j.expires_in, aralik: j.interval };
  },
  async kodDene(cihazKodu) {
    const { durum, j } = await form("/token", { client_id: KIMLIK, scopes: IZINLER.join(" "), device_code: cihazKodu,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code" });
    if (durum === 200) return { jeton: jetonCevabi(j) };
    const m = String(j.message || "");
    if (m === "authorization_pending") return { bekle: true };
    if (m === "slow_down") return { yavasla: true }; // belgede yazmıyor; OAuth standardındaki karşılığı
    if (durum === 429 || durum >= 500) return { bekle: true };
    if (/expired/i.test(m)) return { hata: "suresiDoldu" };
    return { hata: "reddedildi" };
  },
  async yenile(yenileme) {
    const { durum, j } = await form("/token", { client_id: KIMLIK, grant_type: "refresh_token", refresh_token: yenileme });
    if (durum === 200) return jetonCevabi(j);
    if (durum === 400 || durum === 401) return { gecersiz: true };
    throw new Error("refresh " + durum);
  },
  async hesap(erisim) {
    const c = await fetch(ADRES.kimlik + "/validate", { headers: { Authorization: "OAuth " + erisim }, redirect: "error", signal: AbortSignal.timeout(SURE) });
    const { durum, j } = await cevapOku(c);
    if (durum === 401) return { gecersiz: true };
    if (durum !== 200) throw new Error("validate " + durum);
    if (j.client_id !== KIMLIK) return { gecersiz: true }; // başka uygulamanın jetonu kabul edilmez
    return { ad: j.login, kimlik: j.user_id, resim: await profilResmi(erisim, j.user_id) };
  },
  // Çıkış. Belgede iptal ucu sadece erişim jetonunu alır; yenileme jetonunun onunla ölüp ölmediği YAZMIYOR. Yazan: herkese açık istemcinin
  // yenileme jetonu tek kullanımlıktır. O yüzden önce kayıtlı yenileme jetonu harcanır (kopyası varsa o da ölür), sonra erişim jetonları
  // iptal edilir; yeni yenileme jetonu hiçbir yere yazılmadan unutulur. Yenileme reddedilirse (eski ya da başkası kullanmış) "kesildi"
  // denmez. Sıra önemli: erişim jetonu önce iptal edilse yenileme de reddedilebilir ve boşuna uyarı çıkardı. Okundu: 15.12.2026.
  async birak({ erisim, yenileme }) {
    const iptal = async (jeton) => {
      const { durum, j } = await form("/revoke", { client_id: KIMLIK, token: jeton });
      return durum === 200 ? "kesildi" : durum === 400 && /^invalid token$/i.test(String(j.message || "")) ? "gecersiz" : "";
    };
    const y = await giris.yenile(yenileme).catch(() => null);
    const yeni = y && typeof y.erisim === "string" ? y : null;
    const [eski, son] = await Promise.all([iptal(erisim).catch(() => ""), yeni ? iptal(yeni.erisim).catch(() => "") : ""]);
    return !!eski && son === "kesildi" && typeof yeni.yenileme === "string" && yeni.yenileme !== yenileme;
  },
};

// Hesabın profil resmi adresi; alınamazsa "" (giriş bundan etkilenmez)
async function profilResmi(erisim, kimlik) {
  try {
    if (typeof kimlik !== "string" || !/^\d{1,20}$/.test(kimlik)) return "";
    const c = await fetch(ADRES.api + "/users?id=" + kimlik, { headers: { Authorization: "Bearer " + erisim, "Client-Id": KIMLIK }, redirect: "error", signal: AbortSignal.timeout(SURE) });
    const { durum, j } = await cevapOku(c);
    const u = durum === 200 && Array.isArray(j.data) ? j.data.find((x) => x && x.id === kimlik) : null;
    return u && typeof u.profile_image_url === "string" ? u.profile_image_url : "";
  } catch { return ""; }
}
// Rozet tablosu: "set_id/id" → { ad, resim }. Önce genel, sonra kanalın kendi rozetleri (abone rozeti gibi) üstüne yazılır.
// Alınamazsa boş: sohbet rozetsiz akar.
async function rozetTablosu(ctx, h) {
  const t = new Map();
  for (const yol of ["/chat/badges/global", "/chat/badges?broadcaster_id=" + encodeURIComponent(h.kimlik)]) {
    try {
      const jeton = await ctx.jeton({ yenile: false });
      if (!jeton || ctx.durduruldu()) return t;
      const c = await fetch(ADRES.api + yol, { headers: { Authorization: "Bearer " + jeton, "Client-Id": KIMLIK }, redirect: "error", signal: AbortSignal.timeout(SURE) });
      const { durum, j } = await cevapOku(c);
      if (durum !== 200 || !Array.isArray(j.data)) continue;
      for (const k of j.data.slice(0, 500)) {
        if (!k || typeof k.set_id !== "string" || !Array.isArray(k.versions)) continue;
        for (const v of k.versions.slice(0, 200)) {
          if (!v || typeof v.id !== "string" || typeof v.image_url_2x !== "string") continue;
          t.set(k.set_id + "/" + v.id, { ad: yazi(v.title, k.set_id), resim: v.image_url_2x });
          if (t.size > 5000) return t;
        }
      }
    } catch { /* bu liste yok; öbürü denenir */ }
  }
  return t;
}

// ---------------------------------------------------------------- olaylar
// Rozet → ortak rol. "moderator", "subscriber" Twitch'in örneğinde var; "broadcaster", "vip" belgede yazmıyor (emin değilim):
// yayıncıyı ayrıca kimlik eşitliğinden de tanırız.
const ROZET = { broadcaster: "yayinci", moderator: "moderator", subscriber: "abone", founder: "abone", vip: "vip" };
const yazi = (...l) => l.find((x) => typeof x === "string" && x) || "";
const olayKimligi = (x) => (typeof x === "string" && /^[A-Za-z0-9._:-]{1,64}$/.test(x) ? x : undefined);
// Adını gizleyen destekçi (hediye abone, bit): ad yerine "anonim" (çekirdek kabul eder)
function destekci(e, o) {
  if (e.is_anonymous === true) o.anonim = true; else o.kullanici = yazi(e.user_name, e.user_login);
  return o;
}
function olayaCevir(tip, e, mesajKimligi, rozetler) {
  const kimlik = olayKimligi(mesajKimligi);
  if (tip === "channel.chat.message") {
    const roller = new Set();
    if (Array.isArray(e.badges)) for (const r of e.badges.slice(0, 20)) if (r && ROZET[r.set_id]) roller.add(ROZET[r.set_id]);
    if (e.chatter_user_id && e.chatter_user_id === e.broadcaster_user_id) roller.add("yayinci");
    const o = { tur: "sohbet", platform: "twitch", kullanici: yazi(e.chatter_user_name, e.chatter_user_login),
      metin: e.message && e.message.text, roller: [...roller], kimlik };
    // Ortak sohbet (dev.twitch.tv/docs/eventsub/reference/chat, okundu 15.12.2026): source_broadcaster_user_id mesaj bu kanalda yazıldıysa
    // null, ortak sohbetteki başka kanalda yazıldıysa o kanalın kimliğidir. "badges"in hangi kanalın rozeti olduğu belgede yazmıyor: çekirdek
    // başka kanalın mesajından rol, rozet ve komut çıkarmaz.
    if (e.source_broadcaster_user_id != null && e.source_broadcaster_user_id !== e.broadcaster_user_id) o.disKanal = true;
    if (rozetler && rozetler.size && Array.isArray(e.badges)) {
      const l = e.badges.slice(0, 6).map((r) => r && typeof r.set_id === "string" && typeof r.id === "string" && rozetler.get(r.set_id + "/" + r.id)).filter(Boolean);
      if (l.length) o.rozetler = l;
    }
    return o;
  }
  if (tip === "channel.raid") {
    const o = { tur: "baskin", platform: "twitch", kullanici: yazi(e.from_broadcaster_user_name, e.from_broadcaster_user_login), kimlik };
    if (Number.isInteger(e.viewers) && e.viewers > 0) o.adet = e.viewers;
    return o;
  }
  if (tip === "channel.channel_points_custom_reward_redemption.add") {
    const o = { tur: "odul", platform: "twitch", kullanici: yazi(e.user_name, e.user_login), baslik: e.reward && e.reward.title, kimlik };
    if (typeof e.user_input === "string" && e.user_input) o.metin = e.user_input;
    return o;
  }
  if (tip === "channel.follow") return { tur: "takip", platform: "twitch", kullanici: yazi(e.user_name, e.user_login), kimlik };
  if (tip === "channel.subscribe") {
    if (e.is_gift === true) return null; // hediye edilenler tek tek değil, channel.subscription.gift ile toplu gelir (yağmur olmasın)
    return { tur: "abone", platform: "twitch", kullanici: yazi(e.user_name, e.user_login), kimlik };
  }
  if (tip === "channel.subscription.message") { // yeniden abone (aboneliğini sohbette duyuran); adet = toplam ay
    const o = { tur: "abone", platform: "twitch", kullanici: yazi(e.user_name, e.user_login), kimlik };
    if (Number.isInteger(e.cumulative_months) && e.cumulative_months > 1) o.adet = e.cumulative_months;
    if (e.message && typeof e.message.text === "string" && e.message.text) o.metin = e.message.text;
    return o;
  }
  if (tip === "channel.subscription.gift") {
    const o = destekci(e, { tur: "hediyeAbone", platform: "twitch", kimlik });
    if (Number.isInteger(e.total) && e.total > 0) o.adet = e.total;
    return o;
  }
  if (tip === "channel.cheer") {
    const o = destekci(e, { tur: "bagis", platform: "twitch", tutar: e.bits, birim: "bits", kimlik });
    if (typeof e.message === "string" && e.message) o.metin = e.message;
    return o;
  }
  return null;
}

// ---------------------------------------------------------------- izleyici sayısı
// Döner: sayı (yayında) | null (yayın kapalı) | "bilinmiyor" | undefined (yenileme reddedildi: çekirdek "yeniden bağlan"a aldı)
async function yayinBilgisi(ctx, h, yenilendi) {
  const jeton = await ctx.jeton({ yenile: yenilendi });
  if (!jeton) return undefined;
  const c = await fetch(ADRES.api + "/streams?user_id=" + encodeURIComponent(h.kimlik), { redirect: "error", signal: AbortSignal.timeout(SURE),
    headers: { Authorization: "Bearer " + jeton, "Client-Id": KIMLIK } });
  const { durum, j } = await cevapOku(c);
  if (durum === 401 && !yenilendi) return yayinBilgisi(ctx, h, true); // jetonun süresi dolmuş: bir kez yenileyip dene
  if (durum !== 200 || !Array.isArray(j.data)) return "bilinmiyor"; // 429 dahil: bir sonraki yoklamada yeniden
  const y = j.data.find((x) => x && x.user_id === h.kimlik);
  if (!y) return null;
  return y.type === "live" && Number.isInteger(y.viewer_count) && y.viewer_count >= 0 ? y.viewer_count : "bilinmiyor";
}

// ---------------------------------------------------------------- parça
export const parca = {
  id: "twitch",
  ad: "Twitch",
  simge: "canli",
  etiket: { yazi: "Twitch", renk: "patlican" }, // Sohbet satırında platformu ayıran etiket (PB E)
  platformlar: ["twitch"],
  olaylar: ["sohbet", "komut", "baskin", "odul", "takip", "abone", "hediyeAbone", "bagis"],
  izleyici: true,
  resimKaynaklari: [RESIM_KOKENI],
  // Yayın önizlemesi (PB 7; dev.twitch.tv/docs/embed/video-and-clips: player.twitch.tv/?channel=…&parent=…&muted=true). "parent" sayfanın
  // alan adıdır; deneme (14.12, kart PB "7 deneme sonucu"): Twitch IP adresini kabul etmiyor (InvalidParent), "localhost"u kabul ediyor.
  // Bu yüzden oynatıcı sadece bilgisayarın kendi penceresinde; ev ağı adresinden açılan telefonda "uygulamada aç".
  onizleme: {
    koken: "https://player.twitch.tv",
    oynatici: (kanal, ad) => (ad === "localhost" ? `https://player.twitch.tv/?channel=${kanal}&parent=localhost&muted=true` : ""),
    izle: (kanal) => "https://www.twitch.tv/" + kanal,
  },
  dis: !SAHTE,
  hazir: !!KIMLIK,
  denenmedi: false, // gerçek hesapla denendi (13.12.2026)
  giris,
  baslat(ctx) {
    let ws = null, yedek = null, bekci = null, yoklama = null, bitti = false, nabiz = 10, rozetler = null;
    const kapat = (s) => { try { if (s) s.terminate(); } catch { /* zaten kapalı */ } };
    function hata(anahtar) {
      if (bitti) return;
      bitti = true; clearTimeout(bekci); clearTimeout(yoklama); kapat(ws); kapat(yedek); ws = yedek = null;
      if (!ctx.durduruldu()) ctx.durum("hata", anahtar, { tekrar: true });
    }
    // Twitch nabız süresi içinde hiçbir şey göndermezse bağlantı ölmüş sayılır (belge: yeniden bağlan, yeniden abone ol)
    function bekciKur() { clearTimeout(bekci); bekci = setTimeout(() => hata("sunucu.baglantilar.koptu"), (nabiz + 5) * 1000); }
    function ac(adres) {
      const s = new WebSocket(adres, { handshakeTimeout: SURE, maxPayload: 1 << 20, followRedirects: false });
      s.on("message", (veri) => {
        try { mesaj(s, veri); } catch { hata("sunucu.baglantilar.beklenmedikCevap"); }
      });
      s.on("close", () => { if (s === ws) hata("sunucu.baglantilar.koptu"); else if (s === yedek) yedek = null; });
      s.on("error", () => { if (s === ws) hata("sunucu.baglantilar.koptu"); });
      return s;
    }
    function mesaj(s, veri) {
      if (bitti || ctx.durduruldu()) return;
      const m = JSON.parse(String(veri));
      const md = m && m.metadata, p = (m && m.payload) || {};
      const tur = md && md.message_type;
      if (tur === "session_welcome") {
        const n = Number(p.session && p.session.keepalive_timeout_seconds);
        if (Number.isFinite(n) && n >= 10 && n <= 600) nabiz = n;
        if (s === yedek) { const eski = ws; ws = yedek; yedek = null; kapat(eski); bekciKur(); return; } // abonelikler yeni bağlantıya taşınır
        if (s !== ws) return;
        bekciKur();
        const oturum = p.session && p.session.id;
        if (typeof oturum !== "string" || !oturum || oturum.length > 200) return hata("sunucu.baglantilar.beklenmedikCevap");
        aboneOl(oturum).catch(() => hata("sunucu.baglantilar.baglanamadi"));
        return;
      }
      if (s !== ws) return;
      bekciKur();
      if (tur === "session_keepalive") return;
      if (tur === "session_reconnect") {
        const a = p.session && p.session.reconnect_url;
        if (typeof a !== "string" || !a.startsWith(ADRES.wsKok) || a.length > 500) return hata("sunucu.baglantilar.beklenmedikCevap");
        if (!yedek) yedek = ac(a);
        return;
      }
      if (tur === "revocation") {
        const d = p.subscription && p.subscription.status;
        if (d === "authorization_revoked" || d === "user_removed") return ctx.girisGecersiz();
        if (p.subscription && p.subscription.type === "channel.chat.message") return hata("sunucu.baglantilar.baglanamadi");
        return;
      }
      if (tur === "notification" && p.event && typeof p.event === "object") {
        const o = olayaCevir(md.subscription_type, p.event, md.message_id, rozetler);
        if (o) ctx.olay(o);
      }
    }
    // Hoş geldin mesajından sonra 10 sn içinde abone olunmalı. Sohbet şart; öbürleri olmazsa (ör. ortaklığı olmayan kanal) sohbet çalışır.
    // Jetonda izni olmayan olaya abone olunmaz (eski giriş): parça çalışır, çekirdeğe "izin eksik" denir (ekranda "yeniden bağlan").
    async function aboneOl(oturum) {
      const h = ctx.hesap();
      if (!h) return hata("sunucu.baglantilar.girisGerekli");
      const k = { broadcaster_user_id: h.kimlik };
      const liste = [
        { type: "channel.chat.message", condition: { broadcaster_user_id: h.kimlik, user_id: h.kimlik }, sart: true },
        { type: "channel.raid", condition: { to_broadcaster_user_id: h.kimlik } },
        { type: "channel.channel_points_custom_reward_redemption.add", condition: k },
        { type: "channel.follow", version: "2", condition: { broadcaster_user_id: h.kimlik, moderator_user_id: h.kimlik }, izin: "moderator:read:followers" },
        { type: "channel.subscribe", condition: k, izin: "channel:read:subscriptions" },
        { type: "channel.subscription.gift", condition: k, izin: "channel:read:subscriptions" },
        { type: "channel.subscription.message", condition: k, izin: "channel:read:subscriptions" },
        { type: "channel.cheer", condition: k, izin: "bits:read" },
      ];
      const izinler = await jetonIzinleri();
      if (bitti || ctx.durduruldu()) return;
      if (izinler && IZINLER.some((x) => !izinler.includes(x))) ctx.izinEksik();
      for (const a of liste) {
        if (a.izin && izinler && !izinler.includes(a.izin)) continue;
        const d = await abone(a, oturum, false);
        if (bitti || ctx.durduruldu() || d === "cikis") return;
        if (a.sart && d !== 202 && d !== 409) return hata("sunucu.baglantilar.baglanamadi");
      }
      ctx.durum("bagli");
      if (!yoklama) izleyiciYokla();
      if (!rozetler) { rozetler = new Map(); rozetTablosu(ctx, h).then((t) => { if (!bitti && !ctx.durduruldu()) rozetler = t; }, () => {}); }
    }
    // Jetonun verdiği izinler (validate cevabındaki "scopes"); alınamazsa null (hepsine abone olmayı dener, izni olmayan 403 alır)
    async function jetonIzinleri() {
      try {
        const jeton = await ctx.jeton({ yenile: false });
        if (!jeton) return null;
        const c = await fetch(ADRES.kimlik + "/validate", { headers: { Authorization: "OAuth " + jeton }, redirect: "error", signal: AbortSignal.timeout(SURE) });
        const { durum, j } = await cevapOku(c);
        return durum === 200 && Array.isArray(j.scopes) ? j.scopes.filter((x) => typeof x === "string").slice(0, 50) : null;
      } catch { return null; }
    }
    // İzleyici sayısı: bağlıyken YOKLAMA ms'de bir. Hata sadece sayıyı "bilinmiyor" yapar; sohbet ve parça etkilenmez.
    async function izleyiciYokla() {
      yoklama = null;
      if (bitti || ctx.durduruldu()) return;
      const h = ctx.hesap();
      let d = "bilinmiyor";
      try { if (h) d = await yayinBilgisi(ctx, h, false); } catch { d = "bilinmiyor"; }
      if (bitti || ctx.durduruldu() || d === undefined) return;
      ctx.izleyici(d);
      if (d === null || Number.isInteger(d)) ctx.onizleme(d === null ? null : h.ad); // kanal adı = hesabın giriş adı (önizleme)
      yoklama = setTimeout(izleyiciYokla, YOKLAMA);
    }
    async function abone(a, oturum, yenilendi) {
      const jeton = await ctx.jeton({ yenile: yenilendi });
      if (!jeton) return "cikis"; // yenileme reddedildi: çekirdek "yeniden bağlan"a aldı
      const c = await fetch(ADRES.api + "/eventsub/subscriptions", { method: "POST", redirect: "error", signal: AbortSignal.timeout(SURE),
        headers: { Authorization: "Bearer " + jeton, "Client-Id": KIMLIK, "Content-Type": "application/json" },
        body: JSON.stringify({ type: a.type, version: a.version || "1", condition: a.condition, transport: { method: "websocket", session_id: oturum } }) });
      try { await c.arrayBuffer(); } catch { /* gövde önemsiz */ }
      if (c.status === 401 && !yenilendi) return abone(a, oturum, true); // jetonun süresi dolmuş: bir kez yenileyip dene
      return c.status;
    }
    ws = ac(ADRES.ws);
    return { durdur() { bitti = true; clearTimeout(bekci); clearTimeout(yoklama); kapat(ws); kapat(yedek); ws = yedek = null; } };
  },
};
