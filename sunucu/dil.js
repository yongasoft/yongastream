// Sunucunun dil işlevi (MAKRO-PLAN.md §18): arayüzle aynı dosyalar (arayuz/dil/<kod>.json) ve aynı çekirdek (arayuz/dil/dil.js).
// Telefona giden hata/bildirim yazıları o cihazın dilinde: t(ws, "anahtar", { degisken }). Kayıt (kayit.log) Türkçe kalır.
// Bozuk/eksik dil dosyası kayda yazılır ve Türkçe kullanılır; hiçbir işlev dışarı hata atmaz.
// Fırlatılan hatalar: throw dilHatasi("anahtar", { … }) → mesajı Türkçe (kayıt için), cihaza giderken hataYazisi(ws, h) çevirir.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kayit } from "./kayit.js";
import "../arayuz/dil/dil.js";

export const DIL_KLASORU = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "arayuz", "dil");
const DOSYA = /^([a-z]{2,3}(-[a-z0-9]{2,8})?)\.json$/;

const cekirdek = globalThis.DilOlustur((kod) => {
  const yol = path.join(DIL_KLASORU, kod + ".json");
  if (!fs.existsSync(yol)) return null;
  return JSON.parse(fs.readFileSync(yol, "utf8").replace(/^﻿/, ""));
}, (seviye, y) => (seviye === "hata" ? kayit.hata(y) : kayit.uyari(y)));
export const dilCekirdek = cekirdek; // dil-sabit.js

// Klasördeki diller (açılışta bir kez; bozuk dosya listeye girmez, kayda yazılır)
let liste = null;
export function diller() {
  if (liste) return liste;
  liste = [];
  try {
    for (const ad of fs.readdirSync(DIL_KLASORU).sort()) {
      const m = DOSYA.exec(ad);
      if (!m) continue;
      if (cekirdek.kullanilabilir(m[1])) liste.push({ kod: m[1], ad: cekirdek.ad(m[1]) });
    }
  } catch (h) { kayit.hata("[dil] dil klasörü okunamadı", h && h.message); }
  if (!liste.some((d) => d.kod === cekirdek.ANA)) liste.unshift({ kod: cekirdek.ANA, ad: "Türkçe" }); // dil-tr
  return liste;
}

export function dilGecerli(kod) {
  return typeof kod === "string" && diller().some((d) => d.kod === kod);
}

// Sistemin dili (bilgisayarda "oto" seçiliyken): arayüzle aynı kural (dil.js DilSistemSec), listede olmayan dilde İngilizce. Sistemin dil
// listesini program penceresi bildirir (masaustu/ana.mjs); pencere yoksa Windows'un bölge dili.
export function sistemDili() {
  const l = (process.env.YONGA_SISTEM_DILLERI ?? Intl.DateTimeFormat().resolvedOptions().locale).split(",");
  return globalThis.DilSistemSec(l, diller().map((d) => d.kod));
}

// ws: cihaz bağlantısı (ws.dil) ya da doğrudan dil kodu; yoksa Türkçe
export function T(ws, anahtar, d) {
  const kod = typeof ws === "string" ? ws : (ws && ws.dil) || cekirdek.ANA;
  return cekirdek.cevir(kod, anahtar, d);
}

// d.hata bir Error ise (iç hata, ör. makro durdu + nedeni) mesajı kayıtta Türkçe, cihaza giderken o da cihazın dilinde
export function dilHatasi(anahtar, d) {
  const ic = d && d.hata instanceof Error ? d.hata : null;
  const h = new Error(cekirdek.cevir(cekirdek.ANA, anahtar, ic ? { ...d, hata: ic.message } : d));
  h.dilAnahtar = anahtar; h.dilDeger = d; h.dilIc = ic;
  return h;
}
export function hataYazisi(ws, h) {
  if (h && h.dilAnahtar) return T(ws, h.dilAnahtar, h.dilIc ? { ...h.dilDeger, hata: hataYazisi(ws, h.dilIc) } : h.dilDeger);
  return String(h && h.message || h || "");
}
