// yongastream · sunucu mesajları arayüz dağıtımında var mı (dosya taraması; saniyelik)
// Sunucunun gönderdiği (sunucu/*.js içinde tip: "…") ve arayüzde dinlenen (arayuz/js içinde baglanti.on("…")) her mesaj tipi
// arayuz/js/baglanti.js'teki ws.onmessage dağıtım listesinde (case "…") olmalı; yoksa kayda "Mesaj listede yok" uyarısı düşer
// (4b "vm", PB "sohbet"/"olayBildirim", 4b uyarı ekranı "uyariDurum"/"uyariTanim" böyle kaçtı).
// Kullanan: tasarim-denetim.mjs (kısa denetim, her iş) ve duman-testi.mjs bölüm 9.
import fs from "node:fs";
import path from "node:path";

export function mesajListesi(KOK) {
  const gonderilen = new Set();
  for (const f of fs.readdirSync(path.join(KOK, "sunucu")).filter((d) => d.endsWith(".js")))
    for (const x of fs.readFileSync(path.join(KOK, "sunucu", f), "utf8").matchAll(/tip:\s*"([A-Za-z]+)"/g)) gonderilen.add(x[1]);
  const dinlenen = new Set();
  for (const f of fs.readdirSync(path.join(KOK, "arayuz", "js")).filter((d) => d.endsWith(".js"))) {
    const m = fs.readFileSync(path.join(KOK, "arayuz", "js", f), "utf8");
    for (const x of m.matchAll(/baglanti\.on\(\s*"([A-Za-z]+)"/g)) dinlenen.add(x[1]);
    // programlar.js gibi listeyle bağlananlar: ["a", "b"].forEach(function (t) { baglanti.on(t, …
    for (const x of m.matchAll(/\[([^\]]*)\]\.forEach\(function \((\w+)\) \{\s*baglanti\.on\(\2\b/g))
      for (const y of x[1].matchAll(/"([A-Za-z]+)"/g)) dinlenen.add(y[1]);
  }
  const bag = fs.readFileSync(path.join(KOK, "arayuz", "js", "baglanti.js"), "utf8");
  const govde = bag.slice(bag.indexOf("ws.onmessage"), bag.indexOf("ws.onclose"));
  const listede = new Set([...govde.matchAll(/case\s+"([A-Za-z]+)"/g)].map((x) => x[1]));
  const eksik = [...dinlenen].filter((t) => gonderilen.has(t) && !listede.has(t)).sort();
  return { gonderilen, dinlenen, listede, eksik };
}
