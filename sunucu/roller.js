// Cihaz rolleri (karar 4.12.2026; MAKRO-PLAN §17 "Cihaz rolleri").
//   sahip   : tetikler + tanım yazar (düğme, sayfa, makro, otomasyon, sayaç, liste, ayar). Sayısı sınırsız. Başka cihazın rolünü
//             düşürebilir / yetkisini kaldırabilir; kimseye sahip veremez (sahip verme sadece bilgisayardan, ws.yerel).
//   normal  : sadece tetikler (eski "telefon" davranışı; geçişte bütün eski cihazlar normal olur).
//   kilitli : sadece kendi kilitli sayfasının düğmeleri (yonetici.js kilitDenetle). Hiç ayar kaydı yok.
// Rol veri/cihazlar.json'daki cihaz kaydında durur (cihazlar.js); telefonun söylediğine bakılmaz, ws.cihaz sunucunun kaydıdır.
// Şifresiz cihaz (anahtarı ağda düz gitmiş olabilir) rolü ne olursa olsun tanım yazamaz.
//
// Tanım yazamayan cihazın ortak ayar kaydı (kendiKaydi): telefon kendini Düzenleyici'ye tanıtır (ölçü, ekran yapısı;
// arayuz/js/baslat.js cihazKendiniTanit). Sadece bu alanlar kabul edilir, gerisi sunucudaki haliyle kalır.
export const ROLLER = ["sahip", "normal", "kilitli"];
export const ROL_ADI = { sahip: "Sahip", normal: "Normal", kilitli: "Kilitli" };
export function rolGecerli(r) { return typeof r === "string" && ROLLER.includes(r); }
export function cihazRolu(ws) {
  if (!ws) return "normal";
  if (ws.yerel) return "bilgisayar";
  const r = ws.cihaz && ws.cihaz.rol;
  return rolGecerli(r) ? r : "normal";
}
// Bütün tanım yazma yolları bunu sorar (araclar/guvenlik-denetim.mjs denetler).
// OBS'e kalıcı bir şey ekleyen/silen/yazan komutlar (tanım; Z8 madde 5, karar 14.12): sadece bilgisayar ya da Sahip (tanimYazabilir,
// komutlar.js); kilitli cihaz (Kilitli rolü ya da bilgisayarın kilidi, rolü Sahip olsa da) hiç gönderemez (yonetici.js kilitDenetle).
// Tek yer burası; guvenlik-denetim statik tarar.
// Ek 2 (karar 14.12): silme, kilit, sıra, sahne adı, kaynak ayarını kaydetme da tanım işidir. sahneIcerikAyar burada değil:
// içindeki göster/gizle tetiklemedir, kaldırma/kilit/sıra kısmını obs-komut.js ayırır (komutlar.js sadeceGoster bayrağı).
// kaynakSecenekleri de burada: listeyi okumak için OBS'te geçici bir kaynak açıp silebilir (Kaynak ekle penceresi).
// kaynakOzellik de burada (DT E3): yazmaz ama kaynağın ham ayarı sır taşır (adres, dosya yolu); Kaynak ayarları penceresi zaten sadece
// bilgisayar ve Sahip'te açılır. Telefona süzülerek gider (komutlar.js uzakAyarSuz).
// OBS komutlarının ayrımı (DT E2, karar 14.12; obs-komut.js switch'i tek tek gözden geçirildi):
//   tetikleme (Normal de): sahne, ses, sahneSes, yayin, kayit, replay, kaynak, filtre (aç/kapat), gecis (seçim), ogeGoster, molaModu,
//     tamEkran, ekranGoruntusu, kisayol, sanalKamera, studyo
//   okuma (şifresiz de): sahneGoruntu, sesCihazlari, filtreTurleri, filtreVarsayilan, kaynakTurleri, kaynakListesi (komutlar.js OBS_OKUMA)
//   tanım (bu liste): yukarıdakiler (kaynakOzellik okuma olsa da burada)
//   karışık, obs-komut.js ayırır (komutlar.js sadeceGoster): sahneIcerikAyar (göster/gizle tetik; kaldır/kilit/sıra tanım) ·
//     kaynakAyar (seviye, sessiz, göster/gizle, filtre aç/kapat tetik; izleme türü, ses aygıtı, filtre ekle/sil/ayar, geçiş süresi tanım)
export const OBS_TANIM_KOMUTLARI = ["sahneEkle", "sahneyeEkranEkle", "ekranSecenekleri", "kaynakEkle", "ekranKaynakEkle",
  "ekranKaynagiSil", "ogeSil", "ogeKilit", "ogeSira", "sahneAdi", "kaynakAyarKaydet", "kaynakSecenekleri", "kaynakOzellik"];
export function tanimYazabilir(ws) {
  return !!ws && (ws.yerel === true || (ws.sifreli === true && !!ws.cihaz && !ws.cihaz.sifresiz && ws.cihaz.rol === "sahip"));
}
export function kilitliRolMu(ws) { return !!ws && !ws.yerel && !!ws.cihaz && ws.cihaz.rol === "kilitli"; }
// Telefonun klavyesi (yazı + tuş birleşimleri; iş kartı E2): bilgisayar ve Sahip cihaz; Normal cihaz sadece bilgisayarın verdiği
// izinle (cihazlar.json'daki cihaz kaydında klavye: true; yazan tek yol baglanti.js klavyeIzniDegistir, sadece ws.yerel). Kilitli hiç.
// İzinli cihaz bilgisayarı klavyeyle tamamen kullanabilir (Win+R gibi): izin varsayılan kapalı. Şifresiz bağlantı/cihaz hiç.
// Kilitli sayfa/bölüm (bilgisayarın ya da yöneticinin kilidi) ayrıca yonetici.js kilitDenetle'de reddedilir.
export function klavyeKullanabilir(ws) {
  if (!ws) return false;
  if (ws.yerel === true) return true;
  if (ws.deneme || ws.sifreli !== true || !ws.cihaz || ws.cihaz.sifresiz) return false;
  return ws.cihaz.rol === "sahip" || (ws.cihaz.rol === "normal" && ws.cihaz.klavye === true);
}

// "Bu cihaz ne göstersin" (iş kartı CC, Parça 1): rol yetkiyi, bu ayar görünümü belirler; ikisi ayrıdır.
// Kayıt ortak ayardaki cihaz kaydında (V.cihazlar[]: goster "panel" | "secili", bolumler [...]); alan yoksa "hepsi" (eski kurulum
// değişmez). Yazan tek yol yonetici.js gorunumYaz (bilgisayar ya da Sahip; cihaz kendi görünümünü değiştiremez); telefondan gelen
// ayar kaydında bu alanlar korunur (yonetici.js KORUNAN_CIHAZ_ALANLARI). Panel (yayın ve makro düğme sayfaları) her zaman görünür.
export const GORUNUMLER = ["hepsi", "panel", "secili"];
export const GORUNUM_BOLUMLERI = ["ekran", "obs", "mikser", "sohbet", "ayar"]; // arayuz/js/ortak.js GORUNUM_BOLUMLERI ile aynı
// Gelen istek: { goster, bolumler } → { tur, bolumler } ya da null (bozuk). Bölümler sabit listeden, tekrarsız, listedeki sırayla.
export function gorunumDogrula(goster, bolumler) {
  if (!GORUNUMLER.includes(goster)) return null;
  if (goster !== "secili") return bolumler === undefined || (Array.isArray(bolumler) && bolumler.length <= GORUNUM_BOLUMLERI.length) ? { tur: goster, bolumler: [] } : null;
  if (!Array.isArray(bolumler) || bolumler.length > GORUNUM_BOLUMLERI.length || !bolumler.every((b) => GORUNUM_BOLUMLERI.includes(b)) || new Set(bolumler).size !== bolumler.length) return null;
  return { tur: "secili", bolumler: GORUNUM_BOLUMLERI.filter((b) => bolumler.includes(b)) };
}
// Kayıttaki alanların biçimi (komutlar.js vGecerli: kimden gelirse gelsin, yedekten de)
export function gorunumAlanlariGecerli(c) {
  if (!c || typeof c !== "object") return true;
  if (c.goster !== undefined && c.goster !== "panel" && c.goster !== "secili") return false;
  return c.bolumler === undefined || (Array.isArray(c.bolumler) && c.bolumler.length <= GORUNUM_BOLUMLERI.length && c.bolumler.every((b) => GORUNUM_BOLUMLERI.includes(b)));
}
export function cihazGorunumu(c) {
  const tur = c && (c.goster === "panel" || c.goster === "secili") ? c.goster : "hepsi";
  return { tur, bolumler: tur === "secili" && Array.isArray(c.bolumler) ? c.bolumler.filter((b) => GORUNUM_BOLUMLERI.includes(b)) : [] };
}
export function bolumGorunur(c, bolum) {
  const g = cihazGorunumu(c);
  return g.tur === "hepsi" || (g.tur === "secili" && g.bolumler.includes(bolum));
}
// Sadece bir bölümün ekranından gelen işler (panel düğmesi bunları göndermez). Panelin kendi tetikleri (makro, sahne, ses…) burada
// yoktur: onları rol ve kilit sınırlar. Okuma istekleri (mikserIste, vmIste, OBS okuma komutları) serbest: bir şey değiştirmez.
// Bilerek dışarıda: mikserKapat (canlı seviyeyi bırakır; reddedilse bölümü az önce kapatılan cihaza seviye akmaya devam ederdi);
// tanım kayıtları (ayarlarKaydet, yayinEkranKaydet, topuzKaydet…) rolün işidir, bu ayar onları kısmaz; gunlukOku telefonda
// hiçbir bölümden açılmaz (Hata Ayıklama sadece bilgisayarda), yetkisi hata-gunlugu.js'te; "sadece bilgisayar" mesajları
// (vmAyarEkle, gunlukAyar, yedek, OBS ayarı…) zaten bu denetime gelmez.
const BOLUM_MESAJLARI = { mikserSes: "mikser", mikserSessiz: "mikser", mikserAc: "mikser", mikserIsaret: "mikser", mikserUyariAyar: "mikser",
  vmIslem: "mikser", vmAyarSil: "mikser",
  cihazListesi: "ayar", cihazIptal: "ayar", cihazRol: "ayar", cihazGoster: "ayar", cihazKlavye: "ayar", ayarGecmisi: "ayar", ayarGeriAl: "ayar", fotoKlipAyar: "ayar", olayBildirimAyar: "ayar", sohbetKomutKaydet: "ayar", uyariDene: "ayar",
  // Sahip telefonun şablondan sahne kurması OBS'i değiştirir (ogeSil gibi); şablon kaydetme/silme tanımdır, rolün işidir, burada yok
  sahneOlustur: "obs" };
const BOLUM_KOMUTLARI = { sahneAdi: "obs", ogeGoster: "obs", ogeKilit: "obs", ogeSira: "obs", ogeSil: "obs", sahneEkle: "obs", sahneyeEkranEkle: "obs", ekranSecenekleri: "obs",
  ekranAyar: "ekran", ekranKaynakEkle: "ekran", ekranKaynagiSil: "ekran" };
export function mesajBolumu(m) {
  if (!m || typeof m !== "object") return "";
  if (m.tip === "komut") return Object.hasOwn(BOLUM_KOMUTLARI, String(m.tur || "")) ? BOLUM_KOMUTLARI[m.tur] : "";
  return Object.hasOwn(BOLUM_MESAJLARI, String(m.tip || "")) ? BOLUM_MESAJLARI[m.tip] : "";
}

const KENDI_ALANLAR = ["olcu", "olcuYatay", "ekran"];
const olcuGecerli = (o) => o && typeof o === "object" && Number.isFinite(o.g) && Number.isFinite(o.y) && o.g > 0 && o.y > 0 && o.g < 20000 && o.y < 20000;
function alanGecerli(a, d) {
  if (d === undefined) return true;
  if (a === "ekran") { try { return JSON.stringify(d).length <= 2000; } catch { return false; } }
  return olcuGecerli(d);
}
// Döner: { V (yazılacak hali; değişiklik yoksa null), reddedildi (kendi alanları dışında bir fark vardı) }
export function kendiKaydi(eskiV, yeniV, id) {
  const temiz = JSON.parse(JSON.stringify(eskiV || {}));
  const gelen = (Array.isArray(yeniV && yeniV.cihazlar) ? yeniV.cihazlar : []).find((c) => c && c.id === id) || null;
  if (!Array.isArray(temiz.cihazlar)) temiz.cihazlar = [];
  let kayit = temiz.cihazlar.find((c) => c && c.id === id), degisti = false;
  if (gelen) {
    if (!kayit) {
      kayit = { id, ad: String(gelen.ad || "Cihaz").replace(/[<>&"'`\u0000-\u001f]/g, "").slice(0, 40), tur: ["telefon", "tablet", "fold"].includes(gelen.tur) ? gelen.tur : "telefon" };
      temiz.cihazlar.push(kayit); degisti = true;
    }
    for (const a of KENDI_ALANLAR) {
      if (!alanGecerli(a, gelen[a]) || JSON.stringify(gelen[a]) === JSON.stringify(kayit[a])) continue;
      if (gelen[a] === undefined) delete kayit[a]; else kayit[a] = gelen[a];
      degisti = true;
    }
  }
  // Kendi alanları eşitlendikten sonra hâlâ fark varsa telefon başka bir şeyi de değiştirmek istemiş demektir
  const reddedildi = JSON.stringify(temiz) !== JSON.stringify(yeniV);
  return { V: degisti ? temiz : null, reddedildi };
}

// Elle dosya/program yolu sadece bilgisayardan (karar): Sahip cihazın kaydında her "yol" alanı ya önceki tanımda
// zaten vardır ya da bilgisayarda kayıtlı programlardan biridir (seçerek kurar). Döner: bilinmeyen ilk yol ya da "".
// Voicemeeter adımının "yol"u dosya değil çıkış adıdır (A1, B2; islemler.js VM_YOL): ne sorulur ne izinli yol sayılır (KU 3).
export function yollar(x, l = new Set(), d = 0) {
  if (d > 12 || !x || typeof x !== "object") return l;
  for (const [k, v] of Object.entries(x)) {
    if (k === "yol" && typeof v === "string" && v && x.tur !== "voicemeeter") l.add(v.trim().replace(/^"(.*)"$/, "$1").trim().toLowerCase());
    else if (v && typeof v === "object") yollar(v, l, d + 1);
  }
  return l;
}
export function yeniYol(ws, eski, yeni, P) {
  if (ws && ws.yerel) return "";
  const bilinen = yollar(eski);
  try { for (const p of (P && P.programlar ? P.programlar.kayitliProgramlar() : [])) if (p.yol) bilinen.add(String(p.yol).trim().toLowerCase()); } catch { /* liste yoksa sadece eski tanım */ }
  for (const y of yollar(yeni)) if (!bilinen.has(y)) return y;
  return "";
}
