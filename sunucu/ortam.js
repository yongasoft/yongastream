// Çalışma ortamı: paketli program mı, deneme (kopya ortam) mı. Başka hiçbir program dosyasını yüklemez; herkes buradan alabilir.
import path from "node:path";
import { fileURLToPath } from "node:url";

const BURASI = path.dirname(fileURLToPath(import.meta.url));
export const PAKETLI = /[\\/]app\.asar[\\/]/.test(BURASI + path.sep) || (!!process.versions.electron && !process.defaultApp);
// Deneme yönlendirmeleri (YONGA_SAHTE_TWITCH, YONGA_SAHTE_YOUTUBE, YONGA_OBS_AYAR, YONGA_DENEME_CA, yerel http adresi) sadece burası
// true iken okunur: kopya ortam (YONGA_KURU=1) ve paketsiz çalışma. Paketli programda ortam değişkeniyle jeton ya da OBS şifresi başka
// yere yönlendirilemez (KU 2; göz 1 K6, göz 2 bulgu 2).
export const DENEME = process.env.YONGA_KURU === "1" && !PAKETLI;
