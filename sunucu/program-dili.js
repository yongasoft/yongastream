// Programın dili: bir cihaza değil bilgisayara yazılan adlar için (dosya, klasör, OBS'te açılan kaynak). Seçili dil (V.dil); "oto" ya da yoksa sistemin dili.
import { ortakAl } from "./ayarlar.js";
import { dilGecerli, sistemDili } from "./dil.js";
export function programDili() { try { const V = ortakAl().V; return V && V.dil !== "oto" && dilGecerli(V.dil) ? V.dil : sistemDili(); } catch { return sistemDili(); } }
