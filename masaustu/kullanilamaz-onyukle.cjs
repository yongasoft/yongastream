// "Program kullanılamaz" penceresinin ön yüklemesi (HG 3. parça; masaustu/kullanilamaz.mjs). Sayfaya sadece dört şey açılır:
// yazıları almak, sorun raporunu kaydetmek (yeri kullanıcı seçer), programı yeniden başlatmak ve bu pencereyi kapatmak.
// Hiçbiri parametre almaz; sayfa yol, komut ya da başka bir şey veremez.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("yongaKullanilamaz", {
  bilgi: () => ipcRenderer.invoke("kullanilamaz-bilgi"),
  sorunBildir: () => ipcRenderer.invoke("kullanilamaz-is", "sorun"),
  yenidenBaslat: () => ipcRenderer.invoke("kullanilamaz-is", "yeniden"),
  kapat: () => ipcRenderer.invoke("kullanilamaz-is", "kapat"),
});
