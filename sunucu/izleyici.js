// İzleyici sayısı (iş kartı PB, 3. parça): yayın açıkken o an kaç kişinin izlediği, platform platform ve toplam. Görüldüğü yerler:
// Sohbet bölümünün üstündeki satır (arayuz/js/sohbet.js) ve görev çubuğu widget'ı "İzleyici" (arayuz/js/widgetlar.js).
// Platformu adıyla bilmez: sayıyı "izleyici: true" diyen bağlantı parçası kendisi yoklar ve verir (sunucu/baglantilar.js izleyiciDinle);
// toplam burada hesaplanır. Yeni platform (YouTube…) eklenince bu dosya değişmez.
// Veri görev çubuğu widget'larının yolundan gider (sunucu/widgetlar.js widgetKaynagiEkle, kaynak "izleyici"): sadece biri bakarken
// okunur (bu okuma platforma istek atmaz, eldeki sayıyı verir), değişince bütün alabilen cihazlara aynı mesajla gider.
// KİM ALIR: Sohbet'i alan cihaz (sunucu/sohbet.js alabilir: bilgisayar ya da şifreli + kilitsiz + Sohbet bölümü açık). Sohbet parçası
// açılamadıysa kimse almaz.
import { widgetKaynagiEkle, widgetKaynaginiTazele } from "./widgetlar.js";

// Gönderilen veri: null (izleyici sayısı veren bağlı parça yok) ya da
//   { liste: [{ kaynak, durum: "canli" | "kapali" | "bilinmiyor", sayi? }], toplam? }  (toplam: en az bir platform yayındayken)
export function izleyiciOzeti(durumlar) {
  if (!durumlar.size) return null;
  const liste = [...durumlar.keys()].sort().map((kaynak) => {
    const d = durumlar.get(kaynak);
    return Number.isInteger(d) ? { kaynak, durum: "canli", sayi: d } : { kaynak, durum: d === null ? "kapali" : "bilinmiyor" };
  });
  const canli = liste.filter((x) => x.durum === "canli");
  return canli.length ? { liste, toplam: canli.reduce((t, x) => t + x.sayi, 0) } : { liste };
}

export function izleyiciKur({ P }) {
  const durumlar = new Map(); // kaynak (parça kimliği) → sayı | null | "bilinmiyor"
  if (P.baglantilar && typeof P.baglantilar.izleyiciDinle === "function") {
    P.baglantilar.izleyiciDinle((kaynak, d) => {
      if (d === undefined) durumlar.delete(kaynak); else durumlar.set(kaynak, d);
      widgetKaynaginiTazele("izleyici");
    });
  }
  widgetKaynagiEkle({ id: "izleyici", aralikMs: 1000, oku: async () => izleyiciOzeti(durumlar),
    alabilir: (ws) => !!(P.sohbet && typeof P.sohbet.alabilir === "function" && P.sohbet.alabilir(ws)) });
  return {};
}
