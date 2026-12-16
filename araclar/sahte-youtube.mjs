// Sahte YouTube (denetim araçları için; iş kartı PB, 6. parça): Google'ın kısa kodla girişini (cihaz kodu, jeton, yenileme, geri alma)
// ve YouTube Data API'nin okunan uçlarını (channels mine, liveBroadcasts, liveChat/messages, videos) konuşan küçük bir sunucu. Gerçek
// Google'a ve gerçek hesaba hiç dokunmadan kopya sunucunun YouTube parçasını (sunucu/baglantilar/youtube.js) denemeye yarar.
// Kopya sunucu YONGA_KURU=1 + YONGA_SAHTE_YOUTUBE=http://127.0.0.1:<port> ile açılır.
// Kullanım: const yt = await sahteYoutubeAc(18794); … yt.onayla(); yt.yayinAc(); yt.sohbet("merhaba"); … yt.kapat();
//   onayla() / reddet(): ekrandaki kod onaylandı / reddedildi. yayinAc({ izleyici }) / yayinKapat(): canlı yayın; izleyici = null → sayı gizli.
//   sohbet(metin, { ad, sahip, moderator, uye }), superSohbet(ad, tutarMikro, birim, yorum), superCikartma(ad, tutarMikro, birim, alt),
//   uyelik(ad), uyelikDonumu(ad, ay, yorum), uyelikHediye(ad, adet) (+ her hediye için giftMembershipReceivedEvent), ham(nesne): mesaj
//   ekler (bir sonraki sohbet isteğinde gider). kota = true: bundan sonraki API istekleri 403 quotaExceeded. bozuk = true: sohbet
//   isteği bozuk JSON döner. jetonlariBitir(): erişim jetonları geçersiz (yenileme çalışır). yenilemeReddet = true: invalid_grant.
//   istekler: gelen isteklerin { yol, sorgu, govde } listesi. verilen: bütün verilen jetonlar (sızıntı araması için).
//   Çıkış (DT F1): iptalHatasi = 500 gibi bir durum: iptal isteği o cevabı alır; iptalBekle (ms): iptal geç işlenir. Geçerli bir jetonun iptali
//   hesabın bütün jetonlarını düşürür (Google belgesi: iptal, projeye verilen bütün izinleri kaldırır). sonYenileme: son verilen.
import http from "node:http";
import crypto from "node:crypto";

export const SAHTE_KANAL = { id: "UCsahteKanal000000000001", title: "SahteYayin" };
const KIMLIK = "sahte-istemci", SIR = "sahte-sir", SOHBET = "sahteSohbet01", VIDEO = "sahteVideo01";

export async function sahteYoutubeAc(port) {
  const t = { istekler: [], verilen: [], erisimler: new Set(), yenilemeler: new Set(), yenilemeReddet: false, kota: false, bozuk: false,
    yayin: null, mesajlar: [], no: 0, geriAlinan: 0 };
  const cihazlar = new Map(); // device_code → "bekliyor" | "onay" | "red" | "kullanildi"
  const jetonVer = (yenilemeli) => {
    t.no++;
    const erisim = "ya29.sahte-" + t.no + "-" + crypto.randomBytes(6).toString("hex");
    const o = { access_token: erisim, expires_in: 3599, scope: "https://www.googleapis.com/auth/youtube.readonly", token_type: "Bearer" };
    t.erisimler.add(erisim); t.verilen.push(erisim);
    if (yenilemeli) { const y = "1//sahte-yenileme-" + t.no + "-" + crypto.randomBytes(6).toString("hex"); o.refresh_token = y; t.yenilemeler.add(y); t.verilen.push(y); t.sonYenileme = y; }
    return o;
  };
  const yaz = (c, durum, j) => { c.writeHead(durum, { "Content-Type": "application/json" }); c.end(j === undefined ? "" : JSON.stringify(j)); };
  const apiHata = (c, durum, reason) => yaz(c, durum, { error: { code: durum, message: reason, errors: [{ message: reason, domain: "youtube", reason }] } });
  let sayfa = 0; // sohbet sayfası: nextPageToken = "s<n>", o sayfadan sonraki mesajlar

  const sunucu = http.createServer((q, c) => {
    let govde = "";
    q.on("data", (d) => { govde += d; if (govde.length > 65536) q.destroy(); });
    q.on("end", () => {
      const [yol, qs] = q.url.split("?");
      const sorgu = Object.fromEntries(new URLSearchParams(qs || ""));
      const f = Object.fromEntries(new URLSearchParams(govde));
      t.istekler.push({ yol, adres: q.url, sorgu, govde: f, yetki: q.headers.authorization || "" });
      // ---- Google kimlik
      if (q.method === "POST" && yol === "/oauth/device/code") {
        if (f.client_id !== KIMLIK) return yaz(c, 401, { error: "invalid_client" });
        const dc = "4/" + crypto.randomBytes(16).toString("hex");
        cihazlar.set(dc, "bekliyor"); t.sonCihaz = dc;
        return yaz(c, 200, { device_code: dc, user_code: "SAHT-EKOD", verification_url: `http://127.0.0.1:${port}/device`, expires_in: 1800, interval: 1 });
      }
      if (q.method === "POST" && yol === "/oauth/token") {
        if (f.client_id !== KIMLIK || (f.grant_type !== "refresh_token" && f.client_secret !== SIR)) return yaz(c, 401, { error: "invalid_client" });
        if (f.grant_type === "urn:ietf:params:oauth:grant-type:device_code") {
          const d = cihazlar.get(f.device_code);
          if (d === "bekliyor") return yaz(c, 428, { error: "authorization_pending", error_description: "Precondition Required" });
          if (d === "onay") { cihazlar.set(f.device_code, "kullanildi"); return yaz(c, 200, jetonVer(true)); }
          if (d === "red") return yaz(c, 403, { error: "access_denied", error_description: "Forbidden" });
          return yaz(c, 400, { error: "invalid_grant" });
        }
        if (f.grant_type === "refresh_token") {
          if (t.yenilemeReddet || !t.yenilemeler.has(f.refresh_token)) return yaz(c, 400, { error: "invalid_grant", error_description: "Token has been expired or revoked." });
          return yaz(c, 200, jetonVer(false)); // Google yenilemede yeni yenileme jetonu vermez
        }
        return yaz(c, 400, { error: "unsupported_grant_type" });
      }
      if (q.method === "POST" && yol === "/oauth/revoke") {
        const j = sorgu.token || f.token;
        const isle = () => {
          if (t.iptalHatasi) return yaz(c, t.iptalHatasi, { error: "backend_error" });
          if (!t.erisimler.has(j) && !t.yenilemeler.has(j)) return yaz(c, 400, { error: "invalid_token" });
          t.erisimler.clear(); t.yenilemeler.clear();
          t.geriAlinan++;
          return yaz(c, 200, {});
        };
        return t.iptalBekle ? void setTimeout(isle, t.iptalBekle) : isle();
      }
      if (q.method === "GET" && yol === "/device") { c.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }); return c.end("Sahte Google: kod onay sayfası"); }
      // ---- YouTube Data API (hepsi jeton ister; kota bitmişse 403)
      if (q.method === "GET" && yol.startsWith("/youtube/v3/")) {
        const j = String(q.headers.authorization || "").replace(/^Bearer /, "");
        if (!t.erisimler.has(j)) return apiHata(c, 401, "authError");
        if (t.kota) return apiHata(c, 403, "quotaExceeded");
        const ad = yol.slice("/youtube/v3".length);
        if (ad === "/channels") return yaz(c, 200, { kind: "youtube#channelListResponse", items: sorgu.mine === "true" ? [{ kind: "youtube#channel", id: SAHTE_KANAL.id, snippet: { title: SAHTE_KANAL.title } }] : [] });
        if (ad === "/liveBroadcasts") {
          const items = t.yayin ? [
            { id: "baskaKanalVideo", snippet: { channelId: "UCbaskaKanal", liveChatId: "baskaSohbet" } }, // başka kanalın yayını alınmamalı
            { id: VIDEO, snippet: { channelId: SAHTE_KANAL.id, liveChatId: SOHBET, title: "deneme" } }] : [];
          return yaz(c, 200, { kind: "youtube#liveBroadcastListResponse", items });
        }
        if (ad === "/videos") {
          if (!t.yayin && !t.bitti) return yaz(c, 200, { items: [] });
          const d = { activeLiveChatId: SOHBET };
          if (t.bitti) d.actualEndTime = new Date().toISOString();
          else if (t.yayin.izleyici !== null) d.concurrentViewers = String(t.yayin.izleyici);
          return yaz(c, 200, { items: [{ id: VIDEO, liveStreamingDetails: d }] });
        }
        if (ad === "/liveChat/messages") {
          if (sorgu.liveChatId !== SOHBET) return apiHata(c, 404, "liveChatNotFound");
          if (!t.yayin) return apiHata(c, 403, "liveChatEnded");
          if (t.bozuk) { c.writeHead(200, { "Content-Type": "application/json" }); return c.end("{bozuk json"); }
          const bas = /^s\d+$/.test(sorgu.pageToken || "") ? Number(sorgu.pageToken.slice(1)) : 0;
          const items = t.mesajlar.slice(bas);
          sayfa = t.mesajlar.length;
          return yaz(c, 200, { kind: "youtube#liveChatMessageListResponse", pollingIntervalMillis: 100, nextPageToken: "s" + sayfa, items });
        }
        return apiHata(c, 404, "notFound");
      }
      yaz(c, 404, { error: "not found" });
    });
  });
  const yazar = (ad, o = {}) => ({ channelId: "UC" + crypto.createHash("md5").update(ad).digest("hex").slice(0, 22), displayName: ad,
    isChatOwner: !!o.sahip, isChatModerator: !!o.moderator, isChatSponsor: !!o.uye, isVerified: false });
  function ekle(type, ek, ad, o = {}) {
    const m = { kind: "youtube#liveChatMessage", id: o.kimlik || "LCC." + crypto.randomBytes(30).toString("base64url"),
      snippet: { type, liveChatId: SOHBET, publishedAt: new Date().toISOString(), hasDisplayContent: true, ...ek }, authorDetails: yazar(ad, o) };
    t.mesajlar.push(m);
    return m;
  }
  Object.assign(t, {
    port,
    onayla() { if (t.sonCihaz) cihazlar.set(t.sonCihaz, "onay"); },
    reddet() { if (t.sonCihaz) cihazlar.set(t.sonCihaz, "red"); },
    yayinAc(o = {}) { t.bitti = false; t.yayin = { izleyici: o.izleyici === undefined ? 0 : o.izleyici }; },
    yayinKapat() { t.yayin = null; t.bitti = true; },
    sohbet(metin, o = {}) { return ekle("textMessageEvent", { displayMessage: metin, textMessageDetails: { messageText: metin } }, o.ad || "Izleyici", o); },
    superSohbet(ad, mikro, birim, yorum = "") {
      return ekle("superChatEvent", { superChatDetails: { amountMicros: String(mikro), currency: birim, amountDisplayString: birim + " " + mikro / 1e6, userComment: yorum, tier: 2 } }, ad);
    },
    superCikartma(ad, mikro, birim, alt = "") {
      return ekle("superStickerEvent", { superStickerDetails: { amountMicros: String(mikro), currency: birim, amountDisplayString: "", tier: 1, superStickerMetadata: { stickerId: "s1", altText: alt, altTextLanguage: "tr" } } }, ad);
    },
    uyelik(ad) { return ekle("newSponsorEvent", { newSponsorDetails: { memberLevelName: "Üye", isUpgrade: false } }, ad, { uye: true }); },
    uyelikDonumu(ad, ay, yorum = "") { return ekle("memberMilestoneChatEvent", { memberMilestoneChatDetails: { memberLevelName: "Üye", memberMonth: ay, userComment: yorum } }, ad, { uye: true }); },
    uyelikHediye(ad, adet) {
      const m = ekle("membershipGiftingEvent", { membershipGiftingDetails: { giftMembershipsCount: adet, giftMembershipsLevelName: "Üye" } }, ad);
      for (let i = 0; i < adet; i++) ekle("giftMembershipReceivedEvent", { giftMembershipReceivedDetails: { memberLevelName: "Üye", gifterChannelId: m.authorDetails.channelId, associatedMembershipGiftingMessageId: m.id } }, "Alan" + i);
      return m;
    },
    ham(x) { t.mesajlar.push(x); },
    jetonlariBitir() { t.erisimler.clear(); },
    sohbetIstekleri: () => t.istekler.filter((x) => x.yol === "/youtube/v3/liveChat/messages").length,
    apiIstekleri: () => t.istekler.filter((x) => x.yol.startsWith("/youtube/v3/")).length,
    kapat: () => new Promise((r) => { sunucu.closeAllConnections?.(); sunucu.close(() => r()); }),
  });
  await new Promise((r, h) => { sunucu.once("error", h); sunucu.listen(port, "127.0.0.1", r); });
  return t;
}
