// Sahte Twitch (denetim araçları için; iş kartı PB): Twitch'in giriş ("Device Code Flow", jeton yenileme, doğrulama, geri alma) ve
// EventSub WebSocket dilini konuşan küçük bir sunucu. Gerçek Twitch'e ve gerçek hesaba hiç dokunmadan kopya sunucunun Twitch parçasını
// (sunucu/baglantilar/twitch.js) denemeye yarar. Kopya sunucu YONGA_KURU=1 + YONGA_SAHTE_TWITCH=http://127.0.0.1:<port> ile açılır.
// Kullanım: const tw = await sahteTwitchAc(18791); … tw.onayla(); tw.sohbet("merhaba"); … tw.kapat();
//   onayla(): ekrandaki kod "onaylandı" (kullanıcı Twitch'te onaylamış gibi); reddet(): kullanıcı reddetti.
//   sohbet(metin, { ad, roller: ["moderator", …] }), baskin(ad, izleyici), odul(ad, baslik, yazi), ham(nesne|yazi): olay gönderir.
//   jetonlariBitir(): verilen erişim jetonları geçersiz olur (süresi dolmuş gibi; yenileme jetonu çalışır).
//   yenilemeReddet = true: yenileme isteği "Invalid refresh token" döner. kopar(kod): açık WebSocket'leri kapatır.
//   yayin = { izleyici: N } | null: "Get Streams" cevabı (null: yayın kapalı); yayinHatasi = 500 gibi bir durum kodu: o cevap döner.
//   takip(ad), abone(ad, { ay, mesaj, hediye }), hediyeAbone(ad | null (anonim), adet), bit(ad | null, bits, mesaj): PB 4a olayları;
//   son seçenekte { kimlik } verilirse aynı mesaj kimliğiyle gider (platformun yeniden göndermesi). Her olay türü gereken izni ister
//   (TUR_IZNI): jetonda yoksa abonelik 403. izinleriKisitla([...]): bundan sonra verilen jetonlar sadece bu izinleri taşır (eski giriş).
//   izniGeriAl(): "authorization_revoked" bildirimi gönderir. istekler: gelen isteklerin { yol, govde } listesi (jeton değerleri dahil;
//   sadece denetim içindir). abonelikler: alınan abonelikler. verilen: bugüne kadar verilen bütün jetonlar (sızıntı araması için).
//   Rozet ve resim (PB S4/S5): "Get Chat Badges" (genel + kanal), "Get Users" (profile_image_url) ve /resim/<ad>.png. roller'deki her ad
//   rozet olarak gider (set_id = ad, id "1"); tabloda olanlar: moderator, subscriber (kanal), buyuk (2 MB), svg (SVG), sahte (PNG değil),
//   yonlen (302), disari (listede olmayan site), ic (iç ağ adresi). resimIstekleri: /resim/ isteklerinin yolları.
//   Çıkış (DT F1): iptalHatasi = 500 gibi bir durum: iptal isteği o cevabı alır; iptalBekle / yenilemeBekle (ms): iptal geç işlenir / yenileme
//   işlenir ama cevabı geç gelir. İptal ucu sadece erişim jetonu kabul eder (belgede yenileme jetonu yazmıyor). sonYenileme: son verilen.
import http from "node:http";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { WebSocketServer } = createRequire(path.join(KOK, "package.json"))("ws");

export const SAHTE_HESAP = { login: "sahtekanal", user_id: "1001" };
// Olay türü → gereken izin (Twitch belgesi: eventsub/reference/channel)
const TUR_IZNI = { "channel.chat.message": "user:read:chat", "channel.channel_points_custom_reward_redemption.add": "channel:read:redemptions",
  "channel.follow": "moderator:read:followers", "channel.subscribe": "channel:read:subscriptions", "channel.subscription.gift": "channel:read:subscriptions",
  "channel.subscription.message": "channel:read:subscriptions", "channel.cheer": "bits:read" };
const KIMLIK = "sahte-istemci";

export async function sahteTwitchAc(port) {
  const t = { istekler: [], abonelikler: [], yenilemeReddet: false, yayin: null, yayinHatasi: 0, erisimler: new Set(), yenilemeler: new Set(), jetonIzni: new Map(), kisitli: null, oturumlar: new Map(), no: 0, verilen: [] };
  t.resimIstekleri = [];
  const kok = () => `http://127.0.0.1:${port}`;
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const rozet = (set_id, ad, adres) => ({ set_id, versions: [{ id: "1", image_url_1x: adres, image_url_2x: adres, image_url_4x: adres, title: ad, description: ad, click_action: null, click_url: null }] });
  const cihazlar = new Map(); // device_code → "bekliyor" | "onay" | "red" | "kullanildi"
  const jetonVer = (izinler) => {
    izinler = t.kisitli ? t.kisitli.slice() : izinler;
    t.no++;
    const erisim = "sahte-erisim-" + t.no + "-" + crypto.randomBytes(6).toString("hex"), yenileme = "sahte-yenileme-" + t.no + "-" + crypto.randomBytes(6).toString("hex");
    t.erisimler.add(erisim); t.yenilemeler.add(yenileme); t.verilen.push(erisim, yenileme); t.sonYenileme = yenileme;
    t.jetonIzni.set(erisim, izinler); t.jetonIzni.set(yenileme, izinler);
    return { access_token: erisim, refresh_token: yenileme, expires_in: 14400, scope: izinler, token_type: "bearer" };
  };
  const yaz = (c, durum, j) => { c.writeHead(durum, { "Content-Type": "application/json" }); c.end(j === undefined ? "" : JSON.stringify(j)); };
  const hata = (c, durum, mesaj) => yaz(c, durum, { status: durum, message: mesaj });

  const sunucu = http.createServer((q, c) => {
    let govde = "";
    q.on("data", (d) => { govde += d; if (govde.length > 65536) q.destroy(); });
    q.on("end", () => {
      const yol = q.url.split("?")[0];
      const f = Object.fromEntries(new URLSearchParams(q.headers["content-type"] === "application/json" ? "" : govde));
      t.istekler.push({ yol, adres: q.url, govde: f, yetki: q.headers.authorization || "" });
      if (q.method === "POST" && yol === "/oauth2/device") {
        if (f.client_id !== KIMLIK) return hata(c, 400, "invalid client");
        const dc = crypto.randomBytes(16).toString("hex");
        cihazlar.set(dc, "bekliyor"); t.sonCihaz = dc; cihazlar.set(dc + ":izin", String(f.scopes || "").split(" ").filter(Boolean));
        return yaz(c, 200, { device_code: dc, expires_in: 1800, interval: 1, user_code: "SAHTE123", verification_uri: `http://127.0.0.1:${port}/activate?public=true&device-code=SAHTE123` });
      }
      if (q.method === "POST" && yol === "/oauth2/token") {
        if (f.client_id !== KIMLIK) return hata(c, 400, "invalid client");
        if (f.client_secret) return hata(c, 400, "public client must not send secret");
        if (f.grant_type === "urn:ietf:params:oauth:grant-type:device_code") {
          const d = cihazlar.get(f.device_code);
          if (d === "bekliyor") return hata(c, 400, "authorization_pending");
          if (d === "onay") { cihazlar.set(f.device_code, "kullanildi"); return yaz(c, 200, jetonVer(cihazlar.get(f.device_code + ":izin") || [])); }
          if (d === "red") return hata(c, 400, "authorization_denied");
          return hata(c, 400, "invalid device code");
        }
        if (f.grant_type === "refresh_token") {
          if (t.yenilemeReddet || !t.yenilemeler.has(f.refresh_token)) return yaz(c, 400, { error: "Bad Request", status: 400, message: "Invalid refresh token" });
          t.yenilemeler.delete(f.refresh_token); // tek kullanımlık
          const yeni = jetonVer(t.jetonIzni.get(f.refresh_token) || []);
          if (t.yenilemeBekle) return void setTimeout(() => yaz(c, 200, yeni), t.yenilemeBekle);
          return yaz(c, 200, yeni);
        }
        return hata(c, 400, "unsupported grant");
      }
      if (q.method === "GET" && yol === "/oauth2/validate") {
        const j = String(q.headers.authorization || "").replace(/^(OAuth|Bearer) /, "");
        if (!t.erisimler.has(j)) return hata(c, 401, "invalid access token");
        return yaz(c, 200, { client_id: KIMLIK, ...SAHTE_HESAP, scopes: t.jetonIzni.get(j) || [], expires_in: 14000 });
      }
      if (q.method === "POST" && yol === "/oauth2/revoke") {
        const isle = () => {
          if (t.iptalHatasi) return hata(c, t.iptalHatasi, "error");
          if (!t.erisimler.delete(f.token)) return hata(c, 400, "Invalid token");
          t.geriAlinan = (t.geriAlinan || 0) + 1;
          return yaz(c, 200);
        };
        return t.iptalBekle ? void setTimeout(isle, t.iptalBekle) : isle();
      }
      if (q.method === "POST" && yol === "/helix/eventsub/subscriptions") {
        const j = String(q.headers.authorization || "").replace(/^Bearer /, "");
        if (!t.erisimler.has(j) || q.headers["client-id"] !== KIMLIK) return hata(c, 401, "Invalid OAuth token");
        let b = null; try { b = JSON.parse(govde); } catch { return hata(c, 400, "bad body"); }
        const o = b && b.transport && t.oturumlar.get(b.transport.session_id);
        if (!o) return hata(c, 400, "The WebSocket session doesn't exist or has already disconnected.");
        if (TUR_IZNI[b.type] && !(t.jetonIzni.get(j) || []).includes(TUR_IZNI[b.type])) return hata(c, 403, "subscription missing proper authorization");
        if (b.type === "channel.chat.message" && (b.condition.user_id !== SAHTE_HESAP.user_id || b.condition.broadcaster_user_id !== SAHTE_HESAP.user_id)) return hata(c, 403, "forbidden");
        const ab = { id: crypto.randomUUID(), type: b.type, version: b.version, condition: b.condition, oturum: b.transport.session_id };
        t.abonelikler.push(ab);
        return yaz(c, 202, { data: [{ ...ab, status: "enabled", cost: 0 }], total: t.abonelikler.length, total_cost: 0, max_total_cost: 10 });
      }
      if (q.method === "GET" && yol === "/helix/streams") {
        const j = String(q.headers.authorization || "").replace(/^Bearer /, "");
        if (!t.erisimler.has(j) || q.headers["client-id"] !== KIMLIK) return hata(c, 401, "Invalid OAuth token");
        if (t.yayinHatasi) return hata(c, t.yayinHatasi, "sahte hata");
        const id = new URLSearchParams(q.url.split("?")[1] || "").get("user_id");
        const veri = t.yayin && id === SAHTE_HESAP.user_id ? [{ id: "9009", user_id: SAHTE_HESAP.user_id, user_login: SAHTE_HESAP.login, user_name: "SahteKanal",
          game_id: "", game_name: "", type: "live", title: "deneme", tags: null, viewer_count: t.yayin.izleyici, started_at: new Date().toISOString(),
          language: "tr", thumbnail_url: "", tag_ids: [], is_mature: false }] : [];
        return yaz(c, 200, { data: veri, pagination: {} });
      }
      if (q.method === "GET" && (yol === "/helix/chat/badges/global" || yol === "/helix/chat/badges" || yol === "/helix/users")) {
        const j = String(q.headers.authorization || "").replace(/^Bearer /, "");
        if (!t.erisimler.has(j) || q.headers["client-id"] !== KIMLIK) return hata(c, 401, "Invalid OAuth token");
        if (yol === "/helix/users") return yaz(c, 200, { data: [{ id: SAHTE_HESAP.user_id, login: SAHTE_HESAP.login, display_name: "SahteKanal", profile_image_url: kok() + "/resim/profil.png" }] });
        if (yol === "/helix/chat/badges") return yaz(c, 200, { data: [rozet("subscriber", "Abone", kok() + "/resim/abone.png")] });
        return yaz(c, 200, { data: [rozet("moderator", "Moderator", kok() + "/resim/moderator.png"), rozet("buyuk", "Buyuk", kok() + "/resim/buyuk.png"),
          rozet("svg", "Svg", kok() + "/resim/svg.png"), rozet("sahte", "Sahte", kok() + "/resim/sahte.png"), rozet("yonlen", "Yonlen", kok() + "/resim/yonlen.png"),
          rozet("disari", "Disari", "https://ornek.invalid/rozet.png"), rozet("ic", "Ic", "http://127.0.0.1:1/rozet.png")] });
      }
      if (q.method === "GET" && yol.startsWith("/resim/")) {
        t.resimIstekleri.push(yol);
        if (yol === "/resim/buyuk.png") { c.writeHead(200, { "Content-Type": "image/png" }); return c.end(Buffer.concat([PNG, Buffer.alloc(2 << 20)])); }
        if (yol === "/resim/svg.png") { c.writeHead(200, { "Content-Type": "image/svg+xml" }); return c.end('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'); }
        if (yol === "/resim/sahte.png") { c.writeHead(200, { "Content-Type": "image/png" }); return c.end("<html>png degil</html>"); }
        if (yol === "/resim/yonlen.png") { c.writeHead(302, { Location: "http://127.0.0.1:1/ic.png" }); return c.end(); }
        c.writeHead(200, { "Content-Type": "image/png", "Content-Length": PNG.length }); return c.end(PNG);
      }
      if (q.method === "GET" && yol === "/activate") { c.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }); return c.end("Sahte Twitch: kod onay sayfası"); }
      hata(c, 404, "not found");
    });
  });
  const wss = new WebSocketServer({ server: sunucu, path: "/ws" });
  const acik = new Set();
  wss.on("connection", (s) => {
    const id = crypto.randomUUID();
    s.oturum = id; acik.add(s); t.oturumlar.set(id, s);
    const nabiz = setInterval(() => gonder(s, "session_keepalive", {}), 3000);
    s.on("close", () => { clearInterval(nabiz); acik.delete(s); t.oturumlar.delete(id); });
    s.on("message", () => { t.gelenMesaj = (t.gelenMesaj || 0) + 1; }); // Twitch'e istemci mesaj göndermez (4001)
    gonder(s, "session_welcome", { session: { id, status: "connected", connected_at: new Date().toISOString(), keepalive_timeout_seconds: 10, reconnect_url: null } });
  });
  function gonder(s, tur, payload, ek = {}) {
    if (s.readyState !== 1) return;
    s.send(JSON.stringify({ metadata: { message_id: crypto.randomUUID(), message_type: tur, message_timestamp: new Date().toISOString(), ...ek }, payload }));
  }
  function bildir(tur, event, kimlik) {
    for (const ab of t.abonelikler.filter((a) => a.type === tur)) {
      const s = t.oturumlar.get(ab.oturum);
      if (s) gonder(s, "notification", { subscription: { id: ab.id, status: "enabled", type: tur, version: ab.version, cost: 0, condition: ab.condition, transport: { method: "websocket", session_id: ab.oturum } }, event },
        { subscription_type: tur, subscription_version: ab.version, ...(kimlik ? { message_id: kimlik } : {}) });
    }
  }
  const yayinci = { broadcaster_user_id: SAHTE_HESAP.user_id, broadcaster_user_login: SAHTE_HESAP.login, broadcaster_user_name: "SahteKanal" };
  Object.assign(t, {
    port,
    onayla() { if (t.sonCihaz) cihazlar.set(t.sonCihaz, "onay"); },
    reddet() { if (t.sonCihaz) cihazlar.set(t.sonCihaz, "red"); },
    sohbet(metin, o = {}) {
      bildir("channel.chat.message", { ...yayinci, chatter_user_id: o.yayinci ? SAHTE_HESAP.user_id : "2002", chatter_user_login: (o.ad || "izleyici").toLowerCase(),
        chatter_user_name: o.ad || "izleyici", message_id: crypto.randomUUID(), message: { text: metin, fragments: [{ type: "text", text: metin }] },
        message_type: "text", badges: (o.roller || []).map((r) => ({ set_id: r, id: "1", info: "" })), color: "", cheer: null, reply: null });
    },
    // Ortak sohbet: başka kanalda (4242) yazılıp bu kanala kopyalanan mesaj (source_* alanları dolu; dev.twitch.tv/docs/eventsub/reference/chat)
    sohbetOrtak(metin, o = {}) {
      const rozet = (o.roller || []).map((r) => ({ set_id: r, id: "1", info: "" }));
      bildir("channel.chat.message", { ...yayinci, chatter_user_id: o.yayinci ? SAHTE_HESAP.user_id : "2003", chatter_user_login: (o.ad || "komsu").toLowerCase(),
        chatter_user_name: o.ad || "komsu", message_id: crypto.randomUUID(), message: { text: metin, fragments: [{ type: "text", text: metin }] },
        message_type: "text", badges: rozet, color: "", cheer: null, reply: null, source_broadcaster_user_id: "4242", source_broadcaster_user_login: "komsukanal",
        source_broadcaster_user_name: "KomsuKanal", source_message_id: crypto.randomUUID(), source_badges: rozet, is_source_only: false });
    },
    baskin(ad, izleyici) {
      bildir("channel.raid", { from_broadcaster_user_id: "3003", from_broadcaster_user_login: ad.toLowerCase(), from_broadcaster_user_name: ad,
        to_broadcaster_user_id: SAHTE_HESAP.user_id, to_broadcaster_user_login: SAHTE_HESAP.login, to_broadcaster_user_name: "SahteKanal", viewers: izleyici });
    },
    odul(ad, baslik, yazi = "") {
      bildir("channel.channel_points_custom_reward_redemption.add", { id: crypto.randomUUID(), ...yayinci, user_id: "4004", user_login: ad.toLowerCase(), user_name: ad,
        user_input: yazi, status: "unfulfilled", redeemed_at: new Date().toISOString(), reward: { id: "r1", title: baslik, cost: 100, prompt: "" } });
    },
    takip(ad, o = {}) {
      bildir("channel.follow", { user_id: "5005", user_login: ad.toLowerCase(), user_name: ad, ...yayinci, followed_at: new Date().toISOString() }, o.kimlik);
    },
    abone(ad, o = {}) {
      const kisi = { user_id: "6006", user_login: ad.toLowerCase(), user_name: ad, ...yayinci, tier: "1000" };
      if (o.ay) bildir("channel.subscription.message", { ...kisi, message: { text: o.mesaj || "", emotes: null }, cumulative_months: o.ay, streak_months: null, duration_months: 1 }, o.kimlik);
      else bildir("channel.subscribe", { ...kisi, is_gift: !!o.hediye, is_free_trial: false }, o.kimlik);
    },
    hediyeAbone(ad, adet, o = {}) {
      const kisi = ad ? { user_id: "7007", user_login: ad.toLowerCase(), user_name: ad } : { user_id: null, user_login: null, user_name: null };
      bildir("channel.subscription.gift", { ...kisi, ...yayinci, total: adet, tier: "1000", cumulative_total: ad ? adet : null, is_anonymous: !ad }, o.kimlik);
    },
    bit(ad, bits, mesaj = "", o = {}) {
      const kisi = ad ? { user_id: "8008", user_login: ad.toLowerCase(), user_name: ad } : { user_id: null, user_login: null, user_name: null };
      bildir("channel.cheer", { is_anonymous: !ad, ...kisi, ...yayinci, message: mesaj, bits }, o.kimlik);
    },
    izinleriKisitla(l) { t.kisitli = l ? l.slice() : null; },
    ham(x) { for (const s of acik) if (s.readyState === 1) s.send(typeof x === "string" ? x : JSON.stringify(x)); },
    jetonlariBitir() { t.erisimler.clear(); },
    kopar(kod = 4000) { for (const s of acik) { try { s.close(kod); } catch { /* kapalı */ } } t.abonelikler.length = 0; },
    izniGeriAl() {
      for (const ab of t.abonelikler) {
        const s = t.oturumlar.get(ab.oturum);
        if (s) gonder(s, "revocation", { subscription: { id: ab.id, status: "authorization_revoked", type: ab.type, version: "1", cost: 0, condition: ab.condition } },
          { subscription_type: ab.type, subscription_version: "1" });
      }
    },
    acikBaglanti: () => acik.size,
    kapat: () => new Promise((r) => { for (const s of acik) s.terminate(); wss.close(); sunucu.close(() => r()); }),
  });
  await new Promise((r, h) => { sunucu.once("error", h); sunucu.listen(port, "127.0.0.1", r); });
  return t;
}
