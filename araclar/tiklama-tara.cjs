// Tıklama bekçisinin genel taraması (tiklama-pencere.cjs çağırır): her bölüm, Düzenleyici bölümü ve Ayarlar sekmesi açılır; görünen her
// düğmeye, anahtara, seçime sırayla basılır. Açılan her pencere/menü/alttan sayfa sırayla dört yoldan biriyle kapatılır
// (Vazgeç/Kapat düğmesi, Esc, dışarı tıklama, tehlikesiz onay). Her basıştan sonra sağlık yoklaması (konsol, kayıt, cevap, takılı katman).
// Pencerelerdeki kırmızı (tehlikeli) onay düğmesine hiç basılmaz: kopya veride bile cihaz silme, sıfırlama gibi işler taramayı bozar.
const { uyu, HAZIR } = require("./pencere-ortak.cjs");

const YONTEM = ["vazgec", "esc", "disari", "evet"];
// Adsız etkileşimli öğe (Z3-24): görünen düğme, bağlantı, kutu, seçim, anahtar; adı yoksa (yazı, aria-label, title, etiket,
// yer tutucu) klavye ve ekran okuyucu kullanıcısı ne olduğunu bilemez, bekçi de bulamaz. Motor parçaları ad verir; bu tarama kaçağı yakalar.
const ADSIZ = `(function () {
  var l = [];
  document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=switch], [role=tab]").forEach(function (e) {
    if (!e.getClientRects().length || e.closest("[aria-hidden=true], iframe")) return;
    if (e.getAttribute("aria-label") || e.title || e.placeholder) return;
    var lb = e.getAttribute("aria-labelledby"); if (lb && document.getElementById(lb) && document.getElementById(lb).textContent.trim()) return;
    var et = [].slice.call(e.labels || []).concat(e.closest("label") ? [e.closest("label")] : []);
    if (et.some(function (x) { return x.textContent.trim() || x.getAttribute("aria-label") || x.title; })) return;
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && e.textContent.trim()) return;
    l.push(e.outerHTML.replace(/\s+/g, " ").slice(0, 90));
  });
  return l.slice(0, 5);
})()`;
async function adsizBak(k, cihaz, yer) {
  const l = await k.js(ADSIZ).catch(() => []);
  for (const o of l) k.bulgu(cihaz, yer, "adsız etkileşimli öğe: " + o);
}

async function tara(k, cihaz, yenidenAc) {
  const HIZLI = k.HIZLI;
  const enFazla = HIZLI ? 15 : 45, sure0 = Date.now(), sureSiniri = (HIZLI ? 4 : 10) * 60000;
  const yerler = await k.js(`(function () {
    var l = [];
    ["deck", "ekran", "obs", "mikser"].forEach(function (b) { if (document.getElementById("bolum-" + b)) l.push([b, 'bolumAc("' + b + '", true)', b, "", ""]); });
    if (!document.body.classList.contains("uzak") && typeof DZ_BOLUMLERI !== "undefined") DZ_BOLUMLERI.forEach(function (d) { (d.id === "kutuphane" ? KUT_KARTLARI : [""]).forEach(function (kt) { l.push(["duzen/" + d.id + (kt ? "/" + kt : ""), 'bolumAc("duzen", true); dzBolumAc("' + d.id + '"' + (kt ? ', false, "' + kt + '"' : "") + ')', "duzen", d.id, ""]); }); });
    ayarSekmeleri().forEach(function (x) { l.push(["ayar/" + x[0], x[0] === "hata" ? 'bolumAc("hata", true)' : 'ayarGrup = "' + x[0] + '"; bolumAc("ayar", true)', x[0] === "hata" ? "hata" : "ayar", "", x[0] === "hata" ? "" : x[0]]); });
    return l;
  })()`);
  let yontemSira = 0;
  for (const [yer, kod, bolum, dzb, ayar] of yerler) {
    if (Date.now() - sure0 > sureSiniri) { k.adim(`${cihaz}: tarama süre sınırında durdu (${yer} ve sonrası taranmadı)`, true); break; }
    const ac = async () => { await k.katmanKapat(yer, "vazgec"); await k.js(kod + "; true"); await uyu(300); await k.yardimci(); };
    const yerinde = async () => { const y = await k.js("__tk.yer()").catch(() => null); return y && y.bolum === bolum && (!dzb || y.dz === dzb) && (!ayar || y.ayar === ayar); };
    try { await ac(); } catch (h) { k.bulgu(cihaz, yer, "açılamadı: " + h.message); continue; }
    k.sonuc.sayac.ekran++;
    k.ilerleme(cihaz + " · tarama · " + yer);
    await k.saglik(yer);
    await adsizBak(k, cihaz, yer);
    const bitti = new Set();
    for (let i = 0; i < enFazla; i++) {
      if (!(await yerinde())) { try { await ac(); } catch { break; } }
      let liste = [];
      try { liste = await k.js("__tk.liste()"); } catch { /* sayfa yükleniyor */ }
      const x = liste.find((e) => !bitti.has(e.anahtar));
      if (!x) break;
      bitti.add(x.anahtar);
      const ad = `${yer} → ${x.anahtar}`;
      const once = await k.katmanlar();
      if (x.tur === "secim") { await k.js(`__tk.secimDegistir(${JSON.stringify(x.anahtar)})`).catch(() => {}); k.sonuc.sayac.tiklama++; }
      else {
        const s = await k.tikla(x.anahtar);
        if (s.startsWith("ortulu")) { k.bulgu(cihaz, ad, "tıklama hedefe ulaşmıyor, üstünü örten: " + s.slice(8)); continue; }
        if (s !== "tamam") continue;
      }
      await uyu(250);
      // Sayfa yenilendiyse (dil değişimi, yeniden bağlanma) hazır olmasını bekle
      if (!(await k.durum().p.bekle(HAZIR, 8000))) { k.bulgu(cihaz, ad, "basınca arayüz 8 sn içinde hazır hale dönmedi"); if (!(await yenidenAc())) return; continue; }
      await k.yardimci();
      const sonra = await k.katmanlar();
      if (sonra.length > once.length) {
        k.sonuc.sayac.pencere++;
        await adsizBak(k, cihaz, ad + " (açılan pencere)");
        await k.katmanKapat(ad, YONTEM[yontemSira++ % YONTEM.length]);
      } else if (sonra.length) await k.katmanKapat(ad, "vazgec");
      if (!(await k.saglik(ad))) { if (!(await yenidenAc())) return; }
    }
  }
}

module.exports = { tara };
