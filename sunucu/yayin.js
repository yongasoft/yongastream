// Bağlı cihazlara mesaj gönderme: bütün parçalar telefonlara, bilgisayara ve OBS'teki ekran sayfalarına buradan yazar.
import fs from "node:fs";
import path from "node:path";
import { WebSocketServer } from "ws";
import { KOK, ortakAl, ortakKoy, ayarlariYaz } from "./ayarlar.js";
import { kayit } from "./kayit.js";
import { tirnakGizle } from "./suzgec.js";
import { uzakDurum } from "./obs-ortak.js";
import { mesajCevir } from "./dil-sabit.js";

// Mesaj sınırı sadece giriş yapmış (bilgisayarda onaylanmış) cihazlar için geçerlidir; giriş yapmamış bağlantı 16 KB'ı
// geçemez (baglanti.js girisSiniri). 12 MB'tan aşağı inilmedi: ortak ayar tek mesajda gider (bölüm 9 madde 7) ve ekran arka
// planları (1920 px JPEG), logo, kendi zil sesi (1 MB) ve düğme resimlerini taşır; daha düşük bir sınır büyük ayarı
// kaydedilemez hale getirir. Ayar kaydının boyut ve sıklık sınırı komutlar.js'te. Ayarlar parçalara bölününce düşürülmeli.
export const wss = new WebSocketServer({ noServer: true, maxPayload: 12 * 1024 * 1024 });

export function gonder(ws, mesaj) {
  if (mesaj && mesaj.tip === "sonuc" && mesaj.ok === false && !mesaj.deneme) komutReddi(ws, mesaj);
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(ws.rol === "ekran" ? mesaj : mesajCevir(ws.dil, mesaj))); // kodda Türkçe duran sabit yazılar cihazın dilinde
}
// Başarısız komut (her parçanın "sonuc ok:false" cevabı) sürekli günlüğe: hangi komut, neden (tırnaklı kullanıcı yazısı kapanır),
// hangi taraftan. Sık tekrar eden aynı red kayit.js'te kısılır.
function komutReddi(ws, mesaj) {
  const tur = ws.sonKomut && ws.sonKomut.id === mesaj.id ? ws.sonKomut.tur : "?";
  kayit.uyari("[komut] Yapılamadı: " + tur, tirnakGizle(String(mesaj.hata || "")).slice(0, 200) + " · " + (ws.yerel ? "bilgisayar" : "cihaz"));
}

// Giriş yapmış telefon/tablet/bilgisayar sayfalarına (OBS'teki ekran sayfaları hariç)
// Ekran sayfası dışında yetkili bağlı cihaz var mı (bilgisayar ya da telefon)
export function bagliVar() { for (const w of wss.clients) if (w.yetkili && w.rol !== "ekran") return true; return false; }
export function yayinla(mesaj) {
  for (const ws of wss.clients) if (ws.yetkili && ws.rol !== "ekran") gonder(ws, mesaj);
}

// OBS durumu: girişte tek cihaza (ws verilir), değişince giriş yapmış herkese. Bilgisayar ham halini, telefon süzülmüşünü alır
// (filtre ayarlarında dosya yolu ve anahtar olabilir). Durum mesajı başka yoldan gönderilmez.
export function obsDurumuGonder(durum, ws) {
  let uzak = null;
  for (const w of ws ? [ws] : wss.clients) {
    if (w.yetkili && w.rol !== "ekran") gonder(w, { tip: "durum", obs: w.yerel ? durum : (uzak = uzak || uzakDurum(durum)) });
  }
}

// Sadece OBS'teki ekran sayfalarına
export function ekranlaraGonder(mesaj) {
  for (const w of wss.clients) if (w.rol === "ekran") gonder(w, mesaj);
}

// OBS'teki ekran sayfaları, kendi yüklendikleri andan sonra mevcut/ klasöründe bir dosya değiştiyse kendini yeniler
// (program güncellenince OBS'te elle "Yenile" demek gerekmesin)
export function ekranKodZamani() {
  try { return Math.max(...fs.readdirSync(path.join(KOK, "mevcut")).filter((d) => /.(html|js|css)$/.test(d)).map((d) => fs.statSync(path.join(KOK, "mevcut", d)).mtimeMs)); }
  catch { return 0; }
}
// Açık kalmış paneller (telefon günlerce açık durabilir) program güncellenince kendini yeniler:
// arayüz dosyalarının en son değişme zamanı girişte bildirilir; panel ilk gördüğünden farklıysa sayfayı yeniler.
export function arayuzKodZamani() {
  try {
    const kok = path.join(KOK, "arayuz");
    const dosyalar = [path.join(kok, "index.html"), ...["js", "css"].flatMap((k) => fs.readdirSync(path.join(kok, k)).map((d) => path.join(kok, k, d)))];
    return Math.round(Math.max(...dosyalar.map((d) => fs.statSync(d).mtimeMs)));
  } catch { return 0; }
}

// Ortak ayarlar mesajı (giriş yapan cihaza ya da herkese)
export function ayarMesaji(ek) {
  const o = ortakAl();
  return { tip: "ayarlar", V: o.V, surum: o.surum, ekranKod: ekranKodZamani(), ...ek };
}

// Ortak ayarları giriş yapmış herkese gönder (haric: kaydeden cihazın kendisi)
export function ayarlariHerkeseGonder(haric) {
  for (const w of wss.clients) if (w !== haric && w.yetkili) gonder(w, ayarMesaji());
}

// Ortak ayarları sunucunun kendisi değiştirdiğinde (zamanlayıcı, otomasyon): sürümü ilerlet, diske yaz, herkese gönder
export function ortakYayinla(kim) {
  const o = ortakAl();
  ortakKoy({ ...o, surum: o.surum + 1, degistiren: kim, zaman: new Date().toISOString() });
  ayarlariYaz();
  ayarlariHerkeseGonder();
}
