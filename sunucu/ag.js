// yongastream · ag.js · Telefonun bağlanacağı ev ağı adresi.
// Ağın türü de burada: güvenlik duvarı izni sadece "Özel ağ"da olduğu için (bilerek) "Ortak ağ"da telefon bağlanamaz; program bunu söyler.
// Sadece sertifikanın izin verdiği aralıklar (sertifika.js adresIzinli): VPN programlarının 100.x / 25.x / 26.x adresleri, 169.254.x ve
// genel adresler ne sertifikaya ne QR'a girer.
import os from "node:os";
import { adresIzinli, ayniAg } from "./sertifika.js";

// Windows çağrıları ayrı yüklenir: yüklenemezse adres ağ geçidisiz sıralanır, ağın türü okunmaz; bağlantı çalışır
let agKartlariOku = () => [], agTurleriOku = () => new Map();
try { ({ agKartlariOku, agTurleriOku } = await import("./sistem.js")); } catch { /* yukarıdaki boş hâlleri kalır */ }

const IC_AG = /vEthernet|VirtualBox|VMware|WSL|Hyper-V/i;   // sanal makine ağı; ev ağına köprülüyse ağ geçidi olur, o zaman sayılır
const TUNEL_ADI = /VPN|Tunnel|\bTAP\b|\bTUN\b/i;

// Telefona önce verilecek adres başta. kartlar: os.networkInterfaces() biçimi; gecitler: kartların ağ geçitleri (Windows'un sırasıyla)
export function agAdresleri(kartlar = os.networkInterfaces(), gecitler = agKartlariOku().flatMap((k) => k.gecitler)) {
  const liste = [];
  for (const [ad, adresler] of Object.entries(kartlar)) for (const a of adresler || []) {
    if (a.family !== "IPv4" || a.internal || !adresIzinli(a.address)) continue;
    const gecitli = gecitler.some((g) => ayniAg(g, a.address, a.netmask));
    if (IC_AG.test(ad) && !gecitli) continue;
    // Tünel: adı söylüyor, tek adreslik ağ ya da donanım adresi yok. 192.168.137.1: bilgisayarın mobil erişim noktası (herkeste aynı adres).
    const sonda = TUNEL_ADI.test(ad) || a.netmask === "255.255.255.255" || /^(00:)+00$/.test(a.mac || "") || a.address === "192.168.137.1";
    liste.push({ adres: a.address, puan: (sonda ? 0 : 4) + (gecitli ? 2 : 0) + (a.address.startsWith("192.168.") ? 1 : 0) });
  }
  return liste.sort((a, b) => b.puan - a.puan).map((x) => x.adres);
}

// Telefona verilen adresin bulunduğu ağın türü: "ortak" | "ozel" | "etki" | "" (adres yok ya da okunamadı)
export function agTuru() {
  const adres = agAdresleri()[0], kart = adres && agKartlariOku().find((k) => k.adresler.includes(adres));
  return kart && agTurleriOku().get(kart.kimlik) || "";
}
// Bağlanan adres bu bilgisayarın kendi adresi mi (başka cihaz değil)
export function kendiAdresi(ip) { return Object.values(os.networkInterfaces()).flat().some((a) => a.address === String(ip || "").replace(/^::ffff:/, "")); }
