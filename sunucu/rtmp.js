// RTMP (iş kartı U, 2. adım): yerel çoklu yayının protokol katmanı. Saf Node (net, tls, crypto); paket ve ek program yok.
// Yayın YENİDEN KODLANMAZ: OBS'ten gelen ses/görüntü/veri mesajlarının içeriği (yük) hedefe bayt bayt aynı yazılır; sadece RTMP'nin
// kendi zarfı (parça başlıkları, zaman damgası tabanı) yeniden kurulur.
// Kaynak: Adobe RTMP 1.0 belgesi (21.12.2012) ve Gelişmiş RTMP (Veovera) belgesi okunarak yazıldı; başka projeden kod alınmadı.
//
// İçindekiler:
//   amfYaz / amfOku          AMF0 (komut ve veri mesajlarının biçimi); okuyucu güvenilmeyen girdiye karşı sınırlı (derinlik, adet, boy)
//   ParcaOkuyucu / parcala   RTMP parça (chunk) akışını mesajlara çevirir / mesajı parçalara böler
//   yerelAlici(o)            OBS'in bağlandığı sunucu: sadece verilen adreste (127.0.0.1) dinler, tek yayıncı, yerel anahtar şart
//   hedefGonderici(o)        platforma RTMP ya da RTMPS (TLS, sertifika denetimi açık) ile bağlanıp yayını gönderen istemci
//   BaslangicBilgisi         onMetaData + ses/görüntü dizi başlıkları + son anahtar kareden beri gelenler (sonradan bağlanan hedef için)
//   adresIncele / adresCoz   "rtmp(s)://sunucu[:port][/uygulama[/...]]" doğrulama (uygulama boş olabilir; red nedeniyle)
// Dışarıdan gelen her bayt güvenilmeyen girdidir: boy sınırları, zaman aşımları; bozuk akış sadece o bağlantıyı kapatır.
import net from "node:net";
import tls from "node:tls";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";

// ---------------------------------------------------------------- sınırlar
export const SINIR = {
  parcaBoyu: 65536,          // karşı tarafın isteyebileceği en büyük parça boyu (OBS 4096 kullanır)
  komutBoyu: 64 * 1024,      // komut/denetim mesajı en çok
  mesajBoyu: 16 * 1024 * 1024 - 1, // RTMP başlığındaki 3 baytlık boy zaten bunu geçemez
  akisSayisi: 64,            // aynı anda açık parça akışı (csid)
  amfDerinlik: 8, amfAdet: 256, amfYazi: 64 * 1024,
  elSikisma: 10000,          // el sıkışma + bağlanma süresi (ms)
  sessiz: 30000,             // yayın sırasında bu kadar veri gelmezse bağlantı kapanır
  baslangicBellek: 24 * 1024 * 1024, // son anahtar kareden beri saklanan en çok (8 Mbps × ~20 sn)
  yarimToplam: 32 * 1024 * 1024,     // bütün akışlarda yarım kalmış mesajlar en çok
  hedefKuyruk: 32 * 1024 * 1024,     // hedefe yazılamayıp bekleyen en çok; aşılırsa hedef "yetişemiyor" diye kapanır
};
const GONDER_PARCA = 4096;

// ---------------------------------------------------------------- AMF0
const AMF = { sayi: 0, mantik: 1, yazi: 2, nesne: 3, bos: 5, tanimsiz: 6, dizi: 8, nesneSonu: 9, sikiDizi: 10, tarih: 11, uzunYazi: 12 };
function yaziYaz(s) { const b = Buffer.from(s, "utf8"); const h = Buffer.alloc(2); h.writeUInt16BE(b.length); return Buffer.concat([h, b]); }
function degerYaz(v) {
  if (v === null) return Buffer.from([AMF.bos]);
  if (v === undefined) return Buffer.from([AMF.tanimsiz]);
  if (typeof v === "number") { const b = Buffer.alloc(9); b[0] = AMF.sayi; b.writeDoubleBE(v, 1); return b; }
  if (typeof v === "boolean") return Buffer.from([AMF.mantik, v ? 1 : 0]);
  if (typeof v === "string") {
    const b = Buffer.from(v, "utf8");
    if (b.length > 0xffff) { const h = Buffer.alloc(5); h[0] = AMF.uzunYazi; h.writeUInt32BE(b.length, 1); return Buffer.concat([h, b]); }
    return Buffer.concat([Buffer.from([AMF.yazi]), yaziYaz(v)]);
  }
  if (typeof v === "object") {
    const p = [Buffer.from([AMF.nesne])];
    for (const [k, d] of Object.entries(v)) { p.push(yaziYaz(k), degerYaz(d)); }
    p.push(Buffer.from([0, 0, AMF.nesneSonu]));
    return Buffer.concat(p);
  }
  throw new TypeError("AMF0: desteklenmeyen değer"); // dil-tr
}
export function amfYaz(...degerler) { return Buffer.concat(degerler.map(degerYaz)); }

// Güvenilmeyen girdiyi okur. Bozuk ya da sınır aşan girdide hata fırlatır (çağıran bağlantıyı kapatır).
// Nesneler prototipsiz (Object.create(null)): "__proto__" gibi adlar zarar veremez.
export function amfOku(buf) {
  let i = 0, adet = 0;
  const gerek = (n) => { if (i + n > buf.length) throw new Error("amf:kisa"); };
  const yazi = (uzun) => {
    gerek(uzun ? 4 : 2); const n = uzun ? buf.readUInt32BE(i) : buf.readUInt16BE(i); i += uzun ? 4 : 2;
    if (n > SINIR.amfYazi) throw new Error("amf:uzun"); gerek(n);
    const s = buf.toString("utf8", i, i + n); i += n; return s;
  };
  const nesneOku = (derinlik) => {
    const o = Object.create(null);
    for (;;) {
      gerek(3);
      if (buf.readUInt16BE(i) === 0 && buf[i + 2] === AMF.nesneSonu) { i += 3; return o; }
      const k = yazi(false);
      o[k] = deger(derinlik + 1);
    }
  };
  const deger = (derinlik) => {
    if (derinlik > SINIR.amfDerinlik) throw new Error("amf:derin");
    if (++adet > SINIR.amfAdet) throw new Error("amf:cok");
    gerek(1); const t = buf[i++];
    switch (t) {
      case AMF.sayi: gerek(8); i += 8; return buf.readDoubleBE(i - 8);
      case AMF.mantik: gerek(1); return buf[i++] !== 0;
      case AMF.yazi: return yazi(false);
      case AMF.uzunYazi: return yazi(true);
      case AMF.nesne: return nesneOku(derinlik);
      case AMF.bos: return null;
      case AMF.tanimsiz: return undefined;
      case AMF.dizi: gerek(4); i += 4; return nesneOku(derinlik); // ECMA dizisi: sayısı yol gösterir, sonu işaretle biter
      case AMF.sikiDizi: {
        gerek(4); const n = buf.readUInt32BE(i); i += 4;
        if (n > SINIR.amfAdet) throw new Error("amf:cok");
        const d = []; for (let k = 0; k < n; k++) d.push(deger(derinlik + 1)); return d;
      }
      case AMF.tarih: gerek(10); i += 10; return buf.readDoubleBE(i - 10);
      default: throw new Error("amf:tur");
    }
  };
  const sonuc = [];
  while (i < buf.length) sonuc.push(deger(0));
  return sonuc;
}

// ---------------------------------------------------------------- mesaj türleri
export const TUR = { parcaBoyu: 1, iptal: 2, onay: 3, kullanici: 4, pencere: 5, bantGenisligi: 6, ses: 8, goruntu: 9, veri3: 15, komut3: 17, veri: 18, komut: 20, toplu: 22 };
const KONTROL = new Set([TUR.parcaBoyu, TUR.iptal, TUR.onay, TUR.kullanici, TUR.pencere, TUR.bantGenisligi]);

// ---------------------------------------------------------------- parça okuyucu
// Akışı (Buffer parçaları) alır, tamamlanan her mesajı "mesaj" olayıyla verir: { tur, akis, zaman, yuk }. Bozuk akışta "hata".
export class ParcaOkuyucu extends EventEmitter {
  constructor() {
    super();
    this.parcaBoyu = 128;
    this.tampon = Buffer.alloc(0);
    this.akislar = new Map(); // csid → { zaman, delta, boy, tur, akis, genisZaman, parcalar[], alinan }
    this.bozuk = false;
    this.yarim = 0; // bütün akışlarda tamamlanmamış mesajların toplam baytı (çok akışla bellek doldurmaya karşı)
  }
  ekle(veri) {
    if (this.bozuk) return;
    this.tampon = this.tampon.length ? Buffer.concat([this.tampon, veri]) : veri;
    try { while (this.birParca()); }
    catch (h) { this.bozuk = true; this.emit("hata", h); }
  }
  birParca() {
    const b = this.tampon;
    if (b.length < 1) return false;
    let i = 0;
    const fmt = b[0] >> 6;
    let csid = b[0] & 0x3f; i = 1;
    if (csid === 0) { if (b.length < 2) return false; csid = 64 + b[1]; i = 2; }
    else if (csid === 1) { if (b.length < 3) return false; csid = 64 + b[1] + b[2] * 256; i = 3; }
    const basBoy = [11, 7, 3, 0][fmt];
    if (b.length < i + basBoy) return false;
    let a = this.akislar.get(csid);
    if (!a) {
      if (fmt !== 0) throw new Error("rtmp:ilkParcaTur0Degil");
      if (this.akislar.size >= SINIR.akisSayisi) throw new Error("rtmp:cokAkis");
      a = { zaman: 0, delta: 0, boy: 0, tur: 0, akis: 0, genisZaman: false, parcalar: [], alinan: 0 };
      this.akislar.set(csid, a);
    }
    const yeniMesaj = a.alinan === 0;
    let zamanAlani = 0, boy = a.boy, tur = a.tur, akis = a.akis;
    if (fmt <= 2) zamanAlani = b.readUIntBE(i, 3);
    if (fmt <= 1) { boy = b.readUIntBE(i + 3, 3); tur = b[i + 6]; }
    if (fmt === 0) akis = b.readUInt32LE(i + 7);
    i += basBoy;
    let genis = fmt <= 2 ? zamanAlani === 0xffffff : a.genisZaman;
    let genisDeger = 0;
    if (genis) { if (b.length < i + 4) return false; genisDeger = b.readUInt32BE(i); i += 4; }
    if (!yeniMesaj && fmt !== 3) throw new Error("rtmp:yarimMesaj"); // bir mesajın parçaları arasında başlık değişemez
    if (boy > SINIR.mesajBoyu) throw new Error("rtmp:buyuk");
    if (KONTROL.has(tur) || tur === TUR.komut || tur === TUR.komut3) { if (boy > SINIR.komutBoyu) throw new Error("rtmp:buyukKomut"); }
    const kalan = boy - a.alinan;
    const n = Math.min(kalan, this.parcaBoyu);
    if (b.length < i + n) return false;
    // Başlık tamam: akış durumunu şimdi güncelle (yarım parçada geri dönülebilsin diye yukarıda değiştirilmedi)
    if (yeniMesaj) {
      const z = genis ? genisDeger : zamanAlani;
      if (fmt === 0) { a.zaman = z; a.delta = 0; }
      else if (fmt === 1 || fmt === 2) { a.delta = z; a.zaman = (a.zaman + z) >>> 0; }
      else a.zaman = (a.zaman + a.delta) >>> 0; // tür 3 yeni mesaj: önceki fark tekrar
      a.boy = boy; a.tur = tur; a.akis = akis; a.genisZaman = genis;
    }
    a.parcalar.push(b.subarray(i, i + n)); a.alinan += n; this.yarim += n;
    if (this.yarim > SINIR.yarimToplam) throw new Error("rtmp:cokYarim");
    this.tampon = b.subarray(i + n);
    if (a.alinan >= a.boy) {
      const yuk = a.parcalar.length === 1 ? Buffer.from(a.parcalar[0]) : Buffer.concat(a.parcalar);
      this.yarim -= a.alinan; a.parcalar = []; a.alinan = 0;
      if (a.tur === TUR.parcaBoyu) {
        if (yuk.length < 4) throw new Error("rtmp:bozukKontrol");
        const p = yuk.readUInt32BE(0) & 0x7fffffff;
        if (p < 1 || p > SINIR.parcaBoyu) throw new Error("rtmp:parcaBoyu");
        this.parcaBoyu = p;
      }
      this.emit("mesaj", { tur: a.tur, akis: a.akis, zaman: a.zaman, yuk });
    }
    return true;
  }
}

// Mesajı parçalara böler: ilk parça tür 0 başlık (mutlak zaman), devamı tür 3. Zaman 0xFFFFFF'i geçerse geniş zaman alanı
// her parçada yazılır (OBS'in kullandığı kütüphane ve FFmpeg de böyle bekler).
export function parcala({ csid, tur, akis = 0, zaman = 0, yuk }, parcaBoyu = GONDER_PARCA) {
  const genis = zaman >= 0xffffff;
  const bas = (fmt) => {
    const t = csid < 64 ? Buffer.from([(fmt << 6) | csid]) : Buffer.from([fmt << 6, csid - 64]);
    if (fmt === 0) {
      const h = Buffer.alloc(11);
      h.writeUIntBE(genis ? 0xffffff : zaman, 0, 3); h.writeUIntBE(yuk.length, 3, 3); h[6] = tur; h.writeUInt32LE(akis, 7);
      return genis ? Buffer.concat([t, h, u32(zaman)]) : Buffer.concat([t, h]);
    }
    return genis ? Buffer.concat([t, u32(zaman)]) : t;
  };
  const p = [];
  for (let i = 0; i === 0 || i < yuk.length; i += parcaBoyu) { p.push(bas(i === 0 ? 0 : 3), yuk.subarray(i, i + parcaBoyu)); if (!yuk.length) break; }
  return Buffer.concat(p);
}
function u32(n) { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }

// Denetim mesajları
const kontrol = (tur, yuk) => parcala({ csid: 2, tur, akis: 0, zaman: 0, yuk });
const parcaBoyuMesaji = (n) => kontrol(TUR.parcaBoyu, u32(n));
const pencereMesaji = (n) => kontrol(TUR.pencere, u32(n));
const bantMesaji = (n) => { const b = Buffer.alloc(5); b.writeUInt32BE(n); b[4] = 2; return kontrol(TUR.bantGenisligi, b); };
const onayMesaji = (n) => kontrol(TUR.onay, u32(n));
const kullaniciMesaji = (olay, ...sayilar) => { const b = Buffer.alloc(2 + 4 * sayilar.length); b.writeUInt16BE(olay); sayilar.forEach((s, k) => b.writeUInt32BE(s >>> 0, 2 + 4 * k)); return kontrol(TUR.kullanici, b); };
const komutMesaji = (akis, ...degerler) => parcala({ csid: akis ? 8 : 3, tur: TUR.komut, akis, zaman: 0, yuk: amfYaz(...degerler) });

// Karşıdan gelen onay/ping gibi denetim mesajlarının ortak işlenmesi (iki tarafta da)
function denetimIsle(m, okuyucu, soket, durum) {
  if (m.tur === TUR.pencere && m.yuk.length >= 4) { durum.pencere = m.yuk.readUInt32BE(0) || 0; return true; }
  if (m.tur === TUR.kullanici && m.yuk.length >= 6 && m.yuk.readUInt16BE(0) === 6) { soket.write(kullaniciMesaji(7, m.yuk.readUInt32BE(2))); return true; } // ping → pong
  return KONTROL.has(m.tur);
}
// Alınan bayt pencereyi doldurdukça onay gönderilir (karşı taraf beklerse akış durmasın)
function onaySay(durum, n, soket) {
  durum.alinan = (durum.alinan + n) >>> 0;
  if (durum.pencere > 0 && ((durum.alinan - durum.sonOnay) >>> 0) >= durum.pencere) { durum.sonOnay = durum.alinan; soket.write(onayMesaji(durum.alinan)); }
}

// ---------------------------------------------------------------- el sıkışma (basit sürüm 3)
const ES = 1536;
function elSikismaSunucu(soket, veri, d) {
  // d: { asama, tampon } — C0+C1 gelince S0+S1+S2 gider, C2 gelince biter. Döner: arta kalan bayt ya da null (bekle)
  d.tampon = d.tampon ? Buffer.concat([d.tampon, veri]) : veri;
  if (d.asama === 0) {
    if (d.tampon.length < 1 + ES) return null;
    if (d.tampon[0] !== 3) throw new Error("rtmp:surum");
    const c1 = d.tampon.subarray(1, 1 + ES);
    const s1 = Buffer.alloc(ES); s1.writeUInt32BE(0, 0); crypto.randomFillSync(s1, 8);
    const s2 = Buffer.from(c1); s2.writeUInt32BE(0, 4); // C1'in yankısı
    soket.write(Buffer.concat([Buffer.from([3]), s1, s2]));
    d.tampon = d.tampon.subarray(1 + ES); d.asama = 1;
  }
  if (d.asama === 1) {
    if (d.tampon.length < ES) return null;
    const artan = d.tampon.subarray(ES); d.tampon = null; d.asama = 2;
    return artan;
  }
  return null;
}
function elSikismaIstemci(soket, veri, d) {
  if (d.asama === undefined) { // C0 + C1 gönder
    const c1 = Buffer.alloc(ES); crypto.randomFillSync(c1, 8);
    soket.write(Buffer.concat([Buffer.from([3]), c1]));
    d.asama = 0; return null;
  }
  d.tampon = d.tampon ? Buffer.concat([d.tampon, veri]) : veri;
  if (d.tampon.length < 1 + 2 * ES) return null;
  if (d.tampon[0] !== 3) throw new Error("rtmp:surum");
  const s1 = d.tampon.subarray(1, 1 + ES);
  const c2 = Buffer.from(s1); c2.writeUInt32BE(0, 4);
  soket.write(c2);
  const artan = d.tampon.subarray(1 + 2 * ES); d.tampon = null; d.asama = 2;
  return artan;
}

// ---------------------------------------------------------------- ses/görüntü yükünden bilgi (içerik değişmez, sadece okunur)
// Görüntü: klasik (FLV) ilk bayt = kare türü << 4 | kodek; AVC/HEVC dizi başlığı = ikinci bayt 0.
//          Gelişmiş RTMP: ilk baytın en üst biti 1; kare türü (bayt >> 4) & 7, paket türü bayt & 0x0F (0 = dizi başlangıcı).
export function goruntuBilgi(y) {
  if (!y || y.length < 1) return { anahtar: false, baslik: false, kodek: "" };
  const b = y[0];
  if (b & 0x80) {
    const kare = (b >> 4) & 7, paket = b & 0x0f;
    const kodek = y.length >= 5 ? y.toString("latin1", 1, 5) : "";
    if (paket === 6) return { anahtar: kare === 1, baslik: false, kodek: "cok", cokIz: true }; // çok izli: bu adımda ayrıştırılmaz
    return { anahtar: kare === 1, baslik: paket === 0, kodek };
  }
  const kare = b >> 4, kodek = b & 0x0f;
  const ad = { 7: "avc1", 12: "hvc1", 13: "av01" }[kodek] || String(kodek);
  return { anahtar: kare === 1, baslik: (kodek === 7 || kodek === 12 || kodek === 13) && y.length >= 2 && y[1] === 0, kodek: ad };
}
// Ses: AAC (biçim 10) dizi başlığı = ikinci bayt 0. Gelişmiş ses (biçim 9): paket türü alt 4 bit, 0 = dizi başlangıcı.
export function sesBilgi(y) {
  if (!y || y.length < 1) return { baslik: false, kodek: "" };
  const bicim = y[0] >> 4;
  if (bicim === 10) return { baslik: y.length >= 2 && y[1] === 0, kodek: "aac" };
  if (bicim === 9) return { baslik: (y[0] & 0x0f) === 0, kodek: y.length >= 5 ? y.toString("latin1", 1, 5) : "" };
  return { baslik: false, kodek: String(bicim) };
}

// ---------------------------------------------------------------- başlangıç bilgisi
// Sonradan bağlanan hedef önce bunları alır: veri (onMetaData), ses ve görüntü dizi başlıkları, sonra son anahtar kareden beri gelen
// bütün mesajlar (çözücü anahtar kareden başlayabilsin). Anahtar kare hiç gelmediyse (ya da sınır aşıldıysa) "hazir" false: hedef
// bir sonraki anahtar kareyi bekler.
export class BaslangicBilgisi {
  constructor() { this.temizle(); }
  temizle() { this.veri = null; this.ses = null; this.goruntu = null; this.grup = []; this.grupBoy = 0; this.hazir = false; }
  ekle(m) {
    if (m.tur === TUR.veri) { if (veriMetaMi(m.yuk)) this.veri = m; return; }
    if (m.tur === TUR.ses) { if (sesBilgi(m.yuk).baslik) { this.ses = m; return; } }
    if (m.tur === TUR.goruntu) {
      const g = goruntuBilgi(m.yuk);
      if (g.baslik) { this.goruntu = m; return; }
      if (g.anahtar) { this.grup = []; this.grupBoy = 0; this.hazir = true; }
    }
    if (!this.hazir || (m.tur !== TUR.ses && m.tur !== TUR.goruntu)) return;
    this.grupBoy += m.yuk.length;
    if (this.grupBoy > SINIR.baslangicBellek) { this.grup = []; this.grupBoy = 0; this.hazir = false; return; }
    this.grup.push(m);
  }
  // Hedefe ilk gidecekler (sıralı)
  liste() { return [this.veri, this.ses, this.goruntu].filter(Boolean).concat(this.hazir ? this.grup : []); }
}
function veriMetaMi(yuk) {
  try { const d = amfOku(yuk.subarray(0, Math.min(yuk.length, 64))); return d.includes("onMetaData"); }
  catch { // başı kesildiği için okunamamış olabilir: ad ilk iki yazıdan birinde
    const s = yuk.toString("latin1", 0, Math.min(yuk.length, 40));
    return s.includes("onMetaData");
  }
}

// ---------------------------------------------------------------- yerel alıcı (OBS buraya gönderir)
// o: { host ("127.0.0.1"), port, uygulama ("yonga"), anahtarDogru(ad) → bool (zamanlamaya dayanıklı karşılaştırma çağıranda),
//      yayinBasladi(), mesaj(m), yayinBitti(neden), uyari(kod) }
// Döner: { kapat(), sayac: { baglanti, red } } ve hazir (Promise: dinlemeye başladı / hata)
export function yerelAlici(o) {
  const soketler = new Set();
  let yayinci = null; // aynı anda tek yayıncı
  const sayac = { baglanti: 0, red: 0, bozuk: 0 };
  const sunucu = net.createServer({ noDelay: true }, (s) => {
    // Sadece bu bilgisayar: dinleme adresi zaten 127.0.0.1; yine de karşı adres denetlenir
    if (!/^(127\.|::1$|::ffff:127\.)/.test(s.remoteAddress || "")) { sayac.red++; s.destroy(); return; }
    // En çok 4 bağlantı; yayın açmamış (publish'siz) olanlardan en çok 2: anahtarsız bağlantılar yuva tutamaz
    if (soketler.size >= 4 || soketler.size - (yayinci ? 1 : 0) >= 2) { sayac.red++; s.destroy(); return; }
    sayac.baglanti++;
    soketler.add(s);
    oturum(s);
  });
  sunucu.maxConnections = 8;
  function oturum(s) {
    const es = { asama: 0 }, okuyucu = new ParcaOkuyucu(), onay = { pencere: 0, alinan: 0, sonOnay: 0 };
    let yayinda = false, bitti = false, akisNo = 0;
    const zaman = setTimeout(() => kapat("zamanAsimi"), SINIR.elSikisma); // el sıkışma + connect + publish'e kadar toplam süre
    const kapat = (neden) => {
      if (bitti) return; bitti = true;
      clearTimeout(zaman); soketler.delete(s);
      s.destroy();
      if (yayinda) { yayinda = false; if (yayinci === s) yayinci = null; o.yayinBitti(neden); }
    };
    s.setTimeout(SINIR.sessiz, () => kapat("sessiz"));
    s.on("error", () => kapat("hata"));
    s.on("close", () => kapat("kapandi"));
    okuyucu.on("hata", () => { sayac.bozuk++; o.uyari && o.uyari("bozuk"); kapat("bozuk"); });
    okuyucu.on("mesaj", (m) => {
      if (bitti) return;
      if (denetimIsle(m, okuyucu, s, onay)) return;
      if (m.tur === TUR.ses || m.tur === TUR.goruntu || m.tur === TUR.veri) {
        if (!yayinda) return; // yayın başlamadan gelen ortam verisi atılır; veri (@setDataFrame onMetaData) hedefe aynen gider
        o.mesaj({ tur: m.tur, zaman: m.zaman, yuk: m.yuk }); return;
      }
      if (m.tur !== TUR.komut) return; // AMF3 ve diğerleri: OBS göndermez, yok sayılır
      let d; try { d = amfOku(m.yuk); } catch { sayac.bozuk++; return kapat("bozuk"); }
      const [ad, islem] = d;
      if (typeof ad !== "string" || typeof islem !== "number") return kapat("bozuk");
      if (ad === "connect") {
        const nesne = d[2] && typeof d[2] === "object" ? d[2] : {};
        if (typeof nesne.app !== "string" || nesne.app.replace(/\/+$/, "") !== o.uygulama) {
          s.write(komutMesaji(0, "_error", islem, null, { level: "error", code: "NetConnection.Connect.Rejected", description: "" }));
          sayac.red++; return setTimeout(() => kapat("uygulama"), 50);
        }
        s.write(Buffer.concat([pencereMesaji(2500000), bantMesaji(2500000), parcaBoyuMesaji(GONDER_PARCA),
          komutMesaji(0, "_result", islem, { fmsVer: "FMS/3,0,1,123", capabilities: 31 }, { level: "status", code: "NetConnection.Connect.Success", description: "", objectEncoding: 0 })]));
        return;
      }
      if (ad === "createStream") { akisNo = 1; s.write(komutMesaji(0, "_result", islem, null, akisNo)); return; }
      if (ad === "publish") {
        const ad2 = d[3];
        if (typeof ad2 !== "string" || !akisNo || !o.anahtarDogru(ad2)) {
          sayac.red++; o.uyari && o.uyari("anahtar");
          s.write(komutMesaji(akisNo, "onStatus", 0, null, { level: "error", code: "NetStream.Publish.BadName", description: "" }));
          return setTimeout(() => kapat("anahtar"), 50);
        }
        if (yayinci && yayinci !== s) {
          sayac.red++;
          s.write(komutMesaji(akisNo, "onStatus", 0, null, { level: "error", code: "NetStream.Publish.BadName", description: "" }));
          return setTimeout(() => kapat("mesgul"), 50);
        }
        const izin = o.yayinBasladi();
        if (izin !== true) {
          s.write(komutMesaji(akisNo, "onStatus", 0, null, { level: "error", code: "NetStream.Publish.Rejected", description: "" }));
          return setTimeout(() => kapat("hedefYok"), 50);
        }
        yayinci = s; yayinda = true; clearTimeout(zaman); // yayın açıldı; bundan sonrası sessizlik zaman aşımıyla
        s.write(Buffer.concat([kullaniciMesaji(0, akisNo), komutMesaji(akisNo, "onStatus", 0, null, { level: "status", code: "NetStream.Publish.Start", description: "" })]));
        return;
      }
      if (ad === "FCUnpublish" || ad === "deleteStream" || ad === "closeStream") {
        if (yayinda) { yayinda = false; if (yayinci === s) yayinci = null; o.yayinBitti("bitti"); }
        return;
      }
      // releaseStream, FCPublish ve diğerleri: cevap gerekmez
    });
    s.on("data", (veri) => {
      if (bitti) return;
      try {
        if (es.asama < 2) { const artan = elSikismaSunucu(s, veri, es); if (artan === null) return; veri = artan; if (!veri.length) return; }
        onaySay(onay, veri.length, s);
        okuyucu.ekle(veri);
      } catch { sayac.bozuk++; kapat("bozuk"); }
    });
  }
  const hazir = new Promise((coz, red) => {
    sunucu.once("error", red);
    sunucu.listen({ host: o.host, port: o.port, exclusive: true }, () => { sunucu.off("error", red); sunucu.on("error", () => {}); coz(); });
  });
  return {
    hazir, sayac,
    adres: () => sunucu.address(),
    kapat() { for (const s of soketler) s.destroy(); soketler.clear(); sunucu.close(); },
  };
}

// ---------------------------------------------------------------- adres
// "rtmp://sunucu[:port][/uygulama[/alt]]" ya da "rtmps://…". Kullanıcı adı/şifre, sorgu ve # kabul edilmez.
// Uygulama (sunucudan sonraki bölüm) boş olabilir: bazı platformlar adresi "rtmps://sunucu/" diye verir (U 3. adım). OBS'in "Özel"
// sunucuda yaptığı gibi (librtmp RTMP_ParseURL/RTMP_SetupURL): uygulama boş gönderilir, tcUrl adresin verildiği hâlidir; ad uydurulmaz.
// adresIncele(adres) → { a } ya da { neden }: reddedilen adreste ekrana gerçek neden gider (sunucu.cokluYayin.adres.<neden>).
export function adresIncele(adres) {
  if (typeof adres !== "string" || !adres) return { neden: "bos" };
  if (adres.length > 512) return { neden: "uzun" };
  if (/[\s\p{Cc}\p{Cf}]/u.test(adres)) return { neden: "bosluk" };
  if (!/^rtmps?:\/\//i.test(adres)) return { neden: "protokol" };
  let u; try { u = new URL(adres); } catch { return { neden: "sunucu" }; }
  if (u.protocol !== "rtmp:" && u.protocol !== "rtmps:") return { neden: "protokol" };
  if (!u.hostname) return { neden: "sunucu" };
  if (u.username || u.password) return { neden: "kullanici" };
  if (u.search || u.hash || /[?#]/.test(adres)) return { neden: "sorgu" };
  let uygulama; try { uygulama = decodeURIComponent(u.pathname.replace(/^\/+/, "").replace(/\/+$/, "")); } catch { return { neden: "yol" }; } // bozuk % kodu
  if (uygulama.length > 256 || /[\p{Cc}]/u.test(uygulama)) return { neden: "yol" };
  const guvenli = u.protocol === "rtmps:";
  const port = u.port ? Number(u.port) : (guvenli ? 443 : 1935);
  const host = u.hostname.replace(/^\[|\]$/g, "");
  return { a: { guvenli, host, port, uygulama, tcUrl: uygulama ? `${u.protocol}//${u.host}/${uygulama}` : `${u.protocol}//${u.host}${u.pathname}` } };
}
export function adresCoz(adres) { return adresIncele(adres).a || null; }
// Yapıştırılan adresin başındaki/sonundaki boşluk ve görünmez işaretler (sıfır genişlikli boşluk vb.) kırpılır; içtekiler kırpılmaz (reddedilir).
// Çok uzun girdi kırpılmadan döner (adresIncele "uzun" der): ortası uzun boşluklu yazıda kırpma ifadesi karesel yavaşlar (U 3. inceleme K1).
export function adresTemizle(adres) {
  if (typeof adres !== "string" || adres.length > 2048) return adres;
  return adres.replace(/^[\s\p{Cc}\p{Cf}]+|[\s\p{Cc}\p{Cf}]+$/gu, "");
}
// Adres yolunda yayın anahtarına eşit bölüm (bir ya da, anahtarda "/" varsa, ardışık birkaç parça) çıkarılır: platformun "tam adres"i
// (rtmps://sunucu/ANAHTAR, rtmps://sunucu/app/ANAHTAR) yapıştırılınca anahtar adreste düz yazı kalmaz (U 3. inceleme O1).
// Döner: yeni adres (eşit bölüm yoksa verilenin aynısı) ya da null (kalan adres geçersiz).
export function adrestenAnahtarCikar(adres, anahtar) {
  const a = adresCoz(adres);
  if (!a || typeof anahtar !== "string" || !anahtar || !a.uygulama) return adres;
  const p = a.uygulama.split("/"), k = anahtar.split("/"), kalan = [];
  let degisti = false;
  for (let i = 0; i < p.length;) {
    if (i + k.length <= p.length && k.every((x, j) => p[i + j] === x)) { i += k.length; degisti = true; continue; }
    kalan.push(p[i]); i++;
  }
  if (!degisti) return adres;
  const yeni = `${a.guvenli ? "rtmps" : "rtmp"}://${new URL(adres).host}/${kalan.filter(Boolean).join("/")}`;
  return adresCoz(yeni) ? yeni : null;
}

// ---------------------------------------------------------------- hedef gönderici (platforma)
// o: { adres (adresCoz sonucu), anahtar, ca (isteğe bağlı ek güvenilir sertifikalar; sadece kopya ortam denemesi),
//      durum(d, kod) d: "baglaniyor" | "bagli" | "hata" | "kapandi" }
// Döner: { gonder(m) (başlangıç bilgisi bağlandıktan sonra çağıranca), kapat(), bekleyen() }
export function hedefGonderici(o) {
  const a = o.adres;
  let s, bitti = false, bagli = false, akisNo = 0, tabanZaman = null;
  const es = {}, okuyucu = new ParcaOkuyucu(), onay = { pencere: 0, alinan: 0, sonOnay: 0 };
  const bitir = (d, kod) => {
    if (bitti) return; bitti = true; bagli = false;
    clearTimeout(zaman);
    try { s && s.destroy(); } catch { /* önemsiz */ }
    o.durum(d, kod);
  };
  const zaman = setTimeout(() => bitir("hata", "zamanAsimi"), SINIR.elSikisma + 5000);
  const ayar = { host: a.host, port: a.port, noDelay: true };
  if (a.guvenli) {
    s = tls.connect({ ...ayar, servername: net.isIP(a.host) ? undefined : a.host, minVersion: "TLSv1.2", rejectUnauthorized: true,
      ...(o.ca ? { ca: [...tls.rootCertificates, ...o.ca] } : {}) });
    s.once("secureConnect", () => elSikismaIstemci(s, null, es));
  } else {
    s = net.connect(ayar);
    s.once("connect", () => elSikismaIstemci(s, null, es));
  }
  o.durum("baglaniyor");
  s.on("error", (h) => bitir("hata", h && /CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ERR_TLS/.test(h.code || "") ? "sertifika" : "baglanamadi"));
  s.on("close", () => bitir(bagli ? "kapandi" : "hata", bagli ? "" : "baglanamadi"));
  s.setTimeout(SINIR.sessiz * 2, () => bitir("hata", "sessiz"));
  okuyucu.on("hata", () => bitir("hata", "bozuk"));
  okuyucu.on("mesaj", (m) => {
    if (bitti || denetimIsle(m, okuyucu, s, onay)) return;
    if (m.tur !== TUR.komut) return;
    let d; try { d = amfOku(m.yuk); } catch { return bitir("hata", "bozuk"); }
    const [ad, islem] = d;
    if (ad === "_result" && islem === 1) {
      s.write(Buffer.concat([komutMesaji(0, "releaseStream", 2, null, o.anahtar), komutMesaji(0, "FCPublish", 3, null, o.anahtar), komutMesaji(0, "createStream", 4, null)]));
      return;
    }
    if (ad === "_result" && islem === 4) {
      akisNo = typeof d[3] === "number" && d[3] > 0 && d[3] < 1e6 ? d[3] : 1;
      s.write(komutMesaji(akisNo, "publish", 5, null, o.anahtar, "live"));
      return;
    }
    if (ad === "_error") return bitir("hata", islem === 1 ? "reddedildi" : "anahtarReddedildi");
    if (ad === "onStatus") {
      const bilgi = d[3] && typeof d[3] === "object" ? d[3] : {};
      const kod = typeof bilgi.code === "string" ? bilgi.code : "";
      if (kod === "NetStream.Publish.Start") { bagli = true; clearTimeout(zaman); o.durum("bagli"); return; }
      if (/BadName|Rejected|Failed|Unauthorized|BadConnection/.test(kod) || bilgi.level === "error") return bitir("hata", "anahtarReddedildi");
    }
  });
  s.on("data", (veri) => {
    if (bitti) return;
    try {
      if (es.asama !== 2) { const artan = elSikismaIstemci(s, veri, es); if (artan === null) return; veri = artan;
        s.write(Buffer.concat([parcaBoyuMesaji(GONDER_PARCA),
          komutMesaji(0, "connect", 1, { app: a.uygulama, type: "nonprivate", flashVer: "FMLE/3.0 (compatible; yongastream)", tcUrl: a.tcUrl })]));
        if (!veri.length) return; }
      onaySay(onay, veri.length, s);
      okuyucu.ekle(veri);
    } catch { bitir("hata", "bozuk"); }
  });
  return {
    bagli: () => bagli && !bitti,
    bekleyen: () => (s ? s.writableLength : 0),
    // m: { tur, zaman, yuk }. Zaman bu hedefe giden ilk mesajdan başlar (sonradan bağlanan ya da yeniden bağlanan hedef 0'dan başlar).
    gonder(m, sifirZaman = false) {
      if (!bagli || bitti) return false;
      if (s.writableLength > SINIR.hedefKuyruk) { bitir("hata", "yetismiyor"); return false; }
      let z = 0;
      if (!sifirZaman) { if (tabanZaman === null) tabanZaman = m.zaman; z = (m.zaman - tabanZaman) >>> 0; if (z > 0x7fffffff) z = 0; }
      s.write(parcala({ csid: m.tur === TUR.ses ? 4 : m.tur === TUR.goruntu ? 6 : 5, tur: m.tur, akis: akisNo, zaman: z, yuk: m.yuk }));
      return true;
    },
    kapat() {
      if (bitti) return;
      try { if (bagli) s.write(Buffer.concat([komutMesaji(0, "FCUnpublish", 6, null, o.anahtar), komutMesaji(0, "deleteStream", 7, null, akisNo)])); } catch { /* önemsiz */ }
      bitti = true; bagli = false; clearTimeout(zaman);
      try { s.end(); setTimeout(() => s.destroy(), 1000).unref(); } catch { /* önemsiz */ }
      o.durum("kapandi");
    },
  };
}

// ---------------------------------------------------------------- deneme yardımcıları (duman testi; programda kullanılmaz)
// Sahte OBS (yayıncı istemci) ve sahte platform (alıcı sunucu) aynı protokol katmanıyla kurulur. Karşı uç olarak gerçek OBS ve
// gerçek platform DEĞİLDİR; o deneme elle yapılır.
export { elSikismaIstemci as _elSikismaIstemci, elSikismaSunucu as _elSikismaSunucu, komutMesaji as _komutMesaji, parcaBoyuMesaji as _parcaBoyuMesaji,
  pencereMesaji as _pencereMesaji, bantMesaji as _bantMesaji, kullaniciMesaji as _kullaniciMesaji, onaySay as _onaySay, denetimIsle as _denetimIsle };
