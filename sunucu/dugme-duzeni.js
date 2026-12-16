// Düğme listesinin kişisel düzeni (iş kartı DK, karar 5): kullanıcının kendi kategorileri. Ortak ayarın (V) "dugmeDuzeni" alanı;
// veri/ayarlar.json'da durur (yedeğe kendiliğinden girer). Yazma diğer tanımlar gibi sadece bilgisayar ya da Sahip (komutlar.js
// tanimYazabilir; Normal ve Kilitli kendiKaydi ile reddedilir); kimden gelirse gelsin, yedekten ve ayar geçmişinden de bu denetimden
// geçer (komutlar.js vGecerli).
//
// Varsayılan gruplar kodda kalır (arayuz/js/kutuphane.js); burada sadece fark durur:
//   { surum: 1, sira: [grup], gizli: [grup], ad: [[varsayılan grup, ad]], yeni: [{ id, ad }], tasi: [[düğme anahtarı, grup]] }
// Grup kimliği: VARSAYILAN_GRUPLAR'dan biri, "k:<V.kategoriler kimliği>" ya da "y:<yeni kimliği>". Düğme anahtarı:
// "b:<V.kutuphane kimliği>" (kullanıcının kendi düğmesi) ya da "<görev türü>:<hedef>…" (görev türü GOREV_TURLERI'nden).
// Adlar güvenilmeyen yazıdır: boy sınırı, denetim/yön çeviren karakter yok; arayüz her yerde yazı olarak basar (HTML değil).
// Eşler nesne değil dizi: anahtar olarak "__proto__" / "constructor" hiçbir yere yazılmaz.

// arayuz/js/kutuphane.js kutuphane() içindeki grupların kimlikleriyle aynı (guvenlik-denetim karşılaştırır)
export const VARSAYILAN_GRUPLAR = ["kendi", "duzenlenmis", "klasor", "sahneler", "ses", "kaynaklar", "filtreler", "gecisler", "kameralar", "yayinKayit",
  "otomasyonlar", "makrolar", "sesEfektleri", "sayaclar", "listeler", "tekerlek", "bilgisayar", "topuzlar", "yayinEkranlari", "kurgu", "gostergeler"];
// arayuz/js/veri.js GOREVLER anahtarlarıyla aynı (guvenlik-denetim karşılaştırır)
export const GOREV_TURLERI = ["sahne", "ses", "sahneSes", "kaynak", "yayin", "kayit", "replay", "molaUzat", "molaKisalt", "bantGoster", "kayanBant",
  "otomasyon", "kesIsareti", "kurguIsareti", "sayfa", "coklu", "kisayol", "filtre", "gecis", "sanalKamera", "studyo", "ekranGoruntusu", "fotoAl",
  "klipAl", "tamEkran", "kameraKonum", "makro", "makroDurdur", "sesDurdur", "sayac", "sayacArti", "sayacEksi", "sayacSifirla", "programGecis",
  "klasorOgesi", "tekerlek", "kaydirici", "dokunmatik", "topuz", "yayinDurumu", "bilgisayarDurumu", "saat", "sayacGosterge", "medya", "gorevCubugu",
  "gorevListesi", "gorevTamam", "bilgiBandi", "grup"];
export const SINIR = { yeni: 40, ad: 24, liste: 200, tasi: 2000, anahtar: 240 };
const ALANLAR = new Set(["surum", "sira", "gizli", "ad", "yeni", "tasi"]);
const KIMLIK = /^[A-Za-z0-9_-]{1,32}$/;
// Denetim karakterleri, satır/paragraf ayırıcı, yön çeviren ve görünmez biçim karakterleri
const KIRLI = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u034f\u2065]/u;

function duzNesne(x) { return !!x && typeof x === "object" && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype; }
export function adGecerli(a) { return typeof a === "string" && a.trim().length > 0 && a.length <= SINIR.ad && !KIRLI.test(a); }
function anahtarGecerli(a, kendiDugmeler) {
  if (typeof a !== "string" || a.length > SINIR.anahtar || KIRLI.test(a)) return false;
  if (a.startsWith("b:")) return kendiDugmeler.has(a.slice(2));
  const i = a.indexOf(":"), tur = i < 0 ? a : a.slice(0, i);
  return GOREV_TURLERI.includes(tur);
}
function tekil(l) { return new Set(l).size === l.length; }

export function dugmeDuzeniGecerli(V) {
  const d = V && V.dugmeDuzeni;
  if (d === undefined) return true;
  if (!duzNesne(d) || Object.keys(d).some((k) => !ALANLAR.has(k))) return false;
  if (d.surum !== undefined && d.surum !== 1) return false;
  // Yeni kategoriler
  const yeni = d.yeni === undefined ? [] : d.yeni;
  if (!Array.isArray(yeni) || yeni.length > SINIR.yeni) return false;
  if (!yeni.every((k) => duzNesne(k) && Object.keys(k).every((a) => a === "id" || a === "ad") && typeof k.id === "string" && KIMLIK.test(k.id) && adGecerli(k.ad))) return false;
  if (!tekil(yeni.map((k) => k.id))) return false;
  // Bilinen grup kimlikleri: varsayılanlar, kullanıcının Kütüphane kategorileri, yeni kategoriler
  const gruplar = new Set(VARSAYILAN_GRUPLAR);
  for (const kt of Array.isArray(V.kategoriler) ? V.kategoriler : []) if (kt && typeof kt.id === "string" && KIMLIK.test(kt.id)) gruplar.add("k:" + kt.id);
  for (const k of yeni) gruplar.add("y:" + k.id);
  const grupListesi = (l) => l === undefined || (Array.isArray(l) && l.length <= SINIR.liste && l.every((g) => typeof g === "string" && gruplar.has(g)) && tekil(l));
  if (!grupListesi(d.sira) || !grupListesi(d.gizli)) return false;
  // Varsayılan grubun yeni adı (Kütüphane kategorisinin adı kendi kaydında, yeni kategorininki "yeni"de)
  if (d.ad !== undefined) {
    if (!Array.isArray(d.ad) || d.ad.length > VARSAYILAN_GRUPLAR.length) return false;
    if (!d.ad.every((x) => Array.isArray(x) && x.length === 2 && VARSAYILAN_GRUPLAR.includes(x[0]) && adGecerli(x[1]))) return false;
    if (!tekil(d.ad.map((x) => x[0]))) return false;
  }
  // Düğme → kategori
  if (d.tasi !== undefined) {
    if (!Array.isArray(d.tasi) || d.tasi.length > SINIR.tasi) return false;
    const kendi = new Set((Array.isArray(V.kutuphane) ? V.kutuphane : []).map((k) => k && k.id).filter((x) => typeof x === "string"));
    if (!d.tasi.every((x) => Array.isArray(x) && x.length === 2 && anahtarGecerli(x[0], kendi) && typeof x[1] === "string" && gruplar.has(x[1]))) return false;
    if (!tekil(d.tasi.map((x) => x[0]))) return false;
  }
  return true;
}
