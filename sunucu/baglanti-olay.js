// Bağlantı merkezinin olay katmanı: platformu bilmeyen sabit olay türleri ve her olayın doğrulaması (saf; denetimler doğrudan çağırır).
// sunucu/baglantilar.js buradan alır ve aynı adlarla dışarı verir. Dış metin güvenilmeyen girdidir: biçim, boy ve izinli alanlar
// denetlenir, görünmez/denetim karakterleri temizlenir.

// baskin: başka yayıncı izleyicileriyle geldi (adet = izleyici); odul: kanal puanı ödülü alındı (baslik = ödülün adı, metin = yazdığı)
export const OLAY_TURLERI = ["sohbet", "komut", "takip", "abone", "hediyeAbone", "bagis", "baskin", "odul"];
export const ROLLER = ["yayinci", "moderator", "abone", "vip", "dogrulanmis"];

// ---------------------------------------------------------------- olay doğrulama (saf; denetimler doğrudan çağırır)
// Sınırlar: ham yazı bu boyları geçerse olay reddedilir ("uzun"); temizlendikten sonra boş kalan ad reddedilir ("bozuk").
// adet: baskında izleyici sayısı da olabilir (büyük kanallar)
export const SINIR = { kullanici: 64, metin: 500, baslik: 64, adet: 1000000, tutar: 10000000, kimlik: 64, roller: 8, rozetler: 6, rozetAd: 40, rozetResim: 500 };
const ALANLAR = new Set(["tur", "platform", "kullanici", "metin", "baslik", "adet", "tutar", "birim", "roller", "kimlik", "anonim", "rozetler", "disKanal"]);
// disKanal (sadece sohbet): true → mesaj başka kanaldan geldi (ortak sohbet). Sohbette görünür; rolü ve rozeti burada düşürülür, komut türetilmez.
// rozetler (sadece sohbet): [{ ad, resim }] platformun rozet resmi (resim-yolu.js bu adresi parçanın tanıttığı kökenlerle ayrıca denetler).
// Bozuk rozet sadece atılır; mesaj yine geçer (rozet sohbeti bozmaz).
// anonim: true → adını gizleyen destekçi (hediye abone, bağış); o zaman ad yoktur. Başka türde anonim olmaz.
const ANONIM_TURLER = ["hediyeAbone", "bagis"];
// Denetim (\p{Cc}) ve biçim (\p{Cf}: yön değiştirme, sıfır genişlik) karakterleri ve satır/paragraf ayırıcılar
const GORUNMEZ = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
// Üst üste binen harf işaretleri ("Zalgo"; KU 2): bir harfin üstüne/altına yüzlerce işaret yığılıp komşu satırlar karalanamasın. Gerçek
// yazılar sığar: her yazıda kullanılan işaretlerden (U+0300…, Arapça harekeler) 3, yer kaplamayan işaretten 4 (Tibetçe, Birmanca),
// toplam 6 (Birmanca yan işaretler). Fazlası atılır.
const ortakIsaret = /\p{Script=Inherited}/u, yersizIsaret = /[\p{Mn}\p{Me}]/u;
function isaretSinirla(dizi) {
  let ortak = 0, yersiz = 0, hepsi = 0, c = "";
  for (const i of dizi) {
    const o = ortakIsaret.test(i), y = yersizIsaret.test(i);
    if (hepsi >= 6 || (o && ortak >= 3) || (y && yersiz >= 4)) continue;
    hepsi++; if (o) ortak++; if (y) yersiz++;
    c += i;
  }
  return c;
}
export const temizle = (s) => s.replace(GORUNMEZ, "").replace(/\p{M}{4,}/gu, isaretSinirla).replace(/\s+/g, " ").trim();
const KOMUT = /^!([\p{L}\p{N}_]{1,24})$/u;
function red(neden) { return { ok: false, neden }; }
// Döner: { ok: true, olay } ya da { ok: false, neden: "bozuk" | "uzun" | "tur" }
export function olayDogrula(ham) {
  if (!ham || typeof ham !== "object" || Array.isArray(ham) || Object.getPrototypeOf(ham) !== Object.prototype) return red("bozuk");
  for (const k of Object.keys(ham)) if (!ALANLAR.has(k)) return red("bozuk");
  const { tur } = ham;
  if (typeof tur !== "string" || !OLAY_TURLERI.includes(tur) || tur === "komut") return red("tur"); // komut sadece türetilir
  if (typeof ham.platform !== "string" || !/^[a-z][a-z0-9]{1,15}$/.test(ham.platform)) return red("bozuk");
  if (ham.anonim !== undefined && (ham.anonim !== true || !ANONIM_TURLER.includes(tur) || ham.kullanici !== undefined)) return red("bozuk");
  if (ham.disKanal !== undefined && (ham.disKanal !== true || tur !== "sohbet")) return red("bozuk");
  const o = { tur, platform: ham.platform };
  if (ham.disKanal) o.disKanal = true;
  if (ham.anonim) o.anonim = true;
  else {
    if (typeof ham.kullanici !== "string") return red("bozuk");
    if (ham.kullanici.length > SINIR.kullanici) return red("uzun");
    o.kullanici = temizle(ham.kullanici);
    if (!o.kullanici) return red("bozuk");
  }
  if (ham.metin !== undefined) {
    if (typeof ham.metin !== "string") return red("bozuk");
    if (ham.metin.length > SINIR.metin) return red("uzun");
    const metin = temizle(ham.metin);
    if (metin) o.metin = metin;
  }
  if (tur === "sohbet" && !o.metin) return red("bozuk");
  if (ham.baslik !== undefined) {
    if (typeof ham.baslik !== "string") return red("bozuk");
    if (ham.baslik.length > SINIR.baslik) return red("uzun");
    const baslik = temizle(ham.baslik);
    if (baslik) o.baslik = baslik;
  }
  if (tur === "odul" && !o.baslik) return red("bozuk");
  if (ham.adet !== undefined) {
    if (!Number.isInteger(ham.adet) || ham.adet < 1 || ham.adet > SINIR.adet) return red("bozuk");
    o.adet = ham.adet;
  }
  if (tur === "hediyeAbone" && o.adet === undefined) o.adet = 1;
  if (ham.tutar !== undefined || ham.birim !== undefined || tur === "bagis") {
    if (typeof ham.tutar !== "number" || !Number.isFinite(ham.tutar) || ham.tutar < 0 || ham.tutar > SINIR.tutar) return red("bozuk");
    if (typeof ham.birim !== "string" || !/^[A-Za-z]{1,12}$/.test(ham.birim)) return red("bozuk");
    o.tutar = Math.round(ham.tutar * 100) / 100; o.birim = ham.birim;
  }
  const roller = ham.roller === undefined ? [] : ham.roller;
  if (!Array.isArray(roller) || roller.length > SINIR.roller || !roller.every((r) => typeof r === "string" && ROLLER.includes(r))) return red("bozuk");
  o.roller = o.disKanal ? [] : [...new Set(roller)];
  if (ham.rozetler !== undefined && !o.disKanal && tur === "sohbet" && Array.isArray(ham.rozetler)) {
    const l = [];
    for (const r of ham.rozetler.slice(0, SINIR.rozetler)) {
      if (!r || typeof r !== "object" || typeof r.ad !== "string" || r.ad.length > SINIR.rozetAd || typeof r.resim !== "string" ||
        r.resim.length > SINIR.rozetResim || !/^https?:\/\/[\x21-\x7e]+$/.test(r.resim)) continue;
      const ad = temizle(r.ad);
      if (ad && !l.some((x) => x.resim === r.resim)) l.push(Object.freeze({ ad, resim: r.resim }));
    }
    if (l.length) o.rozetler = Object.freeze(l);
  }
  if (ham.kimlik !== undefined) {
    if (typeof ham.kimlik !== "string" || ham.kimlik.length > SINIR.kimlik || !/^[A-Za-z0-9._:-]+$/.test(ham.kimlik)) return red("bozuk");
    o.kimlik = ham.kimlik;
  }
  return { ok: true, olay: o };
}
// Sohbet mesajının tamamı "!ad" ise komut adı (küçük harf), değilse "". Argümanlı mesaj komut sayılmaz.
export function komutAdi(metin) {
  const m = typeof metin === "string" ? KOMUT.exec(metin) : null;
  return m ? m[1].toLocaleLowerCase("tr") : "";
}
