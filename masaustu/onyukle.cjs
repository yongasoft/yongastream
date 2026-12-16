// Sayfaya sadece on şey açılır: programın kendi penceresinin ekran görüntüsünü panoya ve sabit klasöre koymak ve o klasörü açmak (Z7 E; yol sayfaya gelmez), son kurgu işaretleri dosyasını klasöründe göstermek (yol sayfaya hiç gelmez, I6), kendi pencere çubuğunun küçült/büyüt/kapat düğmeleri, sunucuya "bu bilgisayar" olarak bağlanmak için yerel belirteç (sadece programın kendi sayfası; S4), "Windows açılınca başlat" ayarını okumak/değiştirmek, makro için dosya/klasör seçme penceresi, sorun raporunu kaydetme (yeri kullanıcı seçer) ve
// pencereye sürükleyip bırakılan dosyanın yolunu öğrenmek (program bağlamada kısayol bırakma); bir de Sohbet'i ayrı pencereye alıp yerine koymak (S2).
// Seçme penceresi ve bırakılan dosya sadece YOLU verir; sayfa bilgisayardaki dosyaları okuyamaz ya da başka bir şeye erişemez.
const { contextBridge, ipcRenderer, webUtils } = require("electron");
contextBridge.exposeInMainWorld("yongaMasaustu", {
  yerelBelirtec: () => ipcRenderer.invoke("yerel-belirtec"),
  otomatikBaslat: () => ipcRenderer.invoke("oto-al"),
  otomatikBaslatAyarla: (acik) => ipcRenderer.invoke("oto-ayarla", !!acik),
  // tur "ses": sadece ses dosyaları gösterilir (sunucu uzantıyı ayrıca denetler)
  dosyaSec: (klasor, tur) => ipcRenderer.invoke("dosya-sec", !!klasor, ["ses", "resim", "medya"].includes(tur) ? tur : ""),
  raporKaydet: (ad, metin) => ipcRenderer.invoke("rapor-kaydet", String(ad || ""), String(metin || "")),
  // Son kurgu işaretleri dosyası (I6): parametresiz; hangi dosya olduğunu sunucu bilir. Dönüş: açıldıysa true
  kurguDosyasiGoster: () => ipcRenderer.invoke("kurgu-goster"),
  // Ekran görüntüsü (Z7 E): parametresiz; programın kendi penceresi panoya ve sabit klasöre. Dönüş "tamam" | "pano" | "dosya" | "hata"; klasörü açınca true
  ekranGoruntusuAl: () => ipcRenderer.invoke("ekran-goruntusu-al"),
  ekranGoruntusuKlasoru: () => ipcRenderer.invoke("ekran-goruntusu-klasor"),
  // Kendi pencere çubuğu (çerçevesiz pencere): küçült / büyüt-geri al / kapat (kapat = tepsiye in, eskisi gibi) ve büyük mü bilgisi
  pencere: {
    kucult: () => ipcRenderer.invoke("pencere", "kucult"),
    buyut: () => ipcRenderer.invoke("pencere", "buyut"),
    kapat: () => ipcRenderer.invoke("pencere", "kapat"),
    durum: (geri) => { ipcRenderer.on("pencere-durum", (e, buyuk) => geri(!!buyuk)); ipcRenderer.invoke("pencere", "durum").then((b) => geri(!!b)); },
  },
  // Sohbet'in ayrı penceresi (S2; masaustu/sohbet-pencere.mjs): aç, yerine al, her zaman üstte; durum(geri): { acik, ustte }, değişince yine
  sohbetPencere: {
    ac: () => ipcRenderer.invoke("sohbet-pencere", "ac"),
    kapat: () => ipcRenderer.invoke("sohbet-pencere", "kapat"),
    ustte: (acik) => ipcRenderer.invoke("sohbet-pencere", "ustte", acik === true),
    durum: (geri) => {
      const ver = (d) => geri({ acik: !!(d && d.acik), ustte: !!(d && d.ustte) });
      ipcRenderer.on("sohbet-pencere-durum", (e, d) => ver(d)); ipcRenderer.invoke("sohbet-pencere", "durum").then(ver);
    },
  },
  dosyaYolu: (dosya) => { try { return String(webUtils.getPathForFile(dosya) || ""); } catch { return ""; } },
});
