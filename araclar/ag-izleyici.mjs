// yongastream · ağ izleyici (sadece denetimlerde; HG 4. parça) · node --import <bu dosya> sunucu/sunucu.js
// Kopya sunucunun açtığı her dışa bağlantıyı (TCP/TLS/HTTP/WebSocket istemcisi, UDP gönderimi, fetch, ad çözme) YONGA_AG_IZ dosyasına
// bir satır olarak yazar; bağlantıyı engellemez. performans-denetim.mjs yayın özeti hazırlanırken yeni bağlantı açılmadığını buradan ölçer.
// Programın kendisi bu dosyayı hiç yüklemez.
import dgram from "node:dgram";
import dns from "node:dns";
import fs from "node:fs";
import net from "node:net";

const DOSYA = process.env.YONGA_AG_IZ;
if (DOSYA) {
  const yaz = (tur, hedef) => { try { fs.appendFileSync(DOSYA, JSON.stringify({ t: Date.now(), tur, hedef: String(hedef) }) + "\n"); } catch { /* önemsiz */ } };
  const baglan = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function (...a) {
    try { const o = a[0] && typeof a[0] === "object" ? (Array.isArray(a[0]) ? a[0][0] : a[0]) : { port: a[0], host: a[1] }; yaz("tcp", o.path || `${o.host || "localhost"}:${o.port}`); } catch { /* önemsiz */ }
    return baglan.apply(this, a);
  };
  const soket = dgram.createSocket;
  dgram.createSocket = function (...a) {
    const s = soket.apply(this, a), gonder = s.send;
    s.send = function (...b) { yaz("udp", b.slice(1).filter((x) => typeof x !== "function").join(":")); return gonder.apply(this, b); };
    return s;
  };
  const cozumle = dns.lookup;
  dns.lookup = function (ad, ...a) { yaz("dns", ad); return cozumle.call(this, ad, ...a); };
  if (typeof globalThis.fetch === "function") {
    const getir = globalThis.fetch;
    globalThis.fetch = function (u, ...a) { yaz("fetch", u && u.url ? u.url : u); return getir.call(this, u, ...a); };
  }
}
